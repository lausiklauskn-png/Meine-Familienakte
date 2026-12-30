import { demoActive } from "../lib/demo-workspace.ts";
import { androidFenster } from "../lib/android-schritt.ts";
import { tresorOrdnerGueltig } from "../lib/tresor-ordner.ts";
import type { ProApp, ProUebergabe } from "./pro-uebergabe";
import type { OhneEintrag } from "../lib/tresor-befund";
export type ProTresorZustand = { status: "getrennt" | "offen" | "gesperrt" | "nicht_erreichbar"; id?: string; ort?: string; code?: string; uebergaben?: boolean; angelegt?: boolean; /** 2.28.144: gemeinsamer Tresor nur für Übergaben, wenn die Akte woanders liegt (Android). */ uebergabeOrt?: { id: string; ort?: string; status: "offen" | "gesperrt" | "nicht_erreichbar"; code?: string } };
interface ProTresorPlugin {
  ohneEintrag?(args: { vaultId: string }): Promise<{ items: OhneEintrag[] }>;
  zustand(): Promise<ProTresorZustand>;
  verbinden(): Promise<ProTresorZustand>;
  /** Nur Android: Speicher wählen, Hauptordner finden oder anlegen, ein Passwort (Klaus 2026-11-04). */
  einrichten?(): Promise<ProTresorZustand>;
  entsperren(): Promise<ProTresorZustand>;
  sperren(): Promise<void>;
  speichern(args: { vaultId: string; documentId: string; name: string; mime: string; date: number; data: string; auszug?: string }): Promise<{ vaultId: string; entryId: string; sha256: string; size: number }>;
  lesen(args: { vaultId: string; entryId: string }): Promise<{ data: string }>;
  uebergabeSenden(args: { vaultId: string; ziel: ProApp; transferId: string; documentId: string; bezug?: string; name: string; mime: string; data: string }): Promise<{ vaultId: string; entryId: string; sha256: string; size: number; stand: string }>;
  uebergabeEingang(args: { vaultId: string }): Promise<{ items: Array<{ entryId: string; vertrag?: ProUebergabe; fehler?: string }> }>;
  uebergabeLesen(args: { vaultId: string; entryId: string }): Promise<{ vertrag: ProUebergabe; data: string }>;
  uebergabeQuittieren(args: { vaultId: string; entryId: string; sha256: string }): Promise<{ stand: string }>;
  uebergabeStand(args: { vaultId: string; ziel: ProApp; entryId: string }): Promise<{ bestaetigt: boolean }>;
  /** 2.28.144: selbst Gesendetes noch einmal lesen (ältere Hüllen kennen es nicht). */
  uebergabeGesendetLesen?(args: { vaultId: string; ziel: ProApp; entryId: string }): Promise<{ data: string }>;
  /** Stufe C (Plan Pseudonymisieren): Profile für die Maske im gemeinsamen Fach „profile“ (je App die neueste Datei). */
  profilLesen?(args: { vaultId: string }): Promise<{ items: Array<{ schreiber: string; datum: number; sha256: string; text?: string; fehler?: string }> }>;
  profilSchreiben?(args: { vaultId: string; text: string }): Promise<{ vaultId: string; entryId: string; sha256: string; size: number }>;
  /** Android-Ordnerfreigaben der Akte (Tresor, Modellablage, gemerkte Ordner) – für `akte-hallo`. */
  orte?(): Promise<{ orte: string[] }>;
  /** 2.28.144 (Android): gemeinsamer Tresor für Übergaben, Spuren der Ziel-App, Arbeitsplatz-Wechsel nach dem Umzug. */
  zielBenutzt?(args: { vaultId: string; ziel: ProApp }): Promise<{ benutzt: boolean }>;
  uebergabeOrtWaehlen?(): Promise<{ status: string; id: string; ort: string }>;
  /** 2.28.146 (Android): freier Platz am Datenträger dieses Tresors in Bytes; -1 = nicht feststellbar */
  platz?(args: { vaultId: string }): Promise<{ frei: number }>;
  uebergabeOrtEntsperren?(args?: { bisheriger?: boolean }): Promise<{ status: string; id: string; ort: string }>;
  uebergabeOrtVergessen?(): Promise<void>;
  uebergabeOrtWirdArbeitsplatz?(args: { vaultId: string }): Promise<{ status: string; id: string; ort: string }>;
}
type NativeWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: { FamilienakteTresor?: ProTresorPlugin } } };
const cap = () => (window as NativeWindow).Capacitor;
/** 2.28.145: jede Antwort der Tresor-Brücke geht hier durch. Trägt sie Hinweise auf ein unlesbares Inhaltsverzeichnis (`tresorHinweise`), zeigt
 *  app/tresor-befund.tsx sie – kein Aufrufer kann sie verwerfen. Die Antwort bleibt unverändert; nachgefragt wird hier nie. */
