// Eigene Musik per Code, auf den Film geschnitten: ruhig, freundlich, in C-Dur.
//
//   node docs/erklaervideo/musik.mjs [quer] [--stimmen]   → _roh/<name>/musik.wav (48 kHz, Stereo, 24 Bit)
//   --stimmen schreibt jede Stimme einzeln daneben und nennt ihre Lautheit (zum Abmischen)
//
// Warum selbst gemacht: die Musik der Vorbilder liegt in keinem Depot (Klaus sucht sie aus, sie kommt nie ins
// Repo). Diese hier entsteht ganz aus diesem Skript, ohne fremde Aufnahmen und ohne fremde Pakete, und ist
// darum frei von fremden Rechten. Gleiche Aufnahme = gleiche Musik, Byte für Byte (fester Zufall).
//
// Der Film gibt den Takt vor (Marken aus zeiten.json):
//   · Titel: ein weicher Akkord und drei Glockentöne.
//   · Tafel „Was kann …?“: zu jedem Punkt, der erscheint, ein Glockenton (Tonleiter aufwärts).
//     Solange die Tafel still steht, bleibt auch die Musik ruhig.
//   · Jedes Kapitel beginnt auf einem Taktanfang: zur Kapitelkarte ein kurzes Motiv, dann setzt der Rhythmus ein.
//     Dafür wird das Tempo je Kapitel um höchstens wenige Prozent gestreckt oder gestaucht.
//   · Schlusskarte: zwei Akkorde, der letzte klingt aus.
//
// Klänge (alle gerechnet): gezupfte Saiten nach Karplus-Strong (wie eine Ukulele), Holz- und Glockenstäbe aus
// wenigen Teiltönen, eine Fläche aus Sinustönen, Bass, weiche Trommel, Rassel, Klatschen aus Rauschen, Hall nach
// Schroeder/Freeverb. Kein Klang ähnelt dem Tipp-Geräusch (das „Tock“ bleibt allein den Tipps vorbehalten).
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lade } from './zeiten.mjs';
import { SR, zufall, wavSchreiben, biquad } from './ton.mjs';
import { MUSIK } from './film.mjs';

const hz = m => 440 * 2 ** ((m + (MUSIK.versatz || 0) - 69) / 12);
const dB = x => 10 ** (x / 20);

// ───────────────────────── Klänge ─────────────────────────

class Band {
  constructor(n) { this.l = new Float32Array(n); this.r = new Float32Array(n); }
  leeren() { this.l.fill(0); this.r.fill(0); }
  // Mono-Klang bei Sekunde t einsetzen; pan −1 links … +1 rechts (gleiche Leistung)
  lege(mono, t, gain = 1, pan = 0) {
    const a = Math.round(t * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
    const n = Math.min(mono.length, this.l.length - a);
    for (let i = Math.max(0, -a); i < n; i++) { this.l[a + i] += mono[i] * gl; this.r[a + i] += mono[i] * gr; }
  }
}

const ausklingen = (x, sek) => { const n = Math.min(x.length, Math.round(sek * SR)); for (let i = 0; i < n; i++) x[x.length - n + i] *= 0.5 + 0.5 * Math.cos(Math.PI * i / n); return x; };
const spitze = x => { let p = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; } return p; };
const aufEins = x => { const p = spitze(x) || 1; for (let i = 0; i < x.length; i++) x[i] /= p; return x; };

// Gezupfte Saite (Karplus-Strong, erweitert): Rauschen in einer Schleife mit Tiefpass und Verlust.
// hell 0…1 = wie hart gezupft; t60 = Sekunden bis −60 dB.
export function zupf(f, dauer, hell, t60, rnd) {
  const n = Math.max(64, Math.ceil(dauer * SR)), aus = new Float32Array(n);
  const d = 0.58 - 0.36 * hell;                       // Tiefpass in der Schleife: weniger d = heller
  const P = SR / f, verz = d / (1 - d);               // der Tiefpass verzögert um d/(1−d) Abtastwerte
  const L = Math.floor(P - verz - 0.1), rest = P - verz - L;   // Rest (0,1…1,1) über einen Allpass: die Saite stimmt genau
  const C = (1 - rest) / (1 + rest);
  const linie = new Float32Array(L), roh = new Float32Array(L);
  let lp = 0; const a = 0.12 + 0.75 * hell;
  for (let i = 0; i < L; i++) { lp += a * ((rnd() * 2 - 1) - lp); roh[i] = lp; }
  const k = Math.max(1, Math.round(0.17 * L));        // Anschlagstelle: ein Sechstel der Saite
  let mittel = 0;
  for (let i = 0; i < L; i++) { linie[i] = roh[i] - roh[(i - k + L) % L]; mittel += linie[i]; }
  mittel /= L; for (let i = 0; i < L; i++) linie[i] -= mittel;
  const rho = 10 ** (-3 / (t60 * f));
  let idx = 0, tp = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) {
    const x = linie[idx];
    tp = (1 - d) * x + d * tp;
    const y0 = rho * tp, y = C * y0 + ax - C * ay; ax = y0; ay = y;
    linie[idx] = y; if (++idx >= L) idx = 0;
    aus[i] = x;
  }
  const ein = Math.min(n, 40); for (let i = 0; i < ein; i++) aus[i] *= i / ein;
  return aufEins(aus);
}

