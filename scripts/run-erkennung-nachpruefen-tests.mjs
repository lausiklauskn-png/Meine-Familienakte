// 2.28.169 „Erkennung nachprüfen“: Bankbriefe und andere Papiere, die als Gehaltsabrechnung in der Akte stehen, bekommen EINEN Vorschlag je Unterlage; falsche Abrechnungsdaten stehen in derselben
// Liste. Echter Speichercode mit einem Ordner im Speicher, alle Texte erfunden. GEGEN=1: ohne die neue Prüfung (`__erkennungAlt`) → muss rot werden. ZAHLEN=1 zeigt die Vorschläge.
import assert from "node:assert/strict"; import { fs } from "./_akte-im-speicher.mjs";
if (process.env.GEGEN === "1") globalThis.__erkennungAlt = true;
const { erkennungPruefen, handJeUnterlage } = await import("../lib/erkennung-nachpruefen.ts"), vault = await import("../app/local-vault.ts"), { aufgehoben } = await import("../lib/aufgehoben.ts"), { readIndex, writeIndex } = vault.vaultInternalsForTests;
let gruen = 0, rot = 0; const probe = async (n, f) => { try { const x = await f(); gruen++; console.log(`🟢 ${n}${x ? ` – ${x}` : ""}`); } catch (e) { rot++; console.log(`🔴 ${n}: ${String(e.message).slice(0, 500)}`); } };
const ARBEIT = "Rente, Arbeit & Sozialversicherung", BANK = "Erfundene Sparbank AG";
export const TEXTE = {
  brief: `${BANK} · Musterplatz 1 · 12345 Beispielstadt\nFrau\nMara Testfeld\nFliederweg 9\n12345 Beispielstadt\nBeispielstadt, den 12.04.2024\nIhr Darlehen Nr. 4711 – Anpassung der Zinsbindung\nSehr geehrte Frau Testfeld,\nfür die Prüfung Ihres Darlehens benötigen wir Ihre Gehaltsabrechnung März 2024 und die der beiden Monate davor.\nDie Monatsrate beträgt 450,00 EUR, Brutto- und Nettoeinkommen bitte angeben.\nMit freundlichen Grüßen\n${BANK}`,
  vertrag: `${BANK}\nDarlehensvertrag Nr. 4711\nDarlehensnehmerin Mara Testfeld\nDatum: 05.10.2023\nEffektiver Jahreszins 5,90 %\nDie Auszahlung erfolgt nach Prüfung der letzten Gehaltsabrechnung.\nNettoeinkommen 2.300,00 EUR, Bezüge, Sozialversicherung geprüft.`,
  versicherung: "Muster Versicherung AG\nBeispielstadt, den 03.05.2022\nSehr geehrte Frau Testfeld,\nbitte senden Sie uns für das Krankengeld Ihre letzte Gehaltsabrechnung zu. Brutto und Netto müssen lesbar sein.\nMit freundlichen Grüßen\nMuster Versicherung AG, Abteilung Leistungen",
  mahnung: "Stadtwerke Beispiel\nMahnung\nDatum: 01.06.2023\nSehr geehrte Frau Testfeld,\nIhre Zahlung über 80,00 EUR ist offen. Wenn Sie nicht zahlen können, legen Sie uns eine Gehaltsabrechnung vor. Betrag 80,00 EUR, Gebühr 5,00 EUR.\nMit freundlichen Grüßen",
  unklar: "Tabelle Seite 3\nWerte 12 13 14 15 16 17\nSpalte A Spalte B Spalte C Spalte D\nSumme 120,00 130,00 140,00\nWeitere Angaben stehen auf der nächsten Seite dieses Blattes\nEnde der Übersicht",
  echt: "Beispielwerk Nord GmbH\nAbrechnung der Brutto/Netto-Bezüge für März 2024\nPersonal-Nr. 4711 Eintritt 01.04.2015\nSteuerklasse 1\nGesamt-Brutto 3.200,00\nLohnsteuer 410,00\nRentenversicherung 297,60\nAG-Darlehen Tilgung Rate 3 100,00\nAuszahlung 2.230,00" };
