/**
 * Familientermine in der Familienakte (2.28.166, Klaus 01.01.2027: „bau es mit dem Haken Familie“): Speicher und Ablauf. Was gilt, rechnet lib/familientermine.ts; Schlüssel, Fach und Zettel: lib/familiengruppe.ts;
 * Regeln: docs/FAMILIENTERMINE.md. Feste Reihenfolge jeder Runde: `familieHolen`, dann der eigene Abgleich, dann `familieHinlegen` (app/server-abgleich-karte.tsx).
 * Der Merker liegt je Gerät und Akte in einer eigenen Datenbank, nie in der Sicherung: zwei Geräte mit derselben Kennung schrieben denselben Zettel.
 */
import { familienFachSetzen, familienMarkenSchreiben, getVaultSummary, readLocalVaultData } from "./local-vault";
import { zugang, zugangHolen } from "./portemonnaie-ziel";
import { fachRuf, familie, familieDort, GEAENDERT, hauptFach } from "./server-abgleich";
import { allesZurueck, antwortGeben, buchNeu, dazunehmen, eigeneSetzen, familientermine, gruppe as gruppeVon, personWechseln, type Antwort, type Buch, type Eigener, type Familientermin, type Gesagt } from "../lib/familientermine";
import { fachAnlegen, gruppeLesen, gruppeNeu, gruppeText, hinlegen, holen, leuteDazu, merkNeu, type Gruppe, type Merk, type Person } from "../lib/familiengruppe";
import { familieFrei, type FamilienFelder } from "../lib/kalender-familie";
import { kalenderApp } from "../lib/kalender-geraet";
import { uidVon } from "../lib/kennungen";
import type { FamilyRecordUnion } from "../lib/family-data-model";

/** Name der Datenbank; eine App, die den Kalender mitnimmt, gibt beim Start ihren eigenen an und schaltet die Familientermine damit ein. Ohne das gibt es dort keinen Haken: er führte ins Leere (Private Brain hat kein Portemonnaie). */
let DB = "FamilienakteFamilie1", eigen = false; export const familieFuer = (db: string) => { DB = db; eigen = true; }, familieMoeglich = () => eigen || kalenderApp() === "familienakte";
type Speicher = { /** gruppeText oder leer */ gruppe: string; /** Fach dazu. Jedes Schreiben einer laufenden Runde prüft es: wurde inzwischen gewechselt, schreibt sie nichts mehr */ fach: string; /** leer = noch nicht gesagt, wer man ist */ pid: string; name: string; /** Kennzeichen des Portemonnaies, für das jemand „Ja, alle, die es teilen“ sagte; leer = nie. ⛔ Nur in genau dieses Heft kommt die Gruppe: das Gerät kann später mit dem Portemonnaie eines anderen Menschen verbunden sein (Fund HS-WPP 2, 01.01.2027) */ heft: string; /** abgelehnte Angebote (Fächer): es können mehrere zugleich da sein */ nein: string[]; /** Fächer, aus denen dieses Gerät bewusst weg ist (gewechselt, verlassen): nie von selbst wieder, nur auf ausdrücklichen Tipp oder QR-Code */ ersetzt: string[]; /** auf dem Server beendete Fächer: gar nicht mehr */ tot: string[]; /** die Gruppe wurde auf dem Server beendet */ beendet: boolean; buch: Buch | null; /** je verlassener Gruppe: wer man dort war und was dieses Gerät dort zuletzt gesagt hat (nur Nummern und Abdrücke). Wer wiederkommt, darf es dann noch zurücknehmen */ frueher?: Record<string, { pid: string; gesagt: Record<string, Gesagt> }>; merk: Merk | null; /** uid, am Haken eben hier getippt */ getippt: string[]; haengt: string[]; fehler: string; zuletzt: number };
const LEER: Speicher = { gruppe: "", fach: "", pid: "", name: "", heft: "", nein: [], ersetzt: [], tot: [], beendet: false, buch: null, merk: null, getippt: [], haengt: [], fehler: "", zuletzt: 0 };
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

