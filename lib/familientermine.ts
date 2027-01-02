/**
 * Familientermine (Klaus 01.01.2027: „dass meine Familie auch sieht, welchen Termin ich gerade abgemacht habe und den sozusagen bestätigt“, „bau es mit dem Haken Familie“).
 * Reine Rechnung ohne Netz, Speicher und Uhr. Gilt unverändert für Familienakte, Private Akte und Notizblock; Bauplan: docs/FAMILIENTERMINE.md.
 *
 *  - Jedes Gerät schreibt nur seinen eigenen Zettel. Zusammen ergeben alle Zettel, was gilt: je Termin die höchste Nummer `n`, je Antwort die höchste Nummer `m`. Uhren entscheiden nie.
 *  - Eine Person ist eine gewürfelte Kennung (`pid`), auf allen ihren Geräten gleich; der Name ist nur Anzeige. Zwei Menschen dürfen gleich heißen, umbenennen verliert nichts (Fund Notizblock-Bausitzung).
 *  - Einen Termin ändert nur die Person, von der er ist; eine Antwort gibt nur, wer sie gibt. Was ein Zettel über andere behauptet, zählt nicht.
 *  - Fehlt etwas, ist es nicht gelöscht: Zettel verfallen auf dem Server nach sieben Tagen, hier bleibt der letzte bekannte stehen. Nur `weg` nimmt einen Termin weg.
 *  - Hinaus geht nur, was in FELDER steht. Nie Notizen, Orte, Dokumente, Verknüpfungen.
 *  - Zurückgenommen heißt leer (2.28.168, Fund HS-WPP 2): es bleiben Kennung, Nummer und `weg`, dazu als Ablauf nur das Jahresende. Titel, Tag, Uhrzeit und der Satz in Antworten gehen auch aus dem, was die anderen schon gespeichert haben.
 *  - Was ein Gerät selbst zuletzt gesagt hat (`gesagt`), darf es ändern; was ein anderes Gerät derselben Person sagte, nicht schon deshalb, weil es hier anders steht (2.28.169). Je Termin gerechnet, der Reihe nach, ohne Uhr.
 * ⛔ FORMAT und die Bedeutung der Felder nie ändern, Neues nur als neue Nummer: ältere Apps lesen mit.
 */
export const FORMAT = "familientermine-1";
export type Inhalt = { titel: string; tag: string; zeit?: string; bisTag?: string; endeZeit?: string };
export type Termin = Inhalt & { n: number; /** pid */ von: string; weg?: 1 };
export type Antwort = { zu: number; m: number; wort: "passt" | "passt-nicht"; satz?: string };
/** `z` zählt jedes Schreiben dieses Geräts: daran ist der neuere Zettel zu erkennen. */
export type Zettel = { v: 1; geraet: string; /** Kennung der Person */ pid: string; /** nur Anzeige */ name: string; app: string; z: number; termine: Record<string, Termin>; antworten: Record<string, Antwort> };
/** Bleibt auf dem Gerät (nie in die Sicherung: zwei Geräte mit derselben Kennung schrieben denselben Zettel): der eigene Zettel und der letzte bekannte von jedem anderen. */
export type Buch = { ich: Zettel; andere: Record<string, Zettel>;
  /** Je eigenem Termin die Fassung der Gruppe, die zuletzt mit dem übereinstimmte, was HIER am Termin steht (selbst hingelegt oder gleich vorgefunden). Steht in der Gruppe noch genau sie und hier etwas anderes, hat es hier jemand geändert
   *  (auch über den eigenen Abgleich) und es geht hinaus. Steht dort eine andere, kam sie von einem eigenen Gerät, das nichts mit diesem abgleicht: dann bleibt sie (sonst wechselten zwei Kopien desselben Termins ewig hin und her).
   *  Gehört zur Gruppe, nicht zur Gerätekennung: wer sie verlässt und wiederkommt, gibt sie dem neuen Buch mit (Fund der Notizblock-Sitzung). Nur auf dem Gerät. */ gesagt?: Record<string, Gesagt>;
  /** Antworten, zu denen hier kein Termin bekannt ist: seit welchem Tag. */ offen?: Record<string, string> };
