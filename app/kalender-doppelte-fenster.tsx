"use client";
// Doppelte im Kalender: EINE Liste zum Ankreuzen (2.28.168, Fund HS-WPP 2). Mehrere Rückfragen nacheinander liegen an derselben Stelle: ein Doppeltipp oder zweimal Enter löschte Einträge, die niemand gelesen hatte.
// ⛔ Ab Werk ist nichts angekreuzt, der Fokus liegt auf „Abbrechen“, und gelöscht wird nur, was hier steht und angekreuzt ist.
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Ueberzaehlig } from "../lib/kalender-nummern";
import { sperrKnopf } from "./gesperrt";
import { InfoPopover } from "./ui-controls";
import "./kalender-doppelte.css";

const wann = (b: string) => b.length <= 10 ? new Date(`${b}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }) : `${new Date(b).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })} Uhr`;
const bis = (b: string, e: string) => e.length <= 10 ? wann(e) : new Date(b).toDateString() === new Date(e).toDateString() ? `${new Date(e).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr` : wann(e);
export function DoppelteFenster({ liste, andereApp, zu, entfernen }: { liste: Ueberzaehlig[]; /** „die Private Akte“ */ andereApp: string; zu: () => void; entfernen: (weg: Ueberzaehlig[]) => void }) {
  const [an, setAn] = useState<ReadonlySet<string>>(() => new Set((globalThis as { __doppelteVorgewaehltAlt?: boolean }).__doppelteVorgewaehltAlt /* nur Gegenprobe */ ? liste.map((t) => t.eintragId) : [])), nein = useRef<HTMLButtonElement>(null), los = useRef(false); useLayoutEffect(() => { nein.current?.focus(); }, []);
  const gleich = liste.filter((t) => t.gleich), alt = liste.filter((t) => t.unsicher), anders = liste.filter((t) => !t.gleich && !t.unsicher), alle = gleich.length > 0 && gleich.every((t) => an.has(t.eintragId));
  const setzen = (ids: string[], ja: boolean) => setAn((x) => { const n = new Set(x); for (const id of ids) if (ja) n.add(id); else n.delete(id); return n; });
  const zeile = (t: Ueberzaehlig) => <label className="check-row" key={t.eintragId}><input type="checkbox" checked={an.has(t.eintragId)} onChange={(e) => setzen([t.eintragId], e.target.checked)} data-kd-haken={t.eintragId}/><span><strong>{t.titel || "(ohne Titel)"}</strong><small>{wann(t.beginn)}{t.ende && t.abweichung?.includes("Ende") ? ` bis ${bis(t.beginn, t.ende)}` : ""}{t.abweichung ? ` · ${t.abweichung}` : ""}</small>{t.notiz && <small data-kd-notiz>Notiz: {t.notiz.length > 120 ? `${t.notiz.slice(0, 120)} …` : t.notiz}</small>}</span></label>;
  const n = liste.filter((t) => an.has(t.eintragId)).length;
  return createPortal(<div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) zu(); }} onKeyDown={(e) => { if (e.key === "Escape") zu(); }}><section className="modal kd-fenster" role="dialog" aria-modal="true" aria-labelledby="kd-titel" data-kalender-doppelte>
    <div className="modal-head"><span className="ui-heading-help"><h2 id="kd-titel">Doppelte im Kalender</h2><InfoPopover label="Doppelte erklären" text={`Diese Einträge stehen im Kalender, gehören aber zu einer Frist, für die dort schon einer steht oder die nicht mehr offen ist.\n• Kreuze an, was weg soll. Was du nicht ankreuzt, bleibt.\n• Mit dem Eintrag geht auch seine Notiz verloren.\n• Die Fristen in der App bleiben.\n• Bitte nur auf einem Gerät machen.`}/></span></div>
    <div className="kd-liste">
      {anders.length > 0 && <fieldset className="kd-teil" data-kd-teil="anders"><legend>Abweichend ({anders.length})</legend><p>Anderer Titel, andere Zeit, andere Erinnerung oder eigener Text. Vielleicht hast du sie selbst kopiert oder verschoben.</p>{anders.map(zeile)}</fieldset>}
      {gleich.length > 0 && <fieldset className="kd-teil" data-kd-teil="gleich"><legend>Ganz gleich ({gleich.length}) {gleich.length > 1 && <button type="button" className="text-link" onClick={() => setzen(gleich.map((t) => t.eintragId), !alle)} data-kd-alle>{alle ? "keine auswählen" : "alle auswählen"}</button>}</legend>{gleich.map(zeile)}</fieldset>}
      {alt.length > 0 && <fieldset className="kd-teil" data-kd-teil="alt"><legend>Ältere ohne Kennzeichen ({alt.length})</legend><p>Nutzt du auch {andereApp} mit diesem Kalender, können sie von dort sein. Dann lass sie stehen.</p>{alt.map(zeile)}</fieldset>}
    </div>
    <div className="modal-actions"><button ref={nein} type="button" className="button secondary" onClick={zu} data-kd-abbrechen>Abbrechen</button><button type="button" className="button primary" {...sperrKnopf(n ? null : { grund: "Kreuze zuerst an, was weg soll." }, () => { if (los.current) return; los.current = true; entfernen(liste.filter((t) => an.has(t.eintragId))); })} data-kd-entfernen>{n} entfernen</button></div>
  </section></div>, document.body);
}
