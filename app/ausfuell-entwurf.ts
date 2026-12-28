// Entwurf im Fenster „Ausfüllen“ (2.28.136, HS5 22.12.2026, Datenverlust): Eingetragenes war weg, sobald das Fenster zuging oder die App endete.
// Jetzt liegt es je Unterlage im Speicher der App auf DIESEM Gerät, bis es gespeichert oder verworfen ist – nie im Tresor, nie in einer Sicherung.
// Eine Unterschrift geht nie in den Entwurf (sie liegt sonst nur verschlüsselt); sie wird neu eingesetzt. Gegenstück für Workflow PDF: app/wfpdf-entwurf.ts.
import type { PdfQuelle } from "../lib/pdf-bearbeitung";
import { felderOrdnen, type AusfuellFeld } from "../lib/ausfuellen.ts";

export const AUSFUELL_ENTWURF = "familienakte-ausfuell-entwurf-v1", AUSFUELL_ENTWURF_TAGE = 30;
export type AusfuellEntwurf = { zeit: number; checksum: string; felder: AusfuellFeld[]; ohneUnterschrift?: boolean; /** 2.28.147: Reihenfolge der Seiten, zu der die Seitenzahlen der Felder gehören (`seitenFolge` der Unterlage) */ folge?: number[] };
type Alle = Record<string, AusfuellEntwurf>;
const schluessel = (q: Pick<PdfQuelle, "vaultId" | "dokumentId">) => `${q.vaultId}|${q.dokumentId}`;
const lesen = (): Alle => { try { const a = JSON.parse(localStorage.getItem(AUSFUELL_ENTWURF) || "{}"); return a && typeof a === "object" && !Array.isArray(a) ? a : {}; } catch { return {}; } };
const schreiben = (a: Alle) => { if (Object.keys(a).length) localStorage.setItem(AUSFUELL_ENTWURF, JSON.stringify(a)); else localStorage.removeItem(AUSFUELL_ENTWURF); };
const abgelaufen = (e: AusfuellEntwurf, jetzt: number) => !(e.zeit > jetzt - AUSFUELL_ENTWURF_TAGE * 86_400_000);

/** Was als Eingabe zählt: Lage, Beschriftung und Wert. Reine Vorschläge der Erkennung (ungeprüft und leer) sind noch keine. */
export const ausfuellStand = (felder: AusfuellFeld[]) => JSON.stringify(felder.filter((f) => f.herkunft !== "erkennung" || f.geprueft || (f.value !== "" && f.value !== false)).map((f) => [f.id, f.page, f.type, f.label, f.x, f.y, f.w, f.h, f.value]));

/** `folge` = heutige Reihenfolge der Seiten: wurden sie seit dem Entwurf umgeordnet, ziehen seine Felder mit. */
export function ausfuellEntwurfLesen(q: PdfQuelle, jetzt = Date.now(), folge?: number[]): AusfuellEntwurf | null {
  const e = lesen()[schluessel(q)];
  if (!e || !Array.isArray(e.felder)) return null;
  if (abgelaufen(e, jetzt)) { ausfuellEntwurfLoeschen(q); return null; }
  const n = (folge || e.folge)?.length; if (!n || e.folge && folge && e.folge.length !== folge.length || (globalThis as { __ausfuellFelderAlt?: boolean }).__ausfuellFelderAlt) return e;
  const von = e.folge || Array.from({ length: n }, (_, i) => i), ziel = folge || Array.from({ length: n }, (_, i) => i);
  return { ...e, felder: felderOrdnen(e.felder, ziel.map((alt) => von.indexOf(alt))) };
}
/** Wirft, wenn das Gerät den Entwurf nicht annimmt (Speicher voll) – der Aufrufer sagt es. */
export function ausfuellEntwurfSchreiben(q: PdfQuelle, felder: AusfuellFeld[], jetzt = Date.now(), folge?: number[]) {
  const ohneUnterschrift = felder.some((f) => f.type === "unterschrift" && f.value);
  schreiben({ ...lesen(), [schluessel(q)]: { zeit: jetzt, checksum: q.checksum, felder: felder.map((f) => (f.type === "unterschrift" ? { ...f, value: "" } : f)), ...(ohneUnterschrift ? { ohneUnterschrift } : {}), ...(folge ? { folge } : {}) } });
}
export function ausfuellEntwurfLoeschen(q: Pick<PdfQuelle, "vaultId" | "dokumentId">) { const a = lesen(), k = schluessel(q); if (k in a) { delete a[k]; schreiben(a); } }
/** Beim Start: Entwürfe älter als 30 Tage weg. Ergebnis: Zahl der gelöschten. */
export function ausfuellEntwuerfeAufraeumen(jetzt = Date.now()): number {
  const a = lesen(), alt = Object.keys(a).filter((k) => abgelaufen(a[k], jetzt)); if (!alt.length) return 0;
  for (const k of alt) delete a[k];
  schreiben(a); return alt.length;
}
