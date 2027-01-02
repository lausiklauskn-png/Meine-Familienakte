/** Stufe D (Plan 08.11.2026, Klaus: „das möchte ich umgesetzt haben“): Termine aus dem verbundenen Kalender in die Akte holen.
 *
 *  Regeln wie beim Geräte-Abgleich (lib/abgleich.ts):
 *  - Ein fremder Termin wird einmal angelegt (Frist mit Quelle) und danach an seiner Kennung beim Anbieter wiedererkannt.
 *  - Nur im Kalender geändert → still übernehmen. Nur in der Akte geändert → geht beim nächsten Hinausschreiben in den Kalender.
 *    Beide geändert → Frage. Im Kalender gelöscht → in der Akte archiviert, nie endgültig gelöscht.
 *  - Eigene Einträge dieser App (Herkunftssatz in der Beschreibung, ältere auch an fa-…@familienakte, bekannte Zuordnung) werden
 *    beim Einlesen übersprungen – sie kommen ja aus der Akte.
 *  Reine Rechnung ohne Netz und ohne Dateizugriff. */
import type { FamilyRecordUnion } from "./family-data-model.ts";
import { fristKennungen, kalenderEintrag, soll, geholterTermin, istTermin, STANDARD_UHRZEIT, kalenderFelder, kennungAus, kurzHash, type KalenderAnbieter, type KalenderQuelle } from "./kalender.ts";
import { herkunft, mitVermerk } from "./kalender-geraet.ts";
import { lebenderTermin, schonDa, terminSchluessel } from "./kalender-doppelte.ts";
import { erledigtTreffer, geleert, type ErledigtMerker } from "./kalender-erledigt.ts";

export type FremdTermin = {
  eintragId: string; kalenderId: string; titel: string;
  /** Beginn/Ende als ISO-Zeitpunkt (UTC) oder bei ganztägigen Terminen „JJJJ-MM-TT“. */
  beginn: string; ende?: string | null; ganztags: boolean;
  beschreibung?: string | null; uid?: string | null; geaendert?: string | null; geloescht?: boolean;
  /** Eigener Vermerk der Familienakte beim Anbieter (Google extendedProperties). */
  familienakte?: string | null;
  /** Farbe beim Anbieter, schon als Schlüssel aus FARBEN (Klaus 03.12.: „die Farben … sollen zurückkommen“). */
  farbe?: string | null;
};
export type EinleseSchritt =
  | { art: "anlegen"; termin: FremdTermin; felder: TerminFelder; /** 2.28.122: geplant mit „Jetzt holen“ (gelöschte zählen nicht als erledigt) */ geloeschteNeu?: boolean }
  /** `still`: hier und dort steht schon dasselbe (z. B. die eigene Änderung kommt zurück) – nur die Merker nachziehen, keine Frage, keine Meldung. */
  | { art: "aendern"; recordId: string; termin: FremdTermin; felder: TerminFelder; still?: true; eigen?: true }
  /** 2.28.137: derselbe Termin hat beim Anbieter eine andere Kennung (Folge einer Serie bekam eine eigene, Konto neu eingerichtet) – umhängen,
   *  Stand und Angaben der Akte bleiben. `tag`: die Folge, zu der ein durch den alten Fehler verschobener Datensatz gehört. */
  | { art: "umhaengen"; recordId: string; termin: FremdTermin; felder: TerminFelder; tag?: true }
  | { art: "archivieren"; recordId: string; termin: FremdTermin }
  | { art: "konflikt"; recordId: string; termin: FremdTermin; felder: TerminFelder; hier: TerminFelder; hierZeit: string | null; dortZeit: string | null; vorschlag: "hier" | "dort"; /** eigener Eintrag der App (Aufgabe oder Frist), im Kalender von Hand geändert; `nurDort`: hier hat sich nichts geändert, gefragt wird, weil es eine Frist ist */ eigen?: true; nurDort?: true }
  | { art: "gleich"; recordId: string }
  /** Brief 2026-12-08 Punkt 18: schon geholter Termin ohne „bis“/Ende-Uhrzeit, der Kalender hat eins – nur diese Felder nachtragen. */
  | { art: "ergaenzen"; recordId: string; termin: FremdTermin; felder: TerminFelder }
  | { art: "eigener"; eintragId: string; /** steht hier in keiner Frist: ein anderes Gerät (oder die Schwester-App) hat ihn eingetragen */ woanders?: true }
  /** Klaus 03.12.2026: gleicher Termin (Titel, Tag, Uhrzeit) liegt schon in der Akte oder kam im selben Lauf schon – nicht noch einmal anlegen.
   *  recordId = der vorhandene Termin (bekommt die Herkunft, wenn er noch keine hat); null = im selben Lauf schon dabei. */
  | { art: "doppelt"; recordId: string | null; termin: FremdTermin; felder: TerminFelder }
  /** 2.28.122 (Erledigt-Merker): derselbe Termin ist in der Akte schon erledigt, archiviert oder gelöscht – nie wieder anlegen.
   *  recordId = dieser Datensatz, null = nur noch der Merker im Register (Papierkorb geleert). Es wird nichts geschrieben. */
  | { art: "erledigt"; recordId: string | null; termin: FremdTermin; felder: TerminFelder };
