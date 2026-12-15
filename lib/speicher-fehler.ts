/**
 * 2.28.121 A2 (Klaus 15.12.2026, Tablet 2.28.120): voller Speicher der App (Organizer im Rahmen, 493/500 MB) brachte englische
 * Meldungen („A requested file or directory could not be found …“) und den festen Satz „Die gespeicherte Dokumentablage konnte
 * nicht gelesen werden.“ Hier wird jeder Speicherfehler zu einem deutschen Satz mit Grund. Ohne Importe (Proben laufen in Node).
 */
export const ORGANIZER_LEEREN = "familienakte:organizer-leeren";
export const AKTE_NEU_OEFFNEN = "familienakte:akte-neu-oeffnen";
/** Knopf „Neu versuchen“ an der Meldung: wie AKTE_NEU_OEFFNEN, meldet aber das Ergebnis (geöffnet oder wieder fehlgeschlagen). */
export const AKTE_NEU_VERSUCHEN = "familienakte:akte-neu-versuchen";
export const SPEICHER_VOLL = "Speicher der App voll – Organizer leeren";
export const AKTE_NICHT_LESBAR = "Akte nicht lesbar – neu versuchen";

export type SpeicherFehler = { voll: boolean; text: string; grund: string };

const VOLL_NAMEN = new Set(["QuotaExceededError", "NotFoundError", "NotReadableError", "InvalidStateError", "NoModificationAllowedError"]);

/** Name und Nachricht eines Fehlers, kurz (für „Grund: …“). */
export function fehlerGrund(e: unknown): string {
  if (e && typeof e === "object") {
    const name = typeof (e as { name?: unknown }).name === "string" ? (e as { name: string }).name : "";
    const msg = typeof (e as { message?: unknown }).message === "string" ? (e as { message: string }).message : "";
    const teile = [name && name !== "Error" ? name : "", msg].filter(Boolean).join(": ");
    return (teile || "unbekannt").replace(/\s+/g, " ").slice(0, 400);
  }
  return typeof e === "string" && e ? e.slice(0, 400) : "unbekannt";
}

/** Speicherdruck: Quota, oder die Dateifehler, die Chromium unter vollem Speicher meldet (nicht gefunden, nicht lesbar, Zustand). */
export function istSpeicherDruck(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const name = String((e as { name?: unknown }).name || "");
  const msg = String((e as { message?: unknown }).message || "");
  return VOLL_NAMEN.has(name) || /quota|could not be found at the time an operation was processed|storage.*full|speicher.*voll/i.test(msg);
}

export function speicherFehler(e: unknown): SpeicherFehler {
  const voll = istSpeicherDruck(e);
  return { voll, text: voll ? SPEICHER_VOLL : "Die Akte ließ sich gerade nicht lesen", grund: fehlerGrund(e) };
}

/**
 * Meldung für die Zeile oben (HS3 15.12.2026 nach den Fotos von A: englischer Technik-Text und abgeschnitten).
 * Sichtbar nur ein kurzer deutscher Satz mit Grund; der Technik-Text steht hinter ⓘ. Knöpfe: „Organizer leeren“
 * (nur bei vollem Speicher) und „Neu versuchen“ (wenn `neu` ein Ereignis nennt).
 */
export type SpeicherMeldung = { kind: "error"; text: string; ohneVorsatz: true; info: string; knoepfe: Array<{ text: string; ereignis: string }>; issue?: string };

export function speicherKurz(e: unknown): string {
  return istSpeicherDruck(e) ? "Speicher der App ist voll" : "Speicher der App gerade nicht lesbar";
}

export function technikText(e: unknown): string {
  return `Technischer Grund: ${fehlerGrund(e)}`;
}

/** Aus einem schon gemerkten Fehler (`speicherFehler`). */
export function speicherMeldungAus(f: SpeicherFehler, was: string, neu?: string, issue?: string): SpeicherMeldung {
  const knoepfe = [
    ...(f.voll ? [{ text: "Organizer leeren", ereignis: ORGANIZER_LEEREN }] : []),
    ...(neu ? [{ text: "Neu versuchen", ereignis: neu }] : []),
  ];
  const kurz = f.voll ? "Speicher der App ist voll" : "Speicher der App gerade nicht lesbar";
  return { kind: "error", text: `${was} fehlgeschlagen: ${kurz}.`, ohneVorsatz: true, info: `Technischer Grund: ${f.grund}`, knoepfe, ...(issue ? { issue } : {}) };
}

export function speicherMeldung(e: unknown, was: string, neu?: string, issue?: string): SpeicherMeldung {
  return speicherMeldungAus(speicherFehler(e), was, neu, issue);
}

/** „493 von 500 MB belegt“ aus navigator.storage.estimate (ohne Angabe: leer). */
export function speicherStandText(est: { usage?: number; quota?: number } | null | undefined): string {
  if (!est || !est.quota || !(est.usage! >= 0)) return "";
  const mb = (n: number) => Math.round(n / 1048576);
  return `${mb(est.usage!)} von ${mb(est.quota)} MB belegt`;
}
