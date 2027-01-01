/** Werkzeug „Stapel prüfen“: ein geführter Ablauf an EINER Stelle.
 *  1 Wählen (PDF, Ordner oder schon vorhandene PDFs) · 2 Trennen (PDF-Leser, Schnitte: Trennblatt = sicher, sonst Vorschlag) ·
 *  Modus „akte“: 3 Einordnen (je Brief Bereich, Titel, Datum, Absender, Termine mit Textstelle; „Stimmt“) · 4 Ablegen.
 *  Modus „organizer“: nach dem Trennen gehen die Teile an die App, fertig (kein Einordnen, keine KI; „Weiter ohne Trennen“).
 *  Ohne App-Namen und ohne eigenen Speicher: alles Anwendungsbezogene kommt über den Anschluss (./anschluss.ts). */
import { eingabeLesen } from "./ordner-waehlen";
import { kleinLesen, kleinMerken } from "./lernen";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, FileText, Folder, GripVertical, Layers, Pencil, Plus, Printer, RefreshCw, Scissors, Share2, Trash2, Undo2, X } from "lucide-react";
import { PdfLeser, type LeserSteuerung } from "./pdf-leser";
import "./stapel-pruefen.css";
import type { StapelAnalyse } from "./dienste";
import { fertigeBriefe, kleingedrucktAnwenden, kleingedrucktFinden, lesbareAngabenLesen, lesbarName, nameSaeubern, teileAusSchnitten, teilKopfzeile, teilName, teilPruefen, teilText, titelSchlecht, type KleinArt, type KleinWahl, type LeseStand, type StapelSeite, type TeilVorschlag } from "./kern/index.ts";
import { STAND_FASSUNG, type StapelStand } from "./kern/stand.ts";
import { seitenZusammenfuegen, zfDazu, zfEntfernen, zfQuellen, zfVerschieben, type PdfLib, type ZfEintrag } from "./kern/index.ts";
import { ZusammenContainer, type ZfZug } from "./zusammen-container";
import { Aktiv, LaufZeile, kurzAus, laufKurz, laufText, phaseVon } from "./aktiv";
import { KI_STUECK, kiAlles, kiSortieren, kiTextPruefen, lernZaehlen, type KiBerichtigung, type KiOcrTeil, type KiSortVorschlag, type KiTeil, type LernEintrag } from "./ki-bearbeiten";
import { lernpaarMerken } from "./kern/unsicher.ts";
import { kopfVorgabe } from "./kern/benennen.ts";
import { trennAntwortLesen, trennAuftrag, trennStellen, trennUnsicher, trennZusammenfassung, vorschlagAnwenden, vorschlagGilt, type TrennVorschlag } from "./kern/trennstellen.ts";
import { KiKopierFenster, type KopierSchritt } from "./ki-kopieren";
import { ziehenAnfangen, zielVor } from "./ziehen";
import { karteEinordnen, type KiEinordnung } from "./ki-einordnen";
import { anschlussPruefen, type BriefEintrag, type BriefVorgabe, type KopieBrief, type KopieWahl, type StapelAnschluss, type StapelQuelle, type StapelTeil, type VorhandenesPdf } from "./anschluss";
export type { BriefVorgabe, StapelQuelle } from "./anschluss";

function stelleLesen(schluessel: string, k: string): number { try { return Number((JSON.parse(localStorage.getItem(schluessel) || "{}") as Record<string, number>)[k]) || 0; } catch { return 0; } }
function stelleMerken(schluessel: string, k: string, i: number) {
  try { const m = JSON.parse(localStorage.getItem(schluessel) || "{}") as Record<string, number>; delete m[k]; m[k] = i; const e = Object.entries(m).slice(-20); localStorage.setItem(schluessel, JSON.stringify(Object.fromEntries(e))); } catch { /* nur diese Sitzung */ }
}

type Karte = BriefVorgabe & { /** Frist aus „Mit KI bearbeiten“ (an = beim Ablegen eintragen) */ kiFrist?: { datum: string; was: string; an: boolean }; stimmt: boolean; geladen: boolean; /** Vorschlag von KI (Marke an der Karte) */ vonKi?: boolean; termine: Record<string, { an: boolean; datum: string }>; /** Name der lesbaren Kopie, von Hand geändert */ dateiname?: string };
type Ergebnis = { docIds: Record<string, string>; fehler: string[]; termine: number; kopien?: { ordner: string; namen: string[] }; /** nicht abgelegt, nur Kopien */ nurKopien?: boolean };

const SCHRITTE_AKTE = ["Wählen", "Trennen", "Einordnen", "Ablegen"] as const;
const SCHRITTE_ORGANIZER = ["Wählen", "Trennen", "Übergeben"] as const;
const deutsch = (d: string | null | undefined) => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : "–"; };
const kopfCache = new Map<string, TeilVorschlag>();
const istPdf = (f: Pick<File, "name" | "type">) => /\.pdf$/i.test(f.name) || f.type === "application/pdf";

export type StapelWerkzeugProps = {
  a: StapelAnschluss;
  /** PDFs, die schon bei der App liegen (Schritt Wählen) */
  vorhanden?: VorhandenesPdf[];
  /** Was die App zu den übergebenen Teilen weiß (Schritt Einordnen, Modus „akte“) */
  briefe?: Record<string, BriefEintrag>;
  /** false = die App hat noch keinen Speicher (Weiter gesperrt, Hinweis `texte.ohneSpeicher`) */
  bereit: boolean;
  /** Angefangener Stapel („Später weitermachen“) – das Werkzeug beginnt dort, wo es gemerkt wurde. */
  fortsetzen?: StapelStand<File> | null;
  onClose: () => void;
};

