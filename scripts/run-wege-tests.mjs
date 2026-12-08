// Wegemessung: feste Grenzen für den Bericht und die fünf Regeln (Klaus 07.12.2026). Reine Rechnung, keine Oberfläche.
const assert = (await import("node:assert/strict")).default;
const w = await import("../app/wege-messung.ts");
const { SCHWELLEN: S } = w; const T = 86400000;
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const start = Date.UTC(2026, 11, 1);
const klick = (t, k = "x", s = "A") => ({ t, typ: "klick", s, k });

// Grenze: je eine Bedingung fehlt → kein Bericht; alle erreicht → Bericht
const voll = []; for (let d = 0; d < 8; d++) for (let i = 0; i < 130; i++) voll.push(klick(start + d * T + i * 1000));
for (let i = 0; i < 30; i++) voll.push({ t: start + (i % 8) * T + 200000, typ: "ziel", s: "A", k: "Eingang" });
const jetzt = start + 15 * T;
assert.equal(w.berichtStand(voll, start, jetzt).bereit, true); gruen("alle vier Grenzen erreicht → Bericht bereit");
assert.equal(w.berichtStand(voll, start, start + 13 * T).bereit, false); gruen("erst 13 Tage → kein Bericht");
assert.equal(w.berichtStand(voll.filter((e) => e.t < start + 6 * T), start, jetzt).bereit, false); gruen("nur 6 verschiedene Tage → kein Bericht");
assert.equal(w.berichtStand(voll.filter((e) => e.typ !== "klick" || e.t % 3 === 0), start, jetzt).bereit, false); gruen("unter 1000 Klicks → kein Bericht");
assert.equal(w.berichtStand(voll.filter((e) => e.typ !== "ziel").concat(voll.filter((e) => e.typ === "ziel").slice(0, 29)), start, jetzt).bereit, false); gruen("29 Ziele → kein Bericht");
assert.equal(S.hinUndHerAnzahl, 3); assert.equal(S.klicks, 1000); gruen("Konstanten an einer Stelle");

// Regeln, je ein Fall – und ein unauffälliger Verlauf
const t0 = start;
assert.equal(w.regelnPruefen([...[1, 2, 3].flatMap((i) => [klick(t0 + i * 100000), klick(t0 + i * 100000 + 1000), { t: t0 + i * 100000 + 2000, typ: "ziel", s: "A", k: "Backup" }])]).ampel, "gruen"); gruen("kurze Wege → grün „unauffällig“");
const lang = [1, 2, 3].flatMap((i) => [1, 2, 3, 4, 5, 6].map((j) => klick(t0 + i * 100000 + j * 1000)).concat([{ t: t0 + i * 100000 + 7000, typ: "ziel", s: "A", k: "Backup" }]));
assert.ok(w.regelnPruefen(lang).vorschlaege.some((v) => /Backup/.test(v) && /Schritte/.test(v))); gruen("Regel 1: Ziel im Mittel mehr als 4 Schritte");
const hh = (n, abstand) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * abstand, typ: "seite", s: i % 2 ? "A" : "B", von: i % 2 ? "B" : "A", k: "x" }));
assert.ok(w.regelnPruefen(hh(3, 30000)).vorschlaege.some((v) => /Hin und her/.test(v))); assert.equal(w.regelnPruefen(hh(3, 70000)).ampel, "gruen"); gruen("Regel 2: Hin und her ≥ 3× in 2 Minuten (nicht bei 70 s Abstand)");
const fe = (abstand) => [0, 1].map((i) => ({ t: t0 + i * abstand, typ: "fehler", s: "A", k: "zweiter-ort" }));
assert.ok(w.regelnPruefen(fe(5 * 60000)).vorschlaege.some((v) => /Fehlermeldung/.test(v))); assert.equal(w.regelnPruefen(fe(11 * 60000)).ampel, "gruen"); gruen("Regel 3: dieselbe Fehlermeldung ≥ 2× in 10 Minuten");
const fz = (o, a) => [...Array.from({ length: o }, () => ({ t: t0, typ: "fenster", s: "A", k: ".notiz" })), ...Array.from({ length: a }, () => ({ t: t0, typ: "abbruch", s: "A", k: ".notiz" }))];
assert.ok(w.regelnPruefen(fz(10, 4)).vorschlaege.some((v) => /Fenster/.test(v))); assert.equal(w.regelnPruefen(fz(10, 3)).ampel, "gruen"); gruen("Regel 4: Abbruch in mehr als 30 % der Öffnungen (4 von 10 ja, 3 von 10 nein)");
const ge = (c) => Array.from({ length: c }, (_, i) => ({ t: t0 + i * 1000, typ: "gesucht", s: "A", k: ".kl-menue-liste" }));
assert.ok(w.regelnPruefen(ge(5)).vorschlaege.some((v) => /gesucht/.test(v))); assert.equal(w.regelnPruefen(ge(4)).ampel, "gruen"); gruen("Regel 5: Menü ≥ 5× ohne Wahl geschlossen");
console.log(`Wegemessung: ${n} grün`);
