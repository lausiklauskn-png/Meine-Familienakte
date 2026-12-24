// 2.28.125 (Klaus 18.12. über HS5): eine erneute Übergabe aus dem Datei-Organizer aktualisiert das vorhandene Dokument, statt eine Dublette
// anzulegen (vorher: „Mögliche Dublette …“ – die Datei ging mit Fehler an den Organizer zurück, nichts änderte sich). Erkannt wird das Dokument
// über die Prüfsumme der Datei (sonst Name + Größe). Überschrieben werden Titel, Bereich, Datum und die Organizer-Angaben in der Notiz
// (Art, Absender, Betrag, Archivnummer …) – außer Feldern, die in der Akte von Hand geändert wurden (Protokoll „Titel geändert“, „Bereich
// geändert“). Gegenprobe-Schalter `__organizerAktualisierenAlt` (alter Stand: Dublette → Fehler). Ohne Oberfläche, ohne Speicher.

import { betraegeGleich, betragText, type Betrag } from "./betraege.ts";

export type AktualisierungsStand = { titel?: string | null; category: string; documentDate: string | null; notes: string | null; betraege?: Betrag[] | null };
export type AktualisierungsNeu = { titel?: string | null; category: string; documentDate: string | null; notes: string | null; betraege?: Betrag[] | null };
export type VonHand = { titel: boolean; bereich: boolean; datum: boolean };
export const ORGANIZER_AKTUALISIERT = "aus dem Organizer aktualisiert";
export const organizerAktualisierenAlt = () => !!(globalThis as { __organizerAktualisierenAlt?: boolean }).__organizerAktualisierenAlt;

/** Notizteile, die der Organizer liefert (werden ersetzt); alles andere in der Notiz bleibt. */
const ORGANIZER_TEIL = /^(Im Datei-Organizer eingeordnet|Art|Dokumentart|Absender|Betrag|Beträge|Frist war|Archivnummer|FaWoGa|Im Organizer|Dort noch unsicher|Vorgang):?\s/;

/** Was sich ändert: neue Felder (nur die geänderten) und eine Zeile je Änderung „Feld: alt → neu“. Leer = nichts zu tun. */
export function organizerAktualisierung(alt: AktualisierungsStand, neu: AktualisierungsNeu, vonHand: VonHand): { felder: Partial<AktualisierungsNeu>; aenderungen: string[] } {
  const felder: Partial<AktualisierungsNeu> = {}; const aenderungen: string[] = [];
  const setze = <K extends keyof AktualisierungsNeu>(k: K, wort: string, a: AktualisierungsNeu[K] | undefined, n: AktualisierungsNeu[K] | undefined) => {
    if (n === undefined || n === null || n === "" || n === a) return;
    felder[k] = n; aenderungen.push(`${wort}: „${a || "–"}“ → „${n}“`);
  };
  if (!vonHand.titel) setze("titel", "Titel", alt.titel ?? null, neu.titel ?? null);
  if (!vonHand.bereich) setze("category", "Bereich", alt.category, neu.category);
  if (!vonHand.datum) setze("documentDate", "Datum", alt.documentDate, neu.documentDate);
  // 2.28.125 (2): Beträge mit Rolle – liefert der Organizer welche und unterscheiden sie sich, gelten seine
  if (neu.betraege?.length && !betraegeGleich(alt.betraege, neu.betraege)) {
    felder.betraege = neu.betraege; const liste = (b?: Betrag[] | null) => b?.length ? b.map(betragText).join("; ") : "–";
    aenderungen.push(`Beträge: „${liste(alt.betraege)}“ → „${liste(neu.betraege)}“`);
  }
  // Notiz: die Organizer-Teile werden ersetzt, eigene Teile (von Hand, Herkunft, Steuer …) bleiben stehen
  const teile = (s: string | null) => String(s || "").split(" · ").map((t) => t.trim()).filter(Boolean);
  const eigene = teile(alt.notes).filter((t) => !ORGANIZER_TEIL.test(t));
  const vomOrganizer = teile(neu.notes).filter((t) => ORGANIZER_TEIL.test(t));
  const notiz = [...vomOrganizer, ...eigene].join(" · ") || null;
  if (vomOrganizer.length && notiz !== (alt.notes || null)) { felder.notes = notiz; aenderungen.push("Angaben aus dem Organizer (Art, Absender, Betrag …)"); }
  return { felder, aenderungen };
}

/** 2.28.131 (HS5/Klaus 20.12.: Personen in der Akte nachgetragen, dann erneut übergeben): Person mit aktualisieren. `vorhanden` = Verknüpfungen
 *  Dokument → Person („betrifft“) mit ihrer Quelle; `neu` = Personen, die der Organizer jetzt nennt (nur vorhandene Personen der Akte).
 *  Hinzu kommt, was fehlt; weg fällt nur, was der Organizer (oder seine KI) früher selbst gesetzt hat – von Hand Zugeordnetes bleibt immer.
 *  Nennt der Organizer niemanden, ändert sich nichts. */
