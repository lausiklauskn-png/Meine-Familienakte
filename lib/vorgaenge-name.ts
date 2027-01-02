/**
 * Namen der Arbeitsseiten (Plan HS „vereinfachen“ 07.12.2026, Sitzung S2; Klaus: Cockpit heißt „Vorgänge“, der Name „Cockpit“
 * bleibt als Option offen). Wer einen anderen Namen will, ändert nur VORGAENGE_NAME – Menü, Pfad, Seitentitel, Startkasten,
 * Hilfe und Sprungziele lesen ihn von hier. Die interne Seitenkennung bleibt "cockpit" (Merker, Proben, Sprünge).
 * Ohne Importe, damit Kern und Oberfläche ihn gleich nutzen.
 */
/** 2.28.169 (Klaus): „Läuft noch“ (2.28.153) sagte nicht, was dort steht. Geordnet wird in „Mappen“; hier steht, was man selbst verfolgen will. */
export const VORGAENGE_NAME = "Vorgänge";
/** Klein hinter dem Namen, wo er als Ort steht (Seite, Pfad, Menü, Mappen, Suche, Hilfe): Erledigtes steht dort nicht. Gezeichnet von app/name-zusatz.tsx; in Sätzen und
 *  in „Vorgänge anzeigen“ steht nur der Name. */
export const VORGAENGE_ZUSATZ = "aktuell";

/** Kalender und „Fristen und Aufgaben“ sind EIN Ort (S2): Menü, Kopf-Knöpfe „Kalender“/„Fristen“ und Pfad heißen so. */
export const KALENDER_SEITE_NAME = "Kalender & Fristen";

/** Kurzer Verweis in Sätzen, z. B. „steht jetzt unter „Vorgänge““. */
export const unterVorgaenge = () => `unter „${VORGAENGE_NAME}“`;
