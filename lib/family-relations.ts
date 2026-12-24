import type { FamilyRecordType, FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";

export type RelationEndpoint = { id: string; type: FamilyRecordType };

/** 2.28.143 (600 Unterlagen, 175 Vorgänge: jeder Tipp stand minutenlang): Nachbarn und Verknüpfungen je Kennung, einmal je Liste gerechnet statt je Eintrag
 *  über alle Verknüpfungen zu laufen. Gemerkt an der Liste selbst; ändert sich ihre Länge, wird neu gerechnet. Die Reihenfolge bleibt die der Liste. */
type Nachbarn = { zahl: number; ids: Map<string, string[]>; links: Map<string, FamilyRelation[]> };
const NACHBARN = new WeakMap<object, Nachbarn>(), LEER_IDS: string[] = [], LEER_LINKS: FamilyRelation[] = [];
function nachbarn(relations: readonly FamilyRelation[]): Nachbarn {
  const da = NACHBARN.get(relations); if (da && da.zahl === relations.length) return da;
  const ids = new Map<string, string[]>(), links = new Map<string, FamilyRelation[]>();
  const dazu = (id: string, anderer: string, r: FamilyRelation) => { const l = ids.get(id), k = links.get(id); if (l) l.push(anderer); else ids.set(id, [anderer]); if (k) k.push(r); else links.set(id, [r]); };
  for (const r of relations) { dazu(r.fromId, r.toId, r); if (r.toId !== r.fromId) dazu(r.toId, r.fromId, r); }
  const neu = { zahl: relations.length, ids, links }; NACHBARN.set(relations, neu); return neu;
}
/** Direkt verknüpfte Kennungen (beide Richtungen, in der Reihenfolge der Liste; mehrfach verknüpft = mehrfach). Nicht verändern. */
export const nachbarIds = (id: string, relations: readonly FamilyRelation[]): readonly string[] => nachbarn(relations).ids.get(id) || LEER_IDS;
/** Alle Verknüpfungen eines Eintrags. Nicht verändern. */
export const verknuepfungenVon = (id: string, relations: readonly FamilyRelation[]): readonly FamilyRelation[] => nachbarn(relations).links.get(id) || LEER_LINKS;

/** Eintrag je Kennung, einmal je Liste gerechnet (der erste gewinnt, wie bei `find`). */
const JE_ID = new WeakMap<object, { zahl: number; m: Map<string, unknown> }>();
export function jeId<T extends { id: string }>(liste: readonly T[]): ReadonlyMap<string, T> {
  const da = JE_ID.get(liste); if (da && da.zahl === liste.length) return da.m as Map<string, T>;
  const m = new Map<string, T>(); for (const x of liste) if (!m.has(x.id)) m.set(x.id, x);
  JE_ID.set(liste, { zahl: liste.length, m }); return m;
}

export function connectedFamilyIds(startId: string, relations: FamilyRelation[], maxDepth = 4) {
  const visited = new Set([startId]);
  let frontier = new Set([startId]);
  for (let depth = 0; depth < maxDepth && frontier.size; depth++) {
    const next = new Set<string>();
    for (const id of frontier) for (const linked of nachbarIds(id, relations)) if (!visited.has(linked)) next.add(linked);
    next.forEach((id) => visited.add(id));
    frontier = next;
  }
  return visited;
}

export function recordsForCase(caseId: string, records: FamilyRecordUnion[], relations: FamilyRelation[]) {
  const connected = connectedFamilyIds(caseId, relations);
  return records.filter((record) => connected.has(record.id));
}

export function schedulesForCase(caseId: string, records: FamilyRecordUnion[], relations: FamilyRelation[]) {
  return recordsForCase(caseId, records, relations).filter((record) => record.recordType === "task" || record.recordType === "deadline" || record.recordType === "reminder");
}

export function relationExists(relations: FamilyRelation[], relation: Pick<FamilyRelation, "fromType" | "fromId" | "toType" | "toId" | "relationType">) {
  return relations.some((item) => item.fromType === relation.fromType && item.fromId === relation.fromId && item.toType === relation.toType && item.toId === relation.toId && item.relationType === relation.relationType);
}
