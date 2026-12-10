// B3 (HS2 10.12.2026): der Datei-Organizer als Klon in der Familienakte (public/apps/organizer/, Brücke fa-organizer-bruecke.js).
// Geprüft: eigener Speicher (nicht „DateiOrganizer1“), kein Service Worker, Lesekern aus public/lesekern, Capacitor des
// Hauptfensters geliehen (Gegenprobe ohne: Browser-Auswahl), Ordner-„Zuletzt“ über ordnerMerken/ordnerOeffnen der Akte
// (merken → wieder → vergessen; Gegenprobe ohne Adapter: kein „Zuletzt“), Übergabe in den Eingang mit Sortierung aus
// Unterordnern, 300 Dateien. Ordnerzugriff gestellt, alle Dateien erfunden.
import { statSync, readdirSync } from "node:fs";
import { join } from "node:path";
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
    dateiBeginn: async () => ({ id: "x" }), dateiAnhaengen: async () => ({ size: 0 }), dateiFertig: async () => ({ size: 0, sha256: "" }),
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
    await page.locator("[data-ablegen-knopf]").click();
    await page.locator('[data-ablegen="organizer"]').click();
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
  await step("Übergabe: Dateien aus Unterordnern in den Eingang, Bestätigtes wird abgelegt, Antwort an den Organizer", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const antwort = await fr.evaluate(async () => {
      const a = new File(["Erfundene Police der Beispielversicherung, Vertrag 12."], "Police Probe.txt", { type: "text/plain" });
      const b = new File(["Erfundener Zettel ohne Zuordnung."], "Zettel Probe.txt", { type: "text/plain" });
      const e = (pfad, f, mehr) => ({ pfad, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: {}, gruende: {}, ...mehr });
      const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-10T08:00:00.000Z", app: "Datei-Organizer Pro", dateien: [
        e("Versicherung/Police Probe.txt", a, { kategorie: "Versicherungen", schriftstueck: "Police", sicherheit: { kategorie: "von dir" } }),
        e("Rest/Zettel Probe.txt", b, { kategorie: "Versicherungen", sicherheit: { kategorie: "bitte prüfen" } })] });
      return window.DO_RAHMEN.uebergeben({ ordner: "Scans-Probe", index, dateien: [{ pfad: "Versicherung/Police Probe.txt", datei: a }, { pfad: "Rest/Zettel Probe.txt", datei: b }], fehlen: [] });
    });
    soll(antwort.ok && /2 Dateien sind im Eingang/.test(antwort.text), antwort);
    const lies = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction("eingang"); const q = t.objectStore("eingang").getAll(); t.oncomplete = () => { r.result.close(); ok(q.result.map((x) => ({ name: x.file?.name, status: x.status, v: x.uebergabeVorschlag?.lebensbereich || null }))); }; }; }));
    let w = [];
    for (let i = 0; i < 80; i++) { w = await lies(); if (w.find((x) => x.name === "Police Probe.txt")?.status === "Übernommen") break; await page.waitForTimeout(500); }
    const p = w.find((x) => x.name === "Police Probe.txt"), z = w.find((x) => x.name === "Zettel Probe.txt");
    soll(p?.status === "Übernommen" && z && z.status !== "Übernommen" && !w.some((x) => /organizer-index/.test(x.name || "")), w);
    return `${antwort.text} | Police: ${p.status}, Zettel: ${z.status}`;
  });
  await step("300 Dateien auf einmal: alle im Eingang", async () => {
    const fr = page.frames().find((x) => /apps\/organizer\//.test(x.url()));
    const t0 = Date.now();
    const antwort = await fr.evaluate(async () => {
      const dateien = Array.from({ length: 300 }, (_, i) => ({ pfad: `Stapel/Blatt ${String(i + 1).padStart(3, "0")}.txt`, datei: new File([`Erfundenes Blatt Nummer ${i + 1} ohne Inhalt von Belang.`], `Blatt ${String(i + 1).padStart(3, "0")}.txt`, { type: "text/plain" }) }));
      return window.DO_RAHMEN.uebergeben({ ordner: "Masse", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [] }), dateien, fehlen: [] });
    });
    soll(antwort.ok && /300 Dateien/.test(antwort.text), antwort);
    const n = await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction("eingang"); const q = t.objectStore("eingang").getAll(); t.oncomplete = () => { r.result.close(); ok(q.result.filter((x) => /^Blatt \d{3}\.txt$/.test(x.file?.name || "")).length); }; }; }));
    soll(n === 300, n);
    return `300 von 300 im Eingang (${Date.now() - t0} ms bis zur Antwort)`;
  });
  await step("Paketgröße des Klons", async () => {
    const summe = (d) => readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? summe(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
    const mb = summe("dist/apps/organizer") / 1048576;
    soll(mb > 5 && mb < 40, mb);
    return `${mb.toFixed(1)} MB (ohne Discovery, Lesekern aus der Akte)`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")) && "keine"; });

  // Gegenproben in eigenem Fenster
  const ctx2 = await browser.newContext(DESKTOP);
  const p2 = await ctx2.newPage(); p2.setDefaultTimeout(20000);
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
    return soll(await f.locator("[data-nativ-ordner]").count() === 0 && await f.locator("[data-pc-ordner]").count() === 1, "App-Ordnerweg ohne Capacitor") && "„Ordner am PC“ (Browser)";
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
