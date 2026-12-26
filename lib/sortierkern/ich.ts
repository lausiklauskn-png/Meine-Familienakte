/** 2.28.125 (HS5/Klaus 18.12.): der eigene Name ist nie der Absender. Quellen: „du“ aus der Akte (`DO_RAHMEN.ich()` → `ichSetzen`) und das
 *  Empfängerfeld des Briefs („Herrn⏎Name“, „Frau Name“). Ohne Oberfläche, ohne Netz; die Anschrift kommt nie hierher. */
import { anzeigeName } from "./personen.ts";
export type Ich = { name: string; imText: (text: string) => { name: boolean; anschrift: boolean } };
let ICH: Ich | null = null;
export function ichSetzen(i: Ich | null | undefined) { ICH = i && i.name && typeof i.imText === "function" ? i : null; }
export const ichJetzt = (): Ich | null => ICH;

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/** Wörter eines Namens ohne Anrede/Titel („Herrn Dr. Erik Muster“ → erik, muster). */
const teile = (s: string) => norm(s).split(" ").filter((w) => w.length >= 2 && !/^(herrn?|frau|dr|prof|dipl|ing|von|van|der|den|und)$/.test(w));

/** Namen aus dem Empfängerfeld: „Herrn“/„Frau“ allein in einer Zeile → nächste Zeile, sonst der Rest der Zeile. */
export function empfaengerImText(text: string): string[] {
  const z = (text || "").slice(0, 2500).split("\n").map((l) => l.trim());
  const aus: string[] = [];
  z.forEach((l, i) => {
    const m = /^(?:herrn?|frau)\b\.?\s*(.*)$/i.exec(l); if (!m) return;
    const n = (m[1] || "").trim() || (z[i + 1] || "");
    if (n && teile(n).length >= 1 && !/\d{3,}/.test(n)) aus.push(n);
  });
  return aus;
}

const FIRMA = /\b(gmbh|ag|kg|ohg|e\.?\s?v|eg|se|mbh|ug|gbr|bank|kasse|amt|stadt|gemeinde|versicherung)\b/i;
/** Passt `wert` (alle Namenswörter) zu `name`? */
function passtZu(wert: string, name: string): boolean {
  const w = teile(wert); if (!w.length) return false;
  const n = new Set(teile(name)); return n.size > 0 && w.every((x) => n.has(x)) && (w.length >= 2 || n.size <= 2);
}
/** 2.28.125 (HS5/Klaus 08:30: „ich schreibe auch selbst Briefe und Rechnungen“): ausgehend = dein Name (aus der Akte) steht im Briefkopf oder in der
 *  Unterschrift/Fußzeile, und im Empfängerfeld steht jemand anderes. Ohne Akte (kein „ich“) nie ausgehend. */
