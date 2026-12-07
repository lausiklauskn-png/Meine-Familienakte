// Bsp.-Akten (Klaus 11.11.2026, umgestellt 07.12.2026 „Beispiele nur noch in der Demo“): die Knöpfe „+/− Bsp.-Akten“ gibt es nicht mehr;
// vorhandene Beispiele (nur mit Beispiel-Herkunft) nimmt die App immer heraus, wenn sie auftauchen (Laden, Sicherung einlesen). Solange sie da sind (Proben-Schalter),
// trägt jede Beispielakte oben rechts ein rotes Dreieck; eigene Einträge haben keins und bleiben beim Entfernen erhalten.
import { vaultFixture } from "./_vault-fixture.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, footer, collectErrors, beispieleHeraus } from "./_harness.mjs";
async function zurFamilie(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const feld = page.locator(".global-search input");
  await feld.fill(""); await feld.fill("Personen");
  await page.locator(".search-results article", { has: page.locator("strong", { hasText: /^Personen$/ }) }).first().locator("button").first().click();
  await page.locator("#familie-stamm").waitFor();
  await feld.fill("");
}
const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await step("Vorbereitung: eigene Person anlegen (Beispiele bleiben dank Proben-Schalter)", async () => {
    await vaultFixture(page);
    await page.evaluate(async () => { const f = window.__vaultFixture; const h = await f.browserVault(); await f.createLocalFamilyRecord(h, { recordType: "person", data: { displayName: "Eigene Probeperson" }, status: "aktiv", source: "Eigene Eingabe" }); });
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
    return true;
  });
  await step("Hilfe und Startseite: keine Knöpfe „+/− Bsp.-Akten“, kein Hinweiskasten", async () => {
    await footer(page, "Hilfe");
    const r = { akten: await page.locator("[data-bsp-akten]").count(), weg: await page.locator("[data-bsp-weg]").count(), hinweis: await page.locator(".sample-data-notice").count() };
    return soll(r.akten === 0 && r.weg === 0 && r.hinweis === 0, r);
  });
  await step("Personen: Beispielpersonen mit rotem Dreieck oben rechts, eigene Person ohne", async () => {
    await zurFamilie(page);
    const r = await page.evaluate(() => {
      const zeilen = [...document.querySelectorAll("[data-stamm-zeile]")];
      const eigen = zeilen.find((z) => z.getAttribute("data-stamm-zeile") === "Eigene Probeperson");
      const mit = zeilen.filter((z) => z.querySelector("[data-bsp-ecke]"));
      const e = mit[0]?.querySelector("[data-bsp-ecke]"); const zr = mit[0]?.getBoundingClientRect(), er = e?.getBoundingClientRect();
      const farbe = e ? getComputedStyle(e).borderTopColor : "";
      return { zeilen: zeilen.length, mit: mit.length, eigenOhne: Boolean(eigen) && !eigen.querySelector("[data-bsp-ecke]"),
        obenRechts: zr && er ? Math.abs(er.right - zr.right) < 3 && Math.abs(er.top - zr.top) < 3 : false, farbe };
    });
    return soll(r.mit > 0 && r.eigenOhne && r.obenRechts && r.farbe === "rgb(208, 2, 27)", r);
  });
  await step("Dokumente: Beispielunterlagen in der Liste mit Dreieck", async () => {
    await footer(page, "Dokumentenbibliothek");
    await page.waitForSelector("[data-bibliothek-zeile]", { timeout: 20000 }).catch(() => {});
    const r = await page.evaluate(() => ({ zeilen: document.querySelectorAll("[data-bibliothek-zeile]").length, mit: document.querySelectorAll("[data-bibliothek-zeile] [data-bsp-ecke]").length }));
    return soll(r.zeilen > 0 && r.mit > 0, r);
  });
  // Klaus 11.11.: das Backup lässt Bsp.-Akten weg – die Vorlage steckt in der App.
  await step("Backup mit Bsp.-Akten in der Akte: Register und Dateien ohne Beispiele, eigene Person dabei", async () => {
    await vaultFixture(page);
    const r = await page.evaluate(async () => {
      const f = window.__vaultFixture; const quelle = await f.browserVault();
      const ziel = await (await navigator.storage.getDirectory()).getDirectoryHandle("bsp-sicherung-" + Date.now(), { create: true });
      const daten = await f.readLocalVaultData(quelle);
      const ohne = f.beispielIdsVon(daten);
      const res = await f.writeFullFamilyBackup({ destination: ziel, source: quelle, appVersion: "probe", passwort: null, ohne });
      const ordner = await ziel.getDirectoryHandle(res.folderName);
      const reg = JSON.parse(await (await (await ordner.getFileHandle("Familienakte_Register.json")).getFile()).text());
      const bspDok = reg.documents.filter((d) => d.notes?.startsWith("Beispieldaten – frei erfunden")).length;
      const bspEin = reg.records.filter((x) => x.source === "Beispieldaten – frei erfunden").length;
      const eigen = reg.records.some((x) => x.data?.displayName === "Eigene Probeperson");
      return { ausgelassen: res.ausgelassen, bspDok, bspEin, eigen, dateien: res.manifest.files.length, pfade: res.manifest.files.map((x) => x.path), vorherBsp: ohne.size };
    });
    return soll(r.ausgelassen > 10 && r.bspDok === 0 && r.bspEin === 0 && r.eigen && r.dateien === 0 && r.vorherBsp > 10, r);
  });
  await step("Beim Laden einer echten Akte werden Beispiele einmal herausgenommen: Hinweis, eigene Person bleibt, keine Dreiecke", async () => {
    await beispieleHeraus(page);
    await zurFamilie(page);
    const r = await page.evaluate(() => ({ namen: [...document.querySelectorAll("[data-stamm-zeile]")].map((z) => z.getAttribute("data-stamm-zeile")), ecken: document.querySelectorAll("[data-bsp-ecke]").length }));
    return soll(r.namen.includes("Eigene Probeperson") && r.namen.length === 1 && r.ecken === 0 && await page.locator(".sample-data-notice").count() === 0, r);
  });
  await step("Auch später hereingekommene Beispiele (z. B. aus einer eingelesenen Sicherung) werden wieder herausgenommen; Eigenes bleibt", async () => {
    await vaultFixture(page);
    await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
    await page.waitForFunction(() => !/Alle Daten sind Beispieldaten/.test(document.querySelector(".footer-meta")?.textContent || "x"), null, { timeout: 60000 });
    await vaultFixture(page);
    const r = await page.evaluate(async () => { const f = window.__vaultFixture; const d = await f.readLocalVaultData(await f.browserVault()); return { bsp: d.documents.filter((x) => x.notes?.startsWith("Beispieldaten – frei erfunden")).length + d.records.filter((x) => x.source === "Beispieldaten – frei erfunden").length, eigen: d.records.some((x) => x.data?.displayName === "Eigene Probeperson") }; });
    return soll(r.bsp === 0 && r.eigen, r);
  });
  await step("Keine Seitenfehler", async () => soll(errors.length === 0, errors));
} finally { await browser.close(); await app.stop(); }
summary("Bsp.-Akten");
