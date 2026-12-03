// 12b/12c (Gerätetest 03.12.2026): nach dem Ablegen schreibt die Akte die Fingerabdruck-Liste dieses Geräts verschlüsselt ins Fach
// „familienakte“ (Format Fassung 1, Plan Verteilung im Repo Private-Akte). Nachgestellter Pro-Tresor hält jeden Schreibaufruf fest.
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, footer, collectErrors } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const pdfText = (zeile) => { const stream = `BT /F1 12 Tf 50 780 Td (${zeile}) Tj ET`; const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>", `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n"; const off = []; objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /ID [<a1b2c3d4e5f60718a1b2c3d4e5f60718> <0011223344556677>] >>\nstartxref\n${x}\n%%EOF\n`; return Buffer.from(out, "latin1"); };
const OHNE_TRESOR = false;
const app = await startApp(); const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(`(() => { if (location.origin !== ${JSON.stringify(new URL(app.base).origin)}) return;` + capacitorStub + `
    window.__fa = { status: ${OHNE_TRESOR ? "'gesperrt'" : "'offen'"}, id: 'erfundener-tresor-fa', ort: 'content://erfunden/Family-Projekt', aufrufe: [] };
    const hex = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('');
    window.Capacitor.Plugins.FamilienakteTresor = {
      zustand: async () => ({ status: window.__fa.status, id: window.__fa.id, ort: window.__fa.ort }),
      entsperren: async () => ({ status: window.__fa.status, id: window.__fa.id }), sperren: async () => {},
      speichern: async (a) => { const bytes = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0)); window.__fa.aufrufe.push({ documentId: a.documentId, name: a.name, mime: a.mime, text: a.name.endsWith('.json') ? new TextDecoder().decode(bytes) : '' });
        return { vaultId: a.vaultId, entryId: 'e-' + window.__fa.aufrufe.length, sha256: await hex(bytes), size: bytes.length }; },
      lesen: async () => ({ data: '' }),
    }; })();`);
  await context.addInitScript(windowStub);
  const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.setProDocumentVault(await f.browserVault(), "erfundener-tresor-fa"); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Rechnung_Fingerabdruck.pdf", mimeType: "application/pdf", buffer: pdfText("Rechnung vom 01.12.2026 (erfunden)") }]);
  const zeile = page.locator(".intake-queue-item").first();
  await zeile.locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
  await zeile.locator("[data-einzeln-pruefen]").click(); await page.locator(".intake-modal").waitFor(); await page.waitForTimeout(1000);
  await page.locator(".intake-modal [data-pruef-speichern]").click(); await page.locator(".intake-modal").waitFor({ state: "detached", timeout: 20000 });
  await step(OHNE_TRESOR ? "Gegenprobe: gesperrter Tresor – keine Liste geschrieben" : "Nach dem Ablegen: Liste im Fach „familienakte“, genau im festgelegten Format", async () => {
    // Gebündelt höchstens alle 30 s: warten, bis eine Liste mit der neuen Unterlage geschrieben ist (Gegenprobe: 8 s nichts).
    if (OHNE_TRESOR) await page.waitForTimeout(8000);
    else await page.waitForFunction(() => window.__fa.aufrufe.some((a) => a.name === "fingerabdruecke-familienakte.json" && a.text.includes("a1b2c3d4e5f60718a1b2c3d4e5f60718")), null, { timeout: 45000 }).catch(() => {});
    const aufrufe = await page.evaluate(() => window.__fa.aufrufe);
    const liste = aufrufe.filter((a) => a.name === "fingerabdruecke-familienakte.json");
    if (OHNE_TRESOR) return soll(liste.length === 0, aufrufe);
    const j = JSON.parse(liste.at(-1)?.text || "{}");
    const e = j.eintraege?.[0] || {}; if (process.env.ZEIGEN) console.log("EINTRAEGE", JSON.stringify(j.eintraege));
    const e2 = j.eintraege?.find((x) => x.pdfKennung) || {}; Object.assign(e, e2);
    return soll(liste.length >= 1 && liste.length <= 2 && liste.every((l) => l.documentId === liste[0].documentId) && /^fingerabdruecke-familienakte-[0-9a-f-]+$/.test(liste[0].documentId) && liste[0].mime === "application/json"
      && JSON.stringify(Object.keys(j)) === JSON.stringify(["format", "fassung", "app", "geraet", "stand", "eintraege"]) && j.format === "fingerabdruecke" && j.fassung === 1 && j.app === "familienakte"
      && j.eintraege.length >= 1 && /^[0-9a-f]{64}$/.test(e.sha256) && e.pdfKennung === "a1b2c3d4e5f60718a1b2c3d4e5f60718" && e.groesse > 0 && !/Rechnung vom 01/.test(liste[0].text), { liste: liste.map((l) => l.documentId), j });
  });
  await step("Keine Seitenfehler", async () => soll(errors.length === 0, errors));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Fingerabdruck-Liste"));