export function ausgehend(text: string): boolean {
  if (!ICH) return false;
  const z = (text || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const empf = empfaengerImText(text);
  if (!empf.length || empf.some((e) => passtZu(e, ICH!.name) || passtZu(ICH!.name, e))) return false;
  const namens = new Set(teile(ICH.name));
  const zeileHat = (l: string) => { const t = new Set(teile(l)); return [...namens].every((x) => t.has(x)); };
  return z.slice(0, 6).some(zeileHat) || z.slice(-8).some(zeileHat);
}
/** true, wenn `wert` hier NICHT Absender sein darf: der Empfänger dieses Briefs („Herrn/Frau …“) oder dein Name, wenn der Brief an dich geht
 *  (nicht ausgehend). Firmen mit Rechtsform sind nie „eigen“. */
export function istEigenerName(wert: string | undefined, text = ""): boolean {
  if (!wert || FIRMA.test(wert) || !teile(wert).length) return false;
  wert = anzeigeName(wert); // 0.4.62: auch in einer anderen Schreibweise
  if (empfaengerImText(text).some((e) => passtZu(wert, e))) return true;
  return !!ICH && passtZu(wert, ICH.name) && !ausgehend(text);
}
/** Dein Name (aus der Akte), wenn der Brief ausgehend ist – sonst undefined. */
export const ausstellerIch = (text: string): string | undefined => (ausgehend(text) ? ICH!.name : undefined);

/** 2.28.128 (HS5/Klaus 19.12.): Lesefehler der Texterkennung wie in der Maske – Umlaute ohne Punkte, Großschrift, ein Zeichen anders (ab 5 Buchstaben),
 *  ein Name in zwei Stücke zerlegt („Nit zsche“). */
const falte = (s: string) => s.toLowerCase().replace(/ß/g, "ss").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
function fast(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, f = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++f > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return f + (a.length - i) + (b.length - j) <= 1;
}
/** Wörter einer Zeile, dazu je zwei benachbarte zusammengezogen („Nit zsche“ → „nitzsche“). */
const woerter = (z: string) => { const w = falte(z.replace(/([A-Za-zäöüß])\s([äöüÄÖÜ])\s?(?=[a-zäöüß])/g, "$1$2")).split(/[^a-z0-9]+/).filter(Boolean); return [...w, ...w.slice(1).map((x, k) => w[k] + x)]; };
/** Steht der Name `name` (alle Namenswörter) in der Zeile – mit Lesefehlern? */
export function nameNah(name: string, zeile: string): boolean {
  const n = teile(name).map(falte); if (n.length < 2) return false;
  const z = woerter(zeile); return n.every((t) => z.some((x) => fast(t, x)));
}
/** Zeilen des Anschriftfelds: nach „Herrn/Frau“ bzw. eine Namenszeile mit Straße/Hausnummer oder PLZ darunter (oben im Brief). */
export function anschriftfeldZeilen(text: string): string[] {
  const z = (text || "").slice(0, 2500).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 40), aus: string[] = [];
  z.forEach((l, i) => {
    const m = /^(?:herrn?|frau)\b\.?\s*(.*)$/i.exec(l);
    if (m) { aus.push((m[1] || "").trim() || z[i + 1] || ""); return; }
    const n1 = z[i + 1] || "", n2 = z[i + 2] || "";
    if (/^[A-ZÄÖÜ][^\d,:]{2,48}$/.test(l) && !FIRMA.test(l) && (/\d{1,4}\s*[a-z]?\s*$/i.test(n1) && /^\d{5}\s/.test(n2) || /^\d{5}\s/.test(n1))) aus.push(l);
    // einzeilig „Name, Straße 1, 12345 Ort“ – aber nicht die Rücksendezeile über einem Anschriftfeld („Firma, Am Werk 29d, 01234 Ort“ ⏎ „Herrn …“, 2.28.129)
    else if (/^[A-ZÄÖÜ][^\d]{2,48},\s*[^,]*\d[^,]*,\s*\d{5}\s/.test(l) && ((globalThis as { __werkstattAlt?: boolean }).__werkstattAlt || !z.slice(i + 1, i + 4).some((x) => /^(?:herrn?|frau|firma)\b/i.test(x)))) aus.push(l.split(",")[0]);
  });
  return aus.filter(Boolean);
}
/** Geht es ausdrücklich um jemand anderen (Patient/Kind/Schüler/„für: …“, „Ihr Sohn/Ihre Tochter …“)? Dann ist der Empfänger nur Elternteil/Vertreter. */
export function andererGemeint(text: string, name: string): boolean {
  const re = /(?:patient(?:in)?|pat\.|kind|schüler(?:in)?|versicherte[rs]?(?:\s+person)?|mitglied|teilnehmer(?:in)?|auszubildende[r]?|für|betrifft|betr\.|name des kindes)\s*:\s*([A-ZÄÖÜ][\wäöüß-]+(?:\s+[A-ZÄÖÜ][\wäöüß-]+)?)|(?:ihr(?:e[mnrs]?)?|euer|eure[mnrs]?)\s+(?:sohn(?:es)?|tochter|kind(?:es)?|enkel(?:in)?|vater|mutter|mann|frau|ehemann|ehefrau|partner(?:in)?)\s+([A-ZÄÖÜ][\wäöüß-]+)/gi;
  const eigen = teile(name).map(falte);
  for (const m of (text || "").matchAll(re)) { const roh = m[1] || m[2] || ""; if (!/^[A-ZÄÖÜ]/.test(roh)) continue; // (Flag i: nur echte Namen mit großem Anfang)
    const n = falte(roh); if (n && !n.split(/\s+/).every((x) => eigen.includes(x))) return true; }
  return false;
}
/** Dein Name (aus der Akte) steht im Anschriftfeld – auch mit Lesefehlern. Ohne Akte immer false. */
export function ichImAnschriftfeld(text: string): boolean {
  if (!ICH || ausgehend(text)) return false;
  const zeilen = [...new Set(anschriftfeldZeilen(text).map((z) => falte(z).replace(/[^a-z0-9]+/g, " ").trim()))];
  // zwei Empfänger im Anschriftfeld („Frau A / Frau B“, WG, Eheleute): gemeinsame Sache – dann nicht ohne Rückfrage „du“
  if (zeilen.length > 1) return false;
  const ich = ICH; return zeilen.some((z) => nameNah(ich.name, z)) && !andererGemeint(text, ich.name);
}

/** 2.28.128 (HS5/Klaus 19.12.): Antwort der Akte „um welche Person geht es?“ – nur Kennung, Name, Trefferarten, sicher (Anschrift/Nummern bleiben in der Akte) */
export type PersonTreffer = { id: string; name: string; treffer: string[]; sicher: boolean };
let PERSON_ABGLEICH: ((text: string) => PersonTreffer | null) | null = null;
export function personAbgleichSetzen(fn: ((text: string) => PersonTreffer | null) | null | undefined) { PERSON_ABGLEICH = typeof fn === "function" ? fn : null; }
/** Fragt die Akte; antwortet sie nicht oder unklar (Gleichstand), kommt null zurück */
export function personAbgleich(text: string): PersonTreffer | null {
  if (!PERSON_ABGLEICH) return null;
  try {
    const r = PERSON_ABGLEICH(text);
    return r && typeof r.name === "string" && r.name.trim() ? { id: String(r.id || ""), name: r.name.trim(), treffer: Array.isArray(r.treffer) ? r.treffer.map(String) : [], sicher: !!r.sicher } : null;
  } catch { return null; }
}
