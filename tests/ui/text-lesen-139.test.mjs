// 2.28.139 „Text lesen (n)“ (Wunsch aus der Prüfung nach importierten PDFs): ältere Unterlagen der Bibliothek liest die Akte auf Wunsch
// nachträglich ganz – im Hintergrund auf der Warteliste von „Genau lesen“, alle Seiten (eigene Textebene und gescannte), der ganze Text ist
// danach durchsuchbar, kommende Fristen stehen als „erkannt“ an der Unterlage, die Datei bleibt Byte für Byte gleich. Beim Einlesen einer
// gemischten PDF (Textebene und Scan) liest die Akte die gescannten Seiten nach dem Ablegen von selbst nach. Alles erfunden.
// Gegenprobe (GEGEN=1, Stand bis 2.28.138 über __textLesenAlt): Text der Seiten mit eigener Textebene und der Rest über 20 000 Zeichen fehlen.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll, wartenBis } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bibliothekSuchen, listenZeilen } from "./_bibliothek.mjs";

const GEGEN = process.env.GEGEN === "1";
const app = await startApp(); const browser = await launchBrowser();
const bilder = new URL("../../docs/vorschau/text-lesen-139/", import.meta.url).pathname;
const inTagen = (n) => { const d = new Date(Date.now() + n * 864e5); return { iso: d.toISOString().slice(0, 10), de: d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }) }; };
const FRIST = inTagen(40);

