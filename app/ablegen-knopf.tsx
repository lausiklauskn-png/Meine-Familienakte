import { useEffect, useRef, useState } from "react";
import { Camera, FileText, FolderOpen, FolderSearch, Import } from "lucide-react";
import type { DocumentIntakeSource } from "@/lib/document-intake";
import { useActivity } from "./ui-activity";
import { eingabeLesen } from "../stapel-werkzeug/ordner-waehlen";
import { istAbbruch, ordnerHolen, ordnerNativDa } from "./ordner-quelle";

/**
 * Ein Einstieg zum Ablegen (2.28.39, Klaus 08.11.2026, Vorschau neugestaltung-2.28.39 Punkt 2): Knopf „Ablegen“ im Kopf
 * (offenes Fach mit Pfeil nach unten) klappt eine Auswahl auf – 📷 Fotografieren · 📄 Dateien wählen · 📁 Ordner. Alle drei
 * enden in demselben Eingang mit Prüfliste; abgelegt wird erst nach Bestätigung dort.
 */
export const ABLEGEN_OEFFNEN = "familienakte:ablegen-oeffnen";
export type AblegenWahl = "foto" | "dateien" | "ordner";
const QUELLE: Record<AblegenWahl, DocumentIntakeSource> = { foto: "camera-scan", dateien: "file-picker", ordner: "local-inbox" };

