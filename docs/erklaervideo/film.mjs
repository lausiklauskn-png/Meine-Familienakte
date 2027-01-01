// Angaben zu diesem Film. Schnitt, Musik und Prüfung lesen sie hier; so bleiben diese Werkzeuge für
// jede App gleich (dieselben Dateien liegen auch beim Erklärvideo der Privaten Akte).
export const KENNUNG = 'familienakte-erklaervideo';   // Dateiname der Fassungen: <KENNUNG>-1080p.mp4 …
export const MUSIK = { saat: 20270102, versatz: 2 };  // versatz: Halbtöne über C-Dur (hier D-Dur: jede App klingt etwas anders)
// Die Oberfläche ist kleinteiliger als die der Privaten Akte und braucht bei gleicher Güte mehr Daten. Damit beide Filme
// zusammen in den Platz der Videoseite passen (90 MB), rechnet dieser Film eine halbe Stufe sparsamer.
export const CRF_PLUS = 0.5;
// Diese Aufnahme lief mit 60 Bildern je Sekunde. Der Übergang zur Kapitelkarte endet dadurch ein, zwei Bilder später
// als gerechnet: mit 0,1 s Reserve blieb an zwei Kapitelstellen ein schmaler Streifen stehen (am Film gesehen).
export const KARTE_RESERVE = 0.2;
