/**
 * 2.28.145 (Klaus 26.12.2026: „bezahlt 1.409 €, angegeben nur 409 €“): „Beträge nachrechnen“ – gespeicherte Beträge gegen den schon gespeicherten erkannten Text prüfen.
 * Ohne KI, ohne Netz, ohne Speicher: nur Vorschläge vorher → nachher mit der Textstelle. Geändert wird erst nach „Übernehmen“ (app/betraege-nachrechnen.ts).
 * Von Hand Geändertes (`quelle: "du"` oder Protokoll „Beträge geändert“) kommt nicht vor. Beträge in der Steuermappe sind immer nur ein Hinweis.
 */
import { betraegeNotiz, betragText, euro, hauptBetrag, type Betrag } from "./betraege.ts";
import { betragBrutto } from "./betrag-brutto.ts";
import { betraegePruefen, betragImText, textFunde, type TextFund } from "./sortierkern/betraege.ts";
import { artAusNotiz, notizWert } from "./akte-vorbild.ts";

export const BETRAEGE_HAND = "Beträge geändert", BETRAEGE_NACHGERECHNET = "Beträge nachgerechnet", BETRAEGE_ZURUECK = "Beträge wie vorher";
export const QUELLE_DU = "du", QUELLE_NACHGERECHNET = "nachgerechnet";

export type PruefUnterlage = { id: string; titel: string; notes?: string | null; betraege?: Betrag[] | null; text?: string | null;
  /** Merkmal „Für die Steuer“ (nur Jahr und Betrag) */ steuer?: { stand: string; jahr: number; cent?: number | null; uebergeben?: string | null } | null;
  /** Beträge wurden in der Akte von Hand geändert */ vonHand?: boolean };
export type BetragVorschlag = {
  /** eindeutig: Unterlage + Stelle */ schluessel: string; id: string; titel: string;
  /** Stelle in `betraege`; −1 = nur „Betrag: …“ in der Notiz (alte Unterlage); −2 = Steuermappe */ stelle: number;
  rolle: string; alt: number; /** null = nichts Besseres gefunden, nur „bitte prüfen“ */ neu: number | null; textstelle: string; sicher: boolean; grund: string;
  /** nur zeigen, nie ändern (Steuermappe, „bitte prüfen“) */ nurHinweis?: true; jahr?: number };

const TAUSEND = 100_000;
/** War `alt` der abgeschnittene Rest von `ganz` (409,46 statt 1.409,46)? */
export const abgeschnitten = (alt: number, ganz: number) => alt > 0 && alt < TAUSEND && ganz > alt && ganz % TAUSEND === alt;
/** Die Zeile um einen Fund, höchstens 90 Zeichen, der Betrag ist immer dabei. */
export function textstelle(text: string, f: TextFund): string {
  const z = text.replace(/\r/g, "").split("\n")[f.zeile] || "", von = Math.max(0, f.index - 50), bis = Math.min(z.length, f.ende + 25);
  return `${von > 0 ? "… " : ""}${z.slice(von, bis).replace(/\s+/g, " ").trim()}${bis < z.length ? " …" : ""}`;
}
/** Betrag, der nur in der Notiz steht („Betrag: 409,46 € (raus)“) – genau einer, sonst nichts. */
export function notizBetrag(notes: string | null | undefined): number | null {
  const w = notizWert(notes, "Betrag"); if (!w) return null;
  const f = textFunde(w); return f.length === 1 && f[0].sicher && f[0].cent > 0 ? f[0].cent : null;
}
/** Zeilen, in denen eine Zahl steht, die nicht der Betrag des Briefs ist. */
const NICHT_DER_BETRAG = /konto-?\s?stand|ersparnis|\bge?spar(?:t|en)\b|schulden(?:stand)?|forderungs-?\s?stand|offene[nr]?\s+forderung|saldo|guthaben|verf[üu]gbar|dispo|limit|kredit(?:rahmen|linie)|restschuld|darlehen|versicherungssumme|deckungssumme|streitwert|jahres(?:brutto|entgelt|gehalt)|[üu]bertrag|zwischensumme|h[öo]chstens|\bbis zu\b|\bmax(?:imal|\.)|kunden-?\s?(?:nr|nummer)|rechnungs-?\s?(?:nr|nummer)|vertrags-?\s?(?:nr|nummer)|iban|akten-?\s?zeichen/i;
/** 2.28.152: darf ein Vorschlag angehakt sein? Nur der eine Fehler, der sich am Text beweisen lässt: vorn fehlte ein Stück der Zahl. Dazu steht der neue Betrag mit Cent und mit € oder EUR da, nie
 *  in einer Zeile mit Kontostand, Limit, Nummern und dergleichen, und kein zweiter Betrag mit demselben Ende kommt in Frage. Alles andere zeigt die App, anhaken musst du es selbst. */
