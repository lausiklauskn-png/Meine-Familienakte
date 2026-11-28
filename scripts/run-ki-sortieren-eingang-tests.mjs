// Eingang „Mit großer KI sortieren“ (lib/ki-sortieren-eingang.ts): erfundener Stapel geht pseudonymisiert hinaus (keine echten Angaben,
// Firmen lesbar), gestellte KI-Antwort kommt als Vorschlag „große KI“ zurück, Fremdes wird verworfen. Kern und Rückweg mit Pin.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eingangAuftrag, eingangPlanLesen, alsVorschlag, lehrfaelle, QUELLE_GROSSE_KI } from "../lib/ki-sortieren-eingang.ts";
import { FAMILY_CATEGORIES } from "../lib/family-categories.ts";
const w = {};
new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(w, w, w);
const p = w.SbkimPseudonym || globalThis.SbkimPseudonym;
let n = 0; const ok = (name, bed, mehr = "") => { assert.ok(bed, `${name}${mehr ? ` – ${mehr}` : ""}`); n++; console.log(`🟢 ${name}`); };
const stapel = [
  { id: "a", name: "brief.pdf", text: "Stadtwerke Beispielstadt GmbH · Abschlagsrechnung Strom\nAn Mara Testfeld, Lindenweg 12, 12345 Musterstadt\nKundennummer KD-2024-118833\nBitte zahlen Sie 84,00 € bis 15.01.2027. Stadtwerke Beispielstadt GmbH, Stadtwerke Beispielstadt GmbH." },
  { id: "b", name: "kasse.pdf", text: "Wolkenkasse Krankenversicherung\nSehr geehrte Frau Mara Testfeld,\nIhr Beitrag ändert sich ab Januar. Telefon 0170 1234567." },
];
const a = eingangAuftrag(p, stapel, { personen: ["Mara Testfeld"], stellen: ["Wolkenkasse Krankenversicherung"] }, "2026-11-28");
{ const g = ["Mara", "Testfeld", "Lindenweg 12", "0170 1234567", "KD-2024-118833"].filter((x) => a.text.includes(x)); ok("Hinweg: keine echten Angaben", !g.length, g.join(",") + " :: " + a.text.split("Schriftstücke:")[1].replace(/\n/g, " / ")); }
ok("Hinweg: Firmen und Stellen lesbar", a.text.includes("Stadtwerke Beispielstadt GmbH") && a.text.includes("Wolkenkasse Krankenversicherung"));
ok("Hinweg: Bereiche der Akte als feste Liste", FAMILY_CATEGORIES.every((b) => a.text.includes(`- ${b}`)) && /"bereich"/.test(a.text));
ok("Hinweg: keine Dateinamen", !a.text.includes("brief.pdf"));
const tok = Object.keys(a.map).find((k) => a.map[k] === "Mara Testfeld");
const antwort = "```json\n" + JSON.stringify({ plan: [
  { kennung: "D01", bereich: "Energie & Versorgung", fristen: [{ datum: "2027-01-15", was: "Abschlag zahlen" }], begruendung: `Abschlag für ${tok || "die Kundin"}.`, sicher: "hoch" },
  { kennung: "D02", bereich: "Gesundheit und Pflege", zweitbereich: "Rente, Arbeit & Sozialversicherung", begruendung: "Krankenkasse, Fachregel 2.", sicher: "mittel", pfad: "/etc" },
  { kennung: "D03", bereich: "Archiv" },
] }) + "\n```";
const r = eingangPlanLesen(p, antwort, a);
ok("Rückweg: zwei Vorschläge, unbekannte Kennung verworfen", r.zeilen.length === 2 && r.meldungen.some((m) => /D03/.test(m)) && r.meldungen.some((m) => /pfad/.test(m)), r.meldungen.join(" | "));
ok("Rückweg: echte Angabe in der Begründung wieder drin", !tok || r.zeilen[0].begruendungEcht.includes("Mara Testfeld"), r.zeilen[0].begruendungEcht);
const v = alsVorschlag(r.zeilen[1], "kasse.pdf");
ok("Vorschlag „große KI“ mit Bereich, Zweitbereich, Sicherheit", v.quelle === QUELLE_GROSSE_KI && v.lebensbereich === "Gesundheit & Pflege" && /auch: Rente/.test(v.hinweis) && /mittel/.test(v.hinweis));
ok("Vorschlag trägt Frist", /Frist 15\.01\.2027/.test(alsVorschlag(r.zeilen[0], "brief.pdf").hinweis));
const erfunden = eingangPlanLesen(p, antwort.replace("die Kundin", "⟦NAME-9⟧").replace(tok || "§§", "⟦NAME-9⟧"), a);
ok("Rückweg-Prüfung: erfundener Platzhalter wird gemeldet", erfunden.meldungen.some((m) => /gab es im Auftrag nicht/.test(m)), erfunden.meldungen.join(" | "));
const lf = lehrfaelle([{ ...r.zeilen[1], wahl: "Versicherungen" }], a);
ok("Lehrfall: Korrektur, ohne Platzhalter", lf[0].geaendert && !JSON.stringify(lf).includes("⟦"));
const q = readFileSync("lib/ki-sortieren-eingang.ts", "utf8").replace(/\/\/.*$/gm, "");
ok("Kein Netzaufruf", !/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(q));
console.log(`KI-Sortieren Eingang: ${n} grün`);
