// Der einzige Netzweg zu Claude (Tür 1, eigener API-Schlüssel; Plan docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md, Stufe K1).
// Die App ruft Anthropic direkt an, niemand ruft die App an. Was hinausgeht, baut der Kern (lib/claudekern/lauf.ts) und hat dort
// Schleuse und Maske schon hinter sich; hier wird nur gesendet. Der Internetschalter der Akte gilt: gesendet wird über das
// fetch des Fensters, das der Schalter sperrt (public/native/native-network.js).
// Der Schlüssel steht in keiner Meldung dieser Datei.
import Anthropic from "@anthropic-ai/sdk";
import type { Bote } from "../lib/claudekern/lauf.ts";
import { FREMD_NEIN } from "../lib/fremdsprache.ts";
import { fremdFrage } from "./fremd-frage.ts";

export type BotenFehlerArt = "schluessel" | "recht" | "tempo" | "netz" | "anfrage" | "dienst";
export class BotenFehler extends Error {
  art: BotenFehlerArt; /** die Antwort hatte schon begonnen – sie kann etwas gekostet haben */ angefangen: boolean; /** ging sicher nie hinaus */ nichtGesendet: boolean;
  constructor(art: BotenFehlerArt, text: string, angefangen = false, nichtGesendet = false) { super(text); this.art = art; this.angefangen = angefangen; this.nichtGesendet = nichtGesendet; this.name = "BotenFehler"; }
}

const netzAus = () => { const b = (window as unknown as { PBNetwork?: { offline: boolean; ready: boolean } }).PBNetwork; return Boolean(b && (!b.ready || b.offline)); };

/** Text der letzten Nachricht (Frage oder Werkzeug-Ergebnisse) – frühere sind schon hinausgegangen. */
const letzterText = (bitte: { messages?: Array<{ content?: unknown }> }): string => {
  const sammeln = (c: unknown): string => typeof c === "string" ? c : Array.isArray(c) ? c.map((b) => sammeln((b as { text?: unknown })?.text ?? (b as { content?: unknown })?.content)).join("\n") : "";
  return sammeln(bitte.messages?.[bitte.messages.length - 1]?.content);
};

/** `einmal` (2.28.147, Gegenlesen): nichts von selbst wiederholen – der Lauf rechnet jede Anfrage einzeln gegen seine Grenze und wartet selbst.
 *  `offen`: die Person hat für diesen Lauf „offen“ gewählt (ohne Maske) – dann wird nach der Sprache nicht gefragt. */
export function claudeBote(schluessel: string, o: { offen?: boolean; einmal?: boolean } = {}): Bote {
  const client = new Anthropic({
    apiKey: schluessel,
    // Der Schlüssel gehört dem Nutzer und liegt auf seinem Gerät; die App ist der Client. Darum ist der direkte Aufruf gewollt.
    dangerouslyAllowBrowser: true,
    maxRetries: o.einmal ? 0 : 2,
    fetch: (url, init) => window.fetch(url, init),
  });
  return {
    async sende(bitte, signal) {
      if (netzAus()) throw new BotenFehler("netz", "Das Internet für die App ist aus. Oben am Schalter „Internet“ einschalten, dann noch einmal senden.", false, true);
      // 2.28.138: Text in einer anderen Sprache verdeckt die Maske nicht sicher – nur nach ausdrücklichem Ja
      if (!o.offen && !await fremdFrage(letzterText(bitte as never))) throw new BotenFehler("anfrage", FREMD_NEIN);
      let nochmal = 0;
      for (;;) {
        try {
          // Strom statt einer einzelnen Antwort: lange Antworten laufen so in keine Zeitgrenze. Gebraucht wird nur das Ende.
          return await client.beta.messages.stream(bitte, { signal }).finalMessage();
        } catch (e) {
          if (signal?.aborted || e instanceof Anthropic.APIUserAbortError) throw new BotenFehler("netz", "Angehalten.");
          if (e instanceof Anthropic.AuthenticationError) throw new BotenFehler("schluessel", "Anthropic hat den Schlüssel abgelehnt. Bitte den Schlüssel prüfen oder einen neuen eintragen.");
          if (e instanceof Anthropic.PermissionDeniedError) throw new BotenFehler("recht", "Dieser Schlüssel darf das gewählte Modell nicht benutzen.");
          if (e instanceof Anthropic.RateLimitError) throw new BotenFehler("tempo", "Anthropic nimmt gerade keine weitere Anfrage an (Grenze des Kontos). Bitte etwas warten.");
          if (e instanceof Anthropic.BadRequestError) throw new BotenFehler("anfrage", `Anthropic hat die Anfrage abgewiesen: ${e.message}`);
          if (e instanceof Anthropic.APIConnectionError) throw new BotenFehler("netz", netzAus() ? "Das Internet für die App ist aus." : "Anthropic ist gerade nicht erreichbar. Bitte die Verbindung prüfen.");
          if (e instanceof Anthropic.APIError) throw new BotenFehler("dienst", `Anthropic meldet einen Fehler (${e.status ?? "ohne Nummer"}). Bitte später noch einmal versuchen.`, !e.status || [408, 504, 524].includes(e.status)); // Zeit abgelaufen: vielleicht schon gerechnet
          if (o.einmal) throw new BotenFehler("netz", "Die Verbindung brach mitten in der Antwort ab.", true);
          // Kein Fehler der API: ein Werkzeug-Aufruf kam unlesbar an oder die Verbindung brach mitten im Strom ab.
          if (nochmal++ >= 2) throw new BotenFehler("netz", "Die Antwort kam mehrmals unvollständig an. Bitte noch einmal senden.");
        }
      }
    },
  };
}
