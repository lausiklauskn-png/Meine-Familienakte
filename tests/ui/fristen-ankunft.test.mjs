// S4 (Klaus 07.12.2026: „keine Frist darf übersehen werden“): Fristen werden beim ANKOMMEN gelesen, nicht erst beim Ablegen.
// Wege hier: PDF über die Dateiwahl, E-Mail (.eml) mit PDF-Anhang (Anhang einzeln gelesen), Bild ohne lesbaren Text (Gegenprobe:
// „Frist nicht prüfbar“). Danach Ablegen: die bei Ankunft angelegte Frist wird verknüpft, nicht doppelt angelegt. Alles erfunden.
import { startApp, launchBrowser, DESKTOP, ready, footer, check, step, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const warte = async (fn, ms) => { const bis = Date.now() + ms; while (Date.now() < bis) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

function pdfText(zeilen) {
  const stream = zeilen.map((z, i) => `BT /F1 11 Tf 40 ${800 - i * 18} Td (${z.replace(/[()\\]/g, "")}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"];
  let out = "%PDF-1.4\n"; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}
const brief = (absender, datum, satz) => ["Kanzlei " + absender + " (erfunden)", "Musterstrasse 12, 12345 Kanzleistadt", `Kanzleistadt, ${datum}`, "Forderung", "Sehr geehrte Damen und Herren,",
  "namens unserer Mandantin fordern wir Sie auf, den offenen Betrag", satz, "auf unser Anderkonto zu ueberweisen.", "Nach fruchtlosem Fristablauf folgen gerichtliche Schritte.", "Mit freundlichen Gruessen"];
const PDF = { name: "Forderung_Kanzlei_Nord.pdf", mimeType: "application/pdf", buffer: pdfText(brief("Nord", "04.10.2030", "von 1.312,40 EUR bis spaetestens zum 21.10.2030")) };
const anhang = pdfText(brief("Sued", "06.10.2030", "von 88,00 EUR bis spaetestens zum 25.10.2030")).toString("base64").replace(/(.{76})/g, "$1\r\n");
const EML = { name: "Mail_Kanzlei_Sued.eml", mimeType: "message/rfc822", buffer: Buffer.from([
  "From: Kanzlei Sued <post@kanzlei-sued.example>", "To: familie@beispiel.example", "Subject: Schreiben als PDF", "Date: Sun, 06 Oct 2030 09:12:00 +0200", "MIME-Version: 1.0",
  'Content-Type: multipart/mixed; boundary="GRENZE"', "", "--GRENZE", "Content-Type: text/plain; charset=utf-8", "", "Sehr geehrte Familie, anbei unser Schreiben als PDF. Mit freundlichen Gruessen, Kanzlei Sued (erfunden)", "",
  "--GRENZE", 'Content-Type: application/pdf; name="Forderung_Sued.pdf"', 'Content-Disposition: attachment; filename="Forderung_Sued.pdf"', "Content-Transfer-Encoding: base64", "", anhang, "--GRENZE--", ""].join("\r\n"), "utf8") };
// 1×1-PNG ohne Text
const BILD = { name: "Foto_leer.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(15000);
  await page.addInitScript(windowStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
  const erkannt = async () => (await register()).records.filter((r) => r.recordType === "deadline" && r.data.fristPruefung?.stand === "erkannt");
  const zeile = (text) => page.locator(".intake-queue-item", { hasText: text }).first();

  const vorherDocs = (await register()).documents.length;
  await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([PDF, EML, BILD]);
  const stand = async () => ({ eingang: await page.evaluate(() => [...document.querySelectorAll(".intake-queue-item")].map((e) => e.textContent.replace(/\s+/g, " ").slice(0, 200))), fristen: (await register()).records.filter((r) => r.data?.fristPruefung).map((r) => [r.data.dueAt, r.data.fristPruefung.stand, r.data.fristPruefung.teil, r.data.title]) });
  await step("PDF über die Dateiwahl: Frist 21.10.2030 sofort „erkannt“, noch bevor abgelegt wird", async () => {
    if (!await warte(async () => (await register()).records.some((r) => r.data?.dueAt === "2030-10-21"), 90000)) throw new Error(JSON.stringify(await stand()));
    const r = (await erkannt()).find((x) => x.data.dueAt === "2030-10-21");
    const docs = (await register()).documents.length;
    return soll(r && r.data.fristPruefung.eingangId && /Forderung|Kanzlei/.test(r.data.title) && docs === vorherDocs, { r: r?.data, docs, vorherDocs });
  });
  await step("E-Mail mit PDF-Anhang: der Anhang wird einzeln gelesen (25.10.2030, Fundstelle „Anhang …“)", async () => {
    if (!await warte(async () => (await register()).records.some((r) => r.data?.dueAt === "2030-10-25"), 120000)) throw new Error(JSON.stringify(await stand()));
    const r = (await erkannt()).find((x) => x.data.dueAt === "2030-10-25");
    return soll(r && /Anhang/.test(r.data.fristPruefung.teil || ""), r?.data);
  });
  await step("Gegenprobe Bild ohne Text: nicht still – „Frist nicht prüfbar – bitte ansehen“ am Eingang", async () => {
    await zeile("Foto leer").locator("[data-frist-nicht-pruefbar]").waitFor({ timeout: 90000 });
    return soll(/nicht prüfbar/.test(await zeile("Foto leer").locator("[data-frist-nicht-pruefbar]").innerText()), "Marke");
  });
  await step("Am Eingang „1 Frist erkannt – bitte bestätigen ›“ führt zur Bestätigung unter Fristen", async () => {
    await zeile("Kanzlei Nord").locator("[data-frist-ankunft]").click();
    await page.locator("[data-fristen-bestaetigen] li.hell").waitFor({ timeout: 10000 });
    return soll(await page.locator("[data-fristen-bestaetigen] li.hell").count() === 1, "hervorgehoben");
  });
  await step("Ablegen (Sammelbestätigung): keine zweite Frist am selben Tag, die vorhandene ist mit der Unterlage verknüpft", async () => {
    await footer(page, "Eingang");
    const leiste = page.locator('[data-auswahl-leiste="Eingänge"]');
    // Auswahl leeren über den Alle-Haken („Auswahl aufheben“ gibt es seit Oberfläche 119 nicht mehr)
    for (let i = 0; i < 2 && (await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl")) !== "0"; i++) { const vor = await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl"); await leiste.locator("[data-auswahl-alle]").click(); await page.waitForFunction((v) => document.querySelector('[data-auswahl-leiste="Eingänge"] [data-auswahl-zahl]')?.dataset.auswahlZahl !== v, vor, { timeout: 8000 }).catch(() => {}); }
    await zeile("Kanzlei Nord").locator("[data-queue-wahl]").click();
    await zeile("Kanzlei Nord").locator("[data-queue-wahl]:checked").waitFor();
    await page.locator('[data-auswahl-leiste="Eingänge"] [data-auswahl-aktion="ablegen"]').click();
    await page.locator("[data-sammel-gespeichert]").waitFor({ timeout: 30000 });
    const d = await register();
    const am21 = d.records.filter((r) => r.recordType === "deadline" && r.data.dueAt === "2030-10-21");
    const doc = d.documents.find((x) => /Kanzlei|Forderung/.test(x.titel || x.fileName || ""));
    const verknuepft = d.relations.some((rel) => rel.fromId === am21[0]?.id && rel.toType === "document" && rel.toId === doc?.id);
    return soll(am21.length === 1 && doc && verknuepft, { n: am21.length, doc: doc?.id, verknuepft });
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Fristen bei Ankunft"));
