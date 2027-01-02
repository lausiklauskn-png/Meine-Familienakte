// Kalender-Kern (Klaus 2026-11-05): Fristen und Aufgaben mit eingeschalteter Erinnerung in einen Kalender eigener Wahl.
// Rein und ohne Netz: aus einem Datensatz wird ein Kalendereintrag (stabile Kennung, Erinnerungen in Minuten), daraus eine
// .ics-Datei oder die Nutzlast für Google, Microsoft oder den Android-Gerätekalender. Die Zuordnung (welcher Eintrag in
// welchem Kalender) steht am Datensatz im Register und reist mit dem Backup. Hinaus gehen Titel, Zeit und Erinnerung;
// Notizen nie. Gesundheitsfristen gehen mit ihrem echten Titel (Klaus 2026-11-05: „ich muss ja irgendwo eintragen“);
// ein neutraler Titel („Frist“) bleibt als ausdrückliche Wahl (opt.geschuetzt) möglich, wird aber nicht mehr selbst gesetzt.
import { datumText } from "./datum-format.ts";
import { erkanntStand } from "./fristen-sicher.ts";
import { ALT, eigeneNummer, herkunftSatz, kalenderApp } from "./kalender-geraet.ts";
import { eigeneKennung, uidVon } from "./kennungen.ts";
import type { FamilyRecordUnion, FamilyRelation } from "./family-data-model";
import { isSensitiveHealthText } from "./family-privacy.ts";

export const KALENDER_VERSION = 1 as const;

export type KalenderAnbieter = "geraet" | "google" | "microsoft" | "ics";
export const kalenderAnbieterNamen: Record<KalenderAnbieter, string> = {
  geraet: "Kalender auf diesem Gerät",
  google: "Google Kalender",
  microsoft: "Microsoft Outlook",
  ics: "Kalenderdatei (.ics)",
};

/** Erinnerungs-Chips wie in der Vorschau. */
/**
 * Erinnerung (Klaus 2026-11-05: „die Erinnerung ist das Wichtige“): beliebig viele Tage vorher, 1 bis 28 (Googles Grenze),
 * je um die Uhrzeit des Termins (ohne Uhrzeit 9 Uhr), dazu „am Tag, 9 Uhr“. Mehrere zugleich möglich, wie im Kalender üblich.
 * Gespeichert als „<n>d“ bzw. „tag9“; ältere Einträge („7d“, „1d“) bleiben damit gültig.
 */
