/** 2.28.144 (Klaus 25.12.2026: „Sicherung läuft …“ zeigte nur einen wandernden Balken): wie viel geschafft ist und wie lange es noch dauert. Rechnet nur, ohne DOM. */
export type SicherungStand = { n: number; gesamt: number; bytes: number; bytesGesamt: number; briefe?: number; briefeGesamt?: number };
const komma = (x: number) => x.toLocaleString("de-DE", { maximumFractionDigits: x < 10 ? 1 : 0, minimumFractionDigits: x < 10 && x % 1 ? 1 : 0 });
/** „1,2 von 2,4 GB“ – beide in derselben Einheit. */
export function mengeText(bytes: number, gesamt: number): string {
  const [teiler, wort] = gesamt >= 1e9 ? [1e9, "GB"] : gesamt >= 1e6 ? [1e6, "MB"] : [1e3, "KB"];
  return `${komma(Math.round(Math.min(bytes, gesamt) / teiler * 10) / 10)} von ${komma(Math.round(gesamt / teiler * 10) / 10)} ${wort}`;
}
/** Restzeit aus dem bisherigen Tempo; null, solange noch nichts Belastbares da ist (unter 5 s oder 1 %). */
export function restMs(s: SicherungStand, seitMs: number): number | null {
  const teil = s.bytesGesamt > 0 ? s.bytes / s.bytesGesamt : s.gesamt ? s.n / s.gesamt : 0;
  return seitMs < 5000 || teil < 0.01 || teil >= 1 ? null : seitMs / teil - seitMs;
}
export const dauerText = (ms: number) => ms < 60_000 ? "noch unter 1 min" : ms < 90 * 60_000 ? `noch etwa ${Math.round(ms / 60_000)} min` : `noch etwa ${komma(Math.round(ms / 360_000) / 10)} h`;
/** 2.28.159: gezählt werden Unterlagen, wenn es welche gibt (eine Unterlage hat oft mehrere Dateien: Brief, voller Text, Scan-Bilder). „312 von 640 Dateien · 1,2 von 2,4 GB · noch etwa 6 min“ */
export function sicherungStandText(s: SicherungStand, seitMs: number): string {
  const rest = restMs(s, seitMs);
  return [s.briefeGesamt ? `${s.briefe || 0} von ${s.briefeGesamt} ${s.briefeGesamt === 1 ? "Unterlage" : "Unterlagen"}` : `${Math.min(s.n, s.gesamt)} von ${s.gesamt} ${s.gesamt === 1 ? "Datei" : "Dateien"}`, s.bytesGesamt > 0 ? mengeText(s.bytes, s.bytesGesamt) : "", rest === null ? "" : dauerText(rest)].filter(Boolean).join(" · ");
}
/** Balken: Anteil nach Bytes (eine große Datei zählt mehr als eine kleine), 0 … 100. */
export const sicherungProzent = (s: SicherungStand) => Math.min(100, Math.floor(100 * (s.bytesGesamt > 0 ? s.bytes / s.bytesGesamt : s.gesamt ? s.n / s.gesamt : 0)));
