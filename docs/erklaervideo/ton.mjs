// Kleine Ton-Werkzeuge ohne fremde Pakete: WAV lesen und schreiben (24 Bit, Stereo), das Tipp-Geräusch,
// ein Begrenzer und die Lautheitsmessung (über ffmpeg). Benutzt von stuecke.mjs und schnitt.mjs.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

export const SR = 48000;

// Fester Zufall (gleiche Saat = gleiche Musik, Byte für Byte)
export function zufall(saat) {
  let s = saat >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function wavSchreiben(datei, l, r) {
  const n = l.length, kopf = 44, buf = Buffer.alloc(kopf + n * 6);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 6, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 6, 28);
  buf.writeUInt16LE(6, 32); buf.writeUInt16LE(24, 34); buf.write('data', 36); buf.writeUInt32LE(n * 6, 40);
  let o = kopf;
  for (let i = 0; i < n; i++) {
    for (const x of [l[i], r[i]]) {
      let v = Math.round(Math.max(-1, Math.min(1, x)) * 8388607); if (v < 0) v += 16777216;
      buf[o] = v & 255; buf[o + 1] = (v >> 8) & 255; buf[o + 2] = (v >> 16) & 255; o += 3;
    }
  }
  fs.writeFileSync(datei, buf);
}

export function wavLesen(datei) {
  const buf = fs.readFileSync(datei);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('kein WAV: ' + datei);
  let o = 12, fmt = null, daten = null;
  while (o + 8 <= buf.length) {
    const id = buf.toString('ascii', o, o + 4), lang = buf.readUInt32LE(o + 4);
    if (id === 'fmt ') fmt = { kan: buf.readUInt16LE(o + 10), rate: buf.readUInt32LE(o + 12), bits: buf.readUInt16LE(o + 22) };
    if (id === 'data') { daten = buf.subarray(o + 8, Math.min(buf.length, o + 8 + lang)); break; }
    o += 8 + lang + (lang & 1);
  }
  if (!fmt || !daten || fmt.kan !== 2 || fmt.bits !== 24 || fmt.rate !== SR) throw new Error('erwartet: 48 kHz, Stereo, 24 Bit — ' + datei);
  const n = Math.floor(daten.length / 6), l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 6) {
    let a = daten[p] | (daten[p + 1] << 8) | (daten[p + 2] << 16); if (a & 0x800000) a -= 16777216;
    let b = daten[p + 3] | (daten[p + 4] << 8) | (daten[p + 5] << 16); if (b & 0x800000) b -= 16777216;
    l[i] = a / 8388607; r[i] = b / 8388607;
  }
  return { l, r };
}

// Tipp-Geräusch: kurzer Holz-„Tock“, selbst erzeugt (wie in den Vorbildern: zwei Töne und etwas Rauschen)
export function tock() {
  const n = Math.round(SR * 0.075), aus = new Float32Array(n), rnd = zufall(7);
  for (let i = 0; i < n; i++) {
    const t = i / SR, huell = Math.exp(-t * 90) * Math.min(1, i / 24);
    aus[i] = (Math.sin(2 * Math.PI * 1650 * t) * 0.55 + Math.sin(2 * Math.PI * 820 * t) * 0.35 + (rnd() * 2 - 1) * 0.25 * Math.exp(-t * 400)) * huell;
  }
  return aus;
}

// Begrenzer: hält die Spitzen unter `decke` (0…1). Er sieht 6 ms voraus, nimmt sofort zurück und lässt langsam
// wieder los. Gibt den Anteil der Zeit zurück, in dem er greift.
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

// Lautheit nach EBU R 128 (ffmpeg): ganze Datei oder ein Stück daraus (von, dauer in Sekunden)
export function lautheit(datei, von, dauer) {
  const stueck = von != null ? ['-ss', String(von), '-t', String(dauer)] : [];
  const p = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-nostats', ...stueck, '-i', datei, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const t = p.stderr.slice(p.stderr.lastIndexOf('Summary:'));
  const zahl = re => { const m = t.match(re); return m ? Number(m[1]) : null; };
  return { lufs: zahl(/I:\s*(-?[\d.]+) LUFS/), lra: zahl(/LRA:\s*(-?[\d.]+) LU/), spitze: zahl(/Peak:\s*(-?[\d.]+) dBFS/) };
}
