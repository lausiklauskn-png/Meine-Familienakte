// 2.28.146 Seiten im Dokument ordnen: Rechnung (lib/pdf-seiten.ts) und Speichern (dokumentSeitenOrdnen/-Zurueck in app/local-vault.ts) mit echtem pdf-lib und echtem Speichercode.
// Wichtigster Fall: hartes Ende an jeder schreibenden Stelle – Datei, Text und Register passen danach immer zusammen. Alle Inhalte erfunden.
// Gegenprobe (--gegenprobe): der neue Text wird über den alten geschrieben, bevor das Register umgestellt ist – muss rot werden.
import assert from "node:assert/strict"; import { createHash } from "node:crypto"; import { readFileSync } from "node:fs";
import { fs } from "./_akte-im-speicher.mjs";
const summe = (b) => createHash("sha256").update(b).digest("hex"), GEGEN = process.argv.includes("--gegenprobe"); if (GEGEN) globalThis.__seitenTextUeberschreibt = true;
const T = { schritt: 0, endeBei: Infinity, tresor: new Map() }, tot = globalThis.akteSchreibt = () => ++T.schritt >= T.endeBei;
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { FamilienakteTresor: { zustand: async () => ({ status: "offen", id: "tresor-a" }),
  speichern: async (a) => { if (tot()) throw new Error("TOT"); const bytes = Buffer.from(a.data, "base64"), sha256 = summe(bytes), entryId = `e-${summe(Buffer.from(JSON.stringify([a.documentId, a.name, sha256]))).slice(0, 36)}`; T.tresor.set(entryId, bytes); return { vaultId: a.vaultId, entryId, sha256, size: bytes.length }; },
  lesen: async (a) => { if (T.schritt >= T.endeBei) throw new Error("TOT"); const b = T.tresor.get(a.entryId); if (!b) throw new Error("fehlt"); return { data: b.toString("base64") }; } } } };
const vault = await import("../app/local-vault.ts"), P = await import("../lib/pdf-seiten.ts"), F = await import("../lib/seitenfolge.ts"), { readIndex, writeIndex } = vault.vaultInternalsForTests;
const fenster = { PDFLib: null }, skript = (d) => new Function("window", "self", "globalThis", "document", readFileSync(new URL(`../${d}`, import.meta.url), "utf8")); skript("public/wfpdf/pdf-lib.min.js").call(fenster, fenster, fenster, fenster); const L = fenster.PDFLib || globalThis.PDFLib; skript("public/apps/wfpdf-pro/pro-pdf-rein.js")(fenster, fenster, fenster); assert.ok(fenster.WFPPdfRein.speichernUmhuellen(L));
let gruen = 0, rot = 0; const probe = async (n, f) => { try { const x = await f(); console.log(`🟢 ${n}${x ? ` – ${x}` : ""}`); gruen++; } catch (e) { console.log(`🔴 ${n}: ${String(e.stack).slice(0, 600)}`); rot++; } };
/** Seiten mit eigener Breite 201, 202 … – so ist jede wiederzuerkennen. `erbt` = Maße stehen nur am Seitenbaum. */
async function bau(n, { feld = false, sig = "", erbt = false } = {}) {
  const d = await L.PDFDocument.create(), f = await d.embedFont("Helvetica"); for (let i = 1; i <= n; i++) d.addPage([200 + i, 300]).drawText(`Erfundene Seite ${i}`, { x: 20, y: 200, size: 12, font: f });
  if (feld) { const t = d.getForm().createTextField("Name"); t.setText("Muster"); t.addToPage(d.getPage(1), { x: 5, y: 5, width: 60, height: 20 }); }
  if (sig) { const s = d.context.register(d.context.obj({ FT: "Sig", T: L.PDFString.of("U"), ...(sig === "voll" ? { V: d.context.obj({ Type: "Sig" }) } : {}) })); d.catalog.set(L.PDFName.of("AcroForm"), d.context.obj({ Fields: [s] })); }
  if (erbt) { const baum = d.catalog.Pages(); baum.set(L.PDFName.of("Rotate"), d.context.obj(90)); baum.set(L.PDFName.of("MediaBox"), d.context.obj([0, 0, 444, 555])); for (const p of d.getPages()) if (p.getWidth() === 202) p.node.delete(L.PDFName.of("MediaBox")); }
  return new Uint8Array(await d.save());
}
const breiten = async (b) => (await L.PDFDocument.load(b)).getPages().map((p) => p.getWidth()), rechne = (o) => (b) => P.pdfSeitenOrdnen(b, o, L);