/** bisTag/endeZeit (Brief 2026-12-08 Punkt 18): Ende aus dem Kalender – mehrtägig bis zum letzten Tag, mit Uhrzeit des Endes. */
export type TerminFelder = { title: string; dueAt: string; dueTime: string | null; bisTag?: string | null; endeZeit?: string | null };

const pad = (n: number) => String(n).padStart(2, "0");
/** Fremder Termin → Felder der Frist in Ortszeit dieses Geräts. */
const tagVon = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Ganztags: das Ende beim Anbieter (Google, Microsoft, Gerät, ICS) ist der Tag DANACH – letzter Tag = Ende minus ein Tag. */
const tagDavor = (tag: string) => { const [j, m, t] = tag.split("-").map(Number); return tagVon(new Date(j, m - 1, t - 1)); };
export function felderAus(t: FremdTermin): TerminFelder {
  const title = (t.titel || "Termin").trim().slice(0, 200) || "Termin";
  if (t.ganztags || /^\d{4}-\d{2}-\d{2}$/.test(t.beginn)) {
    const dueAt = t.beginn.slice(0, 10);
    const ende = typeof t.ende === "string" && /^\d{4}-\d{2}-\d{2}/.test(t.ende) ? tagDavor(t.ende.slice(0, 10)) : null;
    return { title, dueAt, dueTime: null, bisTag: ende && ende > dueAt ? ende : null, endeZeit: null };
  }
  const d = new Date(t.beginn);
  if (Number.isNaN(d.getTime())) return { title, dueAt: t.beginn.slice(0, 10), dueTime: null };
  const dueAt = tagVon(d), dueTime = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const e = t.ende ? new Date(t.ende) : null;
  if (!e || Number.isNaN(e.getTime()) || e <= d) return { title, dueAt, dueTime, bisTag: null, endeZeit: null };
  const bis = tagVon(e);
  return { title, dueAt, dueTime, bisTag: bis > dueAt ? bis : null, endeZeit: `${pad(e.getHours())}:${pad(e.getMinutes())}` };
}
/** Fehlt dem Termin in der Akte das Ende, das der Kalender kennt? (nur dann wird nachgetragen; Eigenes wird nie überschrieben) */
export function endeFehlt(record: FamilyRecordUnion, dort: TerminFelder) {
  const d = record.data as { bisTag?: string; endeZeit?: string };
  return Boolean((dort.bisTag && !d.bisTag) || (dort.endeZeit && !d.endeZeit && !d.bisTag));
}
export const fremdStand = (t: FremdTermin) => kurzHash(JSON.stringify({ t: (t.titel || "").trim(), b: t.beginn, e: t.ende || null, g: Boolean(t.ganztags) }));
export const lokalStand = (f: TerminFelder) => kurzHash(JSON.stringify({ t: (f.title || "").trim(), d: f.dueAt, u: f.dueTime || null }));
/** Titel, Beginn und Ende unabhängig von der Schreibweise des Anbieters (Zeitpunkt in ms, ganztags der Tag). */
export const zeitStand = (t: { titel: string; beginn: string; ende?: string | null; ganztags?: boolean | { von: string; bis: string } | null }) => {
  const g = typeof t.ganztags === "object" && t.ganztags ? t.ganztags : null, ganz = Boolean(t.ganztags), wann = (x?: string | null) => (!x ? null : ganz ? x.slice(0, 10) : Date.parse(x));
  return kurzHash(JSON.stringify([(t.titel || "").trim(), wann(g ? g.von : t.beginn), wann(g ? g.bis : t.ende), ganz]));
};
export function lokaleFelder(record: FamilyRecordUnion): TerminFelder {
  const d = record.data as { title?: string; dueAt?: string; dueTime?: string | null };
  return { title: d.title || "", dueAt: d.dueAt || "", dueTime: d.dueTime || null };
}

