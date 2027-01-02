import { Fragment } from "react";
import { VORGAENGE_NAME, VORGAENGE_ZUSATZ } from "../lib/vorgaenge-name";

/**
 * 2.28.169: der Ort „Vorgänge“ mit einem kleinen „aktuell“ dahinter – überall gleich (Seite, Pfad, Menü, Mappen, Suche, Hilfe). Auch als Schritt in einem Pfad
 * („Termine & Aufgaben › Vorgänge“). Jeder andere Text bleibt, wie er ist. EIN Element, damit ein Knopf mit Abstand zwischen seinen Teilen die Wörter nicht trennt.
 */
export function NameMitZusatz({ text }: { text: string }) {
  const teile = text.split(" › ");
  if (!teile.includes(VORGAENGE_NAME)) return <>{text}</>;
  return <span data-name-zusatz>{teile.map((t, i) => <Fragment key={i}>{i ? " › " : ""}{t}{t === VORGAENGE_NAME && <> <span className="name-zusatz">{VORGAENGE_ZUSATZ}</span></>}</Fragment>)}</span>;
}
