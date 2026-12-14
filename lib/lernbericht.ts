/**
 * Lernbericht der Familienakte (HS2 10.12.2026): zeigt, was die App auf diesem Gerät gelernt bzw. gezählt hat – damit die
 * Entwicklung sieht, wo Texterkennung, Stapeltrennung, Sortieren und Bedienung hängen. NUR Zählwerte: Schlüssel sind feste,
 * kurze Kennungen (Buchstaben, Ziffern, Punkt, Strich, Unterstrich), Werte nur Zahlen. Texte, Namen, Dateinamen und alles andere
 * werden verworfen, bevor der Bericht entsteht. Größe begrenzt. Ohne Importe (Kern, auch für andere Apps).
 */
export type LernAbschnitt = "texterkennung" | "stapel" | "organizer" | "bedienung";
export type LernWerte = Record<string, number>;

export const LERN_ABSCHNITTE: ReadonlyArray<{ id: LernAbschnitt; titel: string; leer: string }> = [
  { id: "texterkennung", titel: "Texterkennung", leer: "noch keine Zählwerte" },
  { id: "stapel", titel: "Stapeltrennung", leer: "noch keine Zählwerte" },
  { id: "organizer", titel: "Sortieren (Organizer)", leer: "noch keine Zählwerte – kommen später über die Brücke zum Datei-Organizer" },
  { id: "bedienung", titel: "Bedienung", leer: "noch keine Zählwerte" },
];

/** Feste Grenzen – nur hier ändern. */
export const LERN_GRENZEN = { schluesselLaenge: 40, jeAbschnitt: 60, zeichen: 8000, hoechstwert: 1_000_000_000 } as const;

const SCHLUESSEL = /^[a-z0-9][a-z0-9_.-]*$/i;

/** Ist der Schlüssel eine feste Kennung (kein Satz, kein Dateiname mit Endung, keine Zahl allein)? */
export function lernSchluesselGueltig(k: string): boolean {
  if (typeof k !== "string" || k.length > LERN_GRENZEN.schluesselLaenge || !SCHLUESSEL.test(k)) return false;
  if (/^\d+$/.test(k)) return false;
  // Dateiendungen und lange Ziffernfolgen (Kennzeichen, Nummern, Datum) sind keine Zählwert-Namen
  if (/\.(pdf|jpe?g|png|heic|txt|docx?|xlsx?|eml|msg|html?|zip|json)$/i.test(k)) return false;
  if (/\d{4,}/.test(k)) return false;
  return true;
}

/** Nimmt nur Zählwerte: gültiger Schlüssel, endliche Zahl ≥ 0 (ganzzahlig gerundet), höchstens `jeAbschnitt` Einträge, nach Schlüssel sortiert. */
export function lernWerteSaeubern(roh: unknown): LernWerte {
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return {};
  const paare: Array<[string, number]> = [];
  for (const [k, v] of Object.entries(roh as Record<string, unknown>)) {
    if (!lernSchluesselGueltig(k) || typeof v !== "number" || !Number.isFinite(v) || v < 0) continue;
    paare.push([k, Math.min(Math.round(v), LERN_GRENZEN.hoechstwert)]);
  }
  paare.sort((a, b) => a[0].localeCompare(b[0]));
  return Object.fromEntries(paare.slice(0, LERN_GRENZEN.jeAbschnitt));
}

export type LernberichtEingabe = { app: string; fassung: string; erstellt: string; werte: Partial<Record<LernAbschnitt, unknown>> };

/** Bericht als Text: Kopf, je Abschnitt „schluessel = zahl“; über der Zeichengrenze wird gekürzt (Zeile „… gekürzt“). */
export function lernberichtText(e: LernberichtEingabe): string {
  const kopfApp = String(e.app || "").replace(/[^\p{L}\p{N} .-]/gu, "").slice(0, 40);
  const fassung = /^\d+(\.\d+){0,3}$/.test(e.fassung) ? e.fassung : "";
  const tag = /^\d{4}-\d{2}-\d{2}$/.test(e.erstellt) ? e.erstellt : "";
  const zeilen = [`Lernbericht ${kopfApp}${fassung ? ` ${fassung}` : ""}${tag ? ` · erstellt ${tag}` : ""}`, "Nur Zählwerte – keine Texte, Namen oder Dateinamen."];
  for (const a of LERN_ABSCHNITTE) {
    const w = lernWerteSaeubern(e.werte[a.id]);
    zeilen.push("", `[${a.titel}]`);
    const eintraege = Object.entries(w);
    if (!eintraege.length) zeilen.push(`(${a.leer})`);
    for (const [k, v] of eintraege) zeilen.push(`${k} = ${v}`);
  }
  let text = zeilen.join("\n");
  if (text.length > LERN_GRENZEN.zeichen) text = text.slice(0, text.lastIndexOf("\n", LERN_GRENZEN.zeichen - 12)) + "\n… gekürzt";
  return text;
}