function gemeldet<T>(r: T): T {
  const a = r as { status?: unknown; tresorHinweise?: unknown } | undefined;
  if (a && typeof a === "object" && (a.tresorHinweise || a.status)) try { window.dispatchEvent(new CustomEvent("familienakte:tresor-antwort", { detail: r })); } catch { /* ohne Fenster */ }
  return r;
}
const huellen = new WeakMap<object, ProTresorPlugin>();
function bruecke(): ProTresorPlugin | undefined {
  const p = cap()?.Plugins?.FamilienakteTresor; if (!p || typeof p !== "object") return p;
  let h = huellen.get(p);
  if (!h) huellen.set(p, h = new Proxy(p, { get(ziel, name) {
    const wert = Reflect.get(ziel, name, ziel) as unknown;
    return typeof wert !== "function" ? wert : (...args: unknown[]) => { const r = wert.apply(ziel, args) as unknown; return r && typeof (r as Promise<unknown>).then === "function" ? (r as Promise<unknown>).then(gemeldet) : r; };
  } }));
  return h;
}
export const proTresorVerfuegbar = () => Boolean(!demoActive() && cap()?.isNativePlatform?.() && ["android", "windows"].includes(cap()?.getPlatform?.() || "") && bruecke());
function plugin() {
  if (demoActive()) throw new Error("Der gemeinsame Pro-Tresor bleibt in der Demo getrennt.");
  const p = bruecke();
  if (!p) throw new Error("Für diesen Pro-Tresor bitte die zugehörige Android- oder Windows-App öffnen.");
  return p;
}
async function aufrufen<K extends "zustand" | "verbinden" | "entsperren" | "sperren" | "einrichten">(name: K): Promise<Awaited<ReturnType<NonNullable<ProTresorPlugin[K]>>>> {
  if (demoActive()) throw new Error("Der gemeinsame Pro-Tresor bleibt in der Demo getrennt.");
  const plugin = bruecke();
  const fn = plugin?.[name] as (() => Promise<unknown>) | undefined;
  if (!plugin || typeof fn !== "function") throw new Error("Pro-Tresor ist auf diesem Gerät nicht verfügbar.");
  return await fn.call(plugin) as Awaited<ReturnType<NonNullable<ProTresorPlugin[K]>>>;
}
/** Orte der Akte für `akte-hallo` (Vorbild Private Akte `akteOrte`): nur content://-Adressen; ohne Plugin oder ältere Hülle leer. Läuft auch
 *  ohne geöffneten Tresor; in der Demo leer. */
