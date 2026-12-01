// Claude-Kern · Werkzeuge (Stufen K1, K2, K3 und V1): was Claude bei der App anfragen darf. Die App führt sie aus, nicht Claude.
// Eine Liste, eine Stelle: was hier nicht steht, kann Claude nicht aufrufen. LESEND führt der Lauf aus. VORSCHLAG führt er
// NICHT aus: daraus wird eine Karte, und erst der Tipp des Nutzers auf „Bestätigen“ ändert etwas (Zusicherung 1 des Plans).
import type Anthropic from "@anthropic-ai/sdk";

export type LeseName = "suchen" | "unterlage_lesen" | "uebersicht" | "post_nachsehen" | "mail_suchen" | "mail_lesen";
export type VorschlagName = "termin_vorschlagen" | "notiz_vorschlagen" | "einordnen_vorschlagen" | "post_vorschlagen" | "mail_vorschlagen"
  | "oeffnen_vorschlagen" | "mail_verschieben_vorschlagen" | "mail_ablegen_vorschlagen" | "mail_markieren_vorschlagen" | "entfernen_vorschlagen"
  | "mail_senden_vorschlagen" | "mail_papierkorb_vorschlagen";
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
  {
    name: "post_nachsehen",
    description: "Zeigt, was im Eingang der Akte wartet: Dateien und E-Mails, die hereingekommen und noch nicht abgelegt sind, je mit einer Kennung wie P2, Absender, Betreff, Datum, dem Bereich, den die App vermutet, und einem kurzen Auszug. Nennt auch, wie viele Übergaben anderer Apps noch nicht abgeholt sind, und die Bereiche der Akte. Rufe es auf, wenn die Person nach ihrer Post oder dem Eingang fragt („Gibt es Post?“).",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({}, []),
  },
  {
    name: "mail_suchen",
    description: "Sucht im Postfach der App (nur wo eines eingerichtet ist) nach E-Mails der letzten Tage: Absender und Betreff. Treffer kommen mit einer Kennung wie M3 zurück, die du an mail_lesen gibst. Mit leerer Frage kommen die neuesten Mails. Gibt es kein Postfach oder ist das Internet der App aus, steht das im Ergebnis.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ frage: { type: "string", description: "Wörter aus Absender oder Betreff, zum Beispiel „Hausverwaltung Termin“; leer für die neuesten." }, tage: { type: "integer", description: "Wie viele Tage zurück gesucht wird, 1 bis 365. Üblich: 30." } }, ["frage", "tage"]),
  },
  {
    name: "mail_lesen",
    description: "Gibt den Text einer E-Mail aus dem Postfach zurück (Absender, Datum, Betreff, Text, Namen der Anhänge). Rufe es auf, wenn du den Inhalt brauchst und die Kennung aus mail_suchen kennst. Die Mail gilt danach nicht als gelesen.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennung: { type: "string", description: "Kennung der Mail, zum Beispiel M3." } }, ["kennung"]),
  },
  {
    name: "post_vorschlagen",
    description: "Schlägt für einen Eingang aus post_nachsehen vor, was damit geschehen soll: ablegen (in einen Bereich der Akte, auf Wunsch mit Person und Frist) oder aussortieren (Werbung, Newsletter, Erledigtes; die Datei wird nicht gelöscht, nur nicht abgelegt). Die App zeigt den Vorschlag als Karte; erst wenn die Person bestätigt, geschieht es. Soll etwas liegen bleiben, mach keinen Vorschlag. Nimm nur Bereiche, die post_nachsehen oder uebersicht nennt, und eine Frist nur, wenn sie im Eingang steht.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({
      kennung: { type: "string", description: "Kennung des Eingangs, zum Beispiel P2." },
      was: { type: "string", enum: ["ablegen", "aussortieren"], description: "ablegen: als Unterlage in die Akte. aussortieren: nicht ablegen." },
      bereich: { type: "string", description: "Bereich der Akte beim Ablegen, genau wie genannt; leer beim Aussortieren." },
      person: { type: "string", description: "Wen die Unterlage betrifft (Name einer Person aus der Akte), oder leer." },
      frist_titel: { type: "string", description: "Was bis zur Frist zu tun ist, zum Beispiel „Rechnung bezahlen“, oder leer." },
      frist_datum: { type: "string", description: "Tag der Frist als JJJJ-MM-TT, oder leer. Nur zusammen mit frist_titel." },
    }, ["kennung", "was", "bereich", "person", "frist_titel", "frist_datum"]),
  },
  {
    name: "mail_vorschlagen",
    description: "Schlägt den Entwurf einer E-Mail vor. Die App zeigt ihn als Karte; bestätigt die Person, öffnet die App das Schreibfenster mit dem Entwurf. Gesendet wird nur von der Person selbst, mit ihrem eigenen Tipp dort. Rufe es auf, wenn die Person eine E-Mail schreiben oder auf eine antworten möchte. Schreibe den Text vollständig aus, mit Anrede und Gruß. Bei einer Antwort gib die Kennung der Mail an; dann darf „an“ leer bleiben und die App setzt den Absender der Mail ein.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({
      an: { type: "string", description: "Adresse des Empfängers, mehrere mit Komma getrennt, oder leer (bei einer Antwort oder wenn die Person sie selbst einträgt)." },
      betreff: { type: "string", description: "Betreff der E-Mail." },
      text: { type: "string", description: "Der ganze Text der E-Mail." },
      kennung: { type: "string", description: "Kennung der Mail, auf die geantwortet wird (zum Beispiel M3), oder leer." },
      anlage: { type: "string", description: "Kennung einer Unterlage der Akte, die als Anlage mitgehen soll (zum Beispiel U3), oder leer. Die App hängt die Datei selbst an." },
    }, ["an", "betreff", "text", "kennung", "anlage"]),
  },
  // ── Ab hier: Werkzeuge der Liste zum Abhaken (Klaus 01.12.2026). Neue kommen ausgeschaltet dazu und stehen am Ende. ──
  {
    name: "oeffnen_vorschlagen",
    description: "Schlägt vor, eine Unterlage der Akte in Workflow PDF zu öffnen (dort kann die Person markieren, ausfüllen, unterschreiben). Die App zeigt den Vorschlag als Karte; erst nach dem Tipp der Person springt sie dorthin. Rufe es auf, wenn die Person an einer PDF-Unterlage arbeiten möchte.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennung: { type: "string", description: "Kennung der Unterlage, zum Beispiel U3." }, ziel: { type: "string", enum: ["workflow_pdf"], description: "Wo die Unterlage geöffnet wird." } }, ["kennung", "ziel"]),
  },
  {
    name: "mail_verschieben_vorschlagen",
    description: "Schlägt vor, E-Mails aus mail_suchen in einen Ordner des Postfachs zu verschieben. Die App zeigt den Vorschlag als Karte; verschoben wird erst, wenn die Person bestätigt. Nimm nur einen Ordner, den es im Postfach schon gibt (zum Beispiel Archiv, Spam oder einen eigenen Ordner der Person); die App sagt dir, wenn es ihn nicht gibt. Höchstens 20 Mails je Aufruf.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennungen: { type: "array", items: { type: "string" }, description: "Kennungen der Mails, zum Beispiel [\"M2\", \"M5\"]." }, ordner: { type: "string", description: "Name des Ordners, wie er im Postfach heißt." } }, ["kennungen", "ordner"]),
  },
  {
    name: "mail_ablegen_vorschlagen",
    description: "Schlägt vor, E-Mails aus mail_suchen in die Akte zu geben: jede Mail kommt mit ihren Anhängen in den Eingang der Akte und kann dort abgelegt werden. Die App zeigt den Vorschlag als Karte; erst wenn die Person bestätigt, wird die Mail geholt. Im Postfach bleibt die Mail, wo sie ist. Höchstens 20 Mails je Aufruf.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennungen: { type: "array", items: { type: "string" }, description: "Kennungen der Mails, zum Beispiel [\"M2\"]." } }, ["kennungen"]),
  },
  {
    name: "mail_markieren_vorschlagen",
    description: "Setzt im geöffneten Postfach die Haken an E-Mails, die die Person löschen möchte. Gelöscht wird dadurch nichts: die Person sieht die markierten Mails durch und tippt selbst auf den Mülleimer. Rufe es nur auf, wenn die Person in ihrer Nachricht ausdrücklich verlangt, dass Mails gelöscht werden sollen, und nur für die Mails, die sie meint (zum Beispiel „alle Newsletter“). Höchstens 20 Mails je Aufruf.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennungen: { type: "array", items: { type: "string" }, description: "Kennungen der Mails, zum Beispiel [\"M2\", \"M5\"]." } }, ["kennungen"]),
  },
  {
    name: "entfernen_vorschlagen",
    description: "Schlägt vor, eine Unterlage aus der Akte zu nehmen (zum Beispiel die Kopie einer E-Mail, die nicht mehr gebraucht wird). Die App zeigt den Vorschlag als Karte; erst wenn die Person bestätigt, kommt die Unterlage zu „Aussortiert“ und lässt sich von dort zurückholen. Im Postfach ändert das nichts. Rufe es nur auf, wenn die Person in ihrer Nachricht ausdrücklich verlangt, dass etwas gelöscht oder aus der Akte genommen wird.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennung: { type: "string", description: "Kennung der Unterlage, zum Beispiel U3." } }, ["kennung"]),
  },
  {
    name: "mail_senden_vorschlagen",
    description: "Bittet die Person um ihr Ja, eine E-Mail zu senden. Die App zeigt Empfänger, Betreff und Text als Karte; gesendet wird erst und nur, wenn die Person an der Karte auf „Jetzt senden“ tippt. Rufe es auf, wenn die Person ausdrücklich möchte, dass du eine E-Mail für sie sendest. Schreibe den Text vollständig und ohne eckige Klammern mit Lücken; was du nicht weißt, fragst du vorher nach.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({
      an: { type: "string", description: "Adresse des Empfängers, mehrere mit Komma getrennt; leer nur bei einer Antwort (dann setzt die App den Absender der Mail ein)." },
      betreff: { type: "string", description: "Betreff der E-Mail." },
      text: { type: "string", description: "Der ganze Text der E-Mail." },
      kennung: { type: "string", description: "Kennung der Mail, auf die geantwortet wird (zum Beispiel M3), oder leer." },
      anlage: { type: "string", description: "Kennung einer Unterlage der Akte als Anlage (zum Beispiel U3), oder leer." },
    }, ["an", "betreff", "text", "kennung", "anlage"]),
  },
  {
    name: "mail_papierkorb_vorschlagen",
    description: "Bittet die Person um ihr Ja, E-Mails in den Papierkorb des Postfachs zu legen. Die App zeigt die Mails als Karte; verschoben wird erst und nur, wenn die Person an der Karte auf „In den Papierkorb“ tippt. Endgültig gelöscht wird nichts. Rufe es nur auf, wenn die Person in ihrer Nachricht ausdrücklich verlangt, dass Mails gelöscht werden, und nur für die Mails, die sie meint. Höchstens 20 Mails je Aufruf.",
    strict: true,
    eager_input_streaming: true,
    input_schema: schema({ kennungen: { type: "array", items: { type: "string" }, description: "Kennungen der Mails, zum Beispiel [\"M2\", \"M5\"]." } }, ["kennungen"]),
  },
];

