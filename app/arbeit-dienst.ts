/** Stufe E: Dauer-Meldung während langer Arbeit (Blöcke aus dem Eingangsordner). Android hält die App mit einem
 *  Vordergrunddienst wach und zeigt den Fortschritt in der Leiste (FamilienakteArbeitPlugin); Windows und Browser arbeiten
 *  nur, solange die App offen ist – die Oberfläche zeigt den Stand selbst.
 *  2.28.123 (Windows-Ausgabe): unter Windows hält der Befehl `fa_wach` das System wach, solange gearbeitet wird (Nachtlauf, Organizer,
 *  Stapel lesen, Genau) – sonst schläft der Rechner nachts ein und der Lauf steht bis zum Aufwecken. Der Bildschirm darf aus. */
type Plugin = { start(a: { titel: string; text: string }): Promise<unknown>; update(a: { text: string; fortschritt?: number; gesamt?: number; titel?: string }): Promise<unknown>; stop(): Promise<unknown>; fertig?(a: { titel: string; text: string }): Promise<unknown> };
type Cap = { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: { FamilienakteArbeit?: Plugin } };
const plugin = (): Plugin | null => {
  if (typeof window === "undefined") return null;
  const cap = (window as unknown as { Capacitor?: Cap }).Capacitor;
  return cap?.isNativePlatform?.() && cap.getPlatform?.() === "android" && cap.Plugins?.FamilienakteArbeit?.start ? cap.Plugins.FamilienakteArbeit : null;
};
type Invoke = (c: string, a?: unknown) => Promise<unknown>;
/** Windows-App (Tauri): Befehl `fa_wach`; Gegenprobe `__wachOhneWindows` = alter Stand (Windows tut nichts). */
const windowsWach = (): Invoke | null => {
  if (typeof window === "undefined" || (globalThis as { __wachOhneWindows?: boolean }).__wachOhneWindows) return null;
  return (window as unknown as { __TAURI__?: { core?: { invoke?: Invoke } } }).__TAURI__?.core?.invoke || null;
};
let windowsNutzer = 0;
// 2.28.120 (Nachtlauf): mehrere Nutzer zugleich (Nachtlauf über alle Stapel + Lesen je Stapel) – der Dienst endet erst, wenn alle fertig sind.
let nutzer = 0;
export const arbeitDienst = {
  moeglich: () => Boolean(plugin()),
  async start(text: string, titel = "Familienakte arbeitet") {
    const p = plugin();
    if (!p) { const w = windowsWach(); if (w && ++windowsNutzer === 1) await w("fa_wach", { an: true }).catch(() => { windowsNutzer = 0; }); return; }
    nutzer++;
    if (nutzer > 1) { await p.update({ text, titel }).catch(() => undefined); return; }
    await p.start({ titel, text }).catch(() => { nutzer = Math.max(0, nutzer - 1); });
  },
  async update(text: string, fortschritt?: number, gesamt?: number, titel?: string) { const p = plugin(); if (!p || !nutzer) return; await p.update({ text, fortschritt, gesamt, ...(titel ? { titel } : {}) }).catch(() => undefined); },
  async stop() {
    const p = plugin();
    if (!p) { const w = windowsWach(); if (w && windowsNutzer > 0 && --windowsNutzer === 0) await w("fa_wach", { an: false }).catch(() => undefined); return; }
    if (!nutzer) return; nutzer--; if (nutzer > 0) return; await p.stop().catch(() => undefined); },
  /** Eine Mitteilung „fertig“ in der Leiste (nicht dauerhaft, Antippen öffnet die App); ältere Hüllen ohne die Methode: nichts. */
  async fertig(titel: string, text: string) { const p = plugin(); if (!p?.fertig) return; await p.fertig({ titel, text }).catch(() => undefined); },
};
