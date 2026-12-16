/** „Im Hintergrund vorbereiten“ im Modus „organizer“ (Paket 119 Punkt 9, HS2 14.12.2026): Lesen, Texterkennung und Trennvorschläge laufen
 *  ohne offenes Fenster; am Ende gehen die Teile nach dem Vorschlag (Rückseiten mit Kleingedrucktem nach der gemerkten Wahl) über den
 *  Anschluss `uebergeben` in die Liste der App – nicht in einen Eingang. Fortschritt als EINE benannte Zeile (B7) über `vorgang`; am Ende
 *  dieselbe Zeile als fertige Meldung mit Link (z. B. „Im Organizer ansehen“). Die Liste der App ist ein Arbeitsstand: dort lässt sich
 *  jeder Teil ansehen, neu trennen oder zusammenführen. Ohne App-Namen: Name und Link-Text kommen vom Aufrufer. */
import type { StapelDienste, Wachhalten } from "./dienste";
import type { StapelAnschluss, StapelHintergrund, StapelLesart, StapelQuelle } from "./anschluss";
import { nachtlauf, nachtlaufText, type Nachtlauf, type NachtlaufOptionen, type NachtlaufSpeicher, type NachtlaufStand, type VorgangZeile } from "./nachtlauf.ts";
export { vorschlagTeile, type VorgangZeile } from "./nachtlauf.ts";

export type OrganizerHgStand = { laeuft: boolean; text?: string; briefe: number; fehler?: string; fertig: number; gesamt: number; teile: number;
  /** 2.28.120: „Anhalten“ getippt – hält nach der aktuellen Datei an */ haltWunsch?: boolean; angehalten?: boolean; bewegt?: number };

/** Speicher nur für diese Sitzung (ohne Speicher der App). */
const sitzungsSpeicher = (): NachtlaufSpeicher => { let s: NachtlaufStand | null = null; return { lesen: () => s, schreiben: (x) => { s = x; } }; };
const alsHg = (s: NachtlaufStand | null): OrganizerHgStand | null => !s || (s.quittiert && !s.laeuft) ? null : {
  laeuft: s.laeuft, text: s.laeuft ? (s.haltWunsch ? "Hält nach der aktuellen Datei an" : nachtlaufText(s)) : "", briefe: s.teile, teile: s.teile,
  fertig: s.laeuft ? Math.max(0, s.nr - 1) : s.nr, gesamt: s.gesamt, haltWunsch: s.haltWunsch, angehalten: s.angehalten, bewegt: s.bewegt,
  ...(s.fehler.length ? { fehler: s.fehler.map((f) => `„${f.name}“: ${f.grund}`).join(" · ") } : s.angehalten ? { fehler: `Angehalten nach Datei ${s.nr} von ${s.gesamt} – Stand gemerkt.` } : {}),
};

/** Hintergrund im Modus „organizer“ – seit 2.28.120 über den Nachtlauf-Motor (hält nie an, überspringt Erledigtes, merkt den Stand).
 *  `nachtlauf` am Ergebnis: anhalten, fortsetzen, weiterWennOffen für die Oberfläche der App. */
export function organizerHintergrund(o: {
  dienste: StapelDienste; uebergeben: StapelAnschluss["uebergeben"];
  /** Name der Zeile (z. B. „Stapel prüfen“), Link am Ende (z. B. { text: "Im Organizer ansehen", ziel: "organizer" }) */
  name: string; link?: { text: string; ziel: string };
  vorgang?: (m: VorgangZeile) => void;
  /** Schlüssel der Lernpaare Kleingedrucktes (wie `speicher.kleingedruckt` im Anschluss) */
  kleingedruckt?: string;
  /** 2.28.120: Stand über einen Neustart (sonst nur diese Sitzung), Dateien neu holen (gemerkter Ordner), nachts „Genau“, wach halten */
  speicher?: NachtlaufSpeicher; quellen?: () => Promise<{ name: string; quellen: StapelQuelle[] } | null>;
  lesart?: Pick<StapelLesart, "lesen" | "waehlen">; wach?: () => Promise<Wachhalten>; leiste?: string;
  /** 2.28.122: durchgereicht an den Motor (siehe NachtlaufOptionen) */
  vorStapel?: NachtlaufOptionen["vorStapel"]; nachStapel?: NachtlaufOptionen["nachStapel"]; uebergebenEinzeln?: NachtlaufOptionen["uebergebenEinzeln"];
}): StapelHintergrund<OrganizerHgStand> & { nachtlauf: Nachtlauf } {
  const nl = nachtlauf({ dienste: o.dienste, uebergeben: o.uebergeben, speicher: o.speicher || sitzungsSpeicher(), quellen: o.quellen, name: o.name, leiste: o.leiste,
    vorgang: o.vorgang, link: o.link, lesart: o.lesart, wach: o.wach, kleingedruckt: o.kleingedruckt, vorStapel: o.vorStapel, nachStapel: o.nachStapel, uebergebenEinzeln: o.uebergebenEinzeln });
  return {
    nachtlauf: nl,
    fenster: () => undefined,
    hoeren: (h) => nl.hoeren((s) => h(alsHg(s))),
    stand: () => alsHg(nl.stand()),
    // Die Teile sind schon in der Liste – im Fenster gibt es nichts zu übernehmen.
    uebernehmen: () => { const s = nl.stand(); if (!s || s.laeuft) return null; nl.quittieren(); return null; },
    starten: (quellen: StapelQuelle[]) => nl.starten(quellen) !== false,
    anhalten: () => nl.anhalten(),
  };
}
