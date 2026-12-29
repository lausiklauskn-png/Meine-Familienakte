// 2.28.148 (Fund Workflow PDF Pro): Nummern in Tabellenspalten („Name | Kundennummer“) und Firmen aus einem Wort („Otto“) mitten in oder vor einem Personennamen.
// Alle Namen und Nummern erfunden. `--gegenprobe` schaltet den alten Stand ein, dann ROT.
import { readFileSync } from "node:fs";
if (process.argv.includes("--gegenprobe")) Object.assign(globalThis, { __spalteNrAlt: true, __stelleWortAlt: true, __firmaMittendrin: true, __icdAlt: true });
const f = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(f, f, f);
const p = f.SbkimPseudonym || globalThis.SbkimPseudonym, { maskieren, zurueckfuehren, ebnen } = await import("../lib/maske.ts"), { claudeTor } = await import("../lib/claude-tor.ts");
let gruen = 0, rot = 0; const ok = (n, b, info = "") => { console.log(`${b ? "🟢" : "🔴"} ${n}${info ? ` – ${info}` : ""}`); if (b) gruen++; else rot++; };
const offen = [], zurueck = []; let n = 0;
for (const spalte of ["Kundennummer", "Kunden-Nr.", "Vertragsnummer", "Vertragsnr.", "Versicherungsscheinnummer", "Patientennummer", "Fallnummer", "Aktenzeichen", "Steuernummer", "Ausweisnummer", "Zählernummer", "Kartennummer", "Mitgliedsnummer"])
  for (const t of [" | ", "; ", "\t", ", ", " – ", " / "]) for (const mitte of [null, ["Geburtsdatum", "08.08.1947"]]) {
    const text = `Übersicht\n\nName${t}${mitte ? mitte[0] + t : ""}${spalte}\nOle Sandmoor${t}${mitte ? mitte[1] + t : ""}85728997\n\nDanke.`, r = maskieren(p, text, { personen: [], stellen: [] }); n++;
    if (/85728997|Sandmoor|1947/.test(r.text)) offen.push(`${spalte}${JSON.stringify(t)}`); if (zurueckfuehren(p, r.text, r.map).text !== ebnen(text)) zurueck.push(spalte + t); }
ok(`${n} Tabellen mit einer Nummernspalte: Nummer, Name und Datum verdeckt`, !offen.length, offen.slice(0, 5).join(" "));
ok("Der Rückweg gibt jede Tabelle genau zurück", !zurueck.length, zurueck.slice(0, 5).join(" "));
{ const zwei = "Name | Klasse\nMara Testfeld | 3a\nName, Geburtsdatum, Kundennummer\nOle Sandmoor, 08.08.1947, 85728997", r = maskieren(p, zwei, { personen: [], stellen: [] });
  ok("Zweite Tabelle direkt unter der ersten, anderes Trennzeichen", !/Testfeld|Sandmoor|1947|85728997/.test(r.text), r.text.replace(/\n/g, " ⏎ ")); }
