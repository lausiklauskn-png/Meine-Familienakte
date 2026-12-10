// S3 (07.12.2026): „Drucken“ an einer Unterlage (Bibliothek + Vorschau), Kasten „Drucker“ in den Einstellungen und der eine
// Ablegen-Dialog („Fotografieren: eine Seite / mehrere Seiten (Stapel)“; „Stapel scannen“ nicht mehr im Menü). Android-Plugin gestellt.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, fail, summary, collectErrors } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };
const druckStub = `(() => {
  const s = window.__druck = { stuecke: {}, auftraege: [], einstellungen: 0, seite: 0 };
  window.Capacitor.Plugins.FamilienakteDruck = {
    seite: async () => { s.seite++; return { geoeffnet: true }; },
    dateiStueck: async ({ id, data }) => { s.stuecke[id] = (s.stuecke[id] || '') + data; },
    datei: async ({ id, name, mime }) => { s.auftraege.push({ name, mime, bytes: atob(s.stuecke[id] || '').length }); return { geoeffnet: true }; },
    einstellungen: async () => { s.einstellungen++; return { geoeffnet: true }; },
  };
})();`;

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(druckStub);
  const page = await context.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  // Der Datei-Organizer ist ein Vollbild-Werkzeug (Klaus 10.12.): erst „‹ Akte“, dann zum Fuß der Akte.
  const zuAkte = async () => { const z = page.locator("[data-organizer-zurueck]"); if (await z.count()) { await z.click(); await page.locator("[data-organizer-seite]").waitFor({ state: "detached", timeout: 10000 }); } };
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);

  await step("Bibliothek: „Drucken“ an der aufgeklappten Karte gibt die PDF vollständig an den Druckdienst", async () => {
    await zuAkte(); await footer(page, "Dokumentenbibliothek");
    await page.locator("button", { hasText: "Alle ansehen" }).first().click();
    const zeile = page.locator("[data-bibliothek-zeile]").first(); await zeile.waitFor();
    const id = await zeile.getAttribute("data-bibliothek-zeile");
    await zeile.locator("[data-bibliothek-auge]").click();
    const knopf = page.locator(`[data-bibliothek-karte="${id}"] [data-dokument-drucken]`); soll((await knopf.count()) === 1, "Kein Drucken-Knopf");
    await knopf.click();
    await page.waitForFunction(() => window.__druck.auftraege.length === 1, null, { timeout: 20000 });
    const a = await page.evaluate(() => window.__druck.auftraege[0]);
    const soll_ = await page.evaluate(async (docId) => { const f = window.__vaultFixture; const h = await f.browserVault(); return (await f.readLocalDocumentFile(h, docId)).size; }, id);
    return soll(a.bytes === soll_ && a.bytes > 0 && /\.pdf$/i.test(a.name), { a, soll_ }) && `${a.name} · ${a.bytes} Bytes an den Druckdienst`;
  });

  await step("Vorschau: „Drucken“ im Fenster der Dokumentvorschau", async () => {
    await page.locator("[data-bibliothek-karte] .library-document-title").first().click();
    const k = page.locator("[data-datei-drucken]"); await k.waitFor();
    await k.click();
    await page.waitForFunction(() => window.__druck.auftraege.length === 2, null, { timeout: 20000 });
    await page.keyboard.press("Escape");
    return "zweiter Auftrag aus der Vorschau";
  });

  await step("Einstellungen: Kasten „Drucker“ mit Erklärung und „Drucker einrichten“ → Androids Druckeinstellungen", async () => {
    await zuAkte(); await footer(page, "Einstellungen");
    const karte = page.locator("[data-drucker-karte]"); await karte.waitFor();
    const text = (await karte.innerText()).replace(/\s+/g, " ");
    soll(/USB/.test(text) && /WLAN/.test(text) && /Bluetooth/.test(text) && /Mopria/.test(text), text);
    await karte.locator("[data-drucker-einrichten]").click();
    await page.waitForFunction(() => window.__druck.einstellungen === 1, null, { timeout: 10000 });
    return "Druckeinstellungen angefordert";
  });

  await step("Ablegen-Dialog: „Fotografieren“ fragt eine Seite / mehrere (Stapel); „Stapel scannen“ steht nicht im Menü", async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator("[data-ablegen-knopf]").first().click();
    await page.locator('[data-ablegen="foto"]').click();
    const frage = page.locator("[data-ablegen-foto-frage]"); await frage.waitFor();
    const t = (await frage.innerText()).replace(/\s+/g, " ");
    soll(/Eine Seite/.test(t) && /Mehrere Seiten \(Stapel\)/.test(t), t);
    await page.keyboard.press("Escape");
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).first().click({ force: true });
    const imMenue = await page.locator(".mega-menu button", { hasText: "Stapel scannen" }).count();
    await page.keyboard.press("Escape");
    return soll(imMenue === 0, `${imMenue} Menüpunkt(e) „Stapel scannen“`) && "keine eigene Menüzeile";
  });

  await step("„Mehrere Seiten (Stapel)“ zieht gerade und führt in den Datei-Organizer; „Neue Unterlage“ öffnet denselben Dialog", async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator("[data-ablegen-knopf]").first().click();
    await page.locator('[data-ablegen="foto"]').click();
    const bild = await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 400; c.height = 500; const g = c.getContext("2d"); g.fillStyle = "#eee"; g.fillRect(0, 0, 400, 500); return Array.from(new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, "image/png"))).arrayBuffer())); });
    await page.locator('[data-ablegen-eingabe="stapel"]').setInputFiles([{ name: "Seite-1.png", mimeType: "image/png", buffer: Buffer.from(bild) }, { name: "Seite-2.png", mimeType: "image/png", buffer: Buffer.from(bild) }]);
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 90000 });
    await zuAkte(); await footer(page, "Dokumentenbibliothek");
    await page.locator("button", { hasText: "Neue Unterlage" }).first().click();
    await page.locator("[data-ablegen-auswahl]").waitFor();
    return "Datei-Organizer erreicht, „Neue Unterlage“ öffnet das Ablegen-Menü";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Unterlage drucken und Ablegen"));
