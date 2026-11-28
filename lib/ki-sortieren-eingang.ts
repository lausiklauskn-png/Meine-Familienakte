/**
 * Eingang „Mit großer KI sortieren“ (Klaus 28.11.2026, Brief docs/BRIEF_SITZUNG_2026-11-29_KI-SORTIEREN-EINGANG.md).
 * Hinweg über die Maske dieser Akte (gleiche Platzhalter über den ganzen Stapel, Firmen und Stellen bleiben lesbar), Auftrag und
 * Plan-Prüfung aus dem Datei-Organizer (lib/sortierkern/ki-sortieren.ts, Pin), Rückweg-Prüfung aus PseudoDoc (lib/pseudokern/, Pin).
 * Ergebnis sind Vorschläge an den Eingängen („große KI“), die erst im Prüf-Fenster bestätigt werden. Kein Netzweg, kein DOM.
 */
import { maskieren, zurueckfuehren, type MaskeProfil } from "./maske.ts";
import type { Pseudonymisierer } from "./ki-auftrag.ts";
import { sortierAuftrag, planPruefen, firmenBleiben, firmenSchuetzen, lehrfall, type PlanEintrag, type Lehrfall } from "./sortierkern/ki-sortieren.ts";
import { rueckwegPruefen } from "./pseudokern/rueckweg.ts";
import { kernVorschlag } from "./sortier-vorschlag.ts";
import { FAMILY_CATEGORIES } from "./family-categories.ts";
import type { UebergabeVorschlag } from "./uebergabe-vorschlaege.ts";

export const QUELLE_GROSSE_KI = "große KI";

export type EingangStueck = { id: string; name: string; text: string };
export type EingangAuftrag = { id: string; text: string; map: Record<string, string>; idVon: Record<string, string>; fassung: Record<string, string>; zurueckgehalten: number };

const kennung = (i: number) => `D${String(i + 1).padStart(2, "0")}`;

export function eingangAuftrag(p: Pseudonymisierer, stuecke: EingangStueck[], profil: MaskeProfil, heute = new Date().toISOString().slice(0, 10)): EingangAuftrag {
  const firmen = [...new Set([...profil.stellen, ...firmenBleiben(stuecke.map((s) => kernVorschlag(s.name, s.text)?.absender))])];
  const fs = firmenSchuetzen(firmen);
  const p2: MaskeProfil = { ...profil, nieVerdecken: [...(profil.nieVerdecken || []), ...firmen] };
  let map: Record<string, string> = {};
  const idVon: Record<string, string> = {}, fassung: Record<string, string> = {};
  let zurueck = 0;
  stuecke.forEach((s, i) => {
    const r = maskieren(p, fs.schuetzen(s.text), p2, map);
    map = r.map;
    if (r.leck) { zurueck++; return; }
    const k = kennung(i);
    idVon[k] = s.id; fassung[k] = fs.zurueck(r.text);
  });
  const id = `E${Date.now().toString(36).toUpperCase()}`;
  const text = sortierAuftrag(Object.entries(fassung).map(([k, t]) => ({ kennung: k, text: t })), { faecher: FAMILY_CATEGORIES, wort: "Bereich", heute, auftragId: id });
  return { id, text, map, idVon, fassung, zurueckgehalten: zurueck };
}

export type EingangPlanZeile = PlanEintrag & { eingangId: string; begruendungEcht: string };

export function eingangPlanLesen(p: Pseudonymisierer, antwort: string, a: EingangAuftrag): { zeilen: EingangPlanZeile[]; meldungen: string[] } {
  const r = planPruefen(antwort, Object.keys(a.fassung), FAMILY_CATEGORIES);
  const gesendet = Object.values(a.fassung).join("\n");
  const rw = rueckwegPruefen(antwort, antwort, a.map, gesendet).filter((x) => x.stufe === "achtung" && x.kennung !== "PLATZHALTER-UEBRIG").map((x) => x.satz);
  const zeilen = r.eintraege.map((e) => ({ ...e, eingangId: a.idVon[e.kennung], begruendungEcht: e.begruendung ? zurueckfuehren(p, e.begruendung, a.map).text : "" }));
  return { zeilen, meldungen: [...r.meldungen, ...rw, ...(r.fehlen.length ? [`Ohne Plan: ${r.fehlen.length} Eingänge (bleiben, wie sie sind).`] : [])] };
}

const deutsch = (iso: string) => iso.split("-").reverse().join(".");
/** Plan-Zeile → Vorschlag am Eingang, angezeigt im Prüf-Fenster wie die Vorschläge anderer Apps. */
export function alsVorschlag(z: EingangPlanZeile, name: string, bereich = z.fach): UebergabeVorschlag {
  const frist = z.fristen.map((f) => `Frist ${deutsch(f.datum)}${f.was ? ` (${f.was})` : ""}`).join(" · ");
  const hinweis = [z.zweitfach ? `auch: ${z.zweitfach}` : "", frist, z.begruendungEcht, `Sicherheit: ${z.sicher}`].filter(Boolean).join(" · ");
  return { quelle: QUELLE_GROSSE_KI, name, lebensbereich: bereich, hinweis };
}

/** Lehrfälle nur auf dem Gerät (Speicher dieser App), nie in ein Repo und nie hinaus. */
export function lehrfaelle(zeilen: Array<EingangPlanZeile & { wahl: string }>, a: EingangAuftrag): Lehrfall[] {
  return zeilen.map((z) => lehrfall(z, z.wahl, a.fassung[z.kennung] || ""));
}
