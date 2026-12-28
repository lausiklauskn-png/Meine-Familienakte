/**
 * 2.28.147: Anschluss des Kerns „Gegenlesen“ (lib/gegenlesekern/, gemeinsam mit der Privaten Akte) an das Register der Familienakte – reine Rechnung, ohne Speicher und Netz.
 * Welche Unterlagen das Gerät selbst nicht sicher findet, was die KI wählen darf, wie Beträge und Personen am Gerät geprüft werden.
 */
import { jahrVon, ohneAngabe as leer, OHNE_DATUM, textSpur, GEGENLESEN_FASSUNG, type Betragsleser, type Feld, type Geraet, type Kandidat, type Listen, type Unterlage } from "./gegenlesekern/kern.ts";
import { beschriftung, betraegeLesen as betraegeImText, centAus, textFunde, zweiteLesart } from "./sortierkern/betraege.ts";
import { SCHRIFTSTUECKE } from "./sortierkern/erkennen.ts";
import { KI_ARTEN_FEIN } from "./sortierkern/ki-sortieren.ts";
import { betraegeVonHand, notizBetrag, unterlagePruefen } from "./betraege-nachrechnen.ts";
import { handFelder, unterlagenAusRegister, type RegisterBezug, type RegisterDokument, type RegisterProtokoll } from "./akte-vorbild.ts";
import { rolleWort, type Betrag } from "./betraege.ts";
import { alleNamen } from "./person-namen.ts";
import { kernVorschlag } from "./sortier-vorschlag.ts";
import { istGesundheitsUnterlage } from "./gesundheit-ki.ts";

export type Merker = { fassung: number; spur: string; am: string; modell: string };
export type GegenDokument = RegisterDokument & { mimeType?: string | null; betraege?: Betrag[] | null; volltext?: { zeichen: number; seiten: number } | null; gegengelesen?: Merker | null };
export type GegenDaten = { documents: readonly GegenDokument[]; relations: readonly RegisterBezug[]; auditLog: readonly RegisterProtokoll[]; records: ReadonlyArray<{ id: string; recordType: string; status?: string; data: unknown }> };

/** Diese Beträge darf die KI nennen. Kontostände bleiben draußen: ihr Vorzeichen ist eine eigene Frage. */
export const GEGEN_ROLLEN: Record<string, string> = { "zu-zahlen": "Endsumme einer Rechnung", offen: "offener Betrag einer Mahnung", auszahlung: "ausgezahlter Betrag, z. B. Gehalt", erstattung: "wird erstattet", nachzahlung: "muss nachgezahlt werden", beitrag: "Beitrag oder Rate eines Vertrags", brutto: "Brutto", netto: "Netto", mwst: "Mehrwertsteuer", gebuehr: "Gebühr", sonstiges: "anderer wichtiger Betrag" };
export const GEGEN_ARTEN: readonly string[] = SCHRIFTSTUECKE.filter((a) => a !== "Foto" && a !== "Unklar");
export const GESUNDHEIT_BLEIBT = "Gesundheit, im ✦-Fenster verdeckt";
export const personenAus = (records: GegenDaten["records"]) => records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => { const namen = alleNamen(r.data as Record<string, unknown>); return { id: r.id, name: namen[0] || r.id, namen }; }).filter((p) => p.namen.length);
export const gegenListen = (records: GegenDaten["records"], bereiche: readonly string[]): Listen => ({ arten: GEGEN_ARTEN, bereiche: [...new Set(bereiche)], personen: personenAus(records).map(({ id, name }) => ({ id, name })), rollen: GEGEN_ROLLEN });

export const betragsleser: Betragsleser = {
  cent: (t) => centAus(/€|eur/i.test(t) ? t : `${t} €`),
  eigene: (text, art) => betraegeImText(text, art),
  funde: (text) => { const zeilen = text.replace(/\r/g, "").split("\n"), l = textFunde(text); return l.map((roh) => { const zwei = zweiteLesart(text, roh), f = { ...roh, wort: beschriftung(zeilen, l.filter((x) => x.zeile === roh.zeile), roh, roh.zeile).text }; return zwei ? { ...f, sicher: false, grund: zwei } : f; }); } };

