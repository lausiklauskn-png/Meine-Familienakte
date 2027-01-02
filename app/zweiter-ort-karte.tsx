/** 2.28.65 (Startbrief 11.11.2026): Karte „Auto-Backup“ auf der Sicherheitsseite.
 *  Gestaltung nach Klaus: je Entscheidung ein Block mit Überschrift, Zustand in einer Zeile und nur seinen Knöpfen,
 *  Wahlen als getrennte Felder, höchstens ein Hauptknopf je Block, Seltenes hinter „Mehr“, Erklärungen hinter dem „?“.
 *  Am Handy untereinander, am PC nebeneinander (CSS .entscheid-bloecke). */
import { Weglegen } from "./weglegen";
import { ampelMitGeraeten } from "../lib/sicherung-geraete";
import { dortJetzt } from "./sicherung-geraete";
import { DORT_NEU } from "./server-abgleich";
import { arbeitDienst } from "./arbeit-dienst";
import { sperrKnopf } from "./gesperrt";
import { AKTE_NEU_OEFFNEN, speicherFehler } from "../lib/speicher-fehler";
import { Fortschritt } from "./fortschritt";
import { PasswortZeigen } from "./ui-controls";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FolderSync, HardDrive, RefreshCw, ShieldCheck, TriangleAlert, X } from "lucide-react";
import { PASSWORT_MINDESTLAENGE, passwortPruefen } from "../lib/sicherung-krypto";
import { ABSTAENDE, HAND_ERINNERN_TAGE, VIELE_NEU, abstandVon, inDerZukunft, naechsteAb, type Abstand, ANGEHALTEN_SATZ, angehalten, GLEICHER_SPEICHER, fehlschlagText, gleicherDatentraeger, ausgefallenSatz, fehlenSatz, sicherungsAmpel, ruhigGenug, zugriffFehlt, zugriffSatz, type Ampel } from "../lib/zweiter-ort";
import { proTresor, proTresorVerfuegbar } from "./pro-tresor";
import { gemerkteLaufwerke } from "./laufwerk";
import { paketPartnerAlle } from "./paket";
import { abgleichZeigenErzwungen } from "./laufwerk-karte";
import { hierZumZiel } from "./sprung";
import { getVaultSummary } from "./local-vault";
import { ServerAbgleich } from "./server-abgleich-karte";
import { androidFensterOffen } from "../lib/android-schritt";
import { InfoPopover } from "./ui-controls";
import { NotfallblattDialog } from "./sicherung-dialoge";
import { abstandSetzen, SICHERUNG_FAELLIG, halbeKopienAufraeumen, sicherungPausiert, sicherungUnterbrochen, BackupImBackup, GleicherSpeicher, geraetKann, istBackupOrdner, umziehbar, zweiterOrtUmziehen, notfallNeu, modusAendern, ortOeffnen, ortWaehlen, zweiterOrtBeenden, zweiterOrtEinrichten, zweiterOrtLesen, zweiterOrtLesenGeprueft, vorhandeneEinrichtung, type VorhandeneEinrichtung, zweiterOrtSichern, geraeteKopienBytes, standSeitSicherung, zurueckgelegtLesen, zielName, type LaufErgebnis, type LaufStand, type Modus, type ZweiterOrt } from "./zweiter-ort";
import { BACKUP_ORDNER } from "../lib/backup-ordner";
import { datentraegerLaden, Ort, useDatentraeger } from "./datentraeger";
import { demoActive } from "../lib/demo-workspace";

type Notice = { kind: "success" | "error" | "info"; text: string; laeuft?: boolean; issue?: string; knopf?: { text: string; ereignis: string } } | null;

/** Klaus 04.12.2026 (Tablet: „Oh Mann, wie sollen andere drauf kommen?“; Brief „Sicherung einfach“): eine rote Meldung ist EINE Meldung mit
 *  „Beheben“; der Knopf springt auf die Karte, hebt genau den nächsten Knopf hervor und schreibt daneben, was zu tun ist.
 *  Neue Meldungen derselben Art ersetzen die alte (issue). Ein nicht eingesteckter Speicher ist nur ein ruhiger Hinweis. */
