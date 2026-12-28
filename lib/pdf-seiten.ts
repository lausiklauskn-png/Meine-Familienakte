// Seiten einer PDF umordnen (2.28.146), ohne sie neu zu erzeugen: dieselben Seiten hängen danach in anderer Reihenfolge am Seitenbaum. Schrift, Textschicht, Notizen,
// Links und Formularfelder bleiben an ihrer Seite. pdf-lib kommt von außen (app/stapel.ts `pdfLibLaden`), hier kein DOM und kein Speicher.
// Unterschriebene und geschützte PDF werden nie geändert: das Umschreiben machte die Unterschrift ungültig bzw. geht nicht.
import { geordnet } from "./seitenfolge.ts";

type Ref = { toString(): string };
type Dict = { get(k: unknown): unknown; has(k: unknown): boolean; lookup(k: unknown): unknown };
type Blatt = { set(k: unknown, v: unknown): void; get(k: unknown): unknown; getInheritableAttribute(k: unknown): unknown; Contents(): unknown };
export type PdfSeite = { ref: Ref; node: Blatt };
export type PdfDoku = { getPages(): PdfSeite[]; getPageCount(): number; removePage(i: number): void; insertPage(i: number, s: PdfSeite): unknown; save(o?: unknown): Promise<Uint8Array>; context: { enumerateIndirectObjects(): Array<[Ref, unknown]>; lookup(x: unknown): unknown } };
export type PdfLibSeiten = { PDFDocument: { load(b: Uint8Array, o?: unknown): Promise<PdfDoku> }; PDFName: { of(n: string): unknown } };
export type SeitenGrund = "unterschrieben" | "geschuetzt" | "unlesbar" | "eine-seite";
export const SEITEN_GRUND: Record<SeitenGrund, string> = {
  unterschrieben: "Diese PDF ist unterschrieben. Eine andere Reihenfolge würde die Unterschrift ungültig machen, darum bleibt sie, wie sie ist.",
  geschuetzt: "Diese PDF ist mit einem Passwort geschützt und lässt sich nicht ändern.",
  unlesbar: "Diese PDF lässt sich nicht lesen und bleibt, wie sie ist.",
  "eine-seite": "Dieses Dokument hat nur eine Seite.",
};
/** Fehler mit Grund: es wurde nichts geändert. */
export class SeitenFehler extends Error { grund: SeitenGrund; constructor(grund: SeitenGrund) { super(SEITEN_GRUND[grund]); this.name = "SeitenFehler"; this.grund = grund; } }

const roh = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return s; };
/** Unterschrift: der Bytebereich steht immer lesbar in der Datei; sonst ein Unterschriftsfeld mit Wert. Ein leeres Feld zum Unterschreiben zählt nicht. */
function unterschrieben(bytes: Uint8Array, doc: PdfDoku, L: PdfLibSeiten): boolean {
  if (/\/ByteRange\s*\[/.test(roh(bytes))) return true;
  const n = (x: string) => L.PDFName.of(x);
  return doc.context.enumerateIndirectObjects().some(([, o]) => { const d = o as Dict; return typeof d?.has === "function" && typeof d.get === "function" && String(d.get(n("FT")) ?? "") === "/Sig" && d.has(n("V")); });
}
/** Öffnet die PDF und prüft, ob sie geordnet werden darf. Wirft `SeitenFehler` mit dem Grund. */
export async function pdfZumOrdnen(bytes: Uint8Array, L: PdfLibSeiten): Promise<PdfDoku> {
  let doc: PdfDoku;
  try { doc = await L.PDFDocument.load(bytes, { updateMetadata: false }); }
  catch (e) { throw new SeitenFehler(/encrypt/i.test(String((e as Error)?.message || e)) || /\/Encrypt\s+\d+\s+\d+\s+R/.test(roh(bytes)) ? "geschuetzt" : "unlesbar"); }
  if (unterschrieben(bytes, doc, L)) throw new SeitenFehler("unterschrieben");
  if (doc.getPageCount() < 2) throw new SeitenFehler("eine-seite");
  return doc;
}
const ERBT = ["Resources", "MediaBox", "CropBox", "Rotate"];
/** Fingerabdruck je Seite (Inhalt und Maße) – damit steht fest, dass jede Seite an ihrem neuen Platz liegt und keine fehlt. */
export function seitenAbdruecke(doc: PdfDoku, L: PdfLibSeiten): string[] {
  const n = (x: string) => L.PDFName.of(x);
  const strom = (x: unknown): string => {
    const o = doc.context.lookup(x) as { asArray?: () => unknown[]; getContents?: () => Uint8Array } | undefined;
    if (typeof o?.asArray === "function") return o.asArray().map(strom).join("+");
    if (typeof o?.getContents !== "function") return "-"; const b = o.getContents(); let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 0x01000193) >>> 0; return `${b.length}:${h.toString(16)}`;
  };
  return doc.getPages().map((s) => { const anm = doc.context.lookup(s.node.get(n("Annots"))) as { size?: () => number } | undefined; return [strom(s.node.get(n("Contents"))), ...ERBT.slice(1).map((k) => String(doc.context.lookup(s.node.getInheritableAttribute(n(k))) ?? "")), typeof anm?.size === "function" ? anm.size() : 0].join("|"); });
}
/** Neue Bytes mit der Reihenfolge `ordnung` (Nummern der heutigen Seiten ab 0). Zurückgelesen und Seite für Seite verglichen, bevor sie jemand bekommt. */
export async function pdfSeitenOrdnen(bytes: Uint8Array, ordnung: readonly number[], L: PdfLibSeiten): Promise<Uint8Array> {
  const doc = await pdfZumOrdnen(bytes, L), seiten = doc.getPages().slice(), soll = geordnet(seitenAbdruecke(doc, L), ordnung), n = (x: string) => L.PDFName.of(x);
  // Was eine Seite vom Seitenbaum erbt (Maße, Drehung, Schriften), steht danach an ihr selbst – sonst verlöre sie es beim Umhängen
  for (const s of seiten) for (const k of ERBT) { const v = s.node.getInheritableAttribute(n(k)); if (v !== undefined && s.node.get(n(k)) === undefined) s.node.set(n(k), v); }
  const neu = geordnet(seiten, ordnung);
  for (let i = seiten.length - 1; i >= 0; i--) doc.removePage(i);
  neu.forEach((s, i) => doc.insertPage(i, s));
  const aus = await doc.save(), gelesen = await L.PDFDocument.load(aus, { updateMetadata: false }), ist = seitenAbdruecke(gelesen, L);
  if (ist.length !== soll.length || ist.some((x, i) => x !== soll[i])) throw new Error("Die geordnete PDF stimmt nicht mit dem Original überein. Es wurde nichts geändert.");
  return aus;
}
