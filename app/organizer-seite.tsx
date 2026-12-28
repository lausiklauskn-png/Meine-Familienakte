// Seite „Datei-Organizer (in der Familienakte)“ (B3, HS2 10.12.2026). Zeigt den Klon unter public/apps/organizer/ (byte-gleich,
// Pin public/apps/organizer.herkunft.json, tools/organizer-app-nachziehen.mjs) in einem Rahmen. Speicher, Ordnerzugriff und
// Übergabe stellt die Brücke public/apps/fa-organizer-bruecke.js. Was der Organizer übergibt, geht in den Eingang der Akte – mit
// seiner Sortierung als Vorschlag; von dir Bestätigtes legt der Eingang danach selbst ab (alle Prüfungen wie sonst auch).
import { SCHON_IN_AKTE, schonInAkteText } from "../lib/organizer-aktualisieren.ts";
import { fremdOffen, FREMD_NEIN } from "../lib/fremdsprache";
import { fremdFrage } from "./fremd-frage";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft } from "lucide-react";
import { NotizKnopf } from "./notiz-knopf";
import { ORGANIZER_RAHMEN_MAX, indexMitTexten, organizerRahmenAntwort, organizerRahmenPlan } from "../lib/organizer-rahmen";
import { ORGANIZER_INDEX, organizerSchluessel, organizerUebernahme } from "../lib/organizer-uebernahme";
import { FAWOGA_LIFE_AREAS } from "../lib/document-intake";
import { ORGANIZER_BRIEF, dateiKopieren, type BriefAntwort } from "./organizer-annahme";
import { istAbbruch, ordnerHolen, ordnerNativDa } from "./ordner-quelle";
import { lernFremdZaehlen } from "./lern-zaehler";
import { arbeitDienst, dienstOffen, mitDienst } from "./arbeit-dienst";
import { VORGANG_ZIEL, vorgangEnde, vorgangMelden, vorgangStumm } from "../lib/hintergrund";
import { leserWaehlen, leserWahl } from "./lesekern";
import { AKTE_NEU_OEFFNEN, AKTE_NICHT_LESBAR, ORGANIZER_LEEREN } from "../lib/speicher-fehler";
import { stapelOrdnerGemerkt, stapelOrdnerWaehlen, stapelOrdnerWieder } from "./stapel-ordner";
import { STAPEL_TEXT_NUTZEN_EREIGNIS, stapelTextNutzen, stapelTextNutzenWaehlen } from "./stapel-namen";
import { haushaltRahmen, ichImTextRahmen, ichRahmen, personenStandRahmen, personImTextRahmen } from "./ich-person";
import { akteProfil } from "./akte-profil";
import { privateAkteAntwort, zielLesen, type TresorOrganizerZiel } from "../lib/organizer-ziel";


/** Lernbericht (DO-Vertrag 14.12.): der Organizer schickt jeweils seinen GANZEN Stand ({ abschnitt: "organizer", schluessel, anzahl }),
 *  lernFremdZaehlen addiert – darum geht nur der Zuwachs seit der letzten Meldung weiter (Stand je Gerät gemerkt). Wurde im Organizer
 *  zurückgesetzt (Zahl kleiner als zuletzt), gilt die neue Zahl als Zuwachs. Nur Zählwerte, keine Texte. */
const LERN_STAND = "familienakte-organizer-lern-stand-v1";
export function lernZuwachs(vorher: Record<string, number>, werte: unknown): { zuwachs: Array<{ abschnitt: "organizer"; schluessel: string; anzahl: number }>; stand: Record<string, number> } {
  const stand = { ...vorher }; const zuwachs: Array<{ abschnitt: "organizer"; schluessel: string; anzahl: number }> = [];
  for (const w of (Array.isArray(werte) ? werte : [werte]).slice(0, 60)) {
    const e = w && typeof w === "object" ? w as { abschnitt?: unknown; schluessel?: unknown; anzahl?: unknown } : null;
    if (!e || e.abschnitt !== "organizer" || typeof e.schluessel !== "string" || typeof e.anzahl !== "number" || !Number.isInteger(e.anzahl) || e.anzahl < 0) continue;
    const alt = stand[e.schluessel] || 0; const d = e.anzahl >= alt ? e.anzahl - alt : e.anzahl;
    stand[e.schluessel] = e.anzahl;
    if (d > 0) zuwachs.push({ abschnitt: "organizer", schluessel: e.schluessel, anzahl: d });
  }
  return { zuwachs, stand };
}
function lernenVomOrganizer(werte: unknown) {
  let vorher: Record<string, number> = {}; try { vorher = JSON.parse(localStorage.getItem(LERN_STAND) || "{}") || {}; } catch { /* leer */ }
  const r = lernZuwachs(vorher, werte);
  if (r.zuwachs.length) lernFremdZaehlen(r.zuwachs);
  try { localStorage.setItem(LERN_STAND, JSON.stringify(r.stand)); } catch { /* nur für diese Sitzung */ }
}

