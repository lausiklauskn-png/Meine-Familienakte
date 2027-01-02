import { arbeitgeberZeile, darlehenTitel, nieLohn, istGehaltsabrechnung, gehaltLesen, istLohnsteuerBeleg, istMeldebescheinigung, kreditBrief, lohnDatum, lohnWoerter, meldeAbsender, monatsLetzter, nurNieDatum, rechnungIstLohn, traegtLohnUeberschrift } from "./gehalt.ts";
import { anzeigeName, personZuordnen, schreibweisenAkte, type Haushalt } from "./personen.ts";
import type { Datei, Wert } from "./typen.ts";
import { istArbeitsagentur, absenderAusGruss, anschriftText, ruecksendeZeile, absenderAusRuecksende, absenderBestaetigt, absenderSauber, istRolle, nieAbsender, kennzeichenImText, erkenneAbsender, betragLohn, erkenneBetrag, erkenneBetrifft, erkenneDatum, erkenneFrist, erkenneKategorie, erkenneNummern, erkenneSchriftstueck } from "./erkennen.ts";
import { FOTOS, UNKLAR } from "./kategorien.ts";
import { absenderName } from "./eml.ts";
import { absenderWaehlen } from "./absenderwahl.ts";
import { fristWaehlen } from "./fristwahl.ts";
import { ausstellerIch, ichImAnschriftfeld, ichJetzt, istEigenerName, nameNah as nameGleich, personAbgleich } from "./ich.ts";
import { betraegeLesen, hauptRolle, centText, centAus, rolleAnzeige, ZWEI_LESARTEN, type Betrag, type BetragRolle } from "./betraege.ts";
import { absenderAusGelerntem, lernregelAnwenden } from "./lernen.ts";
import { artMitModell, bereichMitModell } from "./wortmodell.ts";
import { nieFrist, BANKWORT, BUCHUNG, bankImKontoauszug, istKontoinhaber, kontoinhaber } from "./konto.ts";
import { kontoErgaenzen } from "./namen.ts";
/** Prüfschalter für die Gegenprobe (nur Proben): Kontoauszug wie vor 2.28.131. */
const kontoauszugAlt = () => !!(globalThis as { __kontoauszugAlt?: boolean }).__kontoauszugAlt;
export { istKontoinhaber } from "./konto.ts";
import type { Lernregel } from "./typen.ts";

/**
 * Die fünf Siebe. Jedes liest nur so viel, wie es braucht:
 * 1 Art (Dateikopf, Fingerabdruck – macht die App beim Einlesen) · 2 Kopf (Anfang des Textes, Foto-Metadaten, Mail-Kopf)
 * 3 Kategorie und Nummern · 4 Absender · 5 Inhalt (ganzer Text: wer ist gemeint, Frist, Betrag).
 * Bestätigte oder korrigierte Felder fasst ein Sieb nie an.
 */
export const STUFEN = [
  { nr: 0, name: "Eingang", kurz: "alles in einem Ordner" },
  { nr: 1, name: "Art", kurz: "Dateikopf, Doppelte" },
  { nr: 2, name: "Kopf", kurz: "Briefkopf, Foto-Daten" },
  { nr: 3, name: "Kategorie", kurz: "Lebensbereich, Nummern" },
  { nr: 4, name: "Absender", kurz: "wer schreibt" },
  { nr: 5, name: "Inhalt", kurz: "wer ist gemeint, Frist" },
] as const;

export const KOPF_ZEICHEN = 1500;

export const gesperrt = (d: Datei) => Boolean(d.auffaellig || d.doppeltVon);
const textOhne = (d: Datei) => !d.kopfText && !d.volltext;

const MONATE_NAME = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
function setze(d: Datei, feld: keyof Omit<Datei["felder"], "nummern">, wert: Wert | undefined) {
  if (!wert || d.bestaetigt?.[feld as "kategorie"]) return;
  d.felder[feld] = wert;
}

