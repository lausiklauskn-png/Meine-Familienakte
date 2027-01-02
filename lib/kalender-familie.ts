// Kalender je Person (Klaus 20.11.2026, Vorschau docs/vorschau/kalender-person-familie.html, sein Ja: „so bauen, privat-Schalter passt“):
// jedes Handy gehört einer Person („Kalender von …“), „Fristen und Aufgaben“ zeigt die ganze Familie. Ein Termin kann für mehrere
// Personen gelten, ist fest oder vorläufig und kann privat sein (die anderen sehen dann nur „belegt“). Wer mitgemeint ist, antwortet
// „passt“ oder „passt nicht“. Reine Rechnung ohne DOM, geprüft in scripts/run-kalender-familie-tests.mjs.
import type { FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";
import type { Familientermin } from "./familientermine.ts";
import { uidVon } from "./kennungen.ts";

export type Antwort = "passt" | "passt-nicht";
/** Liegt zusätzlich in den Daten des Termins (deadline/task); alles freiwillig, alte Einträge haben nichts davon. */
export type FamilienFelder = {
  /** Personen, für die der Termin gilt (Kennungen aus dem Register). */
  fuer?: string[];
  /** Wer ihn angelegt hat (Person des Handys). */
  von?: string;
  vorlaeufig?: boolean;
  privat?: boolean;
  antworten?: Record<string, Antwort>;
  /** Haken „Familie“ (2.28.166): geht an die Familiengruppe hinaus, auch zu Geräten anderer Akten und Apps (docs/FAMILIENTERMINE.md). `marke` schreibt nur der Abgleich. */
  familie?: FamilienHaken;
};
export type FamilienHaken = { frei: boolean; /** Fach der Gruppe, für die der Haken gesetzt wurde; nur dorthin geht er hinaus */ fach?: string; marke?: { von: string; n: number; f: string; weg?: 1 } };
/** Gilt der Haken „Familie“? Nie für Privates, Archiviertes, Gelöschtes oder aus einem Kalender Geholtes. */
export const familieFrei = (record: FamilyRecordUnion) => { const d = record.data as { familie?: FamilienHaken; privat?: boolean; kalenderQuelle?: unknown }; return d.familie?.frei === true && d.privat !== true && record.status !== "archiviert" && !/^Kalender: /.test(record.source || ""); };
export type TerminStand = "fest" | "vorläufig" | "abgelehnt";

const liste = (v: unknown) => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);

export function familienFelder(record: FamilyRecordUnion): FamilienFelder {
  const d = (record.data || {}) as Record<string, unknown>;
  const antworten: Record<string, Antwort> = {};
  if (d.antworten && typeof d.antworten === "object") for (const [k, v] of Object.entries(d.antworten as Record<string, unknown>)) if (v === "passt" || v === "passt-nicht") antworten[k] = v;
  return { fuer: liste(d.fuer), von: typeof d.von === "string" && d.von ? d.von : undefined, vorlaeufig: d.vorlaeufig === true, privat: d.privat === true, antworten, ...(d.familie && typeof d.familie === "object" ? { familie: d.familie as FamilienHaken } : {}) };
}

/** Säubert die Eingabe für das Speichern: doppelte Personen weg, leere Felder fallen weg. */
export function familienEingabe(f: FamilienFelder): FamilienFelder {
  const out: FamilienFelder = {};
  const fuer = [...new Set(liste(f.fuer))];
  if (fuer.length) out.fuer = fuer;
  if (f.von) out.von = String(f.von);
  if (f.vorlaeufig) out.vorlaeufig = true;
  if (f.privat) out.privat = true;
  if (f.antworten && Object.keys(f.antworten).length) out.antworten = { ...f.antworten };
  if (f.familie) out.familie = { ...f.familie, frei: f.familie.frei && !f.privat };
  return out;
}

/** Alle Personen eines Termins: „für“, wer ihn angelegt hat, und Personen über die Verknüpfung „betrifft“. */
export function personenVon(record: FamilyRecordUnion, relations: FamilyRelation[]): string[] {
  const f = familienFelder(record);
  const ueber = relations.filter((x) => x.fromId === record.id && x.toType === "person").map((x) => x.toId)
    .concat(relations.filter((x) => x.toId === record.id && x.fromType === "person").map((x) => x.fromId));
  return [...new Set([...(f.von ? [f.von] : []), ...(f.fuer || []), ...ueber])];
}

/** Gehört in „Mein Kalender“ der Person `ich`: ihre Termine und solche ohne Person (wie bisher); ohne Besitzer des Handys alles. */
export function gehoertMir(record: FamilyRecordUnion, relations: FamilyRelation[], ich: string | null): boolean {
  if (!ich) return true;
  const p = personenVon(record, relations);
  return !p.length || p.includes(ich);
}

