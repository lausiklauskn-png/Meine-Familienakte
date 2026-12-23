// 2.28.136 (HS5 22.12.2026, Datenverlust): Bausteine aus Workflow PDF Pro im Klon (public/apps/wfpdf-pro/schreiben.js, Brücke Abschnitt 3a).
// a) Tipp-Brücke: entstehen die Seiten neu (Drehen, geteilter Bildschirm, Zoom), bleibt das Feld, in dem getippt wird, samt Schreibstelle – kein Zeichen fehlt.
// b) Entwurf: ersetzt ein Baustein die PDF mit DB.put("files"), zählt das als Eingabe (Rückfrage, Entwurf).
//   node tests/ui/workflow-pdf-tippen-136.test.mjs     → grün
//   GEGEN=1 …                                           → Stand 2.28.135 (ohne schreiben.js, put zählt nicht) – ROT
import { readFileSync } from "node:fs";
import path from "node:path";
import { startApp, launchBrowser, step, soll, check, summary, collectErrors, ROOT } from "./_harness.mjs";
import { ausfuellen, felderSetzen } from "./_wfpdf.mjs";
const GEGEN = process.env.GEGEN === "1", PDF = readFileSync(path.join(ROOT, "tests/testdateien/Garantiebeleg_Waschautomat_Lavorix.pdf")).toString("base64");
const app = await startApp(), browser = await launchBrowser();
try {
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: "block" })).newPage(), errors = collectErrors(page); page.setDefaultTimeout(15000);
  if (GEGEN) {
    await page.route("**/wfpdf-pro/schreiben.js", (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
    await page.route("**/fa-wfpdf-bruecke.js*", async (r) => { const t = await (await r.fetch()).text(); await r.fulfill({ contentType: "text/javascript", body: t.replace('if (name === "files") entwurf.dateien(obj.id);', "") }); });
  }
  await page.goto(app.base);
  await page.evaluate(() => { document.body.innerHTML = ""; const f = document.createElement("iframe"); f.src = "apps/workflow-pdf/index.html?akte=1"; f.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;border:0"; window.__bereit = new Promise((ok) => addEventListener("message", (e) => { if (e.data?.typ === "fa-wfpdf-bereit") ok(); })); document.body.append(f); });
  await page.evaluate(() => window.__bereit);
  const klon = page.frames().find((f) => f.url().includes("/apps/workflow-pdf/"));
  if (!GEGEN) check(await klon.evaluate(() => ["WPPCursorMerken", "WPPDocAendern", "WPPDateiFolge", "WPPDocNeuOeffnen"].every((k) => typeof window[k] === "function")), "die Bausteine stehen bereit, sobald der Arbeitsraum sich meldet");
  // Unterlage an den Arbeitsraum binden wie app/workflow-pdf-seite.tsx
  await page.evaluate(async (b64) => {
    const b = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), f = new File([b], "Erfundener Beleg.pdf", { type: "application/pdf" });
    const checksum = [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const fertig = new Promise((ok, nein) => addEventListener("message", (e) => { if (e.data?.typ === "fa-wfpdf-geoeffnet") (e.data.ok ? ok : nein)(); }));
    document.querySelector("iframe").contentWindow.postMessage({ typ: "fa-wfpdf-oeffnen", id: "probe", dateien: [f], entwurf: false, bindung: { sitzung: "s1", vaultId: "v1", dokumentId: "d1", checksum, storedPath: "x" } }, location.origin); await fertig;
  }, PDF);
  await klon.locator("#sc-ed.on").waitFor();
  await step("angesehen: kein Entwurf offen", () => klon.evaluate(() => window.FA_BRUECKE.entwurf.offen() === false));
  await step("ersetzt ein Baustein die PDF, ist das eine Eingabe: Entwurf liegt auf dem Gerät", async () => {
    await klon.evaluate(async () => { const id = window.__wfpdf.S.doc.id, b = await window.WFP.DB.getFile(id); await window.WFP.DB.put("files", { id, bytes: b }); }); await page.waitForTimeout(400);
    soll(await klon.evaluate(() => window.FA_BRUECKE.entwurf.offen()), "gilt nicht als Eingabe");
    return page.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open("FamilienakteWfpdfEntwurf1", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const q = db.transaction("dateien").objectStore("dateien").get("v1|d1"); q.onsuccess = () => { db.close(); ok(!!q.result?.files?.length); }; }); });
  });
  await klon.waitForFunction(() => document.querySelector("#seiten canvas")?.width > 100);
  await felderSetzen(klon); await klon.locator('[data-t="text"]').click(); await klon.locator("#seiten .lage").first().click({ position: { x: 180, y: 240 } });
  await klon.waitForFunction(() => document.activeElement?.id === "eigLabel"); await ausfuellen(klon);
  const feld = klon.locator("#seiten .feld input, #seiten .feld textarea").first(), wert = () => klon.evaluate(() => window.__wfpdf.S.doc.fields[0].value);
  // Seit Kern 1.2.8 bleiben beim Drehen die Seiten stehen und bekommen nur neue Maße; neu gebaut werden sie, wenn das Dokument aufgefrischt wird
  // (Texterkennung, Seiten geändert). Beide Wege: mitten im Tippen, kein Zeichen fehlt.
  const drehen = async (breite, hoehe) => { const v = await klon.evaluate(() => document.querySelector("#seiten .seite").offsetWidth); await page.setViewportSize({ width: breite, height: hoehe }); await klon.waitForFunction((v) => document.querySelector("#seiten .seite").offsetWidth !== v, v); };
  const neuBauen = async () => { await klon.evaluate(() => { document.querySelector("#seiten .seite").__alt = true; void (window.WPPDocNeuOeffnen || ((id) => window.__wfpdf.oeffneDok(id, null, { auffrischen: true })))(window.__wfpdf.S.doc.id); }); };
  const neuDa = () => klon.waitForFunction(() => { const s = document.querySelector("#seiten .seite"); return s && !s.__alt && document.querySelector("#seiten .feld input, #seiten .feld textarea"); });
  for (const [name, tun, erwartet] of [["hochkant gedreht", () => drehen(700, 1000), "Mara Testfeld"], ["zurück ins Querformat", () => drehen(1000, 700), "Mara Testfeld, Musterstadt"], ["Dokument aufgefrischt, während getippt wird", neuBauen, "Mara Testfeld, Musterstadt, Haus 7"]])
    await step(`weitertippen, während die Seiten neu entstehen (${name}): kein Zeichen fehlt`, async () => {
      const schon = await wert() || "", rest = erwartet.slice(schon.length), halb = Math.ceil(rest.length / 2);
      if (!schon) await feld.click();
      await page.keyboard.type(rest.slice(0, halb), { delay: 30 }); await tun();
      await page.keyboard.type(rest.slice(halb), { delay: 30 }); if (tun === neuBauen) await neuDa(); await page.waitForTimeout(300);
      soll(await wert() === erwartet, `gespeichert „${await wert()}“`); return await feld.inputValue() === erwartet;
    });
  await step("mitten im Wort: die Schreibstelle bleibt, auch wenn die Seiten neu gebaut sind", async () => {
    await feld.evaluate((e) => { e.focus(); e.setSelectionRange(4, 4); }); await neuBauen(); await neuDa(); await page.waitForTimeout(300);
    await page.keyboard.type("-Lina"); await page.waitForTimeout(300); const w = await wert(); soll(w === "Mara-Lina Testfeld, Musterstadt, Haus 7", w); return w;
  });
  check(!errors.length, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("PDF-Arbeitsraum: Weitertippen und Bausteine"));
