/**
 * 2.28.131 (Klaus 20.12.2026 über HS5): Vorbild-Abgleich IN der Akte. Nach der Übergabe kann der Organizer geleert werden – dann korrigiert man in
 * der Bibliothek, und eine Korrektur soll auf verwandte Unterlagen wirken: ändert der Nutzer an einer Unterlage Absender, Person, Bereich oder Art,
 * sucht die Akte alle Unterlagen mit derselben starken Kennung (Konto, Personal-, Kunden-, Vertrags-/Versicherungs-, Mitglieds-, Zähler-, Steuernummer,
 * Aktenzeichen, Kennzeichen – nur aus dem Kopf) und SCHLÄGT vor, sie mitzuändern („Auch n weitere … ändern?“) – nie still.
 *
 * Kein eigener Abgleich: die Regeln (welche Kennung welches Feld weitergibt, nie überschreiben, was von Hand gesetzt ist, Widerspruch = nichts) sind die
 * des Sortier-Kerns (`lib/sortierkern/vorbild.ts`, byte-gleich aus dem Datei-Organizer). Diese Datei übersetzt nur Unterlagen der Akte in den Kern und
 * zurück. Rein, ohne Oberfläche und ohne Speicher.
 */
import { VORBILD_GRUND, kennungHash, kennungenVon, vorbildAbgleich, vorbilderSammeln, vorbildZeile, type VorbildFeld } from "./sortierkern/vorbild.ts";
import { gleicheGruppe, titelAusMuster, titelMusterLernen, type TitelDaten, type TitelMuster } from "./sortierkern/titelmuster.ts";
import { VORBILD_REGEL } from "./sortierkern/ki-sortieren.ts";
import { erkenneNummern } from "./sortierkern/erkennen.ts";
import { KOPF_ZEICHEN, siebe } from "./sortierkern/siebe.ts";
import type { Datei, Nummer, Wert } from "./sortierkern/typen.ts";
import { notizTeil } from "./notiz-teil.ts";

export type AkteFeld = "absender" | "person" | "bereich" | "art";
export const AKTE_FELDER: readonly AkteFeld[] = ["absender", "person", "bereich", "art"];
const ZU_KERN: Record<AkteFeld, VorbildFeld> = { absender: "absender", person: "betrifft", bereich: "kategorie", art: "schriftstueck" };
export const FELD_WORT: Record<AkteFeld | "titel" | "mappe", string> = { mappe: "Mappe", absender: "Absender", person: "Person", bereich: "Bereich", art: "Art", titel: "Titel" };

/** Eine Unterlage, wie die Akte sie dem Abgleich gibt. `person` ist die Kennung des Personen-Datensatzes (für den Kern nur ein Wert). */
export type AkteUnterlage = {
  id: string; titel: string;
  absender?: string | null; person?: string | null; bereich?: string | null; art?: string | null;
  /** gelesener Text (Auszug genügt – gelesen wird nur der Kopf) */
  text?: string | null;
  /** Felder, die in der Akte von Hand gesetzt wurden – sie werden nie überschrieben */
  vonHand?: Partial<Record<AkteFeld, boolean>>;
  /** Briefdatum (ISO) und ob der Titel von Hand gesetzt wurde – für das Titelmuster */
  datum?: string | null; titelVonHand?: boolean;
};
export type VorbildVorschlag = { id: string; titel: string; alt: string | null; neu: string; grund: string };
export type VorbildPlan = { feld: AkteFeld | "titel"; wert: string; kennung: string; vorschlaege: VorbildVorschlag[] };

// ---------- Notiz-Marken der Akte („Absender: …“, „Dokumentart: …“, „FaWoGa: …“) ----------
const marke = (label: string) => new RegExp(`(?:^|[·\\n])\\s*${label}:\\s*([^·\\n]+)`, "i");
export const notizWert = (notes: string | null | undefined, label: string) => (notes && marke(label).exec(notes)?.[1]?.trim()) || null;
/** Setzt bzw. ersetzt „Label: wert“ in der Notiz (erste Stelle); leerer Wert entfernt die Marke. Ersetzt wird nur, was `notizWert` liest:
 *  bis zum „·“ oder Zeilenende (2.28.147 – vorher ging eigener Text in der Zeile darunter mit verloren). */
