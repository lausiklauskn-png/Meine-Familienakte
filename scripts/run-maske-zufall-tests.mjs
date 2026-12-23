// Zufallsbriefe gegen die Maske (HS5 22.12.2026): erfundene Briefe aus Bausteinen, bei jedem steht fest, was persönlich ist. Kein Teil davon darf lesbar bleiben – oder der Wächter hält den
// Text auf –, Beträge und Fristen bleiben lesbar. Fester Startwert, also jedes Mal dieselben Briefe. `--gegenprobe`: mit den Schaltern der älteren Stände ist mehr als jeder dritte Brief nicht dicht.
// `--vergleich <Ordner>`: derselbe Lauf mit der Maske eines anderen Standes (z. B. Arbeitskopie von 2.28.137), listet, was dort und was hier lesbar ist.
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
const GEGEN = process.argv.includes("--gegenprobe"), wo = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ""; }, ANZAHL = Number(wo("--anzahl")) || (GEGEN ? 60 : 600), ZEIG = Number(wo("--zeig")) || 12;
const laden = async (ordner) => {
  const w = {}; new Function("window", "self", "globalThis", readFileSync(`${ordner}/public/native/25_pseudonym.js`, "utf8"))(w, w, w);
  const { claudeTor } = await import(pathToFileURL(`${ordner}/lib/claude-tor.ts`)); return (s) => { const r = claudeTor(w.SbkimPseudonym || globalThis.SbkimPseudonym, { personen: [], stellen: [] }).verdecken(s, {}); return r.leck === null ? r.text : "(zurückgehalten)"; };
};
let saat = 20261222; const zahl = () => (saat = (saat * 48271) % 2147483647) / 2147483647, eins = (l) => l[Math.floor(zahl() * l.length)], z = (a, b) => a + Math.floor(zahl() * (b - a + 1)), nr = (n) => Array.from({ length: n }, (_, i) => z(i ? 0 : 1, 9)).join("");
const VOR = ["Jorin", "Tilda", "Mara", "Enno", "Ilva", "Anna-Lena", "Karl", "Zora"], NACH = ["Mooskamp", "Osterloh", "Kruthoff", "Heydekamp", "Quellmoor", "Müller-Lüdtke", "Wendhausen", "Distelkamp"], ADEL = ["von ", "von der ", "de ", "van ", "zu "];
const STR = ["Fliederweg", "Lindenallee", "Hauptstr.", "Birkenstieg", "Am Markt", "Im Winkel", "Karl-Marx-Straße", "Op de Barg", "Lange Straße", "Zur Mühle", "Kornmarkt"], ORT = [["25813", "Husum"], ["24340", "Eckernförde"], ["66386", "St. Ingbert"], ["23843", "Bad Oldesloe"], ["06108", "Halle (Saale)"], ["60311", "Frankfurt am Main"]];
const FELD = ["Name", "Kunde", "Mieter", "Halter", "Versicherte Person", "Ansprechpartner", "Kontoinhaber", "Patient", "Schülerin", "Kläger", "Rechnungsempfänger", "Full name"];
function brief() {
  const v = eins(VOR), n = eins(NACH), adel = zahl() < 0.15 ? eins(ADEL) : "", gross = zahl() < 0.25, name = `${v} ${adel}${n}`, G = (x) => (gross ? x.toUpperCase() : x), strasse = eins(STR), haus = `${z(1, 140)}${zahl() < 0.25 ? eins(["a", "b", " c"]) : ""}`, [plz, ort] = eins(ORT);
  const tel = eins([`+49 (0) 4321 ${nr(6)}`, `04321 / ${nr(2)} ${nr(2)} ${nr(2)}`, `0171 ${nr(7)}`, `(04321) ${nr(6)}`, `0049 (0) 171 ${nr(7)}`, `04321.${nr(6)}`, `0171/${nr(7)}`]), geb = `${String(z(1, 28)).padStart(2, "0")}.${String(z(1, 12)).padStart(2, "0")}.19${z(40, 99)}`;
  const betrag = `${z(1, 9)}.${nr(3)},${nr(2)} EUR`, frist = `${String(z(1, 28)).padStart(2, "0")}.${String(z(1, 12)).padStart(2, "0")}.2027`, L = " ".repeat(z(1, 12)), anrede = eins(["Herrn", "Frau", "Familie"]);
  const block = eins([`${G(anrede)}\n${G(name)}\n${G(`${strasse} ${haus}`)}\n${plz} ${G(ort)}`, `${G(name)}\n${G(`${strasse} ${haus}`)}\n${plz} ${G(ort)}`, `${G(`${anrede} ${name}`)}, ${G(`${strasse} ${haus}`)}, ${plz} ${G(ort)}`]);
  const saetze = [`Sehr geehrte ${anrede === "Herrn" ? "Herr" : "Frau"} ${adel}${n},`, `SEHR GEEHRTE FRAU ${(adel + n).toUpperCase()},`, `${eins(FELD)}${L}: ${name}`, `Bitte prüfen. ${eins(FELD)}: ${name}, danke.`, `- ${eins(FELD)}: ${G(name)}`, `Rückruf unter ${tel} ${eins(["", betrag, `bis ${frist}`, "morgen"])}`.trim(), `am ${frist} ${tel}`,
    `geb. ${geb}`, `Geburtsdatum${L}: ${geb}`, `Frau ${name}, geb. ${geb}, wohnhaft ${strasse} ${haus}, ${plz} ${ort}`, `Name Geburtsdatum Ort\n${name} ${geb} ${ort.split(" ")[0] === ort ? ort : "Husum"}`, `Mieter Wohnung Miete\n${name} ${z(1, 9)} ${betrag}`, `Herr ${adel}${n} zahlt ${betrag} bis zum ${frist}.`, `Scan Frau_${n}_Rechnung.pdf`, `Mit freundlichen Grüßen\n${name}`];
  const wahl = Array.from({ length: z(2, 5) }, () => eins(saetze)), text = [block, `Rechnung vom ${frist}`, ...wahl, `Betrag: ${betrag}, fällig am ${frist}.`].join("\n\n");
  const persoenlich = [v, ...n.split("-"), ...(text.includes(tel) ? tel.match(/\d{5,}/g) || [tel.slice(-8)] : []), ...(text.includes(geb) ? [geb] : []), strasse.replace(/^(?:Am|Im|Zur|Op de) |\.$/g, ""), ...ort.split(/[ ()]+/).filter((x) => x.length > 3 && x !== "Main"), plz];
  return { text, persoenlich, bleibt: [betrag, frist] };
}
const zu = await laden(fileURLToPath(new URL("..", import.meta.url)).replace(/[\\/]$/, "")), anders = wo("--vergleich") ? await laden(wo("--vergleich")) : null;
if (GEGEN) for (const s of ["__leckTeileAus", "__maske15Aus", "__maske16Aus", "__ortAlt", "__grossBlockAlt", "__rufDavorAlt"]) globalThis[s] = true;
let leck = 0, viel = 0, halt = 0, nurAlt = 0, nurNeu = 0; const arten = new Map(), t0 = Date.now();
const lesbar = (v, b) => { const rest = v.replace(/⟦[^⟧]*⟧/g, "§").toLocaleLowerCase("de"); return b.persoenlich.filter((x) => new RegExp(`(?<![\\p{L}\\p{N}])${x.toLocaleLowerCase("de").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{N})`, "u").test(rest)); };
for (let i = 0; i < ANZAHL; i++) {
  const b = brief(), v = zu(b.text); if (v === "(zurückgehalten)") { halt++; continue; }
  const l = lesbar(v, b); if (l.length) { leck++; for (const x of l) { const zeile = v.split("\n").find((y) => y.toLocaleLowerCase("de").includes(x.toLocaleLowerCase("de"))) || ""; if (!arten.has(zeile.replace(/\d+/g, "0"))) arten.set(zeile.replace(/\d+/g, "0"), `${x} in „${zeile}“`); } }
  if (b.bleibt.some((x) => !v.includes(x))) viel++;
  if (anders) { const a = anders(b.text), la = a === "(zurückgehalten)" ? [] : lesbar(a, b); if (la.length && !l.length) nurAlt++; if (l.some((x) => !la.includes(x))) { nurNeu++; console.log("NUR HIER LESBAR", l.filter((x) => !la.includes(x))); } }
}
for (const x of [...arten.values()].slice(0, ZEIG)) console.log(`🔴 ${x}`);
console.log(`Zufallsbriefe: ${ANZAHL - leck} von ${ANZAHL} dicht · ${leck} mit Lesbarem · ${viel} mit verdecktem Betrag oder Frist · ${halt} zurückgehalten · ${Date.now() - t0} ms${anders ? ` · nur im anderen Stand lesbar ${nurAlt}, nur hier ${nurNeu}` : ""}${GEGEN ? " (Gegenprobe, erwartet rot)" : ""}`);
process.exitCode = GEGEN ? (leck > ANZAHL / 3 ? 1 : 0) : leck || viel || halt > ANZAHL / 50 ? 1 : 0;