/** Warum das Gerät selbst bei dieser Unterlage nicht sicher ist. Beträge kosten Rechenzeit, sie kommen zuletzt. */
export function unsicherGruende(u: { datum: string | null; art: string | null; bereich: string | null; absender: string | null; person: string | null; text: string; betraege: readonly Betrag[]; notes?: string | null; betragVonHand?: boolean }, mehrerePersonen: boolean): string[] {
  const aus: string[] = [];
  if (jahrVon({ datum: u.datum }) === OHNE_DATUM) aus.push("ohne Datum"); if (leer(u.absender)) aus.push("ohne Absender"); if (leer(u.art)) aus.push("Art unklar"); if (leer(u.bereich)) aus.push("Bereich unklar"); if (mehrerePersonen && !u.person) aus.push("ohne Person");
  if (u.text.replace(/\s+/g, "").length < WENIG_TEXT) aus.push("wenig Text");
  if (!u.betragVonHand && betragUnsicher(u)) aus.push("Betrag unsicher");
  return aus;
}
export const WENIG_TEXT = 200;
/** Unsicher gelesen, zwei Lesarten (zweiter Betragsleser) oder der gespeicherte Betrag passt nicht zum Text. */
export function betragUnsicher(u: { text: string; art: string | null; betraege: readonly Betrag[]; notes?: string | null }): boolean {
  if (u.betraege.some((b) => b.sicher === false && b.quelle !== "du")) return true;
  if (!/\d/.test(u.text)) return false;
  return betraegeImText(u.text, u.art || undefined).some((b) => !b.sicher) || unterlagePruefen({ id: "", titel: "", notes: u.notes, betraege: [...u.betraege], text: u.text }).length > 0;
}
const bildMoeglich = (d: GegenDokument) => /^(application\/pdf|image\/(jpeg|png|webp))/.test(d.mimeType || "") || /\.(pdf|jpe?g|png|webp)$/i.test(d.originalName);
export const spurVon = (d: Pick<GegenDokument, "textAuszug" | "volltext">) => textSpur(d.textAuszug || "", d.volltext?.zeichen ?? (d.textAuszug || "").length);

