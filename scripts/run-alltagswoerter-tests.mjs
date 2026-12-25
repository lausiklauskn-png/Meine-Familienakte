// 2.28.144 (Klaus am Gerät): „ich suche meine Krankschreibungen“ fand keine Arbeitsunfähigkeitsbescheinigung, als einziges Dokument kam eine Gehaltsabrechnung.
// Ohne Bedeutungsmodell, erfundene Unterlagen: die AU ist der ERSTE Dokumenttreffer, egal wie man sie nennt; beiläufige Nennungen stehen dahinter.
// Gegenprobe alter Stand: `--gegenprobe` (eigener Lauf, die Schalter gelten beim Laden) muss ROT sein.
import { build } from "esbuild";
import { writeFileSync, mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
const ALT = process.argv.includes("--gegenprobe"); if (ALT) { globalThis.__alltagAlt = true; globalThis.__orteZuerstAlt = true; }
const js = (await build({ stdin: { contents: 'export * from "./app/portal-suche.ts"; export * from "./lib/alltagswoerter.ts"; export * from "./lib/bereich-seiten.ts"; export * from "./lib/family-search.ts"; export { naechste } from "./lib/bedeutung-rang.ts";', resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", tsconfig: "tsconfig.json", external: ["react", "react-dom"], loader: { ".json": "json" }, logLevel: "error" })).outputFiles[0].text;
const datei = join(mkdtempSync(join(tmpdir(), "alltag-")), "m.mjs"); writeFileSync(datei, js); const m = await import(pathToFileURL(datei).href);
let rot = 0, n = 0; const soll = (name, ok, info = "") => { n++; if (!ok) rot++; console.log(`${ok ? "🟢" : "🔴"} ${name}${ok ? "" : ` – ${JSON.stringify(info)}`}`); };

const d = (id, titel, category, text, datum = "2026-03-01") => ({ id, originalName: `${id}.pdf`, titel, category, documentDate: datum, notes: "", textAuszug: text, addedAt: "2026-04-01T00:00:00.000Z", status: "geprüft", mimeType: "application/pdf", sizeBytes: 1 });
const docs = [
  d("gehalt", "Gehaltsabrechnung · Beispiel GmbH · März 2026", "Rente, Arbeit & Sozialversicherung", "Abrechnung der Brutto-Netto-Bezüge ".repeat(30) + "krankgeschrieben 3 Tage, Krankschreibung liegt vor, arbeitsunfähig", "2026-04-02"),
  d("au", "Scan 0042", "Gesundheit & Pflege", "Arbeitsunfähigkeitsbescheinigung Erstbescheinigung festgestellt am 02.02.2026 Praxis Dr. Beispiel", "2026-02-02"),
  d("au2", "Arbeitsunfähigkeitsbescheinigung · Praxis Beispiel", "Rente, Arbeit & Sozialversicherung", "voraussichtlich arbeitsunfähig bis", "2025-11-03"),
  d("info", "Renteninformation 2025", "Rente, Arbeit & Sozialversicherung", "Ihre Renteninformation, künftige Altersrente"), d("bescheid", "Rentenbescheid", "Rente, Arbeit & Sozialversicherung", "Bescheid über Altersrente"),
  d("zb1", "Zulassungsbescheinigung Teil I", "Auto & Mobilität", ""), d("zb2", "Zulassungsbescheinigung Teil II", "Auto & Mobilität", ""), d("hu", "Hauptuntersuchung · Prüfstelle Beispiel", "Auto & Mobilität", "ohne erkennbare Mängel"),
  d("busse", "Verwarnung mit Verwarnungsgeld", "Steuern & Behörden", ""), d("auto", "Auto Kaufvertrag", "Auto & Mobilität", "Auto Baujahr 2019"),
];
const nav = [{ id: "health", label: "Gesundheit & Arbeit", groups: [{ title: "Gesundheit", items: [{ id: "medical", label: "Diagnosen, AU & ICD-Codes", detail: "Befunde, Ärzte und chronologische AU-Zeiten" }] }] }];
const suche = (frage) => m.groupSearchResults(m.buildPortalSearchResults(nav, frage, [], docs), frage), dok = (frage) => (suche(frage).find((g) => g.name === "Dokumente")?.items || []).map((i) => i.targetId);

for (const f of ["ich suche meine Krankschreibungen", "Krankschreibung", "krankgeschrieben", "Krankenschein", "gelber Schein", "wo ist mein gelber Schein", "AU", "AU-Bescheinigung", "Arbeitsunfähigkeitsbescheinigung"]) {
  const l = dok(f), erste = l.slice(0, 2).sort().join(); soll(`„${f}“ → beide Arbeitsunfähigkeitsbescheinigungen zuerst, die Gehaltsabrechnung höchstens dahinter`, erste === "au,au2" && (!l.includes("gehalt") || l.indexOf("gehalt") === 2), l);
}
for (const [f, id] of [["Lohnzettel", "gehalt"], ["Gehaltszettel", "gehalt"], ["Entgeltabrechnung", "gehalt"], ["Fahrzeugschein", "zb1"], ["Fahrzeugbrief", "zb2"], ["TÜV", "hu"], ["TÜV-Bericht", "hu"], ["Strafzettel", "busse"], ["Knöllchen", "busse"], ["Bußgeld", "busse"]]) { const l = dok(f); soll(`„${f}“ findet genau das richtige Papier`, l.length === 1 && l[0] === id, l); }
soll("Umgekehrt: „Zulassungsbescheinigung Teil I“ trifft nie Teil II", dok("Zulassungsbescheinigung Teil I").join() === "zb1", dok("Zulassungsbescheinigung Teil I"));
soll("Rentenbescheid und Renteninformation bleiben getrennt", dok("Rentenbescheid").join() === "bescheid" && dok("Renteninformation").join() === "info", [dok("Rentenbescheid"), dok("Renteninformation")]);
soll("„AU“ trifft nie „Auto“", !dok("AU").includes("auto"), dok("AU"));
// Fund der Privaten Akte 25.12.2026: „AU“ im Prüfbericht heißt Abgasuntersuchung.
for (const text of ["Prüfbericht HU / AU ohne Mängel", "Prüfstelle Beispiel HU/AU 03/2026", "HU: bestanden 03/2026 AU: bestanden 03/2026", "Nachweis Abgasuntersuchung (AU)", "AU-Bescheinigung zur Hauptuntersuchung"]) {
  const mit = [...docs, d("pruef", "Prüfbericht Beispielwagen", "Auto & Mobilität", text)], ids = (f) => (m.groupSearchResults(m.buildPortalSearchResults(nav, f, [], mit), f).find((x) => x.name === "Dokumente")?.items || []).map((i) => i.targetId);
  const l = ["meine Krankschreibung", "gelber Schein", "AU"].map(ids); soll(`Krankschreibung findet den Prüfbericht nicht: „${text}“`, l.every((x) => !x.includes("pruef") && x.slice(0, 2).sort().join() === "au,au2"), l);
}
{ const l = ["HU/AU", "HU und AU", "AU-Bescheinigung vom TÜV"].map(dok); soll("Frage „HU/AU“, „HU und AU“, „AU-Bescheinigung vom TÜV“ → der Prüfbericht, keine Krankschreibung", l.every((x) => x.includes("hu") && !x.includes("au") && !x.includes("au2")), l); }
soll("Ausgeschrieben zählt weiter, auch wenn im Text vom TÜV die Rede ist", m.alltagsImText("arbeitsunfahig seit dem termin beim tuv", "krankschreibung") === "erwaehnt" && m.alltagsImText("au vom arzt bis freitag", "krankschreibung") === "erwaehnt");
const g = suche("ich suche meine Krankschreibungen").map((x) => x.name); soll("Dokumente mit Treffer im Titel stehen vor „Orte in der Familienakte“", g[0] === "Dokumente" && g.at(-1) === m.SEARCH_AREA_GROUP, g);
soll("Wer nach dem Ordner fragt, bekommt zuerst die Orte", suche("wo ist der Ordner für die Krankschreibungen")[0].name === m.SEARCH_AREA_GROUP);
if (!ALT) {
  soll("„wann war ich krankgeschrieben und ausgefallen“: das Alltagswort genügt, die AU stehen da", dok("wann war ich krankgeschrieben und ausgefallen").slice(0, 2).sort().join() === "au,au2", dok("wann war ich krankgeschrieben und ausgefallen"));
  // Seiten ohne Sackgasse
  const s = docs.map((x) => ({ id: x.id, titel: x.titel, datum: x.documentDate, am: "", bereich: x.category, art: "", anfang: x.textAuszug.slice(0, 400) }));
  const med = m.unterlagenDerSeite("medical", s); soll("Seite „Diagnosen, AU & ICD-Codes“: beide Krankschreibungen, neueste zuerst, auch die unter „Arbeit“ abgelegte", med.liste.map((x) => x.id).join() === "au,au2" && /Krankschreibung/.test(med.filter.query), med);
  soll("Seite „Fahrzeuge“: der ganze Bereich, Filter passt dazu", m.unterlagenDerSeite("vehicles", s).liste.length === 4 && m.unterlagenDerSeite("vehicles", s).filter.area === "Fahrzeuge", m.unterlagenDerSeite("vehicles", s));
  soll("Jede Bereichsseite hat eine Frage und einen Bereich; ohne Unterlagen leer statt falsch", Object.keys(m.BEREICH_SEITEN).length === 9 && m.unterlagenDerSeite("medical", []).liste.length === 0);
  // Bedeutung: falscher Worttreffer darf den richtigen nicht verhindern
  const worte = [{ id: "doc-gehalt", section: "documents", targetId: "gehalt", title: "x", group: "Dokumente", stufe: 0 }], nah = m.bedeutungsZeilen([{ id: "d:au" }, { id: "d:weg" }], worte, docs, []);
  soll("Nur ein beiläufiger Worttreffer (Gehaltsabrechnung) → die AU aus der Bedeutungssuche kommt dazu und steht darüber", nah.length === 1 && nah[0].targetId === "au" && m.bedeutungZuerst(worte), nah);
  soll("Klar Gefundenes steht nicht doppelt da, und dann bleibt die Wortliste oben", m.bedeutungsZeilen([{ id: "d:au2" }], [{ ...worte[0], targetId: "au2", stufe: 3 }], docs, []).length === 0 && !m.bedeutungZuerst([{ ...worte[0], stufe: 3 }]));
  const v = (...x) => Float32Array.from(x), z = [{ id: "a", v: v(1, 0, .9) }, { id: "b", v: v(0, 1, .9) }, { id: "c", v: v(0, .9, 1) }]; soll("Nächste nach Bedeutung: nur, was dem besten nahe kommt", m.naechste(v(1, 0, .8), z).map((x) => x.id).join() === "a", m.naechste(v(1, 0, .8), z));
}
console.log(`\nAlltagswörter und Suche: ${n - rot} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
