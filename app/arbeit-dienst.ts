/** Lange Arbeit (Sichern, Einlesen, Übergeben, Lesen) läuft bei dunklem Bildschirm weiter.
 *  Android: gemeinsamer Baustein der Pro-Apps (public/native/pro-hintergrund.js, Paket de.familyprojekt.hintergrund, Quelle Private Brain Pro) – Dauer-Meldung mit Stand
 *  und „Anhalten“, der Prozessor bleibt wach, und die Seite friert nicht ein. Windows: der Befehl `fa_wach` hält das System wach (der Bildschirm darf aus). Browser: läuft,
 *  solange die Seite lebt.
 *  Jede Aufgabe endet sicher: `mitDienst` meldet sich auch nach einem Fehler ab, und ein Dienst, der nicht antwortet, hält die Arbeit nie auf. */
type Aufgabe = { signal: AbortSignal; grund: string; geschuetzt?: boolean; stand(text?: string, i?: number, n?: number): void; titel(t: string): void; ende(): void };
type ProHintergrund = { verfuegbar(): boolean; beginnen(a: { art: string; titel: string; text?: string }): Promise<Aufgabe> };
type FertigPlugin = { fertig?(a: { titel: string; text: string }): Promise<unknown>; akku?(): Promise<{ eingeschraenkt?: boolean }>; akkuOeffnen?(): Promise<unknown> };
type Invoke = (c: string, a?: unknown) => Promise<unknown>;
type Fenster = { ProHintergrund?: ProHintergrund; Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: { FamilienakteArbeit?: FertigPlugin } }; __TAURI__?: { core?: { invoke?: Invoke } } };
const fenster = (): Fenster => typeof window === "undefined" ? {} : window as unknown as Fenster;
const hintergrund = (): ProHintergrund | null => { const h = fenster().ProHintergrund; return h?.verfuegbar() ? h : null; };
/** Windows-App (Tauri): Befehl `fa_wach`; Gegenprobe `__wachOhneWindows` = alter Stand (Windows tut nichts). */
const windowsWach = (): Invoke | null => (globalThis as { __wachOhneWindows?: boolean }).__wachOhneWindows ? null : fenster().__TAURI__?.core?.invoke || null;
let windowsNutzer = 0;

const arbeitPlugin = () => { const cap = fenster().Capacitor; return cap?.isNativePlatform?.() && cap.getPlatform?.() === "android" ? cap.Plugins?.FamilienakteArbeit : null; };

export type Arbeit = {
  /** Stand in der Mitteilung; der Titel wechselt nur, wenn er mitkommt. */
  stand(text: string, n?: number, gesamt?: number, titel?: string): void;
  /** Der Nutzer tippte in der Mitteilung „Anhalten“. Läuft nur Androids Tagesgrenze ab (6 Stunden), geht die Arbeit ohne Dienst weiter. */
  signal: AbortSignal; ende(): Promise<void>;
  /** Android ließ den Dienst nicht zu (App schon zu lange verdeckt): was jetzt beginnt, kann jederzeit einfrieren. Nur Android; sonst immer false. */
  verweigert(): boolean };
