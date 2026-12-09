// Bausitzung G (08.12.2026, Punkt 2): „Passende Mails suchen“ am Vorgang. Weg wie „Direkt mit Claude“ (app/claude-mail.ts): Kopfzeilen des
// Posteingangs aller Konten (365 Tage), passend nach Absender oder Zeichen des Vorgangs (lib/vorgang.ts mailPasst). Ein Tipp holt die ganze Mail
// als .eml (mit Anhängen) in den Eingang – mit Herkunft (Mail öffnen ›) und diesem Vorgang schon gewählt; nichts wird ungefragt abgelegt.
import { useEffect, useMemo, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import type { MailZeile } from "../lib/claude-akte";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { mailPasst, mailSuchbegriffe, type VorgangDok } from "../lib/vorgang";
import { eintragName } from "../lib/versicherungsfall";
import { KEIN_KONTO, KEIN_POSTFACH, mailAlsDatei, mailGeraet, mailZeilenHolen } from "./claude-mail";
import { InfoPopover } from "./ui-controls";
import type { AnnahmeZusatz } from "./postfach";

const TAGE = 365;
const kurz = (ms: number) => (ms ? new Date(ms).toLocaleDateString("de-DE") : "");

export function VorgangMailsFenster({ fall, records, relations, dokumente, onZu, onNotice }: {
  fall: FamilyRecordUnion; records: FamilyRecordUnion[]; relations: FamilyRelation[]; dokumente: VorgangDok[];
  onZu: () => void; onNotice: (n: { kind: "success" | "error" | "info"; text: string }) => void;
}) {
  const begriffe = useMemo(() => mailSuchbegriffe(fall.id, records, relations, dokumente), [fall.id, records, relations, dokumente]);
  const [stand, setStand] = useState<"laedt" | "fertig" | string>("laedt");
  const [treffer, setTreffer] = useState<Array<{ z: MailZeile; grund: string }>>([]);
  const [geholt, setGeholt] = useState<string[]>([]);
  const [arbeit, setArbeit] = useState("");
  const schon = useMemo(() => new Set(dokumente.map((d) => d.mailHerkunft?.messageId).filter(Boolean)), [dokumente]);
  useEffect(() => {
    let aus = false;
    const g = mailGeraet();
    if (!g) { setStand(KEIN_POSTFACH); return; }
    if (!begriffe.namen.length && !begriffe.nummern.length) { setStand("Der Vorgang hat noch keinen Absender und kein Zeichen – danach kann nicht gesucht werden."); return; }
    void mailZeilenHolen(g, TAGE).then((r) => {
      if (aus) return;
      if (!r.konten) { setStand(KEIN_KONTO); return; }
      const t = r.zeilen.map((z) => ({ z, grund: mailPasst(z, begriffe) || "" })).filter((x) => x.grund && !(x.z.messageId && schon.has(x.z.messageId))).sort((a, b) => b.z.datum - a.z.datum).slice(0, 30);
      setTreffer(t); setStand(r.fehler.length && !t.length ? r.fehler[0] : "fertig");
    }, (e) => { if (!aus) setStand(e instanceof Error ? e.message : "Das Postfach war nicht erreichbar."); });
    return () => { aus = true; };
  }, [begriffe, schon]);
  const holen = async (x: { z: MailZeile; grund: string }) => {
    const g = mailGeraet(); if (!g) return;
    const k = `${x.z.konto}:${x.z.uid}`; setArbeit(k);
    try {
      const file = await mailAlsDatei(g, x.z);
      const zusatz: AnnahmeZusatz = new Map([[file, { vorschlag: { quelle: "Postfach", name: file.name, vorgang: eintragName(fall), vorgangId: fall.id, mail: { konto: x.z.konto, ordner: x.z.ordner, validity: x.z.validity, uid: String(x.z.uid), messageId: x.z.messageId, von: x.z.von, betreff: x.z.betreff, datum: x.z.datum ? new Date(x.z.datum).toISOString() : undefined } }, hinweis: `Zum Vorgang „${eintragName(fall)}“ (${x.grund}).` }]]);
      window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: [file], zusatz, bleiben: true } }));
      setGeholt((h) => [...h, k]);
      onNotice({ kind: "success", text: `„${x.z.betreff || "Mail"}“ liegt im Eingang, der Vorgang ist schon gewählt – „✓ ablegen“ legt sie mit Anhängen dort ab.` });
    } catch (e) { onNotice({ kind: "error", text: e instanceof Error ? e.message : "Die Mail ließ sich nicht holen." }); }
    finally { setArbeit(""); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !arbeit) onZu(); }}>
    <section className="modal zuordnung-fenster" role="dialog" aria-modal="true" aria-labelledby="vg-mails-titel" data-vorgang-mails>
      <div className="modal-head"><div><span className="eyebrow dark">Passende Mails</span><h2 id="vg-mails-titel" className="flach-e">{eintragName(fall)}</h2></div>
        <span className="zuordnung-kopf-rechts"><InfoPopover label="Passende Mails erklären" text={`Gesucht wird im Posteingang aller Konten der letzten ${TAGE} Tage nach Absender (${begriffe.namen.join(", ") || "–"}) und Zeichen (${begriffe.nummern.join(", ") || "–"}).\nEin Tipp holt die Mail mit Anhängen in den Eingang, der Vorgang ist dort schon gewählt. Im Postfach ändert sich nichts.`}/>
          <button type="button" className="icon-button" onClick={onZu} aria-label="Schließen" data-vorgang-mails-zu><X size={18}/></button></span></div>
      <div className="zuordnung-liste" data-vorgang-mails-liste>
        {stand === "laedt" ? <p className="stamm-leer" role="status">Postfach wird durchsucht …</p>
          : stand !== "fertig" ? <p className="stamm-leer" role="status" data-vorgang-mails-hinweis>{stand}</p>
          : treffer.length ? treffer.map((x) => { const k = `${x.z.konto}:${x.z.uid}`; const da = geholt.includes(k); return <div className="zuordnung-zeile" key={k} data-vorgang-mail={x.z.uid}>
            <small className="zuordnung-art">{kurz(x.z.datum)}</small><span className="vg-weiter-text"><strong className="flach-e">{x.z.betreff || "(ohne Betreff)"}</strong><small className="flach-e">{x.z.von} · {x.grund}</small></span>
            <span className="zuordnung-knoepfe"><button type="button" className="button secondary compact-button" disabled={da || !!arbeit} onClick={() => void holen(x)} data-vorgang-mail-holen={x.z.uid}>{da ? <><Check size={15}/> im Eingang</> : <><Plus size={15}/> aufnehmen</>}</button></span>
          </div>; }) : <p className="stamm-leer" data-vorgang-mails-leer>Keine passende Mail gefunden.</p>}
      </div>
    </section>
  </div>;
}
