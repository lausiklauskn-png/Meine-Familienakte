/** Wohin das Portemonnaie beim nächsten Öffnen gleich gehen soll. Eigene kleine Datei, damit die Startseite das Portemonnaie nicht mitlädt. */
export const portemonnaieZiel = { geraete: false };
/** Vor den Briefen gleicht sich das Portemonnaie ab: kommt dann ein Bon an, steht seine Buchung schon da. Nur, wenn es gebaut und verbunden ist; länger als 20 Sekunden wartet niemand. */
export const vorDenBriefen: { tun: null | (() => Promise<unknown>) } = { tun: null };
export const erstPortemonnaie = async () => { if (vorDenBriefen.tun) await Promise.race([vorDenBriefen.tun().catch(() => undefined), new Promise((r) => setTimeout(r, 20_000))]); };
/** Nach dem Verbinden der Geräte weiter zu „Auch Briefe und Dokumente“ (2.28.155): die Karte in „Tresor & Backup“ geht gleich mit der Frage nach dem Code auf. */
export const briefeZiel = { offen: false };
