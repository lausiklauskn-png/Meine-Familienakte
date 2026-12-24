/**
 * Startkasten „Neue Unterlagen“ (Plan HS „vereinfachen“ 07.12.2026, B2; Sitzung S2). Einziger Import: S4s Fristen-Zahl.
 *
 * Gezählt wird, was noch auf den Nutzer wartet:
 *  - Eingang: wartende Eingänge (nicht übernommen, nicht verworfen) und neue Dateien im Eingangsordner,
 *  - Pro-Tresor: noch nicht abgeholte Übergaben anderer Pro-Apps (Datei-Organizer, Private Brain Pro) – `null`, wenn der Tresor
 *    nicht offen ist (dann wird nichts geraten),
 *  - erkannte Fristen: aus Unterlagen gelesene Fristen, die noch nicht bestätigt sind.
 *
 * Erkannte Fristen zählt S4 (`fristenZuBestaetigen` in lib/fristen-sicher.ts) – ein Weg, keine zweite Regel.
 */
import { fristenZuBestaetigen, fristenZuBestaetigenListe } from "./fristen-sicher.ts";
import { eingangTitel, type EingangTitelQuelle } from "./eingang-titel.ts";

export type NeueUnterlagenZahl = { eingang: number; tresor: number | null; fristen: number; gesamt: number };

type EingangEintrag = { status?: string; savedDocumentId?: string | null; dasselbe?: boolean };
type Datensatz = { recordType: string; status: string; data: unknown };

/** Gleiche Regel wie `eingangPruefbar` (lib/pro-begleitdatei.ts): wartet, solange nicht übernommen oder verworfen. */
export function eingangWartet(item: EingangEintrag | null | undefined): boolean {
  return !!item && !!item.status && item.status !== "Übernommen" && item.status !== "Nicht übernommen" && !item.savedDocumentId && !item.dasselbe;
}

export function neueUnterlagenZaehlen(input: { eingang: EingangEintrag[]; ordnerDateien?: number; tresorUebergaben?: number | null; records?: Datensatz[] }): NeueUnterlagenZahl {
  const eingang = input.eingang.filter(eingangWartet).length + Math.max(0, input.ordnerDateien || 0);
  const tresor = typeof input.tresorUebergaben === "number" && input.tresorUebergaben >= 0 ? input.tresorUebergaben : null;
  const fristen = fristenZuBestaetigen(input.records || []);
  return { eingang, tresor, fristen, gesamt: eingang + (tresor || 0) + fristen };
}

/** Kurze Zeile unter der Zahl, z. B. „3 im Eingang · 2 im Pro-Tresor · 1 Frist prüfen“. */
export function neueUnterlagenText(z: NeueUnterlagenZahl): string {
  const teile: string[] = [];
  if (z.eingang) teile.push(`${z.eingang} im Eingang`);
  if (z.tresor) teile.push(`${z.tresor} im Pro-Tresor`);
  if (z.fristen) teile.push(`${z.fristen} Frist${z.fristen === 1 ? "" : "en"} prüfen`);
  return teile.length ? teile.join(" · ") : "nichts wartet";
}

/** 2.28.143 (Gerätetest: „25 · noch nicht abgelegt“ waren 25 Fristen): die Zeile im Kasten nennt, was wirklich wartet – kurz, je Art getrennt. */
export function neueUnterlagenKurz(z: NeueUnterlagenZahl): string {
  const ablegen = z.eingang + (z.tresor || 0), f = z.fristen ? `${z.fristen === 1 ? "Frist" : "Fristen"} prüfen` : "";
  if (!z.gesamt) return "nichts wartet";
  return !ablegen ? f : !z.fristen ? "noch nicht abgelegt" : `${ablegen} ablegen · ${z.fristen} ${f}`;
}