/** Eigene Einträge der Akte beim Anbieter erkennen (nicht noch einmal einlesen). */
const geloescht = (r: FamilyRecordUnion) => Boolean((r.data as { geloeschtAm?: string }).geloeschtAm);
export function istEigener(t: FremdTermin, records: FamilyRecordUnion[], anbieter: KalenderAnbieter, ohneGeloeschte = false) {
  // Der Satz entscheidet: Vermerk und UID tragen alle drei Apps gleich. Was eine andere App eingetragen hat, ist hier ein fremder Termin und wird geholt (2.28.163).
  const h = herkunft(t.beschreibung); if (h === "eigen" || h === "alt" || (h !== "andere" && (t.familienakte || (t.uid && /^fa-.*@familienakte$/.test(t.uid))))) return true;
  return records.some((r) => !(ohneGeloeschte && geloescht(r)) && (kalenderFelder(r).kalender || []).some((z) => z.anbieter === anbieter && z.eintragId === t.eintragId && !kalenderFelder(r).kalenderQuelle));
}

/** Gerätekalender (Android): alle Folgen einer Serie tragen dieselbe EVENT_ID. Jede Folge bekommt darum „EVENT_ID#Beginn“ (Beginn in ms, wie ihn die Serie
 *  vorsieht). 2.28.137 (Gerätefund Klaus 22.12.2026: „Abgehaktes kommt wieder“): vorher hing die ganze Serie an EINEM Datensatz, der bei jedem Holen auf eine
 *  andere Folge sprang – auch auf eine schon abgehakte. Gegenprobe-Schalter `__kalenderSerieAlt`. */
export const folgeBasis = (eintragId: string): string | null => /^(\d{1,18})#\d{1,15}$/.exec(eintragId)?.[1] ?? null;
const serieAlt = () => Boolean((globalThis as { __kalenderSerieAlt?: boolean }).__kalenderSerieAlt);
/** Gegenprobe: Stand von #470 (die eigene, schon hinausgeschriebene Änderung galt als fremde). */
const eigeneAlt = () => !!(globalThis as { __kalenderEigeneAlt?: boolean }).__kalenderEigeneAlt;
/** Gegenprobe 2.28.142: ein einzelner vergangener Termin kam offen herein und stand als „überfällig“ da. */
const vergangenesAlt = () => serieAlt() || !!(globalThis as { __kalenderVergangenesAlt?: boolean }).__kalenderVergangenesAlt;
/** Vollständiges Lesen: was die Akte aus diesem Kalender kennt und im gelesenen Fenster nicht mehr vorkommt, ist dort gelöscht. Nur INNERHALB des Fensters –
 *  ein Termin davor oder danach wurde gar nicht gelesen und bleibt, wie er ist. */
