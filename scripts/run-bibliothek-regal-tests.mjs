// Regal der Dokumentenbibliothek und eigene Bereiche (Plan HS 07.12.2026, S1 Teil B; Klaus „passt“ zur Vorschau). Erfundene Daten.
const assert = (await import("node:assert/strict")).default;
const r = await import("../lib/bibliothek-regal.ts");
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };

const ref = (id) => ({ id, type: "person", label: id, section: "family", sensitive: false });
const doc = (id, area, extra = {}) => ({ id, title: extra.title || `Unterlage ${id}`, area, documentType: extra.art || "Rechnung", date: extra.date || "2026-11-01", updatedAt: extra.updated || `2026-11-${String(10 + Number(id.replace(/\D/g, "")) % 18).padStart(2, "0")}T10:00:00Z`,
  status: "", description: "", sensitive: false, protectedHealth: false, previewUrl: null, searchable: `${extra.title || ""} ${extra.text || ""}`.toLowerCase(), references: (extra.personen || []).map(ref), source: {} });
const person = (id, name) => ({ id, recordType: "person", status: "aktiv", data: { displayName: name }, createdAt: "2026-01-01", updatedAt: "2026-01-01" });
const frist = (id, fuer, due) => ({ id, recordType: "deadline", status: "offen", data: { title: `Frist ${id}`, dueAt: due, fuer }, createdAt: "2026-01-01", updatedAt: "2026-01-01" });

const items = [
  doc("d1", "Haus & Wohnung", { title: "Nebenkosten 2025", text: "nebenkosten" }), doc("d2", "Haus & Wohnung", { title: "Rechnung Gartenbau", text: "garten balkon" }),
  doc("d3", "Auto & Mobilität", { title: "TÜV-Bericht" }), doc("d4", "Motorrad", { title: "Motorrad Wartung" }),
  doc("d5", "Gesundheit & Pflege", { title: "Befund", personen: ["p1"] }), doc("d6", "Hobby", { title: "Vereinsbeitrag" }),
  doc("d7", "Weitere Dokumente", { title: "Scan ohne Bereich" }), doc("d8", "Entferntes Thema", { title: "Alte eigene Unterlage" }),
  doc("d9", "Haus & Wohnung", { title: "Mietvertrag", personen: ["p1"] }),
];
const records = [person("p1", "Mia Beispiel"), person("p2", "Ben Beispiel"), frist("f1", ["p1"], "2026-12-20")];
const eingabe = { items, records, relations: [], eigene: ["Hobby", "Arbeit – Büro"], unterpunkte: { "Haus & Wohnung": [{ id: "u1", name: "Garten & Balkon", suche: "garten" }] } };

assert.equal(r.regalBereich("Auto & Mobilität", []), "Fahrzeuge");
assert.equal(r.regalBereich("Motorrad", []), "Fahrzeuge");
assert.equal(r.regalBereich("Technik, Geräte & Reparaturen", []), "Käufe & Garantien");
assert.equal(r.regalBereich("hobby", ["Hobby"]), "Hobby");
assert.equal(r.regalBereich("Weitere Dokumente", ["Hobby"]), r.OHNE_BEREICH);
assert.equal(r.regalBereich("Entferntes Thema", ["Hobby"]), r.OHNE_BEREICH);
gruen("Regal-Name: Gruppen wie im Menü (Fahrzeuge, Käufe & Garantien), eigene Bereiche, sonst „Ohne Bereich“ (auch nach Entfernen)");

