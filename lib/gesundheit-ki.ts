// 2.28.123 (unabhängige Prüfung, HS4): Gesundheitsunterlagen gehen nicht an eine KI, solange „Gesundheit verdecken“ an ist – auch bei
// „Mit KI bearbeiten“ (Eingang, Bibliothek, Stapel prüfen) und im KI-Fenster. Entschieden wird nach Bereich und Art der Unterlage, NICHT
// nach Wörtern im Text (sonst träfe es jede Lohnabrechnung mit „Krankenversicherung“). Ohne Importe (Probe run-gesundheit-ki-tests).

export const GESUNDHEIT_BEREICH = "Gesundheit & Pflege";
/** Arten, die immer Gesundheit sind – geprüft an der Art bzw. am ersten Teil des Titels („Befund · Praxis … · 12.03.2026“). */
const GESUNDHEIT_ARTEN_ALT = /^(?:Befund|Laborbefund|Arztbrief|Entlass(?:ungs)?bericht|Rezept|E-?Rezept|(?:Heilmittel)?verordnung|Verordnung\s+\S+|Überweisung(?:sschein)?\s+(?:zum|zur)\s+\S+|Arbeitsunfähigkeitsbescheinigung|AU(?:-Bescheinigung)?|Krankmeldung|Attest|Impfpass|Impfnachweis|Diagnose|Therapiebericht|Pflegegutachten|Reha-?Bericht|Krankenhausbericht|Röntgenbefund|MRT-?Befund|Heil-\s*und\s*Kostenplan)$/i;
/** Runde 5 (HS4): „Befund“ allein ist keine Gesundheitsart (Kfz-, Bau-, Baumgutachten gehen mit). */
const GESUNDHEIT_ARTEN_NEU = /^(?:Laborbefund|Arztbrief|Entlass(?:ungs)?bericht|Rezept|E-?Rezept|(?:Heilmittel)?verordnung|Verordnung\s+\S+|Überweisung(?:sschein)?\s+(?:zum|zur)\s+\S+|Arbeitsunfähigkeitsbescheinigung|AU(?:-Bescheinigung)?|Krankmeldung|Attest|Impfpass|Impfnachweis|Diagnose|Therapiebericht|Pflegegutachten|Reha-?Bericht|Krankenhausbericht|Röntgenbefund|MRT-?Befund|Heil-\s*und\s*Kostenplan)$/i;

