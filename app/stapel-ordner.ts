/** „Stapel prüfen › Ordner wählen …“ in der Android- und Windows-App (Klaus 10.12.2026, 2.28.112 am Tablet: unter Android öffnete der Knopf nur
 *  die Dateiauswahl, den Scan-Ordner selbst konnte man nicht wählen). Jetzt echte Ordnerwahl über das native Ordner-Plugin (Android: SAF
 *  ACTION_OPEN_DOCUMENT_TREE, wie Eingangsordner und Backup), alle PDFs darin (auch in Unterordnern, bis 3 Ebenen) nach Pfad sortiert;
 *  der Ordner wird gemerkt („„Scans“ wieder einlesen“). Im Browser bleibt die Ordnerwahl des Browsers (`webkitdirectory`). */
import { NativerOrdner, istNativerOrdner, nativenOrdnerWaehlen, ordnerPlugin } from "./nativer-ordner";

const MERK = "familienakte-stapel-ordner-v1";
type MerkPlugin = NonNullable<ReturnType<typeof ordnerPlugin>> & {
  ordnerMerken?: (a: { token: string }) => Promise<{ ort: string }>;
  ordnerOeffnen?: (a: { ort: string }) => Promise<{ erreichbar: boolean; token?: string; name?: string }>;
};
type Eintrag = { kind: "file" | "directory"; name: string; getFile?: () => Promise<File> };

export const stapelOrdnerNativ = () => Boolean(ordnerPlugin());

export function stapelOrdnerGemerkt(): { ort: string; name: string } | null {
  try { const g = JSON.parse(localStorage.getItem(MERK) || "null"); return g && typeof g.ort === "string" && typeof g.name === "string" ? g : null; } catch { return null; }
}

async function pdfsAus(ordner: NativerOrdner, pfad = "", tiefe = 0, aus: Array<{ pfad: string; file: File }> = []) {
  for await (const e of ordner.values() as AsyncIterable<Eintrag & NativerOrdner>) {
    const rel = pfad ? `${pfad}/${e.name}` : e.name;
    if (e.kind === "directory") { if (tiefe < 3) await pdfsAus(e as unknown as NativerOrdner, rel, tiefe + 1, aus); }
    else if (/\.pdf$/i.test(e.name) && e.getFile) aus.push({ pfad: rel, file: await e.getFile() });
  }
  return aus;
}
const sortiert = (l: Array<{ pfad: string; file: File }>) => l.sort((a, b) => a.pfad.localeCompare(b.pfad, "de", { numeric: true })).map((x) => x.file);

/** Ordner wählen (nativ), merken, alle PDFs holen. Abbruch → DOMException „AbortError“. */
export async function stapelOrdnerWaehlen(): Promise<{ name: string; dateien: File[] }> {
  const p = ordnerPlugin() as MerkPlugin | null;
  const h = await nativenOrdnerWaehlen("Ordner mit den gescannten PDFs wählen (z. B. SD-Karte › Scans)");
  if (!istNativerOrdner(h)) throw new Error("Ordnerwahl nicht möglich.");
  if (p?.ordnerMerken) {
    try { const { ort } = await p.ordnerMerken({ token: h.token }); localStorage.setItem(MERK, JSON.stringify({ ort, name: h.name })); } catch { /* dann nur diesmal */ }
  }
  return { name: h.name, dateien: sortiert(await pdfsAus(h)) };
}

/** Den gemerkten Ordner wieder einlesen; null, wenn nichts gemerkt ist. Nicht erreichbar → Fehler mit Satz. */
export async function stapelOrdnerWieder(): Promise<{ name: string; dateien: File[] } | null> {
  const p = ordnerPlugin() as MerkPlugin | null; const g = stapelOrdnerGemerkt();
  if (!p?.ordnerOeffnen || !g) return null;
  const r = await p.ordnerOeffnen({ ort: g.ort }).catch(() => ({ erreichbar: false } as { erreichbar: boolean; token?: string; name?: string }));
  if (!r.erreichbar || !r.token) throw new Error(`Der Ordner „${g.name}“ ist gerade nicht erreichbar (Karte oder Stick eingesteckt?) – bitte neu wählen.`);
  const h = new NativerOrdner(p, r.token, "", r.name || g.name);
  return { name: h.name, dateien: sortiert(await pdfsAus(h)) };
}