/** Alle Unterlagen als Auswahl-Zeilen, höchstens `takt` ms am Stück (dazwischen `luft`), damit die App auch bei 600 Unterlagen reagiert. */
export async function gegenKandidaten(d: GegenDaten, o: { bereichVon: (x: RegisterDokument) => string; gesundheitVerdeckt: boolean; luft?: () => Promise<void>; takt?: number }): Promise<Kandidat[]> {
  const docs = new Map(d.documents.map((x) => [x.id, x])), viele = personenAus(d.records).length > 1, hand = betraegeVonHand(d.auditLog), aus: Kandidat[] = []; let seit = Date.now();
  for (const u of unterlagenAusRegister(d.documents, d.relations, d.auditLog, o.bereichVon)) {
    const x = docs.get(u.id)!, text = x.textAuszug || "";
    const unsicher = unsicherGruende({ datum: x.documentDate || null, art: u.art || null, bereich: u.bereich || null, absender: u.absender || null, person: u.person || null, text, betraege: x.betraege || [], notes: x.notes, betragVonHand: hand.has(u.id) }, viele);
    aus.push({ id: u.id, datum: x.documentDate || null, zeichen: x.volltext?.zeichen ?? text.length, seiten: Math.max(1, x.volltext?.seiten || text.split("\f").length), unsicher, spur: spurVon(x), gelesen: x.gegengelesen || null,
      bildHilft: bildMoeglich(x) && (unsicher.includes("Betrag unsicher") || unsicher.includes("wenig Text")), gesperrt: o.gesundheitVerdeckt && istGesundheitsUnterlage({ bereich: u.bereich, art: u.art, titel: u.titel, text }) ? GESUNDHEIT_BLEIBT : null });
    if (o.luft && Date.now() - seit > (o.takt ?? 8)) { await o.luft(); seit = Date.now(); }
  }
  return aus;
}
/** Eine Unterlage, wie sie heute in der Akte steht, mit dem ganzen Text. null = nicht (mehr) da. */
export function gegenUnterlage(d: GegenDaten, id: string, text: string, o: { bereichVon: (x: RegisterDokument) => string; gesundheitVerdeckt: boolean }): Unterlage | null {
  const x = d.documents.find((y) => y.id === id); if (!x || x.aussortiert) return null;
  const u = unterlagenAusRegister([x], d.relations, [], o.bereichVon)[0], h = handFelder(d.auditLog, id), nurNotiz = x.betraege?.length ? null : notizBetrag(x.notes);
  const weg = new Set(d.auditLog.flatMap((e) => e.zurueckIds || [])), vonHand: Partial<Record<Feld, boolean>> = { ...h, ...(/(?:^| · )Von dir an der Zeile gesetzt(?: · |$)/.test(x.notes || "") ? { bereich: true } : {}), betrag: betraegeVonHand(d.auditLog).has(id), datum: d.auditLog.some((e) => e.recordId === id && e.action === "Datum geändert" && !(e.id && weg.has(e.id))) };
  return { id, titel: u.titel, text, datum: x.documentDate || null, art: u.art || null, bereich: u.bereich || null, absender: u.absender || null, vonHand, spur: spurVon(x),
    personen: d.relations.filter((r) => r.fromType === "document" && r.fromId === id && r.toType === "person" && (!r.relationType || r.relationType === "betrifft")).map((r) => r.toId),
    betraege: x.betraege?.length ? x.betraege.map(({ rolle, cent, quelle }) => ({ rolle, cent, ...(quelle ? { quelle } : {}) })) : nurNotiz ? [{ rolle: "betrag", cent: nurNotiz }] : [],
    gesperrt: o.gesundheitVerdeckt && istGesundheitsUnterlage({ bereich: u.bereich, art: u.art, titel: u.titel, text }) ? GESUNDHEIT_BLEIBT : null };
}
const wort = (s: string) => ` ${s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
/** Prüfwerkzeuge des Geräts für die Gegenprobe. */
export function gegenGeraet(records: GegenDaten["records"]): Geraet {
  const personen = personenAus(records), namen = new Map(personen.map((p) => [p.id, p.name]));
  // beides kommt aus derselben Rechnung: einmal je Unterlage
  let zuletzt: { u: Unterlage; k: ReturnType<typeof kernVorschlag> } | null = null;
  return { leser: betragsleser, erkennt: (feld, u) => { if (zuletzt?.u !== u) zuletzt = { u, k: kernVorschlag("", u.text) }; const k = zuletzt.k; if (!k) return null;
      if (feld === "bereich") return k.bereich ? { wert: k.bereich, sicher: k.bereichSicher } : null; return k.schriftstueck && !leer(k.schriftstueck) ? { wert: k.schriftstueck, sicher: k.schriftstueck !== "Brief" } : null; }, // „Brief“ sagt der Kern, wenn er kein klares Wort findet
     personName: (id) => namen.get(id) || id, rolleName: rolleWort,
    personenImText: (text) => { const t = wort(text); return personen.filter((p) => p.namen.some((n) => { const w = wort(n).trim().split(" "); return w.length > 1 && (t.includes(` ${w.join(" ")} `) || t.includes(` ${w[w.length - 1]} ${w.slice(0, -1).join(" ")} `)); })).map((p) => p.id); },
    gleich: (feld, a, b) => { const k = (s: string) => { const t = s.trim(); return (feld === "art" ? KI_ARTEN_FEIN[t] || t : t).toLowerCase().replace(/\s+und\s+/g, " & ").replace(/\s+/g, " "); }; return k(a) === k(b); } };
}
export { GEGENLESEN_FASSUNG };
