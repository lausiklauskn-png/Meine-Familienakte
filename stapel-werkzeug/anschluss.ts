/**
 * Anschluss einer App an das Stapel-Werkzeug. Das Paket (stapel-werkzeug/) trägt keinen App-Namen und keinen eigenen Speicher:
 * Namen, Texte, Speicher-Schlüssel, Trennblatt, Programmname (PDF-Metadaten, lesbare Kopie), Bausteine der Oberfläche und alle Wege
 * der App (Dateien holen, Teile übernehmen, Ablegen, Termine) kommen von hier.
 *
 * Schmale Schnittstelle: hinein gehen Dateien (gewählt oder `vorhanden`), heraus gehen fertige Teile mit ihrem Text
 * (`uebergeben`). Was danach geschieht (Eingang, Ablage, Fristen), macht die App. Im Modus „organizer“ endet das Werkzeug nach dem
 * Übergeben (keine Karten, keine KI); im Modus „akte“ folgt das Einordnen über `einordnen`.
 */
import type { ComponentType, ReactNode } from "react";
import type { StapelDienste } from "./dienste";
import type { StapelStand } from "./kern/stand.ts";
import type { LesbarAngaben } from "./kern/lesbar.ts";
import type { KiEinordnung } from "./ki-einordnen";
import type { KiTor, LernZaehler } from "./ki-bearbeiten";
import type { Lernpaar } from "./kern/unsicher.ts";

export type StapelModus = "akte" | "organizer";
/** Ein gewählter Stapel: Datei aus der Auswahl oder ein PDF, das schon bei der App liegt (`itemId`). */
export type StapelQuelle = { key: string; name: string; itemId?: string; file?: File; source?: string;
  /** 2.28.122 (Nachtlauf): Datei erst holen, wenn der Stapel dran ist (ganzer Ordner in einem Lauf, ohne alles im Speicher) */ datei?: () => Promise<File> };
/** Ein fertiger Teil: die Datei, ihr gelesener Text (leer = nicht gelesen) und die Seiten im Original (0-basiert). */
export type StapelTeil = { datei: File; text: string; seiten: number[];
  /** 2.28.122: große Überschrift der ersten Seite („Jährliche Mitteilung 2024“) – der Organizer nutzt sie z. B. für Vorgang/Titel */ kopfzeile?: string;
  /** 2.28.120 (HS2): Gründe für „bitte prüfen“ (z. B. „Seite 2 schlecht gelesen“) – die Liste der App filtert danach, auch ohne Wort-Markierungen */ pruefen?: string[];
  /** 2.28.121 (DO über HS3): von Hand gesetzter Titel / Datum (JJJJ-MM-TT) des Briefs – gilt vor jedem späteren Vorschlag */ titel?: string; datum?: string };
export type BriefVorgabe = { bereich: string; titel: string; datum: string | null; absender: string; /** Frist aus „Mit KI bearbeiten“, angehakt */ frist?: { datum: string; was: string } };
/** Ein Termin, den die App im Teil erkannt hat. `fest` = schon eingetragen; `uneinig` = zwei Lesungen stimmen nicht überein. */
export type BriefTermin = { id: string; titel: string; datum: string; fest: boolean; uneinig: boolean; zitat?: string };
/** Was die App zu einem übergebenen Teil weiß (für die Karten im Schritt Einordnen). */
export type BriefEintrag = { id: string; name: string; zeit?: number; titel?: string; bereich?: string; datum?: string | null;
  /** Vorschlag der App liegt vor */ bereit: boolean; /** Termine sind gelesen */ termineGelesen: boolean; termine: BriefTermin[] };
/** PDF, das schon bei der App liegt (Schritt Wählen, „Aus dem Eingang“ o. ä.). */
export type VorhandenesPdf = { id: string; name: string; titel?: string; source?: string };

export type StapelTexte = {
  /** Name des Programms: Hersteller der PDFs, Ersteller der lesbaren Kopie (daran wird sie wiedererkannt) */
  programm: string;
  titel: string;
  /** Erklärung hinter ⓘ am Titel */
  hilfe: string;
  /** Trennblatt zum Drucken: Pfad relativ zur Seite und Dateiname beim Drucken */
  trennblatt: { pfad: string; dateiname: string };
  /** Hinweis, wenn die App noch keinen Speicher hat */
  ohneSpeicher: string;
  /** Überschrift über den PDFs, die schon bei der App liegen */
  vorhanden: string;
  /** Erklärung am Knopf „Später weitermachen“ */
  spaeter: string;
  /** Ablage-Wahl (nur Modus „akte“): Wort für die Ablage in die App und Erklärung hinter ⓘ */
  ablageZiel: string;
  ablageInfo: string;
  /** Zeile unter dem Ergebnis, wenn nicht alles bestätigt war */
  nichtBestaetigt: string;
};

export type DatumBaustein = ComponentType<{ value: string; onChange: (e: { target: { value: string } }) => void; disabled?: boolean; "aria-label"?: string; "data-feld"?: string }>;
export type StapelBausteine = { Info: ComponentType<{ label: string; text: string }>; Datum: DatumBaustein };

