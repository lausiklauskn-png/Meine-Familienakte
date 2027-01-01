/**
 * Familientermine in der Familienakte (2.28.166, Klaus 01.01.2027: „bau es mit dem Haken Familie“): Speicher und Ablauf. Was gilt, rechnet lib/familientermine.ts; Schlüssel, Fach und Zettel: lib/familiengruppe.ts;
 * Regeln: docs/FAMILIENTERMINE.md. Feste Reihenfolge jeder Runde: `familieHolen`, dann der eigene Abgleich, dann `familieHinlegen` (app/server-abgleich-karte.tsx).
 * Der Merker liegt je Gerät und Akte in einer eigenen Datenbank, nie in der Sicherung: zwei Geräte mit derselben Kennung schrieben denselben Zettel.
 */
import { familienMarkenSchreiben, getVaultSummary, readLocalVaultData } from "./local-vault";
import { zugang } from "./portemonnaie-ziel";
import { fachRuf, familie, familieDort, GEAENDERT, hauptFach } from "./server-abgleich";
import { antwortGeben, buchNeu, dazunehmen, eigeneSetzen, familientermine, gruppe as gruppeVon, personWechseln, type Antwort, type Buch, type Eigener, type Familientermin } from "../lib/familientermine";
import { fachAnlegen, gruppeLesen, gruppeNeu, gruppeText, hinlegen, holen, leuteDazu, merkNeu, type Gruppe, type Merk, type Person } from "../lib/familiengruppe";
import { familieFrei, type FamilienFelder } from "../lib/kalender-familie";
import { kalenderApp } from "../lib/kalender-geraet";
import { uidVon } from "../lib/kennungen";
import type { FamilyRecordUnion } from "../lib/family-data-model";

