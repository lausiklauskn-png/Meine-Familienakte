// Brief 2026-12-08 Punkte 1, 2, 15, 16 (Klaus 07.12.2026, Tablet 2.28.103): „Übernommen“ im Eingang hat „Löschen“ (nur die Zeile),
// zeigt den Bereich aus der Akte, „Zum Dokument ›“ landet beim Dokument; fehlt das Dokument, sagt die Zeile das und bietet „Neu ablegen“.
// Alle Dateien erfunden.
import { startApp, launchBrowser, DESKTOP, ready, footer, check, step, soll, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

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
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(20000);
  await page.addInitScript(windowStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
  const zeile = () => page.locator(".intake-queue-item", { hasText: /Werkstatt|Rechnung/ }).first();
  const modal = page.locator(".intake-modal");
  const neuLaden = async () => { await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); await footer(page, "Eingang"); await zeile().waitFor(); };

  await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([EINS]);
  await zeile().locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
  await zeile().locator("[data-einzeln-pruefen]").click(); await modal.waitFor();
  await page.waitForTimeout(1500);
  await modal.locator("button[type=submit]").click(); await modal.waitFor({ state: "detached", timeout: 20000 });
  await zeile().locator("[data-gespeichert]").waitFor();
  const doc = (await register()).documents.find((d) => d.originalName === "Werkstatt_Rechnung_Probe.pdf");

  await step("1: „Übernommen“ hat „Löschen“", async () => soll(await zeile().locator("[data-eingang-loeschen]").count() === 1, "kein Löschen"));
  await step("16/2: Bereich im Eingang = Bereich in der Bibliothek (auch nach „Bereich ändern“); „Zum Dokument ›“ landet beim Treffer im Bild", async () => {
    await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.dokumenteBereichSetzen(await f.browserVault(), [id], "Probe-Bereich Zett"); }, doc.id);
    await neuLaden();
    const eingang = (await zeile().locator(".queue-zeile-angaben").innerText()).split(" · ")[1];
    await zeile().locator("[data-zum-dokument]").click();
    const treffer = page.locator(`[data-bibliothek-treffer="${doc.id}"]`); await treffer.waitFor();
    const bibliothek = (await treffer.locator(".library-zeile-titel").first().getAttribute("title")).split(" · ").find((x) => x === "Probe-Bereich Zett");
    await page.waitForTimeout(800); const box = await treffer.boundingBox();
    if (!box || box.y > 1000 || box.y < -50) throw new Error(`2: Treffer nicht im Bild ${JSON.stringify(box)}`);
    await footer(page, "Eingang"); await zeile().waitFor();
    return soll(eingang === bibliothek && bibliothek === "Probe-Bereich Zett", { eingang, bibliothek });
  });
  await step("15: Dokument fehlt in der Akte → Zeile sagt es mit Grund und Tag (2.28.144: endgültig gelöscht), kein „Zum Dokument“, Weg: noch einmal hineingeben", async () => {
    await page.evaluate(async (id) => { const f = window.__vaultFixture; const h = await f.browserVault(); await f.dokumenteAussortieren(h, [id]); await f.dokumenteEndgueltigLoeschen(h, [id]); }, doc.id);
    await neuLaden();
    const text = await zeile().locator("[data-befund-text=geloescht]").innerText();
    const stand = await zeile().locator("[data-eingang-stand]").innerText();
    const zum = await zeile().locator("[data-zum-dokument]").count();
    const loeschen = await zeile().locator("[data-eingang-loeschen]").count();
    return soll(/endgültig gelöscht/.test(stand) && /Am \d\d\.\d\d\.\d{4} endgültig gelöscht/.test(text) && /noch einmal in den Eingang/.test(text) && zum === 0 && loeschen === 1, { stand, text, zum, loeschen });
  });
  await step("15/3: dieselbe Datei geht neu in den Eingang (ein fehlendes Dokument blockiert nicht)", async () => {
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([EINS]);
    await page.waitForFunction(() => document.querySelectorAll(".intake-queue-item").length >= 2);
    await zeile().locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
    return soll(await page.locator(".intake-queue-item", { hasText: /Werkstatt|Rechnung/ }).count() === 2, "kein zweiter Eingang");
  });
  await step("3: solange sie wartet, kommt dieselbe Datei nicht ein drittes Mal hinein", async () => {
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([EINS]);
    await page.waitForTimeout(1500);
    return soll(await page.locator(".intake-queue-item", { hasText: /Werkstatt|Rechnung/ }).count() === 2, "doppelt aufgenommen");
  });
  await step("1: Löschen eines übernommenen Eingangs nimmt nur die Zeile, das Dokument bleibt", async () => {
    await zeile().locator("[data-einzeln-pruefen]").click(); await modal.waitFor(); await page.waitForTimeout(1500);
    await modal.locator("button[type=submit]").click();
    await modal.waitFor({ state: "detached", timeout: 20000 }).catch(async () => { throw new Error("Dialog blieb: " + (await modal.innerText()).replace(/\s+/g, " ").slice(0, 300)); });
    await zeile().locator("[data-gespeichert]").waitFor().catch(async () => { throw new Error("Zeile: " + (await page.locator(".intake-queue-list").innerText()).replace(/\s+/g, " ").slice(0, 400)); });
    const vorher = (await register()).documents.filter((d) => !d.aussortiert).length;
    await zeile().locator("[data-eingang-loeschen]").click();
    const frage = await page.locator(".page-dialog").innerText();
    await page.locator(".page-dialog .modal-actions .button.primary").click();
    await page.waitForTimeout(600);
    const rest = await page.locator(".intake-queue-item", { hasText: /Werkstatt|Rechnung/ }).count() - 1; // die Zeile „nicht mehr in der Akte“ bleibt
    const nachher = (await register()).documents.filter((d) => !d.aussortiert).length;
    return soll(/bleibt in der Akte/.test(frage) && rest === 0 && nachher === vorher, { frage: frage.slice(0, 160), rest, vorher, nachher });
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Eingang: Übernommen und Bibliothek"));
