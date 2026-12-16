// 2.28.122 (HS4): voller Text je Dokument – Form, Seitenbereiche, Lesen nur bei passender Kennung, wer wen ersetzt.
import assert from "node:assert/strict";
const { volltextBauen, volltextLesen, seitenText, volltextNoetig, volltextErsetzt, seitenBereiche, suchWoerter, VOLLTEXT_MAX } = await import("../lib/volltext.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };

const seiten = Array.from({ length: 100 }, (_, i) => `Seite ${i + 1} von 100\n${"Text ".repeat(300)}${i === 99 ? "\nZeugnis Fernwärme 4711" : ""}`);
const v = volltextBauen("doc-1", seiten.join("\f"), "organizer", "2026-12-16T10:00:00.000Z");
assert.equal(v.seiten.length, 100);
assert.match(seitenText(v, 100), /Zeugnis Fernwärme 4711/);
assert.doesNotMatch(seitenText(v, 99), /Zeugnis/);
assert.equal(seitenText(v, 101), "");
gruen("100 Seiten: Seitenbereiche aus dem Seitenvorschub, Text von Seite 100 an seiner Stelle");

const json = JSON.stringify(v);
assert.deepEqual(volltextLesen(json, "doc-1"), v);
assert.equal(volltextLesen(json, "doc-2"), null, "fremde Kennung");
assert.equal(volltextLesen("{kaputt", "doc-1"), null);
assert.equal(volltextLesen(JSON.stringify({ ...v, seiten: [[0, v.text.length + 5]] }), "doc-1"), null, "Seitenbereich über das Ende");
assert.equal(volltextLesen(JSON.stringify({ ...v, quelle: "irgendwas" }), "doc-1"), null);
gruen("Lesen nur bei passender Kennung und gültiger Form (Gegenproben: fremde Kennung, kaputt, Bereich über das Ende, fremde Quelle → null)");

assert.equal(volltextNoetig("a".repeat(20001), 20000), true);
assert.equal(volltextNoetig("a".repeat(20000), 20000), false, "passt in den Auszug");
assert.equal(volltextNoetig("", 20000), false);
assert.equal(volltextBauen("d", "x".repeat(VOLLTEXT_MAX + 10), "eingang").text.length, VOLLTEXT_MAX);
assert.deepEqual(seitenBereiche("ohne Seiten"), [[0, 11]]);
gruen("eigene Datei nur, wenn länger als der Auszug; Obergrenze; ohne Seitenvorschub eine Seite");

assert.equal(volltextErsetzt(null, { quelle: "eingang", zeichen: 5 }), true);
assert.equal(volltextErsetzt({ quelle: "organizer", zeichen: 100 }, { quelle: "genau", zeichen: 50 }), true, "Genau ersetzt immer");
assert.equal(volltextErsetzt({ quelle: "genau", zeichen: 50 }, { quelle: "organizer", zeichen: 500 }), false, "nach Genau ersetzt nur Genau");
assert.equal(volltextErsetzt({ quelle: "eingang", zeichen: 500 }, { quelle: "stapel", zeichen: 100 }), false, "kürzer ersetzt nicht");
assert.equal(volltextErsetzt({ quelle: "eingang", zeichen: 100 }, { quelle: "stapel", zeichen: 500 }), true);
gruen("Ersetzen: Genau immer, danach nur Genau; sonst nur ein längerer Text");


// Speicher (Aktenordner ohne Pro-Tresor): Ablegen, Aussortieren/Zurückholen behalten den Text, endgültig Löschen entfernt ihn; Genau ersetzt.
const notFound = (name) => new DOMException(`Nicht gefunden: ${name}`, "NotFoundError");
class MemoryFileHandle {
  kind = "file";
  data = new Uint8Array();
  constructor(name) { this.name = name; }
  async getFile() { return new File([this.data], this.name, { type: this.name.endsWith(".json") ? "application/json" : "application/octet-stream" }); }
  async createWritable() {
    return {
      write: async (value) => {
        const blob = typeof value === "string" ? new Blob([value]) : value instanceof Blob ? value : new Blob([value]);
        this.data = new Uint8Array(await blob.arrayBuffer());
      },
      close: async () => {},
    };
  }
}
class MemoryDirectoryHandle {
  kind = "directory";
  entries = new Map();
  constructor(name) { this.name = name; }
  async queryPermission() { return "granted"; }
  async requestPermission() { return "granted"; }
  async isSameEntry(other) { return this === other; }
  async getDirectoryHandle(name, options = {}) {
    const existing = this.entries.get(name);
    if (existing?.kind === "directory") return existing;
    if (existing || !options.create) throw notFound(name);
    const directory = new MemoryDirectoryHandle(name);
    this.entries.set(name, directory);
    return directory;
  }
  async getFileHandle(name, options = {}) {
    const existing = this.entries.get(name);
    if (existing?.kind === "file") return existing;
    if (existing || !options.create) throw notFound(name);
    const file = new MemoryFileHandle(name);
    this.entries.set(name, file);
    return file;
  }
  async removeEntry(name, options = {}) {
    const existing = this.entries.get(name);
    if (!existing) throw notFound(name);
    if (existing.kind === "directory" && existing.entries.size && !options.recursive) throw new DOMException("Ordner nicht leer", "InvalidModificationError");
    this.entries.delete(name);
  }
  async *values() { yield* this.entries.values(); }
}
const V = await import("../app/local-vault.ts");
{
  const h = new MemoryDirectoryHandle("A");
  const text = seiten.join("\f");
  const pdf = new File([new Uint8Array([37, 80, 68, 70, 10])], "Jahresabrechnung.pdf", { type: "application/pdf" });
  const d = await V.saveLocalDocument(h, pdf, { category: "Wohnen", documentDate: null, notes: null, textAuszug: text.slice(0, 20000), volltext: { text, quelle: "organizer" } });
  assert.match(d.volltext.pfad, /\/01_Dokumente\/Volltext\/.+\.json$/);
  assert.match(seitenText(await V.dokumentVolltext(h, d), 100), /Zeugnis Fernwärme 4711/);
  // kurzer Text: keine eigene Datei (der Auszug ist der ganze Text)
  const k = await V.saveLocalDocument(h, new File([new Uint8Array([1, 2, 3])], "Zettel.pdf", { type: "application/pdf" }), { category: "Wohnen", documentDate: null, notes: null, textAuszug: "kurz", volltext: { text: "kurz", quelle: "eingang" } });
  assert.equal(k.volltext, undefined);
  gruen("Ablegen: langer Text als Datei (01_Dokumente/Volltext/<Kennung>.json, Seite 100 lesbar); kurzer Text ohne eigene Datei");

  await V.dokumenteAussortieren(h, [d.id]);
  let jetzt = (await V.readLocalVaultData(h)).documents.find((x) => x.id === d.id);
  assert.ok((await V.dokumentVolltext(h, jetzt))?.text.includes("Zeugnis"), "aussortiert: Text bleibt");
  await V.dokumenteZurueckholen(h, [d.id]);
  jetzt = (await V.readLocalVaultData(h)).documents.find((x) => x.id === d.id);
  assert.ok((await V.dokumentVolltext(h, jetzt))?.text.includes("Zeugnis"), "zurückgeholt: Text da");
  gruen("Aus der Akte nehmen und Zurückholen: der Text bleibt beim Dokument (Kennung)");

  assert.equal(await V.dokumentVolltextSetzen(h, d.id, "kürzer", "eingang"), false, "kürzer ersetzt nicht");
  assert.equal(await V.dokumentVolltextSetzen(h, d.id, "Genau gelesen: " + text.slice(0, 30000), "genau"), true);
  jetzt = (await V.readLocalVaultData(h)).documents.find((x) => x.id === d.id);
  assert.equal(jetzt.volltext.quelle, "genau"); assert.match((await V.dokumentVolltext(h, jetzt)).text, /^Genau gelesen/);
  gruen("Genau ersetzt den Text (auch kürzer); ein kürzerer anderer Text ersetzt nicht");

  await V.dokumenteAussortieren(h, [d.id]); await V.dokumenteEndgueltigLoeschen(h, [d.id]);
  assert.equal(await V.dokumentVolltext(h, { id: d.id, volltext: jetzt.volltext }), null, "Datei entfernt");
  // Gegenprobe: das andere Dokument ist unberührt
  assert.ok((await V.readLocalVaultData(h)).documents.some((x) => x.id === k.id));
  gruen("Endgültig löschen entfernt die Textdatei mit (Gegenprobe: anderes Dokument bleibt)");
}

{
  const w = suchWoerter(seiten.join("\f"));
  assert.ok(w.length < 2000, `Suchwörter klein: ${w.length}`);
  assert.ok(w.split(" ").includes("fernwarme") && w.split(" ").includes("4711") && w.split(" ").includes("zeugnis"), w.slice(-80));
  assert.equal(suchWoerter("Straße STRASSE straße am 15.03.2027."), "strasse am 15.03.2027");
  gruen(`Suchwörter: 100 Seiten (${seiten.join("").length} Zeichen) → ${w.length} Zeichen, jedes Wort einmal, Wort von Seite 100 dabei`);
}
{
  // Klaus (über HS4): die Wortliste gilt NUR für die Wortsuche – die Bedeutungssuche indexiert den zusammenhängenden Text in Abschnitten.
  // Ein Satz, der nur auf Seite 100 steht, muss als Satz in einem Abschnitt des Index landen (das sieht das Bedeutungsmodell).
  const { meaningSections, MEANING_SECTIONS_MAX } = await import("../app/private-meaning-index.ts");
  const { readFileSync } = await import("node:fs");
  const SATZ = "Die Heizkosten werden künftig nach dem tatsächlichen Verbrauch jeder Wohnung abgerechnet.";
  const seitenB = Array.from({ length: 100 }, (_, i) => `Seite ${i + 1} von 100. ${"Allgemeine Hinweise zur Abrechnung und zum Vertrag. ".repeat(28)}${i === 99 ? SATZ : ""}`);
  const h = new MemoryDirectoryHandle("B");
  const textB = seitenB.join("\f");
  const d = await V.saveLocalDocument(h, new File([new Uint8Array([37, 80, 68, 70, 10, 9])], "Mietvertrag.pdf", { type: "application/pdf" }), { category: "Wohnen", documentDate: null, notes: null, textAuszug: textB.slice(0, 20000), volltext: { text: textB, quelle: "eingang" } });
  const voll = (await V.dokumentVolltext(h, d)).text;
  const satzIn = (txt) => meaningSections(txt).texts.some((t) => t.includes(SATZ));
  assert.ok(satzIn(voll), "der Satz von Seite 100 steht zusammenhängend in einem Abschnitt des Index");
  assert.ok(!meaningSections(voll).limited && meaningSections(voll).texts.length <= MEANING_SECTIONS_MAX, "100 Seiten ganz indexiert");
  // Gegenprobe: aus der Wortliste (suchWoerter) entstünde kein Satz mehr – so dürfte die Bedeutungssuche nie indexieren
  assert.ok(!satzIn(suchWoerter(voll)), "Wortliste enthält den Satz nicht");
  // und der Index-Weg liest wirklich den vollen Text (Quelltext: dokumentVolltext vor dem Auszug, kein suchWoerter)
  const corpus = readFileSync(new URL("../app/private-meaning-corpus.ts", import.meta.url), "utf8");
  assert.match(corpus, /dokumentVolltext\(handle, document\)/); assert.doesNotMatch(corpus, /suchWoerter/);
  gruen("Bedeutungssuche: Satz von Seite 100 steht zusammenhängend in einem Index-Abschnitt (voller Text, 100 Seiten ganz); Gegenprobe: aus der Wortliste entstünde er nicht; der Index-Weg nimmt dokumentVolltext, nie die Wortliste");
}
console.log(`\nVoller Text (2.28.122): ${n} grün`);
