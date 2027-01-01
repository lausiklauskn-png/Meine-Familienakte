// Setzt die Aufnahme zum Film zusammen: Einzelbilder mit ihren echten Zeitstempeln → gleichmäßige 30 Bilder/s,
// darunter die Musik (stuecke.mjs, Plan in film.mjs) und an jedem Tipp ein kurzes „Tock“. Drei Fassungen, jede
// direkt aus den Bildern gerechnet: 1080p, 720p, 480p — H.264 High, yuv420p, +faststart, AAC. Dazu die Kapitelliste.
//
//   MUSIK_ORDNER=/pfad node docs/erklaervideo/schnitt.mjs [quer] [--nur=720,480] [--musik-alt] [--ohne-musik] [--nur-ton]
//
//   MUSIK_ORDNER   Ordner mit den Musikstücken (sie liegen nicht im Depot, siehe README: Musik)
//   --musik-alt    nimmt _roh/<name>/musik.wav, wie sie daliegt (sonst wird sie neu gemischt)
//   --ohne-musik   nur die Tipp-Geräusche (zum schnellen Ansehen)
//   --nur-ton      Bild der vorhandenen Fassungen behalten, nur den Ton neu hineinlegen
//
// Ergebnis in _roh/<name>/: <Kennung aus film.mjs>-1080p.mp4, …-720p.mp4, …-480p.mp4, kapitel.json, film.json,
// dazu die Spuren einzeln: musik.wav (nur Musik), klicks.wav (nur Tipp-Geräusche), ton.wav (beides, wie im Film).
// ffmpeg: das des Systems (libx264 + aac); FFMPEG=… für ein anderes.
// Ton: AAC ohne Rauschersatz (-aac_pns 0). Mit ihm schwang der Encoder bei 80 kbit/s an den Tipps bis +1,2 dBFS über (gemessen).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { lade } from './zeiten.mjs';
import { SR, tock, wavSchreiben, wavLesen, begrenzen, lautheit } from './ton.mjs';
import { baueStuecke } from './stuecke.mjs';
import { KAPITEL } from './drehbuch.mjs';
import * as FILM from './film.mjs';
const KENNUNG = FILM.KENNUNG, CRF_PLUS = FILM.CRF_PLUS || 0;   // CRF_PLUS: Zuschlag je Film, wenn der Platz auf der Videoseite es verlangt
const CRF = FILM.CRF || {};               // CRF je Fassung, wenn ein Film andere Werte braucht als unten: { 1080: …, 720: …, 480: … }
const SCHAERFEN = FILM.SCHAERFEN || 0;    // leichtes Nachschärfen der verkleinerten Fassungen (720p, 480p): Stärke für unsharp, 0 = aus
const TON_RATE = FILM.TON || {};         // Datenrate des Tons je Fassung, wenn ein Film andere Werte braucht als unten: { 480: '88k' }

const NAME = process.argv.slice(2).find(a => !a.startsWith('--')) || 'quer';
const schalter = n => process.argv.includes('--' + n);
const wert = n => (process.argv.find(a => a.startsWith('--' + n + '=')) || '').split('=')[1];
const FF = process.env.FFMPEG || 'ffmpeg', FP = process.env.FFPROBE || 'ffprobe';

// Level: 1080p30 passt in 4.0; 720p30 und 854×480 bei 30 Bildern/s brauchen 3.1 (3.0 reicht für 854 breit nicht).
// refs 4: so viele Bezugsbilder erlaubt Level 4.0 bei 1080p. crf und Ton je Fassung so, dass der Platz auf der
// Videoseite reicht (siehe README: Größen).
const FASSUNGEN = {
  1080: { w: 1920, h: 1080, level: '4.0', crf: 24, maxrate: '5000k', bufsize: '10000k', ton: '112k' },
  720: { w: 1280, h: 720, level: '3.1', crf: 23.5, maxrate: '2500k', bufsize: '5000k', ton: '96k' },
  480: { w: 854, h: 480, level: '3.1', crf: 24, maxrate: '1200k', bufsize: '2400k', ton: '80k' },
};
// Während einer Kamerafahrt (Heranzoomen, Zurückfahren: je 1,1 s, jedes Bild ganz neu) braucht x264 sonst fast die
// Hälfte aller Daten. Dort darf es sparen (Vorgabe: halbe Datenrate; je Film anders mit FAHRT_SPAREN in film.mjs): in der
// Bewegung sieht man es kaum, und sobald das Bild steht, rechnet es die folgenden Bilder wieder auf volle Güte.
const FAHRT_SPAREN = FILM.FAHRT_SPAREN ?? 0.5;
const NUR = (wert('nur') || '1080,720,480').split(',').map(Number).filter(x => FASSUNGEN[x]);

const F = lade(NAME), { ROH, Z, v, dauer } = F, b = Z.bilder;