export type FamilieStand = { /** Gruppe da und gesagt, wer man ist */ bereit: boolean; /** eine Gruppe ist da, die Frage „Wer bist du?“ ist offen */ wer: boolean; /** Portemonnaie ist verbunden: hier lässt sich eine beginnen */ kann: boolean; /** Fach der Gruppe, leer = keine */ fach: string; ich: Person | null; /** die anderen */ leute: Person[]; /** andere Gruppe im gemeinsamen Portemonnaie oder auf einem eigenen Gerät, noch nicht beantwortet. ⛔ Nie von selbst wechseln: sonst sähen zwei Familien gegenseitig alles (Fund HS-WPP 2, 01.01.2027) */ angebot: { text: string; leute: Person[]; heft: boolean } | null; /** hier verlassen oder abgelehnt, aber noch da: geht nur auf ausdrücklichen Tipp wieder */ zurueck: { text: string; leute: Person[]; heft: boolean } | null; termine: Familientermin[]; /** uid: auf einem anderen eigenen Gerät zurückgenommen */ haengt: string[]; /** uid: was in der Gruppe gerade zu sehen ist, von wem auch immer */ gezeigt: string[]; /** eigene Einträge, die in der Gruppe jemand anderem gehören (gemeinsame Akte, oder man ist jetzt jemand anderes) */ vonAnderen: Familientermin[]; /** eigene Familientermine, die es in dieser Akte nicht gibt: in der anderen Akten-App eingetragen oder auf einem Gerät, das keine Briefe teilt (Fund HS-GELD, 02.01.2027: wer beide Apps nutzt, sah seine eigenen nicht). Gelöschte stehen nie hier: ihr Eintrag liegt noch archiviert im Verzeichnis, und die Gruppe bekommt „weg“ */ vonMir: Familientermin[]; /** uid: Haken sitzt, aber gezeigt hat ihn hier niemand; geht nur auf ausdrücklichen Tipp hinaus */ stumm: string[]; /** beendet: die Termine stehen noch da, es geht nichts mehr hin und her */ beendet: boolean; heft: boolean; fehler: string };
const ohne = (l: Person[], pid: string) => l.filter((p) => p.pid !== pid);
export async function familieStand(h: FileSystemDirectoryHandle, records: FamilyRecordUnion[]): Promise<FamilieStand> {
  const s = await lesen(await id(h)), g = await gruppeLesen(s.gruppe), heftText = (await zugang.jetzt?.familieLesen().catch(() => "")) || "", als = (x: Gruppe, heft: boolean) => ({ text: gruppeText(x), leute: x.leute, heft }); let angebot: FamilieStand["angebot"] = null, zurueck: FamilieStand["angebot"] = null;
  for (const t of [heftText, ...await familieDort(h).catch(() => [])]) { const x = await gruppeLesen(t); if (!x || x.fach === g?.fach || s.tot.includes(x.fach)) continue; if (s.ersetzt.includes(x.fach) || s.nein.includes(x.fach)) { if (!g) zurueck ||= als(x, t === heftText); } else angebot ||= als(x, t === heftText); }
  const hier = new Set(records.map((r) => uidVon("records", r))), b = s.buch && s.pid ? s.buch : null, alle = b ? familientermine(b, heute()) : [], da = new Set(alle.map((t) => t.uid));
  const stumm = !b || !g ? [] : records.filter((r) => { const d = r.data as FamilienFelder & { dueAt?: string; bisTag?: string }, uid = uidVon("records", r); return familieFrei(r) && d.familie!.fach === g.fach && !d.familie!.marke && !da.has(uid) && !s.getippt.includes(uid) && !s.haengt.includes(uid) && String(d.bisTag || d.dueAt || "").slice(0, 10) >= heute(); }).map((r) => uidVon("records", r));
  return { bereit: !!g && !!s.pid, wer: !!g && !s.pid, kann: !!(await hauptFach(h)), fach: g?.fach || "", ich: s.pid ? { pid: s.pid, name: s.name } : null, leute: g ? ohne(leuteDazu(b ? gruppeVon(b) : [], g.leute), s.pid) : [], angebot, zurueck, gezeigt: g ? [...da] : [], vonAnderen: alle.filter((t) => !t.meiner && hier.has(t.uid)), vonMir: alle.filter((t) => t.meiner && !hier.has(t.uid)), stumm, beendet: s.beendet, termine: b ? familientermine(b, heute(), hier) : [], haengt: s.haengt, heft: !!s.heft, fehler: s.fehler };
}

