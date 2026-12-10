// B7 (HS2 10.12.2026) – Regel für alle Apps: je Vorgang genau EIN benannter Fortschrittsbalken (kein bloßes Drehen), am Ort des
// Vorgangs; nie zwei übereinander. Läuft ein Vorgang im Hintergrund (kein eigenes Fenster offen), steht er als je eine benannte
// Zeile oben in der Hülle. Diese Datei ist der Speicher dieser Zeilen (ohne Importe, ohne Oberfläche).
// Melden: direkt (`vorgangMelden`/`vorgangEnde`), per Ereignis `familienakte:vorgang` oder – aus einem eingebetteten Rahmen derselben
// Herkunft (Workflow PDF, Postfach, künftig Organizer) – per postMessage `{ typ: "fa-vorgang", id, name, n?, gesamt?, text?, ende? }`.

export type Vorgang = { id: string; name: string; n?: number; gesamt?: number; text?: string; seit: number };
export type VorgangMeldung = { id: string; name?: string; n?: number; gesamt?: number; text?: string; ende?: boolean };

export const VORGANG_EREIGNIS = "familienakte:vorgang";
let liste: Vorgang[] = [];
const hoerer = new Set<(l: Vorgang[]) => void>();
const sagen = () => { for (const h of hoerer) { try { h(liste); } catch { /* ein Hörer stört die anderen nicht */ } } };
const text = (s: unknown, max: number) => typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "";
const zahl = (z: unknown) => typeof z === "number" && Number.isFinite(z) && z >= 0 ? Math.floor(z) : undefined;

/** Meldet einen Vorgang oder seinen neuen Stand. Dieselbe Kennung = dieselbe Zeile (nie zwei für einen Vorgang). */
export function vorgangMelden(m: VorgangMeldung) {
  const id = text(m.id, 80);
  if (!id) return;
  if (m.ende) { vorgangEnde(id); return; }
  const alt = liste.find((v) => v.id === id);
  const name = text(m.name, 60) || alt?.name || "";
  if (!name) return;   // ohne Namen keine Zeile – ein Balken muss sagen, was läuft
  const gesamt = zahl(m.gesamt);
  const neu: Vorgang = { id, name, seit: alt?.seit ?? Date.now(), ...(gesamt ? { gesamt, n: Math.min(zahl(m.n) ?? 0, gesamt) } : {}), ...(text(m.text, 120) ? { text: text(m.text, 120) } : {}) };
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
  liste = [];
  return r;
}
