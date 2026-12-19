/**
 * Lese-Dienste des Stapel-Werkzeugs: jeden Stapel einmal lesen (Seite für Seite, gemerkt im Gerätespeicher, Abbrechen und Fortsetzen,
 * mehrere Zuhörer), Teile zerlegen, Seiten zeichnen, unsichere Wörter korrigieren. Was nur die App weiß (Name des Speichers, pdf.js,
 * pdf-lib, Texterkennung, Wachhalten, Vorschlag je Brief, Name des Programms), gibt ihr Anschluss hinein: `stapelDienste(optionen)`.
 */
import { herzschlag } from "./herzschlag.ts";
import type { LeserSeite } from "./pdf-leser";
import { StapelAbgebrochen, lernpaareAnwenden, woerterbuchErgaenzen, stapelAnalysieren, stapelZerlegen, teilText, wortKorrigieren, type Lernpaar, type PdfJs, type PdfLib, type StapelAnalyse, type StapelSeite, type LeseStand, type TeilVorschlag, type Zeile } from "./kern/index.ts";

export type Wachhalten = { start: (t: string) => Promise<unknown>; update: (t: string, seite: number, n: number) => Promise<unknown>; stop: () => Promise<unknown> };
export type DiensteOptionen = {
  /** Name der IndexedDB für gelesene Seiten (je App eigener Name) */
  speicherName: string;
  /** Name des Programms (Hersteller der zerlegten Teile) */
  programm: string;
  pdfjs: () => Promise<PdfJs>;
  pdfLib: () => Promise<PdfLib>;
  /** Texterkennung einer Seite */
  ocr: (c: HTMLCanvasElement) => Promise<Zeile[]>;
  /** Gerät wach halten, solange gelesen wird (Android: Dauer-Meldung) */
  wach?: () => Promise<Wachhalten>;
  /** Wörter auf dem Trennblatt der App (z. B. ihr Name), für die Texterkennung des Blatts */
  trennblattWorte?: readonly string[];
  /** Vorschlag je Brief nach den Regeln der App */
  vorschlag?: (text: string, name: string) => Promise<TeilVorschlag>;
  /** Lernpaare aus „Text mit KI prüfen“ (nur auf dem Gerät) – die Texterkennung wendet sie beim Lesen an (Paket 119 Punkt 7) */
  lernpaare?: () => readonly Lernpaar[];
  /** 2.28.120: vorhandene Textschicht nutzen, wenn sie taugt (Vorgabe ja); false = „Immer selbst lesen“ */
  textNutzen?: () => boolean;
  /** 2.28.120 (HS2): Texterkennung derselben Seite mit „Genau“ (automatischer Lauf: schlecht gelesene Seite einmal nachlesen); null = schon „Genau“ */
  ocrGenau?: (c: HTMLCanvasElement) => Promise<Zeile[] | null>;
  /** 2.28.120: vom Nutzer als richtig bestätigte Wörter (nur auf dem Gerät) – beim nächsten Lesen nicht mehr unsicher */
  woerter?: { lesen: () => readonly string[]; merken: (neu: string[]) => void };
};

/** Seitenverhältnis (Höhe ÷ Breite) aus dem Bildchen des Kerns – ohne es zu laden (JPEG-Kopf), sonst A4. */
export function bildVerhaeltnis(url: string): number {
  try { const b = atob(url.slice(url.indexOf(",") + 1, url.indexOf(",") + 1 + 4000)); for (let i = 2; i < b.length - 9; i++) if (b.charCodeAt(i) === 0xff && (b.charCodeAt(i + 1) & 0xf0) === 0xc0 && b.charCodeAt(i + 1) !== 0xc4 && b.charCodeAt(i + 1) !== 0xc8 && b.charCodeAt(i + 1) !== 0xcc) { const h = (b.charCodeAt(i + 5) << 8) | b.charCodeAt(i + 6), w = (b.charCodeAt(i + 7) << 8) | b.charCodeAt(i + 8); if (w && h) return h / w; } } catch { /* A4 */ }
  return 1.414;
}

