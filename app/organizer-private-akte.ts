// 2.28.125 (3) / 2.28.134: Organizer-Ziele „Private Akte“ und „Private Brain Pro“ – über den gemeinsamen Pro-Tresor ins Fach eingang-private-akte (lib/organizer-ziel.ts).
import { proTresor } from "./pro-tresor";
import { stapelDatenbank } from "./stapel-ablage";
import { proDateiWeitergeben, proVerbundFehler, uebergabeTresor } from "./pro-verbund";
import { bezugFuer, dokumentIdFuer, INDEX_DOKUMENT, INDEX_NAME, eintragFuer, indexFuer, zielAn, type TresorOrganizerZiel } from "../lib/organizer-ziel";

export const PRIVATE_AKTE_NICHT_BEREIT = "Für die Private Akte den gemeinsamen Pro-Tresor in der Android- oder Windows-App verbinden und entsperren – dann noch einmal übergeben.";
// 2.28.134: drittes Ziel „Private Brain Pro“ – derselbe Weg, Fach eingang-private-brain
export const PRIVATE_BRAIN_NICHT_BEREIT = "Für Private Brain Pro den gemeinsamen Pro-Tresor in der Android- oder Windows-App verbinden und entsperren – dann noch einmal übergeben.";
/** null = Pro-Tresor offen und kann übergeben; sonst der Grund (für jede Datei). */
export async function privateAkteBereit(ziel: TresorOrganizerZiel = "private-akte"): Promise<string | null> {
  const s = await proTresor.zustand().catch(() => null);
  return s?.status === "offen" && s.id && s.uebergaben ? null : ziel === "private-brain" ? PRIVATE_BRAIN_NICHT_BEREIT : PRIVATE_AKTE_NICHT_BEREIT;
}
const hex = async (f: File) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()))].map((x) => x.toString(16).padStart(2, "0")).join("");
export type PrivateAkteErgebnis = { pfad: string; name: string; stand: "abgelegt" | "fehler"; text: string };
export const PRIVATE_AKTE_OK = "An die Private Akte übergeben (Pro-Tresor) – sie holt die Datei beim nächsten Öffnen ab.";
export const PRIVATE_BRAIN_OK = "An Private Brain Pro übergeben (Pro-Tresor) – es holt die Datei beim nächsten Öffnen ab.";

/** 2.28.142: gesendete Dateien, deren Sortierung (Index) noch nicht im Tresor liegt. Bricht die Übergabe ab (App beendet, Tresor weg), schickt die
 *  nächste an dasselbe Ziel EINEN neuen Index mit gleichem Bezug, der auch diese Dateien nennt – vorher blieben sie drüben ohne Angaben. */
