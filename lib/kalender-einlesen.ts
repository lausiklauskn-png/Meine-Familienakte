/** Stufe D (Plan 08.11.2026, Klaus: „das möchte ich umgesetzt haben“): Termine aus dem verbundenen Kalender in die Akte holen.
 *
 *  Regeln wie beim Geräte-Abgleich (lib/abgleich.ts):
 *  - Ein fremder Termin wird einmal angelegt (Frist mit Quelle) und danach an seiner Kennung beim Anbieter wiedererkannt.
 *  - Nur im Kalender geändert → still übernehmen. Nur in der Akte geändert → geht beim nächsten Hinausschreiben in den Kalender.
 *    Beide geändert → Frage. Im Kalender gelöscht → in der Akte archiviert, nie endgültig gelöscht.
 *  - Eigene Einträge der Familienakte (fa-…@familienakte, Beschreibung „Aus der Familienakte“, bekannte Zuordnung) werden
 *    beim Einlesen übersprungen – sie kommen ja aus der Akte.
 *  Reine Rechnung ohne Netz und ohne Dateizugriff. */
import type { FamilyRecordUnion } from "./family-data-model.ts";
import { kalenderFelder, kurzHash, type KalenderAnbieter, type KalenderQuelle } from "./kalender.ts";
import { schonDa, terminSchluessel } from "./kalender-doppelte.ts";
import { erledigtTreffer, type ErledigtMerker } from "./kalender-erledigt.ts";

export type FremdTermin = {
  eintragId: string; kalenderId: string; titel: string;
  /** Beginn/Ende als ISO-Zeitpunkt (UTC) oder bei ganztägigen Terminen „JJJJ-MM-TT“. */
  beginn: string; ende?: string | null; ganztags: boolean;
  beschreibung?: string | null; uid?: string | null; geaendert?: string | null; geloescht?: boolean;
  /** Eigener Vermerk der Familienakte beim Anbieter (Google extendedProperties). */
  familienakte?: string | null;
  /** Farbe beim Anbieter, schon als Schlüssel aus FARBEN (Klaus 03.12.: „die Farben … sollen zurückkommen“). */
  farbe?: string | null;
};
export type EinleseSchritt =
  | { art: "anlegen"; termin: FremdTermin; felder: TerminFelder; /** 2.28.122: geplant mit „Jetzt holen“ (gelöschte zählen nicht als erledigt) */ geloeschteNeu?: boolean }
  | { art: "aendern"; recordId: string; termin: FremdTermin; felder: TerminFelder }
  | { art: "archivieren"; recordId: string; termin: FremdTermin }
  | { art: "konflikt"; recordId: string; termin: FremdTermin; felder: TerminFelder; hier: TerminFelder; hierZeit: string | null; dortZeit: string | null; vorschlag: "hier" | "dort" }
  | { art: "gleich"; recordId: string }
  /** Brief 2026-12-08 Punkt 18: schon geholter Termin ohne „bis“/Ende-Uhrzeit, der Kalender hat eins – nur diese Felder nachtragen. */
  | { art: "ergaenzen"; recordId: string; termin: FremdTermin; felder: TerminFelder }
  | { art: "eigener"; eintragId: string }
  /** Klaus 03.12.2026: gleicher Termin (Titel, Tag, Uhrzeit) liegt schon in der Akte oder kam im selben Lauf schon – nicht noch einmal anlegen.
   *  recordId = der vorhandene Termin (bekommt die Herkunft, wenn er noch keine hat); null = im selben Lauf schon dabei. */
  | { art: "doppelt"; recordId: string | null; termin: FremdTermin; felder: TerminFelder }
  /** 2.28.122 (Erledigt-Merker): derselbe Termin ist in der Akte schon erledigt, archiviert oder gelöscht – nie wieder anlegen.
   *  recordId = dieser Datensatz, null = nur noch der Merker im Register (Papierkorb geleert). Es wird nichts geschrieben. */
  | { art: "erledigt"; recordId: string | null; termin: FremdTermin; felder: TerminFelder };
/** bisTag/endeZeit (Brief 2026-12-08 Punkt 18): Ende aus dem Kalender – mehrtägig bis zum letzten Tag, mit Uhrzeit des Endes. */
export type TerminFelder = { title: string; dueAt: string; dueTime: string | null; bisTag?: string | null; endeZeit?: string | null };

