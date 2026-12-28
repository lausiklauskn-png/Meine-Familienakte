// 2.28.125 (Klaus 18.12. über HS5): eine erneute Übergabe aus dem Datei-Organizer aktualisiert das vorhandene Dokument, statt eine Dublette
// anzulegen (vorher: „Mögliche Dublette …“ – die Datei ging mit Fehler an den Organizer zurück, nichts änderte sich). Erkannt wird das Dokument
// über die Prüfsumme der Datei (sonst Name + Größe). Überschrieben werden Titel, Bereich, Datum und die Organizer-Angaben in der Notiz
// (Art, Absender, Betrag, Archivnummer …) – außer Feldern, die in der Akte von Hand geändert wurden (Protokoll „Titel geändert“, „Bereich
// geändert“). Gegenprobe-Schalter `__organizerAktualisierenAlt` (alter Stand: Dublette → Fehler). Ohne Oberfläche, ohne Speicher.

import { betraegeGleich, betragText, type Betrag } from "./betraege.ts";

export type AktualisierungsStand = { titel?: string | null; category: string; documentDate: string | null; notes: string | null; betraege?: Betrag[] | null };
export type AktualisierungsNeu = { titel?: string | null; category: string; documentDate: string | null; notes: string | null; betraege?: Betrag[] | null };
export type VonHand = { titel: boolean; bereich: boolean; datum: boolean; /** 2.28.145: Beträge in der Akte von Hand geändert */ betraege?: boolean; /** 2.28.146: Absender, Art, Person von Hand gesetzt (Stift, Ziehen, „Verschieben nach …“) */ absender?: boolean; art?: boolean; person?: boolean };
export const ORGANIZER_AKTUALISIERT = "aus dem Organizer aktualisiert";
export const organizerAktualisierenAlt = () => !!(globalThis as { __organizerAktualisierenAlt?: boolean }).__organizerAktualisierenAlt;

/** Notizteile, die der Organizer liefert (werden ersetzt); alles andere in der Notiz bleibt. */
const ORGANIZER_TEIL = /^(Im Datei-Organizer eingeordnet|Art|Dokumentart|Absender|Betrag|Beträge|Frist war|Archivnummer|FaWoGa|Im Organizer|Dort noch unsicher|Vorgang):?\s/;

/** 2.28.145: Beträge, die der Organizer nicht überschreibt: in der Akte von Hand geändert oder mit `quelle: "du"` (hat sie der Nutzer danach im Organizer selbst neu gesetzt, gilt das
 *  Neueste), und bestätigt Nachgerechnetes, solange der Organizer noch die alte Zahl nennt. Gegenprobe-Schalter `__betraegeOhneSchutzAlt`. */
export function betraegeGeschuetzt(alt: readonly Betrag[] | null | undefined, neu: readonly Betrag[] | null | undefined, hand?: boolean): boolean {
  if ((globalThis as { __betraegeOhneSchutzAlt?: boolean }).__betraegeOhneSchutzAlt) return false;
  if (hand) return true;
  if (neu?.some((b) => b.quelle === "du")) return false;
  return !!alt?.some((b) => b.quelle === "du" || b.quelle === "nachgerechnet" && !neu?.some((n) => n.cent === b.cent));
}
const BETRAG_TEIL = /^Betr(?:ag|äge):/;
/** 2.28.146: Marken in der Notiz, die ein von Hand gesetztes Feld tragen. Vorher fielen sie bei der nächsten Übergabe weg: der gezeigte Bereich sprang auf den des Organizers zurück. */
const HAND_TEIL: Array<[keyof VonHand, RegExp]> = [["bereich", /^FaWoGa:/i], ["absender", /^Absender:/i], ["art", /^(?:Dokumentart|Art):/i]];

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
  const fest = betraegeGeschuetzt(alt.betraege, neu.betraege, vonHand.betraege);
  if (!fest && neu.betraege?.length && !betraegeGleich(alt.betraege, neu.betraege)) {
    felder.betraege = neu.betraege; const liste = (b?: Betrag[] | null) => b?.length ? b.map(betragText).join("; ") : "–";
    aenderungen.push(`Beträge: „${liste(alt.betraege)}“ → „${liste(neu.betraege)}“`);
  }
  // Notiz: die Organizer-Teile werden ersetzt, eigene Teile (von Hand, Herkunft, Steuer …) bleiben stehen
  const teile = (s: string | null) => String(s || "").split(" · ").map((t) => t.trim()).filter(Boolean);
  const bleibt = (t: string) => fest && BETRAG_TEIL.test(t) || HAND_TEIL.some(([f, re]) => vonHand[f] && re.test(t));
  const eigene = teile(alt.notes).filter((t) => !ORGANIZER_TEIL.test(t) || bleibt(t));
  const vomOrganizer = teile(neu.notes).filter((t) => ORGANIZER_TEIL.test(t) && !bleibt(t));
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
/** Gleicher Name und gleiche Seiten genügen nie: „Scan.pdf“ Seite 1 gibt es oft. Ohne die Größe BEIDER Quelldateien ist es ein neuer Brief (unabhängige Prüfung 25.12.2026: sonst wurde
 *  er nicht abgelegt und überschrieb Titel und Datum des alten). Gegenprobe-Schalter `__herkunftOhneGroesseAlt`. */
