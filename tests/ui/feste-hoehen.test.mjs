// Feste Höhen und Maße (Klaus 14.12.2026 über HS2, VERBINDLICH – Regel in CLAUDE.md): auf allen Hauptansichten bei 360×740 und
// 1280×800, je bei normaler Schrift (100 %) und bei der größten Stufe von „A··A“ (150 %), wird gemessen (`_feste-hoehen.mjs`):
//  · jeder sichtbare Knopf, jedes Feld, jede Auswahl, jeder Chip: Knopf 28 px, der eine Hauptknopf 32 px, Symbolknopf 28×28, Feld 28 px,
//    Suchfeld 32 px, Chip 22 px/12 px, Knopfschrift 13 px/Gewicht ≤ 600/Rand 1 px, kein Knopf breiter als Inhalt + Polster, nichts
//    höher als 32 px, kein Text abgeschnitten – alle Maße mal Schriftfaktor (bei 150 % also 42/48/33 px);
//  · Listenzeilen einzeilig 36 px, zweizeilig 52 px;
//  · Abstände: Polster in Karten ≤ 12 px, zwischen Karten ≤ 8 px, zwischen Knöpfen ≤ 6 px, keine Mindesthöhe mit leerem Raum;
//  · Schrift: die Seite läuft nicht seitlich über, kein Wort bricht mitten im Wort, nichts abgeschnitten ohne „…“.
// Dazu: Start, Bibliothek und Eingang sind bei 360 px kürzer als auf main („der gewonnene Platz rückt auf“).
// Gegenproben: 40-px-Knopf · Knopf über die volle Breite · Karte mit Mindesthöhe · 24-px-Abstand · Knopf mit fester px-Höhe bei
// großer Schrift – jede wird erkannt. Die Probe läuft mit allen UI-Proben im PR-Lauf (Job „pruefung“) und blockiert den Merge.
import { startApp, launchBrowser, ready, zuSeite, step, soll, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { festeHoehenPruefen, zeilenPruefen, abstaendePruefen, schriftPruefen, AUSNAHMEN, ABSTAND_AUSNAHMEN } from "./_feste-hoehen.mjs";
import { seitenHoehen } from "./_seitenhoehe.mjs";

// Unterkante des Inhalts bei 360×740 auf main f558e97 (vor „Feste Höhen“, gemessen 14.12.2026 mit `node tests/ui/_seitenhoehe.mjs`).
const MAIN_HOEHE = { start: 864, bibliothek: 2016, eingang: 1093 };

const app = await startApp();
const browser = await launchBrowser();
try {
  await step("360: Start, Bibliothek und Eingang sind kürzer als auf main", async () => {
    const h = await seitenHoehen(browser, app.base);
    soll(h.start < MAIN_HOEHE.start && h.bibliothek < MAIN_HOEHE.bibliothek && h.eingang < MAIN_HOEHE.eingang, { jetzt: h, main: MAIN_HOEHE });
    return `Start ${MAIN_HOEHE.start} → ${h.start} px, Bibliothek ${MAIN_HOEHE.bibliothek} → ${h.bibliothek} px, Eingang ${MAIN_HOEHE.eingang} → ${h.eingang} px`;
  });
  for (const [w, h, schrift] of [[360, 740, 100], [1280, 800, 100], [360, 740, 150], [1280, 800, 150]]) {
    const name = `${w}${schrift === 100 ? "" : ` · A··A ${schrift} %`}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    // Werkstand: Eingangszeilen und Kästen so, wie der Nutzer sie zuerst sieht (das Gerüst klappt sie sonst für alle Proben auf).
    await context.addInitScript((p) => { try { localStorage.setItem("probe-werkstand", "1"); if (p !== 100) localStorage.setItem("pro_schrift_v1", String(p)); } catch { /* egal */ } }, schrift);
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    const errors = collectErrors(page);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page);
    const alles = async () => {
      const m = await festeHoehenPruefen(page), z = await zeilenPruefen(page), a = await abstaendePruefen(page), s = await schriftPruefen(page);
      return { m, z, a, s, funde: [...m.funde, ...z.funde, ...a.funde, ...s.funde] };
    };
    const messen = async (mindestens = 5) => {
      await page.waitForTimeout(400);
      const r = await alles();
      for (const f of r.funde.slice(0, 40)) console.log(`   ↳ ${f}`);
      const gesamt = r.m.zahl.knopf + r.m.zahl.haupt + r.m.zahl.symbol + r.m.zahl.feld + r.m.zahl.suche + r.m.zahl.chip;
      soll(gesamt >= mindestens && !r.funde.length && Math.abs(r.m.zahl.faktor - schrift / 100) < 0.01, { faktor: r.m.zahl.faktor, gemessen: r.m.zahl, funde: r.funde.slice(0, 12), mehr: Math.max(0, r.funde.length - 12) });
      return `${gesamt} gemessen (${r.m.zahl.knopf} Knöpfe, ${r.m.zahl.symbol} Symbolknöpfe, ${r.m.zahl.feld + r.m.zahl.suche} Felder, ${r.m.zahl.chip} Chips), ${r.z.zeilen} Listenzeilen, ${r.a.zahl.karten} Karten, ${r.s.woerter} Wörter`;
    };
    await step(`${name} Startseite`, () => messen());
    // 2.28.138 (Fund der Sage-Sitzung): die Einträge der aufgeklappten Seitenleiste waren 34 px hoch – die Probe hatte die Leiste nie geöffnet
    await step(`${name} Seitenleiste rechts aufgeklappt: Einträge ≤ 32 px, Schließen 28 px; Gegenprobe alte Höhe erkannt`, async () => {
      await page.locator(".seitenleiste-griff").click(); await page.locator(".seitenleiste-knoepfe [data-leiste]").first().waitFor(); await page.waitForTimeout(300);
      const r = await festeHoehenPruefen(page, { wurzel: ".seitenleiste" }), n = await page.locator(".seitenleiste-knoepfe [data-leiste]").count();
      await page.addStyleTag({ content: ".seitenleiste-knoepfe button { height: auto !important; min-height: 2.75rem !important; }" }).then((s) => s.evaluate((e) => { e.id = "probe-alt"; }));
      const alt = await festeHoehenPruefen(page, { wurzel: ".seitenleiste" }); await page.evaluate(() => document.getElementById("probe-alt")?.remove());
      await page.keyboard.press("Escape"); await page.locator(".seitenleiste-griff").waitFor();
      soll(!r.funde.length && n >= 4 && alt.funde.length >= n, { funde: r.funde, eintraege: n, gegenprobe: alt.funde.length });
      return `${n} Einträge, Gegenprobe ${alt.funde.length} Funde`;
    });
    await step(`${name} Eingang mit zwei Eingängen und Hinweiszeile`, async () => {
      await zuSeite(page, "inbox"); await ready(page);
      await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([
        { name: "Notiz_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Notiz Ahornweg (erfunden)") },
        { name: "Rechnung_Birkenhof.txt", mimeType: "text/plain", buffer: Buffer.from("Rechnung Birkenhof (erfunden) 12,50 EUR") }]);
      await page.locator(".intake-queue-item").nth(1).waitFor({ timeout: 30000 });
      return messen(8);
    });
    await step(`${name} Eingang: eine Zeile aufgeklappt`, async () => {
      const zeile = page.locator(".intake-queue-item button.queue-zeile").first();
      if (await zeile.getAttribute("aria-expanded") !== "true") await zeile.click();
      await page.locator(".intake-queue-item [data-einzeln-pruefen]").first().waitFor();
      return messen(8);
    });
    await step(`${name} Bibliothek`, async () => { await zuSeite(page, "documents"); await ready(page); return messen(10); });
    await step(`${name} Bibliothek: ganze Liste („Alle ansehen“) und eine Dokumentkarte (Auge)`, async () => {
      await page.locator("[data-bibliothek-alle], button:has-text('Alle ansehen')").first().click(); await page.locator("[data-bibliothek-liste]").waitFor();
      await page.locator("[data-bibliothek-auge]").first().click(); await page.locator(".library-aktionen").first().waitFor();
      return messen(20);
    });
    await step(`${name} Vorgänge (Liste)`, async () => { await zuSeite(page, "cockpit"); await ready(page); return messen(10); });
    await step(`${name} Vorgänge: offener Vorgang`, async () => {
      await page.locator("[data-vorgang-zeile] button[data-cockpit-eintrag]").first().click(); await page.locator("[data-vorgang-werkzeuge]").waitFor();
      return messen(5);
    });
    await step(`${name} Kalender & Fristen`, async () => { await zuSeite(page, "reminders"); await ready(page); return messen(20); });
    await step(`${name} Tresor & Backup`, async () => { await zuSeite(page, "security"); await ready(page); return messen(8); });
    await step(`${name} Einstellungen`, async () => { await zuSeite(page, "einstellungen"); await ready(page); return messen(8); });
    await step(`${name} Steuermappe`, async () => { await zuSeite(page, "steuer"); await ready(page); return messen(8); });
    await step(`${name} Gegenprobe: 40-px-Knopf, Knopf über die volle Breite, Karte mit Mindesthöhe, 24-px-Abstand${schrift === 100 ? "" : ", Knopf mit fester px-Höhe"} – alle erkannt`, async () => {
      await zuSeite(page, "einstellungen"); await ready(page);
      const vorher = await alles();
      await page.evaluate((gross) => {
        const ort = document.querySelector(".site-main"), f = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
        const knopf = (text, css, marke) => { const b = document.createElement("button"); b.type = "button"; b.className = "button secondary"; b.textContent = text; b.dataset.test = marke; b.style.cssText = css; return b; };
        const reihe = document.createElement("div"); reihe.dataset.test = "reihe";
        reihe.append(knopf("Zu hoch", `height: ${40 * f}px !important; min-height: ${40 * f}px !important;`, "hoch"), knopf("Zu breit", "display: flex !important; width: 100% !important;", "breit"));
        // Ein Knopf mit fester px-Höhe wächst bei großer Schrift nicht mit – sein Maß stimmt dann nicht mehr.
        if (gross) reihe.append(knopf("Feste Pixel", "height: 28px !important; min-height: 28px !important;", "fest"));
        ort.prepend(reihe);
        const karten = [...ort.querySelectorAll(".card")].filter((k) => k.offsetParent && !k.matches("button"));
        const leer = document.createElement("section"); leer.className = "card"; leer.dataset.test = "leer"; leer.textContent = "Karte mit Mindesthöhe"; leer.style.cssText = "min-height: 300px !important;";
        karten[0].after(leer);
        karten[karten.length - 1].dataset.test = "abstand"; karten[karten.length - 1].style.setProperty("margin-bottom", `${24 * f}px`, "important");
        const nach = document.createElement("section"); nach.className = "card"; nach.dataset.test = "nach"; nach.textContent = "Karte nach dem Abstand"; karten[karten.length - 1].after(nach);
      }, schrift !== 100);
      const mit = await alles();
      await page.evaluate(() => { document.querySelectorAll("[data-test=reihe], [data-test=leer], [data-test=nach]").forEach((e) => e.remove()); const k = document.querySelector("[data-test=abstand]"); k?.style.removeProperty("margin-bottom"); k?.removeAttribute("data-test"); });
      const nachher = await alles();
      const hat = (re) => mit.funde.find((f) => re.test(f));
      const hoch = hat(/„Zu hoch“.*hoch/), breit = hat(/„Zu breit“.*breit/), leer = hat(/Karte mit Mindesthöhe.*leeren Raum/), abstand = hat(/^Abstand \d+(\.\d+)? px nach/), fest = schrift === 100 ? "–" : hat(/„Feste Pixel“.*hoch/);
      soll(!vorher.funde.length && hoch && breit && leer && abstand && fest && !nachher.funde.length, { vorher: vorher.funde.slice(0, 4), mit: mit.funde.slice(0, 10), nachher: nachher.funde.slice(0, 4) });
      return [hoch, breit, leer, abstand, fest === "–" ? null : fest].filter(Boolean).join(" · ");
    });
    await step(`${name} keine Seitenfehler`, async () => { soll(!errors.length, errors.slice(0, 3)); return "0"; });
    await context.close();
  }
  await step("Ausnahmelisten: jeder Eintrag hat Auswahl und Grund", async () => {
    const alle = [...AUSNAHMEN, ...ABSTAND_AUSNAHMEN];
    soll(alle.every((a) => a.sel && a.grund && a.grund.length > 10), alle.filter((a) => !a.grund).map((a) => a.sel));
    return `${AUSNAHMEN.length} Ausnahmen der Höhenregel, ${ABSTAND_AUSNAHMEN.length} der Abstandsregel`;
  });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Feste Höhen und Maße (360×740 und 1280×800, 100 % und A··A 150 %, alle Hauptansichten)"));
