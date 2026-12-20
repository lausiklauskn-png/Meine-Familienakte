/** 2.28.131 (HS5/Klaus 20.12.2026): Titel wandern mit. Benennt der Nutzer einen Brief um („Kontoauszug · Santander · 03/2015“), wird daraus ein Muster:
 *  Teile, die aus den eigenen Angaben des Briefs stammen (Art, Absender, Person, Datum, Zeitraum), wechseln; alles andere bleibt fester Text. Für alle
 *  Briefe derselben Gruppe (gleiche Art + gleicher Absender oder gleiche starke Kennung/Konto) entsteht so ein Titel aus ihren eigenen Angaben.
 *  Meister im Organizer-Kern; die Familienakte zieht ihn byte-gleich nach (Akte-Bibliothek). Ohne Oberfläche, ohne Netz, ohne Importe. */

export type TitelDaten = { art?: string; absender?: string; person?: string; datum?: string /* ISO JJJJ-MM-TT */; zeitraum?: { von: string; bis: string } };
export type TitelFeld = "art" | "absender" | "person" | "datum" | "zeitraum";
/** `quelle` beim Datum: das Briefdatum (ab Werk), oder Anfang/Ende des Zeitraums (Kontoauszug „03/2015“ aus „vom 01.03. bis 31.03.2015“). */
export type TitelTeil = { fest: string } | { feld: TitelFeld; format?: string; quelle?: "datum" | "von" | "bis" };
export type TitelMuster = { fassung: 1; teile: TitelTeil[] };

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MON_KURZ = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
/** Datums-Schreibweisen, längste zuerst (damit „31.03.2015“ nicht als „03.2015“ erkannt wird). */
// Dateinamen kennen kein „/“ – „03/2015“ wird beim Umbenennen „03 2015“; darum auch „MM JJJJ“ und „MM-JJJJ“
export const DATUM_FORMATE = ["TT.MM.JJJJ", "T.M.JJJJ", "Monat JJJJ", "Mon JJJJ", "MM/JJJJ", "M/JJJJ", "MM.JJJJ", "MM-JJJJ", "MM JJJJ", "JJJJ-MM", "MM/JJ", "JJJJ"] as const;

/** ISO-Datum in einer Schreibweise; null bei ungültigem Datum. */
export function datumText(iso: string | undefined, format: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); if (!m) return null;
  const [, j, mo, t] = m, mi = Number(mo);
  switch (format) {
    case "TT.MM.JJJJ": return `${t}.${mo}.${j}`;
    case "T.M.JJJJ": return `${Number(t)}.${mi}.${j}`;
    case "Monat JJJJ": return `${MONATE[mi - 1]} ${j}`;
    case "Mon JJJJ": return `${MON_KURZ[mi - 1]} ${j}`;
    case "MM/JJJJ": return `${mo}/${j}`;
    case "M/JJJJ": return `${mi}/${j}`;
    case "MM.JJJJ": return `${mo}.${j}`;
    case "MM-JJJJ": return `${mo}-${j}`;
    case "MM JJJJ": return `${mo} ${j}`;
    case "JJJJ-MM": return `${j}-${mo}`;
    case "MM/JJ": return `${mo}/${j.slice(2)}`;
    case "JJJJ": return j;
    default: return null;
  }
}
const zeitraumText = (z: TitelDaten["zeitraum"]) => (z ? `${datumText(z.von, "TT.MM.JJJJ")}–${datumText(z.bis, "TT.MM.JJJJ")}` : null);
const klein = (s: string) => s.toLocaleLowerCase("de");

