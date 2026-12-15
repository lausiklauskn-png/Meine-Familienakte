// 2.28.121 Block A (Klaus 15.12.2026, Tablet 2.28.120: Speicher der App voll): Fehlertexte, Tresor-Pille, Grund je Datei, Sicherung wiederfinden.
// Erfundene Beispiele. Jede Probe hat eine Gegenprobe (alter Stand / anderer Fall).
import assert from "node:assert/strict";
import { speicherFehler, speicherMeldung, istSpeicherDruck, speicherStandText, SPEICHER_VOLL, ORGANIZER_LEEREN, AKTE_NEU_VERSUCHEN } from "../lib/speicher-fehler.ts";
import { activityEntry } from "../lib/ui-activity.ts";
import { schritte } from "../lib/einrichten.ts";
import { organizerUebernahme, organizerSchluessel } from "../lib/organizer-uebernahme.ts";
import { juengsteEinrichtung } from "../lib/zweiter-ort.ts";

let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`🟢 ${name}`); };
const dom = (name, message) => Object.assign(new Error(message), { name });

test("A2 Chromium-NotFound bei vollem Speicher → deutsch „Speicher der App voll“ mit Grund", () => {
  const e = dom("NotFoundError", "A requested file or directory could not be found at the time an operation was processed.");
  const f = speicherFehler(e);
  assert.equal(f.voll, true); assert.equal(f.text, SPEICHER_VOLL);
});
test("A2 Meldung (HS3 15.12.: Technik-Text sichtbar, abgeschnitten): kurzer deutscher Satz, Knöpfe Organizer leeren + Neu versuchen, Technik nur in info", () => {
  const e = dom("NotFoundError", "A requested file or directory could not be found at the time an operation was processed. " + "x".repeat(300));
  const m = speicherMeldung(e, "Akte öffnen", AKTE_NEU_VERSUCHEN, "akte-lesen");
  const z = activityEntry(m, 1);
  assert.equal(z.text, "Akte öffnen fehlgeschlagen: Speicher der App ist voll.");
  assert.deepEqual(z.knoepfe.map((k) => [k.text, k.ereignis]), [["Organizer leeren", ORGANIZER_LEEREN], ["Neu versuchen", AKTE_NEU_VERSUCHEN]]);
  assert.match(z.info, /^Technischer Grund: NotFoundError: A requested file/); assert.ok(z.info.length > 200, "Technik-Text nicht nach 160 Zeichen gekappt");
  // Gegenprobe: gewöhnlicher Fehler – kein „voll“, kein Organizer-Knopf; ohne Ereignis kein „Neu versuchen“
  const g = activityEntry(speicherMeldung(new Error("Netzwerk weg"), "Kalender holen"), 2);
  assert.equal(g.text, "Kalender holen fehlgeschlagen: Speicher der App gerade nicht lesbar."); assert.equal(g.knoepfe, undefined);
  // Gegenprobe Vorsatz: ohne ohneVorsatz bleibt „Fehlgeschlagen: …“
  assert.equal(activityEntry({ kind: "error", text: "X" }, 3).text, "Fehlgeschlagen: X");
});
test("A2 Quota ebenso; Gegenprobe: gewöhnlicher Fehler ist kein Speicherdruck", () => {
  assert.equal(istSpeicherDruck(dom("QuotaExceededError", "The quota has been exceeded.")), true);
  assert.equal(istSpeicherDruck(new Error("Netzwerk weg")), false);
  assert.equal(speicherFehler(new Error("Netzwerk weg")).text, "Die Akte ließ sich gerade nicht lesen");
  assert.equal(speicherStandText({ usage: 493 * 1048576, quota: 500 * 1048576 }), "493 von 500 MB belegt");
  assert.equal(speicherStandText(null), "");
});

