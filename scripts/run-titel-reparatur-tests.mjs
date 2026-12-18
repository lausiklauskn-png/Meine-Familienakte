// 2.28.124: einmalige Titel-Reparatur der Organizer-Übergaben aus 2.28.123 (lib/titel-reparatur.ts). Erfundene Daten; je Regel Gegenprobe.
import assert from "node:assert/strict";
import { titelReparieren } from "../lib/titel-reparatur.ts";
const ORG = "Im Datei-Organizer eingeordnet: Arbeit & Beruf · Art: Arbeitsverhältnis";
const am = "2026-12-17T20:24:00.000Z", personen = ["Tore Sandmoor", "Lena Beispiel-Muster"];
const r = (titel, mehr = {}) => titelReparieren({ titel, documentDate: null, addedAt: am, notes: ORG, ...mehr }, personen);
assert.equal(r("Arbeitsverhältnis · Muster Post AG · 17.12.2026"), "Arbeitsverhältnis · Muster Post AG");
assert.equal(r("Arbeitsverhältnis · Muster Post AG · 17.12.2026", { documentDate: "2026-12-17" }), null, "Briefdatum = Ablagetag bleibt, wenn documentDate da ist");
assert.equal(r("Arbeitsverhältnis · Muster Werbe- · 15.02.1999"), "Arbeitsverhältnis · Muster Werbe · 15.02.1999");
assert.equal(r("Arbeitsverhältnis · ab 01.02.1997 · Muster Transport · 01.02.1997"), "Arbeitsverhältnis · Muster Transport · 01.02.1997");
assert.equal(r("Versicherungsnachweis · 09081168N031 · Muster Post AG"), "Versicherungsnachweis · Muster Post AG");
assert.equal(r("Lohnsteuerbescheinigung · Sandmoor Tore · Muster Post AG"), "Lohnsteuerbescheinigung · Muster Post AG");
assert.equal(r("Bescheid · Sand moor, Tore · Stadt Beispielstadt"), "Bescheid · Stadt Beispielstadt", "Lesefehler-Leerzeichen im Namen");
assert.equal(r("Rechnung · Muster GmbH · 04.03.2026"), null, "nichts zu tun");
assert.equal(titelReparieren({ titel: "Arbeitsverhältnis · Muster Post AG · 17.12.2026", documentDate: null, addedAt: am, notes: "Eingang: Dateiauswahl" }, personen), null, "nur Organizer-Dokumente");
globalThis.__titelReparaturAlt = true; assert.equal(r("Arbeitsverhältnis · Muster Post AG · 17.12.2026"), null); delete globalThis.__titelReparaturAlt;
console.log("🟢 Titel-Reparatur: Ablagedatum ohne Briefdatum, Strich am Ende, Zeitraum, Nummern-Teil, Personenname (auch „Nachname Vorname“, Lesefehler) – nur Organizer, nichts ohne Grund; Gegenprobe alter Stand: unverändert");
console.log("Titel-Reparatur: 1 grün");
