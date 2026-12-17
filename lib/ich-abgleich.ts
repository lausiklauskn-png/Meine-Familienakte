// 2.28.123 (HS4/DO): „Person = du“ im Datei-Organizer. Die Akte kennt den Besitzer dieses Handys (app/handy-besitzer.ts) samt Anschrift
// aus dem Steckbrief. Der Organizer bekommt nur den Namen und seine Teile; die Anschrift bleibt in der Akte und dient nur dem Abgleich
// („steht meine Anschrift in diesem Text?“ → ja/nein). Nichts davon geht an eine KI. Ohne Importe (Probe scripts/run-ich-abgleich-tests.mjs).

export type IchPerson = { name: string; strasse?: string; plz?: string; ort?: string };
export type IchFuerRahmen = { name: string; teile: string[] };
export type IchImText = { name: boolean; anschrift: boolean };

/** klein, ohne Akzente, ß → ss, „Str.“ → „strasse“, Bindestrich/Satzzeichen → Leerzeichen, Leerzeichen zusammengefasst */
export function ichNorm(s: string): string {
  return ` ${String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss")
    .replace(/str\.(?=\s|\d|$)/g, "strasse").replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim()} `;
}

/** Namensteile ab 2 Buchstaben; Anredeteile und „von/van/de“ zählen nicht als eigener Teil. */
export function ichTeile(name: string): string[] {
  const weg = new Set(["herr", "frau", "dr", "prof", "von", "van", "de", "der", "zu"]);
  return ichNorm(name).trim().split(" ").filter((t) => t.length >= 2 && !weg.has(t))
    .map((t) => String(name).split(/[\s-]+/).find((o) => ichNorm(o).trim() === t) || t);
}

export function ichFuerRahmen(p: IchPerson | null | undefined): IchFuerRahmen | null {
  const name = String(p?.name || "").trim();
  if (!name) return null;
  const teile = ichTeile(name);
  return teile.length ? { name, teile } : null;
}

const hat = (text: string, wort: string) => !!wort.trim() && text.includes(` ${wort.trim()} `);

/** Name: alle Teile (Vor- und Nachname) stehen als ganze Wörter im Text – nur der Nachname reicht nicht (Familie, Verwandte).
 *  Anschrift: Straße mit Hausnummer, oder Postleitzahl und Ort zusammen. */
export function ichImText(p: IchPerson | null | undefined, text: string): IchImText {
  const t = ichNorm(text);
  const teile = ichTeile(String(p?.name || "")).map((x) => ichNorm(x).trim());
  const name = teile.length >= 2 ? teile.every((x) => hat(t, x)) : false;
  const strasse = ichNorm(String(p?.strasse || "")).trim();
  const mitNummer = /\d/.test(strasse) && strasse.split(" ").length >= 2;
  const plz = String(p?.plz || "").replace(/\D/g, ""), ort = ichNorm(String(p?.ort || "")).trim();
  const anschrift = (mitNummer && hat(t, strasse)) || (plz.length === 5 && !!ort && hat(t, plz) && hat(t, ort));
  return { name, anschrift };
}
