/**
 * Abgleich mit schon Ausgefülltem (HS5/Klaus 19.12.2026, Gerätefund: bei vielen älteren Kontoauszügen fehlten Bank und Person, obwohl andere
 * Auszüge desselben Kontos richtig erkannt waren – verallgemeinert auf alle Arten). Kern ohne Oberfläche und ohne Netz – FA und PA ziehen ihn nach.
 *
 * Jedes Dokument, dessen Felder du bestätigt oder von Hand gesetzt hast (oder die KI auf deinen Tipp), ist ein VORBILD. Andere Dokumente, die mit
 * einem Vorbild eine starke Kennung teilen, übernehmen dessen Absender, Person, Bereich und Art – nie Datum oder Betrag –, mit sichtbarem Grund
 * („wie bestätigtes Dokument „…“ · gleiche Personalnummer“).
 *  · Starke Kennungen nur aus dem Kopf bzw. mit Feldwort (nie aus Buchungs-/Positionszeilen): Konto (IBAN – auch mit einem Lesefehler, über die
 *    Prüfziffer –, Kontonummer + BLZ, Kontonummer mit Feldwort; nur auf Kontoauszügen, aus dem Kopf vor der ersten Buchung), Personal-, Kunden-,
 *    Vertrags-/Versicherungs-, Mitglieds-, Steuer-, Zählernummer, Aktenzeichen, Kfz-Kennzeichen. Jede Kennung gibt nur die Felder weiter, die an ihr
 *    hängen (Kennzeichen: Person und Bereich, nicht der Absender – Werkstatt und Versicherung sind verschiedene).
 *  · Mittel: gleicher Absender (sicher) und gleiche Art (sicher) → Person und Bereich sicher (zwei mittlere); nur gleicher Absender → Person als Vorschlag.
 *  · Nie überschreiben, was du selbst angefasst hast; ein schon sicherer anderer Wert bleibt (bei der Person mit Grund „Vorbild: … – nicht übernommen“).
 *  · Werte ändern sich mit der Zeit (neuer Arbeitgeber, neue Personalnummer, neues Konto): eine Kennung gilt nur für Dokumente, die sie tragen;
 *    nichts wird nach Zeitraum geraten. Ändert sich ein Vorbild, folgen die übernommenen Felder beim nächsten Abgleich (nicht die angefassten).
 *  · Gemerkt wird je Kennung nur ein Hash (nie die Nummer selbst) mit den Feldwerten – für Dokumente, die später kommen.
 */
import { bankAusBlz, blzSchreibweise } from "./blz.ts";
import type { Datei, Wert } from "./typen.ts";

export const VORBILD_FELDER = ["absender", "betrifft", "kategorie", "schriftstueck"] as const;
export type VorbildFeld = typeof VORBILD_FELDER[number];
export const VORBILD_GRUND = "wie bestätigtes Dokument";

/** Welche Felder eine Kennung weitergibt. */
const WEITER: Record<string, VorbildFeld[]> = {
  Konto: ["absender", "betrifft", "kategorie", "schriftstueck"],
  Personalnummer: ["absender", "betrifft", "kategorie", "schriftstueck"],
  Kundennummer: ["absender", "betrifft", "kategorie"],
  Vertragsnummer: ["absender", "betrifft", "kategorie"],
  // Messung Prüfstapel 19.12.: Einladung und Beitragsrechnung desselben Vereins gehören in verschiedene Bereiche
  Mitgliedsnummer: ["absender", "betrifft"],
  // die eigene Steuernummer steht auch auf Rechnungen, die du schreibst, und Steuerbüro wie Finanzamt nennen sie → nur die Person
  Steuernummer: ["betrifft"],
  Zählernummer: ["absender", "betrifft", "kategorie"],
  // ein Amt zitiert das Aktenzeichen eines anderen (Finanzamt ↔ Nachlassgericht) → nie der Absender
  Aktenzeichen: ["betrifft", "kategorie"],
  // ein Auto fahren mehrere (Halter ≠ Fahrer) → nur der Bereich, und nur bei genau einem Kennzeichen im Dokument
  Kennzeichen: ["kategorie"],
};
const WORT: Record<string, string> = { Konto: "Konto", Personalnummer: "Personalnummer", Kundennummer: "Kundennummer", Vertragsnummer: "Vertrags-/Versicherungsnummer",
  Mitgliedsnummer: "Mitgliedsnummer", Steuernummer: "Steuernummer", Zählernummer: "Zählernummer", Aktenzeichen: "Aktenzeichen", Kennzeichen: "Kennzeichen" };

