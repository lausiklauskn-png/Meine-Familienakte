// 2.28.131 (HS5/Klaus 20.12.2026, Gerätefund FA 2.28.130 mit DO 0.4.46): „PDF 51/122 · speichert 6/36“ um 09:50, „speichert 17/36“ um 13:17,
// „Rest ≈ 6 h 10 min“ unverändert – das Lesen war fertig, das SPEICHERN der Briefe dauerte ~19 min je Brief. Ursache: viele Scanner legen EIN
// Ressourcen-Verzeichnis mit allen Seitenbildern an; `copyPages` nahm in jeden Teil alle Bilder mit (jeder Brief so groß wie der ganze Stapel).
// Diese Probe baut erfundene 70-Seiten-„Scans“ (Zufallsbytes als Bilder, kein echtes Dokument) und prüft Größe, Inhalt und Restzeit.
// Byte-gleich in Familienakte und Datei-Organizer.
//   node scripts/run-stapel-speichern-tests.mjs              → grün
//   node scripts/run-stapel-speichern-tests.mjs --gegenprobe → alter Stand (`__ressourcenSchlankAus`, `__restOhneSpeichernAlt`): muss ROT werden
const gegen = process.argv.includes("--gegenprobe");
if (gegen) { globalThis.__ressourcenSchlankAus = true; globalThis.__restOhneSpeichernAlt = true; }
const { readFileSync, existsSync } = await import("node:fs");
const { stapelZerlegen } = await import("../stapel-werkzeug/kern/index.ts");
const { nachtlauf } = await import("../stapel-werkzeug/nachtlauf.ts");
let gruen = 0, rot = 0;
const soll = (t, b, mehr = "") => { if (b) { gruen++; console.log(`🟢 ${t}`); } else { rot++; console.log(`🔴 ${t}${mehr ? ` – ${mehr}` : ""}`); } };

// pdf-lib wie in der App (Familienakte: public/wfpdf, Datei-Organizer: src/public/vendor/pdf-lib)
const pfad = ["../public/wfpdf/pdf-lib.min.js", "../src/public/vendor/pdf-lib/pdf-lib.min.js"].map((p) => new URL(p, import.meta.url)).find((u) => existsSync(u));
// in DIESER Welt laden (nicht vm): pdf-lib prüft Uint8Array und Arrays mit instanceof
globalThis.self ??= globalThis; new Function(readFileSync(pfad, "utf8"))();
const L = globalThis.PDFLib; const { PDFDocument, PDFName } = L; const U8 = Uint8Array;

// Erfundener Scan: 70 Seiten, je Seite ein „Bild“ (Zufallsbytes, 200 KB); gemeinsam = EIN Ressourcen-Verzeichnis mit allen Bildern (Scanner-Art)
const SEITEN = 70, BILD = 200_000;
let saat = 7; const zufall = (n) => { const b = new U8(n); for (let i = 0; i < n; i++) { saat = (saat * 1103515245 + 12345) >>> 0; b[i] = saat >>> 24; } return b; };
async function scan({ gemeinsam, gepackt }) {
  const doc = await PDFDocument.create(); const ctx = doc.context; const bilder = [];
  for (let i = 0; i < SEITEN; i++) bilder.push(ctx.register(ctx.stream(zufall(BILD), { Type: "XObject", Subtype: "Image", Width: 500, Height: 133, ColorSpace: "DeviceRGB", BitsPerComponent: 8 })));
  let gem = null;
  if (gemeinsam) { const x = ctx.obj({}); bilder.forEach((r, i) => x.set(PDFName.of(`Im${i}`), r)); gem = ctx.register(ctx.obj({ XObject: x })); }
  for (let i = 0; i < SEITEN; i++) {
    const p = doc.addPage([595, 842]);
    const inhalt = `q 595 0 0 842 0 0 cm /Im${i} Do Q`;
    p.node.set(PDFName.of("Contents"), ctx.register(gepackt ? ctx.flateStream(inhalt) : ctx.stream(inhalt)));
    if (gemeinsam) p.node.set(PDFName.of("Resources"), gem);
    else { const x = ctx.obj({}); x.set(PDFName.of(`Im${i}`), bilder[i]); p.node.set(PDFName.of("Resources"), ctx.obj({ XObject: x })); }
  }
  return doc.save();
}
// 35 Briefe zu je 2 Seiten (wie Klaus' 71-Seiten-Scan mit 36 Briefen)
const teile = []; for (let i = 0; i < SEITEN; i += 2) teile.push([i, i + 1]);
async function zerlegen(bytes) {
  const out = []; const t0 = Date.now();
  await stapelZerlegen(bytes, teile, L, {}, "Probe", (b, i) => { out[i] = b; });
  return { out, ms: Date.now() - t0, summe: out.reduce((a, b) => a + b.length, 0) };
}
// Welche Bild-Namen trägt die Seite j eines Teils (nach dem Kopieren)?
async function bildNamen(b) {
  const d = await PDFDocument.load(b); const ctx = d.context;
  return d.getPages().map((p) => { const r = ctx.lookup(p.node.get(PDFName.of("Resources"))); const x = r && ctx.lookup(r.get(PDFName.of("XObject"))); return x ? x.keys().map((k) => k.toString()).sort() : []; });
}