// Stab mit Schlägel: wenige Teiltöne, jeder klingt für sich aus.
const STAB = {
  holz: { teil: [[1, 1, 1], [3.98, 0.2, 0.28], [9.9, 0.05, 0.1]], tau: f => 0.42 * (523 / f) ** 0.55, tremolo: 0 },      // warm, kurz (Marimba)
  glocke: { teil: [[1, 1, 1], [2.756, 0.2, 0.45], [5.404, 0.07, 0.22]], tau: f => 0.95 * (880 / f) ** 0.4, tremolo: 0 },  // hell, lang (Glockenspiel)
  vibra: { teil: [[1, 1, 1], [4, 0.1, 0.3]], tau: f => 1.05 * (523 / f) ** 0.3, tremolo: 0.12 },                           // weich, singend (Vibrafon)
};
function stab(f, dauer, art) {
  const S = STAB[art], n = Math.ceil(dauer * SR), aus = new Float32Array(n), tau = S.tau(f);
  for (const [fak, amp, tf] of S.teil) {
    if (f * fak > 15000) continue;
    const w = 2 * Math.PI * f * fak / SR, ab = 1 / (tau * tf * SR);
    for (let i = 0; i < n; i++) aus[i] += amp * Math.sin(w * i) * Math.exp(-i * ab);
  }
  const ein = Math.round(0.004 * SR);
  for (let i = 0; i < n; i++) {
    let h = i < ein ? 0.5 - 0.5 * Math.cos(Math.PI * i / ein) : 1;
    if (S.tremolo) h *= 1 - S.tremolo * (0.5 - 0.5 * Math.cos(2 * Math.PI * 5.2 * i / SR));
    aus[i] *= h;
  }
  return ausklingen(aufEins(aus), Math.min(0.08, dauer / 3));
}

function bassTon(f, dauer) {
  const n = Math.ceil(dauer * SR), aus = new Float32Array(n), w = 2 * Math.PI * f / SR;
  for (let i = 0; i < n; i++) {
    const t = i / SR, h = Math.min(1, t / 0.008) * (0.72 + 0.28 * Math.exp(-t / 0.16));
    aus[i] = h * (Math.sin(w * i) + 0.42 * Math.exp(-t / 0.3) * Math.sin(2 * w * i) + 0.16 * Math.exp(-t / 0.12) * Math.sin(3 * w * i));
  }
  return ausklingen(aufEins(aus), Math.min(0.07, dauer / 3));
}

function trommel() {       // weiche, tiefe Trommel: ein Sinus, der schnell absinkt
  const n = Math.round(0.42 * SR), aus = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = 47 + 78 * Math.exp(-t / 0.028);
    ph += 2 * Math.PI * f / SR;
    aus[i] = Math.sin(ph) * Math.exp(-t / 0.13) * Math.min(1, t / 0.002);
  }
  return ausklingen(aufEins(aus), 0.05);
}

function klatsch(rnd) {    // drei ganz kurze Rauschstöße und ein Nachklang, Mittenband
  const n = Math.round(0.16 * SR), aus = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR; let h = 0.55 * Math.exp(-Math.max(0, t - 0.024) / 0.045) * (t >= 0.024 ? 1 : 0);
    for (const t0 of [0, 0.011, 0.022]) if (t >= t0) h += Math.exp(-(t - t0) / 0.005);
    aus[i] = (rnd() * 2 - 1) * h;
  }
  biquad(aus, 'band', 1500, 1.1); biquad(aus, 'hoch', 700, 0.7);
  return aufEins(aus);
}

function rassel(rnd) {     // Rassel: helles Rauschen, das weich einsetzt
  const n = Math.round(0.11 * SR), aus = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; aus[i] = (rnd() * 2 - 1) * Math.min(1, t / 0.014) * Math.exp(-Math.max(0, t - 0.014) / 0.028); }
  biquad(aus, 'hoch', 5200, 0.8); biquad(aus, 'tief', 11000, 0.7);
  return aufEins(aus);
}

