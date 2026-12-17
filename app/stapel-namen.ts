/** Namen und Texte der Akte für das Stapel-Werkzeug (stapel-werkzeug/ trägt keinen App-Namen). Ohne Importe außer Typen – auch die
 *  lesbare Kopie (app/lesbare-kopie.ts) und die Lese-Dienste (app/stapel-trennen.ts) nehmen den Programmnamen von hier; die Probe
 *  scripts/run-stapel-werkzeug-tests.mjs prüft damit den Anschluss. */
import type { StapelAnschluss } from "../stapel-werkzeug/anschluss";
export const STAPEL_PROGRAMM = "Familienakte";
export const KOPIE_HINWEIS = "Diese Kopien sind nicht verschlüsselt – Ordner nur auf eigenem Speicher wählen (z. B. SD-Karte, SSD, USB-Stick), nicht in einer fremden Cloud. Die verschlüsselte Ablage in der Akte bleibt davon unberührt.";
export const STAPEL_HILFE = "Stapel prüfen\n• **1 Wählen:** ein PDF vom Scanner (auch mehrere), einen ganzen Ordner (alle PDFs darin, auch 30 und mehr) oder PDFs, die schon im Eingang liegen.\n• **Masse:** gelesen wird jede Seite, Seite für Seite, ohne Grenze. „Abbrechen“ hält an – gelesene Seiten bleiben gemerkt, beim nächsten Mal geht es dort weiter. „Alle übrigen übernehmen“ nimmt bei vielen PDFs den Vorschlag, ohne jedes einzeln anzusehen. Am Handy läuft es mit einer Meldung in der Leiste weiter, auch wenn der Bildschirm ausgeht.\n• **Im Hintergrund vorbereiten:** Lesen, Texterkennung, Trennen und Vorschläge laufen ohne offenes Fenster weiter – du kannst in der Akte weiterarbeiten. Ist alles bereit, kommt die Meldung „n Briefe bereit zum Prüfen“; „Prüfen“ öffnet hier bei Schritt 2. Abgelegt wird erst nach deiner Bestätigung.\n• **2 Trennen:** Mit **Trennblatt** (sicher): „Trennblatt drucken“, einseitig ausdrucken und beim Scannen zwischen zwei Briefe legen – die Akte erkennt es am QR-Code, schneidet dort und lässt das Blatt weg, auch wenn der Scanner leere Seiten überspringt. **Ohne Trennblatt** liest die Akte jede Seite auf dem Gerät und schlägt Schnitte vor („Seite 1 von 2“, Anrede, Anschrift, Datum, Betreff, Gruß) – das kann irren, bitte prüfen. Ein Tipp zwischen zwei Seiten setzt oder entfernt einen Schnitt.\n• **Durchblättern wie in einem PDF-Leser:** die Seiten stehen groß untereinander, zwischen den Briefen eine Linie mit „Brief 3 · Absender · Datum“ (durchgezogen = Trennblatt, gestrichelt = Vorschlag, Grund hinter ⓘ). Oben: Suche im erkannten Text (Treffer gelb), „Seite 37 von 120“ zum Springen, „Springen …“ zu einem Brief, Zoom (am Handy mit zwei Fingern oder Doppeltipp), Miniaturen am Rand. „nächste unsichere“ springt zum nächsten Vorschlag.\n• **Seiten weglassen:** der Mülleimer an einer Seite lässt sie weg (Rückgängig daneben). Leere und fast leere Seiten, Trennblätter und doppelt eingezogene Seiten sind schon grau vorgeschlagen. Weggelassenes kommt nicht in die Briefe; die Original-Datei bleibt unverändert. Drehen (↻) dreht die Seite auch in der Ablage.\n• **Unsichere Wörter:** was die Texterkennung nicht sicher lesen konnte, ist rot unterstrichen. Tippen öffnet das Wort: ändern und ✓, oder nur ✓ (stimmt), × schließt. „nächstes“ springt weiter, „Alle als richtig“ nimmt alle Markierungen weg. Korrekturen gelten für Suche, Einordnung und die lesbare Kopie; das Bild der Seite bleibt.\n• **3 Einordnen:** je Brief ein Vorschlag – Bereich, Titel, Datum, Absender und erkannte Termine mit Textstelle. Alles änderbar; „Stimmt“ je Brief oder „Alle bestätigen“; „nur unsichere“ zeigt, was genauer anzusehen ist (ohne Trennblatt getrennt, Datum oder Absender fehlt, Termin uneinig).\n• **4 Ablegen:** bestätigte Briefe kommen in die Akte, angehakte Termine in den Kalender. Nicht Bestätigtes bleibt im Eingang.\n• **Lesbare Kopie:** „Zusätzlich als lesbare Kopie speichern“ legt je Brief eine normale, durchsuchbare PDF in einen Ordner deiner Wahl (gemerkt), Name z. B. 2026-11-12_DRK_Gutachten.pdf – auf der Karte änderbar. Diese Kopien sind nicht verschlüsselt: nur eigenen Speicher wählen.\n• Die Original-Datei bleibt unverändert. Am Stapel im Eingang macht „Zurückholen“ das Aufteilen rückgängig. Nichts geht ins Netz.";

