// Stapel trennen (Bausitzung L, 09.12.2026): Kern lib/stapel-trennen.ts – Trennblatt im Bild (QR-Code), leere Seite,
// Vorschläge aus den Zeilen der Texterkennung, Teile. Bilder und Briefe erfunden; die echte Texterkennung misst tests/ui/stapel-trennen.test.mjs.
const assert = (await import("node:assert/strict")).default;
const vm = (await import("node:vm")).default;
const { readFileSync } = await import("node:fs");
const k = await import("../stapel-werkzeug/kern/erkennung.ts");
const { briefe, stapel, STAPEL, FRIST } = await import("../tests/ui/_stapel-briefe.mjs");
let n = 0;
const gruen = (text) => { n++; console.log(`🟢 ${text}`); };

// ---------- Bilder ----------
const ctx = {}; vm.createContext(ctx); vm.runInContext(readFileSync(new URL("../public/apps/workflow-pdf/vendor/qrcode.js", import.meta.url), "utf8") + ";this.qrcode=qrcode;", ctx);
const fremd = (() => { const q = ctx.qrcode(2, "Q"); q.addData("BCD 001 1 SCT ERF"); q.make(); return Array.from({ length: 25 }, (_, r) => Array.from({ length: 25 }, (_, c) => q.isDark(r, c) ? "#" : ".").join("")); })();
let saat = 7; const zufall = () => (saat = (saat * 1103515245 + 12345) % 2147483648) / 2147483648;
/** A4-Seite in Graustufen mit einem QR-Muster (feld px je Feld, Drehung grad), Papierton, Rauschen, ein paar Textbalken. */
function seite(muster, { w = 1000, feld = 10, grad = 0, mx = 0.5, my = 0.45, papier = 245, rauschen = 18, unschaerfe = true, text = true } = {}) {
  const h = Math.round(w * 1.414), g = new Uint8Array(w * h).fill(papier);
  if (text) for (let z = 0; z < 26; z++) { const y0 = Math.round(h * (0.08 + z * 0.033)); if (Math.abs(y0 / h - my) < 0.17) continue; const x1 = Math.round(w * (0.1 + zufall() * 0.1)), x2 = Math.round(w * (0.55 + zufall() * 0.35)); for (let y = y0; y < y0 + 9; y++) for (let x = x1; x < x2; x++) if ((x >> 3) % 3) g[y * w + x] = 40; }
  if (muster) {
    const N = muster.length, cx = w * mx, cy = h * my, r = grad * Math.PI / 180, co = Math.cos(r), si = Math.sin(r), halb = N * feld / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = y - cy, u = co * dx + si * dy + halb, v = -si * dx + co * dy + halb;
      const c = Math.floor(u / feld), z = Math.floor(v / feld);
      if (c >= 0 && z >= 0 && c < N && z < N && muster[z][c] === "#") g[y * w + x] = 25;
    }
  }
  if (unschaerfe) { const a = Uint8Array.from(g); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; g[i] = (a[i] * 4 + a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) >> 3; } }
  for (let i = 0; i < g.length; i++) g[i] = Math.max(0, Math.min(255, g[i] + Math.round((zufall() - 0.5) * rauschen)));
  return { g, w, h };
}
{
  const faelle = [
    ["gerade, Feld 10 px", {}], ["klein, Feld 6 px", { feld: 6 }], ["groß, Feld 14 px", { feld: 14 }],
    ["90° gedreht", { grad: 90 }], ["auf dem Kopf (180°)", { grad: 180 }], ["270°", { grad: 270 }], ["schief 3°", { grad: 3 }], ["schief −4°", { grad: -4 }],
    ["grauer Papierton, starkes Rauschen", { papier: 205, rauschen: 40 }], ["kleiner QR unten (Feld 4 px)", { feld: 4, my: 0.9 }],
  ];
  const werte = [];
  for (const [name, o] of faelle) { const s = seite(k.TRENNBLATT_QR, o); const r = k.trennblattImBild(s.g, s.w, s.h); werte.push(`${name}: ${r.treffer}`); assert.ok(r.gefunden, `${name}: nicht gefunden (${r.treffer})`); }
  gruen(`Trennblatt im Bild gefunden – ${faelle.length} Lagen (${werte.join(" · ")})`);
}
{
  const s1 = seite(fremd), r1 = k.trennblattImBild(s1.g, s1.w, s1.h);
  const s2 = seite(null), r2 = k.trennblattImBild(s2.g, s2.w, s2.h);
  const s3 = seite(fremd, { grad: 180 }), r3 = k.trennblattImBild(s3.g, s3.w, s3.h);
  assert.ok(!r1.gefunden && !r2.gefunden && !r3.gefunden, JSON.stringify([r1, r2, r3]));
  gruen(`Gegenprobe: fremder QR-Code (wie auf einer Rechnung) ${r1.treffer} / gedreht ${r3.treffer}, Textseite ohne QR ${r2.treffer} – kein Trennblatt`);
}
{
  const leer = seite(null, { text: false, rauschen: 10 }), voll = seite(null);
  assert.ok(k.leerSeite(leer.g, leer.w, leer.h) && !k.leerSeite(voll.g, voll.w, voll.h));
  gruen("leere Rückseite erkannt, Textseite nicht leer");
}
{
  const akte = ["Familienakte"]; // Wort der App auf ihrem Blatt (aus dem Anschluss; der Kern kennt keinen App-Namen)
  assert.ok(k.istTrennblattText("TRENNBLATT\n– Familienakte –\nZwischen zwei Briefe") && k.istTrennblattText("TRENN BLATT familienakte", akte) && !k.istTrennblattText("Trennblatt für Ordner Steuer", akte) && !k.istTrennblattText("Familienakte Muster", akte));
  assert.ok(!k.istTrennblattText("TRENN BLATT familienakte"), "Gegenprobe: ohne Wort der App nur die feste Aufschrift");
  gruen("Aufschrift „TRENNBLATT – Familienakte“ in der Texterkennung erkannt (nur zusammen)");
}

