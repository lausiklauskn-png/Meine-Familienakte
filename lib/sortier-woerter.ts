// Gerätetest 2.28.107 (Klaus 08.12.2026, Punkt 4): Gehaltsabrechnung, Arbeitsvertrag, Kündigung, Zeugnis → „Rente, Arbeit & Sozialversicherung“
// (Menü „Arbeit & Arbeitgeber“); Police, Versicherungsschein, Beitragsrechnung, Widerrufsbelehrung → „Versicherungen“. Gilt für den Eingang ohne
// gelesenen Text (lib/document-intake.ts) und die Bibliothek (lib/document-library.ts). Der Sortier-Kern (lib/sortierkern/, Pin) bleibt unberührt –
// er ordnet diese Briefe schon richtig (Probe scripts/run-sortier-woerter-tests.mjs).
/** Eindeutige Wörter für „Arbeit“ und „Versicherungen“ (normalisiert: ohne Umlaute, ß → ss). Auch in lib/document-library.ts (Bibliothek). */
export const ARBEIT_WOERTER = /(gehalts|lohn|verdienst|entgelt|bezuege)abrechnung|arbeitsvertrag|anstellungsvertrag|arbeitszeugnis|zwischenzeugnis|kundigung des arbeitsverhaltnisses|arbeitsverhaltnis/;
export const VERSICHERUNG_WOERTER = /versicherungsschein|versicherungspolice|\bpolice\b|beitragsrechnung|widerrufsbelehrung|versicherungsnummer|versicherungsnehmer/;

