// 2.28.144 (Klaus: „Bei anderen Nutzern darf das mit den zwei Tresoren gar nicht erst passieren“): vor einer Übergabe an eine andere Pro-App klären,
// in welchen Tresor sie geht. Regel in lib/gemeinsamer-tresor.ts, zweiter Platz nativ (FamilienakteTresorPlugin), gesendet wird in app/pro-verbund.ts.
import { datentraegerLaden, ortText } from "./datentraeger";
import { askChoice } from "./page-dialogs";
import { PRO_ZIELE, UEBERGABE_MERKER, type ProZiel } from "./pro-verbund";
import { proTresor, proTresorCode, proTresorMeldung, proUebergabeOrt } from "./pro-tresor";
import { GEMEINSAMER_NAME, istGemeinsamerName, merkerLesen, tresorOrdnerName, uebergabeWeg } from "../lib/gemeinsamer-tresor";

const alsFehler = (e: unknown) => { const t = proTresorMeldung(proTresorCode(e)); return t ? new Error(t) : e instanceof Error ? e : new Error("Der gemeinsame Tresor wurde nicht verbunden. Es wurde nichts übergeben."); };
const merken = (tresor: string, aendern: (m: ReturnType<typeof merkerLesen>) => void) => {
  const m = merkerLesen(localStorage.getItem(UEBERGABE_MERKER), tresor); aendern(m);
  try { localStorage.setItem(UEBERGABE_MERKER, JSON.stringify(m)); } catch { /* ohne Merker fragt die Akte beim nächsten Mal wieder */ }
};
let laeuft: Promise<boolean> | null = null;
/** true = es kann übergeben werden; false = abgebrochen, nichts übergeben. Wirft mit verständlichem Grund. Zwei gleichzeitige Übergaben fragen nur einmal. */
export function uebergabeOrtKlaeren(ziel: ProZiel): Promise<boolean> {
  if (!laeuft) laeuft = klaeren(ziel).finally(() => { laeuft = null; });
  return laeuft;
}
async function klaeren(ziel: ProZiel): Promise<boolean> {
  const stand = await proTresor.zustand();
  if (stand.status !== "offen" || !stand.id) return true; // die Übergabe selbst nennt den Grund
  const id = stand.id, name = PRO_ZIELE[ziel], merker = merkerLesen(localStorage.getItem(UEBERGABE_MERKER), id), kann = proUebergabeOrt.verfuegbar();
  let weg = uebergabeWeg({ stand, ziel, merker, benutzt: null });
  if (weg === "fragen") weg = uebergabeWeg({ stand, ziel, merker, benutzt: await proUebergabeOrt.zielBenutzt(id, ziel) });
  if (weg === "arbeitsplatz") return true;
  if (weg === "gemeinsam") {
    if (stand.uebergabeOrt?.status === "offen") return true;
    if (stand.uebergabeOrt?.status !== "gesperrt") throw new Error(`Der gemeinsame Tresor „${ortText(stand.uebergabeOrt?.ort)}“ ist gerade nicht erreichbar (z. B. Datenträger entnommen). Es wurde nichts übergeben.`);
    try { await proUebergabeOrt.entsperren(); return true; } catch (e) { if (proTresorCode(e) === "FA_TRESOR_ABGEBROCHEN") return false; throw alsFehler(e); }
  }
  await datentraegerLaden(); const eigener = ortText(stand.ort) || "ein anderer Ordner";
  const wahl = await askChoice(kann
    ? `Deine anderen Apps benutzen einen gemeinsamen Tresor. Dorthin übergeben?\nDeine Akte liegt im Tresor „${eigener}“. ${name} sucht meist in „${GEMEINSAMER_NAME}“ und sieht die Dateien sonst nicht.`
    : `Benutzt ${name} denselben Tresor?\nDeine Akte liegt im Tresor „${eigener}“. ${name} sucht meist in „${GEMEINSAMER_NAME}“ und sieht die Dateien sonst nicht. Einen anderen Tresor verbindest du unter „Tresor & Backup“.`,
    [...(kann ? [{ id: "dorthin", label: "Ja, dorthin" }] : []), { id: "hier", label: kann ? "Nein, hier lassen" : "Ja, trotzdem geben" }], "Abbrechen");
  if (!wahl) return false;
  if (wahl === "hier") { merken(id, (m) => { m.hier = [...new Set([...m.hier, ziel])]; }); return true; }
  try { await proUebergabeOrt.waehlen(); } catch (e) { if (proTresorCode(e) === "FA_TRESOR_ABGEBROCHEN") return false; throw alsFehler(e); }
  merken(id, (m) => { m.gemeinsam = true; });
  return true;
}

/** 2.28.144: liegt die Akte in einem eigenen Tresor statt im gemeinsamen der Pro-Apps? (Ort unbekannt = nichts behaupten) */
export const nichtGemeinsam = (ort: string | undefined | null) => !!tresorOrdnerName(ort) && !istGemeinsamerName(ort);
/* Der Umzug der ganzen Akte in den gemeinsamen Tresor ist bewusst nicht dabei (Entscheidung HS-NEU 25.12.2026 nach unabhängiger Prüfung: eine nicht kopierte oder währenddessen
 * abgelegte Datei konnte im alten Tresor zurückbleiben). Neu gebaut in app/akten-umzug.ts, ausgeblendet bis zur nächsten unabhängigen Prüfung – Wächter: scripts/run-gemeinsamer-tresor-tests.mjs. */
