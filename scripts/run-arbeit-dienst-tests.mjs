// 2.28.123 (Windows-Ausgabe, Auftrag HS4): unter Windows hält `fa_wach` das System wach, solange gearbeitet wird – genau einmal an
// beim ersten Nutzer, einmal aus nach dem letzten (Nachtlauf + Lesen je Stapel überlappen). Android nimmt weiter seinen Dienst,
// der Browser tut nichts. Gegenprobe alter Stand (__wachOhneWindows): unter Windows kein Befehl → der Rechner darf nachts einschlafen.
const assert = (await import("node:assert/strict")).default;
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const laden = async () => (await import(`../app/arbeit-dienst.ts?${Math.random()}`)).arbeitDienst;

{
  const aufrufe = [];
  globalThis.window = { __TAURI__: { core: { invoke: async (c, a) => { aufrufe.push(`${c}:${a?.an}`); } } } };
  const d = await laden();
  await d.start("Nachtlauf"); await d.start("Stapel lesen"); await d.update("Seite 3 von 9", 3, 9);
  await d.stop(); assert.deepEqual(aufrufe, ["fa_wach:true"], "noch ein Nutzer – bleibt wach");
  await d.stop(); assert.deepEqual(aufrufe, ["fa_wach:true", "fa_wach:false"]);
  await d.stop(); assert.equal(aufrufe.length, 2, "ein überzähliges Stop ändert nichts");
  gruen("Windows: fa_wach einmal an beim ersten Nutzer, einmal aus nach dem letzten; überzähliges Stop harmlos");
}
{
  const aufrufe = [], dienst = [];
  globalThis.window = { __TAURI__: { core: { invoke: async (c) => { aufrufe.push(c); } } },
    Capacitor: { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { FamilienakteArbeit: { start: async () => dienst.push("start"), update: async () => {}, stop: async () => dienst.push("stop") } } } };
  const d = await laden();
  await d.start("x"); await d.stop();
  assert.deepEqual(dienst, ["start", "stop"]); assert.equal(aufrufe.length, 0, "Android: Dienst statt fa_wach");
  globalThis.window = {};
  const b = await laden(); await b.start("x"); await b.stop();
  gruen("Android nimmt seinen Vordergrunddienst (kein fa_wach), Browser tut nichts");
}
{
  const aufrufe = [];
  globalThis.window = { __TAURI__: { core: { invoke: async (c) => { aufrufe.push(c); } } } };
  globalThis.__wachOhneWindows = true;
  const d = await laden(); await d.start("Nachtlauf"); await d.stop();
  globalThis.__wachOhneWindows = false;
  assert.equal(aufrufe.length, 0);
  gruen("Gegenprobe alter Stand (__wachOhneWindows): unter Windows kein Befehl – der Rechner darf nachts einschlafen");
}
delete globalThis.window;
console.log(`\nArbeitsdienst (Windows wach halten): ${n} grün`);
