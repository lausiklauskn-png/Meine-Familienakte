/** Stufe D: Termine aus den gewählten Kalendern des verbundenen Anbieters holen (Google, Microsoft, Gerätekalender).
 *  Plan aus lib/kalender-einlesen.ts, Übernahme über local-vault; Merker je Kalender (syncToken/deltaLink) in den Einstellungen. */
import { einlesePlan, einleseZaehlung, fehlendeTermine, type EinleseSchritt, type FremdTermin } from "../lib/kalender-einlesen";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { ANBIETER, KalenderFehler, leseFenster } from "./kalender-anbieter";
import { kalenderStandMerken, type KalenderEinst } from "./kalender-abgleich";
import { kalenderTermineEinlesen, registerRettung } from "./local-vault";
import type { Lauf } from "./lauf-anzeige";

/** Nie zwei Kalenderläufe zugleich (automatischer Lauf und Knopf): jeder liest und schreibt das Register für sich. */
let kette: Promise<unknown> = Promise.resolve();
export function exklusiv<T>(fn: () => Promise<T>): Promise<T> { const p = kette.then(fn, fn); kette = p.catch(() => undefined); return p; }

export type EinleseVorschau = { schritte: Array<EinleseSchritt & { kalenderName: string }>; zaehlung: ReturnType<typeof einleseZaehlung>; staende: Record<string, string | null>; fehler: string[] };

const REGEL = 2;
/** Liest alle gewählten Kalender und plant; schreibt nichts. */
export async function einlesenVorbereiten(records: FamilyRecordUnion[], einst: KalenderEinst, fortschritt?: (l: Lauf) => void, optionen: { geloeschteNeu?: boolean } = {}): Promise<EinleseVorschau> {
  const a = ANBIETER[einst.anbieter];
  const e = einst.einlesen;
  if (!a.lesen || !e?.an || !e.kalender.length) return { schritte: [], zaehlung: einleseZaehlung([]), staende: e?.staende || {}, fehler: [] };
  if (!a.verbunden()) await a.verbinden();
  const schritte: EinleseVorschau["schritte"] = []; const staende = e.regel === REGEL ? { ...e.staende } : {} as typeof e.staende; /* ein Kalender, der jetzt nicht antwortet, wird beim nächsten Mal ganz gelesen */ const fehler: string[] = [];
  // derselbe Termin in zwei Kalendern wird nur einmal angelegt
  const geplant = (globalThis as { __kalenderVergangenesAlt?: boolean }).__kalenderVergangenesAlt ? undefined : new Set<string>();
  for (const [i, k] of e.kalender.entries()) {
    fortschritt?.({ text: `Kalender „${k.name}“ wird gelesen:`, n: i, gesamt: e.kalender.length });
    try {
      const r = await a.lesen(k.id, staende[k.id] || null);
      let termine: FremdTermin[] = r.termine;
      // Vollständiges Lesen (kein Merker): Einträge, die im Fenster nicht mehr vorkommen, gelten als im Kalender gelöscht.
      if (r.voll) termine = [...termine, ...fehlendeTermine(records, termine, einst.anbieter, k.id, r.fenster || leseFenster())];
      for (const s of einlesePlan(records, termine, einst.anbieter, { ...optionen, geplant })) schritte.push({ ...s, kalenderName: k.name });
      staende[k.id] = r.stand;
    } catch (g) {
      fehler.push(`${k.name}: ${g instanceof Error ? g.message : String(g)}`);
      if (g instanceof KalenderFehler && (g.code === "KALENDER_NEU_ANMELDEN" || g.code === "netz")) break;
    }
  }
  return { schritte, zaehlung: einleseZaehlung(schritte), staende, fehler };
}

/** 2.28.137: eine offene Frage („hier und im Kalender geändert“) hält das übrige Holen nicht auf. `rest` = alles ohne Frage; Kalender mit einer Frage behalten
 *  ihren alten Merker (sonst käme die Frage nie wieder). `fragen` = nur die Fragen, mit den neuen Merkern für nach der Antwort. */
