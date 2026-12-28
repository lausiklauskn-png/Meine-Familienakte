/**
 * 2.28.147 „Gegenlesen mit KI“: der eine Lauf der App – außerhalb der Oberfläche, damit er beim Blättern weitergeht. Rechnung und Ablauf: lib/gegenlesekern/ (gemeinsam mit der
 * Privaten Akte). Hier: Speicher (IndexedDB, je Akte), Schlüssel, Maske, Seitenbilder, Anzeige in der Laufzeile und in der Mitteilung von Android.
 * Nichts geht hinaus ohne den Tipp auf „Start“ (oder „Weiter“); ein laufender Lauf geht nach einem Neustart der App von selbst weiter, mit denselben Angaben und derselben Grenze.
 */
import { claudeTor, anweisungPruefer } from "../lib/claude-tor.ts";
import { fremdsprachig } from "../lib/fremdsprache.ts";
import { gegenGeraet, gegenKandidaten, gegenListen, gegenUnterlage, betragsleser } from "../lib/gegenlesen-akte.ts";
import { eurVon, kostenAusAntwort, kostenVon } from "../lib/claudekern/kosten.ts";
import { BILD_KANTE, BILD_SEITEN, GEGENLESEN_FASSUNG, rahmenBauen, vergleichen, type Bild, type Kandidat, type Preis, type Rahmen, type Unterlage, type Vorschlag } from "../lib/gegenlesekern/kern.ts";
import { ausgegeben, laufFahren, laufNeu, SendeFehler, type Ergebnis, type FehlerArt, type Lauf } from "../lib/gegenlesekern/lauf.ts";
import { vorbereiter, type RohAntwort } from "../lib/gegenlesekern/anfrage.ts";
import { dokumentBereich } from "../lib/document-library.ts";
import { gesundheitVerdecktLesen } from "../lib/gesundheit-ki.ts";
import { demoActive, workspaceName } from "../lib/demo-workspace.ts";
import { vorgangEnde, vorgangMelden, vorgangStumm, VORGANG_STEUERN } from "../lib/hintergrund.ts";
import type { Pseudonymisierer } from "../lib/ki-auftrag.ts";
import { akteProfil } from "./akte-profil.ts";
import { leckVorDemSenden } from "./claude-direkt.ts";
import { aktenKennung, dokumentBetraegeText, gegengelesenMerken, readLocalDocumentFile, readLocalVaultData, type GegenlesenRueck, type LocalVaultData } from "./local-vault.ts";

export const GEGENLESEN_ID = "gegenlesen";
/** Modelle zur Wahl: das große zuerst (Vorgabe). */
export const GEGEN_MODELLE = [{ id: "claude-opus-5-6", name: "Groß (Opus 5.6), liest am genauesten" }, { id: "claude-sonnet-5-6", name: "Mittel (Sonnet 5.6), halber Preis" }, { id: "claude-haiku-5-5", name: "Klein (Haiku 5.5), sehr günstig, mehr Fehler" }] as const;
export const preisFuer = (modell: string): Preis => (v) => eurVon(kostenVon(modell, v).usd);

// ---------- Speicher: Lauf und Ergebnis in EINER Transaktion ----------
type Fach = "lauf" | "ergebnis" | "rueck";
const oeffnen = () => new Promise<IDBDatabase>((ok, nein) => {
  const r = indexedDB.open(workspaceName("FamilienakteGegenlesen1"), 1);
  r.onupgradeneeded = () => { for (const f of ["lauf", "ergebnis", "rueck"] satisfies Fach[]) r.result.createObjectStore(f); };
  r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); r.onblocked = () => nein(new Error("Der Speicher ist gerade belegt."));
});
async function mit<T>(modus: IDBTransactionMode, f: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await oeffnen();
  try { return await new Promise((ok, nein) => { const t = db.transaction(["lauf", "ergebnis", "rueck"], modus, { durability: "strict" }), q = f(t); t.oncomplete = () => ok(q ? q.result : undefined); t.onerror = t.onabort = () => nein(t.error || new Error("Nicht gespeichert.")); }); } finally { db.close(); }
}
const bereich = (akte: string) => IDBKeyRange.bound([akte], [akte, []]);

