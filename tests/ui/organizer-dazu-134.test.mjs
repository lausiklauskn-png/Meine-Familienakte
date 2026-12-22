// 2.28.134 (HS5/Klaus 21.12.2026, Datenverlust „eine PDF importiert, alle anderen waren weg“): der Organizer-Klon @ DO 0.4.50 legt über jeden
// Einstieg DAZU. Ausgangslage im Speicher des Organizers (erfunden; Datenbanken wie die Brücke sie umbenennt: FamilienakteOrganizer1, FamilienakteOrganizer-DateiOrganizerDateien1): getrennter Stapel (2 Briefe mit Herkunft und Text), Scan, Brief – je mit Gerätekopie.
// Dann „Im Organizer ansehen“ aus der Akte (Nachricht fa-organizer-dateien → Fläche), „Einzelne Dateien“ mit gleichem Namen, „‹ Akte“ und zurück:
// alles Alte bleibt mit Text, Herkunft, Stand und Kopie. GEGEN=1: alter Weg im Klon (__ersetzenAlt) → rot.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { windowStub } from "./_stubs.mjs";

const GEGEN = process.env.GEGEN === "1";
const app = await startApp(); const browser = await launchBrowser();
const STAPEL = "Stapel_2026.pdf";
const ALTE = [
  { pfad: `${STAPEL} – Brief 1 von 2.pdf`, name: `${STAPEL} – Brief 1 von 2.pdf`, groesse: 41, geaendert: 0, stufe: 5, sha256: "a1".repeat(32), textQuelle: "ocr", volltext: "Stadtwerke Beispielstadt GmbH Rechnung Nr. 7001", herkunft: { datei: STAPEL, groesse: 9000, seiten: [1] }, felder: { kategorie: { wert: "Wohnen", sicher: true, grund: "erfunden", quelle: "du" } }, bestaetigt: { kategorie: true } },
  { pfad: `${STAPEL} – Brief 2 von 2.pdf`, name: `${STAPEL} – Brief 2 von 2.pdf`, groesse: 42, geaendert: 0, stufe: 5, sha256: "a2".repeat(32), textQuelle: "ocr", volltext: "Muster Versicherung AG Beitragsrechnung 2026", herkunft: { datei: STAPEL, groesse: 9000, seiten: [2, 3] }, felder: { kategorie: { wert: "Versicherungen", sicher: true, grund: "erfunden", quelle: "du" } }, bestaetigt: { kategorie: true } },
  { pfad: "Scans/Scan_2026-12-21_10-00-00.jpg", name: "Scan_2026-12-21_10-00-00.jpg", groesse: 43, geaendert: 0, stufe: 5, sha256: "a3".repeat(32), textQuelle: "ocr", volltext: "Erfundener Kassenbon Bäckerei Probe 4,20 EUR", felder: { kategorie: { wert: "Haushalt", sicher: true, grund: "erfunden", quelle: "du" } }, bestaetigt: { kategorie: true } },
  { pfad: "Brief.txt", name: "Brief.txt", groesse: 44, geaendert: 0, stufe: 5, sha256: "a4".repeat(32), textQuelle: "text", volltext: "Erfundener Brief des Amtes Probstadt vom 01.12.2026", felder: { kategorie: { wert: "Behörden", sicher: true, grund: "erfunden", quelle: "du" } }, bestaetigt: { kategorie: true } },
];
const IDB = `const idb = (db, store, modus, f) => new Promise((ok, nein) => { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore(store);
  r.onsuccess = () => { const t = r.result.transaction(store, modus); const q = f(t.objectStore(store)); let w; if (q) q.onsuccess = () => { w = q.result; }; t.oncomplete = () => { r.result.close(); ok(w); }; t.onerror = () => nein(t.error); }; r.onerror = () => nein(r.error); });`;
