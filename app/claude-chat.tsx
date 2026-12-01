"use client";
// ✦ „Mit KI arbeiten“ › „Direkt mit Claude“ (Stufen K1, K2, K3, V1; Vorschau docs/vorschau/sternchen-fenster-claude.html, Klaus
// 01.12.2026 „passt so“). Gespräch mit Claude über den eigenen API-Schlüssel. Claude sieht in der Akte nach (suchen,
// unterlage_lesen, uebersicht), im Eingang (post_nachsehen, „Gibt es Post?“) und im Postfach (mail_suchen, mail_lesen) und kann
// VORSCHLAGEN: Termin, Notiz, Einordnen, einen Eingang ablegen oder aussortieren, den Entwurf einer E-Mail. Geändert wird nur
// hier, im Tipp an der Karte (bestaetigen); der Kern hat dafür keinen Weg. Eine E-Mail legt die App nur ins Schreibfenster –
// gesendet wird dort, von der Person. Was hinausgeht, geht durch Schleuse und Maske im Kern.
// Entschieden (Klaus 01.12.2026): Gesundheit gesperrt, je Auftrag nach Ja frei · die Wahl Maske/offen bleibt, bis man sie umstellt (Klaus 01.12., Gerätetest; vorher: jeder Auftrag beginnt mit Maske) · Grenze je
// Auftrag und je Tag, änderbar. Das Gespräch selbst wird nicht gespeichert; es endet mit dem Schließen des Fensters.
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Send, Square } from "lucide-react";
import { DictationButton } from "./ui-controls";
import type { LocalDocument } from "./local-vault";
import type { FamilyRecordUnion } from "../lib/family-data-model.ts";
import type { MaskeProfil } from "../lib/maske";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import { claudeTor, anweisungPruefer } from "../lib/claude-tor.ts";
import { mailVorschlagAufloesen, postVorschlagAufloesen, vorschlagAufloesen, type PostEingang, type VorschlagBereit } from "../lib/claude-akte.ts";
import { auftragFahren, spur, vorschlagKurz, type Modus, type Nachricht, type ProtokollEintrag, type Schritt, type Tor, type Vorschlag, type VorschlagUrteil } from "../lib/claudekern/lauf.ts";
import { GRENZE_MAX, GRENZE_MIN, MODELLE_WAEHLBAR, PREISE, PREISE_STAND, eurText, type ModellId } from "../lib/claudekern/kosten.ts";
import { SCHLUESSEL_SEITE, schluesselEnde } from "../lib/claudekern/schluessel.ts";
import { claudeAusfuehrer, neueKennungen, type AkteZugang, type GespraechKennungen, type MailEntwurf, type Rueckweg, type Schreiber } from "./claude-werkzeuge";
import { prueflisteLaden } from "./wfpdf-kern";
import { profileLaden, useMaskeProfile } from "./maske-profil-speicher";
import { proTresor } from "./pro-tresor";
import { einstellungenLesen, einstellungenSchreiben, modusLesen, modusSchreiben, protokollLaden, protokollLeeren, protokollMerken, protokollNachtragen, schluesselLaden, schluesselLoeschen, schluesselSpeichern, tagBuchen, tagLesen, type Einstellungen, type SchluesselStand } from "./claude-speicher";

type Notice = { kind: "success" | "error" | "info"; text: string } | null;
type Beitrag =
  | { art: "du"; text: string }
  | { art: "claude"; text: string; hinweise: string[]; offen: string[] }
  | { art: "spur"; gelesen: string[] }
  | { art: "halt"; titel: string; grund: string }
  | { art: "meldung"; text: string }
  | { art: "vorschlag"; v: Vorschlag; bereit: VorschlagBereit; auftrag: string; stand: KartenStand; meldung?: string; /** Wohin ein E-Mail-Entwurf ging. */ wo?: "postfach" | "mailapp" };
type KartenStand = "offen" | "laeuft" | "getan" | "verworfen" | "zurueck";
const STAND_WORT: Record<KartenStand, string> = { offen: "offen", laeuft: "offen", getan: "bestätigt", verworfen: "verworfen", zurueck: "zurückgenommen" };
const tagText = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
type Anlass = { art: "grenze"; grund: "auftrag" | "tag"; eur: number } | { art: "gesundheit"; titel: string };
type Rueckfrage = Anlass & { antworten: (ja: boolean) => void };

