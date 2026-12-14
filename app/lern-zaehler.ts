/**
 * Zählwerte für den Lernbericht (Hilfe › App verbessern). Nur im Speicher der App auf diesem Gerät; nichts geht ins Netz, nichts in die Akte.
 * Eigene Zählwerte: `lernZaehlen(abschnitt, kennung)`. Fremde Quellen (Stapel-Paket, später Datei-Organizer über die Brücke) melden sich mit
 * `lernQuelleSetzen`; ihre Zählwerte gehen durch dieselbe Säuberung (`lernWerteSaeubern`) wie die eigenen.
 */
import { lernAddieren, lernFremdAnnehmen, lernWerteSaeubern, LERN_ABSCHNITTE, type LernAbschnitt, type LernWerte } from "../lib/lernbericht.ts";

const SPEICHER = "familienakte-lernen-v1";
/** Zählwerte des Stapel-Pakets (dort `stapelLernenLesen`/`stapelLernenSchreiben` in app/stapel-namen.ts); bis es auf main ist, über den Schlüssel. */
export const STAPEL_LERNEN = "familienakte-stapel-lernen-v1";

type Ablage = Partial<Record<LernAbschnitt, LernWerte>>;
function lesen(): Ablage { try { const z = JSON.parse(localStorage.getItem(SPEICHER) || "{}"); return z && typeof z === "object" ? z : {}; } catch { return {}; } }
function schreiben(a: Ablage) { try { localStorage.setItem(SPEICHER, JSON.stringify(a)); } catch { /* nur in dieser Sitzung */ } }

export function lernZaehlen(abschnitt: LernAbschnitt, kennung: string, n = 1) {
  const a = lesen(); const neu = lernAddieren(lernWerteSaeubern(a[abschnitt]), kennung, n);
  if (neu !== a[abschnitt]) { a[abschnitt] = neu; schreiben(a); }
}

/** Fremde Zählwerte annehmen (Brücke zum Datei-Organizer, verdrahtet der Hauptstrang): nur { abschnitt: "organizer", schluessel, anzahl }
 *  mit Schlüsseln aus `LERN_FREMD_SCHLUESSEL` – Rückgabe: wie viele angenommen und verworfen wurden. Gespeichert wie die eigenen Zählwerte. */
export function lernFremdZaehlen(meldung: unknown): { angenommen: number; verworfen: number } {
  const a = lesen(); const r = lernFremdAnnehmen(lernWerteSaeubern(a.organizer), meldung, "organizer");
  if (r.angenommen) { a.organizer = r.werte; schreiben(a); }
  return { angenommen: r.angenommen, verworfen: r.verworfen };
}

const quellen = new Map<LernAbschnitt, () => unknown>([
  ["stapel", () => { try { return JSON.parse(localStorage.getItem(STAPEL_LERNEN) || "{}"); } catch { return {}; } }],
]);
const ruecksetzer = new Map<LernAbschnitt, () => void>([
  ["stapel", () => { try { localStorage.removeItem(STAPEL_LERNEN); } catch { /* */ } }],
]);
/** Eine andere Stelle (Paket, Brücke) liefert Zählwerte für einen Abschnitt; `zuruecksetzen` leert sie bei „Zurücksetzen“. */
export function lernQuelleSetzen(abschnitt: LernAbschnitt, liefern: () => unknown, zuruecksetzen?: () => void) {
  quellen.set(abschnitt, liefern); if (zuruecksetzen) ruecksetzer.set(abschnitt, zuruecksetzen); else ruecksetzer.delete(abschnitt);
}

/** Alle Zählwerte je Abschnitt (eigene + Quelle; gleiche Kennung = Summe). */
export function lernWerte(): Record<LernAbschnitt, LernWerte> {
  const a = lesen();
  const aus = {} as Record<LernAbschnitt, LernWerte>;
  for (const { id } of LERN_ABSCHNITTE) {
    let w = lernWerteSaeubern(a[id]);
    const q = quellen.get(id);
    if (q) { let fremd: LernWerte = {}; try { fremd = lernWerteSaeubern(q()); } catch { /* Quelle gerade nicht lesbar */ } for (const [k, v] of Object.entries(fremd)) w = lernAddieren(w, k, v); }
    aus[id] = w;
  }
  return aus;
}

export function lernZuruecksetzen() {
  try { localStorage.removeItem(SPEICHER); } catch { /* */ }
  for (const r of ruecksetzer.values()) { try { r(); } catch { /* */ } }
}
