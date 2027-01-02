/**
 * Übernahme aus dem Datei-Organizer (Klaus 16.11.2026): liegt im Eingangsordner eine `organizer-index.json`, reisen die
 * Angaben des Organizers als Vorschlag mit jeder Datei mit – an derselben Stelle wie die Vorschläge anderer Apps
 * („Vorschläge aus …“ im Prüf-Fenster, `UebergabeVorschlag`). Nichts wird ohne Bestätigung übernommen, nichts überschrieben.
 * Was der Organizer als doppelt markiert hat, wird nicht geholt, wenn das Gegenstück im selben Ordner liegt.
 * Rein, ohne Browser. Der Index ist fremder Inhalt: nur schlichte Texte, feste Längen, keine Pfade.
 */
import { schemaTitel, type SchemaAngaben } from "./schema-name.ts";
import { bereinigtVonLesen, fassungAlt, fassungVonLesen, herkunftLesen, organizerHerkunftAlt } from "./organizer-aktualisieren.ts";
import { lohnDatum, monatWort, nurNieDatum, titelMitDatum } from "./lohn-datum.ts";
import type { UebergabeVorschlag } from "./uebergabe-vorschlaege";
import type { KiAblage } from "./ki-sortieren-eingang";
import { titelSchlecht } from "../stapel-werkzeug/kern/lesbar.ts";
import { notizAusTeilen } from "./notiz-teil.ts";
import { betraegeAusIndex, betraegeNotiz } from "./betraege.ts";

export const ORGANIZER_INDEX = "organizer-index.json";
export const ORGANIZER_QUELLE = "Datei-Organizer";
/** Der Index trägt auf Wunsch den gelesenen Text jeder Datei – darum großzügig, aber begrenzt. */
export const ORGANIZER_INDEX_MAX = 64 * 1024 * 1024;

export type OrganizerDatei = { name: string; size: number };
export type OrganizerUebernahme = {
  ok: boolean; grund?: string;
  /** Schlüssel `name|größe` (Name klein geschrieben). */
  /** offen: 2.28.121 A3 – warum die Datei nicht „fertig“ ist (genaues Feld), nur ohne `fertig`. */
  /** `text` (2.28.122): vom Organizer gelesener Text der ganzen Datei – die Akte liest dann nicht ein zweites Mal */
  vorschlaege: Map<string, { vorschlag: UebergabeVorschlag; hinweis: string; fertig?: KiAblage; offen?: string; text?: string }>;
  /** Dateien, die der Organizer als doppelt markiert hat und deren Gegenstück im selben Ordner liegt. */
  doppelt: Set<string>;
};

export const organizerSchluessel = (f: OrganizerDatei) => `${f.name.toLocaleLowerCase("de")}|${f.size}`;
const plain = (v: unknown, max: number) => typeof v === "string" && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v) ? v.trim() : "";
const datum = (v: unknown) => { const s = plain(v, 40); const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? `${m[3]}.${m[2]}.${m[1]}` : ""; };
/** Text aus dem Index: Zeilenwechsel/Tab bleiben, andere Steuerzeichen fallen weg, höchstens 300 000 Zeichen (wie dokumentTextLesen). */
// 2.28.122: der Seitenvorschub (\f) bleibt – er trennt die Seiten im vollen Text (lib/volltext.ts, Seitenbereiche)
export const organizerText = (v: unknown) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000e-\u001f\u007f]/g, "").slice(0, 300000).trim() : "";
const leer = (): OrganizerUebernahme => ({ ok: false, vorschlaege: new Map(), doppelt: new Set() });
const FELD_NAME: Record<string, string> = { kategorie: "Bereich", schriftstueck: "Art", absender: "Absender", datum: "Datum", frist: "Frist", betrag: "Betrag", betrifft: "Person" };

export const ORGANIZER_ABLAGE_QUELLE = "Datei-Organizer";
const isoTag = (v: unknown) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(typeof v === "string" ? v : ""); return m ? `${m[1]}-${m[2]}-${m[3]}` : ""; };
/** Erinnerung drei Tage vor der Frist um 9 Uhr, ist das schon vorbei, am Tag selbst um 9 Uhr. */
export function erinnerungVor(frist: string, heute: string): string { const d = new Date(`${frist}T09:00:00`); const vor = new Date(d.getTime() - 3 * 86400000); return (vor.toISOString().slice(0, 10) > heute ? vor : d).toISOString(); }