/** Ein Sieb auf eine Datei anwenden (verändert die Kopie und gibt sie zurück). */
export function siebe(datei: Datei, stufe: number, regeln: Lernregel[] = []): Datei {
  const d: Datei = { ...datei, felder: { ...datei.felder } };
  if (gesperrt(d) || stufe <= d.stufe && stufe !== 0) return d;
  if (d.groesse === 0) { d.stufe = Math.max(d.stufe, stufe); return d; } // leere Datei: Hinweis aus dem Einlesen bleibt stehen
  const kopf = (d.kopfText || d.volltext || "").slice(0, KOPF_ZEICHEN);
  const voll = d.volltext || d.kopfText || "";
  if (stufe >= 2 && d.stufe < 2) {
    if (d.art === "bild" && textOhne(d)) {
      setze(d, "schriftstueck", { wert: "Foto", sicher: true, grund: d.bild?.aufnahme ? "Bild ohne lesbaren Text, Aufnahmedaten vorhanden" : "Bild ohne lesbaren Text", quelle: "regel" });
      if (d.bild?.aufnahme) setze(d, "datum", { wert: d.bild.aufnahme.slice(0, 10), sicher: true, grund: `Aufnahme laut Foto-Daten${d.bild.modell ? ` (${d.bild.modell})` : ""}`, quelle: "regel" });
    } else {
      // 0.4.45 (Klaus 17.12.): Lohnsteuerbescheinigung/-karte und Lohnunterlagen mit Lücken der Texterkennung sind nie eine Rechnung
      const art = istLohnsteuerBeleg(voll) ? { wert: "Bescheinigung", sicher: true, grund: "Lohnsteuerbescheinigung/Lohnsteuerkarte erkannt", quelle: "regel" as const }
        : istMeldebescheinigung(voll) ? { wert: "Bescheinigung", sicher: true, grund: "Meldebescheinigung zur Sozialversicherung", quelle: "regel" as const }
        : istGehaltsabrechnung(voll) ? { wert: "Abrechnung", sicher: true, grund: "Gehaltsabrechnung erkannt (Brutto, Netto, Abzüge)", quelle: "regel" as const } : artMitModell(erkenneSchriftstueck(kopf, d.email?.betreff, voll), `${d.email?.betreff || ""}\n${voll}`);
      // Eine „Rechnung“ mit Lohnwörtern (Steuerklasse, Lohnsteuer, Entgelt …) ist eine Gehaltsabrechnung mit Lücken der Texterkennung
      setze(d, "schriftstueck", art?.wert === "Rechnung" && rechnungIstLohn(voll) ? { wert: "Abrechnung", sicher: true, grund: `Gehaltsabrechnung erkannt (${lohnWoerter(voll)} Lohnwörter wie Lohnsteuer, Steuerklasse, Entgelt – keine Rechnung)`, quelle: "regel" } : art);
      // 2.28.124 (Klaus): bei Gehaltsabrechnungen ist das Datum der Abrechnungsmonat aus der Überschrift („November 2002“) – vor dem Druckdatum;
      // Eintritt/Austritt/Geburtsdatum nie. Gespeichert als letzter Tag des Monats, im Titel steht nur der Monat (Grund „Abrechnungsmonat …“).
      // 0.4.69: liegt der genannte Zahltag in diesem Monat, gilt er als Tag; ohne lesbaren Monat ein anderes Datum der Abrechnung, nie Eintritt, Geburt, „gültig ab“.
      const artJetzt = d.felder.schriftstueck, lohnArt = !artJetzt?.wert || /abrechnung/i.test(artJetzt.wert) || !artJetzt.sicher && /^(?:brief|termin)$/i.test(artJetzt.wert); // Bescheid, Bescheinigung, Vertrag … behalten ihr Datum
      const ld = d.email || !lohnArt ? null : lohnDatum(voll), zr = ld ? ld.monat : !d.email && istGehaltsabrechnung(voll) ? gehaltLesen(voll)?.zeitraum : undefined;
      const rente = !istGehaltsabrechnung(voll) && /renten-?\s?abrechnung|pensionsabrechnung|versorgungs(?:abrechnung|bez(?:ü|ue)ge)/i.test(kopf); // „Abrechnungsmonat …“ macht daraus im Namen eine Gehaltsabrechnung (lib/namen.ts)
      const monat = zr ? { wert: ld?.datum || monatsLetzter(zr), sicher: true, grund: `${rente ? "Monat der Abrechnung" : "Abrechnungsmonat"} ${MONATE_NAME[Number(zr.slice(5, 7)) - 1]} ${zr.slice(0, 4)}`, quelle: "regel" as const } : undefined;
      const gelesen0 = erkenneDatum(kopf), gelesen = gelesen0 && !d.email && !ld && lohnArt && (traegtLohnUeberschrift(voll) || lohnWoerter(voll) >= 2) && nurNieDatum(voll, gelesen0.wert) ? undefined : gelesen0, ohneMonat = ld && !zr ? (ld.datum ? (gelesen?.wert === ld.datum ? gelesen : { wert: ld.datum, sicher: false, grund: `Abrechnung ohne lesbaren Monat: „${ld.stelle}“`, quelle: "regel" as const }) : undefined) : gelesen;
      const datum = d.email?.datum ? { wert: d.email.datum, sicher: true, grund: "Datum der E-Mail", quelle: "regel" as const } : monat || ohneMonat;
      setze(d, "datum", datum || (d.geaendert ? { wert: new Date(d.geaendert).toISOString().slice(0, 10), sicher: false, grund: "kein Datum im Text – Änderungsdatum der Datei", quelle: "regel" } : undefined));
    }
  }
  if (stufe >= 3 && d.stufe < 3) {
    if (d.art === "bild" && textOhne(d)) setze(d, "kategorie", { wert: FOTOS, sicher: true, grund: "Foto ohne lesbaren Text – selbst zuordnen oder aus dem Organizer nehmen (Sortieren › Fotos ohne Text)", quelle: "regel" });
    else if (istLohnsteuerBeleg(voll)) setze(d, "kategorie", { wert: "Steuern & Behörden", sicher: true, grund: "Lohnsteuerbescheinigung/Lohnsteuerkarte", quelle: "regel" });
    else if (istMeldebescheinigung(voll)) setze(d, "kategorie", { wert: "Rente, Arbeit & Sozialversicherung", sicher: true, grund: "Meldebescheinigung zur Sozialversicherung", quelle: "regel" });
    else if (istGehaltsabrechnung(voll) || /^Gehaltsabrechnung erkannt \(\d+ Lohnwörter/.test(d.felder.schriftstueck?.grund || "")) setze(d, "kategorie", { wert: "Rente, Arbeit & Sozialversicherung", sicher: true, grund: "Gehaltsabrechnung", quelle: "regel" });
    else if (!d.email && nieLohn(voll) && /darlehen|kredit/i.test(darlehenTitel(voll) || "")) setze(d, "kategorie", { wert: "Finanzen & Konten", sicher: true, grund: `Überschrift „${darlehenTitel(voll)!.slice(0, 40)}“`, quelle: "regel" }); // 0.4.68
    else setze(d, "kategorie", bereichMitModell(erkenneKategorie(`${d.email?.betreff || ""}\n${kopf}`, d.email?.von || erkenneAbsender(kopf)?.wert || absenderAusGruss(voll)?.wert || "", d.felder.schriftstueck?.wert), `${d.email?.betreff || ""}\n${voll}`));
    // 0.4.69: ein Brief über ein Darlehen nennt Gehalt, Lohnsteuer und Versicherung – er gehört trotzdem zu den Finanzen (Ratenschutz bleibt Versicherung)
    { const k = d.felder.kategorie, kb = !d.email && (!k?.sicher || /^(?:Rente, Arbeit|Steuern)/.test(k.wert)) && !/versicherung/i.test(kopf.split("\n").slice(0, 8).join("\n")) ? kreditBrief(voll) : null;
      if (kb && k?.wert !== "Finanzen & Konten") setze(d, "kategorie", { wert: "Finanzen & Konten", sicher: true, grund: `Brief über ein Darlehen („${kb}“, Rate, Laufzeit)`, quelle: "regel" }); }
    // 0.4.58 (Klaus 23.12.): ein Brief der Bundesagentur nennt oft Krankenkasse und Arzt – er gehört trotzdem nicht zu „Gesundheit & Pflege“
    if (d.felder.kategorie?.wert === "Gesundheit & Pflege" && istArbeitsagentur(kopf)) setze(d, "kategorie", { wert: "Rente, Arbeit & Sozialversicherung", sicher: true, grund: "Briefkopf der Agentur für Arbeit bzw. des Jobcenters", quelle: "regel" });
    // 0.4.45 (HS4/Klaus 17.12.): ein Kfz-Kennzeichen im Text macht einen unsicheren Bereich zu „Auto & Mobilität“ (sicher); ein sicherer anderer Bereich bleibt
    // Prüf-Sitzung 17.12. (Punkt 11): nur ein Kennzeichen mit Feldwort, und nie „sicher“ gegen einen anderen Vorschlag
    { const kz = textOhne(d) ? undefined : kennzeichenImText(voll, { streng: true })[0];
      const k = d.felder.kategorie, fahrzeugBereich = k?.wert === "Auto & Mobilität"; // „Motorrad“ bleibt offen: Wohnmobil/Kraftrad verwechselt der Kern (Messung 17.12.)
      if (kz && k && !k.sicher && fahrzeugBereich) setze(d, "kategorie", { ...k, sicher: true, grund: `${k.grund} – Kfz-Kennzeichen ${kz} im Text` });
      else if (kz && !k?.sicher && (!k?.wert || k.wert === UNKLAR))
        setze(d, "kategorie", { wert: "Auto & Mobilität", sicher: true, grund: `Kfz-Kennzeichen ${kz} im Text`, quelle: "regel" });
      // ein anderer (unsicherer) Vorschlag: „Auto & Mobilität“ wird Vorschlag, bleibt aber zu prüfen (nie „sicher“ gegen einen anderen Vorschlag)
      else if (kz && k && !k.sicher && k.wert !== "Motorrad")
        setze(d, "kategorie", { wert: "Auto & Mobilität", sicher: false, grund: `Kfz-Kennzeichen ${kz} im Text (vorher „${k.wert}“) – bitte prüfen`, quelle: "regel" });
      // 2.28.129 (HS5/Klaus 19.12., Werkstattrechnung stand unter „Technik, Geräte & Reparaturen“): Fahrzeug (Kennzeichen mit Feldwort oder
      // Fahrgestellnummer) + eigenes Fahrzeug aus dem Haushalt oder Werkstatt-Wort → Fahrzeugbereich, sicher, auch gegen einen anderen Bereich der Regeln
      // nie auf Kontoauszügen (Buchungszeilen „Kfz-Versicherung …“, „Miete Werkstatt“); ein schon gefundenes „Motorrad“ wird nie zu „Auto“
      const wb = !textOhne(d) && !__werkstattBereichAlt && d.felder.schriftstueck?.wert !== "Kontoauszug" ? werkstattBereich(voll, kz) : undefined, kv = d.felder.kategorie;
      if (wb && !(kv?.wert === wb.wert && kv.sicher) && !(kv?.wert === "Motorrad" && wb.wert === "Auto & Mobilität")) setze(d, "kategorie", { wert: wb.wert, sicher: true, grund: wb.grund, quelle: "regel" }); }
    d.felder.nummern = erkenneNummern(kopf + "\n" + (d.email?.betreff || ""));
  }
  if (stufe >= 4 && d.stufe < 4) {
    if (d.email?.von) setze(d, "absender", { wert: absenderName(d.email.von), sicher: true, grund: "Absender der E-Mail", quelle: "regel" });
    else if (!textOhne(d)) {
      // Feste Regeln zuerst; finden sie keinen sicheren Absender, wählt die gelernte Absender-Wahl unter den Zeilen (lib/absenderwahl.ts)
      const kopfW = erkenneAbsender(kopf), gruss = absenderAusGruss(voll), regel = kopfW || gruss;
      // 0.4.45 (Klaus 17.12.): auf einer Lohnsteuerbescheinigung/-karte ist der Arbeitgeber der Absender (erste Zeile mit Rechtsform), nicht
      // „Nach § 41b EStG übermittelt“ oder die Überschrift
      // 2.28.124 (Klaus' Abrechnung 2002: Absender war der Empfänger): bei Gehaltsabrechnungen ohne sicheren Briefkopf der Arbeitgeber – „Betriebsstätte …“ bzw.
      // die erste Zeile mit Rechtsform –, nie der Name im Empfängerfeld
      // 0.4.48: „Betriebsstätte“ am Zeilenende nahm nie die nächste Zeile (dort stand der Tabellenkopf „SV-Tage KV RV …“), ein Tabellenkopf ist nie der Arbeitgeber
      const ohneKopf = (x?: string | null) => (x && !nieAbsender(x) ? x : null);
      const betrieb = !regel?.sicher && istGehaltsabrechnung(voll) ? (ohneKopf((tabellenkopfAltS() ? /betriebsst(?:ä|ae)tte\s*:?\s*(.{3,70}?)(?=\s{2,}|\s*[,;·|]|$)/im : /betriebsst(?:ä|ae)tte[ \t]*:?[ \t]*(\S.{2,69}?)(?=\s{2,}|\s*[,;·|]|$)/im).exec(voll)?.[1]?.trim()) || ohneKopf(arbeitgeberZeile(voll))) : null;
      const ag = istLohnsteuerBeleg(voll) ? arbeitgeberZeile(voll) : istMeldebescheinigung(voll) ? meldeAbsender(voll) : betrieb;
      setze(d, "absender", ag ? { wert: ag, sicher: true, grund: istLohnsteuerBeleg(voll) ? "Arbeitgeber auf der Lohnsteuerbescheinigung" : istMeldebescheinigung(voll) ? "Arbeitgeber/Krankenkasse auf der Meldebescheinigung" : "Arbeitgeber auf der Gehaltsabrechnung (Betriebsstätte)", quelle: "regel" }
        : (regel?.sicher ? regel : ((x) => (x && x.wert !== "unbekannt" && nieAbsender(x.wert) ? undefined : x))(absenderWaehlen(voll, { kopf: kopfW, gruss }))) || regel || { wert: "unbekannt", sicher: false, grund: "kein Absender im Kopf gefunden", quelle: "regel" });
    }
    // Nur ein Bild ohne Text ist ein eigenes Foto; ein PDF ohne lesbaren Text (Scan, Texterkennung fehlgeschlagen) bleibt offen (Training 14.11.2026;
    // Fehlerbehebung, nicht eigens gemessen)
    else if (d.art === "bild") setze(d, "absender", { wert: d.bild?.modell ? `eigenes Foto (${d.bild.modell})` : "eigenes Foto", sicher: true, grund: "Foto ohne Text", quelle: "regel" });
    else setze(d, "absender", { wert: "unbekannt", sicher: false, grund: "kein lesbarer Text (Scan ohne Textebene?)", quelle: "regel" });
    // 0.4.45 (HS4/Klaus 17.12.): ohne „TAN 22198786“-Reste und lange Ziffernfolgen. („Steht im Briefkopf → sicher“ nicht gebaut: an den Prüfstapeln
    // waren 44 von 93 so sicher gewordenen Absendern falsch – ein offener Absender macht die Datei ohnehin nicht mehr „unsicher“.)
    { const a = d.felder.absender;
      if (a && a.wert !== "unbekannt" && !d.email?.von) { const sauber = absenderSauber(a.wert); if (sauber !== a.wert) setze(d, "absender", sauber === "unbekannt" ? { wert: "unbekannt", sicher: false, grund: `„${a.wert}“ ist eine Überschrift oder ein Spruch, kein Absender`, quelle: "regel" } : { ...a, wert: sauber }); } }
    // 2.28.128 (HS5/Klaus 19.12.): ein unsicherer Absender wird sicher, wenn er an einer zweiten Stelle steht (Rücksendezeile, Fußzeile mit Impressum,
    // Grußformel); sonst nimmt die Rücksendezeile über dem Anschriftfeld (sicherste Quelle) seinen Platz ein, wenn sie bestätigt ist oder eine Firma nennt
    { const a = d.felder.absender;
      if (a && !a.sicher && !d.email?.von && !textOhne(d) && !(globalThis as { __absenderAlt?: boolean }).__absenderAlt) {
        const va = anschriftText(voll);
        const b = a.wert !== "unbekannt" && !istEigenerName(a.wert, voll) ? absenderBestaetigt(a.wert, va) : undefined;
        const r = b ? undefined : absenderAusRuecksende(va);
        if (b) setze(d, "absender", { ...a, sicher: true, grund: b });
        else if (r?.sicher && !istEigenerName(r.wert, voll)) setze(d, "absender", r);
      } }
    // 2.28.129 (HS5/Klaus 19.12., Werkstattrechnung): steht rechts oben nur das Marken-Logo („MUSTER Service“) und die Rücksendezeile nennt den Betrieb
    // mit diesem Wort vorn („Muster Car Service Probstadt, Am Werk 29d, …“), ist der Betrieb der Absender – nie die Marke allein
    { const a = d.felder.absender;
      if (a && a.quelle !== "du" && a.quelle !== "ki" && !d.email?.von && !textOhne(d) && !(globalThis as { __werkstattAlt?: boolean }).__werkstattAlt) {
        const r = ruecksendeZeile(anschriftText(voll));
        const marke = a.wert.trim().toLowerCase();
        if (r && marke && marke !== r.name.toLowerCase() && r.name.toLowerCase().startsWith(marke + " ") && marke.split(/\s+/).length <= 2 && !istEigenerName(r.name, voll))
          setze(d, "absender", { wert: r.name, sicher: true, grund: `Briefkopf und Rücksendezeile, nicht nur die Marke „${a.wert}“`, quelle: "regel" });
      } }
    // 2.28.125 (HS5/Klaus 18.12.): der eigene Name bzw. der Empfänger („Herrn …“) ist nie der Absender – bei Gehaltsabrechnungen der Arbeitgeber,
    // sonst bleibt der Absender offen
    { const a = d.felder.absender;
      if (a && !d.email?.von && istEigenerName(a.wert, voll)) {
        const ag = istGehaltsabrechnung(voll) || istLohnsteuerBeleg(voll) ? (/betriebsst(?:ä|ae)tte\s*:?\s*(.{3,70}?)(?=\s{2,}|\s*[,;·|]|$)/im.exec(voll)?.[1]?.trim() || arbeitgeberZeile(voll)) : null;
        setze(d, "absender", ag && !istEigenerName(ag, voll) ? { wert: ag, sicher: true, grund: `Arbeitgeber auf der Gehaltsabrechnung („${a.wert}“ ist der Empfänger)`, quelle: "regel" }
          : { wert: "unbekannt", sicher: false, grund: `„${a.wert}“ ist der Empfänger, nicht der Absender`, quelle: "regel" });
      } }
    // 2.28.125 (HS5 08:30): ausgehender Brief (dein Name im Briefkopf/in der Unterschrift, Empfänger jemand anderes) – du bist der Absender, Richtung „aus“
    { const ich = !d.email?.von ? ausstellerIch(voll) : undefined;
      if (ich) { setze(d, "absender", { wert: ich, sicher: true, grund: "du bist der Aussteller (dein Name im Briefkopf, Empfänger jemand anderes)", quelle: "regel" }); d.richtung = "aus"; } }
    // 2.28.131 (HS5/Klaus 20.12., Gerätefund: beim Kontoauszug stand der Kontoinhaber als Absender): beim Kontoauszug ist die Bank der Absender
    // (Kopf/Logo, sonst Fuß, sonst eindeutige Bankleitzahl der eigenen IBAN) – der Kontoinhaber nie; ohne Bank bleibt der Absender offen (Vorbild
    // desselben Kontos füllt ihn danach). Von Hand Geändertes bleibt.
    { const a = d.felder.absender;
      if (/kontoauszug/i.test(d.felder.schriftstueck?.wert || "") && !d.email?.von && !textOhne(d) && a?.quelle !== "du" && a?.quelle !== "ki" && !kontoauszugAlt()) {
        const bank = bankImKontoauszug(voll), inhaber = a && a.wert !== "unbekannt" && istKontoinhaber(a.wert, voll);
        const istBank = !!a && a.wert !== "unbekannt" && !inhaber && BANKWORT.test(a.wert) && a.sicher;
        // eine Bank im Briefkopf bleibt – außer sie trägt Reste der Zeile („Sparkasse Kranbachtal Kontoauszug“): dann der saubere Name
        if (bank && (!istBank || (a!.wert !== bank.name && a!.wert.toLowerCase().startsWith(bank.name.toLowerCase())))) setze(d, "absender", { wert: bank.name, sicher: true, grund: bank.grund, quelle: "regel" });
        else if (!bank && inhaber) setze(d, "absender", { wert: "unbekannt", sicher: false, grund: `„${a!.wert}“ ist der Kontoinhaber, nicht der Absender`, quelle: "regel" });
        else if (!bank && a && BUCHUNG.test(a.wert)) setze(d, "absender", { wert: "unbekannt", sicher: false, grund: `„${a.wert.slice(0, 40)}“ ist eine Buchungszeile, nicht der Absender`, quelle: "regel" });
        if (d.richtung === "aus") d.richtung = undefined;
      } }
    // Gelerntes wirkt ab hier: es kennt den Absender
    absenderAusGelerntem(d, regeln);
    for (const r of regeln) lernregelAnwenden(d, r);
  }
  if (stufe >= 5 && d.stufe < 5) {
    if (!textOhne(d)) {
      // erst jetzt der ganze Text; Nummern ergänzen, die nur weiter unten stehen
      const weitere = erkenneNummern(voll).filter((n) => !d.felder.nummern?.some((x) => x.art === n.art && x.wert === n.wert));
      d.felder.nummern = [...(d.felder.nummern || []), ...weitere];
      // 0.4.45 (HS4/Klaus 17.12.): Person aus dem Haushalt der Hülle (Profil der Akte), wenn sie dort sicher erkannt wird; ein Kennzeichen ist das Fahrzeug, nicht die Person
      const va = anschriftText(voll), b = erkenneBetrifft(va), hz = personZuordnen(va, b?.wert, HAUSHALT);
      let bz = (hz?.sicher ? hz : b || hz) || { wert: "unbekannt", sicher: false, grund: "keine Anrede, kein Anschriftfeld", quelle: "regel" as const };
      // 2.28.128 (HS5/Klaus 19.12.): dein Name im Anschriftfeld (auch mit Lesefehlern) – du bist gemeint, ohne Rückfrage
      { const ICH = ichJetzt(); if ((!bz.sicher || /^(?:herrn?|frau)\s/i.test(bz.wert) && !hz?.sicher) && ICH && !(globalThis as { __personAlt?: boolean }).__personAlt && ichImAnschriftfeld(va) && !(hz && hz.wert !== "unbekannt" && !hz.sicher && !nameGleich(hz.wert, ICH.name))) bz = { wert: ICH.name, sicher: true, grund: "dein Name im Anschriftfeld", quelle: "regel" }; }
      { const ICH = ichJetzt(); if (!bz.sicher && ICH) { try { const t = ICH.imText(voll); if (t?.name || t?.anschrift) bz = { wert: ICH.name, sicher: true, grund: t.name ? "dein Name steht im Text" : "deine Anschrift steht im Text", quelle: "regel" }; } catch { /* Hülle antwortet nicht – bleibt offen */ } } }
      // 2.28.128 (HS5/Klaus 19.12.): die Akte gleicht alle Personen ab (Name, Anschrift, Geburtsdatum, Nummern) – sicher → ohne Rückfrage, sonst Vorschlag
      // 2.28.131: auch „Familie X“ ist keine Person – ein sicherer Treffer der Akte (z. B. über die Mitgliedsnummer) geht vor
      if ((!bz.sicher || /^(?:herrn?|frau|familie)\s/i.test(bz.wert) && !hz?.sicher) && !(globalThis as { __personAktenAlt?: boolean }).__personAktenAlt) {
        const pt = personAbgleich(voll);
        if (pt && (pt.sicher || !bz.sicher)) bz = { wert: pt.name, sicher: pt.sicher, grund: `aus der Akte: ${pt.treffer.join(", ") || "Treffer"}`, quelle: "regel" };
      }
      // 2.28.131 (HS5/Klaus 20.12.): beim Kontoauszug ist die Person der Kontoinhaber („Kontoinhaber: …“ im Kopf, sonst der Name im Anschriftfeld)
      if (/kontoauszug/i.test(d.felder.schriftstueck?.wert || "") && !kontoauszugAlt() && (!bz.sicher || bz.wert === "unbekannt" || /^(?:herrn?|frau|familie)\s/i.test(bz.wert))) {
        const ki = kontoinhaber(voll); if (ki) bz = { wert: ki, sicher: true, grund: "Kontoinhaber im Kopf des Kontoauszugs", quelle: "regel" };
      }
      { const an = anzeigeName(bz.wert); if (an !== bz.wert) bz = { ...bz, wert: an, grund: `${bz.grund} („${bz.wert}“)` }; } // 0.4.62: immer der Anzeigename der Person
      setze(d, "betrifft", bz);
      if (!kontoauszugAlt()) { const k = kontoErgaenzen(d); for (const f of ["konto", "zeitraum"] as const) { if (k[f]) (d as Record<string, unknown>)[f] = k[f]; else delete d[f]; } } // 0.4.59: Konto und Zeitraum; von dir Gesetztes bleibt
      const kz = kennzeichenImText(voll, { streng: true })[0]; if (kz) d.fahrzeug = kz;
      // Feste Regel zuerst; ist sie nicht sicher, wählt die gelernte Frist-Wahl unter den Daten im Text oder „keine Frist“ (lib/fristwahl.ts)
      const fr = erkenneFrist(voll, d.felder.datum?.wert, d.felder.datum?.sicher !== false);
      if (!nieFrist(d.felder.schriftstueck?.wert, voll)) setze(d, "frist", fr?.sicher ? fr : fristWaehlen(voll, fr, d.felder.datum)); // 0.4.61: Kontoauszug, Rechnungsabschluss, Gehaltsabrechnung nie
      setze(d, "betrag", erkenneBetrag(voll));
      const g = gehaltLesen(voll, true), eigene = istGehaltsabrechnung(voll); // 0.4.69: ein Krankengeld-Brief nennt dieselben Werte – Auszahlung ja, Gehalt nein
      // 2.28.124 (Klaus' feste Regel): die Auszahlung UNTER den Nettoabzügen geht vor – gehaltLesen nimmt sonst die erste „Auszahlung“ (alte Formulare: Brutto-Spalte)
      const lohn0 = betragLohn(voll), lohn = lohn0?.wert ? lohn0 : undefined, ohneAuszahlung = lohn0 && !lohn0.wert ? lohn0.grund : "";
      if (g) { if (eigene) d.gehalt = g; if (lohn) g.auszahlung = lohn.wert.replace(/\s*€$/, ""); else if (ohneAuszahlung) delete g.auszahlung; else if (g.auszahlung) setze(d, "betrag", { wert: `${g.auszahlung} €`, sicher: true, grund: "Auszahlungsbetrag der Gehaltsabrechnung", quelle: "regel" }); }
      // 2.28.125 (für BookLedger): alle Beträge mit Rolle; bei Gehalt die Auszahlung aus der festen Regel; `betrag` = Hauptbetrag (solange nicht von dir)
      { const liste = betraegeLesen(voll, d.felder.schriftstueck?.wert), gehalt = !!g;
        const ausz = lohn ? centAus(lohn.wert) : g?.auszahlung ? centAus(g.auszahlung) : null;
        if (ausz) { const ohne = liste.filter((b) => b.rolle !== "auszahlung"); ohne.push({ rolle: "auszahlung", cent: ausz, quelle: "regel", sicher: lohn?.sicher !== false, grund: lohn?.grund || "Auszahlungsbetrag der Gehaltsabrechnung" }); liste.splice(0, liste.length, ...ohne); }
        // 0.4.48 (HS5: Rollen wie BookLedgerPro `lohnbuchung.js` – brutto, lohnsteuer, soli, kirchensteuer, svAN, auszahlung): die Monatswerte der Abrechnung
        // mit fester Rolle, und dieselbe Gegenprüfung Netto ≈ Brutto − Steuern − SV-Anteil (cent-genau ± 1 €); passt sie nicht, sind Brutto/Netto „bitte prüfen“
        if (g && gehalt && !lohnRollenAlt()) {
          const dazu = (rolle: BetragRolle, cent: number | null | undefined, grund: string) => { if (cent && cent > 0 && !liste.some((b) => b.rolle === rolle)) liste.push({ rolle, cent, quelle: "regel", sicher: true, grund }); };
          dazu("brutto", centAus(g.brutto), "Gesamt-Brutto der Abrechnung"); dazu("netto", centAus(g.netto), "Netto-Verdienst der Abrechnung");
          dazu("lohnsteuer", centAus(g.lohnsteuer), "Lohnsteuer"); dazu("soli", centAus(g.soli), "Solidaritätszuschlag"); dazu("kirchensteuer", centAus(g.kirchensteuer), "Kirchensteuer");
          const sv = [g.kv, g.rv, g.av, g.pv].map((x) => centAus(x)).filter((c): c is number => !!c && c > 0);
          if (sv.length) dazu("sv-an", sv.reduce((a, b) => a + b, 0), `Sozialversicherung Arbeitnehmer (${sv.length} Zweige)`);
          const c = (r: string) => liste.find((b) => b.rolle === r)?.cent || 0;
          if (c("brutto") && c("netto") && c("lohnsteuer") && c("sv-an") && Math.abs(c("netto") - (c("brutto") - c("lohnsteuer") - c("soli") - c("kirchensteuer") - c("sv-an"))) > 100)
            for (const b of liste) if (b.rolle === "brutto" || b.rolle === "netto") { b.sicher = false; b.grund = "Netto passt nicht zu Brutto − Steuern − SV-Anteil – bitte prüfen"; }
        }
        const haupt = hauptRolle(d.felder.schriftstueck?.wert, liste, gehalt), hb = liste.find((b) => b.rolle === haupt);
        // 0.4.65: derselbe Betrag, über den sich die beiden Leser nicht einig sind, wird durch seine Rolle nicht sicher („Summe Entgelte 29,20 / Auszahlungsbetrag 6.155,10“)
        { const f = d.felder.betrag; if (hb && !gehalt && hb.sicher && f && !f.sicher && f.quelle === "regel" && f.grund?.includes(ZWEI_LESARTEN) && centAus(f.wert) === hb.cent) { hb.sicher = false; hb.grund = f.grund; } }
        d.betraege = liste;
        // Kontoauszug (2.28.131): der neue Saldo ist der Hauptbetrag, auch gegen eine „Summe …“, die der allgemeine Leser fand
        // 0.4.64: ebenso Nachzahlung und Erstattung einer Abrechnung („Gesamtkosten 2.612,48 … Nachzahlung 212,48“)
        const kontoHaupt = (haupt === "saldo-neu" || !gehalt && (haupt === "nachzahlung" || haupt === "erstattung") && /abrechnung/i.test(d.felder.schriftstueck?.wert || "")) && d.felder.betrag?.quelle !== "du" && d.felder.betrag?.quelle !== "ki";
        const offen = haupt === "zu-zahlen" && d.felder.betrag?.quelle === "regel" && !!d.felder.betrag.grund?.includes(ZWEI_LESARTEN); // 0.4.65: uneins bleibt uneins
        if (hb && hb.sicher && !offen && (!d.felder.betrag?.sicher || kontoHaupt && centAus(d.felder.betrag?.wert) !== hb.cent)) setze(d, "betrag", { wert: centText(hb.cent), sicher: true, grund: `${rolleAnzeige(hb.rolle)}: ${hb.grund || ""}`.trim(), quelle: "regel" });
        // 0.4.48 (Klaus' Dezember-Abrechnung: Betrag „-800,00 €“ aus den Netto-Abzügen): eine Gehaltsabrechnung hat nie einen negativen Hauptbetrag – ohne Auszahlung bleibt er unsicher
        const bc = centAus(d.felder.betrag?.wert);
        // 0.4.48 (Gerätefund Aug 2012: 9.000,00 €): ohne Auszahlung/Netto-Zeile ist der Betrag einer Gehaltsabrechnung nie sicher (Brutto/Jahreswert)
        if (ohneAuszahlung && d.felder.betrag?.quelle === "regel" && d.felder.betrag.sicher) setze(d, "betrag", { ...d.felder.betrag, sicher: false, grund: ohneAuszahlung });
        if (gehalt && !lohnRollenAlt() && bc !== null && bc < 0 && d.felder.betrag?.quelle === "regel") setze(d, "betrag", { ...d.felder.betrag!, sicher: false, grund: "negativer Betrag aus den Netto-Abzügen – keine Auszahlung gefunden, bitte prüfen" }); }
    }
    for (const r of regeln) lernregelAnwenden(d, r);
  }
  d.stufe = Math.max(d.stufe, stufe);
  return d;
}

/** 0.4.45: Haushalt der Hülle (Personen, Fahrzeuge, Nummern aus dem Profil der Akte) – nur auf dem Gerät, ohne Hülle leer. */
let HAUSHALT: Haushalt | null = null;
/** Prüfschalter für die Gegenprobe (nur Proben): alter Bereich bei Werkstattrechnungen. */
export let __werkstattBereichAlt = false;
export function __werkstattBereichAltSetzen(an: boolean) { __werkstattBereichAlt = an; }
const WERKSTATT_WORT = /(?<![a-zäöüß])(?:HU\s*\/\s*AU|hauptuntersuchung|abgasuntersuchung|inspektion|ölwechsel|oelwechsel|motoröl|bremsbel(?:ä|ae)ge?|bremsscheiben?|bremsflüssigkeit|reifenwechsel|radwechsel|zahnriemen|kupplung|auspuff|stoßdämpfer|achsvermessung|einspritz[a-zäöüß]*|kfz-werkstatt|autowerkstatt|werkstatt[a-zäöüß]*|kilometerstand|km-stand|tachostand)(?![a-zäöüß])/i;
const FAHRGESTELL = /\b(?:fahrgestell(?:-?nr\.?|nummer)|FIN|VIN)\s*:?\s*([A-HJ-NPR-Z0-9]{17})\b/i;
const MOTORRAD_WORT = /(^|[^a-zäöü])(motorrad[a-zäöü]*|kraftrad|leichtkraftrad|krad|motorroller)($|[^a-zäöü])/i;
const AUTO_WORT = /(^|[^a-zäöü])(auto|autos|pkw|pkws|personenkraftwagen|wohnmobil)($|[^a-zäöü])/i; // wie FA lib/fahrzeug-erkennung.ts: Auto vor Motorrad
const kzNorm = (s: string) => s.toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g, "");
/** Fahrzeugbereich einer Werkstatt-/Fahrzeugunterlage: Kennzeichen (mit Feldwort) oder Fahrgestellnummer, dazu ein eigenes Fahrzeug
 *  aus dem Haushalt oder ein Werkstatt-Wort. Motorrad nur bei Motorrad-Wort ohne Auto-Wort (Auto vor Motorrad wie die FA), sonst Auto & Mobilität. */
