// Gespeicherte Korrespondenz (Entwürfe, versandbereite und versendete Schreiben) unter Dokumente › „Anfragen & Antworten“.
// Plan HS 07.12.2026 (S1): die frühere Assistenz-Seite (app/assistant-center.tsx mit Briefweg und Mailversand) ist entfernt; Fragen und
// Schreiben gehen über ✦ und das Postfach. Die Datensätze stehen wie bisher im Register (keine zweite Korrespondenzliste).
import { UI_HELP } from "../lib/ui-help";
import { InfoPopover } from "./ui-controls";
import { Fragment, useMemo } from "react";
import { FilePenLine, FileText } from "lucide-react";
import { textAlsPdf } from "../lib/text-pdf";
import type { FamilyRecordUnion } from "@/lib/family-data-model";

/** Plan HS 07.12.2026 (S1): die Assistenz-Seite entfällt; die gespeicherte Korrespondenz bleibt erreichbar
 *  unter Dokumente › „Anfragen & Antworten“ (dieselben Datensätze im Register, keine zweite Liste). */
export function GespeicherteKorrespondenz({ records, onOpenRecord, onWorkflowPdf }: {
  records: FamilyRecordUnion[];
  onOpenRecord: (id: string) => void;
  onWorkflowPdf?: (file: File) => void;
}) {
  const storedCorrespondence = useMemo(() => records.filter((record) => record.recordType === "event" && (record.data as Record<string, unknown>).entryKind === "correspondence").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [records]);
  return <section className="card assistant-history" data-gespeicherte-korrespondenz><div className="card-heading"><div><span className="ui-heading-help"><h2>Gespeicherte Korrespondenz</h2><InfoPopover label="Gespeicherte Korrespondenz erklären" text={UI_HELP["Gespeicherte Korrespondenz"]}/></span></div><span className="badge neutral">{storedCorrespondence.length}</span></div>{storedCorrespondence.length ? <div className="cockpit-action-list">{storedCorrespondence.map((record) => { const data = record.data as Record<string, unknown>; return <Fragment key={record.id}><button onClick={() => onOpenRecord(String(data.caseReference || record.id))}><span><strong>{String(data.subject || data.title || "Schreiben")}</strong><small>{String(data.correspondenceType || "Schreiben")} · {String(data.correspondenceStatus || record.status)} · {String(data.recipient || "Empfänger offen")}</small></span></button>{onWorkflowPdf && String(data.body || "").trim() && <button type="button" className="korrespondenz-pdf" onClick={() => onWorkflowPdf(new File([textAlsPdf(`${String(data.subject || "")}\n\n${String(data.body)}`, String(data.subject || "Schreiben")) as Uint8Array<ArrayBuffer>], `${String(data.subject || "Schreiben").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 60) || "Schreiben"}.pdf`, { type: "application/pdf" }))} data-korrespondenz-pdf={record.id}><FileText size={15}/> In Workflow PDF öffnen</button>}</Fragment>; })}</div> : <div className="empty-state"><FilePenLine size={28}/><strong>Noch keine Korrespondenz gespeichert</strong><span>Entwürfe erscheinen hier erst nach deiner Bestätigung.</span></div>}</section>;
}