export function fehlendeTermine(records: FamilyRecordUnion[], termine: FremdTermin[], anbieter: KalenderAnbieter, kalenderId: string, fenster: { von: Date; bis: Date }): FremdTermin[] {
  const da = new Set(termine.map((t) => t.eintragId)), serien = new Set(termine.map((t) => folgeBasis(t.eintragId)));
  const von = tagVon(fenster.von), bis = tagVon(fenster.bis);
  return records.flatMap((r) => {
    const q = kalenderFelder(r).kalenderQuelle, tag = lokaleFelder(r).dueAt.slice(0, 10);
    if (!q || q.anbieter !== anbieter || q.kalenderId !== kalenderId || da.has(q.eintragId) || r.status === "archiviert") return [];
    if (!serieAlt() && (serien.has(q.eintragId) || !(tag > von && tag < bis))) return [];
    return [{ eintragId: q.eintragId, kalenderId, titel: "", beginn: "", ganztags: false, geloescht: true }];
  });
}
/** Datensätze, deren Termin beim Anbieter jetzt eine andere Kennung hat. */
function umhaengen(records: FamilyRecordUnion[], termine: FremdTermin[], anbieter: KalenderAnbieter, heute: string): Map<FremdTermin, { recordId: string; felder: TerminFelder; tag?: true }> {
  const aus = new Map<FremdTermin, { recordId: string; felder: TerminFelder; tag?: true }>(); if (serieAlt()) return aus;
  const da = new Set(termine.filter((t) => !t.geloescht).map((t) => t.eintragId)), weg = new Set(termine.filter((t) => t.geloescht).map((t) => t.eintragId)), belegt = new Set<string>();
  const eigen = new Map(records.flatMap((r) => { const q = kalenderFelder(r).kalenderQuelle; return q && q.anbieter === anbieter && !geloescht(r) ? [[r, q] as const] : []; }));
  const bekannt = new Set([...eigen.values()].map((q) => q.eintragId));
  const neue = termine.filter((t) => !t.geloescht && !bekannt.has(t.eintragId)).map((t) => ({ t, f: felderAus(t), basis: folgeBasis(t.eintragId) }));
  const nimm = (r: FamilyRecordUnion, n: (typeof neue)[number] | undefined, tag?: true) => { if (!n) return; aus.set(n.t, { recordId: r.id, felder: n.f, ...(tag ? { tag } : {}) }); belegt.add(r.id); };
  const frei = (n: (typeof neue)[number]) => !aus.has(n.t);
  const schluessel = (r: FamilyRecordUnion) => { const l = lokaleFelder(r); return terminSchluessel(l.title, l.dueAt, l.dueTime); };
  for (const [r, q] of eigen) {
    if (da.has(q.eintragId)) continue;
    const folgen = neue.filter((n) => n.basis === q.eintragId && frei(n)), l = lokaleFelder(r);
    if (folgen.length) {
      // abgehakt, aber durch das Springen auf einer Folge in der Zukunft gelandet: es gehört zur letzten Folge bis heute
      if (r.status === "erledigt" && l.dueAt > heute) { const n = folgen.filter((x) => x.f.dueAt <= heute).pop(); if (n) { nimm(r, n, true); continue; } }
      nimm(r, folgen.find((n) => n.f.dueAt === l.dueAt && n.f.dueTime === l.dueTime) || folgen.find((n) => n.f.dueAt === l.dueAt));
    } else if (weg.has(q.eintragId) && r.status !== "archiviert") {
      const s = schluessel(r); if (s) nimm(r, neue.find((n) => frei(n) && n.t.kalenderId === q.kalenderId && terminSchluessel(n.f.title, n.f.dueAt, n.f.dueTime) === s));
    }
  }
  return aus;
}

