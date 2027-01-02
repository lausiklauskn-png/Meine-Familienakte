/**
 * Nummern des Gerätekalenders gehören zu genau einem Gerät (Befund 31.12.2026, 2.28.157). Android vergibt Kalendern und Terminen eigene laufende Nummern; auf einem zweiten Gerät steht unter derselben
 * Nummer ein ganz anderer Termin. Bis 2.28.156 reisten sie beim Abgleich mit: das andere Gerät hätte den fremden Termin geändert oder gelöscht und geholte Termine archiviert.
 *  - Jede Nummer trägt das Gerät, das sie vergab (`geraet`). Alles Übrige sieht nur die eigenen (`kalenderFelder` in lib/kalender.ts).
 *  - Beim Abgleich bleiben sie hier (`ohneNummern`, `mitNummern`).
 *  - Nummern ohne oder mit fremdem Vermerk (ältere Fassung, eingelesene Sicherung) gelten erst, wenn der Eintrag im Kalender wirklich dieser Termin ist (`nummernKlaeren`), sonst fallen sie weg. Der Kalender wird dabei nie geändert.
 * Google, Microsoft und Kalenderdatei haben Kennungen, die überall gelten; für sie ändert sich nichts. Reine Rechnung ohne Netz und Speicher.
 */
import { fremdStand, lokalStand, zeitStand } from "./kalender-einlesen.ts";
import { fristKennungen, istTermin, kalenderEintrag, kalenderFelder, kennungAus, soll, type EintragOptionen, type KalenderFelder, type KalenderQuelle, type KalenderZuordnung } from "./kalender.ts";
import { eigeneNummer, eigenOderAlt, geraetFuerNummern, mitVermerk } from "./kalender-geraet.ts";
import type { FamilyRecordUnion } from "./family-data-model.ts";

type Daten = Record<string, unknown> & KalenderFelder;
type Eintrag = { id: string } & Record<string, unknown>;
const vomGeraet = (z: { anbieter?: string } | null | undefined) => z?.anbieter === "geraet";
const alt = () => !!(globalThis as { __nummernAlt?: boolean }).__nummernAlt; // Schalter: Gegenprobe
const felder = (d: Daten) => { const x = d as { title?: string; dueAt?: string; dueTime?: string | null }; return { title: (x.title || "").trim(), dueAt: x.dueAt || "", dueTime: x.dueTime || null }; };
const daten = (x: Eintrag): Daten | null => (x.data && typeof x.data === "object" ? (x.data as Daten) : null);