/** Werkzeuge, die nur lesen. Nur diese führt der Lauf aus. */
export const LESEND: ReadonlySet<string> = new Set<LeseName>(["suchen", "unterlage_lesen", "uebersicht", "post_nachsehen", "mail_suchen", "mail_lesen"]);
/** Werkzeuge, aus denen eine Karte wird. Der Lauf führt sie nicht aus. */
export const VORSCHLAG: ReadonlySet<string> = new Set<VorschlagName>(["termin_vorschlagen", "notiz_vorschlagen", "einordnen_vorschlagen", "post_vorschlagen", "mail_vorschlagen",
  "oeffnen_vorschlagen", "mail_verschieben_vorschlagen", "mail_ablegen_vorschlagen", "mail_markieren_vorschlagen", "entfernen_vorschlagen", "mail_senden_vorschlagen", "mail_papierkorb_vorschlagen"]);
/** Werkzeuge, die die App nur annimmt, wenn die Person in ihrer eigenen Nachricht Löschen verlangt (nie aus einer Unterlage oder Mail heraus). */
export const NUR_AUF_ANWEISUNG: ReadonlySet<string> = new Set<VorschlagName>(["mail_markieren_vorschlagen", "mail_papierkorb_vorschlagen", "entfernen_vorschlagen"]);
/** Verlangt die Person in ihrer Nachricht, dass etwas gelöscht oder weggenommen wird? */
export const verlangtLoeschen = (frage: string) => /l(?:ö|oe)sch|papierkorb|m(?:ü|ue)lleimer|entfern|wegwerf|aussortier|wegmachen|weg\s+(?:damit|mit)|aus\s+der\s+akte\s+(?:nehmen|raus)|rausnehmen|rauswerfen/i.test(frage);

