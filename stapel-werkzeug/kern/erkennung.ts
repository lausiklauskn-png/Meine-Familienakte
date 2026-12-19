/**
 * Stapel trennen (Klaus 09.12.2026, Bausitzung L, Fassung 2.28.111): ein gescannter Stapel (ein PDF, mehrere Briefe) wird in Briefe geteilt.
 *
 *  1. **Trennblatt (sicher):** das ausgedruckte Trennblatt trägt einen festen QR-Code (`FA-TRENNBLATT-1`).
 *     `trennblattImBild` findet die drei Ecken des QR-Codes in einem Graubild und vergleicht das Muster mit dem bekannten – ein
 *     anderer QR-Code (z. B. Überweisungs-Code auf einer Rechnung) zählt nicht. Ohne Netz, ohne fremde Bibliothek.
 *  2. **Vorschlag ohne Trennblatt:** `schnitteVorschlagen` wertet je Seite die Zeilen der Texterkennung aus („Seite x von n“,
 *     Anrede, Anschriftfeld, Datum oben, Betreff, Gruß am Ende der Vorseite, Briefkopf). Das Ergebnis ist nur ein VORSCHLAG.
 *
 * Kern ohne Importe und ohne Browser – Teil des Stapel-Werkzeugs (in anderen Apps nur byte-gleich übernehmen, nie in der Kopie ändern).
 */

export const TRENNBLATT_INHALT = "FA-TRENNBLATT-1";
/** QR-Code Version 2, Stufe Q, Inhalt `FA-TRENNBLATT-1` (erzeugt mit qrcode.js aus Workflow PDF, `tools/trennblatt-erzeugen.mjs`). */
export const TRENNBLATT_QR = [
  "#######...#.####..#######",
  "#.....#.#..###..#.#.....#",
  "#.###.#.#...#...#.#.###.#",
  "#.###.#...#...##..#.###.#",
  "#.###.#...##..#.#.#.###.#",
  "#.....#....###.##.#.....#",
  "#######.#.#.#.#.#.#######",
  ".........#.#...##........",
  ".###.##..#.###.##.....##.",
  "##...#....##.###..##..#..",
  "..###.#....###..#.#..#.#.",
  "#..#....###.#...#..#.###.",
  "..###.#..#..#.#####.....#",
  ".#.#.#..#.#...##.#.###.#.",
  ".#.#####..#.#.#....##.##.",
  "#......##.#....######....",
  "..##..#.######.#######...",
  "........####.##.#...#.#..",
  "#######..#.##...#.#.#####",
  "#.....#.#.##.#..#...##..#",
  "#.###.#..####.#.#####.###",
  "#.###.#.#..##.##.##.....#",
  "#.###.#.#..#.#.#...###.#.",
  "#.....#.#.#.#.####.####..",
  "#######..#........####.##",
];
const N = TRENNBLATT_QR.length;
/** Verglichen wird nur der Datenteil: Ecken mit Rand, Taktlinien und Ausrichtungsmuster hat jeder QR-Code dieser Größe. */
const istDatenfeld = (r: number, c: number) => !((r < 9 && c < 9) || (r < 9 && c >= N - 8) || (r >= N - 8 && c < 9) || r === 6 || c === 6 || (r >= N - 9 && r <= N - 5 && c >= N - 9 && c <= N - 5));
/** Ab diesem Anteil gleicher Datenfelder ist es unser Trennblatt (Probe: echtes Blatt 1,0, fremder QR-Code ≈ 0,5). */
export const TRENNBLATT_SCHWELLE = 0.85;

type Grau = ArrayLike<number>;
type Punkt = { x: number; y: number; u: number; n: number };

/** Otsu-Schwelle eines Graubilds (0–255). */
function schwelle(g: Grau): number {
  const h = new Array(256).fill(0); const n = g.length;
  for (let i = 0; i < n; i += 3) h[g[i] | 0]++;
  const gesamt = h.reduce((a, b) => a + b, 0); let summe = 0; for (let i = 0; i < 256; i++) summe += i * h[i];
  let sB = 0, wB = 0, best = 0, t = 128;
  for (let i = 0; i < 256; i++) {
    wB += h[i]; if (!wB) continue; const wF = gesamt - wB; if (!wF) break;
    sB += i * h[i]; const mB = sB / wB, mF = (summe - sB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > best) { best = v; t = i; }
  }
  return Math.min(200, Math.max(60, t));
}

/** Prüft fünf Läufe auf das Verhältnis 1:1:3:1:1 der QR-Ecken. */
function ecke(l: number[]): number {
  const summe = l[0] + l[1] + l[2] + l[3] + l[4]; if (summe < 14) return 0;
  const u = summe / 7, t = u * 0.7;
  return Math.abs(l[0] - u) < t && Math.abs(l[1] - u) < t && Math.abs(l[2] - 3 * u) < 3 * t && Math.abs(l[3] - u) < t && Math.abs(l[4] - u) < t ? u : 0;
}

/** Senkrechte Gegenprobe durch (x, y): liefert die Mitte und die Feldgröße oder null. */
function senkrecht(dunkel: (x: number, y: number) => boolean, x: number, y: number, h: number, uH: number): { y: number; u: number } | null {
  if (!dunkel(x, y)) return null;
  const max = Math.ceil(uH * 6);
  let o = y; while (o > 0 && dunkel(x, o - 1) && y - o < max) o--;
  let u2 = y; while (u2 < h - 1 && dunkel(x, u2 + 1) && u2 - y < max) u2++;
  const mitte = u2 - o + 1;
  const lauf = (start: number, schritt: number, soll: boolean) => { let p = start, n = 0; while (p >= 0 && p < h && dunkel(x, p) === soll && n < max) { p += schritt; n++; } return { p, n }; };
  const a = lauf(o - 1, -1, false), b = lauf(a.p, -1, true), c = lauf(u2 + 1, 1, false), d = lauf(c.p, 1, true);
  const u = ecke([b.n, a.n, mitte, c.n, d.n]);
  return u && Math.abs(u - uH) < uH * 0.6 ? { y: (o + u2) / 2, u } : null;
}