const pad = (n: number) => String(n).padStart(2, "0");
/** Fremder Termin → Felder der Frist in Ortszeit dieses Geräts. */
const tagVon = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Ganztags: das Ende beim Anbieter (Google, Microsoft, Gerät, ICS) ist der Tag DANACH – letzter Tag = Ende minus ein Tag. */
const tagDavor = (tag: string) => { const [j, m, t] = tag.split("-").map(Number); return tagVon(new Date(j, m - 1, t - 1)); };
export function felderAus(t: FremdTermin): TerminFelder {
  const title = (t.titel || "Termin").trim().slice(0, 200) || "Termin";
  if (t.ganztags || /^\d{4}-\d{2}-\d{2}$/.test(t.beginn)) {
    const dueAt = t.beginn.slice(0, 10);
    const ende = typeof t.ende === "string" && /^\d{4}-\d{2}-\d{2}/.test(t.ende) ? tagDavor(t.ende.slice(0, 10)) : null;
    return { title, dueAt, dueTime: null, bisTag: ende && ende > dueAt ? ende : null, endeZeit: null };
  }
  const d = new Date(t.beginn);
  if (Number.isNaN(d.getTime())) return { title, dueAt: t.beginn.slice(0, 10), dueTime: null };
  const dueAt = tagVon(d), dueTime = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const e = t.ende ? new Date(t.ende) : null;
  if (!e || Number.isNaN(e.getTime()) || e <= d) return { title, dueAt, dueTime, bisTag: null, endeZeit: null };
  const bis = tagVon(e);
  return { title, dueAt, dueTime, bisTag: bis > dueAt ? bis : null, endeZeit: `${pad(e.getHours())}:${pad(e.getMinutes())}` };
}
/** Fehlt dem Termin in der Akte das Ende, das der Kalender kennt? (nur dann wird nachgetragen; Eigenes wird nie überschrieben) */
export function endeFehlt(record: FamilyRecordUnion, dort: TerminFelder) {
  const d = record.data as { bisTag?: string; endeZeit?: string };
  return Boolean((dort.bisTag && !d.bisTag) || (dort.endeZeit && !d.endeZeit && !d.bisTag));
}
export const fremdStand = (t: FremdTermin) => kurzHash(JSON.stringify({ t: (t.titel || "").trim(), b: t.beginn, e: t.ende || null, g: Boolean(t.ganztags) }));
export const lokalStand = (f: TerminFelder) => kurzHash(JSON.stringify({ t: (f.title || "").trim(), d: f.dueAt, u: f.dueTime || null }));
export function lokaleFelder(record: FamilyRecordUnion): TerminFelder {
  const d = record.data as { title?: string; dueAt?: string; dueTime?: string | null };
  return { title: d.title || "", dueAt: d.dueAt || "", dueTime: d.dueTime || null };
}

/** Eigene Einträge der Akte beim Anbieter erkennen (nicht noch einmal einlesen). */
const geloescht = (r: FamilyRecordUnion) => Boolean((r.data as { geloeschtAm?: string }).geloeschtAm);
export function istEigener(t: FremdTermin, records: FamilyRecordUnion[], anbieter: KalenderAnbieter, ohneGeloeschte = false) {
  if (t.familienakte || (t.uid && /^fa-.*@familienakte$/.test(t.uid))) return true;
  if (t.beschreibung && /Aus der Familienakte/.test(t.beschreibung)) return true;
  return records.some((r) => !(ohneGeloeschte && geloescht(r)) && (kalenderFelder(r).kalender || []).some((z) => z.anbieter === anbieter && z.eintragId === t.eintragId && !kalenderFelder(r).kalenderQuelle));
}

/** Plant das Einlesen einer Liste fremder Termine eines Anbieters. */
/** `geloeschteNeu` (Klaus 04.12.2026, Bug: alles gelöscht, Kalender neu verbunden, „Jetzt holen“ – nichts kam): beim Tipp auf „Jetzt holen“ zählt ein
 *  in der Akte gelöschter Termin (Papierkorb) nicht mehr als „schon da“; steht der Eintrag im Kalender noch, kommt er neu herein. Der automatische
 *  Lauf lässt das aus – sonst käme ein gerade gelöschter Termin zurück, bevor der Abgleich ihn im Kalender entfernt hat. Ein lebender Termin mit
 *  derselben Herkunft geht immer vor einem gelöschten. */