// ---------- Gruppe ----------
/** Merkt sich das verlassene Fach; das neue zählt nicht mehr als verlassen. */
const weggelegt = (x: Speicher, alt?: string, neu?: string) => [...new Set([...x.ersetzt, ...(alt ? [alt] : [])])].filter((f) => f !== neu).slice(-50);
/** Beim Wechseln und Verlassen: was hier gesagt wurde, bleibt je Gruppe gemerkt (die letzten zwanzig). */
const gemerkt = (x: Speicher): Speicher["frueher"] => Object.fromEntries([...Object.entries(x.frueher || {}).filter(([f]) => f !== x.fach || !x.buch?.gesagt), ...(x.fach && x.pid && x.buch?.gesagt ? [[x.fach, { pid: x.pid, gesagt: x.buch.gesagt }] as const] : [])].slice(-20));
/** Neues Buch in einer Gruppe; war man dort schon einmal als dieselbe Person, mit dem Gemerkten. */
const neuesBuch = (x: Speicher, fach: string, pid: string, name: string): Buch => { const da = (globalThis as { __gesagtAlt?: boolean }).__gesagtAlt /* nur Gegenprobe */ ? undefined : gemerkt(x)?.[fach], b = buchNeu(crypto.randomUUID(), pid, name, kalenderApp()); return da?.pid === pid ? { ...b, gesagt: da.gesagt } : b; };
/** Die Gruppe im gemeinsamen Portemonnaie-Heft. Namen kommen nur dazu, nie weg: schriebe jedes Gerät seine eigene Liste, überschrieben sich zwei endlos (Fund HS-Notizblock, 01.01.2027). Eine andere Gruppe ersetzt es nur im Augenblick des eigenen Wechsels (`gewechselt`), nicht in jeder Runde: sonst schrieben zwei gegenläufig gewechselte Geräte ebenso hin und her. */
const insHeft = async (k: string, gewechselt = false) => { const s = await lesen(k), z = zugang.jetzt; if (!s.gruppe || !z) return; /* zuerst das Kennzeichen: wird danach ein anderes Portemonnaie verbunden, weist `familieSetzen` das Schreiben ab */ const buch = await z.buch(), [mein, dort] = await Promise.all([gruppeLesen(s.gruppe), z.familieLesen().then(gruppeLesen)]), darf = (globalThis as { __familieHeftAlt?: boolean }).__familieHeftAlt /* nur Gegenprobe */ ? !!s.heft : typeof s.heft === "string" && !!buch && s.heft === buch; if (!mein) return;
  if (!dort || dort.fach !== mein.fach) { if (darf && (!dort || s.tot.includes(dort.fach) || (gewechselt && s.ersetzt.includes(dort.fach)))) await z.familieSetzen(s.gruppe, buch); return; }
  const neu = (da: Person[], von: Person[]) => von.some((p) => !da.some((q) => q.pid === p.pid)); if (neu(dort.leute, mein.leute)) await z.familieSetzen(gruppeText({ ...dort, leute: leuteDazu(dort.leute, mein.leute) }), buch);
  if (neu(mein.leute, dort.leute)) await aendern(k, (x) => x.fach === mein.fach ? { ...x, gruppe: gruppeText({ ...mein, leute: leuteDazu(mein.leute, dort.leute) }) } : x); };
