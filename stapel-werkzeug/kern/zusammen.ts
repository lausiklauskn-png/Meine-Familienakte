/**
 * Zusammenführen-Container des Stapel-Werkzeugs: Seiten aus den gewählten Stapeln (einzeln oder ganze PDFs) sammeln, ordnen, entfernen
 * und als EIN PDF zusammenführen. Rein (ohne DOM); pdf-lib wird hineingegeben. Die Oberfläche (zusammen-container.tsx) hält nur die
 * Liste `ZfEintrag[]`, der gemerkte Stand trägt sie mit (kern/stand.ts, Fassung 3).
 */
import { nurEigeneSeiten } from "./eigene-seiten.ts";
import type { PdfLib } from "./index.ts";

/** Eine Seite im Container: aus welchem Stapel (`qKey`), welche Seite (0-basiert), Name des Stapels, Drehung wie angezeigt. */
export type ZfEintrag = { id: string; qKey: string; seite: number; name: string; drehung?: number };

const schluessel = (e: Pick<ZfEintrag, "qKey" | "seite">) => `${e.qKey}#${e.seite}`;
let zaehler = 0;
const neueId = () => `zf-${Date.now().toString(36)}-${(zaehler++).toString(36)}`;

/** Seiten dazulegen (vor `vorId`, sonst ans Ende). Eine Seite liegt höchstens einmal im Container. */
export function zfDazu(liste: ZfEintrag[], neu: Array<Omit<ZfEintrag, "id">>, vorId: string | null = null): ZfEintrag[] {
  const da = new Set(liste.map(schluessel));
  const dazu = neu.filter((e) => { const k = schluessel(e); if (da.has(k)) return false; da.add(k); return true; }).map((e) => ({ ...e, id: neueId() }));
  if (!dazu.length) return liste;
  const i = vorId ? liste.findIndex((e) => e.id === vorId) : -1;
  return i < 0 ? [...liste, ...dazu] : [...liste.slice(0, i), ...dazu, ...liste.slice(i)];
}

/** Eintrag `id` vor `vorId` setzen (null = ans Ende). */
export function zfVerschieben(liste: ZfEintrag[], id: string, vorId: string | null): ZfEintrag[] {
  const e = liste.find((x) => x.id === id); if (!e || id === vorId) return liste;
  const ohne = liste.filter((x) => x.id !== id);
  const i = vorId ? ohne.findIndex((x) => x.id === vorId) : -1;
  return i < 0 ? [...ohne, e] : [...ohne.slice(0, i), e, ...ohne.slice(i)];
}

export const zfEntfernen = (liste: ZfEintrag[], id: string): ZfEintrag[] => liste.filter((x) => x.id !== id);

/** Welche Stapel ganz im Container liegen (verlassen nach dem Zusammenführen die Liste) und welche Seiten aus den übrigen entnommen sind
 *  (fallen dort weg, damit nichts doppelt abgelegt wird). `seitenzahl[qKey]` = Seiten des Stapels. */
export function zfQuellen(liste: ZfEintrag[], seitenzahl: Record<string, number>): { ganz: string[]; entnommen: Record<string, number[]> } {
  const je: Record<string, Set<number>> = {};
  for (const e of liste) (je[e.qKey] ||= new Set()).add(e.seite);
  const ganz: string[] = [], entnommen: Record<string, number[]> = {};
  for (const [q, s] of Object.entries(je)) {
    const n = seitenzahl[q] || 0;
    if (n > 0 && s.size >= n && [...Array(n).keys()].every((i) => s.has(i))) ganz.push(q);
    else entnommen[q] = [...s].sort((a, b) => a - b);
  }
  return { ganz, entnommen };
}

/** Ein PDF aus den Seiten des Containers, genau in dieser Reihenfolge (Originale unverändert). `quellen[qKey]` = Bytes des Stapels.
 *  `programm` = Name der App (Hersteller, aus dem Anschluss); leer = keine Angabe. */
export async function seitenZusammenfuegen(quellen: Record<string, Uint8Array>, liste: ZfEintrag[], pdfLib: PdfLib, programm = ""): Promise<Uint8Array> {
  if (!liste.length) throw new Error("Keine Seiten zum Zusammenführen.");
  const P = pdfLib.PDFDocument;
  const geladen = new Map<string, Awaited<ReturnType<typeof P.load>>>();
  const ziel = await P.create();
  if (programm) { ziel.setProducer(programm); ziel.setCreator(`${programm} · zusammengeführt`); }
  for (const e of liste) {
    const b = quellen[e.qKey]; if (!b) throw new Error(`Stapel „${e.name}“ ist nicht mehr da.`);
    let q = geladen.get(e.qKey); if (!q) { q = await P.load(b, { ignoreEncryption: true }); geladen.set(e.qKey, q); }
    const [s] = await ziel.copyPages(q, [e.seite]);
    const d = (((e.drehung || 0) % 360) + 360) % 360;
    if (d && pdfLib.degrees) s.setRotation(pdfLib.degrees((s.getRotation().angle + d) % 360));
    ziel.addPage(s);
  }
  await nurEigeneSeiten(ziel, pdfLib);
  return ziel.save();
}