const KOPIE_ABLAGE = `„In die Akte“: verschlüsselt in der Familienakte, mit Terminen. „Nur lesbare Kopien“: je Brief eine normale, durchsuchbare PDF im gewählten Ordner – nicht in der Akte, keine Termine; die Briefe gelten im Eingang als erledigt. ${KOPIE_HINWEIS}`;
/** Namen und Texte der Akte (das Paket hat keine eigenen). */
export const STAPEL_TEXTE: StapelAnschluss["texte"] = {
  programm: STAPEL_PROGRAMM,
  titel: "Stapel prüfen",
  hilfe: STAPEL_HILFE,
  trennblatt: { pfad: "trennblatt-familienakte.pdf", dateiname: "Trennblatt Familienakte.pdf" },
  ohneSpeicher: "Zuerst einen Speicherort (Tresor) verbinden.",
  vorhanden: "Aus dem Eingang",
  spaeter: "Den Stand merken und das Fenster schließen – im Eingang unter „Angefangene Stapel“ geht es weiter, auch nach einem Neustart",
  ablageZiel: "In die Akte",
  ablageInfo: KOPIE_ABLAGE,
  nichtBestaetigt: "Nicht bestätigte Briefe warten im Eingang.",
};
export const STAPEL_SPEICHER = { stelle: "familienakte-stapel-stelle-v1", kleingedruckt: "familienakte-stapel-kleingedruckt-v1" };

/** Lern-Zählwerte von „Mit KI bearbeiten“ (nur Zahlen, keine Texte – Lernbericht unter Hilfe › App verbessern holt sie hier ab). */
const LERNEN = "familienakte-stapel-lernen-v1";
export function stapelLernenLesen(): Record<string, number> { try { const z = JSON.parse(localStorage.getItem(LERNEN) || "{}"); return z && typeof z === "object" ? z : {}; } catch { return {}; } }
export function stapelLernenSchreiben(z: Record<string, number>) { try { localStorage.setItem(LERNEN, JSON.stringify(z)); } catch { /* nur in dieser Sitzung */ } }
/** Paket 119 Punkt 7: Lernpaare aus „Text mit KI prüfen“ – nur auf diesem Gerät (nicht im Tresor, nicht in der Sicherung). */
const LERNPAARE = "familienakte-stapel-lernpaare-v1";
export function stapelLernpaareLesen(): Array<{ alt: string; neu: string; n: number }> { try { const l = JSON.parse(localStorage.getItem(LERNPAARE) || "[]"); return Array.isArray(l) ? l.filter((p) => p && typeof p.alt === "string" && typeof p.neu === "string") : []; } catch { return []; } }
export function stapelLernpaareSchreiben(l: Array<{ alt: string; neu: string; n: number }>) { try { localStorage.setItem(LERNPAARE, JSON.stringify(l)); } catch { /* nur in dieser Sitzung */ } }
/** 2.28.120: als richtig bestätigte Wörter (unsichere Wörter mit ✓ oder „Alle als richtig“) – nur auf diesem Gerät, höchstens 3000. */
const WOERTER = "familienakte-stapel-woerter-v1";
export function stapelWoerterLesen(): string[] { try { const l = JSON.parse(localStorage.getItem(WOERTER) || "[]"); return Array.isArray(l) ? l.filter((w) => typeof w === "string") : []; } catch { return []; } }
export function stapelWoerterMerken(neu: string[]) { try { const l = [...new Set([...stapelWoerterLesen(), ...neu])].slice(-3000); localStorage.setItem(WOERTER, JSON.stringify(l)); } catch { /* nur in dieser Sitzung */ } }
/** 2.28.120: „Vorhandenen Text nutzen“ (Vorgabe an) / „Immer selbst lesen“ – je Gerät. */
export const STAPEL_TEXT_NUTZEN = "familienakte-stapel-text-nutzen-v1";
export function stapelTextNutzen(): boolean { try { return localStorage.getItem(STAPEL_TEXT_NUTZEN) !== "nein"; } catch { return true; } }
/** 2.28.124: setzen an EINER Stelle (Einstellungen › Texterkennung › „PDF mit Text“ und DO_RAHMEN.textNutzen im Organizer) – meldet die
 *  Änderung als „familienakte:texterkennung-text“, damit die Karte und der Rahmen synchron bleiben. */
export const STAPEL_TEXT_NUTZEN_EREIGNIS = "familienakte:texterkennung-text";
export function stapelTextNutzenWaehlen(an: boolean) { try { localStorage.setItem(STAPEL_TEXT_NUTZEN, an ? "ja" : "nein"); } catch { /* nur diesmal */ } window.dispatchEvent(new CustomEvent(STAPEL_TEXT_NUTZEN_EREIGNIS, { detail: an })); }
