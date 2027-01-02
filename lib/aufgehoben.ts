/** Steckt der Inhalt einer älteren Sicherung nachweislich in einer neuen? Reine Rechnung über zwei Verzeichnisse, ohne Dateizugriff (29.12.2026).
 *
 *  Nötig, sobald Zahlen nichts mehr beweisen: nach einem Verlust, nach dem Einlesen einer Sicherung, oder wenn eine Sicherung ihre Zahl nicht kennt. Unabhängige Prüfung: die SSD hatte
 *  sechs Unterlagen mit Titeln, eingelesen wurde die ältere Kopie vom Gerät ohne Titel – gleich viele, gleiche Kennungen, und die Sicherung mit den Titeln wurde gelöscht.
 *
 *  Regel: im Zweifel nein, dann bleibt die ältere liegen. Eine Unterlage oder ein Eintrag gilt nur als aufgehoben, wenn er in der neuen
 *  - gleich ist, oder
 *  - jünger ist UND das Protokoll dort danach eine Änderung von Hand nennt. Der Zeitstempel allein genügt nicht: nach dem Einlesen eines alten Stands setzen ihn auch selbsttätige Läufe
 *    neu (Titel bereinigt, Text nachgetragen …), dann sähe der alte Stand wie der neuere aus.
 *  Ein Eintrag, der nur aus der Datei entstand (`ausDatei`), zählt nie. Fehlt etwas, muss das Protokoll es als gelöscht nennen. */
import { LOKALE_DOKUMENTFELDER, stabil } from "./abgleich.ts";

type Log = { at: string; action: string; recordId?: string | null; details?: string; ersetzt?: string[]; geloescht?: string[] };
type Unterlage = { id: string; checksum?: string | null; bereinigtVon?: string | null; original?: { checksum?: string } | null; updatedAt?: string; addedAt?: string; ausDatei?: unknown };
type Eintrag = { id: string; recordType?: string; status?: string; data?: unknown; notes?: unknown; updatedAt?: string; createdAt?: string };
type Bezug = { id: string; fromId: string; toId: string; relationType?: string };
export type Verzeichnis = { updatedAt?: string; documents: readonly Unterlage[]; records: readonly Eintrag[]; relations: readonly Bezug[]; auditLog: readonly Log[]; memoryDrafts?: readonly { id: string }[]; aktenBereiche?: { eigene?: readonly string[] } | null; papierkorb?: unknown };

/** Selbsttätige Läufe und das Zurückholen selbst – keine Änderung von Hand. */
const SELBST = /^(?:Titel (?:nachgetragen|bereinigt)|Voller Text gespeichert|Genau gelesen|Herkunft nachgetragen|Speicherort ergänzt|Backup |Stand zurückgeholt|Dateien wieder aufgenommen|Dokument erfasst|Termin (?:im Kalender wiedererkannt|beim Einlesen|aus dem Kalender)|Ende aus dem Kalender|Kalender$|Doppelte|Erinnerungen umgezogen|Original(?:e|) in |Ausgewähltes Original|Akte in den |FaWoGa|Beträge nachgerechnet)/;
/** Wo die Datei auf diesem Gerät liegt, Zeitstempel und Technisches sind kein Inhalt. */
const TECHNIK = new Set<string>([...LOKALE_DOKUMENTFELDER, "id", "updatedAt", "addedAt", "source", "pdfRueckgabe", "pdfKennung", "ausDatei"]);
/** Was die App selbst wieder liest: es genügt, dass es da ist. */
const GELESEN = new Set<string>(["textAuszug", "volltext", "genau", "original", "scanPageCount", "scanOriginalCount", "sizeBytes", "originalName", "mimeType"]);
/** Welche Änderung von Hand welche Angabe erklärt. Was hier nicht steht, erklärt jede Änderung von Hand an der Unterlage. */
const ERKLAERT: Record<string, RegExp> = (() => { const alles = "Erkennung geändert|Von KI gegengelesen|Gegenlesen rückgängig|aus dem Organizer aktualisiert|Verwechslung zurückgenommen|Vorbild", datei = "PDF-Bearbeitung|Seiten umgeordnet|Original wiederhergestellt|aus dem Organizer aktualisiert", r = (x: string) => new RegExp(`^(?:${x})`);
  return { titel: r(`Titel geändert|${alles}`), category: r(`Bereich (?:geändert|umbenannt)|${alles}`), documentDate: r(`Datum geändert|${alles}`), notes: r(`Notiz|Absender geändert|Art geändert|Person geändert|Beträge|Betrag|${alles}`), betraege: r(`Beträge|Betrag|${alles}`), steuer: r("Für die Steuer"), ausfuellen: r(`Ausfüllen|${datei}`), checksum: r(datei), seitenFolge: r(datei), aussortiert: r("Aus der Akte genommen|In die Akte zurückgeholt") }; })();