export function einlesePlan(records: FamilyRecordUnion[], termine: FremdTermin[], anbieter: KalenderAnbieter, optionen: { geloeschteNeu?: boolean; erledigt?: ErledigtMerker[] } = {}): EinleseSchritt[] {
  const plan: EinleseSchritt[] = [];
  const geplant = new Set<string>();
  const quelle = new Map<string, FamilyRecordUnion>();
  for (const r of records) {
    const q = kalenderFelder(r).kalenderQuelle; if (!q || q.anbieter !== anbieter) continue;
    if (optionen.geloeschteNeu && geloescht(r)) continue;
    const da = quelle.get(q.eintragId); if (!da || (geloescht(da) && !geloescht(r))) quelle.set(q.eintragId, r);
  }
  for (const t of termine) {
    const da = quelle.get(t.eintragId);
    if (!da) {
      if (t.geloescht || istEigener(t, records, anbieter, optionen.geloeschteNeu)) { if (!t.geloescht) plan.push({ art: "eigener", eintragId: t.eintragId }); continue; }
      const felder = felderAus(t), s = terminSchluessel(felder.title, felder.dueAt, felder.dueTime);
      // 2.28.122: schon erledigt/archiviert/gelöscht (auch über einen anderen Anbieter, mit neuer Kennung oder geändertem Titel) → nie neu
      const fertig = erledigtTreffer(records, optionen.erledigt, anbieter, t, felder, optionen);
      if (fertig) { plan.push({ art: "erledigt", recordId: fertig.recordId, termin: t, felder }); continue; }
      const vorhanden = schonDa(records, felder.title, felder.dueAt, felder.dueTime);
      if (vorhanden) { plan.push({ art: "doppelt", recordId: vorhanden, termin: t, felder }); continue; }
      if (s && geplant.has(s)) { plan.push({ art: "doppelt", recordId: null, termin: t, felder }); continue; }
      if (s) geplant.add(s);
      plan.push({ art: "anlegen", termin: t, felder, ...(optionen.geloeschteNeu ? { geloeschteNeu: true } : {}) }); continue;
    }
    const q = kalenderFelder(da).kalenderQuelle!;
    if (t.geloescht) { if (da.status !== "archiviert") plan.push({ art: "archivieren", recordId: da.id, termin: t }); else plan.push({ art: "gleich", recordId: da.id }); continue; }
    const hier = lokaleFelder(da), dort = felderAus(t);
    const hierGeaendert = lokalStand(hier) !== q.standLokal, dortGeaendert = fremdStand(t) !== q.stand;
    if (!dortGeaendert) { plan.push(endeFehlt(da, dort) ? { art: "ergaenzen", recordId: da.id, termin: t, felder: dort } : { art: "gleich", recordId: da.id }); continue; }
    if (!hierGeaendert) { plan.push({ art: "aendern", recordId: da.id, termin: t, felder: dort }); continue; }
    const hz = da.updatedAt || null, dz = t.geaendert || null;
    plan.push({ art: "konflikt", recordId: da.id, termin: t, felder: dort, hier, hierZeit: hz, dortZeit: dz, vorschlag: hz && dz && dz > hz ? "dort" : "hier" });
  }
  return plan;
}

export function quelleAus(t: FremdTermin, anbieter: KalenderAnbieter, felder: TerminFelder, kalenderName?: string): KalenderQuelle {
  return { anbieter, kalenderId: t.kalenderId, eintragId: t.eintragId, stand: fremdStand(t), standLokal: lokalStand(felder), am: new Date().toISOString(), kalenderName: kalenderName || null };
}
export function einleseZaehlung(plan: EinleseSchritt[]) {
  const z = { anlegen: 0, aendern: 0, archivieren: 0, konflikte: 0, gleich: 0, eigene: 0, doppelt: 0, ergaenzen: 0, erledigt: 0 };
  for (const s of plan) { if (s.art === "erledigt") z.erledigt++; else if (s.art === "doppelt") z.doppelt++; else if (s.art === "ergaenzen") z.ergaenzen++; else if (s.art === "anlegen") z.anlegen++; else if (s.art === "aendern") z.aendern++; else if (s.art === "archivieren") z.archivieren++; else if (s.art === "konflikt") z.konflikte++; else if (s.art === "gleich") z.gleich++; else z.eigene++; }
  return z;
}

/** 2.28.124 (Klaus: grüne Meldung „Kalender geholt: 0 neu …, 0 geändert, 0 archiviert“): das stille Holen meldet sich nur, wenn sich in der
 *  Akte etwas geändert hat. Gegenprobe-Schalter `__kalenderNullAlt`: alter Stand (meldet immer). */
export function einleseGeaendert(z: { angelegt: number; geaendert: number; archiviert: number; konflikteDort?: number; konflikteHier?: number; doppelt?: number; ergaenzt?: number; erledigt?: number }): boolean {
  if ((globalThis as { __kalenderNullAlt?: boolean }).__kalenderNullAlt) return true;
  return z.angelegt + z.geaendert + z.archiviert + (z.konflikteDort || 0) + (z.konflikteHier || 0) + (z.doppelt || 0) + (z.ergaenzt || 0) + (z.erledigt || 0) > 0;
}
