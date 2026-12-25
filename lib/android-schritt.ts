/** 2.28.144: meldet Android-Fenster (Ordnerwahl, Passwort) an die Testaufzeichnung – nur fester Name und Ausgang (gewählt, abgebrochen, Fehler-Code), nie Ordner oder Eingaben.
 *  Ein Ereignis statt eines Imports: läuft keine Aufzeichnung, hört niemand zu. */
export const ANDROID_SCHRITT = "familienakte:android-schritt";
export async function androidFenster<T>(name: string, tun: () => Promise<T>): Promise<T> {
  const ab = Date.now(), melde = (ausgang: string, fehler?: unknown) => { try { window.dispatchEvent(new CustomEvent(ANDROID_SCHRITT, { detail: { name, ausgang, fehler, ms: Date.now() - ab } })); } catch { /* nur Anzeige */ } };
  melde("geöffnet");
  try { const r = await tun(); melde((r as { cancelled?: boolean } | null)?.cancelled ? "abgebrochen" : "gewählt"); return r; }
  catch (e) { melde("fehler", (e as { code?: unknown } | null)?.code ?? (e as { message?: unknown } | null)?.message); throw e; }
}
