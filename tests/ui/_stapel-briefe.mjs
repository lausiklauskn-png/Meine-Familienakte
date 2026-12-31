// Erfundene Briefe für „Stapel trennen“ (Bausitzung L, 09.12.2026). Alle Namen, Orte und Nummern sind erfunden.
// Eine Seite = Zeilen { text, y (% von oben), x (% von links), gr (Schriftgröße in % der Seitenbreite) }; leer = Rückseite ohne Inhalt.
// Ein Stapel = Folge von Briefen und Trennblättern; `wahr` = Schnitte vor Seite i (0-basiert) und die wegzulassenden Seiten.

/** Frist im Fließtext: immer der 28. in zwei Monaten. Fest auf den 30.12.2026 gesetzt, war sie ab dem 31.12.2026 abgelaufen, und die Akte legt für
 *  Abgelaufenes zu Recht keinen offenen Termin an (lib/fristen-sicher.ts). */
export const FRIST = (() => { const d = new Date(); const z = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 28)).toISOString().slice(0, 10); return { iso: z, text: z.split("-").reverse().join(".") }; })();

const EMPF = [["Familie Erika Muster", "Beispielweg 3", "12345 Probestadt"], ["Herrn Ole Beispiel", "Lindenallee 17", "23456 Musterdorf"], ["Frau Mia Probe", "Am Teich 8a", "34567 Erfundenhausen"]];
const ABS = [
  { name: "Stadtwerke Musterhausen", zeile: "Stadtwerke Musterhausen · Werkstraße 1 · 54321 Musterhausen", betreff: "Jahresabrechnung Strom 2026", kn: "Kundennummer 4711-0815" },
  { name: "Beispiel BKK", zeile: "Beispiel BKK · Postfach 10 20 30 · 65432 Kassenstadt", betreff: "Ihr Antrag auf Kostenübernahme", kn: "Versicherungsnummer A123456789" },
  { name: "Finanzamt Probestadt", zeile: "Finanzamt Probestadt · Steuerweg 5 · 12340 Probestadt", betreff: "Einkommensteuer 2025", kn: "Steuernummer 12/345/67890" },
  { name: "Autohaus Erfunden GmbH", zeile: "Autohaus Erfunden GmbH · Ringstraße 99 · 76543 Erfundenstadt", betreff: "Inspektion Ihres Fahrzeugs", kn: "Auftrag 2026-5531" },
  { name: "Gemeinde Musterdorf", zeile: "Gemeinde Musterdorf · Rathausplatz 1 · 23450 Musterdorf", betreff: "Grundsteuerbescheid 2027", kn: "Aktenzeichen GS-2027-118" },
  { name: "Versicherung Probe AG", zeile: "Versicherung Probe AG · Allee 12 · 87654 Probehausen", betreff: "Beitragsanpassung Hausrat", kn: "Vertragsnummer HR-778899" },
];
const TEXT = [
  "wir danken Ihnen für Ihr Schreiben und teilen Ihnen Folgendes mit.",
  "Bitte prüfen Sie die beigefügten Angaben sorgfältig.",
  "Der Betrag wird zum angegebenen Termin von Ihrem Konto eingezogen.",
  "Sollten Sie Fragen haben, erreichen Sie uns werktags von 8 bis 16 Uhr.",
  `Die Unterlagen reichen Sie bitte bis zum ${FRIST.text} ein.`,
  "Gegen diesen Bescheid kann innerhalb eines Monats Einspruch eingelegt werden.",
  "Wir bitten um Beachtung der nachstehenden Hinweise zur Zahlung.",
  "Die Berechnung entnehmen Sie bitte der folgenden Übersicht.",
];
const fliess = (n, start, y0, schritt = 3.2) => Array.from({ length: n }, (_, i) => ({ text: TEXT[(start + i) % TEXT.length], y: y0 + i * schritt, x: 12 }));
const datum = (i) => `${String(3 + (i * 5) % 25).padStart(2, "0")}.${String(1 + i % 12).padStart(2, "0")}.2026`;

/** Erste Seite eines Briefs. art: "brief" (mit Anrede) | "rechnung" (ohne Anrede) */
function erste(a, e, i, { art = "brief", seiteVon = null, gruss = true, zeilen = 9 } = {}) {
  const z = [
    { text: a.name, y: 4, x: 60, gr: 2.6 },
    { text: a.zeile, y: 13, x: 12, gr: 1.3 },
    { text: e[0], y: 17, x: 12 }, { text: e[1], y: 20, x: 12 }, { text: e[2], y: 23, x: 12 },
    { text: `Probestadt, ${datum(i)}`, y: 31, x: 62 },
    { text: art === "rechnung" ? `Rechnung Nr. 2026-${100 + i}` : a.kn, y: 36, x: 12 },
    ...(art === "rechnung" ? [] : [{ text: `Betreff: ${a.betreff}`, y: 39, x: 12 }]),
  ];
  if (art === "brief") z.push({ text: `Sehr geehrte Damen und Herren,`, y: 45, x: 12 });
  else z.push({ text: "Position  Menge  Preis", y: 45, x: 12 }, { text: "Leistung laut Auftrag  1  148,00 EUR", y: 48, x: 12 }, { text: "Gesamtbetrag  176,12 EUR", y: 52, x: 12 });
  z.push(...fliess(zeilen, i, art === "brief" ? 49 : 57));
  if (gruss) z.push({ text: "Mit freundlichen Grüßen", y: 82, x: 12 }, { text: a.name, y: 88, x: 12 });
  if (seiteVon) z.push({ text: `Seite ${seiteVon[0]} von ${seiteVon[1]}`, y: 95, x: 44 });
  return z;
}
/** Folgeseite: Kopf wie Seite 1 (kleiner), Fließtext, am Ende vielleicht der Gruß. */
function folge(a, i, { seiteVon = null, gruss = false, minus = null, zeilen = 14 } = {}) {
  const z = [{ text: a.name, y: 4, x: 60, gr: 2.0 }, ...(minus ? [{ text: `- ${minus} -`, y: 8, x: 47 }] : []), ...fliess(zeilen, i + 3, 12)];
  if (gruss) z.push({ text: "Mit freundlichen Grüßen", y: 70, x: 12 }, { text: a.name, y: 76, x: 12 });
  if (seiteVon) z.push({ text: `Seite ${seiteVon[0]} von ${seiteVon[1]}`, y: 95, x: 44 });
  return z;
}
/** Anlage ohne Anschrift (Tabelle). */
const anlage = (i) => [{ text: "Anlage: Übersicht", y: 6, x: 12, gr: 2.0 }, ...Array.from({ length: 12 }, (_, k) => ({ text: `${datum(i + k)}  Abschlag  ${(40 + k * 3).toFixed(2).replace(".", ",")} EUR`, y: 14 + k * 3.4, x: 12 }))];

