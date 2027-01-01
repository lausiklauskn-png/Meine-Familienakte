// Angaben zu diesem Film. Schnitt, Musik und Prüfung lesen sie hier; so bleiben diese Werkzeuge für
// jede App gleich (dieselben Dateien liegen auch beim Erklärvideo der Privaten Akte).
export const KENNUNG = 'familienakte-erklaervideo';   // Dateiname der Fassungen: <KENNUNG>-1080p.mp4 …
// Musik: zwei fertige Stücke, A (ruhig, 104 Schläge/min, Takt 2,3077 s) und W (schneller, 128 Schläge/min, Schlag
// 0,46875 s). Die Dateien liegen nicht im Depot (README: Musik). Aufbau wie beim Erklärvideo von Workflow PDF Pro:
// erst A, in der Mitte W, am Ende wieder A bis zu seinem Schluss; gewechselt wird an Kapitelschildern, nie liegen zwei
// Stücke übereinander. Alle Stellen sind an den Stücken gemessen (Zeiten in Sekunden des Stücks):
//   A: Taktanfänge bei Vielfachen von 2,3077 ab 0 · Takt 72 (166,154) beginnt einen Abschnitt · ab 186,9 klingt es
//      aus, 190,0 bis 193,8 ist fast still, bei 193,85 setzt der letzte Teil ein · Schlussakkord bei 226,15, klingt
//      bis 233,5 aus. Ein Takt der Pause kommt heraus (190,47 bis 192,7377, 0,04 s überblendet, Rezept von Workflow PDF
//      Pro); danach liegt der Schlussakkord bei 223,846.
//   W: bis 20,8 leiser Vorlauf, erster voller Schlag bei 20,885 · letzter Schlag bei 185,885, klingt bis 187,3 aus.
// Gerechnet wird vom Filmschluss her: der Schlussakkord von A fällt auf den Beginn der Schlusskarte (Marke „schluss“).
// Davor steht A ab Takt 72 (57,692 s bis zum Akkord). W endet von selbst; A setzt genau zwei Schläge von W nach dessen
// letztem Schlag ein (0,9375 s), also 165,9375 s nach dem Einsatz von W. In diesem Film landet der Einsatz von W damit
// 0,04 s nachdem das Schild „Ablegen“ ganz hereingewischt ist, und A kehrt zurück, während das Schild „Sicher“ geht.
const A_AB = 166.154, A_AKKORD = 223.846, W_AB = 20.885, W_BIS_A = 165.9375;
export const MUSIK = {
  ziel: -17.5,                                   // Lautheit der Musik allein (LUFS), wie bei Workflow PDF Pro
  stuecke: { A: { datei: 'A.mp3', heraus: [190.47, 192.7377, 0.04] }, W: { datei: 'W.mp3' } },
  teile: [
    { stueck: 'A', ab: 0, bis: 77.47, film: 0, aus: 1.8 },                                          // blendet über den letzten Takt aus, Ende 0,1 s nach dem Einsatz von W
    { stueck: 'W', ab: W_AB, film: ['schluss', -(A_AKKORD - A_AB) - W_BIS_A], ein: 0.05 },           // Film 77,37
    { stueck: 'A', ab: A_AB, film: ['schluss', -(A_AKKORD - A_AB)], ein: 0.05 },                     // Film 243,31
  ],
};
// Die Oberfläche ist kleinteiliger als die der Privaten Akte und braucht bei gleicher Güte mehr Daten. Damit beide Filme
// zusammen in den Platz der Videoseite passen (90 MB), rechnet dieser Film eine halbe Stufe sparsamer.
export const CRF_PLUS = 0.5;
// Diese Aufnahme lief mit 60 Bildern je Sekunde. Der Übergang zur Kapitelkarte endet dadurch ein, zwei Bilder später
// als gerechnet: mit 0,1 s Reserve blieb an zwei Kapitelstellen ein schmaler Streifen stehen (am Film gesehen).
export const KARTE_RESERVE = 0.2;
