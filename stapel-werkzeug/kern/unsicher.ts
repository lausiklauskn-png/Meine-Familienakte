/**
 * Weniger unsichere Wörter (2.28.115 Block G, Klaus 10.12.2026: zu viel rot unterstrichen). Die Texterkennung meldet je Wort eine Sicherheit;
 * unter der Grenze des Lesekerns galt bisher jedes Wort als unsicher. Jetzt:
 *  • Wichtige Angaben bleiben immer markiert, wenn sie unter der Grenze liegen: alles mit Ziffern (Datum, Betrag, IBAN, Zeichen, Nummern,
 *    Kennzeichen), Zeichen wie € @ / und Wörter, die nicht im Wörterbuch stehen (Namen, Orte, Fachwörter – dort kann die Erkennung raten).
 *  • Bekannte Wörter (kleine Grundliste deutscher Briefwörter + Wörter, die auf derselben Seite sicher erkannt wurden) werden nicht mehr
 *    markiert (ab 4 Buchstaben immer, kürzere ab mittlerer Sicherheit) – „Sehr geehrte“, „Rechnung“, „bitte“ sind fast nie falsch.
 *  • Wichtige Angaben (Ziffern) brauchen WICHTIG_AB, auch über der Grenze des Lesekerns. Verwechselte Zeichen: zeichenBerichtigen.
 * Ohne Importe; die App ruft es in ihrer Texterkennung auf.
 */

/** Wie weit unter der Grenze ein bekanntes Wort noch als sicher gilt (Prozentpunkte). Darunter: markiert. */
export const MITTEL_ABSTAND = 25;
/** Wichtige Angaben (Ziffern: Datum, Betrag, Nummer) gelten erst ab dieser Sicherheit als sicher – auch über der Grenze des Lesekerns
 *  (Messung 10.12.: falsch gelesene Daten kamen mit 66–78 % Sicherheit, z. B. „30.12.2028“ statt „30.12.2026“). */
export const WICHTIG_AB = 80;
/** Ab dieser Sicherheit zählt ein Wort derselben Seite als „bekannt“ (Seiten-Wörterbuch). */
export const BEKANNT_AB = 85;

