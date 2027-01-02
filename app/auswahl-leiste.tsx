import { useState, type ReactNode } from "react";
import { MehrMenue, useSchmal } from "./aktions-leiste";
import { sperrKnopf, type Sperre } from "./gesperrt";
import { InfoPopover } from "./ui-controls";

/**
 * Eine Auswahl für alle Listen mit mehreren Einträgen (2.28.39, Punkt 6): „Alle“ oder einzeln anhaken, darunter dieselbe
 * Aktionsleiste. Eingang, Bibliothek und Fristenliste verwenden diese eine Komponente, damit Auswahl überall gleich aussieht.
 */
export type AuswahlAktion = {
  key: string;
  label: ReactNode;
  onClick: () => void;
  /** Hauptaktion (blau) – höchstens eine je Leiste. */
  haupt?: boolean;
  /** Entfernt etwas (rot umrandet); die Rückfrage stellt der Aufrufer. */
  gefahr?: boolean;
  disabled?: boolean;
  /** Gesperrt mit Grund und offenem Schritt (Regel „Zustände“): der Knopf bleibt antippbar und führt dorthin. */
  sperre?: Sperre | null | false;
  title?: string;
  /** Steht direkt neben der Zahl (z. B. „✦ Mit KI bearbeiten (n)“). */
  vorn?: boolean;
  /** Kürzere Beschriftung am Handy (z. B. „✦ KI (n)“). */
  kurz?: ReactNode;
  /** Name des Knopfs am Handy, wenn `kurz` nur ein Zeichen mit Zahl ist (z. B. „✓ 2“ → „Ablegen (2)“): aria-label und title. */
  kurzName?: string;
  /** data-Attribute für Proben und Wegemessung (bleiben am Knopf, auch im Menü „⋯“). */
  data?: Record<string, string>;
};

/** 2.28.123 (Klaus 17.12.2026: „mühsam, jeden einzelnen anzuwählen … neben Alle 20, 30, 50“): die ersten n mit einem Tipp. */
export const AUSWAHL_STUFEN = [20, 30, 50] as const;

