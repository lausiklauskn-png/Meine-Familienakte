/** Wohin das Portemonnaie beim nächsten Öffnen gleich gehen soll. Eigene kleine Datei, damit die Startseite das Portemonnaie nicht mitlädt. */
export const portemonnaieZiel = { geraete: false };
/** Vor den Briefen gleicht sich das Portemonnaie ab: kommt dann ein Bon an, steht seine Buchung schon da. Nur, wenn verbunden ist; länger als 20 Sekunden wartet niemand. Kurz nach dem Öffnen der App entsteht das Portemonnaie erst: darauf wird gewartet, sonst fragte niemand den Server, und die Anzeige „Verbindung steht“ wäre geraten (2.28.162). `fehler` = was der Server nicht beantwortet hat. */
export type Antwort = { fehler?: string } | null;
export const vorDenBriefen: { tun: null | (() => Promise<Antwort>) } = { tun: null };
export const erstPortemonnaie = async (): Promise<Antwort> => {
  for (let i = 0; i < 40 && !vorDenBriefen.tun; i++) await new Promise((r) => setTimeout(r, 150));
  return vorDenBriefen.tun ? Promise.race([vorDenBriefen.tun().catch(() => null), new Promise<Antwort>((r) => setTimeout(() => r(null), 20_000))]) : null;
};
/** Nach dem Verbinden der Geräte weiter zu „Auch Briefe und Dokumente“ (2.28.155): die Karte in „Tresor & Backup“ geht gleich mit der Frage nach dem Code auf. */
export const briefeZiel = { offen: false };
