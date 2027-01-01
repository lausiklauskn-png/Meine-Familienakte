/**
 * Familientermine (Klaus 01.01.2027: „dass meine Familie auch sieht, welchen Termin ich gerade abgemacht habe und den sozusagen bestätigt“, „bau es mit dem Haken Familie“).
 * Reine Rechnung ohne Netz, Speicher und Uhr. Gilt unverändert für Familienakte, Private Akte und Notizblock; Bauplan: docs/FAMILIENTERMINE.md.
 *
 *  - Jedes Gerät schreibt nur seinen eigenen Zettel. Zusammen ergeben alle Zettel, was gilt: je Termin die höchste Nummer `n`, je Antwort die höchste Nummer `m`. Uhren entscheiden nie.
 *  - Eine Person ist eine gewürfelte Kennung (`pid`), auf allen ihren Geräten gleich; der Name ist nur Anzeige. Zwei Menschen dürfen gleich heißen, umbenennen verliert nichts (Fund Notizblock-Bausitzung).
 *  - Einen Termin ändert nur die Person, von der er ist; eine Antwort gibt nur, wer sie gibt. Was ein Zettel über andere behauptet, zählt nicht.
 *  - Fehlt etwas, ist es nicht gelöscht: Zettel verfallen auf dem Server nach sieben Tagen, hier bleibt der letzte bekannte stehen. Nur `weg` nimmt einen Termin weg.
 *  - Hinaus geht nur, was in FELDER steht. Nie Notizen, Orte, Dokumente, Verknüpfungen.
 * ⛔ FORMAT und die Bedeutung der Felder nie ändern, Neues nur als neue Nummer: ältere Apps lesen mit.
 */
export const FORMAT = "familientermine-1";
export type Inhalt = { titel: string; tag: string; zeit?: string; bisTag?: string; endeZeit?: string };
export type Termin = Inhalt & { n: number; /** pid */ von: string; weg?: 1 };
export type Antwort = { zu: number; m: number; wort: "passt" | "passt-nicht"; satz?: string };
/** `z` zählt jedes Schreiben dieses Geräts: daran ist der neuere Zettel zu erkennen. */
export type Zettel = { v: 1; geraet: string; /** Kennung der Person */ pid: string; /** nur Anzeige */ name: string; app: string; z: number; termine: Record<string, Termin>; antworten: Record<string, Antwort> };
/** Bleibt auf dem Gerät: der eigene Zettel, der letzte bekannte von jedem anderen, und wie die eigenen Termine hier zuletzt aussahen. */
export type Buch = { ich: Zettel; andere: Record<string, Zettel>; lokal: Record<string, string> };
export type Familientermin = { uid: string; termin: Termin; /** Name der Person, von der er ist */ von: string; meiner: boolean; /** je pid; `gilt` = auf die jetzige Fassung */ antworten: Record<string, Antwort & { name: string; gilt: boolean }> };

