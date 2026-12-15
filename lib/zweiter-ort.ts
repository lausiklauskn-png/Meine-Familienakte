/** 2.28.65 (Startbrief 11.11.2026, Punkt 1): Auto-Backup – reine Rechnung ohne Dateizugriff.
 *
 *  Jede selbsttätige Sicherung ist ein gewöhnliches Backup (Ordner „Familienakte_Vollsicherung_…“) mit einer
 *  Kennungsdatei `Zweiter_Ort.json`. Nur Ordner mit dieser Datei UND der Kennung dieser Einrichtung gelten als eigene
 *  Sicherung und dürfen beim Aufräumen entfernt werden – nie fremde Ordner oder Dateien, nie die gerade geschriebene.
 *  Aufbewahrung (Klaus): am zweiten Ort genau eine (die neueste), auf dem Gerät zwei; erst schreiben und prüfen, dann löschen. */

export const MARKE_DATEI = "Zweiter_Ort.json";
export const MARKE_FORMAT = "familienakte-zweiter-ort";
export const BEHALTEN = { zweit: 1, geraet: 2 } as const;
export type Ziel = keyof typeof BEHALTEN;
/** Höchstens einmal am Tag von selbst (Vorschlag im Startbrief), der Knopf „Jetzt sichern“ geht immer. */
export const AUTO_ABSTAND_MS = 24 * 60 * 60 * 1000;

/** Gleiches Muster wie im nativen Teil (Android `FamilienakteOrdnerPlugin.SICHERUNG_NAME`, Windows `FamilyFolders`). */
export const SICHERUNG_NAME = /^Familienakte_Vollsicherung_[0-9TZ_-]{10,40}(_verschluesselt)?(_[0-9]{1,3})?$/;
export const istSicherungsName = (name: string) => SICHERUNG_NAME.test(name);

export type Marke = { format: typeof MARKE_FORMAT; kennung: string; ziel: Ziel; erstellt: string; appVersion: string; verschluesselt: boolean; hinweis: string };

export function markeBauen(a: { kennung: string; ziel: Ziel; erstellt: string; appVersion: string; verschluesselt: boolean }): Marke {
  if (!/^[A-Za-z0-9-]{8,80}$/.test(a.kennung)) throw new Error("Ungültige Kennung des zweiten Orts.");
  return { format: MARKE_FORMAT, kennung: a.kennung, ziel: a.ziel, erstellt: a.erstellt, appVersion: a.appVersion, verschluesselt: a.verschluesselt,
    hinweis: "Selbsttätige Sicherung der Familienakte. Die App räumt hier nur ihre eigenen älteren Sicherungen auf (gleiche Kennung)." };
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
  const eigene = vorhanden.filter((v): v is { name: string; marke: Marke } => istSicherungsName(v.name) && !!v.marke && v.marke.ziel === "zweit")
    .sort((a, b) => String(b.marke.erstellt).localeCompare(String(a.marke.erstellt)));
  return eigene[0] || null;
}

/** Welche Ordner nach einer neuen, geprüften Sicherung entfernt werden: nur eigene (Name + Marke + Kennung), die neue bleibt,
 *  dazu die jüngsten bis zur Grenze. Alles andere bleibt unberührt. */
export function aufraeumen(vorhanden: Vorhanden[], kennung: string, neu: string, behalten: number): string[] {
  const eigene = vorhanden
    .filter((v) => v.name !== neu && istSicherungsName(v.name) && v.marke?.kennung === kennung)
    .sort((a, b) => String(b.marke!.erstellt).localeCompare(String(a.marke!.erstellt)));
  // Die neue zählt mit: von den älteren bleiben behalten − 1.
  return eigene.slice(Math.max(0, behalten - 1)).map((v) => v.name);
}

export type Letzte = { zeit: string; ordner: string; ok: boolean; grund?: string; fingerabdruck: string; nichtErreichbar?: boolean } | null;

