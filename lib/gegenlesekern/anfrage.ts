/**
 * Gegenlesen mit KI – eine Anfrage: aus der Unterlage den Auftrag, daraus die Anfrage, aus der Antwort das geprüfte Ergebnis (Quelle: Familienakte, Pin HERKUNFT.json).
 * Gesendet wird über den Weg der App (`sende`); hier ist kein Netz. Die Antwortform ist fest vorgegeben (Schema), geprüft wird sie trotzdem.
 */
import { antwortLesen, auftragBauen, GEGENLESEN_FASSUNG, hoechstens, MAX_AUSGABE, type Auftrag, type Betragsleser, type Bild, type Preis, type Rahmen, type Unterlage, type Waechter } from "./kern.ts";
import type { Vorbereitet } from "./lauf.ts";

export type RohAntwort = { content?: ReadonlyArray<{ type: string; text?: string }> | null; stop_reason?: string | null };
/** Eine Unterlage, eine Anfrage. Die Anweisung liegt im Zwischenspeicher; die Unterlage steht dahinter. Kein Ausweichen auf ein anderes Modell: das könnte mehr
 *  kosten, als vor dem Senden gegen die Grenze gerechnet wurde. */
export function bitteBauen(modell: string, r: Rahmen, a: Auftrag) {
  return {
    model: modell, max_tokens: MAX_AUSGABE,
    system: [{ type: "text" as const, text: r.system, cache_control: { type: "ephemeral" as const } }],
    messages: [{ role: "user" as const, content: [...a.bilder.map((b) => ({ type: "image" as const, source: { type: "base64" as const, media_type: b.typ, data: b.daten } })), { type: "text" as const, text: a.nachricht }] }],
    output_config: { effort: "medium" as const, format: { type: "json_schema" as const, schema: r.schema } },
  };
}
export const ABGELEHNT = "die KI hat abgelehnt";
export function vorbereiter(o: {
  modell: string; rahmen: Rahmen; waechter: Waechter; leser: Betragsleser; preis: Preis;
  /** Unterlage, wie sie heute dasteht; null = nicht mehr da */ laden: (id: string) => Promise<Unterlage | null>;
  /** Seitenbilder, wenn sie mitgehen dürfen und gebraucht werden */ bilder: (u: Unterlage) => Promise<Bild[]>;
  sende: (bitte: ReturnType<typeof bitteBauen>) => Promise<RohAntwort>; /** wirkliche Kosten der Antwort in Euro */ kosten: (a: RohAntwort) => number }) {
  return async (id: string): Promise<Vorbereitet | string | null> => {
    const u = await o.laden(id); if (!u) return null;
    if (u.gesperrt) return u.gesperrt;
    const b = auftragBauen(u, o.rahmen, o.waechter, await o.bilder(u)); if (!b.ok) return b.grund;
    const a = b.auftrag;
    return { hoechstensEur: hoechstens(a, o.rahmen, o.preis), spur: u.spur, gekuerzt: a.gekuerzt, sende: async () => {
      const roh = await o.sende(bitteBauen(o.modell, o.rahmen, a)), eur = o.kosten(roh);
      if (roh.stop_reason === "refusal") return { eur, antwort: null, grund: ABGELEHNT, endgueltig: true };
      if (roh.stop_reason !== "end_turn") return { eur, antwort: null }; // abgeschnitten oder nicht in der verlangten Form
      const texte = (roh.content || []).filter((x) => x.type === "text"); // gültig ist der letzte Textteil
      return { eur, antwort: antwortLesen(texte[texte.length - 1]?.text || "", o.rahmen, o.rahmen.offen ? null : o.waechter.tor, a.map, o.leser) };
    } };
  };
}
export { GEGENLESEN_FASSUNG };
