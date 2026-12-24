"use client";
// Bausitzung S4 (07.12.2026, Klaus: „darf kein Fehler passieren“): Fristen, die ohne Blick aus einer Unterlage kamen (große KI,
// Datei-Organizer, Sammelbestätigung mit abweichenden Lesungen), stehen hier als „erkannt – bitte bestätigen“: Textstelle, beide
// Lesungen, Vorlauf. Erst „Stimmt“ macht sie zur Frist. Die Zahl für den Startkasten: fristenZuBestaetigen() in lib/fristen-sicher.ts.
import { useEffect, useState } from "react";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { dokJeFrist, erkanntStand, fristBrief, FRIST_ART_NAME, FRIST_WEG_NAME, fristenZuBestaetigenListe, fristPruefungVon, fristVorlauf, heuteOrt } from "../lib/fristen-sicher";
import { useKalenderEinst } from "./kalender-karte";
import { deleteLocalScheduleRecord, fristBestaetigen, papierkorbWiederherstellen, sammelInPapierkorb, type LocalDocument } from "./local-vault";
import { SammelZeile } from "./sammel-zeile";
import { DatumFeld } from "./datum-feld";
import { mailOeffnen, postfachDa } from "./postfach";

const deutsch = (d: string | null | undefined) => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : "–"; };

const OEFFNEN = "fa-frist-bestaetigen";
/** Von Kalender, Fristenliste oder Startkasten: zur Bestätigung dieser (oder der ersten) erkannten Frist springen. */
let wartend: string | null = null;
export function fristBestaetigenOeffnen(id?: string) {
  wartend = id || "";   // ist die Karte noch nicht da (anderer Bereich), nimmt sie den Wunsch beim Erscheinen
  window.dispatchEvent(new CustomEvent(OEFFNEN, { detail: id || "" }));
}

/** Marke an einer erkannten, noch nicht bestätigten Frist (Kalender, Fristenliste): „?“, Tipp öffnet die Bestätigung. */
export function ErkanntMarke({ record }: { record: FamilyRecordUnion }) {
  const stand = erkanntStand(record.data);
  if (!stand) return null;
  return <button type="button" className={`frist-erkannt-marke ${stand}`} onClick={(e) => { e.stopPropagation(); fristBestaetigenOeffnen(record.id); }} data-frist-erkannt-marke={stand}
    title="Aus einer Unterlage gelesen, noch nicht bestätigt">? {stand === "rot" ? "bitte gegenlesen" : "erkannt – bitte bestätigen"}</button>;
}

