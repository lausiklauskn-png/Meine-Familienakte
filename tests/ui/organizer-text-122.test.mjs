// 2.28.122 Punkt 5a (HS4): der Datei-Organizer hat die Datei schon ganz gelesen – die Akte übernimmt seinen Text je Datei (Index-`text`
// bzw. Übergabe-Nachricht) und liest NICHT ein zweites Mal (Zähler der Texterkennung = 0). Der Textauszug trägt alle Seiten.
// Gegenprobe: derselbe gescannte Brief ohne Organizer-Text → die Akte startet ihre eigene Texterkennung (Zähler ≥ 1), der Satz, den nur der
// Organizer kennt, fehlt. Erfundener, gescannter Brief (Bild-PDF ohne Textschicht), Ordnerwahl gestellt (OPFS).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
const ZEUGE = "Beitragsnummer 4711-0815 (nur im Organizer-Text, Seite 3)";

async function lauf(mitText) {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.addInitScript(directoryPickerStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async ({ mitText, ZEUGE }) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const doc = await window.PDFLib.PDFDocument.create();
    for (const z of ["Musterversicherung Beispielstadt – Beitragsrechnung", "Seite 2 – Leistungen", "Seite 3 – Zahlungsweise"]) {
      const c = document.createElement("canvas"); c.width = 900; c.height = 1272; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 1272); x.fillStyle = "#222"; x.font = "34px Arial"; x.fillText(z, 60, 140);
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const bytes = await doc.save();
    const root = await navigator.storage.getDirectory(); const d = await root.getDirectoryHandle("Eingang-Text", { create: true });
    const h = await d.getFileHandle("Scan Versicherung.pdf", { create: true }); const w = await h.createWritable(); await w.write(bytes); await w.close();
    const groesse = (await h.getFile()).size;
    const text = "Musterversicherung Beispielstadt – Beitragsrechnung\n\nSeite 2 – Leistungen\n\nSeite 3 – Zahlungsweise\n" + ZEUGE;
    const e = { pfad: "Scan Versicherung.pdf", name: "Scan Versicherung.pdf", groesse, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], gruende: {}, kurzfassung: "", paperless: { tags: [] },
      kategorie: "Versicherungen", schriftstueck: "Rechnung", sicherheit: { kategorie: "von dir" }, ...(mitText ? { text } : {}) };
    const ih = await d.getFileHandle("organizer-index.json", { create: true }); const iw = await ih.createWritable();
    await iw.write(JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-16T08:00:00.000Z", app: "Datei-Organizer", hinweis: "", lernregeln: [], verlauf: [], dateien: [e] })); await iw.close();
    window.__naechsterOrdner = "Eingang-Text"; window.__ocrLaeufe = 0;
  }, { mitText, ZEUGE });
  await footer(page, "Eingang");
  await page.locator(".central-intake button.intake-source", { hasText: "Eingangsordner auswählen" }).first().click();
  let r = null;
  for (let i = 0; i < 240; i++) {
    r = await page.evaluate(async () => { const f = window.__vaultFixture; const v = await f.readLocalVaultData(await f.browserVault()); const d = v.documents.find((x) => x.originalName === "Scan Versicherung.pdf"); return d ? { text: d.textAuszug || "", ocr: window.__ocrLaeufe || 0 } : null; });
    if (r) break; await page.waitForTimeout(500);
  }
  await ctx.close();
  return { ...(r || { text: "", ocr: -1 }), errors };
}

try {
  await step("Übergabe MIT Organizer-Text: gescannter Brief wird ohne eigene Texterkennung abgelegt (Zähler 0), Textauszug = ganzer Organizer-Text (auch Seite 3)", async () => {
    const r = await lauf(true);
    return soll(r.ocr === 0 && r.text.includes(ZEUGE) && /Seite 2 – Leistungen/.test(r.text), { ocr: r.ocr, text: r.text.slice(0, 200) }) && `Texterkennung ${r.ocr}×, ${r.text.length} Zeichen`;
  });
  await step("Gegenprobe OHNE Organizer-Text: die Akte liest selbst (Texterkennung ≥ 1×), der Satz aus dem Organizer fehlt", async () => {
    const r = await lauf(false);
    return soll(r.ocr >= 1 && !r.text.includes(ZEUGE), { ocr: r.ocr, text: r.text.slice(0, 200) }) && `Texterkennung ${r.ocr}×`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer-Text 2.28.122 (keine zweite Texterkennung)"));
