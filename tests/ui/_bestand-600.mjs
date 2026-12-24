// Nur Testvorbereitung: aus einem kleinen, über den echten Weg angelegten Register wird ein großes (erfundene Unterlagen, Vorgänge, erkannte Fristen) und direkt in den
// Speicher des Browsers geschrieben – so öffnet die App 600 Unterlagen, ohne dass die Probe sie einzeln ablegen muss.
import { ready } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

export async function bestandAnlegen(page, base, { docs = 600, faelle = 150, fristen = 25 } = {}) {
  await page.goto(base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async ({ docs, faelle, fristen }) => {
    const f = window.__vaultFixture, h = await f.browserVault(), doc = await f.saveLocalDocument(h, new File(["Erfundener Brief zur Probe."], "Muster.txt", { type: "text/plain" }), { category: "Wohnen", documentDate: "2015-01-01", notes: "FaWoGa: Haus & Wohnung · Dokumentart: Rechnung", titel: "Muster" });
    const ordner = await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("00_Register"), datei = await ordner.getFileHandle("Familienakte_Register.json"), i = JSON.parse(await (await datei.getFile()).text());
    const roh = i.documents.find((d) => d.id === doc.id), am = "2026-12-01T08:00:00.000Z", W = "vertrag rechnung beitrag angebot termin bestätigung wohnung strom wasser abrechnung zähler kunde nummer betrag monat jahr straße firma auskunft formular".split(" ");
    const art = ["Rechnung", "Schreiben", "Bescheid", "Vertrag", "Angebot"], ber = ["Haus & Wohnung", "Versicherungen", "Finanzen & Konten", "Energie & Versorgung", "Verträge & Abonnements"], nr = (p, n) => `${p}-${String(n).padStart(6, "0")}`;
    i.documents = Array.from({ length: docs }, (_, k) => ({ ...roh, id: `probe-dok-${k}`, checksum: `${k}`.padStart(64, "0"), originalName: `Brief ${k}.txt`, titel: `${art[k % 5]} · Musterfirma ${k % 60} · ${String(1 + (k % 28)).padStart(2, "0")}.03.${2010 + (k % 14)}`, documentDate: `${2010 + (k % 14)}-03-${String(1 + (k % 28)).padStart(2, "0")}`,
      notes: `FaWoGa: ${ber[k % 5]} · Dokumentart: ${art[k % 5]} · Absender: Musterfirma ${k % 60}`, textAuszug: `Musterfirma ${k % 60}\nKundennummer ${70000 + k}\n${Array.from({ length: 320 }, (_, w) => W[(k * 7 + w * 3) % W.length]).join(" ")}`, addedAt: am, updatedAt: am }));
    const satz = (id, recordType, status, data) => ({ id, recordType, createdAt: am, updatedAt: am, status, source: "Probe", notes: null, data });
    i.records = [...Array.from({ length: faelle }, (_, k) => satz(nr("VORG", k + 1), "case", "offen", { title: `Vorgang Muster ${k}`, caseType: "Vorgang" })), ...Array.from({ length: 60 }, (_, k) => satz(nr("ORG", k + 1), "organisation", "aktiv", { name: `Musterfirma ${k}` })),
      ...Array.from({ length: fristen }, (_, k) => satz(nr("FRIST", k + 1), "deadline", "offen", { title: `Frist: Brief ${k}`, dueAt: `2027-0${1 + (k % 9)}-15`, fristPruefung: { stand: "erkannt", weg: "kern", art: "zahlung", zitat: "zahlbar bis", seite: null, erste: null, zweite: null, zweiteZitat: "", abgleich: "gleich", erkanntAm: am, briefdatum: "2026-11-20", jahrErgaenzt: false } }))];
    const rel = (fromType, fromId, toType, toId, relationType) => ({ id: crypto.randomUUID(), fromType, fromId, toType, toId, relationType, createdAt: am, source: "Probe", notes: null });
    i.relations = i.documents.flatMap((d, k) => [rel("document", d.id, "organisation", nr("ORG", (k % 60) + 1), "Absender"), rel("document", d.id, "case", nr("VORG", (k % faelle) + 1), "gehört zu"), ...(k < fristen ? [rel("deadline", nr("FRIST", k + 1), "document", d.id, "basiert auf")] : [])]);
    i.sequences = { ...i.sequences, case: faelle, organisation: 60, deadline: fristen, VORG: faelle, ORG: 60, FRIST: fristen }; i.revision = (i.revision || 0) + 1; i.updatedAt = new Date().toISOString();
    const w = await datei.createWritable(); await w.write(JSON.stringify(i)); await w.close();
  }, { docs, faelle, fristen });
}
export const oeffnen = async (page, base, zahl) => { await page.goto(base, { waitUntil: "domcontentloaded" }); await page.waitForFunction((z) => document.querySelector("[data-ak-unt-zahl]")?.textContent === z, String(zahl), { polling: 50, timeout: 120000 }); };
/** Zeit vom Tipp, bis `bis` gilt (ms). */
export const dauer = (page, sel, bis) => page.evaluate(async ({ sel, bis }) => { const pruef = new Function(`return (${bis})`)(), t0 = performance.now(); const e = document.querySelector(sel); if (!e) throw new Error(`fehlt ${sel}`); e.click(); while (!pruef()) { if (performance.now() - t0 > 90000) return 90000; await new Promise((r) => requestAnimationFrame(r)); } return Math.round(performance.now() - t0); }, { sel, bis: String(bis) });
export const registerLesen = async (page) => { await vaultFixture(page); return page.evaluate(async () => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault()), l = d.records.filter((r) => r.recordType === "deadline"); return { docs: d.documents.length, offen: l.filter((r) => r.status === "offen").length, weg: l.filter((r) => r.status === "archiviert").length, fest: l.filter((r) => r.data.fristPruefung?.stand === "bestaetigt").length, korb: (await f.papierkorbLesen(await f.browserVault())).length, faelle: d.records.filter((r) => r.recordType === "case").length, rel: d.relations.length }; }); };
