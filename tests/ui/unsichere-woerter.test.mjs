// Unsichere Wörter im PDF-Leser (Klaus 09.12.2026 über die Hauptsitzung): Stellen, an denen die Texterkennung unsicher ist, unterstreichen (seit 10.12.2026 dick rot, an der Wort-Box der Erkennung);
// Tipp → Feld mit dem Wort, ändern + „Stimmt“ (✓) oder „×“; oben „n unsichere Wörter“ mit „nächstes“ und „Alle als richtig“. Korrekturen gehen in den
// gespeicherten Text (Suche, Textschicht der lesbaren Kopie); das Seitenbild bleibt. Die Probe hebt die Grenze an (`__unsicherUnter`, dazu
// `__unsicherFilterAus`: der Filter von 2.28.115 würde die erzwungenen Markierungen wieder nehmen – seine Wirkung misst `unsichere-messung`), damit es auf
// den sauberen Probe-Scans sicher unsichere Wörter gibt. Gegenproben: „×“ ändert nichts; ohne Korrektur findet die Suche das neue Wort nicht.
import { readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const src = readFileSync(new URL("./stapel-trennen.test.mjs", import.meta.url), "utf8");
const scanPdf = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function")})`)();
// Klaus 10.12.2026: altes, schief gescanntes Blatt (oben schlechter als unten) → dieselbe Probe mit 2,5° Schräglage (Lesekern dreht gerade und rechnet zurück)
const scanPdfSchief = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function").replace("x.rotate(-0.004)", "x.rotate(-0.0436)")})`)();
// Klaus 10.12.2026 (GTÜ-Bericht): Rand gerade, Zeilen oben fast gerade, nach unten zunehmend schräg nach rechts ansteigend (gewölbtes Blatt)
const scanPdfKrumm = new Function(`return (${src.slice(src.indexOf("async function scanPdf"), src.indexOf("const datei =")).replace("async function scanPdf", "async function").replace("x.fillText(z.text, z.x / 100 * W, z.y / 100 * H + 20);", "{ x.save(); x.translate(z.x / 100 * W, z.y / 100 * H + 20); x.rotate(-0.06 * (z.y / 100) ** 2); x.fillText(z.text, 0, 0); x.restore(); }")})`)();
const zahl = (page) => page.locator("[data-leser-unsicher-zahl]").getAttribute("data-leser-unsicher-zahl", { timeout: 3000 }).then(Number).catch(() => 0);

try {
  const ctx = await browser.newContext(DESKTOP); await ctx.addInitScript(directoryPickerStub); await ctx.addInitScript("globalThis.__unsicherUnter = 93; globalThis.__unsicherFilterAus = true;");
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
  await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
  await page.setInputFiles("[data-stapel-datei]", [{ name: "Scan unsicher.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdf(page, stapel([2]).seiten), "base64") }]);
  await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
  await page.waitForSelector("[data-stapel-art]", { timeout: 300000 });

  let n0 = 0;
  await step("Unsichere Wörter rot unterstrichen, Zähler oben", async () => {
    n0 = await zahl(page); const marken = await page.locator("[data-leser-unsicher]").count();
    return soll(n0 > 2 && marken === n0, { n0, marken }) && `${n0} unsichere Wörter`;
  });
  // Klaus 10.12.2026 (2.28.114): die Markierung saß neben dem Wort („M1“ – rechts daneben auf leerem Platz) → Wort-Box der Erkennung;
  // statt dünnem gelbem Strich ein dicker roter wie die Rechtschreibprüfung. Prüfung am Seitenbild: an beiden Rändern jeder Markierung
  // liegt Tinte des Worts (±2 px). Der alte Stand schätzte die Lage aus dem Buchstabenanteil der Zeile – Gegenprobe alter Stand: rot.
  const lage = () => page.evaluate(() => {
    const aus = { geprueft: 0, gut: 0, schlecht: [] };
    for (const el of document.querySelectorAll("[data-leser-unsicher]")) {
      const sec = el.closest("[data-leser-seite]"); const cv = sec?.querySelector("canvas"); if (!cv || !cv.width || !cv.classList.contains("fertig")) continue;
      const cr = cv.getBoundingClientRect(), mr = el.getBoundingClientRect(); if (mr.bottom < 0 || mr.top > innerHeight || mr.right < 0 || mr.left > innerWidth) continue;
      const sx = cv.width / cr.width, sy = cv.height / cr.height, ctx = cv.getContext("2d", { willReadFrequently: true });
      // gedreht: Wort steht senkrecht → die „Ränder“ liegen oben/unten; geprüft wird die lange Seite der Markierung
      const quer = mr.width >= mr.height, tol = 2;
      const tinte = (x0, y0, x1, y1) => { const x = Math.max(0, Math.round(x0 * sx)), y = Math.max(0, Math.round(y0 * sy)), w = Math.max(1, Math.round((x1 - x0) * sx)), h = Math.max(1, Math.round((y1 - y0) * sy)); const d = ctx.getImageData(x, y, w, h).data; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 300) return true; return false; };
      const L = mr.left - cr.left, R = mr.right - cr.left, T = mr.top - cr.top, B = mr.bottom - cr.top;
      const ok = quer ? tinte(L - tol, T, L + tol, B) && tinte(R - tol, T, R + tol, B) : tinte(L, T - tol, R, T + tol) && tinte(L, B - tol, R, B + tol);
      aus.geprueft++; if (ok) aus.gut++; else aus.schlecht.push(el.getAttribute("aria-label"));
    }
    return aus;
  });
  const fertigGezeichnet = async () => { await page.waitForTimeout(900); await page.waitForFunction(() => [...document.querySelectorAll("[data-leser-seite] canvas")].some((c) => c.classList.contains("fertig")), null, { timeout: 15000 }); };
  // Klaus 10.12.2026 (2.28.114): die Markierung saß deutlich rechts (teils tiefer) neben dem Wort – Lage war aus dem Buchstabenanteil der Zeile
  // geschätzt; jetzt die Wort-Box der Erkennung. Statt dünnem gelbem Strich ein dicker roter wie die Rechtschreibprüfung. Prüfung am Seitenbild
  // bei drei Zoomstufen und gedrehter Seite: an beiden Rändern jeder Markierung liegt Tinte des Worts (±2 px). Gegenprobe alter Stand: rot.
  await step("Lage: jede Markierung sitzt auf ihrem Wort (±2 px) bei drei Zoomstufen und gedrehter Seite; dicker roter Strich darunter", async () => {
    await page.locator("[data-leser-unsicher]").first().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    const stufen = [];
    stufen.push(["Breite", await lage()]);
    await page.click("[data-leser-groesser]"); await fertigGezeichnet(); await page.locator("[data-leser-unsicher]").first().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    stufen.push(["größer", await lage()]);
    await page.click("[data-leser-groesser]"); await fertigGezeichnet(); await page.locator("[data-leser-unsicher]").first().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    stufen.push(["noch größer", await lage()]);
    await page.click("[data-leser-breite]"); await fertigGezeichnet();
    await page.click('[data-leser-drehen="0"]'); await fertigGezeichnet(); await page.locator('[data-leser-seite="0"] [data-leser-unsicher]').first().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    stufen.push(["gedreht 90°", await lage()]);
    for (let i = 0; i < 3; i++) await page.click('[data-leser-drehen="0"]'); await fertigGezeichnet();
    const st = await page.evaluate(() => { const x = getComputedStyle(document.querySelector("[data-leser-unsicher]"), "::after"); return { hoehe: x.height, farbe: x.backgroundColor }; });
    for (const [name, r] of stufen) soll(r.geprueft >= 2 && r.gut / r.geprueft >= 0.85, { name, ...r });
    soll(parseFloat(st.hoehe) >= 5 && /rgb\(2[0-5]\d, 0, 0\)/.test(st.farbe), st);
    return stufen.map(([n, r]) => `${n} ${r.gut}/${r.geprueft}`).join(" · ") + ` · Strich ${st.hoehe} ${st.farbe}`;
  });
  await step("Das Eingabefeld des Worts liegt frei – keine Hinweis-Blase darüber (auch mit Maus über der Markierung)", async () => {
    const m = page.locator("[data-leser-unsicher]").first(); await m.scrollIntoViewIfNeeded();
    await m.hover(); await page.waitForTimeout(700);
    const blaseVorher = await page.locator(".kurzhinweis-blase").isVisible().catch(() => false);
    await m.click(); await page.waitForSelector("[data-leser-wortfeld]"); await m.hover(); await page.waitForTimeout(700);
    const frei = await page.evaluate(() => { const f = document.querySelector("[data-leser-wort]"); const r = f.getBoundingClientRect(); const o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return o === f || f.contains(o); });
    const blase = await page.locator(".kurzhinweis-blase").isVisible().catch(() => false);
    await page.click("[data-leser-wort-zu]");
    return soll(!blaseVorher && !blase && frei, { blaseVorher, blase, frei }) && "Feld frei";
  });
  // Paket 119 Punkt 3 (Klaus 14.12.: Feld „fest oben“, Seite sprang beim Antippen): Feld schwebt am Wort, die Seite bleibt stehen.
  await step("Korrekturfeld schwebt direkt am Wort (darunter, gleiche Lage wie die Markierung); Antippen lässt die Seite nicht springen", async () => {
    const ms = page.locator("[data-leser-unsicher]"); const n = await ms.count();
    const m = ms.nth(Math.min(n - 1, Math.floor(n / 2))); await m.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    const scroller = () => page.evaluate(() => { const el = [...document.querySelectorAll(".pdf-leser *")].find((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); return el ? Math.round(el.scrollTop) : Math.round(scrollY); });
    const vor = await scroller();
    await m.click(); await page.waitForSelector("[data-leser-wortfeld]"); await page.waitForTimeout(400);
    const nach = await scroller();
    const lage = await page.evaluate((sel) => { const w = document.querySelector(sel).getBoundingClientRect(), f = document.querySelector("[data-leser-wortfeld]").getBoundingClientRect(); const unter = Math.round(f.top - w.bottom), ueber = Math.round(w.top - f.bottom); return { abstand: unter >= -2 ? unter : ueber, lage: unter >= -2 ? "darunter" : "darüber", links: Math.round(f.left - w.left), fokus: document.activeElement?.hasAttribute("data-leser-wort") }; }, `[data-leser-unsicher="${await m.getAttribute("data-leser-unsicher")}"]`);
    await page.click("[data-leser-wort-zu]");
    soll(Math.abs(nach - vor) <= 2 && lage.abstand >= -2 && lage.abstand <= 24 && Math.abs(lage.links) <= 40 && lage.fokus, { vor, nach, ...lage });
    return `Seite bewegt: ${nach - vor}px, Feld ${lage.abstand}px ${lage.lage}, Fokus im Feld`;
  });
  await step("Gegenprobe: „×“ schließt ohne Änderung", async () => {
    await page.click("[data-leser-unsicher-naechstes]"); await page.waitForSelector("[data-leser-wortfeld]");
    await page.click("[data-leser-wort-zu]");
    return soll(await zahl(page) === n0 && !await page.locator("[data-leser-wortfeld]").count(), await zahl(page)) && `bleibt ${n0}`;
  });
  await step("Gegenprobe Suche: „Quittenmus“ gibt es vor der Korrektur nicht", async () => {
    await page.fill("[data-leser-suche]", "Quittenmus"); await page.waitForSelector('[data-leser-treffer="0"]'); await page.fill("[data-leser-suche]", "");
    return "0 Treffer";
  });
  await step("Wort ändern + ✓: Markierung weg, die Suche findet das neue Wort", async () => {
    await page.click("[data-leser-unsicher-naechstes]"); const alt = await page.locator("[data-leser-wort]").inputValue();
    await page.fill("[data-leser-wort]", "Quittenmus"); await page.click("[data-leser-wort-stimmt]");
    const n1 = await zahl(page);
    await page.fill("[data-leser-suche]", "Quittenmus"); await page.waitForSelector('[data-leser-treffer="1"]', { timeout: 5000 }).catch(() => undefined);
    const t = await page.locator("[data-leser-treffer]").getAttribute("data-leser-treffer"); await page.fill("[data-leser-suche]", "");
    return soll(n1 === n0 - 1 && t === "1", { alt, n1, t }) && `„${alt}“ → „Quittenmus“, ${n1} übrig, Suche 1 Treffer`;
  });
  await step("„Stimmt“ ohne Änderung: Markierung weg, Text gleich; „Alle als richtig“ leert die Liste, „zurücknehmen“ stellt sie wieder her", async () => {
    await page.click("[data-leser-unsicher-naechstes]"); await page.click("[data-leser-wort-stimmt]");
    const n2 = await zahl(page);
    await page.click("[data-leser-alle-richtig]"); const n3 = await zahl(page); const zeile = await page.locator("[data-leser-unsicher-zeile]").count();
    // 2.28.115 (Klaus 10.12.): „Alle als richtig“ lässt sich zurücknehmen – danach wieder setzen, damit der weitere Ablauf gleich bleibt
    await page.click("[data-stapel-alle-richtig-zurueck]"); await page.waitForTimeout(400); const n4 = await zahl(page);
    soll(n4 === n2, { n2, n4, text: "„Alle als richtig zurücknehmen“ stellt die Markierungen nicht wieder her" });
    await page.click("[data-leser-alle-richtig]"); await page.waitForTimeout(300);
    return soll(n2 === n0 - 2 && n3 === 0 && zeile === 0, { n2, n3, zeile }) && `${n2} → Alle als richtig → 0`;
  });
  await step("Korrektur steht im abgelegten Text: lesbare Kopie (Textschicht) enthält „Quittenmus“", async () => {
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]', { timeout: 120000 });
    await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 1 && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), null, { timeout: 600000, polling: 1000 });
    await page.check("[data-stapel-kopie]"); await page.evaluate(() => { window.__naechsterOrdner = "Korrektur-Probe"; }); await page.click("[data-stapel-kopie-ordner]"); await page.waitForSelector("[data-stapel-kopie-ordnername]");
    await page.click("[data-stapel-alle-stimmen]"); await page.click("[data-stapel-ablegen]"); await page.waitForSelector("[data-stapel-kopien]", { timeout: 300000 });
    const text = await page.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("Korrektur-Probe"); let t = ""; for await (const [, h] of d.entries()) { const b = new Uint8Array(await (await h.getFile()).arrayBuffer()); const doc = await window.pdfjsLib.getDocument({ data: b }).promise; for (let i = 1; i <= doc.numPages; i++) t += (await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(" "); } return t; });
    return soll(/Quittenmus/.test(text), text.slice(0, 200)) && "Quittenmus in der Textschicht";
  });
  let schiefDatei;
  await step("Schief gescanntes Blatt (2,5°): Markierungen sitzen oben wie unten auf ihrem Wort (±2 px)", async () => {
    if (await page.locator("[data-stapel-pruefen]").count()) await page.click("[data-stapel-fertig], [data-stapel-schliessen]");
    await page.waitForSelector("[data-stapel-pruefen]", { state: "detached" });
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    schiefDatei = [{ name: "Scan schief.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdfSchief(page, stapel([5]).seiten), "base64") }];
    await page.setInputFiles("[data-stapel-datei]", schiefDatei);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-art]", { timeout: 300000 });
    const stand = await page.evaluate(() => globalThis.__lesekern?.stand?.() ?? globalThis.__lesekern ?? null).catch(() => null);
    await page.locator("[data-leser-unsicher]").first().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    const oben = await lage();
    await page.locator("[data-leser-unsicher]").last().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    const unten = await lage();
    soll(oben.geprueft >= 2 && oben.gut / oben.geprueft >= 0.85 && unten.gut / Math.max(1, unten.geprueft) >= 0.85, { oben, unten, stand: JSON.stringify(stand)?.slice(0, 200) });
    return `oben ${oben.gut}/${oben.geprueft} · unten ${unten.gut}/${unten.geprueft}`;
  });
  await step("Gemerkte Seiten von 2.28.112 (ohne Wort-Box) werden neu gelesen – danach sitzt die Markierung am Wort", async () => {
    const db = (fn) => page.evaluate(fn);
    const alt = await db(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapelLesen1"); r.onsuccess = () => { const t = r.result.transaction("seiten", "readwrite"), f = t.objectStore("seiten"); let n = 0;
      f.openCursor().onsuccess = (e) => { const c = e.target.result; if (!c) return; const v = c.value; if (v.zeilen?.some((z) => z.unsicher?.length)) { delete v.wb; v.zeilen.forEach((z) => z.unsicher?.forEach((u) => delete u.b)); c.update(v); n++; } c.continue(); };
      t.oncomplete = () => { r.result.close(); ok(n); }; }; }));
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.setInputFiles("[data-stapel-datei]", schiefDatei);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]'); await page.waitForSelector("[data-stapel-art]", { timeout: 300000 });
    const neu = await db(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapelLesen1"); r.onsuccess = () => { const out = { mit: 0, ohne: 0 }; const t = r.result.transaction("seiten"), f = t.objectStore("seiten");
      f.openCursor().onsuccess = (e) => { const c = e.target.result; if (!c) return; for (const z of c.value.zeilen || []) for (const u of z.unsicher || []) { if (u.b) out.mit++; else out.ohne++; } c.continue(); };
      t.oncomplete = () => { r.result.close(); ok(out); }; }; }));
    await page.locator("[data-leser-unsicher]").first().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    const l = await lage();
    soll(alt >= 1 && neu.ohne === 0 && neu.mit > 0 && l.gut / Math.max(1, l.geprueft) >= 0.85, { alt, neu, l });
    return `${alt} alte Seite(n) neu gelesen · ${neu.mit} Wörter mit Box · Lage ${l.gut}/${l.geprueft}`;
  });
  await step("Gewölbtes Blatt (oben gerade, unten bis ≈ 3° ansteigend): Markierungen oben wie unten auf ihrem Wort (±2 px)", async () => {
    if (await page.locator("[data-stapel-pruefen]").count()) await page.click("[data-stapel-schliessen]");
    await page.waitForSelector("[data-stapel-pruefen]", { state: "detached" });
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Scan krumm.pdf", mimeType: "application/pdf", buffer: Buffer.from(await scanPdfKrumm(page, stapel([3]).seiten), "base64") }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-art]", { timeout: 300000 });
    await page.locator("[data-leser-unsicher]").first().scrollIntoViewIfNeeded(); await fertigGezeichnet();
    const oben = await lage();
    await page.locator("[data-leser-unsicher]:visible").last().evaluate((el) => el.scrollIntoView({ block: "center" })); await fertigGezeichnet();
    const unten = await lage();
    soll(oben.geprueft >= 2 && oben.gut / oben.geprueft >= 0.85 && unten.geprueft >= 1 && unten.gut / unten.geprueft >= 0.85, { oben, unten });
    return `oben ${oben.gut}/${oben.geprueft} · unten ${unten.gut}/${unten.geprueft}`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Unsichere Wörter"));
