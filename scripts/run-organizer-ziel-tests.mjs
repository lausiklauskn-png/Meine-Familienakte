// 2.28.125 (3): Organizer-Ziel „Private Akte“ (lib/organizer-ziel.ts) – Ziel lesen, Kennungen nach Regel des Kanons, Index nur mit den
// übergebenen Dateien, Satz für Leiste/Antwort. Erfundene Daten.
import assert from "node:assert/strict";
import { ORGANIZER_ZIELE, bezugFuer, dokumentIdFuer, INDEX_DOKUMENT, eintragFuer, indexFuer, privateAkteAntwort, zielLesen } from "../lib/organizer-ziel.ts";
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
assert.equal(zielLesen("private-akte"), "private-akte"); assert.equal(zielLesen("private-brain"), "private-brain");
for (const v of [undefined, null, "", "Private Akte", "Private Brain Pro", "private-brain-v3", "familienakte", 1, {}]) assert.equal(zielLesen(v), "familienakte");
assert.deepEqual(ORGANIZER_ZIELE.map((z) => z.id), ["familienakte", "private-akte", "private-brain"]);
assert.deepEqual(ORGANIZER_ZIELE.filter((z) => z.ueber === "pro-tresor").map((z) => z.name), ["Private Akte", "Private Brain Pro"]);
gruen("Ziel: nur „private-akte“/„private-brain“ wählen ein Tresor-Ziel (2.28.134: drittes Ziel Private Brain Pro), alles andere (auch fehlend) bleibt Familienakte");
const KENNUNG = /^[A-Za-z0-9_.-]{1,160}$/, DOKUMENT = /^[A-Za-z0-9_.:-]{1,200}$/; // Regeln aus Uebergaben.java (kennung/dokumentKennung)
for (const uid of ["3f2c9a1e-0b7d-4c1a-9e2f-1234567890ab", "x/../y", "ä".repeat(300), ""]) { assert.match(bezugFuer(uid), KENNUNG); assert.match(INDEX_DOKUMENT(uid), DOKUMENT); }
assert.equal(dokumentIdFuer("a".repeat(64)), `organizer:${"a".repeat(32)}`); assert.match(dokumentIdFuer("0".repeat(64)), DOKUMENT);
gruen("Bezug und Dokument-Kennungen halten die Regeln des Kanons ein (auch mit Pfadzeichen, Umlauten, leer)");
const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [{ pfad: "Beitrag 2026.txt", betraege: [{ rolle: "beitrag", cent: 21450 }] }, { pfad: "Werbung.txt" }, { pfad: "beitrag 2026.TXT" }, null] });
const S = (c) => c.repeat(64), g = (pfad, sha256 = S("b"), name = pfad.split("/").pop()) => ({ pfad, name, groesse: 77, sha256 });
const e1 = eintragFuer(index, g("Beitrag 2026.txt")), nur = JSON.parse(indexFuer(index, [e1]));
assert.deepEqual(nur.dateien.map((d) => d.pfad), ["Beitrag 2026.txt"]); assert.equal(nur.fassung, 1); assert.equal(nur.dateien[0].betraege[0].cent, 21450);
assert.equal(eintragFuer(index, g("beitrag 2026.TXT")).pfad, "beitrag 2026.TXT"); assert.equal(eintragFuer(index, g("Fremd.txt")), null);
assert.equal(indexFuer("kein json", []), null); assert.equal(indexFuer(JSON.stringify({ format: "anders", dateien: [] }), []), null); assert.equal(eintragFuer("kein json", g("a")), null);
gruen("Index geht nur mit den übergebenen Dateien hinaus (Beträge bleiben dran); Gegenprobe: Unlesbares/fremdes Format → null");
// 2.28.142 (Bitte von Private Brain Pro): Prüfsumme, Größe und Name der gesendeten Bytes – zwei Dateien gleichen Namens, eine beim Senden bereinigt
const zwei = (kunde, sha) => JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [{ pfad: "Rechnung.pdf", name: "Rechnung.pdf", groesse: 900, absender: kunde, ...(sha ? { sha256: sha } : {}) }] });
const a = eintragFuer(zwei("Muster Strom", S("a")), g("Stapel 1/Rechnung.pdf", S("c"))), b = eintragFuer(zwei("Muster Gas", S("d")), g("Stapel 2/Rechnung.pdf", S("d"))), ohne = eintragFuer(zwei("Muster Wasser"), g("Rechnung.pdf", S("e")));
assert.deepEqual([a.absender, a.sha256, a.groesse, a.bereinigtVon], ["Muster Strom", S("c"), 77, S("a")]); assert.deepEqual([b.absender, b.sha256, b.bereinigtVon], ["Muster Gas", S("d"), undefined]);
assert.deepEqual([ohne.sha256, ohne.bereinigtVon], [S("e"), undefined]);
assert.equal(eintragFuer(JSON.stringify({ format: "datei-organizer-index", dateien: [{ pfad: "x.pdf", sha256: S("a"), bereinigtVon: S("f") }] }), g("x.pdf", S("c"))).bereinigtVon, S("f"));
globalThis.__indexSummeAlt = true; const alt = [eintragFuer(zwei("Muster Strom", S("a")), g("Rechnung.pdf", S("c"))), eintragFuer(zwei("Muster Strom", S("a")), g("Stapel 1/Rechnung.pdf", S("c")))]; delete globalThis.__indexSummeAlt;
assert.equal(alt[0].sha256, S("a")); assert.equal(alt[1], null);
gruen("Jeder Eintrag trägt die Prüfsumme der gesendeten Bytes, die alte bleibt als bereinigtVon; Datei in einem Unterordner findet ihren Eintrag. Gegenprobe alter Stand: falsche Prüfsumme bzw. gar kein Eintrag");
assert.equal(privateAkteAntwort({ gesendet: 2, gesamt: 2, fehler: 0, unbestaetigt: 0 }), "✓ 2 von 2 an die Private Akte übergeben (Pro-Tresor) – sie holt die Dateien beim nächsten Öffnen ab.");
assert.match(privateAkteAntwort({ gesendet: 1, gesamt: 2, fehler: 1, unbestaetigt: 3 }), /^1 von 2 .* 1 nicht übergeben – Grund an der Zeile\. 3 bleiben im Organizer, bis du sie bestätigst\.$/);
assert.equal(privateAkteAntwort({ gesendet: 2, gesamt: 2, fehler: 0, unbestaetigt: 0 }, "private-brain"), "✓ 2 von 2 an Private Brain Pro übergeben (Pro-Tresor) – es holt die Dateien beim nächsten Öffnen ab.");
assert.match(privateAkteAntwort({ gesendet: 2, gesamt: 2, fehler: 0, unbestaetigt: 0, ohneSortierung: true }), /^2 von 2 .*Die Sortierung ging nicht mit; sie wird beim nächsten Übergeben nachgereicht\.$/);
gruen("Satz: Haken nur, wenn alles übergeben ist; Fehler und Unbestätigtes werden genannt; Private Brain Pro ohne „die“");
console.log(`Organizer-Ziel Private Akte: ${n} grün`);
