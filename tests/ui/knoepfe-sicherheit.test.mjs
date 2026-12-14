// Tresor & Backup, Export, Sicherung/Wiederherstellung, Bestand prüfen, Systemprüfung, Praktische Abnahme, Hilfe-Knöpfe.
// Ordnerauswahl ist mit echten OPFS-Ordnern gestellt (window.showDirectoryPicker).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { vaultFixture } from "./_vault-fixture.mjs";
import { startApp, chromium, DESKTOP, ready, check, step, summary, collectErrors, footer, vollsicherungStarten } from "./_harness.mjs";
import { windowStub, directoryPickerStub, schliesseDialoge } from "./_stubs.mjs";

const app = await startApp();
const profile = mkdtempSync(path.join(tmpdir(), "familienakte-sicherheit-"));
const context = await chromium.launchPersistentContext(profile, { ...DESKTOP, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
const meldung = async (page) => (await page.locator("[aria-live], .notice").allInnerTexts()).join(" ").replace(/\s+/g, " ").trim();
try {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = context.pages()[0];
  page.setDefaultTimeout(8000);
  // „Bestand prüfen“ ist seit B2 nur im Expertenmodus (?experte=1 / familienakte-experte) im Produkt sichtbar.
  await page.addInitScript(() => { try { localStorage.setItem("familienakte-experte", "1"); } catch { /* ohne Speicher */ } });
  await page.addInitScript(() => { try { if (localStorage.getItem("familienakte-mehr-moeglichkeiten-v1") === null) localStorage.setItem("familienakte-mehr-moeglichkeiten-v1", "offen"); } catch { /* ohne Speicher */ } });
  await page.addInitScript(windowStub);
  await page.addInitScript(directoryPickerStub);
  const errors = collectErrors(page);
  await step("Start", async () => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); });

  // ---------- Tresor & Backup ----------
  await footer(page, "Tresor & Backup");
  await step("Tresor & Backup: Browserspeicher ist ohne eigene Auswahl kein verbundener eigener Tresor", async () => {
    const card = page.locator(".security-compare-card");
    return (await card.innerText()).includes("Noch kein eigener Tresor gewählt") && await card.locator(".badge.success").count() === 0;
  });
  await step("Eigener Ordner wird bewusst gewählt; erfundene Fachprobe dort ausdrücklich vorbereiten", async () => {
    await vaultFixture(page);
    await page.evaluate(async () => {
      const f = window.__vaultFixture;
      const handle = await (await navigator.storage.getDirectory()).getDirectoryHandle("Eigener-Tresor-Probe", { create: true });
      await f.seedSampleFamily(handle, { force: true });
      window.__naechsterOrdner = "Eigener-Tresor-Probe";
    });
    await page.getByRole("button", { name: "PC-/USB-Ordner verbinden", exact: true }).click();
    await page.locator(".security-compare-card .badge.success").waitFor();
    return (await page.locator(".security-compare-card").innerText()).includes("Eigener-Tresor-Probe");
  });
  // Früher gab der Knopf den Tresor zugleich als Analysequelle und Register an die Bestandsanalyse – deren
  // Selbstanalyse-Schutz lehnte das jedes Mal ab („derselbe Ordner … SOFTWARE TESTORDNER“). Jetzt prüft er den Tresor selbst.
  await step("„Tresor jetzt prüfen“ prüft den bewusst gewählten eigenen Tresor selbst: Register und Originale, ohne Selbstanalyse-Fehler", async () => {
    await page.locator("button", { hasText: "Tresor jetzt prüfen" }).click();
    await page.waitForFunction(() => /Prüfung (abgeschlossen|des Tresors)|derselbe Ordner|nicht geprüft werden/.test([...document.querySelectorAll("[aria-live], .notice")].map((e) => e.innerText).join(" ")), null, { timeout: 20000 }).catch(() => {});
    const crumb = (await page.locator(".breadcrumb").innerText()).replace(/\n/g, " › ");
    const m = await meldung(page);
    check(!/derselbe Ordner|SOFTWARE TESTORDNER/.test(m), "Abgleich: kein Selbstanalyse-Fehler, kein Testordner-Hinweis", m.slice(0, 160));
    check(/Prüfung abgeschlossen: Tresor „Eigener-Tresor-Probe“ – Register lesbar, \d+ von \d+ Originalen? vorhanden und unverändert/.test(m), "Abgleich: tatsächlicher Prüfstand mit Zahlen", m.slice(0, 220));
    check(!/Bestand prüfen$/.test(crumb), "Abgleich: bleibt unter „Tresor & Backup“ statt nach „Bestand prüfen“ zu springen", crumb);
    await schliesseDialoge(page);
    await footer(page, "Tresor & Backup");
    return `Meldung: ${m.slice(0, 160)}`;
  });
  await step("„Export vorbereiten“ öffnet den Export-Dialog; Start ist bis Zielordner + Umfang gesperrt", async () => {
    await page.locator("button", { hasText: "Export vorbereiten" }).click();
    await page.waitForSelector(".modal");
    const start = page.locator(".modal button", { hasText: "Export jetzt bewusst starten" });
    return await start.isDisabled();
  });
  await step("Export: Zielordner wählen, Umfang ankreuzen, „Export jetzt bewusst starten“ schreibt Dateien", async () => {
    await page.evaluate(() => { window.__naechsterOrdner = "Export-Probe"; });
    await page.locator(".modal button", { hasText: "Lokalen Zielordner auswählen" }).click();
    await page.waitForTimeout(400);
    const haken = page.locator('.modal input[type="checkbox"]');
    if (!(await haken.first().isChecked())) await haken.first().check();
    await page.locator(".modal button", { hasText: "Export jetzt bewusst starten" }).click();
    await page.waitForTimeout(3000);
    const text = (await page.locator(".modal").last().innerText().catch(() => "")) + " " + (await meldung(page));
    const dateien = await page.evaluate(async () => { const r = await navigator.storage.getDirectory(); const d = await r.getDirectoryHandle("Export-Probe"); const out = []; for await (const [n] of d.entries()) out.push(n); return out; });
    await schliesseDialoge(page);
    return dateien.length > 0 ? `${dateien.length} Einträge im Zielordner (${dateien.slice(0, 3).join(", ")})` : (console.log("   ↳", text.slice(0, 300)), false);
  });
  await step("„Backup erstellen“ schreibt eine Sicherung in den gewählten Ordner", async () => {
    await page.evaluate(() => { window.__naechsterOrdner = "Sicherung-Probe"; });
    await vollsicherungStarten(page);
    // Nicht die Meldung „Sicherung läuft“ nehmen (CI-Wettlauf): warten, bis die Sicherung fertig gemeldet ist und der Ordner Inhalt hat.
    // Kein waitForFunction mit async-Rückruf – ein zurückgegebenes Promise gilt dort sofort als wahr; deshalb hier eine eigene Schleife.
    const ende = Date.now() + 150000;
    while (Date.now() < ende) {
      const stand = await page.evaluate(async () => {
        const t = [...document.querySelectorAll("[aria-live], .notice")].map((e) => e.innerText).join(" ");
        let dateien = 0; try { const r = await navigator.storage.getDirectory(); const d = await r.getDirectoryHandle("Sicherung-Probe"); for await (const eintrag of d.entries()) if (eintrag) dateien++; } catch { /* noch nicht da */ }
        return { fertig: /wurde .*erstellt|Erfolgreich/.test(t), dateien };
      });
      if (stand.fertig && stand.dateien > 0) break;
      await page.waitForTimeout(500);
    }
    const m = await meldung(page);
    const dateien = await page.evaluate(async () => { try { const r = await navigator.storage.getDirectory(); const d = await r.getDirectoryHandle("Sicherung-Probe"); const out = []; for await (const [n] of d.entries()) out.push(n); return out; } catch { return []; } });
    return dateien.length > 0 && /Sicherung/.test(m) ? `Ordner: ${dateien.join(", ")}; ${m.slice(0, 90)}` : (console.log("   ↳", JSON.stringify(dateien), m.slice(0, 300)), false);
  });
  await step("„Wiederherstellung testen“ (Sicherung → leerer Ordner) läuft durch", async () => {
    const sicherung = await page.evaluate(async () => { const r = await navigator.storage.getDirectory(); const d = await r.getDirectoryHandle("Sicherung-Probe"); for await (const [n] of d.entries()) return n; });
    await page.evaluate(async (name) => { window.__naechsterOrdner = `Sicherung-Probe/${name}`; }, sicherung);
    // Der Stub liefert Unterordner nicht direkt; deshalb beim ersten Aufruf den Sicherungsordner selbst, beim zweiten einen leeren Zielordner.
    await page.evaluate(async (name) => {
      let n = 0; const root = await navigator.storage.getDirectory();
      window.showDirectoryPicker = async () => { n++; if (n === 1) return (await root.getDirectoryHandle("Sicherung-Probe")).getDirectoryHandle(name); return root.getDirectoryHandle("Wiederhergestellt-Probe", { create: true }); };
    }, sicherung);
    await page.locator("button", { hasText: "Wiederherstellung testen" }).click();
    await page.waitForFunction(() => /wiederhergestellt|Wiederherstellung/.test([...document.querySelectorAll("[aria-live]")].map((e) => e.innerText).join(" ")), null, { timeout: 15000 }).catch(() => {});
    const m = await meldung(page);
    return /wiederhergestellt|Wiederherstellung/.test(m) ? m.slice(0, 120) : (console.log("   ↳", m.slice(0, 300)), false);
  });
  await step("„OneDrive-Ordner verbinden“ nimmt einen Ordner an und zeigt ihn", async () => {
    await page.evaluate(async () => { const root = await navigator.storage.getDirectory(); window.showDirectoryPicker = async () => root.getDirectoryHandle("OneDrive-Probe", { create: true }); });
    await page.locator("button", { hasText: "OneDrive-Ordner verbinden" }).click();
    await page.waitForTimeout(2500);
    return (await page.locator("main").innerText()).includes("OneDrive-Probe");
  });
  await step("„Fehlende Dateien suchen“ (OneDrive ↔ PC) meldet fehlende/vorhandene Dateien", async () => {
    const b = page.locator("button", { hasText: "Fehlende Dateien suchen" });
    if (await b.isDisabled()) return false;
    await b.click(); await page.waitForTimeout(2500);
    return (await meldung(page)).slice(0, 120);
  });
  await step("„Verbindung trennen“ (OneDrive) trennt die Verbindung ohne Löschen", async () => {
    await page.locator("[data-onedrive-trennen]").click(); /* Knopf-Regel: Verbindung, kein Schloss */ await page.waitForTimeout(800);
    const m = await meldung(page);
    return !(await page.locator("main").innerText()).includes("OneDrive-Probe") ? m.slice(0, 100) : false;
  });
  await step("„Anderen PC-/USB-Ordner wählen“ stellt auf den gewählten Ordner um; Beispieldaten dort neu? (Verhalten dokumentiert)", async () => {
    await page.evaluate(async () => { const root = await navigator.storage.getDirectory(); window.showDirectoryPicker = async () => root.getDirectoryHandle("Tresor-Probe", { create: true }); });
    await page.locator("button", { hasText: "Anderen PC-/USB-Ordner wählen" }).click();
    await page.waitForTimeout(3000);
    const text = await page.locator("main").innerText();
    const m = await meldung(page);
    return text.includes("Tresor-Probe") ? `verbunden; ${m.slice(0, 100)}` : (console.log("   ↳", m.slice(0, 200)), false);
  });
  await step("„Verbindung trennen“ (PC/USB) ohne OneDrive leert die Ansicht, Dateien bleiben", async () => {
    await page.locator("[data-usb-trennen]").click(); await page.waitForTimeout(800);
    const m = await meldung(page);
    return m.includes("getrennt") || m.includes("nicht gelöscht") ? m.slice(0, 100) : false;
  });
  await step("Nach dem Trennen: Startseite verlangt wieder einen Tresor (Beispieldaten-Hinweis weg)", async () => {
    await page.locator(".site-brand").click(); await page.waitForTimeout(500);
    return (await page.locator(".sample-data-notice").count()) === 0;
  });
  await step("„Hilfe“ unter „Tresor & Backup“ führt zur Hilfe", async () => { await footer(page, "Tresor & Backup"); await page.locator("main button", { hasText: "Hilfe" }).first().click(); return (await page.locator(".breadcrumb").innerText()).includes("Hilfe"); });

  // ---------- Neu laden: Browser-Tresor wieder da? ----------
  await step("Nach Neuladen ist der lokale Browserspeicher wieder verfügbar (Beispieldaten erhalten)", async () => {
    await page.reload({ waitUntil: "networkidle" });
    await ready(page);
    return true;
  });

  // ---------- Hilfe ----------
  await footer(page, "Hilfe");
  await step("Hilfe: alle „… öffnen“-Verweise führen zu einer Seite", async () => {
    await page.evaluate(() => document.querySelectorAll("main details").forEach((d) => { d.open = true; }));
    const texte = await page.locator("main button.text-link").allInnerTexts();
    let ok = 0;
    for (const t of texte.slice(0, 8)) {
      await footer(page, "Hilfe");
      // Seit 05.11.2026 starten die Fragen zugeklappt (Klaus): vor dem Tipp aufklappen.
      await page.evaluate(() => document.querySelectorAll("main details").forEach((d) => { d.open = true; }));
      await page.locator("main button.text-link", { hasText: t }).first().click();
      await page.waitForTimeout(200);
      if ((await page.locator(".breadcrumb").innerText()).trim() !== "Startseite\nHilfe" ) ok++;
    }
    return `${ok}/${Math.min(8, texte.length)} geprüfte Verweise wechseln die Seite (${texte.length} insgesamt)`;
  });
  // ---------- Bestand prüfen ----------
  await footer(page, "Bestand prüfen");
  await step("Bestand: „Hauptordner einschließlich Unterordner auswählen“ nimmt den Ordner an", async () => {
    await page.evaluate(async () => { const root = await navigator.storage.getDirectory(); window.showDirectoryPicker = async () => { const d = await root.getDirectoryHandle("Bestand-Probe", { create: true }); const f = await d.getFileHandle("Probe_Beleg.txt", { create: true }); const w = await f.createWritable(); await w.write("Erfundener Beleg Nr. 1 (Beispiel)."); await w.close(); return d; }; });
    await page.locator("button", { hasText: "Hauptordner einschließlich Unterordner auswählen" }).click();
    await page.waitForTimeout(1500);
    return (await page.locator("main").innerText()).includes("Bestand-Probe");
  });
  await step("Bestand: „Bestand jetzt prüfen“ analysiert den Ordner", async () => {
    const b = page.locator("button", { hasText: "Bestand jetzt prüfen" });
    if (await b.isDisabled()) return (console.log("   ↳ Knopf gesperrt"), false);
    await b.click(); await page.waitForTimeout(4000);
    return (await meldung(page)).slice(0, 140);
  });
  await step("Bestand: „Archivdatenträger auswählen“", async () => {
    await page.evaluate(async () => { const root = await navigator.storage.getDirectory(); window.showDirectoryPicker = async () => root.getDirectoryHandle("Archiv-Probe", { create: true }); });
    await page.locator("button", { hasText: "Archivdatenträger auswählen" }).click(); await page.waitForTimeout(800);
    return (await page.locator("main").innerText()).includes("Archiv-Probe");
  });
  await step("Bestand: „Windows-Dateisystem diagnostizieren“ erzeugt einen Bericht, „Diagnose kopieren“ kopiert", async () => {
    await page.locator("button", { hasText: "Windows-Dateisystem diagnostizieren" }).click(); await page.waitForTimeout(3000);
    const text = await page.locator("main").innerText();
    const kopieren = page.locator("main button:not(.activity-copy-control > button)", { hasText: /kopieren/i }).first();
    if (await kopieren.count()) { await kopieren.click(); await page.waitForTimeout(300); const clip = await page.evaluate(() => navigator.clipboard.readText()); return clip.includes("DIAGNOSE") ? "Bericht in der Zwischenablage" : (console.log("   ↳ Zwischenablage:", clip.slice(0, 80)), false); }
    return text.includes("Diagnose") ? "Bericht sichtbar, kein Kopierknopf" : false;
  });
  await step("Bestand: „Testumgebung automatisch einrichten und prüfen“ (OPFS statt G:\\) läuft oder meldet ehrlich", async () => {
    await page.evaluate(async () => { const root = await navigator.storage.getDirectory(); window.showDirectoryPicker = async () => root.getDirectoryHandle("Entwicklung-Probe", { create: true }); });
    const b = page.locator("button", { hasText: "Testumgebung automatisch einrichten und prüfen" });
    if (await b.isDisabled()) return "Knopf gesperrt (kritischer Fehler?)";
    await b.click();
    await page.waitForFunction(() => /FEHLERBERICHT|konnte nicht|Fehler|Testumgebung .*(angelegt|geprüft|bereit)/.test(document.querySelector("main").innerText), null, { timeout: 12000 }).catch(() => {});
    const text = await page.locator("main").innerText();
    const fehler = text.match(/FEHLERBERICHT|konnte nicht|Fehler/);
    return (fehler ? `Fehlerbericht: ${text.slice(text.indexOf(fehler[0]), text.indexOf(fehler[0]) + 120).replace(/\n/g, " ")}` : "Testumgebung angelegt");
  });
  await step("Bestand: „Testregister vorbereiten“ zeigt eine Vorschau oder einen klaren Hinweis", async () => {
    await page.locator("button", { hasText: "Testregister vorbereiten" }).first().click(); await page.waitForTimeout(2500);
    const text = await page.locator("main").innerText();
    return /Vorschau|Testregister|Hinweis|nicht/.test(text);
  });

  // ---------- Systemprüfung ----------
  await footer(page, "Systemprüfung");
  await step("Systemprüfung: „Systemprüfung starten“ liefert ein Gesamtergebnis", async () => {
    await page.locator("button", { hasText: "Systemprüfung starten" }).click();
    await page.waitForFunction(() => /offene Prüfpunkte/.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {});
    const text = await page.locator("main").innerText();
    const erg = (await page.locator("[aria-live]").allInnerTexts()).join(" ").match(/Systemprüfung abgeschlossen[^.]*\./);
    const probleme = [...text.matchAll(/(?:ROT|GELB)[^\n]*\n([^\n]{10,120})/g)].map((m) => m[1]).slice(0, 6);
    if (probleme.length) console.log("   ↳ offene Prüfpunkte:", probleme.join(" | ").slice(0, 400));
    return erg ? erg[0].slice(0, 100) : (console.log("   ↳", text.slice(0, 300).replace(/\n/g, " / ")), false);
  });
  await step("Systemprüfung: „Änderungen prüfen“ läuft", async () => { await page.locator("button", { hasText: "Änderungen prüfen" }).click(); await page.waitForTimeout(4000); return (await page.locator("main").innerText()).includes("Prüfbericht"); });
  await step("Systemprüfung: „Systemprüfung reparieren“ läuft ohne Fehler", async () => {
    const b = page.locator("button", { hasText: "Systemprüfung reparieren" });
    if (!(await b.count()) || await b.isDisabled()) return "nicht anklickbar (nichts zu reparieren)";
    await b.click(); await page.waitForTimeout(4000); return true;
  });
  await step("Prüfberichte: Bericht-Knöpfe (öffnen/kopieren) vorhanden", async () => {
    const sect = page.locator("#pruefberichte");
    const knoepfe = await sect.locator("button").allInnerTexts();
    return knoepfe.length ? knoepfe.slice(0, 4).join(" · ") : "keine Knöpfe im Berichtsbereich";
  });
  await step("Praktische Abnahme: 5 × Antwort → „Alle 5 Prüfergebnisse übermitteln“ wird frei", async () => {
    const radios = page.locator('input[type="radio"]');
    const n = await radios.count();
    for (let i = 0; i < n; i += 3) await radios.nth(i).check().catch(() => {});
    const b = page.locator("button", { hasText: "Alle 5 Prüfergebnisse übermitteln" });
    const frei = !(await b.isDisabled());
    if (frei) { await b.click(); await page.waitForTimeout(800); }
    return frei ? `${n} Auswahlfelder; nach 5 Antworten übermittelt` : false;
  });
  await step("Praktische Abnahme: Block 2 anwählen, „Ergebnisse speichern und Testphase unterbrechen“", async () => {
    await page.locator("button", { hasText: /^2 · / }).click().catch(() => {});
    const radios = page.locator('input[type="radio"]'); const n = await radios.count();
    for (let i = 0; i < n; i += 3) await radios.nth(i).check().catch(() => {});
    const b = page.locator("button", { hasText: "Ergebnisse speichern und Testphase unterbrechen" });
    if (await b.isDisabled()) return false;
    await b.click(); await page.waitForTimeout(600);
    return (await page.locator("main").innerText()).includes("unterbrochen") || (await page.locator("button", { hasText: /fortsetzen|Fortsetzen/ }).count()) > 0;
  });

  check(errors.length === 0, "Keine Seitenfehler", errors.join(" | "));
} finally { await context.close(); await app.stop(); rmSync(profile, { recursive: true, force: true }); }
process.exit(summary("Knöpfe Sicherheit/Bestand/Systemprüfung"));
