/** Annahme aus Private Brain Pro (Klaus 04.12.2026: „Familienakte nimmt an wie die Private Akte“). Reiner Kern ohne Importe.
 *
 *  Ein Protokoll für alle Rahmen (Brief Arbeitstisch, Teil 3/4):
 *    Akte → Rahmen   `akte-hallo`     { akte, fassung, bereiche[] }            beim Laden und auf `akte-bereit`
 *    Rahmen → Akte   `akte-ablegen`   { id, mail?, teile[] }                   ein Paket je Mail: Anhänge einzeln, Mail als Rückweg
 *    Akte → Rahmen   `akte-abgelegt`  { id, ok, text, teile[{ name, ok, bereich, stand }] }
 *    Akte → Rahmen   `akte-mail-oeffnen` { konto, ordner, messageId }           Rückweg „Mail öffnen ›“
 *  Über den Pro-Tresor (eigene App) reisen dieselben Angaben je Datei in der Begleitdatei `familienakte-uebergabe.json` (Feld `mail`).
 *  Die Familienakte legt nichts ungefragt ab: jedes Teil wird ein eigener Eingang mit Vorschlag und Herkunft. */
export const AKTE_NAME = "Familienakte";
export const ANNAHME_QUELLE = "Private Brain Pro";
export const ANNAHME_FASSUNG = 1;
export const MAX_TEILE = 30;
export const MAX_BYTES = 20 * 1024 * 1024;

export type MailHerkunft = { konto?: string; ordner?: string; messageId?: string; von?: string; betreff?: string; datum?: string };
export type AnnahmeTeil = { name: string; typ: string; bytes: Uint8Array; bereich?: string; titel?: string; datum?: string; absender?: string; text?: string };
export type AnnahmePaket = { id: string; mail: MailHerkunft | null; teile: AnnahmeTeil[]; ausgelassen: Array<{ name: string; grund: string }> };

const klar = (v: unknown, max: number) => typeof v === "string" && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v) ? v.trim() : "";
const zeile = (v: unknown, max: number) => klar(v, max).replace(/[\r\n\t]+/g, " ");
/** Dateiname ohne Pfad und ohne Zeichen, die ein Dateisystem nicht nimmt. Leer = unbrauchbar. */
export function sichererName(v: unknown): string {
  const n = zeile(v, 255).replace(/[\\/:*?"<>|]/g, "_").replace(/^\.+/, "").trim().slice(0, 120);
  return n && n !== "_" ? n : "";
}

/** Nur bekannte Textfelder, jedes begrenzt; ohne brauchbare Angabe null. */
export function mailHerkunftLesen(v: unknown): MailHerkunft | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, unknown>, out: MailHerkunft = {};
  for (const [k, max] of [["konto", 200], ["ordner", 300], ["messageId", 500], ["von", 300], ["betreff", 300], ["datum", 40]] as const) { const t = zeile(m[k], max); if (t) out[k] = t; }
  if (out.datum && Number.isNaN(Date.parse(out.datum))) delete out.datum;
  return Object.keys(out).length ? out : null;
}
/** Der Rückweg braucht mindestens die Message-ID oder Konto + Ordner + Betreff. */
export const rueckwegMoeglich = (m: MailHerkunft | null | undefined) => Boolean(m && (m.messageId || (m.konto && m.ordner && m.betreff)));

const tag = (iso?: string) => { if (!iso) return ""; const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }); };
/** „aus Mail von Stadtwerke, 12.11.2026“ – der Satz an Eingang und Unterlage. */
export function herkunftSatz(m: MailHerkunft | null | undefined): string {
  if (!m) return "";
  const von = (m.von || "").replace(/\s*<[^>]*>\s*$/, "").replace(/^"|"$/g, "").trim() || m.von || "";
  return ["aus Mail", von ? `von ${von}` : "", tag(m.datum) ? `, ${tag(m.datum)}` : ""].join(" ").replace(/ ,/g, ",").replace(/\s+/g, " ").trim();
}
/** Hinweis für die Notiz der Unterlage (bleibt, auch wenn die Mail später fehlt). */
export const herkunftNotiz = (m: MailHerkunft | null | undefined) => m ? `${herkunftSatz(m).replace(/^aus/, "Aus")}${m.betreff ? ` · Betreff „${m.betreff}“` : ""}` : "";