/** Rahmen-Seite (DO-Vertrag 14.12.2026, E4/R6/R9): was die Akte dem Organizer im Rahmen anbietet. Die Brücke
 *  (public/apps/fa-organizer-bruecke.js) liest es über window.parent und legt es als freiwillige Haken an DO_RAHMEN. Beim Laden dieses
 *  Moduls gesetzt – also bevor der Rahmen lädt. Texterkennung: der Lesekern der Akte mit ihrer Wahl Genau/Schnell (R9). */
export type FamilienakteRahmen = {
  ocr: (c: HTMLCanvasElement) => Promise<Array<{ text: string; y: number; x?: number; w?: number; h?: number; unsicher?: Array<{ s: number; l: number }> }>>;
  /** 2.28.130 (Tempo): dieselbe Seite einmal mit „Genau“ (PaddleOCR) lesen – der automatische Lauf liest „Schnell“ und nur schlecht gelesene Seiten genau */
  ocrGenau: (c: HTMLCanvasElement) => Promise<Array<{ text: string; y: number; x?: number; w?: number; h?: number; unsicher?: Array<{ s: number; l: number }> }>>;
  nativ: () => boolean;
  ordnerWaehlen: () => Promise<{ name: string; dateien: Array<{ pfad: string; datei: File }> } | null>;
  lernen: (werte: unknown) => void;
  /** 2.28.120 Nachtlauf: Gerät wach halten (Android: Vordergrunddienst + WakeLock, Leiste „Familienakte verarbeitet n von m“) */
  wach: () => Promise<{ start: (t: string) => Promise<unknown>; update: (t: string, n: number, gesamt: number) => Promise<unknown>; stop: () => Promise<unknown> }>;
  /** 2.28.120 Nachtlauf: Lesart im Lauf (seit 2.28.130 „Schnell“ + Genau nur für schlecht gelesene Seiten), danach die Wahl von vorher */
  lesart: { lesen: () => "genau" | "schnell"; waehlen: (w: "genau" | "schnell") => void };
  /** 2.28.124 (DO 0.4.45 „PDF mit Text“ im Organizer): vorhandene Textschicht nutzen (true, ab Werk) oder immer selbst lesen – dieselbe Wahl
   *  wie Einstellungen › Texterkennung › „PDF mit Text“ (Speicher familienakte-stapel-text-nutzen-v1). `hoeren` meldet Änderungen beider Seiten. */
  textNutzen: { lesen: () => boolean; waehlen: (an: boolean) => void; hoeren: (f: (an: boolean) => void) => () => void };
  /** 2.28.120 Nachtlauf: der gemerkte Scan-Ordner der Akte (dauerhafte Freigabe) – Fortsetzen nach Neustart/Update ohne Neuwahl */
  stapelOrdner: { gemerkt: () => { name: string } | null; waehlen: () => Promise<{ name: string; dateien: File[] }>; wieder: () => Promise<{ name: string; dateien: File[] } | null> };
  /** 2.28.123 (Vorschlag DO #177): „Direkt mit Claude“ – derselbe Weg wie „Mit KI bearbeiten“ (eigener Schlüssel, Internetschalter gilt).
   *  Der Organizer gibt nur schon pseudonymisierten Auftragstext hinein; ohne Schlüssel kommt der Grund zurück (dann Kopier-Weg). */
  kiDirekt: () => Promise<{ fragen: (auftrag: string, signal?: AbortSignal) => Promise<string> } | { grund: string }>;
  /** 2.28.123 (HS4/DO): Besitzer dieses Handys für „Person = du“ – nur Name und Namensteile; null ohne gewählten Besitzer. */
  ich: () => { name: string; teile: string[] } | null;
  /** Abgleich in der Akte: steht der volle Name bzw. die eigene Anschrift im Text? Die Anschrift selbst verlässt die Akte nie. */
  ichImText: (text: string) => { name: boolean; anschrift: boolean };
  /** 2.28.128 (HS5/Klaus 19.12.): um welche Person der Akte geht es (alle Personen, alle Steckbrief-Angaben)? Nur Kennung, Name und die ARTEN der
   *  Treffer („name“, „nachname+strasse“, „strasse+plz“, „vorname+ort“, „geburtsdatum“, „nummer“ …); Gleichstand/nichts → null. */
  personImText: (text: string) => { id: string; name: string; treffer: string[]; sicher: boolean } | null;
  haushalt: () => { name: string; personen: Array<{ id: string; vorname: string; name: string; anrede: string }> } | null;
  /** 2.28.131 (HS5/Klaus 20.12.): Prüfwert der Personen – ändert er sich (Ereignis „familienakte:personen-geaendert“), ordnet der Organizer neu ein. */
  personenStand: () => string;
  /** 2.28.123 (HS4 3c): Prüft Text vor dem Kopieren/Senden gegen das Profil der Akte – nur ja/nein und Grund, nie einen Namen. */
  leckPruefen: (text: string) => Promise<{ leck: boolean; grund: string; kennung?: string; kennungen: string[] }>;
  /** 2.28.139: `leckPruefen` stellt die Rückfrage bei Text in einer anderen Sprache selbst – der Organizer fragt dann nicht noch einmal. */
  fremdFragt: boolean;
  /** 2.28.123 (DO-Vorschlag): die Wahl „Gesundheit verdeckt / frei“ der Akte (✦-Fenster) – ab Werk „verdeckt“. Nur lesend. */
  gesundheitZurKi: () => "verdeckt" | "frei";
  /** 2.28.125 (3): zweites Ziel „Private Akte“ über den Pro-Tresor – kann gerade übergeben werden? (Brücke: DO_RAHMEN.zielBereit) */
  privateAkte: { bereit: () => Promise<{ ok: boolean; grund?: string }> };
  /** 2.28.134: drittes Ziel „Private Brain Pro“ über den Pro-Tresor (Fach eingang-private-brain) – derselbe Weg. */
  privateBrain: { bereit: () => Promise<{ ok: boolean; grund?: string }> };
};
/** 2.28.124 (Klaus: beim Übergeben von 27 Briefen nur ein kurzes Flackern „Scan … läuft“): die Annahme ist EIN benannter Vorgang nach
 *  Regel „Fortschritt“ – „Aus dem Organizer übernehmen · k von n“, am Ende „✓ n in der Familienakte abgelegt“. „Eingang lesen“ schweigt
 *  solange (gehört dazu). Gegenprobe-Schalter `__annahmeZeileAlt`: alter Stand ohne eigene Zeile. */
