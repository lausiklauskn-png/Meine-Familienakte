/** 2.28.65 (Startbrief 11.11.2026, Punkte 1 und 2): Auto-Backup.
 *
 *  Einmal einrichten: Ordner wählen (OneDrive-Ordner am PC, USB-Stick, SD-Karte, Netzordner …), verschlüsselt (Vorgabe) oder
 *  lesbar, „Nur sichern“ (Vorgabe) oder „Synchron halten“ (gemeinsame Festplatte im selben Ordner, Sicherung läuft trotzdem mit).
 *  Danach von selbst, wenn sich etwas geändert hat (so oft wie gewählt: ABSTAENDE, ab Werk alle 3 Tage), und auf Knopf. Jede Sicherung ist eine gewöhnliche
 *  Backup mit Kennungsdatei. Reihenfolge immer: neu schreiben → zurücklesen und prüfen → erst dann alte eigene entfernen.
 *  Am zweiten Ort bleibt eine, auf dem Gerät (App-Speicher) seit 2.28.144 auch nur eine. Schlüssel und Ort merkt sich nur dieses Gerät. */
import { abstandVon, type Abstand, fortsetzbar, BACKUP_IM_BACKUP, BEHALTEN, bleibtWegenFehlender, GLEICHER_SPEICHER, MARKE_DATEI, aufraeumen, istBackupName, letzteLesen, gleicherDatentraeger, fingerabdruck, gleicheEinrichtung, halbfertigDarfWeg, HALBFERTIG_MS, platzReicht, platzHinweis, vonDiesemGeraet, seitSicherung, istSicherungsName, jetztFaellig, versuchLesen, vonSelbstErlaubt, type Versuch, abstandNach, kopieAktuell, schonDort, markeBauen, markeLesen, juengsteEinrichtung, quelleSatz, quelleVonCode, RUHE_MS, type Letzte, type Quelle, type SeitSicherung, type Vorhanden, type Ziel } from "../lib/zweiter-ort";
import { vorgangEnde, vorgangMelden } from "../lib/hintergrund";
import { sicherungProzent, sicherungStandText } from "../lib/sicherung-stand";
import { datentraegerLaden, ortText } from "./datentraeger";
import { notfallErneuern, schluesselExportieren, schluesselImportieren, tresorAnlegen, tresorOeffnen, type SicherungsKopf } from "../lib/sicherung-krypto";
import { altePasst, bestandGelesen, bestandVerloren, bestandZurueck, darfSelbstSichern, erwartet, geschrumpft, vollste, zahlAusFingerabdruck, type Bestand } from "../lib/bestand";
import { androidApp, bestandMerker, bestandSetzen, geloeschtLautProtokoll, sicherungAufgehoben, standGewechselt, type LocalVaultData, isBrowserVault, registerRettung, rettungBelegeSetzen, sicherungAnsehen, type RegisterRettung, fileChecksum, folderPickerSupported, getVaultSummary, istProTresorOrdner, readLocalVaultData, sicherungEnthalten, sicherungNachpruefen, writeFullFamilyBackup, type SicherungsFortschritt } from "./local-vault";
import { fristAbgelaufen, mitFrist, NativerOrdner, istNativerOrdner, ordnerFehlerText, ordnerPlugin } from "./nativer-ordner";
import { BACKUP_ORDNER, festerBackupOrdner } from "../lib/backup-ordner";
import { KOPF_DATEI } from "../lib/sicherung-krypto";
import { laufwerkKopfLesen, laufwerkMerken, laufwerkOeffnen, laufwerkTx, laufwerkVergessen, laufwerkVorbereiten, ortMerken, type GemerktesLaufwerk } from "./laufwerk";
import { programmBeilegen } from "./sicherung-programm";
import { mitDienst, type Arbeit } from "./arbeit-dienst";
import { idbRootDirectory, idbStorageSupported } from "./idb-directory";
import { demoActive, workspaceName, workspaceStorage } from "../lib/demo-workspace";
import { istProOriginal, proOriginalVaultId, proTresor, proTresorMeldung, proTresorVerfuegbar, tresorFehlerCode, tresorOffen } from "./pro-tresor";

/** Sicherung einfach (Klaus 04.12.2026): ein Backup gehört auf einen anderen Datenträger als die Akte. */
export class GleicherSpeicher extends Error { constructor() { super(GLEICHER_SPEICHER); this.name = "GleicherSpeicher"; } }
/** Kein Backup im Backup (Vorbild Private Akte 0.9.39): der gewählte Ordner ist selbst eine Sicherung. */
export class BackupImBackup extends Error { constructor(name: string) { super(BACKUP_IM_BACKUP(name)); this.name = "BackupImBackup"; } }
async function hatDatei(o: FileSystemDirectoryHandle, name: string) { try { await o.getFileHandle(name); return true; } catch { return false; } }
/** Ist der gewählte Ordner selbst ein Backup? Am Namen (Vollsicherung der Familienakte, Backup der Privaten Akte) oder an der Kennungsdatei
 *  einer selbsttätigen Sicherung darin. „Familienakte_Backup“ ist der feste Speicherplatz und zählt nicht. */
export async function istBackupOrdner(o: FileSystemDirectoryHandle): Promise<boolean> {
  return istBackupName(o.name) || hatDatei(o, MARKE_DATEI);
}
async function proTresorOrt(): Promise<string | null> { try { return proTresorVerfuegbar() ? (await proTresor.zustand()).ort || null : null; } catch { return null; } }

export type Modus = "sichern" | "synchron";
export type ZweiterOrt = {
  kennung: string; name: string; ort: string | null; angelegt: string;
  verschluesselt: boolean; modus: Modus;
  /** Kopf der Sicherungen (Passwort + Notfallschlüssel eingepackt) und der gemerkte Datenschlüssel – wie bei der Festplatte. */
  kopf: SicherungsKopf | null; schluessel: string | null;
  laufwerkKennung: string | null;
  letzte: Letzte; letzteGelungen: Letzte;
  geraet: { letzte: Letzte; /** 2.28.144: zuletzt ausgelassen (kein Platz) – die letzte gute Kopie bleibt */ ausgelassen?: string } | null;
  /** Ein Arbeitsplatz (Klaus 03.12.2026): Backups gehen in den festen Ordner „Familienakte_Backup“ auf dem gewählten Speicher.
   *  Nur bei Einrichtungen ab dieser Fassung; ältere sichern weiter direkt in den gewählten Ordner (ihre Sicherungen liegen dort). */
  fest?: boolean;
  /** 2.28.169: wie oft von selbst gesichert wird. Fehlt die Angabe (alle älteren Einrichtungen), gilt die Vorgabe – gespeichert wird nur, was jemand wirklich gewählt hat. */
  abstand?: Abstand;
};
/** Wie der Ort überall heißt: „Extreme SSD › Familienakte_Backup“ (2.28.144); ohne bekannten Datenträger der Name des gewählten Ordners. */
export const zielName = (z: Pick<ZweiterOrt, "ort" | "name" | "fest">) => ortText(z.ort, z.name, z.fest ? BACKUP_ORDNER : "");
/** Während eines Laufs wurde ein anderer Speicher gewählt: dort fehlt noch die erste Sicherung. */
export const SICHERUNG_FAELLIG = "familienakte:sicherung-faellig";
export const KOPIE_GERAET = "Kopie auf diesem Gerät";
/** 2.28.144: Stand der laufenden Sicherung für die Karte und die Hintergrundzeile. `teil` von `teile`: erst der gewählte Speicher, dann die Kopie auf dem Gerät. */
export type LaufStand = { ziel: Ziel; wohin: string; teil: number; teile: number; prozent: number | null; text: string };
const SCHLUESSEL = "zweiter-ort-einstellung";
let sitzungsHandle: FileSystemDirectoryHandle | null = null;
const HANDLE = "zweiter-ort";

/** Liest die Einrichtung; ein „nicht erreichbar“ aus einer älteren Fassung bekommt dabei seine Marke (ruhiger Hinweis statt Rot, `letzteLesen`). */
export const zweiterOrtLesen = async (): Promise<ZweiterOrt | null> => {
  const z = (await laufwerkTx<ZweiterOrt | undefined>("handles", "readonly", (s) => s.get(SCHLUESSEL)).catch(() => undefined)) || null;
  return z ? { ...z, letzte: letzteLesen(z.letzte) } : null;
};
const merken = (z: ZweiterOrt) => laufwerkTx("handles", "readwrite", (s) => s.put(z, SCHLUESSEL));
/** Gewählter Abstand (ohne Angabe die Vorgabe) und die Wahl selbst. Gibt false zurück, wenn hier keine Sicherung eingerichtet ist. */
export const abstandLesen = async (): Promise<Abstand> => abstandVon(await zweiterOrtLesen());
export async function abstandSetzen(wert: Abstand): Promise<boolean> {
  const { z, fehler } = await zweiterOrtLesenGeprueft(); if (fehler) throw fehler instanceof Error ? fehler : new Error(String(fehler)); if (!z) return false;
  await merken({ ...z, abstand: wert }); window.dispatchEvent(new Event("familienakte:zweiter-ort")); return true;
}
/** 2.28.121 A5: wie zweiterOrtLesen, aber ein Lesefehler (voller Speicher) heißt nicht „nicht eingerichtet“ – die Karte bietet dann
 *  „Neu lesen“ statt „Speicher wählen“ (sonst entstand eine zweite Einrichtung mit neuer Kennung und neuem Passwort). */
