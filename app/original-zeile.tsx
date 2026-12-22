"use client";
// „Original bleibt“ (2.28.136): an einer bearbeiteten Unterlage steht das unveränderte Original – ansehen, teilen, wiederherstellen.
import { useState } from "react";
import { Eye, Share2, Undo2 } from "lucide-react";
import { InfoPopover } from "./ui-controls";

export type OriginalTat = "ansehen" | "teilen" | "zurueck";
export const ORIGINAL_HILFE = "Das Original bleibt unverändert\n• Gezeigt, gedruckt und geteilt wird die bearbeitete Fassung.\n• Das Original ist die Datei vor der ersten Bearbeitung. Weitere Bearbeitungen ändern es nie.\n• Backup, Geräte-Abgleich und Pro-Tresor nehmen beide mit.\n• „Original wiederherstellen“ zeigt wieder das Original; die bearbeitete Fassung geht dabei weg (mit Rückfrage).";

export function OriginalZeile({ id, name, am, onTat }: { id: string; name: string; am: string; onTat: (id: string, tat: OriginalTat) => Promise<void> }) {
  const [laeuft, setLaeuft] = useState<OriginalTat | null>(null);
  const tun = (tat: OriginalTat) => { if (laeuft) return; setLaeuft(tat); void onTat(id, tat).finally(() => setLaeuft(null)); };
  const knopf = (tat: OriginalTat, text: string, symbol: React.ReactNode) => <button type="button" className="icon-button" onClick={() => tun(tat)} aria-busy={laeuft === tat || undefined} aria-label={text} title={text} data-original-tat={tat}>{symbol}</button>;
  const tag = new Date(am).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
  return <div className="original-zeile" data-original={id}>
    <span className="original-wort" title={`Original: ${name} · bearbeitet am ${tag}`}>Original bleibt<span className="nur-breit"> · bearbeitet {tag}</span></span>
    <InfoPopover label="Original erklären" text={ORIGINAL_HILFE}/>
    {knopf("ansehen", "Original ansehen", <Eye size={16} aria-hidden="true"/>)}
    {knopf("teilen", "Original teilen", <Share2 size={16} aria-hidden="true"/>)}
    {knopf("zurueck", "Original wiederherstellen", <Undo2 size={16} aria-hidden="true"/>)}
  </div>;
}
