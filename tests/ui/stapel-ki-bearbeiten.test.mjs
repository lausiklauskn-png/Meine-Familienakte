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
  for (const s of st.seiten) if (s.zeilen?.length) { s.zeilen.push({ text: "Prüfzeile Betrag 12O,50 EUR vom 1O.12.2026", x: 12, y: 88, gr: 1.4 }); s.zeilen.push({ text: "Kennzeichen XY-AB 12O", x: 12, y: 92, gr: 1.4 }); s.zeilen.push({ text: "Kundennumrner bitte angeben", x: 12, y: 95, gr: 1.4 }); }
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
        // Paket 119 (7): ein Auftrag je Stück (bis 12 Briefe) – je Block „### Tn“ eine Antwort mit dem Platzhalter aus diesem Block
        const bloecke = [...frage.matchAll(/^### T(\d+)\n([\s\S]*?)(?=\n### T|(?![\s\S]))/gm)];
        await new Promise((r) => setTimeout(r, 250));
        return antwort([text(JSON.stringify(bloecke.map((b) => ({ nr: Number(b[1]), absender: (b[2].match(/⟦(?:NAME|PERSON)-\d+⟧/) || [])[0] || "Stadtwerke Musterhausen", art: "Rechnung", datum: "2026-11-03", bereich: "Wohnen & Haushalt", frist: "2026-12-30", fristWas: "Zahlung" }))))]);
      };
      await page.check("[data-stapel-wahl-alle]");
      await page.click("[data-stapel-ki-bearbeiten]"); await page.click("[data-ki-weg=sortieren]");
      await page.waitForFunction(() => document.querySelectorAll("[data-stapel-von-ki]").length === 3, null, { timeout: 30000 })
        .catch(async () => soll(false, { hinweis: await page.locator("[data-stapel-schritt=einordnen] [data-stapel-hinweis]").innerText().catch(() => "–"), anfragen: buch.anfragen.length, kopieren: await page.locator("[data-ki-kopieren-grund], [data-ki-sortieren]").count() }));
      const hinaus = buch.anfragen.map((a) => a.body.messages[0].content).join("\n");
      const klar = EMPFAENGER.filter((n) => hinaus.includes(n));
      soll(buch.anfragen.length === 1 && !klar.length, { anfragen: buch.anfragen.length, klar });
      soll([...gesehen].filter(Boolean).includes("1/1"), { balken: [...gesehen] });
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
      buch.drehbuch = async (body) => { const f = body.messages[0].content; const z = (k) => [...f.matchAll(new RegExp(`^(T\\d+S\\d+Z\\d+): .*${k}`, "gm"))].map((m) => m[1]);
        return antwort([text(JSON.stringify([...z("Betrag 12O").map((zeile) => ({ zeile, alt: "12O,50", neu: "120,50" })), ...z("Kennzeichen").map((zeile) => ({ zeile, alt: "12O", neu: "120" })), ...z("Kundennumrner").map((zeile) => ({ zeile, alt: "Kundennumrner", neu: "Kundennummer" }))]))]); };
      const vorher = buch.anfragen.length;
      await page.click("[data-stapel-ki-bearbeiten]"); await page.click("[data-ki-weg=ocr]");
      await page.waitForSelector("[data-stapel-ki-ber]");
      soll(buch.anfragen.length - vorher === 1, `${buch.anfragen.length - vorher} Anfragen (erwartet 1 für 3 Briefe)`);
      const n = Number(await page.getAttribute("[data-stapel-karte='1'] [data-stapel-ki-ber]", "data-stapel-ki-ber")); soll(n === 3, { n });
      await page.click("[data-stapel-karte='1'] [data-stapel-ki-ber]"); await page.waitForSelector("[data-stapel-ansicht]");
      const ki = await page.$$eval("[data-stapel-ansicht] [data-leser-ki]", (l) => l.map((e) => e.getAttribute("data-leser-ki")));
      soll(ki.sort().join() === "ja,ja,schutz", ki);
      // geschützt: Feld zeigt das Original (nicht vorausgewählt) → ablehnen
      await page.click("[data-stapel-ansicht] [data-leser-ki=schutz]"); const wert = await page.inputValue("[data-leser-wort]"); soll(wert === "12O", { wert });
      await page.click("[data-leser-wort-ablehnen]");
      // Betrag: Feld zeigt den Vorschlag → annehmen
      await page.locator("[data-stapel-ansicht] [data-leser-ki=ja]").first().click(); soll(await page.inputValue("[data-leser-wort]") === "120,50", "Vorschlag nicht im Feld");
      await page.click("[data-leser-wort-stimmt]");
      // Kundennumrner → ablehnen (Gegenprobe: verworfen = kein Lernpaar)
      await page.locator("[data-stapel-ansicht] [data-leser-ki=ja]").first().click(); soll(await page.inputValue("[data-leser-wort]") === "Kundennummer", "Vorschlag Kundennummer nicht im Feld");
      await page.click("[data-leser-wort-ablehnen]");
      await page.waitForFunction(() => !document.querySelector("[data-stapel-ansicht] [data-leser-ki]"));
      await page.click("[data-stapel-ansicht-zu]");
      const z = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-stapel-lernen-v1") || "{}"));
      soll(z["ocr|betrag|angenommen|sicher"] === 1 && z["ocr|O0|abgelehnt|geschuetzt"] === 1, z); // Kennzeichen 12O→120: Art O/0, Stufe geschützt
      return `2 Vorschläge, Betrag angenommen, Kennzeichen abgelehnt; Zählwerte ${JSON.stringify(z)}`;
    });
    await step(`${name}: Lernpaare – übernommen ja (Betrag), verworfen und geschützt nein; „Alle übernehmen“ an Brief 2 lernt Kundennummer`, async () => {
      const lp1 = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-stapel-lernpaare-v1") || "[]"));
      soll(lp1.length === 1 && lp1[0].alt === "12O,50" && lp1[0].neu === "120,50", lp1);
      const knopf = page.locator("[data-stapel-ki-alle='2']"); const t = await knopf.innerText();
      const vorher = Number(await page.getAttribute("[data-stapel-karte='2'] [data-stapel-ki-ber]", "data-stapel-ki-ber"));
      const n = Number((t.match(/\((\d+)\)/) || [])[1]); soll(n > 0 && n % 2 === 0 && vorher === n * 3 / 2, { t, vorher }); // je Seite Betrag + Kundennummer, Kennzeichen (geschützt) nicht
      await knopf.click();
      await page.waitForFunction(() => !document.querySelector("[data-stapel-ki-alle='2']"));
      const rest = await page.getAttribute("[data-stapel-karte='2'] [data-stapel-ki-ber]", "data-stapel-ki-ber");
      const lp2 = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-stapel-lernpaare-v1") || "[]"));
      soll(Number(rest) === n / 2 && lp2.some((x) => x.alt === "Kundennumrner" && x.neu === "Kundennummer") && !lp2.some((x) => x.alt === "12O"), { rest, lp2 });
      return `Brief 2: ${n} übernommen, ${rest} Kennzeichen bleiben offen; Lernpaare ${lp2.map((x) => `${x.alt}→${x.neu}`).join(", ")}`;
    });
    await step(`${name}: EIN Haken „Alle“ wie im Mail-Programm – an → alle, einer weg → Zwischenzustand (mixed), nächster Tipp → alle, aus → 0`, async () => {
      const zahl = () => page.locator("[data-stapel-wahl]:checked").count();
      const z = (await page.locator("[data-stapel-wahl-alle]").isChecked()) ? 3 : 0;
      if (!z) await page.click("[data-stapel-wahl-alle]");
      const an = await zahl();
      await page.uncheck("[data-stapel-wahl='2']");
      const gemischt = await page.locator("[data-stapel-wahl-alle]").evaluate((el) => ({ ind: el.indeterminate, aria: el.getAttribute("aria-checked") }));
      const text1 = await page.locator(".stapel-wahl-alle").innerText();
      await page.click("[data-stapel-wahl-alle]"); const wieder = await zahl();
      await page.click("[data-stapel-wahl-alle]"); const aus = await zahl();
      const knoepfe = await page.locator(".stapel-wahl-alle input").count();
      await page.click("[data-stapel-wahl-alle]");
      return soll(an === 3 && gemischt.ind && gemischt.aria === "mixed" && /\(2 gewählt\)/.test(text1) && wieder === 3 && aus === 0 && knoepfe === 1, { an, gemischt, text1, wieder, aus, knoepfe }) && `an 3 · mixed „${text1}“ · 3 · 0`;
    });
    await step(`${name}: „Alles in einem Zug“ – Texterkennung prüfen und einordnen, ein Balken`, async () => {
      const alt = buch.drehbuch; const vorher = buch.anfragen.length;
      buch.drehbuch = async (body) => { const f = body.messages[0].content; if (/^T\d+S\d+Z\d+: /m.test(f)) return antwort([text("[]")]);
        return antwort([text(JSON.stringify([...f.matchAll(/^### T(\d+)$/gm)].map((m) => ({ nr: Number(m[1]), absender: "Stadtwerke Musterhausen", art: "Rechnung", datum: "2026-11-03", bereich: "Wohnen & Haushalt" }))))]); };
      await page.click("[data-stapel-ki-bearbeiten]"); await page.click("[data-ki-weg=alles]");
      await page.waitForFunction(() => /Vorschlag/.test(document.querySelector("[data-stapel-schritt=einordnen] [data-stapel-hinweis]")?.textContent || ""), null, { timeout: 30000 });
      const h = await page.locator("[data-stapel-schritt=einordnen] [data-stapel-hinweis]").innerText();
      buch.drehbuch = alt;
      return soll(buch.anfragen.length - vorher === 2 && /3 von 3 Briefen mit Vorschlag/.test(h) && /nichts zu berichtigen/.test(h), { n: buch.anfragen.length - vorher, h }) && h;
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
      await page.click("[data-stapel-ki-bearbeiten]"); // Menü wieder zu (Escape schlösse das ganze Fenster)
      return soll(!f.length, f) && "ok";
    });
    // 2.28.141: Vorschläge der KI bleiben, wenn man den Eingang verlässt (von selbst unter „Angefangene Stapel“)
    await step(`${name}: Fenster schließen, Eingang verlassen, zurück – die Vorschläge der KI sind noch da (Titel, Absender, Marke „von KI“); Gegenprobe alter Stand: weg`, async () => {
      const werte = async () => ({ ki: await page.locator("[data-stapel-von-ki]").count(), titel: await feld(page, 2, "titel").inputValue(), absender: await feld(page, 2, "absender").inputValue() });
      const vorher = await werte(), angefangen = page.locator("[data-angefangene-stapel]");
      await page.click("[data-stapel-schliessen]"); await page.locator("[data-stapel-pruefen]").waitFor({ state: "detached" }); await footer(page, "Dokumentenbibliothek");
      await footer(page, "Eingang"); await angefangen.waitFor(); await page.click("[data-angefangen-weiter]");
      await page.waitForSelector('[data-stapel-pruefen="Einordnen"]'); await page.waitForFunction(() => document.querySelectorAll("[data-stapel-karte] [data-feld=titel]").length === 3);
      const nachher = await werte();
      const leeren = () => page.evaluate(() => new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteStapelStand1"); r.onerror = nein; r.onsuccess = () => { const t = r.result.transaction("stand", "readwrite"); t.objectStore("stand").clear(); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
      await page.evaluate(() => { globalThis.__stapelKiMerkenAlt = true; }); await leeren();
      await page.click("[data-stapel-schliessen]"); await page.locator("[data-stapel-pruefen]").waitFor({ state: "detached" }); await footer(page, "Dokumentenbibliothek"); await page.waitForTimeout(500);
      const alt = await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapelStand1"); r.onsuccess = () => { const g = r.result.transaction("stand").objectStore("stand").count(); g.onsuccess = () => { r.result.close(); ok(g.result); }; }; }));
      await page.evaluate(() => { delete globalThis.__stapelKiMerkenAlt; });
      return soll(vorher.ki > 0 && JSON.stringify(vorher) === JSON.stringify(nachher) && alt === 0, { vorher, nachher, alt }) && `${nachher.ki} Karten „von KI“, „${nachher.titel}“`;
    });
    await step(`${name}: keine Seitenfehler`, async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
  } catch (error) { fail(`${name}: Abbruch`, String(error?.message || error)); }
  await ctx.close();
}
await browser.close(); await app.stop();
process.exit(summary("Stapel: Mit KI bearbeiten"));
