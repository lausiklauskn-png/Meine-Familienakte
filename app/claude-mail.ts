// Mail für „Direkt mit Claude“ (Stufe K3): die App holt Kopfzeilen und Text aus dem Postfach der Akte (Mail-Technik ProMail,
// nur in der Android-App) – aus dem Hauptfenster, weil Capacitor Aufrufe nur von dort annimmt. Gelesen wird nur, nichts wird
// als gelesen markiert, verschoben oder gesendet. Gesucht wird im Posteingang jedes Kontos (Absender, Betreff); den Text holt
// erst mail_lesen. Was Claude davon bekommt, geht im Kern durch Prüfliste und Maske.
import type { MailOrdner, MailZeile } from "../lib/claude-akte.ts";
import { ohneReste } from "./pdf-rein";

type Konto = { id: string; email?: string };
type Ordner = { path: string; name?: string; specialUse?: string; collection?: boolean; noSelect?: boolean };
type Kopf = { uid: number; from?: string; subject?: string; date?: number; messageId?: string };
type Geraet = {
  accounts: (o: Record<string, never>) => Promise<{ items: Konto[] }>;
  folders: (o: { account: string }) => Promise<{ items: Ordner[] }>;
  index: (o: { account: string; folder: string; since: number; before: number }) => Promise<{ validity: string; next: number | null; items: Kopf[] }>;
  indexText: (o: { account: string; folder: string; validity: string; uids: number[] }) => Promise<{ items: Array<{ uid: number; text?: string; files?: Array<{ name?: string }> }> }>;
  /** Mehrere Mails eines Ordners in einem Aufruf (hier nur „move“). */
  actions?: (o: { account: string; folder: string; validity: string; action: "move"; uids: number[]; target: string }) => Promise<{ ok?: boolean; done?: number; missing?: number }>;
  /** Die unveränderte Mail mit Anhängen. */
  original?: (o: { account: string; folder: string; validity: string; uid: number }) => Promise<{ sourceBase64?: string }>;
  locate?: (o: { account: string; folder: string; messageId: string }) => Promise<{ validity: string; uid: number | null }>;
  send?: (o: { account: string; draft: { submission: string; to: string; cc: string; bcc: string; subject: string; text: string; attachments: Array<{ name: string; type: string; data: string }> } }) => Promise<{ status?: string; noticeCode?: string }>;
};

export const mailGeraet = (): Geraet | null => (window as unknown as { Capacitor?: { Plugins?: { ProMail?: Geraet } } }).Capacitor?.Plugins?.ProMail ?? null;
export const KEIN_POSTFACH = "In dieser App gibt es kein Postfach. E-Mails in der Akte gibt es in der Android-App (Eingang › E-Mail-Wege › E-Mail in der Akte).";
export const KEIN_KONTO = "Im Postfach der App ist noch kein Konto verbunden.";
/** Höchstens so viele Seiten Kopfzeilen (je 100) je Konto: eine Suche soll kein ganzes Postfach laden. */
export const MAIL_SEITEN = 3;

const GRUND: Record<string, string> = {
  APP_OFFLINE: "Das Internet der App ist aus. Ohne Internet ist das Postfach nicht erreichbar.",
  AUTH_FAILED: "Die Anmeldung am Postfach ist fehlgeschlagen. Bitte das Konto im Postfach prüfen.",
  VAULT_LOCKED: "Der Speicherort des Postfachs ist gesperrt.",
};
/** Fehler des Geräts als fester Satz der App (ohne Inhalt aus dem Postfach). */
export const mailFehler = (e: unknown) => GRUND[String((e as { code?: string })?.code || "")] || "Das Postfach war nicht erreichbar.";

const posteingang = (ordner: Ordner[]) => ordner.find((f) => f.path === "INBOX" || f.specialUse === "\\Inbox") || ordner.find((f) => !f.collection && !f.noSelect) || null;

