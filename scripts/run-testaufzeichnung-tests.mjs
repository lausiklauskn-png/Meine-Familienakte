// 2.28.144 „Testaufzeichnung“: Kern (lib/testaufzeichnung.ts) und Freigabeliste aus dem Quelltext (tools/knopf-texte.mjs). Alle Angaben erfunden.
import assert from "node:assert/strict";
import { freigabe, INHALT, nurCode, testStandLesen, testText, TEST_GRENZEN } from "../lib/testaufzeichnung.ts";
import { ausgelassen, knopfTexteLesen } from "../tools/knopf-texte.mjs";
let n = 0; const probe = (name, f) => { f(); n++; console.log("🟢", name); };
const liste = knopfTexteLesen(), p = freigabe(liste);
probe("Eigene Beschriftungen und Meldungen kommen durch, Mengen in Klammern auch", () => {
  assert.ok(liste.length > 3000, String(liste.length));
  for (const t of ["Ablegen", "Einstellungen", "An Pro-App geben …", "Hier hänge ich", "Tresor einrichten", "Ordner wählen", "Gemeinsamen Tresor wählen"]) assert.equal(p(t), t);
  assert.equal(p("Das Passwort passt nicht zu diesem Tresor. Es wurde nichts verändert."), "Das Passwort passt nicht zu diesem Tresor. Es wurde nichts verändert.");
  assert.equal(freigabe([["Ablegen (", ")"]])("Ablegen (12)"), "Ablegen (12)");
});
probe("Namen, Titel, Beträge, Dateinamen, Nummern, Passwörter: nie", () => {
  for (const t of ["Hildegard Wunderlich-Test", "Mietvertrag Lindenweg 7 – Wunderlich", "214,50 €", "1.234,56 EUR", "Kontoauszug_2026-11.pdf", "SD/USB (3039-3234)/Meine Familienakte", "geheim-Wort-4711", "DE02 1203 0000 0000 2020 51", "0170 1234567", "Erfundene Beitragsrechnung der Muster Versicherung AG"]) assert.equal(p(t), INHALT, t);
});
probe("Meldung mit eingesetztem Wert: der feste Satz bleibt, der Wert wird „(Inhalt)“", () => {
  const f = freigabe([["„", "“ ließ sich nicht lesen – bitte neu hinzufügen."], ["Betrag ", " bezahlt am ", ""]]);
  assert.equal(f("„Scheidung Wunderlich.pdf“ ließ sich nicht lesen – bitte neu hinzufügen."), "„(Inhalt)“ ließ sich nicht lesen – bitte neu hinzufügen.");
  assert.equal(f("Betrag 214 bezahlt am 03.12.2026"), "Betrag (Inhalt) bezahlt am (Inhalt)");
});
probe("Gegenprobe Sperrliste: ein Filter nur nach Ziffern und Endungen ließe den Namen stehen, die Freigabeliste nicht", () => {
  const sperrliste = (t) => /\d|\.(pdf|jpg)$/i.test(t) ? INHALT : t;
  assert.equal(sperrliste("Hildegard Wunderlich-Test"), "Hildegard Wunderlich-Test"); assert.equal(p("Hildegard Wunderlich-Test"), INHALT);
});
probe("Die Liste trägt keine Personen der Beispielfamilie und keine Vornamenlisten", () => {
  const alles = liste.map((t) => t.join("…")).join("\n");
  for (const w of ["Jonna", "Mattis", "Ella ", "Petra", "Hildegard", "Schmidt"]) assert.ok(!alles.includes(w), w);
});
probe("Ausgelassene Quellen gelten auch mit Windows-Pfaden", () => { for (const x of ["lib/maske.ts", "lib\\maske.ts", "app\\sample-family.ts", "stapel-werkzeug\\kern\\benennen.ts"]) assert.ok(ausgelassen(x), x); assert.ok(!ausgelassen("app\\health-portal.tsx")); });
probe("Fehler aus Android: nur Codes aus unserem Code", () => {
  assert.equal(nurCode({ code: "FA_TRESOR_ABGEBROCHEN" }), "FA_TRESOR_ABGEBROCHEN"); assert.equal(nurCode("Ordner /storage/Wunderlich fehlt"), ""); assert.equal(nurCode(null), "");
});
probe("Bericht lesbar zum Nachspielen; Ende nach 60 Minuten; Unlesbares ist keine Aufzeichnung", () => {
  const st = { start: 1000, laeuft: true, fassung: "2.28.144", geraet: "Android 14", breite: 360, hoehe: 740, eintraege: [{ t: 1000, art: "start", s: "Startseite" }, { t: 4000, art: "tipp", s: "Startseite", k: "Ablegen", x: 10, y: 20 }, { t: 12000, art: "pause", s: "Startseite", ms: 8000 }, { t: 12500, art: "haenge-ich", s: "Eingang", k: "Finde den Knopf nicht" }] };
  const t = testText(st); assert.match(t, /\[Startseite\]\n00:00 {2}Aufzeichnung gestartet\n00:03 {2}Tipp auf „Ablegen“ \(bei 10\/20\)\n00:11 {2}… 8 s nichts getan\n\[Eingang\]\n00:12 {2}>>> HIER HÄNGE ICH: Finde den Knopf nicht/);
  assert.equal(testStandLesen(JSON.stringify(st), 5000).laeuft, true);
  const alt = testStandLesen(JSON.stringify(st), 1000 + TEST_GRENZEN.dauerMs); assert.equal(alt.laeuft, false); assert.equal(alt.eintraege.at(-1).art, "ende");
  for (const roh of [null, "kaputt", "{}", "[]"]) assert.equal(testStandLesen(roh, 1), null);
});
console.log(`Testaufzeichnung: ${n} Proben grün`);
