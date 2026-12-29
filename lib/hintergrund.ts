// B7 (HS2 10.12.2026) – Regel für alle Apps: je Vorgang genau EIN benannter Fortschrittsbalken (kein bloßes Drehen), am Ort des
// Vorgangs; nie zwei übereinander. Läuft ein Vorgang im Hintergrund (kein eigenes Fenster offen), steht er als je eine benannte
// Zeile oben in der Hülle. Diese Datei ist der Speicher dieser Zeilen (ohne Importe, ohne Oberfläche).
// Melden: direkt (`vorgangMelden`/`vorgangEnde`), per Ereignis `familienakte:vorgang` oder – aus einem eingebetteten Rahmen derselben
// Herkunft (Workflow PDF, Postfach, künftig Organizer) – per postMessage `{ typ: "fa-vorgang", id, name, n?, gesamt?, text?, ende? }`.

export type VorgangLink = { text: string; ziel: string };
/** `fertig` (Paket 119 Punkt 9): kein Balken mehr, die Zeile ist eine Meldung mit Link (z. B. „Im Organizer ansehen“) und ×. */
/** `steuern` (2.28.122): die Zeile trägt „Anhalten“ bzw. „Weiter“ – der Tipp sendet das Ereignis VORGANG_STEUERN `{ id, was }`. */
export type Vorgang = { id: string; name: string; n?: number; gesamt?: number; text?: string; /** 2.28.123: kurze Zeile, `text` dann hinter ▾ */ kurz?: string; seit: number; fertig?: boolean; link?: VorgangLink; steuern?: "anhalten" | "weiter"; /** 2.28.147: Wort am Knopf, wenn „Weiter“ nicht alles sagt */ knopf?: string };
export type VorgangMeldung = { id: string; name?: string; n?: number; gesamt?: number; text?: string; kurz?: string; ende?: boolean; fertig?: boolean; link?: VorgangLink; steuern?: "anhalten" | "weiter"; knopf?: string };
export const VORGANG_STEUERN = "familienakte:vorgang-steuern";
/** Tipp auf den Link einer fertigen Zeile: Ereignis mit `{ id, ziel }`; die Hülle entscheidet, welche Ziele sie kennt. */
export const VORGANG_ZIEL = "familienakte:vorgang-ziel";

export const VORGANG_EREIGNIS = "familienakte:vorgang";
let liste: Vorgang[] = [];
const hoerer = new Set<(l: Vorgang[]) => void>();
const sagen = () => { for (const h of hoerer) { try { h(liste); } catch { /* ein Hörer stört die anderen nicht */ } } };
const text = (s: unknown, max: number) => typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "";
const zahl = (z: unknown) => typeof z === "number" && Number.isFinite(z) && z >= 0 ? Math.floor(z) : undefined;

/** Meldet einen Vorgang oder seinen neuen Stand. Dieselbe Kennung = dieselbe Zeile (nie zwei für einen Vorgang). */
/** 2.28.124 (Regel „Fortschritt“, nie zwei Anzeigen für denselben Vorgang): ein Vorgang, der Teil eines größeren ist, schweigt, solange
 *  der größere seine eigene Zeile zeigt (z. B. „Eingang lesen“ während „Aus dem Organizer übernehmen“). Zähler je Kennung. */
