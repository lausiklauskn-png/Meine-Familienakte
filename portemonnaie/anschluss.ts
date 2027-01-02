// Anschluss des Portemonnaies an die Familienakte (2.28.149): welcher Tresor offen ist, Schreiben ohne Verlust, Internetschalter. Der Rechenkern und die Oberfläche kommen
// mit Pin aus der Privaten Akte (portemonnaie/HERKUNFT.json); hier steht nur, was in beiden Apps verschieden ist.
//
// ⛔ Regel: das Portemonnaie gehört zu EINER offenen Akte. Wechselt sie (Ordner, OneDrive, Sperren, Demo), ist es erst einen Augenblick ohne Akte: was noch läuft, bricht beim nächsten Zugriff ab,
// und erst wenn alles Laufende zu Ende ist, gilt die neue. Sonst landete eine Buchung aus der einen Akte in der anderen (Fund der unabhängigen Prüfung, 29.12.2026).
export type OffeneAkte = { handle: FileSystemDirectoryHandle; /** bleibende Kennung der Akte: Abgleich und Bank-Mitteilungen gehören zu ihr */ kennung: string; /** Fehlt dem Verzeichnis etwas, schreibt das Portemonnaie nicht von selbst, bis es geklärt ist (app/local-vault.ts) */ rettung?: { rettungLage: () => "ungeklaert" | "offen" | "frei"; rettungAbwarten: () => Promise<unknown> } };
let akte: OffeneAkte | null = null, wechsel = 0; const laufend = new Set<Promise<unknown>>();
export const KEINE_AKTE = "Die Akte ist gerade nicht geöffnet.";
const offen = () => { if (!akte) throw new Error(KEINE_AKTE); return akte; };
export async function offenerTresor(): Promise<FileSystemDirectoryHandle> { return offen().handle; }
export const akteKennung = () => offen().kennung;
export const rettungHier = () => akte?.rettung;
/** Jeder Aufruf des Portemonnaies, der schreiben oder lesen kann, zählt als laufend, bis er fertig ist. */
export function laufen<T>(r: T): T { if (r && typeof (r as unknown as Promise<unknown>).then === "function") { const p = Promise.resolve(r as unknown as Promise<unknown>).catch(() => undefined); laufend.add(p); void p.then(() => laufend.delete(p)); } return r; }
/** Wechselt die Akte (oder schließt sie mit `null`). Wahr, wenn die neue gilt; falsch, wenn inzwischen schon wieder eine andere verlangt ist. */
export async function akteWechseln(neu: OffeneAkte | null): Promise<boolean> {
  const ich = ++wechsel; akte = null; if (!neu) return true;
  while (laufend.size) await Promise.all([...laufend]);
  // Der Abgleich hängt an seine Runde manchmal von selbst eine zweite an; auch die ist vorher zu Ende
  const locks = (globalThis.navigator as Navigator | undefined)?.locks; if (locks) await Promise.race([locks.request("fa-abgleich", () => undefined), new Promise((r) => setTimeout(r, 35000))]);
  if (ich !== wechsel) return false; akte = neu; return true;
}

/** Wie in der Quelle: abgewiesen heißt „nichts geschrieben“ – neu lesen und noch einmal, zusammen höchstens rund 9 Sekunden. Ist das Verzeichnis gerade nicht zu lesen, weil ein anderes Fenster es schreibt
 *  (REGISTER_FEHLT, 2.28.167), höchstens dreimal: jeder Versuch wartet selbst schon ein, zwei Sekunden. Nie, wenn feststeht, dass wirklich etwas fehlt – dann entscheidet der Mensch auf der Startseite. */
