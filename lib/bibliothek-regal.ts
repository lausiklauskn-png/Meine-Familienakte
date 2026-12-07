/**
 * Regal der Dokumentenbibliothek (Plan HS 07.12.2026, Sitzung S1 Teil B; Vorschau docs/vorschau/bibliothek-regal-bereiche-s1.html,
 * Klaus „passt“): je Akte/Lebensbereich ein halb offener Kasten mit Anzahl und den drei neuesten Einträgen. Ein Tipp auf einen
 * Kasten geht höchstens eine Ebene tiefer (Personen → Person → ihre Bereiche und Termine; Bereich → seine Unterpunkte), „alle n ›“
 * filtert die Liste darunter. Alles aus den Daten erzeugt – kein Baum mit Linien, nichts wird kopiert oder verschoben.
 *
 * Eigene Lebensbereiche (z. B. „Hobby“, mehrere „Arbeit“) und Unterpunkte (= gespeicherte Filter: Suchwörter, Art, Person)
 * kommen von außen herein (app/bereiche-eigen.ts). Ohne DOM, ohne Speicher.
 */
import { FAMILY_CATEGORIES } from "./family-categories.ts";
import { DOCUMENT_AREA_GROUPS, documentAreaMatches, filterDocumentLibraryItems, type DocumentLibraryItem } from "./document-library.ts";
import type { FamilyRecordUnion, FamilyRelation } from "./family-data-model.ts";
import { cockpitRecordLabel } from "./family-cockpit.ts";
import type { Unterpunkt, Unterpunkte } from "./akten-bereiche.ts";

export const OHNE_BEREICH = "Ohne Bereich";
export const REGAL_NEUESTE = 3;

/** Unterpunkt eines Bereichs = gespeicherter Filter mit Namen (gespeichert in der Akte, lib/akten-bereiche.ts). */
export type { Unterpunkt, Unterpunkte };

/** Filter, den „alle n ›“ an die Liste gibt (dieselben Felder wie die Bibliothek). */
export type RegalFilter = { area: string; query: string; art: string; person: string };
export const LEERER_FILTER: RegalFilter = { area: "", query: "", art: "", person: "" };

export type RegalEintrag = { id: string; titel: string; datum: string | null };
export type RegalKasten = {
  /** Pfad-Glied für eine Ebene tiefer (null = kein Tiefer). */
  id: string;
  name: string;
  art: "personen" | "person" | "bereich" | "unterpunkt" | "termine";
  anzahl: number;
  neueste: RegalEintrag[];
  /** Tipp auf den Kopf geht eine Ebene tiefer. */
  tiefer: boolean;
  /** „alle n ›“ – null bei Terminen (die führen nach „Fristen und Aufgaben“). */
  filter: RegalFilter | null;
  eigen?: boolean;
  /** Bereich, zu dem Unterpunkte gehören (für „+ Unterpunkt“). */
  bereich?: string;
  unterpunkte?: Unterpunkt[];
  unterpunkt?: Unterpunkt;
};

/** Gruppen der Menüleiste: „Fahrzeuge“ = Auto & Mobilität + Motorrad, „Käufe & Garantien“ = Einkäufe … + Technik … */
const GRUPPE_VON: Record<string, string> = Object.fromEntries(Object.entries(DOCUMENT_AREA_GROUPS).flatMap(([gruppe, teile]) => teile.map((t) => [t, gruppe])));
const gleich = (a: string, b: string) => a.toLocaleLowerCase("de") === b.toLocaleLowerCase("de");

/** Regal-Name eines Bibliotheksbereichs: Gruppe, fester Lebensbereich, eigener Bereich – sonst „Ohne Bereich“
 *  (auch, wenn ein eigener Bereich entfernt wurde: seine Unterlagen bleiben und stehen dann hier). */
export function regalBereich(area: string, eigene: string[]): string {
  if (GRUPPE_VON[area]) return GRUPPE_VON[area];
  if ((FAMILY_CATEGORIES as readonly string[]).includes(area)) return area;
  const eigener = eigene.find((e) => gleich(e, area));
  return eigener || OHNE_BEREICH;
}

/** Reihenfolge: feste Lebensbereiche (Gruppen an der Stelle ihres ersten Teils), eigene Bereiche, „Ohne Bereich“ zuletzt. */
export function regalReihe(eigene: string[]): string[] {
  const reihe: string[] = [];
  for (const k of FAMILY_CATEGORIES) { const n = GRUPPE_VON[k] || k; if (!reihe.includes(n)) reihe.push(n); }
  for (const e of eigene) if (!reihe.some((r) => gleich(r, e))) reihe.push(e);
  reihe.push(OHNE_BEREICH);
  return reihe;
}

