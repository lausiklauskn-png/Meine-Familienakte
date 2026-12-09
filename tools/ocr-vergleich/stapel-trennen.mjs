// Stapel trennen: EINE gescannte PDF (ganzer Durchgang vom Scanner) → Texterkennung jeder Seite → Trennung in Unterlagen.
// Reihenfolge mit Absicht: erst lesen, dann trennen – die Trennung braucht den Text (Seite 2 von 2, gleiche Nummer, neuer Briefkopf).
// Aufruf: node stapel-trennen.mjs <stapel.pdf> [--verfahren heute|neu|paddle] [--wahrheit stapel.json] [--aus ordner]
// Schreibt je erkannte Unterlage eine PDF (Seiten 1:1 aus dem Original, nichts neu gerechnet) und einen Bericht.
import { createWorker } from "tesseract.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, basename } from "node:path";
import { vorbereiten, zeilenAus, grauAus } from "./ocr-kern.mjs";
import { paddleLesen } from "./paddle.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const datei = process.argv[2];
const VERFAHREN = {
  heute: { modell: "fast", breite: 1800 },                                                     // wie dokumentTextOcr heute
  neu: { modell: "fast", breite: 1800, vor: { farbe: true, hintergrund: true, gerade: true } }, // Empfehlung aus messen.mjs (Verfahren L)
  paddle: { paddle: "mobil", vor: { farbe: true, hintergrund: true, gerade: true } },         // PaddleOCR mobil + Vorverarbeitung (Verfahren S)
};
const vk = arg("--verfahren", "neu"), v = VERFAHREN[vk];
const aus = arg("--aus", `ausgabe/stapel/getrennt-${basename(datei, ".pdf")}-${vk}`);

// ---------- 1. Seitenbilder aus der PDF holen (Scanner-PDFs: ein JPEG je Seite) ----------
async function seitenBilder(pdf) {
  const out = [];
  for (const seite of pdf.getPages()) {
    const xo = seite.node.Resources()?.lookup(PDFName.of("XObject"));
    let jpg = null;
    for (const [, ref] of xo ? xo.entries() : []) { const s = pdf.context.lookup(ref); if (s instanceof PDFRawStream && String(s.dict.get(PDFName.of("Filter"))) === "/DCTDecode") { jpg = Buffer.from(s.contents); break; } }
    out.push({ jpg, breiteMm: seite.getWidth() / 72 * 25.4 });
  }
  return out;
}

// ---------- 2. Merkmale einer Seite ----------
const RE = {
  seite: /\b(?:Seite|Blatt)\s*(\d{1,2})\s*(?:von|\/)\s*(\d{1,2})\b/i,
  plzOrt: /\b\d{5}\s+[A-ZÄÖÜ][a-zäöüß]+/,
  datum: /\b\d{1,2}\.\d{1,2}\.(?:19|20)\d{2}\b/,
  anrede: /\bSehr geehrte|\bGuten Tag\b|\bLiebe[rs]?\s/i,
  titel: /\b(Rechnung|Bescheid|Mahnung|Kontoauszug|Beitragsrechnung|Bußgeldbescheid|Bon-Nr|Kündigung|Erinnerung|Vertrag|Police|Lieferschein|Angebot)\b/i,
  kennung: /\b(?:Steuernummer|Aktenzeichen|Az\.?|Versicherungsnummer|Versichertennummer|Kundennummer|Rechnung\s*Nr\.?|Vertragsnummer|Bon-Nr\.?|Kontoauszug)\s*:?\s*([A-Z0-9][A-Z0-9./-]{3,})/gi,
  iban: /\bDE\d{2}(?:\s?\d{4}){4}\s?\d{2}\b/g,
};
function merkmale(zeilen, tinte) {
  const text = zeilen.map((z) => z.text).join("\n"), oben = zeilen.filter((z) => z.y < 40).map((z) => z.text).join("\n");
  const s = text.match(RE.seite);
  const kennungen = new Set([...text.matchAll(RE.kennung)].map((m) => m[1].replace(/[.,;:]$/, "").toUpperCase()));
  for (const m of text.matchAll(RE.iban)) kennungen.add(m[0].replace(/\s/g, ""));
  const kopf = (RE.plzOrt.test(oben) ? 1 : 0) + (RE.datum.test(oben) ? 1 : 0) + (RE.anrede.test(text) ? 1 : 0) + (RE.titel.test(oben) ? 1 : 0);
  return { zeichen: text.replace(/\s/g, "").length, tinte, seite: s ? [+s[1], +s[2]] : null, kennungen, kopf };
}

// ---------- 3. Trennen ----------
function trennen(seiten) {
  const unterlagen = [], leer = [];
  let akt = null;
  seiten.forEach((m, i) => {
    if (m.leer) { leer.push(i); return; }       // leere Rückseite (Tinte < 0,15 %), wird nicht gelesen
    let neu, grund;
    if (!akt) { neu = true; grund = "erste Seite"; }
    else if (m.seite && m.seite[0] > 1) { neu = false; grund = `„Seite ${m.seite[0]} von ${m.seite[1]}“`; }
    else if (m.seite && m.seite[0] === 1) { neu = true; grund = "„Seite 1 von …“"; }
    else {
      const gemeinsam = [...m.kennungen].filter((k) => akt.kennungen.has(k));
      if (gemeinsam.length && m.kopf < 3) { neu = false; grund = `gleiche Nummer ${gemeinsam[0]}`; }
      else if (m.kopf >= 2) { neu = true; grund = `neuer Briefkopf (${m.kopf} von 4 Zeichen)`; }
      else { neu = false; grund = `kein Briefkopf (${m.kopf} von 4) – gehört zur Seite davor`; }
    }
    if (neu) { akt = { seiten: [i], kennungen: new Set(m.kennungen), gruende: [grund] }; unterlagen.push(akt); }
    else { akt.seiten.push(i); akt.gruende.push(grund); for (const k of m.kennungen) akt.kennungen.add(k); }
  });
  return { unterlagen, leer };
}

