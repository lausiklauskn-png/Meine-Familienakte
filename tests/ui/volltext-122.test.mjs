// 2.28.122 (HS4 nach Klaus: „einmal lesen, nie wieder“): der ganze Text je Dokument bleibt dauerhaft – eigene Datei beim Dokument
// (ohne Pro-Tresor 01_Dokumente/Volltext/<Kennung>.json, im Pro-Tresor verschlüsselt daneben). Erfundener, gescannter Brief (100 Seiten,
// Bild-PDF ohne Textschicht), Text vom Datei-Organizer (Index von 0.4.43); ein Wort steht NUR auf Seite 100 (jenseits des Registerauszugs).
//  1 Übergabe → keine Texterkennung, die Suche der App findet das Wort von Seite 100 – auch nach Neuladen.
//  2 Backup → in eine frische, leere Akte (neuer Browser) einlesen → die Suche findet das Wort weiter, 0 Texterkennung.
//  3 Gegenprobe: ohne die Textdatei findet die Suche das Wort nicht (nur der Auszug im Register).
//  4 Pro-Tresor (gestellt): „In den Tresor umziehen“ nimmt den Text mit (verschlüsselt im Tresor), Backup holt ihn als Datei heraus.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const app = await startApp();
const browser = await launchBrowser();
const WORT = "Kranichfeldweg";
const NAME = "Scan Jahresabrechnung.pdf";

async function suchen(page, frage) {
  const feld = page.locator(".global-search input");
  await feld.fill(""); await feld.fill(frage);
  await page.waitForSelector(".search-results", { timeout: 10000 }).catch(() => null);
  await page.waitForTimeout(400);
  return page.locator(".search-results article").evaluateAll((els) => els.map((el) => el.textContent || "")).catch(() => []);
}
/** wartet, bis der volle Text geladen ist und die Suche ihn kennt (Laden läuft nach dem Öffnen der Akte im Hintergrund) */
async function findet(page, frage, ms = 20000) {
  for (const bis = Date.now() + ms; Date.now() < bis;) { const t = await suchen(page, frage); if (t.some((x) => /Jahresabrechnung/.test(x))) return t; await page.waitForTimeout(700); }
  return suchen(page, frage);
}
const dokument = (page) => page.evaluate(async (NAME) => { const f = window.__vaultFixture; const v = await f.readLocalVaultData(await f.browserVault()); return v.documents.find((x) => x.originalName === NAME) || null; }, NAME);