/** Ein Datensatz, wie er dieses Gerät verlässt: ohne Nummern des Gerätekalenders. */
export function ohneNummern<T extends Eintrag>(x: T): T {
  const d = daten(x); if (!d || alt() || !(d.kalenderAnkunft !== undefined || vomGeraet(d.kalenderQuelle) || vomGeraet(d.kalenderWahl) || (Array.isArray(d.kalender) && d.kalender.some(vomGeraet)))) return x;
  const n: Daten = { ...d }; delete n.kalenderAnkunft; if (vomGeraet(n.kalenderQuelle)) delete n.kalenderQuelle; if (vomGeraet(n.kalenderWahl)) delete n.kalenderWahl;
  if (Array.isArray(n.kalender)) { const rest = n.kalender.filter((z) => !vomGeraet(z)); if (rest.length || !n.kalender.length) n.kalender = rest; else delete n.kalender; }
  return { ...x, data: n };
}
/** Übernimmt `dort`; die Nummern dieses Geräts bleiben. Fehlt dort eine Verbindung zum Kalender ganz, bleibt die hiesige; `null` und die leere Liste heißen: dort bewusst gelöst. */
export function mitNummern<T extends Eintrag>(dort: T, hier: Eintrag | undefined): T {
  if (alt()) return dort; dort = ohneNummern(dort); const h = hier && daten(hier), d = daten(dort); if (!h || !d) return dort;
  const n: Daten = { ...d }, eigene = (h.kalender || []).filter(vomGeraet), uebrige = d.kalender === undefined ? (h.kalender || []).filter((z) => !vomGeraet(z)) : d.kalender;
  if (vomGeraet(h.kalenderQuelle) || d.kalenderQuelle === undefined) { if (h.kalenderQuelle !== undefined) n.kalenderQuelle = h.kalenderQuelle; }
  // Einen geholten Termin ändert im Kalender nur das Gerät, an dem er geändert wurde; über das Konto kommt es ohnehin an. Was der Abgleich bringt, schreibt dieses Gerät nie in den echten Termin (es könnte ein
  // überschriebener Eintrag aus 2.28.156 sein). Sind Titel und Tag beide anders, ist es gar nicht derselbe Termin: dann gehört auch die Nummer nicht mehr dazu.
  const q = n.kalenderQuelle, neu = q && vomGeraet(q) ? felder(n) : null, vorher = felder(h); if (q && neu && lokalStand(neu) !== lokalStand(vorher)) { if (neu.title !== vorher.title && neu.dueAt !== vorher.dueAt) { delete n.kalenderQuelle; eigene.splice(0, eigene.length, ...eigene.filter((z) => z.eintragId !== q.eintragId)); } else n.kalenderQuelle = { ...q, standLokal: lokalStand(neu) }; }
  if (eigene.length || uebrige.length) n.kalender = [...uebrige, ...eigene]; else if (h.kalender !== undefined && d.kalender === undefined) n.kalender = [];
  if (h.kalenderAnkunft !== undefined) n.kalenderAnkunft = h.kalenderAnkunft;
  if (d.kalenderWahl === undefined && vomGeraet(h.kalenderWahl)) n.kalenderWahl = h.kalenderWahl;
  return { ...dort, data: n };
}

/** Eine Frist kommt neu von einem anderen Gerät. Hängen beide am selben Konto, steht sie bald auch hier im Kalender: so lange legt dieses Gerät keinen zweiten Eintrag an. */
export function angekommen<T extends Eintrag>(x: T, jetzt: string): T { const d = daten(x); return d?.kalenderEintragen === true && !alt() ? { ...x, data: { ...d, kalenderAnkunft: jetzt } } : x; }
export const WARTEN_MS = 2 * 3600_000;
export const wartetNoch = (r: FamilyRecordUnion, jetzt = Date.now()) => { const am = Date.parse(kalenderFelder(r).kalenderAnkunft || ""); return am <= jetzt && jetzt - am < WARTEN_MS; };

