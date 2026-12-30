// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/frage.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Fragen ans Portemonnaie (0.9.83, Klaus 30.12.2026: „wie viel Geld habe ich ausgegeben für … Autofahren … wie viel kosten mich Verträge und Versicherungen? Dieses Jahr. Oder 2025 … nicht nur rein für
 *  Lebensmittel, sondern für Gemüse“). Rein: ohne Tresor, ohne Oberfläche, ohne Netz, ohne Sprachmodell. Aus der Frage werden Zeitraum und Themen, aus den Buchungen die Summe und genau das, was gezählt wurde.
 *  Gezählt wird nur, was ein Wort, ein Fach oder eine Warengruppe sicher trifft. Was nur ähnlich klingt („Milchschokolade“ bei „Milch“), steht als `vielleicht` daneben und zählt nie still mit. */
import { warengruppe } from "../../klone/rezeptbuch/kern/modell/einkauf.mjs";
import { artikelName, artikelRest, type Artikel } from "./artikel.ts";
import { fachZiel, letzterTag, monatPlus, monatVon, tagIm, tagPlus, type Buchung, type Fach } from "./rechnen.ts";

export type Zeitraum = { von: string; bis: string; name: string };
export type Thema = { name: string; fach?: string; muster?: RegExp; /** passt vielleicht, zählt nie von selbst */ vage?: RegExp; gruppe?: string; nur?: RegExp; nicht?: RegExp; worte?: string[] };
export type Gefragt = { zeit: Zeitraum; /** in der Frage stand kein Zeitraum */ ohneZeit: boolean; /** von einer Zeit oder Zahl war die Rede, verstanden wurde sie nicht: keine Summe, erst den Zeitraum wählen lassen */ unklar: boolean; rein: boolean; themen: Thema[]; ohne: Thema[]; /** „bei Edeka“ */ bei: string[]; name: string };
type Quelle = Buchung & { artikel?: Artikel[] };
export type Posten = { buchung: string; /** wievielter Artikel; fehlt, wenn die ganze Buchung zählt */ nr?: number; am: string; name: string; laden: string; cent: number; geschaetzt?: boolean };
export type Gruppe = { name: string; cent: number; posten: Posten[] };
export type Antwort = { cent: number; n: number; gruppen: Gruppe[]; /** davon aus „Regelmäßig“ gerechnet */ geschaetzt: number; /** im Schnitt je Monat, ab zwei Monaten */ imMonat: number | null;
  /** klingt ähnlich, zählt nicht */ vielleicht: Gruppe[]; /** übrige Namen, für die Suche nach Bedeutung */ uebrig: Gruppe[]; /** Lebensmittel, bei denen nicht steht, was gekauft wurde */ ohneArtikel: number; /** dazu wieder hereingekommen */ zurueck: number };