// Fläche: je Ton zwei leicht verstimmte Stimmen (links tiefer, rechts höher), weich ein- und ausgeblendet
function flaeche(band, t, dauer, noten, an, ab, gain) {
  const a0 = Math.round(t * SR), n = Math.min(Math.round(dauer * SR), band.l.length - a0); if (n <= 0) return;
  const nAn = Math.round(an * SR), nAb = Math.round(ab * SR);
  for (const m of noten) {
    const f = hz(m), g = gain * Math.min(1, (220 / f) ** 0.35);
    const wl = 2 * Math.PI * f * 2 ** (-4 / 1200) / SR, wr = 2 * Math.PI * f * 2 ** (4 / 1200) / SR;
    for (let i = Math.max(0, -a0); i < n; i++) {
      let h = 1; if (i < nAn) h = 0.5 - 0.5 * Math.cos(Math.PI * i / nAn); if (i > n - nAb) h *= 0.5 + 0.5 * Math.cos(Math.PI * (i - (n - nAb)) / nAb);
      h *= g * (1 + 0.06 * Math.sin(2 * Math.PI * 0.21 * (a0 + i) / SR + m));
      band.l[a0 + i] += h * (Math.sin(wl * i) + 0.28 * Math.sin(2 * wl * i) + 0.09 * Math.sin(3 * wl * i));
      band.r[a0 + i] += h * (Math.sin(wr * i) + 0.28 * Math.sin(2 * wr * i) + 0.09 * Math.sin(3 * wr * i));
    }
  }
}

// Hall (Schroeder/Freeverb): acht Kammfilter nebeneinander, vier Allpässe dahinter, je Seite etwas versetzt
function hall(sl, sr) {
  const n = sl.length, ein = new Float32Array(n);
  for (let i = 0; i < n; i++) ein[i] = (sl[i] + sr[i]) * 0.5;
  biquad(ein, 'hoch', 170, 0.7);
  const kamm = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], allp = [556, 441, 341, 225], RUECK = 0.815, DUMPF = 0.3;
  const seite = versatz => {
    const aus = new Float32Array(n), vor = Math.round(0.018 * SR);
    for (const k of kamm) {
      const L = Math.round((k + versatz) * SR / 44100), buf = new Float32Array(L); let p = 0, fs_ = 0;
      for (let i = 0; i < n; i++) {
        const o = buf[p]; fs_ = o * (1 - DUMPF) + fs_ * DUMPF; buf[p] = (i >= vor ? ein[i - vor] : 0) * 0.016 + fs_ * RUECK; if (++p >= L) p = 0; aus[i] += o;
      }
    }
    for (const k of allp) {
      const L = Math.round((k + versatz) * SR / 44100), buf = new Float32Array(L); let p = 0;
      for (let i = 0; i < n; i++) { const b = buf[p], x = aus[i]; aus[i] = b - x; buf[p] = x + b * 0.5; if (++p >= L) p = 0; }
    }
    return aus;
  };
  return [seite(0), seite(23)];
}

// ───────────────────────── Noten ─────────────────────────

