// Block P3 „Mit KI bearbeiten“ (Stapel prüfen › Einordnen) in der Akte, mit gestellter Claude-Schnittstelle (tests/ui/_claude.mjs, kein Netz,
// erfundener Schlüssel) und erfundenen Briefen (_stapel-briefe). 1280 und 360 px.
// Weg 1 Sortieren: Haken „Alle“ → „✦ Mit KI bearbeiten (3)“ → Balken „KI: Teil n von 3“; was hinausgeht, ist pseudonymisiert (keine
//   Empfängernamen), der Vorschlag trägt nach dem Rückweg den echten Namen; „Stimmt“ bleibt aus, „KI rückgängig“ stellt her; Frist (KI) als Haken.
// Weg 2 Texterkennung: Berichtigung als Markierung im Leser, annehmen ändert den Text, ablehnen nicht; Kennzeichen nie vorausgewählt.
// Zählwerte nur Zahlen. Gegenproben: ohne Bestätigung keine Übernahme (Karte „Stimmt“ aus, nichts abgelegt), Kennzeichen unverändert, kein Text in den Zählwerten.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll, internetAn } from "./_harness.mjs";
import { stapel } from "./_stapel-briefe.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";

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
const feld = (page, nr, f) => page.locator(`[data-stapel-karte="${nr}"] [data-feld=${f}]`);
const EMPFAENGER = ["Erika Muster", "Ole Beispiel", "Mia Probe"];
// Briefe mit Kennwort (Lesefehler zum Berichtigen) und einem Kennzeichen (geschützt)
const mitFehlern = () => { const st = stapel([0, 3, 7], { mitTrennblatt: true });
  for (const s of st.seiten) if (s.zeilen?.length) { s.zeilen.push({ text: "Prüfzeile Betrag 12O,50 EUR vom 1O.12.2026", x: 12, y: 88, gr: 1.4 }); s.zeilen.push({ text: "Kennzeichen XY-AB 12O", x: 12, y: 92, gr: 1.4 }); }
  return st; };

