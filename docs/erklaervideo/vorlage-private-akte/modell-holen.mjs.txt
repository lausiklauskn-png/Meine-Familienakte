// Holt die echten Dateien des Sprachmodells für die Suche nach Bedeutung nach _roh/modell (README: Was gestellt ist).
// Im Film lädt die App sie von dieser Kopie statt aus dem Netz: der Test-Browser hat kein Netz, und die zwei Adressen,
// von denen die App die Rechen-Bibliothek holt (jsDelivr, unpkg), waren aus der Bau-Umgebung nicht erreichbar.
//
//   node docs/erklaervideo/modell-holen.mjs
//
//   modell/       Xenova/multilingual-e5-small: zuerst von family-projekt.de (die erste Quelle der App), sonst Hugging Face
//   bibliothek/   @xenova/transformers aus dem Paket bei registry.npmjs.org (dieselben Dateien, die jsDelivr ausliefert)
// Jede Datei wird gegen den Fingerabdruck geprüft, den die App selbst führt (meaning-models.json im Klon der Familienakte).
// Die App prüft beim Laden noch einmal. Geladen wird mit curl (es kennt den Proxy der Umgebung).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url)), WURZEL = path.resolve(HIER, '../..');
const ZIEL = path.resolve(process.env.MODELL || path.join(HIER, '_roh', 'modell'));
const PINS = JSON.parse(fs.readFileSync(path.join(WURZEL, 'klone/familienakte/public/native/meaning-models.json'), 'utf8'));
const sha256 = d => crypto.createHash('sha256').update(fs.readFileSync(d)).digest('hex');
const hole = (adr, ziel) => { fs.mkdirSync(path.dirname(ziel), { recursive: true }); execFileSync('curl', ['-sS', '-L', '--fail', '--max-time', '900', '-o', ziel, adr], { stdio: 'inherit' }); };

// 1 · Modell (kleine Stufe)
const m = PINS.models.klein;
for (const [datei, soll] of Object.entries(m.files)) {
  const ziel = path.join(ZIEL, 'modell', datei);
  if (fs.existsSync(ziel) && sha256(ziel) === soll) { console.log('✓ schon da: ' + datei); continue; }
  let ok = false;
  for (const muster of PINS.download.model) {
    const adr = muster.replace('{id}', m.id).replace('{revision}', m.revision).replace('{file}', datei);
    try { hole(adr, ziel); if (sha256(ziel) === soll) { console.log(`✓ ${datei} von ${new URL(adr).host}`); ok = true; break; } console.log(`✗ ${datei} von ${new URL(adr).host}: Fingerabdruck stimmt nicht`); }
    catch { console.log(`✗ ${datei} von ${new URL(adr).host}: nicht erreichbar`); }
  }
  if (!ok) { console.error('Modell nicht vollständig: ' + datei); process.exit(1); }
}

// 2 · Bibliothek: das Paket von npm, geprüft gegen die Prüfsumme aus den Pins, daraus die drei Dateien
const lib = PINS.library, paket = path.join(ZIEL, 'paket.tgz');
const fehlt = Object.entries(lib.files).filter(([datei, soll]) => { const z = path.join(ZIEL, 'bibliothek', datei); return !fs.existsSync(z) || sha256(z) !== soll; });
if (fehlt.length) {
  hole(lib.tarball, paket);
  const ist = 'sha512-' + crypto.createHash('sha512').update(fs.readFileSync(paket)).digest('base64');
  if (ist !== lib.integrity) { console.error('Paket der Bibliothek: Prüfsumme stimmt nicht'); process.exit(1); }
  fs.mkdirSync(path.join(ZIEL, 'bibliothek'), { recursive: true });
  execFileSync('tar', ['-xzf', paket, '-C', path.join(ZIEL, 'bibliothek'), '--strip-components=2', ...Object.keys(lib.files).map(f => 'package/dist/' + f)]);
  fs.rmSync(paket);
}
for (const [datei, soll] of Object.entries(lib.files)) { if (sha256(path.join(ZIEL, 'bibliothek', datei)) !== soll) { console.error('Bibliothek: Fingerabdruck stimmt nicht: ' + datei); process.exit(1); } console.log('✓ ' + datei); }
console.log('Sprachmodell liegt in ' + ZIEL);
