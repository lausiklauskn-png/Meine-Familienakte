// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/merk-db.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
// Kleine Merker im Browser (IndexedDB), die nur Zeit sparen: Vektoren der Suche, erkannter Text. 0.9.71: Ein voller Speicher meldet sich oft erst beim Festschreiben, und zwar nur als „abort“ – wer allein auf
// „error“ hört, wartet dann endlos (gefunden in der Bedeutungssuche, das Tablet war fast voll). Hier endet jeder Zugriff, auch wenn der Browser gar nichts sagt.
export class MerkFehler extends Error { constructor(readonly voll: boolean, grund: string) { super(grund); this.name = "MerkFehler"; } }
const FRIST = 8000;
const fehler = (e: unknown) => { const n = String((e as DOMException | null)?.name || ""), m = String((e as Error | null)?.message || n || "ohne Antwort"); return new MerkFehler(/Quota/i.test(n + m), m); };
const mitFrist = <T>(tun: (ja: (w: T) => void, nein: (e: unknown) => void) => void) => new Promise<T>((ja, nein) => {
  const uhr = setTimeout(() => nein(fehler(null)), FRIST); const zu = <W>(f: (w: W) => void) => (w: W) => { clearTimeout(uhr); f(w); };
  try { tun(zu(ja), zu((e: unknown) => nein(e instanceof MerkFehler ? e : fehler(e)))); } catch (e) { zu((x: unknown) => nein(fehler(x)))(e); }
});
export const merkOeffnen = (name: string, fach: string) => mitFrist<IDBDatabase>((ja, nein) => {
  const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(fach); r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); r.onblocked = () => nein(new Error("belegt"));
});
/** Ein Zugriff; fertig heißt festgeschrieben. */
export const merkZugriff = <T>(db: IDBDatabase, fach: string, art: IDBTransactionMode, tun: (o: IDBObjectStore) => IDBRequest<T> | void) => mitFrist<T | undefined>((ja, nein) => {
  const t = db.transaction(fach, art), r = tun(t.objectStore(fach)); t.oncomplete = () => ja(r ? r.result : undefined); t.onerror = () => nein(t.error); t.onabort = () => nein(t.error);
});