export function AblegenKnopf({ onDateien, onStapel, onOrganizer }: { onDateien: (files: File[], quelle: DocumentIntakeSource, wahl: AblegenWahl) => void; onStapel?: (files: File[]) => void; onOrganizer?: () => void }) {
  const [offen, setOffen] = useState(false);
  // „Fotografieren“ fragt zuerst: eine Seite oder mehrere (Stapel) – S3 der Vereinfachung, 07.12.2026.
  const [fotoFrage, setFotoFrage] = useState(false);
  const stapel = useRef<HTMLInputElement>(null);
  const rahmen = useRef<HTMLSpanElement>(null);
  const foto = useRef<HTMLInputElement>(null);
  const dateien = useRef<HTMLInputElement>(null);
  const ordner = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Ordnerwahl: Chrome/Edge (und Android-Chrome mit Dateiauswahl) kennen das Attribut nur ohne React-Typ.
    ordner.current?.setAttribute("webkitdirectory", "");
    ordner.current?.setAttribute("directory", "");
  }, []);
  // „So fängst du an“ › „Erstes Dokument ablegen“ öffnet diese Auswahl (zeigt, wo der Knopf sitzt).
  useEffect(() => {
    const auf = () => { window.scrollTo({ top: 0 }); setFotoFrage(false); setOffen(true); };
    window.addEventListener(ABLEGEN_OEFFNEN, auf);
    return () => window.removeEventListener(ABLEGEN_OEFFNEN, auf);
  }, []);
  useEffect(() => {
    if (!offen) return;
    const weg = (event: Event) => { if (!rahmen.current?.contains(event.target as Node)) setOffen(false); };
    const taste = (event: KeyboardEvent) => { if (event.key === "Escape") setOffen(false); };
    document.addEventListener("pointerdown", weg); document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("pointerdown", weg); document.removeEventListener("keydown", taste); };
  }, [offen]);
  const gewaehlt = (wahl: AblegenWahl) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const liste = Array.from(event.target.files || []).filter((f) => f.size > 0 && !f.name.startsWith("."));
    event.target.value = "";
    setOffen(false); setFotoFrage(false);
    if (liste.length) onDateien(liste, QUELLE[wahl], wahl);
  };
  const ordnerGewaehlt = (event: React.ChangeEvent<HTMLInputElement>) => {
    const r = eingabeLesen(event.target.files || []);
    event.target.value = "";
    setOffen(false); setFotoFrage(false);
    const liste = r.dateien.map((d) => d.datei).filter((f) => f.size > 0);
    if (liste.length) onDateien(liste, QUELLE.ordner, "ordner");
  };
  const stapelGewaehlt = (event: React.ChangeEvent<HTMLInputElement>) => {
    const liste = Array.from(event.target.files || []).filter((f) => f.size > 0 && !f.name.startsWith("."));
    event.target.value = "";
    setOffen(false); setFotoFrage(false);
    if (!liste.length) return;
    if (onStapel) onStapel(liste); else onDateien(liste, QUELLE.foto, "foto");
  };
  const waehlen = (ref: React.RefObject<HTMLInputElement | null>) => () => ref.current?.click();
  const melden = useActivity();
  // Paket 119 Punkt 1 (Klaus am Tablet): „Ordner“ ist in der App eine echte Ordnerwahl samt Unterordnern (Baustein ordnerWaehlen),
  // nicht die Dateiauswahl. Im Browser die Ordnerwahl des Browsers (webkitdirectory), gelesen über denselben Baustein.
  const ordnerKlick = () => {
    if (!ordnerNativDa()) { ordner.current?.click(); return; }
    setOffen(false); setFotoFrage(false);
    void ordnerHolen("Ordner wählen – alle Dateien darin (auch in Unterordnern) kommen in den Eingang").then((r) => {
      const liste = r.dateien.map((d) => d.datei).filter((f) => f.size > 0);
      if (liste.length) onDateien(liste, QUELLE.ordner, "ordner");
      else melden({ kind: "info", text: `Im Ordner „${r.name}“ liegt keine Datei.` });
    }, (e) => { if (!istAbbruch(e)) melden({ kind: "error", text: e instanceof Error ? e.message : "Der Ordner ließ sich nicht lesen." }); });
  };
  return <span className="ablegen-knopf" ref={rahmen}>
    <button type="button" className="icon-button ablegen-knopf-schalter" onClick={() => setOffen((x) => !x)} aria-haspopup="menu" aria-expanded={offen}
      title="Ablegen: fotografieren, Dateien oder Ordner wählen" aria-label="Ablegen" data-ablegen-knopf><Import size={18}/><span className="kopf-wort" aria-hidden="true">Ablegen</span></button>
    {offen && <div className="ablegen-auswahl" role="menu" aria-label="Ablegen" data-ablegen-auswahl>
      <button type="button" role="menuitem" onClick={() => setFotoFrage((x) => !x)} aria-expanded={fotoFrage} data-ablegen="foto"><Camera size={18}/><span><strong>Fotografieren</strong><small>Kamera öffnen</small></span></button>
      {fotoFrage && <div className="ablegen-foto-frage" role="group" aria-label="Wie viele Seiten?" data-ablegen-foto-frage>
        <button type="button" role="menuitem" onClick={waehlen(foto)} data-ablegen="foto-eine"><span><strong>Eine Seite</strong><small>ein Foto, gleich im Eingang</small></span></button>
        <button type="button" role="menuitem" onClick={waehlen(stapel)} data-ablegen="foto-stapel"><span><strong>Mehrere Seiten (Stapel)</strong><small>Blätter gerade ziehen, dann in den Datei-Organizer</small></span></button>
      </div>}
      <button type="button" role="menuitem" onClick={waehlen(dateien)} data-ablegen="dateien"><FileText size={18}/><span><strong>Dateien wählen</strong><small>PDF, Fotos, Word, E-Mails</small></span></button>
      <button type="button" role="menuitem" onClick={ordnerKlick} data-ablegen="ordner"><FolderOpen size={18}/><span><strong>Ordner</strong><small>alle Dateien eines Ordners</small></span></button>
      {onOrganizer && <button type="button" role="menuitem" onClick={() => { setOffen(false); setFotoFrage(false); onOrganizer(); }} data-ablegen="organizer"><FolderSearch size={18}/><span><strong>Datei-Organizer</strong><small>ganzen Ordner sortieren, Stapel trennen</small></span></button>}
      <p className="ablegen-auswahl-ziel">Alles landet im Eingang zur Prüfung.</p>
    </div>}
    <input ref={foto} type="file" accept="image/*" capture="environment" multiple hidden onChange={gewaehlt("foto")} data-ablegen-eingabe="foto"/>
    <input ref={stapel} type="file" accept="image/*" capture="environment" multiple hidden onChange={stapelGewaehlt} data-ablegen-eingabe="stapel"/>
    <input ref={dateien} type="file" multiple hidden onChange={gewaehlt("dateien")} data-ablegen-eingabe="dateien"/>
    <input ref={ordner} type="file" multiple hidden onChange={ordnerGewaehlt} data-ablegen-eingabe="ordner"/>
  </span>;
}
