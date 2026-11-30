// Paket aus Datei-Organizer Pro über den Pro-Tresor (Klaus 30.11.2026): Datei als Übergabe, Sortierung als eigene Übergabe, nie als
// Unterlage. Gleich in welcher Reihenfolge: die Eingänge aus dem Organizer bekommen den Vorschlag, Bestätigtes trägt „organizerFertig“.
import { build } from "esbuild";
import { startApp, launchBrowser, DESKTOP, ready, step, summary } from "./_harness.mjs";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };
const app = await startApp(); const browser = await launchBrowser();
try {
  const page = await (await browser.newContext({ ...DESKTOP, serviceWorkers: "block" })).newPage();
  await page.goto(app.base); await ready(page);
  const quelle = (await build({ stdin: { contents: 'export * from "./app/pro-organizer.ts"; export * from "./app/pro-uebergabe.ts"; export * from "./app/stapel-ablage.ts"; export { organizerIndexText } from "./lib/organizer-uebernahme.ts";', resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "browser", target: "es2022", tsconfig: "tsconfig.json" })).outputFiles[0].text;
  await page.evaluate(async (q) => { const url = URL.createObjectURL(new Blob([q], { type: "text/javascript" })); window.__po = await import(url); }, quelle);
  const lauf = (sortierungZuerst) => page.evaluate(async (zuerst) => {
    const api = window.__po, tag = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
    const a = new File([`Erfundene Rechnung ${zuerst}`], `Rechnung ${zuerst}.txt`, { type: "text/plain" }), b = new File([`Erfundener Brief ${zuerst}`], `Brief ${zuerst}.txt`, { type: "text/plain" });
    const idx = new File([JSON.stringify({ format: "datei-organizer-index", fassung: 1, dateien: [
      { pfad: a.name, groesse: a.size, kategorie: "Versicherungen", schriftstueck: "Rechnung", frist: tag, sicherheit: { kategorie: "von dir" } },
      { pfad: b.name, groesse: b.size, kategorie: "Versicherungen", schriftstueck: "Brief", sicherheit: { kategorie: "bitte prüfen" } }] })], "organizer-index.json", { type: "application/json" });
    const nimm = async (f, n) => api.proUebergabeAnnehmen(await api.proUebergabeBauen(f, "datei-organizer", "familienakte", `organizer:${n}`, `do-${zuerst}-${n}`), f);
    if (zuerst) { const m = await api.proUebergabeBauen(idx, "datei-organizer", "familienakte", "organizer:index", `do-${zuerst}-idx`); await api.proOrganizerMerken(m, await api.organizerIndexText(idx)); await api.proOrganizerAbgleichen(); }
    const qa = await nimm(a, "a"), qb = await nimm(b, "b"); await api.proOrganizerAbgleichen();
    if (!zuerst) { const m = await api.proUebergabeBauen(idx, "datei-organizer", "familienakte", "organizer:index", `do-${zuerst}-idx`); await api.proOrganizerMerken(m, await api.organizerIndexText(idx)); }
    const n = await api.proOrganizerAbgleichen();
    const db = await api.stapelDatenbank();
    const alle = await new Promise((ok) => { const t = db.transaction("eingang"); const r = t.objectStore("eingang").getAll(); t.oncomplete = () => ok(r.result); }); db.close();
    const ea = alle.find((e) => e.id === qa.eingangId), eb = alle.find((e) => e.id === qb.eingangId);
    return { n, idxEingang: alle.some((e) => /organizer-index/.test(e.file?.name || "")), a: { bereich: ea?.uebergabeVorschlag?.lebensbereich, fertig: ea?.organizerFertig?.bereich, frist: ea?.organizerFertig?.fristen?.[0]?.dueAt, tag }, b: { vorschlag: !!eb?.uebergabeVorschlag, fertig: !!eb?.organizerFertig } };
  }, sortierungZuerst);
  for (const zuerst of [false, true]) await step(`Sortierung ${zuerst ? "vor" : "nach"} den Dateien: Vorschlag an beiden, nur Bestätigtes ist fertig, Sortierung kein Eingang`, async () => {
    const r = await lauf(zuerst);
    return soll(!r.idxEingang && r.a.bereich === "Versicherungen" && r.a.fertig === "Versicherungen" && r.a.frist === r.a.tag && r.b.vorschlag && !r.b.fertig, r) && JSON.stringify(r.a);
  });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Pro-Tresor: Paket aus dem Datei-Organizer"));
