/**
 * Eingang „Mit großer KI sortieren“ (Klaus 28.11.2026, Brief docs/BRIEF_SITZUNG_2026-11-29_KI-SORTIEREN-EINGANG.md).
 * Hinweg über die Maske dieser Akte (gleiche Platzhalter über den ganzen Stapel, Firmen und Stellen bleiben lesbar), Auftrag und
 * Plan-Prüfung aus dem Datei-Organizer (lib/sortierkern/ki-sortieren.ts, Pin), Rückweg-Prüfung aus PseudoDoc (lib/pseudokern/, Pin).
 * Ergebnis sind Vorschläge an den Eingängen („große KI“), die erst im Prüf-Fenster bestätigt werden. Kein Netzweg, kein DOM.
 */
import { ebnen, leckSuchen, mitNamensTeilen, maskieren, stellenOhnePersonen, zurueckfuehren, type MaskeProfil, werteEbnen } from "./maske.ts";
import type { Betrag } from "./betraege";
import type { Pseudonymisierer } from "./ki-auftrag.ts";
import { sortierAuftrag, planPruefen, firmenBleiben, firmenSchuetzen, echteLecks, lehrfall, type PlanEintrag, type Lehrfall } from "./sortierkern/ki-sortieren.ts";
import { rueckwegPruefen } from "./pseudokern/rueckweg.ts";
import { kernVorschlag } from "./sortier-vorschlag.ts";
import { FAMILY_CATEGORIES } from "./family-categories.ts";
import { sicherKuerzen } from "../stapel-werkzeug/kern/kuerzen.ts";
import type { UebergabeVorschlag } from "./uebergabe-vorschlaege.ts";

export const QUELLE_GROSSE_KI = "große KI";
/** Sichtbare Herkunft (Klaus 29.11.2026: „von KI müsste da stehen“, nicht „unsicher“/„bitte prüfen“). Gespeichert bleibt QUELLE_GROSSE_KI. */
export const KI_HERKUNFT = "von KI";

/** `bereich`/`art`: nur für die Gesundheits-Sperre (lib/gesundheit-ki.ts) – gehen nicht in den Auftrag. */
export type EingangStueck = { id: string; name: string; text: string; datei?: File; bereich?: string; art?: string };
export type EingangAuftrag = { id: string; text: string; map: Record<string, string>; idVon: Record<string, string>; fassung: Record<string, string>; zurueckgehalten: number;
  /** Was nach dem Verdecken noch eine echte Angabe enthielt und darum nicht an die KI geht (Liste bleibt auf dem Gerät). */
  zurueck: Array<{ id: string; name: string; wert: string }>;
  /** Angaben, die zusätzlich verdeckt wurden (gefunden von der Prüfung oder per Knopf). */
  verdeckt: string[];
  /** Gewählte Eingänge, die erst mit dem nächsten Auftrag gehen (höchstens KI_TEIL je Auftrag). */
  rest: number };

export const KI_TEIL = 20, KI_TEXT = 3000;
const kennung = (i: number) => `D${String(i + 1).padStart(2, "0")}`;

/** Auftrag bauen. Klaus 29.11.2026 (Gerätetest im Datei-Organizer: 10 von 12 Dateien blieben zurück): was die Prüfung nach dem
 *  Verdecken noch findet, wird gleich mit verdeckt und neu gerechnet (höchstens dreimal; Firmen, die den Wert enthalten, bleiben dann
 *  nicht lesbar). Zurück bleibt nur, was danach noch durchscheint – mit Datei und Angabe. `extra` = zusätzlich zu verdecken (Knopf). */
