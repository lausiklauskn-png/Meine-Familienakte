import { capacitorStub } from "./_capacitor-stub.mjs";
// Gegen den belegten Löschfehler und die Trennung von echten Browserdateien.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createSamplePdf } from "../../lib/sample-pdf.ts";
import { startApp, launchBrowser, chromium, DESKTOP, HANDY, check, step, summary, footer } from "./_harness.mjs";
import { unterlageAblegenUndPruefen } from "./_ablegen.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { demoBereit, demoMenue, demoUmschalten } from "./_demo.mjs";
const app = await startApp(), browser = await launchBrowser();
const profile = mkdtempSync(path.join(tmpdir(), "familienakte-demo-"));
let context, page;
const errors = [];
async function openProfile() {
  context = await chromium.launchPersistentContext(profile, { ...DESKTOP, serviceWorkers: "block", ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  if (process.env.DEMO_BACKEND === "indexeddb") await context.addInitScript(() => {
    localStorage.setItem("mmi-browser-speicher", "indexeddb");
    if (new URLSearchParams(location.search).get("demo") === "1") localStorage.setItem("Familienakte-Demo-v1:mmi-browser-speicher", "indexeddb");
  });
  page = context.pages()[0]; page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(`pageerror: ${error.message}`));
  page.on("console", message => { if (message.type() === "error") errors.push(`console: ${message.text()}`); });
}
try {
  await openProfile();
  await page.goto(app.base, { waitUntil: "networkidle" });
  await demoBereit(page);
  const pdf = createSamplePdf({ sender: "Erfundene eigene Ablage", place: "Wolkenhain, 04.11.2026", title: "Eigene Unterlage behalten", body: "Eindeutiger eigener Testbeleg. Keine Beispieldaten-Herkunft." });
  const bytes = Buffer.from(pdf), hash = createHash("sha256").update(bytes).digest("hex");
  async function switchWorkspace(target, active) {
    await demoUmschalten(target, active);
  }
  async function fixture() { await vaultFixture(page); }
  async function documents() {
    await fixture();
    return page.evaluate(async () => {
      const f = window.__vaultFixture, handle = await f.browserVault(), data = await f.readLocalVaultData(handle);
      const documents = [];
      for (const item of data.documents) documents.push({ id: item.id, name: item.originalName, hash: await f.fileChecksum(await f.readLocalDocumentFile(handle, item.id)) });
      return documents;
    });
  }
  async function importFile(name, buffer = bytes, mimeType = "application/pdf") {
    await footer(page, "Dokumentenbibliothek");
    await unterlageAblegenUndPruefen(page, page.getByRole("button", { name: "Neue Unterlage", exact: true }).first(), { name, mimeType, buffer });
    const modal = page.locator(".modal").last();
    const skip = modal.getByRole("button", { name: "Nicht verknüpfen", exact: true });
    if (await skip.count()) await skip.click();
    await modal.getByRole("button", { name: "Geprüft lokal speichern", exact: true }).click();
    await page.locator('.modal input[type="file"]').waitFor({ state: "detached" });
  }
  await step("Eigene Akte startet ohne automatisch erzeugte Beispiele", async () => {
    assert.equal((await documents()).length, 0);
    assert.equal(await page.evaluate(() => window.__vaultFixture.browserStorageKind()), process.env.DEMO_BACKEND === "indexeddb" ? "indexeddb" : "opfs");
  });
  await importFile("Eigene_Pruefunterlage.pdf");
  const before = await documents(); assert.equal(before.length, 1); assert.equal(before[0].hash, hash);
  await step("Gegenprobe wiederholtes Laden/Entfernen: eigene Datei und Kennung bleiben", async () => {
    await fixture();
    await page.evaluate(async () => {
      const f = window.__vaultFixture, h = await f.browserVault();
      await f.seedSampleFamily(h, { force: true }); await f.removeSampleFamily(h);
      await f.seedSampleFamily(h, { force: true }); await f.removeSampleFamily(h);
    });
    await page.reload({ waitUntil: "networkidle" });
    assert.deepEqual(await documents(), before);
  });
  await step("Vergiftete alte Löschliste darf eigene Kennungen nicht löschen", async () => {
    await page.evaluate((id) => localStorage.setItem("mmi-sample-family-ids", JSON.stringify([id])), before[0].id);
    await fixture(); await page.evaluate(async () => { const f = window.__vaultFixture; await f.removeSampleFamily(await f.browserVault()); });
    assert.deepEqual(await documents(), before);
  });
  await step("Alte Beispiele bereinigen, eigenen Brief trotz gleichem Betreff erhalten", async () => {
    await fixture();
    const ownLetter = await page.evaluate(async () => {
      const f = window.__vaultFixture, h = await f.browserVault();
      await f.seedSampleFamily(h, { force: true });
      const index = await f.vaultInternalsForTests.readIndex(h);
      // Persistiertes Format vor 2.28.19: allgemeine Quellen bei generierten Ereignissen.
      for (const record of index.records) if (record.recordType === "event" && record.source === "Beispieldaten – frei erfunden") record.source = record.data.entryKind === "correspondence" ? "Assistenz- und Korrespondenzzentrale" : "Tagebuch & Erinnerungsprotokoll";
      await f.vaultInternalsForTests.writeIndex(h, index);
      const sampleLetter = index.records.find(record => record.recordType === "event" && record.data.entryKind === "correspondence");
      const own = await f.createLocalCorrespondenceBundle(h, { status: "Entwurf", caseId: sampleLetter.data.caseReference, documentIds: sampleLetter.data.sourceDocumentIds, data: { ...sampleLetter.data, body: "Mein eigener erfundener Brieftext bleibt trotz gleichem Betreff und Beispielbezügen erhalten." } });
      return own.event;
    });
    await page.reload({ waitUntil: "networkidle" });
    await switchWorkspace(page, true);
    await page.locator(".demo-knopf-schalter").waitFor();
    await switchWorkspace(page, false);
    await demoBereit(page);
    assert.deepEqual(await documents(), before);
    const records = await page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records; });
    assert.equal(records.length, 1);
    assert.equal(records[0].id, ownLetter.id);
    assert.deepEqual(records[0].data, ownLetter.data);
  });
  // P7 (Klaus 07.11.): Mit eigenen Daten arbeitet die Demo an einer Kopie davon (Dateispeicher); nur ohne Dateispeicher
  // (IndexedDB-Lauf) bleibt es bei der Beispielfamilie.
  const kopie = process.env.DEMO_BACKEND !== "indexeddb";
  await switchWorkspace(page, true);
  await page.locator(kopie ? '.demo-knopf-schalter[data-demo-kopie="ja"]' : '.site-header[data-demo-beispiele="ja"]').waitFor({ state: "attached", timeout: 120000 });
  if (kopie) await step("Demo ist eine Kopie der eigenen Akte: gleiche Unterlage, gleiche Prüfsumme, keine Beispiele", async () => {
    const demo = await documents(); assert.deepEqual(demo, before);
    assert.equal(await page.evaluate(() => window.__vaultFixture.browserStorageKind()), "opfs");
  });
  else await step("Demo enthält wirkliche erfundene PDF-Dateien, keine eigene Unterlage", async () => {
    const demo = await documents(); assert.equal(await page.evaluate(() => window.__vaultFixture.browserStorageKind()), process.env.DEMO_BACKEND === "indexeddb" ? "indexeddb" : "opfs"); assert.ok(demo.length >= 15); assert.ok(demo.every(d => d.hash.length === 64)); assert.ok(!demo.some(d => d.name === before[0].name));
  });
  await importFile("Nur_Demo_Import.txt", Buffer.from("Frei erfundener Testeingang für die getrennte Demo. Wolkenhain, 4. November 2026."), "text/plain");
  await step("Demo-Import über die echte Oberfläche überlebt Neuladen", async () => {
    await page.reload({ waitUntil: "networkidle" }); assert.ok((await documents()).some(d => d.name === "Nur_Demo_Import.txt"));
  });
  await step("Backup und Wiederherstellung in leerem getrenntem Browserziel", async () => {
    await fixture();
    const result = await page.evaluate(async () => {
      const f = window.__vaultFixture, h = await f.browserVault();
      const backupRoot = await h.getDirectoryHandle("Probe_Sicherungen", { create: true });
      const backup = await f.writeFullFamilyBackup({ source: h, destination: backupRoot, appVersion: "demo-test" });
      const backupHandle = await backupRoot.getDirectoryHandle(backup.folderName);
      const target = await h.getDirectoryHandle("Probe_Wiederherstellung", { create: true });
      await f.restoreFullFamilyBackup({ backup: backupHandle, emptyTarget: target });
      const a = await f.readLocalVaultData(h), b = await f.readLocalVaultData(target);
      const hashes = async (handle, docs) => Promise.all(docs.map(async d => [d.id, await f.fileChecksum(await f.readLocalDocumentFile(handle, d.id))]));
      return { a: await hashes(h, a.documents), b: await hashes(target, b.documents), recordsA: a.records, recordsB: b.records, relationsA: a.relations, relationsB: b.relations };
    });
    assert.deepEqual(result.b, result.a); assert.deepEqual(result.recordsB, result.recordsA); assert.deepEqual(result.relationsB, result.relationsA);
  });
  await switchWorkspace(page, false);
  await demoBereit(page);
  await step("Rückkehr zur eigenen Akte bewahrt Kennung und PDF-Bytes", async () => { assert.deepEqual(await documents(), before); });
  await step("Vollständiger Browser-Neustart erhält eigene PDF und getrennten Demo-Import", async () => {
    await context.close();
    await openProfile();
    await page.goto(app.base, { waitUntil: "networkidle" });
    assert.deepEqual(await documents(), before);
    await switchWorkspace(page, true);
    assert.ok((await documents()).some(document => document.name === "Nur_Demo_Import.txt"));
    await switchWorkspace(page, false);
    assert.deepEqual(await documents(), before);
  });
  await switchWorkspace(page, true);
  await demoMenue(page, "Demo zurücksetzen");
  // Kopie: Demo löschen und frisch aus der eigenen Akte kopieren; Beispielfamilie: Demo neu anlegen.
  if (kopie) await Promise.all([page.waitForURL(url => url.searchParams.get("demo") === "delete", { waitUntil: "commit" }), page.getByRole("button", { name: "Ja, fortfahren", exact: true }).click()]);
  else await Promise.all([page.waitForURL(url => url.searchParams.get("demo") === "reset", { waitUntil: "commit" }), page.getByRole("button", { name: "Ja, fortfahren", exact: true }).click()]);
  await page.waitForURL(url => url.searchParams.get("demo") === "1", { timeout: 120000 });
  await page.waitForLoadState("networkidle");
  await page.locator(kopie ? '.demo-knopf-schalter[data-demo-kopie="ja"]' : '.site-header[data-demo-beispiele="ja"]').waitFor({ state: "attached", timeout: 120000 });
  await step("Zurücksetzen entfernt auch Testimporte, erneuert nur die Demo", async () => { const d = await documents(); assert.ok(!d.some(x => x.name === "Nur_Demo_Import.txt")); if (kopie) assert.deepEqual(d, before); });
  await switchWorkspace(page, false);
  await demoBereit(page);
  await step("Eigene Akte bleibt auch nach Demo-Reset und Neustart unverändert", async () => { await page.reload({ waitUntil: "networkidle" }); assert.deepEqual(await documents(), before); });
  await switchWorkspace(page, true);
  await page.evaluate(() => {
    sessionStorage.setItem("familienakte_ki_map", "eigene Zuordnung erhalten");
    sessionStorage.setItem("Familienakte-Demo-v1:familienakte_ki_map", "erfundene Demo-Zuordnung");
  });
  await demoMenue(page, "Demo löschen und verlassen");
  await Promise.all([page.waitForURL(url => !url.searchParams.has("demo")), page.getByRole("button", { name: "Ja, fortfahren", exact: true }).click()]);
  await page.waitForLoadState("networkidle");
  await demoBereit(page);
  await step("Demo vollständig löschen: nur der benannte Testbereich verschwindet", async () => {
    assert.deepEqual(await documents(), before);
    const remains = await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory();
      return { folders: await Array.fromAsync(root.keys()), databases: (await indexedDB.databases()).map(db => db.name), keys: Object.keys(localStorage), sessionKeys: Object.keys(sessionStorage), ownMap: sessionStorage.getItem("familienakte_ki_map") };
    });
    assert.ok(!remains.folders.some(name => name.startsWith("Familienakte-Demo-v1:")));
    assert.ok(!remains.databases.some(name => name.startsWith("Familienakte-Demo-v1:")));
    assert.ok(!remains.keys.some(name => name.startsWith("Familienakte-Demo-v1:")));
    assert.ok(!remains.sessionKeys.some(name => name.startsWith("Familienakte-Demo-v1:")));
    assert.equal(remains.ownMap, "eigene Zuordnung erhalten");
  });
  const nativeContext = await browser.newContext(HANDY);
  await nativeContext.addInitScript(capacitorStub);
  await nativeContext.addInitScript(() => {
    window.__demoNativeCalls = 0;
    window.Capacitor.Plugins.FamilienakteTresor = { zustand: async () => { window.__demoNativeCalls++; return { status: "offen", id: "echter-tresor" }; } };
    window.Capacitor.Plugins.FamilienakteShare.pending = async () => { window.__demoNativeCalls++; return { items: [] }; };
  });
  const mobile = await nativeContext.newPage();
  await mobile.goto(app.base + "?demo=1", { waitUntil: "networkidle" });
  // Die laufende Demo steht als roter Knopf „DEMO ▾“ hinter dem Namen (2026-11-04), auch am Handy.
  await mobile.locator('.demo-knopf-schalter').waitFor({ timeout: 120000 });
  await footer(mobile, "Tresor & Backup");
  await step("Gestellte Android-Brücke: Demo liest weder echten Tresor noch Teilen-Eingang", async () => {
    await mobile.waitForTimeout(1800);
    assert.equal(await mobile.evaluate(() => window.__demoNativeCalls), 0);
    const accepted = await mobile.evaluate(() => window.FamilienakteApp.dateienUebergeben([new File(["Erfundener externer Eingang"], "Externer_Eingang.txt", { type: "text/plain" })]));
    assert.equal(accepted, false);
  });
  await step("Demo-Knopf auf schmalem Bildschirm ohne seitliches Überlaufen", async () => {
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await switchWorkspace(mobile, false);
    await demoBereit(mobile); assert.equal(await mobile.locator(".demo-knopf-schalter").count(), 0);
  });
  check(errors.length === 0, "Keine Browserfehler im Demo-/Echtwechsel", errors.join(" | "));
} catch (error) {
  const backend = process.env.DEMO_BACKEND || "opfs";
  const diagnostic = { error: error.stack || String(error), url: page?.url(), errors, text: await page?.locator("body").innerText().catch(() => "nicht erreichbar") };
  writeFileSync(`work/demo-${backend}-fehler.json`, JSON.stringify(diagnostic, null, 2));
  await page?.screenshot({ path: `work/demo-${backend}-fehler.png` }).catch(() => {});
  console.error("Demo-Diagnose:", JSON.stringify(diagnostic));
  throw error;
} finally { await context?.close(); await browser.close(); await app.stop(); rmSync(profile, { recursive: true, force: true }); }
process.exit(summary("Demo-Arbeitsbereich"));