export function akteHallo(bereiche: readonly string[]) {
  return { typ: "akte-hallo" as const, akte: AKTE_NAME, fassung: ANNAHME_FASSUNG, bereiche: [...new Set(bereiche.map((b) => zeile(b, 100)).filter(Boolean))].slice(0, 200) };
}

/** Prüft ein Paket aus dem Rahmen. Wirft mit einfachem Text, wenn nichts Brauchbares darin ist; einzelne unbrauchbare Teile
 *  werden ausgelassen und benannt (nichts wird geraten, nichts halb übernommen). Gleiche Namen werden durchgezählt. */
export function akteAblegenLesen(daten: unknown): AnnahmePaket {
  if (!daten || typeof daten !== "object") throw new Error("Die Übergabe ist leer.");
  const d = daten as Record<string, unknown>;
  const id = zeile(d.id, 100); if (!id) throw new Error("Die Übergabe trägt keine Kennung.");
  if (!Array.isArray(d.teile) || !d.teile.length) throw new Error("Die Übergabe enthält keine Datei.");
  if (d.teile.length > MAX_TEILE) throw new Error(`Die Übergabe enthält mehr als ${MAX_TEILE} Dateien. Bitte in mehreren Schritten geben.`);
  const teile: AnnahmeTeil[] = [], ausgelassen: AnnahmePaket["ausgelassen"] = [], namen = new Map<string, number>();
  for (const roh of d.teile) {
    const t = (roh && typeof roh === "object" ? roh : {}) as Record<string, unknown>;
    const name = sichererName(t.name);
    if (!name) { ausgelassen.push({ name: "(ohne Namen)", grund: "kein brauchbarer Dateiname" }); continue; }
    if (!(t.bytes instanceof Uint8Array) || !t.bytes.length) { ausgelassen.push({ name, grund: "leer" }); continue; }
    if (t.bytes.length > MAX_BYTES) { ausgelassen.push({ name, grund: "größer als 20 MB" }); continue; }
    const n = (namen.get(name.toLowerCase()) || 0) + 1; namen.set(name.toLowerCase(), n);
    const eindeutig = n === 1 ? name : name.replace(/(\.[^.]{1,8})?$/, (e) => ` (${n})${e}`);
    const teil: AnnahmeTeil = { name: eindeutig, typ: /^[\w.+-]+\/[\w.+-]+$/.test(String(t.typ || "")) ? String(t.typ) : "application/octet-stream", bytes: t.bytes };
    for (const [k, max] of [["bereich", 100], ["titel", 200], ["datum", 40], ["absender", 200]] as const) { const v = zeile(t[k], max); if (v) teil[k] = v; }
    const text = klar(t.text, 4000); if (text) teil.text = text;
    if (teil.datum && Number.isNaN(Date.parse(teil.datum))) delete teil.datum;
    teile.push(teil);
  }
  if (!teile.length) throw new Error(`Keine der ${d.teile.length === 1 ? "Datei war" : "Dateien war"} brauchbar (${ausgelassen.map((a) => `${a.name}: ${a.grund}`).join("; ")}).`);
  return { id, mail: mailHerkunftLesen(d.mail), teile, ausgelassen };
}

export type AbgelegtTeil = { name: string; ok: boolean; bereich?: string; stand: "eingang" | "nicht-angenommen"; grund?: string };
export function akteAbgelegt(id: string, ok: boolean, text: string, teile: AbgelegtTeil[] = []) {
  return { typ: "akte-abgelegt" as const, id, ok, akte: AKTE_NAME, text, teile };
}
/** Ein Satz für die Rückmeldung an Private Brain und die Meldung in der Akte. */
export function annahmeSatz(n: number, ausgelassen: number, mail: MailHerkunft | null): string {
  const was = n === 1 ? "Eine Unterlage liegt" : `${n} Unterlagen liegen`;
  return `${was} im Eingang der Familienakte${mail ? ` (${herkunftSatz(mail)})` : ""} – dort prüfen und ablegen.${ausgelassen ? ` ${ausgelassen === 1 ? "Eine Datei wurde" : `${ausgelassen} Dateien wurden`} nicht angenommen.` : ""}`;
}
