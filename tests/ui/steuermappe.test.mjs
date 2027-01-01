// Steuermappe (Plan 2026-12-08, Bausitzung D, S1 + S2). Teil 1 in der Demo (erfundene Beispielfamilie): Seite wie die Vorschau mit Klaus'
// Korrekturen (a) einzeilig, (b) Erklärungen nur hinter ⓘ, (c) kein „Keine Steuerberatung“ auf der Seite; Ja / Nein / Andere Kategorie;
// Merkmal an der Bibliothekszeile; „Als PDF + Tabelle speichern“ (ZIP). Teil 2 als Pro-App mit gestelltem Pro-Tresor: Vorschlag im
// Prüf-Fenster beim Ablegen, dann „An BookLedger geben“ (je Beleg eine Übergabe, Mappe, Tabelle, steuermappe-<jahr>.json).
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors, menuEintrag, footer } from "./_harness.mjs";
import { zeilenHandlung } from "./_bibliothek.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { windowStub } from "./_stubs.mjs";

const pdfText = (zeilen) => { const stream = `BT /F1 12 Tf 50 780 Td 16 TL ${zeilen.map((z) => `(${z}) Tj T*`).join(" ")} ET`; const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>", `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n"; const off = []; objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, "latin1"); };
const ERKLAERSAETZE = [/Belege aufbewahren/, /kennt das Finanzamt schon/, /Danach richtet sich/, /gesammelt aus deiner Akte/i, /Keine Steuerberatung/i, /nur Vorbereitung/i];

