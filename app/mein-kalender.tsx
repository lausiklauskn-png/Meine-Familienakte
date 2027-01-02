import { terminStandSetzen } from "./frist-sammler";
import { datumText } from "../lib/datum-format";
import { hierZumZiel } from "./sprung";
import { AktualisierenKnopf, aktualisieren } from "./start-aktualisieren";
import { eingabeOeffnen } from "../lib/kalender-eingabe";
import { BookOpen, CalendarDays, Copy, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Maximize2, Minimize2, NotebookPen, Plus, RotateCcw, X, Circle } from "lucide-react";
import { isMemoryRecord, memoryData } from "../lib/family-memory";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { GlockenEinstellung, GlockenSchalter, glockeEinschalten } from "./app-glocke";
export { AppGlocke } from "./app-glocke";
import { ERINNERUNG_VORGABE, KURZ_ERINNERUNGEN, erinnerungsName, geholterTermin, istTermin, kalenderFelder, terminVorbei, type ErinnerungsWahl } from "../lib/kalender";
import { DatumFeld } from "./datum-feld";
import { erkanntStand } from "../lib/fristen-sicher";
import { ErkanntMarke } from "./fristen-bestaetigen";
import { AugeKnopf, FlachText, KnopfLeiste, StiftKnopf } from "./flach-zeile";
import { ErinnerungsChips, kalenderZiel, useKalenderEinst } from "./kalender-karte";
import { createLocalScheduleBundle } from "./local-vault";
import { klappOeffnen } from "./klapp";
import { ErinnerungLoeschen } from "./loesch-knopf";
import { TerminBearbeiten } from "./termin-bearbeiten";
import { InfoPopover, VoiceInput } from "./ui-controls";
import { handyBesitzerSetzen, useHandyBesitzer } from "./handy-besitzer";
import { stammLesen } from "../lib/familie-stamm";
import { familienFelder, gehoertMir, gruppenUeberschneidungen, nurBelegt, personFarbe, terminStand, ueberschneidungen } from "../lib/kalender-familie";
import { FarbWahl } from "./farb-wahl";
import { FamilieAntworten, FamilieFrage, FamilieHaken, FamilieVonMir, FamilieWahl, useFamilie } from "./familie-teil";
import { familieGetippt, type FamilieStand } from "./familientermine";
import type { Familientermin } from "../lib/familientermine";
import { uidVon } from "../lib/kennungen";
import { DOPPELTE_OEFFNEN, DoppelteTermine, useDoppelte } from "./doppelte-termine";
import { ANSICHTEN, bisTag, farbWert, imRaum, istAnsicht, kw, montagVon, plusTage, schritt, tageZwischenEin, wochenBalken, zeitraum, type Ansicht } from "../lib/kalender-ansicht";

/** Öffnet „Mein Kalender“ an einem Tag (z. B. nach dem Speichern einer Notiz mit Erinnerung). */
export const MEIN_KALENDER_OEFFNEN = "familienakte:mein-kalender";
/** id: Eintrag aufklappen und kurz markieren (U14, z. B. „Ansehen“ an der App-Glocke). */
/** `alle`: Liste aller offenen Einträge statt des Zeitraums (Sprung aus „Alle … im Kalender ansehen“, Plan Private Akte 15b). */
// Ein Sprung, der vor dem Aufbau des Kalenders kommt (Seitenwechsel), wird gemerkt und beim Aufbau nachgeholt – kein Zeitgeber nötig.
let wartend: { tag?: string; id?: string; alle?: boolean } | null = null;
let wartendDoppelte = false;
/** Öffnet die Liste „Doppelte Termine“ (auch vor dem Aufbau des Kalenders, z. B. aus dem ⋯-Menü der Privaten Akte). */
export function doppelteOeffnen() { wartendDoppelte = true; window.dispatchEvent(new Event(DOPPELTE_OEFFNEN)); }
/** Ein neuer Seitenwechsel verwirft einen gemerkten Kalendersprung (sonst holte der nächste Aufbau des Kalenders – z. B. nach einem Sprung
 *  aus der Hilfe zu „Offene Fristen“ – den alten Sprung nach und rollte nach oben; gefunden nach S1, als das Menü den Kalender öffnete). */
export function meinKalenderVergessen() { wartend = null; }
export function meinKalenderOeffnen(tag?: string, id?: string, alle = false) { wartend = { tag, id, alle }; window.dispatchEvent(new CustomEvent(MEIN_KALENDER_OEFFNEN, { detail: { tag, id, alle } })); }

const HILFE = "• Alle offenen Fristen und Aufgaben nach Tag, mit Uhrzeit und Erinnerung.\n• Tag antippen, „+ Eintrag“: Titel einsprechen oder tippen, Uhrzeit, Erinnerung.\n• ✓: erledigt (mit „Rückgängig“). Stift: Tag, Uhrzeit, Erinnerung oder Kalender ändern.\n• Die Erinnerung gehört zur Aufgabe: eine Zeile je Aufgabe, mit allen Erinnerungszeiten.\n• Ist ein Kalender verbunden, stehen die Einträge auch dort und erinnern über das Handy.\n• App-Glocke: ab Werk an, solange kein Kalender verbunden ist; geht beim Speichern einer Erinnerung von selbst an. Läutet in der App; in der Android-App kommt zusätzlich eine Benachrichtigung, auch wenn die App zu ist (Android kann sie um einige Minuten verschieben).\n• Ausschalten: Knopf „App-Glocke ausschalten“ antippen.";
const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const tagSchluessel = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const offen = (r: FamilyRecordUnion) => !["erledigt", "zurückgestellt", "archiviert"].includes(r.status);

// Gerätetest 03.12. (Klaus): erledigte und zurückgestellte Termine bleiben an ihrem Tag stehen – verblasst, ohne Glocke, nicht „überfällig“.
// Nur Gelöschtes (Papierkorb) und Archiviertes verschwindet.
const sichtbar = (r: FamilyRecordUnion) => r.status !== "archiviert";
type Eintrag = { erkannt?: "gruen" | "rot" | null; fertig?: boolean; record: FamilyRecordUnion; tag: string; bis: string; zeit: string; endeZeit: string; titel: string; farbe: string; erinnerungen: ErinnerungsWahl[] | null; imKalender: boolean; eingetragen: boolean; frei?: boolean; /** Termin aus der Familiengruppe, von jemand anderem: kein Eintrag dieser Akte */ fremd?: Familientermin };
/** Ein fremder Familientermin als Zeile. Der Datensatz ist nur für die Anzeige, er wird nie gespeichert. */
const fremdEintrag = (t: Familientermin): Eintrag => { const x = t.termin, bis = bisTag(x.tag, x.bisTag); return { erkannt: null, fertig: bis < tagSchluessel(new Date()), record: { id: `familie:${t.uid}`, recordType: "deadline", status: "offen", source: "Familie", notes: null, createdAt: "", updatedAt: "", data: { title: x.titel, dueAt: x.tag } } as unknown as FamilyRecordUnion, tag: x.tag, bis, zeit: x.zeit || "", endeZeit: x.endeZeit || "", titel: x.titel, farbe: "#6b5bb5", erinnerungen: [], imKalender: false, eingetragen: false, fremd: t }; };