/** Findet die drei Ecken (Suchmuster) eines QR-Codes und vergleicht das Muster mit `TRENNBLATT_QR`.
 *  `grau`: ein Wert je Bildpunkt (0 = schwarz, 255 = weiß), Breite w, Höhe h. Drehung beliebig, Spiegelung nicht. */
export function trennblattImBild(grau: Grau, w: number, h: number): { gefunden: boolean; treffer: number } {
  const t = schwelle(grau);
  const dunkel = (x: number, y: number) => grau[(y | 0) * w + (x | 0)] < t;
  const kandidaten: Punkt[] = [];
  for (let y = 0; y < h; y += 2) {
    const laeufe: number[] = [], start: number[] = []; let farbe = dunkel(0, y), n = 0;
    for (let x = 0; x < w; x++) { const d = dunkel(x, y); if (d === farbe) n++; else { laeufe.push(n); start.push(x - n); farbe = d; n = 1; } }
    laeufe.push(n); start.push(w - n);
    // erster Lauf hell oder dunkel: das Suchmuster beginnt mit dunkel
    const erstesDunkel = dunkel(0, y);
    for (let i = erstesDunkel ? 0 : 1; i + 4 < laeufe.length; i += 2) {
      const u = ecke(laeufe.slice(i, i + 5)); if (!u) continue;
      const cx = start[i + 2] + laeufe[i + 2] / 2;
      const s = senkrecht(dunkel, cx, y, h, u); if (!s) continue;
      const k = kandidaten.find((p) => Math.hypot(p.x - cx, p.y - s.y) < p.u * 3);
      if (k) { k.x = (k.x * k.n + cx) / (k.n + 1); k.y = (k.y * k.n + s.y) / (k.n + 1); k.u = (k.u * k.n + (u + s.u) / 2) / (k.n + 1); k.n++; }
      else kandidaten.push({ x: cx, y: s.y, u: (u + s.u) / 2, n: 1 });
    }
  }
  const ecken = kandidaten.filter((k) => k.n >= 2).sort((a, b) => b.n - a.n).slice(0, 12);
  let best = 0;
  for (let i = 0; i < ecken.length; i++) for (let j = 0; j < ecken.length; j++) for (let k = j + 1; k < ecken.length; k++) {
    if (i === j || i === k) continue;
    const A = ecken[i]; let B = ecken[j], C = ecken[k];
    const ab = Math.hypot(B.x - A.x, B.y - A.y), ac = Math.hypot(C.x - A.x, C.y - A.y), bc = Math.hypot(C.x - B.x, C.y - B.y);
    if (!ab || !ac || Math.abs(ab - ac) > 0.15 * ab || Math.abs(bc - Math.SQRT2 * ab) > 0.12 * bc) continue;
    const m = (ab + ac) / 2 / (N - 7), uMittel = (A.u + B.u + C.u) / 3;
    if (Math.abs(m - uMittel) > 0.45 * m) continue;
    let ux = (B.x - A.x) / (N - 7), uy = (B.y - A.y) / (N - 7), vx = (C.x - A.x) / (N - 7), vy = (C.y - A.y) / (N - 7);
    if (ux * vy - uy * vx < 0) { [B, C] = [C, B]; [ux, uy, vx, vy] = [vx, vy, ux, uy]; }
    let gleich = 0, felder = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (!istDatenfeld(r, c)) continue; felder++;
      const px = A.x + (c - 3) * ux + (r - 3) * vx, py = A.y + (c - 3) * uy + (r - 3) * vy;
      let summe = 0, zahl = 0;
      for (const [dx, dy] of [[0, 0], [-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.25]]) {
        const sx = Math.round(px + dx * (ux + vx)), sy = Math.round(py + dy * (uy + vy));
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; summe += grau[sy * w + sx]; zahl++;
      }
      const d = zahl ? summe / zahl < t : false;
      if (d === (TRENNBLATT_QR[r][c] === "#")) gleich++;
    }
    best = Math.max(best, gleich / felder);
  }
  return { gefunden: best >= TRENNBLATT_SCHWELLE, treffer: Math.round(best * 1000) / 1000 };
}

/** Fast leere Seite (Rückseite, wenn der Scanner leere Seiten nicht überspringt): weniger als 0,15 % dunkle Punkte innerhalb des Rands. */
export function leerSeite(grau: Grau, w: number, h: number): boolean {
  const rx = Math.round(w * 0.04), ry = Math.round(h * 0.04); let dunkel = 0, n = 0;
  for (let y = ry; y < h - ry; y += 2) for (let x = rx; x < w - rx; x += 2) { n++; if (grau[y * w + x] < 140) dunkel++; }
  return n > 0 && dunkel / n < 0.0015;
}

/** Anteil dunkler Punkte innerhalb des Rands (0 … 1) – für „fast leer“ (Rauschen, Lochrand, Knick). */
export function dunkelAnteil(grau: Grau, w: number, h: number): number {
  const rx = Math.round(w * 0.06), ry = Math.round(h * 0.04); let dunkel = 0, n = 0;
  for (let y = ry; y < h - ry; y += 2) for (let x = rx; x < w - rx; x += 2) { n++; if (grau[y * w + x] < 140) dunkel++; }
  return n ? Math.round(dunkel / n * 100000) / 100000 : 0;
}
/** Abdruck einer Seite: 16×16 Felder, je Feld „dunkler als der Mittelwert“ – 64 Hex-Zeichen. Gleiches Bild = (fast) gleicher Abdruck. */
export function seitenAbdruck(grau: Grau, w: number, h: number): string {
  const N = 16, m = new Float64Array(N * N);
  for (let fy = 0; fy < N; fy++) for (let fx = 0; fx < N; fx++) {
    const x0 = Math.floor(fx * w / N), x1 = Math.floor((fx + 1) * w / N), y0 = Math.floor(fy * h / N), y1 = Math.floor((fy + 1) * h / N);
    let s = 0, k = 0; for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) { s += grau[y * w + x]; k++; }
    m[fy * N + fx] = k ? s / k : 255;
  }
  const mittel = m.reduce((a, b) => a + b, 0) / m.length; let hex = "";
  for (let i = 0; i < m.length; i += 4) hex += ((m[i] < mittel ? 8 : 0) | (m[i + 1] < mittel ? 4 : 0) | (m[i + 2] < mittel ? 2 : 0) | (m[i + 3] < mittel ? 1 : 0)).toString(16);
  return hex;
}
/** Unterschiedliche Felder zweier Abdrücke (0 … 256). */
export function abdruckAbstand(a: string, b: string): number {
  let d = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } }
  return d + Math.abs(a.length - b.length) * 4;
}