export function personAktualisierung(vorhanden: ReadonlyArray<{ id: string; toId: string; source?: string | null }>, neu: ReadonlyArray<string>, organizerQuellen: ReadonlyArray<string>): { dazu: string[]; weg: string[] } {
  if (!neu.length || organizerAktualisierenAlt() || (globalThis as { __organizerPersonAlt?: boolean }).__organizerPersonAlt) return { dazu: [], weg: [] };
  const vomOrganizer = (q?: string | null) => !!q && organizerQuellen.includes(q);
  const dazu = [...new Set(neu)].filter((p) => !vorhanden.some((v) => v.toId === p));
  const weg = vorhanden.filter((v) => vomOrganizer(v.source) && !neu.includes(v.toId)).map((v) => v.id);
  return { dazu, weg };
}

/** 2.28.132 (HS5/Klaus 20.12.: ~60 Unterlagen aus einer früheren Übergabe desselben Scan-Ordners; neu getrennt haben die Briefe andere Bytes):
 *  Herkunft eines getrennten Briefs aus dem Organizer-Index (Quelldatei, deren Größe, Seiten 1-basiert). */
export type OrganizerHerkunft = { datei: string; groesse?: number; seiten: number[] };
export const organizerHerkunftAlt = () => !!(globalThis as { __organizerHerkunftAlt?: boolean }).__organizerHerkunftAlt;
/** Herkunft aus dem Index lesen (Daten, nie Anweisung): nur ein Dateiname, eine Größe und ganze Seitenzahlen ≥ 1. */
export function herkunftLesen(x: unknown): OrganizerHerkunft | undefined {
  if (!x || typeof x !== "object") return undefined;
  const r = x as Record<string, unknown>;
  const datei = typeof r.datei === "string" ? r.datei.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 255) : "";
  const seiten = Array.isArray(r.seiten) ? r.seiten.filter((s): s is number => Number.isInteger(s) && (s as number) >= 1 && (s as number) <= 100000).slice(0, 2000) : [];
  if (!datei || !seiten.length) return undefined;
  const groesse = Number.isInteger(r.groesse) && (r.groesse as number) > 0 ? r.groesse as number : undefined;
  return { datei, ...(groesse ? { groesse } : {}), seiten };
}
/** 2.28.136: der Organizer gibt PDFs ohne Reste weiter; `bereinigtVon` ist die SHA-256 des ursprünglichen Briefs (klein, hex). */
export const bereinigtVonLesen = (x: unknown): string | undefined => typeof x === "string" && /^[0-9a-f]{64}$/i.test(x.trim()) ? x.trim().toLowerCase() : undefined;
/** 2.28.139: der Organizer gibt eine bearbeitete Fassung mit der SHA-256 ihres Originals weiter (Index-Feld `fassungVon`). Gegenprobe `__fassungVonAlt`. */
export const fassungAlt = () => !!(globalThis as { __fassungVonAlt?: boolean }).__fassungVonAlt;
export const fassungVonLesen = bereinigtVonLesen;
/** Wort der Verknüpfung Original → Fassung an beiden Unterlagen. */
export const FASSUNG_VERKNUEPFT = "bearbeitete Fassung";
/** Ist diese Unterlage das Original mit der Prüfsumme `sha` (auch vor dem Bereinigen oder nach einer Bearbeitung in der Akte)? */
export const istOriginalVon = (d: Pick<GegenstueckDok, "checksum" | "bereinigtVon" | "original">, sha: string) => [d.checksum, d.bereinigtVon, d.original?.checksum].some((s) => !!s && s.toLowerCase() === sha);
const gleicheHerkunft = (a: OrganizerHerkunft, b: OrganizerHerkunft) => a.datei.toLocaleLowerCase("de") === b.datei.toLocaleLowerCase("de")
  && (!a.groesse || !b.groesse || a.groesse === b.groesse) && a.seiten.length === b.seiten.length && a.seiten.every((s, i) => s === b.seiten[i]);