// ── Werkzeugliste zum Abhaken (Klaus 01.12.2026: „eine nicht aktivierte Werkzeugliste, die aktiviert wird, je nach Bedarf“) ──
// Die Liste gehört der App, nicht einem Anbieter. Was es vor dem 01.12.2026 gab, ist ab Werk an; jedes neue Werkzeug kommt
// ausgeschaltet dazu. „go“: zwei Stufen – Haken hier und der Tipp auf den Knopf der Karte je Tat.
export type WerkzeugGruppe = "lesen" | "vorschlagen" | "bedarf" | "go";
export type WerkzeugEintrag = { name: WerkzeugName; gruppe: WerkzeugGruppe; titel: string; abWerk: boolean };
export const WERKZEUG_LISTE: readonly WerkzeugEintrag[] = [
  { name: "suchen", gruppe: "lesen", titel: "In der Akte suchen", abWerk: true },
  { name: "unterlage_lesen", gruppe: "lesen", titel: "Unterlage lesen", abWerk: true },
  { name: "uebersicht", gruppe: "lesen", titel: "Überblick über die Akte", abWerk: true },
  { name: "post_nachsehen", gruppe: "lesen", titel: "Eingang ansehen („Gibt es Post?“)", abWerk: true },
  { name: "mail_suchen", gruppe: "lesen", titel: "Im Postfach suchen", abWerk: true },
  { name: "mail_lesen", gruppe: "lesen", titel: "Mail lesen", abWerk: true },
  { name: "termin_vorschlagen", gruppe: "vorschlagen", titel: "Frist oder Aufgabe eintragen", abWerk: true },
  { name: "notiz_vorschlagen", gruppe: "vorschlagen", titel: "Notiz ins Tagebuch", abWerk: true },
  { name: "einordnen_vorschlagen", gruppe: "vorschlagen", titel: "Unterlage einordnen", abWerk: true },
  { name: "post_vorschlagen", gruppe: "vorschlagen", titel: "Eingang ablegen oder aussortieren", abWerk: true },
  { name: "mail_vorschlagen", gruppe: "vorschlagen", titel: "E-Mail entwerfen", abWerk: true },
  { name: "oeffnen_vorschlagen", gruppe: "bedarf", titel: "In Workflow PDF öffnen", abWerk: false },
  { name: "mail_verschieben_vorschlagen", gruppe: "bedarf", titel: "Mails verschieben", abWerk: false },
  { name: "mail_ablegen_vorschlagen", gruppe: "bedarf", titel: "Mail in die Akte geben", abWerk: false },
  { name: "mail_markieren_vorschlagen", gruppe: "bedarf", titel: "Mails zum Löschen markieren", abWerk: false },
  { name: "entfernen_vorschlagen", gruppe: "bedarf", titel: "Aus der Akte nehmen", abWerk: false },
  { name: "mail_senden_vorschlagen", gruppe: "go", titel: "E-Mail senden", abWerk: false },
  { name: "mail_papierkorb_vorschlagen", gruppe: "go", titel: "Mails in den Papierkorb legen", abWerk: false },
];
/** Die Haken des Nutzers: Name → an/aus. Was nicht genannt ist, gilt wie ab Werk; unbekannte Namen zählen nicht. */
export type WerkzeugWahl = Record<string, boolean>;
export const istAn = (name: string, wahl: WerkzeugWahl | null | undefined) => {
  const e = WERKZEUG_LISTE.find((w) => w.name === name);
  if (!e) return false;
  const v = wahl ? wahl[name] : undefined;
  return typeof v === "boolean" ? v : e.abWerk;
};
/** Die Werkzeuge, die an die KI gehen: in der festen Reihenfolge der Liste, nur die eingeschalteten. Kann nur kürzen, nie erweitern. */
export const aktiveWerkzeuge = (wahl: WerkzeugWahl | null | undefined): Anthropic.Beta.BetaTool[] => WERKZEUGE.filter((w) => istAn(w.name, wahl));
/** Namen der ausgeschalteten Werkzeuge (für die Lage zur Frage: die KI soll sagen können, was sich einschalten lässt). */
export const ausgeschaltet = (wahl: WerkzeugWahl | null | undefined): WerkzeugName[] => WERKZEUG_LISTE.filter((w) => !istAn(w.name, wahl)).map((w) => w.name);
export const istLesend = (name: string): name is LeseName => LESEND.has(name);
export const istVorschlag = (name: string): name is VorschlagName => VORSCHLAG.has(name);
export const istWerkzeug = (name: string): name is WerkzeugName => WERKZEUGE.some((w) => w.name === name);