const stand = (page) => page.evaluate(`(async () => { ${IDB} const z = await idb("FamilienakteOrganizer1", "kv", "readonly", (s) => s.get("zustand")); const k = await idb("FamilienakteOrganizer-DateiOrganizerDateien1", "dateien", "readonly", (s) => s.getAllKeys()); return { dateien: (z && z.dateien) || [], kopien: (k || []).map(String) }; })()`);
async function altDa(page) {
  await page.waitForTimeout(1500);
  const st = await stand(page), fehlt = [];
  for (const a of ALTE) { const d = st.dateien.find((x) => x.pfad === a.pfad);
    if (!d) fehlt.push(`${a.pfad} weg`); else { if (d.volltext !== a.volltext) fehlt.push(`${a.pfad} Text`); if (JSON.stringify(d.herkunft || null) !== JSON.stringify(a.herkunft || null)) fehlt.push(`${a.pfad} Herkunft`); if (!st.kopien.includes(a.pfad)) fehlt.push(`${a.pfad} Kopie`); } }
  return { st, fehlt };
}
const offnen = async (page) => {
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
};
const zahl = (page) => page.frameLocator("[data-organizer-rahmen]").locator('[data-zahl="gesamt"]').textContent({ timeout: 3000 }).then((t) => parseInt(t, 10)).catch(() => 0);
const warteZahl = async (page, n) => { for (let i = 0; i < 120; i++) { if ((await zahl(page)) >= n) return true; await page.waitForTimeout(250); } return false; };
try {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await ctx.addInitScript(`(() => { if (location.origin !== ${JSON.stringify(new URL(app.base).origin)}) return;` + capacitorStub + `
    try { localStorage.setItem("do-liste-offen-v1", JSON.stringify({ ordner: true, pruefen: true, fertig: true, arbeit: true })); } catch {}
    ${GEGEN ? "window.__ersetzenAlt = true;" : ""} })();`);
  await ctx.addInitScript(windowStub);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); page.on("dialog", (d) => void d.accept());
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.evaluate(`(async () => { ${IDB} const alte = ${JSON.stringify(ALTE)};
    await idb("FamilienakteOrganizer1", "kv", "readwrite", (s) => s.put({ fassung: 1, ordnerName: "Ausgewählte Dateien", quelle: "auswahl", stufe: 5, dateien: alte, verlauf: [], regeln: [], zeit: new Date().toISOString() }, "zustand"));
    for (const d of alte) await idb("FamilienakteOrganizer-DateiOrganizerDateien1", "dateien", "readwrite", (s) => s.put({ blob: new Blob([d.volltext]), groesse: d.volltext.length, zeit: Date.now() }, d.pfad)); })()`);
  await offnen(page);
  await step("Ausgangslage: getrennter Stapel, Scan und Brief im Organizer der Akte", async () => soll(await warteZahl(page, 4), `${await zahl(page)} Einträge`) && "4 Einträge");
  await step("„Im Organizer ansehen“ (Datei aus der Akte auf die Fläche): kommt dazu, alles Alte bleibt mit Text, Herkunft und Kopie", async () => {
    await page.evaluate(() => { const f = document.querySelector("[data-organizer-rahmen]"); f.contentWindow.postMessage({ typ: "fa-organizer-dateien", id: "probe-1", dateien: [new File(["Erfundene Notiz aus der Akte"], "Aus-der-Akte.txt", { type: "text/plain" })] }, location.origin); });
    await warteZahl(page, 5); const r = await altDa(page);
    return soll(!r.fehlt.length && r.st.dateien.some((d) => d.pfad === "Aus-der-Akte.txt"), r.fehlt) && `${r.st.dateien.length} Einträge`;
  });
  await step("„Einzelne Dateien“ mit gleichem Namen „Brief.txt“: alter Brief bleibt, der neue heißt „Brief (2).txt“", async () => {
    await page.frameLocator("[data-organizer-rahmen]").locator("[data-dateien-eingabe]").setInputFiles([{ name: "Brief.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundener anderer Brief mit demselben Namen") }]);
    await warteZahl(page, 6); const r = await altDa(page);
    return soll(!r.fehlt.length && r.st.dateien.some((d) => d.pfad === "Brief (2).txt"), r.fehlt) && `${r.st.dateien.length} Einträge`;
  });
  await step("„‹ Akte“ und zurück: Liste, Text, Herkunft und Kopien unverändert", async () => {
    const vorher = (await stand(page)).dateien.length;
    await page.locator("[data-organizer-zurueck]").click(); await page.waitForTimeout(800);
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await offnen(page); await warteZahl(page, vorher);
    const r = await altDa(page);
    return soll(!r.fehlt.length && r.st.dateien.length === vorher && (await zahl(page)) === vorher, { fehlt: r.fehlt, vorher, jetzt: r.st.dateien.length }) && `${vorher} Einträge`;
  });
  await ctx.close();
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer legt dazu (2.28.134)"));