export const ANNAHME_ID = "organizer-annahme", ANNAHME_NAME = "Aus dem Organizer übernehmen";
const annahmeAlt = () => !!(window as unknown as { __annahmeZeileAlt?: boolean }).__annahmeZeileAlt;
const annahme = {
  dienst: dienstOffen({ art: "uebergabe", titel: "Aus dem Organizer übernehmen" }),
  start(gesamt: number) { annahme.dienst.start(`0 von ${gesamt}`); if (annahmeAlt()) return; vorgangStumm("eingang-lesen", true); vorgangMelden({ id: ANNAHME_ID, name: ANNAHME_NAME, n: 0, gesamt, text: "liest die Dateien ein" }); },
  stand(n: number, gesamt: number, text: string) { annahme.dienst.stand(`${n} von ${gesamt} · ${text}`, n, gesamt); if (!annahmeAlt()) vorgangMelden({ id: ANNAHME_ID, name: ANNAHME_NAME, n, gesamt, text }); },
  ende(abgelegt?: number, zurueck = 0, wo = "") {
    annahme.dienst.ende();
    if (annahmeAlt()) return; vorgangStumm("eingang-lesen", false);
    if (abgelegt === undefined) { vorgangEnde(ANNAHME_ID); return; }
    vorgangMelden({ id: ANNAHME_ID, name: ANNAHME_NAME, fertig: true, text: `✓ ${abgelegt} in der Familienakte abgelegt${zurueck ? ` · ${zurueck} zurück im Organizer` : ""}${wo ? ` · ${wo}` : ""}`, ...(abgelegt ? { link: { text: "Ansehen", ziel: "bibliothek-neu" } } : {}) });
  },
};
/** 2.28.143 (Klaus: „wo sind sie denn?“): wo das Abgelegte liegt – „in der Bibliothek: Wohnen & Energie 210, Verträge 96 und 3 weitere Bereiche“. */
export function bereicheText(je: Record<string, number>, hoechstens = 2) {
  const l = Object.entries(je).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de")); if (!l.length) return "";
  const rest = l.length - hoechstens;
  return `in der Bibliothek: ${l.slice(0, hoechstens).map(([b, n]) => `${b} ${n}`).join(", ")}${rest > 0 ? ` und ${rest} ${rest === 1 ? "weiterer Bereich" : "weitere Bereiche"}` : ""}`;
}
/** Leistenmeldung: „Familienakte verarbeitet 4 von 97 · Datei 4 von 97 · Seite 12 von 40 · Name.pdf“ → Titel vor dem ersten „ · “, Rest als Text. */
const leiste = (t: string) => { const i = t.indexOf(" · "); return i < 0 ? { titel: t, text: "" } : { titel: t.slice(0, i), text: t.slice(i + 3) }; };
(window as unknown as { FamilienakteRahmen?: FamilienakteRahmen }).FamilienakteRahmen = {
  ocr: async (c) => (await (await import("./wfpdf-kern")).ocrZeilen(c)).map((z) => ({ text: z.text, y: z.y, x: z.x, w: z.w, h: z.h, ...(z.unsicher ? { unsicher: z.unsicher.map((u) => ({ s: u.s, l: u.l })) } : {}) })),
  ocrGenau: async (c) => { const lk = await import("./lesekern"); const k = await import("./wfpdf-kern");
    return (await lk.mitGenau(() => k.ocrZeilen(c))).map((z) => ({ text: z.text, y: z.y, x: z.x, w: z.w, h: z.h, ...(z.unsicher ? { unsicher: z.unsicher.map((u) => ({ s: u.s, l: u.l })) } : {}) })); },
  nativ: ordnerNativDa,
  lernen: lernenVomOrganizer,
  wach: async () => ({
    start: (t) => { const l = leiste(t); return arbeitDienst.start(l.text, l.titel); },
    update: (t, n, gesamt) => { const l = leiste(t); return arbeitDienst.update(l.text, n, gesamt, l.titel); },
    stop: () => arbeitDienst.stop(),
  }),
  lesart: { lesen: leserWahl, waehlen: leserWaehlen },
  textNutzen: {
    lesen: stapelTextNutzen,
    waehlen: (an) => stapelTextNutzenWaehlen(an === true),
    hoeren: (f) => { const h = () => f(stapelTextNutzen()); window.addEventListener(STAPEL_TEXT_NUTZEN_EREIGNIS, h); return () => window.removeEventListener(STAPEL_TEXT_NUTZEN_EREIGNIS, h); },
  },
  stapelOrdner: { gemerkt: stapelOrdnerGemerkt, waehlen: stapelOrdnerWaehlen, wieder: stapelOrdnerWieder },
  kiDirekt: async () => (await import("./akte-ki")).claudeDirekt(),
  ich: ichRahmen,
  ichImText: ichImTextRahmen,
  personImText: personImTextRahmen,
  haushalt: haushaltRahmen,
  personenStand: personenStandRahmen,
  // 2.28.138: der Organizer fragt vor jedem Kopieren und Senden hier nach – darum auch die Rückfrage bei Text in einer anderen Sprache
  leckPruefen: async (text) => {
    const { leckVorDemSenden, kennungenMit } = await import("./claude-direkt"), l = leckVorDemSenden(String(text || ""), akteProfil());
    if (l.leck || await fremdFrage(text)) return l;
    // 2.28.139 (Bitte der Datei-Organizer-Sitzung): welche Briefe fremdsprachig sind, damit nur sie zurückbleiben und nicht der ganze Teil
    const kennungen = kennungenMit(String(text || ""), fremdOffen);
    return { leck: true, grund: FREMD_NEIN, ...(kennungen.length ? { kennung: kennungen[0] } : {}), kennungen };
  },
  fremdFragt: true,
  // derselbe Schalter wie lib/claude-akte.ts gesundheitVerdecken() – hier ohne Import (das Modul lädt beim Start der Akte)
  gesundheitZurKi: () => { try { return localStorage.getItem("familienakte-ki-gesundheit-v1") === "frei" ? "frei" : "verdeckt"; } catch { return "verdeckt"; } },
  privateAkte: { bereit: async () => { const grund = await (await import("./organizer-private-akte")).privateAkteBereit(); return grund ? { ok: false, grund } : { ok: true }; } },
  privateBrain: { bereit: async () => { const grund = await (await import("./organizer-private-akte")).privateAkteBereit("private-brain"); return grund ? { ok: false, grund } : { ok: true }; } },
  ordnerWaehlen: async () => {
    try { const r = await ordnerHolen("Ordner für den Datei-Organizer wählen – alle Dateien darin (auch in Unterordnern)"); return { name: r.name, dateien: r.dateien }; }
    catch (e) { if (istAbbruch(e)) return null; throw e; }
  },
};

