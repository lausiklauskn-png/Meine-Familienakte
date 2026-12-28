// Seitenfolge: liegen die Seiten eines Dokuments falsch herum? (2.28.146)
// QUELLE IST DIE FAMILIENAKTE (lib/seitenfolge.ts, Fassung 1). Andere Pro-Apps übernehmen die Datei Byte für Byte; geändert wird sie nur dort.
// Pin: SHA-256 der Datei in scripts/run-seitenfolge-tests.mjs (Familienakte), in der übernehmenden App ebenso mit Commit. Keine Importe, kein DOM, kein Netz, keine KI.
//
// Hier wird nur gelesen und vorgeschlagen; geändert wird erst nach „Übernehmen“. Woran man es erkennt:
//   Seitenzahl („Seite 2 von 3“) · Briefkopf und Anrede gehören nach vorn · Gruß und Unterschrift gehören nach hinten.
// Falle: Ist ein Stapel falsch getrennt, liegt hinten von Brief A vorn an Brief B. Das sieht aus wie „falsch herum“. Darum gilt ein Fund nur als
// sicher, wenn die Seiten auch zusammengehören (gemeinsame Kundennummer, IBAN, Adresse im Netz) oder die Seitenzahlen es eindeutig sagen.

export const SEITENFOLGE_FASSUNG = 1;

/** Ein Dokument: Text je Seite in heutiger Reihenfolge (leer = nichts gelesen). `name` = Dateiname oder Titel, daraus kommt der Stapel; `stapel` hat Vorrang. */
export type FolgeUnterlage = { id: string; seiten: readonly string[]; name?: string | null; stapel?: string | null };
export type SeitenMerkmale = { nr: number | null; von: number | null; anrede: boolean; kopf: boolean; schluss: boolean; leer: boolean; kennungen: string[] };
export type FolgeGrund = "seitenzahlen" | "anrede-hinten" | "kopf-hinten" | "gruss-vorn" | "verschiedene-kennungen" | "anzahl-passt-nicht";
export type FolgeBefund = {
  /** richtig = es spricht etwas für die heutige Reihenfolge · umgekehrt = letzte Seite zuerst · durcheinander = nach Seitenzahl anders · unklar = keine Anzeichen */
  art: "richtig" | "umgekehrt" | "durcheinander" | "unklar";
  /** Nur bei umgekehrt/durcheinander: so sicher, dass der Haken gesetzt sein darf */
  sicher: boolean;
  /** Neue Reihenfolge als Nummern der heutigen Seiten (ab 0). Bei richtig/unklar unverändert. */
  ordnung: number[];
  gruende: FolgeGrund[];
};
export type FolgeVorschlag = FolgeBefund & { id: string; stapel: string | null };
export type FolgeStapel = { stapel: string; /** Dokumente dieses Scans, bei denen sich etwas sagen lässt */ geprueft: number; falsch: number; /** fast alle: dann lief der ganze Scan falsch herum, und auch die Trennstellen können falsch sein */ fastAlle: boolean; ids: string[] };
export type FolgeErgebnis = { vorschlaege: FolgeVorschlag[]; stapel: FolgeStapel[]; geprueft: number; /** mehrere Seiten, aber keine Anzeichen */ unklar: number; /** eine Seite oder Text ohne Seiten */ einzeln: number };

/** Gespeicherter Text → Seiten (Seitenvorschub trennt). */
export const seitenAusText = (text: string | null | undefined): string[] => (text || "").split("\f");
/** Neue Reihenfolge „umkehren“ für n Seiten. */
export const umgekehrt = (n: number): number[] => Array.from({ length: n }, (_, i) => n - 1 - i);
/** Seiten (oder was je Seite dazugehört) nach einer Reihenfolge ordnen. Wirft, wenn die Reihenfolge nicht jede Seite genau einmal nennt. */
export function geordnet<T>(seiten: readonly T[], ordnung: readonly number[]): T[] {
  if (ordnung.length !== seiten.length || new Set(ordnung).size !== ordnung.length || ordnung.some((i) => !Number.isInteger(i) || i < 0 || i >= seiten.length)) throw new Error("Die Reihenfolge passt nicht zu den Seiten.");
  return ordnung.map((i) => seiten[i]);
}
/** Gegenreihenfolge: geordnet(geordnet(x, o), zurueckOrdnung(o)) = x. */
export function zurueckOrdnung(ordnung: readonly number[]): number[] { const z = new Array<number>(ordnung.length); ordnung.forEach((alt, neu) => { z[alt] = neu; }); return z; }
/** „Scan 12 – Brief 3 von 9.pdf“ → „Scan 12“; sonst null. */
export function stapelAusName(name: string | null | undefined): string | null {
  const m = /^(.*?)\s*[–—_-]+\s*Brief\s+\d+\s+von\s+\d+/i.exec((name || "").trim());
  return m && m[1].trim() ? m[1].trim() : null;
}

