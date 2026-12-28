/**
 * Gegenlesen mit KI – der Ablauf (Quelle: Familienakte, Pin HERKUNFT.json). Eine Unterlage je Anfrage, wenige nebeneinander.
 * Zusicherungen, die hier im Code stehen:
 *   1. Harte Bremse: vor JEDER Anfrage muss ihr höchstmöglicher Preis noch unter der Grenze liegen, laufende mitgezählt. Der Lauf kommt nie darüber.
 *      Jede Anfrage, die ohne Antwort endet und vielleicht hinausgegangen ist, zählt mit ihrem vollen Höchstpreis – auch beim zehnten Mal. Nach wenigen Abrissen
 *      bleibt die Unterlage aus, bei einer Serie hält der Lauf an. Ob die Schnittstelle zu erreichen ist, wird vorher ohne Kosten nachgesehen (`erreichbar`).
 *   2. Bezahltes geht nicht verloren: die geprüfte Antwort und ihre Kosten werden in EINEM Schreiben gespeichert, bevor die nächste Unterlage drankommt.
 *   3. Endet die App mitten in einer Anfrage, steht ihr Höchstpreis schon als „unterwegs“ da und zählt beim Fortsetzen als ausgegeben.
 *   4. Ohne Internet oder an der Grenze der Schnittstelle wartet der Lauf und macht von selbst weiter. Anhalten geht jederzeit; laufende Anfragen kommen noch an.
 * Kein DOM, kein Netz, keine Uhr aus der Umgebung.
 */
import type { Antwort } from "./kern.ts";

export type Ergebnis = { id: string; spur: string; fassung: number; modell: string; am: string; eur: number; antwort: Antwort; /** nur Anfang und Ende gelesen */ gekuerzt?: true };
export type LaufStand = "laeuft" | "angehalten" | "grenze" | "fehler" | "fertig";
export type Lauf = {
  id: string; begonnen: string; stand: LaufStand; modell: string; grenzeEur: number; bild: boolean; offen: boolean;
  /** noch zu lesen, in Reihenfolge */ warten: string[]; gesamt: number; gelesen: number;
  bezahltEur: number; /** vielleicht bezahlt, Antwort nie angekommen */ verlorenEur: number; unterwegs: Record<string, number>;
  /** Unterlage → Grund, warum sie nicht gelesen ist */ ausgelassen: Record<string, string>; /** Satz für die Oberfläche bei „fehler“ */ grund?: string };
export const laufNeu = (o: { id: string; begonnen: string; modell: string; grenzeEur: number; bild: boolean; offen: boolean; ids: readonly string[] }): Lauf =>
  ({ id: o.id, begonnen: o.begonnen, stand: "laeuft", modell: o.modell, grenzeEur: o.grenzeEur, bild: o.bild, offen: o.offen, warten: [...new Set(o.ids)], gesamt: new Set(o.ids).size, gelesen: 0, bezahltEur: 0, verlorenEur: 0, unterwegs: {}, ausgelassen: {} });
export const ausgegeben = (l: Lauf) => l.bezahltEur + l.verlorenEur + Object.values(l.unterwegs).reduce((a, b) => a + b, 0);

export type FehlerArt = /** warten und noch einmal */ "netz" | "tempo" | "dienst" | /** anhalten */ "schluessel" | "recht" | /** diese Unterlage */ "anfrage";
export class SendeFehler extends Error { art: FehlerArt; /** die Antwort brach mittendrin ab */ angefangen: boolean; /** ging sicher nie hinaus, kann nichts gekostet haben */ nichtGesendet: boolean;
  constructor(art: FehlerArt, text: string, angefangen = false, nichtGesendet = false) { super(text); this.name = "SendeFehler"; this.art = art; this.angefangen = angefangen; this.nichtGesendet = nichtGesendet; } }

/** Eine vorbereitete Anfrage: Höchstpreis und wie sie gesendet und gelesen wird. */
export type Vorbereitet = { hoechstensEur: number; spur: string; gekuerzt: boolean; sende: () => Promise<{ eur: number; /** null = unbrauchbar; dann mit Grund */ antwort: Antwort | null; grund?: string; /** noch einmal versuchen lohnt nicht */ endgueltig?: boolean }> };
export type Dienste = {
  fassung: number; parallel?: number;
  /** Lauf und (wenn dabei) Ergebnis in einem Schreiben; wirft, wenn es nicht gespeichert ist */ sichern: (lauf: Lauf, ergebnis?: Ergebnis) => Promise<void>;
  /** null = nicht mehr da; Text = bleibt hier, mit Grund */ vorbereiten: (id: string) => Promise<Vorbereitet | string | null>;
  jetzt: () => number; schlafen: (ms: number) => Promise<void>;
  /** Ist die Schnittstelle gerade zu erreichen? Ohne Kosten und ohne Inhalt; gefragt vor dem Senden, wenn der letzte Kontakt länger her ist oder abriss. */ erreichbar?: () => Promise<boolean>;
  /** `wartet`: Satz, worauf gewartet wird */ stand?: (lauf: Lauf, wartet: string) => void };
