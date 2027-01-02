/**
 * 2.28.169 „Erkennung nachprüfen“ (Bankbriefe zu einem Darlehen standen als „Gehaltsabrechnung“ in der Akte: „überlege, wie wir diese Fehler dann beheben können, die jetzt schon in der
 * Familienakte sind“). Zwei Arten von Vorschlägen in EINER Liste, je Unterlage einer, alles aus dem gespeicherten Text, ohne KI und ohne Netz:
 *  · falsch: steht in Titel, Art, Bereich, Mappe oder über einen Vorgang als Gehaltsabrechnung, ist aber keine (lib/echte-abrechnung.ts) → Art, Titel, Bereich, Datum und Vorgang zusammen;
 *  · monat: eine echte Abrechnung mit dem Eintrittsdatum statt des Abrechnungsmonats (lib/lohn-datum-berichtigen.ts).
 * Findet die Erkennung nichts Sicheres, heißt es ehrlich „Brief von …“, oder nur das falsche Wort fällt weg. Was von Hand gesetzt ist, kommt je Angabe nicht vor. Geändert wird erst mit
 * „Übernehmen“ (app/erkennung-nachpruefen.tsx). Ohne Oberfläche, ohne Speicher. Gegenprobe-Schalter `__erkennungAlt`.
 */
import { artAusNotiz, notizWert } from "./akte-vorbild.ts";
import { istEchteAbrechnung } from "./echte-abrechnung.ts";
import { lohnDatum, monatWort, tagImText } from "./lohn-datum.ts";
import { datumVorschlaege } from "./lohn-datum-berichtigen.ts";
import { schemaTitel } from "./schema-name.ts";
import { kernVorschlag } from "./sortier-vorschlag.ts";
import { erkenneSchriftstueck } from "./sortierkern/erkennen.ts";
import { darlehenTitel } from "./sortierkern/gehalt.ts";
import { absenderKurz, absenderUngenau } from "./sortierkern/namen.ts";
import { briefDatum } from "../stapel-werkzeug/kern/benennen.ts";

export const ERKENNUNG_AKTION = "Erkennung geändert", ERKENNUNG_ZURUECK = "Erkennung geändert (wie vorher)";
export type ErkennungFeld = "art" | "titel" | "bereich" | "datum" | "vorgang";
export const ERKENNUNG_WORT: Record<ErkennungFeld, string> = { art: "Art", titel: "Titel", bereich: "Bereich", datum: "Datum", vorgang: "Vorgang" };
export type Hand = Partial<Record<ErkennungFeld, boolean>>;
/** `alt`/`neu` wie gespeichert (Datum JJJJ-MM-TT); beim Vorgang ist `alt` sein Name, `ids` die Verknüpfungen, die wegfallen */
export type Aenderung = { feld: ErkennungFeld; alt: string | null; neu: string | null; ids?: string[] };
export type ErkennungVorschlag = { id: string; sorte: "falsch" | "monat"; aenderungen: Aenderung[]; /** Textstelle, die es belegt */ stelle: string; /** eindeutig: vorab angehakt */ sicher: boolean };
export type PruefUnterlage = { id: string; titel: string | null; notes: string | null; /** Bereich, wie ihn die Bibliothek zeigt */ bereich: string; documentDate: string | null; text: string; person?: string | null; hand: Hand;
  /** Vorgänge, in denen die Unterlage liegt; `hand`: von Hand verknüpft */ vorgaenge?: Array<{ name: string; ids: string[]; hand: boolean }> };

const LOHN = /(?<!\p{L})(?:(?:lohn|gehalts|entgelt|verdienst|vergütungs|bez(?:ü|ue)ge)-?\s?abrechnung(?:en)?|lohn-?\s?(?:und|\/|&)\s?gehaltsabrechnung(?:en)?|(?:lohn|gehalts)zettel)(?!\p{L})/iu;
const LOHN_ALLE = new RegExp(LOHN.source, "giu"), ARBEIT = "Rente, Arbeit & Sozialversicherung";
/** Weniger Text als das sagt nichts über ein Blatt. */
export const ZU_WENIG = 120;
/** Steht die Unterlage irgendwo als Gehaltsabrechnung? */
export const alsAbrechnung = (u: Pick<PruefUnterlage, "titel" | "notes" | "bereich" | "vorgaenge">): boolean => LOHN.test(u.titel || "") || LOHN.test(artAusNotiz(u.notes) || "") || LOHN.test(u.bereich) || LOHN.test(notizWert(u.notes, "Mappe") || "") || LOHN.test(notizWert(u.notes, "Vorgang") || "") || !!u.vorgaenge?.some((v) => LOHN.test(v.name));