const r5Alt = () => !!(globalThis as { __gesundheitKi4Alt?: boolean }).__gesundheitKi4Alt;
const artGesund = (art: string) => (r5Alt() ? GESUNDHEIT_ARTEN_ALT : GESUNDHEIT_ARTEN_NEU).test(art);
/** Runde 5: Krankheit/Behinderung auch ohne Arzt – sicherer Weg, diese Unterlagen bleiben hier. */
const TEXT_RIEGEL_R5 = /(?<![\p{L}])(?:Depression\p{L}*|depressiv\p{L}*|ADHS|ADS|Autismus|Autist\p{L}*|Legasthenie|Dyskalkulie|GdB|Grad\s+der\s+Behinderung|Merkzeichen|arbeitsunfähig\s+erkrankt|Insulin\p{L}*|Metformin|Inkontinenz\p{L}*|Sanitätshaus\p{L}*|Eingliederungsmanagement|BEM-Gespräch)(?![\p{L}])/u;
const r6Alt = () => r5Alt() || !!(globalThis as { __gesundheitKi5Alt?: boolean }).__gesundheitKi5Alt;
/** Runde 6 (HS4 G): Krankheitsnamen und -endungen, auch im Wort („Sehbehinderung“, „Chemotherapie“, „Herzinfarkt“). */
/** Stand 0efcab7 (Gegenprobe `__gesundheitKi6Alt`): „…sucht“ traf auch „besucht/versucht“, jede „…behinderung“ zählte. */
const TEXT_RIEGEL_R6_ALT = /(?:\p{L}*(?:krankheit|erkrankung|behinderung|therapie|infarkt)\p{L}*|\p{L}+(?:sucht|abhängigkeit)(?![\p{L}])|(?<![\p{L}])(?:Epilepsie|epileptisch\p{L}*|Krebs\p{L}*|Tumor\p{L}*|Leukämie|Schwangerschaft\p{L}*|schwanger|Beschäftigungsverbot|Mutterschutz|Demenz|Alzheimer|Schizophrenie|Psychose|Zöliakie|Diabetes|Schwerhörig\p{L}*|Hörgerät\p{L}*|Blindengeld|Blindheit|Sehbehindert\p{L}*|Rollstuhl\p{L}*|Dialyse|Transplantation|HIV|Hepatitis)(?![\p{L}]))/u;
const TEXT_RIEGEL_R6 = /(?:(?<![\p{L}])(?!(?:Verkehrs|Bau|Bahn|Sicht|Betriebs|Straßen)behinderung)\p{L}*(?:[Kk]rankheit|[Ee]rkrankung|[Bb]ehinderung|[Tt]herapie|[Ii]nfarkt)\p{L}*|(?<![\p{L}])(?:Alkohol|Drogen|Spiel|Nikotin|Medikamenten|Mager|Ess|Kauf|Internet|Glücksspiel)?[Ss]ucht(?:erkrankung|klinik|beratung|kranke[rn]?)?(?![\p{L}])|\p{L}*(?:[Aa]lkohol|[Dd]rogen|[Mm]edikamenten|[Nn]ikotin)abhängigkeit|(?<![\p{L}])(?:Epilepsie|epileptisch\p{L}*|Krebs\p{L}*|Tumor\p{L}*|Leukämie|Schwangerschaft\p{L}*|schwanger|Beschäftigungsverbot|Mutterschutz|Demenz|Alzheimer|Schizophrenie|Psychose|Zöliakie|Diabetes|Schwerhörig\p{L}*|Hörgerät\p{L}*|Blindengeld|Blindheit|Sehbehindert\p{L}*|Rollstuhl\p{L}*|Dialyse|Transplantation|HIV|Hepatitis|Schlaganfall\p{L}*|Wiedereingliederung)(?![\p{L}]))/u;
/** Erwerbsminderung/Berufsunfähigkeit nur mit Personenbezug (Bescheid, Bewilligung, Ablehnung, Antrag, „Ihre“) – nicht Renteninformation, nicht Beitragsrechnung. */
const ERWERB = /(?<![\p{L}])(?:Erwerbsminderung\p{L}*|erwerbsgemindert\p{L}*|Berufsunfähigkeit\p{L}*|berufsunfähig)(?![\p{L}])/u;
const ERWERB_PERSON = /(?<![\p{L}])(?:Bescheid|Bewilligung|bewilligt|Ablehnung|abgelehnt|Antrag|Ihre|Ihr|Leistungsfall|Gutachten)(?![\p{L}])/u;
const ERWERB_NICHT = /(?<![\p{L}])(?:Renteninformation|Rentenauskunft|Beitragsrechnung|Beitragsübersicht|Versicherungsschein|Nachtrag)(?![\p{L}])/u;
/** Unterbringung nur mit Gericht/Beschluss/Psychiatrie/geschlossen/§ 1906/PsychKG daneben (nicht Hotel). */
const UNTERBRINGUNG = /(?<![\p{L}])Unterbringung\p{L}*(?![\p{L}])/u, UNTERBRINGUNG_KONTEXT = /(?:Gericht|Beschluss|Psychiatrie|psychiatrisch|geschlossen|§\s*1906|PsychKG|Betreuung)/u;
/** Enger Textriegel (Prüfung Runde 2, M4): nur ganze Fachwörter der Behandlung oder ein ICD-Fund – kein „Krankenversicherung“. */
const TEXT_RIEGEL = /(?<![\p{L}])(?:Diagnosen?|Anamnese|Therapie(?:plan|bericht)?|Patient(?:in|en)?|Medikation\p{L}*|Medikament\p{L}*|arbeitsunfähig\p{L}*|Arbeitsunfähigkeit\p{L}*|ärztlich\p{L}*|Psychotherap\p{L}*|Mutterpass|Behinderung\p{L}*|Schwerbehindert\p{L}*|Pflegegrad\p{L}*|Pflegestufe|Krankengeld\p{L}*|Attest|D-Arzt\p{L}*|Betriebsarzt\p{L}*|Durchgangsarzt\p{L}*)(?![\p{L}])|(?:ICD(?:-10)?(?:-GM)?|Diagnosen?|Dg\.)\s*:?\s*[A-TV-Z]\d{2}(?:\.\d{1,2})?/u;
/** Nie Gesundheit, auch wenn ein Wort passt: Werkstatt/Fahrzeug („Fehlerdiagnose“, „Befund“ am Fahrzeug), Steuer („Krankheitskosten“), Tierarzt. */
const NICHT_GESUND = /(?<![\p{L}])(?:Tierarzt\p{L}*|Tierärztin|Tierklinik|Tierpraxis|Werkstatt|Autohaus|Kfz|Fahrzeug\p{L}*|Hauptuntersuchung|TÜV|Steuerbescheid|Einkommensteuer\p{L}*|Finanzamt)(?![\p{L}])/iu;

