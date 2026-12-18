/** Paket aus Datei-Organizer Pro über den gemeinsamen Pro-Tresor (Klaus 30.11.2026): Dateien kommen als gewöhnliche Übergaben,
 *  die Sortierung (`organizer-index.json`) als eigene Übergabe, nie als Unterlage. Sie wird gemerkt und an die Eingänge derselben
 *  Quelle gelegt (Name + Größe), egal in welcher Reihenfolge alles ankommt. Was dort bestätigt ist, legt den Eingang ab. */
import { organizerTextAnhaengen, type CentralIntakeQueueItem } from "../lib/central-intake";
import { FAWOGA_LIFE_AREAS } from "../lib/document-intake";
import { eingangPruefbar } from "../lib/pro-begleitdatei";
import { organizerSchluessel, organizerUebernahme } from "../lib/organizer-uebernahme";
import type { ProUebergabe } from "../lib/pro-verbund-vertrag";
import { stapelDatenbank } from "./stapel-ablage";

export const ORGANIZER_APP = "datei-organizer";
/** 2.28.125 (HS5): auch die Private Akte schickt Organizer-Pakete über den Pro-Tresor (Ziel „familienakte“) – Index + Dateien wie der Organizer. */
export const ORGANIZER_QUELLEN: readonly string[] = [ORGANIZER_APP, "private-akte"];
type Gemerkt = { id: string; typ: "organizer-index"; vertrag: ProUebergabe; text: string; eingetroffen: string };

async function mitDb<T>(tun: (db: IDBDatabase) => Promise<T>): Promise<T> { const db = await stapelDatenbank(); try { return await tun(db); } finally { db.close(); } }

/** Merkt die Sortierung dauerhaft (wiederholbar über die Übergabekennung). Erst danach darf quittiert werden. */
export async function proOrganizerMerken(m: ProUebergabe, text: string): Promise<void> {
  const id = JSON.stringify([m.quelle, m.id]);
  await mitDb((db) => new Promise<void>((resolve, reject) => {
    const t = db.transaction("uebergaben", "readwrite");
    t.oncomplete = () => resolve(); t.onabort = () => reject(t.error || new Error("Die Sortierung konnte nicht gespeichert werden."));
    t.objectStore("uebergaben").put({ id, typ: "organizer-index", vertrag: m, text, eingetroffen: new Date().toISOString() } satisfies Gemerkt);
  }));
}

/** Legt jede gemerkte Sortierung an die passenden, noch offenen Eingänge aus dem Organizer. Gibt die Zahl der neuen Vorschläge zurück. */
export async function proOrganizerAbgleichen(): Promise<number> {
  return mitDb(async (db) => {
    const [belege, eingang] = await new Promise<[Gemerkt[], Array<CentralIntakeQueueItem & { folge?: number }>]>((resolve, reject) => {
      const t = db.transaction(["uebergaben", "eingang"]), a = t.objectStore("uebergaben").getAll(), b = t.objectStore("eingang").getAll();
      t.oncomplete = () => resolve([a.result.filter((x: { typ?: string }) => x.typ === "organizer-index"), b.result]); t.onabort = () => reject(t.error);
    });
    if (!belege.length) return 0;
    const alleOffen = eingang.filter((i) => ORGANIZER_QUELLEN.includes(i.proUebergabe?.quelle || "") && eingangPruefbar(i) && !i.uebergabeVorschlag);
    if (!alleOffen.length) return 0;
    const neu = new Map<string, CentralIntakeQueueItem>();
    // Neueste Sortierung zuerst: sie kennt den letzten Stand im Organizer. Eine Sortierung gilt nur für Eingänge derselben Quelle.
    for (const b of [...belege].sort((x, y) => y.eingetroffen.localeCompare(x.eingetroffen))) {
      const offen = alleOffen.filter((i) => i.proUebergabe?.quelle === (b.vertrag.quelle || ORGANIZER_APP));
      if (!offen.length) continue;
      const r = organizerUebernahme(b.text, offen.map((i) => i.file), FAWOGA_LIFE_AREAS);
      for (const i of offen) {
        const v = r.vorschlaege.get(organizerSchluessel(i.file));
        if (v && !neu.has(i.id)) neu.set(i.id, organizerTextAnhaengen({ ...i, uebergabeVorschlag: v.vorschlag, uebergabeHinweis: v.hinweis || i.uebergabeHinweis, ...(v.fertig ? { organizerFertig: v.fertig } : {}) }, v.text));
      }
    }
    if (!neu.size) return 0;
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction("eingang", "readwrite"), fach = t.objectStore("eingang");
      t.oncomplete = () => resolve(); t.onabort = () => reject(t.error);
      for (const [id, item] of neu) { const r = fach.get(id); r.onsuccess = () => { if (eingangPruefbar(r.result) && !r.result.uebergabeVorschlag) fach.put({ ...organizerTextAnhaengen(r.result, item.organizerText), uebergabeVorschlag: item.uebergabeVorschlag, uebergabeHinweis: item.uebergabeHinweis, organizerFertig: item.organizerFertig }); }; }
    });
    return neu.size;
  });
}
