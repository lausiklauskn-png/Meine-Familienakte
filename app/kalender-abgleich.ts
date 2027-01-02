// Kalender-Abgleich (Klaus 2026-11-05): Einstellung je Gerät (Demo getrennt), Plan aus dem Kern, Ausführung beim Anbieter,
// Zuordnung zurück ins Register. Läuft nur, wenn der Nutzer einen Kalender verbunden hat; nichts geschieht still.
import { workspaceStorage } from "../lib/demo-workspace.ts";
import { abgleichPlan, wahlStand, wasFehlt, ERINNERUNG_VORGABE, erinnerungenOrdnen, fristKennungen, icsDatei, kalenderEintrag, kalenderFelder, kalenderUid, soll, type ErinnerungsWahl, type KalenderAnbieter, type KalenderEintrag, type KalenderQuelle } from "../lib/kalender";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { lokaleFelder, lokalStand, zeitStand } from "../lib/kalender-einlesen";
import { ANBIETER, KalenderFehler } from "./kalender-anbieter";
import { dateiAusgeben } from "./dateiausgabe";
import { kalenderNummernPruefen, readLocalVaultData, registerRettung, updateLocalScheduleKalender } from "./local-vault";
import { kalenderGeraetSetzen } from "../lib/kalender-geraet";
import { geraetKennung } from "./laufwerk";
import { geholtSteht, ueberzaehlige, wartetNoch, type ImKalender, type Ueberzaehlig } from "../lib/kalender-nummern";

if (typeof window !== "undefined") kalenderGeraetSetzen(geraetKennung().id);
/** Vor jedem Lauf: welches Gerät ist dieses, und stimmen die Nummern im Kalender? Schlägt das Nachsehen fehl, läuft gar nichts. Gibt an, ob sich im Verzeichnis etwas geändert hat. */
export async function nummernPruefen(handle: FileSystemDirectoryHandle, einst: KalenderEinst): Promise<boolean> {
  kalenderGeraetSetzen(geraetKennung().id); const a = ANBIETER[einst.anbieter]; if (einst.anbieter !== "geraet" || !a.nachsehen) return false;
  return !!(await kalenderNummernPruefen(handle, async (nummern) => ({ da: await a.nachsehen!(nummern), kalender: await a.kalender() })));
}

/** Überzählige Einträge der Akte in den benutzten Kalendern dieses Geräts (30 Tage zurück, ein Jahr voraus). Liest nur. */
export async function ueberzaehligeSuchen(handle: FileSystemDirectoryHandle, einst: KalenderEinst): Promise<Ueberzaehlig[]> {
  const a = ANBIETER[einst.anbieter]; if (einst.anbieter !== "geraet" || !a.lesen) return []; await nummernPruefen(handle, einst);
  const { records, relations } = await readLocalVaultData(handle), ids = new Set([einst.kalenderId, ...records.flatMap((r) => (kalenderFelder(r).kalender || []).filter((z) => z.anbieter === "geraet").map((z) => z.kalenderId))]);
  const termine = []; for (const id of ids) termine.push(...(await a.lesen(id)).termine); const opt = { vorgabe: einst.erinnerungen, relations, records }, l = ueberzaehlige(records, termine, opt); if (!l.length || !a.nachsehen) return l;
  // Erinnerungen liefert nur das Nachsehen; ohne sie (ältere Hülle) zählt der Rest
  const da = await a.nachsehen(l.map((t) => t.eintragId)); return ueberzaehlige(records, termine.map((t) => { const x = da.get(t.eintragId); return x?.erinnerungen ? { ...t, erinnerungen: x.erinnerungen } : t; }), opt);
}