const AKK = {   // uke: Saiten 4→1 (G C E A, die vierte hoch gestimmt) · bass/quint · Fläche · Töne für die Brechung
  C: { uke: [67, 60, 64, 72], bass: 36, quint: 43, pad: [48, 55, 64, 67], arp: [60, 64, 67, 72, 76, 79] },
  G: { uke: [67, 62, 67, 71], bass: 43, quint: 50, pad: [50, 55, 59, 62], arp: [59, 62, 67, 71, 74, 79] },
  Am: { uke: [69, 60, 64, 69], bass: 45, quint: 40, pad: [48, 57, 64, 69], arp: [60, 64, 69, 72, 76, 81] },
  F: { uke: [69, 60, 65, 69], bass: 41, quint: 48, pad: [53, 57, 60, 65], arp: [60, 65, 69, 72, 77, 81] },
  C9: { uke: [67, 62, 64, 72], bass: 36, quint: 43, pad: [48, 55, 62, 64], arp: [60, 62, 64, 67, 72, 76] },
};
const FOLGE = { A: ['C', 'G', 'Am', 'F'], B: ['F', 'C', 'G', 'Am'], C: ['Am', 'F', 'C', 'G'] };
// Melodien über vier Takte: [Takt, Schlag, Länge in Schlägen, Ton]
const LIED = {
  A: [
    [[0, 0, 1.5, 76], [0, 1.5, .5, 79], [0, 2, 1, 76], [0, 3, 1, 72], [1, 0, 2, 74], [1, 2, 1, 71], [1, 3, 1, 74],
      [2, 0, 1.5, 72], [2, 1.5, .5, 76], [2, 2, 1, 81], [2, 3, 1, 79], [3, 0, 1, 77], [3, 1, 1, 81], [3, 2, 2, 79]],
    [[0, 0, 1, 79], [0, 1, 1, 76], [0, 2, 1, 72], [0, 3, 1, 76], [1, 0, 1, 74], [1, 1, 1, 79], [1, 2, 1, 74], [1, 3, 1, 71],
      [2, 0, 1, 72], [2, 1, 1, 69], [2, 2, 1, 72], [2, 3, 1, 76], [3, 0, 1.5, 77], [3, 1.5, .5, 76], [3, 2, 1, 74], [3, 3, 1, 72]],
  ],
  B: [
    [[0, 0, 1.5, 81], [0, 1.5, .5, 77], [0, 2, 1, 72], [0, 3, 1, 77], [1, 0, 2, 79], [1, 2, 1, 76], [1, 3, 1, 72],
      [2, 0, 1, 74], [2, 1, 1, 79], [2, 2, 1.5, 83], [2, 3.5, .5, 81], [3, 0, 1, 81], [3, 1, 1, 76], [3, 2, 2, 72]],
    [[0, 0, 1, 77], [0, 1, 1, 81], [0, 2, 2, 84], [1, 0, 1, 79], [1, 1, 1, 76], [1, 2, 2, 79],
      [2, 0, 1, 74], [2, 1, 1, 71], [2, 2, 1, 74], [2, 3, 1, 79], [3, 0, 1.5, 76], [3, 1.5, .5, 72], [3, 2, 2, 69]],
  ],
  C: [
    [[0, 0, 1, 69], [0, 1, 1, 72], [0, 2, 2, 76], [1, 0, 1.5, 77], [1, 1.5, .5, 76], [1, 2, 1, 72], [1, 3, 1, 69],
      [2, 0, 1, 67], [2, 1, 1, 72], [2, 2, 1, 76], [2, 3, 1, 79], [3, 0, 2, 74], [3, 2, 1, 71], [3, 3, 1, 74]],
    [[0, 0, 1, 76], [0, 1, 1, 72], [0, 2, 1, 69], [0, 3, 1, 72], [1, 0, 2, 77], [1, 2, 2, 72],
      [2, 0, 1, 76], [2, 1, 1, 79], [2, 2, 2, 84], [3, 0, 1, 83], [3, 1, 1, 79], [3, 2, 2, 74]],
  ],
};
// Je Kapitel: Akkordfolge und wer mitspielt
const KAPITEL = [
  null,
  { folge: 'A', brechung: false, lied: false, klatsch: true, trommel: 2 },
  { folge: 'B', brechung: true, lied: false, klatsch: true, trommel: 2 },
  { folge: 'A', brechung: false, lied: true, klatsch: true, trommel: 2 },
  { folge: 'C', brechung: true, lied: false, klatsch: false, trommel: 1 },
  { folge: 'B', brechung: false, lied: true, klatsch: true, trommel: 2 },
  { folge: 'A', brechung: true, lied: true, klatsch: true, trommel: 2 },
  { folge: 'C', brechung: true, lied: true, klatsch: true, trommel: 2 },
];
const SCHWUNG = 0.10;        // die „und“-Achtel kommen eine Spur später
const TEMPO_VON = 98, TEMPO_BIS = 110;

// ───────────────────────── Ablauf aus dem Film ─────────────────────────

function ablauf(F) {
  const D = F.dauer, VOR = 1.1;                       // die Kapitelkarte beginnt 1,2 s vor ihrer Marke hereinzuwischen
  const K = []; for (let i = 1; F.marke('kapitel:' + i) != null; i++) K.push(F.marke('kapitel:' + i) - VOR);
  const TS = (F.marke('schluss') ?? D - 6.2) + 0.15;
  const grenzen = [...K, TS];
  // Grundtempo so wählen, dass kein Kapitel weit davon abweichen muss
  let best = null;
  for (let bpm = TEMPO_VON; bpm <= TEMPO_BIS; bpm += 0.25) {
    const L0 = 240 / bpm; let schlimm = 0;
    for (let i = 0; i < K.length; i++) { const len = grenzen[i + 1] - grenzen[i], n = Math.max(4, Math.round(len / L0)); schlimm = Math.max(schlimm, Math.abs(len / n / L0 - 1)); }
    if (!best || schlimm < best.schlimm) best = { bpm, L0, schlimm };
  }
  const kap = K.map((von, i) => { const bis = grenzen[i + 1], n = Math.max(4, Math.round((bis - von) / best.L0)); return { nr: i + 1, von, bis, n, L: (bis - von) / n, ...KAPITEL[Math.min(i + 1, KAPITEL.length - 1)] }; });
  // Punkte der Tafel: aus den Marken; fehlen sie (ältere Aufnahme), aus dem festen Ablauf der Bühne geschätzt
  const punkte = []; for (let i = 1; i <= 12; i++) { const m = F.marke('punkt:' + i); if (m == null) break; punkte.push(m); }
  if (!punkte.length && K.length) for (let i = 0; i < 7; i++) punkte.push(5.3 + 0.955 * i);
  const still = F.marke('tafel:still') ?? (punkte.length ? punkte[punkte.length - 1] + 0.75 : 4);
  return { D, K, TS, kap, punkte, still, L0: best.L0, bpm: best.bpm, schlimm: best.schlimm };
}