const TITEL = 200, SATZ = 200, VIELE = 1000, TAGE_ALT = 30;
const TAG = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/, ZEIT = /^(?:[01]\d|2[0-3]):[0-5]\d$/, KENNUNG = /^[A-Za-z0-9._:@=-]{4,120}$/, PID = /^[0-9a-f]{32}$/;
const zahl = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x > 0;
const kurz = (x: unknown, n: number) => (typeof x === "string" ? [...x.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("") : "");

/** Nur die Felder, die hinausgehen dürfen, in fester Reihenfolge. null = kein brauchbarer Termin. */
export function inhaltVon(x: unknown): Inhalt | null {
  const q = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, titel = kurz(q.titel, TITEL), tag = typeof q.tag === "string" && TAG.test(q.tag) ? q.tag : ""; if (!titel || !tag) return null;
  const zeit = typeof q.zeit === "string" && ZEIT.test(q.zeit) ? q.zeit : "", bisTag = typeof q.bisTag === "string" && TAG.test(q.bisTag) && q.bisTag > tag ? q.bisTag : "", endeZeit = zeit && typeof q.endeZeit === "string" && ZEIT.test(q.endeZeit) ? q.endeZeit : "";
  return { titel, tag, ...(zeit ? { zeit } : {}), ...(bisTag ? { bisTag } : {}), ...(endeZeit ? { endeZeit } : {}) };
}
const druck = (t: Inhalt) => JSON.stringify([t.titel, t.tag, t.zeit || "", t.bisTag || "", t.endeZeit || ""]);
const schluessel = (uid: string, person: string) => `${uid}|${person}`;

/** Liest einen Zettel, wie er vom Server kam. Alles Unbekannte fällt weg; ein Zettel einer neueren Art oder mit fremder Kennung ergibt null. */
export function zettelLesen(x: unknown, geraet: string): Zettel | null {
  const q = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, pid = typeof q.pid === "string" && PID.test(q.pid) ? q.pid : "", name = kurz(q.name, 60); if (q.v !== 1 || q.geraet !== geraet || !pid || !name || !zahl(q.z)) return null;
  const z: Zettel = { v: 1, geraet, pid, name, app: kurz(q.app, 30), z: q.z, termine: {}, antworten: {} };
  for (const [uid, t] of Object.entries((q.termine && typeof q.termine === "object" ? q.termine : {}) as Record<string, unknown>).slice(0, VIELE)) {
    const r = (t && typeof t === "object" ? t : {}) as Record<string, unknown>; if (!KENNUNG.test(uid) || !zahl(r.n) || r.von !== pid) continue;   // nur eigene Termine
    const i = inhaltVon(r); if (i) z.termine[uid] = { ...i, n: r.n, von: pid, ...(r.weg === 1 ? { weg: 1 as const } : {}) };
  }
  for (const [k, a] of Object.entries((q.antworten && typeof q.antworten === "object" ? q.antworten : {}) as Record<string, unknown>).slice(0, VIELE)) {
    const r = (a && typeof a === "object" ? a : {}) as Record<string, unknown>; if (!KENNUNG.test(k) || !zahl(r.zu) || !zahl(r.m) || (r.wort !== "passt" && r.wort !== "passt-nicht")) continue;
    const satz = kurz(r.satz, SATZ); z.antworten[k] = { zu: r.zu, m: r.m, wort: r.wort, ...(satz ? { satz } : {}) };
  }
  return z;
}

export const buchNeu = (geraet: string, pid: string, name: string, app: string): Buch => ({ ich: { v: 1, geraet, pid, name: kurz(name, 60), app, z: 1, termine: {}, antworten: {} }, andere: {}, lokal: {} });

/** Höhere Nummer gilt. Gleichstand (zwei eigene Geräte zugleich): „weg“ geht vor, damit nichts sichtbar bleibt, was jemand zurücknahm; sonst der kleinere Inhalt, auf jedem Gerät derselbe. */
const terminVor = (a: Termin, b: Termin) => (a.n !== b.n ? a.n > b.n : !!a.weg !== !!b.weg ? !!a.weg : druck(a) < druck(b));
const antwortVor = (a: Antwort, b: Antwort) => (a.m !== b.m ? a.m > b.m : JSON.stringify([a.zu, a.wort, a.satz || ""]) < JSON.stringify([b.zu, b.wort, b.satz || ""]));

/** Was in der Gruppe gilt, auch Zurückgenommenes (`weg`). */
function gilt(buch: Buch): { termine: Map<string, Termin>; antworten: Map<string, { pid: string; uid: string; a: Antwort }> } {
  const termine = new Map<string, Termin>(), antworten = new Map<string, { pid: string; uid: string; a: Antwort }>();
  for (const z of [buch.ich, ...Object.values(buch.andere)]) {
    for (const [uid, t] of Object.entries(z.termine)) { const da = termine.get(uid); if (!da || (da.von === t.von ? terminVor(t, da) : t.von < da.von)) termine.set(uid, t); }
    for (const [uid, a] of Object.entries(z.antworten)) { const k = schluessel(uid, z.pid), da = antworten.get(k); if (!da || antwortVor(a, da.a)) antworten.set(k, { pid: z.pid, uid, a }); }
  }
  return { termine, antworten };
}

/** Zettel der anderen dazunehmen. Ein älterer oder fehlender ändert nichts. Der eigene vom Server zählt mit: nach einer zurückgeholten Sicherung steht dort mehr als hier. */
export function dazunehmen(buch: Buch, zettel: Zettel[]): Buch {
  const andere = { ...buch.andere }; let ich = buch.ich;
  for (const z of zettel) {
    if (z.geraet !== ich.geraet) { if (!andere[z.geraet] || z.z > andere[z.geraet].z) andere[z.geraet] = z; continue; }
    if (z.z < ich.z || z.pid !== ich.pid) continue;
    const termine = { ...ich.termine }, antworten = { ...ich.antworten };
    for (const [uid, t] of Object.entries(z.termine)) if (!termine[uid] || terminVor(t, termine[uid])) termine[uid] = t;
    for (const [uid, a] of Object.entries(z.antworten)) if (!antworten[uid] || antwortVor(a, antworten[uid])) antworten[uid] = a;
    ich = { ...ich, z: z.z, termine, antworten };
  }
  return { ...buch, ich, andere };
}

const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const geschrieben = (buch: Buch, termine: Zettel["termine"], antworten: Zettel["antworten"], lokal = buch.lokal): Buch => (gleich(termine, buch.ich.termine) && gleich(antworten, buch.ich.antworten) ? { ...buch, lokal } : { ...buch, lokal, ich: { ...buch.ich, z: buch.ich.z + 1, termine, antworten } });

/**
 * Die eigenen Termine dieses Geräts auf den Zettel. `frei`: trägt den Haken „Familie“ und ist nicht privat. `da`: alle eigenen Termine, die es hier gibt. `geloescht`: hier ausdrücklich gelöschte.
 * Kennt dieses Gerät einen Termin gar nicht (das andere eigene Gerät hat ihn), rührt es ihn nicht an. Geändert heißt: anders, als er HIER zuletzt aussah; sonst setzte ein Gerät mit altem Stand den neuen zurück.
 */
export function eigeneSetzen(buch: Buch, frei: ReadonlyMap<string, Inhalt>, da: ReadonlySet<string>, geloescht: ReadonlySet<string>, heute: string): Buch {
  const { termine: g } = gilt(buch), termine = { ...buch.ich.termine }, lokal = { ...buch.lokal };
  for (const [uid, roh] of frei) {
    const i = inhaltVon(roh), steht = g.get(uid); if (!i || !KENNUNG.test(uid) || (steht && steht.von !== buch.ich.pid)) continue; const f = druck(i), vorher = lokal[uid]; lokal[uid] = f;
    if (steht && !steht.weg && druck(steht) === f) { termine[uid] = steht; continue; }
    if (steht && vorher === f) { termine[uid] = steht; continue; }   // hier unverändert: was ein anderes eigenes Gerät neuer weiß, gilt
    termine[uid] = { ...i, n: (steht?.n || 0) + 1, von: buch.ich.pid };
  }
  for (const [uid, steht] of g) {
    if (steht.von !== buch.ich.pid || frei.has(uid) || !(geloescht.has(uid) || (da.has(uid) && lokal[uid] !== undefined))) continue;
    delete lokal[uid]; termine[uid] = steht.weg ? steht : { ...steht, n: steht.n + 1, weg: 1 };
  }
  const alt = grenze(heute); for (const [uid, t] of Object.entries(termine)) if ((t.bisTag || t.tag) < alt) { delete termine[uid]; delete lokal[uid]; }
  const antworten = Object.fromEntries(Object.entries(buch.ich.antworten).filter(([uid]) => { const t = g.get(uid); return !t || (t.bisTag || t.tag) >= alt; }));
  return geschrieben(buch, termine, antworten, lokal);
}
/** Tag, vor dem nichts mehr mitreist. Nur Kalenderrechnung, kein Entscheid zwischen zwei Fassungen. */
function grenze(heute: string) { const [j, m, t] = heute.split("-").map(Number); return new Date(Date.UTC(j, m - 1, t - TAGE_ALT)).toISOString().slice(0, 10); }

/** Auf den Termin eines anderen antworten; `wort` leer = Antwort zurücknehmen geht nicht, man ändert sie. */
export function antwortGeben(buch: Buch, uid: string, wort: Antwort["wort"], satz = ""): Buch {
  const { termine, antworten } = gilt(buch), t = termine.get(uid); if (!t || t.weg || t.von === buch.ich.pid) return buch;
  const bisher = antworten.get(schluessel(uid, buch.ich.pid))?.a, s = kurz(satz, SATZ); if (bisher && bisher.zu === t.n && bisher.wort === wort && (bisher.satz || "") === s) return buch;
  return geschrieben(buch, buch.ich.termine, { ...buch.ich.antworten, [uid]: { zu: t.n, m: (bisher?.m || 0) + 1, wort, ...(s ? { satz: s } : {}) } });
}

/** Alle Termine der Gruppe, die gerade gelten, mit den Antworten. Vergangene fallen nach dreißig Tagen heraus. */
export function familientermine(buch: Buch, heute: string): Familientermin[] {
  const { termine, antworten } = gilt(buch), nennen = namen(buch), alt = grenze(heute), l: Familientermin[] = [];
  for (const [uid, termin] of termine) { if (termin.weg || (termin.bisTag || termin.tag) < alt) continue; l.push({ uid, termin, von: nennen(termin.von), meiner: termin.von === buch.ich.pid, antworten: {} }); }
  const je = new Map(l.map((x) => [x.uid, x])); for (const { pid, uid, a } of antworten.values()) { const x = je.get(uid); if (x && pid !== x.termin.von) x.antworten[pid] = { ...a, name: nennen(pid), gilt: a.zu === x.termin.n }; }
  return l.sort((a, b) => (a.termin.tag + (a.termin.zeit || "")).localeCompare(b.termin.tag + (b.termin.zeit || "")) || a.uid.localeCompare(b.uid));
}
/** Der Name zu einer Person: der eigene von hier, sonst der vom Zettel, der am häufigsten geschrieben wurde. */
function namen(buch: Buch) { const m = new Map<string, Zettel>(); for (const z of Object.values(buch.andere)) { const da = m.get(z.pid); if (!da || z.z > da.z || (z.z === da.z && z.geraet < da.geraet)) m.set(z.pid, z); } m.set(buch.ich.pid, buch.ich); return (pid: string) => m.get(pid)?.name || "jemand"; }
/** Wer mitliest, ohne einen selbst: am Haken steht „Familie (Anna, Bert)“. Beim ersten Mal stehen dieselben Namen unter „Wer bist du?“. */
export const gruppe = (buch: Buch): Array<{ pid: string; name: string }> => { const nennen = namen(buch); return [...new Set(Object.values(buch.andere).map((z) => z.pid))].filter((p) => p !== buch.ich.pid).map((pid) => ({ pid, name: nennen(pid) })).sort((a, b) => a.name.localeCompare(b.name) || (a.pid < b.pid ? -1 : 1)); };

/** Zwei Gruppen zugleich begonnen (ohne Netz, auf zwei Geräten): es gilt die mit dem kleineren Fach, auf jedem Gerät dieselbe. Umziehen heißt nur: den eigenen Zettel dort hinlegen und im alten Fach den Weg zur geltenden hinterlassen, für alle, die per QR-Code nur die alte kennen. */
export const geltendeGruppe = <T extends { fach: string }>(a: T | null, b: T | null): T | null => (!a || !b ? a || b : b.fach < a.fach ? b : a);