/** Aufschrift des Trennblatts in der Texterkennung (falls der QR-Code nicht lesbar ist): „TRENNBLATT“ und dazu die feste Kennung,
 *  ein Satz der Anleitung oder ein Wort der App (`worte`, aus ihrem Anschluss – z. B. ihr Name auf dem Blatt). */
export function istTrennblattText(text: string, worte: readonly string[] = []): boolean {
  const t = text.toUpperCase().replace(/\s+/g, " ");
  const kennung = /FA-TRENNBLATT|ZWISCHEN ZWEI BRIEFE|DIESES BLATT WEG/.test(t) || worte.some((w) => !!w.trim() && t.includes(w.trim().toUpperCase()));
  return /TRENN\s?BLATT/.test(t) && kennung;
}

// ---------- Vorschlag ohne Trennblatt ----------

export type Zeile = { text: string; /** Lage oben in % der Seitenhöhe (0 = oberer Rand) */ y: number;
  /** Lage links, Breite, Höhe in % (Texterkennung/Textebene; für die Markierung der Suche, fehlt bei alten Ständen) */ x?: number; w?: number; h?: number;
  /** unsichere Wörter der Texterkennung: Anfang und Länge im Text (zum Prüfen im PDF-Leser) */ unsicher?: Array<{ s: number; l: number; b?: { x: number; y: number; w: number; h: number } }> };

/** Ein Wort korrigieren (`neu` = Ersatz) oder als richtig bestätigen (`neu` = null): Text und Lage der übrigen unsicheren Wörter werden nachgezogen. */
export function wortKorrigieren(z: Zeile, s: number, l: number, neu: string | null): Zeile {
  const rest = (z.unsicher || []).filter((u) => u.s !== s);
  if (neu === null || neu === z.text.slice(s, s + l)) return { ...z, unsicher: rest.length ? rest : undefined };
  const d = neu.length - l;
  const verschoben = rest.map((u) => u.s > s ? { ...u, s: u.s + d } : u); // Wort-Box (b) bleibt
  return { ...z, text: z.text.slice(0, s) + neu + z.text.slice(s + l), unsicher: verschoben.length ? verschoben : undefined };
}
/** Zahl der unsicheren Wörter auf allen Seiten. */
export const unsichereZahl = (seiten: Array<{ zeilen: Zeile[] | null }>) => seiten.reduce((n, x) => n + (x.zeilen || []).reduce((m, z) => m + (z.unsicher?.length || 0), 0), 0);
export type Seite = { zeilen: Zeile[] | null; trennblatt?: boolean; leer?: boolean; /** dunkle Punkte 0 … 1 */ dunkel?: number; /** seitenAbdruck */ abdruck?: string };

// ---------- Seiten weglassen (Klaus 09.12.: „überflüssige Seiten gleich dort löschen“) ----------
export type WegGrund = "Trennblatt" | "leer" | "fast leer" | "doppelt eingezogen";
/** Fast leer: kaum Dunkles (Rauschen, Lochrand) und kein lesbarer Text. */
export const FAST_LEER = 0.006;
const DOPPELT_BIS = 6;
const BEILAGE = /\b(gutschein|rabatt|sonderangebot|angebot gilt|jetzt bestellen|newsletter|gewinnspiel|aktion(?:spreis)?|sparen sie|nur für kurze zeit|werbung|prospekt)\b/gi;
/** Vorschläge zum Weglassen: Trennblatt, leer, fast leer, doppelt eingezogen (gleiches Bild direkt hintereinander) – diese sind vorab
 *  grau markiert (mit Rückgängig). Beilage/Werbung nur als Hinweis (`beilage`), nie von selbst weg. */