/** Was der Kalender unter einer Nummer wirklich hat. */
export type ImKalender = { kalenderId: string; titel: string; beginn: string; ende: string | null; ganztags: boolean; beschreibung: string; uid: string; /** Minuten vor dem Beginn; fehlt bei einer älteren Hülle */ erinnerungen?: number[] };
const ungeklaert = (z: { anbieter?: string; geraet?: string } | null | undefined) => vomGeraet(z) && !eigeneNummer(z as KalenderZuordnung);
/** Nummern, die noch niemand geprüft hat. Leer = nichts zu tun. */
export function offeneNummern(records: FamilyRecordUnion[]): string[] {
  if (alt() || !geraetFuerNummern()) return []; const aus = new Set<string>();
  for (const r of records) { if (!istTermin(r)) continue; const d = r.data as KalenderFelder; if (ungeklaert(d.kalenderQuelle)) aus.add(d.kalenderQuelle!.eintragId); for (const z of d.kalender || []) if (ungeklaert(z)) aus.add(z.eintragId); if (ungeklaert(d.kalenderWahl)) aus.add(""); }
  return [...aus];
}
const kern = (t: unknown) => String(t || "").trim().slice(0, 200);
const ortsTag = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
function geholtIstDieser(r: FamilyRecordUnion, q: KalenderQuelle, e: ImKalender | undefined): boolean {
  if (!e || e.kalenderId !== q.kalenderId || eigenOderAlt(e.beschreibung)) return false; const d = r.data as { title?: string; dueAt?: string; dueTime?: string | null };
  // Nur wenn Titel, Tag und Uhrzeit alle stimmen. Weicht etwas ab, kann der Eintrag beim Abgleich überschrieben worden sein, und die App schriebe das Falsche in den echten Termin; lieber ohne Verbindung, das Holen findet ihn neu.
  if (kern(e.titel) !== kern(d.title)) return false;
  // eine Folge der Serie: ihr Beginn steht in der Kennung, unter der Nummer steht der Beginn der ganzen Serie
  if (q.eintragId.includes("#")) { const b = new Date(Number(q.eintragId.split("#")[1])), s = (e.ganztags ? b.toISOString() : ortsTag(b)).slice(0, 10); return s === String(d.dueAt || "").slice(0, 10); }
  const t = new Date(e.beginn), hhmm = `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; return (e.ganztags ? e.beginn.slice(0, 10) : ortsTag(t)) === String(d.dueAt || "").slice(0, 10) && (e.ganztags ? "" : hhmm) === String(d.dueTime || "").slice(0, 5);
}
/** Trägt der Eintrag eine Kennung, entscheidet sie. Ältere tragen keine: dann müssen Titel UND Beginn stimmen (die „Miete“ vom Januar ist nicht die vom Februar). */
function eigenerIstDieser(r: FamilyRecordUnion, z: KalenderZuordnung, e: ImKalender | undefined): boolean {
  if (!e || e.kalenderId !== z.kalenderId || !eigenOderAlt(e.beschreibung)) return false; const k = kennungAus(e.beschreibung); if (k) return fristKennungen(r).includes(k);
  const soll = kalenderEintrag(r); return !!soll && kern(e.titel) === kern(soll.titel) && Date.parse(e.beginn) === Date.parse(soll.beginn);
}
/** Darf die App einen geholten Termin im Kalender ändern? Nur, wenn dort noch steht, was sie zuletzt schrieb, sonst was sie zuletzt las. Nach einem eigenen Schreiben zählt der gelesene Stand nicht mehr:
 *  wer den Termin im Kalender auf die alte Zeit zurückstellt, hat ihn geändert (Fund HS-WPP 2, 01.01.2027). Für eine Folge einer Serie gehört die Folge selbst hierher, nicht der Eintrag der Serie. */
export function geholtSteht(q: KalenderQuelle, e: ImKalender | undefined): boolean {
  if (!e || e.kalenderId !== q.kalenderId) return false;
  const t = { eintragId: q.eintragId, kalenderId: e.kalenderId, titel: e.titel, beginn: e.beginn, ende: e.ende, ganztags: e.ganztags };
  return [t, ...(t.ende ? [] : [{ ...t, ende: t.beginn }])].some((x) => q.geschrieben ? zeitStand(x) === q.geschrieben : fremdStand(x) === q.stand);
}
/** Prüft ungeklärte Nummern gegen den Kalender dieses Geräts und trägt sie als eigene ein oder nimmt sie weg. Ändert `records`; gibt an, was geschah. `kalender` = Kalender dieses Geräts (id, name). */
export function nummernKlaeren(records: FamilyRecordUnion[], da: Map<string, ImKalender>, kalender: Array<{ id: string; name: string }>): { eigen: number; weg: Array<{ id: string; eintragId: string }>; wieder: string[] } {
  const aus = { eigen: 0, weg: [] as Array<{ id: string; eintragId: string }>, wieder: [] as string[] };
  const vergeben = new Set(records.flatMap((r) => (istTermin(r) ? [(r.data as KalenderFelder).kalenderQuelle, ...((r.data as KalenderFelder).kalender || [])] : []).filter((z) => vomGeraet(z) && !ungeklaert(z)).map((z) => z!.eintragId))); // ein Eintrag gehört nie zwei Fristen
  for (const r of records) {
    if (!istTermin(r)) continue; const d = r.data as unknown as Daten, q = d.kalenderQuelle; let geholt = false;
    if (q && ungeklaert(q)) { if (!vergeben.has(q.eintragId) && geholtIstDieser(r, q, da.get(q.eintragId))) { vergeben.add(q.eintragId); d.kalenderQuelle = mitVermerk(q); geholt = true; aus.eigen++; } else { delete d.kalenderQuelle; aus.weg.push({ id: r.id, eintragId: q.eintragId }); } }
    if ((d.kalender || []).some(ungeklaert)) d.kalender = d.kalender!.flatMap((z) => { if (!ungeklaert(z)) return [z]; if (geholt && z.eintragId === q!.eintragId) return [mitVermerk(z)]; if (!vergeben.has(z.eintragId) && eigenerIstDieser(r, z, da.get(z.eintragId))) { vergeben.add(z.eintragId); aus.eigen++; return [mitVermerk(z)]; } aus.weg.push({ id: r.id, eintragId: z.eintragId }); return []; });
    const w = d.kalenderWahl; if (w && ungeklaert(w)) { const k = kalender.find((x) => x.id === w.kalenderId && x.name === w.name) || kalender.filter((x) => x.name === w.name)[0]; if (k) d.kalenderWahl = mitVermerk({ ...w, kalenderId: k.id }); else delete d.kalenderWahl; }
    // Archiviert wird ein Termin nur, wenn er im Kalender fehlt (im Papierkorb trägt er `geloeschtAm`). Fand ihn das andere Gerät unter der fremden Nummer nicht, hier steht er aber noch, gilt er wieder.
    if (geholt && r.status === "archiviert" && !d.geloeschtAm) { r.status = "offen"; aus.wieder.push(r.id); }
  }
  return aus;
}

export type Ueberzaehlig = { eintragId: string; kalenderId: string; titel: string; beginn: string; kennungen: string[]; /** ganze Beschreibung, um vor dem Löschen zu sehen, ob er noch so dasteht */ beschreibung: string; /** was außer dem Satz der App darin steht */ notiz: string; /** ohne Kennung (Altbestand): kann auch von der anderen Akten-App am selben Kalender stammen */ unsicher: boolean; /** Titel, Beginn, Ende, Erinnerungen und Text wie von der App geschrieben. Sonst hat ihn vielleicht der Nutzer kopiert oder verschoben, samt Notiz */ gleich: boolean; /** wie beim Lesen; fehlt, was der Kalender nicht liefert */ ende?: string | null; erinnerungen?: number[]; /** was außer Titel, Beginn und Notiz abweicht, in Worten */ abweichung?: string };
/** Was der Nutzer zum Satz der App dazugeschrieben hat. Im Zweifel zählt es als seins. */
export const eigenerText = (beschreibung: string | null | undefined) => (beschreibung || "").replace(/Aus der Familienakte(?: \([A-Z]+-\d+\)|\. Einzelheiten nur in der App)\.?(?: Kennung [0-9a-f]{16}\b)?\.?(?: Aus (?:Meiner Familienakte|der Privaten Akte|Private Brain)\b)?/, "").replace(/^[\s.·-]+/, "").trim();
/** Steht der Eintrag so da, wie die App ihn für diese Frist schreibt? Geschützte heißen dort „Frist“ oder „Aufgabe“. */
const wieFrist = (r: FamilyRecordUnion, t: { titel: string; beginn: string }) => { const s = kalenderEintrag(r); return !!s && [kern(s.titel), "Frist", "Aufgabe"].includes(kern(t.titel)) && Date.parse(s.beginn) === Date.parse(t.beginn); };
const dieselben = (a: readonly number[], b: readonly number[]) => [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
/** 2.28.169 (Fund einer unabhängigen Prüfung: länger gemacht oder mit eigener Erinnerung stand er unter „Ganz gleich“): weicht Ende oder Erinnerung ab? Nur, soweit der Kalender sie liefert. */
const abweichung = (r: FamilyRecordUnion, t: { beginn: string; ende?: string | null; erinnerungen?: number[] }, opt: EintragOptionen): string => {
  const s = (globalThis as { __endeEgalAlt?: boolean }).__endeEgalAlt /* nur Gegenprobe */ ? null : kalenderEintrag(r, opt); if (!s) return ""; const dauer = Date.parse(t.ende || "") - Date.parse(t.beginn); // verschoben, aber gleich lang: das Ende ist nicht „anders“
  return [Number.isFinite(dauer) && dauer !== Date.parse(s.ende) - Date.parse(s.beginn) ? "anderes Ende" : "", t.erinnerungen && !dieselben(t.erinnerungen, s.erinnerungen) ? "andere Erinnerung" : ""].filter(Boolean).join(", ");
};
/** Steht der Eintrag noch so da wie in der Liste? Erst dann darf er weg. */
export const nochSo = (t: Ueberzaehlig, da: Pick<ImKalender, "titel" | "beginn" | "ende" | "beschreibung" | "erinnerungen">) => da.titel === t.titel && Date.parse(da.beginn) === Date.parse(t.beginn) && da.beschreibung === t.beschreibung && ((globalThis as { __endeEgalAlt?: boolean }).__endeEgalAlt /* nur Gegenprobe */ || ((!t.ende || !da.ende || Date.parse(da.ende) === Date.parse(t.ende)) && (!t.erinnerungen || !da.erinnerungen || dieselben(t.erinnerungen, da.erinnerungen))));
/** 2.28.158: Einträge der Akte, die im Kalender zu viel sind (Altbestand von zwei Geräten am selben Konto): dieselbe Frist steht dort schon mit einem anderen Eintrag, oder sie ist hier nicht mehr offen.
 *  Erkannt an der Kennung; ohne Kennung nur, wenn Titel und Beginn mit einem zugeordneten Eintrag der Akte gleich sind. Termine des Nutzers und Einträge anderer Fristen oder Apps mit eigener Kennung kommen nie vor. */
export function ueberzaehlige(records: FamilyRecordUnion[], termine: Array<{ eintragId: string; kalenderId: string; titel: string; beginn: string; beschreibung?: string | null; ende?: string | null; erinnerungen?: number[] }>, opt: EintragOptionen = {}): Ueberzaehlig[] {
  const zugeordnet = new Set<string>(), nach = new Map<string, FamilyRecordUnion>();
  for (const r of records) { if (!istTermin(r)) continue; const f = kalenderFelder(r); for (const z of [f.kalenderQuelle, ...(f.kalender || [])]) if (vomGeraet(z)) zugeordnet.add(z!.eintragId); for (const k of fristKennungen(r)) nach.set(k, r); }
  const eigene = termine.filter((t) => eigenOderAlt(t.beschreibung) && !t.eintragId.includes("#")), da = eigene.filter((t) => zugeordnet.has(t.eintragId)), daheim = new Set(da.map((t) => t.eintragId));
  return eigene.filter((t) => !zugeordnet.has(t.eintragId)).flatMap((t) => {
    const k = kennungAus(t.beschreibung || ""), r = k ? nach.get(k) : undefined;
    const zuViel = k ? !!r && (!soll(r) || (kalenderFelder(r).kalender || []).some((z) => daheim.has(z.eintragId))) : da.some((x) => x.kalenderId === t.kalenderId && kern(x.titel) === kern(t.titel) && Date.parse(x.beginn) === Date.parse(t.beginn));
    const mehr = r ? abweichung(r, t, opt) : "";
    return zuViel ? [{ eintragId: t.eintragId, kalenderId: t.kalenderId, titel: t.titel, beginn: t.beginn, kennungen: r ? fristKennungen(r) : [], beschreibung: t.beschreibung || "", notiz: eigenerText(t.beschreibung), unsicher: !k, gleich: !!r && wieFrist(r, t) && !mehr && !eigenerText(t.beschreibung), ...(t.ende ? { ende: t.ende } : {}), ...(t.erinnerungen ? { erinnerungen: t.erinnerungen } : {}), ...(mehr ? { abweichung: mehr } : {}) }] : [];
  });
}
