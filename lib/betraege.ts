/**
 * 2.28.125 (Klaus 18.12.2026 über HS5): mehrere Beträge mit Rolle an einer Unterlage – Hauptbetrag + Nebenbeträge.
 * Der Datei-Organizer liefert im Index `betraege: [{ rolle, cent, quelle, sicher, haupt? }]`; die Akte speichert sie am Dokument,
 * zeigt den Hauptbetrag mit Rolle („Auszahlung 1.799,85 €“) und alle in der Karte; Steuermappe/BookLedger tragen sie mit Rolle.
 * Rückwärts: das alte Feld `betrag` (Text „1.799,85 €“) gilt als Hauptbetrag ohne Rolle.
 * Rein, ohne Importe. Der Index ist fremder Inhalt: feste Längen, nur ganze Cent, höchstens 12 Beträge.
 */
export type Betrag = { rolle: string; cent: number; quelle?: string; sicher?: boolean; haupt?: boolean };

/** Bekannte Rollen → Wort in der Oberfläche. Unbekannte Rollen bleiben als Wort stehen (erster Buchstabe groß).
 *  Festgelegt von HS5 mit der DO-Sitzung (18.12.2026): auszahlung, zu-zahlen, erstattung, nachzahlung, offen, brutto, netto, verpflegung,
 *  retoure, mwst, gebuehr, beitrag, sonstiges; die übrigen Einträge nimmt die Akte zusätzlich an (z. B. lohnanteil für § 35a). */
export const BETRAG_ROLLEN: Record<string, string> = {
  "zu-zahlen": "Zu zahlen", offen: "Offen", verpflegung: "Verpflegung", retoure: "Retoure",
  auszahlung: "Auszahlung", brutto: "Brutto", netto: "Netto", rechnungsbetrag: "Rechnungsbetrag", gesamt: "Gesamt",
  erstattung: "Erstattung", nachzahlung: "Nachzahlung", beitrag: "Beitrag", lohnanteil: "Lohnanteil", mwst: "MwSt.",
  vorauszahlung: "Vorauszahlung", miete: "Miete", nebenkosten: "Nebenkosten", rate: "Rate", gebuehr: "Gebühr",
  zuzahlung: "Zuzahlung", eigenanteil: "Eigenanteil", steuer: "Steuer", betrag: "Betrag", sonstiges: "Sonstiges",
};
export const BETRAEGE_MAX = 12;

const text = (v: unknown, max: number) => typeof v === "string" && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v) ? v.trim() : "";
const rolleSaeubern = (v: unknown) => text(v, 40).toLocaleLowerCase("de").replace(/[^a-zäöüß0-9 ._-]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);

/** „1.799,85 €“, „1799.85“, „-12,00 EUR“ → Cent (positiv); sonst null. */
export function centAusText(v: unknown): number | null {
  const s = text(v, 40).replace(/€|eur(?:o)?/gi, "").replace(/\s/g, "").replace(/^-/, "");
  if (!s) return null;
  let n: number;
  if (/^\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?$/.test(s) || /^\d+(?:,\d{1,2})?$/.test(s)) n = Number(s.replace(/\./g, "").replace(",", "."));
  else if (/^\d+(?:\.\d{1,2})?$/.test(s)) n = Number(s);
  else if (/^\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?$/.test(s)) n = Number(s.replace(/,/g, ""));
  else return null;
  const c = Math.round(n * 100);
  return Number.isSafeInteger(c) && c > 0 ? c : null;
}

/** Ein Betrag aus fremdem Inhalt (Index, Register) – oder null. */
export function betragLesen(roh: unknown): Betrag | null {
  if (!roh || typeof roh !== "object") return null;
  const r = roh as Record<string, unknown>;
  const cent = typeof r.cent === "number" ? r.cent : null;
  if (cent === null || !Number.isSafeInteger(cent) || cent <= 0 || cent > 100_000_000_000) return null;
  const rolle = rolleSaeubern(r.rolle) || "betrag";
  const quelle = text(r.quelle, 60);
  return { rolle, cent, ...(quelle ? { quelle } : {}), ...(typeof r.sicher === "boolean" ? { sicher: r.sicher } : {}), ...(r.haupt === true ? { haupt: true } : {}) };
}

/** Liste lesen und ordnen: genau EIN Hauptbetrag (der markierte, sonst der erste) steht vorn; gleiche Rolle + Cent nur einmal. */
export function betraegeLesen(roh: unknown): Betrag[] {
  if (!Array.isArray(roh)) return [];
  const gesehen = new Set<string>(), aus: Betrag[] = [];
  for (const e of roh.slice(0, BETRAEGE_MAX * 2)) {
    const b = betragLesen(e); if (!b) continue;
    const k = `${b.rolle}|${b.cent}`; if (gesehen.has(k)) continue;
    gesehen.add(k); aus.push(b); if (aus.length >= BETRAEGE_MAX) break;
  }
  if (!aus.length) return [];
  const i = Math.max(0, aus.findIndex((b) => b.haupt));
  const haupt = { ...aus[i], haupt: true as const };
  return [haupt, ...aus.filter((_, j) => j !== i).map(({ haupt: _h, ...b }) => b)];
}

/** Aus einem Index-Eintrag: `betraege` hat Vorrang; sonst das alte `betrag` als Hauptbetrag ohne Rolle. */
export function betraegeAusIndex(r: Record<string, unknown>): Betrag[] {
  const liste = betraegeLesen(r.betraege);
  if (liste.length) return liste;
  const c = centAusText(r.betrag);
  return c ? [{ rolle: "betrag", cent: c, quelle: "organizer", haupt: true }] : [];
}

export const hauptBetrag = (liste: readonly Betrag[] | null | undefined): Betrag | null => liste?.find((b) => b.haupt) || liste?.[0] || null;
export const rolleWort = (rolle: string) => BETRAG_ROLLEN[rolle] || (rolle ? rolle.charAt(0).toLocaleUpperCase("de") + rolle.slice(1) : "Betrag");
export const euro = (cent: number) => `${(cent / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
/** „Auszahlung 1.799,85 €“; ohne Rolle („betrag“) nur „1.799,85 €“. */
export const betragText = (b: Betrag) => b.rolle === "betrag" ? euro(b.cent) : `${rolleWort(b.rolle)} ${euro(b.cent)}`;
/** Notizteil für die Akte: Hauptbetrag als „Betrag: …“ (alte Leser verstehen ihn), weitere als „Beträge: a; b“. */
export function betraegeNotiz(liste: readonly Betrag[]): string[] {
  const h = hauptBetrag(liste); if (!h) return [];
  const rest = liste.filter((b) => b !== h);
  return [`Betrag: ${betragText(h)}`, ...(rest.length ? [`Beträge: ${rest.map(betragText).join("; ")}`] : [])];
}
/** Gleich (Reihenfolge, Rolle, Cent, Haupt)? – für „nichts zu aktualisieren“. */
export const betraegeGleich = (a: readonly Betrag[] | null | undefined, b: readonly Betrag[] | null | undefined) =>
  JSON.stringify((a || []).map((x) => [x.rolle, x.cent, !!x.haupt])) === JSON.stringify((b || []).map((x) => [x.rolle, x.cent, !!x.haupt]));
