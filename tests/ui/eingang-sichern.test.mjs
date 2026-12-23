// Nur erfundene Unterlagen. Echter Browser mit wieder geöffnetem Profil:
// Arbeitsstand, Originalbytes, unterbrochene Analyse und Transaktionsabbruch.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, wartenBis, DESKTOP, ROOT, startApp, footer, step, summary } from "./_harness.mjs";
import { eingangOffenSkript } from "./_harness.mjs";

const app = await startApp();
const profil = mkdtempSync(path.join(tmpdir(), "fa-eingang-"));
const pdf = Array.from(readFileSync(path.join(ROOT, "tests/testdateien/Garantiebeleg_Waschautomat_Lavorix.pdf")));
let context, page, fehlgeschlagen = false;
const fehler = [], konsole = [];
async function probe(name, fn) {
  if (await step(name, fn) === false) {
    fehlgeschlagen = true;
    const info = { name, profil, url: page.url(), fehler, konsole, text: await page.locator("body").innerText().catch(() => "nicht lesbar") };
    writeFileSync(path.join(tmpdir(), "fa-eingang-fehler.json"), JSON.stringify(info, null, 2));
    console.error("Neustart-Diagnose:", JSON.stringify(info));
    throw new Error(name);
  }
}
async function starten() {
  context = await chromium.launchPersistentContext(profil, {
    ...DESKTOP, serviceWorkers: "block",
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  await context.addInitScript(eingangOffenSkript);
  page = context.pages()[0]; page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => fehler.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") konsole.push(m.text()); });
}
async function lesen() {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const r = indexedDB.open("FamilienakteStapel1");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result, t = db.transaction(["stapel", "eingang", "eingang-dateien"]);
      const s = t.objectStore("stapel").getAll(), e = t.objectStore("eingang").getAll(), d = t.objectStore("eingang-dateien").getAll();
      t.oncomplete = () => { db.close(); resolve({ stapel: s.result.map((x) => x.id), eingang: e.result, dateien: d.result.map((x) => x.id) }); };
      t.onabort = () => { db.close(); reject(t.error); };
    };
  }));
}
async function eingang() {
  await page.goto(app.base);
  // Nach einem echten Profil-Neustart ist der Beispieldaten-Hinweis kein Bereitschaftssignal.
  // Die Probe wartet danach auf den konkreten wiederhergestellten Eingang und seine Bytes.
  await page.waitForSelector(".site-brand-version");
  await footer(page, "Eingang");
}
try {
  await starten();
  // Vor dem ersten App-Start die alte Datenbankfassung mit einem echten PDF anlegen.
  await page.goto(new URL("manifest.webmanifest", app.base).href);
  await page.evaluate((bytes) => new Promise((resolve, reject) => {
    const r = indexedDB.open("FamilienakteStapel1", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("stapel", { keyPath: "id" });
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result, t = db.transaction("stapel", "readwrite");
      t.objectStore("stapel").put({ id: "alt-1", name: "Garantiebeleg_Waschautomat_Lavorix.pdf", pdf: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), sicher: true, grund: "Erfundene Probe", quelle: "pdf", groesse: bytes.length, zeit: new Date().toISOString() });
      t.oncomplete = () => { db.close(); resolve(); }; t.onabort = () => reject(t.error);
    };
  }), pdf);
  await eingang();
  // B5 (10.12.2026): die Stapel-Seite gibt es nicht mehr – die alte Parkliste kommt beim Start einmal sichtbar in den Eingang.
  await probe("Alte Stapel-Ablage wird beim Start ohne Verlust in den Eingang übernommen (Meldung sichtbar)", async () => {
    await wartenBis(page, () => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction(["stapel", "eingang"]); const s = t.objectStore("stapel").count(), e = t.objectStore("eingang").count(); t.oncomplete = () => { r.result.close(); ok(s.result === 0 && e.result === 1); }; }; r.onerror = () => ok(false); }), null, { timeout: 60000, polling: 500 });
    const state = await lesen();
    assert.equal(state.eingang.length, 1); assert.equal(state.dateien.length, 1); assert.equal(state.stapel.length, 0);
    assert.equal(state.eingang[0].file.size, pdf.length);
    assert.deepEqual(Object.keys(state.eingang[0].file).sort(), ["lastModified", "name", "size", "type"]);
    const meldung = (await page.locator("[aria-live]").allInnerTexts()).join(" ");
    assert.match(meldung, /1 Blatt aus dem alten „Stapel scannen“ steht jetzt im Eingang/);
    await page.waitForFunction(() => document.querySelector(".intake-queue-item button.primary")?.disabled === false);
  });
  await context.close();
  await starten(); await eingang();
  await probe("Neustart erhält den Eingang und die Originaldatei bytegleich", async () => {
    await page.locator(".intake-queue-item button", { hasText: "Zuordnung prüfen" }).waitFor();
    await page.waitForFunction(() => document.querySelector(".intake-queue-item button.primary")?.disabled === false);
    const bytes = await page.evaluate(() => new Promise((resolve, reject) => {
      const r = indexedDB.open("FamilienakteStapel1");
      r.onsuccess = () => {
        const db = r.result, t = db.transaction("eingang-dateien"), d = t.objectStore("eingang-dateien").getAll();
        t.oncomplete = async () => { db.close(); try { resolve(Array.from(new Uint8Array(await d.result[0].file.arrayBuffer()))); } catch (e) { reject(e); } };
      };
    }));
    assert.deepEqual(bytes, pdf);
  });
  await probe("Zurückgestellter Arbeitsstand bleibt nach Neuladen erhalten", async () => {
    await page.locator(".intake-queue-item button", { hasText: "Zurückstellen" }).click();
    await page.locator(".intake-queue-item .badge", { hasText: "Zurückgestellt" }).waitFor();
    await eingang();
    await page.locator(".intake-queue-item .badge", { hasText: "Zurückgestellt" }).waitFor();
  });
  await probe("Nach bestätigter Übernahme wird die Arbeitskopie freigegeben", async () => {
    await page.locator(".intake-queue-item button", { hasText: "Zuordnung prüfen" }).click();
    await page.locator(".intake-modal button[type=submit]").click();
    await page.locator(".intake-modal").waitFor({ state: "detached" });
    await page.locator(".intake-queue-item .badge", { hasText: "Übernommen" }).waitFor();
    const state = await lesen();
    assert.equal(state.dateien.length, 0); assert.ok(state.eingang[0].savedDocumentId);
    await eingang();
    await page.locator(".intake-queue-item .badge", { hasText: "Übernommen" }).waitFor();
    assert.equal((await lesen()).dateien.length, 0);
  });
  await probe("Unterbrochene Analyse wird nach Browser-Neustart fortgesetzt", async () => {
    await page.evaluate(() => {
      // Nur diese Analyse anhalten, nicht die Kryptografie anderer Start-/Speichervorgänge.
      const lesen = File.prototype.arrayBuffer;
      File.prototype.arrayBuffer = function () {
        return this.name === "Neustart-Probe.txt" ? new Promise(() => {}) : lesen.call(this);
      };
      window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: [new File(["Erfundener Arbeitsstand"], "Neustart-Probe.txt", { type: "text/plain" })] } }));
    });
    await page.locator(".intake-queue-item", { hasText: "Neustart-Probe.txt" }).waitFor();
    assert.equal((await lesen()).dateien.length, 1);
    await context.close(); await starten(); await eingang();
    await page.waitForFunction(() => [...document.querySelectorAll(".intake-queue-item")].some((e) => /Neustart.Probe/.test(e.textContent) && !e.querySelector("button.primary")?.disabled));
    const state = await lesen();
    assert.ok(state.eingang.find((e) => e.file.name === "Neustart-Probe.txt")?.analysis);
  });
  // B5: die Stapel-Seite ist weg; derselbe Speicherweg (Stapel → Eingang in EINER Transaktion) läuft jetzt bei der Übernahme der
  // alten Parkliste beim Start. Bricht das Schreiben ab, bleibt das Blatt in der Parkliste und es entsteht kein Eingang.
  await probe("Abbruch nach erfolgreicher Schreibanfrage behält den Stapel und bestätigt keinen Eingang", async () => {
    const vorher = await lesen();
    await page.evaluate((bytes) => new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction("stapel", "readwrite"); t.objectStore("stapel").put({ id: "alt-2", name: "Speicherfehler-Probe.pdf", pdf: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), sicher: true, grund: "Erfundene Probe", quelle: "pdf", groesse: bytes.length, zeit: new Date().toISOString() }); t.oncomplete = () => { r.result.close(); ok(); }; t.onabort = () => nein(t.error); }; }), pdf);
    await page.evaluate(() => localStorage.setItem("probe-abbruch-eingang", "1"));
    await page.addInitScript(() => {
      if (localStorage.getItem("probe-abbruch-eingang") !== "1") return;
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        const r = put.apply(this, args);
        if (this.name === "eingang-dateien" && localStorage.getItem("probe-abbruch-eingang") === "1") r.addEventListener("success", () => { localStorage.removeItem("probe-abbruch-eingang"); window.__faAborted = true; this.transaction.abort(); }, { once: true });
        return r;
      };
    });
    await page.reload();
    await page.waitForFunction(() => window.__faAborted === true, null, { timeout: 60000 });
    await page.locator(".global-activity-row.activity-error").first().waitFor();
    const nachher = await lesen();
    assert.deepEqual(nachher.eingang.map((e) => e.id), vorher.eingang.map((e) => e.id));
    assert.deepEqual(nachher.stapel, ["alt-2"]);
    await footer(page, "Eingang");
    assert.equal(await page.locator(".intake-queue-item", { hasText: "Speicherfehler" }).count(), 0);
    // aufräumen für die nächsten Proben: der Eintrag bleibt in der Parkliste, wird erst beim nächsten Start übernommen
    await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction("stapel", "readwrite"); t.objectStore("stapel").delete("alt-2"); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  });
  await probe("Reihenfolge einer Dateiauswahl bleibt nach Neuladen erhalten", async () => {
    await eingang();
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([
      { name: "Reihenfolge-Alpha.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundener erster Brief") },
      { name: "Reihenfolge-Beta.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundener zweiter Brief") },
    ]);
    await page.waitForFunction(() => [...document.querySelectorAll(".intake-queue-item")].filter((e) => /Reihenfolge/.test(e.textContent) && e.querySelector("button.primary")?.disabled === false).length === 2);
    const namen = () => page.locator(".intake-queue-item .queue-zeile-titel").allTextContents();
    // Reihenfolge an den Kennungen der Eingänge (Titel anderer Eingänge können sich nach dem Neuladen noch ändern, z. B. wenn ihre Analyse
    // fertig wird – die Reihenfolge nicht). Nach dem Neuladen erst die ganze Liste abwarten, dann vergleichen (CI 15.12.: verglich zu früh).
    const kennungen = () => page.$$eval(".intake-queue-item", (l) => l.map((e) => e.id));
    const vorher = await namen(), vorherIds = await kennungen();
    assert.match(vorher[0], /Alpha/); assert.match(vorher[1], /Beta/);
    await eingang();
    await page.locator(".intake-queue-item", { hasText: "Reihenfolge" }).first().waitFor();
    await page.waitForFunction((n) => document.querySelectorAll(".intake-queue-item").length === n, vorherIds.length, { timeout: 30000 }).catch(() => undefined);
    const nachher = await namen(), nachherIds = await kennungen();
    assert.deepEqual(nachherIds, vorherIds, `Reihenfolge nach Neuladen: ${JSON.stringify(nachher)} statt ${JSON.stringify(vorher)}`);
    assert.match(nachher[0], /Alpha/); assert.match(nachher[1], /Beta/);
  });
  await probe("Keine unbehandelten Seitenfehler", () => assert.deepEqual(fehler, []));
} finally { await context?.close(); await app.stop(); if (!fehlgeschlagen) rmSync(profil, { recursive: true, force: true }); }
process.exitCode = summary("Eingang sichern");
