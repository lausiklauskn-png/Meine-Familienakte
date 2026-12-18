// „Oberfläche 119“ (Klaus' Gerätetest am Tablet und Handy 14.12.2026, HS2): b Handy-Startseite · c Handy-Kopf · d Einstellungen-Karten ·
// e Regel „Erste Bildschirmseite“ · f „An KI“ in der Bibliothekszeile. Je bei 360×740 und 1280×800, Beispielfamilie der Demo.
// Gegenprobe e: ein absichtlich zu hoher Kasten wird erkannt; der alte Stand (main 443f46e) ist bei 360 rot (letzte Knopfreihe unter dem Rand).
import { startApp, launchBrowser, ready, zuSeite, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { ersteSeitePruefen } from "./_erste-seite.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [name, w, h] of [["360", 360, 740], ["1280", 1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    const errors = collectErrors(page);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page); await page.locator("[data-start-bereiche]").waitFor(); await page.waitForTimeout(800);
    const handy = w <= 600;
    const mass = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { h: Math.round(r.height), b: Math.round(r.width), l: Math.round(r.left), r: Math.round(r.right), o: Math.round(r.top), u: Math.round(r.bottom) }; }, sel);

    await step(`${name} e: Startseite – alle Knöpfe und Bereiche stehen ohne Scrollen im Fenster (letzte Knopfreihe im Sichtbereich)`, async () => {
      const e = await ersteSeitePruefen(page);
      return soll(e.zahl >= 12 && !e.funde.length && e.letzte <= e.hoehe, e);
    });
    await step(`${name} e: Gegenprobe – ein absichtlich zu hoher Kasten schiebt die letzte Reihe hinaus und wird erkannt`, async () => {
      await page.evaluate(() => { const d = document.createElement("div"); d.id = "probe-zu-hoch"; d.style.height = "520px"; document.querySelector("[data-start-bereiche]").before(d); });
      const e = await ersteSeitePruefen(page);
      await page.evaluate(() => document.getElementById("probe-zu-hoch").remove());
      return soll(e.funde.length > 0, e);
    });
    await step(`${name} b/e: kein Kopftext im blauen Feld, höchstens zwei „Als Nächstes“`, async () => {
      const n = await page.locator("[data-jetzt-dran] > button").count();
      // nur Sichtbares zählt (die Überschrift bleibt für Vorleser im Dokument, 1 px groß)
      const text = await page.evaluate(() => [...document.querySelectorAll("[data-hero] :is(h1, h2, .eyebrow, p)")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }).map((e) => e.textContent).join(" | "));
      return soll(!/Privater Aktenschrank|Alles Wichtige an einem Ort/i.test(text) && n >= 1 && n <= 2, { n, text: text.slice(0, 80) });
    });
    await step(`${name} b: „Vorgänge“ und „E-Mail schreiben“ im Knopfmaß – nicht höher als die Kästen darunter`, async () => {
      const v = await mass("[data-hero-cockpit]"), m = await mass('[data-schnell="mail"]'), k = await mass('[data-ak="kal"]');
      const soll_h = handy ? 32 : 36;
      return soll(v && k && v.h <= soll_h && v.h <= k.h && (!m || m.h <= soll_h), { v, m, k });
    });
    if (handy) {
      await step(`${name} b: Lebensbereiche brechen um (nichts rollt waagerecht), jeder Chip ganz im Fenster`, async () => {
        const r = await page.evaluate(() => { const g = document.querySelector(".chip-raster"); const c = [...g.querySelectorAll(".bereich-chip")].map((x) => x.getBoundingClientRect()); return { rollt: g.scrollWidth > g.clientWidth + 1, draussen: c.filter((x) => x.right > innerWidth + 0.5 || x.left < 0).length, reihen: new Set(c.map((x) => Math.round(x.top))).size, zahl: c.length }; });
        return soll(!r.rollt && !r.draussen && r.reihen >= 2 && r.zahl >= 4, r);
      });
      await step(`${name} b: Suchzeile und Mikrofon sind nicht höher als die Kopfleiste (Knopfmaß 32 px)`, async () => {
        const feld = await mass(".search-command-bar .such-eingabe"), mic = await mass(".search-command-bar .dictation-button"), kopf = await mass(".masthead");
        return soll(feld && mic && kopf && feld.h <= 32 && mic.h <= 32 && feld.h < kopf.h, { feld, mic, kopf });
      });
      await step(`${name} c: aufgeklappte Kopfleiste – ganz im Fenster, kein Text abgeschnitten, Kacheln gleich breit`, async () => {
        await page.locator("[data-kopf-auf]").first().click(); await page.locator("[data-kl-menue]").waitFor();
        const r = await page.evaluate(() => { const m = document.querySelector("[data-kl-menue]").getBoundingClientRect(); const ab = [];
          for (const e of document.querySelectorAll("[data-kl-menue] :is(small, .kopf-wort, button, a)")) { const b = e.getBoundingClientRect(); if (!b.width) continue; if (b.left < -0.5 || b.right > innerWidth + 0.5) ab.push((e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 24)); }
          const br = [...document.querySelectorAll("[data-kl-menue] .kl-menue-liste .kl-k")].map((k) => Math.round((k.querySelector(".icon-button, a.icon-button, button") || k).getBoundingClientRect().width));
          return { l: Math.round(m.left), r: Math.round(m.right), ab, min: Math.min(...br), max: Math.max(...br), kopf: document.querySelector(".kl-menue-kopf small")?.textContent };
        });
        await page.locator("[data-kopf-zu]").click();
        return soll(r.l >= 0 && r.r <= w && !r.ab.length && r.max - r.min <= 2 && /Lange drücken/.test(r.kopf || ""), r);
      });
      await step(`${name} c: die Symbolleiste steht mittig zwischen Name und Menüknopf`, async () => {
        // die Leiste füllt den Platz zwischen Name (bzw. DEMO-Knopf) und Menüknopf; ihre Knöpfe stehen darin mittig
        const r = await page.evaluate(() => { const k = document.querySelector(".kopfleiste"), kb = k.getBoundingClientRect(); const vor = k.previousElementSibling.getBoundingClientRect(), menue = document.querySelector(".mobile-menu-button").getBoundingClientRect();
          const t = [...k.children].filter((e) => !e.matches(".kl-menue")).flatMap((e) => e.matches(".kl-reihe") ? [...e.children] : [e]).map((e) => e.getBoundingClientRect()).filter((x) => x.width > 0);
          return { links: Math.round(Math.min(...t.map((x) => x.left)) - kb.left), rechts: Math.round(kb.right - Math.max(...t.map((x) => x.right))), fuelltLinks: Math.round(kb.left - vor.right), fuelltRechts: Math.round(menue.left - kb.right) }; });
        return soll(Math.abs(r.links - r.rechts) <= 2 && r.fuelltLinks <= 12 && r.fuelltRechts <= 12, r);
      });
    }
    await step(`${name} d: Einstellungen – Überschrift ist eine schlichte Zeile: Symbol links neben dem Titel, ⓘ dahinter (kein Kasten)`, async () => {
      await zuSeite(page, "einstellungen"); await ready(page); await page.locator("[data-texterkennung-karte]").waitFor();
      const r = await page.evaluate(() => [".spracherkennung-karte", ".texterkennung-karte", ".private-meaning", ".drucker-karte"].map((s) => { const k = document.querySelector(s); if (!k) return { s, fehlt: true }; const h = k.querySelector(".ui-heading-help > h2"), svg = h?.querySelector("svg"), i = k.querySelector(".ui-heading-help .start-info-trigger"); if (!h || !svg || !i) return { s, teile: [!!h, !!svg, !!i] }; const cs = getComputedStyle(h), hb = h.getBoundingClientRect(), sb = svg.getBoundingClientRect(), ib = i.getBoundingClientRect(); const t = document.createRange(); t.selectNodeContents(h); const text = [...h.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); const tr = document.createRange(); tr.selectNode(text); const tb = tr.getBoundingClientRect();
        return { s, kasten: cs.borderTopWidth !== "0px" || cs.backgroundColor !== "rgba(0, 0, 0, 0)", links: sb.right <= tb.left + 1, zeile: Math.abs((sb.top + sb.bottom) / 2 - (tb.top + tb.bottom) / 2) <= 4, info: ib.left >= hb.right - 1 && Math.abs((ib.top + ib.bottom) / 2 - (hb.top + hb.bottom) / 2) <= 6, hoch: Math.round(hb.height) }; }));
      return soll(r.every((x) => !x.fehlt && !x.teile && !x.kasten && x.links && x.zeile && x.info && x.hoch <= 30), r);
    });
    await step(`${name} d: Texterkennung – kompakter Umschalter „Genau | Schnell“ in der Titelzeile, Wahl greift`, async () => {
      const u = await mass("[data-texterkennung-wahl]"), t = await mass(".texterkennung-karte .ui-heading-help"), karte = await mass("[data-texterkennung-karte]");
      const text = await page.locator("[data-texterkennung-wahl]").innerText();
      await page.check('[data-texterkennung="genau"]'); const genau = await page.evaluate(() => localStorage.getItem("familienakte-texterkennung-v1"));
      const aktiv = await page.locator("[data-texterkennung-wahl] label.aktiv").innerText();
      await page.check('[data-texterkennung="schnell"]');
      return soll(u && t && u.h <= (handy ? 34 : 38) && Math.abs((u.o + u.u) / 2 - (t.o + t.u) / 2) <= 6 && u.r <= w && karte.h <= 80 && /^Genau\s*Schnell$/.test(text.trim()) && genau === "genau" && aktiv.trim() === "Genau", { u, t, karte, text, genau, aktiv });
    });
    await step(`${name} f: Bibliothekszeile – „An KI“ hat die Farbe der Nachbarknöpfe und einen Namen`, async () => {
      await zuSeite(page, "documents"); await ready(page);
      // 2.28.124: am Handy steht „An KI“ im „⋯“ der Zeile – dann gilt dieselbe Prüfung für „⋯“ (Farbe wie das Auge daneben) und den Eintrag „An KI“
      await page.locator("[data-bibliothek-zeile]").first().waitFor();
      if (!(await page.locator("[data-bibliothek-ki]").first().isVisible().catch(() => false))) {
        const mehr = page.locator("[data-bibliothek-zeile] .nur-schmal [data-aktion-mehr]").first();
        const r = await mehr.evaluate((k) => { const n = k.closest(".library-zeile-knoepfe").querySelector("[data-bibliothek-auge], .library-zeile-auf"); const a = getComputedStyle(k), b = getComputedStyle(n); return { mehr: [a.backgroundColor, a.color, a.borderTopColor, Math.round(k.getBoundingClientRect().width)], nachbar: [b.backgroundColor, b.color, b.borderTopColor, Math.round(n.getBoundingClientRect().width)] }; });
        await mehr.click(); const eintrag = page.locator("[data-bibliothek-mehr-ki]").first(); await eintrag.waitFor();
        const text = await eintrag.innerText(), gesperrt = await eintrag.isDisabled();
        return soll(r.mehr.join() === r.nachbar.join() && /An KI/.test(text) && !gesperrt, { ...r, text, gesperrt });
      }
      const ki = page.locator("[data-bibliothek-ki]").first(); await ki.waitFor();
      const r = await ki.evaluate((k) => { const n = [...k.parentElement.querySelectorAll(".icon-button")].find((x) => x !== k); const a = getComputedStyle(k), b = getComputedStyle(n); return { ki: [a.backgroundColor, a.color, a.borderTopColor, Math.round(k.getBoundingClientRect().width)], nachbar: [b.backgroundColor, b.color, b.borderTopColor, Math.round(n.getBoundingClientRect().width)], name: k.getAttribute("aria-label"), titel: k.title, gesperrt: k.disabled }; });
      return soll(r.ki.join() === r.nachbar.join() && /^An KI/.test(r.name || "") && /^An KI/.test(r.titel || "") && !r.gesperrt, r);
    });
    await step(`${name} f: der Tipp auf „An KI“ tut etwas – das Pseudo-Fenster öffnet sich`, async () => {
      const direkt = page.locator("[data-bibliothek-ki]").first();
      if (await direkt.isVisible().catch(() => false)) await direkt.click();
      else { const e = page.locator("[data-bibliothek-mehr-ki]").first(); if (!(await e.isVisible().catch(() => false))) await page.locator("[data-bibliothek-zeile] .nur-schmal [data-aktion-mehr]").first().click(); await page.locator("[data-bibliothek-mehr-ki]").first().click(); }
      await page.locator("[data-pseudo-stueck]").first().waitFor({ timeout: 30000 });
      return true;
    });
    await step(`${name}: keine Seitenfehler`, async () => { const e = errors.filter((x) => !/favicon|ERR_|net::|cdnjs/i.test(x)); return soll(!e.length, e.slice(0, 3).join(" | ")); });
    await context.close();
  }
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Oberfläche 119"));