const gleicheHerkunft = (a: OrganizerHerkunft, b: OrganizerHerkunft) => a.datei.toLocaleLowerCase("de") === b.datei.toLocaleLowerCase("de")
  && (a.groesse && b.groesse ? a.groesse === b.groesse : !!(globalThis as { __herkunftOhneGroesseAlt?: boolean }).__herkunftOhneGroesseAlt) && a.seiten.length === b.seiten.length && a.seiten.every((s, i) => s === b.seiten[i]);
/** „<Stapel> – Brief k von n.pdf“ → „<stapel> – brief “ (klein), sonst null. */
const BRIEF = /^(.*?) – Brief \d+ von \d+(?:_\d+)?\.[a-z0-9]{2,5}$/i;
const stapelVon = (name: string) => { const m = BRIEF.exec(name.trim()); return m ? `${m[1].toLocaleLowerCase("de")} – brief ` : null; };
/** Merkmale eines gelesenen Textes: Wörter (Ähnlichkeit) und Angaben, die einen Brief ausmachen (Zahlen ab zwei Ziffern, Monate, Name nach der Anrede). */
export type TextMerkmale = { worte: Set<string>; angaben: Set<string>; namen: Set<string> };
const MONATE = /^(?:januar|februar|märz|marz|april|mai|juni|juli|august|september|oktober|november|dezember)$/;
export function textMerkmale(t: string): TextMerkmale {
  let kurz = t.slice(0, 4000); if (t.length > 4000) kurz = kurz.replace(/\S*$/, ""); // das letzte Wort kann abgeschnitten sein
  const worte = new Set((kurz.toLocaleLowerCase("de").match(/[\p{L}\d][\p{L}\d.,/-]{2,}/gu) || []).map((w) => w.replace(/[.,]+$/, "")));
  const angaben = new Set<string>(), namen = new Set<string>();
  for (const w of kurz.toLocaleLowerCase("de").match(/[\p{L}\d][\p{L}\d.,/:-]*/gu) || []) { const nur = w.replace(/[^\p{L}\d]/gu, ""); if ((nur.match(/\d/g) || []).length >= 2) angaben.add(nur); else if (MONATE.test(nur)) angaben.add(nur.replace("ä", "a")); }
  for (const m of kurz.matchAll(/(?<!\p{L})(?:Herrn?|Frau|Familie)\s+(\p{Lu}\p{L}+(?:\s+\p{Lu}\p{L}+)?)/gu)) namen.add(m[1].toLocaleLowerCase("de").replace(/\s+/g, " "));
  return { worte, angaben, namen };
}
export function merkmaleAehnlich(a: TextMerkmale, b: TextMerkmale): number {
  if (a.worte.size < 15 || b.worte.size < 15) return 0;
  let gemein = 0; for (const w of a.worte) if (b.worte.has(w)) gemein++;
  return gemein / (a.worte.size + b.worte.size - gemein);
}
const beideEigenes = (a: Set<string>, b: Set<string>) => [...a].some((x) => !b.has(x)) && [...b].some((x) => !a.has(x));
/** 2.28.144 (Gerätefund 2.28.143, 557 Dateien): zwei Formularbriefe (Prüfbescheinigung für zwei Autos) haben über 80 % gemeinsame Wörter und sind doch zwei Briefe.
 *  Nennt JEDER von beiden eine Angabe, die der andere nicht hat (Datum, Kennzeichen, Nummer, Betrag, Name), sind es verschiedene. Hat nur einer mehr (eine Seite
 *  mehr oder weniger), ist das kein Widerspruch, aber auch kein Beweis (`textVergleich`: „unklar“). */
export const merkmaleWidersprechen = (a: TextMerkmale, b: TextMerkmale) => beideEigenes(a.angaben, b.angaben) || beideEigenes(a.namen, b.namen);
/** Vergleich zweier gelesener Texte: „gleich“ nur, wenn beide Angaben nennen und es DIESELBEN sind; „anders“, wenn jeder eigene nennt; sonst „unklar“ (Text oder Zahlen
 *  fehlen, oder nur einer nennt mehr – die Texterkennung kann gerade die unterscheidende Zahl verloren haben). */