export function werkstattBereich(text: string, kz?: string): { wert: "Auto & Mobilität" | "Motorrad"; grund: string } | undefined {
  const fin = FAHRGESTELL.exec(text)?.[1];
  if (!kz && !fin) return undefined;
  const eigene = (HAUSHALT?.fahrzeuge || []).map((f) => kzNorm(typeof f === "string" ? f : f.kennzeichen));
  const eigenes = kz && eigene.includes(kzNorm(kz));
  const w = WERKSTATT_WORT.exec(text)?.[0];
  if (!eigenes && !w) return undefined;
  const was = kz ? `Kfz-Kennzeichen ${kz}` : "Fahrgestellnummer";
  return { wert: MOTORRAD_WORT.test(text) && !AUTO_WORT.test(text) ? "Motorrad" : "Auto & Mobilität", grund: `${was} im Text und ${eigenes ? "eigenes Fahrzeug" : `„${w}“`} – Fahrzeugunterlage` };
}
export function haushaltSetzen(h: Haushalt | null | undefined) { HAUSHALT = h && Array.isArray(h.personen) ? h : null; schreibweisenAkte(HAUSHALT); }
/** 0.4.45 (FA #412): „du“ = Handy-Besitzer aus der Akte – seit 2.28.125 in `lib/ich.ts` (auch das Lernen braucht ihn). */
export { ichSetzen, type Ich } from "./ich.ts";