export const KALENDER_EINST_SCHLUESSEL = "familienakte-kalender-v1";
export type KalenderEinst = {
  anbieter: KalenderAnbieter;
  kalenderId: string;
  kalenderName: string;
  konto?: string;
  erinnerungen: ErinnerungsWahl[];
  letzterAbgleich?: string;
  letzterFehler?: string | null;
  /** So viele Einträge der App stehen neben einem abweichenden; bleibt stehen, bis jemand „Doppelte im Kalender suchen“ antippt */
  daneben?: number;
  /** Stufe D: Termine aus dem Kalender holen – welche Kalender, Merker je Kalender, letzter Lauf. */
  einlesen?: { an: boolean; kalender: Array<{ id: string; name: string }>; staende: Record<string, string | null>; /** Nach welcher Regel zuletzt gelesen wurde. Ab 2 kommen Termine der anderen Akten-Apps mit: einmal alles neu lesen, die Merker kennen sie als übersprungen */ regel?: number; zuletzt?: string | null; fehler?: string | null };
};

export function kalenderEinstLesen(): KalenderEinst | null {
  try {
    const e = JSON.parse(workspaceStorage.getItem(KALENDER_EINST_SCHLUESSEL) || "null") as KalenderEinst | null;
    if (!e || !(e.anbieter in ANBIETER) || typeof e.kalenderId !== "string") return null;
    return { ...e, erinnerungen: Array.isArray(e.erinnerungen) ? erinnerungenOrdnen(e.erinnerungen) : ERINNERUNG_VORGABE };
  } catch { return null; }
}
/** Ergebnis eines Laufs ablegen: auf dem Stand von JETZT, nicht auf dem, mit dem der Lauf begann. Sonst nahm das Holen dem Abgleich sein Datum wieder weg („Letzter Abgleich“ blieb stehen, Klaus 01.01.2027, 2.28.162) und der Abgleich dem Holen seine Merker. */
export function kalenderStandMerken(einst: KalenderEinst, neu: (e: KalenderEinst) => KalenderEinst) {
  const jetzt = (globalThis as { __kalenderStandAlt?: boolean }).__kalenderStandAlt /* nur Gegenprobe */ ? einst : kalenderEinstLesen();
  if (jetzt && jetzt.anbieter === einst.anbieter && jetzt.kalenderId === einst.kalenderId) kalenderEinstSchreiben(neu(jetzt)); // inzwischen getrennt oder anderer Kalender: nichts zurückholen
}
export function kalenderEinstSchreiben(e: KalenderEinst | null) {
  try { if (e) workspaceStorage.setItem(KALENDER_EINST_SCHLUESSEL, JSON.stringify(e)); else workspaceStorage.removeItem(KALENDER_EINST_SCHLUESSEL); } catch { /* nur für diese Sitzung */ }
  window.dispatchEvent(new Event("familienakte-kalender"));
}

export type AbgleichErgebnis = { /** nichts getan: im Verzeichnis der Akte fehlt etwas, erst muss zurückgeholt sein (2.28.162: früher still) */ ruht?: true; angelegt: number; geaendert: number; entfernt: number; gleich: number; fehler: string[]; /** Nummern wurden geprüft, das Verzeichnis ist neu */ geprueft?: true; /** Fristen, zu denen im Kalender schon ein Eintrag mit anderem Titel oder anderer Zeit steht; er blieb, der eigene kam daneben */ daneben?: number };
/** Ein Satz für alle, mit dem Weg dorthin. Warum er anders ist, weiß die App nicht: kopiert, verschoben, andere Zeitzone. */
/** Ohne Titel: bei „Zahnarzt“ verdeckte die Meldung sich sonst ganz (lib/ui-activity.ts); sie stehen in der Liste. */
export const danebenSatz = (n: number) => `${n === 1 ? `Im Kalender steht zu einer Frist schon ein Eintrag mit anderem Titel oder anderer Zeit. Er blieb` : `Im Kalender stehen zu ${n} Fristen schon Einträge mit anderem Titel oder anderer Zeit. Sie blieben`} unverändert, die App hat ihren eigenen daneben eingetragen. Ansehen: im Kalender unter „5 · Stand“ auf „Doppelte im Kalender suchen“ tippen.`;

