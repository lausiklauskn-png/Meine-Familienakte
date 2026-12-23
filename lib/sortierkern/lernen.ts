import type { Datei, FeldName, Korrektur, Lernregel } from "./typen.ts";
import { hatRechnungsMerkmal, lohnWoerter } from "./gehalt.ts";
import { ausgehend, istEigenerName } from "./ich.ts";
import { istTabellenkopf } from "./erkennen.ts";

/**
 * Lernen aus Bestätigtem (nie aus eigenen Vorschlägen): korrigiert oder bestätigt der Nutzer bei einer Datei
 * Kategorie, Art oder „betrifft“, gilt das als Beispiel für alle Dateien desselben Absenders.
 * Ein Absender, der umbenannt wird, nimmt seine Regeln mit.
 */
// Nur der Bereich wird je Absender gelernt. Nicht die Dokumentart (derselbe Absender schickt Rechnung, Mahnung, Vertrag –
// gemessen: Lernen der Art senkte die Treffer von 89 auf 80 %) und nicht „betrifft“ (ein Amt schreibt mehreren im Haushalt).
const LERNBAR = ["kategorie"] as const;
type Lernbar = (typeof LERNBAR)[number];
const lernbar = (f: FeldName): f is Lernbar => (LERNBAR as readonly string[]).includes(f);

export const schluessel = (absender: string) => absender.toLowerCase().replace(/\s+/g, " ").trim();

// 0.4.45 (Klaus 17.12.2026): die Texterkennung liest denselben Absender verschieden („KLSUWERK WERBETECHNIK“ statt „Kunstwerk Werbetechnik GmbH“).
// Unscharfer Abgleich: nur Buchstaben, Rechtsform weg, typische Verwechsler (0/O, 1/I/l, 5/S, 8/B, rn/m, vv/w) gleich, höchstens ein Viertel
// der Buchstaben anders und mindestens 8 Buchstaben. Ein so gefundener Absender macht eine Regel nie „sicher“ – nur ein Vorschlag zur Prüfung.
const RECHTSFORM_WORT = /\b(gmbh|mbh|ag|kg|ohg|ug|se|e\.?\s?v|co|und|&)\b/g;
function absenderForm(a: string): string {
  return a.toLowerCase().replace(RECHTSFORM_WORT, " ").replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/[1l|]/g, "i").replace(/5/g, "s").replace(/8/g, "b")
    .replace(/[^a-zäöüß]/g, "");
}
function abstand(a: string, b: string): number {
  const v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let vorher = v[0]; v[0] = i; for (let j = 1; j <= b.length; j++) { const t = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, vorher + (a[i - 1] === b[j - 1] ? 0 : 1)); vorher = t; } }
  return v[b.length];
}
/** Gleicher Absender trotz Lesefehlern der Texterkennung? (gleich geschrieben zählt nicht – dafür gilt `schluessel`) */
export function absenderAehnlich(a: string, b: string): boolean {
  const x = absenderForm(a), y = absenderForm(b);
  if (x.length < 8 || y.length < 8 || x === y && schluessel(a) === schluessel(b)) return false;
  return abstand(x, y) <= Math.floor(Math.max(x.length, y.length) / 4);
}
const ARBEIT = "Rente, Arbeit & Sozialversicherung";

export function lernen(regeln: Lernregel[], datei: Datei, k: Korrektur): Lernregel[] {
  if (!lernbar(k.feld)) return regeln;
  const abs = datei.felder.absender?.wert;
  if (!abs || abs === "unbekannt" || istTabellenkopf(abs) || /^eigenes foto/i.test(abs)) return regeln;
  // 2.28.125 (HS5/Klaus 18.12.): nie nach dem eigenen Namen/Empfänger lernen – er war nur fälschlich als Absender vorgeschlagen
  if (istEigenerName(abs, datei.volltext || datei.kopfText || "")) return regeln;
  // Punkt 7 (13.11.2026): nach Sache merken. Neben „Absender → Bereich“ wird „Absender + Vorschlag des Kerns → Bereich“ gemerkt;
  // derselbe Absender schreibt zu verschiedenen Sachen (Fachregel: die Sache entscheidet). Gemessen am Folgejahr eines Haushalts:
  // nach Absender 75 → 81 von 94 (5 schlechter), nach Sache 75 → 83 (1 schlechter).
  const sache = k.von && k.von !== "Archiv" ? k.von : undefined;
  let r = stimme(regeln, abs, undefined, k);
  if (sache) r = stimme(r, abs, sache, k);
  return r;
}