export type Gesagt = { n: number; f: string; weg?: 1 };
/** Steht AM TERMIN und reist mit ihm auf die eigenen Geräte: auf welcher Fassung der Gruppe beruht, was hier steht. Daran erkennt ein Gerät mit altem Stand, dass es nichts Neues weiß (Fund Notizblock-Bausitzung). */
export type Marke = { von: string; n: number; f: string; weg?: 1 };
export type Eigener = { inhalt: unknown; /** Haken „Familie“ und nicht privat */ frei: boolean; /** Fach der Gruppe, für die der Haken gesetzt wurde: steht ab dem Tipp AM TERMIN und reist mit ihm. ⛔ Nur dorthin geht er hinaus, auf jedem Gerät; ohne Angabe nirgendwohin (Fund HS-WPP 2, 01.01.2027: sonst zeigte ihn ein eigenes Gerät in einer anderen Gruppe dort) */ fach: string; marke?: Marke | null };
export type Familientermin = { uid: string; termin: Termin; /** Name der Person, von der er ist */ von: string; meiner: boolean; /** je pid; `gilt` = auf die jetzige Fassung */ antworten: Record<string, Antwort & { name: string; gilt: boolean }> };

const TITEL = 200, SATZ = 200, VIELE = 1000, TAGE_ALT = 30;
const TAG = { test: (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s }, ZEIT = /^(?:[01]\d|2[0-3]):[0-5]\d$/, KENNUNG = { test: (s: string) => /^[A-Za-z0-9._:@=-]{4,120}$/.test(s) && !(s in {}) } /* nie „__proto__“ oder „constructor“ */, PID = /^[0-9a-f]{32}$/;
const zahl = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x > 0;
const kurz = (x: unknown, n: number) => (typeof x === "string" ? [...x.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("") : "");

/** Nur die Felder, die hinausgehen dürfen, in fester Reihenfolge. null = kein brauchbarer Termin. */
export function inhaltVon(x: unknown): Inhalt | null {
  const q = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, titel = kurz(q.titel, TITEL), tag = typeof q.tag === "string" && TAG.test(q.tag) ? q.tag : ""; if (!titel || !tag) return null;
  const zeit = typeof q.zeit === "string" && ZEIT.test(q.zeit) ? q.zeit : "", bisTag = typeof q.bisTag === "string" && TAG.test(q.bisTag) && q.bisTag > tag ? q.bisTag : "", endeZeit = zeit && typeof q.endeZeit === "string" && ZEIT.test(q.endeZeit) ? q.endeZeit : "";
  return { titel, tag, ...(zeit ? { zeit } : {}), ...(bisTag ? { bisTag } : {}), ...(endeZeit ? { endeZeit } : {}) };
}
/** Ein zurückgenommener Termin: nichts mehr, woran man ihn erkennt. Ältere Fassungen verlangen Titel und Tag; „!“ gewinnt dort bei gleicher Nummer gegen den alten Titel (`druck`), und der Tag ist nur der Ablauf: Jahresende, damit er so lange gilt, wie irgendwo noch ein alter Zettel mit dem Termin liegt. */
const leer = (t: Inhalt & { n: number; von: string }): Termin => (globalThis as { __wegMitTitelAlt?: boolean }).__wegMitTitelAlt /* nur Gegenprobe */ ? { ...t, weg: 1 } : { titel: "!", tag: `${(t.bisTag || t.tag).slice(0, 4)}-12-31`, n: t.n, von: t.von, weg: 1 };
const ohneSatz = (a: Antwort): Antwort => (a.satz ? { zu: a.zu, m: a.m, wort: a.wort } : a);
const druck = (t: Inhalt) => JSON.stringify([t.titel, t.tag, t.zeit || "", t.bisTag || "", t.endeZeit || ""]);
/** Kurzer Abdruck des Inhalts für die Marke (53 Bit, kein Geheimnis). */
function abdruck(i: Inhalt) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of druck(i)) { const k = c.codePointAt(0)!; a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
const schluessel = (uid: string, person: string) => `${uid}|${person}`;

/** Liest einen Zettel, wie er vom Server kam. Alles Unbekannte fällt weg; ein Zettel einer neueren Art oder mit fremder Kennung ergibt null. */
export function zettelLesen(x: unknown, geraet: string): Zettel | null {
  const q = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, pid = typeof q.pid === "string" && PID.test(q.pid) ? q.pid : "", name = kurz(q.name, 60); if (q.v !== 1 || q.geraet !== geraet || !pid || !name || !zahl(q.z)) return null;
  const z: Zettel = { v: 1, geraet, pid, name, app: kurz(q.app, 30), z: q.z, termine: {}, antworten: {} };
  for (const [uid, t] of Object.entries((q.termine && typeof q.termine === "object" ? q.termine : {}) as Record<string, unknown>).slice(0, VIELE)) {
    const r = (t && typeof t === "object" ? t : {}) as Record<string, unknown>; if (!KENNUNG.test(uid) || !zahl(r.n) || r.von !== pid) continue;   // nur eigene Termine
    const i = inhaltVon(r); if (i) z.termine[uid] = r.weg === 1 ? leer({ ...i, n: r.n, von: pid }) : { ...i, n: r.n, von: pid };
  }
  for (const [k, a] of Object.entries((q.antworten && typeof q.antworten === "object" ? q.antworten : {}) as Record<string, unknown>).slice(0, VIELE)) {
    const r = (a && typeof a === "object" ? a : {}) as Record<string, unknown>; if (!KENNUNG.test(k) || !zahl(r.zu) || !zahl(r.m) || (r.wort !== "passt" && r.wort !== "passt-nicht")) continue;
    const satz = kurz(r.satz, SATZ); z.antworten[k] = { zu: r.zu, m: r.m, wort: r.wort, ...(satz ? { satz } : {}) };
  }
  return z;
}

export const buchNeu = (geraet: string, pid: string, name: string, app: string): Buch => ({ ich: { v: 1, geraet, pid, name: kurz(name, 60) || "jemand", app, z: 1, termine: {}, antworten: {} }, andere: {} });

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

/** Was in der Gruppe zurückgenommen ist, steht in keinem Zettel mehr mit Inhalt, auch nicht in älteren eines anderen Geräts derselben Person; ebenso der Satz in Antworten darauf. */
function geleert(z: Pick<Zettel, "termine" | "antworten">, g: Map<string, Termin>): Pick<Zettel, "termine" | "antworten"> {
  const termine = Object.fromEntries(Object.entries(z.termine).map(([uid, t]) => { const s = g.get(uid); return [uid, t.weg ? leer(t) : s?.weg && s.von === t.von && terminVor(s, t) ? leer(s) : t]; }));
  return { termine, antworten: Object.fromEntries(Object.entries(z.antworten).map(([uid, a]) => [uid, g.get(uid)?.weg ? ohneSatz(a) : a])) };
}
/** Hat dieselbe Person noch ein anderes Gerät mit eigenem Zettel? Ohne Briefe-Abgleich weiß dieses Gerät dann nicht, was dort gilt, und darf nicht `frisch` rechnen: sonst setzten sich beide in jeder Runde gegenseitig zurück (Fund HS-WPP 2). */
/** Seit 2.28.169 rechnet `eigeneSetzen` das je Termin (`einzeln`); bleibt für Apps, die noch selbst fragen. */
export const nochEinGeraet = (buch: Buch) => Object.values(buch.andere).some((z) => z.pid === buch.ich.pid);

/** Zettel der anderen dazunehmen. Ein älterer oder fehlender ändert nichts. Der eigene vom Server zählt mit: nach einer zurückgeholten Sicherung steht dort mehr als hier. */
export function dazunehmen(buch: Buch, zettel: Zettel[]): Buch {
  const andere = { ...buch.andere }; let ich = buch.ich;
  for (const z of zettel) {
    if (z.geraet !== ich.geraet) { if (!andere[z.geraet] || z.z > andere[z.geraet].z) andere[z.geraet] = z; continue; }
    if (z.pid !== ich.pid) { if (z.z >= ich.z) ich = { ...ich, z: z.z + 1 }; continue; }   // hier sagte jemand „ich bin doch Bert“: der alte Zettel wird überschrieben
    if (z.z < ich.z) continue;
    const termine = { ...ich.termine }, antworten = { ...ich.antworten };
    for (const [uid, t] of Object.entries(z.termine)) if (!termine[uid] || terminVor(t, termine[uid])) termine[uid] = t;
    for (const [uid, a] of Object.entries(z.antworten)) if (!antworten[uid] || antwortVor(a, antworten[uid])) antworten[uid] = a;
    ich = { ...ich, z: z.z, termine, antworten };
  }
  const neu = { ...buch, ich, andere }, { termine: g } = gilt(neu); for (const [k, z] of Object.entries(andere)) andere[k] = { ...z, ...geleert(z, g) };
  return neu;
}

const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const geschrieben = (buch: Buch, termine: Zettel["termine"], antworten: Zettel["antworten"]): Buch => (gleich(termine, buch.ich.termine) && gleich(antworten, buch.ich.antworten) ? buch : { ...buch, ich: { ...buch.ich, z: buch.ich.z + 1, termine, antworten } });

export type Lage = {
  /** Eben hier am Haken getippt: gilt immer, auch gegen „weg“ vom anderen eigenen Gerät */ getippt?: ReadonlySet<string>;
  /** Hier oder auf einem eigenen Gerät ausdrücklich gelöscht */ geloescht?: ReadonlySet<string>;
  /** Die eigenen Geräte sind gerade vollständig abgeglichen: dann gilt, was am Termin steht („kein Haken“, Tag, Uhrzeit), auch gegen Neueres in der Gruppe. Zählt nur, solange hier noch nichts `gesagt` ist (erste Runde, ältere Fassung) */ frisch?: boolean;
  /** Dieses Gerät gleicht mit keinem eigenen anderen ab: `frisch` gilt dann nur für Termine, die kein anderes Gerät derselben Person auf dem Zettel hat */ einzeln?: boolean;
  /** Ortstag JJJJ-MM-TT */ heute: string;
  /** Fach der Gruppe, zu der dieses Buch gehört */ fach: string;
};
/**
 * Die eigenen Termine dieses Geräts auf den Zettel. `eigene`: alle, die es hier gibt, mit und ohne Haken. Zurück kommen die Marken, die jetzt an die Termine gehören (im selben Schreiben wie die Änderung),
 * und `haengt`: hier steht der Haken, auf einem anderen eigenen Gerät wurde er zurückgenommen. Die App fragt dann, statt etwas zu zeigen, was jemand versteckt hat.
 * Was das Gerät nicht kennt, rührt es nicht an. Neu ist nur, was anders ist als seine eigene Marke; sonst setzte ein Gerät mit altem Stand die Gruppe zurück.
 */
export function eigeneSetzen(buch: Buch, eigene: ReadonlyMap<string, Eigener>, lage: Lage): { buch: Buch; marken: Map<string, Marke>; haengt: string[] } {
  const gesagt: Record<string, Gesagt> = { ...buch.gesagt }, sage = (uid: string, t: Termin) => { gesagt[uid] = { n: t.n, f: t.weg ? "" : abdruck(t), ...(t.weg ? { weg: 1 as const } : {}) }; }, anderswo = (uid: string) => Object.values(buch.andere).some((z) => z.pid === buch.ich.pid && z.termine[uid]), frischFuer = (uid: string) => !!lage.frisch && !(lage.einzeln && anderswo(uid));
  /** Darf hier zurückgenommen werden? Wer den Haken wegnimmt, löscht oder auf privat stellt, scheitert nie an `frisch`; aber nur einmal: zeigt ihn danach ein anderes eigenes Gerät ausdrücklich wieder, bleibt er. */
  const darfWeg = (uid: string, e: Eigener, m: Marke | null, tipp: boolean) => { const q = gesagt[uid], hierGezeigt = !!m && !m.weg; return tipp || (q?.weg ? hierGezeigt && m!.n > q.n : q ? true : hierGezeigt || frischFuer(uid) || (!e.frei && !m?.weg)); };
  const ich = buch.ich.pid, { termine: g, antworten: aw } = gilt(buch), termine = { ...buch.ich.termine }, marken = new Map<string, Marke>(), haengt: string[] = [], alt = grenze(lage.heute), zu = new Map<string, number>();
  for (const { uid, a } of aw.values()) zu.set(uid, Math.max(zu.get(uid) || 0, a.zu));
  for (const [uid, e] of eigene) {
    const steht = g.get(uid); if (!e.fach || !lage.fach || e.fach !== lage.fach) { /* gilt einer anderen Gruppe: hier nie hinaus; stand er hier, zeigte ihn jemand ausdrücklich der anderen, und hier verschwindet er */ if (e.fach && lage.fach && steht && steht.von === ich && !steht.weg && darfWeg(uid, e, null, !e.frei && !!lage.getippt?.has(uid))) { termine[uid] = leer({ ...steht, n: Math.max(steht.n, zu.get(uid) || 0) + 1 }); sage(uid, termine[uid]); } continue; }
    const i = inhaltVon(e.inhalt), m = e.marke || null, tipp = !!lage.getippt?.has(uid); if (!KENNUNG.test(uid) || (steht && steht.von !== ich) || (m && m.von !== ich && !tipp)) continue;   // der Termin eines anderen, auch wenn beide dieselbe Akte führen
    if (!i) { if (steht && !steht.weg && (e.frei || darfWeg(uid, e, m, tipp))) { termine[uid] = leer({ ...steht, n: steht.n + 1 }); sage(uid, termine[uid]); } continue; }
    /* Nummer über allem, was je zu diesem Termin gesagt wurde: sonst gälte eine uralte Antwort für eine neue Fassung */
    const f = abdruck(i), eigenN = m?.von === ich ? m.n : 0, naechste = Math.max(steht?.n || 0, eigenN, zu.get(uid) || 0) + 1, marke = (x: Termin) => { sage(uid, x); const neu: Marke = { von: ich, n: x.n, f: abdruck(x), ...(x.weg ? { weg: 1 as const } : {}) }; if (!gleich(neu, m)) marken.set(uid, neu); };
    const raus = () => { termine[uid] = { ...i, n: naechste, von: ich }; marke(termine[uid]); }, weg = () => { termine[uid] = leer({ ...(steht || i), von: ich, n: naechste }); marke(termine[uid]); };
    if (e.frei) {
      if ((i.bisTag || i.tag) < alt) { if (!steht) continue; }
      if (steht && !steht.weg && druck(steht) === druck(i)) { termine[uid] = steht; marke(steht); continue; }
      if (tipp) { raus(); continue; }
      if (steht?.weg) { if (m?.weg && m.n >= steht.n) raus(); else { termine[uid] = steht; haengt.push(uid); } continue; }   // zurückgenommen, und hier weiß man das noch nicht
      if (!steht) { if (m) raus(); continue; }   // ohne Marke nur nach einem Tipp hier: führen zwei Menschen dieselbe Akte, zeigte sonst das eine Gerät den Termin des anderen als seinen (Fund HS-Notizblock, 01.01.2027)
      const q = gesagt[uid]; if ((q ? q.n === steht.n && q.f === abdruck(steht) : frischFuer(uid)) || (m && (m.f !== f || m.weg))) raus(); else termine[uid] = steht;   // hier unverändert: der Zettel gilt
    } else if (steht?.weg) { termine[uid] = steht; sage(uid, steht); if (m) marke(steht); }
    else if (steht && darfWeg(uid, e, m, tipp)) weg();
  }
  for (const uid of lage.geloescht || []) { const steht = g.get(uid); if (steht && steht.von === ich && !eigene.has(uid)) termine[uid] = steht.weg ? steht : leer({ ...steht, n: steht.n + 1 }); }
  for (const uid of Object.keys(gesagt)) { const t = termine[uid] || g.get(uid); if (!eigene.has(uid) && (!t || (t.bisTag || t.tag) < alt)) delete gesagt[uid]; }
  for (const [uid, t] of Object.entries(termine)) if ((t.bisTag || t.tag) < alt) delete termine[uid];
  // Eine Antwort ohne Termin bleibt dreißig Tage (er kann noch kommen, z. B. nach einer zurückgeholten Sicherung), dann geht sie samt Satz. Räumte der Urheber ihn zuerst weg, läge sie sonst ewig auf dem Server.
  const offen: Record<string, string> = {}, antworten = Object.fromEntries(Object.entries(buch.ich.antworten).filter(([uid]) => { const t = g.get(uid); if (t) return (t.bisTag || t.tag) >= alt; const da = buch.offen?.[uid], seit = da && da <= lage.heute ? da : lage.heute; if (seit < alt) return false; offen[uid] = seit; return true; })), rein = geleert({ termine, antworten }, g);
  return { buch: { ...geschrieben(buch, rein.termine, rein.antworten), gesagt, offen }, marken, haengt };
}
/** Alles zurücknehmen, was dieses Gerät an eigenen Terminen zeigt (bevor eine App ihre Termine leert): danach gäbe es hier keinen Eintrag mehr, an dem das Zurücknehmen hinge, und bei den anderen stünden sie weiter. Was nur ein anderes eigenes Gerät zeigt, bleibt. */
export function allesZurueck(buch: Buch): { buch: Buch; zahl: number } {
  const { termine: g, antworten: aw } = gilt(buch), termine = { ...buch.ich.termine }, gesagt = { ...buch.gesagt }; let zahl = 0;
  for (const uid of new Set([...Object.keys(termine), ...Object.keys(gesagt)])) { const t = g.get(uid); if (!t || t.weg || t.von !== buch.ich.pid || (gesagt[uid]?.weg && !termine[uid])) continue; const n = Math.max(t.n, ...[...aw.values()].filter((x) => x.uid === uid).map((x) => x.a.zu)) + 1; termine[uid] = leer({ ...t, n }); gesagt[uid] = { n, f: "", weg: 1 }; zahl++; }
  return { buch: { ...geschrieben(buch, termine, buch.ich.antworten), gesagt }, zahl };
}
/** „Ich bin doch jemand anderes“: der Zettel dieses Geräts fängt neu an, nichts bleibt unter der falschen Person stehen. Danach `eigeneSetzen` mit allen angehakten als `getippt`. */
export const personWechseln = (buch: Buch, pid: string, name: string): Buch => (pid === buch.ich.pid ? { ...buch, ich: { ...buch.ich, name: kurz(name, 60) || buch.ich.name, z: buch.ich.z + 1 } } : { ...buch, ich: { ...buch.ich, pid, name: kurz(name, 60) || "jemand", z: buch.ich.z + 1, termine: {}, antworten: {} }, gesagt: {}, offen: {} });
/** Tag, vor dem nichts mehr mitreist. Nur Kalenderrechnung, kein Entscheid zwischen zwei Fassungen. */
function grenze(heute: string) { const [j, m, t] = heute.split("-").map(Number); return new Date(Date.UTC(j, m - 1, t - TAGE_ALT)).toISOString().slice(0, 10); }

/** Auf den Termin eines anderen antworten; `wort` leer = Antwort zurücknehmen geht nicht, man ändert sie. */
export function antwortGeben(buch: Buch, uid: string, wort: Antwort["wort"], satz = ""): Buch {
  const { termine, antworten } = gilt(buch), t = termine.get(uid); if (!t || t.weg || t.von === buch.ich.pid) return buch;
  const bisher = antworten.get(schluessel(uid, buch.ich.pid))?.a, s = kurz(satz, SATZ); if (bisher && bisher.zu === t.n && bisher.wort === wort && (bisher.satz || "") === s) return buch;
  return geschrieben(buch, buch.ich.termine, { ...buch.ich.antworten, [uid]: { zu: t.n, m: (bisher?.m || 0) + 1, wort, ...(s ? { satz: s } : {}) } });
}

/** Alle Termine der Gruppe, die gerade gelten, mit den Antworten. Vergangene fallen nach dreißig Tagen heraus. `hier`: Kennungen der eigenen Einträge; führen zwei Menschen dieselbe Akte, stünde derselbe Termin sonst zweimal da. */
export function familientermine(buch: Buch, heute: string, hier: ReadonlySet<string> = new Set()): Familientermin[] {
  const { termine, antworten } = gilt(buch), nennen = namen(buch), alt = grenze(heute), l: Familientermin[] = [];
  for (const [uid, termin] of termine) { if (termin.weg || (termin.von !== buch.ich.pid && hier.has(uid)) || (termin.bisTag || termin.tag) < alt) continue; l.push({ uid, termin, von: nennen(termin.von), meiner: termin.von === buch.ich.pid, antworten: {} }); }
  const je = new Map(l.map((x) => [x.uid, x])); for (const { pid, uid, a } of antworten.values()) { const x = je.get(uid); if (x && pid !== x.termin.von) x.antworten[pid] = { ...a, name: nennen(pid), gilt: a.zu === x.termin.n }; }
  return l.sort((a, b) => (a.termin.tag + (a.termin.zeit || "")).localeCompare(b.termin.tag + (b.termin.zeit || "")) || a.uid.localeCompare(b.uid));
}
/** Der Name zu einer Person: der eigene von hier, sonst der vom Zettel, der am häufigsten geschrieben wurde. */
function namen(buch: Buch) { const m = new Map<string, Zettel>(); for (const z of Object.values(buch.andere)) { const da = m.get(z.pid); if (!da || z.z > da.z || (z.z === da.z && z.geraet < da.geraet)) m.set(z.pid, z); } m.set(buch.ich.pid, buch.ich); return (pid: string) => m.get(pid)?.name || "jemand"; }
/** Wer mitliest, ohne einen selbst: am Haken steht „Familie (Anna, Bert)“. Beim ersten Mal stehen dieselben Namen unter „Wer bist du?“. */
export const gruppe = (buch: Buch): Array<{ pid: string; name: string }> => { const nennen = namen(buch); return [...new Set(Object.values(buch.andere).map((z) => z.pid))].filter((p) => p !== buch.ich.pid).map((pid) => ({ pid, name: nennen(pid) })).sort((a, b) => a.name.localeCompare(b.name) || (a.pid < b.pid ? -1 : 1)); };

/** Zwei Gruppen zugleich begonnen (ohne Netz, auf zwei Geräten): es gilt die mit dem kleineren Fach, auf jedem Gerät dieselbe. Umziehen heißt nur: den eigenen Zettel dort hinlegen und im alten Fach den Weg zur geltenden hinterlassen, für alle, die per QR-Code nur die alte kennen. */
export const geltendeGruppe = <T extends { fach: string }>(a: T | null, b: T | null): T | null => (!a || !b ? a || b : b.fach < a.fach ? b : a);