// 1 · Bildfolge mit echten Dauern (concat-Liste); Bilder in einem herausgeschnittenen Stück fallen weg
const liste = [], drin = b.filter(x => !F.imSchnitt(x.t));
for (let i = 0; i < drin.length; i++) {
  const d = i + 1 < drin.length ? v(drin[i + 1].t) - v(drin[i].t) : Math.max(0.04, dauer - v(drin[i].t));   // das letzte Bild steht bis zum Ende
  liste.push(`file '${path.join(ROH, 'bilder', drin[i].datei)}'`, `duration ${Math.max(0.001, d).toFixed(4)}`);
}
liste.push(`file '${path.join(ROH, 'bilder', drin[drin.length - 1].datei)}'`);
fs.writeFileSync(path.join(ROH, 'liste.txt'), liste.join('\n'));

// 2 · Kapitel für die Kapitelleiste des Abspielers (Videoseite, tools/video-aufnehmen.mjs --kapitel): je Kapitel
// { id, t, titel }. id ist die feste Kennung für Sprungadressen und bleibt bei einem Neuschnitt gleich.
// t ist die Sekunde, in der das Schild des Kapitels ganz dasteht: Titel = erstes Bild · Überblick = der erste Punkt
// der Eröffnung (Marke „ueberblick“; bei der älteren Eröffnung als Tafel: sie wischt 0,7 s herein, 0,5 s später kommt
// Punkt 1) · Kapitel n = die Kapitelkarte (Wisch 0,7 s, dann 0,5 s, dann die Marke) · Schluss = die Schlusskarte
// (Marke, dann 0,7 s Iris). Dazu eine kleine Reserve, damit der Sprung sicher hinter dem letzten Bild des Übergangs
// landet (KARTE_RESERVE in film.mjs, sonst 0,1 s).
const sek = x => Math.round(x * 10) / 10, RESERVE = FILM.KARTE_RESERVE ?? 0.1;
const kennung = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const kapitel = [{ id: 'titel', t: 0, titel: 'Titel' }];
{
  const u = F.marke('ueberblick'), p1 = F.marke('punkt:1');
  if (u != null) kapitel.push({ id: kennung(KAPITEL[0]), t: sek(u + RESERVE), titel: KAPITEL[0] });
  else if (p1 != null) kapitel.push({ id: kennung(KAPITEL[0]), t: sek(p1 - 0.5 + RESERVE), titel: KAPITEL[0] });
  KAPITEL.forEach((titel, i) => { const m = i ? F.marke('kapitel:' + i) : null; if (m != null) kapitel.push({ id: FILM.KENNUNGEN?.[titel] || kennung(titel), t: sek(m - 0.5 + RESERVE), titel }); });
  const e = F.marke('schluss'); if (e != null) kapitel.push({ id: 'schluss', t: sek(e + 0.7 + RESERVE), titel: 'Schluss' });
}
fs.writeFileSync(path.join(ROH, 'kapitel.json'), JSON.stringify(kapitel));

// 2b · Kamerafahrten als Zonen für x264 (Bildnummern bei 30 Bildern/s)
const zonen = [];
{ let an = null;
  for (const m of F.marken) {
    if (m.n === 'zoom:an' || m.n === 'zoom:ab') an = m.t;
    else if ((m.n === 'zoom:da' || m.n === 'zoom:weg') && an != null) { const a = Math.max(0, Math.round(an * 30)), e = Math.round(m.t * 30) + 2; if (e > a && (!zonen.length || a > zonen[zonen.length - 1][1])) zonen.push([a, e]); an = null; }
  } }
const X264 = zonen.length ? ['-x264-params', 'zones=' + zonen.map(([a, e]) => `${a},${e},b=${FAHRT_SPAREN}`).join('/')] : [];

// 3 · Ton: Musik und Tipp-Geräusche, zusammen in eine WAV-Datei
const N = Math.ceil(dauer * SR);
let l = new Float32Array(N), r = new Float32Array(N), musikMess = null;
if (!schalter('ohne-musik')) {
  const alt = path.join(ROH, 'musik.wav');
  const m = schalter('musik-alt') && fs.existsSync(alt) ? wavLesen(alt) : baueStuecke(NAME);
  l.set(m.l.subarray(0, N)); r.set(m.r.subarray(0, N)); musikMess = m.mess || null;
}
// Tipp-Geräusche: als eigene Spur (klicks.wav) und in den Filmton. Lautstärke wie beim Erklärvideo von Workflow PDF Pro
// (0,9 über der Musik); der Begrenzer nimmt Musik und Tipp an diesen Stellen kurz zurück, so bleibt der Tipp deutlich.
const T = tock(), TOCK_LAUT = 0.9, kl = new Float32Array(N);
for (const k of F.klicks) { const a = Math.round(k * SR); for (let i = 0; i < T.length && a + i < N; i++) kl[a + i] += T[i] * TOCK_LAUT; }
wavSchreiben(path.join(ROH, 'klicks.wav'), kl, kl);
for (let i = 0; i < N; i++) { l[i] += kl[i]; r[i] += kl[i]; }
const begrenzt = begrenzen(l, r, 10 ** (-4 / 20));   // AAC schwingt an den Tipps bis 3 dB über: so bleibt die Spitze im Film unter −1 dBFS
const TON = path.join(ROH, 'ton.wav'); wavSchreiben(TON, l, r);
const laut = lautheit(TON);
console.log(`Ton: ${F.klicks.length} Tipps, Lautheit ${laut.lufs} LUFS, Spitze ${laut.spitze} dBFS, Begrenzer greift in ${(begrenzt * 100).toFixed(2)} % der Zeit`);

