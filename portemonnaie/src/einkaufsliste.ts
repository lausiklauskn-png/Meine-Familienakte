// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/einkaufsliste.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
// Bon hakt die Einkaufsliste ab (0.9.77, Klaus 29.12.2026: „meine Einkäufe, die ich eingescannt habe, auch mit meiner Einkaufsliste abgleichen“).
//  - Das Portemonnaie kommt zur gemeinsamen Liste aus Mein Rezeptbuch dazu wie ein weiteres Gerät mit „Nur die Einkaufsliste“: vier Ziffern, Prüfzahl. Ablauf, Netz und Verschlüsselung sind der
//    unveränderte Kern des Rezeptbuchs (klone/rezeptbuch/kern/abgleich). Ab Werk aus.
//  - ⛔ Von hier aus geht nur dreierlei auf die Liste: der Haken, was jemand im Portemonnaie selbst dazuschreibt (Klaus 29.12.2026), und eine von Hand geänderte Zahl oder ein geänderter Text (Klaus 30.12.2026). `flach` gibt alles andere genau so zurück, wie es im Heft steht; die
//    Akte kann dort nichts ändern, und löschen nur mit „Rückgängig“, was sie eben selbst dazugeschrieben hat. Nichts aus dem Portemonnaie (Laden, Betrag, Bon) kommt hinein. Den Schlüssel der Rezepte nimmt sie nie an, auch wenn am anderen Gerät „Einkaufsliste und Rezepte“ gewählt wurde.
//  - Welcher Artikel welche Zeile ist, rechnet src/haushalt/liste.ts; Bestätigtes steht im Haushaltsbuch (`liste`), geht also ins Backup und auf das andere Gerät.
import { abgleich as kernAbgleich } from "../klone/rezeptbuch/kern/abgleich/abgleich.mjs";
import { liste as kernListe } from "../klone/rezeptbuch/kern/abgleich/kueche.mjs";
import { lebt, offenAus } from "../klone/rezeptbuch/kern/abgleich/gleich.mjs";
import { bund, handySetzen, serverForm, unhex } from "../klone/rezeptbuch/kern/abgleich/briefkasten.mjs";
import { preisTeilen } from "../klone/rezeptbuch/kern/modell/angebot.mjs";
import { aendern, einheitTeilen, einheitWort, kurz, mengeSetzen, mengeTeilen, teilen, unterschied, zahlLesen, zeigen } from "../klone/rezeptbuch/kern/modell/einkauf-teile.mjs";
import { zahlAus } from "../klone/rezeptbuch/kern/modell/einkauf.mjs";
import { einkaufBefehl, zeileFinden } from "../klone/rezeptbuch/kern/modell/einkauf-sprache.mjs";
import { merkOeffnen, merkZugriff } from "./merk-db.ts";
import { artikelSchluessel, type Artikel } from "./haushalt/artikel.ts";
import { lernSchluessel, listeAbgleichen, zeilenAus, type Frage, type Gelernt, type Zeile } from "./haushalt/liste.ts";

