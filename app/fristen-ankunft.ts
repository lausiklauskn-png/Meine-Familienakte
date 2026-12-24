// S4 (07.12.2026, Klaus über die Hauptsitzung: „keine Frist darf übersehen werden“): jeder Eingang wird beim Ankommen im Hintergrund
// auf Fristen gelesen – gleich über welchen Weg er kam (Teilen, Dateiwahl, Ziehen, Eingangsordner, Stapel, Cloud-Ordner, Pro-Tresor,
// Annahme aus Private Brain Pro, Postfach „In die Akte“). PDF-Text, sonst Texterkennung; bei .eml der Mailtext UND jeder Anhang einzeln.
// Gefundenes wird sofort eine Frist „erkannt – bitte bestätigen“ (sichtbar in Startkasten, Fristenliste, Kalender, Glocke), auch solange
// das Stück noch im Eingang wartet. Beim Ablegen werden diese Fristen mit der Unterlage verknüpft statt doppelt angelegt.
import type { CentralIntakeQueueItem } from "../lib/central-intake";
import { ankunftsFristen, hinweisFrist, type AnkunftTeil, type Mitgebracht } from "../lib/fristen-ankunft";
import { briefTag, heuteOrt, type AutoFrist, type FristPruefung } from "../lib/fristen-sicher";
import { createLocalFamilyRelation, createLocalScheduleBundle, fristBestaetigen, readLocalVaultData } from "./local-vault";

/** Ob ein Eingang noch bei Ankunft gelesen werden soll. Organizer-„fertig“ liest die Sammelablage selbst (gleich danach). */
export function ankunftLesen(i: CentralIntakeQueueItem): boolean {
  return !i.fristLesung && !!i.analysis && i.status !== "Analyse läuft" && i.status !== "Übernommen" && i.status !== "Nicht übernommen" && !i.organizerFertig && !i.dasselbe;
}

/** Mitgebrachte Fristen einer anderen App (Organizer-Hinweis „Frist: …“) – zusätzliche Lesung. */
export function mitgebrachteFristen(i: CentralIntakeQueueItem): Mitgebracht[] {
  const d = hinweisFrist(i.uebergabeVorschlag?.hinweis);
  if (!d) return [];
  return [{ dueAt: d, weg: i.uebergabeVorschlag?.quelle === "Datei-Organizer" ? "organizer" : "app" }];
}

/**
 * Liest einen Eingang und legt die erkannten Fristen an. Gibt den Stand für den Eingang zurück (ids, nicht prüfbare Teile).
 * `lesen(file)` = Text wie im Prüf-Fenster (Textebene, sonst Texterkennung); `anhaenge(file)` = Anhänge einer .eml.
 */
export async function eingangAufFristenLesen(handle: FileSystemDirectoryHandle, i: CentralIntakeQueueItem, deps: {
  datei: (i: CentralIntakeQueueItem) => Promise<File>; lesen: (f: File) => Promise<string>; anhaenge: (f: File) => Promise<File[]>;
}): Promise<NonNullable<CentralIntakeQueueItem["fristLesung"]>> {
  const file = await deps.datei(i);
  const name = i.analysis?.title || file.name;
  const teile: AnkunftTeil[] = [{ name, text: await deps.lesen(file).catch(() => "") }];
  if (/\.eml$/i.test(file.name) || file.type === "message/rfc822") {
    for (const a of await deps.anhaenge(file).catch(() => [] as File[])) teile.push({ name: `Anhang ${a.name}`, text: await deps.lesen(a).catch(() => "") });
  }
  const jetzt = new Date().toISOString();
  const erg = ankunftsFristen(teile, mitgebrachteFristen(i), name, { heute: heuteOrt(), jetzt,
    // „Stapel prüfen“ und Datei-Organizer (oft Altbestand) ergänzen nie ein Jahr; bei Foto und Mail ja – dann steht „Jahr ergänzt, stimmt das?“ dabei
    ...(i.stapelTeil || i.uebergabeVorschlag?.quelle === "Datei-Organizer" ? { jahrRaten: false } : {}) });
  const ids: string[] = [], tage: string[] = [];
  for (const f of erg.fristen) {
    const p: FristPruefung = { ...f.fristPruefung, eingangId: i.id, teil: f.teil, ...(i.uebergabeVorschlag?.mail ? { mail: i.uebergabeVorschlag.mail } : {}) };
    const r = await createLocalScheduleBundle(handle, { recordType: "deadline", title: f.title, dueAt: f.dueAt, reminderAt: f.reminderAt, fristPruefung: p, source: `Eingang: ${name}`, notes: null, references: [] });
    ids.push(r.schedule.id); tage.push(f.dueAt);
  }
  return { ids, tage, nichtPruefbar: erg.nichtPruefbar, am: jetzt };
}

