/**
 * 2.28.121 A2 (Klaus 15.12.2026, Tablet 2.28.120): voller Speicher der App (Organizer im Rahmen, 493/500 MB) brachte englische
 * Meldungen („A requested file or directory could not be found …“) und den festen Satz „Die gespeicherte Dokumentablage konnte
 * nicht gelesen werden.“ Hier wird jeder Speicherfehler zu einem deutschen Satz mit Grund. Ohne Importe (Proben laufen in Node).
 */
export const ORGANIZER_LEEREN = "familienakte:organizer-leeren";
export const AKTE_NEU_OEFFNEN = "familienakte:akte-neu-oeffnen";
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
    return (teile || "unbekannt").replace(/\s+/g, " ").slice(0, 160);
  }
  return typeof e === "string" && e ? e.slice(0, 160) : "unbekannt";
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

/** Ein Satz für Meldungen: „<was>: <Text>. Grund: <Grund>“ – nie englisch allein. */
export function speicherFehlerSatz(e: unknown, was: string): string {
  const f = speicherFehler(e);
  return `${was}: ${f.text}. Grund: ${f.grund}`;
}

/** „493 von 500 MB belegt“ aus navigator.storage.estimate (ohne Angabe: leer). */
export function speicherStandText(est: { usage?: number; quota?: number } | null | undefined): string {
  if (!est || !est.quota || !(est.usage! >= 0)) return "";
  const mb = (n: number) => Math.round(n / 1048576);
  return `${mb(est.usage!)} von ${mb(est.quota)} MB belegt`;
}
