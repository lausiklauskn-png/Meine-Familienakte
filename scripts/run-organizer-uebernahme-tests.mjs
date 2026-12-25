import { organizerGegenstueck } from "../lib/organizer-aktualisieren.ts";
import assert from "node:assert/strict";
import { titelSaeubern, ablageTitel, organizerUebernahme, organizerIndexText, organizerSchluessel, ORGANIZER_INDEX_MAX } from "../lib/organizer-uebernahme.ts";
import { indexMitTexten, organizerRahmenPlan, organizerRahmenAntwort } from "../lib/organizer-rahmen.ts";
import { organizerTextAnhaengen } from "../lib/central-intake.ts";
import { grundFuerOrganizer, dateiKopieren } from "../app/organizer-annahme.ts";

// Erfundene Beispiele. Der Index hat die Form, die der Datei-Organizer schreibt (lib/index-format.ts dort).
const BEREICHE = ["Wohnen", "Versicherungen", "Archiv"];
const eintrag = (pfad, groesse, mehr = {}) => ({ pfad, name: pfad, groesse, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], sicherheit: {}, gruende: {}, kurzfassung: "", paperless: { tags: [] }, ...mehr });
const index = (dateien, extra = {}) => JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-11-16T08:00:00.000Z", app: "Datei-Organizer Pro 0.4.12", hinweis: "", dateien, lernregeln: [], verlauf: [], ...extra });
const brief = { name: "Nebenkosten 2025.pdf", size: 1200 }, kopie = { name: "Nebenkosten 2025 (1).pdf", size: 1200 }, fremd = { name: "Urlaub.jpg", size: 99 };
let count = 0;
const test = (name, fn) => { fn(); count++; console.log(`🟢 ${name}`); };