export function wegVorschlagen(seiten: Seite[], vorschlag?: Pick<Vorschlag, "weg">): { weg: Map<number, WegGrund>; beilage: number[] } {
  const weg = new Map<number, WegGrund>(), beilage: number[] = [];
  seiten.forEach((s, i) => {
    const text = (s.zeilen || []).map((z) => z.text).join(" ");
    const lesbar = text.replace(/[^\p{L}\p{N}]/gu, "").length;
    if (s.trennblatt) weg.set(i, "Trennblatt");
    else if (s.leer || vorschlag?.weg.has(i)) weg.set(i, "leer");
    else if (s.dunkel !== undefined && s.dunkel < FAST_LEER && lesbar < 15) weg.set(i, "fast leer");
    else if (i > 0 && s.abdruck && seiten[i - 1].abdruck && !weg.has(i - 1) && abdruckAbstand(s.abdruck, seiten[i - 1].abdruck!) <= DOPPELT_BIS
      && (!s.zeilen || !seiten[i - 1].zeilen || text === (seiten[i - 1].zeilen || []).map((z) => z.text).join(" "))) weg.set(i, "doppelt eingezogen");
    else if ((text.match(BEILAGE) || []).length >= 2) beilage.push(i);
  });
  return { weg, beilage };
}
// ---------- Rückseiten mit Kleingedrucktem (Paket 119 Punkt 10, HS2 14.12.2026) ----------
// Rückseiten, auf denen nur AGB, Datenschutzhinweise oder andere Rechtstexte stehen, sind kein neuer Brief: Vorschlag „an den
// vorherigen Brief anhängen“ (ab Werk) oder „weglassen“; die Wahl merkt sich die App je Art (Lernpaar) und schlägt sie das nächste Mal vor.
export type KleinArt = "AGB" | "Datenschutz" | "Rechtliches";
export type KleinWahl = "anhaengen" | "weglassen";
const KLEIN: Array<[KleinArt, RegExp]> = [
  ["AGB", /\b(allgemeinen? geschäftsbedingungen|agb|vertragsbedingungen|lieferbedingungen|zahlungsbedingungen|eigentumsvorbehalt|gewährleistung|gerichtsstand|erfüllungsort)\b/gi],
  ["Datenschutz", /\b(datenschutz\w*|dsgvo|ds-gvo|datenschutz-grundverordnung|personenbezogenen? daten|betroffenenrechte?|verantwortliche[rn]? (?:stelle|im sinne)|art\.?\s*1[345]\b|auskunftsrecht|widerspruchsrecht|aufsichtsbehörde)\b/gi],
  ["Rechtliches", /\b(widerrufsbelehrung|widerrufsrecht|widerrufsfrist|muster-widerrufsformular|verbraucherinformation\w*|haftungsausschluss|rechtliche hinweise|informationspflicht\w*|streitbeilegung|schlichtungsstelle|salvatorische)\b/gi],
];
/** Ist die Seite eine Rückseite nur mit Kleingedrucktem? Mindestens 3 verschiedene Fachbegriffe, kein Briefanfang (Anrede, Anschrift, Betreff). */
export function kleingedrucktArt(s: Seite): KleinArt | null {
  if (!s.zeilen?.length || s.trennblatt || s.leer) return null;
  const text = s.zeilen.map((z) => z.text).join(" ");
  const treffer = KLEIN.map(([art, re]) => [art, new Set((text.match(re) || []).map((w) => w.toLowerCase().replace(/\s+/g, " ")))] as const);
  const alle = treffer.reduce((n, [, w]) => n + w.size, 0);
  if (alle < 3) return null;
  const m = seiteMerkmale(s.zeilen);
  if (m.anrede || m.anschrift || m.betreff) return null;
  return [...treffer].sort((a, b) => b[1].size - a[1].size)[0][0];
}
/** Alle Rückseiten mit Kleingedrucktem (nicht die erste Seite, nicht schon weggelassene). */
export function kleingedrucktFinden(seiten: Seite[], weg: Iterable<number> = []): Array<{ seite: number; art: KleinArt }> {
  const w = new Set(weg), aus: Array<{ seite: number; art: KleinArt }> = [];
  seiten.forEach((s, i) => { if (i === 0 || w.has(i)) return; const art = kleingedrucktArt(s); if (art) aus.push({ seite: i, art }); });
  return aus;
}
/** Wahl anwenden: „anhaengen“ nimmt einen vorgeschlagenen Schnitt vor der Seite weg (ein sicherer Schnitt – Trennblatt – bleibt),
 *  „weglassen“ lässt die Seite weg. Gibt neue Schnitte und Weglassungen zurück (nichts wird verändert). */
export function kleingedrucktAnwenden<S extends string>(schnitte: Map<number, S>, weg: Map<number, string>, seite: number, wahl: KleinWahl): { schnitte: Map<number, S>; weg: Map<number, string> } {
  const s2 = new Map(schnitte), w2 = new Map(weg);
  if (wahl === "anhaengen") { if (s2.get(seite) !== "sicher") s2.delete(seite); if (w2.get(seite) === "Kleingedrucktes") w2.delete(seite); }
  else w2.set(seite, "Kleingedrucktes");
  return { schnitte: s2, weg: w2 };
}

export type Merkmale = {
  seiteVon?: { x: number; n: number }; seiteNr?: number; anrede: boolean; gruss: boolean; anschrift: boolean;
  datumOben: boolean; betreff: boolean; kopf: string[];
  /** 2.28.120: Vertragskopf oben („Darlehensvertrag“, „Versicherungsschein“, „Kontoeröffnung“ …), seine Nummer und sein Datum (TT.MM.JJ) */
  vertrag?: string; vertragNr?: string; datum?: string;
  /** Seite mit Kleingedrucktem/Bedingungen (AGB, Widerruf, Kündigungsrecht, Anlage, Paragraphen) – kein Schnitt bei Anrede/Gruß */
  klein?: boolean;
  /** 2.28.129 (HS5/Klaus 19.12., Werkstattrechnungen): Rechnungsnummer oben („Rechnung 0050122378“, „Rechnungsnummer: RE-2026-17“) */
  belegNr?: string;
};
export type SchnittArt = "sicher" | "vorschlag";
export type Vorschlag = {
  /** Schnitt vor Seite i (0-basiert, 1 … n-1) */
  schnitte: Map<number, SchnittArt>;
  /** weggelassene Seiten (Trennblatt, leere Seite daneben) */
  weg: Set<number>;
  /** Gründe je Schnitt (für die Prüfung, nicht in der Oberfläche) */
  gruende: Map<number, string[]>;
  mitTrennblatt: boolean;
};

