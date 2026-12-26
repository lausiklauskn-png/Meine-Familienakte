// Die ganze Akte zieht in den gemeinsamen Tresor der Pro-Apps (2.28.145, Bedingungen HS-NEU 26.12.2026). AUSGEBLENDET, bis eine unabhängige Prüfung ihn freigibt:
// `UMZUG_FREI` bleibt false, dann führt kein Weg der Oberfläche hierher (Wächter scripts/run-gemeinsamer-tresor-tests.mjs). Kopieren, Zurücklesen und Umstellen: app/local-vault.ts.
// Abbrechen ändert nichts und meldet keinen Erfolg · umgestellt wird nur, wenn alles drüben ist · der bisherige Tresor bleibt unberührt, und nichts rät dazu, ihn zu löschen.
import { mitDienst } from "./arbeit-dienst";
import { ortText, datentraegerLaden } from "./datentraeger";
import { ANGEHALTEN, UMZUG_RUHE_MS, UmzugUnlesbar, akteInTresorUmziehen, aktenUmzugAbschliessen, aktenUmzugOffen, umzugUmfang } from "./local-vault";
import { askConfirm } from "./page-dialogs";
import { PRO_ZIELE, UEBERGABE_MERKER } from "./pro-verbund";
import { proTresor, proTresorCode, proTresorMeldung, proTresorProfile, proTresorUebergaben, proUebergabeOrt } from "./pro-tresor";
import { GEMEINSAMER_NAME, istGemeinsamerName, merkerLesen } from "../lib/gemeinsamer-tresor";

export const UMZUG_FREI: boolean = false;
/** Der Schalter ist nur für Proben; in der App setzt ihn nichts. */
export const umzugSichtbar = () => (UMZUG_FREI || (globalThis as { __umzugProbe?: boolean }).__umzugProbe === true) && proUebergabeOrt.verfuegbar();

export type UmzugErgebnis = { art: "abgebrochen"; text: string } | { art: "fertig"; text: string } | { art: "rest"; text: string };
const NICHTS = "Umzug abgebrochen – es wurde nichts geändert.";
const verstaendlich = (e: unknown) => { const t = proTresorMeldung(proTresorCode(e)); return t ? new Error(`${t} Es wurde nichts umgestellt.`) : e instanceof Error ? e : new Error("Der Umzug hat nicht geklappt. Es wurde nichts umgestellt."); };
const gross = (b: number) => b >= 1e9 ? `${(b / 1e9).toLocaleString("de-DE", { maximumFractionDigits: 1 })} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`;
const abgebrochen = (e: unknown) => proTresorCode(e) === "FA_TRESOR_ABGEBROCHEN" || (e instanceof Error && e.message === ANGEHALTEN);

