/** 2.28.144 (Klaus 24.12.2026, über die Hauptsitzung): Fund am Tablet – die Akte lag im Tresor „SD-Karte/Meine Familienakte“, alle anderen Pro-Apps
 *  benutzen „SD-Karte/Family_Projekt_de“. 557 Übergaben kamen an, aber im falschen Tresor. Regel hier, ohne DOM:
 *  wann muss die Akte vor einer Übergabe fragen, und wohin geht sie danach still? */
import { ortKlar } from "./datentraeger.ts";
export const GEMEINSAMER_NAME = "Family_Projekt_de";
/** Letzter Teil eines Anzeigenamens wie „SD/USB (3039-3234)/Meine Familienakte“. */
export const tresorOrdnerName = (ort: string | undefined | null): string => (ort || "").replace(/\\/g, "/").replace(/\/+$/, "").split("/").pop()!.trim();
/** Heißt der Tresor wie der gemeinsame – auch mit den Namen früherer Fassungen („Family-Projekt“, „Family-Projekt 2“)? */
export const istGemeinsamerName = (ort: string | undefined | null): boolean => /^family[-_ ]projekt([-_ ]de)?( [2-9])?$/i.test(tresorOrdnerName(ort));

/** Gemerkte Antwort, gilt nur für den Tresor, in dem die Akte beim Antworten lag. */
export type UebergabeMerker = { tresor: string; gemeinsam: boolean; hier: string[] };
export function merkerLesen(roh: string | null, tresorId: string): UebergabeMerker {
  try {
    const m = JSON.parse(roh || "null") as Partial<UebergabeMerker> | null;
    if (m && m.tresor === tresorId) return { tresor: tresorId, gemeinsam: m.gemeinsam === true, hier: Array.isArray(m.hier) ? m.hier.filter((x): x is string => typeof x === "string") : [] };
  } catch { /* unlesbarer Merker = noch nicht gefragt */ }
  return { tresor: tresorId, gemeinsam: false, hier: [] };
}
type Ort = { id?: string; ort?: string; status?: string };
export type UebergabeWeg = "arbeitsplatz" | "gemeinsam" | "fragen";
/** `benutzt`: hat die Ziel-App den Tresor der Akte schon benutzt (Spuren im Tresor)? null = nicht feststellbar. */
export function uebergabeWeg(o: { stand: Ort & { uebergabeOrt?: Ort | null }; ziel: string; merker: UebergabeMerker; benutzt: boolean | null }): UebergabeWeg {
  if (o.merker.hier.includes(o.ziel)) return "arbeitsplatz";
  if (o.merker.gemeinsam && o.stand.uebergabeOrt?.id) return "gemeinsam";
  if (!tresorOrdnerName(o.stand.ort) || istGemeinsamerName(o.stand.ort) || o.benutzt === true) return "arbeitsplatz"; // Ort unbekannt: nichts behaupten
  return "fragen";
}
/** Nach der Übergabe: wo die Dateien liegen und was in der anderen App zu tun ist. */
export const wohinText = (ort: string | undefined, app: string): string => `Tresor „${ortKlar(ort) || "verbunden"}“. Jetzt ${app} öffnen und denselben Tresor entsperren – dort steht es im Eingang.`;
