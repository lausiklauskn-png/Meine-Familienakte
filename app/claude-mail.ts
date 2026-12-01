// Mail für „Direkt mit Claude“ (Stufe K3): die App holt Kopfzeilen und Text aus dem Postfach der Akte (Mail-Technik ProMail,
// nur in der Android-App) – aus dem Hauptfenster, weil Capacitor Aufrufe nur von dort annimmt. Gelesen wird nur, nichts wird
// als gelesen markiert, verschoben oder gesendet. Gesucht wird im Posteingang jedes Kontos (Absender, Betreff); den Text holt
// erst mail_lesen. Was Claude davon bekommt, geht im Kern durch Prüfliste und Maske.
import type { MailZeile } from "../lib/claude-akte.ts";

type Konto = { id: string; email?: string };
type Ordner = { path: string; name?: string; specialUse?: string; collection?: boolean; noSelect?: boolean };
type Kopf = { uid: number; from?: string; subject?: string; date?: number };
type Geraet = {
  accounts: (o: Record<string, never>) => Promise<{ items: Konto[] }>;
  folders: (o: { account: string }) => Promise<{ items: Ordner[] }>;
  index: (o: { account: string; folder: string; since: number; before: number }) => Promise<{ validity: string; next: number | null; items: Kopf[] }>;
  indexText: (o: { account: string; folder: string; validity: string; uids: number[] }) => Promise<{ items: Array<{ uid: number; text?: string; files?: Array<{ name?: string }> }> }>;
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
        for (const m of p.items || []) if (Number.isSafeInteger(m.uid)) zeilen.push({ konto: k.id, kontoName: k.email || "Konto", ordner: o.path, validity: String(p.validity), uid: m.uid, von: String(m.from || ""), betreff: String(m.subject || ""), datum: Number(m.date) || 0 });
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
