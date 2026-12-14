// Paket 119 Punkt 1 (HS2/Klaus 14.12.2026, Tablet: „Ordner wählen“ ließ nur einzelne Dateien zu): EIN Baustein `ordnerWaehlen`
// (stapel-werkzeug/ordner-waehlen.ts) an jeder Stelle mit Ordner-Upload. In der App (Android/Windows) die echte Ordnerwahl über das
// Ordner-Plugin der Akte (hier gestellt), im Browser die Ordnerwahl des Browsers. Je Stelle: Ordner mit 2 PDFs + Unterordner mit
// 1 PDF (+ versteckte Datei) = 3 Dateien. Gegenprobe: Einzeldatei-Wahl unverändert. Alle Inhalte erfunden.
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail, menuEintrag } from "./_harness.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

// Gestelltes Ordner-Plugin (FamilyFolders) mit Unterordner; zählt, wie oft die Ordnerwahl des Geräts aufging.
const nativStellen = () => {
  const pdf = (t) => `%PDF-1.4\n% ${t}\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n`;
  const baum = { "": [["Brief A.pdf", pdf("Erfundener Brief A")], ["Brief B.pdf", pdf("Erfundener Brief B")], ["Unter", null], [".versteckt.pdf", pdf("x")]], "Unter": [["Brief C.pdf", pdf("Erfundener Brief C")]] };
  const datei = (pfad) => { const teile = pfad.split("/"); const name = teile.pop(); return (baum[teile.join("/")] || []).find(([n]) => n === name); };
  const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
  window.__ordnerWahl = 0;
  const ff = {
    ordnerWaehlen: async () => { window.__ordnerWahl++; return { token: "t1", name: "Scans-Probe" }; },
    ordnerListe: async ({ pfad }) => ({ eintraege: (baum[pfad || ""] || []).map(([name, t]) => t === null ? { name, art: "ordner", groesse: 0 } : { name, art: "datei", groesse: new TextEncoder().encode(t).length }) }),
    dateiInfo: async ({ pfad }) => { if (baum[pfad]) return { art: "ordner", groesse: 0 }; const d = datei(pfad); if (!d) throw Object.assign(new Error("nicht gefunden"), { code: "NotFoundError" }); return { art: "datei", groesse: new TextEncoder().encode(d[1]).length }; },
    dateiLesen: async ({ pfad, offset, laenge }) => ({ data: b64(datei(pfad)[1].slice(offset, offset + laenge)) }),
    ordnerAnlegen: async () => ({}), eigeneDateiEntfernen: async () => ({}), dateiBeginn: async () => ({ id: "x" }), dateiAnhaengen: async () => ({ size: 0 }), dateiFertig: async () => ({ size: 0, sha256: "" }), dateiVerwerfen: async () => ({}),
  };
  window.Capacitor = { ...(window.Capacitor || {}), isNativePlatform: () => true, getPlatform: () => "android", Plugins: { ...(window.Capacitor?.Plugins || {}), FamilyFolders: ff } };
};
const eingang = (page, db = "FamilienakteStapel1") => page.evaluate((db) => new Promise((ok) => { const r = indexedDB.open(db); r.onsuccess = () => { if (!r.result.objectStoreNames.contains("eingang")) { r.result.close(); ok([]); return; } const t = r.result.transaction("eingang"); const q = t.objectStore("eingang").getAll(); t.oncomplete = () => { r.result.close(); ok(q.result.map((x) => x.file?.name || "")); }; }; r.onerror = () => ok([]); }), db);
const warteEingang = async (page, muster, n, db) => { let w = []; for (let i = 0; i < 60; i++) { w = (await eingang(page, db)).filter((x) => muster.test(x)); if (w.length >= n) break; await page.waitForTimeout(250); } return w; };

