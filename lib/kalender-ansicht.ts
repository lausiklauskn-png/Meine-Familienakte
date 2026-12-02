// Kalender-Ansichten (Klaus 02.12.2026, Vorschau „Kalender mit Ansichten“ aus der Plansitzung der Privaten Akte, Fassung 5: „So ist okay.“):
// Tag · Woche · 2 Wochen · 3 Wochen · Monat · Jahr, Termine „von – bis“ über mehrere Tage, 20 Farben je Termin. Rein, ohne DOM.

export type Ansicht = "tag" | "woche" | "w2" | "w3" | "monat" | "jahr";
export const ANSICHTEN: Array<{ id: Ansicht; wort: string; kurz: string }> = [
  { id: "tag", wort: "Tag", kurz: "Tag" }, { id: "woche", wort: "Woche", kurz: "Woche" }, { id: "w2", wort: "2 Wochen", kurz: "2 Wo." },
  { id: "w3", wort: "3 Wochen", kurz: "3 Wo." }, { id: "monat", wort: "Monat", kurz: "Monat" }, { id: "jahr", wort: "Jahr", kurz: "Jahr" },
];
export const istAnsicht = (x: unknown): x is Ansicht => ANSICHTEN.some((a) => a.id === x);

/** 20 Farben (Klaus: „jedes Thema eine eigene Farbe … 20 Farben … klick, klick“). Schlüssel werden gespeichert, nicht die Werte. */
export const FARBEN: Array<{ id: string; name: string; wert: string }> = [
  { id: "violett", name: "Violett", wert: "#5b3aa6" }, { id: "lila", name: "Lila", wert: "#8e44ad" }, { id: "flieder", name: "Flieder", wert: "#a78bdb" },
  { id: "pink", name: "Pink", wert: "#d0458f" }, { id: "beere", name: "Beere", wert: "#9c2f5e" }, { id: "rot", name: "Rot", wert: "#b43a3a" },
  { id: "koralle", name: "Koralle", wert: "#e0705a" }, { id: "orange", name: "Orange", wert: "#c8662a" }, { id: "bernstein", name: "Bernstein", wert: "#d9951f" },
  { id: "senf", name: "Senf", wert: "#b07f0a" }, { id: "oliv", name: "Oliv", wert: "#7a8a2a" }, { id: "gruen", name: "Grün", wert: "#3f8a3a" },
  { id: "mint", name: "Mint", wert: "#3aa889" }, { id: "petrol", name: "Petrol", wert: "#0b7f7a" }, { id: "tuerkis", name: "Türkis", wert: "#1a9fb8" },
  { id: "himmel", name: "Himmelblau", wert: "#4a90d9" }, { id: "blau", name: "Blau", wert: "#2f6fb3" }, { id: "marine", name: "Marine", wert: "#24427a" },
  { id: "braun", name: "Braun", wert: "#7d5634" }, { id: "grau", name: "Grau", wert: "#6b6f7e" },
];
export const istFarbe = (x: unknown): x is string => typeof x === "string" && FARBEN.some((f) => f.id === x);
/** Farbe eines Eintrags: eigene Wahl, sonst nach Art (Frist rot, Aufgabe blau, freie Erinnerung violett). */
export function farbWert(farbe: unknown, art: "frist" | "aufgabe" | "erinnerung" = "aufgabe"): string {
  const f = FARBEN.find((x) => x.id === farbe); if (f) return f.wert;
  return art === "frist" ? "#b43a3a" : art === "erinnerung" ? "#5b3aa6" : "#2f6fb3";
}
/** Farbpunkte in zwei gleich langen Reihen über die ganze Breite; je Punkt mindestens `feld` px Tippfläche. Passt nicht alles,
 *  fallen Farben weg – nie eine halbe Reihe (Klaus: „immer eine glatte Zahl“). */
export function farbReihen(breite: number, feld = 30): { jeReihe: number; zeigen: number } {
  const jeReihe = Math.max(4, Math.min(FARBEN.length / 2, Math.floor(breite / feld)));
  return { jeReihe, zeigen: jeReihe * 2 };
}