/** Muster aus einem neuen Titel und den Angaben des Briefs. null, wenn kein Teil wechselt (dann gibt es nichts weiterzugeben). */
export function titelMusterLernen(neuerTitel: string, d: TitelDaten): TitelMuster | null {
  // Endung beginnt mit Buchstaben („.pdf“) – „.2015“ am Ende ist ein Datum, keine Endung
  const titel = String(neuerTitel || "").replace(/\.[a-z][a-z0-9]{1,4}$/i, "").trim(); if (!titel) return null;
  // Kandidaten: jeder wechselnde Wert mit seinem Text; längere zuerst, Datum nach Text (Absender „Bank 2015“ vor „2015“)
  const kand: Array<{ text: string; teil: TitelTeil }> = [];
  const zr = zeitraumText(d.zeitraum); if (zr) kand.push({ text: zr, teil: { feld: "zeitraum" } });
  for (const f of ["absender", "person", "art"] as const) { const v = (d[f] || "").trim(); if (v.length >= 2 && !/^unbekannt$/i.test(v)) kand.push({ text: v, teil: { feld: f } }); }
  // Datum: zuerst das Briefdatum, dann Ende, dann Anfang des Zeitraums – derselbe Text zählt nur einmal (der erste gewinnt)
  const gesehen = new Set<string>();
  for (const [quelle, iso] of [["datum", d.datum], ["bis", d.zeitraum?.bis], ["von", d.zeitraum?.von]] as const)
    for (const fm of DATUM_FORMATE) { const t = datumText(iso, fm); if (t && !gesehen.has(t)) { gesehen.add(t); kand.push({ text: t, teil: quelle === "datum" ? { feld: "datum", format: fm } : { feld: "datum", format: fm, quelle } }); } }
  kand.sort((a, b) => b.text.length - a.text.length);
  const teile: TitelTeil[] = []; let rest = titel, wechselt = false;
  while (rest) {
    let best: { pos: number; k: typeof kand[number] } | null = null;
    for (const k of kand) {
      const i = klein(rest).indexOf(klein(k.text)); if (i < 0) continue;
      // nur ganze Wörter/Zahlen (kein „2015“ in „20150“, kein „Bank“ in „Banking“)
      const vor = rest[i - 1] || " ", nach = rest[i + k.text.length] || " ";
      if (/[\p{L}\d]/u.test(vor) || /[\p{L}\d]/u.test(nach)) continue;
      if (!best || i < best.pos) best = { pos: i, k };
    }
    if (!best) { teile.push({ fest: rest }); break; }
    if (best.pos) teile.push({ fest: rest.slice(0, best.pos) });
    teile.push(best.k.teil); wechselt = true;
    rest = rest.slice(best.pos + best.k.text.length);
  }
  return wechselt ? { fassung: 1, teile } : null;
}

/** Titel eines anderen Briefs aus dem Muster und SEINEN Angaben; null, wenn eine wechselnde Angabe fehlt (dann nicht umbenennen). */
export function titelAusMuster(m: TitelMuster, d: TitelDaten): string | null {
  let aus = "";
  for (const t of m.teile) {
    if ("fest" in t) { aus += t.fest; continue; }
    const iso = t.feld !== "datum" ? undefined : t.quelle === "von" ? d.zeitraum?.von : t.quelle === "bis" ? d.zeitraum?.bis : d.datum || d.zeitraum?.bis;
    const v = t.feld === "datum" ? datumText(iso, t.format || "TT.MM.JJJJ") : t.feld === "zeitraum" ? zeitraumText(d.zeitraum) : (d[t.feld] || "").trim();
    if (!v || /^unbekannt$/i.test(v)) return null;
    aus += v;
  }
  return aus.replace(/\s+/g, " ").trim() || null;
}

const norm = (s?: string) => klein(String(s || "")).replace(/[^a-zäöüß0-9]/g, "");
/** Gleiche Gruppe: gleiche Art und (gleicher Absender oder eine gemeinsame starke Kennung, z. B. dasselbe Konto). `kennungen` = dieselben Werte wie beim
 *  Vorbild-Abgleich: `kennungenVon(d).map(kennungHash)` aus lib/vorbild.ts (Konto, Personal-, Kunden-, Vertragsnummer …). */
export function gleicheGruppe(a: TitelDaten & { kennungen?: string[] }, b: TitelDaten & { kennungen?: string[] }): boolean {
  if (!a.art || norm(a.art) !== norm(b.art)) return false;
  if (a.absender && norm(a.absender) && norm(a.absender) === norm(b.absender) && !/^unbekannt$/i.test(a.absender)) return true;
  return !!a.kennungen?.length && !!b.kennungen?.some((k) => a.kennungen!.includes(k));
}