// Häufige Wörter in Briefen, Rechnungen, Bescheiden (klein, ohne Satzzeichen). Absichtlich keine Namen und keine Zahlwörter.
const GRUND = `der die das und oder in im am an auf aus bei mit nach von vom zu zum zur für über unter vor bis seit durch gegen ohne um als wie
ein eine einen einem einer eines kein keine ist sind war waren wird werden wurde wurden hat haben hatte sein seine ihre ihr ihnen ihren ihrem
ihres sie wir uns unser unsere unseren unserem unserer es er man sich nicht auch noch nur schon sehr bitte danke dank vielen herzlichen
freundlichen freundliche grüßen gruß grüße geehrte geehrter geehrten damen herren herr herrn frau familie liebe lieber hallo
mit freundlichen ihnen dieser diese dieses diesem diesen jener welche welcher wenn dann daher dass damit wegen sowie bzw usw ggf evtl
rechnung rechnungsnummer betrag gesamtbetrag summe netto brutto mwst ust mehrwertsteuer zahlung zahlen zahlbar überweisung überweisen
konto kontonummer bankverbindung iban bic bank kreditinstitut lastschrift abbuchung einzug fällig fälligkeit frist fristen termin termine
datum tag monat jahr jahre jahres monats monatlich jährlich quartal woche heute morgen gestern januar februar märz april mai juni juli
august september oktober november dezember montag dienstag mittwoch donnerstag freitag samstag sonntag
kunde kunden kundennummer vertrag vertragsnummer vertrages versicherung versicherungsnummer police beitrag beiträge leistung leistungen
antrag anträge bescheid bescheinigung mitteilung schreiben brief briefe anlage anlagen seite seiten betreff zeichen aktenzeichen
unser ihr nummer nr telefon fax mail email internet adresse anschrift straße str weg platz postfach postleitzahl ort
abrechnung jahresabrechnung abschlag abschläge verbrauch zählerstand strom gas wasser heizung miete nebenkosten wohnung haus
steuer steuern finanzamt einkommensteuer steuernummer erstattung nachzahlung einspruch widerspruch rechtsbehelfsbelehrung
gemeinde stadt amt behörde landratsamt grundsteuer kfz fahrzeug inspektion werkstatt auftrag angebot kostenvoranschlag
kosten gebühr gebühren preis preise position menge einzelpreis gesamtpreis rabatt skonto mahnung erinnerung zahlungserinnerung
bestätigen bestätigung bitten bitte prüfen prüfung erhalten erhalt mitteilen teilen informieren information informationen
fragen frage erreichen erreichbar werktags uhr kundenservice service ansprechpartner sachbearbeiter sachbearbeiterin
folgende folgenden folgendes angegebenen angegebene beigefügten beigefügte unterlagen angaben hinweis hinweise hinweisen beachtung
übersicht berechnung entnehmen entnehmen sie innerhalb eingelegt eingereicht einreichen werden kann können muss müssen soll sollen
sollten möchten möchte wünschen wir uns freuen ihr ihre ihrem bezug bezogen gemäß laut entsprechend vereinbart vereinbarung
neu neue neuen alt alte gültig gültigkeit ab bis zum spätestens sofort bereits weiterhin außerdem zusätzlich insgesamt jeweils
gesamt teil teile ende anfang beginn änderung änderungen anpassung beitragsanpassung hausrat haftpflicht kranken krankenkasse
dank mfg ag gmbh kg ev e.v ohg ug`;
export const GRUNDWOERTER: ReadonlySet<string> = new Set(GRUND.split(/\s+/).filter(Boolean));

/** Wort für den Vergleich: klein, Satzzeichen am Rand weg. */
export const wortKern = (w: string) => w.toLocaleLowerCase("de").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Wichtige Angabe: bleibt markiert, wenn die Erkennung unsicher ist. Satzzeichen am Rand zählen nicht (2.28.120: „Kunden/“, „(GmbH)“). */
export function wichtigesWort(w: string): boolean { const t = w.trim().replace(/^[^\p{L}\p{N}€@§%]+|[^\p{L}\p{N}€@§%]+$/gu, ""); return /\p{N}/u.test(t) || /[€@§%]/.test(t) || /^\p{Lu}{1,3}-?\p{Lu}{0,2}$/u.test(t); }

// ---------- Wörterbuch des Lesens (2.28.120, Klaus' Tablet-Test der 119: 188 bzw. 697 unsichere Wörter je Stapel) ----------
// Sicher erkannte Wörter ALLER Seiten (über den Stapel hinweg, nicht nur dieselbe Seite) und vom Nutzer als richtig bestätigte Wörter.
// Die App füllt die bestätigten beim Start aus ihrem Speicher (woerterbuchErgaenzen); nur auf dem Gerät, ohne Namen der Herkunft.
const LAUF = new Set<string>();
export const WOERTERBUCH_MAX = 20000;
/** Wörter ins Wörterbuch des Lesens (ab 3 Buchstaben, ohne Ziffern). */
export function woerterbuchErgaenzen(woerter: Iterable<string>): void {
  for (const w of woerter) {
    const k = wortKern(String(w)); if (k.length < 3 || /\p{N}/u.test(k)) continue;
    if (LAUF.has(k)) continue;
    if (LAUF.size >= WOERTERBUCH_MAX) { const alt = LAUF.values().next().value; if (alt !== undefined) LAUF.delete(alt); }
    LAUF.add(k);
  }
}
export const woerterbuchLeeren = () => LAUF.clear();
export const woerterbuchGroesse = () => LAUF.size;
/** Zusammengesetztes Wort aus bekannten Teilen (je ≥ 4 Buchstaben, Fugen-s erlaubt): „Beitragsrechnung“, „Kundenservice“. */
function zusammengesetzt(k: string, bekannt: ReadonlySet<string>, tiefe = 0): boolean {
  if (k.length < 8 || tiefe > 1) return false;
  const hat = (t: string) => GRUNDWOERTER.has(t) || bekannt.has(t) || LAUF.has(t);
  for (let i = 4; i <= k.length - 4; i++) {
    const links = k.slice(0, i), rechts = k.slice(i);
    if (!hat(links) && !(links.endsWith("s") && hat(links.slice(0, -1)))) continue;
    if (hat(rechts) || zusammengesetzt(rechts, bekannt, tiefe + 1)) return true;
  }
  return false;
}
/** Bekanntes Wort: Grundliste, Seiten-Wörterbuch, Wörterbuch des Lesens oder aus bekannten Teilen zusammengesetzt. */
export function bekanntesWort(k: string, bekannt: ReadonlySet<string> = new Set()): boolean {
  return k.length >= 2 && (GRUNDWOERTER.has(k) || bekannt.has(k) || LAUF.has(k) || zusammengesetzt(k, bekannt));
}

