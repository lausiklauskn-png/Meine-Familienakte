// 2.28.136 (HS5 22.12.2026, Datenverlust): Eingetragenes im Fenster „Ausfüllen“ geht nicht mehr verloren – ✕ fragt, Neuladen und App-Ende lassen einen Entwurf auf dem Gerät.
//   node tests/ui/ausfuellen-entwurf-136.test.mjs      → grün
//   GEGEN=1 …                                          → ohne Entwurf auf dem Gerät (wie bis 2.28.135) – ROT
import path from "node:path";
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, check, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { karteZuId } from "./_bibliothek.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const GEGEN = process.env.GEGEN === "1", FOTO = process.env.FOTO === "1" && path.join(ROOT, "docs/vorschau/2.28.136");
if (FOTO) mkdirSync(FOTO, { recursive: true });
const NAME = "Garantiebeleg_Waschautomat_Lavorix.pdf", FORM = path.join(ROOT, "tests/testdateien", NAME), KEY = "familienakte-ausfuell-entwurf-v1";
const app = await startApp(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await ctx.addInitScript(windowStub);
  if (GEGEN) await ctx.addInitScript((k) => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (n, v) { if (n !== k) s.call(this, n, v); }; }, KEY);
  let page = await ctx.newPage(), errors = collectErrors(page); page.setDefaultTimeout(GEGEN ? 4000 : 8000);
  const register = () => page.evaluate(async () => { const finde = async (d) => { for await (const [n, h] of d.entries()) { if (h.kind === "file" && n === "Familienakte_Register.json") return JSON.parse(await (await h.getFile()).text()); if (h.kind === "directory") { const r = await finde(h); if (r) return r; } } return null; }; return finde(await navigator.storage.getDirectory()); });
  const gemerkt = () => page.evaluate((k) => localStorage.getItem(k) || "", KEY);
  const start = async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); };
  await start(); await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([FORM]);
  await page.locator(".intake-queue-item", { hasText: "Garantiebeleg" }).first().locator("button", { hasText: "Zuordnung prüfen" }).click();
  await page.locator(".intake-modal button[type=submit]").click(); await page.locator(".intake-modal").waitFor({ state: "detached" });
  const original = (await register()).documents.find((d) => d.originalName === NAME);
  const summe = async () => (await register()).documents.find((d) => d.id === original.id).checksum;
  const dlg = () => page.locator("[data-af]"), frage = () => page.locator(".page-dialog"), zu = () => page.locator('[aria-label="Ausfüllen schließen"]').click();
  const oeffnen = async (wahl) => {
    await (await karteZuId(page, "Garantiebeleg", original.id)).locator("[data-af-oeffnen]").click();
    let t = "";
    if (wahl) { await frage().waitFor(); t = await frage().innerText(); await page.locator(`[data-dialog-wahl="${wahl}"]`).click(); }
    await dlg().locator(".af-seite").first().waitFor(); return t;
  };
  const eintragen = async (wert, typ = "text", y = 200) => {
    await dlg().locator("[role=tab]", { hasText: "Felder setzen" }).click(); await dlg().locator("[data-af-werkzeug]").selectOption(typ);
    await dlg().locator(".af-seite").first().click({ position: { x: 200, y } });
    await dlg().locator("[role=tab]", { hasText: "Ausfüllen" }).click();
    if (wert) await dlg().locator("input[data-af-feld], textarea[data-af-feld]").last().fill(wert);
  };
  const steht = (wert) => page.evaluate((w) => [...document.querySelectorAll("[data-af] input, [data-af] textarea")].some((i) => i.value === w), wert);

  await step("nur angesehen: ✕ schließt ohne Frage, kein Entwurf auf dem Gerät", async () => {
    await oeffnen(); await zu(); await dlg().waitFor({ state: "detached" }); return !await frage().count() && !await gemerkt();
  });
  await step("✕ mit Eingaben fragt; „Weiter bearbeiten“ lässt alles stehen", async () => {
    await oeffnen(); await eintragen("Erika Probe"); await zu(); await frage().waitFor(); const t = await frage().innerText();
    if (FOTO) { for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await page.screenshot({ path: `${FOTO}/ausfuellen-schliessen-${w}.png` }); } await page.setViewportSize(DESKTOP.viewport); }
    soll(/Als Entwurf behalten/.test(t) && /Eingaben verwerfen/.test(t) && /Weiter bearbeiten/.test(t), t);
    await page.locator("[data-dialog-abbrechen]").click(); await frage().waitFor({ state: "detached" }); return steht("Erika Probe");
  });
  await step("„Als Entwurf behalten“: Akte unverändert, beim nächsten Öffnen angeboten und wieder da", async () => {
    await zu(); await page.locator('[data-dialog-wahl="behalten"]').click(); await dlg().waitFor({ state: "detached" }); soll(await summe() === original.checksum, "Akte geändert");
    const t = await oeffnen("weiter"); soll(/Entwurf vom \d\d\.\d\d\.\d{4}/.test(t), t); return steht("Erika Probe");
  });
  await step("App-Ende gleich nach dem Tippen: auch das Letzte ist im Entwurf", async () => {
    await eintragen("Musterstadt 12", "text", 300); await page.close({ runBeforeUnload: false });
    page = await ctx.newPage(); errors = collectErrors(page); page.setDefaultTimeout(GEGEN ? 4000 : 8000); await start();
    const oeffner = await karteZuId(page, "Garantiebeleg", original.id); await oeffner.locator("[data-af-oeffnen]").click(); await frage().waitFor();
    if (FOTO) { for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await page.screenshot({ path: `${FOTO}/ausfuellen-entwurf-${w}.png` }); } await page.setViewportSize(DESKTOP.viewport); }
    await page.locator('[data-dialog-wahl="weiter"]').click(); await dlg().locator(".af-seite").first().waitFor(); return await steht("Erika Probe") && await steht("Musterstadt 12");
  });
  await step("eine Unterschrift steht nie im Entwurf", async () => {
    await eintragen("", "unterschrift", 420); await dlg().locator("button[data-af-feld]").last().click(); const pad = page.locator("[data-af-pad]");
    await pad.waitFor(); const b = await pad.boundingBox(); await page.mouse.move(b.x + 60, b.y + 40); await page.mouse.down(); await page.mouse.move(b.x + 200, b.y + 90, { steps: 6 }); await page.mouse.up();
    await page.locator("[data-af-pad-fertig]").click(); await dlg().locator('img[src^="data:image/png"]').first().waitFor();
    const g = await gemerkt(); return g.includes("ohneUnterschrift") && !g.includes("data:image");
  });
  await step("gespeichert: Akte hat die Eingaben, Entwurf ist weg, ✕ fragt nicht mehr", async () => {
    await dlg().locator("[data-af-fest]").click(); await dlg().locator("text=/am selben Dokument in der Akte gespeichert/").first().waitFor({ timeout: 30000 });
    soll(await summe() !== original.checksum, "Akte unverändert"); soll(!await gemerkt(), "Entwurf noch da"); await zu(); await dlg().waitFor({ state: "detached" }); return !await frage().count();
  });
  await step("„Eingaben verwerfen“: Akte unverändert, kein Entwurf mehr", async () => {
    const vor = await summe(); await oeffnen(); await eintragen("Wegwerf"); soll(await gemerkt(), "kein Entwurf"); await zu(); await page.locator('[data-dialog-wahl="verwerfen"]').click(); await dlg().waitFor({ state: "detached" });
    return !await gemerkt() && await summe() === vor;
  });
  await step("nach 30 Tagen löscht der Start den Entwurf, einen jüngeren nicht", async () => {
    const altern = (t) => page.evaluate(([k, t]) => { const a = JSON.parse(localStorage.getItem(k)); for (const e of Object.values(a)) e.zeit = Date.now() - t * 864e5; localStorage.setItem(k, JSON.stringify(a)); }, [KEY, t]);
    await oeffnen(); await eintragen("Alt"); await altern(29); await start(); await page.waitForTimeout(400); soll(await gemerkt(), "nach 29 Tagen schon weg");
    await altern(31); await start(); await page.waitForTimeout(600); return !await gemerkt();
  });
  await step("Unterlage endgültig gelöscht: ihr Entwurf geht mit", async () => {
    await oeffnen(); await eintragen("Weg"); soll(await gemerkt(), "kein Entwurf"); await start(); await vaultFixture(page);
    await page.evaluate(async (id) => { const f = window.__vaultFixture, v = await f.browserVault(); await f.dokumenteAussortieren(v, [id]); await f.dokumenteEndgueltigLoeschen(v, [id]); }, original.id);
    return !await gemerkt();
  });
  check(!errors.length, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Ausfüllen: Entwurf und Rückfrage"));
