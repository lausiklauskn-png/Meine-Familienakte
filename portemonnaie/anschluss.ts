// Anschluss des Portemonnaies an die Familienakte (2.28.149): welcher Tresor offen ist, Schreiben ohne Verlust, Internetschalter. Der Rechenkern und die Oberfläche kommen
// mit Pin aus der Privaten Akte (portemonnaie/HERKUNFT.json); hier steht nur, was in beiden Apps verschieden ist.
let tresor: FileSystemDirectoryHandle | null = null;
export const tresorSetzen = (h: FileSystemDirectoryHandle | null) => { tresor = h; };
export async function offenerTresor(): Promise<FileSystemDirectoryHandle> { if (!tresor) throw new Error("Die Akte ist noch nicht geöffnet."); return tresor; }

/** Wie in der Quelle: abgewiesen heißt „nichts geschrieben“ – neu lesen und noch einmal, zusammen höchstens rund 9 Sekunden. */
const erneutBar = (e: unknown) => /während des Abgleichs verändert|zwischenzeitlich (?:von einem anderen Vorgang )?(?:oder einem zweiten Fenster )?geändert|NotReadableError|could not be read/i.test(e instanceof Error ? `${e.name} ${e.message}` : String(e));
export async function registerErneut<T>(vorgang: () => Promise<T>): Promise<T> {
  for (let i = 1; ; i++) try { return await vorgang(); } catch (e) { if (i >= 14 || !erneutBar(e)) throw e; await new Promise((r) => setTimeout(r, Math.min(900, 40 * 2 ** (i - 1)) * (.5 + Math.random() / 2))); }
}
/** Änderungen nacheinander. Derselbe Name wie in der Privaten Akte: im Browser liegen beide Apps auf derselben Adresse und demselben Register. */
let kette: Promise<unknown> = Promise.resolve();
export function sperre<T>(vorgang: () => Promise<T>): Promise<T> {
  const locks = (globalThis.navigator as Navigator | undefined)?.locks; if (locks) return locks.request("pa-register-schreiben", vorgang) as Promise<T>;
  const lauf = kette.then(vorgang, vorgang); kette = lauf.catch(() => undefined); return lauf;
}

/** Internetschalter der App (Kopfleiste): steht er auf „aus“, geht auch der Abgleich nicht hinaus. */
const internetAus = () => { const b = (globalThis as unknown as { PBNetwork?: { ready: boolean; offline: boolean } }).PBNetwork; return !!b && (!b.ready || b.offline); };
export const INTERNET_AUS = "Das Internet für die App ist aus.";
type Lage = { an: boolean; fehler: string };
type Abgleich = { lage: () => Promise<Lage>; jetzt: () => Promise<Lage>; beginnen: (...a: never[]) => Promise<unknown>; einladen: (...a: never[]) => Promise<unknown>; beitreten: (...a: never[]) => Promise<unknown>; beenden: (alle: boolean) => Promise<unknown> };
export function nurMitInternet<A extends Abgleich>(a: A): A {
  const erst = <F extends (...x: never[]) => Promise<unknown>>(tun: F) => (async (...x: never[]) => { if (internetAus()) throw new Error(INTERNET_AUS); return tun(...x); }) as unknown as F;
  return { ...a, jetzt: async () => { if (!internetAus()) return a.jetzt(); const l = await a.lage(); return l.an ? { ...l, fehler: INTERNET_AUS } : l; }, beginnen: erst(a.beginnen), einladen: erst(a.einladen), beitreten: erst(a.beitreten), beenden: erst(a.beenden) };
}