export function notizSetzen(notes: string | null | undefined, label: string, roh: string | null): string | null {
  const wert = roh && notizTeil(roh); // ein „·“ im Wert begänne sonst eine neue Angabe
  const text = String(notes || ""), m = (globalThis as { __notizMarkeAlt?: boolean }).__notizMarkeAlt ? null : new RegExp(`(^|[·\\n])([^\\S\\n]*)${label}:[^\\S\\n]*([^·\\n]*)`, "i").exec(text);
  if (m) {
    const davor = text.slice(0, m.index), danach = text.slice(m.index + m[0].length), luft = /\s*$/.exec(m[3])![0];
    const neu = wert ? `${davor}${m[1]}${m[2]}${label}: ${wert}${luft}${danach}` : m[1] === "·" && /^[·\n]|^$/.test(danach) ? davor + danach : davor + m[1] + danach;
    return neu.split(" · ").map((t) => t.replace(/^[ \t]*·\s*/, "").trim()).filter(Boolean).join(" · ") || null;
  }
  const teile = String(notes || "").split(" · ").map((t) => t.trim()).filter(Boolean);
  const re = new RegExp(`^${label}:\\s*`, "i"), i = teile.findIndex((t) => re.test(t));
  if (!wert) { if (i >= 0) teile.splice(i, 1); }
  else if (i >= 0) teile[i] = `${label}: ${wert}`;
  else teile.unshift(`${label}: ${wert}`);
  return teile.join(" · ") || null;
}
/** Art der Unterlage: „Dokumentart:“ (Akte, KI) vor „Art:“ (Organizer). */
export const artAusNotiz = (notes: string | null | undefined) => notizWert(notes, "Dokumentart") || notizWert(notes, "Art");

// ---------- Übersetzung in den Kern ----------
const wert = (v: string | null | undefined, hand: boolean | undefined): Wert | undefined =>
  !v?.trim() ? undefined
    // von Hand gesetzt = im Kern „von dir geändert“ (wird nie überschrieben); sonst unsicher – ein Vorbild darf es ersetzen
    : hand ? { wert: v.trim(), sicher: true, quelle: "du", grund: "von dir geändert" } : { wert: v.trim(), sicher: false, quelle: "regel", grund: "in der Akte" };
function nummernAusKopf(kopf: string): Nummer[] { return erkenneNummern(kopf); }
export function zuDatei(u: AkteUnterlage): Datei {
  const text = u.text || "", kopf = text.slice(0, KOPF_ZEICHEN);
  return {
    pfad: u.id, name: u.titel, groesse: 0, geaendert: 0, stufe: 5, kopfText: kopf, volltext: text,
    felder: {
      absender: wert(u.absender, u.vonHand?.absender), betrifft: wert(u.person, u.vonHand?.person),
      kategorie: wert(u.bereich, u.vonHand?.bereich), schriftstueck: wert(u.art, u.vonHand?.art), nummern: nummernAusKopf(kopf),
    },
  };
}

/** „… · gleiche Konto …1234“ → „derselben Kontonummer …1234“ (für die eine Zeile über der Liste). */
const SATZ: Record<string, string> = {
  Konto: "derselben Kontonummer", Personalnummer: "derselben Personalnummer", Kundennummer: "derselben Kundennummer",
  "Vertrags-/Versicherungsnummer": "derselben Vertrags- oder Versicherungsnummer", Mitgliedsnummer: "derselben Mitgliedsnummer",
  Steuernummer: "derselben Steuernummer", Zählernummer: "derselben Zählernummer", Aktenzeichen: "demselben Aktenzeichen", Kennzeichen: "demselben Kennzeichen",
};
export function kennungSatz(grund: string): string {
  const m = /· gleiche (.+?)(?: (…?[0-9A-Z]{1,8}))?$/.exec(grund);
  if (!m) return "derselben Kennung";
  return `${SATZ[m[1]] || `derselben ${m[1]}`}${m[2] ? ` ${m[2]}` : ""}`;
}

/**
 * Plan nach einer Änderung von Hand: welche anderen Unterlagen dasselbe Feld übernehmen würden. Nur die geänderte Unterlage ist Vorbild für DIESES Feld;
 * was anderswo von Hand gesetzt ist, bleibt (und widerspricht es, schlägt der Kern nichts vor). Gibt null zurück, wenn nichts mitzuändern ist.
 */