export async function akteFreigabeOrte(): Promise<string[]> {
  if (demoActive()) return [];
  const p = bruecke();
  if (!p || typeof p.orte !== "function") return [];
  try { const r = await p.orte(); return (Array.isArray(r?.orte) ? r.orte : []).filter((o): o is string => typeof o === "string" && o.startsWith("content://")); } catch { return []; }
}
/** Ein-Schritt-Weg nur dort, wo die App ihn kann (Android). Windows behält „Vorhandenen Pro-Tresor verbinden“. */
export const proTresorEinrichtenVerfuegbar = () => proTresorVerfuegbar() && typeof bruecke()?.einrichten === "function";
/** Code aus einer Capacitor-Ablehnung ({ code }), einer Tauri-Ablehnung (Zeichenkette) oder einem Zustand. */
export function proTresorCode(fehler: unknown): string {
  const wert = typeof fehler === "string" ? fehler
    : fehler && typeof fehler === "object" ? String((fehler as { code?: unknown }).code || (fehler as { message?: unknown }).message || "") : "";
  return /^[A-Z0-9_]+$/.test(wert) ? wert : (wert.match(/\b(?:FA_)?TRESOR_[A-Z0-9_]+/)?.[0] || "");
}
/** 2.28.152: Tresor-Code aus einem Fehler, auch wenn er weiter innen steckt (`cause`); leer = der Fehler kommt nicht vom Tresor. */
export function tresorFehlerCode(fehler: unknown): string {
  for (let e: unknown = fehler, n = 0; e && n < 5; e = (e as { cause?: unknown }).cause, n++) { const c = proTresorCode(e); if (/TRESOR_/.test(c)) return c; }
  return "";
}
const ORDNER_HINWEIS = "Bitte den Ordner wählen, in dem tresorordner.json liegt (z. B. SD-Karte › Privat Brain Pro Hauptablageordner).";
/** Verständliche Meldung je Grund. Leere Zeichenkette = kein besonderer Grund bekannt. */
export function proTresorMeldung(code: string): string {
  switch (code) {
    case "FA_TRESOR_GESPERRT": return "Der Pro-Tresor ist gesperrt. Bitte zuerst entsperren.";
    case "FA_TRESOR_FREMDE_KENNUNG": return "Anderer Tresor verbunden – bitte den Ordner wählen, in dem tresorordner.json liegt.";
    case "FA_TRESOR_NICHT_VORHANDEN": return `In diesem Ordner liegt keine tresorordner.json. ${ORDNER_HINWEIS} Es wurde kein neuer Tresor angelegt.`;
    case "FA_TRESOR_UNTERORDNER": return `Der gewählte Ordner heißt wie ein Ordner im Tresor („Tresorordner“, „Familienakte“, „Eingang-…“). Bitte eine Ebene höher wählen – am einfachsten die SD-Karte oder den Gerätespeicher selbst; die App legt „Family_Projekt_de“ dann selbst an. Es wurde nichts verändert.`;
    case "FA_TRESOR_MEHRERE": return "In diesem Speicher liegen mehrere Tresore. Bitte direkt den gewünschten Tresor-Ordner wählen. Es wurde nichts verändert.";
    case "TRESOR_NAME_UNGUELTIG": return "Dieser Ordnername geht nicht (keine Zeichen wie / \\ : * ? \" < > |, nicht der Name eines Fachs). Es wurde nichts angelegt.";
    case "TRESOR_NAME_BELEGT": return "„Family_Projekt_de“ liegt dort schon und hat Inhalt, ist aber kein lesbarer Tresor. Bitte einen anderen Speicher wählen. Es wurde nichts angelegt.";
    case "FA_TRESOR_SCHON_ARBEITSPLATZ": return "Das ist der Tresor, in dem deine Akte schon liegt. Bitte den Tresor der anderen Apps wählen (meist „Family_Projekt_de“).";
    case "TRESOR_PASSWORT_KURZ": return "Das Passwort ist zu kurz (mindestens 10 Zeichen). Es wurde nichts angelegt.";
    case "FA_TRESOR_ABGEBROCHEN": return "Wahl abgebrochen – nichts geändert, der bisherige Tresor bleibt verbunden.";
    case "FA_TRESOR_FREIGABE_FEHLT": return "Das Gerät hat keine dauerhafte Lese- und Schreibfreigabe für diesen Ordner erteilt. Bitte den Ordner erneut wählen und den Zugriff erlauben.";
    case "TRESOR_PASSWORT_FALSCH": return "Das Passwort passt nicht zu diesem Tresor. Es wurde nichts verändert.";
    case "FA_TRESOR_UMGEZOGEN": return "Dieser Tresor wurde an einen neuen Ort umgezogen. Bitte den neuen Ort wählen.";
    case "FA_TRESOR_ORT_NICHT_GESPEICHERT": return "Der gewählte Ort konnte nicht dauerhaft gemerkt werden. Bitte erneut versuchen.";
    case "FA_TRESOR_ZUSTAND_BESCHAEDIGT": return "Die gemerkte Verbindung ist beschädigt. Bitte den vorhandenen Pro-Tresor neu wählen. Die Tresordateien wurden nicht verändert.";
    case "TRESOR_BESCHAEDIGT": return "Eine Datei im Tresor ist beschädigt oder nicht lesbar. Es wurde nichts verändert.";
    case "TRESOR_SPEICHER_VOLL": return "Der Datenträger des Tresors ist voll. Es wurde nichts gespeichert. Bitte Platz schaffen und dann noch einmal versuchen.";
    case "TRESOR_FACH_SCHLUESSEL_FEHLT": return "Im Tresor fehlt die Schlüsseldatei eines Ordners, in dem schon etwas liegt. Es wurde nichts geschrieben. Bitte die Datei „fach-….json“ im Ordner „Tresorordner“ aus einer Kopie des Tresors zurückholen.";
    case "TRESOR_FACH_SCHLUESSEL_ANDERS": return "Die Schlüsseldatei eines Ordners im Tresor wurde ausgetauscht. Es wurde nichts geschrieben. Bitte den Tresor sperren und neu öffnen.";
    case "FA_TRESOR_NICHT_ERREICHBAR": case "TRESOR_ORDNER_NICHT_ERREICHBAR": case "TRESOR_DATEI_FEHLT":
      return "Der gemerkte Speicher ist gerade nicht erreichbar (z. B. SD-Karte entnommen oder Freigabe entzogen). Der Ort bleibt gemerkt; es wird kein anderer Speicher verwendet.";
    default: return "";
  }
}

