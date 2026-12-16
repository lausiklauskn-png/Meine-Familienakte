/**
 * Lesbare Kopie (Klaus 09.12.2026 über die Hauptsitzung): zusätzlich zur verschlüsselten Ablage je Brief eine normale PDF in einem Ordner seiner
 * Wahl, damit er die Dateien auch ohne App wiederfindet. Ohne Importe (pdf-lib wird hineingegeben) – für alle Apps gleich.
 *
 *   lesbarName({ datum, absender, titel, scan, uhrzeit })  → "2026-11-12_DRK_Gutachten.pdf"  (nur sichere Zeichen, ≤ 100 Zeichen)
 *   eindeutigerName(name, belegt)                         → "… _2.pdf", "… _3.pdf"
 *   lesbareKopie(pdfBytes, angaben, seitenZeilen, pdfLib) → PDF mit Titel, Verfasser, Betreff, Stichwörtern, Erstelldatum und
 *                                                            unsichtbarer Textschicht aus der Erkennung (durchsuchbar)
 */

export type LesbarAngaben = { datum?: string | null; absender?: string; titel?: string; bereich?: string; art?: string; stichwoerter?: string[]; scan?: Date | string | null; uhrzeit?: boolean };
type Zeile = { text: string; y: number; x?: number; w?: number; h?: number };