export function vorbildPlan(alle: readonly AkteUnterlage[], aenderung: { id: string; feld: AkteFeld; wert: string }): VorbildPlan | null {
  const w = aenderung.wert.trim(); if (!w) return null;
  const f = ZU_KERN[aenderung.feld];
  const dateien = alle.map((u) => u.id === aenderung.id ? zuDatei({ ...u, [aenderung.feld]: w, vonHand: { ...u.vonHand, [aenderung.feld]: true } }) : zuDatei(u));
  const quelle = dateien.find((d) => d.pfad === aenderung.id); if (!quelle) return null;
  // Vorbild ist NUR das gerade geänderte Feld der geänderten Unterlage. Was anderswo von Hand steht, bleibt geschützt („von dir geändert“), zählt aber
  // nicht als Gegenstimme – sonst hielte eine ältere Handeingabe mit dem alten (falschen) Wert alle anderen fest.
  const { dateien: neu } = vorbildAbgleich(dateien, { bestaetigt: (d, feld) => d.pfad === aenderung.id && feld === f });
  const vorschlaege: VorbildVorschlag[] = [];
  for (let i = 0; i < neu.length; i++) {
    const d = neu[i], vorher = dateien[i];
    if (d.pfad === aenderung.id) continue;
    const n = d.felder[f], a = vorher.felder[f];
    // nur dieses Feld, nur aus einem Vorbild, nur wenn es sich wirklich ändert, nur der neue Wert
    if (!n || n.wert !== w || !(n.grund || "").startsWith(VORBILD_GRUND) || a?.wert === w) continue;
    vorschlaege.push({ id: d.pfad, titel: d.name, alt: a?.wert ?? null, neu: w, grund: n.grund });
  }
  if (!vorschlaege.length) return null;
  return { feld: aenderung.feld, wert: w, kennung: kennungSatz(vorschlaege[0].grund), vorschlaege };
}

/** Die eine Zeile: „Auch 11 weitere Unterlagen mit derselben Kontonummer …1234 ändern?“ */
export const planSatz = (p: VorbildPlan) =>
  `Auch ${p.vorschlaege.length} weitere ${p.vorschlaege.length === 1 ? "Unterlage" : "Unterlagen"} mit ${p.kennung} ${p.feld === "person" ? "zuordnen" : "ändern"}?`;

// ---------- Register der Akte → Unterlagen für den Abgleich ----------
/** Protokoll-Einträge, an denen die Akte „von Hand gesetzt“ erkennt (je Feld). „Bereich geändert“ gibt es schon (auch Sammelaktion = von Hand). */
export const HAND_AKTION: Record<AkteFeld, string> = { absender: "Absender geändert", person: "Person geändert", bereich: "Bereich geändert", art: "Art geändert" };
/** Protokoll eines mitgeänderten Felds (Vorbild) – zählt NICHT als von Hand. */
export const VORBILD_AKTION = "Aus Vorbild übernommen";
export const VORBILD_ZURUECK = "Vorbild rückgängig";
/** Bestätigte Vorschläge aus „Neu einordnen“ bzw. der KI – zählen wie Vorbilder NICHT als von Hand. */
export const NEU_EINGEORDNET = "Neu eingeordnet";
export const VON_KI = "Von KI übernommen";

export type RegisterDokument = { id: string; titel?: string | null; originalName: string; category: string; notes: string | null; textAuszug?: string | null; aussortiert?: unknown; documentDate?: string | null };
export type RegisterBezug = { fromType: string; fromId: string; toType: string; toId: string; relationType?: string | null };
export type RegisterProtokoll = { id?: string; action: string; recordId?: string | null; zurueckIds?: string[]; details?: string };

/** Person einer Unterlage = erste Verknüpfung „betrifft“ zu einer Person. */
export const personVon = (id: string, bezuege: readonly RegisterBezug[]) =>
  bezuege.find((r) => r.fromType === "document" && r.fromId === id && r.toType === "person" && (!r.relationType || r.relationType === "betrifft"))?.toId ?? null;