// ---------- los ----------
const t0 = performance.now();
const quelle = await PDFDocument.load(readFileSync(datei));
const bilder = await seitenBilder(quelle);
const worker = v.paddle ? null : await createWorker("deu", 1, { langPath: resolve(`modelle/${v.modell}`), gzip: false, cacheMethod: "none" });
const seiten = [], texte = [];
for (const [i, b] of bilder.entries()) {
  const img = await loadImage(b.jpg); const c = createCanvas(img.width, img.height); c.getContext("2d").drawImage(img, 0, 0);
  const { canvas } = vorbereiten(c, img.width / (b.breiteMm / 25.4), v);
  // Tinte: Anteil der Punkte, die deutlich dunkler sind als das Papier (Median), am rohen Bild – Rauschen und Durchscheinen zählen nicht
  const g = grauAus(c.getContext("2d").getImageData(0, 0, c.width, c.height), true).g, hist = new Uint32Array(256);
  for (let j = 0; j < g.length; j += 7) hist[g[j]]++;
  let median = 0, n = 0; while (median < 255 && (n += hist[median]) < g.length / 14) median++;
  let dunkel = 0; for (let j = 0; j < g.length; j += 7) if (g[j] < median * 0.6) dunkel++;
  const tinte = dunkel / (g.length / 7);
  // Leere Rückseite (Duplex): kaum Tinte – nicht lesen. Die Texterkennung würde durchscheinende Schrift nach dem Kontrastausgleich als Buchstabensalat liefern.
  if (tinte < 0.0015) { seiten.push({ leer: true, zeichen: 0, tinte, seite: null, kennungen: new Set(), kopf: 0 }); texte.push("(leer)"); continue; }
  const zeilen = v.paddle ? await paddleLesen(canvas, { det: v.paddle })
    : zeilenAus((await worker.recognize(canvas.toBuffer("image/png"), {}, { blocks: true, text: false })).data, canvas.width, canvas.height);
  seiten.push(merkmale(zeilen, tinte)); texte.push(zeilen.map((z) => z.text).join("\n"));
  process.stderr.write(`Seite ${i + 1}/${bilder.length}\r`);
}
await worker?.terminate();
const { unterlagen, leer } = trennen(seiten);

mkdirSync(aus, { recursive: true });
for (const [n, u] of unterlagen.entries()) {
  const teil = await PDFDocument.create();
  for (const p of await teil.copyPages(quelle, u.seiten)) teil.addPage(p);
  writeFileSync(`${aus}/unterlage-${String(n + 1).padStart(2, "0")}.pdf`, await teil.save());
}
const bericht = { datei, verfahren: vk, sekunden: +((performance.now() - t0) / 1000).toFixed(1), seiten: seiten.length,
  unterlagen: unterlagen.map((u) => ({ seiten: u.seiten.map((s) => s + 1), gruende: u.gruende })), leer: leer.map((s) => s + 1),
  merkmale: seiten.map((m, i) => ({ seite: i + 1, zeichen: m.zeichen, tinte: +m.tinte.toFixed(4), seiteNr: m.seite, kopf: m.kopf, kennungen: [...m.kennungen] })) };

// ---------- Bewertung gegen die Wahrheit (nur im Messstand) ----------
const wf = arg("--wahrheit");
if (wf) {
  const w = JSON.parse(readFileSync(wf, "utf8")), schluessel = (a) => a.join(",");
  const soll = new Set(w.unterlagen.map((u) => schluessel(u.seiten))), ist = unterlagen.map((u) => schluessel(u.seiten));
  const richtig = ist.filter((k) => soll.has(k)).length;
  const grenzenSoll = new Set(w.unterlagen.map((u) => u.seiten[0])), grenzenIst = new Set(unterlagen.map((u) => u.seiten[0]));
  const gTreffer = [...grenzenIst].filter((g) => grenzenSoll.has(g)).length;
  const leerSoll = w.seiten.map((s, i) => (s.leer ? i : -1)).filter((i) => i >= 0);
  // Vergleich ohne Text: jede Seite eine Unterlage (heutiger Stapel der Familienakte) bzw. alles eine Unterlage (Haken „zusammenfassen“)
  const jedeSeite = w.seiten.map((_, i) => String(i)).filter((k) => soll.has(k)).length;
  bericht.bewertung = { unterlagenRichtig: `${richtig}/${w.unterlagen.length}`, erkannt: unterlagen.length, grenzenTreffer: `${gTreffer}/${grenzenSoll.size}`,
    falscheGrenzen: grenzenIst.size - gTreffer, leerErkannt: `${leer.filter((i) => leerSoll.includes(i)).length}/${leerSoll.length}`, leerFalsch: leer.filter((i) => !leerSoll.includes(i)).length,
    ohneText_jedeSeiteEineUnterlage: `${jedeSeite}/${w.unterlagen.length}`, ohneText_allesEineUnterlage: `0/${w.unterlagen.length}` };
}
writeFileSync(`${aus}/bericht.json`, JSON.stringify(bericht, null, 1));
writeFileSync(`${aus}/text.txt`, texte.map((t, i) => `===== Seite ${i + 1} =====\n${t}`).join("\n\n"));
console.log(JSON.stringify({ verfahren: vk, datei: basename(datei), sekunden: bericht.sekunden, unterlagen: bericht.unterlagen.map((u) => u.seiten.join("+")).join(" | "), leer: bericht.leer, ...bericht.bewertung }, null, 1));