/** Seiten: { text: [...] } mit eigener Textebene, { scan: [...] } als Bild ohne Text */
const pdfBauen = (page, seiten) => page.evaluate(async (seiten) => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const doc = await window.PDFLib.PDFDocument.create(), schrift = await doc.embedFont("Helvetica");
  for (const s of seiten) {
    const p = doc.addPage([595.28, 841.89]);
    if (s.text) { s.text.forEach((t, i) => p.drawText(t, { x: 40, y: 800 - i * 11, size: 8, font: schrift })); continue; }
    const c = document.createElement("canvas"); c.width = 1100; c.height = 1555; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1100, 1555); x.fillStyle = "#111"; x.font = "38px Arial";
    s.scan.forEach((t, i) => x.fillText(t, 80, 160 + i * 70));
    const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    p.drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
}, seiten);
const register = (page) => page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
const fuellung = (n) => Array.from({ length: 60 }, (_, i) => `Bedingung ${n}.${i + 1}: Der Vertrag regelt Lieferung, Abschlag und Ablesung der erfundenen Musterwerke im Einzelnen genau.`);

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", serviceWorkers: "block" });
  if (GEGEN) await ctx.addInitScript(() => { window.__textLesenAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const b64 = await pdfBauen(page, [...Array.from({ length: 6 }, (_, i) => ({ text: i === 1 ? ["Kennwort Kornblume im alten Vertrag der erfundenen Musterwerke", ...fuellung(i + 1)] : fuellung(i + 1) })),
    { text: ["Kennwort Lupinenfeld steht ganz hinten auf der vorletzten Seite", ...fuellung(7)] },
    { scan: ["Musterwerke Beispielstadt", "Sonnenhut Nachtrag", `Bitte zahlen Sie bis zum ${FRIST.de}.`] }]);
  const id = await page.evaluate(async (b64) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const f = window.__vaultFixture, v = await f.browserVault();
    const d = await f.saveLocalDocument(v, new File([u], "alter-vertrag.pdf", { type: "application/pdf" }), { category: "Verträge", documentDate: null, notes: null, titel: "Alter Vertrag Musterwerke" });
    await f.saveLocalDocument(v, new File(["a;b"], "tabelle.csv", { type: "text/csv" }), { category: "Verträge", documentDate: null, notes: null, titel: "Alter Vertrag Tabelle" });
    return d.id;
  }, b64);
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const leiste = page.locator('[data-auswahl-leiste="Dokumente"]');
  const waehlen = async (wort) => { await bibliothekSuchen(page, wort); await leiste.waitFor(); await leiste.locator("[data-auswahl-alle]").click(); };

  if (!GEGEN) await step("Vorher: die Suche findet weder die Textebene der alten Unterlage noch die gescannte Seite", async () => {
    const r = {}; for (const w of ["Kornblume", "Lupinenfeld", "Sonnenhut"]) { await bibliothekSuchen(page, w); r[w] = await listenZeilen(page, "Alter Vertrag Musterwerke").count(); }
    return soll(Object.values(r).every((n) => n === 0), r);
  });
  await waehlen("Alter Vertrag");
  const knopf = leiste.locator('[data-auswahl-aktion="lesen"]');
  await page.screenshot({ path: `${bilder}auswahl-1280.png` });
  if (!GEGEN) await step("Auswahl › „Text lesen (2)“ steht in der Leiste; nach dem Tipp sagt die Liste, was gelesen wird und was nicht geht", async () => {
    const text = (await knopf.innerText()).trim(); await knopf.click();
    await page.getByText("1 Unterlage wird im Hintergrund gelesen").waitFor();
    return soll(text === "Text lesen (2)" && await page.getByText("1 ist weder PDF noch Foto").count() > 0, { text });
  }); else await knopf.click();
  await page.locator("[data-hintergrund-vorgang='genau-lesen']").waitFor().catch(() => undefined);
  if (!GEGEN) await page.screenshot({ path: `${bilder}laeuft-1280.png` });
  await wartenBis(page, async (id) => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).documents.find((d) => d.id === id)?.genau ? true : false; }, id, { timeout: 180000 });
  await wartenBis(page, () => !JSON.parse(localStorage.getItem("familienakte-genau-warteliste-v1") || "{}").liste?.length, null, { timeout: 60000 });

  await step("Alle 8 Seiten gelesen: der volle Text trägt die Textebene (Seite 2 und 7) und die gescannte Seite 8, seitenweise getrennt", async () => {
    const r = await page.evaluate(async (id) => { const f = window.__vaultFixture, v = await f.browserVault(), d = (await f.readLocalVaultData(v)).documents.find((x) => x.id === id), t = await f.dokumentVolltext(v, d); return { seiten: t?.seiten.length, quelle: t?.quelle, s2: t?.text.includes("Kornblume"), s7: t?.text.includes("Lupinenfeld"), s8: /Sonnenhut/i.test(t?.text || ""), genau: d.genau.s.map((x) => x ? x.length > 0 : null) }; }, id);
    return soll(r.seiten === 8 && r.quelle === "genau" && r.s2 && r.s7 && r.s8 && r.genau.slice(0, 7).every((x) => x === null) && r.genau[7] === true, r);
  });
  await step("Danach findet die Suche alle drei Wörter an der alten Unterlage", async () => {
    const r = {}; await page.waitForTimeout(800);
    for (const w of ["Kornblume", "Lupinenfeld", "Sonnenhut"]) { await bibliothekSuchen(page, w); r[w] = await listenZeilen(page, "Alter Vertrag Musterwerke").first().waitFor({ timeout: 8000 }).then(() => 1, () => 0); }
    return soll(Object.values(r).every((n) => n === 1), r);
  });
  await step("Eine kommende Frist auf der gescannten letzten Seite steht einmal als „erkannt“ an der Unterlage", async () => {
    const d = await register(page), f = d.records.filter((x) => x.recordType === "deadline" && String(x.data.dueAt).startsWith(FRIST.iso));
    const dran = f.length === 1 && d.relations.some((r) => r.fromId === f[0].id && r.toId === id);
    return soll(f.length === 1 && dran && f[0].data.fristPruefung?.stand === "erkannt", { fristen: f.map((x) => x.data), dran });
  });
  if (!GEGEN) {
    await step("Noch einmal lesen: kein zweiter Eintrag derselben Frist; das Original ist Byte für Byte gleich", async () => {
      await waehlen("Alter Vertrag Musterwerke"); await knopf.click(); await page.waitForTimeout(500);
      await wartenBis(page, () => !JSON.parse(localStorage.getItem("familienakte-genau-warteliste-v1") || "{}").liste?.length, null, { timeout: 180000 });
      const d = await register(page), n = d.records.filter((x) => x.recordType === "deadline" && String(x.data.dueAt).startsWith(FRIST.iso)).length;
      const gleich = await page.evaluate(async ({ id, b64 }) => { const f = window.__vaultFixture, u = new Uint8Array(await (await f.readLocalDocumentFile(await f.browserVault(), id)).arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t) === b64; }, { id, b64 });
      return soll(n === 1 && gleich, { n, gleich });
    });
    await step("Nur eine Tabelle gewählt: die Liste sagt, dass sich nur PDF und Fotos lesen lassen – nichts wird vorgemerkt", async () => {
      await waehlen("Alter Vertrag Tabelle"); await knopf.click(); await page.getByText("Lesen lassen sich nur PDF und Fotos.").waitFor();
      return soll(!(await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-genau-warteliste-v1") || "{}").liste?.length)), {});
    });
    await step("Handy 360×740: „Text lesen“ steht unter „⋯ Mehr“, die Leiste läuft nicht über", async () => {
      await page.setViewportSize({ width: 360, height: 740 }); await waehlen("Alter Vertrag Musterwerke");
      const breit = await leiste.evaluate((e) => e.scrollWidth <= e.clientWidth + 1);
      await leiste.locator("[data-mehr-menue], [data-aktions-mehr], button[aria-haspopup]").first().click();
      await page.locator('[data-auswahl-aktion="lesen"]').first().waitFor(); await page.screenshot({ path: `${bilder}auswahl-360.png` });
      await page.keyboard.press("Escape"); await page.setViewportSize({ width: 1280, height: 800 });
      return soll(breit, { breit });
    });
  }
  // Einlesen einer gemischten PDF über den Eingang
  const gemischt = await pdfBauen(page, [{ text: ["Rechnung der erfundenen Gartenbau Beispiel GmbH über Pflanzen und Erde", "Rechnungsbetrag 48,20 EUR"] }, { scan: ["Lieferschein", "Rittersporn blau"] }]);
  await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Gartenbau Rechnung.pdf", mimeType: "application/pdf", buffer: Buffer.from(gemischt, "base64") }]);
  await page.locator(".intake-queue-item").first().waitFor();
  await wartenBis(page, () => !document.querySelector(".intake-queue-item .badge")?.textContent?.includes("läuft"));
  await page.locator(".intake-queue-item").first().locator("button", { hasText: "Zuordnung prüfen" }).click();
  await page.locator(".intake-modal").getByText("Text gelesen").first().waitFor();
  const stimmt = page.locator(".intake-modal").getByText("Zuordnung stimmt").first(); if (await stimmt.count()) await stimmt.click();
  await page.locator(".intake-modal button", { hasText: "Geprüft lokal speichern" }).click();
  await step("Gemischte PDF eingelesen: nach dem Ablegen liest die Akte die gescannte Seite von selbst nach, beide Seiten sind im Text", async () => {
    const t = await wartenBis(page, async () => { const f = window.__vaultFixture, d = (await f.readLocalVaultData(await f.browserVault())).documents.find((x) => x.originalName === "Gartenbau Rechnung.pdf"); return d?.genau ? d.textAuszug : null; }, null, { timeout: GEGEN ? 15000 : 120000 }).catch(() => "");
    return soll(/Rittersporn/i.test(t) && /Gartenbau/.test(t), { t: t.slice(0, 200) });
  });
  const schlimm = errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Detected \d+ diacritics/.test(e)); if (schlimm.length) fail("Seitenfehler", schlimm.join(" | "));
  await ctx.close();
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Text lesen 2.28.139"));
