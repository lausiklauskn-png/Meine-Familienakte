// 2.28.125 (3) / 2.28.134: Organizer-Ziele „Private Akte“ und „Private Brain Pro“ – über den gemeinsamen Pro-Tresor ins Fach eingang-private-akte (lib/organizer-ziel.ts).
import { proTresor } from "./pro-tresor";
import { proDateiWeitergeben, proVerbundFehler } from "./pro-verbund";
import { bezugFuer, dokumentIdFuer, INDEX_DOKUMENT, INDEX_NAME, indexFuer, zielAn, type TresorOrganizerZiel } from "../lib/organizer-ziel";

export const PRIVATE_AKTE_NICHT_BEREIT = "Für die Private Akte den gemeinsamen Pro-Tresor in der Android- oder Windows-App verbinden und entsperren – dann noch einmal übergeben.";
// 2.28.134: drittes Ziel „Private Brain Pro“ – derselbe Weg, Fach eingang-private-brain
export const PRIVATE_BRAIN_NICHT_BEREIT = "Für Private Brain Pro den gemeinsamen Pro-Tresor in der Android- oder Windows-App verbinden und entsperren – dann noch einmal übergeben.";
/** null = Pro-Tresor offen und kann übergeben; sonst der Grund (für jede Datei). */
export async function privateAkteBereit(ziel: TresorOrganizerZiel = "private-akte"): Promise<string | null> {
  const s = await proTresor.zustand().catch(() => null);
  return s?.status === "offen" && s.id && s.uebergaben ? null : ziel === "private-brain" ? PRIVATE_BRAIN_NICHT_BEREIT : PRIVATE_AKTE_NICHT_BEREIT;
}
const hex = async (f: File) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()))].map((x) => x.toString(16).padStart(2, "0")).join("");
export type PrivateAkteErgebnis = { pfad: string; name: string; stand: "abgelegt" | "fehler"; text: string };
export const PRIVATE_AKTE_OK = "An die Private Akte übergeben (Pro-Tresor) – sie holt die Datei beim nächsten Öffnen ab.";
export const PRIVATE_BRAIN_OK = "An Private Brain Pro übergeben (Pro-Tresor) – es holt die Datei beim nächsten Öffnen ab.";

/** Datei für Datei, danach der Index mit genau den übergebenen Dateien (gleicher Bezug). Eine misslungene Datei hält die übrigen nicht auf. */
export async function anPrivateAkte(uebergabe: string, dateien: Array<{ pfad: string; datei: File }>, indexText: string | null, stand: (k: number) => void, ziel: TresorOrganizerZiel = "private-akte"): Promise<PrivateAkteErgebnis[]> {
  const bezug = bezugFuer(uebergabe), aus: PrivateAkteErgebnis[] = [], ok = ziel === "private-brain" ? PRIVATE_BRAIN_OK : PRIVATE_AKTE_OK;
  if (ziel === "private-brain") for (const { pfad, datei } of dateien) if (!datei.size) aus.push({ pfad, name: datei.name, stand: "fehler", text: `Eine leere Datei geht nicht ${zielAn(ziel)}.` });
  for (const [i, { pfad, datei }] of dateien.entries()) {
    stand(i);
    if (aus.some((a) => a.pfad === pfad)) continue;
    try { await proDateiWeitergeben(datei, dokumentIdFuer(await hex(datei)), ziel, bezug); aus.push({ pfad, name: datei.name, stand: "abgelegt", text: ok }); }
    catch (e) { aus.push({ pfad, name: datei.name, stand: "fehler", text: proVerbundFehler(e) }); }
  }
  const gesendet = aus.filter((a) => a.stand === "abgelegt").map((a) => a.pfad);
  const index = gesendet.length && indexText ? indexFuer(indexText, gesendet) : null;
  if (index) await proDateiWeitergeben(new File([index], INDEX_NAME, { type: "application/json" }), INDEX_DOKUMENT(uebergabe), ziel, bezug).catch(() => undefined); // ohne Index bleiben die Dateien ohne Vorschlag – nie ein Fehler je Datei
  stand(dateien.length);
  return aus;
}
