"use client";
// ✦ „Mit KI arbeiten“ › „Direkt mit Claude“ (Stufen K1, K2, K3, V1; Vorschau docs/vorschau/sternchen-fenster-claude.html, Klaus
// 01.12.2026 „passt so“). Gespräch mit Claude über den eigenen API-Schlüssel. Claude sieht in der Akte nach (suchen,
// unterlage_lesen, uebersicht), im Eingang (post_nachsehen, „Gibt es Post?“) und im Postfach (mail_suchen, mail_lesen) und kann
// VORSCHLAGEN: Termin, Notiz, Einordnen, einen Eingang ablegen oder aussortieren, den Entwurf einer E-Mail. Geändert wird nur
// hier, im Tipp an der Karte (bestaetigen); der Kern hat dafür keinen Weg. Eine E-Mail legt die App nur ins Schreibfenster –
// gesendet wird dort, von der Person. Was hinausgeht, geht durch Schleuse und Maske im Kern.
// Seit 2.28.92 (Klaus 01.12.2026 abends): Werkzeugliste zum Abhaken – Claude bekommt nur, was unter „Werkzeuge“ angehakt ist; die
// neuen (in Workflow PDF öffnen, Mails verschieben / in die Akte geben / zum Löschen markieren, aus der Akte nehmen) kommen
// ausgeschaltet. „E-Mail senden“ und „Mails in den Papierkorb“ brauchen den Haken UND den Tipp auf den Knopf der Karte (das Go).
// „Zum Löschen markieren“ setzt nur die Haken im geöffneten Postfach; den Mülleimer tippt die Person. Dazu „Profil“ und
// „Wer ist wer?“ mit „darf Claude sehen“, Bilder zur Frage (bis vier, unverdeckt, mit Hinweis) und die Zeile „Offen: …“.
// Entschieden (Klaus 01.12.2026): Gesundheit gesperrt, je Auftrag nach Ja frei · die Wahl Maske/offen bleibt, bis man sie umstellt (Klaus 01.12., Gerätetest; vorher: jeder Auftrag beginnt mit Maske) · Grenze je
// Auftrag und je Tag, änderbar. Das Gespräch selbst wird nicht gespeichert; es endet mit dem Schließen des Fensters.
import { sperrKnopf } from "./gesperrt";
import { WegweiserZeile, type Wegweiser } from "./wegweiser";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, Paperclip, Send, Square, Trash2, X } from "lucide-react";
import { DictationButton, PasswortZeigen } from "./ui-controls";
import type { LocalDocument } from "./local-vault";
import type { FamilyRecordUnion } from "../lib/family-data-model.ts";
import type { MaskeProfil } from "../lib/maske";
import type { Pseudonymisierer } from "../lib/ki-auftrag";
import { claudeTor, anweisungPruefer, freigabeSatz, istFreigegeben } from "../lib/claude-tor.ts";
import { Kennungen, MailMerker, gesundheitVerdecken, gesundheitVerdeckenSetzen, mailVorschlagAufloesen, mailsVorschlagAufloesen, offenFuerUnterlage, postVorschlagAufloesen, vorschlagAufloesen, type MailZeile, type PostEingang, type VorschlagBereit } from "../lib/claude-akte.ts";
import { MAX_BILDER, auftragFahren, spur, vorschlagKurz, type Bild, type Modus, type Nachricht, type ProtokollEintrag, type Schritt, type Tor, type Vorschlag, type VorschlagUrteil } from "../lib/claudekern/lauf.ts";
import { WERKZEUG_LISTE, aktiveWerkzeuge, ausgeschaltet, istAn, type WerkzeugGruppe, type WerkzeugWahl } from "../lib/claudekern/werkzeuge.ts";
import { KEIN_POSTFACH, mailAlsDatei, mailGeraet, mailKonten, mailOrdnerHolen, mailSenden, mailsVerschieben, mailsZuruecklegen } from "./claude-mail";
import { postfachMarkieren, postfachNeuLaden, postfachOffen } from "./postfach";
import { GRENZE_MAX, GRENZE_MIN, MODELLE_WAEHLBAR, PREISE, PREISE_STAND, eurText, type ModellId } from "../lib/claudekern/kosten.ts";
import { SCHLUESSEL_SEITE, schluesselEnde } from "../lib/claudekern/schluessel.ts";
import { claudeAusfuehrer, neueKennungen, type AkteZugang, type GespraechKennungen, type MailEntwurf, type Rueckweg, type Schreiber } from "./claude-werkzeuge";
import { prueflisteLaden } from "./wfpdf-kern";
import { profileLaden, useMaskeProfile } from "./maske-profil-speicher";
import { proTresor } from "./pro-tresor";
import { gespraecheLaden, gespraechLoeschen, gespraechMerken, GESPRAECHE_MAX, type GespeichertesGespraech, einstellungenLesen, einstellungenSchreiben, freigabenLesen, freigabenSchreiben, modusLesen, modusSchreiben, werkzeugWahlLesen, werkzeugWahlSchreiben, protokollLaden, protokollLeeren, protokollMerken, protokollNachtragen, schluesselLaden, schluesselLoeschen, schluesselSpeichern, tagBuchen, tagLesen, type Einstellungen, type SchluesselStand } from "./claude-speicher";

type Notice = { kind: "success" | "error" | "info"; text: string } | null;
const neueGespraechId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `g-${Date.now()}-${Math.random().toString(36).slice(2)}`);
type Beitrag =
  | { art: "du"; text: string; bilder?: number }
  | { art: "claude"; text: string; hinweise: string[]; offen: string[] }
  | { art: "spur"; gelesen: string[] }
  | { art: "halt"; titel: string; grund: string }
  | { art: "meldung"; text: string }
  | { art: "vorschlag"; v: Vorschlag; bereit: VorschlagBereit; auftrag: string; stand: KartenStand; meldung?: string; /** Wohin ein E-Mail-Entwurf ging. */ wo?: MailWo;
      /** Konto, über das „Jetzt senden“ senden würde (nur mit dem Haken „E-Mail senden“ und wenn das Konto feststeht). */ konto?: Konto | null };
type Konto = { id: string; email: string };
type MailWo = "postfach" | "mailapp" | "gesendet" | "unklar";
type Karte = Extract<Beitrag, { art: "vorschlag" }>;
type BildZurFrage = Bild & { id: string; name: string };
type Geprueft = { ok: true; bereit: VorschlagBereit; vorschlag?: Vorschlag; konto?: Konto | null } | { ok: false; grund: string; daten?: string };
type KartenStand = "offen" | "laeuft" | "getan" | "verworfen" | "zurueck";
const GRUPPEN: Array<{ gruppe: WerkzeugGruppe; titel: string }> = [
  { gruppe: "lesen", titel: "Lesen" },
  { gruppe: "vorschlagen", titel: "Vorschlagen (Karte, erst nach „Bestätigen“)" },
  { gruppe: "bedarf", titel: "Bei Bedarf anhaken (Karte, erst nach deinem Tipp)" },
  { gruppe: "go", titel: "Mit Haken und Go (die App tut es erst nach deinem Tipp auf den Knopf der Karte)" },
];
/** Längste Seite eines Bildes, das zu Claude geht. Größer bringt nichts; die Schnittstelle verkleinert ohnehin. */
const BILD_SEITE = 1568;
/** Zeichnet das Bild verkleinert neu (JPEG): dabei fallen Aufnahmeort, Gerät und alle anderen Angaben in der Datei weg. */
async function bildVorbereiten(datei: File): Promise<BildZurFrage> {
  const quelle = await createImageBitmap(datei);
  try {
    const f = Math.min(1, BILD_SEITE / Math.max(quelle.width, quelle.height, 1));
    const leinwand = document.createElement("canvas");
    leinwand.width = Math.max(1, Math.round(quelle.width * f)); leinwand.height = Math.max(1, Math.round(quelle.height * f));
    const stift = leinwand.getContext("2d");
    if (!stift) throw new Error("Das Bild ließ sich nicht vorbereiten.");
    stift.fillStyle = "#fff"; stift.fillRect(0, 0, leinwand.width, leinwand.height); stift.drawImage(quelle, 0, 0, leinwand.width, leinwand.height);
    const daten = leinwand.toDataURL("image/jpeg", 0.85).split(",")[1] || "";
    if (!daten) throw new Error("Das Bild ließ sich nicht vorbereiten.");
    return { typ: "image/jpeg", daten, id: crypto.randomUUID(), name: datei.name || "Bild" };
  } finally { quelle.close(); }
}
const STAND_WORT: Record<KartenStand, string> = { offen: "offen", laeuft: "offen", getan: "bestätigt", verworfen: "verworfen", zurueck: "zurückgenommen" };
const tagText = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
type Anlass = { art: "grenze"; grund: "auftrag" | "tag"; eur: number } | { art: "gesundheit"; titel: string };
type Rueckfrage = Anlass & { antworten: (ja: boolean) => void };

