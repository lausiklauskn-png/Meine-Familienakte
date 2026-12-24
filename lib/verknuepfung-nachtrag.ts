// 2.28.143 (Gerätetest 2.28.142): wer die App nach dem „✓“ einer großen Übergabe schloss, verlor Verknüpfungen – die Unterlagen lagen in der Akte, der Vorgang und
// vereinzelt der Absender fehlten. Diese Regeln finden sie wieder: den Vorgang aus der Eingangsliste (Zeile „Übernommen“ mit Verweis auf die Unterlage), den Absender aus
// der Notiz der Organizer-Unterlage. Nur Fehlendes, nie etwas von Hand Gelöstes; angelegt wird erst nach dem Tipp auf „Zuordnen“. Ohne Browser, ohne Speicher.
import type { FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";
import { notizWert } from "./akte-vorbild.ts";
import { offenerVorgangNamens, vorgangSchluessel as n } from "./vorgang.ts";

export type NachtragEintrag = { id: string; titel: string; vorgang: string | null; absender: string | null };
type Dok = { id: string; originalName: string; titel?: string | null; notes?: string | null; aussortiert?: unknown };
type Protokoll = { action: string; recordId?: string | null; details?: string };
type Entscheid = { sourceId?: string };


/** `ausEingang`: Kennung der Unterlage → Name des Vorgangs, wie ihn der Organizer mitgab. `neuErlaubt`: Namen (vorgangSchluessel), zu denen ein NEUER Vorgang
 *  entstehen darf (`vorgangNeuErlaubt`); alle anderen werden nur angeboten, wenn es schon einen offenen dieses Namens gibt. */
export function fehlendeVerknuepfungen(akte: { documents: Dok[]; records: FamilyRecordUnion[]; relations: FamilyRelation[]; auditLog: Protokoll[]; linkDecisions?: Entscheid[] }, ausEingang: Map<string, string>, neuErlaubt: ReadonlySet<string>): NachtragEintrag[] {
  const mitVorgang = new Set<string>(), mitAbsender = new Set<string>();
  for (const r of akte.relations) {
    if (r.fromType === "document" && r.toType === "case") mitVorgang.add(r.fromId); else if (r.toType === "document" && r.fromType === "case") mitVorgang.add(r.toId);
    if (r.fromType === "document" && r.toType === "organisation" && r.relationType === "Absender") mitAbsender.add(r.fromId);
  }
  // Von Hand gelöst oder abgelehnt (Protokoll „<Unterlage> ↔ …“, „<Unterlage> soll …“): bleibt so
  const geloest = new Set<string>((akte.linkDecisions || []).map((d) => d.sourceId || ""));
  for (const p of akte.auditLog) if (/^(Zusammenhang gelöst|Zusammenhang abgelehnt|Nachtrag zurückgenommen)$/.test(p.action)) geloest.add((p.details || "").split(/ ↔ | soll /)[0].trim());
  const vorgangGeht = new Map<string, boolean>();
  /** Einen erledigten oder archivierten Vorgang dieses Namens legt der Nachtrag nicht neu an. */
  const geht = (name: string) => { const k = n(name); if (!vorgangGeht.has(k)) vorgangGeht.set(k, !!offenerVorgangNamens(akte.records, name) || neuErlaubt.has(k) && !akte.records.some((r) => r.recordType === "case" && n((r.data as { title?: string }).title) === k)); return vorgangGeht.get(k)!; };
  const aus: NachtragEintrag[] = [];
  for (const d of akte.documents) {
    if (d.aussortiert || geloest.has(d.id)) continue;
    const v = ausEingang.get(d.id)?.trim() || "", vorgang = v && !mitVorgang.has(d.id) && geht(v) ? v : null;
    const absender = !mitAbsender.has(d.id) && /(^| · )Im Datei-Organizer eingeordnet: /.test(d.notes || "") ? notizWert(d.notes, "Absender") : null;
    if (vorgang || absender) aus.push({ id: d.id, titel: (d.titel || "").trim() || d.originalName, vorgang, absender });
  }
  return aus;
}

const briefe = (z: number) => z === 1 ? "1 Brief" : `${z} Briefe`;
/** Satz der Zeile: „12 Briefe sind noch keinem Vorgang zugeordnet“, dazu bzw. allein der fehlende Absender. */
export function nachtragSatz(l: NachtragEintrag[]): string {
  const v = l.filter((x) => x.vorgang).length, a = l.filter((x) => x.absender).length;
  const ab = `Bei ${a === 1 ? "1 Brief" : `${a} Briefen`} fehlt die Verknüpfung zum Absender`;
  return v ? `${briefe(v)} ${v === 1 ? "ist" : "sind"} noch keinem Vorgang zugeordnet${a ? ` · ${ab.replace(/^Bei/, "bei")}` : ""}` : a ? ab : "";
}
/** Für „Ansehen“: je Vorgang die Briefe; nur fehlende Absender stehen zuletzt in einer eigenen Gruppe. */
export function nachtragGruppen(l: NachtragEintrag[]): Array<{ name: string; vorgang: boolean; eintraege: NachtragEintrag[] }> {
  const m = new Map<string, { name: string; vorgang: boolean; eintraege: NachtragEintrag[] }>();
  for (const e of l) { const k = e.vorgang ? `v:${n(e.vorgang)}` : "absender"; if (!m.has(k)) m.set(k, { name: e.vorgang || "Nur der Absender fehlt", vorgang: !!e.vorgang, eintraege: [] }); m.get(k)!.eintraege.push(e); }
  return [...m.values()].sort((a, b) => Number(b.vorgang) - Number(a.vorgang) || a.name.localeCompare(b.name, "de"));
}