/** 121 B (Klaus 15.12.2026: „20261211 2342 – Brief 9 von 10“ in der Bibliothek): der Name aus dem Organizer, wenn er etwas sagt;
 *  sonst „Art · Absender · TT.MM.JJJJ“ (z. B. „Bescheinigung · DEKRA · 02.04.2024“); nie „Brief n von m“. Fehlt alles: leer. */
/** 2.28.124 (Klaus' Eingangsliste nach der Übergabe): Titelteile säubern – kein Trennstrich am Ende („Muster Werbe-“), kein Zeitraum als
 *  Titelteil („ab 01.02.1997“, „vom … bis …“, „seit …“), kein Datum doppelt, kein Teil doppelt. „&“ bleibt. Gegenprobe `__titelSaeubernAlt`. */
const ZEITRAUM = /\s*\b(?:ab|seit|vom|von|bis)\s+\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}(?:\s*(?:bis|[–-])\s*\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4})?/gi;
export function titelSaeubern(titel: string): string {
  if ((globalThis as { __titelSaeubernAlt?: boolean }).__titelSaeubernAlt) return titel;
  const gesehen = new Set<string>();
  return titel.split(/\s+·\s+/).map((t) => t.replace(ZEITRAUM, "").replace(/\s*[-–]+\s*$/, "").replace(/\s{2,}/g, " ").trim())
    .filter((t) => { const k = t.toLocaleLowerCase("de"); if (!t || gesehen.has(k)) return false; gesehen.add(k); return true; }).join(" · ");
}
export function ablageTitel(o: { art?: string | null; absender?: string | null; datum?: string | null }): string {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(o.datum || "");
  const abs = o.absender && o.absender !== "unbekannt" ? o.absender.trim() : "";
  // 2.28.132 (HS5/Klaus 20.12.: ein Titel bestand nur aus dem Datum): ohne Art und Absender „Unterlage · Datum“
  const art = o.art?.trim() || (!abs && d && !nurDatumAlt() ? "Unterlage" : "");
  return titelSaeubern([art, abs, d ? `${d[3]}.${d[2]}.${d[1]}` : ""].filter(Boolean).join(" · "));
}
const nurDatumAlt = () => !!(globalThis as { __titelNurDatumAlt?: boolean }).__titelNurDatumAlt;
/** Nur ein Datum („15.03.2002“, „2002-03-15“, „15.03.2002 · 16.03.2002“) – kein Titel. */
const NUR_DATUM = /^(\d{1,2}\.\d{1,2}\.\d{2,4}|\d{4}-\d{2}-\d{2})(\s*·\s*(\d{1,2}\.\d{1,2}\.\d{2,4}|\d{4}-\d{2}-\d{2}))*$/;
/** 2.28.124 (Klaus, Tablet 2.28.123: „Arbeitsverhältnis · Muster Post AG · 17.12.2026“ bei einer Unterlage ohne Briefdatum): das Datum aus
 *  dem Index gilt nur als Briefdatum, wenn es nicht der Übergabetag ist – es sei denn, du hast es im Organizer selbst bestätigt. Ein Titel
 *  aus dem Organizer verliert ein angehängtes Datum, das nicht dieses Briefdatum ist. Gegenprobe-Schalter `__titelDatumAlt`. */
const titelDatumAlt = () => !!(globalThis as { __titelDatumAlt?: boolean }).__titelDatumAlt;
export function briefDatum(r: Record<string, unknown>, heute: string): string {
  const tag = isoTag(r.datum); if (!tag || titelDatumAlt()) return tag;
  const sicherheit = r.sicherheit && typeof r.sicherheit === "object" ? r.sicherheit as Record<string, unknown> : {};
  return tag !== heute || sicherheit.datum === "von dir" ? tag : "";
}
/** 2.28.169: bei einer Gehalts-, Lohn- oder Rentenabrechnung zählt der Abrechnungsmonat auf dem Blatt. Der Organizer nimmt manchmal das Eintrittsdatum (er kennt nicht jeden Aufbau);
 *  hier wird es beim Übernehmen berichtigt, auch im Titel. Ein Datum, das du dort bestätigt hast, und ein von Hand vergebener Name bleiben. */
