// 2.28.121 Block B (KI und Namen). Erfundene Beispiele, jede Probe mit Gegenprobe.
import assert from "node:assert/strict";
import { dokumentBereich } from "../lib/document-library.ts";
import { readIntakeMetadata } from "../lib/document-intake-metadata.ts";
import { organizerUebernahme, organizerSchluessel, ablageTitel } from "../lib/organizer-uebernahme.ts";
import { betragBrutto } from "../lib/betrag-brutto.ts";
import { erkenneBetrag } from "../lib/sortierkern/erkennen.ts";

let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`🟢 ${name}`); };
const dok = (notes, category = "Auto & Mobilität") => ({ id: "d1", title: "Bescheinigung · DEKRA · 02.04.2024", category, originalName: "20261211 2342 – Brief 9 von 10.pdf", notes, documentDate: "2024-04-02", createdAt: "2026-12-15T10:00:00Z" });

test("Organizer-Bereich gilt in der Bibliothek (Klaus: DEKRA „Auto & Mobilität“ stand unter „Gesundheit & Pflege“)", () => {
  const notiz = "Im Datei-Organizer eingeordnet: Auto & Mobilität · Art: Bescheinigung · Absender: DEKRA · Datenschutz: besonders geschützt (Gesundheit) · Eingang: Datei-Organizer";
  assert.equal(readIntakeMetadata(notiz).lifeArea, "Auto & Mobilität");
  assert.equal(dokumentBereich(dok(notiz)), "Auto & Mobilität");
  // Gegenprobe alter Stand: ohne erkannten Vermerk riet die Bibliothek aus „Gesundheit“ im Text
  const alt = notiz.replace("Im Datei-Organizer eingeordnet: Auto & Mobilität · ", "");
  assert.equal(dokumentBereich(dok(alt)), "Gesundheit & Pflege");
  assert.equal(readIntakeMetadata("Von KI eingeordnet: Versicherungen · Art: Police").lifeArea, "Versicherungen");
  assert.equal(readIntakeMetadata("FaWoGa: Haus & Wohnung · Im Datei-Organizer eingeordnet: Auto & Mobilität").lifeArea, "Haus & Wohnung"); // ausdrücklich gewählt geht vor
});

const eintrag = (pfad, groesse, mehr = {}) => ({ pfad, name: pfad, groesse, pruefstand: "frei", nummern: [], sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Auto & Mobilität", ...mehr });
const index = (dateien) => JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-15T08:00:00.000Z", dateien });
test("Titel aus dem Organizer: nie „Brief n von m“ → „Art · Absender · Datum“; ein guter Name bleibt (Gegenprobe)", () => {
  const schlecht = { name: "20261211 2342 – Brief 9 von 10.pdf", size: 900 }, gut = { name: "TÜV-Bericht Kombi.pdf", size: 800 };
  const u = organizerUebernahme(index([
    eintrag(schlecht.name, 900, { schriftstueck: "Bescheinigung", absender: "DEKRA", datum: "2024-04-02" }),
    eintrag(gut.name, 800, { schriftstueck: "Prüfbericht", absender: "GTÜ", datum: "2026-08-25" }),
  ]), [schlecht, gut], ["Auto & Mobilität"], "2026-12-15");
  assert.equal(u.vorschlaege.get(organizerSchluessel(schlecht)).fertig.titel, "Bescheinigung · DEKRA · 02.04.2024");
  assert.equal(u.vorschlaege.get(organizerSchluessel(gut)).fertig.titel, "TÜV-Bericht Kombi");
  assert.equal(ablageTitel({ art: "Rechnung", absender: "unbekannt", datum: null }), "Rechnung");
  assert.equal(ablageTitel({}), "");
});
// Erfundene Rechnungen wie in Klaus' Fund: Kern lieferte Netto/Einzelposten (5,04 / 106,72 / 1,00) statt 6,00 / 127,00 / 85,00.
const R1 = "Bäckerei Probe\nBrötchen 6 x 1,00 €\nNettobetrag 5,04 €\nMwSt 7 % 0,96 €\nGesamtbetrag 6,00 €";
const R2 = "Werkstatt Musterhausen\nRechnung Nr. 4711\nArbeitslohn 80,00 €\nMaterial 26,72 €\nNettobetrag 106,72 €\nzzgl. 19 % MwSt 20,28 €\nZu zahlen: 127,00 €";
const R3 = "Beispiel-Versand\nPos. 1 Kabel 1,00 €\nPos. 2 Lampe 84,00 €\nSumme 85,00 €\nenthaltene USt 13,57 €";
test("Betrag = Gesamt/zu zahlen, nie Netto/MwSt/Einzelposten (Kern d8fada2 stimmt jetzt überein)", () => {
  assert.deepEqual([R1, R2, R3].map((t) => betragBrutto(t)?.wert), ["6,00 €", "127,00 €", "85,00 €"]);
  // 2.28.124: der Kern (Datei-Organizer d8fada2, DO #183) ist inzwischen selbst korrigiert – früher lieferte er „5,04 €“/„106,72 €“ (Netto).
  // Die Probe hält jetzt fest, dass Kern und Akte übereinstimmen (fällt der Kern zurück, wird es hier rot).
  const kern = [R1, R2].map((t) => erkenneBetrag(t)?.wert);
  assert.deepEqual(kern, ["6,00 €", "127,00 €"]);
  assert.equal(betragBrutto("Brief ohne Geld"), null);
  assert.equal(betragBrutto("Nettobetrag 5,04 €\nMwSt 0,96 €"), null); // nur Netto/Steuer → kein Betrag statt eines falschen
});
{ // 2.28.124: Gehaltsabrechnung → Auszahlung (netto nach Abzügen); Rechnung bleibt brutto. Erfunden.
  const lohn = "Musterwerk Beispielstadt GmbH\nEntgeltabrechnung für März 2026\nGesamtbrutto 3.210,00 EUR\nLohnsteuer 412,33 EUR\nSozialversicherung 655,12 EUR\nNettobetrag 2.142,55 EUR\nVermögenswirksame Leistung 40,00 EUR\nAuszahlungsbetrag 2.102,55 EUR";
  assert.equal(betragBrutto(lohn)?.wert, "2.102,55 €");
  assert.equal(betragBrutto("Rechnung Nr. 7\nNettobetrag 100,00 €\nMwSt 19,00 €\nGesamtbetrag 119,00 €")?.wert, "119,00 €");
  globalThis.__gehaltBetragAlt = true; const alt = betragBrutto(lohn)?.wert; delete globalThis.__gehaltBetragAlt;
  assert.notEqual(alt, "2.102,55 €");
  n++; console.log(`🟢 Gehaltsabrechnung: Betrag = Auszahlung 2.102,55 € (nicht Gesamtbrutto); Rechnung bleibt 119,00 €; Gegenprobe alter Stand: ${alt}`);
}
console.log(`KI und Namen (121-B): ${n} grün`);
