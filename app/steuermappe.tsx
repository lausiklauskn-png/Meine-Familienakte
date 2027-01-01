"use client";
// Steuermappe (Plan 2026-12-08, Bausitzung D, S1 + S2; Vorlage docs/vorschau/steuermappe-2026-12-08.html mit Klaus' Korrekturen):
// (a) kein Text erzeugt eine zusätzliche Zeile in schmaler Spalte – Zeilen einzeilig mit „…“, Leeres über die ganze Breite;
// (b) alle erklärenden Sätze nur hinter ⓘ; (c) „Keine Steuerberatung“ steht im Haftungsausschluss, nicht auf der Seite.
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronRight, PenLine, Receipt, X } from "lucide-react";
import "./steuermappe.css";
import { InfoPopover } from "./ui-controls";
import { useVerschiebbar } from "./fliegend";
import { useHandyBesitzer } from "./handy-besitzer";
import { workspaceStorage } from "../lib/demo-workspace";
import { STEUER_KATEGORIEN, SITUATION_START, eur, kategorieTipp, kategorieVon, mappeBauen, merkmalLesen, situationChips, situationLesen, steuerJahre, steuerOffen, steuerVorschlag,
  type SteuerDokument, type SteuerKategorieId, type SteuerMerkmal, type SteuerPerson, type SteuerSituation, type SteuerVorschlag } from "../lib/steuermappe";
import { centAusText, type Betrag } from "../lib/betraege";
import type { LocalDocument } from "./local-vault";

const SITUATION_SCHLUESSEL = "familienakte-steuer-situation-v1";
/** 2.28.124 (Klaus las „2 von 5 erwarteten Belegen“ als Zahl der Belege, obwohl alle Kacheln 0 zeigten): gezählt werden Punkte. */
const STAND_HILFE = "Was zählt hier?\n• Jede Kachel unten steht für Belege, die in deiner Lage erwartet werden – jeder erwartete Beleg ist ein Punkt.\n• Erledigt ist ein Punkt, sobald ein passender Beleg in der Mappe liegt.\n• Was „kommt über ELSTER“ (z. B. Lohnsteuerbescheinigung, Krankenversicherung), zählt als erledigt – dafür musst du nichts tun.\n• Darum können Punkte erledigt sein, obwohl die Kacheln 0 Belege zeigen.";

export function situationHolen(): SteuerSituation { try { return situationLesen(JSON.parse(workspaceStorage.getItem(SITUATION_SCHLUESSEL) || "null")); } catch { return SITUATION_START; } }
function situationMerken(s: SteuerSituation) { try { workspaceStorage.setItem(SITUATION_SCHLUESSEL, JSON.stringify(s)); } catch { /* gilt bis zum Neuladen */ } }