export const ORT_NEU_WAEHLEN = "familienakte:zweiter-ort-neu-waehlen";
export const SICHERUNG_BEHEBEN = ORT_NEU_WAEHLEN;
const ORT_NEU_JETZT = "familienakte:zweiter-ort-neu-jetzt";
const MELDUNG = "auto-backup";
let behebenWartend = false;
/** Merkt „Beheben“ für die Karte vor (sie zeigt beim Aufbau den nächsten Knopf) und sagt einer schon offenen Karte Bescheid. */
export function zweiterOrtNeuAnfordern() { behebenWartend = true; window.dispatchEvent(new Event(ORT_NEU_JETZT)); }
export const WOHIN = "Neuer Ort: ein anderer Datenträger als der Pro-Tresor – USB-Stick oder Tabletspeicher, keine Cloud.";
const BEHEBEN_SATZ: Record<Ampel["ziel"], string> = {
  fehlen: "Diese Dateien liegen nicht mehr heil im Ordner der Akte, darum fehlen sie auch in der neuen Sicherung. Vielleicht stecken sie noch in einer älteren: „Sicherung einlesen“ und genau diesen Ordner wählen – sie kommen zurück. Bitte keine Sicherung von Hand löschen.",
  tresor: "Erst „Pro-Tresor entsperren“ tippen, dann „Jetzt sichern“. Den Speicher für die Sicherung musst du nicht neu wählen.",
  jetzt: "Speicher einstecken und „Jetzt sichern“ tippen – oder einen anderen Speicher wählen (USB, Festplatte, Tabletspeicher – nicht die Karte der Akte, keine Cloud).",
  anderer: "„Anderen Speicher wählen“ tippen: USB-Stick, Festplatte oder Tabletspeicher – nicht die Karte der Akte, keine Cloud.",
  waehlen: "„Speicher wählen“ tippen: USB-Stick, Festplatte oder Tabletspeicher – nicht die Karte der Akte, keine Cloud.",
};
export function fehlerMeldung(r: LaufErgebnis, name: string): Notice {
  if (r.zweit.ok && r.zweit.fehlen) return { kind: "error", issue: MELDUNG, knopf: { text: "Beheben", ereignis: SICHERUNG_BEHEBEN }, text: `Gesichert, aber ${fehlenSatz(r.zweit.fehlenNamen || [], r.zweit.fehlen)} Ältere Sicherungen bleiben darum liegen.` };
  // Brief 2026-12-08 Punkt 10: die Meldung nennt den Grund (nicht erreichbar, Freigabe, gleicher Datenträger, Schreibfehler …).
  if (r.zweit.ausgefallen) return { kind: "error", issue: MELDUNG, knopf: { text: "Beheben", ereignis: SICHERUNG_BEHEBEN }, text: ausgefallenSatz(name, r.zweit.weiter) };
  if (angehalten(r.zweit.grund)) return { kind: "info", issue: MELDUNG, text: ANGEHALTEN_SATZ };
  if (r.zweit.quelle) return { kind: r.zweit.quelle === "sonst" ? "error" : "info", issue: MELDUNG, text: r.zweit.grund! }; // liegt am Tresor, nicht am Speicher: kein „Beheben“, das zu einem anderen Speicher führt
  const was = fehlschlagText(r.zweit);
  if (zugriffFehlt(r.zweit.grund)) return { kind: "error", issue: MELDUNG, knopf: { text: "Beheben", ereignis: SICHERUNG_BEHEBEN }, text: zugriffSatz(name) };
  return { kind: "error", issue: MELDUNG, knopf: { text: "Beheben", ereignis: SICHERUNG_BEHEBEN }, text: `Sicherung nach „${name}“ ${was}. ${WOHIN}` };
}
const ampelMeldung = (a: Ampel): Notice => ({ kind: "error", issue: MELDUNG, knopf: { text: "Beheben", ereignis: SICHERUNG_BEHEBEN }, text: a.satz });
export async function sicherungAmpelLesen(z?: ZweiterOrt | null, akte?: FileSystemDirectoryHandle | null): Promise<Ampel> {
  const w = z === undefined ? await zweiterOrtLesen() : z; await datentraegerLaden();
  return ampelMitGeraeten(sicherungsAmpel({ eingerichtet: Boolean(w), name: w ? zielName(w) : undefined, letzte: w?.letzte || null, letzteGelungen: w?.letzteGelungen || null, angelegt: w?.angelegt, geraetOk: w?.geraet?.letzte?.ok && !w.geraet.letzte.fehlen ? w.geraet.letzte.zeit : null, zurueckgelegt: zurueckgelegtLesen(), unterbrochen: Boolean(w) && await sicherungUnterbrochen(), pausiert: Boolean(w) && sicherungPausiert(), abstand: abstandVon(w), stand: w && akte ? await standSeitSicherung(w, akte) : null, jetzt: Date.now() }), dortJetzt(), akte ? await getVaultSummary(akte).then((s) => s.updatedAt || null).catch(() => null) : null);
}

export const ZWEITER_ORT_HILFE = {
  wo: "Wozu ein zweiter Ort?\n• **Mehrere Geräte?** Gleichst du die Briefe ab, genügt es, wenn EIN Gerät sichert; die anderen zeigen dann nur, wo und wann. Der Abgleich allein ist kein Backup: Auch ein Fehler wandert mit.\n• Geht das Gerät verloren oder kaputt, liegt die Akte noch dort – z. B. im OneDrive-Ordner am PC, auf einem USB-Stick, der SD-Karte oder einem Netzordner.\n• Die App sichert von selbst, wenn sich etwas geändert hat, so oft wie du es unter „Von selbst sichern“ wählst (ab Werk alle 3 Tage): sobald du sie verlässt, im Hintergrund – oder nach zehn Minuten Ruhe. Beim Öffnen beginnt nichts. Wischst du die App ganz weg, bricht die Sicherung ab und beginnt später neu; die alte bleibt heil. Mit „Jetzt sichern“ geht es sofort.\n• **Was passiert mit älteren Sicherungen?** Am zweiten Ort bleibt genau eine (die neueste), auf dem Gerät auch. Ist dort zu wenig Platz, entfällt die Kopie auf dem Gerät. Die neue wird erst ganz geschrieben und geprüft (Länge, SHA-256), dann wird die alte entfernt. Bricht etwas ab, bleibt die alte heil, und eine verschlüsselte Sicherung macht beim nächsten Mal dort weiter, wo sie stehen blieb. Fehlt eine Datei deiner Akte, sagt die Karte das, und ältere Sicherungen bleiben liegen.\n• Entfernt werden nur Sicherungen, die die App selbst angelegt hat (Kennungsdatei „Zweiter_Ort.json“), nie fremde Dateien.\n• OneDrive hebt frühere Fassungen einer Datei selbst eine Zeit lang auf.\n• **Im Notfall an jedem PC:** App installieren (liegt bei Android als Datei daneben), „Sicherung einlesen“, Passwort oder Notfallblatt.",
  art: "Verschlüsselt oder lesbar?\n• **Verschlüsselt (empfohlen):** nur mit Passwort oder Notfallblatt lesbar. Richtig für Cloud-Ordner und Sticks, die mitgehen.\n• **Lesbar:** jeder, der den Ordner hat, kann alle Unterlagen öffnen – auch ohne die App. Nur für einen Speicher, der zu Hause bleibt.\n• Das Passwort wird nirgends gespeichert. Dieses Gerät merkt sich nur den Schlüssel, damit es von selbst sichern kann.\n• Notfallblatt ausdrucken und getrennt vom Gerät zu den Papieren legen.",
  abstand: `Wie oft sichert die App von selbst?\n• Nur, wenn sich seit der letzten Sicherung etwas geändert hat, und nicht beim Öffnen, sondern wenn du die App verlässt.\n• Kommen ${VIELE_NEU} oder mehr Unterlagen neu dazu, sichert sie gleich und wartet nicht auf den Abstand.\n• Hat eine Sicherung nicht geklappt, versucht sie es spätestens am nächsten Tag wieder.\n• Zu lange keine Sicherung? Rot wird es ${[...new Set(ABSTAENDE.filter((a) => a.rot).map((a) => a.rot))].map((t) => `nach ${t} Tagen (${ABSTAENDE.filter((a) => a.rot === t).map((a) => a.text).join(", ")})`).join(", ")}.\n• **Nur von Hand:** Die App beginnt nie von selbst. Hast du etwas geändert und ${HAND_ERINNERN_TAGE} Tage nicht gesichert, erinnert sie ruhig daran.\n• „Jetzt sichern“ geht immer.`,
  modus: "Nur sichern oder synchron halten?\n• **Nur sichern:** eine Sicherung zum Zurückholen. Andere Geräte ändern daran nichts.\n• **Synchron halten:** zusätzlich die gemeinsame Festplatte im selben Ordner – andere Geräte mit demselben Passwort gleichen darüber ab, in beide Richtungen, verschlüsselt. Bei Unterschieden fragt die App.\n• Die Sicherung läuft in beiden Fällen mit, damit ein Fehler im Abgleich nie alles mitreißt.",
};

