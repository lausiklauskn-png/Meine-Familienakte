/** 2.28.144: meldet Android-Fenster (Ordnerwahl, Passwort) an die Testaufzeichnung – nur fester Name und Ausgang (gewählt, abgebrochen, Fehler-Code), nie Ordner oder Eingaben.
 *  Ein Ereignis statt eines Imports: läuft keine Aufzeichnung, hört niemand zu. */
export const ANDROID_SCHRITT = "familienakte:android-schritt";
/** 2.28.152: ein Fenster von Android liegt gerade davor (Ordnerwahl, Passwort) – die App ist verdeckt, aber nicht verlassen. */
let offen = 0;
/** 2.28.153: Kamera und Dateiwahl über ein Dateifeld verdecken die App ebenso, laufen aber nicht über `androidFenster` – auch das ist kein Verlassen. Gilt, bis die App wieder zu sehen ist, höchstens zehn Minuten. */
let dateiwahl = 0; const DATEIWAHL_MS = 600_000;
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => { const z = e.target as Element | null; if (z instanceof HTMLInputElement && z.type === "file" && !z.disabled) dateiwahl = Date.now(); }, true);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") dateiwahl = 0; });
  for (const e of ["pointerdown", "change", "cancel"]) document.addEventListener(e, () => { dateiwahl = 0; }, true); // wieder in der App bedient oder gewählt: die Dateiwahl ist zu
}
export const androidFensterOffen = () => offen > 0 || Date.now() - dateiwahl < DATEIWAHL_MS;
export async function androidFenster<T>(name: string, tun: () => Promise<T>): Promise<T> {
  const ab = Date.now(), melde = (ausgang: string, fehler?: unknown) => { try { window.dispatchEvent(new CustomEvent(ANDROID_SCHRITT, { detail: { name, ausgang, fehler, ms: Date.now() - ab } })); } catch { /* nur Anzeige */ } };
  melde("geöffnet"); offen++;
  try { const r = await tun(); melde((r as { cancelled?: boolean } | null)?.cancelled ? "abgebrochen" : "gewählt"); return r; }
  catch (e) { melde("fehler", (e as { code?: unknown } | null)?.code ?? (e as { message?: unknown } | null)?.message); throw e; }
  finally { offen--; }
}
