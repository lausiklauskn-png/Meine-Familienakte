// 2.28.145: Endete eine App mitten im Schreiben des Inhaltsverzeichnisses im gemeinsamen Tresor, nimmt der Tresor das Verzeichnis davor
// (Java, TresorOrdner) und legt einen Hinweis in jede Antwort (`tresorHinweise`). Hier die Regeln: was wird gezeigt und mit welchen Worten.
// Ohne DOM, ohne Netz.
export type TresorHinweis = { schluessel: string; art?: "abgeschnitten" | "veraendert"; ordner?: string; fach?: string; schreiber?: string; beiseite?: boolean; tresor?: string };
export type OhneEintrag = { verweis: string; id: string; ordner?: string; ziel?: string; groesse?: number; lesbar?: boolean; quittiert?: boolean };

const APPS: Record<string, string> = { "workflow-pdf-pro": "Workflow PDF Pro", familienakte: "Familienakte", "private-brain": "Private Brain Pro", "private-brain-v3": "Private Brain V3", bookledgerpro: "BookLedgerPro", "private-akte": "Private Akte", "datei-organizer": "Datei-Organizer" };
export const appName = (app = "") => APPS[app] || app || "einer anderen App";
export const hinweisSchluessel = (h: TresorHinweis) => `${h.tresor || ""}|${h.schluessel}`;

/** Welche Hinweise sind jetzt zu zeigen? Jeder unlesbare Stand einmal je Gerät (`gesehen`), ein neuer wieder. */
export function neueHinweise(antwort: unknown, gezeigt: ReadonlySet<string>, gesehen: ReadonlySet<string>): TresorHinweis[] {
  const liste = (antwort as { tresorHinweise?: unknown } | null)?.tresorHinweise;
  if (!Array.isArray(liste)) return [];
  return liste.filter((h): h is TresorHinweis => !!h && typeof h === "object" && typeof h.schluessel === "string" && !!h.schluessel)
    .filter((h) => !gezeigt.has(hinweisSchluessel(h)) && !gesehen.has(hinweisSchluessel(h)));
}

/** Was gerade noch gilt: die Liste einer ANDEREN App ist unlesbar, bis sie neu schreibt. Eigene schreibt die Akte beim nächsten Speichern selbst neu.
 *  null = diese Antwort sagt darüber nichts (nur Antworten mit Hinweisen oder ein offener Tresor zählen). */
export function nochGueltig(antwort: unknown): TresorHinweis[] | null {
  const a = antwort as { status?: string; tresorHinweise?: unknown } | null;
  if (!Array.isArray(a?.tresorHinweise)) return a?.status === "offen" || a?.status === "gesperrt" ? [] : null;
  return (a.tresorHinweise as TresorHinweis[]).filter((h) => !!h?.schluessel && !h.beiseite && h.schreiber !== "familienakte");
}
export const zeileText = (h: TresorHinweis) => `„${h.ordner || h.fach || "Tresor"}“: Die Liste von ${appName(h.schreiber)} ist nicht lesbar, die Akte nimmt die davor. Bitte ${appName(h.schreiber)} aktualisieren, öffnen und dort einmal etwas weitergeben.`;

export const BEFUND_SATZ = "Die Briefe sind noch da.";
export const BEFUND_ZUSATZ = "Das Speichern im Tresor wurde einmal unterbrochen.";
/** Der ganze Text hinter ⓘ. */
export function befundErklaerung(hinweise: readonly TresorHinweis[]): string {
  const orte = [...new Set(hinweise.map((h) => `„${h.ordner || h.fach || "Tresor"}“, geschrieben von ${appName(h.schreiber)}${h.art === "veraendert" ? " (Liste beschädigt oder verändert)" : " (Liste nur halb geschrieben)"}`))];
  return `Der Tresor führt eine Liste, welche Dateien darin liegen. Die neueste Liste ließ sich nicht lesen; die Akte nimmt die Liste davor. Gelöscht wurde nichts. In dieser Liste kann der zuletzt weitergegebene Brief fehlen – dann gib ihn noch einmal weiter, er kommt nicht doppelt an. Betroffen: ${orte.join("; ")}.`;
}

/** Kennung der Übergabe zu einer Datei ohne Eintrag: „Uebergaben/<Kennung>/<Datei>.fpt“. */
export const uebergabeKennung = (d: OhneEintrag) => { const t = String(d.verweis || "").split("/"); return t.length === 3 && t[0] === "Uebergaben" ? t[1] : ""; };
/** Der eigene Ausgang zu dieser Datei – nur daraus lässt sich noch einmal senden. Von wem eine andere Datei stammt, ist ihr nicht anzusehen. */
export function ausgangZu<A extends { vaultId: string; vertrag: { id: string; ziel: string } }>(d: OhneEintrag, vaultId: string, ausgaenge: readonly A[]): A | null {
  const id = uebergabeKennung(d);
  return (id && d.lesbar !== false && !d.quittiert && ausgaenge.find((a) => a.vaultId === vaultId && a.vertrag.id === id && a.vertrag.ziel === d.ziel)) || null;
}
export function ohneEintragText(d: OhneEintrag, name = ""): string {
  const kb = Math.max(1, Math.round((d.groesse || 0) / 1024));
  return `${name || "Datei"} · ${appName(d.ziel)} · ${d.lesbar === false ? "nicht lesbar" : `${kb} KB`}${d.quittiert ? " · dort schon angekommen" : name ? "" : " · Herkunft unklar"}`;
}