/** „<Stapel> – Brief k von n.pdf“ → „<stapel> – brief “ (klein), sonst null. */
const BRIEF = /^(.*?) – Brief \d+ von \d+(?:_\d+)?\.[a-z0-9]{2,5}$/i;
const stapelVon = (name: string) => { const m = BRIEF.exec(name.trim()); return m ? `${m[1].toLocaleLowerCase("de")} – brief ` : null; };
const woerter = (t: string) => new Set((t.slice(0, 4000).toLocaleLowerCase("de").match(/[\p{L}\d][\p{L}\d.,/-]{2,}/gu) || []).map((w) => w.replace(/[.,]+$/, "")));
/** Wie ähnlich zwei gelesene Texte sind (Anteil gemeinsamer Wörter, Zahlen eingeschlossen – Monat, Betrag, Datum unterscheiden Serienbriefe). */
export function textAehnlich(a: string, b: string): number {
  const A = woerter(a), B = woerter(b); if (A.size < 15 || B.size < 15) return 0;
  let gemein = 0; for (const w of A) if (B.has(w)) gemein++;
  return gemein / (A.size + B.size - gemein);
}
export type GegenstueckDok = { id: string; checksum?: string | null; bereinigtVon?: string | null; original?: { checksum: string } | null; originalName: string; sizeBytes: number; aussortiert?: unknown; organizerHerkunft?: OrganizerHerkunft | null; textAuszug?: string | null };
/** Welche vorhandene Unterlage ist dieser Brief aus dem Organizer? 1 gleiche Prüfsumme (auch die des Briefs vor dem Bereinigen, `bereinigtVon`, oder des Originals), 2 gleicher Name + Größe (und fast gleicher Text), 3 gleiche Herkunft (Quelldatei + Seiten),
 *  4 (Unterlagen aus einer früheren Übergabe ohne Herkunft) Brief desselben Stapels („<Stapel> – Brief k von n“) mit sehr ähnlichem Text – gleicher Name
 *  ab 50 % gemeinsamer Wörter, sonst ab 80 % und deutlich vor dem nächsten (die Trennung kann sich seither geändert haben: „Brief 5 von 36“ ist dann
 *  ein anderer Brief). Eine Unterlage mit anderer Herkunft ist nie das Gegenstück. `vergeben`: in dieser Übergabe schon zugeordnete Unterlagen. */
export function organizerGegenstueck<D extends GegenstueckDok>(docs: readonly D[], neu: { checksum: string; bereinigtVon?: string; /** Original einer bearbeiteten Fassung – es ist nie selbst das Gegenstück */ fassungVon?: string; name: string; size: number; herkunft?: OrganizerHerkunft; text?: string }, vergeben: ReadonlySet<string> = new Set()): { doc: D; wie: "pruefsumme" | "name" | "herkunft" | "text" } | null {
  const da = docs.filter((d) => !d.aussortiert && !vergeben.has(d.id) && !(neu.fassungVon && !fassungAlt() && istOriginalVon(d, neu.fassungVon)));
  const alt = !!(globalThis as { __bereinigtVonAlt?: boolean }).__bereinigtVonAlt; // Gegenprobe: Stand bis 2.28.135
  const summen = alt ? [neu.checksum] : [neu.checksum, neu.bereinigtVon].filter(Boolean);
  const p = da.find((d) => (alt ? [d.checksum] : [d.checksum, d.bereinigtVon, d.original?.checksum]).some((s) => !!s && summen.includes(s))); if (p) return { doc: p, wie: "pruefsumme" };
  // 2.28.142 (HS-WPP, Verlustweg 3): gleicher Name und gleiche Größe allein ist KEIN Beweis – mit anderer Prüfsumme kann es ein anderer Brief sein.
  // Er galt sonst als „lag schon in der Akte“, und der Organizer räumte die neue Datei weg. Darum nur ohne Prüfsumme oder mit fast gleichem Text.
  const n = da.find((d) => d.originalName.toLocaleLowerCase("de") === neu.name.toLocaleLowerCase("de") && d.sizeBytes === neu.size
    && (!!(globalThis as { __nameGroesseAlt?: boolean }).__nameGroesseAlt || !d.checksum || textAehnlich(neu.text || "", d.textAuszug || "") >= 0.95)); if (n) return { doc: n, wie: "name" };
  if (organizerHerkunftAlt()) return null;
  if (neu.herkunft) { const h = da.find((d) => d.organizerHerkunft && gleicheHerkunft(d.organizerHerkunft, neu.herkunft!)); if (h) return { doc: h, wie: "herkunft" }; }
  const stapel = stapelVon(neu.name); if (!stapel || !neu.text?.trim()) return null;
  const kandidaten = da.filter((d) => d.originalName.toLocaleLowerCase("de").startsWith(stapel) && !!BRIEF.exec(d.originalName) && !d.organizerHerkunft && d.textAuszug?.trim())
    .map((d) => ({ d, a: textAehnlich(neu.text!, d.textAuszug!), gleich: d.originalName.toLocaleLowerCase("de") === neu.name.toLocaleLowerCase("de") }))
    .sort((x, y) => y.a - x.a);
  const g = kandidaten.find((k) => k.gleich);
  if (g && g.a >= 0.5 && (kandidaten[0] === g || kandidaten[0].a - g.a < 0.1)) return { doc: g.d, wie: "text" };
  const [erster, zweiter] = kandidaten;
  if (erster && erster.a >= 0.8 && (!zweiter || erster.a - zweiter.a >= 0.1)) return { doc: erster.d, wie: "text" };
  return null;
}

/** 2.28.132 (HS5): Antwort an die Zeile im Organizer, wenn der Brief schon in der Akte lag (aktualisiert statt neu). */
export const SCHON_IN_AKTE = "Lag schon in der Familienakte – dort aktualisiert.";
/** Zusatz der Schlusszeile der Übergabe: „ n schon in der Akte – Angaben aktualisiert.“ (leer ohne Treffer). */
export const schonInAkteText = (n: number) => n > 0 ? ` ${n} schon in der Akte – Angaben aktualisiert.` : "";
