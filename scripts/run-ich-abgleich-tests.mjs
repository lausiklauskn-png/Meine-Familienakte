// Probe „Person = du“ (lib/ich-abgleich.ts): Name nur ganz, Anschrift als ja/nein, nichts geht hinaus. Gegenproben je Fall.
import { ichFuerRahmen, ichImText, ichTeile } from "../lib/ich-abgleich.ts";
let n = 0;
const soll = (ok, was, info) => { if (!ok) { console.error(`🔴 ${was}`, info ?? ""); process.exit(1); } n++; console.log(`🟢 ${was}`); };
const p = { name: "Lena Beispiel-Muster", strasse: "Lindenstraße 12", plz: "24103", ort: "Kiel" };
const r = ichFuerRahmen(p);
soll(r?.name === "Lena Beispiel-Muster" && r.teile.join("|") === "Lena|Beispiel|Muster" && !("strasse" in r) && !JSON.stringify(r).includes("24103"), "Rahmen bekommt Name und Teile, keine Anschrift", r);
soll(ichFuerRahmen({ name: "  " }) === null && ichFuerRahmen(null) === null, "ohne Namen: nichts");
soll(ichImText(p, "Frau Lena Beispiel-Muster\nLindenstr. 12\n24103 Kiel").name === true, "voller Name im Brief → name");
soll(ichImText(p, "Familie Beispiel-Muster, Lindenweg 3").name === false, "Gegenprobe: nur Nachname → nicht du");
soll(ichImText(p, "LINDENSTR. 12 · 24103 KIEL").anschrift === true, "Straße mit Nummer (Str. = Straße, groß) → anschrift");
soll(ichImText(p, "Lindenstraße 120, 24113 Kiel").anschrift === false, "Gegenprobe: andere Hausnummer und PLZ → nein");
soll(ichImText(p, "Postfach, 24103 Kiel").anschrift === true && ichImText(p, "24103 Molfsee").anschrift === false, "PLZ und Ort zusammen; PLZ allein nicht");
soll(ichTeile("Dr. Jonas von Muster").join("|") === "Jonas|Muster", "Anrede/„von“ zählen nicht");
soll(ichImText({ name: "Lena" }, "Lena war hier").name === false, "Gegenprobe: ein einzelner Vorname reicht nie");
console.log(`\nPerson = du: ${n} grün`);
