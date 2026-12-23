// Fingerabdruck-Liste der Akte (Gerätetest 03.12.2026, Punkt 12b/12c; Format „Fassung 1“, festgelegt im Repo Private-Akte
// docs/PLAN_2026-12-03_VERTEILUNG.md › „Format der Fingerabdruck-Liste“). Nur Felder hinzufügen, nie umbenennen oder entfernen;
// `fassung` bleibt 1. Kein Inhalt: kein Text, keine Notiz, keine Person, kein Pfad – nur, was zum Wiedererkennen nötig ist.
export const FINGERABDRUCK_NAME = "fingerabdruecke-familienakte.json";
/** Dokumentpfad im Fach `familienakte` (Tresor-Paket: Dokumente/<kennung>/); der Name des Eintrags ist FINGERABDRUCK_NAME. */
export const FINGERABDRUCK_DOKUMENT = "fingerabdruecke-familienakte";
export type FingerabdruckEintrag = { sha256: string; pdfKennung: string | null; absender: string | null; datum: string | null; titel: string | null; groesse: number;
  /** 2.28.137, freiwillig: die Akte trägt eine bereinigte Kopie – Prüfsumme der Datei davor (der Organizer vergleicht beide). */ bereinigtVon?: string };
export type FingerabdruckListe = { format: "fingerabdruecke"; fassung: 1; app: "familienakte"; geraet: string; stand: string; eintraege: FingerabdruckEintrag[] };
type Quelle = { sha256?: string | null; pdfKennung?: string | null; absender?: string | null; datum?: string | null; titel?: string | null; groesse?: number | null; bereinigtVon?: string | null };
const text = (v: string | null | undefined, max = 300) => { const t = String(v || "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim(); return t ? t.slice(0, max) : null; };

/** Einträge in fester Reihenfolge (nach Prüfsumme), ohne Doppelte; ohne gültige Prüfsumme kein Eintrag. */
export function fingerabdruckEintraege(dokumente: Quelle[]): FingerabdruckEintrag[] {
  const m = new Map<string, FingerabdruckEintrag>();
  for (const d of dokumente) {
    const sha = String(d.sha256 || "").toLowerCase(); if (!/^[0-9a-f]{64}$/.test(sha) || m.has(sha)) continue;
    const datum = d.datum && /^\d{4}-\d{2}-\d{2}/.test(d.datum) ? d.datum.slice(0, 10) : null;
    m.set(sha, { sha256: sha, pdfKennung: text(d.pdfKennung, 128), absender: text(d.absender, 200), datum, titel: text(d.titel), groesse: Math.max(0, Math.trunc(Number(d.groesse) || 0)), ...(/^[0-9a-f]{64}$/i.test(d.bereinigtVon || "") ? { bereinigtVon: d.bereinigtVon!.toLowerCase() } : {}) });
  }
  return [...m.values()].sort((a, b) => a.sha256.localeCompare(b.sha256));
}
export function fingerabdruckListe(geraet: string, eintraege: FingerabdruckEintrag[], jetzt = new Date()): FingerabdruckListe {
  return { format: "fingerabdruecke", fassung: 1, app: "familienakte", geraet, stand: jetzt.toISOString().replace(/\.\d{3}Z$/, "Z"), eintraege };
}
/** Fester Schlüssel des Inhalts (ohne `stand`): unverändert → nicht neu schreiben. */
export const fingerabdruckSchluessel = (geraet: string, eintraege: FingerabdruckEintrag[]) => JSON.stringify([geraet, eintraege]);
