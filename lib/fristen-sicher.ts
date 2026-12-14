/**
 * Fristen aus Unterlagen sicher machen (Klaus 07.12.2026, Bausitzung S4): jede erkannte Frist trägt Textstelle und Weg, wird von
 * einer zweiten, unabhängigen Lesung (lib/fristen-gegenlesen.ts) gegengelesen und gilt erst nach Bestätigung als Frist.
 *
 * Für den Startkasten (Sitzung S2): `fristenZuBestaetigen(records)` – Anzahl offener Fristen/Aufgaben, deren
 * `data.fristPruefung.stand === "erkannt"` ist; `fristenZuBestaetigenListe(records)` liefert die Einträge selbst.
 * Rein, ohne Browser; nichts verlässt das Gerät.
 */
import { fristenGegenlesen, plusTage, werktagDavor, werktageZurueck, type FristArt, type GegenFrist, type GegenLesung } from "./fristen-gegenlesen.ts";

export type { FristArt, GegenFrist, GegenLesung };

/** Heute als JJJJ-MM-TT in Ortszeit. */
export const heuteOrt = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Woher die erste Lesung kommt. */
export type FristWeg = "kern" | "ki" | "organizer" | "app" | "gegenlesen";
export const FRIST_WEG_NAME: Record<FristWeg, string> = { kern: "Sortier-Kern", ki: "große KI", organizer: "Datei-Organizer", app: "andere App", gegenlesen: "zweite Lesung" };
export const FRIST_ART_NAME: Record<FristArt, string> = { zahlung: "Zahlung", kuendigung: "Kündigung", widerspruch: "Widerspruch", hu: "Hauptuntersuchung", termin: "Termin", allgemein: "Frist" };

/** gleich = beide Lesungen nennen denselben Tag · abweichend = verschiedene Tage · nur-erste/nur-zweite = nur eine Lesung fand eine Frist. */
export type FristAbgleich = "gleich" | "abweichend" | "nur-erste" | "nur-zweite";

/** Am Termin gespeichert als `data.fristPruefung`. Ohne dieses Feld gilt ein Termin wie bisher (von Hand angelegt = bestätigt). */
export type FristPruefung = {
  stand: "erkannt" | "bestaetigt";
  weg: FristWeg;
  art: FristArt;
  /** Textstelle (Zitat) und Seite – Seite nur, wenn der Text Seitenwechsel trägt, sonst null. */
  zitat: string;
  seite: number | null;
  /** Tag der ersten Lesung (Kern, KI, Organizer, andere App) und der zweiten Lesung. */
  erste: string | null;
  zweite: string | null;
  zweiteZitat: string;
  abgleich: FristAbgleich;
  erkanntAm: string;
  bestaetigtAm?: string;
  /** Bei Ankunft gelesen (S4): Eingang, aus dem die Frist stammt, Teil (Anhang) und Rückweg zur Mail. */
  eingangId?: string;
  teil?: string;
  mail?: { konto?: string; ordner?: string; validity?: string; uid?: string; messageId?: string; von?: string; betreff?: string; datum?: string };
};

export type Vorlauf = {
  /** Letzter sicherer Tag (Werktag am oder vor der Frist). */
  handelnBis: string;
  /** Spätestens abschicken (Postweg abgezogen); bei Zahlung: überweisen; bei Termin/HU = handelnBis. */
  abschicken: string;
  /** Tag der Erinnerung (Vorlauf vor „abschicken“), nie vor heute. */
  erinnerungAm: string;
  text: string;
};

export type FristBefund = {
  weg: FristWeg;
  art: FristArt;
  abgleich: FristAbgleich;
  erste: { datum: string; zitat: string } | null;
  zweite: GegenFrist | null;
  /** Vorgeschlagener Tag – nur, wenn beide Lesungen übereinstimmen; sonst null (der Nutzer wählt einen der beiden Werte). */
  vorschlag: string | null;
  /** Rot „bitte gegenlesen“: die Lesungen stimmen nicht überein oder nur eine fand eine Frist. */
  rot: boolean;
  /** Der frühere der beiden Tage – wird ohne Bestätigung angelegt, dann als „erkannt“ (nie der spätere). */
  frueherer: string;
  zitat: string;
  seite: number | null;
  vorlauf: Vorlauf;
};

