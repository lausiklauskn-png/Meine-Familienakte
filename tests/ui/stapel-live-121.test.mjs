// 2.28.121 (DO-Sitzung über HS3, Stapel-Fenster C12/C15): während des Lesens erscheint je fertig gelesenem Brief eine Zeile (Live-Liste)
// mit Auge (nur die Seiten dieses Briefs) und Umbenennen (Titel/Datum); Titel/Datum sind auch an der Schnittlinie antippbar; von Hand
// Gesetztes bleibt nach dem Lesen und geht in die Karte (Einordnen); ein geänderter Titel wird Lernpaar; „Trennung stimmt“ ist gesperrt,
// solange gelesen wird („Liest noch …“). Erfundene, gescannte Briefe (Bild-PDF ohne Textschicht, echte Texterkennung).
// Fotos 360/1280 in docs/vorschau/stapel-live-121/.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";

const app = await startApp();
const browser = await launchBrowser();
const FOTO = new URL("../../docs/vorschau/stapel-live-121/", import.meta.url).pathname; mkdirSync(FOTO, { recursive: true });
const SEITEN = stapel([0, 2, 5, 1, 3, 4, 6, 7], {}).seiten;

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
const LERN = "familienakte-titel-lernpaare-v1";

try {
  for (const [groesse, b] of [[{ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" }, 1280], [{ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" }, 360]]) {
    const ctx = await browser.newContext(groesse);
    const page = await ctx.newPage(); page.setDefaultTimeout(180000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const pdf = Buffer.from(await scanPdf(page, SEITEN), "base64");
    await oeffnen(page);
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post Live.pdf", mimeType: "application/pdf", buffer: pdf }]);

    await step(`${b} px – Gegenprobe Akte: „Im Hintergrund vorbereiten“ bleibt Nebenknopf, „Weiter (1)“ Hauptknopf (der Organizer-Knopf gilt nur dort)`, async () => {
      const r = await page.evaluate(() => { const hg = document.querySelector("[data-stapel-hintergrund]"), w = document.querySelector('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
        return { hg: hg?.querySelector(".stapel-lang")?.textContent || "", hgNeben: !!hg?.classList.contains("secondary"), weiterHaupt: !!w?.classList.contains("knopf-haupt") }; });
      return soll(r.hg === "Im Hintergrund vorbereiten" && r.hgNeben && r.weiterHaupt, r) && `„${r.hg}“ Nebenknopf`;
    });
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');

    let ersteSeiten = 0;
    await step(`${b} px – Live-Liste: während des Lesens (noch kein Ergebnis) je fertig gelesenem Brief eine Zeile; „Trennung stimmt“ gesperrt mit „Liest noch …“`, async () => {
      await page.waitForSelector('[data-stapel-live-brief="1"]');
      const r = await page.evaluate(() => {
        const w = document.querySelector('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
        const z = document.querySelector('[data-stapel-live-brief="1"] .stapel-live-text');
        return { lesen: !!document.querySelector("[data-stapel-stand]"), ergebnis: !!document.querySelector("[data-stapel-art]"), zeile: z?.textContent || "", titel: z?.getAttribute("title") || "",
          gesperrt: w?.getAttribute("aria-disabled"), grund: w?.getAttribute("title") || "", einzeilig: z ? z.scrollHeight <= z.clientHeight + 2 && getComputedStyle(z).whiteSpace === "nowrap" : false };
      });
      const m = r.titel.match(/Seiten (\d+)–(\d+)/); ersteSeiten = m ? Number(m[2]) - Number(m[1]) + 1 : 0;
      await page.locator("[data-stapel-live]").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}live-${b}.png` });
      return soll(r.lesen && !r.ergebnis && /^Brief 1/.test(r.zeile) && r.gesperrt === "true" && /Liest noch/.test(r.grund) && r.einzeilig && ersteSeiten >= 1, r) && `${r.zeile} (${r.titel}) · gesperrt: ${r.grund.slice(0, 40)}`;
    });

    await step(`${b} px – Auge zeigt NUR die Seiten von Brief 1`, async () => {
      await page.locator('[data-stapel-live-ansehen="1"]').evaluate((x) => x.click());
      await page.waitForSelector('[data-stapel-live-ansicht="1"]');
      const n = await page.locator('[data-stapel-live-ansicht="1"] section[data-leser-seite]').count();
      await page.screenshot({ path: `${FOTO}live-auge-${b}.png` });
      await page.locator("[data-stapel-live-ansicht-zu]").click();
      return soll(n === ersteSeiten, { n, ersteSeiten }) && `${n} Seite(n)`;
    });

    await step(`${b} px – Umbenennen: Titel und Datum von Hand → Zeile zeigt sie; geänderter Vorschlag wird Lernpaar`, async () => {
      await page.locator('[data-stapel-live-umbenennen="1"]').evaluate((x) => x.click());
      await page.waitForSelector('[data-stapel-kopf-form="1"]');
      const vorschlag = await page.locator("[data-stapel-kopf-titel]").inputValue();
      await page.locator("[data-stapel-kopf-titel]").fill("Mein Probebrief Eins");
      await page.locator("[data-stapel-kopf-datum]").fill("2026-11-03");
      await page.screenshot({ path: `${FOTO}umbenennen-${b}.png` });
      await page.locator("[data-stapel-kopf-speichern]").click();
      await page.waitForSelector("[data-stapel-kopf-form]", { state: "detached" });
      // Die Live-Liste kann inzwischen schon dem Ergebnis gewichen sein – dann zählt die Schnittlinie (nächster Schritt).
      const zeile = await page.locator('[data-stapel-live-brief="1"] .stapel-live-text').innerText().catch(() => "(gelesen)");
      const lern = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "[]"), LERN);
      const gelernt = !vorschlag || lern.some((p) => p.neu === "Mein Probebrief Eins" && p.alt === vorschlag);
      return soll((zeile === "(gelesen)" || /Mein Probebrief Eins · 03\.11\.2026/.test(zeile)) && gelernt, { zeile, vorschlag, lern }) && `${zeile} · Lernpaar ${vorschlag ? `„${vorschlag}“ → neu` : "(kein Vorschlag)"}`;
    });

    await step(`${b} px – nach dem Lesen: Schnittlinie von Brief 1 zeigt den Titel von Hand (bleibt), Brief 2 an der Linie antippbar`, async () => {
      await page.waitForSelector("[data-stapel-art]");
      const k1 = page.locator('[data-stapel-kopf-aendern="1"]');
      const t1 = (await k1.innerText()).trim(), hand1 = await k1.getAttribute("data-von-hand");
      await page.locator('[data-stapel-kopf-aendern="2"]').evaluate((x) => x.click());
      await page.waitForSelector('[data-stapel-kopf-form="2"]');
      await page.locator("[data-stapel-kopf-titel]").fill("Zweiter Probebrief");
      await page.locator("[data-stapel-kopf-speichern]").click();
      const t2 = (await page.locator('[data-stapel-kopf-aendern="2"]').innerText()).trim();
      await page.locator('[data-stapel-kopf-aendern="1"]').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}schnittlinie-${b}.png` });
      // nichts gebrochen oder über die Kante: der Kopf bleibt eine Zeile, notfalls mit „…“
      const kante = await page.evaluate(() => [...document.querySelectorAll("[data-stapel-kopf-aendern]")].filter((e) => { const r = e.getBoundingClientRect(), p = e.closest(".stapel-spalt").getBoundingClientRect(); return r.right > p.right + 1 || r.height > 40; }).length);
      return soll(/^Mein Probebrief Eins · 03\.11\.2026/.test(t1) && hand1 === "" && /^Zweiter Probebrief/.test(t2) && kante === 0, { t1, hand1, t2, kante }) && `Brief 1 „${t1}“ · Brief 2 „${t2}“`;
    });

    await step(`${b} px – Einordnen: Karte 1 trägt Titel und Datum von Hand; Gegenprobe Karte 3 (nicht geändert) behält den Vorschlag`, async () => {
      await page.locator('[data-stapel-schritt="trennen"] [data-stapel-weiter]').evaluate((x) => x.click());
      await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length >= 3, null, { timeout: 180000 });
      await page.waitForTimeout(1500);
      const r = await page.evaluate(() => { const k = [...document.querySelectorAll("[data-stapel-karte]")];
        const titel = (i) => k[i]?.querySelector("[data-feld=titel]")?.value || "", datum = (i) => k[i]?.querySelector("[data-feld=datum]")?.value || k[i]?.querySelector('input[type="date"]')?.value || "";
        return { t1: titel(0), d1: datum(0), t2: titel(1), t3: titel(2) }; });
      return soll(r.t1 === "Mein Probebrief Eins" && /2026-11-03|03\.11\.2026/.test(r.d1) && r.t2 === "Zweiter Probebrief" && r.t3 && !/Probebrief/.test(r.t3), r) && `1 „${r.t1}“ ${r.d1} · 2 „${r.t2}“ · 3 „${r.t3}“`;
    });
    await step(`${b} px – keine Fehler in der Konsole`, async () => soll(!errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)).length, errors.join(" | ")));
    await ctx.close();
  }
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Stapel: Live-Liste, Titel/Datum von Hand (121, DO über HS3)"));