/** Der neue Tresor wird Arbeitsplatz der App. `fragen`: darf dafür nach dem Passwort des neuen Tresors fragen. */
async function arbeitsplatz(nach: string, fragen: boolean) {
  let s = await proTresor.zustand(); if (s.id === nach) return;
  if (s.uebergabeOrt?.id !== nach) throw new Error("Der neue Tresor ist gerade nicht erreichbar.");
  if (s.uebergabeOrt.status === "gesperrt") { if (!fragen) throw new Error("Der neue Tresor ist noch gesperrt."); await proUebergabeOrt.entsperren(); s = await proTresor.zustand(); }
  if (s.uebergabeOrt?.status !== "offen") throw new Error("Der neue Tresor ist gerade nicht erreichbar.");
  await proUebergabeOrt.wirdArbeitsplatz(nach);
  // Die Akte liegt jetzt selbst im gemeinsamen Tresor: vor einer Übergabe nicht mehr fragen.
  try { const m = merkerLesen(localStorage.getItem(UEBERGABE_MERKER), nach); m.hier = Object.keys(PRO_ZIELE); localStorage.setItem(UEBERGABE_MERKER, JSON.stringify(m)); } catch { /* dann fragt sie einmal */ }
}
/** Der bisherige Tresor, wenn dort noch Dateien der Akte liegen. Nach einem Neustart ist er zu: nur nach einem Tipp (`fragen`) wird nach seinem Passwort gefragt. */
async function bisheriger(von: string, fragen: boolean) {
  const ist = async () => { const s = await proTresor.zustand(); return s.id === von ? s.status : s.uebergabeOrt?.id === von ? s.uebergabeOrt.status : "getrennt"; };
  const neu = await proTresor.zustand(); if (neu.id !== von && neu.status === "gesperrt") { if (!fragen) throw new Error(NOCH_ZU); await proTresor.entsperren(); }
  let st = await ist(); if (st === "gesperrt" && fragen) { await proUebergabeOrt.bisherigenEntsperren(); st = await ist(); }
  if (st === "offen") return;
  throw new Error(st === "gesperrt" ? "Dafür muss der bisherige Tresor noch einmal geöffnet werden." : "Der bisherige Tresor ist gerade nicht erreichbar. Bitte seinen Datenträger einstecken.");
}
const NOCH_ZU = "Bitte zuerst den Tresor deiner Akte entsperren.";
const dateien = (n: number) => n === 1 ? "1 Datei" : `${n} Dateien`;
let uhr: ReturnType<typeof setTimeout> | undefined;
/** Nach dem Umstellen und bei jedem Öffnen: Arbeitsplatz der App umstellen, Nachzügler holen. Ohne begonnenen Umzug geschieht nichts. Rückgabe: Satz für die Karte oder null. */
let nachholend: Promise<unknown> = Promise.resolve();
export function umzugNachholen(akte: FileSystemDirectoryHandle, fragen = false): Promise<string | null> { const p = nachholend.then(() => nachholen(akte, fragen)); nachholend = p.catch(() => undefined); return p; }
async function nachholen(akte: FileSystemDirectoryHandle, fragen: boolean): Promise<string | null> {
  const offen = await aktenUmzugOffen(akte); if (!offen) return null;
  try {
    const fertig = await aktenUmzugAbschliessen(akte, (nach) => arbeitsplatz(nach, fragen), (von) => bisheriger(von, fragen));
    // Der bisherige Tresor bleibt als zweiter Platz gemerkt: gesendete Briefe lassen sich von dort noch „Zurückholen“ (bis 2.28.145 vergaß die App ihn nach zehn Minuten).
    // Noch nicht fertig: in derselben Sitzung noch einmal nachsehen, solange beide Tresore offen sind.
    if (!fertig) { clearTimeout(uhr); uhr = setTimeout(() => void umzugNachholen(akte), Math.max(0, Date.parse(offen.am) + UMZUG_RUHE_MS - Date.now()) + 1000); }
    return null;
  } catch (e) {
    if (!fragen && e instanceof Error && e.message === NOCH_ZU) return null; // nach dem Entsperren sieht die App noch einmal nach
    const rest = (await aktenUmzugOffen(akte).catch(() => null))?.rest || 0, grund = proTresorMeldung(proTresorCode(e)) || (e instanceof Error ? e.message : "bitte noch einmal versuchen.");
    return rest ? `Deine Akte arbeitet im neuen Tresor, aber ${dateien(rest)} ${rest === 1 ? "liegt" : "liegen"} noch nur im bisherigen. ${grund}` : `Deine Akte liegt vollständig im neuen Tresor, der letzte Schritt fehlt noch: ${grund}`;
  }
}

