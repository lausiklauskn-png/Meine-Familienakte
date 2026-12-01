// Anschluss des Claude-Kerns an die Maske und die Prüfliste dieser Akte (Stufe K1).
// Dieselbe Maske wie im Pseudo-Fenster und in „Mit KI arbeiten“ (lib/ki-weg.ts): Namen, Anschriften, Nummern werden Platzhalter,
// Stellen der Akte bleiben lesbar; der Rückweg läuft über die Rückweg-Prüfung aus PseudoDoc. Kein Netzweg, kein DOM.
import { maskieren, zurueckfuehren, type MaskeProfil } from "./maske.ts";
import type { Pseudonymisierer } from "./ki-auftrag.ts";
import { firmenSchuetzen } from "./sortierkern/ki-sortieren.ts";
import { rueckwegPruefen } from "./pseudokern/rueckweg.ts";
import type { Tor } from "./claudekern/lauf.ts";

const ohneMarke = (t: string) => t.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "");

export function claudeTor(p: Pseudonymisierer, profil: MaskeProfil): Tor {
  const firmen = [...new Set(profil.stellen)];
  const fs = firmenSchuetzen(firmen);
  const p2: MaskeProfil = { ...profil, nieVerdecken: [...(profil.nieVerdecken || []), ...firmen] };
  return {
    verdecken(text, map) { const r = maskieren(p, fs.schuetzen(text), p2, map); return { text: fs.zurueck(ohneMarke(r.text)), map: r.map, leck: r.leck }; },
    zurueck(text, map) { const r = zurueckfuehren(p, text, map); return { text: ohneMarke(r.text), offen: r.offen }; },
    pruefen(antwort, klar, map, gesendet) {
      return rueckwegPruefen(antwort, klar, map, gesendet).filter((x) => x.stufe !== "ok" && x.kennung !== "PLATZHALTER-UEBRIG" && x.kennung !== "PLATZHALTER-FEHLT").map((x) => x.satz);
    },
  };
}

/** Kennungen der Prüfliste (pruefer-mail.js, byte-gleich im Klon von Workflow PDF), bei denen ein Text nicht an eine KI geht.
 *  Dieselbe Liste wie in Private Brain Pro (modules/ki-reinigung.js). */
export const SPERRT = ["KI-ANWEISUNG", "UNSICHTBARE-ZEICHEN", "VERSTECKTER-TEXT"];
export type Pruefliste = { pruefeMail: (roh: string) => { stellen?: Array<{ kennung: string }> } };

/** Text mit der Prüfliste prüfen. Ohne Liste oder bei einem Fehler: „UNGEPRUEFT“ – dann geht der Text nicht hinaus. */
export function anweisungPruefer(liste: Pruefliste | null | undefined): (text: string) => string[] {
  return (text) => {
    if (!liste || typeof liste.pruefeMail !== "function") return ["UNGEPRUEFT"];
    try { return [...new Set((liste.pruefeMail(`\n${text}`).stellen || []).map((s) => s.kennung).filter((k) => SPERRT.includes(k)))]; }
    catch { return ["UNGEPRUEFT"]; }
  };
}
