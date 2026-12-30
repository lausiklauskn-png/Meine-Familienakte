/**
 * Namen der Arbeitsseiten (Plan HS „vereinfachen“ 07.12.2026, Sitzung S2; Klaus: Cockpit heißt „Vorgänge“, der Name „Cockpit“
 * bleibt als Option offen). Wer den alten Namen zurück will, ändert nur VORGAENGE_NAME – Menü, Pfad, Seitentitel, Startkasten,
 * Hilfe und Sprungziele lesen ihn von hier. Die interne Seitenkennung bleibt "cockpit" (Merker, Proben, Sprünge).
 * Ohne Importe, damit Kern und Oberfläche ihn gleich nutzen.
 */
/** 2.28.153 (Klaus 30.12.2026): geordnet wird in „Mappen“; hier steht nur noch, was man selbst verfolgen will. */
export const VORGAENGE_NAME = "Läuft noch";

/** Kalender und „Fristen und Aufgaben“ sind EIN Ort (S2): Menü, Kopf-Knöpfe „Kalender“/„Fristen“ und Pfad heißen so. */
export const KALENDER_SEITE_NAME = "Kalender & Fristen";

/** Kurzer Verweis in Sätzen, z. B. „steht jetzt unter „Vorgänge““. */
export const unterVorgaenge = () => `unter „${VORGAENGE_NAME}“`;