/** Briefe (je eine Liste von Seiten). */
export function briefe() {
  const B = [];
  let i = 0;
  const n = () => i++;
  // 1–2: einseitig, mit Anrede
  B.push({ name: "einseitig", seiten: [erste(ABS[0], EMPF[0], n())] });
  B.push({ name: "einseitig", seiten: [erste(ABS[1], EMPF[1], n())] });
  // 3: zweiseitig, „Seite x von n“
  { const k = n(); B.push({ name: "zweiseitig Seite x von n", seiten: [erste(ABS[2], EMPF[0], k, { seiteVon: [1, 2], gruss: false }), folge(ABS[2], k, { seiteVon: [2, 2], gruss: true })] }); }
  // 4: dreiseitig, „Seite x von n“
  { const k = n(); B.push({ name: "dreiseitig Seite x von n", seiten: [erste(ABS[3], EMPF[2], k, { seiteVon: [1, 3], gruss: false }), folge(ABS[3], k, { seiteVon: [2, 3] }), folge(ABS[3], k, { seiteVon: [3, 3], gruss: true })] }); }
  // 5: zweiseitig ohne Seitenzahl (Vorder- und Rückseite), Gruß erst hinten
  { const k = n(); B.push({ name: "zweiseitig ohne Seitenzahl", seiten: [erste(ABS[4], EMPF[1], k, { gruss: false }), folge(ABS[4], k, { gruss: true })] }); }
  // 6: Rechnung ohne Anrede, einseitig
  B.push({ name: "Rechnung", seiten: [erste(ABS[3], EMPF[0], n(), { art: "rechnung", gruss: false })] });
  // 7: Brief mit Anlage
  { const k = n(); B.push({ name: "Brief mit Anlage", seiten: [erste(ABS[0], EMPF[2], k), anlage(k)] }); }
  // 8: zweiseitig mit „- 2 -“ oben
  { const k = n(); B.push({ name: "zweiseitig - 2 -", seiten: [erste(ABS[5], EMPF[0], k, { gruss: false }), folge(ABS[5], k, { minus: 2, gruss: true })] }); }
  // 9: Rechnung zweiseitig mit Seite x/n
  { const k = n(); B.push({ name: "Rechnung zweiseitig", seiten: [erste(ABS[1], EMPF[2], k, { art: "rechnung", gruss: false, seiteVon: [1, 2] }), folge(ABS[1], k, { seiteVon: [2, 2] })] }); }
  // 10: einseitig gleicher Absender wie davor
  B.push({ name: "einseitig gleicher Absender", seiten: [erste(ABS[1], EMPF[2], n())] });
  return B;
}

/** Stapel = Folge von Brief-Nummern; mitTrennblatt: zwischen je zwei Briefen ein Trennblatt; leereRueckseiten: nach jedem Blatt eine leere Seite. */
export function stapel(nummern, { mitTrennblatt = false, leereRueckseiten = false } = {}) {
  const alle = briefe(), seiten = [], schnitte = [], weg = [];
  nummern.forEach((nr, k) => {
    if (k > 0 && mitTrennblatt) { weg.push(seiten.length); seiten.push({ trennblatt: true }); if (leereRueckseiten) { weg.push(seiten.length); seiten.push({ leer: true }); } }
    if (k > 0) schnitte.push(seiten.length);
    for (const s of alle[nr].seiten) { seiten.push({ zeilen: s }); if (leereRueckseiten) seiten.push({ leer: true }); }
  });
  return { seiten, wahr: { schnitte, weg }, name: nummern.map((n) => alle[n].name).join(" + ") };
}

/** Die Probe-Stapel der Messung (ohne Trennblatt; mit Trennblatt dieselben Folgen). */
export const STAPEL = [
  [0, 1, 5],          // drei einseitige
  [2, 3],             // Seite x von n
  [4, 0, 7],          // zweiseitig ohne Seitenzahl, einseitig, - 2 -
  [6, 8, 9],          // Brief mit Anlage, Rechnung zweiseitig, gleicher Absender
  [1, 9, 5, 2],       // gemischt, gleicher Absender hintereinander
  [3],                // ein Brief allein (Gegenprobe: kein Schnitt)
  [4],                // zweiseitig allein (Gegenprobe)
  [6],                // Brief mit Anlage allein (Gegenprobe)
];
