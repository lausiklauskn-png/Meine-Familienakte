/**
 * 2.28.121 B Punkt 10 (Klaus 15.12.2026, „Umbenennen überall“): EIN Weg für einen neuen Titel – Bibliothek (Stift), Eingang (beim Prüfen),
 * Workflow PDF (Zurückspeichern), „Besser benennen“. Titel in der Akte (`dokumenteTitelSetzen`, Protokoll „Titel geändert“), die lesbare
 * Kopie zieht mit (`kopieUmbenennen`, nur Kopien, deren Namen das Gerät kennt), und jedes Paar alt → neu wird gemerkt (Lernpaar, nur auf
 * diesem Gerät, höchstens 500) plus Zählwert für den Lernbericht (nur Zahlen).
 */
import { kopieNameVon, kopieOrdnerOeffnen, kopieUmbenennen } from "./lesbare-kopie";
import { lernZaehlen } from "./lern-zaehler";

export type TitelAenderung = { docId: string; alt: string; neu: string; absender?: string | null; datum?: string | null; bereich?: string | null };
export type UmbenennenErgebnis = { akte: number; kopien: number; fehlen: number; fehler: string[] };

const LERNPAARE = "familienakte-titel-lernpaare-v1";
export function titelLernpaareLesen(): Array<{ alt: string; neu: string; bereich?: string; am: string }> {
  try { const l = JSON.parse(localStorage.getItem(LERNPAARE) || "[]"); return Array.isArray(l) ? l.filter((p) => p && typeof p.alt === "string" && typeof p.neu === "string") : []; } catch { return []; }
}
function lernpaareMerken(neu: TitelAenderung[]) {
  try {
    const jetzt = new Date().toISOString();
    const l = [...titelLernpaareLesen().filter((p) => !neu.some((n) => n.alt === p.alt)), ...neu.map((n) => ({ alt: n.alt, neu: n.neu, ...(n.bereich ? { bereich: n.bereich } : {}), am: jetzt }))].slice(-500);
    localStorage.setItem(LERNPAARE, JSON.stringify(l));
  } catch { /* nur in dieser Sitzung */ }
}

/** 2.28.121 (DO über HS3): im Stapel-Fenster von Hand gesetzter Brieftitel (Vorschlag → neu) als Lernpaar merken. */
export function titelLernpaarMerken(alt: string, neu: string) {
  if (alt.trim() && neu.trim() && alt.trim() !== neu.trim()) lernpaareMerken([{ docId: "", alt: alt.trim(), neu: neu.trim() }]);
}

/** Titel ändern: erst die Akte (ein Register-Schreiben), dann die lesbaren Kopien; ein Fehler der Kopien ändert an der Akte nichts. */
export async function titelUmbenennen(akte: (l: Array<{ id: string; titel: string }>) => Promise<number>, liste: TitelAenderung[]): Promise<UmbenennenErgebnis> {
  const echt = liste.map((z) => ({ ...z, neu: z.neu.replace(/\s+/g, " ").trim() })).filter((z) => z.neu && z.neu !== z.alt);
  const out: UmbenennenErgebnis = { akte: 0, kopien: 0, fehlen: 0, fehler: [] };
  if (!echt.length) return out;
  try { out.akte = await akte(echt.map((z) => ({ id: z.docId, titel: z.neu }))); } catch (e) { out.fehler.push(e instanceof Error ? e.message : "Umbenennen nicht möglich."); return out; }
  lernpaareMerken(echt); lernZaehlen("bedienung", "titel.umbenannt", echt.length);
  const mitKopie = echt.filter((z) => kopieNameVon(z.docId));
  if (out.akte && mitKopie.length) {
    const ordner = await kopieOrdnerOeffnen().catch(() => null);
    if (!ordner) out.fehler.push("Lesbare Kopien: der Ordner ist gerade nicht erreichbar – die Kopien behalten ihren alten Namen. In der Akte ist alles umbenannt.");
    else for (const z of mitKopie) {
      try { const r = await kopieUmbenennen(ordner, z.docId, { titel: z.neu, absender: z.absender || undefined, datum: z.datum }); if (r.stand === "umbenannt") out.kopien++; else out.fehlen++; }
      catch (e) { out.fehler.push(`Lesbare Kopie „${z.alt}“: ${e instanceof Error ? e.message : "nicht umbenannt"}`); }
    }
  }
  return out;
}