const pseudo = () => (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym;
/** Ohne Maske (offen): der Text bleibt, wie er ist. Platzhalter aus früheren Aufträgen des Gesprächs führt die Maske weiter zurück. */
const OFFEN_TOR: Tor = { verdecken: (text, map) => ({ text, map, leck: null }), zurueck: (text) => ({ text, offen: [] }), pruefen: () => [] };
/** Kurzwort je Modell für die Auswahl oben (Klaus 01.12.2026: die Wahl soll sichtbar sein – schwierige Aufgaben mit Opus). */
const MODELL_WORT: Record<string, string> = { "claude-opus-5-5": "gründlich", "claude-sonnet-5-5": "ausgewogen", "claude-haiku-5-5": "günstig" };
const zeit = (ms: number) => new Date(ms).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const zahl = (n: number) => n.toLocaleString("de-DE");
/** Kleine Beträge mit drei Stellen (Klaus 01.12.2026, Gerätetest: jeder Auftrag stand aufgerundet mit „0,01 €“ da, die Tagessumme
 *  zählte genau – das sah falsch gerechnet aus). Unter 10 Cent auf den Zehntelcent, sonst wie überall auf den Cent; nie abgerundet. */
const eurGenau = (eur: number) => (eur > 0 && eur < 0.0995
  ? `${(Math.ceil(eur * 1000 - 1e-9) / 1000).toLocaleString("de-DE", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} €` : eurText(eur));
const ORT_TEXT: Record<SchluesselStand["ort"], string> = {
  tresor: "Der Schlüssel bleibt verschlüsselt im Speicher der App auf diesem Gerät – auch nach einem Update.",
  geraet: "Der Schlüssel bleibt verschlüsselt im Speicher der App auf diesem Gerät – auch nach einem Update.",
  sitzung: "In dieser Fassung bleibt der Schlüssel nur, bis die App geschlossen wird.",
  gesperrt: "Dein früher gespeicherter Schlüssel liegt noch hinter dem Pro-Tresor. Entsperre den Tresor einmal – oder trag den Schlüssel hier neu ein; er bleibt dann auf diesem Gerät.",
};

function insFeld(el: HTMLTextAreaElement | HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set?.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

const KEIN_EINGANG: PostEingang[] = [];
export default function ClaudeChat({ seite, documents, records, profil, basic, zielFeld, readDocument, schreiber, eingang = KEIN_EINGANG, postFach, mailEntwurf, klein = false, onGross, onNotice, onClose }: {
  seite: string; documents: LocalDocument[]; records: FamilyRecordUnion[]; profil: MaskeProfil; basic: boolean;
  zielFeld?: HTMLTextAreaElement | HTMLInputElement | null;
  readDocument: (id: string) => Promise<File>;
  /** Schreibwege der Akte für bestätigte Vorschläge. Fehlen sie (kein Tresor offen), macht Claude keine Vorschläge. */
  schreiber?: Schreiber;
  /** Der Eingang der Akte (für „Gibt es Post?“) und die Zahl der noch nicht abgeholten Übergaben im Pro-Tresor. */
  eingang?: PostEingang[]; postFach?: () => Promise<number>;
  /** Öffnet das Schreibfenster mit einem bestätigten E-Mail-Entwurf. Fehlt es, schlägt Claude keine E-Mail vor. */
  mailEntwurf?: MailEntwurf;
  /** Kleine Stufe des Fensters: nur die Eingabezeile und eine Zeile Stand. `onGross` stellt die normale Größe her. */
  klein?: boolean; onGross?: () => void;
  onNotice: (n: Notice) => void; onClose: () => void;
}) {
  const profilOrt = useMaskeProfile(basic).ort;
  const [stand, setStand] = useState<SchluesselStand | null>(null);
  const [neuerSchluessel, setNeuerSchluessel] = useState("");
  const [schluesselMeldung, setSchluesselMeldung] = useState("");
  const [einstellungen, setEinstellungen] = useState<Einstellungen>(() => einstellungenLesen());
  const [modus, setModusRoh] = useState<Modus>(() => modusLesen());
  const setModus = (m: Modus) => { setModusRoh(m); modusSchreiben(m); };
  const [hilfe, setHilfe] = useState(false);
  const [frage, setFrage] = useState("");
  const [beitraege, setBeitraege] = useState<Beitrag[]>([]);
  const [laeuft, setLaeuft] = useState(false);
  const [rueckfrage, setRueckfrage] = useState<Rueckfrage | null>(null);
  const [auftragEur, setAuftragEur] = useState<number | null>(null);
  const [heuteEur, setHeuteEur] = useState(() => tagLesen().eur);
  const [protokoll, setProtokoll] = useState<ProtokollEintrag[]>([]);
  const gespraech = useRef<{ verlauf: Nachricht[]; map: Record<string, string>; kennungen: GespraechKennungen; vorschlaege: number }>({ verlauf: [], map: {}, kennungen: neueKennungen(), vorschlaege: 0 });
  const rueckwege = useRef(new Map<string, Rueckweg>());
  const schreibRef = useRef(schreiber); schreibRef.current = schreiber;
  const mailRef = useRef(mailEntwurf); mailRef.current = mailEntwurf;
  const frageFeld = useRef<HTMLTextAreaElement>(null);
  const freigegeben = useRef(new Set<string>());
  const abbruch = useRef<AbortController | null>(null);
  const zugang: AkteZugang = { documents, records, readDocument, eingang, bereiche: schreiber?.bereiche ?? [], fach: postFach };
  const akte = useRef<AkteZugang>(zugang); akte.current = zugang;
  const ende = useRef<HTMLDivElement>(null);

  useEffect(() => { if (profilOrt !== "laedt") { void schluesselLaden().then(setStand); void protokollLaden().then(setProtokoll); } }, [profilOrt]);
  useEffect(() => () => { abbruch.current?.abort(); }, []);
  useEffect(() => { ende.current?.scrollIntoView({ block: "nearest" }); }, [beitraege, rueckfrage]);

  const anhaengen = (b: Beitrag) => setBeitraege((alt) => [...alt, b]);
  const grossRef = useRef(onGross); grossRef.current = onGross;
  const fragen = useCallback((r: Anlass) => new Promise<boolean>((fertig) => {
    // Eine Rückfrage braucht die Antwort des Nutzers: aus der kleinen Stufe klappt das Fenster dafür von selbst auf.
    grossRef.current?.();
    setRueckfrage({ ...r, antworten: (ja: boolean) => { setRueckfrage(null); fertig(ja); } });
  }), []);

  const schluesselEintragen = async () => {
    const r = await schluesselSpeichern(neuerSchluessel);
    if (!r.ok) { setSchluesselMeldung(r.grund); return; }
    setNeuerSchluessel(""); setSchluesselMeldung("");
    setStand(await schluesselLaden());
    onNotice({ kind: "success", text: r.dauerhaft ? "Schlüssel verschlüsselt gespeichert." : "Schlüssel gilt, bis die App geschlossen wird." });
  };
  // Direkt von hier zum Tresor (Klaus 01.12.2026, Gerätetest: „von da aus direkt Button zum Tresor“).
  const tresorEntsperren = async () => {
    try { await proTresor.entsperren(); } catch { /* abgebrochen oder nicht verbunden: der Hinweis bleibt stehen */ }
    window.dispatchEvent(new Event("familienakte:pro-tresor"));
    await profileLaden(basic).catch(() => null);
    setStand(await schluesselLaden());
  };
  const schluesselWeg = () => { schluesselLoeschen(); setStand((s) => (s ? { ...s, schluessel: null } : s)); };
  const einstellen = (e: Einstellungen) => { setEinstellungen(e); einstellungenSchreiben(e); };
  // Das Modell gilt für ein ganzes Gespräch. Wer mittendrin wechselt, beginnt ein neues (die Akte bleibt, wie sie ist).
  const modellWaehlen = (m: ModellId) => {
    if (m === einstellungen.modell || laeuft) return;
    const mitten = beitraege.length > 0;
    einstellen({ ...einstellungen, modell: m });
    if (mitten) { neuesGespraech(); onNotice({ kind: "info", text: `Neues Gespräch mit ${PREISE[m].name}.` }); }
  };
  const neuesGespraech = () => { gespraech.current = { verlauf: [], map: {}, kennungen: neueKennungen(), vorschlaege: 0 }; rueckwege.current.clear(); setBeitraege([]); setAuftragEur(null); };

  /** Prüft einen Vorschlag gegen den Stand von jetzt (Akte, Eingang, Mails des Gesprächs). Ändert nichts. */
  const aufloesen = (v: Vorschlag) => {
    const g = gespraech.current, sch = schreibRef.current, a = akte.current;
    if (v.art === "mail") return mailRef.current ? mailVorschlagAufloesen(v, g.kennungen.mail) : { ok: false as const, grund: "Ein Schreibfenster für E-Mails gibt es hier nicht." };
    if (!sch) return { ok: false as const, grund: "Dafür muss der Speicherort der Akte offen sein." };
    if (v.art === "post") {
      const personen = a.records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => String((r.data as { displayName?: string }).displayName || "")).filter(Boolean);
      return postVorschlagAufloesen(v, a.eingang, g.kennungen.post, sch.bereiche, personen);
    }
    return vorschlagAufloesen(v, a.documents, g.kennungen.unterlagen, sch.bereiche);
  };

  // ── Vorschläge (K2, K3, V1): die EINZIGE Stelle, an der nach einem Vorschlag von Claude etwas geändert oder geöffnet wird. ──
  const karte = (nr: string, neu: Partial<Extract<Beitrag, { art: "vorschlag" }>>) => setBeitraege((alt) => alt.map((b) => (b.art === "vorschlag" && b.v.nr === nr ? { ...b, ...neu } : b)));
  const bestaetigen = async (b: Extract<Beitrag, { art: "vorschlag" }>) => {
    if (b.stand !== "offen") return;
    karte(b.v.nr, { stand: "laeuft", meldung: undefined });
    try {
      // Noch einmal gegen den Stand von jetzt prüfen: seit dem Vorschlag kann sich die Akte geändert haben.
      const r = aufloesen(b.v);
      if (!r.ok) throw new Error(`${r.grund}${"daten" in r && r.daten ? ` ${r.daten}` : ""}`);
      const v = b.v, bereit = r.bereit, sch = schreibRef.current;
      let rueck: Rueckweg = null, wo: "postfach" | "mailapp" | undefined;
      // Eine E-Mail wird nie gesendet: die App legt den Entwurf nur ins Schreibfenster.
      if (v.art === "mail") { if (!mailRef.current) throw new Error("Ein Schreibfenster für E-Mails gibt es hier nicht."); wo = await mailRef.current({ an: v.an, betreff: v.betreff, text: v.text }); }
      else if (!sch) throw new Error("Dafür muss der Speicherort der Akte offen sein.");
      else if (v.art === "post" && bereit.art === "post") rueck = bereit.was === "ablegen" ? await sch.postAblegen(bereit.itemId, { bereich: bereit.bereich, person: bereit.person, fristTitel: bereit.fristTitel, fristDatum: bereit.fristDatum }) : await sch.postAussortieren(bereit.itemId, bereit.standVorher);
      else if (v.art === "termin" && bereit.art === "termin") rueck = await sch.termin({ art: v.wie, titel: v.titel, datum: v.datum, uhrzeit: v.uhrzeit, docId: bereit.docId });
      else if (v.art === "notiz") rueck = await sch.notiz(v.text);
      else if (v.art === "einordnen" && bereit.art === "einordnen") rueck = await sch.einordnen(bereit.docId, bereit.bereich, bereit.alt);
      rueckwege.current.set(v.nr, rueck);
      karte(v.nr, { stand: "getan", bereit, wo });
      setProtokoll(await protokollNachtragen(b.auftrag, `${vorschlagKurz(v)} – ${v.art === "mail" ? "ins Schreibfenster gelegt" : "bestätigt"}`));
    } catch (e) { karte(b.v.nr, { stand: "offen", meldung: `Das ging nicht: ${e instanceof Error ? e.message : String(e)}` }); }
  };
  /** Mehrere Eingänge nacheinander bestätigen (jeder Tipp zählt für die Karten, die gerade offen dastehen). */
  const alleBestaetigen = async (karten: Array<Extract<Beitrag, { art: "vorschlag" }>>) => {
    for (const b of karten) { await bestaetigen(b); await new Promise((weiter) => window.setTimeout(weiter, 0)); }
  };
  const verwerfen = (b: Extract<Beitrag, { art: "vorschlag" }>) => { if (b.stand === "offen") karte(b.v.nr, { stand: "verworfen", meldung: undefined }); };
  const zuruecknehmen = async (b: Extract<Beitrag, { art: "vorschlag" }>) => {
    const rueck = rueckwege.current.get(b.v.nr);
    if (b.stand !== "getan" || !rueck) return;
    karte(b.v.nr, { stand: "laeuft", meldung: undefined });
    try { await rueck(); rueckwege.current.delete(b.v.nr); karte(b.v.nr, { stand: "zurueck" }); setProtokoll(await protokollNachtragen(b.auftrag, `${vorschlagKurz(b.v)} – zurückgenommen`)); }
    catch (e) { karte(b.v.nr, { stand: "getan", meldung: `Rückgängig ging nicht: ${e instanceof Error ? e.message : String(e)}` }); }
  };

  const senden = async (vorgabe?: string) => {
    const text = (vorgabe ?? frage).trim();
    if (!text || laeuft || !stand?.schluessel) return;
    const p = pseudo();
    if (modus === "maske" && !p) { anhaengen({ art: "meldung", text: "Der Baustein zum Unkenntlichmachen ist nicht geladen. Ohne ihn geht nichts hinaus." }); return; }
    const ab = new AbortController(); abbruch.current = ab;
    freigegeben.current.clear();
    setLaeuft(true); setFrage(""); setAuftragEur(0); anhaengen({ art: "du", text });
    try {
      const [{ claudeBote }, liste] = await Promise.all([import("./claude-bote"), prueflisteLaden()]);
      const g = gespraech.current, tag = tagLesen(), sch = schreibRef.current;
      const bereit = new Map<string, VorschlagBereit>();
      const frueher = beitraege.filter((b): b is Extract<Beitrag, { art: "vorschlag" }> => b.art === "vorschlag").map((b) => `${b.v.nr} ${STAND_WORT[b.stand]}`).join(", ");
      const gemeldet = new Set<string>();
      const aufSchritt = (s: Schritt) => { for (const x of s.gesperrt) if (!gemeldet.has(x.kennung)) { gemeldet.add(x.kennung); anhaengen({ art: "halt", titel: x.titel, grund: x.grund }); } };
      const r = await auftragFahren({
        bote: claudeBote(stand.schluessel), modell: einstellungen.modell, modus, verlauf: g.verlauf, map: g.map, frage: text,
        lage: `Heute: ${new Date().toISOString().slice(0, 10)} · Geöffnete Seite der App: ${seite}${frueher ? ` · Deine Vorschläge bisher: ${frueher}` : ""}`,
        ausfuehrer: claudeAusfuehrer(() => akte.current, g.kennungen, (titel) => fragen({ art: "gesundheit", titel }), freigegeben.current),
        tor: p ? claudeTor(p, profil) : OFFEN_TOR, anweisung: anweisungPruefer(liste),
        grenzeAuftragEur: einstellungen.grenzen.jeAuftragEur, tagRestEur: einstellungen.grenzen.jeTagEur - tag.eur,
        weiter: (grund, eur) => fragen({ art: "grenze", grund, eur }), aufSchritt, signal: ab.signal,
        // Prüft nur; geändert wird erst in bestaetigen().
        vorschlagPruefen: sch || mailRef.current ? (v): VorschlagUrteil => { const u = aufloesen(v); if (!u.ok) return u; bereit.set(v.nr, u.bereit); const neu = (u as { vorschlag?: Vorschlag }).vorschlag; return neu ? { ok: true, vorschlag: neu } : { ok: true }; } : undefined,
        vorschlagZahl: g.vorschlaege,
      });
      gespraech.current = { ...g, verlauf: r.verlauf, map: r.map, vorschlaege: g.vorschlaege + r.vorschlaege.length };
      const s = spur(r.protokoll.schritte);
      const gesehen = [...s.gelesen, ...s.mails.map((m) => `Mail „${m}“`), ...(s.post ? [`${s.post} ${s.post === 1 ? "Eingang" : "Eingänge"}`] : [])];
      if (gesehen.length) anhaengen({ art: "spur", gelesen: gesehen });
      if (r.antwort) anhaengen({ art: "claude", text: r.antwort, hinweise: r.hinweise, offen: r.offen });
      for (const v of r.vorschlaege) { const b = bereit.get(v.nr); if (b) anhaengen({ art: "vorschlag", v, bereit: b, auftrag: r.protokoll.id, stand: "offen" }); }
      if (r.meldung) anhaengen({ art: "meldung", text: r.meldung });
      setAuftragEur(r.protokoll.eur);
      if (r.kosten.aufrufe > 0) setHeuteEur(tagBuchen(r.protokoll.eur).eur);
      setProtokoll((await protokollMerken(r.protokoll)).liste);
    } catch (e) {
      anhaengen({ art: "meldung", text: `Das ging nicht: ${e instanceof Error ? e.message : String(e)}` });
    } finally {
      abbruch.current = null; setLaeuft(false); setRueckfrage(null);
    }
  };
  const anhalten = () => { abbruch.current?.abort(); rueckfrage?.antworten(false); };
  const kopieren = async (text: string) => { try { await navigator.clipboard.writeText(text); onNotice({ kind: "success", text: "Kopiert." }); } catch { onNotice({ kind: "error", text: "Kopieren ging nicht. Bitte den Text markieren und von Hand kopieren." }); } };
  const insZiel = (text: string) => { if (zielFeld?.isConnected) { insFeld(zielFeld, text); onNotice({ kind: "success", text: "Ins Feld übernommen." }); onClose(); } };

  const kopf = <>
    <div className="cl-kopf">
      <span className="cl-stern" aria-hidden="true">✦</span><strong>Claude</strong><span className="cl-tuer">eigener Schlüssel</span>
      <span className="cl-rechts">
        {beitraege.length > 0 && !laeuft && <button type="button" className="cl-knopf" onClick={neuesGespraech} data-claude-neu>Neues Gespräch</button>}
        <button type="button" className="cl-knopf cl-rund" onClick={() => setHilfe((h) => !h)} aria-expanded={hilfe} aria-label="Erklärung zu Maske und offen" data-claude-hilfe>?</button>
      </span>
    </div>
    <div className="cl-wahlzeile">
      <div className="cl-schalter" role="group" aria-label="Was Claude sieht">
        <button type="button" aria-pressed={modus === "maske"} disabled={laeuft} onClick={() => setModus("maske")} data-claude-modus="maske">durch die Maske</button>
        <button type="button" aria-pressed={modus === "offen"} disabled={laeuft} onClick={() => setModus("offen")} data-claude-modus="offen">offen</button>
      </div>
      <select className="cl-modell" value={einstellungen.modell} disabled={laeuft} onChange={(e) => modellWaehlen(e.target.value as ModellId)} aria-label="Modell" data-claude-modell-oben>
        {MODELLE_WAEHLBAR.map((m) => <option key={m} value={m}>{PREISE[m].name} · {MODELL_WORT[m] || ""}</option>)}</select>
    </div>
    {hilfe && <div className="cl-hilfe" data-claude-hilfe-text><ul>
      <li>„durch die Maske“: Namen und Nummern gehen verdeckt hinaus und kommen auf dem Gerät zurück.</li>
      <li>„offen“: Claude sieht den Text, wie er ist. Die Wahl bleibt, bis du sie umstellst.</li>
      <li>Claude sieht nach und schlägt vor. Geändert wird erst, wenn du an der Karte bestätigst.</li>
      <li>Post und E-Mail: Claude sieht im Eingang und im Postfach nach. Abgelegt oder aussortiert wird erst nach deinem Tipp. Einen E-Mail-Entwurf legt die App ins Schreibfenster; gesendet wird nur von dir.</li>
      <li>Was Warnungen trägt oder nicht geprüft ist, geht nicht hinaus. Gesundheit nur nach deinem Ja.</li>
      <li>Modell: Opus 5.5 für Schwieriges (am teuersten), Sonnet 5.5 dazwischen, Haiku 5.5 für Einfaches (am günstigsten). Ein Wechsel beginnt ein neues Gespräch.</li>
      <li>Kosten: gerechnet aus der Antwort von Anthropic (Preisliste vom {PREISE_STAND.split("-").reverse().join(".")}), ein Dollar zählt wie ein Euro. Es gilt die Rechnung von Anthropic.</li>
    </ul></div>}
  </>;

  if (!stand) return <div className="cl-fenster" data-claude>{kopf}<p className="fine-print">Wird geladen …</p></div>;

  if (!stand.schluessel && klein) return <div className="cl-fenster cl-klein" data-claude data-claude-klein>
    <button type="button" className="cl-stand wartet" onClick={() => onGross?.()} data-claude-stand><span>Für Claude fehlt noch dein Schlüssel</span><span aria-hidden="true">›</span></button></div>;
  if (!stand.schluessel) return <div className="cl-fenster" data-claude data-claude-ohne-schluessel>
    {kopf}
    <div className="cl-karte">
      <div className="cl-karte-titel">Eigener Schlüssel</div>
      <label>Schlüssel von Anthropic einfügen
        <input type="password" autoComplete="off" spellCheck={false} value={neuerSchluessel} onChange={(e) => { setNeuerSchluessel(e.target.value); setSchluesselMeldung(""); }} placeholder="sk-ant-…" data-claude-schluessel/></label>
      {schluesselMeldung && <p className="cl-halt" data-claude-schluessel-meldung>{schluesselMeldung}</p>}
      {stand.fehler && <p className="cl-halt">{stand.fehler}</p>}
      <p className="fine-print" data-claude-ort={stand.ort}>{ORT_TEXT[stand.ort]}</p>
      <div className="cl-taten">
        {stand.ort === "gesperrt" && <button type="button" className="cl-knopf" onClick={() => void tresorEntsperren()} data-claude-tresor-entsperren>Tresor entsperren</button>}
        <button type="button" className="cl-knopf cl-ja" disabled={!neuerSchluessel.trim()} onClick={() => void schluesselEintragen()} data-claude-schluessel-speichern>Speichern</button>
        <a className="cl-knopf" href={SCHLUESSEL_SEITE} target="_blank" rel="noopener noreferrer" data-claude-schluessel-seite>Schlüssel bei Anthropic holen ↗</a>
      </div>
    </div>
  </div>;

  const eingabe = <div className="cl-eingabe">
      <textarea ref={frageFeld} rows={klein ? 1 : 2} value={frage} onChange={(e) => setFrage(e.target.value)} placeholder="Frag etwas zu deinen Unterlagen …" aria-label="Frage an Claude" disabled={laeuft} data-claude-frage-feld
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void senden(); } }}/>
      <DictationButton value={frage} onChange={setFrage} label="Frage an Claude"/>
      {laeuft ? <button type="button" className="cl-knopf cl-rund" onClick={anhalten} aria-label="Anhalten" data-claude-anhalten><Square size={16}/></button>
        : <button type="button" className="cl-knopf cl-rund cl-ja" onClick={() => void senden()} disabled={!frage.trim()} aria-label="Senden" data-claude-senden><Send size={16}/></button>}
    </div>;

  // Kleine Stufe (Klaus 01.12.2026: „nur noch das Spracheingabefeld … als Flying Widget“): Eingabe, darüber eine Zeile Stand.
  // Das Gespräch läuft weiter wie in groß; ein Tipp auf die Zeile zeigt es ganz.
  if (klein) {
    const offeneKarten = beitraege.filter((b) => b.art === "vorschlag" && b.stand === "offen").length;
    const letzte = [...beitraege].reverse().find((b) => b.art === "claude" || b.art === "meldung");
    const standText = laeuft ? "Claude rechnet …" : offeneKarten ? `${offeneKarten} ${offeneKarten === 1 ? "Vorschlag wartet" : "Vorschläge warten"} auf dich` : letzte ? (letzte as { text: string }).text.replace(/\s+/g, " ") : "";
    return <div className="cl-fenster cl-klein" data-claude data-claude-bereit data-claude-klein>
      {standText && <button type="button" className={`cl-stand ${offeneKarten && !laeuft ? "wartet" : ""}`} onClick={() => onGross?.()} title="Gespräch ganz zeigen" data-claude-stand>{laeuft && <i className="cl-punkte" aria-hidden="true"><b></b><b></b><b></b></i>}<span>{standText}</span><span aria-hidden="true">›</span></button>}
      {eingabe}
    </div>;
  }

  const letzter = protokoll[0];
  const offenePost = beitraege.filter((b): b is Extract<Beitrag, { art: "vorschlag" }> => b.art === "vorschlag" && b.v.art === "post" && b.stand === "offen");
  return <div className="cl-fenster" data-claude data-claude-bereit>
    {kopf}
    <div className="cl-verlauf" aria-live="polite" data-claude-verlauf>
      {beitraege.map((b, i) => b.art === "du" ? <div key={i} className="cl-du" data-claude-du>{b.text}</div>
        : b.art === "spur" ? <div key={i} className="cl-spur" data-claude-spur>Gelesen: {b.gelesen.join(" · ")}</div>
        : b.art === "halt" ? <div key={i} className="cl-spur cl-halt" data-claude-halt>Nicht gelesen: „{b.titel}“ – {b.grund}</div>
        : b.art === "meldung" ? <div key={i} className="cl-spur cl-halt" data-claude-meldung>{b.text}</div>
        : b.art === "vorschlag" ? <VorschlagKarte key={i} b={b} gesperrt={laeuft} kannZurueck={Boolean(rueckwege.current.get(b.v.nr))} onJa={() => void bestaetigen(b)} onNein={() => verwerfen(b)} onZurueck={() => void zuruecknehmen(b)}/>
        : <div key={i} className="cl-claude" data-claude-antwort>
            <div className="cl-text">{b.text}</div>
            {b.hinweise.length > 0 && <ul className="cl-liste fine-print" data-claude-hinweise>{b.hinweise.slice(0, 6).map((h, j) => <li key={j}>{h}</li>)}</ul>}
            {b.offen.length > 0 && <p className="fine-print">Unbekannte Platzhalter: {b.offen.join(", ")}</p>}
            <div className="cl-taten">
              {zielFeld?.isConnected && <button type="button" className="cl-knopf cl-ja" onClick={() => insZiel(b.text)} data-claude-ins-feld>Ins Feld übernehmen</button>}
              <button type="button" className="cl-knopf" onClick={() => void kopieren(b.text)} data-claude-kopieren><Copy size={15}/> Kopieren</button>
            </div>
          </div>)}
      {laeuft && !rueckfrage && <Rechnet/>}
      {rueckfrage?.art === "gesundheit" && <div className="cl-karte" data-claude-frage="gesundheit">
        <div className="cl-karte-titel">Gesundheit</div>
        <div>Claude möchte „{rueckfrage.titel}“ lesen. Für diesen Auftrag freigeben?</div>
        <div className="cl-taten"><button type="button" className="cl-knopf cl-ja" onClick={() => rueckfrage.antworten(true)} data-claude-ja>Ja, freigeben</button><button type="button" className="cl-knopf" onClick={() => rueckfrage.antworten(false)} data-claude-nein>Nein</button></div>
      </div>}
      {rueckfrage?.art === "grenze" && <div className="cl-karte" data-claude-frage="grenze">
        <div className="cl-karte-titel">Grenze erreicht</div>
        <div>{rueckfrage.grund === "tag" ? `Die Grenze je Tag (${eurText(einstellungen.grenzen.jeTagEur)}) ist erreicht.` : `Die Grenze je Auftrag (${eurText(einstellungen.grenzen.jeAuftragEur)}) ist erreicht.`} Dieser Auftrag bisher: {eurText(rueckfrage.eur)}. Weitermachen?</div>
        <div className="cl-taten"><button type="button" className="cl-knopf cl-ja" onClick={() => rueckfrage.antworten(true)} data-claude-ja>Ja, weiter</button><button type="button" className="cl-knopf" onClick={() => rueckfrage.antworten(false)} data-claude-nein>Aufhören</button></div>
      </div>}
      {offenePost.length > 1 && !laeuft && <div className="cl-taten cl-alle"><button type="button" className="cl-knopf cl-ja" onClick={() => void alleBestaetigen(offenePost)} data-claude-alle-ja>Alle {offenePost.length} Eingänge bestätigen</button></div>}
      <div ref={ende}/>
    </div>

    {!laeuft && <div className="cl-kurz" aria-label="Kurze Wege" data-claude-kurz-wege>
      <button type="button" className="cl-knopf" onClick={() => void senden("Gibt es Post?")} data-claude-kurz="post">Gibt es Post?</button>
      {mailEntwurf && <button type="button" className="cl-knopf" onClick={() => { setFrage("Schreib eine E-Mail an "); window.setTimeout(() => { const f = frageFeld.current; if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }, 0); }} data-claude-kurz="mail">E-Mail schreiben</button>}
    </div>}
    {eingabe}
    <div className="cl-kosten" data-claude-kosten>
      <span>Dieser Auftrag: {auftragEur === null ? "–" : eurGenau(auftragEur)}</span><span>heute: {eurGenau(heuteEur)}</span><span>Grenze je Auftrag: {eurText(einstellungen.grenzen.jeAuftragEur)}</span>
    </div>

    <details className="cl-protokoll" data-claude-protokoll>
      <summary>Was hat Claude gesehen und getan?</summary>
      {!letzter ? <p className="fine-print">Noch kein Auftrag.</p> : <>
        <ProtokollZeilen e={letzter}/>
        {protokoll.length > 1 && <details className="cl-frueher"><summary>Frühere Aufträge ({protokoll.length - 1})</summary>
          <ul className="cl-liste">{protokoll.slice(1, 21).map((e) => <li key={e.id}>{zeit(e.zeit)} · {e.modus === "offen" ? "offen" : "Maske"} · {e.schritte.reduce((a, s) => a + s.gelesen.filter((g) => g.art === "unterlage").length, 0)} gelesen · {eurGenau(e.eur)}</li>)}</ul></details>}
        <button type="button" className="cl-knopf" onClick={() => { protokollLeeren(); setProtokoll([]); }} data-claude-protokoll-leeren>Protokoll leeren</button>
      </>}
    </details>

    <details className="cl-protokoll" data-claude-einstellungen>
      <summary>Schlüssel, Modell und Grenzen</summary>
      <div className="cl-einstell">
        <div>Schlüssel: <code>{schluesselEnde(stand.schluessel)}</code> <button type="button" className="cl-knopf" onClick={schluesselWeg} disabled={laeuft} data-claude-schluessel-weg>Entfernen</button>
          {" "}<a className="cl-knopf" href={SCHLUESSEL_SEITE} target="_blank" rel="noopener noreferrer" data-claude-schluessel-seite>Schlüssel-Seite bei Anthropic ↗</a></div>
        <p className="fine-print" data-claude-ort={stand.ort}>{ORT_TEXT[stand.ort]}</p>
        <label>Modell
          <select value={einstellungen.modell} disabled={laeuft} onChange={(e) => modellWaehlen(e.target.value as ModellId)} data-claude-modell>
            {MODELLE_WAEHLBAR.map((m) => <option key={m} value={m}>{PREISE[m].name}</option>)}</select></label>
        {beitraege.length > 0 && <p className="fine-print">Ein anderes Modell beginnt ein neues Gespräch.</p>}
        <label>Grenze je Auftrag (€)
          <input type="number" inputMode="decimal" min={GRENZE_MIN} max={GRENZE_MAX} step={0.05} value={einstellungen.grenzen.jeAuftragEur} disabled={laeuft} onChange={(e) => einstellen({ ...einstellungen, grenzen: { ...einstellungen.grenzen, jeAuftragEur: Number(e.target.value) } })} data-claude-grenze-auftrag/></label>
        <label>Grenze je Tag (€)
          <input type="number" inputMode="decimal" min={GRENZE_MIN} max={GRENZE_MAX} step={0.5} value={einstellungen.grenzen.jeTagEur} disabled={laeuft} onChange={(e) => einstellen({ ...einstellungen, grenzen: { ...einstellungen.grenzen, jeTagEur: Number(e.target.value) } })} data-claude-grenze-tag/></label>
      </div>
    </details>
  </div>;
}