export type Kennung = { art: string; wert: string };
const norm = (s: string) => s.toUpperCase().replace(/[\s.\-/]/g, "");

// ---------- Konto aus dem Kopf eines Kontoauszugs ----------
/** Buchungszeile: beginnt mit einem Datum („12.03.“, „12.03.2024“) – Gegenkonten darin zählen nie. */
const BUCHUNG = /^\s*\d{1,2}\.\d{1,2}\.(?:\d{2,4})?(?:\s|$)/;
const VERWECHSEL: Record<string, string[]> = { O: ["0"], "0": ["O", "8", "6"], I: ["1"], L: ["1"], "1": ["7", "I"], S: ["5"], "5": ["S", "6"], B: ["8"], "8": ["B", "0", "3"], Z: ["2"], "2": ["Z"], G: ["6"], "6": ["G", "5", "8"], "3": ["8"], "7": ["1"], "4": ["9"], "9": ["4"] };
export function ibanGueltig(iban: string): boolean {
  const s = iban.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const r = s.slice(4) + s.slice(0, 4); let rest = 0;
  for (const ch of r) { const v = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55); for (const z of v) rest = (rest * 10 + Number(z)) % 97; }
  return rest === 1;
}
/** IBAN mit höchstens EINEM Lesefehler (O/0, I/1, S/5, B/8 …) über die Prüfziffer berichtigen; eindeutig oder null. */
export function ibanBerichtigen(roh: string): string | null {
  const s = roh.replace(/\s/g, "").toUpperCase();
  if (ibanGueltig(s)) return s;
  const treffer = new Set<string>();
  for (let i = 2; i < s.length; i++) for (const e of VERWECHSEL[s[i]] || []) { const t = s.slice(0, i) + e + s.slice(i + 1); if (ibanGueltig(t)) treffer.add(t); }
  return treffer.size === 1 ? [...treffer][0] : null;
}
/** Konto-Kennung eines Kontoauszugs aus dem Kopf (Zeilen vor der ersten Buchung): IBAN, sonst Kontonummer + BLZ, sonst Kontonummer mit Feldwort.
 *  Deutsche IBAN und Kontonummer + BLZ ergeben dieselbe Kennung („DE|BLZ|Konto“). */
export function kontoKennung(text: string): Kennung | null {
  const kopf: string[] = [];
  for (const z of text.split(/\r?\n/)) { if (BUCHUNG.test(z) && kopf.length > 2) break; kopf.push(z); if (kopf.length > 40) break; }
  const k = kopf.join("\n");
  for (const m of k.matchAll(/IBAN[ \t]*:?[ \t]*([A-Z]{2} ?\d{2}(?: ?[A-Z0-9]{2,4}){3,8})/gi)) {
    const iban = ibanBerichtigen(m[1]);
    if (!iban) continue;
    if (iban.startsWith("DE") && iban.length === 22) return { art: "Konto", wert: `DE|${iban.slice(4, 12)}|${iban.slice(12).replace(/^0+/, "")}` };
    return { art: "Konto", wert: iban };
  }
  const blz = /\b(?:BLZ|Bankleitzahl)\s*:?\s*(\d{3}\s?\d{3}\s?\d{2})\b/i.exec(k)?.[1]?.replace(/\s/g, "");
  const nr = /\b(?:Konto(?:-?nr\.?|nummer)?|Kto\.?(?:-?Nr\.?)?)\s*:?\s*(\d[\d ]{3,12}\d)\b/i.exec(k)?.[1]?.replace(/\s/g, "");
  if (nr && blz) return { art: "Konto", wert: `DE|${blz}|${nr.replace(/^0+/, "")}` };
  if (nr) return { art: "Konto", wert: `NR|${nr.replace(/^0+/, "")}` };
  return null;
}
/** „Kontoinhaber: Vorname Nachname“ im Kopf eines Kontoauszugs. */
export function kontoinhaber(text: string): string | null {
  const m = /Konto(?:inhaber(?:in)?|inh\.)[ \t]*:?[ \t]*([A-ZÄÖÜ][\p{L}'-]+(?:[ \t]+[A-ZÄÖÜ][\p{L}'-]+){1,3})/u.exec(text.split(/\r?\n/).slice(0, 40).join("\n"));
  return m ? m[1].trim() : null;
}