/** 2.28.125 (3): Organizer-Ziel „Private Akte“ – EINE benannte Zeile „An die Private Akte übergeben · k von n“, Antwort an den Organizer
 *  zuerst („angenommen“), dann je Datei ein Brief (abgelegt = im Pro-Tresor für die Private Akte, fehler = Grund). Nichts in den Eingang. */
// 2.28.134: dasselbe für das dritte Ziel „Private Brain Pro“ (Fach eingang-private-brain).
const TRESOR_VORGANG: Record<TresorOrganizerZiel, { id: string; name: string; an: string }> = {
  "private-akte": { id: "organizer-private-akte", name: "An die Private Akte übergeben", an: "an die Private Akte" },
  "private-brain": { id: "organizer-private-brain", name: "An Private Brain Pro übergeben", an: "an Private Brain Pro" },
};
async function anDiePrivateAkte(uid: string, fertig: Array<{ pfad: string; datei: File }>, index: string | null, unbestaetigt: number, je: BriefAntwort[], fehlt: string[],
  antwort: (ok: boolean, text: string, je?: BriefAntwort[], neu?: boolean) => void, ziel: TresorOrganizerZiel = "private-akte") {
  const { id: PA_ID, name: PA_NAME, an } = TRESOR_VORGANG[ziel];
  annahme.ende();
  if (!fertig.length) { antwort(false, privateAkteAntwort({ gesendet: 0, gesamt: 0, fehler: 0, unbestaetigt }, ziel), je, fehlt.length > 0); return; }
  antwort(true, `${fertig.length} ${fertig.length === 1 ? "Datei geht" : "Dateien gehen"} ${an} …`, [...je, ...fertig.map((k) => ({ uebergabe: uid, pfad: k.pfad, name: k.datei.name, stand: "angenommen" as const, text: `Geht ${an} …` }))], fehlt.length > 0);
  vorgangMelden({ id: PA_ID, name: PA_NAME, n: 0, gesamt: fertig.length });
  const { anPrivateAkte } = await import("./organizer-private-akte");
  // 2.28.142: jede Datei meldet sich sofort (vorher alle erst nach der letzten)
  const { ergebnis, ohneSortierung } = await mitDienst({ art: "uebergabe", titel: PA_NAME }, (dienst) => anPrivateAkte(uid, fertig, index, (k) => { vorgangMelden({ id: PA_ID, name: PA_NAME, n: k, gesamt: fertig.length }); dienst.stand(`${k} von ${fertig.length}`, k, fertig.length); }, ziel,
    (r) => window.dispatchEvent(new CustomEvent(ORGANIZER_BRIEF_PA, { detail: { uebergabe: uid, ziel, ...r } })), dienst.signal)).finally(() => vorgangEnde(PA_ID));
  const gesendet = ergebnis.filter((r) => r.stand === "abgelegt").length;
  const ort = gesendet ? (await (await import("./pro-verbund")).uebergabeTresor(ziel).catch(() => null))?.ort : undefined;
  const text = privateAkteAntwort({ gesendet, gesamt: fertig.length, fehler: fertig.length - gesendet, unbestaetigt, ohneSortierung, ort }, ziel);
  vorgangMelden({ id: PA_ID, name: PA_NAME, fertig: true, text });
  window.dispatchEvent(new CustomEvent(ORGANIZER_MELDUNG_PA, { detail: { ok: gesendet === fertig.length && !ohneSortierung, text } }));
}
const ORGANIZER_BRIEF_PA = "familienakte:organizer-brief-private-akte", ORGANIZER_MELDUNG_PA = "familienakte:organizer-meldung-private-akte";