const d = (t: string) => new Date(`${t}T12:00`);
export const tagKey = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
export const plusTage = (t: string, n: number) => { const x = d(t); x.setDate(x.getDate() + n); return tagKey(x); };
export const montagVon = (t: string) => plusTage(t, -((d(t).getDay() + 6) % 7));
export const tageZwischenEin = (a: string, b: string) => Math.round((d(b).getTime() - d(a).getTime()) / 864e5);

/** Zeitraum einer Ansicht um den Bezugstag (erster und letzter Tag, beide eingeschlossen). */
export function zeitraum(ansicht: Ansicht, bezug: string): [string, string] {
  if (ansicht === "tag") return [bezug, bezug];
  if (ansicht === "woche" || ansicht === "w2" || ansicht === "w3") { const a = montagVon(bezug); return [a, plusTage(a, ansicht === "woche" ? 6 : ansicht === "w2" ? 13 : 20)]; }
  const x = d(bezug);
  if (ansicht === "monat") return [tagKey(new Date(x.getFullYear(), x.getMonth(), 1)), tagKey(new Date(x.getFullYear(), x.getMonth() + 1, 0))];
  return [`${x.getFullYear()}-01-01`, `${x.getFullYear()}-12-31`];
}
/** ‹ › : um einen ganzen Zeitraum weiter (Tag, Woche, 2/3 Wochen, Monat, Jahr). */
export function schritt(ansicht: Ansicht, bezug: string, n: number): string {
  if (ansicht === "tag") return plusTage(bezug, n);
  if (ansicht === "woche") return plusTage(bezug, 7 * n);
  if (ansicht === "w2") return plusTage(bezug, 14 * n);
  if (ansicht === "w3") return plusTage(bezug, 21 * n);
  const x = d(bezug);
  if (ansicht === "monat") return tagKey(new Date(x.getFullYear(), x.getMonth() + n, 1));
  return tagKey(new Date(x.getFullYear() + n, 0, 1));
}
/** Kalenderwoche nach ISO 8601. */
export function kw(t: string): number { const x = d(t); x.setDate(x.getDate() + 3 - ((x.getDay() + 6) % 7)); const j = new Date(x.getFullYear(), 0, 4); return 1 + Math.round(((x.getTime() - j.getTime()) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7); }

/** Ein Termin mit Beginn und (bei mehreren Tagen) letztem Tag. */
export type Spanne = { id: string; von: string; bis: string };
export const imRaum = (e: Spanne, a: string, b: string) => e.von <= b && e.bis >= a;
/** Letzter Tag eines Termins: „bis“ nur, wenn gültig und nach dem Beginn. */
export function bisTag(von: string, bis: unknown): string { return typeof bis === "string" && /^\d{4}-\d{2}-\d{2}$/.test(bis) && bis > von ? bis : von; }

/** Balken einer Woche: jeder Termin, der die Woche berührt, als Stück mit Spalte (0–6), Länge und Bahn. Mehrtägige zuerst,
 *  damit sie oben durchgehen; Bahnen der Reihe nach vergeben, ohne Überlappung. */
export function wochenBalken<T extends Spanne>(eintraege: T[], montag: string): Array<{ e: T; spalte: number; laenge: number; bahn: number; weiterLinks: boolean; weiterRechts: boolean }> {
  const ende = plusTage(montag, 6);
  const stuecke = eintraege.filter((e) => imRaum(e, montag, ende))
    .sort((x, y) => Number(y.bis > y.von) - Number(x.bis > x.von) || x.von.localeCompare(y.von))
    .map((e) => { const a = e.von < montag ? montag : e.von, b = e.bis > ende ? ende : e.bis; return { e, spalte: tageZwischenEin(montag, a), laenge: tageZwischenEin(a, b) + 1, bahn: 0, weiterLinks: e.von < montag, weiterRechts: e.bis > ende }; });
  const bahnen: Array<Array<{ spalte: number; laenge: number }>> = [];
  for (const s of stuecke) { let k = 0; while ((bahnen[k] || []).some((o) => s.spalte < o.spalte + o.laenge && o.spalte < s.spalte + s.laenge)) k++; (bahnen[k] ||= []).push(s); s.bahn = k; }
  return stuecke;
}
