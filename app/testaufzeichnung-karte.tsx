"use client";
// 2.28.144 „Testaufzeichnung“: Karte in den Einstellungen und in der Hilfe, roter Punkt während der Aufzeichnung, kleiner Knopf auf der leeren Startseite.
import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Circle, Eye, EyeOff, Hand, Share2, Square, Trash2 } from "lucide-react";
import { TESTAUFZEICHNUNG_DA } from "../lib/testaufzeichnung";
import { askConfirm, askPrompt } from "./page-dialogs";
import { dateiTeilen, teilenText } from "./teilen";
import { testAbonnieren, testAnhalten, testBericht, testBild, testHaengeIch, testLoeschen, testStarten } from "./testaufzeichnung";
import { InfoPopover } from "./ui-controls";

const HILFE = "Zeichnet auf, wo du tippst, damit wir sehen, wo man stockt.\n• Dabei: Zeit, Seite, Knopf, Stelle des Tipps, Pausen, Fehlermeldungen der App.\n• Nie dabei: Namen, Titel, Beträge, Dateinamen, Passwörter, getippter Text, Bilder. Dort steht „(Inhalt)“.\n• Nur dein Satz bei „Hier hänge ich“ geht mit.\n• Bleibt auf diesem Gerät, bis du „Teilen“ tippst. Endet nach 60 Minuten von selbst.";
const useTest = () => useSyncExternalStore(testAbonnieren, testBild, testBild);
const datum = () => { const d = new Date(), z = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}`; };

export function TestaufzeichnungKarte({ fassung }: { fassung: string }) {
  const t = useTest(), [text, setText] = useState<string | null>(null), [meldung, setMeldung] = useState("");
  if (!TESTAUFZEICHNUNG_DA) return null;
  const teilen = async () => { const name = `Testaufzeichnung-Familienakte-${datum()}.txt`; try { const r = await dateiTeilen(new File([testBericht()], name, { type: "text/plain" })); setMeldung(r === "abgebrochen" ? "" : teilenText(r, name)); } catch { setMeldung("Teilen ging nicht. Über „Ansehen“ kannst du den Text kopieren."); } };
  return <div className="lernbericht" data-testaufzeichnung>
    <div className="lernbericht-kopf">
      {t.laeuft ? <button type="button" className="button secondary" onClick={() => testAnhalten()} data-test-anhalten><Square size={16} aria-hidden="true"/>Aufzeichnung anhalten</button>
        : <button type="button" className="button secondary" data-test-starten onClick={() => { void (async () => { if (t.da && !await askConfirm("Neue Aufzeichnung starten?\nDie vorhandene wird dabei gelöscht.")) return; testLoeschen(); setText(null); setMeldung(""); await testStarten(fassung); })(); }}><Circle size={16} aria-hidden="true"/>Test aufzeichnen</button>}
      <InfoPopover label="Testaufzeichnung erklären" text={HILFE}/>
    </div>
    {t.da && <div className="button-row">
      <button type="button" className="button secondary" onClick={() => setText(text === null ? testBericht() : null)} data-test-ansehen>{text === null ? <><Eye size={16} aria-hidden="true"/>Ansehen</> : <><EyeOff size={16} aria-hidden="true"/>Zuklappen</>}</button>
      <button type="button" className="button secondary" onClick={() => void teilen()} data-test-teilen><Share2 size={16} aria-hidden="true"/>Teilen</button>
      <button type="button" className="button secondary" onClick={() => { void (async () => { if (await askConfirm("Aufzeichnung löschen?")) { testLoeschen(); setText(null); setMeldung("Gelöscht."); } })(); }} data-test-loeschen><Trash2 size={16} aria-hidden="true"/>Löschen</button>
    </div>}
    {text !== null && <pre className="lernbericht-text" data-test-text>{text}</pre>}
    {meldung && <small role="status" data-test-meldung>{meldung}</small>}
  </div>;
}
/** Solange aufgezeichnet wird, auf jeder Seite sichtbar – über der Systemleiste, links unten, wo kein anderer Knopf sitzt. */
export function TestaufzeichnungPunkt() {
  const t = useTest(); if (!t.laeuft) return null;
  return createPortal(<div className="test-punkt" role="group" aria-label="Testaufzeichnung läuft" data-testaufzeichnung-punkt>
    <i aria-hidden="true"/><span>Test läuft</span>
    <button type="button" className="button secondary" data-test-haenge onClick={() => { void askPrompt("Wo hängst du?\nEin kurzer Satz reicht. Bitte keine Namen – dieser Satz steht so in der Aufzeichnung.").then((s) => { if (s !== null) testHaengeIch(s); }); }}><Hand size={16} aria-hidden="true"/>Hier hänge ich</button>
    <button type="button" className="button secondary" data-test-punkt-anhalten onClick={() => testAnhalten()}><Square size={16} aria-hidden="true"/>Anhalten</button>
  </div>, document.body);
}
export function TestStartKnopf({ fassung }: { fassung: string }) {
  const t = useTest(); if (!TESTAUFZEICHNUNG_DA || t.laeuft) return null;
  return <p className="test-start ui-heading-help"><button type="button" className="text-button" data-test-start-klein onClick={() => void testStarten(fassung)}>Test aufzeichnen</button><InfoPopover label="Testaufzeichnung erklären" text={HILFE}/></p>;
}
