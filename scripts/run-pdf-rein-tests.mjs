// 2.28.136 (Datenschutz): was die Akte an PDFs schreibt oder hinausgibt, trägt keine gelöschten Seiten, alten Feldinhalte oder Notizen mehr.
// Gemessen an den Bytes: Ströme entpackt, nach einem Wort gesucht, das nur auf der entfernten Seite bzw. im alten Feld stand. Alles erfunden.
// Gegenprobe: `--gegenprobe` = pdf-lib ohne den Baustein (Stand bis 2.28.135), dann rot.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import zlib from "node:zlib";
const GEGEN = process.argv.includes("--gegenprobe"), fenster = { PDFLib: null };
if (GEGEN) globalThis.__fremdeSeitenAlt = true; // alter Stand auch im Stapel-Paket: sonst räumt dessen eigener Schritt die Reste weg
const skript = (d) => new Function("window", "self", "globalThis", "document", readFileSync(new URL(`../${d}`, import.meta.url), "utf8"));
skript("public/wfpdf/pdf-lib.min.js").call(fenster, fenster, fenster, fenster); const L = fenster.PDFLib || globalThis.PDFLib;
// Der Baustein hängt sich beim Laden selbst ein; die Gegenprobe lädt ihn darum gar nicht.
if (!GEGEN) skript("public/apps/wfpdf-pro/pro-pdf-rein.js")(fenster, fenster, fenster); const Rein = fenster.WFPPdfRein;
let fehler = 0; if (Rein) Rein.melden = (grund) => { fehler++; console.error("gemeldet:", grund); };
if (!GEGEN) assert.ok(Rein.speichernUmhuellen(L));
globalThis.window = fenster; fenster.WFP = {}; globalThis.PDFLib = L;
new Function("window", readFileSync(new URL("../public/wfpdf/export.js", import.meta.url), "utf8"))(fenster);
const { stapelZerlegen } = await import("../stapel-werkzeug/kern/index.ts"), { seitenZusammenfuegen } = await import("../stapel-werkzeug/kern/zusammen.ts"), { lesbareKopie } = await import("../stapel-werkzeug/kern/lesbar.ts");

const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
// ohne den Baustein gebaut, wie eine alte Datei
const rohSpeichern = async (d) => new Uint8Array(await (L.PDFDocument.prototype.save.__kern || L.PDFDocument.prototype.save).call(d, { useObjectStreams: false }));
async function bau({ link = 0, feld = 0 } = {}) {
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), a = d.addPage([300, 300]), b = d.addPage([300, 300]);
  a.drawText("APFELSAFT", { x: 20, y: 250, font: f, size: 14 }); b.drawText("ZEBRAKUCHEN", { x: 20, y: 250, font: f, size: 14 }); b.drawImage(await d.embedPng(PNG), { x: 20, y: 50, width: 90, height: 90 });
  if (link) { const an = d.context.register(d.context.obj({ Type: "Annot", Subtype: "Link", Rect: [20, 240, 120, 270], Border: [0, 0, 0], Dest: [b.ref, "Fit"] })); a.node.set(L.PDFName.of("Annots"), d.context.obj([an])); }
  if (feld) { const t = d.getForm().createTextField("Name"); t.addToPage(a, { x: 20, y: 20, width: 80, height: 20 }); t.addToPage(b, { x: 20, y: 20, width: 80, height: 20 }); }
  return rohSpeichern(d);
}
function inhalt(bytes) {
  const b = Buffer.from(bytes), roh = b.toString("latin1"); let t = roh;
  for (const m of roh.matchAll(/stream\r?\n/g)) { const i = m.index + m[0].length, e = roh.indexOf("endstream", i); if (e < 0) continue; try { t += `\n${zlib.inflateSync(b.subarray(i, e), { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString("latin1")}`; } catch { /* nicht gepackt */ } }
  return t;
}
const steht = (bytes, wort) => { const t = inhalt(bytes), gross = t.toUpperCase(), hex = Buffer.from(wort).toString("hex").toUpperCase(), hex16 = [...wort].map((c) => c.charCodeAt(0).toString(16).padStart(4, "0")).join("").toUpperCase(); return t.includes(wort) || gross.includes(hex) || gross.includes(hex16); };
const bild = (bytes) => /\/Subtype\s*\/Image/.test(inhalt(bytes));
const rein = async (bytes, seiten, wo) => { assert.equal((await L.PDFDocument.load(bytes)).getPageCount(), seiten, `${wo}: Seiten`); assert.ok(steht(bytes, "APFELSAFT"), `${wo}: die behaltene Seite fehlt`); assert.ok(!steht(bytes, "ZEBRAKUCHEN"), `${wo}: Text der entfernten Seite steht noch in der Datei`); assert.ok(!bild(bytes), `${wo}: Bild der entfernten Seite steht noch in der Datei`); };
let gruen = 0, rot = 0;
const fall = async (name, f) => { try { await f(); gruen++; console.log(`🟢 ${name}`); } catch (e) { rot++; console.log(`🔴 ${name} – ${String(e.message).split("\n")[0]}`); } };
const immer = (name, f) => (GEGEN ? undefined : fall(name, f)); // gilt im alten wie im neuen Stand

