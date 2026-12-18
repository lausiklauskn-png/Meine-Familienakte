/** 2.28.125 (HS5/Klaus 18.12.): der eigene Name ist nie der Absender. Quellen: „du“ aus der Akte (`DO_RAHMEN.ich()` → `ichSetzen`) und das
 *  Empfängerfeld des Briefs („Herrn⏎Name“, „Frau Name“). Ohne Oberfläche, ohne Netz; die Anschrift kommt nie hierher. */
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
  if (empfaengerImText(text).some((e) => passtZu(wert, e))) return true;
  return !!ICH && passtZu(wert, ICH.name) && !ausgehend(text);
}
/** Dein Name (aus der Akte), wenn der Brief ausgehend ist – sonst undefined. */
export const ausstellerIch = (text: string): string | undefined => (ausgehend(text) ? ICH!.name : undefined);