/** Was im Gerätekalender gerade unter dieser Nummer steht. Eine Folge einer Serie hat dort keinen eigenen Eintrag: sie kommt aus dem Lesen des Kalenders (Fund HS-WPP 2, 01.01.2027: sonst überschrieb die App eine dort geänderte Folge). */
async function dortJetzt(anbieter: (typeof ANBIETER)[KalenderAnbieter], q: KalenderQuelle): Promise<ImKalender | undefined> {
  if (!q.eintragId.includes("#")) return (await anbieter.nachsehen!([q.eintragId])).get(q.eintragId);
  const t = (await anbieter.lesen!(q.kalenderId, null)).termine.find((x) => x.eintragId === q.eintragId); return t && { kalenderId: t.kalenderId, titel: t.titel, beginn: t.beginn, ende: t.ende || null, ganztags: t.ganztags, beschreibung: t.beschreibung || "", uid: t.uid || "" };
}
/**
 * Der Eintrag dieser Frist, wenn die App seine Nummer nicht (mehr) kennt. Die Kennung steht in der Beschreibung und wandert mit, wenn jemand den Eintrag im Kalender kopiert. Darum zählt nur, wo Titel und Beginn stimmen,
 * sonst der, der noch genau so dasteht, wie die App ihn zuletzt schrieb (`letzte`, zeitStand). Alles andere ist vielleicht eine Kopie des Nutzers oder von ihm verschoben: es bleibt, wie es ist (`anders`), und die App trägt ihren
 * eigenen daneben ein (Fund HS-WPP 2, 02.01.2027; vorher nahm sie den ersten und überschrieb ihn samt Notiz).
 */
async function eigenerEintrag(anbieter: (typeof ANBIETER)[KalenderAnbieter], kalenderId: string, e: KalenderEintrag, vergeben: Set<string>, letzte?: string): Promise<{ eintragId?: string; gleich?: boolean; /** trägt schon den Satz dieser App */ satz?: string; anders?: true }> {
  const l = (await anbieter.finden?.(kalenderId, e) || []).filter((t) => !vergeben.has(t.eintragId)); if (!l.length) return {};
  if ((globalThis as { __ersterTrefferAlt?: boolean }).__ersterTrefferAlt /* nur Gegenprobe */) return l[0];
  const nummern = [...new Set(l.map((t) => t.eintragId))], da = anbieter.nachsehen ? await anbieter.nachsehen(nummern) : new Map<string, ImKalender>(), g = l.find((t) => t.gleich)?.eintragId;
  if (g) return { eintragId: g, gleich: true, ...(e.satz && da.get(g)?.beschreibung.includes(e.satz) ? { satz: e.satz } : {}) };
  const wie = letzte && nummern.find((n) => { const x = da.get(n); return !!x && zeitStand(x) === letzte; }); if (wie) return { eintragId: wie, gleich: false };
  return { anders: true };
}
/**
 * Führt den Plan aus. Jeder Schritt einzeln: ein Fehler bei einer Frist hält die anderen nicht auf und wird mit Grund
 * gemeldet. Die Zuordnung wird danach in einem Schreibvorgang ins Register übernommen.
 */