/** Soll jetzt von selbst gesichert werden? Nur mit Daten, nur bei Änderung seit der letzten gelungenen Sicherung,
 *  höchstens einmal je Abstand. Nach einem Fehler wird beim nächsten Anlass erneut versucht (wieder höchstens einmal am Tag). */
export function jetztFaellig(a: { letzte: Letzte; letzteGelungen: Letzte; fingerabdruck: string; hatDaten: boolean; jetzt: number; abstand?: number }): boolean {
  if (!a.hatDaten) return false;
  const abstand = a.abstand ?? AUTO_ABSTAND_MS;
  if (a.letzteGelungen && a.letzteGelungen.fingerabdruck === a.fingerabdruck) return false;
  const zuletzt = a.letzte ? Date.parse(a.letzte.zeit) : NaN;
  if (Number.isFinite(zuletzt) && a.jetzt - zuletzt < abstand) return false;
  return true;
}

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

/** Sicherung einfach (Klaus 04.12.2026): rot erst, wenn so lange gar keine Sicherung außerhalb gelungen ist. */
export const ROT_TAGE = 7;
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
export type Ampel = { stufe: "leer" | "gut" | "hinweis" | "rot"; satz: string; /** nächster Klick bei „Beheben“ */ ziel: "waehlen" | "jetzt" | "anderer" };
const wannText = (iso: string, jetzt: number) => {
  const d = new Date(iso); const tage = Math.floor((new Date(jetzt).setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5);
  const uhr = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  return tage <= 0 ? `heute ${uhr}` : tage === 1 ? `gestern ${uhr}` : `vor ${tage} Tagen`;
};
/** „Nicht erreichbar“ ist ein ruhiger Hinweis (2.28.102). Ein Fehlschlag aus einer älteren Fassung trägt die Marke `nichtErreichbar` noch
 *  nicht, nur den Satz „… ist gerade nicht erreichbar …“ – nach dem Update stand er darum rot da (Klaus 07.12.2026 in der Privaten Akte,
 *  dort 0.9.39 `letzteLesen`). Hier wird die Marke beim Lesen nachgetragen; dann sieht die App auch still nach, ob der Speicher wieder da ist. */
export function letzteLesen(l: Letzte): Letzte {
  if (!l || l.ok || l.nichtErreichbar || !/nicht erreichbar/i.test(l.grund || "")) return l;
  return { ...l, nichtErreichbar: true };
}
/** Ein Ordner, der selbst ein Backup ist (Vorbild Private Akte 0.9.39 `istBackupOrdner`, Klaus 07.12.2026: alter Backup-Ordner als
 *  Speicher gewählt → Backup im Backup): eine Vollsicherung der Familienakte, ein Backup der Privaten Akte, oder ein Ordner mit der
 *  Kennungsdatei einer Sicherung. Der feste Ordner „Familienakte_Backup“ selbst ist kein Backup, sondern der Speicherplatz (wird weiterbenutzt). */
export const BACKUP_NAME = /^(familienakte_vollsicherung_.+|privatakte_backup_.+)$/i;
export const istBackupName = (name: string) => BACKUP_NAME.test(name);
export const BACKUP_IM_BACKUP = (name: string) => `„${name}“ ist selbst ein Backup. Bitte den Speicher wählen, auf dem es liegt (z. B. den USB-Stick oder die Festplatte selbst) – kein Backup im Backup.`;
/** Ein Satz oben auf der Karte „Deine Akte ist sicher“: grün, ruhiger Hinweis oder rot (nur dann „Beheben“). */
export function sicherungsAmpel(a: { eingerichtet: boolean; name?: string; letzte: Letzte; letzteGelungen: Letzte; angelegt?: string | null; geraetOk?: string | null; jetzt: number }): Ampel {
  if (!a.eingerichtet) return { stufe: "leer", satz: "Noch kein Speicher für die Sicherung gewählt.", ziel: "waehlen" };
  a = { ...a, letzte: letzteLesen(a.letzte) };
  const seit = Date.parse(a.letzteGelungen?.zeit || a.angelegt || "");
  const alt = !Number.isFinite(seit) || a.jetzt - seit > ROT_TAGE * 864e5;
  if (a.letzte && !a.letzte.ok) {
    const tage = Number.isFinite(seit) ? Math.max(1, Math.floor((a.jetzt - seit) / 864e5)) : ROT_TAGE;
    if (a.letzte.nichtErreichbar) {
      if (!alt) return { stufe: "hinweis", ziel: "jetzt", satz: `„${a.name}“ nicht eingesteckt – sichert beim nächsten Einstecken.${a.geraetOk ? ` Auf dem Gerät ist gesichert (${wannText(a.geraetOk, a.jetzt)}).` : ""}` };
      return { stufe: "rot", ziel: "jetzt", satz: `Sicherung auf „${a.name}“ ist seit ${tage} Tagen nicht gelungen.` };
    }
    if (zugriffFehlt(a.letzte.grund)) return { stufe: "rot", ziel: "jetzt", satz: zugriffSatz(a.name) };
    return { stufe: "rot", ziel: "anderer", satz: `Sicherung auf „${a.name}“ nicht gelungen: ${a.letzte.grund || "unbekannter Grund"}` };
  }
  if (!a.letzteGelungen) return { stufe: "hinweis", ziel: "jetzt", satz: `„${a.name}“ gewählt – noch keine Sicherung dort.` };
  if (alt) return { stufe: "hinweis", ziel: "jetzt", satz: `Zuletzt gesichert ${wannText(a.letzteGelungen.zeit, a.jetzt)} – seitdem nichts geändert oder noch nicht wieder gesichert.` };
  return { stufe: "gut", ziel: "jetzt", satz: `✓ Deine Akte ist sicher – gesichert ${wannText(a.letzteGelungen.zeit, a.jetzt)}` };
}

/** Datenträger eines Orts: Android-Baum-URI (…/tree/3039-3234%3A…), Anzeige des Pro-Tresors („SD/USB (3039-3234)/…“, „Gerät/…“)
 *  oder Windows-Pfad („E:\…“). null = unbekannt (dann entscheidet nur der Inhalt, `tresorordner.json`). */
export function datentraeger(ort: string | null | undefined): string | null {
  if (!ort) return null;
  let s = ort; try { s = decodeURIComponent(ort); } catch { /* so lassen */ }
  const baum = s.match(/\/(?:tree|document)\/([^/:]+):/); if (baum) return baum[1].toLowerCase();
  const sd = s.match(/^SD\/USB \(([^)]+)\)/); if (sd) return sd[1].toLowerCase();
  if (/^Gerät(\/|$)/.test(s)) return "primary";
  const lw = s.match(/^([A-Za-z]):[\\/]/); if (lw) return `${lw[1].toLowerCase()}:`;
  return null;
}
export const gleicherDatentraeger = (a: string | null | undefined, b: string | null | undefined) => { const x = datentraeger(a), y = datentraeger(b); return Boolean(x && y && x === y); };
export const GLEICHER_SPEICHER = "Das ist derselbe Speicher wie deine Akte. Bitte einen anderen wählen (USB, Festplatte, Tabletspeicher).";
/** „SD/USB (3039-3234)/Family_Projekt_de“ → „SD-Karte/USB · Family_Projekt_de“ (nur Anzeige). */
export function ortFreundlich(ort: string | null | undefined): string {
  if (!ort) return "";
  const sd = ort.match(/^SD\/USB \([^)]+\)\/?(.*)$/); if (sd) return `SD-Karte/USB${sd[1] ? ` · ${sd[1]}` : ""}`;
  const g = ort.match(/^Gerät\/?(.*)$/); if (g) return `Gerätespeicher${g[1] ? ` · ${g[1]}` : ""}`;
  return ort.replace(/^content:\/\/[^/]+\/(tree\/)?/, "");
}