export function textVergleich(a: string | null | undefined, b: string | null | undefined): "gleich" | "anders" | "unklar" {
  if (!a?.trim() || !b?.trim()) return "unklar";
  const x = textMerkmale(a), y = textMerkmale(b); if (merkmaleWidersprechen(x, y)) return "anders";
  const selbe = (m: Set<string>, n: Set<string>) => m.size === n.size && [...m].every((w) => n.has(w));
  return x.angaben.size > 0 && selbe(x.angaben, y.angaben) && selbe(x.namen, y.namen) && merkmaleAehnlich(x, y) >= 0.8 ? "gleich" : "unklar";
}
/** Gegenprobe-Schalter: Stand bis 2.28.143 (nur der Anteil gemeinsamer Wörter). */
const textAlleinAlt = () => !!(globalThis as { __textAlleinAlt?: boolean }).__textAlleinAlt;
/** Wie ähnlich zwei gelesene Texte sind (Anteil gemeinsamer Wörter, Zahlen eingeschlossen – Monat, Betrag, Datum unterscheiden Serienbriefe). */
export const textAehnlich = (a: string, b: string): number => merkmaleAehnlich(textMerkmale(a), textMerkmale(b));
/** Steht im Protokoll einer Unterlage, die nur am ähnlichen Text wiedererkannt wurde (bis 2.28.143 auch bei verschiedenen Formularbriefen). */
export const NUR_TEXT = "derselbe Brief (neu getrennt, Text gleich)";
/** Was eine solche Verwechslung an der vorhandenen Unterlage überschrieben hat: Titel, Bereich, Datum „alt → neu“ aus der Protokollzeile. */
export function ueberschrieben(details: string | null | undefined): Partial<Record<"titel" | "category" | "documentDate", { alt: string | null; neu: string }>> {
  const aus: ReturnType<typeof ueberschrieben> = {};
  for (const [k, wort] of [["titel", "Titel"], ["category", "Bereich"], ["documentDate", "Datum"]] as const) { const m = new RegExp(`(?:^| · )${wort}: „(.*?)“ → „(.*?)“(?= · |$)`).exec(details || ""); if (m) aus[k] = { alt: m[1] === "–" ? null : m[1], neu: m[2] }; }
  return aus;
}
type ProtokollZeile = { action?: string; recordId?: string | null; details?: string | null; at?: string };
export const nurUeberText = (auditLog: readonly ProtokollZeile[]): Set<string> => new Set(auditLog.filter((e) => e.action === ORGANIZER_AKTUALISIERT && !!e.recordId && !!e.details?.includes(NUR_TEXT)).map((e) => e.recordId!));
export type GegenstueckDok = { id: string; checksum?: string | null; bereinigtVon?: string | null; original?: { checksum: string } | null; originalName: string; sizeBytes: number; aussortiert?: unknown; organizerHerkunft?: OrganizerHerkunft | null; textAuszug?: string | null };
type NeuerBrief = { checksum: string; bereinigtVon?: string; /** Original einer bearbeiteten Fassung – es ist nie selbst das Gegenstück */ fassungVon?: string; name: string; size: number; herkunft?: OrganizerHerkunft; text?: string; /** Unterlagen, die bis 2.28.143 nur am Text wiedererkannt wurden (`nurUeberText`) */ ueberText?: ReadonlySet<string> };
/** Welche vorhandene Unterlage ist dieser Brief aus dem Organizer? NUR was sicher ist: 1 gleiche Prüfsumme (auch die des Briefs vor dem Bereinigen, `bereinigtVon`,
 *  oder des Originals), 2 gleiche Herkunft (Quelldatei + Seiten). Eine Unterlage mit anderer Herkunft ist nie das Gegenstück. `vergeben`: in dieser Übergabe schon
 *  zugeordnete Unterlagen.
 *  2.28.144 (Entscheidung HS-WPP 25.12.2026 nach dem Gerätefund): ähnlicher Text und gleicher Name + Größe ALLEIN sind nie „schon da“ (2.28.132 bis 2.28.143: ab 80 %
 *  bzw. 50 % gemeinsamer Wörter). Formularbriefe sind sich so ähnlich; der neue Brief wurde dann nicht abgelegt. Lieber ein doppelter Brief als ein verlorener –
 *  Ähnliches zeigt `aehnlicherBrief`. */