/** 2.28.146: welche Angaben EINER Unterlage von Hand gesetzt sind (nicht zurückgenommen) – KI, Organizer und „Neu einordnen“ lassen sie stehen. */
export function handFelder(protokoll: readonly RegisterProtokoll[], id: string): Partial<Record<AkteFeld, boolean>> {
  if ((globalThis as { __handSchutzAlt?: boolean }).__handSchutzAlt) return {};
  const weg = new Set(protokoll.flatMap((e) => e.zurueckIds || [])), aus: Partial<Record<AkteFeld, boolean>> = {};
  for (const e of protokoll) if (e.recordId === id && !(e.id && weg.has(e.id))) for (const f of AKTE_FELDER) if (e.action === HAND_AKTION[f]) aus[f] = true;
  return aus;
}

export function unterlagenAusRegister(dokumente: readonly RegisterDokument[], bezuege: readonly RegisterBezug[], protokoll: readonly RegisterProtokoll[],
  bereichVon: (d: RegisterDokument) => string): AkteUnterlage[] {
  const hand = new Map<string, Set<AkteFeld>>();
  // zurückgenommene Änderungen („Rückgängig“) zählen nicht mehr als von Hand
  const weg = new Set(protokoll.flatMap((e) => e.zurueckIds || []));
  for (const e of protokoll) for (const f of AKTE_FELDER) if (e.recordId && e.action === HAND_AKTION[f] && !(e.id && weg.has(e.id))) (hand.get(e.recordId) || hand.set(e.recordId, new Set()).get(e.recordId)!).add(f);
  // Titel von Hand: „Titel geändert“ mit Quelle „Von Hand geändert“ (Stift in der Bibliothek), nicht zurückgenommen
  const titelHand = new Set(protokoll.filter((e) => e.recordId && e.action === "Titel geändert" && /\(Von Hand geändert\)\.?$/.test(e.details || "") && !(e.id && weg.has(e.id))).map((e) => e.recordId!));
  return dokumente.filter((d) => !d.aussortiert).map((d) => {
    const h = hand.get(d.id);
    return {
      id: d.id, titel: d.titel || d.originalName, text: d.textAuszug || null,
      absender: notizWert(d.notes, "Absender"), art: artAusNotiz(d.notes), bereich: bereichVon(d) || null, person: personVon(d.id, bezuege),
      vonHand: h ? Object.fromEntries([...h].map((f) => [f, true])) : undefined,
      datum: d.documentDate || null, ...(titelHand.has(d.id) ? { titelVonHand: true } : {}),
    };
  });
}

/** Neue Notiz für ein Feld (Absender, Art, Bereich); Person geht über die Verknüpfung, nicht die Notiz. */
export function notizMitFeld(notes: string | null, feld: Exclude<AkteFeld, "person">, wert: string): string | null {
  if (feld === "absender") return notizSetzen(notes, "Absender", wert);
  if (feld === "bereich") return notizSetzen(notes, "FaWoGa", wert);
  // Art: „Dokumentart:“ ist maßgeblich; ein „Art:“ des Organizers zieht mit, damit nichts Altes stehen bleibt
  const mitArt = notizWert(notes, "Art") ? notizSetzen(notes, "Art", wert) : notes;
  return notizSetzen(mitArt, "Dokumentart", wert);
}

// ---------- Teil 2: „Neu einordnen“ in der Bibliothek ----------
export type EinordnenVorschlag = { id: string; titel: string; feld: AkteFeld | "titel"; alt: string | null; neu: string; grund: string; vorausgewaehlt: boolean };
export type EinordnenOptionen = {
  /** Person der Akte im Text (lib/ich-abgleich `personImText`) – Kennung, Name, sicher */
  personImText?: (text: string) => { id: string; name: string; sicher: boolean } | null;
  /** Name → Kennung einer Person der Akte (für einen Namen, den der Kern im Anschriftfeld findet) */
  personNachName?: (name: string) => string | null;
};
const leer = (v?: string | null) => !v || !v.trim() || v === "unbekannt" || v === "Unklar";
/**
 * Gewählte Unterlagen neu einordnen: Sortier-Kern (frisch gesiebt aus dem gelesenen Text) + Vorbilder aus den übrigen Unterlagen der Akte (sie gelten
 * als bestätigt – abgelegt ist geprüft) + Personen der Akte. Ergebnis: Vorschläge je Unterlage und Feld; nichts wird geändert (das macht erst der Haken).
 * Von Hand Gesetztes wird nie vorgeschlagen. Vorausgewählt nur, was aus einem Vorbild kommt oder ein leeres Feld sicher füllt.
 */
