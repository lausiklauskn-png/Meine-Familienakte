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

export type EingangStueck = { id: string; name: string; text: string; datei?: File };
export type EingangAuftrag = { id: string; text: string; map: Record<string, string>; idVon: Record<string, string>; fassung: Record<string, string>; zurueckgehalten: number };

const kennung = (i: number) => `D${String(i + 1).padStart(2, "0")}`;

export function eingangAuftrag(p: Pseudonymisierer, stuecke: EingangStueck[], profil: MaskeProfil, heute = new Date().toISOString().slice(0, 10), rueckfragen = false): EingangAuftrag {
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
  const text = sortierAuftrag(Object.entries(fassung).map(([k, t]) => ({ kennung: k, text: t })), { faecher: FAMILY_CATEGORIES, wort: "Bereich", heute, auftragId: id, rueckfragen });
  return { id, text, map, idVon, fassung, zurueckgehalten: zurueck };
}

/** „Wer ist wer?“: Fragen der KI mit den echten Angaben lesbar machen (nur auf dem Gerät). */
export function fragenLesbar(p: Pseudonymisierer, fragen: string, a: EingangAuftrag): string {
  return zurueckfuehren(p, fragen, a.map).text.replace(/^⟦PSEUDONYMISIERT v1⟧\s*/, "");
}

export type EingangPlanZeile = PlanEintrag & { eingangId: string; begruendungEcht: string; vorgangEcht: string };

export function eingangPlanLesen(p: Pseudonymisierer, antwort: string, a: EingangAuftrag): { zeilen: EingangPlanZeile[]; meldungen: string[] } {
  const r = planPruefen(antwort, Object.keys(a.fassung), FAMILY_CATEGORIES);
  const gesendet = Object.values(a.fassung).join("\n");
  const rw = rueckwegPruefen(antwort, antwort, a.map, gesendet).filter((x) => x.stufe === "achtung" && x.kennung !== "PLATZHALTER-UEBRIG").map((x) => x.satz);
  const zeilen = r.eintraege.map((e) => ({ ...e, eingangId: a.idVon[e.kennung], begruendungEcht: e.begruendung ? zurueckfuehren(p, e.begruendung, a.map).text : "", vorgangEcht: e.vorgang ? zurueckfuehren(p, e.vorgang, a.map).text.trim() : "" }));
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

/** „Alles übernehmen“ (Klaus 28.11.2026, Brief Datei-Organizer docs/BRIEF_SITZUNG_2026-11-30_ALLES-UEBERNEHMEN-FA-PA.md):
 * was die KI selbst „niedrig“ nennt, bleibt Vorschlag; alles andere wird mit diesen Angaben direkt abgelegt. */
export const direktAblegen = (z: Pick<PlanEintrag, "sicher">) => z.sicher !== "niedrig";

export type KiAblage = { bereich: string; art: string | null; absender: string | null; betrifft: string[]; vorgang: string | null;
  vorgangAnlegen: boolean; fristen: Array<{ title: string; dueAt: string }>; notiz: string };

const echt = (p: Pseudonymisierer, t: string | undefined, map: Record<string, string>) => (t ? zurueckfuehren(p, t, map).text.trim() : "");

export function kiAblage(p: Pseudonymisierer, z: EingangPlanZeile & { wahl: string }, a: EingangAuftrag, name: string, vorgangAnlegen = false): KiAblage {
  const absender = echt(p, z.absender, a.map) || null;
  // betrifft: nur Platzhalter, die es im Auftrag gab – sonst nichts (keine geratenen Personen).
  const betrifft = [...new Set((z.betrifft || []).filter((k) => k in a.map).map((k) => a.map[k]))];
  const vorgang = z.vorgangEcht || null;
  const fristen = z.fristen.map((f) => ({ title: `Frist: ${f.was ? echt(p, f.was, a.map) : name}`, dueAt: f.datum }));
  const notiz = [`Große KI: ${z.wahl}`, z.art ? `Art: ${z.art}` : "", absender ? `Absender: ${absender}` : "", betrifft.length ? `Person: ${betrifft.join(", ")}` : "",
    vorgang ? `Vorgang: ${vorgang}` : "", z.betrag ? `Betrag: ${z.betrag}${z.richtung ? ` (${z.richtung})` : ""}` : "", `Sicherheit: ${z.sicher}`].filter(Boolean).join(" · ");
  return { bereich: z.wahl, art: z.art || null, absender, betrifft, vorgang, vorgangAnlegen: !!(vorgang && vorgangAnlegen), fristen, notiz };
}

/** Betrag „1.234,56 €“ → Cent; unlesbar → null (wird nicht mitgezählt). */
export function cent(b: string | undefined): number | null {
  if (!b) return null;
  const t = b.replace(/[€\s]|EUR/gi, "");
  const m = t.match(/^-?(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d{1,2}))?$/) || t.match(/^-?(\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const n = Number(m[1].replace(/[.,]/g, "")) * 100 + Number((m[2] || "0").padEnd(2, "0"));
  return Number.isFinite(n) ? n : null;
}

export type VorgangGruppe<Z> = { vorgang: string; zeilen: Z[]; rein: number; raus: number };

/** Plan nach Vorgang gruppiert, Summen je Vorgang (Betrag/Richtung) – nur auf dem Gerät gerechnet. */
export function nachVorgang<Z extends Pick<PlanEintrag, "betrag" | "richtung"> & { vorgangEcht?: string }>(zeilen: Z[], ohne = "Ohne Vorgang"): VorgangGruppe<Z>[] {
  const m = new Map<string, VorgangGruppe<Z>>();
  for (const z of zeilen) {
    const k = z.vorgangEcht?.trim() || ohne;
    const g = m.get(k) || { vorgang: k, zeilen: [], rein: 0, raus: 0 };
    const c = cent(z.betrag);
    if (c !== null && z.richtung === "rein") g.rein += Math.abs(c);
    if (c !== null && z.richtung === "raus") g.raus += Math.abs(c);
    g.zeilen.push(z); m.set(k, g);
  }
  return [...m.values()].sort((x, y) => (x.vorgang === ohne ? 1 : y.vorgang === ohne ? -1 : x.vorgang.localeCompare(y.vorgang, "de")));
}

export const euro = (c: number) => (c / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
