// 2.28.147 (Fund Workflow PDF Pro): Listen mit Überschrift und Trennzeichen („Name – Klasse / … – 3a“). Ein Name ohne bekannten Vornamen ging lesbar hinaus.
// Alle Namen erfunden. `--gegenprobe` schaltet den alten Stand ein, dann ROT.
import { readFileSync } from "node:fs";
if (process.argv.includes("--gegenprobe")) globalThis.__strichListeAlt = true;
const f = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(f, f, f);
const p = f.SbkimPseudonym || globalThis.SbkimPseudonym, { maskieren, listeMitTrenner, zurueckfuehren } = await import("../lib/maske.ts");
let gruen = 0, rot = 0; const ok = (n, b, info = "") => { console.log(`${b ? "🟢" : "🔴"} ${n}${info ? ` – ${info}` : ""}`); if (b) gruen++; else rot++; };
const hinaus = (t) => maskieren(p, t, { personen: [], stellen: [] });

const NAMEN = ["Mara Testfeld", "Henrik Osterloh", "Zoraya Quendelin", "Ayşe Demirkök", "Jolande van Bracht"];
const KOPF = [["Name", "Klasse", "3a"], ["Name", "Alter", "9"], ["Schüler", "Klasse", "4b"], ["Teilnehmer", "Kurs", "Schwimmen"], ["Kind", "Gruppe", "Igel"], ["Nachname, Vorname", "Klasse", "3a"], ["Name", "Telefon", "04321 987654"], ["Name", "Betrag", "12,00 €"]];
const TRENNER = [" – ", " - ", " / ", " | ", "\t", " — ", " : ", "; ", " · "], FUGE = ["\n", "\n\n", "\n \n"];
let n = 0; const offen = [], falschZurueck = [];
KOPF.forEach(([a, b, wert], k) => { for (const t of TRENNER) for (const fuge of FUGE) for (const mehr of [1, 3]) {
  const l = Array.from({ length: mehr }, (_, i) => NAMEN[(i + k) % 5]), zeile = (x) => (a.includes(",") ? `${x.split(" ").pop()}, ${x.split(" ")[0]}` : x);
  const text = `Grundschule am Wall\nListe zum Ausflug\n\n${a}${t}${b}${fuge}${l.map((x) => `${zeile(x)}${t}${wert}`).join(fuge)}\n\nBitte bis Freitag zurück.`, r = hinaus(text); n++;
  const da = l.flatMap((x) => x.split(" ")).filter((x) => x.length > 3 && r.text.includes(x)); if (da.length) offen.push(`${a}${t}${b}: ${da.join(", ")}`);
  if (zurueckfuehren(p, r.text, r.map).text !== text) falschZurueck.push(`${a}${t}${b}`);
} });
ok(`${n} Listen (acht Überschriften, neun Trennzeichen, mit und ohne Leerzeilen): kein Name lesbar`, !offen.length, offen.length ? `${offen.length} offen, z. B. ${offen.slice(0, 3).join(" | ")}` : "");
ok("Der Rückweg gibt überall den Text genau zurück", !falschZurueck.length, falschZurueck.slice(0, 3).join(" | "));
for (const [t, w] of [
  ["Name – Klasse\nZoraya – 3a\nKelvyn – 4b", ["Zoraya", "Kelvyn"]], ["Nr. | Name | Klasse\n1 | Zoraya Quendelin | 3a\n2 | Tjorven Ahlquist | 3a", ["Zoraya", "Quendelin", "Tjorven", "Ahlquist"]],
  ["| Name | Alter |\n|---|---|\n| Zoraya Quendelin | 9 |", ["Zoraya", "Quendelin"]], ["Klasse – Name\n3a – Zoraya Quendelin", ["Zoraya", "Quendelin"]],
  ["Name des Kindes – Gruppe\n- Zoraya Quendelin – Igel\n- Frau Tjorven Ahlquist (Betreuerin) – Igel", ["Quendelin", "Ahlquist", "Tjorven"]], ["Name – Klasse – Essen\nZoraya Quendelin – 3a – vegetarisch", ["Zoraya", "Quendelin"]]])
  { const r = hinaus(t), da = w.filter((x) => r.text.includes(x)); ok(`Sonderform: ${t.split("\n")[0]}`, !da.length, da.length ? `lesbar: ${da.join(", ")}` : ""); }