// Zeit eines Schlags im Kapitel (mit Schwung auf den „und“-Achteln)
const zeit = (s, takt, schlag) => s.von + (takt + schlag / 4) * s.L + ((schlag * 2) % 2 === 1 ? SCHWUNG * s.L / 8 : 0);
// Akkord eines Takts: Takt 0 = Kapitelkarte (C), letzter Takt = Wendung (G), dazwischen die Folge
const akkord = (s, takt) => takt <= 0 ? 'C' : takt >= s.n - 1 ? 'G' : FOLGE[s.folge][(takt - 1) % 4];

// ───────────────────────── Stimmen ─────────────────────────

function stimmen(A) {
  const rnd = zufall(MUSIK.saat || 20270101), wackel = ms => (rnd() - 0.5) * 2 * ms / 1000, etwa = (v, p = 0.08) => v * (1 + (rnd() - 0.5) * 2 * p);
  const erste = A.kap[0], introEnde = erste ? erste.von : A.D;
  const S = {};

  // Ukulele: Schläge sammeln, dann je Saite bis zum nächsten Anschlag klingen lassen
  S.ukulele = band => {
    const schl = [];   // { t, auf, vel, akk, harfe }
    schl.push({ t: 0.45, vel: 0.7, akk: 'C9', harfe: 0.075 });
    if (introEnde > A.still + 3) schl.push({ t: A.still + 0.25, vel: 0.6, akk: 'C9', harfe: 0.07 });
    for (const s of A.kap) {
      schl.push({ t: zeit(s, 0, 0), vel: 0.95, akk: 'C', harfe: 0.03 });
      schl.push({ t: zeit(s, 0, 3.5), auf: true, vel: 0.42, akk: akkord(s, 1) });
      for (let b = 1; b < s.n - 1; b++) {
        const a = akkord(s, b);
        for (const [sch, auf, vel] of [[0, 0, 1], [1, 0, 0.72], [1.5, 1, 0.5], [2.5, 1, 0.58], [3, 0, 0.8], [3.5, 1, 0.48]]) schl.push({ t: zeit(s, b, sch) + wackel(6), auf: !!auf, vel: etwa(vel), akk: a });
      }
      schl.push({ t: zeit(s, s.n - 1, 0), vel: 0.9, akk: 'G' }, { t: zeit(s, s.n - 1, 1), vel: 0.6, akk: 'G' });
    }
    schl.push({ t: A.TS, vel: 0.85, akk: 'F', harfe: 0.03 }, { t: A.TS + 1.45, vel: 1, akk: 'C', harfe: 0.045 });
    schl.sort((a, b) => a.t - b.t);
    schl.forEach((x, i) => {
      const saiten = x.auf ? [3, 2, 1] : [0, 1, 2, 3], abstand = x.harfe || (x.auf ? 0.010 : 0.013);
      saiten.forEach((sa, j) => {
        const t = x.t + j * abstand;
        let ende = t + 3.2;   // bis zum nächsten Schlag, der diese Saite wieder anschlägt
        for (let k = i + 1; k < schl.length; k++) if (!schl[k].auf || sa > 0) { ende = Math.min(ende, schl[k].t + 0.02); break; }
        if (ende - t < 0.06) return;
        const m = AKK[x.akk].uke[sa], f = hz(m);
        const klang = ausklingen(zupf(f, ende - t + 0.03, 0.34 + 0.3 * x.vel, 1.9 * (262 / f) ** 0.5, rnd), 0.03);
        band.lege(klang, t, x.vel * (sa === 0 ? 0.8 : 1), -0.32 + 0.08 * sa);
      });
    });
  };

  S.bass = band => {
    const ton = (t, m, schlaege, L, vel) => band.lege(bassTon(hz(m), schlaege * L / 4), t, vel, 0);
    for (const s of A.kap) {
      ton(zeit(s, 0, 0), AKK.C.bass, 3.7, s.L, 0.85);
      for (let b = 1; b < s.n - 1; b++) {
        const a = AKK[akkord(s, b)];
        ton(zeit(s, b, 0), a.bass, 1.42, s.L, etwa(1));
        ton(zeit(s, b, 1.5), a.bass, 0.45, s.L, etwa(0.55));
        ton(zeit(s, b, 2), a.bass, 0.95, s.L, etwa(0.9));
        ton(zeit(s, b, 3), a.quint, 0.9, s.L, etwa(0.75));
      }
      ton(zeit(s, s.n - 1, 0), AKK.G.bass, 3.6, s.L, 0.9);
    }
    band.lege(bassTon(hz(AKK.F.bass), 1.4), A.TS, 0.85, 0);
    band.lege(ausklingen(bassTon(hz(AKK.C.bass), Math.max(1, A.D - A.TS - 1.75)), 1.6), A.TS + 1.45, 1, 0);
  };

  S.trommel = band => {
    const k = trommel();
    for (const s of A.kap) {
      band.lege(k, zeit(s, 0, 0), 0.7, 0);
      for (let b = 1; b < s.n - 1; b++) {
        band.lege(k, zeit(s, b, 0), 1, 0);
        if (s.trommel > 1) { band.lege(k, zeit(s, b, 2), 0.82, 0); if (b % 2 === 0) band.lege(k, zeit(s, b, 3.5), 0.45, 0); }
      }
      band.lege(k, zeit(s, s.n - 1, 0), 0.9, 0);
    }
    band.lege(k, A.TS + 1.45, 0.8, 0);
  };

  S.klatschen = band => {
    for (const s of A.kap) if (s.klatsch) for (let b = 3; b < s.n - 1; b++) for (const sch of [1, 3]) band.lege(klatsch(rnd), zeit(s, b, sch) + wackel(4), etwa(sch === 3 ? 1 : 0.8, 0.1), 0.12);
  };

  S.rassel = band => {
    const laut = [0.55, 0.85, 0.6, 1, 0.55, 0.85, 0.6, 1];
    for (const s of A.kap) {
      for (const sch of [3, 3.5]) band.lege(rassel(rnd), zeit(s, 0, sch), 0.6, 0.38);
      for (let b = 1; b < s.n; b++) for (let a = 0; a < (b === s.n - 1 ? 4 : 8); a++) band.lege(rassel(rnd), zeit(s, b, a / 2) + wackel(5), etwa(laut[a], 0.12), 0.38);
    }
  };

  S.flaeche = band => {
    const UE = 0.5;   // Akkorde überlappen und blenden ineinander
    const stueck = (t, bis, akk, gain) => { if (bis - t > 0.3) flaeche(band, t - UE / 2, bis - t + UE, AKK[akk].pad, Math.min(0.9, (bis - t) / 2), Math.min(1.1, (bis - t) / 2), gain); };
    // Anfang: Titel und Tafel — zu den Punkten wandert die Harmonie mit
    const p = A.punkte, n = p.length;
    if (n >= 4) {
      const g = [0.2, p[Math.floor(n * 2 / 7)], p[Math.floor(n * 4 / 7)], p[n - 1], A.still + 0.1, introEnde];
      ['C9', 'F', 'Am', 'G', 'C9'].forEach((a, i) => stueck(g[i], g[i + 1], a, 1.25));
    } else stueck(0.2, introEnde, 'C9', 1.25);
    for (const s of A.kap) for (let b = 0; b < s.n; b++) stueck(zeit(s, b, 0), zeit(s, b + 1, 0), akkord(s, b), b === 0 ? 1.1 : 0.8);
    stueck(A.TS, A.TS + 1.45, 'F', 1.1); stueck(A.TS + 1.45, A.D - 0.2, 'C9', 1.2);
  };

  S.brechung = band => {   // gebrochene Akkorde auf dem Holz, Achtel
    const muster = [0, 2, 3, 2, 4, 3, 2, 3];
    for (const s of A.kap) if (s.brechung) for (let b = 1; b < s.n - 1; b++) {
      const a = AKK[akkord(s, b)].arp;
      for (let i = 0; i < 8; i++) band.lege(stab(hz(a[muster[i]]), 0.5, 'holz'), zeit(s, b, i / 2) + wackel(5), etwa(i % 4 === 0 ? 1 : 0.68, 0.1), 0.3);
    }
    // Wendung am Kapitelende: vier Töne hinauf ins nächste Kapitel
    for (const s of A.kap) [67, 71, 74, 79].forEach((m, i) => band.lege(stab(hz(m), 0.5, 'holz'), zeit(s, s.n - 1, 2 + i / 2), 0.7 + 0.1 * i, 0.3));
    // Tafel steht still: ein ruhiger Puls, zuletzt vier Töne als Auftakt zum ersten Kapitel
    if (erste && introEnde > A.still + 3) {
      const puls = [64, 67, 72, 67], schritt = A.L0 / 2, auftakt = introEnde - 4 * A.L0 / 8;
      for (let i = 0, t = A.still + 0.9; t < auftakt - schritt * 0.6; i++, t += schritt) band.lege(stab(hz(puls[i % 4]), 0.8, 'holz'), t, 0.5, 0.3);
      [67, 69, 72, 74].forEach((m, i) => band.lege(stab(hz(m), 0.5, 'holz'), auftakt + i * A.L0 / 8, 0.6 + 0.12 * i, 0.3));
    }
  };

  S.lied = band => {       // Melodie: jede zweite Runde der Akkordfolge, damit sie Luft hat
    for (const s of A.kap) if (s.lied) {
      const runden = Math.floor((s.n - 2) / 4);
      for (let r = 0, nr = 0; r < runden; r++) {
        if (runden > 1 && r % 2 === 0 && !(s.nr >= 6)) continue;
        if (s.nr >= 6 && r === 0) continue;
        for (const [tk, sch, len, m] of LIED[s.folge][nr++ % 2]) band.lege(stab(hz(m), Math.min(2.4, len * s.L / 4 + 0.9), 'vibra'), zeit(s, 1 + r * 4 + tk, sch) + wackel(7), etwa(0.9, 0.1), 0.18);
      }
    }
  };

  S.glocken = band => {
    const ton = (t, m, vel, lang = 2.6) => band.lege(stab(hz(m), lang, 'glocke'), t, vel, 0.22);
    [[0.55, 76], [1.0, 79], [1.45, 84]].forEach(([t, m], i) => ton(t, m, 0.6 + 0.12 * i));          // Titel
    const leiter = [72, 74, 76, 79, 81, 84, 88, 91, 93, 96, 98, 100];                                // Tafel: je Punkt ein Ton höher
    A.punkte.forEach((t, i) => ton(t + 0.06, leiter[Math.min(i, leiter.length - 1)], 0.72, 2.2));
    for (const s of A.kap) [[0, 76], [0.5, 79], [1, 84]].forEach(([sch, m], i) => ton(zeit(s, 0, sch), m, 0.7 + 0.1 * i));   // Kapitelkarte
    [72, 76, 79, 84, 88].forEach((m, i) => ton(A.TS + 1.45 + i * 0.09, m, 0.62 + 0.07 * i, 3.6));   // Schluss
  };
  return S;
}

