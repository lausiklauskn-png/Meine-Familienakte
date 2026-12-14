// Lesbare Kopie (Klaus 09.12.2026 über die Hauptsitzung): beim Ablegen je Brief zusätzlich eine normale, durchsuchbare PDF in einem Ordner
// seiner Wahl. Gescannter Stapel (Bild-PDF, echte Texterkennung) mit Trennblatt → 2 Briefe; Ordner wählen (gemerkt), Namen JJJJ-MM-TT_Absender_Titel.pdf
// auf der Karte sichtbar und änderbar (verbotene Zeichen fallen weg), Metadaten, Textschicht (pdf.js findet das Wort), zweiter Lauf → _2.
// Gegenprobe: Schalter aus → keine neue Datei im Ordner.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
const datei = (name, b64) => ({ name, mimeType: "application/pdf", buffer: Buffer.from(b64, "base64") });
async function werkzeug(page) { if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.waitForSelector('[data-stapel-pruefen="Wählen"]'); }
async function bisEinordnen(page, name, b64, n) {
  await werkzeug(page);
  await page.setInputFiles("[data-stapel-datei]", [datei(name, b64)]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector(`[data-stapel-briefe="${n}"]`, { timeout: 300000 });
  await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
  await page.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 120000 });
  await page.waitForFunction((n) => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === n && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), n, { timeout: 600000, polling: 1000 });
}
/** Dateien im gestellten Ordner (OPFS) mit Metadaten und Text (pdf.js) */
const ordnerLesen = (page, ordner) => page.evaluate(async (ordner) => {
  const root = await navigator.storage.getDirectory(); const d = await root.getDirectoryHandle(ordner);
  if (!window.pdfjsLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = [...document.querySelectorAll("script[src]")].map((x) => x.src).find((x) => /pdf(\.min)?\.js/.test(x)) || ""; if (!s.src) return ok(); s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const out = [];
  for await (const [name, h] of d.entries()) {
    const b = new Uint8Array(await (await h.getFile()).arrayBuffer());
    const k = await window.PDFLib.PDFDocument.load(b, { updateMetadata: false });
    let text = "";
    if (window.pdfjsLib) { const doc = await window.pdfjsLib.getDocument({ data: b }).promise; for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(" ") + "\n"; }
    out.push({ name, titel: k.getTitle(), verfasser: k.getAuthor(), betreff: k.getSubject(), stich: k.getKeywords(), erstellt: k.getCreationDate()?.toISOString().slice(0, 10), text: text.slice(0, 400), pdfjs: !!window.pdfjsLib });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}, ordner);

try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(directoryPickerStub);
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const st = stapel([2, 0], { mitTrennblatt: true });
  const b64 = await scanPdf(page, st.seiten);
  await bisEinordnen(page, "Scan Kopie.pdf", b64, 2);

  // Paket 119 Punkt 6 (Klaus: „Ablegen (2)“ blieb nach „Alle bestätigen“ grau, ohne Grund): kleine Zeile mit Grund und zwei Auswegen.
  await step("„Ablegen“ gesperrt (Kopie an, kein Ordner) → Grund als Zeile mit „Ordner wählen“ und „ohne Kopie ablegen“; ohne Kopie wieder frei", async () => {
    await page.check("[data-stapel-kopie]");
    await page.click("[data-stapel-alle-stimmen]");
    const vorher = { gesperrt: await page.locator("[data-stapel-ablegen]").isDisabled(), grund: await page.locator("[data-stapel-ablegen-grund]").innerText().catch(() => ""), ordner: await page.locator("[data-stapel-ablegen-grund-ordner]").count() };
    await page.click("[data-stapel-ablegen-ohne-kopie]");
    const nachher = { kopie: await page.locator("[data-stapel-kopie]").isChecked(), gesperrt: await page.locator("[data-stapel-ablegen]").isDisabled(), grund: await page.locator("[data-stapel-ablegen-grund]").count() };
    await page.click("[data-stapel-alle-zuruecknehmen]");
    soll(vorher.gesperrt && /fehlt ein Ordner/.test(vorher.grund) && vorher.ordner === 1 && !nachher.kopie && !nachher.gesperrt && nachher.grund === 0, { vorher, nachher });
    return `vorher: „${vorher.grund.replace(/\s+/g, " ")}“ · nach „ohne Kopie ablegen“: Ablegen frei`;
  });
  await step("Schalter ab Werk aus; einschalten zeigt ⓘ-Hinweis „nicht verschlüsselt“; Ordner wählen, Name je Karte sichtbar", async () => {
    const aus = !await page.locator("[data-stapel-kopie]").isChecked();
    const hilfe = await page.locator("[data-stapel-kopie-zeile] .info-popover, [data-stapel-kopie-zeile] [aria-label='Lesbare Kopie']").count();
    await page.check("[data-stapel-kopie]");
    const gesperrt = await page.locator("[data-stapel-ablegen]").isDisabled();
    await page.evaluate(() => { window.__naechsterOrdner = "Archiv-Probe"; });
    await page.click("[data-stapel-kopie-ordner]");
    await page.waitForSelector("[data-stapel-kopie-ordnername]");
    const namen = await page.$$eval("[data-feld=dateiname]", (e) => e.map((x) => x.value));
    return soll(aus && hilfe > 0 && gesperrt && namen.length === 2 && namen.every((n) => /^\d{4}-\d{2}-\d{2}_[^_]+_.+\.pdf$/.test(n)), { aus, hilfe, gesperrt, namen }) && namen.join(" · ");
  });
  await step("Name änderbar: verbotene Zeichen fallen weg; Ablegen schreibt 2 lesbare Kopien", async () => {
    const f = page.locator("[data-feld=dateiname]").nth(1);
    await f.fill('Mein:Brief*von?"Probe"<2>|.pdf'); await f.blur();
    const gesaeubert = await f.inputValue();
    await page.click("[data-stapel-alle-stimmen]"); await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 300000 });
    const k = await page.locator("[data-stapel-kopien]").innerText({ timeout: 5000 }).catch(async () => `fehlt; Fehler: ${(await page.$$eval(".stapel-pruefen .form-error", (e) => e.map((x) => x.textContent))).join(" | ")}`);
    return soll(!/[:*?"<>|]/.test(gesaeubert) && /^2 lesbare Kopien in „Archiv-Probe“/.test(k), { gesaeubert, k }) && `${gesaeubert} · ${k}`;
  });
  let erste;
  await step("Im Ordner: Namen, Metadaten (Titel, Verfasser, Betreff, Stichwörter, Erstelldatum) und Textschicht (pdf.js findet Wörter des Briefs)", async () => {
    erste = await ordnerLesen(page, "Archiv-Probe");
    const gut = erste.length === 2 && erste.every((d) => d.titel && d.verfasser && d.betreff && d.erstellt) && erste.some((d) => d.name.startsWith("Mein Brief von Probe 2"))
      && erste.every((d) => !d.pdfjs || /[A-Za-zÄÖÜäöü]{4,}/.test(d.text));
    return soll(gut, erste) && erste.map((d) => `${d.name} [${d.titel} · ${d.verfasser} · ${d.betreff} · ${d.erstellt}${d.stich ? ` · ${d.stich}` : ""}] Text: „${d.text.replace(/\s+/g, " ").slice(0, 40)}…“`).join(" | ");
  });
  await step("Zweiter Lauf, gleiche Namen → _2; Ordner gemerkt (keine neue Wahl)", async () => {
    await page.click("[data-stapel-fertig]");
    const st2 = stapel([2], {}); // derselbe erste Brief noch einmal (eigene Datei)
    await bisEinordnen(page, "Scan Kopie 2.pdf", await scanPdf(page, st2.seiten), 1);
    const gemerkt = await page.locator("[data-stapel-kopie]").isChecked() && /Archiv-Probe/.test(await page.locator("[data-stapel-kopie-ordnername]").innerText());
    await page.click("[data-stapel-alle-stimmen]"); await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 300000 });
    const nachher = await ordnerLesen(page, "Archiv-Probe"); const neu = nachher.map((d) => d.name).filter((n) => !erste.some((e) => e.name === n));
    const gewaehlt = await page.evaluate(() => window.__gewaehlteOrdner.length);
    return soll(gemerkt && neu.length === 1 && /_2\.pdf$/.test(neu[0]) && gewaehlt === 1, { gemerkt, neu, gewaehlt }) && `neu: ${neu[0]}`;
  });
  await step("Gegenprobe: Schalter aus → keine neue Datei im Ordner", async () => {
    await page.click("[data-stapel-fertig]");
    const vorher = (await ordnerLesen(page, "Archiv-Probe")).length;
    await bisEinordnen(page, "Scan Kopie 3.pdf", await scanPdf(page, stapel([0], {}).seiten), 1);
    await page.uncheck("[data-stapel-kopie]");
    const feld = await page.locator("[data-feld=dateiname]").count();
    await page.click("[data-stapel-alle-stimmen]"); await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 300000 });
    const nachher = (await ordnerLesen(page, "Archiv-Probe")).length; const meldung = await page.locator("[data-stapel-kopien]").count();
    return soll(nachher === vorher && feld === 0 && meldung === 0, { vorher, nachher, feld, meldung }) && `${vorher} → ${nachher} Dateien`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Lesbare Kopie"));
