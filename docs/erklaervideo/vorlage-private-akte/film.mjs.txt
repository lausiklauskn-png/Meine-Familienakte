// Angaben zu diesem Film. Aufnahme, Schnitt, Musik und Prüfung lesen sie hier; so bleiben diese Werkzeuge für
// jede App gleich (dieselben Dateien liegen auch beim Erklärvideo der Familienakte).
export const KENNUNG = 'private-akte-erklaervideo';   // Dateiname der Fassungen: <KENNUNG>-1080p.mp4 …
export const KARTE_RESERVE = 0.3;   // so viel nach dem Ende des Übergangs liegt die Kapitelsekunde (das Schild steht dann sicher ganz da)

// Bild. Die Kamerafahrt dauert hier 0,9 s (sonst 1,1): das Bild ist schneller wieder scharf, und die Fahrten
// kosten weniger Daten. Während der Fahrt darf der Schnitt stärker sparen (0,4 statt 0,5 der Datenrate).
// 720p ist die Fassung, die die Videoseite zuerst zeigt: sie bekommt die beste Güte. Die beiden verkleinerten
// Fassungen werden nach dem Verkleinern leicht nachgeschärft.
export const FAHRT = 0.9;
export const FAHRT_SPAREN = 0.4;
export const CRF = { 1080: 24, 720: 22, 480: 23.5 };
export const SCHAERFEN = 0.4;
// Ton der 480p-Fassung mit 88 statt 80 kbit/s: bei 80 schwang der AAC-Encoder an einem Schlag von Stück W über 0 dBFS
// (ein Abtastwert, gemessen); mit 88 bleibt die Spitze bei −1,7 dBFS wie in den anderen Fassungen.
export const TON = { 480: '88k' };

// Musik: zwei fertige Stücke, A – W – A (README: Musik). Fest ist das Ende: der Schlussakkord von A fällt auf die
// Schlusskarte (Marke „schluss“). Davor endet W mit seinem letzten Schlag, zwei W-Schläge später setzt A ein.
// A setzt an einem Phrasenanfang wieder ein (Takt 44), W beginnt an einer Taktlinie: so fallen beide Wechsel
// auf ein Kapitelschild (W kommt mit „Akten“, A kommt mit „Postfach“ zurück). Nie liegen zwei Stücke übereinander.
//   A: 104 Schläge/min, Takt 2,3077 s. Vor seinem Schluss macht A drei Takte Pause (186,9 bis 193,8 s, fast still).
//      Hier sind zwei davon herausgenommen (beim Film der Familienakte einer): es bleibt ein Takt Ausklang, dann
//      geht es weiter. Der Schlussakkord liegt danach bei Takt 96 (221,538 s).
//   W: 128 Schläge/min, Schlag 0,46875 s, erster voller Schlag bei 20,885 s, letzter Schlag bei 185,885 s
const A_TAKT = 60 / 104 * 4, A_AB = 44 * A_TAKT, A_AKKORD = 96 * A_TAKT;
const W_SCHLAG = 60 / 128, W_AB = 20.885 + 8 * W_SCHLAG, W_LETZTER = 185.885, W_BIS_A = 2 * W_SCHLAG;
export const MUSIK = {
  ziel: -17.5,
  stuecke: { A: { datei: 'A.mp3', heraus: [188.9, 188.9 + 2 * A_TAKT - 0.3, 0.3] }, W: { datei: 'W.mp3' } },
  teile: [
    { stueck: 'A', ab: 0, bis: 153.74, film: 0, aus: 1.8 },                                                    // bis W einsetzt (Film 153,64)
    { stueck: 'W', ab: W_AB, film: ['schluss', -(A_AKKORD - A_AB) - W_BIS_A - (W_LETZTER - W_AB)], ein: 0.05 },
    { stueck: 'A', ab: A_AB, film: ['schluss', -(A_AKKORD - A_AB)], ein: 0.05 },                               // Film 315,83
  ],
};