// Die Beispielbelege haben feste Jahre (2025, 2026); die Probe wählt das Jahr darum immer ausdrücklich (seit 01.01.2027 rot). UHR=2026-12-30 stellt die Uhr, GEGEN=jahre: nur dieses und das letzte Jahr im Menü → ab 2027 rot
const UHR = process.env.UHR ? new Date(`${process.env.UHR}T10:00:00`) : null, HEUER = (UHR || new Date()).getFullYear(), uhr = async (c) => { if (UHR) await c.clock.setSystemTime(UHR); if (process.env.GEGEN === "jahre") await c.addInitScript(() => { globalThis.__jahreAlt = true; }); };
const app = await startApp(); const browser = await launchBrowser();
try {
  // ---------- Teil 1: Demo ----------
  const ctx = await browser.newContext({ ...DESKTOP, viewport: { width: 1000, height: 900 }, acceptDownloads: true }); await uhr(ctx);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  await page.goto(`${app.base}?demo=1`, { waitUntil: "networkidle" }); await ready(page);
  const mappe = page.locator("[data-steuermappe]");
  const jahrWaehlen = async (j) => { await page.locator("[data-steuer-jahr]").selectOption(String(j)); await page.waitForTimeout(250); };

  await step("Menü Dokumente › Steuermappe öffnet die Seite mit Jahr (ab Werk Vorjahr), Situation, Stand, Kacheln, Fehlt noch, Zum Bestätigen, Weitergeben", async () => {
    await menuEintrag(page, "Steuermappe"); await mappe.waitFor();
    const r = { jahr: await page.locator("[data-steuer-jahr]").inputValue(), teile: await page.locator("[data-steuer-situation], [data-steuer-stand], [data-steuer-kacheln], [data-steuer-fehlt], [data-steuer-bestaetigen], [data-steuer-weitergeben]").count(), kacheln: await page.locator("[data-steuer-kachel]").count() };
    return soll(r.jahr === String(HEUER - 1) && r.teile === 6 && r.kacheln >= 6, r) && `${r.kacheln} Kacheln, Jahr ${r.jahr}`;
  });
  await step("(b)/(c) Erklärende Sätze stehen nicht auf der Seite, nur hinter ⓘ; „Keine Steuerberatung“ nirgends auf der Seite", async () => {
    const text = await mappe.innerText(); const sichtbar = ERKLAERSAETZE.filter((r) => r.test(text)).map(String);
    await page.locator("[data-steuer-weitergeben] button[aria-label='Weitergeben erklären']").first().click();
    const pop = await page.locator("text=Belege aufbewahren").count(); await page.keyboard.press("Escape");
    return soll(!sichtbar.length && pop > 0, { sichtbar, pop });
  });
  await step("Stand nennt Punkte, nicht Belege (2.28.124): „n von m Punkten erledigt“, ⓘ erklärt ELSTER; kein „erwarteten Belegen“ mehr", async () => {
    const t = await page.locator("[data-steuer-stand]").innerText();
    await page.locator("[data-steuer-stand] button[aria-label='Stand erklären']").click();
    const pop = await page.locator("text=zählt als erledigt").count(); await page.keyboard.press("Escape");
    return soll(/\d+ von \d+ Punkten erledigt/.test(t) && !/erwarteten Belegen/.test(t) && pop > 0, { t, pop }) && t.replace(/\s+/g, " ");
  });
  await step("„Fehlt noch“: Lohnsteuerbescheinigung „kommt über ELSTER“", async () => soll(/Lohnsteuerbescheinigung[\s\S]*kommt über ELSTER/.test(await page.locator("[data-steuer-fehlt]").innerText()), await page.locator("[data-steuer-fehlt]").innerText()));
  await step("Jahr-Menü: dieses, das letzte und jedes Jahr mit offenen Vorschlägen; 2025 bleibt erreichbar, auch wenn dort noch nichts bestätigt ist", async () => {
    const l = (await page.locator("[data-steuer-jahr] option").allInnerTexts()).map(Number);
    return soll([HEUER, HEUER - 1, 2025, 2026].every((j) => l.includes(j)) && l.length === new Set(l).size && l.every((j, i) => !i || l[i - 1] > j), l) && l.join(" · ");
  });
  await step("Zum Bestätigen (2025): Nebenkostenabrechnung 2025 vorgeschlagen; „Ja“ legt sie in „Haus & Handwerker“, bleibt nach Neuladen", async () => {
    await jahrWaehlen(2025);
    const v = page.locator("[data-steuer-vorschlag]", { hasText: "Nebenkostenabrechnung" }); await v.waitFor();
    await v.locator("[data-steuer-ja]").click(); await page.locator("[data-steuer-meldung]").waitFor();
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await menuEintrag(page, "Steuermappe"); await mappe.waitFor(); await jahrWaehlen(2025);
    const k = page.locator('[data-steuer-kachel="haus"]'); const t = await k.innerText();
    const weg = await page.locator("[data-steuer-vorschlag]", { hasText: "Nebenkostenabrechnung" }).count();
    return soll(/1 Beleg\b/.test(t) && weg === 0, { t, weg });
  });
  await step("Kachel antippen öffnet NUR diese Kategorie (mit ⓘ zum Lohnanteil), nochmal tippen schließt", async () => {
    await page.locator('[data-steuer-kachel="haus"]').click();
    const r = { listen: await page.locator("[data-steuer-liste]").count(), haus: await page.locator('[data-steuer-liste="haus"] [data-steuer-beleg]').count(), info: await page.locator('[data-steuer-liste="haus"] button[aria-label="Haus & Handwerker erklären"]').count() };
    await page.locator('[data-steuer-kachel="haus"]').click(); r.zu = await page.locator("[data-steuer-liste]").count();
    return soll(r.listen === 1 && r.haus === 1 && r.info === 1 && r.zu === 0, r);
  });
  await step("2026: „Nein“ (Gehaltsabrechnung) verschwindet; „Andere Kategorie“ (Brille) mit Betrag 349,00 → Gesundheit 349,00 €", async () => {
    await jahrWaehlen(2026);
    if (await page.locator("[data-steuer-alle]").count()) await page.locator("[data-steuer-alle]").click();
    const g = page.locator("[data-steuer-vorschlag]", { hasText: "Gehaltsabrechnung" }); await g.waitFor(); await g.locator("[data-steuer-nein]").click(); await page.waitForTimeout(600);
    const b = page.locator("[data-steuer-vorschlag]", { hasText: "Brille" }); await b.locator("[data-steuer-andere]").click();
    await page.locator("[data-steuer-dialog]").waitFor(); await page.locator("[data-steuer-dialog-kategorie]").selectOption("gesundheit"); await page.locator("[data-steuer-dialog-betrag]").fill("349,00");
    await page.locator("[data-steuer-dialog-speichern]").click(); await page.locator("[data-steuer-dialog]").waitFor({ state: "detached" }); await page.waitForTimeout(600);
    const r = { gehalt: await g.count(), ges: await page.locator('[data-steuer-kachel="gesundheit"] [data-steuer-summe]').innerText() };
    return soll(r.gehalt === 0 && r.ges === "349,00 €", r);
  });
  await step("Bibliothek: Knopf „Für die Steuer“ an der Zeile setzt das Merkmal nachträglich (Kontoauszug → Geldanlage 12,34 €, Kachel erscheint)", async () => {
    await menuEintrag(page, "Dokumentenbibliothek"); await page.locator("[data-bibliothek-alle]").click(); await page.waitForTimeout(400);
    const zeile = page.locator("[data-bibliothek-zeile]", { hasText: "Kontoauszug" }).first(); await zeilenHandlung(zeile, "steuer"); // 2.28.124: bei 1000 px im „⋯“
    await page.locator("[data-steuer-dialog]").waitFor(); await page.locator("[data-steuer-dialog-jahr]").selectOption("2026");
    await page.locator("[data-steuer-dialog-kategorie]").selectOption("geldanlage"); await page.locator("[data-steuer-dialog-betrag]").fill("12,34");
    await page.locator("[data-steuer-dialog-speichern]").click(); await page.locator("[data-steuer-dialog]").waitFor({ state: "detached" }); await page.waitForTimeout(600);
    const an = await page.locator("[data-bibliothek-zeile]", { hasText: "Kontoauszug" }).first().locator("[data-bibliothek-steuer].an").count();
    await menuEintrag(page, "Steuermappe"); await jahrWaehlen(2026);
    const t = await page.locator('[data-steuer-kachel="geldanlage"]').innerText().catch(() => "");
    return soll(an === 1 && /12,34 €/.test(t), { an, t });
  });
  await step("„Als PDF + Tabelle speichern“: ZIP mit Mappen-PDF, CSV (;), JSON und Belegen nach Kategorie", async () => {
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.locator("[data-steuer-zip]").click()]);
    const buf = Buffer.from(await (await import("node:fs/promises")).readFile(await dl.path()));
    const namen = []; for (let i = 0; i + 30 < buf.length; i++) if (buf.readUInt32LE(i) === 0x02014b50) { const n = buf.readUInt16LE(i + 28); namen.push(buf.subarray(i + 46, i + 46 + n).toString("utf8")); }
    const j = 2026;
    const r = { name: dl.suggestedFilename(), namen, meldung: await page.locator("[data-steuer-meldung]").innerText() };
    return soll(r.name === `Steuermappe_${j}.zip` && namen.includes(`Steuermappe_${j}.pdf`) && namen.includes(`Steuermappe_${j}.csv`) && namen.includes(`steuermappe-${j}.json`) && namen.some((n) => /^Belege\/06_Gesundheit\/01_\d{4}-\d{2}-\d{2}_Gesundheit_.*_349,00EUR\.pdf$/.test(n)) && namen.some((n) => /^Belege\/08_Geldanlage\//.test(n)), r) && namen.join(" · ");
  });
  await step("„Mit KI durchsehen“ ist da, aber aus (kommt später, ⓘ)", async () => soll(await page.locator("[data-steuer-ki]").isDisabled(), "KI-Knopf nicht deaktiviert"));
  await step("(a) Bei 320px jede Textzeile der Seite einzeilig (offene Kategorie, Vorschläge, Fehlt noch); Gegenprobe: altes Umbrechen → mehrzeilig", async () => {
    await page.setViewportSize({ width: 320, height: 900 }); await page.locator('[data-steuer-kachel="gesundheit"]').click(); await page.waitForTimeout(300);
    const mehrzeilig = () => page.evaluate(() => [...document.querySelectorAll("[data-steuermappe] .sm-flach")].filter((el) => el.getBoundingClientRect().width > 0 && (() => { const cs = getComputedStyle(el); return el.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) > parseFloat(cs.lineHeight || "20") * 1.5 + 2; })()).map((el) => el.textContent.trim().slice(0, 40)));
    const neu = await mehrzeilig();
    await page.evaluate(() => { const s = document.createElement("style"); s.id = "sm-alt"; s.textContent = ".sm-flach { white-space: normal !important; } .sm-beleg { display: grid !important; grid-template-columns: 84px minmax(0, 1fr) auto auto !important; } .sm-beleg .sm-d { display: block !important; }"; document.head.append(s); });
    await page.waitForTimeout(200); const alt = await mehrzeilig(); await page.evaluate(() => document.getElementById("sm-alt")?.remove());
    await page.setViewportSize({ width: 1000, height: 900 });
    return soll(neu.length === 0 && alt.length > 0, { neu, alt: alt.slice(0, 4) }) && `neu 0, alter Stand ${alt.length} mehrzeilig (z. B. „${alt[0]}“)`;
  });
  await step("Keine Fehler in der Konsole (Demo)", async () => soll(!errors.length, errors.slice(0, 3)));
  await ctx.close();

  await step("Der letzte Vorschlag eines älteren Jahres bekommt „Nein“: das Menü zeigt weiter dasselbe Jahr wie die Seite (GEGEN=faellt → rot, ab 2027)", async () => {
    const c = await browser.newContext({ ...DESKTOP, viewport: { width: 1000, height: 900 } }); await uhr(c); if (process.env.GEGEN === "faellt") await c.addInitScript(() => { globalThis.__jahrFaelltAlt = true; });
    const p = await c.newPage(); p.setDefaultTimeout(20000); await p.goto(`${app.base}?demo=1`, { waitUntil: "networkidle" }); await ready(p); await menuEintrag(p, "Steuermappe"); const wahl = p.locator("[data-steuer-jahr]"); await wahl.selectOption("2025"); await p.locator("[data-steuer-vorschlag]").first().waitFor();
    let n = 0; for (; n < 30 && await p.locator("[data-steuer-nein]").count(); n++) { const vor = await p.locator("[data-steuer-vorschlag]").count(); await p.locator("[data-steuer-nein]").first().click(); for (let i = 0; i < 40 && await p.locator("[data-steuer-vorschlag]").count() === vor && vor < 7; i++) await p.waitForTimeout(100); await p.waitForTimeout(200); }
    const r = { n, jahr: await wahl.inputValue(), liste: await wahl.locator("option").allInnerTexts() }; await c.close(); return soll(n > 0 && r.jahr === "2025" && r.liste.includes("2025"), r) && `${n}-mal „Nein“, Menü ${r.jahr}`;
  });

  // ---------- Teil 2: Pro-App mit gestelltem Pro-Tresor ----------
  const ctx2 = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await uhr(ctx2);
  await ctx2.addInitScript(`(() => { if (location.origin !== ${JSON.stringify(new URL(app.base).origin)}) return;` + capacitorStub + `
    window.__blp = { sends: [] };
    window.Capacitor.Plugins.FamilienakteTresor = {
      zustand: async () => ({ status: 'offen', id: 'erfundener-tresor-steuer', uebergaben: true }),
      entsperren: async () => ({ status: 'offen', id: 'erfundener-tresor-steuer' }), sperren: async () => {},
      uebergabeSenden: async (a) => { const bytes = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0)); const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((x) => x.toString(16).padStart(2, '0')).join('');
        window.__blp.sends.push({ ziel: a.ziel, name: a.name, mime: a.mime, bezug: a.bezug, documentId: a.documentId, text: /json|csv/.test(a.mime) ? new TextDecoder().decode(bytes) : '' });
        return { vaultId: a.vaultId, entryId: 'e-' + sha.slice(0, 30), sha256: sha, size: bytes.length, stand: 'weitergegeben' }; },
      uebergabeStand: async () => ({ bestaetigt: false }), uebergabeEingang: async () => ({ items: [] }),
    }; })();`);
  await ctx2.addInitScript(windowStub);
  const p2 = await ctx2.newPage(); p2.setDefaultTimeout(20000); const errors2 = collectErrors(p2);
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
  await step("Prüf-Fenster: Zuwendungsbestätigung bekommt „Für die Steuer? Spenden & Beiträge 2025 · 50,00 €“; „Ja“ und Ablegen speichert das Merkmal mit", async () => {
    await footer(p2, "Eingang");
    await p2.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "scan_0042.pdf", mimeType: "application/pdf", buffer: pdfText(["Erfundener Verein Sonnenblume e.V.", "Bestaetigung ueber Geldzuwendungen", "Zuwendungsbestaetigung", "Betrag der Zuwendung 50,00 EUR", "Tag der Zuwendung: 03.11.2025"]) }]);
    const zeile = p2.locator(".intake-queue-item").first();
    await zeile.locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
    await zeile.locator("[data-einzeln-pruefen]").click(); await p2.locator(".intake-modal").waitFor();
    const z = p2.locator("[data-steuer-ablegen]"); await z.waitFor({ timeout: 15000 });
    const vorher = await z.innerText(); await z.locator("[data-steuer-ablegen-ja]").click();
    const nachher = await p2.locator('[data-steuer-ablegen="ja"]').innerText();
    await p2.locator(".intake-modal [data-pruef-speichern]").click(); await p2.locator(".intake-modal").waitFor({ state: "detached", timeout: 20000 });
    return soll(/Spenden & Beiträge 2025/.test(vorher) && /50,00/.test(vorher) && /✓ Für die Steuer/.test(nachher), { vorher, nachher });
  });
  await step("Steuermappe 2025 zeigt den Beleg; „An BookLedger geben“: Beleg, Mappe, Tabelle, zuletzt steuermappe-2025.json – alle mit bezug steuermappe-2025", async () => {
    await menuEintrag(p2, "Steuermappe"); await p2.locator("[data-steuermappe]").waitFor(); await p2.locator("[data-steuer-jahr]").selectOption("2025");
    const kachel = await p2.locator('[data-steuer-kachel="spenden"]').innerText();
    await p2.locator("[data-steuer-bookledger]").click(); await p2.locator("[data-steuer-meldung]").waitFor({ timeout: 30000 });
    const sends = await p2.evaluate(() => window.__blp.sends); const meldung = await p2.locator("[data-steuer-meldung]").innerText();
    const json = JSON.parse(sends.find((s) => s.name === "steuermappe-2025.json")?.text || "{}");
    const r = { kachel, meldung, namen: sends.map((s) => s.name), bezug: [...new Set(sends.map((s) => s.bezug))], ziel: [...new Set(sends.map((s) => s.ziel))], posten: json.posten, summen: json.summen };
    return soll(/50,00 €/.test(kachel) && sends.length === 4 && sends[3].name === "steuermappe-2025.json" && sends.some((s) => s.name === "Steuermappe_2025.pdf") && sends.some((s) => s.name === "Steuermappe_2025.csv" && s.text.includes(";50,00;"))
      && r.bezug.length === 1 && r.bezug[0] === "steuermappe-2025" && r.ziel[0] === "bookledgerpro" && json.art === "steuermappe" && json.jahr === 2025 && json.posten?.length === 1 && json.posten[0].cent === 5000 && json.posten[0].steuerart === "spenden"
      && json.anlagen?.mappePdf?.sha256 && json.anlagen?.tabelle?.sha256 && /liegt im Tresor für BookLedger bereit/.test(meldung), r) && r.namen.join(" · ");
  });
  await step("Jahr ohne Beleg: „An BookLedger geben“ aus, nichts geht hinaus", async () => {
    const vorher = (await p2.evaluate(() => window.__blp.sends)).length;
    await p2.locator("[data-steuer-jahr]").selectOption(String(HEUER)); const aus = await p2.locator("[data-steuer-bookledger]").isDisabled();
    return soll(aus && (await p2.evaluate(() => window.__blp.sends)).length === vorher, { aus });
  });
  await step("Keine Fehler in der Konsole (Pro)", async () => soll(!errors2.length, errors2.slice(0, 3)));
  await ctx2.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Steuermappe"));