/** Kopfzeilen des Posteingangs aller Konten seit `tage` Tagen. Ein Konto, das nicht antwortet, hält die anderen nicht auf. */
export async function mailZeilenHolen(g: Geraet, tage: number, jetzt = Date.now()): Promise<{ zeilen: MailZeile[]; konten: number; fehler: string[] }> {
  let konten: Konto[];
  try { konten = (await g.accounts({})).items || []; } catch (e) { throw new Error(mailFehler(e)); }
  const zeilen: MailZeile[] = [], fehler = new Set<string>(), since = jetzt - tage * 86_400_000;
  for (const k of konten) {
    try {
      const o = posteingang((await g.folders({ account: k.id })).items || []);
      if (!o) continue;
      let before = 0;
      for (let seite = 0; seite < MAIL_SEITEN; seite++) {
        const p = await g.index({ account: k.id, folder: o.path, since, before });
        for (const m of p.items || []) if (Number.isSafeInteger(m.uid)) zeilen.push({ konto: k.id, kontoName: k.email || "Konto", ordner: o.path, validity: String(p.validity), uid: m.uid, von: String(m.from || ""), betreff: String(m.subject || ""), datum: Number(m.date) || 0, ...(typeof m.messageId === "string" && m.messageId ? { messageId: m.messageId } : {}) });
        if (p.next == null) break;
        before = p.next;
      }
    } catch (e) { fehler.add(mailFehler(e)); }
  }
  return { zeilen, konten: konten.length, fehler: [...fehler] };
}

/** Lesbarer Text einer Mail und die Namen ihrer Anhänge (nie deren Inhalt). */
export async function mailTextHolen(g: Geraet, z: MailZeile): Promise<{ text: string; anhaenge: string[] }> {
  try {
    const r = await g.indexText({ account: z.konto, folder: z.ordner, validity: z.validity, uids: [z.uid] });
    const m = (r.items || []).find((x) => x.uid === z.uid);
    if (!m) throw new Error("Diese Mail liegt dort nicht mehr.");
    return { text: String(m.text || ""), anhaenge: (m.files || []).map((f) => String(f.name || "")).filter(Boolean) };
  } catch (e) { throw new Error(e instanceof Error && !(e as { code?: string }).code ? e.message : mailFehler(e)); }
}


