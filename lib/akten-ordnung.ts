// „Akten“ klar geordnet (2.28.146, Klaus' Gerätetest: 175 Vorgänge unter „Familie gemeinsam“, die Person mit 0 – niemand verstand das): Person › Bereich › Art › Unterlage,
// mit derselben Einordnung und denselben Zahlen wie in der Bibliothek. Eigene Bereiche und Vorgänge bleiben, stehen aber getrennt darunter.
// Hier nur Ordnen und Regeln (ohne DOM, ohne Speicher): der Baum, wohin man etwas zieht und was sich dabei ändert.
import { OHNE_BEREICH } from "./bibliothek-regal.ts";
import { FAMILY_CATEGORIES } from "./family-categories.ts";
import { cockpitRecordLabel } from "./family-cockpit.ts";
import type { FamilyRecordUnion } from "./family-data-model.ts";
import type { DocumentLibraryItem } from "./document-library.ts";
import { artAusNotiz, notizWert, type AkteFeld } from "./akte-vorbild.ts";
import { gleichePerson } from "./ich-abgleich.ts";
import { alleNamen } from "./person-namen.ts";
import type { MappenZiel } from "./mappen.ts";

export const OHNE_ART = "Ohne Art";
export const OHNE_PERSON = "Keiner Person zugeordnet";

/** Wohin man Unterlagen legt. Geändert wird genau diese Angabe: Person · Bereich · Bereich und Art · Vorgang. Der Absender bleibt immer. */
export type Ziel =
  | { art: "person"; id: string; name: string }
  | { art: "bereich"; bereich: string }
  | { art: "art"; bereich: string; dokumentart: string }
  | { art: "vorgang"; id: string; name: string }
  /** 2.28.153: Mappe bzw. Gruppe von Mappen (lib/mappen.ts); was sich ändert, hängt von der Unterlage ab */
  | MappenZiel | { art: "gruppe"; gruppe: string };

export type AktenKnoten = { /** eindeutig im Baum */ key: string; art: "person" | "ohne" | "bereich" | "art" | "vorgang" | "mappe"; name: string; ids: string[]; /** null = hierhin lässt sich nichts legen */ ziel: Ziel | null; kinder: AktenKnoten[]; /** Kennung der Person bzw. des Vorgangs */ id?: string };
export type AktenBaum = { personen: AktenKnoten[]; ohne: AktenKnoten | null; eigene: AktenKnoten[]; vorgaenge: AktenKnoten[] };

type Item = Pick<DocumentLibraryItem, "id" | "area" | "references"> & { source: { notes?: string | null } };
const klein = (s: string) => s.toLocaleLowerCase("de");
/** Bereich einer Unterlage wie in der Bibliothek: fester Lebensbereich, eigener Bereich, sonst „Ohne Bereich“. */
export function aktenBereich(area: string, eigene: readonly string[]): string {
  if ((FAMILY_CATEGORIES as readonly string[]).includes(area)) return area;
  return eigene.find((e) => klein(e) === klein(area)) || OHNE_BEREICH;
}
const nachName = (letzter: string) => (a: AktenKnoten, b: AktenKnoten) => Number(a.name === letzter) - Number(b.name === letzter) || a.name.localeCompare(b.name, "de");

function nachArt(liste: Item[], key: string, bereich: string): AktenKnoten[] {
  const m = new Map<string, string[]>();
  for (const i of liste) { const a = artAusNotiz(i.source.notes)?.trim() || OHNE_ART; const l = m.get(a); if (l) l.push(i.id); else m.set(a, [i.id]); }
  return [...m].map(([name, ids]): AktenKnoten => ({ key: `${key}/a:${name}`, art: "art", name, ids, ziel: name === OHNE_ART || bereich === OHNE_BEREICH ? null : { art: "art", bereich, dokumentart: name }, kinder: [] })).sort(nachName(OHNE_ART));
}
function nachBereich(liste: Item[], key: string, eigene: readonly string[]): AktenKnoten[] {
  const m = new Map<string, Item[]>();
  for (const i of liste) { const b = aktenBereich(i.area, eigene); const l = m.get(b); if (l) l.push(i); else m.set(b, [i]); }
  return [...m].map(([name, l]): AktenKnoten => ({ key: `${key}/b:${name}`, art: "bereich", name, ids: l.map((i) => i.id), ziel: name === OHNE_BEREICH ? null : { art: "bereich", bereich: name }, kinder: nachArt(l, `${key}/b:${name}`, name) })).sort(nachName(OHNE_BEREICH));
}

