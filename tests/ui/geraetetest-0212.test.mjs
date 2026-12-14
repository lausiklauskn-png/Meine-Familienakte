// Gerätetest 02.12.2026 (Klaus, Tablet im geteilten Bildschirm, Familienakte Pro 2.28.92): die Android-App mit gestelltem
// Ordner-Plugin, Fensterbreite wie im geteilten Bildschirm. Geprüft wird:
//  · OneDrive-/PC-USB-Karte nennen am Tablet den Weg und springen hin (die Ordnerwahl der WebView kam nie an)
//  · „Tresor prüfen“: Ergebnis bleibt am Knopf stehen, „Letzte Prüfung: …“
//  · Schrittfolge Sichern → Testen → Einlesen steht da
//  · Backup heißt nach Ortszeit, der Ordner wird gemerkt: die zweite Sicherung fragt nicht noch einmal
//  · „Neue Unterlage“ nimmt mehrere Dateien und gibt sie an den Eingang
//  · ✦-Fenster: „Kopiert“ steht am Knopf; der Knopf nimmt den Tipp selbst (nichts dahinter)
//  · „Zuletzt wichtig“ zeigt keine Abdeckung „Neue geschützte Unterlage“ mehr
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, vollsicherungStarten, allesAufklappen, soll } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1, locale: "de-DE", permissions: ["clipboard-read", "clipboard-write"] });
await context.addInitScript(capacitorStub + "\n" + ordnerStub("android"));
const page = await context.newPage(); page.setDefaultTimeout(15000);
const errors = collectErrors(page);
try {
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);

  await step("„Als Nächstes“: keine Abdeckung „Neue geschützte Unterlage“, echte Titel", async () => {
    await allesAufklappen(page);
    const t = await page.locator("[data-jetzt-dran]").first().innerText().catch(() => "");
    return soll(!/geschützte Unterlage|Gesundheitsbereich/.test(t), t.slice(0, 200)) && t.replace(/\s+/g, " ").slice(0, 100);
  });

  // S2 (07.12.2026): der Startseiten-Kasten entfällt; derselbe Knopf steht im Eingang.
  await step("Eingang „OneDrive-Familienordner prüfen“ am Tablet: springt direkt an den Cloud-Ordner, nicht an den Seitenanfang", async () => {
    await footer(page, "Eingang"); await allesAufklappen(page);
    await page.locator(".central-intake button", { hasText: "OneDrive-Familienordner prüfen" }).first().click();
    await page.waitForFunction(() => { const el = document.querySelector("[data-cloud-ordner]"); if (!el) return false; const r = el.getBoundingClientRect(); return r.top >= -5 && r.top < window.innerHeight * 0.6; }, null, { timeout: 8000 });
    return "Cloud-Ordner oben im Bild";
  });
  await footer(page, "Tresor & Backup");
  await step("Tablet: OneDrive-Karte nennt den Weg und springt zu „Auto-Backup“", async () => {
    const karte = page.locator("[data-onedrive-tablet]"); await karte.waitFor();
    const text = await karte.innerText();
    soll(/Auto-Backup/.test(text) && /OneDrive/.test(text) && /Cloud-Ordner/.test(text), text);
    soll(await page.locator("button", { hasText: /^OneDrive-Ordner verbinden$/ }).count() === 0, "toter Knopf „OneDrive-Ordner verbinden“ noch da");
    await karte.locator("button", { hasText: "Zum Auto-Backup" }).click();
    await page.waitForFunction(() => document.querySelector("[data-zweiter-ort]")?.classList.contains("sprung-markiert"), null, { timeout: 3000 });
    const oben = await page.evaluate(() => { const r = document.querySelector("[data-zweiter-ort]").getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; });
    return soll(oben, "zweiter Ort nicht im Bild") && "Weg steht da, Sprung trifft";
  });
  await step("Tablet: PC-/USB-Karte ohne toten Verbinden-Knopf, mit Weg", async () => {
    const t = await page.locator("[data-usb-tablet-weg]").innerText();
    soll(/Pro-Tresor/.test(t) && /Auto-Backup|zweiten Ort/.test(t), t);
    return soll(await page.locator("button", { hasText: /^PC-\/USB-Ordner verbinden$/ }).count() === 0, "toter Knopf noch da") && t.slice(0, 90);
  });
  await step("Tresor prüfen: Ladeanzeige, Ergebnis bleibt stehen, „Letzte Prüfung … – erfolgreich“", async () => {
    await page.locator("button", { hasText: "Tresor jetzt prüfen" }).click();
    const m = page.locator('[data-pruef="tresor"] [data-pruef-meldung]'); await m.waitFor({ timeout: 60000 });
    await page.waitForTimeout(9000); // Meldungen oben verschwinden nach 8 s – diese nicht
    const text = await m.innerText(), letzte = await page.locator('[data-pruef="tresor"] [data-pruef-letzte]').innerText();
    return soll(await m.isVisible() && /Prüfung/.test(text) && /Letzte Prüfung: .* – (erfolgreich|fehlgeschlagen)/.test(letzte), { text, letzte }) && letzte;
  });
  await step("Schrittfolge steht am Sicherungskasten", async () => {
    const t = (await page.locator("[data-sicherung-schritte]").innerText()).replace(/\s+/g, " ");
    return soll(/1\. Backup erstellen → 2\. Wiederherstellung testen → 3\. Nur im Notfall: Sicherung einlesen/.test(t), t) && t;
  });
  await step("Backup: Ordnername in Ortszeit; Ordner gemerkt – die zweite fragt nicht noch einmal", async () => {
    await page.evaluate(() => { window.__ordner.angesteckt = true; });
    await vollsicherungStarten(page, "lesbar");
    await page.waitForFunction(() => [...window.__ordner.ordner].some((o) => /\|Familienakte_Backup\/Familienakte_Vollsicherung_[^/]+$/.test(o)), null, { timeout: 120000 });
    await page.locator("[data-sicherungsziel] strong").waitFor({ timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector("button[disabled]")?.textContent?.includes("Backup erstellen"), null, { timeout: 120000 });
    const s1 = await page.evaluate(() => ({ namen: [...window.__ordner.ordner].map((o) => o.split("|")[1]).filter((p) => /^Familienakte_Backup\/Familienakte_Vollsicherung_[^/]+$/.test(p)), gewaehlt: window.__ordner.gewaehlt.length, token: window.__ordner.letzter }));
    const jetzt = new Date(), z = (n) => String(n).padStart(2, "0");
    const tag = `${jetzt.getFullYear()}-${z(jetzt.getMonth() + 1)}-${z(jetzt.getDate())}`;
    soll(s1.namen.length === 1 && new RegExp(`^Familienakte_Backup/Familienakte_Vollsicherung_${tag}_\\d\\d-\\d\\d$`).test(s1.namen[0]), s1);
    await page.evaluate((t) => { window.__ordner.festerToken = t; }, s1.token);
    await page.waitForTimeout(61000 - (Date.now() % 60000)); // nächste Minute: sonst hängt der Name „_2“ an (eigener Fall)
    await vollsicherungStarten(page, "lesbar");
    await page.waitForFunction(() => [...window.__ordner.ordner].filter((o) => /\|Familienakte_Backup\/Familienakte_Vollsicherung_[^/]+$/.test(o)).length === 2, null, { timeout: 120000 });
    const g2 = await page.evaluate(() => window.__ordner.gewaehlt.length);
    return soll(g2 === s1.gewaehlt, { vorher: s1.gewaehlt, nachher: g2 }) && `${s1.namen[0]} · zweite Sicherung ohne Ordnerwahl`;
  });
  await step("„Neue Unterlage“: mehrere Dateien gehen in den Eingang", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); await allesAufklappen(page);
    // 2.28.95: kein Kasten „Datentresor & Sicherung“ mehr auf der Startseite – „Neue Unterlage“ in den Dokumenten (Kasten „Unterlagen“).
    await page.locator('[data-ak="unt"]').click(); await page.locator("button", { hasText: "Neue Unterlage" }).first().click();
    // S3 (07.12.2026): „Neue Unterlage“ öffnet das Ablegen-Menü des Kopfes (Fotografieren · Dateien · Ordner), alles geht in den Eingang.
    await page.locator("[data-ablegen-auswahl]").waitFor();
    soll(await page.locator('[data-ablegen="dateien"]').count() === 1 && await page.locator('[data-ablegen="ordner"]').count() === 1, "Dateien-/Ordner-Wahl fehlt im Ablegen-Menü");
    await page.locator('[data-ablegen-eingabe="dateien"]').setInputFiles([
      { name: "Erfunden_Brief_A.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundener Brief A") },
      { name: "Erfunden_Brief_B.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundener Brief B") },
    ]);
    await page.waitForFunction(() => /Erfunden_Brief_A|Erfundener Brief A/.test(document.querySelector("main")?.innerText || "") && /Erfunden_Brief_B|Erfundener Brief B/.test(document.querySelector("main")?.innerText || ""), null, { timeout: 30000 });
    return "beide im Eingang";
  });
  // B12 Knopfmaß (HS2 10.12.2026): Knöpfe sind 32/36 px hoch; die Tippfläche wächst nie über einen größeren Knopf (vorher ≥ 48 px verlangt).
  await step("✦-Fenster: „Kopiert“ am Knopf, der Knopf nimmt den Tipp selbst, im gemeinsamen Knopfmaß", async () => {
    await page.locator(".ki-fab").click();
    const dlg = page.locator("[data-ki-weg]"); await dlg.waitFor();
    await dlg.locator("[data-ki-weg-knopf=kopieren]").click();
    await dlg.locator("textarea").first().fill("Bitte einen kurzen Brief an die Hausverwaltung entwerfen.");
    const k = dlg.locator("[data-ki-kopieren]"); await k.waitFor();
    const r = await k.evaluate((el) => { const b = el.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { h: b.height, w: b.width, trifft: !!t && (t === el || el.contains(t)) }; });
    await k.click();
    await page.waitForFunction(() => /Kopiert/.test(document.querySelector("[data-ki-kopieren]")?.textContent || ""), null, { timeout: 5000 });
    const soll_h = await page.evaluate(() => (() => { const c = getComputedStyle(document.documentElement), v = c.getPropertyValue("--knopf-hoehe").trim(); return parseFloat(v) * (v.endsWith("rem") ? parseFloat(c.fontSize) : 1); })()); // Variable steht in rem (wächst mit A··A)
    return soll(Math.abs(r.h - soll_h) <= 1 && r.trifft, { ...r, soll_h }) && `Höhe ${Math.round(r.h)} px · „Kopiert“`;
  });
  // Gerätetest 2.28.106 (Klaus 08.12.2026): „Neue Unterlagen“ und „Neu in der Akte“ sind EIN Kasten „Eingang“ – wieder vier Kästen.
  await step("Startseite (Plan 02.12. P5): „Als Nächstes“ im blauen Feld, vier Kästen (2.28.107: „Eingang“ statt „Neue Unterlagen“ + „Neu in der Akte“), ein Tipp führt hin", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const n = await page.locator("[data-ak]").count();
    const jetzt = await page.locator("[data-jetzt-dran] > button").count();
    soll(n === 4 && (await page.locator('[data-ak="neu"]').count()) === 0 && jetzt >= 1 && jetzt <= 3 && !(await page.locator('[data-klapp="zuletzt-wichtig"]').count()), { n, jetzt });
    if ((await page.locator("[data-ak-alle]").count()) === 0) await page.locator('[data-ak="kal"]').click();
    await page.locator("[data-ak-alle]").click();
    await page.waitForFunction(() => location.hash === "#reminders", null, { timeout: 8000 });
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await page.locator('[data-ak="mail"]').click(); // ohne ProMail: zur Karte „E-Mail-Wege“
    await page.waitForFunction(() => document.querySelector("[data-email-wege]")?.classList.contains("zurueck-hier"), null, { timeout: 8000 });
    return `${n} Kästen · ${jetzt} in „Als Nächstes“`;
  });
  await step("Briefumschlag im Kopf führt ins Postfach (ohne Postfach-App: Karte „E-Mail-Wege“), nicht mehr ins KI-Fenster", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    soll(await page.locator("[data-brief-knopf]").count() === 0, "alter Briefumschlag noch da");
    const k = page.locator("[data-postfach-knopf]"); if (!(await k.isVisible())) await page.locator("[data-kopf-auf]").click().catch(() => {});
    await page.locator("[data-postfach-knopf]").click();
    await page.waitForFunction(() => document.querySelector("[data-email-wege]")?.classList.contains("zurueck-hier"), null, { timeout: 8000 });
    return soll(!(await page.locator("[data-pseudo-text]").count()), "KI-Fenster ging auf") && "E-Mail-Karte markiert";
  });
  await step("Glocke oben: Chip „Tagebuch“ schaltet nur die Art (04.12.), der Link „Alle Tagebucheinträge ›“ führt ins Tagebuch", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const k = page.locator("[data-notiz-knopf]"); if (!(await k.isVisible())) await page.locator("[data-kopf-auf]").click().catch(() => {});
    await page.locator("[data-notiz-knopf]").click();
    await page.locator('[data-notiz-art-wahl="tagebuch"]').click();
    soll(await page.locator("[data-notiz-fenster]").count() === 1 && (await page.evaluate(() => location.hash)) !== "#memory", "Chip wechselte die Seite");
    await page.locator("[data-notiz-tagebuch]").click();
    await page.waitForFunction(() => location.hash === "#memory" && !document.querySelector("[data-notiz-fenster]"), null, { timeout: 8000 });
    return "Tagebuch offen";
  });
  await step("Suche findet Orte zuerst: „Arbeit und Anträge“ → Anträge & Bescheide, ein Tipp führt hin", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await page.locator(".global-search input").first().fill("Arbeit und Anträge");
    const g = page.locator('[data-such-gruppe]').first(); await g.waitFor();
    const kopf = await g.locator("h3").innerText(), zeilen = await g.locator("article strong").allInnerTexts();
    soll(/^Orte in der Familienakte/i.test(kopf) && zeilen.includes("Anträge & Bescheide"), { kopf, zeilen });
    await g.locator("article", { hasText: "Anträge & Bescheide" }).locator("button").first().click();
    await page.waitForFunction(() => /Anträge & Bescheide/.test(document.querySelector("main h1, main h2")?.textContent || ""), null, { timeout: 8000 });
    return zeilen.join(" · ");
  });
  await step("„wo ist der Ordner für die Krankenakten“ und „Postfach“ finden ihren Ort; Postfach springt an die E-Mail-Karte", async () => {
    const feld = page.locator(".global-search input").first();
    await feld.fill("wo ist der Ordner für die Krankenakten");
    const erst = page.locator('[data-such-gruppe] article strong').first(); await erst.waitFor();
    const krank = await erst.innerText();
    soll(/Diagnosen/.test(krank), krank);
    await feld.fill("Postfach");
    const z = page.locator('[data-such-gruppe] article', { hasText: "Postfach (E-Mail)" }).first(); await z.waitFor();
    await z.locator("button").first().click();
    const ok = await page.waitForFunction(() => document.querySelector("[data-email-wege]")?.classList.contains("zurueck-hier"), null, { timeout: 8000 }).then(() => true, () => false);
    soll(ok, await page.evaluate(() => ({ karte: !!document.querySelector("[data-email-wege]"), h: document.querySelector("main h1, main h2")?.textContent, such: !!document.querySelector("[data-such-gruppe]") })));
    return `${krank} · Postfach → E-Mail-Karte markiert`;
  });
  await step("✦-Fenster als Wegweiser: „Wo finde ich Anträge?“ → „Dorthin: Anträge & Bescheide“, ein Tipp führt hin", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await page.locator(".ki-fab").click();
    const dlg = page.locator("[data-ki-weg]"); await dlg.waitFor();
    await dlg.locator("[data-ki-weg-knopf=kopieren]").click();
    await dlg.locator("[data-ki-wunsch]").fill("Wo finde ich Arbeit und Anträge?");
    const ort = dlg.locator('[data-wegweiser-ort="Anträge & Bescheide"]'); await ort.waitFor();
    await ort.click();
    await page.waitForFunction(() => location.hash === "#assessment", null, { timeout: 8000 });
    return soll(await page.locator("[data-ki-weg]").count() === 1, "✦-Fenster ging zu") && "hingeführt, ✦ bleibt offen";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource|favicon/.test(x)); return soll(!e.length, e.join(" | ")); });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Gerätetest 02.12.2026"));