export const proTresor = {
  zustand: () => aufrufen("zustand"), verbinden: () => androidFenster("Pro-Tresor verbinden", () => aufrufen("verbinden")), einrichten: () => androidFenster("Tresor einrichten", () => aufrufen("einrichten")),
  entsperren: () => androidFenster("Pro-Tresor entsperren", () => aufrufen("entsperren")), sperren: () => aufrufen("sperren"),
};

/** Offen für Ablegen/Übergeben: der Arbeitsplatz der Akte oder der gemeinsame Tresor für Übergaben. */
export const tresorOffen = (stand: ProTresorZustand, id: string) => !!id && ((stand.status === "offen" && stand.id === id) || (stand.uebergabeOrt?.status === "offen" && stand.uebergabeOrt.id === id));
/** 2.28.144: gemeinsamer Tresor für Übergaben – nur, wo die App ihn kann (Android); sonst fragt die Akte ohne diesen Weg. */
export const proUebergabeOrt = {
  verfuegbar: () => proTresorVerfuegbar() && typeof bruecke()?.uebergabeOrtWaehlen === "function",
  /** null = nicht feststellbar (ältere Hülle, Windows, Tresor zu) */
  async zielBenutzt(vaultId: string, ziel: ProApp): Promise<boolean | null> {
    const p = bruecke();
    if (typeof p?.zielBenutzt !== "function") return null;
    try { return (await p.zielBenutzt({ vaultId, ziel })).benutzt === true; } catch { return null; }
  },
  waehlen: () => androidFenster("Gemeinsamen Tresor wählen", () => plugin().uebergabeOrtWaehlen!()),
  entsperren: () => androidFenster("Gemeinsamen Tresor öffnen", () => plugin().uebergabeOrtEntsperren!()),
  /** Nach dem Umzug der Akte steht hier der bisherige Tresor – das Fenster nennt ihn so. */
  bisherigenEntsperren: () => androidFenster("Bisherigen Tresor öffnen", () => plugin().uebergabeOrtEntsperren!({ bisheriger: true })),
  async platz(vaultId: string): Promise<number> { const p = bruecke(); if (typeof p?.platz !== "function") return -1; try { const { frei } = await p.platz({ vaultId }); return typeof frei === "number" && frei >= 0 ? frei : -1; } catch { return -1; } },
  vergessen: () => plugin().uebergabeOrtVergessen!(),
  wirdArbeitsplatz: (vaultId: string) => plugin().uebergabeOrtWirdArbeitsplatz!({ vaultId }),
};

const MAX_BYTES = 20 * 1024 * 1024;
export const istProOriginal = (pfad: string) => pfad.startsWith("pro-tresor:");
const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
function originalInfo(pfad: string) {
  const u = new URL(pfad);
  const vaultId = u.hostname, entryId = u.pathname.slice(1), sha256 = u.searchParams.get("sha256") || "";
  const size = Number(u.searchParams.get("size")), name = u.searchParams.get("name") || "", mime = u.searchParams.get("mime") || "application/octet-stream";
  const date = Number(u.searchParams.get("date"));
  if (u.protocol !== "pro-tresor:" || !/^[a-z0-9-]{1,80}$/.test(vaultId) || !/^[a-z0-9-]{1,80}$/.test(entryId)
    || !/^[a-f0-9]{64}$/.test(sha256) || !Number.isSafeInteger(size) || size < 0 || size > MAX_BYTES || !name || name.length > 255 || mime.length > 200
    || !["name", "mime", "date", "size", "sha256"].every((k) => u.searchParams.getAll(k).length === 1)
    || !Number.isSafeInteger(date) || date < 0 || u.username || u.password || u.port || u.hash)
    throw new Error("Der Pro-Tresor-Verweis ist unvollständig oder beschädigt.");
  return { vaultId, entryId, sha256, size, name, mime, date };
}
export const proOriginalMerkmale = (pfad: string) => originalInfo(pfad);
export function proOriginalName(pfad: string) { return originalInfo(pfad).name; }
export function proOriginalVaultId(pfad: string) { return originalInfo(pfad).vaultId; }
async function alsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Die Quelldatei konnte nicht gelesen werden."));
    reader.onabort = () => reject(new Error("Das Lesen der Quelldatei wurde abgebrochen."));
    reader.onload = () => { const text = String(reader.result); resolve(text.slice(text.indexOf(",") + 1)); };
    reader.readAsDataURL(file);
  });
}
/** kurzfassung: Text fürs gemeinsame Inhaltsverzeichnis (lib/tresor-kurzfassung.ts), höchstens 1000 Zeichen; leer = nur der Dateiname.
 *  ordner (B11): Unterordner des Bereichs im Fach „Familienakte“ unter „Dokumente/“ (lib/tresor-ordner.ts); leer = wie bisher. */