// Pegel je Stimme: „rms“ über die klingenden Stellen oder „spitze“ (in dB), dazu der Anteil, der in den Hall geht
const MISCHUNG = {
  ukulele: { rms: -24.9, hall: 0.22 },
  bass: { rms: -23.9, hall: 0 },
  trommel: { spitze: -11, hall: 0.03 },
  klatschen: { spitze: -13, hall: 0.35 },
  rassel: { spitze: -16, hall: 0.12 },
  flaeche: { rms: -28, hall: 0.3 },
  brechung: { spitze: -15.8, hall: 0.3 },
  lied: { spitze: -12.3, hall: 0.36 },
  glocken: { spitze: -11.3, hall: 0.42 },
};
// Gemessen je Stimme (EBU R 128, vor dem Angleichen der Summe): Ukulele −20,5 · Lied −22,5 · Bass −23 · Trommel −25 ·
// Fläche −26 · Brechung −26,5 · Glocken −26,5 · Klatschen −33 · Rassel −35 LUFS. So trägt die Ukulele, ohne alles zuzudecken.
const ZIEL_LUFS = -18.5, DECKE = dB(-3.5);   // Spitzen zwischen den Abtastwerten liegen bis 2 dB höher

function klingendRms(b) {   // quadratisches Mittel über die Zehntelsekunden, in denen die Stimme wirklich klingt
  const B = SR / 10; const e = [];
  for (let i = 0; i + B <= b.l.length; i += B) { let s = 0; for (let j = i; j < i + B; j++) s += b.l[j] * b.l[j] + b.r[j] * b.r[j]; e.push(s / (2 * B)); }
  const max = Math.max(...e, 1e-12), auf = e.filter(x => x > max * 1e-3);
  return Math.sqrt(auf.reduce((a, x) => a + x, 0) / Math.max(1, auf.length));
}

