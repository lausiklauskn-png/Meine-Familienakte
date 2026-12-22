// Bausitzung G (08.12.2026, Punkt 1): „Vorgang weitergeben“ – Drucken, Teilen, Speichern als ein PDF (Deckblatt + Unterlagen und Mails
// nach Datum) oder als ZIP (Deckblatt, Einzeldateien mit sprechendem Namen). Nur vorhandene Bausteine wie die Steuermappe (D):
// Text-PDF (lib/text-pdf), PDF-Zusammenfügen (Stapel, pdf-lib aus Workflow PDF), ZIP (lib/zip-schreiben), Drucken, Teilen, Dateiausgabe.
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { emailLesetext } from "../lib/central-intake";
import { textAlsPdf } from "../lib/text-pdf";
import { deckblattText, nameSauber, type BuendelEintrag, type VorgangDok } from "../lib/vorgang";
import { eintragName } from "../lib/versicherungsfall";
import { zipBauen } from "../lib/zip-schreiben";
import { dateiAusgeben, MAX_AUSGABE_BYTES } from "./dateiausgabe";
import { dateiDrucken } from "./drucken";
import { readLocalDocumentFile } from "./local-vault";
import { bildAlsPdf, pdfsZusammenfuegen } from "./stapel";
import { dateiTeilen, teilenText } from "./teilen";
import { istAbgebrochen, ohneReste } from "./pdf-rein";

export type BuendelFormat = "pdf" | "zip";
export type BuendelWeg = "drucken" | "teilen" | "speichern";

const istPdf = (f: Blob, name: string) => f.type === "application/pdf" || /\.pdf$/i.test(name);
const istBild = (f: Blob, name: string) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name);
const istEml = (f: Blob, name: string) => f.type === "message/rfc822" || /\.eml$/i.test(name);
const alsBlob = (u: Uint8Array) => new Blob([u as Uint8Array<ArrayBuffer>], { type: "application/pdf" });

/** Baut die Datei. Gibt sie zurück und nennt, was nicht hineinpasste. */
export async function buendelBauen(handle: FileSystemDirectoryHandle, fall: FamilyRecordUnion, records: FamilyRecordUnion[], relations: FamilyRelation[], dokumente: VorgangDok[], gewaehlt: BuendelEintrag[], format: BuendelFormat): Promise<{ file: File; fehlend: string[]; nurImZip: string[] }> {
  const titel = eintragName(fall);
  const deckblatt = textAlsPdf(deckblattText(fall, records, relations, dokumente, gewaehlt), `Vorgang ${titel}`);
  const fehlend: string[] = []; const nurImZip: string[] = [];
  const dateien: Array<{ e: BuendelEintrag; roh: Blob }> = [];
  for (const e of gewaehlt) { try { dateien.push({ e, roh: await ohneReste(await readLocalDocumentFile(handle, e.id)) }); } catch (x) { if (istAbgebrochen(x)) throw x; fehlend.push(e.titel); } }
  // Dateiname nach außen nur aus einfachen Zeichen (Browser ersetzen sonst den ganzen Namen durch „download“); innen bleiben die Namen lesbar.
  const basis = `Vorgang_${nameSauber(titel.replace(/[ÄÖÜäöüß]/g, (c) => ({ Ä: "Ae", Ö: "Oe", Ü: "Ue", ä: "ae", ö: "oe", ü: "ue", ß: "ss" })[c] || c).replace(/[^A-Za-z0-9 _.-]+/g, " "), 50)}`;
  if (format === "zip") {
    const inhalt = [{ name: "00_Deckblatt.pdf", daten: deckblatt }];
    for (const d of dateien) inhalt.push({ name: d.e.dateiname, daten: new Uint8Array(await d.roh.arrayBuffer()) });
    const groesse = inhalt.reduce((s, x) => s + x.daten.length, 0);
    if (groesse > MAX_AUSGABE_BYTES - 1024 * 1024) throw new Error(`Das wären ${Math.round(groesse / 1048576)} MB – zu groß für eine Datei. Bitte weniger Haken setzen.`);
    return { file: new File([zipBauen(inhalt) as Uint8Array<ArrayBuffer>], `${basis}.zip`, { type: "application/zip" }), fehlend, nurImZip };
  }
  const teile: Blob[] = [alsBlob(deckblatt)];
  for (const d of dateien) {
    const name = d.e.dateiname;
    try {
      if (istPdf(d.roh, name)) teile.push(d.roh);
      else if (istEml(d.roh, name)) teile.push(alsBlob(textAlsPdf(emailLesetext(await d.roh.text()), d.e.titel)));
      else if (istBild(d.roh, name)) teile.push(alsBlob(await bildAlsPdf(d.roh)));
      else nurImZip.push(d.e.titel);
    } catch { nurImZip.push(d.e.titel); }
  }
  let bytes: Uint8Array;
  try { bytes = teile.length > 1 ? (await pdfsZusammenfuegen(teile)).bytes : deckblatt; }
  catch { bytes = deckblatt; nurImZip.push(...dateien.map((d) => d.e.titel).filter((t) => !nurImZip.includes(t))); }
  return { file: new File([bytes as Uint8Array<ArrayBuffer>], `${basis}.pdf`, { type: "application/pdf" }), fehlend, nurImZip };
}

/** Drucken (immer ein PDF), Teilen oder Speichern. Gibt den Satz für die Meldung zurück. */
export async function vorgangWeitergeben(handle: FileSystemDirectoryHandle, fall: FamilyRecordUnion, records: FamilyRecordUnion[], relations: FamilyRelation[], dokumente: VorgangDok[], gewaehlt: BuendelEintrag[], format: BuendelFormat, weg: BuendelWeg): Promise<string> {
  const { file, fehlend, nurImZip } = await buendelBauen(handle, fall, records, relations, dokumente, gewaehlt, weg === "drucken" ? "pdf" : format);
  let satz = "";
  if (weg === "drucken") { const r = await dateiDrucken(file); satz = r === "abgebrochen" ? "Abgebrochen – nichts gedruckt." : r === "geoeffnet" ? `Druckfenster geöffnet: ${file.name}.` : "Drucken ging hier nicht – bitte „Speichern“ und die Datei selbst drucken."; }
  else if (weg === "teilen") { const r = await dateiTeilen(file); satz = r === "abgebrochen" ? "Nicht geteilt." : teilenText(r, file.name); }
  else { const r = await dateiAusgeben(file); satz = r === "abgebrochen" ? "Nicht gespeichert." : `Gespeichert ✓ ${file.name}.`; }
  return [satz, nurImZip.length ? `Nicht im PDF (nur im ZIP): ${nurImZip.join(", ")}.` : "", fehlend.length ? `Nicht lesbar: ${fehlend.join(", ")}.` : ""].filter(Boolean).join(" ");
}