export const ORGANIZER_ADRESSE = "apps/organizer/index.html";
/** Nur im Organizer Bestätigtes, schon als eigene Kopie der Akte gelesen; `uebergabe` = Kennung für die Antworten je Datei. */
export type OrganizerUebergabe = { uebergabe: string; dateien: Array<{ pfad: string; datei: File }>; index: File };

/** dateien (B5): gerade gezogene Blätter aus „Ablegen › Fotografieren › Mehrere Seiten“ – gehen in den Organizer wie hineingezogen. */
/** Klaus 10.12.2026 (Tablet, Vergleich mit der Privaten Akte): der Organizer ist ein Werkzeug im Vollbild – oben nur eine flache Zeile
 *  „Datei-Organizer · ‹ Akte“, keine Kopfleiste, kein Menü, keine Suche, kein Pfad, kein Seitentitel der Akte darüber. „‹ Akte“ (auch Esc
 *  und das Zurück des Geräts) führt zur Startseite der Akte (HS2 10.12.); die Arbeit im Organizer bleibt in seinem Speicher. Hülle wie in der
 *  Privaten Akte (app.js `fRahmen`: Name + Unterzeile, Meldung, Glocke, „‹ Akte“); die Akte darunter ist unsichtbar (`organizer-offen`),
 *  nur ihre Fenster (z. B. die Glocke „Erinnerung“) dürfen darüber. */