const oben = r.regalKaesten(eingabe, []);
const namen = oben.map((k) => k.name);
assert.equal(namen[0], "Familie & Personen");
assert.ok(namen.includes("Haus & Wohnung") && namen.includes("Fahrzeuge") && namen.includes("Gesundheit & Pflege"));
assert.ok(namen.includes("Hobby") && namen.includes("Arbeit – Büro"), "eigene Bereiche auch leer sichtbar");
assert.equal(namen.at(-1), r.OHNE_BEREICH);
assert.ok(!namen.includes("Versicherungen"), "leere feste Bereiche nicht");
const haus = oben.find((k) => k.name === "Haus & Wohnung");
assert.equal(haus.anzahl, 3); assert.equal(haus.neueste.length, 3); assert.equal(haus.tiefer, true);
assert.deepEqual(haus.filter, { area: "Haus & Wohnung", query: "", art: "", person: "" });
assert.equal(oben.find((k) => k.name === "Fahrzeuge").anzahl, 2);
assert.equal(oben.find((k) => k.name === r.OHNE_BEREICH).anzahl, 2);
assert.equal(oben.find((k) => k.name === "Arbeit – Büro").anzahl, 0);
gruen("Oberste Ebene: Personen, Bereiche mit Unterlagen, eigene (auch leer), „Ohne Bereich“ zuletzt; Anzahl und drei neueste");

const ohne = r.regalKaesten({ ...eingabe, items: items.filter((i) => !["d7", "d8"].includes(i.id)) }, []);
assert.ok(!ohne.some((k) => k.name === r.OHNE_BEREICH));
gruen("„Ohne Bereich“ nur, wenn es solche Unterlagen gibt");

const ps = r.regalKaesten(eingabe, ["personen"]);
assert.deepEqual(ps.map((k) => k.name), ["Mia Beispiel"]);
const mia = r.regalKaesten(eingabe, ["personen", "person:p1"]);
assert.deepEqual(mia.map((k) => k.name), ["Termine & Fristen", "Haus & Wohnung", "Gesundheit & Pflege"]);
assert.deepEqual(mia.find((k) => k.name === "Haus & Wohnung").filter, { area: "Haus & Wohnung", query: "", art: "", person: "p1" });
assert.equal(mia[0].filter, null);
gruen("Eine Ebene tiefer: Personen → Person → ihre Termine und Bereiche (gefiltert auf die Person)");

const up = r.regalKaesten(eingabe, ["bereich:Haus & Wohnung"]);
assert.deepEqual(up.map((k) => [k.name, k.anzahl]), [["Garten & Balkon", 1]]);
assert.equal(r.regalFiltern(items, up[0].filter, eingabe.eigene)[0].id, "d2");
gruen("Bereich → Unterpunkte (gespeicherte Filter) mit eigener Anzahl; „alle n ›“ filtert genau diese");

assert.deepEqual(r.regalFiltern(items, { area: r.OHNE_BEREICH }, eingabe.eigene).map((i) => i.id), ["d7", "d8"]);
assert.deepEqual(r.regalFiltern(items, { area: "Fahrzeuge" }, eingabe.eigene).map((i) => i.id), ["d3", "d4"]);
assert.deepEqual(r.regalFiltern(items, { person: "p1" }, eingabe.eigene).map((i) => i.id), ["d5", "d9"]);
gruen("Liste: „Ohne Bereich“, Gruppen und Person filtern");

let alle = {};
const id = () => `u${Object.values(alle).flat().length + 1}`;
alle = r.unterpunktSetzen(alle, "Hobby", { name: " Verein ", suche: "verein" }, id);
assert.equal(alle.Hobby[0].name, "Verein");
assert.match(r.unterpunktSetzen(alle, "Hobby", { name: "verein", suche: "x" }, id), /gibt es/);
assert.match(r.unterpunktSetzen(alle, "Hobby", { name: "Leer", suche: "" }, id), /Suchwörter/);
alle = r.unterpunktSetzen(alle, "Hobby", { id: alle.Hobby[0].id, name: "Verein & Beiträge", suche: "verein oder beitrag" }, id);
assert.equal(alle.Hobby.length, 1); assert.equal(alle.Hobby[0].name, "Verein & Beiträge");
alle = r.unterpunktEntfernen(alle, "Hobby", alle.Hobby[0].id);
assert.deepEqual(alle, {});
gruen("Unterpunkt anlegen, umbenennen (gleiche Kennung), doppelter Name und leerer Filter abgewiesen, entfernen");