for (const gepackt of [false, true]) {
  const art = gepackt ? "gepackter Inhalt (Flate)" : "ungepackter Inhalt";
  const quelle = await scan({ gemeinsam: true, gepackt }); const vorher = quelle.slice();
  const { out, summe } = await zerlegen(quelle);
  soll(`Scan mit gemeinsamem Ressourcen-Verzeichnis, ${art}: 35 Briefe zusammen höchstens 1,2 × Original (${(summe / 1e6).toFixed(1)} MB bei ${(quelle.length / 1e6).toFixed(1)} MB)`, summe <= quelle.length * 1.2, `${summe} B`);
  const groesster = Math.max(...out.map((b) => b.length));
  soll(`${art}: jeder Brief etwa so groß wie seine 2 Seiten (größter ${(groesster / 1e3).toFixed(0)} KB, Seiten-Anteil ${(2 * BILD / 1e3).toFixed(0)} KB)`, groesster <= 2 * BILD * 1.3, `${groesster} B`);
  const namen = await bildNamen(out[5]);
  soll(`${art}: Brief 6 trägt genau seine Bilder (Im10, Im11)`, JSON.stringify(namen) === JSON.stringify([["/Im10"], ["/Im11"]]), JSON.stringify(namen).slice(0, 120));
  soll(`${art}: Original bleibt Byte für Byte`, vorher.length === quelle.length && vorher.every((x, i) => x === quelle[i]));
}
{
  const quelle = await scan({ gemeinsam: false, gepackt: false });
  const { summe } = await zerlegen(quelle);
  soll("Scan mit eigenen Ressourcen je Seite: unverändert schlank", summe <= quelle.length * 1.2, `${summe} B`);
}

// Restzeit: Lesen fertig, Speichern kostet je Brief 60 s (gestellte Uhr) – „Rest ≈“ zählt das Speichern mit und wird kleiner
{
  let uhr = 0; const jetzt = () => uhr; const zeilen = [];
  const datei = (n) => new File([n], n, { type: "application/pdf" });
  const BRIEFE = 30, S = 60;
  const d = {
    stapelAbbrechen: () => undefined, stapelVergessen: async () => undefined,
    stapelLesen: async (f, cb) => { for (let s = 1; s <= S; s++) { cb?.(`Seite ${s} von ${S}`, { seite: s, n: S, briefe: 1 }); uhr += 5000; } return { seiten: Array.from({ length: S }, () => ({ zeilen: [{ text: "Text", y: 10 }] })), vorschlag: { schnitte: new Map(Array.from({ length: BRIEFE - 1 }, (_, i) => [2 * (i + 1), "neuer Brief"])), weg: new Set() }, wegGrund: {} }; },
    stapelTeilen: async (f, _a, t, name, _d, jeTeil) => { for (let i = 0; i < t.length; i++) await jeTeil(datei(name(i + 1, t.length)), i); return []; },
  };
  let st = null;
  const nl = nachtlauf({ dienste: d, speicher: { lesen: () => st, schreiben: (x) => { st = x ? JSON.parse(JSON.stringify(x)) : null; } }, name: "Lauf", jetzt,
    vorgang: (m) => zeilen.push(m), uebergeben: async (q, t) => t.map((_, i) => `${q.name}#${i}`),
    uebergebenEinzeln: async (q, t, k) => { uhr += 60000; return `${q.name}#${k}`; } });
  const unterwegs = [];
  const lesen2 = [];
  const ab = nl.hoeren((s) => { if (s?.aktuell?.speichern && s.nr === 1) unterwegs.push({ k: s.aktuell.speichern.k, rest: s.restMs }); if (s?.nr === 2 && !s.aktuell?.speichern && s.aktuell?.seite === 30) lesen2.push(s.restMs); });
  await nl.starten(["a.pdf", "b.pdf", "c.pdf"].map((n) => ({ key: n, name: n, file: datei(n) })));
  ab();
  const mit = unterwegs.filter((x) => x.rest);
  const fruehe = mit.find((x) => x.k === 5), spaete = mit.find((x) => x.k === 25);
  // Datei 1, nach 5 Briefen: 25 Briefe × 60 s hier + 2 Dateien × (60 S × 5 s + 30 × 60 s) ≈ 25 + 70 = 95 min
  soll("Beim Speichern zählt die Restzeit die Briefe mit (nach 5 von 30 Briefen ≈ 95 min, nicht nur die Lesezeit ≈ 10 min)", !!fruehe && fruehe.rest >= 80 * 60000 && fruehe.rest <= 110 * 60000, JSON.stringify(fruehe));
  soll("„Rest ≈“ wird beim Speichern kleiner (nach 25 Briefen um rund 20 min weniger als nach 5)", !!fruehe && !!spaete && fruehe.rest - spaete.rest >= 15 * 60000, JSON.stringify({ fruehe, spaete }));
  const s = nl.stand();
  soll("Zeit je Brief gemerkt (gleitendes Mittel ≈ 60 s), Briefe je Datei gemerkt", Math.abs((s.msBrief || 0) - 60000) < 2000 && JSON.stringify(s.briefeJeDatei) === "[30,30,30]", JSON.stringify({ ms: s.msBrief, b: s.briefeJeDatei }));
  soll("Lesezeit je Seite bleibt ohne Speicherzeit (≈ 5 s)", Math.abs((s.msSeite || 0) - 5000) < 1500, `${s.msSeite}`);
  // Datei 2, Seite 30: 31 Seiten × 5 s + 30 Briefe × 60 s + Datei 3 (5 min Lesen + 30 min Speichern) ≈ 68 min (alter Stand: nur Lesen ≈ 8 min)
  const r2 = lesen2.at(-1);
  soll("Beim Lesen der nächsten Datei steht in der Restzeit auch das Speichern (≈ 68 min statt nur Lesezeit ≈ 8 min)", !!r2 && r2 >= 55 * 60000 && r2 <= 80 * 60000, `${r2}`);
}

console.log(`\n${gruen} grün, ${rot} rot`);
if (rot) process.exit(1);