export function vorgewaehlt(text: string, alt: number, neu: number): boolean {
  if (!abgeschnitten(alt, neu)) return false;
  const zeilen = text.replace(/\r/g, "").split("\n"), funde = textFunde(text), stellen = funde.filter((f) => f.cent === neu);
  if (!stellen.length || funde.some((f) => f.cent !== neu && abgeschnitten(alt, f.cent)) || funde.some((f) => f.cent === alt || f.vielleicht === alt)) return false;
  return stellen.every((f) => { const z = zeilen[f.zeile] || "", davor = f.index < 12 ? zeilen[f.zeile - 1] || "" : ""; return f.sicher && !NICHT_DER_BETRAG.test(z) && !NICHT_DER_BETRAG.test(davor); })
    && stellen.some((f) => { const z = zeilen[f.zeile] || ""; return /[,.]\s?\d{2}\s*$/.test(z.slice(f.index, f.ende).replace(/[\s€]*(?:eur(?:o)?)?$/i, "")) && (/^\s?(?:€|eur)/i.test(z.slice(f.ende)) || /(?:€|eur)\s?$/i.test(z.slice(0, f.index)) || /€|eur/i.test(z.slice(f.index, f.ende))); });
}
/** Die Zeile, in der `cent` steht (sicher gelesen vor unsicher, unten vor oben). */
const stelleVon = (text: string, cent: number) => { const f = textFunde(text).filter((x) => x.cent === cent || x.vielleicht === cent), l = f.filter((x) => x.sicher); const w = l[l.length - 1] || f[f.length - 1]; return w ? textstelle(text, w) : ""; };
const GESAMT = new Set(["betrag", "zu-zahlen", "rechnungsbetrag", "gesamt"]);
/** Vorschläge und Hinweise zu EINER Unterlage. Geprüft wird im Sortier-Kern (`betraegePruefen`); hier kommen Notiz, Textstelle, Steuermappe und der Schutz der Akte dazu. */
export function unterlagePruefen(u: PruefUnterlage): BetragVorschlag[] {
  const text = u.text || "", aus: BetragVorschlag[] = []; if (!/\d/.test(text)) return aus;
  const art = artAusNotiz(u.notes) || undefined, da = u.betraege || [], nurNotiz = da.length ? null : notizBetrag(u.notes);
  const dazu = (stelle: number, rolle: string, alt: number, neu: number | null, grund: string, sicher: boolean, mehr: Partial<BetragVorschlag> = {}) => aus.push({ schluessel: `${u.id}|${stelle}`, id: u.id, titel: u.titel, stelle, rolle, alt, neu, textstelle: neu ? stelleVon(text, neu) : "", sicher: sicher && neu !== null && ((globalThis as { __vorwahlAlt?: boolean }).__vorwahlAlt || vorgewaehlt(text, alt, neu)), grund, ...(neu === null ? { nurHinweis: true as const } : {}), ...mehr });
  if (!u.vonHand && (da.length || nurNotiz)) {
    const liste = da.length ? da : [{ rolle: "betrag", cent: nurNotiz! }];
    for (const v of betraegePruefen(text, art, { betraege: liste }).vorschlaege) {
      const i = liste.findIndex((b) => b.rolle === v.rolle && b.cent === v.alt); if (i < 0) continue;
      let neu = v.neu === null ? null : Math.abs(v.neu), grund = v.grund;
      // die Akte kennt auch Beträge ohne Rolle: dann der Gesamtbetrag aus dem Text (lib/betrag-brutto.ts), nie vorab angehakt
      if (neu === null && GESAMT.has(v.rolle) && !betragImText(text, v.alt!)) { const b = betragBrutto(text); if (b?.sicher && b.cent !== v.alt) { neu = b.cent; grund = `${euro(v.alt!)} steht nicht im Text – dort steht ${b.grund}`; } }
      if (neu !== null && liste.some((b, j) => j !== i && b.rolle === v.rolle && b.cent === neu)) continue; // steht schon als eigener Betrag da
      if (neu === null && text.length >= AUSZUG) continue; // nur der Anfang des Textes ist da: „steht nicht im Text“ wäre geraten
      dazu(da.length ? i : -1, v.rolle, v.alt!, neu, grund, v.sicher);
    }
  }
  // Steuermappe: nur ein Hinweis, und nur wo vorn ein Stück fehlt – dort steht oft mit Absicht ein Teilbetrag (Lohnanteil)
  const s = u.steuer, sc = s?.stand === "ja" && s.cent && s.cent > 0 ? s.cent : 0;
  if (sc) {
    const selber = aus.find((v) => v.alt === sc && v.neu !== null), f = selber || betraegePruefen(text, art, { betraege: [{ rolle: "betrag", cent: sc }] }).vorschlaege[0];
    if (f?.neu && (selber || abgeschnitten(sc, f.neu))) dazu(-2, "betrag", sc, f.neu, f.grund, f.sicher, { nurHinweis: true, jahr: s!.jahr });
  }
  return aus;
}
/** Länge, ab der ein gespeicherter Text ohne vollen Text abgeschnitten sein kann (TEXTAUSZUG_MAX in app/local-vault.ts, mit etwas Luft). */
const AUSZUG = 19_900;
/** Steht ein gespeicherter Betrag nicht im Auszug, lohnt sich der volle Text (eigene Datei). */
export const braucheVollenText = (u: PruefUnterlage) => [...(u.betraege || []).map((b) => b.cent), notizBetrag(u.notes), u.steuer?.stand === "ja" ? u.steuer.cent : null].some((c) => !!c && c > 0 && !betragImText(u.text || "", c));

