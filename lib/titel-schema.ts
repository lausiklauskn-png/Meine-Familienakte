// 2.28.141 (HS5/Klaus 23.12.2026, 557 Unterlagen aus dem Organizer: „die Dateinamenbezeichnungen Familienakte angepasst“): Titel nach dem Schema der Akte
// („Art · Absender · TT.MM.JJJJ“) und der Dateiname, unter dem eine Unterlage hinausgeht (Teilen, Drucken). Ohne Oberfläche, ohne Speicher.
import { ablageTitel, titelSaeubern } from "./organizer-uebernahme.ts";
import { titelSchlecht } from "../stapel-werkzeug/kern/lesbar.ts";
import { artAusNotiz, notizWert, type EinordnenVorschlag, type RegisterDokument, type RegisterProtokoll } from "./akte-vorbild.ts";

const ohneEndung = (n: string) => n.replace(/\.[a-z0-9]{1,5}$/i, "").trim();
const VERBOTEN = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
export const AUSGABE_NAME_LAENGE = 120;

/** Name der Datei beim Teilen und Drucken: der Titel mit der Endung der Datei. Ohne Titel bleibt der Dateiname. Das Original in der Akte heißt weiter wie bisher.
 *  Gegenprobe-Schalter `__ausgabeNameAlt`. */
export function ausgabeName(d: { titel?: string | null; originalName: string }): string {
  if ((globalThis as { __ausgabeNameAlt?: boolean }).__ausgabeNameAlt) return d.originalName;
  const endung = /\.[a-z0-9]{1,5}$/i.exec(d.originalName)?.[0] || "";
  let t = (d.titel || "").normalize("NFC").replace(/\s+·\s+/g, " - ").replace(VERBOTEN, " ").replace(/\s+/g, " ").trim();
  if (endung && t.toLowerCase().endsWith(endung.toLowerCase())) t = t.slice(0, -endung.length);
  const platz = AUSGABE_NAME_LAENGE - endung.length; if (t.length > platz) t = t.slice(0, platz + 1).replace(/\s+\S*$/, "").slice(0, platz); // nicht mitten im Wort
  t = t.replace(/[\s.-]+$/, "").replace(/^[\s.]+/, "");
  if (!t || /^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(t)) return d.originalName;
  return `${t}${endung}`;
}

const AUS_ORGANIZER = /Im Datei-Organizer eingeordnet/;
/** Titel nach dem Schema, wenn die Art und dazu Absender oder Datum bekannt sind; sonst null. */
export function schemaTitel(o: { art?: string | null; absender?: string | null; datum?: string | null }): string | null {
  const art = o.art?.trim() || "", abs = o.absender?.trim() || "", gut = (x: string) => !!x && !/^(?:unbekannt|unklar)$/i.test(x);
  if (!gut(art) || (!gut(abs) && !/^\d{4}-\d{2}-\d{2}/.test(o.datum || ""))) return null;
  return ablageTitel({ art, absender: gut(abs) ? abs : null, datum: o.datum }) || null;
}
/** „Titel an das Schema anpassen (n)“: Vorschläge für schon Übergebenes, nie von selbst angewendet. Angeboten wird, was aus dem Organizer kam und dessen Titel nicht schon aus
 *  mehreren Teilen („… · …“) besteht. In der Akte von Hand Benanntes kommt nicht vor. Vorausgewählt ist nur, wo der Titel noch der Dateiname ist oder nichts sagt – ein anderer
 *  Titel kann im Organizer von Hand vergeben worden sein, das weiß die Akte bei früheren Übergaben nicht. */
export function schemaVorschlaege(dokumente: readonly RegisterDokument[], protokoll: readonly RegisterProtokoll[]): EinordnenVorschlag[] {
  const weg = new Set(protokoll.flatMap((e) => e.zurueckIds || []));
  const hand = new Set(protokoll.filter((e) => e.recordId && e.action === "Titel geändert" && /\(Von Hand geändert\)\.?$/.test(e.details || "") && !(e.id && weg.has(e.id))).map((e) => e.recordId!));
  const aus: EinordnenVorschlag[] = [];
  for (const d of dokumente) {
    if (d.aussortiert || !AUS_ORGANIZER.test(d.notes || "") || hand.has(d.id)) continue;
    const alt = (d.titel || d.originalName).trim(); if (/\s·\s/.test(alt)) continue;
    const neu = schemaTitel({ art: artAusNotiz(d.notes), absender: notizWert(d.notes, "Absender"), datum: d.documentDate }); if (!neu || neu === alt) continue;
    const datei = [alt, ohneEndung(alt)].some((x) => x === ohneEndung(d.originalName) || x === titelSaeubern(ohneEndung(d.originalName))), klar = datei || titelSchlecht(alt, d.originalName);
    aus.push({ id: d.id, titel: alt, feld: "titel", alt, neu, grund: klar ? "Titel ist noch der Dateiname" : "Titel weicht vom Dateinamen ab – vielleicht von dir vergeben", vorausgewaehlt: klar });
  }
  return aus;
}
