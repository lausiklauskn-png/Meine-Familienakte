/**
 * 2.28.121 B Punkt 9 (Klaus 15.12.2026): der Betrag einer Rechnung ist der Gesamtbetrag (brutto, „zu zahlen“), nie Netto, MwSt oder ein
 * Einzelposten. Der Sortier-Kern (Pin aus dem Datei-Organizer, `erkenneBetrag`) nahm das erste „…betrag“ – auch „Nettobetrag 5,04 €“ –
 * und lieferte 5,04 / 106,72 / 1,00 statt 6,00 / 127,00 / 85,00. Diese Fassung der Akte geht vor. Seit Datei-Organizer d8fada2 (2.28.124)
 * ist der Kern bei Rechnungen selbst korrigiert (Probe run-ki-namen-tests). 2.28.145: die Beträge liest der Betragsleser des Kerns – das eigene
 * Muster machte aus „1409,46“ 409,46.
 */
import { textFunde, type TextFund } from "./sortierkern/betraege.ts";
/** `unklar`: der Betrag ist nicht sicher zu lesen (z. B. „l 409,46“) – dann lieber keiner als ein falscher. */
export type Brutto = { wert: string; cent: number; grund: string; sicher: boolean; unklar?: true };
/** Text vor einem Betrag in derselben Zeile, höchstens 60 Zeichen. */
const davor = (zeile: string, f: TextFund) => zeile.slice(0, f.index).replace(/\s+/g, " ").trimStart().slice(-60);
/** Wörter vor einem Betrag, die ihn ausschließen: Netto, Steuer, Zwischensumme, Rabatt, Einzelpreis, Menge … */
const NICHT = /(netto|mwst|ust\b|umsatzsteuer|mehrwertsteuer|steuer\b|steuerbetrag|zwischen\s?summe|rabatt|skonto|nachlass|einzelpreis|e-?preis|stückpreis|je stück|pro stück|anzahlung|bereits bezahlt|abschlag(?:s)?zahlung erhalten|gutschrift)/i;
/** 2.28.146: eine Einheit gleich hinter der Zahl – „Verbrauch gesamt 1.318,75 kWh“ ist kein Betrag. */
const KEIN_GELD = /^\s?(?:[kmg]?wh|kw|m³|m²|m3|m2|cbm|qm|km|kg|gb|mb|liter|ltr|std\.?|stunden|tage|stück|stk\.?|%)(?![\p{L}\d])/iu;
/** Je früher in der Liste, desto eher der zu zahlende Betrag (Rangfolge). */
const RANG: RegExp[] = [
  /(zu zahlen(?:der betrag)?|zahlbetrag|endbetrag|gesamtbetrag|rechnungsbetrag|bruttobetrag|gesamtsumme|brutto|offener betrag|noch zu zahlen)/i,
  /(gesamt|summe|total|betrag)/i,
];

/** 2.28.124 (DO: Betrag einer Gehaltsabrechnung = Auszahlung unter den Nettoabzügen): bei Lohn-/Gehalts-/Entgelt-/Verdienstabrechnungen
 *  gilt der Auszahlungs- bzw. Überweisungsbetrag (netto nach Abzügen), nicht „Gesamtbrutto“. Rechnungen bleiben „zu zahlen“/brutto.
 *  Gegenprobe-Schalter `__gehaltBetragAlt`. */
const GEHALT = /\b(gehalts|lohn|entgelt|verdienst|bezüge|besoldungs)abrechnung\b|\babrechnung der (brutto|netto)?\s*bezüge\b/i;
const AUSZAHLUNG = /(auszahlung(?:sbetrag)?|auszahlbetrag|überweisung(?:sbetrag)?|zahlbetrag|ausgezahlt)\s*:?\s*(?:eur|€)?\s*$/i;
function gehaltAuszahlung(zeilen: string[], funde: TextFund[]): Brutto | null {
  let wahl: { f: TextFund; vor: string } | null = null;
  for (const f of funde) { const vor = davor(zeilen[f.zeile], f); if (AUSZAHLUNG.test(vor) && f.cent > 0) wahl = { f, vor }; } // der letzte (unten) gewinnt
  return wahl ? { wert: `${wahl.f.text} €`, cent: wahl.f.cent, grund: `Auszahlung „${wahl.vor.trim().slice(-30)} ${wahl.f.text}“`, sicher: wahl.f.sicher, ...(wahl.f.sicher ? {} : { unklar: true as const }) } : null;
}
export function betragBrutto(text: string): Brutto | null {
  if (!text) return null;
  const zeilen = text.replace(/\r/g, "").split("\n"), funde = textFunde(text);
  if (!(globalThis as { __gehaltBetragAlt?: boolean }).__gehaltBetragAlt && GEHALT.test(text)) { const a = gehaltAuszahlung(zeilen, funde); if (a) return a; }
  // Kandidaten je Zeile: Betrag mit dem Text davor (bis 60 Zeichen in derselben Zeile)
  const gut = funde.flatMap((f) => {
    const vor = davor(zeilen[f.zeile], f), nachEuro = /^\s?(€|eur)/i.test(zeilen[f.zeile].slice(f.ende)) || /(€|eur)\s*$/i.test(vor);
    if (!nachEuro && KEIN_GELD.test(zeilen[f.zeile].slice(f.ende)) && !(globalThis as { __einheitAlt?: boolean }).__einheitAlt) return [];
    if (!f.cent || (!nachEuro && !RANG.some((r) => r.test(vor)))) return [];
    if (NICHT.test(vor) && !RANG[0].test(vor.replace(/.*(netto|mwst|ust|steuer)/i, ""))) return [];
    const rang = RANG.findIndex((r) => r.test(vor));
    return [{ f, vor, rang: rang < 0 ? 50 : rang }];
  });
  if (!gut.length) return null;
  // bester Rang; bei Gleichstand der letzte (die Summe steht unten), bei Rang 50 (ohne Wort) der größte
  const best = Math.min(...gut.map((k) => k.rang)), da = gut.filter((k) => k.rang === best);
  const wahl = best === 50 ? da.sort((a, b) => b.f.cent - a.f.cent)[0] : da.sort((a, b) => b.f.zeile - a.f.zeile)[0];
  return { wert: `${wahl.f.text} €`, cent: wahl.f.cent, grund: best === 50 ? "größter Betrag (ohne Netto/MwSt)" : `„${wahl.vor.trim().slice(-30)} ${wahl.f.text}“`, sicher: best < 50 && wahl.f.sicher, ...(wahl.f.sicher ? {} : { unklar: true as const }) };
}
