// Übernahme aus dem Datei-Organizer (Klaus 16.11.2026): im Eingangsordner liegt organizer-index.json. Die Angaben des Organizers
// reisen als Vorschlag mit („Vorschläge aus Datei-Organizer“ im Prüf-Fenster), der Index selbst ist keine Unterlage, und was der
// Organizer als doppelt markiert hat, bleibt im Ordner. Ordnerwahl gestellt (OPFS-Ordner), Dateien erfunden.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage(); page.setDefaultTimeout(15000);
  await page.addInitScript(directoryPickerStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  // 2.28.122: ein offener Vorgang „Wasserschaden Keller 2026“ liegt schon in der Akte (Unterlage A gehört laut Organizer dazu)
  const vorhandenerVorgang = await page.evaluate(async () => { const f = window.__vaultFixture; return (await f.createLocalFamilyRecord(await f.browserVault(), { recordType: "case", data: { title: "Wasserschaden Keller 2026", caseType: "Vorgang" }, status: "offen", source: "Probe" })).id; });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const eintraege = () => page.evaluate(() => new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteStapel1"); r.onerror = () => nein(r.error); r.onsuccess = () => { const db = r.result; const t = db.transaction("eingang"); const a = t.objectStore("eingang").getAll(); t.oncomplete = () => { db.close(); ok(a.result.map((e) => ({ name: e.file?.name || e.ordnerDatei, status: e.status, vorschlag: e.uebergabeVorschlag || null, hinweis: e.uebergabeHinweis || "" }))); }; }; }));
  const nachrichten = async () => (await page.locator("[aria-live]").allInnerTexts()).join(" | ");

  await step("Ordner mit Index: drei Unterlagen geholt, Doppelte bleibt, der Index ist keine Unterlage", async () => {
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory(); const d = await root.getDirectoryHandle("Eingang-Probe", { create: true });
      const schreib = async (name, text) => { const h = await d.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(text); await w.close(); return (await h.getFile()).size; };
      const a = await schreib("Unterlage A.txt", "Erfundene Unterlage A ohne erkennbaren Bereich."), b = await schreib("Unterlage B.txt", "Erfundene Unterlage B, im Organizer gesperrt."), c = await schreib("Unterlage A Kopie.txt", "Erfundene Unterlage A ohne erkennbaren Bereich."), dd = await schreib("Unterlage D.txt", "Erfundene alte Police D.");
      const zuk = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10); window.__zuk = zuk;
      const e = (pfad, groesse, mehr) => ({ pfad, name: pfad, groesse, pruefstand: "frei", gesiebt_bis: "Inhalt", dringlichkeit: "keine", nummern: [], sicherheit: {}, gruende: {}, kurzfassung: "", paperless: { tags: [] }, ...mehr });
      await schreib("organizer-index.json", JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-11-16T08:00:00.000Z", app: "Datei-Organizer Pro", hinweis: "", lernregeln: [], verlauf: [], dateien: [
        e("Unterlage A.txt", a, { kategorie: "Versicherungen", schriftstueck: "Bescheinigung", absender: "Musterversicherung Beispielstadt", frist: zuk, vorgang: "wasserschaden  Keller 2026", sicherheit: { kategorie: "von dir" } }),
        e("Unterlage D.txt", dd, { kategorie: "Versicherungen", schriftstueck: "Police", frist: "2025-03-01", vorgang: "Garage Mietvertrag", sicherheit: { kategorie: "von dir", vorgang: "von dir" } }), // 2.28.143: ein einzelner alter Brief – neu nur, weil im Organizer selbst vergeben
        e("Unterlage B.txt", b, { pruefstand: "auffällig", auffaellig: "Endung passt nicht zum Inhalt" }),
        e("Unterlage A Kopie.txt", c, { pruefstand: "doppelt", doppeltVon: "Unterlage A.txt" }) ] }));
      window.__naechsterOrdner = "Eingang-Probe";
    });
    // S2 (07.12.2026): der Startseiten-Kasten entfällt – der Eingangsordner wird im Eingang gewählt (gleicher Weg selectInboxFolder).
    await footer(page, "Eingang");
    await page.locator(".central-intake button.intake-source", { hasText: "Eingangsordner auswählen" }).first().click();
    await page.waitForFunction(() => /Eingangsordner „Eingang-Probe“/.test([...document.querySelectorAll("[aria-live]")].map((x) => x.textContent).join(" ")), null, { timeout: 30000 }).catch(async () => { throw new Error("Meldung fehlt: " + (await nachrichten()).slice(0, 500)); });
    const m = await nachrichten();
    soll(/3 Dateien aus dem Eingangsordner/.test(m) && /3 mit Vorschlag aus dem Datei-Organizer/.test(m) && /1 dort als doppelt markiert und nicht geholt/.test(m), m.slice(0, 400));
    const w = await eintraege();
    soll(w.length === 3 && !w.some((x) => /organizer-index|Kopie/.test(x.name)), w.map((x) => x.name));
    const a = w.find((x) => x.name === "Unterlage A.txt"), b = w.find((x) => x.name === "Unterlage B.txt");
    soll(a?.vorschlag?.quelle === "Datei-Organizer" && a.vorschlag.lebensbereich === "Versicherungen" && a.vorschlag.dokumentart === "Bescheinigung" && new RegExp("Frist: " + (await page.evaluate(() => window.__zuk)).split("-").reverse().join("\\.")).test(a.vorschlag.hinweis) && /von dir bestätigt: Bereich/.test(a.vorschlag.hinweis), a);
    soll(/gesperrt: Endung passt nicht zum Inhalt/.test(b?.hinweis || ""), b);
    return m.match(/3 Dateien[^.]*\./)?.[0];
  });
  await step("Nächste Prüfung holt die Doppelte nicht nach", async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("familienakte:eingangsordner-pruefen"))); await page.waitForTimeout(2500);
    const w = await eintraege(); return soll(w.length === 3, w.map((x) => x.name)) && "weiter 3 Einträge";
  });
  // Klaus 30.11.2026: im Organizer bestätigt = fertig. Kommende Frist mit Erinnerung, abgelaufene ohne Frist, gesperrte bleibt im Eingang.
  await step("Bestätigtes liegt von selbst in der Akte: kommende Frist mit Erinnerung, abgelaufene ohne Frist, Gesperrtes bleibt im Eingang", async () => {
    for (let i = 0; i < 80 && (await eintraege()).filter((e) => e.status === "Übernommen").length < 2; i++) await page.waitForTimeout(500);
    const w = await eintraege(), st = (n) => w.find((x) => x.name === n)?.status;
    soll(st("Unterlage A.txt") === "Übernommen" && st("Unterlage D.txt") === "Übernommen" && st("Unterlage B.txt") !== "Übernommen", w.map((x) => `${x.name}:${x.status}`));
    const r = await page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
    const doc = (n) => r.documents.find((d) => d.originalName === n);
    const a = doc("Unterlage A.txt"), d = doc("Unterlage D.txt");
    soll(a?.category === "Versicherungen" && /Im Datei-Organizer eingeordnet/.test(a.notes || "") && d?.category === "Versicherungen" && /Frist war: 01\.03\.2025/.test(d.notes || ""), { a: a?.notes, d: d?.notes });
    const fristen = r.records.filter((x) => x.recordType === "deadline");
    const zuA = fristen.filter((x) => r.relations.some((rel) => rel.fromId === x.id && rel.toId === a.id)), zuD = fristen.filter((x) => r.relations.some((rel) => rel.fromId === x.id && rel.toId === d.id));
    return soll(zuA.length === 1 && zuA[0].data.dueAt === (await page.evaluate(() => window.__zuk)) && (zuA[0].data.erinnerungen || []).some((e) => String(e).startsWith("@")) && zuD.length === 0, { zuA: zuA.map((x) => x.data), zuD: zuD.length }) && "A und D abgelegt, Frist nur bei A";
  });
  await step("2.28.122 Vorgang aus dem Organizer: A hängt am VORHANDENEN offenen Vorgang (kein zweiter gleichen Namens), für D entsteht genau EINER (im Organizer selbst vergeben; ohne das keiner, siehe altbestand-143)", async () => {
    let r; for (let i = 0; i < 20; i++) { r = await page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); }); if (r.records.some((x) => x.recordType === "case" && /Garage/.test(x.data.title || ""))) break; await page.waitForTimeout(500); }
    const doc = (n) => r.documents.find((d) => d.originalName === n);
    const faelle = (t) => r.records.filter((x) => x.recordType === "case" && String(x.data.title || "").toLowerCase().replace(/\s+/g, " ") === t.toLowerCase());
    const zu = (docId) => r.relations.filter((rel) => rel.fromId === docId && rel.toType === "case").map((rel) => rel.toId);
    const wasser = faelle("Wasserschaden Keller 2026"), garage = faelle("Garage Mietvertrag");
    return soll(wasser.length === 1 && wasser[0].id === vorhandenerVorgang && zu(doc("Unterlage A.txt").id).includes(vorhandenerVorgang) && garage.length === 1 && zu(doc("Unterlage D.txt").id).includes(garage[0].id),
      { wasser: wasser.map((x) => x.id), vorhandenerVorgang, garage: garage.map((x) => x.id), a: zu(doc("Unterlage A.txt")?.id), d: zu(doc("Unterlage D.txt")?.id) }) && `A → ${vorhandenerVorgang} (vorhanden), D → ${garage[0].id} (neu)`;
  });
  await step("Gesperrte Unterlage: Prüf-Fenster zeigt den Vorschlag mit Warnung", async () => {
    await footer(page, "Eingang");
    const zeile = page.locator(".intake-queue-item", { hasText: "Fremde Einordnungsvorschläge aus „Datei-Organizer“" }).filter({ hasText: "Unterlage B" }).first();
    await zeile.getByRole("button", { name: "Zuordnung prüfen", exact: true }).click();
    const text = await page.locator("[data-uebergabe-vorschlag]").innerText();
    await page.locator(".modal-backdrop").click({ position: { x: 4, y: 4 } });
    return soll(/Im Organizer gesperrt: Endung passt nicht zum Inhalt/.test(text), text.slice(0, 300)) && "Warnung da";
  });
  // Klaus 30.11.2026 (Bild 2.28.83): einzeln hereingegebene Sortierung („organizer-index (1).json“) ist nie eine Unterlage.
  await step("Sortierung allein (Teilen/Dateiauswahl): keine Unterlage, kurzer Hinweis", async () => {
    await page.keyboard.press("Escape").catch(() => {});
    const vorher = (await eintraege()).length;
    await page.evaluate(() => { const t = JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [] }); window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: [new File([t], "organizer-index (1).json", { type: "application/json" })] } })); });
    await page.waitForFunction(() => /Sortierung aus dem Datei-Organizer, keine Unterlage/.test([...document.querySelectorAll("[aria-live]")].map((x) => x.textContent).join(" ")), null, { timeout: 15000 }).catch(async () => { throw new Error("Hinweis fehlt: " + (await nachrichten()).slice(0, 400)); });
    await page.waitForTimeout(800);
    const w = await eintraege(); return soll(w.length === vorher && !w.some((x) => /\.json$/.test(x.name)), w.map((x) => x.name)) && "kein Eingang, Hinweis da";
  });
  await step("Sortierung zusammen mit einer Datei: die Datei trägt den Vorschlag, die Sortierung nicht", async () => {
    await page.evaluate(() => {
      const text = "Erfundene Unterlage C."; const c = new File([text], "Unterlage C.txt", { type: "text/plain" });
      const t = JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [{ pfad: "Unterlage C.txt", groesse: c.size, kategorie: "Versicherungen", schriftstueck: "Rechnung", sicherheit: { kategorie: "von dir" } }] });
      window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: [new File([t], "sortierung.json", { type: "application/json" }), c] } }));
    });
    await page.waitForFunction(() => /1 Eingang hat jetzt einen Vorschlag/.test([...document.querySelectorAll("[aria-live]")].map((x) => x.textContent).join(" ")), null, { timeout: 15000 }).catch(async () => { throw new Error("Meldung fehlt: " + (await nachrichten()).slice(0, 400)); });
    await page.waitForTimeout(800);
    const w = await eintraege(), c = w.find((x) => x.name === "Unterlage C.txt");
    return soll(!w.some((x) => /\.json$/.test(x.name)) && c?.vorschlag?.quelle === "Datei-Organizer" && c.vorschlag.lebensbereich === "Versicherungen", w) && "Vorschlag an Unterlage C";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Übernahme aus dem Datei-Organizer"));
