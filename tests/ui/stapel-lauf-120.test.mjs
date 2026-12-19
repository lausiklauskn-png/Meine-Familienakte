// 2.28.120 Punkte 8–10 (HS2 nach Klaus' Tablet-Test der 119): Lesen im Werkzeug „Stapel prüfen“ –
//  • Aktivitätszeichen (Punkte in App-Grün, beim Erkennen anders als beim Lesen) auf derselben Zeile vor dem benannten Balken,
//    Fortschritt „PDF 1 von 1 · Seite x von n · Name.pdf“ (seit 2.28.122); Stillstand → Punkte stehen + „Keine Bewegung seit … · Neu starten“ und „Anhalten“ (seit 2.28.122 ohne das Wort „hängt“);
//  • „Anhalten“ zeigt sofort „Hält an …“ und „Hält nach der aktuellen Seite an“;
//  • „Später weitermachen“ hält auch WÄHREND des Lesens sicher an und merkt den Stand (beim Weitermachen „fortgesetzt“, nicht fertig gelesen);
//  • gesperrte Knöpfe nennen ihren Grund (antippbar, Grund erscheint); Einstellungen › Texterkennung: „PDF mit Text“.
// Fotos 360/1280 in docs/vorschau/oberflaeche-120/. Erfundene, gescannte Briefe (Bild-PDF ohne Textschicht, echte Texterkennung).
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const FOTO = new URL("../../docs/vorschau/oberflaeche-120/", import.meta.url).pathname;
const SEITEN = stapel([0, 2, 5, 1, 3], {}).seiten;

