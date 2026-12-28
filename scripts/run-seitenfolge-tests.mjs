// 2.28.146: Seiten falsch herum (lib/seitenfolge.ts, gemeinsam mit der Privaten Akte, Quelle Familienakte). Alle Texte erfunden.
// Der PIN hält die Datei fest: Wer sie ändert, erhöht SEITENFOLGE_FASSUNG, trägt die neue Prüfsumme ein und sagt es der Privaten Akte.
import assert from "node:assert/strict"; import { createHash } from "node:crypto"; import { readFileSync } from "node:fs";
import * as F from "../lib/seitenfolge.ts";
const PIN = { fassung: 1, sha256: "c814e48f04e650aeedcb563a3cca4969e7d3ba73f89d901072dcebead35d7866" };
let gruen = 0, rot = 0; const probe = (n, f) => { try { const x = f(); console.log(`🟢 ${n}${x ? ` – ${x}` : ""}`); gruen++; } catch (e) { console.log(`🔴 ${n}: ${String(e.message).slice(0, 500)}`); rot++; } };
const FUELL = "Wir haben Ihre Unterlagen geprüft und teilen Ihnen das Ergebnis mit.\nDie Angaben sind erfunden.\nBitte bewahren Sie dieses Schreiben auf.";
const fuss = (k) => `Lindwurm Versicherung · www.${k}-beispiel.de · IBAN DE12 3456 7890 1234 5678 90`;
const s1 = (k, zahl = "") => `Lindwurm Versicherung\nUnser Zeichen: ${k}-774411\nDatum: 03.04.2024\nSehr geehrte Frau Muster,\n${FUELL}\n${zahl}\n${fuss(k)}`;
const mitte = (k, zahl = "") => `${FUELL}\nDie Übersicht folgt auf der nächsten Seite.\n${zahl}\n${fuss(k)}`;
const ende = (k, zahl = "") => `${FUELL}\nMit freundlichen Grüßen\nLindwurm Versicherung\n${zahl}\n${fuss(k)}`;
const pruef = (...s) => { const b = F.seitenfolgePruefen(s); return `${b.art}${b.art === "umgekehrt" || b.art === "durcheinander" ? (b.sicher ? "!" : "?") : ""} ${b.ordnung.join("")}`; };

