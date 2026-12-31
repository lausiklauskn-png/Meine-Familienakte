/** Stufe A (Plan 08.11.2026): Zusammenführen zweier Akten-Stände. Reine Rechnung ohne Dateizugriff, für alle Wege gleich
 *  (Sicherung einlesen, gemeinsame Festplatte, WLAN, Paket).
 *
 *  Regeln (Klaus 08.11.):
 *  - Ein Eintrag ist derselbe, wenn die Kennung gleich ist. Einträge mit laufender Nummer (PER-000001 …) gelten nur dann als
 *    derselbe, wenn auch die Anlagezeit gleich ist; sonst bekommt der hinzukommende die nächste freie Nummer, Verweise wandern mit.
 *  - Dokumente mit gleicher Prüfsumme sind dieselbe Datei, auch unter anderer Kennung (zweimal abgelegt).
 *  - Mit gemerktem Stand vom letzten Abgleich: nur eine Seite geändert → still übernehmen; beide geändert → fragen.
 *    Ohne gemerkten Stand ist jeder Unterschied eine Frage; vorgeschlagen ist die jüngere Änderung.
 *  - Nichts wird über den Abgleich gelöscht. Was nur hier liegt, bleibt; was nur dort liegt, kommt dazu.
 *  - Die Uhrzeit entscheidet nie, sie wird nur angezeigt und für den Vorschlag genutzt.
 *  - Gerätelokale Felder eines Dokuments (wo die Datei auf DIESEM Gerät liegt) zählen nicht als Unterschied und bleiben beim
 *    Übernehmen der anderen Fassung erhalten (Stufe C: zwei Geräte legen dieselbe Datei an verschiedenen Pfaden ab). */

/** Felder, die je Gerät verschieden sein dürfen, ohne dass der Eintrag als geändert gilt. */
import { originalMitOrt, originalOhneOrt } from "./original-fassung.ts";
import { mitNummern, ohneNummern } from "./kalender-nummern.ts";
import { termineEntdoppeln } from "./kalender-doppelte.ts";
import { doppelteKennungenTrennen, uidVon, zaehlerNachziehen } from "./kennungen.ts";
import { aktenBereicheZusammenfuehren, type AktenBereiche } from "./akten-bereiche.ts";
import { haushaltsbuecherVereinen, istHaushaltsbuch, portemonnaieUmschreiben } from "./portemonnaie-saetze.ts";

export const LOKALE_DOKUMENTFELDER = ["storedPath", "relativePath", "storageType", "oneDrivePath", "storageLocations", "proScanOriginals", "scanOriginalsPath", "proBezug", "proUebergabe", "gegengelesen"] as const;
export function ohneLokaleFelder(bereich: Bereich, x: Item): Item {
  if (bereich === "records") x = ohneNummern(x); if (bereich !== "documents") { if (x.ursprung === undefined) return x; const { ursprung: _u, ...rest } = x; void _u; return rest as Item; } // die feste Kennung (lib/kennungen.ts) ist kein Unterschied
  const o: Item = { ...x }; delete o.ursprung; for (const f of LOKALE_DOKUMENTFELDER) delete o[f]; if (o.original) o.original = originalOhneOrt(o.original); return o;
}
/** Übernimmt `dort`, behält aber die gerätelokalen Felder von `hier`. */
export function mitLokalenFeldern(bereich: Bereich, dort: Item, hier: Item | undefined): Item {
  if (!hier) return dort; if (bereich === "records") dort = mitNummern(dort, hier); if (bereich !== "documents") { if (hier.ursprung === undefined && dort.ursprung === undefined) return dort; const o: Item = { ...dort }; if (hier.ursprung !== undefined) o.ursprung = hier.ursprung; else delete o.ursprung; return o; }
  const o: Item = { ...dort }; if (hier.ursprung !== undefined) o.ursprung = hier.ursprung; else delete o.ursprung; for (const f of LOKALE_DOKUMENTFELDER) { if (hier[f] !== undefined) o[f] = hier[f]; else delete o[f]; } if (o.original) o.original = originalMitOrt(o.original, hier.original); return o;
}