export async function proOriginalSpeichern(vaultId: string, file: File, checksum: string, datum = 0, dokumentId?: string, kurzfassung = "", ordner = ""): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error("Die Datei ist größer als 20 MB.");
  if (!file.name || file.name.length > 255 || file.type.length > 200 || !/^[a-f0-9]{64}$/.test(checksum)) throw new Error("Name, Dateityp oder Prüfsumme der Quelldatei sind unzulässig.");
  const stand = await proTresor.zustand();
  if (!tresorOffen(stand, vaultId)) throw new Error("Bitte den zu diesem Akten-Arbeitsstand gehörenden Pro-Tresor verbinden und entsperren. Die Quelle bleibt erhalten.");
  // Stabile Kennung auch dann, wenn das Aktenregister nach nativer Ablage nicht geschrieben werden konnte.
  const date = Number.isFinite(datum) ? Math.max(0, Math.trunc(datum)) : 0;
  if (dokumentId && !/^[a-z0-9-]{1,80}$/.test(dokumentId)) throw new Error("Die Dokumentkennung ist unzulässig.");
  if (!tresorOrdnerGueltig(ordner)) ordner = "";   // ein unbrauchbarer Name legt wie bisher ab, statt die Ablage zu verhindern
  const r = await plugin().speichern({ vaultId, documentId: dokumentId || `d-${checksum}`, name: file.name,
    mime: file.type || "application/octet-stream", date, data: await alsBase64(file), ...(kurzfassung ? { auszug: kurzfassung.slice(0, 1000) } : {}), ...(ordner ? { ordner } : {}) });
  if (r.vaultId !== vaultId || r.size !== file.size || r.sha256 !== checksum || !/^[a-z0-9-]{1,80}$/.test(r.entryId))
    throw new Error("Der Pro-Tresor hat die Originaldatei nicht passend bestätigt. Die Quelle bleibt erhalten.");
  const u = new URL(`pro-tresor://${vaultId}/${r.entryId}`);
  for (const [k, v] of Object.entries({ name: file.name, mime: file.type || "application/octet-stream", date, size: r.size, sha256: checksum })) u.searchParams.set(k, String(v));
  return u.href;
}
export async function proOriginalLesen(pfad: string): Promise<File> {
  const m = originalInfo(pfad);
  const { data } = await plugin().lesen({ vaultId: m.vaultId, entryId: m.entryId });
  if (typeof data !== "string" || data.length > Math.ceil(MAX_BYTES / 3) * 4) throw new Error("Die Pro-Tresor-Datei überschreitet die zulässige Größe.");
  const bin = atob(data), bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  if (bytes.length !== m.size || hex(await crypto.subtle.digest("SHA-256", bytes)) !== m.sha256)
    throw new Error("Die Originaldatei stimmt nicht mit ihrem Pro-Tresor-Verweis überein.");
  return new File([bytes], m.name, { type: m.mime, lastModified: m.date });
}