// ---------- Vorschläge aus den Zeilen ----------
const zuSeite = (s) => s.trennblatt ? { zeilen: [{ text: "TRENNBLATT", y: 10 }, { text: "– Familienakte –", y: 16 }], trennblatt: true } : s.leer ? { zeilen: null, leer: true } : { zeilen: s.zeilen.map(({ text, y }) => ({ text, y })) };
/** Texterkennung nachgeahmt: einzelne Zeichen vertauscht, Umlaute verloren, ein Teil der Zeilen fehlt. */
const verrauscht = (s, stufe) => s.zeilen ? { ...s, zeilen: s.zeilen.filter(() => zufall() > stufe * 0.15).map((z) => ({ ...z, text: z.text.replace(/[äöü]/g, (c) => zufall() < stufe ? ({ ä: "a", ö: "o", ü: "u" })[c] : c).replace(/[a-z]/g, (c) => zufall() < stufe * 0.04 ? "i" : c) })) } : s;
function messen(mitTrennblatt, stufe = 0, leereRueckseiten = false) {
  let richtig = 0, gesamt = 0, falsch = 0, ganz = 0;
  for (const folge of STAPEL) {
    const st = stapel(folge, { mitTrennblatt, leereRueckseiten }); const v = k.schnitteVorschlagen(st.seiten.map(zuSeite).map((s) => verrauscht(s, stufe)));
    const soll = new Set(st.wahr.schnitte), ist = new Set(v.schnitte.keys());
    gesamt += soll.size; richtig += [...soll].filter((x) => ist.has(x)).length; falsch += [...ist].filter((x) => !soll.has(x)).length;
    const weg = [...v.weg].sort().join(","), wegSoll = [...st.wahr.weg].sort().join(",");
    if ([...soll].every((x) => ist.has(x)) && ist.size === soll.size && weg === wegSoll) ganz++;
  }
  return { richtig, gesamt, falsch, ganz, stapel: STAPEL.length };
}
{
  const m = messen(true);
  assert.equal(m.richtig, m.gesamt); assert.equal(m.falsch, 0); assert.equal(m.ganz, m.stapel);
  const m2 = messen(true, 0, true);
  assert.equal(m2.ganz, m2.stapel, `mit leeren Rückseiten: ${JSON.stringify(m2)}`);
  gruen(`mit Trennblatt: ${m.richtig}/${m.gesamt} Schnitte, 0 falsche, ${m.ganz}/${m.stapel} Stapel ganz richtig (auch mit leeren Rückseiten; Trennblatt und leere Seite fallen weg)`);
}
{
  const m = messen(false);
  assert.ok(m.richtig === m.gesamt && m.falsch === 0, JSON.stringify(m));
  const r = messen(false, 1);
  console.log(`   Text verrauscht wie eine schwache Texterkennung: ${r.richtig}/${r.gesamt} Schnitte, ${r.falsch} falsche, ${r.ganz}/${r.stapel} Stapel ganz richtig`);
  assert.ok(r.richtig / r.gesamt >= 0.8 && r.falsch <= 2, JSON.stringify(r));
  gruen(`ohne Trennblatt (Vorschlag): ${m.richtig}/${m.gesamt} Schnitte, ${m.falsch} falsche, ${m.ganz}/${m.stapel} Stapel ganz richtig; zweiseitige Briefe, „Seite x von n“, „- 2 -“, Anlage und Rechnung bleiben zusammen`);
}
{
  // Einzelfälle der Regeln
  const B = briefe();
  const z = (s) => ({ zeilen: s.map(({ text, y }) => ({ text, y })) });
  let v = k.schnitteVorschlagen([z(B[2].seiten[0]), z(B[2].seiten[1])]); assert.equal(v.schnitte.size, 0, "Seite 2 von 2 ist kein neuer Brief");
  v = k.schnitteVorschlagen([z(B[0].seiten[0]), z(B[9].seiten[0])]); assert.deepEqual([...v.schnitte.keys()], [1], "zwei Briefe desselben Absenders werden getrennt");
  v = k.schnitteVorschlagen([z(B[6].seiten[0]), z(B[6].seiten[1])]); assert.equal(v.schnitte.size, 0, "Anlage bleibt beim Brief");
  v = k.schnitteVorschlagen([z(B[0].seiten[0]), { zeilen: null, leer: true }, z(B[1].seiten[0])]); assert.deepEqual([...v.schnitte.keys()], [2], "leere Rückseite gehört zum Brief davor");
  gruen("Regeln einzeln: „Seite 2 von 2“ bleibt, gleicher Absender wird getrennt, Anlage bleibt, leere Rückseite gehört nach vorn");
}
{
  assert.deepEqual(k.teileAusSchnitten(7, [2, 4], [2]), [[0, 1], [3], [4, 5, 6]]);
  assert.deepEqual(k.teileAusSchnitten(3, [1, 2], [1]), [[0], [2]]);
  assert.deepEqual(k.teileAusSchnitten(3, [], [0]), [[1, 2]]);
  assert.deepEqual(k.teileAusSchnitten(4, [3], []), [[0, 1, 2], [3]]);
  assert.equal(k.teilName("Scan 2026-12-09.pdf", 2, 3), "Scan 2026-12-09 – Brief 2 von 3.pdf");
  gruen("Teile aus Schnitten: Trennblatt fällt weg, keine leeren Teile; Name „… – Brief 2 von 3.pdf“");
}
{
  // Vorschlag je Brief (Regeln der Akte, lib/stapel-vorschlag.ts; bis 2.28.115 im Kern) aus dem Text – Datum, Bereich, Termine wie die Fristen-Ankunft.
  const kern = await import("../stapel-werkzeug/kern/index.ts");
  const text = briefe()[2].seiten.flat().map((z) => z.text).join("\n");
  const v = await (await import("../lib/stapel-vorschlag.ts")).teilVorschlag(text, { name: "Stapel – Brief 1 von 2.pdf", heute: "2026-12-09" });
  assert.ok(v.datum && /^\d{4}-\d{2}-\d{2}$/.test(v.datum), JSON.stringify(v));
  assert.ok(v.termine.some((t) => t.datum === FRIST.iso && t.zitat.includes(FRIST.text)), JSON.stringify(v.termine));
  assert.ok(v.bereich && v.titel);
  const schnitte = kern.schnittListe(k.schnitteVorschlagen(stapel([0, 1]).seiten.map(zuSeite)));
  assert.deepEqual(schnitte.map((x) => [x.vorSeite, x.nachSeite, x.sicher]), [[1, 0, false]]); assert.ok(schnitte[0].grund.length);
  gruen(`Kern-API: teilVorschlag → Datum ${v.datum}, Bereich „${v.bereich}“, Termin ${FRIST.text} mit Textstelle; schnittListe mit Grund (${schnitte[0].grund.join(", ")})`);
}
{
  // Seiten weglassen (Klaus 09.12.: „überflüssige Seiten gleich dort löschen“): leer, fast leer, doppelt eingezogen, Trennblatt; Beilage nur Hinweis.
  const brief = seite(null), leer = seite(null, { text: false }), anders = seite(null);
  const fast = seite(null, { text: false }); for (const cy of [350, 707, 1060]) for (let y = cy - 22; y <= cy + 22; y++) for (let x = 80; x <= 124; x++) if ((x - 102) ** 2 + (y - cy) ** 2 <= 484) fast.g[y * fast.w + x] = 30; // Lochung (drei Löcher)
  const merk = (b, zeilen = null) => ({ zeilen, dunkel: k.dunkelAnteil(b.g, b.w, b.h), abdruck: k.seitenAbdruck(b.g, b.w, b.h), leer: k.leerSeite(b.g, b.w, b.h) });
  const nochmal = (() => { const c = Uint8Array.from(brief.g); for (let i = 0; i < c.length; i += 97) c[i] = Math.min(255, c[i] + 6); return { ...brief, g: c }; })(); // gleiches Bild, anderes Rauschen
  const T = (t) => [{ text: t, y: 20 }];
  const seiten = [merk(brief, T("Sehr geehrte Frau Muster")), merk(nochmal, T("Sehr geehrte Frau Muster")), merk(leer), merk(fast), merk(anders, T("Sehr geehrte Frau Probe")),
    { zeilen: T("Jetzt bestellen und sparen Sie mit unserem Gutschein – nur für kurze Zeit Rabatt"), dunkel: 0.05 }, { zeilen: null, trennblatt: true, dunkel: 0.1 }];
  const r = k.wegVorschlagen(seiten);
  assert.equal(r.weg.get(1), "doppelt eingezogen", JSON.stringify([...r.weg]));
  assert.equal(r.weg.get(2), "leer"); assert.equal(r.weg.get(3), "fast leer", `dunkel ${seiten[3].dunkel}`); assert.equal(r.weg.get(6), "Trennblatt");
  assert.ok(!r.weg.has(0) && !r.weg.has(4), "Brief und anderer Brief bleiben");
  assert.ok(!r.weg.has(5) && r.beilage.includes(5), "Werbung nur als Hinweis, nie von selbst weg");
  // Gegenproben: gleiches Bild, aber anderer Text ist kein Doppel; zwei verschiedene Seiten haben großen Abstand
  const g2 = k.wegVorschlagen([merk(brief, T("Seite A")), merk(nochmal, T("Seite B"))]); assert.ok(!g2.weg.size, "anderer Text = kein Doppel");
  assert.ok(k.abdruckAbstand(seiten[0].abdruck, seiten[1].abdruck) <= 6, `Abstand ${k.abdruckAbstand(seiten[0].abdruck, seiten[1].abdruck)}`);
  gruen(`Seiten weglassen: doppelt eingezogen (Abstand ${k.abdruckAbstand(seiten[0].abdruck, seiten[1].abdruck)}), leer, fast leer (${(seiten[3].dunkel * 100).toFixed(2)} % dunkel), Trennblatt vorgeschlagen; Werbung nur Hinweis; Gegenprobe anderer Text bleibt`);
}
{
  // Drehen (PDF-Leser) geht mit in die Ablage: stapelZerlegen dreht die Seite im Teil, das Original bleibt.
  const kern = await import("../stapel-werkzeug/kern/index.ts");
  const c = { self: {}, window: {} }; vm.createContext(c); vm.runInContext(readFileSync(new URL("../public/wfpdf/pdf-lib.min.js", import.meta.url), "utf8") + ";this.__L = typeof PDFLib !== 'undefined' ? PDFLib : (self.PDFLib || window.PDFLib); this.__liste = (a) => Array.from(a);", c);
  const liste = (a) => c.__liste(a); const L0 = c.__L; const L = { ...L0, PDFDocument: { create: () => L0.PDFDocument.create(), load: (b, o) => L0.PDFDocument.load(b, o) }, degrees: L0.degrees };
  const d = await L.PDFDocument.create(); for (let i = 0; i < 3; i++) d.addPage(liste([595, 842])); const orig = await d.save();
  const [a, b] = await kern.stapelZerlegen(orig, liste([liste([0, 1]), liste([2])]), L, { 1: 90, 2: 270 });
  const A = await L.PDFDocument.load(a), Bd = await L.PDFDocument.load(b);
  const winkel = (dok) => Array.from(dok.getPages(), (p) => Number(p.getRotation().angle));
  assert.deepEqual(winkel(A), [0, 90]); assert.deepEqual(winkel(Bd), [270]);
  assert.deepEqual(winkel(await L.PDFDocument.load(orig)), [0, 0, 0], "Original unverändert");
  const ohne = await kern.stapelZerlegen(orig, liste([liste([0, 1])]), L); assert.deepEqual(winkel(await L.PDFDocument.load(ohne[0])), [0, 0], "Gegenprobe ohne Drehung");
  gruen("Drehen geht mit in die Ablage (90°/270° im Teil), Original unverändert; Gegenprobe ohne Drehung bleibt 0°");
}
{
  // 2.28.122 Punkt 4: große Datei 72 Seiten → 41 Teile, je Teil sofort weitergegeben (jeTeil) – nichts gesammelt; jeder Teil ein gültiges PDF
  const kern = await import("../stapel-werkzeug/kern/index.ts");
  const c = { self: {}, window: {}, setTimeout, clearTimeout, setImmediate, queueMicrotask }; vm.createContext(c); vm.runInContext(readFileSync(new URL("../public/wfpdf/pdf-lib.min.js", import.meta.url), "utf8") + ";this.__L = typeof PDFLib !== 'undefined' ? PDFLib : (self.PDFLib || window.PDFLib); this.__liste = (a) => Array.from(a);", c);
  const liste = (a) => c.__liste(a); const L0 = c.__L; const L = { ...L0, PDFDocument: { create: () => L0.PDFDocument.create(), load: (b, o) => L0.PDFDocument.load(b, o) }, degrees: L0.degrees };
  const d = await L.PDFDocument.create(); for (let i = 0; i < 72; i++) d.addPage(liste([595, 842])); const orig = await d.save();
  const teile = Array.from({ length: 41 }, (_, i) => i < 31 ? liste([i * 2, i * 2 + 1].filter((x) => x < 72)) : liste([62 + i - 31])).filter((t) => t.length);
  const seen = []; const zurueck = await kern.stapelZerlegen(orig, liste(teile), L, {}, "", async (bytes, i) => { const p = await L.PDFDocument.load(bytes); seen.push(`${i}:${p.getPageCount()}`); });
  assert.equal(zurueck.length, 0, "nichts gesammelt"); assert.equal(seen.length, teile.length); assert.equal(seen[0], "0:2"); assert.equal(seen.at(-1), `${teile.length - 1}:1`);
  const alt = await kern.stapelZerlegen(orig, liste(teile), L); assert.equal(alt.length, teile.length, "Gegenprobe ohne jeTeil: alle auf einmal zurück");
  gruen(`Große Datei 72 Seiten → ${teile.length} Teile einzeln weitergegeben (je ein gültiges PDF, nichts gesammelt) – Gegenprobe: ohne jeTeil alle ${alt.length} auf einmal`);
}
{
  // 2.28.115 Block G: weniger unsichere Wörter + verwechselte Zeichen (Klaus 10.12.: „O und 0, 1 und T, B und 3 bei schlechten Scans“).
  const u = await import("../stapel-werkzeug/kern/unsicher.ts");
  const G = 63;
  assert.ok(!u.unsicherMarkieren("Rechnung", 20, G) && !u.unsicherMarkieren("geehrte", 30, G), "bekannte Wörter ab 4 Buchstaben nicht markiert");
  assert.ok(!u.unsicherMarkieren("bis", 45, G) && u.unsicherMarkieren("bis", 30, G), "kurzes bekanntes Wort: erst ab mittlerer Sicherheit");
  assert.ok(u.unsicherMarkieren("Stadtwarke", 55, G) && u.unsicherMarkieren("Kolgendes", 16, G), "unbekannte Wörter unter der Grenze bleiben markiert");
  assert.ok(u.unsicherMarkieren("30.12.2028", 76, G) && u.unsicherMarkieren("412,50", 70, G) && !u.unsicherMarkieren("30.12.2026", 92, G), "Ziffern: erst ab 80 % sicher");
  assert.ok(!u.unsicherMarkieren("Werkstattweg", 70, G), "über der Grenze: nicht markiert");
  u.woerterbuchLeeren();
  assert.ok(u.unsicherMarkieren("Musterhausen", 50, G), "Gegenprobe: unbekannt, ohne Wörterbuch markiert");
  assert.ok(!u.unsicherMarkieren("Musterhausen", 50, G, u.seitenWoerter([{ text: "Musterhausen", confidence: 93 }])), "Seiten-Wörterbuch: sicher erkannt an anderer Stelle");
  // 2.28.120: das Wörterbuch des Lesens gilt auch für die folgenden Seiten (ohne Seiten-Wörterbuch dieser Seite)
  assert.ok(!u.unsicherMarkieren("Musterhausen", 50, G), "Wörterbuch des Lesens: auf der nächsten Seite bekannt");
  u.woerterbuchLeeren();
  const z = (w) => u.zeichenBerichtigen(w);
  assert.deepEqual([z("1O.12.2O26").wort, z("T5,OO").wort, z("O1234").wort, z("12:3O").wort, z("V0rgang").wort], ["10.12.2026", "15,00", "01234", "12:30", "Vorgang"]);
  assert.ok(z("2B.03.2026").zweifel && z("2B.03.2026").wort === "2B.03.2026", "B ↔ 3/8 nie geraten, nur Zweifel");
  for (const w of ["Rechnung", "OTTO", "TO", "HR-778899", "A123456789", "KD-2024-118833", "DE0O12", "XY", "B0X", "1.234,56"]) assert.ok(!z(w).geaendert && !z(w).zweifel, `Gegenprobe unverändert: ${w}`);
  // Nachtrag Klaus: „W wird oft als zwei V gelesen“ – nur zu W, wenn ein bekanntes Wort entsteht; sonst markieren; echte Abkürzungen bleiben
  assert.deepEqual([z("VVir").wort, z("VVasser,").wort, z("Zahlungsvveise").wort], ["Wir", "Wasser,", "Zahlungsvveise"]);
  assert.ok(z("VVir").geaendert && !z("Zahlungsvveise").geaendert && z("Zahlungsvveise").zweifel, "unbekannt → nur markiert");
  assert.equal(u.zeichenBerichtigen("VVolkenkasse", new Set(["wolkenkasse"])).wort, "Wolkenkasse", "Seiten-Wörterbuch: bekannt → W");
  for (const w of ["VVaG", "VVG", "Vorgang", "VV-AB 123", "Evva"]) { const r = z(w); assert.ok(!r.geaendert && (!r.zweifel || w === "Evva"), `Gegenprobe VV: ${w} ${JSON.stringify(r)}`); }
  gruen("Unsichere Wörter: bekannte Wörter nicht, Ziffern erst ab 80 %, Seiten-Wörterbuch; O/0 und T/1 im Zusammenhang berichtigt, B/3 nur markiert, „VV“ → „W“ nur zu bekanntem Wort, Kennzeichen/IBAN/Zeichen/VVaG unangetastet");
}
{
  // 2.28.115 Block D: angefangene Stapel – Zeile für die Karte, Aufräumen nur zum Anzeigen (beim Start ist der Eingang evtl. leer), Ablauf nach 60 Tagen.
  const st = await import("../stapel-werkzeug/kern/stand.ts");
  const jetzt = new Date("2026-12-10T12:00:00Z");
  // Fassung 2 (eigenes Paket): Teile in `briefe`, Karten unter `einordnen`. Der Test baut die Stände in Fassung 1 (wie 2.28.115 sie
  // gemerkt hat) und hebt sie über die Weiche `standLesen` – so prüft jeder Schritt zugleich, dass ein alter Stand ohne Verlust öffnet.
  const basis1 = { id: "s1", angelegt: jetzt.toISOString(), geaendert: jetzt.toISOString(), quellen: [{ key: "a", name: "Post Montag.pdf" }, { key: "b", name: "Post Dienstag.pdf" }], k: 1, plaene: [], ids: [], karten: {}, sicherIds: [], herkunft: {} };
  const basis = st.standLesen(basis1);
  assert.deepEqual(st.standZeile({ ...basis, schritt: 1 }), { titel: "Post Montag +1", stand: "2 Trennen · Stapel 2 von 2" });
  const k = (stimmt) => ({ titel: "t", bereich: "b", datum: null, absender: "", stimmt, geladen: true, termine: {} });
  const ein1 = { ...basis1, schritt: 2, ids: ["x", "y", "z"], karten: { x: k(true), y: k(false), z: k(true) }, sicherIds: ["x", "z"], ablage: "kopien", herkunft: { x: { zeilen: [], scan: 1, seiten: [0] }, y: { zeilen: [], scan: 1, seiten: [1] }, z: { zeilen: [], scan: 1, seiten: [2] } } };
  const ein = st.standLesen(ein1);
  assert.equal(st.standZeile(ein).stand, "3 Einordnen · 3 Briefe, 2 bestätigt");
  const teil = st.standAufraeumen(ein, new Set(["x", "y"]));
  assert.ok(teil && teil.briefe.join() === "x,y" && !("z" in teil.einordnen.karten) && !("z" in teil.herkunft) && teil.einordnen.sicher.join() === "x", "abgelegter Brief z fällt heraus");
  assert.equal(st.standAufraeumen(ein, new Set()), null, "Eingang (noch) leer → nicht zeigen");
  assert.ok(st.standAufraeumen({ ...basis, schritt: 1 }, new Set()) !== null, "Trennen hängt nicht am Eingang");
  assert.ok(!st.standAbgelaufen({ geaendert: "2026-10-15T12:00:00Z" }, jetzt) && st.standAbgelaufen({ geaendert: "2026-10-01T12:00:00Z" }, jetzt), "60 Tage");
  assert.deepEqual(st.standeOrdnen([{ ...ein, id: "alt", geaendert: "2026-12-01T00:00:00Z" }, { ...ein, id: "neu", geaendert: "2026-12-09T00:00:00Z" }]).map((x) => x.id), ["neu", "alt"]);
  // Fassungs-Weiche: alter Stand (2.28.115) → nichts verloren; neuer Stand bleibt; fremde Fassung wird nicht angefasst.
  assert.equal(ein.fassung, st.STAND_FASSUNG);
  assert.deepEqual(ein.briefe, ein1.ids); assert.deepEqual(ein.einordnen.karten, ein1.karten); assert.deepEqual(ein.einordnen.sicher, ein1.sicherIds);
  assert.equal(ein.einordnen.ablage, "kopien"); assert.deepEqual(ein.herkunft, ein1.herkunft); assert.deepEqual(ein.quellen, ein1.quellen);
  assert.ok(!("ids" in ein) && !("karten" in ein) && !("sicherIds" in ein), "alte Felder aufgeräumt");
  assert.deepEqual(st.standLesen(ein), ein, "Fassung 2 bleibt, wie sie ist");
  // 2.28.122 (Fund CI 16.12.): die Karte zeigt den gemerkten Stand sofort aus dem Ereignis, nicht erst nach dem Nachladen
  const sa = await import("../app/stapel-stand.ts");
  const vorher = [{ ...basis, schritt: 1, id: "s1" }];
  const nachher = sa.standeFortschreiben(vorher, { stand: { ...ein, id: "s1", geaendert: "2026-12-16T10:00:00Z" } }, new Set(["x", "y", "z"]));
  assert.equal(nachher.length, 1); assert.equal(st.standZeile(nachher[0]).stand, "3 Einordnen · 3 Briefe, 2 bestätigt");
  assert.deepEqual(sa.standeFortschreiben(nachher, { weg: "s1" }, new Set()), []);
  assert.equal(sa.standeFortschreiben(vorher, undefined, new Set()), vorher, "ohne Angabe bleibt die Liste");
  gruen("Karte „Angefangene Stapel“: gemerkter Stand sofort aus dem Ereignis (Trennen → Einordnen, 2 bestätigt), Verwerfen sofort weg");
  assert.equal(st.standLesen({ ...ein, fassung: st.STAND_FASSUNG + 1 }), null, "neuere Fassung: nicht anfassen");
  { const f2 = { ...ein }; delete f2.zusammen; const v2 = { ...f2, fassung: 2 }; const v3 = st.standLesen(v2);
    assert.ok(v3.fassung === 3 && v3.zusammen.eintraege.length === 0 && v3.briefe.join() === ein.briefe.join(), "Fassung 2 → 3: Container leer, sonst gleich"); }
  assert.deepEqual(ein.zusammen, { eintraege: [], entnommen: {} }, "alter Stand: leerer Container");
  assert.equal(st.standLesen(null), null); assert.equal(st.standLesen({ id: 1 }), null);
  // Gegenprobe: ohne Weiche (alter Stand direkt als neue Form gelesen) sind Briefe und Karten weg.
  let ohneWeiche; try { ohneWeiche = st.standZeile(ein1).stand; } catch (e) { ohneWeiche = `Fehler: ${e.message}`; }
  assert.notEqual(ohneWeiche, "3 Einordnen · 3 Briefe, 2 bestätigt", "Gegenprobe: ohne Weiche geht der Stand verloren");
  assert.equal(ein1.briefe, undefined); assert.equal(ein1.einordnen, undefined);
  gruen("Angefangene Stapel: Zeile „2 Trennen · Stapel 2 von 2“ / „3 Einordnen · 3 Briefe, 2 bestätigt“, Abgelegtes fällt heraus, leerer Eingang löscht nichts, Ablauf 60 Tage; Fassungs-Weiche: Stand aus 2.28.115 öffnet ohne Verlust (Gegenprobe ohne Weiche: verloren)");
}
{
  // 2.28.115 C/C2: nichtssagender Titel, Titel aus der KI-Einordnung, neuer Name einer schon geschriebenen Kopie.
  const kern = await import("../stapel-werkzeug/kern/index.ts");
  for (const t of ["", "20261209 1449", "20261209_1449 Brief 1 von 3", "Post KI – Brief 2 von 5", "Scan 12", "IMG_0042"]) assert.ok(kern.titelSchlecht(t), `schlecht: „${t}“`);
  assert.ok(kern.titelSchlecht("Rechnung_Mai", "Rechnung_Mai.pdf"), "Titel = Dateiname");
  for (const t of ["Jahresabrechnung Strom 2026", "Brief von Autohaus Erfunden GmbH, 18.04.2026", "Steuerbescheid 2025"]) assert.ok(!kern.titelSchlecht(t, "x.pdf"), `Gegenprobe gut: „${t}“`);
  const kt = kern.kiTitel({ absender: "Stadtwerke Musterhausen", art: "Abrechnung", datum: "2026-01-03" });
  assert.equal(kt, "Stadtwerke Musterhausen – Abrechnung – 03.01.2026");
  assert.equal(kern.kiTitel({ absender: "", art: null, datum: null }), "", "nichts erkannt → leer (alter Titel bleibt)");
  assert.equal(kern.kopieNeuerName("2026-01-03_Stadtwerke-Musterhausen_Post-KI-Brief-1-von-3.pdf", { titel: kt, absender: "Stadtwerke Musterhausen", datum: "2026-01-03" }), "2026-01-03_Stadtwerke-Musterhausen_Abrechnung.pdf");
  assert.equal(kern.kopieNeuerName("2026-12-09_20261209-1449_14-49.pdf", { titel: kt, absender: "Stadtwerke Musterhausen", datum: null }), "2026-12-09_Stadtwerke-Musterhausen_Abrechnung_14-49.pdf", "Scan-Datum vorn und Uhrzeit hinten bleiben");
  gruen("Mit KI einordnen/benennen: nichtssagende Titel erkannt (Gegenprobe: gute bleiben), Titel „Absender – Art – Datum“, Kopie-Name ohne Reste");
}
{
  // Lesbare Kopie (Klaus 09.12.): Name JJJJ-MM-TT_Absender_Titel.pdf, sichere Zeichen, ≤ 100, Doppel _2/_3, Metadaten und Textschicht.
  const kern = await import("../stapel-werkzeug/kern/index.ts");
  assert.equal(kern.lesbarName({ datum: "2026-11-12", absender: "DRK", titel: "Gutachten" }), "2026-11-12_DRK_Gutachten.pdf");
  assert.equal(kern.lesbarName({ datum: null, absender: "Stadtwerke Musterhausen GmbH", titel: "Jahresabrechnung 2026", scan: new Date(2026, 11, 9, 8, 5) }), "2026-12-09_Stadtwerke-Musterhausen_Jahresabrechnung-2026.pdf", "ohne Briefdatum: Scan-Datum, ohne GmbH");
  assert.equal(kern.lesbarName({ datum: "2026-03-13", absender: "Finanzamt Probestadt", titel: "Brief von Finanzamt Probestadt", scan: new Date(2026, 11, 9, 8, 5), uhrzeit: true }), "2026-03-13_Finanzamt-Probestadt_Brief_08-05.pdf", "Absender nicht doppelt, Uhrzeit angehängt");
  const boes = kern.lesbarName({ datum: "2026-01-02", absender: 'A/B:C*D?"E<F>G|H', titel: "Ärger\\mit/Zeichen: ja?" });
  assert.ok(!/[/\\:*?"<>|]/.test(boes) && /Ärger/.test(boes), boes);
  const lang = kern.lesbarName({ datum: "2026-01-02", absender: "Sehr langer Absendername", titel: "x".repeat(300) });
  assert.ok(lang.length <= 100 && lang.endsWith(".pdf"), `${lang.length}`);
  assert.equal(kern.nameSaeubern("  Mein: Brief? "), "Mein Brief.pdf");
  assert.equal(kern.eindeutigerName("a.pdf", ["A.pdf", "a_2.pdf"]), "a_3.pdf"); assert.equal(kern.eindeutigerName("b.pdf", ["a.pdf"]), "b.pdf", "Gegenprobe: frei bleibt frei");
  const c = { self: {}, window: {} }; vm.createContext(c); vm.runInContext(readFileSync(new URL("../public/wfpdf/pdf-lib.min.js", import.meta.url), "utf8") + ";this.__L = typeof PDFLib !== 'undefined' ? PDFLib : (self.PDFLib || window.PDFLib); this.__liste = (a) => Array.from(a); this.__datum = (t) => new Date(t);", c);
  const L0 = c.__L, liste = (a) => c.__liste(a);
  // im Test liegt pdf-lib in einem eigenen Bereich (vm): Listen und Daten dorthin übergeben (im Browser ist das nicht nötig)
  const L = { PDFDocument: { load: async (b, o) => { const dk = await L0.PDFDocument.load(b, o); const k = dk.setKeywords.bind(dk), cd = dk.setCreationDate.bind(dk); dk.setKeywords = (x) => k(liste(x)); dk.setCreationDate = (x) => cd(c.__datum(+x)); return dk; } }, StandardFonts: L0.StandardFonts };
  const d = await L0.PDFDocument.create(); d.addPage(liste([595, 842])); d.addPage(liste([595, 842])); const orig = await d.save();
  const kopie = await kern.lesbareKopie(orig, { titel: "Gutachten", absender: "DRK Kreisverband", bereich: "Gesundheit", art: "Gutachten", datum: "2026-11-12", stichwoerter: ["AZ 12-345", "Termin 30.12.2026"] },
    [liste([{ text: "Sehr geehrte Frau Muster, Zitronenfalter-Gutachten", y: 30, x: 12, w: 70, h: 2 }]), null], L, "Probeprogramm");
  const K = await L0.PDFDocument.load(kopie, { updateMetadata: false });
  assert.equal(K.getTitle(), "Gutachten"); assert.equal(K.getAuthor(), "DRK Kreisverband"); assert.equal(K.getSubject(), "Gesundheit · Gutachten");
  assert.ok(/AZ 12-345/.test(K.getKeywords()), K.getKeywords()); assert.equal(K.getCreationDate().toISOString().slice(0, 10), "2026-11-12");
  // Name des Programms kommt aus dem Anschluss (stapel-werkzeug ohne App-Namen); wiedererkannt wird nur die eigene Kopie
  assert.equal(K.getProducer(), "Probeprogramm"); assert.equal(K.getCreator(), "Probeprogramm · lesbare Kopie");
  assert.ok(kern.lesbareAngabenLesen(K, "Probeprogramm")?.titel === "Gutachten", "eigene Kopie erkannt");
  assert.equal(kern.lesbareAngabenLesen(K, "Anderes Programm"), null, "Gegenprobe: Kopie eines anderen Programms nicht übernommen");
  const { inflateSync } = await import("node:zlib");
  /** Inhalt aller (entpackten) Ströme einer PDF als Text */
  const stroeme = (b) => { const t = Buffer.from(b); const out = []; let i = 0; while ((i = t.indexOf("stream", i)) >= 0) { let a = i + 6; if (t[a] === 13) a++; if (t[a] === 10) a++; const e = t.indexOf("endstream", a); if (e < 0) break; const roh = t.subarray(a, e); try { out.push(inflateSync(roh).toString("latin1")); } catch { out.push(roh.toString("latin1")); } i = e + 9; } return out.join("\n"); };
  const hex = Buffer.from("Zitronenfalter", "latin1").toString("hex").toUpperCase();
  const inhalt = stroeme(kopie).toUpperCase();
  assert.ok(inhalt.includes(hex) || inhalt.includes("ZITRONENFALTER"), "Textschicht eingebettet");
  const ohne = stroeme(await kern.lesbareKopie(orig, { titel: "x" }, [null, null], L, "Probeprogramm")).toUpperCase();
  assert.ok(!ohne.includes(hex) && !ohne.includes("ZITRONENFALTER"), "Gegenprobe: ohne erkannte Zeilen keine Textschicht");
  gruen("Lesbare Kopie: Name 2026-11-12_DRK_Gutachten.pdf, Scan-Datum ohne Briefdatum, Uhrzeit, verbotene Zeichen weg, ≤ 100 Zeichen, Doppel _3; Titel/Verfasser/Betreff/Stichwörter/Erstelldatum und Textschicht gesetzt (Gegenprobe ohne Zeilen)");
}
{
  // Zusammenführen-Container (Kern stapel-werkzeug/kern/zusammen.ts): dazulegen ohne Doppelte, umsortieren, entfernen, ganz/entnommen,
  // ein PDF genau in dieser Reihenfolge; Gegenprobe: ohne Umsortieren bleibt die alte Reihenfolge.
  const kern = await import("../stapel-werkzeug/kern/index.ts");
  let l = kern.zfDazu([], [{ qKey: "A", seite: 1, name: "A" }, { qKey: "A", seite: 0, name: "A" }]);
  l = kern.zfDazu(l, [{ qKey: "B", seite: 0, name: "B" }, { qKey: "B", seite: 1, name: "B" }, { qKey: "A", seite: 1, name: "A" }]);
  const reihe = (x) => x.map((e) => `${e.qKey}${e.seite + 1}`).join(",");
  assert.equal(reihe(l), "A2,A1,B1,B2", "keine doppelte Seite");
  const ohneUmsortieren = reihe(kern.zfEntfernen(l, l[1].id));
  l = kern.zfVerschieben(l, l[3].id, l[0].id); assert.equal(reihe(l), "B2,A2,A1,B1");
  l = kern.zfEntfernen(l, l[2].id); assert.equal(reihe(l), "B2,A2,B1");
  assert.notEqual(reihe(l), ohneUmsortieren, "Gegenprobe: ohne Umsortieren alte Reihenfolge");
  assert.equal(reihe(kern.zfVerschieben(l, l[0].id, null)), "A2,B1,B2", "ans Ende");
  assert.deepEqual(kern.zfQuellen(l, { A: 2, B: 2 }), { ganz: ["B"], entnommen: { A: [1] } });
  const c = { self: {}, window: {} }; vm.createContext(c); vm.runInContext(readFileSync(new URL("../public/wfpdf/pdf-lib.min.js", import.meta.url), "utf8") + ";this.__L = typeof PDFLib !== 'undefined' ? PDFLib : (self.PDFLib || window.PDFLib); this.__liste = (a) => Array.from(a);", c);
  const L = c.__L, liste = (a) => c.__liste(a);
  const bau = async (breiten) => { const d = await L.PDFDocument.create(); for (const b of breiten) d.addPage(liste([b, 842])); return d.save(); };
  const A = await bau([501, 502]), B = await bau([601, 602]);
  // pdf-lib liegt im Test in einem eigenen Bereich (vm): Seitenlisten dorthin übergeben (im Browser nicht nötig)
  const L2 = { degrees: L.degrees, PDFDocument: { load: L.PDFDocument.load.bind(L.PDFDocument), create: async () => { const d = await L.PDFDocument.create(); const cp = d.copyPages.bind(d); d.copyPages = (q, i) => cp(q, liste(i)); return d; } } };
  const pdf = await kern.seitenZusammenfuegen({ A, B }, l, L2, "Probeprogramm");
  const D = await L.PDFDocument.load(pdf, { updateMetadata: false });
  assert.equal(D.getPages().map((p) => Math.round(p.getSize().width)).join(","), "602,502,601", "Seiten genau in Container-Reihenfolge");
  assert.equal(D.getProducer(), "Probeprogramm");
  gruen("Zusammenführen: keine doppelte Seite, umsortieren, entfernen, ganz/entnommen; PDF genau in Container-Reihenfolge (Gegenprobe ohne Umsortieren: andere Reihenfolge); Stand Fassung 2 → 3");
}
{
  // Paket 119 Punkt 10 (HS2 14.12.2026): Rückseiten nur mit AGB/Datenschutz/Rechtstexten → an den Brief davor hängen oder weglassen.
  const Z = (...t) => t.map((text, i) => ({ text, y: 8 + i * 6 }));
  const brief = { zeilen: Z("Erfundene Stadtwerke Musterhausen", "Frau Erika Probe", "Musterweg 3", "12345 Musterstadt", "Ihre Jahresabrechnung 2026", "Sehr geehrte Frau Probe,", "anbei Ihre Abrechnung.", "Mit freundlichen Grüßen") };
  const agb = { zeilen: Z("Allgemeine Geschäftsbedingungen", "1. Geltungsbereich – diese AGB gelten für alle Verträge.", "2. Zahlungsbedingungen: 14 Tage netto.", "3. Eigentumsvorbehalt bis zur vollständigen Zahlung.", "4. Gerichtsstand ist Musterstadt.") };
  const daten = { zeilen: Z("Hinweise zum Datenschutz", "Verantwortliche Stelle im Sinne der DSGVO ist …", "Wir verarbeiten personenbezogene Daten nach Art. 6 DSGVO.", "Sie haben ein Auskunftsrecht und ein Widerspruchsrecht.", "Beschwerde bei der Aufsichtsbehörde.") };
  const neu = { zeilen: Z("Erfundene Versicherung AG", "Herrn Max Probe", "Musterweg 3", "12345 Musterstadt", "Ihr Vertrag Nr. 4711", "Sehr geehrter Herr Probe,", "Ihre Police liegt bei.") };
  // Gegenproben: ein Brief, der Datenschutz nur erwähnt, und ein Briefanfang mit vielen Rechtswörtern bleiben Briefe
  const erwaehnt = { zeilen: Z("Erfundenes Amt", "Sehr geehrte Frau Probe,", "Hinweise zum Datenschutz finden Sie online.", "Mit freundlichen Grüßen") };
  const anfang = { zeilen: Z("Erfundener Händler", "Frau Erika Probe", "12345 Musterstadt", "Betreff: Ihre Bestellung", "Sehr geehrte Frau Probe,", "es gelten unsere AGB, die Datenschutzhinweise nach DSGVO und das Widerrufsrecht.") };
  assert.equal(k.kleingedrucktArt(agb), "AGB"); assert.equal(k.kleingedrucktArt(daten), "Datenschutz");
  assert.equal(k.kleingedrucktArt(brief), null); assert.equal(k.kleingedrucktArt(erwaehnt), null, "nur erwähnt"); assert.equal(k.kleingedrucktArt(anfang), null, "Briefanfang bleibt Brief");
  const seiten = [brief, agb, neu, daten];
  const f = k.kleingedrucktFinden(seiten);
  assert.deepEqual(f, [{ seite: 1, art: "AGB" }, { seite: 3, art: "Datenschutz" }]);
  assert.deepEqual(k.kleingedrucktFinden(seiten, [1]).map((x) => x.seite), [3], "schon weggelassene zählt nicht");
  // ein vorgeschlagener Schnitt vor der AGB-Seite (z. B. anderer Briefkopf) – anhängen nimmt ihn weg, ein sicherer (Trennblatt) bleibt
  const schnitte = new Map([[1, "vorschlag"], [2, "vorschlag"], [3, "sicher"]]);
  const gegen = k.teileAusSchnitten(4, schnitte.keys());
  let st = { schnitte, weg: new Map() };
  for (const x of f) st = k.kleingedrucktAnwenden(st.schnitte, st.weg, x.seite, "anhaengen");
  const teile = k.teileAusSchnitten(4, st.schnitte.keys(), st.weg.keys());
  assert.deepEqual(teile, [[0, 1], [2], [3]], JSON.stringify(teile)); assert.deepEqual(gegen, [[0], [1], [2], [3]], "Gegenprobe ohne Anwenden: AGB-Seite wäre ein eigener Brief");
  const w = k.kleingedrucktAnwenden(st.schnitte, st.weg, 1, "weglassen");
  assert.equal(w.weg.get(1), "Kleingedrucktes"); assert.deepEqual(k.teileAusSchnitten(4, w.schnitte.keys(), w.weg.keys()), [[0], [2], [3]]);
  const z = k.kleingedrucktAnwenden(w.schnitte, w.weg, 1, "anhaengen"); assert.ok(!z.weg.has(1), "anhängen holt die Seite zurück");
  assert.ok(schnitte.has(1), "nichts wird verändert (neue Maps)");
  gruen("Kleingedrucktes: AGB-/Datenschutz-Rückseite erkannt (Brief, „nur erwähnt“ und Briefanfang nicht), anhängen nimmt den Vorschlags-Schnitt (Trennblatt bleibt), weglassen/zurück; Gegenprobe ohne: eigener Brief");
}
{ const kernI = await import("../stapel-werkzeug/kern/index.ts"); // 2.28.121 (DO über HS3): Live-Liste – fertig gelesen sind alle Briefe bis auf den letzten (der kann noch wachsen)
  assert.deepEqual(kernI.fertigeBriefe({ teile: [[0], [1, 2], [3]] }), [[0], [1, 2]]);
  assert.deepEqual(kernI.fertigeBriefe({ teile: [[0, 1]] }), [], "ein Brief: noch keiner fertig");
  assert.deepEqual(kernI.fertigeBriefe(null), []); assert.deepEqual(kernI.fertigeBriefe({}), []);
  gruen("Live-Liste: fertigeBriefe = alle bis auf den letzten; Gegenprobe ein Brief / kein Stand → keiner");
}
// ---------- 2.28.122 Punkt 3: wiederkehrende Kopfzeile (erfundene Seiten, Zeilenhöhe h wie aus der Texterkennung) ----------
{
  const ki = await import("../stapel-werkzeug/kern/index.ts");
  const zeile = (text, y, h = 1.4) => ({ text, y, h, x: 8, w: 60 });
  const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  // Gehaltsabrechnungen 2026: Arbeitgeber oben, große Überschrift mit Monat, Anschrift (PLZ) und Datum – ohne Anrede/Gruß;
  // der März hat zwei Seiten (Seite 2 wiederholt die Überschrift mit demselben Monat)
  const lohn = (m, zweite = false) => ({ zeilen: [zeile("Musterwerk Beispielstadt GmbH · Personalabteilung", 3), zeile(`Entgeltabrechnung für ${m} 2026`, 11, 2.8),
    zeile("Frau Erika Probe", 18), zeile("Lindenweg 7", 20), zeile("12345 Beispielstadt", 22), zeile(`Abrechnungsdatum 28.${String(MONATE.indexOf(m) + 1).padStart(2, "0")}.2026`, 26),
    ...(zweite ? [zeile("Seite 2 von 2", 95), zeile("Lohnsteuerbescheinigung Hinweise", 40)] : [zeile("Brutto 3.210,00 EUR", 40), zeile("Netto 2.180,55 EUR", 44)])] });
  const jahr = MONATE.flatMap((m) => m === "März" ? [lohn(m), lohn(m, true)] : [lohn(m)]);
  const teileVon = (seiten) => { const v = k.schnitteVorschlagen(seiten); return k.teileAusSchnitten(seiten.length, v.schnitte.keys(), v.weg); };
  const t = teileVon(jahr);
  assert.equal(jahr.length, 13); assert.equal(t.length, 12, JSON.stringify(t)); assert.deepEqual(t[2], [2, 3], "März mit beiden Seiten");
  globalThis.__kopfzeileAus = true; const alt = teileVon(jahr); delete globalThis.__kopfzeileAus;
  assert.notEqual(alt.length, 12, `Gegenprobe alter Stand: ${alt.length} Teile`);
  gruen(`Jahresmappe Gehaltsabrechnungen 13 Seiten → 12 Briefe (März 2 Seiten), Monatswechsel bestätigt – Gegenprobe alter Stand: ${alt.length} ${alt.length === 1 ? "Brief" : "Briefe"}`);

  // Pensionskasse: „Jährliche Mitteilung <Jahr>“, Seite 2 mit Tabelle (Datum, Versicherungsnummer, Anschrift der Kasse) – darf kein neuer Brief sein
  const mitteilung = (j) => [
    { zeilen: [zeile("Pensionskasse Musterland VVaG", 3), zeile(`Jährliche Mitteilung ${j}`, 10, 3), zeile("Herrn Max Probe", 18), zeile("Ahornweg 3", 20), zeile("54321 Probehausen", 22), zeile(`Stand 31.12.${j}`, 27), zeile("Sehr geehrter Herr Probe,", 34), zeile("Ihre Anwartschaft beträgt …", 40)] },
    { zeilen: [zeile("Pensionskasse Musterland VVaG", 3), zeile(`Stichtag 31.12.${j}`, 12), zeile("Versicherungsnummer: PK-778899", 16), zeile("Pensionskasse, Postfach 10, 54300 Kassenstadt", 22), zeile("Beitrag Arbeitgeber 1.200,00", 40), zeile("Mit freundlichen Grüßen", 80)] }];
  const kasse = [2022, 2023, 2024].flatMap(mitteilung);
  const tk = teileVon(kasse);
  assert.equal(tk.length, 3, JSON.stringify(tk));
  globalThis.__kopfzeileAus = true; const altK = teileVon(kasse); delete globalThis.__kopfzeileAus;
  assert.ok(altK.length > 3, `Gegenprobe: ${altK.length}`);
  // Gegenprobe: nach der letzten Mitteilung folgt eine Rechnung ohne Anrede – bleibt ein eigener Brief
  const rechnung = { zeilen: [zeile("Malerbetrieb Pinsel", 3), zeile("Rechnung Nr. 2025-117", 11, 2.6), zeile("Herrn Max Probe", 18), zeile("54321 Probehausen", 22), zeile("Datum 12.01.2025", 26), zeile("Betrag 480,00 EUR", 40)] };
  assert.equal(teileVon([...kasse, rechnung]).length, 4, "Rechnung nach der letzten Mitteilung bleibt eigener Brief");
  gruen(`Pensionskasse 3 × „Jährliche Mitteilung“ (je 2 Seiten) → 3 Briefe – Gegenprobe alter Stand: ${altK.length} Briefe (Seite 2 als neuer Brief)`);

  // 2.28.124 (Klaus: „alle Gehaltseingänge einer Firma gescannt – die müssen getrennt werden“): 5 Versicherungsnachweise desselben
  // Arbeitgebers (Formular, gleiche Kopfzeile, je Blatt „Ausgestellt am“ mit Datum in Kästchen, eigener Beschäftigungszeitraum) – wie aus
  // der Texterkennung eines Bild-PDFs (Zeilen ohne Textschicht). Erfundene Firma und Person.
  const nachweis = (j, tag) => ({ zeilen: [zeile("Muster Post AG · Besoldungszentrum", 3), zeile("Versicherungsnachweis", 10, 2.8), zeile("Ausgestellt am", 14), zeile(`${tag} | 02 | ${String(j + 1).slice(2)}`, 16),
    zeile("Herrn Tore Sandmoor", 20), zeile("Lerchenstieg 14", 22), zeile("24937 Flensburg", 24), zeile(`Beschäftigungszeitraum 01.01.${j} – 31.12.${j}`, 32), zeile("Entgelt 41.250 DM", 36)] });
  const nachweise = [1995, 1996, 1997, 1998, 1999].map((j, i) => nachweis(j, String(20 + i)));
  const tn = teileVon(nachweise);
  console.log(`   Versicherungsnachweise (5 Formularblätter): ${tn.length} Teile`);
  assert.equal(tn.length, 5, `Formular-Nachweise: ${JSON.stringify(tn)}`);
  gruen(`5 Versicherungsnachweise desselben Arbeitgebers (Formular, Datum in Kästchen) → 5 Briefe`);
  // Gegenproben: Einzelbrief mit Überschrift bleibt ganz; normale Briefe desselben Absenders bleiben getrennt
  const einzel = [1, 2, 3].map((x) => ({ zeilen: [zeile("Stadtwerke Beispielstadt", 3), zeile("Jahresabrechnung 2025", 11, 2.8), ...(x === 1 ? [zeile("12345 Beispielstadt", 22), zeile("Sehr geehrte Frau Probe,", 34)] : [zeile(`Seite ${x} von 3`, 95)]), zeile("Verbrauch 2.300 kWh", 50)] }));
  assert.equal(teileVon(einzel).length, 1, "Einzelbrief mit wiederholter Überschrift bleibt ganz");
  const B = briefe(); const z2 = (s) => ({ zeilen: s.map(({ text, y }) => ({ text, y })) });
  assert.deepEqual([...k.schnitteVorschlagen([z2(B[0].seiten[0]), z2(B[9].seiten[0])]).schnitte.keys()], [1], "zwei Briefe desselben Absenders bleiben getrennt");
  gruen("Gegenproben: Jahresabrechnung (3 Seiten, Überschrift auf jeder Seite, „Seite x von 3“) bleibt EIN Brief; zwei normale Briefe desselben Absenders bleiben getrennt");

  // Fund CI 16.12. (Labor „Gross-102“): Briefe 0–9 sechsmal hintereinander; die Anlage „Anlage: Übersicht“ von Brief 6 kommt 6× vor und galt als
  // wiederkehrende Überschrift → alle Schnitte dazwischen gelöscht (15 statt 59). Jetzt: Anlage zählt nie, nur Seiten mit Briefanfang, starke Schnitte bleiben.
  const folge = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 10; i++) folge.push(i);
  const gross = stapel(folge); const gSeiten = gross.seiten.map((x) => ({ zeilen: x.zeilen.map((y) => ({ text: y.text, y: y.y, h: y.gr || 1.6, x: y.x, w: 50 })) }));
  const gIst = [...k.schnitteVorschlagen(gSeiten).schnitte.keys()].sort((a, b) => a - b);
  assert.deepEqual(gIst, gross.wahr.schnitte, `fehlt ${gross.wahr.schnitte.filter((x) => !gIst.includes(x))} · zu viel ${gIst.filter((x) => !gross.wahr.schnitte.includes(x))}`);
  assert.equal(k.wiederkehrendeKopfzeilen(gSeiten).filter((g) => /Anlage/i.test(g.text)).length, 0, "„Anlage: …“ ist keine Briefüberschrift");
  // Gegenprobe: zwischen zwei Mitteilungen liegt ein anderer Brief mit Anrede → bleibt eigener Brief (starker Schnitt wird nicht gelöscht)
  const anderer = { zeilen: [zeile("Erfundene Versicherung AG", 3), zeile("Herrn Max Probe", 18), zeile("54321 Probehausen", 22), zeile("Sehr geehrter Herr Probe,", 34), zeile("Ihre Police liegt bei.", 40)] };
  const mix = teileVon([...mitteilung(2022), anderer, ...mitteilung(2023)]);
  assert.deepEqual(mix, [[0, 1], [2], [3, 4]], JSON.stringify(mix));
  gruen(`Großer Stapel 102 Seiten (Briefe 0–9 sechsmal, Anlage wiederholt): ${gIst.length}/${gross.wahr.schnitte.length} Schnitte; Gegenprobe: anderer Brief zwischen zwei Mitteilungen bleibt eigener Brief`);

  // Hinweis „Seite passt evtl. zu Brief k“ (vertauschte Seite): die zweite Seite der Mitteilung 2023 liegt im Brief 2022
  const a = { seiten: [mitteilung(2022)[0], { zeilen: [zeile("Pensionskasse Musterland VVaG", 3), zeile("Jährliche Mitteilung 2023", 10, 3), zeile("Seite 2 von 2", 95), zeile("Fortsetzung", 40)] }, ...mitteilung(2023)] };
  const teile = [[0, 1], [2, 3]];
  assert.deepEqual(ki.teilPruefen(a, teile[0], teile), ["Seite 2 passt evtl. zu Brief 2"]);
  assert.deepEqual(ki.teilPruefen(a, teile[1], teile), []);
  assert.deepEqual(ki.teilPruefen(a, teile[0]), [], "ohne die übrigen Teile kein Hinweis");
  assert.equal(ki.teilKopfzeile(a, teile[1]), "Jährliche Mitteilung 2023");
  gruen("Hinweis: vertauschte Seite „Seite 2 passt evtl. zu Brief 2“ (nur Hinweis, nichts verschoben); StapelTeil.kopfzeile = „Jährliche Mitteilung 2023“");
}
console.log(`\nStapel trennen: ${n} grün`);
