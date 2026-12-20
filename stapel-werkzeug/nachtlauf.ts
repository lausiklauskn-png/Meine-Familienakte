/**
 * Nachtlauf (2.28.120, HS2 nach Klaus' Tablet-Test der 119): viele Stapel nacheinander ohne Warten auf eine Eingabe – Einlesen, Trennen,
 * Texterkennung, Vorschläge. Alles bleibt in der Liste der App (`uebergeben`, im Modus „organizer“ die Liste des Organizers); in eine Akte
 * geht nichts von selbst. Unsicheres wird nur markiert, der Lauf hält nie an: ein unlesbarer Stapel steht als Fehler in der Liste, der
 * nächste kommt dran. Nachts liest er „Genau“ (danach wieder die Wahl von vorher).
 *
 *  • Fortsetzen nach Abbruch, Neustart oder Update: der Stand liegt im Speicher der App (`speicher`); die Dateien holt `quellen()` neu
 *    (gemerkter Ordner – ohne Neuwahl). Schon erledigte Stapel erkennt der Lauf an ihrer SHA-256-Kennung und überspringt sie; im
 *    angefangenen Stapel liest er ab der ersten ungelesenen Seite weiter (gemerkte Seiten der Lese-Dienste).
 *  • „Anhalten“ hält nach der aktuellen Datei an (`haltWunsch`), der Stand bleibt; „Fortsetzen“ macht dort weiter.
 *  • Wach halten: `wach` (Android: Vordergrunddienst mit Leistenmeldung „… verarbeitet n von m“, auch bei ausgeschaltetem Bildschirm).
 *  • 2.28.122 (Klaus' Nachttest 16.12.: der Organizer startete den Motor je Schub zu 6 PDFs – zwischen den Schüben war der Dienst aus,
 *    die Leiste zählte „n von 6“): EIN Lauf über den ganzen Ordner. Quellen dürfen ihre Datei erst bei Bedarf holen (`datei()`), der Motor
 *    hält keine Datei länger als ihren Stapel. Speicherprüfung der App vor jedem Stapel (`vorStapel` – hält an statt zu warten, Warten
 *    wäre ein Timer im unsichtbaren Fenster), Ergebnis je Stapel an die App (`nachStapel`, auch unlesbar/übersprungen).
 * Ohne App-Namen: Name der Zeile und der Leistenmeldung kommen vom Aufrufer.
 */
import { laufKurz, laufText } from "./aktiv-text.ts";
import { herzschlag, rechnet } from "./herzschlag.ts";
import { kleingedrucktAnwenden, kleingedrucktFinden, teileAusSchnitten, teilKopfzeile, teilName, teilPruefen, teilText } from "./kern/index.ts";
import type { StapelAnalyse, StapelDienste, Wachhalten } from "./dienste";
import type { StapelLesart, StapelQuelle, StapelTeil } from "./anschluss";
import { kleinLesen } from "./lernen.ts";

/** Eine Zeile für die Fortschritts-Anzeige der App (B7). `fertig` = kein Balken mehr, nur die Meldung (mit Link). */
export type VorgangZeile = { id: string; name: string; n?: number; gesamt?: number; text?: string; /** 2.28.123: kurze Zeile („PDF 70/93 · speichert 2/9“), `text` dann hinter ▾ */ kurz?: string; ende?: boolean; fertig?: boolean; link?: { text: string; ziel: string } };

/** Teile eines gelesenen Stapels nach dem Vorschlag (ohne Bestätigung): Schnitte, vorgeschlagene Weglassungen, Kleingedrucktes. */
export function vorschlagTeile(a: Pick<StapelAnalyse, "seiten" | "vorschlag" | "wegGrund">, kleingedruckt?: string): number[][] {
  const lern = kleinLesen(kleingedruckt);
  let st: { schnitte: Map<number, string>; weg: Map<number, string> } = { schnitte: new Map(a.vorschlag.schnitte), weg: new Map(Object.entries(a.wegGrund || {}).map(([i, g]) => [Number(i), String(g)])) };
  for (const k of kleingedrucktFinden(a.seiten, [...st.weg.keys()])) st = kleingedrucktAnwenden(st.schnitte, st.weg, k.seite, lern[k.art]?.wahl || "anhaengen");
  return teileAusSchnitten(a.seiten.length, st.schnitte.keys(), st.weg.keys());
}

