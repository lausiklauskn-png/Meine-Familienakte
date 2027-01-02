// 2.28.141 (HS5/Klaus 23.12.2026): Titel einer Unterlage aus ihren Angaben – gebildet vom gemeinsamen Namensbaustein des Datei-Organizers (lib/sortierkern/namen.ts, byte-gleich):
// „Art · Absender · TT.MM.JJJJ“, Kontoauszug mit Konto-Ende, Person und Zeitraum, Gehaltsabrechnung mit Person und Monat. Hier wird nur übersetzt, keine eigene Regel.
import { kontoErgaenzen, nameAusFeldern } from "./sortierkern/namen.ts";
import { lohnDatum, monatWort } from "./lohn-datum.ts";
import type { Datei, Wert } from "./sortierkern/typen.ts";

export type SchemaAngaben = {
  art?: string | null; absender?: string | null; datum?: string | null; /** warum dieses Datum („Abrechnungsmonat …“) */ datumGrund?: string | null; /** false = „bitte prüfen“: steht nie im Namen */ datumSicher?: boolean;
  person?: string | null; konto?: string | null; zeitraum?: { von: string; bis: string } | null; /** gelesener Text (Konto, Zeitraum, Abrechnungsmonat stehen dort) */ text?: string | null;
};
const gut = (x?: string | null) => !!x?.trim() && !/^(?:unbekannt|unklar)$/i.test(x.trim());
const wert = (w: string | null | undefined, sicher = true, grund = "in der Akte"): Wert | undefined => (gut(w) ? { wert: w!.trim(), sicher, quelle: "regel", grund } : undefined);
/** Name nach dem Schema, wenn die Art und dazu Absender oder Datum bekannt sind; sonst null. */
export function schemaTitel(o: SchemaAngaben): string | null {
  const iso = /^\d{4}-\d{2}-\d{2}/.exec(o.datum || "")?.[0]; if (!gut(o.art) || (!gut(o.absender) && !iso)) return null;
  // 2.28.169: gehört das Datum zum Abrechnungsmonat auf dem Blatt, steht der Monat im Namen – der Kern nähme sonst den ersten Monat im Text („Eintritt: 1. April 2015“)
  const lohn = o.text && iso && !o.datumGrund?.startsWith("Abrechnungsmonat") ? lohnDatum(o.text, { art: o.art }) : null, monatsGrund = lohn?.monat && lohn.monat === iso!.slice(0, 7) ? `Abrechnungsmonat ${monatWort(iso!)}` : "";
  const text = o.text || "", d: Datei = { pfad: "x", name: "x", groesse: 0, geaendert: 0, stufe: 5, kopfText: text.slice(0, 4000), volltext: text,
    felder: { schriftstueck: wert(o.art), absender: wert(o.absender), betrifft: /^allgemein$/i.test(o.person || "") ? undefined : wert(o.person), datum: wert(iso, o.datumSicher !== false, monatsGrund || o.datumGrund || "Datum im Text") },
    ...(o.konto ? { konto: wert(o.konto) } : {}), ...(o.zeitraum ? { zeitraum: { ...o.zeitraum } } : {}) };
  // Konto und Zeitraum aus dem Text nur, wo der Organizer sie nicht schon genannt hat
  const k = kontoErgaenzen(d); if (d.konto) k.konto = d.konto; if (d.zeitraum) k.zeitraum = d.zeitraum;
  return nameAusFeldern(k) || null;
}