/** Felder, die nach dem gegebenen Sieb noch unsicher sind (nur die dieses Siebs). */
export function unsichereFelder(d: Datei, stufe: number): string[] {
  if (gesperrt(d)) return [];
  const je: Record<number, Array<keyof Datei["felder"]>> = { 2: ["schriftstueck"], 3: ["kategorie"], 4: ["absender"], 5: ["betrifft"] };
  return (je[stufe] || []).filter((f) => { const v = d.felder[f] as Wert | undefined; return v && !v.sicher && !d.bestaetigt?.[f as "kategorie"]; }) as string[];
}

export const istUnsicher = (d: Datei, stufe: number) => unsichereFelder(d, stufe).length > 0;

/** Alle noch unsicheren Felder aus allen Sieben, die über die Datei gelaufen sind (für die Prüfliste). */
export const offeneFelder = (d: Datei): string[] => [2, 3, 4, 5].filter((s) => s <= d.stufe).flatMap((s) => unsichereFelder(d, s));

/** 0.4.45 (HS4/Klaus 17.12.): „unsicher“ heißt Art oder Bereich offen. Offene Nebenfelder (Absender, Person) stehen an der Zeile, machen die Datei aber nicht unsicher. */
export const KERN_FELDER = ["schriftstueck", "kategorie"] as const;
export const unsicherKern = (d: Datei): boolean => offeneFelder(d).some((f) => f === "schriftstueck" || f === "kategorie");
/** Offene Nebenfelder („Absender?“, „Person?“) für den Hinweis an der Zeile. */
export const offeneNebenfelder = (d: Datei): string[] => offeneFelder(d).filter((f) => f !== "schriftstueck" && f !== "kategorie");