const neuesteVon = (items: DocumentLibraryItem[]): RegalEintrag[] =>
  filterDocumentLibraryItems(items, { sort: "updated" }).slice(0, REGAL_NEUESTE).map((i) => ({ id: i.id, titel: i.title, datum: i.date || i.updatedAt || null }));

/** Unterlagen, die zu einem Regal-Filter passen (Bereich, Suche, Art, Person). */
export function regalFiltern(items: DocumentLibraryItem[], filter: Partial<RegalFilter>, eigene: string[] = []): DocumentLibraryItem[] {
  let treffer = items;
  if (filter.area) treffer = filter.area === OHNE_BEREICH || eigene.some((e) => gleich(e, filter.area!))
    ? treffer.filter((i) => regalBereich(i.area, eigene) === (filter.area === OHNE_BEREICH ? OHNE_BEREICH : eigene.find((e) => gleich(e, filter.area!))))
    : treffer.filter((i) => documentAreaMatches(i.area, filter.area!));
  if (filter.query || filter.art) treffer = filterDocumentLibraryItems(treffer, { query: filter.query || "", documentType: filter.art || "" });
  if (filter.person) treffer = treffer.filter((i) => i.references.some((r) => r.id === filter.person));
  return treffer;
}

const personen = (records: FamilyRecordUnion[]) => records.filter((r) => r.recordType === "person" && r.status !== "archiviert");

/** Termine, Fristen und Aufgaben einer Person: über eine Verknüpfung oder „für“ im Termin (Kalender je Person). */
export function termineVon(personId: string, records: FamilyRecordUnion[], relations: FamilyRelation[]): FamilyRecordUnion[] {
  const verbunden = new Set(relations.flatMap((r) => r.fromId === personId ? [r.toId] : r.toId === personId ? [r.fromId] : []));
  return records.filter((r) => ["deadline", "task", "reminder"].includes(r.recordType) && r.status !== "archiviert"
    && (verbunden.has(r.id) || ((r.data as { fuer?: unknown }).fuer instanceof Array && ((r.data as { fuer: unknown[] }).fuer).includes(personId))));
}

export type RegalEingabe = { items: DocumentLibraryItem[]; records: FamilyRecordUnion[]; relations: FamilyRelation[]; eigene: string[]; unterpunkte: Unterpunkte };

/**
 * Kästen einer Ebene. pfad = [] (oberste Ebene) · ["personen"] · ["personen", "person:<id>"] · ["bereich:<Name>"].
 * Oben: Personen (wenn es Unterlagen zu Personen gibt), jeder Bereich mit Unterlagen, jeder eigene Bereich (auch leer, damit er
 * zu sehen ist), „Ohne Bereich“ nur, wenn es solche Unterlagen gibt.
 */
