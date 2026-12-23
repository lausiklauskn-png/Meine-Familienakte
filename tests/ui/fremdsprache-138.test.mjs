// 2.28.138 (HS5, Datenschutz): Text in einer anderen Sprache geht erst nach ausdrücklichem Ja an eine KI – die Maske verdeckt Namen, Anschriften
// und Nummern darin nicht sicher. Ganze Wege mit gestelltem Anthropic (kein echter Aufruf, alles erfunden): Pseudo-Fenster › Kopieren, ✦ › Kopieren
// und Direkt mit Claude (auch „offen“), Organizer im Rahmen. Der Dialog liegt über dem ✦-Fenster und über dem Organizer und zeigt nichts aus dem Text.
// Gegenprobe: GEGEN=1 (__fremdAlt = Stand bis 2.28.137) – ohne Frage hinaus, jeder Weg ROT.
import { startApp, launchBrowser, ready, step, summary, fail, soll, internetAn } from "./_harness.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";
const GEGEN = process.env.GEGEN === "1";
const ENGLISCH = "Dear Mrs Testfield,\nplease pay the invoice by 12 March. You live at 14 Meadow Road, Leeds LS1 4AP. Your passport number is 533401372.";
const DEUTSCH = "Sehr geehrte Frau Testfeld,\nbitte zahlen Sie die Rechnung bis zum 12.03. an die Stadtwerke.";
const bilder = new URL("../../docs/vorschau/fremdsprache-138/", import.meta.url).pathname;
const app = await startApp(); const browser = await launchBrowser();
const seite = async (viewport = { width: 1280, height: 800 }) => {
  const ctx = await browser.newContext({ viewport, permissions: ["clipboard-read", "clipboard-write"], locale: "de-DE" });
  await ctx.addInitScript((gegen) => { window.open = () => null; if (gegen) window.__fremdAlt = true;
    // Fokus in dem Augenblick, in dem die Rückfrage in die Seite kommt (22.12.2026: kam erst danach, in der CI unter Last sichtbar)
    new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches?.(".page-dialog-backdrop") || n.querySelector?.(".page-dialog-backdrop"))) window.__fokusSofort = !!document.activeElement?.hasAttribute("data-dialog-abbrechen"); }).observe(document, { childList: true, subtree: true }); }, GEGEN);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000); const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page);
  await page.evaluate(() => navigator.clipboard.writeText("leer"));
  return { ctx, page, buch };
};
const dialog = (page) => page.locator(".page-dialog");
/** Ist der Dialog wirklich obenauf (nicht vom ✦ oder vom Organizer verdeckt)? Und steht nichts aus dem Text darin? */
const pruefen = async (page, imRahmen = false) => {
  await dialog(page).waitFor({ timeout: GEGEN ? 4000 : 20000 });
  const oben = await page.evaluate(() => [...document.querySelectorAll(".page-dialog button, .page-dialog h2")].every((e) => { const r = e.getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!o && (e.contains(o) || o.contains(e)); }));
  const t = await dialog(page).evaluate((d) => { const k = d.cloneNode(true); k.querySelector("[data-dialog-text]")?.remove(); return k.textContent; });
  // Über dem Organizer ist die Akte gesperrt (inert), bis der Dialog da ist: dort kommt der Fokus gleich danach, sonst schon mit dem ersten Zeichnen.
  if (imRahmen) await page.waitForFunction(() => document.activeElement?.hasAttribute("data-dialog-abbrechen"), null, { timeout: 5000 }).catch(() => {});
  soll(await page.evaluate(() => document.activeElement?.hasAttribute("data-dialog-abbrechen")), "Enter allein gäbe frei"); soll(imRahmen || await page.evaluate(() => window.__fokusSofort === true), "Fokus kam erst nach dem ersten Zeichnen"); soll(oben, "Dialog verdeckt"); soll(/anderen Sprache/.test(t) && !/Testfield|Meadow|533401372/.test(t), t);
};
const nein = (page) => dialog(page).locator("[data-dialog-abbrechen]").click();
const ja = (page) => dialog(page).locator("button[type=submit]").click();
const zwischen = (page) => page.evaluate(() => navigator.clipboard.readText());

