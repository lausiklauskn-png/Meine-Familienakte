/**
 * 2.28.121 B Punkt 9 (Klaus 15.12.2026): der Betrag einer Rechnung ist der Gesamtbetrag (brutto, „zu zahlen“), nie Netto, MwSt oder ein
 * Einzelposten. Der Sortier-Kern (Pin aus dem Datei-Organizer, `erkenneBetrag`) nahm das erste „…betrag“ – auch „Nettobetrag 5,04 €“ –
 * und lieferte 5,04 / 106,72 / 1,00 statt 6,00 / 127,00 / 85,00. Diese Fassung der Akte geht vor. Seit Datei-Organizer d8fada2 (2.28.124)
 * ist der Kern bei Rechnungen selbst korrigiert (Probe run-ki-namen-tests). 2.28.145: die Beträge liest der Betragsleser des Kerns – das eigene
 * Muster machte aus „1409,46“ 409,46. 2.28.147: Mengen („1.318,75 kWh“) erkennt der Kern selbst (Datei-Organizer 0.4.65), die eigene Regel der Akte ist weg.
 */
import { textFunde, type TextFund } from "./sortierkern/betraege.ts";
/** `unklar`: der Betrag ist nicht sicher zu lesen (z. B. „l 409,46“) – dann lieber keiner als ein falscher. */
export type Brutto = { wert: string; cent: number; grund: string; sicher: boolean; unklar?: true };
/** Text vor einem Betrag in derselben Zeile, höchstens 60 Zeichen. */
const davor = (zeile: string, f: TextFund) => zeile.slice(0, f.index).replace(/\s+/g, " ").trimStart().slice(-60);
/** Wörter vor einem Betrag, die ihn ausschließen: Netto, Steuer, Zwischensumme, Rabatt, Einzelpreis, Menge … */
const NICHT = /(netto|mwst|ust\b|umsatzsteuer|mehrwertsteuer|steuer\b|steuerbetrag|zwischen\s?summe|rabatt|skonto|nachlass|einzelpreis|e-?preis|stückpreis|je stück|pro stück|anzahlung|bereits bezahlt|abschlag(?:s)?zahlung erhalten|gutschrift)/i;
/** Was ein Beleg nach der ersten Summe noch abzieht. */
const ABZUG = /(rabatt|gutschein|gutschrift|nachlass|leergut|pfand|coupon|bonus|guthaben|anzahlung|abschlag|abzüglich)/i;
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
    if (!f.cent || (!nachEuro && !RANG.some((r) => r.test(vor)))) return [];
    if (NICHT.test(vor) && !RANG[0].test(vor.replace(/.*(netto|mwst|ust|steuer)/i, ""))) return [];
    const rang = RANG.findIndex((r) => r.test(vor));
    return [{ f, vor, rang: rang < 0 ? 50 : rang }];
  });
  if (!gut.length) return null;
  // bester Rang; bei Gleichstand der letzte (die Summe steht unten), bei Rang 50 (ohne Wort) der größte
  const best = Math.min(...gut.map((k) => k.rang)), da = gut.filter((k) => k.rang === best);
  let wahl = best === 50 ? da.sort((a, b) => b.f.cent - a.f.cent)[0] : da.sort((a, b) => b.f.zeile - a.f.zeile)[0];
  // 2.28.148: „Brutto 50,00 / Gutschein 5,00- / Summe 45,00“ – zieht der Beleg darunter selbst etwas ab und nennt eine kleinere Summe, gilt diese. Nur, wenn die Rechnung
  // auf den Cent aufgeht; Skonto nicht (das ist ein Angebot, kein Abzug). Gegenprobe-Schalter `__abzugAlt`.
  if (best < 50 && !(globalThis as { __abzugAlt?: boolean }).__abzugAlt) for (const k of [...gut].sort((a, b) => b.f.zeile - a.f.zeile)) {
    if (k.rang === 50 || k.f.zeile <= wahl.f.zeile || k.f.cent >= wahl.f.cent) continue;
    const abzug = funde.filter((x) => x.zeile > wahl.f.zeile && x.zeile < k.f.zeile && ABZUG.test(zeilen[x.zeile]) && !/skonto/i.test(zeilen[x.zeile]));
    if (abzug.length && abzug.reduce((n, x) => n + Math.abs(x.cent), 0) === wahl.f.cent - k.f.cent) { wahl = k; break; }
  }
  return { wert: `${wahl.f.text} €`, cent: wahl.f.cent, grund: best === 50 ? "größter Betrag (ohne Netto/MwSt)" : `„${wahl.vor.trim().slice(-30)} ${wahl.f.text}“`, sicher: best < 50 && wahl.f.sicher, ...(wahl.f.sicher ? {} : { unklar: true as const }) };
}