const SEITE_VON = /\b(?:Seite|Blatt|S\.)\s*(\d{1,2})\s*(?:von|\/|aus|of)\s*(\d{1,2})\b/i;
const SEITE_NR = /\bSeite\s*(\d{1,2})\b/i;
const MINUS_NR = /^[-–]\s*(\d{1,2})\s*[-–]$/;
const ANREDE = /\b(Sehr geehrte|Guten Tag|Liebe[rs]?\s|Hallo\s)/i;
const GRUSS = /(Mit freundlichen Gr|Freundliche Gr|Hochachtungsvoll|Viele Gr|Beste Gr|Mit besten Gr|Herzliche Gr|Freundlichen Gru)/i;
const PLZ_ORT = /\b\d{5}\s+[A-ZÄÖÜ][A-Za-zÄÖÜäöüß.-]{2,}/;
const DATUM = /\b(\d{1,2}\.\s?\d{1,2}\.\s?(19|20)?\d{2}|\d{1,2}\.\s?(Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+(19|20)\d{2})\b/i;
const BETREFF = /^(Betreff|Betr\.|Ihr Zeichen|Unser Zeichen|Ihre Nachricht|Kundennummer|Kunden-Nr|Rechnungsnummer|Rechnung Nr|Aktenzeichen|Az\.|Vertragsnummer|Versicherungsnummer|Mitgliedsnummer|Steuernummer)\b/i;
// 2.28.120 Vertragstrennung (Klaus' Tablet-Test der 119): ein Vertrag beginnt mit seinem Kopf; AGB, Bedingungen, Widerruf, Anlagen gehören
// dazu bis zum nächsten Vertragskopf. Neuer Vertrag desselben Absenders: neuer Kopf mit anderem Datum oder anderer Vertragsnummer.
const VERTRAG_KOPF = /^(?:[A-ZÄÖÜ][\wäöüß-]*\s){0,2}?((?:[A-ZÄÖÜ][a-zäöüß]+)?(?:vertrag|versicherungsvertrag)|Versicherungsschein|Versicherungspolice|Police|Kontoeröffnung(?:santrag)?|Eröffnungsantrag|Antrag auf (?:Konto|Depot)?eröffnung|Depoteröffnung|Kreditkartenvertrag)\b(?!s?nummer|s?-?nr|spartner|sbeginn|sende|slaufzeit)/i;
const VERTRAG_NR = /\b(?:vertrags|konto|versicherungs(?:schein)?|darlehens|kredit|police)[-\s]*(?:nummer|nr\.?)\s*[:.]?\s*([A-Z0-9][A-Z0-9/.-]{2,24})/i;
const KLEIN_KOPF = /^(?:(?:allgemeine|besondere|zusätzliche|sonder)\s+)?(?:geschäfts|vertrags|versicherungs|kredit|konto|darlehens)?bedingungen\b|^widerruf|^kündigung(?:srecht|sfristen)\b|^anlage\b|^anhang\b|^preis-?\s*und\s*leistungsverzeichnis|^datenschutzhinweis|^informationen? (?:zum|über) (?:den )?datenschutz|^merkblatt|^produktinformationsblatt|^europäische standardinformation/i;
const BELEG_NR = /^Rechnung(?:s-?(?:nummer|nr\.?))?\s*(?:Nr\.?|Nummer)?\s*[:.]?\s*((?:[A-Z]{1,4}-?)?\d[\d/-]{4,15}\d)\b/i;
const PARAGRAPH = /^(§\s*\d+|\d+(\.\d+)+\s|\(\d+\)\s|nr\.\s*\d+\s)/i;
const kurzDatum = (t: string) => { const m = t.match(/\b(\d{1,2})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(?:19|20)?(\d{2})\b/); return m ? `${Number(m[1])}.${Number(m[2])}.${m[3]}` : undefined; };
const kopfWorte = (zeilen: Zeile[]) => [...new Set(zeilen.filter((z) => z.y < 14).flatMap((z) => z.text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9äöüß]+/)).filter((w) => w.length >= 4 && !/^\d+$/.test(w)))];

export function seiteMerkmale(zeilen: Zeile[]): Merkmale {
  const m: Merkmale = { anrede: false, gruss: false, anschrift: false, datumOben: false, betreff: false, kopf: kopfWorte(zeilen) };
  for (const z of zeilen) {
    const t = z.text.trim();
    const sv = t.match(SEITE_VON);
    if (sv && !m.seiteVon) { const x = Number(sv[1]), n = Number(sv[2]); if (x >= 1 && n >= x && n <= 60) m.seiteVon = { x, n }; }
    if (!sv && m.seiteNr === undefined) { const s = t.match(SEITE_NR) || (z.y < 12 || z.y > 88 ? t.match(MINUS_NR) : null); if (s) m.seiteNr = Number(s[1]); }
    if (z.y < 65 && ANREDE.test(t)) m.anrede = true;
    if (GRUSS.test(t)) m.gruss = true;
    if (z.y >= 8 && z.y <= 45 && PLZ_ORT.test(t)) m.anschrift = true;
    if (z.y < 45 && DATUM.test(t)) m.datumOben = true;
    if (z.y < 60 && BETREFF.test(t)) m.betreff = true;
    if (z.y < 35 && !m.vertrag && t.split(/\s+/).length <= 8) { const v = t.match(VERTRAG_KOPF); if (v) m.vertrag = v[1]; }
    if (z.y < 50 && !m.vertragNr) { const n = t.match(VERTRAG_NR); if (n) m.vertragNr = n[1].replace(/[.-]+$/, ""); }
    if (z.y < 45 && !m.datum && DATUM.test(t)) m.datum = kurzDatum(t);
    if (z.y < 60 && !m.belegNr && !(globalThis as { __belegNrAus?: boolean }).__belegNrAus) { const b = t.match(BELEG_NR); if (b) m.belegNr = b[1].replace(/[\s-]/g, "").toUpperCase(); }
  }
  // Rechnungsnummer im Block rechts: Wort und Nummer als zwei Spalten derselben Zeile („Rechnung“ … „0050122378“)
  if (!m.belegNr && !(globalThis as { __belegNrAus?: boolean }).__belegNrAus) {
    const reihen = new Map<number, Zeile[]>(); for (const z of zeilen) if (z.y < 60) { const k = Math.round(z.y); reihen.set(k, [...(reihen.get(k) || []), z]); }
    for (const r of reihen.values()) { const b = r.sort((a, b) => (a.x || 0) - (b.x || 0)).map((z) => z.text.trim()).join(" ").match(BELEG_NR); if (b) { m.belegNr = b[1].replace(/[\s-]/g, "").toUpperCase(); break; } }
  }
  const text = zeilen.map((z) => z.text).join(" ");
  const fach = KLEIN.reduce((n, [, re]) => n + new Set((text.match(re) || []).map((w) => w.toLowerCase())).size, 0);
  m.klein = fach >= 2 || zeilen.some((z) => KLEIN_KOPF.test(z.text.trim())) || zeilen.filter((z) => PARAGRAPH.test(z.text.trim())).length >= 3;
  return m;
}

