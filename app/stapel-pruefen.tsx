/** Werkzeug „Stapel prüfen“ (Klaus 09.12.2026 über die Hauptsitzung, Bausitzung L): ein geführter Ablauf an EINER Stelle im Eingang.
 *  1 Wählen (PDF oder Eingang) · 2 Trennen (Bildchen, Schnitte: Trennblatt = sicher, sonst Vorschlag) · 3 Einordnen (je Brief Bereich,
 *  Titel, Datum, Absender, Termine mit Textstelle; „Stimmt“) · 4 Ablegen (Briefe in die Akte, bestätigte Termine in den Kalender).
 *  Rechnet nur über den Stapel-Kern (lib/stapel-kern) und die vorhandenen Wege des Eingangs (Einreihen, Fristen-Ankunft, Sammelablage). */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, FileText, Folder, Printer, RefreshCw, Scissors, Share2, Trash2, Undo2, X } from "lucide-react";
import { PdfLeser, type LeserSteuerung } from "./pdf-leser";
import { InfoPopover } from "./ui-controls";
import { DatumFeld } from "./datum-feld";
import { dateiDrucken } from "./drucken";
import { briefVorschlag, leserSeiten as leserSeitenVon, stapelAbbrechen, stapelAlleRichtig, stapelAlleRichtigZurueck, stapelKorrigieren, stapelLesen, stapelSeiteZeichnen, stapelTeilen, stapelVergessen, type StapelAnalyse } from "./stapel-trennen";
import { lesbareAngabenLesen, lesbarName, nameSaeubern, teileAusSchnitten, teilName, teilText, type TeilVorschlag } from "../lib/stapel-kern/index.ts";
import { pdfLibLaden } from "./stapel";
import { dateiTeilen } from "./teilen";
import { karteEinordnen } from "../lib/ki-einordnen";
import type { MaskeProfil } from "../lib/maske";
import type { EingangStueck, KiAblage } from "../lib/ki-sortieren-eingang";
const KiSortierenEingang = lazy(() => import("./ki-sortieren-eingang").then((m) => ({ default: m.KiSortierenEingang })));
import { KOPIE_HINWEIS, kopieOrdnerOeffnen, kopieOrdnerWaehlen, kopienSchreiben, kopieWahlLesen, kopieWahlSchreiben, type KopieWahl } from "./lesbare-kopie";
import { stapelOrdnerGemerkt, stapelOrdnerNativ, stapelOrdnerWaehlen, stapelOrdnerWieder } from "./stapel-ordner";
import { hintergrundFenster, hintergrundHoeren, hintergrundStand, hintergrundStarten, hintergrundUebernehmen } from "./stapel-hintergrund";
import { standMerken, standVergessen, type AkteStand } from "./stapel-stand";
import { FAMILY_CATEGORIES } from "../lib/family-categories";
import type { CentralIntakeQueueItem } from "../lib/central-intake";
import type { DocumentIntakeSource } from "../lib/document-intake";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { fristPruefungVon } from "../lib/fristen-sicher";

const STELLE = "familienakte-stapel-stelle-v1";
function stelleLesen(k: string): number { try { return Number((JSON.parse(localStorage.getItem(STELLE) || "{}") as Record<string, number>)[k]) || 0; } catch { return 0; } }
function stelleMerken(k: string, i: number) {
  try { const m = JSON.parse(localStorage.getItem(STELLE) || "{}") as Record<string, number>; delete m[k]; m[k] = i; const e = Object.entries(m).slice(-20); localStorage.setItem(STELLE, JSON.stringify(Object.fromEntries(e))); } catch { /* nur diese Sitzung */ }
}
export const STAPEL_HILFE = "Stapel prüfen\n• **1 Wählen:** ein PDF vom Scanner (auch mehrere), einen ganzen Ordner (alle PDFs darin, auch 30 und mehr) oder PDFs, die schon im Eingang liegen.\n• **Masse:** gelesen wird jede Seite, Seite für Seite, ohne Grenze. „Abbrechen“ hält an – gelesene Seiten bleiben gemerkt, beim nächsten Mal geht es dort weiter. „Alle übrigen übernehmen“ nimmt bei vielen PDFs den Vorschlag, ohne jedes einzeln anzusehen. Am Handy läuft es mit einer Meldung in der Leiste weiter, auch wenn der Bildschirm ausgeht.\n• **Im Hintergrund vorbereiten:** Lesen, Texterkennung, Trennen und Vorschläge laufen ohne offenes Fenster weiter – du kannst in der Akte weiterarbeiten. Ist alles bereit, kommt die Meldung „n Briefe bereit zum Prüfen“; „Prüfen“ öffnet hier bei Schritt 2. Abgelegt wird erst nach deiner Bestätigung.\n• **2 Trennen:** Mit **Trennblatt** (sicher): „Trennblatt drucken“, einseitig ausdrucken und beim Scannen zwischen zwei Briefe legen – die Akte erkennt es am QR-Code, schneidet dort und lässt das Blatt weg, auch wenn der Scanner leere Seiten überspringt. **Ohne Trennblatt** liest die Akte jede Seite auf dem Gerät und schlägt Schnitte vor („Seite 1 von 2“, Anrede, Anschrift, Datum, Betreff, Gruß) – das kann irren, bitte prüfen. Ein Tipp zwischen zwei Seiten setzt oder entfernt einen Schnitt.\n• **Durchblättern wie in einem PDF-Leser:** die Seiten stehen groß untereinander, zwischen den Briefen eine Linie mit „Brief 3 · Absender · Datum“ (durchgezogen = Trennblatt, gestrichelt = Vorschlag, Grund hinter ⓘ). Oben: Suche im erkannten Text (Treffer gelb), „Seite 37 von 120“ zum Springen, „Springen …“ zu einem Brief, Zoom (am Handy mit zwei Fingern oder Doppeltipp), Miniaturen am Rand. „nächste unsichere“ springt zum nächsten Vorschlag.\n• **Seiten weglassen:** der Mülleimer an einer Seite lässt sie weg (Rückgängig daneben). Leere und fast leere Seiten, Trennblätter und doppelt eingezogene Seiten sind schon grau vorgeschlagen. Weggelassenes kommt nicht in die Briefe; die Original-Datei bleibt unverändert. Drehen (↻) dreht die Seite auch in der Ablage.\n• **Unsichere Wörter:** was die Texterkennung nicht sicher lesen konnte, ist rot unterstrichen. Tippen öffnet das Wort: ändern und ✓, oder nur ✓ (stimmt), × schließt. „nächstes“ springt weiter, „Alle als richtig“ nimmt alle Markierungen weg. Korrekturen gelten für Suche, Einordnung und die lesbare Kopie; das Bild der Seite bleibt.\n• **3 Einordnen:** je Brief ein Vorschlag – Bereich, Titel, Datum, Absender und erkannte Termine mit Textstelle. Alles änderbar; „Stimmt“ je Brief oder „Alle bestätigen“; „nur unsichere“ zeigt, was genauer anzusehen ist (ohne Trennblatt getrennt, Datum oder Absender fehlt, Termin uneinig).\n• **4 Ablegen:** bestätigte Briefe kommen in die Akte, angehakte Termine in den Kalender. Nicht Bestätigtes bleibt im Eingang.\n• **Lesbare Kopie:** „Zusätzlich als lesbare Kopie speichern“ legt je Brief eine normale, durchsuchbare PDF in einen Ordner deiner Wahl (gemerkt), Name z. B. 2026-11-12_DRK_Gutachten.pdf – auf der Karte änderbar. Diese Kopien sind nicht verschlüsselt: nur eigenen Speicher wählen.\n• Die Original-Datei bleibt unverändert. Am Stapel im Eingang macht „Zurückholen“ das Aufteilen rückgängig. Nichts geht ins Netz.";

export type StapelQuelle = { key: string; name: string; itemId?: string; file?: File; source: DocumentIntakeSource };
export type BriefVorgabe = { bereich: string; titel: string; datum: string | null; absender: string };
type Karte = BriefVorgabe & { stimmt: boolean; geladen: boolean; /** Vorschlag von KI (Marke an der Karte) */ vonKi?: boolean; termine: Record<string, { an: boolean; datum: string }>; /** Name der lesbaren Kopie, von Hand geändert */ dateiname?: string };
type Ergebnis = { docIds: Record<string, string>; fehler: string[]; termine: number; kopien?: { ordner: string; namen: string[] }; /** Block D: nicht in die Akte, nur Kopien */ nurKopien?: boolean };

