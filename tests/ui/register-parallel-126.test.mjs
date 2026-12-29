// 2.28.126 (Hinweis der Privaten Akte über HS5: bei Abfrage der Liste alle 300 ms während des Speicherns fehlte danach ein Feld):
// (1) paralleles Lesen (listLocalDocuments alle 20 ms) während mehrfachem Speichern – jedes Dokument mit Titel steht danach im Register, kein Lesen
//     schlägt fehl, keine Liste verliert einen schon gespeicherten Eintrag; (2) zwei gleichzeitige Änderungen am selben Dokument (Titel + Bereich,
//     dazu ein Steuermerkmal) – alle drei landen (kurze Register-Änderungen lesen bei Konflikt neu und wiederholen). Gegenprobe alter Stand
//     (`__registerErneutAlt`): die gleichzeitige Änderung wird mit „zwischenzeitlich geändert“ abgewiesen, ein Feld fehlt. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser();
const seite = async (alt) => {
  const ctx = await browser.newContext(DESKTOP); if (alt) await ctx.addInitScript(() => { window.__registerErneutAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  return { ctx, page };
};
const parallel = (page) => page.evaluate(async () => {
  const f = window.__vaultFixture, h = await f.browserVault();
  const datei = new File(["Erfundene Rechnung zur Probe."], "Probe Parallel.txt", { type: "text/plain", lastModified: 1 });
  const doc = await f.saveLocalDocument(h, datei, { category: "Finanzen & Bank", documentDate: "2026-12-01", notes: null, titel: "Probe Parallel" });
  const ergebnis = await Promise.allSettled([
    f.dokumenteTitelSetzen(h, [{ id: doc.id, titel: "Probe Parallel – neuer Titel" }], "von Hand"),
    f.dokumenteBereichSetzen(h, [doc.id], "Haus & Wohnung"),
    f.dokumentSteuerSetzen(h, [{ id: doc.id, steuer: { stand: "ja", jahr: 2026, kategorie: "haus", cent: 1000, am: new Date().toISOString() } }]),
  ]);
  const d = (await f.readLocalVaultData(h)).documents.find((x) => x.id === doc.id);
  return { fehler: ergebnis.filter((r) => r.status === "rejected").map((r) => String(r.reason?.message || r.reason).slice(0, 90)), titel: d.titel, bereich: d.category, steuer: d.steuer?.kategorie || null };
});
try {
  await step("Lesen alle 20 ms während 6× Speichern: jedes Dokument mit Titel im Register, kein Lesefehler, keine Liste verliert einen Eintrag", async () => {
    const { ctx, page } = await seite(false);
    const r = await page.evaluate(async () => {
      const f = window.__vaultFixture, h = await f.browserVault();
      let laeuft = true, lesungen = 0, speichert = false, waehrend = 0; const fehler = [], verloren = []; let groesste = new Set();
      const leser = (async () => { while (laeuft) { try { const l = await f.listLocalDocuments(h); lesungen++; if (speichert) waehrend++; const ids = new Set(l.map((d) => d.id)); for (const id of groesste) if (!ids.has(id)) verloren.push(id); if (ids.size >= groesste.size) groesste = ids; } catch (e) { fehler.push(String(e?.message || e).slice(0, 80)); } await new Promise((r) => setTimeout(r, 20)); } })();
      const gespeichert = [];
      for (let i = 1; i <= 6; i++) { speichert = true; const d = await f.saveLocalDocument(h, new File([`Erfundener Brief Nummer ${i} zur Probe.`], `Probe Lesen ${i}.txt`, { type: "text/plain", lastModified: i }), { category: "Finanzen & Bank", documentDate: null, notes: `Art: Probe ${i}`, titel: `Probe Lesen ${i}` }); speichert = false; gespeichert.push(d.id); }
      laeuft = false; await leser;
      const docs = (await f.readLocalVaultData(h)).documents;
      return { lesungen, waehrend, fehler, verloren: [...new Set(verloren)], fehlt: gespeichert.filter((id) => { const d = docs.find((x) => x.id === id); return !d || !/^Probe Lesen/.test(d.titel || "") || !/Art: Probe/.test(d.notes || ""); }) };
    });
    await ctx.close();
    return soll(r.waehrend >= 3 && !r.fehler.length && !r.verloren.length && !r.fehlt.length, r) && `${r.lesungen} Lesungen, davon ${r.waehrend} während eines Speicherns; 6 Dokumente mit Titel und „Art“`;
  });
  await step("Drei gleichzeitige Änderungen am selben Dokument (Titel, Bereich, Steuer): alle drei gespeichert, keine abgewiesen", async () => {
    const { ctx, page } = await seite(false); const r = await parallel(page); await ctx.close();
    return soll(!r.fehler.length && r.titel === "Probe Parallel – neuer Titel" && r.bereich === "Haus & Wohnung" && r.steuer === "haus", r) && `${r.titel} · ${r.bereich} · Steuer ${r.steuer}`;
  });
  await step("Gegenprobe alter Stand (__registerErneutAlt): eine gleichzeitige Änderung wird abgewiesen, ein Feld fehlt", async () => {
    const { ctx, page } = await seite(true); const r = await parallel(page); await ctx.close();
    return soll(r.fehler.length >= 1 && /zwischenzeitlich/.test(r.fehler.join(" ")), r) && `abgewiesen: ${r.fehler.length} („${r.fehler[0]?.slice(0, 50)}…“)`;
  });
  // 2.28.139 (CI-Fund „fristen-sicher“): „Geprüft lokal speichern“ traf auf die im Hintergrund eingetragene Frist und wurde abgewiesen
  const ablegen = (page) => page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault(), datei = new File(["Erfundene Ladung zur Probe.".repeat(2000)], "Ladung Parallel.txt", { type: "text/plain", lastModified: 3 });
    const vorgang = await f.createLocalFamilyRecord(h, { recordType: "case", data: { title: "Probe-Vorgang" }, status: "offen", source: "Probe", notes: null }), P = FileSystemDirectoryHandle.prototype, echt = P.getFileHandle; let gestoert = 0;
    // während die Datei geschrieben wird, trägt ein anderer Vorgang eine Frist ein
    P.getFileHandle = async function (name, o) { const r = await echt.call(this, name, o); if (/Ladung/.test(name) && o?.create && !gestoert++) await f.createLocalScheduleBundle(h, { recordType: "deadline", title: "Frist im Hintergrund", dueAt: "2030-10-21", references: [] }); return r; };
    let fehler = "", id = ""; try { id = (await f.saveLocalDocument(h, datei, { category: "Finanzen & Bank", documentDate: "2026-12-01", notes: null, titel: "Ladung Parallel", assignmentLinks: [{ toType: "case", toId: vorgang.id, relationType: "gehört zu" }] })).id; } catch (e) { fehler = String(e?.message || e).slice(0, 90); } finally { P.getFileHandle = echt; }
    const d = await f.readLocalVaultData(h), text = id ? await (await f.readLocalDocumentFile(h, id)).text().catch(() => "") : "";
    return { gestoert, fehler, dok: d.documents.filter((x) => x.titel === "Ladung Parallel").length, frist: d.records.filter((x) => x.data?.title === "Frist im Hintergrund").length, bezug: d.relations.filter((x) => x.fromId === id && x.toId === vorgang.id).length, datei: text.length };
  });
  for (const alt of [false, true]) await step(alt ? "Gegenprobe alter Stand: das Ablegen wird abgewiesen, das Dokument fehlt" : "Ablegen, während ein anderer Vorgang eine Frist einträgt: Dokument (einmal), Verknüpfung, Datei und Frist sind da", async () => {
    const { ctx, page } = await seite(alt); const r = await ablegen(page); await ctx.close();
    return soll(alt ? /zwischenzeitlich/.test(r.fehler) && r.dok === 0 && r.frist === 1 : !r.fehler && r.gestoert >= 1 && r.dok === 1 && r.frist === 1 && r.bezug === 1 && r.datei === 54000, r) && JSON.stringify(r);
  });
  // 2.28.136 (CI-Fund auf #467): beim Ersetzen fehlt die Registerdatei für Millisekunden – das darf nie wie eine leere Akte aussehen
  const luecke = (page) => page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault(), P = FileSystemDirectoryHandle.prototype, echt = P.getFileHandle;
    const voll = (await f.listLocalDocuments(h)).length, erg = {};
    for (const art of ["NotFoundError", "NotReadableError"]) {
      // alter Stand: er wartet nicht – die Lücke besteht für das ganze Lesen (wie oft dabei gelesen wird, hat sich mit 2.28.143 geändert)
      let offen = window.__registerFehltAlt ? 1e9 : 3; P.getFileHandle = function (name, o) { if (name === "Familienakte_Register.json" && !o?.create && offen-- > 0) return Promise.reject(new DOMException("gerade ersetzt", art)); return echt.call(this, name, o); };
      try { erg[art] = (await f.listLocalDocuments(h)).length; } catch (e) { erg[art] = String(e?.name || e); } finally { P.getFileHandle = echt; }
    }
    // allererstes Schreiben: Datei schon da, aber noch leer
    { const G = FileSystemFileHandle.prototype, alt = G.getFile; let leer = window.__registerFehltAlt ? 1e9 : 3; G.getFile = function () { return this.name === "Familienakte_Register.json" && leer-- > 0 ? Promise.resolve(new File([""], this.name)) : alt.call(this); }; try { erg.leer = (await f.listLocalDocuments(h)).length; } catch (e) { erg.leer = String(e?.name || e); } finally { G.getFile = alt; } }
    const neu = await (await navigator.storage.getDirectory()).getDirectoryHandle(`leer-${Date.now()}`, { create: true }), ab = performance.now(); erg.neu = (await f.listLocalDocuments(neu)).length; erg.neuMs = Math.round(performance.now() - ab);
    return { voll, ...erg };
  });
  for (const alt of [false, true]) await step(alt ? "Gegenprobe alter Stand (__registerFehltAlt): in der Lücke ist die Akte leer bzw. nicht lesbar" : "Registerdatei fehlt für einen Augenblick (wird gerade ersetzt): die Liste bleibt voll; ein neuer Ordner ist sofort leer", async () => {
    const { ctx, page } = await seite(false); await page.evaluate((a) => { window.__registerFehltAlt = a; }, alt); const r = await luecke(page); await ctx.close();
    return soll(r.voll > 0 && r.neu === 0 && r.neuMs < 500 && (alt ? r.NotFoundError === "VaultRegisterError" /* 2.28.151: bis dahin „0 Unterlagen“; ein Verzeichnis, das fehlt, obwohl es da war, ist jetzt ein Fehler und nie eine leere Akte */ && r.NotReadableError === "NotReadableError" && typeof r.leer === "string" : r.NotFoundError === r.voll && r.NotReadableError === r.voll && r.leer === r.voll), r) && JSON.stringify(r);
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Register: paralleles Lesen und Ändern (2.28.126)"));