export function fragenAbtrennen(v: EinleseVorschau, einst: KalenderEinst): { rest: EinleseVorschau; fragen: EinleseVorschau } {
  const mit = new Set(v.schritte.filter((s) => s.art === "konflikt").map((s) => s.kalenderName)), rest = v.schritte.filter((s) => s.art !== "konflikt"), fragen = v.schritte.filter((s) => s.art === "konflikt");
  const staende = { ...v.staende }; for (const k of einst.einlesen?.kalender || []) if (mit.has(k.name)) staende[k.id] = einst.einlesen?.regel === REGEL ? einst.einlesen.staende[k.id] ?? null : null;
  return { rest: { ...v, schritte: rest, zaehlung: einleseZaehlung(rest), staende }, fragen: { ...v, schritte: fragen, zaehlung: einleseZaehlung(fragen) } };
}

/** Es gab nichts zu übernehmen: nach einer neuen Regel trotzdem merken, dass alles gelesen ist, sonst läse die App alle 15 Minuten alles neu (Fund HS-WPP 01.01.2027). */
export function gelesenMerken(einst: KalenderEinst, v: EinleseVorschau) {
  if (!einst.einlesen?.an || einst.einlesen.regel === REGEL || v.fehler.length) return;
  kalenderStandMerken(einst, (e) => ({ ...e, einlesen: { ...(e.einlesen || einst.einlesen!), staende: v.staende, regel: REGEL } }));
}
/** Übernimmt die Vorschau (ohne Fragen oder mit Wahl), merkt die Stände. */
export async function einlesenAusfuehren(handle: FileSystemDirectoryHandle, einst: KalenderEinst, vorschau: EinleseVorschau, wahl: Record<string, "hier" | "dort"> = {}, fortschritt?: (l: Lauf) => void) {
  const jeKalender = new Map<string, EinleseSchritt[]>();
  for (const s of vorschau.schritte) { const liste = jeKalender.get(s.kalenderName) || []; liste.push(s); jeKalender.set(s.kalenderName, liste); }
  const summe = { angelegt: 0, geaendert: 0, archiviert: 0, konflikteDort: 0, konflikteHier: 0, doppelt: 0, ergaenzt: 0, erledigt: 0 };
  // Fehlt im Verzeichnis etwas, wird nichts übernommen und kein Merker weitergerückt: nach dem Zurückholen kommen dieselben Termine noch einmal
  if (await registerRettung(handle)) return summe;
  let n = 0;
  for (const [name, liste] of jeKalender) {
    fortschritt?.({ text: "Termine werden übernommen: Kalender", n: n++, gesamt: jeKalender.size });
    const z = await kalenderTermineEinlesen(handle, liste, einst.anbieter, name, wahl);
    for (const k of Object.keys(summe) as Array<keyof typeof summe>) summe[k] += z[k];
  }
  kalenderStandMerken(einst, (e) => ({ ...e, einlesen: { ...(e.einlesen || einst.einlesen!), staende: vorschau.staende, regel: REGEL, zuletzt: new Date().toISOString(), fehler: vorschau.fehler[0] || null } }));
  return summe;
}
export const einleseText = (z: { angelegt: number; geaendert: number; archiviert: number; konflikteDort: number; konflikteHier: number; doppelt?: number; ergaenzt?: number; erledigt?: number }) =>
  `${z.angelegt} neu aus dem Kalender, ${z.geaendert} geändert${z.ergaenzt ? `, bei ${z.ergaenzt} das Ende („bis“) nachgetragen` : ""}, ${z.archiviert} archiviert${z.konflikteDort || z.konflikteHier ? `, ${z.konflikteDort + z.konflikteHier} Unterschiede entschieden` : ""}${z.doppelt ? `, ${z.doppelt} waren schon da (nicht doppelt angelegt)` : ""}${z.erledigt ? `, ${z.erledigt} schon erledigt (nicht wieder angelegt)` : ""}.`;
