/** „Stapel prüfen › Ordner wählen …“ in der Android- und Windows-App (Klaus 10.12.2026, 2.28.112 am Tablet: unter Android öffnete der Knopf nur
 *  die Dateiauswahl, den Scan-Ordner selbst konnte man nicht wählen). Jetzt echte Ordnerwahl über das native Ordner-Plugin (Android: SAF
 *  ACTION_OPEN_DOCUMENT_TREE, wie Eingangsordner und Backup), alle PDFs darin (auch in Unterordnern, bis 3 Ebenen) nach Pfad sortiert;
 *  der Ordner wird gemerkt („„Scans“ wieder einlesen“). Im Browser bleibt die Ordnerwahl des Browsers (`webkitdirectory`). */
import { NativerOrdner, istNativerOrdner, nativenOrdnerWaehlen, ordnerPlugin } from "./nativer-ordner";
import { ordnerLesen, type OrdnerVerzeichnis } from "../stapel-werkzeug/ordner-waehlen";

const MERK = "familienakte-stapel-ordner-v1";
type MerkPlugin = NonNullable<ReturnType<typeof ordnerPlugin>> & {
  ordnerMerken?: (a: { token: string }) => Promise<{ ort: string }>;
  ordnerOeffnen?: (a: { ort: string }) => Promise<{ erreichbar: boolean; token?: string; name?: string }>;
};

export const stapelOrdnerNativ = () => Boolean(ordnerPlugin());

export function stapelOrdnerGemerkt(): { ort: string; name: string } | null {
  try { const g = JSON.parse(localStorage.getItem(MERK) || "null"); return g && typeof g.ort === "string" && typeof g.name === "string" ? g : null; } catch { return null; }
}

// Paket 119: derselbe Baustein wie jede Ordnerwahl der Akte (ordnerLesen), hier nur PDFs bis 3 Ebenen tief.
const pdfs = async (h: NativerOrdner) => (await ordnerLesen(h as unknown as OrdnerVerzeichnis, { filter: (n) => /\.pdf$/i.test(n), tiefe: 3 })).dateien.map((d) => d.datei);

/** Ordner wählen (nativ), merken, alle PDFs holen. Abbruch → DOMException „AbortError“. */
export async function stapelOrdnerWaehlen(): Promise<{ name: string; dateien: File[] }> {
  const p = ordnerPlugin() as MerkPlugin | null;
  const h = await nativenOrdnerWaehlen("Ordner mit den gescannten PDFs wählen (z. B. SD-Karte › Scans)");
  if (!istNativerOrdner(h)) throw new Error("Ordnerwahl nicht möglich.");
  if (p?.ordnerMerken) {
    try { const { ort } = await p.ordnerMerken({ token: h.token }); localStorage.setItem(MERK, JSON.stringify({ ort, name: h.name })); } catch { /* dann nur diesmal */ }
  }
  return { name: h.name, dateien: await pdfs(h) };
}

/** Den gemerkten Ordner wieder einlesen; null, wenn nichts gemerkt ist. Nicht erreichbar → Fehler mit Satz. */
export async function stapelOrdnerWieder(): Promise<{ name: string; dateien: File[] } | null> {
  const p = ordnerPlugin() as MerkPlugin | null; const g = stapelOrdnerGemerkt();
  if (!p?.ordnerOeffnen || !g) return null;
  const r = await p.ordnerOeffnen({ ort: g.ort }).catch(() => ({ erreichbar: false } as { erreichbar: boolean; token?: string; name?: string }));
  if (!r.erreichbar || !r.token) throw new Error(`Der Ordner „${g.name}“ ist gerade nicht erreichbar (Karte oder Stick eingesteckt?) – bitte neu wählen.`);
  const h = new NativerOrdner(p, r.token, "", r.name || g.name);
  return { name: h.name, dateien: await pdfs(h) };
}