/** Ab dieser Punktzahl schlägt das Werkzeug vor Seite i einen Schnitt vor. */
export const SCHNITT_AB = 4;

/** Punkte für „vor Seite i beginnt ein neuer Brief“ samt Gründen. */
export function schnittPunkte(vorher: Merkmale | null, jetzt: Merkmale, briefAnfang: Merkmale | null, vertrag: Merkmale | null = null): { punkte: number; gruende: string[] } {
  let p = 0; const g: string[] = [];
  const add = (n: number, grund: string) => { p += n; g.push(`${n > 0 ? "+" : ""}${n} ${grund}`); };
  if (vertrag) {
    // ein Vertrag läuft: neuer Kopf mit anderer Nummer oder anderem Datum = neuer Vertrag; Kleingedrucktes gehört immer dazu
    if (jetzt.vertrag) {
      const nrBeide = !!(jetzt.vertragNr && vertrag.vertragNr);
      if (nrBeide && jetzt.vertragNr !== vertrag.vertragNr) { add(SCHNITT_AB + 2, "neuer Vertragskopf (andere Nummer)"); return { punkte: p, gruende: g }; }
      if (nrBeide) { add(-SCHNITT_AB - 4, "Kopf desselben Vertrags (gleiche Nummer)"); return { punkte: p, gruende: g }; }
      if (jetzt.datum && vertrag.datum && jetzt.datum !== vertrag.datum) { add(SCHNITT_AB + 2, "neuer Vertragskopf (anderes Datum)"); return { punkte: p, gruende: g }; }
      if (jetzt.anschrift || jetzt.anrede || jetzt.vertrag.toLowerCase() !== (vertrag.vertrag || "").toLowerCase()) { add(SCHNITT_AB + 1, "neuer Vertragskopf"); return { punkte: p, gruende: g }; }
      add(-SCHNITT_AB - 4, "Kopf desselben Vertrags"); return { punkte: p, gruende: g };
    }
    if (jetzt.klein) { add(-SCHNITT_AB - 4, "Bedingungen/Kleingedrucktes gehören zum Vertrag"); return { punkte: p, gruende: g }; }
    add(-2, "Vertrag läuft");
  } else if (jetzt.vertrag) add(4, "Vertragskopf");
  // 2.28.129: gleiche Rechnungsnummer wie die Vorseite = Folgeseite derselben Rechnung (auch ohne „Seite k von n“); eine andere = neue Rechnung.
  // Ausnahme: Anrede oder neues Anschriftfeld mit anderem Datum (z. B. Mahnung, die die alte Rechnungsnummer nennt) – dann zählen die übrigen Merkmale.
  if (vorher?.belegNr && jetzt.belegNr) {
    if (jetzt.belegNr === vorher.belegNr && !jetzt.anrede && !(jetzt.anschrift && jetzt.datum && vorher.datum && jetzt.datum !== vorher.datum)) { add(-SCHNITT_AB - 4, `gleiche Rechnungsnummer ${jetzt.belegNr}`); return { punkte: p, gruende: g }; }
    if (jetzt.belegNr !== vorher.belegNr) add(SCHNITT_AB, `neue Rechnungsnummer ${jetzt.belegNr}`);
  }
  if (jetzt.seiteVon) { if (jetzt.seiteVon.x === 1) add(6, "Seite 1 von n"); else add(-8, `Seite ${jetzt.seiteVon.x} von ${jetzt.seiteVon.n}`); }
  else if (jetzt.seiteNr !== undefined) { if (jetzt.seiteNr === 1) add(2, "Seite 1"); else add(-4, `Seite ${jetzt.seiteNr}`); }
  if (vorher?.seiteVon && vorher.seiteVon.x < vorher.seiteVon.n) add(-6, "Vorseite: es folgen weitere Seiten");
  if (vorher?.seiteVon && vorher.seiteVon.x === vorher.seiteVon.n) add(2, "Vorseite war die letzte Seite");
  if (jetzt.anrede) add(3, "Anrede");
  if (jetzt.anschrift) add(2, "Anschriftfeld");
  if (jetzt.datumOben) add(1, "Datum oben");
  if (jetzt.betreff) add(1, "Betreff/Zeichen");
  if (vorher?.gruss) add(2, "Gruß auf der Vorseite");
  if (briefAnfang && jetzt.kopf.length >= 2 && briefAnfang.kopf.length >= 2) {
    const a = new Set(briefAnfang.kopf), gleich = jetzt.kopf.filter((w) => a.has(w)).length / Math.min(a.size, jetzt.kopf.length);
    if (gleich < 0.2 && (jetzt.anrede || jetzt.anschrift)) add(1, "anderer Briefkopf");
  }
  return { punkte: p, gruende: g };
}