/** So lange wartet der Start höchstens auf den Dienst (und auf Androids Frage nach Mitteilungen), dann beginnt die Arbeit. */
const START_FRIST = 3000;
async function beginnen(art: string, titel: string, text = "", beiAnhalten?: (grund: string) => void): Promise<Arbeit> {
  const halt = new AbortController(); let zu = false;
  const h = hintergrund();
  if (!h) {
    const w = windowsWach(); let an = false;
    if (w) { an = true; if (++windowsNutzer === 1) await w("fa_wach", { an: true }).catch(() => undefined); }
    return { signal: halt.signal, verweigert: () => false, stand: () => undefined, ende: async () => { if (zu) return; zu = true; if (an && --windowsNutzer === 0) await w!("fa_wach", { an: false }).catch(() => undefined); } };
  }
  let da: Aufgabe | null = null, letzter: [string, number, number, string?] | null = null;
  const stand = (t: string, n = 0, gesamt = 0, neu?: string) => { letzter = [t, n, gesamt, neu]; if (!da || zu) return; if (neu) da.titel(neu); da.stand(t, n, gesamt); };
  const kommt = h.beginnen({ art, titel, text }).then((a) => {
    da = a; if (zu) { a.ende(); return; } // schon fertig, bevor der Dienst stand
    a.signal.addEventListener("abort", () => { if (a.grund !== "zeit") halt.abort(); beiAnhalten?.(a.grund); });
    if (letzter) stand(...letzter);
  }).catch(() => undefined);
  await Promise.race([kommt, new Promise<void>((r) => setTimeout(r, START_FRIST))]);
  return { signal: halt.signal, verweigert: () => da?.geschuetzt === false, stand, ende: async () => { if (zu) return; zu = true; da?.ende(); } };
}
/** Eine Aufgabe mit Dienst; er endet danach immer, auch nach einem Fehler. */
export async function mitDienst<T>(o: { art: string; titel: string; text?: string }, arbeit: (a: Arbeit) => Promise<T>): Promise<T> {
  if ((globalThis as { __hintergrundAlt?: boolean }).__hintergrundAlt) return arbeit( // Schalter nur für die Gegenprobe: ohne Dienst wie bis 2.28.144
    { signal: new AbortController().signal, verweigert: () => false, stand: () => undefined, ende: async () => undefined });
  const a = await beginnen(o.art, o.titel, o.text);
  try { return await arbeit(a); } finally { await a.ende(); }
}
/** Dienst für einen Ablauf, der über Ereignisse endet (Übergabe aus dem Organizer). Kommt so lange kein neuer Stand, endet er von selbst – ein verlorenes Ende hält das Gerät nie wach. */
export const OHNE_STAND_MS = 15 * 60_000;
/** `nurFortschritt`: nur `bewegt()` verlängert die Frist, nicht ein neuer Text oder Start. Lief sie ab, beginnt der Dienst erst wieder nach `bewegt()` oder `wecken()` (ein Tipp): Warten allein hält das Gerät nie wach. */
export function dienstOffen(o: { art: string; titel: string; nurFortschritt?: boolean; fristMs?: () => number; /** die Frist lief ab */ abgelaufen?: () => void }) {
  let a: Promise<Arbeit> | null = null, uhr: ReturnType<typeof setTimeout> | undefined, muede = false; const alt = () => !!(globalThis as { __dienstOhneFrist?: boolean }).__dienstOhneFrist; // Schalter: Gegenprobe
  const ende = () => { clearTimeout(uhr); const alt = a; a = null; void alt?.then((x) => x.ende()); };
  const streng = () => !!o.nurFortschritt && !alt(), weiter = () => { clearTimeout(uhr); uhr = setTimeout(() => { muede = streng(); ende(); o.abgelaufen?.(); }, o.fristMs?.() ?? OHNE_STAND_MS); };
  return {
    start(text = "") { if ((globalThis as { __hintergrundAlt?: boolean }).__hintergrundAlt) return; if (muede) return; const neu = !a; a ??= beginnen(o.art, o.titel, text); if (neu || !streng()) weiter(); },
    stand(text: string, n?: number, gesamt?: number) { if (!a) return; if (!streng()) weiter(); void a.then((x) => x.stand(text, n, gesamt)); },
    /** Es ging wirklich etwas voran. */
    bewegt() { muede = false; if (a) weiter(); },
    wecken() { muede = false; },
    ende, angehalten: async () => Boolean((await a)?.signal.aborted), aktiv: () => !!a,
  };
}

// 2.28.120 (Nachtlauf): mehrere Nutzer zugleich (Nachtlauf über alle Stapel + Lesen je Stapel) teilen sich eine Aufgabe – sie endet erst, wenn alle fertig sind.
let nutzer = 0, gemeinsam: Promise<Arbeit> | null = null; const anhalten = new Set<() => void>();
export const NUR_IN_DER_APP = "Bitte in der App anhalten – antippen öffnet sie.";
export const arbeitDienst = {
  moeglich: () => Boolean(hintergrund()),
  /** `halt`: was „Anhalten“ in der Mitteilung tut. Ohne einen Weg dafür sagt die Mitteilung, wo es geht. */
  async start(text: string, titel = "Familienakte arbeitet", halt?: () => void) {
    nutzer++; if (halt) anhalten.add(halt);
    if (gemeinsam) { (await gemeinsam).stand(text, 0, 0, titel); return; }
    gemeinsam = beginnen("lesen", titel, text, (grund) => {
      if (grund === "zeit" && !(globalThis as { __tagesgrenzeAlt?: boolean }).__tagesgrenzeAlt) return; // 2.28.146: Androids Tagesgrenze ist kein „Anhalten“ – der Lauf bleibt offen und geht weiter, sobald die App wach ist
      const l = [...anhalten]; for (const f of l) f(); void gemeinsam?.then((a) => a.stand(l.length ? "Hält an …" : NUR_IN_DER_APP)); });
    await gemeinsam;
  },
  async update(text: string, fortschritt?: number, gesamt?: number, titel?: string) { if (gemeinsam) (await gemeinsam).stand(text, fortschritt, gesamt, titel); },
  async stop() { if (!nutzer || --nutzer) return; const a = gemeinsam; gemeinsam = null; anhalten.clear(); await (await a)?.ende(); },
  /** Schränkt Android die App im Hintergrund ein? Nur in der Android-App; ältere Hüllen: nein. */
  async eingeschraenkt(): Promise<boolean> { return !!(await arbeitPlugin()?.akku?.().catch(() => null))?.eingeschraenkt; },
  async akkuOeffnen() { await arbeitPlugin()?.akkuOeffnen?.().catch(() => undefined); },
  /** Eine Mitteilung „fertig“ in der Leiste (nicht dauerhaft, Antippen öffnet die App); ältere Hüllen ohne die Methode: nichts. */
  async fertig(titel: string, text: string) { await arbeitPlugin()?.fertig?.({ titel, text }).catch(() => undefined); },
};