function eintraege(records: FamilyRecordUnion[], relations: FamilyRelation[] = [], ich: string | null = null): Eintrag[] {
  return records.filter((r) => istTermin(r) && sichtbar(r) && gehoertMir(r, relations, ich) && /^\d{4}-\d{2}-\d{2}/.test(String((r.data as { dueAt?: string }).dueAt || "")))
    .map((r) => {
      const k = kalenderFelder(r); const tag = String((r.data as { dueAt: string }).dueAt).slice(0, 10);
      return { erkannt: erkanntStand(r.data) as Eintrag["erkannt"], fertig: !offen(r) || terminVorbei(r, tagSchluessel(new Date())), record: r, tag, bis: bisTag(tag, k.bisTag), zeit: k.dueTime || "", endeZeit: k.endeZeit || "", titel: (r.data as { title: string }).title, farbe: farbWert(k.farbe, r.recordType === "deadline" ? "frist" : "aufgabe"), erinnerungen: Array.isArray(k.erinnerungen) ? k.erinnerungen : null, imKalender: k.kalenderEintragen === true, eingetragen: (k.kalender || []).length > 0 };
    })
    // Freie Erinnerungen (ohne Aufgabe) stehen an ihrem Tag mit 🔔 – dieselbe Antwort wie in der Fristenliste (U4).
    .concat(records.filter((r) => r.recordType === "reminder" && sichtbar(r) && /^\d{4}-\d{2}-\d{2}/.test(String((r.data as { remindAt?: string }).remindAt || "")))
      .map((r) => { const at = String((r.data as { remindAt: string }).remindAt); return { erkannt: null, fertig: !offen(r), record: r, tag: at.slice(0, 10), bis: at.slice(0, 10), zeit: at.slice(11, 16), endeZeit: "", titel: (r.data as { title: string }).title, farbe: farbWert(null, "erinnerung"), erinnerungen: null, imKalender: false, eingetragen: false, frei: true }; }))
    .sort((a, b) => `${a.tag}${a.zeit || "99"}`.localeCompare(`${b.tag}${b.zeit || "99"}`));
}
const ANSICHT_SPEICHER = "familienakte-kalender-ansicht-v1";
const ansichtLesen = (): Ansicht => { try { const a = localStorage.getItem(ANSICHT_SPEICHER); return istAnsicht(a) ? a : "monat"; } catch { return "monat"; } };
const minuten = (z: string) => { const [h, m] = z.split(":").map(Number); return h * 60 + (m || 0); };
const LISTE_SPEICHER = "familienakte-kalender-liste-hoehe-v1", LISTE_MIN = 360, LISTE_MIN_ZUG = 120;
const listeHoeheLesen = (): number | null => { try { const n = Number(localStorage.getItem(LISTE_SPEICHER)); return Number.isFinite(n) && n >= LISTE_MIN_ZUG ? n : null; } catch { return null; } };
const listeHoeheMerken = (n: number | null) => { try { if (n) localStorage.setItem(LISTE_SPEICHER, String(n)); else localStorage.removeItem(LISTE_SPEICHER); } catch { /* gilt nur jetzt */ } };
const kurzTag = (t: string) => datumText(new Date(`${t}T00:00`), { day: "2-digit", month: "2-digit" });

/**
 * „Mein Kalender“ (Klaus 2026-11-05; Ansichten 02.12.2026): alle offenen Fristen und Aufgaben, wählbar als Tag, Woche, 2 oder 3 Wochen,
 * Monat oder Jahr; darunter immer die Einträge genau des gezeigten Zeitraums (rollt in sich). Termine „von – bis“ laufen als ein
 * Balken über die Tage, jeder Termin in seiner Farbe. Vollbild: Kalender oben groß, Liste unten. Mit verbundenem Kalender gehen die
 * Einträge dorthin (gleiche Daten, gleicher Abgleich); die App-Glocke läutet zu denselben Zeiten.
 */
