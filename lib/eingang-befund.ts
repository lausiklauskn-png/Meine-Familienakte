/**
 * 2.28.144 (Gerätefund 2.28.143, 557 Dateien aus dem Organizer): was hinter einer Zeile „Übernommen“ im Eingang wirklich steht.
 *
 * verwechselt – die Akte hielt den Brief für einen ähnlichen, der schon da war (nur am Text erkannt, bis 2.28.143), und legte ihn NICHT ab. Jeder nennt aber
 *               Angaben, die der andere nicht hat (Datum, Kennzeichen, Nummer), oder es lässt sich nicht vergleichen (`unklar`).
 * gleich      – die Unterlage von damals gibt es nicht mehr, derselbe Brief liegt aber als andere Unterlage in der Akte (spätere Übergabe).
 * geloescht   – im Protokoll steht „Endgültig gelöscht“ mit Tag.
 * fremd       – im Protokoll dieser Akte kam die Unterlage nie vor (frühere oder andere Akte auf diesem Gerät; die Eingangsliste gibt es je App einmal).
 * fehlt       – sie war hier abgelegt, steht nicht mehr da, und niemand hat sie gelöscht. Das darf nicht sein und wird rot gezeigt.
 *
 * Rein (keine Oberfläche, kein Speicher); `luft` gibt zwischendurch den Bildschirm frei.
 */
import type { CentralIntakeQueueItem } from "./central-intake";
import { merkmaleAehnlich, merkmaleWidersprechen, nurUeberText, NUR_TEXT, textMerkmale, textVergleich, ueberschrieben, type OrganizerHerkunft, type TextMerkmale } from "./organizer-aktualisieren.ts";

export type EingangBefund =
  | { art: "verwechselt"; docId: string; /** Titel vor der Verwechslung */ titel: string; /** heutiger Titel, wenn er dabei überschrieben wurde */ jetzt?: string; unklar: boolean; /** Quelldatei und Seiten des nicht abgelegten Briefs */ quelle?: string }
  | { art: "gleich"; docId: string; titel: string; /** Name + Größe oder Herkunft; sonst nur gleicher Text */ sicher: boolean }
  | { art: "geloescht" | "fehlt"; am: string }
  | { art: "fremd" };
export type BefundDok = { id: string; titel: string; originalName: string; sizeBytes: number; addedAt?: string; aussortiert?: unknown; textAuszug?: string | null; organizerHerkunft?: OrganizerHerkunft | null };
export type BefundProtokoll = { at?: string; action?: string; recordId?: string | null; details?: string | null };
type Zeile = Pick<CentralIntakeQueueItem, "id" | "status" | "savedDocumentId" | "file" | "analysis" | "organizerText" | "organizerFertig" | "dasselbe" | "addedAt">;

export const zeilenText = (z: Pick<Zeile, "organizerText" | "analysis">) => (z.organizerText || z.analysis?.contentHint || "").trim();
/** Muss sich der Nutzer das ansehen? (verwechselt: noch ablegen; fehlt: nachsehen) */
export const befundOffen = (b: EingangBefund | null | undefined) => b?.art === "verwechselt" || b?.art === "fehlt";
const gleicheSeiten = (a?: OrganizerHerkunft | null, b?: OrganizerHerkunft | null) => !!a && !!b && a.datei.toLocaleLowerCase("de") === b.datei.toLocaleLowerCase("de") && a.seiten.length === b.seiten.length && a.seiten.every((s, i) => s === b.seiten[i]);

export const quelleText = (h: OrganizerHerkunft) => `${h.datei}, Seite ${h.seiten[0]}${h.seiten.length > 1 ? `–${h.seiten[h.seiten.length - 1]}` : ""}`;

