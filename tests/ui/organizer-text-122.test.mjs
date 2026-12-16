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
const ZEUGE_100 = "Bitte zahlen Sie den Restbetrag bis zum 15.03.2027 (Seite 100, nur im Organizer-Text).";

async function lauf(mitText, gross = false) {
  const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.addInitScript(directoryPickerStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async ({ mitText, ZEUGE, gross, ZEUGE_100 }) => {
    if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const doc = await window.PDFLib.PDFDocument.create();
    const SEITEN = gross ? Array.from({ length: 100 }, (_, i) => `Seite ${i + 1} von 100`) : ["Musterversicherung Beispielstadt – Beitragsrechnung", "Seite 2 – Leistungen", "Seite 3 – Zahlungsweise"];
    for (const z of SEITEN) {
      const c = document.createElement("canvas"); c.width = gross ? 300 : 900; c.height = gross ? 424 : 1272; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 1272); x.fillStyle = "#222"; x.font = "34px Arial"; x.fillText(z, 60, 140);
      const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
      doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const bytes = await doc.save();
    const root = await navigator.storage.getDirectory(); const d = await root.getDirectoryHandle("Eingang-Text", { create: true });
    const h = await d.getFileHandle("Scan Versicherung.pdf", { create: true }); const w = await h.createWritable(); await w.write(bytes); await w.close();
    const groesse = (await h.getFile()).size;
    // 100 Seiten: je Seite ≈ 1.500 Zeichen wie ein voller Brief, auf Seite 100 ein Satz mit Frist, den nur der Organizer-Text kennt
    const fuell = "Die Leistungen richten sich nach den Versicherungsbedingungen in der jeweils gültigen Fassung. ".repeat(16);
    const text = gross ? SEITEN.map((z, i) => `${z}\nMusterversicherung Beispielstadt\n${fuell}${i === 99 ? `\n${ZEUGE_100}` : ""}`).join("\n\f\n")
      : "Musterversicherung Beispielstadt – Beitragsrechnung\n\nSeite 2 – Leistungen\n\nSeite 3 – Zahlungsweise\n" + ZEUGE;
    window.__organizerTextLaenge = text.length;
    const e = { pfad: "Scan Versicherung.pdf", name: "Scan Versicherung.pdf", groesse, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], gruende: {}, kurzfassung: "", paperless: { tags: [] },
      kategorie: "Versicherungen", schriftstueck: "Rechnung", sicherheit: { kategorie: "von dir" }, ...(mitText ? { text } : {}) };
    const ih = await d.getFileHandle("organizer-index.json", { create: true }); const iw = await ih.createWritable();
    await iw.write(JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-16T08:00:00.000Z", app: "Datei-Organizer", hinweis: "", lernregeln: [], verlauf: [], dateien: [e] })); await iw.close();
    window.__naechsterOrdner = "Eingang-Text"; window.__ocrLaeufe = 0;
  }, { mitText, ZEUGE, gross, ZEUGE_100 });
  await footer(page, "Eingang");
  await page.locator(".central-intake button.intake-source", { hasText: "Eingangsordner auswählen" }).first().click();
  let r = null;
  for (let i = 0; i < 240; i++) {
    r = await page.evaluate(async () => { const f = window.__vaultFixture; const v = await f.readLocalVaultData(await f.browserVault()); const d = v.documents.find((x) => x.originalName === "Scan Versicherung.pdf"); return d ? { text: d.textAuszug || "", ocr: window.__ocrLaeufe || 0, laenge: window.__organizerTextLaenge || 0, fristen: v.records.filter((x) => x.recordType === "deadline").map((x) => JSON.stringify(x).slice(0, 400)) } : null; });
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
  await step("100-seitiger Scan MIT Organizer-Text (≈ 150.000 Zeichen): keine Texterkennung (Zähler 0), die Frist von Seite 100 wird aus dem ganzen Text erkannt (nicht aus dem gekürzten Auszug)", async () => {
    const t0 = Date.now(); const r = await lauf(true, true);
    const frist = r.fristen.some((f) => /2027-03-15/.test(f));
    // die Frist steht NUR auf Seite 100 – der gespeicherte Auszug (20.000 Zeichen) reicht nicht so weit; erkannt wurde sie also aus dem ganzen Text
    return soll(r.ocr === 0 && frist && !r.text.includes("15.03.2027"), { ocr: r.ocr, laenge: r.laenge, fristen: r.fristen, auszug: r.text.length }) && `Texterkennung ${r.ocr}×, Organizer-Text ${r.laenge} Zeichen, Frist 15.03.2027 aus Seite 100, Textauszug im Register ${r.text.length} Zeichen, ${Math.round((Date.now() - t0) / 1000)} s`;
  });
  await step("Gegenprobe OHNE Organizer-Text: die Akte liest selbst (Texterkennung ≥ 1×), der Satz aus dem Organizer fehlt", async () => {
    const r = await lauf(false);
    return soll(r.ocr >= 1 && !r.text.includes(ZEUGE), { ocr: r.ocr, text: r.text.slice(0, 200) }) && `Texterkennung ${r.ocr}×`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer-Text 2.28.122 (keine zweite Texterkennung)"));