export type Bereich = "documents" | "records" | "relations" | "memoryDrafts" | "linkDecisions";
export const BEREICHE: Bereich[] = ["documents", "records", "relations", "memoryDrafts", "linkDecisions"];
export type Item = { id: string } & Record<string, unknown>;
export type Akte = { [B in Bereich]: Item[] } & { sequences?: Record<string, number>; auditLog?: Item[];
  /** Eigene Lebensbereiche und Unterpunkte (S1, 07.12.2026): reisen mit; beim Zusammenführen wird nur ergänzt. */
  aktenBereiche?: AktenBereiche };
/** Fingerabdruck je Eintrag beim letzten Abgleich mit diesem Partner, Schlüssel `bereich:id`. */
export type Basis = Record<string, string>;
export type Seite = "hier" | "dort";

export type Konflikt = {
  schluessel: string; bereich: Bereich; id: string; titel: string;
  hier: Item; dort: Item; hierZeit: string | null; dortZeit: string | null;
  /** Vorschlag: die jüngere Änderung; bei gleicher oder fehlender Zeit „hier“ (nichts ändert sich still). */
  vorschlag: Seite;
};
export type Zeile = { art: "neu" | "übernommen" | "gleich-datei" | "neu-nummeriert"; bereich: Bereich; titel: string };
export type AbgleichPlan = {
  hier: Akte; dort: Akte;
  /** dort, nachdem kollidierende Nummern umbenannt und doppelte Dateien auf die vorhandene Kennung gelegt wurden */
  dortAngepasst: Akte;
  umbenannt: Record<string, string>;
  liste: Zeile[];
  konflikte: Konflikt[];
  /** hierGeaendert: eigene Änderungen seit dem gemerkten Stand (neu oder geändert), die zur anderen Seite gehen. */
  zaehlung: { neu: number; uebernommen: number; konflikte: number; gleich: number; nurHier: number; hierGeaendert: number };
};

/** Feste Reihenfolge der Schlüssel, damit gleicher Inhalt den gleichen Fingerabdruck gibt. */
export function stabil(wert: unknown): string {
  if (wert === null || typeof wert !== "object") return JSON.stringify(wert) ?? "null";
  if (Array.isArray(wert)) return `[${wert.map(stabil).join(",")}]`;
  const o = wert as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stabil(o[k])}`).join(",")}}`;
}
/** FNV-1a über den stabilen Text, zweimal mit verschiedenem Anfang (64 Bit als Hex). Reicht zum Wiedererkennen, ist kein Schutz. */
export function fingerabdruck(wert: unknown): string {
  const text = stabil(wert);
  const lauf = (start: number) => { let h = start >>> 0; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
  return lauf(2166136261) + lauf(0x811c9dc5 ^ 0x5bd1e995);
}
export const schluessel = (bereich: Bereich, id: string) => `${bereich}:${id}`;
/** Stand nach einem Abgleich, zum Merken je Partner. */
export function basisAus(akte: Akte): Basis {
  const b: Basis = {};
  for (const bereich of BEREICHE) for (const x of akte[bereich] || []) b[schluessel(bereich, x.id)] = fingerabdruck(ohneLokaleFelder(bereich, x));
  return b;
}
const fa = (bereich: Bereich, x: Item) => fingerabdruck(ohneLokaleFelder(bereich, x));
/** Ist das noch der gemerkte Stand? Vor 2.28.157 zählten die Nummern des Gerätekalenders mit; ein so gemerkter Stand gilt weiter. */
const istStand = (alt: string | undefined, bereich: Bereich, x: Item) => { if (!alt) return false; if (alt === fa(bereich, x)) return true; if (bereich !== "records" || ohneNummern(x) === x) return false; const { ursprung: _u, ...rest } = x; void _u; return alt === fingerabdruck(rest); };

const NUMMER = /^([A-Z]{2,5})-(\d{6})$/;
export const zeitVon = (x: Item) => (typeof x.updatedAt === "string" && x.updatedAt) || (typeof x.createdAt === "string" && x.createdAt) || (typeof x.addedAt === "string" && x.addedAt) || null;
export function titelVon(bereich: Bereich, x: Item): string {
  if (bereich === "documents") return `Dokument: ${String(x.titel || x.originalName || x.id)}`;
  if (bereich === "relations") return "Verknüpfung";
  if (bereich === "memoryDrafts") return `Memory-Entwurf: ${String(x.originalText || x.id).slice(0, 60)}`;
  if (bereich === "linkDecisions") return "Verknüpfungs-Entscheidung";
  const d = (x.data || {}) as Record<string, unknown>;
  const name = [d.title, d.name, d.fullName, d.displayName, d.label, d.text].find((v) => typeof v === "string" && v.trim()) as string | undefined;
  return `${String(x.recordType || "Eintrag")}: ${(name || x.id).slice(0, 80)}`;
}

/** Ersetzt in allen Zeichenketten eines Werts genau gleiche Kennungen (keine Teilwörter). */
export function kennungenErsetzen<T>(wert: T, tabelle: Record<string, string>): T {
  if (typeof wert === "string") return (tabelle[wert] ?? wert) as T;
  if (Array.isArray(wert)) return wert.map((v) => kennungenErsetzen(v, tabelle)) as T;
  if (wert && typeof wert === "object") { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(wert)) o[k] = kennungenErsetzen(v, tabelle); return o as T; }
  return wert;
}