// Nachtrag (Fund Workflow PDF Pro): nur der Nachname unter „Name“, neben Beitrag, Betrag, Datum oder Status
{ const nach = "Testfeld Osterloh Quendelin Demirkök Ahlquist Becker Koch Schneider Vogel Fuchs Müller Berg Richter".split(" "), lesbar = [];
  for (const t of TRENNER) for (const [b, wert] of [["Beitrag", "12,00"], ["Betrag", "8,50 €"], ["Datum", "12.03.2026"], ["Status", "bezahlt"]]) for (const x of nach) if (hinaus(`Name${t}${b}\n${x}${t}${wert}`).text.includes(x)) lesbar.push(`Name${t}${b}: ${x}`);
  ok(`Nur ein Nachname je Zeile (${TRENNER.length * 4 * nach.length} Fälle): verdeckt`, !lesbar.length, lesbar.length ? `${lesbar.length} lesbar, z. B. ${lesbar.slice(0, 4).join(" | ")}` : "");
  const r = hinaus("Name – Beitrag\nTestfeld – 12,00\nSommer – 12,00\nQuendelin – 8,00\nKlein – 9,00"); ok("Nachnamen, die gewöhnliche Wörter sind (Sommer, Klein), zwischen anderen Namen: verdeckt", !/Sommer|Klein/.test(r.text), r.text.replace(/\n/g, " / ")); }
// Gewöhnliche Listen bleiben lesbar
for (const t of ["Name – Preis\nRegalbrett Eiche – 12,00 €\nBlumentopf Terrakotta – 8,00 €", "Artikel | Menge\nBlaue Farbe | 2\nWeiße Farbe | 3", "Name: Rechnung\nBetrag: 12,00 €", "Kurs – Raum\nSchwimmen – Halle\nTöpfern – Werkstatt", "Datum – Betrag\n12.03.2026 – 14,00 €",
  "Firma – Kundennummer\nBrummwerk GmbH – 71234", "Zählerstand – Verbrauch\nStrom – 1200\nWasser – 80", "Gruppe / Zeit\nIgel / Montag\nFuchs / Dienstag", "Name – Verbrauch\nStrom – 1200\nWasser – 80", "Name | Kosten\nMüllabfuhr | 120\nGarten | 80"]) ok(`Bleibt lesbar: ${t.split("\n")[0]}`, listeMitTrenner(t).length === 0, listeMitTrenner(t).join(", "));
for (const [n2, lang] of [["viele Überschriften", "Name – Klasse\n".repeat(4000) + "a – b\n".repeat(20000)], ["wechselnde Überschriften", Array.from({ length: 6000 }, (_, i) => `Name – ${i % 2 ? "Klasse" : "Alter"}`).join("\n")], ["10.000 Kinder", `Name – Klasse\n${"Zoraya Quendelin – 3a\n".repeat(10000)}`]]) { const s = performance.now(); listeMitTrenner(lang); const ms = Math.round(performance.now() - s); ok(`Sehr lange Listen halten nicht auf: ${n2}`, ms < 2500, `${ms} ms`); }
{ const l = `Name – Klasse\n${"Mara Testfeld – 3a\n".repeat(700)}Zoraya Quendelin – 3a`; ok("Auch die 701. Zeile einer Liste ist verdeckt", listeMitTrenner(l).includes("Zoraya Quendelin")); }
console.log(`Maske, Listen mit Trennzeichen (2.28.147): ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