const ZAHL = "([0-9IlO|]{1,3})";
const zahl = (s: string) => { const n = Number(s.replace(/[Il|]/g, "1").replace(/O/g, "0")); return Number.isInteger(n) && n >= 1 && n <= 999 ? n : null; };
const MIT_VON = new RegExp(`(?:Seite|Seiten|Blatt|Page|Pagina|Стр\\.?|Страница)\\s*[:.]?\\s*${ZAHL}\\s*(?:von|of|de|из|\\/)\\s*${ZAHL}(?![0-9])`, "giu");
const OHNE_VON = new RegExp(`^[\\s\\-–—|]*(?:Seite|Blatt|Page|Стр\\.?)\\s*[:.]?\\s*${ZAHL}[\\s\\-–—|.]*$`, "iu");
const NUR_BRUCH = /^[\s\-–—|]*(\d{1,2})\s*\/\s*(\d{1,2})[\s\-–—|]*$/;
const NUR_STRICHE = /^\s*[-–—]\s*(\d{1,2})\s*[-–—]\s*$/;
/** „siehe Seite 2 von 3“ ist ein Hinweis, keine Seitenzahl. */
const HINWEIS = /(?:siehe|vgl\.?|auf|ab|bis|von|nach|der|lt\.?|laut|see|on|см\.?)\s*$/iu;
const ANREDE = /^\s*(?:sehr geehrte|guten (?:tag|morgen)\b|liebe[rs]?\s+(?!gr[üu])\p{Lu}|hallo\s+\p{Lu}|dear\s|уважаем)/iu;
const SCHLUSS = /(?:(?:mit|mlt)\s+(?:freundliche[nm]|besten|herzlichen|vielen)\s+gr[üu][ßs]+|^\s*(?:freundliche|viele|herzliche|beste|liebe)\s+gr[üu][ßs]+e?|hochachtungsvoll|yours (?:sincerely|faithfully)|(?:kind|best) regards|с уважением|ohne unterschrift g[üu]ltig|(?:nicht|ohne) eigenh[äa]ndig unterschr|im auftrag\s*$)/iu;
const KOPF = /(?:unser(?:e)? zeichen|ihr(?:e)? zeichen|ihre nachricht vom|kundennummer|kunden-?nr|versicherungsnummer|vertragsnummer|rechnungsnummer|rechnungs-?nr|aktenzeichen|gesch[äa]ftszeichen|ansprechpartner|betreff|datum\s*:|telefon|durchwahl)/iu;

/** Nummern, die nur zusammengehörige Seiten teilen: Kunden-, Vertragsnummern, IBAN, Adressen im Netz. Kein Datum, kein Betrag, keine Postleitzahl. */
function kennungen(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/\b[A-Z]{2}\d{2}(?:[ ]?[0-9]{4}){3,7}(?:[ ]?\d{1,2})?\b/g)) out.add(m[0].replace(/ /g, ""));
  for (const m of text.matchAll(/(?:[\w.-]+@)?((?:[a-z0-9-]+\.)+(?:de|com|net|org|eu|at|ch|info))\b/giu)) out.add(m[1].toLowerCase().replace(/^www\./, ""));
  for (const m of text.matchAll(/[\p{L}0-9][\p{L}0-9/._-]{4,}[0-9]/gu)) {
    const t = m[0]; if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(t) || /^\d{4}-\d{2}-\d{2}$/.test(t) || /^\d{1,3}(?:\.\d{3})+$/.test(t)) continue;
    const z = t.replace(/[^\p{L}0-9]/gu, "").toUpperCase(); if ((z.match(/\d/g) || []).length >= 6) out.add(z);
  }
  return [...out];
}

