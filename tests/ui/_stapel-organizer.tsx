// Probe-Seite für das Stapel-Werkzeug im Modus „organizer“ – mit einem FREMDEN Anschluss (Probeprogramm, eigener Speicher), ohne
// irgendetwas aus der Akte außer dem Paket stapel-werkzeug/. Gebaut von tests/ui/stapel-werkzeug.test.mjs (esbuild) nach dist/apps/stapel-probe/.
// ?ohneNamen=1 → Anschluss ohne Namen (Gegenprobe: das Werkzeug muss „Anschluss unvollständig“ zeigen).
import { createRoot } from "react-dom/client";
import { StapelWerkzeug } from "../../stapel-werkzeug/stapel-pruefen";
import { stapelDienste } from "../../stapel-werkzeug/dienste";
import type { StapelAnschluss, StapelTeil, StapelQuelle } from "../../stapel-werkzeug/anschluss";
import type { PdfJs, PdfLib } from "../../stapel-werkzeug/kern/index.ts";
import { standLesen } from "../../stapel-werkzeug/kern/stand.ts";
import { organizerHintergrund, type VorgangZeile } from "../../stapel-werkzeug/hintergrund";

const skript = (src: string) => new Promise<void>((ok, nein) => { const s = document.createElement("script"); s.src = src; s.onload = () => ok(); s.onerror = nein; document.head.appendChild(s); });
const w = window as unknown as { pdfjsLib?: PdfJs & { GlobalWorkerOptions: { workerSrc: string } }; PDFLib?: PdfLib; __uebergeben: Array<{ quelle: string; aufgeteilt: boolean; hersteller: string; teile: Array<{ name: string; groesse: number; text: number; seiten: number[] }> }>; __gemerkt: unknown[] };
w.__uebergeben = []; w.__gemerkt = [];
let pdfjs: Promise<PdfJs> | null = null;
const dienste = stapelDienste({
  speicherName: "ProbeStapelLesen1", programm: "Probeprogramm",
  pdfjs: () => (pdfjs ||= skript("../../vendor/pdfjs/pdf.min.js").then(() => { w.pdfjsLib!.GlobalWorkerOptions.workerSrc = new URL("../../vendor/pdfjs/pdf.worker.min.js", document.baseURI).href; return w.pdfjsLib!; })),
  pdfLib: async () => { if (!w.PDFLib) await skript("../../wfpdf/pdf-lib.min.js"); return w.PDFLib!; },
  ocr: async () => [], // Probe-PDFs tragen eine Textebene
});
const ohneNamen = new URLSearchParams(location.search).has("ohneNamen");
const a: StapelAnschluss = {
  modus: "organizer",
  texte: ohneNamen ? { programm: "", titel: "Stapel", hilfe: "", trennblatt: { pfad: "", dateiname: "" }, ohneSpeicher: "", vorhanden: "", spaeter: "", ablageZiel: "", ablageInfo: "", nichtBestaetigt: "" }
    : { programm: "Probeprogramm", titel: "Stapel trennen", hilfe: "Probe", trennblatt: { pfad: "../../trennblatt-familienakte.pdf", dateiname: "Trennblatt.pdf" }, ohneSpeicher: "Kein Speicher", vorhanden: "Schon da", spaeter: "Merken", ablageZiel: "-", ablageInfo: "-", nichtBestaetigt: "-" },
  speicher: { stelle: ohneNamen ? "" : "probe-stapel-stelle" },
  ui: { Info: ({ label }) => <span title={label}>ⓘ</span>, Datum: (p) => <input type="date" value={p.value} disabled={p.disabled} onChange={(e) => p.onChange(e)}/> },
  dienste,
  pdfLib: async () => { if (!w.PDFLib) await skript("../../wfpdf/pdf-lib.min.js"); return w.PDFLib; },
  drucken: () => undefined,
  stand: { merken: async (s) => { w.__gemerkt.push(s); return true; }, vergessen: async () => undefined },
  dateiVon: async () => { throw new Error("keine vorhandenen Dateien"); },
  textVon: async () => "",
  uebergeben: async (q: StapelQuelle, teile: StapelTeil[], aufgeteilt: boolean) => {
    const lib = w.PDFLib as unknown as { PDFDocument: { load: (b: ArrayBuffer, o: unknown) => Promise<{ getProducer: () => string | undefined }> } } | undefined;
    const hersteller = aufgeteilt && lib ? (await lib.PDFDocument.load(await teile[0].datei.arrayBuffer(), { updateMetadata: false })).getProducer() || "" : "";
    w.__uebergeben.push({ quelle: q.name, aufgeteilt, hersteller, teile: teile.map((t) => ({ name: t.datei.name, groesse: t.datei.size, text: t.text.length, seiten: t.seiten })) });
    return teile.map((t, i) => `${q.key}#${i}#${t.datei.name}`);
  },
};
// ?ki=1 → „Text mit KI prüfen“ im Schritt Trennen (Paket 119): einfache umkehrbare Probe-Maske, kein Schlüssel → Kopierweg; Lernpaare im Speicher der Probe
if (new URLSearchParams(location.search).has("ki")) {
  const NAMEN = ["Erika Probe", "Max Probe"];
  a.ki = {
    tor: () => ({
      verdecken: (text, map) => { const m = { ...map }; let t = text; for (const n of NAMEN) if (t.includes(n)) { let k = Object.keys(m).find((x) => m[x] === n); if (!k) { k = `⟦NAME-${Object.keys(m).length + 1}⟧`; m[k] = n; } t = t.split(n).join(k); } return { text: t, map: m, leck: null }; },
      zurueck: (text, map) => { let t = text; for (const [k, v] of Object.entries(map)) t = t.split(k).join(v); return { text: t, offen: [] }; },
    }),
    direkt: async () => ({ grund: "Kein Schlüssel in der Probe." }),
    lernpaare: { lesen: () => JSON.parse(localStorage.getItem("probe-stapel-lernpaare") || "[]"), schreiben: (l) => localStorage.setItem("probe-stapel-lernpaare", JSON.stringify(l)) },
  };
}
// ?hg=1 → „Im Hintergrund vorbereiten“ im Modus organizer (Paket 119 Punkt 9): Teile gehen über `uebergeben` in die Liste, Zeilen nach __vorgaenge
(w as unknown as { __vorgaenge: VorgangZeile[] }).__vorgaenge = [];
if (new URLSearchParams(location.search).has("hg")) a.hintergrund = organizerHintergrund({ dienste, uebergeben: a.uebergeben, name: "Stapel prüfen", link: { text: "Im Organizer ansehen", ziel: "organizer" },
  vorgang: (m) => (w as unknown as { __vorgaenge: VorgangZeile[] }).__vorgaenge.push(m), kleingedruckt: "probe-stapel-kleingedruckt" });
const root = createRoot(document.getElementById("probe")!);
// `fortsetzen` = gemerkter Stand (über die Fassungs-Weiche wie in einer App)
const zeigen = (fortsetzen?: unknown) => root.render(<StapelWerkzeug key={Date.now()} a={a} bereit fortsetzen={fortsetzen ? standLesen<File>(fortsetzen) : null} onClose={() => { document.body.dataset.zu = "1"; }}/>);
(window as unknown as { __neu: (f?: unknown) => void }).__neu = zeigen;
zeigen();
