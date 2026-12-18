// 2.28.125 (3): Organizer-Ziel „Private Akte“ – über den gemeinsamen Pro-Tresor ins Fach eingang-private-akte (lib/organizer-ziel.ts).
import { proTresor } from "./pro-tresor";
import { proDateiWeitergeben, proVerbundFehler } from "./pro-verbund";
import { bezugFuer, dokumentIdFuer, INDEX_DOKUMENT, INDEX_NAME, indexFuer } from "../lib/organizer-ziel";

export const PRIVATE_AKTE_NICHT_BEREIT = "Für die Private Akte den gemeinsamen Pro-Tresor in der Android- oder Windows-App verbinden und entsperren – dann noch einmal übergeben.";
/** null = Pro-Tresor offen und kann übergeben; sonst der Grund (für jede Datei). */
export async function privateAkteBereit(): Promise<string | null> {
  const s = await proTresor.zustand().catch(() => null);
  return s?.status === "offen" && s.id && s.uebergaben ? null : PRIVATE_AKTE_NICHT_BEREIT;
}
const hex = async (f: File) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()))].map((x) => x.toString(16).padStart(2, "0")).join("");
export type PrivateAkteErgebnis = { pfad: string; name: string; stand: "abgelegt" | "fehler"; text: string };
export const PRIVATE_AKTE_OK = "An die Private Akte übergeben (Pro-Tresor) – sie holt die Datei beim nächsten Öffnen ab.";

/** Datei für Datei, danach der Index mit genau den übergebenen Dateien (gleicher Bezug). Eine misslungene Datei hält die übrigen nicht auf. */
export async function anPrivateAkte(uebergabe: string, dateien: Array<{ pfad: string; datei: File }>, indexText: string | null, stand: (k: number) => void): Promise<PrivateAkteErgebnis[]> {
  const bezug = bezugFuer(uebergabe), aus: PrivateAkteErgebnis[] = [];
  for (const [i, { pfad, datei }] of dateien.entries()) {
    stand(i);
    try { await proDateiWeitergeben(datei, dokumentIdFuer(await hex(datei)), "private-akte", bezug); aus.push({ pfad, name: datei.name, stand: "abgelegt", text: PRIVATE_AKTE_OK }); }
    catch (e) { aus.push({ pfad, name: datei.name, stand: "fehler", text: proVerbundFehler(e) }); }
  }
  const gesendet = aus.filter((a) => a.stand === "abgelegt").map((a) => a.pfad);
  const index = gesendet.length && indexText ? indexFuer(indexText, gesendet) : null;
  if (index) await proDateiWeitergeben(new File([index], INDEX_NAME, { type: "application/json" }), INDEX_DOKUMENT(uebergabe), "private-akte", bezug).catch(() => undefined); // ohne Index bleiben die Dateien ohne Vorschlag – nie ein Fehler je Datei
  stand(dateien.length);
  return aus;
}