const pseudo = () => (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym;
/** Ohne Maske (offen): der Text bleibt, wie er ist. Platzhalter aus früheren Aufträgen des Gesprächs führt die Maske weiter zurück. */
/** Steht in der Lagezeile jeder Frage, bei der Gesundheit frei war – daran erkennt die App (auch bei gespeicherten Gesprächen), dass der
 *  alte Verlauf nach „Gesundheit verdecken“ nicht noch einmal mitgehen darf. */
const GESUNDHEIT_FREI = "Gesundheit: freigegeben";
const verlaufMitGesundheit = (verlauf: Nachricht[]) => JSON.stringify(verlauf.filter((n) => n.role === "user")).includes(` · ${GESUNDHEIT_FREI}`);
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
export default function ClaudeChat({ seite, documents, records, profil, basic, zielFeld, readDocument, schreiber, eingang = KEIN_EINGANG, postFach, mailEntwurf, offen = null, inWorkflowPdf, mailInAkte, onProfil, klein = false, onGross, onNotice, onClose, wegweiser, vorgabe = "" }: {
  /** Plan HS 07.12.2026 (S1): Text, mit dem die Frage beginnt (z. B. „Vorgang … klären“ aus dem Cockpit). */
  vorgabe?: string;
  seite: string; documents: LocalDocument[]; records: FamilyRecordUnion[]; profil: MaskeProfil; basic: boolean;
  /** Orte der App zur getippten Frage (Entwurf Punkt 6). */
  wegweiser?: Wegweiser;
  zielFeld?: HTMLTextAreaElement | HTMLInputElement | null;
  readDocument: (id: string) => Promise<File>;
  /** Schreibwege der Akte für bestätigte Vorschläge. Fehlen sie (kein Tresor offen), macht Claude keine Vorschläge. */
  schreiber?: Schreiber;
  /** Der Eingang der Akte (für „Gibt es Post?“) und die Zahl der noch nicht abgeholten Übergaben im Pro-Tresor. */
  eingang?: PostEingang[]; postFach?: () => Promise<number>;
  /** Öffnet das Schreibfenster mit einem bestätigten E-Mail-Entwurf. Fehlt es, schlägt Claude keine E-Mail vor. */
  mailEntwurf?: MailEntwurf;
  /** Was die Person gerade vor sich hat (Unterlage in der Vorschau oder im Ausfüllen). Steht als Zeile „Offen: …“ über der Eingabe. */
  offen?: { docId: string; wo: string } | null;
  /** Öffnet eine Unterlage der Akte in Workflow PDF (bestätigter Vorschlag). */
  inWorkflowPdf?: (docId: string) => Promise<void> | void;
  /** Gibt Mails als .eml in den Eingang der Akte (bestätigter Vorschlag). Im Postfach ändert sich dadurch nichts. */
  mailInAkte?: (dateien: File[]) => Promise<boolean>;
  /** Springt zur Seite der Masken-Profile; Fenster und Gespräch bleiben. */
  onProfil?: () => void;
  /** Kleine Stufe des Fensters: nur die Eingabezeile und eine Zeile Stand. `onGross` stellt die normale Größe her. */
  klein?: boolean; onGross?: () => void;
  onNotice: (n: Notice) => void; onClose: () => void;
}) {
  const profilOrt = useMaskeProfile(basic).ort;
  const [stand, setStand] = useState<SchluesselStand | null>(null);
  const [neuerSchluessel, setNeuerSchluessel] = useState("");
  const [schluesselZeigen, setSchluesselZeigen] = useState(false);
  const [schluesselMeldung, setSchluesselMeldung] = useState("");
  const [einstellungen, setEinstellungen] = useState<Einstellungen>(() => einstellungenLesen());
  const [modus, setModusRoh] = useState<Modus>(() => modusLesen());
  const setModus = (m: Modus) => { setModusRoh(m); modusSchreiben(m); };
  const [hilfe, setHilfe] = useState(false);
  const [werIstWer, setWerIstWer] = useState(false);
  // Klaus 02.12.2026: „Gesundheit verdecken“ statt einer Rückfrage je Auftrag – ab Werk an, ein Tipp gibt sie frei (dann durch die Maske).
  const [gesundheitAn, setGesundheitAn] = useState(() => gesundheitVerdecken());
  const [werkzeugWahl, setWerkzeugWahl] = useState<WerkzeugWahl>(() => werkzeugWahlLesen());
  const [freigaben, setFreigaben] = useState<string[]>(() => freigabenLesen());
  const [bilder, setBilder] = useState<BildZurFrage[]>([]);
  const [offenAus, setOffenAus] = useState<string | null>(null);
  const [frage, setFrage] = useState(vorgabe);
  const [beitraege, setBeitraege] = useState<Beitrag[]>([]);
  const [laeuft, setLaeuft] = useState(false);
  const [rueckfrage, setRueckfrage] = useState<Rueckfrage | null>(null);
  const [auftragEur, setAuftragEur] = useState<number | null>(null);
  const [heuteEur, setHeuteEur] = useState(() => tagLesen().eur);
  const [protokoll, setProtokoll] = useState<ProtokollEintrag[]>([]);
  const gespraech = useRef<{ verlauf: Nachricht[]; map: Record<string, string>; kennungen: GespraechKennungen; vorschlaege: number }>({ verlauf: [], map: {}, kennungen: neueKennungen(), vorschlaege: 0 });
  const rueckwege = useRef(new Map<string, Rueckweg>());
  // Die letzten 3 Gespräche bleiben (Klaus 02.12.2026): ✕ schließt nur das Fenster; beim nächsten Öffnen steht das letzte wieder da.
  const gespraechId = useRef<string>(neueGespraechId());
  const [gespraeche, setGespraeche] = useState<GespeichertesGespraech[]>([]);
  const [gespraecheZeigen, setGespraecheZeigen] = useState(false);
  const gespraechLaden = (g: GespeichertesGespraech) => {
    gespraechId.current = g.id;
    gespraech.current = { verlauf: g.verlauf as Nachricht[], map: { ...g.map }, kennungen: { unterlagen: Kennungen.ausListe("U", g.unterlagen), post: Kennungen.ausListe("P", g.post), mail: MailMerker.ausListe(g.mail) }, vorschlaege: g.vorschlaege || 0 };
    rueckwege.current.clear(); setBeitraege(g.beitraege as Beitrag[]); setAuftragEur(null); setGespraecheZeigen(false);
  };
  useEffect(() => { let aus = false; void gespraecheLaden().then((l) => { if (aus) return; setGespraeche(l); if (l[0]) gespraechLaden(l[0]); }); return () => { aus = true; }; }, []);
  useEffect(() => {
    if (laeuft || !beitraege.some((b) => b.art === "claude")) return;
    const g = gespraech.current, erste = beitraege.find((b) => b.art === "du");
    void gespraechMerken({ id: gespraechId.current, zeit: Date.now(), titel: (erste && erste.art === "du" ? erste.text : "Gespräch").replace(/\s+/g, " ").slice(0, 70), beitraege, verlauf: g.verlauf, map: g.map, unterlagen: g.kennungen.unterlagen.liste(), post: g.kennungen.post.liste(), mail: g.kennungen.mail.liste(), vorschlaege: g.vorschlaege }).then((r) => setGespraeche(r.liste));
  }, [beitraege, laeuft]);
  const gespraechWeg = async (id: string) => { setGespraeche(await gespraechLoeschen(id)); if (id === gespraechId.current) neuesGespraech(); };
  const schreibRef = useRef(schreiber); schreibRef.current = schreiber;
  const mailRef = useRef(mailEntwurf); mailRef.current = mailEntwurf;
  const pdfRef = useRef(inWorkflowPdf); pdfRef.current = inWorkflowPdf;
  const akteRef = useRef(mailInAkte); akteRef.current = mailInAkte;
  const wahlRef = useRef(werkzeugWahl); wahlRef.current = werkzeugWahl;
  const bildFeld = useRef<HTMLInputElement>(null);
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
  // Haken an der Werkzeugliste: gilt ab der nächsten Frage. Mitten im Gespräch beginnt ein neues (Claude soll nicht auf Werkzeuge
  // aus früheren Antworten bauen, die es nicht mehr gibt).
  const werkzeugSetzen = (name: string, an: boolean) => {
    if (laeuft) return;
    const neu = { ...werkzeugWahl, [name]: an };
    setWerkzeugWahl(neu); werkzeugWahlSchreiben(neu);
    if (beitraege.length > 0) { neuesGespraech(); onNotice({ kind: "info", text: "Neues Gespräch mit der geänderten Werkzeugliste." }); }
  };
  // „Darf Claude sehen“: gilt dauerhaft, bis man es zurücknimmt, und nur für dieses Fenster. Wirkt ab der nächsten Frage.
  const freigabeSetzen = (wert: string, an: boolean) => {
    const eins = freigabeSatz([wert]);
    const neu = an ? [...freigaben, wert] : freigaben.filter((f) => !istFreigegeben(f, eins) && !istFreigegeben(wert, freigabeSatz([f])));
    freigabenSchreiben(neu); setFreigaben(freigabenLesen());
  };
  const bilderDazu = async (dateien: File[]) => {
    const nur = dateien.filter((d) => d.type.startsWith("image/"));
    if (!nur.length) return;
    const frei = MAX_BILDER - bilder.length;
    if (frei <= 0 || nur.length > frei) onNotice({ kind: "info", text: `Höchstens ${MAX_BILDER} Bilder je Frage.` });
    const neu: BildZurFrage[] = [];
    for (const d of nur.slice(0, Math.max(0, frei))) { try { neu.push(await bildVorbereiten(d)); } catch { onNotice({ kind: "error", text: `„${d.name || "Bild"}“ ließ sich nicht als Bild lesen.` }); } }
    if (neu.length) setBilder((alt) => [...alt, ...neu].slice(0, MAX_BILDER));
  };
  const neuesGespraech = () => { gespraechId.current = neueGespraechId(); gespraech.current = { verlauf: [], map: {}, kennungen: neueKennungen(), vorschlaege: 0 }; rueckwege.current.clear(); setBeitraege([]); setAuftragEur(null); };

  /** Prüft einen Vorschlag gegen den Stand von jetzt (Akte, Eingang, Mails des Gesprächs, Ordner des Postfachs). Ändert nichts. */
  const aufloesen = async (v: Vorschlag): Promise<Geprueft> => {
    const g = gespraech.current, sch = schreibRef.current, a = akte.current;
    if (v.art === "mail") {
      const r = mailVorschlagAufloesen(v, g.kennungen.mail, a.documents, g.kennungen.unterlagen);
      if (!r.ok) return r;
      // „Jetzt senden“ gibt es nur, wenn feststeht, über welches Konto: das der Mail, auf die geantwortet wird, oder das einzige.
      let konto: Konto | null = null;
      const geraet = mailGeraet();
      if (v.senden && geraet?.send) {
        const konten = await mailKonten(geraet).catch(() => [] as Konto[]);
        konto = r.bereit.bezugOrt ? konten.find((k) => k.id === r.bereit.bezugOrt!.konto) || null : konten.length === 1 ? konten[0] : null;
      }
      if (!konto && !mailRef.current) return { ok: false, grund: "Ein Schreibfenster für E-Mails gibt es hier nicht." };
      return { ...r, konto };
    }
    if (v.art === "mails") {
      const geraet = mailGeraet();
      if (!geraet) return { ok: false, grund: KEIN_POSTFACH };
      if (v.was === "akte" && !akteRef.current) return { ok: false, grund: "Der Eingang der Akte ist von hier nicht erreichbar." };
      const konten = v.kennungen.map((k) => g.kennungen.mail.zeile(k)?.konto || "").filter(Boolean);
      const ordner = v.was === "verschieben" || v.was === "papierkorb" ? await mailOrdnerHolen(geraet, konten) : {};
      return mailsVorschlagAufloesen(v, g.kennungen.mail, { postfachOffen: postfachOffen(), ordner });
    }
    if (!sch) return { ok: false, grund: "Dafür muss der Speicherort der Akte offen sein." };
    if (v.art === "post") {
      const personen = a.records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => String((r.data as { displayName?: string }).displayName || "")).filter(Boolean);
      return postVorschlagAufloesen(v, a.eingang, g.kennungen.post, sch.bereiche, personen);
    }
    if (v.art === "oeffnen" && !pdfRef.current) return { ok: false, grund: "Workflow PDF lässt sich von hier nicht öffnen." };
    if (v.art === "entfernen" && !sch.entfernen) return { ok: false, grund: "Aus der Akte nehmen geht hier nicht." };
    return vorschlagAufloesen(v, a.documents, g.kennungen.unterlagen, sch.bereiche);
  };

  // ── Vorschläge (K2, K3, V1): die EINZIGE Stelle, an der nach einem Vorschlag von Claude etwas geändert oder geöffnet wird. ──
  const karte = (nr: string, neu: Partial<Karte>) => setBeitraege((alt) => alt.map((b) => (b.art === "vorschlag" && b.v.nr === nr ? { ...b, ...neu } : b)));
  /** `weg: "schreibfenster"`: die E-Mail nicht senden, sondern nur ins Schreibfenster legen (zweiter Knopf der Karte „E-Mail senden“). */
  const bestaetigen = async (b: Karte, weg?: "schreibfenster") => {
    if (b.stand !== "offen") return;
    karte(b.v.nr, { stand: "laeuft", meldung: undefined });
    try {
      // Noch einmal gegen den Stand von jetzt prüfen: seit dem Vorschlag kann sich die Akte geändert haben.
      const r = await aufloesen(b.v);
      if (!r.ok) throw new Error(`${r.grund}${"daten" in r && r.daten ? ` ${r.daten}` : ""}`);
      const v = b.v, bereit = r.bereit, sch = schreibRef.current, wahl = wahlRef.current;
      let rueck: Rueckweg = null, wo: MailWo | undefined, tat = "bestätigt", meldung: string | undefined;
      if (v.art === "mail" && bereit.art === "mail") {
        const anlage = bereit.anlageId ? await akte.current.readDocument(bereit.anlageId) : null;
        // Gesendet wird nur auf diesem Weg: Haken „E-Mail senden“ an, Konto steht fest, und die Person tippt „Jetzt senden“.
        // Genau ein Versuch – ein unklares Ergebnis bleibt unklar und wird nie von selbst wiederholt.
        if (v.senden && weg !== "schreibfenster" && r.konto && istAn("mail_senden_vorschlagen", wahl)) {
          const geraet = mailGeraet();
          if (!geraet) throw new Error(KEIN_POSTFACH);
          wo = (await mailSenden(geraet, r.konto.id, { an: v.an, betreff: v.betreff, text: v.text, anlage })) === "gesendet" ? "gesendet" : "unklar";
          tat = wo === "gesendet" ? `gesendet über ${r.konto.email}` : "Senden mit unklarem Ergebnis";
          postfachNeuLaden();
        } else {
          if (!mailRef.current) throw new Error("Ein Schreibfenster für E-Mails gibt es hier nicht.");
          wo = await mailRef.current({ an: v.an, betreff: v.betreff, text: v.text, anlage }); tat = "ins Schreibfenster gelegt";
        }
      }
      else if (v.art === "mails" && bereit.art === "mails") {
        const geraet = mailGeraet(), zeilen: MailZeile[] = bereit.mails.map((m) => m.zeile);
        if (!geraet) throw new Error(KEIN_POSTFACH);
        if (bereit.was === "markieren") {
          // Nur Haken im geöffneten Postfach. Gelöscht wird dadurch nichts; den Mülleimer tippt die Person.
          const haken = zeilen.map((z) => ({ konto: z.konto, uid: z.uid, betreff: z.betreff }));
          const m = await postfachMarkieren(haken, true);
          if (!m.gesetzt) throw new Error("Keine dieser Mails steht in der Liste, die das Postfach gerade zeigt.");
          if (m.fehlt) meldung = `${m.fehlt} ${m.fehlt === 1 ? "Mail steht" : "Mails stehen"} nicht in der gezeigten Liste und ${m.fehlt === 1 ? "hat" : "haben"} keinen Haken.`;
          rueck = async () => { await postfachMarkieren(haken, false); }; tat = `${m.gesetzt} Haken gesetzt`;
        } else if (bereit.was === "akte") {
          if (!akteRef.current) throw new Error("Der Eingang der Akte ist von hier nicht erreichbar.");
          const dateien: File[] = [];
          for (const z of zeilen) dateien.push(await mailAlsDatei(geraet, z));
          if (!(await akteRef.current(dateien))) throw new Error("Der Eingang hat die Mails nicht angenommen.");
          tat = "in den Eingang der Akte gegeben";
        } else {
          if (bereit.was === "papierkorb" && !istAn("mail_papierkorb_vorschlagen", wahl)) throw new Error("„Mails in den Papierkorb legen“ ist unter „Werkzeuge“ ausgeschaltet.");
          const n = await mailsVerschieben(geraet, zeilen, bereit.ziele);
          postfachNeuLaden();
          rueck = async () => {
            const z = await mailsZuruecklegen(geraet, zeilen, bereit.ziele); postfachNeuLaden();
            if (z < zeilen.length) throw new Error(`${z} von ${zeilen.length} zurückgelegt. Den Rest bitte im Postfach selbst zurücklegen.`);
          };
          tat = bereit.was === "papierkorb" ? `${n} in den Papierkorb gelegt` : `${n} verschoben`;
        }
      }
      else if (!sch) throw new Error("Dafür muss der Speicherort der Akte offen sein.");
      else if (v.art === "post" && bereit.art === "post") rueck = bereit.was === "ablegen" ? await sch.postAblegen(bereit.itemId, { bereich: bereit.bereich, person: bereit.person, fristTitel: bereit.fristTitel, fristDatum: bereit.fristDatum }) : await sch.postAussortieren(bereit.itemId, bereit.standVorher);
      else if (v.art === "termin" && bereit.art === "termin") rueck = await sch.termin({ art: v.wie, titel: v.titel, datum: v.datum, uhrzeit: v.uhrzeit, docId: bereit.docId });
      else if (v.art === "notiz") rueck = await sch.notiz(v.text);
      else if (v.art === "einordnen" && bereit.art === "einordnen") rueck = await sch.einordnen(bereit.docId, bereit.bereich, bereit.alt);
      else if (v.art === "oeffnen" && bereit.art === "oeffnen") { if (!pdfRef.current) throw new Error("Workflow PDF lässt sich von hier nicht öffnen."); await pdfRef.current(bereit.docId); tat = "in Workflow PDF geöffnet"; }
      else if (v.art === "entfernen" && bereit.art === "entfernen") { if (!sch.entfernen) throw new Error("Aus der Akte nehmen geht hier nicht."); rueck = await sch.entfernen(bereit.docId); tat = "aus der Akte genommen"; }
      rueckwege.current.set(v.nr, rueck);
      karte(v.nr, { stand: "getan", bereit, wo, meldung });
      setProtokoll(await protokollNachtragen(b.auftrag, `${vorschlagKurz(v)} – ${tat}`));
    } catch (e) { karte(b.v.nr, { stand: "offen", meldung: `Das ging nicht: ${e instanceof Error ? e.message : String(e)}` }); }
  };
  /** Mehrere Eingänge nacheinander bestätigen (jeder Tipp zählt für die Karten, die gerade offen dastehen). */
  const alleBestaetigen = async (karten: Karte[]) => {
    for (const b of karten) { await bestaetigen(b); await new Promise((weiter) => window.setTimeout(weiter, 0)); }
  };
  const verwerfen = (b: Karte) => { if (b.stand === "offen") karte(b.v.nr, { stand: "verworfen", meldung: undefined }); };
  const zuruecknehmen = async (b: Karte) => {
    const rueck = rueckwege.current.get(b.v.nr);
    if (b.stand !== "getan" || !rueck) return;
    karte(b.v.nr, { stand: "laeuft", meldung: undefined });
    try { await rueck(); rueckwege.current.delete(b.v.nr); karte(b.v.nr, { stand: "zurueck" }); setProtokoll(await protokollNachtragen(b.auftrag, `${vorschlagKurz(b.v)} – zurückgenommen`)); }
    catch (e) { karte(b.v.nr, { stand: "getan", meldung: `Rückgängig ging nicht: ${e instanceof Error ? e.message : String(e)}` }); }
  };

  const senden = async (vorgabe?: string) => {
    const mit = vorgabe === undefined ? bilder : [];
    const text = (vorgabe ?? frage).trim() || (mit.length ? "Bitte sieh dir das Bild an." : "");
    if (!text || laeuft || !stand?.schluessel) return;
    const p = pseudo();
    if (modus === "maske" && !p) { anhaengen({ art: "meldung", text: "Der Baustein zum Unkenntlichmachen ist nicht geladen. Ohne ihn geht nichts hinaus." }); return; }
    const ab = new AbortController(); abbruch.current = ab;
    freigegeben.current.clear();
    setLaeuft(true); setFrage(""); setAuftragEur(0); anhaengen({ art: "du", text, ...(mit.length ? { bilder: mit.length } : {}) });
    if (mit.length) setBilder([]);
    try {
      const [{ claudeBote }, liste] = await Promise.all([import("./claude-bote"), prueflisteLaden()]);
      const g = gespraech.current, tag = tagLesen(), sch = schreibRef.current;
      const bereit = new Map<string, { bereit: VorschlagBereit; konto?: Konto | null }>();
      const wahl = wahlRef.current, aus = ausgeschaltet(wahl);
      const offenDoc = offen && offenAus !== offen.docId ? akte.current.documents.find((d) => d.id === offen.docId && !d.aussortiert) : undefined;
      const frueher = beitraege.filter((b): b is Karte => b.art === "vorschlag").map((b) => `${b.v.nr} ${STAND_WORT[b.stand]}`).join(", ");
      const gemeldet = new Set<string>();
      const aufSchritt = (s: Schritt) => { for (const x of s.gesperrt) if (!gemeldet.has(x.kennung)) { gemeldet.add(x.kennung); anhaengen({ art: "halt", titel: x.titel, grund: x.grund }); } };
      const r = await auftragFahren({
        bote: claudeBote(stand.schluessel, { offen: modus === "offen" }), modell: einstellungen.modell, modus, verlauf: g.verlauf, map: g.map, frage: text, verlaufVerwerfen: gesundheitAn && verlaufMitGesundheit(g.verlauf),
        lage: `Heute: ${new Date().toISOString().slice(0, 10)} · Geöffnete Seite der App: ${seite}${gesundheitAn ? "" : ` · ${GESUNDHEIT_FREI}`}${frueher ? ` · Deine Vorschläge bisher: ${frueher}` : ""} · Ausgeschaltete Werkzeuge: ${aus.length ? aus.join(", ") : "keine"}`,
        zuschnitt: { werkzeuge: aktiveWerkzeuge(wahl) },
        ...(mit.length ? { bilder: mit.map((b) => ({ typ: b.typ, daten: b.daten })) } : {}),
        ...(offenDoc && offen ? { offen: offenFuerUnterlage(offenDoc, g.kennungen.unterlagen, offen.wo, false) } : {}),
        ausfuehrer: claudeAusfuehrer(() => akte.current, g.kennungen, (titel) => fragen({ art: "gesundheit", titel }), freigegeben.current),
        tor: p ? claudeTor(p, profil, freigaben) : OFFEN_TOR, anweisung: anweisungPruefer(liste),
        grenzeAuftragEur: einstellungen.grenzen.jeAuftragEur, tagRestEur: einstellungen.grenzen.jeTagEur - tag.eur,
        weiter: (grund, eur) => fragen({ art: "grenze", grund, eur }), aufSchritt, signal: ab.signal,
        // Prüft nur; geändert wird erst in bestaetigen().
        vorschlagPruefen: sch || mailRef.current || mailGeraet() ? async (v): Promise<VorschlagUrteil> => { const u = await aufloesen(v); if (!u.ok) return u; bereit.set(v.nr, { bereit: u.bereit, konto: u.konto }); return u.vorschlag ? { ok: true, vorschlag: u.vorschlag } : { ok: true }; } : undefined,
        vorschlagZahl: g.vorschlaege,
      });
      gespraech.current = { ...g, verlauf: r.verlauf, map: r.map, vorschlaege: g.vorschlaege + r.vorschlaege.length };
      const s = spur(r.protokoll.schritte);
      const gesehen = [...s.gelesen, ...s.mails.map((m) => `Mail „${m}“`), ...(s.post ? [`${s.post} ${s.post === 1 ? "Eingang" : "Eingänge"}`] : [])];
      if (gesehen.length) anhaengen({ art: "spur", gelesen: gesehen });
      if (r.antwort) anhaengen({ art: "claude", text: r.antwort, hinweise: r.hinweise, offen: r.offen });
      for (const v of r.vorschlaege) {
        const b = bereit.get(v.nr);
        if (!b) continue;
        const k: Karte = { art: "vorschlag", v, bereit: b.bereit, konto: b.konto, auftrag: r.protokoll.id, stand: "offen" };
        anhaengen(k);
        // „Zum Löschen markieren“: die Person hat das Löschen in ihrer eigenen Frage verlangt (das prüft der Kern). Die Haken setzt
        // die App gleich; gelöscht ist damit nichts – den Mülleimer tippt die Person, „Haken wegnehmen“ steht an der Karte.
        if (v.art === "mails" && v.was === "markieren") void bestaetigen(k);
      }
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
  const [kopiertNr, setKopiertNr] = useState<number | null>(null);
  const kopieren = async (text: string, nr?: number) => { try { await navigator.clipboard.writeText(text); onNotice({ kind: "success", text: "Kopiert." }); if (nr !== undefined) { setKopiertNr(nr); window.setTimeout(() => setKopiertNr((k) => (k === nr ? null : k)), 2500); } } catch { onNotice({ kind: "error", text: "Kopieren ging nicht. Bitte den Text markieren und von Hand kopieren." }); } };
  const insZiel = (text: string) => { if (zielFeld?.isConnected) { insFeld(zielFeld, text); onNotice({ kind: "success", text: "Ins Feld übernommen." }); onClose(); } };

  const kopf = <>
    <div className="cl-kopf">
      <span className="cl-stern" aria-hidden="true">✦</span><strong>Claude</strong><span className="cl-tuer">eigener Schlüssel</span>
      <span className="cl-rechts">
        {gespraeche.length > 0 && !laeuft && <button type="button" className="cl-knopf" onClick={() => setGespraecheZeigen((z) => !z)} aria-expanded={gespraecheZeigen} data-claude-gespraeche>Letzte Gespräche ({gespraeche.length})</button>}
        {beitraege.length > 0 && !laeuft && <button type="button" className="cl-knopf" onClick={neuesGespraech} data-claude-neu>Neues Gespräch</button>}
        <button type="button" className="cl-knopf cl-rund" onClick={() => setHilfe((h) => !h)} aria-expanded={hilfe} aria-label="Erklärung zu Maske und offen" data-claude-hilfe>?</button>
      </span>
    </div>
    {gespraecheZeigen && <ul className="cl-gespraeche" data-claude-gespraeche-liste aria-label={`Die letzten ${GESPRAECHE_MAX} Gespräche`}>{gespraeche.map((g) => <li key={g.id} className={g.id === gespraechId.current ? "aktiv" : ""}>
      <button type="button" className="cl-gespraech-auf" onClick={() => gespraechLaden(g)} data-claude-gespraech-auf><span>{g.titel || "Gespräch"}</span><small>{new Date(g.zeit).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}</small></button>
      <button type="button" className="cl-knopf cl-rund" aria-label={`Gespräch „${g.titel}“ löschen`} title="Gespräch löschen" onClick={() => void gespraechWeg(g.id)} data-claude-gespraech-weg><Trash2 size={15}/></button>
    </li>)}</ul>}
    <div className="cl-wahlzeile">
      <div className="cl-schalter" role="group" aria-label="Was Claude sieht">
        <button type="button" aria-pressed={modus === "maske"} disabled={laeuft} onClick={() => setModus("maske")} data-claude-modus="maske">durch die Maske</button>
        <button type="button" aria-pressed={modus === "offen"} disabled={laeuft} onClick={() => setModus("offen")} data-claude-modus="offen">offen</button>
      </div>
      <button type="button" className="cl-knopf" aria-pressed={gesundheitAn} disabled={laeuft} onClick={() => { gesundheitVerdeckenSetzen(!gesundheitAn); setGesundheitAn(!gesundheitAn); }} title={gesundheitAn ? "Jetzt verdeckt: Gesundheit geht nicht an Claude. Tippen gibt sie frei (dann durch die Maske)." : "Jetzt frei: Gesundheit geht durch die Maske an Claude. Tippen verdeckt sie wieder."} data-claude-gesundheit={gesundheitAn ? "verdeckt" : "frei"}>{gesundheitAn ? <><EyeOff size={14} aria-hidden="true"/> Gesundheit freigeben</> : <><Eye size={14} aria-hidden="true"/> Gesundheit verdecken</>}</button>
      {onProfil && <button type="button" className="cl-knopf" onClick={onProfil} title="Masken-Profile: wer und was verdeckt wird" data-claude-profil>Profil</button>}
      {modus === "maske" && <button type="button" className="cl-knopf" onClick={() => setWerIstWer((w) => !w)} aria-expanded={werIstWer} data-claude-wer>Wer ist wer?</button>}
      <select className="cl-modell" value={einstellungen.modell} disabled={laeuft} onChange={(e) => modellWaehlen(e.target.value as ModellId)} aria-label="Modell" data-claude-modell-oben>
        {MODELLE_WAEHLBAR.map((m) => <option key={m} value={m}>{PREISE[m].name} · {MODELL_WORT[m] || ""}</option>)}</select>
    </div>
    {werIstWer && modus === "maske" && <WerIstWer map={gespraech.current.map} freigaben={freigaben} onSetzen={freigabeSetzen}/>}
    {hilfe && <div className="cl-hilfe" data-claude-hilfe-text><ul>
      <li>„durch die Maske“: was zu einer Person gehört (Name, Anschrift, Telefon, Konto, Nummern), geht verdeckt hinaus und kommt auf dem Gerät zurück. Firmen, Behörden, Beträge und Daten bleiben lesbar.</li>
      <li>„Wer ist wer?“ zeigt nur auf dem Gerät, was hinter einem Platzhalter steht. Mit „darf Claude sehen“ geht diese Angabe ab der nächsten Frage lesbar hinaus, bis du es zurücknimmst.</li>
      <li>Werkzeuge: Claude kann nur, was unter „Werkzeuge“ angehakt ist. Neue Werkzeuge sind aus, bis du sie anhakst.</li>
      <li>Bilder (einfügen, hineinziehen oder Büroklammer, bis {MAX_BILDER}) gehen unverdeckt hinaus. Die App verkleinert sie und nimmt Aufnahmeort und Gerät heraus.</li>
      <li>„offen“: Claude sieht den Text, wie er ist. Die Wahl bleibt, bis du sie umstellst.</li>
      <li>Claude sieht nach und schlägt vor. Geändert wird erst, wenn du an der Karte bestätigst.</li>
      <li>Post und E-Mail: Claude sieht im Eingang und im Postfach nach. Abgelegt oder aussortiert wird erst nach deinem Tipp. Einen E-Mail-Entwurf legt die App ins Schreibfenster; gesendet wird dort von dir. Nur mit dem Haken „E-Mail senden“ und deinem Tipp auf „Jetzt senden“ sendet die App selbst.</li>
      <li>Löschen: Claude löscht nie. „Zum Löschen markieren“ setzt nur die Haken im geöffneten Postfach; den Mülleimer tippst du.</li>
      <li>Was Warnungen trägt oder nicht geprüft ist, geht nicht hinaus. Gesundheit ist ab Werk verdeckt (Auge zu): Unterlagen und Mails zu Gesundheit gehen nicht an Claude. „Gesundheit freigeben“ gibt sie frei, dann durch die Maske; „Gesundheit verdecken“ nimmt das zurück.</li>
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
        <input type={schluesselZeigen ? "text" : "password"} autoComplete="off" spellCheck={false} value={neuerSchluessel} onChange={(e) => { setNeuerSchluessel(e.target.value); setSchluesselMeldung(""); }} placeholder="sk-ant-…" data-claude-schluessel/></label>
      <PasswortZeigen an={schluesselZeigen} onChange={setSchluesselZeigen} wort="Schlüssel anzeigen"/>
      {schluesselMeldung && <p className="cl-halt" data-claude-schluessel-meldung>{schluesselMeldung}</p>}
      {stand.fehler && <p className="cl-halt">{stand.fehler}</p>}
      <p className="fine-print" data-claude-ort={stand.ort}>{ORT_TEXT[stand.ort]}</p>
      <div className="cl-taten">
        {stand.ort === "gesperrt" && <button type="button" className="cl-knopf" onClick={() => void tresorEntsperren()} data-claude-tresor-entsperren>Tresor entsperren</button>}
        <button type="button" className="cl-knopf cl-ja" {...sperrKnopf(!neuerSchluessel.trim() && { grund: "Erst den Schlüssel einfügen." }, () => void schluesselEintragen())} data-claude-schluessel-speichern>Speichern</button>
        <a className="cl-knopf" href={SCHLUESSEL_SEITE} target="_blank" rel="noopener noreferrer" data-claude-schluessel-seite>Schlüssel bei Anthropic holen ↗</a>
      </div>
    </div>
  </div>;

  const offenDok = offen && offenAus !== offen.docId ? documents.find((d) => d.id === offen.docId) : undefined;
  const eingabe = <>
    {offenDok && offen && <div className="cl-offen" data-claude-offen>
      <span>Offen: <strong>{offenDok.titel?.trim() || offenDok.originalName}</strong> <span className="fine-print">({offen.wo})</span></span>
      <button type="button" className="cl-knopf cl-rund cl-mini" onClick={() => setOffenAus(offen.docId)} aria-label="Nicht mitgeben" title="Claude nicht sagen, was offen ist" data-claude-offen-weg><X size={14}/></button>
    </div>}
    {bilder.length > 0 && <div className="cl-bilder" data-claude-bilder>
      {bilder.map((b) => <span key={b.id} className="cl-bild"><img src={`data:${b.typ};base64,${b.daten}`} alt={b.name}/><button type="button" onClick={() => setBilder((alt) => alt.filter((x) => x.id !== b.id))} aria-label={`${b.name} entfernen`} data-claude-bild-weg><X size={12}/></button></span>)}
      <p className="cl-warn" data-claude-bild-hinweis>{bilder.length === 1 ? "Das Bild geht" : `Die ${bilder.length} Bilder gehen`} unverdeckt zu Claude. Die Maske kann in einem Bild nichts verdecken.</p>
    </div>}
    <div className="cl-eingabe" onDragOver={(e) => { if (e.dataTransfer?.types?.includes("Files")) e.preventDefault(); }} onDrop={(e) => { const d = [...(e.dataTransfer?.files || [])]; if (d.some((x) => x.type.startsWith("image/"))) { e.preventDefault(); void bilderDazu(d); } }}>
      {!klein && <><input ref={bildFeld} type="file" accept="image/*" multiple hidden onChange={(e) => { const d = [...(e.target.files || [])]; e.target.value = ""; void bilderDazu(d); }} data-claude-bild-feld/>
        <button type="button" className="cl-knopf cl-rund" onClick={() => bildFeld.current?.click()} disabled={laeuft || bilder.length >= MAX_BILDER} aria-label="Bild dazugeben" title={`Bild dazugeben (bis ${MAX_BILDER})`} data-claude-bild-knopf><Paperclip size={16}/></button></>}
      <textarea ref={frageFeld} rows={klein ? 1 : 2} value={frage} onChange={(e) => setFrage(e.target.value)} placeholder="Frag etwas zu deinen Unterlagen …" aria-label="Frage an Claude" disabled={laeuft} data-claude-frage-feld
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void senden(); } }}
        onPaste={(e) => { const d = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith("image/")); if (d.length) { e.preventDefault(); void bilderDazu(d); } }}/>
      <DictationButton value={frage} onChange={setFrage} label="Frage an Claude"/>
      {laeuft ? <button type="button" className="cl-knopf cl-rund" onClick={anhalten} aria-label="Anhalten" data-claude-anhalten><Square size={16}/></button>
        : <button type="button" className="cl-knopf cl-rund cl-ja" {...sperrKnopf(!frage.trim() && !bilder.length && { grund: "Erst eine Frage schreiben oder ein Bild einfügen." }, () => void senden(), "Senden")} aria-label="Senden" data-claude-senden><Send size={16}/></button>}
    </div>
    <WegweiserZeile text={frage} wegweiser={wegweiser}/>
  </>;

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
  const offenePost = beitraege.filter((b): b is Karte => b.art === "vorschlag" && b.v.art === "post" && b.stand === "offen");
  return <div className="cl-fenster" data-claude data-claude-bereit>
    {kopf}
    <div className="cl-verlauf" aria-live="polite" data-claude-verlauf>
      {beitraege.map((b, i) => b.art === "du" ? <div key={i} className="cl-du" data-claude-du>{b.text}{b.bilder ? <span className="cl-du-bild" data-claude-du-bilder> · {b.bilder} {b.bilder === 1 ? "Bild" : "Bilder"}</span> : null}</div>
        : b.art === "spur" ? <div key={i} className="cl-spur" data-claude-spur>Gelesen: {b.gelesen.join(" · ")}</div>
        : b.art === "halt" ? <div key={i} className="cl-spur cl-halt" data-claude-halt>Nicht gelesen: „{b.titel}“ – {b.grund}</div>
        : b.art === "meldung" ? <div key={i} className="cl-spur cl-halt" data-claude-meldung>{b.text}</div>
        : b.art === "vorschlag" ? <VorschlagKarte key={i} b={b} gesperrt={laeuft} kannZurueck={Boolean(rueckwege.current.get(b.v.nr))} onJa={() => void bestaetigen(b)} onSchreibfenster={mailEntwurf ? () => void bestaetigen(b, "schreibfenster") : undefined} onNein={() => verwerfen(b)} onZurueck={() => void zuruecknehmen(b)}/>
        : <div key={i} className="cl-claude" data-claude-antwort>
            <div className="cl-text">{b.text}</div>
            {b.hinweise.length > 0 && <ul className="cl-liste fine-print" data-claude-hinweise>{b.hinweise.slice(0, 6).map((h, j) => <li key={j}>{h}</li>)}</ul>}
            {b.offen.length > 0 && <p className="fine-print">Unbekannte Platzhalter: {b.offen.join(", ")}</p>}
            <div className="cl-taten">
              {zielFeld?.isConnected && <button type="button" className="cl-knopf cl-ja" onClick={() => insZiel(b.text)} data-claude-ins-feld>Ins Feld übernehmen</button>}
              <button type="button" className="cl-knopf cl-kopieren" onClick={() => void kopieren(b.text, i)} data-claude-kopieren>{kopiertNr === i ? <><Check size={15}/> Kopiert</> : <><Copy size={15}/> Kopieren</>}</button>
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
        <ProtokollZeilen e={letzter} map={gespraech.current.map} freigaben={freigaben}/>
        {protokoll.length > 1 && <details className="cl-frueher"><summary>Frühere Aufträge ({protokoll.length - 1})</summary>
          <ul className="cl-liste">{protokoll.slice(1, 21).map((e) => <li key={e.id}>{zeit(e.zeit)} · {e.modus === "offen" ? "offen" : "Maske"} · {e.schritte.reduce((a, s) => a + s.gelesen.filter((g) => g.art === "unterlage").length, 0)} gelesen · {eurGenau(e.eur)}</li>)}</ul></details>}
        <button type="button" className="cl-knopf" onClick={() => { protokollLeeren(); setProtokoll([]); }} data-claude-protokoll-leeren>Protokoll leeren</button>
      </>}
    </details>

    <details className="cl-protokoll" data-claude-werkzeuge>
      <summary>Werkzeuge ({WERKZEUG_LISTE.filter((w) => istAn(w.name, werkzeugWahl)).length} von {WERKZEUG_LISTE.length} an)</summary>
      <p className="fine-print">Claude kann nur, was hier angehakt ist. Neue Werkzeuge sind aus, bis du sie anhakst. Eine Änderung beginnt ein neues Gespräch.</p>
      {GRUPPEN.map((g) => <fieldset key={g.gruppe} className="cl-werkzeuge" disabled={laeuft} data-claude-werkzeug-gruppe={g.gruppe}>
        <legend>{g.titel}</legend>
        {WERKZEUG_LISTE.filter((w) => w.gruppe === g.gruppe).map((w) => <label key={w.name}><input type="checkbox" checked={istAn(w.name, werkzeugWahl)} onChange={(e) => werkzeugSetzen(w.name, e.target.checked)} data-claude-werkzeug={w.name}/> {w.titel}</label>)}
      </fieldset>)}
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

const MAILS_WORT = { verschieben: "Mails verschieben", akte: "Mails in die Akte geben", markieren: "Zum Löschen markieren", papierkorb: "Mails in den Papierkorb" } as const;
function VorschlagKarte({ b, gesperrt, kannZurueck, onJa, onSchreibfenster, onNein, onZurueck }: {
  b: Karte; gesperrt: boolean; kannZurueck: boolean; onJa: () => void; onSchreibfenster?: () => void; onNein: () => void; onZurueck: () => void;
}) {
  const v = b.v, bereit = b.bereit;
  const direkt = v.art === "mail" && v.senden && Boolean(b.konto);
  const sorte = v.art === "termin" ? (v.wie === "frist" ? "Frist" : "Aufgabe") : v.art === "notiz" ? "Notiz" : v.art === "post" ? (v.was === "ablegen" ? "Eingang ablegen" : "Eingang aussortieren")
    : v.art === "mail" ? (v.senden ? "E-Mail senden" : "E-Mail") : v.art === "oeffnen" ? "In Workflow PDF öffnen" : v.art === "entfernen" ? "Aus der Akte nehmen" : v.art === "mails" ? MAILS_WORT[v.was] : "Einordnen";
  const kopf = b.stand === "getan" ? `Erledigt · ${sorte}` : b.stand === "verworfen" ? `Verworfen · ${sorte}` : b.stand === "zurueck" ? `Zurückgenommen · ${sorte}` : `Vorschlag · ${sorte}`;
  const ja = v.art === "mail" ? (direkt ? "Jetzt senden" : "Im Schreibfenster öffnen") : v.art === "oeffnen" ? "Öffnen" : v.art === "entfernen" ? "Aus der Akte nehmen"
    : v.art === "mails" ? (v.was === "verschieben" ? "Verschieben" : v.was === "akte" ? "In die Akte geben" : v.was === "papierkorb" ? "In den Papierkorb" : "Haken setzen") : "Bestätigen";
  return <div className={`cl-karte ${b.stand === "getan" ? "getan" : ""} ${b.stand === "verworfen" || b.stand === "zurueck" ? "blass" : ""}`} data-claude-vorschlag={v.nr} data-claude-vorschlag-art={v.art} data-claude-vorschlag-was={v.art === "mails" ? v.was : undefined} data-claude-vorschlag-stand={b.stand}>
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
      {bereit.art === "mail" && bereit.anlageTitel && <><dt>Anlage</dt><dd data-claude-vorschlag-anlage>{bereit.anlageTitel}</dd></>}
      {direkt && b.konto && <><dt>Über</dt><dd data-claude-vorschlag-konto>{b.konto.email}</dd></>}
    </dl><div className="cl-brief" data-claude-vorschlag-text>{v.text}</div>
      {v.senden && !direkt && b.stand === "offen" && <p className="fine-print" data-claude-vorschlag-ohne-konto>Über welches Konto gesendet wird, steht nicht fest. Im Schreibfenster wählst und sendest du selbst.</p>}</>}
    {(v.art === "oeffnen" || v.art === "entfernen") && (bereit.art === "oeffnen" || bereit.art === "entfernen") && <dl className="cl-dl">
      <dt>Unterlage</dt><dd>{bereit.docTitel}</dd>
      {v.art === "entfernen" && <><dt>Hinweis</dt><dd>Kommt zu „Aussortiert“ und lässt sich zurückholen. Im Postfach ändert sich nichts.</dd></>}
    </dl>}
    {v.art === "mails" && bereit.art === "mails" && <>
      {v.was === "verschieben" && <dl className="cl-dl"><dt>Nach</dt><dd>{bereit.ordner}</dd></dl>}
      <ul className="cl-liste cl-mails" data-claude-vorschlag-mails>{bereit.mails.map((m) => <li key={m.kennung}>{m.zeile.betreff || "(ohne Betreff)"} <span className="fine-print">· {m.zeile.von}</span></li>)}</ul>
      {b.stand === "offen" && <p className="fine-print">{v.was === "papierkorb" ? "Papierkorb beim Anbieter. Endgültig gelöscht wird nichts." : v.was === "akte" ? "Die Mails kommen mit Anhängen in den Eingang der Akte. Im Postfach ändert sich nichts." : v.was === "markieren" ? "Setzt nur die Haken im geöffneten Postfach. Den Mülleimer tippst du." : "Nur in einen Ordner, den es schon gibt."}</p>}
    </>}
    {b.meldung && <p className="cl-halt" data-claude-vorschlag-meldung>{b.meldung}</p>}
    {(b.stand === "offen" || b.stand === "laeuft") && <div className="cl-taten">
      <button type="button" className="cl-knopf cl-ja" disabled={gesperrt || b.stand === "laeuft"} onClick={onJa} data-claude-vorschlag-ja>{ja}</button>
      {direkt && onSchreibfenster && <button type="button" className="cl-knopf" disabled={gesperrt || b.stand === "laeuft"} onClick={onSchreibfenster} data-claude-vorschlag-schreibfenster>Im Schreibfenster öffnen</button>}
      <button type="button" className="cl-knopf" disabled={gesperrt || b.stand === "laeuft"} onClick={onNein} data-claude-vorschlag-nein>Verwerfen</button>
    </div>}
    {b.stand === "getan" && <div className="cl-taten">
      <span className="cl-ort" data-claude-vorschlag-ort>{v.art === "termin" ? "Steht in „Mein Kalender“." : v.art === "notiz" ? "Steht im Tagebuch."
        : v.art === "post" ? (v.was === "ablegen" ? `Liegt in der Akte unter „${bereit.art === "post" ? bereit.bereich : v.bereich}“.` : "Aussortiert. Die Datei wurde nicht gelöscht.")
        : v.art === "mail" ? (b.wo === "gesendet" ? `Gesendet an ${v.an}.` : b.wo === "unklar" ? "Ob die E-Mail hinausging, ist unklar. Bitte im Postfach unter „Gesendet“ nachsehen. Die App sendet nicht noch einmal."
          : b.wo === "postfach" ? "Liegt im Schreibfenster des Postfachs. Gesendet wird erst mit deinem Tipp dort." : "An die Mail-App übergeben. Gesendet wird dort von dir.")
        : v.art === "oeffnen" ? "In Workflow PDF geöffnet." : v.art === "entfernen" ? "Aus der Akte genommen. Liegt unter „Aussortiert“."
        : v.art === "mails" ? (v.was === "verschieben" ? `Verschoben nach „${v.ordner}“.` : v.was === "akte" ? "Liegt im Eingang der Akte. Im Postfach hat sich nichts geändert."
          : v.was === "papierkorb" ? "Im Papierkorb beim Anbieter. Endgültig gelöscht ist nichts." : "Haken gesetzt. Den Mülleimer tippst du selbst.")
        : "Bereich geändert."}</span>
      {kannZurueck && <button type="button" className="cl-knopf" disabled={gesperrt} onClick={onZurueck} data-claude-vorschlag-zurueck>{v.art === "mails" && v.was === "markieren" ? "Haken wegnehmen" : "Rückgängig"}</button>}
    </div>}
  </div>;
}