for (const [name, vp] of (process.env.NUR_1280 ? [["1280", { width: 1280, height: 800 }]] : [["1280", { width: 1280, height: 800 }], ["360", { width: 360, height: 740 }]])) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale: "de-DE", hasTouch: vp.width < 600 });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  await page.addInitScript(() => { window.open = () => null; });
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  try {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page);
    // Claude-Schlüssel eintragen (erfunden) über ✦ › Direkt mit Claude
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
    await page.locator("[data-ki-weg-knopf=claude]").click();
    await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    await page.locator("[data-ki-weg] button[aria-label='Fenster schließen']").click();
    if (!await page.locator("[data-eingang-kacheln]").isVisible().catch(() => false)) await footer(page, "Eingang");
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.setInputFiles("[data-stapel-datei]", [{ name: "Post KI.pdf", mimeType: "application/pdf", buffer: Buffer.from(await textPdf(page, mitFehlern().seiten), "base64") }]);
    await page.click('[data-stapel-schritt="waehlen"] [data-stapel-weiter]');
    await page.waitForSelector("[data-stapel-art]");
    await page.click('[data-stapel-schritt="trennen"] [data-stapel-weiter]');
    await page.waitForSelector('[data-stapel-pruefen="Einordnen"]');
    await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 3 && ![...document.querySelectorAll("[data-stapel-termine]")].some((e) => e.dataset.stapelTermine === "liest"), null, { timeout: 180000 });

    const titelVorher = await feld(page, 1, "titel").inputValue();
    await step(`${name}: KI-Knopf nie still – ohne Haken sagt er, was zu tun ist`, async () => {
      await page.click("[data-stapel-ki-bearbeiten]");
      const h = await page.locator("[data-stapel-schritt=einordnen] [data-stapel-hinweis]").innerText();
      return soll(/anhaken/.test(h), h) && h;
    });
    await step(`${name}: Weg 1 Sortieren – pseudonymisiert hinaus, Balken „KI: Teil n von 3“, Vorschlag mit echtem Namen, „Stimmt“ bleibt aus`, async () => {
      let gesehen = new Set();
      buch.drehbuch = async (body) => {
        const frage = body.messages[0].content; gesehen.add(await page.locator("[data-stapel-ki-lauf]").getAttribute("data-stapel-ki-lauf").catch(() => ""));
        const platz = (frage.match(/⟦(?:NAME|PERSON)-\d+⟧/) || [])[0] || "Stadtwerke Musterhausen";
        await new Promise((r) => setTimeout(r, 250));
        return antwort([text(JSON.stringify([{ nr: 1, absender: platz, art: "Rechnung", datum: "2026-11-03", bereich: "Wohnen & Haushalt", frist: "2026-12-30", fristWas: "Zahlung" }]))]);
      };
      await page.check("[data-stapel-wahl-alle]");
      await page.click("[data-stapel-ki-bearbeiten]"); await page.click("[data-ki-weg=sortieren]");
      await page.waitForFunction(() => document.querySelectorAll("[data-stapel-von-ki]").length === 3, null, { timeout: 30000 })
        .catch(async () => soll(false, { hinweis: await page.locator("[data-stapel-schritt=einordnen] [data-stapel-hinweis]").innerText().catch(() => "–"), anfragen: buch.anfragen.length, kopieren: await page.locator("[data-ki-kopieren-grund], [data-ki-sortieren]").count() }));
      const hinaus = buch.anfragen.map((a) => a.body.messages[0].content).join("\n");
      const klar = EMPFAENGER.filter((n) => hinaus.includes(n));
      soll(buch.anfragen.length === 3 && !klar.length, { anfragen: buch.anfragen.length, klar });
      soll([...gesehen].filter(Boolean).some((g) => /^\d\/3$/.test(g)), { balken: [...gesehen] });
      const t1 = await feld(page, 1, "titel").inputValue(), abs1 = await feld(page, 1, "absender").inputValue();
      const stimmt = await page.locator("[data-brief-stimmt][aria-pressed=true]").count();
      const frist = await page.locator("[data-stapel-ki-frist='2026-12-30']").count();
      soll(/ – Rechnung – 03\.11\.2026$/.test(t1) && abs1 && !/⟦/.test(abs1) && stimmt === 0 && frist === 3, { t1, abs1, stimmt, frist });
      return `${buch.anfragen.length} Anfragen ohne Empfängernamen; Brief 1 „${t1}“ (Absender aus dem Rückweg: „${abs1}“)`;
    });
    await step(`${name}: „KI rückgängig“ stellt die Karte her (Gegenprobe: ohne Bestätigung nichts übernommen)`, async () => {
      await page.click("[data-stapel-ki-zurueck='1']");
      const t = await feld(page, 1, "titel").inputValue();
      return soll(t === titelVorher && !(await page.locator("[data-stapel-karte='1'] [data-stapel-von-ki]").count()), { t, titelVorher }) && `wieder „${t}“`;
    });
    await step(`${name}: Weg 2 Texterkennung – Berichtigung als Markierung, annehmen ändert den Text, Kennzeichen nie vorausgewählt`, async () => {
      buch.drehbuch = async () => antwort([text(JSON.stringify([
        ...[1, 2, 3].flatMap(() => []),
        { zeile: "S1Z1", alt: "gibtsnicht", neu: "x" }]))]);
      // die Zeilennummern kennt erst die Anfrage – Antwort aus der Anfrage bauen
      buch.drehbuch = async (body) => { const f = body.messages[0].content; const z = (k) => (f.match(new RegExp(`^(S\\d+Z\\d+): .*${k}`, "m")) || [])[1];
        return antwort([text(JSON.stringify([{ zeile: z("Betrag 12O"), alt: "12O,50", neu: "120,50" }, { zeile: z("Kennzeichen"), alt: "12O", neu: "120" }].filter((x) => x.zeile)))]); };
      const vorher = buch.anfragen.length;
      await page.click("[data-stapel-ki-bearbeiten]"); await page.click("[data-ki-weg=ocr]");
      await page.waitForSelector("[data-stapel-ki-ber]");
      soll(buch.anfragen.length - vorher === 3, "3 Anfragen");
      const n = Number(await page.getAttribute("[data-stapel-karte='1'] [data-stapel-ki-ber]", "data-stapel-ki-ber")); soll(n === 2, { n });
      await page.click("[data-stapel-karte='1'] [data-stapel-ki-ber]"); await page.waitForSelector("[data-stapel-ansicht]");
      const ki = await page.$$eval("[data-stapel-ansicht] [data-leser-ki]", (l) => l.map((e) => e.getAttribute("data-leser-ki")));
      soll(ki.sort().join() === "ja,schutz", ki);
      // geschützt: Feld zeigt das Original (nicht vorausgewählt) → ablehnen
      await page.click("[data-stapel-ansicht] [data-leser-ki=schutz]"); const wert = await page.inputValue("[data-leser-wort]"); soll(wert === "12O", { wert });
      await page.click("[data-leser-wort-ablehnen]");
      // Betrag: Feld zeigt den Vorschlag → annehmen
      await page.click("[data-stapel-ansicht] [data-leser-ki=ja]"); soll(await page.inputValue("[data-leser-wort]") === "120,50", "Vorschlag nicht im Feld");
      await page.click("[data-leser-wort-stimmt]");
      await page.waitForFunction(() => !document.querySelector("[data-stapel-ansicht] [data-leser-ki]"));
      await page.click("[data-stapel-ansicht-zu]");
      const z = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-stapel-lernen-v1") || "{}"));
      soll(z["ocr|betrag|angenommen|sicher"] === 1 && z["ocr|O0|abgelehnt|geschuetzt"] === 1, z); // Kennzeichen 12O→120: Art O/0, Stufe geschützt
      return `2 Vorschläge, Betrag angenommen, Kennzeichen abgelehnt; Zählwerte ${JSON.stringify(z)}`;
    });
    await step(`${name}: Gegenprobe Zählwerte ohne Text; Leser nimmt die Berichtigung in den Text`, async () => {
      const roh = await page.evaluate(() => localStorage.getItem("familienakte-stapel-lernen-v1") || "");
      soll(!/[a-z]{3,} [a-z]{3,}|Muster|Beispiel|Probe|Stadtwerke|\.pdf|12O|120/.test(roh.replace(/"(?:ocr|sortieren)\|[^"]+"/g, "")), roh);
      const nochAlt = await page.evaluate(() => { const p = window.__stapelProbe; return JSON.stringify(p?.seiten?.map((s) => s.zeilen?.map((z) => z.text)) || []).includes("12O,50 EUR"); });
      return `Zählwerte: ${roh}; Stapel-Probe noch mit altem Text in nicht geprüften Briefen: ${nochAlt}`;
    });
    await step(`${name}: Rahmen – Knöpfe einzeilig, nichts über den Rand`, async () => {
      await page.click("[data-stapel-ki-bearbeiten]");
      const f = await page.evaluate(() => { const out = []; if (document.documentElement.scrollWidth > innerWidth + 1) out.push("Seite schiebt seitlich");
        for (const b of document.querySelectorAll(".stapel-pruefen .button, .stapel-ki-menue .button")) { const r = b.getBoundingClientRect(); if (!r.width) continue; if (r.right > innerWidth + 1) out.push(`„${b.innerText}“ über den Rand`); if (b.scrollWidth > b.clientWidth + 1) out.push(`„${b.innerText}“ abgeschnitten`); if (r.height > (innerWidth < 600 ? 34 : 38)) out.push(`„${b.innerText}“ ${Math.round(r.height)} px`); }
        return out; });
      await page.screenshot({ path: `docs/vorschau/stapel-ki-bearbeiten-${name}.png` });
      await page.keyboard.press("Escape").catch(() => undefined);
      return soll(!f.length, f) && "ok";
    });
    await step(`${name}: keine Seitenfehler`, async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
  } catch (error) { fail(`${name}: Abbruch`, String(error?.message || error)); }
  await ctx.close();
}
await browser.close(); await app.stop();
process.exit(summary("Stapel: Mit KI bearbeiten"));