// Begrenzer mit Vorausschau: nimmt nur einzelne Spitzen zurück, sonst bleibt alles, wie es ist
export function begrenzen(l, r, decke) {
  const B = 48, nb = Math.ceil(l.length / B), sp = new Float32Array(nb);
  for (let k = 0; k < nb; k++) { let p = 0; for (let i = k * B, e = Math.min(l.length, i + B); i < e; i++) p = Math.max(p, Math.abs(l[i]), Math.abs(r[i])); sp[k] = p; }
  const g = new Float32Array(nb + 1); let vor = 1, gedrueckt = 0;
  for (let k = 0; k < nb; k++) {
    let p = 0; for (let j = k; j < Math.min(nb, k + 6); j++) p = Math.max(p, sp[j]);
    const soll = p > decke ? decke / p : 1; vor = soll < vor ? soll : vor + (soll - vor) * 0.012; g[k] = vor; if (soll < 1) gedrueckt++;
  }
  g[nb] = g[nb - 1];
  for (let k = 0; k < nb; k++) for (let i = k * B, e = Math.min(l.length, i + B), j = 0; i < e; i++, j++) { const x = g[k] + (g[k + 1] - g[k]) * j / B; l[i] *= x; r[i] *= x; }
  return gedrueckt / nb;
}