function naechsteNummer(praefix: string, belegt: Set<string>, seq: Record<string, number>) {
  let n = seq[praefix] || 0, id = "";
  do { n++; id = `${praefix}-${String(n).padStart(6, "0")}`; } while (belegt.has(id));
  seq[praefix] = n; belegt.add(id); return id;
}

/** 2.28.147: Verknüpfungen zu Personen, die HIER durch eine andere Person ersetzt wurden (Protokoll `ersetzt`, ohne Zurückgenommenes): ein älterer Stand bringt sie
 *  nicht zusätzlich zurück. Vor 2.28.147 stand nur der Name im Protokoll („Person „A“ → „B““) – dann zählt die Verknüpfung, die davor entstand und auf A zeigt. */
export function ersetzteBezuege(hier: Akte, dort: Akte): Set<string> {
  const weg = new Set<string>(); if ((globalThis as { __personErsetztAlt?: boolean }).__personErsetztAlt) return weg;
  const log = (hier.auditLog || []) as Array<Item & { zurueckIds?: string[]; ersetzt?: string[]; recordId?: string; action?: string; details?: string; at?: string }>, zurueck = new Set(log.flatMap((e) => e.zurueckIds || [])), da = new Set(hier.relations.map((r) => r.id));
  const name = new Map(dort.records.filter((r) => r.recordType === "person").map((r) => { const d = (r.data || {}) as Record<string, unknown>; return [r.id, String(d.displayName || d.name || "").trim()]; }));
  for (const e of log) {
    if (zurueck.has(e.id)) continue;
    if (Array.isArray(e.ersetzt)) { for (const id of e.ersetzt) if (!da.has(id)) weg.add(id); continue; }
    const alt = e.action === "Person geändert" && e.recordId ? /^Person „(.+?)“ → „/.exec(e.details || "")?.[1] : null; if (!alt || alt === "–") continue;
    for (const r of dort.relations) if (r.fromType === "document" && r.fromId === e.recordId && r.toType === "person" && !da.has(r.id) && name.get(String(r.toId)) === alt && String(r.createdAt || "") < String(e.at || "")) weg.add(r.id);
  }
  return weg;
}

type Doc = Item & { checksum?: string; ausDatei?: Record<string, unknown> | null };
/** Ein Eintrag, der nur aus der Datei entstand (`ausDatei`), und der wirkliche Eintrag derselben Datei: der wirkliche gilt, mit seiner Kennung. Was inzwischen von Hand geändert wurde, bleibt:
 *  Titel laut Protokoll, Bereich, Tag, Notiz und Stand, wo sie vom damals Eingetragenen abweichen, Steuer und Ausfüllen, sowie eine hier bearbeitete Datei samt Original. Was nur hier steht (z. B. gelesener Text), kommt dazu. */
