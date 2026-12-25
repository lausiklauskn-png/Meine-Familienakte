"use client";
// 2.28.144: Namen der Datenträger aus der App-Hülle, für alle Orte in der Akte (Regel in lib/datentraeger.ts). Einmal geladen und gemerkt; die Hülle merkt sich auch Namen
// gerade nicht eingesteckter Datenträger („Extreme SSD“ bleibt „Extreme SSD“).
import { useSyncExternalStore } from "react";
import { HardDrive, MemoryStick, Tablet, Usb } from "lucide-react";
import { bekannteNamen, namenMerken, ortAnzeige, ortKlar, ortTeile, traegerArt, type TraegerNamen } from "../lib/datentraeger";
import { ordnerPlugin } from "./nativer-ordner";

let geladen = 0, laeuft: Promise<void> | null = null;
const hoerer = new Set<() => void>();
/** Liest die Namen neu (höchstens alle 5 s). Ältere Hüllen und der Browser kennen den Weg nicht – dann bleiben die Kennungen. */
export function datentraegerLaden(): Promise<void> {
  const p = ordnerPlugin() as (ReturnType<typeof ordnerPlugin> & { datentraeger?: () => Promise<{ namen?: Record<string, unknown> }> }) | null;
  if (!p || typeof p.datentraeger !== "function" || Date.now() - geladen < 5000) return laeuft || Promise.resolve();
  geladen = Date.now();
  laeuft = p.datentraeger().then((r) => {
    const neu = Object.fromEntries(Object.entries(r?.namen || {}).filter((e): e is [string, string] => typeof e[1] === "string" && !!e[1].trim()).map(([k, n]) => [k.toLowerCase(), n.trim()]));
    if (JSON.stringify(neu) !== JSON.stringify(bekannteNamen())) { namenMerken(neu); for (const h of hoerer) h(); }
  }).catch(() => undefined).finally(() => { laeuft = null; });
  return laeuft;
}
export const ortText = (ort: string | null | undefined, sonst = "", dazu = "") => { void datentraegerLaden(); return ortKlar(ort, sonst, dazu); };
/** Zeichnet neu, sobald die Namen da sind. */
export function useDatentraeger(): TraegerNamen {
  return useSyncExternalStore((h) => { hoerer.add(h); void datentraegerLaden(); return () => { hoerer.delete(h); }; }, bekannteNamen, bekannteNamen);
}
const SYMBOL = { haupt: Tablet, sd: MemoryStick, usb: Usb, laufwerk: HardDrive } as const;
/** Ein Ort mit dem Zeichen seines Datenträgers – überall dasselbe. */
export function Ort({ ort, sonst = "", dazu = "" }: { ort: string | null | undefined; sonst?: string; dazu?: string }) {
  const n = useDatentraeger(), t = ortTeile(ort), S = t ? SYMBOL[traegerArt(t.traeger, n)] : null;
  return <span className="ort-anzeige" data-ort={t?.traeger || ""}>{S && <S size={15} aria-hidden="true"/>}<span>{ortAnzeige(ort, n, sonst, dazu)}</span></span>;
}