/**
 * Je Wort einer Seite: unsicher markieren? `sicherheit` 0–100, `grenze` wie der Lesekern (z. B. 63). `seite` = alle Wörter der Seite
 * (für das Seiten-Wörterbuch; ohne Angabe nur die Grundliste).
 */
export function unsicherMarkieren(wort: string, sicherheit: number, grenze: number, bekannt: ReadonlySet<string> = new Set()): boolean {
  if (!/[\p{L}\p{N}]/u.test(wort)) return false;
  if (wichtigesWort(wort)) return sicherheit < Math.max(grenze, WICHTIG_AB);
  if (sicherheit >= grenze) return false;
  const k = wortKern(wort);
  // 2.28.120: ein einzelner Buchstabe (Strich, Punkt, Rauschen als „i“, „l“, „|“) ist kein Wort, das man prüfen müsste
  if (k.length < 2) return false;
  // bekanntes Wort: ab 4 Buchstaben nie (die Erkennung trifft so ein Wort kaum zufällig), kürzere ab mittlerer Sicherheit
  if (bekanntesWort(k, bekannt) && (k.length >= 4 || sicherheit >= grenze - MITTEL_ABSTAND)) return false;
  return true;
}

/** Seiten-Wörterbuch: Wörter (ab 3 Buchstaben, ohne Ziffern), die auf der Seite mit hoher Sicherheit erkannt wurden. */
export function seitenWoerter(woerter: Array<{ text?: string; confidence?: number }>): Set<string> {
  const s = new Set<string>();
  for (const w of woerter) { const k = wortKern(String(w.text || "")); if (k.length >= 3 && !/\p{N}/u.test(k) && (w.confidence ?? 0) >= BEKANNT_AB) s.add(k); }
  woerterbuchErgaenzen(s); // 2.28.120: auch für die folgenden Seiten des Stapels
  return s;
}

// ---------- Schlecht gelesene Seite (2.28.120) ----------
/** Ab so vielen unsicheren Wörtern (und diesem Anteil) gilt eine Seite als schlecht gelesen. */
export const SCHLECHT_AB = 15, SCHLECHT_ANTEIL = 0.12;
/** Eine schlecht gelesene Seite (z. B. 50 von 170 Wörtern unsicher) hat nicht 50 Stellen zum Prüfen, sondern ein Problem: sie sollte neu
 *  gelesen werden („Genau“ oder „Text mit KI prüfen“). Dann bleiben nur wichtige Angaben markiert (Ziffern, Beträge, Daten, Zeichen);
 *  `schlecht` = Zahl der vorher unsicheren Wörter (für den Hinweis an der Seite). Gute Seiten bleiben unverändert. */
