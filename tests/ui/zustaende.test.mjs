// Regel „Zustände“ (Klaus 14.12.2026 über HS2, VERBINDLICH – CLAUDE.md): offener Pflicht-Schritt = Warnfarbe mit Fragezeichen
// („Prüfen?“, „Stimmt?“, „Backup?“), erledigt = grün mit ✓, grün mit Haken nie für Unerledigtes, kein ✓-Symbol auf Aktionsknöpfen
// („Erledigt setzen“ = leerer Kreis, danach grüner Haken; „Ablegen“ am Handy = Ablage-Symbol + Zahl), gesperrter Knopf führt beim
// Antippen zum offenen Schritt (Baustein `app/gesperrt.ts`). Bei 360×740 und 1280×800 über die Hauptansichten (`zustaendePruefen`).
// Gegenprobe in der Probe: ein Aktionsknopf mit ✓, ein ✓ ohne Erledigt-Marke, eine rote Pille ohne „?“ – jede wird erkannt.
// Gegenprobe von Hand: dieselbe Probe gegen main f558e97 → rot (siehe PR). Dazu: die Zahl der stummen `disabled`-Stellen wächst nicht.
import { startApp, launchBrowser, ready, zuSeite, step, soll, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { zustaendePruefen } from "./_zustaende.mjs";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Stumm gesperrte Knöpfe (`disabled={…}`) im Quelltext der Akte, Stand 14.12.2026. Neue gesperrte Knöpfe nehmen `sperrKnopf`
// (Grund + Sprung zum offenen Schritt); echtes `disabled` nur für „läuft gerade“. Wer hier erhöht, schreibt den Grund dazu.
const DISABLED_HOECHSTENS = Number(process.env.ZUSTAENDE_DISABLED || 0) || 324; // 2.28.121 C Punkt 15: 329 → 328; 2.28.122 Punkt 8: → 324 (Liste der offenen Stellen: docs/GESPERRT-OFFEN.md)
const disabledZaehlen = () => { const dir = path.join(ROOT, "app"); const je = {}; for (const f of readdirSync(dir)) { if (!f.endsWith(".tsx") || f.startsWith("stapel-") || f === "organizer-seite.tsx") continue; const n = (readFileSync(path.join(dir, f), "utf8").match(/\bdisabled=\{/g) || []).length; if (n) je[f] = n; } return je; };
// HS3 15.12.2026: „✓ Speichern“ in Formularen, die erst nach einem Tipp erscheinen (Auswahl › Bereich ändern, Termin, Anlegen), sah die
// Probe nie – sie misst nur offene Seiten. Darum zusätzlich im Quelltext: ein Haken (✓, ✔ oder das Symbol <Check/>) vor einem Handlungswort
// oder allein auf einem Knopf. Erledigt-Anzeigen („Gespeichert ✓“, „✓ Tresor eingerichtet“) sind keine Handlung und fallen nicht darunter.
const HANDLUNG = "Speichern|Übernehmen|Anlegen|Bestätigen|Ablegen|Hinzufügen|Senden|Stimmt|Weiter|Öffnen|Teilen|Drucken|Umbenennen|Löschen";
const hakenImQuelltext = (text) => {
  const funde = [];
  const muster = [new RegExp(`[✓✔]\\s*(${HANDLUNG})\\b`, "g"), new RegExp(`<Check\\b[^>]*/>\\s*(\\{[^}]*\\?\\s*"[^"]*"\\s*:\\s*")?(${HANDLUNG})\\b`, "g"), />\s*[✓✔]\s*<\/button>/g];
  // Ausnahme: der Haken steht nur im Ja-Zweig eines Zustands („c?.stimmt ? <><Check/>Stimmt</> : …“ – Umschalter, gedrückt = erledigt).
  for (const m of muster) for (const t of text.matchAll(m)) { if (/\?\s*<>\s*$/.test(text.slice(Math.max(0, t.index - 12), t.index))) continue; funde.push(t[0].replace(/\s+/g, " ").slice(0, 60)); }
  return funde;
};
const hakenZaehlen = () => { const funde = []; for (const d of ["app", "stapel-werkzeug"]) { const dir = path.join(ROOT, d); for (const f of readdirSync(dir)) { if (!f.endsWith(".tsx")) continue; for (const x of hakenImQuelltext(readFileSync(path.join(dir, f), "utf8"))) funde.push(`${d}/${f}: ${x}`); } } return funde; };

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [name, w, h] of [["360", 360, 740], ["1280", 1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* egal */ } });
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    const errors = collectErrors(page);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page);
    const pruefen = async () => { await page.waitForTimeout(300); const r = await zustaendePruefen(page); for (const f of r.funde.slice(0, 30)) console.log(`   ↳ ${f}`); soll(!r.funde.length, { zahl: r.zahl, funde: r.funde.slice(0, 10) }); return `${r.zahl.knoepfe} Knöpfe, ${r.zahl.haken} Haken im Text (alle an Erledigtem), ${r.zahl.offen} offene Schritte mit „?“, ${r.zahl.gesperrt} gesperrt mit Grund`; };
    await step(`${name} Startseite`, pruefen);
    await step(`${name} Eingang: „Prüfen?“ in Warnfarbe; „Ablegen“ trägt das Ablage-Symbol, keinen Haken`, async () => {
      await zuSeite(page, "inbox"); await ready(page);
      await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([
        { name: "Notiz_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Notiz Ahornweg (erfunden)") },
        { name: "Rechnung_Birkenhof.txt", mimeType: "text/plain", buffer: Buffer.from("Rechnung Birkenhof (erfunden) 12,50 EUR") }]);
      await page.locator(".intake-queue-item").nth(1).waitFor({ timeout: 30000 });
      const alle = page.locator('[data-auswahl-leiste] [data-auswahl-alle]').first(); await alle.click();
      const ablegen = page.locator('[data-auswahl-aktion="ablegen"]'); await ablegen.waitFor();
      const a = await ablegen.evaluate((b) => ({ text: b.textContent.trim(), name: b.getAttribute("aria-label") || b.textContent.trim(), ordner: !!b.querySelector("svg.lucide-folder-input"), haken: /[✓✔]/.test(b.textContent) || !!b.querySelector("svg.lucide-check") }));
      const stand = await page.locator("[data-eingang-stand]").first().textContent();
      soll(stand.trim() === "Prüfen?" && a.ordner && !a.haken && /ablegen/i.test(a.name) && (w > 600 || /^Ablegen \(\d+\)$/.test(a.name)), { stand, a });
      return `${await pruefen()} · Knopf „${a.name}“`;
    });
    await step(`${name} Eingang: gesperrtes „Ablegen“ ist nicht stumm – der Tipp nennt den Grund und führt zu „Prüfen“`, async () => {
      // Eine unbekannte Datei lässt sich nicht einfach ablegen: nur sie anhaken → „Ablegen“ ist gesperrt.
      await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Messwerte.xyz", mimeType: "application/octet-stream", buffer: Buffer.from([0, 1, 2, 3, 250, 251, 7, 9, 200, 1, 0, 0]) }]);
      const fremd = page.locator(".intake-queue-item", { hasText: "Messwerte" }); await fremd.waitFor({ timeout: 30000 });
      const alle = page.locator("[data-auswahl-leiste] [data-auswahl-alle]").first();
      for (let i = 0; i < 3 && await alle.getAttribute("data-auswahl-alle") !== "false"; i++) { await alle.click(); await page.waitForTimeout(250); }
      await fremd.locator("input[type=checkbox]").first().evaluate((e) => e.click()); // der Eingang merkt die Auswahl im nächsten Bild
      const ablegen = page.locator('[data-auswahl-aktion="ablegen"]'); await page.locator('[data-auswahl-aktion="ablegen"][aria-disabled="true"]').waitFor();
      const vor = await ablegen.evaluate((b) => ({ gesperrt: b.getAttribute("aria-disabled"), stumm: b.disabled, grund: b.getAttribute("title") }));
      const r = await zustaendePruefen(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await ablegen.click({ force: true }); // Playwright wartet bei aria-disabled sonst – ein Finger nicht
      const blase = page.locator("[data-gesperrt-grund]"); await blase.waitFor();
      const grund = (await blase.textContent()).trim(); await page.waitForTimeout(700);
      const ziel = await page.locator(".intake-queue-item [data-einzeln-pruefen]").first().evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; });
      const nochDa = await page.locator(".intake-queue-item").count();
      soll(vor.gesperrt === "true" && !vor.stumm && vor.grund === grund && /Prüfen/.test(grund) && ziel && nochDa === 3 && !r.funde.length, { vor, grund, ziel, nochDa, funde: r.funde.slice(0, 4) });
      return `Grund: „${grund}“, „Prüfen“ im Bild, nichts abgelegt`;
    });
    await step(`${name} Bibliothek mit Dokumentkarte`, async () => { await zuSeite(page, "documents"); await ready(page); await page.locator("[data-bibliothek-auge]").first().click(); await page.locator(".library-aktionen").first().waitFor(); return pruefen(); });
    await step(`${name} Vorgänge und offener Vorgang: „Erledigt setzen“ ist ein leerer Kreis, danach ein grüner Haken`, async () => {
      await zuSeite(page, "cockpit"); await ready(page); const liste = await pruefen();
      await page.locator("[data-vorgang-zeile] button[data-cockpit-eintrag]").nth(3).click(); await page.locator("[data-vorgang-werkzeuge]").waitFor();
      const knopf = page.locator('[data-vorgang-werkzeug="erledigt"]');
      const bild = () => knopf.evaluate((b) => ({ kreis: !!b.querySelector("svg.lucide-circle"), haken: !!b.querySelector("svg[class*=check]"), erledigt: b.getAttribute("data-erledigt"), farbe: b.querySelector("svg") ? getComputedStyle(b.querySelector("svg")).color : "" }));
      const offen = await bild(), offenFunde = await zustaendePruefen(page);
      await knopf.click(); await page.locator('[data-vorgang-werkzeug="erledigt"][data-erledigt]').waitFor();
      const zu = await bild(), zuFunde = await zustaendePruefen(page);
      const gruen = (zu.farbe.match(/\d+/g) || []).map(Number);
      await page.locator('[data-vorgang-werkzeug="erledigt"]').click(); await page.locator('[data-vorgang-werkzeug="erledigt"]:not([data-erledigt])').waitFor();
      soll(offen.kreis && !offen.haken && !offen.erledigt && zu.haken && zu.erledigt === "ja" && gruen[1] > gruen[0] + 30 && gruen[1] > gruen[2] + 20 && !offenFunde.funde.length && !zuFunde.funde.length, { offen, zu, a: offenFunde.funde.slice(0, 4), b: zuFunde.funde.slice(0, 4) });
      return `${liste} · offen: Kreis, erledigt: Haken in ${zu.farbe}, wieder geöffnet`;
    });
    await step(`${name} offener Vorgang: gesperrtes „Notiz speichern“ führt ins Notizfeld`, async () => {
      const k = page.locator("[data-dossier-notiz-speichern]"); await k.scrollIntoViewIfNeeded();
      const vor = await k.evaluate((b) => ({ gesperrt: b.getAttribute("aria-disabled"), stumm: b.disabled }));
      await k.click({ force: true }); const grund = (await page.locator("[data-gesperrt-grund]").textContent()).trim();
      const imFeld = await page.evaluate(() => document.activeElement?.tagName === "TEXTAREA");
      soll(vor.gesperrt === "true" && !vor.stumm && /Notiz/.test(grund) && imFeld, { vor, grund, imFeld });
      return `Grund: „${grund}“, Schreibmarke im Notizfeld`;
    });
    await step(`${name} Kalender & Fristen: „Als erledigt markieren“ ist ein Kreis`, async () => {
      await zuSeite(page, "reminders"); await ready(page);
      const k = await page.evaluate(() => { const b = [...document.querySelectorAll("[data-termin-erledigt], [data-mk-erledigt]")].filter((x) => x.offsetParent); return { n: b.length, kreis: b.every((x) => x.querySelector("svg.lucide-circle")), haken: b.some((x) => x.querySelector("svg.lucide-check")) }; });
      soll(k.n >= 3 && k.kreis && !k.haken, k);
      return `${await pruefen()} · ${k.n} Kreise`;
    });
    await step(`${name} Tresor & Backup`, async () => { await zuSeite(page, "security"); await ready(page); return pruefen(); });
    await step(`${name} Einstellungen`, async () => { await zuSeite(page, "einstellungen"); await ready(page); return pruefen(); });
    await step(`${name} Steuermappe: vor „kommt über ELSTER“ steht ein Pfeil, kein Haken`, async () => {
      await zuSeite(page, "steuer"); await ready(page);
      const e = await page.evaluate(() => [...document.querySelectorAll(".sm-st, .sm-i, [data-steuer-fehlt] *")].filter((x) => x.offsetParent && /ELSTER/.test(x.parentElement?.textContent || "")).map((x) => x.textContent.trim()).filter((t) => /[✓→]/.test(t)).slice(0, 6));
      soll(e.length >= 1 && e.every((t) => !/✓/.test(t)), e);
      return `${await pruefen()} · ${e.join(" | ").slice(0, 80)}`;
    });
    await step(`${name} Gegenprobe: Aktionsknopf mit ✓, ✓ ohne Erledigt-Marke, rote Pille ohne „?“ – alle erkannt`, async () => {
      const vorher = await zustaendePruefen(page);
      await page.evaluate(() => {
        const ort = document.querySelector(".site-main"); const d = document.createElement("div"); d.dataset.test = "zustand";
        d.innerHTML = '<button type="button" class="button primary">✓ 2</button><span style="color:#1f7a4d">✓ kommt später</span><button type="button" class="einr-k" data-einrichten-pille="test" data-stand="rot">Backup</button>';
        ort.prepend(d);
      });
      const mit = await zustaendePruefen(page);
      await page.evaluate(() => document.querySelector("[data-test=zustand]")?.remove());
      const a = mit.funde.find((f) => /„✓ 2“ trägt einen Haken/.test(f)), b = mit.funde.find((f) => /kommt später.*ohne Erledigt-Marke/.test(f)), c = mit.funde.find((f) => /Einrichten „Backup“ ist offen, aber ohne Fragezeichen/.test(f));
      soll(!vorher.funde.length && a && b && c && mit.funde.length === 3, { vorher: vorher.funde.slice(0, 3), mit: mit.funde });
      return "alle drei erkannt";
    });
    await step(`${name} keine Seitenfehler`, async () => { soll(!errors.length, errors.slice(0, 3)); return "0"; });
    await context.close();
  }
  // Eigene Akte (keine Demo): Einrichten-Leiste und eine erkannte, noch nicht bestätigte Frist.
  {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await page.evaluate(async () => { const f = window.__vaultFixture; const h = await f.browserVault();
      await f.createLocalScheduleBundle(h, { recordType: "deadline", title: "Frist: Widerspruch Abfallgebühren (erfunden)", dueAt: "2027-01-20", reminderAt: null, source: "Eingang: Bescheid Probe", notes: null, references: [],
        fristPruefung: { stand: "erkannt", weg: "kern", art: "allgemein", zitat: "Widerspruch bis 20.01.2027", seite: 1, erste: "2027-01-20", zweite: "2027-01-20", zweiteZitat: "", abgleich: "gleich", erkanntAm: new Date().toISOString(), teil: "Brieftext" } }); });
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await step("Eigene Akte: erkannte Frist – „Stimmt?“ in Warnfarbe auf gelbem Grund; nach dem Tipp bestätigt mit ✓", async () => {
      await zuSeite(page, "reminders"); await ready(page);
      const k = page.locator("[data-frist-stimmt]").first(); await k.waitFor(); await k.scrollIntoViewIfNeeded();
      const r = await zustaendePruefen(page); for (const f of r.funde) console.log(`   ↳ ${f}`);
      const text = (await k.textContent()).trim();
      await k.click(); await page.locator("[data-frist-stimmt]").first().waitFor({ state: "detached" });
      const meldung = await page.locator(".global-activity-row", { hasText: "Frist bestätigt" }).first().textContent().catch(() => "");
      soll(text === "Stimmt?" && !r.funde.length && /✓ Frist bestätigt/.test(meldung), { text, funde: r.funde.slice(0, 6), meldung });
      return `Knopf „${text}“, danach „${meldung.trim().slice(0, 40)}“`;
    });
    await context.close();
  }
  {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step("Neue Akte ohne Tresor: Einrichten-Leiste – Offenes rot mit „?“, nichts Offenes mit ✓", async () => {
      await page.locator("[data-einrichten-pille]").first().waitFor();
      const p = await page.evaluate(() => [...document.querySelectorAll("[data-einrichten-pille]")].filter((x) => x.offsetParent).map((x) => `${x.dataset.stand}:${x.textContent.trim()}`));
      const r = await zustaendePruefen(page); for (const f of r.funde) console.log(`   ↳ ${f}`);
      soll(p.filter((x) => /^rot:.*\?$/.test(x)).length >= 2 && p.every((x) => !/^rot:/.test(x) || x.endsWith("?")) && p.every((x) => /^gruen:/.test(x) === /✓/.test(x)) && !r.funde.length, { p, funde: r.funde.slice(0, 6) });
      return p.join(" · ");
    });
    await context.close();
  }
  await step("Kein Haken auf Handlungsknöpfen im Quelltext (auch in Fenstern, die erst nach einem Tipp aufgehen); Gegenprobe alter Stand erkannt", async () => {
    const funde = hakenZaehlen();
    const gegen = hakenImQuelltext('{sammelLaeuft ? "Wird gespeichert …" : "✓ Speichern"} <button><Check size={17}/> {arbeit ? "Wird gespeichert …" : "Speichern"}</button> <button data-leser-wort-stimmt>✓</button> „Gespeichert ✓“');
    soll(!funde.length && gegen.length === 3, { funde, gegen });
    return `0 Funde in app/ und stapel-werkzeug/ · Gegenprobe ${gegen.length}/3 erkannt („✓ Speichern“, <Check/> Speichern, ✓-Knopf; „Gespeichert ✓“ nicht)`;
  });
  await step("Stumm gesperrte Knöpfe (disabled) im Quelltext werden nicht mehr", async () => {
    const je = disabledZaehlen(), summe = Object.values(je).reduce((a, b) => a + b, 0);
    soll(summe <= DISABLED_HOECHSTENS, { summe, hoechstens: DISABLED_HOECHSTENS, hinweis: "Neue gesperrte Knöpfe nehmen sperrKnopf (app/gesperrt.ts): Grund + Sprung zum offenen Schritt." });
    return `${summe} Stellen in ${Object.keys(je).length} Dateien (höchstens ${DISABLED_HOECHSTENS})`;
  });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Zustände: offen = Warnfarbe mit „?“, erledigt = grün mit ✓, gesperrt führt zum offenen Schritt"));
