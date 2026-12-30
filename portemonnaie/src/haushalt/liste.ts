// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/liste.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Bon und Einkaufsliste (0.9.77, Klaus 24.12. und 29.12.2026): welcher Artikel vom Bon ist welche Zeile der Liste? Rein, ohne Netz und ohne App-Namen.
 *  Von selbst abgehakt wird nur, was sicher ist: auf dem Bon steht genau dieses Wort, oder jemand hat es schon einmal bestätigt. Alles andere ist eine Frage, und die Antwort bleibt gemerkt
 *  („LANDL H-MILCH“ ist „Milch“, „BUTTERMILCH“ ist nicht „Butter“). Die Ähnlichkeit rechnet der Kern des Rezeptbuchs (Klon), der Rest steht hier. */
import { einkaufsliste, mengenVonHand, ohneRaus, stamm } from "../../klone/rezeptbuch/kern/modell/einkauf.mjs";
import { falte, passung, SICHER_AB, VERWANDT } from "../../klone/rezeptbuch/kern/modell/kosten.mjs";
import { artikelName, artikelSchluessel, type Artikel } from "./artikel.ts";

export type Zeile = { schluessel: string; name: string; menge: string; /** Angebotspreis („3,99 €“), nur zum Anzeigen */ preis?: string; /** aus einem Rezept gerechnet, wenn die Menge von Hand geändert ist */ gerechnet?: string; /** seit wann sie so auf der Liste steht (ms) */ seit: number; ab: boolean };
export type Kauf = { id: string; am: string; artikel: Artikel[]; /** schon einmal gegen die Liste gehalten: diese Artikel */ alt: string[]; /** wann (ms): später Notiertes ist nicht gemeint */ bis: number };
export type Treffer = { schluessel: string; name: string; id: string; artikel: string[] };
export type Frage = { schluessel: string; name: string; menge: string; id: string; artikel: string; k: string; /** vorgehakt */ an: boolean; /** gekauft, aber weniger als gebraucht */ knapp?: string };
/** „ja“ oder „nein“ je „Name auf dem Bon|Zeile der Liste“ */
export type Gelernt = Record<string, string>;

const EIN: Record<string, [string, number]> = { g: ["g", 1], gr: ["g", 1], gramm: ["g", 1], kg: ["g", 1000], kilo: ["g", 1000], kilogramm: ["g", 1000], ml: ["ml", 1], cl: ["ml", 10], l: ["ml", 1000], ltr: ["ml", 1000], liter: ["ml", 1000] };
const VORN = /^\s*(?:(?:ca\.?|etwa)\s+)?(\d+(?:[.,]\d+)?)?\s*(?:[x×]\s+)?(?:(kg|g|gr|gramm|kilo|kilogramm|ml|cl|l|ltr|liter|stück|stk|dosen?|pack(?:ung(?:en)?)?|päckchen|gläser|glas|flaschen?|becher|bund|beutel|tüten?|tafeln?|kisten?|kästen|kasten|rollen?|netz|schalen?)\b\.?)?\s*(?=\p{L})/iu;
/** Der Name ohne die Menge davor: „10 Eier“ → „Eier“, „2 Liter Milch“ → „Milch“. */
export function ohneMenge(t: string): string { const s = String(t || "").replace(/\s+/g, " ").trim(), r = s.replace(VORN, "").trim(); return r || s; }
const menge = (t: string): [string, number] | null => { const m = /^\s*(\d+(?:[.,]\d+)?)\s*(kg|g|gr|gramm|kilo|kilogramm|ml|cl|l|ltr|liter)\b/i.exec(t || ""); if (!m || /\+/.test(t)) return null; const e = EIN[m[2].toLowerCase()]; return [e[0], Number(m[1].replace(",", ".")) * e[1]]; };
const mengeWort = (e: string, n: number) => (n >= 1000 ? `${String(Math.round(n / 10) / 100).replace(".", ",")} ${e === "g" ? "kg" : "l"}` : `${Math.round(n)} ${e}`);
const zielVon = (z: Pick<Zeile, "name">) => stamm(ohneMenge(z.name));
export const lernSchluessel = (artikel: string, z: Pick<Zeile, "name">) => `${artikelSchluessel(artikel)}|${zielVon(z)}`;

type Gericht = { uid: string; portionen: number; kurz?: { name: string; servings: number; ings: Array<{ amt: string; unit: string; name: string }> } };
type Einkauf = { posten?: Gericht[]; eigene?: Array<{ id: string; text: string; preis?: string }>; haken?: Record<string, unknown>; mengen?: Record<string, { m: string; v: string }> };
/** Die Zeilen, wie das Rezeptbuch sie zeigt und abhakt. `seit(ding)`: seit wann ein Ding des Hefts (`p:`/`e:`) gilt. */
export function zeilenAus(e: Einkauf, seit: (ding: string) => number): Zeile[] {
  const haken = e.haken || {}, l = (e.posten || []).filter((p) => p.kurz), wann = new Map<string, number>(); for (const p of l) wann.set(p.kurz!.name, Math.max(wann.get(p.kurz!.name) || 0, seit(`p:${p.uid}`)));
  const aus = (mengenVonHand(e, ohneRaus(e, einkaufsliste(l.map((p) => ({ rezept: p.kurz, portionen: p.portionen }))))) as Array<{ schluessel: string; name: string; menge: string; gerechnet?: string; aus: string[] }>).map((x) => ({ schluessel: x.schluessel, name: x.name, menge: x.menge, ...(x.gerechnet === undefined ? {} : { gerechnet: x.gerechnet }), seit: Math.max(...x.aus.map((n) => wann.get(n) || 0)), ab: !!haken[x.schluessel] }));
  return [...aus, ...(e.eigene || []).map((x) => ({ schluessel: `eig:${x.id}`, name: x.text, menge: "", ...(x.preis ? { preis: x.preis } : {}), seit: seit(`e:${x.id}`), ab: !!haken[`eig:${x.id}`] }))];
}

