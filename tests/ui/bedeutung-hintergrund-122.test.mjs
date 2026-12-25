// 2.28.122 (HS4): „Bedeutungssuche aufbereiten“ läuft ohne das Fenster weiter. Aufgeklappt zeigt das Fenster den Balken selbst; geht man
// woanders hin, steht oben genau eine Zeile „Bedeutungssuche aufbereiten · Dokument k von N“ mit Anhalten/Weiter. Weiter rechnet keinen
// fertigen Abschnitt noch einmal; der Lernbericht (Bedienung) zählt die neu berechneten Abschnitte und ihre Rechenzeit.
// Modell und Vektoren gestellt wie in private-meaning (je Abschnitt 120 ms). Gegenprobe alter Stand (__bedeutungImFenster): Fenster zu = Aufbau aus, keine Zeile.
import { mkdirSync, readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, internetAn, step, soll, summary, fail, ROOT } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const models = JSON.parse(readFileSync(`${ROOT}/public/native/meaning-models.json`)).models;
const FOTOS = `${ROOT}/docs/vorschau/bedeutung-122`;
const app = await startApp(); const browser = await launchBrowser();

async function vorbereiten(alt) {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(({ models, alt }) => {
    if (alt) { window.__bedeutungImFenster = true; window.__bedeutungAutoMs = 1e9; } // damals bereitete auch nichts von selbst auf
    const calls = window.__meaningProbe = { embeds: [], workers: 0 };
    const saved = () => JSON.parse(localStorage.getItem("fixture-meaning-installed") || "[]");
    const state = () => ({ localAssets: true, models: Object.fromEntries(Object.entries(models).map(([stage, m]) => [stage, { ...m, installed: saved().includes(stage), running: false, present: saved().includes(stage) ? 1048576 : 0, total: 1048576, done: 0, error: "", source: "" }])) });
    window.Capacitor.Plugins.ProDevice = { measure: async () => ({ platform: "android", ramBytes: 16 * 1073741824, cores: 8, freeBytes: 10 * 1073741824, gpu: [] }) };
    window.Capacitor.Plugins.FamilyModels = { getState: async () => state(), install: async ({ stage }) => { localStorage.setItem("fixture-meaning-installed", JSON.stringify([...new Set([...saved(), stage])])); return state(); }, cancel: async () => state(), remove: async () => state() };
    const RealWorker = window.Worker;
    window.Worker = class {
      constructor(url, options) { if (!String(url).includes("familienakte-meaning-worker")) return new RealWorker(url, options); calls.workers++; this.stopped = false; }
      terminate() { this.stopped = true; }
      postMessage(request) {
        if (request.kind === "init") { queueMicrotask(() => { this.model = request.model; this.onmessage?.({ data: { id: request.id, ok: { model: this.model } } }); }); return; }
        setTimeout(() => {
          if (this.stopped) return;
          calls.embeds.push(request.text);
          const vector = new Float32Array(this.model.dim); vector[/Wasch|Nebenkosten|Miete/i.test(request.text) ? 0 : 1] = 1;
          this.onmessage?.({ data: { id: request.id, ok: { model: this.model, vector } } });
        }, 120);
      }
    };
  }, { models, alt });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(app.base); await ready(page);
  await footer(page, "Einstellungen");
  const panel = page.locator(".private-meaning");
  await panel.getByRole("button", { name: "Gerät, Modelle und Suchindex", exact: true }).click();
  await internetAn(page);
  await panel.getByRole("button", { name: "Gewähltes Modell laden / fortsetzen", exact: true }).click();
  await panel.getByText(/Modell vollständig abgelegt/).waitFor();
  await panel.getByRole("button", { name: "Index aufbauen / fortsetzen", exact: true }).click();
  await panel.locator("[data-index-fortschritt]").waitFor();
  return { context, page, panel, errors };
}
const passagen = (page) => page.evaluate(() => window.__meaningProbe.embeds.filter((t) => t.startsWith("passage: ")));
const zeile = (page) => page.locator('[data-hintergrund-vorgang="bedeutung-aufbau"]');