for (const k of ["Klasse", "Kunden-Nr.", "Alter", "Station"]) { const r = maskieren(p, `Name | ${k}\nZoraya Quendelin | 38`, { personen: [], stellen: [] }).text; ok(`Spaltenwort „${k}“ gilt nicht als Name`, r.includes(`Name | ${k}\n`) && !/Zoraya|Quendelin/.test(r), r.split("\n").slice(1).join(" ⏎ ")); }
ok("Heißt ein Mensch wie eine Spalte, bleibt er verdeckt", !/Herr Zimmer/.test(maskieren(p, "Name | Zimmer\nZoraya Quendelin | 38\n\nHerr Zimmer ruft an.", { personen: [], stellen: [] }).text));
ok("Warenliste bleibt lesbar", maskieren(p, "Artikel | Anzahl | Preis\nBohrer | 85728997 | 12,00 €", { personen: [], stellen: [] }).text.includes("Bohrer"));
for (const [firma, text, weg, bleibt] of [
  ["Otto", "Herr Otto Quendelin ruft an.", ["Quendelin"], []], ["Otto", "Sehr geehrter Herr Ottokar Quendelin,", ["Ottokar", "Quendelin"], []], ["Otto", "Frau Dr. Otto schreibt.", ["Otto"], []],
  ["Kreis", "Frau Kreisler ruft an.", ["Kreisler"], []], ["Art", "Name | Art\nMara Testfeld | Mieter\n\nHerr Arthur Quendelin ruft an.\nIhr Ansprechpartner: Frau Osterloh", ["Testfeld", "Arthur", "Quendelin", "Osterloh"], ["Ansprechpartner"]],
  ["Otto GmbH", "Schreib Frau Otto und Herrn Otto Quellmann, dass die Otto GmbH liefert.", ["Frau Otto", "Quellmann"], ["Otto GmbH liefert"]], ["Hausverwaltung Pustelblume GmbH", "Frau Pustelblume schreibt für die Hausverwaltung Pustelblume GmbH.", ["Frau Pustelblume"], ["Hausverwaltung Pustelblume GmbH"]],
  ["Otto", "Rechnung von Otto vom 03.04.2026", [], ["Otto"]], ["Stadtwerke Nordheim", "STADTWERKE NORDHEIM\nAbschlag der Stadtwerke Nordheim", [], ["STADTWERKE NORDHEIM", "Stadtwerke Nordheim"]]]) {
  const tor = claudeTor(p, { personen: [], stellen: [firma] }), r = tor.verdecken(text, {}), da = weg.filter((x) => r.text.includes(x)), fehlt = bleibt.filter((x) => !r.text.includes(x));
  ok(`Firma „${firma}“: ${text.split("\n")[0]}`, !da.length && !fehlt.length && tor.zurueck(r.text, r.map).text === text, da.length ? `lesbar: ${da.join(", ")}` : fehlt.length ? `fehlt: ${fehlt.join(", ")}` : r.text.replace(/\n/g, " ⏎ ")); }
{ const r = maskieren(p, "Schreib Frau Otto, dass die Otto GmbH liefert.", { personen: [], stellen: [], nieVerdecken: ["Otto GmbH"] }).text; ok("Firma nur als „bleibt lesbar“ angegeben: „Frau Otto“ trotzdem verdeckt", !/Frau Otto/.test(r), r.replace(/\n/g, " ⏎ ")); }
{ const r = maskieren(p, "Frau Quendelin schreibt. Zoraya Quendelin grüßt.", { personen: [], stellen: [], nieVerdecken: ["Zoraya Quendelin"] }).text; ok("Ein freigegebener Name bleibt auch hinter „Frau“ lesbar", /Frau Quendelin schreibt/.test(r), r); }
// Fund BookLedgerPro: von mehreren Diagnosen wurde nur die erste verdeckt
{ const codes = ["I10.90", "E11.9", "F32.1", "M54.5", "J06.9", "Z96.6"], lesbar = [], schief = []; let zahl = 0;
  for (const label of ["Diagnose: ", "Diagnosen:\n", "ICD-10: ", "Dauerdiagnosen: ", "Hauptdiagnose ", "AU-begründende Diagnose(n) ", "Arbeitsunfähig wegen "]) for (const kenn of ["", " G", "G", " G R", " V", " Z L"]) for (const t of [", ", "; ", " / ", "\n", " und ", " "]) {
    const text = `Praxis am Wall\n\n${label}${codes.map((c) => c + kenn).join(t)}\n\nBitte vorlegen.`, r = maskieren(p, text, { personen: [], stellen: [] }); zahl++;
    const da = codes.filter((c) => r.text.includes(c)); if (da.length) lesbar.push(`${label}${kenn}${JSON.stringify(t)}: ${da}`); if (zurueckfuehren(p, r.text, r.map).text !== ebnen(text)) schief.push(label + kenn + t); }
  ok(`${zahl} Listen mit sechs Diagnosen: kein Code lesbar`, !lesbar.length, lesbar.slice(0, 3).join(" | ")); ok("Diagnosen: der Rückweg gibt den Text genau zurück", !schief.length, schief.slice(0, 3).join(" | "));
  const h = (t) => maskieren(p, t, { personen: [], stellen: [] }).text; ok("Ein Code mit Kennzeichen ohne Beschriftung ist verdeckt („F32.1 G“)", !/F32/.test(h("Zusatz: F32.1 G, bitte beachten")));
  ok("Schrauben, Autobahnen und Papiergrößen bleiben lesbar", ["M10.5", "A24", "E11", "M38"].every((x) => h("Artikel E11 Schraube M10.5, Autobahn A24, Größe M38").includes(x)));
  ok("„Kundennummer: 4711882, Antwort bis …“: nur die Nummer ist verdeckt", /Antwort bis 03\.12\.2026/.test(h("Kundennummer: 4711882, Antwort bis 03.12.2026.")) && !/4711882/.test(h("Kundennummer: 4711882, Antwort bis 03.12.2026."))); }
console.log(`\n${gruen} grün, ${rot} rot`); process.exit(rot ? 1 : 0);