export type Eingabe = {
  suchen: { frage: string }; unterlage_lesen: { kennung: string }; uebersicht: Record<string, never>;
  termin_vorschlagen: { art: "frist" | "aufgabe"; titel: string; datum: string; uhrzeit: string; kennung: string };
  notiz_vorschlagen: { text: string };
  einordnen_vorschlagen: { kennung: string; bereich: string };
  post_nachsehen: Record<string, never>;
  mail_suchen: { frage: string; tage: number };
  mail_lesen: { kennung: string };
  post_vorschlagen: { kennung: string; was: "ablegen" | "aussortieren"; bereich: string; person: string; frist_titel: string; frist_datum: string };
  mail_vorschlagen: { an: string; betreff: string; text: string; kennung: string; anlage: string };
  oeffnen_vorschlagen: { kennung: string; ziel: "workflow_pdf" };
  mail_verschieben_vorschlagen: { kennungen: string[]; ordner: string };
  mail_ablegen_vorschlagen: { kennungen: string[] };
  mail_markieren_vorschlagen: { kennungen: string[] };
  entfernen_vorschlagen: { kennung: string };
  mail_senden_vorschlagen: { an: string; betreff: string; text: string; kennung: string; anlage: string };
  mail_papierkorb_vorschlagen: { kennungen: string[] };
};
/** Höchstens so viele Mails in einem Vorschlag (verschieben, in die Akte geben, markieren, Papierkorb). */
export const MAX_MAILS_JE_VORSCHLAG = 20;
export const ORDNER_MAX = 120;

