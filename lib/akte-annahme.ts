/** Annahme aus Private Brain Pro (Klaus 04.12.2026: „Familienakte nimmt an wie die Private Akte“). Reiner Kern, nur `notiz-teil.ts` (auch rein).
 *
 *  Es gilt das Protokoll von Private Brain Pro (Zweig `claude/n2-arbeitstisch`, `docs/ARBEITSTISCH.md`, `assets/akte.js`):
 *    Rahmen → Akte   `akte-bereit`    { app: "private-brain", protokoll: 1 }                       beim Laden
 *    Akte → Rahmen   `akte-hallo`     { akte: "familienakte", name, bereiche[], orte[] }           als Antwort und beim Laden des Rahmens
 *    Rahmen → Akte   `akte-ablegen`   { id, quelle, dateien: [{ datei: File, bereich, titel, datum, absender, text, notiz, herkunft }] }
 *    Akte → Rahmen   `akte-abgelegt`  { id, ok, text }                                             binnen 60 s
 *  `herkunft` bei Mails: { art: "mail", konto, ordner, validity, uid, messageId, von, betreff, datum, rueckweg }; der Rückweg
 *  „Mail öffnen ›“ öffnet den Rahmen mit `#pb-mail=<JSON a,f,v,u,m>`. Über den Pro-Tresor tragen die Einträge der Begleitdatei
 *  `familienakte-uebergabe.json` dieselbe `herkunft` (dazu `titel`, `datum`).
 *  Die Familienakte legt nichts ungefragt ab: jede Datei wird ein eigener Eingang mit Vorschlag und Herkunft. */
import { notizAusTeilen } from "./notiz-teil.ts";
export const AKTE_NAME = "Familienakte";
export const AKTE_KENNUNG = "familienakte";
export const ANNAHME_QUELLE = "Private Brain Pro";
export const ANNAHME_FASSUNG = 1;
export const MAX_TEILE = 30;
export const MAX_BYTES = 20 * 1024 * 1024;

export type MailHerkunft = { konto?: string; ordner?: string; validity?: string; uid?: string; messageId?: string; von?: string; betreff?: string; datum?: string };
export type AnnahmeTeil = { name: string; datei: File; bereich?: string; titel?: string; datum?: string; absender?: string; text?: string; notiz?: string; mail?: MailHerkunft };
export type AnnahmePaket = { id: string; /** die Mail des Pakets (erste Herkunft), für Meldungen */ mail: MailHerkunft | null; teile: AnnahmeTeil[]; ausgelassen: Array<{ name: string; grund: string }> };

const klar = (v: unknown, max: number) => typeof v === "string" && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v) ? v.trim() : "";
const zeile = (v: unknown, max: number) => klar(v, max).replace(/[\r\n\t]+/g, " ");
/** Dateiname ohne Pfad und ohne Zeichen, die ein Dateisystem nicht nimmt. Leer = unbrauchbar. */
export function sichererName(v: unknown): string {
  const n = zeile(v, 255).replace(/[\\/:*?"<>|]/g, "_").replace(/^\.+/, "").trim().slice(0, 120);
  return n && n !== "_" ? n : "";
}

/** Nur bekannte Textfelder, jedes begrenzt; ohne brauchbare Angabe null. Nimmt `herkunft` von Private Brain (art „mail“). */
export function mailHerkunftLesen(v: unknown): MailHerkunft | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, unknown>, out: MailHerkunft = {};
  if (m.art !== undefined && m.art !== "mail") return null;
  for (const [k, max] of [["konto", 200], ["ordner", 300], ["validity", 40], ["uid", 40], ["messageId", 500], ["von", 300], ["betreff", 300], ["datum", 40]] as const) {
    const roh = typeof m[k] === "number" && Number.isFinite(m[k]) ? String(m[k]) : m[k]; const t = zeile(roh, max); if (t) out[k] = t; }
  if (out.datum && Number.isNaN(Date.parse(out.datum))) delete out.datum;
  // Der Rückweg von Private Brain trägt dieselben Angaben als `#pb-mail=<JSON a,f,v,u,m>`; fehlende Felder werden daraus ergänzt.
  const weg = typeof m.rueckweg === "string" && m.rueckweg.length <= 3000 ? m.rueckweg.match(/#pb-mail=(.+)$/) : null;
  if (weg) try { const j = JSON.parse(decodeURIComponent(weg[1])) as Record<string, unknown>;
    for (const [kurz, k, max] of [["a", "konto", 200], ["f", "ordner", 300], ["v", "validity", 40], ["u", "uid", 40], ["m", "messageId", 500]] as const) { const t = zeile(typeof j[kurz] === "number" ? String(j[kurz]) : j[kurz], max); if (t && !out[k]) out[k] = t; }
  } catch { /* Rückweg nicht lesbar: es bleiben die Felder */ }
  return Object.keys(out).length ? out : null;
}
/** Der Anker, mit dem das Postfach genau diese Mail zeigt (Form von Private Brain: a Konto, f Ordner, v Gültigkeit, u UID als Zahl, m Message-ID). */
export function rueckwegAnker(m: MailHerkunft): string {
  return `#pb-mail=${encodeURIComponent(JSON.stringify({ a: m.konto || "", f: m.ordner || "", v: m.validity || "", u: m.uid && /^\d{1,15}$/.test(m.uid) ? Number(m.uid) : null, m: m.messageId || "" }))}`;
}
/** Der Rückweg braucht mindestens die Message-ID oder Konto + Ordner + UID. */
export const rueckwegMoeglich = (m: MailHerkunft | null | undefined) => Boolean(m && (m.messageId || (m.konto && m.ordner && m.uid)));

const tag = (iso?: string) => { if (!iso) return ""; const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }); };
/** „aus Mail von Stadtwerke, 12.11.2026“ – der Satz an Eingang und Unterlage. */
export function herkunftSatz(m: MailHerkunft | null | undefined): string {
  if (!m) return "";
  const von = (m.von || "").replace(/\s*<[^>]*>\s*$/, "").replace(/^"|"$/g, "").trim() || m.von || "";
  return ["aus Mail", von ? `von ${von}` : "", tag(m.datum) ? `, ${tag(m.datum)}` : ""].join(" ").replace(/ ,/g, ",").replace(/\s+/g, " ").trim();
}
/** Hinweis für die Notiz der Unterlage (bleibt, auch wenn die Mail später fehlt). */
export const herkunftNotiz = (m: MailHerkunft | null | undefined) => m ? notizAusTeilen([herkunftSatz(m).replace(/^aus/, "Aus"), m.betreff ? `Betreff „${m.betreff}“` : ""]) : "";

