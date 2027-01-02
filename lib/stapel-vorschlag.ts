/** Vorschlag je Brief für „Stapel prüfen“ – die Regeln der Akte (Eingang, Fristen-Ankunft, Briefkopf). Bis 2.28.115 im Stapel-Kern;
 *  seit dem gemeinsamen Stapel-Werkzeug (stapel-werkzeug/) liegt hier, was nur die Akte weiß. */
import { buildDocumentIntakePlan } from "./document-intake.ts";
import { erkenneDokumentDatum } from "./central-intake.ts";
import { lohnDatum } from "./lohn-datum.ts";
import { ankunftsFristen } from "./fristen-ankunft.ts";
import { heuteOrt } from "./fristen-sicher.ts";
import type { BriefAngaben } from "./briefkopf-titel.ts";
import type { TeilVorschlag } from "../stapel-werkzeug/kern/index.ts";
import { absenderFinden, briefDatum, briefName, datumAnzeige, fristDaten, istNurFrist, NIE_ABSENDER, vertragAngaben } from "../stapel-werkzeug/kern/benennen.ts";
import { titelSchlecht } from "../stapel-werkzeug/kern/lesbar.ts";

/** Vorschlag für einen Brief aus seinem Text – dieselben Regeln wie der Eingang (Bereich: buildDocumentIntakePlan; Datum: Briefkopf, sonst
 *  erkenneDokumentDatum; Termine: ankunftsFristen = was die Akte bei Ankunft als „erkannt“ anlegt). `briefkopf` = Briefkopf-Leser der
 *  Akte (briefkopf.js aus Workflow PDF); ohne ihn bleibt der Absender leer. */
export async function teilVorschlag(text: string, o: { name?: string; briefkopf?: (text: string) => Promise<{ titel: string; brief: BriefAngaben | null }>; heute?: string; eigene?: string[] } = {}): Promise<TeilVorschlag> {
  const name = o.name || "Brief.pdf";
  const kopf = o.briefkopf && text.trim() ? await o.briefkopf(text).catch(() => ({ titel: "", brief: null })) : { titel: "", brief: null };
  const plan = buildDocumentIntakePlan({ file: { name, size: text.length, type: "application/pdf", textHint: text, titleHint: kopf.titel || undefined, brief: kopf.brief }, source: "file-picker", documents: [], records: [] });
  const heute = o.heute || heuteOrt();
  const heuteD = new Date(`${heute}T12:00:00`);
  const f = ankunftsFristen([{ name, text }], [], plan.title || name, { heute, jetzt: new Date().toISOString(), jahrRaten: false });
  // 2.28.120 (Klaus' Tablet-Test der 119): Name „Art · Gegenpartei“, Absender nie aus Bank-/Telefon-/Fußzeilen, Datum nie eine Frist
  const bn = briefName(text, { eigene: o.eigene, heute: heuteD });
  const kernAbs = absenderFinden(text, { eigene: o.eigene });
  const kopfAbs = kopf.brief?.absender || "";
  const inBankzeile = (a: string) => !!a && text.split("\n").some((z) => NIE_ABSENDER.test(z) && z.toLowerCase().includes(a.toLowerCase()));
  const absender = kernAbs || (kopfAbs && !NIE_ABSENDER.test(kopfAbs) && !inBankzeile(kopfAbs) ? kopfAbs : "");
  const lohn = lohnDatum(text), kontext = lohn ? lohn.datum : briefDatum(text, heuteD); // 2.28.169: Abrechnungen nach ihrem Monat, nie nach Eintritt oder Druck
  let datum = lohn ? lohn.datum : kontext || kopf.brief?.datum || erkenneDokumentDatum(text) || null;
  if (datum && !kontext && istNurFrist(text, datum, heuteD)) datum = null; // „Kündigung zum 31.10.1998“ ist kein Briefdatum
  const planTitel = plan.title.trim();
  const titel = bn.art || bn.gegenpartei ? bn.titel : planTitel && !titelSchlecht(planTitel, name) && !/^Brief\b/i.test(planTitel) ? planTitel : "Name?";
  const termine = f.fristen.map((x) => ({ datum: x.dueAt, titel: x.title, zitat: x.fristPruefung.zitat, stand: x.fristPruefung.stand }));
  const grenze = `${heuteD.getFullYear() + 10}${heute.slice(4)}`;
  for (const x of fristDaten(text, heuteD)) {
    if (x.datum > grenze || termine.some((t) => t.datum.slice(0, 10) === x.datum)) continue;
    termine.push({ datum: x.datum, titel: `${bn.art || "Frist"} zum ${datumAnzeige(x.datum)}`, zitat: x.zitat, stand: "erkannt" });
  }
  const vertrag = /vertrag|police|versicherungsschein|kontoeröffnung|eröffnungsantrag/i.test(bn.art) ? vertragAngaben(text) : {};
  return {
    datum, absender, titel,
    bereich: plan.lifeArea, art: plan.documentType,
    termine, nameSicher: bn.sicher,
    ...(Object.keys(vertrag).length ? { zusatz: vertrag } : {}),
  };
}
