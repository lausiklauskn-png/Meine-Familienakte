// Maske für „Mit KI übersetzen“ im eingebetteten Workflow PDF: Anschluss der Akte (Rechnung in lib/uebersetzen-maske.ts). Der Rahmen holt sie sich über
// `window.FamilienakteUebersetzen` (app/workflow-pdf-seite.tsx, public/apps/fa-wfpdf-bruecke.js); fehlt sie, sperrt die Brücke das Senden.
import { claudeTor } from "../lib/claude-tor.ts";
import type { Pseudonymisierer } from "../lib/ki-auftrag.ts";
import { FREMD_NEIN } from "../lib/fremdsprache.ts";
import { uebersetzenMaske } from "../lib/uebersetzen-maske.ts";
import { akteProfil } from "./akte-profil.ts";
import { leckVorDemSenden } from "./claude-direkt.ts";
import { fremdFrage } from "./fremd-frage.ts";

export const maske = uebersetzenMaske({
  // Ohne das Profil der Akte (noch nicht geladen, Tresor gesperrt) wird nicht „ohne Personen“ gerechnet, sondern gesperrt
  tor: () => { const p = (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym, profil = akteProfil(); return p && profil ? claudeTor(p, profil) : null; },
  leck: (text) => { const l = leckVorDemSenden(text, akteProfil()); return l.leck ? l.grund : null; },
  fragen: fremdFrage, fremdNein: FREMD_NEIN,
});