const DB = "FamilienakteEinkaufsliste1", FACH = "a", TAG = 86400000, TAGE = 14;
type Heft = Record<string, Record<string, [unknown, number, string]>>;
type Zustand = { rezepte: never[]; einkauf: { posten?: never[]; eigene?: Array<{ id: string; text: string; preis?: string }>; haken?: Record<string, boolean>; mengen?: Record<string, { m: string; v: string }> } };
/** Was dieses Gerät schon gegen die Liste gehalten hat: je Buchung die Artikel und wann; `weg` = für diesen Bon verneint; `treffer` = welche Artikel etwas abgehakt haben. */
type Merk = { fertig: Record<string, { zeit: number; k: string[] }>; weg: string[]; treffer: Record<string, string[]> };
type Buchung = { id: string; am: string; cent: number; umbuchung?: boolean; artikel?: Artikel[] };
type Lesung = { echte: Buchung[]; buch: { liste: Gelernt; namen: Record<string, string> }; heute: string };
/** Angebot aus Mein Rezeptbuch auf demselben Handy (ListeAnnehmen.java): Schlüssel der Liste und ihr Server. */
export type Angebot = { v: number; liste: string; server: string };
export type Gesprochen = { dazu: Array<{ id: string; text: string }>; schon: string[]; ab: Array<{ schluessel: string; name: string }>; nicht: Array<{ text: string; art: string }> };
export type ListenLage = { an: boolean; zuletzt: number; fehler: string; /** nur auf diesem Handy, ohne Server */ hier: boolean; geraete: string[]; offen: Offen[] };
/** Eine offene Sache: Menge und Name getrennt; `zahl` und `rest` füllen die zwei Felder beim Ändern, `text` ist der Stand, den der Mensch dabei vor sich hatte. */
export type Offen = { schluessel: string; name: string; menge: string; zahl: string; rest: string; eigen: boolean; text: string; preis: string; zeig: string; wahl: string; einheiten: Array<[string, string]> };
/** Zur Auswahl neben der Zahl, wie in Mein Rezeptbuch (Klaus 30.12.2026: „die abgekürzten, anerkannten Einheiten“): „Einzahl|Mehrzahl“. */
const EINHEITEN = ["g", "kg", "ml", "l", "Stück|Stück", "Packung|Packungen", "Dose|Dosen", "Glas|Gläser", "Flasche|Flaschen", "Becher|Becher", "Beutel|Beutel", "Bund|Bund"];
const paarZu = (einheit: string): string => (einheit && EINHEITEN.find((x) => x.split("|").some((y) => kurz(y).toLowerCase() === kurz(einheit).toLowerCase()))) || einheit;
/** Was gewählt ist, als Wort. Nicht angefasst: wie es dasteht, nur Einzahl und Mehrzahl folgen der Zahl. */
const einheitNeu = (alt: string, altZahl: string, zahl: string, wahl?: string): string => (wahl === undefined || (wahl === paarZu(alt) && (!wahl.includes("|") || zahl === altZahl)) ? alt : einheitWort(wahl, zahl || "1"));
const eigenTeile = (text: string) => { const t = teilen(text); return { zahl: t.zahl, ...(t.zahl ? einheitTeilen(t.name) : { einheit: "", name: t.name }) }; };
const mitEinheit = (zahl: string, einheit: string) => { const wahl = paarZu(einheit); return { wahl, einheiten: /\+/.test(zahl) ? [] : ["", ...(wahl && !EINHEITEN.includes(wahl) ? [wahl] : []), ...EINHEITEN].map((x): [string, string] => [x, x ? kurz(einheitWort(x, zahl || "1")) : "–"]) }; };

const SAETZE: Record<string, string> = { ziffern: "Bitte die vier Ziffern aus Mein Rezeptbuch eingeben.", raum: "Diese Zahl gilt nicht (mehr). Bitte in Mein Rezeptbuch eine neue holen.", abgebrochen: "Am anderen Gerät wurde abgebrochen.", unsicher: "Das hat nicht geklappt. Die Zahl muss aus Mein Rezeptbuch kommen.", netz: "Der Server ist gerade nicht zu erreichen.", gesperrt: "Zu viele Versuche. Bitte in einer Viertelstunde noch einmal.",
  fassung: "Mein Rezeptbuch hat eine neuere Fassung. Bitte beide aktualisieren.", fach: "Auf dem Server liegt diese Liste nicht mehr. Bitte hier beenden und neu verbinden.", voll: "Auf dem Server ist kein Platz mehr." };
const satz = (e: unknown) => SAETZE[String((e as { art?: string })?.art || "")] || "Das hat nicht geklappt. Bitte noch einmal.";
const leer = (): Merk => ({ fertig: {}, weg: [], treffer: {} });