/** 2.28.166 (Klaus 01.01.2027): ein Eintrag, den die App selbst in den Kalender gesetzt hat, wurde dort geändert. Verglichen wird mit dem, was sie zuletzt schrieb (`zeit` an der Zuordnung); fehlt das, gilt nichts als geändert.
 *  Aufgaben und Termine übernimmt sie, bei einer Frist fragt sie immer, ebenso, wenn beide Seiten geändert sind. Dass ein Eintrag im Kalender fehlt, ändert hier nichts. */
function eigenerGeaendert(r: FamilyRecordUnion, t: FremdTermin, anbieter: KalenderAnbieter): EinleseSchritt | null {
  const z = (kalenderFelder(r).kalender || []).find((x) => x.anbieter === anbieter && x.eintragId === t.eintragId && x.kalenderId === t.kalenderId), e = soll(r) ? kalenderEintrag(r) : null; if (!z?.zeit || !e || (globalThis as { __eigeneBleibenAlt?: boolean }).__eigeneBleibenAlt /* nur Gegenprobe */) return null;
  if (anbieter === "geraet" && !fristKennungen(r).includes(kennungAus(t.beschreibung || "") || "")) return null; // die Nummer allein sagt nicht, wem der Eintrag gehört
  const dort = zeitStand(t), hier = zeitStand(e); if (dort === z.zeit) return null;
  const roh = felderAus(t), d = r.data as { title?: string; dueAt?: string; dueTime?: string | null; bisTag?: string | null; endeZeit?: string | null }, ms = (x?: string | null) => Date.parse(x || ""), beginn = !t.ganztags && ms(t.beginn) === ms(e.beginn), dauer = !t.ganztags && ms(t.ende) - ms(t.beginn) === ms(e.ende) - ms(e.beginn);
  // Nur was dort wirklich anders ist: eine Frist ohne Uhrzeit steht im Kalender um 9 Uhr, das ist keine Uhrzeit der Frist
  const felder: TerminFelder = { title: (t.titel || "").trim() === e.titel ? d.title || "" : roh.title, dueAt: beginn ? String(d.dueAt).slice(0, 10) : roh.dueAt, dueTime: beginn || (!d.dueTime && roh.dueTime === STANDARD_UHRZEIT) ? d.dueTime || null : roh.dueTime, ...(dauer && !d.endeZeit && !d.bisTag ? { bisTag: null, endeZeit: null } : beginn && dauer ? { bisTag: d.bisTag || null, endeZeit: d.endeZeit || null } : { bisTag: roh.bisTag || null, endeZeit: roh.endeZeit || null }) };
  // Eine Frist ohne Uhrzeit auf „ganztägig“ gestellt: für sie ist es derselbe Tag, es gibt nichts zu fragen
  const dasselbe = t.ganztags && hier === z.zeit && felder.title === (d.title || "") && felder.dueAt === String(d.dueAt).slice(0, 10) && !d.dueTime && !felder.dueTime && !felder.endeZeit && !d.endeZeit && (felder.bisTag || null) === (d.bisTag || null);
  if (dort === hier || dasselbe) return { art: "aendern", recordId: r.id, termin: t, felder, still: true, eigen: true };
  if (hier === z.zeit && r.recordType !== "deadline") return { art: "aendern", recordId: r.id, termin: t, felder, eigen: true };
  return { art: "konflikt", recordId: r.id, termin: t, felder, hier: lokaleFelder(r), hierZeit: r.updatedAt || null, dortZeit: t.geaendert || null, vorschlag: hier === z.zeit ? "dort" : "hier", eigen: true, ...(hier === z.zeit ? { nurDort: true as const } : {}) };
}

