// 2.28.145 (HS-NEU 26.12.2026, Fund im Datei-Organizer, mindestens seit 0.4.44): endet die App kurz nach dem Trennen eines Scans hart (Android beendet sie, Absturz, Strom weg),
// fehlten die getrennten Briefe in der Liste, der Scan galt als fertig, und das Aufräumen beim nächsten Start löschte ihre Dateien in „_Organizer-Arbeit“ (die Originale blieben).
// Hier IM RAHMEN DER AKTE (Klon @ 0.4.62, Speicher unter den Namen der Akte, Ordner über das Plugin der Akte – die Dateien liegen in Node und überstehen das Ende).
// Wer trägt was? Die Liste sichert der Organizer selbst (`listeSichern`, Datenbank FamilienakteOrganizer1), ebenso den Merker „mit Absicht entfernt“ (`fa_do-briefe-weg-v1`); die Akte
// gibt nur Speicher und Ordner. „Hart“ = ab diesem Augenblick schreibt nichts mehr, weder App-Speicher noch Merker noch Ordner.
//   Gegenprobe im Lauf: Schalter `__ohneSichernAlt`. Ganzer alter Stand: KLON=<Ordner mit dem Klon aus 2.28.144> → ROT.
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, fail } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

const lib = {}; new Function("exports", "module", "define", readFileSync("public/wfpdf/pdf-lib.min.js", "utf8"))(lib, { exports: lib }, undefined);
const ABS = [["Stadtwerke Musterhausen", "Jahresabrechnung Strom"], ["Beispiel BKK", "Ihr Antrag auf Kostenübernahme"], ["Finanzamt Probestadt", "Einkommensteuer 2025"], ["Autohaus Erfunden GmbH", "Inspektion Ihres Fahrzeugs"], ["Gemeinde Musterdorf", "Grundsteuerbescheid 2027"]];
const pdf = await lib.PDFDocument.create(), schrift = await pdf.embedFont(lib.StandardFonts.Helvetica);
for (const [i, [name, betreff]] of ABS.entries()) { const s = pdf.addPage([595, 842]); [[name, 800, 360], [`${name} · Werkstraße ${i + 1} · 5432${i} Musterhausen`, 735, 70], ["Frau Mia Probe", 705, 70], ["Am Teich 8a", 688, 70], ["34567 Erfundenhausen", 671, 70], [`Musterhausen, 0${i + 1}.0${i + 1}.2026`, 600, 380], [`Betreff: ${betreff}`, 560, 70], ["Sehr geehrte Damen und Herren,", 520, 70], ["wir danken Ihnen für Ihr Schreiben und teilen Ihnen Folgendes mit.", 490, 70], ["Bitte prüfen Sie die beigefügten Angaben sorgfältig.", 470, 70], ["Mit freundlichen Grüßen", 300, 70], [name, 270, 70]].forEach(([t, y, x]) => s.drawText(t, { x, y, size: 11, font: schrift })); }
const SCAN = Buffer.from(await pdf.save({ useObjectStreams: false })), N = ABS.length;

