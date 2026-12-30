// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/frage.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Fragen ans Portemonnaie (0.9.83, Klaus 30.12.2026: „wie viel Geld habe ich ausgegeben für … Autofahren … wie viel kosten mich Verträge und Versicherungen? Dieses Jahr. Oder 2025 … nicht nur rein für
 *  Lebensmittel, sondern für Gemüse“). Rein: ohne Tresor, ohne Oberfläche, ohne Netz, ohne Sprachmodell. Aus der Frage werden Zeitraum und Themen, aus den Buchungen die Summe und genau das, was gezählt wurde.
 *  Gezählt wird nur, was ein Wort, ein Fach oder eine Warengruppe sicher trifft. Was nur ähnlich klingt („Milchschokolade“ bei „Milch“), steht als `vielleicht` daneben und zählt nie still mit. */
import { warengruppe } from "../../klone/rezeptbuch/kern/modell/einkauf.mjs";
import { artikelName, artikelRest, type Artikel } from "./artikel.ts";
import { fachZiel, letzterTag, monatPlus, monatVon, tagIm, tagPlus, type Buchung, type Fach } from "./rechnen.ts";

export type Zeitraum = { von: string; bis: string; name: string };
export type Thema = { name: string; fach?: string; muster?: RegExp; gruppe?: string; nur?: RegExp; nicht?: RegExp; worte?: string[] };
export type Gefragt = { zeit: Zeitraum; /** in der Frage stand kein Zeitraum */ ohneZeit: boolean; rein: boolean; themen: Thema[]; ohne: Thema[]; /** „bei Edeka“ */ bei: string[]; name: string };
type Quelle = Buchung & { artikel?: Artikel[] };
export type Posten = { buchung: string; /** wievielter Artikel; fehlt, wenn die ganze Buchung zählt */ nr?: number; am: string; name: string; laden: string; cent: number; geschaetzt?: boolean };
export type Gruppe = { name: string; cent: number; posten: Posten[] };
export type Antwort = { cent: number; n: number; gruppen: Gruppe[]; /** davon aus „Regelmäßig“ gerechnet */ geschaetzt: number; /** im Schnitt je Monat, ab zwei Monaten */ imMonat: number | null;
  /** klingt ähnlich, zählt nicht */ vielleicht: Gruppe[]; /** übrige Namen, für die Suche nach Bedeutung */ uebrig: Gruppe[]; /** Lebensmittel, bei denen nicht steht, was gekauft wurde */ ohneArtikel: number; /** dazu wieder hereingekommen */ zurueck: number };

