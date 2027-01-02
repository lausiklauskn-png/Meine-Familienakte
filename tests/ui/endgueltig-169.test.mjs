// 2.28.169 (Hinweis HS-GELD): „Endgültig löschen“ heißt weg. Bis dahin standen Titel, Tag und Notiz eines gelöschten Termins weiter im Verzeichnis. Echter Speicher, alles erfunden.
// Was bleiben muss: er kommt nicht aus dem Kalender wieder, sein Kalendereintrag geht weg, und was nur im Papierkorb eines anderen Geräts liegt, bleibt ganz. GEGEN=1: wie bis 2.28.168 → rot
import { build } from "esbuild"; import path from "node:path"; import { startApp, launchBrowser, step, soll, summary, ROOT } from "./_harness.mjs";
const app = await startApp(), browser = await launchBrowser(), G = process.env.GEGEN || "";
const r = await build({ stdin: { contents: `export * as V from "./app/local-vault.ts"; export { abgleichPlan } from "./lib/kalender.ts"; export { einlesePlan } from "./lib/kalender-einlesen.ts";`, resolveDir: ROOT }, bundle: true, write: false, format: "esm", platform: "browser", target: "es2022", tsconfig: path.join(ROOT, "tsconfig.json"), logLevel: "error", loader: { ".css": "empty" } });
try {
  const p = await (await browser.newContext()).newPage(); await p.goto(`${app.base}manifest.webmanifest`);
  const e = await p.evaluate(async ([code, g]) => { if (g === "1") globalThis.__endgueltigAlt = true;
    const { V, abgleichPlan, einlesePlan } = await import(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))), A = await (await navigator.storage.getDirectory()).getDirectoryHandle("A", { create: true }), aus = {};
    const tag = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const neu = (title, n, mehr = {}) => V.createLocalScheduleBundle(A, { recordType: "task", references: [], title, dueAt: tag(n), dueTime: "15:00", notes: `Notiz zu ${title}`, kalenderEintragen: true, ...mehr }), satz = async (t) => (await V.readLocalVaultData(A)).records.find((x) => x.data.title === t), korb = async (t) => (await V.papierkorbLesen(A)).find((x) => x.titel === t);
    const text = async () => { const suche = async (d) => { for await (const x of d.values()) { if (x.kind === "directory") { const y = await suche(x); if (y) return y; } else if (x.name === "Familienakte_Register.json") return (await x.getFile()).text(); } return ""; }; return JSON.parse(await suche(A)); };
    for (const [t, n] of [["Xylophon Probe", 5], ["Quitte Probe", 6], ["Bleibt Probe", 7]]) await neu(t, n); const x = await satz("Xylophon Probe"), id = x.id, q = (await satz("Quitte Probe")).id, am = new Date().toISOString();
    await V.updateLocalScheduleKalender(A, [{ id, ziel: { anbieter: "google", kalenderId: "k" }, zuordnung: { anbieter: "google", kalenderId: "k", eintragId: "ev1", stand: "s", am } }]);
    await V.deleteLocalScheduleRecord(A, id); await V.deleteLocalScheduleRecord(A, q); aus.vorher = JSON.stringify(await text()).includes("Xylophon"); await V.papierkorbEndgueltig(A, [(await korb("Xylophon Probe")).id]);
    const reg = await text(), rest = reg.records.find((y) => y.id === id); aus.rest = rest; aus.wo = Object.entries(reg).filter(([, v]) => /xylophon/i.test(JSON.stringify(v))).map(([k]) => k); aus.tagWeg = !JSON.stringify(rest).includes(tag(5)); aus.andere = JSON.stringify(reg.records).includes("Quitte Probe");
    const d = await V.readLocalVaultData(A); aus.plan = abgleichPlan(d.records, { anbieter: "google", kalenderId: "k" }, { vorgabe: ["1d"], relations: d.relations }).filter((s) => s.recordId === id).map((s) => s.art);
    // kommt nicht aus dem Kalender wieder: weder unter seiner Nummer noch unter einer neuen mit demselben Titel, Tag und Uhrzeit
    const iso = (n) => new Date(`${tag(n)}T15:00:00`).toISOString(), t = (eintragId, titel, n) => ({ eintragId, kalenderId: "k", titel, beginn: iso(n), ende: null, ganztags: false, beschreibung: "", uid: "" });
    aus.holen = einlesePlan(d.records, [t("ev1", "Xylophon Probe", 5), t("ev9", "Xylophon Probe", 5), t("ev8", "Neu Probe", 8)], "google", { erledigt: reg.kalenderErledigt }).map((s) => `${s.art}:${s.termin?.eintragId || ""}`);
    // noch im Papierkorb: lässt sich ganz zurückholen
    await V.papierkorbWiederherstellen(A, (await korb("Quitte Probe")).id); const z = await satz("Quitte Probe"); aus.zurueck = z && z.status === "offen" && z.data.dueAt === tag(6); return aus; }, [r.outputFiles[0].text, G]);
  await step("Endgültig gelöscht: Titel, Tag und Notiz stehen nirgends mehr im Verzeichnis", async () => soll(e.vorher && !e.wo.length && e.tagWeg && !e.rest?.notes, e));
  await step("Sein Eintrag im verbundenen Kalender wird trotzdem noch entfernt", async () => soll(e.plan.join() === "entfernen", e.plan));
  await step("Er kommt nicht aus dem Kalender wieder; ein anderer neuer Termin schon", async () => soll(!e.holen.includes("anlegen:ev1") && !e.holen.includes("anlegen:ev9") && e.holen.includes("anlegen:ev8"), e.holen));
  await step("Was noch im Papierkorb liegt, bleibt ganz und lässt sich zurückholen", async () => soll(e.andere && e.zurueck, { andere: e.andere, zurueck: e.zurueck }));
} catch (x) { await step("Ablauf", async () => { throw x; }); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Endgültig gelöscht (2.28.169)"));
