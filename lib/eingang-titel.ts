// 2.28.124 (Klaus: Startkasten „Eingang“ zeigte „Tresor · <Scan-Zeitstempel> – Brief 4 von 19“, obwohl ein Vorschlag vorlag): Eingangszeilen
// zeigen, wenn bekannt, den vorgeschlagenen Titel „Art · Absender · Datum“ (wie ablageTitel); der Dateiname steht dann klein dahinter bzw.
// im Tooltip. Herkunftswort: „Tresor“ nur für echte Pro-Tresor-Übergaben, KI-/Übergabe-Vorschläge heißen „Vorschlag“, Teile aus
// „Stapel prüfen“ „Stapel“. Gegenprobe-Schalter `__eingangTitelAlt`. Ohne Oberfläche.
import { ablageTitel, titelSaeubern } from "./organizer-uebernahme.ts";
import { titelSchlecht } from "../stapel-werkzeug/kern/lesbar.ts";

export type EingangTitelQuelle = {
  file?: { name?: string } | null;
  angaben?: { titel?: string } | null;
  analysis?: { title?: string; date?: string | null } | null;
  organizerFertig?: { titel?: string; art?: string | null; absender?: string | null; datum?: string } | null;
  uebergabeVorschlag?: { dokumentart?: string; hinweis?: string } | null;
};
const alt = () => !!(globalThis as { __eingangTitelAlt?: boolean }).__eingangTitelAlt;

/** Titel einer Eingangszeile: von Hand (angaben) → Organizer-Titel → „Art · Absender · Datum“ aus einem Vorschlag → gelesener Titel, wenn er
 *  etwas sagt → Dateiname. `datei` ist gesetzt, wenn der Titel nicht der Dateiname ist (klein dahinter / Tooltip). */
export function eingangTitel(e: EingangTitelQuelle): { titel: string; datei: string } {
  const name = e.file?.name || "";
  const gelesen = e.analysis?.title || "";
  if (alt()) return { titel: e.angaben?.titel || gelesen || name || "Unterlage", datei: "" };
  const mitDatei = (titel: string) => ({ titel, datei: name && titel !== name ? name : "" });
  if (e.angaben?.titel?.trim()) return mitDatei(e.angaben.titel.trim());
  const o = e.organizerFertig;
  if (o?.titel?.trim() && !titelSchlecht(o.titel, name)) return mitDatei(titelSaeubern(o.titel.trim()));
  const art = o?.art || e.uebergabeVorschlag?.dokumentart || "";
  const absender = o?.absender || /(?:^|·\s*)Absender:\s*([^·]+)/.exec(e.uebergabeVorschlag?.hinweis || "")?.[1]?.trim() || "";
  const datum = o?.datum || e.analysis?.date || "";
  if (art || absender) { const t = ablageTitel({ art, absender, datum }); if (t) return mitDatei(t); }
  if (gelesen && !titelSchlecht(gelesen, name)) return mitDatei(gelesen);
  return { titel: name || gelesen || "Unterlage", datei: "" };
}
