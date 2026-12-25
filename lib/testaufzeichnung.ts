/**
 * „Testaufzeichnung“ (Klaus 24.12.2026 über die Hauptsitzung: „ein Player, der alle meine Klicks aufzeichnet“, um zu sehen, wo man beim Neuanfang stockt).
 * Kern ohne DOM und ohne Importe, damit andere Apps ihn übernehmen können; Anschluss der Akte in app/testaufzeichnung.ts. Mit `TESTAUFZEICHNUNG_DA = false`
 * verschwindet alles (Karte, Knopf, Hörer).
 *
 * FREIGABELISTE statt Sperrliste: ein Text steht nur dann in der Aufzeichnung, wenn er so im Quelltext der App vorkommt (tools/knopf-texte.mjs). Wo im
 * Quelltext ein Wert eingesetzt wird, und bei allem, was sich nicht wiederfindet, steht „(Inhalt)“. Einzige Ausnahme ist der Satz, den der Mensch bei
 * „Hier hänge ich“ selbst dazuschreibt. Getippter Text, Passwörter, Namen, Titel, Beträge, Datei- und Ordnernamen und Bilder kommen nie hinein.
 */
export const TESTAUFZEICHNUNG_DA = true;
export const TEST_GRENZEN = { dauerMs: 60 * 60_000, eintraege: 4000, pauseMs: 5000, haengtMs: 700, mehrfachMs: 1600, satz: 200 } as const;
export const INHALT = "(Inhalt)";

export type TestArt = "start" | "ende" | "tipp" | "leer" | "mehrfach" | "seite" | "zurueck" | "feld" | "hinweis" | "fehler" | "pause" | "haengt" | "android" | "weg" | "da" | "haenge-ich" | "neustart";
export type TestEintrag = { t: number; art: TestArt; /** Seite, auf der es geschah */ s?: string; /** Knopf, Feld, Hinweis – nur Freigegebenes */ k?: string; x?: number; y?: number; ms?: number; n?: number };
export type TestStand = { start: number; laeuft: boolean; ende?: number; fassung: string; geraet: string; breite: number; hoehe: number; eintraege: TestEintrag[] };

const glatt = (s: string) => s.replace(/\s+/g, " ").trim();
const maskiert = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Baut aus der Liste der Quelltext-Beschriftungen die Prüfung: Text hinein, freigegebener Text oder „(Inhalt)“ heraus. */
export function freigabe(liste: ReadonlyArray<ReadonlyArray<string>>): (text: string | null | undefined) => string {
  const fest = new Set<string>(), muster: Array<{ anker: string; re: RegExp; teile: ReadonlyArray<string>; laenge: number }> = [];
  for (const t of liste) {
    if (t.length === 1) { fest.add(glatt(t[0])); continue; }
    const anker = [...t].sort((a, b) => b.length - a.length)[0].trim();
    if (anker.length < 3) continue;
    muster.push({ anker, teile: t, laenge: t.join("").length, re: new RegExp(`^${t.map((x) => maskiert(x.replace(/\s+/g, " "))).join("([\\s\\S]*?)")}$`, "u") });
  }
  muster.sort((a, b) => b.laenge - a.laenge); // das Muster mit dem meisten festen Text zuerst
  const gemerkt = new Map<string, string>();
  return (text) => {
    const s = glatt(text || ""); if (!s) return "";
    if (s.length > 400) return INHALT;
    if (fest.has(s)) return s;
    const da = gemerkt.get(s); if (da !== undefined) return da;
    let aus: string = INHALT;
    const m = muster.find((m) => s.includes(m.anker) && m.re.test(s));
    // Eine Zahl darf man nur in Klammern sehen („Ablegen (3)“) – das ist eine Menge. Jede andere Zahl kann Betrag, Datum oder Nummer sein.
    if (m) {
      const werte = m.re.exec(s)!.slice(1);
      aus = glatt(m.teile.map((t, i) => { if (!i) return t; const w = werte[i - 1].trim(), menge = /^\d{1,3}$/.test(w) && m.teile[i - 1].endsWith("(") && t.startsWith(")"); return `${menge ? w : w ? INHALT : ""}${t}`; }).join(""));
    }
    if (gemerkt.size > 500) gemerkt.clear();
    gemerkt.set(s, aus); return aus;
  };
}
/** Fehlerkennung aus einer Android-Antwort: nur GROSSBUCHSTABEN-Codes aus unserem Code, nie eine freie Meldung. */
export const nurCode = (v: unknown): string => { const c = typeof v === "string" ? v : v && typeof v === "object" ? String((v as { code?: unknown }).code || (v as { message?: unknown }).message || "") : ""; return /^[A-Z][A-Z0-9_]{2,60}$/.test(c) ? c : ""; };

