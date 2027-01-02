/** Wohin das Portemonnaie beim nächsten Öffnen gleich gehen soll. Eigene kleine Datei, damit die Startseite das Portemonnaie nicht mitlädt. */
export const portemonnaieZiel = { geraete: false };
/** Vor den Briefen gleicht sich das Portemonnaie ab: kommt dann ein Bon an, steht seine Buchung schon da. Nur, wenn verbunden ist; länger als 20 Sekunden wartet niemand. Kurz nach dem Öffnen der App entsteht das Portemonnaie erst: darauf wird gewartet, sonst fragte niemand den Server, und die Anzeige „Verbindung steht“ wäre geraten (2.28.162). `fehler` = was der Server nicht beantwortet hat. */
export type Antwort = { fehler?: string } | null;
export const vorDenBriefen: { tun: null | (() => Promise<Antwort>) } = { tun: null };
export const erstPortemonnaie = async (): Promise<Antwort> => {
  for (let i = 0; i < 40 && !vorDenBriefen.tun; i++) await new Promise((r) => setTimeout(r, 150));
  return vorDenBriefen.tun ? Promise.race([vorDenBriefen.tun().catch(() => null), new Promise<Antwort>((r) => setTimeout(() => r(null), 20_000))]) : null;
};
/** Zugang des Portemonnaies für „Geräte verbinden“ mit QR-Code (app/verbinden-qr.tsx). Auf einem neuen Gerät läuft es noch nicht: `PORTEMONNAIE_NOETIG` lässt es im Hintergrund entstehen. */
export type Zugang = { kennung: string; /** Buchungen in dieser Akte */ buchungen: () => Promise<number>; buch: () => Promise<string>; name: () => Promise<string>; server: () => Promise<string>; geben: () => Promise<{ geheim: string; server: string }>; nehmen: (z: { geheim: string; server: string }, name: string, leeren: boolean) => Promise<{ fehler?: string }>; /** Familiengruppe im gemeinsamen Heft (docs/FAMILIENTERMINE.md); leer = keine */ familieLesen: () => Promise<string>; /** `buch` = Kennzeichen des Portemonnaies, in das es soll; ist inzwischen ein anderes verbunden, wird nichts geschrieben (false) */ familieSetzen: (wert: string, buch: string) => Promise<boolean>; ruf: (server: string, pfad: string, o: { method?: string; json?: unknown; ausweis?: string }) => Promise<Response> };
export const zugang: { jetzt: Zugang | null } = { jetzt: null }, PORTEMONNAIE_NOETIG = "familienakte:portemonnaie-noetig";
export const zugangHolen = async (): Promise<Zugang> => { for (let i = 0; i < 60; i++) { if (zugang.jetzt) return zugang.jetzt; if (i % 10 === 0) window.dispatchEvent(new Event(PORTEMONNAIE_NOETIG)); await new Promise((r) => setTimeout(r, 150)); } throw new Error("Das Portemonnaie ließ sich nicht öffnen. Bitte noch einmal."); };
/** Eben mit QR-Code verbunden: beide Geräte sehen in den ersten Minuten öfter nach, sonst kämen die ersten Briefe erst mit der nächsten Runde nach zwei Minuten. */
export const EBEN_VERBUNDEN = "familienakte:eben-verbunden", ebenVerbunden = () => void window.dispatchEvent(new Event(EBEN_VERBUNDEN));
/** Nach dem Verbinden der Geräte weiter zu „Auch Briefe und Dokumente“ (2.28.155): die Karte in „Tresor & Backup“ geht gleich mit der Frage nach dem Code auf. */
export const briefeZiel = { offen: false };