// ── Werkzeugliste (Klaus 01.12.2026): was die App nach dem Tipp an der Karte im Postfach tut ───────────────────────────────────
// Jede dieser Funktionen wird nur aus bestaetigen() im Claude-Fenster gerufen – nie aus dem Lauf des Kerns.
const GRUND_TAT: Record<string, string> = { ...GRUND, MOVE_UNSUPPORTED: "Dieser Anbieter erlaubt kein sicheres Verschieben. Bitte im Postfach selbst verschieben.", FOLDER_CHANGED: "Der Ordner wurde beim Anbieter neu aufgebaut. Bitte im Postfach aktualisieren und es noch einmal versuchen.", FOLDER_FAILED: "Der Ordner ließ sich beim Anbieter nicht ändern.", MESSAGE_MISSING: "Eine der Mails liegt dort nicht mehr.", MESSAGE_TOO_LARGE: "Die Nachricht ist zu groß (Anlagen zusammen höchstens 5 MB)." };
const tatFehler = (e: unknown) => new Error(GRUND_TAT[String((e as { code?: string })?.code || "")] || "Das Postfach hat das nicht angenommen.");
const b64Bytes = (b64: string) => { const t = atob(b64 || ""); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const bytesB64 = (u: Uint8Array) => { let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };

/** Die Ordner der genannten Konten, wie der Anbieter sie nennt. Ein Konto, das nicht antwortet, hat keine. */
export async function mailOrdnerHolen(g: Geraet, konten: string[]): Promise<Record<string, MailOrdner[]>> {
  const aus: Record<string, MailOrdner[]> = {};
  for (const k of new Set(konten)) { try { aus[k] = (await g.folders({ account: k })).items || []; } catch { aus[k] = []; } }
  return aus;
}
/** Verschiebt Mails in den Zielordner ihres Kontos (je Konto und Ordner ein Aufruf). Gibt zurück, wie viele der Anbieter annahm. */
export async function mailsVerschieben(g: Geraet, mails: MailZeile[], ziele: Record<string, string>): Promise<number> {
  if (!g.actions) throw new Error("Diese Fassung der App kann im Postfach nicht verschieben.");
  const gruppen = new Map<string, MailZeile[]>();
  for (const m of mails) { const k = `${m.konto}\n${m.ordner}\n${m.validity}`; gruppen.set(k, [...(gruppen.get(k) || []), m]); }
  let n = 0;
  for (const gruppe of gruppen.values()) {
    const ziel = ziele[gruppe[0].konto];
    if (!ziel) throw new Error("Für eines der Konten fehlt der Zielordner.");
    try { const r = await g.actions({ account: gruppe[0].konto, folder: gruppe[0].ordner, validity: gruppe[0].validity, action: "move", uids: gruppe.map((m) => m.uid), target: ziel }); n += typeof r?.done === "number" ? r.done : gruppe.length; }
    catch (e) { throw tatFehler(e); }
  }
  return n;
}
/** Legt verschobene Mails zurück: jede wird im Zielordner über ihre Message-ID gesucht. Ohne Message-ID oder wenn sie dort nicht mehr
 *  liegt, bleibt sie, wo sie ist; die Zahl der zurückgelegten kommt zurück. */
export async function mailsZuruecklegen(g: Geraet, mails: MailZeile[], ziele: Record<string, string>): Promise<number> {
  if (!g.actions || !g.locate) throw new Error("Diese Fassung der App kann das nicht zurücknehmen. Bitte im Postfach selbst zurücklegen.");
  let n = 0;
  for (const m of mails) {
    const ziel = ziele[m.konto];
    if (!ziel || !m.messageId) continue;
    try {
      const ort = await g.locate({ account: m.konto, folder: ziel, messageId: m.messageId });
      if (!ort?.uid) continue;
      await g.actions({ account: m.konto, folder: ziel, validity: String(ort.validity), action: "move", uids: [ort.uid], target: m.ordner });
      n++;
    } catch { /* diese Mail bleibt im Zielordner */ }
  }
  return n;
}
/** Die ganze Mail als .eml-Datei (mit Anhängen), für den Eingang der Akte. Im Postfach ändert sich dadurch nichts. */
export async function mailAlsDatei(g: Geraet, z: MailZeile): Promise<File> {
  if (!g.original) throw new Error("Diese Fassung der App kann die Mail nicht holen.");
  let bytes: Uint8Array;
  try { bytes = b64Bytes((await g.original({ account: z.konto, folder: z.ordner, validity: z.validity, uid: z.uid }))?.sourceBase64 || ""); } catch (e) { throw tatFehler(e); }
  if (!bytes.length) throw new Error("Die Mail ließ sich beim Anbieter nicht laden.");
  const name = ((z.betreff || "E-Mail").replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").trim().slice(0, 80) || "E-Mail") + ".eml";
  return new File([bytes as BlobPart], name, { type: "message/rfc822" });
}
export const MAIL_ANLAGE_MAX = 5 * 1024 * 1024;
/** Sendet eine E-Mail über das Konto des Postfachs. Wird nur nach dem Tipp auf „Jetzt senden“ gerufen. Kein zweiter Versuch: ein
 *  unklares Ergebnis kommt als „unklar“ zurück und wird nie von selbst wiederholt. */
export async function mailSenden(g: Geraet, konto: string, e: { an: string; betreff: string; text: string; anlage?: File | null }): Promise<"gesendet" | "unklar"> {
  if (!g.send) throw new Error("Diese Fassung der App kann nicht senden. Der Entwurf lässt sich im Schreibfenster öffnen.");
  if (e.anlage) e = { ...e, anlage: await ohneReste(e.anlage) };
  if (e.anlage && e.anlage.size > MAIL_ANLAGE_MAX) throw new Error("Die Anlage ist größer als 5 MB.");
  const attachments = e.anlage ? [{ name: e.anlage.name, type: e.anlage.type || "application/octet-stream", data: bytesB64(new Uint8Array(await e.anlage.arrayBuffer())) }] : [];
  let r: { status?: string };
  try { r = await g.send({ account: konto, draft: { submission: crypto.randomUUID(), to: e.an, cc: "", bcc: "", subject: e.betreff, text: e.text, attachments } }); }
  catch (fehler) {
    const code = String((fehler as { code?: string })?.code || "");
    if (code === "SEND_UNCERTAIN" || code === "SENT_COPY_UNCONFIRMED") return "unklar";
    throw tatFehler(fehler);
  }
  return r?.status === "sent" ? "gesendet" : "unklar";
}
export async function mailKonten(g: Geraet): Promise<Array<{ id: string; email: string }>> {
  try { return ((await g.accounts({})).items || []).map((k) => ({ id: k.id, email: k.email || "Konto" })); } catch (e) { throw new Error(mailFehler(e)); }
}
