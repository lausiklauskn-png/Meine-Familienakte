// 2.28.121 Block A (Klaus 15.12.2026, Tablet 2.28.120): Speicher der App voll (Organizer im Rahmen) → Akte ließ sich nicht öffnen,
// „Unterlagen 0“, Chip „Tresor?“, Übergabe „0 von 10 … Ist der Tresor offen?“, Kalender holen auf Englisch, „Nichts offen.“ weiß auf weiß.
// Voller Speicher wird gestellt: Dateizugriffe des Browsers werfen dieselben Fehler wie Chromium bei vollem Speicher (Schalter im
// localStorage, gilt auch im Rahmen). Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { schriftPruefen } from "./_feste-hoehen.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const speicherStellen = () => {
  const modus = () => { try { return localStorage.getItem("probe-speicher-voll"); } catch { return null; } };
  const nichtGefunden = () => Promise.reject(new DOMException("A requested file or directory could not be found at the time an operation was processed.", "NotFoundError"));
  for (const m of ["getDirectoryHandle", "getFileHandle"]) {
    const o = FileSystemDirectoryHandle.prototype[m];
    FileSystemDirectoryHandle.prototype[m] = function (...a) { return modus() === "lesen" ? nichtGefunden() : o.apply(this, a); };
  }
  const cw = FileSystemFileHandle.prototype.createWritable;
  FileSystemFileHandle.prototype.createWritable = function (...a) { return modus() ? Promise.reject(new DOMException("The quota has been exceeded.", "QuotaExceededError")) : cw.apply(this, a); };
};

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(speicherStellen);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  // Erfundene Akte mit drei Unterlagen im Speicher der App.
  await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault();
    for (const n of ["Mietvertrag Probe", "Police Probe", "Zeugnis Probe"]) await f.saveLocalDocument(h, new File([`Erfundener Text ${n}.`], `${n}.txt`, { type: "text/plain" }), { category: "Wohnen", documentDate: null, notes: null });
  });
  const unterlagen = () => page.locator("[data-ak-unt-zahl]").innerText();
  await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version"); await page.waitForTimeout(2500);
  const N = await unterlagen();
  const pille = async () => (await page.locator('[data-einrichten-pille="tresor"]').count()) ? page.locator('[data-einrichten-pille="tresor"]').innerText() : "(keine)";
  const neuLaden = async (modus) => {
    await page.evaluate((m) => { if (m) localStorage.setItem("probe-speicher-voll", m); else localStorage.removeItem("probe-speicher-voll"); }, modus);
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version", { timeout: 120000 }); await page.waitForTimeout(3000);
  };

  await step("A1 Schreibprobe nur vor dem ersten Schreiben: Speicher voll beim Schreiben (Quota) → die Akte öffnet trotzdem, alle Unterlagen da", async () => {
    await neuLaden("schreiben");
    let z = ""; for (let i = 0; i < 30 && z !== N; i++) { z = await unterlagen(); await page.waitForTimeout(300); }
    soll(/^\d+$/.test(N) && Number(N) >= 3 && z === N, { N, z, pille: await pille() });
    return `Unterlagen ${z} von ${N}`;
  });

  await step("A4 Speicher voll beim Lesen: „Unterlagen –“ (nicht 0), Pille „Akte lesen?“, Meldung ein kurzer deutscher Satz, Knöpfe „Organizer leeren“ und „Neu versuchen“, Technik nur hinter ⓘ, nichts abgeschnitten (360 und 1280)", async () => {
    await neuLaden("lesen");
    let z = "", p = ""; for (let i = 0; i < 20 && !(z === "–" && /^Akte lesen\?$/.test(p.trim())); i++) { z = await unterlagen(); p = await pille(); await page.waitForTimeout(300); }
    const zeile = page.locator(".global-activity-row", { has: page.locator('[data-meldung-knopf="familienakte:akte-neu-versuchen"]') }).first();
    const meldung = (await zeile.locator(".global-activity-text").innerText()).trim();
    const knoepfe = (await zeile.locator("[data-meldung-knopf]").allInnerTexts()).map((t) => t.trim());
    // Gegenprobe zum alten Stand (Foto voll-360): sichtbar stand „… Grund: NotFoundError: … A requested file …“ und brach nach „Es w“ ab.
    soll(z === "–" && /^Akte lesen\?$/.test(p.trim()) && meldung === "Akte öffnen fehlgeschlagen: Speicher der App ist voll." && !/NotFound|requested|Grund:|Error/.test(meldung)
      && knoepfe.join(" | ") === "Organizer leeren | Neu versuchen", { z, p, meldung, knoepfe });
    const masse = [];
    for (const [w, h] of [[1280, 800], [360, 740]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
      const m = await zeile.evaluate((row) => {
        const r = row.getBoundingClientRect(), weg = [];
        // Abgeschnitten = gekappt (overflow hidden/clip) oder außerhalb der Zeile; ⓘ und Knöpfe zählen mit.
        for (const el of row.querySelectorAll(".global-activity-text, .global-activity-text .start-info-trigger, [data-meldung-knopf]")) {
          const b = el.getBoundingClientRect(), c = getComputedStyle(el), kappt = /hidden|clip/.test(c.overflowX + c.overflowY);
          if ((kappt && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) || b.right > r.right + 1 || b.left < r.left - 1 || b.bottom > r.bottom + 1 || b.top < r.top - 1) weg.push(`${el.textContent.slice(0, 30)} sw${el.scrollWidth}/${el.clientWidth} sh${el.scrollHeight}/${el.clientHeight} b${Math.round(b.bottom)}/${Math.round(r.bottom)}`);
        }
        return { weg, rechts: r.right, breite: innerWidth };
      });
      masse.push(m); soll(!m.weg.length && m.rechts <= m.breite, { w, ...m });
      await page.screenshot({ path: `docs/vorschau/akte-robust-121/voll-${w}.png` });
    }
    await zeile.locator("button.start-info-trigger[aria-label='Technischer Grund']").click();
    const info = (await page.locator(".start-info-panel").filter({ hasText: "Technischer Grund" }).first().innerText()).replace(/\s+/g, " ").trim();
    soll(/Technischer Grund: NotFoundError: .*A requested file or directory could not be found/.test(info), { info });
    await page.screenshot({ path: "docs/vorschau/akte-robust-121/voll-360-info.png" });
    await page.keyboard.press("Escape");
    // „Neu versuchen“ bei weiter vollem Speicher: wieder dieselbe kurze Meldung (der Tipp ist nicht wirkungslos).
    await zeile.locator('[data-meldung-knopf="familienakte:akte-neu-versuchen"]').click();
    let wieder = ""; for (let i = 0; i < 20 && !wieder; i++) { await page.waitForTimeout(300); wieder = (await page.locator(".global-activity-text", { hasText: "Akte öffnen fehlgeschlagen" }).allInnerTexts()).join(" | "); }
    soll(/Speicher der App ist voll\./.test(wieder), { wieder });
    await page.setViewportSize({ width: 1280, height: 800 });
    return `${z} · ${p} · „${meldung}“ · ${knoepfe.join(" / ")} · ⓘ ${info.slice(0, 60)}`;
  });

  const zumOrganizer = async () => {
    await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
    await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
    return page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  };
  const uebergeben = (fr) => fr.evaluate(async () => {
    const a = new File(["Erfundene Police der Beispielversicherung, Vertrag 77."], "Police Robust.txt", { type: "text/plain" });
    const b = new File(["Erfundener Zettel."], "Zettel Robust.txt", { type: "text/plain" });
    const e = (pfad, f, mehr) => ({ pfad, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: {}, gruende: {}, ...mehr });
    const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-15T08:00:00.000Z", dateien: [
      e("Police Robust.txt", a, { kategorie: "Versicherungen", schriftstueck: "Police", sicherheit: { kategorie: "von dir" } }),
      e("Zettel Robust.txt", b, { kategorie: "Versicherungen", sicherheit: { kategorie: "sicher" } })] });
    return window.DO_RAHMEN.uebergeben({ ordner: "Robust", index, dateien: [{ pfad: "Police Robust.txt", datei: a }, { pfad: "Zettel Robust.txt", datei: b }], fehlen: [] });
  });

  let fr;
  await step("A3 Übergabe bei unlesbarer Akte startet nicht: „Akte nicht lesbar – neu versuchen“, derselbe Grund je Datei an den Organizer, nichts kopiert", async () => {
    fr = await zumOrganizer();
    const a = await uebergeben(fr);
    const je = (a.je || []).map((x) => `${x.name}:${x.stand}:${x.text}`);
    soll(!a.ok && /^Akte nicht lesbar – neu versuchen/.test(a.text) && a.je.length === 2 && a.je.every((x) => x.stand === "fehler" && /^Akte nicht lesbar/.test(x.text)) && !/Tresor offen/.test(a.text), a);
    return `${a.text} | ${je.join(" | ")}`;
  });

  await step("A1 Organizer meldet „Speicher frei“ → die Akte öffnet still neu (kein Neustart); Übergabe klappt, Unbestätigtes mit genauem Grund", async () => {
    await page.evaluate(() => localStorage.removeItem("probe-speicher-voll"));
    await fr.evaluate(() => window.DO_RAHMEN.speicherFrei());
    await page.waitForTimeout(1500);
    const a = await uebergeben(fr);
    const st = Object.fromEntries((a.je || []).map((x) => [x.name, x]));
    soll(a.ok && st["Police Robust.txt"]?.stand === "angenommen" && st["Zettel Robust.txt"]?.stand === "unbestaetigt" && /^Bereich noch nicht von dir bestätigt – bleibt im Organizer\.$/.test(st["Zettel Robust.txt"]?.text), a);
    await page.locator("[data-organizer-zurueck], [data-organizer-schliessen]").first().click().catch(async () => { await page.goBack(); });
    let z = "", p = ""; for (let i = 0; i < 40 && !(/^\d+$/.test(z) && !/Akte lesen/.test(p)); i++) { z = await unterlagen().catch(() => ""); p = await pille(); await page.waitForTimeout(300); }
    soll(/^\d+$/.test(z) && Number(z) >= Number(N) && !/Akte lesen/.test(p), { z, p });
    return `${a.text} · Unterlagen ${z}`;
  });

  const leer = await browser.newContext(DESKTOP); const lp = await leer.newPage(); lp.setDefaultTimeout(20000);
  await lp.goto(app.base, { waitUntil: "networkidle" }); await lp.waitForSelector(".site-brand-version", { timeout: 120000 }); await lp.waitForTimeout(2000);
  await step("A7 „Nichts offen.“ im aufgeklappten Kasten: Kontrast ≥ 4.5:1 (hell und dunkel, 1280 und 360) – Gegenprobe alter Stand (Farbe des blauen Felds) < 2:1", async () => {
    const mess = () => lp.evaluate(() => {
      const p = [...document.querySelectorAll("[data-ak-termine] p")][0]; if (!p) return null;
      const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      let el = p, bg = "rgba(0, 0, 0, 0)"; while (el && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { bg = getComputedStyle(el).backgroundColor; el = el.parentElement; }
      const a = lum(rgb(getComputedStyle(p).color)), b = lum(rgb(bg));
      return { text: p.innerText, k: (Math.max(a, b) + .05) / (Math.min(a, b) + .05), farbe: getComputedStyle(p).color, bg };
    });
    const out = [];
    for (const schema of ["light", "dark"]) for (const [w, h] of [[1280, 800], [360, 740]]) {
      await lp.emulateMedia({ colorScheme: schema }); await lp.setViewportSize({ width: w, height: h }); await lp.waitForTimeout(200);
      if (!(await lp.locator("[data-ak-termine]").count())) await lp.locator('[data-ak="kal"]').click();
      const m = await mess(); soll(m && /Nichts offen/.test(m.text) && m.k >= 4.5, m); out.push(`${schema}/${w}: ${m.k.toFixed(1)}`);
      if (schema === "light") await lp.screenshot({ path: `docs/vorschau/akte-robust-121/nichts-offen-${w}.png` });
    }
    // Gegenprobe: ohne die neue Regel erbt der Satz die Absatzfarbe des blauen Startfelds (#e7f0f6) auf weißem Kasten
    await lp.addStyleTag({ content: ".family-hero .ak-auf p, .family-hero .ak-auf .muted { color: #e7f0f6 !important; }" });
    const alt = await mess(); soll(alt.k < 2, alt);
    await lp.emulateMedia({ colorScheme: "light" }); await lp.setViewportSize({ width: 1280, height: 800 });
    return `${out.join(" · ")} · alter Stand ${alt.k.toFixed(2)}`;
  });
  await leer.close();

  // „Roter Faden“ (Klaus 15.12.2026): Akte im Speicher der App, Pro-Tresor offen, aber nicht als Ablage gewählt (gestellt wie in pro-tresor).
  const pro = await browser.newContext(DESKTOP);
  await pro.addInitScript(capacitorStub + `
    window.Capacitor.Plugins.FamilienakteTresor = {
      zustand: async () => ({ status: 'offen', id: 'erfundener-tresor-1', ort: 'content://erfundene-sdkarte/Pro-Tresor' }),
      entsperren: async () => ({ status: 'offen', id: 'erfundener-tresor-1' }), sperren: async () => {}, verbinden: async () => ({ status: 'offen', id: 'erfundener-tresor-1' }),
    };`);
  const pp = await pro.newPage(); pp.setDefaultTimeout(20000);
  await pp.goto(app.base, { waitUntil: "networkidle" }); await ready(pp);
  await step("Roter Faden: Pille „Ablage im Pro-Tresor?“ → Tresor & Backup, roter Knopf mit GLEICHEM Text, hervorgehoben → Tipp → Pille weg, Zeile „App-interner Speicher: nicht benutzt“", async () => {
    const pl = pp.locator('[data-einrichten-pille="tresor"]');
    let t = ""; for (let i = 0; i < 30 && t !== "Ablage im Pro-Tresor?"; i++) { t = (await pl.count()) ? (await pl.innerText()).trim() : ""; await pp.waitForTimeout(300); }
    soll(t === "Ablage im Pro-Tresor?", { pille: t });
    await pl.click();
    const k = pp.locator("[data-roter-faden]"); await k.waitFor();
    const m = await k.evaluate((el) => ({ text: el.innerText.trim(), farbe: getComputedStyle(el).color, hervor: el.classList.contains("zurueck-hier") }));
    soll(m.text === t && m.farbe === "rgb(180, 35, 24)" && m.hervor, m);
    // HS3 15.12.2026 (Foto roter-faden-360): „Empfo hlen:“ brach im Wort, die Zeile „App-interner Speicher: neue Originale landen noch hier“
    // stand lose unter der Karte. Jetzt: kein Wort gebrochen (Regel prüft Wörter vor „:“/„.“ mit), keine lose Zeile, Hinweis in der Karte hinter ⓘ.
    const schrift = [];
    for (const [w, h] of [[1280, 800], [360, 740]]) {
      await pp.setViewportSize({ width: w, height: h }); await pp.waitForTimeout(250); await k.scrollIntoViewIfNeeded();
      const r = await schriftPruefen(pp, { wurzel: "main" }); schrift.push(...r.funde.map((f) => `${w}: ${f}`));
      await pp.screenshot({ path: `docs/vorschau/akte-robust-121/roter-faden-${w}.png` });
    }
    const lose = await pp.locator("[data-noch-hier], .app-speicher-zeile:not([data-pro-tresor] *)").count();
    const imKarte = await pp.locator("[data-pro-tresor] [data-pro-ablage] button.start-info-trigger").count();
    // Gegenprobe: das alte Markup („<strong>Empfohlen:</strong> …“ als eigenes Flex-Kind) findet die Regel jetzt.
    const gegen = await pp.evaluate(() => {
      const ort = document.querySelector("[data-pro-tresor]"); const p = document.createElement("p");
      p.className = "ui-heading-help"; p.setAttribute("data-gegenprobe", ""); p.innerHTML = "<strong>Empfohlen:</strong> Neue Originale im Ordner „Familienakte“ des Tresors.<span class='start-info-popover'><button class='start-info-trigger'>i</button></span>";
      ort.appendChild(p); return true;
    });
    const gr = await schriftPruefen(pp, { wurzel: "[data-gegenprobe]" });
    await pp.evaluate(() => document.querySelector("[data-gegenprobe]")?.remove());
    soll(gegen && !schrift.length && !lose && imKarte === 1 && gr.funde.some((f) => /Empfohlen/.test(f)), { schrift, lose, imKarte, gegenprobe: gr.funde });
    await pp.setViewportSize({ width: 1280, height: 800 });
    await k.click();
    await pp.locator("[data-roter-faden]").waitFor({ state: "detached" });
    await pp.locator("[data-app-speicher-zeile]").waitFor();
    const zeile = (await pp.locator("[data-app-speicher-zeile]").innerText()).trim(), browserKarte = await pp.locator(".browser-storage-notice").count();
    const inKarte = await pp.locator("[data-pro-tresor] [data-app-speicher-zeile]").count();
    await pp.locator(".main-navigation > button").first().click();
    let weg = false; for (let i = 0; i < 30 && !weg; i++) { const n = await pl.count(); weg = !n || !/Ablage im Pro-Tresor/.test(await pl.innerText()); await pp.waitForTimeout(300); }
    soll(weg && inKarte === 1 && /^App-interner Speicher: nicht benutzt/.test(zeile) && browserKarte === 0 && !/Browserspeicher/.test(await pp.locator("body").innerText()), { weg, inKarte, zeile, browserKarte });
    return `${m.text} → rot ${m.farbe}, hervorgehoben; danach Pille weg, „${zeile}“`;
  });
  await pro.close();
  void errors;
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Akte robust bei vollem Speicher (121-A)"));
