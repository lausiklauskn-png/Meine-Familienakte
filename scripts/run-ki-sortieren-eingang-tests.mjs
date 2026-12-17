// Eingang „Mit großer KI sortieren“ (lib/ki-sortieren-eingang.ts): erfundener Stapel geht pseudonymisiert hinaus (keine echten Angaben,
// Firmen lesbar), gestellte KI-Antwort kommt als Vorschlag „große KI“ zurück, Fremdes wird verworfen. Kern und Rückweg mit Pin.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kiWegAuftrag, kiWegZurueck, fragenKlar } from "../lib/ki-weg.ts";
import { eingangAuftrag, eingangPlanLesen, fragenLesbar, alsVorschlag, lehrfaelle, QUELLE_GROSSE_KI, kiAblage, direktAblegen, nachVorgang, cent, fehlendeKennungen, nachforderText, planErgaenzen } from "../lib/ki-sortieren-eingang.ts";
import { FAMILY_CATEGORIES } from "../lib/family-categories.ts";
import { planPruefen } from "../lib/sortierkern/ki-sortieren.ts";
import { betrifftBereinigen } from "../lib/ki-sortieren-eingang.ts";
import { karteEinordnen, benennenVorschlag } from "../stapel-werkzeug/ki-einordnen.ts";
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
ok("Hinweg: Plan mit allen Kennungen verlangt", /jedes Schriftstück genau einmal – alle Kennungen/.test(a.text));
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
{ // Fassung 2: Alles übernehmen
  const plan2 = "```json\n" + JSON.stringify({ plan: [
    { kennung: "D01", bereich: "Energie & Versorgung", art: "Rechnung", absender: "Stadtwerke Beispielstadt GmbH", vorgang: "Strom Lindenweg", betrifft: [tok || "x", "⟦NAME-99⟧"], betrag: "84,00 €", richtung: "raus", fristen: [{ datum: "2027-01-15", was: "Abschlag zahlen" }], sicher: "hoch" },
    { kennung: "D02", bereich: "Gesundheit & Pflege", vorgang: "Strom Lindenweg", betrag: "1.200,50 €", richtung: "rein", sicher: "niedrig" },
  ] }) + "\n```";
  const r2 = eingangPlanLesen(p, plan2, a);
  const ab = kiAblage(p, { ...r2.zeilen[0], wahl: r2.zeilen[0].fach }, a, "brief.pdf", true);
  ok("Alles übernehmen: Bereich, Absender, Person echt, Frist", ab.bereich === "Energie & Versorgung" && ab.absender === "Stadtwerke Beispielstadt GmbH" && (!tok || ab.betrifft.join() === "Mara Testfeld") && ab.fristen[0]?.dueAt === "2027-01-15" && ab.vorgangAnlegen, JSON.stringify(ab));
  ok("Alles übernehmen: erfundene Person verworfen", !ab.betrifft.some((x) => /⟦/.test(x)));
  // 121 B Punkt 8 (Klaus 15.12.2026): Mischtext „Mara [[NAME-1]]“ und der echte Name → Person gesetzt, keine Meldung „nur Platzhalter“
  if (tok) {
    const roh = tok.replace("⟦", "[[").replace("⟧", "]]");
    const plan3 = "```json\n" + JSON.stringify({ plan: [{ kennung: "D01", bereich: "Energie & Versorgung", betrifft: [`Mara ${roh}`, `${tok} (Kundin)`], sicher: "hoch" }, { kennung: "D02", bereich: "Gesundheit & Pflege", betrifft: "Mara Testfeld", sicher: "hoch" }] }) + "\n```";
    const r3 = eingangPlanLesen(p, plan3, a);
    const ab3 = kiAblage(p, { ...r3.zeilen[0], wahl: r3.zeilen[0].fach }, a, "brief.pdf"), ab4 = kiAblage(p, { ...r3.zeilen[1], wahl: r3.zeilen[1].fach }, a, "kasse.pdf");
    ok("121-B: Platzhalter in Mischtext und echter Name → Person gesetzt, keine Meldung „nur Platzhalter“", ab3.betrifft.join() === "Mara Testfeld" && ab4.betrifft.join() === "Mara Testfeld" && !r3.meldungen.some((m) => /nur Platzhalter/.test(m)), JSON.stringify({ b3: ab3.betrifft, b4: ab4.betrifft, m: r3.meldungen }));
    const alt = planPruefen(plan3, Object.keys(a.fassung), FAMILY_CATEGORIES, a.id);
    ok("121-B Gegenprobe ohne Bereinigung: der Kern meldet „nur Platzhalter“ und lässt die Person weg", alt.meldungen.some((m) => /nur Platzhalter/.test(m)) && !alt.eintraege[1]?.betrifft, alt.meldungen.join(" | "));
    ok("121-B: Fremdes ohne Platzhalter bleibt Klartext (Kern lässt es weg)", betrifftBereinigen('{"betrifft":["Nachbar Kurt"]}', a.map) === '{"betrifft":["Nachbar Kurt"]}');
  }
  ok("„niedrig“ ab Werk ohne Haken", direktAblegen(r2.zeilen[0]) && !direktAblegen(r2.zeilen[1]));
  // Klaus 29.11.: übernommen heißt fertig – auch „niedrig“, einmal angehakt; die Notiz nennt „von KI“, nicht „unsicher“/„Sicherheit“.
  const ab2 = kiAblage(p, { ...r2.zeilen[1], wahl: r2.zeilen[1].fach }, a, "kasse.pdf");
  ok("Übernommen = fertig: Notiz „Von KI“, ohne Sicherheit/prüfen", /^Von KI eingeordnet: Gesundheit & Pflege/.test(ab2.notiz) && !/Sicherheit|niedrig|prüfen|unsicher/.test(ab2.notiz + ab.notiz), ab2.notiz);
  const g = nachVorgang(r2.zeilen);
  ok("Nach Vorgang gruppiert, Summen", g.length === 1 && g[0].rein === 120050 && g[0].raus === 8400, JSON.stringify(g.map((x) => [x.vorgang, x.rein, x.raus])));
  ok("Betrag lesen", cent("1.234,56 €") === 123456 && cent("84 EUR") === 8400 && cent("") === null);
}
{ // Fehlende nachfordern (Klaus 29.11.): erste Antwort nur mit D01, Nachtrag mit D02 ergänzt
  const nur1 = "```json\n" + JSON.stringify({ plan: [{ kennung: "D01", bereich: "Energie & Versorgung", sicher: "hoch" }] }) + "\n```";
  const r1 = eingangPlanLesen(p, nur1, a);
  const g = new Set(r1.zeilen.map((z) => z.kennung));
  ok("Nachfordern: D02 fehlt", fehlendeKennungen(a, g).join() === "D02" && fehlendeKennungen(a, new Set()).length === 0 && r1.meldungen.some((m) => /Ohne Plan: 1/.test(m)), r1.meldungen.join(" | "));
  const t = nachforderText(["D02"]);
  ok("Nachfordern: Text nennt nur Kennungen", /D02/.test(t) && /JSON/.test(t) && !/Mara|Stadtwerke/.test(t));
  const nach = "```json\n" + JSON.stringify({ plan: [{ kennung: "D02", bereich: "Versicherungen", sicher: "niedrig" }] }) + "\n```";
  const r2 = eingangPlanLesen(p, nach, a, g);
  ok("Nachtrag: keine falsche „Ohne Plan“-Meldung", !r2.meldungen.some((m) => /Ohne Plan/.test(m)), r2.meldungen.join(" | "));
  const alle = planErgaenzen(r1.zeilen, r2.zeilen);
  ok("Nachtrag ergänzt die Zeilen", alle.map((z) => z.kennung).sort().join() === "D01,D02" && fehlendeKennungen(a, new Set(alle.map((z) => z.kennung))).length === 0);
  ok("Nachtrag ersetzt dieselbe Kennung", planErgaenzen(alle, [{ ...r2.zeilen[0], fach: "Archiv" }]).filter((z) => z.kennung === "D02").map((z) => z.fach).join() === "Archiv");
}
{ // „KI fragt erst nach“ und „Wer ist wer?“ (28.11.)
  const mit = eingangAuftrag(p, stapel, { personen: ["Mara Testfeld"], stellen: [] }, "2026-11-28", true);
  ok("KI fragt erst nach: im Auftrag nur mit Haken", /Erst nachfragen/.test(mit.text) && !/Erst nachfragen/.test(a.text));
  ok("Wer ist wer: Fragen mit echten Namen", !tok || fragenLesbar(p, `D01: Ist ${tok} die Kundin?`, a).includes("Mara Testfeld"));
}
{ // Ein Weg zur KI (✦ „Mit KI arbeiten“)
  const prof = { personen: ["Mara Testfeld"], stellen: [] };
  const k = kiWegAuftrag(p, { zweck: "brief", wunsch: "Antwort an Mara Testfeld wegen Kündigung", stuecke: [{ titel: "Brief", text: stapel[0].text }, { titel: "Kasse", text: stapel[1].text }], profil: prof, rueckfragen: true });
  { const g = ["Mara", "Testfeld", "Lindenweg 12", "0170 1234567"].filter((x) => k.text.includes(x)); ok("✦ Hinweg: keine echten Angaben", !g.length && !k.leck, g.join(",")); }
  ok("✦ Hinweg: Firmen lesbar, Stücke D01/D02, Rückfragen", k.text.includes("Stadtwerke Beispielstadt GmbH") && /=== D01 ===/.test(k.text) && /=== D02 ===/.test(k.text) && /Erst nachfragen/.test(k.text));
  const t = Object.keys(k.map).find((x) => k.map[x] === "Mara Testfeld");
  const z = kiWegZurueck(p, `Sehr geehrte ${t}, anbei die Kündigung. ⟦NAME-77⟧`, k);
  ok("✦ Rückweg: echte Angaben zurück, Erfundenes gemeldet", (!t || z.text.includes("Mara Testfeld")) && z.meldungen.length > 0, z.meldungen.join(" | "));
  ok("✦ Fragen lesbar", !t || fragenKlar(p, `1. Wer ist ${t}?`, k).includes("Mara Testfeld"));
  const s = kiWegAuftrag(p, { zweck: "sortieren", wunsch: "", stuecke: [{ titel: "Brief", text: stapel[0].text }], profil: prof, rueckfragen: false });
  ok("✦ Sortieren nimmt den Sortier-Auftrag", /Fachregel/.test(s.text) && /"bereich"/.test(s.text));
  const app = kiWegAuftrag(p, { zweck: "app", wunsch: "TÜV-Termine", stuecke: [{ titel: "Brief", text: stapel[0].text }], profil: prof, rueckfragen: false, seite: "Fahrzeuge" });
  ok("✦ App ändern: keine Unterlagen", !app.text.includes("Stadtwerke") && app.text.includes("TÜV-Termine"));
}
{ // Klaus 29.11.2026: gefundene Angaben gleich mit verdecken statt Dateien zurückzuhalten; Rest als Liste; Antwort an die Auftragsnummer gebunden
  const st = [{ id: "a", name: "bau.pdf", text: "Rechnung der Testfeld Bau GmbH an Frau Mara Testfeld, Lindenweg 12, über 120,00 € bis 01.12.2026." },
    { id: "b", name: "strom.pdf", text: "Stromrechnung Stadtwerke Beispielstadt GmbH für Mara Testfeld, 80,00 €, fällig 15.12.2026." }];
  const v = eingangAuftrag(p, st, { personen: ["Mara Testfeld"], stellen: ["Testfeld Bau GmbH"] }, "2026-11-29");
  ok("Leck in lesbarer Firma: gleich mit verdeckt, keine Datei zurück", v.zurueck.length === 0 && Object.keys(v.fassung).length === 2 && !v.text.includes("Testfeld") && v.verdeckt.includes("Testfeld"), JSON.stringify(v.zurueck));
  ok("Andere Firma bleibt lesbar", v.text.includes("Stadtwerke Beispielstadt GmbH"));
  // 2.28.123: die gebeugte Form „Testfelds“ verdeckt die Maske jetzt selbst (Lesefehler-Nähe); die Liste „zurückgehalten“ prüft der alte Stand.
  const neu = eingangAuftrag(p, [...st, { id: "c", name: "bank.pdf", text: "Konto von Mara Testfelds Bank, Stand 03.11.2026." }], { personen: ["Mara Testfeld"], stellen: [] }, "2026-11-29");
  ok("2.28.123: „Testfelds“ wird verdeckt, nichts zurückgehalten", neu.zurueck.length === 0 && !Object.values(neu.fassung).some((t) => /Testfeld/.test(t)), JSON.stringify(neu.zurueck));
  globalThis.__maskeHaertungAus = true;
  const rest = eingangAuftrag(p, [...st, { id: "c", name: "bank.pdf", text: "Konto von Mara Testfelds Bank, Stand 03.11.2026." }], { personen: ["Mara Testfeld"], stellen: [] }, "2026-11-29");
  delete globalThis.__maskeHaertungAus;
  ok("Was bleibt, steht mit Datei und Angabe in der Liste", rest.zurueck.length === 1 && rest.zurueck[0].name === "bank.pdf" && rest.zurueckgehalten === 1 && !Object.values(rest.fassung).some((t) => /Testfeld/.test(t)), JSON.stringify(rest.zurueck));
  const firma = eingangAuftrag(p, [{ id: "d", name: "anwalt.pdf", text: "Kolex Rechtsanwalt\nIhr Zeichen 12/2026, Schreiben vom 03.11.2026 wegen Mietrecht." },
    { id: "e", name: "kosten.pdf", text: "Kosten des Kolex Rechtsanwalts laut Allgemeine Versicherungsbedingungen. Der Rechtsanwalts-Termin ist am 05.12.2026." }], { personen: [], stellen: [] }, "2026-11-29");
  ok("Firma und Beruf halten keine Datei zurück (Gerätetest 0.4.28)", firma.zurueck.length === 0 && Object.keys(firma.fassung).length === 2, JSON.stringify(firma.zurueck));
  const fremd = eingangPlanLesen(p, "```json\n" + JSON.stringify({ auftrag: "EALT123", plan: [{ kennung: "D01", bereich: "Versicherungen", sicher: "hoch" }] }) + "\n```", v);
  ok("Antwort eines anderen Auftrags wird abgewiesen", fremd.zeilen.length === 0 && fremd.meldungen.some((m) => /anderen Auftrag/.test(m)), fremd.meldungen.join(" | "));
  const eigen = eingangPlanLesen(p, "```json\n" + JSON.stringify({ auftrag: v.id, plan: [{ kennung: "D01", bereich: "Versicherungen", sicher: "hoch" }] }) + "\n```", v);
  ok("Antwort mit eigener Auftragsnummer wird gelesen", eigen.zeilen.length === 1, eigen.meldungen.join(" | "));
  const ab = eingangPlanLesen(p, '```json\n{"auftrag":"' + v.id + '","plan":[{"kennung":"D01","bereich":"Versicherungen","sicher":"hoch"},{"kennung":"D02","bereich":"Ener', v);
  ok("Abgeschnittene Antwort: vollständige Einträge zählen", ab.zeilen.length === 1 && ab.meldungen.some((m) => /abgeschnitten/.test(m)), ab.meldungen.join(" | "));
}
{ // 2.28.115 C/C2: lib/ki-einordnen.ts (ohne Oberfläche; Stapel, Eingang, später Datei-Organizer)
  const ki = { bereich: "Energie & Versorgung", art: "Abrechnung", absender: "Stadtwerke Musterhausen" };
  const schlecht = karteEinordnen({ titel: "20261209 1449", bereich: "Sonstiges", absender: "Deutsche", datum: "2026-01-03", extra: 1 }, ki);
  ok("Karte: nichtssagender Titel → Absender – Art – Datum, Bereich/Absender als Vorschlag, eigene Felder bleiben", schlecht.titel === "Stadtwerke Musterhausen – Abrechnung – 03.01.2026" && schlecht.bereich === "Energie & Versorgung" && schlecht.absender === "Stadtwerke Musterhausen" && schlecht.extra === 1, JSON.stringify(schlecht));
  const gut = karteEinordnen({ titel: "Jahresabrechnung Strom 2026", bereich: "Sonstiges", absender: "", datum: null }, ki);
  ok("Gegenprobe: guter Titel bleibt", gut.titel === "Jahresabrechnung Strom 2026" && gut.absender === "Stadtwerke Musterhausen");
  const leer = karteEinordnen({ titel: "Scan 3", bereich: "Wohnen", absender: "Hausverwaltung", datum: null }, {});
  ok("KI sagt nichts → alles bleibt", leer.titel === "Scan 3" && leer.bereich === "Wohnen" && leer.absender === "Hausverwaltung");
  const v = benennenVorschlag({ docId: "d1", alt: "Post KI – Brief 2 von 5", datum: "2026-04-18T00:00:00.000Z" }, { art: "Rechnung", absender: "Autohaus Erfunden" });
  ok("Bestand: Vorschlag für nichtssagenden Titel", v?.neu === "Autohaus Erfunden – Rechnung – 18.04.2026" && v.docId === "d1", JSON.stringify(v));
  ok("Bestand: kein Vorschlag bei gutem Titel (Gegenprobe) oder leerer Antwort", benennenVorschlag({ docId: "d2", alt: "Steuerbescheid 2025" }, ki) === null && benennenVorschlag({ docId: "d3", alt: "IMG_0042" }, {}) === null);
}
const q = readFileSync("lib/ki-sortieren-eingang.ts", "utf8").replace(/\/\/.*$/gm, "");
ok("Kein Netzaufruf", ![q, readFileSync("lib/ki-weg.ts", "utf8").replace(/\/\/.*$/gm, "")].some((x) => /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(x)) && !/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(q));
console.log(`KI-Sortieren Eingang: ${n} grün`);
