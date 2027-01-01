// Erklärvideo Private Akte (Klaus 2027-01-01: „mit dem Finger, mit dem Erklären … am Anfang die Sequenz, was kann dieses Tool?“).
// Die ECHTE App läuft auf der Bühne (buehne.html): das Web-Paket der Pro-Akte, gebaut mit tools/native/web-paket.mjs wie für
// Windows. Die Hand fährt zu echten Knöpfen, jeder Tipp ist ein echter Mausklick. Alle Unterlagen sind erfunden
// (beispiel-bauen.mjs). Aufbau und Werkzeuge nach dem Vorbild Workflow-PDF-Pro docs/erklaervideo (Sitzung V2).
//
//   node docs/erklaervideo/beispiel-bauen.mjs             einmal: erfundene Briefe und Bon nach _roh/beispiel
//   node docs/erklaervideo/aufnahme.mjs                   ganzes Video (baut _roh/www, wenn es fehlt; --bau baut neu)
//   node docs/erklaervideo/aufnahme.mjs --nur=a,b         einzelne Szenen
//   node docs/erklaervideo/aufnahme.mjs --dev [--nur=…]   ohne Aufnahme: Standbild bei jedem Bandtext (zum Bauen)
// Danach: MUSIK_ORDNER=… node docs/erklaervideo/schnitt.mjs quer
//
// Drei Dinge gibt es im Test-Browser nicht; sie sind für den Film gestellt (README: Was gestellt ist):
//   MODELL=<Ordner>   die echten Dateien des Sprachmodells für die Suche nach Bedeutung, vorab geladen (modell-holen.mjs).
//                     Die App lädt sie im Film von dieser Kopie statt aus dem Netz und prüft sie wie immer; gerechnet wird echt.
//   Spracherkennung   der Browser hat keine: was „gesprochen“ wird, gibt das Drehbuch vor (S.sag).
//   POSTFACH=<Ordner> die App-Seite von Private Brain Pro, wie sie in der Android-App steckt (tools/native/brain-web.mjs).
//                     Das Postfach braucht das Gerät; Konten und Mails sind erfunden (postfach.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { starteServer } from './server.mjs';
import { bauen } from '../../tools/native/web-paket.mjs';
import { postfachStellen } from './postfach.mjs';
import * as FILM from './film.mjs';
// Dauer einer Kamerafahrt: FAHRT in film.mjs (Sekunden, sonst 1,1); 50 ms dazu, bis das Bild sicher steht.
const FAHRT = FILM.FAHRT ?? 1.1, FAHRT_MS = Math.round(FAHRT * 1000) + 50;

const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = path.dirname(fileURLToPath(import.meta.url));
const WURZEL = path.resolve(HIER, '../..');
const APP = path.resolve(process.env.APP || path.join(HIER, '_roh', 'www'));
const BEISPIEL = path.join(HIER, '_roh', 'beispiel');
const MODELL = path.resolve(process.env.MODELL || path.join(HIER, '_roh', 'modell'));
const POSTFACH = path.resolve(process.env.POSTFACH || path.join(HIER, '_roh', 'postfach'));
const dev = process.argv.includes('--dev');
const NUR = (process.argv.find(a => a.startsWith('--nur=')) || '').slice(6).split(',').filter(Boolean);
const NAME = dev ? 'dev' : NUR.length ? 'probe' : 'quer';
const W = 1920, H = 1080;
const ZIEL = path.join(HIER, '_roh', NAME);
// Die Uhr der App steht für die Aufnahme auf Donnerstag, 14.01.2027, 10:12 Uhr: Fristen und Bon liegen dann im laufenden
// Monat, und der Film lässt sich an jedem Tag gleich neu drehen. Die Zeit läuft echt weiter (fester Versatz).
const UHR = new Date('2027-01-14T10:12:00+01:00').getTime();

if (!fs.existsSync(path.join(APP, 'index.html')) || process.argv.includes('--bau')) bauen(APP, { android: false });
if (!fs.existsSync(path.join(BEISPIEL, 'liste.json'))) { console.error('Erst: node docs/erklaervideo/beispiel-bauen.mjs'); process.exit(2); }
const FASSUNG = (/app\.js\?v=([\d.]+)/.exec(fs.readFileSync(path.join(APP, 'index.html'), 'utf8')) || [])[1] || '';
const LISTE = JSON.parse(fs.readFileSync(path.join(BEISPIEL, 'liste.json'), 'utf8'));
if (!dev) fs.rmSync(ZIEL, { recursive: true, force: true }); fs.mkdirSync(path.join(ZIEL, 'bilder'), { recursive: true });

