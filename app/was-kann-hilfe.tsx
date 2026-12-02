import { ListChecks, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { KastenReihe } from "./hilfe-bilder";

/**
 * Hilfe-Thema „Was kann die Familienakte?“ (Klaus 01.12.2026: „kurze Texte, anschaulich … einfach nur was sie kann“; „in Hilfe einbauen“).
 * Die Seite liegt als eigene Datei unter public/hilfe/ (Quelle docs/vorschau/was-kann-die-familienakte.html, ohne Schriften aus dem Netz)
 * und öffnet sich im selben Vollbild-Rahmen wie Discovery und die Verbund-Karte. Schließen, Esc und Android-Zurück schließen ihn.
 */
export const WAS_KANN_ADRESSE = "hilfe/was-kann-die-familienakte.html";

export function WasKannHilfe() {
  const [offen, setOffen] = useState(false);
  return <details data-was-kann-hilfe className="wo-liegt-was">
    <summary><ListChecks/> Was kann die Familienakte?</summary>
    <div>
      <p>Alles auf einen Blick: ohne KI, mit KI durch die Maske, mit KI offen, mit anderen Apps.</p>
      <KastenReihe label="Die vier Äste" knoten={[{ titel: "Ohne KI", unter: "auf dem Gerät" }, { titel: "KI mit Maske", unter: "Namen verdeckt", art: "hervor" }, { titel: "KI offen", unter: "nur wenn du willst" }, { titel: "Andere Apps", unter: "Pro-Tresor" }]}/>
      <button type="button" className="button primary" data-was-kann-oeffnen onClick={() => setOffen(true)}><ListChecks size={16}/> Übersicht öffnen</button>
    </div>
    {offen && <WasKannRahmen onClose={() => setOffen(false)}/>}
  </details>;
}

function WasKannRahmen({ onClose }: { onClose: () => void }) {
  const knopf = useRef<HTMLButtonElement>(null);
  const [src] = useState(() => new URL(WAS_KANN_ADRESSE, document.baseURI).href);
  useEffect(() => {
    knopf.current?.focus();
    const taste = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    const zurueck = (event: Event) => { event.preventDefault(); onClose(); };
    window.addEventListener("keydown", taste);
    window.addEventListener("familienakte:zurueck", zurueck);
    const vorher = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", taste); window.removeEventListener("familienakte:zurueck", zurueck); document.body.style.overflow = vorher; };
  }, [onClose]);
  return createPortal(<div className="pro-verbund-rahmen" data-was-kann-rahmen role="dialog" aria-modal="true" aria-label="Was kann die Familienakte?">
    <div className="pro-verbund-kopf">
      <strong>Was kann die Familienakte?</strong>
      <button ref={knopf} type="button" className="button secondary" data-was-kann-schliessen onClick={onClose} aria-label="Übersicht schließen"><X size={16}/> Schließen</button>
    </div>
    <iframe src={src} title="Was kann die Familienakte?" data-was-kann-frame/>
  </div>, document.body);
}
