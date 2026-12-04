// Gerätetest 03.12.2026 (Klaus, Fassung 2.28.95 am Tablet): Backup im Ordner des Pro-Tresors – „Abbrechen“ öffnet die Ordnerwahl neu,
// „Passwort anzeigen“ direkt am Kästchen, erledigte Termine bleiben verblasst im Kalender, Ansichten-Leiste einklappbar,
// „So fängst du an“ lässt sich ganz ausblenden.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, soll } from "./_harness.mjs";

const PASSWORT = "Winterapfel-2026!";
const app = await startApp();
const browser = await launchBrowser();
const register = async (page) => { await vaultFixture(page); return page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records; }); };
try {
  // 1) Backup im Ordner des Pro-Tresors (Android, gestelltes Ordner-Plugin).
  const c1 = await browser.newContext(DESKTOP);
  await c1.addInitScript(capacitorStub + "\n" + ordnerStub("android"));
  const page = await c1.newPage(); page.setDefaultTimeout(10000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await footer(page, "Tresor & Backup");
  const frage = page.locator(".page-dialog");
  await step("„Passwort anzeigen“: Kästchen direkt am Wort, Hinweis darunter, Tipp zeigt beide Felder lesbar", async () => {
    await page.locator("button", { hasText: "Backup erstellen" }).click();
    const w = page.locator("[data-sicherung-anlegen]"); await w.waitFor();
    await w.locator('[data-sicherung-art="verschluesselt"] input').check();
    const z = w.locator("[data-passwort-zeigen]");
    const abstand = await z.evaluate((n) => { const k = n.querySelector("input").getBoundingClientRect(), s = n.querySelector("span").getBoundingClientRect(); return Math.round(s.left - k.right); });
    await z.locator("input").check();
    const arten = [await w.locator("[data-passwort]").getAttribute("type"), await w.locator("[data-passwort-wieder]").getAttribute("type")];
    await z.locator("input").uncheck();
    const zurueck = await w.locator("[data-passwort]").getAttribute("type");
    return soll(abstand >= 0 && abstand <= 14 && arten.join() === "text,text" && zurueck === "password", { abstand, arten, zurueck });
  });
  await step("Ordner ist der Pro-Tresor: Rückfrage; „Abbrechen“ öffnet die Ordnerwahl neu statt dieselbe Frage zu wiederholen", async () => {
    await page.evaluate(() => { window.__ordner.dateien.set("R|tresorordner.json", new TextEncoder().encode("{}")); });
    const w = page.locator("[data-sicherung-anlegen]");
    await w.locator("[data-passwort]").fill(PASSWORT); await w.locator("[data-passwort-wieder]").fill(PASSWORT);
    await w.locator("[data-sicherung-los]").click();
    await frage.waitFor(); const text1 = await frage.innerText();
    const vorher = await page.evaluate(() => window.__ordner.gewaehlt.length);
    await frage.locator("button", { hasText: "Abbrechen" }).click();
    // Neue Ordnerwahl: zeigt wieder auf den Pro-Tresor → wieder die Frage; jetzt in der Ordnerwahl selbst abbrechen.
    await frage.waitFor();
    const nachher = await page.evaluate(() => window.__ordner.gewaehlt.length);
    await page.evaluate(() => { window.__ordner.abbrechen = true; });
    await frage.locator("button", { hasText: "Abbrechen" }).click();
    await frage.waitFor({ state: "detached" });
    await page.waitForTimeout(300);
    const geschrieben = await page.evaluate(() => [...window.__ordner.dateien.keys()].filter((k) => /Vollsicherung/.test(k)).length);
    return soll(/Pro-Tresor/.test(text1) && /anderen Datenträger/.test(text1) && nachher === vorher + 1 && geschrieben === 0, { text1: text1.slice(0, 80), vorher, nachher, geschrieben });
  });
  await step("Ein anderer Ordner: Backup läuft ohne Rückfrage durch", async () => {
    await page.evaluate(() => { window.__ordner.abbrechen = false; window.__ordner.dateien.delete("R|tresorordner.json"); });
    await page.locator("button", { hasText: "Backup erstellen" }).click();
    const w = page.locator("[data-sicherung-anlegen]"); await w.waitFor();
    await w.locator('[data-sicherung-art="verschluesselt"] input').check();
    await w.locator("[data-passwort]").fill(PASSWORT); await w.locator("[data-passwort-wieder]").fill(PASSWORT);
    await w.locator("[data-sicherung-los]").click();
    await page.waitForFunction(() => [...window.__ordner.dateien.keys()].some((k) => /Vollsicherung/.test(k)), null, { timeout: 60000 });
    return soll(await frage.count() === 0, "Rückfrage stand noch da");
  });
  await step("Browser: keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, errors));
  await c1.close();

  // 2) Kalender: erledigte Termine bleiben verblasst, Leiste einklappbar; „So fängst du an“ ausblenden.
  const c2 = await browser.newContext(DESKTOP);
  const p2 = await c2.newPage(); p2.setDefaultTimeout(10000);
  const e2 = collectErrors(p2);
  await p2.clock.install({ time: new Date(2026, 11, 3, 10, 0) });
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
  await step("„So fängst du an“ › „Ausblenden“ nimmt den ganzen Kasten weg (auch nach dem Neuladen)", async () => {
    const karte = p2.locator('[data-klapp="erste-schritte"]');
    const da = await karte.count();
    if (da) { if (await karte.getAttribute("data-klapp-offen") !== "ja") await karte.locator("[data-klapp-knopf]").click(); await karte.locator("[data-erste-schritte-aus]").click(); }
    await p2.waitForTimeout(200);
    const weg = await karte.count();
    await p2.reload({ waitUntil: "networkidle" }); await ready(p2);
    return soll(da === 1 && weg === 0 && await karte.count() === 0, { da, weg });
  });
  const kal = p2.locator("[data-mein-kalender]");
  await p2.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();
  let id = "";
  await step("Vergangenen Termin anlegen und abhaken: bleibt an seinem Tag (verblasst, „erledigt“), nicht überfällig, nicht in „Alle offenen“", async () => {
    await kal.locator('[data-mk-tag="2026-12-01"]').first().click();
    await kal.locator("[data-mk-neu]").click();
    await kal.locator("[data-mk-titel]").fill("Zahnarzt Kontrolle");
    await kal.locator("[data-mk-speichern]").click();
    const zeile = kal.locator("[data-mk-eintrag]", { hasText: "Zahnarzt Kontrolle" }).first(); await zeile.waitFor({ timeout: 8000 });
    id = (await register(p2)).find((r) => r.data?.title === "Zahnarzt Kontrolle")?.id || "";
    await zeile.locator("[data-mk-erledigt]").click();
    // Klaus 04.12. (Frage 5): die Tagesliste zeigt nur Offenes – der erledigte steht verblasst im Zeitraum und im Kalenderfeld.
    await kal.locator("[data-mk-erledigt-meldung]").waitFor({ timeout: 8000 });
    const inTag = await kal.locator(`[data-mk-liste="tag"] [data-mk-eintrag="${id}"]`).count();
    await kal.locator('[data-mk-umfang="zeitraum"]').click();
    await kal.locator(`[data-mk-eintrag="${id}"][data-mk-fertig="erledigt"]`).waitFor({ timeout: 8000 });
    const balken = await kal.locator(`[data-mk-balken="${id}"]`).first().evaluate((n) => ({ klasse: n.className, deckung: Number(getComputedStyle(n).opacity) }));
    const status = (await register(p2)).find((r) => r.id === id)?.status;
    const ueber = await kal.locator("[data-mk-ueberfaellig]").count() ? await kal.locator("[data-mk-ueberfaellig]").innerText() : "";
    await kal.locator('[data-mk-umfang="alle"]').click();
    const inAllen = await kal.locator(`[data-mk-liste="alle"] [data-mk-eintrag="${id}"]`).count();
    await kal.locator('[data-mk-umfang="zeitraum"]').click();
    return soll(status === "erledigt" && inTag === 0 && /mk-fertig/.test(balken.klasse) && balken.deckung < 0.6 && !/Zahnarzt/.test(ueber) && inAllen === 0, { status, inTag, balken, ueber, inAllen });
  });
  await step("„Wieder öffnen“ am erledigten Termin macht ihn wieder offen", async () => {
    await kal.locator(`[data-mk-eintrag="${id}"] [data-mk-wieder]`).click();
    await kal.locator(`[data-mk-eintrag="${id}"]:not([data-mk-fertig])`).waitFor({ timeout: 8000 });
    const status = (await register(p2)).find((r) => r.id === id)?.status;
    return soll(status !== "erledigt", status);
  });
  await step("Ansichten-Leiste mit kleinem Pfeil einklappen; bleibt nach dem Neuladen zu", async () => {
    await kal.locator("[data-mk-leiste-pfeil]").click();
    const zu = !(await kal.locator("[data-mk-ansichten]").isVisible());
    await p2.reload({ waitUntil: "networkidle" }); await ready(p2);
    await p2.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();
    const nochZu = !(await kal.locator("[data-mk-ansichten]").isVisible());
    await kal.locator("[data-mk-leiste-pfeil]").click();
    const auf = await kal.locator("[data-mk-ansichten]").isVisible();
    return soll(zu && nochZu && auf, { zu, nochZu, auf });
  });
  await step("Vollbild: die Liste rückt direkt unter den Kalender (kein großer Leerraum)", async () => {
    await kal.locator('[data-mk-ansicht-knopf="w2"]').click();
    await kal.locator("[data-mk-voll]").click();
    const luecke = await kal.evaluate((n) => { const m = n.querySelector(".mk-monat").getBoundingClientRect(), l = n.querySelector(".mk-tagesliste").getBoundingClientRect(); const innen = n.querySelector(".mk-monat .mk-wochen, .mk-monat .mk-raster-zeit, .mk-monat .mk-jahr")?.getBoundingClientRect(); return { zwischen: Math.round(l.top - m.bottom), leer: innen ? Math.round(m.bottom - innen.bottom) : -1 }; });
    await p2.keyboard.press("Escape");
    return soll(luecke.zwischen < 40 && luecke.leer < 120, luecke);
  });
  await step("Browser: keine Seitenfehler", async () => soll(!e2.filter((e) => !/Failed to load resource/.test(e)).length, e2));
  await c2.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Gerätetest 03.12."));
