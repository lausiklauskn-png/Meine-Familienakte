// 2.28.142 (Gerätetest 2.28.141: Übergabe von 557 Dateien stand nach über 4 Minuten auf „0 von 557 Dateien vorbereitet“).
// 1. Die Brücke reicht die Ordnerliste der App durch, ohne die neue Änderungszeit (sonst finge ein angefangener Lauf nach dem Update von vorn an).
// 3. (HS-WPP) Zwei verschiedene Dateien mit gleichem Namen und gleicher Größe landen beide in der Akte.
// 2. 557 (in der CI 200) bestätigte, erfundene Briefe aus 40er-Stapeln gehen in EINER Übergabe in die Akte: jede Datei bekommt ihre Antwort, danach liegen genau so viele
//    Unterlagen in der Akte, jede einmal, und unterwegs meldet sich Datei für Datei (vorher alle erst am Ende). Die Abfragen in Android zählt tools/native/test-ordner-saf.mjs.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const N = Number(process.env.ORGANIZER_N || (process.env.CI ? 200 : 557)); // in der CI 200 (Zeit); mit 557 örtlich geprüft
const uebergeben = (fr, N, wort0 = "Stapel") => fr.evaluate(async ({ N, wort0 }) => {
  const wort = (n) => { let s = "", x = (n + wort0.length * 1000) * 7919 + 13; for (let i = 0; i < 7; i++) { s += "bdfgklmnprst"[x % 12] + "aeiou"[(x >> 3) % 5]; x = (x * 31 + 17) % 99991; } return s; };
  const dateien = [], eintraege = [];
  for (let i = 0; i < N; i++) {
    const st = Math.floor(i / 40) + 1, name = `${wort0} ${st} – Brief ${(i % 40) + 1} von 40.txt`;
    const text = `Muster Versorgung ${wort(i)} GmbH\nErfundener Brief Nummer ${i + 1}\n${Array.from({ length: 30 }, (_, k) => wort(i * 100 + k)).join(" ")}\nMit freundlichen Grüßen`;
    const f = new File([text], name, { type: "text/plain", lastModified: 1 });
    dateien.push({ pfad: name, datei: f, text });
    eintraege.push({ pfad: name, name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Wohnen & Energie", schriftstueck: "Schreiben", absender: `Muster ${wort(i)}`,
      datum: `20${String(10 + (i % 15)).padStart(2, "0")}-03-${String(1 + (i % 28)).padStart(2, "0")}`, dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] }, herkunft: { datei: `${wort0} ${st}.pdf`, groesse: 1000 + st, seiten: [i % 40 + 1] } });
  }
  return window.DO_RAHMEN.uebergeben({ ordner: "Scans", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-24T08:00:00.000Z", dateien: eintraege, lernregeln: [], verlauf: [] }), dateien, fehlen: [] });
}, { N, wort0 });
const app = await startApp(); const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));

  await step("Brücke: Ordnerliste der Android-App kommt ganz an, ohne Änderungszeit; in der Windows-App bleibt sie", async () => {
    const r = await fr.evaluate(async () => {
      const p = { ordnerListe: async () => ({ eintraege: [{ name: "Brief.pdf", art: "datei", groesse: 7, geaendert: 1765000000000 }] }), ordnerWaehlen: async () => ({}) };
      const oben = window.top, vorher = oben.Capacitor, aus = {};
      for (const art of ["android", "windows"]) { oben.Capacitor = { getPlatform: () => art }; aus[art] = (await window.FamilienakteOrganizer.ordnerAdapter(p).ordnerListe({ token: "t", pfad: "" })).eintraege[0]; }
      oben.Capacitor = vorher; return aus;
    });
    return soll(r.android.name === "Brief.pdf" && r.android.groesse === 7 && !("geaendert" in r.android) && r.windows.geaendert === 1765000000000, r) && "Name, Art, Größe gleich";
  });
  await step(`${N} bestätigte Briefe in einer Übergabe: alle abgelegt, danach genau ${N} Unterlagen, jede einmal`, async () => {
    const t0 = Date.now();
    await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push({ ...e.detail, t: Date.now() })); });
    const antwort = await uebergeben(fr, N);
    const angenommen = Date.now() - t0;
    soll(antwort.ok && antwort.je.length === N && antwort.je.every((x) => x.stand === "angenommen"), { ok: antwort.ok, text: antwort.text, je: antwort.je?.length });
    let b = [], still = 0;
    for (let vorher = -1; b.length < N && still < 120; ) { await page.waitForTimeout(1000); b = await fr.evaluate(() => window.__briefe); still = b.length === vorher ? still + 1 : 0; vorher = b.length; }
    const dauer = Math.round((Date.now() - t0) / 1000);
    soll(b.length === N && b.every((x) => x.stand === "abgelegt" && x.ziel === "familienakte") && new Set(b.map((x) => x.pfad)).size === N, { antworten: b.length, dauer, schlecht: b.filter((x) => x.stand !== "abgelegt").slice(0, 3) });
    await page.waitForFunction((n) => (document.querySelector("[data-organizer-meldung]")?.textContent || "").includes(`${n} von ${n} in der Familienakte abgelegt`), N);
    const d = await page.evaluate(async () => { const f = window.__vaultFixture; const x = await f.readLocalVaultData(await f.browserVault()); return x.documents.filter((y) => !y.aussortiert && /^Stapel \d+ – Brief/.test(y.originalName)).map((y) => y.originalName); });
    soll(d.length === N && new Set(d).size === N, { unterlagen: d.length, verschieden: new Set(d).size });
    // Rückmeldung unterwegs: die erste Datei meldet sich früh, danach laufend (nicht alle auf einmal am Ende)
    const erste = (b[0].t - t0) / 1000, mitte = (b[Math.floor(N / 2)].t - b[0].t) / 1000, ende = (b[N - 1].t - b[0].t) / 1000;
    soll(erste < dauer / 2 && mitte > ende / 10, { erste, mitte, ende });
    return `angenommen nach ${(angenommen / 1000).toFixed(1)} s, erste Datei nach ${erste.toFixed(0)} s, alle nach ${dauer} s, ${d.length} Unterlagen`;
  });
  await step("Gegenprobe bis 2.28.141 (__briefAmEndeAlt): 30 Dateien, alle Meldungen erst am Ende – die Zeile stand auf 0", async () => {
    await page.evaluate(() => { window.__briefAmEndeAlt = true; });
    await fr.evaluate(() => { window.__briefe = []; }); const t0 = Date.now(); await uebergeben(fr, 30, "Gegenprobe");
    let b = []; for (let i = 0; i < 90 && b.length < 30; i++) { await page.waitForTimeout(500); b = await fr.evaluate(() => window.__briefe); }
    const spanne = b.length ? b.at(-1).t - b[0].t : -1, warten = b.length ? b[0].t - t0 : -1;
    return soll(b.length === 30 && spanne < warten / 5, { n: b.length, spanne, warten }) && `${warten} ms ohne Meldung, dann alle 30 in ${spanne} ms`;
  });
  // HS-WPP 24.12.: drei Verlustwege aus der Privaten Akte – hier an der Übergabe aus dem Organizer.
  const zwei = async (alt, name) => {
    await page.evaluate((a) => { window.__briefAmEndeAlt = false; window.__nameGroesseAlt = a; window.__textAlleinAlt = a; }, alt); // seit 2.28.144 steht die alte Regel „Name + Größe“ hinter __textAlleinAlt
    await fr.evaluate(() => { window.__briefe = []; });
    for (const t of [`Muster Kasse: Erfundener Bescheid A${alt ? 1 : 2} über 12 Euro.`, `Muster Kasse: Erfundener Bescheid B${alt ? 1 : 2} über 19 Euro.`]) {
      await fr.evaluate(async ({ t, name }) => {
        const f = new File([t], name, { type: "text/plain", lastModified: 1 });
        const e = { pfad: name, name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Wohnen & Energie", schriftstueck: "Bescheid", absender: "Muster Kasse", datum: "2020-01-02", dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] } };
        await window.DO_RAHMEN.uebergeben({ ordner: "Scans", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-24T08:00:00.000Z", dateien: [e], lernregeln: [], verlauf: [] }), dateien: [{ pfad: name, datei: f, text: t }], fehlen: [] });
      }, { t, name });
      const soviel = await fr.evaluate(() => window.__briefe.length); for (let i = 0; i < 60 && (await fr.evaluate(() => window.__briefe.length)) <= Math.max(0, soviel - 1); i++) await page.waitForTimeout(250);
      await page.waitForTimeout(600);
    }
    const b = await fr.evaluate(() => window.__briefe);
    const d = await page.evaluate(async (n) => { const f = window.__vaultFixture; const x = await f.readLocalVaultData(await f.browserVault()); return x.documents.filter((y) => y.originalName === n).map((y) => ({ groesse: y.sizeBytes, pruefsumme: y.checksum })); }, name);
    return { b: b.map((x) => `${x.stand}: ${x.text}`), d };
  };
  await step("Zwei verschiedene Dateien, gleicher Name und gleiche Größe, nacheinander übergeben: beide liegen in der Akte", async () => {
    const r = await zwei(false, "Bescheid.txt");
    return soll(r.d.length === 2 && r.d[0].groesse === r.d[1].groesse && r.d[0].pruefsumme !== r.d[1].pruefsumme && r.b.length === 2 && r.b.every((x) => /^abgelegt: Liegt in der Familienakte/.test(x)), r) && "2 Unterlagen, 2 Inhalte";
  });
  await step("Gegenprobe bis 2.28.141 (__nameGroesseAlt): die zweite galt als „schon in der Akte“ und wäre verloren", async () => {
    const r = await zwei(true, "Bescheid alt.txt"); await page.evaluate(() => { window.__nameGroesseAlt = false; window.__textAlleinAlt = false; });
    return soll(r.d.length === 1 && r.b.length === 2 && r.b.some((x) => /Lag schon in der Familienakte/.test(x)), r) && "1 Unterlage, Meldung „lag schon in der Akte“";
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: 557 Dateien in einer Übergabe (2.28.142)"));