const { srv, url } = await starteServer(HIER, APP, { '/modell/': MODELL });
const browser = await chromium.launch({ executablePath: process.env.PA_CHROMIUM || undefined, env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' },   // Datumsfelder als TT.MM.JJJJ
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
await ctx.route('**/*', r => r.request().url().startsWith(url) ? r.continue() : r.abort());   // nichts geht ins Netz
// Sprachmodell der Suche nach Bedeutung: die App fragt ihre festen Adressen (zuerst family-projekt.de, die Bibliothek bei
// jsDelivr). Im Film kommen dieselben Dateien von der vorab geladenen Kopie (MODELL), die große Datei gebremst, damit der
// Ladebalken der App zu lesen ist. Die App prüft jede Datei an ihrem Fingerabdruck; stimmt er nicht, gilt nichts als geladen.
const mitModell = fs.existsSync(path.join(MODELL, 'modell', 'onnx', 'model_quantized.onnx')) && fs.existsSync(path.join(MODELL, 'bibliothek', 'transformers.min.js'));
if (mitModell) await ctx.addInitScript(tempo => {
  if (!location.pathname.startsWith('/app/') || location.pathname.includes('/klone/')) return;
  const WEGE = [[/^https:\/\/family-projekt\.de\/models\/Xenova\/multilingual-e5-small\/(.+)$/, 'modell'], [/^https:\/\/cdn\.jsdelivr\.net\/npm\/@xenova\/transformers@2\.17\.2\/dist\/(.+)$/, 'bibliothek']];
  const echt = window.fetch.bind(window);
  window.fetch = (u, o) => {
    const adr = String((u && u.url) || u).split('?')[0], w = WEGE.find(([re]) => re.test(adr));
    if (!w) return echt(u, o);
    const datei = w[0].exec(adr)[1];
    return echt(`/modell/${w[1]}/${datei}${/\.onnx$/.test(datei) ? '?tempo=' + tempo : ''}`, { cache: 'no-store' });
  };
}, dev ? 4e8 : 24e6);
// Postfach: Private Brain Pro läuft in der Android-App als App-Seite im Rahmen der Akte. Das Web-Paket für den Film trägt
// die Web-Seite; nur für diese Adressen kommt darum die gebaute App-Seite (wie tools/native/web-paket.mjs --android sie einsetzt).
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp', wasm: 'application/wasm', woff2: 'font/woff2', ico: 'image/x-icon', mp4: 'video/mp4', txt: 'text/plain; charset=utf-8' };
const mitPostfach = fs.existsSync(path.join(POSTFACH, 'index.html'));
if (mitPostfach) await ctx.route(`${url}/app/klone/privat-brain-pro/**`, async r => {
  let rel = decodeURIComponent(new URL(r.request().url()).pathname.replace('/app/klone/privat-brain-pro/', '')) || 'index.html'; if (rel.endsWith('/')) rel += 'index.html';
  const datei = path.join(POSTFACH, rel);
  if (!datei.startsWith(POSTFACH) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) return r.fulfill({ status: 404, body: 'fehlt' });
  await r.fulfill({ status: 200, contentType: MIME[datei.split('.').pop().toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(datei) });
});
// Zwei Dateien prüfen, ob sie im obersten Fenster laufen (Co-Pilot, Spracherkennung). Auf der Bühne läuft die App in einem
// Rahmen; nur für die Aufnahme fällt diese eine Bedingung weg. Das Paket selbst bleibt unverändert.
const ohneBedingung = async (datei, alt, neu) => ctx.route(`**/app/${datei}*`, async r => {
  const q = fs.readFileSync(path.join(APP, datei), 'utf8'); if (!q.includes(alt)) throw new Error(`${datei}: Bedingung für den Rahmen nicht gefunden`);
  await r.fulfill({ contentType: 'text/javascript', body: q.replace(alt, neu) }); });
await ohneBedingung('copilot.js', '|| window !== window.top', '');
await ohneBedingung('sprache.js', 'window === window.top && ', '');
// Uhr, Ordnerwahl und Platz: nur in den Rahmen der App
await ctx.addInitScript(`if (location.pathname.startsWith('/app/')) {
  const D = Date, v = ${UHR} - D.now();   // __zurueck (ms): nur beim Vorbereiten, damit ältere Unterlagen auch früher abgelegt sind
  class Datum extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + v - (window.__zurueck || 0)); } static now() { return D.now() + v - (window.__zurueck || 0); } }
  window.Date = Datum;
  // Ordnerwahl für die Sicherung: im Film gibt es kein Fenster des Systems. Gewählt ist ein Ordner im Speicher des Browsers.
  window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('SD-Karte', { create: true });
  const platz = navigator.storage.estimate.bind(navigator.storage); navigator.storage.estimate = async () => ({ ...(await platz()), quota: 5e10 });
}`);
// Spracherkennung gibt es im Test-Browser nicht (wie im Erklärvideo von Workflow PDF Pro): das Mikrofon der App bekommt
// eine gestellte Erkennung, das Drehbuch gibt vor, was „gesprochen“ wird (S.sag). Die Anzeige der App ist echt.
await ctx.addInitScript(() => {
  if (!location.pathname.startsWith('/app/') || location.pathname.includes('/klone/')) return;
  window.__rec = [];
  class Erk { constructor() { window.__rec.push(this); } start() { setTimeout(() => this.onstart && this.onstart({}), 10); } stop() { setTimeout(() => this.onend && this.onend({}), 20); } abort() { setTimeout(() => this.onend && this.onend({}), 20); } }
  window.SpeechRecognition = Erk; window.webkitSpeechRecognition = Erk;
  window.__sag = (t, fertig) => { const r = window.__rec[window.__rec.length - 1]; if (!r || !r.onresult) return false; const a = [{ transcript: t, confidence: 0.9 }]; a.isFinal = !!fertig; r.onresult({ resultIndex: 0, results: [a] }); return true; };
  window.__ereignis = n => { const r = window.__rec[window.__rec.length - 1]; r && r['on' + n] && r['on' + n]({}); };
});
const ANHANG = 'Nebenkostenabrechnung-2026.pdf';   // hängt an einer der erfundenen Mails
if (mitPostfach) await ctx.addInitScript(postfachStellen, { anhang: fs.existsSync(path.join(BEISPIEL, ANHANG)) ? { name: ANHANG, b64: fs.readFileSync(path.join(BEISPIEL, ANHANG)).toString('base64') } : null });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('  [Seitenfehler]', String(e).slice(0, 240)));
page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::ERR/.test(m.text())) console.log('  [Konsole]', m.text().slice(0, 240)); });
page.on('dialog', d => { console.log('  [Dialog]', d.message().slice(0, 160)); d.accept().catch(() => {}); });
await page.goto(`${url}/buehne.html?w=${W}&h=${H}&aw=1024&ah=640&z=1.25${dev ? '&schnell=1' : '&fahrt=' + FAHRT}`);
await page.waitForFunction(() => window.__bereit);
const appLaden = async () => {
  await page.evaluate(u => B.laden(u), `${url}/app/index.html`);
  const f = page.frames().find(f => /\/app\/index\.html/.test(f.url()));
  await f.waitForFunction(() => document.querySelector('#echt')?.dataset.bereit === '1' && window.PrivateAkteTresor, null, { timeout: 90000 });
  return f;
};
let app = await appLaden();