const MONATE = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
const MONAT_NAME = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const ZAHL: Record<string, number> = { ein: 1, einen: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };
const M = MONATE.join("|"), LETZT = "(?:letzte[nrsm]?|vorige[nrsm]?|vergangene[nrsm]?)", DIES = "(?:diese[nrsm]?|laufende[nrsm]?|aktuelle[nrsm]?)";
const klein = (t: string) => t.toLocaleLowerCase("de").normalize("NFC").replace(/[„“”"!?;:]/g, " ").replace(/\.(?!\d)/g, " ").replace(/\s+/g, " ").trim();
const monatsName = (m: string) => `${MONAT_NAME[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const jahr = (j: number | string): Zeitraum => ({ von: `${j}-01-01`, bis: `${j}-12-31`, name: String(j) });
const monat = (m: string): Zeitraum => ({ von: `${m}-01`, bis: letzterTag(m), name: monatsName(m) });
const wochentag = (tag: string) => (new Date(`${tag}T12:00:00Z`).getUTCDay() + 6) % 7;
const datum = (t: string) => `${Number(t.slice(8))}.${Number(t.slice(5, 7))}.${t.slice(0, 4)}`;
export const ALLES: Zeitraum = { von: "0000-01-01", bis: "9999-12-31", name: "Alles" };
/** Die vier Zeiträume zum Antippen unter der Antwort. */
export const zeitWahl = (heute: string): Array<Zeitraum & { knopf: string }> => { const j = Number(heute.slice(0, 4)); return [{ ...monat(monatVon(heute)), knopf: MONAT_NAME[Number(heute.slice(5, 7)) - 1] }, { ...jahr(j), knopf: String(j) }, { ...jahr(j - 1), knopf: String(j - 1) }, { ...ALLES, knopf: "Alles" }]; };

type Punkt = Zeitraum & { /** das Jahr stand dabei */ fest: boolean; /** dasselbe in einem anderen Jahr */ in?: (j: number) => Punkt | null };
/** Was nach Zeit aussieht. Bleibt davon etwas übrig, hat die App den Zeitraum nicht ganz verstanden – dann nennt sie keine Summe. */
const ZEITWORT = new RegExp(`(?<![\\p{L}\\d&])(?:tage?[ns]?|wochen?|wochenenden?|monate?[ns]?|monats|quartale?[ns]?|halbjahre?[ns]?|vierteljahre?[ns]?|halbe[nsmr]? jahre?s?|jahre?[ns]?|jahrzehnte?n?|heute|gestern|vorgestern|morgen|übermorgen|(?:mon|diens|donners|frei|sams|sonn)tage?n?s?|mittwochs?|sonnabends?|${M}|feb|mrz|apr|jun|jul|aug|sept?|okt|nov|dez|(?:vor)?letzte[nrsm]?|vorige[nrsm]?|vergangene[nrsm]?|nächste[nrsm]?|kommende[nrsm]?|vor|seit(?:dem)?|bis|ab|zwischen|nach (?=de[mnr] )|anfang|ende|mitte|jahres(?:anfang|beginn|ende|wechsel)|neulich|kürzlich|zuletzt|früher|damals|während|zeitraums?|in der zeit)(?![\\p{L}\\d&])`, "gu"), ANLASS = /(?<!\p{L})(?:frühling|frühjahr|sommer|herbst|winter|weihnachten|ostern|pfingsten|silvester|neujahr|fasching|karneval|advents?|adventszeit|\p{L}*ferien|(?:sommer|winter|urlaubs|weihnachts|oster|fasten)zeit|saison|feiertage?n?|jan)(?!\p{L})/u, ZAHLWORT = /(?<![\p{L}\d&,.])\d[\d.,/-]*(?![\p{L}\d&.,/-]| ?%)/gu;
/** Verschrieben oder verhört („Febuar“, „Jannuar“, „letze“): genau ein Buchstabe fehlt, ist zu viel, falsch oder vertauscht, der erste stimmt. */
const einFehler = (a: string, b: string): boolean => { if (a === b || a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)); };
const LANGE_MONATE = MONATE.filter((m) => m.length > 4), ZEITNAH = ["letzte", "letzten", "letztes", "letzter", "letztem", "vorletzte", "vorletzten", "quartal", "halbjahr", "vierteljahr", "gestern", "vorgestern", "monate", "monaten", "wochen", "weihnachten"], KEIN_MONAT = new Set(["jaguar"]);
const NTE: Record<string, number> = { erste: 1, zweite: 2, dritte: 3, vierte: 4 };
const tageIn = (m: string) => Number(letzterTag(m).slice(8)), voll = (j: string) => (j.length === 2 ? `20${j}` : j), zwei = (n: number | string) => String(n).padStart(2, "0");

/** Zeitraum aus der Frage nehmen; zurück kommt auch die Frage ohne ihn. Ohne Jahr gilt das jüngste, das nicht in der Zukunft liegt. `unklar`: es steht etwas von einer Zeit oder eine Zahl da, die nicht verstanden wurde. */
export function zeitLesen(frage: string, heute: string): { zeit: Zeitraum | null; rest: string; unklar: boolean } {
  const j = Number(heute.slice(0, 4)), jetzt = monatVon(heute), punkte: Punkt[] = []; let unklar = false;
  const fest = (z: Zeitraum): Punkt => ({ ...z, fest: true }), marke = (p: Punkt | null, alt: string) => (p ? ` ⟦${punkte.push(p) - 1}⟧ ` : alt);
  /** Ein Stück des Jahres, das ohne Jahresangabe dasteht */
  const stueck = (bau: (j: number) => Zeitraum | null, jahr_?: string): Punkt | null => { const in_ = (y: number): Punkt | null => { const z = bau(y); return z && { ...z, fest: false, in: in_ }; }; if (jahr_) { const z = bau(Number(voll(jahr_))); return z && fest(z); } const z = in_(j); return !z || z.von <= heute ? z : in_(j - 1); };
  const monatIn = (name: string) => (y: number) => monat(`${y}-${zwei(MONATE.findIndex((x) => x.startsWith(name.replace("mrz", "mär").slice(0, 3))) + 1)}`), teilIn = (n: number, laenge: number, wort: string) => (y: number): Zeitraum => ({ von: `${y}-${zwei((n - 1) * laenge + 1)}-01`, bis: letzterTag(`${y}-${zwei(n * laenge)}`), name: `${n}. ${wort} ${y}` });
  const tagEin = (d: string, m: string) => (y: number): Zeitraum | null => { const mm = `${y}-${zwei(m)}`; if (+m < 1 || +m > 12 || +d < 1 || +d > tageIn(mm)) return null; const t = `${mm}-${zwei(d)}`; return { von: t, bis: t, name: datum(t) }; };
  const nr = (name: string) => String(MONATE.findIndex((x) => x.startsWith(name.replace("mrz", "mär").slice(0, 3))) + 1), spanneEin = (a: string, b: string, m: string) => (y: number): Zeitraum | null => { const v = tagEin(a, m)(y), n = tagEin(b, m)(y); return v && n && v.von <= n.von ? { von: v.von, bis: n.von, name: `${v.name} bis ${n.name}` } : null; };
  const teilVor = (n: number, laenge: number, wort: string): Punkt => { const m = monatPlus(jetzt, -laenge * n), y = Number(m.slice(0, 4)); return fest(teilIn(Math.ceil(Number(m.slice(5)) / laenge), laenge, wort)(y)); };
  const zurueck = (n: number, w: string): Punkt => { const von = w === "t" ? tagPlus(heute, 1 - n) : w === "w" ? tagPlus(heute, 1 - 7 * n) : tagPlus(tagIm(monatPlus(jetzt, -(w === "m" ? n : 12 * n)), Number(heute.slice(8))), 1); return fest({ von, bis: heute, name: `seit ${datum(von)}` }); };
  const wocheVor = (n: number, name: string): Punkt => { const v = tagPlus(heute, -wochentag(heute) - 7 * n); return fest({ von: v, bis: tagPlus(v, 6), name }); }, tagVor = (n: number, name: string): Punkt => fest({ von: tagPlus(heute, -n), bis: tagPlus(heute, -n), name });
  const MK = `${M}|feb|mrz|apr|okt|nov|dez|sept`, MJ = `${MK}|jan|jun|jul|aug|sep`, J = "(?: (?:des jahres |von |im jahr |in )?(20\\d\\d))", NACH = "[nrsm]?", VOR = (w: string) => (/^vorl/.test(w) ? 2 : 1), N = `(\\d{1,3}|${Object.keys(ZAHL).join("|")}|einem|einer|beiden)`, n = (x: string) => Number(x) || ZAHL[x] || (x === "beiden" ? 2 : 1);
  let t = ` ${klein(frage).replace(/[⟦⟧]/g, " ").replace(/[–—]/g, "-").replace(/(?<!\d)(20\d\d)-(\d\d)-(\d\d)(?!\d)/g, "$3.$2.$1").replace(/(?<=\d)-(?=\d)|(?<=\d\.?) ?- ?(?=\d)/g, " bis ").replace(/[(),]/g, (x, i, s) => (x === "," && /\d/.test(s[i - 1] || "") && /\d/.test(s[i + 1] || "") ? x : x === "," ? " , " : " ")).replace(/\s+/g, " ")} `;
  t = t.replace(/(?<= )\p{L}{5,}(?= )/gu, (w) => (KEIN_MONAT.has(w) ? w : LANGE_MONATE.find((m) => einFehler(w, m)) || w)).replace(/ m(?:ae|e)rz /g, " märz ").replace(/ (vor)?letz(?:e|et|t)([nrsm]?)(?= )/g, " $1letzte$2");
  const nimm = (muster: string | RegExp, bau: (x: RegExpMatchArray) => Punkt | null) => { const r = new RegExp(typeof muster === "string" ? `(?<= )(?:${muster})(?= )` : muster.source, "gu"); t = t.replace(r, (...x) => marke(bau(x as unknown as RegExpMatchArray), x[0])); };
  // Jahre in Worten werden Zahlen, damit „März letzten Jahres“ und „letztes Jahr im März“ dasselbe sind
  t = t.replace(new RegExp(`(?<= )(${DIES}|(?:vor)?${LETZT}|vorletzte[nrsm]?|nächste[nrsm]?|kommende[nrsm]?) (jahr(?:es|e)?)(?= )`, "gu"), (_, w: string) => String(/^(?:vorletzt|vorvorig|vorvergangen)/.test(w) ? j - 2 : /^(?:n|k)/.test(w) ? j + 1 : new RegExp(`^${DIES}$`, "u").test(w) ? j : j - 1)).replace(/ heuer /g, ` ${j} `)
    .replace(/(?<= )(?:seit |ab |von )?(?:jahresanfang|jahresbeginn|neujahr|anfang des jahres|beginn des jahres)(?= )/g, (x) => (/^(?:seit|ab|von)/.test(x) ? `seit 1.1.${j}` : x)).replace(/ (bis) (?:jetzt|heute) /g, " bis heute ")
    .replace(new RegExp(`(?<= )(?:jahr |jahre )?(20\\d\\d) (?:im |in |das |der )?((?:${MJ})|(?:erste|zweite|dritte|vierte|[1-4])${NACH} (?:quartal|halbjahr)s?|q[1-4])(?= (?!20\\d\\d))`, "gu"), "$2 $1");
  nimm(`(\\d{1,2}) (?:bis|und) (?:zum |dem )?(\\d{1,2}) (${MJ})${J}?`, (x) => stueck(spanneEin(x[1], x[2], nr(x[3])), x[4])); nimm("(\\d{1,2})\\.? (?:bis|und) (?:zum |dem )?(\\d{1,2})\\.(\\d{1,2})(?:\\.(20\\d\\d|\\d\\d))?", (x) => stueck(spanneEin(x[1], x[2], x[3]), x[4]));
  nimm("(\\d{1,2})\\.(\\d{1,2})\\.(20\\d\\d|\\d\\d)", (x) => stueck(tagEin(x[1], x[2]), x[3])); nimm(`(\\d{1,2})\\.(\\d{1,2})${J}?`, (x) => stueck(tagEin(x[1], x[2]), x[3])); nimm(`(\\d{1,2}) (${MJ})${J}?`, (x) => stueck(tagEin(x[1], nr(x[2])), x[3]));
  nimm("(\\d{1,2})[/.](20\\d\\d)", (x) => (+x[1] >= 1 && +x[1] <= 12 ? fest(monat(`${x[2]}-${zwei(x[1])}`)) : null));
  nimm(`(erste|zweite|dritte|vierte|[1-4])${NACH} quartale?s?${J}?`, (x) => stueck(teilIn(NTE[x[1]] || +x[1], 3, "Quartal"), x[2])); nimm("q([1-4])(?:[/ ](20\\d\\d))?", (x) => stueck(teilIn(+x[1], 3, "Quartal"), x[2])); nimm(`(erste|zweite|[12])${NACH} halbjahre?s?${J}?`, (x) => stueck(teilIn(NTE[x[1]] || +x[1], 6, "Halbjahr"), x[2]));
  nimm(`(${LETZT}|vorletzte[nrsm]?) quartale?s?`, (x) => teilVor(VOR(x[1]), 3, "Quartal")); nimm(`${DIES} quartale?s?`, () => teilVor(0, 3, "Quartal")); nimm(`(${LETZT}|vorletzte[nrsm]?) halbjahre?s?`, (x) => teilVor(VOR(x[1]), 6, "Halbjahr")); nimm(`${DIES} halbjahre?s?`, () => teilVor(0, 6, "Halbjahr"));
  nimm(`(?:(?:seit|während|über) )?(?:de[nmr] |die |das )?${LETZT} ${N} (tage?n?|wochen?|monate?n?|jahre?n?)`, (x) => zurueck(n(x[1]), x[2][0])); nimm(`(?:seit) (?:de[nmr] )?${N} (tage?n?|wochen?|monate?n?|jahre?n?)`, (x) => zurueck(n(x[1]), x[2][0])); nimm(`(?:(?:seit|während|über) )?(?:de[nmr] |das |einem )?(?:${LETZT} )?halbe[nsm]? jahr(?:es)?`, (x) => (/seit|letzt|vorig|vergangen/.test(x[0]) ? zurueck(6, "m") : null));
  nimm(`(${LETZT}|vorletzte[nrsm]?) monat(?:s|es)?`, (x) => fest(monat(monatPlus(jetzt, -VOR(x[1]))))); nimm(`${DIES} monat(?:s|es)?`, () => fest(monat(jetzt))); nimm(`(?:nächste|kommende)[nrsm]? monat(?:s|es)?`, () => fest(monat(monatPlus(jetzt, 1))));
  nimm(`(${LETZT}|vorletzte[nrsm]?) woche`, (x) => wocheVor(VOR(x[1]), VOR(x[1]) === 1 ? "letzte Woche" : "vorletzte Woche")); nimm(`${DIES} woche`, () => wocheVor(0, "diese Woche")); nimm("heute", () => tagVor(0, "heute")); nimm("gestern", () => tagVor(1, "gestern")); nimm("vorgestern", () => tagVor(2, "vorgestern"));
  nimm(`(?:monat )?(${MJ})${J}`, (x) => fest(monatIn(x[1])(Number(x[2])))); nimm(`(?:monat )?(${MK})`, (x) => stueck(monatIn(x[1]))); nimm("(?:jahre?n? |jahres )?(20\\d\\d)/(20\\d\\d|\\d\\d)", (x) => (Number(voll(x[2])) === Number(x[1]) + 1 ? fest({ von: `${x[1]}-01-01`, bis: `${voll(x[2])}-12-31`, name: `${x[1]} und ${voll(x[2])}` }) : null)); nimm("(?:jahre?n? |jahres )?(20\\d\\d)", (x) => fest(jahr(x[1])));
  // Verbindungen: von … bis, seit, vor, nach, Aufzählung
  const P = "⟦(\\d+)⟧", ART = "(?:de[mnr] |zum |zur |einschließlich |anfang (?=⟦)|(?:monat|jahr) )*", fuege = (muster: string, bau: (x: string[]) => Punkt | null) => { t = t.replace(new RegExp(`(?<= )(?:${muster})(?= )`, "gu"), (...x) => { const p = bau(x as string[]); if (!p) unklar = true; return p ? ` ⟦${punkte.push(p) - 1}⟧ ` : " "; }).replace(/\s+/g, " "); };
  t = t.replace(/\s+/g, " "); const setz = (a: Punkt, b: Punkt): [Punkt, Punkt] | null => { let v = a, h = b; if (!a.fest && a.in) { v = a.in(Number(b.von.slice(0, 4))) || a; if (v.von > b.bis) v = a.in(Number(b.von.slice(0, 4)) - 1) || a; } else if (!b.fest && b.in) { h = b.in(Number(a.von.slice(0, 4))) || b; if (h.bis < a.von) h = b.in(Number(a.von.slice(0, 4)) + 1) || b; } return v.von <= h.bis ? [v, h] : null; };
  const spanne = (x: string[]) => { const r = setz(punkte[+x[1]], punkte[+x[2]]); return r && fest({ von: r[0].von, bis: r[1].bis, name: r[1].name === "heute" ? `seit ${r[0].name}` : `${r[0].name} bis ${r[1].name}` }); };
  fuege(`(?:zwischen) ${ART}${P} und ${ART}${P}`, spanne); fuege(`(?:(?:von|vom|seit|ab|zwischen) )?${ART}${P} bis (?:ende )?${ART}${P}`, spanne);
  fuege(`(?:seit|ab) ${ART}${P}`, (x) => { const p = punkte[+x[1]]; return p.von <= heute ? fest({ von: p.von, bis: p.bis > heute && p.von > heute ? p.bis : heute, name: `seit ${p.name}` }) : null; });
  const davor = (p: Punkt, bis: string, wort: string) => { const von = p.fest ? ALLES.von : `${bis.slice(0, 4)}-01-01`; return von <= bis ? fest({ von, bis, name: p.fest ? `${wort} ${p.name}` : `${datum(von)} bis ${datum(bis)}` }) : null; };
  fuege(`bis ⟦(\\d+)⟧`, (x) => { const p = punkte[+x[1]]; return p.name === "heute" ? fest({ von: `${j}-01-01`, bis: heute, name: `${datum(`${j}-01-01`)} bis heute` }) : davor(p, p.bis, "bis"); }); fuege(`bis (?:ende )?${ART}${P}`, (x) => davor(punkte[+x[1]], punkte[+x[1]].bis, "bis")); fuege(`vor ${ART}${P}`, (x) => davor(punkte[+x[1]], tagPlus(punkte[+x[1]].von, -1), "vor")); fuege(`nach ${ART}${P}`, (x) => { const p = punkte[+x[1]], von = tagPlus(p.bis, 1); return von <= heute ? fest({ von, bis: heute, name: `nach ${p.name}` }) : null; });
  // „nur 2025, nicht 2026“: was ausgeschlossen ist, zählt nicht mit. Liegt es mitten im Zeitraum, lässt sich das nicht als ein Stück sagen – dann wird gefragt.
  const raus: Punkt[] = []; t = t.replace(new RegExp(`(?<= )(?:aber |und |, )*(?:nicht(?: mehr)?|ohne|außer|ausser|ausgenommen|statt|anstatt) (?:(?:im|in|für|aus|von) )?${ART}(⟦\\d+⟧(?: (?:und|oder|,|bis) ⟦\\d+⟧)*)(?= )`, "gu"), (_, l: string) => { for (const x of l.matchAll(/\d+/g)) raus.push(punkte[+x[0]]); return " "; }).replace(/ sondern /g, " ").replace(/\s+/g, " ");
  // Mehrere Angaben gelten nur zusammen, wenn sie lückenlos aneinander liegen („2024 und 2025“)
  const da = [...t.matchAll(/⟦(\d+)⟧/g)].map((x) => punkte[+x[1]]); let zeit: Zeitraum | null = null;
  if (da.length) { for (let i = da.length - 2; i >= 0; i--) if (!da[i].fest && da[i].in && da[i + 1].bis.slice(0, 4) !== da[i].bis.slice(0, 4)) da[i] = da[i].in!(Number(da[i + 1].von.slice(0, 4))) || da[i];
    const l = [...da].sort((a, b) => a.von.localeCompare(b.von) || a.bis.localeCompare(b.bis)); let bis = l[0].bis; for (const p of l.slice(1)) { if (p.von !== tagPlus(bis, 1) && !(p.von === l[0].von && p.bis === bis)) unklar = true; if (p.bis > bis) bis = p.bis; }
    zeit = l.length === 1 || bis === l[0].bis ? l[0] : { von: l[0].von, bis, name: `${l[0].name} bis ${l[l.length - 1].name}` }; }
  if (raus.length && (!zeit || raus.some((p) => !p.fest || (p.von <= zeit!.bis && p.bis >= zeit!.von)))) unklar = true;
  t = t.replace(/⟦\d+⟧(?: (?:und|oder|sowie|,|&|\/) (?=⟦))?/g, " ").replace(/\s+/g, " ");
  if (!zeit) { const a = / (?:insgesamt|überhaupt|jemals|schon immer|seit (?:immer|beginn|anfang)|alles zusammen) /; if (a.test(t)) { zeit = ALLES; t = t.replace(a, " "); } }
  // Rest: „im Monat“, „pro Jahr“ fragt nach dem Schnitt, das ist kein Zeitraum
  t = t.replace(/(?<= )(?:pro|je|im|jede[nrsm]?|am|in der) (?:tag|woche|monat|jahr)(?= )/g, " ").replace(/ bis(?:her| jetzt) /g, " ").replace(/\s+/g, " ");
  const uebrig = t.replace(ZEITWORT, " ").replace(ZAHLWORT, " "); if (uebrig !== t || ANLASS.test(t) || t.split(" ").some((w) => w.length > 4 && ZEITNAH.some((z) => einFehler(w, z)))) unklar = true;
  return { zeit: unklar || !zeit ? null : { von: zeit.von, bis: zeit.bis, name: zeit.name }, rest: uebrig.replace(/\s+/g, " ").trim(), unklar };
}

/** Umlaute zählen wie ihr Grundlaut: „Aepfel“, „Äpfel“ und „Apfel“ treffen sich. */
const grund = (t: string) => t.toLocaleLowerCase("de").normalize("NFC").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
const worteVon = (t: string) => grund(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const stamm = (w: string) => (w.length >= 7 ? w.replace(/(?:en|er|es|n|e|s)$/, "") : w.length >= 5 ? w.replace(/(?:n|e|s)$/, "") : w);

/* Woran man ein Thema erkennt. `an` steht in der Frage, `muster` im Text der Buchung oder auf dem Bon. Ein Thema mit `fach` ist das ganze Fach, dieselbe Zahl wie unter „Wofür“. */
const THEMEN: Array<{ name: string; an: RegExp; fach?: string; muster?: RegExp; /** passt vielleicht, zählt nie von selbst */ vage?: RegExp; gruppe?: string; nur?: RegExp; nicht?: RegExp }> = [
  { name: "Reparaturen", an: /^(?:auto)?reparatur|^reparier|^werkstatt|^instandsetz/, muster: /reparatur|reparier|werkstatt|instandsetz|inspektion|ersatzteil|autoteile|reifen(?:service|dienst|wechsel|handel)|kundendienst|schl(?:ü|ue)sseldienst|klempner|elektriker|handwerk/ },
  { name: "Tanken", an: /^tank(?:en|stelle|f(?:ü|u)ll|rechn|$)|^benzin|^sprit|^diesel|^kraftstoff|^super(?:benzin|plus)/, vage: /\btank|\bjet\b|diesel/, muster: /tankstell|\bgetankt|\btank(?:en|ung|karte|rechnung|beleg|quittung)?\b(?! ?(?:top|shop|store|mode))(?<!media tank)|benzin|\bdiesel(?!.*(?:jeans|mode|fashion|store|shop))|kraftstoff|super ?e(?:5|10)|\baral\b|\bshell\b|\besso\b|\bjet(?= (?:tank|station|dankt|\d)|\s*$)|totalenergies|\bhem\b|\bavia\b|\bagip\b|\borlen\b|star tank/ },
  { name: "Versicherungen", an: /versicherung|versicherer|^haftpflicht|^hausrat|^kasko/, muster: /versicher|haftpflicht|hausrat|kasko|rechtsschutz|\b(?:allianz|huk(?:24)?|ergo|axa|devk|lvm|vgh|debeka|signal iduna|generali|gothaer|provinzial|cosmos(?:direkt)?|hansemerkur|barmenia|w(?:ü|ue)rttembergische|r\+v|n(?:ü|ue)rnberger|zurich|concordia|alte leipziger|continentale)\b/ },
  { name: "Strom", an: /^strom|^elektrizit/, muster: /\bstrom|elektrizit/ }, { name: "Gas", an: /^(?:erd)?gas(?:$|k|r|a|v)/, muster: /\b(?:erd)?gas\b|gasabschlag|gasversorg/ }, { name: "Wasser", an: /^(?:trink|ab)?wasser(?:$|k|g|r|a|v)/, muster: /wasserwerk|\b(?:ab|trink)?wasser(?:abschlag|geb(?:ü|ue)hr|verband|rechnung)?\b/ },
  { name: "Heizung", an: /^heiz|^w(?:ä|a)rme/, muster: /heiz(?:ung|(?:ö|oe)l|kosten)|fernw(?:ä|ae)rme|\bpellets?\b|brennholz|\b(?:erd)?gas\b/ }, { name: "Miete", an: /^(?:kalt|warm)?miet/, muster: /\b(?:kalt|warm)?miete|vermiet|hausverwaltung|wohnungsbau/ },
  { name: "Handy, Telefon, Internet", an: /^handy|^telefon|^internet|^mobilfunk|^dsl$|^smartphone/, muster: /telekom|vodafone|telef[oó]n|\bo2\b|1&1|congstar|freenet|mobilfunk|\bhandy|internet|\bdsl\b|aldi talk|klarmobil|drillisch/ },
  { name: "Abos", an: /^abo(?:$|s|n)|^streaming|^mitgliedschaft/, muster: /\babo(?:nnement|gebühr)?s?\b|netflix|spotify|disney|amazon prime|prime video|\bdazn\b|\bsky\b|youtube premium|apple\.com|icloud|google one|mitgliedsbeitrag|vereinsbeitrag|fitness/ },
  { name: "Rundfunk", an: /^rundfunk|^gez$|^fernsehgeb/, muster: /rundfunk|beitragsservice|\bgez\b/ }, { name: "Parken", an: /^park(?:en|platz|haus|geb|schein|$)/, muster: /parkhaus|parken|parkplatz|parkgeb|parkschein|\bpark ?ticket/ },
  { name: "Bahn und Bus", an: /^bahn|^zug(?:$|f|t)|^bus(?:$|f|t)|^nahverkehr|^ticket|^(?:ö|o)pnv|^fahrkarte|^deutschlandticket/, muster: /deutsche bahn|db vertrieb|\bbahn\b|fahrkarte|nahverkehr|deutschlandticket|verkehrsverbund|verkehrsbetrieb|flixbus|\bhvv\b|\bbvg\b|\bmvv\b|\bvrr\b/ },
  { name: "Essen gehen", an: /^restaurant|^gastst(?:ä|a)tte|^essengehen|^imbiss|^kneipe/, muster: /restaurant|gastst(?:ä|ae)tte|gasthaus|gasthof|\bcaf[eé]|pizzeria|imbiss|\bd(?:ö|oe)ner|burger|mcdonald|subway|\bkfc\b|\bbar\b|biergarten|\bbistro|trattoria|sushi/ },
  { name: "Arzt", an: /^arzt|^(?:ä|a)rzt/, muster: /arzt|(?:ä|ae)rzt|praxis|klinik|krankenhaus|physio|psychotherap/ }, { name: "Urlaub und Reisen", an: /^urlaub|^reise|^ferien/, muster: /\breise|urlaub|\bhotel|pension|ferienwohnung|booking|airbnb|\btui\b|\bflug|lufthansa|ryanair|eurowings|easyjet|campingplatz/ },
  { name: "Kredite", an: /^kredit|^darlehen|^raten?(?:zahl|$)|^tilgung/, muster: /kredit(?!karte)|darlehen|\bratenzahlung|finanzierung|tilgung/ }, { name: "Haustier", an: /^haustier|^tier(?:$|e|futter|bedarf|arzt)/, gruppe: "tier", muster: /tierarzt|tierbedarf|tierfutter|fressnapf|zooladen|tierklinik|hundesteuer/ },
  { name: "Gemüse", an: /^gem(?:ü|u)se/, gruppe: "gemuese" }, { name: "Obst", an: /^obst|^fr(?:ü|u)chte/, gruppe: "obst" },
  { name: "Fisch", an: /^fisch/, gruppe: "fleisch", nur: /fisch|lachs|hering|forelle|garnele|shrimp|matjes|kabeljau|scholle|makrele|sardine|sardelle|tuna|muschel/ }, { name: "Fleisch und Wurst", an: /^fleisch|^wurst/, gruppe: "fleisch", nicht: /fisch|lachs|hering|forelle|garnele|shrimp|matjes|kabeljau|scholle|makrele|sardine|sardelle|tuna|muschel/ },
  { name: "Käse", an: /^k(?:ä|a)se$/, gruppe: "milch", nur: /k(?:ä|ae)se|gouda|emmental|mozzarella|camembert|\bfeta|parmesan|edamer|\bbrie\b|tilsiter|cheddar/ }, { name: "Milchprodukte", an: /^milchprodukt|^molkerei/, gruppe: "milch" },
  { name: "Getränke", an: /^getr(?:ä|a)nk/, gruppe: "getraenke", muster: /getr(?:ä|ae)nkemarkt|getr(?:ä|ae)nke hoffmann|trinkgut/ }, { name: "Süßes und Snacks", an: /^s(?:ü|u)(?:ß|ss)(?:es|igk|waren)|^nasch|^snack/, gruppe: "suesses" }, { name: "Brot und Getreide", an: /^backwaren|^getreide/, gruppe: "brot" },
  { name: "Tiefkühlkost", an: /^tiefk(?:ü|u)hl/, gruppe: "tiefkuehl" }, { name: "Konserven und Saucen", an: /^konserve|^dosen$/, gruppe: "konserven" }, { name: "Gewürze", an: /^gew(?:ü|u)rz/, gruppe: "gewuerze" }, { name: "Putzmittel und Haushalt", an: /^putz|^reinigungsmittel|^haushaltswaren/, gruppe: "haushalt" },
  { name: "", an: /^lebensmittel|^essen$|^nahrung/, fach: "lebensmittel" }, { name: "", an: /^haushalt$|^drogerie/, fach: "haushalt" }, { name: "", an: /^wohn|^energie|^nebenkosten/, fach: "wohnen" }, { name: "", an: /^vertr(?:ä|a)g/, fach: "vertraege" },
  { name: "", an: /^auto(?:$|s|f)|^fahrt|^kfz|^pkw|^fahrzeug|^mobilit|^motorrad/, fach: "auto" }, { name: "", an: /^gesundheit|^medizin/, fach: "gesundheit" }, { name: "", an: /^kleid|^klamotte|^mode$|^anzieh/, fach: "kleidung" }, { name: "", an: /^freizeit|^hobb|^vergn(?:ü|u)g|^ausgehen/, fach: "freizeit" },
  { name: "", an: /^anschaff/, fach: "anschaffungen" }, { name: "", an: /^sonstige/, fach: "sonstiges" },
];
const FUELL = new Set(("wie viel viele wieviel hoch was wofür wo geld euro cent betrag beträge summe habe hab haben hatte hatten ich wir mich uns mir man du ausgegeben ausgaben ausgabe ausgeben gebe geben gegeben kosten kostet kostete gekostet koste bezahlt gezahlt bezahle zahle zahlen zahlt aus für die der das den dem des " +
  "ein eine einen einer im in am an von vom zu zum zur mit auf alle alles aller insgesamt zusammen gesamt so denn eigentlich bisher bis jetzt schon noch mal bitte sind waren war ist meine mein meinen meiner unsere unser neue neuer neues zeig zeige sag sage pro je monat monatlich im jahr jährlich gekauft eingekauft kaufen kaufe los weg gegangen gehen " +
  "ungefähr über unter paar rund etwa circa ca verbraucht investiert investieren angefallen fällig wurde wurden werden sich es er sie da dafür davon anteil dinge sachen artikel produkte").split(" ").map(grund));
const REIN = /\b(?:eingenommen|einnahmen?|verdient|verdienst|bekommen|reingekommen|hereingekommen|rein ?kam|erhalten|gutschriften?)\b/, REIN_WORT = /^(?:gehalt|lohn|rente|kindergeld|zinsen)/;

/** Ein Begriff aus der Frage wird zu Themen. Zuerst ein eigenes Fach genau dieses Namens, dann die bekannten Themen, sonst die Wörter selbst. */
function themenAus(begriff: string, faecher: Fach[]): Thema[] {
  const worte = worteVon(begriff.replace(/(?<!\p{L})(?!neben)(\p{L}{3,})(?:kosten|ausgaben)\b/gu, "$1")).filter((w) => !FUELL.has(w) && !/^\d+$/.test(w)); if (!worte.length) return [];
  const lebend = faecher.filter((f) => !f.ziel), gleich = lebend.find((f) => { const n = worteVon(f.name); return n.length === worte.length && n.every((w, i) => stamm(w) === stamm(worte[i])); });
  if (gleich) return [{ name: gleich.name, fach: gleich.id }];
  const aus: Thema[] = [], frei: string[] = [];
  if (/\bessen gehen\b|\bessen (?:war|waren|gegangen)\b|\bausw(?:ä|a)rts essen\b/.test(begriff)) { const t = THEMEN.find((x) => x.name === "Essen gehen")!; return [{ name: t.name, muster: t.muster }]; }
  for (const w of worte) { const roh = THEMEN.find((x) => x.an.test(w) || x.an.test(w.replace(/^auto(?=reparatur)/, "")));
    if (!roh) { frei.push(w); continue; }
    if (roh.fach) { const ziel = faecher.find((f) => f.id === roh.fach); if (!ziel) { frei.push(w); continue; } const id = fachZiel(faecher, roh.fach); aus.push({ name: faecher.find((f) => f.id === id)?.name || "Sonstiges", fach: id }); }
    else aus.push({ name: roh.name, muster: roh.muster, vage: roh.vage, gruppe: roh.gruppe, nur: roh.nur, nicht: roh.nicht }); }
  if (aus.length) return aus.filter((t, i) => aus.findIndex((x) => x.name === t.name) === i); // „neue Winterreifen fürs Auto“: das erkannte Thema gilt
  const teil = lebend.find((f) => f.name.split(/\s*(?:&|,|\/|\bund\b)\s*/).some((n) => { const x = worteVon(n); return x.length === worte.length && x.every((w, i) => stamm(w) === stamm(worte[i])); }));
  if (teil) return [{ name: teil.name, fach: teil.id }];
  return [{ name: begriff.split(/\s+/).filter((w) => w && !FUELL.has(grund(w)) && !/^\d+$/.test(w)).map((w) => w[0].toLocaleUpperCase("de") + w.slice(1)).join(" ") || frei.join(" "), worte: frei }];
}
const begriffe = (t: string) => t.split(/\s*(?:,|&|\/|\bund\b|\boder\b|\bsowie\b|\bplus\b)\s*/).filter(Boolean);
export function frageLesen(frage: string, heute: string, faecher: Fach[], zeit?: Zeitraum): Gefragt {
  const z = zeitLesen(frage.slice(0, 300), heute); let t = z.rest;
  const bei: string[] = []; t = t.replace(/\b(?:bei|beim)\s+(?:der |dem |den )?([\p{L}\p{N}&.-]+)/gu, (_, w: string) => { bei.push(...worteVon(w)); return " "; }).replace(/(?<!\p{L})(?:bei|beim)(?!\p{L})/gu, " "); // „Kaffee bei“, noch nicht zu Ende geschrieben
  const rein = REIN.test(t) || worteVon(t).some((w) => REIN_WORT.test(w)) && !/ausgegeben|kosten|ausgabe/.test(t); t = t.replace(REIN, " ");
  const [mit, ...raus] = t.split(/\bohne\b/), weg = raus.flatMap(begriffe).flatMap((b) => themenAus(b, faecher)), themen = begriffe(mit).flatMap((b) => themenAus(b, faecher)).filter((x, i, l) => l.findIndex((y) => y.name === x.name) === i);
  const name = [themen.map((x) => x.name).join(", ") || (rein ? "Eingenommen" : "Ausgegeben"), ...(weg.length ? [`ohne ${weg.map((x) => x.name).join(", ")}`] : []), ...(bei.length ? [`bei ${bei.map((w) => w[0].toLocaleUpperCase("de") + w.slice(1)).join(" ")}`] : [])].join(" ");
  return { zeit: zeit || z.zeit || jahr(heute.slice(0, 4)), ohneZeit: !z.zeit && !zeit, unklar: z.unklar && !zeit, rein, themen, ohne: weg, bei, name };
}

/** Trifft das Wort der Frage dieses Wort sicher? Gleich, oder der hintere Teil einer Zusammensetzung („Röstkaffee“ ist Kaffee); am Anfang nur bei Namen von Läden („Zahnarztpraxis“). */
const sicher = (frage: string, w: string, laden: boolean) => { const a = stamm(frage), b = stamm(w); return a === b || (a.length >= 4 && b.endsWith(a)) || (laden && a.length >= 3 && b.startsWith(a)); };
const vage = (frage: string, w: string) => { const a = stamm(frage); return a.length >= 4 && stamm(w).includes(a); };
type Wie = "ja" | "vielleicht" | "";
const alleWorte = (worte: string[], text: string, laden: boolean): Wie => { const l = worteVon(text); return worte.every((w) => l.some((x) => sicher(w, x, laden))) ? "ja" : worte.every((w) => l.some((x) => vage(w, x))) ? "vielleicht" : ""; };
const buchungTrifft = (t: Thema, text: string, fach: string): Wie => t.fach ? (fach === t.fach ? "ja" : "") : t.muster?.test(text.toLocaleLowerCase("de")) ? "ja" : t.worte ? alleWorte(t.worte, text, true) : t.gruppe && t.name && worteVon(text).some((w) => stamm(w).startsWith(stamm(worteVon(t.name)[0]))) ? "ja" : t.vage?.test(text.toLocaleLowerCase("de")) ? "vielleicht" : "";
function artikelTrifft(t: Thema, name: string): Wie {
  if (t.gruppe) { const n = name.toLocaleLowerCase("de"); if (t.nur?.test(n)) return "ja"; if (!t.nur && !t.nicht?.test(n) && warengruppe(name) === t.gruppe) return "ja"; }
  return t.muster?.test(name.toLocaleLowerCase("de")) ? "ja" : t.worte ? alleWorte(t.worte, name, false) : t.vage?.test(name.toLocaleLowerCase("de")) ? "vielleicht" : "";
}
const beste = (l: Wie[]): Wie => (l.includes("ja") ? "ja" : l.includes("vielleicht") ? "vielleicht" : "");
function buendeln(l: Posten[]): Gruppe[] {
  const je = new Map<string, Gruppe>(); for (const p of l) { const k = worteVon(p.name).join(" ") || p.name, g = je.get(k) || { name: p.name, cent: 0, posten: [] }; je.set(k, g); g.cent += p.cent; g.posten.push(p); }
  for (const g of je.values()) g.posten.sort((a, b) => b.am.localeCompare(a.am)); return [...je.values()].sort((a, b) => b.cent - a.cent || a.name.localeCompare(b.name, "de"));
}

export function antworten(g: Gefragt, k: { alle: Quelle[]; faecher: Fach[]; fachVon: (b: Buchung) => string | undefined; namen: Record<string, string>; heute: string }): Antwort {
  if (g.unklar) return { cent: 0, n: 0, gruppen: [], geschaetzt: 0, imMonat: null, vielleicht: [], uebrig: [], ohneArtikel: 0, zurueck: 0 };
  const { von, bis } = g.zeit, ja: Posten[] = [], vielleicht: Posten[] = [], uebrig: Posten[] = []; let ohneArtikel = 0, zurueck = 0;
  for (const b of k.alle) { if (b.umbuchung || !b.cent || b.am < von || b.am > bis) continue;
    const text = `${b.gegen} ${b.titel} ${b.wofuer || ""}`, laden = b.gegen || b.titel; if (g.bei.length && alleWorte(g.bei, text, true) !== "ja") continue;
    const fach = fachZiel(k.faecher, k.fachVon(b)), wie: Wie = g.themen.length ? beste(g.themen.map((t) => buchungTrifft(t, text, fach))) : "ja", gegen = beste(g.ohne.map((t) => buchungTrifft(t, text, fach))) === "ja";
    if (b.cent > 0 !== g.rein) { if (wie === "ja" && !gegen && !g.rein && g.themen.length) zurueck += b.cent; continue; }
    const betrag = Math.abs(b.cent), p = (cent: number, name = b.titel || b.gegen || "Ohne Namen", nr?: number): Posten => ({ buchung: b.id, ...(nr === undefined ? {} : { nr }), am: b.am, name, laden, cent, ...(b.stand === "geschaetzt" ? { geschaetzt: true } : {}) });
    if (gegen) continue; const artikel = (b.artikel || []).map((x, nr) => ({ ...x, nr, name: artikelName(x.n, k.namen) })).filter((x) => !x.x && x.c > 0);
    const raus = (n: string) => g.ohne.length > 0 && beste(g.ohne.map((t) => artikelTrifft(t, n))) === "ja";
    // Eine Warengruppe wird auf dem Bon gezählt, nicht am Laden: „Gemüse Müller“ zählt nur ganz, wenn dort nichts Einzelnes steht.
    const nurTeile = artikel.length > 0 && g.themen.length > 0 && !g.themen.some((t) => (!t.gruppe || t.muster) && buchungTrifft(t, text, fach) === "ja");
    if (wie === "ja" && !nurTeile) { const ab = artikel.filter((x) => raus(x.name)).reduce((s, x) => s + x.c, 0); if (betrag - ab > 0) ja.push(p(betrag - ab)); continue; }
    let etwas = false;
    for (const x of artikel) { if (raus(x.name)) continue; const w = beste(g.themen.map((t) => artikelTrifft(t, x.name))); if (w) etwas = true; (w === "ja" ? ja : w ? vielleicht : uebrig).push(p(x.c, x.name, x.nr)); }
    if (!artikel.length) { if (wie === "vielleicht") vielleicht.push(p(betrag)); else uebrig.push(p(betrag)); } else if (!etwas) uebrig.push(p(betrag, laden));
    if (g.themen.some((t) => t.gruppe) && fach === "lebensmittel") ohneArtikel += b.artikel?.length ? Math.max(0, artikelRest(b.artikel, b.cent)) : betrag;
  }
  const cent = ja.reduce((s, p) => s + p.cent, 0), tage = k.alle.filter((b) => !b.umbuchung && b.am >= von && b.am <= bis).map((b) => b.am).sort(), ende = bis < k.heute ? bis : k.heute;
  const erster = tage[0], monate = erster && erster <= ende ? (Number(ende.slice(0, 4)) - Number(erster.slice(0, 4))) * 12 + Number(ende.slice(5, 7)) - Number(erster.slice(5, 7)) + 1 : 0;
  return { cent, n: ja.length, gruppen: buendeln(ja), geschaetzt: ja.filter((p) => p.geschaetzt).reduce((s, p) => s + p.cent, 0), imMonat: monate >= 2 && cent ? Math.round(cent / monate) : null, vielleicht: buendeln(vielleicht), uebrig: buendeln(uebrig), ohneArtikel, zurueck };
}
/** Was dem Sinn nach dazugehören könnte: `naehe` ist der zentrierte Cosinus aus der Hülle (0 = fremd). Nur eine Auswahl für Vorschläge, nie ein Urteil: nichts davon zählt von selbst. */
export function verwandte(uebrig: Gruppe[], naehe: Array<number | null> | null): Gruppe[] {
  if (!naehe) return []; const l = uebrig.map((g, i) => ({ g, n: naehe[i] ?? -1 })).filter((x) => x.n >= 0.2).sort((a, b) => b.n - a.n), oben = l[0]?.n || 0;
  return l.filter((x) => x.n >= oben / 2).slice(0, 5).map((x) => x.g);
}