export function eingangAuftrag(p: Pseudonymisierer, stuecke: EingangStueck[], profil: MaskeProfil, heute = new Date().toISOString().slice(0, 10), rueckfragen = false, extra: string[] = []): EingangAuftrag {
  // Klaus 30.11. (Tablet stürzte ab 33 Dateien beim Pseudonymisieren ab): höchstens KI_TEIL je Auftrag, je Eingang der Anfang des Texts.
  const rest = Math.max(0, stuecke.length - KI_TEIL);
  stuecke = stuecke.slice(0, KI_TEIL).map((s) => ({ ...s, text: sicherKuerzen(s.text, KI_TEXT) }));
  const alleFirmen = stellenOhnePersonen(stuecke.map((s) => s.text).join("\n"), [...new Set([...profil.stellen, ...firmenBleiben(stuecke.map((s) => kernVorschlag(s.name, s.text)?.absender))])]);
  const bau = (verdecken: string[]) => {
    const firmen = alleFirmen.filter((f) => !verdecken.some((v) => f.includes(v)));
    const fs = firmenSchuetzen(firmen);
    const p2: MaskeProfil = { ...profil, stellen: profil.stellen.filter((f) => firmen.includes(f)), zusatz: [...(profil.zusatz || []), ...verdecken], nieVerdecken: [...(profil.nieVerdecken || []), ...firmen] };
    let map: Record<string, string> = {};
    const idVon: Record<string, string> = {}, fassung: Record<string, string> = {};
    const zurueck: Array<{ id: string; name: string; wert: string }> = [];
    const einer = (s: EingangStueck, i: number) => {
      const r = maskieren(p, s.text, p2, map, { firmenRegel: fs });
      map = r.map;
      // Geprüft wird der Text mit den lesbaren Firmen – steckt ein verdeckter Name in einer Firma („Testfeld Bau GmbH“), ist das ein Leck.
      // Firmen, Stellen und Berufe selbst sind keins (Klaus 29.11., Gerätetest im Datei-Organizer: „Bulex Rechtsanwalt“, „Rechtsanwalt“,
      // „Allgemeine Vers“ hielten 10 von 12 Dateien zurück) – `echteLecks` aus dem Sortier-Kern prüft alle Werte, nicht nur den ersten.
      const fertig = r.text;
      const leck = echteLecks(ebnen(fertig), mitNamensTeilen(werteEbnen(map)), firmen.map(ebnen))[0] ?? (r.schonPseudonymisiert ? "nicht verdeckt" : null);
      if (leck) { zurueck.push({ id: s.id, name: s.name, wert: leck }); return; }
      const k = kennung(i);
      idVon[k] = s.id; fassung[k] = fertig;
    };
    stuecke.forEach(einer);
    // 2.28.136: was ein späterer Eingang als Namen zeigt, gilt auch für die früheren – die noch einmal mit der vollen Zuordnung.
    stuecke.forEach((s, i) => { const k = kennung(i); if (fassung[k] === undefined || !leckSuchen(fassung[k], map)) return; delete fassung[k]; delete idVon[k]; einer(s, i); });
    return { map, idVon, fassung, zurueck };
  };
  let verdecken = [...new Set(extra)];
  let b = bau(verdecken);
  for (let runde = 0; runde < 3; runde++) {
    const neu = [...new Set(b.zurueck.map((z) => z.wert).filter((w) => w && !verdecken.includes(w)))];
    if (!neu.length) break;
    verdecken = [...verdecken, ...neu];
    b = bau(verdecken);
  }
  const id = `E${Date.now().toString(36).toUpperCase()}`;
  const text = sortierAuftrag(Object.entries(b.fassung).map(([k, t]) => ({ kennung: k, text: t })), { faecher: FAMILY_CATEGORIES, wort: "Bereich", heute, auftragId: id, rueckfragen });
  return { id, text, map: b.map, idVon: b.idVon, fassung: b.fassung, zurueckgehalten: b.zurueck.length, zurueck: b.zurueck, verdeckt: verdecken, rest };
}

/** „Wer ist wer?“: Fragen der KI mit den echten Angaben lesbar machen (nur auf dem Gerät). */
export function fragenLesbar(p: Pseudonymisierer, fragen: string, a: EingangAuftrag): string {
  return zurueckfuehren(p, fragen, a.map).text.replace(/^⟦PSEUDONYMISIERT v1⟧\s*/, "");
}

export type EingangPlanZeile = PlanEintrag & { eingangId: string; begruendungEcht: string; vorgangEcht: string };

