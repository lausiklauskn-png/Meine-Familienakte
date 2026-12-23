// Entwurf im PDF-Arbeitsraum (2.28.135, HS5 22.12.2026, Datenverlust): die Brücke (public/apps/fa-wfpdf-bruecke.js) sichert Eingetragenes je Unterlage
// laufend im Speicher der App auf DIESEM Gerät – nie im Tresor, nie in einer Sicherung. Hier: nachsehen, verwerfen, nach 30 Tagen löschen.
import type { PdfQuelle } from "../lib/pdf-bearbeitung";
import { ausfuellEntwuerfeAufraeumen, ausfuellEntwurfLoeschen } from "./ausfuell-entwurf.ts";

export const ENTWURF_DB = "FamilienakteWfpdfEntwurf1", ENTWURF_NOT = "fa_wfpdf_entwurf_notstand", ENTWURF_TAGE = 30;
/** 2.28.138: Markierungen, die beim Ende der App noch nicht in der PDF standen (Notstand aus Workflow PDF Pro 1.0.32, Name von der Brücke). `ablage` = Unterlage, `sitzung` beginnt mit der Zeit zur Basis 36. */
export const STRICHE_DB = "FamilienakteStricheRaum1";
export type WfpdfEntwurf = { zeit: number; name: string; checksum: string };
export const entwurfSchluessel = (q: Pick<PdfQuelle, "vaultId" | "dokumentId">) => `${q.vaultId}|${q.dokumentId}`;

const oeffnen = () => new Promise<IDBDatabase>((ok, nein) => {
  const r = indexedDB.open(ENTWURF_DB, 1);
  r.onupgradeneeded = () => { for (const n of ["kopf", "dateien"]) r.result.createObjectStore(n, { keyPath: "id" }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); r.onblocked = () => nein(new Error("Entwurfsspeicher belegt"));
});
async function mit<T>(modus: IDBTransactionMode, f: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await oeffnen();
  try {
    return await new Promise((ok, nein) => { const t = db.transaction(["kopf", "dateien"], modus), q = f(t); t.oncomplete = () => ok(q ? q.result : undefined); t.onerror = t.onabort = () => nein(t.error); });
  } finally { db.close(); }
}
type Strich = { nr: number; ablage?: string; sitzung?: string };
const stricheLoeschen = (weg: (s: Strich) => boolean) => new Promise<void>((ok, nein) => {
  const r = indexedDB.open(STRICHE_DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("schritte", { keyPath: "nr", autoIncrement: true }); };
  r.onerror = () => nein(r.error); r.onblocked = () => nein(new Error("Entwurfsspeicher belegt"));
  r.onsuccess = () => {
    const db = r.result, t = db.transaction("schritte", "readwrite"); t.objectStore("schritte").openCursor().onsuccess = (e) => { const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result; if (!c) return; if (weg(c.value as Strich)) c.delete(); c.continue(); };
    t.oncomplete = () => { db.close(); ok(); }; t.onerror = t.onabort = () => { db.close(); nein(t.error); };
  };
});
type Not = WfpdfEntwurf & { id: string };
const notLesen = (): Not | null => { try { const n = JSON.parse(localStorage.getItem(ENTWURF_NOT) || "null"); return n && typeof n.id === "string" ? n : null; } catch { return null; } };
const abgelaufen = (zeit: number, jetzt: number) => !(zeit > jetzt - ENTWURF_TAGE * 86_400_000);

/** Entwurf zu dieser Unterlage, sonst null. Scheitert das Lesen, wirft es – der Aufrufer öffnet dann nicht still ohne Entwurf. */
export async function entwurfLesen(q: PdfQuelle, jetzt = Date.now()): Promise<WfpdfEntwurf | null> {
  const id = entwurfSchluessel(q), not = notLesen();
  const kopf = await mit<WfpdfEntwurf>("readonly", (t) => t.objectStore("kopf").get(id));
  const e = [kopf, not?.id === id ? not : null].filter((x): x is WfpdfEntwurf => !!x).sort((a, b) => b.zeit - a.zeit)[0];
  if (!e) return null;
  if (abgelaufen(e.zeit, jetzt)) { await entwurfLoeschen(q); return null; }
  return { zeit: e.zeit, name: e.name, checksum: e.checksum };
}
export async function entwurfLoeschen(q: Pick<PdfQuelle, "vaultId" | "dokumentId">) {
  const id = entwurfSchluessel(q);
  if (notLesen()?.id === id) localStorage.removeItem(ENTWURF_NOT);
  await mit("readwrite", (t) => { t.objectStore("kopf").delete(id); t.objectStore("dateien").delete(id); }); await stricheLoeschen((s) => s.ablage === id);
}
/** Unterlage endgültig gelöscht → ihre Entwürfe auch, hier und im Fenster „Ausfüllen“ (nach „Aussortieren“ noch nicht, das lässt sich zurückholen). */
export async function entwuerfeMitloeschen(vaultId: string, dokumentIds: string[]) { for (const dokumentId of dokumentIds) { ausfuellEntwurfLoeschen({ vaultId, dokumentId }); await entwurfLoeschen({ vaultId, dokumentId }); } }
/** Beim Start: Entwürfe älter als 30 Tage weg. Ergebnis: Zahl der gelöschten. */
export async function entwuerfeAufraeumen(jetzt = Date.now()): Promise<number> {
  let n = ausfuellEntwuerfeAufraeumen(jetzt); const not = notLesen(); if (not && abgelaufen(not.zeit, jetzt)) { localStorage.removeItem(ENTWURF_NOT); n++; }
  const alle = await mit<Array<WfpdfEntwurf & { id: string }>>("readonly", (t) => t.objectStore("kopf").getAll()) || [];
  const alt = alle.filter((e) => abgelaufen(e.zeit, jetzt)).map((e) => e.id);
  if (alt.length) await mit("readwrite", (t) => { for (const id of alt) { t.objectStore("kopf").delete(id); t.objectStore("dateien").delete(id); } });
  await stricheLoeschen((s) => abgelaufen(parseInt(String(s.sitzung || "").slice(0, 8), 36), jetzt));
  return n + alt.length;
}