export type NachtlaufFehler = { name: string; grund: string };
export type NachtlaufStand = {
  v: 1;
  laeuft: boolean;
  /** vom Nutzer angehalten (nach einer Datei) – nicht von selbst fortsetzen */
  angehalten: boolean;
  /** „Anhalten“ getippt: hält nach der aktuellen Datei an */
  haltWunsch: boolean;
  gesamt: number;
  /** aktuelle Datei (1-basiert) */
  nr: number;
  /** SHA-256 der fertigen Stapel */
  erledigt: string[];
  uebersprungen: number;
  teile: number;
  fehler: NachtlaufFehler[];
  /** `speichern`: nach der letzten Seite – Briefe werden gespeichert (k von n), je Teil eine Bewegung (kein falscher Stillstand) */
  aktuell?: { name: string; seite: number; seiten: number; speichern?: { k: number; n: number } };
  /** Name des gemerkten Ordners (Fortsetzen ohne Neuwahl) */
  ordner?: string;
  /** Zeit der letzten Bewegung (Seite gelesen) – für die Stillstandsanzeige */
  bewegt: number;
  fertig?: boolean;
  /** 2.28.122: warum angehalten, wenn nicht vom Nutzer (z. B. die App meldete vollen Speicher über `vorStapel`) */
  grund?: string;
  /** Ergebnis gesehen (die Oberfläche zeigt den fertigen Lauf nicht mehr); die erledigten Kennungen bleiben */
  quittiert?: boolean;
  /** 2.28.130 (Tempo, Klaus' Tablet: 51 von 122 Scans nach 24 h): gemessene Zeit je Seite (gleitendes Mittel, ms) und geschätzte Restzeit (ms);
   *  `seitenJeDatei` = Seitenzahlen der schon gelesenen Dateien (für den Rest der übrigen Dateien) */
  msSeite?: number;
  restMs?: number;
  seitenJeDatei?: number[];
  /** 2.28.131 (Klaus' Tablet: „speichert 6 → 17 von 36“, „Rest ≈ 6 h 10 min“ stand still): gemessene Zeit je gespeichertem Brief (gleitendes Mittel, ms)
   *  und Briefe je schon gespeicherter Datei – die Speicherphase geht in die Restzeit ein */
  msBrief?: number;
  briefeJeDatei?: number[];
};
export type NachtlaufSpeicher = { lesen: () => NachtlaufStand | null; schreiben: (s: NachtlaufStand | null) => void };

/** SHA-256 einer Datei als Hex (Kennung des Stapels, unabhängig vom Namen). */
export async function stapelKennung(f: Blob): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 2.28.123: kurze Laufzeile „PDF 70/93 · speichert 2/9“ bzw. „PDF 4/97 · liest S. 12/40“ (Name und Rest hinter ▾) */
export function nachtlaufKurz(s: Pick<NachtlaufStand, "nr" | "gesamt" | "aktuell"> & { restMs?: number }): string {
  const k = laufKurz({ pdf: s.nr, pdfs: s.gesamt, seite: s.aktuell?.seite, seiten: s.aktuell?.seiten, speichern: s.aktuell?.speichern });
  return s.restMs ? `${k} · Rest ≈ ${restText(s.restMs)}` : k;
}
/** 2.28.130: „Rest ≈ 3 h 10 min“ / „Rest ≈ 25 min“ / „Rest ≈ 1 min“ (gerundet, nie Sekunden) */
export function restText(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), r = min - h * 60;
  return h >= 10 || r < 5 ? `${h + (r >= 30 && h >= 10 ? 1 : 0)} h` : `${h} h ${Math.round(r / 5) * 5} min`;
}
/** 2.28.130: Restzeit aus dem gleitenden Mittel je Seite – Rest der aktuellen Datei + übrige Dateien × mittlere Seitenzahl. Erst ab 3 gemessenen Seiten.
 *  2.28.131: dazu die Speicherphase – übrige Briefe der aktuellen Datei bzw. übrige Dateien × mittlere Briefzahl, je × Zeit je gespeichertem Brief. */