export async function zweiterOrtLesenGeprueft(): Promise<{ z: ZweiterOrt | null; fehler: unknown }> {
  try { const z = (await laufwerkTx<ZweiterOrt | undefined>("handles", "readonly", (s) => s.get(SCHLUESSEL))) || null; return { z: z ? { ...z, letzte: letzteLesen(z.letzte) } : null, fehler: null }; }
  catch (e) { return { z: null, fehler: e || new Error("unbekannt") }; }
}

export type VorhandeneEinrichtung = { kennung: string; erstellt: string; verschluesselt: boolean; kopf: SicherungsKopf | null; ordner: string };
/** Liegt am gewählten Speicher (im festen Backup-Ordner oder direkt) schon eine Sicherung dieser App? Dann wird sie wieder verbunden. */
export async function vorhandeneEinrichtung(handle: FileSystemDirectoryHandle): Promise<VorhandeneEinrichtung | null> {
  for (const basis of [handle.name === BACKUP_ORDNER ? handle : await handle.getDirectoryHandle(BACKUP_ORDNER).catch(() => null), handle]) {
    if (!basis) continue;
    const j = juengsteEinrichtung(await vorhandeneSicherungen(basis).catch(() => []));
    if (!j) continue;
    let kopf: SicherungsKopf | null = null;
    if (j.marke.verschluesselt) {
      try { kopf = JSON.parse(await (await (await (await basis.getDirectoryHandle(j.name)).getFileHandle(KOPF_DATEI)).getFile()).text()) as SicherungsKopf; }
      catch { kopf = null; }
    }
    return { kennung: j.marke.kennung, erstellt: j.marke.erstellt, verschluesselt: !!j.marke.verschluesselt, kopf, ordner: j.name };
  }
  return null;
}

/** Was dieses Gerät kann – ein Satz statt eines toten Knopfs (Punkt 2). */
export function geraetKann(): { ordner: boolean; satz: string } {
  const p = ordnerPlugin();
  if (p) return { ordner: true, satz: "" };
  if (folderPickerSupported()) return { ordner: true, satz: "" };
  return { ordner: false, satz: "Diese Web-App kann hier keinen Ordner wählen. Die zweite Sicherung geht in der Pro-App (Android, Windows) oder am PC in Chrome oder Edge." };
}