const gross = (b: number) => b >= 1e9 ? `${(b / 1e9).toLocaleString("de-DE", { maximumFractionDigits: 1 })} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;
const uhr = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const zeit = (iso?: string | null) => { if (!iso) return "–"; const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" }); };

export function ergebnisText(r: LaufErgebnis, name: string) {
  const teile: string[] = [];
  teile.push(r.zweit.ok && r.zweit.unveraendert ? `✓ Auf „${name}“ liegt schon die Sicherung vom jetzigen Stand${r.zweit.dateien ? `, ${r.zweit.dateien} ${r.zweit.dateien === 1 ? "Datei" : "Dateien"} geprüft` : ""}.` : r.zweit.ok ? `✓ gesichert ${uhr(new Date().toISOString())}${r.zweit.dateien ? `, ${r.zweit.dateien} ${r.zweit.dateien === 1 ? "Datei" : "Dateien"} geprüft` : ""} – „${name}“${r.zweit.entfernt ? `, ${r.zweit.entfernt} ältere entfernt` : ""}.` : `Zweiter Ort: ${r.zweit.grund}`);
  teile.push(r.geraet.unveraendert ? "Auf dem Gerät: schon aktuell." : r.geraet.ok ? "Auf dem Gerät: neu geschrieben und geprüft." : r.geraet.ausgelassen ? r.geraet.grund! : `Auf dem Gerät: ${r.geraet.grund}`);
  return teile.join(" ");
}

/** Läuft im Hintergrund der ganzen App. 2.28.152 (Klaus 30.12.2026: „nicht wenn ich sie öffne und arbeiten will, sondern wenn ich sie schließe“): gesichert wird beim Verlassen der App,
 *  sonst nach zehn Minuten ohne Eingabe in der offenen App – oder wenn ein vorher fehlender Speicher eingesteckt wird. Beim Öffnen und Zurückkommen beginnt nichts; ein laufender Lauf geht weiter. */
export function useZweiterOrtAuto(akte: FileSystemDirectoryHandle | null, appVersion: string, onNotice: (n: Notice) => void, ohne?: () => Promise<ReadonlySet<string> | undefined>) {
  const cb = useRef({ onNotice, ohne }); cb.current = { onNotice, ohne };
  useEffect(() => {
    if (!akte || demoActive()) return;
    let lebt = true, rotGemeldet = false;
    const lauf = async (nurSehen = false) => {
      if (!lebt) return;
      try {
        const z = await zweiterOrtLesen(); if (!z) return;
        const r = nurSehen ? null : await zweiterOrtSichern(akte, appVersion, { auto: true, ohne: await cb.current.ohne?.() });
        if (!lebt) return;
        const a = await sicherungAmpelLesen(undefined, akte);
        if (a.stufe === "rot") { if (r || !rotGemeldet) cb.current.onNotice(ampelMeldung(a)); rotGemeldet = true; return; }
        rotGemeldet = false;
        if (r) cb.current.onNotice(r.zweit.ok && r.zweit.fehlen ? fehlerMeldung(r, zielName(z)) : r.zweit.ok ? { kind: "info", issue: MELDUNG, text: `Selbsttätige Sicherung: ${ergebnisText(r, zielName(z))}` } : { kind: "info", issue: MELDUNG, text: a.satz });
      } catch (e) { console.warn("Zweiter Ort", e); if (lebt) cb.current.onNotice({ kind: "error", issue: MELDUNG, knopf: { text: "Beheben", ereignis: SICHERUNG_BEHEBEN }, text: `Auto-Backup ging nicht: ${e instanceof Error ? e.message : String(e)}` }); }
    };
    const beimOeffnen = Boolean((globalThis as { __beimOeffnenAlt?: boolean }).__beimOeffnenAlt); // Schalter nur für die Gegenprobe: Beginn wie bis 2.28.151
    const start = window.setTimeout(() => { void halbeKopienAufraeumen().catch(() => undefined); void lauf(!beimOeffnen); }, 20000);
    let eingabe = Date.now(), ruheGesehen = 0, fehlte = false;
    const beruehrt = () => { eingabe = Date.now(); };
    const minute = window.setInterval(() => void (async () => {
      if (!lebt || document.visibilityState !== "visible") return;
      const z = await zweiterOrtLesen(); if (!z) return;
      // steckte der Datenträger in dieser Sitzung nicht und ist jetzt da, wurde er eben eingesteckt: gleich sichern. War er beim Öffnen schon da, wartet es bis zum Verlassen.
      if (z.letzte && !z.letzte.ok && z.letzte.nichtErreichbar) { const da = Boolean(await ortOeffnen(z, false).catch(() => null)); if (da && fehlte) { fehlte = false; await lauf(); return; } fehlte = !da; } else fehlte = false;
      if (ruhigGenug(eingabe, Date.now()) && ruhigGenug(ruheGesehen, Date.now())) { ruheGesehen = Date.now(); await lauf(); }
    })().catch(() => undefined), 60 * 1000);
    const sicht = () => { if (document.visibilityState === "visible") { beruehrt(); if (beimOeffnen) void lauf(); return; } if (!androidFensterOffen()) void lauf(); };
    const faellig = () => void lauf(); window.addEventListener(SICHERUNG_FAELLIG, faellig);
    document.addEventListener("visibilitychange", sicht);
    const EINGABEN = ["pointerdown", "keydown", "wheel", "touchmove"] as const; for (const e of EINGABEN) window.addEventListener(e, beruehrt, { passive: true, capture: true });
    return () => { lebt = false; window.removeEventListener(SICHERUNG_FAELLIG, faellig); window.clearTimeout(start); window.clearInterval(minute); document.removeEventListener("visibilitychange", sicht); for (const e of EINGABEN) window.removeEventListener(e, beruehrt, { capture: true }); };
  }, [akte, appVersion]);
}

function Wahl<T extends string>({ name, wert, optionen, onWahl, gesperrt }: { name: string; wert: T; optionen: Array<{ wert: T; titel: string; satz: string; icon: React.ReactNode }>; onWahl: (w: T) => void; gesperrt?: boolean }) {
  return <div className="sicherung-arten wahl-felder" role="radiogroup">{optionen.map((o) =>
    <label key={o.wert} className={`sicherung-art${wert === o.wert ? " gewaehlt" : ""}`} data-wahl={`${name}-${o.wert}`}>
      <input type="radio" name={name} checked={wert === o.wert} disabled={gesperrt} onChange={() => onWahl(o.wert)}/>{o.icon}<span><strong>{o.titel}</strong><small>{o.satz}</small></span>
    </label>)}</div>;
}

/** 2.28.152: immer zu, wenn die Seite aufgeht (Klaus: „in der Privatakte ist es besser gelöst“) – gemerkt wird nichts mehr. Der Eintrag ist nur für Proben, die mit den Knöpfen darin arbeiten. */
export const mehrOffenAbWerk = () => { try { return localStorage.getItem("probe-mehr-offen") === "1"; } catch { return false; } };
/** „Mehr Möglichkeiten“: ein zugeklappter Bereich unter der Karte. */
export function MehrMoeglichkeiten({ children }: { children: ReactNode }) {
  const [offen, setOffen] = useState(mehrOffenAbWerk);
  return <details className="card mehr-moeglichkeiten" data-mehr-moeglichkeiten open={offen} onToggle={(e) => setOffen((e.currentTarget as HTMLDetailsElement).open)}>
    <summary><strong>Mehr Möglichkeiten</strong> <small>Zurückholen, testen, mehrere Geräte, Export, Tresor</small></summary>
    <div className="mehr-moeglichkeiten-inhalt">{children}</div>
  </details>;
}

/** Sicherung einfach (Klaus 04.12.2026): EINE Karte „Deine Akte ist sicher“ – Ampel, „Hier arbeitest du“, „Hierhin wird gesichert“,
 *  zwei Knöpfe. Verschlüsselt und „Nur sichern“ sind fest; „Lesbar“ und „Synchron halten“ (erst ab zwei Geräten) stehen unter „Mehr Möglichkeiten“. */
export function ZweiterOrtKarte({ akte, appVersion, busy, onBusy, onNotice, onDrucken, ohne, hier = "", mehr = null }: {
  akte: FileSystemDirectoryHandle | null; appVersion: string; busy: boolean; onBusy: (b: boolean) => void; onNotice: (n: Notice) => void; onDrucken: () => void;
  ohne?: () => Promise<ReadonlySet<string> | undefined>;
  /** Wo die Akte liegt (Anzeige, falls kein Pro-Tresor) und was unter „Mehr Möglichkeiten“ steht. */
  hier?: string; mehr?: ReactNode;
}) {
  const [z, setZ] = useState<ZweiterOrt | null>(null);
  const [ampel, setAmpel] = useState<Ampel | null>(null);
  const [geladen, setGeladen] = useState(false);
  const [art, setArt] = useState<"verschluesselt" | "lesbar">("verschluesselt");
  const [modus, setModus] = useState<Modus>("sichern");
  const [pw, setPw] = useState<{ zweck: "einrichten" | "synchron" | "notfall"; handle?: FileSystemDirectoryHandle; vorhanden?: VorhandeneEinrichtung } | null>(null);
  const [notfall, setNotfall] = useState<{ notfall: string; ordner: string; erstellt: string; neu?: ZweiterOrt } | null>(null);
  const [arbeitsort, setArbeitsort] = useState(""), [arbeitsortDa, setArbeitsortDa] = useState(false);
  const [mehrereGeraete, setMehrereGeraete] = useState(false);
  const [beheben, setBeheben] = useState<string | null>(null);
  // 2.28.115 Block H (Klaus 10.12.): während der Sicherung zeigte die Karte zugleich „sicher“, „noch keine Sicherung“ und „nicht gelungen“ –
  // jetzt nur „Sicherung läuft …“; „Deine Akte ist sicher“ erst, wenn am gewählten Ort wirklich eine liegt.
  const [laeuft, setLaeuft] = useState(false);
  const [lauf, setLauf] = useState<LaufStand | null>(null), [fehlt, setFehlt] = useState(""), [kopien, setKopien] = useState<number | null>(null);
  const akteRef = useRef(akte); akteRef.current = akte;
  useDatentraeger();
  // Pro-Tresor gesperrt: kurzer Satz, Sprung zum Knopf „Pro-Tresor entsperren“ (hervorgehoben); verschwindet von selbst nach dem Entsperren.
  const [tresorZu, setTresorZu] = useState(false);
  const gesprungen = useRef(false);
  useEffect(() => {
    if (!proTresorVerfuegbar()) return; let lebt = true;
    let zuletzt: boolean | null = null;
    const pruefen = () => void proTresor.zustand().then((s) => { if (!lebt) return; const zu = s.status === "gesperrt"; setTresorZu(zu);
      // geändert (gesperrt/entsperrt von außen): auch der Bereich „Pro-Tresor“ der Seite liest neu, damit „Pro-Tresor entsperren“ dasteht
      if (zuletzt !== null && zuletzt !== zu) window.dispatchEvent(new Event("familienakte:pro-tresor")); zuletzt = zu; }).catch(() => undefined);
    pruefen(); const t = window.setInterval(pruefen, 2500);
    return () => { lebt = false; window.clearInterval(t); };
  }, []);
  useEffect(() => { if (!tresorZu) { gesprungen.current = false; return; } if (gesprungen.current) return; gesprungen.current = true;
    // Kam man über einen Sprung hierher (z. B. „Entsperren ›“ von der Startseite), bleibt dessen Ziel hervorgehoben – nicht überschreiben.
    let versuche = 0; const springen = () => { if (document.querySelector(".zurueck-hier, .hilfe-ziel-rahmen")) return; if (hierZumZiel("[data-pro-tresor-entsperren]") || ++versuche > 20) return; window.setTimeout(springen, 150); };
    window.setTimeout(springen, 600); }, [tresorZu]);
  const kann = geraetKann();
  const [einstellungFehler, setEinstellungFehler] = useState<unknown>(null);
  const laden = useCallback(async () => { const g = await zweiterOrtLesenGeprueft(); setEinstellungFehler(g.fehler); const w = g.z; setZ(w); setAmpel(g.fehler ? { stufe: "hinweis", satz: "Gemerkte Sicherung gerade nicht lesbar.", ziel: "waehlen" } : await sicherungAmpelLesen(w, akteRef.current)); if (w) void geraeteKopienBytes().then(setKopien); else setKopien(null); /* ohne Einrichtung nichts anfragen: der Blick legt den Ordner sonst an */ if (w) { setArt(w.verschluesselt ? "verschluesselt" : "lesbar"); setModus(w.modus); } setGeladen(true); }, []);
  useEffect(() => { void laden(); const f = () => void laden(); window.addEventListener("familienakte:zweiter-ort", f); window.addEventListener(DORT_NEU, f); return () => { window.removeEventListener("familienakte:zweiter-ort", f); window.removeEventListener(DORT_NEU, f); }; }, [laden, akte]); // wird die Akte erst später lesbar, gilt die Ampel neu
  useEffect(() => {
    let lebt = true;
    const ort = () => { if (proTresorVerfuegbar()) void proTresor.zustand().then((s) => { if (!lebt) return; if (s.ort) setArbeitsort(s.ort); setArbeitsortDa(s.status === "offen" || s.status === "gesperrt"); }).catch(() => { if (lebt) setArbeitsortDa(false); }); };
    ort(); window.addEventListener("familienakte:pro-tresor", ort);
    void Promise.all([paketPartnerAlle().catch(() => []), gemerkteLaufwerke().catch(() => [])]).then(([p, l]) => { if (lebt) setMehrereGeraete(abgleichZeigenErzwungen() || p.length + l.length > 0); });
    return () => { lebt = false; window.removeEventListener("familienakte:pro-tresor", ort); };
  }, []);
  // „Beheben“ aus der Meldung oder der Einrichten-Leiste: nach dem Sprung hierher den nächsten Knopf hervorheben und daneben sagen, was zu tun ist.
  useEffect(() => {
    const f = () => {
      if (!behebenWartend || !geladen || !ampel) return; behebenWartend = false;
      const ziel = ampel.stufe === "leer" ? "waehlen" : ampel.ziel;
      setBeheben(BEHEBEN_SATZ[ziel]);
      const sel = ziel === "tresor" && document.querySelector("[data-pro-tresor-entsperren]") ? "[data-pro-tresor-entsperren]" : ziel === "jetzt" || ziel === "tresor" ? "[data-zweiter-ort-jetzt]" : ziel === "anderer" ? "[data-zweiter-ort-anderer]" : "[data-zweiter-ort-waehlen]";
      window.setTimeout(() => hierZumZiel(sel), 60);
    };
    f(); window.addEventListener(ORT_NEU_JETZT, f); return () => window.removeEventListener(ORT_NEU_JETZT, f);
  }, [geladen, ampel]);
  if (demoActive()) return mehr ? <MehrMoeglichkeiten>{mehr}</MehrMoeglichkeiten> : null;

  const fehler = (e: unknown, text: string) => {
    if ((e as DOMException)?.name === "AbortError") return;
    // Kein Backup im Backup (Vorbild Private Akte 0.9.39): die Wahl wird erklärt abgewiesen, der Knopf für die nächste Wahl leuchtet.
    if (e instanceof BackupImBackup) { onNotice({ kind: "info", text: e.message }); setBeheben(e.message); window.setTimeout(() => hierZumZiel(z ? "[data-zweiter-ort-anderer]" : "[data-zweiter-ort-waehlen]"), 60); return; }
    if (e instanceof GleicherSpeicher) { onNotice({ kind: "info", text: GLEICHER_SPEICHER }); setBeheben(GLEICHER_SPEICHER); window.setTimeout(() => hierZumZiel(z ? "[data-zweiter-ort-anderer]" : "[data-zweiter-ort-waehlen]"), 60); return; }
    const n = e as { name?: string; message?: string };
    if (n?.name === "NotAllowedError" || n?.name === "SecurityError" || zugriffFehlt(n?.message)) { const satz = zugriffSatz(z ? zielName(z) : undefined); onNotice({ kind: "error", issue: MELDUNG, text: satz }); setBeheben(satz); window.setTimeout(() => hierZumZiel(z ? "[data-zweiter-ort-jetzt]" : "[data-zweiter-ort-waehlen]"), 60); return; }
    onNotice({ kind: "error", text: e instanceof Error ? e.message : text });
  };
  const sichern = async (zz: ZweiterOrt) => {
    if (!akte) { onNotice({ kind: "error", text: "Bitte zuerst den Tresor verbinden." }); return; }
    // B7: der Balken steht an der Karte (Ort des Vorgangs), keine zweite Laufmeldung oben
    onBusy(true); setLaeuft(true); setBeheben(null); setFehlt("");
    try { const r = await zweiterOrtSichern(akte, appVersion, { auto: false, ohne: await ohne?.(), stand: setLauf, zielFehlt: (e, wohin) => { setFehlt(e.ausgefallen ? ausgefallenSatz(wohin, e.weiter) : `„${wohin}“: ${e.grund || "nicht gelungen"}`); /* sofort – sonst stünde oben noch das grüne „gesichert“ vom letzten Mal */ onNotice(fehlerMeldung({ zweit: e, geraet: { ok: false, entfernt: 0, grund: "Die Kopie auf diesem Gerät läuft noch." } }, wohin)); } }); if (r) onNotice(r.zweit.ok && !r.zweit.fehlen ? { kind: "success", issue: MELDUNG, text: ergebnisText(r, zielName(zz)) } : fehlerMeldung(r, zielName(zz))); else onNotice({ kind: "info", text: "Es läuft schon eine Sicherung." }); }
    catch (e) { fehler(e, "Die Sicherung ist nicht gelungen."); }
    finally { await laden(); setLaeuft(false); setLauf(null); onBusy(false); }
  };
  const einrichtenLos = async (handle: FileSystemDirectoryHandle, passwort: string | null, vorhanden?: VorhandeneEinrichtung) => {
    onBusy(true);
    try {
      const r = await zweiterOrtEinrichten({ handle, verschluesselt: art === "verschluesselt", passwort, modus, appVersion, vorhanden: vorhanden || null });
      await laden(); setBeheben(null);
      onNotice({ kind: "success", text: vorhanden ? `Vorhandene Sicherung auf „${zielName(r.ort)}“ wieder verbunden – mit ihrem bisherigen Passwort und Notfallblatt. Die nächste Sicherung startet jetzt.` : `Sicherung auf „${zielName(r.ort)}“ eingerichtet.${r.synchronHinweis ? ` ${r.synchronHinweis}` : ""} Die erste Sicherung startet jetzt.` });
      if (r.notfall) setNotfall({ notfall: r.notfall, ordner: r.ort.name, erstellt: r.ort.angelegt });
      onBusy(false);
      await sichern(r.ort);
    } catch (e) { fehler(e, "Der Speicher konnte nicht eingerichtet werden."); }
    finally { onBusy(false); }
  };
  const ortNeu = async () => {
    try {
      const handle = await ortWaehlen();
      if (await istBackupOrdner(handle)) throw new BackupImBackup(handle.name); // gleich nach der Wahl, vor jeder Passwortfrage
      // 2.28.121 A5: liegt dort schon eine Sicherung dieser App (andere Kennung als die gemerkte), wird sie wieder verbunden – nie eine zweite.
      const vorhanden = await vorhandeneEinrichtung(handle).catch(() => null);
      if (vorhanden && vorhanden.kennung !== z?.kennung) {
        if (vorhanden.verschluesselt && vorhanden.kopf) setPw({ zweck: "einrichten", handle, vorhanden });
        else await einrichtenLos(handle, null, vorhanden);
        return;
      }
      // Klaus 07.12.2026: „Anderen Speicher wählen“ verlangte ein neues Passwort und ein neues Notfallblatt. Jetzt wechselt nur der Ort –
      // dasselbe Passwort, derselbe Notfallschlüssel – und es wird gleich einmal gesichert und zurückgelesen.
      if (z && umziehbar(z) && art === "verschluesselt") {
        onBusy(true); let neu: ZweiterOrt | null = null;
        try { neu = await zweiterOrtUmziehen(handle); } finally { onBusy(false); }
        if (neu) { await laden(); setBeheben(null); onNotice({ kind: "info", text: `Sicherung jetzt auf „${zielName(neu)}“ – mit deinem bisherigen Passwort und Notfallblatt. Die erste Sicherung dort startet jetzt.` }); await sichern(neu); return; }
      }
      if (art === "verschluesselt" || modus === "synchron") setPw({ zweck: "einrichten", handle });
      else await einrichtenLos(handle, null);
    } catch (e) { fehler(e, "Der Ordner konnte nicht gewählt werden."); }
  };
  const artWaehlen = async (neu: "verschluesselt" | "lesbar") => {
    setArt(neu); if (!z || (neu === "verschluesselt") === z.verschluesselt) return;
    if (neu === "lesbar" && z.modus === "synchron") { setArt("verschluesselt"); onNotice({ kind: "info", text: "„Synchron halten“ ist immer verschlüsselt. Erst „Nur sichern“ wählen." }); return; }
    const handle = await ortOeffnen(z, true); if (!handle) { setArt(z.verschluesselt ? "verschluesselt" : "lesbar"); onNotice({ kind: "error", text: `„${zielName(z)}“ ist gerade nicht erreichbar.` }); return; }
    if (neu === "verschluesselt") setPw({ zweck: "einrichten", handle }); else await einrichtenLos(handle, null);
  };
  const abstandWaehlen = async (wert: Abstand) => { try { await abstandSetzen(wert); await laden(); } catch (e) { fehler(e, "Die Wahl konnte nicht gespeichert werden."); await laden(); } };
  const modusWaehlen = async (neu: Modus) => {
    setModus(neu); if (!z || neu === z.modus) return;
    if (neu === "synchron") { if (!z.verschluesselt) { setArt("verschluesselt"); const handle = await ortOeffnen(z, true); if (handle) setPw({ zweck: "einrichten", handle }); else { setModus(z.modus); onNotice({ kind: "error", text: `„${zielName(z)}“ ist gerade nicht erreichbar.` }); } return; } setPw({ zweck: "synchron" }); return; }
    onBusy(true);
    try { const r = await modusAendern("sichern", null, appVersion); await laden(); onNotice({ kind: "success", text: r.hinweis }); } catch (e) { fehler(e, "Die Wahl konnte nicht geändert werden."); setModus(z.modus); } finally { onBusy(false); }
  };
  const pwLos = async (passwort: string) => {
    const p = pw; setPw(null); if (!p) return;
    if (p.zweck === "notfall") { onBusy(true); try { const r = await notfallNeu(passwort); await laden(); setNotfall({ notfall: r.notfall, ordner: r.ort.name, erstellt: new Date().toISOString(), neu: r.ort }); } catch (e) { fehler(e, "Der Notfallschlüssel konnte nicht erneuert werden."); } finally { onBusy(false); } return; }
    if (p.zweck === "einrichten" && p.handle) { await einrichtenLos(p.handle, passwort, p.vorhanden); return; }
    onBusy(true);
    try { const r = await modusAendern("synchron", passwort, appVersion); await laden(); onNotice({ kind: "success", text: r.hinweis }); }
    catch (e) { fehler(e, "„Synchron halten“ konnte nicht eingerichtet werden."); if (z) setModus(z.modus); }
    finally { onBusy(false); }
  };
  const beenden = async () => {
    if (!window.confirm("Sicherung an diesem Ort beenden? Die Sicherungen dort bleiben liegen; dieses Gerät sichert nur nicht mehr dorthin.")) return;
    await zweiterOrtBeenden(); await laden(); onNotice({ kind: "info", text: "Sicherung an diesem Ort beendet. Die Sicherungen dort bleiben erhalten." });
  };

  const a = ampel;
  const stufe = a?.stufe || "leer";
  // wann es frühestens wieder losgeht; nach einem Fehlschlag oder bei falschem Datum steht hier nichts, dann sagt es der Satz oben
  const abstand = abstandVon(z), ab = z?.letzteGelungen && z.letzte?.ok && !inDerZukunft(z.letzteGelungen.zeit, Date.now()) ? naechsteAb(z.letzteGelungen.zeit, abstand) : null;
  const naechste = ab && ab > Date.now() ? `nächste ab ${new Date(ab).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}` : "";
  const gleicherTraeger = Boolean(z && gleicherDatentraeger(z.ort, arbeitsort));
  // 2.28.152: EIN Satz ganz oben, keine Überschrift, die dasselbe noch einmal sagt
  const satzZeile = <p className={`sicherung-ampel entscheid-zustand${stufe === "rot" ? " warnung" : stufe === "gut" ? " gut" : ""}`} role="status" data-zweiter-ort-zustand>{geladen && a ? a.satz : "…"}</p>;
  const zeigeSynchron = mehrereGeraete || z?.modus === "synchron";
  return <>
  <article className={`card security-action-card zweiter-ort-karte sicherung-karte stufe-${stufe}`} data-zweiter-ort data-sicherung-karte data-hilfe-ziel="zweiter-ort" data-ampel={stufe}>
    <div className="security-card-heading sicherung-kopf"><h2 className={laeuft ? undefined : "sr-only"} data-sicherung-titel>{laeuft ? "Sicherung läuft …" : stufe === "gut" ? "Deine Akte ist sicher" : "Sicherung"}</h2>{!laeuft && satzZeile}<InfoPopover label="Sicherung erklären" text={ZWEITER_ORT_HILFE.wo}/></div>
    {laeuft && <div className="sicherung-ampel entscheid-zustand" role="status" data-zweiter-ort-zustand data-sicherung-laeuft><Fortschritt name="Sicherung" {...(lauf && lauf.prozent !== null ? { n: lauf.prozent, gesamt: 100, kurz: `${lauf.prozent} %` } : { text: lauf?.text || "wird vorbereitet" })}/>
        {lauf && <small className="sicherung-stand" data-sicherung-stand>{lauf.prozent !== null && <span>{lauf.text}</span>}<span>{lauf.teil} von {lauf.teile} · {lauf.wohin}</span></small>}
        {lauf && <small className="sicherung-stand" data-sicherung-anlassen>{arbeitDienst.moeglich() ? <Weglegen/> : "Bitte die App offen lassen, bis beides fertig ist."}</small>}
        {fehlt && <p className="sicherung-beheben" role="alert" data-ziel-ausgefallen>{fehlt}</p>}</div>}
    {tresorZu && !laeuft && <p className="sicherung-beheben" role="status" data-sicherung-tresor-zu>Pro-Tresor gesperrt – zuerst entsperren.</p>}
    {!kann.ordner ? <p className="sync-message warning" data-zweiter-ort-nicht-hier>{kann.satz}</p> : <>
      <dl className="sicherung-orte">
        <div data-sicherung-hier><dt>Hier arbeitest du</dt><dd>{arbeitsort ? <Ort ort={arbeitsort} da={arbeitsortDa}/> : hier || "noch kein Tresor gewählt"}</dd></div>
        <div data-sicherung-wohin><dt>Hierhin wird gesichert</dt><dd>{z ? <><Ort ort={z.ort} sonst={z.name} dazu={z.fest ? BACKUP_ORDNER : ""}/> · {z.verschluesselt ? "verschlüsselt" : "lesbar"}{z.modus === "synchron" ? " · synchron" : ""}</> : "noch nicht gewählt"}</dd></div>
        {z && <div className="sicherung-abstand" data-sicherung-abstand={abstand}><dt><label htmlFor="sicherung-abstand">Von selbst sichern</label> <InfoPopover label="Von selbst sichern erklären" text={ZWEITER_ORT_HILFE.abstand}/></dt>
          <dd><select id="sicherung-abstand" value={abstand} onChange={(e) => void abstandWaehlen(e.target.value as Abstand)} data-abstand-wahl>{ABSTAENDE.map((o) => <option key={o.wert} value={o.wert}>{o.text}</option>)}</select>{naechste && <small data-abstand-naechste>{naechste}</small>}</dd></div>}
      </dl>
      {gleicherTraeger && <p className="sicherung-beheben" role="status" data-gleicher-traeger>Achtung: Akte und Sicherung liegen auf demselben Datenträger. Geht er kaputt oder verloren, ist beides weg. Bitte einen anderen Speicher wählen.</p>}
      {einstellungFehler ? <p role="alert" className="pro-tresor-meldung" data-zweiter-ort-lesefehler>Gemerkte Sicherung gerade nicht lesbar{speicherFehler(einstellungFehler).voll ? ": Speicher der App ist voll" : ""}. <InfoPopover text={`Technischer Grund: ${speicherFehler(einstellungFehler).grund}`} label="Technischer Grund"/>{" "}
        <button className="button secondary" type="button" onClick={() => void laden()} data-zweiter-ort-neu-lesen>Neu lesen</button></p> : null}
      <div className="button-row">{z
        ? <><button className={`button ${a?.ziel === "anderer" && stufe === "rot" ? "secondary" : "primary"}`} disabled={busy} {...sperrKnopf(!akte && { grund: "Erst muss die Akte lesbar sein – sie wird neu gelesen.", ziel: () => window.dispatchEvent(new Event(AKTE_NEU_OEFFNEN)) }, () => void sichern(z))} data-zweiter-ort-jetzt><RefreshCw size={16}/> Jetzt sichern</button>
          <button className={`button ${a?.ziel === "anderer" && stufe === "rot" ? "primary" : "secondary"}`} disabled={busy} onClick={() => void ortNeu()} data-zweiter-ort-anderer data-zweiter-ort-anderer-direkt><HardDrive size={16}/> Anderen Speicher wählen</button></>
        : <button className="button primary" disabled={busy} {...sperrKnopf(!akte ? { grund: "Erst muss die Akte lesbar sein – sie wird neu gelesen.", ziel: () => window.dispatchEvent(new Event(AKTE_NEU_OEFFNEN)) }
            : einstellungFehler ? { grund: "Erst die gemerkte Sicherung neu lesen – sonst entstünde eine zweite.", ziel: () => void laden() } : null, () => void ortNeu())} data-zweiter-ort-waehlen><HardDrive size={16}/> Speicher wählen …</button>}
        <InfoPopover label="Welcher Speicher erklären" text={`${WOHIN}\n• Du wählst nur den Speicher; die App legt dort „Familienakte_Backup“ an.\n• Ein schon benutzter Ordner (z. B. „Familienakte_Backup“) wird erkannt und weiterbenutzt.\n• Derselbe Datenträger wie die Akte wird abgewiesen, ebenso ein Ordner, der selbst ein Backup ist (kein Backup im Backup).\n• „Anderen Speicher wählen“ behält dein Passwort und dein Notfallblatt; nur der Ort wechselt.`}/></div>
      {beheben && !laeuft && <p className="sicherung-beheben" role="status" data-sicherung-beheben>{beheben}</p>}
    </>}
  </article>
  <ServerAbgleich handle={akte}/>
  <MehrMoeglichkeiten>
    {kann.ordner && z && <section className="card security-action-card entscheid-bloecke" data-sicherung-optionen>
      <section className="entscheid-block" data-block="art">
        <span className="ui-heading-help"><h3><ShieldCheck size={17}/> Lesbar statt verschlüsselt</h3><InfoPopover label="Verschlüsselt oder lesbar erklären" text={ZWEITER_ORT_HILFE.art}/></span>
        <Wahl name="zweiter-ort-art" wert={art} gesperrt={busy} onWahl={(w) => void artWaehlen(w)} optionen={[
          { wert: "verschluesselt", titel: "Verschlüsselt (empfohlen)", satz: "Nur mit Passwort oder Notfallblatt lesbar.", icon: <ShieldCheck size={18}/> },
          { wert: "lesbar", titel: "Lesbar", satz: "Unterlagen liegen offen beim Speicherort.", icon: <TriangleAlert size={18}/> },
        ]}/>
        {umziehbar(z) && <div className="button-row"><button type="button" className="button secondary" aria-busy={busy || undefined} onClick={() => { if (!busy) setPw({ zweck: "notfall" }); }} data-notfall-neu>Neuer Notfallschlüssel …</button><InfoPopover label="Neuen Notfallschlüssel erklären" text={"Wenn dein Notfallblatt weg ist.\n• Du gibst das Passwort deiner Sicherung ein, es bleibt gleich.\n• Danach kommt das neue Blatt, und die App sichert gleich neu.\n• Das alte Blatt behalten, bis diese Sicherung fertig ist."}/></div>}
      </section>
      {zeigeSynchron && <section className="entscheid-block" data-block="modus">
        <span className="ui-heading-help"><h3><FolderSync size={17}/> Nur sichern oder synchron halten?</h3><InfoPopover label="Nur sichern oder synchron halten erklären" text={ZWEITER_ORT_HILFE.modus}/></span>
        <Wahl name="zweiter-ort-modus" wert={modus} gesperrt={busy} onWahl={(w) => void modusWaehlen(w)} optionen={[
          { wert: "sichern", titel: "Nur sichern", satz: "Eine Sicherung zum Zurückholen.", icon: <HardDrive size={18}/> },
          { wert: "synchron", titel: "Synchron halten", satz: "Andere Geräte gleichen über den Ordner ab.", icon: <FolderSync size={18}/> },
        ]}/>
        {modus === "synchron" && z.modus === "synchron" && <p className="fine-print" data-zweiter-ort-synchron>Abgleich unter „Gemeinsame Festplatte“ – die Sicherung läuft trotzdem mit.</p>}
      </section>}
      <p className="fine-print" data-zweiter-ort-mehr>Eingerichtet {zeit(z.angelegt)}{z.letzteGelungen ? ` · letzte Sicherung „${z.letzteGelungen.ordner}“` : ""}. <button type="button" className="text-button" disabled={busy} onClick={() => void beenden()} data-zweiter-ort-beenden>Sicherung an diesem Ort beenden</button></p>
      {(z.geraet?.letzte || kopien || z.geraet?.ausgelassen) && <p className="fine-print" data-kopie-geraet-zeile>{z.geraet?.letzte && <span data-zweiter-ort-geraet>Kopie auf dem Gerät: {z.geraet.letzte.ok ? `zuletzt ${zeit(z.geraet.letzte.zeit)}` : "nicht gelungen"}. </span>}{kopien ? <span data-kopien-geraet>Kopien auf diesem Gerät: {gross(kopien)}. </span> : null}{z.geraet?.ausgelassen ? <span data-kopie-ausgelassen>{z.geraet.ausgelassen}</span> : null}</p>}
    </section>}
    {mehr}
  </MehrMoeglichkeiten>
  {pw && <PasswortNeuDialog synchron={pw.zweck !== "einrichten" || !!pw.vorhanden} vorhanden={pw.vorhanden} onLos={(p) => void pwLos(p)} onClose={() => { setPw(null); if (z) { setArt(z.verschluesselt ? "verschluesselt" : "lesbar"); setModus(z.modus); } }}/>}
  {notfall && <NotfallblattDialog notfall={notfall.notfall} ordner={notfall.ordner} erstellt={notfall.erstellt} appVersion={appVersion} neu={!!notfall.neu} onDrucken={onDrucken} onClose={() => { const n = notfall.neu; setNotfall(null); if (n) void sichern(n); }}/>}
  </>;
}

/** Neues Passwort (zweimal) – oder bei „Synchron halten“ das vorhandene Passwort der Sicherung (einmal). */
function PasswortNeuDialog({ synchron, vorhanden, onLos, onClose }: { synchron: boolean; vorhanden?: VorhandeneEinrichtung; onLos: (pw: string) => void; onClose: () => void }) {
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [zeigen, setZeigen] = useState(false); const [f, setF] = useState("");
  const los = () => {
    if (synchron) { if (!pw) { setF("Bitte das Passwort eingeben."); return; } onLos(pw); return; }
    const e = passwortPruefen(pw); if (e) { setF(e); return; }
    if (pw !== pw2) { setF("Die beiden Eingaben stimmen nicht überein."); return; }
    onLos(pw);
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="zweiter-ort-pw" data-zweiter-ort-passwort>
      <div className="modal-head"><div><span className="badge">Zweiter Ort</span><h2 id="zweiter-ort-pw">{synchron ? "Passwort der Sicherung" : "Passwort für die Sicherung"}</h2></div><button className="icon-button" onClick={onClose} aria-label="Fenster schließen"><X/></button></div>
      <div className="form-grid">
        {vorhanden && <p data-zweiter-ort-vorhanden>Hier liegt schon eine Sicherung dieser Akte (vom {new Date(vorhanden.erstellt).toLocaleDateString("de-DE")}). Bitte ihr bisheriges Passwort eingeben – sie wird wieder verbunden, es entsteht keine zweite.</p>}
        <label>{synchron ? "Passwort" : `Passwort (mindestens ${PASSWORT_MINDESTLAENGE} Zeichen)`}<input type={zeigen ? "text" : "password"} value={pw} autoComplete={synchron ? "current-password" : "new-password"} onChange={(e) => { setPw(e.target.value); setF(""); }} data-passwort/></label>
        {!synchron && <label>Passwort wiederholen<input type={zeigen ? "text" : "password"} value={pw2} autoComplete="new-password" onChange={(e) => { setPw2(e.target.value); setF(""); }} data-passwort-wieder/></label>}
        <PasswortZeigen an={zeigen} onChange={setZeigen}/>
        {!synchron && <p className="fine-print">Wird nirgends gespeichert. Danach kommt das Notfallblatt.</p>}
      </div>
      {f && <p className="form-error">{f}</p>}
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Abbrechen</button><button className="button primary" onClick={los} data-zweiter-ort-pw-los>Weiter</button></div>
    </div>
  </div>;
}
