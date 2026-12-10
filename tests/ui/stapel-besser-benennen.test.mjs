// 2.28.115 Block C2 (Klaus 10.12.2026): „✦ Mit KI besser benennen“ im Eingang für schon abgelegte Briefe mit nichtssagendem Titel
// („20261209 1449“). Nur diese kommen in den Auftrag; zurück kommt „Absender – Art – Datum“ als Vorschlag, umbenannt wird erst nach
// „Umbenennen“: der Eintrag in der Akte und die lesbare Kopie (Name und Titel in der PDF). Ein guter Titel bleibt. Erfundene Briefe, kein Netz.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { stapel } from "./_stapel-briefe.mjs";
import { readFile } from "node:fs/promises";

const app = await startApp();
const browser = await launchBrowser();
async function textPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const { PDFDocument, StandardFonts } = window.PDFLib;
    const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
    const tb = await PDFDocument.load(new Uint8Array(await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer()));
    for (const s of seiten) {
      if (s.trennblatt) { const [p] = await doc.copyPages(tb, [0]); doc.addPage(p); continue; }
      const p = doc.addPage([595.28, 841.89]);
      for (const z of s.zeilen || []) { const gr = Math.round((z.gr || 1.6) / 100 * 595.28 * 0.75); p.drawText(z.text, { x: z.x / 100 * 595.28, y: 841.89 * (1 - z.y / 100) - gr, size: gr, font }); }
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
const kopien = (page) => page.evaluate(async () => {
  const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("Archiv-Benennen"); const out = [];
  for await (const [name, h] of d.entries()) { const k = await window.PDFLib.PDFDocument.load(new Uint8Array(await (await h.getFile()).arrayBuffer()), { updateMetadata: false }); out.push({ name, titel: k.getTitle() }); }
  return out.sort((a, b) => a.name.localeCompare(b.name));
});

try {
  const ctx = await browser.newContext({ ...DESKTOP, acceptDownloads: true }); await ctx.addInitScript(directoryPickerStub);
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  await page.addInitScript(() => { window.open = () => null; });
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  const st = stapel([0, 3], { mitTrennblatt: true });
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Benennen.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, st.seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]");
  await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
  await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
  await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 2 && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), null, { timeout: 300000 });
  let guterTitel = "", vorher = [];
  await step("Abgelegt mit lesbarer Kopie: Brief 1 mit nichtssagendem Titel, Brief 2 mit gutem", async () => {
    await page.locator('[data-stapel-karte="1"] [data-feld=titel]').fill("20261209 1449");
    guterTitel = await page.locator('[data-stapel-karte="2"] [data-feld=titel]').inputValue();
    await page.check("[data-stapel-kopie]");
    await page.evaluate(() => { window.__naechsterOrdner = "Archiv-Benennen"; });
    await page.click("[data-stapel-kopie-ordner]"); await page.waitForSelector("[data-stapel-kopie-ordnername]");
    await page.click("[data-stapel-alle-stimmen]"); await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 300000 });
    vorher = await kopien(page);
    await page.click("[data-stapel-fertig]");
    return soll(vorher.length === 2 && vorher.some((k) => k.titel === "20261209 1449"), vorher) && vorher.map((k) => k.name).join(" · ");
  });
  await step("Eingang: „✦ Mit KI besser benennen (1)“ – nur der Brief mit nichtssagendem Titel", async () => {
    await footer(page, "Eingang");
    const k = page.locator("[data-eingang-besser-benennen]"); await k.waitFor({ timeout: 20000 });
    return soll(await k.getAttribute("data-eingang-besser-benennen") === "1", await k.innerText()) && await k.innerText();
  });
  await step("Auftrag nur mit diesem Brief, pseudonymisiert; Vorschlag „Absender – Art – Datum“, nichts geändert vor „Umbenennen“", async () => {
    await page.click("[data-eingang-besser-benennen]");
    const dlg = page.locator("[data-ki-sortieren]"); await dlg.waitFor();
    const [dl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-ki-datei]").click()]);
    const auftrag = await readFile(await dl.path(), "utf8");
    soll(/=== D01 ===/.test(auftrag) && !/=== D02 ===/.test(auftrag) && /Stadtwerke Musterhausen/.test(auftrag) && !/Erika Muster/.test(auftrag), auftrag.slice(0, 500));
    await dlg.locator("[data-ki-antwort]").fill("```json\n" + JSON.stringify({ plan: [{ kennung: "D01", bereich: "Energie & Versorgung", art: "Abrechnung", absender: "Stadtwerke Musterhausen", begruendung: "Strom.", sicher: "hoch" }] }) + "\n```");
    await dlg.locator("[data-ki-lesen]").click(); await dlg.locator("[data-ki-uebernehmen]").click(); await dlg.waitFor({ state: "detached" });
    const fenster = page.locator("[data-besser-benennen]"); await fenster.waitFor();
    const neu = await fenster.locator("[data-benennen-neu]").inputValue(); const zeilen = await fenster.locator("[data-benennen-zeile]").count();
    const unveraendert = (await kopien(page)).map((k) => k.name).join() === vorher.map((k) => k.name).join();
    return soll(zeilen === 1 && /^Stadtwerke Musterhausen – Abrechnung – \d\d\.\d\d\.2026$/.test(neu) && unveraendert, { zeilen, neu, unveraendert }) && neu;
  });
  let neuerTitel = "";
  await step("„Umbenennen (1)“: Eintrag in der Akte und lesbare Kopie (Name und PDF-Titel) umbenannt; der gute Brief bleibt", async () => {
    const fenster = page.locator("[data-besser-benennen]");
    neuerTitel = await fenster.locator("[data-benennen-neu]").inputValue();
    await fenster.locator("[data-benennen-los]").click();
    const e = await fenster.locator("[data-besser-benennen-ergebnis]").innerText();
    const nachher = await kopien(page);
    const k1 = nachher.find((k) => k.titel === neuerTitel), k2 = nachher.find((k) => k.titel === guterTitel);
    soll(/1 Brief umbenannt/.test(e) && /1 lesbare Kopie/.test(e) && nachher.length === 2 && k1 && /_Stadtwerke-Musterhausen_Abrechnung\.pdf$/.test(k1.name) && k2 && vorher.some((v) => v.name === k2.name), { e, nachher });
    await fenster.locator("button", { hasText: "Fertig" }).click();
    return `${e.replace(/\s+/g, " ")} · ${k1.name}`;
  });
  await step("Eingangszeile zeigt den neuen Titel aus der Akte; der Knopf ist weg (nichts mehr schlecht benannt)", async () => {
    const weg = !(await page.locator("[data-eingang-besser-benennen]").count());
    const imEingang = await page.locator(".queue-zeile-titel", { hasText: neuerTitel }).count();
    return soll(!!neuerTitel && weg && imEingang >= 1, { neuerTitel, weg, imEingang }) && "neuer Titel in der Eingangszeile (Bestand der Akte)";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Mit KI besser benennen"));
