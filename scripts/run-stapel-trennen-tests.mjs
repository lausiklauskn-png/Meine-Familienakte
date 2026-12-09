// Stapel trennen (Bausitzung L, 09.12.2026): Kern lib/stapel-trennen.ts – Trennblatt im Bild (QR-Code), leere Seite,
// Vorschläge aus den Zeilen der Texterkennung, Teile. Bilder und Briefe erfunden; die echte Texterkennung misst tests/ui/stapel-trennen.test.mjs.
const assert = (await import("node:assert/strict")).default;
const vm = (await import("node:vm")).default;
const { readFileSync } = await import("node:fs");
const k = await import("../lib/stapel-kern/erkennung.ts");
const { briefe, stapel, STAPEL } = await import("../tests/ui/_stapel-briefe.mjs");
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
  assert.ok(k.istTrennblattText("TRENNBLATT\n– Familienakte –\nZwischen zwei Briefe") && k.istTrennblattText("TRENN BLATT familienakte") && !k.istTrennblattText("Trennblatt für Ordner Steuer") && !k.istTrennblattText("Familienakte Muster"));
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
  // API des Stapel-Kerns (lib/stapel-kern/index.ts): Vorschlag je Brief aus dem Text – Datum, Bereich, Termine wie die Fristen-Ankunft.
  const kern = await import("../lib/stapel-kern/index.ts");
  const text = briefe()[2].seiten.flat().map((z) => z.text).join("\n");
  const v = await kern.teilVorschlag(text, { name: "Stapel – Brief 1 von 2.pdf", heute: "2026-12-09" });
  assert.ok(v.datum && /^\d{4}-\d{2}-\d{2}$/.test(v.datum), JSON.stringify(v));
  assert.ok(v.termine.some((t) => t.datum === "2026-12-30" && /30\.12\.2026/.test(t.zitat)), JSON.stringify(v.termine));
  assert.ok(v.bereich && v.titel);
  const schnitte = kern.schnittListe(k.schnitteVorschlagen(stapel([0, 1]).seiten.map(zuSeite)));
  assert.deepEqual(schnitte.map((x) => [x.vorSeite, x.nachSeite, x.sicher]), [[1, 0, false]]); assert.ok(schnitte[0].grund.length);
  gruen(`Kern-API: teilVorschlag → Datum ${v.datum}, Bereich „${v.bereich}“, Termin 30.12.2026 mit Textstelle; schnittListe mit Grund (${schnitte[0].grund.join(", ")})`);
}
console.log(`\nStapel trennen: ${n} grün`);
