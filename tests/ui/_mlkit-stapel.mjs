// Die drei Stapel der Lesetempo-Messung (Name und Stufen je Seite), gemeinsam für _mlkit-seiten.mjs und _mlkit-auswerten.mjs.
// Namen wörtlich wie in tests/ui/_lesetempo-messung.mjs, damit die Auswertung die Genau-Werte aus TEMPO_DUMP findet.
export const STAPEL_TEMPO = [
  { kurz: "gut", name: "gut gescannt (alle Seiten Stufe 0,7)", stufen: [0.7] },
  { kurz: "gemischt", name: "gemischt (4 von 6 Seiten gut gescannt, Stufe 0,7 · 2 Seiten Stufe 1,5)", stufen: [0.7, 0.7, 1.5] },
  { kurz: "schlecht", name: "ganz schlecht (alle Seiten Stufe 1,5)", stufen: [1.5] },
];
