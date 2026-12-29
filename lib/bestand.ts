/** Leerer Speicher und verlorenes Verzeichnis (29.12.2026), reine Rechnung ohne Dateizugriff.
 *
 *  Nachgestellt an 2.28.149: (1) räumt das System den Dateispeicher der WebView, ist die Akte leer, und die nächste selbsttätige Sicherung ersetzte die
 *  letzte gute. (2) Fehlt nur `Familienakte_Register.json`, galt die Akte als neu; sechs Schreibvorgänge (z. B. der Kalender-Abgleich) verdrängten alle guten
 *  Registersicherungen, obwohl die Dateien noch dalagen.
 *
 *  Darum merkt sich die App außerhalb dieses Speichers (localStorage), wie viele Unterlagen zuletzt da waren. Weniger durch eigenes Löschen ist gewollt
 *  (`geloescht`, mit Zahl und Zeit – es entschuldigt nur genau so viele), weniger ohne Schreiben ist ein Verlust (`verloren`). `verloren` steht, bis die frühere
 *  Zahl wieder erreicht ist oder „Das stimmt so“ gewählt wurde. `davor` bleibt auch danach: eine Sicherung aus der Zeit vor dem Verlust geht nur weg, wenn ihr
 *  Inhalt nachweislich in der neuen steckt (unabhängige Prüfung 29.12.2026: 6 von 9 eingelesen, die SSD-Sicherung mit 10 wurde am nächsten Tag durch 6 ersetzt).
 *  Nur Zahlen und Zeiten, nie Titel. */
export type Bestand = { n: number; am: string; /** seit wann gezählt wird */ seit: string; /** von Hand gelöscht: wann, wie viele */ geloescht?: { am: string; n: number }[]; /** „Das stimmt so“ */ stimmt?: string; verloren?: { n: number; am: string }; /** Zeitpunkt des letzten Verlusts, auch wenn alles wieder da ist */ davor?: string };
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
/** Seit diesem Zeitpunkt von Hand gelöschte Unterlagen. */
export const geloeschtSeit = (b: Bestand | null, seit: string) => (b?.geloescht || []).reduce((s, x) => x.am > seit ? s + x.n : s, 0);
/** Höchstens 60 Einträge; ältere werden zusammengelegt, auf den früheren Zeitpunkt – so zählt eher zu wenig als zu viel als gewollt. */
const loeschungDazu = (alt: Bestand["geloescht"], am: string, n: number) => { const l = [...(alt || []), { am, n }]; while (l.length > 60) l.splice(0, 2, { am: l[0].am, n: l[0].n + l[1].n }); return l; };
/** Das Verzeichnis wurde geschrieben: `vorher` stand darin (0 = es gab keins), `nachher` steht jetzt darin. */
export function bestandGeschrieben(alt: Bestand | null, vorher: number, nachher: number, am: string): Bestand {
  const basis: Bestand = bestandGelesen(alt, vorher, am) || { n: nachher, am, seit: am };
  if (nachher >= vorher) return { ...basis, n: nachher, am };
  const weg = vorher - nachher; return { ...basis, n: nachher, am, geloescht: loeschungDazu(basis.geloescht, am, weg), ...(basis.verloren ? { verloren: { ...basis.verloren, n: Math.max(0, basis.verloren.n - weg) } } : {}) };
}
/** „Das stimmt so“: der heutige Stand gilt, was davor war, zählt nicht mehr. */
export const bestandStimmt = (alt: Bestand | null, jetzt: number, am: string): Bestand => ({ n: jetzt, am, seit: alt?.seit || am, stimmt: am });
/** Nach dem Zurückholen oder Einlesen: ist die frühere Zahl wieder erreicht, ist der Hinweis erledigt; sonst steht weiter da, was fehlt. */
export function bestandZurueck(alt: Bestand | null, jetzt: number, am: string): Bestand {
  if (!alt?.verloren || !jetzt || jetzt < alt.verloren.n) return { ...(alt || { am, seit: am }), n: jetzt, am };
  const { verloren, ...rest } = alt; return { ...rest, n: jetzt, am, davor: verloren.am };
}
/** Wie viele Unterlagen heute da sein müssten, gemessen an einem früheren Stand (`n` am `am`): ohne das, was seither von Hand gelöscht wurde. */
export const erwartet = (b: Bestand | null, n: number | null | undefined, am: string, /** laut Protokoll der Akte seither gelöscht – für Geräte, die noch nicht mitzählten */ lautProtokoll = 0) => b?.stimmt && b.stimmt > am ? 0 : Math.max(0, (n || 0) - Math.max(geloeschtSeit(b, am), lautProtokoll));

/** Darf die App von selbst sichern? `erwartetN`: so viele müssten es gemessen an der letzten gelungenen Sicherung sein (siehe `erwartet`; null = unbekannt). */
export const darfSelbstSichern = (jetzt: number, b: Bestand | null, erwartetN: number | null) => !(b?.verloren && (jetzt === 0 || geschrumpft(jetzt, b.verloren.n))) && !geschrumpft(jetzt, erwartetN);
/** Darf eine ältere Sicherung weg, nachdem eine neue mit `neu` Unterlagen geprüft ist – allein nach den Zahlen? `alt`: Unterlagen in der älteren (null = unbekannt).
 *  Nein heißt: nur, wenn ihr Inhalt nachweislich in der neuen steckt (`sicherungAufgehoben`). Nach einem Verlust sagen Zahlen nichts mehr. */
export function altePasst(a: { neu: number; alt: number | null; altErstellt: string; bestand: Bestand | null; lautProtokoll?: number; /** zuletzt kam ein anderer Stand herein (Sicherung eingelesen, zurückgeholt) */ gewechselt?: string }): boolean {
  const b = a.bestand, gewechselt = a.gewechselt && !(b?.stimmt && b.stimmt > a.gewechselt) ? a.gewechselt : "", verlust = [b?.verloren?.am, b?.davor, gewechselt].filter((x): x is string => !!x).sort().pop();
  if (verlust && !(a.altErstellt > verlust)) return false; // „Das stimmt so“ nimmt den Verlust aus dem Merker
  if (b?.stimmt && b.stimmt > a.altErstellt) return true;
  return a.alt !== null && a.neu >= erwartet(b, a.alt, a.altErstellt, a.lautProtokoll);
}
/** Die vollste zuerst: nach Unterlagen, kennt eine ihre Zahl nicht, nach Dateien; bei gleicher Zahl die jüngere. */
export const vollste = (a: { unterlagen: number | null; dateien: number | null; erstellt: string }, b: typeof a): number => (a.unterlagen !== null && b.unterlagen !== null ? a.unterlagen - b.unterlagen : (a.dateien ?? 0) - (b.dateien ?? 0)) || a.erstellt.localeCompare(b.erstellt);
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
/** Der gewählte Speicher ist gerade nicht da. */
export const speicherFehltSatz = (name: string) => `Auf „${name}“ liegt vielleicht eine neuere Sicherung. Der Speicher ist gerade nicht angesteckt.`;
/** Ein Satz für den Hinweis; `vorher` 0 = unbekannt. */
export const leerSatz = (vorher: number, jetzt: number) => `${jetzt ? "Im Speicher der App fehlt etwas." : "Der Speicher der App ist leer."}${vorher > jetzt ? ` Vorher waren hier ${unterlagenWort(vorher)}${jetzt ? `, jetzt ${jetzt === 1 ? "ist es" : "sind es"} ${jetzt}` : ""}.` : ""}`;
