// 2.28.143 (Android-Fund, Auftrag der Hauptsitzung): die Akte merkt sich den gelesenen Registerstand. Er darf nie veraltet oder leer sein – eigene Akte ↔ Demo wechseln,
// Neustart, Schreiben aus einem zweiten Fenster, anderer Speicher. Geprüft mit großem Bestand (dann ist der Merker aktiv), im Dateispeicher des Browsers (OPFS) UND auf dem
// Weg älterer Android-Geräte (IndexedDB, ohne scheduler.yield). Gegenprobe: ein Merker ohne Abgleich mit der Datei (`__registerMerkerBlind`) zeigt den alten Stand. Im Dateispeicher ist die Demo eine Kopie der eigenen Akte, auf dem
// IndexedDB-Weg die Beispielfamilie (`demoKopieAnlegen`). Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bestandAnlegen, oeffnen } from "./_bestand-600.mjs";
import { demoUmschalten } from "./_demo.mjs";

const app = await startApp(); let browser;
const zahl = (p, z) => p.waitForFunction((z) => document.querySelector("[data-ak-unt-zahl]")?.textContent === z, String(z), { polling: 50, timeout: 90000 });
const altAndroid = () => { delete FileSystemFileHandle.prototype.createWritable; Object.defineProperty(window, "scheduler", { value: undefined }); };
const lesen = (p) => p.evaluate(async () => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault()); return { docs: d.documents.length, titel: d.documents.find((x) => x.id === "probe-dok-7")?.titel }; });
try {
  for (const [name, vorher] of [["Dateispeicher", null], ["älteres Android (IndexedDB)", altAndroid]]) {
    browser = await launchBrowser(); const ctx = await browser.newContext(DESKTOP); if (vorher) await ctx.addInitScript(vorher); const p = await ctx.newPage(); p.setDefaultTimeout(60000);
    await bestandAnlegen(p, app.base, { docs: 300, faelle: 40, fristen: 5 });
    await step(`${name}: Neustart zeigt alle 300 Unterlagen; der Merker ist aktiv (Register über 200 KB)`, async () => {
      await oeffnen(p, app.base, 300); await vaultFixture(p); const r = await lesen(p);
      const gross = await p.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); return (await (await (await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("00_Register")).getFileHandle("Familienakte_Register.json")).getFile()).size; });
      return soll(r.docs === 300 && gross > 200000, { ...r, gross }) && `${Math.round(gross / 1024)} KB`;
    });
    const inDemo = vorher ? 16 : 300, titelSetzen = (seite, t) => seite.evaluate(async (t) => { const f = window.__vaultFixture; await f.dokumenteTitelSetzen(await f.browserVault(), [{ id: "probe-dok-7", titel: t }], "von Hand"); }, t);
    await step(`${name}: Demo an → ${vorher ? "die 16 Beispiele" : "Kopie der eigenen 300"}, Demo aus → wieder die eigenen 300; zweimal, jede Seite behält ihren eigenen Stand`, async () => {
      const g = [];
      for (let i = 0; i < 2; i++) {
        const eigen = `Eigener Titel ${i}`; await vaultFixture(p); await titelSetzen(p, eigen); // danach ist die Kopie veraltet: die Demo muss frisch entstehen
        await demoUmschalten(p, true); await zahl(p, inDemo); await vaultFixture(p); const d = await lesen(p); g.push(d.docs === inDemo && d.titel === (vorher ? undefined : eigen));
        if (!vorher) { await titelSetzen(p, "Nur in der Demo"); g.push((await lesen(p)).titel === "Nur in der Demo"); }
        await demoUmschalten(p, false); await zahl(p, 300); await vaultFixture(p); const e = await lesen(p); g.push(e.docs === 300 && e.titel === eigen);
      }
      return soll(g.every(Boolean), g);
    });
    await step(`${name}: Demo an, App neu gestartet → ${inDemo}; zurück und neu gestartet → 300`, async () => {
      await demoUmschalten(p, true); await zahl(p, inDemo); await p.reload(); await zahl(p, inDemo); await demoUmschalten(p, false); await p.reload(); await zahl(p, 300); return true;
    });
    await step(`${name}: ein zweites Fenster schreibt – das erste liest danach den frischen Stand und überschreibt nichts; auch im Wechsel`, async () => {
      const q = await ctx.newPage(); q.setDefaultTimeout(60000); await oeffnen(q, app.base, 300); await vaultFixture(p); await vaultFixture(q); await lesen(p); await lesen(q); const gesehen = [];
      for (let i = 0; i < 4; i++) { const [von, nach] = i % 2 ? [q, p] : [p, q], t = `Titel Probe ${"ABCD"[i]}${"ABCD"[i]}`; // immer gleich lang: die Datei behält ihre Größe
        await von.evaluate(async (t) => { const f = window.__vaultFixture; await f.dokumenteTitelSetzen(await f.browserVault(), [{ id: "probe-dok-7", titel: t }], "von Hand"); }, t); const r = await lesen(nach); gesehen.push(r.titel === t && r.docs === 300); }
      await q.reload(); await zahl(q, 300); await q.close(); return soll(gesehen.every(Boolean), gesehen);
    });
    await step(`${name}: ein anderer Speicher im selben Fenster hat seinen eigenen Stand (leer bleibt leer, zurück sind es wieder 300)`, async () => {
      const r = await p.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), leer = await h.getDirectoryHandle(`probe-leer-${Date.now()}`, { create: true }), a = (await f.listLocalDocuments(h)).length, b = (await f.listLocalDocuments(leer)).length;
        await f.createLocalFamilyRecord(leer, { recordType: "case", data: { title: "Nur hier" }, status: "offen", source: "Probe", notes: null }); const c = await f.readLocalVaultData(leer), d = await f.readLocalVaultData(h); return { a, b, c: [c.documents.length, c.records.length], d: d.documents.length, faelle: d.records.filter((x) => x.data?.title === "Nur hier").length }; });
      return soll(r.a === 300 && r.b === 0 && r.c.join() === "0,1" && r.d === 300 && r.faelle === 0, r);
    });
    await step(`${name}: Gegenprobe – ein Merker ohne Abgleich mit der Datei zeigt nach dem Schreiben im zweiten Fenster den alten Stand`, async () => {
      const q = await ctx.newPage(); q.setDefaultTimeout(60000); await oeffnen(q, app.base, 300); await vaultFixture(p); await vaultFixture(q);
      await p.evaluate(() => { globalThis.__registerMerkerBlind = true; }); await lesen(p); await titelSetzen(q, "Aus dem zweiten Fenster"); const blind = (await lesen(p)).titel;
      await p.evaluate(() => { globalThis.__registerMerkerBlind = false; }); const frisch = (await lesen(p)).titel; await q.close(); return soll(blind !== "Aus dem zweiten Fenster" && frisch === "Aus dem zweiten Fenster", { blind, frisch });
    });
    await ctx.close(); await browser.close();
  }
} catch (e) { fail("Ablauf", String(e?.stack || e)); }
finally { await browser?.close().catch(() => undefined); await app.stop(); }
process.exit(summary("Register: immer der frische Stand (2.28.143)"));