const leer = (x: unknown) => x === undefined || x === null || x === "" || (Array.isArray(x) && !x.length);
const ohneKalender = (x: unknown): unknown => x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !/^kalender/i.test(k) && !leer(v))) : x;

export function aufgehoben(alt: Verzeichnis, neu: Verzeichnis, /** Beispieldaten, die nicht mehr mitgesichert werden */ ohne?: ReadonlySet<string>): boolean {
  const seit = alt.updatedAt || "", nennt = (e: Log, id: string) => e.recordId === id || !!e.geloescht?.includes(id) || !!e.ersetzt?.includes(id) || (id.length > 7 && !!e.details?.includes(id));
  const imPapierkorb = new Set((Array.isArray(neu.papierkorb) ? neu.papierkorb as { recordIds?: string[]; records?: { id: string }[]; relations?: { id: string }[] }[] : []).flatMap((e) => [...(e.recordIds || []), ...(e.records || []).map((r) => r.id), ...(e.relations || []).map((r) => r.id)]));
  const weg = (id: string, wie = /gelöscht|geleert|verworfen|entfernt|zusammengelegt|zusammengeführt/i) => !!ohne?.has(id) || imPapierkorb.has(id) || neu.auditLog.some((e) => e.at > seit && wie.test(e.action) && !SELBST.test(e.action) && nennt(e, id));
  /** Der neue Stand ist jünger, und das Protokoll nennt danach eine Änderung von Hand, die genau das erklärt. */
  const erklaert = (id: string, a: { updatedAt?: string; addedAt?: string; createdAt?: string }, n: { updatedAt?: string }, wie?: RegExp) => { const ab = a.updatedAt || a.addedAt || a.createdAt || ""; return !!ab && !!n.updatedAt && n.updatedAt >= ab && neu.auditLog.some((e) => e.at > ab && !SELBST.test(e.action) && (!wie || wie.test(e.action)) && nennt(e, id)); };

  const nachId = new Map(neu.documents.map((d) => [d.id, d])), nachSumme = new Map(neu.documents.flatMap((d) => [d.checksum, d.bereinigtVon, d.original?.checksum].filter((s): s is string => !!s).map((s) => [s, d] as const))), heisstJetzt = new Map<string, string>();
  for (const d of alt.documents) {
    const n = nachId.get(d.id) || (d.checksum ? nachSumme.get(d.checksum) : undefined);
    if (!n) { if (weg(d.id, /gelöscht/i)) continue; return false; }
    heisstJetzt.set(d.id, n.id); if (n.ausDatei) return false;
    const a = d as Record<string, unknown>, b = n as Record<string, unknown>;
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (TECHNIK.has(k) || (GELESEN.has(k) ? leer(a[k]) || !leer(b[k]) : (leer(a[k]) && leer(b[k])) || stabil(a[k]) === stabil(b[k]))) continue;
      if (leer(a[k]) && !(k in ERKLAERT)) continue; // nur in der neuen: nichts verloren
      if (!erklaert(n.id, d, n, ERKLAERT[k])) return false;
    }
  }
  const eintraege = new Map(neu.records.map((r) => [r.id, r]));
  for (const r of alt.records) {
    const n = eintraege.get(r.id); if (!n) { if (weg(r.id)) continue; return false; }
    if (r.status !== n.status && !erklaert(r.id, r, n, /Status|Stand geändert|gelöscht|verworfen|erledigt|archiviert|bestätigt|wiederhergestellt|zusammen/i)) return false;
    if (stabil([leer(r.notes) ? null : r.notes, ohneKalender(r.data)]) !== stabil([leer(n.notes) ? null : n.notes, ohneKalender(n.data)]) && !erklaert(r.id, r, n, /geändert|bearbeitet|ergänzt|bestätigt|gespeichert|gelöscht|verworfen|wiederhergestellt|zusammen/i)) return false;
  }
  const bezug = (r: Bezug, von = r.fromId, nach = r.toId) => `${von}|${nach}|${r.relationType ?? ""}`, da = new Set(neu.relations.flatMap((r) => [r.id, bezug(r)])), endeWeg = (id: string) => !heisstJetzt.has(id) && !eintraege.has(id) && weg(id);
  for (const r of alt.relations) if (!da.has(r.id) && !da.has(bezug(r, heisstJetzt.get(r.fromId), heisstJetzt.get(r.toId))) && !weg(r.id, /gelöscht|gelöst|entfernt|geändert|gegengelesen|aktualisiert|zusammen/i) && !endeWeg(r.fromId) && !endeWeg(r.toId)) return false;
  const entwuerfe = new Set((neu.memoryDrafts || []).map((x) => x.id)); if ((alt.memoryDrafts || []).some((x) => !entwuerfe.has(x.id) && !weg(x.id, /Entwurf|Tagebuch/))) return false;
  const eigene = new Set(neu.aktenBereiche?.eigene || []); return (alt.aktenBereiche?.eigene || []).every((b) => eigene.has(b));
}
