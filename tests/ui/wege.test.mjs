// Wege zählen + Datenschutz der Messung (Hauptsitzung S5, Klaus' Ja 07.12.2026).
// 1) Von der Startseite zählt die Probe die Tipps bis zu Postfach, Eingang, Backup, Kalender, Tagebuch, ✦ und Ablegen
//    (Handy 390 px und Tablet). Mehr als 3 Tipps = rot. Gezählt wird mit der Wegemessung der App selbst.
// 2) Die Messung speichert keinen Text der Akte (Beispielfamilie: Namen, Titel, Dateinamen dürfen im Puffer nicht stehen).
// 3) Schalter in den Einstellungen: Expertenmodus mit Rückfrage, „Wege mitmessen“ nur dort, Bericht auf dem Gerät.
import { readFileSync } from "node:fs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { windowStub } from "./_stubs.mjs";
import { startApp, launchBrowser, DESKTOP, HANDY, ROOT, ready, footer, ruhig, step, soll, summary, collectErrors } from "./_harness.mjs";

const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: "de-DE" };
const GRENZE = 3;
// Klaus 07.12.2026: „nicht stur 3 Klicks, sondern ein sinnvoller Weg“. Eingang → Zuordnung prüfen → Bestätigen hat einen bewussten
// Prüfschritt (Kopfmenü, Eingang, Zuordnung prüfen, Bestätigen) – dort sind 4 Tipps sinnvoll, alle anderen Wege bleiben bei 3.
const GRENZE_PRUEFEN = 4;
const messungAn = () => { try { localStorage.setItem("familienakte-experte", "1"); localStorage.setItem("familienakte-wege-an-v1", String(Date.now() + 5 * 86400000)); } catch { /* ohne Speicher */ } };
const puffer = (page) => page.evaluate(() => localStorage.getItem("familienakte-wege-v1") || "[]");
const ZIELE = [
  { id: "post", sel: "[data-postfach-knopf]", name: "Postfach", fertig: () => document.querySelector("[data-email-wege], [data-postfach]") },
  { id: "eingang", name: "Eingang", fertig: () => /Eingang/.test(document.querySelector(".breadcrumb .pfad-ende")?.textContent || "") },
  { id: "tresor", name: "Backup", fertig: () => document.querySelector("[data-sicherung-karte], [data-zweiter-ort]") },
  { id: "kalender", sel: "[data-mein-kalender-knopf]", name: "Kalender", fertig: () => /Kalender|Termine/.test(document.querySelector(".breadcrumb .pfad-ende")?.textContent || "") },
  { id: "tagebuch", name: "Tagebuch", fertig: () => document.querySelector("[data-notiz-fenster]") },
  { id: "ki", sel: 'button[aria-label="Mit KI arbeiten"]', name: "✦", fertig: () => document.querySelector("[data-ki-weg]") },
  { id: "ablegen", sel: "[data-ablegen-knopf]", name: "Ablegen", fertig: () => document.querySelector("[data-ablegen-auswahl]") },
];