// HS 07.12.2026: eigene Bereiche und Unterpunkte gehören zur Akte – Zusammenführen ergänzt nur, Umbenennen nimmt Unterpunkte mit.
const ab = await import("../lib/akten-bereiche.ts");
const hier = { eigene: ["Hobby"], unterpunkte: { "Haus & Wohnung": [{ id: "u1", name: "Garten", suche: "garten" }] } };
const dort = { eigene: ["hobby", "Arbeit – Büro"], unterpunkte: { "haus & wohnung": [{ id: "u9", name: "garten", suche: "anders" }, { id: "u2", name: "Strom", suche: "strom" }], "Arbeit – Büro": [{ id: "u3", name: "Gehalt", suche: "gehalt" }] } };
const z = ab.aktenBereicheZusammenfuehren(hier, dort);
assert.deepEqual(z.eigene, ["Hobby", "Arbeit – Büro"]);
assert.deepEqual(z.unterpunkte["Haus & Wohnung"].map((u) => [u.name, u.suche]), [["Garten", "garten"], ["Strom", "strom"]]);
assert.equal(z.unterpunkte["Arbeit – Büro"][0].name, "Gehalt");
assert.equal(ab.aktenBereicheZusammenfuehren(null, undefined), null);
assert.deepEqual(ab.aktenBereicheZusammenfuehren(undefined, dort).eigene, ["hobby", "Arbeit – Büro"]);
gruen("Zusammenführen ergänzt nur: Gleiches (ohne Groß/Klein) bleibt wie hier, Neues von dort kommt dazu, nichts wird überschrieben");

assert.deepEqual(ab.aktenBereicheLesen({ eigene: ["  Hobby ", "", 3, "hobby"], unterpunkte: { X: [{ id: 1, name: "a" }, { id: "b", name: " B ", suche: "x" }] } }), { eigene: ["Hobby"], unterpunkte: { X: [{ id: "b", name: "B", suche: "x" }] } });
assert.deepEqual(ab.aktenBereicheLesen(undefined), { eigene: [], unterpunkte: {} });
gruen("Lesen aus dem Register: ungültige Einträge fallen weg, nichts wirft");

const u = ab.aktenBereichUmbenennen({ eigene: ["Hobby", "Arbeit"], unterpunkte: { Hobby: [{ id: "u1", name: "Verein", suche: "verein" }] } }, "hobby", "Sport & Hobby", ["Haus & Wohnung"]);
assert.deepEqual(u, { eigene: ["Sport & Hobby", "Arbeit"], unterpunkte: { "Sport & Hobby": [{ id: "u1", name: "Verein", suche: "verein" }] } });
assert.match(ab.aktenBereichUmbenennen(u, "Sport & Hobby", "arbeit"), /gibt es schon/);
assert.match(ab.aktenBereichUmbenennen(u, "Sport & Hobby", "Haus & Wohnung", ["Haus & Wohnung"]), /gibt es schon/);
assert.match(ab.aktenBereichUmbenennen(u, "Gibtsnicht", "Neu"), /kein eigener Bereich/);
gruen("Umbenennen: Name und Unterpunkte ziehen mit; vorhandene Namen (auch feste Bereiche) werden abgewiesen");

const abg = await import("../lib/abgleich.ts");
const leer = { documents: [], records: [], relations: [], memoryDrafts: [], linkDecisions: [] };
const plan = abg.abgleichPlanen({ ...leer, aktenBereiche: hier }, { ...leer, aktenBereiche: dort });
const { akte } = abg.abgleichAnwenden(plan);
assert.deepEqual(akte.aktenBereiche.eigene, ["Hobby", "Arbeit – Büro"]);
assert.equal(akte.aktenBereiche.unterpunkte["Haus & Wohnung"].length, 2);
assert.equal(abg.abgleichAnwenden(abg.abgleichPlanen({ ...leer }, { ...leer })).akte.aktenBereiche, undefined);
gruen("Abgleich (Backup einlesen, Festplatte, Netz, Paket): eigene Bereiche und Unterpunkte reisen mit und werden ergänzt");

console.log(`Bibliothek-Regal: ${n} grün`);
