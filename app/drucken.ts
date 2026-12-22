/** Unterlage drucken und Drucker einrichten (S3, 07.12.2026).
 *  Android-App: Androids Druckdienst über das Plugin „FamilienakteDruck“ (PDF unverändert, Bild als eine Seite); der Druckdialog
 *  des Systems fragt vor dem Drucken – die Akte druckt nie von selbst. Windows/Browser: die Datei in einem unsichtbaren Rahmen
 *  an den Druckdialog des Systems geben. „Drucker einrichten“ öffnet die Druckeinstellungen des Systems (Android) bzw.
 *  „Drucker & Scanner“ (Windows, nur ms-settings:printers). */
import { istAbgebrochen, ohneReste } from "./pdf-rein";
type DruckPlugin = {
  dateiStueck(a: { id: string; data: string }): Promise<void>;
  datei(a: { id: string; name: string; mime: string }): Promise<unknown>;
  einstellungen(): Promise<unknown>;
};
type Cap = { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { FamilienakteDruck?: Partial<DruckPlugin> } } };
const STUECK = 768 * 1024;
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const plugin = (): Partial<DruckPlugin> | null => {
  const cap = (window as unknown as Cap).Capacitor;
  return cap?.isNativePlatform?.() ? cap.Plugins?.FamilienakteDruck || null : null;
};
const tauriInvoke = () => (window as unknown as { __TAURI__?: { core?: { invoke: (c: string, a?: unknown) => Promise<unknown> } } }).__TAURI__?.core?.invoke;

export const druckbar = (file: File) => file.type === "application/pdf" || /\.pdf$/i.test(file.name) || file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);

export type DruckErgebnis = "geoeffnet" | "nicht-druckbar" | "fehler" | "abgebrochen";

/** Gibt die Datei an den Druckdialog des Systems. */
export async function dateiDrucken(roh: File): Promise<DruckErgebnis> {
  if (!druckbar(roh)) return "nicht-druckbar";
  let file: File; try { file = await ohneReste(roh); } catch (e) { return istAbgebrochen(e) ? "abgebrochen" : "fehler"; } // „Als PDF speichern“ im Druckdialog gibt die Datei weiter
  const p = plugin();
  try {
    if (p?.dateiStueck && p.datei) {
      const id = crypto.randomUUID(); const u = new Uint8Array(await file.arrayBuffer());
      for (let o = 0; o < u.length; o += STUECK) await p.dateiStueck({ id, data: b64(u.subarray(o, o + STUECK)) });
      await p.datei({ id, name: file.name, mime: file.type || (/\.pdf$/i.test(file.name) ? "application/pdf" : "") });
      return "geoeffnet";
    }
    return await imRahmenDrucken(file);
  } catch { return "fehler"; }
}

function imRahmenDrucken(file: File): Promise<DruckErgebnis> {
  return new Promise((ok) => {
    const url = URL.createObjectURL(file);
    const bild = file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
    const rahmen = document.createElement("iframe");
    rahmen.setAttribute("aria-hidden", "true"); rahmen.setAttribute("data-druck-rahmen", "");
    rahmen.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    const weg = () => { window.setTimeout(() => { rahmen.remove(); URL.revokeObjectURL(url); }, 120000); };
    rahmen.onload = () => {
      try { rahmen.contentWindow?.focus(); rahmen.contentWindow?.print(); ok("geoeffnet"); }
      catch { try { window.open(url, "_blank", "noopener"); ok("geoeffnet"); } catch { ok("fehler"); } }
      weg();
    };
    if (bild) rahmen.srcdoc = `<!doctype html><meta charset="utf-8"><style>@page{margin:12mm}html,body{margin:0}img{max-width:100%;max-height:96vh;display:block;margin:0 auto}</style><img src="${url}" alt="">`;
    else rahmen.src = url;
    document.body.appendChild(rahmen);
  });
}

/** Öffnet die Druckeinstellungen des Systems. false: dieses Gerät kann das nicht (dann steht der Weg als Text da). */
export async function druckerEinrichten(): Promise<boolean> {
  const p = plugin();
  try {
    if (p?.einstellungen) { await p.einstellungen(); return true; }
    const invoke = tauriInvoke();
    if (invoke) { await invoke("fa_drucker_einrichten"); return true; }
  } catch { return false; }
  return false;
}
export const druckerEinrichtenMoeglich = () => !!(plugin()?.einstellungen || tauriInvoke());

export const DRUCKER_HILFE = "Drucker schließt du über dein Gerät an, nicht in der Akte: per USB, im WLAN/Netzwerk oder über Bluetooth. Am Android-Tablet oder -Handy bringen das die Druckdienste (zum Beispiel „Mopria“ oder die App des Druckerherstellers); unter Windows steht es in „Drucker & Scanner“. Danach erscheint der Drucker im Druckfenster von „Drucken“.";
