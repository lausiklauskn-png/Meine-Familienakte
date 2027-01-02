/** 2.28.65 (Startbrief 11.11.2026, Punkt 1): Auto-Backup – reine Rechnung ohne Dateizugriff.
 *
 *  Jede selbsttätige Sicherung ist ein gewöhnliches Backup (Ordner „Familienakte_Vollsicherung_…“) mit einer
 *  Kennungsdatei `Zweiter_Ort.json`. Nur Ordner mit dieser Datei UND der Kennung dieser Einrichtung gelten als eigene
 *  Sicherung und dürfen beim Aufräumen entfernt werden – nie fremde Ordner oder Dateien, nie die gerade geschriebene.
 *  Aufbewahrung (Klaus): am zweiten Ort und (seit 2.28.144) auf dem Gerät genau eine, die neueste; erst schreiben und prüfen, dann löschen. */

import { BACKUP_NAMEN, eigenesBackup } from "./backup-ordner.ts";
import { ortTeile } from "./datentraeger.ts";
export const MARKE_DATEI = "Zweiter_Ort.json";
export const MARKE_FORMAT = "familienakte-zweiter-ort";
/** 2.28.144 (Hauptspeicher mit 123 von 128 GB voll): auch auf dem Gerät nur die neueste. Beim Schreiben liegen kurz zwei da – erst schreiben und prüfen, dann die alte löschen. */
export const BEHALTEN = { zweit: 1, geraet: 1 } as const;
/** So viel muss nach der Kopie auf dem Gerät noch frei bleiben, sonst entfällt sie (die auf dem gewählten Speicher zählt). */
/** 29.12.2026: 5 GB statt 2. Android darf den Speicher einer WebView räumen, wenn weniger als rund 2 GB frei sind – die eigene Kopie darf das Gerät nie in diese Nähe bringen.
 *  `frei` wird gemessen, solange die alte Kopie noch daliegt; `frei - brauche` ist also der knappste Augenblick (alte UND neue Kopie da), nicht erst der Stand nach dem Aufräumen. */
export const PLATZ_RESERVE = 5e9;
export const platzReicht = (frei: number | null, brauche: number) => frei === null || frei - brauche >= PLATZ_RESERVE;
/** Ruhiger Hinweis auf der Startseite, höchstens einmal am Tag; null = genug frei oder nicht messbar. */
export const platzHinweis = (frei: number | null, zuletzt: string | null, heute: string): string | null => frei === null || frei >= PLATZ_RESERVE || zuletzt === heute ? null : `Auf diesem Gerät sind nur noch ${(frei / 1e9).toLocaleString("de-DE", { maximumFractionDigits: 1 })} GB frei. Bitte Platz schaffen, sonst kann Android Daten der App löschen.`;
/** Halbfertige Sicherungen (Marke `fertig: false`) dieser Einrichtung gehen beim nächsten gelungenen Lauf – frühestens nach dieser Zeit, falls ein anderes Gerät gerade schreibt. */
export const HALBFERTIG_MS = 60 * 60 * 1000;
export type Ziel = keyof typeof BEHALTEN;
/** 2.28.169 (Wunsch: nicht jeden Tag, sondern wählbar): wie oft die App von selbst sichert. Der Knopf „Jetzt sichern“ geht immer. Diese Datei nimmt auch die Private Akte mit: nur Rechnung, keine Oberfläche.
 *  Rot wird es erst, wenn die fällige Sicherung deutlich überzogen ist (`rot`, Tage): etwa das Doppelte des Abstands, nie unter sieben Tagen wie bisher. „Nur von Hand“ hat sich jemand ausgesucht –
 *  dort wird das Alter allein nie rot, nach HAND_ERINNERN_TAGE steht es ruhig da. Echte Fehler (Datei beschädigt, Zugriff fehlt) bleiben bei jedem Abstand rot. */
export type Abstand = "tag" | "drei" | "woche" | "monat" | "hand";
export const ABSTAENDE: ReadonlyArray<{ wert: Abstand; text: string; /** null = nie von selbst; „monat“ rechnet im Kalender, 30 ist nur die Größenordnung */ tage: number | null; rot: number | null }> = [
  { wert: "tag", text: "jeden Tag", tage: 1, rot: 7 }, { wert: "drei", text: "alle 3 Tage", tage: 3, rot: 7 }, { wert: "woche", text: "einmal pro Woche", tage: 7, rot: 14 },
  { wert: "monat", text: "einmal im Monat", tage: 30, rot: 45 }, { wert: "hand", text: "nur von Hand", tage: null, rot: null }];
