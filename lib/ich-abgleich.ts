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

// 2.28.128 (HS5/Klaus 19.12.): „Person“ für ALLE Personen der Akte – mit allen Angaben des Steckbriefs. Schon Teile reichen als Beleg
// (Nachname + Straße, Straße + PLZ, Vorname + Ort, Geburtsdatum, Nummer aus dem Steckbrief). Der Organizer bekommt nur Kennung, Name und
// die ARTEN der Treffer; Anschrift, Geburtsdatum und Nummern verlassen die Akte nie.
export type PersonAbgleich = { id: string; name: string; strasse?: string; plz?: string; ort?: string; geburt?: string; nummern?: string[] };
export type PersonTreffer = { id: string; name: string; treffer: string[]; sicher: boolean };
/** Gewicht je Trefferart: was nur diese eine Person hat (voller Name, Nummer, Geburtsdatum) zählt mehr als die geteilte Anschrift. */
export const TREFFER_GEWICHT: Record<string, number> = { name: 3, nummer: 3, geburtsdatum: 3, "vorname+ort": 2, "nachname+strasse": 1, "strasse+plz": 1, strasse: 1, "plz+ort": 1 };
const STARK = new Set(["name", "nummer", "geburtsdatum"]);
const dicht = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
/** Datum „JJJJ-MM-TT“ in den üblichen Schreibweisen im Text (24.02.1997, 24.2.1997, 24.02.97). */
function datumImText(iso: string | undefined, text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "")); if (!m) return false;
  const [, j, mo, t] = m, ti = String(+t), moi = String(+mo);
  const formen = [`${t}.${mo}.${j}`, `${ti}.${moi}.${j}`, `${t}.${mo}.${j.slice(2)}`, `${ti}.${moi}.${j.slice(2)}`];
  const roh = String(text || "").replace(/\s+/g, "");
  return formen.some((f) => new RegExp(`(?<![\\d.])${f.replace(/\./g, "\\.")}(?![\\d])`).test(roh));
}
/** Welche Angaben der Person stehen im Text? (nur die Arten, nie die Werte) */
export function personTreffer(p: PersonAbgleich, text: string): string[] {
  const t = ichNorm(text), tr: string[] = [];
  const teile = ichTeile(String(p.name || "")).map((x) => ichNorm(x).trim()).filter(Boolean);
  const vor = teile[0] || "", nach = teile.length >= 2 ? teile[teile.length - 1] : "";
  const name = teile.length >= 2 && teile.every((x) => hat(t, x));
  if (name) tr.push("name");
  const strasse = ichNorm(String(p.strasse || "")).trim(), mitNr = /\d/.test(strasse) && strasse.split(" ").length >= 2, str = mitNr && hat(t, strasse);
  const plz = String(p.plz || "").replace(/\D/g, ""), ort = ichNorm(String(p.ort || "")).trim(), plzOrt = plz.length === 5 && !!ort && hat(t, plz) && hat(t, ort);
  if (str && nach && !name && hat(t, nach)) tr.push("nachname+strasse");
  if (str && plzOrt) tr.push("strasse+plz"); else if (str) tr.push("strasse"); else if (plzOrt) tr.push("plz+ort");
  if (!name && vor && ort && hat(t, vor) && hat(t, ort)) tr.push("vorname+ort");
  if (datumImText(p.geburt, text)) tr.push("geburtsdatum");
  const td = dicht(text);
  if ((p.nummern || []).some((n) => { const d = dicht(n); return d.length >= 5 && /\d/.test(d) && td.includes(d); })) tr.push("nummer");
  return tr;
}
/** Die Person der Akte, um die es im Text geht: die mit den meisten (gewichteten) Treffern; Gleichstand → null (dann fragt der Organizer).
 *  sicher = ein starker Treffer (Name, Nummer, Geburtsdatum) oder mehrere schwache zusammen; ein einzelner schwacher = Vorschlag. */
export function personImText(personen: ReadonlyArray<PersonAbgleich>, text: string): PersonTreffer | null {
  const liste = personen.map((p) => { const treffer = personTreffer(p, text); return { p, treffer, punkte: treffer.reduce((s, a) => s + (TREFFER_GEWICHT[a] || 1), 0) }; })
    .filter((x) => x.treffer.length).sort((a, b) => b.punkte - a.punkte);
  if (!liste.length || (liste[1] && liste[1].punkte === liste[0].punkte)) return null;
  const { p, treffer } = liste[0];
  return { id: p.id, name: p.name, treffer, sicher: treffer.some((a) => STARK.has(a)) || treffer.length >= 2 };
}

/** 2.28.128 (HS5 19.12.): Haushalt für den Organizer – alle Personen nur mit Kennung, Vorname, Nachname, Anrede/Rolle. Keine Anschrift, keine Nummern. */
export type HaushaltQuelle = { id: string; name: string; rolle?: string; geburt?: string };
export type HaushaltFuerRahmen = { name: string; personen: Array<{ id: string; vorname: string; name: string; anrede: string }> };
const KIND_ROLLE = /\b(?:kind|sohn|tochter|enkel(?:in)?|pflegekind|baby)\b/i;
const FRAU_ROLLE = /\b(?:mutter|mama|ehefrau|frau|partnerin|oma|gro(?:ß|ss)mutter|schwester|tante|lebensgef[äa]hrtin)\b/i;
const HERR_ROLLE = /\b(?:vater|papa|ehemann|mann|partner|opa|gro(?:ß|ss)vater|bruder|onkel|lebensgef[äa]hrte)\b/i;
function alterJahre(geburt: string | undefined, heute: Date): number | null {
  const m = String(geburt || "").match(/^(\d{4})-(\d{2})-(\d{2})/) || String(geburt || "").match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!m) return null;
  const [j, mo, t] = m[1].length === 4 ? [+m[1], +m[2], +m[3]] : [+m[3], +m[2], +m[1]];
  let a = heute.getFullYear() - j; if (heute.getMonth() + 1 < mo || (heute.getMonth() + 1 === mo && heute.getDate() < t)) a--;
  return a;
}
export function haushaltFuerRahmen(quelle: ReadonlyArray<HaushaltQuelle>, heute = new Date()): HaushaltFuerRahmen | null {
  const personen = quelle.map((q) => {
    const teile = String(q.name || "").trim().split(/\s+/).filter(Boolean);
    if (teile.length < 2) return null;
    const rolle = String(q.rolle || ""), alter = alterJahre(q.geburt, heute);
    const anrede = KIND_ROLLE.test(rolle) || (alter !== null && alter < 18) ? "Kind" : FRAU_ROLLE.test(rolle) ? "Frau" : HERR_ROLLE.test(rolle) ? "Herr" : "";
    return { id: q.id, vorname: teile[0], name: teile[teile.length - 1], anrede };
  }).filter((p): p is { id: string; vorname: string; name: string; anrede: string } => !!p);
  if (!personen.length) return null;
  const zahl = new Map<string, number>(); for (const p of personen) zahl.set(p.name, (zahl.get(p.name) || 0) + 1);
  const name = [...zahl.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return { name, personen };
}