/** Der Baum links. Personen stehen immer da (auch ohne Unterlagen), „Keiner Person zugeordnet“ nur, wenn es solche gibt. */
export function aktenBaum(items: readonly Item[], records: readonly FamilyRecordUnion[], eigene: readonly string[]): AktenBaum {
  const personen = records.filter((r) => r.recordType === "person" && r.status !== "archiviert"), istPerson = new Set(personen.map((p) => p.id));
  const jePerson = new Map<string, Item[]>(), ohne: Item[] = [], jeVorgang = new Map<string, string[]>(), jeEigen = new Map<string, Item[]>();
  for (const i of items) {
    let da = false;
    for (const r of i.references) {
      if (r.type === "person" && istPerson.has(r.id)) { da = true; const l = jePerson.get(r.id); if (l) l.push(i); else jePerson.set(r.id, [i]); }
      else if (r.type === "case") { const l = jeVorgang.get(r.id); if (l) l.push(i.id); else jeVorgang.set(r.id, [i.id]); }
    }
    if (!da) ohne.push(i);
    const b = aktenBereich(i.area, eigene); if (eigene.includes(b)) { const l = jeEigen.get(b); if (l) l.push(i); else jeEigen.set(b, [i]); }
  }
  return {
    personen: personen.map((p): AktenKnoten => { const l = jePerson.get(p.id) || [], name = cockpitRecordLabel(p), key = `p:${p.id}`; return { key, art: "person", name, id: p.id, ids: l.map((i) => i.id), ziel: { art: "person", id: p.id, name }, kinder: nachBereich(l, key, eigene) }; }).sort((a, b) => a.name.localeCompare(b.name, "de")),
    ohne: ohne.length ? { key: "ohne", art: "ohne", name: OHNE_PERSON, ids: ohne.map((i) => i.id), ziel: null, kinder: nachBereich(ohne, "ohne", eigene) } : null,
    eigene: [...eigene].sort((a, b) => a.localeCompare(b, "de")).map((name): AktenKnoten => { const l = jeEigen.get(name) || [], key = `e:${name}`; return { key, art: "bereich", name, ids: l.map((i) => i.id), ziel: { art: "bereich", bereich: name }, kinder: nachArt(l, key, name) }; }),
    vorgaenge: records.filter((r) => r.recordType === "case" && r.status !== "archiviert").map((r): AktenKnoten => { const name = cockpitRecordLabel(r); return { key: `v:${r.id}`, art: "vorgang", name, id: r.id, ids: jeVorgang.get(r.id) || [], ziel: { art: "vorgang", id: r.id, name }, kinder: [] }; }).sort((a, b) => a.name.localeCompare(b.name, "de")),
  };
}
/** Alle Ziele für „Verschieben nach …“ und die Tafel beim Ziehen: Personen, ALLE Lebensbereiche (auch leere) mit den schon benutzten Arten, eigene Bereiche, Vorgänge. */
export function zielBaum(items: readonly Item[], records: readonly FamilyRecordUnion[], eigene: readonly string[]): AktenBaum {
  const b = aktenBaum(items, records, eigene), da = new Map(nachBereich([...items], "z", eigene).map((k) => [k.name, k]));
  const bereich = (name: string): AktenKnoten => da.get(name) || { key: `z/b:${name}`, art: "bereich", name, ids: [], ziel: { art: "bereich", bereich: name }, kinder: [] };
  const kinder = (k: AktenKnoten): AktenKnoten => ({ ...k, kinder: k.kinder.filter((x) => x.ziel) });
  return { personen: b.personen.map((p) => ({ ...p, kinder: [] })), ohne: { key: "z", art: "ohne", name: "Bereiche", ids: [], ziel: null, kinder: [...FAMILY_CATEGORIES].sort((x, y) => x.localeCompare(y, "de")).map((n) => kinder(bereich(n))) }, eigene: b.eigene.map(kinder), vorgaenge: b.vorgaenge };
}
export function knotenFinden(b: AktenBaum, key: string): AktenKnoten | null {
  const suche = (l: readonly AktenKnoten[]): AktenKnoten | null => { for (const k of l) { if (k.key === key) return k; if (key.startsWith(`${k.key}/`)) { const x = suche(k.kinder); if (x) return x; } } return null; };
  return suche([...b.personen, ...(b.ohne ? [b.ohne, ...(b.ohne.key === "z" ? b.ohne.kinder : [])] : []), ...b.eigene, ...b.vorgaenge]);
}
/** Weg vom obersten Knoten bis zu diesem (für den Pfad über der Liste). */
export function knotenWeg(b: AktenBaum, key: string): AktenKnoten[] { const teile = key.split(/(?=\/[ab]:)/); return teile.map((_, i) => knotenFinden(b, teile.slice(0, i + 1).join(""))).filter((k): k is AktenKnoten => !!k); }