export async function akteUmziehenStarten(akte: FileSystemDirectoryHandle, fortschritt: (n: number, gesamt: number) => void): Promise<UmzugErgebnis> {
  if (!umzugSichtbar()) throw new Error("Der Umzug ist in dieser Fassung nicht freigegeben.");
  const vorher = await proTresor.zustand(); if (vorher.status !== "offen" || !vorher.id) throw new Error("Bitte zuerst den Pro-Tresor entsperren.");
  const von = vorher.id, alter = await aktenUmzugOffen(akte); if (alter?.rest) throw new Error(`Vom letzten Umzug ${alter.rest === 1 ? "liegt" : "liegen"} noch ${dateien(alter.rest)} nur im früheren Tresor. Bitte zuerst „Umzug abschließen“.`);
  // Erst fragen, dann wählen: „Abbrechen“ lässt auch die Wahl des Tresors, wie sie war.
  if (!await askConfirm(`Akte in den gemeinsamen Tresor umziehen?\nDu wählst den Tresor der anderen Apps (meist „${GEMEINSAMER_NAME}“). Jede Datei wird dorthin kopiert und geprüft. Erst wenn alle drüben sind, arbeitet die Akte dort. Der bisherige Tresor bleibt unverändert – bitte so liegen lassen.`)) return { art: "abgebrochen", text: NICHTS };
  let nach: string;
  try {
    const da = vorher.uebergabeOrt;
    if (da?.id && istGemeinsamerName(da.ort) && da.status !== "nicht_erreichbar") { if (da.status === "gesperrt") await proUebergabeOrt.entsperren(); nach = da.id; }
    else nach = (await proUebergabeOrt.waehlen()).id;
  } catch (e) { if (abgebrochen(e)) return { art: "abgebrochen", text: NICHTS }; throw verstaendlich(e); }
  try {
    // Was andere Apps in den bisherigen Tresor gelegt haben und die Akte noch nicht geholt hat, sähe sie danach nicht mehr.
    const wartet = (await proTresorUebergaben.eingang(von)).items.length; if (wartet) throw new Error(`Im bisherigen Tresor ${wartet === 1 ? "liegt noch 1 Übergabe" : `liegen noch ${wartet} Übergaben`} für die Familienakte. Bitte erst mit ⟳ abholen, dann umziehen. Es wurde nichts umgestellt.`);
    // Platz im neuen Tresor: vorher sagen, nicht erst nach einer halben Stunde Kopieren. Nach einem abgebrochenen Versuch liegt ein Teil schon dort – darum eine Frage, keine Sperre.
    const umfang = await umzugUmfang(akte, von), noetig = Math.ceil(umfang.bytes * 1.05) + 20 * 1048576, frei = await proUebergabeOrt.platz(nach);
    if (frei >= 0 && frei < noetig && !await askConfirm(`Dort ist wohl zu wenig Platz\nDie Akte braucht etwa ${gross(noetig)}, frei sind ${gross(frei)}. Reicht der Platz nicht, wird nichts umgestellt, und deine Akte arbeitet weiter wie bisher. Trotzdem versuchen?`)) return { art: "abgebrochen", text: NICHTS };
    const lauf = (ohne: string[]) => mitDienst({ art: "umzug", titel: "Akte zieht in den gemeinsamen Tresor" }, async (dienst) => {
      const p = await profileMitnehmen(von, nach);
      return { profile: p, r: await akteInTresorUmziehen(akte, von, nach, { ohne, abbruch: dienst.signal, fortschritt: (n, gesamt) => { fortschritt(n, gesamt); dienst.stand(`Datei ${n} von ${gesamt}`, n, gesamt); } }) };
    });
    let ohne: string[] = [], ergebnis: Awaited<ReturnType<typeof lauf>>;
    for (;;) try { ergebnis = await lauf(ohne); break; } catch (e) {
      if (!(e instanceof UmzugUnlesbar)) throw e;
      if (!await askConfirm(`${dateien(e.pfade.length)} im bisherigen Tresor ${e.pfade.length === 1 ? "lässt" : "lassen"} sich nicht lesen\n${e.titel.slice(0, 8).map((t) => `„${t}“`).join(", ")}${e.titel.length > 8 ? ` und ${e.titel.length - 8} weitere` : ""}\n\nAm Umzug liegt das nicht, ${e.pfade.length === 1 ? "sie ist" : "sie sind"} dort beschädigt oder weg. Hast du eine Sicherung, dann erst „Abbrechen“ und „Sicherung einlesen“ – das holt sie zurück. Ohne sie umziehen? ${e.pfade.length === 1 ? "Der Eintrag bleibt" : "Die Einträge bleiben"} in der Akte stehen.`)) return { art: "abgebrochen", text: `${e.message} Mit „Sicherung einlesen“ kannst du sie aus einer Sicherung zurückholen.` };
      ohne = [...ohne, ...e.pfade];
    }
    const { r, profile } = ergebnis;
    // Ab hier steht alles im neuen Tresor; scheitert der letzte Schritt, holt ihn die App beim nächsten Öffnen nach.
    const rest = await umzugNachholen(akte, true); await datentraegerLaden();
    if (rest) return { art: "rest", text: rest };
    const ort = ortText((await proTresor.zustand()).ort) || GEMEINSAMER_NAME;
    return { art: "fertig", text: `✓ Deine Akte arbeitet jetzt im Tresor „${ort}“ (${r.unterlagen} ${r.unterlagen === 1 ? "Unterlage" : "Unterlagen"}, ${r.dateien} Dateien geprüft).${profile === "andere" ? " Dort gab es schon Profile für die Maske – die gelten jetzt." : ""} Der bisherige Tresor ist unverändert – bitte so liegen lassen.` };
  } catch (e) { if (abgebrochen(e)) return { art: "abgebrochen", text: "Umzug angehalten – es wurde nichts umgestellt, deine Akte arbeitet weiter wie bisher." }; throw verstaendlich(e); }
}
/** Die Profile für die Maske gehören dazu: ohne sie wird nichts umgestellt. Hat der neue Tresor schon welche der Familienakte (anderes Gerät), bleiben sie. */
async function profileMitnehmen(von: string, nach: string): Promise<"keine" | "kopiert" | "gleich" | "andere"> {
  if (!proTresorProfile.verfuegbar()) return "keine";
  const eigen = async (id: string) => (await proTresorProfile.lesen(id)).find((x) => x.schreiber === "familienakte" && x.text)?.text;
  const alt = await eigen(von); if (!alt) return "keine";
  const dort = await eigen(nach); if (dort) return dort === alt ? "gleich" : "andere";
  await proTresorProfile.schreiben(nach, alt); if (await eigen(nach) !== alt) throw new Error("Die Profile für die Maske kamen nicht unverändert im neuen Tresor an. Es wurde nichts umgestellt."); return "kopiert";
}
