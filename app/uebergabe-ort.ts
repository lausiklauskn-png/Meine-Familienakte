// 2.28.144 (Klaus: „Bei anderen Nutzern darf das mit den zwei Tresoren gar nicht erst passieren“): vor einer Übergabe an eine andere Pro-App klären,
// in welchen Tresor sie geht. Regel in lib/gemeinsamer-tresor.ts, zweiter Platz nativ (FamilienakteTresorPlugin), gesendet wird in app/pro-verbund.ts.
import { datentraegerLaden, ortText } from "./datentraeger";
import { askChoice, askConfirm } from "./page-dialogs";
import { PRO_ZIELE, UEBERGABE_MERKER, type ProZiel } from "./pro-verbund";
import { proTresor, proTresorCode, proTresorMeldung, proTresorProfile, proUebergabeOrt } from "./pro-tresor";
import { GEMEINSAMER_NAME, istGemeinsamerName, merkerLesen, tresorOrdnerName, uebergabeWeg } from "../lib/gemeinsamer-tresor";

/** Umzug der geöffneten Akte in den gemeinsamen Tresor; die Seite reicht ihn herein (sie kennt die Akte). true = umgezogen. */
type Umziehen = (vonId: string, nachId: string) => Promise<boolean>;
let umziehen: Umziehen | null = null;
export function aktenUmzugAnbinden(fn: Umziehen | null) { umziehen = fn; }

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
    [...(kann ? [{ id: "dorthin", label: "Ja, dorthin" }, ...(umziehen ? [{ id: "umziehen", label: "Akte dorthin umziehen …" }] : [])] : []), { id: "hier", label: kann ? "Nein, hier lassen" : "Ja, trotzdem geben" }], "Abbrechen");
  if (!wahl) return false;
  if (wahl === "hier") { merken(id, (m) => { m.hier = [...new Set([...m.hier, ziel])]; }); return true; }
  let neu: { id: string };
  try { neu = await proUebergabeOrt.waehlen(); } catch (e) { if (proTresorCode(e) === "FA_TRESOR_ABGEBROCHEN") return false; throw alsFehler(e); }
  merken(id, (m) => { m.gemeinsam = true; });
  if (wahl !== "umziehen" || !umziehen) return true;
  const ok = await umziehen(id, neu.id);
  // Nach dem Umzug liegt die Akte selbst im gemeinsamen Tresor, wie er auch heißt: nicht mehr fragen.
  if ((await proTresor.zustand()).id === neu.id) merken(neu.id, (m) => { m.hier = Object.keys(PRO_ZIELE); });
  return ok;
}

/** 2.28.144: liegt die Akte in einem eigenen Tresor statt im gemeinsamen der Pro-Apps? (Ort unbekannt = nichts behaupten) */
export const nichtGemeinsam = (ort: string | undefined | null) => !!tresorOrdnerName(ort) && !istGemeinsamerName(ort);
export const umzugMoeglich = () => proUebergabeOrt.verfuegbar() && !!umziehen;
/** „Umziehen …“ an der Tresor-Karte: gemeinsamen Tresor wählen, dann dieselbe geprüfte Kopie wie vor einer Übergabe. false = abgebrochen. */
export async function akteUmziehenStarten(): Promise<boolean> {
  const stand = await proTresor.zustand(); if (stand.status !== "offen" || !stand.id || !umziehen) throw new Error("Bitte zuerst den Pro-Tresor entsperren.");
  const id = stand.id; let neu: { id: string };
  try { neu = await proUebergabeOrt.waehlen(); } catch (e) { if (proTresorCode(e) === "FA_TRESOR_ABGEBROCHEN") return false; throw alsFehler(e); }
  merken(id, (m) => { m.gemeinsam = true; });
  const ok = await umziehen(id, neu.id);
  if ((await proTresor.zustand()).id === neu.id) merken(neu.id, (m) => { m.hier = Object.keys(PRO_ZIELE); });
  return ok;
}

/** Rückfrage und Abschluss des Umzugs. `kopieren` prüft jede Datei und stellt danach das Register in EINEM Schreiben um. */
export async function akteUmziehenMitFrage(vonId: string, nachId: string, kopieren: () => Promise<{ kopiert: number; fehler: string[] }>): Promise<{ kopiert: number; fehler: string[] } | null> {
  if (!await askConfirm("Akte in den gemeinsamen Tresor umziehen?\nJede Datei wird kopiert und geprüft, erst danach arbeitet die Akte dort. Der bisherige Ordner bleibt unverändert liegen.")) return null;
  const r = await kopieren();
  // Profile für die Maske ziehen mit; misslingt das, legt die App sie beim nächsten Ändern neu an.
  try {
    if (proTresorProfile.verfuegbar()) {
      const eigen = (x: Awaited<ReturnType<typeof proTresorProfile.lesen>>) => x.find((p) => p.schreiber === "familienakte" && p.text);
      const alt = eigen(await proTresorProfile.lesen(vonId));
      if (alt?.text && !eigen(await proTresorProfile.lesen(nachId))) await proTresorProfile.schreiben(nachId, alt.text);
    }
  } catch (e) { console.warn("Profile nicht mit umgezogen", e); }
  await proUebergabeOrt.wirdArbeitsplatz(nachId);
  // Ist alles drüben, braucht die Akte den alten Tresor nicht mehr; sonst bleibt er zum Lesen der übrigen Dateien verbunden.
  if (!r.fehler.length) await proUebergabeOrt.vergessen().catch(() => undefined);
  window.dispatchEvent(new Event("familienakte:pro-tresor"));
  return r;
}
