"use client";
// Familientermine (2.28.166): Haken „Familie“, „Wer bist du?“, Antworten. Speicher und Ablauf: app/familientermine.ts, Regeln: docs/FAMILIENTERMINE.md.
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ThumbsDown, ThumbsUp, Users, X } from "lucide-react";
import { demoActive } from "../lib/demo-workspace";
import type { Familientermin } from "../lib/familientermine";
import type { FamilyRecordUnion } from "../lib/family-data-model";
import { uidVon } from "../lib/kennungen";
import { familieFrei, familienFelder } from "../lib/kalender-familie";
import { FAMILIE_NEU, familieAblehnen, familieAntworten, familieBeginnen, familieGetippt, familieIchBin, familieZeigen, familieMoeglich, familieStand, familieVerlassen, type FamilieStand } from "./familientermine";
import { sperrKnopf } from "./gesperrt";
import { GERAETE_VERBINDEN } from "./server-abgleich-karte";
import { InfoPopover } from "./ui-controls";

export const FAMILIE_HILFE = "Termine mit der Familie teilen\n• Setzt du an einem Termin den Haken „Familie“, sehen ihn die anderen in ihrem Kalender, mit deinem Namen. Sie tippen auf „Passt“ oder „Passt nicht“, und du siehst es an deinem Termin.\n• Hinaus gehen nur Titel, Tag, Uhrzeit, dein Name und die Antworten. Notizen, Dokumente und private Termine nie.\n• Änderst du Titel, Tag oder Uhrzeit, gelten alte Antworten nicht mehr.\n• Nur wer zur Familiengruppe gehört, kann die Termine lesen. Der Server kann es nicht und behält sie höchstens sieben Tage.\n• Jemanden dazunehmen: „Tresor & Backup“ › „Geräte verbinden“ › „Nur Familientermine“.\n• Termine der anderen stehen nur in der App, nicht im Kalender deines Geräts, und erinnern nicht.\n• Wer dein Portemonnaie teilt und die Gruppe darüber bekommen hat, lässt sich nicht einzeln herausnehmen. Dafür muss zuerst das Portemonnaie getrennt werden. Was jemand schon bekommen hat, behält er.";
const WARTE = { grund: "Einen Moment …" }, namen = (l: Array<{ name: string }>) => l.map((p) => p.name).join(", ");

export function useFamilie(handle: FileSystemDirectoryHandle | null, records: FamilyRecordUnion[]): FamilieStand | null {
  const [s, setS] = useState<FamilieStand | null>(null), lesen = useCallback(() => { if (handle && familieMoeglich() && !demoActive()) void familieStand(handle, records).then(setS).catch(() => undefined); else setS(null); }, [handle, records]);
  useEffect(() => { lesen(); const arten = [FAMILIE_NEU, "privateakte:abgeglichen"]; for (const a of arten) window.addEventListener(a, lesen); return () => { for (const a of arten) window.removeEventListener(a, lesen); }; }, [lesen]);
  return s;
}

/** „Wer bist du?“: die Namen der Gruppe oder jemand Neues. */
function WerBistDu({ leute, name, fertig }: { leute: Array<{ pid: string; name: string }>; name: string; fertig: (wer: { pid?: string; name: string }) => Promise<void> }) {
  const [neu, setNeu] = useState(leute.length ? "" : name), [geht, setGeht] = useState(false), [fehler, setFehler] = useState(""), los = (w: { pid?: string; name: string }) => { setGeht(true); void fertig(w).catch((e) => setFehler(e instanceof Error ? e.message : String(e))).finally(() => setGeht(false)); };
  return <div className="familie-wer" data-familie-wer><strong>Wer bist du?</strong>
    {leute.length > 0 && <span className="mk-ich-liste">{leute.map((p) => <button type="button" key={p.pid} className="chip-knopf" {...sperrKnopf(geht ? WARTE : null, () => los(p))} data-familie-person={p.name}>{p.name}</button>)}</span>}
    <form className="familie-neu" onSubmit={(e) => { e.preventDefault(); if (neu.trim()) los({ name: neu.trim() }); }}><label><span>{leute.length ? "Jemand Neues" : "Dein Name, so sehen ihn die anderen"}</span><input value={neu} maxLength={60} onChange={(e) => setNeu(e.target.value)} autoComplete="given-name" data-familie-name/></label><button type="submit" className={`button ${leute.length ? "secondary" : "primary"}`} {...sperrKnopf(geht ? WARTE : neu.trim() ? null : { grund: "Trag zuerst deinen Namen ein.", ziel: "[data-familie-name]" }, () => undefined)} data-familie-weiter>Weiter</button></form>
    {fehler && <p className="form-error" role="alert">{fehler}</p>}</div>;
}