export function MeinKalender({ vaultHandle, records, relations, onRefresh, onNotice }: {
  vaultHandle: FileSystemDirectoryHandle | null; records: FamilyRecordUnion[]; relations: FamilyRelation[];
  onRefresh: () => Promise<void>; onNotice: (n: { kind: "success" | "error"; text: string }) => void;
}) {
  const heute = tagSchluessel(new Date());
  // Ein gemerkter Sprung gilt auch, wenn der Kalender gleich danach neu aufgebaut wird.
  const [tag, setTagRoh] = useState(() => wartend?.tag && /^\d{4}-\d{2}-\d{2}$/.test(wartend.tag) ? wartend.tag : heute);
  // Kalender-Fehler 04.12.2026: der gezeigte Zeitraum hängt an `bezug`, nicht am angetippten Tag – sonst rückte „2/3 Wochen“ beim Tipp auf einen Tag der
  // zweiten Woche weiter und der gewählte Tag fiel weg. Blättern, „Heute“ und Sprünge setzen beides.
  const [bezug, setBezug] = useState(tag);
  const setTag = (t: string) => { setTagRoh(t); setBezug(t); };
  const letzterTagebuch = useMemo(() => { const t = records.filter((r) => isMemoryRecord(r) && r.status !== "archiviert").map((r) => memoryData(r)?.eventAt || "").filter(Boolean).sort().pop(); return t ? datumText(new Date(t), { day: "2-digit", month: "2-digit" }) : ""; }, [records]);
  const [ansicht, setAnsichtRoh] = useState<Ansicht>(ansichtLesen);
  const setAnsicht = (a: Ansicht) => { setAnsichtRoh(a); try { localStorage.setItem(ANSICHT_SPEICHER, a); } catch { /* gilt dann nur jetzt */ } };
  // Wechsel der Ansicht: der Zeitraum richtet sich nach dem gewählten Tag (sonst zeigte „Tag“ nach einem Tipp im Monat den alten Bezug im Kopf und
  // den gewählten Tag in der Liste – gefunden von der Sitzung Private Akte, 04.12.2026). Nach dem Bild, vor dem Zeichnen.
  useLayoutEffect(() => { setBezug(tag); }, [ansicht]);
  const [voll, setVoll] = useState(false);
  // Gerätetest 03.12. (Klaus): die Ansichten-Leiste lässt sich mit einem kleinen Pfeil einklappen (gemerkt).
  const [leisteZu, setLeisteZuRoh] = useState(() => { try { return localStorage.getItem("familienakte-kalender-leiste-zu") === "ja"; } catch { return false; } });
  const leisteUmschalten = () => setLeisteZuRoh((z) => { try { localStorage.setItem("familienakte-kalender-leiste-zu", z ? "nein" : "ja"); } catch { /* nur jetzt */ } return !z; });
  useEffect(() => { if (!voll) return; const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setVoll(false); }; window.addEventListener("keydown", esc); document.body.classList.add("mk-voll-an"); return () => { window.removeEventListener("keydown", esc); document.body.classList.remove("mk-voll-an"); }; }, [voll]);
  const [bearbeiten, setBearbeiten] = useState<string | null>(null);
  const [neu, setNeu] = useState(false);
  // Doppelte Termine (Klaus 03.12.2026): Knopf nur, wenn es welche gibt; öffnet die Liste zum Bestätigen. Auch von außen (⋯ › Doppelte).
  const [doppelteAuf, setDoppelteAuf] = useState(() => wartendDoppelte);
  const doppelte = useDoppelte(records, doppelteAuf ? 1 : 0);
  useEffect(() => { const auf = () => { wartendDoppelte = false; setDoppelteAuf(true); }; window.addEventListener(DOPPELTE_OEFFNEN, auf); if (wartendDoppelte) auf(); return () => window.removeEventListener(DOPPELTE_OEFFNEN, auf); }, []);
  const [offen, setOffen] = useState<string | null>(() => wartend?.id || null); // Auge: ganzer Eintrag
  const kalenderEinst = useKalenderEinst();
  const [busy, setBusy] = useState(false);
  const [erledigt, setErledigt] = useState<{ id: string; titel: string } | null>(null);
  useEffect(() => { if (!erledigt) return; const t = window.setTimeout(() => setErledigt(null), 8000); return () => window.clearTimeout(t); }, [erledigt]);
  const status = async (id: string, titel: string, neu: "erledigt" | "offen") => {
    if (!vaultHandle) return;
    setBusy(true);
    try { await terminStandSetzen(vaultHandle, id, neu); setOffen(null); await onRefresh(); setErledigt(neu === "erledigt" ? { id, titel } : null); }
    catch (g) { onNotice({ kind: "error", text: g instanceof Error ? g.message : String(g) }); }
    finally { setBusy(false); }
  };
  const box = useRef<HTMLElement>(null);
  // Kalender je Person (Klaus 20.11.): das Handy gehört einer Person; „Mein Kalender“ zeigt ihre Termine und solche ohne Person.
  const ich = useHandyBesitzer();
  const personen = useMemo(() => records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, name: stammLesen(r).name || r.id })), [records]);
  const ichName = personen.find((p) => p.id === ich)?.name || null;
  const [wer, setWer] = useState(false);
  const familie = useFamilie(vaultHandle, records);
  const alle = useMemo(() => eintraege(records, relations, ichName ? ich : null).concat([...(familie?.termine || []).filter((t) => !t.meiner), ...(familie?.vonMir || [])].map(fremdEintrag)).sort((a, b) => `${a.tag}${a.zeit || "99"}`.localeCompare(`${b.tag}${b.zeit || "99"}`)), [records, relations, ich, ichName, familie]);
  const spannen = useMemo(() => alle.map((e) => ({ ...e, id: e.record.id, von: e.tag })), [alle]);
  const amTagZahl = (t: string) => spannen.filter((e) => !e.fertig && imRaum(e, t, t)).length;
  useEffect(() => {
    const auf = (ev: Event) => { window.setTimeout(() => { wartend = null; }, 3000); klappOeffnen("kalender"); const { tag: t, id, alle: allesOffen } = (ev as CustomEvent<{ tag?: string; id?: string; alle?: boolean }>).detail || {}; if (t && /^\d{4}-\d{2}-\d{2}$/.test(t)) setTag(t);
      setAlleZeigen(allesOffen === true);
      if (id) setOffen(id);
      // Gemeinsamer Sprungweg: im nächsten Bild zum Eintrag (sonst zum Kalender), einmal hin und markieren.
      window.requestAnimationFrame(() => { const el = id ? box.current?.querySelector<HTMLElement>(`[data-mk-eintrag="${CSS.escape(id)}"]`) : null; hierZumZiel(el || box.current); }); };
    window.addEventListener(MEIN_KALENDER_OEFFNEN, auf);
    if (wartend) auf(new CustomEvent(MEIN_KALENDER_OEFFNEN, { detail: wartend }));
    // Erst wenn der Kalender zuhört, darf ein Sprung „Mein Kalender öffnen“ auslösen.
    if (box.current) box.current.dataset.mkBereit = "ja";
    return () => window.removeEventListener(MEIN_KALENDER_OEFFNEN, auf);
  }, []);
  const [von, bis] = zeitraum(ansicht, bezug);
  const [alleZeigen, setAlleZeigen] = useState(() => wartend?.alle === true);
  // Klaus 04.12.2026 (A1/A2): der gewählte Tag bleibt als Knopf „Tag (n)“ stehen, solange er im gezeigten Zeitraum liegt; „Zeitraum“ und
  // „Alle offenen“ schalten nur die Liste um, „Tag“ wieder zurück. Ein zweiter Tipp auf denselben Tag schaltet nicht mehr ab.
  const [nurTag, setNurTag] = useState<string | null>(null);
  const [tagListe, setTagListe] = useState(true);
  useEffect(() => { if (ansicht === "tag") setNurTag(null); else setNurTag((x) => x && x >= von && x <= bis ? x : null); }, [ansicht, von, bis]);
  const imZeitraum = spannen.filter((e) => imRaum(e, von, bis));
  const amTag = nurTag ? spannen.filter((e) => imRaum(e, nurTag, nurTag)) : [];
  const zeigtTag = !!nurTag && tagListe && !alleZeigen;
  const liste = alleZeigen ? spannen.filter((e) => !e.fertig) : zeigtTag ? amTag : imZeitraum;
  // Brief 2026-12-08 Punkt 20: die Höhe folgt dem Inhalt (ein Eintrag = eine Zeile); freier Platz bzw. gezogene Höhe sind nur die Obergrenze,
  // darüber rollt die Liste. Vorher setzte die gezogene Höhe `height` fest – das Raster streckte eine einzelne Zeile auf ~500 px.
  // Punkt 7c: Liste so hoch wie der freie Platz (Grundhöhe, neu bei Ansicht/Größe), mit Ziehgriff unten rechts; gezogene Höhe gemerkt je Gerät.
  const listeRef = useRef<HTMLUListElement>(null);
  const [gezogen, setGezogen] = useState<number | null>(listeHoeheLesen);
  const [grund, setGrund] = useState(LISTE_MIN);
  useLayoutEffect(() => {
    const messen = () => { const l = listeRef.current, sec = box.current; if (!l || !sec) return;
      // Freier Platz bis zum Fensterrand, abzüglich dessen, was unter der Liste steht: „--mk-liste-rest: auto“ misst es (Private Akte: die Kästen),
      // sonst eine feste Zahl. Nie kleiner als „--mk-liste-min“ (ab Werk 360 px, wie bisher).
      const st = getComputedStyle(sec), r = l.getBoundingClientRect(), oben = r.top + window.scrollY;
      const restWert = st.getPropertyValue("--mk-liste-rest").trim();
      // „auto“: bis zum untersten Inhalt neben dem Kalender (nicht bis zum Seitenende – ist die Seite kürzer als das Fenster, wäre der leere Platz „Rest“).
      const nachbarn = [...(sec.parentElement?.children || [])].filter((e) => e !== sec && (e as HTMLElement).offsetParent !== null);
      const inhaltUnten = Math.max(r.bottom, ...nachbarn.map((e) => e.getBoundingClientRect().bottom));
      const rest = restWert === "auto" ? Math.max(0, inhaltUnten - r.bottom + (parseFloat(getComputedStyle(sec.parentElement || sec).paddingBottom) || 0) + 8) : (parseFloat(restWert) || 16);
      const min = parseFloat(st.getPropertyValue("--mk-liste-min")) || LISTE_MIN;
      setGrund(Math.max(min, Math.round(window.innerHeight - oben - rest))); };
    messen(); window.addEventListener("resize", messen); return () => window.removeEventListener("resize", messen);
  }, [ansicht, von, voll, leisteZu, liste.length > 0]);
  const griffZiehen = (ev: React.PointerEvent<HTMLSpanElement>) => {
    const l = listeRef.current; if (!l) return; ev.preventDefault();
    const start = ev.clientY, h0 = l.getBoundingClientRect().height, g = ev.currentTarget; g.setPointerCapture(ev.pointerId); g.classList.add("zieht");
    const zug = (e: PointerEvent) => setGezogen(Math.max(LISTE_MIN_ZUG, Math.round(h0 + e.clientY - start)));
    const los = (e: PointerEvent) => { g.removeEventListener("pointermove", zug); g.removeEventListener("pointerup", los); g.removeEventListener("pointercancel", los); g.classList.remove("zieht"); listeHoeheMerken(Math.max(LISTE_MIN_ZUG, Math.round(h0 + e.clientY - start))); };
    g.addEventListener("pointermove", zug); g.addEventListener("pointerup", los); g.addEventListener("pointercancel", los);
  };
  const ueberfaellig = alle.filter((e) => !e.fertig && e.bis < heute && !imRaum({ von: e.tag, bis: e.bis, id: "" }, von, bis)); // U15: Versäumtes nicht nur in der Fristenliste
  const tagName = datumText(new Date(`${von}T00:00`), { weekday: "long", day: "2-digit", month: "long" });
  const titelText = ansicht === "monat" ? datumText(new Date(`${von}T00:00`), { month: "long", year: "numeric" })
    : ansicht === "jahr" ? von.slice(0, 4) : ansicht === "tag" ? datumText(new Date(`${von}T00:00`), { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : `${kurzTag(von)} – ${kurzTag(bis)} · KW ${kw(von)}${kw(von) !== kw(bis) ? `–${kw(bis)}` : ""}`;
  const bearbeitet = bearbeiten ? records.find((r) => r.id === bearbeiten) || null : null;
  // Tag wählen, ohne den Zeitraum zu verschieben (nur wenn der Tag außerhalb liegt).
  const tagSetzen = (t: string) => { setTagRoh(t); if (t < von || t > bis) setBezug(t); };
  // Klaus 03.12.2026 (Punkt 7b): Tipp auf einen Termin im Kalender – die Liste springt zu genau diesem Termin und hebt ihn kurz hervor.
  // 04.12.2026 (A2): der Tipp auf einen Balken wählt auch den Tag darunter (die Balken liegen über den Tagesfeldern; vorher blieb dann „Zeitraum“).
  const zeigeEintrag = (e: Eintrag, getippt?: string) => {
    const t = getippt && imRaum({ id: "", von: e.tag, bis: e.bis }, getippt, getippt) ? getippt : e.tag >= von && e.tag <= bis ? e.tag : von;
    tagSetzen(t); setOffen(e.record.id); setAlleZeigen(false);
    if (ansicht !== "tag") { setNurTag(t); setTagListe(true); }
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      const liste = listeRef.current, el = liste?.querySelector<HTMLElement>(`[data-mk-eintrag="${CSS.escape(e.record.id)}"][data-mk-tag-von="${e.tag}"]`) || liste?.querySelector<HTMLElement>(`[data-mk-eintrag="${CSS.escape(e.record.id)}"]`); if (!liste || !el) return;
      liste.scrollTop += el.getBoundingClientRect().top - liste.getBoundingClientRect().top - 4;
      el.scrollIntoView({ block: "nearest" });
      el.classList.remove("mk-sprung"); void el.offsetWidth; el.classList.add("mk-sprung"); window.setTimeout(() => el.classList.remove("mk-sprung"), 1600);
    }));
  };
  // Punkt 7a: Tipp auf einen Tag = nur dieser Tag in der Liste (in jeder Ansicht); „Zeitraum“ zeigt wieder den ganzen Zeitraum, „Tag“ wieder den Tag.
  const tagWaehlen = (t: string) => { tagSetzen(t); setAlleZeigen(false); if (ansicht !== "tag") { setNurTag(t); setTagListe(true); } };
  // Zeile (Klaus 2026-11-08): Zeit, ganzer Text, Zusatzzeile; Stift, Mülleimer und Auge direkt (breit eine Reihe, schmal darunter).
  const zeile = (e: Eintrag, schluessel = e.record.id) => { const auf = offen === e.record.id; const art = e.fremd ? `von ${e.fremd.meiner ? "dir" : e.fremd.von}` : e.frei ? "Erinnerung" : geholterTermin(e.record) ? "Termin" : e.record.recordType === "deadline" ? "Frist" : "Aufgabe";
    const glocke = e.fremd ? "" : e.frei ? "🔔" : e.erinnerungen ? (e.erinnerungen.length ? `🔔 ${e.erinnerungen.map(erinnerungsName).join(", ")}` : "🔕 ohne Erinnerung") : `🔔 ${(kalenderEinst?.erinnerungen || ERINNERUNG_VORGABE).map(erinnerungsName).join(", ")}`;
    const kal = e.imKalender ? (e.eingetragen ? "im Kalender" : "geht in den Kalender") : "";
    const stand = e.frei ? "fest" : terminStand(e.record); const ff = e.frei ? null : familienFelder(e.record);
    const mit = ff ? (ff.fuer || []).filter((p) => p !== ich).map((p) => personen.find((x) => x.id === p)?.name.split(" ")[0]).filter(Boolean).join(", ") : "";
    const amGewaehlten = imRaum({ id: "", von: e.tag, bis: e.bis }, tag, tag);
    return <li key={schluessel} data-mk-eintrag={e.record.id} data-mk-tag-von={e.tag} data-mk-stand={stand} style={{ "--mk-farbe": e.farbe } as React.CSSProperties} className={[auf ? "offen" : "", amGewaehlten && ansicht !== "tag" ? "mk-am-tag" : "", stand === "vorläufig" ? "mk-vorlaeufig" : "", stand === "abgelehnt" ? "mk-abgelehnt" : "", e.fertig ? "mk-fertig" : "", e.erkannt ? `mk-erkannt mk-erkannt-${e.erkannt}` : ""].filter(Boolean).join(" ") || undefined} data-mk-fertig={e.fertig ? e.record.status : undefined} data-mk-erkannt={e.erkannt || undefined}>
    <div className="fz-kopf fz-voll">
      <span className="mk-zeit">{kurzTag(e.tag)}{e.bis > e.tag ? <small>bis {kurzTag(e.bis)}</small> : e.zeit && <small>{e.zeit}{e.endeZeit ? `–${e.endeZeit}` : ""}</small>}</span>
      <span className="mk-text"><strong>{e.erkannt && "? "}<FlachText text={e.titel} ganz={auf}/></strong><ErkanntMarke record={e.record}/><small>{auf ? `${datumText(new Date(`${e.tag}T00:00`), { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}${e.zeit ? `, ${e.zeit} Uhr` : ""}${e.bis > e.tag ? ` bis ${datumText(new Date(`${e.bis}T00:00`), { weekday: "short", day: "2-digit", month: "2-digit" })}` : ""} · ` : ""}{[stand !== "fest" ? stand : "", ff?.privat ? "privat" : "", mit ? `mit ${mit}` : "", art, e.bis > e.tag ? `${tageZwischenEin(e.tag, e.bis) + 1} Tage` : "", glocke, kal].filter(Boolean).join(" · ")}</small></span>
      {e.fremd ? <AugeKnopf offen={auf} titel={e.titel} onClick={() => setOffen(auf ? null : e.record.id)} data-mk-auge/> : <KnopfLeiste titel={e.titel}>
        {vaultHandle && (e.fertig
          ? <button type="button" className="icon-button" disabled={busy} onClick={() => void status(e.record.id, e.titel, "offen")} aria-label={`„${e.titel}“ wieder öffnen`} title="Wieder öffnen" data-mk-wieder={e.record.id}><RotateCcw size={18}/></button>
          : <button type="button" className="icon-button" disabled={busy} onClick={() => void status(e.record.id, e.titel, "erledigt")} aria-label={`„${e.titel}“ als erledigt markieren`} title="Als erledigt markieren – bleibt verblasst im Kalender" data-mk-erledigt={e.record.id}><Circle size={18}/></button>)}
        {vaultHandle && <StiftKnopf titel={e.titel} onClick={() => setBearbeiten(e.record.id)} data-mk-aendern/>}
        {vaultHandle && <ErinnerungLoeschen id={e.record.id} titel={e.titel} vaultHandle={vaultHandle} onGeloescht={async (t) => { setOffen(null); await onRefresh(); onNotice({ kind: "success", text: t }); }}/>}
        <AugeKnopf offen={auf} titel={e.titel} onClick={() => setOffen(auf ? null : e.record.id)} data-mk-auge/>
      </KnopfLeiste>}
    </div>
    {e.fremd?.meiner ? <FamilieVonMir t={e.fremd}/> : e.fremd ? vaultHandle && familie?.bereit && familie.ich && <FamilieWahl handle={vaultHandle} t={e.fremd} ich={familie.ich.pid}/> : <FamilieAntworten handle={vaultHandle} record={e.record} s={familie}/>}
    {/* B6 (09.11.): aufgeklappt wird die Zeile selbst zur vollen Ansicht (Titel ganz, Tag mit Jahr); keine zweite Kopie darunter. */}
    {auf && <span hidden data-mk-offen/>}
  </li>; };
  // Ein Tag als Feld (Zahl oben links, rote Zahl der Einträge) – in Monat, 2 und 3 Wochen.
  const tagFeld = (t: string, fremd: boolean, so: boolean) => <button type="button" key={t} className={`mk-tag ${t === tag ? "gewaehlt" : ""} ${t === heute ? "heute" : ""} ${fremd ? "fremd" : ""} ${so ? "so" : ""}`} onClick={() => tagWaehlen(t)} data-mk-tag={t} aria-pressed={t === tag}><span className="mk-nr">{Number(t.slice(8))}</span>{amTagZahl(t) > 0 && <i className="mk-punkt" aria-label={`${amTagZahl(t)} Einträge`}>{amTagZahl(t)}</i>}</button>;
  const balken = (montag: string, mitText: boolean) => wochenBalken(spannen, montag).filter((b) => b.bahn < 4).map((b) => <button type="button" key={b.e.id + montag} className={`mk-balken${b.weiterLinks ? " weiter-l" : ""}${b.weiterRechts ? " weiter-r" : ""}${b.e.fertig ? " mk-fertig" : ""}${b.e.erkannt ? " mk-erkannt" : ""}`} style={{ gridColumn: `${b.spalte + 1} / span ${b.laenge}`, gridRow: b.bahn + 1, background: b.e.farbe }} onClick={(ev) => zeigeEintrag(b.e, getippterTag(ev, montag, b.spalte, b.laenge))} title={b.e.erkannt ? `${b.e.titel} – erkannt, bitte bestätigen` : b.e.titel} data-mk-balken={b.e.id}>{mitText ? <>{b.e.zeit && b.laenge === 1 ? `${b.e.zeit} ` : ""}{b.e.titel}</> : null}</button>);
  const wochenZeilen = (erster: string, letzter: string, monatNr: number | null) => { const wochen: string[] = []; for (let m = montagVon(erster); m <= letzter; m = plusTage(m, 7)) wochen.push(m);
    return <div className={`mk-wochen${monatNr !== null ? " mk-wochen-monat" : ""}`}>{WOCHENTAGE.map((w, i) => <span key={w} className={`mk-wt${i === 6 ? " so" : ""}`}>{w}</span>)}
      {wochen.map((m) => <div className="mk-woche" key={m}><div className="mk-zellen">{Array.from({ length: 7 }, (_, i) => { const t = plusTage(m, i); return tagFeld(t, monatNr !== null && Number(t.slice(5, 7)) - 1 !== monatNr, i === 6); })}</div><div className="mk-balkenzeile">{balken(m, true)}</div></div>)}</div>; };
  const raster = (tage: string[]) => { const VON = 7, BIS = 21;
    const ganz = wochenBalken(spannen.filter((e) => !e.zeit || e.bis > e.tag), tage[0]).filter((b) => b.spalte < tage.length);
    return <div className="mk-raster-zeit" style={{ "--mk-spalten": tage.length } as React.CSSProperties}>
      <div className="mk-rkopf"><span/>{tage.map((t) => <button type="button" key={t} className={`${t === heute ? "heute" : ""}${t === tag ? " gewaehlt" : ""}${d(t).getDay() === 0 ? " so" : ""}`} onClick={() => tagWaehlen(t)} data-mk-tag={t} aria-pressed={t === tag}>{WOCHENTAGE[(d(t).getDay() + 6) % 7]}<b>{Number(t.slice(8))}</b></button>)}</div>
      <div className="mk-rganz"><span className="mk-rlabel">ganzt.</span>{ganz.map((b) => <button type="button" key={b.e.id} className={`mk-balken${b.weiterLinks ? " weiter-l" : ""}${b.weiterRechts ? " weiter-r" : ""}${b.e.fertig ? " mk-fertig" : ""}${b.e.erkannt ? " mk-erkannt" : ""}`} style={{ gridColumn: `${b.spalte + 2} / span ${Math.min(b.laenge, tage.length - b.spalte)}`, gridRow: b.bahn + 1, background: b.e.farbe }} onClick={(ev) => zeigeEintrag(b.e, getippterTag(ev, tage[0], b.spalte, Math.min(b.laenge, tage.length - b.spalte)))} title={b.e.erkannt ? `${b.e.titel} – erkannt, bitte bestätigen` : b.e.titel} data-mk-balken={b.e.id}>{b.e.titel}</button>)}</div>
      <div className="mk-rkoerper"><div className="mk-stunden">{Array.from({ length: BIS - VON }, (_, i) => <span key={i}>{VON + i}</span>)}</div>
        {tage.map((t) => <div className="mk-spalte" key={t}>{t === heute && new Date().getHours() >= VON && new Date().getHours() < BIS && <i className="mk-jetzt" style={{ top: `${(new Date().getHours() * 60 + new Date().getMinutes() - VON * 60) / ((BIS - VON) * 60) * 100}%` }}/>}
          {spannen.filter((e) => e.zeit && e.tag === t && e.bis === e.tag).map((e) => { const a = minuten(e.zeit), z = e.endeZeit ? minuten(e.endeZeit) : a + 60; const oben = Math.max(0, (a - VON * 60) / ((BIS - VON) * 60) * 100), hoch = Math.max(4, (Math.min(z, BIS * 60) - Math.max(a, VON * 60)) / ((BIS - VON) * 60) * 100);
            return <button type="button" key={e.id} className={`mk-block${e.fertig ? " mk-fertig" : ""}${e.erkannt ? " mk-erkannt" : ""}`} style={{ top: `${Math.min(oben, 96)}%`, height: `${hoch}%`, background: e.farbe }} onClick={() => zeigeEintrag(e, t)} title={`${e.zeit} ${e.titel}`} data-mk-balken={e.id}><span>{e.titel}</span><small>{e.zeit}{e.endeZeit ? `–${e.endeZeit}` : ""}</small></button>; })}</div>)}</div>
    </div>; };
  const jahrAnsicht = () => { const j = Number(von.slice(0, 4)); return <div className="mk-jahr">{Array.from({ length: 12 }, (_, m) => { const erster = tagSchluessel(new Date(j, m, 1)), leer = (new Date(j, m, 1).getDay() + 6) % 7, n = new Date(j, m + 1, 0).getDate();
    return <button type="button" key={m} className="mk-jm" onClick={() => { setTag(erster); setAnsicht("monat"); }} data-mk-jahr-monat={erster}><b>{datumText(new Date(j, m, 1), { month: "short" })}</b><span className="mk-jraster">{Array.from({ length: leer }, (_, i) => <span key={`l${i}`}/>)}{Array.from({ length: n }, (_, i) => { const t = tagSchluessel(new Date(j, m, i + 1)); const e = spannen.find((x) => imRaum(x, t, t)); return <span key={t} className={`${t === heute ? "heute" : ""}${new Date(j, m, i + 1).getDay() === 0 ? " so" : ""}`}>{i + 1}{e && <i style={{ background: e.farbe }}/>}</span>; })}</span></button>; })}</div>; };
  const kalenderFlaeche = ansicht === "tag" ? raster([tag]) : ansicht === "woche" ? raster(Array.from({ length: 7 }, (_, i) => plusTage(von, i)))
    : ansicht === "jahr" ? jahrAnsicht() : wochenZeilen(von, bis, ansicht === "monat" ? Number(von.slice(5, 7)) - 1 : null);
  const zurueck = ansicht === "monat" ? "Voriger Monat" : "Zurück", weiter = ansicht === "monat" ? "Nächster Monat" : "Weiter";
  return <section ref={box} className={`card mein-kalender${voll ? " mk-voll" : ""}`} id="mein-kalender" data-mein-kalender data-klapp="kalender" data-mk-ansicht={ansicht}>
    <div className="card-heading"><div><span className="ui-heading-help"><h2><CalendarDays size={20}/> {ichName ? <>Kalender von <button type="button" className="text-link mk-ich" onClick={() => setWer(true)} title="Anderen Besitzer wählen" data-mk-ich>{ichName.split(" ")[0]}</button></> : "Mein Kalender"}</h2><InfoPopover label="Mein Kalender erklären" text={HILFE}/></span></div><span className="mk-kopf-knoepfe">
      <button type="button" className="button secondary" onClick={() => eingabeOeffnen("notiz")} title="Notiz sprechen oder schreiben" data-mk-notizen><NotebookPen size={16}/> Notizen</button>
      {/* Gerätetest 2.28.106 Fund 8: ⟳ oben neben „Notizen“ – Termine holen und mit dem Kalender abgleichen, sofort. */}
      <AktualisierenKnopf onLos={() => aktualisieren(true)} titel="Aktualisieren: Termine aus dem Kalender holen und abgleichen"/>
      <button type="button" className="button secondary" onClick={() => eingabeOeffnen("tagebuch")} title={letzterTagebuch ? `Tagebucheintrag sprechen oder schreiben – letzter Eintrag: ${letzterTagebuch}` : "Tagebucheintrag sprechen oder schreiben"} data-mk-tagebuch><BookOpen size={16}/> Tagebuch{letzterTagebuch && <small> · letzter Eintrag: {letzterTagebuch}</small>}</button>
      {doppelte.length > 0 && <button type="button" className="button secondary" onClick={() => setDoppelteAuf(true)} title="Doppelte Termine zusammenführen" data-mk-doppelte={doppelte.length}><Copy size={16}/> Doppelte ({doppelte.length})</button>}
      <GlockenSchalter records={records} relations={relations}/></span></div>
    <GlockenEinstellung/>
    {vaultHandle && <FamilieFrage handle={vaultHandle} s={familie} name={ichName || ""}/>}
    {(wer || (!ichName && personen.length > 0)) && <div className="mk-ich-wahl" data-mk-ich-wahl><strong>Wem gehört dieses Handy?</strong>
      <span className="mk-ich-liste">{personen.map((p) => <button type="button" key={p.id} className={`chip-knopf${p.id === ich ? " aktiv" : ""}`} onClick={() => { handyBesitzerSetzen(p.id); setWer(false); }} data-mk-ich-person={p.id}><i className="mk-farbe" style={{ background: personFarbe(personen.map((x) => x.id), p.id) }}/>{p.name}</button>)}</span>
      {wer && <button type="button" className="text-link" onClick={() => setWer(false)}>Abbrechen</button>}</div>}
    <div className={`mk-monat${leisteZu ? " mk-leiste-zu" : ""}`}>
      <nav className="mk-ansichten" aria-label="Ansicht wählen" data-mk-ansichten hidden={leisteZu}>{ANSICHTEN.map((a) => <button type="button" key={a.id} className={a.id === ansicht ? "an" : ""} aria-pressed={a.id === ansicht} onClick={() => setAnsicht(a.id)} title={a.wort} data-mk-ansicht-knopf={a.id}><i className="mk-kasten" aria-hidden="true"/><span className="mk-wort">{a.wort}</span><span className="mk-kurz">{a.kurz}</span></button>)}
        <button type="button" className="mk-neu-knopf" onClick={() => setNeu(true)} disabled={!vaultHandle} data-mk-neu-leiste><Plus size={16}/><span>Termin</span></button></nav>
      <div className="mk-flaeche">
        <div className="mk-kopf"><button type="button" className="mk-leiste-pfeil" onClick={leisteUmschalten} aria-expanded={!leisteZu} aria-label={leisteZu ? "Ansichten zeigen" : "Ansichten einklappen"} title={leisteZu ? "Ansichten zeigen" : "Ansichten einklappen"} data-mk-leiste-pfeil>{leisteZu ? <ChevronsRight size={16}/> : <ChevronsLeft size={16}/>}</button><button type="button" className="icon-button" onClick={() => setTag(schritt(ansicht, bezug, -1))} aria-label={zurueck}><ChevronLeft size={18}/></button><strong data-mk-monat>{titelText}</strong>
          <button type="button" className="button secondary mk-heute" onClick={() => setTag(heute)} data-mk-heute>Heute</button>
          <button type="button" className="icon-button" onClick={() => setTag(schritt(ansicht, bezug, 1))} aria-label={weiter}><ChevronRight size={18}/></button>
          <button type="button" className="icon-button" onClick={() => setVoll(!voll)} aria-label={voll ? "Vollbild verlassen" : "Vollbild"} title={voll ? "Vollbild verlassen" : "Vollbild"} data-mk-voll>{voll ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}</button></div>
        {kalenderFlaeche}
      </div>
    </div>
    <div className="mk-tagesliste">
      <div className="mk-tag-kopf"><strong data-mk-liste-titel>{alleZeigen ? "Alle offenen" : zeigtTag && nurTag ? datumText(new Date(`${nurTag}T00:00`), { weekday: "long", day: "2-digit", month: "long" }) : ansicht === "tag" ? tagName : "In diesem Zeitraum"}</strong>
        <span className="mk-umfang" role="group" aria-label="Welche Einträge">{nurTag && <button type="button" className={`chip-knopf${zeigtTag ? " aktiv" : ""}`} aria-pressed={zeigtTag} onClick={() => { setAlleZeigen(false); setTagListe(true); }} title={`Nur den ${kurzTag(nurTag)} zeigen`} data-mk-umfang="tag">Tag ({amTag.length})</button>}<button type="button" className={`chip-knopf${!alleZeigen && !zeigtTag ? " aktiv" : ""}`} aria-pressed={!alleZeigen && !zeigtTag} onClick={() => { setAlleZeigen(false); setTagListe(false); }} data-mk-umfang="zeitraum">{ansicht === "tag" ? "Tag" : "Zeitraum"} ({imZeitraum.length})</button><button type="button" className={`chip-knopf${alleZeigen ? " aktiv" : ""}`} aria-pressed={alleZeigen} onClick={() => setAlleZeigen(true)} data-mk-umfang="alle">Alle offenen ({spannen.length})</button></span><button type="button" className="button secondary" onClick={() => setNeu(true)} disabled={!vaultHandle} data-mk-neu><Plus size={16}/> Eintrag</button></div>
      {erledigt && <p className="erledigt-meldung" role="status" data-mk-erledigt-meldung><Check size={16}/><span><strong>Erledigt:</strong> <FlachText text={erledigt.titel}/></span><button type="button" className="button secondary" disabled={busy} onClick={() => void status(erledigt.id, erledigt.titel, "offen")} data-mk-rueckgaengig>Rückgängig</button></p>}
      {neu && vaultHandle && <NeuerEintrag tag={tag} vaultHandle={vaultHandle} records={records} relations={relations} ich={ichName ? ich : null} personen={personen} gruppe={familie} onZu={() => setNeu(false)} onGespeichert={async (t) => { await onRefresh(); onNotice({ kind: "success", text: t }); }}/>}
      {liste.length ? <div className="mk-liste-huelle"><ul ref={listeRef} className="mk-liste mk-zeitraum" data-mk-liste={alleZeigen ? "alle" : zeigtTag ? "tag" : "zeitraum"} style={voll ? undefined : { maxHeight: gezogen || grund }} data-mk-liste-hoehe={voll ? "voll" : gezogen ? "gezogen" : "frei"}>{mitSchluessel(liste).map(([e, k]) => zeile(e, k))}</ul>
        {!voll && <span className="mk-griff" role="separator" aria-orientation="horizontal" aria-label="Liste höher oder niedriger ziehen" title="Ziehen: Liste höher oder niedriger · Doppeltipp: wieder automatisch" onPointerDown={griffZiehen} onDoubleClick={() => { setGezogen(null); listeHoeheMerken(null); }} data-mk-griff><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 4 4 14M14 8.5 8.5 14M14 13 13 14"/></svg></span>}</div>
        : !neu && <p className="muted">{alleZeigen ? "Nichts offen." : zeigtTag || ansicht === "tag" ? "Nichts an diesem Tag." : "Nichts in diesem Zeitraum."}</p>}
      {!alleZeigen && ueberfaellig.length > 0 && <details className="mk-kommend mk-ueberfaellig" data-mk-ueberfaellig><summary>Überfällig ({ueberfaellig.length})</summary><ul className="mk-liste">{mitSchluessel(ueberfaellig).map(([e, k]) => zeile(e, k))}</ul></details>}
    </div>
    {doppelteAuf && vaultHandle && <DoppelteTermine vaultHandle={vaultHandle} records={records} onZu={() => setDoppelteAuf(false)} onFertig={async (t) => { await onRefresh(); setDoppelteAuf(false); onNotice({ kind: "success", text: t }); }}/>}
    {bearbeitet && vaultHandle && <TerminBearbeiten record={bearbeitet} vaultHandle={vaultHandle} onZu={() => setBearbeiten(null)} onGespeichert={async (t) => { await onRefresh(); onNotice({ kind: "success", text: t }); }}/>}
  </section>;
}
const d = (t: string) => new Date(`${t}T12:00`);
/** React-Schlüssel je Zeile eindeutig, auch wenn (aus altem Stand) zwei Einträge dieselbe Kennung tragen (A3d). */
const mitSchluessel = (liste: Eintrag[]): Array<[Eintrag, string]> => { const n = new Map<string, number>(); return liste.map((e) => { const k = n.get(e.record.id) || 0; n.set(e.record.id, k + 1); return [e, k ? `${e.record.id}#${k}` : e.record.id]; }); };
/** Welcher Tag eines Balkens angetippt wurde (Balken über mehrere Tage). */
const getippterTag = (ev: React.MouseEvent<HTMLElement>, erster: string, spalte: number, laenge: number) => {
  const r = ev.currentTarget.getBoundingClientRect(); if (!r.width || laenge <= 1 || !ev.clientX) return plusTage(erster, spalte);
  return plusTage(erster, spalte + Math.min(laenge - 1, Math.max(0, Math.floor((ev.clientX - r.left) / r.width * laenge))));
};