const app = await startApp();
const browser = await launchBrowser();
try {
  // ---- App (Android gestellt) ----
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.evaluate(nativStellen);

  await step("Ablegen › Ordner (App): echte Ordnerwahl, 2 PDFs + Unterordner mit 1 PDF = 3 im Eingang, versteckte Datei nicht", async () => {
    await page.locator("[data-ablegen-knopf]").first().click();
    await page.locator('[data-ablegen="ordner"]').click();
    const w = await warteEingang(page, /^Brief [ABC]\.pdf$/, 3);
    const wahl = await page.evaluate(() => window.__ordnerWahl);
    soll(w.length === 3 && wahl === 1 && !(await eingang(page)).some((x) => /versteckt/.test(x)), { w, wahl });
    return w.sort().join(", ");
  });
  await step("Gegenprobe: Ablegen › Dateien wählen bleibt die Einzelauswahl (1 Datei, keine Ordnerwahl)", async () => {
    await page.locator("[data-ablegen-knopf]").first().click();
    await page.locator('[data-ablegen-eingabe="dateien"]').setInputFiles({ name: "Einzeln Probe.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundene Einzeldatei.") });
    const w = await warteEingang(page, /^Einzeln Probe\.txt$/, 1);
    return soll(w.length === 1 && await page.evaluate(() => window.__ordnerWahl) === 1, w) && "1 Datei, Ordnerwahl nicht aufgegangen";
  });
  await step("Stapel prüfen › Ordner wählen (App): 3 PDFs aus Ordner und Unterordner", async () => {
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.locator("[data-stapel-ordner-waehlen]").click();
    await page.locator("[data-stapel-hinweis]", { hasText: "übernommen" }).waitFor({ timeout: 20000 });
    const h = await page.locator("[data-stapel-hinweis]").innerText();
    soll(/^3 PDFs aus „Scans-Probe“/.test(h) && await page.evaluate(() => window.__ordnerWahl) === 2, h);
    await page.locator("[data-stapel-schliessen]").click();
    return h;
  });
  // Paket 119 Punkt 2: „Trennblatt drucken“ – Android-Druckweg (FamilienakteDruck, gestellt); ohne Druckweg nie still.
  await step("Trennblatt drucken (App): geht an Androids Druckdienst als PDF, Hinweis im Fenster", async () => {
    await page.evaluate(() => { window.__druck = []; window.Capacitor.Plugins.FamilienakteDruck = { dateiStueck: async () => {}, datei: async (a) => { window.__druck.push(a); return {}; }, einstellungen: async () => ({}) }; });
    await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await page.locator("[data-trennblatt-drucken]").click();
    await page.locator("[data-stapel-hinweis]", { hasText: "Druckdialog geöffnet" }).waitFor({ timeout: 15000 });
    const d = await page.evaluate(() => window.__druck);
    return soll(d.length === 1 && d[0].mime === "application/pdf" && /\.pdf$/i.test(d[0].name), d) && `an den Druckdienst: ${d[0].name}`;
  });
  await step("Gegenprobe: Druckweg schlägt fehl → Trennblatt als PDF teilen statt still nichts", async () => {
    await page.evaluate(() => { window.__geteilt = []; window.Capacitor.Plugins.FamilienakteDruck.datei = async () => { throw new Error("kein Drucker"); }; window.Capacitor.Plugins.FamilienakteShare = { ...(window.Capacitor.Plugins.FamilienakteShare || {}), teilenStueck: async () => ({}), teilenFertig: async (a) => { window.__geteilt.push(a); return { geteilt: true }; } }; });
    await page.locator("[data-trennblatt-drucken]").click();
    await page.locator("[data-stapel-hinweis]", { hasText: "Drucken ging hier nicht" }).waitFor({ timeout: 15000 });
    const h = await page.locator("[data-stapel-hinweis]").innerText();
    await page.locator("[data-stapel-schliessen]").click();
    return h;
  });
  await step("Pseudo › Ordner (App): echte Ordnerwahl, 3 Zeilen", async () => {
    await page.locator("[data-pseudo-knopf]").dispatchEvent("click");
    await page.locator("[data-pseudo-fenster]").waitFor();
    await page.locator('[data-pseudo-reiter="hin"]').click().catch(() => {});
    await page.locator("[data-pseudo-ordner]").dispatchEvent("click");
    let n = 0; for (let i = 0; i < 60 && n < 3; i++) { n = await page.locator("[data-pseudo-stueck]").count(); if (n < 3) await page.waitForTimeout(250); }
    return soll(n === 3 && await page.evaluate(() => window.__ordnerWahl) === 3, { n }) && `${n} Zeilen`;
  });
  // HS2 14.12.: auch das Hochladen-Fenster („Ganzen Ordner wählen“) mit Probe – geöffnet über „Unterlage“ an einem Vorgang (Beispielfamilie)
  const dp = await (await browser.newContext(DESKTOP)).newPage(); dp.setDefaultTimeout(20000);
  await dp.goto(`${app.base}?demo=1`, { waitUntil: "networkidle" }); await ready(dp);
  await dp.evaluate(nativStellen);
  await step("Hochladen-Fenster › Ganzen Ordner wählen (App): echte Ordnerwahl, 3 Dateien samt Unterordner in den Eingang", async () => {
    await menuEintrag(dp, "Vorgänge"); await dp.locator("#cockpit-cases").waitFor();
    await dp.locator("[data-vorgang-zeile] [data-cockpit-eintrag]").first().click(); await dp.locator("#cockpit-dossier").waitFor();
    await dp.click('[data-vorgang-werkzeug="unterlage"]');
    await dp.click("[data-upload-ordner]");
    const w = await warteEingang(dp, /^Brief [ABC]\.pdf$/, 3, "Familienakte-Demo-v1:FamilienakteStapel1");
    const wahl = await dp.evaluate(() => window.__ordnerWahl);
    return soll(w.length === 3 && wahl === 1, { w, wahl }) && `${w.sort().join(", ")} · Ordnerwahl des Geräts 1×`;
  });
  await step("Keine Seitenfehler (App)", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")) && "keine"; });

  // ---- Browser (Windows-Browser/PWA): Ordnerwahl des Browsers, derselbe Baustein liest Pfade samt Unterordner ----
  const ordner = mkdtempSync(join(tmpdir(), "fa-ordnerwahl-"));
  const scans = join(ordner, "Scans-Probe"); mkdirSync(join(scans, "Unter"), { recursive: true });
  writeFileSync(join(scans, "Brief D.pdf"), "%PDF-1.4\n% Erfundener Brief D\n%%EOF\n"); writeFileSync(join(scans, "Brief E.pdf"), "%PDF-1.4\n% Erfundener Brief E\n%%EOF\n");
  writeFileSync(join(scans, "Unter", "Brief F.pdf"), "%PDF-1.4\n% Erfundener Brief F\n%%EOF\n"); writeFileSync(join(scans, ".versteckt.pdf"), "x");
  const bp = await (await browser.newContext(DESKTOP)).newPage(); bp.setDefaultTimeout(20000);
  const berrors = collectErrors(bp);
  await bp.goto(app.base, { waitUntil: "networkidle" }); await ready(bp);
  await step("Gegenprobe Browser: Ablegen › Ordner nimmt die Ordnerwahl des Browsers – 3 Dateien samt Unterordner", async () => {
    await bp.locator("[data-ablegen-eingabe=\"ordner\"]").setInputFiles(scans);
    const w = await warteEingang(bp, /^Brief [DEF]\.pdf$/, 3);
    return soll(w.length === 3 && !(await eingang(bp)).some((x) => /versteckt/.test(x)), w) && w.sort().join(", ");
  });
  await step("Gegenprobe Browser: Stapel prüfen › Ordner – 3 PDFs", async () => {
    await bp.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen")));
    await bp.locator("[data-stapel-ordner]").setInputFiles(scans);
    let n = 0; for (let i = 0; i < 40 && n < 3; i++) { n = await bp.locator("[data-stapel-schritt=\"waehlen\"] .stapel-liste li").count(); if (n < 3) await bp.waitForTimeout(250); }
    return soll(n >= 3, n) && `${n} Einträge in ① Wählen`;
  });
  await step("Keine Seitenfehler (Browser)", async () => { const e = berrors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")) && "keine"; });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Ordnerwahl (Paket 119)"));
