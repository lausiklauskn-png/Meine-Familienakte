import type { FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";

/**
 * Datensätze des Portemonnaies (2.28.149): Buchungen (`payment` mit `portemonnaie` oder `bank`), Konten (`object` mit `bankkonto`) und das Haushaltsbuch selbst. Sie liegen im selben Register
 * (damit im Backup), gehören aber nur ins Portemonnaie: in Listen, Auswahlfeldern, Neuigkeiten, Suche, Suchindex und bei der KI haben Einkäufe und Kontostände nichts verloren.
 */
export const istPortemonnaieSatz = (r: { recordType: string; data: unknown }) => { const d = r.data as { portemonnaie?: unknown; bank?: unknown; bankkonto?: unknown; haushaltsbuch?: unknown } | null;
  return !!d && (r.recordType === "payment" ? !!d.portemonnaie || d.bank === true : r.recordType === "object" && (!!d.bankkonto || !!d.haushaltsbuch)); };
export const istHaushaltsbuch = (r: { recordType: string; status: string; data: unknown }) => r.recordType === "object" && r.status !== "archiviert" && !!(r.data as { haushaltsbuch?: unknown } | null)?.haushaltsbuch;

/** Was die übrige Akte zu sehen bekommt. Die Unterlagen (Bons, Kontoauszüge) bleiben ganz normal in der Bibliothek. */
export function ohnePortemonnaie(records: FamilyRecordUnion[], relations: FamilyRelation[]): { records: FamilyRecordUnion[]; relations: FamilyRelation[]; haushaltsbuch: boolean } {
  const weg = new Set(records.filter(istPortemonnaieSatz).map((r) => r.id)); if (!weg.size) return { records, relations, haushaltsbuch: false };
  return { records: records.filter((r) => !weg.has(r.id)), relations: relations.filter((x) => !weg.has(x.fromId) && !weg.has(x.toId)), haushaltsbuch: records.some(istHaushaltsbuch) };
}