probe("Pin: Datei, Fassung und Prüfsumme passen; keine Importe, kein DOM", () => {
  const t = readFileSync("lib/seitenfolge.ts"); assert.equal(F.SEITENFOLGE_FASSUNG, PIN.fassung); assert.equal(createHash("sha256").update(t).digest("hex"), PIN.sha256, "Datei geändert: Fassung erhöhen, Pin neu, Private Akte zieht nach");
  assert.ok(!/^\s*import\b|\bdocument\.|\bwindow\.|\bfetch\(|localStorage/m.test(t.toString()));
});
probe("Seitenzahlen rückwärts („Seite 3 von 3 … 1 von 3“): umgekehrt, sicher; richtig herum: richtig", () => {
  assert.equal(pruef(ende("a", "Seite 3 von 3"), mitte("a", "Seite 2 von 3"), s1("a", "Seite 1 von 3")), "umgekehrt! 210");
  assert.equal(pruef(s1("a", "Seite 1 von 3"), mitte("a", "Seite 2 von 3"), ende("a", "Seite 3 von 3")), "richtig 012");
  assert.equal(pruef("Tabelle\nSeite 2/2", "Tabelle\nSeite 1/2"), "umgekehrt! 10"); assert.equal(pruef("Tabelle\n2/2", "Tabelle\n1/2"), "umgekehrt! 10"); assert.equal(pruef("- 3 -\nText hier", "- 2 -\nText hier", s1("a")), "umgekehrt! 210");
});
probe("Ohne Seitenzahlen: Gruß vorn und Anrede hinten, gleiche Nummern → umgekehrt, sicher", () => { assert.equal(pruef(ende("a"), s1("a")), "umgekehrt! 10"); assert.equal(pruef(ende("a"), mitte("a"), s1("a")), "umgekehrt! 210"); assert.equal(pruef(s1("a"), ende("a")), "richtig 01"); });
probe("Texterkennung verliest „Seite I von 2“; leere Rückseiten zählen nicht mit", () => { assert.equal(pruef("Text\nSeite 2 von 2", "Text\nSeite I von 2"), "umgekehrt! 10"); assert.equal(pruef("", ende("a", "Seite 2 von 2"), " ", s1("a", "Seite 1 von 2")), "umgekehrt! 3210"); assert.equal(pruef(s1("a", "Seite 1 von 2"), "", ende("a", "Seite 2 von 2"), ""), "richtig 0123"); });
probe("Falsch getrennt (Ende von Brief A + Anfang von Brief B): nie sicher", () => {
  const A = "Kundennummer 88112233\nwww.adler-beispiel.de", a2 = `${FUELL}\nMit freundlichen Grüßen\n${A}`, b1 = "Beispielwerke\nIhr Zeichen: ohne\nRechnungsnummer 55667788\nwww.biber-beispiel.de\nSehr geehrter Herr Muster,\n" + FUELL;
  assert.equal(pruef(a2, b1), "umgekehrt? 10"); assert.equal(pruef(a2 + "\nSeite 2 von 2", b1 + "\nSeite 1 von 2"), "umgekehrt? 10");
  assert.equal(pruef(`${FUELL}\nMit freundlichen Grüßen`, b1), "umgekehrt? 10", "ohne Kennung vorn: vorschlagen, aber nicht angehakt");
  assert.ok(F.seitenfolgePruefen([a2, b1]).gruende.includes("verschiedene-kennungen"));
});
probe("Zwei Briefe in einem Dokument (1 von 2, 2 von 2, 1 von 1) und Anlage hinter dem Brief: nichts vorschlagen", () => {
  assert.equal(pruef(s1("a", "Seite 1 von 2"), ende("a", "Seite 2 von 2"), s1("b", "Seite 1 von 1")), "unklar 012");
  assert.equal(pruef(s1("a") + "\nMit freundlichen Grüßen", "Allgemeine Bedingungen\nKundennummer 774411\nTelefon 0800"), "richtig 01");
  assert.equal(pruef("Tabelle ohne alles", "Noch eine Tabelle"), "unklar 01"); assert.equal(pruef("Tabelle ohne alles", s1("a")), "unklar 01", "ein Anzeichen allein genügt nicht"); assert.equal(pruef("nur eine Seite"), "unklar 0");
});
probe("„siehe Seite 2 von 3“ im Satz ist keine Seitenzahl", () => { assert.equal(F.seitenMerkmale("Bitte lesen Sie dazu auch\nsiehe Seite 2 von 3 der Anlage").nr, null); assert.deepEqual([F.seitenMerkmale("Text\nKundennummer 12   Seite 2 von 3").nr, F.seitenMerkmale("Übertrag von Seite 1\nText\nText\nText\nSeite 2 von 3").nr], [2, 2]); });
probe("„Liebe Grüße“ ist ein Gruß, keine Anrede", () => { const m = F.seitenMerkmale("Text\nLiebe Grüße\nTante Beispiel"); assert.deepEqual([m.anrede, m.schluss], [false, true]); assert.equal(F.seitenMerkmale("Liebe Frau Muster,").anrede, true); });
probe("Durcheinander (2, 1, 4, 3): nach Seitenzahl geordnet; andere Gesamtzahl: nicht sicher", () => { const z = (n, v = 4) => `Tabelle\nSeite ${n} von ${v}`; assert.equal(pruef(z(2), z(1), z(4), z(3)), "durcheinander! 1032"); assert.equal(pruef(z(3, 5), z(2, 5)), "umgekehrt? 10"); assert.equal(pruef(z(2), z(2)), "unklar 01"); });
probe("Ganzer Stapel verkehrt gescannt: wird gesagt, samt Hinweis auf die Trennstellen; einzelner Fund: kein Hinweis", () => {
  const l = []; for (let i = 1; i <= 9; i++) l.push({ id: `b${i}`, name: `Scan 0412 – Brief ${i} von 9.pdf`, seiten: i === 4 ? [s1("x" + i), ende("x" + i)] : [ende("x" + i), s1("x" + i)] });
  for (let i = 1; i <= 5; i++) l.push({ id: `c${i}`, name: `Anderer – Brief ${i} von 5.pdf`, seiten: i === 1 ? [ende("y"), s1("y")] : [s1("y"), ende("y")] }); l.push({ id: "e", seiten: ["eine"] }, { id: "u", seiten: ["Tabelle", "Tabelle"] });
  const r = F.falschHerumFinden(l), [a, b] = r.stapel; assert.equal(r.vorschlaege.length, 9); assert.deepEqual([a.stapel, a.geprueft, a.falsch, a.fastAlle, b.fastAlle], ["Scan 0412", 9, 8, true, false]); assert.deepEqual([r.geprueft, r.unklar, r.einzeln], [14, 1, 1]);
  assert.match(F.folgeStapelText(a), /8 von 9.*Trennstellen/); assert.equal(F.folgeStapelText(b), "");
});
probe("Ordnen und zurück ergibt genau den alten Stand; eine kaputte Reihenfolge wird abgewiesen", () => { const x = ["a", "b", "c", "d"], o = [2, 0, 3, 1]; assert.deepEqual(F.geordnet(F.geordnet(x, o), F.zurueckOrdnung(o)), x); for (const k of [[0, 1, 2], [0, 0, 1, 2], [0, 1, 2, 4]]) assert.throws(() => F.geordnet(x, k)); });
probe("600 Dokumente mit je 4 Seiten: schnell genug", () => { const l = Array.from({ length: 600 }, (_, i) => ({ id: String(i), seiten: [ende("k" + i), mitte("k" + i).repeat(8), mitte("k" + i).repeat(8), s1("k" + i)] })), t = Date.now(); assert.equal(F.falschHerumFinden(l).vorschlaege.length, 600); const ms = Date.now() - t; assert.ok(ms < 3000, `${ms} ms`); return `${ms} ms`; });
probe("Gegenprobe: ohne den Vergleich der Kennungen gälte das falsch Getrennte als sicher", () => { const ohne = (t) => t.replace(/\d{6,}|www\.\S+/g, "4711004711"); const a2 = ohne(`Mit freundlichen Grüßen\nKundennummer 88112233`), b1 = ohne("Sehr geehrter Herr Muster,\nKundennummer 55667788"); assert.equal(pruef(a2, b1), "umgekehrt! 10"); });
console.log(`Seitenfolge: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