/** Runde 3 der Prüfung (HS4 17.12.): Arzt/Praxis/Klinik im Kopf (Titel, erste zwei Zeilen) ist Gesundheit. */
const KOPF_ARZT_ALT = /(?:arzt|ärztin|ärztlich|praxis|klinik|krankenhaus|psychotherap|hebamme|physiotherap)/iu;
/** Runde 7 Nachtrag (HS4): auch Fachrichtungen im Kopf – Dr. med, MVZ, Heilkunde, Medizin (nicht Tier-/Veterinär), Patholog-, Radiolog-,
 *  …logie/…iatrie/Orthopäd (nicht Techno-/Bio-/Öko-/Geo-/Theo-/Astro-/Sozio-…logie), Organ + „zentrum“. Auf dem rohen Text. */
const KOPF_ARZT = /(?:arzt|ärztin|ärztlich|praxis|klinik|krankenhaus|psychotherap|hebamme|physiotherap|dr\.\s?med|(?<![\p{L}])MVZ(?![\p{L}])|heilkunde|(?<!tier|veterinär|Tier|Veterinär)medizin|patholog|radiolog|orthopäd|(?<![\p{L}])(?!(?:techno|bio|baubio|öko|geo|theo|astro|sozio|archäo|ideo|termino|metho|chrono|myth)logie)\p{L}{2,}logie|\p{L}{2,}iatrie|(?:haut|lungen|gefäß|augen|hör|herz|brust|darm|schmerz|schlaf|diagnostik|endoskopie)-?zentrum)/iu;
/** Die Ausnahme nur aus Titel/Absender (erste zwei Zeilen) und nur Tierarzt, Autohaus, Steuerbescheid – sie geht nie vor Bereich und Art. */
const NICHT_GESUND_KOPF = /(?:tierarzt|tierärztin|tierklinik|tierpraxis|pferdepraxis|pferdeklinik|veterinär|autohaus|steuerbescheid|bescheid\s+für\s+\d{4}\s+über\s+einkommensteuer)/iu;
export type GesundheitMerkmal = { bereich?: string | null; art?: string | null; titel?: string | null; text?: string | null;
  /** Art laut Akte, nur um einen Vertrag zu erkennen (Klauseln) – sie macht nichts zur Gesundheitsunterlage und hebt den Titel nicht auf. */
  dokumentart?: string | null };
export function istGesundheitsUnterlage(u: GesundheitMerkmal): boolean {
  const alt = (globalThis as { __gesundheitKi2Alt?: boolean }).__gesundheitKi2Alt;
  if (!alt && !(globalThis as { __gesundheitKi3Alt?: boolean }).__gesundheitKi3Alt) return gesundheitNachStelle(u);
  const kopf = `${u.titel || ""}\n${(u.text || "").slice(0, 600)}`;
  if (!alt && NICHT_GESUND.test(kopf)) return false;
  const b = (u.bereich || "").trim();
  if (b === GESUNDHEIT_BEREICH || /^Gesundheit\b/i.test(b)) return true;
  const art = (u.art || (u.titel || "").split(/\s+[·–|]\s+|\s+-\s+/)[0] || "").trim();
  if (art && artGesund(art)) return true;
  return !alt && !!u.text && TEXT_RIEGEL.test(u.text);
}
/** Reihenfolge (Runde 3): Bereich und Art entscheiden zuerst; dann die enge Ausnahme aus dem Kopf (Tierarzt, Autohaus, Steuerbescheid);
 *  dann Arzt/Praxis im Kopf und der Textriegel. „Fahrzeug“ im Text eines D-Arzt-Berichts macht ihn nicht zur Kfz-Sache. */
