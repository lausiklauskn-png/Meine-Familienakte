// Baut einen gescannten STAPEL als EINE PDF (wie ein Durchgang am Dokumentenscanner): mehrere erfundene Unterlagen hintereinander,
// darunter mehrseitige (Folgeseite mit „Seite 2 von 2“, Folgeseite nur mit gleicher Nummer, Folgeseite ganz ohne Hinweis) und leere
// Rückseiten (Duplex, mit leicht durchscheinender Schrift). Ausgabe: ausgabe/stapel/stapel-<stufe>.pdf + stapel-<stufe>.json (Wahrheit).
// Voraussetzung: node briefe-bauen.mjs (die Einzelseiten liegen dann in ausgabe/briefe/).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { Blatt, DOKUMENTE, verschlechtern } from "./briefe-bauen.mjs";

const D = Object.fromEntries(DOKUMENTE.map((d) => [d.id, d]));
const FOLGE = {
  "steuerbescheid-s2": { von: "steuerbescheid", bauen(b) {
    b.text("Steuernummer 21/815/08150 · Bescheid vom 14.11.2026 · Seite 2 von 2", 25, 15, 8.5, "serif");
    b.y = 26 * MM_(); b.absatz("Berechnung der Einkünfte", 11, "sans", true);
    b.tabelle([100, 40], [["Einkünfte", "Betrag"], ["Einkünfte aus nichtselbständiger Arbeit", "48.212,00 €"], ["Werbungskosten", "-3.611,00 €"], ["Sonderausgaben", "-6.020,00 €"], ["zu versteuerndes Einkommen", "38.581,00 €"]], 9.5, "sans", [1]);
    b.absatz("Bei der Ermittlung der Werbungskosten wurden die Aufwendungen für Arbeitsmittel in Höhe von 412,00 € anerkannt. Die Entfernungspauschale wurde für 210 Arbeitstage berücksichtigt.", 9.5);
    b.absatz("Dieser Bescheid wurde maschinell erstellt und ist ohne Unterschrift gültig.", 9.5);
  } },
  "rechnung-agb": { von: "rechnung", bauen(b) {
    b.y = 18 * MM_(); b.absatz("Allgemeine Geschäftsbedingungen", 10, "sans", true);
    for (const t of ["1. Geltungsbereich: Diese Bedingungen gelten für alle Leistungen der Holm Beispiel GmbH gegenüber Verbrauchern.", "2. Zahlung: Rechnungen sind innerhalb von 14 Tagen ohne Abzug zu zahlen. Bei Verzug berechnen wir Zinsen in gesetzlicher Höhe.", "3. Gewährleistung: Mängel sind innerhalb von zwei Wochen nach Abnahme schriftlich anzuzeigen. Es gelten die gesetzlichen Fristen.", "4. Eigentumsvorbehalt: Gelieferte Materialien bleiben bis zur vollständigen Bezahlung unser Eigentum.", "5. Gerichtsstand ist, soweit gesetzlich zulässig, Südwalden."])
      b.absatz(t, 8);
  } },
  "versicherung-s2": { von: "versicherung-klein", bauen(b) {
    b.text("Versicherungsnummer HR-55.102.884", 25, 15, 8);
    b.y = 22 * MM_();
    for (const t of ["§ 4 Entschädigung: Ersetzt wird der Wiederbeschaffungspreis von Sachen gleicher Art und Güte in neuwertigem Zustand. Für Wertsachen gelten besondere Grenzen.", "§ 5 Unterversicherung: Ist die Versicherungssumme niedriger als der Versicherungswert, wird nur anteilig entschädigt. Ein Unterversicherungsverzicht gilt bei 650 € je Quadratmeter Wohnfläche.", "§ 6 Wohnungswechsel: Ein Umzug ist uns spätestens bei Beginn des Einzugs anzuzeigen. Der Versicherungsschutz geht auf die neue Wohnung über.", "§ 7 Beitrag: Der erste Beitrag ist unverzüglich nach Zugang des Versicherungsscheins fällig, Folgebeiträge zu Beginn jedes Versicherungsjahres.", "§ 8 Schlussbestimmungen: Es gilt deutsches Recht. Beschwerden richten Sie bitte an unseren Kundenservice oder an die zuständige Schlichtungsstelle."])
      b.absatz(t, 7);
  } },
  "kontoauszug-s2": { von: "kontoauszug", bauen(b) {
    b.text("Kontoauszug 11/2026 · Blatt 2 von 2", 25, 15, 9, "sans", true);
    b.y = 24 * MM_();
    b.tabelle([20, 20, 88, 30], [["Buchung", "Valuta", "Vorgang", "Betrag EUR"], ["29.11.", "29.11.", "Kartenzahlung Bäckerei am Markt", "-6,40"], ["29.11.", "29.11.", "Gutschrift Rückzahlung Verein", "25,00"], ["30.11.", "30.11.", "Abschluss Kontoführung", "-4,95"]], 8, "sans", [3]);
    b.absatz("Hinweis: Ab dem 01.01.2027 ändert sich das Entgelt für die Kontoführung. Die neuen Preise finden Sie im Preisaushang.", 7.5);
  } },
};
function MM_() { return 300 / 25.4; }

