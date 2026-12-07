"use client";
// Bausitzung S4 (07.12.2026, Klaus: „darf kein Fehler passieren“): Fristen, die ohne Blick aus einer Unterlage kamen (große KI,
// Datei-Organizer, Sammelbestätigung mit abweichenden Lesungen), stehen hier als „erkannt – bitte bestätigen“: Textstelle, beide
// Lesungen, Vorlauf. Erst „Stimmt“ macht sie zur Frist. Die Zahl für den Startkasten: fristenZuBestaetigen() in lib/fristen-sicher.ts.
import { useState } from "react";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { FRIST_ART_NAME, FRIST_WEG_NAME, fristenZuBestaetigenListe, fristPruefungVon, fristVorlauf } from "../lib/fristen-sicher";
import { deleteLocalScheduleRecord, fristBestaetigen } from "./local-vault";
import { DatumFeld } from "./datum-feld";
import { heuteOrt } from "./sammel-ablage";

const deutsch = (d: string | null | undefined) => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : "–"; };

export function FristenBestaetigen({ vaultHandle, records, onRefresh, onNotice }: {
  vaultHandle: FileSystemDirectoryHandle | null; records: FamilyRecordUnion[]; onRefresh: () => Promise<void>;
  onNotice?: (n: { kind: "success" | "error" | "info"; text: string }) => void;
}) {
  const liste = fristenZuBestaetigenListe(records);
  const [wahl, setWahl] = useState<Record<string, string>>({});
  const [laeuft, setLaeuft] = useState("");
  if (!liste.length) return null;
  const tun = async (id: string, was: () => Promise<unknown>, gut: string) => {
    if (!vaultHandle) return onNotice?.({ kind: "error", text: "Bitte zuerst den Tresor öffnen." });
    setLaeuft(id);
    try { await was(); await onRefresh(); onNotice?.({ kind: "success", text: gut }); }
    catch (e) { onNotice?.({ kind: "error", text: e instanceof Error ? e.message : "Nicht gespeichert." }); }
    finally { setLaeuft(""); }
  };
  return <section className="card fristen-bestaetigen" id="fristen-bestaetigen" data-fristen-bestaetigen={liste.length} aria-label="Erkannte Fristen bestätigen">
    <div className="card-heading"><div><h2>Erkannt – bitte bestätigen ({liste.length})</h2><small>Aus Unterlagen gelesen, noch nicht von dir geprüft. Erst nach „Stimmt“ gilt die Frist.</small></div></div>
    <ul className="fristen-bestaetigen-liste">{liste.map((r) => {
      const d = r.data as { title?: string; dueAt?: string };
      const p = fristPruefungVon(r.data)!;
      const rot = p.abgleich !== "gleich";
      const tag = wahl[r.id] || d.dueAt || "";
      const v = tag ? fristVorlauf(p.art, tag, heuteOrt()) : null;
      return <li key={r.id} className={rot ? "rot" : "gruen"} data-frist-erkannt={r.id}>
        <strong>{d.title}</strong> <span>· {FRIST_ART_NAME[p.art]} · gelesen von {FRIST_WEG_NAME[p.weg]}</span>
        {rot ? <p className="frist-gegenlesen" data-frist-gegenlesen>Bitte gegenlesen: {p.abgleich === "abweichend" ? `${FRIST_WEG_NAME[p.weg === "gegenlesen" ? "kern" : p.weg]} liest ${deutsch(p.erste)}, die zweite Lesung ${deutsch(p.zweite)}` : p.abgleich === "nur-zweite" ? `nur die zweite Lesung fand ${deutsch(p.zweite)}` : `nur ${FRIST_WEG_NAME[p.weg]} fand ${deutsch(p.erste)}, die zweite Lesung nichts`}. Eingetragen ist der frühere Tag.</p>
          : <p data-frist-einig>✓ Zwei Lesungen nennen denselben Tag.</p>}
        {p.zitat && <q data-frist-zitat>{p.zitat.replace(/^„|“$/g, "")}</q>}{p.seite ? <small> · Seite {p.seite}</small> : null}
        {p.zweiteZitat && p.zweiteZitat !== p.zitat && <q className="frist-zitat-zwei">{p.zweiteZitat}</q>}
        <div className="frist-bestaetigen-knoepfe">
          {rot && [p.erste, p.zweite].filter((x): x is string => !!x).filter((x, i, a) => a.indexOf(x) === i).map((x) => <button key={x} type="button" className={tag === x ? "active" : ""} aria-pressed={tag === x} onClick={() => setWahl((w) => ({ ...w, [r.id]: x }))} data-frist-wahl={x}>{deutsch(x)}</button>)}
          <label><span className="sr-only">Tag</span><DatumFeld value={tag} onChange={(e) => setWahl((w) => ({ ...w, [r.id]: e.target.value }))} data-frist-tag={r.id}/></label>
          <button type="button" className="primary" disabled={laeuft === r.id || !tag} onClick={() => void tun(r.id, () => fristBestaetigen(vaultHandle!, r.id, tag), `Frist bestätigt: ${deutsch(tag)}.`)} data-frist-stimmt={r.id}>Stimmt</button>
          <button type="button" disabled={laeuft === r.id} onClick={() => void tun(r.id, () => deleteLocalScheduleRecord(vaultHandle!, r.id), "Erkannte Frist verworfen – sie liegt im Papierkorb.")} data-frist-verwerfen={r.id}>Ist keine Frist</button>
        </div>
        {v && <small className="frist-vorlauf">{v.text}</small>}
      </li>;
    })}</ul>
  </section>;
}
