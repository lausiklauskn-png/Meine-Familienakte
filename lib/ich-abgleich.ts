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
export type PersonAbgleich = { id: string; name: string; /** weitere Schreibweisen (2.28.144) */ auchAls?: string[]; strasse?: string; plz?: string; ort?: string; geburt?: string; nummern?: string[] };
export type PersonTreffer = { id: string; name: string; treffer: string[]; sicher: boolean };
/** Gewicht je Trefferart: was nur diese eine Person hat (voller Name, Nummer, Geburtsdatum) zählt mehr als die geteilte Anschrift. */
export const TREFFER_GEWICHT: Record<string, number> = { name: 3, nummer: 3, geburtsdatum: 3, "vorname+ort": 2, "nachname+strasse": 1, "strasse+plz": 1, strasse: 1, "plz+ort": 1, "nummer-aehnlich": 1 };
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
  const weitere = p.auchAls?.length ? p.auchAls : null; // 2.28.144: steht eine andere Schreibweise da, zählt sie wie der Name
  if (weitere) { const { auchAls: _a, ...nur } = p, alle = [nur, ...weitere.map((name) => ({ ...nur, name }))].map((x) => personTreffer(x, text)); return alle.find((x) => x.includes("name")) || alle.sort((a, b) => b.length - a.length)[0]; }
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
  // 2.28.131 (HS5/Klaus 20.12.): eine Nummer im Text, die nur in einer Ziffer oder zwei vertauschten von einer Nummer des Steckbriefs abweicht –
  // „nummer-aehnlich“ (schwach, nie allein sicher): der Organizer stellt das Feld auf „bitte prüfen … Zahlendreher?“
  else if (!zahlendreherAlt()) {
    const tok = textTeile(text);
    if ((p.nummern || []).some((n) => { const d = dicht(n); return d.length >= 6 && (d.match(/\d/g) || []).length >= 5 && tok.some((t) => zahlendreher(t, d)); })) tr.push("nummer-aehnlich");
  }
  return tr;
}
const zahlendreherAlt = () => !!(globalThis as { __nummerAehnlichAlt?: boolean }).__nummerAehnlichAlt;
/** Zahlendreher (gleich wie der Organizer-Kern `zahlendreher` in lib/sortierkern/vorbild.ts): gleich lang, ≥ 6 Zeichen mit ≥ 5 Ziffern, genau eine
 *  Ziffer anders oder genau zwei benachbarte vertauscht. */
export function zahlendreher(a: string, b: string): boolean {
  a = dicht(a); b = dicht(b);
  if (a === b || a.length !== b.length || a.length < 6 || (a.match(/\d/g) || []).length < 5) return false;
  const anders = [...a].map((ch, i) => (ch !== b[i] ? i : -1)).filter((i) => i >= 0);
  if (anders.length === 1) return /\d/.test(a[anders[0]]) && /\d/.test(b[anders[0]]);
  return anders.length === 2 && anders[1] === anders[0] + 1 && a[anders[0]] === b[anders[1]] && a[anders[1]] === b[anders[0]];
}
/** Zeichenfolgen des Texts, die eine Nummer sein können: einzelne Wörter und bis zu 4 aufeinanderfolgende (Nummern mit Leerzeichen/Punkten). */
function textTeile(text: string): string[] {
  const roh = String(text || "").split(/[^A-Za-z0-9]+/).filter(Boolean), aus = new Set<string>();
  for (let i = 0; i < roh.length; i++) { let s = ""; for (let j = i; j < Math.min(roh.length, i + 4); j++) { s += roh[j].toLowerCase(); if (s.length > 30) break; aus.add(s); } }
  return [...aus];
}
/** 2.28.131: Stand der Personen (kurzer Prüfwert über Kennung, Name, Anschrift, Geburtsdatum, Nummern) – ändert er sich, ordnet der Organizer neu ein.
 *  Nur der Prüfwert verlässt die Akte, keine Angabe. */
