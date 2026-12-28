// Steuermappe S2 „Weitergeben“ (Bausitzung D, 08.12.2026): nur vorhandene Bausteine –
// Text-PDF (lib/text-pdf), PDF-Zusammenfügen (Stapel, pdf-lib aus Workflow PDF), ZIP (lib/zip-schreiben), Dateiausgabe, Pro-Tresor-Ausgang.
import { textAlsPdf } from "../lib/text-pdf";
import { zipBauen } from "../lib/zip-schreiben";
import { belegName, kategorieVon, postenId, steuerCsv, steuermappeJson, uebersichtText, type SteuerMappe, type SteuerPerson, type SteuerSituation } from "../lib/steuermappe";
import { dateiAusgeben, MAX_AUSGABE_BYTES } from "./dateiausgabe";
import { dokumentSteuerSetzen, readLocalDocumentFile } from "./local-vault";
import { proDateiWeitergeben, uebergabeTresor } from "./pro-verbund";
import { uebergabeOrtKlaeren } from "./uebergabe-ort";
import { wohinText } from "../lib/gemeinsamer-tresor";
import { pdfsZusammenfuegen } from "./stapel";
import { istAbgebrochen, ohneReste } from "./pdf-rein";
import { mitDienst } from "./arbeit-dienst";

const PRO_GRENZE = 20 * 1024 * 1024;
const hex = async (d: Blob | Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", d instanceof Blob ? await d.arrayBuffer() : (d as Uint8Array<ArrayBuffer>)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const istPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

export type MappeDateien = { belege: Array<{ name: string; ordner: string; file: File; dokumentId: string; sha256: string }>; fehlend: string[] };

/** Die Originale der Belege lesen (in der Reihenfolge der Mappe). Was nicht lesbar ist, wird genannt, nicht still weggelassen. */
export async function belegeLesen(handle: FileSystemDirectoryHandle, mappe: SteuerMappe): Promise<MappeDateien> {
  const belege: MappeDateien["belege"] = []; const fehlend: string[] = [];
  for (const [i, b] of mappe.belege.entries()) {
    try {
      const roh = await readLocalDocumentFile(handle, b.dokument.id);
      const original = new File([roh], b.dokument.name, { type: b.dokument.mime || roh.type }), file = await ohneReste(original);
      const k = kategorieVon(b.merkmal.kategorie)!;
      belege.push({ name: belegName(b, i + 1), ordner: `${String(STEUER_ORDNER(k.id)).padStart(2, "0")}_${k.wort.replace(/&/g, "und").replace(/[^\p{L}\p{N} ]+/gu, "").trim().replace(/\s+/g, "_")}`, file, dokumentId: b.dokument.id, sha256: file === original && b.dokument.sha256 ? b.dokument.sha256 : await hex(file) }); // Prüfsumme der Datei, die hinausgeht

    } catch (e) { if (istAbgebrochen(e)) throw e; fehlend.push(b.dokument.titel); }
  }
  return { belege, fehlend };
}
const STEUER_ORDNER = (id: string) => ["lohn", "arbeit", "vorsorge", "kinder", "haus", "gesundheit", "spenden", "geldanlage", "vermietung", "finanzamt"].indexOf(id) + 1;

/** Mappen-PDF: Übersicht, danach die PDF-Belege nach Kategorie. Ohne PDF-Werkzeug nur die Übersicht (gemeldet). */
export async function mappePdf(mappe: SteuerMappe, situation: SteuerSituation, personen: SteuerPerson[], dateien: MappeDateien): Promise<{ bytes: Uint8Array; mitBelegen: number; nurUebersicht: boolean }> {
  const uebersicht = textAlsPdf(uebersichtText(mappe, situation, personen), `Steuermappe ${mappe.jahr}`);
  const pdfs = dateien.belege.filter((b) => istPdf(b.file));
  if (!pdfs.length) return { bytes: uebersicht, mitBelegen: 0, nurUebersicht: false };
  try {
    const r = await pdfsZusammenfuegen([new Blob([uebersicht as Uint8Array<ArrayBuffer>], { type: "application/pdf" }), ...pdfs.map((b) => b.file)]);
    return { bytes: r.bytes, mitBelegen: pdfs.length, nurUebersicht: false };
  } catch { return { bytes: uebersicht, mitBelegen: 0, nurUebersicht: true }; }
}

/** „Als PDF + Tabelle speichern“: ZIP mit Mappen-PDF, CSV, JSON und den Belegen einzeln mit sprechendem Namen. */
export async function mappeAlsZip(handle: FileSystemDirectoryHandle, mappe: SteuerMappe, situation: SteuerSituation, personen: SteuerPerson[], ich: string | null): Promise<string> {
  if (!mappe.belege.length) throw new Error(`In der Steuermappe ${mappe.jahr} liegt noch kein Beleg.`);
  const dateien = await belegeLesen(handle, mappe);
  const pdf = await mappePdf(mappe, situation, personen, dateien);
  const csv = new TextEncoder().encode(steuerCsv(mappe, personen));
  const pdfName = `Steuermappe_${mappe.jahr}.pdf`, csvName = `Steuermappe_${mappe.jahr}.csv`;
  const json = steuermappeJson(mappe, personen, ich, { sha256: Object.fromEntries(dateien.belege.map((b) => [b.dokumentId, b.sha256])), anlagen: { mappePdf: { name: pdfName, sha256: await hex(pdf.bytes) }, tabelle: { name: csvName, sha256: await hex(csv) } } });
  const inhalt: Array<{ name: string; daten: Uint8Array }> = [
    { name: pdfName, daten: pdf.bytes }, { name: csvName, daten: csv },
    { name: `steuermappe-${mappe.jahr}.json`, daten: new TextEncoder().encode(JSON.stringify(json, null, 2)) },
  ];
  for (const b of dateien.belege) inhalt.push({ name: `Belege/${b.ordner}/${b.name}`, daten: new Uint8Array(await b.file.arrayBuffer()) });
  const groesse = inhalt.reduce((s, x) => s + x.daten.length, 0);
  if (groesse > MAX_AUSGABE_BYTES - 1024 * 1024) throw new Error(`Die Mappe wäre ${Math.round(groesse / 1048576)} MB groß – zu groß für eine Datei. Bitte die Belege über „An BookLedger geben“ weitergeben oder einzeln speichern.`);
  const zip = zipBauen(inhalt);
  const r = await dateiAusgeben(new File([zip as Uint8Array<ArrayBuffer>], `Steuermappe_${mappe.jahr}.zip`, { type: "application/zip" }));
  if (r === "abgebrochen") return "Nicht gespeichert.";
  return [`Gespeichert ✓ Steuermappe_${mappe.jahr}.zip – Mappe als PDF, Tabelle, ${dateien.belege.length} ${dateien.belege.length === 1 ? "Beleg" : "Belege"} einzeln.`,
    pdf.nurUebersicht ? "Die PDF enthält nur die Übersicht (PDF-Werkzeug nicht erreichbar); die Belege liegen einzeln bei." : "",
    dateien.fehlend.length ? `Nicht lesbar: ${dateien.fehlend.join(", ")}.` : ""].filter(Boolean).join(" ");
}

/** „An BookLedger geben“: je Beleg eine Übergabe (bezug steuermappe-<jahr>), dann Mappen-PDF, Tabelle und zuletzt steuermappe-<jahr>.json. */
export async function mappeAnBookLedger(handle: FileSystemDirectoryHandle, mappe: SteuerMappe, situation: SteuerSituation, personen: SteuerPerson[], ich: string | null): Promise<string> {
  if (!mappe.belege.length) throw new Error(`In der Steuermappe ${mappe.jahr} liegt noch kein Beleg.`);
  if (!await uebergabeOrtKlaeren("bookledgerpro")) return "Nicht übergeben.";
  return mitDienst({ art: "uebergabe", titel: "Steuermappe an BookLedger geben" }, async (dienst) => {
  const bezug = `steuermappe-${mappe.jahr}`;
  const dateien = await belegeLesen(handle, mappe);
  const ausgelassen: string[] = [...dateien.fehlend];
  let n = 0;
  for (const b of dateien.belege) {
    if (dienst.signal.aborted) throw new Error("Angehalten. Bitte noch einmal übergeben – schon Übergebenes kommt nicht doppelt an.");
    dienst.stand(`Beleg ${n + 1} von ${dateien.belege.length}`, n, dateien.belege.length);
    try { await proDateiWeitergeben(b.file, b.dokumentId, "bookledgerpro", bezug); n++; }
    catch (e) { if (/nimmt über diesen Weg|20 MiB/.test(e instanceof Error ? e.message : "")) ausgelassen.push(b.file.name); else throw e; }
  }
  const pdf = await mappePdf(mappe, situation, personen, dateien);
  const pdfName = `Steuermappe_${mappe.jahr}.pdf`, csvName = `Steuermappe_${mappe.jahr}.csv`;
  const csv = new File([steuerCsv(mappe, personen)], csvName, { type: "text/csv" });
  const anlagen: Record<string, { name: string; sha256: string }> = {};
  if (pdf.bytes.length <= PRO_GRENZE) {
    const f = new File([pdf.bytes as Uint8Array<ArrayBuffer>], pdfName, { type: "application/pdf" });
    await proDateiWeitergeben(f, `${bezug}-pdf`, "bookledgerpro", bezug); anlagen.mappePdf = { name: pdfName, sha256: await hex(f) };
  } else ausgelassen.push(`${pdfName} (über 20 MB)`);
  await proDateiWeitergeben(csv, `${bezug}-csv`, "bookledgerpro", bezug); anlagen.tabelle = { name: csvName, sha256: await hex(csv) };
  const json = steuermappeJson(mappe, personen, ich, { sha256: Object.fromEntries(dateien.belege.map((b) => [b.dokumentId, b.sha256])), anlagen });
  await proDateiWeitergeben(new File([JSON.stringify(json, null, 2)], `${bezug}.json`, { type: "application/json" }), bezug, "bookledgerpro", bezug);
  // Gemerkt: welcher Posten zuletzt hinausging – eine spätere Korrektur trägt dann „ersetzt“.
  await dokumentSteuerSetzen(handle, mappe.belege.map((b) => ({ id: b.dokument.id, steuer: { ...b.merkmal, uebergeben: postenId(b) } })));
  return [`Steuermappe ${mappe.jahr} liegt im Tresor für BookLedger bereit: ${n} ${n === 1 ? "Beleg" : "Belege"}, Mappe als PDF, Tabelle und Daten. ${wohinText((await uebergabeTresor("bookledgerpro").catch(() => null))?.ort, "BookLedgerPro")}`,
    ausgelassen.length ? `Nicht weitergegeben: ${ausgelassen.join(", ")}.` : ""].filter(Boolean).join(" ");
  });
}
