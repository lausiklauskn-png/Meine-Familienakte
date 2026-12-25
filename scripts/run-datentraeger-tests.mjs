// 2.28.144 (Klaus 25.12.2026): jeder Ort nennt zuerst den Datenträger, so wie Android ihn nennt, dann den Ordner – nie „SD/USB“, nie nur „Speicher“.
// Dazu der Stand der laufenden Sicherung („312 von 640 Dateien · 1,2 von 2,4 GB · noch etwa 6 min“). Erfundene Kennungen.
import assert from "node:assert/strict";
import { ortAnzeige, ortTeile, traegerArt, traegerName } from "../lib/datentraeger.ts";
import { mengeText, restMs, sicherungProzent, sicherungStandText } from "../lib/sicherung-stand.ts";
let n = 0; const probe = (name, fn) => { fn(); n++; console.log(`🟢 ${name}`); };
const namen = { "3039-3234": "SD-Karte", "1a2b-3c4d": "Extreme SSD", "e:": "Extreme SSD" };
const saf = (id, pfad) => `content://com.android.externalstorage.documents/tree/${encodeURIComponent(`${id}:${pfad}`)}`;
probe("Drei Datenträger, drei Namen: Hauptspeicher, SD-Karte, Extreme SSD – immer zuerst, dann der Ordner", () => {
  assert.equal(ortAnzeige("SD/USB (3039-3234)/Meine Familienakte", namen), "SD-Karte › Meine Familienakte");
  assert.equal(ortAnzeige(saf("1A2B-3C4D", "Sicherungen/2026"), namen, "Speicher", "Familienakte_Backup"), "Extreme SSD › Sicherungen › 2026 › Familienakte_Backup");
  assert.equal(ortAnzeige("Gerät/Family_Projekt_de", namen), "Hauptspeicher › Family_Projekt_de");
  assert.equal(ortAnzeige(saf("primary", "Download"), namen), "Hauptspeicher › Download");
});
probe("Stammordner gewählt: der Datenträger steht da, nicht „Speicher“; der feste Ordner nur einmal", () => {
  assert.equal(ortAnzeige(saf("1A2B-3C4D", ""), namen, "Speicher", "Familienakte_Backup"), "Extreme SSD › Familienakte_Backup");
  assert.equal(ortAnzeige(saf("1A2B-3C4D", "Familienakte_Backup"), namen, "", "Familienakte_Backup"), "Extreme SSD › Familienakte_Backup");
});
probe("Ohne Namen aus der Hülle steht die Kennung da (zwei gleichnamige Karten trennt die Hülle: DatentraegerTest)", () => {
  assert.equal(ortAnzeige("SD/USB (3039-3234)/X", {}), "USB-Speicher (3039-3234) › X");
  assert.equal(traegerName("9999-0000", { "9999-0000": "SD-Karte (9999-0000)" }), "SD-Karte (9999-0000)");
});
probe("Windows: Name des Laufwerks mit Buchstabe, sonst „Laufwerk D:“", () => {
  assert.equal(ortAnzeige("E:\\Sicherung", namen), "Extreme SSD (E:) › Sicherung"); assert.equal(ortAnzeige("D:\\", namen), "Laufwerk D:");
});
probe("Cloud-Ordner und Browser: der Name des Ordners, nichts erfunden", () => {
  assert.equal(ortAnzeige("content://com.beispiel.cloud/tree/abc", namen, "OneDrive"), "OneDrive"); assert.equal(ortAnzeige(null, namen, "USB-Stick", "Familienakte_Backup"), "USB-Stick › Familienakte_Backup"); assert.equal(ortTeile("content://com.beispiel.cloud/tree/abc"), null);
});
probe("Zeichen je Datenträger: Gerät, SD-Karte, USB, Laufwerk", () => assert.deepEqual(["primary", "3039-3234", "1a2b-3c4d", "e:"].map((t) => traegerArt(t, namen)), ["haupt", "sd", "usb", "laufwerk"]));
probe("Nirgends „SD/USB“ oder nur „Speicher“ (Gegenprobe: der rohe Ort enthält es)", () => {
  const roh = "SD/USB (3039-3234)/Meine Familienakte"; assert.match(roh, /SD\/USB/);
  for (const o of [roh, "Gerät/X", saf("1A2B-3C4D", ""), "SD/USB (7777-1111)/Y"]) assert.doesNotMatch(ortAnzeige(o, namen, "Speicher"), /SD\/USB|^Speicher/);
});
const s = { n: 312, gesamt: 640, bytes: 1.2e9, bytesGesamt: 2.4e9 };
probe("Sicherung: Dateien, Menge, Restzeit; Balken nach Bytes", () => {
  assert.equal(sicherungStandText(s, 6 * 60_000), "312 von 640 Dateien · 1,2 von 2,4 GB · noch etwa 6 min"); assert.equal(sicherungProzent(s), 50);
  assert.equal(sicherungProzent({ n: 1, gesamt: 100, bytes: 90, bytesGesamt: 100 }), 90);
});
probe("Restzeit erst mit genug Tempo (5 s, 1 %), Stunden mit einer Stelle, unter einer Minute ehrlich", () => {
  assert.equal(restMs(s, 3000), null); assert.equal(restMs({ ...s, bytes: 1e6 }, 60_000), null); assert.equal(sicherungStandText({ n: 0, gesamt: 3, bytes: 0, bytesGesamt: 3e6 }, 0), "0 von 3 Dateien · 0 von 3 MB");
  assert.match(sicherungStandText({ ...s, bytes: 0.24e9 }, 20 * 60_000), /noch etwa 3 h$/); assert.match(sicherungStandText({ ...s, bytes: 2.39e9 }, 60_000), /noch unter 1 min$/);
});
probe("Mengen: beide in derselben Einheit, nie mehr als das Ganze", () => { assert.equal(mengeText(5e5, 2.4e9), "0 von 2,4 GB"); assert.equal(mengeText(35e6, 640e6), "35 von 640 MB"); assert.equal(mengeText(9e9, 2e9), "2 von 2 GB"); });
console.log(`Datenträger und Sicherungsstand: ${n} grün`);
