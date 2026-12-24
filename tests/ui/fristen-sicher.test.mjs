// Bausitzung S4 (07.12.2026, Klaus: „darf kein Fehler passieren“): Fristen aus Unterlagen tragen die Textstelle, werden von einer
// zweiten Lesung gegengelesen und gelten erst nach Bestätigung. Hier: Ladung mit Stellungnahmefrist und Gerichtstermin – der Kern
// nimmt den Termin, die zweite Lesung die frühere Stellungnahmefrist → rot „bitte gegenlesen“ mit beiden Werten; dann eine ohne
// Blick angelegte Frist („erkannt“) unter „Fristen“ bestätigen. Alle Angaben erfunden.
import { startApp, launchBrowser, wartenBis, DESKTOP, ready, footer, check, step, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

function pdfZeilen(name, zeilen) {
  const stream = zeilen.map((z, i) => `BT /F1 11 Tf 40 ${800 - i * 18} Td (${z.replace(/[()\\]/g, "")}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"];
  let out = "%PDF-1.4\n"; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return { name, mimeType: "application/pdf", buffer: Buffer.from(out, "latin1") };
}
const LADUNG = pdfZeilen("Ladung_Amtsgericht_Wolkenfeld.pdf", ["Amtsgericht Wolkenfeld (erfunden)", "Schlossplatz 2, 12345 Wolkenfeld", "Wolkenfeld, 29.09.2030",
  "Ladung zum Termin", "Sehr geehrter Herr Beispiel,", "in obiger Sache wird Termin zur muendlichen Verhandlung bestimmt auf", "Mittwoch, den 13.11.2030, 9.30 Uhr, Saal 104.",
  "Das persoenliche Erscheinen wird angeordnet.", "Dem Beklagten wird aufgegeben, zu dem Schriftsatz der Klaegerin vom 14.09.2030 bis zum 21.10.2030",
  "schriftlich Stellung zu nehmen. Verspaetetes Vorbringen kann zurueckgewiesen werden.", "Auf Anordnung, Geschaeftsstelle"]);

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(15000);
  await page.addInitScript(windowStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
  const modal = page.locator(".intake-modal");
  const zeile = () => page.locator(".intake-queue-item", { hasText: "Wolkenfeld" }).first();

  await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([LADUNG]);
  await zeile().locator(".badge:not(:has-text('läuft'))").first().waitFor({ timeout: 30000 });
  await step("Prüf-Fenster: Lesungen weichen ab → rot „bitte gegenlesen“, beide Tage mit Textstelle, kein Tag vorgegeben", async () => {
    await zeile().locator("[data-einzeln-pruefen]").first().click().catch(async () => { await zeile().click(); await zeile().locator("[data-einzeln-pruefen]").first().click(); });
    await modal.waitFor();
    await page.waitForFunction(() => /Text gelesen/.test(document.querySelector(".intake-modal")?.textContent || ""), null, { timeout: 30000 });
    await modal.locator("[data-frist-pruefung]").waitFor();
    const abgleich = await modal.locator("[data-frist-pruefung]").getAttribute("data-frist-pruefung");
    const rot = await modal.locator("[data-frist-gegenlesen]").count();
    const wahl = await modal.locator("[data-frist-wahl]").evaluateAll((b) => b.map((x) => x.getAttribute("data-frist-wahl")));
    const zitate = (await modal.locator("[data-frist-zitat]").allInnerTexts()).join(" | ");
    const an = await modal.locator('[data-intake-frist-an="frist"]').isChecked();
    return soll(abgleich === "abweichend" && rot === 1 && wahl.includes("2030-10-21") && wahl.includes("2030-11-13") && /Stellung|21\.10\.2030/.test(zitate) && !an, { abgleich, rot, wahl, zitate, an });
  });
  await step("Tipp auf „21.10.2030 nehmen“ hakt an, setzt den Tag und zeigt den Vorlauf (Postweg, Erinnerung)", async () => {
    await modal.locator('[data-frist-wahl="2030-10-21"]').click();
    const an = await modal.locator('[data-intake-frist-an="frist"]').isChecked();
    const datum = await modal.locator('[data-intake-frist-datum="frist"]').inputValue();
    const vorlauf = await modal.locator("[data-frist-vorlauf]").innerText();
    return soll(an && datum === "2030-10-21" && /Postweg/.test(vorlauf) && /Erinnerung am/.test(vorlauf), { an, datum, vorlauf });
  });
  await step("Speichern: Frist mit Textstelle, beiden Lesungen und „bestätigt“, Erinnerung vor dem Abschicken", async () => {
    await modal.locator("button[type=submit]").click();
    await modal.waitFor({ state: "detached", timeout: 20000 });
    await wartenBis(page, async (tag) => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records.some((r) => r.recordType === "deadline" && r.data.dueAt === tag && r.data.fristPruefung?.stand === "bestaetigt"); }, "2030-10-21", { timeout: 20000 }); // die beim Eingang erkannte Frist wird bestätigt, es kommt kein Eintrag dazu
    const am21 = (await register()).records.filter((r) => r.recordType === "deadline" && r.data.dueAt === "2030-10-21");
    soll(am21.length === 1, { doppelt: am21.length });
    const frist = am21[0];
    const p = frist?.data.fristPruefung;
    const erinnerungen = JSON.stringify(frist?.data.erinnerungen || []);
    return soll(p && p.stand === "bestaetigt" && p.abgleich === "abweichend" && p.erste === "2030-11-13" && p.zweite === "2030-10-21" && p.zitat && /2030-10-0/.test(erinnerungen), { p, erinnerungen });
  });
  await step("„Erkannt – bitte bestätigen“ unter Fristen: Zitat, beide Werte, „Stimmt“ bestätigt mit dem gewählten Tag", async () => {
    await page.evaluate(async () => {
      const f = window.__vaultFixture; const h = await f.browserVault();
      await f.createLocalScheduleBundle(h, { recordType: "deadline", title: "Kündigen bis: Stromvertrag (erfunden)", dueAt: "2030-09-27", references: [],
        fristPruefung: { stand: "erkannt", weg: "ki", art: "kuendigung", zitat: "Kündigungsfrist beträgt 3 Monate zum Vertragsende", seite: null, erste: "2030-09-30", zweite: "2030-09-27", zweiteZitat: "3 Monate · Vertragsende 27.12.2030", abgleich: "abweichend", erkanntAm: "2030-09-01T10:00:00Z" } });
    });
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await footer(page, "Fristen");
    const karte = page.locator("[data-fristen-bestaetigen]"); await karte.waitFor();
    // sofort sichtbar: Fristenliste und Mein Kalender zeigen sie gestrichelt mit „?“; Tipp auf die Marke führt zur Bestätigung
    const id = (await register()).records.find((x) => /Stromvertrag/.test(x.data.title || "")).id;
    const liste = await page.locator(`#termin-${id} [data-frist-erkannt-marke]`).getAttribute("data-frist-erkannt-marke");
    await page.locator('[data-mk-umfang="alle"]').first().click();
    const kal = await page.locator(`li[data-mk-eintrag="${id}"]`).first().getAttribute("data-mk-erkannt");
    await page.locator(`#termin-${id} [data-frist-erkannt-marke]`).click();
    await page.locator(`[data-frist-erkannt="${id}"].hell`).waitFor({ timeout: 5000 });
    soll(liste === "rot", { liste });
    soll(kal === "rot", { kal });
    const zahl = await karte.getAttribute("data-fristen-bestaetigen");
    const text = await karte.innerText();
    const eintrag = karte.locator(`[data-frist-erkannt="${id}"]`);
    await eintrag.locator('[data-frist-wahl="2030-09-30"]').click();
    await eintrag.locator("[data-frist-stimmt]").click();
    await eintrag.waitFor({ state: "detached", timeout: 20000 });
    // 2.28.143: die Karte geht beim Tipp weg, geschrieben wird kurz danach gesammelt
    await page.waitForFunction(() => !Object.keys(localStorage).some((k) => k.startsWith("familienakte-frist-entscheidungen")), null, { timeout: 20000 });
    const r = (await register()).records.find((x) => /Stromvertrag/.test(x.data.title || ""));
    // dazu kommt die bei Ankunft gelesene, noch offene Frist der Ladung (Gerichtstermin) – nichts geht verloren
    return soll(Number(zahl) >= 1 && /Bitte gegenlesen/.test(text) && /Kündigungsfrist beträgt/.test(text) && r.data.fristPruefung.stand === "bestaetigt" && r.data.dueAt === "2030-09-30", { zahl, text: text.slice(0, 200), stand: r?.data.fristPruefung, due: r?.data.dueAt });
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Fristen sicher"));
