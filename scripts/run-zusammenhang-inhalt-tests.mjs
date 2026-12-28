// 2.28.147 „Möglicher vorhandener Zusammenhang“: Vorschläge kommen aus dem gelesenen Inhalt (Nummern, Absender, Betreff, seltene Begriffe), nicht aus Allerweltswörtern.
// Klaus' Gerätetest: eine Kontakt-Anfrage von heute wurde einer Lohnabrechnung von 2004 zugeschlagen, weil jedes Wort ab 5 Buchstaben als „gleiche Kennung“ galt.
// 175 erfundene Vorgänge, 600 erfundene Unterlagen. `--gegenprobe` fährt dieselben Fälle mit Sabotagen; jede muss rot werden.
import assert from "node:assert/strict"; import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { spawnSync } from "node:child_process";
if (process.argv.includes("--gegenprobe")) {
  const FAELLE = [
    ["Wörter ohne Ziffern sind Kennungen (alter Stand)", "lib/zusammenhang-merkmale.ts", "if (ziffern(key) >= 3 && key.length >= 5 && !INTERN.test(w)) aus.set(key, w); }", "aus.set(key, w); } for (const m of text.matchAll(/[A-Za-z]{5,}/g)) aus.set(schluessel(m[0]) + \"a123\", m[0]);"],
    ["Tage und Beträge sind Nummern", "lib/zusammenhang-merkmale.ts", "KEINE_NUMMER.reduce((x, m) => x.replace(m, \" | \"), t)", "t"],
    ["Fußzeile zählt", "lib/zusammenhang-merkmale.ts", "text.split(/\\r?\\n|\\f/).filter((z) => !STANDARD_ZEILE.test(z)).join(\"\\n\")", "text"],
    ["Allerweltswörter zählen", "lib/zusammenhang-merkmale.ts", "ALLERWELT.has(n)) continue; const s = stamm(n); if (!ALLERWELT_STAMM.has(s) && !aus.has(s))", "false) continue; const s = stamm(n); if (!aus.has(s))"],
    ["häufige Begriffe zählen", "lib/family-context-linking.ts", "Math.max(1, Math.floor(faelle * 0.03))", "faelle"],
    ["der gelesene Text zählt nicht", "lib/family-context-linking.ts", "t = d.textAuszug || \"\"", "t = \"\""],
    ["eigener Name zählt als Absender", "lib/family-context-linking.ts", "=> !!n && !n.w.every((w) => eigen.has(w) || w.length < 3)", "=> !!n"],
    ["Zeit nach dem Tag der Ablage", "lib/family-context-linking.ts", "text, date: dateValue(document.documentDate), sensitive", "text, date: documentDate(document), sensitive"],
    ["geraten bei Gleichstand", "lib/family-context-linking.ts", "&& !scored[0].fest && !scored[1].fest) return [];", "&& false) return [];"],
    ["derselbe Absender nach Jahren", "lib/family-context-linking.ts", "abstand > 3 * JAHR_MS", "false"],
    ["Ablehnung vergessen, sobald sich die Notiz ändert", "lib/family-context-linking.ts", "decision.caseId === item.fall.record.id);", "decision.caseId === item.fall.record.id && decision.contextHash === contextHashValue);"],
    ["Vorgangsnummer heißt Schadennummer", "lib/zusammenhang-merkmale.ts", "|fall-?(?:nummer|nr)\"], [\"Vorgangsnummer\", \"", "|fall-?(?:nummer|nr)|"],
    ["das Wort „Vorgangsnummer“ ist ein seltener Begriff", "lib/zusammenhang-merkmale.ts", "/nummern?$/.test(n) || ", ""],
    ["Bank der Fußzeile beim Ablegen", "lib/vorgang.ts", "ohneStandard(eingabe.text || \"\")", "(eingabe.text || \"\")"],
    ["eigener Name im Vorschlag beim Ablegen", "lib/vorgang.ts", "!eigene.has(falte(n)) && (", "("]];
  const ort = mkdtempSync(join(tmpdir(), "zusammenhang-")); for (const d of ["lib", "scripts", "package.json", "stapel-werkzeug", "app"]) cpSync(d, join(ort, d), { recursive: true });
  const lauf = () => spawnSync("node", ["scripts/run-zusammenhang-inhalt-tests.mjs"], { cwd: ort, encoding: "utf8" }); let schlecht = lauf().status ? 1 : 0; console.log(schlecht ? "🔴 Kontrolle" : "🟢 Kontrolle ohne Sabotage grün");
  for (const [n, d, a, b] of FAELLE) { const p = join(ort, d), v = readFileSync(p, "utf8"); if (v.split(a).length !== 2) { console.log(`🔴 ${n}: Anker ${v.split(a).length - 1}×`); schlecht++; continue; } writeFileSync(p, v.replace(a, () => b)); const r = lauf(); writeFileSync(p, v); if (r.status === 0) { console.log(`🔴 ${n}: blieb grün`); schlecht++; } else console.log(`🟢 ${n}: rot`); }
  rmSync(ort, { recursive: true, force: true }); console.log(`Gegenprobe Zusammenhang: ${FAELLE.length} Sabotagen, ${schlecht} nicht gefangen`); process.exit(schlecht ? 1 : 0);
}
const C = await import("../lib/family-context-linking.ts"), M = await import("../lib/zusammenhang-merkmale.ts"), V = await import("../lib/vorgang.ts");
let gruen = 0, rot = 0; const probe = async (n, f) => { try { const x = await f(); console.log(`🟢 ${n}${x ? ` – ${x}` : ""}`); gruen++; } catch (e) { console.log(`🔴 ${n}: ${String(e.stack).slice(0, 700)}`); rot++; } };