export async function eingangBefunde(queue: readonly Zeile[], docs: readonly BefundDok[], protokoll: readonly BefundProtokoll[], luft: () => Promise<void> = async () => undefined): Promise<Map<string, EingangBefund>> {
  const aus = new Map<string, EingangBefund>(), nachId = new Map(docs.map((d) => [d.id, d])), ueberText = nurUeberText(protokoll);
  const offen = queue.filter((z) => z.status === "Übernommen" && z.savedDocumentId && (!nachId.has(z.savedDocumentId) || ueberText.has(z.savedDocumentId)));
  if (!offen.length) return aus;
  let seit = Date.now(); const pause = async () => { if (Date.now() - seit > 12) { await luft(); seit = Date.now(); } };
  const gemerkt = new Map<string, TextMerkmale>(), von = (d: BefundDok) => { let m = gemerkt.get(d.id); if (!m) { m = textMerkmale(d.textAuszug || ""); gemerkt.set(d.id, m); } return m; };
  for (const z of offen) {
    const text = zeilenText(z), meine = text ? textMerkmale(text) : null, name = z.file.name.toLocaleLowerCase("de"), her = z.organizerFertig?.herkunft;
    const anders = (d: BefundDok) => !!meine && !!d.textAuszug?.trim() && merkmaleWidersprechen(meine, von(d));
    /** derselbe Brief als andere Unterlage der Akte? Am Text allein nur ohne Widerspruch und ab 80 % – das ist ein Hinweis, kein Beweis. */
    const suchen = async (): Promise<{ d: BefundDok; sicher: boolean } | null> => {
      for (const d of docs) if (d.id !== z.savedDocumentId && !d.aussortiert && !anders(d) && (gleicheSeiten(her, d.organizerHerkunft) || (d.sizeBytes === z.file.size && d.originalName.toLocaleLowerCase("de") === name))) return { d, sicher: true };
      if (meine) for (const d of docs) { await pause(); if (d.id !== z.savedDocumentId && !d.aussortiert && d.textAuszug?.trim() && !anders(d) && merkmaleAehnlich(meine, von(d)) >= 0.8 && textVergleich(text, d.textAuszug) === "gleich") return { d, sicher: false }; }
      return null;
    };
    const da = nachId.get(z.savedDocumentId!);
    if (da) {
      if (da.addedAt && z.addedAt <= da.addedAt) continue; // die eigene Zeile der Unterlage: sie lag im Eingang, bevor es die Unterlage gab
      const v = z.dasselbe ? "gleich" : textVergleich(text, da.textAuszug); if (v === "gleich" || await suchen()) continue;
      const titel = ueberschrieben(protokoll.find((e) => e.recordId === da.id && e.details?.includes(NUR_TEXT))?.details).titel?.alt || da.titel;
      aus.set(z.id, { art: "verwechselt", docId: da.id, titel, ...(titel !== da.titel ? { jetzt: da.titel } : {}), unklar: v === "unklar", ...(her ? { quelle: quelleText(her) } : {}) }); continue;
    }
    const g = await suchen(); if (g) { aus.set(z.id, { art: "gleich", docId: g.d.id, titel: g.d.titel, sicher: g.sicher }); continue; }
    const eigene = protokoll.filter((e) => e.recordId === z.savedDocumentId), weg = eigene.find((e) => e.action === "Endgültig gelöscht");
    aus.set(z.id, weg ? { art: "geloescht", am: weg.at || "" } : eigene.length ? { art: "fehlt", am: eigene.find((e) => e.action === "Dokument erfasst")?.at || "" } : { art: "fremd" });
  }
  return aus;
}
/** Wie viele Briefe der Liste nur am Text wiedererkannt wurden (für „n von m wiedererkannten Briefen bitte ansehen“). */
export const wiedererkannt = (queue: readonly Zeile[], protokoll: readonly BefundProtokoll[]): number => { const t = nurUeberText(protokoll); return new Set(queue.filter((z) => z.status === "Übernommen" && !!z.savedDocumentId && t.has(z.savedDocumentId)).map((z) => z.savedDocumentId)).size; };