const r7Alt = () => r6Alt() || !!(globalThis as { __gesundheitKi6Alt?: boolean; __gesundheitKi7Alt?: boolean }).__gesundheitKi6Alt || !!(globalThis as { __gesundheitKi7Alt?: boolean }).__gesundheitKi7Alt;
/** Runde 7 Nachtrag (a): der ganze Bereich Gesundheit – Kranken-/Pflegekasse, Apotheke, Pflegedienst/-heim, Sanitätshaus, Zahnzusatz im Kopf. */
const KOPF_KASSE = /(?:krankenkasse|krankenversicherung|(?<![\p{L}])(?:AOK|BKK|IKK|DAK|KKH|hkk|TK|Barmer)(?![\p{L}])|ersatzkasse|pflegekasse|pflegeversicherung|apotheke|pflegedienst|pflegeheim|seniorenheim|seniorenresidenz|altenheim|sanitätshaus|zahnzusatz|zahnersatz)/iu;
/** … außer reine Beitragsbescheinigung für die Steuer bzw. Lohnabrechnung (Arbeitgeber-Absender). */
const KASSE_NICHT = /(?:beitragsbescheinigung|bescheinigung\s+(?:über|der)\s+(?:gezahlte|geleistete)n?\s+beitr|für\s+(?:die|ihre)\s+steuer|einkommensteuer|lohnabrechnung|gehaltsabrechnung|entgeltabrechnung|verdienstabrechnung|lohnsteuerbescheinigung)/iu;
/** (c) bei Tier-Absender zählen die Personen-Riegel trotzdem (Bescheinigung fürs Jobcenter, GdB) – nur „Therapie/Diagnose/Patient“ allein nicht. */
/** Runde 7 (R2): Meldebescheinigung zur Sozialversicherung kommt oft von der Kasse, ist aber keine Gesundheitsunterlage. */
const KASSE_NICHT_R7 = /meldebescheinigung/iu;
const BANDSCHEIBE = /(?<![\p{L}])Bandscheib\p{L}*/u;
// 2.28.140 (HS5/Klaus 23.12.2026: Kreditverträge mit Ratenschutz galten als Gesundheit; dieselbe Regel wie im Datei-Organizer 0.4.57, src/gesundheit.ts): eine Klausel („kein Schutz bei
// Krankheit“) sagt nichts über eine Person. Nur in Kredit- und Versicherungsverträgen und nur satzweise: ein allgemeines Wort zählt dort nicht, wenn sein Satz eine Regel ist UND in der
// Nähe keine Tatsache steht. Bereich, Art, Arzt/Kasse im Kopf und jede beim Namen genannte Krankheit entscheiden wie bisher. Im Zweifel bleibt die Unterlage hier.
const KREDIT = /(kreditvertrag|darlehens?vertrag|verbraucherdarlehen|ratenkredit|nettodarlehensbetrag|darlehensnehmer|kreditnehmer|sollzins|ratenschutz|restschuldversicherung|restkreditversicherung|kreditlebensversicherung|versicherungsbedingungen)/i;
const VERTRAG_GESUND = /(betreuungsvertrag|pflegevertrag|heimvertrag|behandlungsvertrag|krankenversicherung|krankentagegeld|krankenzusatz|zahnzusatz|gesundheitsfrage|gesundheitserklärung|gesundheitsprüfung|gesundheitszustand|gesundheitsangaben)/i;
const LEISTUNGSBRIEF = /(leistungsantrag|leistungsmitteilung|leistungsprüfung|leistungsabrechnung|schaden(?:s)?(?:meldung|anzeige|nummer)|versicherungsfall vom|krankmeldung|attest|(?:ihr|ihre|ihren) (?:antrag auf leistung|meldung|leistungsfall|versicherungsfall))/i;
/** Allgemeine Wörter, wie sie in Klauseln stehen; eine genannte Krankheit (Depression, Krebs …) gehört nicht dazu. */
const KLAUSELWORT = /(?<![\p{L}])(?:(?:vor)?(?:krankheit|erkrankung)(?:en|s)?|schwangerschaft(?:en)?|mutterschutz(?:es|frist|fristen)?|berufsunfähig(?:keit)?|erwerbsminderung|arbeitsunfähig(?:keit)?|krankengeld|ärztlich\p{L}*|behinderung(?:en)?)(?![\p{L}])/giu;
/** Beim Namen Genanntes: erst ab drei im selben Satz und nur in einer Ausschluss-Aufzählung („… insbesondere Krebs, Diabetes, Epilepsie“) ist es eine Klausel. */
const GENANNT = /(?<![\p{L}])(?:depression\p{L}*|krebs\p{L}*|tumor\p{L}*|leukämie|epilepsie|diabetes|herzinfarkt|schlaganfall\p{L}*|hiv|hepatitis|demenz|alzheimer|schizophrenie|psychose|\p{L}*sucht)(?![\p{L}])/giu;
const AUSSCHLUSS = /(ausgeschlossen|ausschluss|ausschlüsse|kein(?:e|en)? (?:anspruch|leistung|schutz|versicherungsschutz)|nicht versichert|insbesondere|\bz\.\s?b\.|ernstlich|ernsthaft)/i;
const BEDINGT = /(\bwenn\b|\bfalls\b|\bsofern\b|\bsoweit\b|im falle|im fall|im sinne|\bbei\b)/i;
/** Eine Tatsache über jemanden: Beginn, Anerkennung, Ablehnung, „wegen Ihrer …“, „derzeit“, angekreuzt … */
const TATSACHE = /(diagnos|bei ihnen\b|\bgrund:|\bablehn|\blehnen wir|\b(?:länger|schwer|chronisch|akut|langwierig)\p{L}* \p{L}*(?:krank|erkrank|behinder)|\bicd\b|arbeitsunfähig erkrankt|\b(?:derzeit|zurzeit|zur zeit|aktuell|momentan)\b|\bseit (?:dem )?\d|\b(?:vom|ab(?: dem)?) \d{1,2}\.|\b(?:wegen|aufgrund|auf grund|infolge) (?:ihr|sein|mein|dein|der|einer)\p{L}* (?:\p{L}+ )?\p{L}*(?:krank|unfähig|behinder|schwanger|minderung)|\bleide[tn]?\b|\banerkannt|\berkennen\b|bewillig|\bich (?:bin|war|habe|hatte)\b|\bmeine[rnms]? \p{L}*(?:krank|erkrank|unfähig|behinder|schwanger|minderung)|☒|☑|\[x\]|:\s*ja\b)/iu;
const TATSACHE_SIE = /(\bda sie\b|\bsie (?:sind|waren|haben|hatten)\b|\b(?:darlehensnehmer|kreditnehmer|versicherungsnehmer|versicherte|kunde|kundin)\p{L}*(?: person)? (?:ist|war|hat|hatte)\b|\bihre[rnms]?\s+(?:\p{L}+\s+)?\p{L}*(?:krankheit|erkrankung|behinderung|schwangerschaft|unfähig|minderung))/iu;
/** Name in derselben Zeile: „Frau Testfeld“, „Versicherte Person: Mara Testfeld“ */
const ZEILE_PERSON = /(?<![\p{L}])(?:Herrn?|Frau)\s+\p{Lu}|(?:[Pp]erson|[Nn]ehmer(?:in)?|[Nn]ame|Kund(?:e|in)|Versicherte[rn]?)\s*:\s*\p{Lu}\p{L}+[ ,]+\p{Lu}/u;
/** Woran eine Klausel zu erkennen ist – ohne so ein Wort im selben Satz zählt das Gesundheitswort. */
const KLAUSEL = /(\bwenn\b|\bfalls\b|\bsofern\b|\bsoweit\b|im falle|im fall|versicher|leistung|anspruch|\bschutz|todesfall|\btod\b|arbeitslos|ausgeschlossen|ausschluss|ausschlüsse|nachzuweisen|nachweis|karenzzeit|wartezeit|bedingung|risik|prämie|zahlungsverkehr|\bz\.\s?b\.|insbesondere|\bruht\b)/i;
/** Der Text ohne Vertragsklauseln; unverändert, wenn es kein Kredit- oder Versicherungsvertrag ist. `art` ist die Art der Unterlage. Schalter `__gesundheitKlauselAlt` = alter Stand. */
export function ohneKlauseln(u: GesundheitMerkmal, art: string): string {
  const text = u.text || ""; if ((globalThis as { __gesundheitKlauselAlt?: boolean }).__gesundheitKlauselAlt || !text) return text;
  if (!/vertrag/i.test(art) && u.dokumentart) art = u.dokumentart.trim();
  const vertragArt = /vertrag/i.test(art), kopf = [u.titel || "", ...text.split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 8)].join("\n");
  if (!KREDIT.test(text) && !(/^(?:kredit|darlehens)?vertrag/i.test(art) && /\b(?:kredit|darlehen)/i.test(text))) return text; // auch eine einzelne Vertragsseite ohne Überschrift
  if (!vertragArt && (/sehr geehrte/i.test(text) || !KREDIT.test(kopf))) return text; // ein Brief an jemanden ist kein Vertragstext
  if (VERTRAG_GESUND.test(text) || LEISTUNGSBRIEF.test(`${u.titel || ""}\n${text.slice(0, 800)}`)) return text;
  return text.split(/(?<=[.;!?])\s+(?=[\p{Lu}\d(•–-])|\n\s*\n/u).map((satz) => {
    const nahe = (von: number, bis: number) => {
      const a = Math.max(satz.lastIndexOf("\n", von) + 1, von - 300), e = satz.slice(bis, bis + 300).indexOf("\n"), zeile = satz.slice(a, e < 0 ? bis + 300 : bis + e), t = satz.slice(Math.max(0, von - 90), bis + 60);
      const feld = /^[ \t]*:[ \t]*(\S[^\n]*)/.exec(satz.slice(bis, bis + 300)); // „Vorerkrankung: Rücken“ ist eine Angabe, „Arbeitsunfähigkeit: Leistung nach 42 Tagen“ eine Klausel
      return TATSACHE.test(t) || (TATSACHE_SIE.test(t) && !BEDINGT.test(t)) || ZEILE_PERSON.test(zeile) || (!!feld && !KLAUSEL.test(feld[1]));
    };
    const genannt = new Set([...satz.matchAll(GENANNT)].map((m) => m[0].toLowerCase()));
    if (genannt.size >= 3 && AUSSCHLUSS.test(satz) && !nahe(0, satz.length)) return "";
    return satz.replace(KLAUSELWORT, (w: string, p: number) => (!KLAUSEL.test(satz.slice(Math.max(0, p - 600), p) + satz.slice(p + w.length, p + 600)) || nahe(p, p + w.length) ? w : " "));
  }).join("\n");
}
function gesundheitNachStelle(u: GesundheitMerkmal): boolean {
  const b = (u.bereich || "").trim();
  if (b === GESUNDHEIT_BEREICH || /^Gesundheit\b/i.test(b)) return true;
  const art = (u.art || (u.titel || "").split(/\s+[·–|]\s+|\s+-\s+/)[0] || "").trim();
  u = { ...u, text: ohneKlauseln(u, art) };
  // (b) Kopf = Titel + erste 6 Zeilen (höchstens 400 Zeichen) – Eingangsstempel oben, Praxis in Zeile 3
  const kopf = r7Alt() ? [u.titel || "", ...(u.text || "").split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 2)].join("\n")
    : [u.titel || "", ...(u.text || "").split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 6)].join("\n").slice(0, 400 + (u.titel || "").length);
  // Steuerbescheid und Autohaus gehen weiter vor (Runde 5: „Pauschbetrag wegen Behinderung“ im Steuerbescheid geht mit)
  if (!r7Alt() && /(?:autohaus|steuerbescheid|bescheid\s+für\s+\d{4}\s+über\s+einkommensteuer)/iu.test(kopf)) return false;
  if (!r7Alt() && u.text) {
    // (c) erst die Riegel für die Person, dann die Tier-Ausnahme
    const ohneTierworte = u.text.replace(/\p{L}*[Tt]herapie\p{L}*|(?<![\p{L}])(?:Diagnosen?|Patient(?:in|en)?|Anamnese|Medikation\p{L}*)(?![\p{L}])/gu, " ");
    if (TEXT_RIEGEL_R5.test(u.text) || TEXT_RIEGEL_R6.test(ohneTierworte) || BANDSCHEIBE.test(u.text)) return true;
  }
  // Runde 5: „Röntgen“ aus einer Tier-/Pferdepraxis ist keine Gesundheitsunterlage
  if (!r5Alt() && /röntgen/i.test(art) && /(?:tier|pferde|veterinär)/i.test(kopf)) return false;
  if (art && artGesund(art)) return true;
  if (NICHT_GESUND_KOPF.test(kopf)) return false;
  if (((globalThis as { __gesundheitKi6Alt?: boolean }).__gesundheitKi6Alt ? KOPF_ARZT_ALT : KOPF_ARZT).test(kopf)) return true;
  if (!r7Alt() && KOPF_KASSE.test(kopf) && !KASSE_NICHT.test(`${kopf}\n${(u.text || "").slice(0, 600)}`) && ((globalThis as { __gesundheitKi8Alt?: boolean }).__gesundheitKi8Alt || !KASSE_NICHT_R7.test(`${kopf}\n${(u.text || "").slice(0, 600)}`))) return true;
  if (!u.text) return false;
  if (TEXT_RIEGEL.test(u.text) || (!r5Alt() && TEXT_RIEGEL_R5.test(u.text))) return true;
  if (r6Alt()) return !r5Alt() && (ERWERB.test(u.text) || UNTERBRINGUNG.test(u.text)); // Stand 566b22e: ohne Bezug
  if (((globalThis as { __gesundheitKi6Alt?: boolean }).__gesundheitKi6Alt ? TEXT_RIEGEL_R6_ALT : TEXT_RIEGEL_R6).test(u.text)) return true;
  const ganz = `${u.titel || ""}\n${u.text}`;
  // Runde 7: Erwerbsminderung/BU immer halten – nur die enge Ausnahmeliste (Renteninformation, Beitragsrechnung, Versicherungsschein, Nachtrag)
  if (ERWERB.test(u.text) && ((globalThis as { __gesundheitKi6Alt?: boolean }).__gesundheitKi6Alt ? ERWERB_PERSON.test(ganz) : true) && !ERWERB_NICHT.test(ganz)) return true;
  return UNTERBRINGUNG.test(u.text) && UNTERBRINGUNG_KONTEXT.test(u.text);
}
/** Teilt eine Auswahl: was hinaus darf und was (bei verdeckter Gesundheit) hier bleibt. */
export function gesundheitAufteilen<T>(liste: readonly T[], merkmal: (t: T) => GesundheitMerkmal, verdeckt: boolean): { senden: T[]; zurueck: T[] } {
  if (!verdeckt || (globalThis as { __gesundheitKiAlt?: boolean }).__gesundheitKiAlt) return { senden: [...liste], zurueck: [] };
  const senden: T[] = [], zurueck: T[] = [];
  for (const t of liste) (istGesundheitsUnterlage(merkmal(t)) ? zurueck : senden).push(t);
  return { senden, zurueck };
}
export const gesundheitHinweis = (n: number) => `${n} ${n === 1 ? "Gesundheitsunterlage" : "Gesundheitsunterlagen"} nicht gesendet`;

/** Derselbe Schalter wie lib/claude-akte.ts `gesundheitVerdecken()` (✦-Fenster „Gesundheit verdeckt / frei“) – hier ohne dessen Importe. */
export const GESUNDHEIT_SCHALTER_KI = "familienakte-ki-gesundheit-v1";
export function gesundheitVerdecktLesen(): boolean {
  try { return (globalThis as { localStorage?: Storage }).localStorage?.getItem(GESUNDHEIT_SCHALTER_KI) !== "frei"; } catch { return true; }
}
/** Prüfung Runde 2 (M5): „mitsenden“ gilt nur für diesen Lauf – nach Rückfrage. Den dauerhaften Schalter gibt es nur im ✦-Fenster. */
export const mitsendenText = (n: number) => `Diese ${n} jetzt mitsenden`;
export const mitsendenFrage = (n: number) => `${n === 1 ? "Diese Gesundheitsunterlage" : `Diese ${n} Gesundheitsunterlagen`} jetzt mitsenden?\n\nSie gehen pseudonymisiert an die KI – nur bei diesem Lauf. Dauerhaft ändern lässt es sich im ✦-Fenster („Gesundheit verdeckt / frei“).`;