function lohnBerichtigt(r: Record<string, unknown>): Record<string, unknown> {
  const text = organizerText(r.text), alt = isoTag(r.datum), sicherheit = r.sicherheit && typeof r.sicherheit === "object" ? r.sicherheit as Record<string, unknown> : {};
  const l = text && sicherheit.datum !== "von dir" ? lohnDatum(text, { art: plain(r.schriftstueck, 100) }) : null; if (!l) return r;
  const gruende = r.gruende && typeof r.gruende === "object" ? r.gruende as Record<string, unknown> : {};
  if (!l.monat) return alt && nurNieDatum(text, alt) ? { ...r, datum: l.datum || "" } : r;
  if (alt.slice(0, 7) === l.monat) return r;
  const name = plain(r.titel, 200) || (plain(r.name, 255).split(/[\\/]/).pop() || "").replace(/\.[a-z0-9]{2,5}$/i, ""), titel = alt && r.titelVonHand !== true ? titelMitDatum(name, alt, l.datum!) : null;
  return { ...r, datum: l.datum, gruende: { ...gruende, datum: `Abrechnungsmonat ${monatWort(l.datum!)}` }, ...(titel ? { titel } : {}) };
}
/** Angaben des Index für den Namensbaustein; ein Datum „bitte prüfen“ steht nie im Namen. */
function schemaAngaben(r: Record<string, unknown>, art: string, absender: string, brief: string): SchemaAngaben {
  const sicher = (r.sicherheit || {}) as Record<string, unknown>, grund = (r.gruende || {}) as Record<string, unknown>, z = (r.zeitraum || {}) as Record<string, unknown>;
  return { art, absender, datum: brief, datumSicher: sicher.datum !== "bitte prüfen", datumGrund: plain(grund.datum, 200), person: sicher.betrifft === "bitte prüfen" ? null : plain(r.betrifft, 80), konto: plain(r.konto, 80),
    zeitraum: isoTag(z.von) && isoTag(z.bis) ? { von: isoTag(z.von), bis: isoTag(z.bis) } : null, text: organizerText(r.text) };
}
/** 2.28.141 (HS5/Klaus 23.12.2026): ab 0.4.59 sagt der Index je Datei, ob der Name im Organizer von Hand vergeben wurde (`titelVonHand`). Ja → er bleibt genau so; nein → Titel nach dem
 *  Schema, sobald Art und Absender oder Datum bekannt sind („RG-4711 final (2)“ → „Rechnung · … · …“), außer der Name besteht schon aus Teilen („… · …“); fehlt das Feld (älterer
 *  Organizer), bleibt alles wie bisher. Gegenprobe `__titelVonHandAlt`. */
function organizerTitel(r: Record<string, unknown>, _dateiname: string, art: string, absender: string, brief: string): string {
  if (typeof r.titelVonHand === "boolean" && !(globalThis as { __titelVonHandAlt?: boolean }).__titelVonHandAlt) {
    const eigen = (plain(r.titel, 200) || (plain(r.name, 255).split(/[\\/]/).pop() || "").replace(/\.[a-z0-9]{2,5}$/i, "")).trim();
    if (r.titelVonHand && eigen) return eigen;
    const schema = /\s·\s/.test(eigen) ? null : schemaTitel(schemaAngaben(r, art, absender, brief)); if (schema) return schema;
  }
  // Endung nur vom Dateinamen abschneiden – am Titel wäre „.2026“ aus „17.12.2026“ sonst eine „Endung“ (Fund 2.28.124)
  let name = (plain(r.titel, 200) || (plain(r.name, 255).split(/[\\/]/).pop() || "").replace(/\.[a-z0-9]{2,5}$/i, "")).trim();
  if (!titelDatumAlt()) {
    const m = /\s*·\s*(\d{2})\.(\d{2})\.(\d{4})$/.exec(name);
    if (m && `${m[3]}-${m[2]}-${m[1]}` !== brief) name = name.slice(0, m.index).trim();
  }
  name = titelSaeubern(name);
  if (name && !titelSchlecht(name) && (nurDatumAlt() || !NUR_DATUM.test(name))) return name; // ein sprechender Dateiname ist ein Organizer-Name; nur Zeitstempel, „Brief n von m“, „Scan 12“ zählen nicht
  return ablageTitel({ art, absender, datum: brief });
}