export async function kalenderAbgleichen(handle: FileSystemDirectoryHandle, records: FamilyRecordUnion[], relations: FamilyRelation[], einst: KalenderEinst): Promise<AbgleichErgebnis> {
  // Fehlt im Verzeichnis etwas, ruht der Abgleich, bis zurückgeholt ist: sonst stünden Einträge im Kalender, deren Zuordnung hier niemand speichert
  if (await registerRettung(handle)) return { angelegt: 0, geaendert: 0, entfernt: 0, gleich: 0, fehler: [], ruht: true };
  const anbieter = ANBIETER[einst.anbieter];
  const ziel = { anbieter: einst.anbieter, kalenderId: einst.kalenderId };
  // Immer vom Stand im Register aus, nie von dem, was die Seite gerade zeigt: folgt ein Lauf gleich auf den nächsten, kennt die Seite die Einträge des ersten noch nicht, und jeder Termin stünde doppelt im Kalender (gefunden 01.01.2027 unter Last).
  const geprueft = await nummernPruefen(handle, einst), frisch = await readLocalVaultData(handle); records = frisch.records; relations = frisch.relations;
  const plan = abgleichPlan(records, ziel, { vorgabe: einst.erinnerungen, relations });
  const ergebnis: AbgleichErgebnis = { angelegt: 0, geaendert: 0, entfernt: 0, gleich: 0, fehler: [], ...(geprueft ? { geprueft } : {}) };
  const aenderungen: Parameters<typeof updateLocalScheduleKalender>[1] = [];
  const am = new Date().toISOString();
  const vergeben = new Set(records.flatMap((r) => { const f = kalenderFelder(r); return [f.kalenderQuelle, ...(f.kalender || [])].filter((z) => z?.anbieter === einst.anbieter).map((z) => z!.eintragId); }));
  // 2.28.137: bevor ein geholter Termin zurückgeschrieben wird, nachsehen, ob er dort inzwischen auch geändert wurde – dann bleibt er liegen,
  // bis die Frage beim Holen beantwortet ist (vorher überschrieb die Akte die Änderung im Kalender ungefragt).
  const warten = new Set<string>();
  if (plan.some((s) => s.art === "aendern") && einst.einlesen?.an) {
    const v = await (await import("./kalender-einlesen")).einlesenVorbereiten(records, einst);
    for (const s of v.schritte) if (s.art === "konflikt" || (s.art === "aendern" && s.eigen && !s.still)) warten.add(s.recordId); // auch ein eigener Eintrag, der dort geändert wurde (2.28.166): erst holen, dann schreiben
    if (v.fehler.length && plan.some((s) => s.art === "aendern" && s.eintrag.quelle)) { ergebnis.fehler.push(v.fehler[0]); for (const s of plan) if (s.art === "aendern" && s.eintrag.quelle) warten.add(s.recordId); }
  }
  const nurHier: string[] = [], geschrieben = (id: string, e: KalenderEintrag) => ({ zeit: zeitStand(e), wahl: wahlStand(records.find((r) => r.id === id)!, relations, records), erinnert: e.erinnerungen, ...(e.kennungen ? { kennung: e.kennungen[0] } : {}) });
  for (const s of plan) {
    const schritt = s.art === "gleich" && s.nurHier && einst.anbieter === "geraet" ? s.nurHier : s;
    try {
      if (schritt.art === "gleich" && schritt.merken && !warten.has(schritt.recordId)) aenderungen.push({ id: schritt.recordId, ziel: { anbieter: einst.anbieter, kalenderId: schritt.kalenderId }, zuordnung: { ...schritt.merken.zuordnung, ...geschrieben(schritt.recordId, schritt.merken.eintrag) } });
      if (schritt.art === "gleich" || warten.has(schritt.recordId)) { ergebnis.gleich++; continue; }
      const hier = { anbieter: einst.anbieter, kalenderId: schritt.kalenderId }; // je Eintrag eigener Kalender möglich
      if (schritt.art === "entfernen") {
        await anbieter.entfernen(schritt.kalenderId, schritt.zuordnung.eintragId, einst.anbieter === "geraet" ? fristKennungen(records.find((r) => r.id === schritt.recordId)!) : undefined);
        aenderungen.push({ id: schritt.recordId, ziel: hier, zuordnung: null }); ergebnis.entfernt++; continue;
      }
      // Beide Geräte hängen oft am selben Konto: hat das andere genau diese Frist schon eingetragen (Kennung), gehört der Eintrag auch hierher und kommt nicht doppelt. Nie einer, der schon einer Frist gehört.
      const schonDa = schritt.art === "anlegen" ? await eigenerEintrag(anbieter, schritt.kalenderId, schritt.eintrag, vergeben) : null; let anders = schonDa?.anders;
      if (schonDa?.eintragId) { vergeben.add(schonDa.eintragId); aenderungen.push({ id: schritt.recordId, ziel: hier, zuordnung: { ...hier, eintragId: schonDa.eintragId, stand: schonDa.gleich ? schritt.eintrag.stand : "", ...(schonDa.satz ? { satz: schonDa.satz } : {}), ...(schonDa.gleich ? geschrieben(schritt.recordId, schritt.eintrag) : {}), am } }); ergebnis.gleich++; continue; }
      if (schritt.art === "anlegen" && einst.anbieter === "geraet" && wartetNoch(records.find((r) => r.id === schritt.recordId)!)) { ergebnis.gleich++; continue; }
      // Steht der eigene Eintrag nicht mehr da (ein anderes Gerät hat ihn ersetzt), zuerst den dieser Frist suchen, sonst entstünde ein zweiter
      let nummer = schritt.art === "aendern" ? schritt.zuordnung.eintragId : undefined;
      if (nummer && !schritt.eintrag.quelle && einst.anbieter === "geraet" && anbieter.nachsehen && !(globalThis as { __toteNummerAlt?: boolean }).__toteNummerAlt && !(await anbieter.nachsehen([nummer])).has(nummer)) { const r = await eigenerEintrag(anbieter, schritt.kalenderId, schritt.eintrag, vergeben, schritt.art === "aendern" ? schritt.zuordnung.zeit : undefined); nummer = r.eintragId; anders = r.anders; if (nummer) vergeben.add(nummer); }
      // Ein geholter Termin gehört dem Nutzer: geändert wird er nur, wenn dort noch steht, was die App zuletzt sah (lib/kalender-nummern.ts geholtSteht). Sonst bleibt der Kalender, wie er ist, und es steht einmal da.
      const q = schritt.eintrag.quelle ? kalenderFelder(records.find((r) => r.id === schritt.recordId)!).kalenderQuelle : null;
      if (q && einst.anbieter === "geraet" && anbieter.nachsehen && !(globalThis as { __nurNummerAlt?: boolean }).__nurNummerAlt /* nur Gegenprobe */) {
        const dort = await dortJetzt(anbieter, q);
        if (!geholtSteht(q, dort)) { nurHier.push(`„${schritt.eintrag.titel}“`); ergebnis.gleich++; if (q.gesagt !== schritt.eintrag.stand) { ergebnis.fehler.push(`„${schritt.eintrag.titel}“: ${dort ? "Im Kalender steht der Termin inzwischen anders" : "Im Kalender gibt es den Termin nicht mehr"}. Deine Änderung gilt nur hier, im Kalender wurde nichts geändert.${dort && einst.einlesen?.an ? " „Jetzt holen“ zeigt beide zum Entscheiden." : ""}`); aenderungen.push({ id: schritt.recordId, gesagt: schritt.eintrag.stand }); } continue; }
      }
      // Eigener Eintrag, der noch dort steht: nur schreiben, was sich geändert hat. Notizen und Erinnerungen des Nutzers bleiben (lib/kalender.ts wasFehlt).
      const alt = schritt.art === "aendern" && !schritt.eintrag.quelle && nummer ? { ...schritt.zuordnung, eintragId: nummer } : null, vermerk = schritt.eintrag.quelle ? null : geschrieben(schritt.recordId, schritt.eintrag);
      const teil = alt && vermerk && !(globalThis as { __kalenderAllesAlt?: boolean }).__kalenderAllesAlt /* nur Gegenprobe */ ? await wasFehlt(alt, schritt.eintrag, vermerk.zeit, vermerk.wahl, async () => await anbieter.erinnerungenSind?.(schritt.kalenderId, alt.eintragId, alt.erinnert!) ?? false) : null;
      if (alt && vermerk && (teil === "zeit" || teil === "")) vermerk.erinnert = alt.erinnert!;
      if (alt && teil === "") { aenderungen.push({ id: schritt.recordId, ziel: hier, zuordnung: { ...alt, stand: schritt.eintrag.stand, ...vermerk } }); ergebnis.gleich++; continue; }
      const eintragId = await anbieter.schreiben(schritt.kalenderId, teil ? { ...schritt.eintrag, teil } : schritt.eintrag, nummer);
      aenderungen.push({ id: schritt.recordId, ziel: hier, zuordnung: { ...hier, eintragId, stand: schritt.eintrag.stand, ...(schritt.eintrag.quelle ? {} : { satz: schritt.eintrag.satz, ...vermerk }), am }, ...(schritt.eintrag.quelle ? { standLokal: lokalStand(lokaleFelder(records.find((r) => r.id === schritt.recordId)!)), geschrieben: zeitStand(schritt.eintrag) } : {}) });
      if (schritt.art === "anlegen") ergebnis.angelegt++; else ergebnis.geaendert++;
      if (anders) ergebnis.daneben = (ergebnis.daneben || 0) + 1;
    } catch (grund) {
      ergebnis.fehler.push(`${schritt.recordId}: ${grund instanceof Error ? grund.message : String(grund)}`);
      if (grund instanceof KalenderFehler && (grund.code === "KALENDER_NEU_ANMELDEN" || grund.code === "netz" || grund.code === "FA_KALENDER_KEIN_RECHT")) break;
    }
  }
  if (aenderungen.length) await updateLocalScheduleKalender(handle, aenderungen);
  // Gemeldet wird es einmal; auf der Karte steht es, solange es so ist.
  kalenderStandMerken(einst, (e) => ({ ...e, ...(ergebnis.daneben ? { daneben: (e.daneben || 0) + ergebnis.daneben } : {}), letzterAbgleich: am, letzterFehler: ergebnis.fehler[0] || (nurHier.length ? `${nurHier.slice(0, 3).join(", ")}${nurHier.length > 3 ? " …" : ""}: Im Kalender steht es anders oder gar nicht mehr. Deine Änderung gilt nur hier.` : null) }));
  return ergebnis;
}