// ---------- 2.28.122 (HS4 Punkt 3): wiederkehrende Kopfzeile ----------
// Eine große Überschrift oben (Dokumentart: „Jährliche Mitteilung“, „Entgeltabrechnung für Januar 2026“ …), ohne Jahr/Monat/Zahlen
// verglichen. Kommt sie im Stapel mindestens zweimal vor (gleicher Briefkopf), beginnt mit JEDEM Vorkommen ein Brief und zwischen zwei
// Vorkommen wird NICHT geschnitten (Pensionskasse je „Jährliche Mitteilung“, Gehaltsabrechnungen je Monat). Ein Monats- bzw. Jahreswechsel
// bestätigt den Schnitt; gleicher Zeitraum oder „Seite 2 von n“ = Folgeseite desselben Briefs.
const MONATE = "januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember|jan|feb|mär|apr|jun|jul|aug|sep|sept|okt|nov|dez";
const MONAT_RE = new RegExp(`\\b(${MONATE})\\.?\\b`, "i");
const DOKART = /(mitteilung|abrechnung|bescheid|bescheinigung|nachweis|information|übersicht|uebersicht|auszug|rechnung|aufstellung|meldung|bestätigung|bestaetigung|benachrichtigung)/i;
export type Kopfzeile = { text: string; norm: string; zeit: string | null };
const MONATS_NR: Record<string, number> = { jan: 1, feb: 2, mär: 3, maer: 3, mar: 3, apr: 4, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, nov: 11, dez: 12 };
/** Zeitraum aus der Überschrift: „2026-01“, „2026“, „01“ (Monat ohne Jahr) oder null. */
function zeitraum(t: string): string | null {
  const m = t.match(MONAT_RE), j = t.match(/\b(19|20)\d{2}\b/), mm = t.match(/\b(0?[1-9]|1[0-2])\s?[./]\s?((?:19|20)\d{2})\b/);
  const monat = m ? MONATS_NR[m[1].toLowerCase().slice(0, 3).replace("mae", "maer")] || MONATS_NR[m[1].toLowerCase().slice(0, 3)] : mm ? Number(mm[1]) : 0;
  const jahr = j ? j[0] : mm ? mm[2] : "";
  if (monat && jahr) return `${jahr}-${String(monat).padStart(2, "0")}`;
  if (jahr) return jahr;
  if (monat) return String(monat).padStart(2, "0");
  return null;
}
/** Überschrift ohne Jahr, Monat, Zahlen, Satzzeichen – zum Vergleich. */
export function kopfzeileNorm(t: string): string {
  return t.toLowerCase().normalize("NFC").replace(new RegExp(`\\b(${MONATE})\\.?\\b`, "gi"), " ").replace(/\d+/g, " ").replace(/[^a-zäöüß ]+/g, " ")
    .replace(/\b(für|fuer|vom|zum|zur|im|in|des|der|den|monat|jahr|stand|per|ab|bis)\b/g, " ").replace(/\s+/g, " ").trim();
}
/** Große Überschrift oben einer Seite (Dokumentart), sonst null. Größe aus der Zeilenhöhe der Erkennung (h), sonst nur die Art. */
export function kopfzeileVon(zeilen: Zeile[] | null): Kopfzeile | null {
  if (!zeilen?.length) return null;
  const hoehen = zeilen.map((z) => z.h || 0).filter((h) => h > 0).sort((a, b) => a - b);
  const mitte = hoehen.length ? hoehen[Math.floor(hoehen.length / 2)] : 0;
  let best: { z: Zeile; wert: number } | null = null;
  for (const z of zeilen) {
    const t = z.text.trim(); if (z.y > 40 || t.length < 6 || t.length > 70) continue;
    const woerter = t.split(/\s+/).length; if (woerter > 9) continue;
    if (!DOKART.test(t) || ANREDE.test(t) || GRUSS.test(t) || BETREFF.test(t) || PLZ_ORT.test(t) || SEITE_VON.test(t)) continue;
    // Anlage/Beilage/Fortsetzung ist nie der Anfang eines Briefs (Fund CI 16.12.: „Anlage: Übersicht“ 6× im großen Stapel löschte alle Schnitte dazwischen)
    if (/^(anlage|anlagen|beilage|anhang|fortsetzung)\b/i.test(t)) continue;
    // eine Überschrift ist kein Satz: kein Punkt am Ende, keine Satzwörter (sonst wäre „Die Berechnung entnehmen Sie bitte der Übersicht.“ eine)
    if (/[.:,;]$/.test(t) || /\b(sie|wir|ihr|ihre|ihnen|bitte|haben|hat|wird|werden|ist|sind|entnehmen|erhalten|teilen|möchten|können)\b/i.test(t)) continue;
    if (!z.h && woerter > 6) continue;
    const gross = mitte && z.h ? z.h / mitte : 1;
    if (mitte && gross < 1.25) continue; // mit Zeilenhöhen: nur deutlich größere Schrift
    const wert = gross * 10 - z.y / 10;
    if (!best || wert > best.wert) best = { z, wert };
  }
  if (!best) return null;
  const norm = kopfzeileNorm(best.z.text); if (norm.length < 5) return null;
  return { text: best.z.text.trim(), norm, zeit: zeitraum(best.z.text) };
}
/** Briefköpfe zweier Seiten gleich genug (Absender)? kopfWorte = Wörter im obersten Streifen. */
const gleicherKopf = (a: string[], b: string[]) => { if (!a.length || !b.length) return true; const x = new Set(a); return b.filter((w) => x.has(w)).length / Math.min(a.length, b.length) >= 0.4; };

/** Gruppen wiederkehrender Kopfzeilen: Seiten (0-basiert) je Gruppe, nur ab zwei Vorkommen. */
export function wiederkehrendeKopfzeilen(seiten: Seite[]): Array<{ norm: string; text: string; seiten: number[] }> {
  const kz = seiten.map((s) => s.trennblatt || s.leer ? null : kopfzeileVon(s.zeilen));
  const kopf = seiten.map((s) => s.zeilen ? kopfWorte(s.zeilen) : []);
  const gruppen: Array<{ norm: string; text: string; seiten: number[] }> = [];
  for (const [i, k] of kz.entries()) {
    if (!k) continue;
    const g = gruppen.find((x) => x.norm === k.norm && gleicherKopf(kopf[x.seiten[0]], kopf[i]));
    if (g) g.seiten.push(i); else gruppen.push({ norm: k.norm, text: k.text, seiten: [i] });
  }
  return gruppen.filter((g) => g.seiten.length >= 2);
}

/** Schnitte für einen Stapel. Mit Trennblatt: nur dort (sicher), Trennblatt und leere Nachbarseiten fallen weg.
 *  Ohne: Vorschläge aus den Merkmalen der Texterkennung; leere Seiten gehören zur Vorseite. */