/** Karte zu einem Vorschlag von Claude. Erst „Bestätigen“ ändert etwas; danach gibt es „Rückgängig“. */
/** „Claude rechnet“ – groß und dort, wo gleich die Antwort steht (Klaus 01.12.2026, Gerätetest: der kleine Text war nicht zu sehen).
 *  Drei drehende Punkte und die laufende Zeit; sagt Vorlesern einmal Bescheid, nicht jede Sekunde. */
function Rechnet() {
  const [s, setS] = useState(0);
  useEffect(() => { const start = Date.now(); const t = setInterval(() => setS(Math.floor((Date.now() - start) / 1000)), 500); return () => clearInterval(t); }, []);
  return <div className="cl-rechnet" role="status" aria-label="Claude rechnet" data-claude-laeuft>
    <i className="cl-punkte gross" aria-hidden="true"><b></b><b></b><b></b></i><span>Claude rechnet … <span className="cl-sek" aria-hidden="true">{s} s</span></span></div>;
}

function VorschlagKarte({ b, gesperrt, kannZurueck, onJa, onNein, onZurueck }: {
  b: Extract<Beitrag, { art: "vorschlag" }>; gesperrt: boolean; kannZurueck: boolean; onJa: () => void; onNein: () => void; onZurueck: () => void;
}) {
  const v = b.v, bereit = b.bereit;
  const sorte = v.art === "termin" ? (v.wie === "frist" ? "Frist" : "Aufgabe") : v.art === "notiz" ? "Notiz" : v.art === "post" ? (v.was === "ablegen" ? "Eingang ablegen" : "Eingang aussortieren") : v.art === "mail" ? "E-Mail" : "Einordnen";
  const kopf = b.stand === "getan" ? `Erledigt · ${sorte}` : b.stand === "verworfen" ? `Verworfen · ${sorte}` : b.stand === "zurueck" ? `Zurückgenommen · ${sorte}` : `Vorschlag · ${sorte}`;
  return <div className={`cl-karte ${b.stand === "getan" ? "getan" : ""} ${b.stand === "verworfen" || b.stand === "zurueck" ? "blass" : ""}`} data-claude-vorschlag={v.nr} data-claude-vorschlag-art={v.art} data-claude-vorschlag-stand={b.stand}>
    <div className="cl-karte-titel">{kopf}</div>
    {v.art === "termin" && <dl className="cl-dl">
      <dt>Was</dt><dd>{v.titel}</dd>
      <dt>Wann</dt><dd>{tagText(v.datum)}{v.uhrzeit ? `, ${v.uhrzeit} Uhr` : ""}</dd>
      {bereit.art === "termin" && bereit.docTitel && <><dt>Zu</dt><dd>{bereit.docTitel}</dd></>}
    </dl>}
    {v.art === "notiz" && <div className="cl-brief">{v.text}</div>}
    {v.art === "einordnen" && bereit.art === "einordnen" && <dl className="cl-dl">
      <dt>Unterlage</dt><dd>{bereit.docTitel}</dd>
      <dt>Bisher</dt><dd>{bereit.alt || "ohne Bereich"}</dd>
      <dt>Neu</dt><dd>{bereit.bereich}</dd>
    </dl>}
    {v.art === "post" && bereit.art === "post" && <dl className="cl-dl">
      <dt>Eingang</dt><dd>{bereit.titel}</dd>
      {bereit.was === "ablegen" && <><dt>Bereich</dt><dd>{bereit.bereich}</dd></>}
      {bereit.person && <><dt>Betrifft</dt><dd>{bereit.person}</dd></>}
      {bereit.fristDatum && <><dt>Frist</dt><dd>{bereit.fristTitel} · {tagText(bereit.fristDatum)}</dd></>}
      {bereit.was === "aussortieren" && <><dt>Hinweis</dt><dd>Wird nicht abgelegt. Die Datei wird nicht gelöscht.</dd></>}
    </dl>}
    {v.art === "mail" && <><dl className="cl-dl">
      <dt>An</dt><dd>{v.an || "trägst du im Schreibfenster ein"}</dd>
      <dt>Betreff</dt><dd>{v.betreff}</dd>
      {bereit.art === "mail" && bereit.bezug && <><dt>Antwort auf</dt><dd>{bereit.bezug}</dd></>}
    </dl><div className="cl-brief" data-claude-vorschlag-text>{v.text}</div></>}
    {b.meldung && <p className="cl-halt" data-claude-vorschlag-meldung>{b.meldung}</p>}
    {(b.stand === "offen" || b.stand === "laeuft") && <div className="cl-taten">
      <button type="button" className="cl-knopf cl-ja" disabled={gesperrt || b.stand === "laeuft"} onClick={onJa} data-claude-vorschlag-ja>{v.art === "mail" ? "Im Schreibfenster öffnen" : "Bestätigen"}</button>
      <button type="button" className="cl-knopf" disabled={gesperrt || b.stand === "laeuft"} onClick={onNein} data-claude-vorschlag-nein>Verwerfen</button>
    </div>}
    {b.stand === "getan" && <div className="cl-taten">
      <span className="cl-ort">{v.art === "termin" ? "Steht in „Mein Kalender“." : v.art === "notiz" ? "Steht im Tagebuch."
        : v.art === "post" ? (v.was === "ablegen" ? `Liegt in der Akte unter „${bereit.art === "post" ? bereit.bereich : v.bereich}“.` : "Aussortiert. Die Datei wurde nicht gelöscht.")
        : v.art === "mail" ? (b.wo === "postfach" ? "Liegt im Schreibfenster des Postfachs. Gesendet wird erst mit deinem Tipp dort." : "An die Mail-App übergeben. Gesendet wird dort von dir.") : "Bereich geändert."}</span>
      {kannZurueck && <button type="button" className="cl-knopf" disabled={gesperrt} onClick={onZurueck} data-claude-vorschlag-zurueck>Rückgängig</button>}
    </div>}
  </div>;
}

