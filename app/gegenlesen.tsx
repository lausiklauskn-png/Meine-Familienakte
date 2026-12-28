/**
 * 2.28.147 „Gegenlesen mit KI“ – die Oberfläche: ein Fenster zum Einstellen (Jahre, nur Unsichere, Modell, Kostengrenze, Bild) und eine Zeile über der Bibliothek
 * (läuft / angehalten / Liste vorher → nachher). Der Lauf selbst steht in app/gegenlesen-dienst.ts und geht weiter, wenn die Bibliothek zu ist.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChevronRight, X } from "lucide-react";
import { auswaehlen, FELD_NAME, GRENZE_VORGABE_EUR, jahre as jahreVon, letzteJahre, OHNE_DATUM, schaetzen, type Kandidat, type Vorschlag } from "../lib/gegenlesekern/kern";
import { ausgegeben, schritteZurueck } from "../lib/gegenlesekern/lauf";
import { centAusText } from "../lib/betraege";
import { ANDERES_FENSTER, antwortenVerwerfen, eur, GEGEN_MODELLE, gegenAbonnieren, gegenlesenAnhalten, gegenlesenRueckgaengig, gegenlesenStarten, gegenlesenWeiter, gegenZustand, haeltAn, kandidatenLesen, kostenSatz, laufBeenden, laufGrund, laufzeileStumm, preisFuer, rueckAnhaengen, schluesselFehlt, standSatz, systemZeichen, UNVERDECKT, vorschlaegeLesen, weiterWort } from "./gegenlesen-dienst";
import { bereicheAus } from "./gegenlesen-bereiche";
import { gegenlesenUebernehmen, readLocalVaultData } from "./local-vault";
import { Fenster } from "./seiten-ordnen";
import { SammelZeile } from "./sammel-zeile";
import { Fortschritt } from "./fortschritt";
import { sperrKnopf } from "./gesperrt";
import { askChoice } from "./page-dialogs";
import { InfoPopover } from "./ui-controls";

const WAHL = "familienakte-gegenlesen-wahl-v1";
type Gemerkt = { modell: string; grenze: string; bild: boolean };
const gemerkt = (): Gemerkt => { const vor = { modell: GEGEN_MODELLE[0].id as string, grenze: `${GRENZE_VORGABE_EUR},00`, bild: false }; try { const j = JSON.parse(localStorage.getItem(WAHL) || "null") || {}; return { modell: GEGEN_MODELLE.some((m) => m.id === j.modell) ? j.modell : vor.modell, grenze: typeof j.grenze === "string" && centAusText(j.grenze) ? j.grenze : vor.grenze, bild: j.bild === true }; } catch { return vor; } };
const unterlagen = (n: number) => `${n} ${n === 1 ? "Unterlage" : "Unterlagen"}`;
const GRENZE_MIN_CENT = 50, GRENZE_MAX_CENT = 10_000;
const HILFE = "Ein großes KI-Modell liest deine Unterlagen noch einmal: Art, Bereich, Absender, Datum, Person, Beträge und die Reihenfolge der Seiten.\nNamen, Anschriften und Nummern verdeckt die App vorher, wie im ✦-Fenster. Firmen, Tage und Beträge bleiben lesbar.\nJeden Betrag prüft dein Gerät nach: Er gilt nur als sicher, wenn er wirklich so im Brief steht.\nGeändert wird nichts von selbst. Du siehst danach eine Liste vorher → nachher und wählst aus. Was du selbst gesetzt hast, bleibt.\nAnthropic kann Anfragen bis zu 30 Tage aufbewahren.";

/** Einstellen und starten. Bis zum Tipp auf „Start“ geht nichts hinaus. */
export function GegenlesenFenster({ handle, onZu, onNachrechnen, onListe, onGeaendert }: { handle: FileSystemDirectoryHandle; onZu: () => void; onNachrechnen: () => void; onListe: () => void; onGeaendert: () => Promise<void> }) {
  const z = useSyncExternalStore(gegenAbonnieren, gegenZustand), [zurueckLaeuft, setZurueckLaeuft] = useState(false), rueck = useMemo(() => new Set(schritteZurueck(z.rueck).rueck.map((r) => r.id)).size, [z.rueck]);
  const zurueck = async () => { if (zurueckLaeuft || !rueck) return; setZurueckLaeuft(true); setFehler(""); document.querySelector<HTMLElement>('[data-seiten-fenster="gegenlesen"]')?.focus(); /* der Knopf verschwindet gleich, Esc soll weiter gehen */ try { await gegenlesenRueckgaengig(); await onGeaendert(); } catch (e) { setFehler(e instanceof Error ? e.message : "Nicht zurückgenommen."); } finally { setZurueckLaeuft(false); } };
  const [alle, setAlle] = useState<Kandidat[] | null>(null), [system, setSystem] = useState(0), [fehlt, setFehlt] = useState<string | null>(null), [fehler, setFehler] = useState(""), [wahl, setWahl] = useState<string[]>([]), [nurUnsichere, setNurUnsichere] = useState(true), [g, setG] = useState(gemerkt), [offen, setOffen] = useState(false), [startet, setStartet] = useState(false);
  useEffect(() => { let aus = false; void (async () => {
    const [k, d, s] = await Promise.all([kandidatenLesen(handle), readLocalVaultData(handle), schluesselFehlt()]); if (aus) return;
    setSystem(systemZeichen(d.records, bereicheAus(d))); setFehlt(s); setAlle(k); const j = jahreVon(k).filter((x) => x.offen); setWahl(j.length ? [j[0].jahr] : []);
  })().catch((e) => { if (!aus) setFehler(e instanceof Error ? e.message : "Die Unterlagen ließen sich nicht lesen."); }); return () => { aus = true; }; }, [handle]);
  const merken = (x: Partial<Gemerkt>) => setG((v) => { const n = { ...v, ...x }; try { localStorage.setItem(WAHL, JSON.stringify(n)); } catch { /* gilt nur jetzt */ } return n; });
  const zeilen = useMemo(() => jahreVon(alle || []), [alle]), a = useMemo(() => auswaehlen(alle || [], { jahre: wahl, nurUnsichere, bild: g.bild || offen }), [alle, wahl, nurUnsichere, g.bild, offen]);
  const kosten = useMemo(() => schaetzen(a.liste, { preis: preisFuer(g.modell), systemZeichen: system, bild: g.bild, offen }), [a, g.modell, g.bild, offen, system]);
  const cent = centAusText(g.grenze), grenzeOk = cent !== null && cent >= GRENZE_MIN_CENT && cent <= GRENZE_MAX_CENT, fuenf = letzteJahre(5, new Date()).filter((j) => zeilen.some((z) => z.jahr === j)), unsicher = (alle || []).filter((k) => wahl.includes(k.datum?.slice(0, 4) || OHNE_DATUM) && k.unsicher.length).length;
  const bildHilft = useMemo(() => auswaehlen(alle || [], { jahre: wahl, nurUnsichere, bild: true }).liste.filter((k) => k.bildHilft).length, [alle, wahl, nurUnsichere]), betraege = (alle || []).filter((k) => k.unsicher.includes("Betrag unsicher")).length;
  const sperre = z.fremd ? { grund: ANDERES_FENSTER } : fehlt ? { grund: fehlt } : !a.liste.length ? { grund: "In dieser Auswahl gibt es nichts zu lesen.", ziel: "[data-gegen-jahre]" } : !grenzeOk ? { grund: "Trage eine Kostengrenze zwischen 0,50 € und 100 € ein.", ziel: "[data-gegen-grenze]" } : null;
  const los = async () => { if (startet) return; setStartet(true); setFehler(""); try { await gegenlesenStarten({ ids: a.liste.map((k) => k.id), modell: g.modell, grenzeEur: cent! / 100, bild: g.bild, offen }); onZu(); onListe(); } catch (e) { setFehler(e instanceof Error ? e.message : "Nicht gestartet."); setStartet(false); } };
  const jahr = (j: string, name: string, n: number) => { const an = wahl.includes(j); return <button key={j} type="button" className={`chip${an ? " aktiv" : ""}`} aria-pressed={an} onClick={() => setWahl(an ? wahl.filter((x) => x !== j) : [...wahl, j])} data-gegen-jahr={j}>{name}: {n}</button>; };
  return <Fenster marke="gegenlesen" titel="Mit KI gegenlesen" hilfe={HILFE} zu={startet} onZu={onZu}>
    {!alle && !fehler ? <Fortschritt name="Unterlagen werden gezählt"/> : alle && <div className="gegen-form">
      {z.antworten > 0 && <p className="gegen-zeile"><span>Vom letzten Mal: {unterlagen(z.antworten)} gelesen.</span> <button type="button" className="text-link" onClick={() => { onZu(); onListe(); }} data-gegen-liste>Liste ansehen <ChevronRight size={14} aria-hidden="true"/></button></p>}
      {rueck > 0 && <p className="gegen-zeile" data-gegen-rueck><span>Zuletzt übernommen: {unterlagen(rueck)}.</span> <button type="button" className="text-link" aria-busy={zurueckLaeuft || undefined} onClick={() => void zurueck()} data-gegen-zurueck>Rückgängig</button></p>}
      {betraege > 0 && <p className="gegen-zeile" data-gegen-zuerst><span>Erst ohne KI und ohne Kosten:</span> <button type="button" className="text-link" onClick={() => { onZu(); onNachrechnen(); }}>Beträge nachrechnen <ChevronRight size={14} aria-hidden="true"/></button></p>}
      <div className="gegen-feld" role="group" aria-label="Jahre" data-gegen-jahre><span>Welche Jahre?</span><div className="gegen-chips">{fuenf.length > 1 && <button type="button" className="text-link" onClick={() => setWahl(fuenf)} data-gegen-fuenf>Letzte 5 Jahre</button>}<button type="button" className="text-link" onClick={() => setWahl(wahl.length === zeilen.length ? [] : zeilen.map((z) => z.jahr))} data-gegen-alle>{wahl.length === zeilen.length ? "Keine" : "Alle"}</button>{zeilen.map((z) => jahr(z.jahr, z.jahr === OHNE_DATUM ? "Ohne Datum" : z.jahr, z.offen))}</div></div>
      <label className="checkbox-row"><input type="checkbox" checked={nurUnsichere} onChange={(e) => setNurUnsichere(e.target.checked)} data-gegen-unsichere/><span>Nur Unsichere ({unsicher})</span><InfoPopover label="Was ist unsicher?" text={"Unterlagen, bei denen dein Gerät selbst zweifelt: ein Betrag passt nicht zum Text oder lässt sich auf zwei Arten lesen, Datum, Absender, Person, Art oder Bereich fehlen, oder es ist nur wenig Text da."}/></label>
      <div className="gegen-paar"><label><span>Modell</span><select value={g.modell} onChange={(e) => merken({ modell: e.target.value })} data-gegen-modell>{GEGEN_MODELLE.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        <label><span>Kostengrenze in €</span><input inputMode="decimal" required value={g.grenze} aria-invalid={!grenzeOk || undefined} onChange={(e) => merken({ grenze: e.target.value })} data-gegen-grenze/></label></div>
      {!offen && <label className="checkbox-row"><input type="checkbox" checked={g.bild} onChange={(e) => merken({ bild: e.target.checked })} data-gegen-bild/><span>Seiten als Bild schicken: Namen und Nummern sind darin zu sehen<small>Nur, wo der Text nicht reicht ({bildHilft})</small></span></label>}
      <label className="checkbox-row"><input type="checkbox" checked={offen} onChange={(e) => setOffen(e.target.checked)} data-gegen-offen/><span>Text und Bild unverdeckt<small>Liest am genauesten. Namen, Anschriften und Nummern gehen dann lesbar an Anthropic.</small></span></label>
      <div className="gegen-summe" role="status" data-gegen-summe><strong>{unterlagen(a.liste.length)}{a.liste.length > 0 && ` · etwa ${eur(kosten.eur)}`}</strong>{kosten.bilder > 0 && <span>dazu {kosten.bilder} {kosten.bilder === 1 ? "Seitenbild" : "Seitenbilder"}</span>}{a.schon > 0 && <span>{a.schon} schon gegengelesen</span>}{Object.entries(a.gesperrt).map(([grund, n]) => <span key={grund}>{n} {n === 1 ? "bleibt" : "bleiben"} hier: {grund}</span>)}
        {grenzeOk && kosten.eur > cent! / 100 && <span>Mehr als deine Grenze. Der Lauf hält dort an, du kannst später weitermachen.</span>}</div>
      <p className="gegen-hinweis">Läuft über deinen eigenen Claude-Schlüssel und kostet zusätzlich zu einem Claude-Abo.<InfoPopover label="Wie wird gerechnet?" text={"Die Schätzung kommt aus der Länge deiner Texte und der Zahl der Seiten. Gezählt wird, was Anthropic wirklich berechnet.\nVor jeder Anfrage prüft die App, ob sie auch im teuersten Fall noch unter deine Grenze passt. Diese Grenze gilt nur für das Gegenlesen, die Tagesgrenze im ✦-Fenster zählt extra."}/></p>
      {z.fremd && <p className="gegen-hinweis" role="status" data-gegen-fremd>{ANDERES_FENSTER}</p>}
      {fehlt && <p className="form-error" role="alert" data-gegen-schluessel>{fehlt}</p>}
      <div className="modal-actions"><button type="button" className="button primary knopf-haupt" aria-busy={startet || undefined} {...sperrKnopf(sperre, () => void los())} data-gegen-start>Start{a.liste.length > 0 ? `: ${unterlagen(a.liste.length)}` : ""}</button></div>
    </div>}
    {fehler && <p className="form-error" role="alert">{fehler}</p>}
  </Fenster>;
}

type Eintrag = { id: string; titel: string; ab?: boolean; nurHinweis?: boolean; v: Vorschlag };
const rang = (v: Vorschlag) => (v.vonHand ? 3 : v.nurHinweis ? 2 : v.sicher ? 0 : 1);
const LISTE_HILFE = "Hier steht nur, wo die KI etwas anderes liest als deine Akte. Angehakt ist, was sicher ist: Bei Beträgen und Tagen steht die Stelle so im Brief, dein Gerät liest dort dasselbe, und es ist wirklich die Endsumme oder das Briefdatum. Art und Bereich sind angehakt, wenn dein Gerät dasselbe erkennt oder bisher nichts dastand.\nAlles andere sieh dir bitte an und hake es selbst an. Was du von Hand gesetzt hast, ändert die App nie.\n„Rückgängig“ holt den ganzen Lauf zurück, auch wenn du in mehreren Schritten übernommen hast.";
const tag = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split("-").reverse().join(".") : s);
/** Zeile über der Bibliothek: Stand des Laufs, danach die Liste. */
export function GegenlesenZeile({ handle, auf, onGeaendert, onOeffnen, onSeiten }: { handle: FileSystemDirectoryHandle; /** zählt hoch, wenn die Liste gezeigt werden soll */ auf: number; onGeaendert: () => Promise<void>; onOeffnen: (id: string) => void; onSeiten: (id: string) => void }) {
  const z = useSyncExternalStore(gegenAbonnieren, gegenZustand), l = z.lauf, [zu, setZu] = useState(false), [liste, setListe] = useState<{ nr: number; v: Eintrag[] } | null>(null), [neueGrenze, setNeueGrenze] = useState(""), [fehler, setFehler] = useState(""), [arbeitet, setArbeitet] = useState(false), kasten = useRef<HTMLDivElement>(null), nr = useRef(0);
  // in den Blick, wenn der Nutzer hier etwas angestoßen hat: beim Start und wenn die Liste da ist
  useEffect(() => { if (auf) setZu(false); }, [auf]); const listeNr = liste?.nr || 0; useEffect(() => { if (!auf) return; const t = window.setTimeout(() => kasten.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 60); return () => window.clearTimeout(t); }, [auf, listeNr]);
  useEffect(() => { if (z.aktiv) { setZu(false); setListe(null); } }, [z.aktiv]);
  const zeigen = z.geladen && !z.aktiv && !z.fremd && z.antworten > 0 && !zu;
  useEffect(() => { if (!zeigen) return; let aus = false; void vorschlaegeLesen(handle).then((v) => { if (!aus) setListe({ nr: ++nr.current, v: v.sort((a, b) => rang(a) - rang(b) || a.titel.localeCompare(b.titel, "de", { numeric: true })).map((x) => ({ id: x.schluessel, titel: x.titel, ab: !x.sicher, ...(x.nurHinweis ? { nurHinweis: true } : {}), v: x })) }); }).catch((e) => { if (!aus) setFehler(e instanceof Error ? e.message : "Die Liste ließ sich nicht lesen."); }); return () => { aus = true; }; }, [handle, zeigen, z.antworten]);
  useEffect(() => { laufzeileStumm(true); return () => laufzeileStumm(false); }, []);
  if (!z.geladen) return null;
  const tun = async (f: () => Promise<unknown>) => { if (arbeitet) return; setArbeitet(true); setFehler(""); try { await f(); } catch (e) { setFehler(e instanceof Error ? e.message : "Das hat nicht geklappt."); } finally { setArbeitet(false); } };
  const ausgelassen = l ? Object.entries(Object.values(l.ausgelassen).reduce<Record<string, number>>((m, g) => ({ ...m, [g]: (m[g] || 0) + 1 }), {})) : [], rest = l && !z.aktiv && l.stand !== "fertig" ? l.warten.length : 0, c = centAusText(neueGrenze), mehr = c !== null && l !== null && c / 100 > ausgegeben(l) + 0.4 && c <= GRENZE_MAX_CENT;
  const schliessen = async () => { const da = (liste?.v || []).filter((e) => !e.nurHinweis).length; if (!da) { await antwortenVerwerfen(); return setZu(true); }
    const w = await askChoice("Liste schließen\nDie Vorschläge bleiben gespeichert. Du findest sie wieder unter „Filter“ › „Mit KI gegenlesen“.", [{ id: "spaeter", label: "Später weitermachen" }, { id: "weg", label: "Rest verwerfen" }], "Abbrechen"); if (!w) return; if (w === "weg") await antwortenVerwerfen(); setZu(true); setListe(null); }; // beim nächsten Öffnen neu gerechnet, nie der Stand von vor dem Übernehmen
  if (z.fremd) return <div className="vorbild-zeile" ref={kasten} data-gegen-lauf="fremd"><div className="vorbild-reihe"><span className="vorbild-satz" role="status">{ANDERES_FENSTER}</span></div></div>;
  if (z.aktiv && l) return <div className="vorbild-zeile gegen-lauf" ref={kasten} data-gegen-lauf="laeuft" data-gegen-stand={standSatz(l)}>
    <Fortschritt name="Gegenlesen" n={l.gesamt - l.warten.length} gesamt={l.gesamt} aktion={<button type="button" className="button secondary" aria-busy={haeltAn() || undefined} onClick={gegenlesenAnhalten} data-gegen-anhalten>{haeltAn() ? "Hält an …" : "Anhalten"}</button>}/>
    <span data-gegen-kosten>Bisher {kostenSatz(l)}{z.wartet && ` · ${z.wartet}`}{l.offen && ` · ${UNVERDECKT}`}</span></div>;
  if (zu) return null;
  const pausiert = rest > 0 && l && <div className="vorbild-zeile" data-gegen-lauf={l.stand}><div className="vorbild-reihe"><span className="vorbild-satz" role="status" data-gegen-stand>{laufGrund(l)} Gelesen: {standSatz(l)}{l.offen && ` · ${UNVERDECKT}`}</span>
    {l.stand === "grenze" ? <><label className="gegen-mehr"><span>Neue Grenze in €</span><input inputMode="decimal" value={neueGrenze} onChange={(e) => setNeueGrenze(e.target.value)} data-gegen-neue-grenze/></label><button type="button" className="button secondary" {...sperrKnopf(!mehr ? { grund: `Trage eine höhere Grenze ein, mehr als ${eur(ausgegeben(l) + 0.4)}.`, ziel: "[data-gegen-neue-grenze]" } : null, () => void gegenlesenWeiter(c! / 100))} data-gegen-weiter>{weiterWort(l)}</button></> : <button type="button" className="button secondary" onClick={() => void gegenlesenWeiter()} data-gegen-weiter>{weiterWort(l)}</button>}
    <button type="button" className="text-link" onClick={() => void tun(laufBeenden)} data-gegen-beenden>{unterlagen(rest)} nicht mehr lesen</button></div></div>;
  const nichtGelesen = ausgelassen.length > 0 && !rest && <p className="gegen-hinweis" data-gegen-ausgelassen>Nicht gelesen: {ausgelassen.map(([g, n]) => `${n} ${g}`).join(" · ")}</p>;
  const n = liste?.v.length || 0, sicher = (liste?.v || []).filter((e) => e.v.sicher).length, ansehen = (liste?.v || []).filter((e) => !e.v.sicher && !e.v.vonHand).length;
  return <div ref={kasten} data-gegenlesen>{pausiert}{fehler && <p className="form-error" role="alert">{fehler}</p>}
    {zeigen && liste && (n ? <SammelZeile<Eintrag, Awaited<ReturnType<typeof gegenlesenUebernehmen>>["rueck"]> key={liste.nr} marke="gegenlesen" fest={liste.v} startAuf stand={liste.nr} laden={async () => liste.v} hilfe={LISTE_HILFE} knopf="Übernehmen" wort={["Angabe", "Angaben"]} fertig="übernommen" onZu={() => void tun(schliessen)}
      satz={() => [`Die KI liest ${n} ${n === 1 ? "Angabe" : "Angaben"} anders`, sicher && `${sicher} sicher`, ansehen && `${ansehen} bitte ansehen`].filter(Boolean).join(" · ")} darunter={(e) => <Zeile v={e.v} onOeffnen={onOeffnen} onSeiten={onSeiten}/>}
      uebernehmen={async (w) => { const r = await gegenlesenUebernehmen(handle, w.map((e) => e.v)); await rueckAnhaengen(r.rueck); await onGeaendert().catch(() => undefined); return r; }} zurueck={async () => { await gegenlesenRueckgaengig(); await onGeaendert().catch(() => undefined); }}/>
      : <div className="vorbild-zeile" data-gegen-lauf="leer"><div className="vorbild-reihe"><span className="notiz-gespeichert" role="status" data-erledigt>✓ {unterlagen(z.antworten)} gegengelesen, alles passt</span><button type="button" className="icon-button" aria-label="Schließen" title="Schließen" onClick={() => void tun(schliessen)} data-gegen-zu><X size={16}/></button></div></div>)}
    {nichtGelesen}
  </div>;
}
function Zeile({ v, onOeffnen, onSeiten }: { v: Vorschlag; onOeffnen: (id: string) => void; onSeiten: (id: string) => void }) {
  return <div className="betraege-vergleich" data-gegen-vergleich={v.schluessel} data-feld={v.feld} data-sicher={v.sicher ? "ja" : "nein"}>
    <span>{FELD_NAME[v.feld]}: {v.feld === "seiten" ? <>richtig wäre <strong>{v.neu}</strong></> : <>{v.alt ? <><s>{tag(v.alt)}</s> → </> : "fehlt → "}<strong>{tag(v.neu)}</strong></>}</span>
    {v.stelle && <q title={v.stelle}>{v.stelle}</q>}
    {v.grund && <small>{v.grund}</small>}
    <button type="button" className="text-link" onClick={() => (v.feld === "seiten" ? onSeiten(v.id) : onOeffnen(v.id))} data-gegen-ansehen>{v.feld === "seiten" ? "Seiten ordnen" : "Brief ansehen"} <ChevronRight size={14} aria-hidden="true"/></button>
  </div>;
}