type OffenerEintrag = { id: string; typ: "organizer-offen"; vaultId: string; ziel: TresorOrganizerZiel; bezug: string; eintrag: unknown };
async function mitFach<T>(modus: IDBTransactionMode, tun: (fach: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await stapelDatenbank();
  try { return await new Promise((ok, nein) => { const t = db.transaction("uebergaben", modus), r = tun(t.objectStore("uebergaben")); t.oncomplete = () => ok(r ? r.result : undefined); t.onabort = () => nein(t.error); }); }
  finally { db.close(); }
}
const offeneLesen = async (vaultId: string, ziel: TresorOrganizerZiel) => ((await mitFach("readonly", (f) => f.getAll() as IDBRequest<OffenerEintrag[]>)) || []).filter((x) => x.typ === "organizer-offen" && x.vaultId === vaultId && x.ziel === ziel);
const offenMerken = (x: OffenerEintrag) => mitFach("readwrite", (f) => { f.put(x); });
const offeneWeg = (ids: string[]) => mitFach("readwrite", (f) => { for (const id of ids) f.delete(id); });
/** Höchstens 20 MiB je Übergabe: ein zu großer Index geht ohne die Texte, die Angaben je Datei bleiben. */
const INDEX_GRENZE = 19 * 1024 * 1024;

/** Datei für Datei, danach der Index mit genau den übergebenen Dateien (gleicher Bezug). Eine misslungene Datei hält die übrigen nicht auf.
 *  `jeDatei` meldet jede Datei sofort; `ohneSortierung` = der Index ließ sich nicht senden (steht in der Schlussmeldung, wird nachgereicht). */
export async function anPrivateAkte(uebergabe: string, dateien: Array<{ pfad: string; datei: File }>, indexText: string | null, stand: (k: number) => void, ziel: TresorOrganizerZiel = "private-akte",
  jeDatei: (r: PrivateAkteErgebnis) => void = () => undefined, /** „Anhalten“ in der Mitteilung: der Rest bleibt liegen, die Sortierung des Übergebenen geht noch hinaus */ abbruch?: AbortSignal): Promise<{ ergebnis: PrivateAkteErgebnis[]; ohneSortierung: boolean }> {
  const aus: PrivateAkteErgebnis[] = [], ok = ziel === "private-brain" ? PRIVATE_BRAIN_OK : PRIVATE_AKTE_OK;
  const melden = (r: PrivateAkteErgebnis) => { aus.push(r); jeDatei(r); };
  const vaultId = (await uebergabeTresor(ziel).catch(() => null))?.id || "", offen = await offeneLesen(vaultId, ziel).catch(() => [] as OffenerEintrag[]);
  const bezug = offen[0]?.bezug || bezugFuer(uebergabe);
  for (const [i, { pfad, datei }] of dateien.entries()) {
    stand(i);
    if (abbruch?.aborted) { melden({ pfad, name: datei.name, stand: "fehler", text: "Angehalten – noch nicht übergeben." }); continue; }
    if (ziel === "private-brain" && !datei.size) { melden({ pfad, name: datei.name, stand: "fehler", text: `Eine leere Datei geht nicht ${zielAn(ziel)}.` }); continue; }
    try {
      const { vertrag } = await proDateiWeitergeben(datei, dokumentIdFuer(await hex(datei)), ziel, bezug);
      const eintrag = indexText ? eintragFuer(indexText, { pfad, name: vertrag.name, groesse: vertrag.groesse, sha256: vertrag.sha256 }) : null;
      if (eintrag) {
        const x: OffenerEintrag = { id: `organizer-offen:${JSON.stringify([vaultId, ziel, vertrag.sha256, vertrag.name])}`, typ: "organizer-offen", vaultId, ziel, bezug, eintrag };
        const da = offen.findIndex((o) => o.id === x.id); if (da >= 0) offen[da] = x; else offen.push(x);
        await offenMerken(x).catch(() => undefined); // nur Vorsorge für einen Abbruch – der Index unten kennt den Eintrag auch so
      }
      melden({ pfad, name: datei.name, stand: "abgelegt", text: ok });
    } catch (e) { melden({ pfad, name: datei.name, stand: "fehler", text: proVerbundFehler(e) }); }
  }
  let ohneSortierung = false;
  if (offen.length && indexText) {
    try {
      let index = indexFuer(indexText, offen.map((o) => o.eintrag))!;
      if (new Blob([index]).size > INDEX_GRENZE) index = indexFuer(indexText, offen.map((o) => { const { text: _t, volltext: _v, ...rest } = o.eintrag as Record<string, unknown>; return rest; }))!;
      await proDateiWeitergeben(new File([index], INDEX_NAME, { type: "application/json" }), INDEX_DOKUMENT(uebergabe), ziel, bezug);
      await offeneWeg(offen.map((o) => o.id)).catch(() => undefined);
    } catch (e) { console.error("Sortierung nicht übergeben", e); ohneSortierung = true; }
  } else if (aus.some((a) => a.stand === "abgelegt")) ohneSortierung = true;
  stand(dateien.length);
  return { ergebnis: aus, ohneSortierung };
}