export function unsicherVerdichten<Z extends { text: string; unsicher?: Array<{ s: number; l: number; b?: unknown }> }>(zeilen: Z[]): { zeilen: Z[]; schlecht: number } {
  const unsicher = zeilen.reduce((n, z) => n + (z.unsicher?.length || 0), 0);
  const woerter = zeilen.reduce((n, z) => n + z.text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length, 0);
  if (unsicher < SCHLECHT_AB || unsicher / Math.max(1, woerter) < SCHLECHT_ANTEIL) return { zeilen, schlecht: 0 };
  return {
    schlecht: unsicher,
    zeilen: zeilen.map((z) => { if (!z.unsicher?.length) return z; const u = z.unsicher.filter((x) => wichtigesWort(z.text.slice(x.s, x.s + x.l))); return { ...z, unsicher: u.length ? u : undefined }; }),
  };
}

// ---------- Vorhandene Textschicht (2.28.120: Epson „durchsuchbare PDF“) ----------
/** Taugt die Textschicht einer Seite? Anteil echter Wörter (Grundliste/Wörterbuch) und Buchstaben. Gut → übernehmen, kein eigenes
 *  Lesen; schlecht oder leer → die App liest nur diese Seite selbst. `anteil` = Anteil bekannter Wörter. */
export function textschichtTaugt(text: string): { taugt: boolean; anteil: number; woerter: number } {
  const roh = text.replace(/\s+/g, " ").trim();
  const zeichen = roh.replace(/\s/g, ""); if (zeichen.length < 40) return { taugt: false, anteil: 0, woerter: 0 };
  const buchst = (zeichen.match(/[\p{L}\p{N}]/gu) || []).length / zeichen.length;
  const w = roh.split(" ").map(wortKern).filter((k) => k.length >= 2 && /\p{L}/u.test(k));
  if (w.length < 6) return { taugt: false, anteil: 0, woerter: w.length };
  const echt = w.filter((k) => bekanntesWort(k) || (k.length >= 4 && /^[a-zäöüß-]+$/.test(k) && /[aeiouäöüy]/.test(k) && !/[bcdfghjklmnpqrstvwxz]{5}/.test(k))).length / w.length;
  const bekannt = w.filter((k) => bekanntesWort(k)).length / w.length;
  return { taugt: buchst >= 0.7 && bekannt >= 0.08 && echt >= 0.55, anteil: bekannt, woerter: w.length };
}
/** Unsichere Wörter einer übernommenen Textschicht – über das Wörterbuch: nur Wörter, die nicht wie ein Wort aussehen
 *  (Ziffern und Buchstaben gemischt wie „Rechn1ung“, verwechselte Zeichen, fünf Mitlaute hintereinander). Lage = Stelle im Zeilentext. */
export function textschichtUnsicher(text: string): Array<{ s: number; l: number }> {
  const aus: Array<{ s: number; l: number }> = [];
  for (const m of text.matchAll(/\S+/g)) {
    const w = m[0], k = wortKern(w); if (k.length < 3 || bekanntesWort(k)) continue;
    const zb = zeichenBerichtigen(w);
    const gemischt = /\p{L}/u.test(k) && /\p{N}/u.test(k) && !/^\d+[a-z]?$/i.test(k) && !/^[a-z]{1,3}\d/i.test(k) && !/^\d+(er|te|ten|st|nd)$/i.test(k);
    if (zb.geaendert || zb.zweifel || gemischt || /[bcdfghjklmnpqrstvwxz]{5}/i.test(k) || /\p{Ll}\p{Lu}\p{Ll}/u.test(w)) aus.push({ s: m.index || 0, l: w.length });
  }
  return aus;
}

