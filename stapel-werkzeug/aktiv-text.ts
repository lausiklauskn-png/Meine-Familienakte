// 2.28.122: Wortlaut der Laufzeile – ohne React/CSS, damit auch der Motor (nachtlauf.ts, Node-Proben) ihn nutzt.
/** 2.28.123 (Klaus 17.12.): „Keine Bewegung“ und „Neu starten“ erst nach 5 min echter Ruhe – vorher nie (2.28.122: 60 s). */
export const HAENGT_AB = 300000;
/** „PDF 4 von 97 · Seite 12 von 40 · Name.pdf“ – EIN Wortlaut für jede Laufzeile (Stapel-Fenster, Hintergrund, Organizer). */
export function laufText(t: { pdf?: number; pdfs?: number; seite?: number; seiten?: number; speichern?: { k: number; n: number }; name?: string; zusatz?: string }): string {
  const x: string[] = [];
  if (t.pdfs) x.push(`PDF ${Math.max(1, t.pdf || 1)} von ${t.pdfs}`);
  if (t.speichern) x.push(`Briefe speichern ${t.speichern.k} von ${t.speichern.n}`);
  else if (t.seiten) x.push(`Seite ${t.seite || 0} von ${t.seiten}`);
  if (t.name) x.push(t.name);
  if (t.zusatz) x.push(t.zusatz);
  return x.join(" · ");
}

/** 2.28.123 (Klaus 17.12.): Kurzform der Laufzeile – „PDF 70/93 · speichert 2/9“ bzw. „liest S. 23/40“; Name und Zusatz stehen hinter ▾. */
export function laufKurz(t: { pdf?: number; pdfs?: number; seite?: number; seiten?: number; speichern?: { k: number; n: number }; erkennen?: boolean }): string {
  const x: string[] = [];
  if (t.pdfs) x.push(`PDF ${Math.max(1, t.pdf || 1)}/${t.pdfs}`);
  if (t.speichern) x.push(`speichert ${t.speichern.k}/${t.speichern.n}`);
  else if (t.seiten) x.push(`${t.erkennen ? "erkennt" : "liest"} S. ${Math.max(0, t.seite || 0)}/${t.seiten}`);
  return x.join(" · ");
}

/** 2.28.123 (HS4, Klaus' Foto bei 280 px): Kurzform aus dem langen Wortlaut („PDF 71 von 93 · Briefe speichern 3 von 6 · Name.pdf“ →
 *  „PDF 71/93 · speichert 3/6“). So wird jede Laufzeile kurz, auch wenn der Aufrufer (Organizer vor dem Pin, Hintergrund-Zeilen aus einem
 *  Rahmen) nur den langen Text gibt. Ohne erkennbaren Stand: undefined (dann bleibt der Text, mit „…“ gekürzt). */
export function kurzAus(text: unknown): string | undefined {
  if (typeof text !== "string") return undefined;
  const pdf = /PDF (\d+) von (\d+)/.exec(text), sp = /Briefe speichern (\d+) von (\d+)/.exec(text), se = /Seite (\d+) von (\d+)/.exec(text);
  if (!pdf && !sp && !se) return undefined;
  const k = laufKurz({ ...(pdf ? { pdf: +pdf[1], pdfs: +pdf[2] } : {}), ...(sp ? { speichern: { k: +sp[1], n: +sp[2] } } : se ? { seite: +se[1], seiten: +se[2] } : {}) });
  // 2.28.130 (Tempo): die geschätzte Restzeit bleibt auch in der Kurzform stehen („PDF 51/122 · liest S. 21/71 · Rest ≈ 9 h“)
  const rest = /Rest ≈ ([^·]+?)\s*(?:·|$)/.exec(text);
  return k ? (rest ? `${k} · Rest ≈ ${rest[1].trim()}` : k) : undefined;
}

/** „2 min“, „45 s“ – Dauer für die Laufzeile (ab einer Minute in ganzen Minuten). */
export function dauerText(ms: number): string { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min`; }
/** Was gerade passiert, wenn ein Schritt lange dauert: „liest Seite 43 … (seit 2 min)“ – nie „hängt“. */
export function phaseText(phase: string | undefined, seitMs: number): string { return `${phase || "arbeitet"} … (seit ${dauerText(seitMs)})`; }
/** Wirklich keine Bewegung (kein Herzschlag, keine neue Seite): „Keine Bewegung seit 5 min“. */
export function stillText(seitMs: number): string { return `Keine Bewegung seit ${dauerText(seitMs)}`; }
/** Phase aus dem Stand des Lesens: „liest Seite 43“, „erkennt Text auf Seite 43“, „schreibt Brief 5 von 14“. */
export function phaseVon(t: { seite?: number; seiten?: number; erkennen?: boolean; speichern?: { k: number; n: number } }): string | undefined {
  if (t.speichern) return `schreibt Brief ${Math.min(t.speichern.k + 1, t.speichern.n)} von ${t.speichern.n}`;
  if (!t.seiten) return t.erkennen ? "erkennt Text" : undefined;
  const nr = Math.max(1, Math.min(t.seite || 0, t.seiten)); // `seite` = die Seite, an der gerade gearbeitet wird (wie in laufText)
  return t.erkennen ? `erkennt Text auf Seite ${nr}` : `liest Seite ${nr}`;
}
