// 2.28.135 (HS5 22.12.2026, Datenverlust): Eingetragenes im PDF-Arbeitsraum der Akte geht nicht mehr verloren.
// a) Seitenwechsel fragt (zurückspeichern / verwerfen / weiter bearbeiten), b) Neuladen und App-Ende: Entwurf wird beim nächsten Öffnen angeboten.
//   node tests/ui/workflow-pdf-entwurf-135.test.mjs          → grün
//   GEGEN=1 …                                                 → ohne Entwurf in der Brücke (Stand 2.28.134) – ROT
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { startApp, launchBrowser, DESKTOP, HANDY, ready, footer, step, check, summary, collectErrors, ROOT } from './_harness.mjs';
import { windowStub } from './_stubs.mjs';
import { karteZuId } from './_bibliothek.mjs';
import { vaultFixture } from './_vault-fixture.mjs';
const GEGEN = process.env.GEGEN === '1', FOTO = process.env.FOTO === '1' && path.join(ROOT, 'docs/vorschau/2.28.135');
if (FOTO) mkdirSync(FOTO, { recursive: true });
const FORM = path.join(ROOT, 'tests/testdateien/Garantiebeleg_Waschautomat_Lavorix.pdf'), NAME = 'Garantiebeleg_Waschautomat_Lavorix.pdf';
const app = await startApp(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: 'block' });
  await ctx.addInitScript(windowStub);
  if (GEGEN) await ctx.addInitScript(() => { let b; Object.defineProperty(window, 'FA_BRUECKE', { configurable: true, get: () => b, set: (v) => { b = v; Object.defineProperty(v, 'entwurf', { get: () => undefined, set: () => {} }); } });
    const o = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n, v) { return o.call(this, n === 'FamilienakteWfpdfEntwurf1' ? `weg-${Math.random()}` : n, v); }; const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (!/entwurf/.test(k)) s.call(this, k, v); }; });
  let page = await ctx.newPage(), errors = collectErrors(page); page.setDefaultTimeout(15000);
  const register = () => page.evaluate(async () => { const finde = async (d) => { for await (const [n, h] of d.entries()) { if (h.kind === 'file' && n === 'Familienakte_Register.json') return JSON.parse(await (await h.getFile()).text()); if (h.kind === 'directory') { const r = await finde(h); if (r) return r; } } return null; }; return finde(await navigator.storage.getDirectory()); });
  const speicher = () => page.evaluate(async () => { const db = await new Promise((ok, nein) => { const r = indexedDB.open('FamilienakteWfpdfEntwurf1', 1); r.onupgradeneeded = () => ['kopf', 'dateien'].forEach((n) => r.result.createObjectStore(n, { keyPath: 'id' })); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
    const alle = await new Promise((ok) => { const t = db.transaction(['kopf', 'dateien']), k = t.objectStore('kopf').count(), d = t.objectStore('dateien').count(); t.oncomplete = () => ok(k.result + d.result); }); db.close(); return alle + (localStorage.getItem('fa_wfpdf_entwurf_notstand') ? 1 : 0); });
  const start = async () => { await page.goto(app.base, { waitUntil: 'networkidle' }); await ready(page); };
  await start(); await footer(page, 'Eingang');
  await page.locator('.central-intake input[type=file]:not([accept])').setInputFiles([FORM]);
  await page.locator('.intake-queue-item', { hasText: 'Garantiebeleg' }).first().locator('button', { hasText: 'Zuordnung prüfen' }).click();
  await page.locator('.intake-modal button[type=submit]').click(); await page.locator('.intake-modal').waitFor({ state: 'detached' });
  const original = (await register()).documents.find((d) => d.originalName === NAME);
  const summe = async () => (await register()).documents.find((d) => d.id === original.id).checksum;
  const dialog = () => page.locator('.page-dialog');
  // wahl: was auf „Entwurf vom …“ getippt wird; null = es darf keine Frage kommen
  const oeffnen = async (wahl) => {
    await (await karteZuId(page, 'Garantiebeleg', original.id)).locator('[data-wfpdf-oeffnen]').click();
    let frage = '';
    if (wahl) { await dialog().waitFor({ timeout: GEGEN ? 3000 : 15000 }).catch(() => {}); if (await dialog().count()) { frage = await dialog().innerText(); await page.locator(`[data-dialog-wahl="${wahl}"]`).click(); } }
    await page.locator('[data-wfpdf-zurueck]:not([disabled])').waitFor();
    const raum = page.frames().find((f) => f.url().includes('/apps/workflow-pdf/')); await raum.locator('#sc-ed.on').waitFor();
    return { raum, frage };
  };
  const eintragen = async (raum, wert, warten = 1200, y = 240) => {
    if (await raum.locator('#mBearbeiten').count()) await raum.locator('#mBearbeiten').click();
    await raum.waitForFunction(() => document.querySelector('#seiten canvas')?.width > 100);
    await raum.locator('[data-t="text"]').click(); await raum.locator('#seiten .lage').first().click({ position: { x: 180, y } });
    await raum.waitForFunction(() => document.activeElement?.id === 'eigLabel'); await raum.locator('#eigLabel').fill('Probe'); await raum.locator('#eigWert').fill(wert);
    if (warten) await page.waitForTimeout(warten);
  };
  const steht = (raum, wert) => raum.evaluate((w) => JSON.stringify(window.__wfpdf.S.doc.fields).includes(w), wert);
  const S = { soll: (ok, was) => { if (!ok) throw new Error(was); } };

  await step('nur angesehen: keine Rückfrage, kein Entwurf auf dem Gerät', async () => {
    const { frage } = await oeffnen(null); await page.waitForTimeout(3000); await footer(page, 'Eingang'); await page.waitForTimeout(500);
    return !frage && !await dialog().count() && !await page.locator('[data-wfpdf-rahmen]').count() && await speicher() === 0;
  });
  await step('Seitenwechsel mit Eingaben fragt; „Weiter bearbeiten“ lässt alles stehen', async () => {
    const { raum } = await oeffnen(null); await eintragen(raum, 'WERT_EINS', 0); await footer(page, 'Eingang');
    await dialog().waitFor({ timeout: GEGEN ? 2500 : 15000 }); if (FOTO) { await page.screenshot({ path: `${FOTO}/verlassen-1280.png` }); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300); await page.screenshot({ path: `${FOTO}/verlassen-360.png` }); await page.setViewportSize(DESKTOP.viewport); }
    const t = await dialog().innerText(); S.soll(/In Akte zurückspeichern/.test(t) && /Eingaben verwerfen/.test(t) && /Weiter bearbeiten/.test(t), t);
    await page.locator('[data-dialog-abbrechen]').click(); await dialog().waitFor({ state: 'detached' });
    return await steht(raum, 'WERT_EINS') && await page.locator('[data-wfpdf-rahmen]').count() === 1;
  });
  await step('„← Zurück“ der Akte fragt ebenso', async () => {
    await page.locator('button[title="Zurück (Strg+Z)"]').click(); await dialog().waitFor({ timeout: GEGEN ? 2500 : 15000 }); await page.locator('[data-dialog-abbrechen]').click(); await dialog().waitFor({ state: 'detached' });
    return steht(page.frames().find((f) => f.url().includes('/apps/workflow-pdf/')), 'WERT_EINS');
  });
  await step('Zurück-Taste des Geräts (ohne Rückfrage möglich): Hinweis auf den Entwurf, nichts verloren', async () => {
    await page.waitForTimeout(600); for (let i = 0; i < 3 && await page.locator('[data-wfpdf-rahmen]').count(); i++) { await page.evaluate(() => history.back()); await page.waitForTimeout(700); }
    S.soll(!await page.locator('[data-wfpdf-rahmen]').count(), 'Raum noch offen'); S.soll(/als Entwurf auf diesem Gerät gesichert/.test(await page.locator('body').innerText()), 'kein Hinweis');
    const { raum } = await oeffnen('weiter'); return steht(raum, 'WERT_EINS');
  });
  await step('Neuladen: Entwurf wird angeboten und steht nach „weiterbearbeiten“ wieder da; Akte unverändert', async () => {
    await page.waitForTimeout(800); await start(); S.soll(await summe() === original.checksum, 'Akte geändert');
    const { raum, frage } = await oeffnen('weiter'); S.soll(/Entwurf vom \d\d\.\d\d\.\d{4}/.test(frage), `keine Frage: ${frage}`);
    return await steht(raum, 'WERT_EINS');
  });
  await step('App-Ende gleich nach dem Tippen (keine Wartezeit): auch das Letzte ist da', async () => {
    let raum = page.frames().find((f) => f.url().includes('/apps/workflow-pdf/')); await eintragen(raum, 'WERT_ZWEI', 0, 360);
    await page.close({ runBeforeUnload: false }); page = await ctx.newPage(); errors = collectErrors(page); page.setDefaultTimeout(15000); await start();
    const r = await oeffnen('weiter'); raum = r.raum; if (FOTO) await page.screenshot({ path: `${FOTO}/entwurf-raum-1280.png` });
    return await steht(raum, 'WERT_EINS') && await steht(raum, 'WERT_ZWEI');
  });
  await step('Suche in der Akte schließt den Arbeitsraum nicht', async () => {
    const raum = page.frames().find((f) => f.url().includes('/apps/workflow-pdf/')); const feld = page.locator('.site-header input[type=search], .global-search input').first();
    if (!await feld.count()) return 'kein Suchfeld im Kopf';
    await feld.fill('Garantie'); await page.waitForTimeout(600); await feld.fill(''); await page.waitForTimeout(400);
    return await steht(raum, 'WERT_ZWEI');
  });
  await step('„In Akte zurückspeichern“ aus der Rückfrage: Akte hat die Eingaben, das gewünschte Ziel öffnet sich, Entwurf ist weg', async () => {
    await footer(page, 'Eingang'); await page.locator('[data-dialog-wahl="zurueck"]').click(); await page.locator('[data-wfpdf-rahmen]').waitFor({ state: 'detached', timeout: 30000 });
    await page.locator('.central-intake').first().waitFor(); S.soll(await summe() !== original.checksum, 'Akte unverändert'); S.soll(await speicher() === 0, 'Entwurf noch da');
    const { raum, frage } = await oeffnen(null); S.soll(!frage, 'Entwurf angeboten');
    return raum.evaluate(async () => (await (await window.__wfpdf.S.pdf.getPage(1)).getTextContent()).items.map((t) => t.str).join('').includes('WERT_ZWEI'));
  });
  await step('„Eingaben verwerfen“: Akte unverändert, kein Entwurf mehr', async () => {
    const vor = await summe(), raum = page.frames().find((f) => f.url().includes('/apps/workflow-pdf/')); await eintragen(raum, 'WERT_DREI'); S.soll(await speicher() > 0, 'kein Entwurf gesichert');
    await footer(page, 'Eingang'); await page.locator('[data-dialog-wahl="verwerfen"]').click(); await page.locator('[data-wfpdf-rahmen]').waitFor({ state: 'detached' });
    await page.waitForTimeout(500); return await speicher() === 0 && await summe() === vor;
  });
  await step('beim Öffnen „Entwurf verwerfen“: Raum beginnt mit dem Stand der Akte, Entwurf gelöscht', async () => {
    let { raum } = await oeffnen(null); await eintragen(raum, 'WERT_VIER'); await start();
    await (await karteZuId(page, 'Garantiebeleg', original.id)).locator('[data-wfpdf-oeffnen]').click(); await dialog().waitFor();
    if (FOTO) { await page.screenshot({ path: `${FOTO}/entwurf-1280.png` }); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300); await page.screenshot({ path: `${FOTO}/entwurf-360.png` }); await page.setViewportSize(DESKTOP.viewport); }
    await page.locator('[data-dialog-wahl="verwerfen"]').click(); await page.locator('[data-wfpdf-zurueck]:not([disabled])').waitFor();
    raum = page.frames().find((f) => f.url().includes('/apps/workflow-pdf/')); await raum.locator('#sc-ed.on').waitFor();
    return !await steht(raum, 'WERT_VIER') && await speicher() === 0;
  });
  await step('nach 30 Tagen löscht der Start den Entwurf, einen jüngeren nicht', async () => {
    const raum = page.frames().find((f) => f.url().includes('/apps/workflow-pdf/')); await eintragen(raum, 'WERT_FUENF');
    const altern = (tage) => page.evaluate(async (t) => { const db = await new Promise((ok) => { const r = indexedDB.open('FamilienakteWfpdfEntwurf1', 1); r.onsuccess = () => ok(r.result); }); await new Promise((ok) => { const x = db.transaction('kopf', 'readwrite'), s = x.objectStore('kopf'), q = s.getAll(); q.onsuccess = () => q.result.forEach((k) => s.put({ ...k, zeit: Date.now() - t * 864e5 })); x.oncomplete = ok; }); db.close(); const n = JSON.parse(localStorage.getItem('fa_wfpdf_entwurf_notstand') || 'null'); if (n) localStorage.setItem('fa_wfpdf_entwurf_notstand', JSON.stringify({ ...n, zeit: Date.now() - t * 864e5 })); }, tage);
    await start(); await altern(29); await start(); await page.waitForTimeout(500); S.soll(await speicher() > 0, 'nach 29 Tagen schon weg');
    await altern(31); await start(); await page.waitForTimeout(800); return await speicher() === 0;
  });
  await step('Unterlage aussortiert: Entwurf bleibt (zurückholbar); endgültig gelöscht: Entwurf geht mit', async () => {
    const { raum } = await oeffnen(null); await eintragen(raum, 'WERT_SECHS'); await start(); await vaultFixture(page);
    await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.dokumenteAussortieren(await f.browserVault(), [id]); }, original.id); S.soll(await speicher() > 0, 'nach Aussortieren schon weg');
    const r = await page.evaluate(async (id) => { const f = window.__vaultFixture; return f.dokumenteEndgueltigLoeschen(await f.browserVault(), [id]); }, original.id);
    S.soll(r.geloescht === 1 && !r.fehler.length, JSON.stringify(r)); return await speicher() === 0;
  });
  check(errors.length === 0, 'keine Seitenfehler', errors.join(' | '));
} finally { await browser.close(); await app.stop(); }
process.exit(summary('PDF-Arbeitsraum: Entwurf und Rückfrage'));