/** Plant das Einlesen einer Liste fremder Termine eines Anbieters. */
/** `geloeschteNeu` (Klaus 04.12.2026, Bug: alles gelöscht, Kalender neu verbunden, „Jetzt holen“ – nichts kam): beim Tipp auf „Jetzt holen“ zählt ein
 *  in der Akte gelöschter Termin (Papierkorb) nicht mehr als „schon da“; steht der Eintrag im Kalender noch, kommt er neu herein. Der automatische
 *  Lauf lässt das aus – sonst käme ein gerade gelöschter Termin zurück, bevor der Abgleich ihn im Kalender entfernt hat. Ein lebender Termin mit
 *  derselben Herkunft geht immer vor einem gelöschten. */
export function einlesePlan(records: FamilyRecordUnion[], termine: FremdTermin[], anbieter: KalenderAnbieter, optionen: { geloeschteNeu?: boolean; erledigt?: ErledigtMerker[]; heute?: string; /** 2.28.143: ein Lauf über mehrere Kalender teilt sich, was er schon anlegt */ geplant?: Set<string> } = {}): EinleseSchritt[] {
  const plan: EinleseSchritt[] = [];
  const geplant = optionen.geplant || new Set<string>();
  let kennungen: Set<string> | null = null; const bekannt = () => (kennungen ??= new Set(records.filter((r) => istTermin(r) && !geloescht(r)).flatMap((r) => fristKennungen(r))));
  const quelle = new Map<string, FamilyRecordUnion>();
  for (const r of records) {
    const q = kalenderFelder(r).kalenderQuelle; if (!q || q.anbieter !== anbieter) continue;
    if (optionen.geloeschteNeu && geloescht(r)) continue;
    const da = quelle.get(q.eintragId); if (!da || (geloescht(da) && !geloescht(r))) quelle.set(q.eintragId, r);
  }
  const heute = optionen.heute || tagVon(new Date()), um = umhaengen(records, termine, anbieter, heute), umgehaengt = new Set([...um.values()].map((u) => u.recordId));
  // ein Datensatz, der auf seine Folge zurückgeht, steht nicht mehr an seinem falschen Tag
  const versetzt = new Set([...um.values()].filter((u) => u.tag).map((u) => u.recordId)), ohneVersetzte = versetzt.size ? records.filter((r) => !versetzt.has(r.id)) : records;
  for (const t of termine) {
    const da = quelle.get(t.eintragId), u = um.get(t);
    if (u) { plan.push({ art: "umhaengen", termin: t, ...u }); continue; }
    if (da && t.geloescht && umgehaengt.has(da.id)) continue; // dieselbe Frist steht unter neuer Kennung im Kalender
    if (!da) {
      const mein = t.geloescht ? undefined : records.find((r) => !geloescht(r) && !kalenderFelder(r).kalenderQuelle && (kalenderFelder(r).kalender || []).some((z) => z.anbieter === anbieter && z.eintragId === t.eintragId)), anders = mein && eigenerGeaendert(mein, t, anbieter);
      if (anders) { plan.push(anders); continue; }
      if (t.geloescht || istEigener(t, records, anbieter, optionen.geloeschteNeu)) { if (!t.geloescht) { const k = kennungAus(t.beschreibung || ""); plan.push({ art: "eigener", eintragId: t.eintragId, ...(k && !bekannt().has(k) ? { woanders: true as const } : {}) }); } continue; }
      const felder = felderAus(t), s = terminSchluessel(felder.title, felder.dueAt, felder.dueTime);
      // 2.28.122: schon erledigt/archiviert/gelöscht (auch über einen anderen Anbieter, mit neuer Kennung oder geändertem Titel) → nie neu
      // 2.28.157: archiviert heißt „im Kalender gelöscht“. Steht er hier noch im Kalender und fehlt nur seine Nummer, hat ihn ein anderes Gerät unter einer fremden Nummer nicht gefunden: er gilt wieder.
      const lebt = s && !(globalThis as { __nummernAlt?: boolean }).__nummernAlt ? ohneVersetzte.find((r) => r.status === "archiviert" && !geloescht(r) && geholterTermin(r) && !kalenderFelder(r).kalenderQuelle && terminSchluessel(lokaleFelder(r).title, lokaleFelder(r).dueAt, lokaleFelder(r).dueTime) === s) : undefined;
      if (lebt && !ohneVersetzte.some((r) => lebenderTermin(r) && terminSchluessel(lokaleFelder(r).title, lokaleFelder(r).dueAt, lokaleFelder(r).dueTime) === s)) { plan.push({ art: "doppelt", recordId: lebt.id, termin: t, felder }); continue; }
      // Eintrag einer Schwester-App (2.28.163): eine Frist ohne Uhrzeit steht im Kalender um 9 Uhr, hier aber ohne
      const schwester = herkunft(t.beschreibung) === "andere" && !(globalThis as { __schwesterAlt?: boolean }).__schwesterAlt /* nur Gegenprobe */, ohneZeit = schwester && felder.dueTime === STANDARD_UHRZEIT ? { ...felder, dueTime: null } : null, merker = optionen.erledigt?.filter((m) => !versetzt.has(m.id));
      const fertig = erledigtTreffer(ohneVersetzte, merker, anbieter, t, felder, optionen) || (ohneZeit && erledigtTreffer(ohneVersetzte, merker, anbieter, t, ohneZeit, optionen));
      if (fertig) { plan.push({ art: "erledigt", recordId: fertig.recordId, termin: t, felder }); continue; }
      const vorhanden = schonDa(ohneVersetzte, felder.title, felder.dueAt, felder.dueTime) || (ohneZeit && schonDa(ohneVersetzte, felder.title, felder.dueAt, null));
      // vergangene Folge einer Serie (2.28.137) und seit 2.28.143 jeder vergangene Termin (bis zum letzten Tag gerechnet): nicht nachträglich als offen anlegen
      if (!vorhanden && (vergangenesAlt() ? !serieAlt() && folgeBasis(t.eintragId) && felder.dueAt < heute : (felder.bisTag || felder.dueAt) < heute)) continue;
      // Derselbe Termin steht in beiden Akten, jede mit eigenem Eintrag (2.28.163): der hiesige bleibt der eigene. Bekäme er den fremden als Herkunft, gingen Änderungen und „erledigt“ nie mehr in den Kalender.
      const hatEigenen = !(globalThis as { __doppeltAlt?: boolean }).__doppeltAlt /* nur Gegenprobe */ && vorhanden && records.some((r) => r.id === vorhanden && !kalenderFelder(r).kalenderQuelle && (kalenderFelder(r).kalender || []).some((z) => z.anbieter === anbieter && z.eintragId !== t.eintragId));
      // … und auch ohne eigenen Eintrag nie den der Schwester-App: hakte sie ihn ab, wäre die eigene Frist archiviert. Nur ein Termin, der selbst aus dem Kalender kam, bekommt hier seine Nummer.
      const eigeneFrist = schwester && vorhanden && ohneVersetzte.some((r) => r.id === vorhanden && !kalenderFelder(r).kalenderQuelle && !geholterTermin(r));
      if (hatEigenen || eigeneFrist) { plan.push({ art: "gleich", recordId: vorhanden! }); continue; }
      if (vorhanden) { plan.push({ art: "doppelt", recordId: vorhanden, termin: t, felder }); continue; }
      if (s && geplant.has(s)) { plan.push({ art: "doppelt", recordId: null, termin: t, felder }); continue; }
      if (s) geplant.add(s);
      plan.push({ art: "anlegen", termin: t, felder, ...(optionen.geloeschteNeu ? { geloeschteNeu: true } : {}) }); continue;
    }
    if (geleert(da)) { plan.push({ art: "gleich", recordId: da.id }); continue; } // endgültig gelöscht: nie mehr nachfragen, auch wenn er im Kalender verschoben wird
    const q = kalenderFelder(da).kalenderQuelle!;
    if (t.geloescht) { if (da.status !== "archiviert") plan.push({ art: "archivieren", recordId: da.id, termin: t }); else plan.push({ art: "gleich", recordId: da.id }); continue; }
    const hier = lokaleFelder(da), dort = felderAus(t);
    const hierGeaendert = lokalStand(hier) !== q.standLokal, dortGeaendert = q.geschrieben && !eigeneAlt() ? zeitStand(t) !== q.geschrieben : fremdStand(t) !== q.stand;
    if (!dortGeaendert) { plan.push(endeFehlt(da, dort) ? { art: "ergaenzen", recordId: da.id, termin: t, felder: dort } : { art: "gleich", recordId: da.id }); continue; }
    if (!serieAlt() && hier.title.trim() === dort.title && hier.dueAt === dort.dueAt && hier.dueTime === dort.dueTime) { plan.push({ art: "aendern", recordId: da.id, termin: t, felder: dort, still: true }); continue; }
    if (!hierGeaendert) { plan.push({ art: "aendern", recordId: da.id, termin: t, felder: dort }); continue; }
    const hz = da.updatedAt || null, dz = t.geaendert || null;
    plan.push({ art: "konflikt", recordId: da.id, termin: t, felder: dort, hier, hierZeit: hz, dortZeit: dz, vorschlag: hz && dz && dz > hz ? "dort" : "hier" });
  }
  return plan;
}