export function restSchaetzen(s: Pick<NachtlaufStand, "nr" | "gesamt" | "aktuell" | "msSeite" | "seitenJeDatei" | "msBrief" | "briefeJeDatei">, gemessen: number): number | undefined {
  if (!s.aktuell?.seiten) return undefined;
  const sp = s.aktuell.speichern, msB = restOhneSpeichernAlt() ? 0 : s.msBrief || 0;
  const seitenOk = !!s.msSeite && gemessen >= 3;
  if (!seitenOk && !(sp && msB)) return undefined;
  const msS = seitenOk ? s.msSeite! : 0;
  const mw = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  const mittel = mw([...(s.seitenJeDatei || []), s.aktuell.seiten]);
  const briefe = mw(s.briefeJeDatei || []) || (sp ? sp.n : 1);
  const rest = Math.max(0, s.gesamt - s.nr);
  const hierSeiten = sp && !restOhneSpeichernAlt() ? 0 : Math.max(0, s.aktuell.seiten - Math.max(0, s.aktuell.seite - 1));
  const hierBriefe = sp ? Math.max(0, sp.n - sp.k) : briefe;
  const ms = Math.round((hierSeiten + rest * mittel) * msS + (hierBriefe + rest * briefe) * msB);
  return ms >= 60000 ? ms : undefined; // unter einer Minute: keine Angabe
}
/** Nur die Gegenprobe: alter Stand bis 2.28.129 – der automatische Lauf liest JEDE Seite mit „Genau“ (statt erst „Schnell“, Genau nur für schlecht gelesene). */
const einseitigAlt = () => !!(globalThis as { __restEinseitigAlt?: boolean }).__restEinseitigAlt; // nur Gegenprobe: Messung ohne Dateiwechsel
const genauAlt = () => !!(globalThis as { __nachtGenauAlt?: boolean }).__nachtGenauAlt;
/** Nur die Gegenprobe: alter Stand bis 2.28.130 – die Speicherphase zählt nicht zur Restzeit. */
const restOhneSpeichernAlt = () => !!(globalThis as { __restOhneSpeichernAlt?: boolean }).__restOhneSpeichernAlt;
/** Nur die Gegenprobe: alter Stand von 2.28.122 (Speichern und Leistenmeldung zählen nicht als Bewegung). */
const lauf122 = () => !!(globalThis as { __stapelLauf122?: boolean }).__stapelLauf122;
/** 2.28.123: lange Schritte ohne eigene Meldung (Teilen, Übergeben/Speichern) gelten als lebendig, solange sie in ihrer Frist laufen. */
const LANG_SCHRITT = 15 * 60000;
const lebt = <T,>(p: Promise<T>): Promise<T> => lauf122() ? p : rechnet(p, LANG_SCHRITT);

/** „PDF 4 von 97 · Seite 12 von 40 · Name.pdf“ bzw. „PDF 4 von 97 · Briefe speichern 3 von 9 · Name.pdf“ (Wortlaut der Laufzeile) */
export function nachtlaufText(s: Pick<NachtlaufStand, "nr" | "gesamt" | "aktuell"> & { restMs?: number }, o: { ohnePdf?: boolean } = {}): string {
  return laufText({ ...(o.ohnePdf ? {} : { pdf: s.nr, pdfs: s.gesamt }), seite: s.aktuell?.seite, seiten: s.aktuell?.seiten, speichern: s.aktuell?.speichern, name: s.aktuell?.name, ...(s.restMs ? { zusatz: `Rest ≈ ${restText(s.restMs)}` } : {}) });
}