export type ErinnerungsWahl = "tag9" | `${number}d` | `${number}m` | `@${string}`;
/** Eigene Erinnerungszeit (Klaus 2026-11-05: „eine halbe Stunde später, Mittag“): „@JJJJ-MM-TTTHH:MM“ Ortszeit. */
export function erinnerungsZeitpunkt(w: string): { datum: string; uhrzeit: string } | null {
  const m = /^@(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/.exec(w);
  return m ? { datum: m[1], uhrzeit: `${m[2]}:${m[3]}` } : null;
}
/** Kurzfristige Erinnerungen (Klaus 2026-11-05, „erinnere mich heute um 20 Uhr“): zur Uhrzeit oder Minuten vorher. */
export const KURZ_ERINNERUNGEN: ErinnerungsWahl[] = ["60m", "15m", "0m"];
export const MAX_TAGE_VORHER = 28;
/** Schnellwahl als Chips; jede andere Zahl über „weitere Tage vorher“. */
export const ALLE_ERINNERUNGEN: ErinnerungsWahl[] = ["7d", "2d", "1d", "tag9"];
export const ERINNERUNG_VORGABE: ErinnerungsWahl[] = ["7d", "1d"];
export function erinnerungsTage(w: string): number | null {
  const m = /^([1-9]\d?)d$/.exec(w);
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= MAX_TAGE_VORHER ? n : null;
}
/** Erinnerungsdatum aus dem Formular („JJJJ-MM-TT“ oder „JJJJ-MM-TTTHH:MM“) als eigene Erinnerungszeit; ohne Uhrzeit 9 Uhr. */
export function erinnerungAusDatum(wert: string | null | undefined): ErinnerungsWahl | null {
  const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/.exec(String(wert || ""));
  if (!m) return null;
  const w = `@${m[1]}T${m[2] && /^([01]\d|2[0-3]):[0-5]\d$/.test(m[2]) ? m[2] : "09:00"}`;
  return erinnerungsZeitpunkt(w) ? (w as ErinnerungsWahl) : null;
}
/** Ganze Tage zwischen zwei Daten (JJJJ-MM-TT), b minus a. */
export function tageZwischen(a: string, b: string) {
  const t = (d: string) => { const [j, m, x] = d.slice(0, 10).split("-").map(Number); return Date.UTC(j, m - 1, x); };
  return Math.round((t(b) - t(a)) / 86400000);
}
/** Termin verschoben (U7): eigene Erinnerungszeiten („@…“) ziehen um dieselbe Zahl Tage mit; „vorher“-Wahlen ohnehin. */
export function erinnerungenVerschieben(liste: ErinnerungsWahl[], tage: number): ErinnerungsWahl[] {
  if (!tage) return liste;
  return liste.map((w) => {
    const z = erinnerungsZeitpunkt(w); if (!z) return w;
    const [j, m, t] = z.datum.split("-").map(Number); const d = new Date(Date.UTC(j, m - 1, t + tage));
    return `@${d.toISOString().slice(0, 10)}T${z.uhrzeit}` as ErinnerungsWahl;
  });
}
/** „<n>m“: 0 bis 1439 Minuten vor dem Termin. */
export function erinnerungsMinutenVorher(w: string): number | null {
  const m = /^(0|[1-9]\d{0,3})m$/.exec(w);
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n >= 0 && n < 1440 ? n : null;
}
/** Abstand zum Termin in Minuten; „am Tag, 9 Uhr“ hängt von der Uhrzeit ab und gibt null. */
function vorherMinuten(w: string) { const t = erinnerungsTage(w); return t !== null ? t * 1440 : erinnerungsMinutenVorher(w); }
export function istErinnerung(w: unknown): w is ErinnerungsWahl { return w === "tag9" || (typeof w === "string" && (vorherMinuten(w) !== null || erinnerungsZeitpunkt(w) !== null)); }
export function erinnerungsName(w: ErinnerungsWahl) {
  if (w === "tag9") return "am Tag, 9 Uhr";
  const z = erinnerungsZeitpunkt(w);
  if (z) { const [j, mo, t] = z.datum.split("-").map(Number); return `${datumText(new Date(j, mo - 1, t), { weekday: "short", day: "2-digit", month: "2-digit" })}, ${z.uhrzeit} Uhr`; }
  const min = erinnerungsMinutenVorher(w);
  if (min !== null) return min === 0 ? "zur Uhrzeit" : min % 60 === 0 ? `${min / 60} Std. vorher` : `${min} Min. vorher`;
  const n = erinnerungsTage(w) || 0;
  return n === 7 ? "1 Woche vorher" : n === 14 ? "2 Wochen vorher" : n === 1 ? "1 Tag vorher" : `${n} Tage vorher`;
}
/** Sortiert: früheste zuerst, „am Tag“ zuletzt; doppelte und ungültige fallen weg. */
export function erinnerungenOrdnen(liste: unknown[]): ErinnerungsWahl[] {
  return [...new Set(liste.filter(istErinnerung))].sort((a, b) => (vorherMinuten(b) ?? -1) - (vorherMinuten(a) ?? -1));
}

/** Ohne Uhrzeit steht eine Frist um 9 Uhr im Kalender, 30 Minuten lang. So gilt jede Erinnerung überall gleich (Google und
 * der Gerätekalender kennen bei ganztägigen Terminen keine Erinnerung „am Tag um 9 Uhr“). */
export const STANDARD_UHRZEIT = "09:00";
export const DAUER_MINUTEN = 30;
/** Google erlaubt höchstens 28 Tage und fünf Erinnerungen. */
export const MAX_ERINNERUNG_MINUTEN = 40320;
export const MAX_ERINNERUNGEN = 5;

export type KalenderZuordnung = {
  anbieter: KalenderAnbieter;
  /** Kalender beim Anbieter (Google-Kalender-ID, Graph-Kalender-ID, Android-Kalender-_ID; bei .ics „datei“). */
  kalenderId: string;
  /** Eintrag beim Anbieter (bei .ics die UID). */
  eintragId: string;
  /** Fingerabdruck des zuletzt geschriebenen Inhalts; ändert er sich, wird der Eintrag aktualisiert. */
  stand: string;
  /** Titel und Zeit, wie die App sie zuletzt geschrieben oder aus dem Kalender übernommen hat (`zeitStand`, 2.28.166): steht dort etwas anderes, hat es jemand im Kalender geändert */
  zeit?: string;
  /** Welche Erinnerungen in der App gewählt waren, als sie zuletzt schrieb (`wahlStand`): daran ist zu sehen, ob hier jemand eine ändert */
  wahl?: string;
  /** Die Minuten, die die App zuletzt dorthin schrieb: stehen dort andere, hat der Nutzer sie im Kalender gestellt */
  erinnert?: number[];
  /** Gerätekalender: die Kennung, die in der Beschreibung steht. Wurden zwei gleiche Fristen zu einer, muss die neue hinein, sonst erkennt das andere Gerät den Eintrag nicht */
  kennung?: string;
  /** Der Herkunftssatz, der dort steht (2.28.163); fehlt er, hat eine ältere Fassung geschrieben */
  satz?: string;
  am: string;
  /** Nur Gerätekalender: das Gerät, das diese Nummer vergab (lib/kalender-nummern.ts). */
  geraet?: string;
};

/** Stufe D: der Eintrag stammt aus dem Kalender (eingelesen). stand = Fingerabdruck beim Anbieter, standLokal = Fingerabdruck der
 *  Felder in der Akte beim letzten Einlesen; weichen sie ab, hat die jeweilige Seite geändert. */
export type KalenderQuelle = { anbieter: KalenderAnbieter; kalenderId: string; eintragId: string; stand: string; standLokal: string; am: string; kalenderName?: string | null;
  /** 2.28.137: Titel und Zeit, wie die Akte sie zuletzt hinausgeschrieben hat (`zeitStand`) – kommt genau das zurück, ist es keine fremde Änderung. */
  geschrieben?: string; /** 2.28.165: für diesen Stand des Eintrags wurde schon gesagt, dass im Kalender etwas anderes steht und nichts geschrieben wird. Das nächste Holen nimmt es weg. */ gesagt?: string; /** wie bei der Zuordnung */ geraet?: string };

export type KalenderFelder = {
  dueTime?: string;
  /** Klaus 02.12.2026: Termin „von – bis“ – letzter Tag (JJJJ-MM-TT, nach dueAt) und Uhrzeit des Endes; Farbe (Schlüssel aus FARBEN). */
  bisTag?: string;
  endeZeit?: string;
  farbe?: string;
  kalenderQuelle?: KalenderQuelle | null;
  erinnerungen?: ErinnerungsWahl[];
  /** true = in den Kalender eintragen (Haken im Formular oder „Vorhandene übernehmen“); fehlt = nie still eintragen. */
  kalenderEintragen?: boolean;
  kalender?: KalenderZuordnung[];
  /** Nur auf diesem Gerät: wann die Frist von einem anderen Gerät kam. Hängen beide am selben Konto, trägt jenes sie ein; hier erst nach einer Weile (lib/kalender-nummern.ts). */
  kalenderAnkunft?: string;
  /** Eigener Kalender für diesen Eintrag (Klaus 2026-11-05); fehlt = der aus „Kalender verbinden“. Gilt nur beim selben Anbieter. */
  kalenderWahl?: { anbieter: KalenderAnbieter; kalenderId: string; name?: string; geraet?: string };
};

export type KalenderEintrag = {
  recordId: string;
  uid: string;
  /** Nur Gerätekalender: `fristKennungen` */
  kennungen?: string[];
  titel: string;
  beschreibung: string;
  satz: string;
  /** Beginn und Ende als UTC-Zeitpunkt (ISO). */
  beginn: string;
  ende: string;
  /** Minuten vor Beginn, absteigend (früheste zuerst). */
  erinnerungen: number[];
  geschuetzt: boolean;
  sequenz: number;
  stand: string;
  /** Stufe D: eingelesener Termin, der in der Akte geändert wurde – beim Anbieter nur Titel und Zeit anpassen, nicht
   *  Beschreibung oder Erinnerungen des Nutzers. */
  quelle?: boolean;
  /** 2.28.166: eigener Eintrag, der schon dort steht: nur das schreiben, was sich geändert hat. Notizen und Erinnerungen, die der Nutzer im Kalender ergänzt hat, bleiben. */
  teil?: "zeit" | "erinnerungen" | "beides";
  /** Eingelesener Termin ohne Uhrzeit: bleibt ganztägig (erster Tag, Tag nach dem letzten) – vorher wurde daraus 9:00–9:30 Uhr. */
  ganztags?: { von: string; bis: string };
};

type Termin = Extract<FamilyRecordUnion, { recordType: "deadline" | "task" }>;
export function istTermin(record: FamilyRecordUnion): record is Termin { return record.recordType === "deadline" || record.recordType === "task"; }
/** Kalenderangaben eines Termins. Nummern eines anderen Geräts kommen hier nie heraus: wer ändert, löscht oder vergleicht, sieht nur die eigenen (2.28.157). */
export function kalenderFelder(record: FamilyRecordUnion): KalenderFelder {
  if (!istTermin(record)) return {}; const d = record.data as KalenderFelder;
  if ((!d.kalenderQuelle || eigeneNummer(d.kalenderQuelle)) && (!d.kalenderWahl || eigeneNummer(d.kalenderWahl)) && (!Array.isArray(d.kalender) || d.kalender.every(eigeneNummer))) return d;
  const o: KalenderFelder = { ...d }; if (o.kalenderQuelle && !eigeneNummer(o.kalenderQuelle)) delete o.kalenderQuelle; if (o.kalenderWahl && !eigeneNummer(o.kalenderWahl)) delete o.kalenderWahl; if (Array.isArray(o.kalender)) o.kalender = o.kalender.filter(eigeneNummer); return o;
}

/** FNV-1a, 32 Bit, hex – genügt für Fingerabdruck und Kennung (kein Geheimnis). */
export function kurzHash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

/** Stabile Kennung je Frist: dieselbe Frist ergibt immer dieselbe UID, eine neu angelegte Akte mit gleicher Nummer nicht. */
export function kalenderUid(record: Pick<FamilyRecordUnion, "id" | "createdAt">) {
  return `fa-${record.id.toLowerCase()}-${kurzHash(record.createdAt)}@familienakte`;
}

/** Kennungen einer Frist im Gerätekalender: auf allen Geräten gleich, je App verschieden (2.28.157). Sie stehen in der Beschreibung des Eintrags. Die erste gilt; die zweite trug der Eintrag, bevor zwei
 *  gleiche Fristen zweier Geräte zu einer wurden. */
export function fristKennungen(record: Pick<FamilyRecordUnion, "id" | "createdAt"> & { ursprung?: unknown }): string[] {
  const k = (uid: string) => kurzHash(`${kalenderApp()}|${uid}`) + kurzHash(`${uid}|${kalenderApp()}|2`); return [...new Set([k(uidVon("records", record)), k(eigeneKennung("records", record))])];
}
export const kennungAus = (beschreibung: string): string | null => /\bKennung ([0-9a-f]{16})\b/.exec(beschreibung)?.[1] ?? null;

export function gueltigeUhrzeit(wert: string | undefined | null) {
  return typeof wert === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(wert) ? wert : null;
}

/** Ortszeit des Geräts → UTC-Zeitpunkt. */
function ortszeit(datum: string, uhrzeit: string) {
  const [j, m, t] = datum.slice(0, 10).split("-").map(Number);
  const [h, min] = uhrzeit.split(":").map(Number);
  return new Date(j, m - 1, t, h, min, 0, 0);
}

export function erinnerungsMinuten(wahl: ErinnerungsWahl[], uhrzeit: string, zusaetzlich: number[] = [], beginn?: Date) {
  const [h, m] = uhrzeit.split(":").map(Number);
  const ab9 = h * 60 + m - 9 * 60;
  const absolut = (w: string) => { const z = erinnerungsZeitpunkt(w); return z && beginn ? (beginn.getTime() - ortszeit(z.datum, z.uhrzeit).getTime()) / 60000 : NaN; };
  const roh = wahl.map((w) => (w === "tag9" ? Math.max(0, ab9) : vorherMinuten(w) ?? absolut(w))).concat(zusaetzlich);
  return [...new Set(roh.filter((x) => Number.isFinite(x) && x >= 0).map((x) => Math.min(Math.round(x), MAX_ERINNERUNG_MINUTEN)))]
    .sort((a, b) => a - b).slice(0, MAX_ERINNERUNGEN).sort((a, b) => b - a); // bei mehr als 5: die nächsten am Termin bleiben
}

/** Erkennt Gesundheitsbezug (Titel, Quelle, verknüpfte Bereiche). Nur noch Auskunft; der Kalender neutralisiert nicht mehr selbst. */
export function terminGeschuetzt(record: FamilyRecordUnion, verknuepfteBereiche: Array<string | null | undefined> = []) {
  const titel = istTermin(record) ? record.data.title : "";
  return isSensitiveHealthText(titel, record.notes, record.source, ...verknuepfteBereiche);
}

export type EintragOptionen = {
  vorgabe?: ErinnerungsWahl[];
  geschuetzt?: boolean;
  relations?: FamilyRelation[];
  records?: FamilyRecordUnion[];
  /** Gerätekalender: die Kennung der Frist steht mit in der Beschreibung */
  mitKennung?: boolean;
};

/** Zusätzliche Erinnerung aus einer verknüpften „Erinnerung“ (Erinnerungsdatum im Formular): an diesem Tag um 9 Uhr. */
function verknuepfteErinnerungen(record: Termin, beginn: Date, records: FamilyRecordUnion[] = [], relations: FamilyRelation[] = []) {
  const ids = new Set(relations.filter((r) => r.toId === record.id && r.fromType === "reminder" && r.relationType === "erinnert an").map((r) => r.fromId));
  return records.filter((r) => r.recordType === "reminder" && ids.has(r.id) && r.status !== "erledigt" && r.data.remindAt)
    .map((r) => { const at = String((r.data as { remindAt?: string }).remindAt); return (beginn.getTime() - ortszeit(at, gueltigeUhrzeit(at.slice(11, 16)) || STANDARD_UHRZEIT).getTime()) / 60000; })
    .filter((min) => min > 0);
}

/** Die gewählten Erinnerungen ohne Blick auf die Uhrzeit des Termins: ändert sich das, hat jemand in der App eine Erinnerung geändert. */
export function wahlStand(record: FamilyRecordUnion, relations: FamilyRelation[] = [], records: FamilyRecordUnion[] = []): string {
  const e = kalenderFelder(record).erinnerungen, ids = new Set(relations.filter((r) => r.toId === record.id && r.fromType === "reminder" && r.relationType === "erinnert an").map((r) => r.fromId));
  return kurzHash(JSON.stringify([Array.isArray(e) ? erinnerungenOrdnen(e) : null, records.filter((r) => r.recordType === "reminder" && ids.has(r.id) && r.status !== "erledigt").map((r) => String((r.data as { remindAt?: string }).remindAt || "")).sort()]));
}

export function kalenderEintrag(record: FamilyRecordUnion, opt: EintragOptionen = {}): KalenderEintrag | null {
  if (!istTermin(record) || !record.data.dueAt || !/^\d{4}-\d{2}-\d{2}/.test(record.data.dueAt)) return null;
  const felder = record.data as KalenderFelder;
  const uhrzeit = gueltigeUhrzeit(felder.dueTime) || STANDARD_UHRZEIT;
  const beginn = ortszeit(record.data.dueAt, uhrzeit);
  if (Number.isNaN(beginn.getTime())) return null;
  // „von – bis“ (02.12.2026): Ende am letzten Tag zur Ende-Uhrzeit (sonst Beginn-Uhrzeit + 30 Min.); ohne „bis“ wie bisher 30 Minuten.
  const bis = typeof felder.bisTag === "string" && /^\d{4}-\d{2}-\d{2}$/.test(felder.bisTag) && felder.bisTag > record.data.dueAt.slice(0, 10) ? felder.bisTag : null;
  const endeUhr = gueltigeUhrzeit(felder.endeZeit);
  let ende = new Date(beginn.getTime() + DAUER_MINUTEN * 60000);
  if (bis) { const e = endeUhr ? ortszeit(bis, endeUhr) : new Date(ortszeit(bis, uhrzeit).getTime() + DAUER_MINUTEN * 60000); if (!Number.isNaN(e.getTime()) && e > beginn) ende = e; }
  else if (endeUhr) { const e = ortszeit(record.data.dueAt, endeUhr); if (!Number.isNaN(e.getTime()) && e > beginn) ende = e; }
  const geschuetzt = opt.geschuetzt === true;
  const art = record.recordType === "deadline" ? "Frist" : "Aufgabe";
  const titel = geschuetzt ? art : (record.data.title || art).trim().slice(0, 200);
  const kennungen = opt.mitKennung ? fristKennungen(record) : undefined;
  const alt = `${geschuetzt ? `${ALT}. Einzelheiten nur in der App.` : `${ALT} (${record.id}).`}${kennungen ? ` Kennung ${kennungen[0]}` : ""}`, satz = herkunftSatz(), beschreibung = satz === ALT ? alt : `${alt}${kennungen ? "." : ""} ${satz}`;
  const wahl = Array.isArray(felder.erinnerungen) ? erinnerungenOrdnen(felder.erinnerungen) : (opt.vorgabe || ERINNERUNG_VORGABE);
  const erinnerungen = erinnerungsMinuten(wahl, uhrzeit, verknuepfteErinnerungen(record, beginn, opt.records, opt.relations), beginn);
  // `stand` rechnet weiter mit dem alten Satz: er wandert mit dem Abgleich der Geräte, und eine ältere Fassung schriebe den Eintrag sonst im Wechsel mit dieser endlos neu. Ob der neue Satz schon dort steht, sagt `satz`.
  const inhalt = { titel, beschreibung: alt, beginn: beginn.toISOString(), ende: ende.toISOString(), erinnerungen };
  const updated = Date.parse(record.updatedAt);
  return { recordId: record.id, uid: kalenderUid(record), ...(kennungen ? { kennungen } : {}), ...inhalt, beschreibung, satz, geschuetzt, sequenz: Number.isFinite(updated) ? Math.floor(updated / 1000) % 2147483647 : 0, stand: kurzHash(JSON.stringify(inhalt)) };
}

/** Alle Erinnerungen einer Aufgabe/Frist mit Zeitpunkt (Detailansicht, Vorschau A): eigene, sonst die Vorgabe; früheste zuerst. */
export function erinnerungsZeiten(record: FamilyRecordUnion, vorgabe: ErinnerungsWahl[] = ERINNERUNG_VORGABE): Array<{ wahl: ErinnerungsWahl; um: string; vorgabe: boolean }> {
  if (!istTermin(record) || !record.data.dueAt || !/^\d{4}-\d{2}-\d{2}/.test(record.data.dueAt)) return [];
  const felder = record.data as KalenderFelder;
  const uhrzeit = gueltigeUhrzeit(felder.dueTime) || STANDARD_UHRZEIT;
  const beginn = ortszeit(record.data.dueAt, uhrzeit);
  const eigen = Array.isArray(felder.erinnerungen);
  const wahl = eigen ? erinnerungenOrdnen(felder.erinnerungen as unknown[]) : vorgabe;
  return wahl.flatMap((w) => { const min = erinnerungsMinuten([w], uhrzeit, [], beginn)[0]; return min === undefined ? [] : [{ wahl: w, um: new Date(beginn.getTime() - min * 60000).toISOString(), vorgabe: !eigen }]; })
    .sort((a, b) => a.um.localeCompare(b.um));
}

const nummernAlt = () => !!(globalThis as { __nummernAlt?: boolean }).__nummernAlt;
const kalenderVorbeiAlt = () => !!(globalThis as { __kalenderVorbeiAlt?: boolean }).__kalenderVorbeiAlt;
/** 2.28.143 (Fund der Privaten Akte): aus einem Kalender geholter Termin – kein Eintrag, den man „erledigen“ muss. Erkennbar an der Quelle „Kalender: …“ und der Herkunft
 *  beim Anbieter (`kalenderQuelle`); eine eigene Frist, die im Kalender nur wiedererkannt wurde, bleibt eine Frist. */
export const geholterTermin = (record: FamilyRecordUnion) => !kalenderVorbeiAlt() && record.recordType === "deadline" && /^Kalender: /.test(record.source || "") && (record.data as KalenderFelder).kalenderQuelle !== null; // auf dem anderen Gerät geholt: ohne Nummer, aber geholt
/** Letzter Tag eines Eintrags (mehrtägig: der „bis“-Tag). */
export const letzterTag = (record: FamilyRecordUnion) => { const tag = String((record.data as { dueAt?: string }).dueAt || "").slice(0, 10), bis = String(kalenderFelder(record).bisTag || "").slice(0, 10); return bis > tag && !kalenderVorbeiAlt() ? bis : tag; };
/** Geholter Termin, dessen letzter Tag vor heute liegt: „vorbei“, nie „überfällig“. */
export const terminVorbei = (record: FamilyRecordUnion, heute: string) => geholterTermin(record) && !!letzterTag(record) && letzterTag(record) < heute;

/** „Privat“ heißt: bleibt in der App (Kalender je Person). Gilt an EINER Stelle für jeden Weg hinaus, auch für „Einmal alle offenen eintragen“ und Haken, die schon gesetzt sind (Fund HS-WPP 01.01.2027). */
export const istPrivat = (record: FamilyRecordUnion) => (record.data as { privat?: boolean }).privat === true && !(globalThis as { __privatAlt?: boolean }).__privatAlt /* nur Gegenprobe */;
export function soll(record: FamilyRecordUnion) {
  // S4: eine aus einer Unterlage erkannte, noch nicht bestätigte Frist geht nicht in den verbundenen Kalender
  return istTermin(record) && !istPrivat(record) && !erkanntStand(record.data) && kalenderFelder(record).kalenderEintragen === true && !["erledigt", "zurückgestellt", "archiviert"].includes(record.status) && Boolean(record.data.dueAt);
}

/** kalenderId: der Kalender, in dem der Schritt geschieht (beim Entfernen der der alten Zuordnung). */
export type AbgleichSchritt =
  | { art: "anlegen"; recordId: string; kalenderId: string; eintrag: KalenderEintrag }
  | { art: "aendern"; recordId: string; kalenderId: string; eintrag: KalenderEintrag; zuordnung: KalenderZuordnung }
  | { art: "entfernen"; recordId: string; kalenderId: string; zuordnung: KalenderZuordnung }
  | { art: "gleich"; recordId: string; kalenderId: string; /** 2.28.165: dort stand etwas anderes, darum blieb die Änderung nur hier. Der Abgleich sieht jedes Mal nach, ob es inzwischen geht, und meldet es nicht noch einmal. */ nurHier?: Extract<AbgleichSchritt, { art: "aendern" }>; /** 2.28.166: eigener Eintrag aus einer älteren Fassung: merken, was zuletzt geschrieben wurde */ merken?: { zuordnung: KalenderZuordnung; eintrag: KalenderEintrag } };

/** Kalender eines Eintrags: eigene Wahl beim verbundenen Anbieter, sonst der aus den Einstellungen. */
export function zielKalenderId(record: FamilyRecordUnion, ziel: { anbieter: KalenderAnbieter; kalenderId: string }) {
  const w = kalenderFelder(record).kalenderWahl;
  return w && w.anbieter === ziel.anbieter && typeof w.kalenderId === "string" && w.kalenderId ? w.kalenderId : ziel.kalenderId;
}

/**
 * Was für einen Zielkalender zu tun ist: offene, angehakte Fristen anlegen oder aktualisieren; erledigte, zurückgestellte
 * oder abgehakte entfernen. Einträge in anderen (früher gewählten) Kalendern bleiben unberührt.
 */
export function abgleichPlan(records: FamilyRecordUnion[], ziel: { anbieter: KalenderAnbieter; kalenderId: string }, opt: Omit<EintragOptionen, "geschuetzt" | "records"> & { geschuetzt?: (record: FamilyRecordUnion) => boolean } = {}): AbgleichSchritt[] {
  const plan: AbgleichSchritt[] = [];
  for (const record of records) {
    if (!istTermin(record)) continue;
    // Stufe D: ein aus dem Kalender eingelesener Termin gehört dem Nutzer im Kalender. Erledigt oder archiviert in der Akte
    // löscht ihn dort nie; nur eine Änderung von Titel oder Zeit in der Akte geht zurück (Titel und Zeit, sonst nichts).
    const quelle = kalenderFelder(record).kalenderQuelle;
    if (quelle && quelle.anbieter === ziel.anbieter) {
      const zuordnung = (kalenderFelder(record).kalender || []).find((z) => z.anbieter === ziel.anbieter && z.eintragId === quelle.eintragId);
      // Privat geworden: ein Eintrag, den die App selbst daneben angelegt hatte, geht weg; der des Nutzers bleibt
      if (istPrivat(record)) for (const z of kalenderFelder(record).kalender || []) if (z.anbieter === ziel.anbieter && z.eintragId !== quelle.eintragId) plan.push({ art: "entfernen", recordId: record.id, kalenderId: z.kalenderId, zuordnung: z });
      const felder = record.data as { title?: string; dueAt?: string; dueTime?: string | null };
      const lokal = kurzHash(JSON.stringify({ t: (felder.title || "").trim(), d: felder.dueAt || "", u: felder.dueTime || null }));
      const eintrag = lokal !== quelle.standLokal && soll(record) ? kalenderEintrag(record, { vorgabe: opt.vorgabe, relations: opt.relations, records, geschuetzt: opt.geschuetzt?.(record) }) : null;
      // Schon hinausgeschrieben (die Zuordnung trägt den Stand dieses Eintrags): nicht noch einmal. standLokal ändert sich erst
      // beim nächsten Einlesen – ohne diese Prüfung schrieb der Abgleich denselben Termin endlos in Kalender und Register.
      const neu = eintrag && zuordnung && zuordnung.stand !== eintrag.stand ? { art: "aendern" as const, recordId: record.id, kalenderId: quelle.kalenderId, eintrag: { ...eintrag, quelle: true, ...(gueltigeUhrzeit(felder.dueTime) ? {} : { ganztags: ganzeTage(record.data as KalenderFelder & { dueAt?: string }) }) }, zuordnung } : null;
      plan.push(neu && quelle.gesagt !== neu.eintrag.stand ? neu : { art: "gleich", recordId: record.id, kalenderId: quelle.kalenderId, ...(neu ? { nurHier: neu } : {}) });
      continue;
    }
    // Auf einem anderen Gerät aus dessen Kalender geholt: er steht dort schon. Hier nie als neuer Eintrag anlegen; findet ihn das Holen hier, bekommt er seine Nummer.
    if (!quelle && geholterTermin(record) && !nummernAlt()) { plan.push({ art: "gleich", recordId: record.id, kalenderId: ziel.kalenderId }); continue; }
    const kalenderId = zielKalenderId(record, ziel);
    const beimAnbieter = (kalenderFelder(record).kalender || []).filter((z) => z.anbieter === ziel.anbieter);
    const zuordnung = beimAnbieter.find((z) => z.kalenderId === kalenderId);
    const eintrag = soll(record) ? kalenderEintrag(record, { vorgabe: opt.vorgabe, relations: opt.relations, records, geschuetzt: opt.geschuetzt?.(record), mitKennung: ziel.anbieter === "geraet" && !nummernAlt() }) : null;
    // Gewechselter Kalender beim selben Anbieter: im alten entfernen, im neuen anlegen (nicht doppelt stehen lassen).
    for (const alt of beimAnbieter) if (alt.kalenderId !== kalenderId) plan.push({ art: "entfernen", recordId: record.id, kalenderId: alt.kalenderId, zuordnung: alt });
    if (eintrag && !zuordnung) plan.push({ art: "anlegen", recordId: record.id, kalenderId, eintrag });
    else if (eintrag && zuordnung && (zuordnung.stand !== eintrag.stand || (zuordnung.satz || ALT) !== eintrag.satz)) plan.push({ art: "aendern", recordId: record.id, kalenderId, eintrag, zuordnung });
    else if (!eintrag && zuordnung) plan.push({ art: "entfernen", recordId: record.id, kalenderId, zuordnung });
    else if (eintrag) plan.push({ art: "gleich", recordId: record.id, kalenderId, ...(zuordnung && !zuordnung.zeit && ziel.anbieter !== "ics" ? { merken: { zuordnung, eintrag } } : {}) });
  }
  return plan;
}

function ganzeTage(d: KalenderFelder & { dueAt?: string }) {
  const von = String(d.dueAt).slice(0, 10), letzter = d.bisTag && d.bisTag > von ? d.bisTag : von, [j, m, t] = letzter.split("-").map(Number);
  return { von, bis: new Date(Date.UTC(j, m - 1, t + 1)).toISOString().slice(0, 10) };
}

/** `stand` nach einer Übernahme aus dem Kalender: passt zu keinem Eintrag, der Abgleich sieht also nach, was noch hinaus muss (`wasFehlt`). */
export const UEBERNOMMEN = "uebernommen";
/** Was an einem eigenen Eintrag wirklich zu schreiben ist (Funde HS-WPP 2, 01.01.2027). `dortUnsere`: im Kalender stehen noch genau die Erinnerungen, die die App zuletzt schrieb.
 *  null = alles (ältere Zuordnung, ein neuer Satz oder eine neue Kennung); "" = nichts. Eine hier geänderte Erinnerung geht immer hinaus; verschiebt sich nur der Abstand („am Tag, 9 Uhr“ nach einer neuen Uhrzeit), nur, wenn der Nutzer dort keine eigenen gestellt hat. */
export async function wasFehlt(z: KalenderZuordnung, e: KalenderEintrag, zeit: string, wahl: string, dortUnsere: () => Promise<boolean>): Promise<"" | NonNullable<KalenderEintrag["teil"]> | null> {
  if (!z.zeit || z.wahl === undefined || !z.erinnert || (z.satz || ALT) !== e.satz || (z.kennung || "") !== (e.kennungen?.[0] || "")) return null;
  const zeitNeu = z.zeit !== zeit, erinnern = z.wahl !== wahl || (JSON.stringify(z.erinnert) !== JSON.stringify(e.erinnerungen) && await dortUnsere());
  return zeitNeu ? erinnern ? "beides" : "zeit" : erinnern ? "erinnerungen" : "";
}
/** Neue Zuordnungsliste eines Datensatzes nach einem Schritt (ersetzt die für denselben Kalender). */
export function zuordnungSetzen(liste: KalenderZuordnung[] | undefined, neu: KalenderZuordnung | null, ziel: { anbieter: KalenderAnbieter; kalenderId: string }) {
  const rest = (liste || []).filter((z) => !(z.anbieter === ziel.anbieter && z.kalenderId === ziel.kalenderId));
  return neu ? [...rest, neu] : rest;
}

// ---------- .ics (RFC 5545) ----------

function icsText(wert: string) { return wert.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1"); }
function icsZeit(iso: string) { return iso.replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
/** Zeilen über 75 Oktette falten (Fortsetzung mit Leerzeichen), ohne UTF-8-Zeichen zu teilen. */
export function icsFalten(zeile: string) {
  const enc = new TextEncoder();
  if (enc.encode(zeile).length <= 75) return zeile;
  const teile: string[] = []; let aktuell = ""; let laenge = 0; const grenze = () => (teile.length ? 74 : 75);
  for (const zeichen of zeile) {
    const n = enc.encode(zeichen).length;
    if (laenge + n > grenze()) { teile.push(aktuell); aktuell = ""; laenge = 0; }
    aktuell += zeichen; laenge += n;
  }
  teile.push(aktuell);
  return teile.join("\r\n ");
}

export function icsDatei(eintraege: KalenderEintrag[], opt: { jetzt?: Date; abgesagt?: Array<{ uid: string; sequenz: number }> } = {}) {
  const stempel = icsZeit((opt.jetzt || new Date()).toISOString());
  const z: string[] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Familienakte//Kalender 1//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Familienakte"];
  for (const e of eintraege) {
    z.push("BEGIN:VEVENT", `UID:${e.uid}`, `DTSTAMP:${stempel}`, `SEQUENCE:${e.sequenz}`, `DTSTART:${icsZeit(e.beginn)}`, `DTEND:${icsZeit(e.ende)}`,
      `SUMMARY:${icsText(e.titel)}`, `DESCRIPTION:${icsText(e.beschreibung)}`, "CLASS:PRIVATE", "TRANSP:TRANSPARENT");
    for (const min of e.erinnerungen) z.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(e.titel)}`, `TRIGGER:-PT${min}M`, "END:VALARM");
    z.push("END:VEVENT");
  }
  for (const a of opt.abgesagt || []) z.push("BEGIN:VEVENT", `UID:${a.uid}`, `DTSTAMP:${stempel}`, `SEQUENCE:${a.sequenz}`, "STATUS:CANCELLED", "SUMMARY:Erledigt", "END:VEVENT");
  z.push("END:VCALENDAR");
  return z.map(icsFalten).join("\r\n") + "\r\n";
}

// ---------- Nutzlast je Anbieter ----------

/** `aendern`: der Eintrag steht schon dort und kann inzwischen „ganztägig“ sein; das andere Feld muss dann ausdrücklich weg. */
export function googleEreignis(e: KalenderEintrag, aendern = false) {
  // Teil-Änderung (PATCH): das jeweils andere Feld ausdrücklich leeren, damit aus „ganztägig“ und „mit Uhrzeit“ nicht beides wird
  if (e.quelle) return e.ganztags ? { summary: e.titel, start: { date: e.ganztags.von, dateTime: null }, end: { date: e.ganztags.bis, dateTime: null } }
    : { summary: e.titel, start: { dateTime: e.beginn, date: null }, end: { dateTime: e.ende, date: null } };
  if (e.teil) return { ...(e.teil === "erinnerungen" ? {} : { summary: e.titel, start: { dateTime: e.beginn, date: null }, end: { dateTime: e.ende, date: null } }), ...(e.teil === "zeit" ? {} : { reminders: { useDefault: false, overrides: e.erinnerungen.map((minutes) => ({ method: "popup", minutes })) } }) };
  return {
    summary: e.titel, description: e.beschreibung, visibility: "private", transparency: "transparent",
    start: { dateTime: e.beginn, ...(aendern ? { date: null } : {}) }, end: { dateTime: e.ende, ...(aendern ? { date: null } : {}) },
    reminders: { useDefault: false, overrides: e.erinnerungen.map((minutes) => ({ method: "popup", minutes })) },
    extendedProperties: { private: { familienakte: e.uid } },
  };
}

/** Microsoft Graph kennt eine Erinnerung je Termin: die früheste gewählte. */
export function graphEreignis(e: KalenderEintrag) {
  const utc = (iso: string) => iso.replace(/Z$/, "").replace(/\.\d{3}$/, "");
  if (e.quelle && e.ganztags) return { subject: e.titel, isAllDay: true, start: { dateTime: `${e.ganztags.von}T00:00:00`, timeZone: "UTC" }, end: { dateTime: `${e.ganztags.bis}T00:00:00`, timeZone: "UTC" } };
  if (e.quelle) return { subject: e.titel, isAllDay: false, start: { dateTime: utc(e.beginn), timeZone: "UTC" }, end: { dateTime: utc(e.ende), timeZone: "UTC" } };
  if (e.teil) return { ...(e.teil === "erinnerungen" ? {} : { subject: e.titel, isAllDay: false, start: { dateTime: utc(e.beginn), timeZone: "UTC" }, end: { dateTime: utc(e.ende), timeZone: "UTC" } }), ...(e.teil === "zeit" ? {} : { isReminderOn: e.erinnerungen.length > 0, reminderMinutesBeforeStart: e.erinnerungen[0] ?? 0 }) };
  return {
    subject: e.titel, body: { contentType: "text", content: e.beschreibung }, sensitivity: "private", showAs: "free", isAllDay: false,
    start: { dateTime: utc(e.beginn), timeZone: "UTC" }, end: { dateTime: utc(e.ende), timeZone: "UTC" },
    isReminderOn: e.erinnerungen.length > 0, reminderMinutesBeforeStart: e.erinnerungen[0] ?? 0,
    transactionId: e.uid.replace(/[^a-z0-9-]/gi, "-").slice(0, 100),
  };
}

export function geraetEreignis(e: KalenderEintrag, zeitzone: string) {
  if (e.quelle && e.ganztags) return { titel: e.titel, ganztags: true, beginn: Date.parse(`${e.ganztags.von}T00:00:00Z`), ende: Date.parse(`${e.ganztags.bis}T00:00:00Z`), zeitzone: "UTC" };
  if (e.quelle) return { titel: e.titel, ganztags: false, beginn: Date.parse(e.beginn), ende: Date.parse(e.ende), zeitzone };
  if (e.teil) return { titel: e.titel, teil: e.teil, ganztags: false, beginn: Date.parse(e.beginn), ende: Date.parse(e.ende), zeitzone, ...(e.teil === "zeit" ? {} : { erinnerungen: e.erinnerungen }), ...(e.kennungen ? { kennungen: e.kennungen } : {}) };
  // ganztags ausdrücklich: hat der Nutzer den Eintrag im Kalender auf „ganztägig“ gestellt, schnitte Android die Uhrzeit sonst ab, und die App sähe bei jedem Lauf wieder eine Änderung
  return { titel: e.titel, beschreibung: e.beschreibung, ganztags: false, beginn: Date.parse(e.beginn), ende: Date.parse(e.ende), zeitzone, erinnerungen: e.erinnerungen, uid: e.uid, ...(e.kennungen ? { kennungen: e.kennungen } : {}) };
}