const deutsch = (d: string) => { const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : d; };

// Vorlauf (Tage vor dem Abschicken) und Postweg (Werktage) je Art. Kündigung/Widerspruch: Einschreiben, drei Werktage.
const VORLAUF: Record<FristArt, { vorlauf: number; postweg: number; tun: string }> = {
  kuendigung: { vorlauf: 14, postweg: 3, tun: "Kündigung abschicken" },
  widerspruch: { vorlauf: 10, postweg: 3, tun: "Widerspruch abschicken" },
  allgemein: { vorlauf: 7, postweg: 3, tun: "abschicken" },
  zahlung: { vorlauf: 3, postweg: 2, tun: "überweisen" },
  hu: { vorlauf: 30, postweg: 0, tun: "HU machen lassen" },
  termin: { vorlauf: 1, postweg: 0, tun: "hingehen" },
};

/**
 * Erinnerung so früh, dass die Handlung noch rechtzeitig geht (Punkt 4): Werktag davor, Postweg abgezogen, dann der Vorlauf.
 * Fällt die Erinnerung in die Vergangenheit, gilt heute.
 */
export function fristVorlauf(art: FristArt, datum: string, heute?: string): Vorlauf {
  // Unbekannte Art (Eintrag aus einer neueren Fassung, einer anderen App oder einem Backup): wie „allgemein“ – vorher stürzte die ganze Seite ab.
  const v = VORLAUF[art] || VORLAUF.allgemein;
  const handelnBis = werktagDavor(datum);
  const abschicken = v.postweg ? werktageZurueck(handelnBis, v.postweg) : handelnBis;
  let erinnerungAm = werktagDavor(plusTage(abschicken, -v.vorlauf));
  const knapp = !!heute && erinnerungAm < heute;
  if (knapp) erinnerungAm = heute!;
  const teile = [
    handelnBis !== datum ? `${deutsch(datum)} ist kein Werktag – sicher ist der ${deutsch(handelnBis)}` : "",
    v.postweg ? `spätestens am ${deutsch(abschicken)} ${v.tun} (${v.postweg} Werktage ${art === "zahlung" ? "Bankweg" : "Postweg"})` : "",
    `Erinnerung am ${deutsch(erinnerungAm)}${knapp ? " (heute – es ist knapp)" : ` (${v.vorlauf} ${v.vorlauf === 1 ? "Tag" : "Tage"} vorher)`}`,
  ].filter(Boolean);
  return { handelnBis, abschicken, erinnerungAm, text: teile.join(" · ") };
}

/**
 * Abgleich der ersten Lesung (Kern, KI, Organizer, andere App) mit der zweiten. `null`, wenn keine von beiden eine Frist sieht.
 * Garantie-Enden zählen nicht (eigene Zeile im Prüf-Fenster).
 */
export function fristAbgleichen(erste: { datum: string; zitat?: string } | null, lesung: GegenLesung, weg: FristWeg, heute?: string): FristBefund | null {
  const zweiteAlle = lesung.fristen;
  if (!erste && !zweiteAlle.length) return null;
  const frueheste = zweiteAlle[0] || null;
  const treffer = erste ? zweiteAlle.find((f) => f.datum === erste.datum) || null : null;
  let abgleich: FristAbgleich, zweite: GegenFrist | null;
  if (!erste) { abgleich = "nur-zweite"; zweite = frueheste; }
  else if (!frueheste) { abgleich = "nur-erste"; zweite = null; }
  else if (treffer && treffer === frueheste) { abgleich = "gleich"; zweite = treffer; }
  else { abgleich = "abweichend"; zweite = frueheste; }   // anderer Tag – oder die zweite Lesung sieht eine frühere Frist
  const tage = [erste?.datum, zweite?.datum].filter(Boolean) as string[];
  const frueherer = tage.sort()[0];
  const art: FristArt = (abgleich === "gleich" || abgleich === "nur-zweite" ? zweite?.art : null) || artAusZitat(erste?.zitat || "") || zweite?.art || "allgemein";
  const zitat = abgleich === "nur-zweite" ? zweite!.zitat : (erste?.zitat || zweite?.zitat || "");
  return {
    weg: abgleich === "nur-zweite" ? "gegenlesen" : weg, art, abgleich, erste: erste ? { datum: erste.datum, zitat: erste.zitat || "" } : null, zweite,
    vorschlag: abgleich === "gleich" ? erste!.datum : null, rot: abgleich !== "gleich", frueherer,
    zitat, seite: zweite?.seite ?? null, vorlauf: fristVorlauf(art, frueherer, heute),
  };
}

