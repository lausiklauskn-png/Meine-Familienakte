// „ähnlich wie … in der Akte“ (Gerätetest 03.12.2026, Punkte 12/12a). Gleiches (gleiche Prüfsumme) erkennt der Eingang schon
// („Nicht doppelt abgelegt“). Hier: gleiche PDF-Herkunft bei anderem Inhalt (= andere Fassung derselben Datei, lib/pdfkennung)
// oder – ohne Kennung – gleicher Absender, gleiches Datum und ähnlicher Titel. Rein, ohne Browser; dieselbe Regel liest der
// Datei-Organizer aus der Fingerabdruck-Liste (Format: Private-Akte docs/PLAN_2026-12-03_VERTEILUNG.md).
export type AktenEintrag = { id: string; titel: string; sha256?: string | null; pdfKennung?: string | null; absender?: string | null; datum?: string | null };
export type Neuzugang = { sha256?: string | null; pdfKennung?: string | null; absender?: string | null; datum?: string | null; titel?: string | null };
export type Aehnlich = { id: string; titel: string; grund: "fassung" | "angaben" };

const norm = (s: string | null | undefined) => String(s || "").toLocaleLowerCase("de").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9äöüß]+/g, " ").trim();
const woerter = (s: string | null | undefined) => new Set(norm(s).split(" ").filter((w) => w.length > 2));
/** Anteil gemeinsamer Wörter (Jaccard) zweier Titel, 0 … 1. */
export function titelAehnlichkeit(a: string | null | undefined, b: string | null | undefined): number {
  const x = woerter(a), y = woerter(b); if (!x.size || !y.size) return 0;
  let gemeinsam = 0; for (const w of x) if (y.has(w)) gemeinsam++;
  return gemeinsam / (x.size + y.size - gemeinsam);
}
const tag = (d: string | null | undefined) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : "");

export function aehnlichInAkte(neu: Neuzugang, akte: AktenEintrag[]): Aehnlich | null {
  const sha = (neu.sha256 || "").toLowerCase();
  const andere = akte.filter((e) => !sha || (e.sha256 || "").toLowerCase() !== sha); // Gleiches meldet der Eingang selbst
  if (neu.pdfKennung) { const f = andere.find((e) => e.pdfKennung && e.pdfKennung === neu.pdfKennung); if (f) return { id: f.id, titel: f.titel, grund: "fassung" }; }
  const d = tag(neu.datum); if (!d) return null;
  const abs = norm(neu.absender);
  let best: { e: AktenEintrag; w: number } | null = null;
  for (const e of andere) {
    if (tag(e.datum) !== d) continue;
    const eAbs = norm(e.absender);
    const absPasst = abs && eAbs ? abs === eAbs || abs.includes(eAbs) || eAbs.includes(abs) : null;
    if (absPasst === false) continue;
    const w = titelAehnlichkeit(neu.titel, e.titel);
    if (w >= (absPasst ? 0.5 : 0.6) && (!best || w > best.w)) best = { e, w };
  }
  return best ? { id: best.e.id, titel: best.e.titel, grund: "angaben" } : null;
}
/** Absender aus der Notiz einer abgelegten Unterlage („Briefkopf: Absender …“ oder „E-Mail-Herkunft: …“). */
export function absenderAusNotiz(notes: string | null | undefined): string | null {
  const t = String(notes || "");
  const m = /Briefkopf: Absender ([^·\n]+)/.exec(t) || /E-Mail-Herkunft: ([^·\n]+)/.exec(t);
  const a = m?.[1].trim(); return a && a !== "Absender unbekannt" ? a : null;
}