function stimme(regeln: Lernregel[], abs: string, sache: string | undefined, k: Korrektur): Lernregel[] {
  const s = schluessel(abs);
  const alt = regeln.find((r) => schluessel(r.wenn.absender) === s && r.feld === k.feld && (r.wenn.sache || undefined) === sache);
  // Stimmen statt Überschreiben: eine einzelne abweichende Eingabe kippt eine bestätigte Regel nicht (Fehlklick, falsche Wahl).
  const stimmen = { ...(alt?.stimmen || (alt ? { [alt.dann]: alt.anzahl } : {})) };
  stimmen[k.zu] = (stimmen[k.zu] || 0) + 1;
  const [dann, anzahl] = Object.entries(stimmen).sort((a, b) => b[1] - a[1])[0];
  const neu: Lernregel = { wenn: { absender: alt?.wenn.absender || abs, ...(sache ? { sache } : {}) }, feld: k.feld as Lernbar, dann, anzahl, stimmen };
  return alt ? regeln.map((r) => r === alt ? neu : r) : [...regeln, neu];
}

/** Regel anwenden, wenn der Absender (und bei einer Sach-Regel der Vorschlag des Kerns) passt und das Feld nicht vom Nutzer gesetzt ist. */
export function lernregelAnwenden(d: Datei, r: Lernregel) {
  if (!d.felder.absender || istEigenerName(r.wenn.absender, d.volltext || d.kopfText || "")) return;
  const gleich = schluessel(d.felder.absender.wert) === schluessel(r.wenn.absender);
  const aehnlich = !gleich && absenderAehnlich(d.felder.absender.wert, r.wenn.absender);
  if (!gleich && !aehnlich) return;
  // 0.4.45 (Klaus 17.12.): ein Absender, den du als Arbeitgeber eingeordnet hast (Bereich „Rente, Arbeit …“), schickt Gehalt – steht dazu ein
  // Lohnwort im Text (Lohnsteuer, Steuerklasse, Entgelt …), ist es eine Gehaltsabrechnung, nie eine Rechnung.
  if (r.feld === "kategorie" && r.dann === ARBEIT && !d.bestaetigt?.schriftstueck && d.felder.schriftstueck?.wert === "Rechnung" && lohnWoerter(d.volltext || d.kopfText || "") >= 1 && !hatRechnungsMerkmal(d.volltext || d.kopfText || ""))
    d.felder.schriftstueck = { wert: "Abrechnung", sicher: gleich && r.anzahl >= 2, grund: `Gehaltsabrechnung: „${r.wenn.absender}“ ist laut deinen Einordnungen Arbeitgeber${aehnlich ? ` (hier gelesen als „${d.felder.absender.wert}“)` : ""}`, quelle: "gelernt", vorher: d.felder.schriftstueck.wert };
  // Der unscharfe Abgleich gilt nur für diese Arbeitgeber-Regel (dort sichert das Lohnwort ab) – „Stadtwerke Nordheim“ ≈ „Stadtwerke Nordhorn“
  // wäre für den Bereich zu gewagt.
  if (!gleich) return;
  if (d.bestaetigt?.[r.feld]) return;
  const jetzt = d.felder[r.feld];
  const kernWert = jetzt ? (jetzt.quelle === "regel" ? jetzt.wert : jetzt.vorher) : undefined;
  const gegen = Object.entries(r.stimmen || {}).filter(([w]) => w !== r.dann).reduce((a, [, n]) => a + n, 0);
  if (r.wenn.sache) { if (kernWert !== r.wenn.sache) return; }
  // Die Regel nur nach Absender gilt, solange der Nutzer bei diesem Absender immer dasselbe gewählt hat; sonst entscheidet die Sache.
  else if (gegen > 0) return;
  if (jetzt?.wert === r.dann && jetzt.sicher) return;
  // Sicher erst bei mindestens zwei Stimmen und klarer Mehrheit; sonst nur ein Vorschlag, der zur Prüfung bleibt.
  const sicher = r.anzahl >= 2 && r.anzahl >= 2 * gegen;
  if (!sicher && jetzt?.sicher) return;
  // Eine sichere Erkennung des Kerns wird erst nach drei übereinstimmenden Antworten ohne Widerspruch überstimmt (Schutz vor Fehlbedienung).
  if (jetzt?.sicher && jetzt.quelle === "regel" && jetzt.wert !== r.dann && (r.anzahl < 3 || gegen > 0)) return;
  const bei = (r.wenn.sache ? `bei „${r.wenn.absender}“, wenn „${r.wenn.sache}“ vorgeschlagen war,` : `bei „${r.wenn.absender}“`);
  d.felder[r.feld] = { wert: r.dann, sicher, grund: `von dir gelernt: ${bei} ${r.anzahl === 1 ? "einmal" : `${r.anzahl}-mal`} so eingeordnet${gegen ? `, ${gegen}-mal anders` : ""}`, quelle: "gelernt", vorher: kernWert };
}