/**
 * Kasten „Eingang“ der Startseite (Gerätetest 2.28.106 Fund 9, Klaus 08.12.2026): ersetzt „Neue Unterlagen“ und „Neu in der Akte“.
 * Klappt eine Liste auf: was wartet, je Zeile ein Herkunfts-Schildchen – Tresor (andere Pro-Apps), Mail, Ordner, Datei (selbst
 * abgelegt), Frist (erkannt, noch zu bestätigen). Zählt genau dasselbe wie `neueUnterlagenZaehlen` (eine Regel).
 */
export type EingangHerkunft = "Tresor" | "Mail" | "Ordner" | "Datei" | "Frist" | "Vorschlag" | "Stapel";
export type EingangZeile = { art: "eingang" | "frist" | "tresor"; id: string; herkunft: EingangHerkunft; titel: string; /** 2.28.124: Dateiname, wenn der Titel ein Vorschlag ist */ datei?: string };
type EingangVoll = EingangEintrag & Omit<EingangTitelQuelle, "uebergabeVorschlag"> & { id?: string; file?: { name?: string }; source?: string; ordnerDatei?: string | null;
  proUebergabe?: unknown; uebergabeVorschlag?: { mail?: unknown; dokumentart?: string; hinweis?: string } | null; stapelTeil?: unknown };
type FristSatz = Datensatz & { id: string };

export function eingangHerkunft(item: EingangVoll): EingangHerkunft {
  if (item.uebergabeVorschlag?.mail || /\.eml$/i.test(item.file?.name || "")) return "Mail";
  // 2.28.124: „Tresor“ nur für echte Pro-Tresor-Übergaben; ein KI-/Übergabe-Vorschlag heißt „Vorschlag“, ein Teil aus „Stapel prüfen“ „Stapel“
  if ((globalThis as { __eingangTitelAlt?: boolean }).__eingangTitelAlt) { if (item.proUebergabe || item.uebergabeVorschlag) return "Tresor"; }
  else { if (item.proUebergabe) return "Tresor"; if (item.stapelTeil) return "Stapel"; if (item.uebergabeVorschlag) return "Vorschlag"; }
  if (item.ordnerDatei || item.source === "local-inbox" || item.source === "onedrive-inbox") return "Ordner";
  return "Datei";
}

export function eingangZeilen(input: { eingang: EingangVoll[]; ordnerDateien?: string[]; tresorUebergaben?: number | null; records?: FristSatz[] }): EingangZeile[] {
  const zeilen: EingangZeile[] = [];
  const tresor = typeof input.tresorUebergaben === "number" && input.tresorUebergaben > 0 ? input.tresorUebergaben : 0;
  if (tresor) zeilen.push({ art: "tresor", id: "tresor", herkunft: "Tresor", titel: `${tresor} Übergabe${tresor === 1 ? "" : "n"} im Pro-Tresor – wird gleich abgeholt` });
  input.eingang.filter(eingangWartet).forEach((e, i) => { const t = eingangTitel(e); zeilen.push({ art: "eingang", id: e.id || `e${i}`, herkunft: eingangHerkunft(e), titel: t.titel, ...(t.datei ? { datei: t.datei } : {}) }); });
  (input.ordnerDateien || []).forEach((name, i) => zeilen.push({ art: "eingang", id: `ordner-${i}`, herkunft: "Ordner", titel: name }));
  for (const r of fristenZuBestaetigenListe(input.records || [])) {
    const d = (r.data || {}) as { title?: string; dueAt?: string }; const tag = /^\d{4}-\d{2}-\d{2}/.test(String(d.dueAt || "")) ? ` bis ${String(d.dueAt).slice(8, 10)}.${String(d.dueAt).slice(5, 7)}.${String(d.dueAt).slice(0, 4)}` : "";
    zeilen.push({ art: "frist", id: r.id, herkunft: "Frist", titel: `Frist erkannt: ${(d.title || "ohne Titel").replace(/^Frist:\s*/i, "")}${tag}` });
  }
  return zeilen;
}
