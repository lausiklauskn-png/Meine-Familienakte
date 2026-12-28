// Lange Arbeit bei dunklem Bildschirm (app/arbeit-dienst.ts). Android: gemeinsamer Baustein der Pro-Apps – hier die echte Datei public/native/pro-hintergrund.js mit
// gestellter Hülle (2.28.145). Windows: `fa_wach` genau einmal an beim ersten Nutzer, einmal aus nach dem letzten (2.28.123). Der Browser tut nichts.
import { readFileSync } from "node:fs";
import vm from "node:vm";
const assert = (await import("node:assert/strict")).default;
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const laden = async () => import(`../app/arbeit-dienst.ts?${Math.random()}`);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

{
  const aufrufe = [];
  globalThis.window = { __TAURI__: { core: { invoke: async (c, a) => { aufrufe.push(`${c}:${a?.an}`); } } } };
  const { arbeitDienst: d, mitDienst } = await laden();
  await d.start("Nachtlauf"); await d.start("Stapel lesen"); await d.update("Seite 3 von 9", 3, 9);
  await d.stop(); assert.deepEqual(aufrufe, ["fa_wach:true"], "noch ein Nutzer – bleibt wach");
  await d.stop(); assert.deepEqual(aufrufe, ["fa_wach:true", "fa_wach:false"]);
  await d.stop(); assert.equal(aufrufe.length, 2, "ein überzähliges Stop ändert nichts");
  await assert.rejects(mitDienst({ art: "sichern", titel: "x" }, async () => { assert.equal(aufrufe.at(-1), "fa_wach:true"); throw new Error("Platte weg"); }), /Platte weg/);
  assert.equal(aufrufe.at(-1), "fa_wach:false"); assert.equal(aufrufe.length, 4);
  gruen("Windows: fa_wach einmal an beim ersten Nutzer, einmal aus nach dem letzten; nach einem Fehler auch aus");
}
{
  const aufrufe = []; globalThis.window = { __TAURI__: { core: { invoke: async (c) => { aufrufe.push(c); } } } }; globalThis.__wachOhneWindows = true;
  const { arbeitDienst: d } = await laden(); await d.start("Nachtlauf"); await d.stop(); globalThis.__wachOhneWindows = false; assert.equal(aufrufe.length, 0);
  globalThis.window = {}; const b = await laden(); await b.arbeitDienst.start("x"); await b.arbeitDienst.stop(); assert.equal(await b.mitDienst({ art: "x", titel: "x" }, async (a) => { a.stand("1"); return 7; }), 7);
  gruen("Gegenprobe alter Stand (__wachOhneWindows): kein Befehl; Browser: die Arbeit läuft einfach");
}
/** Hülle mit dem echten Baustein; `plugin` überschreibt einzelne Antworten. */
function android(plugin = {}) {
  const log = [], hoerer = [], wachBefehle = [];
  const w = { setTimeout, clearTimeout, Capacitor: { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { ProHintergrund: {
    aufraeumen: async () => {}, addListener: (name, f) => { hoerer.push(f); }, beginnen: async (a) => { log.push(["an", a.titel, a.id]); return { geschuetzt: true }; }, stand: async (a) => { log.push(["stand", a.text, a.i, a.n, a.titel]); }, ende: async (a) => { log.push(["aus", a.id]); }, ...plugin } } },
    __TAURI__: { core: { invoke: async (c) => { wachBefehle.push(c); } } } };
  w.window = w; w.top = w;
  vm.runInNewContext(readFileSync(new URL("../public/native/pro-hintergrund.js", import.meta.url), "utf8"), { window: w, navigator: {}, document: { hidden: false, addEventListener: () => {} }, AbortController, setTimeout, clearTimeout, performance, Date, Math, console });
  globalThis.window = w;
  return { log, wachBefehle, offen: () => log.filter((x) => x[0] === "an").length - log.filter((x) => x[0] === "aus").length, druck: (grund) => { for (const f of hoerer) for (const [, , id] of log.filter((x) => x[0] === "an")) f({ id, grund }); } };
}
{
  const h = android(), { mitDienst } = await laden();
  await mitDienst({ art: "sichern", titel: "Familienakte sichert" }, async (a) => { assert.equal(h.offen(), 1); a.stand("Datei 3 von 9", 3, 9); });
  await assert.rejects(mitDienst({ art: "sichern", titel: "x" }, async () => { throw new Error("Karte weg"); }), /Karte weg/); await warte(20);
  assert.equal(h.offen(), 0); assert.equal(h.log[0][1], "Familienakte sichert"); assert.deepEqual(h.log.find((x) => x[0] === "stand").slice(1, 4), ["Datei 3 von 9", 3, 9]); assert.equal(h.wachBefehle.length, 0);
  gruen("Android: Dienst an vor der Arbeit, Stand in der Mitteilung, aus danach – auch nach einem Fehler");
}
{
  const h = android(), { mitDienst } = await laden(); let gehalten = null;
  await mitDienst({ art: "sichern", titel: "x" }, async (a) => { h.druck("zeit"); assert.equal(a.signal.aborted, false, "Androids Tagesgrenze bricht eine Sicherung nicht ab"); });
  await mitDienst({ art: "sichern", titel: "x" }, async (a) => { h.druck("mitteilung"); gehalten = a.signal.aborted; }); assert.equal(gehalten, true);
  // 2.28.146 (B3): auch der Nachtlauf (geteilte Aufgabe) hält nur bei „Anhalten“ – sonst merkte er sich „vom Nutzer angehalten“ und ging nie von selbst weiter
  const lauf = async (grund) => { const h = android(), { arbeitDienst } = await laden(); let hielt = 0; await arbeitDienst.start("Datei 1 von 9", undefined, () => { hielt++; }); h.druck(grund); await warte(20); await arbeitDienst.stop(); return hielt; };
  assert.equal(await lauf("zeit"), 0); assert.equal(await lauf("mitteilung"), 1); globalThis.__tagesgrenzeAlt = true; assert.equal(await lauf("zeit"), 1, "Gegenprobe: der alte Stand hielt an"); delete globalThis.__tagesgrenzeAlt;
  gruen("„Anhalten“ in der Mitteilung hält die Arbeit an; Androids Zeitgrenze nicht");
}
{
  const h = android({ beginnen: () => new Promise(() => {}) }), { mitDienst } = await laden(), t = Date.now();
  assert.equal(await mitDienst({ art: "sichern", titel: "x" }, async () => "fertig"), "fertig"); assert.ok(Date.now() - t < 4500, "hängender Dienst hält die Arbeit auf"); assert.equal(h.offen(), 0);
  let spaet; const h2 = android({ beginnen: () => new Promise((r) => { spaet = () => r({ geschuetzt: true }); }), ende: async () => { h2.log.push(["ende"]); } }), m2 = await laden(); const p = m2.mitDienst({ art: "sichern", titel: "x" }, async () => "fertig");
  await p; assert.equal(h2.log.length, 0); spaet(); await warte(20); assert.deepEqual(h2.log, [["ende"]], "ein Dienst, der erst nach der Arbeit steht, geht gleich wieder aus");
  const h3 = android({ beginnen: async () => { throw new Error("nicht erlaubt"); }, ende: async () => { throw new Error("weg"); } }), m3 = await laden(); assert.equal(await m3.mitDienst({ art: "x", titel: "x" }, async () => 1), 1); assert.equal(h3.offen(), 0);
  gruen("Antwortet der Dienst nicht, zu spät oder mit Fehler, läuft die Arbeit trotzdem, und nichts bleibt an");
}
{
  const h = android(), { arbeitDienst: d, NUR_IN_DER_APP } = await laden(); let halt = 0;
  await d.start("Stapel 1", "Familienakte liest Stapel", () => { halt++; }); await d.start("Seite 1"); assert.equal(h.offen(), 1, "eine gemeinsame Aufgabe"); h.druck("mitteilung"); assert.equal(halt, 1); await d.stop(); assert.equal(h.offen(), 1); await d.stop(); await warte(20); assert.equal(h.offen(), 0);
  await d.start("Nachtlauf"); await warte(1100); h.druck("mitteilung"); await warte(1100); assert.equal(h.log.filter((x) => x[0] === "stand").at(-1)[1], NUR_IN_DER_APP); await d.stop(); assert.equal(halt, 1, "ein beendeter Lauf wird nicht mehr angehalten");
  gruen("Mehrere Leser teilen sich eine Aufgabe; „Anhalten“ erreicht sie, ohne Weg dafür sagt die Mitteilung, wo es geht");
}
{
  const h = android(), { dienstOffen } = await laden(), d = dienstOffen({ art: "uebergabe", titel: "Übernehmen" });
  d.start("0 von 5"); d.start("0 von 5"); d.stand("1 von 5", 1, 5); await warte(20); assert.equal(h.offen(), 1); d.ende(); d.ende(); await warte(20); assert.equal(h.offen(), 0); d.stand("spät"); await warte(20); assert.equal(h.offen(), 0);
  const echt = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...r) => echt(f, ms === 15 * 60_000 ? 30 : ms, ...r); d.start("0 von 5"); await new Promise((r) => echt(r, 120)); globalThis.setTimeout = echt; assert.equal(h.offen(), 0, "ein verlorenes Ende hält das Gerät wach");
  gruen("Übergabe über Ereignisse: ein Dienst vom ersten bis zum letzten Brief; ohne neuen Stand endet er von selbst");
}
{
  const h = android(), { mitDienst } = await laden(); globalThis.__hintergrundAlt = true; await mitDienst({ art: "sichern", titel: "x" }, async () => 1); globalThis.__hintergrundAlt = false; assert.equal(h.log.length, 0);
  gruen("Gegenprobe alter Stand (__hintergrundAlt): Sicherung und Übergabe ohne Dienst – bei dunklem Bildschirm schläft das Gerät ein");
}
delete globalThis.window;
console.log(`\nArbeit bei dunklem Bildschirm: ${n} grün`);
process.exit(0);
