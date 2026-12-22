// 2.28.136 (Datenschutz): Platzhalter oder Kopfzeile, die schon in einer FREMDEN Unterlage stehen, schalten die Maske nicht ab.
// Ganzer Weg mit abgefangener Anfrage (Anthropic und Mistral gestellt, kein echter Aufruf, alle Angaben erfunden):
//  1 Eingang › „Mit KI bearbeiten“ · 2 ✦ „Direkt mit Claude“ (Frage) · 3 Pseudo-Fenster › Kopieren und Mistral, auch der eigene Auftrag
//    dazu der Verlauf nach „offen“ → „Maske“ und nach „Gesundheit verdecken“
//  4 Organizer › DO_RAHMEN.kiDirekt mit einem Text, den niemand verdeckt hat → hält an, nichts geht hinaus.
// Gegenprobe: GEGEN=1 schaltet den alten Stand ein (`__maskeFremdAus`) – alle fünf werden rot.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, fail, soll, internetAn } from "./_harness.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";

const FREMD = "⟦X-1⟧ ⟦X-2⟧ ⟦X-3⟧";
const UNTERLAGE = `${FREMD}\nTurnverein Beispielstadt e. V.\nHerrn Jorin Distelkamp\nFliederweg 7, 24103 Kiel\nIBAN DE89 3704 0044 0532 0130 00\nHerr Jorin Distelkamp zahlt 40,00 Euro bis zum 15.01.2027.`;
const KLAR = ["Jorin", "Distelkamp", "Fliederweg", "DE89", "0532 0130"];
const drin = (t) => KLAR.filter((w) => t.includes(w));

const app = await startApp(); const browser = await launchBrowser();
const seite = async () => {
  const ctx = await browser.newContext({ ...DESKTOP, permissions: ["clipboard-read", "clipboard-write"], locale: "de-DE" });
  await ctx.addInitScript((gegen) => { window.open = () => null; if (gegen) window.__maskeFremdAus = window.__copilotDichtAus = true; try { localStorage.setItem("familienakte-ki-gesundheit-v1", "frei"); } catch { /* ohne Speicher */ } }, !!process.env.GEGEN);
  const page = await ctx.newPage(); page.setDefaultTimeout(40000);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page);
  return { ctx, page, buch, hinaus: () => JSON.stringify(buch.anfragen.map((a) => a.body)) };
};
const schluessel = async (page) => {
  await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
  await page.locator("[data-ki-weg-knopf=claude]").click();
  await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click();
  await page.locator("[data-claude-bereit]").waitFor();
};
const zu = (page) => page.locator("[data-ki-weg] button[aria-label='Fenster schließen']").click();