/** „Wer ist wer?“ (Klaus 01.12.2026): je Platzhalter dieses Gesprächs, was dahinter steht – nur auf dem Gerät. Der Haken „darf
 *  Claude sehen“ gibt die Angabe für dieses Fenster frei (dauerhaft, bis man ihn wegnimmt); sie geht ab der nächsten Frage lesbar hinaus. */
function WerIstWer({ map, freigaben, onSetzen }: { map: Record<string, string>; freigaben: string[]; onSetzen: (wert: string, an: boolean) => void }) {
  const satz = freigabeSatz(freigaben);
  const zeilen = Object.entries(map).filter(([, w]) => typeof w === "string" && w.trim());
  const imGespraech = freigabeSatz(zeilen.map(([, w]) => w));
  const sonst = freigaben.filter((f) => !istFreigegeben(f, imGespraech));
  return <div className="cl-hilfe cl-wer" data-claude-wer-liste>
    {zeilen.length === 0 ? <p className="fine-print">Noch nichts verdeckt. Die Liste füllt sich mit der ersten Frage.</p>
      : <ul className="cl-liste">{zeilen.map(([tok, wert]) => { const frei = istFreigegeben(wert, satz); return <li key={tok} data-claude-wer-zeile={tok}>
        <span className={frei ? "cl-gruen" : "cl-gelb"}>{tok}</span> <span className="cl-wer-wert">{wert}</span>
        <label><input type="checkbox" checked={frei} onChange={(e) => onSetzen(wert, e.target.checked)} data-claude-wer-frei/> darf Claude sehen</label></li>; })}</ul>}
    {sonst.length > 0 && <p className="fine-print" data-claude-wer-sonst>Schon freigegeben: {sonst.map((f) => <span key={f} className="cl-gruen cl-frei">{f} <button type="button" onClick={() => onSetzen(f, false)} aria-label={`Freigabe für ${f} zurücknehmen`}><X size={11}/></button></span>)}</p>}
    <p className="fine-print">Diese Liste bleibt auf dem Gerät. Eine Freigabe gilt nur für „Direkt mit Claude“ und ab der nächsten Frage.</p>
  </div>;
}

