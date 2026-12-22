// 2.28.128 (HS5/Klaus 19.12.2026): personImText (lib/ich-abgleich.ts) – Person der Akte aus allen Steckbrief-Angaben. Erfundene Personen:
// zwei Profilpersonen mit gleicher Anschrift, nur der Vorname unterscheidet sich. Gegenproben je Fall (Gleichstand, einzelner schwacher Treffer).
import { haushaltFuerRahmen, personImText, personTreffer } from "../lib/ich-abgleich.ts";
let n = 0;
const soll = (ok, was, info) => { if (!ok) { console.error(`🔴 ${was}`, info ?? ""); process.exit(1); } n++; console.log(`🟢 ${was}`); };
const erik = { id: "P-1", name: "Erik Probemann", strasse: "Lindenweg 4", plz: "12345", ort: "Beispielstadt", geburt: "1971-02-24", nummern: ["L01X00T47", "A123456789"] };
const lina = { id: "P-2", name: "Lina Probemann", strasse: "Lindenweg 4", plz: "12345", ort: "Beispielstadt", geburt: "1974-07-03", nummern: ["K987654321"] };
const P = [erik, lina];
const a = personImText(P, "Herrn\nErik Probemann\nLindenweg 4\n12345 Beispielstadt\nGehaltsabrechnung November 2026");
soll(a?.id === "P-1" && a.sicher && a.treffer.includes("name"), "voller Name + Anschrift → Erik, sicher (Lina hat nur die geteilte Anschrift)", a);
soll(!JSON.stringify(a).match(/Lindenweg|12345|L01X|1971/), "Antwort ohne Anschrift, Nummer, Geburtsdatum (nur Kennung, Name, Trefferarten)", a);
const b = personImText(P, "Herrn Probemann\nLindenweg 4\n12345 Beispielstadt");
soll(b === null, "Gegenprobe: nur Nachname + gemeinsame Anschrift → Gleichstand → null (Frage)", b);
const c = personImText(P, "Versichertennummer K 987 654 321\nSehr geehrte Damen und Herren");
soll(c?.id === "P-2" && c.sicher && c.treffer.join() === "nummer", "Nummer aus dem Steckbrief (mit Leerzeichen) → Lina, sicher", c);
const d = personImText(P, "Beispielstadt, 03.12.2026 – Ihre Lina");
soll(d?.id === "P-2" && !d.sicher && d.treffer.join() === "vorname+ort", "Gegenprobe: ein einzelner schwacher Treffer (Vorname + Ort) → Vorschlag, nicht sicher", d);
const e = personImText(P, "Geburtsdatum 24.02.1971");
soll(e?.id === "P-1" && e.sicher, "Geburtsdatum → Erik, sicher", e);
const f = personImText(P, "Lindenweg 4, 12345 Beispielstadt, Kundennummer 778");
soll(f === null, "Gegenprobe: nur die gemeinsame Anschrift → Gleichstand → null", f);
soll(personTreffer(erik, "ERIK PROBEMANN · LINDENWEG 4 · 12345 BEISPIELSTADT").join() === "name,strasse+plz", "Großschrift; Straße + PLZ als ein Treffer", personTreffer(erik, "ERIK PROBEMANN · LINDENWEG 4 · 12345 BEISPIELSTADT"));
soll(personImText([], "Erik Probemann") === null && personImText(P, "") === null, "ohne Personen / ohne Text → null");
// Haushalt für den Organizer: nur Kennung, Vorname, Nachname, Anrede (Rolle oder Alter) – keine Anschrift, keine Nummern
const H = haushaltFuerRahmen([{ id: "P-1", name: "Erik Probemann", rolle: "Vater" }, { id: "P-2", name: "Lina Probemann", rolle: "Mutter" }, { id: "P-3", name: "Ben Probemann", rolle: "", geburt: "2015-05-03" }, { id: "P-4", name: "Oma", rolle: "Großmutter" }], new Date(2026, 11, 19));
soll(H?.name === "Probemann" && H.personen.map((p) => `${p.vorname}/${p.name}/${p.anrede}`).join() === "Erik/Probemann/Herr,Lina/Probemann/Frau,Ben/Probemann/Kind,Oma//Frau", "Haushalt: Vater → Herr, Mutter → Frau, unter 18 → Kind; nur ein Wort → Vorname ohne Nachname (2.28.137, sonst kennt die Maske des Organizers ihn nicht)", H);
soll(!/strasse|plz|nummer|geburt/i.test(JSON.stringify(H)), "Haushalt ohne Anschrift, Nummern, Geburtsdatum", H);
soll(JSON.stringify(haushaltFuerRahmen([])) === '{"name":"","personen":[]}', "Akte ohne Personen: leerer Haushalt, nicht null – null heißt „Akte lädt noch“ und hielte den KI-Auftrag im Organizer an (2.28.137)");
console.log(`\nPerson im Text: ${n} grün`);