/** Ein Auftrag im Protokoll: gelesen, hinausgegangen, nicht hinausgegangen, Vorschläge, Modell und Kosten. */
function ProtokollZeilen({ e }: { e: ProtokollEintrag }) {
  const s = spur(e.schritte);
  const texte = e.schritte.filter((x) => x.hinaus);
  return <ul className="cl-liste" data-claude-protokoll-auftrag>
    <li>{zeit(e.zeit)} · {e.modus === "offen" ? "offen" : "durch die Maske"}</li>
    <li data-claude-p-gelesen>Gelesen: {s.gelesen.length ? `${s.gelesen.length} ${s.gelesen.length === 1 ? "Unterlage" : "Unterlagen"} (${s.gelesen.join(" · ")})` : "keine Unterlage"}{s.mails.length ? ` · ${s.mails.length} ${s.mails.length === 1 ? "Mail" : "Mails"} (${s.mails.join(" · ")})` : ""}{s.post ? ` · ${s.post} ${s.post === 1 ? "Eingang" : "Eingänge"} gezeigt` : ""}</li>
    <li data-claude-p-hinaus>Hinausgegangen: {zahl(e.hinausZeichen)} Zeichen{e.modus === "maske" ? `, ${e.verdeckt} ${e.verdeckt === 1 ? "Angabe" : "Angaben"} verdeckt` : ", unverdeckt"}
      {e.platzhalter.length > 0 && <> ({e.platzhalter.slice(0, 4).map((t) => <span key={t} className="cl-maske-wort">{t}</span>)}{e.platzhalter.length > 4 ? " …" : ""})</>}
      {texte.length > 0 && <details data-claude-p-text><summary>Text ansehen</summary>{texte.map((x, i) => <pre key={i} className="cl-hinaus">{x.hinaus}</pre>)}</details>}</li>
    {s.gesperrt.length > 0 && <li className="cl-halt" data-claude-p-gesperrt>Nicht hinausgegangen: {s.gesperrt.map((g) => `„${g.titel}“ (${g.grund})`).join(" · ")}</li>}
    <li data-claude-p-vorschlaege>Vorschläge: {e.vorschlaege} · geändert: {e.geaendert?.length ? e.geaendert.join(" · ") : "nichts"}</li>
    <li data-claude-p-kosten>Modell und Kosten: {PREISE[e.modell]?.name || e.modell} · {e.kosten.aufrufe} {e.kosten.aufrufe === 1 ? "Anfrage" : "Anfragen"} · {zahl(e.kosten.ein + e.kosten.cacheLesen + e.kosten.cacheSchreiben)} Token hinein, {zahl(e.kosten.aus)} heraus · {eurGenau(e.eur)}{e.kosten.sicher ? "" : " (Modell ohne Preis in der Liste, hoch angesetzt)"}</li>
    {e.meldung && <li>{e.meldung}</li>}
  </ul>;
}