export function quelleAus(t: FremdTermin, anbieter: KalenderAnbieter, felder: TerminFelder, kalenderName?: string): KalenderQuelle {
  return mitVermerk({ anbieter, kalenderId: t.kalenderId, eintragId: t.eintragId, stand: fremdStand(t), standLokal: lokalStand(felder), am: new Date().toISOString(), kalenderName: kalenderName || null });
}
export function einleseZaehlung(plan: EinleseSchritt[]) {
  const z: Record<"anlegen" | "aendern" | "archivieren" | "konflikte" | "gleich" | "eigene" | "doppelt" | "ergaenzen" | "erledigt", number> & { still?: number } = { anlegen: 0, aendern: 0, archivieren: 0, konflikte: 0, gleich: 0, eigene: 0, doppelt: 0, ergaenzen: 0, erledigt: 0 };
  for (const s of plan) { if (s.art === "erledigt") z.erledigt++; else if (s.art === "doppelt") z.doppelt++; else if (s.art === "ergaenzen") z.ergaenzen++; else if (s.art === "umhaengen" || (s.art === "aendern" && s.still)) z.still = (z.still || 0) + 1; else if (s.art === "anlegen") z.anlegen++; else if (s.art === "aendern") z.aendern++; else if (s.art === "archivieren") z.archivieren++; else if (s.art === "konflikt") z.konflikte++; else if (s.art === "gleich") z.gleich++; else z.eigene++; }
  return z;
}

/** 2.28.124 (Klaus: grüne Meldung „Kalender geholt: 0 neu …, 0 geändert, 0 archiviert“): das stille Holen meldet sich nur, wenn sich in der
 *  Akte etwas geändert hat. Gegenprobe-Schalter `__kalenderNullAlt`: alter Stand (meldet immer). */
export function einleseGeaendert(z: { angelegt: number; geaendert: number; archiviert: number; konflikteDort?: number; konflikteHier?: number; doppelt?: number; ergaenzt?: number; erledigt?: number }): boolean {
  if ((globalThis as { __kalenderNullAlt?: boolean }).__kalenderNullAlt) return true;
  return z.angelegt + z.geaendert + z.archiviert + (z.konflikteDort || 0) + (z.konflikteHier || 0) + (z.doppelt || 0) + (z.ergaenzt || 0) + (z.erledigt || 0) > 0;
}