// Lautheit nach EBU R 128 und Spitze, gemessen mit ffmpeg
export function lautheit(datei) {
  const p = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-nostats', '-i', datei, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const t = p.stderr.slice(p.stderr.lastIndexOf('Summary:'));
  const zahl = re => { const m = t.match(re); return m ? Number(m[1]) : null; };
  return { lufs: zahl(/I:\s*(-?[\d.]+) LUFS/), lra: zahl(/LRA:\s*(-?[\d.]+) LU/), spitze: zahl(/Peak:\s*(-?[\d.]+) dBFS/) };
}

// ───────────────────────── Bau ─────────────────────────

export function baueMusik(name, leise, stimmenZeigen) {
  const F = lade(name), A = ablauf(F), N = Math.ceil(A.D * SR);
  const sagen = leise ? () => {} : (...a) => console.log(...a);
  sagen(`Musik: ${A.D.toFixed(1)} s, Grundtempo ${A.bpm} Schläge/min, größte Abweichung je Kapitel ${(A.schlimm * 100).toFixed(1)} %`);
  sagen('  Kapitel: ' + A.kap.map(s => `${s.nr}: ${s.n} Takte zu ${(s.L).toFixed(3)} s (${(240 / s.L).toFixed(1)})`).join(' · '));
  const S = stimmen(A), summe = new Band(N), sende = new Band(N), b = new Band(N);
  for (const [nameSt, fn] of Object.entries(S)) {
    b.leeren(); fn(b);
    const M = MISCHUNG[nameSt], ist = M.rms != null ? klingendRms(b) : Math.max(spitze(b.l), spitze(b.r));
    const g = ist > 0 ? dB(M.rms ?? M.spitze) / ist : 0;
    for (let i = 0; i < N; i++) { const x = b.l[i] * g, y = b.r[i] * g; summe.l[i] += x; summe.r[i] += y; sende.l[i] += x * M.hall; sende.r[i] += y * M.hall; }
    let lu = '';
    if (stimmenZeigen) {   // nur zum Nachsehen: jede Stimme einzeln (ohne Hall) als Datei und ihre Lautheit
      const e = new Band(N); for (let i = 0; i < N; i++) { e.l[i] = b.l[i] * g; e.r[i] = b.r[i] * g; }
      const d = path.join(F.ROH, `stimme-${nameSt}.wav`); wavSchreiben(d, e.l, e.r); lu = ` → ${lautheit(d).lufs} LUFS`;
    }
    sagen(`  ${nameSt.padEnd(10)} ${M.rms != null ? 'rms' : 'spitze'} ${(M.rms ?? M.spitze).toFixed(1)} dB${lu}`);
  }
  const [wl, wr] = hall(sende.l, sende.r);
  for (let i = 0; i < N; i++) { summe.l[i] += wl[i]; summe.r[i] += wr[i]; }
  biquad(summe.l, 'hoch', 32, 0.707); biquad(summe.r, 'hoch', 32, 0.707);
  // Ein- und Ausblende
  const ein = Math.round(0.35 * SR), aus = Math.round(1.6 * SR);
  for (let i = 0; i < ein; i++) { const h = i / ein; summe.l[i] *= h; summe.r[i] *= h; }
  for (let i = 0; i < aus; i++) { const h = 0.5 + 0.5 * Math.cos(Math.PI * i / aus), j = N - aus + i; summe.l[j] *= h; summe.r[j] *= h; }
  // Lautheit: erst messen, dann auf das Ziel bringen; einzelne Spitzen nimmt der Begrenzer zurück
  const ziel = path.join(F.ROH, 'musik.wav');
  begrenzen(summe.l, summe.r, 0.98); wavSchreiben(ziel, summe.l, summe.r);
  const m1 = lautheit(ziel), g = dB(ZIEL_LUFS - m1.lufs);
  for (let i = 0; i < N; i++) { summe.l[i] *= g; summe.r[i] *= g; }
  const anteil = begrenzen(summe.l, summe.r, DECKE);
  wavSchreiben(ziel, summe.l, summe.r);
  const m2 = lautheit(ziel);
  sagen(`  Lautheit ${m2.lufs} LUFS (Ziel ${ZIEL_LUFS}), Spanne ${m2.lra} LU, Spitze ${m2.spitze} dBFS, Begrenzer greift in ${(anteil * 100).toFixed(2)} % der Zeit`);
  return { datei: ziel, l: summe.l, r: summe.r, ablauf: A, mess: m2 };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) baueMusik(process.argv.slice(2).find(a => !a.startsWith('--')) || 'quer', false, process.argv.includes('--stimmen'));