export function neuEinordnenPlan(alle: readonly AkteUnterlage[], ids: readonly string[], o: EinordnenOptionen = {}): EinordnenVorschlag[] {
  const gewaehlt = new Set(ids);
  const dateien: Datei[] = alle.map((u) => {
    const d = zuDatei(u);
    if (!gewaehlt.has(u.id) || (u.text || "").trim().length < 40) return d;
    const kern = siebe({ ...d, groesse: (u.text || "").length, art: "text", textQuelle: "text", stufe: 0, felder: {} } as Datei, 5).felder;
    // Kernwerte unsicher halten, damit ein Vorbild sie ersetzen darf; von Hand Gesetztes bleibt wie es ist
    const unsicher = (w?: Wert): Wert | undefined => w?.wert && !leer(w.wert) ? { ...w, sicher: false, grund: `Sortier-Kern: ${w.grund || ""}`.trim(), kernSicher: w.sicher } as Wert : undefined;
    const f = d.felder;
    return { ...d, felder: { ...f, nummern: kern.nummern?.length ? kern.nummern : f.nummern,
      absender: u.vonHand?.absender ? f.absender : unsicher(kern.absender), schriftstueck: u.vonHand?.art ? f.schriftstueck : unsicher(kern.schriftstueck),
      kategorie: u.vonHand?.bereich ? f.kategorie : unsicher(kern.kategorie && kern.kategorie.wert !== "Archiv" ? kern.kategorie : undefined),
      betrifft: f.betrifft && u.vonHand?.person ? f.betrifft : undefined } };
  });
  const { dateien: neu } = vorbildAbgleich(dateien, { bestaetigt: (d, feld) => !gewaehlt.has(d.pfad) ? !!d.felder[feld]?.wert : vonHandFeld(alle, d.pfad, feld) });
  const aus: EinordnenVorschlag[] = [];
  for (const u of alle) {
    if (!gewaehlt.has(u.id)) continue;
    const d = neu.find((x) => x.pfad === u.id)!;
    for (const feld of AKTE_FELDER) {
      if (u.vonHand?.[feld]) continue;
      const alt = (u[feld] || "").trim() || null;
      let w = d.felder[ZU_KERN[feld]] as (Wert & { kernSicher?: boolean }) | undefined, wert = w?.wert, grund = w?.grund || "";
      const vorbild = !!w && (w.grund || "").startsWith(VORBILD_GRUND);
      if (feld === "person") {
        // Person immer als Kennung der Akte: aus einem Vorbild (dort steht schon die Kennung) oder aus dem Text
        if (!vorbild) {
          const t = o.personImText?.(u.text || "");
          if (t) { wert = t.id; grund = `Person im Text (${t.name})`; w = { wert: t.id, sicher: t.sicher, quelle: "regel", grund } as Wert; }
          else if (wert && o.personNachName) { const id = o.personNachName(wert); wert = id || undefined; }
          else wert = undefined;
        }
      }
      if (!wert || leer(wert) || wert === alt) continue;
      const sicher = vorbild || !!w?.sicher || !!w?.kernSicher;
      // einen vorhandenen Wert ersetzt nur ein Vorbild oder ein sicherer Kernwert – unsicheres Raten nur für leere Felder
      if (alt && !sicher) continue;
      aus.push({ id: u.id, titel: u.titel, feld, alt, neu: wert, grund: grund || "Sortier-Kern", vorausgewaehlt: vorbild || (!alt && sicher) });
    }
  }
  return aus;
}
const vonHandFeld = (alle: readonly AkteUnterlage[], id: string, f: VorbildFeld) => {
  const feld = (Object.keys(ZU_KERN) as AkteFeld[]).find((k) => ZU_KERN[k] === f)!;
  return !!alle.find((u) => u.id === id)?.vonHand?.[feld];
};

// ---------- Teil 2: Vorbilder für „✦ Mit KI bearbeiten“ ----------
/**
 * Je gewählter Unterlage die Vorbild-Zeile des Kerns („[Vorbild (von mir bestätigt, gleiche Konto): Absender: … · Bereich: …]“) aus den ÜBRIGEN Unterlagen
 * der Akte (abgelegt = bestätigt). Die Person steht als Name da (nie die Kennung). Der Text geht danach durch die Maske wie jeder andere Text.
 */
