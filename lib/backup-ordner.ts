/** Ein Arbeitsplatz, zwei Fragen (Klaus 03.12.2026): beim Backup wählt man nur den Speicher (SSD, USB-Stick, andere Karte);
 *  die App legt darauf ihren festen Backup-Ordner an und sichert nur dorthin. Wer genau diesen Ordner wählt, bekommt ihn selbst.
 *  Der Ordner gehört nur der Familienakte; jede andere Pro-App hat ihren eigenen und liest nur ihr eigenes Backup. */
export const BACKUP_ORDNER = "Familienakte_Backup";
export const SPEICHER_HINWEIS = "Nur den Speicher wählen – am besten ein anderer Datenträger als der, auf dem du arbeitest (SSD, USB-Stick, andere Karte). Irgendein Ordner darauf genügt; die App legt darin „Familienakte_Backup“ an und sichert nur dorthin.";
export async function festerBackupOrdner(speicher: FileSystemDirectoryHandle): Promise<FileSystemDirectoryHandle> {
  if (speicher.name === BACKUP_ORDNER) return speicher;
  return speicher.getDirectoryHandle(BACKUP_ORDNER, { create: true });
}
/** Anzeige „Speicher › Familienakte_Backup“. */
export const zielAnzeige = (ziel: { name: string }) => ziel.name === BACKUP_ORDNER ? ziel.name : `${ziel.name} › ${BACKUP_ORDNER}`;