for (const [art, wahl] of [["interner Link", { link: 1 }], ["Formularfeld auf beiden Seiten", { feld: 1 }]]) {
  const q = await bau(wahl);
  await fall(`${art}: Stapel trennen`, async () => { const [b1] = await stapelZerlegen(q, [[0], [1]], L); await rein(b1, 1, "Brief 1"); });
  await fall(`${art}: Seite im Stapel weglassen`, async () => { const [b1] = await stapelZerlegen(q, [[0]], L); await rein(b1, 1, "ohne Seite 2"); });
  await fall(`${art}: Zusammenführen nur mit Seite 1`, async () => rein(await seitenZusammenfuegen({ q }, [{ qKey: "q", seite: 0, name: "q" }], L), 1, "Zusammenführen"));
  await fall(`${art}: Workflow PDF aufteilen`, async () => { const n = await L.PDFDocument.create(), ql = await L.PDFDocument.load(q); n.addPage((await n.copyPages(ql, [0]))[0]); await rein(await n.save(), 1, "Teil 1"); });
}
await fall("Dokumentansicht: Seite gelöscht (Seitenobjekte bleiben, eine fällt weg)", async () => { const d = await L.PDFDocument.load(await bau(), { updateMetadata: false }), s = d.getPages(); d.removePage(1); d.removePage(0); d.addPage(s[0]); await rein(await d.save({ useObjectStreams: false }), 1, "Seite löschen"); });

// Eine Datei, die schon Reste trägt (vor dieser Fassung abgelegt)
const alteDatei = async () => { const d = await L.PDFDocument.load(await bau(), { updateMetadata: false }); d.removePage(1); return rohSpeichern(d); };
await fall("Alte Datei: lesbare Kopie, Mappe und Vorgang daraus sind rein", async () => {
  const alt = await alteDatei(); assert.ok(steht(alt, "ZEBRAKUCHEN"), "Voraussetzung: die alte Datei trägt Reste");
  await rein(await lesbareKopie(alt, { titel: "Probe", absender: "", datum: null, programm: "Probe" }, [null], L, "Probe"), 1, "lesbare Kopie");
});
await immer("Alte Datei beim Weitergeben: Kopie rein, zweimal gleich, Vorlage unverändert; ohne Reste und unterschrieben bleibt alles gleich", async () => {
  const alt = await alteDatei(), vorher = Buffer.from(alt).toString("hex");
  const a = await Rein.bytes(alt, L), b = await Rein.bytes(alt, L);
  assert.ok(a.geaendert); await rein(a.bytes, 1, "Weitergabe"); assert.deepEqual(Buffer.from(a.bytes), Buffer.from(b.bytes), "zwei Weitergaben ergeben verschiedene Dateien"); assert.equal(Buffer.from(alt).toString("hex"), vorher, "Original verändert");
  const sauber = await bau(); assert.equal((await Rein.bytes(sauber, L)).bytes, sauber);
  const u = await L.PDFDocument.load(await bau(), { updateMetadata: false }); u.context.register(u.context.obj({ Type: "Sig", ByteRange: [0, 1, 2, 3], Contents: "x" })); u.catalog.set(L.PDFName.of("Probe"), u.context.enumerateIndirectObjects().at(-1)[0]); u.removePage(1);
  const unterschrieben = await rohSpeichern(u), r = await Rein.bytes(unterschrieben, L); assert.equal(r.bytes, unterschrieben, "unterschriebene Datei verändert"); assert.equal(r.grund, "unterschrieben"); assert.ok(r.verdacht);
});

