/** Leerer Speicher und verlorenes Verzeichnis (29.12.2026), reine Rechnung ohne Dateizugriff.
 *
 *  Nachgestellt an 2.28.149: (1) räumt das System den Dateispeicher der WebView, ist die Akte leer, und die nächste selbsttätige Sicherung ersetzte die
 *  letzte gute. (2) Fehlt nur `Familienakte_Register.json`, galt die Akte als neu; sechs Schreibvorgänge (z. B. der Kalender-Abgleich) verdrängten alle guten
 *  Registersicherungen, obwohl die Dateien noch dalagen.
 *
 *  Darum merkt sich die App außerhalb dieses Speichers (localStorage), wie viele Unterlagen zuletzt da waren. Weniger durch eigenes Löschen ist gewollt
 *  (`weniger`), weniger ohne Schreiben ist ein Verlust (`verloren`). Solange `verloren` steht, sichert bei stark geschrumpfter Akte nichts von selbst, und
 *  keine Sicherung von davor wird entfernt – bis zurückgeholt oder „Das stimmt so“. Nur Zahlen und Zeiten, nie Titel. */
export type Bestand = { n: number; am: string; /** seit wann gezählt wird */ seit: string; /** zuletzt von Hand weniger geworden */ weniger?: string; verloren?: { n: number; am: string } };
export const BESTAND_MERKER = "familienakte-bestand-v1";
export const BESTAND_EREIGNIS = "familienakte:bestand";

/** Viel weniger als vorher: nichts mehr da oder unter der Hälfte. */
export const geschrumpft = (jetzt: number, vorher: number | null | undefined) => typeof vorher === "number" && vorher > 0 && (jetzt === 0 || jetzt * 2 < vorher);
export function bestandLesen(text: string | null): Bestand | null {
  try { const b = JSON.parse(text || "null") as Bestand | null; return b && Number.isFinite(b.n) && typeof b.am === "string" && typeof b.seit === "string" ? b : null; } catch { return null; }
}
/** Ein Verlust steht fest: `n` = so viele waren es vorher (0 = unbekannt). */
export const bestandVerloren = (alt: Bestand | null, jetzt: number, n: number, am: string): Bestand => alt?.verloren ? alt : { ...(alt || { n: jetzt, am, seit: am }), verloren: { n: Math.max(n, alt?.n || 0), am } };
/** Die Akte wurde nur gelesen: fehlt viel, ohne dass die App etwas gelöscht hat, ist es ein Verlust. */
export function bestandGelesen(alt: Bestand | null, jetzt: number, am: string): Bestand | null {
  if (!alt) return jetzt ? { n: jetzt, am, seit: am } : null;
  if (geschrumpft(jetzt, alt.n)) return bestandVerloren(alt, jetzt, alt.n, am);
  return alt.n === jetzt ? alt : { ...alt, n: jetzt, am };
}
/** Das Verzeichnis wurde geschrieben: `vorher` stand darin (0 = es gab keins), `nachher` steht jetzt darin. */
export function bestandGeschrieben(alt: Bestand | null, vorher: number, nachher: number, am: string): Bestand {
  const basis: Bestand = bestandGelesen(alt, vorher, am) || { n: nachher, am, seit: am };
  return { ...basis, n: nachher, am, ...(nachher < vorher ? { weniger: am } : {}) };
}
/** „Das stimmt so“ (`gewollt`) oder zurückgeholt: der heutige Stand gilt. */
export function bestandGilt(alt: Bestand | null, jetzt: number, am: string, gewollt: boolean): Bestand {
  const { verloren: _weg, ...rest } = alt || { n: jetzt, am, seit: am }; void _weg; return { ...rest, n: jetzt, am, ...(gewollt ? { weniger: am } : {}) };
}
/** Nach dem Einlesen: ist (fast) alles wieder da, ist der Verlust erledigt. */
export const zurueckgeholt = (b: Bestand | null, jetzt: number) => !!b?.verloren && !geschrumpft(jetzt, b.verloren.n) && jetzt > 0;

/** Darf die App von selbst sichern? `zuletzt`: Unterlagen in der letzten gelungenen Sicherung (null = unbekannt). */
export const darfSelbstSichern = (jetzt: number, b: Bestand | null, zuletzt: number | null) => {
  if (b?.verloren && (jetzt === 0 || geschrumpft(jetzt, b.verloren.n))) return false;
  return !geschrumpft(jetzt, zuletzt) || !!(b?.weniger && !b.verloren);
};
/** Darf eine ältere Sicherung weg, nachdem eine neue mit `neu` Unterlagen geprüft ist? `alt`: Unterlagen in der älteren (null = unbekannt).
 *  Was vor einem Verlust entstand, bleibt immer. Enthält die ältere mehr, darf sie nur weg, wenn danach von Hand gelöscht wurde. */
export function altePasst(a: { neu: number; alt: number | null; altErstellt: string; bestand: Bestand | null }): boolean {
  const b = a.bestand;
  if (b?.verloren && !(a.altErstellt > b.verloren.am)) return false;
  if (a.alt === null) return a.neu > 0;
  if (b?.weniger && b.weniger > a.altErstellt) return true;
  return b && b.seit <= a.altErstellt ? a.neu >= a.alt : !geschrumpft(a.neu, a.alt);
}
/** Zahl der Unterlagen aus dem Fingerabdruck einer Sicherung („Zeit|Unterlagen|Einträge“). */
export const zahlAusFingerabdruck = (f: string | null | undefined): number | null => { const t = (f || "").split("|")[1], n = Number(t); return t && Number.isInteger(n) ? n : null; };