const MONATE = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
const MONAT_NAME = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const ZAHL: Record<string, number> = { ein: 1, einen: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };
const M = MONATE.join("|"), LETZT = "(?:letzte[nrsm]?|vorige[nrsm]?|vergangene[nrsm]?)", DIES = "(?:diese[nrsm]?|laufende[nrsm]?|aktuelle[nrsm]?)", IN = "(?:(?:in|im|seit|während|über)\\s+(?:de[nmr]\\s+)?)?";
const klein = (t: string) => t.toLocaleLowerCase("de").normalize("NFC").replace(/[„“”"!?;:]/g, " ").replace(/\.(?!\d)/g, " ").replace(/\s+/g, " ").trim();
const monatsName = (m: string) => `${MONAT_NAME[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const jahr = (j: number | string): Zeitraum => ({ von: `${j}-01-01`, bis: `${j}-12-31`, name: String(j) });
const monat = (m: string): Zeitraum => ({ von: `${m}-01`, bis: letzterTag(m), name: monatsName(m) });
const wochentag = (tag: string) => (new Date(`${tag}T12:00:00Z`).getUTCDay() + 6) % 7;
const datum = (t: string) => `${Number(t.slice(8))}.${Number(t.slice(5, 7))}.${t.slice(0, 4)}`;
export const ALLES: Zeitraum = { von: "0000-01-01", bis: "9999-12-31", name: "Alles" };
/** Die vier Zeiträume zum Antippen unter der Antwort. */
export const zeitWahl = (heute: string): Array<Zeitraum & { knopf: string }> => { const j = Number(heute.slice(0, 4)); return [{ ...monat(monatVon(heute)), knopf: MONAT_NAME[Number(heute.slice(5, 7)) - 1] }, { ...jahr(j), knopf: String(j) }, { ...jahr(j - 1), knopf: String(j - 1) }, { ...ALLES, knopf: "Alles" }]; };

/** Zeitraum aus der Frage nehmen; zurück kommt auch die Frage ohne ihn. Ein Monat ohne Jahr, der noch kommt, ist der vom vorigen Jahr. */
export function zeitLesen(frage: string, heute: string): { zeit: Zeitraum | null; rest: string } {
  const t = ` ${klein(frage)} `, j = Number(heute.slice(0, 4)), jetzt = monatVon(heute), m = (name: string, jahr_?: string) => { const nr = String(MONATE.indexOf(name) + 1).padStart(2, "0"); return jahr_ ? `${jahr_}-${nr}` : `${j}-${nr}` > jetzt ? `${j - 1}-${nr}` : `${j}-${nr}`; };
  const wege: Array<[RegExp, (x: RegExpMatchArray) => Zeitraum]> = [
    [new RegExp(` (?:von |vom )?(${M})(?: (20\\d\\d))? bis (?:einschließlich |ende )?(${M})(?: (20\\d\\d))? `), (x) => { const bis = m(x[3], x[4] || x[2]); let von = x[2] ? m(x[1], x[2]) : `${bis.slice(0, 4)}-${m(x[1]).slice(5)}`; if (von > bis) von = monatPlus(von, -12); return { von: `${von}-01`, bis: letzterTag(bis), name: `${monatsName(von)} bis ${monatsName(bis)}` }; }],
    [new RegExp(` (?:seit|ab) (?:anfang |ende |dem )?(${M})(?: (20\\d\\d))? `), (x) => { const v = m(x[1], x[2]); return { von: `${v}-01`, bis: heute, name: `seit ${monatsName(v)}` }; }],
    [/ (?:seit|ab) (?:anfang |dem jahr )?(20\d\d) /, (x) => ({ von: `${x[1]}-01-01`, bis: heute, name: `seit ${x[1]}` })],
    [/ (?:seit (?:jahresanfang|jahresbeginn|neujahr)|heuer) /, () => jahr(j)],
    [new RegExp(` ${IN}(?:${M})? ?(?:die |der |den )?(?:letzten|vergangenen|vorigen) (\\d{1,3}|${Object.keys(ZAHL).join("|")}) (tage?n?|wochen?|monate?n?|jahre?n?) `), (x) => { const n = Number(x[1]) || ZAHL[x[1]] || 1, w = x[2][0]; const von = w === "t" ? tagPlus(heute, 1 - n) : w === "w" ? tagPlus(heute, 1 - 7 * n) : tagPlus(tagIm(monatPlus(jetzt, -(w === "m" ? n : 12 * n)), Number(heute.slice(8))), 1); return { von, bis: heute, name: `seit ${datum(von)}` }; }],
    [new RegExp(` ${IN}${DIES} monat(?:s|es)? `), () => monat(jetzt)],
    [new RegExp(` ${IN}${LETZT} monat(?:s|es)? `), () => monat(monatPlus(jetzt, -1))],
    [new RegExp(` ${IN}${DIES} jahr(?:es)? `), () => jahr(j)],
    [new RegExp(` ${IN}vorletzte[nrsm]? jahr(?:es)? `), () => jahr(j - 2)],
    [new RegExp(` ${IN}${LETZT} jahr(?:es)? `), () => jahr(j - 1)],
    [new RegExp(` ${IN}${DIES} woche `), () => { const v = tagPlus(heute, -wochentag(heute)); return { von: v, bis: tagPlus(v, 6), name: "diese Woche" }; }],
    [new RegExp(` ${IN}${LETZT} woche `), () => { const v = tagPlus(heute, -wochentag(heute) - 7); return { von: v, bis: tagPlus(v, 6), name: "letzte Woche" }; }],
    [/ heute /, () => ({ von: heute, bis: heute, name: "heute" })], [/ gestern /, () => ({ von: tagPlus(heute, -1), bis: tagPlus(heute, -1), name: "gestern" })],
    [new RegExp(` (?:im |vom |monat )*(${M})(?: (?:des jahres )?(20\\d\\d))? `), (x) => monat(m(x[1], x[2]))],
    [/ (?:im |in |vom |jahr |jahres )*(20\d\d) /, (x) => jahr(x[1])],
    [/ (?:insgesamt|überhaupt|jemals|schon immer|seit (?:immer|beginn|anfang)|alles zusammen) /, () => ALLES],
  ];
  for (const [muster, zeit] of wege) { const x = t.match(muster); if (x) return { zeit: zeit(x), rest: t.replace(x[0], " ").trim() }; }
  return { zeit: null, rest: t.trim() };
}

/** Umlaute zählen wie ihr Grundlaut: „Aepfel“, „Äpfel“ und „Apfel“ treffen sich. */
const grund = (t: string) => t.toLocaleLowerCase("de").normalize("NFC").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
const worteVon = (t: string) => grund(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const stamm = (w: string) => (w.length >= 7 ? w.replace(/(?:en|er|es|n|e|s)$/, "") : w.length >= 5 ? w.replace(/(?:n|e|s)$/, "") : w);

/* Woran man ein Thema erkennt. `an` steht in der Frage, `muster` im Text der Buchung oder auf dem Bon. Ein Thema mit `fach` ist das ganze Fach, dieselbe Zahl wie unter „Wofür“. */
const THEMEN: Array<{ name: string; an: RegExp; fach?: string; muster?: RegExp; gruppe?: string; nur?: RegExp; nicht?: RegExp }> = [
  { name: "Reparaturen", an: /^(?:auto)?reparatur|^reparier|^werkstatt|^instandsetz/, muster: /reparatur|reparier|werkstatt|instandsetz|inspektion|ersatzteil|autoteile|reifen(?:service|dienst|wechsel|handel)|kundendienst|schl(?:ü|ue)sseldienst|klempner|elektriker|handwerk/ },
  { name: "Tanken", an: /^tank(?:en|stelle|f(?:ü|u)ll|rechn|$)|^benzin|^sprit|^diesel|^kraftstoff|^super(?:benzin|plus)/, muster: /tankstell|\btank|benzin|diesel|kraftstoff|super ?e(?:5|10)|\baral\b|\bshell\b|\besso\b|\bjet\b|totalenergies|\bhem\b|\bavia\b|\bagip\b|\borlen\b|star tank/ },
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
  "ungefähr etwa circa ca verbraucht investiert investieren angefallen fällig wurde wurden werden sich es er sie da dafür davon anteil dinge sachen artikel produkte").split(" ").map(grund));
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
    else aus.push({ name: roh.name, muster: roh.muster, gruppe: roh.gruppe, nur: roh.nur, nicht: roh.nicht }); }
  if (aus.length) return aus.filter((t, i) => aus.findIndex((x) => x.name === t.name) === i); // „neue Winterreifen fürs Auto“: das erkannte Thema gilt
  const teil = lebend.find((f) => f.name.split(/\s*(?:&|,|\/|\bund\b)\s*/).some((n) => { const x = worteVon(n); return x.length === worte.length && x.every((w, i) => stamm(w) === stamm(worte[i])); }));
  if (teil) return [{ name: teil.name, fach: teil.id }];
  return [{ name: begriff.split(/\s+/).filter((w) => !FUELL.has(grund(w)) && !/^\d+$/.test(w)).map((w) => w[0].toLocaleUpperCase("de") + w.slice(1)).join(" "), worte: frei }];
}
const begriffe = (t: string) => t.split(/\s*(?:,|&|\/|\bund\b|\boder\b|\bsowie\b|\bplus\b)\s*/).filter(Boolean);
export function frageLesen(frage: string, heute: string, faecher: Fach[], zeit?: Zeitraum): Gefragt {
  const z = zeitLesen(frage.slice(0, 300), heute); let t = z.rest;
  const bei: string[] = []; t = t.replace(/\b(?:bei|beim)\s+(?:der |dem |den )?([\p{L}\p{N}&.-]+)/gu, (_, w: string) => { bei.push(...worteVon(w)); return " "; });
  const rein = REIN.test(t) || worteVon(t).some((w) => REIN_WORT.test(w)) && !/ausgegeben|kosten|ausgabe/.test(t); t = t.replace(REIN, " ");
  const [mit, ...raus] = t.split(/\bohne\b/), weg = raus.flatMap(begriffe).flatMap((b) => themenAus(b, faecher)), themen = begriffe(mit).flatMap((b) => themenAus(b, faecher)).filter((x, i, l) => l.findIndex((y) => y.name === x.name) === i);
  const name = [themen.map((x) => x.name).join(", ") || (rein ? "Eingenommen" : "Ausgegeben"), ...(weg.length ? [`ohne ${weg.map((x) => x.name).join(", ")}`] : []), ...(bei.length ? [`bei ${bei.map((w) => w[0].toLocaleUpperCase("de") + w.slice(1)).join(" ")}`] : [])].join(" ");
  return { zeit: zeit || z.zeit || jahr(heute.slice(0, 4)), ohneZeit: !z.zeit && !zeit, rein, themen, ohne: weg, bei, name };
}

/** Trifft das Wort der Frage dieses Wort sicher? Gleich, oder der hintere Teil einer Zusammensetzung („Röstkaffee“ ist Kaffee); am Anfang nur bei Namen von Läden („Zahnarztpraxis“). */
const sicher = (frage: string, w: string, laden: boolean) => { const a = stamm(frage), b = stamm(w); return a === b || (a.length >= 4 && b.endsWith(a)) || (laden && a.length >= 3 && b.startsWith(a)); };
const vage = (frage: string, w: string) => { const a = stamm(frage); return a.length >= 4 && stamm(w).includes(a); };
type Wie = "ja" | "vielleicht" | "";
const alleWorte = (worte: string[], text: string, laden: boolean): Wie => { const l = worteVon(text); return worte.every((w) => l.some((x) => sicher(w, x, laden))) ? "ja" : worte.every((w) => l.some((x) => vage(w, x))) ? "vielleicht" : ""; };
const buchungTrifft = (t: Thema, text: string, fach: string): Wie => t.fach ? (fach === t.fach ? "ja" : "") : t.muster?.test(text.toLocaleLowerCase("de")) ? "ja" : t.worte ? alleWorte(t.worte, text, true) : t.gruppe && t.name && worteVon(text).some((w) => stamm(w).startsWith(stamm(worteVon(t.name)[0]))) ? "ja" : "";
function artikelTrifft(t: Thema, name: string): Wie {
  if (t.gruppe) { const n = name.toLocaleLowerCase("de"); if (t.nur?.test(n)) return "ja"; if (!t.nur && !t.nicht?.test(n) && warengruppe(name) === t.gruppe) return "ja"; }
  return t.muster?.test(name.toLocaleLowerCase("de")) ? "ja" : t.worte ? alleWorte(t.worte, name, false) : "";
}
const beste = (l: Wie[]): Wie => (l.includes("ja") ? "ja" : l.includes("vielleicht") ? "vielleicht" : "");
function buendeln(l: Posten[]): Gruppe[] {
  const je = new Map<string, Gruppe>(); for (const p of l) { const k = worteVon(p.name).join(" ") || p.name, g = je.get(k) || { name: p.name, cent: 0, posten: [] }; je.set(k, g); g.cent += p.cent; g.posten.push(p); }
  for (const g of je.values()) g.posten.sort((a, b) => b.am.localeCompare(a.am)); return [...je.values()].sort((a, b) => b.cent - a.cent || a.name.localeCompare(b.name, "de"));
}

export function antworten(g: Gefragt, k: { alle: Quelle[]; faecher: Fach[]; fachVon: (b: Buchung) => string | undefined; namen: Record<string, string>; heute: string }): Antwort {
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