// ---------- Verwechselte Zeichen (Klaus 10.12.2026: „O und 0, 1 und T werden oft verwechselt, B und 3 bei schlechten Scans“) ----------
// Nur gleich lange Tausche (die Lage der Wörter in der Zeile bleibt). In Zahlen: O/o → 0, T/I/l/| → 1; in Wörtern: 0 zwischen Buchstaben → O/o.
// B ↔ 3/8 wird nie geraten – so ein Wort bleibt markiert. Gemischte Angaben (Kennzeichen, IBAN, Aktenzeichen) bleiben unangetastet.
const ZAHL_FORM = [
  /^\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})[.,;:]?$/, // Datum
  /^\d{1,3}(\.\d{3})*,\d{2}(€|[.,;:])?$/, /^\d+,\d{2}(€|[.,;:])?$/, // Betrag
  /^\d{1,2}:\d{2}[.,;:]?$/, // Uhrzeit
  /^\d{4,}[.,;:]?$/, // Postleitzahl, Nummer
];
const ALS_ZIFFER: Record<string, string> = { O: "0", o: "0", T: "1", I: "1", l: "1", "|": "1" };

/** Echte Abkürzungen mit „VV“ (Versicherungsverein a. G., Versicherungsvertragsgesetz …) – kein verlesenes W. */
const VV_ABKUERZUNG = /^(VVaG|VVG|VV|VVO|VVV)$/;

/** Ein Wort der Texterkennung prüfen. `wort` = berichtigt (O/0, T/1 gleich lang; „VV“ → „W“ ein Zeichen kürzer), `geaendert` = etwas
 *  getauscht, `zweifel` = unklar (B/3/8, „VV“ ohne bekanntes Wort) – beides wird markiert. `bekannt` = Seiten-Wörterbuch. */
export function zeichenBerichtigen(wort: string, bekannt: ReadonlySet<string> = new Set()): { wort: string; geaendert: boolean; zweifel: boolean } {
  // Klaus 10.12.2026 (Nachtrag): „W wird oft als zwei V gelesen“ – nur zu W, wenn daraus ein bekanntes Wort wird; sonst markieren
  if (/vv/i.test(wort) && !/\p{N}/u.test(wort)) {
    const ohne = wort.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
    if (!VV_ABKUERZUNG.test(ohne)) {
      const neu = wort.replace(/VV/g, "W").replace(/vv/g, "w").replace(/Vv/g, "W");
      const k = wortKern(neu);
      if (k.length >= 2 && (GRUNDWOERTER.has(k) || bekannt.has(k))) return { wort: neu, geaendert: true, zweifel: false };
      return { wort, geaendert: false, zweifel: true };
    }
  }
  const ziffern = (wort.match(/\d/g) || []).length, buchst = (wort.match(/\p{L}/gu) || []).length;
  // Zahl: mindestens eine echte Ziffer, alle Buchstaben verwechselbar (O, T, I, l, B), und nach dem Tausch eine klare Zahlform
  const nurVerwechselbar = [...wort].filter((c) => /\p{L}/u.test(c)).every((c) => c in ALS_ZIFFER || c === "B");
  if (ziffern > 0 && nurVerwechselbar) {
    const neu = [...wort].map((c) => ALS_ZIFFER[c] ?? c).join("");
    if (neu !== wort && ZAHL_FORM.some((f) => f.test(neu))) return { wort: neu, geaendert: true, zweifel: false };
    if (/[B]/.test(wort) && ZAHL_FORM.some((f) => f.test(wort.replace(/B/g, "8")))) return { wort, geaendert: false, zweifel: true }; // 3 oder 8?
    return { wort, geaendert: false, zweifel: false };
  }
  // Wort: eine 0 zwischen Buchstaben (nur ein Fall, keine weiteren Ziffern) → O bzw. o
  if (ziffern === 1 && buchst >= 3 && /\p{L}0\p{L}/u.test(wort)) {
    const i = wort.search(/(?<=\p{L})0(?=\p{L})/u);
    const gross = /\p{Lu}/u.test(wort[i + 1] || "") && /\p{Lu}/u.test(wort[i - 1] || "");
    return { wort: wort.slice(0, i) + (gross ? "O" : "o") + wort.slice(i + 1), geaendert: true, zweifel: false };
  }
  return { wort, geaendert: false, zweifel: false };
}

