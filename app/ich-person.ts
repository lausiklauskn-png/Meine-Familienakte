// 2.28.123 „Person = du“: hält die Personen der Akte nur im Speicher dieser Seite (wie app/stammdaten.ts) und gibt dem Organizer
// im Rahmen den Besitzer dieses Handys – Name und Teile; die Anschrift nur als Abgleich ja/nein (lib/ich-abgleich.ts). Nichts an eine KI.
import { haushaltFuerRahmen, ichFuerRahmen, ichImText, personImText, type HaushaltFuerRahmen, type HaushaltQuelle, type IchFuerRahmen, type IchImText, type IchPerson, type PersonAbgleich, type PersonTreffer } from "../lib/ich-abgleich.ts";
import { steckbriefLesen } from "../lib/person-steckbrief";
import { handyBesitzer } from "./handy-besitzer";
import type { FamilyRecordUnion } from "../lib/family-data-model";

type PersonDaten = { displayName?: string; rolle?: string; street?: string; postalCode?: string; city?: string; birthDate?: string };
let personen = new Map<string, IchPerson>();
/** 2.28.128: alle Personen mit den Angaben für den Abgleich (bleiben auf dieser Seite; der Organizer bekommt nur Kennung, Name, Trefferarten) */
let abgleich: PersonAbgleich[] = [];
let haushaltQuelle: HaushaltQuelle[] = [];

export function ichPersonenMerken(records: ReadonlyArray<FamilyRecordUnion>) {
  personen = new Map(records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => {
    const d = (r as { data?: PersonDaten }).data || {};
    return [r.id, { name: d.displayName || "", strasse: d.street, plz: d.postalCode, ort: d.city }];
  }));
  abgleich = personAbgleichAus(records);
  haushaltQuelle = records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => {
    const d = (r as { data?: PersonDaten }).data || {};
    return { id: r.id, name: d.displayName || "", rolle: d.rolle, geburt: d.birthDate };
  }).filter((p) => p.name);
}
/** 2.28.131: Abgleich-Liste aus den Personen (auch für einen gerade gespeicherten, noch nicht neu geladenen Steckbrief). */
export function personAbgleichAus(records: ReadonlyArray<FamilyRecordUnion>): PersonAbgleich[] {
  return records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => {
    const d = (r as { data?: PersonDaten & Record<string, unknown> }).data || {};
    const sb = steckbriefLesen(d);
    return { id: r.id, name: d.displayName || "", strasse: d.street, plz: d.postalCode, ort: d.city, geburt: d.birthDate, nummern: [...sb.ausweise.map((a) => a.nummer), ...sb.eintraege.map((e) => e.wert)].filter(Boolean) };
  }).filter((p) => p.name);
}
const ich = (): IchPerson | null => { const id = handyBesitzer(); return (id && personen.get(id)) || null; };
export const ichRahmen = (): IchFuerRahmen | null => ichFuerRahmen(ich());
export const ichImTextRahmen = (text: string): IchImText => ichImText(ich(), String(text || ""));
/** 2.28.128 (HS5/Klaus 19.12.): um welche Person der Akte geht es? Nur Kennung, Name, Trefferarten, sicher – nie Anschrift oder Nummer. */
export const personImTextRahmen = (text: string): PersonTreffer | null => personImText(abgleich, String(text || ""));
/** 2.28.128 (HS5 19.12.): alle Personen der Akte als Haushalt – nur Kennung, Vorname, Nachname, Anrede/Rolle */
export const haushaltRahmen = (): HaushaltFuerRahmen | null => haushaltFuerRahmen(haushaltQuelle);
