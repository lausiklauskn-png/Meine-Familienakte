// B5 (HS2 10.12.2026): „Ablegen › Fotografieren › Mehrere Seiten“ zieht die Blätter gerade (Workflow PDF, wie bisher) und gibt
// sie dann dem Datei-Organizer – die eigene Stapel-Seite („Stapel scannen“, Parkliste FamilienakteStapel1) gibt es nicht mehr.
// Was noch in der alten Parkliste liegt, wird EINMAL sichtbar in den Eingang übernommen (nichts geht verloren).
import { STAPEL_VORGABE, FILTER_NAMEN, stapelHoeren, stapelStarten, type StapelEinst } from "./stapel";
import { stapelAlle, stapelDatei } from "./stapel-ablage";
import { vorgangEnde, vorgangMelden } from "../lib/hintergrund";
import { workspaceName, workspaceStorage } from "../lib/demo-workspace.ts";
import type { DocumentScanPdfFile } from "../lib/document-scan";

/** Einstellungen des Geradeziehens (Filter, Schärfe) – wie bisher je Gerät gemerkt („fa_stapel_einst_v1“). */
export function stapelEinst(): StapelEinst {
  try { const e = JSON.parse(workspaceStorage.getItem("fa_stapel_einst_v1") || "null"); if (e && e.filter in FILTER_NAMEN) return { ...STAPEL_VORGABE, ...e, schaerfe: Math.max(0, Math.min(100, Number(e.schaerfe) || 0)), zusammen: false }; } catch { /* Werkseinstellung */ }
  return { ...STAPEL_VORGABE };
}

export const ZUSCHNEIDEN = { id: "stapel-zuschneiden", name: "Blätter gerade ziehen" } as const;

/** Zieht jedes Foto gerade (PDF bleibt, wie es ist). Ein Blatt, bei dem die Verfahren uneins sind, behält das ganze Foto und heißt
 *  „… (Ecken prüfen)“ – so sieht man es im Organizer. Fortschritt: ein benannter Balken (B7). */
export async function stapelZuschneiden(dateien: File[]): Promise<File[]> {
  const aus: File[] = [];
  const begleit: Array<{ pdf: File; original: File; bearbeitung?: string }> = [];
  vorgangMelden({ ...ZUSCHNEIDEN, n: 0, gesamt: dateien.length });
  const weg = stapelHoeren((l) => { if (l.zustand === "laeuft" || l.zustand === "angehalten") vorgangMelden({ ...ZUSCHNEIDEN, n: l.i, gesamt: l.n, text: l.aktuell }); });
  try {
    await stapelStarten(dateien, async (e) => {
      const f = e.sicher || /\(Ecken prüfen\)/.test(e.file.name) ? e.file : new File([e.file], e.file.name.replace(/(\.[^.]+)?$/, " (Ecken prüfen)$1"), { type: e.file.type, lastModified: e.file.lastModified });
      aus.push(f);
      // Klaus 10.12. (HS2): das Original-Foto geht still mit – als Begleitdatei des geraden PDFs, kein eigener Eintrag im Organizer.
      if (e.original && f !== e.original) begleit.push({ pdf: f, original: e.original, bearbeitung: e.bearbeitung });
    }, { einst: stapelEinst() });
  } finally { weg(); vorgangEnde(ZUSCHNEIDEN.id); }
  for (const b of begleit) { try { await begleitMerken(b.pdf, [b.original], b.bearbeitung); } catch { /* ohne Speicher: Original fehlt später, das PDF geht trotzdem */ } }
  return aus;
}