/** Beim ersten Haken: verbinden, beitreten oder beginnen. `fertig` erst, wenn feststeht, wer es sieht; es bekommt das Fach der Gruppe. `eigene`: die Gruppe dieses Geräts zeigen, auch wenn gerade eine andere angeboten wird. */
function FamilieFenster({ handle, s, name, eigene, zu, fertig }: { handle: FileSystemDirectoryHandle; s: FamilieStand; name: string; eigene?: boolean; zu: () => void; fertig: (fach: string) => void }) {
  const [ich, setIch] = useState(""), [fehler, setFehler] = useState(""), [geht, setGeht] = useState(false), [wahl, setWahl] = useState<"" | "zurueck" | "neu">(""), angebot = s.angebot || (wahl === "zurueck" ? s.zurueck : null);
  const beginnen = (heft: boolean) => { setGeht(true); void familieBeginnen(handle, ich, heft).then(fertig).catch((e) => setFehler(e instanceof Error ? e.message : String(e))).finally(() => setGeht(false)); };
  return createPortal(<div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) zu(); }}><section className="modal familie-fenster" role="dialog" aria-modal="true" aria-labelledby="familie-titel" data-familie-fenster>
    <div className="modal-head"><span className="ui-heading-help"><h2 id="familie-titel"><Users size={20} aria-hidden="true"/> Familie</h2><InfoPopover label="Familientermine erklären" text={FAMILIE_HILFE}/></span><button type="button" className="icon-button" onClick={zu} aria-label="Schließen" data-familie-zu><X size={18}/></button></div>
    {s.bereit && (eigene || !s.angebot) ? <><p>{s.leute.length ? `${namen(s.leute)} und du (${s.ich!.name}) seht gegenseitig die Termine mit dem Haken „Familie“.` : `Noch ist niemand außer dir (${s.ich!.name}) in der Gruppe. Jemanden dazuholen: „Geräte verbinden“ › „Nur Familientermine“.`}</p><div className="button-row"><button type="button" className="button secondary" onClick={() => { if (!window.confirm("Dieses Gerät aus der Familiengruppe nehmen?\n\nDu siehst dann hier keine Familientermine mehr. Was die anderen von dir schon sehen, bleibt bei ihnen stehen. Willst du einen Termin zurücknehmen, nimm vorher den Haken weg.")) return; void familieVerlassen(handle).then(zu); }} data-familie-verlassen>Gruppe auf diesem Gerät verlassen</button></div></>
      : s.wer ? <WerBistDu leute={s.leute} name={name} fertig={async (w) => fertig(await familieIchBin(handle, w))}/>
      : angebot ? <><p>{namen(angebot.leute) || "Jemand"} {angebot.leute.length > 1 ? "teilen" : "teilt"} Termine{angebot.heft ? ", über euer gemeinsames Portemonnaie" : ". Auf deinem anderen Gerät ist diese Gruppe eingestellt"}.</p>{s.bereit && <p data-familie-wechsel><strong>Du bist schon in einer Gruppe{s.leute.length ? ` mit ${namen(s.leute)}` : ""}.</strong> Wechselst du, sehen sie neue Termine von dir nicht mehr, und du ihre nicht. Deine Termine zeigst du der neuen Gruppe einzeln.</p>}<WerBistDu leute={angebot.leute} name={name} fertig={async (w) => fertig(await familieIchBin(handle, w, { text: angebot.text, heft: angebot.heft }))}/></>
      : s.zurueck && !wahl ? <><p>Dieses Gerät ist nicht in der Gruppe{s.zurueck.leute.length ? ` mit ${namen(s.zurueck.leute)}` : ""}. Möchtest du dazu?</p><div className="button-row"><button type="button" className="button primary" onClick={() => setWahl("zurueck")} data-familie-wieder>Ja, dazu</button><button type="button" className="button secondary" onClick={() => setWahl("neu")} data-familie-andere>Neue Gruppe beginnen</button></div></>
      : !s.kann ? <><p>Verbinde zuerst deine Geräte oder lass dir von jemandem aus der Familie den QR-Code zeigen.</p><div className="button-row"><button type="button" className="button primary" onClick={() => { zu(); window.dispatchEvent(new Event(GERAETE_VERBINDEN)); }} data-familie-verbinden>Geräte verbinden ›</button></div></>
      : !ich ? <WerBistDu leute={[]} name={name} fertig={async (w) => setIch(w.name)}/>
      : <><p><strong>Sollen alle, die dein Portemonnaie teilen, Termine mit dem Haken „Familie“ sehen?</strong></p><p className="muted">Auch wer später dazukommt. Bei „Nein“ holst du jeden einzeln mit dem QR-Code dazu.</p><div className="button-row"><button type="button" className="button secondary" {...sperrKnopf(geht ? WARTE : null, () => beginnen(true))} data-familie-heft="ja">Ja</button><button type="button" className="button secondary" {...sperrKnopf(geht ? WARTE : null, () => beginnen(false))} data-familie-heft="nein">Nein, nur per QR-Code</button></div></>}
    {fehler && <p className="form-error" role="alert">{fehler}</p>}
  </section></div>, document.body);
}

