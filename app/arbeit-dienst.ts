/** Stufe E: Dauer-Meldung während langer Arbeit (Blöcke aus dem Eingangsordner). Android hält die App mit einem
 *  Vordergrunddienst wach und zeigt den Fortschritt in der Leiste (FamilienakteArbeitPlugin); Windows und Browser arbeiten
 *  nur, solange die App offen ist – dort tut dieser Baustein nichts, die Oberfläche zeigt den Stand selbst. */
type Plugin = { start(a: { titel: string; text: string }): Promise<unknown>; update(a: { text: string; fortschritt?: number; gesamt?: number; titel?: string }): Promise<unknown>; stop(): Promise<unknown>; fertig?(a: { titel: string; text: string }): Promise<unknown> };
type Cap = { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: { FamilienakteArbeit?: Plugin } };
const plugin = (): Plugin | null => {
  if (typeof window === "undefined") return null;
  const cap = (window as unknown as { Capacitor?: Cap }).Capacitor;
  return cap?.isNativePlatform?.() && cap.getPlatform?.() === "android" && cap.Plugins?.FamilienakteArbeit?.start ? cap.Plugins.FamilienakteArbeit : null;
};
// 2.28.120 (Nachtlauf): mehrere Nutzer zugleich (Nachtlauf über alle Stapel + Lesen je Stapel) – der Dienst endet erst, wenn alle fertig sind.
let nutzer = 0;
export const arbeitDienst = {
  moeglich: () => Boolean(plugin()),
  async start(text: string, titel = "Familienakte arbeitet") {
    const p = plugin(); if (!p) return;
    nutzer++;
    if (nutzer > 1) { await p.update({ text, titel }).catch(() => undefined); return; }
    await p.start({ titel, text }).catch(() => { nutzer = Math.max(0, nutzer - 1); });
  },
  async update(text: string, fortschritt?: number, gesamt?: number, titel?: string) { const p = plugin(); if (!p || !nutzer) return; await p.update({ text, fortschritt, gesamt, ...(titel ? { titel } : {}) }).catch(() => undefined); },
  async stop() { const p = plugin(); if (!p || !nutzer) return; nutzer--; if (nutzer > 0) return; await p.stop().catch(() => undefined); },
  /** Eine Mitteilung „fertig“ in der Leiste (nicht dauerhaft, Antippen öffnet die App); ältere Hüllen ohne die Methode: nichts. */
  async fertig(titel: string, text: string) { const p = plugin(); if (!p?.fertig) return; await p.fertig({ titel, text }).catch(() => undefined); },
};