export type NachtlaufOptionen = {
  dienste: Pick<StapelDienste, "stapelLesen" | "stapelTeilen" | "stapelVergessen" | "stapelAbbrechen">;
  /** Teile in die Liste der App; `teilFertig(k)` nach jedem gespeicherten Teil (k = 1 …) – zählt „Briefe speichern k von n“ und hält den Stillstand fern */
  uebergeben: (q: StapelQuelle, teile: StapelTeil[], aufgeteilt: boolean, teilFertig?: (k: number) => void) => Promise<string[]>;
  speicher: NachtlaufSpeicher;
  /** Dateien neu holen (gemerkter Ordner), z. B. nach einem Neustart; null = nicht möglich */
  quellen?: () => Promise<{ name: string; quellen: StapelQuelle[] } | null>;
  /** Name der Zeile (z. B. „Nachtlauf“) und der Leistenmeldung (z. B. „<App> verarbeitet“) */
  name: string; leiste?: string;
  vorgang?: (m: VorgangZeile) => void;
  link?: { text: string; ziel: string };
  /** 2.28.130 (Tempo): im Lauf „Schnell“ – schlecht gelesene Seiten liest der Kern einmal mit „Genau“ nach (Hybrid); danach die Wahl von vorher.
   *  Bis 2.28.129 hieß das „nachts Genau“ für jede Seite (≈ 4× langsamer ohne mehrere Fäden). */
  lesart?: Pick<StapelLesart, "lesen" | "waehlen">;
  wach?: () => Promise<Wachhalten>;
  kleingedruckt?: string;
  /** 2.28.122: vor jedem Stapel (i = 0-basiert); `{ anhalten }` hält sofort an (Grund im Stand), „Fortsetzen“ macht bei diesem Stapel weiter */
  vorStapel?: (i: number) => Promise<void | { anhalten: string }>;
  /** 2.28.122: nach jedem Stapel – Teile, oder warum keine (unlesbar: `fehler`, schon erledigt: `uebersprungen`); einzeln übergeben:
   *  `teile` leer, `anzahl` = Zahl der Teile (die Dateien sind dann schon bei der App und hier nicht mehr im Speicher) */
  nachStapel?: (q: StapelQuelle, e: { teile: StapelTeil[]; fehler?: string; uebersprungen?: boolean; anzahl?: number }) => Promise<void>;
  /** 2.28.122 (große Dateien): Teile EINZELN übergeben – angelegt, übergeben, freigegeben, dann der nächste (kein Schub im Speicher).
   *  Ohne: wie bisher alle Teile eines Stapels zusammen über `uebergeben`. Ein ganz gebliebener Stapel geht weiter über `uebergeben`. */
  uebergebenEinzeln?: (q: StapelQuelle, teil: StapelTeil, k: number, n: number) => Promise<string | null>;
  /** Kennung eines Stapels (Vorgabe SHA-256) – Proben geben eine eigene hinein */
  kennung?: (f: File) => Promise<string>;
  jetzt?: () => number;
};

/** Ein fertiger Teil aus der Lese-Analyse: Text, Seiten, Gründe für „bitte prüfen“ (schlecht gelesen, „Seite passt evtl. zu Brief k“ –
 *  braucht ALLE Teile) und die Kopfzeile. EIN Weg für das gemeinsame und das einzelne Übergeben (2.28.123: vorher fehlten beim einzelnen
 *  Übergeben Kopfzeile und Hinweis). */
export function teilAus(a: StapelAnalyse, liste: number[][], x: number, datei: File): StapelTeil {
  const seiten = liste[x] || [], pr = teilPruefen(a, seiten, liste), kz = teilKopfzeile(a, seiten);
  return { datei, text: teilText(a, seiten), seiten, ...(pr.length ? { pruefen: pr } : {}), ...(kz ? { kopfzeile: kz } : {}) };
}