export const ABSTAND_VORGABE: Abstand = "drei";
/** Ohne Angabe (auch bei längst Eingerichteten) oder mit unbekanntem Wert gilt die Vorgabe. */
export const abstandVon = (z: { abstand?: unknown } | null | undefined): Abstand => ABSTAENDE.find((a) => a.wert === z?.abstand)?.wert || (falsch("taeglich") /* nur Gegenprobe */ ? "tag" : ABSTAND_VORGABE);
export const abstandText = (a: Abstand) => ABSTAENDE.find((x) => x.wert === a)!.text;
/** Ab so vielen Tagen ohne Sicherung steht es rot da; null = nie, nur ein ruhiger Hinweis. */
export const rotNachTagen = (a: Abstand): number | null => falsch("rot7") /* nur Gegenprobe */ ? 7 : ABSTAENDE.find((x) => x.wert === a)!.rot;
export const HAND_ERINNERN_TAGE = 30;
/** nur Gegenprobe: stellt je einen früheren oder naheliegend falschen Weg her (scripts/run-abstand-tests.mjs, tests/ui/abstand-169.test.mjs) */
const falsch = (was: string) => (globalThis as { __abstandAlt?: string }).__abstandAlt === was;
/** Frühester Zeitpunkt der nächsten selbsttätigen Sicherung (ms); null = nie von selbst. Gerechnet wird im Kalender der Ortszeit: „einmal im Monat“ ist derselbe Tag im nächsten Monat,
 *  gibt es ihn dort nicht, der letzte (31. Januar → 28. Februar, nicht 3. März); die Umstellung der Uhr verschiebt nichts. */