/** Kennungen ohne Plan, nachdem schon geantwortet wurde (gelesen = Kennungen, die einen Plan hatten). */
export function fehlendeKennungen(a: EingangAuftrag, gelesen: ReadonlySet<string>): string[] {
  return gelesen.size ? Object.keys(a.fassung).filter((k) => !gelesen.has(k)) : [];
}

/** Nachfrage an die KI für die Kennungen ohne Plan (Klaus 29.11.2026, wie im Datei-Organizer). Nur Kennungen, keine Inhalte. */
export function nachforderText(fehlend: string[]): string {
  return `Im Plan fehlen noch ${fehlend.length} Schriftstücke: ${fehlend.join(", ")}. Schicke bitte den Plan für genau diese Kennungen – nur ein JSON-Block wie oben, sonst nichts.`;
}

/** Ein Nachtrag ersetzt nur die Zeilen derselben Kennungen; schon gelesene, noch nicht übernommene bleiben stehen. */
export function planErgaenzen<Z extends { kennung: string }>(alt: Z[], neu: Z[]): Z[] {
  const k = new Set(neu.map((z) => z.kennung));
  return [...alt.filter((z) => !k.has(z.kennung)), ...neu];
}

/**
 * 121 B Punkt 8 (Klaus 15.12.2026): die KI schreibt bei „betrifft“ oft Mischtext („Klaus [[NAME-4]]“, „⟦NAME-4⟧ (Vater)“) oder den echten
 * Namen. Der Sortier-Kern (Pin, nicht änderbar) nimmt nur reine Platzhalter und meldete „bei betrifft gelten nur Platzhalter“; die Person
 * fiel weg. Hier wird jeder Eintrag vor dem Kern auf seine Platzhalter zurückgeführt: ⟦X-n⟧ oder [[X-n]] darin → ⟦X-n⟧; ein Eintrag, der
 * genau einem echten Namen des Auftrags entspricht → dessen Platzhalter. Sonst bleibt der Eintrag (der Kern lässt ihn mit Meldung weg).
 */
