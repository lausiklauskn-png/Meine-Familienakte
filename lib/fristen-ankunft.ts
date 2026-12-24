/**
 * Fristen beim ANKOMMEN lesen (Klaus 07.12.2026 über die Hauptsitzung, „sehr wichtig“: keine Frist darf übersehen werden – aus Post,
 * Scan, Foto, PDF, E-Mail, Anhang, Datei-Organizer, Private Brain Pro, Pro-Tresor-Übergabe). Rein, ohne Browser.
 *
 * Jeder lesbare Teil eines Eingangs (Datei, Mailtext, jeder Anhang einzeln) wird zweimal gelesen (Sortier-Kern bzw. Wortregel über
 * `erkenneFristen` und die unabhängige zweite Lesung); mitgebrachte Fristen (Datei-Organizer, andere App) sind eine zusätzliche Lesung
 * und ersetzen die eigene nicht. Ergebnis: Fristen als „erkannt – bitte bestätigen“ (bzw. fest nur bei „von dir“ im Organizer) –
 * plus die Teile, deren Text nicht lesbar war („Frist nicht prüfbar – bitte ansehen“).
 */
import { erkenneFristen } from "./central-intake.ts";
import { fristenOhneBlick, type AutoFrist, type FristWeg } from "./fristen-sicher.ts";

export type AnkunftTeil = { name: string; text: string };
export type Mitgebracht = { dueAt: string; zitat?: string; vonDir?: boolean; weg: FristWeg; title?: string };
export type AnkunftErgebnis = { fristen: Array<AutoFrist & { teil: string }>; nichtPruefbar: string[] };

/** Unter so vielen lesbaren Zeichen gilt ein Teil als nicht prüfbar (leere Texterkennung, nur Dateiname). */
export const LESBAR_AB = 40;

/** Frist im Hinweis einer anderen App („Frist: 15.03.2027“, so schreibt die Organizer-Übernahme). */
export function hinweisFrist(hinweis: string | null | undefined): string | null {
  const m = String(hinweis || "").match(/\bFrist:\s*(\d{2})\.(\d{2})\.(\d{4})\b/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

export function ankunftsFristen(teile: AnkunftTeil[], mitgebracht: Mitgebracht[], name: string, optionen: { heute: string; jetzt: string; briefdatum?: string | null; jahrRaten?: boolean }): AnkunftErgebnis {
  const aus: AnkunftErgebnis = { fristen: [], nichtPruefbar: [] };
  const dazu = (liste: AutoFrist[], teil: string) => {
    for (const f of liste) {
      const gleich = aus.fristen.find((x) => x.dueAt === f.dueAt);
      if (!gleich) { aus.fristen.push({ ...f, teil }); continue; }
      // dieselbe Frist aus zwei Wegen: fest schlägt erkannt, sonst bleibt die erste (mit ihrer Textstelle)
      if (f.fristPruefung.stand === "bestaetigt" && gleich.fristPruefung.stand !== "bestaetigt") Object.assign(gleich, { ...f, teil });
    }
  };
  const lesbar = teile.filter((t) => t.text.replace(/\s+/g, " ").trim().length >= LESBAR_AB);
  for (const t of teile) if (!lesbar.includes(t)) aus.nichtPruefbar.push(t.name);
  for (const t of lesbar) {
    const erste = erkenneFristen(t.text).find((f) => f.art === "frist" && f.datum);
    const titel = t.name === name ? name : `${t.name} (aus ${name})`;
    dazu(fristenOhneBlick(t.text, erste?.datum ? [{ dueAt: erste.datum, zitat: erste.ausschnitt }] : [], "kern", titel, optionen), t.name);
  }
  // mitgebracht: zusätzliche Lesung, gegengelesen am ersten lesbaren Teil (sonst ohne Text – dann „nur-erste“, also rot)
  const text = lesbar[0]?.text || "";
  for (const m of mitgebracht) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.dueAt)) continue;
    dazu(fristenOhneBlick(text, [{ dueAt: m.dueAt, zitat: m.zitat, vonDir: m.vonDir, title: m.title }], m.weg, name, optionen), lesbar[0]?.name || name);
  }
  return aus;
}
