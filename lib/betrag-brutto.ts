/**
 * 2.28.121 B Punkt 9 (Klaus 15.12.2026): der Betrag einer Rechnung ist der Gesamtbetrag (brutto, „zu zahlen“), nie Netto, MwSt oder ein
 * Einzelposten. Der Sortier-Kern (Pin aus dem Datei-Organizer, `erkenneBetrag`) nahm das erste „…betrag“ – auch „Nettobetrag 5,04 €“ –
 * und lieferte 5,04 / 106,72 / 1,00 statt 6,00 / 127,00 / 85,00. Diese Fassung der Akte geht vor. Seit Datei-Organizer d8fada2 (2.28.124)
 * ist der Kern bei Rechnungen selbst korrigiert (Probe run-ki-namen-tests). Ohne Importe.
 */
export type Brutto = { wert: string; cent: number; grund: string; sicher: boolean };

const BETRAG = /(\d{1,3}(?:[.\s]\d{3})*,\d{2})(?!\d)/;
const cent = (s: string) => Math.round(Number(s.replace(/[.\s]/g, "").replace(",", ".")) * 100);
/** Wörter vor einem Betrag, die ihn ausschließen: Netto, Steuer, Zwischensumme, Rabatt, Einzelpreis, Menge … */
const NICHT = /(netto|mwst|ust\b|umsatzsteuer|mehrwertsteuer|steuer\b|steuerbetrag|zwischen\s?summe|rabatt|skonto|nachlass|einzelpreis|e-?preis|stückpreis|je stück|pro stück|anzahlung|bereits bezahlt|abschlag(?:s)?zahlung erhalten|gutschrift)/i;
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
function gehaltAuszahlung(zeilen: string[]): Brutto | null {
  let wahl: { wert: string; cent: number; vor: string } | null = null;
  for (const z of zeilen) for (const m of z.matchAll(new RegExp(BETRAG.source, "g"))) {
    const vor = z.slice(Math.max(0, (m.index || 0) - 60), m.index || 0);
    if (AUSZAHLUNG.test(vor) && cent(m[1]) > 0) wahl = { wert: m[1].replace(/\s/g, "."), cent: cent(m[1]), vor }; // der letzte (unten) gewinnt
  }
  return wahl ? { wert: `${wahl.wert} €`, cent: wahl.cent, grund: `Auszahlung „${wahl.vor.trim().slice(-30)} ${wahl.wert}“`, sicher: true } : null;
}
export function betragBrutto(text: string): Brutto | null {
  if (!text) return null;
  const zeilen = text.replace(/\r/g, "").split("\n").map((z) => z.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (!(globalThis as { __gehaltBetragAlt?: boolean }).__gehaltBetragAlt && GEHALT.test(text)) { const a = gehaltAuszahlung(zeilen); if (a) return a; }
  // Kandidaten je Zeile: Betrag mit dem Text davor (bis 60 Zeichen in derselben Zeile)
  const kand: Array<{ wert: string; cent: number; vor: string; rang: number; idx: number }> = [];
  zeilen.forEach((z, idx) => {
    for (const m of z.matchAll(new RegExp(BETRAG.source, "g"))) {
      const vor = z.slice(Math.max(0, (m.index || 0) - 60), m.index || 0);
      const nachEuro = /^\s?(€|eur)/i.test(z.slice((m.index || 0) + m[0].length)) || /(€|eur)\s*$/i.test(vor);
      if (!nachEuro && !RANG.some((r) => r.test(vor))) continue;
      const nicht = NICHT.test(vor) && !RANG[0].test(vor.replace(/.*(netto|mwst|ust|steuer)/i, ""));
      const rang = nicht ? 99 : RANG.findIndex((r) => r.test(vor));
      kand.push({ wert: m[1].replace(/\s/g, "."), cent: cent(m[1]), vor, rang: rang < 0 ? 50 : rang, idx });
    }
  });
  const gut = kand.filter((k) => k.rang < 99 && k.cent > 0);
  if (!gut.length) return null;
  // bester Rang; bei Gleichstand der letzte (die Summe steht unten), bei Rang 50 (ohne Wort) der größte
  const best = Math.min(...gut.map((k) => k.rang));
  const wahl = best === 50 ? gut.filter((k) => k.rang === 50).sort((a, b) => b.cent - a.cent)[0] : gut.filter((k) => k.rang === best).sort((a, b) => b.idx - a.idx)[0];
  return { wert: `${wahl.wert} €`, cent: wahl.cent, grund: best === 50 ? "größter Betrag (ohne Netto/MwSt)" : `„${wahl.vor.trim().slice(-30)} ${wahl.wert}“`, sicher: best < 50 };
}