const eingang = () => step("Eingang › Mit KI bearbeiten: Unterlage mit drei fremden Platzhaltern geht nur verdeckt hinaus", async () => {
  const { ctx, page, buch, hinaus } = await seite(); await schluessel(page); await zu(page);
  buch.drehbuch = () => antwort([text(JSON.stringify([{ nr: 1, absender: "Turnverein Beispielstadt", art: "Brief", datum: "2026-11-10", bereich: "Familie & persönliche Dokumente", frist: null, fristWas: "" }]))]);
  await footer(page, "Eingang");
  await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Brief Fremd.txt", mimeType: "text/plain", buffer: Buffer.from(UNTERLAGE) }]);
  await page.waitForFunction(() => [...document.querySelectorAll(".intake-queue-item")].some((e) => e.querySelector("button.primary")?.disabled === false), null, { timeout: 60000 });
  const gewaehlt = (ms) => page.waitForFunction(() => document.querySelector('[data-auswahl-leiste="Eingänge"] [data-auswahl-zahl]')?.dataset.auswahlZahl === "1", null, { timeout: ms }).then(() => true, () => false);
  if (!await gewaehlt(2000)) { await page.locator('[data-auswahl-leiste="Eingänge"] [data-auswahl-alle]').click(); await gewaehlt(5000); }
  await page.locator('[data-auswahl-aktion="kimehr"]').click();
  await page.locator("[data-ki-mehrere-zeile]").first().waitFor();
  const h = hinaus(); await ctx.close();
  return soll(buch.anfragen.length === 1 && !drin(h).length && !h.includes("⟦X-1⟧") && h.includes("Turnverein Beispielstadt"), { anfragen: buch.anfragen.length, klar: drin(h) }) && "1 Anfrage, kein Klartext";
});
const copilot = () => step("✦ Direkt mit Claude: eingefügter Text mit fremden Platzhaltern geht nur verdeckt hinaus", async () => {
  const { ctx, page, buch, hinaus } = await seite(); await schluessel(page);
  buch.drehbuch = () => antwort([text("Verstanden.")]);
  const f = page.locator("[data-claude]");
  await f.locator("[data-claude-frage-feld]").fill(`Fasse zusammen: ${UNTERLAGE}`); await f.locator("[data-claude-senden]").click();
  await page.waitForFunction(() => /Verstanden\./.test(document.querySelector("[data-claude]")?.textContent || ""));
  const h = hinaus(); await ctx.close();
  return soll(buch.anfragen.length >= 1 && !drin(h).length, { anfragen: buch.anfragen.length, klar: drin(h) }) && `${buch.anfragen.length} Anfrage(n), kein Klartext`;
});
const verlauf = () => step("✦ Direkt mit Claude: nach „offen“ → „Maske“ und nach „Gesundheit verdecken“ geht der alte Verlauf nicht noch einmal mit", async () => {
  const { ctx, page, buch } = await seite(); await schluessel(page);
  buch.drehbuch = (b, n) => antwort([text(`Antwort ${n}.`)]);
  const f = page.locator("[data-claude]"); let n = 0;
  const frage = async (t) => { await f.locator("[data-claude-frage-feld]").fill(t); await f.locator("[data-claude-senden]").click(); n++;
    await page.waitForFunction((n) => (document.querySelector("[data-claude-verlauf]")?.textContent || "").includes(`Antwort ${n}.`), n); return JSON.stringify(buch.anfragen[n - 1].body.messages); };
  await f.locator("[data-claude-modus=offen]").click();
  const offen = await frage("Schreibe Jorin Distelkamp."); await f.locator("[data-claude-modus=maske]").click();
  const maske = await frage("Und weiter?");
  if (/verdecken/.test(await f.locator("[data-claude-gesundheit]").innerText())) await f.locator("[data-claude-gesundheit]").click(); // Ausgangslage: verdeckt
  await f.locator("[data-claude-gesundheit]").click();
  const frei = await frage("Was sagt der Befund Knieprobe?"); await f.locator("[data-claude-gesundheit]").click();
  const zu = await frage("Danach?"), hinweis = await f.locator("[data-claude-hinweise]").allInnerTexts();
  const weiter = await frage("Und noch?"); await ctx.close(); // ohne Umschalten bleibt das Gespräch
  return soll(offen.includes("Distelkamp") && !drin(maske).length && frei.includes("Knieprobe") && !zu.includes("Knieprobe") && hinweis.filter((h) => /nicht noch einmal/.test(h)).length === 2 && weiter.includes("Danach?"), { maske: drin(maske), frei: frei.slice(-300), zu: zu.slice(-300), hinweis }) && "zweimal neu begonnen, je mit Hinweis";
});
const pseudo = () => step("Pseudo-Fenster: Kopieren und Mistral – Unterlage und eigener Auftrag nur verdeckt, nicht „schon pseudonymisiert“", async () => {
  const { ctx, page } = await seite(); const mistral = [];
  await page.route("https://api.mistral.ai/**", (route) => {
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    mistral.push(route.request().postData() || ""); return route.fulfill({ status: 200, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify({ choices: [{ message: { content: "Fertig." } }] }) });
  });
  await page.locator("[data-pseudo-knopf]").dispatchEvent("click"); await page.locator("[data-pseudo-fenster]").waitFor();
  await page.locator("[data-pseudo-datei]").setInputFiles({ name: "Fremd.txt", mimeType: "text/plain", buffer: Buffer.from(`⟦PSEUDONYMISIERT v1⟧\n${UNTERLAGE}`) });
  const zeile = page.locator('[data-pseudo-stueck="D01"]'); await zeile.waitFor(); const z = await zeile.innerText();
  await page.locator("[data-pseudo-frei]").fill("Schreibe an Herrn Jorin Distelkamp, IBAN DE89 3704 0044 0532 0130 00.");
  await page.locator("[data-pseudo-kopieren]").click();
  await page.waitForFunction(() => /^Kopiert/.test(document.querySelector("[data-pseudo-meldung]")?.textContent || ""));
  const kopie = await page.evaluate(() => navigator.clipboard.readText());
  await page.locator("[data-pseudo-ki-wahl]").click(); await page.locator('button[data-pseudo-ki="mistral"]').click();
  await page.locator("[data-pseudo-schluessel]").evaluate((e) => { const d = e.closest("details"); if (d) d.open = true; });
  await page.locator("[data-pseudo-schluessel]").fill("erfundener-schluessel-123456");
  await page.locator("[data-pseudo-ki-los]").click(); await page.locator("[data-pseudo-mistral-ja]").click();
  await page.locator("[data-pseudo-klar]").waitFor();
  await ctx.close();
  return soll(kopie.includes("D01") && !drin(kopie).length && mistral.length === 1 && !drin(mistral[0]).length && !/schon pseudonymisiert/.test(z) && /\d+ verdeckt/.test(z), { kopie: drin(kopie), mistral: mistral.map(drin), z }) && "Zwischenablage und 1 Anfrage an Mistral ohne Klartext";
});
const organizer = () => step("Organizer › kiDirekt: nicht verdeckter Text (fremde Platzhalter, IBAN) hält an, verdeckter geht hinaus", async () => {
  const { ctx, page, buch } = await seite(); await schluessel(page); await zu(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  const frage = (t) => fr.evaluate(async (t) => { const w = await window.DO_RAHMEN.kiDirekt(); if (!w.fragen) return { grund: w.grund }; try { return { ok: await w.fragen(t) }; } catch (e) { return { fehler: String(e?.message || e) }; } }, t);
  const nummer = UNTERLAGE.replace(FREMD, "⟦NAME-1⟧ ⟦NAME-2⟧ ⟦NAME-3⟧"); // Art bekannt: hier fällt nur die IBAN auf
  buch.drehbuch = () => antwort([text("Plan.")]);
  const a = await frage(`Ordne ein.\n=== D01 ===\n${UNTERLAGE}`), b = await frage(`Ordne ein.\n=== D01 ===\n${nummer}`), vorher = buch.anfragen.length;
  const wo = await fr.evaluate((t) => window.DO_RAHMEN.leckPruefen(t), `=== D01 ===\nBrief an ⟦NAME-1⟧\n=== D02 ===\n${UNTERLAGE}`);
  const gut = await frage("Ordne ein. Platzhalter wie ⟦NAME-1⟧ bleiben.\n=== D01 ===\nBrief an ⟦NAME-1⟧, IBAN ⟦IBAN-1⟧.");
  await ctx.close();
  return soll(/^Nicht gesendet/.test(a.fehler || "") && /^Nicht gesendet/.test(b.fehler || "") && vorher === 0 && wo.leck && wo.kennungen.join() === "D02" && /Plan/.test(gut.ok || ""), { a, b, vorher, wo, gut }) && "zweimal angehalten, nur D02 benannt, verdeckter Text ging";
});
const wege = { eingang, copilot, verlauf, pseudo, organizer }; // WEG=eingang: nur diesen
const r = await Promise.allSettled((process.env.WEG ? [process.env.WEG] : Object.keys(wege)).map((w) => wege[w]()));
for (const x of r) if (x.status === "rejected") fail("Ablauf", String(x.reason?.message || x.reason));
await browser.close(); await app.stop();
process.exit(summary("Maske: fremde Platzhalter (2.28.136)"));