/** Kalenderdatei mit allen angehakten offenen Fristen; früher übergebene, inzwischen erledigte gehen als abgesagt mit. */
export async function kalenderDateiAusgeben(handle: FileSystemDirectoryHandle | null, records: FamilyRecordUnion[], relations: FamilyRelation[], einst: KalenderEinst) {
  const eintraege: KalenderEintrag[] = [];
  const abgesagt: Array<{ uid: string; sequenz: number }> = [];
  const aenderungen: Parameters<typeof updateLocalScheduleKalender>[1] = [];
  const ziel = { anbieter: "ics" as const, kalenderId: "datei" };
  const am = new Date().toISOString();
  for (const record of records) {
    const vorher = (kalenderFelder(record).kalender || []).find((z) => z.anbieter === "ics");
    const e = soll(record) ? kalenderEintrag(record, { vorgabe: einst.erinnerungen, relations, records }) : null;
    if (e) { eintraege.push(e); aenderungen.push({ id: record.id, ziel, zuordnung: { ...ziel, eintragId: e.uid, stand: e.stand, am } }); }
    else if (vorher) { abgesagt.push({ uid: kalenderUid(record), sequenz: Math.floor(Date.now() / 1000) % 2147483647 }); aenderungen.push({ id: record.id, ziel, zuordnung: null }); }
  }
  const text = icsDatei(eintraege, { abgesagt });
  const datum = am.slice(0, 10);
  const ergebnis = await dateiAusgeben(new File([text], `Familienakte-Fristen-${datum}.ics`, { type: "text/calendar" }));
  if (ergebnis !== "abgebrochen" && handle && aenderungen.length) await updateLocalScheduleKalender(handle, aenderungen);
  kalenderEinstSchreiben({ ...einst, letzterAbgleich: am, letzterFehler: null });
  return { ergebnis, anzahl: eintraege.length, abgesagt: abgesagt.length };
}
