// Angaben zu diesem Film. Aufnahme, Schnitt, Musik und Prüfung lesen sie hier; so bleiben diese Werkzeuge für
// jede App gleich (dieselben Dateien liegen auch beim Erklärvideo der Privaten Akte).
export const KENNUNG = 'familienakte-erklaervideo';   // Dateiname der Fassungen: <KENNUNG>-1080p.mp4 …
export const KARTE_RESERVE = 0.3;   // so viel nach dem Ende des Übergangs liegt die Kapitelsekunde (das Schild steht dann sicher ganz da)
// Feste Kennungen der Kapitel, wo sie nicht aus dem kurzen Namen entstehen: eine ausgelieferte Sprungadresse darf nie brechen.
export const KENNUNGEN = { Finden: 'suche', 'Vorgänge': 'zusammenhang' };

// Bild: Werte wie beim Film der Privaten Akte (dort gemessen). Kamerafahrt 0,9 s, während der Fahrt spart der Schnitt.
// 720p ist die Fassung, die die Videoseite zuerst zeigt: sie bekommt die beste Güte.
export const FAHRT = 0.9;
export const FAHRT_SPAREN = 0.4;
export const CRF = { 1080: 24, 720: 22, 480: 23.5 };
export const SCHAERFEN = 0.4;
export const TON = { 480: '88k' };   // bei 80 kbit/s schwang AAC an einem Schlag von W über 0 dBFS

// Musik: zwei fertige Stücke, A – W – A (README: Musik). Fest ist das Ende: der Schlussakkord von A fällt auf die
// Schlusskarte (Marke „schluss“). Davor endet W mit seinem letzten Schlag, zwei W-Schläge später setzt A ein.
// A setzt an einem Phrasenanfang wieder ein (Takt 36), W beginnt an einer Taktlinie: so fallen beide Wechsel auf ein
// Kapitelschild (W kommt mit „Finden“, A kommt mit „Kalender“ zurück). Nie liegen zwei Stücke übereinander.
//   A: 104 Schläge/min, Takt 2,3077 s. Aus der Pause vor seinem Schluss sind zwei Takte herausgenommen (wie beim Film der
//      Privaten Akte); der Schlussakkord liegt danach bei Takt 96 (221,538 s).
//   W: 128 Schläge/min, Schlag 0,46875 s, erster voller Schlag bei 20,885 s, letzter Schlag bei 185,885 s
const A_TAKT = 60 / 104 * 4, A_AB = 36 * A_TAKT, A_AKKORD = 96 * A_TAKT;
const W_SCHLAG = 60 / 128, W_AB = 20.885 + 13 * 4 * W_SCHLAG, W_LETZTER = 185.885, W_BIS_A = 2 * W_SCHLAG;
export const MUSIK = {
  ziel: -17.5,
  stuecke: { A: { datei: 'A.mp3', heraus: [188.9, 188.9 + 2 * A_TAKT - 0.3, 0.3] }, W: { datei: 'W.mp3' } },
  teile: [
    { stueck: 'A', ab: 0, bis: 134.31, film: 0, aus: 1.8 },                                                    // bis W einsetzt (Film 134,21)
    { stueck: 'W', ab: W_AB, film: ['schluss', -(A_AKKORD - A_AB) - W_BIS_A - (W_LETZTER - W_AB)], ein: 0.05 },
    { stueck: 'A', ab: A_AB, film: ['schluss', -(A_AKKORD - A_AB)], ein: 0.05 },                               // Film 275,77
  ],
};