export function wirklicherEintrag(nur: Doc, echt: Doc, log: Item[]): Item {
  const damals = nur.ausDatei!, hand = new Set(log.filter((e) => e.recordId === nur.id).map((e) => String(e.action))), o: Item = { ...echt };
  for (const [k, v] of Object.entries(nur)) if (k !== "id" && k !== "ausDatei" && v !== null && v !== undefined && (o[k] === null || o[k] === undefined) && !(k === "notes" && v === damals.notes)) o[k] = v;
  if (hand.has("Titel geändert") && nur.titel) o.titel = nur.titel;
  if (hand.has("Bereich geändert") || nur.category !== damals.category) o.category = nur.category;
  for (const k of ["documentDate", "status"] as const) if (nur[k] !== damals[k]) o[k] = nur[k];
  const auto = String(damals.notes || ""), notiz = String(nur.notes || "").replace(auto, "").trim(); if (nur.notes !== damals.notes && notiz && !String(echt.notes || "").includes(notiz)) o.notes = [echt.notes, notiz].filter(Boolean).join("\n");
  for (const k of ["steuer", "ausfuellen"] as const) if (nur[k] !== undefined && nur[k] !== null) o[k] = nur[k];
  if (nur.original && nur.checksum !== echt.checksum) for (const k of ["checksum", "sizeBytes", "originalName", "mimeType", "original", "seitenFolge", "pdfRueckgabe", "textAuszug", "volltext"]) { if (nur[k] === undefined) delete o[k]; else o[k] = nur[k]; }
  // Jünger als der wirkliche Eintrag ist er nur, wenn hier etwas von Hand geändert wurde – sonst gälte ein alter Stand als neu
  const gleich = (["titel", "category", "documentDate", "status", "notes", "steuer", "ausfuellen", "checksum"] as const).every((k) => stabil(o[k] ?? null) === stabil(echt[k] ?? null)), zeit = gleich ? echt.updatedAt : [nur.updatedAt, echt.updatedAt].filter((x): x is string => typeof x === "string").sort().pop();
  if (zeit) o.updatedAt = zeit; else delete o.updatedAt; delete o.ausDatei; return o;
}
/** Vor jedem Zusammenführen: Einträge nur aus der Datei gehen im wirklichen Eintrag auf, samt allem, was auf sie zeigt (Prüfung 29.12.2026: sonst verwarf das Einlesen die wirklichen Einträge, 12 von 20 ohne Titel). */
function nurAusDateiAufloesen(hier: Akte, dort: Akte): { hier: Akte; dort: Akte; n: number } {
  const seite = (nur: Akte, echt: Akte) => {
    const ids = new Map(echt.documents.map((d) => [d.id, d as Doc])), summe = new Map(echt.documents.filter((d) => !(d as Doc).ausDatei).flatMap((d) => [d.checksum, d.bereinigtVon, (d.original as { checksum?: string } | null | undefined)?.checksum].filter((s): s is string => typeof s === "string" && !!s).map((s) => [s, d as Doc] as const)));
    const tabelle: Record<string, string> = {}, neu = new Map<string, Item>(), vergeben = new Set<string>(), eigene = new Set(nur.documents.map((d) => d.id));
    for (const d of nur.documents as Doc[]) { if (!d.ausDatei) continue; const o = (d.original as { checksum?: string } | null | undefined)?.checksum;
      const e = [ids.get(d.id), typeof d.checksum === "string" ? summe.get(d.checksum) : undefined, o ? summe.get(o) : undefined].find((x) => x && !x.ausDatei); if (!e || vergeben.has(e.id) || (e.id !== d.id && eigene.has(e.id))) continue;
      vergeben.add(e.id); neu.set(d.id, wirklicherEintrag(d, e, nur.auditLog || [])); if (e.id !== d.id) tabelle[d.id] = e.id; }
    return { tabelle, neu };
  };
  let n = 0;
  const anwenden = (nur: Akte, echt: Akte): [Akte, Akte] => {
    const { tabelle, neu } = seite(nur, echt); if (!neu.size) return [nur, echt]; n += neu.size;
    const ersetzt = nur.documents.map((d) => mitLokalenFeldern("documents", neu.get(d.id) || d, d)), rest = Object.keys(tabelle).length ? kennungenErsetzen({ ...nur, documents: [] }, tabelle) : nur, nachId = new Map([...neu.values()].map((d) => [d.id, d]));
    return [{ ...rest, documents: ersetzt }, { ...echt, documents: echt.documents.map((d) => { const m = nachId.get(d.id); return m ? mitLokalenFeldern("documents", m, d) : d; }) }];
  };
  [hier, dort] = anwenden(hier, dort); [dort, hier] = anwenden(dort, hier); return { hier, dort, n };
}