/** LocalDocument → Sicht der Steuermappe. */
export function steuerDokument(d: LocalDocument): SteuerDokument {
  return { id: d.id, titel: (d.titel || d.originalName.replace(/\.[A-Za-z0-9]{1,6}$/, "").replace(/_/g, " ")).replace(/\s+/g, " ").trim(), name: d.originalName, datum: d.documentDate, hinzugefuegt: d.addedAt, bereich: d.category,
    text: d.textAuszug, mime: d.mimeType, groesse: d.sizeBytes, sha256: d.checksum || null, steuer: merkmalLesen(d.steuer), aussortiert: !!d.aussortiert, ...(d.betraege?.length ? { betraege: d.betraege } : {}) };
}
/** Eingabe von Hand → Cent (2.28.145: derselbe Betragsleser wie überall); „0“ bleibt erlaubt. */
const centAus = (t: string): number | null => /^\s*0+(?:[.,]0{1,2})?\s*€?\s*$/.test(t) ? 0 : /^\s*[−–-]/.test(t) ? null : centAusText(t);
const centText = (c: number | null | undefined) => c == null ? "" : (c / 100).toFixed(2).replace(".", ",");
const tag = (iso: string | null | undefined) => iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.` : "";
const vorjahr = () => new Date().getFullYear() - 1;

// ---------- Dialog „Für die Steuer“ (Bibliothek, „Andere Kategorie“, Prüf-Fenster) ----------
export function SteuerDialog({ titel, start, vorschlag, personen, onSpeichern, onZu }: {
  titel: string; start?: SteuerMerkmal | null; vorschlag?: SteuerVorschlag | null; personen: SteuerPerson[];
  onSpeichern: (m: SteuerMerkmal | null) => Promise<void> | void; onZu: () => void;
}) {
  const ja = start?.stand === "ja" ? start : null;
  const [jahr, setJahr] = useState(ja?.jahr ?? vorschlag?.jahr ?? vorjahr());
  const [kategorie, setKategorie] = useState<SteuerKategorieId>(ja?.kategorie ?? vorschlag?.kategorie ?? "arbeit");
  const [person, setPerson] = useState(ja?.person ?? "");
  const [betrag, setBetrag] = useState(centText(ja?.cent ?? vorschlag?.cent));
  const [laeuft, setLaeuft] = useState(false); const [fehler, setFehler] = useState("");
  const jahre = useMemo(() => { const h = new Date().getFullYear(); const l = new Set([h + 1, h, h - 1, h - 2, h - 3, jahr]); return [...l].sort((a, b) => b - a); }, [jahr]);
  const tun = async (m: SteuerMerkmal | null) => { setLaeuft(true); setFehler(""); try { await onSpeichern(m); onZu(); } catch (e) { setFehler(e instanceof Error ? e.message : "Nicht gespeichert."); } finally { setLaeuft(false); } };
  const speichern = () => { const c = centAus(betrag); if (betrag.trim() && c === null) { setFehler("Betrag bitte als Zahl mit Komma, z. B. 1.250,00."); return; } void tun({ stand: "ja", jahr, kategorie, person: person || null, cent: c, absender: ja?.absender ?? vorschlag?.absender ?? null, am: new Date().toISOString(), uebergeben: ja?.uebergeben ?? null }); };
  // B2 (HS2 10.12.2026): an der Kopfzeile verschiebbar wie das ✦-Fenster (Platz je Gerät gemerkt, Doppeltipp setzt zurück).
  const flug = useVerschiebbar<HTMLDivElement>("familienakte_steuer_fenster_lage_v1", { sichtbar: 72, sichtbarLinks: 120 });
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !laeuft) onZu(); }} onKeyDown={(e) => { if (e.key === "Escape") onZu(); }}>
    <div ref={flug.ref} style={flug.style} className="modal steuer-dialog" role="dialog" aria-modal="true" aria-labelledby="steuer-dialog-titel" data-steuer-dialog>
      <div className="modal-head ki-griff" {...flug.griff} title="Ziehen verschiebt das Fenster. Doppeltipp setzt es zurück." data-steuer-dialog-griff><div><span className="eyebrow dark sm-flach">{titel}</span><h2 id="steuer-dialog-titel">Für die Steuer</h2></div><button type="button" className="icon-button" onClick={onZu} aria-label="Fenster schließen"><X/></button></div>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); speichern(); }}>
        <label><span className="sm-mit-info">Steuerjahr {vorschlag?.jahrPruefen && !ja && <em className="sm-pruefen">Jahr prüfen</em>}<InfoPopover label="Steuerjahr erklären" text="Es zählt der Tag der Zahlung, nicht das Datum der Rechnung. Eine Rechnung vom Dezember, bezahlt im Januar, gehört ins neue Jahr. Ausnahme: Lohnsteuer- und Jahresbescheinigungen gehören in das Jahr, das sie nennen."/></span>
          <select value={jahr} onChange={(e) => setJahr(Number(e.target.value))} data-steuer-dialog-jahr>{jahre.map((j) => <option key={j} value={j}>{j}</option>)}</select></label>
        <label><span>Kategorie</span><select value={kategorie} onChange={(e) => setKategorie(e.target.value as SteuerKategorieId)} data-steuer-dialog-kategorie>{STEUER_KATEGORIEN.map((k) => <option key={k.id} value={k.id}>{k.wort} · {k.fach}</option>)}</select></label>
        <label><span>Person</span><select value={person} onChange={(e) => setPerson(e.target.value)} data-steuer-dialog-person><option value="">Familie / gemeinsam</option>{personen.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label><span className="sm-mit-info">Betrag in € {kategorie === "haus" && <InfoPopover label="Betrag bei Handwerkern" text="Bei Handwerkern und haushaltsnahen Diensten nur den Lohnanteil (Arbeit, Fahrt) eintragen, nicht das Material."/>}</span>
          <input value={betrag} onChange={(e) => setBetrag(e.target.value)} inputMode="decimal" placeholder="z. B. 42,90" data-steuer-dialog-betrag/></label>
        {fehler && <p className="form-error" role="alert">{fehler}</p>}
        <div className="modal-actions">
          {ja ? <button type="button" className="button secondary gefahr" disabled={laeuft} onClick={() => void tun(null)} data-steuer-dialog-entfernen>Entfernen</button>
            : <button type="button" className="button secondary" disabled={laeuft} onClick={() => void tun({ stand: "nein", jahr, kategorie, am: new Date().toISOString() })} data-steuer-dialog-nein>Nicht für die Steuer</button>}
          <button type="button" className="button secondary" onClick={onZu}>Abbrechen</button>
          <button type="submit" className="button primary" disabled={laeuft} data-steuer-dialog-speichern><Check size={16}/> Für die Steuer</button>
        </div>
      </form>
    </div>
  </div>;
}

/** Knopf an der Bibliothekszeile: setzt das Merkmal nachträglich (grün, wenn gesetzt). */
export function SteuerKnopf({ dokument, personen, onSpeichern }: { dokument: LocalDocument; personen: SteuerPerson[]; onSpeichern: (m: SteuerMerkmal | null) => Promise<void> }) {
  const [auf, setAuf] = useState(false);
  const d = steuerDokument(dokument); const ja = d.steuer?.stand === "ja";
  const v = auf && !d.steuer ? steuerVorschlag({ titel: d.titel, name: d.name, text: d.text, datum: d.datum, hinzugefuegt: d.hinzugefuegt, betraege: d.betraege }, situationHolen()) : null;
  return <><button type="button" className={`icon-button steuer-knopf${ja ? " an" : ""}`} onClick={() => setAuf(true)} title={ja ? `Für die Steuer ${d.steuer!.jahr}: ${kategorieVon(d.steuer!.kategorie)?.wort}` : "Für die Steuer"} aria-label={`„${d.titel}“ für die Steuer`} data-bibliothek-steuer={d.id}><Receipt size={16} aria-hidden="true"/></button>
    {auf && <SteuerDialog titel={d.titel} start={d.steuer} vorschlag={v} personen={personen} onSpeichern={onSpeichern} onZu={() => setAuf(false)}/>}</>;
}

/** Prüf-Fenster: Vorschlag beim Ablegen – ein Tipp bestätigt, „ändern“ öffnet den Dialog. Gespeichert wird mit dem Ablegen. */
export function SteuerAblegenZeile({ quelle, personen, wert, onWert }: { quelle: { titel?: string; name?: string; text?: string; datum?: string; absender?: string; /** 2.28.145: im selben Fenster eingetragene Beträge gehen vor */ betraege?: Betrag[] }; personen: SteuerPerson[]; wert: SteuerMerkmal | null; onWert: (m: SteuerMerkmal | null) => void }) {
  const [dialog, setDialog] = useState(false);
  const v = useMemo(() => steuerVorschlag({ ...quelle, hinzugefuegt: new Date().toISOString() }, situationHolen()), [quelle.titel, quelle.name, quelle.text, quelle.datum, quelle.absender, (quelle.betraege || []).map((b) => `${b.rolle}|${b.cent}`).join()]);
  if (!v && !wert) return null;
  const zeige = wert?.stand === "ja" ? wert : null;
  const k = kategorieVon(zeige?.kategorie || v!.kategorie)!;
  return <div className={`steuer-ablegen${zeige ? " an" : ""}`} data-steuer-ablegen={zeige ? "ja" : wert?.stand === "nein" ? "nein" : "vorschlag"}>
    <Receipt size={15} aria-hidden="true"/>
    <span className="sm-flach" data-erledigt={zeige ? "ja" : undefined}>{zeige ? "✓ Für die Steuer" : wert?.stand === "nein" ? "Nicht für die Steuer" : "Für die Steuer?"} · {k.wort} {(zeige || v!).jahr}{(zeige ? zeige.cent : v!.cent) != null ? ` · ${eur((zeige ? zeige.cent : v!.cent)!)}` : ""}</span>
    {!wert && v && <button type="button" className="button primary compact-button" onClick={() => onWert({ stand: "ja", jahr: v.jahr, kategorie: v.kategorie, cent: v.cent, absender: v.absender, person: null, am: new Date().toISOString() })} data-steuer-ablegen-ja>Ja</button>}
    {wert ? <button type="button" className="link-button" onClick={() => onWert(null)} data-steuer-ablegen-zurueck>zurück</button> : <button type="button" className="link-button" onClick={() => setDialog(true)}>ändern</button>}
    {dialog && <SteuerDialog titel={quelle.titel || quelle.name || "Unterlage"} vorschlag={v} start={wert} personen={personen} onSpeichern={(m) => onWert(m)} onZu={() => setDialog(false)}/>}
  </div>;
}

// ---------- Seite ----------
type Props = {
  dokumente: LocalDocument[]; personen: SteuerPerson[];
  /** Merkmale speichern (Register), danach neu lesen. Ohne Tresor: undefined. */
  speichern?: (liste: Array<{ id: string; steuer: SteuerMerkmal | null }>) => Promise<void>;
  onOpenDocument: (id: string) => void; onBibliothek: () => void;
  ausgabe?: { zip: (jahr: number, situation: SteuerSituation, ich: string | null) => Promise<string>; bookledger?: (jahr: number, situation: SteuerSituation, ich: string | null) => Promise<string> };
};
const BESTAETIGEN_ZEILEN = 6;

export function SteuermappeSeite({ dokumente, personen, speichern, onOpenDocument, onBibliothek, ausgabe }: Props) {
  const ich = useHandyBesitzer();
  const [situation, setSituation] = useState<SteuerSituation>(situationHolen);
  const [sitAuf, setSitAuf] = useState(false);
  const docs = useMemo(() => dokumente.map(steuerDokument), [dokumente]);
  const zuBestaetigen = useMemo(() => steuerOffen(docs, situation), [docs, situation]);
  const [jahr, setJahr] = useState(vorjahr);
  /* Das gewählte Jahr bleibt immer stehen, auch wenn sein letzter Vorschlag gerade „Nein“ bekam: sonst zeigte das Menü ein anderes Jahr als die Seite. */
  const jahre = useMemo(() => [...new Set([...steuerJahre(docs, zuBestaetigen), ...((globalThis as { __jahrFaelltAlt?: boolean }).__jahrFaelltAlt /* nur Gegenprobe */ ? [] : [jahr])])].sort((a, b) => b - a), [docs, zuBestaetigen, jahr]);
  const mappe = useMemo(() => mappeBauen(docs, jahr, situation, zuBestaetigen), [docs, jahr, situation, zuBestaetigen]);
  const [auf, setAuf] = useState<SteuerKategorieId | "">("");
  const [dialog, setDialog] = useState<{ id: string; vorschlag?: SteuerVorschlag } | null>(null);
  const [alleBest, setAlleBest] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, setLaeuft] = useState("");
  useEffect(() => { situationMerken(situation); }, [situation]);
  const name = (id?: string | null) => id ? personen.find((p) => p.id === id)?.name || "Person" : "Familie";
  const setzen = async (liste: Array<{ id: string; steuer: SteuerMerkmal | null }>, text: string) => {
    if (!speichern) { setMeldung({ ok: false, text: "Bitte zuerst den Tresor öffnen." }); return; }
    try { await speichern(liste); setMeldung({ ok: true, text }); } catch (e) { setMeldung({ ok: false, text: e instanceof Error ? e.message : "Nicht gespeichert." }); }
  };
  const ausgeben = async (art: "zip" | "bookledger") => {
    const f = art === "zip" ? ausgabe?.zip : ausgabe?.bookledger; if (!f) return;
    setLaeuft(art); setMeldung(null);
    try { setMeldung({ ok: true, text: await f(jahr, situation, ich) }); } catch (e) { setMeldung({ ok: false, text: e instanceof Error ? e.message : "Nicht weitergegeben." }); } finally { setLaeuft(""); }
  };
  const offen = mappe.kacheln.find((k) => k.kategorie.id === auf);
  const dialogDok = dialog ? docs.find((d) => d.id === dialog.id) : null;
  const best = alleBest ? mappe.bestaetigen : mappe.bestaetigen.slice(0, BESTAETIGEN_ZEILEN);
  const chips = situationChips(situation);

  return <div className="steuermappe" data-steuermappe={jahr}>
    <header className="page-title kopf-flach sm-kopf"><div><Receipt/></div>
      <h1><span className="kopf-text">Steuermappe</span><select value={jahr} onChange={(e) => { setJahr(Number(e.target.value)); setAuf(""); setMeldung(null); }} aria-label="Steuerjahr" data-steuer-jahr>{jahre.map((j) => <option key={j} value={j}>{j}</option>)}</select>
        <span className="kopf-frage"><InfoPopover label="Steuermappe erklären" text={`Alles, was du für die Steuererklärung ${jahr} brauchst, gesammelt aus deiner Akte. An jeder Unterlage lässt sich „Für die Steuer“ setzen (Bibliothek, Symbol Beleg); passende Unterlagen schlägt die App unter „Zum Bestätigen“ vor.`}/></span></h1>
    </header>

    <section className="card sm-situation" data-steuer-situation>
      <div className="sm-zeile"><strong className="sm-flach">Meine Situation</strong>
        <button type="button" className="link-button sm-aendern" aria-expanded={sitAuf} onClick={() => setSitAuf(!sitAuf)} data-steuer-situation-aendern>{sitAuf ? "fertig" : "ändern"}</button>
        <InfoPopover label="Meine Situation erklären" text="Danach richtet sich, welche Kategorien hier stehen. Kategorien mit Belegen stehen immer da. Bleibt auf dem Gerät."/></div>
      <div className="sm-chips">{chips.length ? chips.map((c) => <span key={c} className="sm-chip">{c}</span>) : <span className="sm-chip leer">noch nichts gewählt</span>}</div>
      {sitAuf && <div className="sm-situation-form" data-steuer-situation-form>
        {([["arbeitnehmer", "Arbeitnehmer"], ["rente", "Rente"], ["verheiratet", "verheiratet, gemeinsam"], ["homeoffice", "Homeoffice"], ["geldanlage", "Geldanlage"], ["vermietung", "Vermietung"]] as const).map(([k, t]) =>
          <label key={k} className="check-row"><input type="checkbox" checked={situation[k]} onChange={(e) => setSituation({ ...situation, [k]: e.target.checked })} data-steuer-sit={k}/><span>{t}</span></label>)}
        <label className="sm-zahl"><span>Kinder</span><input type="number" min={0} max={12} value={situation.kinder} onChange={(e) => setSituation({ ...situation, kinder: Math.max(0, Math.min(12, Number(e.target.value) || 0)) })} data-steuer-sit="kinder"/></label>
        <label className="sm-zahl"><span>Pendeln km</span><input type="number" min={0} max={500} value={situation.pendelnKm ?? ""} onChange={(e) => setSituation({ ...situation, pendelnKm: e.target.value ? Math.max(0, Math.min(500, Number(e.target.value) || 0)) : null })} data-steuer-sit="pendeln"/></label>
      </div>}
    </section>

    <section className="card sm-stand" data-steuer-stand={mappe.prozent}><strong className="sm-flach">Stand {mappe.prozent} %</strong><span className="sm-balken" aria-hidden="true"><i style={{ width: `${mappe.prozent}%` }}/></span><small className="sm-flach" data-steuer-punkte>{mappe.da} von {mappe.soll} Punkten erledigt</small><InfoPopover label="Stand erklären" text={STAND_HILFE}/></section>

    <h2 className="sm-eb">Kategorien</h2>
    <div className="sm-kacheln" data-steuer-kacheln>
      {mappe.kacheln.map((k) => <button key={k.kategorie.id} type="button" className={`sm-kachel st-${k.status}`} aria-expanded={auf === k.kategorie.id} onClick={() => setAuf(auf === k.kategorie.id ? "" : k.kategorie.id)} data-steuer-kachel={k.kategorie.id}>
        <b className="sm-flach">{k.kategorie.wort}</b><small className="sm-flach">{k.kategorie.fach}</small>
        <span className="sm-z"><span className="sm-flach">{k.belege.length} {k.belege.length === 1 ? "Beleg" : "Belege"}</span><em data-steuer-summe>{k.cent ? eur(k.cent) : ""}</em></span>
        <span className="sm-st sm-flach" data-erledigt={k.status === "voll" ? "ja" : undefined}>{k.status === "elster" ? `→ ${k.kategorie.id === "lohn" ? "kommt über ELSTER" : k.kategorie.elster}` : k.status === "voll" ? "✓ vollständig" : k.status === "fehlt" ? `● ${k.fehlt} fehlt noch` : k.status === "leer" ? "● noch leer" : k.belege.length ? "✓ gesammelt" : "–"}</span>
      </button>)}
    </div>
    {offen && <section className="card sm-liste" data-steuer-liste={offen.kategorie.id}>
      <div className="sm-zeile sm-liste-kopf"><strong className="sm-flach">{offen.kategorie.wort}</strong><InfoPopover label={`${offen.kategorie.wort} erklären`} text={kategorieTipp(offen.kategorie.id, jahr, situation, offen.cent)}/><button type="button" className="icon-button" onClick={() => setAuf("")} aria-label="Kategorie schließen"><X size={16}/></button></div>
      {offen.belege.length ? offen.belege.map((b) => <div key={b.dokument.id} className="sm-beleg" data-steuer-beleg={b.dokument.id}>
        <span className="sm-d">{tag(b.dokument.datum || b.dokument.hinzugefuegt)}</span>
        <button type="button" className="link-button sm-flach sm-t" onClick={() => onOpenDocument(b.dokument.id)} title={b.dokument.titel}>{b.dokument.titel}</button>
        <span className="sm-pers sm-flach">{name(b.merkmal.person)}</span>
        <span className="sm-b">{b.merkmal.cent != null ? eur(b.merkmal.cent) : "–"}</span>
        {speichern && <button type="button" className="icon-button" onClick={() => setDialog({ id: b.dokument.id })} aria-label={`„${b.dokument.titel}“ ändern`} data-steuer-beleg-aendern={b.dokument.id}><PenLine size={15}/></button>}
      </div>) : <p className="sm-leer sm-flach">Noch kein Beleg.</p>}
    </section>}

    <div className="sm-zwei">
      <section className="card sm-fehlt" data-steuer-fehlt>
        <h2 className="sm-eb">Fehlt noch</h2>
        {mappe.fehlt.length ? mappe.fehlt.map((f) => <div key={f.art + f.titel} className="sm-f" data-steuer-fehlt-art={f.art}>
          <span className={`sm-i ${f.art === "elster" ? "e" : "a"}`}>{f.art === "elster" ? "→" : "!"}</span>
          <span className="sm-ft"><span className="sm-flach">{f.titel}</span><small className="sm-flach">{f.kurz}</small></span>
          {f.art === "elster" && <InfoPopover label={`${f.titel} erklären`} text="Lohnsteuerbescheinigung und Versicherungsbeiträge kennt das Finanzamt schon: in ELSTER über den Belegabruf. Hier musst du nichts fotografieren."/>}
        </div>) : <p className="sm-leer sm-flach">Nichts offen.</p>}
      </section>
      <section className="card sm-best" data-steuer-bestaetigen={mappe.bestaetigen.length}>
        <h2 className="sm-eb">Zum Bestätigen</h2>
        {best.length ? best.map(({ dokument: d, vorschlag: v }) => { const k = kategorieVon(v.kategorie)!; return <div key={d.id} className="sm-f" data-steuer-vorschlag={d.id}>
          <span className="sm-i e">?</span>
          <span className="sm-ft"><span className="sm-flach"><button type="button" className="link-button" onClick={() => onOpenDocument(d.id)}>{d.titel}</button>{v.cent != null && <b> · {eur(v.cent)}</b>}</span><small className="sm-flach">→ {k.wort} · {v.grund}</small>
            <span className="sm-rk">
              <button type="button" className="button primary compact-button" disabled={!speichern} onClick={() => void setzen([{ id: d.id, steuer: { stand: "ja", jahr: v.jahr, kategorie: v.kategorie, cent: v.cent, absender: v.absender, person: null, am: new Date().toISOString() } }], `Gespeichert ✓ „${d.titel}“ in ${k.wort}.`)} data-steuer-ja={d.id}>Ja</button>
              <button type="button" className="button secondary compact-button" disabled={!speichern} onClick={() => void setzen([{ id: d.id, steuer: { stand: "nein", jahr: v.jahr, kategorie: v.kategorie, am: new Date().toISOString() } }], `„${d.titel}“ ist nicht für die Steuer.`)} data-steuer-nein={d.id}>Nein</button>
              <button type="button" className="button secondary compact-button" disabled={!speichern} onClick={() => setDialog({ id: d.id, vorschlag: v })} data-steuer-andere={d.id}>Andere Kategorie</button>
            </span></span>
        </div>; }) : <p className="sm-leer sm-flach">Alles bestätigt.</p>}
        {mappe.bestaetigen.length > BESTAETIGEN_ZEILEN && <button type="button" className="link-button" onClick={() => setAlleBest(!alleBest)} data-steuer-alle>{alleBest ? <>weniger <ChevronDown size={14}/></> : <>alle {mappe.bestaetigen.length} zeigen <ChevronRight size={14}/></>}</button>}
      </section>
    </div>

    <section className="card sm-weiter" data-steuer-weitergeben>
      <div className="sm-zeile"><h2 className="sm-eb">Fertig? Weitergeben</h2><InfoPopover label="Weitergeben erklären" text="Belege aufbewahren – das Finanzamt fordert sie nur bei Bedarf an. „Als PDF + Tabelle speichern“ gibt eine ZIP-Datei: Mappe als PDF mit Übersicht, Tabelle (CSV) und die Belege einzeln mit sprechendem Namen – für jede Steuer-App per Beleg-Upload. „An BookLedger geben“ legt alles über den Pro-Tresor in den Eingang von BookLedgerPro."/></div>
      <div className="sm-aus">
        <button type="button" className="button primary" disabled={!ausgabe?.bookledger || !!laeuft || !mappe.belege.length} onClick={() => void ausgeben("bookledger")} data-steuer-bookledger>{laeuft === "bookledger" ? "Wird weitergegeben …" : "An BookLedger geben"}</button>
        {!ausgabe?.bookledger && <InfoPopover label="An BookLedger geben – wann?" text="Geht in der Pro-App (Android, Windows) mit verbundenem und entsperrtem Pro-Tresor."/>}
        <button type="button" className="button secondary" disabled={!ausgabe || !!laeuft || !mappe.belege.length} onClick={() => void ausgeben("zip")} data-steuer-zip>{laeuft === "zip" ? "Wird gespeichert …" : "Als PDF + Tabelle speichern"}</button>
        <button type="button" className="button secondary" disabled data-steuer-ki>Mit KI durchsehen</button><InfoPopover label="Mit KI durchsehen – kommt" text="Kommt in einer späteren Fassung: die Tabelle (nicht die Belege) geht verdeckt an die KI, Antworten kommen als Vorschläge zurück."/>
      </div>
      {meldung && <p className={meldung.ok ? "notiz-gespeichert" : "form-error"} role="status" data-steuer-meldung>{meldung.text}</p>}
      {!mappe.belege.length && <p className="sm-leer sm-flach">Noch kein Beleg für {jahr}. <button type="button" className="link-button" onClick={onBibliothek}>Zur Bibliothek ›</button></p>}
    </section>

    {dialog && dialogDok && <SteuerDialog titel={dialogDok.titel} start={dialogDok.steuer} vorschlag={dialog.vorschlag} personen={personen} onSpeichern={(m) => setzen([{ id: dialogDok.id, steuer: m }], m?.stand === "ja" ? `Gespeichert ✓ „${dialogDok.titel}“ in ${kategorieVon(m.kategorie)?.wort} ${m.jahr}.` : m ? `„${dialogDok.titel}“ ist nicht für die Steuer.` : `„${dialogDok.titel}“ aus der Steuermappe genommen.`)} onZu={() => setDialog(null)}/>}
  </div>;
}