const pseudo = () => step("Pseudo-Fenster: englischer Text – Abbrechen kopiert nichts, Ja kopiert, danach keine zweite Frage; deutscher Text ohne Frage", async () => {
  const { ctx, page } = await seite();
  await page.locator("[data-pseudo-knopf]").dispatchEvent("click"); await page.locator("[data-pseudo-fenster]").waitFor();
  await page.locator("[data-pseudo-datei]").setInputFiles({ name: "Brief.txt", mimeType: "text/plain", buffer: Buffer.from(DEUTSCH) });
  await page.locator('[data-pseudo-stueck="D01"]').waitFor(); await page.locator("[data-pseudo-kopieren]").click();
  await page.waitForFunction(() => /^Kopiert/.test(document.querySelector("[data-pseudo-meldung]")?.textContent || ""));
  await page.evaluate(() => navigator.clipboard.writeText("leer"));
  await page.locator("[data-pseudo-datei]").setInputFiles({ name: "Letter.txt", mimeType: "text/plain", buffer: Buffer.from(ENGLISCH) });
  await page.locator('[data-pseudo-stueck="D02"]').waitFor(); await page.locator("[data-pseudo-kopieren]").click();
  await pruefen(page); await page.screenshot({ path: `${bilder}pseudo-1280.png` }); await nein(page);
  await page.waitForFunction(() => /^Nicht weitergegeben/.test(document.querySelector("[data-pseudo-meldung]")?.textContent || "")); const a = await zwischen(page);
  await page.locator("[data-pseudo-kopieren]").click(); await pruefen(page); await ja(page);
  await page.waitForFunction(() => /^Kopiert/.test(document.querySelector("[data-pseudo-meldung]")?.textContent || "")); const b = await zwischen(page);
  await page.evaluate(() => navigator.clipboard.writeText("leer")); await page.locator("[data-pseudo-kopieren]").click();
  await page.waitForTimeout(800); const c = await zwischen(page), noch = await dialog(page).count(); await ctx.close();
  return soll(a === "leer" && b.includes("D02") && c.includes("D02") && noch === 0, { a, b: b.slice(0, 60), noch });
});
const stern = () => step("✦ Mit KI arbeiten (360×740): englischer Wunsch – die Rückfrage liegt über dem Fenster, ohne Ja nichts in der Zwischenablage", async () => {
  const { ctx, page } = await seite({ width: 360, height: 740 });
  await page.locator(".ki-fab").click(); const f = page.locator("[data-ki-weg]"); await f.waitFor();
  const k = f.locator('[data-ki-weg-knopf]:not([data-ki-weg-knopf=claude])').first(); if (await k.count() && await k.getAttribute("aria-checked") !== "true") await k.click();
  await f.locator("[data-ki-zweck=brief]").click(); await f.locator("[data-ki-wunsch]").fill(`Bitte antworten auf:\n${ENGLISCH}`);
  await f.locator("[data-ki-kopieren]").click(); await pruefen(page); await page.screenshot({ path: `${bilder}stern-360.png` });
  await dialog(page).locator("[data-dialog-text] summary").click(); const zeigt = await dialog(page).locator("[data-dialog-text] pre").innerText(); await page.waitForTimeout(150); await page.screenshot({ path: `${bilder}stern-text-360.png` });
  soll(/please pay/.test(zeigt), "Text nicht zu sehen"); await nein(page);
  await page.waitForTimeout(400); const a = await zwischen(page);
  await f.locator("[data-ki-kopieren]").click(); await pruefen(page); await ja(page);
  await page.waitForTimeout(800); const b = await zwischen(page); await ctx.close();
  return soll(a === "leer" && b !== "leer" && b.length > 100, { a, b: b.slice(0, 80) });
});
const schluessel = async (page) => {
  await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor(); await page.locator("[data-ki-weg-knopf=claude]").click();
  await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click(); await page.locator("[data-claude-bereit]").waitFor();
};
const direkt = () => step("Direkt mit Claude: durch die Maske erst nach Ja (ohne Ja 0 Anfragen und ein klarer Satz); „offen“ hat die Person selbst gewählt, keine Frage", async () => {
  const { ctx, page, buch } = await seite(); await schluessel(page); buch.drehbuch = () => antwort([text("Verstanden.")]);
  const f = page.locator("[data-claude]"), senden = async (t) => { await f.locator("[data-claude-frage-feld]").fill(t); await f.locator("[data-claude-senden]").click(); };
  await senden(`Fasse zusammen: ${ENGLISCH}`); await pruefen(page); await page.screenshot({ path: `${bilder}claude-1280.png` }); await nein(page);
  await page.waitForFunction(() => /Nicht weitergegeben/.test(document.querySelector("[data-claude]")?.textContent || "")); const ohne = buch.anfragen.length;
  await f.locator("[data-claude-senden]").waitFor(); await senden(`Fasse zusammen: ${ENGLISCH}`); await pruefen(page); await ja(page);
  await page.waitForFunction(() => /Verstanden\./.test(document.querySelector("[data-claude]")?.textContent || "")); const mit = buch.anfragen.length;
  await f.locator("[data-claude-senden]").waitFor(); await f.locator("[data-claude-modus=offen]").click(); await senden(`${ENGLISCH.replace("Dear", "Hello dear")} See you at the station.`);
  await page.waitForFunction(() => (document.querySelector("[data-claude]")?.textContent.match(/Verstanden\./g) || []).length === 2); const fragt = await dialog(page).count(); await ctx.close();
  return soll(ohne === 0 && mit === 1 && fragt === 0, { ohne, mit, fragt });
});
const organizer = () => step("Organizer in der Akte: vor dem Kopieren und Senden dieselbe Rückfrage, sichtbar über dem Organizer; Nein → zurückgehalten mit Grund", async () => {
  const { ctx, page } = await seite();
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 }); await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())), frage = (t) => fr.evaluate((t) => window.DO_RAHMEN.leckPruefen(t), t);
  const de = await frage(`=== D01 ===\n${DEUTSCH}`); const l1 = frage(`=== D01 ===\n${ENGLISCH}`); await pruefen(page, true); await page.screenshot({ path: `${bilder}organizer-1280.png` }); await nein(page); const a = await l1;
  const l3 = frage(`=== D01 ===\n${DEUTSCH}\n=== D02 ===\n${ENGLISCH}\n=== D03 ===\n${DEUTSCH}`); await pruefen(page, true); await nein(page); const c = await l3, selbst = await fr.evaluate(() => window.DO_RAHMEN.fremdFragt); // nur der fremde Brief bleibt zurück, der Organizer fragt nicht noch einmal
  const l2 = frage(`=== D01 ===\n${ENGLISCH}`); await pruefen(page, true); await ja(page); const b = await l2; await ctx.close();
  soll(selbst === true && c.leck === true && String(c.kennungen) === "D02", { c, selbst });
  return soll(de.leck === false && a.leck === true && /^Nicht weitergegeben/.test(a.grund) && b.leck === false, { de, a, b });
});
for (const w of [pseudo, stern, direkt, organizer]) await w().catch((e) => fail("Ablauf", String(e?.message || e)));
await browser.close(); await app.stop();
process.exit(summary("Text in einer anderen Sprache (2.28.138)"));
