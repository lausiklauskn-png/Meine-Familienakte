/** Ein Arbeitsplatz, zwei Fragen (Klaus 03.12.2026): beim Backup wählt man nur den Speicher (SSD, USB-Stick, andere Karte);
 *  die App legt darauf ihren festen Backup-Ordner an und sichert nur dorthin. Wer genau diesen Ordner wählt, bekommt ihn selbst.
 *  Der Ordner gehört nur der Familienakte; jede andere Pro-App hat ihren eigenen und liest nur ihr eigenes Backup. */
/** Feste Namen je App (07.12.2026, Wunsch der Privaten Akte): nur diese – der native Löschbefehl (SICHERUNG_NAME in Android/Windows) kennt genau sie. */
export const ERLAUBTE_BACKUP_ORDNER = ["Familienakte_Backup", "Private-Akte-Backup"] as const;
const hinweis = (name: string) => `Nur den Speicher wählen – am besten ein anderer Datenträger als der, auf dem du arbeitest (SSD, USB-Stick, andere Karte). Irgendein Ordner darauf genügt; die App legt darin „${name}“ an und sichert nur dorthin.`;
export let BACKUP_ORDNER: string = ERLAUBTE_BACKUP_ORDNER[0];
export let SPEICHER_HINWEIS = hinweis(BACKUP_ORDNER);
/** Eine App, die diesen Baustein mitnimmt (Private Akte), stellt beim Start ihren eigenen festen Ordner ein. Die Familienakte ruft es nie auf. */
export function backupOrdnerSetzen(name: (typeof ERLAUBTE_BACKUP_ORDNER)[number]) {
  if (!(ERLAUBTE_BACKUP_ORDNER as readonly string[]).includes(name)) throw new Error(`Unbekannter Backup-Ordner „${name}“.`);
  BACKUP_ORDNER = name; SPEICHER_HINWEIS = hinweis(name);
}
/** Namen im Backup selbst (2.28.144, Klaus: ein Backup der Privaten Akte hieß „Familienakte_Vollsicherung_…“): Ordner, Verzeichnis, beigelegtes Programm
 *  und der App-Name in den Anleitungen. Ab Werk die der Familienakte. `frueher`: unter diesem Namen hat die App selbst früher gesichert – er bleibt lesbar. */
export type BackupNamen = { app: string; derApp: string; sicherung: string; register: string; programm: string; seite: string; frueher: readonly string[] };
export const BACKUP_NAMEN_JE_APP = {
  "familienakte": { app: "Familienakte", derApp: "der Familienakte", sicherung: "Familienakte_Vollsicherung_", register: "Familienakte_Register", programm: "Familienakte-Pro", seite: "https://github.com/lausiklauskn-png/Meine-Familienakte/releases/tag/windows-v", frueher: [] },
  "private-akte": { app: "Private Akte", derApp: "der Privaten Akte", sicherung: "Private-Akte_Vollsicherung_", register: "Private-Akte_Register", programm: "Private-Akte-Pro", seite: "", frueher: ["Familienakte_Vollsicherung_"] },
} as const satisfies Record<string, BackupNamen>;
export let BACKUP_NAMEN: BackupNamen = BACKUP_NAMEN_JE_APP.familienakte;
/** Wie `backupOrdnerSetzen`: nur eine App, die diesen Baustein mitnimmt, ruft es einmal beim Start; nur bekannte Apps (der native Löschbefehl kennt genau diese Namen). */
export function backupNamenSetzen(app: keyof typeof BACKUP_NAMEN_JE_APP) {
  if (!Object.hasOwn(BACKUP_NAMEN_JE_APP, app)) throw new Error(`Unbekannte App „${app}“.`);
  BACKUP_NAMEN = BACKUP_NAMEN_JE_APP[app];
}
/** Backup dieser App am Namen: der heutige oder (nur wo sie so gesichert hat) der frühere. Jede App liest nur ihr eigenes Backup. */
export const eigenesBackup = (name: string) => name.startsWith(BACKUP_NAMEN.sicherung) || BACKUP_NAMEN.frueher.some((f) => name.startsWith(f));
/** Zeitteil des Namens, zum Sortieren über beide Namen hinweg. */
export const backupZeit = (name: string) => name.replace(/^.*?_Vollsicherung_/, "");
/** Verzeichnis im gewählten Backup, egal welche App es schrieb: erst der eigene Name, dann die übrigen. */
export const registerNamen = (endung: "json" | "fav") => [...new Set([BACKUP_NAMEN.register, ...Object.values(BACKUP_NAMEN_JE_APP).map((n) => n.register)])].map((n) => `${n}.${endung}`);
export async function festerBackupOrdner(speicher: FileSystemDirectoryHandle): Promise<FileSystemDirectoryHandle> {
  if (speicher.name === BACKUP_ORDNER) return speicher;
  return speicher.getDirectoryHandle(BACKUP_ORDNER, { create: true });
}
/** Anzeige „Speicher › Familienakte_Backup“. */
export const zielAnzeige = (ziel: { name: string }) => ziel.name === BACKUP_ORDNER ? ziel.name : `${ziel.name} › ${BACKUP_ORDNER}`;