// ---------- Lernpaare (Paket 119 Punkt 7, HS2 14.12.2026) ----------
// Aus „Text mit KI prüfen“ übernommene Berichtigungen (falsch gelesenes Wort → richtiges) bleiben NUR auf dem Gerät; die Texterkennung
// wendet sie beim nächsten Lesen von selbst an (ganzes Wort, genau gleich geschrieben) und markiert das Wort (Berichtigtes immer markiert).
// Verworfene Vorschläge werden nie ein Lernpaar. Geschützte Angaben (Kennzeichen, IBAN, Aktenzeichen) und Platzhalter nie.
export type Lernpaar = { alt: string; neu: string; n: number };
export const LERNPAAR_MAX = 300;
const LERN_WORT = /^[\p{L}\p{N}](?:[\p{L}\p{N}.,/-]{0,38}[\p{L}\p{N}])?$/u;
const WORT_IM_TEXT = /[\p{L}\p{N}](?:[\p{L}\p{N}.,/-]*[\p{L}\p{N}])?/gu;
/** Taugt das Paar? Je ein Wort (2–40 Zeichen, ohne Leerzeichen), verschieden, kein Platzhalter. */
export function lernpaarTaugt(alt: string, neu: string): boolean {
  return alt !== neu && alt.length >= 2 && LERN_WORT.test(alt) && LERN_WORT.test(neu) && !/⟦|⟧/.test(alt + neu);
}
/** Paar merken (gleiches falsches Wort: neue Berichtigung ersetzt die alte); höchstens LERNPAAR_MAX, selten Gebrauchtes fällt zuerst. */
export function lernpaarMerken(liste: readonly Lernpaar[], alt: string, neu: string): Lernpaar[] {
  if (!lernpaarTaugt(alt, neu)) return [...liste];
  const alt0 = liste.find((p) => p.alt === alt);
  const rest = liste.filter((p) => p.alt !== alt);
  const neuP: Lernpaar = { alt, neu, n: alt0 && alt0.neu === neu ? Math.min(alt0.n + 1, 1e6) : 1 };
  const aus = [neuP, ...rest];
  if (aus.length <= LERNPAAR_MAX) return aus;
  const weg = aus.slice(1).reduce((m, p, i) => (p.n < aus[m + 1].n ? i : m), 0) + 1;
  return aus.filter((_, i) => i !== weg);
}
/** Lernpaare auf die Zeilen der Texterkennung anwenden (nur ganze Wörter). Gibt neue Zeilen zurück; Markierungen wandern mit. */
export function lernpaareAnwenden<Z extends { text: string; unsicher?: Array<{ s: number; l: number; b?: { x: number; y: number; w: number; h: number } }> }>(zeilen: Z[], paare: readonly Lernpaar[]): Z[] {
  if (!paare.length) return zeilen;
  const m = new Map(paare.filter((p) => lernpaarTaugt(p.alt, p.neu)).map((p) => [p.alt, p.neu]));
  return zeilen.map((z) => {
    const treffer = [...z.text.matchAll(WORT_IM_TEXT)].filter((t) => m.has(t[0]));
    if (!treffer.length) return z;
    let text = z.text; let uns = [...(z.unsicher || [])];
    for (const t of treffer.reverse()) {
      const s = t.index!, alt = t[0], neu = m.get(alt)!, e = s + alt.length, d = neu.length - alt.length;
      const b = uns.find((u) => u.s < e && u.s + u.l > s)?.b;
      text = text.slice(0, s) + neu + text.slice(e);
      uns = uns.filter((u) => !(u.s < e && u.s + u.l > s)).map((u) => (u.s >= e ? { ...u, s: u.s + d } : u));
      uns.push({ s, l: neu.length, ...(b ? { b } : {}) });
    }
    return { ...z, text, unsicher: uns.sort((a, b2) => a.s - b2.s) };
  });
}