export const WARTEN_MS = [5_000, 15_000, 30_000, 60_000, 120_000, 300_000];
const DIENST_VERSUCHE = 12, KONTAKT_MS = 30_000;
/** So oft darf die Verbindung bei EINER Unterlage bzw. nacheinander im ganzen Lauf abreißen; jeder Abriss zählt voll. */
export const ABRISSE_JE_UNTERLAGE = 3, ABRISSE_IN_FOLGE = 5;
export const NICHT_MEHR_DA = "nicht mehr in der Akte", UNBRAUCHBAR = "die Antwort war nicht zu gebrauchen", ABGERISSEN = "die Verbindung brach mehrmals ab", SERIE = "Die Verbindung bricht immer wieder ab. Der Lauf hält an, damit das nicht weiter Geld kostet.";
const WARTET: Partial<Record<FehlerArt, string>> = { netz: "Kein Internet. Geht von selbst weiter.", tempo: "Anthropic nimmt gerade nichts an. Geht gleich weiter.", dienst: "Anthropic hat eine Störung. Geht gleich weiter." };

/** Fährt den Lauf, bis er fertig ist, die Grenze erreicht, ein Fehler ihn anhält oder `halt.an` gesetzt wird. Wirft nur, wenn sich nichts mehr speichern lässt. */
export async function laufFahren(l: Lauf, d: Dienste, halt: { an: boolean }): Promise<Lauf> {
  // Nach einem Ende mitten in einer Anfrage: ihr Höchstpreis zählt als ausgegeben, die Unterlage steht noch in der Liste.
  for (const [id, eur] of Object.entries(l.unterwegs)) { l.verlorenEur += eur; delete l.unterwegs[id]; }
  l.stand = "laeuft"; delete l.grund;
  let kette: Promise<void> = Promise.resolve(), wartetBis = 0, wartet = "", stufe = 0, anfragenSchlecht = 0, ende: LaufStand | null = null, wecken: Array<() => void> = [];
  const melden = () => { try { d.stand?.(l, wartet); } catch { /* die Anzeige hält den Lauf nicht auf */ } };
  const sichern = (e?: Ergebnis) => { const bild = structuredClone(l); return (kette = kette.catch(() => undefined).then(() => d.sichern(bild, e))); };
  const schluss = (s: LaufStand, grund?: string) => { if (ende && ende !== "angehalten") return; ende = s; if (grund) l.grund = grund; weckeAlle(); };
  const weckeAlle = () => { const w = wecken; wecken = []; for (const f of w) f(); };
  const aenderung = () => new Promise<void>((r) => { wecken.push(r); });
  const weg = (id: string) => { const i = l.warten.indexOf(id); if (i >= 0) l.warten.splice(i, 1); };
  const inArbeit = new Set<string>(), schlecht = new Map<string, number>(), abrisse = new Map<string, number>();
  let dienstFehler = 0, inFolge = 0, kontakt = -Infinity;
  const soll = () => ende || (halt.an ? "angehalten" : null);
  const warten = (art: FehlerArt) => { wartetBis = Math.max(wartetBis, d.jetzt() + WARTEN_MS[Math.min(stufe, WARTEN_MS.length - 1)]); stufe++; wartet = WARTET[art] || ""; };
  const pause = async () => { while (!soll() && d.jetzt() < wartetBis) { melden(); await d.schlafen(Math.min(1_000, Math.max(1, wartetBis - d.jetzt()))); } if (!soll() && wartet) { wartet = ""; melden(); } };

  const eine = async (id: string): Promise<void> => {
    await pause(); if (soll()) return;
    const v = await d.vorbereiten(id);
    if (v === null || typeof v === "string") { l.ausgelassen[id] = v ?? NICHT_MEHR_DA; weg(id); await sichern(); melden(); return; }
    // Erst nachsehen, ob jemand da ist: ohne Internet geht nichts hinaus und nichts zählt als vielleicht bezahlt.
    if (d.erreichbar && d.jetzt() - kontakt >= KONTAKT_MS) {
      if (!await d.erreichbar().catch(() => false)) { warten("netz"); return; }
      kontakt = d.jetzt(); if (soll()) return;
    }
    // Harte Bremse. Passt es gerade nur wegen anderer laufender Anfragen nicht, wird auf sie gewartet: meist kosten sie viel weniger als ihr Höchstpreis.
    while (!soll() && ausgegeben(l) + v.hoechstensEur > l.grenzeEur) { if (!Object.keys(l.unterwegs).length) { schluss("grenze"); break; } await aenderung(); }
    await pause(); if (soll()) return;
    if (ausgegeben(l) + v.hoechstensEur > l.grenzeEur) return; // hat sich beim Warten geändert – kommt noch einmal dran
    l.unterwegs[id] = v.hoechstensEur; await sichern(); if (halt.an) { delete l.unterwegs[id]; await sichern(); return; }
    try {
      const a = await v.sende();
      delete l.unterwegs[id]; l.bezahltEur += a.eur; stufe = 0; dienstFehler = 0; anfragenSchlecht = 0; inFolge = 0; kontakt = d.jetzt();
      if (a.antwort) { weg(id); l.gelesen++; await sichern({ id, spur: v.spur, fassung: d.fassung, modell: l.modell, am: new Date(d.jetzt()).toISOString(), eur: a.eur, antwort: a.antwort, ...(v.gekuerzt ? { gekuerzt: true as const } : {}) }); }
      else { const n = (schlecht.get(id) || 0) + 1; schlecht.set(id, n); if (n >= 2 || a.endgueltig) { l.ausgelassen[id] = a.grund || UNBRAUCHBAR; weg(id); } await sichern(); }
    } catch (e) {
      const offen = l.unterwegs[id] || 0; delete l.unterwegs[id]; // 0 = die Antwort ist schon verrechnet, nur das Speichern schlug fehl
      if (!(e instanceof SendeFehler)) { l.verlorenEur += offen; throw e; }
      // Abriss: niemand weiß, ob die Anfrage ankam und berechnet wird – jedes Mal der volle Höchstpreis
      const abriss = e.angefangen || (e.art === "netz" && !e.nichtGesendet);
      if (abriss) { l.verlorenEur += offen; inFolge++; const n = (abrisse.get(id) || 0) + 1; abrisse.set(id, n); if (n >= ABRISSE_JE_UNTERLAGE) { l.ausgelassen[id] = ABGERISSEN; weg(id); } }
      if (e.art === "netz") kontakt = -Infinity;
      if (abriss && inFolge >= ABRISSE_IN_FOLGE) schluss("fehler", SERIE);
      else if (e.art === "schluessel" || e.art === "recht") schluss("fehler", e.message);
      else if (e.art === "anfrage") { if (++anfragenSchlecht >= 2) schluss("fehler", e.message); else { l.ausgelassen[id] = e.message; weg(id); } }
      else if (e.art === "dienst" && ++dienstFehler >= DIENST_VERSUCHE) schluss("fehler", e.message);
      else warten(e.art);
      await sichern();
    } finally { weckeAlle(); melden(); }
  };
  const arbeiter = async () => {
    while (!soll()) {
      const id = l.warten.find((x) => !inArbeit.has(x)); if (!id) { if (!inArbeit.size) return; await aenderung(); continue; }
      inArbeit.add(id); try { await eine(id); } finally { inArbeit.delete(id); weckeAlle(); }
    }
  };
  melden();
  // die erste Anfrage allein: sie legt die Anweisung in den Zwischenspeicher, die nächsten lesen sie billiger
  try { const erste = l.warten[0]; if (erste && !soll()) { inArbeit.add(erste); try { await eine(erste); } finally { inArbeit.delete(erste); } }
    await Promise.all(Array.from({ length: Math.max(1, d.parallel ?? 3) }, () => arbeiter().catch((e) => { schluss("fehler", e instanceof Error ? e.message : "Der Lauf ist unterbrochen."); })));
  } catch (e) { schluss("fehler", e instanceof Error ? e.message : "Der Lauf ist unterbrochen."); }
  l.stand = soll() || "fertig"; wartet = "";
  await sichern(); melden();
  return l;
}