const HEUTE = "2026-12-28T09:00:00Z", rec = (id, recordType, data, o = {}) => ({ id, recordType, status: "offen", createdAt: HEUTE, updatedAt: HEUTE, source: "Dokumenteneingang", notes: null, data, ...o });
const rel = (von, vt, nach, nt, typ = "gehört zu") => ({ id: `${von}-${nach}`, fromType: vt, fromId: von, toType: nt, toId: nach, relationType: typ, createdAt: HEUTE, source: "Probe", notes: null });
const FUSS = "\nMit freundlichen Grüßen\nSparkasse Musterstadt IBAN DE02 1203 0000 0000 2020 51 BIC MUSTDEFF\nAmtsgericht Musterstadt HRB 48213 · Geschäftsführer: Peter Beispielmann · Telefon 040 5550123";
const anschrift = "\nFrau\nZora Kruthoff\nLindenweg 14\n99998 Musterstadt\n", dok = (id, originalName, documentDate, text, notes = "FaWoGa: Archiv · Dokumentart: Brief · Datenschutz: vertraulich · Eingang: Dateiauswahl · Intelligenter Vorschlag übernommen", o = {}) => ({ id, originalName, category: "Archiv", documentDate, addedAt: HEUTE, updatedAt: HEUTE, notes, textAuszug: text, ...o });
const FIRMEN = ["Brummwerk", "Lindwurm Versand", "Kabelfuchs Telekom", "Schraubenglück", "Wolkenstein Energie", "Nordlicht Assekuranz", "Pfefferkorn Immobilien", "Zahnrad Kliniken"], DINGE = ["Regalbrett", "Dachrinne", "Gartenpumpe", "Fensterladen", "Kaffeemühle", "Wäschespinne", "Heizkörper", "Trampolin", "Nähmaschine", "Zimmerbrunnen"];
const records = [rec("PERS-000001", "person", { displayName: "Zora Kruthoff", address: "Lindenweg 14, 99998 Musterstadt", phone: "040 9998887" }, { status: "aktiv" })], documents = [], relations = [];
for (let i = 0; i < 175; i++) {
  const id = `VORG-${String(i + 1).padStart(6, "0")}`, jahr = 2004 + (i % 22), lohn = i % 5 === 0; records.push(rec(id, "case", { title: lohn ? `Lohnabrechnung ${jahr}` : `${DINGE[i % 10]} ${FIRMEN[i % 8]} ${jahr}`, caseType: "Benutzerbestätigter Vorgang", summary: "Kontakt und Erinnerung in der Familienakte" })); relations.push(rel("PERS-000001", "person", id, "case", "betrifft"));
  for (let k = 0; k < 3; k++) { const d = `DOC-${String(i * 3 + k + 1).padStart(6, "0")}`; documents.push(dok(d, lohn ? `Lohnabrechnung ${k + 1}/${jahr}` : `Rechnung ${k + 1}`, `${jahr}-0${(k % 9) + 1}-15`, `${lohn ? "Musterwerke GmbH" : `${FIRMEN[i % 8]} GmbH`}${anschrift}Musterstadt, 15.0${(k % 9) + 1}.${jahr}\nKundennummer: 7${String(100000 + i)}\nRechnungsbetrag 1.318,75 EUR\nSehr geehrte Frau Kruthoff,\nanbei unsere Rechnung.${FUSS}`)); relations.push(rel(d, "document", id, "case")); }
}
const fall = (nr) => `VORG-${String(nr).padStart(6, "0")}`;
// Echte Vorgänge mit klaren Merkmalen
records.push(rec("VORG-000901", "case", { title: "Wasserrohrbruch Küche" }), rec("VORG-000902", "case", { title: "Widerspruch Grundsteuer" }), rec("ORG-000901", "organisation", { name: "Hafenblick Hausverwaltung GmbH" }), rec("VORG-000903", "case", { title: "Mietkaution Hafenblick" }));
documents.push(dok("DOC-000901", "Schadenmeldung", "2026-11-02", `Nordlicht Assekuranz AG${anschrift}Schaden-Nr.: 4711-22/09\nBetreff: Leckage an der Spülmaschine\nSehr geehrte Frau Kruthoff,\nwir haben Ihre Meldung erhalten.${FUSS}`), dok("DOC-000902", "Bescheid", "2026-10-05", `Finanzamt Musterstadt${anschrift}Aktenzeichen 12/345 B 77/26\nBescheid über die Grundsteuer\nSehr geehrte Frau Kruthoff,\n${FUSS}`));
relations.push(rel("DOC-000901", "document", "VORG-000901", "case"), rel("DOC-000902", "document", "VORG-000902", "case"), rel("ORG-000901", "organisation", "VORG-000903", "case", "Absender")); for (let i = documents.length; i < 600; i++) documents.push(dok(`DOC-00${2000 + i}`, `Notizblatt ${i}`, "2026-01-05", `Allgemeine Mitteilung Nr. ${i}\nSehr geehrte Frau Kruthoff,\nvielen Dank.${FUSS}`));
const basis = { documents, records, relations, decisions: [] }, neu = (o) => C.suggestIncomingDocumentContext({ ...basis, fileName: "Scan_2026-12-28_0001.pdf", ...o });

