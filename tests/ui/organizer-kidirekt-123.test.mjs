// 2.28.123 (Vorschlag DO #177, Klaus' KI-Fund 17.12.): „Direkt mit Claude“ für den Organizer im Rahmen. Die Akte bietet `kiDirekt`
// (derselbe Weg wie „Mit KI bearbeiten“: eigener Schlüssel, Internetschalter); die Brücke legt ihn als DO_RAHMEN.kiDirekt an.
//  • ohne Schlüssel: der Grund kommt zurück (der Organizer bleibt beim Kopier-Weg);
//  • mit Weg: der Auftrag geht durch, der Abbruch aus dem Rahmen kommt als Signal des Fensters der Akte an (fetch nimmt kein fremdes Signal).
// Gegenprobe alter Stand (__kiDirektAlt): kein DO_RAHMEN.kiDirekt.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";

const app = await startApp(); const browser = await launchBrowser();
async function organizer(alt) {
  const ctx = await browser.newContext(DESKTOP);
  if (alt) await ctx.addInitScript(() => { window.__kiDirektAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click();
  await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  return { ctx, page, fr: page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())) };
}
try {
  const { ctx, page, fr } = await organizer(false);
  await step("Ohne Claude-Schlüssel: DO_RAHMEN.kiDirekt ist da und nennt den Grund (der Organizer bleibt beim Kopier-Weg)", async () => {
    const r = await fr.evaluate(async () => { const f = window.DO_RAHMEN?.kiDirekt; if (typeof f !== "function") return { fehlt: true }; return await f(); });
    return soll(!r.fehlt && typeof r.grund === "string" && /Claude-Schlüssel/.test(r.grund) && !r.fragen, r) && r.grund;
  });
  await step("Mit Weg: der Auftrag kommt an, die Antwort zurück; Abbruch aus dem Rahmen bricht mit einem Signal der Akte ab", async () => {
    // der Weg der Akte gestellt (kein echter Schlüssel in der Probe): merkt Auftrag und Signal
    await page.evaluate(() => { window.FamilienakteRahmen.kiDirekt = async () => ({ fragen: (auftrag, signal) => { window.__ki = { auftrag, eigenesSignal: signal instanceof AbortSignal, abgebrochen: false };
      signal.addEventListener("abort", () => { window.__ki.abgebrochen = true; }); return new Promise((ok) => setTimeout(() => ok(`Antwort auf: ${auftrag}`), 300)); } }); });
    const r = await fr.evaluate(async () => { const w = await window.DO_RAHMEN.kiDirekt(); const c = new AbortController();
      const p = w.fragen("Ordne ⟦NAME-1⟧s Lohnsteuerbescheinigung ein.", c.signal); c.abort(); return await p; });
    const ki = await page.evaluate(() => window.__ki);
    return soll(/^Antwort auf: Ordne ⟦NAME-1⟧s/.test(r) && ki.eigenesSignal && ki.abgebrochen && ki.auftrag.includes("⟦NAME-1⟧"), { r, ki }) && `„${r}“ · Signal der Akte, abgebrochen`;
  });
  await ctx.close();
  await step("Gegenprobe alter Stand (__kiDirektAlt): kein DO_RAHMEN.kiDirekt – der Organizer kennt nur den Kopier-Weg", async () => {
    const g = await organizer(true);
    const da = await g.fr.evaluate(() => typeof window.DO_RAHMEN?.kiDirekt);
    await g.ctx.close();
    return soll(da === "undefined", da) && da;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: Direkt mit Claude über die Akte (2.28.123)"));