const stumm = new Map<string, number>();
export function vorgangStumm(id: string, an: boolean) {
  const n = (stumm.get(id) || 0) + (an ? 1 : -1);
  if (n > 0) stumm.set(id, n); else stumm.delete(id);
  if (an) vorgangEnde(id);
}
export function vorgangMelden(m: VorgangMeldung) {
  const id = text(m.id, 80);
  if (!id || stumm.has(id)) return;
  if (m.ende) { vorgangEnde(id); return; }
  const alt = liste.find((v) => v.id === id);
  const name = text(m.name, 60) || alt?.name || "";
  if (!name) return;   // ohne Namen keine Zeile – ein Balken muss sagen, was läuft
  const gesamt = zahl(m.gesamt);
  const link = m.link && typeof m.link === "object" && text(m.link.text, 40) && /^[a-z0-9:-]{1,40}$/.test(String(m.link.ziel)) ? { text: text(m.link.text, 40), ziel: String(m.link.ziel) } : undefined;
  const neu: Vorgang = { id, name, seit: alt?.seit ?? Date.now(), ...(gesamt && !m.fertig ? { gesamt, n: Math.min(zahl(m.n) ?? 0, gesamt) } : {}), ...(text(m.text, 120) ? { text: text(m.text, 120) } : {}), ...(!m.fertig && text(m.kurz, 60) ? { kurz: text(m.kurz, 60) } : {}),
    ...(m.fertig === true ? { fertig: true, ...(link ? { link } : {}) } : {}), ...(!m.fertig && (m.steuern === "anhalten" || m.steuern === "weiter") ? { steuern: m.steuern, ...(text(m.knopf, 40) ? { knopf: text(m.knopf, 40) } : {}) } : {}) };
  liste = alt ? liste.map((v) => v.id === id ? neu : v) : [...liste, neu];
  sagen();
}
export function vorgangEnde(id: string) {
  const vorher = liste.length; liste = liste.filter((v) => v.id !== id);
  if (liste.length !== vorher) sagen();
}
export const vorgaenge = () => liste;
export function vorgaengeAbonnieren(fn: (l: Vorgang[]) => void) { hoerer.add(fn); return () => { hoerer.delete(fn); }; }
/** Anteil 0–1 oder null (unbestimmt: Menge noch nicht bekannt). */
export const anteil = (v: { n?: number; gesamt?: number }) => v.gesamt ? Math.min(1, (v.n || 0) / v.gesamt) : null;

/** Hört auf Ereignisse und Nachrichten aus Rahmen derselben Herkunft. Einmal beim Start der Hülle. */
export function vorgaengeAnbinden(fenster: Window) {
  const ereignis = (e: Event) => { const d = (e as CustomEvent<VorgangMeldung>).detail; if (d && typeof d === "object") vorgangMelden(d); };
  const nachricht = (e: MessageEvent) => {
    if (e.origin !== fenster.location.origin) return;
    const d = e.data as (VorgangMeldung & { typ?: string }) | null;
    if (!d || typeof d !== "object" || d.typ !== "fa-vorgang") return;
    // Rahmen bekommen einen eigenen Namensraum: ein Rahmen kann keine Zeile der Akte beenden oder überschreiben.
    vorgangMelden({ ...d, id: `rahmen:${text(d.id, 60)}` });
  };
  fenster.addEventListener(VORGANG_EREIGNIS, ereignis);
  fenster.addEventListener("message", nachricht);
  return () => { fenster.removeEventListener(VORGANG_EREIGNIS, ereignis); fenster.removeEventListener("message", nachricht); };
}

export function runHintergrundSelfTests() {
  liste = [];
  const r: Array<{ label: string; passed: boolean }> = [];
  vorgangMelden({ id: "a", name: "Sicherung", n: 3, gesamt: 10 });
  vorgangMelden({ id: "a", n: 4, gesamt: 10 });
  r.push({ label: "eine Zeile je Vorgang, Name bleibt", passed: liste.length === 1 && liste[0].name === "Sicherung" && liste[0].n === 4 });
  vorgangMelden({ id: "b", text: "ohne Namen" });
  r.push({ label: "ohne Namen keine Zeile", passed: liste.length === 1 });
  vorgangMelden({ id: "b", name: "Eingang lesen" });
  r.push({ label: "zweiter Vorgang = zweite Zeile, unbestimmt", passed: liste.length === 2 && anteil(liste[1]) === null });
  vorgangMelden({ id: "a", ende: true });
  r.push({ label: "Ende nimmt nur diese Zeile", passed: liste.length === 1 && liste[0].id === "b" });
  vorgangMelden({ id: "b", name: "Eingang lesen", fertig: true, text: "✓ 3 Teile", link: { text: "Im Organizer ansehen", ziel: "organizer" } });
  r.push({ label: "fertig: dieselbe Zeile, ohne Balken, mit Link", passed: liste.length === 1 && liste[0].fertig === true && anteil(liste[0]) === null && liste[0].link?.ziel === "organizer" });
  vorgangMelden({ id: "c", name: "Fremd", fertig: true, link: { text: "x", ziel: "javascript:alert(1)" } });
  r.push({ label: "Link-Ziel nur als Kennwort", passed: !liste.find((v) => v.id === "c")?.link });
  liste = [];
  return r;
}