/** Eine neue Gruppe. `heft`: alle, die das Portemonnaie teilen, gehören dazu (ausdrücklich gefragt); sonst kommt man nur per QR-Code dazu. */
export async function familieBeginnen(h: FileSystemDirectoryHandle, name: string, heft: boolean): Promise<string> {
  const haupt = await hauptFach(h); if (!haupt) throw new Error("Verbinde zuerst die Geräte."); const ich = { pid: zufall(), name }, g = await gruppeNeu(haupt.server, [ich]);
  const k = await id(h), buch = heft ? await (await zugangHolen()).buch() : ""; await aendern(k, (x) => ({ ...LEER, frueher: gemerkt(x), ersetzt: weggelegt(x, x.fach, g.fach), tot: x.tot, nein: x.nein, gruppe: gruppeText(g), fach: g.fach, pid: ich.pid, name, heft: buch, buch: buchNeu(crypto.randomUUID(), ich.pid, name, kalenderApp()) })); await insHeft(k, true); melden(); anstossen(); return g.fach;
}
/** „Wer bist du?“ beantwortet. Ohne `pid` ist es jemand Neues. Auch zum Berichtigen („Ich bin jemand anderes“). `text`: eine angebotene Gruppe, der man dabei beitritt. */
export async function familieIchBin(h: FileSystemDirectoryHandle, wer: { pid?: string; name: string }, o: { text?: string; heft?: boolean } = {}): Promise<string> {
  const k = await id(h), neu = o.text ? await gruppeLesen(o.text) : null, pid = wer.pid || zufall(), alle = (await readLocalVaultData(h)).records.filter(familieFrei), buchKennzeichen = o.heft ? await zugang.jetzt?.buch() || "" : "";
  const s = await aendern(k, (x) => { const wechsel = !!neu && neu.fach !== x.fach, fach = neu?.fach || x.fach; if (!neu && !x.gruppe) return x; const buch = x.buch && !wechsel ? personWechseln(x.buch, pid, wer.name) : neuesBuch(x, fach, pid, wer.name);
    return { ...x, ...(neu ? { gruppe: gruppeText(neu), fach, merk: null, heft: buchKennzeichen, beendet: false, ersetzt: weggelegt(x, x.fach, fach), nein: x.nein.filter((f) => f !== fach), haengt: [], frueher: gemerkt(x) } : {}), pid, name: wer.name, buch, getippt: wechsel ? [] : x.pid && x.pid !== pid ? [...new Set([...x.getippt, ...alle.filter((r) => { const f = (r.data as FamilienFelder).familie; return f?.fach === fach && f.marke?.von === x.pid; /* nur was bisher meins war: in einer gemeinsamen Akte stehen auch die Termine anderer */ }).map((r) => uidVon("records", r))])] : x.getippt, fehler: "" }; });
  const g = await gruppeLesen(s.gruppe); if (g) { await aendern(k, (x) => x.fach === g.fach ? { ...x, gruppe: gruppeText({ ...g, leute: leuteDazu([{ pid, name: wer.name }], g.leute) }) } : x); await insHeft(k, true); } melden(); anstossen(); return s.fach;
}
export async function familieAblehnen(h: FileSystemDirectoryHandle, text: string): Promise<void> { const g = await gruppeLesen(text); if (g) await aendern(await id(h), (x) => ({ ...x, nein: [...new Set([...((globalThis as { __familieNeinAlt?: boolean }).__familieNeinAlt /* nur Gegenprobe */ ? [] : x.nein), g.fach])].slice(-50) })); melden(); }
/** Hat dieses Gerät schon eine andere Gruppe? Dann fragt die App vor dem Wechsel: die Namen der bisherigen, oder null. */
export async function familieWechselt(h: FileSystemDirectoryHandle, text: string): Promise<string[] | null> { const s = await lesen(await id(h)), [g, alt] = await Promise.all([gruppeLesen(text), gruppeLesen(s.gruppe)]); return g && alt && g.fach !== alt.fach ? ohne(alt.leute, s.pid).map((p) => p.name) : null; }
/** Gruppe per QR-Code, nach dem Ja. Wer man ist, fragt danach der Kalender. */
export async function familieNehmen(h: FileSystemDirectoryHandle, text: string): Promise<void> { const k = await id(h), g = await gruppeLesen(text); if (!g) throw new Error("Von dort kam keine Familiengruppe."); await aendern(k, (x) => x.fach === g.fach ? x : { ...LEER, frueher: gemerkt(x), ersetzt: weggelegt(x, x.fach, g.fach), tot: x.tot.filter((f) => f !== g.fach), nein: x.nein.filter((f) => f !== g.fach), gruppe: gruppeText(g), fach: g.fach }); melden(); anstossen(); }
/** Dieses Gerät macht nicht mehr mit. Was die anderen schon sehen, bleibt bei ihnen stehen; eigene andere Geräte bleiben dabei. */
export async function familieVerlassen(h: FileSystemDirectoryHandle): Promise<void> { await aendern(await id(h), (x) => ({ ...LEER, frueher: gemerkt(x), ersetzt: weggelegt(x, x.fach), tot: x.tot, nein: x.nein })); melden(); }
/** Für das gebende Gerät: die Gruppe als Text. */
/** Fach der Gruppe, leer = keine. */
export const familieFach = async (h: FileSystemDirectoryHandle): Promise<string> => (await lesen(await id(h))).fach;
export const familieGeben = async (h: FileSystemDirectoryHandle): Promise<string> => { const s = await lesen(await id(h)); return s.pid ? s.gruppe : ""; };

