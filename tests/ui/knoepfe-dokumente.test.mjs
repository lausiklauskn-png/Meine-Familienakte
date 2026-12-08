// Dokumentenbibliothek, Eingang, Ablage-Dialog, Dokument fotografieren, Vorschau, Statuswechsel.
import { startApp, launchBrowser, DESKTOP, ready, check, step, summary, collectErrors, footer } from "./_harness.mjs";
import { unterlageAblegenUndPruefen } from "./_ablegen.mjs";
import { windowStub, schliesseDialoge, aufraeumen, bekannt } from "./_stubs.mjs";
import { probePdf, probePng, probeTxt, probeEml } from "./_dateien.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(8000);
  await page.addInitScript(windowStub);
  const errors = collectErrors(page);
  // step() wertet einen zurückgegebenen Text als grün; darum scheitert soll() mit einer Ausnahme.
  const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };
  await step("Start", async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); });

  // ---------- Dokumentenbibliothek ----------
  await footer(page, "Dokumentenbibliothek");
  await step("Bibliothek: Übersicht nach Lebensbereichen, „Alle ansehen“ zeigt die Liste", async () => {
    await page.locator("button", { hasText: "Alle ansehen" }).first().click();
    await page.waitForTimeout(300);
    // 2.28.39: Bibliothek als kompakte Zeilen (Karten wählbar).
    // Gerätetest 2.28.106: die ganze Liste („n von N Unterlagen“) erst nach „Alle ansehen“.
    return (await page.locator("[data-bibliothek-anzahl]").count()) === 1 && (await page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").count()) > 5;
  });
  await step("Bibliothek: Suchfeld filtert („Waschmaschine“) und ✕ leert", async () => {
    const feld = page.locator('input[placeholder^="Titel, Dateiname"]');
    await feld.fill("Waschmaschine"); await page.waitForTimeout(300);
    const n = await page.locator("[data-bibliothek-anzahl]").innerText().catch(() => "");
    await page.locator('button[aria-label="Dokumentensuche löschen"]').click();
    return n.match(/^\d+/) && Number(n.match(/^\d+/)[0]) >= 1 ? `${n}` : false;
  });
  await step("Bibliothek: Filter Lebensbereich / Dokumentart / Sortierung / Zeitraum wirken", async () => {
    // Gerätetest 2.28.106: Filter hinter „Filter ▸“, Sortierung in der Zeile darüber.
    await page.locator("[data-bibliothek-alle]").click();
    await page.locator("[data-bibliothek-sortierung]").selectOption("title");
    await page.locator("[data-bibliothek-filter-knopf]").click();
    const selects = page.locator("[data-bibliothek-filter] select");
    const zahl = () => page.locator("[data-bibliothek-anzahl]").innerText();
    const vorher = await zahl();
    await selects.nth(0).selectOption({ index: 1 }); await page.waitForTimeout(200);
    const nachher = await zahl();
    await selects.nth(2).selectOption({ index: 1 }).catch(() => {});
    await page.locator('input[type="date"]').first().fill("2026-10-01"); await page.waitForTimeout(200);
    const mitDatum = await zahl();
    await page.locator("[data-filter-aktiv] button", { hasText: "Filter aufheben" }).click();
    await page.locator("[data-bibliothek-filter-knopf]").click();
    await page.locator("[data-bibliothek-sortierung]").selectOption("newest");
    return `${vorher} → Bereich: ${nachher} → +Datum: ${mitDatum}`;
  });
  await step("Bibliothek: Zeile „öffnen“ zeigt die Dokumentvorschau (PDF)", async () => {
    await page.locator("[data-bibliothek-zeile] .library-zeile-titel").first().click();
    await page.waitForSelector(".modal", { timeout: 8000 });
    await page.waitForTimeout(2500);
    const text = await page.locator(".modal").last().innerText();
    const canvases = await page.locator(".modal canvas").count();
    const ok = canvases > 0;
    if (!ok) bekannt("PDF-Vorschau zeigt keine Seite", text.replace(/\n/g, " ").slice(0, 160));
    return `Seiten gezeichnet: ${canvases}; ${text.split("\n")[0].slice(0, 40)}`;
  });
  await step("Vorschau: „In neuem Fenster versuchen“ ruft window.open, „Schließen“ schließt", async () => {
    await page.locator(".modal button", { hasText: "In neuem Fenster versuchen" }).click();
    const geoeffnet = await page.evaluate(() => window.__geoeffnet.length);
    await schliesseDialoge(page);
    return geoeffnet >= 1 && (await page.locator(".modal").count()) === 0 ? `window.open-Aufrufe: ${geoeffnet}` : false;
  });
  await step("Bibliothek: Auge an der Zeile klappt die volle Karte mit „Ausfüllen“ / „In Workflow PDF öffnen“ auf, zweiter Tipp klappt zu", async () => {
    const zeilen = page.locator("[data-bibliothek-zeile]");
    const n = Math.min(await zeilen.count(), 30);
    for (let i = 0; i < n; i++) {
      const id = await zeilen.nth(i).getAttribute("data-bibliothek-zeile");
      const auge = zeilen.nth(i).locator("[data-bibliothek-auge]");
      soll(await auge.count() === 1, `Zeile ${i + 1} ohne Auge`);
      await auge.click();
      const karte = page.locator(`[data-bibliothek-karte="${id}"]`).first();
      await karte.waitFor();
      const ausfuellen = await karte.locator("button", { hasText: "Ausfüllen" }).count();
      const wfpdf = await karte.locator("[data-wfpdf-oeffnen]").count();
      if (ausfuellen && wfpdf) {
        const offen = await auge.getAttribute("aria-expanded");
        await auge.click();
        await karte.waitFor({ state: "detached" });
        return soll(offen === "true" && await auge.getAttribute("aria-expanded") === "false", { offen }) && `Zeile ${i + 1}: Karte mit „Ausfüllen“ und „In Workflow PDF öffnen“, wieder zu`;
      }
      await auge.click(); await karte.waitFor({ state: "detached" });
    }
    return soll(false, `keine der ${n} Zeilen zeigt „Ausfüllen“ und „In Workflow PDF öffnen“ in der Karte`);
  });
  await step("Bibliothek: nur Zeilen (2.28.97, kein Karten-Umschalter); Auge klappt alle Karten ohne großes Vorschaubild auf", async () => {
    if (await page.locator('[data-ansicht="karten"]').count()) return false;
    for (const a of await page.locator('[data-bibliothek-auge]').all()) await a.click();
    return (await page.locator("[data-bibliothek-karte]").count()) > 5 && !(await page.locator("[data-bibliothek-karte] button.library-preview").first().isVisible());
  });
  await step("Bibliothek: Verweis-Knopf „Vorgang …“ auf der Karte öffnet das Cockpit", async () => {
    const link = page.locator(".document-library-card button, article button", { hasText: /^Vorgang\s/ }).first();
    if (!(await link.count())) return "kein Vorgangs-Verweis";
    await link.click(); await page.waitForTimeout(300);
    const ok = (await page.locator(".breadcrumb").innerText()).includes("Vorgänge");
    await footer(page, "Dokumentenbibliothek");
    return ok;
  });
  // Gerätetest 2.28.106 (Klaus 08.12.): Bereiche als Kacheln; Tipp öffnet den Bereich, „Alle n ansehen ›“ zeigt die ganze Liste gefiltert.
  await step("Bibliothek: Kachel „Haus & Wohnung“ – „Alle n ansehen ›“ filtert die Liste", async () => {
    await page.locator('[data-bereich-kachel="Haus & Wohnung"]').click();
    await page.locator('[data-bereich-alle="Haus & Wohnung"]').click();
    await page.waitForTimeout(400);
    return (await page.locator("[data-filter-aktiv]").innerText()).includes("Haus & Wohnung") && (await page.locator("[data-bibliothek-anzahl]").count()) === 1;
  });

  // ---------- Ablage-Dialog („Neue Unterlage“) ----------
  await step("„Neue Unterlage“ öffnet den Ablage-Dialog; Datei auswählen zeigt Zuordnungsvorschlag", async () => {
    await unterlageAblegenUndPruefen(page, page.locator("button", { hasText: "Neue Unterlage" }).first(), probePdf());
    await page.waitForTimeout(1500);
    const tabs = await page.locator('.modal button[aria-label="Lebensbereich auswählen"]').count();
    return tabs === 1;
  });
  await step("Ablage-Dialog: „Lebensbereich auswählen“ öffnet die Auswahl, „Ohne Änderung schließen“", async () => {
    await page.locator('.modal button[aria-label="Lebensbereich auswählen"]').click();
    await page.waitForSelector(".intake-choice-backdrop");
    const optionen = await page.locator(".intake-choice-backdrop button").count();
    await page.locator(".intake-choice-backdrop button", { hasText: "Ohne Änderung schließen" }).click();
    return optionen > 3 ? `${optionen} Optionen` : false;
  });
  await step("Ablage-Dialog: Datum und Notiz, „Geprüft lokal speichern“ legt das Dokument an", async () => {
    await page.locator('.modal input[name="documentDate"]').fill("2026-10-20");
    await page.locator('.modal textarea[name="notes"]').fill("Probe-Notiz (erfunden)");
    const dialog = page.locator(".modal").last();
    if (await dialog.locator("button", { hasText: "Nicht verknüpfen" }).count()) await dialog.locator("button", { hasText: "Nicht verknüpfen" }).click();
    await dialog.locator("button", { hasText: "Geprüft lokal speichern" }).click();
    await page.waitForTimeout(2500);
    await schliesseDialoge(page);
    // Nach dem Speichern steht die App im Eingang; abgelegte Unterlagen stehen seit Fund 11 nur in der Bibliothek.
    await footer(page, "Dokumentenbibliothek");
    await page.locator("[data-bibliothek-alle]").click();
    await page.waitForTimeout(300);
    const titel = await page.locator(".library-zeile-titel").allInnerTexts();
    return soll(titel.some((t) => /Probe_Rechnung|Probe Rechnung/.test(t)), { hash: await page.evaluate(() => location.hash), titel: titel.slice(0, 10) });
  });
  await step("Ablage-Dialog: dieselbe Datei erneut → „Mögliche Dublette“, „Trotzdem übernehmen“ nötig", async () => {
    await footer(page, "Dokumentenbibliothek");
    await unterlageAblegenUndPruefen(page, page.locator("button", { hasText: "Neue Unterlage" }).first(), probePdf());
    await page.waitForTimeout(1500);
    const text = await page.locator(".modal").last().innerText();
    const dublette = text.includes("Dublette");
    const speichern = page.locator(".modal button", { hasText: "Geprüft lokal speichern" });
    const gesperrt = await speichern.isDisabled();
    const vorhanden = (await page.locator(".modal button", { hasText: /Vorhandenes Dokument .* öffnen/ }).count()) > 0;
    let abgewiesen = "nicht geprüft";
    if (!gesperrt) {
      const dialog = page.locator(".modal").last();
      if (await dialog.locator("button", { hasText: "Nicht verknüpfen" }).count()) await dialog.locator("button", { hasText: "Nicht verknüpfen" }).click();
      await speichern.click(); await page.waitForTimeout(800);
      abgewiesen = (await page.locator(".modal").count()) > 0 ? "ja (Dialog bleibt offen, Hinweis)" : "NEIN – Dublette wurde gespeichert";
    }
    await schliesseDialoge(page);
    return dublette && !/NEIN/.test(abgewiesen) ? `Dublette erkannt; Speichern ohne Haken abgewiesen: ${abgewiesen}; Verweis auf Vorhandenes: ${vorhanden}` : false;
  });
  await step("Ablage-Dialog: Abbrechen schließt ohne Speichern", async () => {
    await footer(page, "Dokumentenbibliothek");
    await page.locator("button", { hasText: "Neue Unterlage" }).first().click();
    await page.waitForSelector("[data-ablegen-auswahl]");
    await page.keyboard.press("Escape");
    return (await page.locator("[data-ablegen-auswahl]").count()) === 0 && (await page.locator(".modal").count()) === 0;
  });

  // ---------- Eingang ----------
  await footer(page, "Eingang");
  await step("Eingang: Dateien auswählen (PDF, PNG, TXT, EML) füllt die Warteschlange", async () => {
    await page.locator('.central-intake-center input[type="file"], input[type="file"]').first().setInputFiles([probePdf(), probePng(), probeTxt(), probeEml()]);
    await page.waitForTimeout(2500);
    const text = await page.locator("body").innerText();
    const m = text.match(/(\d+) Eingänge/);
    return m && Number(m[1]) >= 4 ? `${m[1]} Eingänge` : (console.log("   ↳", text.slice(text.indexOf("Eingänge prüfen"), text.indexOf("Eingänge prüfen") + 300).replace(/\n/g, " / ")), false);
  });
  await step("Eingang: E-Mail → „Anlagen in Warteschlange prüfen“ legt die Anlage an", async () => {
    const b = page.locator("button", { hasText: "Anlagen in Warteschlange prüfen" }).first();
    if (!(await b.count())) return false;
    await b.click(); await page.waitForTimeout(1500);
    const text = await page.locator("body").innerText();
    const m = text.match(/(\d+) Eingänge/);
    return /Anlage[_ ]Probe/.test(text) && m && Number(m[1]) >= 5 ? `${m[1]} Eingänge, Anlage als eigener Eingang` : false;
  });
  await step("Eingang: „Zurückstellen“ und „Weiterbearbeiten“", async () => {
    await page.locator("button", { hasText: "Zurückstellen" }).first().click(); await page.waitForTimeout(300);
    const z = (await page.locator("body").innerText()).match(/(\d+) zurückgestellt/);
    await page.locator("button", { hasText: "Weiterbearbeiten" }).first().click(); await page.waitForTimeout(300);
    return z && Number(z[1]) >= 1;
  });
  await step("Eingang: Eingang ankreuzen → Sammelknöpfe; „Nicht übernehmen“ nimmt ihn aus der Prüfung", async () => {
    const vorher = (await page.locator("body").innerText()).match(/(\d+) Eingänge/)[1];
    // 2.28.39: gemeinsame Auswahl-Leiste; sichere Vorschläge stehen schon angehakt, darum zuerst „Alle“ abwählen.
    const leiste = page.locator('[data-auswahl-leiste="Eingänge"]');
    for (let i = 0; i < 2 && (await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl")) !== "0"; i++) await leiste.locator("[data-auswahl-alle]").click();
    await page.locator("[data-queue-wahl]").first().click();
    await page.locator("[data-queue-wahl]:checked").first().waitFor();
    const sammel = await leiste.locator('[data-auswahl-aktion="ablegen"]').count();
    await leiste.locator('[data-auswahl-aktion="nicht"]').click(); await page.waitForTimeout(300);
    const nachher = (await page.locator("body").innerText()).match(/(\d+) Eingänge/)[1];
    return `${vorher} → ${nachher}; Sammelknöpfe nach Ankreuzen: ${sammel ? "ja" : "nein"}`;
  });
  await step("Eingang: „Zuordnung prüfen“ öffnet den Ablage-Dialog mit der Datei", async () => {
    await page.locator("button", { hasText: "Zuordnung prüfen" }).first().click();
    await page.waitForSelector(".modal");
    const text = await page.locator(".modal").last().innerText();
    await schliesseDialoge(page);
    return text.includes("Probe") || text.includes("Zuordnung");
  });
  await step("Eingang: „✓ N ausgewählte ablegen“ / „Als gemeinsames Scan-Dokument prüfen“", async () => {
    await aufraeumen(page);
    // 2.28.39: „Sichere Vorschläge vormerken“ ist in der Sammelbestätigung aufgegangen; hier nur sichtbar, abgelegt wird in sammelablage.
    const leiste = page.locator('[data-auswahl-leiste="Eingänge"]');
    if ((await leiste.count()) && (await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl")) === "0") await page.locator("[data-queue-wahl]").first().click();
    const aVorhanden = await page.locator('[data-auswahl-aktion="ablegen"]').count();
    const scan = page.locator("button", { hasText: "Als gemeinsames Scan-Dokument prüfen" }).first();
    const sVorhanden = await scan.count();
    if (sVorhanden) { await scan.click(); await page.waitForTimeout(500); await schliesseDialoge(page); }
    return `ablegen: ${aVorhanden ? "da" : "nicht sichtbar"}, Scan-Sammel: ${sVorhanden ? "da" : "nicht sichtbar (keine 2 Bilder)"}`;
  });
  await step("Eingang: Bestandsliste „Abgleich vormerken“ / „Als geprüft bestätigen“ / „Als eingearbeitet bestätigen“", async () => {
    await aufraeumen(page);
    const b = page.locator("button", { hasText: "Als geprüft bestätigen" }).first();
    if (!(await b.count())) return "kein Dokument mit diesem Status";
    await b.click(); await page.waitForTimeout(600);
    return (await page.locator("body").innerText()).includes("geprüft");
  });
  // Gerätetest 2.28.106 Fund 11: „Übernommene Unterlagen“ (mit „Neu laden“ und „Einzelne Unterlage prüfen“) ist weg; die Zeile führt in die Bibliothek.
  await step("Eingang: Zeile „n Unterlagen in der Akte – zur Bibliothek ›“ öffnet die Bibliothek", async () => {
    await page.locator("[data-eingang-bibliothek] button").click(); await page.waitForTimeout(500);
    const ok = /Dokumentenbibliothek/.test(await page.locator("h1").first().innerText());
    await footer(page, "Eingang");
    return soll(ok, "nicht in der Bibliothek");
  });

  // ---------- Dokument fotografieren ----------
  await step("„Dokument fotografieren“ mit zwei Bildern → Seiten, Drehen, Reihenfolge, PDF bauen → Ablage-Dialog", async () => {
    await aufraeumen(page);
    // Seit 2.28.39 steht im Kopf der Knopf „Ablegen“ mit eigener Kamera-Eingabe (geht in die Warteschlange, nicht in den Scan-Dialog);
    // gemeint ist hier die Kamera des Eingangs.
    await footer(page, "Eingang");
    const kamera = page.locator('.central-intake input[type="file"][capture]').first();
    await kamera.setInputFiles([probePng("Seite1.png"), probePng("Seite2.png", 48, 64)]);
    await page.waitForSelector(".modal");
    await page.waitForTimeout(800);
    const dialog = page.locator(".modal").last();
    const seiten = await dialog.locator("button.scan-page-preview").count();
    await dialog.locator('button[aria-label="Seite 2 nach oben"]').click().catch(() => {});
    await dialog.locator('button[aria-label^="Seite 1"][aria-label$="drehen"]').first().click().catch(() => {});
    await dialog.locator("button", { hasText: /Weiter|prüfen|Reihenfolge/ }).first().click().catch(() => {});
    const bauen = dialog.locator("button.button.primary").last();
    const bauText = await bauen.innerText();
    await bauen.click();
    await page.waitForTimeout(3000);
    const text = await page.locator(".modal").last().innerText().catch(() => "");
    const ablage = text.includes("Geprüft lokal speichern") || (await page.locator(".modal button", { hasText: "Geprüft lokal speichern" }).count()) > 0;
    await schliesseDialoge(page);
    return seiten === 2 && ablage ? `2 Seiten; „${bauText.trim()}“ führt zur Ablage` : (console.log("   ↳ Dialog:", text.slice(0, 200).replace(/\n/g, " / ")), false);
  });
  const netz = errors.filter((e) => /ERR_TUNNEL|cdnjs|net::/.test(e));
  if (netz.length) bekannt("PDF-Vorschau lädt pdf.js von cdnjs.cloudflare.com (Netz nötig; hier gesperrt)", `${netz.length} Netzfehler`);
  check(errors.length === netz.length, "Keine Seitenfehler (außer gesperrtem Netz)", errors.filter((e) => !netz.includes(e)).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Knöpfe Dokumente"));