// Pflicht (2.28.138): was so in die Akte kam und nie geändert wurde, geht Byte für Byte so hinaus
await immer("Original byte-gleich: eigene Datei mit losem Kleinkram, fremde Datei mit gelöschter Seite, angehängte Änderungen", async () => {
  const lose = async (hersteller) => { const d = await L.PDFDocument.load(await bau(), { updateMetadata: false }); if (hersteller) { d.setProducer(hersteller); d.setCreator(hersteller); } d.context.register(d.context.obj({ Nichts: [1, 2, 3] })); return rohSpeichern(d); };
  const eigen = await lose("Datei-Organizer · Stapel getrennt"), r = await Rein.bytes(eigen, L);
  assert.equal(r.bytes, eigen, "eigene, nie geänderte Datei umgeschrieben"); assert.equal(r.verdacht, false);
  // Gegenprobe: steckt in dem losen Teil Text, der sonst nirgends steht, wird die Kopie neu geschrieben
  const d = await L.PDFDocument.load(eigen, { updateMetadata: false }); d.context.register(d.context.flateStream("BT (KAKTUSFEIGE) Tj ET")); const mitText = await rohSpeichern(d), m = await Rein.bytes(mitText, L);
  assert.ok(m.geaendert && m.bytes !== mitText, "loser Text geht mit hinaus"); assert.ok(steht(mitText, "KAKTUSFEIGE") && !steht(m.bytes, "KAKTUSFEIGE"), "loser Text steht noch darin");
  // fremd: pdf-lib schreibt immer seine Kennung in die zweite Zeile; ein anderes Programm nicht
  const alt = await alteDatei(), text = Buffer.from(alt).toString("latin1"), fremd = new Uint8Array(Buffer.from(text.replace(/^(%PDF-1\.\d\n)%[\s\S]{4}/, "$1%abcd").replace(/pdf-lib/g, "anderes").replace(/7064662D6C6962/gi, "616E6465726573").replace(/007000640066002D006C00690062/gi, "0061006E00640065007200650073"), "latin1"));
  const f = await Rein.bytes(fremd, L); assert.equal(f.bytes, fremd, "fremde Datei umgeschrieben");
  const an = new Uint8Array(Buffer.concat([Buffer.from(fremd), Buffer.from("\n5 0 obj\n<</Neu 1>>\nendobj\nxref\n0 0\ntrailer\n<</Root 1 0 R /Prev 10>>\nstartxref\n"), Buffer.from(String(fremd.length + 30)), Buffer.from("\n%%EOF\n")]));
  assert.equal((await Rein.bytes(an, L)).bytes, an, "Datei mit angehängten Änderungen umgeschrieben");
});

