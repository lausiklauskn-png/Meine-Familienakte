/**
 * 2.28.131 (Klaus 20.12.2026 über HS5): neue oder geänderte Person (Steckbrief mit Nummern, Anschrift) → welche Unterlagen der Akte könnten zu ihr
 * gehören? `personImText` (lib/ich-abgleich.ts) über die gelesenen Texte; nur Unterlagen, die noch nicht mit ihr verknüpft sind. Nichts wird geändert –
 * die Akte BIETET an („n Unterlagen könnten zu … gehören – prüfen“), zugeordnet wird erst nach Tipp (mit Rückgängig).
 */
import { personImText } from "../lib/ich-abgleich.ts";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import type { VorbildPlan } from "../lib/akte-vorbild.ts";
import { personAbgleichAus } from "./ich-person";
import { vorbildUnterlagen } from "./local-vault";

const TREFFER_WORT: Record<string, string> = { name: "Name", nummer: "Nummer aus dem Steckbrief", geburtsdatum: "Geburtsdatum", "vorname+ort": "Vorname und Ort", "nachname+strasse": "Nachname und Straße", "strasse+plz": "Straße und PLZ", strasse: "Straße", "plz+ort": "PLZ und Ort" };

export async function personKandidaten(handle: FileSystemDirectoryHandle, personId: string, records: ReadonlyArray<FamilyRecordUnion>, relations: ReadonlyArray<FamilyRelation>): Promise<VorbildPlan | null> {
  const liste = personAbgleichAus(records);
  if (!liste.some((p) => p.id === personId)) return null;
  const verknuepft = new Set(relations.filter((r) => r.fromType === "document" && r.toType === "person" && r.toId === personId).map((r) => r.fromId));
  const alle = await vorbildUnterlagen(handle);
  const vorschlaege = alle.filter((u) => u.text && !verknuepft.has(u.id) && u.person !== personId).flatMap((u) => {
    const t = personImText(liste, u.text || "");
    return t?.id === personId ? [{ id: u.id, titel: u.titel, alt: null, neu: personId, grund: `im Text: ${t.treffer.map((x) => TREFFER_WORT[x] || x).join(", ")}` }] : [];
  });
  return vorschlaege.length ? { feld: "person", wert: personId, kennung: "", vorschlaege } : null;
}