await probe("Umkehren und beliebig ordnen: jede Seite einmal, nichts fehlt; Feld samt Wert bleibt an seiner Seite; geerbte Maße und Drehung bleiben", async () => {
  const b = await bau(5, { feld: true }), n = await P.pdfSeitenOrdnen(b, F.umgekehrt(5), L); assert.deepEqual(await breiten(n), [205, 204, 203, 202, 201]); assert.deepEqual(await breiten(await P.pdfSeitenOrdnen(b, [2, 0, 4, 1, 3], L)), [203, 201, 205, 202, 204]);
  const d = await L.PDFDocument.load(n), t = d.getForm().getTextField("Name"); assert.equal(t.getText(), "Muster"); assert.equal(d.getPages().findIndex((p) => p.node.Annots()?.size()), 3, "das Feld liegt auf der Seite, die vorher die zweite war");
  const e = await L.PDFDocument.load(await P.pdfSeitenOrdnen(await bau(3, { erbt: true }), [2, 1, 0], L)); assert.deepEqual(e.getPages().map((p) => [p.getWidth(), p.getRotation().angle]), [[203, 90], [444, 90], [201, 90]]);
  await assert.rejects(P.pdfSeitenOrdnen(b, [0, 1, 2, 3], L)); await assert.rejects(P.pdfSeitenOrdnen(b, [0, 0, 1, 2, 3], L));
});
await probe("Unterschrieben, geschützt, unlesbar, eine Seite: nicht ändern und sagen, warum; ein leeres Unterschriftsfeld stört nicht", async () => {
  const grund = async (b) => { try { await P.pdfZumOrdnen(b, L); return "geht"; } catch (e) { assert.ok(e.message.length > 20); return e.grund; } }, b = await bau(2);
  const mitBereich = Buffer.concat([Buffer.from(b), Buffer.from("\n% /ByteRange [0 10 20 30]\n")]), geschuetzt = Buffer.from(Buffer.from(b).toString("latin1").replace(/trailer\s*<</, "trailer\n<< /Encrypt 1 0 R"), "latin1");
  assert.deepEqual([await grund(await bau(2, { sig: "voll" })), await grund(new Uint8Array(mitBereich)), await grund(await bau(2, { sig: "leer" })), await grund(new TextEncoder().encode("keine PDF")), await grund(await bau(1))], ["unterschrieben", "unterschrieben", "geht", "unlesbar", "eine-seite"]);
  const d = await L.PDFDocument.load(b); d.context.trailerInfo.Encrypt = d.context.register(d.context.obj({ Filter: "Standard" })); assert.equal(await grund(new Uint8Array(await d.save({ useObjectStreams: false }))), "geschuetzt"); void geschuetzt;
});

const SEITEN = ["Seite eins Apfel", "Seite zwei Birne", "Seite drei Kirsche"], LANG = SEITEN.map((s) => `${s} `.repeat(600).trim());
const akte = async ({ tresor = false, lang = false, ohneSeiten = false } = {}) => {
  Object.assign(T, { schritt: 0, endeBei: Infinity, tresor: new Map() }); const f = fs(); await writeIndex(f.root, await readIndex(f.root)); if (tresor) await vault.setProDocumentVault(f.root, "tresor-a"); const text = (lang ? LANG : SEITEN).join(ohneSeiten ? "\n" : "\f"), bytes = await bau(3);
  const d = await vault.saveLocalDocument(f.root, new File([bytes], "Brief.pdf", { type: "application/pdf", lastModified: 1 }), { category: "Archiv", documentDate: "2026-11-01", notes: "FaWoGa: Archiv", titel: "Brief", textAuszug: text.slice(0, 20000), ...(lang ? { volltext: { text, quelle: "eingang" } } : {}) });
  const i = await readIndex(f.root); i.records.push({ id: "FRIST-000001", recordType: "deadline", createdAt: d.addedAt, updatedAt: d.addedAt, status: "offen", source: "Probe", notes: null, data: { title: "Frist", dueAt: "2027-01-15", fristPruefung: { stand: "erkannt", seite: 1 } } }); i.relations.push({ id: "r1", fromType: "deadline", fromId: "FRIST-000001", toType: "document", toId: d.id, relationType: "basiert auf", createdAt: d.addedAt, source: "Probe", notes: null }); await writeIndex(f.root, i);
  return { f, id: d.id, bytes };
};
const stand = async (f, id) => { const i = await readIndex(f.root), d = i.documents.find((x) => x.id === id), datei = new Uint8Array(await (await vault.readLocalDocumentFile(f.root, id)).arrayBuffer()), v = d.volltext ? (await vault.dokumentVolltext(f.root, d))?.text : null;
  return { d, seiten: (await breiten(datei)).map((x) => x - 200).join(""), text: (v ?? d.textAuszug).split("\f").map((t) => 1 + SEITEN.findIndex((s) => t.startsWith(s))).join(""), auszug: d.textAuszug, sha: summe(datei), frist: i.records.find((r) => r.id === "FRIST-000001").data.fristPruefung.seite, i }; };

