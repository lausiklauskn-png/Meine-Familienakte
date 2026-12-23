import assert from "node:assert/strict";
import { interpretFamilySearchQuery, runFamilySearchSelfTests, scoreFamilySearchText } from "../lib/family-search.ts";

const results = runFamilySearchSelfTests();
assert.equal(results.length, 4, "Für die interaktive Suche müssen vier praktische Alltagssätze geprüft werden.");
for (const result of results) {
  assert.equal(result.status, "bestanden", `${result.label}: ${result.summary}`);
  console.log(`🟢 Suche ${result.label}: ${result.summary}`);
}

const before = "Zeige mir bitte meine Schreiben von der Krankenkasse zum Zuschuss";
const interpretation = interpretFamilySearchQuery(before);
assert.equal(interpretation.original, before, "Der ursprüngliche Suchsatz muss unverändert erhalten bleiben.");
assert.ok(interpretation.terms.includes("krankenkasse") && interpretation.terms.includes("zuschuss"));
// 2.28.39: Bereichswörter ordnen ein, sind aber keine zusätzlichen Suchwörter (sonst überschwemmen sie die Treffer).
assert.ok(!interpretation.terms.includes("leistung") && !interpretation.terms.includes("zahlung"), "Auslösewörter eines Bereichs dürfen keine Suchwörter werden.");
assert.ok(interpretation.groups.find((group) => group.word === "zuschuss")?.optional === false, "Das eigentliche Suchwort bleibt Pflicht.");
assert.ok(interpretation.intents.some((intent) => intent.id === "benefits"));
assert.ok(interpretation.intents.some((intent) => intent.id === "correspondence"));

