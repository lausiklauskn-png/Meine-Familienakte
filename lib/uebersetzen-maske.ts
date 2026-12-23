// 2.28.138 (HS5 23.12.2026, Datenschutz, Fund der Privaten Akte): „Mit KI übersetzen“ im eingebetteten Workflow PDF ging nach der Rückfrage im Klartext
// hinaus. Der Kern (ab 1.2.14) lässt sich dafür eine Maske geben (WFP.kiMaske, gesetzt in public/apps/fa-wfpdf-bruecke.js); hier wird sie gerechnet – mit
// derselben Maske wie überall in der Akte (Tor), ohne DOM und ohne Netz. Im Zweifel gesperrt: dann geht nichts hinaus.
//   1. lernen – das ganze Dokument im Zusammenhang („Name:“ und darunter der Name); was dabei verdeckt wird, ist ab da bekannt.
//   2. verdecken – jeder Absatz für sich, mit dem Gelernten. So ist ein Name auch allein in einem Absatz, auf einer anderen Seite und im schon
//      übersetzten Text (Gegenprobe des Kerns) verdeckt.
import type { Tor } from "./claude-tor.ts";
import { istFeldwort, leckSuchen } from "./maske.ts";

export type UebersetzenInfo = { zweck?: string; dok?: string | null; von?: string; nach?: string; felder?: Array<{ label?: string; typ?: string; teil?: string }> };
export type UebersetzenErgebnis = { texte: string[]; sperre: string; zurueck: (antworten: string[]) => Promise<string[]> };
export type UebersetzenUmgebung = {
  /** Maske der Akte; null = nicht geladen. */
  tor: () => Tor | null;
  /** Prüfung gegen die Personen der Akte; Grund, wenn der Text nicht hinausdarf. */
  leck: (text: string) => string | null | Promise<string | null>;
  /** Text in einer anderen Sprache: true nur nach einem Ja. */
  fragen: (text: string) => Promise<boolean>;
  fremdNein: string;
};
/** Feste Sätze – nie mit Inhalt aus dem Text. */
export const UEB_MASKE = "Die Maske der Akte ist nicht bereit. Bitte die App neu laden.";
export const UEB_LECK = "Ein Name oder eine Nummer ließ sich nicht sicher verdecken.";
export const UEB_FELDER = "Die Einträge ließen sich nicht sicher zuordnen.";
const STUECK = 12_000;

/** Stücke bis 12 000 Zeichen, geschnitten nur zwischen Zeilen, mit den letzten drei Zeilen davor als Zusammenhang. */
export function lernStuecke(text: string, max = STUECK): string[] {
  const aus: string[] = []; let jetzt: string[] = [], n = 0;
  for (const z of String(text).split("\n")) {
    if (n + z.length > max && jetzt.length) { aus.push(jetzt.join("\n")); jetzt = jetzt.slice(-3).filter((x) => x.length < 400); n = jetzt.reduce((s, x) => s + x.length + 1, 0); }
    jetzt.push(z); n += z.length + 1;
  }
  if (jetzt.length) aus.push(jetzt.join("\n"));
  return aus;
}
const ziffern = (t: string) => t.replace(/[^\p{L}\p{N}⟦]/gu, "").toLocaleLowerCase("de");

