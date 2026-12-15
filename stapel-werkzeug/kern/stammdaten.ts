/**
 * 2.28.121 B Punkt 12 (Klaus 15.12.2026 über HS2): Stammdaten der Personen als Wörterbuch beim Lesen. Namen und Anschrift gelten als
 * bekannte Wörter (nicht unsicher); Steuer-ID, Sozialversicherungs-/Rentenversicherungsnummer und IBAN werden per Prüfziffer berichtigt:
 *   • nur wenn ein Fenster der Zeile bis auf typische Verwechslungen (O/0, I/l/1, B/8, S/5, Z/2, G/6) genau EINER gespeicherten Nummer
 *     entspricht → automatisch berichtigt (gleich lang, markiert, rückgängig über die Markierung);
 *   • ein Zeichen anders, aber keine Verwechslung → nur Vorschlag (nicht ersetzt);
 *   • ist die gelesene Nummer selbst gültig, ist es eine andere Nummer → nichts.
 * Ohne Importe, für alle Apps gleich. Die Stammdaten kommen von der App herein und gehen nie ins Netz.
 */
export type StammArt = "iban" | "steuerid" | "svnr";
export type Stamm = { woerter: string[]; nummern: Array<{ art: StammArt; wert: string; wer: string }> };
export type StammTreffer = { s: number; l: number; alt: string; neu: string; art: StammArt; wer: string; auto: boolean };

const kompakt = (s: string) => s.replace(/[\s.-]/g, "").toUpperCase();

/** IBAN: Länge 15–34, Prüfsumme mod 97 = 1. */
export function ibanGueltig(roh: string): boolean {
  const s = kompakt(roh);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rest = 0; for (const ch of r) rest = (rest * 10 + Number(ch)) % 97;
  return rest === 1;
}
/** Steuer-ID (11 Ziffern, erste nicht 0, Prüfziffer ISO 7064 MOD 11,10). */
export function steuerIdGueltig(roh: string): boolean {
  const s = kompakt(roh); if (!/^[1-9]\d{10}$/.test(s)) return false;
  let p = 10; for (let i = 0; i < 10; i++) { let x = (Number(s[i]) + p) % 10; if (x === 0) x = 10; p = (2 * x) % 11; }
  let pz = 11 - p; if (pz === 10) pz = 0; return pz === Number(s[10]);
}
/** Sozialversicherungs-/Rentenversicherungsnummer: 2 Ziffern Bereich, 6 Ziffern Geburtsdatum, Buchstabe, 2 Ziffern, Prüfziffer. */
export function svNrGueltig(roh: string): boolean {
  const s = kompakt(roh); if (!/^\d{8}[A-Z]\d{3}$/.test(s)) return false;
  const b = String(s.charCodeAt(8) - 64).padStart(2, "0");
  const z = (s.slice(0, 8) + b + s.slice(9, 11)).split("").map(Number);
  const g = [2, 1, 2, 5, 7, 1, 2, 1, 2, 1, 2, 1];
  let summe = 0; z.forEach((d, i) => { const p = d * g[i]; summe += Math.floor(p / 10) + (p % 10); });
  return summe % 10 === Number(s[11]);
}
export const nummerGueltig = (art: StammArt, s: string) => art === "iban" ? ibanGueltig(s) : art === "steuerid" ? steuerIdGueltig(s) : svNrGueltig(s);

const VERWECHSELT: Record<string, string> = { O: "0", D: "0", Q: "0", I: "1", L: "1", T: "1", B: "8", S: "5", Z: "2", G: "6" };
const gleichArtig = (a: string, b: string) => a === b || VERWECHSELT[a] === b || VERWECHSELT[b] === a || (VERWECHSELT[a] && VERWECHSELT[a] === VERWECHSELT[b]);

