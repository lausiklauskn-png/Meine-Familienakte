// 2.28.123 „Person = du“: hält die Personen der Akte nur im Speicher dieser Seite (wie app/stammdaten.ts) und gibt dem Organizer
// im Rahmen den Besitzer dieses Handys – Name und Teile; die Anschrift nur als Abgleich ja/nein (lib/ich-abgleich.ts). Nichts an eine KI.
import { haushaltFuerRahmen, ichFuerRahmen, ichImText, personenStand, personImText, type HaushaltFuerRahmen, type HaushaltQuelle, type IchFuerRahmen, type IchImText, type IchPerson, type PersonAbgleich, type PersonTreffer } from "../lib/ich-abgleich.ts";
import { steckbriefLesen } from "../lib/person-steckbrief";
import { auchAls } from "../lib/person-namen";
import { handyBesitzer } from "./handy-besitzer";
import { akteProfil } from "./akte-profil";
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
    return { id: r.id, name: d.displayName || "", rolle: d.rolle, geburt: d.birthDate, auchAls: auchAls(d) };
  }).filter((p) => p.name);
  // 2.28.131 (HS5/Klaus 20.12.): Personen geändert (Name, Anschrift, Nummern …) → der Organizer im Rahmen ordnet neu ein (Brücke: „do-rahmen-personen“)
  const st = personenStand(abgleich), vorher = stand; stand = st;
  if (vorher && vorher !== st && typeof window !== "undefined") window.dispatchEvent(new Event(PERSONEN_GEAENDERT));
}
/** 2.28.131: Abgleich-Liste aus den Personen (auch für einen gerade gespeicherten, noch nicht neu geladenen Steckbrief). */
export function personAbgleichAus(records: ReadonlyArray<FamilyRecordUnion>): PersonAbgleich[] {
  return records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => {
    const d = (r as { data?: PersonDaten & Record<string, unknown> }).data || {};
    const sb = steckbriefLesen(d);
    return { id: r.id, name: d.displayName || "", ...(auchAls(d).length ? { auchAls: auchAls(d) } : {}), strasse: d.street, plz: d.postalCode, ort: d.city, geburt: d.birthDate, nummern: [...sb.ausweise.map((a) => a.nummer), ...sb.eintraege.map((e) => e.wert)].filter(Boolean) };
  }).filter((p) => p.name);
}
/** Ereignis am Fenster der Akte, wenn sich die Personen geändert haben (die Organizer-Brücke reicht es als „do-rahmen-personen“ weiter). */
export const PERSONEN_GEAENDERT = "familienakte:personen-geaendert";
let stand = "";
/** 2.28.131: Prüfwert der Personen für den Organizer (`DO_RAHMEN.personenStand`) – keine Angabe, nur der Prüfwert. */
export const personenStandRahmen = (): string => stand || personenStand(abgleich);
const ich = (): IchPerson | null => { const id = handyBesitzer(); return (id && personen.get(id)) || null; };
export const ichRahmen = (): IchFuerRahmen | null => ichFuerRahmen(ich());
export const ichImTextRahmen = (text: string): IchImText => ichImText(ich(), String(text || ""));
/** 2.28.128 (HS5/Klaus 19.12.): um welche Person der Akte geht es? Nur Kennung, Name, Trefferarten, sicher – nie Anschrift oder Nummer. */
export const personImTextRahmen = (text: string): PersonTreffer | null => personImText(abgleich, String(text || ""));
/** 2.28.128 (HS5 19.12.): alle Personen der Akte als Haushalt – nur Kennung, Vorname, Nachname, Anrede/Rolle */
/** null nur, solange die Akte noch nicht geladen ist (2.28.137) – ohne Personen kommt ein leerer Haushalt */
export const haushaltRahmen = (): HaushaltFuerRahmen | null => (akteProfil() ? haushaltFuerRahmen(haushaltQuelle) : null);