/** S12 (07.12.2026, wie die Private Akte `pa_herkunft_v1`, hier in den Daten der Unterlage): der Rückweg aus einer Notiz – nur wenn
 *  dort ein vollständiger Anker `#pb-mail=<JSON>` steht. Der Satz „Aus Mail von …“ allein reicht nicht (keine Kennung der Mail). */
export function herkunftAusNotiz(notiz: string | null | undefined): MailHerkunft | null {
  const anker = typeof notiz === "string" ? notiz.match(/#pb-mail=([^\s"'„“<>]{4,3000})/) : null;
  if (!anker) return null;
  try { JSON.parse(decodeURIComponent(anker[1])); } catch { return null; }
  const m = mailHerkunftLesen({ art: "mail", rueckweg: anker[0] });
  return rueckwegMoeglich(m) ? m : null;
}
type HerkunftEingang = { status: string; savedDocumentId?: string | null; uebergabeVorschlag?: { mail?: MailHerkunft } | null };
type HerkunftDokument = { id: string; notes?: string | null; mailHerkunft?: MailHerkunft | null };
/** Unterlagen ohne gespeicherte Herkunft, die eine bekommen: aus dem übernommenen Eingang (Mail aus Private Brain Pro, über
 *  `akte-ablegen` oder die Begleitdatei im Pro-Tresor), sonst einmal aus einem sicheren Anker in der Notiz. Nie überschrieben. */
export function mailHerkunftNachtragen(eingang: readonly HerkunftEingang[], dokumente: readonly HerkunftDokument[]): Array<{ id: string; mail: MailHerkunft }> {
  const ausEingang = new Map<string, MailHerkunft>();
  for (const e of eingang) {
    const mail = e.uebergabeVorschlag?.mail;
    if (e.status === "Übernommen" && e.savedDocumentId && mail && rueckwegMoeglich(mail) && !ausEingang.has(e.savedDocumentId)) ausEingang.set(e.savedDocumentId, mail);
  }
  const aus: Array<{ id: string; mail: MailHerkunft }> = [];
  for (const d of dokumente) {
    if (d.mailHerkunft) continue;
    const mail = ausEingang.get(d.id) || herkunftAusNotiz(d.notes);
    if (mail) aus.push({ id: d.id, mail: { ...mail } });
  }
  return aus;
}

export function akteHallo(bereiche: readonly string[], orte: readonly string[] = []) {
  return { typ: "akte-hallo" as const, akte: AKTE_KENNUNG, name: AKTE_NAME, protokoll: ANNAHME_FASSUNG,
    bereiche: [...new Set(bereiche.map((b) => zeile(b, 100)).filter(Boolean))].slice(0, 200),
    // Android-Ordnerfreigaben der Akte: Private Brain gibt nie eine Freigabe zurück, die die Akte noch braucht.
    orte: [...new Set(orte.filter((o) => typeof o === "string" && o.startsWith("content://") && o.length <= 2000))].slice(0, 20) };
}

type DateiArt = { name: string; size: number; type: string };
const istDatei = (v: unknown): v is File => typeof File !== "undefined" ? v instanceof File : Boolean(v && typeof (v as DateiArt).name === "string" && typeof (v as DateiArt).size === "number");
/** Prüft ein Paket aus dem Rahmen. Wirft mit einfachem Text, wenn nichts Brauchbares darin ist; einzelne unbrauchbare Dateien
 *  werden ausgelassen und benannt (nichts wird geraten, nichts halb übernommen). Gleiche Namen werden durchgezählt. */
export function akteAblegenLesen(daten: unknown): AnnahmePaket {
  if (!daten || typeof daten !== "object") throw new Error("Die Übergabe ist leer.");
  const d = daten as Record<string, unknown>;
  const id = zeile(d.id, 100); if (!id) throw new Error("Die Übergabe trägt keine Kennung.");
  if (!Array.isArray(d.dateien) || !d.dateien.length) throw new Error("Die Übergabe enthält keine Datei.");
  if (d.dateien.length > MAX_TEILE) throw new Error(`Die Übergabe enthält mehr als ${MAX_TEILE} Dateien. Bitte in mehreren Schritten geben.`);
  const teile: AnnahmeTeil[] = [], ausgelassen: AnnahmePaket["ausgelassen"] = [], namen = new Map<string, number>();
  for (const roh of d.dateien) {
    const t = (roh && typeof roh === "object" ? roh : {}) as Record<string, unknown>;
    const quelle = istDatei(t.datei) ? t.datei : null;
    const name = sichererName(quelle?.name);
    if (!quelle || !name) { ausgelassen.push({ name: name || "(ohne Namen)", grund: quelle ? "kein brauchbarer Dateiname" : "keine Datei" }); continue; }
    if (!quelle.size) { ausgelassen.push({ name, grund: "leer" }); continue; }
    if (quelle.size > MAX_BYTES) { ausgelassen.push({ name, grund: "größer als 20 MB" }); continue; }
    const n = (namen.get(name.toLowerCase()) || 0) + 1; namen.set(name.toLowerCase(), n);
    const eindeutig = n === 1 ? name : name.replace(/(\.[^.]{1,8})?$/, (e) => ` (${n})${e}`);
    const typ = /^[\w.+-]+\/[\w.+-]+$/.test(quelle.type) ? quelle.type : "application/octet-stream";
    const datei = eindeutig === quelle.name && typ === quelle.type ? quelle : new File([quelle], eindeutig, { type: typ, lastModified: quelle.lastModified });
    const teil: AnnahmeTeil = { name: eindeutig, datei };
    for (const [k, max] of [["bereich", 100], ["titel", 200], ["datum", 40], ["absender", 200], ["notiz", 1000]] as const) { const v = zeile(t[k], max); if (v) teil[k] = v; }
    const text = klar(t.text, 4000); if (text) teil.text = text;
    if (teil.datum && Number.isNaN(Date.parse(teil.datum))) delete teil.datum;
    const mail = mailHerkunftLesen(t.herkunft); if (mail) teil.mail = mail;
    teile.push(teil);
  }
  if (!teile.length) throw new Error(`Keine der ${d.dateien.length === 1 ? "Datei war" : "Dateien war"} brauchbar (${ausgelassen.map((a) => `${a.name}: ${a.grund}`).join("; ")}).`);
  return { id, mail: teile.find((t) => t.mail)?.mail || null, teile, ausgelassen };
}

export function akteAbgelegt(id: string, ok: boolean, text: string) {
  return { typ: "akte-abgelegt" as const, id, ok, text };
}
/** Ein Satz für die Rückmeldung an Private Brain und die Meldung in der Akte. */
export function annahmeSatz(n: number, ausgelassen: number, mail: MailHerkunft | null): string {
  const was = n === 1 ? "Eine Unterlage liegt" : `${n} Unterlagen liegen`;
  return `${was} im Eingang der Familienakte${mail ? ` (${herkunftSatz(mail)})` : ""} – dort prüfen und ablegen.${ausgelassen ? ` ${ausgelassen === 1 ? "Eine Datei wurde" : `${ausgelassen} Dateien wurden`} nicht angenommen.` : ""}`;
}