/** Alle Fenster einer Zeile, die einer gespeicherten Nummer bis auf Verwechslungen entsprechen. Gleiche Länge – die Lage in der Zeile bleibt. */
export function stammZeile(zeile: string, stamm: Stamm): { text: string; treffer: StammTreffer[] } {
  const zeichen: Array<{ c: string; i: number }> = [];
  for (let i = 0; i < zeile.length; i++) if (/[A-Za-z0-9]/.test(zeile[i])) zeichen.push({ c: zeile[i].toUpperCase(), i });
  const treffer: StammTreffer[] = [];
  for (const n of stamm.nummern) {
    const soll = kompakt(n.wert); if (soll.length < 8 || !nummerGueltig(n.art, soll)) continue;
    for (let a = 0; a + soll.length <= zeichen.length; a++) {
      // nur an Wortanfängen beginnen (kein Fenster mitten in einer längeren Zahl)
      const vor = zeichen[a].i > 0 ? zeile[zeichen[a].i - 1] : " "; if (/[A-Za-z0-9]/.test(vor)) continue;
      const fenster = zeichen.slice(a, a + soll.length);
      const nach = zeile[fenster[fenster.length - 1].i + 1] || " "; if (/[A-Za-z0-9]/.test(nach)) continue;
      const lesung = fenster.map((x) => x.c).join("");
      if (lesung === soll) continue;
      let verwechslung = 0, fremd = 0;
      for (let k = 0; k < soll.length; k++) if (lesung[k] !== soll[k]) { if (gleichArtig(lesung[k], soll[k])) verwechslung++; else fremd++; }
      if (fremd > 1 || verwechslung + fremd > 3) continue;
      if (nummerGueltig(n.art, lesung)) continue; // gültig gelesen → eine andere Nummer
      const s = fenster[0].i, e = fenster[fenster.length - 1].i + 1;
      treffer.push({ s, l: e - s, alt: zeile.slice(s, e), neu: "", art: n.art, wer: n.wer, auto: fremd === 0 });
      // das berichtigte Stück: Zeichen für Zeichen an den gelesenen Stellen (Leerzeichen bleiben)
      const neu = zeile.slice(s, e).split(""); fenster.forEach((x, k) => { neu[x.i - s] = soll[k]; });
      treffer[treffer.length - 1].neu = neu.join("");
    }
  }
  // eindeutig: derselbe Ort darf nur EINE Nummer treffen; sonst nur Vorschlag
  for (const t of treffer) if (treffer.some((u) => u !== t && u.s < t.s + t.l && t.s < u.s + u.l && u.neu !== t.neu)) t.auto = false;
  let text = zeile;
  for (const t of treffer.filter((x) => x.auto).sort((a, b) => b.s - a.s)) text = text.slice(0, t.s) + t.neu + text.slice(t.s + t.l);
  return { text, treffer };
}

/** Stammdaten aus den Personen der App: Namen/Anschrift als Wörter, Nummern mit Art (nur gültige). */
export function stammAusPersonen(personen: Array<{ name: string; strasse?: string; ort?: string; nummern: Array<{ art: string; wert: string }> }>): Stamm {
  const woerter = new Set<string>(); const nummern: Stamm["nummern"] = [];
  for (const p of personen) {
    for (const w of [p.name, p.strasse || "", p.ort || ""].join(" ").split(/[\s,]+/)) if (/^\p{L}[\p{L}-]{2,}$/u.test(w)) woerter.add(w);
    for (const n of p.nummern) {
      const art: StammArt | null = /iban/i.test(n.art) || /^[A-Z]{2}\d{2}/i.test(kompakt(n.wert)) && kompakt(n.wert).length >= 15 ? "iban" : /steuer/i.test(n.art) ? "steuerid" : /sozial|renten/i.test(n.art) ? "svnr" : null;
      if (art && nummerGueltig(art, n.wert)) nummern.push({ art, wert: kompakt(n.wert), wer: p.name });
    }
  }
  return { woerter: [...woerter], nummern };
}
