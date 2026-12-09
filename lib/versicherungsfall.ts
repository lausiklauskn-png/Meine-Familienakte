// Gerätetest 2.28.107 (Klaus 08.12.2026, Punkt 5): Versicherungsfall als Vorgang. Kein neuer Datensatz-Typ – ein Vorgang (`case`) mit der Art
// „Versicherungsfall“, verknüpft mit Versicherung/Vertrag, Fahrzeug/Objekt und Gegenseite über die vorhandenen Verknüpfungen (relations).
// Hier nur reine Regeln (ohne Browser): Rollen der Verknüpfungen, Vorschlag beim Ablegen, Suchtext des Falls.
import type { FamilyRecordType, FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";

export const VERSICHERUNGSFALL = "Versicherungsfall";

export type FallRolle = "versicherung" | "fahrzeug" | "gegenseite";
export const FALL_ROLLEN: ReadonlyArray<{ rolle: FallRolle; label: string; typen: readonly FamilyRecordType[]; relationType: string }> = [
  { rolle: "versicherung", label: "Versicherung / Vertrag", typen: ["organisation", "contract"], relationType: "Versicherung" },
  { rolle: "fahrzeug", label: "Fahrzeug / Objekt", typen: ["object"], relationType: "betrifft" },
  { rolle: "gegenseite", label: "Gegenseite", typen: ["organisation", "person"], relationType: "Gegenseite" },
];

const klein = (s: string) => s.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
const daten = (r: FamilyRecordUnion) => (r.data || {}) as Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v : "");

/** Name eines verknüpfbaren Eintrags (Person, Organisation, Objekt, Vertrag, Vorgang). */
export function eintragName(r: FamilyRecordUnion): string {
  const d = daten(r);
  return text(d.displayName) || text(d.name) || text(d.title) || r.id;
}

export const istVersicherungsfall = (r: FamilyRecordUnion | null | undefined): boolean =>
  Boolean(r && r.recordType === "case" && klein(text(daten(r).caseType)).includes("versicherungsfall"));

/** Was am Fall hängt, je Rolle (aus den Verknüpfungen; „betrifft“ an einem Objekt zählt als Fahrzeug). */
export function fallVerknuepfungen(fall: FamilyRecordUnion, records: FamilyRecordUnion[], relations: FamilyRelation[]): Record<FallRolle, FamilyRecordUnion[]> {
  const aus: Record<FallRolle, FamilyRecordUnion[]> = { versicherung: [], fahrzeug: [], gegenseite: [] };
  for (const rel of relations) {
    if (rel.fromId !== fall.id) continue;
    const ziel = records.find((r) => r.id === rel.toId && r.status !== "archiviert"); if (!ziel) continue;
    const rolle = FALL_ROLLEN.find((x) => x.relationType === rel.relationType && x.typen.includes(ziel.recordType));
    if (rolle && !aus[rolle.rolle].includes(ziel)) aus[rolle.rolle].push(ziel);
  }
  return aus;
}

/** Neue Verknüpfungen für die gewählten Einträge (fehlende nur – vorhandene bleiben, nichts wird gelöscht). */
export function fallVerknuepfungenNeu(fallId: string, wahl: Partial<Record<FallRolle, string>>, records: FamilyRecordUnion[], relations: FamilyRelation[]) {
  const neu: Array<Omit<FamilyRelation, "id" | "createdAt">> = [];
  for (const r of FALL_ROLLEN) {
    const id = wahl[r.rolle]; if (!id) continue;
    const ziel = records.find((x) => x.id === id && r.typen.includes(x.recordType)); if (!ziel) continue;
    if (relations.some((x) => x.fromId === fallId && x.toId === id && x.relationType === r.relationType)) continue;
    neu.push({ fromType: "case", fromId: fallId, toType: ziel.recordType, toId: id, relationType: r.relationType, source: VERSICHERUNGSFALL, notes: null });
  }
  return neu;
}

/** Suchtext eines Vorgangs: Namen dessen, was mit ihm verknüpft ist – „Kfz-Versicherung“ findet so auch den Fall. */
export function vorgangSuchZusatz(fall: FamilyRecordUnion, records: FamilyRecordUnion[], relations: FamilyRelation[]): string {
  if (fall.recordType !== "case") return "";
  const ids = new Set(relations.filter((r) => r.fromId === fall.id || r.toId === fall.id).map((r) => (r.fromId === fall.id ? r.toId : r.fromId)));
  return records.filter((r) => ids.has(r.id) && r.recordType !== "case" && r.status !== "archiviert" && ["organisation", "object", "contract", "person"].includes(r.recordType)).map(eintragName).join(" ");
}

const SCHADEN = /(schaden|versicherungsfall|unfall|schadenmeldung|schadensmeldung|schadennummer|schadensnummer|regulierung|gutachten|kostenvoranschlag)/;

/**
 * Vorschlag beim Ablegen: „Gehört zum Versicherungsfall …?“ – nur offene Versicherungsfälle. Punkte: Dokumentart „Versicherungsfall“ oder
 * Schadenswörter im Text; Name der verknüpften Versicherung, des Fahrzeugs oder der Gegenseite im Text; Name des Falls im Text.
 * Ohne Schadensbezug und ohne einen Namen gibt es keinen Vorschlag. Nur Vorschlag – verknüpft wird erst nach dem Tipp.
 */
export function versicherungsfallVorschlag(eingabe: { text: string; dokumentart?: string }, records: FamilyRecordUnion[], relations: FamilyRelation[]): { fall: FamilyRecordUnion; gruende: string[] } | null {
  const t = klein(eingabe.text || "");
  const schaden = klein(eingabe.dokumentart || "") === klein(VERSICHERUNGSFALL) || SCHADEN.test(t);
  let best: { fall: FamilyRecordUnion; gruende: string[]; punkte: number } | null = null;
  for (const fall of records) {
    if (!istVersicherungsfall(fall) || fall.status === "archiviert" || fall.status === "erledigt") continue;
    const gruende: string[] = []; let punkte = 0;
    if (schaden) { punkte += 2; gruende.push(eingabe.dokumentart === VERSICHERUNGSFALL ? "Dokumentart „Versicherungsfall“" : "Schaden oder Versicherungsfall im Text"); }
    const v = fallVerknuepfungen(fall, records, relations);
    for (const r of FALL_ROLLEN) for (const e of v[r.rolle]) {
      const n = klein(eintragName(e)).trim();
      if (n.length >= 3 && t.includes(n)) { punkte += 3; gruende.push(`${r.label}: ${eintragName(e)}`); }
    }
    const titel = klein(eintragName(fall)).trim();
    if (titel.length >= 4 && t.includes(titel)) { punkte += 3; gruende.push(`Name des Falls im Text`); }
    if (punkte < 3 && !(schaden && punkte >= 2 && records.filter((r) => istVersicherungsfall(r) && r.status !== "erledigt" && r.status !== "archiviert").length === 1)) continue;
    if (!best || punkte > best.punkte) best = { fall, gruende, punkte };
  }
  return best ? { fall: best.fall, gruende: best.gruende } : null;
}
