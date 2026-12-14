/** Zusammenführen-Container (rechts neben dem PDF-Leser, am Handy darunter): Seiten oder ganze PDFs hineinziehen (Maus; Finger: lange
 *  drücken) oder mit ＋ dazulegen, umsortieren (ziehen oder ↑/↓), entfernen, ansehen, „Als ein PDF zusammenführen“, teilen.
 *  Hält keinen eigenen Zustand außer der Anzeige – die Liste gehört dem Werkzeug (stapel-pruefen.tsx) und reist im gemerkten Stand mit. */
import { ArrowDown, ArrowUp, Eye, GripVertical, Plus, Share2, Trash2, X } from "lucide-react";
import "./zusammen.css";
import type { ZfEintrag } from "./kern/zusammen.ts";
import { ziehenAnfangen, ziehtGerade, zielVor } from "./ziehen";

export type ZfQuelle = { qKey: string; name: string; seiten: number };
/** Was hineingezogen wird: eine Seite, ein ganzes PDF oder ein Eintrag (umsortieren). */
export type ZfZug = { art: "seite"; qKey: string; seite: number } | { art: "pdf"; qKey: string } | { art: "eintrag"; id: string };

export function ZusammenContainer({ eintraege, bild, quellen, onAblegen, onVerschieben, onEntfernen, onAnsehen, onZusammenfuehren, onSchliessen, onTeilen, arbeit, ergebnis }: {
  eintraege: ZfEintrag[];
  /** Vorschaubild einer Seite (wenn schon gelesen) */
  bild: (e: ZfEintrag) => string | undefined;
  /** Gewählte Stapel, die sich ganz hineinziehen lassen */
  quellen: ZfQuelle[];
  onAblegen: (zug: ZfZug, vorId: string | null) => void;
  onVerschieben: (id: string, vorId: string | null) => void;
  onEntfernen: (id: string) => void;
  onAnsehen: (e: ZfEintrag) => void;
  onZusammenfuehren: () => void;
  onSchliessen: () => void;
  onTeilen?: () => void;
  arbeit: boolean;
  /** Zuletzt zusammengeführt (Name) – „Teilen“ gilt dieser Datei */
  ergebnis: string | null;
}) {
  const umsortieren = (e: React.PointerEvent, z: ZfEintrag) => ziehenAnfangen(e, `Seite ${z.seite + 1} · ${z.name}`, (ziel, unter, _x, y) => {
    if (ziel?.dataset.zfZiel === "container") onVerschieben(z.id, zielVor(unter, y));
  });
  const pdfZiehen = (e: React.PointerEvent, q: ZfQuelle) => ziehenAnfangen(e, `${q.name} (${q.seiten} S.)`, (ziel, unter, _x, y) => {
    if (ziel?.dataset.zfZiel === "container") onAblegen({ art: "pdf", qKey: q.qKey }, zielVor(unter, y));
  });
  const nach = (i: number, um: number) => { const z = eintraege[i]; const j = i + um; if (!z || j < 0 || j >= eintraege.length) return; onVerschieben(z.id, um < 0 ? eintraege[j].id : eintraege[j + 1]?.id || null); };
  return <aside className="zf-container" data-zf-ziel="container" aria-label="Zusammenführen" data-zf-container={eintraege.length}>
    <div className="zf-kopf"><b>Zusammenführen</b><span className="zf-zahl">{eintraege.length} {eintraege.length === 1 ? "Seite" : "Seiten"}</span>
      <button type="button" className="icon-button zf-zu" onClick={onSchliessen} aria-label="Zusammenführen schließen" data-zf-schliessen><X size={16}/></button></div>
    {quellen.length > 0 && <ul className="zf-quellen" aria-label="Ganze PDFs">{quellen.map((q) => <li key={q.qKey}>
      <span className="zf-griff" onPointerDown={(e) => pdfZiehen(e, q)} title="Ziehen: ganzes PDF hinein (Finger: lange drücken)" data-zf-pdf-griff={q.qKey}><GripVertical size={14} aria-hidden="true"/></span>
      <span className="zf-name" title={q.name}>{q.name}</span>
      <button type="button" className="zf-klein" onClick={() => !ziehtGerade() && onAblegen({ art: "pdf", qKey: q.qKey }, null)} aria-label={`${q.name} ganz dazulegen`} data-zf-pdf-dazu={q.qKey}><Plus size={14} aria-hidden="true"/>PDF</button>
    </li>)}</ul>}
    {!eintraege.length ? <p className="zf-leer" data-zf-leer>Seiten hierher ziehen oder an der Seite ＋ tippen.</p>
      : <ol className="zf-liste">{eintraege.map((z, i) => { const b = bild(z);
        return <li key={z.id} data-zf-id={z.id} data-zf-eintrag={`${z.qKey}#${z.seite}`}>
          <span className="zf-griff" onPointerDown={(e) => umsortieren(e, z)} title="Ziehen: umsortieren (Finger: lange drücken)" data-zf-griff={i + 1}><GripVertical size={14} aria-hidden="true"/></span>
          <button type="button" className="zf-bild" onClick={() => !ziehtGerade() && onAnsehen(z)} aria-label={`Seite ${z.seite + 1} aus ${z.name} ansehen`} data-zf-ansehen={i + 1}>{b ? <img src={b} alt=""/> : <Eye size={16} aria-hidden="true"/>}</button>
          <span className="zf-name" title={`${z.name} · Seite ${z.seite + 1}`}><b>{i + 1}.</b> S. {z.seite + 1} · {z.name}</span>
          <span className="zf-knoepfe">
            <button type="button" className="zf-klein" disabled={i === 0} onClick={() => nach(i, -1)} aria-label="nach oben" data-zf-hoch={i + 1}><ArrowUp size={14}/></button>
            <button type="button" className="zf-klein" disabled={i === eintraege.length - 1} onClick={() => nach(i, 1)} aria-label="nach unten" data-zf-runter={i + 1}><ArrowDown size={14}/></button>
            <button type="button" className="zf-klein" onClick={() => onEntfernen(z.id)} aria-label="aus dem Container nehmen" data-zf-weg={i + 1}><Trash2 size={14}/></button>
          </span>
        </li>; })}</ol>}
    <div className="zf-fuss">
      <button type="button" className="button primary klein" disabled={!eintraege.length || arbeit} onClick={onZusammenfuehren} title="Als ein PDF zusammenführen" data-zf-los>Zusammenführen</button>
      {ergebnis && <p className="zf-ergebnis" data-zf-ergebnis={ergebnis}><span className="zf-name" title={ergebnis}>✓ {ergebnis}</span>
        {onTeilen && <button type="button" className="text-link" onClick={onTeilen} data-zf-teilen><Share2 size={14} aria-hidden="true"/>Teilen</button>}</p>}
    </div>
  </aside>;
}