const VERBOTEN = /[/\\:*?"<>|\u0000-\u001f\u007f]/g;
export const NAME_LAENGE = 100;
const RECHTSFORM = /\b(gmbh|ag|kg|ohg|e\.?\s?v\.?|mbh|se|ug|co\.?|& co\.?|gbr|kgaa|haftungsbeschränkt)\b\.?/gi;

/** Nur sichere Zeichen: Umlaute ja, keine / \ : * ? " < > | und Steuerzeichen; Leerraum wird „-“, nichts am Ende mit Punkt oder Leerzeichen. */
export function sicherTeil(t: string): string {
  return String(t || "").normalize("NFC").replace(VERBOTEN, " ").replace(/[,;]+/g, " ").replace(/[\s_]+/g, "-").replace(/-{2,}/g, "-").replace(/^[-.]+|[-.]+$/g, "");
}
/** Absender kurz: ohne Rechtsform und Anredezeile, höchstens drei Wörter / 30 Zeichen („Deutsches Rotes Kreuz e. V.“ → „Deutsches-Rotes-Kreuz“). */
export function absenderKurz(a: string): string {
  const w = String(a || "").split(/[,\n]/)[0].replace(RECHTSFORM, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).slice(0, 3).join(" ");
  return sicherTeil(w).slice(0, 30).replace(/-+$/, "");
}
const tag = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Dateiname aus der Einordnung: JJJJ-MM-TT_Absender_Titel.pdf. Datum = Briefdatum, sonst Scan-Datum; „Uhrzeit anhängen“ hängt _HH-MM des Scans an. */
export function lesbarName(o: LesbarAngaben): string {
  const scan = o.scan ? new Date(o.scan) : null;
  const datum = /^\d{4}-\d{2}-\d{2}/.test(String(o.datum || "")) ? String(o.datum).slice(0, 10) : scan && !isNaN(+scan) ? tag(scan) : "";
  const absender = absenderKurz(o.absender || "");
  // „Brief von <Absender>“ und der Absender im Titel wären doppelt
  let titel = String(o.titel || o.art || "").replace(/\.pdf$/i, "");
  if (o.absender) titel = titel.replace(new RegExp(`\\s*(von|vom|der|des)?\\s*${o.absender.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i"), "");
  // Datum steht schon vorn: „Brief, 13.03.2026“ / „vom 13. März 2026“ im Titel weglassen
  titel = titel.replace(/[,;]?\s*(vom|am)?\s*\d{1,2}\.\s?(\d{1,2}\.|[A-Za-zäÄ]+)\s?\d{2,4}/g, "").replace(/[,;:\s]+$/, "");
  titel = titel.replace(/^[\s–—\-,;:·]+|[\s–—\-,;:·]+$/g, ""); // Reste wie „– Abrechnung –“ (Titel „Absender – Art – Datum“, 2.28.115)
  titel = titel.replace(/^Brief\s*(von|vom)?\s*$/i, "Brief");
  const uhr = o.uhrzeit && scan && !isNaN(+scan) ? `${String(scan.getHours()).padStart(2, "0")}-${String(scan.getMinutes()).padStart(2, "0")}` : "";
  const teile = [datum, absender, sicherTeil(titel), uhr].filter(Boolean);
  let name = teile.join("_") || "Dokument";
  if (name.length > NAME_LAENGE - 4) name = name.slice(0, NAME_LAENGE - 4).replace(/[-_.]+$/, "");
  return `${name}.pdf`;
}
/** Ein vom Nutzer geänderter Name wird ebenso gesäubert (Endung .pdf, ≤ 100 Zeichen). */
export function nameSaeubern(name: string): string {
  let n = String(name || "").replace(/\.pdf$/i, "").normalize("NFC").replace(VERBOTEN, " ").replace(/\s+/g, " ").trim().replace(/^[.\s]+|[.\s]+$/g, "");
  if (!n) n = "Dokument";
  if (n.length > NAME_LAENGE - 4) n = n.slice(0, NAME_LAENGE - 4).trim();
  return `${n}.pdf`;
}
/** Gleicher Name schon da → „_2“, „_3“ … (Vergleich ohne Groß/Klein, wie auf Windows/Android-Speichern). */
export function eindeutigerName(name: string, belegt: Iterable<string>): string {
  const b = new Set([...belegt].map((x) => x.toLowerCase()));
  if (!b.has(name.toLowerCase())) return name;
  const basis = name.replace(/\.pdf$/i, "");
  for (let i = 2; ; i++) { const kurz = basis.slice(0, NAME_LAENGE - 4 - String(i).length - 1); const n = `${kurz}_${i}.pdf`; if (!b.has(n.toLowerCase())) return n; }
}

// ---------- PDF ----------
type Seite = { getSize: () => { width: number; height: number }; drawText: (t: string, o: Record<string, unknown>) => void; getRotation: () => { angle: number } };
type Schrift = { widthOfTextAtSize: (t: string, s: number) => number };
type Dok = { getPages: () => Seite[]; embedFont: (f: unknown) => Promise<Schrift>; setTitle: (t: string) => void; setAuthor: (t: string) => void; setSubject: (t: string) => void;
  setKeywords: (k: string[]) => void; setCreationDate: (d: Date) => void; setModificationDate?: (d: Date) => void; setProducer: (t: string) => void; setCreator: (t: string) => void; save: (o?: unknown) => Promise<Uint8Array> };
export type LesbarPdfLib = { PDFDocument: { load: (b: Uint8Array, o?: unknown) => Promise<Dok> }; StandardFonts: { Helvetica: unknown } };

/** Helvetica (WinAnsi) kann nur diese Zeichen; alles andere wird „?“ (nur in der unsichtbaren Textschicht). */
const winAnsi = (t: string) => t.normalize("NFC").replace(/[^\x20-\x7e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, "?");

/** Lesbare Kopie: Metadaten setzen und – für Seiten aus der Texterkennung – den erkannten Text unsichtbar über das Bild legen
 *  (an der Lage der Zeile), damit andere Programme die Datei durchsuchen können. `seitenZeilen[i] = null` = Seite hat schon eine Textebene. */
/** `programm` = Name der App aus ihrem Anschluss (Hersteller „<programm>“, Ersteller „<programm> · lesbare Kopie“ – daran erkennt
 *  `lesbareAngabenLesen` die eigene Kopie wieder). */
export async function lesbareKopie(pdfBytes: Uint8Array, o: LesbarAngaben, seitenZeilen: Array<Zeile[] | null | undefined>, pdfLib: LesbarPdfLib, programm: string): Promise<Uint8Array> {
  const dok = await pdfLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const titel = String(o.titel || "").trim(); const absender = String(o.absender || "").trim();
  if (titel) dok.setTitle(titel);
  if (absender) dok.setAuthor(absender);
  const betreff = [o.bereich, o.art].filter(Boolean).join(" · "); if (betreff) dok.setSubject(betreff);
  const stich = [...new Set((o.stichwoerter || []).map((s) => String(s).trim()).filter(Boolean))]; if (stich.length) dok.setKeywords(stich);
  const d = /^\d{4}-\d{2}-\d{2}/.test(String(o.datum || "")) ? new Date(`${String(o.datum).slice(0, 10)}T12:00:00`) : o.scan ? new Date(o.scan) : null;
  if (d && !isNaN(+d)) dok.setCreationDate(d);
  if (programm) { dok.setProducer(programm); dok.setCreator(`${programm} · lesbare Kopie`); }
  const seiten = dok.getPages(); let schrift: Schrift | null = null;
  for (let i = 0; i < seiten.length; i++) {
    const zeilen = seitenZeilen[i]; if (!zeilen?.length) continue;
    schrift = schrift || await dok.embedFont(pdfLib.StandardFonts.Helvetica);
    unsichtbarerText(seiten[i], zeilen, schrift);
  }
  return dok.save({ useObjectStreams: false });
}

/** Erkannten Text unsichtbar über eine Seite legen (an der Lage der Zeile, in % der Seite) – damit andere Programme sie durchsuchen
 *  können. Gemeinsam für die lesbare Kopie und (2.28.122) neue Teil-PDFs. Nur für Seiten ohne Drehung (die Lage gilt für die ungedrehte Seite). */
export function unsichtbarerText(p: Seite, zeilen: Zeile[], schrift: Schrift) {
  const { width: W, height: H } = p.getSize();
  for (const z of zeilen) {
    const text = winAnsi(z.text).trim(); if (!text) continue;
    const h = (z.h ?? 2.2) / 100 * H; const x = (z.x ?? 6) / 100 * W; const w = (z.w ?? 88) / 100 * W;
    const breite1 = schrift.widthOfTextAtSize(text, 1) || 1;
    const groesse = Math.max(2, Math.min(h * 0.9, w / breite1));
    p.drawText(text, { x, y: H - (z.y / 100) * H - h * 0.8, size: groesse, font: schrift, opacity: 0 });
  }
}

/** Titel, die nichts sagen (Klaus 10.12.2026): Dateiname/Zeitstempel („20261209 1449 – Brief 1 von 3“), „Brief x von y“, leer. Gute Titel bleiben. */
export function titelSchlecht(titel: string, dateiname = ""): boolean {
  const t = String(titel || "").trim(); if (!t) return true;
  const ohne = dateiname.replace(/\.[a-z0-9]{2,5}$/i, "").trim();
  return (!!ohne && t === ohne) || /^\d{6,8}[ _-]?\d{0,6}\b/.test(t) || /\bBrief \d+ von \d+\b/i.test(t) || /^(scan|dokument|img|bild)[ _-]?\d/i.test(t) || /^name\?$/i.test(t);
}
/** 2.28.115 Block E (Klaus 10.12.: aus dem Scan-Ordner muss alles wieder gehen): eine lesbare Kopie, die wieder eingelesen wird, bringt
 *  ihre bestätigten Angaben mit (Titel, Absender, Datum, Bereich · Art aus den Metadaten, die `lesbareKopie` schreibt). Andere PDFs: null. */
export function lesbareAngabenLesen(dok: { getCreator: () => string | undefined; getTitle: () => string | undefined; getAuthor: () => string | undefined; getSubject: () => string | undefined; getCreationDate: () => Date | undefined }, programm: string):
  { titel: string; absender: string; datum: string | null; bereich: string; art: string } | null {
  const esc = programm.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!esc || !new RegExp(`^\\s*${esc}\\s*·\\s*lesbare Kopie`).test(dok.getCreator() || "")) return null;
  const [bereich = "", art = ""] = String(dok.getSubject() || "").split(" · ").map((x) => x.trim());
  const d = dok.getCreationDate();
  // Briefdatum schreibt lesbareKopie als 12:00:00 Ortszeit; eine andere Uhrzeit ist das Scan-Datum (kein Briefdatum)
  const datum = d && !isNaN(+d) && d.getHours() === 12 && !d.getMinutes() && !d.getSeconds() ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : null;
  return { titel: String(dok.getTitle() || "").trim(), absender: String(dok.getAuthor() || "").trim(), datum, bereich, art };
}
/** Neuer Name einer schon geschriebenen Kopie (2.28.115 C2): das Datum vorn bleibt (Brief- oder Scan-Datum, wie beim Schreiben), Absender und
 *  Titel kommen neu; die Uhrzeit hinten bleibt, wenn sie da war. */
export function kopieNeuerName(alt: string, neu: { titel: string; absender?: string; datum?: string | null }): string {
  const vorn = /^(\d{4}-\d{2}-\d{2})_/.exec(alt), uhr = /_(\d{2}-\d{2})(?:_\d+)?\.pdf$/i.exec(alt);
  const datum = /^\d{4}-\d{2}-\d{2}/.test(String(neu.datum || "")) ? String(neu.datum).slice(0, 10) : vorn?.[1] || null;
  const name = nameSaeubern(lesbarName({ datum, absender: neu.absender, titel: neu.titel }));
  return uhr ? nameSaeubern(`${name.replace(/\.pdf$/i, "")}_${uhr[1]}`) : name;
}
/** Titel „Absender – Art – TT.MM.JJJJ“ aus der Einordnung (z. B. „GTÜ – Prüfbericht HU – 25.08.2026“); fehlt alles, leer. */
export function kiTitel(o: { absender?: string | null; art?: string | null; datum?: string | null }): string {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.datum || "");
  return [o.absender?.trim(), o.art?.trim(), d ? `${d[3]}.${d[2]}.${d[1]}` : ""].filter(Boolean).join(" – ");
}