/** Haken „Familie“ am Termin. Ohne Gruppe führt er zuerst zur Einrichtung; es geht nichts hinaus, bevor feststeht, wer es sieht. */
export function FamilieHaken({ handle, records, fach, setFach, name, uid }: { handle: FileSystemDirectoryHandle; records: FamilyRecordUnion[]; /** gespeicherter Termin mit Haken */ uid?: string; /** Fach der Gruppe, der der Termin gilt; leer = kein Haken */ fach: string; setFach: (fach: string) => void; /** Vorschlag für den eigenen Namen */ name: string }) {
  const s = useFamilie(handle, records), [auf, setAuf] = useState<"" | "haken" | "gruppe">(""), /** eben hier beigetreten, der Stand kommt gleich nach */ [eben, setEben] = useState(""); if (!s) return null; const an = !!fach && ((fach === s.fach && s.bereit) || fach === eben);
  return <><label className="check-row"><input type="checkbox" checked={an} onChange={(e) => { if (e.target.checked && !s.bereit) setAuf("haken"); else setFach(e.target.checked ? s.fach : ""); }} data-familie-haken={s.bereit ? "bereit" : "neu"}/><span>Familie{s.bereit ? ` (${namen(s.leute) || "noch niemand sonst"})` : ""}{s.bereit && uid && an && !s.gezeigt.includes(uid) && !s.haengt.includes(uid) ? " – wird noch nicht gezeigt" : ""}{fach && !an ? " – gilt bisher einer anderen Gruppe" : ""}</span>{s.bereit && <button type="button" className="text-link" onClick={(e) => { e.preventDefault(); setAuf("gruppe"); }} data-familie-gruppe>Gruppe ›</button>}</label>{auf && <FamilieFenster handle={handle} s={s} name={name} eigene={auf === "gruppe"} zu={() => setAuf("")} fertig={(f) => { setAuf(""); if (auf === "haken") { setEben(f); setFach(f); } }}/>}</>;
}

/** Offene Frage über dem Kalender: eine Gruppe ist da, aber nicht, wer man ist. */
export function FamilieFrage({ handle, s, name }: { handle: FileSystemDirectoryHandle; s: FamilieStand | null; name: string }) {
  const [auf, setAuf] = useState(false); if (s?.beendet && !s.wer && !s.bereit && !s.angebot) return <div className="familie-frage" data-familie-beendet><Users size={16} aria-hidden="true"/><span>Die Familiengruppe wurde beendet. Die Termine bleiben hier stehen, neue gehen nicht mehr hin und her.</span><button type="button" className="text-link" onClick={() => setAuf(true)} data-familie-neu>Neu beginnen</button>{auf && <FamilieFenster handle={handle} s={s} name={s.ich?.name || name} zu={() => setAuf(false)} fertig={() => setAuf(false)}/>}</div>; if (!s || (!s.wer && !s.angebot)) return null; const l = s.wer ? s.leute : s.angebot!.leute, wechsel = !s.wer && s.bereit;
  return <div className="familie-frage" data-familie-frage><Users size={16} aria-hidden="true"/><span>{wechsel ? `${s.angebot!.heft ? "Im gemeinsamen Portemonnaie" : "Auf deinem anderen Gerät"} steht eine andere Familiengruppe${l.length ? ` (${namen(l)})` : ""}.` : `${namen(l) || "Jemand"} ${l.length > 1 ? "teilen" : "teilt"} Familientermine mit dir.`}</span><button type="button" className="text-link" onClick={() => setAuf(true)} data-familie-ansehen>{wechsel ? "Wechseln" : "Ansehen"}</button>{s.angebot && !s.wer && <button type="button" className="text-link" onClick={() => void familieAblehnen(handle, s.angebot!.text)} data-familie-nein>Nein</button>}{s.wer && <button type="button" className="text-link" onClick={() => void familieVerlassen(handle)} data-familie-nein>Nein</button>}{auf && <FamilieFenster handle={handle} s={s} name={name} zu={() => setAuf(false)} fertig={() => setAuf(false)}/>}</div>;
}