export function StapelWerkzeug({ a: an, vorhanden = [], briefe = {}, bereit, fortsetzen = null, onClose }: StapelWerkzeugProps) {
  const organizer = an.modus === "organizer";
  const SCHRITTE: readonly string[] = organizer ? SCHRITTE_ORGANIZER : SCHRITTE_AKTE;
  const { Info: InfoPopover, Datum: DatumFeld } = an.ui;
  const d = an.dienste;
  /** Paket 119 Punkt 11: Dateiname fett, einzeilig; mit `oeffnen` ein Textlink in die Vorschau der App */
  const dateiLink = (name: string, holen: () => File | Promise<File> | null | undefined, extra: Record<string, string> = {}) => an.oeffnen
    ? <button type="button" className="text-link stapel-dateilink" title={`${name} ansehen`} onClick={() => void Promise.resolve(holen()).then((f) => { if (f) an.oeffnen!(f); }).catch((e) => setHinweis(e instanceof Error ? e.message : "Die Datei ließ sich nicht öffnen."))} {...extra}>{name}</button>
    : <span className="stapel-zeile-text" title={name}>{name}</span>;
  const ein = organizer ? undefined : an.einordnen;
  /** KI-Anschluss für „Text mit KI prüfen“ (Trennen, beide Modi) und „Mit KI bearbeiten“ (Einordnen) */
  const kiAn = an.ki || ein?.bearbeiten;
  const dateiVon = an.dateiVon, textVon = an.textVon;
  // Namen und Speicher kommen nur aus dem Anschluss – fehlt dort etwas, sagt das Werkzeug es sofort (statt still ohne Namen zu arbeiten).
  const anschlussFehlt = useMemo(() => anschlussPruefen(an), [an]);
  const [standId] = useState(() => fortsetzen?.id || (globalThis.crypto?.randomUUID?.() ?? `stand-${Date.now()}`));
  // Was „Im Hintergrund vorbereiten“ gelesen hat (oder noch liest), übernimmt das Werkzeug beim Öffnen und beginnt bei Schritt 2.
  const [vomHintergrund] = useState(() => an.hintergrund?.uebernehmen() || null);
  const [schritt, setSchritt] = useState<number>(fortsetzen ? fortsetzen.schritt : vomHintergrund ? 1 : 0);
  const [gewaehlt, setGewaehlt] = useState<StapelQuelle[]>(fortsetzen ? fortsetzen.quellen.map((q) => ({ key: q.key, name: q.name, itemId: q.itemId, file: q.datei, source: q.source || "Datei" })) : vomHintergrund?.quellen || []);
  const [imHg, setImHg] = useState(() => an.hintergrund?.stand()?.laeuft ? an.hintergrund.stand()!.text || "wird gelesen …" : "");
  // 2.28.120 Punkt 10: „Anhalten“ im Hintergrund – sofort „Hält an …“, hält nach der aktuellen Datei an
  const [hgHalt, setHgHalt] = useState(() => !!(an.hintergrund?.stand() as { haltWunsch?: boolean } | null)?.haltWunsch);
  // Klaus 10.12.2026 (2.28.112, 40-Seiten-Stapel): war das Fenster offen, als der Hintergrund fertig wurde, blieb es bei „1 Wählen · Weiter (0)“ –
  // das Ergebnis lag ungenutzt im Speicher. Jetzt steht groß „✓ n Briefe bereit – Jetzt prüfen“ (springt zu „2 Trennen“).
  const [bereitBriefe, setBereitBriefe] = useState<number | null>(null);
  useEffect(() => { an.hintergrund?.fenster(true); return () => an.hintergrund?.fenster(false); }, [an.hintergrund]);
  useEffect(() => an.hintergrund?.hoeren((j) => { setImHg(j?.laeuft ? j.text || "wird gelesen …" : ""); setHgHalt(!!(j as { haltWunsch?: boolean } | null)?.haltWunsch && !!j?.laeuft); setBereitBriefe(!organizer && j && !j.laeuft && j.briefe > 0 ? j.briefe : null); if (j && !j.laeuft && j.fehler) setHinweis(j.fehler); }), [an.hintergrund]);
  const vorhandenePdfs = vorhanden;
  const dateiRef = useRef<HTMLInputElement>(null);
  const ordnerRef = useRef<HTMLInputElement>(null);
  const [alleZeigen, setAlleZeigen] = useState(false);
  const dazu = (files: File[]) => { const f = files.filter(istPdf).sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, "de", { numeric: true })); if (f.length) setGewaehlt((alt) => [...alt, ...f.filter((file) => !alt.some((g) => g.key === `d|${file.name}|${file.size}|${file.lastModified}`)).map((file) => ({ key: `d|${file.name}|${file.size}|${file.lastModified}`, name: file.name, file, source: "file-picker" as const }))]); };
  // Schritt 2
  const [k, setK] = useState(fortsetzen?.k || 0);
  // Block D: beim Weitermachen die gemerkten Schnitte des gezeigten Stapels und die schon geplanten davor
  const wiederTrennen = useRef(fortsetzen?.trennen || null);
  const gemerktePlaene = useRef(fortsetzen?.plaene || []);
  // Ergebnis gehört zu genau einem Stapel (Schlüssel): nach „Zurück“ zeigt Schritt 2 nie die Schnitte des vorigen Stapels.
  const [gelesen, setGelesen] = useState<{ key: string; a: StapelAnalyse } | null>(null);
  const [stand, setStand] = useState("");
  const [fehler, setFehler] = useState("");
  const [hinweis, setHinweis] = useState("");
  // Paket 119 Punkt 8: Genau/Schnell im Fenster – dieselbe Wahl wie in den Einstellungen der App (beide Richtungen)
  const [lesart, setLesart] = useState<"genau" | "schnell" | null>(() => an.lesart?.lesen() || null);
  useEffect(() => an.lesart?.hoeren(() => setLesart(an.lesart!.lesen())), [an]);
  const [schnitte, setSchnitte] = useState<Map<number, "sicher" | "vorschlag" | "hand">>(new Map());
  const [plaene, setPlaene] = useState<Array<{ q: StapelQuelle; file: File; analyse: StapelAnalyse; teile: number[][]; drehung?: Record<number, number> }>>([]);
  const [arbeit, setArbeit] = useState("");
  const [masse, setMasse] = useState(false);
  const laufend = useRef<File | null>(null);
  // 2.28.120 Punkte 8–10: Fortschritt als Zahlen (Aktivitätszeichen + benannter Balken), „Anhalten“ mit „Hält an …“, „Später“ hält das Lesen an
  type Lauf = { seite: number; n: number; erkennen: boolean; bewegt: number; fortgesetzt: boolean; datei?: number; dateien?: number; name?: string;
    /** 2.28.121 (DO über HS3): Briefe und Seiten bisher – für die Live-Liste der fertig gelesenen Briefe */ teile?: number[][]; seiten?: readonly StapelSeite[] };
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [haelt, setHaelt] = useState(false);
  const haltNachDatei = useRef(false);
  const spaeterRef = useRef(false);
  const neuRef = useRef(false);
  const [neuLauf, setNeuLauf] = useState(0);
  const laufVon = (t: string, st?: LeseStand, extra: Partial<Lauf> = {}) => st ? setLauf({ seite: st.seite, n: st.n, erkennen: !!st.erkennen, bewegt: Date.now(), fortgesetzt: /fortgesetzt/.test(t), teile: st.teile, seiten: st.seiten, ...extra }) : undefined;
  const [sicherIds, setSicherIds] = useState<Set<string>>(() => new Set(fortsetzen?.einordnen?.sicher || []));
  const [nurUnsicher, setNurUnsicher] = useState(false);
  // Schritt 3/4
  const [ids, setIds] = useState<string[]>(fortsetzen?.briefe || []);
  const [karten, setKarten] = useState<Record<string, Karte>>(fortsetzen?.einordnen?.karten || {});
  // je Brief: Zeilen (Textschicht der Kopie), Scan-Zeit und – für Vorschau und „Ansehen“ (Klaus 10.12.2026: „man sieht nicht, welcher Brief hinter der Karte steckt“) – seine Seiten im Stapel
  const herkunft = useRef<Record<string, { zeilen: Array<Array<{ text: string; y: number; x?: number; w?: number; h?: number }> | null>; scan: number; seiten?: number[]; /** 2.28.122: alle Teile desselben Stapels (Hinweis „Seite passt evtl. zu Brief k“) */ alle?: number[][]; file?: File; analyse?: StapelAnalyse; drehung?: Record<number, number>; /** von Hand gesetzt (DO über HS3) */ hand?: { titel?: string; datum?: string }; /** gemerktes Vorschaubild (Weitermachen) */ bild?: string }>>(fortsetzen ? { ...fortsetzen.herkunft } : {});
  // Ablage (ab Werk) oder „Nur lesbare Kopien“ (nicht abgelegt, bei der App erledigt)
  const [ablage, setAblage] = useState<"akte" | "kopien">(fortsetzen?.einordnen?.ablage || "akte");
  const [ansicht, setAnsicht] = useState<string | null>(null);
  const [kopie, setKopieRoh] = useState<KopieWahl>(() => ein?.kopie?.lesen() || { an: false, uhrzeit: false, ordner: null, ort: null });
  const setKopie = (w: KopieWahl) => { setKopieRoh(w); ein?.kopie?.schreiben(w); };
  const [kopieFehler, setKopieFehler] = useState("");
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !arbeit) onClose(); }; window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc); }, [onClose, arbeit]);

  // Android/Windows-App: echte Ordnerwahl (Klaus 10.12.2026), Ordner gemerkt; im Browser die Ordnerwahl des Browsers.
  const [gemerkterOrdner, setGemerkterOrdner] = useState(() => (an.ordner?.nativ() ? an.ordner.gemerkt()?.name || "" : ""));
  // Paket 119 Punkt 2 (Klaus am Tablet: „Trennblatt drucken“ tat nichts): Druckweg der App; klappt er nicht, das Trennblatt als PDF
  // teilen (Drucker-App, Mail, Speichern) – und immer sagen, was passiert ist. Nie still.
  const trennblattDrucken = async () => {
    setHinweis("");
    let datei: File;
    try { const r = await fetch(new URL(an.texte.trennblatt.pfad, document.baseURI)); if (!r.ok) throw new Error(String(r.status)); datei = new File([await r.blob()], an.texte.trennblatt.dateiname, { type: "application/pdf" }); }
    catch { setHinweis("Das Trennblatt ließ sich nicht laden. Bitte die App neu laden."); return; }
    let ergebnis: unknown = "fehler";
    try { ergebnis = await an.drucken(datei); } catch { ergebnis = "fehler"; }
    if (ergebnis !== "fehler" && ergebnis !== "nicht-druckbar" && ergebnis !== false) { setHinweis("Druckdialog geöffnet – Trennblatt einmal drucken und zwischen zwei Briefe legen."); return; }
    if (an.teilen) {
      try { const t = await an.teilen(datei); setHinweis(t === "abgebrochen" ? "Drucken ging hier nicht; Teilen abgebrochen." : "Drucken ging hier nicht – das Trennblatt ist als PDF zum Weitergeben da (z. B. an eine Drucker-App)."); return; } catch { /* unten */ }
    }
    const url = URL.createObjectURL(datei); const a = document.createElement("a"); a.href = url; a.download = datei.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    setHinweis("Drucken ging hier nicht – das Trennblatt wurde als PDF heruntergeladen.");
  };
  const ordnerNativ = async (wieder: boolean) => {
    setHinweis(""); setArbeit("Ordner wird gelesen …");
    try {
      if (!an.ordner) return;
      const r = wieder ? await an.ordner.wieder() : await an.ordner.waehlen();
      if (!r) return;
      setGemerkterOrdner(an.ordner.gemerkt()?.name || "");
      if (!r.dateien.length) { setHinweis(`Im Ordner „${r.name}“ liegen keine PDFs.`); return; }
      dazu(r.dateien); setHinweis(`${r.dateien.length} ${r.dateien.length === 1 ? "PDF" : "PDFs"} aus „${r.name}“ übernommen.`);
    } catch (e) { if ((e as DOMException)?.name !== "AbortError") setHinweis(e instanceof Error ? e.message : "Der Ordner ließ sich nicht lesen."); }
    finally { setArbeit(""); }
  };
  const jetztPruefen = () => {
    const j = an.hintergrund?.uebernehmen(); setBereitBriefe(null); if (!j) return;
    setGewaehlt(j.quellen); setK(0); setHinweis(j.fehler); setSchritt(1);
  };
  /** Dateien holen, Lesen im Hintergrund starten, Fenster zu – weiterarbeiten; die Meldung „n Briefe bereit zum Prüfen“ öffnet wieder hier. */
  const imHintergrund = async () => {
    setArbeit("Stapel werden geholt …");
    try {
      const quellen: StapelQuelle[] = [];
      for (const g of gewaehlt) quellen.push(g.file ? g : { ...g, file: await dateiVon(g.itemId!) });
      if (!an.hintergrund?.starten(quellen)) { setHinweis("Es wird schon ein Stapel im Hintergrund vorbereitet – bitte warten, bis die Meldung kommt."); return; }
      onClose();
    } catch (e) { setHinweis(e instanceof Error ? e.message : "Die Stapel ließen sich nicht holen."); }
    finally { setArbeit(""); }
  };

  // ---------- Zusammenführen-Container (Seiten/PDFs sammeln, ordnen, als ein PDF) ----------
  const [zf, setZf] = useState<ZfEintrag[]>(fortsetzen?.zusammen?.eintraege || []);
  const [entnommen, setEntnommen] = useState<Record<string, number[]>>(fortsetzen?.zusammen?.entnommen || {});
  const entnommenRef = useRef(entnommen); entnommenRef.current = entnommen;
  const [zfOffen, setZfOffen] = useState(!!fortsetzen?.zusammen?.eintraege.length);
  const [zfErgebnis, setZfErgebnis] = useState<{ name: string; file: File } | null>(null);
  const [zfAnsicht, setZfAnsicht] = useState<ZfEintrag | null>(null);
  /** gelesene Stapel (Datei + Seiten) für Vorschau, Text je Seite und das Zusammenführen */
  const zfDaten = useRef(new Map<string, { file: File; analyse: StapelAnalyse }>());
  const [, setZfGeladen] = useState(0);
  const quelleDaten = async (qKey: string) => {
    const da = zfDaten.current.get(qKey); if (da) return da;
    const q = gewaehlt.find((g) => g.key === qKey); if (!q) throw new Error("Dieser Stapel ist nicht mehr gewählt.");
    const file = q.file || await dateiVon(q.itemId!);
    const analyse = await d.stapelLesen(file);
    const x = { file, analyse }; zfDaten.current.set(qKey, x); setZfGeladen((n) => n + 1); return x;
  };
  // nach „Weitermachen“: Seiten im Container brauchen ihre Stapel (gelesen aus dem Seitenspeicher, ohne neue Texterkennung)
  useEffect(() => { for (const q of new Set(zf.map((e) => e.qKey))) if (!zfDaten.current.has(q)) void quelleDaten(q).catch(() => undefined); }, [zf]); // eslint-disable-line react-hooks/exhaustive-deps
  const zfAblegen = (zug: ZfZug, vorId: string | null) => {
    setZfErgebnis(null);
    if (zug.art === "eintrag") { setZf((l) => zfVerschieben(l, zug.id, vorId)); return; }
    const name = gewaehlt.find((g) => g.key === zug.qKey)?.name || "PDF";
    if (zug.art === "seite") { const dreh = zug.qKey === aktuell?.key ? drehung[zug.seite] : undefined; setZf((l) => zfDazu(l, [{ qKey: zug.qKey, seite: zug.seite, name, ...(dreh ? { drehung: dreh } : {}) }], vorId)); return; }
    void quelleDaten(zug.qKey).then(({ analyse }) => setZf((l) => zfDazu(l, analyse.seiten.map((_, seite) => ({ qKey: zug.qKey, seite, name })), vorId)))
      .catch((e) => setHinweis(e instanceof Error ? e.message : "Das PDF ließ sich nicht lesen."));
  };
  /** „Als ein PDF zusammenführen“: genau diese Seiten in dieser Reihenfolge; der Text je Seite wandert mit (keine neue Texterkennung).
   *  Ganz verwendete Stapel verlassen die Liste, aus den übrigen fallen die entnommenen Seiten weg; das neue PDF wird ein eigener Stapel. */
  const zusammenfuehren = async () => {
    if (!zf.length) return;
    setArbeit("Wird zusammengeführt …");
    try {
      const bytes: Record<string, Uint8Array> = {}; const seiten = [];
      for (const e of zf) { const q = await quelleDaten(e.qKey); bytes[e.qKey] ||= new Uint8Array(await q.file.arrayBuffer()); seiten.push(q.analyse.seiten[e.seite]); }
      const pdf = await seitenZusammenfuegen(bytes, zf, await an.pdfLib() as PdfLib, an.texte.programm);
      const jetzt = new Date(); const zeit = `${String(jetzt.getHours()).padStart(2, "0")}-${String(jetzt.getMinutes()).padStart(2, "0")}-${String(jetzt.getSeconds()).padStart(2, "0")}`;
      const name = `Zusammengeführt – ${zf.length} ${zf.length === 1 ? "Seite" : "Seiten"} ${zeit}.pdf`;
      const file = new File([pdf as BlobPart], name, { type: "application/pdf", lastModified: jetzt.getTime() });
      await d.stapelVorbelegen(file, seiten);
      const { ganz, entnommen: neu } = zfQuellen(zf, Object.fromEntries([...zfDaten.current].map(([k2, v]) => [k2, v.analyse.seiten.length])));
      const ent = { ...entnommen }; for (const [q, l] of Object.entries(neu)) ent[q] = [...new Set([...(ent[q] || []), ...l])].sort((a, b) => a - b);
      for (const q of ganz) delete ent[q];
      setEntnommen(ent); entnommenRef.current = ent;
      if (aktuell && neu[aktuell.key]) setWegWahl((m) => { const x = new Map(m); for (const i of neu[aktuell.key]) x.set(i, "zusammengeführt"); return x; });
      const ohne = (qKey: string, t: number[][]) => t.map((teil) => teil.filter((x) => !(neu[qKey] || []).includes(x))).filter((teil) => teil.length);
      setPlaene((alt) => alt.filter((p) => !ganz.includes(p.q.key)).map((p) => ({ ...p, teile: ohne(p.q.key, p.teile) })));
      gemerktePlaene.current = gemerktePlaene.current.filter((p) => !ganz.includes(p.qKey)).map((p) => ({ ...p, teile: ohne(p.qKey, p.teile) }));
      const liste = [...gewaehlt.filter((g) => !ganz.includes(g.key)), { key: `z|${jetzt.getTime()}`, name, file, source: "Zusammengeführt" }];
      setGewaehlt(liste);
      if (schritt === 1) setK(aktuell && !ganz.includes(aktuell.key) ? liste.findIndex((g) => g.key === aktuell.key) : liste.length - 1);
      setZf([]); setZfErgebnis({ name, file });
      (globalThis as { __zfErgebnis?: unknown }).__zfErgebnis = { name, seiten: seiten.length, datei: file }; // für die Probe (tests/ui/stapel-zusammen)
    } catch (e) { setHinweis(e instanceof Error ? e.message : "Zusammenführen ging nicht."); }
    finally { setArbeit(""); }
  };

  // ---------- 2 Trennen: aktuellen Stapel lesen ----------
  const aktuell = gewaehlt[k];
  const [aktuelleDatei, setAktuelleDatei] = useState<File | null>(null);
  useEffect(() => {
    if (schritt !== 1 || !aktuell) return;
    let aus = false; setFehler(""); setStand("Stapel ansehen …"); setLauf(null); setHaelt(false);
    void (async () => {
      try {
        const file = aktuell.file || await dateiVon(aktuell.itemId!);
        if (aus) return; setAktuelleDatei(file);
        const a = await d.stapelLesen(file, (t, st) => { if (!aus) { setStand(t); laufVon(t, st); } });
        if (aus) return;
        zfDaten.current.set(aktuell.key, { file, analyse: a });
        const w = wiederTrennen.current && wiederTrennen.current.qKey === aktuell.key ? wiederTrennen.current : null;
        const vorWeg = new Map([...Object.entries(a.wegGrund || {}).map(([i, g]) => [Number(i), g] as [number, string]), ...(entnommenRef.current[aktuell.key] || []).map((i) => [i, "zusammengeführt"] as [number, string])]);
        const klein = kleingedrucktFinden(a.seiten, [...vorWeg.keys()]); setKlein(klein);
        if (w) { wiederTrennen.current = null; setSchnitte(new Map(w.schnitte as Array<[number, "sicher" | "vorschlag" | "hand"]>)); setWegWahl(new Map(w.weg)); setDrehung(w.drehung || {}); }
        else {
          // Rückseiten mit Kleingedrucktem: gemerkte Wahl je Art, sonst „an den vorherigen Brief anhängen“
          const lern = kleinLesen(an.speicher.kleingedruckt);
          let st: { schnitte: Map<number, "sicher" | "vorschlag" | "hand">; weg: Map<number, string> } = { schnitte: new Map(a.vorschlag.schnitte), weg: vorWeg };
          for (const k of klein) st = kleingedrucktAnwenden(st.schnitte, st.weg, k.seite, lern[k.art]?.wahl || "anhaengen");
          setSchnitte(st.schnitte); setWegWahl(st.weg); setDrehung({});
        }
        setGelesen({ key: aktuell.key, a });
      } catch (e) {
        if (aus) return;
        if ((e as Error)?.name === "StapelAbgebrochen" && neuRef.current) { neuRef.current = false; setNeuLauf((x) => x + 1); return; } // „Neu starten“
        if ((e as Error)?.name === "StapelAbgebrochen" && spaeterRef.current) return; // „Später weitermachen“ während des Lesens: Fenster geht zu
        if ((e as Error)?.name === "StapelAbgebrochen") { setFehler(""); setSchritt(0); setHinweis(`„${aktuell.name}“ angehalten – die gelesenen Seiten sind gemerkt. Beim nächsten Mal geht es dort weiter.`); return; }
        setFehler(e instanceof Error ? e.message : "Der Stapel ließ sich nicht lesen.");
      }
    })();
    return () => { aus = true; };
  }, [schritt, k, aktuell?.key, neuLauf]); // eslint-disable-line react-hooks/exhaustive-deps
  // 2.28.120 Punkt 8: gesperrte Knöpfe nennen ihren Grund – antippbar (aria-disabled), der Tipp zeigt den Grund; echtes disabled nur „läuft gerade“
  const [grund, setGrund] = useState("");
  useEffect(() => { if (!grund) return; const t = setTimeout(() => setGrund(""), 5000); return () => clearTimeout(t); }, [grund]);
  useEffect(() => { setGrund(""); }, [schritt, k, gewaehlt.length, gelesen]); // nach dem Weitergehen gilt der Grund nicht mehr
  const gesperrt = (g: string | false, los: () => void) => g ? { "aria-disabled": true as const, title: `Gesperrt: ${g}`, "data-gesperrt": g, onClick: () => setGrund(g) } : { onClick: () => { setGrund(""); los(); } };
  const anhaltenLesen = () => { setHaelt(true); if (aktuelleDatei) d.stapelAbbrechen(aktuelleDatei); };
  // 2.28.122: „Neu starten“ bricht einen echten Stillstand SOFORT ab (auch wenn eine Seite hängt) und liest dieselbe Datei ab den gemerkten Seiten
  const neuStarten = () => { neuRef.current = true; setLauf(null); if (aktuelleDatei) d.stapelAbbrechen(aktuelleDatei, true); };
  const analyse = schritt === 1 && gelesen && gelesen.key === aktuell?.key ? gelesen.a : null;
  const n = analyse?.seiten.length || 0;
  // Weglassen (Klaus 09.12.): vorgeschlagen (Trennblatt, leer, fast leer, doppelt) schon grau; je Seite weglassen/zurückholen
  const [wegWahl, setWegWahl] = useState<Map<number, string>>(new Map());
  const [klein, setKlein] = useState<Array<{ seite: number; art: KleinArt }>>([]);
  const kleinWaehlen = (seite: number, art: KleinArt, wahl: KleinWahl) => {
    const st = kleingedrucktAnwenden(schnitte, wegWahl, seite, wahl); setSchnitte(st.schnitte); setWegWahl(st.weg); kleinMerken(an.speicher.kleingedruckt, art, wahl);
  };
  const [drehung, setDrehung] = useState<Record<number, number>>({});
  const weg = useMemo(() => new Set(wegWahl.keys()), [wegWahl]);
  const weglassen = (i: number) => setWegWahl((alt) => { const m = new Map(alt); if (m.has(i)) m.delete(i); else m.set(i, "von dir"); return m; });
  const teile = useMemo(() => analyse ? teileAusSchnitten(n, schnitte.keys(), weg) : [], [analyse, n, schnitte, weg]);
  const teilVon = useMemo(() => { const m = new Map<number, number>(); teile.forEach((t, i) => t.forEach((s) => m.set(s, i))); return m; }, [teile]);
  const sicher = !!analyse?.vorschlag.mitTrennblatt;
  const umschalten = (i: number) => setSchnitte((alt) => { const m = new Map(alt); if (m.has(i)) m.delete(i); else m.set(i, "hand"); return m; });
  // PDF-Leser: Seiten, Zeichnen nur sichtbarer Seiten, Kopf „Brief 3 von 12 · 2 unsicher · 3 Seiten weggelassen“
  const leser = useRef<LeserSteuerung | null>(null);
  const [korr, setKorr] = useState(0); // Korrekturen unsicherer Wörter ändern den Text in der Analyse
  const leserSeiten = useMemo(() => analyse ? d.leserSeiten(analyse) : [], [analyse, korr]); // eslint-disable-line react-hooks/exhaustive-deps
  const trennKiWortRef = useRef<((w: { seite: number; zeile: number; s: number; l: number }, neu: string | null) => boolean) | null>(null);
  const onWort = useCallback((w: { seite: number; zeile: number; s: number; l: number }, neu: string | null) => { if (!analyse || !aktuelleDatei) return; if (trennKiWortRef.current?.(w, neu)) return; void d.stapelKorrigieren(aktuelleDatei, analyse, w.seite, w.zeile, w.s, w.l, neu); setKorr((n) => n + 1); }, [analyse, aktuelleDatei]);
  // „Alle als richtig“ lässt sich zurücknehmen (Klaus 10.12.2026)
  const [alleRichtigVorher, setAlleRichtigVorher] = useState<{ key: string; vorher: Awaited<ReturnType<StapelAnschluss["dienste"]["stapelAlleRichtig"]>> } | null>(null);
  const onAlleRichtig = useCallback(() => { if (!analyse || !aktuelleDatei) return; const key = aktuell?.key || ""; const p = d.stapelAlleRichtig(aktuelleDatei, analyse); setKorr((n) => n + 1); void p.then((vorher) => setAlleRichtigVorher(vorher.size ? { key, vorher } : null)); }, [analyse, aktuelleDatei, aktuell]);
  const alleRichtigZurueck = () => { if (!analyse || !aktuelleDatei || !alleRichtigVorher) return; const v = alleRichtigVorher.vorher; setAlleRichtigVorher(null); void d.stapelAlleRichtigZurueck(aktuelleDatei, analyse, v); setKorr((n) => n + 1); };
  // ---------- „Text mit KI prüfen“ im Schritt Trennen (Paket 119, HS2/Klaus 14.12.: in BEIDEN Modi, aus den unsicheren Wörtern lernen) ----------
  // Haken je Brief (erste Seite) und EIN Haken „Alle“; Vorschläge als markierte Wörter im Leser (seite = Seite im Stapel); übernehmen →
  // Text berichtigt + Lernpaar, ablehnen → nichts gelernt. Pseudonymisiert, in Stücken, ohne Schlüssel Kopierweg.
  const [trennBer, setTrennBer] = useState<{ key: string; liste: KiBerichtigung[] }>({ key: "", liste: [] });
  const [trennWahl, setTrennWahl] = useState<{ key: string; t: Set<number> }>({ key: "", t: new Set() });
  const trennListe = useMemo(() => (trennBer.key && trennBer.key === aktuell?.key ? trennBer.liste : []), [trennBer, aktuell?.key]);
  const trennGewaehlt = useMemo(() => (trennWahl.key === aktuell?.key ? trennWahl.t : new Set<number>()), [trennWahl, aktuell?.key]);
  const leserSeitenKi = useMemo(() => !trennListe.length ? leserSeiten : leserSeiten.map((sx, x) => {
    const ber = trennListe.filter((b) => b.seite === x); if (!ber.length) return sx;
    return { ...sx, zeilen: (sx.zeilen || []).map((z, j) => { const bz = ber.filter((b) => b.zeile === j); if (!bz.length) return z;
      const uns = (z.unsicher || []).filter((u) => !bz.some((b) => u.s < b.s + b.l && u.s + u.l > b.s));
      return { ...z, unsicher: [...uns, ...bz.map((b) => ({ s: b.s, l: b.l, ki: b.neu, schutz: b.schutz }))].sort((a2, b2) => a2.s - b2.s) }; }) };
  }), [leserSeiten, trennListe]);
  trennKiWortRef.current = (w, neu) => {
    const b = trennListe.find((x) => x.seite === w.seite && x.zeile === w.zeile && x.s === w.s && x.l === w.l);
    if (!b || !analyse || !aktuelleDatei) return false;
    lern({ weg: "ocr", art: b.art, entscheidung: neu === null ? "abgelehnt" : neu === b.neu ? "angenommen" : "geaendert", stufe: b.schutz ? "geschuetzt" : "sicher" });
    const lp = kiAn?.lernpaare; if (lp && neu !== null && !b.schutz) try { lp.schreiben(lernpaarMerken(lp.lesen(), b.alt, neu)); } catch { /* nur wenn möglich */ }
    const delta = neu === null ? 0 : neu.length - b.l;
    setTrennBer((alt) => ({ key: alt.key, liste: alt.liste.filter((x) => x !== b).map((x) => x.seite === b.seite && x.zeile === b.zeile && x.s > b.s ? { ...x, s: x.s + delta } : x) }));
    if (neu !== null) { void d.stapelKorrigieren(aktuelleDatei, analyse, b.seite, b.zeile, b.s, b.l, neu); setKorr((k2) => k2 + 1); }
    return true;
  };
  // HS4 17.12. (H4): auch „Text mit KI prüfen“ im Trenn-Schritt hat die Gesundheits-Schleuse (Text des Briefs; „mitsenden“ nur dieser Lauf)
  const [trennGesperrt, setTrennGesperrt] = useState(0);
  const trennKiStart = async (mitGesund = false) => {
    setHinweis(""); setTrennGesperrt(0);
    if (!kiAn) { setHinweis(ein?.bearbeitenFehlt || "„Text mit KI prüfen“ ist hier nicht eingerichtet."); return; }
    const tor = kiAn.tor(); if (!tor) { setHinweis(kiAn.torFehlt || "Ohne Pseudonymisierung geht nichts an eine KI – die Maske fehlt."); return; }
    if (!analyse || !aktuell) return;
    const nr = [...trennGewaehlt].filter((t) => teile[t]).sort((a2, b2) => a2 - b2);
    if (!nr.length) { setHinweis("Bitte zuerst Briefe anhaken (oder „Alle“)."); return; }
    const key = aktuell.key, teileJetzt = teile;
    const briefText = (t: number) => teileJetzt[t].map((x) => (analyse.seiten[x]?.zeilen || []).map((z) => z.text).join("\n")).join("\n");
    const gesundNr = mitGesund || (globalThis as { __trennGesundAlt?: boolean }).__trennGesundAlt ? [] : nr.filter((t) => kiAn.gesundheit?.({ text: briefText(t) }));
    if (gesundNr.length) setTrennGesperrt(gesundNr.length);
    const nrSenden = nr.filter((t) => !gesundNr.includes(t));
    if (!nrSenden.length) { setHinweis(`${gesundNr.length} ${gesundNr.length === 1 ? "Gesundheitsunterlage" : "Gesundheitsunterlagen"} nicht gesendet – sonst nichts gewählt.`); return; }
    const ocrTeile: KiOcrTeil[] = nrSenden.map((t) => ({ id: String(t), seiten: teileJetzt[t].map((x) => ({ zeilen: (analyse.seiten[x]?.zeilen || []).map((z) => ({ text: z.text })) })) }));
    let zahl = 0;
    const dazu = (m: Map<string, KiBerichtigung[]>) => {
      const neu = [...m].flatMap(([t, l]) => l.map((b) => ({ ...b, seite: teileJetzt[Number(t)][b.seite] })));
      setTrennBer((alt) => ({ key, liste: [...(alt.key === key ? alt.liste.filter((b) => !neu.some((x) => x.seite === b.seite && x.zeile === b.zeile && x.s === b.s)) : []), ...neu] }));
      zahl += neu.length; return neu.length;
    };
    const melden = (fehler: string[] = [], abgebrochen = false) => setHinweis([abgebrochen ? "Angehalten – die fertigen Teile bleiben." : "",
      zahl > 0 ? `✦ ${zahl} ${zahl === 1 ? "Vorschlag" : "Vorschläge"} im Text markiert` : "✦ Nichts zu berichtigen", ...fehler].filter(Boolean).join(" "));
    setArbeit("KI wird vorbereitet …"); const ab = new AbortController(); kiAbbruch.current = ab;
    try {
      const weg0 = await kiAn.direkt(); const frager = "fragen" in weg0 ? weg0 : null; const grund = "grund" in weg0 ? weg0.grund : "";
      if (frager) setKiLauf({ i: 0, n: Math.ceil(ocrTeile.length / KI_STUECK) });
      const r = await kiTextPruefen(tor, frager, ocrTeile, { fortschritt: (i, n2) => setKiLauf({ i, n: n2 }), signal: ab.signal, jeStueck: (m) => { dazu(m); } });
      if ("leck" in r) setHinweis(`Nicht gesendet: „${r.leck}“ wäre lesbar geblieben.`);
      else if ("kopieren" in r) setKopierAuftrag({ titel: "Text mit KI prüfen", grund: `${grund} Darum über Kopieren.`, auftraege: r.kopieren.map((x) => ({ auftrag: x.auftrag, lesen: (a2: string) => { if (!/\[[\s\S]*\]/.test(a2)) return 0; dazu(x.lesen(a2)); melden(); return 1; } })) });
      else melden(r.fehler, !!r.abgebrochen);
    } catch (e) { setHinweis(e instanceof Error ? e.message : "Die KI ließ sich nicht fragen."); }
    finally { setArbeit(""); setKiLauf(null); kiAbbruch.current = null; }
  };
  const trennKiAlle = (i: number) => { const liste = trennListe.filter((x) => x.seite === i && !x.schutz).sort((a2, b2) => b2.zeile - a2.zeile || b2.s - a2.s); for (const b of liste) trennKiWortRef.current?.(b, b.neu); };
  const zeichne = useCallback((i: number, c: HTMLCanvasElement, breite: number, grad: number) => aktuelleDatei ? d.stapelSeiteZeichnen(aktuelleDatei, i, c, breite, grad) : Promise.resolve(), [aktuelleDatei]);
  const [seiteJetzt, setSeiteJetzt] = useState(0);
  // Klaus 10.12.2026: beim Wiederöffnen an der letzten Stelle weiter (je Stapel gemerkt; Bestätigungen stehen sofort in den gemerkten Seiten).
  const stelleKey = aktuelleDatei ? `${aktuelleDatei.name}|${aktuelleDatei.size}` : "";
  const gemerkteStelle = useMemo(() => (stelleKey ? stelleLesen(an.speicher.stelle, stelleKey) : 0), [stelleKey, an.speicher.stelle]); // gelesen, bevor der Leser „Seite 1“ meldet
  const gesprungen = useRef("");
  const beiSeite = useCallback((i: number) => { setSeiteJetzt(i); if (stelleKey && gesprungen.current === stelleKey) stelleMerken(an.speicher.stelle, stelleKey, i); }, [stelleKey, an.speicher.stelle]);
  useEffect(() => {
    if (!analyse || !stelleKey || gesprungen.current === stelleKey) return;
    const s = gemerkteStelle;
    const t = window.setTimeout(() => { if (s > 0 && s < analyse.seiten.length) leser.current?.zuSeite(s); gesprungen.current = stelleKey; }, 80);
    return () => window.clearTimeout(t);
  }, [analyse, stelleKey, gemerkteStelle]);
  const unsichere = useMemo(() => [...schnitte.entries()].filter(([, a]) => a === "vorschlag").map(([i]) => i).sort((a, b) => a - b), [schnitte]);
  const briefJetzt = (() => { for (let j = seiteJetzt; j >= 0; j--) { const t = teilVon.get(j); if (t !== undefined) return t; } return 0; })();
  const naechsteUnsichere = () => { const z = unsichere.find((i) => i > seiteJetzt) ?? unsichere[0]; if (z !== undefined) leser.current?.zuSeite(z, -60); };
  // Kopf je Brief: Absender und Datum aus dem gelesenen Text (Vorschlag der App), einmal je Text
  const [kopfInfo, setKopfInfo] = useState<Record<string, TeilVorschlag>>({});
  useEffect(() => {
    if (!analyse) return; let aus = false;
    void (async () => { for (const t of teile) { const text = teilText(analyse, t); const key = `${t[0]}|${text.length}`; if (aus) return; if (kopfCache.has(text)) { const v = kopfCache.get(text)!; setKopfInfo((alt) => alt[key] ? alt : { ...alt, [key]: v }); continue; }
      const v = await d.briefVorschlag(text, aktuell?.name || "Brief.pdf").catch(() => null); if (!v || aus) continue; kopfCache.set(text, v); setKopfInfo((alt) => ({ ...alt, [key]: v })); } })();
    return () => { aus = true; };
  }, [analyse, teile]);  
  // 2.28.121 (DO über HS3): Titel und Datum je Brief von Hand – an der Schnittlinie und in der Live-Liste antippbar; bleibt, auch wenn
  // später (neu) gelesen wird; geht mit dem Teil an die App (StapelTeil.titel/datum). Schlüssel: Stapel + erste Seite des Briefs.
  type Hand = { titel?: string; datum?: string };
  const [hand, setHand] = useState<Record<string, Hand>>({});
  const handKey = (seiten: number[]) => `${aktuell?.key || ""}|${seiten[0]}`;
  const vorschlagVon = (seitenAlle: readonly StapelSeite[] | undefined, seiten: number[]) => seitenAlle ? kopfInfo[`${seiten[0]}|${teilText({ seiten: seitenAlle as StapelSeite[] }, seiten).length}`] : undefined;
  const angabeVon = (seitenAlle: readonly StapelSeite[] | undefined, seiten: number[]) => {
    const h = hand[handKey(seiten)], v = vorschlagVon(seitenAlle, seiten);
    return { titel: h?.titel || "", vorschlag: v?.titel || "", absender: v?.absender || "", datum: h?.datum || v?.datum || "", vonHand: !!(h?.titel || h?.datum) };
  };
  const briefKopf = (t: number) => { const seiten = teile[t]; if (!analyse || !seiten) return ""; const b = angabeVon(analyse.seiten, seiten); return [b.titel || b.absender, b.datum ? deutsch(b.datum) : ""].filter(Boolean).join(" · "); };
  const [kopfForm, setKopfForm] = useState<{ key: string; nr: number; titel: string; datum: string; vorschlag: string; vorschlagDatum: string } | null>(null);
  const kopfOeffnen = (seitenAlle: readonly StapelSeite[] | undefined, seiten: number[], nr: number) => { const b = angabeVon(seitenAlle, seiten); const vd = (vorschlagVon(seitenAlle, seiten)?.datum || "").slice(0, 10);
    setKopfForm({ key: handKey(seiten), nr, titel: b.titel || b.vorschlag, datum: (b.datum || "").slice(0, 10), vorschlag: b.vorschlag, vorschlagDatum: vd }); };
  const kopfSpeichern = () => {
    if (!kopfForm) return; const titel = kopfForm.titel.trim();
    const vorher = hand[kopfForm.key];
    // 2.28.125 (DO über HS5): nur wirklich von Hand Gesetztes wird Vorgabe – nie das unverändert gespeicherte vorgeschlagene Datum (kern/benennen.ts)
    setHand((alt) => ({ ...alt, [kopfForm.key]: kopfVorgabe(kopfForm, vorher, !!(globalThis as { __kopfDatumAlt?: boolean }).__kopfDatumAlt) }));
    if (titel && kopfForm.vorschlag && titel !== kopfForm.vorschlag && titel !== vorher?.titel) try { an.titelLernen?.(kopfForm.vorschlag, titel); } catch { /* Lernen ist kein Muss */ }
    setKopfForm(null);
  };
  // Live-Liste (DO über HS3): während des Lesens je fertig gelesenem Brief eine Zeile; Vorschlag (Titel, Datum) wie oben, einmal je Text.
  const liveFertig = !analyse && schritt === 1 ? fertigeBriefe(lauf) : [];
  const fertigZahl = liveFertig.length;
  useEffect(() => {
    const seitenAlle = lauf?.seiten; if (!seitenAlle || !fertigZahl) return; let aus = false;
    void (async () => { for (const t of fertigeBriefe(lauf)) { const text = teilText({ seiten: seitenAlle as StapelSeite[] }, t); const key = `${t[0]}|${text.length}`; if (aus) return;
      if (kopfCache.has(text)) { const v = kopfCache.get(text)!; setKopfInfo((alt) => alt[key] ? alt : { ...alt, [key]: v }); continue; }
      const v = await d.briefVorschlag(text, aktuell?.name || "Brief.pdf").catch(() => null); if (!v || aus) continue; kopfCache.set(text, v); setKopfInfo((alt) => ({ ...alt, [key]: v })); } })();
    return () => { aus = true; };
  }, [fertigZahl, aktuell?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [liveAnsicht, setLiveAnsicht] = useState<{ nr: number; seiten: number[]; alle: readonly StapelSeite[]; file: File } | null>(null);

  type Plan = { q: StapelQuelle; file: File; analyse: StapelAnalyse; teile: number[][]; drehung?: Record<number, number> };
  /** Alle Stapel geplant: Teile an die App übergeben, dann Einordnen (Modus „organizer“: fertig). */
  const anlegen = async (neu: Plan[]) => {
    setArbeit("Briefe werden angelegt …");
    try {
      const alle: string[] = [], sicherNeu = new Set<string>();
      for (const [j, p] of neu.entries()) {
        setArbeit(`Briefe werden angelegt … Stapel ${j + 1} von ${neu.length}`);
        const ganz = p.teile.length === 1 && p.teile[0].length === p.analyse.seiten.length && !Object.values(p.drehung || {}).some((d) => d % 360);
        // Schmale Schnittstelle: fertige Teile mit ihrem Text an die App (ganz = das Original unverändert)
        const seitenJe = ganz ? [p.analyse.seiten.map((_, x) => x)] : p.teile;
        const dateien = ganz ? [p.file] : await d.stapelTeilen(p.file, p.analyse, p.teile, (nr, anz) => teilName(p.q.name, nr, anz), p.drehung);
        const fertigeTeile: StapelTeil[] = dateien.map((datei, x) => { const pr = teilPruefen(p.analyse, seitenJe[x] || [], seitenJe); const kz = teilKopfzeile(p.analyse, seitenJe[x] || []); const h = seitenJe[x]?.length ? hand[`${p.q.key}|${seitenJe[x][0]}`] : undefined;
          return { datei, text: teilText(p.analyse, seitenJe[x] || []), seiten: seitenJe[x] || [], ...(pr.length ? { pruefen: pr } : {}), ...(kz ? { kopfzeile: kz } : {}), ...(h?.titel ? { titel: h.titel } : {}), ...(h?.datum ? { datum: h.datum } : {}) }; });
        const ids = await an.uebergeben(p.q, fertigeTeile, !ganz);
        if (p.analyse.vorschlag.mitTrennblatt) ids.forEach((id) => sicherNeu.add(id));
        // je Brief die erkannten Zeilen seiner Seiten (für die Textschicht der lesbaren Kopie) und die Scan-Zeit
        ids.forEach((id, j) => { const h = seitenJe[j]?.length ? hand[`${p.q.key}|${seitenJe[j][0]}`] : undefined; herkunft.current[id] = { ...(h ? { hand: h } : {}), zeilen: (seitenJe[j] || []).map((x) => p.analyse.seiten[x]?.ocr ? p.analyse.seiten[x].zeilen : null), scan: p.file.lastModified || Date.now(), seiten: seitenJe[j] || [], alle: seitenJe, file: p.file, analyse: p.analyse, drehung: p.drehung }; });
        alle.push(...ids);
        void d.stapelVergessen(p.file);
      }
      setSicherIds(sicherNeu); setIds(alle); setKarten({});
      if (organizer) { setUebergeben(alle.length); setSchritt(2); return; }
      setSchritt(2);
    } catch (e) { setFehler(e instanceof Error ? e.message : "Die Briefe ließen sich nicht anlegen."); }
    finally { setArbeit(""); }
  };
  /** Modus „organizer“: „Weiter ohne Trennen“ – jede gewählte Datei geht ganz an die App, ohne Lesen. */
  const [uebergeben, setUebergeben] = useState<number | null>(null);
  const ohneTrennen = async () => {
    setArbeit("Dateien werden übergeben …");
    try {
      let zahl = 0;
      for (const [j, q] of gewaehlt.entries()) {
        setArbeit(`Dateien werden übergeben … ${j + 1} von ${gewaehlt.length}`);
        const file = q.file || await dateiVon(q.itemId!);
        zahl += (await an.uebergeben(q, [{ datei: file, text: "", seiten: [] }], false)).length;
      }
      setUebergeben(zahl); setSchritt(2);
    } catch (e) { setHinweis(e instanceof Error ? e.message : "Die Dateien ließen sich nicht übergeben."); }
    finally { setArbeit(""); }
  };
  /** Die schon geplanten Stapel vor dem gezeigten; nach „Weitermachen“ aus dem Gemerkten (Lesen kommt aus dem Seitenspeicher). */
  const bisher = async (): Promise<Plan[]> => {
    if (plaene.length >= k) return plaene.slice(0, k);
    const out = [...plaene];
    for (let j = out.length; j < k; j++) {
      const q = gewaehlt[j], g = gemerktePlaene.current.find((x) => x.qKey === q.key);
      setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} wird geholt …`);
      const file = q.file || await dateiVon(q.itemId!); const a = await d.stapelLesen(file, (t) => setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} · ${t}`));
      out.push({ q, file, analyse: a, teile: g?.teile || (a.teile.length ? a.teile : [a.seiten.map((_, i) => i)]), drehung: g?.drehung });
    }
    setArbeit(""); return out;
  };
  const weiterTrennen = async () => {
    if (!analyse || !aktuelleDatei || !teile.length) return;
    const neu = [...await bisher(), { q: aktuell, file: aktuelleDatei, analyse, teile, drehung }];
    setPlaene(neu);
    if (k + 1 < gewaehlt.length) { setK(k + 1); return; }
    await anlegen(neu);
  };
  /** Masse (Klaus 09.12.: „in 30ern oder mehr Dokumenten“): diesen Stapel wie gezeigt, alle übrigen mit dem Vorschlag übernehmen,
   *  ohne jeden einzeln anzusehen – Seite für Seite, mit Fortschritt; Abbrechen hält an, Gelesenes bleibt gemerkt. */
  const restUebernehmen = async () => {
    if (!analyse || !aktuelleDatei || !teile.length) return;
    const neu: Plan[] = [...await bisher(), { q: aktuell, file: aktuelleDatei, analyse, teile, drehung }];
    setMasse(true); haltNachDatei.current = false; setHaelt(false);
    try {
      for (let j = k + 1; j < gewaehlt.length; j++) {
        if (haltNachDatei.current) { const e = new Error("angehalten"); e.name = "StapelAbgebrochen"; throw e; } // „Anhalten“: nach der aktuellen Datei
        const q = gewaehlt[j];
        const file = q.file || await dateiVon(q.itemId!);
        laufend.current = file;
        setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} · ${q.name}`); setLauf(null);
        const a = await d.stapelLesen(file, (t, st) => { setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} · ${t}`); laufVon(t, st, { datei: j + 1, dateien: gewaehlt.length, name: q.name }); });
        neu.push({ q, file, analyse: a, teile: a.teile.length ? a.teile : [a.seiten.map((_, i) => i)] });
      }
      laufend.current = null; setPlaene(neu);
      await anlegen(neu);
    } catch (e) {
      laufend.current = null; setLauf(null); setHaelt(false);
      if ((e as Error)?.name === "StapelAbgebrochen" && spaeterRef.current) return;
      if ((e as Error)?.name === "StapelAbgebrochen") { setPlaene(neu); setArbeit(""); setFehler(`Angehalten nach ${neu.length} von ${gewaehlt.length} Stapeln. Gelesene Seiten sind gemerkt – „Alle übrigen übernehmen“ macht dort weiter.`); }
      else { setArbeit(""); setFehler(e instanceof Error ? e.message : "Der Stapel ließ sich nicht lesen."); }
    } finally { setMasse(false); setLauf(null); }
  };

  // ---------- Block D: Später weitermachen ----------
  /** Der Stand, wie er gerade ist – nur Daten (lib/stapel-kern/stand.ts), gespeichert in app/stapel-stand.ts. */
  const standJetzt = (): StapelStand<File> => {
    const geplant = plaene.length >= k ? plaene.slice(0, k).map((p) => ({ qKey: p.q.key, teile: p.teile, drehung: p.drehung })) : gemerktePlaene.current.slice(0, k);
    const hk: StapelStand<File>["herkunft"] = {};
    for (const id of ids) { const h = herkunft.current[id]; if (!h) continue; const bild = h.bild || (h.analyse && h.seiten?.length ? h.analyse.seiten[h.seiten[0]]?.bild : undefined);
      hk[id] = { zeilen: h.zeilen, scan: h.scan, seiten: h.seiten || [], ...(bild && bild.length < 400000 ? { bild } : {}) }; }
    const jetzt = new Date().toISOString();
    return { fassung: STAND_FASSUNG, id: standId, angelegt: fortsetzen?.angelegt || jetzt, geaendert: jetzt, schritt: Math.min(schritt, 2) as 0 | 1 | 2,
      quellen: gewaehlt.map((g) => ({ key: g.key, name: g.name, itemId: g.itemId, source: g.source, ...(!g.itemId && g.file ? { datei: g.file } : {}) })),
      k, plaene: geplant,
      trennen: schritt === 1 && analyse && aktuell ? { qKey: aktuell.key, schnitte: [...schnitte.entries()], weg: [...wegWahl.entries()], drehung } : (wiederTrennen.current || null),
      briefe: ids, herkunft: hk, ...(organizer ? {} : { einordnen: { karten, sicher: [...sicherIds], ablage } }), zusammen: { eintraege: zf, entnommen } };
  };
  const spaeter = async () => {
    // 2.28.120 Punkt 8: auch WÄHREND des Lesens – Lesen sicher anhalten (gelesene Seiten sind gemerkt), Stand merken, Fenster zu
    const liest = (schritt === 1 && !analyse && aktuelleDatei) || laufend.current;
    if (liest) { spaeterRef.current = true; if (aktuelleDatei && !analyse) d.stapelAbbrechen(aktuelleDatei); if (laufend.current) d.stapelAbbrechen(laufend.current); }
    setArbeit("Wird gemerkt …");
    try { if (await an.stand.merken(standJetzt())) onClose(); else { spaeterRef.current = false; setHinweis("Konnte nicht gemerkt werden (Speicher des Browsers voll oder gesperrt)."); } }
    finally { setArbeit(""); }
  };
  const SpaeterKnopf = () => <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => void spaeter()} title={arbeit ? `Gesperrt: ${arbeit}` : an.texte.spaeter} data-stapel-spaeter><span className="stapel-lang">Später weitermachen</span><span className="stapel-kurz">Später weiter</span></button>;
  // 2.28.141 (Fund HS5): Vorschläge der KI (Titel, Absender, Bereich, Frist) waren weg, wenn man den Eingang verließ oder das Fenster schloss. Solange es welche gibt, wird der Stand
  // nach dem Lauf und beim Verlassen von selbst gemerkt – er steht dann unter „Angefangene Stapel“. Gegenprobe-Schalter `__stapelKiMerkenAlt`.
  const vonSelbstMerken = useRef<() => void>(() => undefined);
  vonSelbstMerken.current = () => {
    if (organizer || schritt !== 2 || ergebnis || uebergeben !== null || !ids.length || !Object.values(karten).some((c) => c.vonKi) || (globalThis as { __stapelKiMerkenAlt?: boolean }).__stapelKiMerkenAlt) return;
    void Promise.resolve(an.stand.merken(standJetzt())).catch(() => undefined);
  };
  useEffect(() => () => vonSelbstMerken.current(), []);
  // fertig abgelegt: der angefangene Stapel ist erledigt
  useEffect(() => { if (ergebnis || uebergeben !== null) void an.stand.vergessen(standId); }, [ergebnis, uebergeben, standId, an.stand]);

  // ---------- 3 Einordnen: Vorschlag je Brief aus dem Kern ----------
  const items = useMemo(() => organizer ? [] : ids.map((id) => briefe[id]).filter(Boolean) as BriefEintrag[], [ids, briefe, organizer]);
  const laedt = useRef(new Set<string>());
  useEffect(() => {
    if (schritt !== 2) return;
    for (const it of items) {
      if (karten[it.id] || laedt.current.has(it.id) || !it.bereit) continue;
      laedt.current.add(it.id);
      void (async () => {
        let v = { titel: it.titel || it.name, bereich: it.bereich || ein?.allgemein[0] || "", datum: it.datum || null, absender: "" } as BriefVorgabe;
        try { const text = await textVon(it.id); const b = await d.briefVorschlag(text, it.name); v = { titel: b.titel, bereich: b.bereich, datum: b.datum, absender: b.absender }; } catch (e) { console.warn("Stapel prüfen: Vorschlag nicht gelesen", e); /* Vorschlag der App bleibt */ }
        // Block E: wieder eingelesene lesbare Kopie (Scan-Ordner) – ihre bestätigten Angaben gehen vor
        const k = await kopieAngaben(it.id); if (k) v = { titel: k.titel || v.titel, bereich: k.bereich || v.bereich, datum: k.datum || v.datum, absender: k.absender || v.absender };
        const h = herkunft.current[it.id]?.hand; if (h) v = { ...v, titel: h.titel || v.titel, datum: h.datum || v.datum }; // von Hand gesetzt (Schnittlinie/Live-Liste) bleibt
        setKarten((alt) => ({ ...alt, [it.id]: { ...v, stimmt: false, geladen: true, termine: {} } }));
      })();
    }
  }, [schritt, items, karten, textVon]);
  // „Mit KI einordnen“ (2.28.115, Klaus 10.12.2026): vorhandener Weg (Maske, Rückweg-Prüfung, KI-Fenster mit „Wer ist wer?“); zurück kommen
  // Bereich, Absender und – nur bei nichtssagendem Titel – „Absender – Art – Datum“ als Vorschlag; bestätigt wird wie immer mit „Stimmt“.
  const [kiStuecke, setKiStuecke] = useState<Array<{ id: string; name: string; text: string }> | null>(null);
  const kiOeffnen = async (auswahl?: BriefEintrag[]) => {
    setArbeit("Texte für die KI werden geholt …");
    try {
      const offen = auswahl || items.filter((it) => karten[it.id] && !karten[it.id].stimmt);
      const st: Array<{ id: string; name: string; text: string; bereich?: string }> = [];
      for (const it of offen) { const text = (await textVon(it.id).catch(() => "")).trim(); if (text) st.push({ id: it.id, name: karten[it.id].titel || it.name, text, bereich: karten[it.id].bereich }); }
      if (!st.length) { setFehler("Kein Brief mit gelesenem Text zum Einordnen."); return; }
      setKiStuecke(st);
    } finally { setArbeit(""); }
  };
  const kiEinordnen = (m: Map<string, KiEinordnung>) => setKarten((alt) => {
    const neu = { ...alt };
    for (const [id, a] of m) { const c = neu[id]; if (c) neu[id] = { ...karteEinordnen(c, a, items.find((x) => x.id === id)?.name || ""), stimmt: false, vonKi: true }; }
    return neu;
  });
  // ---------- „Mit KI bearbeiten“ (Block P3): Haken je Brief, zwei Wege, immer pseudonymisiert, nichts ohne Bestätigung ----------
  const [wahl, setWahl] = useState<Set<string>>(new Set());
  const [kiMenue, setKiMenue] = useState(false);
  const [kiLauf, setKiLauf] = useState<{ i: number; n: number } | null>(null);
  const [kiGesperrt, setKiGesperrt] = useState(0);
  const [kopierAuftrag, setKopierAuftrag] = useState<{ titel: string; grund: string; auftraege: KopierSchritt[] } | null>(null);
  const [kiBer, setKiBer] = useState<Record<string, KiBerichtigung[]>>({});
  const kiVorher = useRef<Record<string, Karte>>({});
  const kiWerte = useRef<Record<string, KiSortVorschlag>>({});
  const lern = (e: LernEintrag) => { const l = kiAn?.lernen; if (l) try { l.schreiben(lernZaehlen(l.lesen(), e)); } catch { /* Zählwerte nur, wenn möglich */ } };
  const kiVorschlaegeSetzen = (m: Map<string, KiSortVorschlag>) => setKarten((alt) => {
    const neu = { ...alt };
    for (const [id, v] of m) { const c = neu[id]; if (!c) continue;
      kiVorher.current[id] = c; kiWerte.current[id] = v;
      neu[id] = { ...c, titel: v.titel || c.titel, absender: v.absender || c.absender, bereich: v.bereich || c.bereich, datum: v.datum || c.datum, kiFrist: v.frist ? { ...v.frist, an: true } : c.kiFrist, vonKi: true, stimmt: false }; }
    return neu;
  });
  const KI_FELDER = ["titel", "absender", "bereich", "datum"] as const;
  /** „Stimmt“ an einer Karte mit KI-Vorschlag: je Feld angenommen oder von Hand geändert (nur Zählwert). */
  const kiBestaetigt = (id: string, c: Karte) => { const v = kiWerte.current[id]; if (!v) return;
    for (const f of KI_FELDER) if (v[f]) lern({ weg: "sortieren", art: f, entscheidung: c[f] === v[f] ? "angenommen" : "geaendert", stufe: "sicher" });
    delete kiWerte.current[id]; };
  const kiZurueck = (id: string) => { const v = kiVorher.current[id]; if (!v) return;
    if (kiWerte.current[id]) for (const f of KI_FELDER) if (kiWerte.current[id][f]) lern({ weg: "sortieren", art: f, entscheidung: "abgelehnt", stufe: "sicher" });
    delete kiWerte.current[id]; delete kiVorher.current[id]; setKarten((alt) => ({ ...alt, [id]: v })); };
  // Paket 119 Punkt 7 (Klaus 14.12.: „muss für 100 Teile taugen“): in Stücken, EIN Balken „Teil 3 von 8“, Anhalten behält die fertigen,
  // „In einem Zug“ = Text prüfen + einordnen + benennen; ohne Schlüssel Kopier-Aufträge mit Zählung.
  const kiAbbruch = useRef<AbortController | null>(null);
  const kiLetzter = useRef<{ weg: "alles" | "sortieren" | "ocr"; nur?: string[] } | null>(null);
  // ---------- 2.28.127 Vorschau H (HS5/Klaus 18.12.): „Trennstellen von Claude prüfen“ – nur auf Tipp, nur bei UNSICHEREN Stapeln,
  // pseudonymisiert (dieselbe Maske, Direkt mit Claude der App mit ihrer Leck-Prüfung, ohne Schlüssel Kopier-Weg); Gesundheit ab Werk nicht;
  // Claude ändert nie selbst: je Vorschlag Übernehmen/Verwerfen. Nie still: jeder Ausgang steht mit Grund da.
  const trennKiAn = an.trennKi || kiAn;
  const [claude, setClaude] = useState<{ key: string; liste: TrennVorschlag[]; zurueck: number[]; zahl: number } | null>(null);
  const [claudeLauf, setClaudeLauf] = useState<{ n: number; seit: number } | null>(null);
  const [claudeTakt, setClaudeTakt] = useState(0);
  const [claudeFehler, setClaudeFehler] = useState<{ key: string; grund: string } | null>(null);
  const [claudeGesund, setClaudeGesund] = useState("");
  const claudeAbbruch = useRef<AbortController | null>(null);
  useEffect(() => { if (!claudeLauf) return; const t = window.setInterval(() => setClaudeTakt((x) => x + 1), 1000); return () => window.clearInterval(t); }, [claudeLauf]);
  // Gegenprobe der Oberflächenprobe: __trennClaudeAlt = Stand vor 2.28.127 (kein Knopf)
  const claudeUnsicher = useMemo(() => analyse && !(globalThis as { __trennClaudeAlt?: boolean }).__trennClaudeAlt ? trennUnsicher(analyse, teile, unsichere) : { unsicher: false, gruende: [] as string[] }, [analyse, teile, unsichere]);
  const claudeAlle = claude && claude.key === aktuell?.key ? claude.liste.filter((v) => vorschlagGilt(v, schnitte)) : [];
  const claudeOffen = claudeAlle.filter((v) => v.urteil !== "stimmt");
  const claudeMark = new Map(claudeAlle.map((v) => [v.vor - 1, v]));
  const claudeFehlt = claudeFehler && claudeFehler.key === aktuell?.key ? claudeFehler.grund : "";
  const claudeStart = async (mitGesund = false) => {
    setHinweis(""); setClaudeGesund(""); setClaudeFehler(null);
    if (!analyse || !aktuell) return;
    const key = aktuell.key, fehlt = (grund: string) => setClaudeFehler({ key, grund });
    if (!trennKiAn) { fehlt(ein?.bearbeitenFehlt || "„Trennstellen prüfen“ ist hier nicht eingerichtet."); return; }
    const tor = trennKiAn.tor(); if (!tor) { fehlt(trennKiAn.torFehlt || "Ohne Pseudonymisierung geht nichts an eine KI – die Maske fehlt."); return; }
    const teileJetzt = teile;
    const text = teileJetzt.flat().map((x) => (analyse.seiten[x]?.zeilen || []).map((z) => z.text).join("\n")).join("\n");
    if (!mitGesund && trennKiAn.gesundheit?.({ text })) { setClaudeGesund(key); return; }
    const a = trennAuftrag(tor, analyse.seiten, teileJetzt, { extra: [...unsichere] });
    if (a.alleZurueck) { fehlt(`Nicht gesendet: auf ${a.zurueck.length === 1 ? "der Seite" : "allen Seiten"} wäre nach dem Verdecken noch etwas lesbar geblieben.`); return; }
    const zahl = trennStellen(teileJetzt).length;
    const lesen = (antwort: string) => { const v = trennAntwortLesen(tor, antwort, a.map, teileJetzt, a.gesendet); if (!v) return false; setClaude({ key, liste: v, zurueck: a.zurueck, zahl }); return true; };
    const ab = new AbortController(); claudeAbbruch.current = ab;
    setClaudeLauf({ n: zahl, seit: Date.now() }); setClaudeTakt(0);
    try {
      const weg0 = await trennKiAn.direkt();
      if ("grund" in weg0) { setKopierAuftrag({ titel: "Trennstellen prüfen", grund: `${weg0.grund} Darum über Kopieren.`, auftraege: [{ auftrag: a.auftrag, lesen: (x: string) => lesen(x) ? 1 : 0 }] }); return; }
      const antwort = await weg0.fragen(a.auftrag, ab.signal);
      if (!lesen(antwort)) fehlt("Die Antwort von Claude war nicht lesbar – nichts geändert. Noch einmal tippen.");
    } catch (e) { fehlt(ab.signal.aborted ? "Angehalten – nichts geändert." : `Claude prüfen ging nicht: ${e instanceof Error && e.message ? e.message : "unbekannter Fehler"} – nichts geändert.`); }
    finally { setClaudeLauf(null); claudeAbbruch.current = null; }
  };
  const claudeWeg = (v: TrennVorschlag) => setClaude((alt) => alt ? { ...alt, liste: alt.liste.filter((x) => x !== v) } : alt);
  const claudeUebernehmen = (vs: TrennVorschlag[]) => { setSchnitte((alt) => vs.reduce((m, v) => vorschlagAnwenden(m, v, "hand" as const), alt)); setClaude((alt) => alt ? { ...alt, liste: alt.liste.filter((x) => !vs.includes(x)) } : alt); };
  const seitenText = (l: number[]) => l.length === 1 ? `Seite ${l[0]}` : `Seite ${l.slice(0, -1).join(", ")} und ${l[l.length - 1]}`;
  /** `mitGesund`: „Diese n jetzt mitsenden“ – gilt nur für diesen Lauf (Prüfung Runde 2, M5) */
  const kiStart = async (weg: "alles" | "sortieren" | "ocr", nur?: string[], mitGesund = false) => {
    kiLetzter.current = { weg, nur };
    setKiMenue(false); setHinweis("");
    const ki = kiAn;
    if (!ki) { setHinweis(ein?.bearbeitenFehlt || "„Mit KI bearbeiten“ ist hier nicht eingerichtet."); return; }
    const tor = ki.tor(); if (!tor) { setHinweis(ki.torFehlt || "Ohne Pseudonymisierung geht nichts an eine KI – die Maske fehlt."); return; }
    const gewAlle = items.filter((it) => (nur ? nur.includes(it.id) : wahl.has(it.id)) && karten[it.id]);
    if (!gewAlle.length) { setHinweis("Bitte zuerst Briefe anhaken (oder „Alle“)."); return; }
    // 2.28.123 (HS4): Gesundheitsunterlagen bleiben bei „Gesundheit verdecken“ hier (die App entscheidet nach Bereich/Art)
    const gesund = mitGesund ? [] : gewAlle.filter((it) => ki.gesundheit?.({ bereich: karten[it.id]?.bereich, titel: karten[it.id]?.titel }));
    const gew = gewAlle.filter((it) => !gesund.includes(it));
    setKiGesperrt(gesund.length);
    if (!gew.length) { setHinweis(`${gesund.length} ${gesund.length === 1 ? "Gesundheitsunterlage" : "Gesundheitsunterlagen"} nicht gesendet – sonst nichts gewählt.`); return; }
    setArbeit("KI wird vorbereitet …");
    const ab = new AbortController(); kiAbbruch.current = ab;
    let sortZahl = 0, berZahl = 0;
    /** Berichtigungen an die Karten; gibt die Zahl zurück */
    const setzen = (m: Map<string, KiBerichtigung[]>) => { setKiBer((alt) => ({ ...alt, ...Object.fromEntries(m) })); const z = [...m.values()].reduce((a, l) => a + l.length, 0); berZahl += z; return z; };
    const sortiert = (m: Map<string, KiSortVorschlag>) => { kiVorschlaegeSetzen(m); sortZahl += m.size; return m.size; };
    const melden = (fehler: string[] = [], abgebrochen = false) => setHinweis([
      abgebrochen ? "Angehalten – die fertigen Teile bleiben." : "",
      weg !== "ocr" ? `✦ ${sortZahl} von ${gew.length} ${gew.length === 1 ? "Brief" : "Briefen"} mit Vorschlag – bitte prüfen und „Stimmt“.` : "",
      weg !== "sortieren" ? (berZahl > 0 ? `✦ ${berZahl} ${berZahl === 1 ? "Berichtigung" : "Berichtigungen"} vorgeschlagen – an der Karte „Alle übernehmen“ oder „ansehen“.` : "✦ Die KI fand nichts zu berichtigen.") : "",
      ...fehler].filter(Boolean).join(" "));
    try {
      const weg0 = await ki.direkt(); const frager = "fragen" in weg0 ? weg0 : null; const grund = "grund" in weg0 ? weg0.grund : "";
      const fortschritt = (i: number, n: number) => setKiLauf({ i, n });
      if (!frager && weg === "sortieren" && ein?.ki) { setHinweis(`${grund} Darum über das Fenster der KI (Kopieren).`); await kiOeffnen(gew); return; }
      // enger Textriegel für Gesundheit (Diagnose, Therapie, arbeitsunfähig, ICD …) – erst mit dem gelesenen Text möglich
      const gesundText = new Set<string>();
      const sortTeile: KiTeil[] = []; for (const it of gew) {
        const text = (await textVon(it.id).catch(() => "")).trim();
        if (!mitGesund && text && ki.gesundheit?.({ bereich: karten[it.id]?.bereich, titel: karten[it.id]?.titel, text })) { gesundText.add(it.id); continue; }
        if (text && weg !== "ocr") sortTeile.push({ id: it.id, text });
      }
      if (gesundText.size) setKiGesperrt(gesund.length + gesundText.size);
      const ocrTeile: KiOcrTeil[] = weg === "sortieren" ? [] : gew.filter((it) => !gesundText.has(it.id)).flatMap((it) => { const h = herkunft.current[it.id]; return h?.analyse && h.seiten?.length ? [{ id: it.id, seiten: h.seiten.map((x) => ({ zeilen: (h.analyse!.seiten[x]?.zeilen || []).map((z) => ({ text: z.text })) })) }] : []; });
      if (!sortTeile.length && !ocrTeile.length) { setHinweis("Für die gewählten Briefe liegt kein gelesener Text vor."); return; }
      if (frager && weg === "alles") {
        setKiLauf({ i: 0, n: Math.ceil(new Set([...sortTeile, ...ocrTeile].map((t) => t.id)).size / KI_STUECK) });
        const r = await kiAlles(tor, frager, sortTeile, ocrTeile, ein!.bereiche, ki.arten || [], { fortschritt, signal: ab.signal, jeStueck: (e) => { sortiert(e.vorschlaege); setzen(e.berichtigungen); } });
        melden(r.fehler, r.abgebrochen); return;
      }
      const kName = (id: string) => karten[id]?.titel || items.find((it) => it.id === id)?.name || id;
      const kopien: KopierSchritt[] = []; const fehler: string[] = []; let abgebrochen = false;
      if (sortTeile.length) {
        if (frager) setKiLauf({ i: 0, n: Math.ceil(sortTeile.length / KI_STUECK) });
        const r = await kiSortieren(tor, frager, sortTeile, ein!.bereiche, ki.arten || [], { fortschritt, signal: ab.signal, jeStueck: (m) => { sortiert(m); } });
        if ("leck" in r) fehler.push(`Nicht gesendet: „${r.leck}“ wäre lesbar geblieben.`);
        else if ("kopieren" in r) { fehler.push(...r.fehler); kopien.push(...r.kopieren.map((x) => ({ auftrag: x.auftrag, kennungen: x.kennungen?.map((k) => ({ k: k.k, name: kName(k.id) })), lesen: (a: string) => { const n = sortiert(x.lesen(a)); melden(); return n; } }))); }
        else { fehler.push(...r.fehler); abgebrochen = !!r.abgebrochen; }
      }
      if (ocrTeile.length && !abgebrochen) {
        if (frager) setKiLauf({ i: 0, n: Math.ceil(ocrTeile.length / KI_STUECK) });
        const r = await kiTextPruefen(tor, frager, ocrTeile, { fortschritt, signal: ab.signal, jeStueck: (m) => { setzen(m); } });
        if ("leck" in r) fehler.push(`Nicht gesendet: „${r.leck}“ wäre lesbar geblieben.`);
        else if ("kopieren" in r) { fehler.push(...r.fehler); kopien.push(...r.kopieren.map((x) => ({ auftrag: x.auftrag, kennungen: x.kennungen?.map((k) => ({ k: k.k, name: kName(k.id) })), lesen: (a: string) => { if (!/\[[\s\S]*\]/.test(a)) return 0; setzen(x.lesen(a)); melden(); return 1; } }))); }
        else { fehler.push(...r.fehler); abgebrochen = !!r.abgebrochen; }
      }
      if (kopien.length) { setKopierAuftrag({ titel: weg === "ocr" ? "Texterkennung prüfen" : weg === "sortieren" ? "Sortieren und benennen" : "Prüfen, einordnen und benennen", grund: `${grund} Darum über Kopieren.`, auftraege: kopien }); if (fehler.length) setHinweis(fehler.join(" ")); return; }
      melden(fehler, abgebrochen);
    } catch (e) { setHinweis(e instanceof Error ? e.message : "Die KI ließ sich nicht fragen."); }
    finally { setArbeit(""); setKiLauf(null); kiAbbruch.current = null; setKiRunden((n) => n + 1); }
  };
  const [kiRunden, setKiRunden] = useState(0);
  useEffect(() => { if (kiRunden) vonSelbstMerken.current(); }, [kiRunden]);
  /** „Alle übernehmen“ an einer Karte: alle vorgeschlagenen Berichtigungen dieses Briefs außer geschützten (Kennzeichen, IBAN …). */
  const kiAlleUebernehmen = async (id: string) => {
    const liste = [...(kiBer[id] || [])].filter((x) => !x.schutz).sort((a, b2) => b2.seite - a.seite || b2.zeile - a.zeile || b2.s - a.s);
    for (const b of liste) await kiWort(id, b, b.neu);
  };
  /** Berichtigung im Leser angenommen/abgelehnt/geändert: Text ändern (Seite, gemerkte Seiten, Text des Teils), Zählwert. */
  const kiWort = async (id: string, w: { seite: number; zeile: number; s: number; l: number }, neu: string | null) => {
    const h = herkunft.current[id]; const b = (kiBer[id] || []).find((x) => x.seite === w.seite && x.zeile === w.zeile && x.s === w.s && x.l === w.l);
    if (!h?.analyse || !h.file || !h.seiten || !b) return;
    lern({ weg: "ocr", art: b.art, entscheidung: neu === null ? "abgelehnt" : neu === b.neu ? "angenommen" : "geaendert", stufe: b.schutz ? "geschuetzt" : "sicher" });
    // Paket 119 Punkt 7: Übernommenes wird ein Lernpaar (nur auf dem Gerät) – verworfen nie, geschützt nie
    const lp = kiAn?.lernpaare; if (lp && neu !== null && !b.schutz) try { lp.schreiben(lernpaarMerken(lp.lesen(), b.alt, neu)); } catch { /* nur wenn möglich */ }
    const delta = neu === null ? 0 : neu.length - b.l;
    setKiBer((alt) => ({ ...alt, [id]: (alt[id] || []).filter((x) => x !== b).map((x) => x.seite === b.seite && x.zeile === b.zeile && x.s > b.s ? { ...x, s: x.s + delta } : x) }));
    if (neu === null) return;
    const x = h.seiten[w.seite];
    await d.stapelKorrigieren(h.file, h.analyse, x, w.zeile, w.s, w.l, neu);
    if (h.zeilen[w.seite]) h.zeilen[w.seite] = h.analyse.seiten[x].zeilen;
    const text = teilText(h.analyse, h.seiten);
    try { d.stapelTextSetzen(await dateiVon(id), text); await an.textGeaendert?.(id, text); } catch { /* Text bleibt in der Seite berichtigt */ }
    setKorr((n) => n + 1);
  };
  /** Ansicht eines Briefs mit den KI-Berichtigungen als markierte Wörter (nur diese, nicht die unsicheren Wörter). */
  const kiSeiten = (id: string, alle: ReturnType<typeof d.leserSeiten>, seiten: number[]) => seiten.map((x, i) => { const s0 = alle[x]; const ber = (kiBer[id] || []).filter((b) => b.seite === i);
    return { ...s0, zeilen: (s0.zeilen || []).map((z, j) => ({ ...z, unsicher: ber.filter((b) => b.zeile === j).map((b) => ({ s: b.s, l: b.l, ki: b.neu, schutz: b.schutz })) })) }; });

  /** Angaben einer lesbaren Kopie (nur wenn die Datei eine ist – Teile aus dem Trennen haben keine). */
  const kopieAngaben = async (id: string) => {
    try { const f = await dateiVon(id); if (!istPdf(f) || f.size > 60 * 1024 * 1024) return null;
      const lib = await an.pdfLib() as { PDFDocument: { load: (b: Uint8Array, o?: unknown) => Promise<Parameters<typeof lesbareAngabenLesen>[0]> } };
      return lesbareAngabenLesen(await lib.PDFDocument.load(new Uint8Array(await f.arrayBuffer()), { ignoreEncryption: true, updateMetadata: false }), an.texte.programm); } catch { return null; }
  };
  // Block E: teilen/weitergeben (Mail, Messenger, Dateien) – der Brief unter dem Namen seiner lesbaren Kopie
  const teilen = async (it: BriefEintrag) => {
    if (!an.teilen) return;
    try { const f = await dateiVon(it.id); const r = await an.teilen(new File([f], nameSaeubern(kopieName(it) || f.name), { type: "application/pdf" }));
      setHinweis(r === "geteilt" ? "Geteilt." : r === "heruntergeladen" ? "Heruntergeladen – im Download-Ordner." : ""); }
    catch (e) { setHinweis(e instanceof Error ? e.message : "Teilen ging nicht."); }
  };
  const terminRecords = (it: BriefEintrag) => it.termine;
  const karteSetzen = (id: string, teil: Partial<Karte>) => setKarten((alt) => ({ ...alt, [id]: { ...alt[id], ...teil } }));
  const kopieName = (it: BriefEintrag) => { const c = karten[it.id]; if (!c) return ""; return c.dateiname ?? lesbarName({ datum: c.datum, absender: c.absender, titel: c.titel, scan: new Date(herkunft.current[it.id]?.scan || it.zeit || Date.now()), uhrzeit: kopie.uhrzeit }); };
  const bereit3 = (it: BriefEintrag) => !!karten[it.id]?.geladen && it.termineGelesen;
  const bestaetigte = items.filter((it) => karten[it.id]?.stimmt && bereit3(it));
  /** Unsicher = bitte genauer ansehen: Schnitt nur vorgeschlagen (kein Trennblatt), Datum oder Absender fehlt, allgemeiner Bereich,
   *  oder ein Termin, bei dem die zwei Lesungen nicht übereinstimmen. */
  /** 2.28.120 (HS2): Gründe „bitte prüfen“ – eine schlecht gelesene Seite macht den ganzen Brief prüfenswert (auch ohne Wort-Markierungen). */
  const pruefGruende = (id: string) => { const h = herkunft.current[id]; return h?.analyse && h.seiten?.length ? teilPruefen(h.analyse, h.seiten, h.alle) : []; };
  const unsicher = (it: BriefEintrag) => { const c = karten[it.id]; if (!c) return true;
    return pruefGruende(it.id).length > 0 || !sicherIds.has(it.id) || !c.datum || !c.absender.trim() || !!ein?.allgemein.includes(c.bereich) || terminRecords(it).some((t) => !t.fest && t.uneinig); };

  // ---------- 4 Ablegen ----------
  const [fertig, setFertig] = useState(0);
  const ablegenLos = async () => {
    if (!bestaetigte.length || !ein) return;
    setSchritt(3); setArbeit("Briefe werden abgelegt …"); setFertig(0);
    try {
      const vorgaben = new Map(bestaetigte.map((it) => { const c = karten[it.id]; return [it.id, { bereich: c.bereich, titel: c.titel, datum: c.datum, absender: c.absender, ...(c.kiFrist?.an ? { frist: { datum: c.kiFrist.datum, was: c.kiFrist.was } } : {}) }] as const; }));
      // lesbare Kopie: Datei und Text VOR dem Ablegen holen (danach gibt die App ihre Arbeitsdatei evtl. frei)
      const vorrat = new Map<string, { file: File; text: string }>();
      const mitKopie = !!ein.kopie && (kopie.an || ablage === "kopien"), nurKopien = ablage === "kopien";
      if (mitKopie) for (const it of bestaetigte) { try { const f = await dateiVon(it.id); vorrat.set(it.id, { file: new File([await f.arrayBuffer()], f.name, { type: "application/pdf" }), text: await textVon(it.id).catch(() => "") }); } catch { /* fehlt dann in den Kopien, Meldung unten */ } }
      const r = nurKopien ? { docIds: {} as Record<string, string>, fehler: [] as string[] } : await ein.ablegen(bestaetigte.map((it) => it.id), vorgaben, setFertig);
      const bestaetigen: Array<{ id: string; datum: string }> = [], aus: string[] = [];
      for (const it of bestaetigte) if (r.docIds[it.id]) for (const t of terminRecords(it)) {
        if (t.fest) continue;
        const w = karten[it.id].termine[t.id]; const datum = w?.datum || t.datum;
        if (w && !w.an) aus.push(t.id); else bestaetigen.push({ id: t.id, datum });
      }
      let termine = nurKopien ? 0 : await ein.fristen(bestaetigen, aus);
      // Fristen aus „Mit KI bearbeiten“: angehakt → eintragen (Weg der App), abgewählt → Zählwert „abgelehnt“
      for (const it of bestaetigte) { const f = karten[it.id].kiFrist; if (!f) continue;
        lern({ weg: "sortieren", art: "frist", entscheidung: f.an ? "angenommen" : "abgelehnt", stufe: "sicher" });
        if (f.an && !nurKopien && r.docIds[it.id] && ein.fristAnlegen) { try { await ein.fristAnlegen(r.docIds[it.id], { datum: f.datum, was: f.was }); termine++; } catch (e) { r.fehler.push(`Frist „${f.was}“: ${e instanceof Error ? e.message : "nicht eingetragen"}`); } } }
      let kopien: Ergebnis["kopien"]; const fehler = [...r.fehler];
      if (mitKopie && ein.kopie) {
        setArbeit("Lesbare Kopien werden gespeichert …"); setFertig(0);
        const ordner = await ein.kopie.ordnerOeffnen();
        if (!ordner) fehler.push(`Lesbare Kopien: der Ordner „${kopie.ordner || "?"}“ ist gerade nicht erreichbar – bitte neu wählen. Abgelegt ist alles.`);
        else {
          const kopieBriefe: KopieBrief[] = [];
          for (const it of bestaetigte) {
            if (!nurKopien && !r.docIds[it.id]) continue; const c = karten[it.id]; const v = vorrat.get(it.id);
            if (!v) { fehler.push(`Lesbare Kopie „${kopieName(it)}“: Datei nicht lesbar.`); continue; }
            const text = v.text;
            const zeichen = [...text.matchAll(/(?:Aktenzeichen|Unser Zeichen|Ihr Zeichen|Kundennummer|Vertragsnummer|Steuernummer|Versicherungsnummer)[:\s]+([A-Za-z0-9][\w\-/.]{2,30})/gi)].map((m) => m[1]);
            const ts = terminRecords(it).map((t) => `Termin ${deutsch(t.datum)}`);
            kopieBriefe.push({ file: v.file, name: nameSaeubern(kopieName(it)), zeilen: herkunft.current[it.id]?.zeilen || [], docId: r.docIds[it.id], itemId: it.id,
              angaben: { titel: c.titel, absender: c.absender, datum: c.datum, bereich: c.bereich, stichwoerter: [...zeichen, ...ts], scan: new Date(herkunft.current[it.id]?.scan || Date.now()) } });
          }
          const k = await ein.kopie.kopienSchreiben(ordner, kopieBriefe, setFertig);
          kopien = { ordner: ordner.name, namen: k.namen }; fehler.push(...k.fehler);
          // „Nur lesbare Kopien“: was geschrieben ist, gilt bei der App als erledigt (nicht abgelegt)
          if (nurKopien && k.namen.length) await ein.nurKopieErledigt?.(kopieBriefe.filter((_, i) => k.geschrieben[i]).map((b) => b.itemId));
        }
      }
      setErgebnis({ docIds: r.docIds, fehler, termine, kopien, nurKopien });
    } catch (e) { setErgebnis({ docIds: {}, fehler: [e instanceof Error ? e.message : "Ablegen nicht möglich."], termine: 0 }); }
    finally { setArbeit(""); }
  };

  const titelDerKarte = (it: BriefEintrag) => karten[it.id]?.titel || it.titel || it.name;
  return <div className="modal-backdrop" role="presentation">
    <div className="modal stapel-pruefen" role="dialog" aria-modal="true" aria-labelledby="stapel-pruefen-titel" data-stapel-pruefen={SCHRITTE[schritt]}>
      <div className="modal-head">
        <span className="ui-heading-help"><h2 id="stapel-pruefen-titel">{an.texte.titel}</h2><InfoPopover label={`${an.texte.titel} erklären`} text={an.texte.hilfe}/></span>
        <button className="icon-button" onClick={onClose} disabled={!!arbeit} aria-label="Fenster schließen" data-stapel-schliessen><X/></button>
      </div>
      {anschlussFehlt.length > 0 && <p className="form-error" role="alert" data-stapel-anschluss-fehlt={anschlussFehlt.join(" ")}>Anschluss unvollständig: {anschlussFehlt.join(", ")}</p>}
      <ol className="stapel-schritte" aria-label="Schritte">{SCHRITTE.map((s, i) => <li key={s} className={i === schritt ? "jetzt" : i < schritt ? "fertig" : ""} aria-current={i === schritt ? "step" : undefined}><b>{i < schritt ? <Check size={13} aria-hidden="true"/> : i + 1}</b><span>{s}</span></li>)}</ol>

      {schritt === 0 && <section className="stapel-teil" data-stapel-schritt="waehlen">
        {bereitBriefe !== null && <div className="stapel-bereit" role="status" data-stapel-bereit><strong>✓ {bereitBriefe} {bereitBriefe === 1 ? "Brief" : "Briefe"} bereit</strong>
          <button type="button" className="button primary" onClick={jetztPruefen} data-stapel-jetzt-pruefen>Jetzt prüfen</button></div>}
        <input ref={dateiRef} className="sr-only" type="file" accept="application/pdf,.pdf" multiple data-stapel-datei onChange={(e) => { const f = Array.from(e.target.files || []); e.currentTarget.value = ""; dazu(f); }}/>
        <input ref={ordnerRef} className="sr-only" type="file" multiple data-stapel-ordner {...{ webkitdirectory: "" }} onChange={(e) => { const r = eingabeLesen(e.target.files || [], { filter: (n) => /\.pdf$/i.test(n) }); e.currentTarget.value = ""; dazu(r.dateien.map((d) => d.datei)); if (r.dateien.length) setHinweis(`${r.dateien.length} ${r.dateien.length === 1 ? "PDF" : "PDFs"} aus „${r.name}“ übernommen.`); else setHinweis(`Im Ordner „${r.name}“ liegen keine PDFs.`); }}/>
        <div className="button-row stapel-wahl-knoepfe">
          <button type="button" className="button secondary" onClick={() => dateiRef.current?.click()} aria-label="PDF wählen" title="PDF wählen" data-stapel-pdf-waehlen><FileText size={16} aria-hidden="true"/><span className="stapel-lang">PDF wählen …</span><span className="stapel-kurz">PDF …</span></button>
          <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => an.ordner?.nativ() ? void ordnerNativ(false) : ordnerRef.current?.click()} aria-label="Ordner wählen" title="Ordner wählen" data-stapel-ordner-waehlen><Folder size={16} aria-hidden="true"/><span className="stapel-lang">Ordner wählen …</span><span className="stapel-kurz">Ordner …</span></button>
          {gemerkterOrdner && <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => void ordnerNativ(true)} title="Den zuletzt gewählten Ordner noch einmal einlesen" data-stapel-ordner-wieder><Folder size={16} aria-hidden="true"/>„{gemerkterOrdner}“ wieder einlesen</button>}
          <button type="button" className="button secondary" onClick={() => void trennblattDrucken()} aria-label="Trennblatt drucken" title="Trennblatt drucken" data-trennblatt-drucken><Printer size={16} aria-hidden="true"/><span className="stapel-lang">Trennblatt drucken</span><span className="stapel-kurz">Trennblatt</span></button>
        </div>
        {an.lesart && lesart && <div className="stapel-lesart" role="radiogroup" aria-label="Texterkennung" data-stapel-lesart>
          <span>Texterkennung:</span>
          {([["schnell", "Schnell"], ["genau", "Genau"]] as const).map(([w, t]) => <label key={w} className="stapel-lesart-wahl"><input type="radio" name="stapel-lesart" value={w} checked={lesart === w} disabled={!!arbeit} onChange={() => { an.lesart!.waehlen(w); setLesart(w); }} data-stapel-lesart-wahl={w}/>{t}</label>)}
          <InfoPopover label="Texterkennung erklären" text={an.lesart.hilfe}/>
        </div>}
        {vorhandenePdfs.length > 0 && <><h3 className="stapel-zwischen">{an.texte.vorhanden}</h3>
          <ul className="stapel-liste">{vorhandenePdfs.map((i) => { const key = `e|${i.id}`; const an = gewaehlt.some((g) => g.key === key);
            return <li key={i.id} className="stapel-datei-zeile"><input type="checkbox" checked={an} aria-label={`${i.titel || i.name} wählen`} onChange={() => setGewaehlt((alt) => an ? alt.filter((g) => g.key !== key) : [...alt, { key, name: i.name, itemId: i.id, source: i.source }])} data-stapel-eingang={i.id}/>{dateiLink(i.titel || i.name, () => dateiVon(i.id), { "data-stapel-dateilink": i.id })}</li>; })}</ul></>}
        {imHg && <p className="stapel-stand" role="status" data-stapel-im-hintergrund><LaufZeile name="Im Hintergrund" zeigeName={false} art="lesen" balken={false}
          kurz={hgHalt ? "Hält an …" : `Im Hintergrund · ${kurzAus(imHg) ?? imHg}`}
          text={`${hgHalt ? "Hält an … · " : "Im Hintergrund: "}${imHg}${hgHalt ? "" : " – die Meldung kommt, wenn alles bereit ist."}`}
          aktion={an.hintergrund?.anhalten && (hgHalt ? <span className="stapel-haelt" data-stapel-haelt>Hält nach der aktuellen Datei an</span> : <button type="button" className="text-link" onClick={() => { setHgHalt(true); an.hintergrund?.anhalten?.(); }} data-stapel-hg-anhalten>Anhalten</button>)}/></p>}
        {hinweis && <p className="stapel-unterzeile" role="status" data-stapel-hinweis>{hinweis}</p>}
        {grund && <p className="stapel-unterzeile" role="status" data-stapel-grund>{grund}</p>}
        {gewaehlt.filter((g) => g.file).length > 0 && <><h3 className="stapel-zwischen">Gewählt ({gewaehlt.filter((g) => g.file).length}){gewaehlt.filter((g) => g.file).length > 8 && <button type="button" className="text-link" onClick={() => setAlleZeigen((v) => !v)}>{alleZeigen ? " weniger zeigen" : " alle zeigen"}</button>}</h3><ul className="stapel-liste">{gewaehlt.filter((g) => g.file).slice(0, alleZeigen ? undefined : 8).map((g) => <li key={g.key} className="stapel-datei-zeile"><input type="checkbox" checked aria-label={`${g.name} abwählen`} onChange={() => setGewaehlt((alt) => alt.filter((x) => x.key !== g.key))}/>{dateiLink(g.name, () => g.file, { "data-stapel-dateilink": g.key })}</li>)}</ul></>}
        {!bereit && <p className="form-error">{an.texte.ohneSpeicher}</p>}
        <div className="modal-actions">{gewaehlt.length > 0 && <SpaeterKnopf/>}{organizer && <button type="button" className="button secondary" disabled={!!arbeit} title="Jede gewählte Datei geht ganz weiter, ohne Lesen und Trennen" {...gesperrt(!gewaehlt.length ? "Erst ein PDF wählen." : !bereit ? an.texte.ohneSpeicher : false, () => void ohneTrennen())} data-stapel-ohne-trennen><span className="stapel-lang">Weiter ohne Trennen</span><span className="stapel-kurz">Ohne Trennen</span></button>}{organizer && an.hintergrund ? <><button type="button" className={organizer && an.hintergrund ? "button secondary" : "button primary knopf-haupt"} {...gesperrt(!gewaehlt.length ? "Erst ein PDF wählen (oben „PDF wählen“ oder „Ordner wählen …“)." : !bereit ? an.texte.ohneSpeicher : false, () => { setPlaene([]); setK(0); setSchritt(1); })} data-stapel-weiter>Weiter ({gewaehlt.length}) <ChevronRight size={16} aria-hidden="true"/></button><button type="button" className={organizer ? "button primary knopf-haupt" : "button secondary"} disabled={!!arbeit} {...gesperrt(!gewaehlt.length ? "Erst ein PDF wählen." : !bereit ? an.texte.ohneSpeicher : imHg ? "Im Hintergrund läuft schon ein Lauf – erst anhalten oder abwarten." : false, () => void imHintergrund())} title={organizer ? "Lesen, Texterkennung und Trennen laufen weiter, auch wenn dieses Fenster zu ist. Die Teile kommen danach in die Liste." : "Lesen, Texterkennung und Trennvorschläge laufen weiter, auch wenn dieses Fenster zu ist. Danach kommt eine Meldung."} data-stapel-hintergrund>{organizer ? <><span className="stapel-lang">▶ Alles automatisch verarbeiten ({gewaehlt.length})</span><span className="stapel-kurz">▶ Automatisch ({gewaehlt.length})</span></> : <><span className="stapel-lang">Im Hintergrund vorbereiten</span><span className="stapel-kurz">Im Hintergrund</span></>}</button></> : <>{an.hintergrund && <button type="button" className={organizer ? "button primary knopf-haupt" : "button secondary"} disabled={!!arbeit} {...gesperrt(!gewaehlt.length ? "Erst ein PDF wählen." : !bereit ? an.texte.ohneSpeicher : imHg ? "Im Hintergrund läuft schon ein Lauf – erst anhalten oder abwarten." : false, () => void imHintergrund())} title={organizer ? "Lesen, Texterkennung und Trennen laufen weiter, auch wenn dieses Fenster zu ist. Die Teile kommen danach in die Liste." : "Lesen, Texterkennung und Trennvorschläge laufen weiter, auch wenn dieses Fenster zu ist. Danach kommt eine Meldung."} data-stapel-hintergrund>{organizer ? <><span className="stapel-lang">▶ Alles automatisch verarbeiten ({gewaehlt.length})</span><span className="stapel-kurz">▶ Automatisch ({gewaehlt.length})</span></> : <><span className="stapel-lang">Im Hintergrund vorbereiten</span><span className="stapel-kurz">Im Hintergrund</span></>}</button>}<button type="button" className={organizer && an.hintergrund ? "button secondary" : "button primary knopf-haupt"} {...gesperrt(!gewaehlt.length ? "Erst ein PDF wählen (oben „PDF wählen“ oder „Ordner wählen …“)." : !bereit ? an.texte.ohneSpeicher : false, () => { setPlaene([]); setK(0); setSchritt(1); })} data-stapel-weiter>Weiter ({gewaehlt.length}) <ChevronRight size={16} aria-hidden="true"/></button></>}</div>
      </section>}

      {schritt === 1 && <section className="stapel-teil" data-stapel-schritt="trennen">
        <p className="stapel-unterzeile"><span className="stapel-name">{gewaehlt.length > 1 ? `Stapel ${k + 1} von ${gewaehlt.length}: ` : ""}{dateiLink(aktuell?.name || "", () => aktuelleDatei, { "data-stapel-dateilink": "aktuell" })}</span></p>
        {/* 2.28.122: EINE Laufzeile (Baustein des Pakets) – Welle beim Erkennen, Lauf beim Lesen; „Neu starten“ bricht einen echten Stillstand sofort ab */}
        {!analyse && !fehler && <p className="stapel-stand" role="status" data-stapel-stand><LaufZeile name="Stapel lesen" zeigeName={false} art={lauf?.erkennen ? "erkennen" : "lesen"} bewegt={lauf?.bewegt} phase={lauf ? phaseVon({ seite: lauf.seite, seiten: lauf.n, erkennen: lauf.erkennen }) : undefined} onNeu={neuStarten}
          n={lauf?.seite} gesamt={lauf?.n} text={lauf ? laufText({ pdf: k + 1, pdfs: gewaehlt.length, seite: lauf.seite, seiten: lauf.n, name: aktuell?.name, zusatz: lauf.fortgesetzt ? "fortgesetzt" : undefined }) : stand}
          kurz={lauf ? laufKurz({ pdf: k + 1, pdfs: gewaehlt.length > 1 ? gewaehlt.length : undefined, seite: lauf.seite, seiten: lauf.n, erkennen: lauf.erkennen }) : undefined}
          onAnhalten={anhaltenLesen} haelt={haelt} haeltSatz="Hält nach der aktuellen Seite an"/></p>}
        {/* 2.28.121 (DO über HS3): Live-Liste – je fertig gelesenem Brief eine Zeile; Auge zeigt nur seine Seiten, Umbenennen setzt Titel/Datum */}
        {liveFertig.length > 0 && <div className="stapel-live" data-stapel-live={liveFertig.length}>
          <h3 className="stapel-zwischen">Fertig gelesen ({liveFertig.length})</h3>
          <ul className="stapel-liste">{liveFertig.map((t, j) => { const b = angabeVon(lauf?.seiten, t);
            return <li key={t[0]} className="stapel-datei-zeile stapel-live-zeile" data-stapel-live-brief={j + 1}>
              <span className="stapel-live-text" title={`Seiten ${t[0] + 1}–${t[t.length - 1] + 1}`}>Brief {j + 1}{b.titel || b.absender ? ` · ${b.titel || b.absender}` : ""}{b.datum ? ` · ${deutsch(b.datum)}` : ""}</span>
              <button type="button" className="icon-button" onClick={() => lauf?.seiten && aktuelleDatei && setLiveAnsicht({ nr: j + 1, seiten: t, alle: lauf.seiten, file: aktuelleDatei })} aria-label={`Brief ${j + 1} ansehen`} title="Ansehen" data-stapel-live-ansehen={j + 1}><Eye size={16}/></button>
              <button type="button" className="icon-button" onClick={() => kopfOeffnen(lauf?.seiten, t, j + 1)} aria-label={`Brief ${j + 1} umbenennen`} title="Titel und Datum ändern" data-stapel-live-umbenennen={j + 1}><Pencil size={16}/></button>
            </li>; })}</ul>
        </div>}
        {fehler && <p className="form-error">{fehler}</p>}
        {analyse && <p className={`stapel-art ${sicher ? "sicher" : "vorschlag"}`} data-stapel-art={sicher ? "sicher" : "vorschlag"} data-stapel-briefe={teile.length}>{n} {n === 1 ? "Seite" : "Seiten"} · {teile.length} {teile.length === 1 ? "Brief" : "Briefe"} · {sicher ? "Trennblatt erkannt" : teile.length > 1 ? "Vorschlag – bitte prüfen" : "kein Briefanfang erkannt"}</p>}
        {analyse && (kiAn || ein?.bearbeitenFehlt) && (() => { const nT = teile.length, g = teile.filter((_, t) => trennGewaehlt.has(t)).length, alle = nT > 0 && g === nT, teil = g > 0 && !alle;
          return <div className="stapel-trenn-ki" data-stapel-trenn-ki>
            <label className="check-row stapel-wahl-alle"><input type="checkbox" checked={alle} aria-checked={teil ? "mixed" : alle} ref={(el) => { if (el) el.indeterminate = teil; }} onChange={() => setTrennWahl({ key: aktuell?.key || "", t: alle ? new Set() : new Set(teile.map((_, t) => t)) })} aria-label="Alle Briefe wählen" data-stapel-trenn-alle/><span>Alle{g > 0 ? ` (${g} gewählt)` : ""}</span></label>
            <button type="button" className="button secondary klein" disabled={!!arbeit} onClick={() => void trennKiStart(false)} title="Pseudonymisiert an die KI – Vorschläge kommen als markierte Wörter zurück, nichts ohne deine Bestätigung; Übernommenes lernt die Texterkennung" data-stapel-trenn-ki-start>✦ Text mit KI prüfen ({g})</button>
          </div>; })()}
        {trennGesperrt > 0 && schritt === 1 && <p className="stapel-unterzeile" data-stapel-trenn-gesundheit={trennGesperrt}>{trennGesperrt} {trennGesperrt === 1 ? "Gesundheitsunterlage" : "Gesundheitsunterlagen"} nicht gesendet · <button type="button" className="text-link" onClick={() => { const n = trennGesperrt; if (!window.confirm(`${n === 1 ? "Diese Gesundheitsunterlage" : `Diese ${n} Gesundheitsunterlagen`} jetzt mitsenden?\n\nSie gehen pseudonymisiert an die KI – nur bei diesem Lauf. Dauerhaft ändern lässt es sich in der App.`)) return; void trennKiStart(true); }} data-stapel-trenn-gesundheit-frei>{`Diese ${trennGesperrt} jetzt mitsenden`}</button></p>}
        {/* 2.28.127 Vorschau H: „Trennstellen von Claude prüfen“ – nur bei unsicherem Stapel, nur auf Tipp; Ergebnis als Vorschläge */}
        {analyse && schritt === 1 && claudeUnsicher.unsicher && trennStellen(teile).length > 0 && (trennKiAn || ein?.bearbeitenFehlt) && !claudeLauf && <div className="stapel-claude" data-stapel-claude={claudeUnsicher.gruende.join(", ")}>
          <button type="button" className={`button secondary klein${claudeFehlt ? " stapel-claude-rot" : ""}`} disabled={!!arbeit} onClick={() => void claudeStart(false)}
            title={`Pseudonymisiert an Claude – es kommen nur Vorschläge zurück, nichts ändert sich ohne „Übernehmen“. Unsicher: ${claudeUnsicher.gruende.join(", ")}`} data-stapel-claude-start>{claudeFehlt ? "Claude prüfen?" : <>✦ <span className="stapel-lang">Trennstellen von Claude prüfen</span><span className="stapel-kurz">Trennstellen prüfen</span> ({trennStellen(teile).length})</>}</button>
          <span className="stapel-claude-info">{n} Seiten · pseudonymisiert</span>
        </div>}
        {claudeFehlt && schritt === 1 && <p className="stapel-unterzeile stapel-claude-grund" role="status" data-stapel-claude-fehler>{claudeFehlt}</p>}
        {claudeGesund && claudeGesund === aktuell?.key && schritt === 1 && <p className="stapel-unterzeile" data-stapel-claude-gesundheit>Gesundheitsunterlage – nicht an Claude gesendet · <button type="button" className="text-link" onClick={() => { if (!window.confirm("Diesen Stapel jetzt mitsenden?\n\nEr geht pseudonymisiert an Claude – nur bei diesem Lauf. Dauerhaft ändern lässt es sich in der App.")) return; void claudeStart(true); }} data-stapel-claude-gesundheit-frei>Diesen Stapel jetzt mitsenden</button></p>}
        {claudeLauf && schritt === 1 && <div className="stapel-ki-lauf stapel-claude-lauf" role="status" data-stapel-claude-lauf><Aktiv bewegt={claudeLauf.seit + claudeTakt}/>
          <span>Claude prüft {claudeLauf.n} {claudeLauf.n === 1 ? "Trennstelle" : "Trennstellen"} … seit {Math.floor(claudeTakt / 60)}:{String(claudeTakt % 60).padStart(2, "0")}</span>
          <button type="button" className="text-link" onClick={() => claudeAbbruch.current?.abort()} data-stapel-claude-anhalten>Anhalten</button></div>}
        {claudeAlle.length > 0 && schritt === 1 && (() => { const stimmt = claudeAlle.filter((v) => v.urteil === "stimmt").map((v) => v.vor - 1);
          const danach = teileAusSchnitten(n, claudeOffen.reduce((m, v) => vorschlagAnwenden(m, v, "hand" as const), new Map(schnitte)).keys(), weg);
          return <div className="stapel-claude-ergebnis" data-stapel-claude-ergebnis>
            <p className="stapel-claude-summe"><b data-stapel-claude-summe>{trennZusammenfassung(claudeAlle)}</b> <span className="stapel-claude-chip">von KI</span></p>
            {claudeOffen.length > 0 && <ul className="stapel-claude-liste">{claudeOffen.map((v) => <li key={`${v.vor}${v.urteil}`} data-stapel-claude-vorschlag={`${v.vor}-${v.urteil}`}>
              <span className="stapel-claude-text"><b>{v.urteil === "weg" ? `Trennlinie nach Seite ${v.vor - 1} entfernen` : `Neue Trennlinie nach Seite ${v.vor - 1}`}</b>{v.grund && <span className="stapel-claude-warum" title={v.grund}> · {v.grund}</span>}</span>
              <button type="button" className="button secondary klein" onClick={() => claudeUebernehmen([v])} data-stapel-claude-uebernehmen={`${v.vor}-${v.urteil}`}>Übernehmen</button>
              <button type="button" className="button secondary klein" onClick={() => claudeWeg(v)} data-stapel-claude-verwerfen={`${v.vor}-${v.urteil}`}>Verwerfen</button></li>)}</ul>}
            {stimmt.length > 0 && <p className="stapel-claude-zeile" data-stapel-claude-stimmt={stimmt.join(",")}>{stimmt.length === 1 ? "Trennlinie" : "Trennlinien"} nach {seitenText(stimmt)} {stimmt.length === 1 ? "stimmt" : "stimmen"}</p>}
            {claude && claude.zurueck.length > 0 && <p className="stapel-claude-zeile" data-stapel-claude-zurueck={claude.zurueck.join(",")}>{seitenText(claude.zurueck)} {claude.zurueck.length === 1 ? "blieb" : "blieben"} hier – nach dem Verdecken wäre noch etwas lesbar gewesen</p>}
            {claudeOffen.length > 1 && <div className="stapel-claude-alle"><button type="button" className="button secondary klein" onClick={() => claudeUebernehmen(claudeOffen)} data-stapel-claude-alle>Alle Vorschläge übernehmen ({claudeOffen.length})</button>
              <button type="button" className="text-link" onClick={() => setClaude((alt) => alt ? { ...alt, liste: alt.liste.filter((x) => x.urteil === "stimmt") } : alt)} data-stapel-claude-alle-weg>Alle verwerfen</button></div>}
            {claudeOffen.length > 0 && <p className="stapel-claude-zeile" data-stapel-claude-danach={danach.length}>Danach {danach.length} {danach.length === 1 ? "Brief" : "Briefe"}: {danach.map((t) => t.length > 1 ? `${t[0] + 1}–${t[t.length - 1] + 1}` : `${t[0] + 1}`).join(" · ")}</p>}
            {claudeOffen.length === 0 && <button type="button" className="text-link" onClick={() => setClaude(null)} data-stapel-claude-schliessen>Ausblenden</button>}
          </div>; })()}
        {kiLauf && schritt === 1 && <div className="stapel-ki-lauf" role="progressbar" aria-valuenow={kiLauf.i} aria-valuemin={0} aria-valuemax={kiLauf.n} aria-label="KI" data-stapel-ki-lauf={`${kiLauf.i}/${kiLauf.n}`}><span>KI: Teil {kiLauf.i} von {kiLauf.n}</span><progress value={kiLauf.i} max={kiLauf.n}/><button type="button" className="text-link" onClick={() => kiAbbruch.current?.abort()} data-stapel-ki-anhalten>Anhalten</button></div>}
        {analyse && <div className="zf-flaeche" data-zf-offen={zfOffen ? "" : undefined}><PdfLeser seiten={leserSeitenKi} zeichne={zeichne} onWort={onWort} onAlleRichtig={onAlleRichtig} onAlleKi={trennKiAlle} drehung={drehung} onDrehen={(i, g) => setDrehung((alt) => ({ ...alt, [i]: g }))} onSeite={beiSeite} steuerung={leser}
          sprungmarken={teile.map((t, j) => ({ text: `Brief ${j + 1}${briefKopf(j) ? ` · ${briefKopf(j)}` : ""}`, seite: t[0] }))}
          kopfZusatz={<span className="stapel-leser-kopf" data-stapel-leser-kopf><b>Brief {Math.min(briefJetzt + 1, teile.length)} von {teile.length}</b>
            {unsichere.length > 0 && <> · <span data-stapel-unsicher-zahl={unsichere.length}>{unsichere.length} unsicher</span> <button type="button" className="text-link" onClick={naechsteUnsichere} data-stapel-naechste-unsicher>nächste unsichere</button></>}
            {weg.size > 0 && <> · <span data-stapel-weg-zahl={weg.size}>{weg.size} {weg.size === 1 ? "Seite" : "Seiten"} weggelassen</span></>}
            {alleRichtigVorher && alleRichtigVorher.key === aktuell?.key && <> · <button type="button" className="text-link" onClick={alleRichtigZurueck} data-stapel-alle-richtig-zurueck><Undo2 size={13} aria-hidden="true"/>Alle als richtig zurücknehmen</button></>}
            {" · "}<button type="button" className="text-link" aria-pressed={zfOffen} onClick={() => setZfOffen((v) => !v)} data-zf-oeffnen><Layers size={13} aria-hidden="true"/>Zusammenführen{zf.length ? ` (${zf.length})` : ""}</button></span>}
          seitenKlasse={(i) => `${weg.has(i) ? "weg" : ""}${teilVon.get(i) !== undefined ? ` teil-${teilVon.get(i)! % 2}` : ""}`}
          vorSeite={(i) => {
            const art = schnitte.get(i); const t = teilVon.get(i); const anfang = t !== undefined && teile[t][0] === i;
            const kopf = anfang ? <span className="stapel-briefkopf"><b data-stapel-brief={t! + 1}>Brief {t! + 1}</b></span> : null;
            // 2.28.121 (DO über HS3): Titel/Datum an der Schnittlinie antippbar – von Hand gesetzt bleibt (auch nach späterem Lesen)
            const aendern = anfang ? <button type="button" className="text-link stapel-kopf-aendern" onClick={() => kopfOeffnen(analyse.seiten, teile[t!], t! + 1)} title="Titel und Datum ändern" data-stapel-kopf-aendern={t! + 1} data-von-hand={angabeVon(analyse.seiten, teile[t!]).vonHand ? "" : undefined}>
              <span className="stapel-kopf-text">{briefKopf(t!) || "Titel, Datum"}</span><Pencil size={13} aria-hidden="true"/></button> : null;
            if (i === 0) return kopf ? <div className="stapel-spalt erster">{kopf}{aendern}</div> : null;
            return <div className={`stapel-spalt${art ? ` an ${art}` : ""}`}>
              <button type="button" className="stapel-schnitt" aria-pressed={!!art} disabled={weg.has(i) && !art} onClick={() => umschalten(i)} data-schnitt={i} data-schnitt-art={art || "aus"}
                aria-label={art ? `Schnitt vor Seite ${i + 1} entfernen` : `Vor Seite ${i + 1} trennen`} title={art ? "Tippen: Schnitt entfernen" : "Tippen: hier trennen"}>
                <Scissors size={14} aria-hidden="true"/>{art ? (kopf || <span className="stapel-briefkopf">Schnitt</span>) : <span className="stapel-spalt-text">hier trennen</span>}</button>
              {art === "vorschlag" && <InfoPopover label="Warum hier getrennt?" text={`Vorgeschlagen, weil: ${(analyse.vorschlag.gruende.get(i) || ["Briefanfang erkannt"]).join(", ")}. Tippen auf die Linie entfernt den Schnitt.`}/>}
              {art === "sicher" && <span className="stapel-spalt-art">Trennblatt</span>}
              {claudeMark.get(i) && (() => { const v = claudeMark.get(i)!; return <span className={`stapel-claude-mark ${v.urteil}`} title={v.grund || undefined} data-claude-mark={v.urteil}>{v.urteil === "stimmt" ? "✓" : v.urteil === "neu" ? "+" : "✕"} Claude</span>; })()}
              {!art && kopf}
              {aendern}
            </div>;
          }}
          seitenZusatz={(i) => <span className="stapel-seite-knoepfe" data-stapel-seite={i}>
            {(kiAn || ein?.bearbeitenFehlt) && (() => { const t = teilVon.get(i); if (t === undefined || teile[t][0] !== i) return null;
              return <label className="stapel-trenn-wahl" title={`Brief ${t + 1} für „Text mit KI prüfen“ wählen`}><input type="checkbox" checked={trennGewaehlt.has(t)} onChange={() => setTrennWahl((alt) => { const x = new Set(alt.key === aktuell?.key ? alt.t : []); if (x.has(t)) x.delete(t); else x.add(t); return { key: aktuell?.key || "", t: x }; })} aria-label={`Brief ${t + 1} für die KI wählen`} data-stapel-trenn-wahl={t + 1}/>✦</label>; })()}
            {weg.has(i) ? <><span className="stapel-weg" data-stapel-weg>{wegWahl.get(i) === "von dir" ? "weggelassen" : `weggelassen · ${wegWahl.get(i)}`}</span>
              <button type="button" className="button secondary klein" onClick={() => { const k = klein.find((x) => x.seite === i); if (k && wegWahl.get(i) === "Kleingedrucktes") kleinWaehlen(i, k.art, "anhaengen"); else weglassen(i); }} data-seite-zurueck={i}><Undo2 size={14} aria-hidden="true"/>Rückgängig</button></>
              : <>{analyse.beilage?.includes(i) && <span className="stapel-beilage" data-stapel-beilage>Beilage/Werbung?</span>}
                {/* 2.28.120 Punkt 7: schlecht gelesene Seite – nur Ziffern-Angaben sind markiert; besser neu lesen (Genau) oder „Text mit KI prüfen“ */}
                {analyse.seiten[i]?.schlecht ? <span className="stapel-schlecht" title={`${analyse.seiten[i].schlecht} Wörter waren unsicher – markiert sind nur Ziffern-Angaben. Besser mit „Genau“ neu lesen oder „Text mit KI prüfen“.`} data-stapel-schlecht={analyse.seiten[i].schlecht}>schlecht gelesen</span> : null}
                {(() => { const k = klein.find((x) => x.seite === i); if (!k) return null; const vor = teilVon.get(i - 1);
                  return <span className="stapel-klein" data-stapel-klein={i} data-stapel-klein-art={k.art}>
                    <span className="stapel-klein-text" title={`Rückseite mit ${k.art === "Rechtliches" ? "Rechtstexten" : k.art} – gehört zum Brief davor`}>{k.art}-Rückseite</span>
                    {schnitte.has(i) && schnitte.get(i) !== "sicher" && <button type="button" className="button secondary klein" onClick={() => kleinWaehlen(i, k.art, "anhaengen")} title={vor !== undefined ? `An Brief ${vor + 1} anhängen` : "An den vorherigen Brief anhängen"} data-stapel-klein-anhaengen={i}>Anhängen</button>}
                    <button type="button" className="button secondary klein" onClick={() => kleinWaehlen(i, k.art, "weglassen")} title="Diese Rückseite weglassen" data-stapel-klein-weglassen={i}>Weglassen</button>
                  </span>; })()}
                {zfOffen && aktuell && <span className="zf-seite-knoepfe">
                  <span className="zf-griff" onPointerDown={(e) => ziehenAnfangen(e, `Seite ${i + 1}`, (ziel, unter, _x, y) => { if (ziel?.dataset.zfZiel === "container") zfAblegen({ art: "seite", qKey: aktuell.key, seite: i }, zielVor(unter, y)); })} title="In den Container ziehen (Finger: lange drücken)" data-zf-seite-griff={i}><GripVertical size={16} aria-hidden="true"/></span>
                  <button type="button" className="icon-button" onClick={() => zfAblegen({ art: "seite", qKey: aktuell.key, seite: i }, null)} aria-label={`Seite ${i + 1} in den Container`} title="In den Container" data-zf-seite-dazu={i}><Plus size={16}/></button></span>}
                <button type="button" className="icon-button" onClick={() => weglassen(i)} aria-label={`Seite ${i + 1} weglassen`} title="Seite weglassen" data-seite-weglassen={i}><Trash2 size={16}/></button></>}
          </span>}/>
          {zfOffen && <ZusammenContainer eintraege={zf} bild={(e) => zfDaten.current.get(e.qKey)?.analyse.seiten[e.seite]?.bild}
            quellen={gewaehlt.map((g) => ({ qKey: g.key, name: g.name, seiten: zfDaten.current.get(g.key)?.analyse.seiten.length || 0 }))}
            onAblegen={zfAblegen} onVerschieben={(id, vor) => zfAblegen({ art: "eintrag", id }, vor)} onEntfernen={(id) => setZf((l) => zfEntfernen(l, id))}
            onAnsehen={setZfAnsicht} onZusammenfuehren={() => void zusammenfuehren()} onSchliessen={() => setZfOffen(false)}
            onTeilen={an.teilen && zfErgebnis ? () => void an.teilen!(zfErgebnis.file).then((r) => setHinweis(r === "geteilt" ? "Geteilt." : r === "heruntergeladen" ? "Heruntergeladen – im Download-Ordner." : "")).catch((e) => setHinweis(e instanceof Error ? e.message : "Teilen ging nicht.")) : undefined}
            arbeit={!!arbeit} ergebnis={zfErgebnis?.name || null}/>}
        </div>}
        {hinweis && schritt === 1 && <p className="stapel-unterzeile" role="status" data-stapel-hinweis>{hinweis}</p>}
        {grund && schritt === 1 && <p className="stapel-unterzeile" role="status" data-stapel-grund>{grund}</p>}
        {arbeit && <p className="stapel-stand" role="status" data-stapel-arbeit><LaufZeile name={masse ? "Stapel lesen" : arbeit} zeigeName={false} art={lauf?.erkennen ? "erkennen" : "lesen"} bewegt={lauf?.bewegt} phase={lauf ? phaseVon({ seite: lauf.seite, seiten: lauf.n, erkennen: lauf.erkennen }) : undefined}
          balken={masse ? "zeile" : false} n={lauf?.seite} gesamt={lauf?.n}
          text={masse && lauf ? laufText({ pdf: lauf.datei, pdfs: lauf.dateien, seite: lauf.seite, seiten: lauf.n, name: lauf.name }) : arbeit}
          kurz={masse && lauf ? laufKurz({ pdf: lauf.datei, pdfs: lauf.dateien, seite: lauf.seite, seiten: lauf.n, erkennen: lauf.erkennen }) : undefined}
          {...(masse ? { onAnhalten: () => { haltNachDatei.current = true; setHaelt(true); }, haelt, haeltSatz: "Hält nach der aktuellen Datei an" } : {})}/></p>}
        <div className="modal-actions stapel-knoepfe">
          <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => k > 0 ? setK(k - 1) : setSchritt(0)}><ChevronLeft size={16} aria-hidden="true"/>Zurück</button>
          <SpaeterKnopf/>
          {gewaehlt.length - k > 1 && <button type="button" className="button secondary" disabled={!!arbeit} {...gesperrt(!analyse ? "Der Stapel wird noch gelesen – bitte warten (oder „Später weitermachen“)." : false, () => void restUebernehmen())} data-stapel-rest><span className="stapel-lang">Alle übrigen übernehmen ({gewaehlt.length - k - 1})</span><span className="stapel-kurz">Alle übrigen ({gewaehlt.length - k - 1})</span></button>}
          <button type="button" className="button primary knopf-haupt" disabled={!!arbeit} {...gesperrt(!analyse ? "Liest noch … – bitte warten (oder „Später weitermachen“)." : false, () => void weiterTrennen())} data-stapel-weiter><span className="stapel-lang">{k + 1 < gewaehlt.length ? "Trennung stimmt – nächster Stapel" : organizer ? "Trennung stimmt – übergeben" : "Trennung stimmt – weiter zum Einordnen"}</span><span className="stapel-kurz">{k + 1 < gewaehlt.length ? "Nächster Stapel" : organizer ? "Übergeben" : "Weiter"}</span> <ChevronRight size={16} aria-hidden="true"/></button>
        </div>
      </section>}

      {schritt === 2 && organizer && <section className="stapel-teil" data-stapel-schritt="uebergeben">
        <p className="stapel-ergebnis" data-stapel-uebergeben={uebergeben ?? 0}>{uebergeben ?? 0} {(uebergeben ?? 0) === 1 ? "Datei" : "Dateien"} übergeben.</p>
        {hinweis && <p className="stapel-unterzeile" role="status" data-stapel-hinweis>{hinweis}</p>}
        <div className="modal-actions"><button type="button" className="button primary knopf-haupt" onClick={onClose} data-stapel-fertig>Fertig</button></div>
      </section>}

      {schritt === 2 && ein && <section className="stapel-teil" data-stapel-schritt="einordnen">
        <div className="stapel-einordnen-kopf"><span data-stapel-zahl>{items.length} {items.length === 1 ? "Brief" : "Briefe"} · {items.filter((it) => karten[it.id]?.stimmt).length} bestätigt</span>
          <label className="check-row stapel-unsicher"><input type="checkbox" checked={nurUnsicher} onChange={(e) => setNurUnsicher(e.target.checked)} data-stapel-nur-unsicher/><span>nur unsichere ({items.filter(unsicher).length})</span></label>
          {/* Klaus 14.12.2026: EIN Haken oben wie im Mail-Programm – alle an/aus, bei Teilauswahl Zwischenzustand, nächster Tipp wählt alle */}
          {(() => { const n = items.filter((it) => wahl.has(it.id)).length, alle = items.length > 0 && n === items.length, teil = n > 0 && !alle;
            return <label className="check-row stapel-wahl-alle"><input type="checkbox" checked={alle} aria-checked={teil ? "mixed" : alle} ref={(el) => { if (el) el.indeterminate = teil; }} onChange={() => setWahl(alle ? new Set() : new Set(items.map((it) => it.id)))} aria-label="Alle wählen" data-stapel-wahl-alle/><span>Alle{n > 0 ? ` (${n} gewählt)` : ""}</span></label>; })()}
          {/* 2.28.120 Punkt 4: unsichere Namen („Name?“, Dateiname, „Brief n“) – alle mit einem Tipp pseudonymisiert benennen lassen, mit Rückweg */}
          {(() => { const ohne = items.filter((it) => karten[it.id] && !karten[it.id].stimmt && titelSchlecht(karten[it.id].titel || "", it.name)).map((it) => it.id);
            return ohne.length > 0 && <button type="button" className="button secondary klein" disabled={!!arbeit} onClick={() => void kiStart("sortieren", ohne)} title="Pseudonymisiert an die KI – nur Briefe ohne sicheren Namen; nichts wird ohne „Stimmt“ übernommen" data-stapel-ki-benennen={ohne.length}>✦ Mit KI benennen ({ohne.length})</button>; })()}
          <span className="stapel-ki-knopf"><button type="button" className="button secondary klein" disabled={!!arbeit} aria-expanded={kiMenue} onClick={() => wahl.size ? setKiMenue((v) => !v) : setHinweis("Bitte zuerst Briefe anhaken (oder „Alle“).")} title="Pseudonymisiert an die KI – Vorschläge kommen zurück, nichts wird ohne „Stimmt“ übernommen" data-stapel-ki-bearbeiten>✦ Mit KI bearbeiten ({wahl.size})</button>
            {kiMenue && <span className="stapel-ki-menue" role="menu">
              <button type="button" role="menuitem" className="button secondary klein" onClick={() => void kiStart("alles")} title="Texterkennung prüfen, einordnen und benennen – in einem Zug" data-ki-weg="alles">Alles in einem Zug</button>
              <button type="button" role="menuitem" className="button secondary klein" onClick={() => void kiStart("sortieren")} data-ki-weg="sortieren" data-stapel-ki-einordnen>Sortieren und benennen</button>
              <button type="button" role="menuitem" className="button secondary klein" onClick={() => void kiStart("ocr")} data-ki-weg="ocr">Texterkennung prüfen</button></span>}</span>
          {/* Klaus 10.12.2026: nach „Alle bestätigen“ ließ sich nichts zurücknehmen – „Stimmt“ ist ein Umschalter, oben beide Wege, nur wenn sinnvoll */}
          {(() => { const offen = items.filter((it) => !karten[it.id]?.stimmt && bereit3(it)).length, fest = items.filter((it) => karten[it.id]?.stimmt).length;
            return <>{offen > 0 && <button type="button" className="text-link" onClick={() => setKarten((alt) => Object.fromEntries(Object.entries(alt).map(([id, c]) => { const it = items.find((x) => x.id === id); return [id, it && bereit3(it) ? { ...c, stimmt: true } : c]; })))} data-stapel-alle-stimmen>Alle bestätigen ({offen})</button>}
              {fest > 0 && <button type="button" className="text-link" onClick={() => setKarten((alt) => Object.fromEntries(Object.entries(alt).map(([id, c]) => [id, { ...c, stimmt: false }])))} data-stapel-alle-zuruecknehmen>Alle zurücknehmen ({fest})</button>}</>; })()}</div>
        {kiLauf && <div className="stapel-ki-lauf" role="progressbar" aria-valuenow={kiLauf.i} aria-valuemin={0} aria-valuemax={kiLauf.n} aria-label="KI" data-stapel-ki-lauf={`${kiLauf.i}/${kiLauf.n}`}><span>KI: Teil {kiLauf.i} von {kiLauf.n}</span><progress value={kiLauf.i} max={kiLauf.n}/><button type="button" className="text-link" onClick={() => kiAbbruch.current?.abort()} data-stapel-ki-anhalten>Anhalten</button></div>}
        {kiGesperrt > 0 && <p className="stapel-unterzeile" data-stapel-ki-gesundheit={kiGesperrt}>{kiGesperrt} {kiGesperrt === 1 ? "Gesundheitsunterlage" : "Gesundheitsunterlagen"} nicht gesendet{kiLetzter.current && <> · <button type="button" className="text-link" onClick={() => { const l = kiLetzter.current; const n = kiGesperrt; if (!l || !window.confirm(`${n === 1 ? "Diese Gesundheitsunterlage" : `Diese ${n} Gesundheitsunterlagen`} jetzt mitsenden?\n\nSie gehen pseudonymisiert an die KI – nur bei diesem Lauf. Dauerhaft ändern lässt es sich in der App.`)) return; setKiGesperrt(0); void kiStart(l.weg, l.nur, true); }} data-stapel-ki-gesundheit-frei>{`Diese ${kiGesperrt} jetzt mitsenden`}</button></>}</p>}
        {hinweis && <p className="stapel-unterzeile" role="status" data-stapel-hinweis>{hinweis}</p>}
        <div className="stapel-karten">{items.map((it, nr) => {
          if (nurUnsicher && !unsicher(it)) return null;
          const c = karten[it.id]; const recs = terminRecords(it);
          return <article key={it.id} className={`stapel-karte${c?.stimmt ? " stimmt" : ""}`} data-stapel-karte={nr + 1}>
            <header>{(() => { const h = herkunft.current[it.id]; const bild = h?.analyse && h.seiten?.length ? h.analyse.seiten[h.seiten[0]]?.bild : h?.bild;
              return bild ? <button type="button" className="stapel-mini" onClick={() => setAnsicht(it.id)} aria-label={`Brief ${nr + 1} ansehen`} data-stapel-mini={nr + 1}><img src={bild} alt=""/></button> : null; })()}
              <input type="checkbox" checked={wahl.has(it.id)} onChange={(e) => setWahl((alt) => { const x = new Set(alt); if (e.target.checked) x.add(it.id); else x.delete(it.id); return x; })} aria-label={`Brief ${nr + 1} für die KI wählen`} data-stapel-wahl={nr + 1}/>
              <b>Brief {nr + 1}</b>{c?.vonKi && <small className="badge" data-stapel-von-ki>von KI</small>}{pruefGruende(it.id).length > 0 && <small className="badge stapel-pruefen-grund" title={pruefGruende(it.id).join(" · ")} data-stapel-bitte-pruefen={pruefGruende(it.id).join(" · ")}>bitte prüfen</small>}{kiVorher.current[it.id] && <button type="button" className="text-link" onClick={() => kiZurueck(it.id)} title="Vorschlag der KI zurücknehmen" data-stapel-ki-zurueck={nr + 1}><Undo2 size={13} aria-hidden="true"/>KI rückgängig</button>}{!c && <small className="stapel-stand"><RefreshCw size={13} className="spin" aria-hidden="true"/> wird gelesen …</small>}
              {herkunft.current[it.id]?.seiten?.length && herkunft.current[it.id]?.analyse ? <button type="button" className="text-link stapel-ansehen" onClick={() => setAnsicht(it.id)} data-stapel-ansehen={nr + 1}><Eye size={14} aria-hidden="true"/>Ansehen</button> : null}</header>
            {c && <div className="stapel-felder">
              <label><span>Titel</span><input value={c.titel} onChange={(e) => karteSetzen(it.id, { titel: e.target.value, stimmt: false })} data-feld="titel"/></label>
              <label><span>Bereich</span><select value={c.bereich} onChange={(e) => karteSetzen(it.id, { bereich: e.target.value, stimmt: false })} data-feld="bereich">{[...new Set([c.bereich, ...ein.bereiche])].map((b) => <option key={b} value={b}>{b}</option>)}</select></label>
              <label><span>Datum</span><DatumFeld value={c.datum || ""} onChange={(e) => karteSetzen(it.id, { datum: e.target.value || null, stimmt: false })} data-feld="datum"/></label>
              <label><span>Absender</span><input value={c.absender} onChange={(e) => karteSetzen(it.id, { absender: e.target.value, stimmt: false })} data-feld="absender"/></label>
              {kopie.an && <label><span>Kopie</span><input value={kopieName(it)} onChange={(e) => karteSetzen(it.id, { dateiname: e.target.value })} onBlur={(e) => karteSetzen(it.id, { dateiname: nameSaeubern(e.target.value) })} title="Name der lesbaren Kopie" data-feld="dateiname"/></label>}
            </div>}
            {(kiBer[it.id] || []).some((b) => !b.schutz) && <button type="button" className="text-link" onClick={() => void kiAlleUebernehmen(it.id)} title="Alle vorgeschlagenen Berichtigungen dieses Briefs übernehmen (geschützte Angaben nicht)" data-stapel-ki-alle={nr + 1}>Alle übernehmen ({(kiBer[it.id] || []).filter((b) => !b.schutz).length})</button>}
            {(kiBer[it.id]?.length || 0) > 0 && <button type="button" className="text-link stapel-ki-ber" onClick={() => setAnsicht(it.id)} data-stapel-ki-ber={kiBer[it.id].length}>✦ {kiBer[it.id].length} {kiBer[it.id].length === 1 ? "Berichtigung" : "Berichtigungen"} – ansehen</button>}
            {c?.kiFrist && <label className="check-row stapel-ki-frist"><input type="checkbox" checked={c.kiFrist.an} onChange={(e) => karteSetzen(it.id, { kiFrist: { ...c.kiFrist!, an: e.target.checked } })} data-stapel-ki-frist={c.kiFrist.datum}/><span>Frist (KI): {deutsch(c.kiFrist.datum)} – {c.kiFrist.was}</span></label>}
            <div className="stapel-termine" data-stapel-termine={it.termineGelesen ? recs.length : "liest"}>
              {!it.termineGelesen ? <small className="stapel-stand"><RefreshCw size={13} className="spin" aria-hidden="true"/> Termine werden gelesen …</small>
                : !recs.length ? <small>Kein Termin erkannt.</small>
                : recs.map((t) => { const w = c?.termine[t.id]; const datum = w?.datum || t.datum; const fest = t.fest;
                  return <div key={t.id} className="stapel-termin" data-stapel-termin={datum}>
                    <label className="check-row"><input type="checkbox" checked={fest || w?.an !== false} disabled={fest || !c} onChange={(e) => c && karteSetzen(it.id, { termine: { ...c.termine, [t.id]: { an: e.target.checked, datum } } })}/><span>{fest ? `${deutsch(datum)} – schon eingetragen` : t.titel || "Frist"}</span></label>
                    {!fest && <DatumFeld value={datum} disabled={!c} onChange={(e) => c && karteSetzen(it.id, { termine: { ...c.termine, [t.id]: { an: w?.an !== false, datum: e.target.value } } })} aria-label="Tag des Termins"/>}
                    {t.zitat && <q className="stapel-zitat">{t.zitat.replace(/^„|“$/g, "")}</q>}
                  </div>; })}
            </div>
            {!!ein.kalender && ablage !== "kopien" && ((c?.kiFrist?.an ?? false) || recs.some((t) => !t.fest && c?.termine[t.id]?.an !== false)) && <small className="muted" data-stapel-geht-auch>Geht auch in: {ein.kalender}</small>}
            <footer>{an.teilen && <button type="button" className="text-link stapel-teilen" disabled={!c} onClick={() => void teilen(it)} title="Diesen Brief weitergeben (Mail, Messenger, Dateien)" data-stapel-teilen={nr + 1}><Share2 size={14} aria-hidden="true"/>Teilen</button>}<button type="button" className={`button ${c?.stimmt ? "primary" : "secondary"} klein`} disabled={!c || (!c.stimmt && !bereit3(it))} aria-pressed={!!c?.stimmt} title={c?.stimmt ? "Bestätigt – tippen nimmt es zurück" : "Tippen bestätigt diesen Brief"} onClick={() => { if (!c!.stimmt) kiBestaetigt(it.id, c!); karteSetzen(it.id, { stimmt: !c!.stimmt }); }} data-brief-stimmt={nr + 1}>{c?.stimmt ? <><Check size={14} aria-hidden="true"/>Stimmt</> : "Stimmt"}</button></footer>
          </article>; })}</div>
        {/* Wohin – Ablage der App (ab Werk) oder nur lesbare Kopien in einen Ordner wie „Scans“ */}
        <div className="stapel-ablage" role="radiogroup" aria-label="Wohin ablegen" data-stapel-ablage={ablage}>
          <label className="check-row"><input type="radio" name="stapel-ablage" checked={ablage === "akte"} onChange={() => setAblage("akte")} data-stapel-ablage-akte/><span>{an.texte.ablageZiel}</span></label>
          {ein.kopie && <label className="check-row"><input type="radio" name="stapel-ablage" checked={ablage === "kopien"} onChange={() => { setAblage("kopien"); if (!kopie.an) setKopie({ ...kopie, an: true, hinweisGesehen: true }); }} data-stapel-ablage-kopien/><span>Nur lesbare Kopien in einen Ordner (z. B. „Scans“)</span></label>}
          <InfoPopover label="Wohin ablegen" text={an.texte.ablageInfo}/>
        </div>
        {ein.kopie && <div className="stapel-kopie" data-stapel-kopie-zeile>
          {ablage === "akte" && <label className="check-row"><input type="checkbox" checked={kopie.an} onChange={(e) => setKopie({ ...kopie, an: e.target.checked, hinweisGesehen: true })} data-stapel-kopie/><span>Zusätzlich als lesbare Kopie speichern</span></label>}
          <InfoPopover label="Lesbare Kopie" text={`Je Brief zusätzlich eine normale PDF (durchsuchbar, Name aus der Einordnung, z. B. 2026-11-12_DRK_Gutachten.pdf) in einem Ordner deiner Wahl – zum Wiederfinden auch ohne App. ${ein.kopie.hinweis}`}/>
          {(kopie.an || ablage === "kopien") && <>{kopie.ordner ? <span className="stapel-kopie-ordner" title={kopie.ordner} data-stapel-kopie-ordnername>„{kopie.ordner}“</span> : <span className="stapel-kopie-ordner">kein Ordner gewählt</span>}
            <button type="button" className="text-link" onClick={() => { setKopieFehler(""); void ein.kopie!.ordnerWaehlen().then((w) => setKopie({ ...w, an: true })).catch((e) => { if ((e as DOMException)?.name !== "AbortError") setKopieFehler(e instanceof Error ? e.message : "Ordner nicht gewählt."); }); }} data-stapel-kopie-ordner>{kopie.ordner ? "anderen Ordner …" : "Ordner wählen …"}</button>
            <label className="check-row"><input type="checkbox" checked={kopie.uhrzeit} onChange={(e) => setKopie({ ...kopie, uhrzeit: e.target.checked })} data-stapel-kopie-uhrzeit/><span>Uhrzeit anhängen</span></label></>}
          {kopieFehler && <p className="form-error">{kopieFehler}</p>}
        </div>}
        {/* Paket 119 Punkt 6 (Klaus: „Ablegen (2)“ blieb grau, ohne zu sagen warum): Grund als kleine Zeile mit den beiden Auswegen. */}
        {bestaetigte.length > 0 && (kopie.an || ablage === "kopien") && !kopie.ordner && <p className="stapel-unterzeile stapel-gesperrt-grund" role="status" data-stapel-ablegen-grund>
          {ablage === "kopien" ? "Für die lesbaren Kopien fehlt noch ein Ordner." : "„Zusätzlich als lesbare Kopie“ ist an, aber es fehlt ein Ordner."}{" "}
          <button type="button" className="text-link" onClick={() => { setKopieFehler(""); void ein.kopie!.ordnerWaehlen().then((w) => setKopie({ ...w, an: true })).catch((e) => { if ((e as DOMException)?.name !== "AbortError") setKopieFehler(e instanceof Error ? e.message : "Ordner nicht gewählt."); }); }} data-stapel-ablegen-grund-ordner>Ordner wählen</button>
          {ablage === "akte" && <>{" · "}<button type="button" className="text-link" onClick={() => setKopie({ ...kopie, an: false })} data-stapel-ablegen-ohne-kopie>ohne Kopie ablegen</button></>}
        </p>}
        <div className="modal-actions stapel-knoepfe">
          <SpaeterKnopf/>
          <button type="button" className="button primary knopf-haupt" disabled={!bestaetigte.length || ((kopie.an || ablage === "kopien") && !kopie.ordner)} onClick={() => void ablegenLos()} data-stapel-ablegen>{ablage === "kopien" ? "Kopien speichern" : "Ablegen"} ({bestaetigte.length}) <ChevronRight size={16} aria-hidden="true"/></button>
        </div>
      </section>}

      {schritt === 3 && <section className="stapel-teil" data-stapel-schritt="ablegen">
        {arbeit && <p className="stapel-stand" role="status"><RefreshCw size={15} className="spin" aria-hidden="true"/> {arbeit} {fertig} von {bestaetigte.length}</p>}
        {ergebnis && <>
          <p className="stapel-ergebnis" data-stapel-ergebnis>{ergebnis.nurKopien ? `${ergebnis.kopien?.namen.length || 0} lesbare ${(ergebnis.kopien?.namen.length || 0) === 1 ? "Kopie" : "Kopien"} gespeichert – nicht in die Akte.` : <>{Object.keys(ergebnis.docIds).length} {Object.keys(ergebnis.docIds).length === 1 ? "Brief" : "Briefe"} abgelegt, {ergebnis.termine} {ergebnis.termine === 1 ? "Termin" : "Termine"} eingetragen.</>}</p>
          <ul className="stapel-liste">{items.filter((it) => ergebnis.docIds[it.id]).map((it) => <li key={it.id}><button type="button" className="text-link" onClick={() => ein?.onDokument(ergebnis.docIds[it.id])} data-stapel-zum-dokument>{titelDerKarte(it)} › </button></li>)}</ul>
          {ergebnis.kopien && <p className="stapel-unterzeile" data-stapel-kopien={ergebnis.kopien.namen.length}>{ergebnis.kopien.namen.length} lesbare {ergebnis.kopien.namen.length === 1 ? "Kopie" : "Kopien"} in „{ergebnis.kopien.ordner}“{ergebnis.kopien.namen.length ? `: ${ergebnis.kopien.namen.slice(0, 3).join(", ")}${ergebnis.kopien.namen.length > 3 ? " …" : ""}` : ""}</p>}
          {ergebnis.termine > 0 && <button type="button" className="text-link" onClick={() => ein?.onFristen()} data-stapel-zu-fristen>Zu den Terminen ›</button>}
          {ergebnis.fehler.map((f) => <p className="form-error" key={f}>{f}</p>)}
          {items.length > (ergebnis.nurKopien ? ergebnis.kopien?.namen.length || 0 : Object.keys(ergebnis.docIds).length) && <p className="stapel-unterzeile">{an.texte.nichtBestaetigt}</p>}
          <div className="modal-actions"><button type="button" className="button primary knopf-haupt" onClick={onClose} data-stapel-fertig>Fertig</button></div>
        </>}
      </section>}
    </div>
    {kiStuecke && ein?.ki && ein.ki({ stuecke: kiStuecke, onEinordnen: kiEinordnen, onClose: () => setKiStuecke(null) })}
    {kopierAuftrag && <KiKopierFenster titel={kopierAuftrag.titel} grund={kopierAuftrag.grund} auftraege={kopierAuftrag.auftraege} darfHinaus={kiAn?.darfHinaus} onClose={() => setKopierAuftrag(null)}/>}
    {zfAnsicht && (() => { const q = zfDaten.current.get(zfAnsicht.qKey); if (!q) return null; const e = zfAnsicht;
      return <div className="modal-backdrop stapel-ansicht-hinten" role="presentation">
        <div className="modal stapel-ansicht" role="dialog" aria-modal="true" aria-label={`Seite ${e.seite + 1} aus ${e.name}`} data-zf-ansicht={`${e.qKey}#${e.seite}`}>
          <div className="modal-head"><h2>Seite {e.seite + 1} · {e.name}</h2>
            <button className="icon-button" onClick={() => setZfAnsicht(null)} aria-label="Ansicht schließen" data-zf-ansicht-zu><X/></button></div>
          <PdfLeser seiten={[d.leserSeiten(q.analyse)[e.seite]]} zeichne={(_i, c, breite, grad) => d.stapelSeiteZeichnen(q.file, e.seite, c, breite, ((e.drehung || 0) + grad) % 360)}/>
        </div>
      </div>; })()}
    {liveAnsicht && (() => { const alle = d.leserSeiten({ seiten: liveAnsicht.alle as StapelSeite[] }), file = liveAnsicht.file, seiten = liveAnsicht.seiten;
      return <div className="modal-backdrop stapel-ansicht-hinten" role="presentation">
        <div className="modal stapel-ansicht" role="dialog" aria-modal="true" aria-label={`Brief ${liveAnsicht.nr} ansehen`} data-stapel-live-ansicht={liveAnsicht.nr}>
          <div className="modal-head"><h2>Brief {liveAnsicht.nr}</h2>
            <button className="icon-button" onClick={() => setLiveAnsicht(null)} aria-label="Ansicht schließen" data-stapel-live-ansicht-zu><X/></button></div>
          <PdfLeser seiten={seiten.map((x) => alle[x]).filter(Boolean)} zeichne={(i, c, breite, grad) => d.stapelSeiteZeichnen(file, seiten[i], c, breite, grad)}/>
        </div>
      </div>; })()}
    {kopfForm && <div className="modal-backdrop" role="presentation">
      <form className="modal stapel-kopf-form" role="dialog" aria-modal="true" aria-label={`Brief ${kopfForm.nr}: Titel und Datum`} data-stapel-kopf-form={kopfForm.nr} onSubmit={(e) => { e.preventDefault(); kopfSpeichern(); }}>
        <div className="modal-head"><h2>Brief {kopfForm.nr}</h2><button type="button" className="icon-button" onClick={() => setKopfForm(null)} aria-label="Schließen"><X/></button></div>
        <label className="field"><span>Titel</span><input value={kopfForm.titel} onChange={(e) => setKopfForm({ ...kopfForm, titel: e.target.value })} placeholder={kopfForm.vorschlag || "Titel des Briefs"} data-stapel-kopf-titel/></label>
        <label className="field"><span>Datum</span><input type="date" value={kopfForm.datum} onChange={(e) => setKopfForm({ ...kopfForm, datum: e.target.value })} data-stapel-kopf-datum/></label>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={() => setKopfForm(null)}>Abbrechen</button><button type="submit" className="button primary knopf-haupt" data-stapel-kopf-speichern>Übernehmen</button></div>
      </form>
    </div>}
    {ansicht && (() => { const h = herkunft.current[ansicht]; if (!h?.analyse || !h.file || !h.seiten?.length) return null;
      const nr = items.findIndex((x) => x.id === ansicht) + 1, file = h.file, seiten = h.seiten, dreh = h.drehung || {};
      const alle = d.leserSeiten(h.analyse);
      return <div className="modal-backdrop stapel-ansicht-hinten" role="presentation">
        <div className="modal stapel-ansicht" role="dialog" aria-modal="true" aria-label={`Brief ${nr} ansehen`} data-stapel-ansicht={nr}>
          <div className="modal-head"><h2>Brief {nr}{karten[ansicht]?.titel ? ` · ${karten[ansicht].titel}` : ""}</h2>
            <button className="icon-button" onClick={() => setAnsicht(null)} aria-label="Ansicht schließen" data-stapel-ansicht-zu><X/></button></div>
          {(kiBer[ansicht]?.length || 0) > 0
            ? <PdfLeser seiten={kiSeiten(ansicht, alle, seiten)} zeichne={(i, c, breite, grad) => d.stapelSeiteZeichnen(file, seiten[i], c, breite, ((dreh[seiten[i]] || 0) + grad) % 360)}
                onWort={(w, neu) => void kiWort(ansicht, w, neu)} onAlleKi={(i) => { const id = ansicht; const liste = [...(kiBer[id] || [])].filter((x) => x.seite === i && !x.schutz).sort((a, b2) => b2.zeile - a.zeile || b2.s - a.s); void (async () => { for (const b of liste) await kiWort(id, b, b.neu); })(); }}/>
            : <PdfLeser seiten={seiten.map((x) => alle[x])} zeichne={(i, c, breite, grad) => d.stapelSeiteZeichnen(file, seiten[i], c, breite, ((dreh[seiten[i]] || 0) + grad) % 360)}/>}
        </div>
      </div>; })()}
  </div>;
}