export function OrganizerSeite({ sichtbar, onZurueck, onUebergabe, akteBereit, dateien = null, onDateienGenommen }: {
  /** Der Rahmen bleibt geladen, auch wenn man mit „‹ Akte“ zur Akte geht (P0, Gerätetest 2.28.118: nach dem Zurückkommen war die
   *  importierte Datei weg – der Organizer hält Einzeldateien im Arbeitsspeicher). Unsichtbar = versteckt, nicht ausgehängt. */
  sichtbar: boolean; onZurueck: () => void; onUebergabe: (u: OrganizerUebergabe) => Promise<boolean>;
  /** 2.28.121 A3: vor dem Übergeben – null = Akte lesbar (still neu geöffnet, falls nötig), sonst der Grund für jede Datei. */
  akteBereit?: () => Promise<string | null>; dateien?: File[] | null; onDateienGenommen?: () => void }) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  const uebergabe = useRef(onUebergabe); uebergabe.current = onUebergabe;
  const bereitRef = useRef(akteBereit); bereitRef.current = akteBereit;
  // 2.28.121 A2: „Organizer leeren“ aus einer Meldung der Akte → Seite Organizer, der Rahmen bekommt „fa-organizer-leeren“.
  useEffect(() => { const h = () => window.setTimeout(() => rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-leeren" }, location.origin), 300);
    window.addEventListener(ORGANIZER_LEEREN, h); return () => window.removeEventListener(ORGANIZER_LEEREN, h); }, []);
  const [bereit, setBereit] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string; neu?: boolean; /** ganzer Satz mit allen Bereichen */ ganz?: string; ansehen?: boolean } | null>(null);
  const lauf = useRef(new Map<string, { gesamt: number; abgelegt: number; aktualisiert?: number; zurueck: string[]; fehlt: string[]; bereiche: Record<string, number> }>());
  const zurueck = useRef(onZurueck); zurueck.current = onZurueck;
  const knopf = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const an = async (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== rahmen.current?.contentWindow) return;
      const d = (e.data || {}) as { typ?: string; id?: unknown; index?: unknown; dateien?: unknown; fehlen?: unknown; ziel?: unknown };
      if (d.typ === "fa-organizer-bereit") { setBereit(true); return; }
      if (d.typ === "fa-speicher-frei") { window.dispatchEvent(new Event(AKTE_NEU_OEFFNEN)); return; }
      if (d.typ !== "fa-organizer-uebergabe" || typeof d.id !== "string" || d.id.length > 160) return;
      const uid = d.id;
      const antwort = (ok: boolean, text: string, je: BriefAntwort[] = [], neu = false) => { setMeldung({ ok, text, neu }); rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-angenommen", id: uid, ok, text, je: je.map(({ pfad, name, stand, text: t }) => ({ pfad, name, stand, text: t })) }, location.origin); };
      const roh = Array.isArray(d.dateien) ? d.dateien : [];
      const liste = roh.filter((x): x is { pfad: string; datei: File } => !!x && typeof (x as { pfad?: unknown }).pfad === "string" && (x as { datei?: unknown }).datei instanceof Blob);
      if (!liste.length || liste.length !== roh.length || liste.length > ORGANIZER_RAHMEN_MAX) { antwort(false, liste.length > ORGANIZER_RAHMEN_MAX ? `Höchstens ${ORGANIZER_RAHMEN_MAX} Dateien auf einmal.` : "Keine Dateien angekommen."); return; }
      // 0. 2.28.121 A3 (Klaus 15.12.2026: „0 von 10 angenommen … Ist der Tresor offen?“ – die Akte war seit dem Start ohne Aktenordner):
      //    ohne lesbare Akte startet die Übergabe nicht; jede Datei bekommt den Grund, nichts wird kopiert.
      // 2.28.125 (3): Ziel „Private Akte“ braucht den offenen Pro-Tresor, nicht die eigene Akte
      const ziel = zielLesen(d.ziel);
      const nichtBereit = (ziel !== "familienakte" ? await (await import("./organizer-private-akte")).privateAkteBereit(ziel)
        : bereitRef.current ? await bereitRef.current().catch(() => AKTE_NICHT_LESBAR) : null)
        // 2.28.144: liegt die Akte in einem anderen Tresor als die übrigen Pro-Apps, erst fragen, wohin
        || (ziel !== "familienakte" ? await (await import("./uebergabe-ort")).uebergabeOrtKlaeren(ziel).then((ok) => ok ? null : "Übergabe abgebrochen – es wurde nichts übergeben.", (e) => e instanceof Error ? e.message : "Der gemeinsame Tresor ist nicht erreichbar.") : null);
      if (nichtBereit) {
        antwort(false, nichtBereit, liste.map((x) => ({ uebergabe: uid, pfad: x.pfad, name: x.pfad.split(/[\\/]/).filter(Boolean).pop() || "Datei", stand: "fehler", text: nichtBereit })));
        return;
      }
      // 1. Jede Datei vollständig zur Akte kopieren, bevor irgendetwas „angenommen“ heißt.
      const je: BriefAntwort[] = [], fehlt: string[] = [], kopien: Array<{ pfad: string; datei: File }> = [];
      annahme.start(liste.length);
      for (const [i, x] of liste.entries()) {
        annahme.stand(i, liste.length, "liest die Dateien ein");
        const name = x.pfad.split(/[\\/]/).filter(Boolean).pop() || "Datei";
        const k = await dateiKopieren(x.datei, name);
        if (k) kopien.push({ pfad: x.pfad, datei: k });
        else { fehlt.push(name); je.push({ uebergabe: uid, pfad: x.pfad, name, stand: "fehlt", text: `„${name}“ ließ sich nicht lesen – bitte neu hinzufügen.` }); }
      }
      // 2. Nur von dir Bestätigtes geht in die Akte; alles andere bleibt im Organizer (E5/E6).
      const plan = typeof d.index === "string" ? organizerRahmenPlan(d.index, kopien.map((k) => ({ pfad: k.pfad, name: k.datei.name, size: k.datei.size }))) : { index: null, mehrdeutig: [] as string[], grund: "" };
      // 2.28.122: Text je Datei aus der Nachricht (vom Organizer gelesen) – in den Index, wo der keinen trägt
      const texte = new Map<string, string>();
      for (const x of roh as Array<{ pfad?: unknown; text?: unknown }>) if (typeof x?.pfad === "string" && typeof x.text === "string" && x.text.trim()) texte.set(x.pfad.split(/[\\/]/).filter(Boolean).pop()!.toLocaleLowerCase("de"), x.text.slice(0, 300000));
      if (plan.index && texte.size) plan.index = indexMitTexten(plan.index, texte);
      const sortierung = plan.index ? organizerUebernahme(plan.index, kopien.map((k) => k.datei), FAWOGA_LIFE_AREAS) : null;
      const doppelName = (k: { datei: File }) => plan.mehrdeutig.includes(k.datei.name.toLocaleLowerCase("de"));
      const fertig = kopien.filter((k) => !doppelName(k) && !!sortierung?.vorschlaege.get(organizerSchluessel(k.datei))?.fertig);
      const offen = kopien.filter((k) => !fertig.includes(k));
      for (const k of offen) je.push({ uebergabe: uid, pfad: k.pfad, name: k.datei.name, stand: "unbestaetigt", text: doppelName(k) ? "Gleicher Name in mehreren Unterordnern – bitte umbenennen, dann bestätigen." : `${(sortierung?.vorschlaege.get(organizerSchluessel(k.datei))?.offen) || (plan.index ? "Im Organizer noch nicht eingeordnet" : "Noch nicht von dir bestätigt")} – bleibt im Organizer.` });
      if (ziel !== "familienakte") { await anDiePrivateAkte(uid, fertig, plan.index, offen.length, je, fehlt, antwort, ziel); return; }
      let ok = fertig.length > 0;
      if (fertig.length) {
        try { ok = await uebergabe.current({ uebergabe: uid, dateien: fertig, index: new File([plan.index!], ORGANIZER_INDEX, { type: "application/json" }) }); } catch { ok = false; }
        for (const k of fertig) je.push({ uebergabe: uid, pfad: k.pfad, name: k.datei.name, stand: ok ? "angenommen" : "fehler", text: ok ? "Wird in die Familienakte abgelegt …" : "Die Familienakte konnte die Datei nicht annehmen. Ist der Tresor offen?" });
        if (ok) { lauf.current.set(uid, { gesamt: fertig.length, abgelegt: 0, zurueck: [], fehlt: [...fehlt], bereiche: {} }); annahme.stand(0, fertig.length, "legt ab und verknüpft"); }
      }
      if (!ok || !fertig.length) annahme.ende(); // nichts zum Ablegen (oder abgewiesen): die Antwort im Organizer sagt es, keine Zeile bleibt stehen
      const mehrdeutig = offen.filter(doppelName).length;
      antwort(ok, fertig.length && !ok ? "Die Familienakte konnte die Dateien nicht annehmen. Ist der Tresor offen?"
        : organizerRahmenAntwort({ angenommen: fertig.length, unbestaetigt: offen.length - mehrdeutig, fehlt, mehrdeutig, fehlen: Array.isArray(d.fehlen) ? d.fehlen.length : 0, ohneIndex: !plan.index }), je, fehlt.length > 0);
    };
    const hoer = (e: MessageEvent) => { void an(e); };
    window.addEventListener("message", hoer);
    return () => window.removeEventListener("message", hoer);
  }, []);
  // 2.28.125 (3): Briefe und Schlussmeldung des Ziels „Private Akte“ – direkt an den Rahmen bzw. in die Leiste der Hülle
  useEffect(() => {
    const brief = (e: Event) => { const a = (e as CustomEvent<BriefAntwort & { ziel?: TresorOrganizerZiel }>).detail; if (a) rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-brief", id: a.uebergabe, pfad: a.pfad, name: a.name, stand: a.stand, text: a.text, ...(a.text === SCHON_IN_AKTE ? { schonDa: true } : {}), ziel: a.ziel === "private-brain" ? "private-brain" : "private-akte" }, location.origin); };
    const meldung = (e: Event) => { const m = (e as CustomEvent<{ ok: boolean; text: string }>).detail; if (m) setMeldung({ ok: m.ok, text: m.text }); };
    window.addEventListener(ORGANIZER_BRIEF_PA, brief); window.addEventListener(ORGANIZER_MELDUNG_PA, meldung);
    return () => { window.removeEventListener(ORGANIZER_BRIEF_PA, brief); window.removeEventListener(ORGANIZER_MELDUNG_PA, meldung); };
  }, []);
  // R5: jede Datei meldet einzeln, ob sie in der Akte liegt – oder mit Grund zurück an ihre Zeile im Organizer.
  useEffect(() => {
    const brief = (e: Event) => {
      const a = (e as CustomEvent<BriefAntwort>).detail; if (!a) return;
      rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-brief", id: a.uebergabe, pfad: a.pfad, name: a.name, stand: a.stand, text: a.text, ...(a.text === SCHON_IN_AKTE ? { schonDa: true } : {}), ziel: "familienakte" }, location.origin); // 2.28.142: der Organizer zählt je Ziel
      const l = lauf.current.get(a.uebergabe); if (!l) return;
      if (a.stand === "abgelegt") { l.abgelegt++; if (a.bereich) l.bereiche[a.bereich] = (l.bereiche[a.bereich] || 0) + 1; if (a.text === SCHON_IN_AKTE) l.aktualisiert = (l.aktualisiert || 0) + 1; } else l.zurueck.push(`„${a.name}“ – ${a.text}`);
      const fertig = l.abgelegt + l.zurueck.length >= l.gesamt;
      // HS2 14.12.: „Neu hinzufügen“ nur, wenn in DIESER Übergabe wirklich eine Datei fehlte – und dann steht es auch im Satz
      const satz = (wo: string) => `${fertig ? "✓ " : ""}${l.abgelegt} von ${l.gesamt} in der Familienakte abgelegt${wo ? ` – ${wo}` : ""}.${schonInAkteText(l.aktualisiert || 0)}${l.zurueck.length ? ` Zurück im Organizer: ${l.zurueck.join(" · ")}` : ""}${l.fehlt.length ? ` Nicht lesbar: ${l.fehlt.map((n) => `„${n}“`).join(", ")} – bitte neu hinzufügen.` : ""}`;
      const wo = fertig ? bereicheText(l.bereiche) : "";
      setMeldung({ neu: l.fehlt.length > 0, ok: !l.zurueck.length && !l.fehlt.length, text: satz(wo), ganz: satz(fertig ? bereicheText(l.bereiche, 40) : ""), ansehen: fertig && l.abgelegt > 0 });
      if (fertig) { lauf.current.delete(a.uebergabe); annahme.ende(l.abgelegt, l.zurueck.length, wo); }
      else annahme.stand(l.abgelegt + l.zurueck.length, l.gesamt, "legt ab und verknüpft");
    };
    window.addEventListener(ORGANIZER_BRIEF, brief);
    return () => window.removeEventListener(ORGANIZER_BRIEF, brief);
  }, []);
  const genommen = useRef(onDateienGenommen); genommen.current = onDateienGenommen;
  useEffect(() => {
    if (!bereit || !dateien?.length) return;
    rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-dateien", id: crypto.randomUUID(), dateien }, location.origin);
    genommen.current?.();
  }, [bereit, dateien]);
  useEffect(() => {
    if (!sichtbar) return;
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") zurueck.current(); };
    const geraet = () => zurueck.current();
    window.addEventListener("keydown", taste);
    window.addEventListener("familienakte:zurueck", geraet);
    const vorher = document.body.style.overflow; document.body.style.overflow = "hidden";
    document.documentElement.classList.add("organizer-offen");
    // HS2: die Akte darunter ist für Tab-Taste und Screenreader weg (inert + aria-hidden) – außer solange eines ihrer Fenster offen ist
    // (z. B. die Glocke „Erinnerung“ aus der Leiste), das liegt in der Akte und muss bedienbar sein.
    const akte = document.getElementById("root");
    const sperren = () => { if (!akte) return; const fenster = !!akte.querySelector(".modal-backdrop"); akte.toggleAttribute("inert", !fenster); if (fenster) akte.removeAttribute("aria-hidden"); else akte.setAttribute("aria-hidden", "true"); };
    sperren();
    const wache = akte ? new MutationObserver(sperren) : null;
    wache?.observe(akte!, { childList: true, subtree: true });
    knopf.current?.focus();
    return () => { window.removeEventListener("keydown", taste); window.removeEventListener("familienakte:zurueck", geraet); document.body.style.overflow = vorher; document.documentElement.classList.remove("organizer-offen"); wache?.disconnect(); akte?.removeAttribute("inert"); akte?.removeAttribute("aria-hidden"); };
  }, [sichtbar]);
  // Versteckt bleibt nur der Halter mit dem Rahmen; Kennzeichen und Leiste gibt es nur, solange der Organizer zu sehen ist.
  return createPortal(<div className="pro-verbund-rahmen organizer-vollbild" hidden={!sichtbar} data-organizer-halter data-organizer-seite={sichtbar ? (bereit ? "bereit" : "laedt") : undefined} role="dialog" aria-modal="true" aria-label="Datei-Organizer">
    {sichtbar && <div className="pro-verbund-kopf organizer-kopf" data-organizer-kopf>
      <h2>Datei-Organizer<small>Dateien sortieren, dann an die Akte übergeben</small></h2>
      {meldung && <span className={`organizer-meldung${meldung.ok ? "" : " schlecht"}`} role="status" aria-live="polite" title={meldung.ganz || meldung.text} data-organizer-meldung>{meldung.text}</span>}
      {meldung?.ansehen && <button type="button" className="button secondary klein" onClick={() => window.dispatchEvent(new CustomEvent(VORGANG_ZIEL, { detail: { ziel: "bibliothek-neu" } }))} title="Die eben abgelegten Unterlagen in der Dokumentenbibliothek zeigen" data-organizer-ansehen>Ansehen</button>}
      {meldung?.neu && <button type="button" className="button secondary klein" onClick={() => rahmen.current?.contentWindow?.postMessage({ typ: "fa-organizer-zeigen", ziel: "ordner" }, location.origin)} data-organizer-neu-hinzufuegen>Neu hinzufügen</button>}
      <span className="organizer-glocke"><NotizKnopf/></span>
      <button ref={knopf} type="button" className="button secondary klein organizer-zurueck" onClick={() => zurueck.current()} aria-label="Datei-Organizer schließen, zurück zur Familienakte" data-organizer-zurueck><ChevronLeft size={16}/> Akte</button>
    </div>}
    <iframe ref={rahmen} className="organizer-rahmen" src={ORGANIZER_ADRESSE} title="Datei-Organizer" data-organizer-rahmen/>
  </div>, document.body);
}