export function personenStand(personen: ReadonlyArray<PersonAbgleich>): string {
  const roh = [...personen].sort((a, b) => a.id.localeCompare(b.id)).map((p) => [p.id, [p.name, ...(p.auchAls || [])].join("/"), p.strasse || "", p.plz || "", p.ort || "", p.geburt || "", [...(p.nummern || [])].sort().join(",")].join("|")).join("\n");
  let h = 0x811c9dc5; for (let i = 0; i < roh.length; i++) { h ^= roh.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${personen.length}-${h.toString(16).padStart(8, "0")}`;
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
export type HaushaltQuelle = { id: string; name: string; rolle?: string; geburt?: string; auchAls?: string[] };
export type HaushaltFuerRahmen = { name: string; personen: Array<{ id: string; vorname: string; name: string; anrede: string; /** 2.28.144: weitere Schreibweisen in Briefen; in Dateinamen gehört immer der Anzeigename (vorname + name) */ auchAls?: string[] }> };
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
export function haushaltFuerRahmen(quelle: ReadonlyArray<HaushaltQuelle>, heute = new Date()): HaushaltFuerRahmen {
  const personen = quelle.map((q) => {
    const teile = String(q.name || "").trim().split(/\s+/).filter(Boolean);
    if (!teile.length) return null;
    const rolle = String(q.rolle || ""), alter = alterJahre(q.geburt, heute);
    const anrede = KIND_ROLLE.test(rolle) || (alter !== null && alter < 18) ? "Kind" : FRAU_ROLLE.test(rolle) ? "Frau" : HERR_ROLLE.test(rolle) ? "Herr" : "";
    return { id: q.id, vorname: teile[0], name: teile.length > 1 ? teile[teile.length - 1] : "", anrede, ...(q.auchAls?.length ? { auchAls: q.auchAls } : {}) }; // nur ein Wort („Mara“): Vorname, damit der Organizer es verdecken kann
  }).filter((p): p is NonNullable<typeof p> => !!p);
  const zahl = new Map<string, number>(); for (const p of personen) if (p.name) zahl.set(p.name, (zahl.get(p.name) || 0) + 1);
  const name = [...zahl.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  return { name, personen };
}

// 2.28.143 (Klaus: eine Person steht mal als „Max Mustermann“, mal als „Max Peter Mustermann“ im Brief – es entstanden zwei): EIN Vergleich für alle Wege.
export type PersonGleich = { art: "gleich"; id: string } | { art: "fragen"; ids: string[] } | { art: "neu" };
const PERSON_WEG = new Set(["herr", "herrn", "frau", "fr", "hr", "familie", "fam", "dr", "prof", "dipl", "ing", "med", "jur", "phil", "mag", "von", "van", "de", "der", "den", "zu", "zum", "zur"]);
const PERSON_ZUSATZ = new Set(["sen", "senior", "jun", "junior", "jr", "sr"]);
/** Name in Vornamen, Nachname und Zusatz (sen./jun.); „Mustermann, Max“ wird gedreht, Umlaut und ae/oe/ue gelten gleich, Bindestrich = zusammen. */
export function personNameTeile(name: string): { vor: string[]; nach: string; zusatz: string } {
  let n = String(name || "").trim(); const komma = /^([^,]+),\s*([^,]+)$/.exec(n);
  if (komma && !PERSON_ZUSATZ.has(ichNorm(komma[2]).trim())) n = `${komma[2]} ${komma[1]}`;
  const teile = n.split(/[\s,]+/).map((t) => ichNorm(t).replace(/ /g, "").replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u")).filter((t) => t && !PERSON_WEG.has(t));
  const zusatz = teile.filter((t) => PERSON_ZUSATZ.has(t)).map((t) => (t[0] === "s" ? "sen" : "jun"))[0] || "", rest = teile.filter((t) => !PERSON_ZUSATZ.has(t));
  return { vor: rest.slice(0, -1), nach: rest[rest.length - 1] || "", zusatz };
}
/** Passt dieser Name aus einem Brief zu genau einer Person der Akte? Gleicher Nachname, und die Vornamen des einen stecken vollständig im anderen (auch „M.“).
 *  Anderer zweiter Vorname, sen./jun., anderes Geburtsdatum oder zwei Treffer → „fragen“ (Vater und Sohn), nie zusammenlegen. */
export function gleichePerson(name: string, personen: ReadonlyArray<{ id: string; name: string; geburt?: string | null }>, geburt?: string | null): PersonGleich {
  // 2.28.144: dieselbe Person kann mit mehreren Schreibweisen in der Liste stehen (gleiche Kennung) – sie zählt einmal
  const genau = personen.filter((p) => ichNorm(p.name) === ichNorm(name) && ichNorm(name).trim()).filter((p, i, l) => l.findIndex((x) => x.id === p.id) === i);
  if ((globalThis as { __personGleichAlt?: boolean }).__personGleichAlt) return genau.length ? { art: "gleich", id: genau[0].id } : { art: "neu" };
  const anders = (p: { geburt?: string | null }) => !!geburt && !!p.geburt && geburt.slice(0, 10) !== p.geburt.slice(0, 10);
  if (genau.length === 1 && !anders(genau[0])) return { art: "gleich", id: genau[0].id };
  const a = personNameTeile(name); if (!a.nach || !a.vor.length) return genau.length ? { art: "fragen", ids: genau.map((p) => p.id) } : { art: "neu" };
  const gleich: string[] = [], fragen: string[] = [];
  const passt = (x: string, y: string) => x === y || (x.length === 1 && y.startsWith(x)) || (y.length === 1 && x.startsWith(y));
  for (const p of personen) {
    const b = personNameTeile(p.name); if (b.nach !== a.nach || !b.vor.length || !passt(a.vor[0], b.vor[0])) continue;
    const [kurz, lang] = a.vor.length <= b.vor.length ? [a.vor, b.vor] : [b.vor, a.vor]; let i = 0; for (const v of lang) if (i < kurz.length && passt(kurz[i], v)) i++;
    (i === kurz.length && a.zusatz === b.zusatz && !anders(p) ? gleich : fragen).push(p.id);
  }
  const ja = [...new Set(gleich)], offen = [...new Set(fragen)].filter((id) => !ja.includes(id));
  if (ja.length === 1 && !offen.length) return { art: "gleich", id: ja[0] };
  return ja.length || offen.length ? { art: "fragen", ids: [...ja, ...offen] } : { art: "neu" };
}
