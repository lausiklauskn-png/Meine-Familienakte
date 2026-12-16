// 2.28.122: Wortlaut der Laufzeile – ohne React/CSS, damit auch der Motor (nachtlauf.ts, Node-Proben) ihn nutzt.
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