/** Fest, vorläufig oder abgelehnt: ein „passt nicht“ lehnt ab; vorläufig wird fest, sobald alle Mitgemeinten „passt“ sagen. */
export function terminStand(record: FamilyRecordUnion): TerminStand {
  const f = familienFelder(record);
  const a = f.antworten || {};
  if (Object.values(a).includes("passt-nicht")) return "abgelehnt";
  if (!f.vorlaeufig) return "fest";
  const andere = (f.fuer || []).filter((p) => p !== f.von);
  return andere.length && andere.every((p) => a[p] === "passt") ? "fest" : "vorläufig";
}

/** Darf `ich` antworten? Nur wer mitgemeint ist und den Termin nicht selbst angelegt hat. */
export function darfAntworten(record: FamilyRecordUnion, ich: string | null): boolean {
  if (!ich) return false;
  const f = familienFelder(record);
  return (f.fuer || []).includes(ich) && f.von !== ich;
}

export function antwortSetzen(f: FamilienFelder, person: string, antwort: Antwort | null): FamilienFelder {
  const antworten = { ...(f.antworten || {}) };
  if (antwort) antworten[person] = antwort; else delete antworten[person];
  return { ...f, antworten };
}

/** Privat und nicht von mir: die anderen sehen nur „belegt“. */
export function nurBelegt(record: FamilyRecordUnion, relations: FamilyRelation[], ich: string | null): boolean {
  const f = familienFelder(record);
  if (!f.privat) return false;
  if (!ich) return false;
  return f.von ? f.von !== ich : !personenVon(record, relations).includes(ich);
}