test("Organizer: Bereich, Art und Hinweis reisen als Vorschlag mit", () => {
  const r = organizerUebernahme(index([eintrag(brief.name, 1200, { kategorie: "Wohnen", schriftstueck: "Abrechnung", absender: "Hausverwaltung Musterhof", datum: "2026-03-04", frist: "2026-04-01", betrag: "214,50 €", archivnummer: "A-0007", sicherheit: { kategorie: "von dir", absender: "sicher", frist: "bitte prüfen" } })]), [brief, fremd], BEREICHE);
  assert.equal(r.ok, true); assert.equal(r.vorschlaege.size, 1);
  const v = r.vorschlaege.get(organizerSchluessel(brief));
  assert.equal(v.vorschlag.quelle, "Datei-Organizer"); assert.equal(v.vorschlag.lebensbereich, "Wohnen"); assert.equal(v.vorschlag.dokumentart, "Abrechnung");
  assert.match(v.vorschlag.hinweis, /Absender: Hausverwaltung Musterhof · Datum: 04\.03\.2026 · Frist: 01\.04\.2026 · Betrag: 214,50 € · Archivnummer: A-0007/);
  assert.match(v.vorschlag.hinweis, /von dir bestätigt: Bereich/); assert.match(v.vorschlag.hinweis, /noch unsicher: Frist/);
  assert.equal(v.hinweis, "");
});
test("2.28.122: Index-Feld vorgang → fertig mit „als Vorgang anlegen/verknüpfen“ und im Hinweis; ohne Feld kein Vorgang (Gegenprobe)", () => {
  const r = organizerUebernahme(index([eintrag(brief.name, 1200, { kategorie: "Wohnen", vorgang: "Nebenkosten Lindenweg 2025", sicherheit: { kategorie: "von dir" } }), eintrag(fremd.name, 99, { kategorie: "Wohnen", sicherheit: { kategorie: "von dir" } })]), [brief, fremd], BEREICHE);
  const v = r.vorschlaege.get(organizerSchluessel(brief));
  assert.equal(v.fertig.vorgang, "Nebenkosten Lindenweg 2025"); assert.equal(v.fertig.vorgangAnlegen, true); assert.match(v.vorschlag.hinweis, /Vorgang: Nebenkosten Lindenweg 2025/);
  const w = r.vorschlaege.get(organizerSchluessel(fremd));
  assert.equal(w.fertig.vorgang, null); assert.equal(w.fertig.vorgangAnlegen, false);
  const lang = organizerUebernahme(index([eintrag(brief.name, 1200, { kategorie: "Wohnen", vorgang: "x".repeat(300), sicherheit: { kategorie: "von dir" } })]), [brief], BEREICHE);
  assert.equal(lang.vorschlaege.get(organizerSchluessel(brief)).fertig.vorgang, null, "über 120 Zeichen: verworfen wie jedes zu lange Feld");
});
test("2.28.122: Index-`text` reist je Datei mit (Zeilenwechsel bleiben, Steuerzeichen fallen weg) – ohne `text` keiner (Gegenprobe)", () => {
  const r = organizerUebernahme(index([eintrag(brief.name, 1200, { kategorie: "Wohnen", text: "Seite 1\nSeite 2\u0007\tEnde" }), eintrag(fremd.name, 99, { kategorie: "Wohnen" })]), [brief, fremd], BEREICHE);
  assert.equal(r.vorschlaege.get(organizerSchluessel(brief)).text, "Seite 1\nSeite 2\tEnde");
  assert.equal(r.vorschlaege.get(organizerSchluessel(fremd)).text, undefined);
});
test("2.28.122: Text aus der Übergabe-Nachricht füllt den Index, überschreibt aber keinen vorhandenen", () => {
  const ix = index([eintrag("Brief A.pdf", 10, { kategorie: "Wohnen" }), eintrag("Brief B.pdf", 20, { kategorie: "Wohnen", text: "vom Index" })]);
  const j = JSON.parse(indexMitTexten(ix, new Map([["brief a.pdf", "aus der Nachricht"], ["brief b.pdf", "nicht nehmen"]])));
  assert.equal(j.dateien[0].text, "aus der Nachricht"); assert.equal(j.dateien[1].text, "vom Index");
  assert.equal(indexMitTexten("kein json", new Map([["x", "y"]])), "kein json");
});
test("2.28.122: Organizer-Text am Eingang – längerer Text ersetzt den kürzeren gelesenen (gescannt: leer), kürzerer nicht (Gegenprobe)", () => {
  const gescannt = organizerTextAnhaengen({ analysis: { contentHint: "" } }, "ganzer Text aller Seiten");
  assert.equal(gescannt.analysis.contentHint, "ganzer Text aller Seiten"); assert.equal(gescannt.organizerText, "ganzer Text aller Seiten");
  const voll = organizerTextAnhaengen({ analysis: { contentHint: "eine lange vorhandene Textebene mit viel mehr Inhalt" } }, "kurz");
  assert.equal(voll.analysis.contentHint, "eine lange vorhandene Textebene mit viel mehr Inhalt");
  assert.deepEqual(organizerTextAnhaengen({ analysis: null }, ""), { analysis: null });
});
test("Organizer: unbekannter Bereich wird nicht vorgeschlagen, Größe muss passen", () => {
  const r = organizerUebernahme(index([eintrag(brief.name, 1200, { kategorie: "Erfundener Bereich", schriftstueck: "Rechnung" }), eintrag(fremd.name, 100, { kategorie: "Wohnen" })]), [brief, fremd], BEREICHE);
  assert.equal(r.vorschlaege.get(organizerSchluessel(brief)).vorschlag.lebensbereich, undefined);
  assert.equal(r.vorschlaege.has(organizerSchluessel(fremd)), false, "andere Größe = andere Datei");
});
test("Organizer: eigene Kategorie reist nur mit, wenn sie dort von Hand gesetzt wurde", () => {
  const neu = { kategorie: "Ehrenamt Musterverein", sicherheit: { kategorie: "von dir" } };
  const r = organizerUebernahme(index([eintrag(brief.name, 1200, neu), eintrag(kopie.name, 1200, { kategorie: "Ehrenamt Musterverein", sicherheit: { kategorie: "sicher" } }), eintrag(fremd.name, 99, { kategorie: "wohnen", sicherheit: { kategorie: "von dir" } })]), [brief, kopie, fremd], BEREICHE);
  const v = r.vorschlaege.get(organizerSchluessel(brief)).vorschlag;
  assert.equal(v.lebensbereich, "Ehrenamt Musterverein");
  assert.match(v.hinweis, /Neuer Bereich aus dem Organizer: „Ehrenamt Musterverein“/);
  assert.equal(r.vorschlaege.get(organizerSchluessel(kopie))?.vorschlag.lebensbereich, undefined, "nicht von Hand = kein neuer Bereich");
  const w = r.vorschlaege.get(organizerSchluessel(fremd)).vorschlag;
  assert.equal(w.lebensbereich, "Wohnen", "vorhandener Bereich in seiner Schreibweise, kein zweiter");
  assert.doesNotMatch(w.hinweis || "", /Neuer Bereich/);
  const lang = organizerUebernahme(index([eintrag(brief.name, 1200, { kategorie: "x".repeat(61), sicherheit: { kategorie: "von dir" } })]), [brief], BEREICHE);
  assert.equal(lang.vorschlaege.get(organizerSchluessel(brief))?.vorschlag.lebensbereich, undefined);
});
test("Organizer: Doppelte bleiben im Ordner, wenn das Gegenstück dort liegt", () => {
  const liste = [eintrag(brief.name, 1200, { kategorie: "Wohnen" }), eintrag(kopie.name, 1200, { pruefstand: "doppelt", doppeltVon: brief.name })];
  const r = organizerUebernahme(index(liste), [brief, kopie], BEREICHE);
  assert.deepEqual([...r.doppelt], [organizerSchluessel(kopie)]); assert.equal(r.vorschlaege.has(organizerSchluessel(kopie)), false);
  const ohne = organizerUebernahme(index(liste), [kopie], BEREICHE);
  assert.equal(ohne.doppelt.size, 0, "fehlt das Gegenstück im Ordner, wird die Datei geholt");
});
test("Organizer: mit großer KI sortiert (Index „von dir“) gilt als bestätigt, auch eine neue Kategorie", () => {
  // Datei-Organizer 29.11.2026: was mit „Alles übernehmen“ aus dem Plan einer großen KI kam, steht im Index als „von dir“.
  const alle = { kategorie: "von dir", schriftstueck: "von dir", absender: "von dir", frist: "von dir" };
  const r = organizerUebernahme(index([eintrag(brief.name, 1200, { kategorie: "Ehrenamt Musterverein", schriftstueck: "Rechnung", absender: "Musterverein e. V.", frist: "2027-01-15", sicherheit: alle })]), [brief], BEREICHE);
  const v = r.vorschlaege.get(organizerSchluessel(brief)).vorschlag;
  assert.equal(v.lebensbereich, "Ehrenamt Musterverein");
  assert.match(v.hinweis, /von dir bestätigt: Bereich/); assert.doesNotMatch(v.hinweis, /unsicher/);
});
test("Organizer: gesperrte Datei kommt mit Warnung", () => {
  const r = organizerUebernahme(index([eintrag(brief.name, 1200, { pruefstand: "auffällig", auffaellig: "Endung passt nicht zum Inhalt" })]), [brief], BEREICHE);
  assert.match(r.vorschlaege.get(organizerSchluessel(brief)).hinweis, /gesperrt: Endung passt nicht zum Inhalt/);
});
test("Organizer: Unterordner, Pfade, Steuerzeichen und doppelte Einträge bleiben wirkungslos", () => {
  const r = organizerUebernahme(index([eintrag("Unter/" + brief.name, 1200, { kategorie: "Wohnen" }), eintrag("..\\" + brief.name, 1200, { kategorie: "Wohnen" }), eintrag(fremd.name, 99, { kategorie: "Wohnen" }), eintrag(fremd.name, 99, { kategorie: "Archiv" }), eintrag(kopie.name, 1200, { kategorie: "Wohnen\u0007", schriftstueck: "x".repeat(101) })]), [brief, kopie, fremd], BEREICHE);
  assert.equal(r.ok, true); assert.equal(r.vorschlaege.size, 0);
});
test("Organizer: fremde, neuere, kaputte und zu große Indexe werden abgewiesen", () => {
  for (const t of ["{", JSON.stringify({ format: "anders", fassung: 1, dateien: [] }), index([], { fassung: 2 }), index([], { dateien: "nein" }), " ".repeat(ORGANIZER_INDEX_MAX + 1)]) {
    const r = organizerUebernahme(t, [brief], BEREICHE);
    assert.equal(r.ok, false); assert.ok(r.grund); assert.equal(r.vorschlaege.size, 0); assert.equal(r.doppelt.size, 0);
  }
});
// B3 (10.12.2026): aus dem Organizer-Klon kommen Pfade mit Unterordnern. Flach gemacht greift die Sortierung; ein Name in zwei
// Unterordnern bekommt keine (nichts geraten). Gegenprobe: derselbe Index ungeflacht → keine Sortierung.
test("Organizer im Rahmen: Unterordner flach, gleicher Name zweimal ohne Sortierung", () => {
  const zwei = { name: "Zweimal.pdf", size: 77 };
  const roh = index([eintrag("Wohnen/" + brief.name, 1200, { kategorie: "Wohnen", sicherheit: { kategorie: "von dir" } }), eintrag("A/Zweimal.pdf", 77, { kategorie: "Wohnen" }), eintrag("B/Zweimal.pdf", 77, { kategorie: "Archiv" }), eintrag("Wohnen/Alt/" + kopie.name, 1200, { pruefstand: "doppelt", doppeltVon: "Wohnen/" + brief.name })]);
  const plan = organizerRahmenPlan(roh, [{ pfad: "Wohnen/" + brief.name, name: brief.name, size: 1200 }, { pfad: "A/Zweimal.pdf", ...zwei }, { pfad: "B/Zweimal.pdf", ...zwei }, { pfad: "Wohnen/Alt/" + kopie.name, name: kopie.name, size: 1200 }]);
  assert.deepEqual(plan.mehrdeutig, ["zweimal.pdf"]);
  const r = organizerUebernahme(plan.index, [brief, kopie], BEREICHE);
  assert.equal(r.vorschlaege.get(organizerSchluessel(brief))?.vorschlag.lebensbereich, "Wohnen");
  assert.ok(r.vorschlaege.get(organizerSchluessel(brief))?.fertig, "bestätigt = fertig");
  assert.ok(r.doppelt.has(organizerSchluessel(kopie)), "doppeltVon zeigt auf den flachen Namen");
  const r2 = organizerUebernahme(plan.index, [zwei, zwei], BEREICHE);
  assert.equal(r2.vorschlaege.size, 0);
  // Gegenprobe: ungeflacht greift nichts
  assert.equal(organizerUebernahme(roh, [brief, kopie], BEREICHE).vorschlaege.size, 0);
  assert.equal(organizerRahmenPlan("{", []).index, null);
});
// DO #158 (15.12.2026): Mail-Anhänge kommen als „Mail.eml/Anhang.pdf“ – Dateiname = alles nach dem letzten „/“; die Sortierung greift.
test("Organizer im Rahmen: Mail-Anhang „Mail.eml/Anhang.pdf“ bekommt seine Sortierung", () => {
  const anhang = { name: "Anhang Probe.pdf", size: 4321 };
  const roh = index([eintrag("Post Probe.eml/Anhang Probe.pdf", 4321, { kategorie: "Wohnen", sicherheit: { kategorie: "von dir" } })]);
  const plan = organizerRahmenPlan(roh, [{ pfad: "Post Probe.eml/Anhang Probe.pdf", ...anhang }]);
  assert.equal(organizerUebernahme(plan.index, [anhang], BEREICHE).vorschlaege.get(organizerSchluessel(anhang))?.vorschlag.lebensbereich, "Wohnen");
  // Gegenprobe: ungeflacht (voller Pfad) findet die Akte den Anhang nicht
  assert.equal(organizerUebernahme(roh, [anhang], BEREICHE).vorschlaege.size, 0);
});
// Klaus 30.11.2026: einzeln hereingekommen (Download „organizer-index (1).json“) wird der Index am Inhalt erkannt, nie als Unterlage.
const datei = (name, text) => ({ name, size: text.length, text: async () => text });
for (const [name, text, soll] of [["organizer-index (1).json", index([]), true], ["sortierung.json", index([]), true], ["organizer-index.json", JSON.stringify({ format: "anders" }), false], ["notiz.json", "{", false], ["organizer-index.txt", index([]), false]]) {
  const r = await organizerIndexText(datei(name, text));
  assert.equal(!!r, soll, `${name} ${soll ? "ist" : "ist kein"} Index`); count++;
}
// E5/E6/R5 (HS2 14.12.2026): Antwort an den Organizer sagt, was in die Akte geht und was dort bleibt – nie „im Eingang“.
test("Antwort an den Organizer: abgelegt / bleibt hier / nicht lesbar beim Namen, kein Abfluss in den Eingang", () => {
  const t = organizerRahmenAntwort({ angenommen: 1, unbestaetigt: 2, fehlt: ["Kaputt.pdf"], mehrdeutig: 0, fehlen: 0, ohneIndex: false });
  assert.match(t, /1 Datei wird in die Familienakte abgelegt/); assert.match(t, /2 Dateien bleiben hier: noch nicht von dir bestätigt/); assert.match(t, /Nicht lesbar: „Kaputt\.pdf“ – bitte neu hinzufügen/);
  assert.doesNotMatch(t, /Eingang/);
  assert.match(organizerRahmenAntwort({ angenommen: 0, unbestaetigt: 3, fehlt: [], mehrdeutig: 0, fehlen: 0, ohneIndex: false }), /^Nichts in die Familienakte abgelegt\. 3 Dateien bleiben hier/);
});
test("Grund je Datei für den Organizer: verständlich, ohne „✎“ (Gegenprobe: roher Grund des Eingangs enthielte ihn)", () => {
  const roh = "mögliche Dublette – bitte einzeln prüfen (✎)";
  assert.match(roh, /✎/);
  assert.equal(grundFuerOrganizer(roh), "Liegt schon in der Familienakte (gleicher Inhalt) – nicht noch einmal abgelegt.");
  assert.equal(grundFuerOrganizer("bitte einzeln prüfen (✎)", "Datei beschädigt."), "Datei beschädigt.");
  assert.match(grundFuerOrganizer("zu groß für dieses Gerät – einzeln prüfen und verkleinern (✎)"), /^Zu groß für dieses Gerät – bitte vorher verkleinern/);
  assert.equal(grundFuerOrganizer("unsicher – bitte ansehen"), "unsicher – bitte ansehen");
  assert.equal(grundFuerOrganizer(null), "Ließ sich nicht ablegen.");
});
// P0: die Akte liest jede Datei vollständig zu sich; was sich nicht (ganz) lesen lässt, ist „nicht lesbar“ statt eines toten Verweises.
{
  const ganz = await dateiKopieren(new Blob(["Erfundener Brief."], { type: "text/plain" }), "Brief.txt");
  assert.ok(ganz instanceof File && ganz.name === "Brief.txt" && (await ganz.text()) === "Erfundener Brief."); count++;
  const kaputt = { size: 10, type: "text/plain", arrayBuffer: async () => { throw new Error("NotReadableError"); } };
  assert.equal(await dateiKopieren(kaputt, "Weg.txt"), null); count++;
  const kurz = { size: 10, type: "text/plain", arrayBuffer: async () => new ArrayBuffer(3) };
  assert.equal(await dateiKopieren(kurz, "Halb.txt"), null); count++;
  console.log("🟢 Datei vollständig zur Akte kopieren; unlesbar oder halb gelesen = nicht lesbar (Gegenproben)");
}
test("2.28.124 (Klaus, Tablet): ohne Briefdatum kein Datum im Titel – weder Übergabetag aus dem Index noch angehängt am Organizer-Titel; echtes Datum reist als Briefdatum mit", () => {
  const scan = { name: "20261217 0812 – Brief 3 von 27.pdf", size: 1300 };
  const H = "2026-12-17", fertigVon = (mehr) => organizerUebernahme(index([eintrag(scan.name, 1300, { kategorie: "Wohnen", schriftstueck: "Arbeitsverhältnis", absender: "Muster Post AG", sicherheit: { kategorie: "von dir" }, ...mehr })]), [scan], BEREICHE, H).vorschlaege.get(organizerSchluessel(scan)).fertig;
  const heute = fertigVon({ datum: H });
  assert.equal(heute.titel, "Arbeitsverhältnis · Muster Post AG"); assert.equal(heute.datum, undefined);
  const imTitel = fertigVon({ titel: "Arbeitsverhältnis · Muster Post AG · 17.12.2026" });
  assert.equal(imTitel.titel, "Arbeitsverhältnis · Muster Post AG");
  const echt = fertigVon({ datum: "2026-03-04", titel: "Arbeitsverhältnis · Muster Post AG · 04.03.2026" });
  assert.equal(echt.titel, "Arbeitsverhältnis · Muster Post AG · 04.03.2026"); assert.equal(echt.datum, "2026-03-04");
  assert.equal(fertigVon({ datum: "2026-03-04" }).titel, "Arbeitsverhältnis · Muster Post AG · 04.03.2026");
  const bestaetigt = fertigVon({ datum: H, sicherheit: { kategorie: "von dir", datum: "von dir" } });
  assert.equal(bestaetigt.datum, H); assert.match(bestaetigt.titel, /17\.12\.2026$/);
  globalThis.__titelDatumAlt = true; const alt = fertigVon({ datum: H }); delete globalThis.__titelDatumAlt;
  assert.equal(alt.titel, "Arbeitsverhältnis · Muster Post AG · 17.12.2026");
});
test("2.28.124 Titel säubern: Trennstrich am Ende weg, „&“ bleibt, Zeitraum („ab …“, „vom … bis …“) nie Titelteil, kein Teil doppelt; Gegenprobe alter Stand", () => {
  assert.equal(ablageTitel({ art: "Arbeitsverhältnis", absender: "Muster Werbe-", datum: "1999-02-15" }), "Arbeitsverhältnis · Muster Werbe · 15.02.1999");
  assert.equal(ablageTitel({ art: "Arbeitsvertrag", absender: "B&R Muster Logistik GmbH" }), "Arbeitsvertrag · B&R Muster Logistik GmbH");
  assert.equal(titelSaeubern("Arbeitsverhältnis · ab 01.02.1997 · Muster Transport · 01.02.1997"), "Arbeitsverhältnis · Muster Transport · 01.02.1997");
  assert.equal(titelSaeubern("Versicherungsnachweis vom 01.01.1996 bis 31.12.1996 · Muster Post AG"), "Versicherungsnachweis · Muster Post AG");
  assert.equal(titelSaeubern("Rechnung · Muster GmbH · Muster GmbH"), "Rechnung · Muster GmbH");
  globalThis.__titelSaeubernAlt = true; const alt = titelSaeubern("Arbeitsverhältnis · ab 01.02.1997 · Muster Transport · 01.02.1997"); delete globalThis.__titelSaeubernAlt;
  assert.equal(alt, "Arbeitsverhältnis · ab 01.02.1997 · Muster Transport · 01.02.1997");
});
test("2.28.139 Bearbeitete Fassung mit ihrem Original: das unbestätigte Original kommt mit (Einordnung der Fassung, keine zweite Frist, eigener Titel), Gesperrtes nicht; Gegenprobe alter Stand: es bliebe liegen", () => {
  const sha = "a".repeat(64), sauber = "b".repeat(64), O = { name: "Police.pdf", size: 900 }, F = { name: "Police – bearbeitet.pdf", size: 950 }, X = { name: "Fremd.pdf", size: 70 };
  const fassung = eintrag(F.name, F.size, { sha256: "c".repeat(64), fassungVon: sha, kategorie: "Wohnen", schriftstueck: "Police", absender: "Muster AG", frist: "2099-05-01", sicherheit: { kategorie: "von dir" } });
  const lauf = (orig, dateien = [O, F, X]) => organizerUebernahme(index([eintrag(O.name, O.size, orig), fassung, eintrag(X.name, X.size, { sha256: "d".repeat(64), kategorie: "Wohnen" })]), dateien, BEREICHE, "2026-12-22").vorschlaege;
  for (const orig of [{ sha256: sha, titel: "Police alt", kategorie: "Wohnen" }, { sha256: sauber, bereinigtVon: sha, titel: "Police alt", kategorie: null, schriftstueck: null, absender: null }]) {
    const v = lauf(orig), o = v.get(organizerSchluessel(O))?.fertig, f = v.get(organizerSchluessel(F))?.fertig;
    assert.equal(o?.begleitOriginal, true); assert.equal(o.bereich, "Wohnen"); assert.equal(o.art, "Police"); assert.equal(o.titel, "Police alt"); assert.deepEqual(o.fristen, []); assert.equal(o.fassungVon, undefined);
    assert.equal(f.fassungVon, sha); assert.equal(f.begleitOriginal, undefined); assert.equal(f.fristen.length, 1); assert.equal(v.get(organizerSchluessel(X))?.fertig, undefined, "fremde Datei bleibt unbestätigt");
  }
  assert.equal(lauf({ sha256: sha }, [O]).get(organizerSchluessel(O))?.fertig?.begleitOriginal, true, "Original kommt später allein an (Pro-Tresor)");
  assert.equal(lauf({ sha256: sha, pruefstand: "auffällig", auffaellig: "Skript" }).get(organizerSchluessel(O))?.fertig, undefined, "gesperrt bleibt gesperrt");
  assert.equal(lauf({ sha256: sha, kategorie: "Wohnen", sicherheit: { kategorie: "von dir" } }).get(organizerSchluessel(O))?.fertig?.begleitOriginal, undefined, "selbst bestätigt: wie bisher");
  globalThis.__fassungVonAlt = true; const alt = lauf({ sha256: sha, kategorie: "Wohnen" }); delete globalThis.__fassungVonAlt;
  assert.equal(alt.get(organizerSchluessel(O))?.fertig, undefined); assert.equal(alt.get(organizerSchluessel(F)).fertig.fassungVon, undefined);
});
test("2.28.139 Eine Fassung ist nie ihr Original: gleicher Name und gleiche Größe treffen es nicht (Gegenprobe alter Stand träfe es)", () => {
  const sha = "a".repeat(64), orig = { id: "O", checksum: sha, originalName: "Police.pdf", sizeBytes: 900 }, neu = { checksum: "c".repeat(64), fassungVon: sha, name: "Police.pdf", size: 900 };
  assert.equal(organizerGegenstueck([orig], neu), null); assert.equal(organizerGegenstueck([{ ...orig, checksum: "e".repeat(64), original: { checksum: sha } }], neu), null);
  assert.equal(organizerGegenstueck([orig, { id: "F", checksum: neu.checksum, originalName: "Police – bearbeitet.pdf", sizeBytes: 950 }], neu)?.doc.id, "F");
  globalThis.__fassungVonAlt = globalThis.__nameGroesseAlt = globalThis.__textAlleinAlt = true; const alt = organizerGegenstueck([orig], neu); delete globalThis.__fassungVonAlt; delete globalThis.__nameGroesseAlt; delete globalThis.__textAlleinAlt; // alle Regeln wie bis 2.28.138 (seit 2.28.144 zählt Name + Größe gar nicht mehr)
  assert.equal(alt?.doc.id, "O");
});
test("2.28.141 `titelVonHand`: von Hand bleibt genau, automatisch nach Schema, ohne Feld wie bisher; Gegenprobe alter Stand", () => {
  const titel = (name, extra) => { const D = { name: "RG-4711 final (2).pdf", size: 5 };
    return organizerUebernahme(index([eintrag(D.name, D.size, { name, kategorie: "Wohnen", schriftstueck: "Rechnung", absender: "Probewerk GmbH", datum: "2024-03-05", sicherheit: { kategorie: "von dir" }, ...extra })]), [D], BEREICHE, "2026-12-23").vorschlaege.get(organizerSchluessel(D)).fertig.titel; };
  const schema = "Rechnung · Probewerk · 05.03.2024"; // gemeinsamer Namensbaustein: Absender kurz, ohne Rechtsform
  assert.equal(titel("RG-4711 final (2).pdf", { titelVonHand: false }), schema);
  assert.equal(titel("RG-4711 final (2).pdf", { titelVonHand: true }), "RG-4711 final (2)");
  assert.equal(titel("Scan 12.pdf", { titelVonHand: true }), "Scan 12", "auch ein karger Name bleibt, wenn er von Hand ist");
  assert.equal(titel("HU 2024 · Probewerk · 05.03.2024.pdf", { titelVonHand: false }), "HU 2024 · Probewerk · 05.03.2024", "ein Name aus Teilen bleibt");
  assert.equal(titel("RG-4711 final (2).pdf", { titelVonHand: false, schriftstueck: null }), "RG-4711 final (2)", "ohne Art kein Schema");
  assert.equal(titel("auszug_3.pdf", { titelVonHand: false, schriftstueck: "Kontoauszug", absender: "Muster Sparkasse", konto: "1234567 (BLZ 37050198)", zeitraum: { von: "2015-03-01", bis: "2015-03-31" }, betrifft: "Erika Probe" }), "Kontoauszug · Muster Sparkasse · …4567 · Erika Probe · 01.–31.03.2015");
  assert.equal(titel("RG-4711 final (2).pdf", {}), "RG-4711 final (2)", "älterer Organizer"); assert.equal(titel("RG-4711 final (2).pdf", { titelVonHand: "ja" }), "RG-4711 final (2)", "kein Wahrheitswert zählt nicht");
  globalThis.__titelVonHandAlt = true; const alt = titel("RG-4711 final (2).pdf", { titelVonHand: false }); delete globalThis.__titelVonHandAlt; assert.equal(alt, "RG-4711 final (2)");
});
console.log(`Organizer-Übernahme: ${count} grün`);