export function nachtlauf(o: NachtlaufOptionen) {
  const hoerer = new Set<(s: NachtlaufStand | null) => void>();
  const jetzt = o.jetzt || (() => Date.now());
  const kennung = o.kennung || stapelKennung;
  const id = "stapel-nachtlauf";
  let stand: NachtlaufStand | null = o.speicher.lesen();
  let laufend: Promise<void> | null = null;
  let aktuelleDatei: File | null = null;
  const sichern = () => { try { o.speicher.schreiben(stand); } catch { /* Stand nur im Speicher der Seite */ } };
  const melden = () => { const s = stand ? { ...stand } : null; hoerer.forEach((h) => h(s)); };
  const zeile = (m: Omit<VorgangZeile, "id" | "name">) => { try { o.vorgang?.({ id, name: o.name, ...(!m.fertig && stand && !lauf122() ? { kurz: nachtlaufKurz(stand) } : {}), ...m }); } catch { /* Anzeige stört den Lauf nicht */ } };

  async function lauf(quellen: StapelQuelle[]) {
    const s = stand!; s.gesamt = quellen.length; s.laeuft = true; s.angehalten = false; s.fertig = false; delete s.grund; sichern(); melden();
    const nach = async (q: StapelQuelle, e: { teile: StapelTeil[]; fehler?: string; uebersprungen?: boolean; anzahl?: number }) => { try { await o.nachStapel?.(q, e); } catch { /* Anzeige der App stört den Lauf nicht */ } };
    const laufWahl: "genau" | "schnell" = genauAlt() ? "genau" : "schnell";
    const vorher = o.lesart?.lesen(); if (o.lesart && vorher !== laufWahl) o.lesart.waehlen(laufWahl);
    // 2.28.130: Zeit je Seite messen (gleitendes Mittel) → „Rest ≈ x h“ in der Laufzeile; eine Pause über 30 min (Gerät schlief) zählt nicht
    // Beim Wechsel zur nächsten Datei zählt die Zeit seit der letzten Seite als eine Seite (letzte Seite + Speichern) – sonst gäbe es bei
    // lauter einseitigen Scans nie eine Messung und keine Restzeit (Fund DO-125 19.12.: 77 einseitige PDFs, kein „Rest ≈“)
    let letzteSeite = 0, letzteZeit = 0, letzteNr = 0, gemessen = 0; const frueher = !!s.msSeite; // gemerkte Zeit je Seite (vor dem Neustart/Update) gilt sofort
    const seiteGemessen = (seite: number) => {
      const t = jetzt(), neueDatei = s.nr !== letzteNr && letzteNr > 0 && !einseitigAlt(), schritte = neueDatei ? 1 : seite - letzteSeite;
      if (schritte > 0 && letzteZeit) { const dt = (t - letzteZeit) / schritte; if (dt > 0 && dt < 30 * 60000) { s.msSeite = s.msSeite ? Math.round(s.msSeite * 0.8 + dt * 0.2) : Math.round(dt); gemessen++; } }
      if (neueDatei || seite !== letzteSeite || !letzteZeit) { letzteSeite = seite; letzteZeit = t; letzteNr = s.nr; }
      s.restMs = restSchaetzen(s, frueher ? Math.max(3, gemessen) : gemessen);
    };
    const wach = o.wach ? await o.wach().catch(() => null) : null;
    const leiste = () => `${o.leiste || o.name} ${Math.min(s.nr || 1, s.gesamt)} von ${s.gesamt}`;
    await wach?.start(leiste()).catch(() => undefined);
    // 2.28.123: jede Meldung an den Dienst (Android-Leiste) ist auch eine Bewegung der Laufzeile
    const dienst = (t: string, n: number, g: number) => { if (!lauf122()) herzschlag(); void wach?.update(t, n, g).catch(() => undefined); };
    const erledigt = new Set(s.erledigt);
    try {
      for (const [i, q] of quellen.entries()) {
        if (s.haltWunsch) { s.angehalten = true; break; }
        s.nr = i + 1; s.aktuell = { name: q.name, seite: 0, seiten: 0 }; s.bewegt = jetzt(); sichern(); melden();
        zeile({ n: i, gesamt: s.gesamt, text: nachtlaufText(s) });
        dienst(`${leiste()} · ${nachtlaufText(s, { ohnePdf: true })}`, i, s.gesamt);
        const v = o.vorStapel ? await o.vorStapel(i).catch(() => undefined) : undefined;
        if (v && typeof v === "object" && v.anhalten) { s.angehalten = true; s.grund = v.anhalten; s.nr = i; sichern(); melden(); break; }
        let f: File | undefined;
        try {
          f = q.file || (q.datei ? await q.datei() : undefined);
          if (!f) throw new Error("Datei nicht erreichbar");
          const k = await kennung(f);
          if (erledigt.has(k)) { s.uebersprungen++; await nach(q, { teile: [], uebersprungen: true }); continue; } // schon erledigt (anderer Lauf, Neustart): nicht doppelt
          aktuelleDatei = f;
          if (einseitigAlt()) { letzteSeite = 0; letzteZeit = 0; } // alter Stand: Messung beginnt je Datei neu (nur Gegenprobe)
          const a = await o.dienste.stapelLesen(f, (_t, st) => {
            if (st) { s.aktuell = { name: q.name, seite: st.seite, seiten: st.n }; s.bewegt = jetzt(); seiteGemessen(st.seite); }
            melden(); zeile({ n: i, gesamt: s.gesamt, text: nachtlaufText(s) });
            dienst(`${leiste()} · ${nachtlaufText(s, { ohnePdf: true })}`, i, s.gesamt);
          }, { nachlesen: true }); // HS2: schlecht gelesene Seiten einmal mit „Genau“ nachlesen
          aktuelleDatei = null;
          s.seitenJeDatei = [...(s.seitenJeDatei || []), a.seiten.length].slice(-50);
          const teile = vorschlagTeile(a, o.kleingedruckt);
          const ganz = teile.length === 1 && teile[0].length === a.seiten.length;
          const liste = ganz ? [a.seiten.map((_, x) => x)] : teile;
          // 2.28.122: nach der letzten Seite „Briefe speichern k von n“ – je Teil eine Bewegung, sonst stünde nach langem Speichern „Keine Bewegung“
          // 2.28.131: Zeit je gespeichertem Brief messen (gleitendes Mittel) → Restzeit läuft auch beim Speichern weiter
          let briefZeit = 0;
          const speichern = (k: number) => {
            const t = jetzt();
            if (!restOhneSpeichernAlt()) {
              if (k > 0 && briefZeit) { const dt = t - briefZeit; if (dt > 0 && dt < 30 * 60000) s.msBrief = s.msBrief ? Math.round(s.msBrief * 0.7 + dt * 0.3) : Math.round(dt); }
              // die letzte Seite der Datei ist mit dem Beginn des Speicherns gelesen – das zählt als eine Seite (auch bei einseitigen Scans);
              // die Zeit des Speicherns selbst ist keine Lesezeit: die erste Seite der nächsten Datei misst neu
              if (k === 0 && letzteZeit && letzteNr === s.nr) { const dt = t - letzteZeit; if (dt > 0 && dt < 30 * 60000) { s.msSeite = s.msSeite ? Math.round(s.msSeite * 0.8 + dt * 0.2) : Math.round(dt); gemessen++; } }
              briefZeit = t; letzteZeit = 0;
            }
            s.aktuell = { name: q.name, seite: a.seiten.length, seiten: a.seiten.length, speichern: { k, n: liste.length } }; s.bewegt = t;
            if (!restOhneSpeichernAlt()) s.restMs = restSchaetzen(s, frueher ? Math.max(3, gemessen) : gemessen);
            melden();
            zeile({ n: i, gesamt: s.gesamt, text: nachtlaufText(s) }); dienst(`${leiste()} · ${nachtlaufText(s, { ohnePdf: true })}`, i, s.gesamt);
          };
          speichern(0);
          if (!ganz && o.uebergebenEinzeln) {
            // große Dateien: je Teil anlegen → übergeben → freigeben
            let ids = 0;
            await lebt(o.dienste.stapelTeilen(f, a, teile, (nr, anz) => teilName(q.name, nr, anz), {}, async (datei, x) => {
              // 2.28.123 (Klaus über HS4): derselbe Teil wie beim gemeinsamen Übergeben – mit Kopfzeile und Hinweis „Seite passt evtl. zu Brief k“
              const id = await o.uebergebenEinzeln!(q, teilAus(a, liste, x, datei), x + 1, liste.length);
              if (id) ids++;
              speichern(x + 1);
            }));
            s.teile += ids;
            if (!restOhneSpeichernAlt()) s.briefeJeDatei = [...(s.briefeJeDatei || []), liste.length].slice(-50);
            erledigt.add(k); s.erledigt = [...erledigt]; sichern(); melden();
            await nach(q, { teile: [], anzahl: liste.length });
            void o.dienste.stapelVergessen(f);
            continue;
          }
          const dateien = ganz ? [f] : await lebt(o.dienste.stapelTeilen(f, a, teile, (nr, anz) => teilName(q.name, nr, anz)));
          const fertige: StapelTeil[] = dateien.map((datei, x) => teilAus(a, liste, x, datei));
          s.teile += (await lebt(o.uebergeben(q, fertige, !ganz, (k) => speichern(Math.min(k, liste.length))))).length;
          if (!restOhneSpeichernAlt()) s.briefeJeDatei = [...(s.briefeJeDatei || []), liste.length].slice(-50);
          erledigt.add(k); s.erledigt = [...erledigt]; sichern(); melden();
          await nach(q, { teile: fertige });
          void o.dienste.stapelVergessen(f);
        } catch (e) {
          aktuelleDatei = null;
          if ((e as Error)?.name === "StapelAbgebrochen" && s.haltWunsch) { s.angehalten = true; break; } // nur, wenn der Nutzer es wollte
          // der Lauf hält nie an: Fehler merken, nächster Stapel
          const grund = e instanceof Error ? e.message : "nicht lesbar";
          s.fehler.push({ name: q.name, grund }); sichern(); melden();
          await nach(q, { teile: [], fehler: grund });
        }
      }
    } finally {
      await wach?.stop().catch(() => undefined);
      if (o.lesart && vorher && vorher !== laufWahl) o.lesart.waehlen(vorher);
    }
    s.laeuft = false; s.aktuell = undefined; s.haltWunsch = false; delete s.restMs; s.fertig = !s.angehalten; sichern(); melden();
    const f = s.fehler.length ? ` · ${s.fehler.length} nicht lesbar` : "";
    zeile({ fertig: true, text: s.angehalten ? `${s.grund ? `Angehalten: ${s.grund}` : `Angehalten nach Datei ${s.nr} von ${s.gesamt}`} · ${s.teile} Teile in der Liste${f}` : `✓ ${s.teile} ${s.teile === 1 ? "Teil" : "Teile"} in der Liste${f}`, ...(o.link ? { link: o.link } : {}) });
  }

  function los(quellen: StapelQuelle[]) {
    laufend = lauf(quellen).finally(() => { laufend = null; });
    return laufend;
  }

  return {
    stand: () => (stand ? { ...stand } : null),
    hoeren: (h: (s: NachtlaufStand | null) => void) => { hoerer.add(h); return () => { hoerer.delete(h); }; },
    laeuft: () => !!laufend,
    /** Neuer Lauf über diese Stapel (schon Erledigtes aus einem früheren Lauf bleibt erledigt). */
    starten(quellen: StapelQuelle[], ordner?: string): Promise<void> | false {
      if (laufend) return false;
      stand = { v: 1, laeuft: true, angehalten: false, haltWunsch: false, gesamt: quellen.length, nr: 0, erledigt: stand?.erledigt || [], uebersprungen: 0, teile: 0, fehler: [], ordner, bewegt: jetzt() };
      return los(quellen);
    },
    /** „Anhalten“: nach der aktuellen Datei. Sofort sichtbar („Hält an …“). */
    anhalten() { if (!stand || !laufend) return; stand.haltWunsch = true; sichern(); melden(); },
    /** Sofort anhalten (z. B. App wird geschlossen): die aktuelle Datei bricht ab, gelesene Seiten bleiben gemerkt. */
    sofortAnhalten() { if (!stand || !laufend) return; stand.haltWunsch = true; sichern(); if (aktuelleDatei) o.dienste.stapelAbbrechen(aktuelleDatei); melden(); },
    /** Fortsetzen (nach „Anhalten“, Neustart oder Update): Dateien neu holen, Erledigtes überspringen. */
    async fortsetzen(quellen?: StapelQuelle[]): Promise<boolean> {
      if (laufend || !stand) return false;
      const q = quellen || (await o.quellen?.().catch(() => null))?.quellen; if (!q?.length) return false;
      stand.haltWunsch = false; stand.angehalten = false; stand.fehler = []; stand.uebersprungen = 0;
      void los(q); return true;
    },
    /** Beim Start der App: ein Lauf, der nicht vom Nutzer angehalten wurde (Abbruch, Neustart, Update), macht von selbst weiter. */
    async weiterWennOffen(): Promise<boolean> { return !!stand && stand.laeuft && !stand.angehalten && !laufend ? this.fortsetzen() : false; },
    /** Fertigen Lauf als gesehen markieren – Erledigtes bleibt erledigt (kein zweites Mal bei einem neuen Lauf über denselben Ordner). */
    quittieren() { if (laufend || !stand) return; stand.quittiert = true; sichern(); melden(); },
    /** Stand verwerfen (Liste der App bleibt) */
    verwerfen() { if (laufend) return; stand = null; sichern(); melden(); },
  };
}
export type Nachtlauf = ReturnType<typeof nachtlauf>;