const fehltGerade = (e: unknown) => (e as { code?: unknown } | null)?.code === "REGISTER_FEHLT" && rettungHier()?.rettungLage() !== "offen" && !(globalThis as { __paFehltAlt?: boolean }).__paFehltAlt /* nur Gegenprobe */;
const erneutBar = (e: unknown) => /während des Abgleichs verändert|zwischenzeitlich (?:von einem anderen Vorgang )?(?:oder einem zweiten Fenster )?geändert|NotReadableError|could not be read/i.test(e instanceof Error ? `${e.name} ${e.message}` : String(e));
export async function registerErneut<T>(vorgang: () => Promise<T>): Promise<T> {
  for (let i = 1, fehlt = 0; ; i++) try { return await vorgang(); } catch (e) { if (i >= 14 || !(fehltGerade(e) ? ++fehlt <= 3 : erneutBar(e))) throw e; await new Promise((r) => setTimeout(r, Math.min(900, 40 * 2 ** (i - 1)) * (.5 + Math.random() / 2))); }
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
type Ruf = (...a: never[]) => Promise<unknown>;
type Abgleich = { freischalten: Ruf; neuNachZiffern: Ruf; neuMitEinladung: Ruf; mitCode: Ruf; freiLage: Ruf; freiSetzen: Ruf; geraeteCode: (vorhanden?: string, trotzdem?: boolean) => Promise<string>; codeDa: () => Promise<string>; lage: () => Promise<Lage>; jetzt: () => Promise<Lage>; beginnen: (...a: never[]) => Promise<unknown>; einladen: (...a: never[]) => Promise<unknown>; beitreten: (...a: never[]) => Promise<unknown>; beenden: (alle: boolean) => Promise<unknown>; verbinden: (...a: never[]) => Promise<unknown>; codeSetzen: (...a: never[]) => Promise<unknown> };
export function nurMitInternet<A extends Abgleich>(a: A): A {
  const erst = <F extends (...x: never[]) => Promise<unknown>>(tun: F) => (async (...x: never[]) => { if (internetAus()) throw new Error(INTERNET_AUS); return tun(...x); }) as unknown as F;
  return { ...a, jetzt: async () => { if (!internetAus()) return a.jetzt(); const l = await a.lage(); if (!l.an) return l; const aus = { ...l, fehler: INTERNET_AUS }; globalThis.dispatchEvent?.(new CustomEvent("privateakte:abgeglichen", { detail: { ...aus, neu: 0, anders: false } })); return aus; } /* die Karte bleibt zu sehen */, beginnen: erst(a.beginnen), einladen: erst(a.einladen), beitreten: erst(a.beitreten), beenden: erst(a.beenden), verbinden: erst(a.verbinden), codeSetzen: erst(a.codeSetzen),
    // Einfach verbinden (2.28.156). Den vorhandenen Code zeigt die App auch ohne Netz
    freischalten: erst(a.freischalten), neuNachZiffern: erst(a.neuNachZiffern), neuMitEinladung: erst(a.neuMitEinladung), mitCode: erst(a.mitCode), freiLage: erst(a.freiLage), freiSetzen: erst(a.freiSetzen), geraeteCode: async (vorhanden?: string, trotzdem?: boolean) => { const da = await a.codeDa(); if (da) return da; if (internetAus()) throw new Error(INTERNET_AUS); return a.geraeteCode(vorhanden, trotzdem); } };
}
/** Dasselbe für die Einkaufsliste (2.28.150): hinaus geht bei „aus“ schon wegen der Netzsperre der App nichts; hier steht nur der richtige Grund da statt „Server nicht zu erreichen“. */
export function listeMitInternet<L extends { fehler: string }, E extends { lage: () => Promise<L>; verbinden: (...a: never[]) => Promise<unknown>; pruefen: (...a: never[]) => Promise<{ lage: L }> }>(e: E): E {
  const satz = <T extends L>(l: T): T => internetAus() && "an" in l && l.an && !(l as { hier?: boolean }).hier /* auf demselben Handy braucht es kein Netz */ ? { ...l, fehler: INTERNET_AUS } : l;
  return { ...e, lage: async () => satz(await e.lage()), pruefen: async (...a: never[]) => { const r = await e.pruefen(...a); return { ...r, lage: satz(r.lage) }; }, verbinden: async (...a: never[]) => { if (internetAus()) throw new Error(INTERNET_AUS); return e.verbinden(...a); } };
}
