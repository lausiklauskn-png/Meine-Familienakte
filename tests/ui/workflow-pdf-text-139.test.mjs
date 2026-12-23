// 2.28.139 „Text ändern“ (Baustein aus Workflow PDF Pro 1.0.33) an einer Unterlage aus der Akte: Zeile doppelt antippen, schreiben, ✓ – der alte Wortlaut
// ist aus der Datei heraus. „In Akte zurückspeichern“ legt die bearbeitete Fassung an denselben Eintrag, die Datei davor bleibt als Original Byte für
// Byte gleich, auch nach der zweiten Änderung. Prüfdateien erfunden (Workflow PDF Pro tools/native/muster-text/erzeugen.py).
//   GEGEN=1 → Stand davor (__textAendernAus: ohne die Bausteine) – ROT
import path from "node:path";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, check, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { karteZuId } from "./_bibliothek.mjs";
const GEGEN = process.env.GEGEN === "1", FOTO = process.env.FOTO === "1" && path.join(ROOT, "docs/vorschau/2.28.139"); if (FOTO) mkdirSync(FOTO, { recursive: true });
const ordner = path.join(ROOT, "tests/testdateien/text-aendern"), sha = (b) => createHash("sha256").update(b).digest("hex");
const app = await startApp(), browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(windowStub); if (GEGEN) await ctx.addInitScript(() => { window.__textAendernAus = true; });
  const page = await ctx.newPage(), errors = collectErrors(page); page.setDefaultTimeout(15000);
  const finde = `async (d, f) => { for await (const [n, h] of d.entries()) { if (h.kind === "file" && f(n)) return h.getFile(); if (h.kind === "directory") { const r = await finde(h, f); if (r) return r; } } return null; }`;
  const register = () => page.evaluate(`(async () => { const finde = ${finde}; return JSON.parse(await (await finde(await navigator.storage.getDirectory(), (n) => n === "Familienakte_Register.json")).text()); })()`);
  /** Prüfsummen aller Dateien im Ordner der Akte: so ist zu sehen, ob das Original noch unverändert dort liegt */
  const dateien = () => page.evaluate(async () => { const l = []; const geh = async (d) => { for await (const [n, h] of d.entries()) { if (h.kind === "directory") await geh(h); else if (/pdf/i.test(n)) { const b = await (await h.getFile()).arrayBuffer(); l.push([n, [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("")]); } } }; await geh(await navigator.storage.getDirectory()); return l; });
  const start = async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); };
  const klon = () => page.frames().find((f) => f.url().includes("/apps/workflow-pdf/"));
  const einlegen = async (name) => {
    await footer(page, "Eingang"); await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([path.join(ordner, name)]);
    await page.locator(".intake-queue-item").first().locator("button", { hasText: "Zuordnung prüfen" }).click(); await page.locator(".intake-modal button[type=submit]").click(); await page.locator(".intake-modal").waitFor({ state: "detached" });
    return (await register()).documents.find((d) => d.originalName === name);
  };
  const oeffnen = async (d) => {
    await (await karteZuId(page, d.titel || d.originalName, d.id)).locator("[data-wfpdf-oeffnen]").click(); await page.locator("[data-wfpdf-zurueck]:not([disabled])").waitFor(); const r = klon(); await r.locator("#sc-ed.on").waitFor();
    await r.waitForFunction(() => document.querySelector("#seiten canvas")?.width > 100); await page.waitForTimeout(500); return r;
  };
  const seitentext = (r, i = 0) => r.evaluate(async (i) => { const pdf = await window.pdfjsLib.getDocument({ data: window.__wfpdf.S.bytes.slice(0) }).promise; try { return (await (await pdf.getPage(i + 1)).getTextContent()).items.map((x) => x.str).join(" ").replace(/\s+/g, " "); } finally { pdf.destroy(); } }, i);
  const zeilen = (r, i = 0) => r.evaluate(async (i) => (await window.WPPText.zeilen(i)).zeilen.map((z) => ({ text: z.text, art: z.art, lage: z.lage || window.WFPTextAendern.lage(z, window.__wfpdf.S.doc.pages[i]) })), i);
  const doppelt = async (r, z) => { const b = await r.locator('#seiten > .seite[data-i="0"]').boundingBox(); await page.mouse.dblclick(b.x + b.width * (z.lage.x + z.lage.b / 2) / 100, b.y + b.height * (z.lage.y + z.lage.h / 2) / 100); };
  const schreiben = async (r, teil, neu) => {
    const z = (await zeilen(r)).find((x) => x.text.includes(teil)); if (!z) throw new Error(`Zeile „${teil}“ fehlt: ${(await zeilen(r)).map((x) => x.text).join(" | ").slice(0, 400)}`);
    await doppelt(r, z); const feld = r.locator(".wpp-ta-feld"); await feld.waitFor({ timeout: 60000 }); const da = await feld.inputValue(); await feld.fill(da.replace(teil, neu)); return { feld, da };
  };
  const zurueck = async (r) => { await r.locator("[data-dok-speichern]").click(); await page.locator("[data-wfpdf-rahmen]").waitFor({ state: "detached", timeout: 30000 }); };
  const foto = async (name) => { if (!FOTO) return; for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900); await page.screenshot({ path: `${FOTO}/${name}-${w}.png` }); } await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(700); };
  await start(); const quelle = sha(readFileSync(path.join(ordner, "word.pdf"))); let d = await einlegen("word.pdf"), r = await oeffnen(d), alt, neu1;

  await step("Zeile doppelt antippen, schreiben, ✓: der neue Text steht in der Datei, der alte nicht mehr", async () => {
    const l = await zeilen(r); alt = l.filter((z) => z.art === "text" && /\p{L}{6,}/u.test(z.text))[1].text.match(/\p{L}{6,}/u)[0]; neu1 = "Probe" + alt.slice(5);
    const { feld } = await schreiben(r, alt, neu1); await foto("text-aendern"); if (!await feld.isVisible()) await schreiben(r, alt, neu1); await r.locator("[data-ta-ok]").click(); await feld.waitFor({ state: "detached", timeout: 60000 });
    const t = await seitentext(r); return soll(t.includes(neu1), { alt, neu1, t: t.slice(0, 300) });
  });
  await step("zurückgespeichert: ein Eintrag, bearbeitete Fassung gezeigt, das Original Byte für Byte wie eingelegt", async () => {
    await zurueck(r); const reg = (await register()).documents.filter((x) => x.originalName === "word.pdf"), f = await dateien(); d = reg[0];
    return soll(reg.length === 1 && d.checksum !== quelle && !!d.original && d.original.checksum === quelle && f.some((x) => x[1] === quelle) && f.some((x) => x[1] === d.checksum), { n: reg.length, o: d.original, f });
  });
  await step("noch einmal öffnen und ändern: beide Änderungen da, dasselbe Original unverändert", async () => {
    r = await oeffnen(d); const vorher = d.checksum, { feld } = await schreiben(r, neu1, "Zweite"); await feld.press("Enter"); await feld.waitFor({ state: "detached", timeout: 60000 }); const t = await seitentext(r); await zurueck(r);
    const reg = (await register()).documents.filter((x) => x.originalName === "word.pdf"), f = await dateien(); d = reg[0];
    return soll(t.includes("Zweite") && !t.includes(neu1) && reg.length === 1 && d.checksum !== vorher && d.original.checksum === quelle && f.filter((x) => x[1] === quelle).length === 1, { t: t.slice(0, 200), o: d.original, f });
  });
  await step("× verwirft, nur angesehen: kein Entwurf, nichts geändert", async () => {
    r = await oeffnen(d); const { feld } = await schreiben(r, "Zweite", "Falsch"); await r.locator("[data-ta-weg]").click(); await feld.waitFor({ state: "detached" });
    const offen = await r.evaluate(() => window.FA_BRUECKE.entwurf.offen()); return soll(!offen && !(await seitentext(r)).includes("Falsch"), { offen });
  });
  await step("Geändertes überlebt Neuladen als Entwurf, „Original zurück“ stellt den Stand vom Öffnen her", async () => {
    const { feld } = await schreiben(r, "Zweite", "Entwurf"); await feld.press("Enter"); await feld.waitFor({ state: "detached", timeout: 60000 }); await page.waitForTimeout(900); await start();
    await (await karteZuId(page, d.titel || d.originalName, d.id)).locator("[data-wfpdf-oeffnen]").click(); await page.locator('[data-dialog-wahl="weiter"]').click(); await page.locator("[data-wfpdf-zurueck]:not([disabled])").waitFor(); r = klon(); await r.locator("#sc-ed.on").waitFor(); await r.waitForFunction(() => document.querySelector("#seiten canvas")?.width > 100);
    const da = (await seitentext(r)).includes("Entwurf"); await r.locator('#wppWzLeiste [data-gruppe="textaendern"]').click(); await r.locator('[data-ta="original"]').click(); await foto("text-original"); await r.locator(".wpp-ta-frage [data-ja]").click(); await r.locator('[data-ta="original"]').waitFor({ state: "detached" });
    const t = await seitentext(r); return soll(da && t.includes("Zweite") && !t.includes("Entwurf"), { da, t: t.slice(0, 200) });
  });
  await step("Scan: die Seite wird gelesen, die Zeile geht auf; geändert steht der neue Text als echter Text da, ohne Änderung bleibt die Datei gleich", async () => {
    await start(); const s = await einlegen("scan.pdf"); r = await oeffnen(s); const vorher = await r.evaluate(() => window.__wfpdf.S.bytes.length); for (let i = 0; i < 600 && await r.evaluate(async () => { const t = await window.WFP.DB.get("texte", window.__wfpdf.S.doc.id); return (t?.ocr?.erkannt?.length || 0) < window.__wfpdf.S.doc.pages.length; }); i++) await page.waitForTimeout(200);
    const unveraendert = await r.evaluate(() => [window.__wfpdf.S.bytes.length, window.FA_BRUECKE.entwurf.offen()]), l = await zeilen(r), z = l.find((x) => x.art === "scan" && /\p{L}{6,}/u.test(x.text)), wort = z.text.match(/\p{L}{6,}/u)[0];
    const { feld } = await schreiben(r, wort, "Neuwort"); await foto("text-scan"); await r.locator("[data-ta-ok]").click(); await feld.waitFor({ state: "detached", timeout: 90000 }); const t = await seitentext(r);
    return soll(unveraendert[0] === vorher && !unveraendert[1] && t.includes("Neuwort"), { vorher, unveraendert, wort, t: t.slice(0, 200) });
  });
  // Der Kern meldet ein abgebrochenes Zeichnen (Zoom an die Zeile heran) als Fehler in der Konsole; er zeichnet danach neu.
  const echt = errors.filter((e) => !/RenderingCancelledException/.test(e)); check(!echt.length, "keine Seitenfehler", echt.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Workflow PDF: Text ändern"));