const pille = (tresor, mehr = {}) => schritte({ tresor, backupMoeglich: true, backupNoetig: false, sprache: false, ki: false, auto: false, geraete: false, weg: {}, ...mehr })[0];
test("A4 Tresor-Pille sagt, was fehlt, mit „?“ (Klaus: roter Chip „Tresor?“ trotz offenem Pro-Tresor)", () => {
  assert.deepEqual([pille("nicht_lesbar").wort, pille("ablage").wort, pille("fehlt").wort, pille("gesperrt").wort, pille("offen").wort],
    ["Akte lesen", "Ablage im Pro-Tresor", "Tresor einrichten", "Tresor entsperren", "Tresor"]);
  assert.equal(pille("offen").stand, "gruen"); for (const t of ["nicht_lesbar", "ablage", "fehlt", "gesperrt"]) assert.equal(pille(t).stand, "rot");
  // Gegenprobe alter Stand: „fehlt“ und „Akte unlesbar“ hießen beide nur „Tresor“ – jetzt nie mehr das nackte Wort bei rot
  for (const t of ["nicht_lesbar", "ablage", "fehlt"]) assert.notEqual(pille(t).wort, "Tresor");
});
test("A4 Backup bleibt eigene Pille: rot bei fehlender Sicherung, grün wenn frisch", () => {
  const b = schritte({ tresor: "offen", backupMoeglich: true, backupNoetig: true, sprache: false, ki: false, auto: false, geraete: false, weg: {} })[1];
  assert.equal(b.wort, "Backup"); assert.equal(b.stand, "rot");
  const g = schritte({ tresor: "offen", backupMoeglich: true, backupNoetig: false, sprache: false, ki: false, auto: false, geraete: false, weg: {} })[1];
  assert.equal(g.stand, "gruen");
});

const eintrag = (pfad, groesse, mehr = {}) => ({ pfad, name: pfad, groesse, pruefstand: "frei", nummern: [], sicherheit: {}, gruende: {}, ...mehr });
const index = (dateien) => JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-15T08:00:00.000Z", dateien });
test("A3 „Nicht bestätigt“ mit genauem Grund je Datei; Gegenprobe: bestätigt = fertig ohne Grund", () => {
  const d = [
    { name: "a.pdf", size: 10 }, { name: "b.pdf", size: 11 }, { name: "c.pdf", size: 12 }, { name: "d.pdf", size: 13 }, { name: "e.pdf", size: 14 },
  ];
  const idx = index([
    eintrag("a.pdf", 10, { kategorie: "Wohnen", sicherheit: { kategorie: "von dir" } }),
    eintrag("b.pdf", 11, { kategorie: "Wohnen", sicherheit: { kategorie: "sicher" } }),
    eintrag("c.pdf", 12, { kategorie: "Wohnen", sicherheit: { kategorie: "von dir", datum: "bitte prüfen" }, datum: "2026-11-02" }),
    eintrag("d.pdf", 13, { kategorie: "Mondbasis", sicherheit: { kategorie: "sicher" }, schriftstueck: "Brief" }),
    eintrag("e.pdf", 14, { kategorie: "Wohnen", sicherheit: { kategorie: "von dir" }, pruefstand: "auffällig", auffaellig: "Makro im Anhang" }),
  ]);
  const u = organizerUebernahme(idx, d, ["Wohnen", "Versicherungen"], "2026-12-15");
  const g = (f) => u.vorschlaege.get(organizerSchluessel(f));
  assert.ok(g(d[0]).fertig); assert.equal(g(d[0]).offen, undefined);
  assert.equal(g(d[1]).offen, "Bereich noch nicht von dir bestätigt");
  assert.equal(g(d[2]).offen, "Feld Datum: bitte prüfen");
  assert.match(g(d[3]).offen, /^Bereich „Mondbasis“ gibt es in der Akte nicht/);
  assert.equal(g(d[4]).offen, "Im Organizer gesperrt: Makro im Anhang");
});

const marke = (kennung, erstellt, ziel = "zweit", verschluesselt = true) => ({ format: "familienakte-zweiter-ort-1", kennung, ziel, erstellt, appVersion: "2.28.120", verschluesselt, hinweis: "" });
test("A5 jüngste vorhandene Sicherung „zweiter Ort“ wird gefunden (wieder verbinden statt zweite anlegen)", () => {
  const v = [
    { name: "Familienakte_Vollsicherung_2026-12-01T08-00-00-000Z", marke: marke("alt-kennung-1234", "2026-12-01T08:00:00.000Z") },
    { name: "Familienakte_Vollsicherung_2026-12-14T08-00-00-000Z", marke: marke("alt-kennung-1234", "2026-12-14T08:00:00.000Z") },
    { name: "Familienakte_Vollsicherung_2026-12-15T08-00-00-000Z", marke: marke("geraet-kennung-99", "2026-12-15T08:00:00.000Z", "geraet") },
    { name: "Urlaubsfotos", marke: null },
  ];
  const j = juengsteEinrichtung(v);
  assert.equal(j.marke.kennung, "alt-kennung-1234"); assert.equal(j.name, "Familienakte_Vollsicherung_2026-12-14T08-00-00-000Z");
  // Gegenprobe: ohne eigene Sicherung (nur fremder Ordner, nur Geräte-Ziel) → nichts, dann wird neu eingerichtet
  assert.equal(juengsteEinrichtung([v[2], v[3]]), null);
});
console.log(`Akte robust (121-A): ${n} grün`);
