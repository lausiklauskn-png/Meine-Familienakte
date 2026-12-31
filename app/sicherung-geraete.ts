"use client";
/** Verbindet Sicherung und Briefe-Abgleich (2.28.159): sagt den anderen Geräten, wann hier zuletzt vollständig auf den gewählten Speicher gesichert wurde, und liest, was sie sagten. */
import { useEffect, useState } from "react";
import { dortGesichert, type Dort } from "../lib/sicherung-geraete";
import { demoActive } from "../lib/demo-workspace";
import { DORT_NEU, dortStandLesen, sicherungszeitAus } from "./server-abgleich";
import { zweiterOrtLesen } from "./zweiter-ort";

// Nur der gewählte Speicher zählt (`letzteGelungen`), nie die Kopie auf dem Gerät selbst: mit dem Gerät wäre auch sie weg.
sicherungszeitAus(async () => { const l = (await zweiterOrtLesen())?.letzteGelungen; return l?.ok && !l.fehlen ? l.zeit : null; });
/** Hat ein anderes, abgeglichenes Gerät frisch gesichert? */
export const dortJetzt = (): Dort | null => demoActive() || (globalThis as { __dortAlt?: boolean }).__dortAlt ? null : dortGesichert(dortStandLesen());
export function useDort(): Dort | null {
  const [d, setD] = useState(dortJetzt); useEffect(() => { const h = () => setD(dortJetzt()); window.addEventListener(DORT_NEU, h); return () => window.removeEventListener(DORT_NEU, h); }, []); return d;
}
