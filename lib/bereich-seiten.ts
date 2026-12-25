/** 2.28.144 (Klaus am Gerät: „Diagnosen, AU & ICD-Codes“ sagte „Noch keine eigenen Einträge“, obwohl die Krankschreibungen in der Akte lagen): keine Bereichsseite ist
 *  eine Sackgasse. Je Seite eine Frage an die eigene Akte und ihre Bereiche; gezeigt werden die neuesten passenden Unterlagen und offene Termine dazu. */
import { interpretFamilySearchQuery, scoreFamilySearchText } from "./family-search.ts";
import { documentAreaMatches } from "./document-library.ts";
import { activeScheduleItems, type ScheduleItem } from "./family-reminders.ts";
import type { FamilyRecordUnion } from "./family-data-model.ts";
import { familyRecordSearchText } from "./family-search-text.ts";

export type BereichSeite = { frage: string; bereich: string };
export const BEREICH_SEITEN: Record<string, BereichSeite> = {
  health: { frage: "Krankschreibung oder Diagnose oder Befund oder Arztbrief oder Attest oder Krankenkasse", bereich: "Gesundheit & Pflege" },
  medical: { frage: "Krankschreibung oder Diagnose oder Befund oder Arztbrief oder Attest oder Entlassungsbericht", bereich: "Gesundheit & Pflege" },
  benefits: { frage: "Krankenkasse oder Krankengeld oder Zuschuss oder Pflegekasse", bereich: "Gesundheit & Pflege" },
  work: { frage: "Gehaltsabrechnung oder Arbeitsvertrag oder Arbeitgeber oder Arbeitszeugnis oder Lohnsteuerbescheinigung oder Krankschreibung", bereich: "Rente, Arbeit & Sozialversicherung" },
  assessment: { frage: "Antrag oder Bescheid oder Widerspruch oder Genehmigung", bereich: "Steuern & Behörden" },
  correspondence: { frage: "Anfrage oder Antwort oder Schriftverkehr oder Anschreiben", bereich: "Korrespondenz" },
  home: { frage: "Mietvertrag oder Vermieter oder Nebenkostenabrechnung", bereich: "Haus & Wohnung" },
  vehicles: { frage: "Fahrzeugschein oder Fahrzeugbrief oder Hauptuntersuchung oder Werkstatt oder Kfz", bereich: "Fahrzeuge" },
  purchases: { frage: "Garantie oder Kassenzettel oder Kaufbeleg", bereich: "Käufe & Garantien" },
};
export type SeitenUnterlage = { id: string; titel: string; datum: string | null; am: string; bereich: string; art: string; anfang: string };
/** Passende Unterlagen (neueste zuerst) und der Filter für „Alle ansehen“, der genau zu ihnen passt: erst das Gesuchte in Titel, Art oder Textanfang, sonst der ganze Bereich. */
export function unterlagenDerSeite(seite: string, docs: readonly SeitenUnterlage[]): { liste: SeitenUnterlage[]; filter: { query?: string; area?: string } } {
  const s = BEREICH_SEITEN[seite]; if (!s) return { liste: [], filter: {} };
  const frage = interpretFamilySearchQuery(s.frage), sort = (l: SeitenUnterlage[]) => l.sort((a, b) => (b.datum || b.am).localeCompare(a.datum || a.am) || a.titel.localeCompare(b.titel, "de"));
  const imBereich = docs.filter((d) => documentAreaMatches(d.bereich, s.bereich)), passend = docs.filter((d) => scoreFamilySearchText(`${d.titel} ${d.art} ${d.anfang}`, frage) > 0);
  // Der Bereich trägt mehr als die Wörter (z. B. alle Fahrzeugpapiere) → ihn nehmen; sonst die Wörter (Krankschreibungen, die unter „Arbeit“ liegen)
  return imBereich.length && passend.every((d) => imBereich.includes(d)) ? { liste: sort(imBereich), filter: { area: s.bereich } } : { liste: sort(passend.length ? passend : imBereich), filter: passend.length ? { query: s.frage } : { area: s.bereich } };
}
export function termineDerSeite(seite: string, records: FamilyRecordUnion[], jetzt = new Date()): ScheduleItem[] {
  const s = BEREICH_SEITEN[seite]; if (!s) return [];
  const frage = interpretFamilySearchQuery(s.frage), da = new Map(records.map((r) => [r.id, r]));
  return activeScheduleItems(records, [], jetzt).filter((i) => i.date && scoreFamilySearchText(familyRecordSearchText(da.get(i.id)!), frage) > 0).slice(0, 3);
}