// ---------- Registersicherungen und TEMP-Register im Ordner der Akte ----------
export type RegisterFund = { name: string; unterlagen: number; eintraege: number; /** letzter Stand darin */ am: string };
type MitProtokoll = { auditLog?: { id: string }[]; revision?: number };
/** Stammt der heutige Stand von diesem früheren ab? Das Protokoll geht mit jedem Schreiben mit – ein neu begonnenes Verzeichnis kennt es nicht. */
export function stammtAb(heute: MitProtokoll, frueher: MitProtokoll): boolean {
  const alt = frueher.auditLog || [], da = new Set((heute.auditLog || []).map((x) => x.id));
  return alt.length ? alt.slice(0, 50).some((x) => da.has(x.id)) : (heute.revision ?? 0) >= (frueher.revision ?? 0);
}
/** Der Stand zum Zurückholen: der jüngste, dem nicht viel fehlt. */
export function besterFund<T extends RegisterFund>(funde: readonly T[]): T | null {
  const max = Math.max(0, ...funde.map((f) => f.unterlagen));
  return [...funde].filter((f) => !geschrumpft(f.unterlagen, max)).sort((a, b) => b.am.localeCompare(a.am) || b.unterlagen - a.unterlagen)[0] || null;
}
/** Welche der überzähligen Registersicherungen weg dürfen: nie die beste mit viel mehr Unterlagen als heute, außer es wurde danach gelöscht (`gewollt`). */
export function registerWeg(ueberzaehlig: readonly { name: string; n: number | null; am: string }[], heute: number, gewollt: string | null | undefined): string[] {
  const voll = ueberzaehlig.filter((x) => (x.n === null || geschrumpft(heute, x.n)) && !(gewollt && gewollt >= x.am)), max = Math.max(0, ...voll.map((x) => x.n ?? 0));
  const bleibt = new Set([...voll.filter((x) => x.n === null).map((x) => x.name), ...voll.filter((x) => x.n !== null && !geschrumpft(x.n, max)).sort((a, b) => b.am.localeCompare(a.am)).slice(0, 1).map((x) => x.name)]);
  return ueberzaehlig.filter((x) => !bleibt.has(x.name)).map((x) => x.name);
}

export const unterlagenWort = (n: number) => `${n} ${n === 1 ? "Unterlage" : "Unterlagen"}`;
export const dateienWort = (n: number) => `${n} ${n === 1 ? "Datei" : "Dateien"}`;
export const LEER_ERKLAERUNG = "Die App hat nichts gelöscht. Meist war auf dem Gerät kaum noch Platz, oder die App wurde mitten im Speichern beendet. Bis du zurückgeholt oder „Das stimmt so“ gewählt hast, sichert die App nicht von selbst und entfernt keine Sicherung.";
/** Was „Zurückholen“ gebracht hat, in einem Satz. */
export const geholtSatz = (z: { unterlagen: number; dateien: number; urspruenglich: number; ohneDatei: number; wiederDa?: boolean }) => z.wiederDa ? "Alles ist wieder da. Es musste nichts zurückgeholt werden." : `Zurückgeholt: ${[z.unterlagen && unterlagenWort(z.unterlagen), z.dateien && `${dateienWort(z.dateien)} ohne Eintrag (Titel und Zuordnung bitte prüfen)`].filter(Boolean).join(" und ") || "das Verzeichnis"}.${z.urspruenglich ? ` Bei ${unterlagenWort(z.urspruenglich)} gilt wieder die ursprüngliche Seitenfolge.` : ""}${z.ohneDatei ? ` Bei ${unterlagenWort(z.ohneDatei)} fehlt die Datei; vielleicht liegt sie in einer Sicherung.` : ""}`;
/** Einzelne Dateien ohne Eintrag (die Akte im Ganzen ist in Ordnung). */
export const nachtragSatz = (z: { dateien: number; namen: readonly string[] }) => `${dateienWort(z.dateien)} ${z.dateien === 1 ? "liegt" : "liegen"} ohne Eintrag in deiner Akte: ${z.namen.slice(0, 3).map((n) => `„${n}“`).join(", ")}${z.dateien > 3 ? ` und ${z.dateien - 3} weitere` : ""}.`;
export const NACHTRAG_ERKLAERUNG = "Zum Beispiel, weil sie nach deinem letzten Backup abgelegt wurden. „Aufnehmen“ legt nur diese Dateien dazu; an allem anderen ändert sich nichts. „So lassen“ ändert nichts und fragt nicht wieder.";
export const nachtragGeholtSatz = (z: { dateien: number; mitEintrag: number }) => `${dateienWort(z.dateien)} aufgenommen.${z.dateien > z.mitEintrag ? ` Bitte bei ${z.dateien - z.mitEintrag} Titel, Datum und Zuordnung prüfen.` : ""}`;
/** Ein Satz für den Hinweis; `vorher` 0 = unbekannt. */
export const leerSatz = (vorher: number, jetzt: number) => `${jetzt ? "Im Speicher der App fehlt etwas." : "Der Speicher der App ist leer."}${vorher > jetzt ? ` Vorher waren hier ${unterlagenWort(vorher)}${jetzt ? `, jetzt ${jetzt === 1 ? "ist es" : "sind es"} ${jetzt}` : ""}.` : ""}`;
