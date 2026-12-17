// 2.28.122 Punkt 5c (HS4): „Genau im Hintergrund“ nach der Übergabe – Warteliste, Laufzeile „Genau lesen“ oben in der Hülle mit
// Anhalten/Weiter, Fortsetzen nach einem Neustart; Ergebnis im Register (Textauszug für die Suche, kleiner Zeilen-Stand je Seite).
// Das Original bleibt unverändert; beim Teilen trägt die Kopie die Textschicht aus dem Stand.
// Gegenproben: angehalten → nichts eingetragen; Original im Tresor ohne Text (pdf.js leer). Erfundene, gescannte Briefe (Bild-PDF), echtes „Genau“.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const app = await startApp();
const browser = await launchBrowser();

/** gescanntes PDF (Bild ohne Textschicht) im Browser bauen */
const scanPdf = (page, seiten) => page.evaluate(async (seiten) => {
  if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  const doc = await window.PDFLib.PDFDocument.create();
  for (const zeilen of seiten) {
    const c = document.createElement("canvas"); c.width = 1100; c.height = 1555; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1100, 1555); x.fillStyle = "#111"; x.font = "38px Arial";
    zeilen.forEach((t, i) => x.fillText(t, 80, 160 + i * 70));
    const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  const b = await doc.save(); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
}, seiten);
const pdfText = (page, b64) => page.evaluate(async (b64) => {
  const laden = (src) => new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL(src, document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
  if (!window.pdfjsLib) { await laden("vendor/pdfjs/pdf.min.js"); await laden("vendor/pdfjs/pdf.worker.min.js"); window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.js", document.baseURI).href; }
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const doc = await window.pdfjsLib.getDocument({ data: u }).promise; let text = "";
  for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str).join(" ") + "\n";
  return text.trim();
}, b64);
const register = (page) => page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
/** jede Fassung der Zeile „Genau lesen“ mitschreiben */
const zeilenLog = (page) => page.evaluate(() => { window.__genauLog = []; new MutationObserver(() => { const e = document.querySelector("[data-hintergrund-vorgang='genau-lesen']"); const t = e ? `${e.innerText} ${e.querySelector("[data-stapel-stand-text]")?.getAttribute("title") || ""}`.replace(/\s+/g, " ").trim() : ""; if (t && t !== window.__genauLog.at(-1)) window.__genauLog.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });

try {
  // 1) Übergabe aus dem Organizer (bestätigt) → abgelegt → „Genau lesen“ läuft von selbst, Ergebnis im Register
  if (!process.env.NUR_ZWEI) {
    const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    await page.addInitScript(directoryPickerStub);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    const b64 = await scanPdf(page, [["Stadtwerke Beispielstadt", "Jahresabrechnung Strom 2025", "Verbrauch 2300 Kilowattstunden"]]);
    await page.evaluate(async (b64) => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const root = await navigator.storage.getDirectory(); const d = await root.getDirectoryHandle("Eingang-Genau", { create: true });
      const h = await d.getFileHandle("Scan Strom.pdf", { create: true }); const w = await h.createWritable(); await w.write(u); await w.close();
      const e = { pfad: "Scan Strom.pdf", name: "Scan Strom.pdf", groesse: (await h.getFile()).size, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], gruende: {}, kurzfassung: "", paperless: { tags: [] }, kategorie: "Energie & Versorgung", schriftstueck: "Rechnung", sicherheit: { kategorie: "von dir" } };
      const ih = await d.getFileHandle("organizer-index.json", { create: true }); const iw = await ih.createWritable(); await iw.write(JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-16T08:00:00.000Z", app: "Datei-Organizer", hinweis: "", lernregeln: [], verlauf: [], dateien: [e] })); await iw.close();
      window.__naechsterOrdner = "Eingang-Genau";
    }, b64);
    await zeilenLog(page);
    await footer(page, "Eingang");
    await page.locator(".central-intake button.intake-source", { hasText: "Eingangsordner auswählen" }).first().click();
    await step("Nach der Übergabe läuft „Genau lesen“ von selbst (Laufzeile oben), danach stehen Genau-Text und Zeilen-Stand im Register", async () => {
      let d = null;
      for (let i = 0; i < 240 && !d?.genau; i++) { d = (await register(page)).documents.find((x) => x.originalName === "Scan Strom.pdf"); if (!d?.genau) await page.waitForTimeout(500); }
      const log = await page.evaluate(() => window.__genauLog);
      return soll(!!d?.genau && d.genau.s?.[0]?.length > 0 && /Jahresabrechnung|Verbrauch/i.test(d.textAuszug || "") && log.some((t) => /Genau lesen/.test(t) && /PDF 1 von 1/.test(t)), { genau: !!d?.genau, text: d?.textAuszug?.slice(0, 120), log: log.slice(0, 4) }) && `${d.genau.s[0].length} Zeilen · „${(d.textAuszug || "").slice(0, 50)}…“`;
    });
    await ctx.close();
  }
  // 2) Anhalten/Weiter und Fortsetzen nach einem Neustart; 3) Teilen mit Textschicht, Original unverändert
  {
    const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" }); await ctx.addInitScript(capacitorStub);
    const page = await ctx.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    const b64 = await scanPdf(page, [["Beispiel BKK", "Mitgliedsbescheinigung"], ["Seite zwei", "Beitragssatz Krankenkasse"]]);
    const b64b = await scanPdf(page, [["Musterversicherung", "Beitragsrechnung Hausrat"]]);
    const id = await page.evaluate(async ({ b64, b64b }) => {
      const roh = (x) => { const bin = atob(x), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
      const u = roh(b64);
      const f = window.__vaultFixture; const d = await f.saveLocalDocument(await f.browserVault(), new File([u], "Scan BKK.pdf", { type: "application/pdf" }), { category: "Gesundheit & Pflege", documentDate: null, notes: null, titel: "Bescheinigung BKK" });
      const zwei = await f.saveLocalDocument(await f.browserVault(), new File([roh(b64b)], "Scan Hausrat.pdf", { type: "application/pdf" }), { category: "Versicherungen", documentDate: null, notes: null, titel: "Beitragsrechnung Hausrat" });
      // wie nach einer Übergabe zweier Unterlagen, dann ein Neustart
      localStorage.setItem("familienakte-genau-warteliste-v1", JSON.stringify({ liste: [{ id: d.id, name: "Bescheinigung BKK" }, { id: zwei.id, name: "Beitragsrechnung Hausrat" }], angehalten: false, fertig: 0 }));
      return d.id;
    }, { b64, b64b });
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await zeilenLog(page);
    await step("Fortsetzen nach dem Neustart: die Warteliste (2 Unterlagen) läuft von selbst an; „Anhalten“ hält an – höchstens die laufende wird fertig, die übrige wartet, „Weiter“ steht da (Gegenprobe)", async () => {
      const k = page.locator("[data-hintergrund-vorgang='genau-lesen'] [data-vorgang-steuern='anhalten']"); await k.waitFor({ timeout: 60000 });
      await k.click();
      const ok = await page.locator("[data-hintergrund-vorgang='genau-lesen'] [data-vorgang-steuern='weiter']").waitFor({ timeout: 120000 }).then(() => true, () => false);
      if (!ok) throw new Error(JSON.stringify(await page.evaluate(() => ({ log: window.__genauLog, stand: localStorage.getItem("familienakte-genau-warteliste-v1") }))));
      const d = (await register(page)).documents.find((x) => x.id === id);
      const stand = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-genau-warteliste-v1") || "{}"));
      await page.screenshot({ path: new URL("../../docs/vorschau/genau-122/angehalten-1280.png", import.meta.url).pathname });
      await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300);
      await page.screenshot({ path: new URL("../../docs/vorschau/genau-122/angehalten-360.png", import.meta.url).pathname });
      await page.setViewportSize(DESKTOP.viewport);
      const vorher = (await register(page)).documents.filter((x) => x.genau).length;
      return soll(stand.angehalten === true && stand.liste.length >= 1 && vorher < 2, { genau: !!d.genau, stand, vorher }) && `angehalten, ${stand.liste.length} ${stand.liste.length === 1 ? "wartet" : "warten"}, ${vorher} von 2 gelesen`;
    });
    await step("„Weiter“: liest die übrigen zu Ende – beide Unterlagen mit Zeilen-Stand (2 Seiten) und Textauszug im Register, Warteliste leer", async () => {
      await page.locator("[data-hintergrund-vorgang='genau-lesen'] [data-vorgang-steuern='weiter']").click();
      let d = null, alle = 0; for (let i = 0; i < 400 && alle < 2; i++) { const r = await register(page); d = r.documents.find((x) => x.id === id); alle = r.documents.filter((x) => x.genau).length; if (alle < 2) await page.waitForTimeout(500); }
      const stand = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-genau-warteliste-v1") || "{}"));
      return soll(alle === 2 && d?.genau?.s?.length === 2 && d.genau.s.every((x) => x?.length) && /Beitragssatz|Mitglied/i.test(d.textAuszug || "") && !(stand.liste || []).length, { s: d?.genau?.s?.map((x) => x?.length), text: d?.textAuszug?.slice(0, 80), stand }) && `${d.genau.s.map((x) => x.length).join("+")} Zeilen`;
    });
    await step("Teilen: die geteilte Kopie trägt die Textschicht (pdf.js findet den Genau-Text), das Original im Tresor bleibt ohne Text", async () => {
      await footer(page, "Dokumentenbibliothek");
      await page.locator("button", { hasText: "Alle ansehen" }).first().click();
      const zeile = page.locator(`[data-bibliothek-zeile="${id}"]`).first(); await zeile.waitFor();
      await zeile.locator("[data-bibliothek-auge]").click();
      await page.locator(`[data-bibliothek-karte="${id}"] [data-dokument-teilen]`).first().click();
      await page.waitForFunction(() => (window.__capState.geteilt || []).length === 1, null, { timeout: 30000 });
      const geteilt = await page.evaluate(() => { const g = window.__capState.geteilt[0]; return window.__capState.ausgang[g.id]; });
      const original = await page.evaluate(async (docId) => { const f = window.__vaultFixture; const file = await f.readLocalDocumentFile(await f.browserVault(), docId); const u = new Uint8Array(await file.arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); }, id);
      const tg = await pdfText(page, geteilt), to = await pdfText(page, original);
      return soll(/Beitragssatz|Mitglied|BKK/i.test(tg) && !to, { tg: tg.slice(0, 80), to: to.slice(0, 80) }) && `Kopie: „${tg.slice(0, 40)}…“ · Original: kein Text`;
    });
    await ctx.close();
    if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Detected \d+ diacritics/.test(e)).length) fail("Seitenfehler", errors.join(" | "));
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Genau im Hintergrund 2.28.122"));