export function schnitteVorschlagen(seiten: Seite[]): Vorschlag {
  const schnitte = new Map<number, SchnittArt>(), weg = new Set<number>(), gruende = new Map<number, string[]>();
  const n = seiten.length;
  const trenn = seiten.map((s, i) => s.trennblatt ? i : -1).filter((i) => i >= 0);
  if (trenn.length) {
    for (const t of trenn) {
      weg.add(t);
      // leere Rückseite des Trennblatts (Scanner ohne „leere Seiten überspringen“) fällt mit weg
      for (let j = t + 1; j < n && seiten[j].leer && !seiten[j].trennblatt; j++) weg.add(j);
    }
    for (let i = 1; i < n; i++) {
      if (weg.has(i)) continue;
      let j = i - 1; while (j >= 0 && weg.has(j) && !seiten[j].trennblatt) j--;
      if (j >= 0 && seiten[j].trennblatt) { schnitte.set(i, "sicher"); gruende.set(i, ["Trennblatt"]); }
    }
    return { schnitte, weg, gruende, mitTrennblatt: true };
  }
  const merk = seiten.map((s) => s.zeilen && !s.leer ? seiteMerkmale(s.zeilen) : null);
  let anfang: Merkmale | null = merk[0];
  let letzte: Merkmale | null = merk[0];
  let vertrag: Merkmale | null = merk[0]?.vertrag ? merk[0] : null;
  for (let i = 1; i < n; i++) {
    const m = merk[i]; if (!m) continue; // leere oder ungelesene Seite: gehört zum laufenden Brief
    const { punkte, gruende: g } = schnittPunkte(letzte, m, anfang, vertrag);
    if (punkte >= SCHNITT_AB) { schnitte.set(i, "vorschlag"); gruende.set(i, g); anfang = m; vertrag = m.vertrag ? m : null; }
    letzte = m;
  }
  // 2.28.122: wiederkehrende Kopfzeile – mit jedem Vorkommen beginnt ein Brief, dazwischen kein Schnitt
  if (!(globalThis as { __kopfzeileAus?: boolean }).__kopfzeileAus) for (const g of wiederkehrendeKopfzeilen(seiten)) {
    const kz = g.seiten.map((i) => ({ i, k: kopfzeileVon(seiten[i].zeilen)!, m: merk[i] }));
    const anfaenge: number[] = [];
    for (const [j, x] of kz.entries()) {
      const vor = j > 0 ? kz[j - 1] : null;
      const folge = (x.m?.seiteVon && x.m.seiteVon.x > 1) || (x.m?.seiteNr !== undefined && x.m.seiteNr > 1);
      const gleicheZeit = !!vor && !!x.k.zeit && x.k.zeit === vor.k.zeit;
      // 2.28.129: dieselbe Rechnungsnummer wie die vorige Seite mit dieser Kopfzeile = Folgeseite derselben Rechnung
      const davor = x.i > 0 ? merk[x.i - 1] : null;
      const gleicheNr = !!x.m?.belegNr && x.m.belegNr === davor?.belegNr && !x.m.anrede && !(x.m.anschrift && x.m.datum && davor.datum && x.m.datum !== davor.datum);
      // nur eine Seite mit Briefanfang zählt (Anrede, Anschriftfeld, Datum oben, „Seite 1 von n“) – sonst ist es eine Folge- oder Anlagenseite
      const beginnt = !!x.m && (x.m.anrede || x.m.anschrift || x.m.datumOben || x.m.seiteVon?.x === 1);
      if (beginnt && !gleicheNr && (anfaenge.length === 0 || (!folge && !gleicheZeit))) anfaenge.push(x.i);
    }
    if (anfaenge.length < 2) continue;
    // zwischen dem ersten und dem letzten Anfang: schwache Schnitte fallen weg; ein deutlicher Briefanfang (Anrede, „Seite 1 von n“, Vertragskopf,
    // anderer Briefkopf, eigene andere Überschrift) schneidet weiter – dort liegt ein anderer Brief dazwischen (Fund CI 16.12., großer Stapel)
    const erster = anfaenge[0], letzter = anfaenge[anfaenge.length - 1];
    const deutlich = (i: number) => { const u = kopfzeileVon(seiten[i].zeilen); return (!!u && u.norm !== g.norm) || (gruende.get(i) || []).some((x) => /Anrede|Seite 1|Vertragskopf|anderer Briefkopf|Kopfzeile/.test(x)); };
    for (let i = erster + 1; i <= letzter; i++) if (!anfaenge.includes(i) && schnitte.has(i) && !deutlich(i)) { schnitte.delete(i); gruende.delete(i); }
    for (const x of kz) if (anfaenge.includes(x.i) && x.i > 0) { schnitte.set(x.i, "vorschlag"); gruende.set(x.i, [`wiederkehrende Kopfzeile „${x.k.text}“ (${anfaenge.length}× im Stapel)`]); }
    // nach dem letzten Vorkommen: Folgeseiten gehören dazu, bis ein deutlicher Briefanfang kommt (Anrede, „Seite 1 von n“, Vertragskopf, anderer Briefkopf)
    for (let i = letzter + 1; i < n; i++) {
      if (!schnitte.has(i)) continue;
      const eigeneUeberschrift = kopfzeileVon(seiten[i].zeilen); // eigene Überschrift (z. B. „Rechnung“) = anderer Brief
      if ((eigeneUeberschrift && eigeneUeberschrift.norm !== g.norm) || (gruende.get(i) || []).some((x) => /Anrede|Seite 1|Vertragskopf|anderer Briefkopf|Kopfzeile/.test(x))) break;
      schnitte.delete(i); gruende.delete(i);
    }
  }
  return { schnitte, weg, gruende, mitTrennblatt: false };
}

/** Teile (Seitennummern 0-basiert) aus Schnitten und weggelassenen Seiten; leere Teile fallen weg. */
export function teileAusSchnitten(n: number, schnitte: Iterable<number>, weg: Iterable<number> = []): number[][] {
  const s = new Set(schnitte), w = new Set(weg), teile: number[][] = [];
  let aktuell: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i > 0 && s.has(i) && aktuell.length) { teile.push(aktuell); aktuell = []; }
    if (!w.has(i)) aktuell.push(i);
  }
  if (aktuell.length) teile.push(aktuell);
  return teile;
}

/** Name eines Teils: „<Name ohne .pdf> – Brief 2 von 3.pdf“. */
export function teilName(name: string, nr: number, anzahl: number): string {
  const basis = name.replace(/\.pdf$/i, "").trim() || "Stapel";
  return `${basis} – Brief ${nr} von ${anzahl}.pdf`;
}
