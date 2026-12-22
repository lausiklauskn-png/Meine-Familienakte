// „Mit KI bearbeiten“ (Block P3, stapel-werkzeug/ki-bearbeiten.ts) mit der echten umkehrbaren Maske der Akte (claudeTor = Weg von
// KI-E-Mail und Copilot, Modul 25). Erfundene Briefe. Proben: was die KI sieht, enthält keinen echten Namen; der Vorschlag trägt nach dem
// Rückweg den echten Namen (Gegenprobe nur verdeckt: Absender fehlt im Titel); Berichtigungen nur an der richtigen Stelle, Kennzeichen/
// IBAN/Aktenzeichen geschützt; Zählwerte ohne Text.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { claudeTor } from "../lib/claude-tor.ts";
import * as ki from "../stapel-werkzeug/ki-bearbeiten.ts";

const fenster = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(fenster, fenster, fenster);
const p = fenster.SbkimPseudonym || globalThis.SbkimPseudonym;
const tor = claudeTor(p, { personen: ["Mara Testfeld"], stellen: [] });
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };

{ // Weg 1 – pseudonymisiert hin, echte Namen zurück
  const teile = [
    { id: "a", text: "Ole Brink\nLindenweg 12, 12345 Musterstadt\nAn: Mara Testfeld, Birkenweg 3\nRechnung vom 03.11.2026 über 412,50 €, zahlbar bis 30.12.2026.\nMit freundlichen Grüßen Ole Brink, Hausmeisterdienst" },
    { id: "b", text: "Stadtwerke Nordheim GmbH\nAbschlag Strom, fällig 15.01.2027.\nHerrn Tore Wiek" },
  ];
  const a = ki.sortierAuftrag(tor, teile, ["Wohnen", "Energie", "Sonstiges"], ["Rechnung", "Abschlag"]);
  assert.equal(a.leck, null);
  const draussen = ["Ole", "Brink", "Mara", "Testfeld", "Lindenweg", "Tore", "Wiek"].filter((w) => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, "u").test(a.auftrag));
  assert.deepEqual(draussen, [], `KI sieht echte Namen: ${draussen}`);
  assert.ok(a.auftrag.includes("Stadtwerke Nordheim GmbH") && a.auftrag.includes("412,50 €") && a.auftrag.includes("30.12.2026"), "Firma, Betrag, Datum bleiben lesbar");
  const tok = Object.keys(a.map).find((k) => a.map[k] === "Ole Brink"); assert.ok(tok, JSON.stringify(a.map));
  const antwort = `Hier: [{"nr":1,"absender":"${tok}","art":"Rechnung","datum":"2026-11-03","bereich":"Wohnen","frist":"2026-12-30","fristWas":"Zahlung an ${tok}"},{"nr":2,"absender":"Stadtwerke Nordheim","art":"Abschlag","datum":null,"bereich":"Strom","frist":"2027-01-15","fristWas":"Abschlag"},{"nr":9,"absender":"x"}]`;
  const v = ki.sortierAntwortLesen(tor, antwort, a.map, teile, ["Wohnen", "Energie", "Sonstiges"]);
  assert.equal(v.size, 2, "unbekannter Teil fällt weg");
  assert.equal(v.get("a").titel, "Ole Brink – Rechnung – 03.11.2026"); assert.equal(v.get("a").frist.was, "Zahlung an Ole Brink");
  assert.equal(v.get("b").bereich, "", "Bereich nur aus der Liste");
  // Gegenprobe: nur verdeckt (ohne Rückweg) → Absender fehlt im Titel
  const nurVerdeckt = { ...tor, zurueck: (t) => ({ text: t, offen: [] }) };
  const g = ki.sortierAntwortLesen(nurVerdeckt, antwort, a.map, teile, ["Wohnen"]);
  assert.ok(!g.get("a").titel.includes("Ole Brink") && !g.get("a").absender, `Gegenprobe: ${g.get("a").titel}`);
  gruen(`Sortieren: KI sieht keinen echten Namen (${Object.keys(a.map).length} Platzhalter), nach dem Rückweg „${v.get("a").titel}“; Gegenprobe nur verdeckt: „${g.get("a").titel}“`);
}
{ // Weg 2 – Berichtigungen an der richtigen Stelle, Schutz
  const seiten = [{ zeilen: [{ text: "Rechnung vom 1O.12.2026 über 12O,50 €" }, { text: "Kennzeichen: XY-AB 12O" }, { text: "Sehr geehrte Frau Mara Testfeld" }, { text: "IBAN DE89 37O4 0044 0532 0130 00" }] }];
  const a = ki.ocrAuftrag(tor, seiten);
  assert.ok(!/Mara|Testfeld/.test(a.auftrag) && a.leck === null, a.auftrag);
  // 2.28.123 Härtung: eine IBAN mit Feldwort geht auch mit Lesefehlern („37O4“) nie lesbar hinaus – die KI kann sie darum nicht berichtigen.
  assert.ok(!/DE89|0532 0130/.test(a.auftrag), `IBAN lesbar: ${a.auftrag}`);
  const ant = JSON.stringify([{ zeile: "S1Z1", alt: "1O.12.2026", neu: "10.12.2026" }, { zeile: "S1Z1", alt: "12O,50", neu: "120,50" }, { zeile: "S1Z2", alt: "12O", neu: "120" },
    { zeile: "S1Z3", alt: [...a.zeilen.get("S1Z3").matchAll(/⟦[^⟧]+⟧/g)][0]?.[0] || "⟦NAME-1⟧", neu: "Anna" }, { zeile: "S1Z1", alt: "gibtsnicht", neu: "x" }, { zeile: "S1Z4", alt: "37O4", neu: "3704" }]);
  const b = ki.ocrAntwortLesen(ant, a.zeilen, seiten);
  assert.equal(b.length, 3, JSON.stringify(b));
  const d = b.find((x) => x.alt === "1O.12.2026"); assert.ok(d && d.s === 13 && d.art === "datum" && !d.schutz);
  assert.ok(b.find((x) => x.alt === "12O,50").art === "betrag");
  assert.ok(b.find((x) => x.zeile === 1).schutz, "Kennzeichen geschützt"); assert.ok(!b.some((x) => x.zeile === 3), "IBAN verdeckt – keine Berichtigung");
  assert.equal(ki.berichtigungsArt("VVohnung", "Wohnung"), "VVW"); assert.equal(ki.berichtigungsArt("Tl", "11"), "T1"); assert.equal(ki.berichtigungsArt("B5", "35"), "B3");
  assert.ok(!ki.istGeschuetzt("1O.12.2026", "Rechnung vom 1O.12.2026"), "Gegenprobe: Datum nicht geschützt");
  gruen("Texterkennung prüfen: 3 von 6 Vorschlägen angenommen (Platzhalter, verdeckte IBAN und Unbekanntes abgewiesen), Lage im echten Text, Kennzeichen geschützt");
}
{ // Lernen – nur Zählwerte
  let z = {};
  z = ki.lernZaehlen(z, { weg: "ocr", art: "O0", entscheidung: "angenommen", stufe: "unsicher" });
  z = ki.lernZaehlen(z, { weg: "ocr", art: "O0", entscheidung: "angenommen", stufe: "unsicher" });
  z = ki.lernZaehlen(z, { weg: "sortieren", art: "Ole Brink", entscheidung: "geaendert", stufe: "Mara Testfeld.pdf" });
  assert.equal(z["ocr|O0|angenommen|unsicher"], 2);
  assert.ok(!/Ole|Brink|Mara|Testfeld|pdf/.test(JSON.stringify(z)), JSON.stringify(z));
  let voll = {}; for (let i = 0; i < 500; i++) voll = ki.lernZaehlen(voll, { weg: i % 2 ? "ocr" : "sortieren", art: ["O0", "T1", "B3", "titel"][i % 4], entscheidung: ["angenommen", "abgelehnt", "geaendert"][i % 3], stufe: ["unsicher", "sicher", "geschuetzt"][i % 3] });
  assert.ok(Object.keys(voll).length <= ki.LERN_MAX_SCHLUESSEL);
  gruen(`Lernen: nur Zählwerte (${JSON.stringify(z)}), kein Text auch bei Namen in der Eingabe (Gegenprobe), begrenzt`);
}
// ---------- Paket 119 Punkt 7 (Klaus 14.12.2026): große Mengen in Stücken, Abbruch behält Fertiges, Kopierweg mit Zählung, Lernpaare ----------
{
  const LEUTE = ["Mara Testfeld", "Ole Brink", "Tore Wiek", "Ina Probe", "Jan Muster", "Lea Beispiel", "Kai Erfunden", "Uta Fiktiv", "Rolf Probst", "Eva Lindt"];
  const torG = claudeTor(p, { personen: LEUTE, stellen: [] });
  const teile = Array.from({ length: 100 }, (_, i) => ({ id: `t${i + 1}`, text: `Stadtwerke Probehausen GmbH\nFrau ${LEUTE[i % 10]}\nMusterweg ${i + 1}, 12345 Musterstadt\nRechnung Nr. ${1000 + i} vom 03.11.2026 über ${10 + i},50 €.\nMit freundlichen Grüßen` }));
  const gesendet = [];
  const frager = { fragen: async (auftrag) => { gesendet.push(auftrag); const nr = [...auftrag.matchAll(/^### T(\d+)$/gm)].map((m) => Number(m[1]));
    return JSON.stringify(nr.map((k) => ({ nr: k, absender: "Stadtwerke Probehausen GmbH", art: "Rechnung", datum: "2026-11-03", bereich: "Wohnen", frist: null }))); } };
  const stand = []; const stuecke = [];
  const r = await ki.kiSortieren(torG, frager, teile, ["Wohnen", "Sonstiges"], ["Rechnung"], { fortschritt: (i, k) => stand.push(`${i}/${k}`), jeStueck: (m) => stuecke.push(m.size) });
  assert.ok("vorschlaege" in r && r.vorschlaege.size === 100, JSON.stringify(r.fehler || r));
  assert.equal(gesendet.length, Math.ceil(100 / ki.KI_STUECK)); assert.equal(stand.at(-1), `${gesendet.length}/${gesendet.length}`);
  assert.equal(stuecke.reduce((a, b) => a + b, 0), 100, "jedes Stück kommt sofort zurück");
  const klar = LEUTE.flatMap((x) => x.split(" ")).filter((w) => gesendet.some((g) => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, "u").test(g)));
  assert.deepEqual(klar, [], `Klarname im gesendeten Text: ${klar}`);
  assert.equal(r.vorschlaege.get("t37").titel, "Stadtwerke Probehausen GmbH – Rechnung – 03.11.2026");
  gruen(`100 Teile in einem Durchlauf: ${gesendet.length} Stücke zu höchstens ${ki.KI_STUECK} („Teil ${stand[2]}“ …), jedes sofort zurück, kein Klarname in ${gesendet.length} Aufträgen`);

  // Abbruch mittendrin: nach Stück 3 angehalten → die 36 fertigen bleiben
  const ab = new AbortController(); let k = 0; const bekommen = new Map();
  const frager2 = { fragen: async (auftrag, signal) => { if (++k === 4) { ab.abort(); throw Object.assign(new Error("angehalten"), { name: "AbortError" }); } return frager.fragen(auftrag, signal); } };
  const r2 = await ki.kiSortieren(torG, frager2, teile, ["Wohnen"], ["Rechnung"], { signal: ab.signal, jeStueck: (m) => { for (const [id, v] of m) bekommen.set(id, v); } });
  assert.ok("vorschlaege" in r2 && r2.abgebrochen && r2.vorschlaege.size === 3 * ki.KI_STUECK && bekommen.size === 3 * ki.KI_STUECK, JSON.stringify({ n: r2.vorschlaege?.size, b: bekommen.size }));
  gruen(`Abbruch nach Stück 3: ${bekommen.size} fertige Teile bleiben (abgebrochen gemeldet)`);

  // Ohne Schlüssel: Kopier-Aufträge mit Zählung; jede Antwort gilt für ihr Stück
  const r3 = await ki.kiSortieren(torG, null, teile, ["Wohnen"], ["Rechnung"]);
  assert.ok("kopieren" in r3 && r3.kopieren.length === Math.ceil(100 / ki.KI_STUECK), String(r3.kopieren?.length));
  let summe = 0; for (const x of r3.kopieren) summe += x.lesen(await frager.fragen(x.auftrag)).size;
  assert.equal(summe, 100);
  assert.ok(!r3.kopieren.some((x) => /Testfeld|Brink|Probst/.test(x.auftrag)), "Kopierweg ohne Klarnamen");
  gruen(`Ohne Schlüssel: ${r3.kopieren.length} Kopier-Aufträge, zusammen 100 Vorschläge, ohne Klarnamen`);

  // Texterkennung prüfen in Stücken: „Kundennumrner“ (rn statt m) in jedem Teil → Berichtigung an der richtigen Stelle
  const ocrTeile = Array.from({ length: 30 }, (_, i) => ({ id: `o${i}`, seiten: [{ zeilen: [{ text: `Frau ${LEUTE[i % 10]}` }, { text: `Kundennumrner bitte angeben` }] }] }));
  const ocrGesendet = [];
  const ocrFrager = { fragen: async (auftrag) => { ocrGesendet.push(auftrag); return JSON.stringify([...auftrag.matchAll(/^(T\d+S\d+Z\d+): .*Kundennumrner/gm)].map((m) => ({ zeile: m[1], alt: "Kundennumrner", neu: "Kundennummer" }))); } };
  const r4 = await ki.kiTextPruefen(torG, ocrFrager, ocrTeile);
  assert.ok("berichtigungen" in r4 && r4.berichtigungen.size === 30 && [...r4.berichtigungen.values()].every((l) => l.length === 1 && l[0].zeile === 1 && l[0].s === 0 && l[0].neu === "Kundennummer"), JSON.stringify(r4.fehler));
  assert.equal(ocrGesendet.length, Math.ceil(30 / ki.KI_STUECK));
  assert.ok(!ocrGesendet.some((g) => /Testfeld|Brink|Wiek/.test(g)), "kein Klarname");
  gruen(`Texterkennung prüfen: 30 Teile in ${ocrGesendet.length} Stücken, je eine Berichtigung an der richtigen Stelle, kein Klarname`);

  // In einem Zug: Texterkennung + Sortieren, ein Balken über alle Stücke
  const zug = []; const r5 = await ki.kiAlles(torG, { fragen: async (a) => (/^T\d+S\d+Z\d+: /m.test(a) ? ocrFrager : frager).fragen(a) }, teile.slice(0, 30), ocrTeile.map((t, i) => ({ ...t, id: `t${i + 1}` })), ["Wohnen"], ["Rechnung"], { fortschritt: (i, k2) => zug.push(`${i}/${k2}`) });
  assert.ok(r5.vorschlaege.size === 30 && r5.berichtigungen.size === 30 && zug.join() === "1/3,2/3,3/3" && !r5.abgebrochen, JSON.stringify({ v: r5.vorschlaege.size, b: r5.berichtigungen.size, zug, f: r5.fehler }));
  gruen(`In einem Zug: 30 Teile – ${r5.vorschlaege.size} Vorschläge und ${r5.berichtigungen.size} Berichtigungen, Balken ${zug.join(" · ")}`);
}
{ // Lernpaare: übernommen → beim nächsten Lesen ohne KI richtig; verworfen → kein Paar
  const u = await import("../stapel-werkzeug/kern/unsicher.ts");
  const zeilen = [{ text: "Kundennumrner: 4711, Kundennumrner bitte angeben", unsicher: [{ s: 0, l: 13, b: { x: 1, y: 2, w: 3, h: 4 } }, { s: 30, l: 5 }] }];
  const gegen = u.lernpaareAnwenden(zeilen, []);
  assert.equal(gegen[0].text, zeilen[0].text, "Gegenprobe: verworfen = kein Lernpaar = unverändert");
  let l = u.lernpaarMerken([], "Kundennumrner", "Kundennummer");
  const neu = u.lernpaareAnwenden(zeilen, l);
  assert.equal(neu[0].text, "Kundennummer: 4711, Kundennummer bitte angeben");
  assert.deepEqual(neu[0].unsicher.map((x) => [x.s, x.l]), [[0, 12], [20, 12]], JSON.stringify(neu[0].unsicher));
  assert.deepEqual(neu[0].unsicher[0].b, { x: 1, y: 2, w: 3, h: 4 }, "Wort-Box bleibt");
  assert.equal(zeilen[0].text.startsWith("Kundennumrner"), true, "Eingabe unverändert");
  assert.equal(u.lernpaareAnwenden([{ text: "XKundennumrner" }], l)[0].text, "XKundennumrner", "nur ganze Wörter");
  for (const [a, b] of [["⟦NAME-1⟧", "Mara"], ["zwei Wörter", "eins"], ["x", "y"], ["gleich", "gleich"]]) assert.ok(!u.lernpaarTaugt(a, b), `${a} → ${b}`);
  l = u.lernpaarMerken(l, "Kundennumrner", "Kundennummer"); assert.equal(l[0].n, 2);
  let voll = []; for (let i = 0; i < u.LERNPAAR_MAX + 5; i++) voll = u.lernpaarMerken(voll, `Wort${i}x`, `Wort${i}y`); assert.equal(voll.length, u.LERNPAAR_MAX);
  gruen("Lernpaare: übernommen → nächstes Lesen ohne KI richtig (markiert, Wort-Box bleibt), nur ganze Wörter, keine Platzhalter/Mehrwort; Gegenprobe ohne Paar unverändert; begrenzt");
}
{ // 2.28.123 Ausschlussverfahren (Klaus): erst aus den übrigen Unterlagen ausschließen, dann fragen. Erfunden: Abrechnungen Firma A Jan–Okt,
  // Kündigung bei A zum 31.10., Vertrag mit B ab 01.11.; eine Abrechnung „Mai“ ohne Firmenkopf im zweiten Stück (Stücke zu 12).
  const monate = ["Januar", "Februar", "März", "April", "Juni", "Juli", "August", "September", "Oktober"];
  const teile = [
    ...monate.map((m, i) => ({ id: `a${i}`, text: `Alfa Logistik GmbH\nEntgeltabrechnung ${m} 2025\nMara Testfeld, Personal-Nr. 0815`})),
    { id: "kuend", text: "Alfa Logistik GmbH\nKündigung des Arbeitsverhältnisses zum 31.10.2025\nMara Testfeld" },
    { id: "vertrag", text: "Beta Spedition GmbH\nArbeitsvertrag mit Mara Testfeld, Beginn 01.11.2025" },
    { id: "dez", text: "Beta Spedition GmbH\nEntgeltabrechnung Dezember 2025" },
    { id: "mai", text: "Entgeltabrechnung Mai 2025\nMara Testfeld\nBrutto 3.000,00 €" },
  ];
  const r = await ki.kiSortieren(tor, null, teile, ["Arbeit & Einkommen", "Sonstiges"], ["Entgeltabrechnung", "Kündigung", "Vertrag"]);
  assert.ok("kopieren" in r && r.kopieren.length === 2, JSON.stringify(Object.keys(r)));
  const zwei = r.kopieren[1];
  assert.ok(zwei.auftrag.includes(ki.AUSSCHLUSS_SATZ), "Ausschluss-Satz fehlt");
  assert.ok(/Übersicht aller 13 gewählten Unterlagen/.test(zwei.auftrag) && /T10: Alfa Logistik GmbH · Kündigung des Arbeitsverhältnisses zum 31\.10\.2025/.test(zwei.auftrag) && /T11: Beta Spedition GmbH · Arbeitsvertrag mit ⟦[A-Z]+-\d+⟧, Beginn 01\.11\.2025/.test(zwei.auftrag), zwei.auftrag.slice(0, 1500));
  assert.ok(/### T13\n/.test(zwei.auftrag) && !/### T1\n/.test(zwei.auftrag), "Nummern über die Stücke hinweg");
  assert.ok(!/Mara|Testfeld/.test(zwei.auftrag), "Übersicht verdeckt keine Namen");
  assert.deepEqual(zwei.kennungen.map((k) => k.k), ["T13"]);
  // die KI ordnet ohne Rückfrage zu (Mai liegt vor der Kündigung zum 31.10.) – die Antwort mit „nr“: 13 trifft den Teil „mai“
  const m = zwei.lesen(JSON.stringify([{ nr: 13, absender: "Alfa Logistik GmbH", art: "Entgeltabrechnung", datum: "2025-05-31", bereich: "Arbeit & Einkommen", frist: null, fristWas: "", grund: "Mai liegt vor der Kündigung bei Alfa zum 31.10.; Beta erst ab 01.11." }]));
  assert.equal(m.get("mai")?.absender, "Alfa Logistik GmbH");
  // Gegenprobe alter Stand: ohne Satz und Übersicht sieht das zweite Stück weder Kündigung noch Vertrag – die KI müsste fragen
  globalThis.__ausschlussAlt = true;
  const g = await ki.kiSortieren(tor, null, teile, ["Arbeit & Einkommen", "Sonstiges"], ["Entgeltabrechnung"]);
  delete globalThis.__ausschlussAlt;
  const gz = "kopieren" in g ? g.kopieren[1].auftrag : "";
  assert.ok(!gz.includes(ki.AUSSCHLUSS_SATZ) && !/Kündigung|Beta Spedition/.test(gz), gz.slice(0, 600));
  gruen("Ausschlussverfahren: Satz und verdeckte Übersicht aller 13 Unterlagen vor jedem Stück, Nummern T1–T13 über die Stücke, Antwort „nr 13“ → Mai = Alfa; Gegenprobe alter Stand: Stück 2 ohne Kündigung/Vertrag");
}
{ // HS4 17.12. (HOCH in #415): die Übersicht ließ Namen lesbar hinaus – zwei Zeilen einzeln verdeckt, ohne Zusammenhang. Jetzt: Unterlage
  // einmal ganz verdecken, Zeile aus DIESEM Text, Wächter wie beim Auftrag. Erfundene Namen, kein Profil (nur „Mara Testfeld“).
  const faelle = [
    ["Herrn\nTjark Wolkenstein\nMühlenweg 4\n24103 Kiel", ["Tjark", "Wolkenstein", "Mühlenweg"]],
    ["Name, Vorname\nBrinkholm, Enno\nGeburtsdatum 03.04.1971", ["Brinkholm", "Enno", "1971"]],
    ["Kontoinhaber Hiltrud Sandmoor\nIBAN DE89 3704 0044 0532 0130 00", ["Hiltrud", "Sandmoor", "DE89"]],
    ["LOHNSTEUERKARTE 1988\nDISTELKAMP JOOST\nSteuerklasse III", ["DISTELKAMP", "JOOST"]],
    ["An: Wiebke Rabenhorst\nBetreff: Mahnung", ["Wiebke", "Rabenhorst"]],
    ["Frau\nGesa Brinkmeier\nLindenweg 12", ["Gesa", "Brinkmeier", "Lindenweg"]],
    ["Antragsteller\nOle Kiefernhain\nAntrag auf Wohngeld", ["Ole", "Kiefernhain"]],
    ["Versicherungsnehmer: Jonte Möwenfeld\nVertrag 4711-22", ["Jonte", "Möwenfeld"]],
  ];
  const teile = [...faelle.map(([text], i) => ({ id: `f${i}`, text })),
    { id: "ok", text: "Stadtwerke Beispielstadt GmbH\nJahresabrechnung 2025" }, { id: "kopf", text: "LETZTE MAHNUNG\nBITTE BEACHTEN\nZahlung bis 30.12.2026" }];
  const ueb = (a) => a.auftrag.split("\n").filter((z) => /^T\d+: /.test(z));
  const neu = ueb(ki.sortierAuftrag(tor, [teile[8]], ["Sonstiges"], [], { alle: teile }));
  const offen = (zeilen) => faelle.flatMap(([, w], i) => w.filter((x) => (zeilen[i] || "").includes(x)).map((x) => `T${i + 1} ${x}`));
  assert.equal(neu.length, 10, neu.join("\n"));
  assert.deepEqual(offen(neu), [], neu.join("\n"));
  assert.ok(neu[8].includes("Stadtwerke Beispielstadt GmbH · Jahresabrechnung 2025") && neu[9].includes("LETZTE MAHNUNG · BITTE BEACHTEN"), neu.slice(8).join(" | "));
  // auch der Text der Unterlage selbst (als Stück)
  const stueckOffen = faelle.flatMap(([text, w], i) => { const v = tor.verdecken(text, {}); return w.filter((x) => v.text.includes(x)).map((x) => `F${i + 1} ${x}`); });
  assert.deepEqual(stueckOffen, []);
  // Wächter: was die Maske in der Zeile noch findet, geht nicht hinaus
  const halb = { ...tor, verdecken: (t, m) => t.includes("Antrag auf") ? { text: t, map: m, leck: null } : tor.verdecken(t, m) }; // erster Durchgang übersieht den Namen, der Wächter findet ihn
  const w = ueb(ki.sortierAuftrag(halb, [teile[8]], ["Sonstiges"], [], { alle: teile }));
  assert.equal(w[6], "T7: (ohne Angaben)", w[6]);
  globalThis.__uebersichtAlt = true; globalThis.__maske14Aus = true; // alter Stand ganz: auch die Maske von damals (kannte Vorname + Nachname ohne Anrede nicht)
  const alt = ueb(ki.sortierAuftrag(tor, [teile[8]], ["Sonstiges"], [], { alle: teile }));
  delete globalThis.__uebersichtAlt; delete globalThis.__maske14Aus;
  const altOffen = new Set(offen(alt).map((x) => x.split(" ")[0]));
  assert.ok(altOffen.size >= 4, `Gegenprobe: nur ${[...altOffen].join(",")} lesbar\n${alt.join("\n")}`);
  gruen(`Übersicht: 8 Fälle („Herrn“ ⏎ Name, „Name, Vorname“, Kontoinhaber, GROSS unter Formularkopf, „An:“, „Frau“ ⏎ Name, Antragsteller, Versicherungsnehmer) ohne lesbaren Namen, Kopf/Firma lesbar, Wächter greift; Gegenprobe Stand #415: ${altOffen.size} von 8 Zeilen mit Namen`);
}
{ // HS4/Klaus 17.12.: dieselbe Kundennummer/Versicherungsnummer/Vertragsnummer in Unterlagen verschiedener Stücke → derselbe Platzhalter,
  // auch in der Übersicht; Rückweg: Platzhalter in der Antwort → echte Nummer. Erfunden: 14 Unterlagen, Stücke zu 12 → T1 und T14 in verschiedenen Stücken.
  const nummern = ["Kundennummer 88213345", "Versicherungsnummer VS-4471-2290", "Vertragsnummer 55-102-9981"];
  const teile = Array.from({ length: 14 }, (_, i) => ({ id: `n${i}`, text: i === 0 || i === 13
    ? `Wolkenpost Versicherung AG\n${i ? "Schadenmeldung" : "Versicherungsschein"}\n${nummern.join("\n")}`
    : `Stadtwerke Beispielstadt GmbH\nAbschlag ${i}\nKundennummer ${70000000 + i}` }));
  const platz = (auftrag, teil) => { const blk = auftrag.split(/^### /m).find((b) => b.startsWith(`${teil}\n`)) || ""; return nummern.map((x) => blk.match(new RegExp(`${x.split(" ")[0]}:? (⟦[A-Z]+-\\d+⟧)`))?.[1] || "lesbar"); };
  const lauf = async () => { const r = await ki.kiSortieren(tor, null, teile, ["Versicherungen", "Sonstiges"], []); return "kopieren" in r ? r.kopieren : []; };
  const k = await lauf();
  assert.equal(k.length, 2);
  const p1 = platz(k[0].auftrag, "T1"), p14 = platz(k[1].auftrag, "T14");
  assert.ok(p1.every((x) => x !== "lesbar"), `T1: ${p1}`);
  assert.deepEqual(p14, p1, `Stück 1: ${p1} · Stück 2: ${p14}`);
  // Rückweg: die KI nennt im zweiten Stück die Nummer als Platzhalter → auf dem Gerät die echte
  const m = k[1].lesen(JSON.stringify([{ nr: 14, absender: "Wolkenpost Versicherung AG", art: "Schadenmeldung", datum: null, bereich: "Versicherungen", frist: "2027-01-15", fristWas: `Rückmeldung zu ${p1[1]}` }]));
  assert.equal(m.get("n13")?.frist?.was, "Rückmeldung zu VS-4471-2290", JSON.stringify(m.get("n13")));
  // In einem Zug (kiAlles) dieselbe Zuordnung über die Stücke
  const auftraege = []; const frager = { fragen: async (a) => { auftraege.push(a); return "[]"; } };
  await ki.kiAlles(tor, frager, teile, [], ["Versicherungen", "Sonstiges"], []);
  const sort = auftraege.filter((a) => a.startsWith("Ordne jeden Brief ein"));
  assert.deepEqual(platz(sort[1], "T14"), platz(sort[0], "T1"), "In einem Zug: Stücke mit verschiedener Zuordnung");
  globalThis.__zuordnungJeStueck = true;
  const g = await lauf();
  delete globalThis.__zuordnungJeStueck;
  const g1 = platz(g[0].auftrag, "T1"), g14 = platz(g[1].auftrag, "T14");
  assert.notDeepEqual(g14, g1, "Gegenprobe gleich");
  gruen(`Nummern über die Stücke: T1 und T14 (verschiedene Stücke) tragen dieselben Platzhalter ${p1.join(" ")}, auch „In einem Zug“; Rückweg Platzhalter → VS-4471-2290; Gegenprobe Zuordnung je Stück: ${g1.join(" ")} ≠ ${g14.join(" ")}`);
}
{ // Runde 3 der Prüfung (M5): die Übersicht EINMAL je Lauf rechnen – 200 Unterlagen in Stücken zu 12 (17 Aufträge)
  const teile = Array.from({ length: 200 }, (_, i) => ({ id: `u${i}`, text: `Stadtwerke Beispielstadt GmbH\nAbschlag ${i + 1}\nKundennummer ${80000000 + i}\n${"Verbrauch und Zählerstand. ".repeat(20)}` }));
  const zaehle = () => { let n = 0; return { t: { ...tor, verdecken: (x, m) => { n++; return tor.verdecken(x, m); } }, n: () => n }; };
  const lauf = async () => { const z = zaehle(); const t0 = Date.now(); const r = await ki.kiSortieren(z.t, null, teile, ["Energie", "Sonstiges"], []); return { n: z.n(), ms: Date.now() - t0, k: "kopieren" in r ? r.kopieren : [] }; };
  const neu = await lauf();
  assert.equal(neu.k.length, 17);
  assert.ok(neu.k.every((x) => (x.auftrag.match(/^T\d+: /gm) || []).length === 200), "Übersicht in jedem Auftrag vollständig");
  assert.equal(neu.k[0].auftrag.split(/^Übersicht/m)[1].split("### ")[0], neu.k[16].auftrag.split(/^Übersicht/m)[1].split("### ")[0], "Übersicht in jedem Auftrag gleich");
  globalThis.__uebersichtJeStueck = true; const alt = await lauf(); delete globalThis.__uebersichtJeStueck;
  assert.ok(neu.n <= 1000 && alt.n >= 5 * neu.n, `neu ${neu.n} / alt ${alt.n} Maskierungen`);
  gruen(`Übersicht einmal je Lauf: 200 Unterlagen, 17 Aufträge, ${neu.n} Maskierungen in ${neu.ms} ms (jeder Auftrag mit derselben vollen Übersicht); Gegenprobe Stand 65279e1: ${alt.n} Maskierungen in ${alt.ms} ms`);
}
{ // HS4 17.12. (H4): „Texterkennung prüfen“ und „In einem Zug“ verdeckten Zeile für Zeile – ohne Zusammenhang gingen harte Angaben
  // lesbar hinaus. Jetzt die Seite als Ganzes. Die 8 Formulare der Prüf-Sitzung (erfunden), ohne und mit Profil.
  const { FORMULARE } = await import("../tests/daten/pruef-formulare.mjs");
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const steht = (t, w) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(w)}(?![\\p{L}\\p{N}])`, "u").test(t);
  const pruefWeg = () => { const offen = []; for (const f of FORMULARE) for (const pr of [[], f.profil]) {
    const t2 = claudeTor(p, { personen: pr, stellen: [] });
    const seiten = [{ zeilen: f.text.split("\n").map((text) => ({ text })) }];
    const a = ki.ocrAuftrag(t2, seiten);
    if (a.leck) continue; // zurückgehalten ist dicht
    for (const w of f.hart) if (steht(a.auftrag, w)) offen.push(`${f.name}: ${w}`);
  } return offen; };
  const neu = pruefWeg();
  assert.deepEqual(neu, [], neu.join(" · "));
  globalThis.__ocrZeilenAlt = true; const alt = pruefWeg(); delete globalThis.__ocrZeilenAlt;
  assert.ok(alt.length >= 10, `Gegenprobe nur ${alt.length}`);
  gruen(`Texterkennung prüfen: 8 Formulare ohne/mit Profil, 0 harte Angaben lesbar (Seite als Ganzes verdeckt); Gegenprobe Zeile für Zeile: ${alt.length} lesbar`);
}
{ // Runde 7 (F4): leckt ein Stück erst durch die gemeinsame Zuordnung, geht nie ein leerer Auftrag hinaus; nur die betroffene Unterlage
  // bleibt zurück, die Meldung nennt keinen Namen. Gestellte Maske: „GEHEIM“ leckt erst, wenn schon etwas in der Zuordnung steht.
  const stub = { ...tor, verdecken: (t, m) => { const v = tor.verdecken(t, m); return /GEHEIM/.test(t) && Object.keys(v.map).length > 1 ? { ...v, leck: "Geheimname" } : v; } };
  const teile = [{ id: "a", text: "Stadtwerke Beispielstadt GmbH\nAbschlag für Mara Testfeld" }, { id: "b", text: "Wolkenpost AG\nBrief GEHEIM an Herrn Ole Brink" }, { id: "c", text: "Hausverwaltung Nord GmbH\nNebenkosten 2025" }];
  const lauf = async () => { const r = await ki.kiSortieren(stub, null, teile, ["Sonstiges"], []); return "kopieren" in r ? r : { kopieren: [], fehler: [r.leck] }; };
  const neu = await lauf();
  assert.ok(neu.kopieren.length === 1 && neu.kopieren[0].auftrag.trim() && !/GEHEIM/.test(neu.kopieren[0].auftrag) && /### T1/.test(neu.kopieren[0].auftrag) && /### T3/.test(neu.kopieren[0].auftrag), JSON.stringify(neu.kopieren.map((k) => k.auftrag.slice(-120))));
  assert.deepEqual(neu.fehler, [ki.NICHT_GESENDET(2)]);
  assert.ok(!neu.fehler.join(" ").includes("Geheimname"));
  globalThis.__leerAuftragAlt = true; const alt = await lauf(); delete globalThis.__leerAuftragAlt;
  assert.ok(alt.kopieren.some((k) => !k.auftrag.trim()) || alt.fehler.some((f) => /Geheimname/.test(f)), JSON.stringify(alt.fehler));
  gruen(`Kein leerer Auftrag: Unterlage 2 leckt erst mit der gemeinsamen Zuordnung → nur sie bleibt zurück („${ki.NICHT_GESENDET(2)}“), T1 und T3 gehen; Gegenprobe Stand 0efcab7: leerer Auftrag bzw. Name in der Meldung`);
}
console.log(`\nMit KI bearbeiten: ${n} grün`);
