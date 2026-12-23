// B10 (HS2 10.12.2026): mehrere Unterlagen mit KI einordnen – im Eingang und in der Bibliothek. Derselbe Weg wie „✦ Mit KI bearbeiten“
// im Stapel (stapel-werkzeug/ki-bearbeiten.ts, P3): pseudonymisiert über die umkehrbare Maske der Akte, direkt mit dem eigenen
// Claude-Schlüssel Unterlage für Unterlage (EIN benannter Balken), sonst Kopier-Weg mit Grund. Der Knopf ist nie still: fehlt Text,
// Maske, Schlüssel oder Internet, steht der Grund da. Nichts wird ohne Haken und „Übernehmen“ geändert.
import { useEffect, useRef, useState } from "react";
import { sperrKnopf } from "./gesperrt";
import { KI_STUECK, kiSortieren, type KiSortVorschlag } from "../stapel-werkzeug/ki-bearbeiten";
import { KiKopierFenster } from "../stapel-werkzeug/ki-kopieren";
import { gesundheitAufteilen, gesundheitHinweis, gesundheitVerdecktLesen, mitsendenFrage, mitsendenText } from "../lib/gesundheit-ki";
import { titelSchlecht } from "../stapel-werkzeug/ki-einordnen";
import type { StapelKi } from "../stapel-werkzeug/anschluss";
import { Fortschritt } from "./fortschritt";
import { mitVorbild } from "../lib/akte-vorbild";

export type KiStueck = { id: string; name: string; text: string; bereich: string; titel: string;
  /** 2.28.131 (Bibliothek): heutige Angaben, Person der Akte im Text (bleibt auf dem Gerät) und die Vorbild-Zeile (geht verdeckt mit) */
  absender?: string; art?: string; person?: string | null; personVorschlag?: { id: string; name: string; sicher: boolean } | null; vorbild?: string };
export type KiUebernahme = { id: string; bereich?: string; titel?: string; frist?: { datum: string; was: string }; absender?: string; art?: string; person?: string };

type Zeile = { s: KiStueck; v: KiSortVorschlag; bereich: boolean; titel: string; titelAn: boolean; frist: boolean; absender: boolean; art: boolean; person: boolean };

