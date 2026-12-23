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
import { erkenneNummern, istTabellenkopf } from "./erkennen.ts";
import { istGehaltsabrechnung } from "./gehalt.ts";
import { absenderFuerKontoauszug, kontoKennung, kontoinhaber } from "./konto.ts";
import type { Datei, Wert } from "./typen.ts";

export const VORBILD_FELDER = ["absender", "betrifft", "kategorie", "schriftstueck"] as const;
export type VorbildFeld = typeof VORBILD_FELDER[number];
export const VORBILD_GRUND = "wie bestätigtes Dokument";

/** Welche Felder eine Kennung weitergibt. */
const WEITER: Record<string, VorbildFeld[]> = {
  Konto: ["absender", "betrifft", "kategorie", "schriftstueck"],
  Personalnummer: ["absender", "betrifft", "kategorie", "schriftstueck"],
  // 0.4.57: die Betriebsnummer nennt den Arbeitgeber, steht aber auch in Briefen der Krankenkasse und bei jedem Kollegen → von selbst nur der Bereich, den Rest fragt die Karte (`gleicheFuerFeld`)
  Betriebsnummer: ["kategorie"],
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
const WORT: Record<string, string> = { Konto: "Konto", Personalnummer: "Personalnummer", Betriebsnummer: "Betriebsnummer", Kundennummer: "Kundennummer", Vertragsnummer: "Vertrags-/Versicherungsnummer",
  Mitgliedsnummer: "Mitgliedsnummer", Steuernummer: "Steuernummer", Zählernummer: "Zählernummer", Aktenzeichen: "Aktenzeichen", Kennzeichen: "Kennzeichen" };

export type Kennung = { art: string; wert: string };
const norm = (s: string) => s.toUpperCase().replace(/[\s.\-/]/g, "");

// Konto aus dem Kopf eines Kontoauszugs: lib/konto.ts (2.28.131 dorthin gezogen, die Siebe brauchen es auch)
export { ibanGueltig, ibanBerichtigen, kontoKennung, kontoinhaber } from "./konto.ts";

const AUS_TEXT = new WeakMap<object, Array<{ art: string; wert: string }>>();
function ausText(d: Pick<Datei, "felder" | "kopfText" | "volltext">) {
  let v = AUS_TEXT.get(d); if (v) return v;
  const t = d.volltext || d.kopfText || ""; v = /pers|mitarbeiter|betriebs/i.test(t) ? erkenneNummern(t).filter((n) => n.art === "Personalnummer" || n.art === "Betriebsnummer") : [];
  AUS_TEXT.set(d, v); return v;
}
/** 0.4.57: kurze Personalnummern („1023“) vergibt jeder Arbeitgeber – unter sechs Zeichen gilt ein Vorbild nur, wenn sein Arbeitgeber auch in diesem Text steht. */
function kennungGilt(k: Kennung, arbeitgeber: string | undefined, d: Datei): boolean {
  if (k.art !== "Personalnummer" || k.wert.length >= 6 || !arbeitgeber) return true;
  const glatt = (s: string) => s.toLocaleLowerCase("de").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
  const wort = glatt(arbeitgeber).split(/[^a-z0-9]+/).filter((w) => w.length >= 3).sort((a, b) => b.length - a.length)[0];
  return !wort || glatt(d.volltext || d.kopfText || "").includes(wort);
}

/** Starke Kennungen eines Dokuments: Nummern mit Feldwort aus dem Kopf (`felder.nummern`) und – nur beim Kontoauszug – das Konto. */
export function kennungenVon(d: Pick<Datei, "felder" | "kopfText" | "volltext">): Kennung[] {
  const aus: Kennung[] = [];
  const nummern = [...(d.felder.nummern || [])], kz = nummern.filter((n) => n.art === "Kennzeichen").length;
  // 0.4.57: Abrechnungen von vor dem Update tragen „Pers.-Nr.“ noch nicht in den Nummern – aus dem Text nachholen
  nummern.push(...ausText(d).filter((n) => !nummern.some((x) => x.art === n.art)));
  for (const n of nummern) if (WEITER[n.art] && n.art !== "Konto") {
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
/** 0.4.54: ein Tabellenkopf („SV-Tage KV RV …“), den jemand einmal bestätigt hat, ist auch keiner. */
const leerWert = (v?: string) => !v || istTabellenkopf(v) || /^(?:unbekannt|unklar|keine?|ohne|n\/a|-+|—|\?+)$/i.test(v.trim());

/** Vorbilder aus der Liste (bestätigte Felder je starker Kennung) und dem Speicher. Gibt es zu einer Kennung verschiedene bestätigte Werte, gilt keiner. */
export function vorbilderSammeln(dateien: Datei[], o: VorbildOptionen = {}): VorbildSpeicher {
  const best = o.bestaetigt || bestaetigtVorgabe, jetzt = o.jetzt ?? Date.now();
  // je Kennung und Feld: bestätigte Werte (gehen vor) und – nur beim Konto – sicher im Kopf erkannte
  const neu: Record<string, { hand: Partial<Record<VorbildFeld, Set<string>>>; felder: Partial<Record<VorbildFeld, Set<string>>>; kopf: Partial<Record<VorbildFeld, Set<string>>>; von: string; art: string }> = {};
  for (const d of dateien) {
    for (const k of kennungenVon(d)) {
      // beim Konto zählt auch ein sicher im Kopf erkannter Wert (Bank im Briefkopf, Kontoinhaber im Anschriftfeld) – sonst nur Bestätigtes
      for (const f of WEITER[k.art]) {
        const w = d.felder[f]; if (!w?.wert || leerWert(w.wert) || istVorbildWert(w)) continue;
        // 2.28.131 (Gerätefund Kontoauszüge): der Kontoinhaber ist nie der Absender – ein (auch bestätigter) Inhaber-Absender ist kein Vorbild
        if (f === "absender" && absenderFuerKontoauszug(w.wert, d.volltext || d.kopfText || "", d.felder.schriftstueck?.wert) !== undefined) continue;
        const ja = best(d, f), kopf = !ja && k.art === "Konto" && w.sicher && w.quelle === "regel";
        if (!ja && !kopf) continue;
        const h = kennungHash(k), e = (neu[h] ||= { hand: {}, felder: {}, kopf: {}, von: d.name, art: k.art });
        if (ja) { if (!e.felder[f]?.size) e.von = d.name; (e.felder[f] ||= new Set()).add(w.wert); if (vonHand(w)) { if (!e.hand[f] && e.felder[f]!.size > 1) e.von = d.name; /* nur, wenn der Stift etwas anderes sagt als das schon Bestätigte */ (e.hand[f] ||= new Set()).add(w.wert); } } else (e.kopf[f] ||= new Set()).add(w.wert);
      }
    }
  }
  const aus: VorbildSpeicher = { ...(o.speicher || {}) };
  for (const [h, e] of Object.entries(neu)) {
    const felder: Partial<Record<VorbildFeld, string>> = {}, streit: VorbildFeld[] = [];
    for (const f of VORBILD_FELDER) { // 0.4.57 (Klaus 23.12.: seine Korrektur wanderte nicht mit): dein Stift geht vor bloß Bestätigtem („Alles übernehmen“, KI) – sonst hob der alte, falsche Wert ihn auf
      const v = e.hand[f]?.size ? e.hand[f] : e.felder[f]?.size ? e.felder[f] : e.kopf[f]; if (v && v.size === 1) felder[f] = [...v][0]; else if (e.felder[f] && e.felder[f]!.size > 1) streit.push(f); }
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
  // 2.28.131 (HS5/Klaus 20.12.): Zahlendreher – Kennungen bestätigter Dokumente (roh, nur im Speicher), um eine fast gleiche Nummer zu erkennen
  const roh: Array<{ art: string; wert: string; person: string; von: string }> = [];
  if (!(globalThis as { __zahlendreherAlt?: boolean }).__zahlendreherAlt)
    for (const d of dateien) { const p = d.felder.betrifft; if (!p?.wert || leerWert(p.wert) || !best(d, "betrifft") || istVorbildWert(p)) continue; for (const k of kennungenVon(d)) roh.push({ art: k.art, wert: k.wert, person: p.wert, von: d.name }); }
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
      const e = speicher[kennungHash(k)]; if (!e || !kennungGilt(k, e.felder.absender, d)) continue;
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
        if (f === "absender" && absenderFuerKontoauszug(v, d.volltext || d.kopfText || "", (neu || d).felder.schriftstueck?.wert) !== undefined) continue; // Kontoinhaber nie Absender
        setze(f, { wert: v, sicher: true, quelle: "gelernt", grund: `${VORBILD_GRUND} „${e.von}“ · gleiche ${WORT[k.art] || k.art} ${kurzWert(k)}` });
      }
    }
    // Zahlendreher: eine Kennung, die nur in einer Ziffer (oder zwei vertauschten) von der eines bestätigten Dokuments abweicht, und die Person ist eine
    // andere oder offen → „bitte prüfen“ mit beiden Werten; nie still übernommen, nie überschrieben
    if (roh.length) for (const k of kennungenVon(d)) {
      if (speicher[kennungHash(k)]) continue;
      const c = roh.find((r) => r.art === k.art && r.von !== d.name && zahlendreher(k.wert, r.wert)); if (!c) continue;
      const w = (neu || d).felder.betrifft; if (w?.wert && w.wert === c.person) continue;
      if (/^bitte prüfen/.test(w?.grund || "")) continue;
      setze("betrifft", { wert: w?.wert || "unbekannt", sicher: false, quelle: w?.quelle || "regel", grund: `bitte prüfen: ${WORT[k.art] || k.art} …${k.wert.slice(-4)} fast wie …${c.wert.slice(-4)} bei „${c.von}“ (${c.person}) – Zahlendreher?` });
      break;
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

/** 0.4.57 (HS5/Klaus 23.12.): nach einer Korrektur von Hand – welche anderen Dokumente gehören dazu und folgen NICHT von selbst (bestätigt, sicher erkannt oder
 *  Widerspruch)? Gleiche starke Kennung, die dieses Feld weitergibt; bei Gehaltsabrechnungen auch gleicher Arbeitgeber (bzw. derselbe falsche Wert von vorher).
 *  Nur ein Vorschlag: übernommen wird erst auf Tipp. Von Hand Gesetztes steht nie darin. */
export function gleicheFuerFeld(d: Datei, f: VorbildFeld, von: string, dateien: Datei[], bestaetigt: (d: Datei, f: VorbildFeld) => boolean = bestaetigtVorgabe): Array<{ pfad: string; alt: string; grund: string }> {
  const zu = d.felder[f]?.wert; if (!zu || leerWert(zu)) return [];
  const klein = (s?: string) => (s || "").toLocaleLowerCase("de").replace(/\s+/g, " ").trim(), lohn = (x: Datei) => istGehaltsabrechnung(x.volltext || x.kopfText || "");
  const eigene = kennungenVon(d).filter((k) => k.art === "Betriebsnummer" || WEITER[k.art].includes(f)), selbst = eigene.filter((k) => WEITER[k.art].includes(f)), ag = f === "absender" ? von : d.felder.absender?.wert, meinLohn = lohn(d);
  return dateien.flatMap((x) => {
    const w = x.felder[f]; if (x.pfad === d.pfad || w?.wert === zu || vonHand(w)) return [];
    if (!bestaetigt(x, f) && !/bitte prüfen/.test(w?.grund || "") && (!w?.wert || !w.sicher || istVorbildWert(w)) && selbst.length) { if (kennungenVon(x).some((k) => selbst.some((e) => e.art === k.art && e.wert === k.wert))) return []; } // folgt von selbst
    const k = kennungenVon(x).find((n) => eigene.some((e) => e.art === n.art && e.wert === n.wert) && kennungGilt(n, f === "absender" ? zu : ag, x));
    if (k && !(k.art === "Betriebsnummer" && f === "betrifft" && verschiedeneNummer(d, x))) return [{ pfad: x.pfad, alt: w?.wert || "", grund: `gleiche ${WORT[k.art] || k.art} ${kurzWert(k)}` }];
    if (meinLohn && f !== "schriftstueck" && klein(ag) && klein(x.felder.absender?.wert) === klein(ag) && lohn(x)
      && !(f === "betrifft" && verschiedeneNummer(d, x))) return [{ pfad: x.pfad, alt: w?.wert || "", grund: "gleicher Arbeitgeber" }];
    return [];
  });
}
/** Zwei Abrechnungen mit verschiedenen Personalnummern gehören verschiedenen Personen (oder Verträgen) – dann nie die Person vorschlagen. */
const verschiedeneNummer = (a: Datei, b: Datei) => { const n = (d: Datei) => kennungenVon(d).find((k) => k.art === "Personalnummer")?.wert, x = n(a), y = n(b); return !!x && !!y && x !== y; };

/** Zahlendreher: gleich lang, mindestens 6 Zeichen mit mindestens 5 Ziffern, genau eine Stelle anders oder genau zwei benachbarte vertauscht. */
export function zahlendreher(a: string, b: string): boolean {
  a = norm(a); b = norm(b);
  if (a === b || a.length !== b.length || a.length < 6 || (a.match(/\d/g) || []).length < 5) return false;
  const anders = [...a].map((ch, i) => (ch !== b[i] ? i : -1)).filter((i) => i >= 0);
  if (anders.length === 1) return /\d/.test(a[anders[0]]) && /\d/.test(b[anders[0]]);
  return anders.length === 2 && anders[1] === anders[0] + 1 && a[anders[0]] === b[anders[1]] && a[anders[1]] === b[anders[0]];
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
  for (const k of kennungenVon(d)) { const e = speicher[kennungHash(k)]; if (e && kennungGilt(k, e.felder.absender, d)) aus.push({ kennung: `gleiche ${WORT[k.art] || k.art}`, felder: e.felder }); }
  return aus;
}
