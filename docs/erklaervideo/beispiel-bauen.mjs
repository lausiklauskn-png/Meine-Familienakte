// Erfundene Beispiel-Unterlage für das Erklärvideo der Familienakte: ein Brief als PDF (mit Textebene),
// gerichtet an die eingebaute Demo-Familie der App („Lindqvist-Arenberg“, Pustelblumenweg 7, 00917 Wolkenhain an der
// Fabel – alles erfunden, die Postleitzahl gibt es nicht). Das Datum liegt um den 14.01.2027 (auf diesen Tag stellt
// aufnahme.mjs die Uhr der App).
//
//   node docs/erklaervideo/beispiel-bauen.mjs        → _roh/beispiel/*.pdf, liste.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ZIEL = path.join(HIER, '_roh', 'beispiel');
const { chromium } = createRequire(import.meta.url)('playwright');

export const PERSON = { anrede: 'Herrn', name: 'Mattis Lindqvist-Arenberg', strasse: 'Pustelblumenweg 7', ort: '00917 Wolkenhain an der Fabel' };
const ABS = {
  stadtwerke: ['Stadtwerke Wolkenhain (erfunden)', 'Kundenservice', 'Lichtgasse 2', '00917 Wolkenhain an der Fabel'],
};

/* Jede Unterlage: Datei, Bereich, Art, Absender, Datum, Betreff, Absätze. Frist und Betrag stehen im Text. */
export const BRIEFE = [
  { datei: 'Stadtwerke-Jahresabrechnung-Strom-2026.pdf', bereich: 'Energie & Versorgung', art: 'Rechnung', abs: 'stadtwerke', datum: '2027-01-11',
    betreff: 'Jahresabrechnung Strom 2026 – Kundennummer 00 117 225',
    text: ['Sehr geehrter Herr Lindqvist-Arenberg,', 'für den Zeitraum 01.01.2026 bis 31.12.2026 haben wir Ihren Stromverbrauch abgerechnet. Zählernummer 0 EMH 00 7741 882, Zählerstand alt 18.412 kWh, Zählerstand neu 21.252 kWh.',
      'Verbrauch: 2.840 kWh. Kosten einschließlich Grundpreis: 1.062,40 Euro. Geleistete Abschläge: 976,00 Euro.', 'Es ergibt sich eine Nachzahlung von 86,40 Euro. Bitte überweisen Sie den Betrag bis zum 29.01.2027.',
      'Ihr neuer monatlicher Abschlag beträgt ab Februar 2027 94,00 Euro.'], betrag: '86,40', frist: '2027-01-29' },
];

const tag = iso => iso.split('-').reverse().join('.');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const CSS = `@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Liberation Sans",Arial,sans-serif;color:#1a1a1a}
.seite{position:relative;width:210mm;height:297mm;page-break-after:always;overflow:hidden}
.abs{position:absolute;left:127mm;top:17mm;font-size:9.5pt;line-height:1.4;color:#555}.abs b{font-size:11pt;color:#1a1a1a}
.rueck{position:absolute;left:25mm;top:51mm;width:82mm;font-size:7pt;color:#666;border-bottom:.3pt solid #888;padding-bottom:1mm}
.empf{position:absolute;left:25mm;top:57mm;font-size:11pt;line-height:1.35}
.datum{position:absolute;left:127mm;top:88mm;font-size:10.5pt}
.inhalt{position:absolute;left:25mm;right:25mm;top:100mm}.folge{top:28mm}
h1{font-size:12.5pt;margin:0 0 7mm}h2{font-size:11pt;margin:6mm 0 2mm}p{font-size:10.8pt;line-height:1.5;margin:0 0 4mm}
.kopfzeile{position:absolute;left:25mm;top:15mm;font-size:8pt;color:#777}
.fuss{position:absolute;left:25mm;bottom:12mm;font-size:7.5pt;color:#8a8a8a}`;

function html(b) {
  const a = ABS[b.abs], n = b.seiten ? b.seiten.length : 1, ort = b.ort || 'Wolkenhain';
  const kopf = `<div class="abs"><b>${esc(a[0])}</b><br>${a.slice(1).map(esc).join('<br>')}</div>
    <div class="rueck">${esc(a[0])} · ${esc(a[a.length - 1])}</div>
    <div class="empf">${PERSON.anrede}<br>${PERSON.name}<br>${PERSON.strasse}<br>${PERSON.ort}</div>
    <div class="datum">${ort}, ${tag(b.datum)}</div>`;
  const fuss = i => `<div class="fuss">Erfundenes Beispiel-Dokument · Seite ${i + 1} von ${n}</div>`;
  const gruss = `<p style="margin-top:8mm">Mit freundlichen Grüßen</p><p>${esc(a[0])}</p>`;
  let seiten;
  if (b.seiten) seiten = b.seiten.map((abs, i) => `<div class="seite">${i ? `<div class="kopfzeile">${esc(a[0])} · ${esc(b.betreff)} · Seite ${i + 1}</div>` : kopf}
    <div class="inhalt${i ? ' folge' : ''}">${i ? '' : `<h1>${esc(b.betreff)}</h1>`}${abs.map(t => /^§ /.test(t) ? `<h2>${esc(t)}</h2>` : `<p>${esc(t)}</p>`).join('')}</div>${fuss(i)}</div>`).join('');
  else seiten = `<div class="seite">${kopf}<div class="inhalt"><h1>${esc(b.betreff)}</h1>${b.text.map(t => `<p>${esc(t)}</p>`).join('')}${gruss}</div>${fuss(0)}</div>`;
  return `<!doctype html><html lang="de"><meta charset="utf-8"><title>${esc(b.betreff)}</title><style>${CSS}</style>${seiten}</html>`;
}

export async function bauen() {
  fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(ZIEL, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  for (const b of BRIEFE) {
    await page.setContent(html(b), { waitUntil: 'load' });
    await page.pdf({ path: path.join(ZIEL, b.datei), format: 'A4', printBackground: true });
  }
  await browser.close();
  fs.writeFileSync(path.join(ZIEL, 'liste.json'), JSON.stringify({ person: PERSON, briefe: BRIEFE.map(b => ({ ...b, absender: ABS[b.abs][0], text: undefined, seiten: undefined })) }, null, 1));
  return ZIEL;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const z = await bauen();
  console.log(`${BRIEFE.length} Brief → ${z}`);
}
