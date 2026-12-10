/** Vorschlag je Brief für „Stapel prüfen“ – die Regeln der Akte (Eingang, Fristen-Ankunft, Briefkopf). Bis 2.28.115 im Stapel-Kern;
 *  seit dem gemeinsamen Stapel-Werkzeug (stapel-werkzeug/) liegt hier, was nur die Akte weiß. */
import { buildDocumentIntakePlan } from "./document-intake.ts";
import { erkenneDokumentDatum } from "./central-intake.ts";
import { ankunftsFristen } from "./fristen-ankunft.ts";
import { heuteOrt } from "./fristen-sicher.ts";
import type { BriefAngaben } from "./briefkopf-titel.ts";
import type { TeilVorschlag } from "../stapel-werkzeug/kern/index.ts";

/** Vorschlag für einen Brief aus seinem Text – dieselben Regeln wie der Eingang (Bereich: buildDocumentIntakePlan; Datum: Briefkopf, sonst
 *  erkenneDokumentDatum; Termine: ankunftsFristen = was die Akte bei Ankunft als „erkannt“ anlegt). `briefkopf` = Briefkopf-Leser der
 *  Akte (briefkopf.js aus Workflow PDF); ohne ihn bleibt der Absender leer. */
export async function teilVorschlag(text: string, o: { name?: string; briefkopf?: (text: string) => Promise<{ titel: string; brief: BriefAngaben | null }>; heute?: string } = {}): Promise<TeilVorschlag> {
  const name = o.name || "Brief.pdf";
  const kopf = o.briefkopf && text.trim() ? await o.briefkopf(text).catch(() => ({ titel: "", brief: null })) : { titel: "", brief: null };
  const plan = buildDocumentIntakePlan({ file: { name, size: text.length, type: "application/pdf", textHint: text, titleHint: kopf.titel || undefined, brief: kopf.brief }, source: "file-picker", documents: [], records: [] });
  const heute = o.heute || heuteOrt();
  const f = ankunftsFristen([{ name, text }], [], plan.title || name, { heute, jetzt: new Date().toISOString() });
  return {
    datum: kopf.brief?.datum || erkenneDokumentDatum(text) || null,
    absender: kopf.brief?.absender || "",
    titel: plan.title.trim() || name.replace(/\.pdf$/i, ""),
    bereich: plan.lifeArea, art: plan.documentType,
    termine: f.fristen.map((x) => ({ datum: x.dueAt, titel: x.title, zitat: x.fristPruefung.zitat, stand: x.fristPruefung.stand })),
  };
}
