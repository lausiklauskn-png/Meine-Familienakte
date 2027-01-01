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

export const MUSIK = null;   // nach der Aufnahme gerechnet
