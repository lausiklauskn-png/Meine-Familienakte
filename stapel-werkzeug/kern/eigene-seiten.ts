/** 2.28.138 (Datenschutz, Fund Private Brain Pro und Datei-Organizer): ein Brief aus einem Stapel trägt nur seine eigenen Seiten.
 *  `copyPages` von pdf-lib nimmt über Links, Notizen und die Seitenangabe einer Anmerkung auch fremde Seiten samt Text und Bild mit in die Datei – nicht
 *  sichtbar, aber darin. Hier vor dem Speichern: Verweise auf Seiten, die nicht zum Ergebnis gehören, gehen weg (ein Verweis auf eine EIGENE Seite, die
 *  pdf-lib doppelt anlegt, zeigt danach auf diese); danach fällt heraus, was von der Datei aus nicht mehr erreichbar ist.
 *  Eigenständig, damit es in jeder App gilt, auch ohne den Baustein „PDF ohne Reste“. Rückgabe: Zahl der entfernten fremden Seiten. */
type Ref = object;
type Dict = { entries: () => Array<[unknown, unknown]>; get: (k: unknown) => unknown; set: (k: unknown, v: unknown) => void; delete: (k: unknown) => boolean };
type Liste = { size: () => number; get: (i: number) => unknown; remove: (i: number) => void; set: (i: number, v: unknown) => void };
type Kontext = { enumerateIndirectObjects: () => Array<[Ref, unknown]>; delete: (r: Ref) => boolean; lookup: (x: unknown) => unknown; trailerInfo: Record<string, unknown> };
type Klasse = abstract new (...a: never[]) => unknown;

export async function nurEigeneSeiten(ziel: unknown, pdfLib: unknown): Promise<number> {
  if ((globalThis as { __fremdeSeitenAlt?: boolean }).__fremdeSeitenAlt) return 0; // Gegenprobe
  const L = pdfLib as { PDFName?: { of: (s: string) => unknown }; PDFDict?: Klasse; PDFArray?: Klasse; PDFRef?: Klasse; PDFStream?: Klasse };
  const dok = ziel as { context?: Kontext; flush?: () => Promise<unknown>; getPages: () => Array<{ ref: Ref; node: Dict }> };
  if (!L.PDFName || !L.PDFDict || !L.PDFArray || !L.PDFRef || !L.PDFStream || !dok.context?.enumerateIndirectObjects) return 0;
  await dok.flush?.(); // eingebettete Schriften erst anlegen, sonst gälten sie als unerreichbar
  const ctx = dok.context, N = (s: string) => L.PDFName!.of(s), istRef = (x: unknown): x is Ref => x instanceof L.PDFRef!;
  const istDict = (x: unknown): x is Dict => x instanceof L.PDFDict!, istListe = (x: unknown): x is Liste => x instanceof L.PDFArray!;
  const inhalt = (x: unknown): unknown => (x instanceof L.PDFStream! ? (x as { dict: unknown }).dict : x);
  /** Die Inhaltsströme einer Seite: das Doppel einer eigenen Seite nennt dieselben. */
  const inhaltRefs = (s: Dict): unknown[] => { const c = s.get(N("Contents")), l = istRef(c) ? ctx.lookup(c) : c; if (istListe(l)) { const aus: unknown[] = []; for (let i = 0; i < l.size(); i++) aus.push(l.get(i)); return aus.filter(istRef); } return istRef(c) ? [c] : []; };
  const seiten = dok.getPages(), eigene = new Set<unknown>(seiten.map((s) => s.ref)), ersatz = new Map<unknown, Ref | null>();
  for (const [ref, o] of ctx.enumerateIndirectObjects()) {
    if (eigene.has(ref) || !istDict(o) || String(ctx.lookup(o.get(N("Type")))) !== "/Page") continue;
    const c = inhaltRefs(o); ersatz.set(ref, (c.length && seiten.find((s) => { const e = inhaltRefs(s.node); return c.every((x) => e.includes(x)); })?.ref) || null);
  }
  if (!ersatz.size) return 0;
  /** true = dieser Wert zeigt auf eine fremde Seite und muss beim Besitzer weg. */
  const saeubern = (x: unknown, tiefe: number): boolean => {
    const o = inhalt(x); if (tiefe > 60) return false;
    if (istDict(o)) {
      for (const [k, v] of o.entries()) {
        if (istRef(v)) { if (ersatz.has(v)) { const e = ersatz.get(v); if (e) o.set(k, e); else o.delete(k); } }
        else if (saeubern(v, tiefe + 1)) o.delete(k);
      }
      return String(o.get(N("S"))) === "/GoTo" && !o.get(N("D")); // Sprung ohne Ziel
    }
    if (istListe(o)) {
      for (let i = o.size() - 1; i >= 0; i--) {
        const v = o.get(i); if (istRef(v)) { if (!ersatz.has(v)) continue; const e = ersatz.get(v); if (e) { o.set(i, e); continue; } if (i === 0) return true; o.remove(i); } // [Seite /XYZ …] ist ein Ziel
        else if (saeubern(v, tiefe + 1)) o.remove(i);
      }
    }
    return false;
  };
  for (const [ref, o] of ctx.enumerateIndirectObjects()) if (!ersatz.has(ref)) saeubern(o, 0);
  // Anmerkungen gehören zu der Seite, auf der sie stehen
  for (const s of seiten) { const a = ctx.lookup(s.node.get(N("Annots"))); if (istListe(a)) for (let i = 0; i < a.size(); i++) { const d = ctx.lookup(a.get(i)); if (istDict(d)) d.set(N("P"), s.ref); } }
  for (const ref of ersatz.keys()) ctx.delete(ref as Ref);
  // Was jetzt niemand mehr nennt, geht mit: Text, Bilder und Notizen der fremden Seiten
  const da = new Set<unknown>(), offen: unknown[] = Object.values(ctx.trailerInfo);
  while (offen.length) {
    const x = offen.pop(); if (istRef(x)) { if (!da.has(x)) { da.add(x); offen.push(ctx.lookup(x)); } continue; }
    const o = inhalt(x); if (istDict(o)) for (const [, v] of o.entries()) offen.push(v); else if (istListe(o)) for (let i = 0; i < o.size(); i++) offen.push(o.get(i));
  }
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!da.has(ref)) ctx.delete(ref);
  return ersatz.size;
}