export function AuswahlLeiste({ name, gesamt, gewaehlt, onAlle, onErste, aktionen, hinweis, zusatz, alleWort, eng, children }: {
  /** Wofür die Auswahl gilt, z. B. „Eingänge“ – steht im Namen des Kästchens „Alle“. */
  name: string;
  /** Wie viele Einträge auswählbar sind. */
  gesamt: number;
  /** Wie viele davon gerade angehakt sind. */
  gewaehlt: number;
  /** true: alle anhaken, false: Auswahl aufheben. */
  onAlle: (alle: boolean) => void;
  /** Die ersten n der Liste (in der gezeigten Reihenfolge) anhaken, alle übrigen ab – Knöpfe „20“, „30“, „50“ neben „Alle“,
   *  nur die Stufen unter der Gesamtzahl. Ohne diesen Rückruf keine Knöpfe. */
  onErste?: (n: number) => void;
  aktionen: AuswahlAktion[];
  /** Erklärung zur Auswahl – steht hinter ⓘ in derselben Zeile (z. B. „Unsichere bleiben abgewählt“). */
  hinweis?: string;
  /** Kleiner Symbolknopf ganz rechts in derselben Zeile (z. B. „Zeilen zuklappen“) – auch ohne Auswahl sichtbar. */
  zusatz?: ReactNode;
  /** 2.28.169: Wort am Haken, solange nichts gewählt ist (z. B. „Alle anhaken“); danach wie überall „Alle“, damit die Knöpfe daneben Platz haben. */
  alleWort?: string;
  /** 2.28.169: die Leiste steht in einer schmalen Spalte – Seltenes unter „⋯“ wie am Handy, auch wenn das Fenster breit ist. */
  eng?: boolean;
  /** Platz für eine Meldung an derselben Stelle (z. B. „Gespeichert ✓“). */
  children?: ReactNode;
}) {
  // Hooks immer zuerst: hinter dem frühen return räumte React sie beim Wechsel auf 0 nicht auf (je Runde blieb ein Zuhörer hängen).
  const schmal = useSchmal() || !!eng;
  const [erklaert, setErklaert] = useState(false);
  if (!gesamt) return null;
  const alle = gewaehlt > 0 && gewaehlt === gesamt;
  // Feste Regel „Alle-Haken“ (Klaus 14.12.2026 über HS2): EIN Haken oben an der Liste wie im Mail-Programm – Tipp = alle an, noch einmal =
  // alle aus; bei Teilauswahl Zwischenzustand (Strich, aria-checked „mixed“), der nächste Tipp wählt alle. Daneben „n gewählt“ und direkt
  // die Aktion mit `vorn` („✦ Mit KI bearbeiten (n)“).
  const stand = alle ? "true" : gewaehlt > 0 ? "mixed" : "false";
  const knopf = (a: AuswahlAktion) => <button key={a.key} type="button" className={`button ${a.haupt ? "primary" : "secondary"}${a.gefahr ? " gefahr" : ""}`} disabled={a.disabled} aria-label={schmal && a.kurzName ? a.kurzName : undefined} {...sperrKnopf(a.sperre, a.onClick, schmal && a.kurzName ? a.kurzName : a.title)} data-auswahl-aktion={a.key} {...a.data}>{schmal && a.kurz ? a.kurz : a.label}</button>;
  const rest = aktionen.filter((a) => !a.vorn && !a.haupt);
  // HS2 14.12.2026 (Foto 360 px): keine Karte mit drei Zeilen – EINE Zeile: [☑ Alle (n)] [✦ KI (n)] [Hauptaktion] [⋯]. „Auswahl aufheben“
  // entfällt: das macht der Haken selbst. Am Handy steht alles Seltene unter „⋯ Mehr“, die Erklärung hinter ⓘ.
  return <div className={`auswahl-leiste${gewaehlt ? " aktiv" : ""}`} data-auswahl-leiste={name} role="group" aria-label={`Auswahl ${name}`}>
    <label className="auswahl-alle">
      <input type="checkbox" checked={alle} aria-checked={stand} ref={(el) => { if (el) el.indeterminate = gewaehlt > 0 && !alle; }} onChange={() => onAlle(!alle)} data-auswahl-alle={stand} aria-label={alle ? `Auswahl der ${name} aufheben` : `Alle ${name} auswählen`}/>
      <span>{!gewaehlt && alleWort || "Alle"}</span>
    </label>
    {onErste && AUSWAHL_STUFEN.some((n) => n < gesamt) && <span className="auswahl-stufen" role="group" aria-label={`Die ersten ${name} auswählen`}>
      {AUSWAHL_STUFEN.filter((n) => n < gesamt).map((n) => <button key={n} type="button" className={`button secondary auswahl-stufe${gewaehlt === n ? " aktiv" : ""}`} aria-pressed={gewaehlt === n}
        onClick={() => onErste(n)} title={`Die ersten ${n} auswählen`} aria-label={`Die ersten ${n} ${name} auswählen`} data-auswahl-erste={n}>{n}</button>)}
    </span>}
    <strong className="auswahl-zahl" data-auswahl-zahl={gewaehlt}>{gewaehlt ? <>({gewaehlt}<span className="nur-breit"> gewählt</span>)</> : `${gesamt} ${name}`}</strong>
    {gewaehlt > 0 && <span className="auswahl-aktionen">
      {aktionen.filter((a) => a.vorn).map(knopf)}
      {aktionen.filter((a) => !a.vorn && a.haupt).map(knopf)}
      {/* Am Handy steht die Erklärung im Menü („Was passiert hier?“) – so bleibt es EINE Reihe; ab 601 px als ⓘ. */}
      {schmal ? (rest.length > 0 || hinweis) && <MehrMenue aktionen={[...rest.map((a) => ({ id: a.key, text: a.label, onClick: a.onClick, disabled: a.disabled, gefahr: a.gefahr, titel: a.title, data: { "data-auswahl-aktion": a.key, ...a.data } })),
        ...(hinweis ? [{ id: "erklaeren", text: "Was passiert hier?", onClick: () => setErklaert((x) => !x), data: { "data-auswahl-erklaeren": "" } }] : [])]}/> : rest.map(knopf)}
      {!schmal && hinweis && <InfoPopover label={`Auswahl ${name} erklären`} text={hinweis}/>}
    </span>}
    {zusatz && <span className="auswahl-zusatz">{zusatz}</span>}
    {schmal && erklaert && gewaehlt > 0 && hinweis && <small className="auswahl-hinweis" role="note" data-auswahl-hinweis>{hinweis}</small>}
    {children}
  </div>;
}

/** Kästchen am Anfang einer Zeile; gleich groß in jeder Liste. */
export function AuswahlKaestchen({ an, onWechsel, titel, disabled, ...rest }: { an: boolean; onWechsel: () => void; titel: string; disabled?: boolean } & Record<`data-${string}`, string | boolean | undefined>) {
  return <label className="auswahl-kaestchen" title={`„${titel}“ auswählen`}>
    <input type="checkbox" checked={an} disabled={disabled} onChange={onWechsel} aria-label={`„${titel}“ auswählen`} {...rest}/>
  </label>;
}