/** Der Text, der hinausging: Platzhalter kräftig gelb (ein Tipp zeigt nur auf dem Gerät, was dahinter steht), selbst Freigegebenes grün. */
function HinausText({ text, map, satz }: { text: string; map: Record<string, string>; satz: Set<string> }) {
  const [auf, setAuf] = useState<Record<number, boolean>>({});
  const frei = [...new Set(Object.values(map).filter((w) => typeof w === "string" && w.trim().length >= 2 && istFreigegeben(w, satz)))].sort((a, b) => b.length - a.length);
  const muster = new RegExp(`(⟦[^⟦⟧\\s]{1,40}⟧${frei.map((w) => `|${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).join("")})`, "g");
  return <pre className="cl-hinaus">{text.split(muster).map((t, i) => {
    if (i % 2 === 0) return t;
    if (!t.startsWith("⟦")) return <mark key={i} className="cl-gruen" title="Von dir freigegeben" data-claude-gruen>{t}</mark>;
    const wert = map[t];
    return <button key={i} type="button" className="cl-gelb" onClick={() => setAuf((a) => ({ ...a, [i]: !a[i] }))} title="Antippen zeigt nur auf dem Gerät, was dahinter steht" data-claude-gelb>{auf[i] ? (wert ? `${t} = ${wert}` : `${t} = nicht mehr bekannt`) : t}</button>;
  })}</pre>;
}

/** Ein Auftrag im Protokoll: gelesen, hinausgegangen, nicht hinausgegangen, Vorschläge, Modell und Kosten. */
function ProtokollZeilen({ e, map, freigaben }: { e: ProtokollEintrag; map: Record<string, string>; freigaben: string[] }) {
  const s = spur(e.schritte), satz = freigabeSatz(freigaben);
  const lesbar = e.platzhalter.filter((t) => map[t] && istFreigegeben(map[t], satz)).length;
  const texte = e.schritte.filter((x) => x.hinaus);
  return <ul className="cl-liste" data-claude-protokoll-auftrag>
    <li>{zeit(e.zeit)} · {e.modus === "offen" ? "offen" : "durch die Maske"}</li>
    <li data-claude-p-gelesen>Gelesen: {s.gelesen.length ? `${s.gelesen.length} ${s.gelesen.length === 1 ? "Unterlage" : "Unterlagen"} (${s.gelesen.join(" · ")})` : "keine Unterlage"}{s.mails.length ? ` · ${s.mails.length} ${s.mails.length === 1 ? "Mail" : "Mails"} (${s.mails.join(" · ")})` : ""}{s.post ? ` · ${s.post} ${s.post === 1 ? "Eingang" : "Eingänge"} gezeigt` : ""}</li>
    <li data-claude-p-hinaus>Hinausgegangen: {zahl(e.hinausZeichen)} Zeichen{e.modus === "maske" ? `, ${e.verdeckt - lesbar} ${e.verdeckt - lesbar === 1 ? "Angabe" : "Angaben"} verdeckt${lesbar ? `, ${lesbar} von dir freigegeben` : ""}` : ", unverdeckt"}{e.bilder ? ` · ${e.bilder} ${e.bilder === 1 ? "Bild" : "Bilder"} (unverdeckt)` : ""}
      {e.platzhalter.length > 0 && <> ({e.platzhalter.slice(0, 4).map((t) => <span key={t} className="cl-gelb">{t}</span>)}{e.platzhalter.length > 4 ? " …" : ""})</>}
      {texte.length > 0 && <details data-claude-p-text><summary>Text ansehen</summary>{texte.map((x, i) => <HinausText key={i} text={x.hinaus} map={map} satz={satz}/>)}</details>}</li>
    {s.gesperrt.length > 0 && <li className="cl-halt" data-claude-p-gesperrt>Nicht hinausgegangen: {s.gesperrt.map((g) => `„${g.titel}“ (${g.grund})`).join(" · ")}</li>}
    <li data-claude-p-vorschlaege>Vorschläge: {e.vorschlaege} · geändert: {e.geaendert?.length ? e.geaendert.join(" · ") : "nichts"}</li>
    <li data-claude-p-kosten>Modell und Kosten: {PREISE[e.modell]?.name || e.modell} · {e.kosten.aufrufe} {e.kosten.aufrufe === 1 ? "Anfrage" : "Anfragen"} · {zahl(e.kosten.ein + e.kosten.cacheLesen + e.kosten.cacheSchreiben)} Token hinein, {zahl(e.kosten.aus)} heraus · {eurGenau(e.eur)}{e.kosten.sicher ? "" : " (Modell ohne Preis in der Liste, hoch angesetzt)"}</li>
    {e.meldung && <li>{e.meldung}</li>}
  </ul>;
}