const KREDIT = [/darlehen/i, /kredit(?!karte)/i, /tilgung/i, /(?:soll|jahres|verzugs)zins|zinss(?:atz|ätze)|zinsbindung/i, /restschuld/i, /monatsrate|ratenzahlung|\braten\b/i, /finanzierung/i];
const ANREDE = /^\s*(?:sehr geehrte|guten tag|liebe[rs]?\s|hallo\s)|mit freundlichen grüßen/im, MITTEN = /\b(?:ihre?[rnms]?|zu[mr]?|betreff|betr\.|bezug|unsere?[rnms]?|bitte|wegen|für)\b/i;
const kurz = (z: string) => { const t = z.replace(/\s+/g, " ").trim(); return t.length > 90 ? `${t.slice(0, 88).trim()} …` : t; };
/** Die Art, wenn das Blatt selbst so überschrieben ist; im Brief zählt ein „Darlehensvertrag Nr. …“ im Betreff nicht. */
function neueArt(text: string, brief: boolean): { art: string; stelle: string } | null {
  const ohne = text.replace(LOHN_ALLE, " "), e = erkenneSchriftstueck(ohne.slice(0, 1500)); if (!e.sicher || /^(?:Unklar|Foto|Abrechnung|Brief|Termin|Aufforderung|Angebot\/Werbung|Befund)$/.test(e.wert) || (brief && !/^(?:Mahnung|Kündigung|Rechnung|Bescheid)$/.test(e.wert))) return null;
  const wort = new RegExp(`^\\s*(?:[\\p{L}.-]+\\s+){0,2}[\\p{L}-]*${e.wert === "Mahnung" ? "(?:mahnung|zahlungserinnerung)" : e.wert}(?!\\p{L})`, "iu"), z = ohne.split("\n").filter((x) => x.trim()).slice(0, 20).find((x) => x.trim().length <= 70 && wort.test(x) && !MITTEN.test(x));
  return z ? { art: e.wert, stelle: kurz(z) } : null;
}
/** Was am Text zeigt, dass es keine Abrechnung ist; `klar`: es lässt keinen Zweifel. */
function beleg(text: string): { stelle: string; klar: boolean } {
  const zeilen = text.split("\n").filter((z) => z.trim()), kredit = KREDIT.filter((r) => r.test(text)).length, satz = zeilen.find((z) => LOHN.test(z) && z.replace(LOHN_ALLE, "").trim().split(/\s+/).length >= 4), brief = ANREDE.test(text);
  const z = (kredit && zeilen.find((x) => KREDIT.slice(0, 2).some((r) => r.test(x)))) || satz || zeilen.find((x) => ANREDE.test(x)) || zeilen[0] || "";
  return { stelle: kurz(z), klar: !!darlehenTitel(text) || (brief && (kredit >= 2 || !!satz)) || kredit >= 4 };
}
/** Titel ohne das falsche Wort und ohne den Monat, der nur zur Abrechnung gehörte */
const ohneWort = (titel: string, alt: string | null) => titel.replace(LOHN_ALLE, "").split(monatWort(alt || "0000-00")).join("").split(/\s+·\s+/).map((t) => t.replace(/^[\s·,–-]+|[\s·,–-]+$/g, "")).filter(Boolean).join(" · ");
const tag = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
/** Ist das gespeicherte Datum eines, das die App gesetzt haben kann: steht es im Text, oder ist es der letzte Tag eines Monats (so speichert sie einen Abrechnungsmonat)? */
const vonDerApp = (text: string, iso: string) => tagImText(text, iso) || new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0)).getUTCDate() === Number(iso.slice(8, 10));

