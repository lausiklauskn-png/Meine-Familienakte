// 2.28.138 (Datenschutz): Maske für „Mit KI übersetzen“ im eingebetteten Workflow PDF (lib/uebersetzen-maske.ts), echte Maske, ohne Browser. Alle Angaben erfunden.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const fenster = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(fenster, fenster, fenster);
const p = fenster.SbkimPseudonym || globalThis.SbkimPseudonym;
const { claudeTor } = await import("../lib/claude-tor.ts"), { uebersetzenMaske, lernStuecke, UEB_MASKE, UEB_LECK, UEB_FELDER } = await import("../lib/uebersetzen-maske.ts"), { fremdsprachig, FREMD_NEIN } = await import("../lib/fremdsprache.ts");
const leer = { personen: [], stellen: [] }; let gefragt = 0;
const neu = (mehr = {}) => uebersetzenMaske({ tor: () => claudeTor(p, leer), leck: () => null, fragen: async (t) => { if (fremdsprachig(t)) gefragt++; return !fremdsprachig(t); }, fremdNein: FREMD_NEIN, ...mehr });
let gruen = 0, rot = 0; const fall = async (n, f) => { try { await f(); gruen++; console.log(`🟢 ${n}`); } catch (e) { rot++; console.log(`🔴 ${n} – ${String(e.message).split("\n")[0]}`); } };
const KLAR = /Mara|Testfeld|Lindenweg|4711998877|DE02|1203/, DOK = "Stadtwerke Musterstadt\nFrau\nMara Testfeld\nLindenweg 17\n24103 Kiel\n\nSehr geehrte Frau Testfeld,\nIhre Kundennummer 4711998877 bleibt.\nIBAN DE02 1203 0000 0000 2020 51\nBitte zahlen Sie 84,20 EUR bis zum 15.01.2027.";
await fall("Absätze einzeln: Name, Nummer und Anschrift sind auch allein verdeckt, Betrag und Datum bleiben; der Rückweg stimmt genau", async () => {
  const t = ["Testfeld", "Mara", "4711998877", "Lindenweg 17", "Bitte zahlen Sie 84,20 EUR bis zum 15.01.2027.", "Mara Testfeld zahlt.", ""], r = await neu().verdecken(t, { zweck: "seite", dok: "d1", von: "de" }, DOK);
  assert.equal(r.sperre, ""); assert.equal(r.texte.length, t.length); assert.ok(!KLAR.test(r.texte.join("\n")), r.texte.join(" | ")); assert.equal(r.texte[4], t[4]); assert.deepEqual(await r.zurueck(r.texte), t);
});
await fall("Gegenprobe des Kerns: der schon übersetzte Text ist mit dem Gelernten verdeckt, gefragt wird je Dokument einmal", async () => {
  const m = neu({ fragen: async () => { gefragt++; return true; } }); gefragt = 0; await m.verdecken(["Sehr geehrte Frau Testfeld,"], { zweck: "seite", dok: "d1" }, DOK);
  const r = await m.verdecken(["Dear Mrs Testfeld, your customer number 4711998877 remains.", "Mara Testfeld, Lindenweg 17"], { zweck: "gegenprobe", dok: "d1" }, DOK);
  assert.equal(r.sperre, ""); assert.ok(!KLAR.test(r.texte.join("\n")), r.texte.join(" | ")); assert.equal(gefragt, 1);
});
await fall("Text in einer anderen Sprache geht nur nach einem Ja hinaus", async () => { const r = await neu().verdecken(["Dear Mr Winter, please pay the invoice for your street address. Thank you and with regards"], { zweck: "seite" }, ""); assert.equal(r.sperre, FREMD_NEIN); assert.deepEqual(r.texte, []); });
await fall("Einträge: mit der Beschriftung gelesen; ohne Zuordnung gesperrt", async () => {
  const felder = [{ label: "Name", typ: "text", teil: "label" }, { label: "Name", typ: "text", teil: "wert" }, { label: "Kundennummer", typ: "text", teil: "wert" }, { label: "Betrag", typ: "text", teil: "wert" }], t = ["Name", "Wendhaus", "88776655", "84,20 EUR"];
  const r = await neu().verdecken(t, { zweck: "eintraege", dok: "d2", felder }, ""); assert.equal(r.sperre, ""); assert.ok(!/Wendhaus|88776655/.test(r.texte.join(" ")), r.texte.join(" | ")); assert.equal(r.texte[3], "84,20 EUR"); assert.deepEqual(await r.zurueck(r.texte), t);
  assert.equal((await neu().verdecken(t, { zweck: "eintraege" }, "")).sperre, UEB_FELDER);
});
await fall("Im Zweifel gesperrt: keine Maske, Leck, Person der Akte noch lesbar, Fehler der Maske – nie ein Text und nie ein Fehlertext mit Inhalt", async () => {
  const alt = (text) => ({ text, map: {}, leck: null });
  for (const [mehr, satz] of [[{ tor: () => null }, UEB_MASKE], [{ tor: () => ({ verdecken: (t) => ({ ...alt(t), leck: "Testfeld" }), zurueck: alt }) }, UEB_LECK], [{ leck: () => "Ein Name aus der Akte steht noch da." }, "Ein Name aus der Akte steht noch da."], [{ tor: () => ({ verdecken: () => { throw new Error("Mara Testfeld"); } }) }, UEB_MASKE]]) {
    const r = await neu(mehr).verdecken(["Mara Testfeld zahlt."], { zweck: "seite" }, ""); assert.equal(r.sperre, satz); assert.deepEqual(r.texte, []); await assert.rejects(r.zurueck(["x"])); assert.ok(!KLAR.test(JSON.stringify(r))); }
});
await fall("Unbekannte Platzhalter in der Antwort werden nicht übernommen", async () => { const r = await neu().verdecken(["Frau Mara Testfeld zahlt."], { zweck: "seite" }, ""); await assert.rejects(r.zurueck(["⟦NAME-99⟧ pays."])); });
await fall("Langes Dokument: 200 Seiten in Stücken, danach je Seite schnell", async () => {
  const lang = Array.from({ length: 200 }, (_, i) => `Seite ${i + 1}\n${DOK}\n${"Der Vertrag läuft weiter und wird jährlich geprüft. ".repeat(20)}`).join("\n"); assert.ok(lernStuecke(lang).every((s) => s.length <= 13500));
  const m = neu({ fragen: async () => true }), t0 = Date.now(); await m.verdecken(["Mara"], { dok: "x" }, lang); const erst = Date.now() - t0, t1 = Date.now(), r = await m.verdecken(["Testfeld zahlt."], { dok: "x" }, lang); assert.ok(!KLAR.test(r.texte[0])); assert.ok(erst < 20000 && Date.now() - t1 < 1000, `${erst} ms, ${Date.now() - t1} ms`);
});
console.log(`Maske beim Übersetzen: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
