/**
 * Eingang und Bibliothek zeigen denselben Bestand (Klaus 07.12.2026, Brief 2026-12-08 Punkte 1–3, 15–17).
 *
 * Ein Eingang „Übernommen“ zeigt auf ein Dokument der Akte (`savedDocumentId`). Dieses Dokument kann inzwischen fehlen
 * (anderer Arbeitsplatz, Backup eingelesen, endgültig gelöscht) oder aus der Akte genommen sein. Hier steht, wie der
 * Eingang das erkennt und was er dann anbietet.
 */
import type { CentralIntakeQueueItem } from "./central-intake";
import { merkmaleWidersprechen, textMerkmale } from "./organizer-aktualisieren.ts";

/** Was der Eingang über ein Dokument der Akte wissen muss. */
export type BestandsDokument = { id: string; titel: string; bereich: string; aussortiert: boolean; eigenerTitel: boolean };

export type EingangDokument =
  | { stand: "da"; titel: string; bereich: string }
  | { stand: "aussortiert"; titel: string }
  | { stand: "fehlt" };

type Eingang = Pick<CentralIntakeQueueItem, "id" | "status" | "savedDocumentId" | "addedAt" | "file" | "analysis"> & Pick<Partial<CentralIntakeQueueItem>, "organizerText">;

/** Stand des Dokuments hinter einem übernommenen Eingang; null, wenn der Eingang nicht übernommen ist oder der Bestand nicht geladen. */
export function eingangDokument(item: Eingang, bestand: Map<string, BestandsDokument> | null): EingangDokument | null {
  if (item.status !== "Übernommen" || !bestand) return null;
  const d = item.savedDocumentId ? bestand.get(item.savedDocumentId) : undefined;
  if (!d) return { stand: "fehlt" };
  if (d.aussortiert) return { stand: "aussortiert", titel: d.titel };
  return { stand: "da", titel: d.titel, bereich: d.bereich };
}

/**
 * Punkt 3: dieselbe Datei (Name und Größe) wartet schon im Eingang – dann kommt sie nicht ein zweites Mal hinein.
 * Ist sie schon übernommen, geht sie wie bisher hinein und meldet „Mögliche Dublette“ (dort „Ist dasselbe“ oder „Beide behalten“);
 * die doppelten „Übernommen“-Zeilen, die daraus entstehen, räumt eingangAufraeumen weg.
 */
export function schonImEingang(datei: { name: string; size: number }, queue: Eingang[]): Eingang | null {
  return queue.find((item) => item.file.name === datei.name && item.file.size === datei.size && item.status !== "Übernommen" && item.status !== "Nicht übernommen") || null;
}

/** Tage, die Erledigtes (Übernommen, Nicht übernommen) im Eingang stehen bleibt; danach geht nur die Zeile weg. */
export const ERLEDIGT_TAGE = 30;

/**
 * Zeilen, die beim Laden aus der Warteschlange gehen dürfen – nie ein Dokument:
 * erledigte Eingänge älter als ERLEDIGT_TAGE und doppelte „Übernommen“ auf dasselbe Dokument (der neueste bleibt).
 */
export function eingangAufraeumen(queue: Eingang[], jetzt: Date, tage = ERLEDIGT_TAGE): Set<string> {
  const weg = new Set<string>();
  const grenze = jetzt.getTime() - tage * 86_400_000;
  for (const item of queue) {
    if (item.status !== "Übernommen" && item.status !== "Nicht übernommen") continue;
    const t = Date.parse(item.addedAt);
    if (Number.isFinite(t) && t < grenze) weg.add(item.id);
  }
  const neuester = new Map<string, Eingang>();
  for (const item of queue) {
    if (item.status !== "Übernommen" || !item.savedDocumentId || weg.has(item.id)) continue;
    const alt = neuester.get(item.savedDocumentId);
    if (!alt) { neuester.set(item.savedDocumentId, item); continue; }
    // 2.28.144: zwei VERSCHIEDENE Briefe auf derselben Unterlage – einer wurde nicht abgelegt; seine Zeile ist der einzige Hinweis darauf und bleibt.
    const text = (e: Eingang) => e.organizerText || e.analysis?.contentHint || "";
    if (text(item) && text(alt) && merkmaleWidersprechen(textMerkmale(text(item)), textMerkmale(text(alt)))) continue;
    const neuer = Date.parse(item.addedAt) > Date.parse(alt.addedAt) ? item : alt;
    weg.add(neuer === item ? alt.id : item.id);
    neuester.set(item.savedDocumentId, neuer);
  }
  return weg;
}

/**
 * Punkt 17: Dokumente, die ohne eigenen Titel abgelegt wurden (bis 2.28.103 bei Gesundheit), bekommen den lesbaren
 * Titel, den der Eingang zeigte. Nur wenn das Dokument noch keinen eigenen Titel trägt.
 */
export function titelNachtragen(queue: Eingang[], bestand: Map<string, BestandsDokument>, titelVon: (item: Eingang) => string): Array<{ id: string; titel: string }> {
  const raus = new Map<string, string>();
  for (const item of queue) {
    if (item.status !== "Übernommen" || !item.savedDocumentId || !item.analysis) continue;
    const d = bestand.get(item.savedDocumentId);
    if (!d || d.eigenerTitel || raus.has(d.id)) continue;
    const titel = titelVon(item).replace(/\s+/g, " ").trim();
    if (!titel || titel === item.file.name || titel === d.titel) continue;
    raus.set(d.id, titel.slice(0, 200));
  }
  return [...raus].map(([id, titel]) => ({ id, titel }));
}