const now = new Date(2026, 10, 8);
const treffer = (frage, text, daten = []) => scoreFamilySearchText(text, interpretFamilySearchQuery(frage, now), daten) > 0;
assert.ok(treffer("Bankauszug März", "Kontoauszug_Familienkonto.pdf", ["2026-03-04"]), "Bankauszug = Kontoauszug, März = Datum im März.");
assert.ok(!treffer("Bankauszug März", "Kontoauszug_Familienkonto.pdf", ["2026-04-04"]), "Ein Auszug aus dem April ist kein Treffer für März.");
assert.ok(treffer("Kontoauszug 03/2024", "Kontoauszug_2024-03.pdf") && treffer("Kontoauszug März 2024", "Kontoauszug_2024-03.pdf"), "03/2024 und „März 2024“ treffen 2024-03 im Dateinamen.");
assert.ok(!treffer("Kontoauszug 2024-03", "Kontoauszug_2024-02.pdf"), "Mehr Wörter = weniger Treffer: anderer Monat fällt heraus.");
assert.ok(treffer("15.03.2026", "Termin", ["2026-03-15"]), "Ein deutsches Datum trifft das gespeicherte Datum.");
assert.ok(treffer("wann ist der Arzttermin", "Vorsorgetermin für Ella vereinbaren"), "Arzttermin findet den Vorsorgetermin.");
assert.ok(!treffer("Arzt Termin", "Kontoauszug Auto"), "Zwei Buchstaben wie „au“ sind kein eigenes Suchwort.");
assert.ok(!treffer("Erinnerung Zahnarzt", "Erinnerung: Reparaturtermin Waschmaschine"), "Bereichswörter holen keine fremden Einträge herein.");
assert.ok(!treffer("Kfz-Versicherung", "Hausratversicherung") && treffer("Kfz-Versicherung", "Kfz-Versicherung – Kündigungsfrist"), "Alle Suchwörter müssen passen (UND).");
assert.ok(treffer("Termine", "Frist: Termin beim Amt") && treffer("Kontoauszüge", "Kontoauszug 2015"), "Mehrzahl findet die Einzahl.");
assert.ok(treffer("Fahrzeugschein oder Zulassung", "Zulassungsbescheinigung.pdf"), "„oder“ verbindet Teilfragen.");
console.log("🟢 Suche: Synonyme, Monate, deutsche Daten, UND-Verknüpfung, „oder“ und kurze Wörter geprüft");
console.log("🟢 Suchschutz: lokale Auswertung ohne zweite Datenbank, externe KI oder Veränderung des Suchsatzes");
{ // 2.28.124 (Klaus gesprochen: „zeig mir alle Unterlagen von der Deutschen Post“ → 2 statt 6). Erfundene Firma.
  const docs = [
    ...Array.from({ length: 4 }, (_, i) => `Arbeitsverhältnis · Muster Bahn AG · 0${i + 1}.02.1997 Absender: Muster Bahn AG Bereich Arbeit`),
    "Versicherungsnachweis Muster Bahn Besoldungszentrum", "Lohnsteuerbescheinigung der Muster Bahn AG 1998",
    "Rechnung Stadtwerke Beispielstadt", "Mietvertrag Lindenweg"];
  const zaehle = (lib, satz) => { const q = lib.interpretFamilySearchQuery(satz); return docs.map((t) => lib.scoreFamilySearchText(t, q)); };
  const neu = zaehle({ interpretFamilySearchQuery, scoreFamilySearchText }, "zeig mir alle Unterlagen von der Muster Bahn");
  assert.equal(neu.filter((p) => p > 0).length, 6, JSON.stringify(neu));
  assert.ok(Math.min(...neu.slice(0, 4)) > Math.max(neu[4], neu[5]), "Absender-Feld zuerst");
  const p = interpretFamilySearchQuery("zeig mir alle Briefe von der Deutschen Post");
  assert.ok(scoreFamilySearchText("Arbeitsvertrag Absender: Deutsche Post AG", p) > 0, "Beugung: Deutschen ↔ Deutsche, „Briefe“ nicht Pflicht");
  globalThis.__sucheSatzAlt = true;
  const alt = await import("../lib/family-search.ts?alt");
  const vorher = zaehle(alt, "zeig mir alle Unterlagen von der Muster Bahn").filter((x) => x > 0).length;
  delete globalThis.__sucheSatzAlt;
  assert.ok(vorher < 6, String(vorher));
  console.log(`🟢 Satzsuche: „zeig mir alle Unterlagen von der Muster Bahn“ → 6 von 6, Absender-Feld zuerst; „Deutschen“ trifft „Deutsche“; Gegenprobe alter Stand: ${vorher}`);
}
{ // 2.28.139 (Fund Private Akte): Wörter in anderer Schrift – die Suche fand sie nie. Erfundene Texte.
  const { suchWoerter } = await import("../lib/volltext.ts");
  const paare = [["Договор аренды квартиры", "аренды"], ["Йодная настойка", "ЙОДНАЯ"], ["Πληρωμή ενοικίου", "ενοικίου"], ["Łukasz Testowski", "Łukasz"]];
  const zahl = (lib, voll) => paare.filter(([t, q]) => lib.scoreFamilySearchText(voll ? suchWoerter(t) : t, lib.interpretFamilySearchQuery(q)) > 0).length;
  assert.equal(zahl({ interpretFamilySearchQuery, scoreFamilySearchText }, false), 4); assert.equal(zahl({ interpretFamilySearchQuery, scoreFamilySearchText }, true), 4, "auch im vollen Text");
  assert.equal(scoreFamilySearchText("Договор аренды квартиры", interpretFamilySearchQuery("паспорт")), 0, "anderes Wort kein Treffer");
  assert.ok(scoreFamilySearchText("Große Straße", interpretFamilySearchQuery("grosse strasse")) > 0);
  globalThis.__sucheSchriftAlt = true; const alt = await import("../lib/family-search.ts?schrift"); delete globalThis.__sucheSchriftAlt;
  assert.ok(zahl(alt, false) < 4, "Gegenprobe alter Stand"); console.log(`🟢 Suche in anderer Schrift: 4 von 4, auch im vollen Text; Gegenprobe alter Stand: ${zahl(alt, false)}`);
}
