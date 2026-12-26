// Ein Arbeitsplatz, zwei Fragen (Klaus 03.12.2026, Plan in Privat-Brain-Pro): Backup nur mit Speicherwahl in den festen Ordner
// „Familienakte_Backup“; Originale außerhalb des Tresors → ruhiger Hinweis mit „In den Tresor umziehen“ (kopieren, zurücklesen,
// erst dann umstellen; alte Dateien bleiben); Erklärungen hinter ⓘ. Android-Hülle gestellt (Ordner-Plugin, Pro-Tresor).
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors, vollsicherungStarten, einlesenStarten } from "./_harness.mjs";

const tresorStub = `(() => {
  const T = window.__tresor = { status: 'offen', id: 'erfundener-tresor-1', dateien: new Map(), gespeichert: 0, gelesen: 0, kaputt: false };
  const hex = async (u) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', u))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const unb64 = (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: T.status, id: T.id, ort: 'SD/USB (3039-3234)/Family-Projekt', uebergaben: true }),
    speichern: async (a) => { if (T.status !== 'offen' || a.vaultId !== T.id) throw Object.assign(new Error('gesperrt'), { code: 'FA_TRESOR_GESPERRT' });
      const u = unb64(a.data), sha256 = await hex(u), entryId = 'e-' + sha256.slice(0, 32); T.dateien.set(entryId, u); T.gespeichert++;
      return { vaultId: a.vaultId, entryId, sha256, size: u.length }; },
    lesen: async (a) => { T.gelesen++; const u = T.dateien.get(a.entryId); if (!u) throw new Error('fehlt'); const v = T.kaputt ? new Uint8Array(u.length) : u;
      let s = ''; for (let i = 0; i < v.length; i += 8192) s += String.fromCharCode(...v.subarray(i, i + 8192)); return { data: btoa(s) }; },
    sperren: async () => { T.status = 'gesperrt'; }, entsperren: async () => { T.status = 'offen'; return { status: 'offen', id: T.id }; },
  };
})();`;

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + tresorStub);
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Tresor & Backup");

  await step("Backup: nur den Speicher wählen – die App legt „Familienakte_Backup“ an und sichert nur dorthin", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "Erfundene SSD"; });
    await vollsicherungStarten(page, "lesbar");
    await page.waitForFunction(() => [...window.__ordner.ordner].some((o) => /^R\|Familienakte_Backup\/Familienakte_Vollsicherung_[^/]+$/.test(o)), null, { timeout: 120000 });
    await page.locator("[data-sicherungsziel] strong").waitFor({ timeout: 30000 });
    const s = await page.evaluate(() => ({ wurzel: [...window.__ordner.ordner].filter((o) => /^R\|Familienakte_Vollsicherung_/.test(o)), titel: window.__ordner.gewaehlt.at(-1) }));
    const ziel = await page.locator("[data-sicherungsziel] strong").innerText();
    return soll(!s.wurzel.length && /Speicher für das Backup wählen/.test(s.titel) && ziel === "„Erfundene SSD › Familienakte_Backup“", { ...s, ziel }) && ziel;
  });
  await step("Backup: Erklärung „anderer Datenträger“ steht hinter dem ⓘ (i im Kreis), nicht als Kasten", async () => {
    const knopf = page.getByRole("button", { name: "Speicher für das Backup erklären", exact: true });
    const istInfo = await knopf.locator("svg").getAttribute("class");
    await knopf.click();
    const t = await page.locator(".start-info-panel").innerText(); await page.keyboard.press("Escape");
    return soll(/lucide-info/.test(istInfo || "") && !/circle-help/.test(istInfo || "") && /anderer Datenträger/.test(t) && /Familienakte_Backup/.test(t), { istInfo, t: t.slice(0, 120) }) && istInfo;
  });
  await step("Einlesen: nur den Speicher wählen – die Probe findet das Backup im festen Ordner", async () => {
    await einlesenStarten(page);
    const probe = page.locator("[data-einlesen-probe]");
    await probe.waitFor({ timeout: 60000 });
    const t = (await probe.innerText()).replace(/\s+/g, " ");
    return soll(/Familienakte_Vollsicherung_/.test(t), t.slice(0, 200)) && t.slice(0, 80);
  });
  await page.keyboard.press("Escape").catch(() => {});
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Tresor & Backup");
  const panel = page.locator("[data-pro-tresor]");
  await step("Tresor offen, Originale noch im Aktenordner: ruhiger Hinweis mit „In den Tresor umziehen“ (kein Kasten)", async () => {
    const hinweis = panel.locator("[data-tresor-umzug]"); await hinweis.waitFor({ timeout: 30000 });
    const t = await hinweis.innerText(), cls = await hinweis.getAttribute("class");
    return soll(/liegen? noch außerhalb des Tresors/.test(t) && await hinweis.locator("[data-tresor-umziehen]").isVisible() && !/pro-tresor-hinweis|sync-message/.test(cls || ""), { t, cls }) && t.split("\n")[0];
  });
  await step("Gegenprobe: stimmt das Zurückgelesene nicht, wird nichts umgestellt", async () => {
    await page.evaluate(() => { window.__tresor.kaputt = true; });
    await panel.locator("[data-tresor-umziehen]").click();
    await panel.locator('[data-tresor-umzug][data-umzug-stand="fehler"]').waitFor({ timeout: 60000 });
    await vaultFixture(page);
    const imTresor = await page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).documents.filter((d) => String(d.storedPath).startsWith("pro-tresor:")).length; });
    await page.evaluate(() => { window.__tresor.kaputt = false; });
    return soll(imTresor === 0, { imTresor }) && "nichts umgestellt";
  });
  await step("„In den Tresor umziehen“: jede Datei kopiert und zurückgelesen, dann umgestellt; alte Dateien bleiben", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await footer(page, "Tresor & Backup");
    const vorher = await page.evaluate(() => ({ gespeichert: window.__tresor.gespeichert, gelesen: window.__tresor.gelesen }));
    await panel.locator("[data-tresor-umziehen]").click();
    const fertig = panel.locator('[data-tresor-umzug][data-umzug-stand="fertig"], [data-tresor-umzug][data-umzug-stand="fehler"]'); await fertig.waitFor({ timeout: 120000 });
    const t = await fertig.innerText();
    const n = await page.evaluate(() => ({ gespeichert: window.__tresor.gespeichert, gelesen: window.__tresor.gelesen }));
    const neu = n.gespeichert - vorher.gespeichert, zurueck = n.gelesen - vorher.gelesen;
    const ablage = await panel.locator("[data-pro-ablage]").innerText();
    // Die Akte legt nebenbei auch ihre Fingerabdruck-Liste in den Tresor (ohne Rücklesen); gezählt wird je umgezogenem Original.
    const kopiert = Number((/(\d+) Originale? im Tresor/.exec(t) || [])[1] || 0);
    return soll(kopiert > 0 && neu >= kopiert && zurueck >= kopiert && /im Tresor/.test(t) && /Neue Originale: verschlüsselt im Tresor/.test(ablage) && !/lösch/i.test(t) && (/bisherige Aktenordner bleibt, wie er ist – bitte so liegen lassen/.test(t) || /* GEÄNDERT mit 2.28.145 (N1): vorher „bis du sie löschst“ – im Ordner liegen auch Verzeichnis und Fotos */ /am alten Ort geblieben/.test(t)), { t, neu, zurueck, kopiert, ablage }) && `${kopiert} umgezogen, ${zurueck} zurückgelesen · ${t.split("\n")[0].slice(0, 80)}`;
  });
  await step("2.28.145: Backup einlesen in diese gefüllte Akte (Originale im Tresor): der Grund steht da, kein Knopf zum Einlesen, nichts verändert", async () => {
    const lage = () => page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h); return JSON.stringify([d.documents.map((x) => x.storedPath), d.records.length]); });
    await page.evaluate(() => { window.__ordner.naechsterName = "Erfundene SSD"; }); await vollsicherungStarten(page, "lesbar"); // nach dem Neuladen ist der gestellte Speicher leer
    await page.waitForFunction(() => [...window.__ordner.ordner].some((o) => /^R\|Familienakte_Backup\/Familienakte_Vollsicherung_[^/]+$/.test(o)), null, { timeout: 120000 }); await page.locator("[data-sicherungsziel] strong").waitFor({ timeout: 60000 }); await page.waitForFunction(() => /Installationsdatei/.test(document.body.innerText), null, { timeout: 60000 });
    await vaultFixture(page); const vorher = await lage(); await einlesenStarten(page);
    const dialog = page.locator("[data-sicherung-einlesen]"), satz = dialog.locator("[data-einlesen-gesperrt]"); await satz.waitFor({ timeout: 60000 }); const t = await satz.innerText(), start = await dialog.locator("[data-einlesen-start]").count(), zusammen = await dialog.locator("[data-einlesen-zusammen]").count();
    if (process.env.FOTOS) for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); await page.screenshot({ path: `${process.env.FOTOS}/einlesen-gesperrt-${w}.png` }); } await page.setViewportSize({ width: DESKTOP.viewport.width, height: DESKTOP.viewport.height });
    await dialog.locator("button", { hasText: "Schließen" }).click(); await dialog.waitFor({ state: "detached" });
    return soll(/^In dieser Akte sind schon Unterlagen\. Das Einlesen würde alle Briefe noch einmal kopieren\. Das geht erst mit der nächsten Fassung\.$/.test(t) && !start && !zusammen && await lage() === vorher, { t, start, zusammen }) && t;
  });
  await step("Wo arbeitest du: Erklärung der Ablage hinter ⓘ", async () => {
    const knopf = panel.getByRole("button", { name: "Umzug in den Tresor erklären", exact: true });
    await knopf.click(); const t = await page.locator(".start-info-panel").innerText(); await page.keyboard.press("Escape");
    return soll(/Ein Gerät, ein Arbeitsplatz/.test(t) && /zurückgelesen/.test(t) && /bitte so liegen lassen: dort stehen auch das Verzeichnis/.test(t) && !/löschst/.test(t), t.slice(0, 100)) && "ⓘ";
  });
  await step("2.28.145 N3: „Anderen Speicher wählen …“ sagt vorher, dass sich die Originale im bisherigen Tresor dann nicht öffnen lassen; Abbrechen öffnet keine Wahl", async () => {
    await page.evaluate(() => { const P = window.Capacitor.Plugins.FamilienakteTresor; window.__wahl = 0; for (const n of ["einrichten", "verbinden"]) { const echt = P[n]; P[n] = async (...a) => { window.__wahl++; return echt?.apply(P, a); }; } });
    const knopf = page.getByRole("button", { name: /^Anderen (Speicher|Pro-Tresor) wählen …$/ }).and(page.locator("[data-pro-tresor-arbeitsplatz] button, [data-pro-tresor] button")).first(); await knopf.scrollIntoViewIfNeeded(); await knopf.click();
    const frage = page.locator(".page-dialog"); await frage.waitFor(); const t = await frage.innerText(); await frage.getByRole("button", { name: "Abbrechen" }).click(); await page.waitForTimeout(300); const n = await page.evaluate(() => window.__wahl);
    return soll(/\d+ Originale deiner Akte liegen in diesem Tresor.*lassen sie sich dort nicht öffnen, bis du diesen wieder wählst\. Gelöscht wird nichts/s.test(t) && n === 0, { t, n }) && t.split("\n")[1];
  });
  await step("Browser: keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, errors));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Ein Arbeitsplatz"));
