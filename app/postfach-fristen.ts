// S4 (Klaus 07.12.2026 über die Hauptsitzung): auch Mails, die NICHT in die Akte gehen, werden auf Fristen gelesen – nur lesend über
// ProMail (`indexText`, wie app/claude-mail.ts; nichts gilt als gelesen, nichts wird verschoben). Posteingang aller Konten, letzte 30 Tage,
// jede Mail einmal. Treffer werden Fristen „erkannt – bitte bestätigen“ mit Rückweg „Mail öffnen ›“. Anhänge: nur ihr Name (sie zu
// lesen bräuchte die ganze Mail über `original`, ob das den Gelesen-Stand anfasst, ist hier nicht gesichert); geht die Mail in die Akte,
// liest die Ankunft jeden Anhang einzeln.
import type { FamilyRecordUnion } from "../lib/family-data-model";
import type { MailZeile } from "../lib/claude-akte";
import { ankunftsFristen } from "../lib/fristen-ankunft";
import { fristPruefungVon, heuteOrt } from "../lib/fristen-sicher";
import { mailGeraet, mailZeilenHolen, KEIN_POSTFACH } from "./claude-mail";
import { createLocalScheduleBundle } from "./local-vault";

export const POSTFACH_TAGE = 30;
const MERKER = "familienakte-postfach-fristen-v1";
type Merker = { zuletzt: string; gesehen: Record<string, string> };
const lesenMerker = (): Merker => { try { const m = JSON.parse(localStorage.getItem(MERKER) || "null"); if (m && typeof m === "object" && m.gesehen) return m; } catch { /* leer */ } return { zuletzt: "", gesehen: {} }; };
const schreibenMerker = (m: Merker) => { try { localStorage.setItem(MERKER, JSON.stringify(m)); } catch { /* ohne Speicher: beim nächsten Mal noch einmal */ } };
export const mailSchluessel = (z: Pick<MailZeile, "konto" | "ordner" | "validity" | "uid" | "messageId">) => z.messageId || `${z.konto}|${z.ordner}|${z.validity}|${z.uid}`;

/** Heute schon gelaufen? Dann nicht noch einmal von selbst. */
export const postfachHeuteGeprueft = () => lesenMerker().zuletzt === heuteOrt();

export async function postfachAufFristenLesen(handle: FileSystemDirectoryHandle, records: FamilyRecordUnion[], fortschritt?: (n: number, von: number) => void): Promise<{ gelesen: number; fristen: number; fehler: string[]; grund?: string }> {
  const g = mailGeraet();
  if (!g) return { gelesen: 0, fristen: 0, fehler: [], grund: KEIN_POSTFACH };
  const merker = lesenMerker();
  const { zeilen, fehler } = await mailZeilenHolen(g, POSTFACH_TAGE);
  const neu = zeilen.filter((z) => !merker.gesehen[mailSchluessel(z)]);
  const schon = new Set(records.map((r) => fristPruefungVon(r.data)).filter(Boolean).map((p) => p!.mail ? `${p!.mail.messageId || `${p!.mail.konto}|${p!.mail.ordner}|${p!.mail.validity}|${p!.mail.uid}`}|${p!.erste || p!.zweite}` : ""));
  let fristen = 0, gelesen = 0;
  // in Gruppen je Konto/Ordner, bis zu 20 Mails je Aufruf
  const gruppen = new Map<string, MailZeile[]>();
  for (const z of neu) { const k = `${z.konto}|${z.ordner}|${z.validity}`; gruppen.set(k, [...(gruppen.get(k) || []), z]); }
  for (const liste of gruppen.values()) {
    for (let i = 0; i < liste.length; i += 20) {
      const teil = liste.slice(i, i + 20);
      let texte: Array<{ uid: number; text?: string; files?: Array<{ name?: string }> }> = [];
      try { texte = (await g.indexText({ account: teil[0].konto, folder: teil[0].ordner, validity: teil[0].validity, uids: teil.map((z) => z.uid) })).items || []; }
      catch { fehler.push("Ein Teil des Postfachs war nicht lesbar."); continue; }
      for (const z of teil) {
        const m = texte.find((x) => x.uid === z.uid);
        const text = [z.betreff, String(m?.text || "")].join("\n");
        const name = z.betreff || "Mail ohne Betreff";
        const datum = z.datum ? new Date(z.datum).toISOString() : undefined;
        const mail = { konto: z.konto, ordner: z.ordner, validity: z.validity, uid: String(z.uid), ...(z.messageId ? { messageId: z.messageId } : {}), von: z.von, betreff: z.betreff, ...(datum ? { datum } : {}) };
        const erg = ankunftsFristen([{ name: `Mail: ${name}`, text }], [], `Mail: ${name}`, { heute: heuteOrt(), jetzt: new Date().toISOString() });
        for (const f of erg.fristen) {
          if (f.fristPruefung.stand !== "erkannt") continue;
          if (schon.has(`${mailSchluessel(z)}|${f.fristPruefung.erste || f.fristPruefung.zweite}`)) continue;
          await createLocalScheduleBundle(handle, { recordType: "deadline", title: f.title, dueAt: f.dueAt, reminderAt: f.reminderAt, source: `Postfach: ${z.von || "Absender unbekannt"}`, notes: null, references: [],
            fristPruefung: { ...f.fristPruefung, teil: (m?.files || []).length ? `Mailtext (Anhänge nicht gelesen: ${(m!.files || []).map((x) => x.name).filter(Boolean).join(", ")})` : "Mailtext", mail } });
          fristen++;
        }
        merker.gesehen[mailSchluessel(z)] = heuteOrt(); gelesen++;
        fortschritt?.(gelesen, neu.length);
      }
    }
  }
  // Gemerktes, das älter als die 30 Tage ist, fällt heraus
  const grenze = new Date(Date.now() - (POSTFACH_TAGE + 5) * 864e5).toISOString().slice(0, 10);
  for (const [k, t] of Object.entries(merker.gesehen)) if (t < grenze) delete merker.gesehen[k];
  merker.zuletzt = heuteOrt(); schreibenMerker(merker);
  return { gelesen, fristen, fehler };
}