/** 2.28.125 (HS5 08:04): von Hand geändert (Stift, an der Trennlinie oder im Steckbrief gesetzt) – bleibt immer; „nur bestätigt“ (Haken, „Alles übernehmen“,
 *  „Stimmt“, KI) darf eine neue Regel bzw. ein neuer KI-Plan überschreiben. */
export const vonHandGeaendert = (w?: Wert) => !!w && w.quelle === "du" && /^von dir (?:korrigiert|geändert|beim Trennen|gesetzt)/.test(w.grund || "");
/** 2.28.125 (HS5/Klaus 18.12.): Stand der Sieb-Regeln. Bei jeder Kern-Änderung, die gesiebte Werte ändert, erhöhen – die App ordnet dann
 *  einmal alles neu ein (`neuEinordnen`), was nicht von dir bzw. der KI stammt.
 *  0.4.69 (Abrechnungsmonat) bewusst NICHT erhöht: das hätte schon sortierte Abrechnungen ohne Rückfrage umbenannt. Sie gehen über „Neu auswerten“ (Vorschau alt → neu). */
const lohnRollenAlt = () => !!(globalThis as { __lohnRollenAlt?: boolean }).__lohnRollenAlt;
const tabellenkopfAltS = () => !!(globalThis as { __tabellenkopfAlt?: boolean }).__tabellenkopfAlt;
export const KERN_STAND = "2.28.143"; // 0.4.61: Werbespruch und Satzstück nie Absender, „…-Kunde“ nie Person; Konto ohne „BIC“; Kontoauszug und Gehaltsabrechnung ohne Frist · 0.4.59: Konto als Feld · 0.4.58: Agentur für Arbeit nie „Gesundheit“, Logo-Rest vor Behörden weg · 0.4.57: „Pers.-Nr.“ ist eine Personalnummer · 0.4.54: Tabellenkopf der Sozialversicherung nie Absender, Gehalt ohne lesbare Auszahlung nie Brutto
/** Eine schon gesiebte Datei mit den jetzigen Regeln neu einordnen: frisch bis zur bisherigen Stufe sieben.
 *  2.28.125 (HS5 08:04): von Hand Geändertes (Stift, an der Trennlinie gesetzt) bleibt immer; nur Bestätigtes (Haken, „Alles übernehmen“, „Stimmt“, KI)
 *  bleibt, außer der alte Wert ist nach den neuen Regeln falsch (eigener Name als Absender, Eintritt/Geburt/Übergabetag als Datum, bei Gehalt nicht der
 *  Abrechnungsmonat bzw. nicht die Auszahlung) – dann der neue Wert, gemerkt in `neuEingeordnet` (alt → neu). Alles andere (auch Nummern) kommt neu. */