// ---------- „Rückgängig“ für den ganzen Lauf ----------
/** Ein „Übernehmen“. Ein Lauf kann mehrere haben („Später weitermachen“); „Rückgängig“ nimmt alle Schritte des letzten Laufs zurück, den jüngsten zuerst. */
export type Schritt<R> = { lauf: string; am: string; rueck: R[] };
/** Hängt einen Schritt an. Ein „Übernehmen“ ohne Änderung ist kein Schritt und nimmt keinen weg. */
export const schrittDazu = <R>(l: readonly Schritt<R>[] | null | undefined, s: Schritt<R>): Schritt<R>[] => (s.rueck.length ? [...(l || []), s] : [...(l || [])]);
/** Was „Rückgängig“ jetzt zurücknimmt (in dieser Reihenfolge) und was danach noch dasteht. */
export function schritteZurueck<R>(l: readonly Schritt<R>[] | null | undefined): { rueck: R[]; rest: Schritt<R>[] } {
  const alle = l || []; if (!alle.length) return { rueck: [], rest: [] };
  const lauf = alle[alle.length - 1].lauf, weg = alle.filter((s) => s.lauf === lauf);
  return { rueck: [...weg].reverse().flatMap((s) => s.rueck), rest: alle.filter((s) => s.lauf !== lauf) };
}
