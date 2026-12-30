/**
 * Voller Text je Dokument (2.28.122, HS4 nach Klaus: „einmal lesen, nie wieder“). Das Register trägt nur einen Auszug (TEXTAUSZUG_MAX);
 * der ganze gelesene Text liegt als eigene kleine Datei beim Dokument – im Pro-Tresor verschlüsselt neben dem Original, sonst im
 * Aktenordner unter 01_Dokumente/Volltext/<Kennung>.json (läuft so mit jedem Backup und jedem Einlesen mit). Das Original bleibt unverändert.
 * Hier nur Form und Regeln, ohne Speicher.
 */
/** organizer = vom Datei-Organizer mitgebracht · eingang = beim Eingang gelesen (Textebene oder Texterkennung) · stapel = aus „Stapel prüfen“ · genau = Genau-Lesen */
export type VolltextQuelle = "organizer" | "eingang" | "stapel" | "genau";
/** Inhalt der Datei: Text und je Seite der Bereich im Text ([von, bis) – „Zeilen-Stand je Seite“), Quelle, Zeitpunkt. */
export type VolltextDatei = { format: "volltext"; fassung: 1; dokument: string; quelle: VolltextQuelle; am: string; text: string; seiten: Array<[number, number]> };
/** Verweis im Register (klein): wo die Datei liegt, wie lang, woher. */
export type VolltextVerweis = { pfad: string; zeichen: number; seiten: number; quelle: VolltextQuelle; am: string; /** 2.28.154: Prüfsumme der Datei, aus der er gelesen wurde – steht nur da, wenn inzwischen eine andere Fassung vom anderen Gerät gilt; dann passt der Text nicht mehr */ summe?: string };

/** Obergrenze je Dokument (rund 300 volle Seiten); was darüber liegt, wird abgeschnitten. */
export const VOLLTEXT_MAX = 1_000_000;
export const VOLLTEXT_QUELLEN: readonly VolltextQuelle[] = ["organizer", "eingang", "stapel", "genau"];

/** Seitenbereiche: Seiten sind im Text durch einen Seitenvorschub (\f) getrennt; ohne \f ist alles eine Seite. */
export function seitenBereiche(text: string): Array<[number, number]> {
  const out: Array<[number, number]> = []; let von = 0;
  for (let i = 0; i < text.length; i++) if (text[i] === "\f") { out.push([von, i]); von = i + 1; }
  out.push([von, text.length]);
  return out;
}

export function volltextBauen(dokument: string, text: string, quelle: VolltextQuelle, am = new Date().toISOString()): VolltextDatei {
  const t = text.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000e-\u001f\u007f]/g, "").slice(0, VOLLTEXT_MAX);
  return { format: "volltext", fassung: 1, dokument, quelle, am, text: t, seiten: seitenBereiche(t) };
}

/** Liest eine Datei; nur wenn Form, Kennung und Seitenbereiche stimmen – sonst null (dann gilt der Auszug im Register). */
export function volltextLesen(json: string, dokument: string): VolltextDatei | null {
  let v: unknown; try { v = JSON.parse(json); } catch { return null; }
  const d = v as Partial<VolltextDatei>;
  if (!d || d.format !== "volltext" || d.fassung !== 1 || d.dokument !== dokument || typeof d.text !== "string" || d.text.length > VOLLTEXT_MAX) return null;
  if (!VOLLTEXT_QUELLEN.includes(d.quelle as VolltextQuelle) || typeof d.am !== "string" || !Array.isArray(d.seiten)) return null;
  if (!d.seiten.every((s) => Array.isArray(s) && s.length === 2 && Number.isInteger(s[0]) && Number.isInteger(s[1]) && s[0] >= 0 && s[0] <= s[1] && s[1] <= d.text!.length)) return null;
  return d as VolltextDatei;
}

/** Text einer Seite (1 …) – für Treffer „auf Seite n“. */
export function seitenText(v: VolltextDatei, seite: number): string { const s = v.seiten[seite - 1]; return s ? v.text.slice(s[0], s[1]) : ""; }

/** Eine eigene Datei lohnt nur, wenn der Text länger ist als der Auszug im Register – sonst IST der Auszug der ganze Text. */
export function volltextNoetig(text: string | null | undefined, auszugMax: number): boolean { return !!text && text.trim().length > auszugMax; }

/** Welche Fassung gewinnt? „genau“ ersetzt alles; sonst ersetzt nur ein längerer Text (nie ein schlechteres Lesen ein besseres). */
export function volltextErsetzt(alt: Pick<VolltextVerweis, "quelle" | "zeichen"> | null | undefined, neu: { quelle: VolltextQuelle; zeichen: number }): boolean {
  if (!alt) return true;
  if (neu.quelle === "genau") return true;
  if (alt.quelle === "genau") return false;
  return neu.zeichen > alt.zeichen;
}

/** Für die Suche: jedes Wort des vollen Texts einmal (klein, ohne Akzente, ß → ss – wie normalizeFamilySearch), in der Reihenfolge des
 *  ersten Vorkommens. Die Suche arbeitet wortweise; so durchsucht sie bei jeder Eingabe statt 150.000 Zeichen je Dokument nur die
 *  verschiedenen Wörter (bei 100 Seiten wenige tausend) – wichtig bei vielen langen Texten auf dem Tablet. */
export function suchWoerter(text: string, max = 200_000): string {
  const gesehen = new Set<string>(); const out: string[] = []; let laenge = 0;
  for (const w of text.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").split(/[^\p{L}\p{N}.]+/u)) {
    const t = w.replace(/^\.+|\.+$/g, "");
    if (t.length < 2 || gesehen.has(t)) continue;
    gesehen.add(t); out.push(t); laenge += t.length + 1;
    if (laenge > max) break;
  }
  return out.join(" ");
}