for (const tresor of [false, true]) for (const lang of [false, true]) await probe(`${tresor ? "Pro-Tresor" : "Aktenordner"}, ${lang ? "langer Text (eigene Datei)" : "kurzer Text"}: Text, Fundstelle und Suche ziehen mit; Rückgängig holt dieselben Bytes; „Original wiederherstellen“ ebenso`, async () => {
  const { f, id, bytes } = await akte({ tresor, lang }), vor = await stand(f, id), r = await vault.dokumentSeitenOrdnen(f.root, id, [2, 0, 1], rechne([2, 0, 1])), n = await stand(f, id);
  assert.deepEqual([n.seiten, n.text, n.frist, n.d.titel, n.d.notes], ["312", "312", 2, "Brief", vor.d.notes]); assert.ok(n.d.original && n.d.checksum === n.sha);
  const r2 = await vault.dokumentSeitenOrdnen(f.root, id, [2, 1, 0], rechne([2, 1, 0])), m = await stand(f, id); assert.deepEqual([m.seiten, m.text, m.frist], ["213", "213", 2]); await vault.dokumentSeitenZurueck(f.root, r2); const m2 = await stand(f, id); assert.deepEqual([m2.seiten, m2.text, m2.sha, m2.frist], ["312", "312", n.sha, 2]);
  await vault.originalWiederherstellen(f.root, id); const o = await stand(f, id); assert.deepEqual([o.seiten, o.text, o.sha, o.frist, o.auszug, o.d.original, o.d.seitenFolge], ["123", "123", summe(bytes), 1, vor.auszug, undefined, undefined]);
  const r3 = await vault.dokumentSeitenOrdnen(f.root, id, [2, 1, 0], rechne([2, 1, 0])); await vault.dokumentSeitenZurueck(f.root, r3); const z = await stand(f, id); assert.deepEqual([z.sha, z.text, z.auszug, z.frist, z.d.original], [vor.sha, "123", vor.auszug, 1, undefined]); await assert.rejects(vault.dokumentSeitenZurueck(f.root, r), /inzwischen geändert/);
});
await probe("Text nicht nach Seiten bekannt: er kommt aus der Textschicht, nie gegen einen viel kürzeren getauscht; Rückgängig bringt den alten Auszug", async () => {
  const { f, id } = await akte({ ohneSeiten: true }), vor = await stand(f, id), r = await vault.dokumentSeitenOrdnen(f.root, id, [2, 1, 0], rechne([2, 1, 0]), SEITEN); assert.equal((await stand(f, id)).text, "321"); await vault.dokumentSeitenZurueck(f.root, r); assert.equal((await stand(f, id)).auszug, vor.auszug);
  await vault.dokumentSeitenOrdnen(f.root, id, [2, 1, 0], rechne([2, 1, 0]), ["a", "b", "c"]); const n = await stand(f, id); assert.deepEqual([n.seiten, n.auszug], ["321", vor.auszug]);
});
for (const tresor of [false, true]) await probe(`${tresor ? "Pro-Tresor" : "Aktenordner"}: hartes Ende an jeder schreibenden Stelle (Ordnen und Rückgängig): Datei, Text und Register passen immer zusammen, der zweite Versuch läuft durch`, async () => {
  const heil = (s, wo) => { assert.equal(s.seiten, s.text, `${wo}: Seiten ${s.seiten}, Text ${s.text}`); assert.equal(s.d.checksum, s.sha, wo); assert.equal(s.frist, s.seiten.indexOf("1") + 1, wo); assert.ok(["123", "321"].includes(s.seiten), wo); return s.seiten; };
  let stellen = 0; const zahl = { alt: 0, neu: 0 };
  for (const richtung of ["hin", "zurueck"]) for (let k = 1; ; k++) {
    const { f, id } = await akte({ tresor, lang: true }), r = richtung === "zurueck" ? await vault.dokumentSeitenOrdnen(f.root, id, [2, 1, 0], rechne([2, 1, 0])) : null, tun = () => r ? vault.dokumentSeitenZurueck(f.root, r) : vault.dokumentSeitenOrdnen(f.root, id, [2, 1, 0], rechne([2, 1, 0]));
    T.endeBei = T.schritt + k; const fertig = await tun().then(() => true, () => false), bis = T.schritt >= T.endeBei; T.endeBei = Infinity; if (!bis) { assert.ok(fertig); break; } stellen++;
    const s = heil(await stand(f, id), `${richtung}, Stelle ${k}`), ziel = r ? "123" : "321"; zahl[s === ziel ? "neu" : "alt"]++; if (s !== ziel) { await tun(); assert.equal(heil(await stand(f, id), `zweiter Versuch ${k}`), ziel); }
  }
  assert.ok(stellen >= 8 && zahl.alt && (tresor || zahl.neu), JSON.stringify({ stellen, zahl })); return `${stellen} Stellen, ${zahl.alt}× alter, ${zahl.neu}× neuer Stand`;
});
await probe("Unterschriebene PDF in der Akte: abgewiesen, Datei und Register unverändert", async () => {
  const f = fs(); await writeIndex(f.root, await readIndex(f.root)); const d = await vault.saveLocalDocument(f.root, new File([await bau(2, { sig: "voll" })], "Vertrag.pdf", { type: "application/pdf" }), { category: "Archiv", documentDate: null, notes: null }), vor = JSON.stringify((await readIndex(f.root)).documents);
  await assert.rejects(vault.dokumentSeitenOrdnen(f.root, d.id, [1, 0], rechne([1, 0])), /unterschrieben/); assert.equal(JSON.stringify((await readIndex(f.root)).documents), vor);
});
console.log(`Seiten ordnen: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
