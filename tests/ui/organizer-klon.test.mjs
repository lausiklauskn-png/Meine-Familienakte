// B3 (HS2 10.12.2026): der Datei-Organizer als Klon in der Familienakte (public/apps/organizer/, Brücke fa-organizer-bruecke.js).
// Geprüft: eigener Speicher (nicht „DateiOrganizer1“), kein Service Worker, Lesekern aus public/lesekern, Capacitor des
// Hauptfensters geliehen (Gegenprobe ohne: Browser-Auswahl), Ordner-„Zuletzt“ über ordnerMerken/ordnerOeffnen der Akte
// (merken → wieder → vergessen; Gegenprobe ohne Adapter: kein „Zuletzt“), Übergabe in den Eingang mit Sortierung aus
// Unterordnern, 300 Dateien. Ordnerzugriff gestellt, alle Dateien erfunden.
import { statSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

// Gestellter Ordnerzugriff der Akte (FamilyFolders): ein Ordner „Scans-Probe“ mit zwei Dateien. Kennt ordnerMerken/ordnerOeffnen,
// aber kein gemerkt/wiederOeffnen – das baut die Brücke. Zählt Aufrufe; eine Freigabe-Rückgabe gibt es nicht.
const capStellen = (mitMerken) => {
  const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
  const dateien = { "Brief Probe A.txt": "Erfundener Brief A der Musterkasse.", "Brief Probe B.txt": "Erfundener Brief B der Beispielbank." };
  const aufrufe = window.__ffAufrufe = [];
  const ff = {
    ordnerWaehlen: async () => { aufrufe.push("waehlen"); return { token: "t1", name: "Scans-Probe" }; },
    ordnerListe: async () => ({ eintraege: Object.entries(dateien).map(([name, t]) => ({ name, art: "datei", groesse: new TextEncoder().encode(t).length, geaendert: 1765000000000 })) }),
    dateiLesen: async ({ pfad, offset, laenge }) => ({ data: b64(dateien[pfad].slice(offset, offset + laenge)) }),
    dateiInfo: async ({ pfad }) => { if (!(pfad in dateien)) throw Object.assign(new Error("nicht gefunden"), { code: "NotFoundError" }); return { art: "datei", groesse: new TextEncoder().encode(dateien[pfad]).length, geaendert: 1765000000000 }; },
    dateiBeginn: async () => ({ id: "x" }), dateiAnhaengen: async () => ({ size: 0 }), dateiFertig: async () => ({ size: 0, sha256: "" }),
    arbeitEntfernen: async ({ token, pfad }) => { aufrufe.push(`arbeit:${token}:${pfad}`); return { ok: true, entfernt: 1 }; },
  };
  if (mitMerken) {
    ff.ordnerMerken = async ({ token }) => { aufrufe.push("merken:" + token); return { ort: "ort-scans-probe" }; };
    ff.ordnerOeffnen = async ({ ort }) => { aufrufe.push("oeffnen:" + ort); return { erreichbar: true, token: "t2", name: "Scans-Probe" }; };
  }
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { FamilyFolders: ff } };
};

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const zumOrganizer = async () => {
    if (!(await page.locator("[data-organizer-seite]").count())) {
      await page.locator("[data-ablegen-knopf]").click();
      await page.locator('[data-ablegen="organizer"]').click();
    }
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
    const f = page.frameLocator("[data-organizer-rahmen]");
    await f.locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
    return page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  };

  await step("Ablegen › Datei-Organizer öffnet den Klon in der Akte", async () => {
    await page.evaluate(capStellen, true);
    const fr = await zumOrganizer();
    return soll(!!fr, "Rahmen fehlt") && "Klon geladen";
  });
  // Klaus 10.12.2026: Werkzeug im Vollbild wie in der Privaten Akte – oben nur „Datei-Organizer · ‹ Akte“, nichts von der Akte darüber.
  const vollbild = () => page.evaluate(() => {
    const r = document.querySelector("[data-organizer-rahmen]").getBoundingClientRect(), kopf = document.querySelector("[data-organizer-kopf]")?.getBoundingClientRect();
    const oben = document.elementFromPoint(innerWidth / 2, Math.max(2, (kopf?.bottom || 40) - 4));
    const menueSichtbar = [...document.querySelectorAll(".main-navigation, .site-header, [data-pfad], .global-search")].some((el) => { const b = el.getBoundingClientRect(); if (!b.width || !b.height) return false; const t = document.elementFromPoint(Math.min(innerWidth - 2, b.left + b.width / 2), Math.min(innerHeight - 2, Math.max(1, b.top + b.height / 2))); return !!t && el.contains(t); });
    const d = document.querySelector("[data-organizer-rahmen]").contentDocument;
    const reiter = d?.querySelector(".main-navigation")?.getBoundingClientRect(), ablage = d?.querySelector("[data-ablage]")?.getBoundingClientRect();
    return { top: Math.round(r.top), hoehe: Math.round(r.height), fenster: innerHeight, kopfHoehe: Math.round(kopf?.height || 0), obenImKopf: !!oben?.closest("[data-organizer-kopf]"), menueSichtbar,
      leisten: reiter ? Math.round(r.top + reiter.bottom) : 9999, ablageOben: ablage ? Math.round(r.top + ablage.top) : 9999, ueberschrift: !!d?.querySelector(".site-main .page-title")?.getClientRects().length };
  });
  await step("Vollbild-Werkzeug: oben nur eine flache Zeile „Datei-Organizer · ‹ Akte“, Organizer füllt den Rest (1280 und 360 px)", async () => {
    const aus = [];
    for (const [w, h] of [[1280, 800], [360, 740]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
      const v = await vollbild();
      const faSichtbar = await page.evaluate(() => [".site-header", ".main-navigation", ".global-search", "[data-pfad]"].filter((sel) => [...document.querySelectorAll(sel)].some((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")));
      // HS2: Leiste + Reiter ≤ 15 % der Höhe, Ablage-Fläche beginnt oberhalb von 25 %; keine doppelte Überschrift; FA-Kopf/Menü/Suche/Pfad unsichtbar
      soll(v.kopfHoehe <= 48 && v.top <= 52 && v.hoehe >= v.fenster - 52 && v.obenImKopf && !v.menueSichtbar && v.leisten <= v.fenster * 0.15 && v.ablageOben <= v.fenster * 0.25 && !v.ueberschrift && !faSichtbar.length, { w, ...v, faSichtbar });
      await page.screenshot({ path: `docs/vorschau/organizer-in-akte/organizer-vollbild-${w}.png` });
      aus.push(`${w}px: Zeile ${v.kopfHoehe}px, Leisten bis ${v.leisten}px (${Math.round(v.leisten / v.fenster * 100)} %), Ablage ab ${v.ablageOben}px (${Math.round(v.ablageOben / v.fenster * 100)} %), Organizer ${v.hoehe} von ${v.fenster}px`);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    return aus.join(" · ");
  });
  await step("Alle 6 Reiter erreichbar, kein Umbruch im Wort (360 und 1280 px)", async () => {
    const aus = [];
    for (const [w, h] of [[360, 740], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
      const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
      const ids = await fr.evaluate(() => [...document.querySelectorAll(".main-navigation [data-nav]")].map((b) => b.dataset.nav));
      for (const id of ids) {
        const b = fr.locator(`.main-navigation [data-nav="${id}"]`);
        await b.scrollIntoViewIfNeeded(); await b.click();
        const m = await b.evaluate((el) => ({ aktiv: el.getAttribute("aria-current") === "page", hoehe: el.getBoundingClientRect().height, zeilen: Math.round(el.scrollHeight / parseFloat(getComputedStyle(el).lineHeight || "20")) }));
        soll(m.aktiv && m.hoehe <= 50, { w, id, ...m });
      }
      await fr.locator('.main-navigation [data-nav="ordner"]').click();
      soll(ids.length === 6, ids);
      aus.push(`${w}px: ${ids.join(", ")}`);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    return aus.join(" · ");
  });
  await step("Handy 360: alle 6 Reiter ganz sichtbar (aktiver mit Text), nur ein Knopf rechts, „Stapel prüfen“ ein Link in einer Zeile – 1280 wie vorher", async () => {
    const mess = async () => { const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())); return fr.evaluate(() => {
      const nav = document.querySelector(".main-navigation").getBoundingClientRect();
      const reiter = [...document.querySelectorAll(".main-navigation [data-nav]")].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.nav, ganz: r.left >= nav.left - 1 && r.right <= nav.right + 1 && r.width > 0, text: parseFloat(getComputedStyle(b).fontSize) > 0, aktiv: b.classList.contains("active"), titel: b.getAttribute("title") || "" }; });
      // DO 0.4.42: „Stapel prüfen“ ist ein Link unter der Ablage (eigenes Fenster = Link, keine Karte) – eine Zeile
      const klapp = document.querySelector("[data-nav-klapp]"), link = document.querySelector("[data-stapel-oeffnen]");
      return { reiter, klapp: !!klapp?.getClientRects().length, linkHoehe: Math.round(link?.getBoundingClientRect().height || 0), link: !!link?.getClientRects().length };
    }); };
    await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(400);
    const h = await mess();
    // DO 0.4.42: am Handy tragen alle Reiter ihr Wort, solange sie in die Breite passen (Gestaltung des Organizers) – geprüft wird, dass alle ganz sichtbar sind
    soll(h.reiter.length === 6 && h.reiter.every((r) => r.ganz && r.titel && (r.aktiv ? r.text : true)), { reiter: h.reiter.map((r) => `${r.id}:${r.ganz}`) });
    soll(!h.klapp && h.link && h.linkHoehe <= 32, { klapp: h.klapp, link: h.link, linkHoehe: h.linkHoehe });
    const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
    for (const r of h.reiter) { await fr.locator(`.main-navigation [data-nav="${r.id}"]`).click(); soll(await fr.locator(`.main-navigation [data-nav="${r.id}"]`).getAttribute("aria-current") === "page", r.id); }
    await fr.locator('.main-navigation [data-nav="ordner"]').click(); await page.waitForTimeout(200);
    await page.screenshot({ path: "docs/vorschau/organizer-in-akte/organizer-vollbild-360.png" });
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(400);
    const d = await mess();
    soll(d.reiter.every((r) => r.ganz && r.text) && d.klapp && d.link && d.linkHoehe <= 32, { reiter: d.reiter.map((r) => `${r.id}:${r.ganz}:${r.text}`), klapp: d.klapp, link: d.link, linkHoehe: d.linkHoehe });
    return `360: 6 Reiter ganz sichtbar und anklickbar, „Stapel prüfen“ als Link ${h.linkHoehe}px · 1280: Text an allen Reitern, ^ wie vorher`;
  });
  await step("Akte darunter gesperrt (inert, aria-hidden): Tab bleibt im Organizer", async () => {
    await page.locator("[data-organizer-zurueck]").focus();
    const gesperrt = await page.evaluate(() => { const r = document.getElementById("root"); return r.hasAttribute("inert") && r.getAttribute("aria-hidden") === "true"; });
    const weg = [];
    for (let i = 0; i < 30; i++) { await page.keyboard.press("Tab"); const w = await page.evaluate(() => { const a = document.activeElement; return document.getElementById("root").contains(a) && a !== document.body ? (a.getAttribute("aria-label") || a.textContent || a.tagName).slice(0, 40) : ""; }); if (w) weg.push(w); }
    return soll(gesperrt && !weg.length, { gesperrt, weg }) && "30× Tab: nie in der Akte";
  });
  await step("„‹ Akte“ führt zurück zur Startseite der Familienakte, der Organizer ist zu", async () => {
    await zumOrganizer();
    await page.locator("[data-organizer-zurueck]").click();
    await page.locator("[data-organizer-seite]").waitFor({ state: "detached", timeout: 10000 });
    await page.locator(".ak-reihe").first().waitFor({ timeout: 10000 });
    // Gegenprobe zur Sperre: nach „‹ Akte“ ist die Akte wieder bedienbar (Tab erreicht sie, kein inert)
    const frei = await page.evaluate(() => !document.getElementById("root").hasAttribute("inert") && !document.getElementById("root").hasAttribute("aria-hidden"));
    let inAkte = false; for (let i = 0; i < 15 && !inAkte; i++) { await page.keyboard.press("Tab"); inAkte = await page.evaluate(() => document.getElementById("root").contains(document.activeElement) && document.activeElement !== document.body); }
    return soll(await page.locator(".site-header").first().isVisible() && frei && inAkte, { frei, inAkte }) && "zurück auf der Startseite (Aktenschrank sichtbar), Akte wieder per Tab bedienbar";
  });
  await step("Kopfleiste › „Organizer“ (Tooltip wie in der Privaten Akte) öffnet ihn wieder", async () => {
    const k = page.locator('[data-kl-knopf="organizer"]');
    const titel = await k.getAttribute("title");
    soll(titel === "Dateien hineingeben – ganze Dateien oder Ordner, öffnet den Datei-Organizer", titel);
    await k.click();
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
    const fr = await zumOrganizer(); return soll(!!fr, "Rahmen fehlt") && "wieder offen";
  });
  await step("Eigener Speicher: FamilienakteOrganizer1 und fa_-Merker, nicht DateiOrganizer1; kein Service Worker", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    await fr.evaluate(() => localStorage.setItem("do-probe", "1"));
    const r = await page.evaluate(async () => ({ dbs: (await indexedDB.databases()).map((d) => d.name), ls: Object.keys(localStorage).filter((k) => /do-probe/.test(k)), sw: (await navigator.serviceWorker?.getRegistrations?.() || []).map((x) => x.scope) }));
    soll(r.dbs.includes("FamilienakteOrganizer1") && !r.dbs.includes("DateiOrganizer1"), r.dbs);
    soll(r.ls.length === 1 && r.ls[0] === "fa_do-probe", r.ls);
    soll(!r.sw.some((s) => /apps\/organizer/.test(s)), r.sw);
    return `${r.dbs.filter((n) => /Organizer/.test(n)).join(", ")}; Merker ${r.ls[0]}`;
  });
  await step("Lesekern kommt aus public/lesekern der Akte (Klon bringt keinen mit)", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const r = await fr.evaluate(() => new Promise((ok) => { const s = document.createElement("script"); s.src = new URL("vendor/lesekern/seite-putzen.js", document.baseURI).href; s.onload = () => ok({ ok: true, src: s.src }); s.onerror = () => ok({ ok: false, src: s.src }); document.head.appendChild(s); }));
    soll(r.ok && /\/lesekern\/seite-putzen\.js$/.test(r.src) && !/apps\/organizer/.test(r.src), r);
    return r.src.replace(/^https?:\/\/[^/]+/, "");
  });
  await step("Ordner wählen nimmt den Ordnerzugriff der Akte; „Zuletzt“ merken → wieder öffnen → vergessen", async () => {
    const f = page.frameLocator("[data-organizer-rahmen]");
    soll(await f.locator("[data-nativ-ordner]").count() === 1, "kein App-Ordnerweg (Capacitor nicht geliehen?)");
    await f.locator("[data-nativ-ordner]").click();
    await f.locator("[data-ordner-pfad]", { hasText: "Scans-Probe" }).waitFor({ timeout: 60000 });
    await f.locator("[data-ordner-wieder]").first().waitFor({ timeout: 20000 });
    await f.locator("[data-ordner-wieder]").first().click();
    await page.waitForFunction(() => window.__ffAufrufe.includes("oeffnen:ort-scans-probe"), null, { timeout: 20000 });
    await f.locator('[aria-label="„Scans-Probe“ vergessen"]').click();
    await f.locator("[data-ordner-wieder]").waitFor({ state: "detached", timeout: 20000 });
    const auf = await page.evaluate(() => window.__ffAufrufe);
    soll(auf.includes("merken:t1") && !auf.some((a) => /freigabe|release/i.test(a)), auf);
    return auf.join(" → ");
  });
  // 2.28.121 (DO über HS3): der Organizer räumt seine Arbeitsdateien nach der Übergabe über FamilyFolders.arbeitEntfernen weg – die Brücke
  // reicht die Methode durch (ohne sie ließ der Organizer die Briefe liegen). Gegenprobe: was das Plugin nicht hat, gibt es auch im Rahmen nicht.
  await step("arbeitEntfernen geht durch die Brücke an den Ordnerzugriff der Akte (Token und Pfad unverändert); Gegenprobe ohne Methode", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const r = await fr.evaluate(async () => {
      const ff = window.Capacitor.Plugins.FamilyFolders;
      const ant = await ff.arbeitEntfernen({ token: "t1", pfad: "_Organizer-Arbeit/brief-1.pdf" });
      const ohne = window.FamilienakteOrganizer.ordnerAdapter({ ordnerWaehlen: async () => ({}) });
      return { ant, hatOhne: "arbeitEntfernen" in ohne };
    });
    const auf = await page.evaluate(() => window.__ffAufrufe);
    soll(r.ant?.ok === true && auf.includes("arbeit:t1:_Organizer-Arbeit/brief-1.pdf") && r.hatOhne === false, { r, auf });
    return `durchgereicht: ${auf.filter((a) => a.startsWith("arbeit:")).join(", ")} · ohne Methode im Plugin: nicht da`;
  });
  // E5/E6/R5 und P0 (HS2/Klaus 14.12.2026, Gerätetest 2.28.118): nur Bestätigtes geht in die Akte – als eigene Kopie der Akte gelesen,
  // bevor „angenommen“ gesagt wird; Unbestätigtes bleibt im Organizer; jede Datei bekommt ihre Antwort. Eine Datei, die sich nicht
  // mehr lesen lässt (am Tablet: an die Dateiauswahl gebunden; hier: nach der Auswahl von der Platte gelöscht), wird beim Namen genannt.
  const eingangLesen = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction("eingang"); const q = t.objectStore("eingang").getAll(); t.oncomplete = () => { r.result.close(); ok(q.result.map((x) => ({ name: x.file?.name, status: x.status, doc: x.savedDocumentId || "" }))); }; }; r.onerror = () => ok([]); }));
  const tmp = mkdtempSync(join(tmpdir(), "fa-organizer-"));
  await step("Übergabe: Bestätigtes direkt in die Akte (eigene Kopie), Unbestätigtes bleibt im Organizer, Unlesbares beim Namen – Antwort je Datei", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const weg = join(tmp, "Kaputt Probe.txt"); writeFileSync(weg, "Erfundener Brief, der gleich von der Platte verschwindet.");
    await fr.evaluate(() => { const i = document.createElement("input"); i.type = "file"; i.id = "probe-eingabe"; i.style.cssText = "position:fixed;left:0;top:0;opacity:.01"; document.body.appendChild(i); window.__briefe = []; addEventListener("message", (e) => { if (e.data?.typ === "fa-organizer-brief") window.__briefe.push(e.data); }); });
    await fr.locator("#probe-eingabe").setInputFiles(weg);
    rmSync(weg);
    const antwort = await fr.evaluate(async () => {
      const a = new File(["Erfundene Police der Beispielversicherung, Vertrag 12."], "Police Probe.txt", { type: "text/plain" });
      const b = new File(["Erfundener Zettel ohne Zuordnung."], "Zettel Probe.txt", { type: "text/plain" });
      const k = document.getElementById("probe-eingabe").files[0];
      const e = (pfad, f, mehr) => ({ pfad, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: {}, gruende: {}, ...mehr });
      const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-10T08:00:00.000Z", app: "Datei-Organizer Pro", dateien: [
        e("Versicherung/Police Probe.txt", a, { kategorie: "Versicherungen", schriftstueck: "Police", sicherheit: { kategorie: "von dir" } }),
        e("Rest/Zettel Probe.txt", b, { kategorie: "Versicherungen", sicherheit: { kategorie: "bitte prüfen" } }),
        e("Rest/Kaputt Probe.txt", k, { kategorie: "Versicherungen", schriftstueck: "Police", sicherheit: { kategorie: "von dir" } })] });
      return window.DO_RAHMEN.uebergeben({ ordner: "Scans-Probe", index, dateien: [{ pfad: "Versicherung/Police Probe.txt", datei: a }, { pfad: "Rest/Zettel Probe.txt", datei: b }, { pfad: "Rest/Kaputt Probe.txt", datei: k }], fehlen: [] });
    });
    const stand = Object.fromEntries((antwort.je || []).map((x) => [x.name, x.stand]));
    soll(antwort.ok && /1 Datei wird in die Familienakte abgelegt/.test(antwort.text) && /1 Datei bleibt hier: noch nicht von dir bestätigt/.test(antwort.text) && /Nicht lesbar: „Kaputt Probe\.txt“/.test(antwort.text)
      && stand["Police Probe.txt"] === "angenommen" && stand["Zettel Probe.txt"] === "unbestaetigt" && stand["Kaputt Probe.txt"] === "fehlt", antwort);
    let w = [];
    for (let i = 0; i < 80; i++) { w = await eingangLesen(); if (w.find((x) => x.name === "Police Probe.txt")?.status === "Übernommen") break; await page.waitForTimeout(500); }
    const p0 = w.find((x) => x.name === "Police Probe.txt");
    // kein Abfluss in den Eingang: weder das Unbestätigte noch das Unlesbare noch der Index stehen dort
    soll(p0?.status === "Übernommen" && !w.some((x) => /Zettel|Kaputt|organizer-index/.test(x.name || "")), { w, briefe: await fr.evaluate(() => window.__briefe), meldung: await page.locator("[data-organizer-meldung]").innerText().catch(() => "") });
    let briefe = []; for (let i = 0; i < 40 && !briefe.some((x) => x.stand === "abgelegt"); i++) { briefe = await fr.evaluate(() => window.__briefe); await page.waitForTimeout(250); }
    soll(briefe.some((x) => x.pfad === "Versicherung/Police Probe.txt" && x.stand === "abgelegt"), briefe);
    // in der Akte lesbar: die abgelegte Unterlage trägt den vollen Inhalt (eigene Kopie, nicht der Verweis des Rahmens)
    const inhalt = await page.evaluate(async (id) => { const f = window.__vaultFixture, h = await f.browserVault(); const d = (await f.listLocalDocuments(h)).find((x) => x.id === id); const datei = d && await f.dokumentDateiOderNull(h, d); return datei ? await datei.text() : ""; }, p0.doc);
    soll(/Erfundene Police der Beispielversicherung/.test(inhalt), inhalt || "Unterlage nicht lesbar");
    const leiste = await page.locator("[data-organizer-meldung]").innerText();
    soll(/1 von 1 in der Familienakte abgelegt/.test(leiste) && /Nicht lesbar: „Kaputt Probe\.txt“/.test(leiste) && await page.locator("[data-organizer-neu-hinzufuegen]").isVisible(), leiste);
    // HS2 14.12.: Meldung als kleine Zeile, kein Kasten
    const kasten = await page.locator("[data-organizer-meldung]").evaluate((el) => { const c = getComputedStyle(el); return c.borderTopWidth !== "0px" || c.backgroundColor !== "rgba(0, 0, 0, 0)"; });
    soll(!kasten, "Meldung als Kasten");
    for (const [w, h] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300); await page.screenshot({ path: `docs/vorschau/organizer-in-akte/annahme-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 800 });
    return `${antwort.text} | Leiste: ${leiste}`;
  });
  await step("R5: dieselbe Datei noch einmal → keine zweite Unterlage in der Akte, Antwort an die Zeile, nichts bleibt im Eingang hängen", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    await fr.evaluate(() => { window.__briefe = []; });
    const antwort = await fr.evaluate(async () => {
      const a = new File(["Erfundene Police der Beispielversicherung, Vertrag 12."], "Police Probe.txt", { type: "text/plain" });
      const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-10T08:00:00.000Z", app: "Datei-Organizer Pro", dateien: [
        { pfad: "Versicherung/Police Probe.txt", name: a.name, groesse: a.size, pruefstand: "frei", gruende: {}, kategorie: "Versicherungen", schriftstueck: "Police", sicherheit: { kategorie: "von dir" } }] });
      return window.DO_RAHMEN.uebergeben({ ordner: "Scans-Probe", index, dateien: [{ pfad: "Versicherung/Police Probe.txt", datei: a }], fehlen: [] });
    });
    let briefe = []; for (let i = 0; i < 80 && !briefe.some((x) => x.stand === "abgelegt" || x.stand === "fehler"); i++) { briefe = await fr.evaluate(() => window.__briefe); await page.waitForTimeout(500); }
    const w = await eingangLesen();
    const wartet = w.filter((x) => x.name === "Police Probe.txt" && x.status !== "Übernommen");
    const inAkte = await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); return (await f.listLocalDocuments(h)).filter((d) => d.stand !== "aussortiert" && /Police Probe/.test(`${d.fileName || ""} ${d.title || ""} ${d.titel || ""} ${d.name || ""}`)).length; });
    const b = briefe.find((x) => x.stand === "abgelegt" || x.stand === "fehler");
    // Gegenprobe zu „Neu hinzufügen“: ohne fehlende Datei erscheint der Knopf nicht (auch nicht aus der Übergabe davor)
    await page.waitForFunction(() => /✓/.test(document.querySelector("[data-organizer-meldung]")?.textContent || ""), null, { timeout: 15000 }).catch(() => undefined);
    const neuKnopf = await page.locator("[data-organizer-neu-hinzufuegen]").count();
    soll(b && !wartet.length && inAkte === 1 && !/✎/.test(b.text) && neuKnopf === 0, { antwort: antwort.text, briefe, wartet, inAkte, neuKnopf });
    return `Zeile erfährt: ${b.stand} – ${b.text.slice(0, 100)} · in der Akte ${inAkte}×`;
  });
  // P0 (Klaus am Tablet, 2.28.118): einzeln hineingelegte Dateien hält der Organizer im Arbeitsspeicher – der Rahmen darf bei „‹ Akte“
  // nicht neu geladen werden. Geprüft am Rahmen selbst (dieselbe Seite, Marke bleibt) und daran, dass die Dateien danach noch lesbar sind.
  const ablageZahl = () => page.evaluate(() => Number((/(\d+) Dateien/.exec(document.querySelector("[data-organizer-rahmen]")?.contentDocument?.querySelector("[data-ablage]")?.textContent || "") || [])[1] || 0));
  // legt zwei einzelne Dateien dazu; gibt die Zahl davor zurück
  const einzelnHinein = async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    await fr.locator('[data-nav="ordner"]').click(); await fr.locator("[data-ablage]").waitFor();
    const vorher = await ablageZahl(), nr = Date.now();
    await fr.evaluate((nr) => { const dt = new DataTransfer(); dt.items.add(new File([`Erfundener Einzelbrief A der Musterkasse ${nr}.`], `Einzel A ${nr}.txt`, { type: "text/plain" })); dt.items.add(new File([`Erfundener Einzelbrief B der Beispielbank ${nr}.`], `Einzel B ${nr}.txt`, { type: "text/plain" })); document.querySelector("[data-ablage]").dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt })); window.__marke = "bleibt"; }, nr);
    await page.waitForFunction((soll) => Number((/(\d+) Dateien/.exec(document.querySelector("[data-organizer-rahmen]")?.contentDocument?.querySelector("[data-ablage]")?.textContent || "") || [])[1] || 0) === soll, vorher + 2, { timeout: 30000 }).catch(async () => { throw new Error(`Ablage zeigt ${await ablageZahl()} statt ${vorher + 2}`); });
    einzeln = [`Einzel A ${nr}.txt`, `Einzel B ${nr}.txt`];
    return vorher;
  };
  let einzeln = [];
  const uebergebenImOrganizer = async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    await fr.evaluate(() => { window.__antwort = null; addEventListener("message", (e) => { if (e.data?.typ === "fa-organizer-angenommen") window.__antwort = e.data; }); });
    // Ab Organizer 0.4.60 gibt der Knopf auf der Seite „Familienakte“ nur noch Fertiges: erst sieben und bestätigen wie ein Mensch, dann das Ziel.
    const ja = (d) => void d.accept(); page.on("dialog", ja);
    await fr.locator('[data-nav="sortieren"]').click(); await page.waitForTimeout(400);
    for (let i = 0; i < 12; i++) {
      const sieben = fr.locator("[data-durchsieben]:not([disabled])").first(), nehmen = fr.locator("[data-alle-uebernehmen]").first();
      if (await nehmen.count()) await nehmen.click({ timeout: 3000 }).catch(() => {}); else if (await sieben.count()) await sieben.click({ timeout: 3000 }).catch(() => {}); else break;
      await page.waitForTimeout(400);
    }
    const alle = fr.locator("[data-bestaetigen-alle]"); if (await alle.count() && !(await alle.isChecked())) await alle.click();
    await page.waitForTimeout(300); await fr.locator("[data-ziel-bestaetigen]").first().click({ timeout: 1500 }).catch(() => {});
    await fr.locator('[data-nav="akte"]').click(); page.off("dialog", ja);
    const knopf = fr.locator("[data-uebergeben]:not([data-gesperrt])"); await knopf.waitFor({ timeout: 20000 }).catch(() => {});
    if (!(await knopf.count())) return { gesperrt: await fr.locator("[data-uebergeben]").getAttribute("data-gesperrt"), je: [], text: "" };
    await knopf.click();
    let a = null; for (let i = 0; i < 120 && !a; i++) { a = await fr.evaluate(() => window.__antwort); if (!a) await page.waitForTimeout(250); }
    return a;
  };
  await step("P0: einzelne Dateien hineinlegen → „‹ Akte“ → zurück: derselbe Rahmen (nicht neu geladen), Dateien da und lesbar", async () => {
    const vorher = await einzelnHinein();
    await page.locator("[data-organizer-zurueck]").click();
    await page.locator(".ak-reihe").first().waitFor({ timeout: 10000 });
    const versteckt = await page.evaluate(() => { const h = document.querySelector("[data-organizer-halter]"); return !!h && h.hidden && !h.hasAttribute("data-organizer-seite") && !document.documentElement.classList.contains("organizer-offen") && !document.getElementById("root").hasAttribute("inert"); });
    await page.locator('[data-kl-knopf="organizer"]').click();
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const marke = await fr.evaluate(() => window.__marke || "");
    const text = (await fr.locator("[data-ablage]").innerText()).replace(/\s+/g, " ");
    const antwort = await uebergebenImOrganizer();
    // entscheidend: beide Dateien ließen sich vollständig lesen und sind angenommen
    const fehlt = (antwort?.je || []).filter((x) => x.stand === "fehlt").length;
    const je = antwort?.je || [];
    const zahlNachZurueck = Number((/(\d+) Dateien/.exec(text) || [])[1] || 0);
    soll(versteckt && marke === "bleibt" && zahlNachZurueck === vorher + 2 && einzeln.every((n) => je.some((x) => x.name === n && x.stand === "angenommen")) && fehlt === 0 && !/Nicht lesbar|fehlte/.test(antwort.text), { versteckt, marke, vorher, zahlNachZurueck, gesperrt: antwort?.gesperrt, je: je.map((x) => `${x.name}:${x.stand}`), text: antwort?.text });
    return `Rahmen derselbe, „${text.slice(0, 70)}“, Antwort: ${antwort.text}`;
  });
  await step("Gegenprobe alter Stand (Rahmen wird beim Zurückkommen neu geladen): die einzeln hineingelegten Dateien sind weg", async () => {
    const vorher = await einzelnHinein();
    await page.evaluate(() => { document.querySelector("[data-organizer-rahmen]").contentWindow.location.reload(); });
    await page.waitForFunction(() => { const w = document.querySelector("[data-organizer-rahmen]")?.contentWindow; return w && w.document.readyState === "complete" && !w.__marke && !!w.document.querySelector(".main-navigation [data-nav]"); }, null, { timeout: 60000 });
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    await fr.locator('[data-nav="ordner"]').click(); await page.waitForTimeout(2500);
    const nachher = await ablageZahl();
    const antwort = nachher ? await uebergebenImOrganizer() : null;
    const lesbar = !!antwort && einzeln.every((n) => (antwort.je || []).some((x) => x.name === n && x.stand === "angenommen")) && !(antwort.je || []).some((x) => x.stand === "fehlt") && !/fehlte|Nicht lesbar/.test(antwort.text);
    // rot wie erwartet: nach dem Neuladen hält der Organizer die einzelnen Dateien nicht mehr lesbar im Speicher
    soll(!lesbar, { vorher, nachher, antwort });
    return `nach Neuladen: ${nachher} statt ${vorher + 2} Dateien${antwort ? ` · ${antwort.text.slice(0, 110)}` : ""} – rot wie erwartet`;
  });
  await step("300 Dateien auf einmal, unbestätigt: alle bleiben im Organizer, keine im Eingang (E6), Antwort je Datei", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const t0 = Date.now();
    const antwort = await fr.evaluate(async () => {
      const dateien = Array.from({ length: 300 }, (_, i) => ({ pfad: `Stapel/Blatt ${String(i + 1).padStart(3, "0")}.txt`, datei: new File([`Erfundenes Blatt Nummer ${i + 1} ohne Inhalt von Belang.`], `Blatt ${String(i + 1).padStart(3, "0")}.txt`, { type: "text/plain" }) }));
      return window.DO_RAHMEN.uebergeben({ ordner: "Masse", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [] }), dateien, fehlen: [] });
    });
    soll(!antwort.ok && /300 Dateien bleiben hier/.test(antwort.text) && (antwort.je || []).length === 300 && antwort.je.every((x) => x.stand === "unbestaetigt"), { ok: antwort.ok, text: antwort.text, je: (antwort.je || []).length });
    const n = (await eingangLesen()).filter((x) => /^Blatt \d{3}\.txt$/.test(x.name || "")).length;
    soll(n === 0, n);
    return `300 gelesen und geprüft in ${Date.now() - t0} ms, 0 im Eingang`;
  });
  await step("Paketgröße des Klons", async () => {
    const summe = (d) => readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? summe(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
    const mb = summe("dist/apps/organizer") / 1048576;
    soll(mb > 5 && mb < 40, mb);
    return `${mb.toFixed(1)} MB (ohne Discovery, Lesekern aus der Akte)`;
  });
  await step("Schriftstufe der Akte geht in den Rahmen: DO_RAHMEN.schrift = Faktor, Wechsel als Ereignis do-rahmen-schrift", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const vorher = await fr.evaluate(() => { window.__schrift = []; window.addEventListener("do-rahmen-schrift", (e) => window.__schrift.push(e.detail)); return window.DO_RAHMEN.schrift; });
    await page.evaluate(() => { document.documentElement.dataset.proSchrift = "150"; });
    await page.waitForTimeout(200);
    const nachher = await fr.evaluate(() => ({ f: window.DO_RAHMEN.schrift, ereignisse: window.__schrift }));
    await page.evaluate(() => { document.documentElement.dataset.proSchrift = "100"; });
    await page.waitForTimeout(200);
    const zurueck = await fr.evaluate(() => window.DO_RAHMEN.schrift);
    return soll(vorher === 1 && nachher.f === 1.5 && nachher.ereignisse.join() === "1.5" && zurueck === 1, { vorher, nachher, zurueck }) && `1 → 1,5 (Ereignis) → 1`;
  });
  // Rahmen-Vertrag (DO 14.12.2026): freiwillige Haken der Akte und Umbenennen der neuen Speicher des Organizers
  await step("Rahmen-Haken: Ziel, Fortschritt als EINE Zeile oben in der Akte (Ende nimmt sie weg), Ordnerwahl der App (gestellt) liefert die Dateien", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const haken = await fr.evaluate(() => ({ ziel: window.DO_RAHMEN.ziel, fortschritt: typeof window.DO_RAHMEN.fortschritt, ocr: typeof window.DO_RAHMEN.ocr, ordner: typeof window.DO_RAHMEN.ordnerWaehlen }));
    await fr.evaluate(() => window.DO_RAHMEN.fortschritt({ id: "do-stapel", name: "Stapel prüfen im Organizer", n: 2, gesamt: 5 }));
    const zeile = page.locator("[data-hintergrund-vorgang='rahmen:do-stapel']");
    await zeile.waitFor({ state: "attached", timeout: 5000 });
    const wert = await zeile.evaluate((el) => (el.matches("[role=progressbar]") ? el : el.querySelector("[role=progressbar]"))?.getAttribute("aria-valuenow") || "");
    await fr.evaluate(() => window.DO_RAHMEN.fortschritt({ id: "do-stapel", name: "Stapel prüfen im Organizer", n: 3, gesamt: 5 }));
    await page.waitForTimeout(200);
    const zeilen = await page.locator("[data-hintergrund-vorgang='rahmen:do-stapel']").count();
    await fr.evaluate(() => window.DO_RAHMEN.fortschritt({ id: "do-stapel", ende: true }));
    await zeile.waitFor({ state: "detached", timeout: 5000 });
    soll(haken.ziel?.name === "Familienakte" && haken.ziel?.art === "akte" && haken.fortschritt === "function" && haken.ocr === "function" && haken.ordner === "function" && /2|40/.test(wert) && zeilen === 1, { haken, wert, zeilen });
    const ordner = await fr.evaluate(async () => { const r = await window.DO_RAHMEN.ordnerWaehlen(); return r && { name: r.name, dateien: r.dateien.map((d) => `${d.pfad}:${d.datei instanceof File}`) }; });
    soll(ordner?.name === "Scans-Probe" && ordner.dateien.length === 2 && ordner.dateien.every((d) => /:true$/.test(d)), ordner);
    return `Ziel „${haken.ziel.name}“, Zeile n=2 von 5 → n=3 (eine Zeile) → Ende weg; Ordnerwahl der App: „${ordner.name}“ mit ${ordner.dateien.length} Dateien`;
  });
  await step("Rahmen-Haken: Texterkennung der Akte (Lesekern, Wahl Genau/Schnell der Akte) liest eine Leinwand aus dem Organizer", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const zeilen = await fr.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 1200; c.height = 300; const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000"; x.font = "56px sans-serif"; x.fillText("Kundennummer 4711 Musterstadt", 40, 160);
      return (await window.DO_RAHMEN.ocr(c)).map((z) => z.text);
    });
    return soll(zeilen.some((t) => /Kundennummer/.test(t)), zeilen) && zeilen.join(" | ");
  });
  await step("Rahmen-Haken lernen: der Organizer meldet selbst; ganzer Stand → nur der Zuwachs im Lernbericht (Gegenprobe: dieselbe Meldung zählt nicht doppelt, fremder Schlüssel nie)", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const lies = () => page.evaluate(() => (JSON.parse(localStorage.getItem("familienakte-lernen-v1") || "{}").organizer || {}));
    // DO 0.4.42 meldet seinen Stand von selbst (2 s nach einer Änderung): bis hier wurden Dateien gelesen
    let eigen = {}; for (let i = 0; i < 20 && !Object.keys(eigen).length; i++) { eigen = await lies(); if (!Object.keys(eigen).length) await page.waitForTimeout(500); }
    const K = "korrektur.betrag"; const b0 = (await lies())[K] || 0;   // ein Schlüssel, den der Organizer in dieser Probe nicht meldet
    const melde = (w) => fr.evaluate((w) => window.DO_RAHMEN.lernen(w), w);
    await melde([{ abschnitt: "organizer", schluessel: K, anzahl: 3 }, { abschnitt: "organizer", schluessel: "geheim.text", anzahl: 9 }]);
    const a = await lies();
    await melde([{ abschnitt: "organizer", schluessel: K, anzahl: 3 }]);
    const b = await lies();
    await melde([{ abschnitt: "organizer", schluessel: K, anzahl: 5 }]);
    const c = await lies();
    return soll(Object.keys(eigen).length > 0 && a[K] === b0 + 3 && !("geheim.text" in a) && b[K] === b0 + 3 && c[K] === b0 + 5, { eigen, b0, a: a[K], b: b[K], c: c[K] })
      && `Organizer meldet selbst (${Object.entries(eigen).map(([k, v]) => `${k} ${v}`).join(", ")}); ${K}: +3 → +3 (gleiche Meldung) → +5; fremder Schlüssel verworfen`;
  });
  await step("Neue Speicher des Organizers (Dateien, Stapel lesen/Stand, Merker) heißen in der Akte „FamilienakteOrganizer-…“/„fa_…“", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    await fr.evaluate(async () => {
      for (const n of ["DateiOrganizerDateien1", "DateiOrganizerStapelLesen1", "DateiOrganizerStapelStand1"]) await new Promise((ok) => { const r = indexedDB.open(n); r.onsuccess = () => { r.result.close(); ok(); }; r.onerror = ok; });
      for (const k of ["do-ziel-v1", "do-stapel-wartet-v1", "do-stapel-stelle-v1"]) localStorage.setItem(k, "1");
    });
    const r = await page.evaluate(async () => ({ dbs: (await indexedDB.databases()).map((d) => d.name), ls: Object.keys(localStorage) }));
    const db = ["DateiOrganizerDateien1", "DateiOrganizerStapelLesen1", "DateiOrganizerStapelStand1"];
    const ls = ["do-ziel-v1", "do-stapel-wartet-v1", "do-stapel-stelle-v1"];
    soll(db.every((n) => r.dbs.includes(`FamilienakteOrganizer-${n}`) && !r.dbs.includes(n)) && ls.every((k) => r.ls.includes(`fa_${k}`) && !r.ls.includes(k)), r);
    return "3 Datenbanken und 3 Merker umbenannt";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")) && "keine"; });

  // Gegenproben in eigenem Fenster
  const ctx2 = await browser.newContext(DESKTOP);
  const p2 = await ctx2.newPage(); p2.setDefaultTimeout(20000);
  await step("Gegenprobe alter Stand (Organizer als Seite unter Kopf, Menü, Suche, Pfad, Titel): rot", async () => {
    await page.evaluate(() => document.documentElement.classList.remove("organizer-offen"));
    const faWieder = await page.evaluate(() => [".main-navigation", ".global-search"].filter((sel) => [...document.querySelectorAll(sel)].some((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")));
    soll(faWieder.length === 2, faWieder);
    const v = await page.evaluate(() => { const el = document.querySelector("[data-organizer-seite]"); el.classList.remove("pro-verbund-rahmen", "organizer-vollbild"); el.style.cssText = "position:static"; const kopf = document.querySelector("[data-organizer-kopf]"); kopf.style.display = "none"; const main = document.querySelector("main") || document.body; main.appendChild(el); el.scrollIntoView({ block: "start" }); return true; }).then(() => vollbild());
    const rot = !(v.top <= 52 && v.hoehe >= v.fenster - 52 && v.obenImKopf);
    return soll(rot, v) && `alter Stand: Organizer beginnt bei ${v.top}px, Höhe ${v.hoehe}px – rot`;
  });
  await step("Gegenprobe ohne Merk-Aufrufe der Akte: kein „Zuletzt“", async () => {
    await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
    await p2.evaluate(capStellen, false);
    await p2.locator("[data-ablegen-knopf]").click(); await p2.locator('[data-ablegen="organizer"]').click();
    const f = p2.frameLocator("[data-organizer-rahmen]");
    await f.locator("[data-nativ-ordner]").click();
    await f.locator("[data-ordner-pfad]", { hasText: "Scans-Probe" }).waitFor({ timeout: 60000 });
    await p2.waitForTimeout(1500);
    return soll(await f.locator("[data-ordner-wieder]").count() === 0, "„Zuletzt“ ohne Merken") && "kein „Zuletzt“";
  });
  const ctx3 = await browser.newContext(DESKTOP);
  const p3 = await ctx3.newPage(); p3.setDefaultTimeout(20000);
  await step("Gegenprobe ohne geliehenes Capacitor: Browser-Auswahl statt App-Ordner", async () => {
    await p3.goto(app.base, { waitUntil: "networkidle" }); await ready(p3);
    await p3.locator("[data-ablegen-knopf]").click(); await p3.locator('[data-ablegen="organizer"]').click();
    const f = p3.frameLocator("[data-organizer-rahmen]");
    await f.locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
    const haken = await p3.frames().find((x) => /apps\/organizer\//.test(x.url())).evaluate(() => typeof window.DO_RAHMEN.ordnerWaehlen);
    return soll(await f.locator("[data-nativ-ordner]").count() === 0 && await f.locator("[data-pc-ordner]").count() === 1 && haken === "undefined", { haken }) && "„Ordner am PC“ (Browser), kein Haken ordnerWaehlen";
  });
  const ctx4 = await browser.newContext(DESKTOP);
  const p4 = await ctx4.newPage(); p4.setDefaultTimeout(20000);
  await p4.route("**/fa-organizer-bruecke.js*", (r) => r.abort());
  await step("Gegenprobe ohne Brücke: Organizer schreibt in „DateiOrganizer1“, Lesekern fehlt", async () => {
    await p4.goto(app.base + "apps/organizer/index.html", { waitUntil: "networkidle" });
    await p4.locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
    const r = await p4.evaluate(async () => ({ dbs: (await indexedDB.databases()).map((d) => d.name), lk: await new Promise((ok) => { const s = document.createElement("script"); s.src = new URL("vendor/lesekern/seite-putzen.js", document.baseURI).href; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.appendChild(s); }) }));
    soll(r.dbs.includes("DateiOrganizer1") && !r.lk, r);
    return "ohne Brücke: DateiOrganizer1, Lesekern 404";
  });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Datei-Organizer in der Akte (B3)"));