export const proTresorUebergaben = {
  eingang: (vaultId: string) => plugin().uebergabeEingang({ vaultId }),
  stand: (vaultId: string, ziel: ProApp, entryId: string) => plugin().uebergabeStand({ vaultId, ziel, entryId }),
  async senden(vaultId: string, vertrag: ProUebergabe, file: File) {
    if (file.size > MAX_BYTES) throw new Error("Höchstens 20 MiB je Übergabe.");
    const r = await plugin().uebergabeSenden({ vaultId, ziel: vertrag.ziel, transferId: vertrag.id, documentId: vertrag.dokumentId,
      ...(vertrag.bezug ? { bezug: vertrag.bezug } : {}), name: file.name, mime: file.type, data: await alsBase64(file) });
    if (r.vaultId !== vaultId || r.size !== vertrag.groesse || r.sha256 !== vertrag.sha256 || r.stand !== "weitergegeben" || !/^[a-z0-9-]{1,80}$/.test(r.entryId)) throw new Error("Der gemeinsame Eingang hat die Weitergabe nicht passend bestätigt.");
    return r;
  },
  async lesen(vaultId: string, entryId: string) {
    const r = await plugin().uebergabeLesen({ vaultId, entryId });
    if (typeof r.data !== "string" || r.data.length > Math.ceil(MAX_BYTES / 3) * 4) throw new Error("Die Übergabe überschreitet 20 MiB.");
    const bytes = Uint8Array.from(atob(r.data), c => c.charCodeAt(0));
    return { vertrag: r.vertrag, file: new File([bytes], r.vertrag.name, { type: r.vertrag.mime, lastModified: 0 }) };
  },
  /** 2.28.145: Dateien im Übergabefach, die in keinem Verzeichnis stehen (nur auf Tipp; nur nennen). */
  ohneEintragVerfuegbar: () => proTresorVerfuegbar() && typeof bruecke()?.ohneEintrag === "function",
  async ohneEintrag(vaultId: string): Promise<OhneEintrag[]> { const r = await plugin().ohneEintrag!({ vaultId }); return Array.isArray(r?.items) ? r.items : []; },
  /** 2.28.144: ein Brief, der weitergegeben, hier aber nicht abgelegt wurde – Bytes geprüft gegen den gemerkten Ausgang. */
  gesendetLesbar: () => proTresorVerfuegbar() && typeof bruecke()?.uebergabeGesendetLesen === "function",
  async gesendetLesen(vaultId: string, vertrag: ProUebergabe, entryId: string) {
    const r = await plugin().uebergabeGesendetLesen!({ vaultId, ziel: vertrag.ziel, entryId });
    if (typeof r.data !== "string" || r.data.length > Math.ceil(MAX_BYTES / 3) * 4) throw new Error("Die Übergabe überschreitet 20 MiB.");
    const bytes = Uint8Array.from(atob(r.data), c => c.charCodeAt(0));
    if (bytes.length !== vertrag.groesse || hex(await crypto.subtle.digest("SHA-256", bytes)) !== vertrag.sha256) throw new Error("Die Datei im Pro-Tresor stimmt nicht mit der Übergabe überein.");
    return new File([bytes], vertrag.name, { type: vertrag.mime, lastModified: 0 });
  },
  async quittieren(vaultId: string, entryId: string, sha256: string) {
    const r = await plugin().uebergabeQuittieren({ vaultId, entryId, sha256 });
    if (r.stand !== "im-eingang") throw new Error("Eingang gespeichert, Rückmeldung noch offen. Erneut aufnehmen bleibt möglich.");
  },
};

/** Profile für die Maske im Pro-Tresor (Fach „profile“). Nur wenn die App den Weg kennt (ältere Hüllen: nicht verfügbar). */
export const proTresorProfile = {
  verfuegbar: () => proTresorVerfuegbar() && typeof bruecke()?.profilLesen === "function",
  async lesen(vaultId: string) {
    const p = plugin();
    if (typeof p.profilLesen !== "function") throw new Error("Diese App-Fassung kann noch keine Profile im Tresor lesen.");
    const r = await p.profilLesen({ vaultId });
    return Array.isArray(r?.items) ? r.items : [];
  },
  async schreiben(vaultId: string, text: string) {
    const p = plugin();
    if (typeof p.profilSchreiben !== "function") throw new Error("Diese App-Fassung kann noch keine Profile im Tresor speichern.");
    if (text.length > 1024 * 1024) throw new Error("Die Profile sind größer als 1 MB.");
    const r = await p.profilSchreiben({ vaultId, text });
    if (r?.vaultId !== vaultId || !/^[a-f0-9]{64}$/.test(r?.sha256 || "")) throw new Error("Der Pro-Tresor hat die Profile nicht passend bestätigt.");
    return r;
  },
};