export function betrifftBereinigen(antwort: string, map: Record<string, string>): string {
  const rueck = new Map(Object.entries(map).map(([k, v]) => [v.trim().toLocaleLowerCase("de"), k] as const));
  const eintrag = (v: string): string[] => {
    const ph = [...v.matchAll(/(?:⟦|\[\[)\s*([A-ZÄÖÜ]+-\d+)\s*(?:⟧|\]\])/g)].map((m) => `⟦${m[1]}⟧`);
    if (ph.length) return [...new Set(ph)];
    const k = rueck.get(v.trim().toLocaleLowerCase("de"));
    return [k || v];
  };
  return antwort.replace(/("betrifft"\s*:\s*)(\[(?:\s*"(?:[^"\\]|\\.)*"\s*,?)*\s*\]|"(?:[^"\\]|\\.)*")/g, (_g, kopf: string, wert: string) => {
    let liste: unknown;
    try { liste = JSON.parse(wert); } catch { return kopf + wert; }
    const roh = Array.isArray(liste) ? liste : [liste];
    const neu = [...new Set(roh.flatMap((v) => typeof v === "string" ? eintrag(v) : []))];
    return kopf + JSON.stringify(neu);
  });
}

export function eingangPlanLesen(p: Pseudonymisierer, antwort: string, a: EingangAuftrag, schonGelesen: ReadonlySet<string> = new Set()): { zeilen: EingangPlanZeile[]; meldungen: string[] } {
  antwort = betrifftBereinigen(antwort, a.map);
  const r = planPruefen(antwort, Object.keys(a.fassung), FAMILY_CATEGORIES, a.id);
  const gesendet = Object.values(a.fassung).join("\n");
  const rw = rueckwegPruefen(antwort, antwort, a.map, gesendet).filter((x) => x.stufe === "achtung" && x.kennung !== "PLATZHALTER-UEBRIG").map((x) => x.satz);
  const zeilen = r.eintraege.map((e) => ({ ...e, eingangId: a.idVon[e.kennung], begruendungEcht: e.begruendung ? zurueckfuehren(p, e.begruendung, a.map).text : "", vorgangEcht: e.vorgang ? zurueckfuehren(p, e.vorgang, a.map).text.trim() : "" }));
  const fehlen = r.fehlen.filter((k) => !schonGelesen.has(k));
  return { zeilen, meldungen: [...r.meldungen, ...rw, ...(fehlen.length ? [`Ohne Plan: ${fehlen.length} Eingänge – „Fehlende nachfordern“.`] : [])] };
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

/** Haken ab Werk (Klaus 28.11.2026, Brief Datei-Organizer docs/BRIEF_SITZUNG_2026-11-30_ALLES-UEBERNEHMEN-FA-PA.md): was die KI
 * selbst „niedrig“ nennt, steht ohne Haken. „Alles übernehmen“ legt alles Angehakte ab (Klaus 29.11.2026: übernommen heißt fertig –
 * auch, was nach beantworteten Fragen von Hand angehakt wurde). */
export const direktAblegen = (z: Pick<PlanEintrag, "sicher">) => z.sicher !== "niedrig";

export type KiAblage = { /** 2.28.132: getrennter Brief aus dem Organizer – Quelldatei + Seiten (erkennt eine erneute Übergabe) */ herkunft?: { datei: string; groesse?: number; seiten: number[] }; /** 2.28.136: Prüfsumme des Briefs vor dem Bereinigen */ bereinigtVon?: string; /** 2.28.139: bearbeitete Fassung – Prüfsumme ihres Originals */ fassungVon?: string; /** 2.28.139: Original, das nur mit seiner bestätigten Fassung mitkommt – liegt es schon in der Akte, bleiben seine Angaben */ begleitOriginal?: boolean; bereich: string; art: string | null; absender: string | null; betrifft: string[]; vorgang: string | null;
  vorgangAnlegen: boolean; /** 2.28.143 (Index-Feld `vorgangVon`): „du“ = im Datei-Organizer selbst vergeben, entsteht immer · „ki“ = Regel `vorgangNeuErlaubt` · ohne Angabe nur verknüpfen */ vorgangVon?: "ki" | "du"; fristen: Array<{ title: string; dueAt: string; reminderAt?: string; /** Fundstelle (S4) */ zitat?: string; /** im Organizer vom Nutzer bestätigt (sicherheit.frist „von dir“) – nur dann fest (S4) */ vonDir?: boolean }>; notiz: string; quelle?: string;
  /** 121 B: Titel der Unterlage aus Organizer/KI (nie „Brief n von m“); leer = Titel des Kerns bleibt. */ titel?: string;
  /** 2.28.124: Briefdatum aus dem Organizer-Index (JJJJ-MM-TT), nie der Übergabetag; leer = kein Briefdatum bekannt. */ datum?: string;
  /** 2.28.125: Beträge mit Rolle aus dem Organizer-Index (Hauptbetrag vorn, `haupt: true`). */ betraege?: Betrag[] };

const echt = (p: Pseudonymisierer, t: string | undefined, map: Record<string, string>) => (t ? zurueckfuehren(p, t, map).text.trim() : "");

export function kiAblage(p: Pseudonymisierer, z: EingangPlanZeile & { wahl: string }, a: EingangAuftrag, name: string, vorgangAnlegen = false): KiAblage {
  const absender = echt(p, z.absender, a.map) || null;
  // betrifft: nur Platzhalter, die es im Auftrag gab – sonst nichts (keine geratenen Personen).
  const betrifft = [...new Set((z.betrifft || []).filter((k) => k in a.map).map((k) => a.map[k]))];
  const vorgang = z.vorgangEcht || null;
  const fristen = z.fristen.map((f) => ({ title: `Frist: ${f.was ? echt(p, f.was, a.map) : name}`, dueAt: f.datum }));
  const notiz = [`Von KI eingeordnet: ${z.wahl}`, z.art ? `Art: ${z.art}` : "", absender ? `Absender: ${absender}` : "", betrifft.length ? `Person: ${betrifft.join(", ")}` : "",
    vorgang ? `Vorgang: ${vorgang}` : "", z.betrag ? `Betrag: ${z.betrag}${z.richtung ? ` (${z.richtung})` : ""}` : ""].filter(Boolean).join(" · ");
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