/** Starke Kennungen eines Dokuments: Nummern mit Feldwort aus dem Kopf (`felder.nummern`) und – nur beim Kontoauszug – das Konto. */
export function kennungenVon(d: Pick<Datei, "felder" | "kopfText" | "volltext">): Kennung[] {
  const aus: Kennung[] = [];
  const kz = (d.felder.nummern || []).filter((n) => n.art === "Kennzeichen").length;
  for (const n of d.felder.nummern || []) if (WEITER[n.art] && n.art !== "Konto") {
    const w = norm(n.wert);
    // keine Platzhalter („000000“, „XXXX“), mindestens 3 Zeichen mit Ziffer; Kennzeichen nur, wenn es das einzige ist
    if (w.length < 3 || !/\d/.test(w) || /^(.)\1+$/.test(w) || (n.art === "Kennzeichen" && kz !== 1)) continue;
    aus.push({ art: n.art, wert: w });
  }
  if (/kontoauszug/i.test(d.felder.schriftstueck?.wert || "")) { const k = kontoKennung(d.volltext || d.kopfText || ""); if (k) aus.push(k); }
  return aus;
}
/** Hash einer Kennung (zweimal FNV-1a, 16 Hex-Zeichen) – gemerkt wird nie die Nummer selbst. */
export function kennungHash(k: Kennung): string {
  const s = `${k.art}|${k.wert}`; let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x01000193 + 2) >>> 0; }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}
const kurzWert = (k: Kennung) => { const z = k.wert.replace(/[^0-9A-Z]/g, ""); return z.length > 4 ? `…${z.slice(-4)}` : z; };

// ---------- Vorbilder ----------
export type VorbildEintrag = { felder: Partial<Record<VorbildFeld, string>>; von: string; art: string; zeit: number; streit?: VorbildFeld[] };
export type VorbildSpeicher = Record<string, VorbildEintrag>;
export type VorbildOptionen = {
  /** Feld gilt als von dir bestätigt (Vorgabe: `bestaetigt[f]`, Quelle „du“ oder „ki“). Die App gibt ihren Haken mit hinein. */
  bestaetigt?: (d: Datei, f: VorbildFeld) => boolean;
  /** gemerkte Vorbilder aus früheren Läufen (Hash → Werte) */
  speicher?: VorbildSpeicher;
  jetzt?: number;
};
const vonHand = (w?: Wert) => !!w && w.quelle === "du" && /^von dir (?:korrigiert|geändert|beim Trennen|gesetzt)/.test(w.grund || "");
const bestaetigtVorgabe = (d: Datei, f: VorbildFeld) => !!d.felder[f]?.wert && (!!d.bestaetigt?.[f] || d.felder[f]!.quelle === "du" || d.felder[f]!.quelle === "ki");
const blzAlt = () => !!(globalThis as { __blzAlt?: boolean }).__blzAlt; // nur Gegenproben
const istVorbildWert = (w?: Wert) => !!w && (w.grund || "").startsWith(VORBILD_GRUND);
/** „unbekannt“, „—“, „?“ u. ä. sind keine Werte, die ein Vorbild weitergibt. */
const leerWert = (v?: string) => !v || /^(?:unbekannt|unklar|keine?|ohne|n\/a|-+|—|\?+)$/i.test(v.trim());

