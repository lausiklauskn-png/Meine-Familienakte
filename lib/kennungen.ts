/** Eindeutige Kennungen (Klaus 04.12.2026, Kalender-Fehler 2.28.99: Stift öffnet den falschen Termin, „Erledigt“ wirkt nicht,
 *  derselbe Termin steht einmal erledigt und einmal offen da). Ursache: zwei Einträge mit derselben Kennung. Stift, Erledigt, Löschen
 *  suchen per Kennung und treffen immer den ersten.
 *
 *  Quelle gefunden: das Zusammenführen (Backup einlesen, Festplatte, Paket) merkte den Zähler unter dem Präfix („FRIST“) statt unter
 *  der Art („deadline“). Kamen dabei Einträge mit höheren Nummern herein, vergab die Akte danach (z. B. beim Holen einer Google-Serie)
 *  Nummern, die schon belegt waren.
 *
 *  Hier: reine Rechnung, ohne Dateizugriff. `zaehlerNachziehen` stellt jeden Zähler mindestens auf die höchste vergebene Nummer;
 *  `doppelteKennungenTrennen` gibt jedem weiteren Eintrag mit schon vergebener Kennung eine neue Nummer (der erste behält seine),
 *  Verknüpfungen gehen als Kopie mit. Gleiche Eingabe → gleiches Ergebnis (wichtig: die Akte repariert beim Lesen, gespeichert wird
 *  erst mit dem nächsten Schreiben). */
import { recordTypeDefinitions, type FamilyIdSequences, type FamilyRecordType } from "./family-data-model.ts";

const NUMMER = /^([A-Z]{2,7})-(\d{6})$/;
const ART_VON_PRAEFIX: Record<string, FamilyRecordType> = Object.fromEntries(
  Object.entries(recordTypeDefinitions).map(([art, d]) => [d.prefix, art as FamilyRecordType]));
const istArt = (x: unknown): x is FamilyRecordType => typeof x === "string" && Object.prototype.hasOwnProperty.call(recordTypeDefinitions, x);

/** 2.28.154: feste Kennung eines Eintrags für den Abgleich über den Server. Laufende Nummern vergibt jedes Gerät selbst, darum gehört die Anlagezeit dazu; bekam ein Eintrag beim Zusammenführen eine
 *  andere Nummer, steht seine Kennung in `ursprung`. */
export const eigeneKennung = (b: string, x: { id: string; createdAt?: unknown; addedAt?: unknown }) => (NUMMER.test(x.id) ? `${{ documents: "d", records: "r", relations: "v", memoryDrafts: "m", linkDecisions: "l" }[b] || b}:${x.id}@${String(x.createdAt || x.addedAt || "")}` : x.id);
export const uidVon = (b: string, x: { id: string; ursprung?: unknown }) => (typeof x.ursprung === "string" && x.ursprung ? x.ursprung : eigeneKennung(b, x));

type MitKennung = { id: string; recordType?: unknown; data?: unknown };
type Verknuepfung = { id: string; fromId: string; toId: string };
type Zaehler = Record<string, number>;

/** Zähler je Art: das Größere aus allen Zählern und der höchsten Nummer, die in `records` vergeben ist. Andere Schlüssel bleiben. */
export function zaehlerNachziehen(records: MitKennung[], ...zaehler: Array<Zaehler | FamilyIdSequences | null | undefined>): FamilyIdSequences {
  const aus: Zaehler = {};
  for (const z of zaehler) for (const [k, n] of Object.entries(z || {})) if (typeof n === "number" && Number.isFinite(n)) aus[k] = Math.max(aus[k] || 0, n);
  for (const r of records) {
    const m = NUMMER.exec(String(r.id)); if (!m) continue;
    const art = ART_VON_PRAEFIX[m[1]]; if (!art) continue;
    aus[art] = Math.max(aus[art] || 0, Number(m[2]));
  }
  return aus as FamilyIdSequences;
}

export type Umbenannt = { alt: string; neu: string; titel: string };

/** Trennt Einträge mit gleicher Kennung: der erste behält sie, jeder weitere bekommt die nächste freie Nummer seiner Art.
 *  Verknüpfungen, die die alte Kennung nennen, gelten für beide (welche zu wem gehörte, ist nicht mehr zu erkennen) – sie werden
 *  für den neuen Eintrag kopiert. Ändert `akte` an Ort und Stelle; Ergebnis: was umbenannt wurde. */
export function doppelteKennungenTrennen<R extends MitKennung, V extends Verknuepfung>(akte: { records: R[]; relations?: V[]; sequences?: FamilyIdSequences | Zaehler }): Umbenannt[] {
  const gesehen = new Set<string>(), belegt = new Set(akte.records.map((r) => r.id));
  const seq = zaehlerNachziehen(akte.records, akte.sequences) as Zaehler;
  const umbenannt: Umbenannt[] = [];
  akte.records = akte.records.map((r) => {
    if (!gesehen.has(r.id)) { gesehen.add(r.id); return r; }
    let neu = "";
    if (istArt(r.recordType)) {
      const praefix = recordTypeDefinitions[r.recordType].prefix; let n = seq[r.recordType] || 0;
      do { n++; neu = `${praefix}-${String(n).padStart(6, "0")}`; } while (belegt.has(neu));
      seq[r.recordType] = n;
    } else { let n = 1; do { n++; neu = `${r.id}-${n}`; } while (belegt.has(neu)); }
    belegt.add(neu);
    umbenannt.push({ alt: r.id, neu, titel: String((r.data as { title?: unknown } | undefined)?.title || r.id) });
    return { ...r, id: neu };
  });
  if (umbenannt.length && akte.relations) {
    const dazu: V[] = [], relIds = new Set(akte.relations.map((v) => v.id));
    for (const u of umbenannt) for (const v of akte.relations) {
      if (v.fromId !== u.alt && v.toId !== u.alt) continue;
      let id = `${v.id}-${u.neu}`; while (relIds.has(id)) id += "x"; relIds.add(id);
      dazu.push({ ...v, id, fromId: v.fromId === u.alt ? u.neu : v.fromId, toId: v.toId === u.alt ? u.neu : v.toId });
    }
    akte.relations = [...akte.relations, ...dazu];
  }
  akte.sequences = seq;
  return umbenannt;
}
