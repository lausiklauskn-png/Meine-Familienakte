// Rote Meldung „Browser-Datentresor (Dateispeicher) ist gerade nicht erreichbar (… removeEntry … modifications are not allowed)“
// (Private Akte 0.9.22, Kalender-Rahmen): die Schreibprobe beim Öffnen hieß in jedem Fenster gleich; hielt ein zweites Fenster sie
// offen, scheiterte removeEntry und der Tresor galt als unerreichbar. Nachgestellt: removeEntry auf Probedateien wird abgewiesen.
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, footer } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
const app = await startApp(); const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(windowStub);
  await context.addInitScript(() => {
    localStorage.setItem("mmi-browser-speicher", "opfs");
    const orig = FileSystemDirectoryHandle.prototype.removeEntry;
    FileSystemDirectoryHandle.prototype.removeEntry = function (name, ...rest) {
      if (String(name).startsWith(".schreibprobe")) return Promise.reject(new DOMException("Failed to execute 'removeEntry' on 'FileSystemDirectoryHandle': An attempt was made to modify an object where modifications are not allowed.", "NoModificationAllowedError"));
      return orig.call(this, name, ...rest);
    };
  });
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Fristen und Aufgaben").catch(() => footer(page, "Kalender"));
  await page.waitForTimeout(1500);
  await step("Probedatei in Benutzung: keine Meldung „nicht erreichbar“, Tresor arbeitet", async () => {
    const text = await page.locator("body").innerText();
    const r = await page.evaluate(async () => { try { const root = await navigator.storage.getDirectory(); const namen = []; for await (const n of root.keys()) namen.push(n); return namen; } catch (e) { return String(e); } });
    return soll(!/nicht erreichbar \(/.test(text) && !/modifications are not allowed/.test(text), { treffer: text.match(/.{0,80}nicht erreichbar.{0,80}/)?.[0], r });
  });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Browser-Tresor Probe"));