/** Vorbilder aus der Liste (bestätigte Felder je starker Kennung) und dem Speicher. Gibt es zu einer Kennung verschiedene bestätigte Werte, gilt keiner. */
export function vorbilderSammeln(dateien: Datei[], o: VorbildOptionen = {}): VorbildSpeicher {
  const best = o.bestaetigt || bestaetigtVorgabe, jetzt = o.jetzt ?? Date.now();
  // je Kennung und Feld: bestätigte Werte (gehen vor) und – nur beim Konto – sicher im Kopf erkannte
  const neu: Record<string, { felder: Partial<Record<VorbildFeld, Set<string>>>; kopf: Partial<Record<VorbildFeld, Set<string>>>; von: string; art: string }> = {};
  for (const d of dateien) {
    for (const k of kennungenVon(d)) {
      // beim Konto zählt auch ein sicher im Kopf erkannter Wert (Bank im Briefkopf, Kontoinhaber im Anschriftfeld) – sonst nur Bestätigtes
      for (const f of WEITER[k.art]) {
        const w = d.felder[f]; if (!w?.wert || leerWert(w.wert) || istVorbildWert(w)) continue;
        const ja = best(d, f), kopf = !ja && k.art === "Konto" && w.sicher && w.quelle === "regel";
        if (!ja && !kopf) continue;
        const h = kennungHash(k), e = (neu[h] ||= { felder: {}, kopf: {}, von: d.name, art: k.art });
        if (ja) { if (!e.felder[f]?.size) e.von = d.name; (e.felder[f] ||= new Set()).add(w.wert); } else (e.kopf[f] ||= new Set()).add(w.wert);
      }
    }
  }
  const aus: VorbildSpeicher = { ...(o.speicher || {}) };
  for (const [h, e] of Object.entries(neu)) {
    const felder: Partial<Record<VorbildFeld, string>> = {}, streit: VorbildFeld[] = [];
    for (const f of VORBILD_FELDER) { const v = e.felder[f]?.size ? e.felder[f] : e.kopf[f]; if (v && v.size === 1) felder[f] = [...v][0]; else if (e.felder[f] && e.felder[f]!.size > 1) streit.push(f); }
    if (Object.keys(felder).length || streit.length) aus[h] = { felder, von: e.von, art: e.art, zeit: jetzt, ...(streit.length ? { streit } : {}) };
    else delete aus[h];
  }
  return aus;
}

/** Mittlere Kennung: gleicher Absender (sicher) und gleiche Art (sicher) – nur bei Lohn- und Gehaltsunterlagen (Messung 19.12.: dieselbe Bank,
 *  Krankenkasse oder Behörde schreibt an mehrere im Haushalt; der Kontoauszug der Oma ist nicht deiner). */
const MITTEL_ARTEN = /^(?:Gehaltsabrechnung|Entgeltabrechnung|Lohnabrechnung|Lohnsteuerbescheinigung)$/i;
const mittelSchluessel = (d: Datei) => {
  const a = d.felder.absender, s = d.felder.schriftstueck;
  return a?.wert && a.sicher && s?.wert && s.sicher && MITTEL_ARTEN.test(s.wert) ? `${a.wert.toLocaleLowerCase("de").replace(/\s+/g, " ").trim()}|${s.wert}` : null;
};

const MITTEL_GRUND = /· gleicher Absender und gleiche Art$/;

export type AbgleichErgebnis = { dateien: Datei[]; geaendert: number; speicher: VorbildSpeicher };

