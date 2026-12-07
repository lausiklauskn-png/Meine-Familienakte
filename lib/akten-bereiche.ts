/**
 * Eigene Lebensbereiche und Unterpunkte als Teil der Akte (HS-Entscheidung 07.12.2026 zu S1 Teil B: „gehören zur Akte, nicht zum
 * Gerät“). Sie liegen im Register (Feld `aktenBereiche`) und reisen mit Backup, Auto-Backup, Einlesen und Geräteabgleich.
 * Zusammenführen ergänzt nur: was hier steht, bleibt; was dort zusätzlich steht, kommt dazu (gleicher Name ohne Groß/Klein =
 * derselbe Bereich bzw. Unterpunkt). Ohne Importe, ohne Speicher.
 */
export type Unterpunkt = { id: string; name: string; suche: string; art?: string; person?: string };
export type Unterpunkte = Record<string, Unterpunkt[]>;
export type AktenBereiche = { eigene: string[]; unterpunkte: Unterpunkte };
export const LEERE_AKTEN_BEREICHE: AktenBereiche = { eigene: [], unterpunkte: {} };

const k = (s: string) => s.toLocaleLowerCase("de");
const sauber = (s: unknown, max: number) => typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Unbekanntes aus dem Register in eine gültige Form bringen (fehlerhafte Einträge fallen weg). */
export function aktenBereicheLesen(roh: unknown): AktenBereiche {
  const o = (roh && typeof roh === "object" ? roh : {}) as { eigene?: unknown; unterpunkte?: unknown };
  const eigene: string[] = [];
  for (const e of Array.isArray(o.eigene) ? o.eigene : []) { const n = sauber(e, 100); if (n && !eigene.some((x) => k(x) === k(n))) eigene.push(n); }
  const unterpunkte: Unterpunkte = {};
  for (const [bereich, liste] of Object.entries(o.unterpunkte && typeof o.unterpunkte === "object" ? o.unterpunkte as Record<string, unknown> : {})) {
    const gut: Unterpunkt[] = [];
    for (const u of Array.isArray(liste) ? liste : []) {
      const x = u as Partial<Unterpunkt>; const name = sauber(x.name, 80);
      if (typeof x.id !== "string" || !name || gut.some((g) => k(g.name) === k(name))) continue;
      gut.push({ id: x.id, name, suche: sauber(x.suche, 200), ...(x.art ? { art: sauber(x.art, 100) } : {}), ...(x.person ? { person: sauber(x.person, 100) } : {}) });
    }
    if (gut.length) unterpunkte[sauber(bereich, 100) || bereich] = gut.slice(0, 50);
  }
  return { eigene: eigene.slice(0, 200), unterpunkte };
}

/** Ergänzen: hier bleibt, was dort zusätzlich steht, kommt dazu. Null, wenn beide Seiten nichts haben. */
export function aktenBereicheZusammenfuehren(hier: unknown, dort: unknown): AktenBereiche | null {
  if (!hier && !dort) return null;
  const a = aktenBereicheLesen(hier), b = aktenBereicheLesen(dort);
  const eigene = [...a.eigene];
  for (const e of b.eigene) if (!eigene.some((x) => k(x) === k(e))) eigene.push(e);
  const unterpunkte: Unterpunkte = { ...a.unterpunkte };
  for (const [bereich, liste] of Object.entries(b.unterpunkte)) {
    const schluessel = Object.keys(unterpunkte).find((x) => k(x) === k(bereich)) || bereich;
    const da = [...(unterpunkte[schluessel] || [])];
    for (const u of liste) if (!da.some((x) => x.id === u.id || k(x.name) === k(u.name))) da.push(u);
    unterpunkte[schluessel] = da;
  }
  return { eigene, unterpunkte };
}

/** Eigenen Bereich umbenennen: Name in der Liste und Schlüssel der Unterpunkte. Gibt einen Fehlertext oder den neuen Stand zurück. */
export function aktenBereichUmbenennen(stand: AktenBereiche, alt: string, neu: string, feste: string[] = []): AktenBereiche | string {
  const name = sauber(neu, 100);
  if (!name) return "Bitte einen Namen eingeben.";
  if (!stand.eigene.some((x) => k(x) === k(alt))) return `„${alt}“ ist kein eigener Bereich.`;
  if (k(name) !== k(alt) && [...stand.eigene, ...feste].some((x) => k(x) === k(name))) return `„${name}“ gibt es schon.`;
  const eigene = stand.eigene.map((x) => k(x) === k(alt) ? name : x);
  const unterpunkte: Unterpunkte = {};
  for (const [bereich, liste] of Object.entries(stand.unterpunkte)) unterpunkte[k(bereich) === k(alt) ? name : bereich] = liste;
  return { eigene, unterpunkte };
}
