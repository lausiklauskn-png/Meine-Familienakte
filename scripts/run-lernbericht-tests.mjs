// Lernbericht (HS2 10.12.2026): nur Zählwerte – Texte, Namen, Dateinamen, Nummern fallen heraus; feste Abschnitte; Größe begrenzt.
// Gegenprobe: ein Satz als Wert oder ein Dateiname als Schlüssel stünde sonst im Bericht.
import assert from "node:assert/strict";
import * as lernbericht from "../lib/lernbericht.ts";
const { lernberichtText, lernWerteSaeubern, lernAddieren, lernSchluesselGueltig, LERN_GRENZEN } = lernbericht;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`🟢 ${name}`); };
const ERFUNDEN = { "Brief an Familie Wolkenhaus": 3, "Garantiebeleg_Lavorix.pdf": 1, "korrektur.titel": 4, "kennzeichen-XY-AB-1234": 2, saetze: "Hallo Wolkenhaus", "trenn.vorschlag-ok": 7.6, negativ: -2, unendlich: Infinity, "12345": 9 };
test("Säubern: nur feste Kennungen mit Zahlen; Sätze, Dateinamen, Nummern, Texte, negative/unendliche Werte fallen heraus", () => {
  assert.deepEqual(lernWerteSaeubern(ERFUNDEN), { "korrektur.titel": 4, "trenn.vorschlag-ok": 8 });
  assert.equal(lernWerteSaeubern("Wolkenhaus").constructor, Object);
  assert.deepEqual(lernWerteSaeubern(["a", 1]), {});
  assert.equal(lernSchluesselGueltig("seite.documents"), true);
  assert.equal(lernSchluesselGueltig("rechnung.pdf"), false);
  assert.equal(lernSchluesselGueltig("x".repeat(LERN_GRENZEN.schluesselLaenge + 1)), false);
});
test("Bericht: Kopf, vier Abschnitte in fester Reihenfolge, leere mit Hinweis; kein Wort aus den Unterlagen", () => {
  const t = lernberichtText({ app: "Familienakte", fassung: "2.28.115", erstellt: "2026-12-10", werte: { stapel: ERFUNDEN, bedienung: { "seite.inbox": 5 } } });
  const k = ["[Texterkennung]", "[Stapeltrennung]", "[Sortieren (Organizer)]", "[Bedienung]"].map((a) => t.indexOf(a));
  assert.ok(k.every((x, i) => x > 0 && (i === 0 || x > k[i - 1])), t);
  assert.match(t, /^Lernbericht Familienakte 2\.28\.115 · erstellt 2026-12-10/);
  assert.match(t, /korrektur\.titel = 4/); assert.match(t, /seite\.inbox = 5/);
  assert.match(t, /\[Texterkennung\]\n\(noch keine Zählwerte\)/);
  assert.match(t, /Datei-Organizer/);
  for (const wort of ["Wolkenhaus", "Lavorix", "1234", "Hallo", "negativ"]) assert.ok(!t.includes(wort), `${wort} im Bericht`);
});
test("Größe begrenzt: höchstens 60 Einträge je Abschnitt, Bericht unter der Zeichengrenze", () => {
  const viel = Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`k${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26) % 26)}.${"z".repeat(30)}`, i]));
  assert.equal(Object.keys(lernWerteSaeubern(viel)).length, LERN_GRENZEN.jeAbschnitt);
  const t = lernberichtText({ app: "Familienakte", fassung: "2.28.115", erstellt: "2026-12-10", werte: { texterkennung: viel, stapel: viel, organizer: viel, bedienung: viel } });
  assert.ok(t.length <= LERN_GRENZEN.zeichen, String(t.length));
  assert.match(t, /… gekürzt$/);
});
test("Zählen: addiert, nimmt nur gültige Kennungen, ändert die alten Werte nicht", () => {
  const a = { "seite.inbox": 1 };
  const b = lernAddieren(a, "seite.inbox", 2);
  assert.deepEqual(a, { "seite.inbox": 1 }); assert.deepEqual(b, { "seite.inbox": 3 });
  assert.equal(lernAddieren(b, "Brief an Wolkenhaus"), b);
  assert.equal(lernAddieren(b, "seite.help", -1), b);
});
test("Fremde Zählwerte (Organizer): nur Abschnitt, fester Schlüssel, ganze Anzahl – Namen, Dateinamen, fremde Abschnitte und freie Schlüssel fallen heraus", () => {
  const { lernFremdAnnehmen, LERN_FREMD_SCHLUESSEL } = lernbericht;
  assert.ok(LERN_FREMD_SCHLUESSEL.organizer.every((k) => lernbericht.lernSchluesselGueltig(k)), "Liste enthält ungültige Schlüssel");
  const r = lernFremdAnnehmen({ "dateien.sortiert": 2 }, [
    { abschnitt: "organizer", schluessel: "dateien.sortiert", anzahl: 3 },
    { abschnitt: "organizer", schluessel: "korrektur.bereich", anzahl: 1, name: "Brief an Wolkenhaus.pdf", text: "Lavorix" },
    { abschnitt: "organizer", schluessel: "kategorie.Wolkenhaus", anzahl: 1 },       // frei gewählter Name
    { abschnitt: "organizer", schluessel: "Rechnung-Lavorix.pdf", anzahl: 1 },       // Dateiname
    { abschnitt: "bedienung", schluessel: "dateien.sortiert", anzahl: 1 },           // fremder Abschnitt
    { abschnitt: "organizer", schluessel: "dateien.gelesen", anzahl: 1.5 },          // keine ganze Zahl
    { abschnitt: "organizer", schluessel: "dateien.gelesen", anzahl: "7" },          // Text statt Zahl
    { abschnitt: "organizer", schluessel: "dateien.gelesen", anzahl: 0 },
    "dateien.gelesen", null,
  ]);
  assert.deepEqual(r.werte, { "dateien.sortiert": 5, "korrektur.bereich": 1 }); assert.equal(r.angenommen, 2); assert.equal(r.verworfen, 8);
  const einzeln = lernFremdAnnehmen({}, { abschnitt: "organizer", schluessel: "ki.gefragt", anzahl: 4 });
  assert.deepEqual(einzeln.werte, { "ki.gefragt": 4 });
  // andere Abschnitte nehmen nichts Fremdes an
  assert.equal(lernFremdAnnehmen({}, { abschnitt: "bedienung", schluessel: "seite.inbox", anzahl: 1 }, "bedienung").angenommen, 0);
  const t = lernberichtText({ app: "Familienakte", fassung: "2.28.119", erstellt: "2026-12-14", werte: { organizer: r.werte } });
  assert.match(t, /\[Sortieren \(Organizer\)\]\ndateien\.sortiert = 5\nkorrektur\.bereich = 1/);
  for (const wort of ["Wolkenhaus", "Lavorix", ".pdf"]) assert.ok(!t.includes(wort), `${wort} im Bericht`);
});
console.log(`Lernbericht: ${n} Proben grün`);