async function scanPdf(page, seiten) {
  return page.evaluate(async (seiten) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const W = 1100, H = Math.round(W * 1.414); const doc = await window.PDFLib.PDFDocument.create();
    for (const s of seiten) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#222";
      for (const z of s.zeilen || []) { x.font = `${Math.round((z.gr || 1.6) / 100 * W)}px Arial`; x.fillText(z.text, z.x / 100 * W, z.y / 100 * H + 20); }
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
  }, seiten);
}
const oeffnen = async (page) => { if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang"); await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.waitForSelector("[data-stapel-pruefen]"); };
const lesenStarten = async (page, pdf, name = "Post Dezember.pdf") => {
  await page.setInputFiles("[data-stapel-datei]", [{ name, mimeType: "application/pdf", buffer: pdf }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-stand] [data-stapel-balken]");
};

async function lauf(groesse, breite) {
  const ctx = await browser.newContext(groesse);
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const pdf = Buffer.from(await scanPdf(page, SEITEN), "base64");
  return { ctx, page, errors, pdf, breite };
}

try {
  // NUR_SPAETER=1: nur der Schritt „Später während des Lesens“ (für die Gegenprobe)
  for (const [groesse, b] of process.env.NUR_SPAETER ? [] : [[{ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" }, 1280], [{ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" }, 360]]) {
    const { ctx, page, errors, pdf } = await lauf(groesse, b);
    await oeffnen(page);
    await step(`${b} px – gesperrter Knopf nennt den Grund: „Weiter (0)“ ist antippbar, der Tipp zeigt „Erst ein PDF wählen …“`, async () => {
      const w = page.locator('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
      const attr = await w.getAttribute("aria-disabled"), titel = await w.getAttribute("title");
      await w.click({ force: true });
      const h = await page.locator("[data-stapel-grund]").innerText().catch(() => "");
      return soll(attr === "true" && /Gesperrt: Erst ein PDF/.test(titel || "") && /Erst ein PDF wählen/.test(h), { attr, titel, h }) && h;
    });
    await lesenStarten(page, pdf);
    await step(`${b} px – Lesen: Punkte vor dem Balken auf derselben Zeile, „PDF 1 von 1 · Seite x von ${SEITEN.length} · Post Dezember.pdf“, beim Erkennen anderes Muster (2.28.123: kurze Zeile, Balken als Linie darunter, ganzer Wortlaut im Hinweis)`, async () => {
      const arten = new Set();
      for (let i = 0; i < 60 && arten.size < 2; i++) { const a = await page.locator("[data-stapel-stand] [data-stapel-aktiv]").getAttribute("data-stapel-aktiv").catch(() => null); if (a) arten.add(a); await page.waitForTimeout(100); }
      const m = await page.evaluate(() => { const p = document.querySelector("[data-stapel-stand]"), a = p.querySelector("[data-stapel-aktiv]").getBoundingClientRect(), bl = p.querySelector("[data-stapel-balken]").getBoundingClientRect(), t = p.querySelector("[data-stapel-stand-text]");
        return { erstPdf: /Erst ein PDF/.test(document.querySelector("[data-stapel-pruefen]").innerText), punkt: p.querySelector("[data-stapel-aktiv] i").getBoundingClientRect().width, mitteA: a.top + a.height / 2, mitteB: t.getBoundingClientRect().top + t.getBoundingClientRect().height / 2, vor: a.right <= t.getBoundingClientRect().left + 1 && bl.top >= a.top, text: t.getAttribute("title") || t.textContent, hoch: p.getBoundingClientRect().height, ueber: document.documentElement.scrollWidth > innerWidth + 1, farbe: getComputedStyle(p.querySelector("[data-stapel-aktiv] i")).backgroundColor }; });
      if (b === 1280) await page.screenshot({ path: `${FOTO}lesen-1280.png` }); else await page.screenshot({ path: `${FOTO}lesen-360.png` });
      return soll(Math.abs(m.mitteA - m.mitteB) < 4 && m.vor && new RegExp(`^PDF 1 von 1 · Seite \\d+ von ${SEITEN.length} · Post Dezember\\.pdf`).test(m.text) && m.hoch <= 32 && !m.ueber && arten.has("erkennen") && m.farbe === "rgb(22, 114, 73)" && m.punkt === 6 && !m.erstPdf, { ...m, arten: [...arten] }) && `${m.text} · ${[...arten].join("/")}`;
    });
    await step(`${b} px – gesperrt während des Lesens: „Trennung stimmt“ nennt „Liest noch …“ (2.28.121, DO über HS3)`, async () => {
      const w = page.locator('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
      const attr = await w.getAttribute("aria-disabled"); await w.click({ force: true });
      const h = await page.locator("[data-stapel-grund]").innerText().catch(() => "");
      return soll(attr === "true" && /Liest noch …/.test(h), { attr, h }) && h;
    });
    await step(`${b} px – Stillstand: Punkte stehen, „Keine Bewegung seit …“, „Neu starten“, „Anhalten“ (seit 2.28.123 hinter ▾) je einmal, kein „hängt“ (Grenze gesenkt, Arbeit als stumm gestellt; Gegenprobe vorher ohne Hinweis)`, async () => {
      const vorher = await page.locator("[data-stapel-haengt]").count();
      await page.evaluate(() => { window.__stapelHerzStumm = true; window.__stapelHaengtAb = 1; });
      await page.waitForSelector("[data-stapel-haengt]", { timeout: 10000 });
      // 2.28.123 (HS4: eine Zeile): bei Stillstand steht „Anhalten“ hinter ▾ – aufklappen und mitzählen
      await page.evaluate(() => document.querySelector('[data-stapel-stand] [data-laufzeile-pfeil="zu"]')?.click());
      await page.waitForSelector("[data-stapel-stand] [data-laufzeile-details] [data-stapel-abbrechen]", { timeout: 5000 });
      const a = await page.locator("[data-stapel-stand] [data-stapel-aktiv]").getAttribute("data-stapel-aktiv");
      const m = await page.evaluate(() => { const p = document.querySelector("[data-stapel-stand]"), r = p.getBoundingClientRect(); const t = p.innerText;
        const ab = [...p.querySelectorAll("*")].filter((e) => e.children.length === 0 && e.textContent.trim() && e.getBoundingClientRect().width > 0).some((e) => { const q = e.getBoundingClientRect(); return q.right > r.right + 1 || q.right > innerWidth + 1; }); // 2.28.123: „…“ am Satz ist gewollt (eine Zeile), nur Überlauf zählt
        const z = (w) => (t.match(new RegExp(w, "g")) || []).length;
        return { t, ab, still: z("Keine Bewegung seit \\d+ (s|min)"), haengtWort: z("hängt"), neu: z("Neu starten"), anhalten: z("Anhalten"), reihe: [...p.querySelectorAll("[data-stapel-aktiv], [data-stapel-haengt], [data-stapel-neu-starten], [data-stapel-abbrechen]")].map((e) => e.getBoundingClientRect().top < 0 ? -1 : e.dataset ? Object.keys(e.dataset)[0] : "") }; });
      if (b === 360) await page.screenshot({ path: `${FOTO}haengt-360.png` });
      await page.evaluate(() => { delete window.__stapelHaengtAb; delete window.__stapelHerzStumm; document.querySelector('[data-stapel-stand] [data-laufzeile-pfeil="auf"]')?.click(); });
      return soll(vorher === 0 && a === "steht" && m.still === 1 && m.haengtWort === 0 && m.neu === 1 && m.anhalten === 1 && !m.ab, { vorher, a, ...m }) && m.t.replace(/\s+/g, " ");
    });
    await step(`${b} px – „Anhalten“: sofort „Hält an …“ und „Hält nach der aktuellen Seite an“, danach angehalten, Seiten gemerkt`, async () => {
      // CI 15.12.2026 (#384): auf dem schnellen CI-Rechner hielt das Lesen so schnell an, dass „Hält an …“ schon wieder weg war, als die Probe
      // las (sie wartete dann 120 s auf eine Zeile, die es nicht mehr gab). Darum zeichnet ein Beobachter jeden Stand ab dem Tipp auf.
      await page.evaluate(() => { const g = (window.__staende = []); const lies = () => { const e = document.querySelector("[data-stapel-stand]"); if (e) g.push(e.innerText); };
        new MutationObserver(lies).observe(document.body, { subtree: true, childList: true, characterData: true }); });
      await page.click("[data-stapel-abbrechen]");
      if (b === 1280) await page.screenshot({ path: `${FOTO}haelt-an-1280.png` }).catch(() => undefined);
      await page.waitForSelector("[data-stapel-hinweis]:has-text('angehalten')", { timeout: 120000 });
      const sofort = (await page.evaluate(() => window.__staende)).find((t) => /Hält an …/.test(t)) || "";
      return soll(/Hält an …/.test(sofort) && /Hält nach der aktuellen Seite an/.test(sofort), sofort) && sofort.replace(/\s+/g, " ");
    });
    await ctx.close();
    if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Detected \d+ diacritics/.test(e)).length) fail(`Seitenfehler ${b}`, errors.join(" | "));
  }

  // Stillstand bei der größten Schriftstufe A··A (150 %), 360 px: nichts abgeschnitten, jedes Wort einmal
  if (!process.env.NUR_SPAETER) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" });
    await ctx.addInitScript(() => { try { localStorage.setItem("pro_schrift_v1", "150"); } catch { /* */ } });
    const page = await ctx.newPage(); page.setDefaultTimeout(120000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const pdf = Buffer.from(await scanPdf(page, SEITEN), "base64");
    await oeffnen(page); await lesenStarten(page, pdf);
    await step("360 px, Schrift 150 % – Stillstand: „Keine Bewegung seit …“, „Neu starten“, „Anhalten“ (hinter ▾) je einmal, eine Zeile (Satz notfalls mit „…“), nichts über den Rand", async () => {
      await page.evaluate(() => { window.__stapelHerzStumm = true; window.__stapelHaengtAb = 1; });
      await page.waitForSelector("[data-stapel-haengt]", { timeout: 10000 });
      // 2.28.123 (HS4: eine Zeile): bei Stillstand steht „Anhalten“ hinter ▾ – aufklappen und mitzählen
      await page.evaluate(() => document.querySelector('[data-stapel-stand] [data-laufzeile-pfeil="zu"]')?.click());
      await page.waitForSelector("[data-stapel-stand] [data-laufzeile-details] [data-stapel-abbrechen]", { timeout: 5000 });
      const m = await page.evaluate(() => { const p = document.querySelector("[data-stapel-stand]"), r = p.getBoundingClientRect(), t = p.innerText;
        const ab = [...p.querySelectorAll("*")].filter((e) => e.children.length === 0 && e.textContent.trim() && e.getBoundingClientRect().width > 0).some((e) => { const q = e.getBoundingClientRect(); return q.right > r.right + 1 || q.right > innerWidth + 1; }); // 2.28.123: „…“ am Satz ist gewollt (eine Zeile), nur Überlauf zählt
        const z = (w) => (t.match(new RegExp(w, "g")) || []).length;
        return { schrift: document.documentElement.style.fontSize, ab, still: z("Keine Bewegung seit \\d+ (s|min)"), neu: z("Neu starten"), anhalten: z("Anhalten") }; });
      await page.screenshot({ path: `${FOTO}haengt-360-schrift150.png` });
      return soll(m.schrift === "150%" && m.still === 1 && m.neu === 1 && m.anhalten === 1 && !m.ab, m) && JSON.stringify(m);
    });
    await step("„hängt“ kommt nirgends mehr vor: weder im Text des Fensters noch in einem Hinweis (title/aria-label) – auch nicht im Stillstand", async () => {
      const f = await page.evaluate(() => { const w = document.querySelector("[data-stapel-pruefen]"); const texte = [w.innerText, ...[...w.querySelectorAll("[title],[aria-label]")].map((e) => `${e.getAttribute("title") || ""} ${e.getAttribute("aria-label") || ""}`)];
        return { still: !!w.querySelector("[data-stapel-haengt]"), funde: texte.filter((t) => /hängt/i.test(t)).map((t) => t.slice(0, 80)) }; });
      await page.evaluate(() => { delete window.__stapelHaengtAb; delete window.__stapelHerzStumm; });
      return soll(f.still && f.funde.length === 0, f) && "kein „hängt“ (im Stillstand geprüft)";
    });
    await ctx.close();
  }

  // „Später weitermachen“ während des Lesens (1280)
  {
    const { ctx, page, pdf } = await lauf({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" }, 1280);
    await oeffnen(page);
    await lesenStarten(page, pdf, "Post Januar.pdf");
    await step("„Später weitermachen“ WÄHREND des Lesens: Fenster zu, „Angefangene Stapel“ da; Weitermachen liest „fortgesetzt“ weiter (das Lesen hatte angehalten, nicht im Hintergrund fertig gelesen)", async () => {
      await page.waitForFunction(() => /Seite [2-5] von \d/.test(((e) => e?.getAttribute("title") || e?.textContent || "")(document.querySelector("[data-stapel-stand-text]")) || ""), null, { timeout: 120000 });
      const bei = await page.evaluate(() => ((e) => e?.getAttribute("title") || e?.textContent || "")(document.querySelector("[data-stapel-stand-text]")));
      await page.click("[data-stapel-spaeter]"); await page.locator("[data-stapel-pruefen]").waitFor({ state: "detached" });
      await page.locator("[data-angefangene-stapel]").waitFor();
      const karte = await page.locator("[data-angefangene-stapel]").innerText();
      await page.waitForTimeout(4000); // läse er im Hintergrund weiter, wäre er jetzt fertig
      await page.click("[data-angefangen-weiter]");
      await page.waitForSelector('[data-stapel-pruefen="Trennen"]');
      const weiter = await page.waitForFunction(() => { const t = ((e) => e?.getAttribute("title") || e?.textContent || "")(document.querySelector("[data-stapel-stand-text]")) || ""; return /fortgesetzt/.test(t) ? t : document.querySelector("[data-stapel-art]") ? "fertig ohne Fortsetzen" : null; }, null, { timeout: 120000 }).then((h) => h.jsonValue());
      await page.waitForSelector("[data-stapel-briefe]", { timeout: 300000 });
      return soll(/Post Januar/.test(karte) && /fortgesetzt/.test(weiter), { bei, karte, weiter }) && `${bei} → ${weiter}`;
    });
    await ctx.close();
  }
  // Einstellungen › Texterkennung: „PDF mit Text“
  for (const [groesse, b] of [[{ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" }, 1280], [{ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" }, 360]]) {
    const ctx = await browser.newContext(groesse); const page = await ctx.newPage(); page.setDefaultTimeout(60000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step(`${b} px – Einstellungen › Texterkennung: „PDF mit Text“ ab Werk „Vorhandenen Text nutzen“, Wahl „Immer selbst lesen“ gemerkt; Knöpfe ≤ 32 px, kein Umbruch`, async () => {
      await footer(page, "Einstellungen");
      const karte = page.locator("[data-texterkennung-text-karte]"); await karte.scrollIntoViewIfNeeded();
      const ab = await page.locator('[data-texterkennung-text-wahl="nutzen"]').isChecked();
      await page.mouse.move(1, 1); await page.evaluate(() => document.querySelectorAll(".kurzhinweis-blase").forEach((e) => e.remove())); await page.waitForTimeout(700);
      await karte.screenshot({ path: `${FOTO}texterkennung-${b}.png` }); // Foto mit dem Zustand ab Werk (HS2 15.12.)
      await page.locator('[aria-label="PDF mit Text erklären"]').click();
      const hilfe = /automatisch verarbeiten“ liest erst „Schnell“ und schlecht gelesene Seiten „Genau“/.test(await page.locator("body").innerText());
      await page.keyboard.press("Escape").catch(() => undefined);
      await page.locator('[data-texterkennung-text-wahl="selbst"]').locator("..").click();
      const wert = await page.evaluate(() => localStorage.getItem("familienakte-stapel-text-nutzen-v1"));
      const m = await page.evaluate(() => [...document.querySelectorAll("[data-texterkennung-text] label")].map((l) => ({ h: l.getBoundingClientRect().height, t: l.innerText })));
      const hoch = (await karte.boundingBox())?.height || 999;
      return soll(hoch <= 80 && hilfe && ab && wert === "nein" && m.every((x) => x.h <= 32 && !/\n/.test(x.t)), { hoch, ab, wert, m }) && m.map((x) => x.t).join(" / ");
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Lesen 2.28.120 (Aktivitätszeichen, Anhalten, Später, Gründe)"));