const SCHRITTE = ["Wählen", "Trennen", "Einordnen", "Ablegen"] as const;
const deutsch = (d: string | null | undefined) => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : "–"; };
const kopfCache = new Map<string, TeilVorschlag>();
const istPdf = (f: Pick<File, "name" | "type">) => /\.pdf$/i.test(f.name) || f.type === "application/pdf";
const erledigt = (i: CentralIntakeQueueItem) => i.status === "Übernommen" || i.status === "Nicht übernommen";

export function StapelPruefen({ queue, records, bereit, dateiVon, textVon, einreihen, ablegen, fristen, onDokument, onFristen, onClose, profil, fortsetzen = null, nurKopieErledigt }: {
  queue: CentralIntakeQueueItem[]; records: FamilyRecordUnion[]; bereit: boolean;
  dateiVon: (itemId: string) => Promise<File>;
  /** Text eines Eingangs wie im Prüf-Fenster (Teile: schon gelesen, keine zweite Texterkennung). */
  textVon: (itemId: string) => Promise<string>;
  /** Teile (oder die ganze Datei) als Eingänge anlegen; ist es ein Eingang, gilt er danach als aufgeteilt. Gibt die Kennungen zurück. */
  einreihen: (q: StapelQuelle, dateien: File[], aufgeteilt: boolean) => Promise<string[]>;
  ablegen: (ids: string[], vorgaben: Map<string, BriefVorgabe>, fortschritt: (n: number) => void) => Promise<{ docIds: Record<string, string>; fehler: string[] }>;
  /** Termine: angehakte bestätigen (in den Kalender), abgewählte verwerfen (Papierkorb). Gibt die Zahl der eingetragenen zurück. */
  fristen: (bestaetigen: Array<{ id: string; datum: string }>, verwerfen: string[]) => Promise<number>;
  onDokument: (docId: string) => void; onFristen: () => void; onClose: () => void;
  /** Maske der Akte für „Mit KI einordnen“ (derselbe Weg wie „Mit großer KI sortieren“ im Eingang). */
  profil?: MaskeProfil;
  /** Block D: angefangener Stapel („Später weitermachen“) – das Werkzeug beginnt dort, wo es gemerkt wurde. */
  fortsetzen?: AkteStand | null;
  /** Block D „Nur lesbare Kopien“: diese Briefe nicht in die Akte – im Eingang als erledigt vermerken. */
  nurKopieErledigt?: (ids: string[]) => Promise<void>;
}) {
  const [standId] = useState(() => fortsetzen?.id || (globalThis.crypto?.randomUUID?.() ?? `stand-${Date.now()}`));
  // Was „Im Hintergrund vorbereiten“ gelesen hat (oder noch liest), übernimmt das Werkzeug beim Öffnen und beginnt bei Schritt 2.
  const [vomHintergrund] = useState(() => hintergrundUebernehmen());
  const [schritt, setSchritt] = useState<number>(fortsetzen ? fortsetzen.schritt : vomHintergrund ? 1 : 0);
  const [gewaehlt, setGewaehlt] = useState<StapelQuelle[]>(fortsetzen ? fortsetzen.quellen.map((q) => ({ key: q.key, name: q.name, itemId: q.itemId, file: q.datei, source: (q.source || "Datei") as DocumentIntakeSource })) : vomHintergrund?.quellen || []);
  const [imHg, setImHg] = useState(() => hintergrundStand()?.laeuft ? hintergrundStand()!.text || "wird gelesen …" : "");
  // Klaus 10.12.2026 (2.28.112, 40-Seiten-Stapel): war das Fenster offen, als der Hintergrund fertig wurde, blieb es bei „1 Wählen · Weiter (0)“ –
  // das Ergebnis lag ungenutzt im Speicher. Jetzt steht groß „✓ n Briefe bereit – Jetzt prüfen“ (springt zu „2 Trennen“).
  const [bereitBriefe, setBereitBriefe] = useState<number | null>(null);
  useEffect(() => { hintergrundFenster(true); return () => hintergrundFenster(false); }, []);
  useEffect(() => hintergrundHoeren((j) => { setImHg(j?.laeuft ? j.text || "wird gelesen …" : ""); setBereitBriefe(j && !j.laeuft && j.briefe > 0 ? j.briefe : null); if (j && !j.laeuft && j.fehler) setHinweis(j.fehler); }), []);
  const eingangPdfs = useMemo(() => queue.filter((i) => !erledigt(i) && !i.stapelTeil && istPdf(i.file) && i.status !== "Analyse läuft"), [queue]);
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
  const [schnitte, setSchnitte] = useState<Map<number, "sicher" | "vorschlag" | "hand">>(new Map());
  const [plaene, setPlaene] = useState<Array<{ q: StapelQuelle; file: File; analyse: StapelAnalyse; teile: number[][]; drehung?: Record<number, number> }>>([]);
  const [arbeit, setArbeit] = useState("");
  const [masse, setMasse] = useState(false);
  const laufend = useRef<File | null>(null);
  const [sicherIds, setSicherIds] = useState<Set<string>>(() => new Set(fortsetzen?.sicherIds || []));
  const [nurUnsicher, setNurUnsicher] = useState(false);
  // Schritt 3/4
  const [ids, setIds] = useState<string[]>(fortsetzen?.ids || []);
  const [karten, setKarten] = useState<Record<string, Karte>>(fortsetzen?.karten || {});
  // je Brief: Zeilen (Textschicht der Kopie), Scan-Zeit und – für Vorschau und „Ansehen“ (Klaus 10.12.2026: „man sieht nicht, welcher Brief hinter der Karte steckt“) – seine Seiten im Stapel
  const herkunft = useRef<Record<string, { zeilen: Array<Array<{ text: string; y: number; x?: number; w?: number; h?: number }> | null>; scan: number; seiten?: number[]; file?: File; analyse?: StapelAnalyse; drehung?: Record<number, number>; /** gemerktes Vorschaubild (Weitermachen) */ bild?: string }>>(fortsetzen ? { ...fortsetzen.herkunft } : {});
  // Block D: „In die Akte“ (ab Werk) oder „Nur lesbare Kopien“ (nicht in die Akte, Briefe im Eingang erledigt)
  const [ablage, setAblage] = useState<"akte" | "kopien">(fortsetzen?.ablage || "akte");
  const [ansicht, setAnsicht] = useState<string | null>(null);
  const [kopie, setKopieRoh] = useState<KopieWahl>(() => kopieWahlLesen());
  const setKopie = (w: KopieWahl) => { setKopieRoh(w); kopieWahlSchreiben(w); };
  const [kopieFehler, setKopieFehler] = useState("");
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !arbeit) onClose(); }; window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc); }, [onClose, arbeit]);

  // Android/Windows-App: echte Ordnerwahl (Klaus 10.12.2026), Ordner gemerkt; im Browser die Ordnerwahl des Browsers.
  const [gemerkterOrdner, setGemerkterOrdner] = useState(() => (stapelOrdnerNativ() ? stapelOrdnerGemerkt()?.name || "" : ""));
  const ordnerNativ = async (wieder: boolean) => {
    setHinweis(""); setArbeit("Ordner wird gelesen …");
    try {
      const r = wieder ? await stapelOrdnerWieder() : await stapelOrdnerWaehlen();
      if (!r) return;
      setGemerkterOrdner(stapelOrdnerGemerkt()?.name || "");
      if (!r.dateien.length) { setHinweis(`Im Ordner „${r.name}“ liegen keine PDFs.`); return; }
      dazu(r.dateien); setHinweis(`${r.dateien.length} ${r.dateien.length === 1 ? "PDF" : "PDFs"} aus „${r.name}“ übernommen.`);
    } catch (e) { if ((e as DOMException)?.name !== "AbortError") setHinweis(e instanceof Error ? e.message : "Der Ordner ließ sich nicht lesen."); }
    finally { setArbeit(""); }
  };
  const jetztPruefen = () => {
    const j = hintergrundUebernehmen(); setBereitBriefe(null); if (!j) return;
    setGewaehlt(j.quellen); setK(0); setHinweis(j.fehler); setSchritt(1);
  };
  /** Dateien holen, Lesen im Hintergrund starten, Fenster zu – weiterarbeiten; die Meldung „n Briefe bereit zum Prüfen“ öffnet wieder hier. */
  const imHintergrund = async () => {
    setArbeit("Stapel werden geholt …");
    try {
      const quellen: StapelQuelle[] = [];
      for (const g of gewaehlt) quellen.push(g.file ? g : { ...g, file: await dateiVon(g.itemId!) });
      if (!hintergrundStarten(quellen)) { setHinweis("Es wird schon ein Stapel im Hintergrund vorbereitet – bitte warten, bis die Meldung kommt."); return; }
      onClose();
    } catch (e) { setHinweis(e instanceof Error ? e.message : "Die Stapel ließen sich nicht holen."); }
    finally { setArbeit(""); }
  };

  // ---------- 2 Trennen: aktuellen Stapel lesen ----------
  const aktuell = gewaehlt[k];
  const [aktuelleDatei, setAktuelleDatei] = useState<File | null>(null);
  useEffect(() => {
    if (schritt !== 1 || !aktuell) return;
    let aus = false; setFehler(""); setStand("Stapel ansehen …");
    void (async () => {
      try {
        const file = aktuell.file || await dateiVon(aktuell.itemId!);
        if (aus) return; setAktuelleDatei(file);
        const a = await stapelLesen(file, (t) => { if (!aus) setStand(t); });
        if (aus) return;
        const w = wiederTrennen.current && wiederTrennen.current.qKey === aktuell.key ? wiederTrennen.current : null;
        if (w) { wiederTrennen.current = null; setSchnitte(new Map(w.schnitte as Array<[number, "sicher" | "vorschlag" | "hand"]>)); setWegWahl(new Map(w.weg)); setDrehung(w.drehung || {}); }
        else { setSchnitte(new Map(a.vorschlag.schnitte)); setWegWahl(new Map(Object.entries(a.wegGrund || {}).map(([i, g]) => [Number(i), g]))); setDrehung({}); }
        setGelesen({ key: aktuell.key, a });
      } catch (e) {
        if (aus) return;
        if ((e as Error)?.name === "StapelAbgebrochen") { setFehler(""); setSchritt(0); setHinweis(`„${aktuell.name}“ angehalten – die gelesenen Seiten sind gemerkt. Beim nächsten Mal geht es dort weiter.`); return; }
        setFehler(e instanceof Error ? e.message : "Der Stapel ließ sich nicht lesen.");
      }
    })();
    return () => { aus = true; };
  }, [schritt, k]);
  const analyse = schritt === 1 && gelesen && gelesen.key === aktuell?.key ? gelesen.a : null;
  const n = analyse?.seiten.length || 0;
  // Weglassen (Klaus 09.12.): vorgeschlagen (Trennblatt, leer, fast leer, doppelt) schon grau; je Seite weglassen/zurückholen
  const [wegWahl, setWegWahl] = useState<Map<number, string>>(new Map());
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
  const leserSeiten = useMemo(() => analyse ? leserSeitenVon(analyse) : [], [analyse, korr]); // eslint-disable-line react-hooks/exhaustive-deps
  const onWort = useCallback((w: { seite: number; zeile: number; s: number; l: number }, neu: string | null) => { if (!analyse || !aktuelleDatei) return; void stapelKorrigieren(aktuelleDatei, analyse, w.seite, w.zeile, w.s, w.l, neu); setKorr((n) => n + 1); }, [analyse, aktuelleDatei]);
  // „Alle als richtig“ lässt sich zurücknehmen (Klaus 10.12.2026)
  const [alleRichtigVorher, setAlleRichtigVorher] = useState<{ key: string; vorher: Awaited<ReturnType<typeof stapelAlleRichtig>> } | null>(null);
  const onAlleRichtig = useCallback(() => { if (!analyse || !aktuelleDatei) return; const key = aktuell?.key || ""; const p = stapelAlleRichtig(aktuelleDatei, analyse); setKorr((n) => n + 1); void p.then((vorher) => setAlleRichtigVorher(vorher.size ? { key, vorher } : null)); }, [analyse, aktuelleDatei, aktuell]);
  const alleRichtigZurueck = () => { if (!analyse || !aktuelleDatei || !alleRichtigVorher) return; const v = alleRichtigVorher.vorher; setAlleRichtigVorher(null); void stapelAlleRichtigZurueck(aktuelleDatei, analyse, v); setKorr((n) => n + 1); };
  const zeichne = useCallback((i: number, c: HTMLCanvasElement, breite: number, grad: number) => aktuelleDatei ? stapelSeiteZeichnen(aktuelleDatei, i, c, breite, grad) : Promise.resolve(), [aktuelleDatei]);
  const [seiteJetzt, setSeiteJetzt] = useState(0);
  // Klaus 10.12.2026: beim Wiederöffnen an der letzten Stelle weiter (je Stapel gemerkt; Bestätigungen stehen sofort in den gemerkten Seiten).
  const stelleKey = aktuelleDatei ? `${aktuelleDatei.name}|${aktuelleDatei.size}` : "";
  const gemerkteStelle = useMemo(() => (stelleKey ? stelleLesen(stelleKey) : 0), [stelleKey]); // gelesen, bevor der Leser „Seite 1“ meldet
  const gesprungen = useRef("");
  const beiSeite = useCallback((i: number) => { setSeiteJetzt(i); if (stelleKey && gesprungen.current === stelleKey) stelleMerken(stelleKey, i); }, [stelleKey]);
  useEffect(() => {
    if (!analyse || !stelleKey || gesprungen.current === stelleKey) return;
    const s = gemerkteStelle;
    const t = window.setTimeout(() => { if (s > 0 && s < analyse.seiten.length) leser.current?.zuSeite(s); gesprungen.current = stelleKey; }, 80);
    return () => window.clearTimeout(t);
  }, [analyse, stelleKey, gemerkteStelle]);
  const unsichere = useMemo(() => [...schnitte.entries()].filter(([, a]) => a === "vorschlag").map(([i]) => i).sort((a, b) => a - b), [schnitte]);
  const briefJetzt = (() => { for (let j = seiteJetzt; j >= 0; j--) { const t = teilVon.get(j); if (t !== undefined) return t; } return 0; })();
  const naechsteUnsichere = () => { const z = unsichere.find((i) => i > seiteJetzt) ?? unsichere[0]; if (z !== undefined) leser.current?.zuSeite(z, -60); };
  // Kopf je Brief: Absender und Datum aus dem gelesenen Text (Briefkopf-Leser der Akte), einmal je Text
  const [kopfInfo, setKopfInfo] = useState<Record<string, TeilVorschlag>>({});
  useEffect(() => {
    if (!analyse) return; let aus = false;
    void (async () => { for (const t of teile) { const text = teilText(analyse, t); const key = `${t[0]}|${text.length}`; if (aus) return; if (kopfCache.has(text)) { const v = kopfCache.get(text)!; setKopfInfo((alt) => alt[key] ? alt : { ...alt, [key]: v }); continue; }
      const v = await briefVorschlag(text, aktuell?.name || "Brief.pdf").catch(() => null); if (!v || aus) continue; kopfCache.set(text, v); setKopfInfo((alt) => ({ ...alt, [key]: v })); } })();
    return () => { aus = true; };
  }, [analyse, teile]);  
  const briefKopf = (t: number) => { const seiten = teile[t]; if (!analyse || !seiten) return ""; const v = kopfInfo[`${seiten[0]}|${teilText(analyse, seiten).length}`]; return [v?.absender, v?.datum ? deutsch(v.datum) : ""].filter(Boolean).join(" · "); };

  type Plan = { q: StapelQuelle; file: File; analyse: StapelAnalyse; teile: number[][]; drehung?: Record<number, number> };
  /** Alle Stapel geplant: Teile anlegen und in den Eingang (vorhandene Wege), dann Einordnen. */
  const anlegen = async (neu: Plan[]) => {
    setArbeit("Briefe werden angelegt …");
    try {
      const alle: string[] = [], sicherNeu = new Set<string>();
      for (const [j, p] of neu.entries()) {
        setArbeit(`Briefe werden angelegt … Stapel ${j + 1} von ${neu.length}`);
        const ganz = p.teile.length === 1 && p.teile[0].length === p.analyse.seiten.length && !Object.values(p.drehung || {}).some((d) => d % 360);
        let ids: string[];
        if (ganz && p.q.itemId) ids = [p.q.itemId];
        else ids = await einreihen(p.q, ganz ? [p.file] : await stapelTeilen(p.file, p.analyse, p.teile, (nr, anz) => teilName(p.q.name, nr, anz), p.drehung), !ganz);
        if (p.analyse.vorschlag.mitTrennblatt) ids.forEach((id) => sicherNeu.add(id));
        // je Brief die erkannten Zeilen seiner Seiten (für die Textschicht der lesbaren Kopie) und die Scan-Zeit
        const seitenJe = ganz ? [p.analyse.seiten.map((_, x) => x)] : p.teile;
        ids.forEach((id, j) => { herkunft.current[id] = { zeilen: (seitenJe[j] || []).map((x) => p.analyse.seiten[x]?.ocr ? p.analyse.seiten[x].zeilen : null), scan: p.file.lastModified || Date.now(), seiten: seitenJe[j] || [], file: p.file, analyse: p.analyse, drehung: p.drehung }; });
        alle.push(...ids);
        void stapelVergessen(p.file);
      }
      setSicherIds(sicherNeu); setIds(alle); setKarten({}); setSchritt(2);
    } catch (e) { setFehler(e instanceof Error ? e.message : "Die Briefe ließen sich nicht anlegen."); }
    finally { setArbeit(""); }
  };
  /** Die schon geplanten Stapel vor dem gezeigten; nach „Weitermachen“ aus dem Gemerkten (Lesen kommt aus dem Seitenspeicher). */
  const bisher = async (): Promise<Plan[]> => {
    if (plaene.length >= k) return plaene.slice(0, k);
    const out = [...plaene];
    for (let j = out.length; j < k; j++) {
      const q = gewaehlt[j], g = gemerktePlaene.current.find((x) => x.qKey === q.key);
      setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} wird geholt …`);
      const file = q.file || await dateiVon(q.itemId!); const a = await stapelLesen(file, (t) => setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} · ${t}`));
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
    setMasse(true);
    try {
      for (let j = k + 1; j < gewaehlt.length; j++) {
        const q = gewaehlt[j];
        const file = q.file || await dateiVon(q.itemId!);
        laufend.current = file;
        setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} · ${q.name}`);
        const a = await stapelLesen(file, (t) => setArbeit(`Stapel ${j + 1} von ${gewaehlt.length} · ${t}`));
        neu.push({ q, file, analyse: a, teile: a.teile.length ? a.teile : [a.seiten.map((_, i) => i)] });
      }
      laufend.current = null; setPlaene(neu);
      await anlegen(neu);
    } catch (e) {
      laufend.current = null;
      if ((e as Error)?.name === "StapelAbgebrochen") { setPlaene(neu); setArbeit(""); setFehler(`Angehalten nach ${neu.length} von ${gewaehlt.length} Stapeln. Gelesene Seiten sind gemerkt – „Alle übrigen übernehmen“ macht dort weiter.`); }
      else { setArbeit(""); setFehler(e instanceof Error ? e.message : "Der Stapel ließ sich nicht lesen."); }
    } finally { setMasse(false); }
  };

  // ---------- Block D: Später weitermachen ----------
  /** Der Stand, wie er gerade ist – nur Daten (lib/stapel-kern/stand.ts), gespeichert in app/stapel-stand.ts. */
  const standJetzt = (): AkteStand => {
    const geplant = plaene.length >= k ? plaene.slice(0, k).map((p) => ({ qKey: p.q.key, teile: p.teile, drehung: p.drehung })) : gemerktePlaene.current.slice(0, k);
    const hk: AkteStand["herkunft"] = {};
    for (const id of ids) { const h = herkunft.current[id]; if (!h) continue; const bild = h.bild || (h.analyse && h.seiten?.length ? h.analyse.seiten[h.seiten[0]]?.bild : undefined);
      hk[id] = { zeilen: h.zeilen, scan: h.scan, seiten: h.seiten || [], ...(bild && bild.length < 400000 ? { bild } : {}) }; }
    const jetzt = new Date().toISOString();
    return { id: standId, angelegt: fortsetzen?.angelegt || jetzt, geaendert: jetzt, schritt: Math.min(schritt, 2) as 0 | 1 | 2,
      quellen: gewaehlt.map((g) => ({ key: g.key, name: g.name, itemId: g.itemId, source: g.source, ...(!g.itemId && g.file ? { datei: g.file } : {}) })),
      k, plaene: geplant,
      trennen: schritt === 1 && analyse && aktuell ? { qKey: aktuell.key, schnitte: [...schnitte.entries()], weg: [...wegWahl.entries()], drehung } : (wiederTrennen.current || null),
      ids, karten, sicherIds: [...sicherIds], herkunft: hk, ablage };
  };
  const spaeter = async () => {
    setArbeit("Wird gemerkt …");
    try { if (await standMerken(standJetzt())) onClose(); else setHinweis("Konnte nicht gemerkt werden (Speicher des Browsers voll oder gesperrt)."); }
    finally { setArbeit(""); }
  };
  const SpaeterKnopf = () => <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => void spaeter()} title="Den Stand merken und das Fenster schließen – im Eingang unter „Angefangene Stapel“ geht es weiter, auch nach einem Neustart" data-stapel-spaeter>Später weitermachen</button>;
  // fertig abgelegt: der angefangene Stapel ist erledigt
  useEffect(() => { if (ergebnis) void standVergessen(standId); }, [ergebnis, standId]);

  // ---------- 3 Einordnen: Vorschlag je Brief aus dem Kern ----------
  const items = useMemo(() => ids.map((id) => queue.find((i) => i.id === id)).filter(Boolean) as CentralIntakeQueueItem[], [ids, queue]);
  const laedt = useRef(new Set<string>());
  useEffect(() => {
    if (schritt !== 2) return;
    for (const it of items) {
      if (karten[it.id] || laedt.current.has(it.id) || !it.analysis || it.status === "Analyse läuft") continue;
      laedt.current.add(it.id);
      void (async () => {
        let v = { titel: it.analysis?.title || it.file.name, bereich: it.analysis?.plan.lifeArea || "Sonstiges", datum: it.analysis?.date || null, absender: "" } as BriefVorgabe;
        try { const text = await textVon(it.id); const b = await briefVorschlag(text, it.file.name); v = { titel: b.titel, bereich: b.bereich, datum: b.datum, absender: b.absender }; } catch (e) { console.warn("Stapel prüfen: Vorschlag nicht gelesen", e); /* Vorschlag des Eingangs bleibt */ }
        // Block E: wieder eingelesene lesbare Kopie (Scan-Ordner) – ihre bestätigten Angaben gehen vor
        const k = await kopieAngaben(it.id); if (k) v = { titel: k.titel || v.titel, bereich: k.bereich || v.bereich, datum: k.datum || v.datum, absender: k.absender || v.absender };
        setKarten((alt) => ({ ...alt, [it.id]: { ...v, stimmt: false, geladen: true, termine: {} } }));
      })();
    }
  }, [schritt, items, karten, textVon]);
  // „Mit KI einordnen“ (2.28.115, Klaus 10.12.2026): vorhandener Weg (Maske, Rückweg-Prüfung, KI-Fenster mit „Wer ist wer?“); zurück kommen
  // Bereich, Absender und – nur bei nichtssagendem Titel – „Absender – Art – Datum“ als Vorschlag; bestätigt wird wie immer mit „Stimmt“.
  const [kiStuecke, setKiStuecke] = useState<EingangStueck[] | null>(null);
  const kiOeffnen = async () => {
    setArbeit("Texte für die KI werden geholt …");
    try {
      const offen = items.filter((it) => karten[it.id] && !karten[it.id].stimmt);
      const st: EingangStueck[] = [];
      for (const it of offen) { const text = (await textVon(it.id).catch(() => "")).trim(); if (text) st.push({ id: it.id, name: karten[it.id].titel || it.file.name, text }); }
      if (!st.length) { setFehler("Kein Brief mit gelesenem Text zum Einordnen."); return; }
      setKiStuecke(st);
    } finally { setArbeit(""); }
  };
  const kiEinordnen = (m: Map<string, KiAblage>) => setKarten((alt) => {
    const neu = { ...alt };
    for (const [id, a] of m) { const c = neu[id]; if (c) neu[id] = { ...karteEinordnen(c, a, items.find((x) => x.id === id)?.file.name || ""), stimmt: false, vonKi: true }; }
    return neu;
  });
  /** Angaben einer lesbaren Kopie (nur wenn die Datei eine ist – Teile aus dem Trennen haben keine). */
  const kopieAngaben = async (id: string) => {
    try { const f = await dateiVon(id); if (!istPdf(f) || f.size > 60 * 1024 * 1024) return null;
      const lib = await pdfLibLaden() as unknown as { PDFDocument: { load: (b: Uint8Array, o?: unknown) => Promise<Parameters<typeof lesbareAngabenLesen>[0]> } };
      return lesbareAngabenLesen(await lib.PDFDocument.load(new Uint8Array(await f.arrayBuffer()), { ignoreEncryption: true, updateMetadata: false })); } catch { return null; }
  };
  // Block E: teilen/weitergeben (Mail, Messenger, Dateien) – der Brief unter dem Namen seiner lesbaren Kopie
  const teilen = async (it: CentralIntakeQueueItem) => {
    try { const f = await dateiVon(it.id); const r = await dateiTeilen(new File([f], nameSaeubern(kopieName(it) || f.name), { type: "application/pdf" }));
      setHinweis(r === "geteilt" ? "Geteilt." : r === "heruntergeladen" ? "Heruntergeladen – im Download-Ordner." : ""); }
    catch (e) { setHinweis(e instanceof Error ? e.message : "Teilen ging nicht."); }
  };
  const terminRecords = (it: CentralIntakeQueueItem) => (it.fristLesung?.ids || []).map((id) => records.find((r) => r.id === id)).filter((r): r is FamilyRecordUnion => !!r && r.status !== "archiviert");
  const karteSetzen = (id: string, teil: Partial<Karte>) => setKarten((alt) => ({ ...alt, [id]: { ...alt[id], ...teil } }));
  const kopieName = (it: CentralIntakeQueueItem) => { const c = karten[it.id]; if (!c) return ""; return c.dateiname ?? lesbarName({ datum: c.datum, absender: c.absender, titel: c.titel, scan: new Date(herkunft.current[it.id]?.scan || it.file.lastModified || Date.now()), uhrzeit: kopie.uhrzeit }); };
  const bereit3 = (it: CentralIntakeQueueItem) => !!karten[it.id]?.geladen && !!it.fristLesung;
  const bestaetigte = items.filter((it) => karten[it.id]?.stimmt && bereit3(it));
  /** Unsicher = bitte genauer ansehen: Schnitt nur vorgeschlagen (kein Trennblatt), Datum oder Absender fehlt, allgemeiner Bereich,
   *  oder ein Termin, bei dem die zwei Lesungen nicht übereinstimmen. */
  const unsicher = (it: CentralIntakeQueueItem) => { const c = karten[it.id]; if (!c) return true;
    return !sicherIds.has(it.id) || !c.datum || !c.absender.trim() || ["Sonstiges", "Archiv", "Korrespondenz"].includes(c.bereich) || terminRecords(it).some((r) => { const p = fristPruefungVon(r.data); return p?.stand === "erkannt" && p.abgleich !== "gleich"; }); };

  // ---------- 4 Ablegen ----------
  const [fertig, setFertig] = useState(0);
  const ablegenLos = async () => {
    if (!bestaetigte.length) return;
    setSchritt(3); setArbeit("Briefe werden abgelegt …"); setFertig(0);
    try {
      const vorgaben = new Map(bestaetigte.map((it) => { const c = karten[it.id]; return [it.id, { bereich: c.bereich, titel: c.titel, datum: c.datum, absender: c.absender }] as const; }));
      // lesbare Kopie: Datei und Text VOR dem Ablegen holen (danach gibt der Eingang seine Arbeitsdatei frei)
      const vorrat = new Map<string, { file: File; text: string }>();
      const mitKopie = kopie.an || ablage === "kopien", nurKopien = ablage === "kopien";
      if (mitKopie) for (const it of bestaetigte) { try { const f = await dateiVon(it.id); vorrat.set(it.id, { file: new File([await f.arrayBuffer()], f.name, { type: "application/pdf" }), text: await textVon(it.id).catch(() => "") }); } catch { /* fehlt dann in den Kopien, Meldung unten */ } }
      const r = nurKopien ? { docIds: {} as Record<string, string>, fehler: [] as string[] } : await ablegen(bestaetigte.map((it) => it.id), vorgaben, setFertig);
      const an: Array<{ id: string; datum: string }> = [], aus: string[] = [];
      for (const it of bestaetigte) if (r.docIds[it.id]) for (const rec of terminRecords(it)) {
        if (fristPruefungVon(rec.data)?.stand !== "erkannt") continue;
        const w = karten[it.id].termine[rec.id]; const datum = w?.datum || String((rec.data as { dueAt?: string }).dueAt || "").slice(0, 10);
        if (w && !w.an) aus.push(rec.id); else an.push({ id: rec.id, datum });
      }
      const termine = nurKopien ? 0 : await fristen(an, aus);
      let kopien: Ergebnis["kopien"]; const fehler = [...r.fehler];
      if (mitKopie) {
        setArbeit("Lesbare Kopien werden gespeichert …"); setFertig(0);
        const ordner = await kopieOrdnerOeffnen();
        if (!ordner) fehler.push(`Lesbare Kopien: der Ordner „${kopie.ordner || "?"}“ ist gerade nicht erreichbar – bitte neu wählen. In der Akte ist alles abgelegt.`);
        else {
          const briefe = [];
          for (const it of bestaetigte) {
            if (!nurKopien && !r.docIds[it.id]) continue; const c = karten[it.id]; const v = vorrat.get(it.id);
            if (!v) { fehler.push(`Lesbare Kopie „${kopieName(it)}“: Datei nicht lesbar.`); continue; }
            const text = v.text;
            const zeichen = [...text.matchAll(/(?:Aktenzeichen|Unser Zeichen|Ihr Zeichen|Kundennummer|Vertragsnummer|Steuernummer|Versicherungsnummer)[:\s]+([A-Za-z0-9][\w\-/.]{2,30})/gi)].map((m) => m[1]);
            const ts = terminRecords(it).map((rec) => `Termin ${deutsch(String((rec.data as { dueAt?: string }).dueAt || "").slice(0, 10))}`);
            briefe.push({ file: v.file, name: nameSaeubern(kopieName(it)), zeilen: herkunft.current[it.id]?.zeilen || [], docId: r.docIds[it.id], itemId: it.id,
              angaben: { titel: c.titel, absender: c.absender, datum: c.datum, bereich: c.bereich, stichwoerter: [...zeichen, ...ts], scan: new Date(herkunft.current[it.id]?.scan || Date.now()) } });
          }
          const k = await kopienSchreiben(ordner, briefe, setFertig);
          kopien = { ordner: ordner.name, namen: k.namen }; fehler.push(...k.fehler);
          // „Nur lesbare Kopien“: was geschrieben ist, gilt im Eingang als erledigt (nicht in der Akte)
          if (nurKopien && k.namen.length) await nurKopieErledigt?.(briefe.filter((_, i) => k.geschrieben[i]).map((b) => b.itemId));
        }
      }
      setErgebnis({ docIds: r.docIds, fehler, termine, kopien, nurKopien });
    } catch (e) { setErgebnis({ docIds: {}, fehler: [e instanceof Error ? e.message : "Ablegen nicht möglich."], termine: 0 }); }
    finally { setArbeit(""); }
  };

  const titelDerKarte = (it: CentralIntakeQueueItem) => karten[it.id]?.titel || it.analysis?.title || it.file.name;
  return <div className="modal-backdrop" role="presentation">
    <div className="modal stapel-pruefen" role="dialog" aria-modal="true" aria-labelledby="stapel-pruefen-titel" data-stapel-pruefen={SCHRITTE[schritt]}>
      <div className="modal-head">
        <span className="ui-heading-help"><h2 id="stapel-pruefen-titel">Stapel prüfen</h2><InfoPopover label="Stapel prüfen erklären" text={STAPEL_HILFE}/></span>
        <button className="icon-button" onClick={onClose} disabled={!!arbeit} aria-label="Fenster schließen" data-stapel-schliessen><X/></button>
      </div>
      <ol className="stapel-schritte" aria-label="Schritte">{SCHRITTE.map((s, i) => <li key={s} className={i === schritt ? "jetzt" : i < schritt ? "fertig" : ""} aria-current={i === schritt ? "step" : undefined}><b>{i < schritt ? <Check size={13} aria-hidden="true"/> : i + 1}</b><span>{s}</span></li>)}</ol>

      {schritt === 0 && <section className="stapel-teil" data-stapel-schritt="waehlen">
        {bereitBriefe !== null && <div className="stapel-bereit" role="status" data-stapel-bereit><strong>✓ {bereitBriefe} {bereitBriefe === 1 ? "Brief" : "Briefe"} bereit</strong>
          <button type="button" className="button primary" onClick={jetztPruefen} data-stapel-jetzt-pruefen>Jetzt prüfen</button></div>}
        <input ref={dateiRef} className="sr-only" type="file" accept="application/pdf,.pdf" multiple data-stapel-datei onChange={(e) => { const f = Array.from(e.target.files || []); e.currentTarget.value = ""; dazu(f); }}/>
        <input ref={ordnerRef} className="sr-only" type="file" multiple data-stapel-ordner {...{ webkitdirectory: "" }} onChange={(e) => { const f = Array.from(e.target.files || []); e.currentTarget.value = ""; dazu(f); }}/>
        <div className="button-row stapel-wahl-knoepfe">
          <button type="button" className="button secondary" onClick={() => dateiRef.current?.click()} data-stapel-pdf-waehlen><FileText size={16} aria-hidden="true"/>PDF wählen …</button>
          <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => stapelOrdnerNativ() ? void ordnerNativ(false) : ordnerRef.current?.click()} data-stapel-ordner-waehlen><Folder size={16} aria-hidden="true"/>Ordner wählen …</button>
          {gemerkterOrdner && <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => void ordnerNativ(true)} title="Den zuletzt gewählten Ordner noch einmal einlesen" data-stapel-ordner-wieder><Folder size={16} aria-hidden="true"/>„{gemerkterOrdner}“ wieder einlesen</button>}
          <button type="button" className="button secondary" onClick={() => void fetch(new URL("trennblatt-familienakte.pdf", document.baseURI)).then((r) => r.blob()).then((b) => dateiDrucken(new File([b], "Trennblatt Familienakte.pdf", { type: "application/pdf" })))} data-trennblatt-drucken><Printer size={16} aria-hidden="true"/>Trennblatt drucken</button>
        </div>
        {eingangPdfs.length > 0 && <><h3 className="stapel-zwischen">Aus dem Eingang</h3>
          <ul className="stapel-liste">{eingangPdfs.map((i) => { const key = `e|${i.id}`; const an = gewaehlt.some((g) => g.key === key);
            return <li key={i.id}><label className="check-row"><input type="checkbox" checked={an} onChange={() => setGewaehlt((alt) => an ? alt.filter((g) => g.key !== key) : [...alt, { key, name: i.file.name, itemId: i.id, source: i.source }])} data-stapel-eingang={i.id}/><span className="stapel-zeile-text">{i.analysis?.title || i.file.name}</span></label></li>; })}</ul></>}
        {imHg && <p className="stapel-stand" role="status" data-stapel-im-hintergrund><RefreshCw size={15} className="spin" aria-hidden="true"/> Im Hintergrund: {imHg} – die Meldung kommt, wenn alles bereit ist.</p>}
        {hinweis && <p className="stapel-unterzeile" role="status" data-stapel-hinweis>{hinweis}</p>}
        {gewaehlt.filter((g) => g.file).length > 0 && <><h3 className="stapel-zwischen">Gewählt ({gewaehlt.filter((g) => g.file).length}){gewaehlt.filter((g) => g.file).length > 8 && <button type="button" className="text-link" onClick={() => setAlleZeigen((v) => !v)}>{alleZeigen ? " weniger zeigen" : " alle zeigen"}</button>}</h3><ul className="stapel-liste">{gewaehlt.filter((g) => g.file).slice(0, alleZeigen ? undefined : 8).map((g) => <li key={g.key}><label className="check-row"><input type="checkbox" checked onChange={() => setGewaehlt((alt) => alt.filter((x) => x.key !== g.key))}/><span className="stapel-zeile-text">{g.name}</span></label></li>)}</ul></>}
        {!bereit && <p className="form-error">Zuerst einen Speicherort (Tresor) verbinden.</p>}
        <div className="modal-actions">{gewaehlt.length > 0 && <SpaeterKnopf/>}<button type="button" className="button secondary" disabled={!gewaehlt.length || !bereit || !!arbeit || !!imHg} onClick={() => void imHintergrund()} title="Lesen, Texterkennung und Trennvorschläge laufen weiter, auch wenn dieses Fenster zu ist. Danach kommt eine Meldung." data-stapel-hintergrund>Im Hintergrund vorbereiten</button><button type="button" className="button primary" disabled={!gewaehlt.length || !bereit} onClick={() => { setPlaene([]); setK(0); setSchritt(1); }} data-stapel-weiter>Weiter ({gewaehlt.length}) <ChevronRight size={16} aria-hidden="true"/></button></div>
      </section>}

      {schritt === 1 && <section className="stapel-teil" data-stapel-schritt="trennen">
        <p className="stapel-unterzeile"><span className="stapel-name" title={aktuell?.name}>{gewaehlt.length > 1 ? `Stapel ${k + 1} von ${gewaehlt.length}: ` : ""}{aktuell?.name}</span></p>
        {!analyse && !fehler && <p className="stapel-stand" role="status" data-stapel-stand><RefreshCw size={15} className="spin" aria-hidden="true"/> {stand} <button type="button" className="text-link" onClick={() => aktuelleDatei && stapelAbbrechen(aktuelleDatei)} data-stapel-abbrechen>Abbrechen</button></p>}
        {fehler && <p className="form-error">{fehler}</p>}
        {analyse && <p className={`stapel-art ${sicher ? "sicher" : "vorschlag"}`} data-stapel-art={sicher ? "sicher" : "vorschlag"} data-stapel-briefe={teile.length}>{n} Seiten · {teile.length} {teile.length === 1 ? "Brief" : "Briefe"} · {sicher ? "Trennblatt erkannt" : teile.length > 1 ? "Vorschlag – bitte prüfen" : "kein Briefanfang erkannt"}</p>}
        {analyse && <PdfLeser seiten={leserSeiten} zeichne={zeichne} onWort={onWort} onAlleRichtig={onAlleRichtig} drehung={drehung} onDrehen={(i, g) => setDrehung((alt) => ({ ...alt, [i]: g }))} onSeite={beiSeite} steuerung={leser}
          sprungmarken={teile.map((t, j) => ({ text: `Brief ${j + 1}${briefKopf(j) ? ` · ${briefKopf(j)}` : ""}`, seite: t[0] }))}
          kopfZusatz={<span className="stapel-leser-kopf" data-stapel-leser-kopf><b>Brief {Math.min(briefJetzt + 1, teile.length)} von {teile.length}</b>
            {unsichere.length > 0 && <> · <span data-stapel-unsicher-zahl={unsichere.length}>{unsichere.length} unsicher</span> <button type="button" className="text-link" onClick={naechsteUnsichere} data-stapel-naechste-unsicher>nächste unsichere</button></>}
            {weg.size > 0 && <> · <span data-stapel-weg-zahl={weg.size}>{weg.size} {weg.size === 1 ? "Seite" : "Seiten"} weggelassen</span></>}
            {alleRichtigVorher && alleRichtigVorher.key === aktuell?.key && <> · <button type="button" className="text-link" onClick={alleRichtigZurueck} data-stapel-alle-richtig-zurueck><Undo2 size={13} aria-hidden="true"/>Alle als richtig zurücknehmen</button></>}</span>}
          seitenKlasse={(i) => `${weg.has(i) ? "weg" : ""}${teilVon.get(i) !== undefined ? ` teil-${teilVon.get(i)! % 2}` : ""}`}
          vorSeite={(i) => {
            const art = schnitte.get(i); const t = teilVon.get(i); const anfang = t !== undefined && teile[t][0] === i;
            const kopf = anfang ? <span className="stapel-briefkopf"><b data-stapel-brief={t! + 1}>Brief {t! + 1}</b>{briefKopf(t!) ? ` · ${briefKopf(t!)}` : ""}</span> : null;
            if (i === 0) return kopf ? <div className="stapel-spalt erster">{kopf}</div> : null;
            return <div className={`stapel-spalt${art ? ` an ${art}` : ""}`}>
              <button type="button" className="stapel-schnitt" aria-pressed={!!art} disabled={weg.has(i) && !art} onClick={() => umschalten(i)} data-schnitt={i} data-schnitt-art={art || "aus"}
                aria-label={art ? `Schnitt vor Seite ${i + 1} entfernen` : `Vor Seite ${i + 1} trennen`} title={art ? "Tippen: Schnitt entfernen" : "Tippen: hier trennen"}>
                <Scissors size={14} aria-hidden="true"/>{art ? (kopf || <span className="stapel-briefkopf">Schnitt</span>) : <span className="stapel-spalt-text">hier trennen</span>}</button>
              {art === "vorschlag" && <InfoPopover label="Warum hier getrennt?" text={`Vorgeschlagen, weil: ${(analyse.vorschlag.gruende.get(i) || ["Briefanfang erkannt"]).join(", ")}. Tippen auf die Linie entfernt den Schnitt.`}/>}
              {art === "sicher" && <span className="stapel-spalt-art">Trennblatt</span>}
              {!art && kopf}
            </div>;
          }}
          seitenZusatz={(i) => <span className="stapel-seite-knoepfe" data-stapel-seite={i}>
            {weg.has(i) ? <><span className="stapel-weg" data-stapel-weg>{wegWahl.get(i) === "von dir" ? "weggelassen" : `weggelassen · ${wegWahl.get(i)}`}</span>
              <button type="button" className="button secondary klein" onClick={() => weglassen(i)} data-seite-zurueck={i}><Undo2 size={14} aria-hidden="true"/>Rückgängig</button></>
              : <>{analyse.beilage?.includes(i) && <span className="stapel-beilage" data-stapel-beilage>Beilage/Werbung?</span>}
                <button type="button" className="icon-button" onClick={() => weglassen(i)} aria-label={`Seite ${i + 1} weglassen`} title="Seite weglassen" data-seite-weglassen={i}><Trash2 size={16}/></button></>}
          </span>}/>}
        {arbeit && <p className="stapel-stand" role="status" data-stapel-arbeit><RefreshCw size={15} className="spin" aria-hidden="true"/> {arbeit}{masse && <> <button type="button" className="text-link" onClick={() => laufend.current && stapelAbbrechen(laufend.current)} data-stapel-abbrechen>Abbrechen</button></>}</p>}
        <div className="modal-actions stapel-knoepfe">
          <button type="button" className="button secondary" disabled={!!arbeit} onClick={() => k > 0 ? setK(k - 1) : setSchritt(0)}><ChevronLeft size={16} aria-hidden="true"/>Zurück</button>
          <SpaeterKnopf/>
          {gewaehlt.length - k > 1 && <button type="button" className="button secondary" disabled={!analyse || !!arbeit} onClick={() => void restUebernehmen()} data-stapel-rest>Alle übrigen übernehmen ({gewaehlt.length - k - 1})</button>}
          <button type="button" className="button primary" disabled={!analyse || !!arbeit} onClick={() => void weiterTrennen()} data-stapel-weiter>{k + 1 < gewaehlt.length ? "Trennung stimmt – nächster Stapel" : "Trennung stimmt – weiter zum Einordnen"} <ChevronRight size={16} aria-hidden="true"/></button>
        </div>
      </section>}

      {schritt === 2 && <section className="stapel-teil" data-stapel-schritt="einordnen">
        <div className="stapel-einordnen-kopf"><span data-stapel-zahl>{items.length} {items.length === 1 ? "Brief" : "Briefe"} · {items.filter((it) => karten[it.id]?.stimmt).length} bestätigt</span>
          <label className="check-row stapel-unsicher"><input type="checkbox" checked={nurUnsicher} onChange={(e) => setNurUnsicher(e.target.checked)} data-stapel-nur-unsicher/><span>nur unsichere ({items.filter(unsicher).length})</span></label>
          {profil && items.some((it) => karten[it.id] && !karten[it.id].stimmt) && <button type="button" className="button secondary klein" disabled={!!arbeit} onClick={() => void kiOeffnen()} title="Pseudonymisiert an die KI: Bereich, Absender und bei nichtssagendem Titel „Absender – Art – Datum“ als Vorschlag" data-stapel-ki-einordnen>✦ Mit KI einordnen</button>}
          {/* Klaus 10.12.2026: nach „Alle bestätigen“ ließ sich nichts zurücknehmen – „Stimmt“ ist ein Umschalter, oben beide Wege, nur wenn sinnvoll */}
          {(() => { const offen = items.filter((it) => !karten[it.id]?.stimmt && bereit3(it)).length, fest = items.filter((it) => karten[it.id]?.stimmt).length;
            return <>{offen > 0 && <button type="button" className="text-link" onClick={() => setKarten((alt) => Object.fromEntries(Object.entries(alt).map(([id, c]) => { const it = items.find((x) => x.id === id); return [id, it && bereit3(it) ? { ...c, stimmt: true } : c]; })))} data-stapel-alle-stimmen>Alle bestätigen ({offen})</button>}
              {fest > 0 && <button type="button" className="text-link" onClick={() => setKarten((alt) => Object.fromEntries(Object.entries(alt).map(([id, c]) => [id, { ...c, stimmt: false }])))} data-stapel-alle-zuruecknehmen>Alle zurücknehmen ({fest})</button>}</>; })()}</div>
        <div className="stapel-karten">{items.map((it, nr) => {
          if (nurUnsicher && !unsicher(it)) return null;
          const c = karten[it.id]; const recs = terminRecords(it);
          return <article key={it.id} className={`stapel-karte${c?.stimmt ? " stimmt" : ""}`} data-stapel-karte={nr + 1}>
            <header>{(() => { const h = herkunft.current[it.id]; const bild = h?.analyse && h.seiten?.length ? h.analyse.seiten[h.seiten[0]]?.bild : h?.bild;
              return bild ? <button type="button" className="stapel-mini" onClick={() => setAnsicht(it.id)} aria-label={`Brief ${nr + 1} ansehen`} data-stapel-mini={nr + 1}><img src={bild} alt=""/></button> : null; })()}
              <b>Brief {nr + 1}</b>{c?.vonKi && <small className="badge" data-stapel-von-ki>von KI</small>}{!c && <small className="stapel-stand"><RefreshCw size={13} className="spin" aria-hidden="true"/> wird gelesen …</small>}
              {herkunft.current[it.id]?.seiten?.length && herkunft.current[it.id]?.analyse ? <button type="button" className="text-link stapel-ansehen" onClick={() => setAnsicht(it.id)} data-stapel-ansehen={nr + 1}><Eye size={14} aria-hidden="true"/>Ansehen</button> : null}</header>
            {c && <div className="stapel-felder">
              <label><span>Titel</span><input value={c.titel} onChange={(e) => karteSetzen(it.id, { titel: e.target.value, stimmt: false })} data-feld="titel"/></label>
              <label><span>Bereich</span><select value={c.bereich} onChange={(e) => karteSetzen(it.id, { bereich: e.target.value, stimmt: false })} data-feld="bereich">{[...new Set([c.bereich, ...FAMILY_CATEGORIES])].map((b) => <option key={b} value={b}>{b}</option>)}</select></label>
              <label><span>Datum</span><DatumFeld value={c.datum || ""} onChange={(e) => karteSetzen(it.id, { datum: e.target.value || null, stimmt: false })} data-feld="datum"/></label>
              <label><span>Absender</span><input value={c.absender} onChange={(e) => karteSetzen(it.id, { absender: e.target.value, stimmt: false })} data-feld="absender"/></label>
              {kopie.an && <label><span>Kopie</span><input value={kopieName(it)} onChange={(e) => karteSetzen(it.id, { dateiname: e.target.value })} onBlur={(e) => karteSetzen(it.id, { dateiname: nameSaeubern(e.target.value) })} title="Name der lesbaren Kopie" data-feld="dateiname"/></label>}
            </div>}
            <div className="stapel-termine" data-stapel-termine={it.fristLesung ? recs.length : "liest"}>
              {!it.fristLesung ? <small className="stapel-stand"><RefreshCw size={13} className="spin" aria-hidden="true"/> Termine werden gelesen …</small>
                : !recs.length ? <small>Kein Termin erkannt.</small>
                : recs.map((r) => { const p = fristPruefungVon(r.data); const w = c?.termine[r.id]; const datum = w?.datum || String((r.data as { dueAt?: string }).dueAt || "").slice(0, 10); const fest = p?.stand !== "erkannt";
                  return <div key={r.id} className="stapel-termin" data-stapel-termin={datum}>
                    <label className="check-row"><input type="checkbox" checked={fest || w?.an !== false} disabled={fest || !c} onChange={(e) => c && karteSetzen(it.id, { termine: { ...c.termine, [r.id]: { an: e.target.checked, datum } } })}/><span>{fest ? `${deutsch(datum)} – schon eingetragen` : String((r.data as { title?: string }).title || "Frist")}</span></label>
                    {!fest && <DatumFeld value={datum} disabled={!c} onChange={(e) => c && karteSetzen(it.id, { termine: { ...c.termine, [r.id]: { an: w?.an !== false, datum: e.target.value } } })} aria-label="Tag des Termins"/>}
                    {p?.zitat && <q className="stapel-zitat">{p.zitat.replace(/^„|“$/g, "")}</q>}
                  </div>; })}
            </div>
            <footer><button type="button" className="text-link stapel-teilen" disabled={!c} onClick={() => void teilen(it)} title="Diesen Brief weitergeben (Mail, Messenger, Dateien)" data-stapel-teilen={nr + 1}><Share2 size={14} aria-hidden="true"/>Teilen</button><button type="button" className={`button ${c?.stimmt ? "primary" : "secondary"} klein`} disabled={!c || (!c.stimmt && !bereit3(it))} aria-pressed={!!c?.stimmt} title={c?.stimmt ? "Bestätigt – tippen nimmt es zurück" : "Tippen bestätigt diesen Brief"} onClick={() => karteSetzen(it.id, { stimmt: !c!.stimmt })} data-brief-stimmt={nr + 1}>{c?.stimmt ? <><Check size={14} aria-hidden="true"/>Stimmt</> : "Stimmt"}</button></footer>
          </article>; })}</div>
        {/* Block D (Klaus 10.12.2026): wohin – in die Akte (ab Werk) oder nur lesbare Kopien in einen Ordner wie „Scans“ */}
        <div className="stapel-ablage" role="radiogroup" aria-label="Wohin ablegen" data-stapel-ablage={ablage}>
          <label className="check-row"><input type="radio" name="stapel-ablage" checked={ablage === "akte"} onChange={() => setAblage("akte")} data-stapel-ablage-akte/><span>In die Akte</span></label>
          <label className="check-row"><input type="radio" name="stapel-ablage" checked={ablage === "kopien"} onChange={() => { setAblage("kopien"); if (!kopie.an) setKopie({ ...kopie, an: true, hinweisGesehen: true }); }} data-stapel-ablage-kopien/><span>Nur lesbare Kopien in einen Ordner (z. B. „Scans“)</span></label>
          <InfoPopover label="Wohin ablegen" text={`„In die Akte“: verschlüsselt in der Familienakte, mit Terminen. „Nur lesbare Kopien“: je Brief eine normale, durchsuchbare PDF im gewählten Ordner – nicht in der Akte, keine Termine; die Briefe gelten im Eingang als erledigt. ${KOPIE_HINWEIS}`}/>
        </div>
        <div className="stapel-kopie" data-stapel-kopie-zeile>
          {ablage === "akte" && <label className="check-row"><input type="checkbox" checked={kopie.an} onChange={(e) => setKopie({ ...kopie, an: e.target.checked, hinweisGesehen: true })} data-stapel-kopie/><span>Zusätzlich als lesbare Kopie speichern</span></label>}
          <InfoPopover label="Lesbare Kopie" text={`Je Brief zusätzlich eine normale PDF (durchsuchbar, Name aus der Einordnung, z. B. 2026-11-12_DRK_Gutachten.pdf) in einem Ordner deiner Wahl – zum Wiederfinden auch ohne App. ${KOPIE_HINWEIS}`}/>
          {(kopie.an || ablage === "kopien") && <>{kopie.ordner ? <span className="stapel-kopie-ordner" title={kopie.ordner} data-stapel-kopie-ordnername>„{kopie.ordner}“</span> : <span className="stapel-kopie-ordner">kein Ordner gewählt</span>}
            <button type="button" className="text-link" onClick={() => { setKopieFehler(""); void kopieOrdnerWaehlen().then((w) => setKopie({ ...w, an: true })).catch((e) => { if ((e as DOMException)?.name !== "AbortError") setKopieFehler(e instanceof Error ? e.message : "Ordner nicht gewählt."); }); }} data-stapel-kopie-ordner>{kopie.ordner ? "anderen Ordner …" : "Ordner wählen …"}</button>
            <label className="check-row"><input type="checkbox" checked={kopie.uhrzeit} onChange={(e) => setKopie({ ...kopie, uhrzeit: e.target.checked })} data-stapel-kopie-uhrzeit/><span>Uhrzeit anhängen</span></label></>}
          {kopieFehler && <p className="form-error">{kopieFehler}</p>}
        </div>
        {hinweis && <p className="stapel-unterzeile" role="status" data-stapel-hinweis>{hinweis}</p>}
        <div className="modal-actions stapel-knoepfe">
          <SpaeterKnopf/>
          <button type="button" className="button primary" disabled={!bestaetigte.length || ((kopie.an || ablage === "kopien") && !kopie.ordner)} onClick={() => void ablegenLos()} data-stapel-ablegen>{ablage === "kopien" ? "Kopien speichern" : "Ablegen"} ({bestaetigte.length}) <ChevronRight size={16} aria-hidden="true"/></button>
        </div>
      </section>}

      {schritt === 3 && <section className="stapel-teil" data-stapel-schritt="ablegen">
        {arbeit && <p className="stapel-stand" role="status"><RefreshCw size={15} className="spin" aria-hidden="true"/> {arbeit} {fertig} von {bestaetigte.length}</p>}
        {ergebnis && <>
          <p className="stapel-ergebnis" data-stapel-ergebnis>{ergebnis.nurKopien ? `${ergebnis.kopien?.namen.length || 0} lesbare ${(ergebnis.kopien?.namen.length || 0) === 1 ? "Kopie" : "Kopien"} gespeichert – nicht in die Akte.` : <>{Object.keys(ergebnis.docIds).length} {Object.keys(ergebnis.docIds).length === 1 ? "Brief" : "Briefe"} abgelegt, {ergebnis.termine} {ergebnis.termine === 1 ? "Termin" : "Termine"} eingetragen.</>}</p>
          <ul className="stapel-liste">{items.filter((it) => ergebnis.docIds[it.id]).map((it) => <li key={it.id}><button type="button" className="text-link" onClick={() => onDokument(ergebnis.docIds[it.id])} data-stapel-zum-dokument>{titelDerKarte(it)} › </button></li>)}</ul>
          {ergebnis.kopien && <p className="stapel-unterzeile" data-stapel-kopien={ergebnis.kopien.namen.length}>{ergebnis.kopien.namen.length} lesbare {ergebnis.kopien.namen.length === 1 ? "Kopie" : "Kopien"} in „{ergebnis.kopien.ordner}“{ergebnis.kopien.namen.length ? `: ${ergebnis.kopien.namen.slice(0, 3).join(", ")}${ergebnis.kopien.namen.length > 3 ? " …" : ""}` : ""}</p>}
          {ergebnis.termine > 0 && <button type="button" className="text-link" onClick={onFristen} data-stapel-zu-fristen>Zu den Terminen ›</button>}
          {ergebnis.fehler.map((f) => <p className="form-error" key={f}>{f}</p>)}
          {items.length > (ergebnis.nurKopien ? ergebnis.kopien?.namen.length || 0 : Object.keys(ergebnis.docIds).length) && <p className="stapel-unterzeile">Nicht bestätigte Briefe warten im Eingang.</p>}
          <div className="modal-actions"><button type="button" className="button primary" onClick={onClose} data-stapel-fertig>Fertig</button></div>
        </>}
      </section>}
    </div>
    {kiStuecke && profil && <Suspense fallback={null}><KiSortierenEingang stuecke={kiStuecke} profil={profil} onVorschlaege={() => undefined} onEinordnen={kiEinordnen} onClose={() => setKiStuecke(null)}/></Suspense>}
    {ansicht && (() => { const h = herkunft.current[ansicht]; if (!h?.analyse || !h.file || !h.seiten?.length) return null;
      const nr = items.findIndex((x) => x.id === ansicht) + 1, file = h.file, seiten = h.seiten, dreh = h.drehung || {};
      const alle = leserSeitenVon(h.analyse);
      return <div className="modal-backdrop stapel-ansicht-hinten" role="presentation">
        <div className="modal stapel-ansicht" role="dialog" aria-modal="true" aria-label={`Brief ${nr} ansehen`} data-stapel-ansicht={nr}>
          <div className="modal-head"><h2>Brief {nr}{karten[ansicht]?.titel ? ` · ${karten[ansicht].titel}` : ""}</h2>
            <button className="icon-button" onClick={() => setAnsicht(null)} aria-label="Ansicht schließen" data-stapel-ansicht-zu><X/></button></div>
          <PdfLeser seiten={seiten.map((x) => alle[x])} zeichne={(i, c, breite, grad) => stapelSeiteZeichnen(file, seiten[i], c, breite, ((dreh[seiten[i]] || 0) + grad) % 360)}/>
        </div>
      </div>; })()}
  </div>;
}
