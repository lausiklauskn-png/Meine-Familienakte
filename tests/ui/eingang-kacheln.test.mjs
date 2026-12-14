// B5 (HS2 10.12.2026): Eingang › „Neue Unterlagen erfassen“. Vorher sechs Kacheln je 90 px untereinander (81 % der Handyhöhe).
// Geprüft bei 2000, 1280 und 360 px: alle Kacheln gleich groß (±1 px), kein Wort über seine Kachel, Schrift ≥ 11 px, am Handy
// Kachelfläche ≤ 30 % von 740 px, kein seitlicher Überlauf; „Stapel direkt übernehmen“ und der Organizer-Satz sind weg;
// „Datei-Organizer / Stapel prüfen“ öffnet den Organizer; „Mehrere Seiten“ zieht gerade und legt die Blätter in den Organizer
// (ein benannter Balken). PFLICHTPROBE: ein erfundener Eintrag der alten Parkliste kommt beim Start einmal sichtbar in den
// Eingang, mit Original-Foto, und kein zweites Mal. Gegenproben: altes CSS → Fläche zu groß und Kacheln ungleich; ohne
// Schrift-Anpassung → Wort über der Kante.

import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

/** Misst die Kacheln. */
const messen = (page) => page.evaluate(() => {
  const r = document.querySelector("[data-eingang-kacheln]");
  const ks = [...r.querySelectorAll(".eingang-kachel")].map((k) => k.getBoundingClientRect());
  const worte = [...r.querySelectorAll(".ek-wort")].filter((w) => w.offsetParent !== null).map((w) => { const t = w.closest(".ek-titel"); return { w: w.textContent, ueber: w.getBoundingClientRect().width - t.clientWidth }; });
  const rr = r.getBoundingClientRect();
  return { n: ks.length, breiten: ks.map((k) => Math.round(k.width * 10) / 10), hoehen: ks.map((k) => Math.round(k.height * 10) / 10), schrift: Number(getComputedStyle(r.querySelector(".ek-titel")).fontSize.replace("px", "")),
    ueber: worte.filter((x) => x.ueber > 0.5), flaeche: rr.height, seitlich: document.documentElement.scrollWidth > innerWidth,
    satz: !!document.querySelector("[data-organizer-satz]"), altStapel: !!document.querySelector("[data-stapel]"), texte: [...r.querySelectorAll(".ek-titel")].map((t) => t.innerText.replace(/\s+/g, " ")) };
});
const spanne = (l) => Math.max(...l) - Math.min(...l);

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const [w, h] of [[2000, 1200], [1280, 800], [360, 740]]) {
    await step(`${w} px: Kacheln gleich groß, kein Wort über der Kante, Schrift ≥ 11 px${w === 360 ? ", Fläche ≤ 30 %" : ""}`, async () => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE" });
      const p = await ctx.newPage(); p.setDefaultTimeout(20000);
      await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await footer(p, "Eingang");
      await p.locator("[data-eingang-kacheln]").waitFor(); await p.waitForTimeout(300);
      const m = await messen(p);
      soll(m.n >= 5 && spanne(m.breiten) <= 1 && spanne(m.hoehen) <= 1, m);
      soll(!m.ueber.length && m.schrift >= 11 && !m.seitlich && !m.satz && !m.altStapel, m);
      if (w === 360) soll(m.flaeche / h <= 0.30, `Fläche ${Math.round(m.flaeche)} px = ${Math.round(m.flaeche / h * 100)} %`);
      // Klaus 10.12. (Foto Handy): was man braucht, muss ohne Scrollen im Bild stehen – die Kacheln ganz im ersten Bildschirm.
      let unten = 0;
      if (w === 360) {
        await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200);
        unten = await p.evaluate(() => Math.round(document.querySelector("[data-eingang-kacheln]").getBoundingClientRect().bottom));
        soll(unten <= h, `Kacheln enden bei ${unten} px – erst nach Scrollen sichtbar`);
        // Gegenprobe: alter Kopf/Ziehfeld (190 px Ziehfeld, Hilfe-Zeile, Überzeile + Absatz) → Kacheln unter der Kante
        const vorher = await p.evaluate(() => { const st = document.createElement("style"); st.id = "gegenprobe-alt"; st.textContent = ".central-drop{min-height:190px!important;flex-direction:column!important;padding:20px 14px!important;border:2px dashed #86a9be!important}.central-drop>svg,.central-drop>strong,.central-drop>span{display:revert!important}.central-intake .eingang-hilfe-link{display:inline-flex!important}.central-intake-title{min-height:330px}"; document.head.append(st); window.scrollTo(0, 0); return Math.round(document.querySelector("[data-eingang-kacheln]").getBoundingClientRect().bottom); });
        await p.evaluate(() => document.getElementById("gegenprobe-alt").remove());
        soll(vorher > h, `Gegenprobe: alter Stand endet bei ${vorher} px`);
        unten = `${unten} px (alter Stand ${vorher} px, rot)`;
      }
      // Foto wie am Gerät: oben auf der Seite, ohne Scrollen (Klaus' Blick).
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); await p.screenshot({ path: `docs/vorschau/eingang-kacheln/eingang-${w}.png` });
      await ctx.close();
      return `${m.n} Kacheln ${m.breiten[0]}×${m.hoehen[0]} px, Schrift ${m.schrift} px, Fläche ${Math.round(m.flaeche)} px (${Math.round(m.flaeche / h * 100)} %)${unten ? `, Kacheln enden bei ${unten}` : ""} – ${m.texte.join(" | ")}`;
    });
  }
  await step("Gegenprobe altes CSS (360 px): Kacheln untereinander, Fläche über 30 %", async () => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: "de-DE" });
    const p = await ctx.newPage();
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await footer(p, "Eingang");
    await p.locator("[data-eingang-kacheln]").waitFor();
    // B5-Regeln entfernen (sie stehen zuletzt in globals.css): alter Stand = eine Spalte, 90 px je Kachel.
    await p.evaluate(() => { for (const s of document.styleSheets) { try { const r = [...s.cssRules]; for (let i = r.length - 1; i >= 0; i--) if (/eingang-kachel|ek-/.test(r[i].cssText)) s.deleteRule(i); } catch { /* fremd */ } } document.querySelector("[data-eingang-kacheln]").classList.remove("eingang-kacheln"); });
    await p.waitForTimeout(200);
    const m = await messen(p);
    await ctx.close();
    return soll(m.flaeche / 740 > 0.30, m.flaeche) && `alter Stand: ${Math.round(m.flaeche)} px = ${Math.round(m.flaeche / 740 * 100)} % – rot wie erwartet`;
  });
  await step("Gegenprobe ohne Schrift-Anpassung (300 px, Schrift 14 px fest): ein Wort steht über der Kante; mit Anpassung keins", async () => {
    const ctx = await browser.newContext({ viewport: { width: 300, height: 740 }, deviceScaleFactor: 1, locale: "de-DE" });
    const p = await ctx.newPage();
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await footer(p, "Eingang");
    await p.locator("[data-eingang-kacheln]").waitFor(); await p.waitForTimeout(300);
    const mit = await messen(p);
    await p.evaluate(() => { const r = document.querySelector("[data-eingang-kacheln]"); delete r.dataset.eng; r.setAttribute("data-probe", ""); for (const t of r.querySelectorAll(".ek-titel")) t.style.setProperty("font-size", "14px", "important"); });
    const ohne = await messen(p);
    await ctx.close();
    soll(!mit.ueber.length && mit.schrift >= 11, mit);
    return soll(ohne.ueber.length > 0, ohne) && `mit Anpassung ${mit.schrift} px ohne Überstand; fest 14 px: „${ohne.ueber[0].w}“ ${ohne.ueber[0].ueber.toFixed(1)} px über der Kante`;
  });

  // Pflichtprobe Parkliste: der erfundene Eintrag liegt VOR dem ersten Start in der alten Datenbank.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  // Der Datei-Organizer ist ein Vollbild-Werkzeug (Klaus 10.12.): erst „‹ Akte“, dann zum Fuß der Akte.
  const zuAkte = async () => { const z = page.locator("[data-organizer-zurueck]"); if (await z.count()) { await z.click(); await page.locator("[data-organizer-seite]").waitFor({ state: "detached", timeout: 10000 }); } };
  await page.goto(new URL("manifest.webmanifest", app.base).href);
  await page.evaluate(() => new Promise((ok, nein) => {
    const r = indexedDB.open("FamilienakteStapel1", 3);
    r.onupgradeneeded = () => { for (const f of ["stapel", "eingang", "eingang-dateien", "uebergaben"]) if (!r.result.objectStoreNames.contains(f)) r.result.createObjectStore(f, { keyPath: "id" }); };
    r.onerror = () => nein(r.error);
    r.onsuccess = () => {
      const pdf = new Blob(["%PDF-1.4\n% erfundenes Blatt\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"], { type: "application/pdf" });
      const foto = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])], { type: "image/jpeg" });
      const t = r.result.transaction("stapel", "readwrite");
      t.objectStore("stapel").put({ id: "park-1", name: "Erfundenes Blatt Parkliste (Ecken prüfen).pdf", sicher: false, grund: "Erfundene Probe", quelle: "foto", groesse: pdf.size, zeit: "2026-12-01T10:00:00.000Z", pdf, originale: [{ blob: foto, name: "Erfundenes-Foto.jpg", typ: "image/jpeg" }], bearbeitung: "gerade gezogen" });
      t.oncomplete = () => { r.result.close(); ok(); }; t.onabort = () => nein(t.error);
    };
  }));
  const parkStand = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction(["stapel", "eingang", "eingang-dateien"]); const s = t.objectStore("stapel").getAll(), e = t.objectStore("eingang").getAll(), d = t.objectStore("eingang-dateien").getAll(); t.oncomplete = () => { r.result.close(); ok({ stapel: s.result.length, eingang: e.result.filter((x) => /Erfundenes Blatt Parkliste/.test(x.file?.name || "")).map((x) => x.file.name), originale: d.result.map((x) => x.scan?.originals?.length || 0).reduce((a, b) => a + b, 0) }); }; }; }));
  // Meldungen mitschreiben, sobald sie erscheinen – außerhalb der Seite (das Prüfgerüst lädt nach dem Anlegen der Beispiele neu).
  const meldungen = [];
  await page.exposeFunction("__meldung", (t) => { if (!meldungen.includes(t)) meldungen.push(t); });
  // Probe: was die Akte in den Organizer legt, im Rahmen mitschreiben (dieselben Datei-Objekte, die der Organizer bekommt).
  await page.addInitScript(() => { const add = DataTransferItemList.prototype.add; DataTransferItemList.prototype.add = function (d, ...rest) { if (d instanceof File) (window.__gelegt = window.__gelegt || []).push(d); return add.call(this, d, ...rest); }; });
  await page.addInitScript(() => { addEventListener("DOMContentLoaded", () => new MutationObserver(() => { for (const t of document.querySelectorAll(".global-activity-text")) window.__meldung(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true })); });
  await step("PFLICHTPROBE: alte Parkliste kommt beim Start einmal sichtbar in den Eingang, mit Original-Foto", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    let st; for (let i = 0; i < 60; i++) { st = await parkStand(); if (st.stapel === 0 && st.eingang.length === 1) break; await page.waitForTimeout(500); }
    soll(st.stapel === 0 && st.eingang.length === 1 && !/Ecken prüfen/.test(st.eingang[0]) && st.originale >= 1, st);
    for (let i = 0; i < 40 && !meldungen.some((m) => /1 Blatt aus dem alten „Stapel scannen“ steht jetzt im Eingang/.test(m)); i++) await page.waitForTimeout(500);
    soll(meldungen.some((m) => /1 Blatt aus dem alten „Stapel scannen“ steht jetzt im Eingang/.test(m)), "Meldung nicht gesehen: " + meldungen.join(" | ").slice(0, 600));
    return `${st.eingang[0]} · Original-Fotos: ${st.originale}`;
  });
  await step("Gegenprobe: Neuladen übernimmt nichts ein zweites Mal", async () => {
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await page.waitForTimeout(2500);
    const st = await parkStand();
    return soll(st.eingang.length === 1, st) && "weiter genau 1 Eintrag";
  });
  await vaultFixture(page);
  await step("Kachel „Datei-Organizer / Stapel prüfen“ öffnet den Organizer", async () => {
    await zuAkte(); await footer(page, "Eingang");
    await page.locator('[data-kachel="organizer"]').click();
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
    return "Organizer offen";
  });
  await step("Ablegen › Fotografieren › Mehrere Seiten: gerade gezogen (ein benannter Balken), dann im Organizer", async () => {
    await zuAkte(); await footer(page, "Eingang");
    const bild = await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const g = c.getContext("2d"); g.fillStyle = "#333"; g.fillRect(0, 0, 900, 1200); g.fillStyle = "#fafafa"; g.fillRect(120, 140, 660, 920); g.fillStyle = "#222"; for (let i = 0; i < 14; i++) g.fillRect(170, 200 + i * 55, 420, 9); return Array.from(new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, "image/png"))).arrayBuffer())); });
    const bild2 = await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const g = c.getContext("2d"); g.fillStyle = "#3a3a3a"; g.fillRect(0, 0, 900, 1200); g.fillStyle = "#fdfdfd"; g.fillRect(140, 160, 620, 880); g.fillStyle = "#111"; g.font = "40px sans-serif"; g.fillText("Zweite Seite", 200, 300); const b = await new Promise((ok) => c.toBlob(ok, "image/png")); return [...new Uint8Array(await b.arrayBuffer())]; });
    await page.evaluate(() => { window.__balken = []; new MutationObserver(() => { for (const b of document.querySelectorAll("[data-hintergrund-vorgang]")) window.__balken.push(b.getAttribute("aria-label")); }).observe(document.body, { subtree: true, childList: true, attributes: true }); });
    await page.locator("[data-ablegen-knopf]").first().click();
    await page.locator('[data-ablegen="foto"]').click();
    await page.locator('[data-ablegen-eingabe="stapel"]').setInputFiles([{ name: "Seite-1.png", mimeType: "image/png", buffer: Buffer.from(bild) }, { name: "Seite-2.png", mimeType: "image/png", buffer: Buffer.from(bild2) }]);
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 120000 });
    const f = page.frameLocator("[data-organizer-rahmen]");
    await f.locator("[data-ordner-pfad]").waitFor({ timeout: 60000 });
    await page.waitForFunction(() => { const fr = document.querySelector("[data-organizer-rahmen]")?.contentDocument; const t = fr?.body?.textContent || ""; return /Seite-1/.test(t) && /Seite-2/.test(t); }, null, { timeout: 60000 }) // DO 0.4.42 zeigt die Zahl nicht mehr in der Ablage – die Namen der Blätter stehen in der Liste
      .catch(async () => soll(false, await page.evaluate(() => { const fr = document.querySelector("[data-organizer-rahmen]")?.contentDocument; return { ablage: fr?.querySelector("[data-ablage]")?.textContent, text: (fr?.body?.textContent || "").slice(0, 300) }; })));
    const balken = [...new Set(await page.evaluate(() => window.__balken))];
    const zweiGleichzeitig = await page.evaluate(() => document.querySelectorAll("[data-hintergrund-vorgang]").length > 1);
    soll(balken.includes("Blätter gerade ziehen") && !zweiGleichzeitig, balken);
    return `Balken: ${balken.join(", ")} · Organizer: Seite-1 und Seite-2 in der Liste`;
  });
  // Klaus 10.12. (HS2): das Original-Foto geht mit – im Organizer nur das PDF, das Original hängt als Begleitdatei daran.
  const eingangOriginale = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction(["eingang", "eingang-dateien"]); const e = t.objectStore("eingang").getAll(), d = t.objectStore("eingang-dateien").getAll(); t.oncomplete = () => { r.result.close(); const orig = new Map(d.result.map((x) => [x.id, x.scan?.originals?.length || 0])); ok(e.result.filter((x) => /^Seite-\d/.test(x.file?.name || "")).map((x) => ({ id: x.id, name: x.file.name, status: x.status, originale: orig.get(x.id) || 0 }))); }; }; }));
  // E5/E6 (HS2 14.12.2026): aus dem Organizer geht nur von dir Bestätigtes in die Akte – direkt, nicht über den Eingang. Die Probe
  // bestätigt die gerade hineingelegten Blätter im Index (wie „von dir“ im Organizer) und übergibt sie über DO_RAHMEN.
  const bestaetigtUebergeben = async (namen) => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    return fr.evaluate((namen) => {
      const dateien = (window.__gelegt || []).filter((f) => namen.some((n) => f.name.startsWith(n)));
      const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-14T08:00:00.000Z", app: "Datei-Organizer Pro", dateien: dateien.map((f) => ({ pfad: `Fotos/${f.name}`, name: f.name, groesse: f.size, pruefstand: "frei", gruende: {}, kategorie: "Sonstiges", schriftstueck: "Brief", sicherheit: { kategorie: "von dir" } })) });
      return window.DO_RAHMEN.uebergeben({ ordner: "Hineingezogene Dateien", index, dateien: dateien.map((f) => ({ pfad: `Fotos/${f.name}`, datei: f })), fehlen: [] });
    }, namen);
  };
  const inAkte = (muster) => page.evaluate(async (muster) => { const f = window.__vaultFixture, h = await f.browserVault(); return (await f.listLocalDocuments(h)).filter((d) => new RegExp(muster).test(d.originalName || "")).map((d) => ({ name: d.originalName, originale: d.scanOriginalCount || 0 })); }, muster);
  await step("Organizer → bestätigt übergeben → direkt in die Akte: das gerade PDF trägt sein Original-Foto (kein eigener Eintrag, nichts im Eingang)", async () => {
    const antwort = await bestaetigtUebergeben(["Seite-1", "Seite-2"]);
    soll(antwort.ok && /2 Dateien werden in die Familienakte abgelegt/.test(antwort.text), antwort);
    let d = []; for (let i = 0; i < 80 && d.length < 2; i++) { d = await inAkte("^Seite-[12]"); if (d.length < 2) await page.waitForTimeout(500); }
    const w = await eingangOriginale();
    soll(d.length === 2 && d.every((x) => x.originale === 1) && !d.some((x) => /\.png$/i.test(x.name)) && !w.some((x) => /^Seite-[12]/.test(x.name) && x.status !== "Übernommen"), { d, w });
    return d.map((x) => `${x.name}: ${x.originale} Original in der Akte`).join(", ");
  });
  await step("Gegenprobe ohne Begleitdatei: das Original fehlt (rot wie erwartet)", async () => {
    await zuAkte(); await footer(page, "Eingang");
    const bild = await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const g = c.getContext("2d"); g.fillStyle = "#444"; g.fillRect(0, 0, 900, 1200); g.fillStyle = "#fafafa"; g.fillRect(100, 120, 700, 960); g.fillStyle = "#222"; for (let i = 0; i < 12; i++) g.fillRect(150, 200 + i * 60, 450, 9); return Array.from(new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, "image/png"))).arrayBuffer())); });
    await page.locator("[data-ablegen-knopf]").first().click();
    await page.locator('[data-ablegen="foto"]').click();
    await page.locator('[data-ablegen-eingabe="stapel"]').setInputFiles([{ name: "Seite-3.png", mimeType: "image/png", buffer: Buffer.from(bild) }]);
    await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 120000 });
    await page.waitForFunction(() => { const fr = document.querySelector("[data-organizer-rahmen]")?.contentWindow; return (fr?.__gelegt || []).some((f) => /^Seite-3/.test(f.name)); }, null, { timeout: 60000 });
    await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase("FamilienakteOrganizerBegleit1"); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
    await bestaetigtUebergeben(["Seite-3"]);
    let d = []; for (let i = 0; i < 80 && !d.length; i++) { d = await inAkte("^Seite-3"); if (!d.length) await page.waitForTimeout(500); }
    soll(d.length === 1 && d[0].originale === 0, d);
    return `${d[0].name}: ohne Begleitdatei 0 Originale`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Estimating resolution/.test(x)); return soll(!e.length, e.join(" | ")) && "keine"; });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Eingang-Kacheln (B5)"));