export function einkaufslisteBauen(lernen: (neu: Gelernt) => Promise<unknown>, akte: string) {
  // Mein Rezeptbuch auf demselben Handy (0.9.82, Klaus 30.12.2026: „innerhalb des Handys“): der Briefkasten liegt dort im Speicher, kein Server, kein Netz. Wer dort hinein darf, prüft Android auf beiden Seiten.
  handySetzen((server: string, q: Record<string, unknown>) => (globalThis as unknown as { Capacitor: { Plugins: { PaListe: { fach: (o: unknown) => Promise<unknown> } } } }).Capacitor.Plugins.PaListe.fach({ server, ...q }));
  let db: Promise<IDBDatabase> | null = null, Z: Zustand = { rezepte: [], einkauf: {} }, merk = leer(), geladen: Promise<void> | null = null, laeuft: Promise<unknown> = Promise.resolve();
  const siegel: Record<string, string> = {}, auf = () => (db ||= merkOeffnen(`${DB}|${akte}`, FACH).catch((e) => { db = null; throw e; }));
  const hol = async <T>(k: string) => (await merkZugriff(await auf(), FACH, "readonly", (o) => o.get(k))) as T | undefined;
  const setzAlle = async (dazu: Record<string, unknown>) => { await merkZugriff(await auf(), FACH, "readwrite", (o) => { for (const [k, w] of Object.entries(dazu)) o.put(w, k); }); };
  const lager = { hol: async (k: string) => (await hol(k)) ?? null, setz: (k: string, w: unknown) => setzAlle({ [k]: w }), weg: async (k: string) => { await merkZugriff(await auf(), FACH, "readwrite", (o) => { o.delete(k); }); } };
  const laden = () => (geladen ||= (async () => { const s = await hol<{ Z: Zustand; siegel: Record<string, string> }>("stand"); if (s) { Z = s.Z; Object.assign(siegel, s.siegel); } merk = (await hol<Merk>("merk")) || leer(); })().catch((e) => { geladen = null; throw e; }));

  const raus = new Set<string>(); // nur, was hier eben selbst dazugeschrieben und mit „Rückgängig“ zurückgenommen wurde
  const nurHaken = { ...kernListe, loeschbar: /^[em]:/,
    flach(z: Zustand, heft: Heft) { const aus: Record<string, Record<string, unknown>> = {}, haken = z.einkauf.haken || {}, mengen = z.einkauf.mengen || {};
      for (const [id, d] of Object.entries(heft)) if (/^[pelzhmandw]:/.test(id) && lebt(d) && !raus.has(id)) aus[id] = id.startsWith("h:") ? {} : offenAus(d);
      for (const x of z.einkauf.eigene || []) if (!raus.has(`e:${x.id}`)) aus[`e:${x.id}`] = { ...aus[`e:${x.id}`], t: x.text, ...(x.preis ? { p: x.preis } : {}) };
      for (const [k, w] of Object.entries(mengen)) if (w?.m && !raus.has(`m:${k}`)) aus[`m:${k}`] = { ...aus[`m:${k}`], m: w.m, v: w.v };
      for (const [k, v] of Object.entries(haken)) if (v) aus[`h:${k}`] = { an: 1 }; return aus; } };
  const kern = kernAbgleich({ lager, siegel, arten: { liste: nurHaken }, sperre: `fa-einkaufsliste|${akte}`, server: (globalThis as { __paAbgleichServer?: string }).__paAbgleichServer, takt: (globalThis as { __paTakt?: number }).__paTakt,
    zustand: () => Z, setze: (z: Zustand) => { Z = z; }, schreibe: (dazu: Record<string, unknown>) => setzAlle({ ...dazu, stand: { Z, siegel: { ...siegel } } }), buchName: () => "", kopieName: (n: string) => n, gemeldet: () => {} } as never) as unknown as {
      jetzt: () => Promise<Roh>; laden: () => Promise<Roh>; lage: () => Roh; geaendert: () => void; beitreten: (z: string, n: string, f: (zahl: string) => Promise<boolean>) => Promise<Roh | null>; abbrechen: () => void; uebernehmen: (p: Angebot, n: string) => Promise<Roh>; beenden: (alle: boolean) => Promise<void> };
  type Roh = { liste: { zuletzt: number; fehler: string; hier?: boolean; geraete: Array<{ name: string; ich: boolean }> } | null };
  const zeilen = async (): Promise<Zeile[]> => { const heft = (await hol<{ heft: Heft }>("abgleich:liste"))?.heft || {}; return zeilenAus(Z.einkauf as never, (id) => { const d = heft[id] || {}; return Number((d.t || d.n)?.[1]) || 0; }); };
  const lage = async (): Promise<ListenLage> => { await laden(); const l = (await kern.laden()).liste; return l ? { an: true, zuletzt: l.zuletzt, fehler: l.fehler ? (l.hier && l.fehler === "netz" ? "Mein Rezeptbuch ist auf diesem Handy gerade nicht zu erreichen." : satz({ art: l.fehler })) : "", hier: !!l.hier, geraete: l.geraete.filter((g) => !g.ich).map((g) => g.name), offen: (await zeilen()).filter((z) => !z.ab).map(offenVon) } : { an: false, zuletzt: 0, fehler: "", hier: false, geraete: [], offen: [] }; };
  const offenVon = (z: Zeile): Offen => { const eigen = z.schluessel.startsWith("eig:"); if (!eigen) { const t = mengeTeilen(z.menge); return { schluessel: z.schluessel, name: z.name, menge: z.menge, zahl: t.zahl, rest: t.einheit, eigen, text: z.menge, preis: "", zeig: kurz(z.menge), ...mitEinheit(t.zahl, t.einheit) }; } const t = eigenTeile(z.name), v = zeigen(z.name); return { schluessel: z.schluessel, name: v.name, menge: v.menge, zahl: t.zahl, rest: t.name, eigen, text: z.name, preis: z.preis || "", zeig: kurz(v.menge), ...mitEinheit(t.zahl, t.einheit) }; };
  /** Nacheinander, auch wenn ein Bon und die Uhr zugleich kommen. */
  const reihe = <T>(tun: () => Promise<T>): Promise<T> => { const p = laeuft.then(tun, tun); laeuft = p.catch(() => {}); return p; };
  const merken = () => setzAlle({ merk });
  const verbunden = async () => { if (!(await kern.laden()).liste) throw new Error("Die Einkaufsliste ist nicht verbunden."); };
  const hinaus = async () => { kern.geaendert(); await kern.jetzt(); };
  /** Eine Sache auf die Liste schreiben, ohne sie schon hinauszuschicken. Steht sie offen da, bleibt es dabei. */
  let nummer = 0; // zwei Sachen in einem Satz: die Kennungen steigen, sonst stünden sie am anderen Gerät mal so, mal so herum
  const schreib = async (roh: string, genannt = ""): Promise<{ id: string; schon: string }> => { const g = genannt ? { text: roh, preis: genannt } : preisTeilen(roh.trim()) as { text: string; preis: string }, preis = g.preis, text = g.text.replace(/\s+/g, " ").trim().slice(0, 120); if (!text) return { id: "", schon: "" };
    const da = (await zeilen()).find((z) => !z.ab && artikelSchluessel(z.name) === artikelSchluessel(text)); if (da) return { id: "", schon: da.name };
    nummer = Math.max(Date.now(), nummer + 1); const id = `pm${nummer.toString(36)}${Math.random().toString(36).slice(2, 6)}`; Z = { ...Z, einkauf: { ...Z.einkauf, eigene: [...(Z.einkauf.eigene || []), { id, text, ...(preis ? { preis } : {}) }] } }; return { id, schon: "" }; };
  /** Haken setzen oder zurücknehmen; er steht sofort hier und geht hinaus, sobald der Server da ist. */
  const haken = async (schluessel: string[], an: boolean) => { if (!schluessel.length) return; const h = { ...(Z.einkauf.haken || {}) }; for (const k of schluessel) if (an) h[k] = true; else delete h[k]; Z = { ...Z, einkauf: { ...Z.einkauf, haken: h } }; kern.geaendert(); await kern.jetzt(); };
  const mengeAuf = async (k: string, m: string, v: string) => { const mengen = { ...(Z.einkauf.mengen || {}) }; if (m) { mengen[k] = { m, v }; raus.delete(`m:${k}`); } else { delete mengen[k]; raus.add(`m:${k}`); } Z = { ...Z, einkauf: { ...Z.einkauf, mengen } }; await hinaus(); };
  const wahl = (l: Lesung) => l.echte.filter((b) => b.cent < 0 && !b.umbuchung && b.artikel?.length && Date.parse(l.heute) - Date.parse(b.am) <= TAGE * TAG);
  const halten = (l: Lesung, z: Zeile[], jetzt: number, neue: boolean) => listeAbgleichen(wahl(l).filter((b) => neue || merk.fertig[b.id]).map((b) => { const f = merk.fertig[b.id]; return { id: b.id, am: b.am, artikel: b.artikel!, alt: f?.k || [], bis: f && b.artikel!.every((a) => f.k.includes(artikelSchluessel(a.n))) ? f.zeit : jetzt }; }), z, l.buch.liste, l.buch.namen, new Set(merk.weg));

  const vonVorn = (da: Lesung) => { Z = { rezepte: [], einkauf: {} }; for (const k of Object.keys(siegel)) delete siegel[k]; merk = leer(); raus.clear(); for (const b of wahl(da)) merk.fertig[b.id] = { zeit: 0, k: b.artikel!.map((a) => artikelSchluessel(a.n)) }; };

  return {
    lage, abbrechen: () => kern.abbrechen(),
    /** Mit den vier Ziffern aus dem Rezeptbuch dazukommen. Was schon gebucht ist, hakt nichts mehr ab: erst Bons von jetzt an. */
    verbinden: (nummer: string, name: string, frage: (zahl: string) => Promise<boolean>, da: Lesung) => reihe(async () => { await laden(); vonVorn(da);
      try { if (!(await kern.beitreten(nummer, name, frage))) return null; } catch (e) { throw new Error(satz(e)); } await merken(); return lage(); }),
    /** Ist diese Liste schon verbunden („gleich“), eine andere („andere“) oder keine („“)? Unbrauchbares fällt hier auf, bevor gefragt oder die alte Liste abgemeldet wird. */
    kennt: async (p: Angebot): Promise<"" | "gleich" | "andere"> => { if (p?.v !== 1 || !/^[0-9a-f]{64}$/.test(p.liste) || !serverForm(p.server)) throw new Error("Das hat nicht geklappt. Bitte in Mein Rezeptbuch noch einmal antippen."); await laden(); const a = await hol<{ fach: string }>("abgleich:liste"); if (!a) return ""; return a.fach === (await bund(unhex(p.liste))).fach ? "gleich" : "andere"; },
    /** Ohne Ziffern, nach dem „Ja“ hier (Klaus 29.12.2026): Mein Rezeptbuch auf demselben Handy hat die Liste direkt übergeben. Eine andere Liste wird vorher abgemeldet. */
    uebernehmen: (p: Angebot, name: string, da: Lesung) => reihe(async () => { await laden(); if ((await kern.laden()).liste) await kern.beenden(false); vonVorn(da); try { await kern.uebernehmen(p, name); } catch (e) { throw new Error(satz(e)); } await merken(); return lage(); }),
    /** Einmal nachsehen: neue Bons gegen die Liste halten. Sicheres ist danach abgehakt, der Rest kommt als Fragen zurück. */
    pruefen: (l: Lesung): Promise<{ lage: ListenLage; ab: Array<{ schluessel: string; name: string }>; fragen: Frage[] }> => reihe(async () => {
      await laden(); const r0 = (await kern.laden()).liste; if (!r0) return { lage: await lage(), ab: [], fragen: [] };
      const r = (await kern.jetzt()).liste, jetzt = Date.now(), aus = halten(l, await zeilen(), jetzt, true);
      if (aus.haken.length) { for (const h of aus.haken) merk.treffer[h.id] = [...new Set([...(merk.treffer[h.id] || []), ...h.artikel])]; await haken(aus.haken.map((h) => h.schluessel), true); }
      // Erst wenn der Server geantwortet hat, ist der Bon durch: sonst fehlte hier noch, was zu Hause gerade dazukam
      if (r && !r.fehler) { let neu = aus.haken.length > 0; const da = new Set(wahl(l).map((b) => b.id)); for (const b of wahl(l)) { const k = b.artikel!.map((a) => artikelSchluessel(a.n)), f = merk.fertig[b.id]; if (!f || k.some((x) => !f.k.includes(x))) { merk.fertig[b.id] = { zeit: jetzt, k: [...new Set([...(f?.k || []), ...k])] }; neu = true; } }
        for (const id of Object.keys(merk.fertig)) if (!da.has(id)) { delete merk.fertig[id]; neu = true; } if (neu) await merken(); }
      else if (aus.haken.length) await merken();
      return { lage: await lage(), ab: aus.haken.map((h) => ({ schluessel: h.schluessel, name: h.name })), fragen: aus.fragen }; }),
    /** Antwort auf die Fragen eines Durchgangs: `ja` wird abgehakt und gemerkt, der Rest gilt als „nicht das“ (außer die Zeile ist damit erledigt, oder es war nur zu wenig). */
    antworten: (fragen: Frage[], ja: number[]): Promise<{ schluessel: string[]; gelernt: string[] }> => reihe(async () => { await laden(); const an = new Set(ja), fertig = new Set(ja.map((i) => fragen[i].schluessel)), neu: Gelernt = {};
      fragen.forEach((f, i) => { if (an.has(i)) { if (!f.knapp) neu[lernSchluessel(f.artikel, f)] = "ja"; merk.treffer[f.id] = [...new Set([...(merk.treffer[f.id] || []), f.k])]; } else { merk.weg.push(`${f.id}|${f.k}|${f.schluessel}`); if (!f.knapp && !fertig.has(f.schluessel)) neu[lernSchluessel(f.artikel, f)] = "nein"; } });
      merk.weg = merk.weg.slice(-500); await merken(); if (Object.keys(neu).length) await lernen(neu); await haken([...fertig], true); return { schluessel: [...fertig], gelernt: Object.keys(neu) }; }),
    /** Im Portemonnaie dazugeschrieben. Steht es schon offen da, kommt es nicht noch einmal dazu (`schon`). */
    dazu: (eingabe: string): Promise<{ id: string; schon: string }> => reihe(async () => { await laden(); if (!eingabe.trim()) throw new Error("Bitte eintragen, was fehlt."); await verbunden(); const r = await schreib(eingabe); if (r.id) await hinaus(); return r; }),
    /** Gesprochen (Klaus 29.12.2026: „wenn man keinen Finger frei hat zum Tippen“): „10 Eier, Milch und Brot“ kommt dazu, „hak Milch ab“ hakt ab. Was gesagt werden kann, steht im Kern des Rezeptbuchs
     *  (einkauf-sprache.mjs); Läden und Löschen gehören ins Rezeptbuch, das steht dann in `nicht`. */
    gesprochen: (satz: string, sprache = "de"): Promise<Gesprochen> => reihe(async () => { await laden(); await verbunden(); const r: Gesprochen = { dazu: [], schon: [], ab: [], nicht: [] };
      for (const b of einkaufBefehl(satz, { sprache }) as Array<{ art: string; text?: string; name?: string; preis?: string }>) { const text = b.text || b.name || "";
        if (b.art === "dazu") { const n = await schreib(text, b.preis); if (n.id) r.dazu.push({ id: n.id, text: b.preis ? `${text} ${b.preis}` : text }); else if (n.schon) r.schon.push(n.schon); continue; }
        const z = b.art === "ab" ? zeileFinden((await zeilen()).filter((x) => !x.ab), text) as Zeile | null : null; if (z) { r.ab.push({ schluessel: z.schluessel, name: z.name }); await haken([z.schluessel], true); } else r.nicht.push({ text, art: b.art }); }
      if (r.dazu.length) await hinaus(); return r; }),
    /** Zahl und Text einer Sache ändern (Klaus 30.12.2026: „die Zahl und die Zutat getrennt … separat manuell änderbar“). `von`: was dabei dastand; nur Angefasstes gilt, sonst drehte es die Änderung eines anderen
     *  Geräts zurück. `wahl`: die Einheit aus `einheiten`. Bei einer Zutat aus einem Rezept gelten nur Zahl und Einheit; leer heißt wieder rechnen lassen. false: das ist keine Zahl. `zurueck` stellt genau diese eine Sache wieder her. */
    aendern: (schluessel: string, von: string, zahl: string, name?: string, wahl?: string): Promise<{ text: string; alt: string } | null | false> => reihe(async () => { await laden(); await verbunden(); const e = Z.einkauf;
      if (schluessel.startsWith("eig:")) { if (zahlLesen(zahl) === null) return false; const x = (e.eigene || []).find((y) => `eig:${y.id}` === schluessel), a = eigenTeile(von), eh = einheitNeu(a.einheit, a.zahl, zahl.trim(), wahl), ohne = !zahl.trim() && eh === a.einheit, n = (name ?? a.name).trim(), t = x && aendern(x.text, von, { zahl: zahl.trim() || (ohne || !eh ? "" : "1"), name: n && eh && !ohne ? `${eh} ${n}` : n }); if (!x || !t || t === x.text) return null;
        const haken = { ...(e.haken || {}) }; if (haken[schluessel] && ["mehr", "anders"].includes(unterschied(x.text, t, zahlAus))) delete haken[schluessel]; Z = { ...Z, einkauf: { ...e, haken, eigene: e.eigene!.map((y) => (y === x ? { ...y, text: t } : y)) } }; await hinaus(); return { text: t, alt: x.text }; }
      const z = (await zeilen()).find((y) => y.schluessel === schluessel), a = mengeTeilen(von), eh = einheitNeu(a.einheit, a.zahl, zahl.trim(), wahl); if (!z || (zahl.trim() === a.zahl && eh === a.einheit)) return null; const gerechnet = z.gerechnet ?? z.menge, m = mengeSetzen(gerechnet, von, zahl, eh); if (m === null) return false;
      await mengeAuf(schluessel, m, gerechnet); return { text: `${m || gerechnet} ${z.name}`, alt: z.gerechnet === undefined ? "" : z.menge }; }),
    aendernZurueck: (schluessel: string, alt: string) => reihe(async () => { await laden(); if (schluessel.startsWith("eig:")) { Z = { ...Z, einkauf: { ...Z.einkauf, eigene: (Z.einkauf.eigene || []).map((y) => (`eig:${y.id}` === schluessel ? { ...y, text: alt } : y)) } }; await hinaus(); } else { const z = (await zeilen()).find((y) => y.schluessel === schluessel); if (z) await mengeAuf(schluessel, alt, z.gerechnet ?? z.menge); } return lage(); }),
    dazuZurueck: (id: string) => reihe(async () => { await laden(); if (!/^pm/.test(id)) return lage(); raus.add(`e:${id}`); Z = { ...Z, einkauf: { ...Z.einkauf, eigene: (Z.einkauf.eigene || []).filter((x) => x.id !== id) } }; kern.geaendert(); await kern.jetzt(); return lage(); }),
    /** „Haken zurück“ */
    abhaken: (schluessel: string) => reihe(async () => { await laden(); await haken([schluessel], true); return lage(); }),
    zurueck: (schluessel: string[]) => reihe(async () => { await laden(); await haken(schluessel, false); return lage(); }),
    /** Hat dieser Artikel dieser Buchung etwas auf der Liste abgehakt? */
    getroffen: (id: string, name: string) => !!merk.treffer[id]?.includes(artikelSchluessel(name)),
    /** Nur die Akte meldet sich ab; die Liste bleibt bei allen anderen. */
    beenden: () => reihe(async () => { await laden(); await kern.beenden(false); Z = { rezepte: [], einkauf: {} }; merk = leer(); await setzAlle({ merk, stand: { Z, siegel: {} } }); return lage(); }),
  };
}