function artAusZitat(z: string): FristArt | null {
  const s = z.toLowerCase();
  if (/widerspruch|einspruch|klage\b|rechtsbehelf/.test(s)) return "widerspruch";
  if (/kündig/.test(s)) return "kuendigung";
  if (/hauptuntersuchung|\bhu\b|tüv/.test(s)) return "hu";
  if (/uhr\b|termin/.test(s)) return "termin";
  if (/zahl|überweis|betrag|fällig/.test(s)) return "zahlung";
  return null;
}

/** Art passend zum gewählten Tag: wählt der Nutzer den Tag der zweiten Lesung, gilt deren Art (Vorlauf!), sonst die der ersten. */
export function fristArtFuer(b: FristBefund, datum: string): FristArt {
  if (b.zweite && b.zweite.datum === datum) return b.zweite.art;
  if (b.erste && b.erste.datum === datum) return artAusZitat(b.erste.zitat) || (b.abgleich === "gleich" ? b.art : "allgemein");
  return b.art;
}

/** Ganzer Weg: zweite Lesung des Texts und Abgleich mit der ersten. */
export function fristenLesen(text: string, erste: { datum: string; zitat?: string } | null, weg: FristWeg, heute?: string, briefdatum?: string | null): FristBefund | null {
  return fristAbgleichen(erste, fristenGegenlesen(text, { heute, briefdatum }), weg, heute);
}

/** Gespeicherte Prüfung zu einem Befund. „bestaetigt“ nur, wenn ein Mensch die Frist mit Textstelle gesehen und angehakt hat. */
export function fristPruefung(b: FristBefund, stand: FristPruefung["stand"], jetzt: string, datum?: string): FristPruefung {
  return {
    stand, weg: b.weg, art: datum ? fristArtFuer(b, datum) : b.art, zitat: b.zitat.slice(0, 200), seite: b.seite, erste: b.erste?.datum || null, zweite: b.zweite?.datum || null,
    zweiteZitat: (b.zweite?.zitat || "").slice(0, 200), abgleich: b.abgleich, erkanntAm: jetzt, ...(stand === "bestaetigt" ? { bestaetigtAm: jetzt } : {}),
  };
}

/** Titel einer ohne Blick angelegten Frist, nach Art. */
export function fristTitel(art: FristArt, name: string): string {
  return art === "kuendigung" ? `Kündigen bis: ${name}` : art === "widerspruch" ? `Widerspruch möglich bis: ${name}` : art === "hu" ? `HU fällig: ${name}` : art === "termin" ? `Termin: ${name}` : `Frist: ${name}`;
}

export type AutoFrist = { title: string; dueAt: string; reminderAt: string; fristPruefung: FristPruefung };

/**
 * Fristen eines Wegs ohne Blick (große KI „Alles übernehmen“, Datei-Organizer „fertig“, Sammelbestätigung): jede wird als
 * „erkannt – bitte bestätigen“ angelegt, mit dem früheren der beiden Tage und dem Vorlauf. Sieht die zweite Lesung eine Frist,
 * die der Weg nicht nennt, kommt auch sie dazu (nichts geht verloren). `bestaetigt` nur, wenn der Nutzer sie angehakt hat UND
 * beide Lesungen übereinstimmen.
 */
