/** 2.28.144: meldet Android-Fenster (Ordnerwahl, Passwort) an die Testaufzeichnung – nur fester Name und Ausgang (gewählt, abgebrochen, Fehler-Code), nie Ordner oder Eingaben.
 *  Ein Ereignis statt eines Imports: läuft keine Aufzeichnung, hört niemand zu. */
export const ANDROID_SCHRITT = "familienakte:android-schritt";
/** 2.28.152: ein Fenster von Android liegt gerade davor (Ordnerwahl, Passwort) – die App ist verdeckt, aber nicht verlassen. */
let offen = 0;
export const androidFensterOffen = () => offen > 0;
export async function androidFenster<T>(name: string, tun: () => Promise<T>): Promise<T> {
  const ab = Date.now(), melde = (ausgang: string, fehler?: unknown) => { try { window.dispatchEvent(new CustomEvent(ANDROID_SCHRITT, { detail: { name, ausgang, fehler, ms: Date.now() - ab } })); } catch { /* nur Anzeige */ } };
  melde("geöffnet"); offen++;
  try { const r = await tun(); melde((r as { cancelled?: boolean } | null)?.cancelled ? "abgebrochen" : "gewählt"); return r; }
  catch (e) { melde("fehler", (e as { code?: unknown } | null)?.code ?? (e as { message?: unknown } | null)?.message); throw e; }
  finally { offen--; }
}
