"use client";
/** „Du kannst das Gerät weglegen“ bei langer Arbeit (2.28.158). Schränkt Android die App im Hintergrund ein, stimmt der Satz nicht: dann steht hier ruhig, was hilft, mit einem Knopf dorthin. */
import { useEffect, useState } from "react";
import { arbeitDienst } from "./arbeit-dienst";

export function Weglegen() {
  const [eng, setEng] = useState(false);
  useEffect(() => { let lebt = true; const sehen = () => { if (document.visibilityState === "visible") void arbeitDienst.eingeschraenkt().then((x) => { if (lebt) setEng(x); }); }; sehen(); document.addEventListener("visibilitychange", sehen); return () => { lebt = false; document.removeEventListener("visibilitychange", sehen); }; }, []);
  if (!arbeitDienst.moeglich()) return null;
  return eng ? <span data-weglegen="eng">Android bremst die App, wenn der Bildschirm aus ist. <button type="button" className="text-button" onClick={() => void arbeitDienst.akkuOeffnen()} data-akku-oeffnen>Akku › „Nicht eingeschränkt“ wählen</button></span> : <span data-weglegen="frei">Du kannst das Gerät weglegen. In der Mitteilung siehst du, wie viel noch fehlt.</span>;
}