function falschErkannt(u: PruefUnterlage): ErkennungVorschlag | null {
  const text = u.text, aus: Aenderung[] = [], art = artAusNotiz(u.notes), brief = ANREDE.test(text), neu = neueArt(text, brief), b = beleg(text);
  const altDatum = u.documentDate?.slice(0, 10) || null, gelesen = briefDatum(text), datum = !u.hand.datum && gelesen && gelesen !== altDatum && (!altDatum || vonDerApp(text, altDatum)) ? gelesen : null;
  const kern = kernVorschlag("Brief.pdf", text.replace(LOHN_ALLE, " ")), notizAbsender = notizWert(u.notes, "Absender"), absender = notizAbsender && !absenderUngenau(notizAbsender) ? notizAbsender : kern?.absender || null;
  const falscheArt = LOHN.test(art || "") || (/^abrechnung$/i.test(art || "") && !/(?<!gehalts)(?<!lohn)(?<!entgelt)abrechnung/i.test(text.slice(0, 1500).replace(LOHN_ALLE, "")));
  const artNeu = neu?.art || (brief ? "Brief" : "Dokument"); /* ohne Anrede ist es nicht sicher ein Brief */ if (falscheArt && !u.hand.art && artNeu !== art) aus.push({ feld: "art", alt: art, neu: artNeu });
  if (u.titel && !u.hand.titel && LOHN.test(u.titel)) {
    const iso = datum || (altDatum && tagImText(text, altDatum) ? altDatum : null), rest = ohneWort(u.titel, altDatum), name = absender ? absenderKurz(absender) || absender : "";
    const titel = neu ? schemaTitel({ art: neu.art, absender, datum: iso, person: u.person, text }) : name && brief ? `Brief von ${name}${iso ? `, ${tag(iso)}` : ""}` : null;
    const t = titel || rest || name || `${brief ? "Brief" : "Unterlage"}${iso ? ` vom ${tag(iso)}` : ""}`; if (t !== u.titel) aus.push({ feld: "titel", alt: u.titel, neu: t });
  }
  if (!u.hand.bereich && (u.bereich === ARBEIT || LOHN.test(u.bereich))) {
    const kredit = KREDIT.filter((r) => r.test(text)).length >= 2, ziel = kredit ? "Finanzen & Konten" : kern?.bereichSicher && kern.bereich !== ARBEIT ? kern.bereich : null; if (ziel && ziel !== u.bereich) aus.push({ feld: "bereich", alt: u.bereich, neu: ziel });
  }
  if (datum) aus.push({ feld: "datum", alt: altDatum, neu: datum });
  const faelle = (u.vorgaenge || []).filter((v) => !v.hand && LOHN.test(v.name)), notiz = notizWert(u.notes, "Vorgang");
  if (faelle.length || LOHN.test(notiz || "")) aus.push({ feld: "vorgang", alt: faelle[0]?.name || notiz, neu: null, ids: faelle.flatMap((v) => v.ids) });
  // nur ein anderes Datum ist kein Grund für einen Vorschlag: dann steht sie gar nicht (mehr) als Abrechnung da
  if (!aus.some((a) => a.feld !== "datum")) return null;
  return { id: u.id, sorte: "falsch", aenderungen: aus, stelle: neu && !b.klar ? neu.stelle : b.stelle, sicher: (b.klar || (!!neu && !brief)) && lohnDatum(text) === null };
}
/** Vorschlag zu einer Unterlage; null = nichts. `ohneText`: steht als Gehaltsabrechnung da, aber es ist kein (oder kaum) Text gespeichert. */
export function erkennungPruefen(u: PruefUnterlage): { vorschlag: ErkennungVorschlag | null; ohneText: boolean } {
  const lohn = alsAbrechnung(u); if (u.text.trim().length < ZU_WENIG) return { vorschlag: null, ohneText: lohn };
  if (lohn && !(globalThis as { __erkennungAlt?: boolean }).__erkennungAlt && !istEchteAbrechnung(u.text)) return { vorschlag: falschErkannt(u), ohneText: false };
  const [d] = datumVorschlaege([{ id: u.id, titel: u.titel, notes: u.notes, documentDate: u.documentDate, text: u.text, hand: u.hand }]);
  return { ohneText: false, vorschlag: d ? { id: u.id, sorte: "monat", stelle: d.stelle, sicher: d.sicher, aenderungen: [{ feld: "datum", alt: d.alt, neu: d.neu }, ...(d.titelNeu ? [{ feld: "titel" as const, alt: u.titel, neu: d.titelNeu }] : [])] } : null };
}

// ---------- Was von Hand gesetzt ist ----------
type Zeile = { id?: string; action: string; recordId?: string | null; details?: string; zurueckIds?: string[] };
/** Für alle Unterlagen auf einmal (das Protokoll hat bei 2000 Unterlagen viele tausend Zeilen). Ein bestätigter Datumsvorschlag der KI zählt mit, ebenso eine selbst gewählte Mappe für den Bereich. */
export function handJeUnterlage(protokoll: readonly Zeile[]): Map<string, Hand> {
  const weg = new Set(protokoll.flatMap((e) => e.zurueckIds || [])), aus = new Map<string, Hand>(), AKTION: Record<string, ErkennungFeld> = { "Titel geändert": "titel", "Art geändert": "art", "Bereich geändert": "bereich", "Mappe geändert": "bereich", "Datum geändert": "datum" };
  for (const e of protokoll) { if (!e.recordId || (e.id && weg.has(e.id))) continue; const f = AKTION[e.action] || (e.action === "Von KI gegengelesen" && /(?:^| · )Datum „/.test(e.details || "") ? "datum" : null); if (f) aus.set(e.recordId, { ...aus.get(e.recordId), [f]: true }); }
  return aus;
}
/** Verknüpfungen, die jemand selbst angelegt hat, bleiben; die der Übergabe aus dem Organizer und der Sortierung nicht. */
export const VON_HAND_VERKNUEPFT = /^(?:Bibliothek|Sammelaktion|Geänderte Kontextverknüpfung|Bestätigte|Vom Benutzer|Vorgänge|Mappen)/;