// ---------- Begleitdateien (Original-Fotos) bis zur Übergabe aus dem Organizer ----------
// Schlüssel = Name + Größe des PDFs (der Organizer gibt die Originale unverändert zurück). IndexedDB, damit ein Neuladen nichts
// verliert; was 30 Tage nicht abgeholt wird, entfällt.
const BEGLEIT_DB = "FamilienakteOrganizerBegleit1", BEGLEIT_FACH = "begleit", BEGLEIT_TAGE = 30;
type BegleitEintrag = { id: string; originale: Array<{ blob: Blob; name: string; typ: string }>; bearbeitung?: string; zeit: number };
const begleitSchluessel = (f: { name: string; size: number }) => `${f.name}|${f.size}`;
function begleitDb(): Promise<IDBDatabase> {
  return new Promise((ok, nein) => { const r = indexedDB.open(workspaceName(BEGLEIT_DB), 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(BEGLEIT_FACH)) r.result.createObjectStore(BEGLEIT_FACH, { keyPath: "id" }); }; r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
}
async function begleitTx<T>(modus: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await begleitDb();
  try { return await new Promise<T | undefined>((ok, nein) => { const t = db.transaction(BEGLEIT_FACH, modus); const r = f(t.objectStore(BEGLEIT_FACH)); t.oncomplete = () => ok(r ? r.result : undefined); t.onabort = () => nein(t.error); t.onerror = () => nein(t.error); }); }
  finally { db.close(); }
}
export async function begleitMerken(pdf: File, originale: File[], bearbeitung?: string) {
  const e: BegleitEintrag = { id: begleitSchluessel(pdf), originale: originale.map((o) => ({ blob: o, name: o.name, typ: o.type || "image/jpeg" })), bearbeitung, zeit: Date.now() };
  await begleitTx("readwrite", (s) => s.put(e));
}
/** Hängt an jede übergebene Datei ihr gemerktes Original (wie früher „Einordnen“ aus dem Stapel: Scan-Originale neben dem PDF) und
 *  vergisst den Eintrag. Dateien ohne Begleitdatei bleiben, wie sie sind. */
export async function begleitAnhaengen(dateien: File[]): Promise<File[]> {
  let alle: BegleitEintrag[] = [];
  try { alle = (await begleitTx<BegleitEintrag[]>("readonly", (s) => s.getAll() as IDBRequest<BegleitEintrag[]>)) || []; } catch { return dateien; }
  const grenze = Date.now() - BEGLEIT_TAGE * 864e5, nach = new Map(alle.filter((e) => e.zeit >= grenze).map((e) => [e.id, e]));
  const benutzt: string[] = [];
  const aus = dateien.map((d) => {
    const e = nach.get(begleitSchluessel(d)); if (!e) return d;
    benutzt.push(e.id);
    const f = new File([d], d.name, { type: d.type, lastModified: d.lastModified }) as DocumentScanPdfFile;
    f.documentScan = { source: "stapel", pageCount: Math.max(1, e.originale.length), keepOriginals: true, originals: e.originale.map((o) => new File([o.blob], o.name, { type: o.typ })), bearbeitung: e.bearbeitung };
    return f;
  });
  const weg = [...benutzt, ...alle.filter((e) => e.zeit < grenze).map((e) => e.id)];
  if (weg.length) { try { await begleitTx("readwrite", (s) => { for (const id of weg) s.delete(id); }); } catch { /* bleibt bis zum nächsten Mal */ } }
  return aus;
}

/** Alte Parkliste einmal in den Eingang (mit Original-Fotos, wie früher „Einordnen“). Gibt die Zahl zurück; 0 = nichts lag dort. */
export async function parklisteUebernehmen(einreihen: (dateien: File[], ids: string[]) => Promise<boolean>): Promise<number> {
  let alle: Awaited<ReturnType<typeof stapelAlle>>;
  try { alle = await stapelAlle(); } catch { return 0; }
  if (!alle.length) return 0;
  const dateien = alle.map((e) => { const d = stapelDatei(e); return /\s*\(Ecken prüfen\)/.test(d.name) ? Object.assign(new File([d], d.name.replace(/\s*\(Ecken prüfen\)/, ""), { type: d.type, lastModified: d.lastModified }), { documentScan: (d as File & { documentScan?: unknown }).documentScan }) : d; });
  return await einreihen(dateien, alle.map((e) => e.id)) ? alle.length : 0;
}