const FRAGE_MAX = 300;
export const TITEL_MAX = 160, NOTIZ_MAX = 4000, BEREICH_MAX = 100, MAIL_TEXT_MAX = 8000, BETREFF_MAX = 200, AN_MAX = 400, TAGE_MAX = 365;
const KENNUNG = /^U\d{1,5}$/, POST_KENNUNG = /^P\d{1,5}$/, MAIL_KENNUNG = /^M\d{1,5}$/;
/** Eine oder mehrere Adressen, mit Komma getrennt. Geprüft wird nur die Form; ob es die Adresse gibt, weiß die App nicht. */
export const istAdressen = (s: string) => s.split(/[,;]/).map((t) => t.trim()).filter(Boolean).every((t) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(t));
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
  if (name === "uebersicht" || name === "post_nachsehen") return nur() ? { ok: true, wert: {} as Eingabe[N] } : { ok: false };
  if (name === "mail_suchen") {
    if (!nur("frage", "tage") || typeof o.frage !== "string" || o.frage.length > FRAGE_MAX || typeof o.tage !== "number" || !Number.isInteger(o.tage) || o.tage < 1 || o.tage > TAGE_MAX) return { ok: false };
    return { ok: true, wert: { frage: o.frage.trim(), tage: o.tage } as Eingabe[N] };
  }
  if (name === "mail_lesen") {
    if (!nur("kennung") || typeof o.kennung !== "string" || !MAIL_KENNUNG.test(o.kennung.trim())) return { ok: false };
    return { ok: true, wert: { kennung: o.kennung.trim() } as Eingabe[N] };
  }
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
  if (name === "post_vorschlagen") {
    if (!nur("kennung", "was", "bereich", "person", "frist_titel", "frist_datum")) return { ok: false };
    const kennung = str("kennung"), was = str("was"), bereich = str("bereich"), person = str("person"), frist_titel = str("frist_titel"), frist_datum = str("frist_datum");
    if (!kennung || !POST_KENNUNG.test(kennung) || (was !== "ablegen" && was !== "aussortieren") || bereich === null || person === null || frist_titel === null || frist_datum === null) return { ok: false };
    const einzeilig = (t: string, max: number) => t.length <= max && !/[\n\r]/.test(t);
    if (!einzeilig(bereich, BEREICH_MAX) || !einzeilig(person, TITEL_MAX) || !einzeilig(frist_titel, TITEL_MAX)) return { ok: false };
    // Ablegen braucht einen Bereich; eine Frist braucht Titel UND einen Tag, den es gibt. Aussortieren trägt nichts davon.
    if (was === "ablegen" ? !bereich || Boolean(frist_titel) !== Boolean(frist_datum) || (frist_datum !== "" && !istTag(frist_datum)) : Boolean(bereich || person || frist_titel || frist_datum)) return { ok: false };
    return { ok: true, wert: { kennung, was, bereich, person, frist_titel, frist_datum } as Eingabe[N] };
  }
  if (name === "mail_vorschlagen" || name === "mail_senden_vorschlagen") {
    // „anlage“ kam am 01.12.2026 dazu; ein Aufruf ohne das Feld (ältere Fassung der Liste in einem laufenden Gespräch) gilt wie leer.
    if (!nur("an", "betreff", "text", "kennung", "anlage") && !(name === "mail_vorschlagen" && nur("an", "betreff", "text", "kennung"))) return { ok: false };
    const an = str("an"), betreff = str("betreff"), text = str("text"), kennung = str("kennung"), anlage = "anlage" in o ? str("anlage") : "";
    if (an === null || an.length > AN_MAX || /[\n\r]/.test(an) || !betreff || betreff.length > BETREFF_MAX || /[\n\r]/.test(betreff) || !text || text.length > MAIL_TEXT_MAX) return { ok: false };
    if (kennung === null || (kennung && !MAIL_KENNUNG.test(kennung)) || anlage === null || (anlage && !KENNUNG.test(anlage))) return { ok: false };
    // Senden braucht einen Empfänger: eine Adresse oder die Mail, auf die geantwortet wird (dann setzt die App den Absender ein).
    if (name === "mail_senden_vorschlagen" && !an && !kennung) return { ok: false };
    return { ok: true, wert: { an, betreff, text, kennung, anlage } as Eingabe[N] };
  }
  if (name === "oeffnen_vorschlagen") {
    const kennung = str("kennung");
    if (!nur("kennung", "ziel") || !kennung || !KENNUNG.test(kennung) || o.ziel !== "workflow_pdf") return { ok: false };
    return { ok: true, wert: { kennung, ziel: "workflow_pdf" } as Eingabe[N] };
  }
  if (name === "entfernen_vorschlagen") {
    const kennung = str("kennung");
    if (!nur("kennung") || !kennung || !KENNUNG.test(kennung)) return { ok: false };
    return { ok: true, wert: { kennung } as Eingabe[N] };
  }
  if (name === "mail_verschieben_vorschlagen" || name === "mail_ablegen_vorschlagen" || name === "mail_markieren_vorschlagen" || name === "mail_papierkorb_vorschlagen") {
    const mitOrdner = name === "mail_verschieben_vorschlagen";
    if (!(mitOrdner ? nur("kennungen", "ordner") : nur("kennungen")) || !Array.isArray(o.kennungen)) return { ok: false };
    const kennungen = (o.kennungen as unknown[]).map((k) => (typeof k === "string" ? k.trim() : ""));
    if (!kennungen.length || kennungen.length > MAX_MAILS_JE_VORSCHLAG || kennungen.some((k) => !MAIL_KENNUNG.test(k)) || new Set(kennungen).size !== kennungen.length) return { ok: false };
    if (!mitOrdner) return { ok: true, wert: { kennungen } as Eingabe[N] };
    const ordner = str("ordner");
    if (!ordner || ordner.length > ORDNER_MAX || /[\n\r]/.test(ordner)) return { ok: false };
    return { ok: true, wert: { kennungen, ordner } as Eingabe[N] };
  }
  return { ok: false };
}
