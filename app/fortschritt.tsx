"use client";
// B7 (HS2 10.12.2026): EIN Baustein für Fortschritt in der ganzen Akte. Regel (gilt für alle Apps, steht in CLAUDE.md):
// je Vorgang genau ein benannter Balken am Ort des Vorgangs, kein bloßes Drehen, nie zwei übereinander; Hintergrund-Vorgänge als
// je eine benannte Zeile oben in der Hülle (`HintergrundZeilen`, Speicher `lib/hintergrund.ts`).
import { Aktiv } from "../stapel-werkzeug/aktiv.tsx";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { anteil, VORGANG_ZIEL, vorgaenge, vorgaengeAbonnieren, vorgaengeAnbinden, vorgangEnde, type Vorgang } from "../lib/hintergrund";

/** Benannter Balken. Ohne `gesamt` läuft ein Streifen (unbestimmt) – nie nur ein drehendes Zeichen. */
export function Fortschritt({ name, n, gesamt, text, ...rest }: { name: string; n?: number; gesamt?: number; text?: string } & Record<`data-${string}`, string | undefined>) {
  const a = anteil({ n, gesamt });
  const prozent = a === null ? undefined : Math.round(a * 100);
  // <span>: darf auch in einem Absatz stehen (z. B. Umzug in den Tresor)
  return <span className={`fa-fortschritt${a === null ? " unbestimmt" : ""}`} role="progressbar" aria-label={name}
    aria-valuemin={0} aria-valuemax={100} {...(prozent === undefined ? {} : { "aria-valuenow": prozent })} aria-valuetext={`${name}${text ? `: ${text}` : ""}${gesamt ? ` – ${Math.min(n || 0, gesamt)} von ${gesamt}` : ""}`}
    data-fortschritt={name} {...rest}>
    {/* 2.28.121 C Punkt 13 (HS2): die Punktschlange des Stapel-Pakets UNVERÄNDERT in jeder Fortschrittszeile */}
    <span className="fa-fortschritt-zeile"><Aktiv art="lesen"/><strong className="fa-fortschritt-name">{name}</strong>
      {(text || gesamt) && <span className="fa-fortschritt-stand">{text}{text && gesamt ? " · " : ""}{gesamt ? `${Math.min(n || 0, gesamt)} von ${gesamt}` : ""}</span>}</span>
    <span className="fa-fortschritt-balken" aria-hidden="true"><i style={a === null ? undefined : { width: `${prozent}%` }}/></span>
  </span>;
}

/** Oben in der Hülle: je Hintergrund-Vorgang eine benannte Zeile. */
export function HintergrundZeilen() {
  const [liste, setListe] = useState<Vorgang[]>(() => vorgaenge());
  useEffect(() => { const ab = vorgaengeAbonnieren((l) => setListe([...l])); setListe([...vorgaenge()]); return ab; }, []);
  useEffect(() => vorgaengeAnbinden(window), []);
  if (!liste.length) return null;
  return <section className="hintergrund-zeilen" aria-label="Läuft im Hintergrund" data-hintergrund-zeilen>
    {liste.map((v) => v.fertig
      ? <p key={v.id} className="hintergrund-fertig" role="status" data-hintergrund-vorgang={v.id} data-hintergrund-fertig>
          <span className="hintergrund-fertig-text"><b>{v.name}:</b> {v.text}</span>
          {v.link && <button type="button" className="text-link" onClick={() => { window.dispatchEvent(new CustomEvent(VORGANG_ZIEL, { detail: { id: v.id, ziel: v.link!.ziel } })); vorgangEnde(v.id); }} data-hintergrund-link={v.link.ziel}>{v.link.text}</button>}
          <button type="button" className="icon-button symbol-handy" onClick={() => vorgangEnde(v.id)} aria-label="Meldung schließen" title="Meldung schließen" data-hintergrund-weg><X size={16} aria-hidden="true"/></button>
        </p>
      : <Fortschritt key={v.id} name={v.name} n={v.n} gesamt={v.gesamt} text={v.text} data-hintergrund-vorgang={v.id}/>)}
  </section>;
}