export function fristenOhneBlick(text: string, wegFristen: Array<{ title?: string; dueAt: string; reminderAt?: string; zitat?: string; vonDir?: boolean }>, weg: FristWeg, name: string, optionen: { heute: string; jetzt: string; angehakt?: boolean; briefdatum?: string | null }): AutoFrist[] {
  const lesung = fristenGegenlesen(text, { heute: optionen.heute, briefdatum: optionen.briefdatum });
  const aus: AutoFrist[] = [];
  const genutzt = new Set<string>();
  const machen = (b: FristBefund, title?: string) => {
    if (b.frueherer < optionen.heute && !optionen.angehakt) return;   // abgelaufen: ohne Haken keine offene Frist (Organizer-Regel vom 30.11.)
    if (aus.some((a) => a.dueAt === b.frueherer)) return;
    const stand = optionen.angehakt && !b.rot ? "bestaetigt" : "erkannt";
    const art = fristArtFuer(b, b.frueherer), vorlauf = fristVorlauf(art, b.frueherer, optionen.heute);
    aus.push({ title: title || fristTitel(art, name), dueAt: b.frueherer, reminderAt: vorlauf.erinnerungAm, fristPruefung: fristPruefung(b, stand, optionen.jetzt, b.frueherer) });
  };
  for (const f of wegFristen) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dueAt)) continue;
    const b = fristAbgleichen({ datum: f.dueAt, zitat: f.zitat }, lesung, weg, optionen.heute);
    if (!b) continue;
    if (f.vonDir) {
      // Im Datei-Organizer vom Nutzer selbst bestätigt: genau dieser Tag wird fest (Abgleich bleibt vermerkt). Sieht die zweite Lesung
      // einen anderen Tag, kommt der unten als eigene „erkannte“ Frist dazu.
      if (f.dueAt < optionen.heute || aus.some((a) => a.dueAt === f.dueAt)) continue;
      const art = fristArtFuer(b, f.dueAt), vorlauf = fristVorlauf(art, f.dueAt, optionen.heute);
      aus.push({ title: f.title || fristTitel(art, name), dueAt: f.dueAt, reminderAt: f.reminderAt || vorlauf.erinnerungAm, fristPruefung: fristPruefung(b, "bestaetigt", optionen.jetzt, f.dueAt) });
      if (b.zweite?.datum === f.dueAt) genutzt.add(`${b.zweite.datum}|${b.zweite.art}`);
      continue;
    }
    if (b.zweite) genutzt.add(`${b.zweite.datum}|${b.zweite.art}`);
    machen(b, f.title);
  }
  // was die zweite Lesung zusätzlich sieht (z. B. die Widerspruchsfrist eines Bescheids) – nur die früheste je Art, als „erkannt“
  const jeArt = new Map<string, GegenFrist>();
  for (const f of lesung.fristen) if (!jeArt.has(f.art)) jeArt.set(f.art, f);
  for (const f of jeArt.values()) {
    if (genutzt.has(`${f.datum}|${f.art}`) || aus.some((a) => a.dueAt === f.datum)) continue;
    const b = fristAbgleichen(null, { briefdatum: lesung.briefdatum, fristen: [f] }, weg, optionen.heute);
    if (b) machen(b);
  }
  // Klaus 10.12.2026 (GTÜ-Bericht): „HU fällig 31.01.2051“ kam aus einer Gerätenummer – eine Frist mehr als 10 Jahre voraus ist keine.
  const grenze = `${Number(optionen.heute.slice(0, 4)) + 10}${optionen.heute.slice(4)}`;
  return aus.filter((a) => a.dueAt <= grenze);
}

type TerminLike = { recordType?: string; status?: string; data?: unknown };
/** Offene Fristen und Aufgaben, die noch „erkannt – bitte bestätigen“ sind. */
export function fristenZuBestaetigenListe<T extends TerminLike>(records: readonly T[]): T[] {
  return records.filter((r) => (r.recordType === "deadline" || r.recordType === "task") && r.status === "offen" && istErkannt(r.data));
}
/** Zahl für den Startkasten (Sitzung S2). */
export function fristenZuBestaetigen(records: readonly TerminLike[]): number { return fristenZuBestaetigenListe(records).length; }
export function fristPruefungVon(data: unknown): FristPruefung | null {
  const p = data && typeof data === "object" ? (data as { fristPruefung?: unknown }).fristPruefung : null;
  return p && typeof p === "object" && ((p as FristPruefung).stand === "erkannt" || (p as FristPruefung).stand === "bestaetigt") ? p as FristPruefung : null;
}
const istErkannt = (data: unknown) => fristPruefungVon(data)?.stand === "erkannt";
/** Für Kalender, Liste und Glocke: null = feste Frist; „gruen“ = erkannt, Lesungen einig; „rot“ = bitte gegenlesen. */
export function erkanntStand(data: unknown): "gruen" | "rot" | null {
  const p = fristPruefungVon(data); if (!p || p.stand !== "erkannt") return null;
  return p.abgleich === "gleich" ? "gruen" : "rot";
}
