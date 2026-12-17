// 2.28.123 „Person = du“: hält die Personen der Akte nur im Speicher dieser Seite (wie app/stammdaten.ts) und gibt dem Organizer
// im Rahmen den Besitzer dieses Handys – Name und Teile; die Anschrift nur als Abgleich ja/nein (lib/ich-abgleich.ts). Nichts an eine KI.
import { ichFuerRahmen, ichImText, type IchFuerRahmen, type IchImText, type IchPerson } from "../lib/ich-abgleich.ts";
import { handyBesitzer } from "./handy-besitzer";
import type { FamilyRecordUnion } from "../lib/family-data-model";

type PersonDaten = { displayName?: string; street?: string; postalCode?: string; city?: string };
let personen = new Map<string, IchPerson>();

export function ichPersonenMerken(records: ReadonlyArray<FamilyRecordUnion>) {
  personen = new Map(records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => {
    const d = (r as { data?: PersonDaten }).data || {};
    return [r.id, { name: d.displayName || "", strasse: d.street, plz: d.postalCode, ort: d.city }];
  }));
}
const ich = (): IchPerson | null => { const id = handyBesitzer(); return (id && personen.get(id)) || null; };
export const ichRahmen = (): IchFuerRahmen | null => ichFuerRahmen(ich());
export const ichImTextRahmen = (text: string): IchImText => ichImText(ich(), String(text || ""));
