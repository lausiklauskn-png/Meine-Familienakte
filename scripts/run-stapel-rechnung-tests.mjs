// 2.28.129 (HS5/Klaus 19.12.2026): Werkstattrechnungen eines Vertragsbetriebs im Stapel trennen – erfundene Rechnungen (keine echten Unterlagen).
// Folgeseite mit gleicher Rechnungsnummer bleibt am Brief (auch ohne „Seite k von n“ und mit der Nummer als großer Überschrift), neue Nummer = neuer Brief.
//   node scripts/run-stapel-rechnung-tests.mjs              → grün
//   node scripts/run-stapel-rechnung-tests.mjs --gegenprobe → alter Stand (ohne Rechnungsnummer, __belegNrAus) muss ROT werden (exit 1)
import { schnitteVorschlagen, seiteMerkmale } from "../stapel-werkzeug/kern/erkennung.ts";
if (process.argv.includes("--gegenprobe")) globalThis.__belegNrAus = true;
let gruen = 0, rot = 0;
const soll = (name, ok, mehr = "") => { if (ok) { gruen++; console.log(`🟢 ${name}`); } else { rot++; console.log(`🔴 ${name}${mehr ? ` – ${mehr}` : ""}`); } };
const KOPF = ["Muster Car Service Probstadt                                   MUSTER", "                                                                Service"];
const FUSS = ["LKW Service Probstadt GmbH   Geschäftsführung: Anna Beispiel, Bernd Probe   Volksbank Probstadt", "Amtsgericht Probstadt HRB 4711   Meister: Carl Muster   IBAN DE00 1234 5678 0000 1111 22",
  "Autorisierter Kundendienst für Muster Kfz-Ausrüstung", "Version 1.0.0 Formularname: /WEGOS/INVOICE"];
const erste = (nr, datum) => [...KOPF, "Muster Car Service Probstadt, Am Werk 29d, 01234 Probstadt", "                                                     Auftragsnummer      4711882",
  "Herrn                                                Rechnungsdatum      " + datum, "Probemann, Erik                                      Leistungsdatum      " + datum,
  "Lindenweg 4                                          Serviceberater      Tobias Kranich", "12345 Beispielstadt                                  Kundennummer        200417", "",
  "Rechnung " + nr, "Fahrgestellnummer WF0XXXTTGXKZ12345   Kennzeichen PB-XY 123   Hersteller FORD - GB", "1    ZQAWMUSTER00       Diagnose Einspritzanlage    1,00    89,00     89,00",
  "                                              Zwischensumme          539,00"];
const folge = (nr, datum, ueberschrift) => [...KOPF, ...(ueberschrift ? ["Rechnung " + nr] : ["                                                     Rechnung            " + nr]),
  "                                                     Rechnungsdatum      " + datum, "3    ZQAWMUSTER01       Arbeitslohn Einbau          2,50    96,00     240,00",
  "                                              Endbetrag EUR          927,01"];
// Zeilen wie aus der Texterkennung: jede Spalte eigene Zeile mit Lage; die Überschrift „Rechnung <Nr>“ in größerer Schrift
const seite = (ls, k, n, mitSeite) => { const alle = [...ls, ...(mitSeite ? [`Seite ${k} von ${n}`] : []), ...FUSS].filter((l) => l.trim());
  return { zeilen: alle.flatMap((l, i) => { const y = Math.round(4 + i * 90 / alle.length), out = []; const re = /\S+(?:\s{1,2}\S+)*/g; let m;
    while ((m = re.exec(l))) out.push({ text: m[0], y, x: Math.round(m.index / 1.2), h: i === 0 ? 3 : /^Rechnung \d/.test(m[0]) ? 2.4 : 1.6 }); return out; }) }; };
const rechnung = (nr, datum, n, mitSeite, ueberschrift) => Array.from({ length: n }, (_, k) => seite(k === 0 ? erste(nr, datum) : folge(nr, datum, ueberschrift), k + 1, n, mitSeite));
const stapel = (mitSeite, ueberschrift) => [...rechnung("0050122378", "14.03.2026", 2, mitSeite, ueberschrift), ...rechnung("0050122401", "02.04.2026", 3, mitSeite, ueberschrift),
  ...rechnung("0050122455", "20.05.2026", 1, mitSeite, ueberschrift), ...rechnung("0050122460", "21.05.2026", 2, mitSeite, ueberschrift)];
const schnitte = (s) => [...schnitteVorschlagen(s).schnitte.keys()].sort((a, b) => a - b).join(",");
for (const [name, mitSeite, ueberschrift] of [["mit „Seite k von n“", true, false], ["ohne „Seite k von n“", false, false], ["Nummer als Überschrift, mit „Seite k von n“", true, true], ["Nummer als Überschrift, ohne „Seite k von n“", false, true]]) {
  const ist = schnitte(stapel(mitSeite, ueberschrift));
  soll(`${name}: vier Rechnungen (2 + 3 + 1 + 2 Seiten) → Schnitte vor 2, 5, 6`, ist === "2,5,6", ist);
}
const m = seiteMerkmale(seite(folge("0050122378", "14.03.2026", false), 2, 2, true).zeilen);
soll("Rechnungsnummer auch aus zwei Spalten derselben Zeile („Rechnung“ … „0050122378“)", m.belegNr === "0050122378", JSON.stringify(m.belegNr));
const ks = seiteMerkmale([{ text: "12.03. Überweisung Rechnung 2026-0017 Muster GmbH", y: 30 }]);
soll("Buchungszeile „12.03. … Rechnung 2026-0017“ ist keine Rechnungsnummer der Seite", !ks.belegNr, JSON.stringify(ks.belegNr));
// Mahnung nennt die alte Nummer mit neuem Anschriftfeld und anderem Datum: kein Zwangs-Zusammenhalt
const mahnung = seite([...KOPF, "Muster Car Service Probstadt, Am Werk 29d, 01234 Probstadt", "Herrn", "Erik Probemann", "Lindenweg 4", "12345 Beispielstadt   Datum 30.04.2026", "Rechnung 0050122455", "Sehr geehrter Herr Probemann,"], 1, 1, false);
const mit = schnitte([...rechnung("0050122455", "20.05.2026", 1, false, true), mahnung]);
soll("Mahnung zur selben Rechnungsnummer (neues Anschriftfeld, anderes Datum) bleibt ein eigener Brief", mit === "1", mit);
console.log(`\n${gruen} grün, ${rot} rot (Werkstattrechnungen trennen 2.28.129)`);
process.exit(rot ? 1 : 0);