/** Neue Liste nach dem Übernehmen der Vorschläge `v` (alle zu dieser Unterlage). */
export function nachgerechnet(liste: readonly Betrag[], v: readonly BetragVorschlag[]): Betrag[] {
  return liste.map((b, i) => { const x = v.find((y) => y.stelle === i && !y.nurHinweis); return x?.neu && b.cent === x.alt && b.quelle !== QUELLE_DU ? { ...b, cent: x.neu, quelle: QUELLE_NACHGERECHNET, sicher: true } : { ...b }; });
}
/** Notiz mit den neuen Beträgen: „Betrag: …“ und „Beträge: …“ an derselben Stelle ersetzt, alles andere bleibt. Leere Liste nimmt sie heraus. */
export function notizMitBetraegen(notes: string | null, liste: readonly Betrag[]): string | null {
  const teile = String(notes || "").split(" · ").map((t) => t.trim()).filter(Boolean), i = teile.findIndex((t) => /^Betr(?:ag|äge):/.test(t));
  const rest = teile.filter((t) => !/^Betr(?:ag|äge):/.test(t)), neu = betraegeNotiz(liste); rest.splice(i < 0 ? rest.length : i, 0, ...neu); return rest.join(" · ") || null;
}
/** Alte Unterlage ohne Liste: nur die Zahl in „Betrag: 409,46 € (raus)“ ersetzen. */
export function notizBetragErsetzen(notes: string | null, alt: number, neu: number): string | null {
  return String(notes || "").split(" · ").map((t) => { if (!/^\s*Betrag:/.test(t)) return t; const f = textFunde(t)[0]; return f?.cent === alt ? `${t.slice(0, f.index)}${euro(neu).replace(/\s*€$/, "")}${t.slice(f.ende)}` : t; }).join(" · ") || null;
}
/** Beträge nach dem Bearbeiten von Hand: was sich gegenüber `vorher` ändert (Rolle, Betrag, neu dabei, neuer Hauptbetrag), trägt `quelle: "du"`. */
export function vonHandMarkieren(vorher: readonly Betrag[], nachher: readonly Betrag[]): Betrag[] {
  const h = hauptBetrag(vorher);
  return nachher.map((b) => { const da = vorher.find((x) => x.rolle === b.rolle && x.cent === b.cent), neuHaupt = !!b.haupt && !(h && h.rolle === b.rolle && h.cent === b.cent);
    return da && !neuHaupt ? { ...da, haupt: b.haupt } : { rolle: b.rolle, cent: b.cent, quelle: QUELLE_DU, sicher: true, ...(b.haupt ? { haupt: true } : {}) }; }).map(({ haupt, ...b }) => haupt ? { ...b, haupt: true } : b);
}
export const betraegeZeile = (l: readonly Betrag[] | null | undefined) => l?.length ? l.map(betragText).join("; ") : "–";
type Zeile = { id?: string; action?: string; recordId?: string | null; zurueckIds?: string[] };
/** Unterlagen, deren Beträge von Hand geändert wurden (Protokoll; Zurückgenommenes zählt nicht). */
export function betraegeVonHand(protokoll: readonly Zeile[]): Set<string> {
  const weg = new Set(protokoll.flatMap((e) => e.zurueckIds || []));
  return new Set(protokoll.filter((e) => e.recordId && e.action === BETRAEGE_HAND && !(e.id && weg.has(e.id))).map((e) => e.recordId!));
}