/** Plant das Zusammenführen von `dort` in `hier`. Schreibt nichts. */
export function abgleichPlanen(hier: Akte, dort: Akte, basis: Basis | null = null): AbgleichPlan {
  const umbenannt: Record<string, string> = {}, liste: Zeile[] = [], echt = (globalThis as { __ausDateiAlt?: boolean }).__ausDateiAlt ? { hier, dort, n: 0 } : nurAusDateiAufloesen(hier, dort); ({ hier, dort } = echt); // Schalter: Gegenprobe
  if (echt.n) liste.push({ art: "übernommen", bereich: "documents", titel: `${echt.n} ${echt.n === 1 ? "Eintrag" : "Einträge"} aus Dateien vervollständigt` });
  // 1. Dokumente: gleiche Prüfsumme unter anderer Kennung = dieselbe Datei.
  const hierDoc = new Map(hier.documents.map((d) => [d.id, d]));
  // 2.28.136: dieselbe Datei auch, wenn eine Seite sie beim Ablegen bereinigt hat (`bereinigtVon` = Prüfsumme davor).
  const summen = (d: Akte["documents"][number]) => [d.checksum, d.bereinigtVon].filter((s): s is string => typeof s === "string" && !!s);
  const nachSumme = new Map(hier.documents.flatMap((d) => summen(d).map((s) => [s, d] as const)));
  for (const d of dort.documents) {
    if (hierDoc.has(d.id) || typeof d.checksum !== "string" || !d.checksum) continue;
    const gleich = summen(d).map((s) => nachSumme.get(s)).find(Boolean);
    if (gleich) { umbenannt[d.id] = gleich.id; liste.push({ art: "gleich-datei", bereich: "documents", titel: titelVon("documents", d) }); }
  }
  // 2. Einträge mit laufender Nummer: gleiche Nummer, andere Anlagezeit → neue Nummer für den hinzukommenden.
  const belegt = new Set<string>([...hier.records, ...dort.records].map((r) => r.id));
  const seq: Record<string, number> = {};
  for (const r of [...hier.records, ...dort.records]) { const m = NUMMER.exec(r.id); if (m) seq[m[1]] = Math.max(seq[m[1]] || 0, Number(m[2])); }
  const hierRec = new Map(hier.records.map((r) => [r.id, r]));
  // Früher umbenannte Einträge findet ein späterer Abgleich an Art und Anlagezeit wieder.
  // 2.28.154: Beim Einlesen eines Kalenders bekommen viele Termine dieselbe Anlagezeit. Dann entscheidet der Inhalt, sonst zeigte „früher umbenannt“ auf einen falschen Termin und einer ging verloren.
  const anlageArt = (r: Item) => `${String(r.recordType)}|${String(r.createdAt)}`, gruppe = (l: Item[]) => { const m = new Map<string, Item[]>(); for (const r of l) if (typeof r.createdAt === "string") m.set(anlageArt(r), [...(m.get(anlageArt(r)) || []), r]); return m; }, hierGruppe = gruppe(hier.records), dortGruppe = gruppe(dort.records), vergebenHier = new Set<string>();
  const frueherVon = (r: Item): Item | undefined => { const k = anlageArt(r), h = hierGruppe.get(k) || [], d = dortGruppe.get(k) || []; if (h.length === 1 && d.length === 1) return h[0]; const frei = h.filter((x) => !vergebenHier.has(x.id) && !d.some((y) => y.id === x.id)), f = stabil(r.data ?? null), ohneNr = (s: string) => s.replace(/[A-Z]{0,7}-\d{6}/g, "#");
    // Die feste Kennung zuerst; danach der Inhalt, zuletzt der Inhalt ohne Nummern (beim Umnummerieren wandern auch die Verweise im Eintrag mit, z. B. das Konto einer Buchung). Sonst stünde dieselbe Buchung nach dem zweiten Einlesen doppelt da.
    if ((globalThis as { __frueherAlt?: boolean }).__frueherAlt) return frei.find((x) => stabil(x.data ?? null) === f); // Schalter: Gegenprobe
    return frei.find((x) => uidVon("records", x) === uidVon("records", r)) || frei.find((x) => stabil(x.data ?? null) === f) || frei.find((x) => ohneNr(stabil(x.data ?? null)) === ohneNr(f)); };
  for (const r of dort.records) {
    const da = hierRec.get(r.id), m = NUMMER.exec(r.id);
    if (!m || (da && da.createdAt === r.createdAt)) continue;
    const frueher = typeof r.createdAt === "string" ? frueherVon(r) : undefined;
    if (frueher && frueher.id !== r.id) { vergebenHier.add(frueher.id); umbenannt[r.id] = frueher.id; continue; }
    if (!da) continue;
    umbenannt[r.id] = naechsteNummer(m[1], belegt, seq);
    liste.push({ art: "neu-nummeriert", bereich: "records", titel: titelVon("records", r) });
  }
  // Doppelte Dateien fallen weg, umbenannte Einträge tragen ihre neue Nummer; Verweise überall mitgeführt.
  const doppelt = new Set(Object.keys(umbenannt).filter((alt) => dort.documents.some((d) => d.id === alt)));
  const dortAngepasst = kennungenErsetzen({ ...dort, documents: dort.documents.filter((d) => !doppelt.has(d.id)) }, umbenannt) as Akte;
  { const altRec = dort.records; dortAngepasst.records = dortAngepasst.records.map((r, i) => portemonnaieUmschreiben(altRec[i] as Item & { data?: unknown }, r as Item & { data?: unknown }, umbenannt)); } // 2.28.149: Kontostände und Umsatz-Schlüssel des Portemonnaies
  dortAngepasst.records = dortAngepasst.records.map((r, i) => { const alt = dort.records[i]; return alt && r.id !== alt.id && !r.ursprung ? { ...r, ursprung: uidVon("records", alt) } : r; }); // 2.28.154: neu nummeriert, bleibt aber derselbe Eintrag
  const weg = ersetzteBezuege(hier, dortAngepasst); if (weg.size) dortAngepasst.relations = dortAngepasst.relations.filter((r) => !weg.has(r.id));
  for (const r of dortAngepasst.records) { const m = NUMMER.exec(r.id); if (m) seq[m[1]] = Math.max(seq[m[1]] || 0, Number(m[2])); }
  // Zähler je Art („deadline“), nicht je Präfix („FRIST“) – sonst vergab die Akte danach schon belegte Nummern (Kalender-Fehler 04.12.2026).
  dortAngepasst.sequences = zaehlerNachziehen([...hier.records, ...dortAngepasst.records], hier.sequences, dort.sequences);

  // 2.28.149: Es gibt immer nur EIN Haushaltsbuch. Hat jede Seite eins (oder dasselbe in zwei Ständen), werden sie ohne Frage vereint; verloren geht nichts.
  let buchDazu = 0; { const buch = (l: Item[]) => l.find((r) => istHaushaltsbuch(r as never)), meins = buch(hier.records), anderes = buch(dortAngepasst.records);
    if (meins && anderes) { const vereint = haushaltsbuecherVereinen(meins.data as Record<string, unknown>, anderes.data as Record<string, unknown>, String(zeitVon(anderes) || "") > String(zeitVon(meins) || "") ? "dort" : "hier", (id) => hier.documents.some((d) => d.id === id)); dortAngepasst.records = dortAngepasst.records.filter((r) => r !== anderes);
      if (stabil(vereint) !== stabil(meins.data)) { buchDazu = 1; const neuer = { ...meins, data: vereint, updatedAt: [zeitVon(meins), zeitVon(anderes)].sort().pop() || meins.updatedAt } as Item; hier = { ...hier, records: hier.records.map((r) => (r === meins ? neuer : r)) }; liste.push({ art: "übernommen", bereich: "records", titel: "Portemonnaie: Haushaltsbuch ergänzt" }); } } }

  // 3. Drei-Wege-Vergleich je Bereich.
  const konflikte: Konflikt[] = [];
  let neu = 0, uebernommen = buchDazu, gleich = 0, nurHier = 0, hierGeaendert = 0; uebernommen += echt.n;
  for (const bereich of BEREICHE) {
    const a = new Map((hier[bereich] || []).map((x) => [x.id, x])), b = new Map((dortAngepasst[bereich] || []).map((x) => [x.id, x]));
    for (const [id, y] of a) {
      if (basis) { const alt = basis[schluessel(bereich, id)]; if (!istStand(alt, bereich, y)) hierGeaendert++; }
      else { const x = b.get(id); if (!x || fa(bereich, x) !== fa(bereich, y)) hierGeaendert++; }
    }
    for (const [id, x] of b) {
      const y = a.get(id);
      if (!y) { neu++; if (bereich !== "relations" && bereich !== "linkDecisions") liste.push({ art: "neu", bereich, titel: titelVon(bereich, x) }); continue; }
      const fHier = fa(bereich, y), fDort = fa(bereich, x);
      if (fHier === fDort) { gleich++; continue; }
      const alt = basis?.[schluessel(bereich, id)];
      if (istStand(alt, bereich, x)) continue;                                // nur hier geändert → hier bleibt
      if (istStand(alt, bereich, y)) { uebernommen++; liste.push({ art: "übernommen", bereich, titel: titelVon(bereich, x) }); continue; } // nur dort geändert
      const hz = zeitVon(y), dz = zeitVon(x);
      konflikte.push({ schluessel: schluessel(bereich, id), bereich, id, titel: titelVon(bereich, y), hier: y, dort: x, hierZeit: hz, dortZeit: dz, vorschlag: hz && dz && dz > hz ? "dort" : "hier" });
    }
    for (const id of a.keys()) if (!b.has(id)) nurHier++;
  }
  const reihenfolge = { "übernommen": 0, "neu": 1, "neu-nummeriert": 2, "gleich-datei": 3 } as const;
  liste.sort((x, y) => reihenfolge[x.art] - reihenfolge[y.art] || x.titel.localeCompare(y.titel, "de"));
  return { hier, dort, dortAngepasst, umbenannt, liste, konflikte, zaehlung: { neu, uebernommen, konflikte: konflikte.length, gleich, nurHier, hierGeaendert } };
}