export function organizerUebernahme(indexText: string, dateien: OrganizerDatei[], bereiche: readonly string[], heute: string = new Date().toISOString().slice(0, 10)): OrganizerUebernahme {
  const aus = leer();
  if (indexText.length > ORGANIZER_INDEX_MAX) return { ...aus, grund: "Index des Datei-Organizers ist zu groß." };
  let roh: unknown;
  try { roh = JSON.parse(indexText); } catch { return { ...aus, grund: "Index des Datei-Organizers ist nicht lesbar." }; }
  const o = roh as { format?: unknown; fassung?: unknown; dateien?: unknown };
  if (!o || typeof o !== "object" || o.format !== "datei-organizer-index") return { ...aus, grund: "Kein Index des Datei-Organizers." };
  if (typeof o.fassung !== "number" || o.fassung > 1) return { ...aus, grund: "Der Index stammt von einer neueren Fassung des Datei-Organizers." };
  if (!Array.isArray(o.dateien)) return { ...aus, grund: "Im Index fehlt die Dateiliste." };

  // Nur Dateien direkt im Ordner (der Eingangsordner wird nicht in die Tiefe gelesen); doppelte Einträge bleiben mehrdeutig.
  const imIndex = new Map<string, Record<string, unknown> | null>(), oben = new Set<string>();
  for (const e of o.dateien) {
    if (!e || typeof e !== "object") continue;
    const r = e as Record<string, unknown>, pfad = plain(r.pfad, 255);
    if (!pfad || /[\\/]/.test(pfad) || typeof r.groesse !== "number") continue;
    oben.add(pfad.toLocaleLowerCase("de"));
    const k = organizerSchluessel({ name: pfad, size: r.groesse });
    imIndex.set(k, imIndex.has(k) ? null : r);
  }
  const da = new Map<string, number>();
  for (const f of dateien) da.set(organizerSchluessel(f), (da.get(organizerSchluessel(f)) || 0) + 1);
  const namenDa = new Set(dateien.map((f) => f.name.toLocaleLowerCase("de")));

  // 2.28.139 (Organizer ab 0.4.54): `fassungVon` = Prüfsumme des Originals, aus dem eine bearbeitete Fassung entstand. Das Original kommt mit, auch
  // wenn nur die Fassung bestätigt ist – es bekommt dann deren Einordnung (daher stammt sie) und geht als eigene, unveränderte Unterlage mit in die Akte.
  const fassungen = new Map<string, Record<string, unknown>>();
  if (!fassungAlt()) for (const r of imIndex.values()) { const von = r && fassungVonLesen(r.fassungVon); if (r && von && !fassungen.has(von)) fassungen.set(von, r); }
  const fassungAus = (r: Record<string, unknown>) => [bereinigtVonLesen(r.sha256), bereinigtVonLesen(r.bereinigtVon)].map((s) => (s ? fassungen.get(s) : undefined)).find(Boolean);
  const lesen = (r0: Record<string, unknown>, f: OrganizerDatei) => {
    const r = lohnBerichtigt(r0);
    const vorschlag: UebergabeVorschlag = { quelle: ORGANIZER_QUELLE, name: f.name };
    const bereich = plain(r.kategorie, 100), art = plain(r.schriftstueck, 100);
    // Eigene Kategorie aus dem Organizer (Klaus 16.11.): nur wenn dort von Hand gesetzt oder daraus gelernt – sie entsteht hier mit dem Bestätigen.
    const sicherheit = r.sicherheit && typeof r.sicherheit === "object" ? r.sicherheit as Record<string, unknown> : {};
    const bekannt = bereiche.find((b) => b.toLocaleLowerCase("de") === bereich.toLocaleLowerCase("de"));
    const neuerBereich = !!bereich && !bekannt && bereich.length <= 60 && (sicherheit.kategorie === "von dir" || sicherheit.kategorie === "gelernt");
    if (bereich && (bekannt || neuerBereich)) vorschlag.lebensbereich = bekannt || bereich;
    if (art) vorschlag.dokumentart = art;
    const absender = plain(r.absender, 120), betrag = plain(r.betrag, 40), nummer = plain(r.archivnummer, 40), person = plain(r.betrifft, 80);
    // 2.28.122 (DO, Index-Feld `vorgang`, ≤ 120 Zeichen): die Akte verknüpft mit einem offenen Vorgang gleichen Namens oder legt EINEN an
    const vorgang = plain(r.vorgang, 120);
    // 2.28.125: mehrere Beträge mit Rolle (`betraege`), sonst das alte `betrag` als Hauptbetrag; unlesbarer alter Text bleibt wie er war
    const betraege = betraegeAusIndex(r), betragTeile = betraege.length ? betraegeNotiz(betraege) : betrag ? [`Betrag: ${betrag}`] : [];
    const gesperrt = r.pruefstand === "auffällig" ? plain(r.auffaellig, 200) : "";
    const teile = [
      gesperrt ? `Im Organizer gesperrt: ${gesperrt}` : "",
      neuerBereich ? `Neuer Bereich aus dem Organizer: „${bereich}“ – entsteht hier mit dem Übernehmen` : "",
      absender && absender !== "unbekannt" ? `Absender: ${absender}` : "",
      briefDatum(r, heute) ? `Datum: ${datum(briefDatum(r, heute))}` : "",
      datum(r.frist) ? `Frist: ${datum(r.frist)}` : "",
      ...betragTeile,
      person && !["unbekannt", "allgemein"].includes(person) ? `Person: ${person}` : "",
      nummer ? `Archivnummer: ${nummer}` : "",
      vorgang ? `Vorgang: ${vorgang}` : "",
    ].filter(Boolean);
    const felder = (wert: string) => Object.keys(FELD_NAME).filter((feld) => sicherheit[feld] === wert).map((feld) => FELD_NAME[feld]);
    const vonDir = felder("von dir"), pruefen = felder("bitte prüfen");
    if (vonDir.length) teile.push(`Im Organizer von dir bestätigt: ${vonDir.join(", ")}`);
    if (pruefen.length) teile.push(`Dort noch unsicher: ${pruefen.join(", ")}`);
    if (teile.length) vorschlag.hinweis = notizAusTeilen(teile).slice(0, 1000);
    if (!vorschlag.lebensbereich && !vorschlag.dokumentart && !vorschlag.hinweis) return null;
    // Klaus 30.11.2026: im Organizer von dir (oder von der großen KI) bestätigt = fertig, direkt abgelegt. Abgelaufene Frist: nur ablegen,
    // keine offene Frist; kommende Frist mit Erinnerung. Unsicheres (ein Feld „bitte prüfen“, gesperrt, ohne Bereich) bleibt im Eingang.
    let fertig: KiAblage | undefined;
    if (!gesperrt && r.pruefstand !== "doppelt" && sicherheit.kategorie === "von dir" && vorschlag.lebensbereich && !pruefen.length) {
      const frist = isoTag(r.frist), kommt = !!frist && frist >= heute;
      fertig = { bereich: vorschlag.lebensbereich, art: art || null, absender: absender && absender !== "unbekannt" ? absender : null, titel: organizerTitel(r, f.name, art, absender, briefDatum(r, heute)), ...(briefDatum(r, heute) ? { datum: briefDatum(r, heute) } : {}),
        betrifft: person && !["unbekannt", "allgemein"].includes(person) ? [person] : [], vorgang: vorgang || null, vorgangAnlegen: !!vorgang, ...(vorgang && (r.vorgangVon === "du" || r.vorgangVon === "ki") ? { vorgangVon: r.vorgangVon } : {}), quelle: ORGANIZER_ABLAGE_QUELLE, ...(!organizerHerkunftAlt() && herkunftLesen(r.herkunft) ? { herkunft: herkunftLesen(r.herkunft) } : {}), ...(!fassungAlt() && fassungVonLesen(r.fassungVon) ? { fassungVon: fassungVonLesen(r.fassungVon) } : {}), ...(bereinigtVonLesen(r.bereinigtVon) ? { bereinigtVon: bereinigtVonLesen(r.bereinigtVon) } : {}), ...(betraege.length ? { betraege } : {}),
        // S4: fest nur, wenn der Nutzer die Frist im Organizer selbst bestätigt hat; sonst „erkannt“ mit zweiter Lesung. Fundstelle aus gruende.frist.
        fristen: kommt ? [{ title: `Frist: ${art || f.name}`, dueAt: frist, reminderAt: erinnerungVor(frist, heute), zitat: plain(r.gruende && typeof r.gruende === "object" ? (r.gruende as Record<string, unknown>).frist : "", 200), vonDir: sicherheit.frist === "von dir" }] : [],
        notiz: notizAusTeilen([`Im Datei-Organizer eingeordnet: ${vorschlag.lebensbereich}`, art ? `Art: ${art}` : "", absender && absender !== "unbekannt" ? `Absender: ${absender}` : "",
          ...betragTeile, frist && !kommt ? `Frist war: ${datum(r.frist)}` : "", nummer ? `Archivnummer: ${nummer}` : ""]) };
    }
    // 2.28.121 A3 (Klaus 15.12.2026: „5× Noch nicht von dir bestätigt“ ohne zu sagen, was fehlt): der erste fehlende Punkt, verständlich.
    const offen = fertig ? undefined
      : gesperrt ? `Im Organizer gesperrt: ${gesperrt}`
      : r.pruefstand === "doppelt" ? "Im Organizer als doppelt markiert"
      : !vorschlag.lebensbereich ? (bereich ? `Bereich „${bereich}“ gibt es in der Akte nicht – im Organizer einen Bereich wählen` : "Kein Bereich gewählt")
      : sicherheit.kategorie !== "von dir" ? "Bereich noch nicht von dir bestätigt"
      : pruefen.length ? `${pruefen.length === 1 ? "Feld" : "Felder"} ${pruefen.join(", ")}: bitte prüfen`
      : "Noch nicht von dir bestätigt";
    const text = organizerText(r.text);
    return { vorschlag, fertig, ...(offen ? { offen } : {}), ...(text ? { text } : {}), hinweis: gesperrt ? `Der Datei-Organizer hat diese Datei gesperrt: ${gesperrt}. Bitte vor dem Ablegen ansehen.` : "" };
  };
  for (const f of dateien) {
    const k = organizerSchluessel(f), r = imIndex.get(k);
    if (!r || da.get(k) !== 1) continue;
    const gegenstueck = plain(r.doppeltVon, 255).toLocaleLowerCase("de");
    if (r.pruefstand === "doppelt" && gegenstueck && gegenstueck !== f.name.toLocaleLowerCase("de") && oben.has(gegenstueck) && namenDa.has(gegenstueck)) { aus.doppelt.add(k); continue; }
    let v = lesen(r, f);
    const fassung = !v?.fertig && r.pruefstand !== "auffällig" && r.pruefstand !== "doppelt" ? fassungAus(r) : undefined;
    const vonFassung = fassung ? lesen(fassung, { name: String(fassung.pfad), size: Number(fassung.groesse) })?.fertig : undefined;
    if (vonFassung) {
      const { fassungVon: _f, herkunft: _h, bereinigtVon: _b, ...einordnung } = vonFassung, herkunft = !organizerHerkunftAlt() ? herkunftLesen(r.herkunft) : undefined, bereinigt = bereinigtVonLesen(r.bereinigtVon), text = organizerText(r.text);
      v = { vorschlag: v?.vorschlag || { quelle: ORGANIZER_QUELLE, name: f.name, lebensbereich: einordnung.bereich }, hinweis: "", ...(text ? { text } : {}),
        fertig: { ...einordnung, titel: organizerTitel(r, f.name, einordnung.art || "", einordnung.absender || "", einordnung.datum || ""), fristen: [], begleitOriginal: true, ...(herkunft ? { herkunft } : {}), ...(bereinigt ? { bereinigtVon: bereinigt } : {}) } };
    }
    if (v) aus.vorschlaege.set(k, v);
  }
  aus.ok = true;
  return aus;
}

/**
 * Kommt der Index nicht über den Eingangsordner, sondern einzeln herein (Download, Teilen, Dateiauswahl – Klaus 30.11.2026,
 * Bild 2.28.83: „organizer index – unbekannter Dateityp“), ist er nie eine Unterlage. Erkannt am Inhalt, nicht am Namen:
 * ein heruntergeladener Index heißt oft „organizer-index (1).json“. Gibt den Text zurück, sonst null.
 */
export async function organizerIndexText(f: { name: string; size: number; text(): Promise<string> }): Promise<string | null> {
  if (!/\.json$/i.test(f.name) || f.size > ORGANIZER_INDEX_MAX) return null;
  try {
    const text = await f.text();
    const o = JSON.parse(text) as { format?: unknown };
    return o && typeof o === "object" && o.format === "datei-organizer-index" ? text : null;
  } catch { return null; }
}
export const ORGANIZER_INDEX_ALLEIN = "Das ist die Sortierung aus dem Datei-Organizer, keine Unterlage. Zu ihr passt noch kein Eingang. Gib sie zusammen mit den Dateien herein, dann stehen ihre Angaben als Vorschlag an den Eingängen.";
