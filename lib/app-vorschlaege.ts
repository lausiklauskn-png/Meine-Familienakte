/**
 * „App ändern“ – Vorschläge einzeln merken, bündeln, teilen (Klaus 30.11.2026, Vorschau docs/vorschau/app-aendern-vorschlaege.html,
 * „genau so“). Nur Daten und Text, kein DOM, kein Netz. Gespeichert wird im Speicher der App auf dem Gerät, nicht im Tresor.
 * Beim Teilen werden Namen und persönliche Angaben über die Maske verdeckt – nur verdecken, kein Rückweg.
 */
import { maskieren, MARKE, type MaskeProfil } from "./maske.ts";
import type { Pseudonymisierer } from "./ki-auftrag.ts";

export type AppVorschlag = { id: string; text: string; zeit: string; seite: string; geteilt?: string };
export const VORSCHLAEGE_KEY = "fa-app-vorschlaege-v1";

export function vorschlaegeLesen(roh: string | null): AppVorschlag[] {
  try { const l = JSON.parse(roh || "[]"); return Array.isArray(l) ? l.filter((v) => v && typeof v.text === "string" && typeof v.id === "string") : []; } catch { return []; }
}
export function vorschlagNeu(liste: AppVorschlag[], text: string, seite: string, jetzt = new Date()): AppVorschlag[] {
  const t = text.trim(); if (!t) return liste;
  return [...liste, { id: `V${jetzt.getTime().toString(36)}${Math.random().toString(36).slice(2, 5)}`, text: t, zeit: jetzt.toISOString(), seite }];
}
export const vorschlagAendern = (liste: AppVorschlag[], id: string, text: string) => liste.map((v) => v.id === id && text.trim() ? { ...v, text: text.trim() } : v);
export const vorschlagWeg = (liste: AppVorschlag[], id: string) => liste.filter((v) => v.id !== id);
export const alsGeteilt = (liste: AppVorschlag[], ids: string[], jetzt = new Date()) => liste.map((v) => ids.includes(v.id) ? { ...v, geteilt: jetzt.toISOString() } : v);

const datum = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
export const kurzZeit = (iso: string) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "");

/** Nummerierter Block der gewählten Vorschläge. */
export function buendeln(liste: AppVorschlag[], fassung: string, heute = new Date()): string {
  return [`Verbesserungsvorschläge Familienakte ${fassung} – ${datum(heute.toISOString())}`,
    ...liste.map((v, i) => `${i + 1}. ${v.text.replace(/\s*\n\s*/g, " ")}${v.seite ? ` (Seite ${v.seite})` : ""}`)].join("\n");
}

/** Zum Teilen: Namen und persönliche Angaben verdecken (Stellen der Akte bleiben lesbar). Ohne Maske geht nichts hinaus. */
export function zumTeilen(p: Pseudonymisierer | undefined, text: string, profil: MaskeProfil): { text: string; verdeckt: number; leck: string | null } | null {
  if (!p) return null;
  const r = maskieren(p, text.replace(new RegExp(`^${MARKE.replace(/[⟦⟧]/g, "\\$&")}\\n?`), ""), { ...profil, nieVerdecken: [...(profil.nieVerdecken || []), ...profil.stellen] });
  return { text: r.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ""), verdeckt: Object.keys(r.map).length, leck: r.leck ?? (r.schonPseudonymisiert ? "nicht verdeckt" : null) };
}