await probe("Klaus' Fall: Kontakt-Anfrage von heute bekommt keinen Vorschlag – auch nicht als Unterlage oder Tagebuch-Eintrag", () => {
  const text = `Kontaktanfrage über die Familienakte\nVon: Zora Kruthoff\nDatum: 28.12.2026, 14:35 Uhr\nErinnerung: bitte um Rückruf wegen der Abrechnung. Kontakt Lindenweg 14, 99998 Musterstadt.\nBetrag 1.318,75 EUR${FUSS}`;
  assert.deepEqual(neu({ fileName: "Kontakt-Anfrage Familienakte.pdf", text, date: "2026-12-28" }), []); assert.deepEqual(neu({ fileName: "Kontakt-Anfrage.pdf", text }), []);
  assert.deepEqual(C.suggestIncomingMemoryContext({ ...basis, text: "Erinnerung an die Familienakte: Kontakt wegen Lohnabrechnung im Dezember", eventAt: "2026-12-28" }), []);
  const d = dok("DOC-009999", "Kontakt-Anfrage Familienakte", null, text); assert.deepEqual(C.buildContextLinkSuggestions({ ...basis, documents: [...documents, d] }).filter((x) => x.sourceId === d.id), []);
});
await probe("Echte Zusammenhänge aus dem Inhalt, mit der gefundenen Stelle: Schadennummer, Aktenzeichen, Kundennummer, Betreff, Absender", () => {
  const erster = (o) => { const [x] = neu(o); return x ? [x.caseId, x.reasons] : null; };
  let r = erster({ text: `Nordlicht Assekuranz AG${anschrift}zu 4711-22/09 teilen wir Ihnen mit, dass wir zahlen.` }); assert.equal(r[0], "VORG-000901"); assert.ok(r[1].includes("gleiche Schadennummer 4711-22/09"), JSON.stringify(r));
  r = erster({ text: `Finanzamt Musterstadt${anschrift}Unser Zeichen: 12/345 B 77/26 Datum: 20.12.2026\nSehr geehrte Frau Kruthoff,` }); assert.equal(r[0], "VORG-000902"); assert.ok(r[1].includes("gleiches Aktenzeichen 12/345 B 77/26"), JSON.stringify(r));
  r = erster({ text: `${FIRMEN[1]} GmbH${anschrift}Kundennummer 7100001\nSehr geehrte Frau Kruthoff,` }); assert.equal(r[0], fall(2)); assert.ok(r[1].includes("gleiche Kundennummer 7100001"), JSON.stringify(r));
  r = erster({ text: `Unbekannte Firma${anschrift}Betreff: Leckage an der Spülmaschine\nSehr geehrte Frau Kruthoff,` }); assert.equal(r[0], "VORG-000901"); assert.ok(r[1].some((x) => /gleicher Betreff „Leckage an der Spülmaschine“/.test(x)), JSON.stringify(r));
  r = erster({ text: `Hafenblick Hausverwaltung GmbH${anschrift}Sehr geehrte Frau Kruthoff,\ndie Nebenkosten finden Sie anbei.` }); assert.equal(r[0], "VORG-000903"); assert.ok(r[1].includes("gleicher Absender: Hafenblick Hausverwaltung GmbH"), JSON.stringify(r));
  const [m] = C.suggestIncomingMemoryContext({ ...basis, text: "Der Klempner war wegen dem Wasserrohrbruch da und prüft die Spülmaschine.", eventAt: "2026-11-05" }); assert.equal(m.caseId, "VORG-000901"); assert.ok(m.reasons.some((x) => /seltene Begriffe „Wasserrohrbruch“, „Spülmaschine“/.test(x)), JSON.stringify(m.reasons));
});
await probe("Beispielfamilie: die Ummeldung gehört zum Umzug – über die Vorgangsnummer, richtig benannt; das Wort selbst und der eigene Wohnort zählen nicht", () => {
  const quelle = readFileSync("app/sample-family.ts", "utf8"); assert.equal(quelle.split("Vorgangsnummer UM-2417/25").length, 3, "Notiz am Umzug und an der Ummeldung");
  const wohnt = rec("P", "person", { displayName: "Mara Testfeld", address: "Birkenweg 3, 99999 Wolkenhain" }), umzug = rec("F1", "case", { title: "Umzug nach Wolkenhain" }, { notes: "Übergabe und Ummeldung (Vorgangsnummer UM-2417/25) sind abgeschlossen." });
  const vor = (name, notes) => C.buildContextLinkSuggestions({ documents: [dok("U", name, null, null, notes)], records: [wohnt, umzug], relations: [], decisions: [] });
  const [v] = vor("Ummeldung_Buergerbuero_Wolkenhain.pdf", "Vorgangsnummer UM-2417/25"); assert.equal(v?.caseId, "F1"); assert.ok(v.reasons.includes("gleiche Vorgangsnummer UM-2417/25"), JSON.stringify(v.reasons)); assert.ok(!v.reasons.some((x) => /„Vorgangsnummer“/.test(x)), JSON.stringify(v.reasons));
  assert.deepEqual(vor("Stadtwerke_Wolkenhain.pdf", "Vorgangsnummer folgt"), []);
});
await probe("Abgelegte Unterlagen: dieselben Regeln für die offene Liste; Verknüpftes bleibt unberührt und wird nicht noch einmal vorgeschlagen", () => {
  const d = dok("DOC-009998", "Dokumentscan 7", "2026-12-20", `Nordlicht Assekuranz AG${anschrift}Schadennummer 4711-22/09\nSehr geehrte Frau Kruthoff,${FUSS}`), l = C.buildContextLinkSuggestions({ ...basis, documents: [...documents, d] }); assert.deepEqual(l.filter((x) => x.sourceId === d.id).map((x) => x.caseId), ["VORG-000901"]);
  assert.ok(l.length < 5, `${l.length} Vorschläge für 600 Unterlagen, die alle nur Fußzeile, Name und Allerweltswörter teilen: ${JSON.stringify(l.slice(0, 3).map((x) => [x.sourceLabel, x.caseLabel, x.reasons]))}`);
  const v = C.buildContextLinkSuggestions({ ...basis, documents: [...documents, d], relations: [...relations, rel(d.id, "document", "VORG-000901", "case")] }); assert.equal(v.filter((x) => x.sourceId === d.id).length, 0);
});
await probe("Standardtexte zählen nie: Bankdaten, Registernummer, Telefon der Fußzeile, eigener Name und eigene Anschrift, Tage, Jahre, Uhrzeiten, Beträge", () => {
  const eins = { documents: [dok("A", "Brief A", "2026-12-01", `Firma Eins GmbH${anschrift}Sehr geehrte Frau Kruthoff,${FUSS}`)], records: [records[0], rec("F1", "case", { title: "Dachrinne" })], relations: [rel("A", "document", "F1", "case"), rel("PERS-000001", "person", "F1", "case", "betrifft")], decisions: [] };
  assert.deepEqual(C.suggestIncomingDocumentContext({ ...eins, fileName: "x.pdf", text: `Firma Zwei AG${anschrift}Musterstadt, 01.12.2026\nSehr geehrte Frau Kruthoff,${FUSS}`, date: "2026-12-01", absender: "Zora Kruthoff" }), []);
  const klein = (titel, o = {}) => ({ documents: o.dok || [], records: [records[0], ...(o.rec || []), ...titel.map((t, i) => rec(`F${i + 1}`, "case", { title: t }))], relations: o.rel || [], decisions: [] }), s = (b, text, o = {}) => C.suggestIncomingDocumentContext({ ...b, fileName: "x.pdf", text, ...o });
  assert.deepEqual(s(klein(["Dachrinne"], { rec: [rec("O", "organisation", { name: "Sparkasse Musterstadt" })], rel: [rel("O", "organisation", "F1", "case")] }), `Firma Zwei AG${anschrift}Sehr geehrte Frau Kruthoff,${FUSS}`), [], "die Bank steht nur in der Fußzeile");
  assert.deepEqual(s(klein(["Dachrinne"], { dok: [dok("A", "Brief A", null, "", "Absender: Zora Kruthoff")], rel: [rel("A", "document", "F1", "case")] }), "Notizblatt", { absender: "Zora Kruthoff" }), [], "der eigene Name ist kein Absender");
  assert.deepEqual(s(klein(["Rechnung und Lieferung im Dezember"]), "Betreff: Rechnung zur Lieferung im Dezember\nHallo Zora,"), [], "Allerweltswörter"); assert.deepEqual(s(klein(Array.from({ length: 10 }, (_, i) => `Regalbrett Wandfarbe ${i}`)), "Betreff: Regalbrett mit Wandfarbe\nHallo Zora,"), [], "stehen in jedem Vorgang");
  assert.equal(s(klein(["Regalbrett Wandfarbe", "Dachrinne"]), "Betreff: Regalbrett mit Wandfarbe\nHallo Zora,")[0].caseId, "F1");
  for (const t of ["12.03.2025", "Aktenzeichen 12.03.2025", "März 2024", "2024/2025", "14:35 Uhr", "1.318,75 EUR", "Kundennummer: folgt", "DE02 1203 0000 0000 2020 51", "20261228"]) { assert.deepEqual(M.beschriftete(t), [], t); assert.deepEqual([...M.stuecke(t)], [], t); }
  assert.deepEqual(M.beschriftete("Kundennummer 123 456 789 vom 12.03.2025\nAz.: S 12 AS 345/24\nVersicherungsschein-Nr. LV-77 100 2").map((x) => x.wert), ["123 456 789", "S 12 AS 345/24", "LV-77 100 2"]); assert.equal(M.stuecke("DOC-000123 IMG_2041 VORG-000007").size, 0);
  assert.equal(M.betreffAus(`Firma${anschrift}Musterstadt, 01.12.2026\nKündigung Ihres Mobilfunkvertrags\nSehr geehrte Frau Kruthoff,`), "Kündigung Ihres Mobilfunkvertrags");
});
await probe("„Zeitliche Nähe“ nur nach dem Datum der Sache; derselbe Absender Jahre später ist kein Grund; passen zwei Vorgänge gleich gut, wird nicht geraten", () => {
  const org = rec("O", "organisation", { name: "Hafenblick Hausverwaltung" }), b = (datum) => ({ documents: [dok("A", "Brief A", datum, "")], records: [org, rec("F1", "case", { title: "Dachrinne" })], relations: [rel("A", "document", "F1", "case"), rel("O", "organisation", "F1", "case")], decisions: [] }), s = (basis2, o = {}) => C.suggestIncomingDocumentContext({ ...basis2, fileName: "x.pdf", text: "Hafenblick Hausverwaltung schreibt", date: "2026-12-20", ...o });
  assert.ok(s(b("2026-12-18"))[0].reasons.includes("zeitliche Nähe")); assert.ok(!s(b(null))[0].reasons.some((x) => /Nähe|Zeitraum/.test(x)), "heute abgelegt ist keine zeitliche Nähe"); assert.deepEqual(s(b("2004-03-01")), []);
  const ohne = { ...b("2026-12-28"), documents: [dok("A", "Brief A", "2026-12-28", ""), dok("N", "Hafenblick Hausverwaltung", null, "")] }; assert.ok(!C.buildContextLinkSuggestions(ohne).find((x) => x.sourceId === "N").reasons.some((x) => /Nähe|Zeitraum/.test(x)));
  const zwei = b(null); zwei.records.push(rec("F2", "case", { title: "Fensterladen" })); zwei.relations.push(rel("O", "organisation", "F2", "case")); assert.deepEqual(s(zwei), []);
});
await probe("„Nicht verknüpfen“ gilt für diese Unterlage weiter, auch wenn sich Notiz oder Vorgang ändern; andere Vorgänge bleiben möglich", () => {
  const d = dok("DOC-009998", "Dokumentscan 7", "2026-12-20", `Schadennummer 4711-22/09`), nein = [{ id: "X", sourceType: "document", sourceId: d.id, caseId: "VORG-000901", decision: "nicht_verknuepfen", contextHash: "ctx-alt", decidedAt: HEUTE }];
  assert.equal(C.buildContextLinkSuggestions({ ...basis, documents: [...documents, d], decisions: nein }).filter((x) => x.sourceId === d.id).length, 0); assert.equal(C.buildContextLinkSuggestions({ ...basis, documents: [...documents, d], decisions: [{ ...nein[0], caseId: "VORG-000902" }] }).filter((x) => x.sourceId === d.id).length, 1);
});
await probe("Vorschlag beim Ablegen (lib/vorgang.ts): der eigene Name ist kein Absender, ein Tag hinter „Ihr Zeichen“ kein Zeichen", () => {
  const r = [records[0], rec("F1", "case", { title: "Dachrinne" })], b = [rel("PERS-000001", "person", "F1", "case", "betrifft")]; assert.equal(V.vorgangVorschlag({ text: `Ganz andere Firma${anschrift}` }, r, b, []), null);
  assert.equal(V.vorgangVorschlag({ text: `Firma Zwei AG${FUSS}` }, [rec("O", "organisation", { name: "Sparkasse Musterstadt" }), r[1]], [rel("O", "organisation", "F1", "case")], []), null, "Bank in der Fußzeile");
  assert.deepEqual(V.nummernIn("Ihr Zeichen 12.03.2025, Zeichen: 2026, Aktenzeichen: 4-B-77/26"), ["4-B-77/26"]); assert.ok(V.vorgangVorschlag({ text: "Schreiben von Rechtsanwalt Hugo Winkelmann" }, [rec("P2", "person", { displayName: "Hugo Winkelmann" }), r[1]], [rel("P2", "person", "F1", "case", "Gegenseite")], []));
});
await probe("600 Unterlagen × 178 Vorgänge: in Stücken gerechnet, kein Stück hält lange auf; beim zweiten Mal sofort", async () => {
  const d2 = documents.map((d, i) => ({ ...d, id: `T${i}`, textAuszug: `${d.textAuszug}\n${"Allgemeine Bedingungen und Hinweise zur Lieferung 12345-6 stehen auf der Rückseite.\n".repeat(200)}` })), ein = { ...basis, documents: d2, relations: relations.map((r) => { const i = documents.findIndex((d) => d.id === r.fromId); return i < 0 ? r : { ...r, fromId: `T${i}` }; }) };
  let seit = performance.now(), laengste = 0; const pause = async () => { laengste = Math.max(laengste, performance.now() - seit); await new Promise((r) => setTimeout(r)); seit = performance.now(); }, a = performance.now(); const l = await C.zusammenhaengeInStuecken(ein, pause, () => false); const eins = performance.now() - a, b = performance.now(); C.suggestIncomingDocumentContext({ ...ein, fileName: "x.pdf", text: "Schadennummer 4711-22/09" }); const zwei = performance.now() - b;
  assert.ok(Array.isArray(l)); assert.ok(eins < 6000 && laengste < 400 && zwei < 300, `ganz ${eins.toFixed(0)} ms, längstes Stück ${laengste.toFixed(0)} ms, danach je Unterlage ${zwei.toFixed(0)} ms`); return `ganz ${eins.toFixed(0)} ms, längstes Stück ${laengste.toFixed(0)} ms, danach ${zwei.toFixed(0)} ms`;
});
console.log(`Zusammenhang aus dem Inhalt: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