export type GegenZustand = { geladen: boolean; lauf: Lauf | null; /** worauf gerade gewartet wird */ wartet: string; aktiv: boolean; /** gelesene Unterlagen mit gespeicherter Antwort */ antworten: number; rueck: GegenlesenRueck[] | null };
let zustand: GegenZustand = { geladen: false, lauf: null, wartet: "", aktiv: false, antworten: 0, rueck: null }, akte: { handle: FileSystemDirectoryHandle; kennung: string } | null = null, halt = { an: false };
const hoerer = new Set<() => void>(); export const gegenZustand = () => zustand; export const gegenAbonnieren = (f: () => void) => { hoerer.add(f); return () => { hoerer.delete(f); }; };
const setzen = (z: Partial<GegenZustand>) => { zustand = { ...zustand, ...z }; for (const f of hoerer) f(); };

/** Akte ist offen: gespeicherten Stand holen; war ein Lauf unterwegs, geht er weiter. */
export async function gegenlesenAnbinden(handle: FileSystemDirectoryHandle): Promise<void> {
  if (demoActive()) return;
  const kennung = await aktenKennung(handle); if (akte?.kennung === kennung && zustand.geladen) { akte.handle = handle; return; }
  if (zustand.aktiv) return; // der Lauf der vorigen Akte endet erst
  akte = { handle, kennung };
  const lauf = await mit<Lauf>("readonly", (t) => t.objectStore("lauf").get(kennung)) ?? null, antworten = await mit<number>("readonly", (t) => t.objectStore("ergebnis").count(bereich(kennung))) ?? 0, rueck = await mit<GegenlesenRueck[]>("readonly", (t) => t.objectStore("rueck").get(kennung)) ?? null;
  setzen({ geladen: true, lauf, antworten, rueck });
  if (lauf?.stand === "laeuft") void fahren(lauf); else if (lauf && lauf.stand !== "fertig") melden(lauf, "");
}
export const eur = (n: number) => `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
/** Eine Zeile für die Laufzeile, die Mitteilung und die Bibliothek. */
export const standSatz = (l: Lauf) => `${l.gesamt - l.warten.length} von ${l.gesamt} · ${eur(ausgegeben(l))} von ${eur(l.grenzeEur)}`;
/** Nur die Kosten: die Zahl der Unterlagen schreibt der Balken selbst dazu. */
export const kostenSatz = (l: Lauf) => `${eur(ausgegeben(l))} von ${eur(l.grenzeEur)}`;
export function laufGrund(l: Lauf): string {
  return l.stand === "grenze" ? "Deine Kostengrenze ist erreicht." : l.stand === "fehler" ? l.grund || "Der Lauf ist unterbrochen." : l.stand === "angehalten" ? "Angehalten." : "";
}
function melden(l: Lauf, wartet: string) {
  const n = l.gesamt - l.warten.length;
  if (l.stand === "fertig") vorgangMelden({ id: GEGENLESEN_ID, name: "Gegenlesen mit KI", fertig: true, text: `✓ ${l.gelesen} ${l.gelesen === 1 ? "Unterlage" : "Unterlagen"} gegengelesen · ${eur(ausgegeben(l))}`, link: { text: "Ansehen", ziel: "gegenlesen" } });
  else vorgangMelden({ id: GEGENLESEN_ID, name: "Gegenlesen", n, gesamt: l.gesamt, text: l.stand === "laeuft" ? `${kostenSatz(l)}${wartet ? ` · ${wartet}` : halt.an ? " · hält an …" : ""}` : `${laufGrund(l)} ${kostenSatz(l)}`, steuern: l.stand === "laeuft" ? "anhalten" : l.stand === "grenze" ? undefined : "weiter" });
}

/** Steht die Zeile der Bibliothek auf dem Schirm, schweigt die Laufzeile oben (nie zwei Anzeigen für denselben Vorgang). */
export function laufzeileStumm(an: boolean) { vorgangStumm(GEGENLESEN_ID, an); if (!an && zustand.lauf && (zustand.aktiv || zustand.lauf.stand !== "fertig")) melden(zustand.lauf, zustand.wartet); }
/** Schlüssel da? Sonst der Satz, was fehlt. */
export async function schluesselFehlt(): Promise<string | null> {
  const s = await (await import("./claude-speicher")).schluesselLaden(); if (s.schluessel) return null;
  return s.ort === "gesperrt" ? "Dein Claude-Schlüssel liegt im gesperrten Tresor. Entsperre ihn zuerst." : "Trage zuerst deinen Claude-Schlüssel ein: ✦ › Direkt mit Claude.";
}
const optionen = () => ({ bereichVon: (d: unknown) => dokumentBereich(d as Parameters<typeof dokumentBereich>[0]), gesundheitVerdeckt: gesundheitVerdecktLesen() });
const pause = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));
export const kandidatenLesen = async (handle: FileSystemDirectoryHandle): Promise<Kandidat[]> => gegenKandidaten(await readLocalVaultData(handle), { ...optionen(), luft: pause });
/** So lang ist die Anweisung ungefähr (für die Schätzung; geht nirgends hin). */
export const systemZeichen = (records: LocalVaultData["records"], bereiche: readonly string[]) => { const r = rahmenBauen(gegenListen(records, bereiche), null); return r.system.length + JSON.stringify(r.schema).length; };

/** Seiten als Bild: höchstens BILD_SEITEN, lange Kante BILD_KANTE, JPEG; jedes Zwischenbild gleich wieder frei. */
async function seitenBilder(file: File): Promise<Bild[]> {
  const aus: Bild[] = [], c = document.createElement("canvas"), fertig = () => { aus.push({ typ: "image/jpeg", daten: c.toDataURL("image/jpeg", 0.82).split(",")[1] }); c.width = c.height = 0; };
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    const pdf = await (await (await import("./file-viewer")).loadPdfJs()).getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise as unknown as { numPages: number; destroy?: () => Promise<void>; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: unknown) => { promise: Promise<void> } }> };
    try { for (let n = 1; n <= Math.min(BILD_SEITEN, pdf.numPages); n++) { const s = await pdf.getPage(n), v = s.getViewport({ scale: 1 }), vp = s.getViewport({ scale: BILD_KANTE / Math.max(v.width, v.height) }); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); await s.render({ canvasContext: x, viewport: vp, intent: "print" }).promise; fertig(); } } finally { await pdf.destroy?.().catch(() => undefined); }
  } else if (/^image\/(jpeg|png|webp)/.test(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name)) {
    const b = await createImageBitmap(file), f = Math.min(1, BILD_KANTE / Math.max(b.width, b.height)); c.width = Math.round(b.width * f); c.height = Math.round(b.height * f); c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close?.(); fertig();
  }
  return aus;
}
const FEHLER: Record<string, FehlerArt> = { schluessel: "schluessel", recht: "recht", tempo: "tempo", netz: "netz", anfrage: "anfrage", dienst: "dienst" };

async function fahren(start: Lauf): Promise<void> {
  if (zustand.aktiv || !akte) return;
  const { handle, kennung } = akte; halt = { an: false }; start.stand = "laeuft"; setzen({ aktiv: true, lauf: start, wartet: "" }); vorgangEnde(GEGENLESEN_ID); melden(start, "");
  const { arbeitDienst } = await import("./arbeit-dienst"); await arbeitDienst.start("Gegenlesen mit KI", "Familienakte liest gegen", () => { gegenlesenAnhalten(); }).catch(() => undefined);
  let lauf = start; const fertigeAntworten: Ergebnis[] = [];
  try {
    const abbruch = async (grund: string) => { lauf = { ...start, stand: "fehler", grund }; await mit("readwrite", (t) => { t.objectStore("lauf").put(lauf, kennung); }); };
    // Nach einem Neustart sind Maske und Profil der Akte erst kurz nach der Akte da; ohne sie geht nichts hinaus.
    for (let i = 0; i < 60 && !halt.an && (!akteProfil() || !(window as { SbkimPseudonym?: unknown }).SbkimPseudonym); i++) await pause(250);
    const profil = akteProfil(), p = (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym, fehlt = await schluesselFehlt(); if (fehlt) return await abbruch(fehlt);
    if (!start.offen && (!profil || !p)) return await abbruch("Die Maske ist nicht geladen. Bitte die App neu laden.");
    const [{ claudeBote, BotenFehler }, { schluesselLaden }, { prueflisteLaden }] = await Promise.all([import("./claude-bote"), import("./claude-speicher"), import("./wfpdf-kern")]);
    const daten = await readLocalVaultData(handle), bereiche = await (await import("./gegenlesen-bereiche")).bereicheAus(daten), tor = start.offen ? null : claudeTor(p!, profil!), preis = preisFuer(start.modell);
    let rahmen: Rahmen; try { rahmen = rahmenBauen(gegenListen(daten.records, bereiche), tor); } catch (e) { return await abbruch(e instanceof Error ? e.message : "Die Anweisung ließ sich nicht vorbereiten."); }
    // `offen`: gefragt wird hier nicht einzeln – fremdsprachige Briefe bleiben schon vorher hier (Wächter `fremd`), und der fertige Auftrag wird noch einmal geprüft
    const bote = claudeBote((await schluesselLaden()).schluessel!, { offen: true, einmal: true }), kandidat = new Map((await kandidatenLesen(handle)).map((k) => [k.id, k]));
    const vorbereiten = vorbereiter({ modell: start.modell, rahmen, preis, leser: betragsleser,
      waechter: { tor, anweisung: anweisungPruefer(await prueflisteLaden()), leck: (t) => leckVorDemSenden(t, profil).leck || fremdsprachig(t), fremd: fremdsprachig },
      laden: async (id) => { const d = await readLocalVaultData(handle), doc = d.documents.find((x) => x.id === id); return doc ? gegenUnterlage(d, id, await dokumentBetraegeText(handle, doc), optionen()) : null; },
      bilder: async (u) => (start.offen || (start.bild && kandidat.get(u.id)?.bildHilft) ? await seitenBilder(await readLocalDocumentFile(handle, u.id)).catch(() => []) : []),
      kosten: (a) => eurVon(kostenAusAntwort(a as Parameters<typeof kostenAusAntwort>[0]).usd),
      sende: async (bitte) => {
        try { return await bote.sende(bitte as never) as unknown as RohAntwort; }
        catch (e) {
          if (!(e instanceof BotenFehler)) throw e;
          if (/credit balance|billing|purchase credits/i.test(e.message)) throw new SendeFehler("recht", "Dein Guthaben bei Anthropic ist aufgebraucht. Lade es auf und tippe dann auf „Weiter“.");
          throw new SendeFehler(FEHLER[e.art] || "dienst", e.message, e.angefangen);
        }
      } });
    lauf = await laufFahren(start, { fassung: GEGENLESEN_FASSUNG, parallel: 3, vorbereiten, jetzt: () => Date.now(), schlafen: pause,
      sichern: async (l, e) => { await mit("readwrite", (t) => { t.objectStore("lauf").put(l, kennung); if (e) t.objectStore("ergebnis").put(e, [kennung, e.id]); }); if (e) { fertigeAntworten.push(e); setzen({ antworten: zustand.antworten + 1 }); } },
      stand: (l, wartet) => { setzen({ lauf: { ...l }, wartet }); melden(l, wartet); void arbeitDienst.update(`${standSatz(l)}${wartet ? ` · ${wartet}` : ""}`, l.gesamt - l.warten.length, l.gesamt).catch(() => undefined); } }, halt);
  } catch (e) { lauf = { ...(zustand.lauf || start), stand: "fehler", grund: `Der Lauf ist unterbrochen: ${e instanceof Error ? e.message : "unbekannter Fehler"}` }; }
  finally {
    // Merker an der Unterlage: überlebt auch einen gelöschten App-Speicher und reist mit dem Backup
    await gegengelesenMerken(handle, fertigeAntworten.map(({ id, fassung, spur, am, modell }) => ({ id, fassung, spur, am, modell }))).catch(() => undefined);
    await arbeitDienst.stop().catch(() => undefined);
    setzen({ aktiv: false, lauf: { ...lauf }, wartet: "" }); melden(lauf, "");
  }
}

/** Der Tipp auf „Start“. */
export async function gegenlesenStarten(o: { ids: readonly string[]; modell: string; grenzeEur: number; bild: boolean; offen: boolean }): Promise<void> {
  if (!akte || zustand.aktiv) throw new Error("Es läuft schon ein Gegenlesen.");
  const l = laufNeu({ id: crypto.randomUUID(), begonnen: new Date().toISOString(), ...o }); await mit("readwrite", (t) => { t.objectStore("lauf").put(l, akte!.kennung); });
  void fahren(l);
}
/** Hält nach den laufenden Anfragen an; was schon bezahlt ist, kommt noch an. */
export function gegenlesenAnhalten() { if (!zustand.aktiv) return; halt.an = true; setzen({ wartet: "" }); if (zustand.lauf) melden(zustand.lauf, ""); }
export const haeltAn = () => zustand.aktiv && halt.an;
export async function gegenlesenWeiter(grenzeEur?: number) { const l = zustand.lauf; if (!l || zustand.aktiv || l.stand === "fertig") return; void fahren({ ...structuredClone(l), ...(grenzeEur ? { grenzeEur } : {}) }); }
export function gegenlesenSteuern() {
  const h = (e: Event) => { const d = (e as CustomEvent<{ id: string; was: string }>).detail; if (d?.id !== GEGENLESEN_ID) return; if (d.was === "anhalten") gegenlesenAnhalten(); if (d.was === "weiter") void gegenlesenWeiter(); };
  window.addEventListener(VORGANG_STEUERN, h); return () => window.removeEventListener(VORGANG_STEUERN, h);
}
/** Rest des Laufs fallen lassen (gelesene Antworten bleiben). */
export async function laufBeenden() { const l = zustand.lauf; if (!l || zustand.aktiv || !akte) return; const n: Lauf = { ...l, stand: "fertig", warten: [], gesamt: l.gesamt - l.warten.length }; await mit("readwrite", (t) => { t.objectStore("lauf").put(n, akte!.kennung); }); vorgangEnde(GEGENLESEN_ID); setzen({ lauf: n }); }

/** Alle gespeicherten Antworten gegen den HEUTIGEN Stand der Akte: was schon stimmt oder seitdem einen anderen Text hat, fällt heraus. */
export async function vorschlaegeLesen(handle: FileSystemDirectoryHandle): Promise<Vorschlag[]> {
  if (!akte) return [];
  const antworten = await mit<Ergebnis[]>("readonly", (t) => t.objectStore("ergebnis").getAll(bereich(akte!.kennung))) || [], d = await readLocalVaultData(handle), g = gegenGeraet(d.records), aus: Vorschlag[] = [], docs = new Map(d.documents.map((x) => [x.id, x])); let seit = performance.now();
  for (const e of antworten) {
    const doc = docs.get(e.id); if (!doc) continue;
    const u: Unterlage | null = gegenUnterlage(d, e.id, await dokumentBetraegeText(handle, doc), { ...optionen(), gesundheitVerdeckt: false }); if (!u || u.spur !== e.spur) continue;
    aus.push(...vergleichen(u, e.antwort, g)); if (performance.now() - seit > 8) { await pause(); seit = performance.now(); }
  }
  return aus;
}
export async function rueckMerken(rueck: GegenlesenRueck[] | null) { if (akte) await mit("readwrite", (t) => { if (rueck) t.objectStore("rueck").put(rueck, akte!.kennung); else t.objectStore("rueck").delete(akte!.kennung); }); setzen({ rueck }); }
/** Restliche Vorschläge verwerfen: Antworten weg, die Merker an den Unterlagen bleiben (nichts wird noch einmal bezahlt). */
export async function antwortenVerwerfen() { if (!akte || zustand.aktiv) return; await mit("readwrite", (t) => { t.objectStore("ergebnis").delete(bereich(akte!.kennung)); }); setzen({ antworten: 0 }); }
