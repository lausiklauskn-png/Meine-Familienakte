// 2.28.123 (unabhängige Prüfung, HS4 3c): das Profil der Akte (Personen, Anschriften, Nummern; Stellen dürfen bleiben) nur im Speicher
// dieser Seite – für die Leck-Prüfung vor jedem Senden an Claude, auch für Text aus dem Organizer im Rahmen (der eine eigene Maske hat).
import type { MaskeProfil } from "../lib/maske.ts";

// null = die Akte ist (noch) nicht geladen – dann wird nicht „kein Leck“ gemeldet, sondern „nicht geprüft“ (Prüfung Runde 2, M3).
let profil: MaskeProfil | null = null;
export const akteProfilMerken = (p: MaskeProfil | null) => { profil = p; };
/** Runde 3 der Prüfung (M2): das Profil gilt erst, wenn die Daten der Akte geladen sind – vorher null („nicht geprüft“, nichts senden).
 *  Gegenprobe `__profilLeerAlt`: Stand 65279e1 (leeres Profil schon beim Start = „kein Leck“). */
export const profilWennGeladen = (geladen: boolean, p: MaskeProfil): MaskeProfil | null => ((globalThis as { __profilLeerAlt?: boolean }).__profilLeerAlt || geladen ? p : null);
export const akteProfil = (): MaskeProfil | null => profil;
