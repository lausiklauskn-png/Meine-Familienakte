// 2.28.136 (HS5, DO-Messung 22.12.2026): beim Trennen konnte ein SICHTBARES Bild aus dem Brief fallen – `ressourcenSchlank` zählte nur, was der
// Seiteninhalt selbst zeichnet. Hier je Falle eine erfundene PDF: das gezeichnete Bild („/Zebra“) muss im getrennten Brief bleiben.
//   node scripts/run-stapel-bild-tests.mjs              → grün
//   node scripts/run-stapel-bild-tests.mjs --gegenprobe → alter Stand (`__ressourcenSchlankAlt`): muss ROT werden
import { existsSync, readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
const GEGEN = process.argv.includes("--gegenprobe"); if (GEGEN) globalThis.__ressourcenSchlankAlt = true;
const { stapelZerlegen, gezeichneteNamen } = await import("../stapel-werkzeug/kern/index.ts");
const pfad = ["../public/wfpdf/pdf-lib.min.js", "../src/public/vendor/pdf-lib/pdf-lib.min.js"].map((p) => new URL(p, import.meta.url)).find((u) => existsSync(u));
globalThis.self ??= globalThis; new Function(readFileSync(pfad, "utf8"))(); const L = globalThis.PDFLib;

// Kleiner PDF-Schreiber: rohe Bytes, damit auch Namen und Filter genau so dastehen, wie fremde Programme sie schreiben
const latin = (t) => Buffer.from(t, "latin1");
export function pdf(objekte, zusatz = "") {
  const teile = [latin("%PDF-1.7\n")], ab = []; let l = teile[0].length;
  objekte.forEach((o, i) => { const b = Buffer.concat([latin(`${i + 1} 0 obj\n`), Buffer.isBuffer(o) ? o : latin(o), latin("\nendobj\n")]); ab.push(l); teile.push(b); l += b.length; });
  teile.push(latin(`xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n${ab.map((x) => `${String(x).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objekte.length + 1} /Root 1 0 R ${zusatz}>>\nstartxref\n${l}\n%%EOF\n`));
  return new Uint8Array(Buffer.concat(teile));
}
const strom = (kopf, inhalt) => { const b = Buffer.isBuffer(inhalt) ? inhalt : latin(inhalt); return Buffer.concat([latin(`<< ${kopf} /Length ${b.length} >>\nstream\n`), b, latin("\nendstream")]); };
const bild = (farbe) => strom("/Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8", Buffer.from(farbe));
// 4 = Inhalt, 5 = Zebra (rot), 6 = Anderes (blau, auf der Seite nicht gezeichnet), 7 = Formular/Muster/Schrift
const MALEN = "q 90 0 0 90 5 5 cm /Zebra Do Q", FORM = "/Type /XObject /Subtype /Form /BBox [0 0 100 100]";
export function seite({ res, inhalt, sieben = "null", mehr = "", zebra = "/Zebra", zusatz = "", acht = "null" }) {
  const x = res ?? `/XObject << ${zebra} 5 0 R /Anderes 6 0 R /F 7 0 R >>`;
  return pdf(["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", latin(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R /Resources << ${x} >> ${mehr} >>`), Buffer.isBuffer(inhalt) ? inhalt : strom("", inhalt), bild([255, 0, 0]), bild([0, 0, 255]), sieben, acht], zusatz);
}
// Flate mit PNG-Predictor: jede Zeile mit Filterbyte 2 („Up“) – ohne Rückrechnung kommt Buchstabensalat heraus
const predictor = (t) => { const s = 16, b = latin(t.padEnd(Math.ceil(t.length / s) * s, " ")), aus = []; for (let z = 0; z < b.length / s; z++) { aus.push(2); for (let i = 0; i < s; i++) aus.push((b[z * s + i] - (z ? b[(z - 1) * s + i] : 0)) & 255); } return strom(`/Filter /FlateDecode /DecodeParms << /Predictor 12 /Columns ${s} >>`, deflateSync(Buffer.from(aus))); };
const utf8 = Buffer.from("/Zàbra", "utf8").toString("latin1"); // „à“ = C3 A0; A0 hielt die alte Suche für ein Leerzeichen
export const FALLEN = {
  "Formular ohne eigene Ressourcen zeichnet ein Bild der Seite": seite({ inhalt: "/F Do", sieben: strom(FORM, MALEN) }),
  "Formular im Formular, das innere ohne eigene Ressourcen": seite({ inhalt: "/F Do", sieben: strom(`${FORM} /Resources << /XObject << /G 8 0 R >> >>`, "/G Do"), acht: strom(FORM, MALEN) }),
  "Formular mit eigenen Ressourcen, aber ohne den Eintrag": seite({ inhalt: "/F Do", sieben: strom(`${FORM} /Resources << /ProcSet [/PDF] >>`, MALEN) }),
  "Anmerkung: Darstellung zeichnet ein Bild der Seite": seite({ inhalt: "/Anderes Do", mehr: "/Annots [<< /Type /Annot /Subtype /Stamp /Rect [0 0 100 100] /F 4 /AP << /N 7 0 R >> >>]", sieben: strom(`${FORM} /Resources << /ProcSet [/PDF] >>`, MALEN) }),
  "Muster zeichnet ein Bild der Seite": seite({ res: "/XObject << /Zebra 5 0 R /Anderes 6 0 R >> /Pattern << /P 7 0 R >>", inhalt: "/Pattern cs /P scn 0 0 100 100 re f /Anderes Do", sieben: strom("/Type /Pattern /PatternType 1 /PaintType 1 /TilingType 1 /BBox [0 0 100 100] /XStep 100 /YStep 100 /Resources << /ProcSet [/PDF] >>", MALEN) }),
  "Type3-Schrift zeichnet ein Bild der Seite": seite({ res: "/XObject << /Zebra 5 0 R /Anderes 6 0 R >> /Font << /T 7 0 R >>", inhalt: "BT /T 1 Tf (a) Tj ET /Anderes Do", sieben: "<< /Type /Font /Subtype /Type3 /FontBBox [0 0 100 100] /FontMatrix [1 0 0 1 0 0] /CharProcs << /a 8 0 R >> /Encoding << /Differences [97 /a] >> /FirstChar 97 /LastChar 97 /Widths [100] >>", acht: strom("", `100 0 d0 ${MALEN}`) }),
  "Weiche Maske zeichnet ein Bild der Seite": seite({ res: "/XObject << /Zebra 5 0 R /Anderes 6 0 R >> /ExtGState << /M << /SMask << /S /Luminosity /G 7 0 R >> >> >>", inhalt: "/M gs /Anderes Do", sieben: strom(`${FORM} /Group << /S /Transparency /CS /DeviceRGB >>`, MALEN) }),
  "Name mit rohen UTF-8-Zeichen": seite({ zebra: utf8, inhalt: `/Anderes Do ${MALEN.replace("/Zebra", utf8)}` }),
  "Name mit kleingeschriebener #-Kennung": seite({ zebra: "/Z#e4bra", inhalt: `/Anderes Do ${MALEN.replace("/Zebra", "/Z#e4bra")} /F Do`, sieben: strom(FORM, "") }),
  "Inhalt mit Flate und Predictor": seite({ inhalt: predictor(`/Anderes Do ${MALEN}`) }),
  "Bild im Inhalt (BI … EI) mit einer Klammer in den Rohdaten": seite({ inhalt: `/Anderes Do q BI /W 1 /H 1 /CS /G /BPC 8 ID ( EI Q ${MALEN}` }),
  "Verschlüsselte Datei": seite({ inhalt: `/Anderes Do ${latin(MALEN).toString("latin1").replace("/Zebra", "\x93\x11")}`, zusatz: "/Encrypt << /Filter /Standard /V 1 /R 2 /P -4 /O (12345678901234567890123456789012) /U (12345678901234567890123456789012) >> /ID [<00> <00>] " }),
};
let gruen = 0, rot = 0;
const soll = (t, ok, mehr = "") => { if (ok) { gruen++; console.log(`🟢 ${t}`); } else { rot++; console.log(`🔴 ${t}${mehr ? ` – ${mehr}` : ""}`); } };
/** Trägt der Brief das rote Bild noch, an einer Stelle, an der die Seite es findet? */
async function zebraDa(bytes) {
  const [b] = await stapelZerlegen(bytes, [[0]], L), d = await L.PDFDocument.load(b, { ignoreEncryption: true }), c = d.context, N = (x) => L.PDFName.of(x);
  const res = c.lookup(d.getPages()[0].node.get(N("Resources"))), xo = c.lookup(res.get(N("XObject")));
  return xo.values().some((r) => { const s = c.lookup(r); return s?.contents?.length === 3 && s.contents[0] === 255 && s.contents[2] === 0; });
}
if (import.meta.url === new URL(process.argv[1], "file:").href) {
  // Diese zwei hielt auch der alte Stand (über den fehlenden Namen); sie zählen darum nicht in der Gegenprobe.
  const AUCH_ALT = new Set(["Name mit kleingeschriebener #-Kennung", "Bild im Inhalt (BI … EI) mit einer Klammer in den Rohdaten"]);
  for (const [name, bytes] of Object.entries(FALLEN)) if (!GEGEN || !AUCH_ALT.has(name)) { const da = await zebraDa(bytes).catch((e) => e.message); soll(`${name}: Bild bleibt`, da === true, String(da)); }
  if (!GEGEN) {
    const schlank = async (bytes) => { const [b] = await stapelZerlegen(bytes, [[0]], L), d = await L.PDFDocument.load(b), c = d.context; return c.lookup(c.lookup(d.getPages()[0].node.get(L.PDFName.of("Resources"))).get(L.PDFName.of("XObject"))).keys().map(String).sort().join(" "); };
    soll("Sicher erkennbar: nur das gezeichnete Bild bleibt, das ungenutzte fällt weg", await schlank(seite({ res: "/XObject << /Zebra 5 0 R /Anderes 6 0 R >>", inhalt: MALEN })) === "/Zebra");
    soll("Formular mit vollständigen eigenen Ressourcen: Seite wird gekürzt, das Formular bleibt", await schlank(seite({ inhalt: "/F Do", sieben: strom(`${FORM} /Resources << /XObject << /Zebra 5 0 R >> >>`, MALEN) })) === "/F");
    soll("„Do“ in einem Text oder Kommentar zählt nicht, Klammern und Hex-Texte werden übersprungen", [...gezeichneteNamen("BT (/A Do \\) (/B Do)) Tj <2F> Tj ET % /C Do\n/D Do")].join() === "/D");
  }
  console.log(`\nBild bleibt beim Trennen: ${gruen} grün, ${rot} rot`);
  process.exit(GEGEN ? (gruen ? 0 : 1) : rot ? 1 : 0);
}
