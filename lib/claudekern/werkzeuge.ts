// Claude-Kern · Werkzeuge (Stufen K1 und K2): was Claude bei der App anfragen darf. Die App führt sie aus, nicht Claude.
// Eine Liste, eine Stelle: was hier nicht steht, kann Claude nicht aufrufen. LESEND führt der Lauf aus. VORSCHLAG führt er
// NICHT aus: daraus wird eine Karte, und erst der Tipp des Nutzers auf „Bestätigen“ ändert etwas (Zusicherung 1 des Plans).
import type Anthropic from "@anthropic-ai/sdk";

export type LeseName = "suchen" | "unterlage_lesen" | "uebersicht";
export type VorschlagName = "termin_vorschlagen" | "notiz_vorschlagen" | "einordnen_vorschlagen";
export type WerkzeugName = LeseName | VorschlagName;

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
  {
    name: "termin_vorschlagen",
    description: "Schlägt der Person einen Eintrag im Kalender der Akte vor: eine Frist (etwas muss bis zu einem Tag geschehen, zum Beispiel zahlen oder widersprechen) oder eine Aufgabe mit Tag. Die App zeigt den Vorschlag als Karte; eingetragen wird erst, wenn die Person ihn bestätigt. Rufe es auf, wenn die Person einen Termin oder eine Erinnerung möchte oder du in einer Unterlage eine Frist gefunden hast und sie danach gefragt hat. Nimm das Datum aus der Unterlage oder aus der Frage; rate keins.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({
      art: { type: "string", enum: ["frist", "aufgabe"], description: "frist: muss bis zu diesem Tag erledigt sein. aufgabe: an diesem Tag daran denken." },
      titel: { type: "string", description: "Kurze Bezeichnung, zum Beispiel „Nachzahlung Nebenkosten überweisen“." },
      datum: { type: "string", description: "Tag als JJJJ-MM-TT." },
      uhrzeit: { type: "string", description: "Uhrzeit als HH:MM oder leer, wenn keine genannt ist." },
      kennung: { type: "string", description: "Kennung der Unterlage, zu der der Eintrag gehört (zum Beispiel U3), oder leer." },
    }, ["art", "titel", "datum", "uhrzeit", "kennung"]),
  },
  {
    name: "notiz_vorschlagen",
    description: "Schlägt der Person eine Notiz für das Tagebuch der Akte vor. Die App zeigt den Text als Karte; gespeichert wird erst, wenn die Person bestätigt. Rufe es auf, wenn die Person etwas festhalten möchte.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ text: { type: "string", description: "Der Text der Notiz, vollständig ausgeschrieben." } }, ["text"]),
  },
  {
    name: "einordnen_vorschlagen",
    description: "Schlägt vor, eine Unterlage in einen anderen Bereich der Akte zu legen. Die App zeigt den Vorschlag als Karte; geändert wird erst, wenn die Person bestätigt. Nimm nur Bereiche, die uebersicht nennt.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennung: { type: "string", description: "Kennung der Unterlage, zum Beispiel U3." }, bereich: { type: "string", description: "Name des Bereichs, genau wie in uebersicht." } }, ["kennung", "bereich"]),
  },
];

/** Werkzeuge, die nur lesen. Nur diese führt der Lauf aus. */
export const LESEND: ReadonlySet<string> = new Set<LeseName>(["suchen", "unterlage_lesen", "uebersicht"]);
/** Werkzeuge, aus denen eine Karte wird. Der Lauf führt sie nicht aus. */
export const VORSCHLAG: ReadonlySet<string> = new Set<VorschlagName>(["termin_vorschlagen", "notiz_vorschlagen", "einordnen_vorschlagen"]);
export const istLesend = (name: string): name is LeseName => LESEND.has(name);
export const istVorschlag = (name: string): name is VorschlagName => VORSCHLAG.has(name);
export const istWerkzeug = (name: string): name is WerkzeugName => WERKZEUGE.some((w) => w.name === name);

export type Eingabe = {
  suchen: { frage: string }; unterlage_lesen: { kennung: string }; uebersicht: Record<string, never>;
  termin_vorschlagen: { art: "frist" | "aufgabe"; titel: string; datum: string; uhrzeit: string; kennung: string };
  notiz_vorschlagen: { text: string };
  einordnen_vorschlagen: { kennung: string; bereich: string };
};

const FRAGE_MAX = 300;
export const TITEL_MAX = 160, NOTIZ_MAX = 4000, BEREICH_MAX = 100;
const KENNUNG = /^U\d{1,5}$/;
/** Ein Tag, den es gibt (kein 31.02.), zwischen 2000 und 2100. */
export function istTag(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return false;
  const j = Number(m[1]), mo = Number(m[2]), t = Number(m[3]);
  if (j < 2000 || j > 2100) return false;
  const d = new Date(Date.UTC(j, mo - 1, t));
  return d.getUTCFullYear() === j && d.getUTCMonth() === mo - 1 && d.getUTCDate() === t;
}
const istUhr = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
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
    if (!nur("kennung") || typeof o.kennung !== "string" || !KENNUNG.test(o.kennung.trim())) return { ok: false };
    return { ok: true, wert: { kennung: o.kennung.trim() } as Eingabe[N] };
  }
  if (name === "uebersicht") return nur() ? { ok: true, wert: {} as Eingabe[N] } : { ok: false };
  const str = (f: string) => (typeof o[f] === "string" ? (o[f] as string).trim() : null);
  if (name === "termin_vorschlagen") {
    if (!nur("art", "titel", "datum", "uhrzeit", "kennung")) return { ok: false };
    const art = str("art"), titel = str("titel"), datum = str("datum"), uhrzeit = str("uhrzeit"), kennung = str("kennung");
    if ((art !== "frist" && art !== "aufgabe") || !titel || titel.length > TITEL_MAX || /[\n\r]/.test(titel) || !datum || !istTag(datum)) return { ok: false };
    if (uhrzeit === null || (uhrzeit && !istUhr(uhrzeit)) || kennung === null || (kennung && !KENNUNG.test(kennung))) return { ok: false };
    return { ok: true, wert: { art, titel, datum, uhrzeit, kennung } as Eingabe[N] };
  }
  if (name === "notiz_vorschlagen") {
    const text = str("text");
    if (!nur("text") || !text || text.length > NOTIZ_MAX) return { ok: false };
    return { ok: true, wert: { text } as Eingabe[N] };
  }
  if (name === "einordnen_vorschlagen") {
    const kennung = str("kennung"), bereich = str("bereich");
    if (!nur("kennung", "bereich") || !kennung || !KENNUNG.test(kennung) || !bereich || bereich.length > BEREICH_MAX || /[\n\r]/.test(bereich)) return { ok: false };
    return { ok: true, wert: { kennung, bereich } as Eingabe[N] };
  }
  return { ok: false };
}