export function naechsteAb(zeit: string, a: Abstand): number | null {
  const tage = ABSTAENDE.find((x) => x.wert === a)!.tage; if (tage === null) return null;
  const d = new Date(zeit); if (a !== "monat" || falsch("monat30") /* nur Gegenprobe */) { d.setDate(d.getDate() + tage); return d.getTime(); }
  const tag = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(tag, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d.getTime();
}
/** Liegt ein gemerkter Zeitpunkt in der Zukunft, ging die Uhr damals oder geht sie jetzt falsch. So ein Datum hält nichts auf (sonst sicherte die App bis dahin nie). Ein paar Minuten sind normal. */
const UHR_SPIEL_MS = 60 * 60 * 1000;
export const inDerZukunft = (zeit: string | null | undefined, jetzt: number) => !falsch("zukunft") /* nur Gegenprobe */ && Boolean(zeit) && Date.parse(zeit!) - jetzt > UHR_SPIEL_MS;
/** Kommt viel auf einmal dazu (Übergabe aus einer anderen App, großer Stapel), wartet die Sicherung nicht auf den Abstand. Bei „nur von Hand“ beginnt auch dann nichts von selbst. */
export const VIELE_NEU = 20;
export const gleichSichern = (a: Abstand, neu: number) => (a !== "hand" || falsch("hand20") /* nur Gegenprobe */) && neu >= VIELE_NEU;
/** Nach einem Fehlschlag wird unabhängig vom Abstand nach höchstens einem Tag neu versucht. */
export const NACH_FEHLSCHLAG_MS = 24 * 60 * 60 * 1000;

/** Gleiches Muster wie im nativen Teil (Android `FamilienakteOrdnerPlugin.SICHERUNG_NAME`, Windows `FamilyFolders`). */
export const SICHERUNG_NAME = /^(Familienakte|Private-Akte)_Vollsicherung_[0-9TZ_-]{10,40}(_verschluesselt)?(_[0-9]{1,3})?$/;
export const istSicherungsName = (name: string) => SICHERUNG_NAME.test(name);

export type Marke = { format: typeof MARKE_FORMAT; kennung: string; ziel: Ziel; erstellt: string; appVersion: string; verschluesselt: boolean; hinweis: string; /** Zahl der Unterlagen in dieser Sicherung */ unterlagen?: number; /** 29.12.2026: Stand der Akte, den diese Sicherung enthält (Zeitstempel des Verzeichnisses und Zahlen, keine Inhalte) */ stand?: string; /** false, solange geschrieben wird – bleibt so stehen, wenn der Lauf abbricht */ fertig?: boolean; /** 2.28.144: welches Gerät schrieb – zwei Geräte können dieselbe Einrichtung (Passwort, Kennung) am selben Speicher haben */ geraet?: string; /** 2.28.144: Fingerabdruck der Unterlagen, deren Datei beim Sichern fehlte (fehlt das Feld: keine) */ fehlt?: string };

export function markeBauen(a: { kennung: string; ziel: Ziel; erstellt: string; appVersion: string; verschluesselt: boolean; geraet?: string; unterlagen?: number; stand?: string }): Marke {
  if (!/^[A-Za-z0-9-]{8,80}$/.test(a.kennung)) throw new Error("Ungültige Kennung des zweiten Orts.");
  return { format: MARKE_FORMAT, kennung: a.kennung, ziel: a.ziel, erstellt: a.erstellt, appVersion: a.appVersion, verschluesselt: a.verschluesselt, ...(a.geraet ? { geraet: a.geraet } : {}), ...(typeof a.unterlagen === "number" ? { unterlagen: a.unterlagen } : {}), ...(a.stand ? { stand: a.stand } : {}),
    hinweis: `Selbsttätige Sicherung ${BACKUP_NAMEN.derApp}. Die App räumt hier nur ihre eigenen älteren Sicherungen auf (gleiche Kennung).` };
}

/** Liest eine Kennungsdatei; null, wenn sie nicht von dieser App stammt. */
export function markeLesen(text: string): Marke | null {
  try {
    const m = JSON.parse(text) as Partial<Marke>;
    if (m?.format !== MARKE_FORMAT || typeof m.kennung !== "string" || typeof m.erstellt !== "string" || (m.ziel !== "zweit" && m.ziel !== "geraet")) return null;
    return m as Marke;
  } catch { return null; }
}

export type Vorhanden = { name: string; marke: Marke | null };

/** 2.28.121 A5 (Klaus 15.12.2026: nach vollem Speicher war die Einrichtung nicht lesbar, er wählte neu – jetzt liegen zwei Sicherungen
 *  mit verschiedenen Kennungen im Backup-Ordner): die jüngste vorhandene Sicherung „zweiter Ort“ am gewählten Speicher, um sie wieder zu
 *  verbinden statt eine zweite anzulegen. Nur eigene (Name + Kennungsdatei), nur Ziel „zweit“. */
export function juengsteEinrichtung(vorhanden: Vorhanden[]): { name: string; marke: Marke } | null {
  const eigene = vorhanden.filter((v): v is { name: string; marke: Marke } => istSicherungsName(v.name) && eigenesBackup(v.name) && !!v.marke && v.marke.ziel === "zweit" && v.marke.fertig !== false)
    .sort((a, b) => String(b.marke.erstellt).localeCompare(String(a.marke.erstellt)));
  return eigene[0] || null;
}

/** Welche Ordner nach einer neuen, geprüften Sicherung entfernt werden: nur eigene (Name + Marke + Kennung), die neue bleibt,
 *  dazu die jüngsten bis zur Grenze. Alles andere bleibt unberührt. */
export function aufraeumen(vorhanden: Vorhanden[], kennung: string, neu: string, behalten: number, selbst: readonly string[] = [], jetzt = Date.now()): string[] {
  const halb = vorhanden.filter((v) => v.name !== neu && istSicherungsName(v.name) && v.marke?.kennung === kennung && v.marke.fertig === false && (selbst.includes(v.marke.erstellt) || jetzt - Date.parse(v.marke.erstellt) >= HALBFERTIG_MS)).map((v) => v.name);
  const eigene = vorhanden
    .filter((v) => v.marke?.fertig !== false && v.name !== neu && istSicherungsName(v.name) && v.marke?.kennung === kennung)
    .sort((a, b) => String(b.marke!.erstellt).localeCompare(String(a.marke!.erstellt)));
  // Die neue zählt mit: von den älteren bleiben behalten − 1.
  return [...eigene.slice(Math.max(0, behalten - 1)).map((v) => v.name), ...halb];
}

/** 2.28.144 (Fund der Privaten Akte): zwei Geräte mit demselben Passwort am selben Speicher teilen sich die Kennung. Nur was dieses Gerät selbst schrieb, darf ohne
 *  Weiteres weg; alles andere erst, wenn es vollständig in der neuen Sicherung steckt (z. B. nach einer Neuinstallation). */
export const vonDiesemGeraet = (v: Vorhanden, geraet: string, zuletzt: string | undefined) => v.marke?.geraet === geraet || (!v.marke?.geraet && v.name === zuletzt);
/** Halbfertige eines anderen Geräts: es könnte noch schreiben – erst nach einem Tag. */
export const halbfertigDarfWeg = (v: Vorhanden, geraet: string, jetzt = Date.now()) => !v.marke?.geraet || v.marke.geraet === geraet || jetzt - Date.parse(v.marke.erstellt) >= 24 * HALBFERTIG_MS;
/** Fehlen in der neuen Sicherung Originale, bleibt jede ältere liegen – darin können sie noch stecken. Einzige Ausnahme: der älteren fehlten GENAU dieselben (sonst läge jeden Tag
 *  eine weitere volle Kopie da, bis der Speicher voll ist). */
export const bleibtWegenFehlender = (v: Vorhanden, fehlt: string) => !!fehlt && v.marke?.fertig !== false && v.marke?.fehlt !== fehlt;
/** Dieselbe Einrichtung (gleicher Ort, gleicher Beginn)? Wechselt der Speicher während eines Laufs, darf dessen Ergebnis nicht am neuen stehen. */
export const gleicheEinrichtung = (a: { kennung: string; ort: string | null; name: string; angelegt: string }, b: typeof a | null | undefined) => Boolean(b && a.kennung === b.kennung && a.ort === b.ort && a.name === b.name && a.angelegt === b.angelegt);
export type Letzte = { zeit: string; ordner: string; ok: boolean; grund?: string; fingerabdruck: string; nichtErreichbar?: boolean; /** 2.28.144: der Datenträger fiel während der Sicherung weg */ ausgefallen?: boolean; /** 2.28.160: was schon dort liegt, bleibt – der nächste Lauf macht weiter */ weiter?: boolean; /** 2.28.152: nicht der gewählte Speicher, sondern der Pro-Tresor mit den Unterlagen war das Hindernis */ quelle?: Quelle; /** 2.28.144: so viele Dateien wurden zurückgelesen und geprüft */ dateien?: number; /** 2.28.144: so viele Unterlagen des Registers haben keine Datei mehr (und liegen darum nicht in dieser Sicherung) */ fehlen?: number; /** die ersten davon beim Namen */ fehlenNamen?: string[] } | null;

/** Soll jetzt von selbst gesichert werden? Nur mit Daten, nur bei Änderung seit der letzten gelungenen Sicherung, höchstens einmal je Abstand – gerechnet ab der letzten GELUNGENEN Sicherung.
 *  Nach einem Fehlschlag zählt nur die kurze Pause (`pause`, sonst ein Tag): bei „einmal im Monat“ hieße ein Fehlversuch sonst einen Monat lang keine Sicherung. */
export function jetztFaellig(a: { letzte: Letzte; letzteGelungen: Letzte; fingerabdruck: string; hatDaten: boolean; jetzt: number; abstand?: Abstand; /** Wartezeit nach einem Fehlschlag (ms), siehe abstandNach */ pause?: number; /** neue Unterlagen seit der letzten gelungenen Sicherung */ neu?: number }): boolean {
  const abstand = a.abstand ?? ABSTAND_VORGABE, g = a.letzteGelungen;
  if (!a.hatDaten || (abstand === "hand" && !gleichSichern(abstand, a.neu || 0))) return false;
  if (g && g.fingerabdruck === a.fingerabdruck) return false;
  if (falsch("versuch") /* nur Gegenprobe: Abstand ab dem letzten Versuch */ && a.letzte) return a.jetzt >= naechsteAb(a.letzte.zeit, abstand)!;
  if (a.letzte && !a.letzte.ok) { const seit = a.jetzt - Date.parse(a.letzte.zeit); return !(seit < (a.pause ?? NACH_FEHLSCHLAG_MS)) || inDerZukunft(a.letzte.zeit, a.jetzt); }
  if (!g || !Number.isFinite(Date.parse(g.zeit)) || inDerZukunft(g.zeit, a.jetzt) || gleichSichern(abstand, a.neu || 0)) return true;
  return a.jetzt >= naechsteAb(g.zeit, abstand)!;
}

/** 29.12.2026: Abstand nach einem Fehlschlag. Fehlte der Speicher nur, geht es sofort los, sobald er da ist. Brach er aber mitten im Schreiben weg (oder war das Gerät zu langsam),
 *  hieß das bisher auch „sofort“ – unter Last begann die volle Sicherung alle paar Minuten von vorn. Dann erst nach einer Stunde. */
export const NACH_AUSFALL_MS = 60 * 60 * 1000;
/** 2.28.160: liegt eine angefangene, verschlüsselte Sicherung da, macht der nächste Lauf dort weiter und beginnt nicht von vorn. Dann genügt eine kurze Pause. */
export const NACH_AUSFALL_WEITER_MS = 2 * 60 * 1000; const pauseNachAusfall = (l: Letzte) => l?.weiter ? NACH_AUSFALL_WEITER_MS : NACH_AUSFALL_MS;
/** Welche angefangene Sicherung wird fortgesetzt? Nur die dieses Geräts und dieser Einrichtung, verschlüsselt (nur dort beweist das Entschlüsseln, dass eine Datei heil ist); die mit den meisten Dateien. */
export const fortsetzbar = (vorhanden: Vorhanden[], a: { kennung: string; geraet: string; verschluesselt: boolean }): Vorhanden[] => a.verschluesselt ? vorhanden.filter(({ name, marke: m }) => istSicherungsName(name) && !!m && m.fertig === false && m.ziel === "zweit" && m.verschluesselt && m.kennung === a.kennung && m.geraet === a.geraet).sort((x, y) => y.marke!.erstellt.localeCompare(x.marke!.erstellt)) : [];
export const abstandNach = (letzte: Letzte, wiederDa: boolean): number | undefined => letzte && !letzte.ok && letzte.quelle ? NACH_AUSFALL_MS : wiederDa ? letzte?.ausgefallen ? pauseNachAusfall(letzte) : 0 : undefined;
/** 29.12.2026 (Tablet: die App wurde während der Sicherung immer wieder beendet und begann bei jedem Öffnen von vorn): ein begonnener Lauf wird VOR dem ersten Schreiben
 *  gemerkt. Steht er beim nächsten Öffnen noch da, wurde er unterbrochen – von selbst beginnt dann erst nach vier Stunden wieder etwas; „Jetzt sichern“ geht immer. */
export type Versuch = { beginn: string; /** zweit = der gewählte Speicher (zählt), geraet = nur noch die Kopie auf dem Gerät */ schritt: Ziel; auto: boolean };
export const NACH_ABBRUCH_MS = 4 * 60 * 60 * 1000;
export function versuchLesen(text: string | null): Versuch | null { try { const v = JSON.parse(text || "null") as Versuch | null; return v && Number.isFinite(Date.parse(v.beginn)) && (v.schritt === "zweit" || v.schritt === "geraet") ? v : null; } catch { return null; } }
/** Darf jetzt etwas von selbst beginnen? (`offen`: nicht beendeter Lauf, `letzte`: letztes Ergebnis) */
export function vonSelbstErlaubt(offen: Versuch | null, letzte: Letzte, jetzt: number): boolean {
  if (offen) { const seit = jetzt - Date.parse(offen.beginn); if (seit >= 0 && seit < NACH_ABBRUCH_MS) return false; }
  if (letzte && !letzte.ok && letzte.ausgefallen) { const seit = jetzt - Date.parse(letzte.zeit); if (seit >= 0 && seit < pauseNachAusfall(letzte)) return false; }
  return true;
}
/** 2.28.152 (Gerätebefund 30.12.2026: „Sicherung auf „USB-Speicher“ nicht gelungen: Der gewählte Pro-Tresor ist nicht verfügbar“ – die SSD war in Ordnung, der Tresor auf der SD-Karte
 *  war nach dem Öffnen nur noch gesperrt; „Beheben“ führte dann zu „Anderen Speicher wählen“). Was am Tresor liegt, steht nie als Fehler des Speichers da. */
export type Quelle = "gesperrt" | "weg" | "sonst";
export function quelleVonCode(code: string): Quelle | null {
  if (!/TRESOR_/.test(code)) return null;
  if (/TRESOR_GESPERRT/.test(code)) return "gesperrt";
  return /^(FA_TRESOR_(NICHT_ERREICHBAR|NICHT_VERBUNDEN|FREIGABE_FEHLT|FREMDE_KENNUNG|UMGEZOGEN)|TRESOR_ORDNER_NICHT_ERREICHBAR)$/.test(code) ? "weg" : "sonst";
}
/** `grund`: verständlicher Satz zu einem anderen Tresor-Fehler. */
export const quelleSatz = (q: Quelle, grund = "") => q === "gesperrt" ? "Noch nicht gesichert: Der Pro-Tresor mit deinen Unterlagen ist gesperrt. Bitte entsperren, dann „Jetzt sichern“."
  : q === "weg" ? "Noch nicht gesichert: Der Pro-Tresor mit deinen Unterlagen ist gerade nicht erreichbar. Der Speicher für die Sicherung ist in Ordnung."
  : `Nicht gesichert, weil eine Unterlage im Pro-Tresor nicht zu lesen war.${grund ? ` ${grund}` : ""}`;
/** Wann etwas von selbst beginnen darf (Klaus 30.12.2026: nicht, wenn man die App öffnet und arbeiten will, sondern wenn man sie schließt): beim Verlassen, sonst nach längerer Ruhe in der offenen App. */
export const RUHE_MS = 10 * 60 * 1000;
export const ruhigGenug = (letzteEingabe: number, jetzt: number) => jetzt - letzteEingabe >= RUHE_MS;
export const UNTERBROCHEN_SATZ = "Die letzte Sicherung wurde unterbrochen · Jetzt sichern";
export const PAUSIERT_SATZ = "Hier sind viel weniger Unterlagen als in der letzten Sicherung, darum sichert die App nicht von selbst · Jetzt sichern";
/** Steht der jetzige Stand der Akte schon unverändert in der letzten guten Kopie? Dann wird sie nicht noch einmal geschrieben. */
export const kopieAktuell = (letzte: Letzte | undefined, fingerabdruckJetzt: string) => !!letzte?.ok && !letzte.fehlen && !!letzte.ordner && letzte.fingerabdruck === fingerabdruckJetzt;
/** 29.12.2026 (derselbe Speicher wurde neu gewählt, während die Sicherung lief: ihr Ergebnis galt als fremd, die Karte sagte „noch keine Sicherung dort“ und es folgte ein voller zweiter Lauf):
 *  liegt am gewählten Speicher schon eine fertige Sicherung dieses Geräts und dieser Einrichtung mit genau diesem Stand? Neueste zuerst; Kopf und Dateien prüft die App danach. */
export const schonDort = (vorhanden: Vorhanden[], a: { kennung: string; geraet: string; verschluesselt: boolean; stand: string }): Vorhanden[] => vorhanden.filter(({ marke: m }) => !!m && m.ziel === "zweit" && m.fertig === true && !m.fehlt && m.kennung === a.kennung && !!m.geraet && m.geraet === a.geraet && m.verschluesselt === a.verschluesselt && !!m.stand && m.stand === a.stand).sort((x, y) => y.marke!.erstellt.localeCompare(x.marke!.erstellt));
/** Fingerabdruck des Akten-Stands: ändert sich bei jeder gespeicherten Änderung (Register-Zeitstempel, Anzahl). */
export const fingerabdruck = (s: { updatedAt: string; documentCount: number; recordCount?: number }) => `${s.updatedAt}|${s.documentCount}|${s.recordCount ?? ""}`;

/** Ein Satz zum Zustand (Block 1). */
export function zustandSatz(a: { eingerichtet: boolean; name?: string; letzte: Letzte; letzteGelungen: Letzte; jetzt: number }): string {
  if (!a.eingerichtet) return "Noch kein zweiter Ort gewählt.";
  if (a.letzte && !a.letzte.ok) return `Letzte Sicherung nicht gelungen: ${a.letzte.grund || "unbekannter Grund"}`;
  if (!a.letzteGelungen) return `„${a.name}“ gewählt · noch keine Sicherung dort.`;
  const tage = Math.floor((a.jetzt - Date.parse(a.letzteGelungen.zeit)) / 86400000);
  const wann = tage <= 0 ? "heute" : tage === 1 ? "gestern" : `vor ${tage} Tagen`;
  return `„${a.name}“ · zuletzt gesichert ${wann}.`;
}

/** Brief 2026-12-08 Punkt 10: wie ein Fehlschlag in der Meldung heißt – immer mit Grund. */
/** 2.28.115 Block H (Klaus 10.12.: erster Versuch vor „Zulassen“ blieb als „nicht gelungen“ stehen): fehlt nur die Freigabe des Ordners,
 *  heißt es „Zugriff auf „…“ fehlt – bitte zulassen“ statt eines Fehlers. */
export function zugriffFehlt(grund?: string): boolean {
  const g = grund || ""; // „nicht erreichbar … oder die Freigabe fehlt“ (Stick abgezogen) ist kein Zugriffsfehler – das ist der ruhige Hinweis
  return !/nicht (mehr )?erreichbar/i.test(g) && /NotAllowed|Security ?Error|permission|Zugriff verweigert|kein Zugriff|nicht freigegeben|Berechtigung fehlt/i.test(g);
}
export const zugriffSatz = (name?: string) => `Zugriff auf „${name || "den Speicher"}“ fehlt – bitte zulassen.`;
export function fehlschlagText(z: { nichtErreichbar?: boolean; grund?: string }) {
  if (z.nichtErreichbar) return "ist nicht erreichbar";
  const grund = (z.grund || "").trim().replace(/\.$/, "");
  return grund ? `ging nicht: ${grund}` : "ging nicht (ohne Angabe eines Grundes)";
}
/** 2.28.144 (am Gerät gesehen: grün „gesichert gestern“, obwohl 556 Unterlagen neu waren): was seit dem BEGINN der letzten gelungenen Sicherung dazukam. Der gemerkte Fingerabdruck
 *  stammt von diesem Beginn, was während des Laufs dazukam, zählt also als neu. */
export type SeitSicherung = { geaendert: boolean; neu: number };
export function seitSicherung(gelungen: Letzte, jetzt: { fingerabdruck: string; hinzugefuegt: readonly string[] }): SeitSicherung | null {
  if (!gelungen) return null; if (gelungen.fingerabdruck === jetzt.fingerabdruck) return { geaendert: false, neu: 0 };
  const beginn = gelungen.fingerabdruck.split("|")[0]; return { geaendert: true, neu: jetzt.hinzugefuegt.filter((am) => am > beginn).length };
}
export const seitSicherungSatz = (s: SeitSicherung, wann: string): string => !s.geaendert ? "" : s.neu ? `${s.neu} ${s.neu === 1 ? "Unterlage" : "Unterlagen"} seit der letzten Sicherung (${wann}) neu · Jetzt sichern` : `Seit der letzten Sicherung (${wann}) hat sich etwas geändert · Jetzt sichern`;
/** „2 Originale fehlen in deiner Akte: „A“, „B“.“ */
/** 2.28.145: auch „… fehlen oder sind beschädigt …“, wenn leere oder veränderte Dateien dabei sind (die stehen vorn, `fehlendeOriginale`). */
const BESCHAEDIGT = /\((leere Datei|Datei verändert)\)$/;
export const fehlenSatz = (namen: readonly string[], n: number) => `${n} ${!namen.some((x) => BESCHAEDIGT.test(x)) ? n === 1 ? "Original fehlt" : "Originale fehlen" : n === 1 ? "Original ist beschädigt" : "Originale fehlen oder sind beschädigt"} in deiner Akte: ${namen.slice(0, 3).map((x) => `„${x}“`).join(", ")}${n > 3 ? ` und ${n - 3} weitere` : ""}.`;
/** 2.28.145: „Anhalten“ in der Mitteilung ist kein Fehler des Speichers. */
export const angehalten = (grund?: string) => /^Von dir angehalten/.test(grund || "");
export const ANGEHALTEN_SATZ = "Sicherung von dir angehalten – sie ist unvollständig und zählt nicht · Jetzt sichern";
export const ZURUECK_SATZ = "Dateien, die in der letzten Sicherung fehlten, sind wieder in der Akte · Jetzt sichern";
export const zukunftSatz = (zeit: string) => `Die letzte Sicherung trägt ein Datum in der Zukunft (${new Date(zeit).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" })}). Bitte die Uhr dieses Geräts prüfen · Jetzt sichern`;
export const nichtGeprueftSatz = (wann: string) => `Zuletzt gesichert ${wann}. Ob seitdem etwas neu ist, konnte nicht geprüft werden.`;
export const ausgefallenSatz = (name?: string, weiter?: boolean) => `„${(name || "Der Speicher").split(" › ")[0]}“ war während der Sicherung nicht mehr erreichbar – bitte einstecken und noch einmal sichern.${weiter ? " Es geht dort weiter, wo sie stehen blieb." : ""}`;
export type Ampel = { stufe: "leer" | "gut" | "hinweis" | "rot"; satz: string; /** nächster Klick bei „Beheben“ */ ziel: "waehlen" | "jetzt" | "anderer" | "fehlen" | "tresor"; /** 2.28.160: im Pro-Tresor ist etwas nicht lesbar – kein altes Datum, sondern ein Schaden */ schaden?: true };
const wannText = (iso: string, jetzt: number) => {
  const d = new Date(iso); const tage = Math.floor((new Date(jetzt).setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5);
  const uhr = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  return tage <= 0 ? `heute ${uhr}` : tage === 1 ? `gestern ${uhr}` : `vor ${tage} Tagen`;
};
/** „Nicht erreichbar“ ist ein ruhiger Hinweis (2.28.102). Ein Fehlschlag aus einer älteren Fassung trägt die Marke `nichtErreichbar` noch
 *  nicht, nur den Satz „… ist gerade nicht erreichbar …“ – nach dem Update stand er darum rot da (Klaus 07.12.2026 in der Privaten Akte,
 *  dort 0.9.39 `letzteLesen`). Hier wird die Marke beim Lesen nachgetragen; dann sieht die App auch still nach, ob der Speicher wieder da ist. */
export function letzteLesen(l: Letzte): Letzte {
  if (l && !l.ok && !l.quelle && /^Der gewählte Pro-Tresor ist nicht verfügbar/.test(l.grund || "")) return { ...l, quelle: "weg", grund: quelleSatz("weg") }; // so stand es bis 2.28.151 da
  if (!l || l.ok || l.nichtErreichbar || l.quelle || !/nicht erreichbar/i.test(l.grund || "")) return l;
  return { ...l, nichtErreichbar: true };
}
/** Ein Ordner, der selbst ein Backup ist (Vorbild Private Akte 0.9.39 `istBackupOrdner`, Klaus 07.12.2026: alter Backup-Ordner als
 *  Speicher gewählt → Backup im Backup): eine Vollsicherung der Familienakte, ein Backup der Privaten Akte, oder ein Ordner mit der
 *  Kennungsdatei einer Sicherung. Der feste Ordner „Familienakte_Backup“ selbst ist kein Backup, sondern der Speicherplatz (wird weiterbenutzt). */
export const BACKUP_NAME = /^((familienakte|private-akte)_vollsicherung_.+|privatakte_backup_.+)$/i;
export const istBackupName = (name: string) => BACKUP_NAME.test(name);
export const BACKUP_IM_BACKUP = (name: string) => `„${name}“ ist selbst ein Backup. Bitte den Speicher wählen, auf dem es liegt (z. B. den USB-Stick oder die Festplatte selbst) – kein Backup im Backup.`;
/** Ein Satz oben auf der Karte „Deine Akte ist sicher“: grün, ruhiger Hinweis oder rot (nur dann „Beheben“). 2.28.161: fehlten in der letzten gelungenen Sicherung Dateien und kamen sie nicht zurück, ist Rot kein altes
 *  Datum, auch wenn der Speicher gerade nicht steckt – `schaden` hält es rot, wenn ein anderes Gerät gesichert hat (Fund HS-WPP 31.12.2026). */
export function sicherungsAmpel(a: Parameters<typeof ampelRechnen>[0]): Ampel {
  const r = ampelRechnen(a), g = a.letzteGelungen; return r.stufe === "rot" && r.ziel !== "fehlen" && g?.fehlen && !(a.zurueckgelegt && a.zurueckgelegt > g.zeit) ? { ...r, schaden: true } : r;
}
function ampelRechnen(a: { eingerichtet: boolean; name?: string; letzte: Letzte; letzteGelungen: Letzte; angelegt?: string | null; geraetOk?: string | null; jetzt: number; /** 2.28.145: wann fehlende oder beschädigte Dateien zuletzt aus einer Sicherung zurückkamen */ zurueckgelegt?: string | null; /** 2.28.169: gewählter Abstand, danach richtet sich, ab wann es rot wird (fehlt er: die Vorgabe) */ abstand?: Abstand; /** ein Lauf auf den gewählten Speicher wurde nicht zu Ende gebracht */ unterbrochen?: boolean; /** von selbst wird nicht gesichert: viel weniger Unterlagen als in der letzten Sicherung */ pausiert?: boolean; /** 2.28.144: heutiger Stand der Akte; null = nicht lesbar, dann nie grün. Nur wer die Farbe „gut“ nicht zeigt (Einrichten-Leiste: rot ja/nein), lässt ihn weg. */ stand?: SeitSicherung | null }): Ampel {
  if (!a.eingerichtet) return { stufe: "leer", satz: "Noch kein Speicher für die Sicherung gewählt.", ziel: "waehlen" };
  a = { ...a, letzte: letzteLesen(a.letzte) }; const wahl = a.abstand ?? ABSTAND_VORGABE, hand = wahl === "hand", rotAb = rotNachTagen(wahl) ?? Infinity; if (hand && a.pausiert) a = { ...a, pausiert: false }; // von selbst sichert hier ohnehin nichts
  if (a.unterbrochen || a.pausiert) { // ruhig, solange die letzte Sicherung frisch ist; Rot überdeckt es nie
    const { unterbrochen: _u, pausiert: _p, ...sonst } = a; void _u; void _p; const ohne = ampelRechnen(sonst), beginn = Date.parse(a.letzteGelungen?.zeit || a.angelegt || ""), tage = Math.floor((a.jetzt - beginn) / 864e5), satz = a.unterbrochen ? UNTERBROCHEN_SATZ : PAUSIERT_SATZ;
    if (ohne.stufe === "rot") return ohne; return Number.isFinite(beginn) && tage >= rotAb ? { stufe: "rot", ziel: "jetzt", satz: `Seit ${tage} Tagen nicht gesichert. ${satz}` } : { stufe: "hinweis", ziel: "jetzt", satz };
  }
  const seit = Date.parse(a.letzteGelungen?.zeit || a.angelegt || "");
  const alt = !hand && (!Number.isFinite(seit) || a.jetzt - seit > rotAb * 864e5);
  if (a.letzte && !a.letzte.ok) {
    const tage = Number.isFinite(seit) ? Math.max(1, Math.floor((a.jetzt - seit) / 864e5)) : rotAb;
    if (a.letzte.quelle) return { stufe: alt || a.letzte.quelle === "sonst" ? "rot" : "hinweis", ziel: a.letzte.quelle === "gesperrt" ? "tresor" : "jetzt", ...(a.letzte.quelle === "sonst" ? { schaden: true as const } : {}), satz: `${alt ? `Seit ${tage} Tagen nicht gesichert. ` : ""}${a.letzte.grund || quelleSatz(a.letzte.quelle)}` };
    if (a.letzte.ausgefallen) return { stufe: "rot", ziel: "jetzt", satz: `${ausgefallenSatz(a.name, a.letzte.weiter)}${a.geraetOk ? ` Auf dem Gerät ist gesichert (${wannText(a.geraetOk, a.jetzt)}).` : ""}` };
    if (a.letzte.nichtErreichbar) {
      if (!alt) return { stufe: "hinweis", ziel: "jetzt", satz: `„${(a.name || "").split(" › ")[0]}“ nicht eingesteckt – ${hand ? "bitte einstecken, dann „Jetzt sichern“" : "sichert beim nächsten Einstecken"}.${a.geraetOk ? ` Auf dem Gerät ist gesichert (${wannText(a.geraetOk, a.jetzt)}).` : ""}` };
      return { stufe: "rot", ziel: "jetzt", satz: `Sicherung auf „${a.name}“ ist seit ${tage} Tagen nicht gelungen.` };
    }
    if (angehalten(a.letzte.grund)) return { stufe: alt ? "rot" : "hinweis", ziel: "jetzt", satz: ANGEHALTEN_SATZ };
    if (zugriffFehlt(a.letzte.grund)) return { stufe: "rot", ziel: "jetzt", satz: zugriffSatz(a.name) };
    return { stufe: "rot", ziel: "anderer", satz: `Sicherung auf „${a.name}“ nicht gelungen: ${a.letzte.grund || "unbekannter Grund"}` };
  }
  const tageOhne = Number.isFinite(seit) ? Math.floor((a.jetzt - seit) / 864e5) : 0; // 2.28.153: beginnt beim Verlassen nie eine Sicherung (Tresor zu, Android lässt den Dienst nicht zu), gibt es keinen gescheiterten Lauf – nach `rotNachTagen` mit Änderungen steht es trotzdem rot da
  const lange = hand && tageOhne >= HAND_ERINNERN_TAGE; // nur von Hand: nie rot, aber nach einem Monat steht da, wie lange es her ist
  if (!a.letzteGelungen) return { stufe: tageOhne >= rotAb ? "rot" : "hinweis", ziel: "jetzt", satz: `„${a.name}“ gewählt – ${tageOhne >= rotAb || lange ? `seit ${tageOhne} Tagen` : "noch"} keine Sicherung dort.` };
  if (a.letzteGelungen.fehlen && a.zurueckgelegt && a.zurueckgelegt > a.letzteGelungen.zeit) return { stufe: "hinweis", ziel: "jetzt", satz: ZURUECK_SATZ };
  if (a.letzteGelungen.fehlen) return { stufe: "rot", ziel: "fehlen", satz: `Gesichert ${wannText(a.letzteGelungen.zeit, a.jetzt)}, aber ${fehlenSatz(a.letzteGelungen.fehlenNamen || [], a.letzteGelungen.fehlen)} Ältere Sicherungen bleiben darum liegen.` };
  const offen = a.stand && seitSicherungSatz(a.stand, wannText(a.letzteGelungen.zeit, a.jetzt)); if (inDerZukunft(a.letzteGelungen.zeit, a.jetzt)) return { stufe: "hinweis", ziel: "jetzt", satz: zukunftSatz(a.letzteGelungen.zeit) }; if (offen && lange) return { stufe: "hinweis", ziel: "jetzt", satz: `Seit ${tageOhne} Tagen nicht gesichert. ${offen}` };
  if (offen) return tageOhne >= rotAb ? { stufe: "rot", ziel: "jetzt", satz: `Seit ${tageOhne} Tagen nicht gesichert. ${offen}` } : { stufe: "hinweis", ziel: "jetzt", satz: offen };
  if (a.stand === null) return { stufe: "hinweis", ziel: "jetzt", satz: nichtGeprueftSatz(wannText(a.letzteGelungen.zeit, a.jetzt)) };
  if (alt) return { stufe: "hinweis", ziel: "jetzt", satz: `Zuletzt gesichert ${wannText(a.letzteGelungen.zeit, a.jetzt)} – seitdem nichts geändert oder noch nicht wieder gesichert.` };
  return { stufe: "gut", ziel: "jetzt", satz: `✓ Deine Akte ist sicher – gesichert ${wannText(a.letzteGelungen.zeit, a.jetzt)}${a.letzteGelungen.dateien ? `, ${a.letzteGelungen.dateien} ${a.letzteGelungen.dateien === 1 ? "Datei" : "Dateien"} geprüft` : ""}` };
}

/** Datenträger eines Orts (lib/datentraeger.ts); null = unbekannt (dann entscheidet nur der Inhalt, `tresorordner.json`). */
export const datentraeger = (ort: string | null | undefined): string | null => ortTeile(ort)?.traeger || null;
export const gleicherDatentraeger = (a: string | null | undefined, b: string | null | undefined) => { const x = datentraeger(a), y = datentraeger(b); return Boolean(x && y && x === y); };
export const GLEICHER_SPEICHER = "Das ist derselbe Speicher wie deine Akte. Bitte einen anderen wählen (USB, Festplatte, Tabletspeicher).";
