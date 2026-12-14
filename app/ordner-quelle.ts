// Anschluss der Familienakte an den Baustein `ordnerWaehlen` des Stapel-Pakets (HS2 14.12.2026, Paket 119 Punkt 1): in der Android-
// und Windows-App wählt das Ordner-Plugin der Akte (Android: SAF ACTION_OPEN_DOCUMENT_TREE) einen echten Ordner samt Unterordnern;
// im Browser bleibt die Ordnerwahl des Browsers (webkitdirectory bzw. showDirectoryPicker).
import { nativenOrdnerWaehlen, ordnerPlugin } from "./nativer-ordner";
import { ordnerWaehlen, type OrdnerErgebnis, type OrdnerVerzeichnis, type OrdnerWahl } from "../stapel-werkzeug/ordner-waehlen";

/** Gibt es hier die native Ordnerwahl (Android-/Windows-App)? Dann nie die Dateiauswahl als „Ordner“ anbieten. */
export const ordnerNativDa = () => Boolean(ordnerPlugin());

/** Nativer Weg für den Baustein: Ordner wählen und als Verzeichnis mit values() zurückgeben; null, wenn es ihn hier nicht gibt. */
export const nativerWeg = (titel: string) => async (): Promise<OrdnerVerzeichnis | null> =>
  ordnerPlugin() ? (await nativenOrdnerWaehlen(titel)) as unknown as OrdnerVerzeichnis : null;

/** Ordner wählen wie überall in der Akte: nativ, sonst Browser. Abbruch → AbortError. */
export function ordnerHolen(titel: string, o: Omit<OrdnerWahl, "nativ" | "titel"> = {}): Promise<OrdnerErgebnis> {
  return ordnerWaehlen({ ...o, titel, nativ: nativerWeg(titel) });
}
export const istAbbruch = (e: unknown) => (e as DOMException)?.name === "AbortError";