const minuten = (zeit: string) => { const m = /^(\d{2}):(\d{2})$/.exec(zeit); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

/** Wann ein Termin ist, so weit es für die Überschneidung zählt */
export type Wann = { tag: string; zeit: string; bisTag?: string | null; endeZeit?: string | null };
const TAG_MIN = 1440, tagNr = (tag: string) => Date.parse(`${tag}T00:00:00Z`) / 60000;
/** Beginn und Ende in Minuten. Ohne Endzeit gilt eine Stunde (daher „unter 60 Minuten auseinander“), mehrtägig ohne Endzeit bis zum Ende des letzten Tages; „22:00 bis 02:00“ endet am nächsten Tag. null = ohne Uhrzeit, also ganztägig: das meldet die Regel nie, auch nicht gegen Ganztägiges (Geburtstag, Urlaub). */
function spanne(w: Wann, dauer: number): { a: number; e: number } | null {
  const z = minuten(w.zeit), tag = tagNr(w.tag); if (z === null || Number.isNaN(tag)) return null;
  const a = tag + z, bis = w.bisTag && w.bisTag > w.tag && !Number.isNaN(tagNr(w.bisTag)) ? w.bisTag : "", ende = minuten(w.endeZeit || "");
  if (bis) return { a, e: tagNr(bis) + (ende === null ? TAG_MIN : ende) };
  return { a, e: ende === null || ende === z ? a + dauer : tag + ende + (ende < z ? TAG_MIN : 0) };
}
/** Überschneiden sich zwei Termine? Mit Endzeit gilt der Zeitraum; 14–15 Uhr und 15 Uhr berühren sich nur. Liegen die Anfänge am selben Tag unter einer Stunde auseinander, wird wie bis 2.28.169 immer gewarnt, auch wenn der erste kurz ist. */
function trifft(x: Wann, y: Wann, dauer: number): boolean {
  const p = spanne(x, dauer), q = spanne(y, dauer); if (!p || !q) return false;
  return (x.tag === y.tag && Math.abs(p.a - q.a) < dauer) || (!(globalThis as { __spanneAlt?: boolean }).__spanneAlt /* nur Gegenprobe */ && p.a < q.e && q.a < p.e);
}
/** Was in der Warnung steht: „14:00“, „14:00–17:00“; beginnt er an einem anderen Tag oder geht er über mehrere, mit Datum */
const kurzTag = (t: string) => `${t.slice(8, 10)}.${t.slice(5, 7)}.`;
function wannText(w: Wann, tag: string): string {
  const mehr = !!w.bisTag && w.bisTag > w.tag; if (mehr) return `${kurzTag(w.tag)} ${w.zeit} bis ${kurzTag(w.bisTag!)}${w.endeZeit ? ` ${w.endeZeit}` : ""}`;
  return `${w.tag === tag ? "" : `${kurzTag(w.tag)} `}${w.zeit}${w.endeZeit && w.endeZeit !== w.zeit ? `–${w.endeZeit}` : ""}`;
}

/** Überschneidungen beim Anlegen: dieselbe Person, beide mit Uhrzeit, Zeiträume wie in `trifft` (2.28.170; vorher nur der Beginn am selben Tag). */
export function ueberschneidungen(records: FamilyRecordUnion[], relations: FamilyRelation[], neu: Wann & { personen: string[]; ausser?: string }, dauer = 60) {
  const treffer: Array<{ record: FamilyRecordUnion; person: string; zeit: string; /** zum Anzeigen */ wann: string }> = []; if (minuten(neu.zeit) === null || !neu.personen.length) return treffer;
  for (const r of records) {
    if (r.id === neu.ausser || (r.recordType !== "deadline" && r.recordType !== "task") || ["erledigt", "zurückgestellt", "archiviert"].includes(r.status)) continue;
    const d = r.data as { dueAt?: string; dueTime?: string; bisTag?: string | null; endeZeit?: string | null }, w: Wann = { tag: String(d.dueAt || "").slice(0, 10), zeit: d.dueTime || "", bisTag: d.bisTag, endeZeit: d.endeZeit };
    if (!trifft(w, neu, dauer) || terminStand(r) === "abgelehnt") continue;
    const wer = personenVon(r, relations).find((p) => neu.personen.includes(p));
    if (wer) treffer.push({ record: r, person: wer, zeit: w.zeit, wann: wannText(w, neu.tag) });
  }
  return treffer;
}

const wort = (s: unknown) => String(s || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("de"), vorname = (s: string) => wort(s).split(" ")[0];
/** Ein Treffer aus der Familiengruppe. `wer` null = man selbst (in der anderen App eingetragen), `titel` null = nur „etwas vor“ (hier als privat eingetragen). */
export type GruppenTreffer = { uid: string; wer: string | null; titel: string | null; zeit: string; /** zum Anzeigen */ wann: string };
/** Dieselbe Regel für Termine der Familiengruppe (2.28.170, Klaus: wer etwas einträgt, soll sehen, dass ein anderer da schon etwas hat). Gerechnet wird nur mit dem, was der Kalender ohnehin zeigt; es geht nichts hinaus.
 *  Anders als in der Akte zählt jeder aus der Gruppe, nicht nur „Für wen noch“: Gruppe und Register kennen sich nicht. Auch nach meinem „Passt nicht“, denn die andere Person hat den Termin trotzdem.
 *  `lokal`: was `ueberschneidungen` schon fand. Derselbe Termin (gleiche Kennung, oder in beiden Apps eingetragen: gleiche Person, Titel und Uhrzeit) steht nur einmal da. */
export function gruppenUeberschneidungen(s: { termine: Familientermin[]; vonAnderen: Familientermin[]; vonMir: Familientermin[] } | null, records: FamilyRecordUnion[], relations: FamilyRelation[], neu: Wann, lokal: Array<{ record: FamilyRecordUnion; person: string; zeit: string }>, ich: string | null, name: (person: string) => string, dauer = 60): GruppenTreffer[] {
  if (!s || minuten(neu.zeit) === null || (globalThis as { __gruppeKollisionAlt?: boolean }).__gruppeKollisionAlt /* nur Gegenprobe */) return [];
  const hier = new Map(records.map((r) => [uidVon("records", r), r])), schon = new Set(lokal.map((x) => uidVon("records", x.record))), treffer: GruppenTreffer[] = [];
  for (const t of [...s.termine.filter((x) => !x.meiner), ...s.vonAnderen, ...s.vonMir]) {
    const w: Wann = { tag: t.termin.tag, zeit: t.termin.zeit || "", bisTag: t.termin.bisTag, endeZeit: t.termin.endeZeit }; if (schon.has(t.uid) || !trifft(w, neu, dauer)) continue;
    const r = hier.get(t.uid); if (r && (["erledigt", "zurückgestellt", "archiviert"].includes(r.status) || terminStand(r) === "abgelehnt")) continue;
    if (lokal.some((x) => x.zeit === w.zeit && String((x.record.data as { dueAt?: string }).dueAt || "").slice(0, 10) === w.tag && wort((x.record.data as { title?: string }).title) === wort(t.termin.titel) && (t.meiner && ich ? x.person === ich : vorname(name(x.person)) === vorname(t.von)))) continue;
    schon.add(t.uid); treffer.push({ uid: t.uid, wer: t.meiner ? null : t.von, titel: r && nurBelegt(r, relations, ich) ? null : t.termin.titel, zeit: w.zeit, wann: wannText(w, neu.tag) });
  }
  return treffer;
}

/** Farbe je Person: feste Reihe, nach der Reihenfolge im Register (gleiche Person = gleiche Farbe auf jedem Gerät mit derselben Akte). */
export const PERSONEN_FARBEN = ["#1f7a6d", "#b4561c", "#7a4fb0", "#2c6fb3", "#a23a5a", "#5f7a1f", "#8a6d1f", "#3a5f8a"];
export function personFarbe(personen: string[], id: string) { const i = personen.indexOf(id); return i < 0 ? "#6b7f8f" : PERSONEN_FARBEN[i % PERSONEN_FARBEN.length]; }