function leerseite(von) { // leere Rückseite, Vorderseite scheint leicht gespiegelt durch
  const b = new Blatt(), x = b.x;
  x.save(); x.translate(b.w, 0); x.scale(-1, 1); x.font = `${10 * 300 / 72}px "Liberation Sans"`; x.fillStyle = "rgba(0,0,0,0.05)";
  for (let i = 0; i < 30; i++) x.fillText("Sehr geehrte Frau Beispiel, wir teilen Ihnen mit, dass", 25 * MM_(), (90 + i * 6) * MM_());
  x.restore(); return b;
}

const REIHE = ["steuerbescheid", "steuerbescheid-s2", "rechnung", "rechnung-agb", "krankenkasse", "LEER", "kassenbon", "mahnung", "versicherung-klein", "versicherung-s2", "bussgeld", "LEER", "kontoauszug", "kontoauszug-s2"];

mkdirSync("ausgabe/stapel", { recursive: true });
let saat = 7700;
for (const stufe of ["mittel", "stark"]) {
  const pdf = await PDFDocument.create(), wahr = { stufe, seiten: [], unterlagen: [] };
  for (const teil of REIHE) {
    let jpg, breite = 210, hoehe = 297, unterlage;
    if (teil === "LEER") {
      const vorher = D[wahr.seiten.findLast((s) => !s.leer).von] || DOKUMENTE[0];
      jpg = verschlechtern(leerseite(), { ...vorher, thermo: false }, stufe, saat++).canvas.toBuffer("image/jpeg", stufe === "stark" ? 70 : 85);
      wahr.seiten.push({ teil, leer: true, von: null });
      writeFileSync(`ausgabe/stapel/leer-${wahr.seiten.length}-${stufe}.jpg`, jpg);
    } else if (FOLGE[teil]) {
      const f = FOLGE[teil], d = D[f.von], b = new Blatt(d.breite || 210, d.hoehe || 297);
      d.hintergrund?.(b); f.bauen(b);
      jpg = verschlechtern(b, d, stufe, saat++).canvas.toBuffer("image/jpeg", stufe === "stark" ? 70 : 85);
      writeFileSync(`ausgabe/stapel/${teil}-${stufe}.jpg`, jpg);
      wahr.seiten.push({ teil, leer: false, von: f.von, text: b.wahrheit() });
      unterlage = f.von;
    } else {
      const d = D[teil]; breite = d.breite || 210; hoehe = d.hoehe || 297;
      jpg = readFileSync(`ausgabe/briefe/${teil}-${stufe}.jpg`);
      wahr.seiten.push({ teil, leer: false, von: teil }); unterlage = teil;
    }
    const nr = wahr.seiten.length - 1;
    if (unterlage) { const u = wahr.unterlagen.find((x) => x.id === unterlage); if (u) u.seiten.push(nr); else wahr.unterlagen.push({ id: unterlage, seiten: [nr] }); }
    const bild = await pdf.embedJpg(jpg), seite = pdf.addPage([breite * 72 / 25.4, hoehe * 72 / 25.4]);
    seite.drawImage(bild, { x: 0, y: 0, width: seite.getWidth(), height: seite.getHeight() });
  }
  writeFileSync(`ausgabe/stapel/stapel-${stufe}.pdf`, await pdf.save());
  writeFileSync(`ausgabe/stapel/stapel-${stufe}.json`, JSON.stringify(wahr, null, 1));
  console.log(`stapel-${stufe}.pdf: ${wahr.seiten.length} Seiten, ${wahr.unterlagen.length} Unterlagen, ${wahr.seiten.filter((s) => s.leer).length} leere Rückseiten`);
}