/** Was eine Seite über ihren Platz verrät. */
export function seitenMerkmale(text: string): SeitenMerkmale {
  const zeilen = (text || "").split("\n").map((z) => z.trim()).filter(Boolean), n = zeilen.length;
  let nr: number | null = null, von: number | null = null;
  // die Seitenzahl steht am Rand: von außen nach innen suchen; „x von n“ geht vor
  const reihe = zeilen.map((z, i) => ({ z, rand: Math.min(i, n - 1 - i) })).sort((a, b) => a.rand - b.rand);
  for (const { z } of reihe) {
    for (const m of z.matchAll(MIT_VON)) {
      const a = zahl(m[1]), b = zahl(m[2]); if (!a || !b || a > b || HINWEIS.test(z.slice(0, m.index))) continue;
      nr = a; von = b; break;
    }
    if (nr) break;
  }
  if (!nr) for (const { z, rand } of reihe) {
    if (rand > 2) break;
    const b = NUR_BRUCH.exec(z); if (b && Number(b[1]) >= 1 && Number(b[1]) <= Number(b[2]) && Number(b[2]) > 1) { nr = Number(b[1]); von = Number(b[2]); break; }
    const o = OHNE_VON.exec(z) || NUR_STRICHE.exec(z), a = o && zahl(o[1]); if (a) { nr = a; break; }
  }
  const oben = zeilen.slice(0, Math.max(12, Math.ceil(n * 0.4)));
  return { nr, von, anrede: zeilen.some((z) => ANREDE.test(z)), kopf: oben.filter((z) => KOPF.test(z)).length >= 2, schluss: zeilen.some((z) => SCHLUSS.test(z)),
    leer: (text || "").replace(/[^\p{L}\p{N}]/gu, "").length < 4, kennungen: kennungen(text || "") };
}

/** Gehören die Seiten zusammen? ja = gemeinsame Kennung · nein = beide Enden haben Kennungen, aber keine gemeinsame · offen = nicht zu sagen */
function zusammen(a: SeitenMerkmale, b: SeitenMerkmale): "ja" | "nein" | "offen" {
  if (a.kennungen.some((k) => b.kennungen.includes(k))) return "ja";
  return a.kennungen.length && b.kennungen.length ? "nein" : "offen";
}

/** Liegt ein Dokument richtig herum? */
export function seitenfolgePruefen(seiten: readonly string[]): FolgeBefund {
  const gleich = seiten.map((_, i) => i), nichts = (art: "richtig" | "unklar"): FolgeBefund => ({ art, sicher: false, ordnung: gleich, gruende: [] });
  const alle = seiten.map(seitenMerkmale), m = alle.filter((x) => !x.leer), n = m.length; // leere Rückseiten zählen nicht mit
  if (n < 2) return nichts("unklar");
  const erste = m[0], letzte = m[n - 1], gemeinsam = zusammen(erste, letzte), gruende: FolgeGrund[] = [];
  const mitNr = m.map((x, i) => ({ i, nr: x.nr, von: x.von })).filter((x): x is { i: number; nr: number; von: number | null } => x.nr !== null);
  const vonWerte = [...new Set(mitNr.map((x) => x.von).filter((v): v is number => v !== null))], einVon = vonWerte.length <= 1, von = vonWerte[0] ?? null;
  const paare = mitNr.slice(1).map((x, k) => ({ d: x.nr - mitNr[k].nr, platz: x.i - mitNr[k].i }));
  const kopfHinten = (letzte.anrede || letzte.kopf) && !m.slice(0, -1).some((x) => x.anrede || x.kopf), grussVorn = erste.schluss && !erste.anrede && !m.slice(1).some((x) => x.schluss);

  if (mitNr.length >= 2) {
    if (paare.every((p) => p.d === p.platz)) return nichts("richtig");
    if (einVon && paare.every((p) => p.d === -p.platz)) {
      gruende.push("seitenzahlen"); const anzahl = (von === null || von === n) && letzte.nr !== null ? letzte.nr === 1 : (von === null || von === n) && mitNr[mitNr.length - 1].nr === n - mitNr[mitNr.length - 1].i;
      if (!anzahl) gruende.push("anzahl-passt-nicht"); if (gemeinsam === "nein") gruende.push("verschiedene-kennungen");
      if (letzte.anrede) gruende.push("anrede-hinten"); if (grussVorn) gruende.push("gruss-vorn");
      return { art: "umgekehrt", sicher: anzahl && gemeinsam !== "nein", ordnung: umgekehrt(seiten.length), gruende };
    }
    // jede Seite trägt eine Zahl, jede genau einmal: nach Seitenzahl ordnen
    if (einVon && n === seiten.length && mitNr.length === n && new Set(mitNr.map((x) => x.nr)).size === n && Math.max(...mitNr.map((x) => x.nr)) === n) {
      const ordnung = mitNr.slice().sort((a, b) => a.nr - b.nr).map((x) => x.i);
      return { art: "durcheinander", sicher: (von === null || von === n) && gemeinsam !== "nein", ordnung, gruende: gemeinsam === "nein" ? ["seitenzahlen", "verschiedene-kennungen"] : ["seitenzahlen"] };
    }
    // Zahlen, die sich widersprechen (zwei Briefe in einem Dokument): dazu lässt sich nichts sagen
    return nichts("unklar");
  }
  if (erste.nr === 1 || erste.anrede) return nichts("richtig");
  const zahlHinten = letzte.nr === 1 && (von === null || von === n), zahlVorn = erste.nr !== null && erste.nr === n && (von === null || von === n) && n > 1;
  if (zahlHinten || zahlVorn) gruende.push("seitenzahlen");
  if (kopfHinten) gruende.push(letzte.anrede ? "anrede-hinten" : "kopf-hinten");
  if (grussVorn) gruende.push("gruss-vorn");
  // ein einzelnes Anzeichen genügt nicht: ein Kopf hinten allein kann eine Anlage sein, ein Gruß vorn allein ein Rest vom Brief davor
  if (gruende.length < 2) return erste.kopf || letzte.schluss ? nichts("richtig") : nichts("unklar");
  if (gemeinsam === "nein") gruende.push("verschiedene-kennungen");
  return { art: "umgekehrt", sicher: gemeinsam === "ja" || (gruende.includes("seitenzahlen") && gemeinsam === "offen" && letzte.anrede), ordnung: umgekehrt(seiten.length), gruende };
}