/** Ordner wählen und merken (nativ: dauerhafte Freigabe; Browser: Handle). */
export async function ortWaehlen(): Promise<FileSystemDirectoryHandle> {
  const p = ordnerPlugin();
  if (p) {
    const { nativenOrdnerWaehlen } = await import("./nativer-ordner");
    return nativenOrdnerWaehlen("Zweiten Ort für die Sicherung wählen (z. B. OneDrive-Ordner, USB-Stick, SD-Karte)");
  }
  const picker = (window as Window & { showDirectoryPicker?: (o: { mode: string }) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker;
  if (!picker) throw new Error(geraetKann().satz);
  return picker({ mode: "readwrite" });
}

/** Einrichten: ein Passwort (verschlüsselt) → Kopf und Notfallschlüssel; ohne Passwort lesbar. Gibt den Notfallschlüssel zurück. */
export async function zweiterOrtEinrichten(a: { handle: FileSystemDirectoryHandle; verschluesselt: boolean; passwort: string | null; modus: Modus; appVersion: string; vorhanden?: VorhandeneEinrichtung | null }): Promise<{ ort: ZweiterOrt; notfall: string | null; synchronHinweis: string }> {
  if (demoActive()) throw new Error("In der Demo gibt es keinen zweiten Ort. Bitte zuerst die Demo verlassen.");
  if ((a.verschluesselt || a.modus === "synchron") && !a.passwort) throw new Error("Für eine verschlüsselte Sicherung braucht es ein Passwort.");
  if (await istBackupOrdner(a.handle)) throw new BackupImBackup(a.handle.name);
  const alt = await zweiterOrtLesen();
  // 2.28.121 A5: vorhandene Sicherung am Speicher → ihre Kennung und ihr Kopf (bisheriges Passwort, bisheriges Notfallblatt); nie eine zweite.
  const v = a.vorhanden || null;
  const kennung = v?.kennung || alt?.kennung || crypto.randomUUID();
  let kopf: SicherungsKopf | null = null, schluessel: string | null = null, notfall: string | null = null;
  const verschluesselt = v ? (v.verschluesselt || a.modus === "synchron") : (a.verschluesselt || a.modus === "synchron");
  if (verschluesselt && v?.kopf) {
    const daten = await tresorOeffnen(v.kopf, { passwort: a.passwort! }, true).catch(() => { throw new Error(`Am gewählten Speicher liegt schon eine Sicherung dieser Akte (vom ${new Date(v.erstellt).toLocaleDateString("de-DE")}). Das eingegebene Passwort passt nicht zu ihr – bitte ihr bisheriges Passwort eingeben. Es wird keine zweite angelegt.`); });
    kopf = v.kopf; schluessel = await schluesselExportieren(daten);
  } else if (verschluesselt) {
    const t = await tresorAnlegen(a.passwort!, { appVersion: a.appVersion, createdAt: new Date().toISOString() });
    kopf = t.kopf; notfall = t.notfall;
    schluessel = await schluesselExportieren(await tresorOeffnen(t.kopf, { passwort: a.passwort! }, true));
  }
  if (await istProTresorOrdner(a.handle)) throw new GleicherSpeicher();
  const ort = await ortMerken(a.handle, HANDLE);
  if (gleicherDatentraeger(ort, await proTresorOrt())) throw new GleicherSpeicher();
  sitzungsHandle = istNativerOrdner(a.handle) ? null : a.handle;
  const z: ZweiterOrt = { kennung, name: a.handle.name, ort, angelegt: new Date().toISOString(), verschluesselt, modus: a.modus, kopf, schluessel,
    laufwerkKennung: null, letzte: null, letzteGelungen: null, geraet: alt?.geraet || null, fest: true, ...(alt?.abstand ? { abstand: alt.abstand } : {}) }; // der gewählte Abstand gehört zum Gerät, nicht zum Speicher
  let synchronHinweis = "";
  if (a.modus === "synchron") synchronHinweis = await synchronAnschliessen(z, a.handle, a.passwort!, a.appVersion);
  if (alt?.laufwerkKennung && alt.laufwerkKennung !== z.laufwerkKennung) await laufwerkVergessen(alt.laufwerkKennung).catch(() => undefined);
  await merken(z);
  return { ort: z, notfall, synchronHinweis };
}

/** „Anderen Speicher wählen“ (Klaus 07.12.2026: verlangte ein neues Passwort und ein neues Notfallblatt; Vorbild Private Akte 0.9.39
 *  `kopie.umziehen`): nur der Ort wechselt. Kennung, Kopf der Sicherung und gemerkter Schlüssel bleiben – also dasselbe Passwort und
 *  derselbe Notfallschlüssel. Dieselben Prüfungen wie beim Einrichten (kein Backup im Backup, kein Pro-Tresor, nicht derselbe Datenträger).
 *  Ohne gemerkten Schlüssel, lesbar oder „Synchron halten“: null – dann wie bisher mit neuem Passwort einrichten. Danach sichert die Karte sofort. */
export const umziehbar = (z: ZweiterOrt | null) => Boolean(z && z.verschluesselt && z.kopf && z.schluessel && z.modus === "sichern");
export async function zweiterOrtUmziehen(handle: FileSystemDirectoryHandle): Promise<ZweiterOrt | null> {
  if (demoActive()) throw new Error("In der Demo gibt es keinen zweiten Ort. Bitte zuerst die Demo verlassen.");
  const z = await zweiterOrtLesen();
  if (!z || !umziehbar(z)) return null;
  if (await istBackupOrdner(handle)) throw new BackupImBackup(handle.name);
  if (await istProTresorOrdner(handle)) throw new GleicherSpeicher();
  const ort = await ortMerken(handle, HANDLE);
  if (gleicherDatentraeger(ort, await proTresorOrt())) throw new GleicherSpeicher();
  sitzungsHandle = istNativerOrdner(handle) ? null : handle;
  // Neuer Ort: noch keine Sicherung dort (sonst hielte der Fingerabdruck die erste selbsttätige Sicherung zurück).
  const neu: ZweiterOrt = { ...z, name: handle.name, ort, angelegt: new Date().toISOString(), letzte: null, letzteGelungen: null, fest: true };
  await merken(neu);
  window.dispatchEvent(new Event("familienakte:zweiter-ort"));
  return neu;
}

/** „Synchron halten“: gemeinsame Festplatte im gewählten Ordner. Ist dort schon eine (anderes Gerät), wird sie mit demselben
 *  Passwort verbunden; sonst mit dem Kopf der Sicherung vorbereitet (ein Passwort, ein Notfallblatt). */
async function synchronAnschliessen(z: ZweiterOrt, handle: FileSystemDirectoryHandle, passwort: string, appVersion: string): Promise<string> {
  const da = await laufwerkKopfLesen(handle);
  let g: GemerktesLaufwerk;
  if (da) {
    let r;
    try { r = await laufwerkOeffnen(handle, { passwort }); }
    catch (e) { if (e instanceof Error && e.message === "PASSWORT_FALSCH") throw new Error("Im Ordner liegt schon ein Abgleich eines anderen Geräts mit einem anderen Passwort. Bitte dort dasselbe Passwort verwenden oder „Nur sichern“ wählen."); throw e; }
    g = { kennung: r.kopf.laufwerk.kennung, name: r.kopf.laufwerk.name, ort: await ortMerken(handle, r.kopf.laufwerk.kennung), schluessel: await schluesselExportieren(r.daten), basis: {}, letzterAbgleich: null, angelegt: r.kopf.laufwerk.angelegt };
  } else {
    const r = await laufwerkVorbereiten(handle, `Synchron ${handle.name}`.slice(0, 60), passwort, appVersion, undefined, z.kopf!);
    g = { kennung: r.kopf.laufwerk.kennung, name: r.kopf.laufwerk.name, ort: await ortMerken(handle, r.kopf.laufwerk.kennung), schluessel: await schluesselExportieren(r.daten), basis: {}, letzterAbgleich: null, angelegt: r.kopf.laufwerk.angelegt };
  }
  await laufwerkMerken(g);
  z.laufwerkKennung = g.kennung;
  window.dispatchEvent(new Event("familienakte:laufwerk-pruefen"));
  return da ? "Mit dem vorhandenen Abgleich im Ordner verbunden." : "Abgleich im Ordner angelegt; andere Geräte verbinden ihn mit demselben Passwort.";
}

/** Nur die Wahl „Nur sichern“/„Synchron halten“ ändern (ohne neuen Ordner). Synchron braucht das Passwort. */
export async function modusAendern(modus: Modus, passwort: string | null, appVersion: string): Promise<{ ort: ZweiterOrt; hinweis: string }> {
  const z = await zweiterOrtLesen(); if (!z) throw new Error("Bitte zuerst einen zweiten Ort wählen.");
  if (modus === z.modus) return { ort: z, hinweis: "" };
  if (modus === "sichern") {
    if (z.laufwerkKennung) await laufwerkVergessen(z.laufwerkKennung).catch(() => undefined);
    const neu = { ...z, modus, laufwerkKennung: null }; await merken(neu);
    return { ort: neu, hinweis: "Nur sichern: der Abgleich ist auf diesem Gerät beendet, der Ordner bleibt unverändert." };
  }
  if (!z.kopf || !passwort) throw new Error("„Synchron halten“ ist immer verschlüsselt. Bitte den zweiten Ort mit Passwort neu einrichten.");
  await tresorOeffnen(z.kopf, { passwort }).catch(() => { throw new Error("Das Passwort passt nicht zur Sicherung am zweiten Ort."); });
  const handle = await ortOeffnen(z, true); if (!handle) throw new Error("Der zweite Ort ist gerade nicht erreichbar.");
  const neu = { ...z, modus };
  const hinweis = await synchronAnschliessen(neu, handle, passwort, appVersion);
  await merken(neu);
  return { ort: neu, hinweis };
}

/** Gemerkten Ort öffnen. `mitTipp` darf im Browser nach der Erlaubnis fragen; von selbst nur, wenn sie noch gilt. */
export async function ortOeffnen(z: ZweiterOrt, mitTipp: boolean): Promise<FileSystemDirectoryHandle | null> {
  const p = ordnerPlugin() as (ReturnType<typeof ordnerPlugin> & { ordnerOeffnen?: (a: { ort: string }) => Promise<{ erreichbar: boolean; token?: string; name?: string }> }) | null;
  if (p) {
    if (!z.ort || !p.ordnerOeffnen) return null;
    const r = await (mitFrist(p) as typeof p).ordnerOeffnen!({ ort: z.ort }).catch(() => ({ erreichbar: false } as { erreichbar: boolean; token?: string; name?: string }));
    return r.erreichbar && r.token ? new NativerOrdner(mitFrist(p), r.token, "", r.name || z.name) as unknown as FileSystemDirectoryHandle : null;
  }
  // In dieser Sitzung gewählt: direkt nutzen (die Erlaubnis gilt noch). Sonst den gemerkten Handle aus dem App-Speicher.
  if (sitzungsHandle) return sitzungsHandle;
  const h = await laufwerkTx<FileSystemDirectoryHandle | undefined>("handles", "readonly", (s) => s.get(HANDLE)).catch(() => undefined);
  if (!h) return null;
  const ph = h as FileSystemDirectoryHandle & { queryPermission?: (o: { mode: string }) => Promise<string>; requestPermission?: (o: { mode: string }) => Promise<string> };
  if (!ph.queryPermission) return h;
  if (await ph.queryPermission({ mode: "readwrite" }) === "granted") return h;
  if (mitTipp && ph.requestPermission && await ph.requestPermission({ mode: "readwrite" }) === "granted") return h;
  return null;
}

/** Sicherungen auf dem Gerät: nativ im App-Ordner „sicherungen“, im Browser im eigenen Dateispeicher. */
export async function geraeteOrdner(): Promise<FileSystemDirectoryHandle | null> {
  const p = ordnerPlugin() as (ReturnType<typeof ordnerPlugin> & { ordnerIntern?: (a: { name: string }) => Promise<{ token: string; name: string }> }) | null;
  if (p) { if (!p.ordnerIntern) return null; const r = await p.ordnerIntern({ name: "sicherungen" }); return new NativerOrdner(p, r.token, "", r.name) as unknown as FileSystemDirectoryHandle; }
  try {
    if (typeof navigator !== "undefined" && typeof navigator.storage?.getDirectory === "function") return await (await navigator.storage.getDirectory()).getDirectoryHandle(workspaceName("Familienakte-Sicherungen"), { create: true });
  } catch { /* weiter mit IndexedDB */ }
  return idbStorageSupported() ? idbRootDirectory(workspaceName("Familienakte-Sicherungen")) : null;
}

/** Freier Platz im Hauptspeicher; null = nicht feststellbar (dann wird wie bisher geschrieben). */
async function freierPlatz(): Promise<number | null> {
  const p = ordnerPlugin();
  if (p) { try { const r = await p.speicherplatz?.(); return typeof r?.frei === "number" ? r.frei : null; } catch { return null; } }
  try { const e = await navigator.storage?.estimate?.(); return e?.quota ? e.quota - (e.usage || 0) : null; } catch { return null; }
}
const PLATZ_MERKER = "familienakte-platz-hinweis-v1";
/** Nur in der Android-App (dort räumt das System): Satz für heute oder null. Einmal gezeigt, kommt er erst morgen wieder. */
export async function platzHinweisHeute(): Promise<string | null> {
  if (!androidApp()) return null; const heute = new Date().toLocaleDateString("sv-SE"); let zuletzt: string | null = null; try { zuletzt = localStorage.getItem(PLATZ_MERKER); } catch { /* dann zeigen */ }
  const satz = platzHinweis(await freierPlatz(), zuletzt, heute); if (satz) try { localStorage.setItem(PLATZ_MERKER, heute); } catch { /* kommt dann öfter */ } return satz;
}
/** Wie viel die Sicherungen auf diesem Gerät belegen (Bytes); null = keine oder nicht lesbar. */
export async function geraeteKopienBytes(): Promise<number | null> {
  const summe = async (o: FileSystemDirectoryHandle): Promise<number> => { let n = 0; for await (const e of (o as DirIter).values()) n += e.kind === "directory" ? await summe(e as FileSystemDirectoryHandle) : (await (e as FileSystemFileHandle).getFile()).size; return n; };
  try { const go = await geraeteOrdner(); if (!go) return null; return istNativerOrdner(go) ? await (go as unknown as NativerOrdner).groesse() : await summe(go); } catch { return null; }
}
/** Was seit dem Beginn der letzten gelungenen Sicherung neu ist (für die Ampel); null = nicht lesbar. */
/** 2.28.145: das Einlesen brachte fehlende oder beschädigte Dateien zurück – die Karte sagt dann „Jetzt sichern“ statt weiter rot „fehlt“. */
const ZURUECK_MERKER = "familienakte-dateien-zurueck-v1";
export const zurueckgelegtLesen = () => { try { return workspaceStorage.getItem(ZURUECK_MERKER); } catch { return null; } };
export function zurueckgelegtMerken() { try { workspaceStorage.setItem(ZURUECK_MERKER, new Date().toISOString()); } catch { /* dann bleibt die Karte rot, bis wieder gesichert ist */ } window.dispatchEvent(new Event("familienakte:zweiter-ort")); }
export async function standSeitSicherung(z: ZweiterOrt, akte: FileSystemDirectoryHandle): Promise<SeitSicherung | null> {
  try { const s = await getVaultSummary(akte), d = await readLocalVaultData(akte); return seitSicherung(z.letzteGelungen, { fingerabdruck: fingerabdruck({ ...s, recordCount: d.records.length }), hinzugefuegt: d.documents.filter((x) => !x.aussortiert).map((x) => x.addedAt) }); } catch { return null; }
}

type DirIter = FileSystemDirectoryHandle & { values: () => AsyncIterableIterator<FileSystemHandle> };
/** Eigene Sicherungen in einem Ordner (Name + Kennungsdatei). */
export async function vorhandeneSicherungen(ordner: FileSystemDirectoryHandle): Promise<Vorhanden[]> {
  const out: Vorhanden[] = [];
  for await (const e of (ordner as DirIter).values()) {
    if (e.kind !== "directory" || !istSicherungsName(e.name)) continue;
    let marke = null;
    try { marke = markeLesen(await (await (await (e as FileSystemDirectoryHandle).getFileHandle(MARKE_DATEI)).getFile()).text()); } catch { marke = null; }
    out.push({ name: e.name, marke });
  }
  return out;
}

/** Ältere eigene Sicherung entfernen: nativ nur über den eng begrenzten Befehl (prüft Name und Kennung selbst). */
async function entfernen(ordner: FileSystemDirectoryHandle, name: string, kennung: string) {
  if (istNativerOrdner(ordner)) {
    const p = ordnerPlugin() as (ReturnType<typeof ordnerPlugin> & { sicherungEntfernen?: (a: { token: string; pfad: string; kennung: string }) => Promise<unknown> }) | null;
    if (!p?.sicherungEntfernen) throw new Error("Diese App-Fassung kann ältere Sicherungen noch nicht aufräumen (bitte aktualisieren).");
    const basis = (ordner as unknown as NativerOrdner).pfad; // fester Backup-Ordner (03.12.2026): Pfad vom gewählten Speicher aus
    await p.sicherungEntfernen({ token: (ordner as unknown as NativerOrdner).token, pfad: basis ? `${basis}/${name}` : name, kennung });
    return;
  }
  await (ordner as FileSystemDirectoryHandle & { removeEntry: (n: string, o?: { recursive?: boolean }) => Promise<void> }).removeEntry(name, { recursive: true });
}

export type LaufErgebnis = { zweit: { ok: boolean; /** lag dort schon fertig (derselbe Speicher neu gewählt), nur noch einmal geprüft */ unveraendert?: boolean; ordner?: string; dateien?: number; /** 2.28.160: der nächste Lauf macht dort weiter */ weiter?: boolean; entfernt: number; /** ältere mit mehr Unterlagen blieben liegen */ behalten?: number; grund?: string; nichtErreichbar?: boolean; ausgefallen?: boolean; quelle?: Quelle; fehlen?: number; fehlenNamen?: string[] }; geraet: { ok: boolean; ordner?: string; entfernt: number; /** seit der letzten Kopie unverändert: nicht noch einmal geschrieben */ unveraendert?: boolean; behalten?: number; grund?: string; ausgelassen?: boolean; fehlen?: number; fehlenNamen?: string[] } };

/** Zufällige Kennung dieses Geräts, nur in der Kennungsdatei der Sicherung – sagt nichts über Gerät oder Person. */
const geraetKennung = (): string => { const k = "familienakte-sicherung-geraet-v1"; try { let id = localStorage.getItem(k); if (!id) { id = crypto.randomUUID(); localStorage.setItem(k, id); } return id; } catch { return "unbekannt"; } };
/** 2.28.144 (für die Private Akte): angefangene Sicherungen einer anderen Einrichtung am gewählten Speicher – nur ansehen; entfernt wird einzeln und nur nach Rückfrage der App. */
export async function angefangeneSicherungen(z: ZweiterOrt): Promise<{ name: string; erstellt: string; kennung: string }[]> {
  const h = await ortOeffnen(z, false).catch(() => null); if (!h) return [];
  return angefangenVon(await vorhandeneSicherungen(await festOderSo(h, z)), z);
}
const angefangenVon = (v: Vorhanden[], z: ZweiterOrt) => v.filter((x) => x.marke?.fertig === false && x.marke.ziel === "zweit" && x.marke.kennung !== z.kennung && Date.now() - Date.parse(x.marke.erstellt) >= HALBFERTIG_MS).map((x) => ({ name: x.name, erstellt: x.marke!.erstellt, kennung: x.marke!.kennung }));
export async function angefangeneEntfernen(z: ZweiterOrt, name: string): Promise<void> {
  const h = await ortOeffnen(z, true); if (!h) throw new Error("Der Speicher ist gerade nicht erreichbar.");
  const ordner = await festOderSo(h, z), a = angefangenVon(await vorhandeneSicherungen(ordner), z).find((x) => x.name === name);
  if (!a) throw new Error("Diese angefangene Sicherung gibt es nicht mehr."); await entfernen(ordner, a.name, a.kennung);
}

/** Leerer Speicher (29.12.2026): eine ältere Sicherung mit mehr Unterlagen bleibt, außer es wurde danach von Hand gelöscht (lib/bestand.ts). */
async function alteDarfWeg(ordner: FileSystemDirectoryHandle, v: Vorhanden, z: ZweiterOrt, neu: number, gesamt: number | undefined, log: LocalVaultData["auditLog"], imAppSpeicher: boolean): Promise<boolean> {
  if ((globalThis as { __bestandAlt?: boolean }).__bestandAlt) return true;
  const letzte = [z.letzteGelungen, z.geraet?.letzte].find((l) => l?.ok && l.ordner === v.name);
  const alt = v.marke?.unterlagen ?? zahlAusFingerabdruck(letzte?.fingerabdruck) ?? await ordner.getDirectoryHandle(v.name).then(sicherungAnsehen).then((f) => f?.unterlagen ?? null).catch(() => null);
  return altePasst({ neu: v.marke?.unterlagen === undefined && gesamt !== undefined ? gesamt : neu, alt, altErstellt: v.marke?.erstellt || "", bestand: imAppSpeicher ? bestandMerker() : null, lautProtokoll: geloeschtLautProtokoll(log, v.marke?.erstellt || ""), gewechselt: standGewechselt(log) });
}
export type GeraeteKopie = { name: string; erstellt: string; dateien: number | null; unterlagen: number | null; verschluesselt: boolean; ordner: FileSystemDirectoryHandle; /** Name des Speichers; fehlt er, liegt sie auf dem Gerät */ wo?: string };
/** Vollständige Sicherungen im App-Ordner dieses Geräts, die jüngste zuerst. Braucht keine Einrichtung: nur, was dort liegt. */
export async function geraeteKopien(): Promise<GeraeteKopie[]> {
  if (demoActive()) return []; const go = await geraeteOrdner().catch(() => null); if (!go) return [];
  const aus: GeraeteKopie[] = [];
  for (const v of await vorhandeneSicherungen(go).catch(() => [])) {
    if (!v.marke || v.marke.fertig === false) continue;
    const ordner = await go.getDirectoryHandle(v.name), f = await sicherungAnsehen(ordner).catch(() => null);
    if (f) aus.push({ name: v.name, erstellt: v.marke.erstellt, dateien: f.dateien, unterlagen: f.unterlagen, verschluesselt: f.verschluesselt, ordner });
  }
  return aus.sort((a, b) => b.erstellt.localeCompare(a.erstellt));
}
/** Lag hier schon etwas? Für Geräte ohne Merker: Zahl aus der letzten gelungenen Sicherung oder der Kopie auf dem Gerät (1 = ja, Zahl unbekannt). */
rettungBelegeSetzen(async () => {
  if (demoActive()) return 0; const z = await zweiterOrtLesen(), n = Math.max(0, ...[z?.letzteGelungen, z?.geraet?.letzte].map((l) => (l?.ok && zahlAusFingerabdruck(l.fingerabdruck)) || 0)); if (n) return n;
  const k = (await geraeteKopien()).find((x) => x.unterlagen !== 0); return k ? k.unterlagen || 1 : 0;
});
export type LeerStand = { /** so viele waren es vorher; 0 = unbekannt */ vorher: number; jetzt: number; am: string; /** im Ordner der Akte liegt noch mehr, als das Verzeichnis kennt */ rettung: RegisterRettung | null; kopien: GeraeteKopie[]; /** der gewählte Speicher ist gerade nicht da: dort liegt vielleicht eine neuere Sicherung */ speicherFehlt?: string | null };
/** Nach dem Öffnen, nur lesend: ist hier etwas verloren gegangen? null = nein. Belege: das Verzeichnis selbst (registerRettung), der Merker, die letzte gelungene Sicherung,
 *  eine Kopie auf dem Gerät (sie bleibt, wenn das System den Speicher der WebView räumt – auch für Geräte ohne Merker). */
export async function speicherLeerPruefen(akte: FileSystemDirectoryHandle): Promise<LeerStand | null> {
  if (demoActive()) return null;
  const eigen = isBrowserVault(akte), rettung = await registerRettung(akte);
  if (rettung) return { vorher: rettung.vorher, jetzt: rettung.jetzt, am: new Date().toISOString(), rettung, ...(eigen ? await zumHolen() : { kopien: [] }) };
  if (!eigen) return null;
  if (OHNE_BEFUND.has(akte) && bestandMerker() && !bestandMerker()!.verloren) return null; // schon nachgesehen; jedes Schreiben führt den Merker selbst nach
  const { documents, auditLog: log } = await readLocalVaultData(akte), jetzt = documents.length, am = new Date().toISOString();
  let b: Bestand | null = bestandSetzen((alt) => { const n = bestandGelesen(alt, jetzt, am); return n?.verloren && jetzt >= n.verloren.n && jetzt ? bestandZurueck(n, jetzt, am) : n; });
  let kopien: GeraeteKopie[] | null = null;
  if (!b?.verloren) { // ohne Merker (oder er kennt den Verlust noch nicht): gemessen an der letzten Sicherung, ohne das seither Gelöschte
    const z = await zweiterOrtLesen(), n = Math.max(0, ...[z?.letzteGelungen, z?.geraet?.letzte].map((l) => l?.ok ? erwartet(b, zahlAusFingerabdruck(l.fingerabdruck), l.zeit, geloeschtLautProtokoll(log, l.zeit)) : 0));
    kopien = jetzt ? null : await sicherungenZumHolen();
    const k = kopien?.find((x) => x.unterlagen !== 0 && (!b || x.erstellt < b.seit) && erwartet(b, x.unterlagen ?? 1, x.erstellt, geloeschtLautProtokoll(log, x.erstellt)) > 0);
    if (geschrumpft(jetzt, n) || k) b = bestandSetzen((alt) => bestandVerloren(alt, jetzt, n || k?.unterlagen || 0, am));
  }
  if (!b?.verloren) { OHNE_BEFUND.add(akte); return null; }
  return { vorher: b.verloren.n, jetzt, am: b.verloren.am, rettung: null, ...(kopien ? { kopien, speicherFehlt: await speicherFehlt() } : await zumHolen()) };
}
const OHNE_BEFUND = new WeakSet<FileSystemDirectoryHandle>();
/** Name des gewählten Speichers, wenn er gerade nicht zu lesen ist (ohne Rückfrage gefragt); null = er ist da oder keiner gewählt. */
async function speicherFehlt(): Promise<string | null> {
  const z = await zweiterOrtLesen().catch(() => null); if (!z) return null; const h = await Promise.race([ortOeffnen(z, false).catch(() => null), new Promise<null>((ok) => setTimeout(() => ok(null), 8000))]); return h && await nochDa(h).catch(() => false) ? null : zielName(z).split(" › ")[0];
}
const zumHolen = async () => { const [kopien, fehlt] = await Promise.all([sicherungenZumHolen(), speicherFehlt()]); return { kopien, speicherFehlt: fehlt }; };
/** Was sich zurückholen lässt: die Sicherungen dieser Akte auf dem Gerät und am gewählten Speicher, die vollste zuerst (bei gleicher Zahl die jüngste). Der Speicher wird ohne Rückfrage
 *  gefragt und bekommt acht Sekunden; ist er nicht da, bleibt es bei dem, was auf dem Gerät liegt. */
export async function sicherungenZumHolen(): Promise<GeraeteKopie[]> {
  const amSpeicher = async (): Promise<GeraeteKopie[]> => { const z = await zweiterOrtLesen(), h = z && await ortOeffnen(z, false); if (!z || !h) return []; const o = await festOderSo(h, z), wo = zielName(z).split(" › ")[0], ich = geraetKennung(), aus: GeraeteKopie[] = [];
    for (const v of await vorhandeneSicherungen(o)) { if (!v.marke || v.marke.fertig === false || v.marke.kennung !== z.kennung || (v.marke.geraet && v.marke.geraet !== ich)) continue;
      const ordner = await o.getDirectoryHandle(v.name), f = await sicherungAnsehen(ordner).catch(() => null), l = z.letzteGelungen; if (f) aus.push({ name: v.name, erstellt: v.marke.erstellt, dateien: f.dateien, unterlagen: f.unterlagen ?? (l?.ordner === v.name ? zahlAusFingerabdruck(l.fingerabdruck) : null), verschluesselt: f.verschluesselt, ordner, wo }); }
    return aus; };
  const [hier, dort] = await Promise.all([geraeteKopien(), Promise.race([amSpeicher().catch(() => []), new Promise<GeraeteKopie[]>((ok) => setTimeout(() => ok([]), 8000))])]);
  return [...hier, ...dort].sort((a, b) => vollste(b, a));
}

/** Die angefangene Sicherung mit den meisten Dateien; null = es beginnt eine neue. */
async function angefangeneFinden(ordner: FileSystemDirectoryHandle, z: ZweiterOrt): Promise<string | null> {
  let beste: { name: string; n: number } | null = null;
  try { for (const v of fortsetzbar(await vorhandeneSicherungen(ordner), { kennung: z.kennung, geraet: geraetKennung(), verschluesselt: z.verschluesselt })) try {
    let n = 0; for await (const e of ((await (await ordner.getDirectoryHandle(v.name)).getDirectoryHandle("Dateien")) as DirIter).values()) if (e.kind === "file") n++; if (n > (beste?.n || 0)) beste = { name: v.name, n };
  } catch { /* ohne Ordner „Dateien“ gibt es nichts fortzusetzen */ } } catch { /* dann beginnt eine neue */ }
  return beste?.name || null;
}
/** Eine Sicherung an ein Ziel: schreiben, prüfen, aufräumen. Wirft nie; das Ergebnis sagt, was geschah. */
async function sicherungAn(ziel: Ziel, ordner: FileSystemDirectoryHandle, z: ZweiterOrt, akte: FileSystemDirectoryHandle, appVersion: string, daten: CryptoKey | null, ohne?: ReadonlySet<string>, melden?: (f: SicherungsFortschritt | "pruefen" | "warten") => void, abbruch?: AbortSignal, unterlagen?: number, stand?: string, log: LocalVaultData["auditLog"] = []) {
  const erstellt = new Date().toISOString();
  begonnenMerken(erstellt); let fehlt = "", seitWeg = 0;
  // 2.28.160 (Klaus 31.12.2026: am Kabel gewackelt): fällt der Speicher weg, wartet der Lauf bis zu drei Minuten auf ihn und macht mit derselben Datei weiter
  const warten = ziel !== "zweit" || (globalThis as { __ohneFortsetzenAlt?: boolean }).__ohneFortsetzenAlt ? undefined : async () => {
    seitWeg = Date.now(); const bis = seitWeg + ((globalThis as { __warteAufSpeicherMs?: number }).__warteAufSpeicherMs ?? 3 * 60_000); melden?.("warten");
    for (;;) { if (abbruch?.aborted) return false; if (await nochDa(ordner).catch(() => false)) { await new Promise((r) => setTimeout(r, 1000)); return !abbruch?.aborted; } if (Date.now() >= bis) return false; await new Promise((r) => setTimeout(r, 2000)); }
  };
  const fortsetzen = ziel === "zweit" && daten && !(globalThis as { __ohneFortsetzenAlt?: boolean }).__ohneFortsetzenAlt ? await angefangeneFinden(ordner, z) : null;
  const marke = markeBauen({ kennung: z.kennung, ziel, erstellt, appVersion, verschluesselt: Boolean(daten), geraet: geraetKennung(), unterlagen, stand });
  try {
    const r = await writeFullFamilyBackup({ destination: ordner, source: akte, appVersion, createdAt: erstellt, passwort: null, ohne, fortschritt: melden, abbruch, fortsetzen, warten,
      tresorFest: daten && z.kopf ? { kopf: z.kopf, daten } : null,
      marke: { name: MARKE_DATEI, anfang: JSON.stringify({ ...marke, fertig: false }, null, 2), fertig: async (l) => { fehlt = l.length ? await fileChecksum(new Blob([l.map((x) => `${x.id}${x.original ? "|o" : ""}${x.grund ? `|${x.grund}` : ""}`).sort().join("\n")])) : ""; return JSON.stringify({ ...marke, fertig: true, ...(fehlt ? { fehlt } : {}) }, null, 2); } } });
    melden?.("pruefen"); let geprueft: { dateien: number }; for (let versuch = 1; ; versuch++) try { geprueft = await sicherungNachpruefen(ordner, r.folderName, daten); break; } catch (e) { if (!warten || versuch >= 4 || !(await warten())) throw e; melden?.("pruefen"); }
    if (ziel === "zweit") { try { await programmBeilegen(ordner, r.folderName, appVersion); } catch { /* Programm ist Beigabe, die Sicherung ist fertig */ } }
    // Erst jetzt aufräumen – und nur eigene Sicherungen dieser Einrichtung.
    let entfernt = 0, behalten = 0;
    const vorhanden = await vorhandeneSicherungen(ordner), ich = geraetKennung();
    for (const name of aufraeumen(vorhanden, z.kennung, r.folderName, BEHALTEN[ziel], begonnenLesen())) {
      const v = vorhanden.find((x) => x.name === name)!; if (bleibtWegenFehlender(v, fehlt)) continue;
      if (typeof unterlagen === "number" && v.marke?.fertig !== false && !(await alteDarfWeg(ordner, v, z, unterlagen, zahlAusFingerabdruck(stand) ?? undefined, log, isBrowserVault(akte)))
        && (!!(isBrowserVault(akte) && bestandMerker()?.verloren) || !(await sicherungAufgehoben(ordner, name, r.folderName, daten, ohne)))) { behalten++; continue; }
      if (ziel === "zweit" && (v.marke?.fertig === false ? !begonnenLesen().includes(v.marke.erstellt) && !halbfertigDarfWeg(v, ich) : !vonDiesemGeraet(v, ich, z.letzteGelungen?.ordner) && !(await sicherungEnthalten(ordner, name, r.folderName, daten)))) continue;
      try { await entfernen(ordner, name, z.kennung); entfernt++; } catch (e) { console.warn("Ältere Sicherung nicht entfernt", name, e); }
    }
    return { ok: true, ordner: r.folderName, entfernt, ...(behalten ? { behalten } : {}), dateien: geprueft.dateien, ...(r.fehlen.length ? { fehlen: r.fehlen.length, fehlenNamen: r.fehlen.slice(0, 3).map((x) => x.titel) } : {}) };
  } catch (e) {
    const code = (globalThis as { __quelleAlt?: boolean }).__quelleAlt ? "" : tresorFehlerCode(e), quelle = quelleVonCode(code); // Schalter nur für die Gegenprobe
    return { ok: false, entfernt: 0, grund: quelle ? quelleSatz(quelle, code === "TRESOR_DATEI_FEHLT" ? "Sie fehlt dort." : proTresorMeldung(code)) : ordnerFehlerText(e), ...(quelle ? { quelle } : {}) };
  }
}
/** 2.28.152: liegen Unterlagen im Pro-Tresor, muss er offen sein, bevor eine Sicherung beginnt – nach dem Öffnen der App ist er oft noch gesperrt. null = es kann losgehen. */
async function tresorHindernis(daten: LocalVaultData, ohne?: ReadonlySet<string>): Promise<Quelle | null> {
  if ((globalThis as { __quelleAlt?: boolean }).__quelleAlt || !proTresorVerfuegbar()) return null;
  const ids = new Set<string>(); for (const d of daten.documents) if (!ohne?.has(d.id)) for (const p of [d.storedPath, d.original?.pfad, ...(d.proScanOriginals || [])]) if (p && istProOriginal(p)) try { ids.add(proOriginalVaultId(p)); } catch { /* ein kaputter Verweis meldet sich beim Lesen */ }
  if (!ids.size) return null;
  try { const s = await proTresor.zustand(); return [...ids].every((id) => tresorOffen(s, id)) ? null : s.status === "gesperrt" ? "gesperrt" : "weg" /* offen, aber ein anderer Tresor: Entsperren hülfe nicht */; } catch { return "weg"; }
}

/** Liegt genau dieser Stand schon fertig auf dem Gerät – von dieser Einrichtung und mit demselben Passwort und Notfallschlüssel? */
const gleicherKopf = async (o: FileSystemDirectoryHandle, kopf: SicherungsKopf | null) => !!kopf && JSON.stringify((JSON.parse(await (await (await o.getFileHandle(KOPF_DATEI)).getFile()).text()) as SicherungsKopf).schluessel) === JSON.stringify(kopf.schluessel);
/** Derselbe Speicher neu gewählt: die Sicherung, die dort schon fertig liegt, gilt – sie wird wie nach jedem Lauf noch einmal gelesen und geprüft. null: es muss gesichert werden. */
async function schonGesichert(ordner: FileSystemDirectoryHandle, z: ZweiterOrt, fp: string): Promise<{ ordner: string; dateien: number; erstellt: string } | null> {
  if ((globalThis as { __kopieAlt?: boolean }).__kopieAlt || z.letzteGelungen) return null;
  try {
    const da = schonDort(await vorhandeneSicherungen(ordner), { kennung: z.kennung, geraet: geraetKennung(), verschluesselt: z.verschluesselt, stand: fp }); if (!da.length) return null;
    const daten = z.verschluesselt && z.schluessel ? await schluesselImportieren(z.schluessel) : null; if (z.verschluesselt && !daten) return null;
    for (const v of da) try { if (z.verschluesselt && !(await gleicherKopf(await ordner.getDirectoryHandle(v.name), z.kopf))) continue; return { ordner: v.name, dateien: (await sicherungNachpruefen(ordner, v.name, daten)).dateien, erstellt: v.marke!.erstellt }; } catch (e) { console.warn("Vorhandene Sicherung nicht übernommen", v.name, e); }
  } catch { /* dann sichert der Lauf wie immer */ }
  return null;
}
async function geraeteKopieAktuell(go: FileSystemDirectoryHandle, z: ZweiterOrt, fp: string): Promise<boolean> {
  const l = z.geraet?.letzte; if ((globalThis as { __kopieAlt?: boolean }).__kopieAlt || !l || !kopieAktuell(l, fp)) return false;
  try {
    const o = await go.getDirectoryHandle(l.ordner), marke = markeLesen(await (await (await o.getFileHandle(MARKE_DATEI)).getFile()).text());
    if (!marke || marke.fertig === false || marke.kennung !== z.kennung || marke.verschluesselt !== z.verschluesselt || !(await sicherungAnsehen(o))) return false;
    if (!z.verschluesselt) return true;
    return await gleicherKopf(o, z.kopf);
  } catch { return false; }
}
/** Fester Backup-Ordner nur bei Einrichtungen ab 03.12.2026 (`fest`). */
const festOderSo = async (handle: FileSystemDirectoryHandle, z: ZweiterOrt) => z.fest ? festerBackupOrdner(handle) : handle;
/** Lässt sich der Ordner noch auflisten? */
const nochDa = async (h: FileSystemDirectoryHandle) => { for await (const e of (h as DirIter).values()) { void e; break; } return true; };
/** Selbst begonnene Sicherungen (Zeitpunkte): nur diese darf der nächste gelungene Lauf sofort als halbfertig entfernen – andere erst nach einer Stunde. */
const BEGONNEN = "familienakte-sicherung-begonnen-v1";
const begonnenLesen = (): string[] => { try { const l = JSON.parse(localStorage.getItem(BEGONNEN) || "[]"); return Array.isArray(l) ? l.filter((x) => typeof x === "string") : []; } catch { return []; } };
const begonnenMerken = (erstellt: string) => { try { localStorage.setItem(BEGONNEN, JSON.stringify([...begonnenLesen(), erstellt].slice(-20))); } catch { /* dann erst nach einer Stunde */ } };
let laeuft = false;
/** Von selbst wird gerade nicht gesichert, weil viel weniger Unterlagen da sind als in der letzten Sicherung (auch im Ordner am PC, wo es keinen Hinweis auf der Startseite gibt). */
let pausiert = false;
/** Android ließ den Dienst nach dem Verlassen nicht zu: so lange nicht noch einmal verdeckt versuchen. */
let verweigertBis = 0;
export const sicherungPausiert = () => pausiert;
const VERSUCH = "familienakte-sicherung-versuch-v1", SPERRE = "familienakte-sicherung";
const versuchOffen = (): Versuch | null => { try { return versuchLesen(workspaceStorage.getItem(VERSUCH)); } catch { return null; } };
const versuchMerken = (v: Versuch | null) => { try { if (v) workspaceStorage.setItem(VERSUCH, JSON.stringify(v)); else workspaceStorage.removeItem(VERSUCH); } catch { /* dann ohne Bremse */ } };
/** Wurde ein Lauf auf den gewählten Speicher nicht beendet (App geschlossen oder vom System beendet)? Ein gerade laufender zählt nicht, auch nicht in einem anderen Fenster. */
export async function sicherungUnterbrochen(): Promise<boolean> {
  if (laeuft || versuchOffen()?.schritt !== "zweit") return false;
  try { return !(await navigator.locks.query()).held?.some((l) => l.name === SPERRE); } catch { return true; }
}
/** Für Anlässe der Hülle, die von selbst sichern (z. B. „Speicher ist wieder da“): nach einem Abbruch oder Ausfall nicht gleich wieder. */
export async function darfVonSelbst(): Promise<boolean> { const z = await zweiterOrtLesen(); return !laeuft && abstandVon(z) !== "hand" && vonSelbstErlaubt(versuchOffen(), z?.letzte || null, Date.now()); }
/** Nach dem Öffnen der App: nur aufräumen, was ein abgebrochener Lauf im App-Ordner liegen ließ. Gesichert wird dabei nichts. */
export async function halbeKopienAufraeumen(): Promise<void> {
  if (laeuft || demoActive()) return; const tun = async (frei: unknown) => { if (frei && !laeuft) await halbeKopienWeg(); };
  await (globalThis.navigator?.locks ? navigator.locks.request(SPERRE, { ifAvailable: true }, tun) : tun(true));
}
/** Angefangene Kopien auf dem Gerät gehen, BEVOR etwas Neues beginnt (sonst stapelten sie sich bei jedem Abbruch im vollen Speicher). Nur im App-Ordner, nur `fertig: false`; hier schreibt gerade niemand (Sperre über alle Fenster). */
async function halbeKopienWeg(): Promise<number> {
  if ((globalThis as { __kopieAlt?: boolean }).__kopieAlt) return 0; const go = await geraeteOrdner().catch(() => null); if (!go) return 0; let n = 0;
  for (const v of await vorhandeneSicherungen(go).catch(() => [])) if (v.marke?.ziel === "geraet" && v.marke.fertig === false) try { await entfernen(go, v.name, v.marke.kennung); n++; } catch (e) { console.warn("Angefangene Kopie nicht entfernt", v.name, e); }
  return n;
}
/** 2.28.144: nur EIN Lauf, auch über mehrere Fenster hinweg (vorher schrieben zwei Fenster in denselben Ordner und räumten einander weg). Fällt beim Schließen von selbst weg. */
export async function zweiterOrtSichern(...a: Parameters<typeof sichernLauf>): ReturnType<typeof sichernLauf> {
  if (!globalThis.navigator?.locks) return sichernLauf(...a);
  return navigator.locks.request(SPERRE, { ifAvailable: true }, (frei) => frei ? sichernLauf(...a) : null);
}
/** Jetzt sichern (Knopf) oder von selbst (`auto`: nur wenn fällig, Browser ohne Erlaubnisfrage). */
async function sichernLauf(akte: FileSystemDirectoryHandle, appVersion: string, o: { auto: boolean; ohne?: ReadonlySet<string>; stand?: (s: LaufStand) => void; /** 2.28.144: Schritt 1 ist gescheitert – sofort, noch vor der Kopie auf dem Gerät (die dauert Minuten) */ zielFehlt?: (zweit: LaufErgebnis["zweit"], wohin: string) => void }): Promise<LaufErgebnis | null> {
  if (laeuft || demoActive()) return null;
  const verdeckt = document.visibilityState === "hidden"; if (o.auto && verdeckt && Date.now() < verweigertBis) return null;
  const ort = await zweiterOrtLesen(); if (!ort) return null; if (o.auto && !(globalThis as { __kopieAlt?: boolean }).__kopieAlt && !vonSelbstErlaubt(versuchOffen(), ort.letzte, Date.now())) return null; const z: ZweiterOrt = ort, abstand = abstandVon(z); if (o.auto && abstand === "hand") return null; // nur von Hand: nicht einmal nachsehen, ob der Speicher steckt
  const summary = await getVaultSummary(akte);
  const daten = await readLocalVaultData(akte);
  const fp = fingerabdruck({ ...summary, recordCount: daten.records.length });
  // Sicherung einfach (04.12.2026): war der Speicher nicht eingesteckt, wird nur leise nachgesehen – steckt er wieder, sichert die App gleich
  // (nicht erst einen Tag später); fehlt er weiter, bleibt alles still (die Karte zeigt den ruhigen Hinweis, rot erst nach `rotNachTagen`).
  let wiederDa = false;
  if (o.auto && z.letzte && !z.letzte.ok && z.letzte.nichtErreichbar) { if (!(await ortOeffnen(z, false).catch(() => null))) return null; wiederDa = true; }
  if (o.auto && !jetztFaellig({ letzte: z.letzte, letzteGelungen: z.letzteGelungen, fingerabdruck: fp, hatDaten: daten.documents.length + daten.records.length > 0, jetzt: Date.now(), abstand, neu: seitSicherung(z.letzteGelungen, { fingerabdruck: fp, hinzugefuegt: daten.documents.filter((d) => !o.ohne?.has(d.id)).map((d) => d.addedAt) })?.neu, pause: (globalThis as { __kopieAlt?: boolean }).__kopieAlt ? wiederDa ? 0 : undefined : abstandNach(z.letzte, wiederDa) })) return null;
  // Leerer Speicher (29.12.2026): fehlt plötzlich viel, sichert nichts von selbst – die letzte gute Sicherung wäre sonst durch eine leere ersetzt.
  // `unterlagen` = was in die Sicherung geht (ohne Beispieldaten); verglichen wird die ganze Akte, wie der Merker und der Fingerabdruck sie zählen.
  const unterlagen = daten.documents.filter((d) => !o.ohne?.has(d.id)).length, gesamt = daten.documents.length, eigen = isBrowserVault(akte), am = new Date().toISOString();
  const inLetzter = zahlAusFingerabdruck(z.letzteGelungen?.fingerabdruck), zuletzt = z.letzteGelungen?.zeit || "", muesste = (b: Bestand | null) => inLetzter === null ? null : erwartet(b, inLetzter, zuletzt, geloeschtLautProtokoll(daten.auditLog, zuletzt));
  if (eigen) bestandSetzen((alt) => { const b = bestandGelesen(alt, gesamt, am), m = muesste(b); return !b?.verloren && geschrumpft(gesamt, m) ? bestandVerloren(b, gesamt, m!, am) : b; });
  if (!(globalThis as { __bestandAlt?: boolean }).__bestandAlt) { const b = eigen ? bestandMerker() : null; pausiert = !darfSelbstSichern(gesamt, b, muesste(b)); if (o.auto && (pausiert || await registerRettung(akte))) return null; pausiert = false; }
  // 2.28.152: Tresor zu – von selbst wird still gewartet (nächster Anlass), auf Knopf steht gleich da, woran es liegt. Am gewählten Speicher ändert sich nichts.
  const hindernis = await tresorHindernis(daten, o.ohne); if (hindernis) return o.auto ? null : { zweit: { ok: false, entfernt: 0, quelle: hindernis, grund: quelleSatz(hindernis) }, geraet: { ok: false, ausgelassen: true, entfernt: 0, grund: "" } };
  laeuft = true; const versuch: Versuch = { beginn: new Date().toISOString(), schritt: "zweit", auto: o.auto }; versuchMerken(versuch);
  // 2.28.145: läuft bei dunklem Bildschirm weiter; der Dienst endet mit dem Lauf, auch nach einem Fehler
  return mitDienst({ art: "sichern", titel: "Familienakte sichert", text: `nach „${zielName(z)}“` }, (dienst) => sichernMitDienst(dienst)).catch((e) => { if (o.auto) verweigertBis = Date.now() + RUHE_MS; throw e; /* 2.28.153: abgebrochen, bevor ein Ergebnis gemerkt war – das Ende der Aufgabe meldet wieder „verdeckt“, ohne Pause begänne es sofort neu */ }).finally(() => { laeuft = false; versuchMerken(null); });
  async function sichernMitDienst(dienst: Arbeit): Promise<LaufErgebnis | null> {
  // 2.28.152: ohne Dienst fröre der Lauf verdeckt ein und stünde danach als Fehler der SSD da. Die Pause ist nötig: Beginn und Ende einer Aufgabe melden der WebView „sichtbar“ und wieder „verdeckt“, sonst drehte sich das im Kreis.
  if (o.auto && verdeckt && dienst.verweigert()) { verweigertBis = Date.now() + RUHE_MS; return null; }
  // B7: das selbsttätige Backup läuft im Hintergrund → eine benannte Zeile oben in der Hülle (von Hand: Balken an der Karte).
  await datentraegerLaden(); const wohin = zielName(z); let groesse = 0;
  if (o.auto) vorgangMelden({ id: "auto-backup", name: "Auto-Backup", text: `nach „${wohin}“` });
  const melder = (ziel: Ziel, teil: number, teile: number) => { let seit = 0, zuletzt = 0; const ort = ziel === "zweit" ? wohin : KOPIE_GERAET;
    return (f: SicherungsFortschritt | "pruefen" | "warten") => {
      const jetzt = Date.now(); if (typeof f !== "string" && f.phase === "schluessel") return; if (!seit || (typeof f !== "string" && f.phase === "nachlesen")) seit = jetzt;
      if (typeof f !== "string" && (f.phase === "dateien" || f.phase === "nachlesen") && f.n > 0 && f.n < f.gesamt && jetzt - zuletzt < 400) return; zuletzt = jetzt;
      if (typeof f !== "string" && f.phase !== "nachlesen") groesse = Math.max(groesse, f.bytesGesamt);
      const s: LaufStand = f === "pruefen" ? { ziel, wohin: ort, teil, teile, prozent: null, text: "Sicherung wird noch einmal gelesen und geprüft" }
        : f === "warten" ? { ziel, wohin: ort, teil, teile, prozent: null, text: `„${ort.split(" › ")[0]}“ ist gerade weg – wartet, bis der Speicher wieder steckt` }
        : f.phase === "nachlesen" ? { ziel, wohin: ort, teil, teile, prozent: null, text: `Macht weiter: liest nach, was schon da ist, ${f.n} von ${f.gesamt}` }
        : { ziel, wohin: ort, teil, teile, prozent: sicherungProzent(f), text: f.phase === "register" ? "Verzeichnis wird geschrieben" : sicherungStandText(f, jetzt - seit) };
      dienst.stand(`${s.text} · ${ort}`, s.prozent ?? 0, s.prozent === null ? 0 : 100);
      try { o.stand?.(s); } catch { /* die Anzeige hält die Sicherung nie an */ }
      if (o.auto) vorgangMelden({ id: "auto-backup", name: "Auto-Backup", ...(s.prozent === null ? { n: undefined, gesamt: undefined } : { n: s.prozent, gesamt: 100 }), kurz: s.text, text: `nach „${ort}“ · ${s.text}` });
    }; };
  try {
    await halbeKopienWeg(); // erst hier: der Dienst muss stehen, solange Android ihn nach dem Verlassen noch zulässt (wenige Sekunden)
    const schluessel = z.verschluesselt && z.schluessel ? await schluesselImportieren(z.schluessel) : null;
    if (z.verschluesselt && !schluessel) throw new Error("Der Schlüssel der Sicherung fehlt auf diesem Gerät. Bitte den zweiten Ort neu einrichten.");
    const go = await geraeteOrdner().catch(() => null), geraetAktuell = !!go && await geraeteKopieAktuell(go, z, fp); // unverändert: Schritt 2 entfällt, und das steht auch so da
    const beginn = Date.now(), handle = await ortOeffnen(z, !o.auto);
    const zweit: LaufErgebnis["zweit"] = handle ? await festOderSo(handle, z).then(async (ziel) => { const da = await schonGesichert(ziel, z, fp); return da ? { ok: true, unveraendert: true, ordner: da.ordner, dateien: da.dateien, entfernt: 0 } : sicherungAn("zweit", ziel, z, akte, appVersion, schluessel, o.ohne, melder("zweit", 1, 2), dienst.signal, unterlagen, fp, daten.auditLog); }, (e) => ({ ok: false, entfernt: 0, grund: ordnerFehlerText(e) }))
      : { ok: false, entfernt: 0, nichtErreichbar: true, grund: `„${wohin}“ ist gerade nicht erreichbar (Stick, SD-Karte oder Netz nicht da, oder die Freigabe fehlt). ${geraetAktuell ? "Die Kopie auf dem Gerät ist schon aktuell." : "Die Sicherung auf dem Gerät läuft trotzdem."}` };
    // „Nicht erreichbar oder nicht beschreibbar“ meldet die Hülle auch bei vollem Speicher – darum wirklich nachsehen, ob der Datenträger noch da ist.
    if (handle && !zweit.ok && !zweit.quelle && (fristAbgelaufen(beginn) || !(await ortOeffnen(z, false).then((h) => h && nochDa(h)).catch(() => false)))) { zweit.nichtErreichbar = true; zweit.ausgefallen = true; if (z.verschluesselt) zweit.weiter = true; }
    const letzte = (): Letzte => ({ zeit: new Date().toISOString(), ordner: zweit.ordner || "", ok: zweit.ok, ...(zweit.dateien ? { dateien: zweit.dateien } : {}), ...(zweit.fehlen ? { fehlen: zweit.fehlen, fehlenNamen: zweit.fehlenNamen } : {}), grund: zweit.grund, fingerabdruck: fp, ...(zweit.nichtErreichbar ? { nichtErreichbar: true } : {}), ...(zweit.ausgefallen ? { ausgefallen: true, ...(zweit.weiter ? { weiter: true } : {}) } : {}), ...(zweit.quelle ? { quelle: zweit.quelle } : {}) });
    // Wurde inzwischen ein anderer Speicher gewählt (oder die Sicherung beendet), gehört das Ergebnis nicht dorthin – sonst stünde dort „sicher“ ohne Sicherung.
    // Ausnahme (29.12.2026): es ist derselbe Speicher mit derselben Kennung, nur neu gewählt – dann liegt die eben geschriebene Sicherung genau dort und zählt.
    let gewechselt = false, uebernommen = false;
    const dortFertig = async (n: ZweiterOrt): Promise<Letzte> => { if (!zweit.ok || zweit.fehlen || n.kennung !== z.kennung) return null; const h = await ortOeffnen(n, false).catch(() => null), da = h && await schonGesichert(await festOderSo(h, n), n, fp).catch(() => null); return da ? { ...letzte()!, ordner: da.ordner, dateien: da.dateien } : null; };
    const ablegen = async (geraet?: ZweiterOrt["geraet"]) => { const aktuell = await zweiterOrtLesen(), l = letzte(); if (!aktuell || !gleicheEinrichtung(z, aktuell)) { if (aktuell && !uebernommen) { const da = await dortFertig(aktuell); if (da) { uebernommen = true; await merken({ ...((await zweiterOrtLesen()) || aktuell), letzte: da, letzteGelungen: da, ...(geraet ? { geraet } : {}) }); return; } } gewechselt = Boolean(aktuell) && !uebernommen; if (aktuell && geraet) await merken({ ...aktuell, geraet }); return; } await merken({ ...aktuell, letzte: l, letzteGelungen: l!.ok ? l : aktuell.letzteGelungen, ...(geraet ? { geraet } : {}) }); };
    // Schritt 1 steht sofort fest und wird gemerkt – auch wenn die App während der Kopie auf dem Gerät geschlossen wird.
    await ablegen(); if (zweit.ok) versuchMerken({ ...versuch, schritt: "geraet" }); window.dispatchEvent(new Event("familienakte:zweiter-ort")); // die Karte sagt sofort „gesichert“, nicht erst nach der Kopie auf dem Gerät
    if (!zweit.ok) { try { o.zielFehlt?.(zweit, wohin); } catch { /* nur Anzeige */ } if (o.auto) vorgangMelden({ id: "auto-backup", name: "Auto-Backup", text: `${wohin}: ${zweit.grund || "nicht gelungen"}` }); }
    const frei = go ? await freierPlatz() : null;
    const brauche = groesse || daten.documents.reduce((n, d) => n + (d.sizeBytes || 0), 0);
    const geraet: LaufErgebnis["geraet"] = dienst.signal.aborted ? { ok: false, ausgelassen: true, entfernt: 0, grund: `${KOPIE_GERAET} ausgelassen: angehalten.` } : !go ? { ok: false, entfernt: 0, grund: "Kein App-Speicher für Sicherungen auf diesem Gerät." }
      : geraetAktuell ? { ok: true, unveraendert: true, ordner: z.geraet!.letzte!.ordner, entfernt: 0 }
      : !platzReicht(frei, brauche) ? { ok: false, ausgelassen: true, entfernt: 0, grund: `${KOPIE_GERAET} ausgelassen: nur noch ${(frei! / 1e9).toLocaleString("de-DE", { maximumFractionDigits: 1 })} GB frei.` }
      : await sicherungAn("geraet", go, z, akte, appVersion, schluessel, o.ohne, melder("geraet", 2, 2), dienst.signal, unterlagen, fp, daten.auditLog);
    const vorher = (await zweiterOrtLesen())?.geraet || z.geraet;
    await ablegen(geraet.unveraendert ? { letzte: vorher?.letzte || null } : geraet.ausgelassen ? { letzte: vorher?.letzte || null, ausgelassen: geraet.grund } : { letzte: { zeit: new Date().toISOString(), ordner: geraet.ordner || "", ok: geraet.ok, grund: geraet.grund, fingerabdruck: fp, ...(geraet.fehlen ? { fehlen: geraet.fehlen, fehlenNamen: geraet.fehlenNamen } : {}) } });
    window.dispatchEvent(new Event("familienakte:zweiter-ort"));
    if (gewechselt) window.setTimeout(() => window.dispatchEvent(new Event(SICHERUNG_FAELLIG)), 500);
    return { zweit, geraet };
  } finally { if (o.auto) vorgangEnde("auto-backup"); }
  }
}

/** 2.28.152 (Klaus, Vorbild Private Akte): neuer Notfallschlüssel mit dem Passwort der Sicherung. Danach ist eine Sicherung fällig, damit auch am Speicher eine liegt, die er öffnet; bis dahin gilt dort das alte Blatt.
 *  Nicht während einer Sicherung: sie trüge am Ende noch den alten Kopf. „Synchron halten“ teilt sich den Kopf mit anderen Geräten, dort gibt es den Knopf nicht (`umziehbar`). */
export async function notfallNeu(passwort: string): Promise<{ ort: ZweiterOrt; notfall: string }> {
  if (demoActive()) throw new Error("In der Demo gibt es keine Sicherung.");
  const tun = async (frei: unknown) => {
    if (!frei || laeuft) throw new Error("Es läuft gerade eine Sicherung. Bitte warten, bis sie fertig ist.");
    const z = await zweiterOrtLesen(); if (!z || !umziehbar(z)) throw new Error("Es ist keine verschlüsselte Sicherung eingerichtet.");
    const { kopf, notfall } = await notfallErneuern(z.kopf!, passwort).catch((e) => { throw e instanceof Error && e.message === "PASSWORT_FALSCH" ? new Error("Das Passwort passt nicht zu deiner Sicherung. Es wurde nichts geändert.") : e; });
    // Der Stand gilt als geändert, die Zahl der Unterlagen darin bleibt: an ihr erkennt die App einen Verlust.
    const l = z.letzteGelungen, ort: ZweiterOrt = { ...z, kopf, letzteGelungen: l && { ...l, fingerabdruck: ["neuer-notfallschluessel", ...l.fingerabdruck.split("|").slice(1)].join("|") } };
    await merken(ort); window.dispatchEvent(new Event("familienakte:zweiter-ort")); return { ort, notfall };
  };
  return globalThis.navigator?.locks ? navigator.locks.request(SPERRE, { ifAvailable: true }, tun) : tun(true);
}
/** Zweiten Ort beenden: die Sicherungen dort bleiben liegen; nur dieses Gerät vergisst Ort und Schlüssel. */
export async function zweiterOrtBeenden() {
  sitzungsHandle = null;
  const z = await zweiterOrtLesen();
  if (z?.laufwerkKennung) await laufwerkVergessen(z.laufwerkKennung).catch(() => undefined);
  await laufwerkTx("handles", "readwrite", (s) => s.delete(SCHLUESSEL));
  await laufwerkTx("handles", "readwrite", (s) => s.delete(HANDLE)).catch(() => undefined);
  window.dispatchEvent(new Event("familienakte:zweiter-ort"));
}