/** Abgleich der ganzen Liste: übernimmt aus Vorbildern, was noch leer, unsicher oder schon aus einem Vorbild ist. Ändert nur, was sich ändert. */
export function vorbildAbgleich(dateien: Datei[], o: VorbildOptionen = {}): AbgleichErgebnis {
  if ((globalThis as { __vorbildAlt?: boolean }).__vorbildAlt) return { dateien, geaendert: 0, speicher: o.speicher || {} }; // nur Gegenproben
  const best = o.bestaetigt || bestaetigtVorgabe;
  const speicher = vorbilderSammeln(dateien, o);
  // Mittel: Person/Bereich je „Absender|Art“ aus bestätigten Dokumenten (eindeutig)
  const mittel: Record<string, { betrifft: Set<string>; kategorie: Set<string>; von: string }> = {};
  for (const d of dateien) {
    const m = mittelSchluessel(d); if (!m) continue;
    const e = (mittel[m] ||= { betrifft: new Set(), kategorie: new Set(), von: d.name });
    if (best(d, "betrifft") && !istVorbildWert(d.felder.betrifft) && !leerWert(d.felder.betrifft?.wert)) e.betrifft.add(d.felder.betrifft!.wert);
    if (best(d, "kategorie") && !istVorbildWert(d.felder.kategorie) && !leerWert(d.felder.kategorie?.wert)) e.kategorie.add(d.felder.kategorie!.wert);
  }
  let geaendert = 0;
  const aus = dateien.map((d) => {
    let neu: Datei | null = null;
    const setze = (f: VorbildFeld, w: Wert) => {
      const alt = (neu || d).felder[f];
      if (alt && alt.wert === w.wert && alt.sicher === w.sicher && alt.grund === w.grund) return;
      neu = { ...(neu || d), felder: { ...(neu || d).felder, [f]: w } };
    };
    // ein Widerspruch zur KI („… die KI sagt …, bitte prüfen“) bleibt stehen, bis du entscheidest
    const darf = (f: VorbildFeld) => { const w = (neu || d).felder[f]; if (best(d, f) || vonHand(w) || /bitte prüfen/.test(w?.grund || "")) return false; return !w?.wert || !w.sicher || istVorbildWert(w); };
    // stark
    for (const k of kennungenVon(d)) {
      const e = speicher[kennungHash(k)]; if (!e) continue;
      for (const f of WEITER[k.art]) {
        const v = e.felder[f], w = (neu || d).felder[f];
        // widersprechen sich die bestätigten Vorbilder inzwischen, gilt ein früher übernommener Wert nicht mehr als sicher (nie raten)
        if (!v && e.streit?.includes(f) && istVorbildWert(w) && w!.sicher && darf(f)) {
          setze(f, { ...w!, sicher: false, grund: `${VORBILD_GRUND}: bestätigte Dokumente mit gleicher ${WORT[k.art] || k.art} ${kurzWert(k)} sagen Verschiedenes` });
          continue;
        }
        if (!v) continue;
        if (!darf(f)) {
          // Widerspruch bei der Person: ein anderer sicherer Name (z. B. im Anschriftfeld) bleibt – mit Grund
          // (der Hinweis steht genau einmal – sonst wüchse er bei jedem Abgleich, und die Liste käme nie zur Ruhe)
          if (f === "betrifft" && w?.wert && w.sicher && w.quelle === "regel" && w.wert !== v && !/ – nicht übernommen$/.test(w.grund || ""))
            setze(f, { ...w, grund: `${w.grund} · Vorbild „${e.von}“ sagt „${v}“ – nicht übernommen` });
          continue;
        }
        setze(f, { wert: v, sicher: true, quelle: "gelernt", grund: `${VORBILD_GRUND} „${e.von}“ · gleiche ${WORT[k.art] || k.art} ${kurzWert(k)}` });
      }
    }
    // Bank aus der Bankleitzahl (Verzeichnis der Bundesbank): nur beim Kontoauszug, Konto aus dem Kopf, Absender noch offen/unsicher und kein Vorbild;
    // sicher nur, wenn die BLZ eindeutig zu einer Bank gehört (HS5 19.12.)
    if (/kontoauszug/i.test((neu || d).felder.schriftstueck?.wert || "") && darf("absender") && !istVorbildWert((neu || d).felder.absender) && !blzAlt()) {
      const k = kontoKennung(d.volltext || d.kopfText || ""), blz = k?.wert.startsWith("DE|") ? k.wert.split("|")[1] : "";
      const bank = blz ? bankAusBlz(blz) : null, w = (neu || d).felder.absender;
      if (bank?.eindeutig && (!w?.wert || !w.sicher)) setze("absender", { wert: bank.name, sicher: true, quelle: "regel", grund: `Bank aus der Bankleitzahl ${blzSchreibweise(blz)} (Verzeichnis der Bundesbank)` });
    }
    // mittel: gleicher Absender und gleiche Art → Person und Bereich (wenn noch offen)
    const m = mittelSchluessel(neu || d), e = m ? mittel[m] : undefined;
    if (e && e.von !== d.name) {
      for (const f of ["betrifft", "kategorie"] as const) {
        const werte = e[f]; if (werte.size !== 1 || !darf(f)) continue;
        // eine starke Kennung (in diesem oder einem früheren Abgleich) geht vor; ersetzt wird nur Offenes oder ein früherer mittlerer Wert
        const w = (neu || d).felder[f]; if (w?.wert && w.sicher && !(istVorbildWert(w) && MITTEL_GRUND.test(w.grund || ""))) continue;
        setze(f, { wert: [...werte][0], sicher: true, quelle: "gelernt", grund: `${VORBILD_GRUND} „${e.von}“ · gleicher Absender und gleiche Art` });
      }
    }
    // Kontoauszug: „Kontoinhaber:“ als Person, wenn noch offen
    if (/kontoauszug/i.test((neu || d).felder.schriftstueck?.wert || "") && darf("betrifft") && !(neu || d).felder.betrifft?.wert) {
      const ki = kontoinhaber(d.volltext || d.kopfText || ""); if (ki) setze("betrifft", { wert: ki, sicher: false, quelle: "regel", grund: "Kontoinhaber im Kopf" });
    }
    if (neu) geaendert++;
    return neu || d;
  });
  return { dateien: aus, geaendert, speicher };
}