function pdf(name, zeilen) {
  const stream = zeilen.map((z, i) => `BT /F1 12 Tf 50 ${780 - i * 22} Td (${z}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n"; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return { name, mimeType: "application/pdf", buffer: Buffer.from(out, "latin1") };
}
const EINS = pdf("Werkstatt_Rechnung_Probe.pdf", ["Rechnung Werkstatt Probe (erfunden)", "Rechnungsdatum 02.12.2026", "Betrag 120,00 EUR"]);

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [geraet, ctxOpt] of [["Handy 390 px", HANDY], ["Tablet 820 px", TABLET]]) {
    const ctx = await browser.newContext(ctxOpt); await ctx.addInitScript(messungAn);
    const page = await ctx.newPage(); page.setDefaultTimeout(12000);
    for (const z of ZIELE) {
      await step(`${geraet}: Startseite → ${z.name} in höchstens ${GRENZE} Tipps`, async () => {
        await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
        await page.evaluate(() => localStorage.removeItem("familienakte-wege-v1"));
        const knopf = page.locator(z.sel || `[data-kl-knopf="${z.id}"]`).first();
        if (!(await knopf.isVisible().catch(() => false))) await page.locator("[data-kopf-auf]").click();
        else await page.evaluate(() => 0);
        await knopf.click();
        await page.waitForFunction(z.fertig, null, { timeout: 8000 }).catch(() => {});
        const erreicht = await page.evaluate(z.fertig);
        const tipps = JSON.parse(await puffer(page)).filter((e) => e.typ === "klick").length;
        return soll(!!erreicht && tipps <= GRENZE, { tipps, erreicht: !!erreicht, grenze: GRENZE }) && `${tipps} Tipp${tipps === 1 ? "" : "s"}`;
      });
    }
    await ctx.close();
  }

  // Weg „Eingang → Zuordnung prüfen → Bestätigen“ (Handy), gezählt ab Startseite; Inhalt der Datei darf nicht im Puffer stehen
  await step("Handy 390 px: Startseite → Eingang → Zuordnung prüfen → Bestätigen in höchstens 4 Tipps; Dateiname/Inhalt nicht im Puffer", async () => {
    const c = await browser.newContext(HANDY); await c.addInitScript(messungAn); await c.addInitScript(windowStub);
    const p = await c.newPage(); p.setDefaultTimeout(30000);
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await vaultFixture(p);
    await p.evaluate(() => localStorage.removeItem("familienakte-wege-v1"));
    const kn = p.locator('[data-kl-knopf="eingang"]').first(); if (!(await kn.isVisible().catch(() => false))) await p.locator("[data-kopf-auf]").click(); await kn.click();
    await p.locator(".central-intake input[type=file]:not([accept])").setInputFiles([EINS]);
    const zeile = p.locator(".intake-queue-item", { hasText: /Werkstatt|Rechnung/ }).first();
    await zeile.locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
    await zeile.locator("[data-einzeln-pruefen]").click(); const modal = p.locator(".intake-modal"); await modal.waitFor(); await p.waitForTimeout(1500);
    await modal.locator("button[type=submit]").click(); await modal.waitFor({ state: "detached", timeout: 20000 }); await p.waitForTimeout(700);
    const roh = await puffer(p); const l = JSON.parse(roh);
    const tipps = l.filter((e) => e.typ === "klick").length; const ziel = l.some((e) => e.typ === "ziel" && e.k === "Zuordnung bestätigt");
    const leck = /Werkstatt|Rechnung|Probe|Betrag|erfunden/.test(roh);
    await c.close();
    return soll(ziel && !leck && tipps <= GRENZE_PRUEFEN, { tipps, ziel, leck, grenze: GRENZE_PRUEFEN }) && `${tipps} Tipps`;
  });

  // Datenschutz: Beispielfamilie, durch Seiten klicken, dann Puffer nach Namen durchsuchen
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(messungAn);
  const page = await ctx.newPage(); page.setDefaultTimeout(15000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await step("Messung speichert keinen Text der Akte (Namen, Titel, Beispielfirmen)", async () => {
    for (const t of ["Cockpit", "Dokumentenbibliothek", "Eingang", "Familie & Personen"]) { await footer(page, t).catch(() => {}); for (let i = 0; i < 4; i++) { const b = page.locator("main article button, main li button, main .cockpit-todo-main").nth(i); if (await b.count()) await b.click({ timeout: 2000 }).catch(() => {}); } }
    await ruhig(page); await page.waitForTimeout(700);
    const roh = await puffer(page); const l = JSON.parse(roh);
    const quelle = readFileSync(`${ROOT}/app/sample-family.ts`, "utf8");
    const woerter = new Set([...quelle.matchAll(/(?:name|title|titel|givenName|familyName):\s*"([^"]{4,80})"/g)].flatMap((m) => m[1].split(/[\s,.()/-]+/)).filter((w) => w.length >= 5 && !/^(erfunden|Beispiel|Oberbegriff|Versicherung|Krankenversicherung)$/i.test(w)));
    const treffer = [...woerter].filter((w) => roh.includes(w));
    return soll(l.length >= 4 && !treffer.length, { eintraege: l.length, treffer: treffer.slice(0, 8), probe: l.slice(0, 3) }) && `${l.length} Einträge, ${woerter.size} Namenswörter geprüft, kein Treffer`;
  });
  await step("Einstellungen: Expertenmodus mit Rückfrage, „Wege mitmessen“ nur dann, Bericht auf dem Gerät", async () => {
    const c2 = await browser.newContext(DESKTOP); const p = await c2.newPage(); p.setDefaultTimeout(12000);
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p);
    await p.evaluate(() => { localStorage.removeItem("familienakte-experte"); localStorage.removeItem("familienakte-wege-an-v1"); });
    await p.reload({ waitUntil: "networkidle" }); await ready(p);
    await p.locator(".footer-directory button", { hasText: "Einstellungen" }).first().click({ timeout: 4000 }).catch(async () => { await p.evaluate(() => { location.hash = "#einstellungen"; }); });
    await p.locator("[data-experten-karte]").waitFor();
    const vorher = await p.locator("[data-wege-karte]").count();
    await p.locator("[data-experten-schalter]").click();
    const frage = await p.locator("[data-experten-frage]").isVisible();
    await p.locator("[data-experten-ja]").click(); await p.waitForLoadState("networkidle"); await ready(p);
    await p.locator(".footer-directory button", { hasText: "Einstellungen" }).first().click(); await p.locator("[data-wege-karte]").waitFor();
    const messAb = !(await p.locator("[data-wege-schalter]").isChecked());
    await p.locator("[data-wege-schalter]").click();
    const bis = await p.evaluate(() => Number(localStorage.getItem("familienakte-wege-an-v1")));
    const tage = Math.round((bis - Date.now()) / 86400000);
    await p.locator(".footer-directory button", { hasText: "Hilfe" }).first().click().catch(() => {}); await p.waitForTimeout(500);
    await p.locator(".footer-directory button", { hasText: "Einstellungen" }).first().click(); await p.locator("[data-wege-bericht]").waitFor();
    const bericht = (await p.locator("[data-wege-bericht]").innerText()).replace(/\s+/g, " ");
    await c2.close();
    return soll(vorher === 0 && frage && messAb && tage >= 59 && tage <= 60 && /Häufigste Wege/.test(bericht) && /Noch nicht aussagekräftig/.test(bericht) && /Bericht teilen/.test(bericht), { vorher, frage, messAb, tage, bericht: bericht.slice(0, 200) });
  });
  await step("Browser: keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource/.test(e)).length, errors));
  await ctx.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Wege zählen"));