function NeuerEintrag({ tag, vaultHandle, records, relations, ich, personen, gruppe, onZu, onGespeichert }: { tag: string; vaultHandle: FileSystemDirectoryHandle; records: FamilyRecordUnion[]; relations: FamilyRelation[]; ich: string | null; personen: Array<{ id: string; name: string }>; /** Familientermine, wie der Kalender sie zeigt */ gruppe: FamilieStand | null; onZu: () => void; onGespeichert: (t: string) => Promise<void> }) {
  const [vorlaeufig, setVorlaeufig] = useState(false);
  const [privat, setPrivat] = useState(false), /** Fach der Familiengruppe, leer = kein Haken */ [familie, setFamilie] = useState("");
  const [mit, setMit] = useState<string[]>([]);
  const wer = [...(ich ? [ich] : []), ...mit];
  const kalender = useKalenderEinst();
  const [titel, setTitel] = useState("");
  const [zeit, setZeit] = useState("");
  const [bisT, setBisT] = useState("");
  const [ende, setEnde] = useState("");
  const [farbe, setFarbe] = useState<string | null>(null);
  const [wahl, setWahl] = useState<ErinnerungsWahl[]>(["15m"]);
  const neuWann = { tag, zeit, bisTag: bisT > tag ? bisT : null, endeZeit: ende || null }, kollision = zeit ? ueberschneidungen(records, relations, { ...neuWann, personen: wer }) : [];
  const kollisionGruppe = zeit ? gruppenUeberschneidungen(gruppe, records, relations, neuWann, kollision, ich, (p) => personen.find((x) => x.id === p)?.name || "") : [];
  /** Privates eines anderen steht nirgends mit Titel, auch hier nicht (bis 2.28.169 stand er in der Warnung). */
  const schonWas = (titel: string | null, um: string) => `hat da schon ${titel === null ? "etwas vor" : `„${titel}“`} (${um}).`;
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  const speichern = async () => {
    if (!titel.trim()) return setFehler("Bitte eintragen, woran erinnert werden soll.");
    setBusy(true); setFehler("");
    try {
      const neu = await createLocalScheduleBundle(vaultHandle, { recordType: "task", title: titel.trim(), dueAt: tag, dueTime: zeit || null, bisTag: bisT > tag ? bisT : null, endeZeit: ende || null, farbe, erinnerungen: wahl, kalenderEintragen: privat ? false : kalender ? true : undefined, source: "Mein Kalender", references: [],
        familie: { fuer: wer, von: ich || undefined, vorlaeufig, privat, ...(familie && !privat ? { familie: { frei: true, fach: familie } } : {}) } });
      if (familie && !privat) await familieGetippt(vaultHandle, uidVon("records", neu.schedule));
      glockeEinschalten();
      await onGespeichert(`Eingetragen: ${titel.trim()} – ${datumText(new Date(`${tag}T00:00`), { weekday: "short", day: "2-digit", month: "2-digit" })}${zeit ? `, ${zeit} Uhr` : ""}${kalender ? ` · ${kalenderZiel(kalender)}` : ""}.`);
      onZu();
    } catch (g) { setFehler(g instanceof Error ? g.message : String(g)); } finally { setBusy(false); }
  };
  return <div className="mk-neu" data-mk-formular>
    <label><span>Woran erinnern</span><VoiceInput value={titel} onValueChange={setTitel} speechLabel="Eintrag" placeholder="z. B. Arzt anrufen" data-mk-titel/></label>
    <div className="mk-von-bis"><label><span>Von {kurzTag(tag)}, Uhrzeit</span><DatumFeld art="time" value={zeit} onChange={(e) => setZeit(e.target.value)} data-mk-uhr/></label><label><span>Bis Uhrzeit</span><DatumFeld art="time" value={ende} onChange={(e) => setEnde(e.target.value)} data-mk-ende/></label>
      <label><span>Bis Tag (mehrere Tage)</span><DatumFeld value={bisT} min={plusTage(tag, 1)} onChange={(e) => setBisT(e.target.value)} data-mk-bis/></label></div>
    <FarbWahl wert={farbe} onChange={(f) => setFarbe(f === farbe ? null : f)}/>
    <ErinnerungsChips wert={wahl} onChange={setWahl} schnell={[...KURZ_ERINNERUNGEN, "1d"]} name="Erinnern"/>
    <span className="mk-wahl" role="group" aria-label="Fest oder vorläufig"><button type="button" className={`chip-knopf${!vorlaeufig ? " aktiv" : ""}`} aria-pressed={!vorlaeufig} onClick={() => setVorlaeufig(false)} data-mk-fest>fest</button><button type="button" className={`chip-knopf${vorlaeufig ? " aktiv" : ""}`} aria-pressed={vorlaeufig} onClick={() => setVorlaeufig(true)} data-mk-vorlaeufig>vorläufig</button><label className="mk-privat"><input type="checkbox" checked={privat} onChange={(e) => setPrivat(e.target.checked)} data-mk-privat/> privat</label></span>
    {!privat && <FamilieHaken handle={vaultHandle} records={records} fach={familie} setFach={setFamilie} name={personen.find((p) => p.id === ich)?.name || ""}/>}
    {personen.filter((p) => p.id !== ich).length > 0 && <span className="mk-wahl" role="group" aria-label="Für wen noch"><small>Für wen noch</small>{personen.filter((p) => p.id !== ich).map((p) => { const an = mit.includes(p.id); return <button type="button" key={p.id} className={`chip-knopf${an ? " aktiv" : ""}`} aria-pressed={an} onClick={() => setMit(an ? mit.filter((x) => x !== p.id) : [...mit, p.id])} data-mk-mit={p.id}><i className="mk-farbe" style={{ background: personFarbe(personen.map((x) => x.id), p.id) }}/>{p.name.split(" ")[0]}</button>; })}</span>}
    {kollision.map((k) => <p className="mk-warnung" role="status" key={k.record.id + k.person} data-mk-warnung>{personen.find((p) => p.id === k.person)?.name.split(" ")[0] || "Jemand"} {schonWas(nurBelegt(k.record, relations, ich) && !(globalThis as { __belegtTitelAlt?: boolean }).__belegtTitelAlt /* nur Gegenprobe */ ? null : String((k.record.data as { title?: string }).title || ""), k.wann)}</p>)}
    {kollisionGruppe.map((k) => <p className="mk-warnung" role="status" key={k.uid} data-mk-warnung="familie">{k.wer === null ? `Du hast da schon „${k.titel}“ (${k.wann}).` : `${k.wer} ${schonWas(k.titel, k.wann)}`}</p>)}
    <small className="muted">{privat ? "Privat: bleibt in der App, die anderen sehen nur „belegt“" : kalender ? `Geht auch in: ${kalenderZiel(kalender)}` : "Nur in der App (kein Kalender verbunden)"}</small>
    {fehler && <p className="form-error" role="alert">{fehler}</p>}
    <div className="button-row"><button type="button" className="button secondary" onClick={onZu} disabled={busy}><X size={16}/> Abbrechen</button><button type="button" className="button primary" onClick={() => void speichern()} disabled={busy || !titel.trim()} data-mk-speichern>{busy ? "Wird gespeichert …" : "Eintragen"}</button></div>
  </div>;
}