/**
 * Beim Ablegen: die bei Ankunft angelegten Fristen bekommen die Verknüpfung zur Unterlage; neue Fristen mit demselben Tag werden nicht
 * doppelt angelegt – ist die neue „bestätigt“ (Haken im Prüf-Fenster), wird die vorhandene bestätigt. Gibt zurück, was noch anzulegen ist.
 */
export async function ankunftVerbinden<T extends { dueAt: string; fristPruefung?: FristPruefung | AutoFrist["fristPruefung"] }>(handle: FileSystemDirectoryHandle, i: CentralIntakeQueueItem | null | undefined, docId: string, neu: T[], dueAtVon: (id: string) => string | null, kalender: boolean): Promise<T[]> {
  const ids = i?.fristLesung?.ids || [];
  if (!ids.length) return neu;
  // Tag beim Anlegen und heutiger Tag (falls schon geändert) zählen beide als „dieselbe Frist“
  const tage = new Map<string, string>();
  ids.forEach((id, n) => { const t = i?.fristLesung?.tage?.[n]; if (t) tage.set(t, id); const jetzt = dueAtVon(id); if (jetzt) tage.set(jetzt, id); });
  for (const id of ids) await createLocalFamilyRelation(handle, { fromType: "deadline", fromId: id, toType: "document", toId: docId, relationType: "basiert auf", source: "Frist bei Ankunft gelesen", notes: null }).catch(() => undefined);
  const rest: T[] = [];
  for (const f of neu) {
    const vorhanden = f.fristPruefung ? tage.get(f.dueAt) : undefined;   // nur Fristen aus der Lesung, nicht Garantie/Aufgabe
    if (!vorhanden) { rest.push(f); continue; }
    if (f.fristPruefung?.stand === "bestaetigt") await fristBestaetigen(handle, vorhanden, f.dueAt, kalender).catch(() => undefined);
  }
  return rest;
}

/**
 * 2.28.139: eine Unterlage, die schon in der Akte liegt und deren ganzer Text erst jetzt gelesen wurde („Text lesen“, lange Scans).
 * Nur kommende Fristen, und nur Tage, die an dieser Unterlage noch nicht stehen; sie sind „erkannt – bitte bestätigen“. Gibt die Anzahl zurück.
 */
export async function unterlageAufFristenLesen(handle: FileSystemDirectoryHandle, docId: string, name: string, text: string): Promise<number> {
  const heute = heuteOrt(), jetzt = new Date().toISOString();
  const { records, relations, documents } = await readLocalVaultData(handle), dok = documents.find((d) => d.id === docId);
  // 2.28.143: Briefdatum der Unterlage zählt; aus dem Datei-Organizer ohne Datum wird kein Jahr ergänzt
  const kommend = ankunftsFristen([{ name, text }], [], name, { heute, jetzt, briefdatum: briefTag(dok ? { ...dok, textAuszug: text } : null, heute), jahrRaten: !/(^| · )Im Datei-Organizer eingeordnet: /.test(dok?.notes || "") }).fristen.filter((f) => f.dueAt.slice(0, 10) >= heute);
  if (!kommend.length) return 0;
  const dran = new Set(relations.filter((r) => (r.toType === "document" && r.toId === docId) || (r.fromType === "document" && r.fromId === docId)).map((r) => r.toId === docId ? r.fromId : r.toId));
  const tage = new Set(records.filter((r) => dran.has(r.id)).map((r) => String((r.data as { dueAt?: string }).dueAt || "").slice(0, 10)));
  let n = 0;
  for (const f of kommend) {
    if (tage.has(f.dueAt.slice(0, 10))) continue; tage.add(f.dueAt.slice(0, 10));
    const r = await createLocalScheduleBundle(handle, { recordType: "deadline", title: f.title, dueAt: f.dueAt, reminderAt: f.reminderAt, fristPruefung: { ...f.fristPruefung, teil: f.teil }, source: `Unterlage: ${name}`, notes: null, references: [] });
    await createLocalFamilyRelation(handle, { fromType: "deadline", fromId: r.schedule.id, toType: "document", toId: docId, relationType: "basiert auf", source: "Frist beim Lesen der Unterlage", notes: null }).catch(() => undefined); n++;
  }
  return n;
}
