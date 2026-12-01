// Claude-Kern · Werkzeuge (Stufe K1): was Claude bei der App anfragen darf. Die App führt sie aus, nicht Claude.
// K1 kennt nur lesende Werkzeuge. Eine Liste, eine Stelle: was hier nicht steht, kann Claude nicht aufrufen, und was nicht
// in LESEND steht, führt der Lauf ohne ausdrückliche Bestätigung nicht aus (Zusicherung 1 des Plans).
import type Anthropic from "@anthropic-ai/sdk";

export type WerkzeugName = "suchen" | "unterlage_lesen" | "uebersicht";

const schema = (properties: Record<string, unknown>, required: string[]) => ({ type: "object" as const, properties, required, additionalProperties: false });

/** Reihenfolge und Wortlaut sind fest: die Liste steht am Anfang jeder Anfrage und muss im Gespräch gleich bleiben. */
export const WERKZEUGE: Anthropic.Beta.BetaTool[] = [
  {
    name: "suchen",
    description: "Sucht in der Akte des Nutzers nach Unterlagen und Einträgen (Personen, Vorgänge, Fristen, Verträge). Rufe es auf, sobald du etwas aus der Akte brauchst und die Kennung der Unterlage noch nicht kennst. Die Suche versteht Alltagswörter, Monate und Datumsangaben; wenige treffende Wörter finden mehr als ein ganzer Satz. Unterlagen kommen mit einer Kennung wie U3 zurück, die du an unterlage_lesen gibst.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ frage: { type: "string", description: "Suchwörter, zum Beispiel „Kfz Versicherung Beitrag 2027“." } }, ["frage"]),
  },
  {
    name: "unterlage_lesen",
    description: "Gibt den geprüften Text einer Unterlage zurück. Rufe es auf, wenn du den Inhalt brauchst und die Kennung aus suchen oder uebersicht kennst. Die App prüft die Unterlage vorher; was eine Warnung trägt, ungeprüft ist oder der Nutzer nicht freigibt, kommt als „gesperrt“ mit dem Grund zurück.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennung: { type: "string", description: "Kennung der Unterlage, zum Beispiel U3." } }, ["kennung"]),
  },
  {
    name: "uebersicht",
    description: "Gibt einen Überblick über die Akte: Personen, Bereiche mit Zahl der Unterlagen, laufende Vorgänge und offene Fristen. Rufe es auf, wenn du wissen musst, was es in der Akte gibt, bevor du suchst.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({}, []),
  },
];

/** Werkzeuge, die nur lesen. In K1 sind das alle. */
export const LESEND: ReadonlySet<string> = new Set<WerkzeugName>(["suchen", "unterlage_lesen", "uebersicht"]);
export const istWerkzeug = (name: string): name is WerkzeugName => WERKZEUGE.some((w) => w.name === name);

export type Eingabe = { suchen: { frage: string }; unterlage_lesen: { kennung: string }; uebersicht: Record<string, never> };

const FRAGE_MAX = 300;
/** Prüft die Eingabe eines Werkzeug-Aufrufs gegen das Schema. Mit „eager_input_streaming“ prüft der Server sie nicht mehr;
 *  eine abgeschnittene oder fremde Eingabe darf kein Werkzeug auslösen. */
export function eingabePruefen<N extends WerkzeugName>(name: N, roh: unknown): { ok: true; wert: Eingabe[N] } | { ok: false } {
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return { ok: false };
  const o = roh as Record<string, unknown>, felder = Object.keys(o);
  const nur = (...erlaubt: string[]) => felder.length === erlaubt.length && erlaubt.every((f) => f in o);
  if (name === "suchen") {
    if (!nur("frage") || typeof o.frage !== "string" || !o.frage.trim() || o.frage.length > FRAGE_MAX) return { ok: false };
    return { ok: true, wert: { frage: o.frage.trim() } as Eingabe[N] };
  }
  if (name === "unterlage_lesen") {
    if (!nur("kennung") || typeof o.kennung !== "string" || !/^U\d{1,5}$/.test(o.kennung.trim())) return { ok: false };
    return { ok: true, wert: { kennung: o.kennung.trim() } as Eingabe[N] };
  }
  if (name === "uebersicht") return nur() ? { ok: true, wert: {} as Eingabe[N] } : { ok: false };
  return { ok: false };
}
