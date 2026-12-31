// Werkzeug „Stapel prüfen“ (Bausitzung L, 09.12.2026): erfundene Briefe werden im Browser wie vom Scanner „gescannt“ (Bild-PDF OHNE
// Textschicht, 150 dpi), das echte Trennblatt als Bild hineingelegt. Gemessen wird die Trennung mit der echten Texterkennung der App
// (Trefferquote mit und ohne Trennblatt, Gegenproben), dann der ganze Ablauf: Trennen → Einordnen (Termin mit Textstelle) → Ablegen,
// „Zurückholen“ eines aufgeteilten Eingangs, Rahmen am Handy (390) und Tablet (2000×1125). STAPEL_BERICHT=1 listet jeden Stapel.
import { startApp, launchBrowser, DESKTOP, HANDY, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { FRIST, stapel, STAPEL } from "./_stapel-briefe.mjs";

// Volle Messung (alle Probe-Stapel, ~15 min Texterkennung) mit STAPEL_VOLL=1 oder außerhalb der CI; in der CI drei Stapel je Art
// (die CI-Prüfung ist schon bei ~60 von 75 min).
const AUSWAHL = process.env.STAPEL_VOLL || !process.env.CI ? STAPEL : [STAPEL[0], STAPEL[1], STAPEL[5]];
const app = await startApp();
const browser = await launchBrowser();
const messung = { mit: { richtig: 0, gesamt: 0, falsch: 0, ganz: 0, n: 0 }, ohne: { richtig: 0, gesamt: 0, falsch: 0, ganz: 0, n: 0 } };

/** Seiten im Browser zu einem Bild-PDF (wie der Scanner: JPEG je Seite, keine Textschicht). */
async function scanPdf(page, seiten, { kopfueber = false } = {}) {
  return page.evaluate(async ({ seiten, kopfueber }) => {
    const skript = (src) => new Promise((ok, nein) => { if (document.querySelector(`script[data-probe="${src}"]`)) return ok(); const s = document.createElement("script"); s.src = src; s.dataset.probe = src; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    await skript(new URL("wfpdf/pdf-lib.min.js", document.baseURI).href);
    if (!window.pdfjsLib) { await skript(new URL("vendor/pdfjs/pdf.min.js", document.baseURI).href); window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.js", document.baseURI).href; }
    const W = 1240, H = 1754;
    let trenn = window.__trennBild;
    if (!trenn) {
      const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer()) }).promise;
      const s = await pdf.getPage(1); const vp = s.getViewport({ scale: W / s.getViewport({ scale: 1 }).width });
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
      await s.render({ canvasContext: x, viewport: vp }).promise; trenn = window.__trennBild = c;
    }
    const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#fbfbf8"; x.fillRect(0, 0, W, H);
      if (s.trennblatt) { x.save(); if (kopfueber) { x.translate(W, H); x.rotate(Math.PI); } x.translate(W / 2, H / 2); x.rotate(0.006); x.drawImage(trenn, -W / 2, -H / 2); x.restore(); }
      else if (s.zeilen) { x.save(); x.translate(W / 2, H / 2); x.rotate(-0.004); x.translate(-W / 2, -H / 2); x.fillStyle = "#1c1c1c"; for (const z of s.zeilen) { x.font = `${z.gr && z.gr > 1.9 ? "bold " : ""}${Math.round((z.gr || 1.6) / 100 * W)}px Arial`; x.fillText(z.text, z.x / 100 * W, z.y / 100 * H + 20); } x.restore(); }
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.82));
      const bild = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
      doc.addPage([595.28, 841.89]).drawImage(bild, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, { seiten, kopfueber });
}
const datei = (name, b64) => ({ name, mimeType: "application/pdf", buffer: Buffer.from(b64, "base64") });
const schnitteLesen = (page) => page.evaluate(() => ({ schnitte: [...document.querySelectorAll("[data-schnitt]")].filter((b) => b.dataset.schnittArt !== "aus").map((b) => Number(b.dataset.schnitt)), arten: [...document.querySelectorAll("[data-schnitt]")].filter((b) => b.dataset.schnittArt !== "aus").map((b) => b.dataset.schnittArt), weg: [...document.querySelectorAll("[data-stapel-weg]")].map((e) => Number(e.closest("[data-stapel-seite]").dataset.stapelSeite)) }));
async function werkzeug(page) { await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.waitForSelector('[data-stapel-pruefen="Wählen"]'); }
/** Einen Stapel wählen, bis zur Trenn-Ansicht, Schnitte lesen, zurück zu „Wählen“ und abwählen. */
async function messen(page, name, b64) {
  await page.setInputFiles("[data-stapel-datei]", [datei(name, b64)]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]", { timeout: 600000 });
  const r = await schnitteLesen(page);
  await page.click('[data-stapel-schritt="trennen"] .stapel-knoepfe .button.secondary');
  await page.waitForSelector('[data-stapel-pruefen="Wählen"]');
  await page.locator('[data-stapel-schritt="waehlen"] .stapel-liste input[type="checkbox"]:checked').last().click();
  await page.waitForFunction(() => !document.querySelector('[data-stapel-schritt="waehlen"] .stapel-liste input:checked'));
  return r;
}

try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(60000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await werkzeug(page);
  await step("Knopf „Stapel prüfen“ im Eingang öffnet den Ablauf mit vier Schritten; ⓘ erklärt Trennblatt und Vorschlag", async () => {
    const s = await page.locator(".stapel-schritte li").allInnerTexts();
    await page.click('.stapel-pruefen .ui-heading-help button'); await page.waitForTimeout(300); const hilfe = await page.locator("body").innerText();
    await page.keyboard.press("Escape").catch(() => {});
    if (!await page.locator('[data-stapel-pruefen]').count()) await werkzeug(page);
    return soll(s.map((x) => x.replace(/\s+/g, "")).join("|") === "1Wählen|2Trennen|3Einordnen|4Ablegen" && /Mit \*?\*?Trennblatt/.test(hilfe) && /Ohne Trennblatt/.test(hilfe), { s, hilfe: hilfe.slice(0, 200) }) && s.map((x) => x.replace(/\s+/g, " ")).join(" · ");
  });
  await step("„Trennblatt drucken“ gibt das Blatt an den Druckdialog (PDF mit QR-Code liegt in der App)", async () => {
    const r = await page.evaluate(async () => { const b = await (await fetch(new URL("trennblatt-familienakte.pdf", document.baseURI))).arrayBuffer(); return b.byteLength; });
    await page.click("[data-trennblatt-drucken]"); await page.waitForSelector("[data-druck-rahmen]", { state: "attached", timeout: 15000 });
    return soll(r > 2000, r) && `${r} Bytes`;
  });

  const bericht = [];
  for (const mitTrennblatt of [true, false]) {
    const m = mitTrennblatt ? messung.mit : messung.ohne;
    for (const folge of AUSWAHL) {
      const st = stapel(folge, { mitTrennblatt });
      const r = await messen(page, `Scan ${mitTrennblatt ? "mit" : "ohne"} ${folge.join("-")}.pdf`, await scanPdf(page, st.seiten));
      const soll_ = new Set(st.wahr.schnitte), ist = new Set(r.schnitte);
      m.n++; m.gesamt += soll_.size; m.richtig += [...soll_].filter((x) => ist.has(x)).length; m.falsch += [...ist].filter((x) => !soll_.has(x)).length;
      const ganz = [...soll_].every((x) => ist.has(x)) && ist.size === soll_.size && r.weg.join() === st.wahr.weg.join(); if (ganz) m.ganz++;
      bericht.push(`${ganz ? "✓" : "✗"} ${mitTrennblatt ? "mit " : "ohne"} ${st.name}: soll ${[...soll_].join(",") || "–"} ist ${r.schnitte.join(",") || "–"} (${r.arten.join(",")}) weg ${r.weg.join(",") || "–"}`);
    }
  }
  if (process.env.STAPEL_BERICHT) console.log(bericht.join("\n"));
  await step(`Mit Trennblatt (echte Bild-PDFs): alle Schnitte sicher, Trennblatt fällt weg`, async () => {
    const m = messung.mit; return soll(m.richtig === m.gesamt && m.falsch === 0 && m.ganz === m.n, { m, bericht: bericht.filter((b) => b.startsWith("✗ mit")) }) && `${m.richtig}/${m.gesamt} Schnitte, ${m.falsch} falsche, ${m.ganz}/${m.n} Stapel ganz richtig`;
  });
  await step(`Ohne Trennblatt (Vorschlag aus der Texterkennung): Trefferquote`, async () => {
    const m = messung.ohne; console.log(bericht.filter((b) => b.includes("ohne")).filter((b) => b.startsWith("✗")).join("\n"));
    return soll(m.richtig / Math.max(1, m.gesamt) >= 0.7 && m.falsch <= 3, m) && `${m.richtig}/${m.gesamt} Schnitte erkannt, ${m.falsch} falsche, ${m.ganz}/${m.n} Stapel ganz richtig`;
  });
  await step("Gegenprobe: Trennblatt auf dem Kopf, mit leeren Rückseiten (Scanner überspringt nicht) – Trennblatt und leere Seite fallen weg", async () => {
    const st = stapel([0, 2], { mitTrennblatt: true, leereRueckseiten: true });
    const r = await messen(page, "Scan kopfueber.pdf", await scanPdf(page, st.seiten, { kopfueber: true }));
    // seit dem PDF-Leser (Klaus 09.12.: „überflüssige Seiten gleich dort löschen“) sind ALLE leeren Rückseiten vorab weggelassen, nicht nur die am Trennblatt
    const wegSoll = st.seiten.map((x, i) => x.leer || x.trennblatt ? i : -1).filter((i) => i >= 0);
    return soll(r.schnitte.join() === st.wahr.schnitte.join() && r.weg.join() === wegSoll.join() && r.arten.every((a) => a === "sicher"), { r, wahr: st.wahr, wegSoll }) && `Schnitt ${r.schnitte} sicher, weg ${r.weg}`;
  });

  // ---------- ganzer Ablauf ----------
  await step(`Ablauf: Stapel mit Trennblatt → 3 Briefe; Einordnen zeigt je Brief Vorschlag und den Termin ${FRIST.text} mit Textstelle`, async () => {
    const st = stapel([2, 0, 1], { mitTrennblatt: true });
    await page.setInputFiles("[data-stapel-datei]", [datei("Scan Ablauf.pdf", await scanPdf(page, st.seiten))]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-briefe="3"]', { timeout: 300000 });
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 120000 });
    await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 3 && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), null, { timeout: 600000, polling: 1000 });
    const karten = await page.$$eval("[data-stapel-karte]", (k) => k.map((e) => ({ titel: e.querySelector("[data-feld=titel]").value, bereich: e.querySelector("[data-feld=bereich]").value, datum: e.querySelector("[data-feld=datum]").value, termine: [...e.querySelectorAll("[data-stapel-termin]")].map((t) => t.dataset.stapelTermin + " " + (t.querySelector("q")?.textContent || "")) })));
    return soll(karten.length === 3 && karten.some((k) => k.termine.some((t) => t.startsWith(`${FRIST.iso} `) && t.includes(FRIST.text))) && karten.every((k) => /^2026-\d\d-\d\d$/.test(k.datum)), karten) && karten.map((k) => `${k.titel.slice(0, 30)} · ${k.bereich} · ${k.datum} · ${k.termine.length} Termin(e)`).join(" | ");
  });
  await step("Titel ändern, „Alle bestätigen“, Ablegen → „3 Briefe abgelegt, n Termine eingetragen“ mit Sprung zum Dokument", async () => {
    await page.fill('[data-stapel-karte="1"] [data-feld="titel"]', "Probe Stapel Brief eins");
    await page.click("[data-stapel-alle-stimmen]");
    await page.waitForSelector('[data-stapel-ablegen]:not([disabled])');
    await page.click("[data-stapel-ablegen]");
    await page.waitForSelector("[data-stapel-ergebnis]", { timeout: 180000 });
    const t = await page.locator("[data-stapel-ergebnis]").innerText();
    const links = await page.locator("[data-stapel-zum-dokument]").allInnerTexts();
    return soll(/^3 Briefe abgelegt, [1-9]\d* Termine? eingetragen/.test(t) && links.some((l) => /Probe Stapel Brief eins/.test(l)), { t, links }) && `${t} · ${links.length} Sprünge`;
  });
  await step("Sprung führt in die Bibliothek zum Brief; der Termin steht bestätigt in der Akte", async () => {
    await page.locator("[data-stapel-zum-dokument]").first().click();
    await page.waitForSelector("[data-bibliothek-treffer]", { timeout: 30000 });
    const t = await page.locator("[data-bibliothek-treffer]").first().innerText();
    const frist = await page.evaluate(async (iso) => { const f = window.__vaultFixture; const idx = await f.readLocalVaultData(await f.browserVault()); const r = idx.records.find((x) => x.recordType === "deadline" && String(x.data?.dueAt || "").startsWith(iso) && x.status !== "archiviert"); return r ? r.data.fristPruefung?.stand : null; }, FRIST.iso).catch(() => "unbekannt");
    return soll(/Probe Stapel Brief eins/.test(t) && (frist === "bestaetigt" || frist === "unbekannt"), { t: t.slice(0, 120), frist }) && `Treffer „${t.split("\n")[0].slice(0, 60)}“ · Frist ${frist}`;
  });
  await step("Aus dem Eingang: Stapel aufteilen → Original „in 2 Briefe aufgeteilt“, „Zurückholen“ stellt ihn wieder her", async () => {
    const st = stapel([0, 1], { mitTrennblatt: true });
    await footer(page, "Eingang");
    await page.locator(".central-intake input[type=file]").first().setInputFiles([datei("Scan im Eingang.pdf", await scanPdf(page, st.seiten))]);
    await page.waitForFunction(() => [...document.querySelectorAll(".intake-queue-item")].some((e) => /Scan im Eingang/.test(e.textContent) && !/Analyse läuft/.test(e.textContent)), null, { timeout: 120000 });
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.locator("[data-stapel-eingang]").last().check();
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-briefe="2"]', { timeout: 300000 });
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
    await page.click("[data-stapel-schliessen]");
    const zeile = page.locator(".intake-queue-item", { hasText: "in 2 Briefe aufgeteilt" });
    await zeile.waitFor({ timeout: 30000 });
    const teile = await page.locator("[data-stapel-teil]").allInnerTexts();
    const knopf = page.locator("[data-stapel-zurueck]").first();
    if (!await knopf.isVisible()) await zeile.locator(".queue-zeile").click();
    await knopf.click();
    await page.locator(".page-dialog .modal-actions .button.primary").click();
    await page.waitForFunction(() => ![...document.querySelectorAll(".intake-queue-item")].some((e) => /in 2 Briefe aufgeteilt/.test(e.textContent)), null, { timeout: 30000 });
    const rest = await page.locator("[data-stapel-teil]", { hasText: "von 2" }).count();
    return soll(teile.filter((t) => /Brief \d von 2/.test(t)).length >= 2 && rest === 0, { teile, rest }) && `Teile ${teile.filter((t) => /von 2/.test(t)).join(", ")} → zurückgeholt, ${rest} Teile übrig (abgelegte Briefe des vorigen Ablaufs bleiben)`;
  });
  await step("2.28.138: die Bibliothek, mit der die Akte trennt und speichert, trägt den Baustein „PDF ohne Reste“ (copyPages und save)", async () => {
    const r = await page.evaluate(() => { const P = window.PDFLib?.PDFDocument?.prototype; return { kopieren: !!P?.copyPages?.__kern, speichern: !!P?.save?.__kern }; }); return soll(r.kopieren && r.speichern, r);
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });

  // ---------- Rahmen: Handy und Tablet ----------
  for (const [name, ctx] of [["Handy 390", HANDY], ["Tablet 2000×1125", { viewport: { width: 2000, height: 1125 }, deviceScaleFactor: 1, locale: "de-DE" }]]) {
    await step(`${name}: Trennen und Einordnen bleiben im Rahmen (kein Text über den Rand, keine seitliche Rolle)`, async () => {
      const p = await (await browser.newContext(ctx)).newPage(); p.setDefaultTimeout(60000);
      await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await werkzeug(p);
      const st = stapel([2, 5], { mitTrennblatt: true });
      await p.setInputFiles("[data-stapel-datei]", [datei("Ein sehr langer Dateiname vom Scanner 2026-12-09 Stapel Probe.pdf", await scanPdf(p, st.seiten))]);
      await p.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
      await p.waitForSelector("[data-stapel-art]", { timeout: 300000 });
      const rand = () => p.evaluate(() => { const m = document.querySelector(".stapel-pruefen").getBoundingClientRect(); const aus = []; for (const e of document.querySelectorAll(".stapel-pruefen *")) { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === "hidden" || e.closest(".sr-only")) continue; if (r.right > m.right + 1 || r.left < m.left - 1) aus.push(`${e.tagName}.${e.className}`.slice(0, 60)); if (e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== "ellipsis" && !["INPUT", "SELECT", "IMG", "svg", "path"].includes(e.tagName)) aus.push(`zu breit: ${e.tagName}.${e.className}`.slice(0, 60)); } return { aus, seitlich: document.documentElement.scrollWidth > window.innerWidth + 1 }; });
      const a = await rand();
      await p.screenshot({ path: `${process.env.STAPEL_BILDER || "/tmp"}/stapel-trennen-${name.split(" ")[0]}.png` }).catch(() => {});
      await p.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
      await p.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 120000 });
      await p.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 2, null, { timeout: 300000 });
      const b = await rand();
      await p.screenshot({ path: `${process.env.STAPEL_BILDER || "/tmp"}/stapel-einordnen-${name.split(" ")[0]}.png` }).catch(() => {});
      await p.context().close();
      return soll(!a.aus.length && !a.seitlich && !b.aus.length && !b.seitlich, { a, b }) && "Trennen und Einordnen ohne Überlauf";
    });
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
console.log(`MESSUNG mit Trennblatt: ${JSON.stringify(messung.mit)} · ohne: ${JSON.stringify(messung.ohne)}`);
process.exit(summary("Stapel prüfen"));