export function organizerGegenstueck<D extends GegenstueckDok>(docs: readonly D[], neu: NeuerBrief, vergeben: ReadonlySet<string> = new Set()): { doc: D; wie: "pruefsumme" | "name" | "herkunft" | "text" } | null {
  const da = docs.filter((d) => !d.aussortiert && !vergeben.has(d.id) && !(neu.fassungVon && !fassungAlt() && istOriginalVon(d, neu.fassungVon)));
  const alt = !!(globalThis as { __bereinigtVonAlt?: boolean }).__bereinigtVonAlt; // Gegenprobe: Stand bis 2.28.135
  const summen = alt ? [neu.checksum] : [neu.checksum, neu.bereinigtVon].filter(Boolean);
  const p = da.find((d) => (alt ? [d.checksum] : [d.checksum, d.bereinigtVon, d.original?.checksum]).some((s) => !!s && summen.includes(s))); if (p) return { doc: p, wie: "pruefsumme" };
  if (textAlleinAlt()) { const n = da.find((d) => d.originalName.toLocaleLowerCase("de") === neu.name.toLocaleLowerCase("de") && d.sizeBytes === neu.size && ((globalThis as { __nameGroesseAlt?: boolean }).__nameGroesseAlt || !d.checksum || textAehnlich(neu.text || "", d.textAuszug || "") >= 0.95)); if (n) return { doc: n, wie: "name" }; }
  if (organizerHerkunftAlt()) return null;
  // Eine nur am Text wiedererkannte Unterlage trägt die Herkunft des NEUEN Briefs, auch wenn es ein anderer war: sie gilt dort nur, wenn beide Texte dieselben Angaben nennen.
  if (neu.herkunft) { const h = da.find((d) => d.organizerHerkunft && gleicheHerkunft(d.organizerHerkunft, neu.herkunft!) && (textAlleinAlt() || !neu.ueberText?.has(d.id) || textVergleich(neu.text, d.textAuszug) === "gleich")); if (h) return { doc: h, wie: "herkunft" }; }
  if (textAlleinAlt()) { const t = textRegelAlt(da, neu); if (t) return { doc: t, wie: "text" }; }
  return null;
}
/** Regel 2.28.132–2.28.143, nur für die Gegenproben. */
function textRegelAlt<D extends GegenstueckDok>(da: readonly D[], neu: NeuerBrief): D | null {
  const k = stapelKandidaten(da, neu).filter((x) => !x.d.organizerHerkunft).sort((x, y) => y.a - x.a), g = k.find((x) => x.gleich);
  if (g && g.a >= 0.5 && (k[0] === g || k[0].a - g.a < 0.1)) return g.d;
  return k[0] && k[0].a >= 0.8 && (!k[1] || k[0].a - k[1].a >= 0.1) ? k[0].d : null;
}
const merkmalSpeicher = new WeakMap<object, { text: string; m: TextMerkmale }>();
const merkmaleVon = (d: GegenstueckDok) => { const text = d.textAuszug || "", da = merkmalSpeicher.get(d); if (da?.text === text) return da.m; const m = textMerkmale(text); merkmalSpeicher.set(d, { text, m }); return m; };
/** Briefe desselben Stapels („<Stapel> – Brief k von n“) mit ihrer Ähnlichkeit zum neuen. */
function stapelKandidaten<D extends GegenstueckDok>(docs: readonly D[], neu: Pick<NeuerBrief, "name" | "text">) {
  const stapel = stapelVon(neu.name); if (!stapel || !neu.text?.trim()) return [];
  const meine = textMerkmale(neu.text);
  return docs.filter((d) => !d.aussortiert && d.originalName.toLocaleLowerCase("de").startsWith(stapel) && BRIEF.test(d.originalName) && d.textAuszug?.trim())
    .map((d) => ({ d, a: merkmaleAehnlich(meine, merkmaleVon(d)), widerspruch: merkmaleWidersprechen(meine, merkmaleVon(d)), gleich: d.originalName.toLocaleLowerCase("de") === neu.name.toLocaleLowerCase("de") }));
}
/** Hinweis „ähnlich wie …“ an einem NEU abgelegten Brief: der ähnlichste desselben Stapels ab 80 %. Ohne Widerspruch in den Angaben steht vorn (vermutlich derselbe
 *  Brief, neu getrennt); mit Widerspruch ist es meist ein anderer Brief desselben Formulars. Ändert und verhindert nichts. */
export function aehnlicherBrief<D extends GegenstueckDok>(docs: readonly D[], neu: Pick<NeuerBrief, "name" | "text">): { doc: D; widerspruch: boolean } | null {
  const k = stapelKandidaten(docs, neu).filter((x) => x.a >= 0.8).sort((x, y) => Number(x.widerspruch) - Number(y.widerspruch) || y.a - x.a)[0];
  return k ? { doc: k.d, widerspruch: k.widerspruch } : null;
}

/** 2.28.132 (HS5): Antwort an die Zeile im Organizer, wenn der Brief schon in der Akte lag (aktualisiert statt neu). */
export const SCHON_IN_AKTE = "Lag schon in der Familienakte – dort aktualisiert.";
/** Zusatz der Schlusszeile der Übergabe: „ n schon in der Akte – Angaben aktualisiert.“ (leer ohne Treffer). */
export const schonInAkteText = (n: number) => n > 0 ? ` ${n} schon in der Akte – Angaben aktualisiert.` : "";
