/** Angefangene Stapel speichern (2.28.115 Block D): IndexedDB „FamilienakteStapelStand1“, je Stand ein Eintrag; Dateien aus der Auswahl
 *  liegen als Blob dabei (nach einem Neustart sind die gewählten Dateien sonst weg). Form und Regeln: lib/stapel-kern/stand.ts.
 *  Die Oberfläche ruft nur merken / alle / holen / vergessen; Änderungen melden sich mit dem Ereignis STAND_EREIGNIS. */
import { standAbgelaufen, standAufraeumen, standeOrdnen, standLesen, type StapelStand } from "../stapel-werkzeug/kern/stand.ts"; // nur der kleine Teil (die Seite lädt ihn sofort)

export type AkteStand = StapelStand<File>;
export const STAND_EREIGNIS = "familienakte:stapel-stand";
const DB = "FamilienakteStapelStand1", FACH = "stand";

function db(): Promise<IDBDatabase | null> {
  return new Promise((ok) => {
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(FACH, { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); }
  });
}
async function tun<T>(art: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | null> {
  const d = await db(); if (!d) return null;
  return new Promise((ok) => {
    const t = d.transaction(FACH, art); const r = f(t.objectStore(FACH));
    t.oncomplete = () => { ok(r ? r.result : null); d.close(); }; t.onerror = t.onabort = () => { ok(null); d.close(); };
  });
}
/** Das Ereignis trägt, was sich geändert hat (gemerkter Stand bzw. gelöschte Kennung) – die Karte „Angefangene Stapel“ zeigt das sofort,
 *  statt erst nach dem Nachladen aus dem Speicher (Fund CI 16.12.: kurz nach „Später weitermachen“ stand dort noch der alte Schritt). */
export type StandAenderung = { stand?: AkteStand; weg?: string };
const melden = (detail: StandAenderung = {}) => { try { window.dispatchEvent(new CustomEvent<StandAenderung>(STAND_EREIGNIS, { detail })); } catch { /* ohne Fenster */ } };
/** Liste nach einer Änderung sofort fortschreiben (ohne Speicherzugriff); `offen` wie bei standeAlle. */
export function standeFortschreiben(liste: AkteStand[], a: StandAenderung | undefined, offen: ReadonlySet<string>): AkteStand[] {
  if (!a) return liste;
  if (a.weg) return liste.filter((s) => s.id !== a.weg);
  if (!a.stand) return liste;
  const s = standAufraeumen(a.stand, offen);
  return standeOrdnen([...(s ? [s] : []), ...liste.filter((x) => x.id !== a.stand!.id)]);
}

/** Stand speichern (überschreibt denselben `id`). false = nicht möglich (kein IndexedDB, Speicher voll). */
export async function standMerken(s: AkteStand): Promise<boolean> {
  const neu = { ...s, geaendert: new Date().toISOString() };
  const r = await tun("readwrite", (f) => f.put(neu));
  melden(r !== null ? { stand: neu } : {}); return r !== null;
}
/** Gemerkte Stände laufen über die Fassungs-Weiche (`standLesen`): ein Stand aus 2.28.115 (Fassung 1) öffnet ohne Verlust. */
export async function standHolen(id: string): Promise<AkteStand | null> { return standLesen<File>(await tun<unknown>("readonly", (f) => f.get(id))); }
export async function standVergessen(id: string) { await tun("readwrite", (f) => f.delete(id)); melden({ weg: id }); }

/** Alle angefangenen Stapel zum Anzeigen, neueste zuerst. Gelöscht wird hier nur, was zu alt ist; Briefe, die nicht mehr offen im
 *  Eingang stehen, werden nur ausgeblendet (beim Start ist der Eingang evtl. noch leer – sonst wäre der Stand weg). */
export async function standeAlle(offeneIds: ReadonlySet<string>): Promise<AkteStand[]> {
  const alle = ((await tun<unknown[]>("readonly", (f) => f.getAll())) || []).map((r) => standLesen<File>(r)).filter((s): s is AkteStand => !!s);
  const alt = alle.filter((s) => standAbgelaufen(s)).map((s) => s.id);
  if (alt.length) await tun("readwrite", (f) => { alt.forEach((id) => f.delete(id)); });
  return standeOrdnen(alle.filter((s) => !alt.includes(s.id)).map((s) => standAufraeumen(s, offeneIds)).filter((s): s is AkteStand => !!s));
}