const mmss = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
const sek = (ms: number) => `${(ms / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} s`;
/** Ein Eintrag als lesbare Zeile, zum Nachspielen Schritt für Schritt. */
export function testZeile(e: TestEintrag): string {
  const wo = e.x !== undefined ? ` (bei ${e.x}/${e.y})` : "", auf = e.k ? `„${e.k}“` : "ohne Beschriftung";
  switch (e.art) {
    case "start": return "Aufzeichnung gestartet";
    case "ende": return `Aufzeichnung beendet${e.k ? ` (${e.k})` : ""}`;
    case "neustart": return "App neu geöffnet, Aufzeichnung läuft weiter";
    case "tipp": return `Tipp auf ${auf}${wo}`;
    case "leer": return `Tipp ins Leere${wo}`;
    case "mehrfach": return `${e.n}-mal schnell auf ${auf} getippt`;
    case "seite": return `→ Seite ${auf}`;
    case "zurueck": return "Zurück";
    case "feld": return `Feld ${auf} ausgefüllt (Inhalt nicht aufgezeichnet)`;
    case "hinweis": return `Hinweis: ${auf}`;
    case "fehler": return `FEHLER: ${auf}`;
    case "pause": return `… ${sek(e.ms || 0)} nichts getan`;
    case "haengt": return `App reagierte ${sek(e.ms || 0)} nicht`;
    case "android": return `Android-Fenster ${auf}${e.ms ? ` nach ${sek(e.ms)}` : ""}`;
    case "weg": return "App verlassen (anderes Fenster oder Bildschirm aus)";
    case "da": return `Zurück in der App${e.ms ? ` nach ${sek(e.ms)}` : ""}`;
    case "haenge-ich": return `>>> HIER HÄNGE ICH${e.k ? `: ${e.k}` : ""}`;
  }
}
/** Die ganze Aufzeichnung als EINE lesbare Textdatei. */
export function testText(st: TestStand): string {
  const zahl = (a: TestArt) => st.eintraege.filter((e) => e.art === a).length, ende = st.ende ?? st.eintraege.at(-1)?.t ?? st.start;
  const kopf = [`Testaufzeichnung Familienakte ${st.fassung}`, `${new Date(st.start).toLocaleString("de-DE")} · Dauer ${mmss(ende - st.start)} · ${st.geraet} · Bildschirm ${st.breite}×${st.hoehe}`,
    `${zahl("tipp")} Tipps · ${zahl("leer")} ins Leere · ${zahl("mehrfach")}-mal mehrfach getippt · ${zahl("zurueck")}-mal zurück · ${zahl("fehler")} Fehler · ${zahl("haengt")}-mal nicht reagiert · ${zahl("haenge-ich")}-mal „Hier hänge ich“`,
    "Nicht enthalten: Namen, Titel, Beträge, Dateinamen, Passwörter, getippter Text. An ihrer Stelle steht (Inhalt).", ""];
  let seite = ""; const zeilen: string[] = [];
  for (const e of st.eintraege) { if (e.s && e.s !== seite) { seite = e.s; zeilen.push(`[${seite}]`); } zeilen.push(`${mmss(e.t - st.start)}  ${testZeile(e)}`); }
  return [...kopf, ...zeilen, ""].join("\n");
}
/** Gespeicherten Stand lesen; Unlesbares = keine Aufzeichnung. Über 60 Minuten oder zu viele Einträge = beendet. */
export function testStandLesen(roh: string | null, jetzt: number): TestStand | null {
  try {
    const s = JSON.parse(roh || "null") as TestStand | null;
    if (!s || typeof s.start !== "number" || !Array.isArray(s.eintraege)) return null;
    if (s.laeuft && (jetzt - s.start >= TEST_GRENZEN.dauerMs || jetzt < s.start - 60_000 || s.eintraege.length >= TEST_GRENZEN.eintraege)) {
      const ende = Math.min(jetzt, s.start + TEST_GRENZEN.dauerMs);
      return { ...s, laeuft: false, ende, eintraege: [...s.eintraege, { t: ende, art: "ende", k: "nach 60 Minuten von selbst" }] };
    }
    return s;
  } catch { return null; }
}