try {
  let backup = null;
  {
    const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    await page.addInitScript(directoryPickerStub);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await page.evaluate(async ({ WORT, NAME }) => {
      if (!window.PDFLib) await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = new URL("wfpdf/pdf-lib.min.js", document.baseURI).href; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
      const doc = await window.PDFLib.PDFDocument.create();
      for (let i = 1; i <= 100; i++) {
        const c = document.createElement("canvas"); c.width = 300; c.height = 424; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 300, 424); x.fillStyle = "#222"; x.font = "16px Arial"; x.fillText(`Seite ${i} von 100`, 20, 40);
        const jpg = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.6));
        doc.addPage([595.28, 841.89]).drawImage(await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer())), { x: 0, y: 0, width: 595.28, height: 841.89 });
      }
      const bytes = await doc.save();
      const root = await navigator.storage.getDirectory(); const d = await root.getDirectoryHandle("Eingang-Voll", { create: true });
      const h = await d.getFileHandle(NAME, { create: true }); const w = await h.createWritable(); await w.write(bytes); await w.close();
      const fuell = "Die Abrechnung richtet sich nach den Bedingungen in der jeweils gültigen Fassung. ".repeat(18);
      const text = Array.from({ length: 100 }, (_, i) => `Seite ${i + 1} von 100\nStadtwerke Beispielstadt Jahresabrechnung\n${fuell}${i === 99 ? `\nZählerstandort ${WORT} 7, Ablesung am 02.01.2027.` : ""}`).join("\n\f\n");
      const e = { pfad: NAME, name: NAME, groesse: (await h.getFile()).size, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], gruende: {}, kurzfassung: "", paperless: { tags: [] },
        kategorie: "Wohnen", schriftstueck: "Rechnung", sicherheit: { kategorie: "von dir" }, text };
      const ih = await d.getFileHandle("organizer-index.json", { create: true }); const iw = await ih.createWritable();
      await iw.write(JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-16T08:00:00.000Z", app: "Datei-Organizer", hinweis: "", lernregeln: [], verlauf: [], dateien: [e] })); await iw.close();
      window.__naechsterOrdner = "Eingang-Voll"; window.__ocrLaeufe = 0;
    }, { WORT, NAME });
    await footer(page, "Eingang");
    await page.locator(".central-intake button.intake-source", { hasText: "Eingangsordner auswählen" }).first().click();
    let d = null; for (let i = 0; i < 240 && !d; i++) { d = await dokument(page); if (!d) await page.waitForTimeout(500); }

    await step("100 Seiten vom Organizer: abgelegt ohne Texterkennung; voller Text als eigene Datei (01_Dokumente/Volltext), der Registerauszug kennt das Wort von Seite 100 nicht", async () => {
      const r = await page.evaluate(() => ({ ocr: window.__ocrLaeufe || 0 }));
      return soll(!!d && r.ocr === 0 && /01_Dokumente\/Volltext\//.test(d.volltext?.pfad || "") && d.volltext.seiten === 100 && !(d.textAuszug || "").includes(WORT), { ocr: r.ocr, pfad: (d?.volltext?.pfad || "").slice(-50), seiten: d?.volltext?.seiten, auszugMitWort: (d?.textAuszug || "").includes(WORT) })
        && `Texterkennung ${r.ocr}×, ${d.volltext.zeichen} Zeichen, ${d.volltext.seiten} Seiten, Auszug ${d.textAuszug.length} Zeichen`;
    });
    await step(`Suche der App: „${WORT}“ (nur auf Seite 100) findet das Dokument – auch nach Neuladen`, async () => {
      const vor = await findet(page, WORT);
      // Der Test-Chromium der CI (Playwright-Bau 1243, Chrome 153) stürzt als GANZER Browser ab, sobald die App nach dem Neuladen den
      // gemerkten Eingangsordner aus IndexedDB holt – hier ein OPFS-Ordner aus der gestellten Ordnerwahl (derselbe Fehler wie in
      // pro-dokumente/_opfs-reload-diagnose; zweimal rot in #399, ≈ 1 s nach dem Neuladen, ohne Seitenfehler). Der Eingangsordner gehört
      // nicht zur Aussage dieser Probe (Text bleibt nach dem Neuladen): die App vergisst ihn vorher auf ihrem eigenen Weg.
      await page.evaluate(() => window.__vaultFixture.forgetInboxFolder());
      await page.reload({ waitUntil: "networkidle" }); await ready(page);
      const nach = await findet(page, WORT);
      return soll(vor.some((x) => /Jahresabrechnung/.test(x)) && nach.some((x) => /Jahresabrechnung/.test(x)), { vor, nach }) && `${nach.length} Treffer`;
    });
    // Backup lesbar in den Speicher dieser Seite, dann als Dateien heraus (für eine frische Akte im neuen Browser)
    await vaultFixture(page);
    backup = await page.evaluate(async () => {
      const f = window.__vaultFixture; const ziel = await (await navigator.storage.getDirectory()).getDirectoryHandle("sicherung-voll", { create: true });
      const res = await f.writeFullFamilyBackup({ destination: ziel, source: await f.browserVault(), appVersion: "probe", passwort: null });
      const ordner = await ziel.getDirectoryHandle(res.folderName); const dateien = {};
      const lauf = async (o, p) => { for await (const e of o.values()) { const q = p ? `${p}/${e.name}` : e.name; if (e.kind === "directory") await lauf(e, q); else { const b = new Uint8Array(await (await e.getFile()).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); dateien[q] = btoa(s); } } };
      await lauf(ordner, ""); return { name: res.folderName, dateien, pfade: res.manifest.files.map((x) => x.path) };
    });
    await step("Backup enthält die Textdatei (Dateien/01_Dokumente/Volltext/…)", async () => soll(backup.pfade.some((p) => /^01_Dokumente\/Volltext\/.+\.json$/.test(p)), backup.pfade) && backup.pfade.filter((p) => /Volltext/.test(p)).join(", "));
    // Gegenprobe: Textdatei weg → die Suche kennt nur den Auszug
    await step(`Gegenprobe: ohne die Textdatei findet die Suche „${WORT}“ nicht (nur der Auszug im Register)`, async () => {
      await page.evaluate(async (pfad) => { const f = window.__vaultFixture; let o = await f.browserVault(); const teile = pfad.split("/"); const name = teile.pop(); for (const t of teile) o = await o.getDirectoryHandle(t); await o.removeEntry(name); }, d.volltext.pfad);
      await page.reload({ waitUntil: "networkidle" }); await ready(page);
      await page.waitForTimeout(3000);
      const t = await suchen(page, WORT);
      return soll(!t.some((x) => /Jahresabrechnung/.test(x)), t) && "kein Treffer";
    });
    await ctx.close();
    if (errors.filter((e) => !/cdnjs|ERR_TUNNEL|Failed to load resource|Invalid PDF|PDF/.test(e)).length) fail("Seitenfehler 1", errors.join(" | "));
  }
  // 2 Backup → frische, leere Akte im neuen Browser einlesen
  {
    const ctx = await browser.newContext(DESKTOP); const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await step(`Backup in eine leere Akte (neuer Browser) einlesen: die Suche findet „${WORT}“ von Seite 100 weiter, 0 Texterkennung`, async () => {
      const r = await page.evaluate(async (b) => {
        const f = window.__vaultFixture; const akte = await f.browserVault();
        await f.removeSampleFamily(akte).catch(() => undefined); // frische Akte: keine Beispiele
        const leer = await f.readLocalVaultData(akte); const vorher = leer.documents.length + leer.records.length;
        let o = await (await navigator.storage.getDirectory()).getDirectoryHandle("mitgebracht", { create: true }); o = await o.getDirectoryHandle(b.name, { create: true });
        for (const [p, b64] of Object.entries(b.dateien)) { const teile = p.split("/"); const name = teile.pop(); let z = o; for (const t of teile) z = await z.getDirectoryHandle(t, { create: true });
          const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const h = await z.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(u); await w.close(); }
        await f.sicherungEinlesen(o, akte); window.__ocrLaeufe = 0;
        const d = (await f.readLocalVaultData(akte)).documents.find((x) => x.originalName === "Scan Jahresabrechnung.pdf");
        return { vorher, volltext: d?.volltext || null };
      }, backup);
      await page.reload({ waitUntil: "networkidle" }); await ready(page);
      const t = await findet(page, WORT);
      const ocr = await page.evaluate(() => window.__ocrLaeufe || 0);
      return soll(r.vorher === 0 && !!r.volltext && t.some((x) => /Jahresabrechnung/.test(x)) && ocr === 0, { vorher: r.vorher, volltext: !!r.volltext, treffer: t.length, ocr }) && `leere Akte → ${t.length} Treffer, Texterkennung ${ocr}×`;
    });
    await ctx.close();
  }
  // 4 Pro-Tresor (gestellt): Umzug nimmt den Text mit, Backup holt ihn heraus
  {
    const tresorStub = `(() => {
      const T = window.__tresor = { status: 'offen', id: 'erfundener-tresor-1', dateien: new Map(), namen: new Map(), gespeichert: 0 };
      const hex = async (u) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', u))].map((x) => x.toString(16).padStart(2, '0')).join('');
      const unb64 = (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
      window.Capacitor.Plugins.FamilienakteTresor = {
        zustand: async () => ({ status: T.status, id: T.id, ort: 'SD/USB (3039-3234)/Family-Projekt', uebergaben: true }),
        speichern: async (a) => { const u = unb64(a.data), sha256 = await hex(u), entryId = 'e-' + sha256.slice(0, 32); T.dateien.set(entryId, u); T.namen.set(entryId, a.documentId + '|' + (a.ordner || '') + '|' + a.name); T.gespeichert++; return { vaultId: a.vaultId, entryId, sha256, size: u.length }; },
        lesen: async (a) => { const u = T.dateien.get(a.entryId); if (!u) throw new Error('fehlt'); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return { data: btoa(s) }; },
        sperren: async () => { T.status = 'gesperrt'; }, entsperren: async () => ({ status: 'offen', id: T.id }),
      };
    })();`;
    const ctx = await browser.newContext(DESKTOP);
    await ctx.addInitScript(capacitorStub + "\n" + tresorStub);
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await step("Pro-Tresor: „In den Tresor umziehen“ nimmt den vollen Text mit (eigener Eintrag „<Kennung>-volltext“ im selben Bereichsordner); gelesen wird er aus dem Tresor; das Backup legt ihn als Datei bei", async () => {
      const r = await page.evaluate(async (WORT) => {
        const f = window.__vaultFixture; const h = await f.browserVault();
        const text = Array.from({ length: 30 }, (_, i) => `Seite ${i + 1}\n${"Zeile mit Inhalt. ".repeat(60)}${i === 29 ? WORT : ""}`).join("\f");
        const pdf = new File([new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 37, 69, 79, 70])], "Vertrag Fernwaerme.pdf", { type: "application/pdf" });
        const d = await f.saveLocalDocument(h, pdf, { category: "Wohnen", documentDate: null, notes: null, textAuszug: text.slice(0, 20000), volltext: { text, quelle: "eingang" } });
        const lokal = d.volltext?.pfad || "";
        const umzug = await f.originaleInTresorUmziehen(h, "erfundener-tresor-1");
        const nach = (await f.readLocalVaultData(h)).documents.find((x) => x.id === d.id);
        const v = await f.dokumentVolltext(h, nach);
        const eintrag = [...window.__tresor.namen.values()].find((n) => n.startsWith(d.id + "-volltext|")) || "";
        const original = [...window.__tresor.namen.values()].find((n) => n.endsWith("|Vertrag Fernwaerme.pdf")) || "";
        const ziel = await (await navigator.storage.getDirectory()).getDirectoryHandle("sicherung-pro", { create: true });
        const res = await f.writeFullFamilyBackup({ destination: ziel, source: h, appVersion: "probe", passwort: null });
        const reg = JSON.parse(await (await (await (await ziel.getDirectoryHandle(res.folderName)).getFileHandle("Familienakte_Register.json")).getFile()).text());
        const imBackup = reg.documents.find((x) => x.id === d.id)?.volltext?.pfad || "";
        return { original, lokal, kopiert: umzug.kopiert, pfad: nach.volltext?.pfad || "", gefunden: !!v && v.text.includes(WORT), eintrag, imBackup, dateien: res.manifest.files.map((x) => x.path).filter((p) => /Volltext/.test(p)) };
      }, WORT);
      return soll(/Volltext/.test(r.lokal) && r.kopiert >= 1 && r.pfad.startsWith("pro-tresor:") && r.gefunden && !!r.eintrag && r.eintrag.split("|")[1] === r.original.split("|")[1] && /01_Dokumente\/Volltext\/.+\.json$/.test(r.imBackup) && r.dateien.length >= 1, { lokal: /Volltext/.test(r.lokal), kopiert: r.kopiert, pro: r.pfad.slice(0, 12), gefunden: r.gefunden, eintrag: r.eintrag.split("|").slice(1).join("|"), imBackup: r.imBackup.slice(-30), dateien: r.dateien.length })
        && `Tresor-Eintrag „${r.eintrag.split("|").slice(1).join(" › ")}“, Backup: ${r.dateien.join(", ")}`;
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Voller Text 2.28.122 (einmal lesen, nie wieder)"));
