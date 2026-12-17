// 2.28.123 (unabhängige Prüfung, HS4 3c): das Profil der Akte (Personen, Anschriften, Nummern; Stellen dürfen bleiben) nur im Speicher
// dieser Seite – für die Leck-Prüfung vor jedem Senden an Claude, auch für Text aus dem Organizer im Rahmen (der eine eigene Maske hat).
import type { MaskeProfil } from "../lib/maske.ts";

let profil: MaskeProfil = { personen: [], stellen: [] };
export const akteProfilMerken = (p: MaskeProfil) => { profil = p; };
export const akteProfil = (): MaskeProfil => profil;