const u = (text, o = {}) => ({ id: "a", titel: "Gehaltsabrechnung · Erfundene Sparbank · März 2024", notes: `Art: Gehaltsabrechnung · Absender: ${BANK}`, bereich: ARBEIT, documentDate: "2024-03-31", text, hand: {}, ...o }), V = (...a) => erkennungPruefen(u(...a)).vorschlag, neu = (v) => Object.fromEntries((v?.aenderungen || []).map((a) => [a.feld, a.neu]));
if (process.env.ZAHLEN) for (const [k, t] of Object.entries(TEXTE)) console.log(k, JSON.stringify(V(t)));
await probe("Brief der Bank zum Darlehen: ein Vorschlag mit Art, Titel, Bereich und Datum, die Stelle aus dem Text, angehakt", () => {
  const v = V(TEXTE.brief); assert.equal(v.sorte, "falsch"); assert.deepEqual(neu(v), { art: "Brief", titel: "Brief von Erfundene Sparbank, 12.04.2024", bereich: "Finanzen & Konten", datum: "2024-04-12" }); assert.match(v.stelle, /^Ihr Darlehen Nr\. 4711/); assert.equal(v.sicher, true);
});
await probe("Darlehensvertrag, Mahnung, Versicherung: die Art, mit der das Blatt überschrieben ist, sonst ehrlich „Brief von …“", () => {
  assert.deepEqual(neu(V(TEXTE.vertrag)), { art: "Vertrag", titel: "Vertrag · Erfundene Sparbank · 05.10.2023", bereich: "Finanzen & Konten", datum: "2023-10-05" });
  const m = neu(V(TEXTE.mahnung, { notes: "Art: Gehaltsabrechnung · Absender: Stadtwerke Beispiel" })); assert.equal(m.art, "Mahnung"); assert.equal(m.titel, "Mahnung · Stadtwerke Beispiel · 01.06.2023");
  const k = V(TEXTE.versicherung, { notes: "Art: Gehaltsabrechnung · Absender: Muster Versicherung AG" }); assert.equal(neu(k).titel, "Brief von Muster Versicherung, 03.05.2022"); assert.match(k.stelle, /Gehaltsabrechnung zu/);
});
await probe("Nichts Sicheres: nur das falsche Wort fällt weg, ohne Haken", () => { const v = V(TEXTE.unklar); assert.deepEqual(neu(v), { art: "Dokument", titel: "Erfundene Sparbank" }); assert.equal(v.sicher, false); });
await probe("Echte Abrechnung bleibt, auch mit Arbeitgeberdarlehen; Unterlagen, die nirgends als Abrechnung stehen, kommen nicht vor", () => {
  assert.equal(V(TEXTE.echt), null); for (const t of [TEXTE.brief, TEXTE.vertrag, TEXTE.unklar]) assert.equal(V(t, { titel: "Brief der Bank", notes: "Art: Brief", bereich: "Finanzen & Konten", documentDate: "2024-04-12" }), null);
  assert.equal(V(TEXTE.echt.replace("Nord GmbH", "Nord GmbH "), { documentDate: "2015-04-01" }).sorte, "monat"); assert.deepEqual(neu(V(TEXTE.echt, { documentDate: "2015-04-01", titel: "Gehaltsabrechnung · Beispielwerk · 01.04.2015" })), { datum: "2024-03-31", titel: "Gehaltsabrechnung · Beispielwerk · März 2024" });
});
await probe("Nur über Vorgang, Bereich oder Notiz als Abrechnung: nur diese Angabe ändert sich; selbst Verknüpftes bleibt", () => {
  const g = { titel: "Zinsbrief", notes: "Art: Brief", bereich: "Finanzen & Konten", documentDate: "2024-04-12" }, v = V(TEXTE.brief, { ...g, vorgaenge: [{ name: "Gehaltsabrechnungen", ids: ["r1"], hand: false }, { name: "Gehaltsabrechnung 2024", ids: ["r2"], hand: true }] });
  assert.deepEqual(v.aenderungen, [{ feld: "vorgang", alt: "Gehaltsabrechnungen", neu: null, ids: ["r1"] }]); assert.equal(V(TEXTE.brief, { ...g, vorgaenge: [{ name: "Gehaltsabrechnungen", ids: ["r2"], hand: true }] }), null);
  assert.deepEqual(neu(V(TEXTE.brief, { ...g, bereich: "Gehaltsabrechnungen" })), { bereich: "Finanzen & Konten" });
});
await probe("Von Hand Gesetztes kommt je Angabe nicht vor", () => {
  for (const f of ["art", "titel", "bereich", "datum"]) { const n = neu(V(TEXTE.brief, { hand: { [f]: true } })); assert.ok(!(f in n), f); assert.equal(Object.keys(n).length, 3, f); } assert.equal(V(TEXTE.brief, { hand: { art: true, titel: true, bereich: true } }), null);
  assert.ok(!("datum" in neu(V(TEXTE.brief, { documentDate: "2019-09-09" }))), "ein Tag, der nirgends im Text steht, kann nur von dir sein");
  const h = handJeUnterlage([{ id: "1", action: "Art geändert", recordId: "a" }, { id: "2", action: "Titel geändert", recordId: "a" }, { id: "3", action: "Rückgängig", recordId: "a", zurueckIds: ["2"] }, { id: "4", action: "Mappe geändert", recordId: "b" }, { id: "5", action: "Von KI gegengelesen", recordId: "b", details: "Datum „2024“ → „2025“" }, { id: "6", action: "Erkennung geändert", recordId: "c" }]); assert.deepEqual([h.get("a"), h.get("b"), h.get("c")], [{ art: true }, { bereich: true, datum: true }, undefined]);
});
await probe("Ohne gespeicherten Text: gezählt, nicht geraten", () => { assert.deepEqual(erkennungPruefen(u("")), { vorschlag: null, ohneText: true }); assert.deepEqual(erkennungPruefen(u("", { titel: "Foto", notes: null, bereich: "Archiv" })), { vorschlag: null, ohneText: false }); });