/** Zählt n zu einem Zählwert hinzu (nur gültige Schlüssel; liefert neue Werte, ändert die alten nicht). */
export function lernAddieren(werte: LernWerte, schluessel: string, n = 1): LernWerte {
  if (!lernSchluesselGueltig(schluessel) || !Number.isFinite(n) || n <= 0) return werte;
  if (!(schluessel in werte) && Object.keys(werte).length >= LERN_GRENZEN.jeAbschnitt) return werte;
  return { ...werte, [schluessel]: Math.min((werte[schluessel] || 0) + Math.round(n), LERN_GRENZEN.hoechstwert) };
}

/**
 * Annahme fremder Zählwerte (HS2 14.12.2026, Abschnitt „Sortieren (Organizer)“): der Datei-Organizer in der Akte meldet über die
 * Brücke nur { abschnitt, schluessel, anzahl } – einzeln oder als Liste. Fest verdrahtet, was gilt: der Abschnitt muss für Fremde
 * freigegeben sein, der Schlüssel muss in der festen Liste stehen (keine frei gewählten Namen → keine Kategorien, Absender,
 * Dateinamen), die Anzahl ist eine ganze Zahl von 1 bis 1 000 000. Alles andere wird verworfen, weitere Felder werden nicht gelesen.
 */
export const LERN_FREMD_SCHLUESSEL: Readonly<Partial<Record<LernAbschnitt, readonly string[]>>> = {
  organizer: [
    "dateien.gelesen", "dateien.sortiert", "dateien.uebergeben", "dateien.doppelt", "dateien.gesperrt", "dateien.unlesbar",
    "vorschlag.bestaetigt", "vorschlag.korrigiert", "vorschlag.unsicher",
    "korrektur.bereich", "korrektur.art", "korrektur.absender", "korrektur.datum", "korrektur.frist", "korrektur.betrag", "korrektur.titel",
    "ki.gefragt", "ki.uebernommen", "ki.verworfen", "kategorie.neu", "regel.gelernt", "rueckgaengig",
  ],
};
export const LERN_FREMD_GRENZEN = { jeMeldung: 60, anzahl: 1_000_000 } as const;
export type LernFremdErgebnis = { werte: LernWerte; angenommen: number; verworfen: number };

export function lernFremdAnnehmen(werte: LernWerte, meldung: unknown, abschnitt: LernAbschnitt = "organizer"): LernFremdErgebnis {
  const erlaubt = LERN_FREMD_SCHLUESSEL[abschnitt];
  const liste = Array.isArray(meldung) ? meldung : [meldung];
  let aus = werte, angenommen = 0, verworfen = 0;
  if (!erlaubt) return { werte, angenommen: 0, verworfen: liste.length };
  for (const m of liste.slice(0, LERN_FREMD_GRENZEN.jeMeldung)) {
    const e = m && typeof m === "object" && !Array.isArray(m) ? m as { abschnitt?: unknown; schluessel?: unknown; anzahl?: unknown } : null;
    const ok = e && e.abschnitt === abschnitt && typeof e.schluessel === "string" && erlaubt.includes(e.schluessel)
      && typeof e.anzahl === "number" && Number.isInteger(e.anzahl) && e.anzahl >= 1 && e.anzahl <= LERN_FREMD_GRENZEN.anzahl;
    if (!ok) { verworfen++; continue; }
    aus = lernAddieren(aus, e!.schluessel as string, e!.anzahl as number); angenommen++;
  }
  verworfen += Math.max(0, liste.length - LERN_FREMD_GRENZEN.jeMeldung);
  return { werte: aus, angenommen, verworfen };
}