// 4 · Die Fassungen. Farben: die Bilder sind JPEG (voller Bereich, BT.601) → Film BT.709, begrenzter Bereich, so beschriftet.
const sonde = datei => JSON.parse(execFileSync(FP, ['-v', 'error', '-show_entries', 'format=duration,size,bit_rate:stream=codec_name,profile,level,pix_fmt,width,height,r_frame_rate,avg_frame_rate,bit_rate,refs,has_b_frames,sample_rate,channels,color_space,color_range,nb_frames', '-of', 'json', datei], { encoding: 'utf8' }));
const film = { fassung: F.fassung, dauer: +dauer.toFixed(2), tipps: F.klicks.length, kamerafahrten: zonen.length, ton: laut, kapitel, dateien: {} };
for (const q of NUR) {
  const P = FASSUNGEN[q], aus = path.join(ROH, `${KENNUNG}-${q}p.mp4`);
  const filter = `[0:v]fps=30,scale=${P.w}:${P.h}:flags=lanczos+accurate_rnd+full_chroma_int:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p${SCHAERFEN && q < 1080 ? `,unsharp=3:3:${SCHAERFEN}:3:3:0` : ''},setsar=1[v]`;
  const t0 = Date.now();
  // --nur-ton: das Bild bleibt, wie es ist (unverändert kopiert), nur der Ton kommt neu hinein
  const nurTon = schalter('nur-ton') && fs.existsSync(aus), alt = aus + '.alt.mp4';
  const tonRate = TON_RATE[q] || P.ton;
  if (nurTon) fs.renameSync(aus, alt);
  const lauf = nurTon ? spawnSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-i', alt, '-i', TON, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    '-c:a', 'aac', '-aac_pns', '0', '-b:a', tonRate, '-ar', String(SR), '-ac', '2', '-movflags', '+faststart', '-t', dauer.toFixed(3), aus], { stdio: 'inherit' })
  : spawnSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(ROH, 'liste.txt'), '-i', TON,
    '-filter_complex', filter, '-map', '[v]', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-profile:v', 'high', '-level:v', P.level, '-refs', '4', '-crf', String((CRF[q] ?? P.crf) + CRF_PLUS),
    '-maxrate', P.maxrate, '-bufsize', P.bufsize, ...X264, '-force_key_frames', kapitel.map(k => k.t.toFixed(3)).join(','),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-aac_pns', '0', '-b:a', tonRate, '-ar', String(SR), '-ac', '2', '-movflags', '+faststart', '-t', dauer.toFixed(3), aus], { stdio: 'inherit' });
  if (lauf.status !== 0) { console.error('ffmpeg ist gescheitert: ' + q + 'p'); process.exit(1); }
  if (nurTon) fs.rmSync(alt);
  const s = sonde(aus), vs = s.streams.find(x => x.codec_name === 'h264'), as = s.streams.find(x => x.codec_name === 'aac');
  film.dateien[q] = { datei: path.basename(aus), bytes: +s.format.size, mb: +(s.format.size / 1e6).toFixed(2), dauer: +(+s.format.duration).toFixed(2), bild: `${vs.width}×${vs.height}`, profil: vs.profile, level: vs.level / 10, pix: vs.pix_fmt, bilderProS: vs.r_frame_rate, refs: vs.refs, kbitBild: Math.round(vs.bit_rate / 1000), kbitTon: Math.round(as.bit_rate / 1000), farbe: `${vs.color_space}/${vs.color_range}` };
  const d = film.dateien[q];
  console.log(`${d.datei}: ${d.dauer} s, ${d.mb} MB, ${d.bild}, ${d.profil} ${d.level}, ${d.pix}, ${d.bilderProS}, Bild ${d.kbitBild} kbit/s, Ton ${d.kbitTon} kbit/s, ${d.farbe} (${((Date.now() - t0) / 1000).toFixed(0)} s gerechnet)`);
}
if (musikMess) film.musik = musikMess;
fs.writeFileSync(path.join(ROH, 'film.json'), JSON.stringify(film, null, 1));
const summe = Object.values(film.dateien).reduce((a, d) => a + d.bytes, 0);
console.log(`Zusammen ${(summe / 1e6).toFixed(1)} MB · Kapitel: ${kapitel.map(k => `${k.t} ${k.titel}`).join(' · ')}`);