// Ausfüllen: der alte Inhalt eines Formularfelds steht in keiner Ausgabe mehr
const formular = async () => { const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), p = d.addPage([300, 300]); p.drawText("APFELSAFT", { x: 20, y: 250, font: f, size: 14 }); const t = d.getForm().createTextField("Name"); t.setText("ZEBRAKUCHEN"); t.addToPage(p, { x: 20, y: 120, width: 200, height: 20 }); return rohSpeichern(d); };
for (const [modus, name] of [["vorlage", "Leere ausfüllbare Vorlage"], ["fest", "Festes PDF"], ["ausfuellbar", "Ausfüllbares PDF"]]) await fall(`Ausfüllen › ${name}: alter Feldinhalt ist weg`, async () => {
  const q = await formular(); assert.ok(steht(q, "ZEBRAKUCHEN"));
  const doc = { name: "Probe", pages: [{ w: 300, h: 300, t: [1, 0, 0, -1, 0, 300] }], fields: [{ id: "a", page: 0, type: "text", label: "Name", x: 7, y: 53, w: 66, h: 7, value: "BIRNENMUS", size: 10 }] };
  const r = await fenster.WFP.Export.exportieren(doc, q, modus), b = new Uint8Array(r.bytes || r);
  await rein(b, 1, name); assert.equal(steht(b, "BIRNENMUS"), modus !== "vorlage", `${name}: neuer Eintrag`);
});
await immer("Schriften und Felder bleiben: ausfüllbare PDF lässt sich danach öffnen und ausfüllen", async () => {
  const q = await formular(), doc = { name: "Probe", pages: [{ w: 300, h: 300, t: [1, 0, 0, -1, 0, 300] }], fields: [{ id: "a", page: 0, type: "text", label: "Name", x: 7, y: 53, w: 66, h: 7, value: "BIRNENMUS", size: 10 }] };
  const r = await fenster.WFP.Export.exportieren(doc, q, "ausfuellbar"), d = await L.PDFDocument.load(r.bytes || r), felder = d.getForm().getFields();
  assert.equal(felder.length, 1); felder[0].setText("KIRSCHTORTE"); assert.ok(steht(await d.save({ useObjectStreams: false }), "KIRSCHTORTE")); assert.equal(fehler, 0, "Aufräumen meldete einen Fehler");
});
// Doppel-Erkennung: derselbe Brief, einmal vor und einmal nach dem Bereinigen (Feld `bereinigtVon` im Index des Organizers und am Dokument)
if (GEGEN) globalThis.__bereinigtVonAlt = true;
const { organizerGegenstueck, bereinigtVonLesen } = await import("../lib/organizer-aktualisieren.ts"), { organizerUebernahme, organizerSchluessel } = await import("../lib/organizer-uebernahme.ts"), { abgleichPlanen } = await import("../lib/abgleich.ts");
const S1 = "a".repeat(64), S2 = "b".repeat(64), dok = (x) => ({ id: "d1", originalName: "alt.pdf", sizeBytes: 9, checksum: S1, ...x });
await fall("Annahme aus dem Organizer: bereinigte Kopie und alter Brief sind dieselbe Unterlage – in beide Richtungen", async () => {
  assert.equal(organizerGegenstueck([dok()], { checksum: S2, bereinigtVon: S1, name: "neu.pdf", size: 5 })?.wie, "pruefsumme");
  assert.equal(organizerGegenstueck([dok({ checksum: S2, bereinigtVon: S1 })], { checksum: S1, name: "neu.pdf", size: 5 })?.wie, "pruefsumme");
});
await immer("Anderer Brief bleibt ein anderer; unbrauchbare Angaben zählen nicht; der Index reicht das Feld durch", async () => {
  assert.equal(organizerGegenstueck([dok()], { checksum: S2, bereinigtVon: "c".repeat(64), name: "neu.pdf", size: 5 }), null);
  assert.equal(organizerGegenstueck([dok({ checksum: null, bereinigtVon: null })], { checksum: S2, name: "neu.pdf", size: 5 }), null);
  assert.equal(bereinigtVonLesen("../x"), undefined); assert.equal(bereinigtVonLesen(S1.toUpperCase()), S1);
  const datei = { name: "Brief.pdf", size: 5 }, eintrag = { pfad: "Brief.pdf", name: "Brief.pdf", groesse: 5, kategorie: "Wohnen", schriftstueck: "Rechnung", absender: "Muster GmbH", sicherheit: { kategorie: "von dir" }, bereinigtVon: S1 };
  const u = organizerUebernahme(JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [eintrag] }), [datei], ["Wohnen"]), v = u.vorschlaege.get(organizerSchluessel(datei));
  assert.ok(v?.fertig, JSON.stringify(u.grund || v?.offen || u)); assert.equal(v.fertig.bereinigtVon, S1);
});
await immer("Fingerabdruck-Liste der Akte trägt `bereinigtVon` je Eintrag, wenn bekannt; Fassung bleibt 1", async () => {
  const { fingerabdruckEintraege, fingerabdruckListe } = await import("../lib/fingerabdruecke.ts"), e = fingerabdruckEintraege([{ sha256: S2, bereinigtVon: S1.toUpperCase() }, { sha256: "c".repeat(64), bereinigtVon: "kaputt" }]);
  assert.equal(fingerabdruckListe("G", e).fassung, 1); assert.deepEqual(e.map((x) => x.bereinigtVon), [S1, undefined]); assert.ok(!("bereinigtVon" in e[1]));
});
await immer("Abgleich zwischen Geräten: hier bereinigt, dort unverändert – kein zweiter Eintrag", async () => {
  const akte = (d) => ({ documents: [d], records: [], relations: [], auditLog: [] });
  const p = abgleichPlanen(akte(dok({ id: "hier", checksum: S2, bereinigtVon: S1 })), akte(dok({ id: "dort" }))); assert.ok(p.liste.some((z) => z.art === "gleich-datei"), JSON.stringify(p.liste));
});
console.log(`PDF ohne Reste: ${gruen} grün · ${rot} rot${GEGEN ? " (Gegenprobe, erwartet rot)" : ""}`);
process.exit(GEGEN ? (gruen ? 0 : 1) : rot ? 1 : 0);