/** Für den KI-Auftrag: eine Zeile über dem Text eines offenen Dokuments („Vorbild (von mir bestätigt, gleiche Personalnummer): Absender: … · Person: …“).
 *  Sie geht mit durch die Maske wie der Text (Namen werden Platzhalter). Leer, wenn es kein Vorbild gibt. */
export function vorbildZeile(d: Datei, speicher: VorbildSpeicher): string {
  const v = vorbilderFuer(d, speicher)[0]; if (!v) return "";
  const t: string[] = [];
  if (v.felder.absender) t.push(`Absender: ${v.felder.absender}`); if (v.felder.betrifft) t.push(`Person: ${v.felder.betrifft}`);
  if (v.felder.kategorie) t.push(`Bereich: ${v.felder.kategorie}`); if (v.felder.schriftstueck) t.push(`Art: ${v.felder.schriftstueck}`);
  return t.length ? `[Vorbild (von mir bestätigt, ${v.kennung}): ${t.join(" · ")}]\n` : "";
}

/** Für den KI-Auftrag: passende Vorbilder eines offenen Dokuments als Feldwerte (ohne Nummern; die Maske verdeckt Namen wie im übrigen Auftrag). */
export function vorbilderFuer(d: Datei, speicher: VorbildSpeicher): Array<{ kennung: string; felder: Partial<Record<VorbildFeld, string>> }> {
  const aus: Array<{ kennung: string; felder: Partial<Record<VorbildFeld, string>> }> = [];
  for (const k of kennungenVon(d)) { const e = speicher[kennungHash(k)]; if (e) aus.push({ kennung: `gleiche ${WORT[k.art] || k.art}`, felder: e.felder }); }
  return aus;
}