// ── Werkzeuge ──
const inApp = (fn, arg) => app.evaluate(([fn, arg]) => (0, eval)('(' + fn + ')')(arg), [String(fn), arg]);
const datei = n => ({ name: n, b64: fs.readFileSync(path.join(BEISPIEL, n)).toString('base64') });
let szeneJetzt = '', bildNr = 0;
const warte = ms => page.waitForTimeout(dev ? Math.min(ms, 300) : ms);
const fest = ms => page.waitForTimeout(ms);   // Wartezeit, die auch beim Bauen gilt (die App braucht sie)
const foto = async n => { if (dev) { await page.waitForTimeout(450); await page.screenshot({ path: path.join(ZIEL, `${szeneJetzt}-${String(++bildNr).padStart(2, '0')}${n ? '-' + n : ''}.jpg`), type: 'jpeg', quality: 72 }); } };
const text = async html => { await foto(); await page.evaluate(h => B.text(h), html); };
const kapitel = (n, t) => page.evaluate(([n, t]) => B.kapitel(n, t), [n, t]);
const rect = (sel, rahmen) => page.evaluate(([s, r]) => B.rect(s, r), [sel, rahmen]);
// Rahmen IN der App (Kalender, Werkzeuge): sel = Selektor des iframes im Dokument der App → { sel, frame } für tippe/zeige/knopf
async function rahmen(sel, ms = 30000) { const h = await app.waitForSelector(sel, { timeout: ms }); return { sel, frame: await h.contentFrame() }; }
// Zeitmarke für den Schnitt (Kapitelanfang, stille Tafel)
const marke = n => page.evaluate(n => { (window.__marken ||= []).push({ n, t: performance.now() }); }, n);
// Wartezeit, die nicht in den Film kommt (das Gerät rechnet): das Stück zwischen Anfang und Ende fällt beim Schnitt heraus.
const schnitte = [];
// Wartezeit, die nicht in den Film kommt. Bilder aus dieser Zeit fallen weg; davor und danach bleibt je ein kleiner Rand
// (vor, nach in Sekunden), damit der Schnitt nicht mitten in einer Bewegung liegt.
async function auslassen(tun, { vor = 0.15, nach = 0.15 } = {}) { const von = await jetzt(); try { return await tun(); } finally { const bis = await jetzt(); if (bis - von > 400) schnitte.push({ von: von / 1000 + vor, bis: bis / 1000 - nach }); } }
const sag = (t, fertig) => app.evaluate(([t, f]) => window.__sag(t, f), [t, fertig]);
async function warteAuf(sel, { ms = 30000, in: r } = {}) { await (r ? r.frame : app).waitForSelector(sel, { state: 'visible', timeout: ms }); }
async function insBild(sel, r) {
  const bewegt = await (r ? r.frame : app).evaluate(s => {
    const el = document.querySelector(s); const q0 = el.getBoundingClientRect();
    let p = el.parentElement, aussen = q0.top < 0 || q0.bottom > innerHeight || q0.left < 0 || q0.right > innerWidth;
    while (p && !aussen) {
      const q = p.getBoundingClientRect();
      if (p.scrollHeight > p.clientHeight + 2 && (q0.top < q.top || q0.bottom > q.bottom)) aussen = true;
      if (p.scrollWidth > p.clientWidth + 2 && (q0.left < q.left || q0.right > q.right)) aussen = true;
      p = p.parentElement;
    }
    if (aussen) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    return aussen;
  }, sel);
  if (bewegt) await fest(900);
}
const handZu = (x, y, ms, haelt) => page.evaluate(a => B.handZu(...a), [x, y, ms, haelt]);
const handWeg = () => page.evaluate(() => B.handWeg());
// Hand fährt hin (Fingerspitze etwas unter die Mitte), drückt, echter Klick. o.in = Rahmen in der App ({ sel, frame }).
async function tippe(sel, { vorher = 260, nachher = 700, dx = 0, dy = 0, fx = 0.5, fy = 0.6, doppelt = false, rollen = true, in: r } = {}) {
  await warteAuf(sel, { in: r });
  if (rollen) await insBild(sel, r);
  const q = await rect(sel, r && r.sel);
  const x = q.x + q.w * fx + dx, y = q.y + q.h * fy + dy;
  await handZu(x, y);
  await warte(vorher);
  await page.evaluate(() => B.druck());
  if (doppelt) await page.mouse.dblclick(x, y); else await page.mouse.click(x, y);
  await warte(nachher);
}
// Nur zeigen (kein Klick)
async function zeige(sel, { halten = 900, fx = 0.5, fy = 0.6, dx = 0, dy = 0, in: r, rollen = true } = {}) {
  await warteAuf(sel, { in: r }); if (rollen) await insBild(sel, r);
  const q = await rect(sel, r && r.sel);
  await handZu(q.x + q.w * fx + dx, q.y + q.h * fy + dy);
  await warte(halten);
}
// Ziehen in Bühnen-Koordinaten von (x,y) um (ddx,ddy)
async function zieheVon(x, y, ddx, ddy, { n = 24, halt = 500 } = {}) {
  await handZu(x, y); await warte(250);
  await page.evaluate(() => B.druck()); await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= n; i++) {
    const nx = x + ddx * i / n, ny = y + ddy * i / n;
    await handZu(nx, ny, 30, true);
    await page.mouse.move(nx, ny);
  }
  await warte(halt); await page.mouse.up(); await warte(500);
}
const karte = (html, rein, raus, halten, klasse) => page.evaluate(a => B.karte(...a), [html, rein, raus, dev ? Math.min(halten, 400) : halten, klasse]);
const kartenWeg = raus => page.evaluate(r => B.kartenWeg(r), raus);
const zoom = (r, f) => page.evaluate(a => B.zoom(...a), [r, f]);
const pad = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });
const umriss = (sel, r) => page.evaluate(a => B.umriss(...a), [sel, r && r.sel]);
const rectText = (bereich, re, r) => page.evaluate(a => B.rectText(...a), [bereich, re.source, r && r.sel]);
// Heranzoomen auf einen Ausschnitt und wieder zurück. Der Ausschnitt wird VOR dem Zoom gemessen; solange gezoomt
// ist, stimmen rect/zeige/tippe weiter (sie messen, was gerade zu sehen ist) — nur nicht während der Fahrt (1,1 s).
let nahNr = 0;
// Die Fahrten stehen als Marken in zeiten.json (zoom:an … zoom:da, zoom:ab … zoom:weg): dort darf der Schnitt sparen.
async function nah(r, { f, rand = 40, halten = 0 } = {}) { if (!r) { console.log('    (nah: Ausschnitt fehlt)'); return; } await marke('zoom:an'); await zoom(pad(r, rand), f); await fest(dev ? 350 : FAHRT_MS); await marke('zoom:da'); await foto('nah' + (++nahNr)); await warte(halten); }
async function fern(ms = 1000) { await marke('zoom:ab'); await zoom(null); await fest(dev ? 350 : FAHRT_MS); await marke('zoom:weg'); await warte(Math.max(0, ms - FAHRT_MS)); }
async function tippeText(sel, wort, { pause = 55, rollen = true, in: r, nachher = 450 } = {}) {
  if (sel) await tippe(sel, { nachher: 250, rollen, in: r });
  for (const z of wort) { await page.keyboard.type(z); await page.waitForTimeout(dev ? 5 : pause); }
  await warte(nachher);
}
// Knopf nach sichtbarem Text oder aria-label innerhalb eines Bereichs → eindeutige Marke data-film
let knopfNr = 0;
async function knopf(bereich, re, { sichtbar = true, in: r } = {}) {
  const m = 'f' + (++knopfNr);
  const ok = await (r ? r.frame : app).evaluate(([b, q, flags, m, sichtbar]) => {
    const rx = new RegExp(q, flags);
    const alle = [...document.querySelectorAll(b)].flatMap(w => [w, ...w.querySelectorAll('button, [role=button], a, label, summary, input, select, [role=menuitem], [role=option], [role=tab], [data-a]')]);
    const el = alle.find(e => (rx.test((e.textContent || '').trim()) || rx.test(e.getAttribute('aria-label') || '') || rx.test(e.title || '')) && (!sichtbar || (e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')));
    if (!el) return false;
    // Die App zeichnet ihre Ansicht oft neu, eine eigene Marke ginge dabei verloren: lieber ein Selektor aus den festen Angaben des Knopfs
    const fest = [...el.attributes].filter(a => /^data-/.test(a.name) && a.name !== 'data-film' && a.value.length < 80).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
    if (fest) { const s = `${b.split(',')[0].trim()} ${el.tagName.toLowerCase()}${fest}`; try { if (document.querySelectorAll(s).length === 1) return s; } catch { /* dann die Marke */ } }
    el.dataset.film = m; return true;
  }, [bereich, re.source, re.flags.includes('i') ? 'i' : '', m, sichtbar]);
  if (!ok) throw new Error(`Knopf fehlt: ${re} in ${bereich}`);
  return ok === true ? `[data-film="${m}"]` : ok;
}
// Beim Bauen: kurze Liste der sichtbaren Elemente eines Bereichs
const liste = async (sel, n = 60, r) => console.log((await (r ? r.frame : app).evaluate(([s, n]) => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).slice(0, n).map(e => { const q = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : ''} ${[...e.attributes].filter(a => /^(data-|aria-label|type|role|name|placeholder)/.test(a.name) && a.value.length < 50).map(a => a.name + '=' + a.value).join(' ')} „${(e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 40)}“ @${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`; }).join('\n'), [sel, n])) || '(nichts: ' + sel + ')');
// Datei wählen: Tipp auf den Knopf, die Dateiwahl des Systems bekommt die Datei (im Film ist sie nicht zu sehen)
async function waehleDatei(sel, dateien, o) {
  const [wahl] = await Promise.all([page.waitForEvent('filechooser', { timeout: 15000 }), tippe(sel, { nachher: 200, ...o })]);
  await wahl.setFiles([].concat(dateien).map(d => path.join(BEISPIEL, d)));
}
const jetzt = () => page.evaluate(() => performance.timeOrigin + performance.now());
const S = { app: () => app, page, url, inApp, marke, auslassen, sag, mitModell, mitPostfach, datei, tippe, zeige, zieheVon, text, kapitel, rect, rahmen, warte, fest, warteAuf, karte, kartenWeg, zoom, pad, tippeText, knopf, liste, handZu, handWeg, foto, insBild, waehleDatei, umriss, rectText, nah, fern,
  dev, BEISPIEL, LISTE, FASSUNG, appLaden: async () => { app = await appLaden(); return app; } };

// ── Drehbuch ──
const { SZENEN, VORHER, VORSPANN, FOLGE } = await import('./drehbuch.mjs');
if (VORHER) await VORHER(S);
if (VORSPANN && !NUR.length) await VORSPANN(S);   // was schon dastehen soll, bevor das erste Bild aufgenommen wird

// ── Aufnahme: CDP-Screencast, jedes Bild mit seinem Zeitstempel ──
const cdp = await ctx.newCDPSession(page);
const bilder = []; let nr = 0, laeuft = false;
cdp.on('Page.screencastFrame', async f => {
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  if (!laeuft) return;
  const name = `b${String(nr++).padStart(6, '0')}.jpg`;
  fs.writeFileSync(path.join(ZIEL, 'bilder', name), Buffer.from(f.data, 'base64'));
  bilder.push({ datei: name, t: f.metadata.timestamp });
});
const start = async () => { if (dev) return; laeuft = true; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: W, maxHeight: H, everyNthFrame: 1 }); };
const stop = async () => { if (dev) return; await cdp.send('Page.stopScreencast'); laeuft = false; };

const basis = await jetzt();
await start();
const beginn = Date.now();
const szenen = [];
try {
  const folge = NUR.length ? NUR : FOLGE;
  for (const n of folge) {
    const t = Date.now(); szenen.push({ n, t: t / 1000 }); szeneJetzt = n; bildNr = 0;
    try { await SZENEN[n](S); await foto('ende'); }
    catch (e) { console.error(`  ${n} ABGEBROCHEN:`, String(e.message || e).split('\n').slice(0, 3).join(' | ')); await page.screenshot({ path: path.join(ZIEL, `${n}-FEHLER.jpg`), type: 'jpeg', quality: 70 }); if (!dev) throw e; }
    console.log(`  ${n}: ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
} catch (e) { console.error('Drehbuch abgebrochen:', e); process.exitCode = 1; }
await page.waitForTimeout(400);
// Das echte Ende festhalten: steht das letzte Bild still (Schlusskarte), schickt der Screencast kein Bild mehr.
const ende = await page.evaluate(() => (performance.timeOrigin + performance.now()) / 1000);
await stop();
const klicks = await page.evaluate(() => (window.__klicks || []).map(k => performance.timeOrigin + k));
const marken = await page.evaluate(() => (window.__marken || []).map(m => ({ ...m, t: (performance.timeOrigin + m.t) / 1000 })));
bilder.sort((x, y) => x.t - y.t);   // nach der Zeit des Bildes, nicht nach dem Eintreffen (siehe zeiten.mjs)
fs.writeFileSync(path.join(ZIEL, 'zeiten.json'), JSON.stringify({ W, H, fassung: FASSUNG, bilder, ende, klicks: klicks.map(k => k / 1000), szenen, marken, schnitte, beginn: basis / 1000 }, null, 1));
console.log(`${NAME}: ${bilder.length} Bilder in ${((Date.now() - beginn) / 1000).toFixed(1)} s, ${klicks.length} Klicks → ${ZIEL}`);
await browser.close(); srv.close();
