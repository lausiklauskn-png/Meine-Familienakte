// 2.28.143: „Mögliche Zusammenhänge“ rechnen im Hintergrund in kleinen Stücken, einmal je Stand der Akte (vorher bei jedem Öffnen und jeder Änderung am Stück –
// mit 600 Unterlagen und 150 Vorgängen minutenlang). Das Ergebnis bleibt gemerkt, bis sich Unterlagen, Einträge, Verknüpfungen oder Ablehnungen ändern.
import { useEffect, useState } from "react";
import { zusammenhaengeInStuecken, type ContextLinkSuggestion } from "../lib/family-context-linking";
import { luft, mitArbeit } from "../lib/arbeit";

type Eingabe = Parameters<typeof zusammenhaengeInStuecken>[0];
let gemerkt: { basis: readonly unknown[]; liste: ContextLinkSuggestion[] } | null = null;
const gleich = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** null = wird noch gerechnet. `basis`: die Listen aus dem Zustand der App (dieselbe Liste = derselbe Stand); `an`: erst rechnen, wenn es gebraucht wird. */
export function useZusammenhaenge(eingabe: Eingabe, basis: readonly unknown[], an: boolean): ContextLinkSuggestion[] | null {
  const [stand, setStand] = useState(gemerkt);
  useEffect(() => {
    if (!an || (gemerkt && gleich(gemerkt.basis, basis))) { setStand(gemerkt); return undefined; }
    let weg = false;
    // erst zeichnet die Seite, dann wird gerechnet
    const t = window.setTimeout(() => { void mitArbeit("Sucht Zusammenhänge …", () => zusammenhaengeInStuecken(eingabe, luft, () => weg)).then((liste) => { if (liste && !weg) { gemerkt = { basis, liste }; setStand(gemerkt); } }); }, 250);
    return () => { weg = true; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [an, ...basis]);
  return stand && gleich(stand.basis, basis) ? stand.liste : null;
}