export function vorbildZeilen(alle: readonly AkteUnterlage[], ids: readonly string[], personName: (id: string) => string = (id) => id): Record<string, string> {
  const gewaehlt = new Set(ids);
  const dateien = alle.map((u) => zuDatei({ ...u, person: u.person ? personName(u.person) : u.person }));
  const speicher = vorbilderSammeln(dateien, { bestaetigt: (d, f) => !gewaehlt.has(d.pfad) && !!d.felder[f]?.wert });
  const aus: Record<string, string> = {};
  for (const d of dateien) if (gewaehlt.has(d.pfad)) { const z = vorbildZeile(d, speicher); if (z) aus[d.pfad] = z; }
  return aus;
}
/** Text für die KI: Regel + Vorbild-Zeile vor den gelesenen Text (nur wenn es ein Vorbild gibt). */
export const mitVorbild = (text: string, zeile?: string) => zeile ? `${VORBILD_REGEL}\n${zeile}${text}` : text;

// ---------- Titel wandern mit (Titelmuster aus dem Kern, lib/sortierkern/titelmuster.ts) ----------
/** Angaben einer Unterlage für das Titelmuster; `kennungen` = dieselben Werte wie beim Vorbild-Abgleich. */
export function titelDaten(u: AkteUnterlage, personName: (id: string) => string = (id) => id): TitelDaten & { kennungen: string[] } {
  return { art: u.art || undefined, absender: u.absender || undefined, person: u.person ? personName(u.person) : undefined, datum: u.datum || undefined,
    kennungen: kennungenVon(zuDatei(u)).map(kennungHash) };
}
/**
 * Nach dem Umbenennen einer Unterlage: Muster lernen (feste Teile vs. wechselnde aus den eigenen Angaben) und für alle Unterlagen derselben Gruppe
 * (gleiche Art + gleicher Absender oder gleiche starke Kennung) den Titel aus IHREN Angaben vorschlagen. Von Hand benannte bleiben; fehlt eine Angabe,
 * bleibt die Unterlage, wie sie ist. null = nichts weiterzugeben.
 */
export function titelPlan(alle: readonly AkteUnterlage[], aenderung: { id: string; titel: string }, personName?: (id: string) => string): (VorbildPlan & { muster: TitelMuster }) | null {
  const quelle = alle.find((u) => u.id === aenderung.id); if (!quelle) return null;
  const q = titelDaten(quelle, personName);
  const muster = titelMusterLernen(aenderung.titel, q); if (!muster) return null;
  const vorschlaege: VorbildVorschlag[] = [];
  for (const u of alle) {
    if (u.id === quelle.id || u.titelVonHand) continue;
    const d = titelDaten(u, personName);
    if (!gleicheGruppe(q, d)) continue;
    const neu = titelAusMuster(muster, d);
    if (!neu || neu === u.titel) continue;
    vorschlaege.push({ id: u.id, titel: u.titel, alt: u.titel, neu, grund: "gleiche Art und gleicher Absender bzw. gleiche Kennung" });
  }
  return vorschlaege.length ? { feld: "titel", wert: aenderung.titel.trim(), kennung: "", vorschlaege, muster } : null;
}
/** Sammel-Bearbeiten: der Titel, wie er für die ERSTE gewählte Unterlage heißen soll → Muster → Titel für alle gewählten aus ihren Angaben.
 *  Ohne wechselnden Teil bekommen alle denselben Titel; fehlt einer Unterlage eine Angabe, bleibt sie, wie sie ist. */
export function titelFuerAuswahl(gewaehlt: readonly AkteUnterlage[], titel: string, personName?: (id: string) => string): Array<{ id: string; titel: string; alt: string; neu: string; vonHand: boolean }> {
  const t = titel.trim(); if (!t || !gewaehlt.length) return [];
  const muster = titelMusterLernen(t, titelDaten(gewaehlt[0], personName));
  return gewaehlt.flatMap((u, i) => {
    const neu = i === 0 || !muster ? t : titelAusMuster(muster, titelDaten(u, personName));
    return neu && neu !== u.titel ? [{ id: u.id, titel: u.titel, alt: u.titel, neu, vonHand: !!u.titelVonHand }] : [];
  });
}
export const titelSatz = (p: VorbildPlan) => `Auch ${p.vorschlaege.length} weitere ${p.vorschlaege.length === 1 ? "Unterlage" : "Unterlagen"} so benennen?`;