/** 0.4.45 (Klaus 17.12.: wiederkehrende Serien mit gelerntem Absender müssen ohne KI sicher sein): ein Absender, für den du schon Regeln hast
 *  (also mehrmals eingeordnet), gilt als bekannt – gleich geschrieben → sicher; von der Texterkennung anders gelesen („KLSUWERK“ ≈ „Kunstwerk“)
 *  → der gelernte Name als Vorschlag, sicher nur bei einer Lohnunterlage (Lohnwort im Text) und mindestens zwei Stimmen. */
export function absenderAusGelerntem(d: Datei, regeln: Lernregel[]) {
  const a = d.felder.absender; if (!a || d.bestaetigt?.absender || a.quelle === "du") return;
  const text = d.volltext || d.kopfText || "";
  regeln = regeln.filter((r) => !istTabellenkopf(r.wenn.absender) && !istEigenerName(r.wenn.absender, text)); // 2.28.125: der eigene Name ist nie ein „bekannter Absender“
  let best: Lernregel | undefined, gleich = false;
  for (const r of regeln) {
    if (schluessel(r.wenn.absender) === schluessel(a.wert)) { if (!gleich || r.anzahl > (best?.anzahl || 0)) { best = r; gleich = true; } }
    else if (!gleich && absenderAehnlich(a.wert, r.wenn.absender) && r.anzahl > (best?.anzahl || 0)) best = r;
  }
  if (!best) return;
  if (gleich) { if (!a.sicher && best.anzahl >= 2) d.felder.absender = { ...a, sicher: true, grund: `bekannter Absender: von dir ${best.anzahl}-mal eingeordnet` }; return; }
  const lohn = lohnWoerter(d.volltext || d.kopfText || "") >= 1 && !hatRechnungsMerkmal(d.volltext || d.kopfText || "");
  // Ohne Lohnwort nur ein Hinweis – der Name bleibt, sonst würden die Regeln des ähnlichen Absenders greifen („Stadtwerke Nordheim“ ≈ „Nordhorn“)
  if (!lohn || best.anzahl < 2) { d.felder.absender = { ...a, sicher: false, grund: `${a.grund} · ähnlich wie der bekannte Absender „${best.wenn.absender}“` }; return; }
  d.felder.absender = { wert: best.wenn.absender, sicher: true, grund: `bekannter Absender „${best.wenn.absender}“ (gelesen als „${a.wert}“)`, quelle: "gelernt", vorher: a.wert };
}

/** Eine Korrektur oder Bestätigung auf eine Datei anwenden. */
export function korrigieren(d: Datei, feld: FeldName, zu: string): Datei {
  const n: Datei = { ...d, felder: { ...d.felder }, bestaetigt: { ...d.bestaetigt, [feld]: true } };
  const alt = d.felder[feld];
  n.felder[feld] = { wert: zu, sicher: true, grund: alt && alt.wert === zu ? "von dir bestätigt" : `von dir korrigiert (vorher „${alt?.wert ?? "–"}“)`, quelle: "du" };
  return n;
}

/** Nach einer neuen Regel: auf alle schon gesiebten Dateien desselben Absenders anwenden. */
export function regelnAufAlle(dateien: Datei[], regeln: Lernregel[]): Datei[] {
  return dateien.map((d) => {
    if (d.stufe < 4) return d;
    const n: Datei = { ...d, felder: { ...d.felder } };
    absenderAusGelerntem(n, regeln);
    for (const r of regeln) if (r.feld !== "betrifft" || d.stufe >= 5) lernregelAnwenden(n, r);
    return n;
  });
}

/** 2.28.125 (HS5/Klaus 18.12.): Lernregeln, deren Absender der eigene Name ist (aus der Akte), werden verworfen – sie entstanden, als der eigene
 *  Name fälschlich als Absender vorgeschlagen und bestätigt wurde; ohne Akte zählt der Empfänger („Herrn …“) in den Briefen der Liste (`texte`). */
export const regelnOhneEigene = (regeln: Lernregel[], texte: string[] = []): Lernregel[] => {
  // 2.28.125 (HS5 08:30): eine Regel auf deinen Namen bleibt, wenn es in der Liste ausgehende Briefe von dir gibt
  const aus = texte.some((t) => ausgehend(t));
  return regeln.filter((r) => {
    if (istTabellenkopf(r.wenn.absender)) return false; // 0.4.54: „SV-Tage KV RV …“ war einmal als Absender bestätigt
    if (istEigenerName(r.wenn.absender)) return aus; // dein Name (aus der Akte): bleibt nur mit ausgehenden Briefen
    return !texte.some((t) => istEigenerName(r.wenn.absender, t) && !ausgehend(t)); // ohne Akte: der Empfänger eines Briefs der Liste
  });
};
