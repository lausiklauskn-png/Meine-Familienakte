// Musik aus fertigen Stücken. Die Stücke selbst liegen NICHT im Depot (siehe README: Musik): der Ordner mit
// den Dateien kommt über MUSIK_ORDNER=… herein. Welche Stelle welches Stücks wann im Film klingt, steht in
// film.mjs (MUSIK.teile). Hier wird nur gelesen, gekürzt, geblendet und gemessen.
//
//   MUSIK_ORDNER=/pfad node docs/erklaervideo/stuecke.mjs [quer]     schreibt _roh/<name>/musik.wav und nennt die Messwerte
//
// Regeln der Folge (abgestimmt mit dem Erklärvideo von Workflow PDF Pro): nie zwei Stücke übereinander, kein Loch,
// Wechsel an Kapitelschildern, jedes Stück in seiner eigenen Lautstärke auf dasselbe Ziel gebracht.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SR, wavSchreiben, lautheit } from './ton.mjs';
import { lade } from './zeiten.mjs';
import * as FILM from './film.mjs';

const FF = process.env.FFMPEG || 'ffmpeg';

function lies(datei) {
  const roh = execFileSync(FF, ['-v', 'error', '-i', datei, '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const x = new Float32Array(roh.buffer.slice(roh.byteOffset, roh.byteOffset + roh.length)), n = x.length >> 1;
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { l[i] = x[2 * i]; r[i] = x[2 * i + 1]; }
  return { l, r };
}

// Nimmt das Stück [von, bis) heraus; die Naht wird `ueber` Sekunden lang überblendet (das Ende des ersten Teils
// mit dem Anfang des zweiten). Danach liegt alles hinter der Naht um (bis − von + ueber) früher.
function heraus(s, von, bis, ueber) {
  const a = Math.round(von * SR), b = Math.round(bis * SR), u = Math.round(ueber * SR), n = a + (s.l.length - b) - u;
  const aus = { l: new Float32Array(n), r: new Float32Array(n) };
  for (const k of ['l', 'r']) {
    aus[k].set(s[k].subarray(0, a - u), 0);
    for (let i = 0; i < u; i++) { const h = i / u; aus[k][a - u + i] = s[k][a - u + i] * (1 - h) + s[k][b + i] * h; }
    aus[k].set(s[k].subarray(b + u), a);
  }
  return aus;
}

// Filmzeit eines Teils: eine Zahl (Sekunden) oder [Marke, Abstand] — die Marken stehen in zeiten.json
const filmzeit = (F, z) => { if (typeof z === 'number') return z; const m = F.marke(z[0]); if (m == null) throw new Error('Marke fehlt: ' + z[0]); return m + (z[1] || 0); };

export function baueStuecke(name, leise) {
  const sagen = leise ? () => {} : (...a) => console.log(...a);
  const P = FILM.MUSIK, ordner = process.env.MUSIK_ORDNER;
  const fehlt = !ordner ? 'MUSIK_ORDNER=… fehlt' : Object.values(P.stuecke).map(s => path.join(ordner, s.datei)).filter(d => !fs.existsSync(d)).join(', ');
  if (fehlt) { console.error(`Musik: ${fehlt}. Die Stücke liegen absichtlich nicht im Depot (README: Musik).`); process.exit(2); }
  const F = lade(name), N = Math.ceil(F.dauer * SR);
  const st = {};
  for (const [k, s] of Object.entries(P.stuecke)) {
    const datei = path.join(ordner, s.datei), m = lautheit(datei);
    st[k] = { ...lies(datei), lufs: m.lufs, gainDb: +(P.ziel - m.lufs).toFixed(2) };
    if (s.heraus) Object.assign(st[k], heraus(st[k], ...s.heraus));
    sagen(`Musik ${k}: ${s.datei}, ${(st[k].l.length / SR).toFixed(2)} s${s.heraus ? ' (nach dem Herausnehmen)' : ''}, ${m.lufs} LUFS → ${st[k].gainDb} dB`);
  }
  const l = new Float32Array(N), r = new Float32Array(N), teile = [];
  for (const t of P.teile) {
    const q = st[t.stueck], g = 10 ** (q.gainDb / 20), film = filmzeit(F, t.film);
    const a = Math.round(t.ab * SR), e = Math.min(q.l.length, t.bis != null ? Math.round(t.bis * SR) : q.l.length), z = Math.round(film * SR);
    const nEin = Math.round((t.ein || 0) * SR), nAus = Math.round((t.aus || 0) * SR);
    for (let i = a; i < e; i++) {
      const j = z + (i - a); if (j < 0) continue; if (j >= N) break;
      let x = g; if (i - a < nEin) x *= (i - a) / nEin; if (e - i <= nAus) x *= (e - i) / nAus;
      l[j] += q.l[i] * x; r[j] += q.r[i] * x;
    }
    teile.push({ stueck: t.stueck, ab: t.ab, bis: +(e / SR).toFixed(3), film: +film.toFixed(3), filmBis: +Math.min(F.dauer, film + (e - a) / SR).toFixed(3) });
  }
  // Filmanfang und Filmende
  const ein = Math.round((P.anfang ?? 1) * SR), aus = Math.round((P.ende ?? 2.5) * SR);
  for (let i = 0; i < ein && i < N; i++) { const h = i / ein; l[i] *= h; r[i] *= h; }
  for (let i = 0; i < aus && i < N; i++) { const h = 1 - i / aus, j = N - aus + i; if (j >= 0) { l[j] *= h; r[j] *= h; } }
  const ziel = path.join(F.ROH, 'musik.wav'); wavSchreiben(ziel, l, r);
  // Messen: ganz und je Teil (jeweils ohne die ersten und letzten 2 s des Teils, dort wird geblendet)
  const ganz = lautheit(ziel);
  for (const t of teile) { const von = t.film + 2, dau = t.filmBis - t.film - 4; t.lufs = dau > 5 ? lautheit(ziel, von, dau).lufs : null; }
  // Lücken zwischen zwei Teilen (Ende des einen bis Anfang des nächsten): dort darf nichts übereinander liegen
  const naehte = teile.slice(1).map((t, i) => ({ von: teile[i].stueck, zu: t.stueck, endeAlt: teile[i].filmBis, einsatzNeu: t.film, abstand: +(t.film - teile[i].filmBis).toFixed(3) }));
  sagen('  Teile: ' + teile.map(t => `${t.stueck} ${t.ab}–${t.bis} ab Film ${t.film} (${t.lufs ?? '–'} LUFS)`).join(' · '));
  sagen(`  ganz: ${ganz.lufs} LUFS, Spanne ${ganz.lra} LU, Spitze ${ganz.spitze} dBFS`);
  return { datei: ziel, l, r, mess: { ...ganz, ziel: P.ziel, stuecke: Object.fromEntries(Object.entries(st).map(([k, s]) => [k, { lufs: s.lufs, gainDb: s.gainDb }])), teile, naehte } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) baueStuecke(process.argv.slice(2).find(a => !a.startsWith('--')) || 'quer');