/** Welche Felder das Ziel setzt (Vorgang geht über eine Verknüpfung, kein Feld). */
export function zielFelder(z: Ziel): Array<{ feld: AkteFeld; wert: string }> {
  if (z.art === "person") return [{ feld: "person", wert: z.id }];
  if (z.art === "bereich") return [{ feld: "bereich", wert: z.bereich }];
  if (z.art === "art") return [{ feld: "bereich", wert: z.bereich }, { feld: "art", wert: z.dokumentart }];
  return [];
}
export const zielText = (z: Ziel) => z.art === "mappe" ? `Mappe „${z.name}“` : z.art === "gruppe" ? `„${z.gruppe}“` : z.art === "person" ? `Person ${z.name}` : z.art === "vorgang" ? `Vorgang ${z.name}` : z.art === "bereich" ? `Bereich ${z.bereich}` : `Bereich ${z.bereich}, Art ${z.dokumentart}`;
export const unterlagenZahl = (n: number) => `${n} ${n === 1 ? "Unterlage" : "Unterlagen"}`;

// ---------- „88 Unterlagen gehören niemandem. Alle dir zuordnen?“ – nur bei genau einer Person, nie geraten ----------
export type OhnePerson = { id: string; titel: string; /** Name einer anderen Person, der auf der Unterlage steht */ anderer: string | null };
/** `empfaenger` liest den Namen aus dem Anschriftfeld (Sortier-Kern); `Person: …` in der Notiz geht vor. Mehrere oder keine Person → leer. */
export function ohnePersonListe(dokumente: ReadonlyArray<{ id: string; titel: string; notes?: string | null; text?: string | null }>, records: readonly FamilyRecordUnion[], verknuepft: ReadonlySet<string>, empfaenger: (text: string) => string | null): { person: { id: string; name: string } | null; liste: OhnePerson[] } {
  const personen = records.filter((r) => r.recordType === "person" && r.status !== "archiviert"); if (personen.length !== 1) return { person: null, liste: [] };
  const p = personen[0], name = cockpitRecordLabel(p), namen = [...new Set([name, ...alleNamen(p.data as Record<string, unknown>)])].map((n) => ({ id: p.id, name: n }));
  const nachnamen = new Set(namen.map((n) => klein(n.name.split(/[\s,]+/).filter(Boolean).pop() || "")));
  const fremd = (n: string | null): string | null => {
    const rein = (n || "").replace(/^(?:herrn?|frau|familie|fam\.|eheleute)\s+/i, "").replace(/\b(?:dr|prof)\.\s*/gi, "").trim(); if (!rein || /^(?:unbekannt|allgemein)$/i.test(rein)) return null;
    if (!/[\s,]/.test(rein)) return nachnamen.has(klein(rein)) ? null : rein; // nur ein Nachname („Frau Muster“)
    return gleichePerson(rein, namen).art === "gleich" ? null : rein;
  };
  return { person: { id: p.id, name }, liste: dokumente.filter((d) => !verknuepft.has(d.id)).map((d) => { const v = notizWert(d.notes, "Person"); return { id: d.id, titel: d.titel, anderer: fremd(v) || (v ? null : fremd(empfaenger(d.text || ""))) }; }) };
}
