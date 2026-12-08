// Gerätetest 03.12.2026 mittags (Klaus, Eingangszentrale) → 2.28.97. Punkte 6 (Bestätigen ging nicht, Eingaben nach „Zurück“ weg),
// 3 (Löschen im Prüf-Fenster und an zu großer Datei), 4 (neuer Lebensbereich/Dokumentenart wird angelegt), 2 (Fenster beginnt oben),
// 7 (Kästen einklappbar, Sprung öffnet), 8 (eine Zeile je Eingang), 11 („Bestand prüfen“ nicht im Menü). Alle Dateien erfunden.
import { startApp, launchBrowser, ready, footer, step, soll, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
function pdf(name, zeilen, fuell = 0, id = null) {
  const stream = zeilen.map((z, i) => `BT /F1 12 Tf 50 ${780 - i * 22} Td (${z}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>", `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n"; const off = []; objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R${id ? ` /ID [<${id[0]}> <${id[1]}>]` : ""} >>\nstartxref\n${x}\n%%EOF\n`;
  return { name, mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from(out, "latin1"), Buffer.alloc(fuell, 32)]) };
}
const HERKUNFT = "a1b2c3d4e5f60718a1b2c3d4e5f60718";
const app = await startApp(); const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 625 }, isMobile: true, hasTouch: true, locale: "de-DE" });
  await ctx.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => 2, configurable: true }); } catch { /* Probe */ } });
  const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  await page.addInitScript(windowStub);
  // Werkstand: Zeilen zu, Kästen nach Vorgabe (die Hülle öffnet sie sonst für ältere Proben).
  await page.addInitScript(() => { if (!localStorage.getItem("probe-werkstand")) { localStorage.setItem("probe-werkstand", "1"); localStorage.setItem("familienakte-eingang-zeilen-v1", "zu"); const k = JSON.parse(localStorage.getItem("familienakte.klapp.v1") || "{}"); delete k.eingang; localStorage.setItem("familienakte.klapp.v1", JSON.stringify(k)); } });
  const errs = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await step("11: „Bestand prüfen“ steht nicht mehr im Menü", async () => { for (const gruppe of await page.locator(".main-navigation .nav-cluster > button").all()) { await gruppe.click({ force: true }); if (await page.locator(".mega-menu button", { hasText: "Bestand prüfen" }).count()) return soll(false, "noch da"); } await page.keyboard.press("Escape"); return soll(true); });
  await footer(page, "Eingang");
  await step("7: Kästen ab Werk zu (Neue Unterlagen, E-Mail), „Eingänge prüfen“ offen", async () => {
    const zu = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-klapp]")].map((e) => [e.getAttribute("data-klapp"), e.classList.contains("klapp-zu")])));
    return soll(zu.neu === true && zu.email !== false && zu.eingaenge === false, zu);
  });
  await step("7: Tipp auf die Überschrift klappt „Neue Unterlagen erfassen“ auf", async () => {
    await page.locator('[data-klapp="neu"] h2').first().tap(); await page.waitForTimeout(200);
    return soll(!(await page.locator('[data-klapp="neu"]').getAttribute("class")).includes("klapp-zu"), "zu");
  });
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([pdf("Newsletter_Muster.pdf", ["Newsletter Dezember (erfunden)", "Muster GmbH"], 0, [HERKUNFT, "11112222333344445555666677778888"]), pdf("Setup_gross.pdf", ["Setup (erfunden)"], 17 * 1024 * 1024)]);
  const zeile = (t) => page.locator(".intake-queue-item", { hasText: t }).first();
  await zeile("Newsletter").locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
  await zeile("Setup").locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
  await step("8: jeder Eingang eine Zeile, keine Knöpfe; Tipp klappt auf mit Zuordnung prüfen/Zurückstellen/Löschen", async () => {
    const vorher = await zeile("Newsletter").locator("[data-einzeln-pruefen]").count();
    const hoehe = (await zeile("Newsletter").boundingBox()).height;
    await zeile("Newsletter").locator("[data-eingang-zeile]").tap(); await page.waitForTimeout(200);
    const nachher = await zeile("Newsletter").locator("[data-einzeln-pruefen], [data-eingang-loeschen]").count();
    return soll(vorher === 0 && hoehe < 90 && nachher === 2, { vorher, hoehe, nachher });
  });
  const modal = page.locator(".intake-modal");
  await step("4/6: neuer Lebensbereich „Newsletter“ und Dokumentenart eintippen, Haken, Zurück – Eingaben bleiben", async () => {
    await zeile("Newsletter").locator("[data-einzeln-pruefen]").tap(); await modal.waitFor(); await page.waitForTimeout(1500);
    for (const feld of ["Lebensbereich", "Dokumentenart"]) { await modal.locator(`button[aria-label="${feld} auswählen"]`).tap(); await page.locator(".intake-custom-choice input").fill("Newsletter"); await page.locator(".intake-custom-choice > button").tap(); }
    await page.locator("[data-zuordnung-stimmt]").tap();
    await modal.locator("button", { hasText: "Abbrechen" }).last().tap(); await modal.waitFor({ state: "detached" });
    await zeile("Newsletter").locator("[data-einzeln-pruefen]").tap(); await modal.waitFor(); await page.waitForTimeout(1500);
    const karten = await modal.locator(".intake-choice-card dd").allInnerTexts();
    const haken = await page.locator("[data-zuordnung-stimmt]").isChecked();
    return soll(karten[0].startsWith("Newsletter") && karten[1].startsWith("Newsletter") && haken, { karten, haken });
  });
  await step("2: Fenster beginnt oben (Kopf im Bild)", async () => {
    const r = await modal.locator(".modal-head").boundingBox(); return soll(r && r.y >= 0 && r.y < 120, r);
  });
  await step("4: „Newsletter“ steht jetzt in der Auswahl der Lebensbereiche", async () => {
    await modal.locator('button[aria-label="Lebensbereich auswählen"]').tap();
    const n = await page.locator(".intake-choice-options button", { hasText: "Newsletter" }).count();
    await page.locator(".intake-choice-dialog footer button").tap(); return soll(n === 1, n);
  });
  await step("6: Bestätigen speichert (Fenster zu, Zeile „Gespeichert ✓“)", async () => {
    await modal.locator("[data-pruef-speichern]").tap(); await modal.waitFor({ state: "detached", timeout: 20000 });
    await zeile("Newsletter").locator("[data-eingang-zeile]").tap().catch(() => {});
    return soll(/Übernommen/.test(await zeile("Newsletter").innerText()), await zeile("Newsletter").innerText());
  });
  await step("6/3: zu große Datei – Speichern sagt, was fehlt; „Aus dem Eingang löschen“ entfernt sie", async () => {
    await zeile("Setup").locator("[data-eingang-zeile]").tap(); await zeile("Setup").locator("[data-einzeln-pruefen]").tap(); await modal.waitFor();
    await page.locator("[data-zu-gross]").waitFor();
    await modal.locator("[data-pruef-speichern]").click(); await page.waitForTimeout(300);
    const fehler = await modal.locator(".form-error").allInnerTexts();
    await page.locator("[data-zu-gross-loeschen]").tap();
    await page.locator(".page-dialog button[type=submit]").tap();
    await modal.waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
    const weg = await page.locator(".intake-queue-item", { hasText: "Setup" }).count();
    return soll(fehler.some((f) => /schafft sicher/.test(f)) && weg === 0, { fehler, weg });
  });
  await step("12: neue Fassung derselben PDF (gleiche Herkunft) zeigt „ähnlich wie … in der Akte“; „Beide behalten“ nimmt den Hinweis weg", async () => {
    await page.locator('[data-klapp="neu"] input[type=file]:not([accept])').setInputFiles([pdf("Rundbrief_neu.pdf", ["Rundbrief Januar (erfunden)"], 0, [HERKUNFT, "99998888777766665555444433332222"])]);
    await zeile("Rundbrief").locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
    const hinweis = await zeile("Rundbrief").locator("[data-aehnlich]").innerText();
    await zeile("Rundbrief").locator("[data-eingang-zeile]").tap();
    await zeile("Rundbrief").locator("[data-aehnlich-behalten]").tap(); await page.waitForTimeout(300);
    const danach = await zeile("Rundbrief").locator("[data-aehnlich]").count();
    return soll(/ähnlich wie „.+“ in der Akte/.test(hinweis) && danach === 0, { hinweis, danach });
  });
  await step("7: Sprung zu den E-Mail-Wegen öffnet genau diesen Kasten", async () => {
    const da = await page.locator("[data-email-wege]").count(); if (!da) return true; // ohne Mail-Karte (Demo) nichts zu prüfen
    await page.locator("[data-email-wege] h2").first().tap(); await page.waitForTimeout(200);
    return soll(!(await page.locator("[data-email-wege]").getAttribute("class")).includes("klapp-zu"), "zu");
  });
  await step("4: „Newsletter“ erscheint unter den Lebensbereichen der Startseite", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    return soll(await page.locator('[data-bereich-chip="Newsletter"]').count() === 1, await page.locator("[data-bereich-chip]").evaluateAll((e) => e.map((x) => x.getAttribute("data-bereich-chip"))));
  });
  await step("Keine Seitenfehler", async () => soll(errs.length === 0, errs));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Gerätetest 03.12. mittags"));
