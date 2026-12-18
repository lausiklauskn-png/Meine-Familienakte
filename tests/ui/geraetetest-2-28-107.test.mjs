// Gerätetest 2.28.107 (Klaus 08.12.2026, Nachtrag Punkte 1–6, für 2.28.108) in der Demo (Beispielfamilie, erfunden):
// 1 „KI“ an einer Bibliothekszeile springt zum Kasten „Zur KI“ · 2+3 „Was soll die KI tun?“ mit Mikrofon, mehrzeilig, größer ziehbar ·
// 4 Gehaltsabrechnung und Teilzeitantrag unter „Rente, Arbeit & Sozialversicherung“, nicht unter „Versicherungen“ · 5 Vorgang „Versicherungsfall“
// mit Versicherung/Fahrzeug/Gegenseite, Suche findet den Fall über die Versicherung · 6 Bibliothek „Nach Jahr“ und Filter „Jahr“.
import { startApp, launchBrowser, DESKTOP, HANDY, step, soll, summary, collectErrors, footer } from "./_harness.mjs";
import { zeilenBereich, zeilenHandlung } from "./_bibliothek.mjs";
import { demoUmschalten } from "./_demo.mjs";

const app = await startApp();
const browser = await launchBrowser();
const bibliothek = async (page) => { await footer(page, "Dokumentenbibliothek"); await page.locator("[data-bibliothek-suche]").waitFor(); };
const alleAnsehen = async (page) => { await page.locator("[data-bibliothek-alle]").click(); await page.locator("[data-bibliothek-liste] [data-bibliothek-anzahl]").waitFor(); await page.waitForTimeout(300); };
try {
  for (const [name, geraet] of [["Desktop", { ...DESKTOP, viewport: { width: 1000, height: 900 } }], ["Handy", HANDY]]) {
    const context = await browser.newContext({ ...geraet, serviceWorkers: "block" });
    const page = await context.newPage(); const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" });
    await demoUmschalten(page, true);
    await bibliothek(page);

    if (name === "Desktop") {
      await step("4: Kachel „Versicherungen“ ohne Gehaltsabrechnung und Teilzeitantrag; beide unter „Rente, Arbeit & Sozialversicherung“", async () => {
        await alleAnsehen(page);
        // 2.28.124: bei 1000 px keine Bereichs-Spalte – der Bereich steht im Tooltip des Titels („Titel · Bereich“); Text + Bereich je Zeile
        const zl = page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]"); const alle = [];
        for (let i = 0; i < await zl.count(); i++) alle.push(`${await zl.nth(i).innerText()}\n${await zeilenBereich(zl.nth(i))}`);
        const zeile = async (t) => alle.find((z) => z.includes(t)) || `fehlt: ${t} in ${alle.length} Zeilen: ${alle.map((z) => z.split("\n")[0]).join(" | ")}`;
        const gehalt = await zeile("Gehaltsabrechnung"), teilzeit = await zeile("Teilzeit"), hausrat = await zeile("Hausrat");
        return soll(/Rente, Arbeit/.test(gehalt) && !/Versicherungen/.test(gehalt) && /Rente, Arbeit/.test(teilzeit) && /Versicherungen/.test(hausrat), { gehalt, teilzeit, hausrat });
      });
      await step("6: Sortierung „Nach Jahr“ zeigt Jahresblöcke, neuestes offen, Tipp klappt auf; Filter „Jahr“ grenzt ein", async () => {
        await page.locator("[data-bibliothek-sortierung]").selectOption("year"); await page.waitForTimeout(300);
        const bloecke = await page.locator("[data-bibliothek-jahrblock]").evaluateAll((els) => els.map((e) => ({ j: e.getAttribute("data-bibliothek-jahrblock"), n: e.querySelectorAll("[data-bibliothek-zeile]").length })));
        const jahre = bloecke.map((b) => b.j);
        const sortiert = jahre.filter((j) => j !== "ohne Jahr").every((j, i, a) => !i || a[i - 1] > j);
        const zweites = jahre[1];
        if (zweites) await page.locator(`[data-bibliothek-jahr-klapp="${zweites}"]`).click();
        const auf = zweites ? await page.locator(`[data-bibliothek-jahrblock="${zweites}"] [data-bibliothek-zeile]`).count() : 1;
        await page.locator("[data-bibliothek-filter-knopf]").click();
        await page.locator("[data-bibliothek-jahr]").selectOption(jahre[0]); await page.waitForTimeout(300);
        const nurEins = await page.locator("[data-bibliothek-jahrblock]").evaluateAll((els) => els.map((e) => e.getAttribute("data-bibliothek-jahrblock")));
        const anzahl = await page.locator("[data-bibliothek-anzahl]").innerText();
        return soll(jahre.length >= 2 && sortiert && bloecke[0].n > 0 && bloecke.slice(1).every((b) => b.n === 0) && auf > 0 && nurEins.length === 1 && nurEins[0] === jahre[0] && /Jahr/.test(await page.locator("[data-filter-aktiv]").innerText()), { bloecke, auf, nurEins, anzahl });
      });
      await step("Gegenprobe 6: „Neueste zuerst“ zeigt keine Jahresblöcke", async () => {
        await page.locator("[data-bibliothek-sortierung]").selectOption("newest"); await page.waitForTimeout(200);
        return soll((await page.locator("[data-bibliothek-jahrblock]").count()) === 0, "Blöcke ohne Jahressortierung");
      });
    }

    await step(`${name} · 6: „Nach Jahr“ – Zeilen (mit „Für die Steuer“ und „KI“) bleiben im Rahmen, Seite schiebt nicht seitlich`, async () => {
      await alleAnsehen(page);
      await page.locator("[data-bibliothek-sortierung]").selectOption("year"); await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const fehler = [];
        for (const z of document.querySelectorAll("[data-bibliothek-jahrblock] .library-zeile, [data-bibliothek-jahrblock] [data-bibliothek-zeile]")) {
          const g = z.getBoundingClientRect(); if (!g.width) continue;
          for (const k of z.querySelectorAll("*")) { const q = k.getBoundingClientRect(); if (q.width && (q.right > g.right + 1.5 || q.left < g.left - 1.5) && getComputedStyle(k).position !== "absolute") { fehler.push((k.textContent || k.tagName).trim().slice(0, 30)); break; } }
        }
        return { zeilen: document.querySelectorAll("[data-bibliothek-jahrblock] [data-bibliothek-zeile]").length, fehler: fehler.slice(0, 5), quer: document.documentElement.scrollWidth - innerWidth };
      });
      await page.locator("[data-bibliothek-sortierung]").selectOption("newest");
      return soll(r.zeilen > 0 && !r.fehler.length && r.quer <= 1, r);
    });
    await step(`${name} · 1: „KI“ an einer Bibliothekszeile springt zum Kasten „Zur KI“`, async () => {
      await bibliothek(page);
      // 2.28.124: bei 1000 px und am Handy ist „KI“ im „⋯“ der Zeile – derselbe Weg (onKi)
      const zeile = page.locator("[data-bibliothek-neueste] [data-bibliothek-zeile]").filter({ has: page.locator("[data-bibliothek-ki], [data-bibliothek-schmal]") }).first();
      await zeile.scrollIntoViewIfNeeded(); await zeilenHandlung(zeile, "ki");
      const kasten = page.locator("[data-pseudo-ki]");
      await page.locator("[data-pseudo-stueck]").first().waitFor({ timeout: 30000 });
      await page.waitForTimeout(1800);
      const lage = await kasten.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight }; });
      return soll(lage.top >= 0 && lage.bottom <= lage.h, lage); // ganz im Bild, nicht nur angeschnitten
    });
    await step(`${name} · 2+3: „Was soll die KI tun?“ mehrzeilig, ziehbar, mit Mikrofon im Feld`, async () => {
      const feld = page.locator("[data-pseudo-frei]");
      const info = await feld.evaluate((el) => { const cs = getComputedStyle(el); const huelle = el.closest(".voice-field"); const r = el.getBoundingClientRect(); const k = huelle?.getBoundingClientRect();
        return { tag: el.tagName, resize: cs.resize, hoehe: Math.round(r.height), mikro: huelle ? huelle.querySelectorAll("button").length : 0, quer: k ? Math.round(k.right - huelle.parentElement.getBoundingClientRect().right) : 99 }; });
      await feld.fill("Bitte kurz zusammenfassen.\nUnd die Frist nennen.");
      const wert = await feld.inputValue();
      return soll(info.tag === "TEXTAREA" && info.resize === "vertical" && info.hoehe >= 44 && info.mikro >= 1 && info.quer <= 1 && wert.includes("\n"), info);
    });
    if (!errors.length) await step(`${name}: keine Fehler auf der Seite`, async () => true);
    else await step(`${name}: keine Fehler auf der Seite`, async () => soll(false, errors.slice(0, 3)));
    await context.close();
  }

  // 5: Versicherungsfall – in der Demo anlegen, mit Versicherung und Fahrzeug verknüpfen, Suche findet ihn über die Versicherung.
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  const page = await context.newPage();
  await page.goto(app.base, { waitUntil: "networkidle" });
  await demoUmschalten(page, true);
  await step("5: Vorgang mit Art „Versicherungsfall“ zeigt Versicherung, Fahrzeug, Gegenseite und speichert die Verknüpfungen", async () => {
    await footer(page, "Personen");
    if ((await page.locator('[data-klapp="familie-stamm"]').getAttribute("data-klapp-offen")) !== "ja") await page.locator('[data-klapp-knopf="familie-stamm"]').click();
    await page.locator("#familie-stamm [data-stamm-neu]").click();
    await page.locator('[data-stamm-art="case"]').click();
    const vorher = await page.locator("[data-fall-verknuepfen]").count();
    await page.locator('[data-stamm-feld="name"]').fill("Parkrempler Supermarkt");
    { const art = page.locator('[data-stamm-feld="art"]'); if ((await art.evaluate((e) => e.tagName)) === "SELECT") await art.selectOption("Versicherungsfall"); else await art.fill("Versicherungsfall"); }
    const rollen = await page.locator("[data-fall-rolle]").count();
    const vers = await page.locator('[data-fall-rolle="versicherung"] option').allInnerTexts();
    const fahrzeug = await page.locator('[data-fall-rolle="fahrzeug"] option').allInnerTexts();
    const v = vers.find((t) => /Versicherung/i.test(t)); const f = fahrzeug.find((t) => /Kombi|Auto/i.test(t)) || fahrzeug[1];
    if (v) await page.locator('[data-fall-rolle="versicherung"]').selectOption({ label: v });
    if (f) await page.locator('[data-fall-rolle="fahrzeug"]').selectOption({ label: f });
    await page.locator("[data-stamm-speichern]").click();
    try { await page.locator("[data-stamm-gespeichert]").waitFor({ timeout: 15000 }); }
    catch { return soll(false, { fehler: await page.locator("[data-stamm-fehler]").allInnerTexts(), formular: await page.locator("[data-stamm-formular]").count(), rollen, vers, fahrzeug }); }
    globalThis.__vers = v;
    return soll(vorher === 0 && rollen === 3 && v && f, { vorher, rollen, vers, fahrzeug });
  });
  await step("5: Suche nach der Versicherung findet den Versicherungsfall", async () => {
    const wort = String(globalThis.__vers || "").split(/\s+/).find((w) => /versicherung/i.test(w)) || "Versicherung";
    await page.locator(".search-command-bar input").fill(wort); await page.waitForTimeout(1200);
    const text = await page.locator("main").innerText();
    await page.locator(".search-command-bar input").fill("");
    return soll(text.includes("Parkrempler Supermarkt"), { wort, auszug: text.slice(0, 300) });
  });
  // 9 · 7 · 8: Vorgangsseite (Beispielfall „Waschmaschine – Garantiefall“ der Demo).
  await footer(page, "Cockpit");
  const fallKnopf = page.locator("#cockpit-cases [data-cockpit-eintrag]").filter({ hasText: "Waschmaschine" }).first();
  await step("9: Tipp auf einen offenen Vorgang öffnet seine Seite (kein Fenster „Vorgang ändern“); Stift am Titel, Art als Auswahl", async () => {
    await fallKnopf.click(); await page.locator("#cockpit-dossier").waitFor({ timeout: 8000 });
    const fenster = await page.locator("[data-stamm-fenster]").count();
    const titel = await page.locator("#cockpit-dossier h2").first().innerText();
    await page.locator("[data-dossier-stamm-aendern]").click();
    const art = await page.locator('[data-stamm-fenster] [data-stamm-feld="art"]').evaluate((e) => e.tagName);
    await page.locator("[data-stamm-fenster] button.button", { hasText: "Abbrechen" }).click();
    return soll(fenster === 0 && /Waschmaschine/.test(titel) && art === "SELECT", { fenster, titel, art });
  });
  const d = page.locator("#cockpit-dossier");
  await step("7: „Dazu gehört“ als Zeilen in einer Spalte, keine Gruppenüberschriften; Tipp auf eine Unterlage öffnet die Vorschau, kein Kasten daneben", async () => {
    const h3 = await d.locator("#dossier-relations h3").first().innerText();
    const lage = await d.locator("[data-dossier-zeilen] [data-dossier-ref]").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    const h4 = await d.locator("#dossier-relations h4").count();
    const doc = d.locator("[data-dossier-zeilen] [data-dossier-ref]").filter({ hasText: /Rechnung|Garantieanfrage|Reparaturauftrag/ }).first();
    await doc.click(); await page.locator(".file-viewer-body").first().waitFor({ timeout: 15000 });
    const kasten = await d.locator("[data-dossier-auf]").count();
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    if (await page.locator(".file-viewer-body").count()) await page.getByRole("button", { name: /Schließen|Zurück/ }).first().click().catch(() => {});
    return soll(h3 === "Dazu gehört" && lage.length >= 3 && new Set(lage).size === 1 && h4 === 0 && kasten === 0, { h3, lage, h4, kasten });
  });
  await step("8: „Zuordnung prüfen“ öffnet das Fenster: je Zeile stimmt · lösen · anderer Vorgang; Fertig schließt an derselben Stelle", async () => {
    const z = page.locator("[data-dossier-zuordnung]"); await z.scrollIntoViewIfNeeded(); const y0 = await page.evaluate(() => scrollY);
    await z.click(); const f = page.locator("[data-zuordnung-fenster]"); await f.waitFor({ timeout: 5000 });
    const zeilen = await f.locator("[data-zuordnung-zeile]").count(), loesen = await f.locator("[data-zuordnung-loesen]").count(), umh = await f.locator("[data-zuordnung-umhaengen]").count();
    const stimmt = f.locator("[data-zuordnung-stimmt]").first(); await stimmt.click();
    const gedrueckt = await stimmt.getAttribute("aria-pressed");
    await f.locator("[data-zuordnung-fertig]").click(); await f.waitFor({ state: "detached" });
    const y1 = await page.evaluate(() => scrollY);
    return soll(zeilen >= 3 && loesen >= 1 && umh >= 1 && gedrueckt === "true" && Math.abs(y1 - y0) < 4, { zeilen, loesen, umh, gedrueckt, y0, y1 });
  });
  await step("8: Notiz heißt schlicht „Notiz“, Knopf „Notiz speichern“", async () => {
    const t = await d.locator("[data-dossier-notiz-speichern]").innerText();
    const ph = await d.locator("[data-dossier-notiz]").getAttribute("placeholder");
    return soll(t.trim() === "Notiz speichern" && ph === "Notiz …", { t, ph });
  });
  await context.close();
} catch (error) { console.log("Abbruch:", error?.message || error); process.exitCode = 1; }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Gerätetest 2.28.107 – Punkte 1–9") || process.exitCode || 0);