/** Ordner des Geräts in Node (überstehen das Ende der App); Aktionen und Fehlercodes wie FamilienakteOrdnerPlugin.java. */
function geraet() {
  const st = { dateien: { "Scan_007.pdf": SCAN }, entfernt: [], offen: {}, nr: 0, tot: false }, F = (code) => { throw new Error(code); };
  st.rufen = async (op, a) => {
    if (st.tot) return new Promise(() => {});
    switch (op) {
      case "ordnerWaehlen": case "ordnerOeffnen": return { token: "T1", name: "Scans", erreichbar: true };
      case "ordnerMerken": return { ort: "ORT:Scans" };
      case "ordnerListe": { const v = a.pfad ? `${a.pfad}/` : "", m = new Map(); for (const [n, b] of Object.entries(st.dateien)) if (n.startsWith(v)) { const [k, ...r] = n.slice(v.length).split("/"); m.set(k, r.length ? { name: k, art: "ordner", groesse: 0 } : { name: k, art: "datei", groesse: b.length }); } if (a.pfad && !m.size) F("FA_NICHT_GEFUNDEN"); return { eintraege: [...m.values()] }; }
      case "dateiInfo": { const b = st.dateien[a.pfad]; if (!b) F("FA_NICHT_GEFUNDEN"); return { art: "datei", groesse: b.length }; }
      case "ordnerAnlegen": return { ok: true };
      case "dateiLesen": { const b = st.dateien[a.pfad]; if (!b) F("FA_NICHT_GEFUNDEN"); return { data: b.subarray(a.offset, a.offset + a.laenge).toString("base64") }; }
      case "dateiBeginn": { const id = `w${++st.nr}`; st.offen[id] = { pfad: a.pfad, t: [], n: 0 }; return { id }; }
      case "dateiAnhaengen": { const u = Buffer.from(a.data, "base64"), o = st.offen[a.id]; o.t.push(u); o.n += u.length; return { size: o.n }; }
      case "dateiFertig": { const o = st.offen[a.id], b = Buffer.concat(o.t); st.dateien[o.pfad] = b; return { size: b.length, sha256: createHash("sha256").update(b).digest("hex") }; }
      case "arbeitEntfernen": st.entfernt.push(a.pfad); delete st.dateien[a.pfad]; return { ok: true };
      case "speicherFrei": return { frei: 5e10 };
    }
    F("FA_UNBEKANNT");
  };
  st.briefe = () => Object.keys(st.dateien).filter((n) => /^_Organizer-Arbeit\/.* – Brief \d+ von \d+\.pdf$/.test(n));
  return st;
}
const app = await startApp(), browser = await launchBrowser(), basis = new URL(app.base).origin, KLON = process.env.KLON || "";
async function starten(g, alt) {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  if (KLON) await ctx.route("**/apps/organizer/**", (r) => { const f = path.join(KLON, decodeURIComponent(new URL(r.request().url()).pathname.split("/apps/organizer/")[1]) || "index.html"); return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" }); });
  await ctx.exposeBinding("__ff", async (_q, op, a) => g.rufen(op, a || {}));
  await ctx.addInitScript(`(() => { if (location.origin !== ${JSON.stringify(basis)}) return; if (window.top === window) {` + capacitorStub + `
    window.Capacitor.getPlatform = () => "android"; window.Capacitor.Plugins.FamilyFolders = Object.fromEntries(["ordnerWaehlen", "ordnerOeffnen", "ordnerMerken", "ordnerListe", "dateiInfo", "ordnerAnlegen", "dateiLesen", "dateiBeginn", "dateiAnhaengen", "dateiFertig", "arbeitEntfernen", "speicherFrei"].map((n) => [n, (a) => window.__ff(n, a || {})])); window.__tot = false; }
    ${alt ? "window.__ohneSichernAlt = true;" : ""}
    const tot = () => { try { return window.top.__tot; } catch { return false; } }, setz = Storage.prototype.setItem, weg = Storage.prototype.removeItem, put = IDBObjectStore.prototype.put, del = IDBObjectStore.prototype.delete;
    // die Akte beendet sich, sobald der Merker "wann" geschrieben ist (Name samt Vorsilbe der Akte)
    Storage.prototype.setItem = function (n, v) { if (tot()) return; setz.call(this, n, v); const w = window.top.__wann; if (w && String(n).replace(/^fa_/, "") === w.name && new Function("x", "return " + w.wenn)(JSON.parse(v))) window.top.__tot = true; };
    Storage.prototype.removeItem = function (n) { if (!tot()) weg.call(this, n); };
    IDBObjectStore.prototype.put = function (...a) { if (tot()) throw new Error("App beendet"); return put.apply(this, a); }; IDBObjectStore.prototype.delete = function (...a) { if (tot()) throw new Error("App beendet"); return del.apply(this, a); };
  })();`);
  const p = await ctx.newPage(); p.setDefaultTimeout(30000); p.on("dialog", (d) => void d.accept()); await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); return { ctx, p };
}
const neuLaden = async (p, weg) => { await weg(); await p.locator('[data-ablegen-knopf], [data-organizer-seite="bereit"]').first().waitFor({ state: "attached", timeout: 60000 }); await p.waitForTimeout(1500); if (await p.locator("[data-organizer-seite]").count()) await rahmen(p).locator("[data-ablage], [data-nachtlauf]").first().waitFor({ timeout: 60000 }); else await oeffnen(p); };
const rahmen = (p) => p.frameLocator("[data-organizer-rahmen]");
async function oeffnen(p) { await p.locator("[data-ablegen-knopf]").click(); await p.locator('[data-ablegen="organizer"]').click(); await p.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 }); await rahmen(p).locator("[data-ablage], [data-nachtlauf]").first().waitFor({ timeout: 60000 }); }
const liste = (p) => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteOrganizer1"); r.onsuccess = () => { const db = r.result; if (![...db.objectStoreNames].includes("kv")) { db.close(); return ok([]); } const q = db.transaction("kv").objectStore("kv").get("zustand"); q.onsuccess = () => { db.close(); ok((q.result?.dateien || []).map((d) => d.pfad)); }; }; r.onerror = () => ok([]); }));
const warte = async (f, ms = 20000) => { for (const ab = Date.now(); Date.now() - ab < ms;) { if (await f()) return true; await new Promise((ok) => setTimeout(ok, 250)); } return false; };
const brief = (n) => / – Brief \d+ von \d+\.pdf$/.test(n);
/** Automatischer Lauf bis zum harten Ende, dann Neustart im selben Speicher. */
async function hart(wann, alt = false) {
  const g = geraet(), { ctx, p } = await starten(g, alt); await oeffnen(p);
  await rahmen(p).locator("[data-dateien-eingabe]").setInputFiles([{ name: "alt.txt", mimeType: "text/plain", buffer: Buffer.from("Erfundene alte Notiz") }]); await warte(async () => (await liste(p)).includes("alt.txt")); await p.waitForTimeout(1000);
  await rahmen(p).locator("[data-ablage]").first().click(); await rahmen(p).locator("[data-nachtlauf-starten]").first().waitFor(); await p.evaluate((w) => { window.__wann = w; }, wann);
  await rahmen(p).locator("[data-nachtlauf-starten]").first().click(); await p.waitForFunction(() => window.__tot, null, { timeout: 120000 }); const beimEnde = g.briefe().length;
  g.tot = true; await p.goto(`${app.base}version.json`).catch(() => {}); g.tot = false; await neuLaden(p, () => p.goto(app.base, { waitUntil: "networkidle" })); await p.waitForTimeout(2500);
  return { g, ctx, p, beimEnde };
}
const FERTIG = { name: "do-motor-v1", wenn: "(x.erledigt || []).length > 0" }, ZWEITER = { name: "do-stapel-briefe-v1", wenn: "(Object.values(x)[0] || []).length === 2" };
try {
  for (const [titel, wann] of [["Ende, sobald der Scan als fertig gilt", FERTIG], ["Ende nach dem zweiten Brief", ZWEITER]])
    await step(`${titel}: nach dem Neustart stehen alle Briefe in der Liste, ihre Dateien liegen da, nichts doppelt, der Scan ist unberührt`, async () => {
      const { g, ctx, p, beimEnde } = await hart(wann), los = rahmen(p).locator("[data-nachtlauf-starten]:visible").first(); if (wann === ZWEITER && !await rahmen(p).locator('[data-nachtlauf="laeuft"], [data-nachtlauf="fertig"]').count()) await los.click({ timeout: 5000 }).catch(() => {});
      await warte(async () => (await liste(p)).filter(brief).length >= N, 40000); await p.waitForTimeout(1500); const l = await liste(p), r = { beimEnde, liste: l.filter(brief).length, dateien: g.briefe().length, alt: l.includes("alt.txt"), doppelt: l.filter((n) => /_\d+\.pdf$|\(2\)/.test(n)), scan: g.dateien["Scan_007.pdf"]?.equals(SCAN), entfernt: g.entfernt };
      await ctx.close(); return soll(r.liste === N && r.dateien === N && r.alt && !r.doppelt.length && r.scan, r) && `${beimEnde} beim Ende, danach ${r.liste} in der Liste und ${r.dateien} Dateien`;
    });
  await step("Mit Absicht Entferntes (Papierkorb am Brief) räumt der nächste Start weg, ohne es als verloren zu nennen; der Merker steht unter dem Namen der Akte", async () => {
    const { g, ctx, p } = await hart(FERTIG); await warte(async () => (await liste(p)).filter(brief).length === N); const fort = (await liste(p)).find(brief);
    await p.evaluate(() => localStorage.setItem("fa_do-liste-offen-v1", JSON.stringify({ ordner: true, pruefen: true, fertig: true, arbeit: true, finden: true }))); await neuLaden(p, () => p.reload({ waitUntil: "networkidle" }));
    await rahmen(p).locator(`[data-ordner-zeile="${fort}"] button[title^="Aus dem Organizer"]`).click(); await warte(async () => !(await liste(p)).includes(fort)); await p.waitForTimeout(500); const merker = await p.evaluate(() => [localStorage.getItem("fa_do-briefe-weg-v1"), localStorage.getItem("do-briefe-weg-v1")]);
    await neuLaden(p, () => p.reload({ waitUntil: "networkidle" })); await warte(() => g.briefe().length === N - 1, 10000); await p.waitForTimeout(500); const r = { dateien: g.briefe().length, genannt: await rahmen(p).locator("[data-verwaist]").count(), liste: (await liste(p)).filter(brief).length, merker };
    await ctx.close(); return soll(r.dateien === N - 1 && !r.genannt && r.liste === N - 1 && (merker[0] || "").includes(fort) && merker[1] === null, r) && `${N - 1} bleiben`;
  });
  if (!KLON) await step("Gegenprobe (__ohneSichernAlt: Liste nicht zuerst gesichert): Briefe fehlen in der Liste, werden aber nicht mehr gelöscht, sondern genannt", async () => {
    const { g, ctx, p } = await hart(FERTIG, true); await p.waitForTimeout(3000); const l = (await liste(p)).filter(brief).length, r = { liste: l, dateien: g.briefe().length, genannt: (await rahmen(p).locator("[data-verwaist]").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 120) };
    await ctx.close(); return soll(l < N && r.dateien === N && /getrennte Briefe aus „Scan_007“/.test(r.genannt), r) && r.genannt;
  });
} catch (e) { fail("Ablauf", String(e?.stack || e).slice(0, 600)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer im Rahmen: hartes Ende (2.28.145)"));