export type KopieWahl = { an: boolean; uhrzeit: boolean; ordner: string | null; ort: string | null; hinweisGesehen?: boolean };
export type KopieBrief = { file: File; name: string; angaben: LesbarAngaben; zeilen: Array<Array<{ text: string; y: number; x?: number; w?: number; h?: number }> | null>; docId?: string; itemId: string };
/** Lesbare Kopie (Ordner, Wahl, Schreiben) – Speicherort und Merker der App. */
export type StapelKopie<O extends { name: string } = FileSystemDirectoryHandle> = {
  hinweis: string;
  lesen: () => KopieWahl; schreiben: (w: KopieWahl) => void;
  ordnerWaehlen: () => Promise<KopieWahl>; ordnerOeffnen: () => Promise<O | null>;
  kopienSchreiben: (ordner: O, briefe: KopieBrief[], fortschritt: (n: number) => void) => Promise<{ namen: string[]; fehler: string[]; geschrieben: boolean[] }>;
};

/** „Mit KI bearbeiten“ (Weg 1 Sortieren/Benennen, Weg 2 Texterkennung prüfen). Was hinausgeht, ist immer pseudonymisiert (`tor`). */
export type StapelKi = {
  /** Umkehrbare Maske der App (dieselbe wie bei KI-E-Mail und Copilot). null = nicht verfügbar → Meldung mit `torFehlt`. */
  tor: () => KiTor | null;
  torFehlt?: string;
  /** Direkt-Weg (eigener Schlüssel): eine Frage, eine Antwort. `grund` = warum nicht (dann Kopier-Weg mit dieser Meldung). */
  direkt: () => Promise<{ fragen: (auftrag: string, signal?: AbortSignal) => Promise<string> } | { grund: string }>;
  /** 2.28.138: Rückfrage der App vor dem Kopieren eines Auftrags (Text in einer anderen Sprache); null = darf hinaus, sonst der Grund */
  darfHinaus?: (auftrag: string) => Promise<string | null>;
  /** Arten für den Titel (feste Liste der App) */
  arten?: readonly string[];
  /** Lern-Zählwerte (nur Zahlen, Speicher der App) */
  lernen?: { lesen: () => LernZaehler; schreiben: (z: LernZaehler) => void };
  /** Lernpaare (falsch gelesen → richtig) aus übernommenen Berichtigungen, nur auf dem Gerät; die Texterkennung wendet sie an */
  lernpaare?: { lesen: () => Lernpaar[]; schreiben: (l: Lernpaar[]) => void };
  /** 2.28.123 (HS4): true = diese Unterlage bleibt hier (Gesundheit und „Gesundheit verdecken“ ist an) – entscheidet nach Bereich/Art
   *  und einem engen Textriegel, nicht nach beliebigen Wörtern. Ohne = alles darf hinaus. „Mitsenden“ gilt nur für einen Lauf (Werkzeug). */
  gesundheit?: (u: { bereich?: string; titel?: string; text?: string }) => boolean;
};

/** Schritt Einordnen (nur Modus „akte“). */
export type StapelEinordnen = {
  /** Wählbare Bereiche und die allgemeinen (gelten als „unsicher“) */
  bereiche: readonly string[]; allgemein: readonly string[];
  ablegen: (ids: string[], vorgaben: Map<string, BriefVorgabe>, fortschritt: (n: number) => void) => Promise<{ docIds: Record<string, string>; fehler: string[] }>;
  /** Termine: angehakte bestätigen, abgewählte verwerfen. Gibt die Zahl der eingetragenen zurück. */
  fristen: (bestaetigen: Array<{ id: string; datum: string }>, verwerfen: string[]) => Promise<number>;
  onDokument: (docId: string) => void; onFristen: () => void;
  /** Name des verbundenen Kalenders: bestätigte Termine gehen auch dorthin. Leer/ohne = nur in die App */
  kalender?: string;
  /** „Nur lesbare Kopien“: diese Teile nicht ablegen – bei der App als erledigt vermerken */
  nurKopieErledigt?: (ids: string[]) => Promise<void>;
  /** „Mit KI einordnen“: Fenster der App; ohne = kein Knopf */
  ki?: (p: { stuecke: Array<{ id: string; name: string; text: string; bereich?: string }>; onEinordnen: (m: Map<string, KiEinordnung>) => void; onClose: () => void }) => ReactNode;
  kopie?: StapelKopie;
  /** „Mit KI bearbeiten“; ohne = der Knopf sagt, was fehlt */
  bearbeiten?: StapelKi;
  /** Hinweis, wenn `bearbeiten` fehlt (Lösungsweg) */
  bearbeitenFehlt?: string;
  /** Frist aus einem KI-Vorschlag nach dem Ablegen eintragen */
  fristAnlegen?: (docId: string, frist: { datum: string; was: string }) => Promise<void>;
};