/** Wendet den Plan an. `wahl` je Konflikt-Schlüssel; fehlt sie, bleibt „hier“. Gibt die neue Akte und die neue Basis zurück. */
export function abgleichAnwenden(plan: AbgleichPlan, wahl: Record<string, Seite> = {}, basis: Basis | null = null) {
  const konfliktWahl = new Map(plan.konflikte.map((k) => [k.schluessel, wahl[k.schluessel] || "hier"]));
  const ergebnis = { ...plan.hier } as Akte;
  for (const bereich of BEREICHE) {
    const dort = new Map((plan.dortAngepasst[bereich] || []).map((x) => [x.id, x]));
    const liste: Item[] = [];
    for (const y of plan.hier[bereich] || []) {
      const x = dort.get(y.id); dort.delete(y.id);
      if (!x) { liste.push(y); continue; }
      const k = schluessel(bereich, y.id), w = konfliktWahl.get(k);
      if (w) { liste.push(w === "dort" ? mitLokalenFeldern(bereich, x, y) : y); continue; }
      const alt = basis?.[k];
      liste.push(istStand(alt, bereich, y) && !istStand(alt, bereich, x) ? mitLokalenFeldern(bereich, x, y) : y);
    }
    for (const x of dort.values()) liste.push(x);
    ergebnis[bereich] = liste;
  }
  // Doppelte Termine (Klaus 03.12.2026, in der Privaten Akte gefunden, in der Familienakte gleich): derselbe Termin unter anderer
  // Kennung (z. B. auf beiden Geräten aus demselben Google-Kalender geholt) kommt nicht doppelt dazu.
  const { schonHier } = termineEntdoppeln(plan.hier.records as never, ergebnis as never);
  ergebnis.sequences = plan.dortAngepasst.sequences;
  const bereiche = aktenBereicheZusammenfuehren(plan.hier.aktenBereiche, plan.dortAngepasst.aktenBereiche);
  if (bereiche) ergebnis.aktenBereiche = bereiche;
  // Nie zwei Einträge mit derselben Kennung im Ergebnis (auch nicht aus einem älteren Stand).
  doppelteKennungenTrennen(ergebnis as never);
  if (plan.hier.auditLog || plan.dortAngepasst.auditLog) {
    const ids = new Set<string>(), log: Item[] = [];
    for (const e of [...(plan.hier.auditLog || []), ...(plan.dortAngepasst.auditLog || [])]) if (!ids.has(e.id)) { ids.add(e.id); log.push(e); }
    log.sort((x, y) => String(y.at || "").localeCompare(String(x.at || "")));
    ergebnis.auditLog = log;
  }
  return { akte: ergebnis, basis: basisAus(ergebnis), schonHier };
}