export function stapelDienste(o: DiensteOptionen) {
  try { woerterbuchErgaenzen(o.woerter?.lesen() || []); } catch { /* ohne gemerkte Wörter */ }
  const woerterMerken = (w: string[]) => { const k = w.map((x) => x.trim()).filter((x) => x.length >= 3 && !/\d/.test(x)); if (!k.length) return; woerterbuchErgaenzen(k); try { o.woerter?.merken(k); } catch { /* nur in dieser Sitzung */ } };
  const stapelSchluessel = (f: Pick<File, "name" | "size">) => `${f.name}|${f.size}`;
  const analysen = new Map<string, Promise<StapelAnalyse>>();
  const texte = new Map<string, string>();

  // ---------- Fortsetzen nach Unterbrechung: jede gelesene Seite liegt im Gerätespeicher (IndexedDB), bis der Stapel fertig ist ----------
  const DB = o.speicherName, FACH = "seiten";
  function db(): Promise<IDBDatabase | null> {
    return new Promise((ok) => {
      try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(FACH); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); }
    });
  }
  /** 2.28.114: vor dieser Fassung gemerkte Seiten tragen unsichere Wörter ohne Wort-Box (Lage nur geschätzt, Klaus 10.12.2026: Strich weit
   *  neben dem Wort) – solche Seiten werden einmal neu gelesen, damit die Markierung am Wort sitzt. */
  const veraltet = (s: StapelSeite | undefined) => !!s && !(s as { wb?: number }).wb && !!(s as { zeilen?: Array<{ unsicher?: Array<{ b?: unknown }> }> }).zeilen?.some((z) => z.unsicher?.some((u) => !u.b));
  async function gemerkteSeiten(k: string, n: number): Promise<Array<StapelSeite | undefined>> {
    const d = await db(); if (!d) return [];
    try {
      return await new Promise((ok) => {
        const t = d.transaction(FACH, "readonly"), f = t.objectStore(FACH), out: Array<StapelSeite | undefined> = [];
        for (let i = 0; i < n; i++) { const r = f.get(`${k}#${i}`); r.onsuccess = () => { out[i] = veraltet(r.result as StapelSeite | undefined) ? undefined : r.result as StapelSeite | undefined; }; }
        t.oncomplete = () => ok(out); t.onerror = () => ok([]);
      });
    } finally { d.close(); }
  }
  async function seiteMerken(k: string, i: number, s: StapelSeite) {
    const d = await db(); if (!d) return;
    try { await new Promise<void>((ok) => { const t = d.transaction(FACH, "readwrite"); t.objectStore(FACH).put({ ...s, wb: 1 }, `${k}#${i}`); t.oncomplete = () => ok(); t.onerror = () => ok(); }); } finally { d.close(); }
  }
  /** Nach dem Ablegen: gemerkte Seiten eines Stapels freigeben. */
  async function stapelVergessen(file: Pick<File, "name" | "size">) {
    const k = stapelSchluessel(file); const d = await db(); if (!d) return;
    try { await new Promise<void>((ok) => { const t = d.transaction(FACH, "readwrite"); t.objectStore(FACH).delete(IDBKeyRange.bound(`${k}#`, `${k}#\uffff`)); t.oncomplete = () => ok(); t.onerror = () => ok(); }); } finally { d.close(); }
  }
  /** Wie viele Seiten eines Stapels schon gelesen und gemerkt sind (für „fortsetzen“). */
  async function stapelGemerkt(file: Pick<File, "name" | "size">, n: number) { return (await gemerkteSeiten(stapelSchluessel(file), n)).filter(Boolean).length; }

  /** Text eines Teils nach Berichtigungen (Weg „Texterkennung prüfen“) – `stapelText` liefert danach diesen. */
  const stapelTextSetzen = (file: Pick<File, "name" | "size">, text: string) => { texte.set(stapelSchluessel(file), text); };

  /** Zusammengeführte Datei: ihre Seiten sind schon gelesen (aus den Quell-Stapeln) – vorab merken, dann liest `stapelLesen` nichts neu
   *  (der Text je Seite wandert mit, keine zweite Texterkennung). */
  async function stapelVorbelegen(file: Pick<File, "name" | "size">, seiten: StapelSeite[]) {
    const k = stapelSchluessel(file);
    for (const [i, s] of seiten.entries()) await seiteMerken(k, i, s);
  }

  const halt = new Set<string>();
  type Hoerer = (t: string, stand?: LeseStand) => void;
  const zuhoerer = new Map<string, Set<Hoerer>>();
  const letzterStand = new Map<string, [string, LeseStand | undefined]>();
  /** „Abbrechen“: das Lesen hält vor der nächsten Seite an; Gelesenes bleibt gemerkt. */
  /** 2.28.122: je Stapel der laufende Lesevorgang – „sofort“ beendet ihn auf der Stelle (auch wenn eine Seite hängt) */
  const laeufe = new Map<string, { nr: number; sofort: (e: Error) => void }>();
  let laufNr = 0;
  /** Anhalten vor der nächsten Seite. `sofort` (2.28.122, „Neu starten“ bei echtem Stillstand): das Lesen endet gleich mit
   *  StapelAbgebrochen; ein danach neu gestartetes Lesen derselben Datei macht ab den gemerkten Seiten weiter. Der alte Lauf hört an der
   *  nächsten Prüfstelle auf und räumt nichts des neuen weg. */
  function stapelAbbrechen(file: Pick<File, "name" | "size">, sofort = false) {
    const k = stapelSchluessel(file); halt.add(k);
    if (!sofort || (globalThis as { __stapelNeuAlt?: boolean }).__stapelNeuAlt) return; // Gegenprobe: alter Stand wartet auf die nächste Seite
    const l = laeufe.get(k); if (!l) return;
    laeufe.delete(k); analysen.delete(k); zuhoerer.delete(k); letzterStand.delete(k); halt.delete(k);
    l.sofort(new StapelAbgebrochen(0));
  }
  /** Nur Proben: die nächsten n Texterkennungen hängen (kehren nie zurück) */
  const probeHaengt = () => { const g = globalThis as { __stapelOcrHaengt?: number }; if (g.__stapelOcrHaengt && g.__stapelOcrHaengt > 0) { g.__stapelOcrHaengt--; return new Promise<never>(() => undefined); } return null; };

  /** Nur Proben: die nächste Texterkennung rechnet `__stapelOcrLang` ms und meldet dabei jede halbe Sekunde einen Herzschlag
   *  (wie der Fortschritt der echten Erkennung) – eine lange Seite, kein Stillstand. */
  const probeLang = async () => { const g = globalThis as { __stapelOcrLang?: number }; const ms = g.__stapelOcrLang; if (!ms) return; g.__stapelOcrLang = 0;
    const bis = Date.now() + ms; while (Date.now() < bis) { herzschlag(); await new Promise((ok) => setTimeout(ok, 500)); } };

  /** Einmal je Datei (Name+Größe); weitere Aufrufe bekommen dasselbe Ergebnis. Seite für Seite, mit Fortsetzen, Abbrechen und
   *  (Android) Dauer-Meldung, damit das Lesen bei ausgeschaltetem Bildschirm weiterläuft. */
  function stapelLesen(file: File, fortschritt?: (t: string, stand?: LeseStand) => void, lo: { signal?: AbortSignal; /** HS2: automatischer Lauf – schlecht gelesene Seite einmal mit „Genau“ nachlesen */ nachlesen?: boolean } = {}): Promise<StapelAnalyse> {
    const k = stapelSchluessel(file);
    // Mehrere Zuhörer je Stapel (Hintergrund und offenes Werkzeug zugleich); wer später dazukommt, sieht gleich den letzten Stand.
    let h = zuhoerer.get(k); if (!h) { h = new Set(); zuhoerer.set(k, h); }
    if (fortschritt) { h.add(fortschritt); const l = letzterStand.get(k); if (l) fortschritt(l[0], l[1]); }
    let p = analysen.get(k);
    if (!p) {
      const alle = h;
      halt.delete(k);
      const nr = ++laufNr; let sofort!: (e: Error) => void;
      const abgebrochen = new Promise<never>((_, nein) => { sofort = nein; });
      laeufe.set(k, { nr, sofort });
      const meiner = () => laeufe.get(k)?.nr === nr;
      const innen = (async () => {
        const pdfjs = await o.pdfjs();
        const arbeitDienst = o.wach ? await o.wach() : { start: async () => undefined, update: async () => undefined, stop: async () => undefined };
        // 2.28.124 (große Scans): EINE Kopie der Datei, die ohne weitere Kopie an pdf.js geht; gemerkte Seiten lädt der Kern, sobald die
        //   Seitenzahl feststeht (vorher: Datei + Kopie zum Zählen + Kopie zum Lesen ≈ dreifache Dateigröße im Speicher).
        await arbeitDienst.start(`Stapel „${file.name}“ wird gelesen`);
        try {
          const a = await stapelAnalysieren(new Uint8Array(await file.arrayBuffer()), {
            pdfjs, vorherLaden: (n) => gemerkteSeiten(k, n), bytesAbgeben: true, abbrechen: () => !meiner() || halt.has(k), signal: lo.signal, trennblattWorte: o.trennblattWorte,
            seiteFertig: (i, s) => seiteMerken(k, i, s),
            fortschritt: (t, st) => { if (!meiner()) return; letzterStand.set(k, [t, st]); alle.forEach((f) => f(t, st)); if (st) void arbeitDienst.update(t, st.seite, st.n); },
            ocr: async (c) => { const h2 = probeHaengt(); if (h2) await h2; await probeLang(); return lernpaareAnwenden(await o.ocr(c), o.lernpaare?.() || []); },
            textNutzen: o.textNutzen ? o.textNutzen() : true,
            // 2.28.130: `__stapelNachlesen` nur für die Messung (tests/ui/lesetempo-messung): Hybrid auch im Fenster „Stapel prüfen“
            ...((lo.nachlesen || (globalThis as { __stapelNachlesen?: boolean }).__stapelNachlesen) && o.ocrGenau ? { nachlesen: async (c: HTMLCanvasElement) => { const z = await o.ocrGenau!(c); return z ? lernpaareAnwenden(z, o.lernpaare?.() || []) : null; } } : {}),
          });
          // Für die Proben (tests/ui/stapel-trennen.test.mjs): was der Kern je Seite gesehen hat – ohne Bilder.
          (globalThis as { __stapelProbe?: unknown }).__stapelProbe = { name: file.name, gelesen: a.gelesen, seiten: a.seiten.map((s) => ({ trennblatt: s.trennblatt, leer: s.leer, qr: s.qr, zeilen: s.zeilen, schlecht: s.schlecht, nachgelesen: s.nachgelesen, direktGenau: s.direktGenau })), schnitte: a.schnitte };
          return a;
        } finally { if (meiner()) { laeufe.delete(k); halt.delete(k); letzterStand.delete(k); zuhoerer.delete(k); } await arbeitDienst.stop(); }
      })();
      innen.catch(() => undefined); // nach „sofort“ endet der alte Lauf still
      const q = Promise.race([innen, abgebrochen]); p = q;
      analysen.set(k, q); q.catch(() => { if (analysen.get(k) === q) analysen.delete(k); });
    }
    return p;
  }

  /** Zerlegt und merkt den Text je Teil (für Fristen und Vorschlag). Namen: „… – Brief 2 von 3.pdf“. */
  /** Zerlegt in Teile. `jeTeil` (2.28.122, große Dateien): jeder Teil geht sofort an die App (anlegen, schreiben, freigeben) und wird
   *  nicht gesammelt – dann ist die Rückgabe leer. */
  async function stapelTeilen(file: File, analyse: StapelAnalyse, teile: number[][], name: (nr: number, anzahl: number) => string, drehung: Record<number, number> = {}, jeTeil?: (datei: File, i: number) => Promise<void>): Promise<File[]> {
    (globalThis as { __stapelTeile?: unknown }).__stapelTeile = teile.map((t) => ({ seiten: t, drehung: t.map((x) => drehung[x] || 0) })); // für die Probe pdf-leser
    const alsDatei = (b: Uint8Array, i: number) => {
      const f = new File([b as BlobPart], name(i + 1, teile.length), { type: "application/pdf", lastModified: Date.now() });
      const t = teilText(analyse, teile[i]); if (t.trim()) texte.set(stapelSchluessel(f), t);
      return f;
    };
    const quelle = new Uint8Array(await file.arrayBuffer());
    // 2.28.122: gescannte Seiten (Texterkennung) bekommen ihre erkannten Zeilen als unsichtbare Textschicht – der Teil ist durchsuchbar
    const zeilen = (x: number) => ((globalThis as { __teilTextschichtAus?: boolean }).__teilTextschichtAus ? null : analyse.seiten[x]?.ocr ? analyse.seiten[x].zeilen : null); // Schalter nur für die Gegenprobe
    if (jeTeil) { await stapelZerlegen(quelle, teile, await o.pdfLib(), drehung, o.programm, (b, i) => jeTeil(alsDatei(b, i), i), zeilen); return []; }
    return (await stapelZerlegen(quelle, teile, await o.pdfLib(), drehung, o.programm, undefined, zeilen)).map(alsDatei);
  }

  /** Schon gelesener Text eines Teils oder ganzen Stapels; null = nicht gelesen (dann liest die App selbst). */
  async function stapelText(file: Pick<File, "name" | "size">): Promise<string | null> {
    const k = stapelSchluessel(file);
    if (texte.has(k)) return texte.get(k)!;
    const a = await analysen.get(k)?.catch(() => null); if (!a || a.gelesen === "nur-trennblatt") return null;
    const t = teilText(a, a.seiten.map((_, i) => i)); return t.trim() ? t : null;
  }

  /** Vorschlag je Brief – rechnet die App (ihre Regeln); ohne sie nur Titel aus dem Namen. */
  const briefVorschlag = (text: string, name: string): Promise<TeilVorschlag> => o.vorschlag ? o.vorschlag(text, name) : Promise.resolve({ datum: null, absender: "", titel: name.replace(/\.pdf$/i, ""), bereich: "", art: "", termine: [] });

  // ---------- Zeichnen für den PDF-Leser (pdf-leser.tsx): nur sichtbare Seiten, ein geöffnetes Dokument je Datei ----------
  type LeserDok = { numPages: number; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number; rotation?: number }) => { width: number; height: number }; render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void>; cancel?: () => void } }>; destroy?: () => Promise<void> };
  const offen = new Map<string, Promise<LeserDok>>();
  function leserDok(file: File): Promise<LeserDok> {
    const k = stapelSchluessel(file);
    let p = offen.get(k);
    if (!p) {
      p = (async () => { const pdfjs = await o.pdfjs() as unknown as { getDocument: (x: { data: Uint8Array }) => { promise: Promise<LeserDok> } }; return pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; })();
      offen.set(k, p); p.catch(() => offen.delete(k));
      // höchstens zwei Dokumente offen halten (Speicher bei 100+ Seiten)
      while (offen.size > 2) { const [alt, ap] = offen.entries().next().value!; offen.delete(alt); void ap.then((d) => d.destroy?.()).catch(() => undefined); }
    }
    return p;
  }
  /** Seite i (0-basiert) in `breite` Bildpunkten, gedreht um `drehung` Grad, auf die Leinwand zeichnen. */
  async function stapelSeiteZeichnen(file: File, i: number, c: HTMLCanvasElement, breite: number, drehung = 0) {
    const d = await leserDok(file); const s = await d.getPage(i + 1);
    const v1 = s.getViewport({ scale: 1, rotation: drehung }); const vp = s.getViewport({ scale: breite / v1.width, rotation: drehung });
    const neu = document.createElement("canvas"); neu.width = Math.round(vp.width); neu.height = Math.round(vp.height);
    const x = neu.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, neu.width, neu.height);
    await s.render({ canvasContext: x, viewport: vp }).promise;
    c.width = neu.width; c.height = neu.height; c.getContext("2d")!.drawImage(neu, 0, 0); neu.width = neu.height = 0;
  }

  /** Unsicheres Wort korrigieren (`neu`) oder als richtig bestätigen (null) – im gelesenen Text des Stapels (Suche, Einordnung, Textschicht der
   *  lesbaren Kopie) und in den gemerkten Seiten. Das Seitenbild bleibt unverändert. */
  async function stapelKorrigieren(file: File, a: StapelAnalyse, seite: number, zeile: number, s: number, l: number, neu: string | null) {
    const x = a.seiten[seite]; const z = x?.zeilen?.[zeile]; if (!x || !z) return;
    woerterMerken([neu ?? z.text.slice(s, s + l)]); // 2.28.120: bestätigt oder berichtigt = richtig geschrieben – beim nächsten Lesen bekannt
    x.zeilen = x.zeilen!.map((alt, j) => j === zeile ? wortKorrigieren(alt, s, l, neu) : alt);
    await seiteMerken(stapelSchluessel(file), seite, x).catch(() => undefined);
  }
  /** „Alle als richtig“: alle Markierungen unsicherer Wörter des Stapels weg, Text unverändert. */
  async function stapelAlleRichtig(file: File, a: StapelAnalyse): Promise<Map<number, StapelAnalyse["seiten"][number]["zeilen"]>> {
    const k = stapelSchluessel(file);
    const geaendert: number[] = [];
    const vorher = new Map<number, StapelAnalyse["seiten"][number]["zeilen"]>();
    for (const [i, x] of a.seiten.entries()) if (x.zeilen?.some((z) => z.unsicher?.length)) vorher.set(i, x.zeilen);
    woerterMerken([...vorher.values()].flatMap((zl) => (zl || []).flatMap((z) => (z.unsicher || []).map((u) => z.text.slice(u.s, u.s + u.l)))));
    for (const [i, x] of a.seiten.entries()) { if (!x.zeilen?.some((z) => z.unsicher?.length)) continue; x.zeilen = x.zeilen.map((z) => z.unsicher ? { ...z, unsicher: undefined } : z); geaendert.push(i); }
    for (const i of geaendert) await seiteMerken(k, i, a.seiten[i]).catch(() => undefined);
    return vorher;
  }
  /** „Alle als richtig“ zurücknehmen (Klaus 10.12.2026): die Markierungen von vorher wieder herstellen, auch in den gemerkten Seiten. */
  async function stapelAlleRichtigZurueck(file: File, a: StapelAnalyse, vorher: Map<number, StapelAnalyse["seiten"][number]["zeilen"]>) {
    const k = stapelSchluessel(file);
    for (const [i, zeilen] of vorher) { const x = a.seiten[i]; if (x) x.zeilen = zeilen; } // erst alles zurück (die Anzeige liest sofort), dann merken
    for (const i of vorher.keys()) if (a.seiten[i]) await seiteMerken(k, i, a.seiten[i]).catch(() => undefined);
  }

  // ---------- Für den PDF-Leser ----------

  /** Seiten eines gelesenen Stapels für `PdfLeser` (pdf-leser.tsx): Verhältnis aus dem Bildchen, Bildchen als Miniatur, erkannte Zeilen. */
  const leserSeiten = (a: Pick<StapelAnalyse, "seiten">): LeserSeite[] => a.seiten.map((s) => ({ verhaeltnis: bildVerhaeltnis(s.bild), miniatur: s.bild, zeilen: s.zeilen }));
  return { stapelTextSetzen, stapelVorbelegen, stapelSchluessel, stapelVergessen, stapelGemerkt, stapelAbbrechen, stapelLesen, stapelTeilen, stapelText, briefVorschlag, stapelSeiteZeichnen, stapelKorrigieren, stapelAlleRichtig, stapelAlleRichtigZurueck, leserSeiten };
}
export type StapelDienste = ReturnType<typeof stapelDienste>;
export type { StapelAnalyse };