/** Alle Dokumente ansehen. Sichere zuerst, sonst in der Reihenfolge der Liste. */
export function falschHerumFinden(liste: readonly FolgeUnterlage[]): FolgeErgebnis {
  const vorschlaege: FolgeVorschlag[] = [], je = new Map<string, { geprueft: number; ids: string[] }>(); let geprueft = 0, unklar = 0, einzeln = 0;
  for (const u of liste) {
    if (u.seiten.length < 2) { einzeln++; continue; }
    const b = seitenfolgePruefen(u.seiten); if (b.art === "unklar") { unklar++; continue; }
    geprueft++; const stapel = u.stapel || stapelAusName(u.name), falsch = b.art !== "richtig";
    if (stapel) { const s = je.get(stapel) || { geprueft: 0, ids: [] }; s.geprueft++; if (falsch) s.ids.push(u.id); je.set(stapel, s); }
    if (falsch) vorschlaege.push({ ...b, id: u.id, stapel });
  }
  const stapel = [...je].filter(([, s]) => s.ids.length).map(([name, s]) => ({ stapel: name, geprueft: s.geprueft, falsch: s.ids.length, fastAlle: s.ids.length >= 2 && s.ids.length / s.geprueft >= 0.7, ids: s.ids }));
  return { vorschlaege: [...vorschlaege.filter((v) => v.sicher), ...vorschlaege.filter((v) => !v.sicher)], stapel, geprueft, unklar, einzeln };
}

/** Kurzer Satz zu den Gründen (Deutsch). */
export function folgeGrundText(gruende: readonly FolgeGrund[]): string {
  const T: Record<FolgeGrund, string> = { "seitenzahlen": "Seitenzahlen laufen anders herum", "anrede-hinten": "Anrede steht auf der letzten Seite", "kopf-hinten": "Briefkopf steht auf der letzten Seite", "gruss-vorn": "Gruß steht auf der ersten Seite",
    "verschiedene-kennungen": "die Seiten gehören vielleicht nicht zusammen", "anzahl-passt-nicht": "die Zahl der Seiten passt nicht" };
  return gruende.map((g) => T[g]).join(" · ");
}
/** Hinweis zu einem Scan, bei dem fast alles falsch herum liegt; sonst leer. */
export function folgeStapelText(s: FolgeStapel): string {
  return s.fastAlle ? `Im Scan „${s.stapel}“ ${s.falsch === s.geprueft ? `liegen alle ${s.falsch}` : `liegen ${s.falsch} von ${s.geprueft}`} geprüften Briefe falsch herum. Der ganze Stapel wurde wohl verkehrt herum gescannt. Dann können auch die Trennstellen zwischen den Briefen falsch sein: Bitte ansehen, ob jede Seite zum richtigen Brief gehört.` : "";
}