/** Nummern, die die Maske im Zusammenhang gefunden hat („Kundennummer 4711998877“), auch dort verdecken, wo sie allein stehen oder anders gegliedert sind. */
function nummernEinsetzen(text: string, map: Record<string, string>): { text: string; map: Record<string, string> } {
  const kerne = new Map<string, string>();
  for (const [tok, w] of Object.entries(map)) { const art = tok.match(/^⟦([A-Z]+)-/)?.[1] || ""; if (/^(?:NAME|PERSON|ADRESSE|ORT|BETRAG|DATUM)$/.test(art)) continue;
    // Kern der Nummer: ab der ersten bis zur letzten Gruppe mit Ziffer („4711998877 bleibt“)
    const kern = w.match(/(?<![\p{L}\p{N}])[\p{L}\p{N}]*\d(?:[\p{L}\p{N} ./-]*\d[\p{L}\p{N}]*)?/u)?.[0] || ""; if ((kern.match(/\d/g) || []).length >= 5) kerne.set(kern, art); }
  let neu = map;
  for (const [kern, art] of [...kerne].sort((a, b) => b[0].length - a[0].length)) {
    const zeichen = [...kern.replace(/[^\p{L}\p{N}]/gu, "")]; if (zeichen.length > 60) continue;
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}⟦-])${zeichen.join("[ ./-]?")}(?![\\p{L}\\p{N}⟧])`, "giu"), (x) => {
      const da = Object.keys(neu).find((k) => neu[k] === x); if (da) return da;
      const tok = `⟦${art}-${Math.max(0, ...Object.keys(neu).map((k) => Number(k.match(new RegExp(`^⟦${art}-(\\d+)⟧$`))?.[1] || 0))) + 1}⟧`; neu = { ...neu, [tok]: x }; return tok; });
  }
  return { text, map: neu };
}

export function uebersetzenMaske(u: UebersetzenUmgebung) {
  const gelernt = new Map<string, { text: string; map: Record<string, string> }>(), erlaubt = new Set<string>(); // nur im Speicher
  const zu = (sperre: string): UebersetzenErgebnis => ({ texte: [], sperre, zurueck: async () => { throw new Error(sperre); } });
  async function verdecken(texte: string[], info: UebersetzenInfo = {}, dokText = ""): Promise<UebersetzenErgebnis> {
    try {
      const ein = Array.from(texte, (t) => String(t ?? "")), dok = info.dok || "", felder = Array.isArray(info.felder) && info.felder.length === ein.length ? info.felder : null;
      if (info.zweck === "eintraege" && !felder) return zu(UEB_FELDER);
      const tor = u.tor(); if (!tor) return zu(UEB_MASKE);
      const hier = ein.map((t, i) => (!felder ? t : felder[i].teil === "label" ? "" : `${felder[i].label || "Eintrag"}: ${t}`)).filter(Boolean).join("\n"), ganz = String(dokText || "");
      if (!erlaubt.has(dok || "-")) { if (!await u.fragen(ganz ? `${ganz}\n${hier}` : hier)) return zu(u.fremdNein); if (dok) erlaubt.add(dok); }
      // 1. lernen
      let map: Record<string, string> = { ...(gelernt.get(dok)?.map || {}) };
      const lernen = (text: string): boolean => { for (const s of lernStuecke(text)) { if (!s.trim()) continue; const r = tor.verdecken(s, map); if (r.leck !== null) return false; map = Object.fromEntries(Object.entries(r.map).filter(([, w]) => !/:\s*$/.test(w) && !istFeldwort(w))); } return true; }; // „Name“ über „Name: …“ ist kein Name
      if (ganz && gelernt.get(dok)?.text !== ganz && !lernen(ganz)) return zu(UEB_LECK);
      if (!lernen(hier)) return zu(UEB_LECK);
      if (dok) { gelernt.delete(dok); gelernt.set(dok, { text: ganz, map: { ...map } }); if (gelernt.size > 10) gelernt.delete(gelernt.keys().next().value as string); }
      // 2. je Absatz
      const aus: string[] = [];
      for (const [i, t] of ein.entries()) {
        const label = felder && felder[i].teil !== "label" ? String(felder[i].label || "").trim() : "", vor = label ? `${label}: ` : "";
        const n = nummernEinsetzen(t, map); map = n.map; const r = tor.verdecken(vor + n.text, map); if (r.leck !== null) return zu(UEB_LECK);
        map = r.map;
        if (!vor) { aus.push(r.text); continue; }
        // Eintrag eines Felds: mit der Beschriftung gelesen; bleibt sie nicht davor stehen, ist die Zuordnung unsicher
        if (!r.text.startsWith(vor)) return zu(UEB_FELDER);
        aus.push(r.text.slice(vor.length));
      }
      // 3. Schlussprüfung: nichts Gelerntes steht noch lesbar da, auch nicht anders gegliedert; und nichts aus den Personen der Akte
      const alles = aus.join("\n"), eng = ziffern(alles.replace(/⟦[^⟧]*⟧/g, "⟦"));
      if (leckSuchen(alles, map) || Object.values(map).some((w) => (w.match(/\d/g) || []).length >= 7 && eng.includes(ziffern(w)))) return zu(UEB_LECK);
      const grund = await u.leck(alles); if (grund) return zu(grund);
      const stand = map;
      return { texte: aus, sperre: "", zurueck: async (antworten) => Array.from(antworten, (a) => { const r = tor.zurueck(String(a ?? ""), stand); if (r.offen.length) throw new Error("Die Antwort enthält unbekannte Platzhalter."); return r.text; }) };
    } catch { return zu(UEB_MASKE); } // nie den Fehlertext: er könnte Inhalt enthalten
  }
  return { verdecken };
}
