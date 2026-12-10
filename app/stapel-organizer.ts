// B5 (HS2 10.12.2026): „Ablegen › Fotografieren › Mehrere Seiten“ zieht die Blätter gerade (Workflow PDF, wie bisher) und gibt
// sie dann dem Datei-Organizer – die eigene Stapel-Seite („Stapel scannen“, Parkliste FamilienakteStapel1) gibt es nicht mehr.
// Was noch in der alten Parkliste liegt, wird EINMAL sichtbar in den Eingang übernommen (nichts geht verloren).
import { STAPEL_VORGABE, FILTER_NAMEN, stapelHoeren, stapelStarten, type StapelEinst } from "./stapel";
import { stapelAlle, stapelDatei } from "./stapel-ablage";
import { vorgangEnde, vorgangMelden } from "../lib/hintergrund";
import { workspaceStorage } from "../lib/demo-workspace.ts";

/** Einstellungen des Geradeziehens (Filter, Schärfe) – wie bisher je Gerät gemerkt („fa_stapel_einst_v1“). */
export function stapelEinst(): StapelEinst {
  try { const e = JSON.parse(workspaceStorage.getItem("fa_stapel_einst_v1") || "null"); if (e && e.filter in FILTER_NAMEN) return { ...STAPEL_VORGABE, ...e, schaerfe: Math.max(0, Math.min(100, Number(e.schaerfe) || 0)), zusammen: false }; } catch { /* Werkseinstellung */ }
  return { ...STAPEL_VORGABE };
}

export const ZUSCHNEIDEN = { id: "stapel-zuschneiden", name: "Blätter gerade ziehen" } as const;

/** Zieht jedes Foto gerade (PDF bleibt, wie es ist). Ein Blatt, bei dem die Verfahren uneins sind, behält das ganze Foto und heißt
 *  „… (Ecken prüfen)“ – so sieht man es im Organizer. Fortschritt: ein benannter Balken (B7). */
export async function stapelZuschneiden(dateien: File[]): Promise<File[]> {
  const aus: File[] = [];
  vorgangMelden({ ...ZUSCHNEIDEN, n: 0, gesamt: dateien.length });
  const weg = stapelHoeren((l) => { if (l.zustand === "laeuft" || l.zustand === "angehalten") vorgangMelden({ ...ZUSCHNEIDEN, n: l.i, gesamt: l.n, text: l.aktuell }); });
  try {
    await stapelStarten(dateien, async (e) => {
      aus.push(e.sicher || /\(Ecken prüfen\)/.test(e.file.name) ? e.file : new File([e.file], e.file.name.replace(/(\.[^.]+)?$/, " (Ecken prüfen)$1"), { type: e.file.type, lastModified: e.file.lastModified }));
    }, { einst: stapelEinst() });
  } finally { weg(); vorgangEnde(ZUSCHNEIDEN.id); }
  return aus;
}

/** Alte Parkliste einmal in den Eingang (mit Original-Fotos, wie früher „Einordnen“). Gibt die Zahl zurück; 0 = nichts lag dort. */
export async function parklisteUebernehmen(einreihen: (dateien: File[], ids: string[]) => Promise<boolean>): Promise<number> {
  let alle: Awaited<ReturnType<typeof stapelAlle>>;
  try { alle = await stapelAlle(); } catch { return 0; }
  if (!alle.length) return 0;
  const dateien = alle.map((e) => { const d = stapelDatei(e); return /\s*\(Ecken prüfen\)/.test(d.name) ? Object.assign(new File([d], d.name.replace(/\s*\(Ecken prüfen\)/, ""), { type: d.type, lastModified: d.lastModified }), { documentScan: (d as File & { documentScan?: unknown }).documentScan }) : d; });
  return await einreihen(dateien, alle.map((e) => e.id)) ? alle.length : 0;
}