const antwortText = (a: { name: string; wort: string; satz?: string; gilt: boolean }) => `${a.name}: ${a.gilt || (globalThis as { __familieGiltAlt?: boolean }).__familieGiltAlt /* nur Gegenprobe */ ? `${a.wort === "passt" ? "passt" : "passt nicht"}${a.satz ? ` („${a.satz}“)` : ""}` : "noch keine Antwort auf die Änderung"}`;
/** Zusatzzeile am eigenen Termin: wer es sieht und wer geantwortet hat. */
export function FamilieAntworten({ handle, record, s }: { handle: FileSystemDirectoryHandle | null; record: FamilyRecordUnion; s: FamilieStand | null }) {
  const uid = uidVon("records", record), t = s?.termine.find((x) => x.meiner && x.uid === uid); if (!handle || !s?.bereit) return null;
  if (s.haengt.includes(uid)) return <small className="familie-zeile" data-familie-haengt>Auf einem anderen Gerät zurückgenommen · <button type="button" className="text-link" onClick={() => void familieGetippt(handle, uid)}>Wieder zeigen</button></small>;
  if (familieFrei(record) && familienFelder(record).familie?.fach !== s.fach) return <small className="familie-zeile" data-familie-ungezeigt>Die Familiengruppe sieht ihn nicht · <button type="button" className="text-link" onClick={() => void familieZeigen(handle, record)}>Zeigen</button></small>;
  if (!t) return null; const l = Object.values(t.antworten); return <small className="familie-zeile" data-familie-antworten>Familie · {l.length ? l.map(antwortText).join(" · ") : "noch keine Antwort"}</small>;
}
/** Knöpfe am Termin eines anderen. */
export function FamilieWahl({ handle, t, ich }: { handle: FileSystemDirectoryHandle; t: Familientermin; ich: string }) {
  const meine = t.antworten[ich], gilt = meine?.gilt ? meine : null, [satz, setSatz] = useState<string | null>(null), andere = Object.entries(t.antworten).filter(([p]) => p !== ich).map(([, a]) => a);
  return <div className="familie-wahl" data-familie-wahl={gilt?.wort || "offen"}>
    <button type="button" className={`chip-knopf${gilt?.wort === "passt" ? " aktiv" : ""}`} aria-pressed={gilt?.wort === "passt"} onClick={() => { setSatz(null); void familieAntworten(handle, t.uid, "passt"); }} data-familie-passt><ThumbsUp size={14} aria-hidden="true"/> Passt</button>
    <button type="button" className={`chip-knopf${gilt?.wort === "passt-nicht" ? " aktiv" : ""}`} aria-pressed={gilt?.wort === "passt-nicht"} onClick={() => { setSatz(gilt?.satz || ""); if (gilt?.wort !== "passt-nicht") void familieAntworten(handle, t.uid, "passt-nicht"); }} data-familie-passt-nicht><ThumbsDown size={14} aria-hidden="true"/> Passt nicht</button>
    {satz !== null && <form onSubmit={(e) => { e.preventDefault(); void familieAntworten(handle, t.uid, "passt-nicht", satz); setSatz(null); }}><input value={satz} maxLength={200} placeholder="Warum? (muss nicht)" aria-label="Kurzer Satz dazu" onChange={(e) => setSatz(e.target.value)} data-familie-satz/><button type="submit" className="button secondary klein" data-familie-senden>Senden</button></form>}
    {satz === null && gilt?.satz && <small>„{gilt.satz}“</small>}{andere.length > 0 && <small>{andere.map(antwortText).join(" · ")}</small>}
  </div>;
}