export function neuEinordnen(d: Datei, regeln: Lernregel[] = []): Datei {
  if (gesperrt(d) || d.stufe < 2) return d;
  const frisch = siebe({ ...d, felder: {}, bestaetigt: {}, gehalt: undefined, fahrzeug: undefined, stufe: 1 }, d.stufe, regeln);
  const text = d.volltext || d.kopfText || "";
  const alt = d.felder as Record<string, Wert | undefined>, neu = frisch.felder as Record<string, Wert | undefined>;
  const vonHand = vonHandGeaendert;
  const bestaetigt = (k: string, w?: Wert) => !!(d.bestaetigt?.[k as "kategorie"] || (w && (w.quelle === "du" || w.quelle === "ki")));
  const gehalt = istGehaltsabrechnung(text);
  const falsch = (k: string, a: Wert, n?: Wert): boolean => {
    if (k === "absender" && !n && nieAbsender(a.wert)) return true;
    if (k === "frist" && nieFrist((alt.schriftstueck && (vonHand(alt.schriftstueck) || bestaetigt("schriftstueck", alt.schriftstueck)) ? alt : neu).schriftstueck?.wert, text)) return true;
    if (k === "betrifft" && istRolle(a.wert)) return n?.wert !== a.wert; // 0.4.61: „Herr Festnetz-Kunde“ ist keine Person
    // 0.4.54 (HS5 22.12.2026: „Bewerbungsunterlagen · Name · 17.12.2026“ – der Scan-Tag): ein bestätigtes Datum, dessen Jahr nirgends im Text steht, kam nicht aus dem Dokument
    if (k === "datum" && /^\d{4}-/.test(a.wert) && text.trim() && !new RegExp(`(?<!\\d)${a.wert.slice(0, 4)}(?!\\d)|[./-]\\s?${a.wert.slice(2, 4)}(?!\\d)`).test(text)) return n?.wert !== a.wert;
    if (!n || n.wert === a.wert) return false;
    if (k === "absender") return nieAbsender(a.wert) || istEigenerName(a.wert, text) || (/kontoauszug/i.test(frisch.felder.schriftstueck?.wert || "") && !kontoauszugAlt() && istKontoinhaber(a.wert, text));
    if (k === "datum") {
      const [j, m, t] = a.wert.split("-"), roh = `${t}\\.${m}\\.(?:${j}|${j.slice(2)})`;
      if (new RegExp(`(?:eintritt|austritt|geburt\\w*|geb\\.|geboren)[^\\n]{0,20}?${roh}`, "i").test(text)) return true;
      if (d.geaendert && a.wert === new Date(d.geaendert).toISOString().slice(0, 10) && !new RegExp(roh).test(text)) return true; // Übergabe-/Lesetag
      return gehalt && /^Abrechnungsmonat/.test(n.grund || "") && (n.wert.slice(0, 7) !== a.wert.slice(0, 7) || n.wert === monatsLetzter(n.wert.slice(0, 7))); // 0.4.69: ein Zahltag ersetzt kein bestätigtes Datum desselben Monats
    }
    if (k === "betrag") return gehalt && n.sicher && !!frisch.gehalt?.auszahlung && n.wert.replace(/\s*€$/, "") === frisch.gehalt.auszahlung;
    return false;
  };
  const felder: Datei["felder"] = { nummern: frisch.felder.nummern };
  const geaendert: Array<{ feld: string; von: string; zu: string }> = [];
  for (const k of new Set([...Object.keys(alt), ...Object.keys(neu)])) {
    if (k === "nummern") continue;
    const a = alt[k], n = neu[k];
    let w = n;
    if (a && vonHand(a)) w = a;
    else if (a && bestaetigt(k, a)) {
      if ((k === "datum" || k === "frist") && (!n || k === "frist") && falsch(k, a, n)) { w = undefined; geaendert.push({ feld: k, von: a.wert, zu: "–" }); }
      else if (falsch(k, a, n) && (!n || n.wert === "unbekannt")) { w = { wert: "unbekannt", sicher: false, quelle: "regel", grund: `bisher „${a.wert}“ – das ist ${k === "betrifft" ? "keine Person" : "nicht der Absender"}, bitte prüfen` }; geaendert.push({ feld: k, von: a.wert, zu: "unbekannt" }); }
      else if (falsch(k, a, n)) { w = { ...n!, sicher: true, grund: `${n!.grund} (neu eingeordnet, vorher „${a.wert}“)` }; geaendert.push({ feld: k, von: a.wert, zu: n!.wert }); }
      else w = a;
    }
    if (w) (felder as Record<string, Wert>)[k] = w;
  }
  // 2.28.131 (HS5/Klaus 20.12.: Personen werden in der Akte nachgetragen): eine bestätigte oder von Hand gesetzte Person bleibt – ordnet die Akte das
  // Dokument aber über eine starke Kennung (Nummer: SV-, Personal-, Kunden-, Konto-Nr. …) sicher einer ANDEREN Person zu, steht das Feld auf
  // „bitte prüfen“ mit beiden Werten (nie still überschrieben). Schalter `__personKonfliktAlt`.
  let bestaetigtNeu = d.bestaetigt;
  { const p = felder.betrifft as Wert | undefined;
    if (p?.wert && p.wert !== "unbekannt" && (vonHand(p) || bestaetigt("betrifft", p)) && !(globalThis as { __personKonfliktAlt?: boolean }).__personKonfliktAlt) {
      const pt = personAbgleich(text), gl = (a: string, b: string) => { const x = a.toLowerCase().replace(/[^a-zäöüß]/g, ""), y = b.toLowerCase().replace(/[^a-zäöüß]/g, ""); return !!x && !!y && (x.includes(y) || y.includes(x)); };
      if (pt?.sicher && pt.treffer.some((t) => /nummer/i.test(t)) && !gl(pt.name, p.wert) && !/^bitte prüfen/.test(p.grund || "")) {
        (felder as Record<string, Wert>).betrifft = { ...p, sicher: false, grund: `bitte prüfen: die Akte ordnet „${pt.name}“ zu (${pt.treffer.join(", ")}) – gespeichert „${p.wert}“` };
        if (bestaetigtNeu?.betrifft) { bestaetigtNeu = { ...bestaetigtNeu }; delete bestaetigtNeu.betrifft; }
      }
    } }
  const eigen: Betrag[] = (d.betraege || []).filter((b) => b.quelle !== "regel");
  const betraege = [...eigen, ...(frisch.betraege || []).filter((b) => !eigen.some((e) => e.rolle === b.rolle))];
  return kontoErgaenzen({ ...d, felder, ...(bestaetigtNeu !== d.bestaetigt ? { bestaetigt: bestaetigtNeu } : {}), gehalt: frisch.gehalt ?? d.gehalt, fahrzeug: frisch.fahrzeug ?? d.fahrzeug, richtung: frisch.richtung ?? d.richtung, ...(betraege.length ? { betraege } : {}), ...(geaendert.length ? { neuEingeordnet: geaendert } : {}) }); // 0.4.61: auch Konto und Zeitraum nach den heutigen Regeln
}