export type StapelHintergrund<J = { laeuft: boolean; text?: string; briefe: number; fehler?: string }> = {
  fenster: (offen: boolean) => void;
  hoeren: (f: (j: J | null) => void) => () => void;
  stand: () => J | null;
  starten: (q: StapelQuelle[]) => boolean;
  uebernehmen: () => { quellen: StapelQuelle[]; fehler: string } | null;
  /** 2.28.120 Punkt 10: „Anhalten“ – hält nach der aktuellen Datei an (der Stand meldet `haltWunsch`) */
  anhalten?: () => void;
};
export type StapelOrdner = { nativ: () => boolean; gemerkt: () => { name: string } | null; waehlen: () => Promise<{ name: string; dateien: File[] } | null>; wieder: () => Promise<{ name: string; dateien: File[] } | null> };

/** Texterkennung „Genau“/„Schnell“ – Wahl der App (dieselbe wie in ihren Einstellungen), im Fenster umschaltbar. */
export type StapelLesart = {
  lesen: () => "genau" | "schnell";
  waehlen: (w: "genau" | "schnell") => void;
  /** Wechsel von anderswo (Einstellungen) melden; gibt das Abmelden zurück */
  hoeren: (f: () => void) => () => void;
  hilfe: string;
};

export type StapelAnschluss = {
  modus: StapelModus;
  texte: StapelTexte;
  /** Schlüssel im Gerätespeicher der App: letzte Stelle je Stapel */
  speicher: { stelle: string; /** Lernpaare „Rückseite mit Kleingedrucktem → anhängen/weglassen“ je Art (ohne: ab Werk „anhängen“, nichts gemerkt) */ kleingedruckt?: string };
  ui: StapelBausteine;
  dienste: StapelDienste;
  pdfLib: () => Promise<unknown>;
  drucken: (f: File) => unknown;
  teilen?: (f: File) => Promise<string>;
  /** Datei in der Vorschau der App öffnen (Paket 119 Punkt 11: Dateinamen als Textlinks); ohne: Name als fetter Text */
  oeffnen?: (f: File) => void;
  ordner?: StapelOrdner;
  hintergrund?: StapelHintergrund;
  lesart?: StapelLesart;
  stand: { merken: (s: StapelStand<File>) => Promise<boolean>; vergessen: (id: string) => Promise<void> };
  dateiVon: (id: string) => Promise<File>;
  textVon: (id: string) => Promise<string>;
  /** Fertige Teile an die App. `aufgeteilt` = mehr als ein Teil oder Seiten weggelassen/gedreht. Gibt die Kennungen der Teile zurück. */
  /** 2.28.122: `teilFertig(k)` nach jedem gespeicherten Teil (k = 1 …) – der Motor zählt damit „Briefe speichern k von n“ */
  uebergeben: (q: StapelQuelle, teile: StapelTeil[], aufgeteilt: boolean, teilFertig?: (k: number) => void) => Promise<string[]>;
  /** 2.28.121 (DO über HS3): von Hand geänderter Brieftitel (Vorschlag → neu) – die App merkt ihn als Lernpaar; ohne = nichts gemerkt */
  titelLernen?: (alt: string, neu: string) => void;
  einordnen?: StapelEinordnen;
  /** „Text mit KI prüfen“ im Schritt Trennen – in BEIDEN Modi (Paket 119, Klaus 14.12.: aus den unsicheren Wörtern lernen). Ohne: `einordnen.bearbeiten`. */
  ki?: StapelKi;
  /** 2.28.127 (Vorschau H): „Trennstellen von Claude prüfen“ – eigener Anschluss (tor/direkt/gesundheit wie StapelKi); ohne: `ki` bzw. `einordnen.bearbeiten`. */
  trennKi?: StapelKi;
  /** Text eines übergebenen Teils hat sich geändert (angenommene Berichtigungen) */
  textGeaendert?: (id: string, text: string) => Promise<void>;
};

/** Was im Anschluss fehlt (leer = vollständig). Namen und Speicher müssen gesetzt sein – das Paket hat keine eigenen. */
export function anschlussPruefen(a: Partial<StapelAnschluss>): string[] {
  const fehlt: string[] = [];
  const t = a.texte as Partial<StapelTexte> | undefined;
  const leer = (v: unknown) => typeof v !== "string" || !v.trim();
  if (a.modus !== "akte" && a.modus !== "organizer") fehlt.push("modus");
  for (const k of ["programm", "titel", "hilfe", "ohneSpeicher", "vorhanden", "spaeter"] as const) if (leer(t?.[k])) fehlt.push(`texte.${k}`);
  if (leer(t?.trennblatt?.pfad)) fehlt.push("texte.trennblatt.pfad");
  if (leer(t?.trennblatt?.dateiname)) fehlt.push("texte.trennblatt.dateiname");
  if (leer(a.speicher?.stelle)) fehlt.push("speicher.stelle");
  for (const k of ["dienste", "ui", "stand", "dateiVon", "textVon", "uebergeben", "pdfLib", "drucken"] as const) if (!a[k]) fehlt.push(k);
  if (a.modus === "akte") {
    if (!a.einordnen) fehlt.push("einordnen");
    for (const k of ["ablageZiel", "ablageInfo", "nichtBestaetigt"] as const) if (leer(t?.[k])) fehlt.push(`texte.${k}`);
  }
  return fehlt;
}