try {
  const { context, page, panel, errors } = await vorbereiten(false);
  await step("Fenster aufgeklappt: ein Balken im Fenster mit „Dokument k von N“, keine Zeile oben (nie zwei Anzeigen)", async () => {
    const text = await panel.locator("[data-index-fortschritt]").innerText();
    const oben = await zeile(page).count();
    return soll(/Dokument \d+ von \d+/.test(text) && oben === 0, { text, oben }) && text;
  });
  let vorher = 0;
  await step("Woanders hingehen: Aufbau läuft weiter, oben genau eine Zeile „Bedeutungssuche aufbereiten · Dokument k von N“ mit Anhalten", async () => {
    vorher = (await passagen(page)).length;
    await footer(page, "Eingang");
    await zeile(page).waitFor();
    await page.waitForFunction((v) => window.__meaningProbe.embeds.filter((t) => t.startsWith("passage: ")).length > v + 3, vorher);
    const text = await zeile(page).innerText(); const zeilen = await zeile(page).count();
    const knopf = await zeile(page).locator('[data-vorgang-steuern="anhalten"]').count();
    // Fotos für den PR: die Zeile oben bei 1280 und 360 px
    mkdirSync(FOTOS, { recursive: true });
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(300);
    await page.screenshot({ path: `${FOTOS}/zeile-oben-1280.png`, clip: { x: 0, y: 0, width: 1280, height: 260 } });
    await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300);
    await page.screenshot({ path: `${FOTOS}/zeile-oben-360.png`, clip: { x: 0, y: 0, width: 360, height: 300 } });
    await page.setViewportSize({ width: DESKTOP.viewport.width, height: DESKTOP.viewport.height });
    return soll(zeilen === 1 && /Bedeutungssuche aufbereiten/.test(text) && /Dokument \d+ von \d+/.test(text) && knopf === 1, { text, zeilen, knopf }) && text.replace(/\n/g, " · ");
  });
  let beimHalt = 0;
  await step("Anhalten: die Zeile sagt „Angehalten“ und bietet „Weiter“, es wird nichts mehr gerechnet", async () => {
    await zeile(page).locator('[data-vorgang-steuern="anhalten"]').click();
    await zeile(page).locator('[data-vorgang-steuern="weiter"]').waitFor();
    beimHalt = (await passagen(page)).length; await page.waitForTimeout(1200);
    const spaeter = (await passagen(page)).length; const text = await zeile(page).innerText();
    return soll(/Angehalten/.test(text) && spaeter <= beimHalt + 1, { text, beimHalt, spaeter }) && `${text.replace(/\n/g, " · ")} (${beimHalt} → ${spaeter})`;
  });
  await step("Weiter: setzt fort ohne fertige Abschnitte neu zu rechnen, am Ende „✓ Suche aufbereitet“", async () => {
    await zeile(page).locator('[data-vorgang-steuern="weiter"]').click();
    await page.locator('[data-hintergrund-vorgang="bedeutung-aufbau"][data-hintergrund-fertig]').waitFor({ timeout: 120000 });
    const p = await passagen(page); const doppelt = p.length - new Set(p).size;
    const text = await zeile(page).innerText();
    return soll(/Suche aufbereitet/.test(text) && doppelt <= 1, { text, n: p.length, doppelt }) && `${p.length} Abschnitte, ${doppelt} doppelt gerechnet · ${text.replace(/\n/g, " ")}`;
  });
  await step("Lernbericht (Bedienung): neu berechnete Abschnitte und Rechenzeit gezählt", async () => {
    const p = (await passagen(page)).length;
    const w = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-lernen-v1") || "{}").bedienung || {});
    const ms = w.bedeutung_abschnitte ? Math.round(w.bedeutung_ms / w.bedeutung_abschnitte) : 0;
    return soll(w.bedeutung_abschnitte === p && ms >= 100, { w, p }) && `${w.bedeutung_abschnitte} Abschnitte · ${ms} ms je Abschnitt`;
  });
  await step("Keine Seitenfehler", async () => soll(errors.length === 0, errors) && "0");
  await context.close();

  await step("Gegenprobe alter Stand (Aufbau gehört zum Fenster): woanders hingehen beendet ihn, keine Zeile oben", async () => {
    const g = await vorbereiten(true);
    await g.page.waitForFunction(() => window.__meaningProbe.embeds.length > 2);
    await footer(g.page, "Eingang"); await g.page.waitForTimeout(1500);
    const a = (await passagen(g.page)).length; await g.page.waitForTimeout(1200); const b = (await passagen(g.page)).length;
    const oben = await zeile(g.page).count();
    await g.context.close();
    return soll(oben === 0 && b === a, { oben, a, b }) && `Zeile ${oben}, ${a} → ${b}`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Bedeutungssuche aufbereiten im Hintergrund (2.28.122)"));