export function regalKaesten(e: RegalEingabe, pfad: string[]): RegalKasten[] {
  const { items, records, relations, eigene, unterpunkte } = e;
  const letztes = pfad[pfad.length - 1] || "";
  const bereichKasten = (name: string, liste: DocumentLibraryItem[], person = ""): RegalKasten => {
    const ups = person ? [] : unterpunkte[name] || [];
    return { id: `bereich:${name}`, name, art: "bereich", anzahl: liste.length, neueste: neuesteVon(liste), tiefer: ups.length > 0,
      filter: { ...LEERER_FILTER, area: name, person }, eigen: eigene.some((x) => gleich(x, name)) || undefined, bereich: person ? undefined : name, unterpunkte: ups };
  };
  const nachBereich = (liste: DocumentLibraryItem[]) => {
    const m = new Map<string, DocumentLibraryItem[]>();
    for (const i of liste) { const n = regalBereich(i.area, eigene); m.set(n, [...(m.get(n) || []), i]); }
    return m;
  };
  if (!pfad.length) {
    const kaesten: RegalKasten[] = [];
    const ps = personen(records);
    const mitPerson = items.filter((i) => i.references.some((r) => r.type === "person"));
    if (ps.length && mitPerson.length) kaesten.push({ id: "personen", name: "Familie & Personen", art: "personen", anzahl: mitPerson.length, neueste: neuesteVon(mitPerson), tiefer: true, filter: null });
    const m = nachBereich(items);
    for (const name of regalReihe(eigene)) {
      const liste = m.get(name) || [];
      const eigen = eigene.some((x) => gleich(x, name));
      if (liste.length || eigen) kaesten.push(bereichKasten(name, liste));
    }
    return kaesten;
  }
  if (letztes === "personen") {
    return personen(records).map((p) => {
      const liste = items.filter((i) => i.references.some((r) => r.id === p.id));
      return { id: `person:${p.id}`, name: cockpitRecordLabel(p), art: "person" as const, anzahl: liste.length, neueste: neuesteVon(liste), tiefer: true, filter: { ...LEERER_FILTER, person: p.id } };
    }).filter((k) => k.anzahl > 0 || termineVon(k.id.slice(7), records, relations).length > 0)
      .sort((a, b) => a.name.localeCompare(b.name, "de"));
  }
  if (letztes.startsWith("person:")) {
    const pid = letztes.slice(7);
    const liste = items.filter((i) => i.references.some((r) => r.id === pid));
    const kaesten: RegalKasten[] = [];
    const termine = termineVon(pid, records, relations);
    if (termine.length) {
      const tag = (r: FamilyRecordUnion) => String((r.data as { dueAt?: string; remindAt?: string }).dueAt || (r.data as { remindAt?: string }).remindAt || "");
      const sortiert = [...termine].sort((a, b) => tag(a).localeCompare(tag(b)));
      kaesten.push({ id: `termine:${pid}`, name: "Termine & Fristen", art: "termine", anzahl: termine.length, neueste: sortiert.slice(0, REGAL_NEUESTE).map((r) => ({ id: r.id, titel: cockpitRecordLabel(r), datum: tag(r) || null })), tiefer: false, filter: null });
    }
    const m = nachBereich(liste);
    for (const name of regalReihe(eigene)) { const l = m.get(name); if (l?.length) kaesten.push(bereichKasten(name, l, pid)); }
    return kaesten;
  }
  if (letztes.startsWith("bereich:")) {
    const name = letztes.slice(8);
    const imBereich = regalFiltern(items, { area: name }, eigene);
    return (unterpunkte[name] || []).map((u) => {
      const liste = regalFiltern(imBereich, { query: u.suche, art: u.art, person: u.person }, eigene);
      return { id: `unterpunkt:${u.id}`, name: u.name, art: "unterpunkt" as const, anzahl: liste.length, neueste: neuesteVon(liste), tiefer: false,
        filter: { area: name, query: u.suche, art: u.art || "", person: u.person || "" }, bereich: name, unterpunkt: u, eigen: eigene.some((x) => gleich(x, name)) || undefined };
    });
  }
  return [];
}

/** Sichtbarer Name eines Pfad-Glieds. */
export function regalPfadName(glied: string, records: FamilyRecordUnion[]): string {
  if (glied === "personen") return "Familie & Personen";
  if (glied.startsWith("person:")) { const p = records.find((r) => r.id === glied.slice(7)); return p ? cockpitRecordLabel(p) : "Person"; }
  if (glied.startsWith("bereich:")) return glied.slice(8);
  return glied;
}

/** Unterpunkt anlegen/ändern (Name je Bereich eindeutig, ohne Groß/Klein). Gibt die neue Liste zurück oder einen Fehlertext. */
export function unterpunktSetzen(alle: Unterpunkte, bereich: string, u: Omit<Unterpunkt, "id"> & { id?: string }, neueId: () => string): Unterpunkte | string {
  const name = u.name.replace(/\s+/g, " ").trim().slice(0, 80);
  const suche = u.suche.replace(/\s+/g, " ").trim().slice(0, 200);
  if (!name) return "Bitte einen Namen eingeben.";
  if (!suche && !u.art && !u.person) return "Bitte Suchwörter, eine Art oder eine Person angeben – sonst zeigt der Unterpunkt alles.";
  const liste = alle[bereich] || [];
  if (liste.some((x) => x.id !== u.id && gleich(x.name, name))) return `„${name}“ gibt es in „${bereich}“ schon.`;
  const neu: Unterpunkt = { id: u.id || neueId(), name, suche, ...(u.art ? { art: u.art } : {}), ...(u.person ? { person: u.person } : {}) };
  return { ...alle, [bereich]: u.id && liste.some((x) => x.id === u.id) ? liste.map((x) => x.id === u.id ? neu : x) : [...liste, neu] };
}

export function unterpunktEntfernen(alle: Unterpunkte, bereich: string, id: string): Unterpunkte {
  const liste = (alle[bereich] || []).filter((x) => x.id !== id);
  const rest = { ...alle }; if (liste.length) rest[bereich] = liste; else delete rest[bereich];
  return rest;
}