export function KiMehrere({ wo, stuecke, ohneText, ki, bereiche, onUebernehmen, onClose }: {
  wo: "Eingang" | "Bibliothek"; stuecke: KiStueck[]; ohneText: number; ki: StapelKi; bereiche: readonly string[];
  onUebernehmen: (liste: KiUebernahme[]) => Promise<string>; onClose: () => void;
}) {
  const bib = wo === "Bibliothek";
  const [lauf, setLauf] = useState<{ i: number; n: number } | null>(null);
  const [hinweis, setHinweis] = useState("");
  // 2.28.123 (HS4): Gesundheitsunterlagen bleiben bei „Gesundheit verdecken“ hier (nach Bereich/Art, nicht nach Wörtern)
  const [runde, setRunde] = useState(0);
  const [gesperrt, setGesperrt] = useState(0);
  const [mitGesund, setMitGesund] = useState(false); // nur für diesen Lauf (Prüfung Runde 2, M5)
  const [fehler, setFehler] = useState<string[]>([]);
  const [zeilen, setZeilen] = useState<Zeile[] | null>(null);
  const [kopie, setKopie] = useState<{ auftraege: Array<{ auftrag: string; lesen: (a: string) => Map<string, KiSortVorschlag>; kennungen?: Array<{ k: string; id: string }> }>; grund: string } | null>(null);
  const [arbeit, setArbeit] = useState(false);
  const [ergebnis, setErgebnis] = useState("");
  const abbruch = useRef<AbortController | null>(null);
  /** Paket 119 Punkt 7: Ergebnisse kommen Stück für Stück dazu (ein Abbruch verliert die fertigen nicht) */
  const dazu = (m: Map<string, KiSortVorschlag>) => setZeilen((alt) => { const da = new Set((alt || []).map((z) => z.s.id)); return [...(alt || []), ...zeilenAus(m).filter((z) => !da.has(z.s.id))]; });
  const zeilenAus = (m: Map<string, KiSortVorschlag>) => stuecke.filter((s) => m.has(s.id)).map((s) => {
    const v = m.get(s.id)!;
    const titelNeu = v.titel && v.titel !== s.titel ? v.titel : "";
    // Bereich vorausgewählt, wenn er sich ändert; Titel nur, wenn der alte nichtssagend ist; Frist nie (bewusst bestätigen).
    // 2.28.131 (Bibliothek): Absender/Art vorausgewählt nur, wenn das Feld leer ist; Person nur, wenn die Akte sie sicher im Text erkennt und keine da ist
    const neuAbs = bib && !!v.absender && v.absender !== (s.absender || ""), neuArt = bib && !!v.art && v.art !== (s.art || "");
    const p = bib && s.personVorschlag && s.personVorschlag.id !== s.person ? s.personVorschlag : null;
    return { s, v, bereich: !!v.bereich && v.bereich !== s.bereich, titel: titelNeu, titelAn: !!titelNeu && titelSchlecht(s.titel), frist: false,
      absender: neuAbs && !s.absender, art: neuArt && !s.art, person: !!p && p.sicher && !s.person };
  });
  useEffect(() => {
    const g = gesundheitAufteilen(stuecke, (x) => ({ bereich: x.bereich, titel: x.titel, text: x.text, dokumentart: x.art }), gesundheitVerdecktLesen() && !mitGesund);
    setGesperrt(g.zurueck.length);
    if (stuecke.length && !g.senden.length) { setHinweis(`${gesundheitHinweis(g.zurueck.length)} – nichts anderes gewählt.`); return; }
    if (!stuecke.length) { setHinweis(ohneText ? `Keine der ${ohneText} gewählten Unterlagen hat gelesenen Text – erst lesen lassen (Texterkennung), dann geht es.` : "Nichts gewählt."); return; }
    const tor = ki.tor(); if (!tor) { setHinweis(ki.torFehlt || "Die Maske fehlt – ohne Pseudonymisierung geht nichts an eine KI."); return; }
    let aus = false;
    void (async () => {
      const weg = await ki.direkt(); const frager = "fragen" in weg ? weg : null;
      // 2.28.131: Vorbilder verdeckt mitgeben (Regel + „[Vorbild …]“ vor dem Text – geht durch dieselbe Maske)
      const teile = g.senden.map((s) => ({ id: s.id, text: mitVorbild(s.text, s.vorbild) }));
      abbruch.current = new AbortController();
      if (frager) setLauf({ i: 0, n: Math.ceil(teile.length / KI_STUECK) });
      const r = await kiSortieren(tor, frager, teile, bereiche, ki.arten || [], { fortschritt: (i, n) => { if (!aus) setLauf({ i, n }); }, signal: abbruch.current.signal, jeStueck: (m) => { if (!aus) dazu(m); } });
      if (aus) return;
      setLauf(null);
      if ("leck" in r) { setHinweis(`Nicht gesendet: „${r.leck}“ wäre trotz Maske lesbar geblieben.`); return; }
      if ("kopieren" in r) { setFehler(r.fehler); setKopie({ auftraege: r.kopieren, grund: "grund" in weg ? weg.grund : "" }); return; }
      setFehler(r.abgebrochen ? [`Angehalten – ${r.vorschlaege.size} von ${teile.length} sind fertig und bleiben.`, ...r.fehler] : r.fehler); setZeilen((alt) => alt || []);
    })();
    return () => { aus = true; abbruch.current?.abort(); };
  }, [runde]); // eslint-disable-line react-hooks/exhaustive-deps
  const setz = (id: string, t: Partial<Zeile>) => setZeilen((z) => z && z.map((x) => x.s.id === id ? { ...x, ...t } : x));
  const gewaehlt = (zeilen || []).filter((z) => z.bereich || (z.titelAn && z.titel.trim()) || (z.frist && z.v.frist) || z.absender || z.art || z.person);
  const los = async () => {
    setArbeit(true);
    try { setErgebnis(await onUebernehmen(gewaehlt.map((z) => ({ id: z.s.id, ...(z.bereich ? { bereich: z.v.bereich } : {}), ...(z.titelAn && z.titel.trim() ? { titel: z.titel.trim() } : {}), ...(z.frist && z.v.frist ? { frist: z.v.frist } : {}), ...(bib ? { absender: z.absender ? z.v.absender : undefined, art: z.art ? z.v.art : undefined, person: z.person ? z.s.personVorschlag?.id : undefined } : { absender: z.v.absender || undefined, art: z.v.art || undefined }) })))); setZeilen(null); }
    catch (e) { setErgebnis(e instanceof Error ? e.message : "Nicht übernommen."); }
    finally { setArbeit(false); }
  };
  return <div className="modal-backdrop" role="presentation">
    <section className="modal ki-mehrere" role="dialog" aria-modal="true" aria-label={`Mit KI bearbeiten – ${wo}`} data-ki-mehrere={wo}>
      <h2>✦ Mit KI bearbeiten <small>({stuecke.length} {stuecke.length === 1 ? "Unterlage" : "Unterlagen"})</small></h2>
      {lauf && <Fortschritt name="KI ordnet ein" n={lauf.i} gesamt={lauf.n} text={`Teil ${lauf.i} von ${lauf.n}`} data-ki-mehrere-lauf=""/>}
      {lauf && <button type="button" className="button secondary klein" onClick={() => abbruch.current?.abort()} data-ki-mehrere-anhalten>Anhalten</button>}
      {gesperrt > 0 && <p className="fine-print" data-ki-mehrere-gesundheit={gesperrt}>{gesundheitHinweis(gesperrt)} · <button type="button" className="text-link" onClick={() => { if (!window.confirm(mitsendenFrage(gesperrt))) return; setMitGesund(true); setHinweis(""); setZeilen(null); setRunde((r) => r + 1); }} data-ki-mehrere-gesundheit-frei>{mitsendenText(gesperrt)}</button></p>}
      {hinweis && <p className="form-error" role="alert" data-ki-mehrere-hinweis>{hinweis}</p>}
      {ohneText > 0 && stuecke.length > 0 && <p className="fine-print" data-ki-mehrere-ohne-text>{ohneText} ohne gelesenen Text – bleiben unverändert.</p>}
      {fehler.length > 0 && <ul className="form-error" data-ki-mehrere-fehler>{fehler.map((f) => <li key={f}>{f}</li>)}</ul>}
      {zeilen && !zeilen.length && <p data-ki-mehrere-leer>Die KI hat keinen Vorschlag geliefert.</p>}
      {zeilen && zeilen.length > 0 && <ul className="ki-mehrere-liste" data-ki-mehrere-liste>
        {zeilen.map((z) => <li key={z.s.id} data-ki-mehrere-zeile={z.s.id}>
          <strong title={z.s.name}>{z.s.titel || z.s.name}</strong>
          {z.v.bereich && z.v.bereich !== z.s.bereich && <label><input type="checkbox" checked={z.bereich} onChange={(e) => setz(z.s.id, { bereich: e.target.checked })} data-feld="bereich"/><span>Bereich: <s>{z.s.bereich}</s> → {z.v.bereich}</span></label>}
          {z.titel && <label><input type="checkbox" checked={z.titelAn} onChange={(e) => setz(z.s.id, { titelAn: e.target.checked })} data-feld="titel-an"/><span>Titel:</span><input value={z.titel} onChange={(e) => setz(z.s.id, { titel: e.target.value })} data-feld="titel" aria-label="Neuer Titel"/></label>}
          {z.v.frist && <label><input type="checkbox" checked={z.frist} onChange={(e) => setz(z.s.id, { frist: e.target.checked })} data-feld="frist"/><span>Frist {z.v.frist.datum.split("-").reverse().join(".")}: {z.v.frist.was}</span></label>}
          {bib && z.v.absender && z.v.absender !== (z.s.absender || "") && <label><input type="checkbox" checked={z.absender} onChange={(e) => setz(z.s.id, { absender: e.target.checked })} data-feld="absender"/><span>Absender: {z.s.absender && <><s>{z.s.absender}</s> → </>}{z.v.absender}</span></label>}
          {bib && z.v.art && z.v.art !== (z.s.art || "") && <label><input type="checkbox" checked={z.art} onChange={(e) => setz(z.s.id, { art: e.target.checked })} data-feld="art"/><span>Art: {z.s.art && <><s>{z.s.art}</s> → </>}{z.v.art}</span></label>}
          {bib && z.s.personVorschlag && z.s.personVorschlag.id !== z.s.person && <label><input type="checkbox" checked={z.person} onChange={(e) => setz(z.s.id, { person: e.target.checked })} data-feld="person"/><span>Person: {z.s.personVorschlag.name}</span></label>}
          {!bib && (z.v.absender || z.v.art) && <small>{[z.v.absender, z.v.art].filter(Boolean).join(" · ")} <span className="ki-marke">von KI</span></small>}
        </li>)}
      </ul>}
      {ergebnis && <p className="notiz-gespeichert" role="status" data-ki-mehrere-ergebnis>{ergebnis}</p>}
      <div className="modal-actions">
        <button type="button" className="button secondary" onClick={onClose}>{ergebnis ? "Schließen" : "Abbrechen"}</button>
        {zeilen && zeilen.length > 0 && <button type="button" className="button primary" disabled={arbeit} {...sperrKnopf(!arbeit && !gewaehlt.length ? { grund: "Erst mindestens einen Vorschlag anhaken – dann übernehmen.", ziel: ".ki-mehrere input[type=checkbox], [data-ki-mehrere] input[type=checkbox]" } : null, () => void los())} data-ki-mehrere-uebernehmen>{arbeit ? "Wird übernommen …" : `Übernehmen (${gewaehlt.length})`}</button>}
      </div>
    </section>
    {kopie && <KiKopierFenster titel="Mit KI einordnen" grund={kopie.grund} auftraege={kopie.auftraege.map((x) => ({ auftrag: x.auftrag, kennungen: x.kennungen?.map((k) => { const st = stuecke.find((y) => y.id === k.id); return { k: k.k, name: st?.titel || st?.name || k.id }; }), lesen: (a) => { const m = x.lesen(a); if (m.size) dazu(m); return m.size; } }))} darfHinaus={ki.darfHinaus} onClose={() => { setKopie(null); if (!zeilen) setHinweis("Kopier-Weg geschlossen – nichts geändert."); }}/>}
  </div>;
}
