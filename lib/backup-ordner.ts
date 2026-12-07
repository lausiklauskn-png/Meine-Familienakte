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
export async function festerBackupOrdner(speicher: FileSystemDirectoryHandle): Promise<FileSystemDirectoryHandle> {
  if (speicher.name === BACKUP_ORDNER) return speicher;
  return speicher.getDirectoryHandle(BACKUP_ORDNER, { create: true });
}
/** Anzeige „Speicher › Familienakte_Backup“. */
export const zielAnzeige = (ziel: { name: string }) => ziel.name === BACKUP_ORDNER ? ziel.name : `${ziel.name} › ${BACKUP_ORDNER}`;