/** Name der Datenbank; eine App, die den Kalender mitnimmt, gibt beim Start ihren eigenen an und schaltet die Familientermine damit ein. Ohne das gibt es dort keinen Haken: er führte ins Leere (Private Brain hat kein Portemonnaie). */
let DB = "FamilienakteFamilie1", eigen = false; export const familieFuer = (db: string) => { DB = db; eigen = true; }, familieMoeglich = () => eigen || kalenderApp() === "familienakte";
type Speicher = { /** gruppeText oder leer */ gruppe: string; /** leer = noch nicht gesagt, wer man ist */ pid: string; name: string; /** steht im gemeinsamen Portemonnaie-Heft, mit ausdrücklichem Ja */ heft: boolean; /** abgelehntes Angebot (Fach) */ nein: string; /** Fächer, aus denen dieses Gerät bewusst weg ist (gewechselt, verlassen, beendet): sie werden nie wieder angeboten oder übernommen */ ersetzt: string[]; /** die Gruppe wurde auf dem Server beendet */ beendet: boolean; buch: Buch | null; merk: Merk | null; /** uid, am Haken eben hier getippt */ getippt: string[]; haengt: string[]; fehler: string; zuletzt: number };
const LEER: Speicher = { gruppe: "", pid: "", name: "", heft: false, nein: "", ersetzt: [], beendet: false, buch: null, merk: null, getippt: [], haengt: [], fehler: "", zuletzt: 0 };
const offen = () => new Promise<IDBDatabase>((ja, nein) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
const id = async (h: FileSystemDirectoryHandle) => (await getVaultSummary(h)).vaultId;
async function lesen(k: string): Promise<Speicher> { const d = await offen(); try { return await new Promise((ja, nein) => { const r = d.transaction("f").objectStore("f").get(k); r.onsuccess = () => ja({ ...LEER, ...(r.result as Speicher | undefined) }); r.onerror = () => nein(r.error); }); } finally { d.close(); } }
/** Lesen und Schreiben in EINEM Zug: eine Antwort während einer laufenden Runde geht nicht verloren. */
async function aendern(k: string, tun: (s: Speicher) => Speicher): Promise<Speicher> { const d = await offen(); try { return await new Promise((ja, nein) => { const t = d.transaction("f", "readwrite"), o = t.objectStore("f"), r = o.get(k); let neu: Speicher; r.onsuccess = () => { neu = tun({ ...LEER, ...(r.result as Speicher | undefined) }); o.put(neu, k); }; t.oncomplete = () => ja(neu); t.onerror = t.onabort = () => nein(t.error); }); } finally { d.close(); } }

export const FAMILIE_NEU = "familienakte:familie", FAMILIE_JETZT = "familienakte:familie-jetzt";
const melden = () => void window.dispatchEvent(new Event(FAMILIE_NEU)), anstossen = () => void window.dispatchEvent(new Event(FAMILIE_JETZT));
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const zufall = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
familie.text = async (h) => (await lesen(await id(h))).gruppe;

export type FamilieStand = { /** Gruppe da und gesagt, wer man ist */ bereit: boolean; /** eine Gruppe ist da, die Frage „Wer bist du?“ ist offen */ wer: boolean; /** Portemonnaie ist verbunden: hier lässt sich eine beginnen */ kann: boolean; ich: Person | null; /** die anderen */ leute: Person[]; /** andere Gruppe im gemeinsamen Portemonnaie oder auf einem eigenen Gerät, noch nicht beantwortet. ⛔ Nie von selbst wechseln: sonst sähen zwei Familien gegenseitig alles (Fund HS-WPP 2, 01.01.2027) */ angebot: { text: string; leute: Person[]; heft: boolean } | null; termine: Familientermin[]; /** uid: auf einem anderen eigenen Gerät zurückgenommen */ haengt: string[]; /** uid: was in der Gruppe gerade zu sehen ist, von wem auch immer */ gezeigt: string[]; /** beendet: die Termine stehen noch da, es geht nichts mehr hin und her */ beendet: boolean; heft: boolean; fehler: string };
const ohne = (l: Person[], pid: string) => l.filter((p) => p.pid !== pid);
export async function familieStand(h: FileSystemDirectoryHandle, records: FamilyRecordUnion[]): Promise<FamilieStand> {
  const s = await lesen(await id(h)), g = await gruppeLesen(s.gruppe), heftText = (await zugang.jetzt?.familieLesen().catch(() => "")) || "", neu = (x: Gruppe | null) => !!x && x.fach !== g?.fach && x.fach !== s.nein && !s.ersetzt.includes(x.fach); let anders: Gruppe | null = null, ausHeft = false;
  for (const t of [heftText, ...await familieDort(h).catch(() => [])]) { const x = await gruppeLesen(t); if (neu(x)) { anders = x; ausHeft = t === heftText; break; } }
  const hier = new Set(records.map((r) => uidVon("records", r))), b = s.buch && s.pid ? s.buch : null;
  return { bereit: !!g && !!s.pid, wer: !!g && !s.pid, kann: !!(await hauptFach(h)), ich: s.pid ? { pid: s.pid, name: s.name } : null, leute: g ? ohne(leuteDazu(b ? gruppeVon(b) : [], g.leute), s.pid) : [], angebot: anders ? { text: gruppeText(anders), leute: anders.leute, heft: ausHeft } : null, gezeigt: b && g ? familientermine(b, heute()).map((t) => t.uid) : [], beendet: s.beendet, termine: b ? familientermine(b, heute(), hier) : [], haengt: s.haengt, heft: s.heft, fehler: s.fehler };
}

// ---------- Gruppe ----------
/** Merkt sich das verlassene Fach; das neue zählt nicht mehr als verlassen. */
const weggelegt = (x: Speicher, alt?: string, neu?: string) => [...new Set([...x.ersetzt, ...(alt ? [alt] : [])])].filter((f) => f !== neu).slice(-50);
const insHeft = async (s: Speicher) => { const z = zugang.jetzt; if (!s.heft || !s.gruppe || !z) return; const [mein, dort] = await Promise.all([gruppeLesen(s.gruppe), z.familieLesen().then(gruppeLesen)]); if (mein && (!dort || dort.fach === mein.fach || s.ersetzt.includes(dort.fach)) && (!dort || gruppeText(dort) !== s.gruppe)) await z.familieSetzen(s.gruppe); };
/** Eine neue Gruppe. `heft`: alle, die das Portemonnaie teilen, gehören dazu (ausdrücklich gefragt); sonst kommt man nur per QR-Code dazu. */
export async function familieBeginnen(h: FileSystemDirectoryHandle, name: string, heft: boolean): Promise<void> {
  const haupt = await hauptFach(h); if (!haupt) throw new Error("Verbinde zuerst die Geräte."); const ich = { pid: zufall(), name }, g = await gruppeNeu(haupt.server, [ich]);
  const s = await aendern(await id(h), (x) => ({ ...LEER, ersetzt: x.ersetzt, nein: x.nein, gruppe: gruppeText(g), pid: ich.pid, name, heft, buch: buchNeu(crypto.randomUUID(), ich.pid, name, kalenderApp()), getippt: x.getippt })); await insHeft(s); melden(); anstossen();
}
/** „Wer bist du?“ beantwortet. Ohne `pid` ist es jemand Neues. Auch zum Berichtigen („Ich bin jemand anderes“). `text`: eine angebotene Gruppe, der man dabei beitritt. */
export async function familieIchBin(h: FileSystemDirectoryHandle, wer: { pid?: string; name: string }, o: { text?: string; heft?: boolean } = {}): Promise<void> {
  const k = await id(h), neu = o.text ? await gruppeLesen(o.text) : null, pid = wer.pid || zufall(), alt = await gruppeLesen((await lesen(k)).gruppe), alle = (await readLocalVaultData(h)).records.filter(familieFrei).map((r) => uidVon("records", r));
  const s = await aendern(k, (x) => { const wechsel = !!neu && neu.fach !== alt?.fach; if (!neu && !x.gruppe) return x; const buch = x.buch && !wechsel ? personWechseln(x.buch, pid, wer.name) : buchNeu(crypto.randomUUID(), pid, wer.name, kalenderApp());
    return { ...x, ...(neu ? { gruppe: gruppeText(neu), merk: null, heft: !!o.heft, beendet: false, ersetzt: weggelegt(x, alt?.fach, neu.fach) } : {}), pid, name: wer.name, buch, /* nach einem Wechsel geht nichts von selbst an die neue Gruppe: gezeigt wird erst, was man einzeln antippt */ getippt: wechsel ? [] : x.pid && x.pid !== pid ? [...new Set([...x.getippt, ...alle])] : x.getippt, fehler: "" }; });
  const g = await gruppeLesen(s.gruppe); if (g) await insHeft(await aendern(k, (x) => ({ ...x, gruppe: gruppeText({ ...g, leute: leuteDazu([{ pid, name: wer.name }], g.leute) }) }))); melden(); anstossen();
}
export async function familieAblehnen(h: FileSystemDirectoryHandle, text: string): Promise<void> { const g = await gruppeLesen(text); if (g) await aendern(await id(h), (x) => ({ ...x, nein: g.fach })); melden(); }
/** Hat dieses Gerät schon eine andere Gruppe? Dann fragt die App vor dem Wechsel: die Namen der bisherigen, oder null. */
export async function familieWechselt(h: FileSystemDirectoryHandle, text: string): Promise<string[] | null> { const s = await lesen(await id(h)), [g, alt] = await Promise.all([gruppeLesen(text), gruppeLesen(s.gruppe)]); return g && alt && g.fach !== alt.fach ? ohne(alt.leute, s.pid).map((p) => p.name) : null; }
/** Gruppe per QR-Code, nach dem Ja. Wer man ist, fragt danach der Kalender. */
export async function familieNehmen(h: FileSystemDirectoryHandle, text: string): Promise<void> { const k = await id(h), g = await gruppeLesen(text), alt = await gruppeLesen((await lesen(k)).gruppe); if (!g) throw new Error("Von dort kam keine Familiengruppe."); await aendern(k, (x) => alt?.fach === g.fach ? x : { ...LEER, ersetzt: weggelegt(x, alt?.fach, g.fach), gruppe: gruppeText(g) }); melden(); anstossen(); }
/** Dieses Gerät macht nicht mehr mit. Was die anderen schon sehen, bleibt bei ihnen stehen; eigene andere Geräte bleiben dabei. */
export async function familieVerlassen(h: FileSystemDirectoryHandle): Promise<void> { const k = await id(h), alt = await gruppeLesen((await lesen(k)).gruppe); await aendern(k, (x) => ({ ...LEER, ersetzt: weggelegt(x, alt?.fach) })); melden(); }
/** Für das gebende Gerät: die Gruppe als Text. */
export const familieGeben = async (h: FileSystemDirectoryHandle): Promise<string> => { const s = await lesen(await id(h)); return s.pid ? s.gruppe : ""; };

// ---------- Antworten, Haken ----------
export async function familieAntworten(h: FileSystemDirectoryHandle, uid: string, wort: Antwort["wort"], satz = ""): Promise<void> { await aendern(await id(h), (x) => x.buch ? { ...x, buch: antwortGeben(x.buch, uid, wort, satz) } : x); melden(); anstossen(); }
/** Eben hier am Haken getippt: gilt auch gegen „zurückgenommen“ von einem anderen eigenen Gerät. */
export async function familieGetippt(h: FileSystemDirectoryHandle, uid: string): Promise<void> { await aendern(await id(h), (x) => ({ ...x, getippt: [...new Set([...x.getippt, uid])], haengt: x.haengt.filter((u) => u !== uid) })); melden(); anstossen(); }

// ---------- Eine Runde ----------
/** Schritt 1. true = geholt, false = gestört (dann geht in dieser Runde auch nichts hinaus), null = keine Gruppe. */
export async function familieHolen(h: FileSystemDirectoryHandle): Promise<boolean | null> {
  const k = await id(h); let s = await lesen(k), g = await gruppeLesen(s.gruppe);
  // Eigene Geräte (Briefe-Code): fehlt hier die Gruppe, gilt ihre. Eine andere wird nur angeboten (familieStand), nie übernommen
  if (!g && !s.beendet) for (const t of await familieDort(h).catch(() => [])) { const dort = await gruppeLesen(t); if (!dort || s.ersetzt.includes(dort.fach)) continue; s = await aendern(k, (x) => x.gruppe ? x : { ...x, gruppe: gruppeText(dort) }); g = await gruppeLesen(s.gruppe); melden(); break; }
  if (!g || !s.pid) return null;
  try {
    for (let i = 0; i < 4; i++) {
      const m = (await lesen(k)).merk || merkNeu(g); let r: Awaited<ReturnType<typeof holen>>;
      try { r = await holen(g, fachRuf, m); } catch (e) { const haupt = (e as { art?: string }).art === "fach" ? await hauptFach(h) : null; if (!haupt || haupt.server !== g.server || i > 1) throw e; await fachAnlegen(g, fachRuf, haupt); continue; }
      // „weiter“ (ein Mitglied verweist auf eine andere Gruppe) wird übergangen: wer wechselt, entscheidet jeder selbst
      const fach = g.fach, g0 = g, neu = await aendern(k, (x) => { if (!x.buch) return x; const buch = dazunehmen(x.buch, r.zettel), da = [...gruppeVon(buch), { pid: x.pid, name: x.name }]; return { ...x, buch, merk: { ...(x.merk?.fach === fach ? x.merk : r.merk), ...r.merk }, gruppe: gruppeText({ ...g0, leute: leuteDazu(da, g0.leute) }), fehler: "", zuletzt: Date.now() }; });
      await insHeft(neu).catch(() => undefined); if (r.zettel.length) melden(); return true;
    }
    return false;
  } catch (e) {
    // Beendet („Für alle Geräte beenden“ am Portemonnaie dessen, der sie begann): nicht weiter fragen, die Termine bleiben stehen, die App bietet „Neu beginnen“ an
    if ((e as { art?: string }).art === "beendet") { const fach = g.fach; await aendern(k, (x) => ({ ...x, gruppe: "", merk: null, heft: false, beendet: true, ersetzt: weggelegt(x, fach), fehler: "" })); melden(); return null; }
    if ((e as { art?: string }).art !== "aus") { await aendern(k, (x) => ({ ...x, fehler: e instanceof Error ? e.message : "Der Server hat nicht geantwortet." })); melden(); } return false; }
}
/** Schritte 3 und 4, nach dem eigenen Abgleich. `frisch`: der lief ohne Störung zu Ende. `andere`: es gibt eigene andere Geräte; dann gehen neue Marken erst dorthin, der Zettel kommt in der nächsten Runde („nochmal“). */
export async function familieHinlegen(h: FileSystemDirectoryHandle, frisch: boolean, andere: boolean): Promise<"fertig" | "nochmal"> {
  const k = await id(h), records = (await readLocalVaultData(h)).records.filter((r) => (r.recordType === "deadline" || r.recordType === "task") && (r.data as FamilienFelder).familie), je = new Map<string, FamilyRecordUnion>(), eigene = new Map<string, Eigener>();
  for (const r of records) { const d = r.data as FamilienFelder & { title?: string; dueAt?: string; dueTime?: string; bisTag?: string; endeZeit?: string }, uid = uidVon("records", r); je.set(uid, r); eigene.set(uid, { inhalt: { titel: d.title, tag: String(d.dueAt || "").slice(0, 10), zeit: d.dueTime, bisTag: d.bisTag, endeZeit: d.endeZeit }, frei: familieFrei(r), marke: d.familie!.marke || null }); }
  let marken: ReturnType<typeof eigeneSetzen>["marken"] = new Map(); const s = await aendern(k, (x) => { if (!x.buch) return x; const r = eigeneSetzen(x.buch, eigene, { heute: heute(), frisch, getippt: new Set(x.getippt) }); marken = r.marken; return { ...x, buch: r.buch, haengt: r.haengt, getippt: x.getippt.filter((u) => !eigene.has(u)) }; });
  if (!s.buch) return "fertig"; melden();
  if (marken.size) { const n = await familienMarkenSchreiben(h, [...marken].map(([uid, marke]) => ({ id: je.get(uid)!.id, stand: JSON.stringify(je.get(uid)), marke }))); if (n) window.dispatchEvent(new CustomEvent(GEAENDERT)); if (andere || n < marken.size) return "nochmal"; }
  const g = await gruppeLesen(s.gruppe); if (!g || !s.merk) return "fertig";
  const m = await hinlegen(g, fachRuf, s.merk, s.buch.ich); await aendern(k, (x) => x.merk?.fach === m.fach ? { ...x, merk: m } : x); return "fertig";
}