// ---------- Antworten, Haken ----------
export async function familieAntworten(h: FileSystemDirectoryHandle, uid: string, wort: Antwort["wort"], satz = ""): Promise<void> { await aendern(await id(h), (x) => x.buch ? { ...x, buch: antwortGeben(x.buch, uid, wort, satz) } : x); melden(); anstossen(); }
/** Eben hier am Haken getippt: gilt auch gegen „zurückgenommen“ von einem anderen eigenen Gerät. */
export async function familieGetippt(h: FileSystemDirectoryHandle, uid: string): Promise<void> { await aendern(await id(h), (x) => ({ ...x, getippt: [...new Set([...x.getippt, uid])], haengt: x.haengt.filter((u) => u !== uid) })); melden(); anstossen(); }
/** „Zeigen“ an einem Termin, der bisher keiner oder einer anderen Gruppe galt: ab jetzt dieser. */
export async function familieZeigen(h: FileSystemDirectoryHandle, record: FamilyRecordUnion): Promise<void> { const fach = (await lesen(await id(h))).fach; if (!fach) return; await familienFachSetzen(h, record.id, fach); await familieGetippt(h, uidVon("records", record)); window.dispatchEvent(new CustomEvent(GEAENDERT)); }

// ---------- Eine Runde ----------
/** Schritt 1. true = geholt, false = gestört (dann geht in dieser Runde auch nichts hinaus), null = keine Gruppe. */
export async function familieHolen(h: FileSystemDirectoryHandle): Promise<boolean | null> {
  const k = await id(h); let s = await lesen(k), g = await gruppeLesen(s.gruppe);
  // Eigene Geräte (Briefe-Code): fehlt hier die Gruppe, gilt ihre. Eine andere wird nur angeboten (familieStand), nie übernommen
  if (!g && !s.beendet) for (const t of await familieDort(h).catch(() => [])) { const dort = await gruppeLesen(t); const nie = (x: Speicher) => [...x.ersetzt, ...x.tot, ...x.nein].includes(dort!.fach); if (!dort || nie(s)) continue; s = await aendern(k, (x) => x.gruppe || x.beendet || nie(x) ? x : { ...x, gruppe: gruppeText(dort), fach: dort.fach }); g = await gruppeLesen(s.gruppe); melden(); break; }
  if (!g || !s.pid) return null;
  const fach = g.fach; /* wurde inzwischen gewechselt oder verlassen, schreibt diese Runde nichts mehr: sonst stünde die alte Gruppe wieder da */ const meine = (x: Speicher) => x.fach === fach || !!(globalThis as { __familieRundeAlt?: boolean }).__familieRundeAlt /* nur Gegenprobe */;
  try {
    for (let i = 0; i < 4; i++) {
      const m = (await lesen(k)).merk || merkNeu(g); let r: Awaited<ReturnType<typeof holen>>;
      try { r = await holen(g, fachRuf, m); } catch (e) { const haupt = (e as { art?: string }).art === "fach" ? await hauptFach(h) : null; if (!haupt || haupt.server !== g.server || i > 1) throw e; await fachAnlegen(g, fachRuf, haupt); continue; }
      // „weiter“ (ein Mitglied verweist auf eine andere Gruppe) wird übergangen: wer wechselt, entscheidet jeder selbst
      const g0 = g, neu = await aendern(k, (x) => { if (!x.buch || !meine(x)) return x; const buch = dazunehmen(x.buch, r.zettel), da = [...gruppeVon(buch), { pid: x.pid, name: x.name }]; return { ...x, buch, merk: { ...(x.merk?.fach === fach ? x.merk : r.merk), ...r.merk }, gruppe: gruppeText({ ...g0, leute: leuteDazu(da, g0.leute) }), fach, fehler: "", zuletzt: Date.now() }; });
      if (!meine(neu)) return false; await insHeft(k).catch(() => undefined); if (r.zettel.length) melden(); return true;
    }
    return false;
  } catch (e) {
    // Beendet („Für alle Geräte beenden“ am Portemonnaie dessen, der sie begann): nicht weiter fragen, die Termine bleiben stehen, die App bietet „Neu beginnen“ an
    if ((e as { art?: string }).art === "beendet") { await aendern(k, (x) => meine(x) ? { ...x, gruppe: "", fach: "", merk: null, heft: "", beendet: true, tot: [...new Set([...x.tot, fach])].slice(-50), getippt: [], haengt: [], fehler: "" } : { ...x, tot: [...new Set([...x.tot, fach])].slice(-50) }); melden(); return null; }
    if ((e as { art?: string }).art !== "aus") { await aendern(k, (x) => !meine(x) ? x : ({ ...x, fehler: e instanceof Error ? e.message : "Der Server hat nicht geantwortet." })); melden(); } return false; }
}
/** Schritte 3 und 4, nach dem eigenen Abgleich. `frisch`: der lief ohne Störung zu Ende; ohne Briefe-Abgleich (`einzeln`) rechnet der Kern je Termin, ob ein anderes Gerät derselben Person ihn auch führt. `andere`: es gibt eigene andere Geräte; dann gehen neue Marken erst dorthin, der Zettel kommt in der nächsten Runde („nochmal“). */
export async function familieHinlegen(h: FileSystemDirectoryHandle, frisch: boolean, andere: boolean): Promise<"fertig" | "nochmal"> {
  const k = await id(h), records = (await readLocalVaultData(h)).records.filter((r) => (r.recordType === "deadline" || r.recordType === "task") && (r.data as FamilienFelder).familie), je = new Map<string, FamilyRecordUnion>(), eigene = new Map<string, Eigener>();
  for (const r of records) { const d = r.data as FamilienFelder & { title?: string; dueAt?: string; dueTime?: string; bisTag?: string; endeZeit?: string }, uid = uidVon("records", r); je.set(uid, r); eigene.set(uid, { inhalt: { titel: d.title, tag: String(d.dueAt || "").slice(0, 10), zeit: d.dueTime, bisTag: d.bisTag, endeZeit: d.endeZeit }, frei: familieFrei(r), fach: d.familie!.fach || "", marke: d.familie!.marke || null }); }
  let marken: ReturnType<typeof eigeneSetzen>["marken"] = new Map(); const s = await aendern(k, (x) => { if (!x.buch) return x; const r = eigeneSetzen(x.buch, eigene, { heute: heute(), fach: x.fach, frisch, einzeln: !andere, getippt: new Set(x.getippt) }); marken = r.marken; return { ...x, buch: r.buch, haengt: r.haengt, getippt: x.getippt.filter((u) => { const e = eigene.get(u); return !e || (e.frei && e.fach !== x.fach); }) }; });
  if (!s.buch) return "fertig"; melden();
  if (marken.size) { const n = await familienMarkenSchreiben(h, [...marken].map(([uid, marke]) => ({ id: je.get(uid)!.id, stand: JSON.stringify(je.get(uid)), marke }))); if (n) window.dispatchEvent(new CustomEvent(GEAENDERT)); if (andere || n < marken.size) return "nochmal"; }
  const g = await gruppeLesen(s.gruppe); if (!g || !s.merk || s.merk.fach !== g.fach) return "fertig";
  const m = await hinlegen(g, fachRuf, s.merk, s.buch.ich); await aendern(k, (x) => x.fach === m.fach && x.merk?.fach === m.fach ? { ...x, merk: m } : x); return "fertig";
}
/** Bevor eine App ihre Termine leert (Private Akte, „Akte leeren“): zuerst bei den anderen zurücknehmen. Erst wenn der Zettel wirklich beim Server liegt, steht es auch hier so. `fertig: false` = ging nicht (kein Netz):
 *  hier ist dann nichts geändert, und die App muss vor dem Leeren sagen, dass `zahl` Termine bei den anderen stehen bleiben. */
export async function familieAllesZurueck(h: FileSystemDirectoryHandle): Promise<{ zahl: number; fertig: boolean }> {
  const k = await id(h), s0 = await lesen(k), vorab = s0.buch ? allesZurueck(s0.buch).zahl : 0; if (!s0.buch || !s0.fach || !vorab) return { zahl: 0, fertig: true };
  if (!(await familieHolen(h))) return { zahl: vorab, fertig: false }; const s = await lesen(k), g = await gruppeLesen(s.gruppe); if (!s.buch || !g || s.fach !== s0.fach || !s.merk || s.merk.fach !== g.fach) return { zahl: vorab, fertig: false }; const { buch, zahl } = allesZurueck(s.buch); if (!zahl) return { zahl: 0, fertig: true };
  try { const m = await hinlegen(g, fachRuf, s.merk, buch.ich); await aendern(k, (x) => x.fach === g.fach ? { ...x, buch, merk: m, getippt: [] } : x); melden(); return { zahl, fertig: true }; } catch { return { zahl, fertig: false }; }
}