export function FristenBestaetigen({ vaultHandle, records, relations, documents, onRefresh, onNotice }: {
  vaultHandle: FileSystemDirectoryHandle | null; records: FamilyRecordUnion[]; relations: FamilyRelation[]; documents: LocalDocument[]; onRefresh: () => Promise<void>;
  onNotice?: (n: { kind: "success" | "error" | "info"; text: string }) => void;
}) {
  const liste = fristenZuBestaetigenListe(records);
  const [wahl, setWahl] = useState<Record<string, string>>({});
  const [laeuft, setLaeuft] = useState("");
  const [hell, setHell] = useState("");
  const kalender = useKalenderEinst();
  useEffect(() => {
    const auf = (e: Event) => {
      const id = String((e as CustomEvent).detail || ""); wartend = null;
      window.setTimeout(() => {
        const ziel = (id && document.querySelector(`[data-frist-erkannt="${CSS.escape(id)}"]`)) || document.querySelector("[data-fristen-bestaetigen]");
        ziel?.scrollIntoView({ behavior: "smooth", block: "center" });
        setHell(id); (ziel?.querySelector("[data-frist-stimmt]") as HTMLElement | null)?.focus({ preventScroll: true });
      }, 60);
    };
    window.addEventListener(OEFFNEN, auf);
    if (wartend !== null) { const id = wartend; wartend = null; auf(new CustomEvent(OEFFNEN, { detail: id })); }
    return () => window.removeEventListener(OEFFNEN, auf);
  }, []);
  // 2.28.143: erkannte Fristen aus alten Briefen gesammelt verwerfen – angehakt nur, wo das Jahr ergänzt war („bis 15.03.“)
  const dok = dokJeFrist(relations, documents), brief = new Map(liste.map((r) => [r.id, fristBrief(r, dok.get(r.id))]));
  const alte = liste.filter((r) => brief.get(r.id)?.alt);
  const ausBrief = (id: string) => { const b = brief.get(id); return b?.alt ? (b.briefdatum ? `aus Brief von ${b.briefdatum.slice(0, 4)}` : "aus einem Brief ohne lesbares Datum") : ""; };
  const sammel = vaultHandle && <SammelZeile marke="alte-fristen" stand={alte.map((r) => r.id).join()} knopf="Verwerfen" wort={["Frist", "Fristen"]} fertig="verworfen"
    satz={(l) => `${l.length} ${l.length === 1 ? "erkannte Frist" : "erkannte Fristen"} aus alten Briefen`}
    hilfe="Diese Fristen hat die App in Briefen gelesen, die älter als 12 Monate sind. Angehakt sind die, bei denen im Brief kein Jahr steht – die App hatte es ergänzt. Steht das Jahr im Brief, sieh sie dir bitte selbst an. „Verwerfen“ legt sie in den Papierkorb, „Rückgängig“ holt sie zurück."
    laden={async () => alte.map((r) => { const b = brief.get(r.id)!, d = r.data as { title?: string; dueAt?: string }; return { id: r.id, titel: d.title || "Frist", zusatz: `${deutsch(d.dueAt)}${b.ergaenzt ? " · Jahr ergänzt" : ""} · ${ausBrief(r.id)}`, ab: !b.ergaenzt }; })}
    uebernehmen={async (l) => { const r = await sammelInPapierkorb(vaultHandle, "termin", l.map((e) => e.id), `${l.length} ${l.length === 1 ? "erkannte Frist" : "erkannte Fristen"} aus alten Briefen`); await onRefresh(); return r; }}
    zurueck={async (rueck) => { await papierkorbWiederherstellen(vaultHandle, rueck); await onRefresh(); }}/>;
  const tun = async (id: string, was: () => Promise<unknown>, gut: string) => {
    if (!vaultHandle) return onNotice?.({ kind: "error", text: "Bitte zuerst den Tresor öffnen." });
    setLaeuft(id);
    try { await was(); await onRefresh(); onNotice?.({ kind: "success", text: gut }); }
    catch (e) { onNotice?.({ kind: "error", text: e instanceof Error ? e.message : "Nicht gespeichert." }); }
    finally { setLaeuft(""); }
  };
  // immer dieselbe Stelle für die Zeile: sie zeigt „Rückgängig“ auch, wenn danach keine Frist mehr wartet
  return <>{sammel}{liste.length > 0 && <section className="card fristen-bestaetigen" id="fristen-bestaetigen" data-fristen-bestaetigen={liste.length} aria-label="Erkannte Fristen bestätigen">
    <div className="card-heading"><div><h2>Erkannt – bitte bestätigen ({liste.length})</h2><small>Aus Unterlagen gelesen, noch nicht von dir geprüft. Erst nach „Stimmt“ gilt die Frist.</small></div></div>
    <ul className="fristen-bestaetigen-liste">{liste.map((r) => {
      const d = r.data as { title?: string; dueAt?: string };
      const p = fristPruefungVon(r.data)!;
      const rot = p.abgleich !== "gleich";
      const tag = wahl[r.id] || d.dueAt || "";
      const v = tag ? fristVorlauf(p.art, tag, heuteOrt()) : null;
      return <li key={r.id} className={`${rot ? "rot" : "gruen"}${hell === r.id ? " hell" : ""}`} data-frist-erkannt={r.id}>
        <strong>{d.title}</strong> <span>· {FRIST_ART_NAME[p.art] || "Frist"} · gelesen von {FRIST_WEG_NAME[p.weg]}{ausBrief(r.id) && <> · <b data-frist-alt>{ausBrief(r.id)}</b></>}</span>
        {rot ? <p className="frist-gegenlesen" data-frist-gegenlesen>Bitte gegenlesen: {p.abgleich === "abweichend" ? `${FRIST_WEG_NAME[p.weg === "gegenlesen" ? "kern" : p.weg]} liest ${deutsch(p.erste)}, die zweite Lesung ${deutsch(p.zweite)}` : p.abgleich === "nur-zweite" ? `nur die zweite Lesung fand ${deutsch(p.zweite)}` : `nur ${FRIST_WEG_NAME[p.weg]} fand ${deutsch(p.erste)}, die zweite Lesung nichts`}. Eingetragen ist der frühere Tag.</p>
          : <p data-frist-einig>Zwei Lesungen nennen denselben Tag.</p>}
        {p.zitat && <q data-frist-zitat>{p.zitat.replace(/^„|“$/g, "")}</q>}{p.seite ? <small> · Seite {p.seite}</small> : null}
        {p.zweiteZitat && p.zweiteZitat !== p.zitat && <q className="frist-zitat-zwei">{p.zweiteZitat}</q>}
        {(p.teil || p.mail) && <small data-frist-herkunft>{p.teil ? `gelesen in: ${p.teil}` : ""}{p.mail && postfachDa() && (p.mail.messageId || p.mail.uid) ? <> · <button type="button" className="text-button" onClick={() => mailOeffnen(p.mail!)} data-frist-mail-oeffnen>Mail öffnen ›</button></> : null}</small>}
        <div className="frist-bestaetigen-knoepfe">
          {rot && [p.erste, p.zweite].filter((x): x is string => !!x).filter((x, i, a) => a.indexOf(x) === i).map((x) => <button key={x} type="button" className={tag === x ? "active" : ""} aria-pressed={tag === x} onClick={() => setWahl((w) => ({ ...w, [r.id]: x }))} data-frist-wahl={x}>{deutsch(x)}</button>)}
          <label><span className="sr-only">Tag</span><DatumFeld value={tag} onChange={(e) => setWahl((w) => ({ ...w, [r.id]: e.target.value }))} data-frist-tag={r.id}/></label>
          <button type="button" className="button compact-button frage" disabled={laeuft === r.id || !tag} title="Stimmt der Tag? Erst nach dem Tipp gilt die Frist." onClick={() => void tun(r.id, () => fristBestaetigen(vaultHandle!, r.id, tag, Boolean(kalender)), `✓ Frist bestätigt: ${deutsch(tag)}${kalender ? " – sie geht jetzt in den verbundenen Kalender" : ""}.`)} data-frist-stimmt={r.id}>Stimmt?</button>
          <button type="button" className="button secondary compact-button" disabled={laeuft === r.id} onClick={() => void tun(r.id, () => deleteLocalScheduleRecord(vaultHandle!, r.id), "Erkannte Frist verworfen – sie liegt im Papierkorb.")} data-frist-verwerfen={r.id}>Ist keine Frist</button>
        </div>
        {v && <small className="frist-vorlauf">{v.text}</small>}
      </li>;
    })}</ul>
  </section>}</>;
}