const tagVon = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const worte = (t: string) => falte(t).split(" ").filter((w: string) => w.length >= 3);
/** Steht auf dem Bon genau das, was auf der Liste steht (Marke, Menge und „Bio“ zählen nicht)? Dann in beide Richtungen jedes Wort. */
const genau = (artikel: string, zeile: string) => { artikel = artikel.replace(/\b\d+\s*er\b/gi, " "); return passung(artikel, zeile).wert === 1 && passung(zeile, artikel).wert === 1; };
const GRUPPEN = (VERWANDT as string[][]).map((g) => new Set(g.map(falte)));
/** Ist der Vorschlag so gut, dass der Haken schon darauf sitzt? „VOLLMILCH“ und „Milch“ stehen im Kern in einer Gruppe; „BUTTERMILCH“ und „KOKOSMILCH“ nicht, die enden nur gleich. */
const naheliegend = (artikel: string, zeile: string) => { const p = passung(artikel, zeile); return p.wert >= SICHER_AB && (p.art === "gleich" || p.art === "kurz" || (p.art === "teil" && GRUPPEN.some((g) => worte(artikel).some((x: string) => g.has(x)) && worte(zeile).some((y: string) => g.has(y))))); };

/** Bons gegen die Liste halten. `weg`: „nicht das hier“ für genau diesen Bon (`Buchung|Artikel|Zeile`). */
export function listeAbgleichen(kaeufe: Kauf[], zeilen: Zeile[], gelernt: Gelernt, namen: Record<string, string>, weg: ReadonlySet<string> = new Set()): { haken: Treffer[]; fragen: Frage[] } {
  const haken: Treffer[] = [], fragen: Frage[] = [];
  for (const b of [...kaeufe].sort((x, y) => y.am.localeCompare(x.am))) {
    const l = b.artikel.filter((a) => !a.x && a.c > 0).map((a) => ({ a, k: artikelSchluessel(a.n), so: [...new Set([a.n, artikelName(a.n, namen)])] })), neu = (k: string) => !b.alt.includes(k);
    const sicher = (x: (typeof l)[number], z: Zeile) => { const g = gelernt[lernSchluessel(x.a.n, z)]; return g ? g === "ja" : x.so.some((n) => genau(n, ohneMenge(z.name))); };
    // Notiert wurde es erst nach diesem Einkauf: ein alter Bon hakt die neue Liste nicht ab
    const gemeint = zeilen.filter((z) => tagVon(z.seit) <= b.am && z.seit <= b.bis), vergeben = new Set(l.filter((x) => gemeint.some((z) => sicher(x, z))).map((x) => x.k)), vorgehakt = new Set<string>();
    for (const z of gemeint) { if (z.ab || haken.some((h) => h.schluessel === z.schluessel)) continue;
      const da = l.filter((x) => sicher(x, z)), frei = (k: string) => !weg.has(`${b.id}|${k}|${z.schluessel}`);
      if (da.length) {
        const soll = menge(z.menge || z.name), ist = da.map((x) => (x.a.m && x.a.e && EIN[x.a.e] ? [EIN[x.a.e][0], x.a.m * EIN[x.a.e][1] * x.a.a] as [string, number] : null)), n = soll && ist.every((x) => x && x[0] === soll[0]) ? ist.reduce((s, x) => s + x![1], 0) : null;
        if (soll && n !== null && n < soll[1] * 0.9) { if (frei(da[0].k)) fragen.push({ schluessel: z.schluessel, name: z.name, menge: z.menge, id: b.id, artikel: da[0].a.n, k: da[0].k, an: false, knapp: mengeWort(soll[0], n) }); }
        else if (da.some((x) => neu(x.k))) haken.push({ schluessel: z.schluessel, name: z.name, id: b.id, artikel: da.map((x) => x.k) });
        continue; }
      const name = ohneMenge(z.name), wahl = l.filter((x) => !vergeben.has(x.k) && !gelernt[lernSchluessel(x.a.n, z)] && frei(x.k)).map((x) => { const p = x.so.map((n) => passung(n, name)).sort((p, q) => q.wert - p.wert)[0]; return { x, wert: p.wert, nah: x.so.some((n) => naheliegend(n, name)), art: p.art }; })
        .filter((w) => w.wert >= 0.5).sort((p, q) => Number(q.nah) - Number(p.nah) || q.wert - p.wert), gut = wahl.filter((w) => w.art !== "verwandt");
      // Liegt eines nahe, wird nur danach gefragt
      const schon = new Set<string>(); for (const w of gut.length ? gut.slice(0, gut[0].nah ? 1 : 2) : wahl.slice(0, 1)) { if (schon.has(w.x.k)) continue; schon.add(w.x.k); const an = w.nah && !vorgehakt.has(w.x.k); if (an) vorgehakt.add(w.x.k); fragen.push({ schluessel: z.schluessel, name: z.name, menge: z.menge, id: b.id, artikel: w.x.a.n, k: w.x.k, an }); }
    }
  }
  // Je Zeile und Artikel einmal fragen, auch wenn beides auf zwei Bons steht
  const ab = new Set(haken.map((h) => h.schluessel)), einmal = new Set<string>(); return { haken, fragen: fragen.filter((f) => { const s = `${f.k}|${f.schluessel}`; if (ab.has(f.schluessel) || einmal.has(s)) return false; einmal.add(s); return true; }) };
}
