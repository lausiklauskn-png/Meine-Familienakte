// 2.28.138 (Datenschutz, Funde Private Brain Pro und Datei-Organizer): ein Brief aus einem Stapel enthält nur seine eigenen Seiten – auch nicht unsichtbar über Links,
// Notizen oder die Seitenangabe einer Anmerkung. Gezählt werden die Seitenobjekte in der Datei, gesucht wird der Text der übrigen Seiten in jedem Strom. Alles erfunden.
//   --gegenprobe → alter Stand (`__fremdeSeitenAlt`): ROT
const gegen = process.argv.includes("--gegenprobe"); if (gegen) globalThis.__fremdeSeitenAlt = true;
const { readFileSync, existsSync } = await import("node:fs");
const { stapelZerlegen } = await import("../stapel-werkzeug/kern/index.ts"), { seitenZusammenfuegen } = await import("../stapel-werkzeug/kern/zusammen.ts");
let gruen = 0, rot = 0; const soll = (t, b, mehr) => { if (b) { gruen++; console.log(`🟢 ${t}`); } else { rot++; console.log(`🔴 ${t} – ${JSON.stringify(mehr)}`); } };
const pfad = ["../public/wfpdf/pdf-lib.min.js", "../src/public/vendor/pdf-lib/pdf-lib.min.js"].map((p) => new URL(p, import.meta.url)).find((u) => existsSync(u));
globalThis.self ??= globalThis; new Function(readFileSync(pfad, "utf8"))(); const L = globalThis.PDFLib, { PDFDocument, PDFName, PDFString, StandardFonts } = L, N = (s) => PDFName.of(s);

/** Fünf Seiten; Seite 1 verweist auf Seite 2 (eigener Brief) und auf Seite 5 (Ziel, Sprung, Notizfenster), Seite 3 zurück auf Seite 1; Lesezeichen auf Seite 5. */
async function stapel({ harmlos = false } = {}) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), s = []; for (let i = 1; i <= 5; i++) { const p = d.addPage([595, 842]); p.drawText(`SEITENTEXT_${i}`, { x: 60, y: 700, size: 14, font: f }); s.push(p); }
  if (harmlos) return d.save({ useObjectStreams: false });
  const an = (auf, o) => { const r = d.context.register(d.context.obj({ Type: "Annot", Rect: [60, 600, 200, 620], P: auf.ref, ...o })); auf.node.addAnnot(r); return r; }, ziel = (p) => d.context.obj([p.ref, N("Fit")]);
  an(s[0], { Subtype: "Link", Dest: ziel(s[1]) }); an(s[0], { Subtype: "Link", Dest: ziel(s[4]) }); an(s[0], { Subtype: "Link", A: { S: "GoTo", D: ziel(s[4]) } });
  const notiz = an(s[0], { Subtype: "Text", Contents: PDFString.of("Notiz bleibt") }), fenster = d.context.register(d.context.obj({ Type: "Annot", Subtype: "Popup", Rect: [0, 0, 9, 9], Parent: notiz, P: s[4].ref })); d.context.lookup(notiz).set(N("Popup"), fenster);
  an(s[0], { Subtype: "Link", A: { S: "URI", URI: PDFString.of("https://example.test/") } }); an(s[2], { Subtype: "Link", Dest: ziel(s[0]) });
  const o = d.context.register(d.context.obj({})), e = d.context.register(d.context.obj({ Title: PDFString.of("Seite 5"), Parent: o, Dest: ziel(s[4]) })); const od = d.context.lookup(o); od.set(N("First"), e); od.set(N("Last"), e); od.set(N("Count"), d.context.obj(1)); d.catalog.set(N("Outlines"), o);
  return d.save({ useObjectStreams: false });
}
async function lies(bytes) {
  const d = await PDFDocument.load(bytes); let seiten = 0, text = "";
  for (const [, o] of d.context.enumerateIndirectObjects()) { const x = o.dict || o; if (x.get && String(x.get(N("Type"))) === "/Page") seiten++; if (o instanceof L.PDFRawStream) try { text += Buffer.from(L.decodePDFRawStream(o).decode()).toString("latin1"); } catch { /* Bild */ } }
  const hex = [...text.matchAll(/<([0-9A-Fa-f]{8,})>/g)].map((m) => Buffer.from(m[1], "hex").toString("latin1")).join(" "), p = d.getPages();
  const links = p.map((s) => (s.node.Annots()?.asArray() || []).map((r) => d.context.lookup(r)).map((a) => ({ art: String(a.get(N("Subtype"))), ziel: a.lookup(N("Dest")) ? p.findIndex((y) => y.ref === a.lookup(N("Dest")).get(0)) : null, uri: !!a.lookup(N("A"))?.get(N("URI")), sprung: String(a.lookup(N("A"))?.get(N("S")) || ""), seite: p.findIndex((y) => y.ref === a.get(N("P"))) })));
  return { im: p.length, seiten, texte: [...new Set((text + hex).match(/SEITENTEXT_\d/g) || [])].map((x) => x.slice(-1)).sort().join(""), links, notiz: p.some((s) => (s.node.Annots()?.asArray() || []).some((r) => /Notiz bleibt/.test(String(d.context.lookup(r).get(N("Contents")))))) };
}
const quelle = await stapel(), vorher = Buffer.from(quelle).toString("base64"), teile = [[0, 1], [2, 3], [4]], briefe = await Promise.all((await stapelZerlegen(quelle, teile, L, {}, "Probe")).map(lies));
soll("Jeder Brief hat genau seine Seitenobjekte in der Datei (2, 2, 1)", briefe.map((b) => b.seiten).join() === "2,2,1" && briefe.map((b) => b.im).join() === "2,2,1", briefe.map((b) => [b.im, b.seiten]));
soll("Kein Text einer fremden Seite steckt in einem Brief", briefe.map((b) => b.texte).join() === "12,34,5", briefe.map((b) => b.texte));
{ const l = briefe[0].links[0], tot = l.filter((x) => x.art === "/Link" && x.ziel === null && !x.uri && x.sprung !== "/GoTo").length;
  soll("Der Link auf Seite 2 desselben Briefs führt weiter dorthin, der Web-Link bleibt, die Notiz bleibt, die beiden Sprünge auf Seite 5 sind ohne Ziel", l.some((x) => x.ziel === 1) && l.some((x) => x.uri) && briefe[0].notiz && tot === 2 && l.every((x) => x.seite === 0), l); }
{ const b = await lies(await seitenZusammenfuegen({ a: quelle }, [{ qKey: "a", name: "a", seite: 0 }, { qKey: "a", name: "a", seite: 2 }], L, "Probe")); soll("Zusammenführen von Seite 1 und 3: genau zwei Seitenobjekte, kein fremder Text", b.seiten === 2 && b.im === 2 && b.texte === "13", b); }
{ const q = await stapel({ harmlos: true }), zeilen = (s) => [{ text: `Zeile ${s}`, x: 10, y: 10, w: 30, h: 3 }], [b] = await stapelZerlegen(q, [[1, 2]], L, {}, "Probe", undefined, zeilen), x = await lies(b); soll("Ohne Verweise unverändert: Seiten, Text und unsichtbare Textschicht da", x.seiten === 2 && x.texte === "23" && (await PDFDocument.load(b)).getPageCount() === 2, x); }
soll("Der Stapel selbst bleibt Byte für Byte", Buffer.from(quelle).toString("base64") === vorher);
console.log(`\nBriefe nur mit eigenen Seiten: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