// ---------- im Speicher der App ----------
const akte = async () => {
  const f = fs(); await writeIndex(f.root, await readIndex(f.root)); const neuD = async (n, text, mehr = {}) => (await vault.saveLocalDocument(f.root, new File([`${n}${text}`], `${n}.txt`, { type: "text/plain", lastModified: 1 }), { category: ARBEIT, documentDate: "2024-03-31", titel: "Gehaltsabrechnung · Erfundene Sparbank · März 2024", notes: `Art: Gehaltsabrechnung · Absender: ${BANK}`, textAuszug: text, ...mehr })).id;
  const ids = { brief: await neuD("a", TEXTE.brief), vertrag: await neuD("b", TEXTE.vertrag), echt: await neuD("c", TEXTE.echt, { documentDate: "2015-04-01", titel: "Gehaltsabrechnung · Beispielwerk · 01.04.2015", notes: "Art: Abrechnung · Absender: Beispielwerk Nord GmbH" }), hand: await neuD("d", `${TEXTE.brief}\nzweiter`) };
  const i = await readIndex(f.root), m = { createdAt: "2026-12-01T08:00:00.000Z", updatedAt: "2026-12-01T08:00:00.000Z", notes: null }; i.records.push({ id: "VORG-000001", recordType: "case", status: "aktiv", data: { title: "Gehaltsabrechnungen" }, ...m, source: "Datei-Organizer" });
  i.relations.push({ id: "v1", fromType: "document", fromId: ids.brief, toType: "case", toId: "VORG-000001", relationType: "gehört zu", createdAt: m.createdAt, source: "Datei-Organizer", notes: null }); await writeIndex(f.root, i); await vault.dokumenteFelderSetzen(f.root, [{ id: ids.hand, feld: "art", wert: "Gehaltsabrechnung Kopie" }]);
  return { f, ids };
};
const alle = async (f) => { const d = await vault.readLocalVaultData(f.root), q = vault.erkennungQuelle(d); return d.documents.map((x) => erkennungPruefen(q(x)).vorschlag).filter(Boolean); }, bild = async (f) => { const i = await readIndex(f.root); return { rev: i.revision, d: Object.fromEntries(i.documents.map((x) => [x.id, { titel: x.titel, notes: x.notes, category: x.category, datum: x.documentDate, pfad: x.storedPath, name: x.originalName }])), r: i.relations.map((x) => x.id).sort() }; };
await probe("Übernehmen: ein einziges Schreiben, alle Angaben je Unterlage zusammen; keine Datei wird verschoben oder umbenannt; danach ist Ruhe", async () => {
  const { f, ids } = await akte(), l = await alle(f), a = await bild(f); assert.deepEqual(l.map((v) => v.id).sort(), Object.values(ids).sort()); const r = await vault.erkennungUebernehmen(f.root, l), b = await bild(f); assert.equal(r.n, 4); assert.equal(b.rev, a.rev + 1);
  assert.deepEqual({ ...b.d[ids.brief], pfad: 0, name: 0 }, { titel: "Brief von Erfundene Sparbank, 12.04.2024", notes: `Dokumentart: Brief · FaWoGa: Finanzen & Konten · Art: Brief · Absender: ${BANK}`.split(" · ").sort().join("|") === b.d[ids.brief].notes.split(" · ").sort().join("|") ? b.d[ids.brief].notes : "falsch", category: "Finanzen & Konten", datum: "2024-04-12", pfad: 0, name: 0 });
  for (const id of Object.values(ids)) assert.deepEqual([b.d[id].pfad, b.d[id].name], [a.d[id].pfad, a.d[id].name]); assert.ok(f.root.find(a.d[ids.brief].pfad), "die Datei liegt noch dort"); assert.deepEqual(b.r, []); assert.match(b.d[ids.hand].notes, /Gehaltsabrechnung Kopie/); assert.equal(b.d[ids.echt].datum, "2024-03-31"); assert.deepEqual(await alle(f), []);
});
await probe("Rückgängig stellt alles auf einmal wieder her, auch den Vorgang; was inzwischen geändert wurde, bleibt", async () => {
  const { f, ids } = await akte(), a = await bild(f), r = await vault.erkennungUebernehmen(f.root, await alle(f)); await vault.dokumenteTitelSetzen(f.root, [{ id: ids.vertrag, titel: "Mein Kredit" }], "Von Hand geändert"); const z = await vault.erkennungZurueck(f.root, r.rueck), b = await bild(f);
  assert.deepEqual(z, { n: 4, geaendert: 1 }); assert.equal(b.d[ids.vertrag].titel, "Mein Kredit"); assert.equal(b.d[ids.vertrag].datum, "2024-03-31"); assert.deepEqual(b.d[ids.brief], a.d[ids.brief]); assert.deepEqual(b.d[ids.echt], a.d[ids.echt]); assert.deepEqual(b.r, a.r); assert.deepEqual(await vault.erkennungZurueck(f.root, r.rueck), { n: 0, geaendert: 0 }, "zweimal tut nichts");
});
await probe("Zwischen Prüfen und Übernehmen von Hand geändert: diese Angabe bleibt, der Rest wird berichtigt", async () => {
  const { f, ids } = await akte(), l = (await alle(f)).filter((v) => v.id === ids.brief); await vault.dokumenteFelderSetzen(f.root, [{ id: ids.brief, feld: "bereich", wert: "Verträge & Abonnements" }]); await vault.erkennungUebernehmen(f.root, l); const b = (await bild(f)).d[ids.brief]; assert.equal(b.category, "Verträge & Abonnements"); assert.equal(b.datum, "2024-04-12");
});
await probe("Ein älterer Sicherungsstand gilt danach als aufgehoben: das Protokoll erklärt jede Änderung", async () => { const { f } = await akte(), vor = structuredClone(await readIndex(f.root)); await new Promise((r) => setTimeout(r, 5)); await vault.erkennungUebernehmen(f.root, await alle(f)); assert.equal(aufgehoben(vor, await readIndex(f.root)), true); });
await probe("2000 Unterlagen: die Rechnung ist schnell, kein einzelner Brief hält auf", () => {
  const fuell = "Musterzeile Beitrag 12.03.2025 104,10 EUR Lieferung\n".repeat(120), T = Object.values(TEXTE); let laengste = 0, n = 0; const t0 = performance.now();
  for (let i = 0; i < 2000; i++) { const t = performance.now(), falsch = i % 10 < 2, r = erkennungPruefen(u(`${T[i % T.length]}\n${i}\n${fuell}`, falsch ? {} : { titel: `Brief ${i}`, notes: "Art: Brief", bereich: "Finanzen & Konten" })); if (r.vorschlag) n++; if (i > 50) laengste = Math.max(laengste, performance.now() - t); }
  const ms = Math.round(performance.now() - t0); assert.ok(n >= 250, n); assert.ok(ms < 20000, `${ms} ms`); assert.ok(laengste < 200, `${laengste} ms`); return `${ms} ms für 2000, die längste Unterlage ${Math.round(laengste)} ms, ${n} Vorschläge`;
});
console.log(`Erkennung nachprüfen: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
