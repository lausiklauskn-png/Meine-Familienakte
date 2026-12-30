/**
 * Briefe und Dokumente über den Server von Gerät zu Gerät (2.28.154, Klaus 30.12.2026: „Es sollen auch die Dokumente synchronisiert werden“). Reine Rechnung ohne Netz und Speicher.
 *
 * Jedes Gerät legt den Stand seiner Akte in Fächern hin (nur geänderte Fächer gehen hinaus) und dazu einen Zettel: welche Fächer gelten und welche Fassung jedes Eintrags es von den anderen
 * Geräten schon übernommen hat. Zusammengeführt wird mit lib/abgleich.ts (ergänzt nur, fragt bei echten Unterschieden). Dateien gehen nur hinaus, wenn sie einem anderen Gerät fehlen.
 *
 * Regeln: Auf dem anderen Gerät wird nie etwas gelöscht. Was hier gelöscht wurde, kommt nicht von selbst zurück. Ein Eintrag kommt erst, wenn seine Datei da ist – sonst sähe es aus, als fehle etwas.
 * Das Portemonnaie hat seinen eigenen Abgleich und bleibt hier draußen; mit gehen nur die Verknüpfungen seiner Buchungen zu den Belegen.
 */
import { abgleichAnwenden, abgleichPlanen, BEREICHE, ersetzteBezuege, fingerabdruck, ohneLokaleFelder, schluessel, type AbgleichPlan, type Akte, type Basis, type Bereich, type Konflikt, type Seite } from "./abgleich.ts";
import { istHaushaltsbuch, istPortemonnaieSatz } from "./portemonnaie-saetze.ts";

type Item = Akte["documents"][number];
export type Fachinhalt = Partial<Record<Bereich, Item[]>> & { auditLog?: Item[]; sequences?: Record<string, number>; aktenBereiche?: Akte["aktenBereiche"]; /** Buchungen dieses Geräts, auf die eine Verknüpfung zeigt: Kennung → Anlagezeit */ buchungen?: Record<string, string> };
/** Zettel eines Geräts */
export type Zettel = { v: 1; geraet: string; name: string; zeit: number; /** Fach → Prüfsumme seines Inhalts */ faecher: Record<string, string>; /** je anderem Gerät: welche Fassung jedes Eintrags hier zuletzt übernommen wurde */ kennt: Record<string, Basis>; /** Entscheidungen des Menschen: Eintrag → verworfene Fassungen */ entschieden: Record<string, string[]>; /** neue Zahl, wenn dieses Gerät auf einen älteren Stand zurückgeholt wurde: was andere sich über es gemerkt haben, gilt dann nicht mehr */ anfang?: number };
/** Was sich ein Gerät über den eigenen Stand am Ende der letzten Runde merkt: jüngster Protokolleintrag und Fassung jedes Eintrags. */
export type Spur = { protokoll: string; zeit: number; fassungen: Basis };

const DOKFAECHER = 24;
const geld = (r: Item) => istPortemonnaieSatz(r as never) || istHaushaltsbuch(r as never);
const nummer = (id: string, n: number) => parseInt(fingerabdruck(id).slice(0, 8), 16) % n;

/** Teilt die Akte in Fächer. Gleicher Inhalt gibt immer gleiche Fächer, eine Änderung berührt nur ihr Fach (und das Protokoll des Monats). */
export function faecher(akte: Akte): Record<string, Fachinhalt> {
  const aus: Record<string, Fachinhalt> = {}, in_ = (f: string) => (aus[f] ||= {}), dazu = (f: string, b: Bereich, x: Item) => { const o = in_(f); (o[b] ||= []).push(x); };
  const buch = new Map(akte.records.filter(geld).map((r) => [r.id, String(r.createdAt || "")]));
  for (const d of akte.documents) dazu(`d${nummer(d.id, DOKFAECHER)}`, "documents", ohneLokaleFelder("documents", d));
  for (const r of akte.records) if (!buch.has(r.id)) dazu(`e${nummer(r.id, 8)}`, "records", r);
  for (const r of akte.relations) { const f = `v${nummer(r.id, 8)}`; dazu(f, "relations", r); for (const id of [String(r.fromId), String(r.toId)]) if (buch.has(id)) (in_(f).buchungen ||= {})[id] = buch.get(id)!; }
  for (const b of ["memoryDrafts", "linkDecisions"] as const) for (const x of akte[b] || []) dazu("s", b, x);
  for (const e of akte.auditLog || []) { const f = `p${String(e.at || "").slice(0, 7)}`; (in_(f).auditLog ||= []).push(e); }
  in_("s").sequences = akte.sequences; if (akte.aktenBereiche) in_("s").aktenBereiche = akte.aktenBereiche;
  for (const f of Object.values(aus)) for (const b of BEREICHE) f[b]?.sort((x, y) => (x.id < y.id ? -1 : 1));
  return aus;
}
/** Setzt die Fächer eines anderen Geräts wieder zusammen. Verknüpfungen zu Buchungen nur, wenn genau diese Buchung auch hier liegt (gleiche Kennung UND Anlagezeit – Nummern vergibt jedes Gerät selbst). */
export function akteAus(l: Fachinhalt[], hier: Akte): Akte {
  const a: Akte = { documents: [], records: [], relations: [], memoryDrafts: [], linkDecisions: [], sequences: {}, auditLog: [] }, buch: Record<string, string> = {};
  for (const f of l) { for (const b of BEREICHE) a[b].push(...(f[b] || [])); a.auditLog!.push(...(f.auditLog || [])); if (f.sequences) a.sequences = f.sequences; if (f.aktenBereiche) a.aktenBereiche = f.aktenBereiche; Object.assign(buch, f.buchungen); }
  const eigene = new Map(hier.records.map((r) => [r.id, String(r.createdAt || "")]));
  a.relations = a.relations.filter((r) => [String(r.fromId), String(r.toId)].every((id) => !(id in buch) || eigene.get(id) === buch[id])); return a;
}

const fa = (b: Bereich, x: Item) => fingerabdruck(ohneLokaleFelder(b, x));
/** Fassungen, die ein Gerät gerade hat – das gilt als „übernommen“, wenn ein anderes sie eingearbeitet hat. */
export function fassungen(akte: Akte): Basis { const o: Basis = {}; for (const b of BEREICHE) for (const x of akte[b] || []) o[schluessel(b, x.id)] = fa(b, x); return o; }

export type Vorbereitet = { /** eigene Akte, ohne Verknüpfungen, die auf dem anderen Gerät ersetzt wurden */ hier: Akte; dort: Akte; basis: Basis; /** Dokumente des anderen Geräts, deren Datei noch fehlt */ warten: Item[] };
/**
 * Bereitet das Zusammenführen vor. `gemerkt` = was von diesem Gerät beim letzten Mal übernommen wurde; `zettel` = sein Zettel; `ich` = eigene Kennung;
 * `dateiDa` = die Datei mit dieser Prüfsumme liegt hier oder ist schon geholt.
 */
export function vorbereiten(hier: Akte, dort: Akte, gemerkt: Basis, zettel: Zettel, ich: string, dateiDa: (summe: string) => boolean): Vorbereitet {
  const kennt = zettel.kennt[ich] || {}, basis: Basis = {}, meine = new Map<string, string>(); for (const b of BEREICHE) for (const x of hier[b] || []) meine.set(schluessel(b, x.id), fa(b, x));
  /* „Papierkorb geleert“ nennt die Kennungen: sie bleiben weg, auch wenn ein neues Gerät sie noch hat */ const weggeworfen = new Set((hier.auditLog || []).flatMap((e) => Array.isArray(e.geloescht) ? (e.geloescht as unknown[]).map(String) : []));
  const warten: Item[] = [], fertig: Akte = { ...dort }, wartet = new Set<string>();
  for (const d of dort.documents) {
    const k = schluessel("documents", d.id), mein = hier.documents.find((y) => y.id === d.id), summe = String(d.checksum || ""), original = (d.original as { checksum?: string } | null | undefined)?.checksum;
    const brauche = [summe, ...(original ? [original] : [])].filter((s) => s && s !== mein?.checksum && s !== (mein?.original as { checksum?: string } | null | undefined)?.checksum && !hier.documents.some((y) => y.checksum === s));
    if (geloescht(k, d, "documents")) continue; if (!summe || brauche.some((s) => !dateiDa(s))) { warten.push(d); wartet.add(d.id); }
  }
  function geloescht(k: string, x: Item, b: Bereich) { return !meine.has(k) && (weggeworfen.has(x.id) || (gemerkt[k] !== undefined && gemerkt[k] === fa(b, x))); }
  for (const b of BEREICHE) fertig[b] = (dort[b] || []).filter((x) => {
    const k = schluessel(b, x.id), f = fa(b, x), m = meine.get(k);
    if (geloescht(k, x, b)) return false; // hier gelöscht, dort unverändert: kommt nicht zurück
    if (b === "documents" && wartet.has(x.id)) return false; if (b === "relations" && (wartet.has(String(x.fromId)) || wartet.has(String(x.toId)))) return false;
    if (m !== undefined && m !== f) { // verschieden: wessen Fassung baut auf der anderen auf?
      if (kennt[k] === m || zettel.entschieden[k]?.includes(m)) basis[k] = m; // das andere Gerät kannte meine Fassung schon bzw. der Mensch hat sie dort verworfen → seine gilt
      else if (gemerkt[k] !== undefined) basis[k] = gemerkt[k];
    }
    return true;
  });
  const weg = ersetzteBezuege(dort, hier), eigene = weg.size ? { ...hier, relations: hier.relations.filter((r) => !weg.has(r.id)) } : hier;
  return { hier: eigene, dort: fertig, basis, warten };
}
/** Unterschiede, die sich ohne den Menschen klären: Baut die andere Fassung auf meiner auf, gilt sie; hat sich dort nichts geändert, bleibt meine. Der Rest wird gefragt. Auch für Einträge, die beim
 *  Zusammenführen eine neue Nummer bekamen. */
export function vonSelbst(plan: AbgleichPlan, dort: Akte, gemerkt: Basis, zettel: Zettel, ich: string): { wahl: Record<string, Seite>; offen: Konflikt[] } {
  const kennt = zettel.kennt[ich] || {}, zurueck = Object.fromEntries(Object.entries(plan.umbenannt).map(([alt, neu]) => [neu, alt])), wahl: Record<string, Seite> = {}, offen: Konflikt[] = [];
  for (const k of plan.konflikte) { const m = fa(k.bereich, k.hier), altId = zurueck[k.id] || k.id, altK = schluessel(k.bereich, altId), x = (dort[k.bereich] || []).find((y) => y.id === altId);
    if (kennt[k.schluessel] === m || zettel.entschieden[k.schluessel]?.includes(m)) wahl[k.schluessel] = "dort"; else if (x && gemerkt[altK] === fa(k.bereich, x)) wahl[k.schluessel] = "hier"; else offen.push(k); }
  return { wahl, offen };
}
/** Ein ganzer Schritt: planen, von selbst klären, anwenden. `antwort` = was der Mensch entschieden hat. */
export function zusammenfuehren(v: Vorbereitet, dort: Akte, gemerkt: Basis, zettel: Zettel, ich: string, antwort: Record<string, Seite> = {}): { akte: Akte; plan: AbgleichPlan; offen: Konflikt[]; gemerkt: Basis; entschieden: Record<string, string[]>; anders: boolean } {
  const plan = abgleichPlanen(v.hier, v.dort, v.basis), s = vonSelbst(plan, dort, gemerkt, zettel, ich), wahl: Record<string, Seite> = { ...s.wahl }, entschieden: Record<string, string[]> = {}, offen: Konflikt[] = [];
  for (const k of s.offen) { const a = antwort[k.schluessel]; if (!a) { offen.push(k); continue; } wahl[k.schluessel] = a; entschieden[k.schluessel] = [fa(k.bereich, a === "hier" ? k.dort : k.hier)]; }
  const akte = abgleichAnwenden(plan, wahl, v.basis).akte, zurueck = Object.fromEntries(Object.entries(plan.umbenannt).map(([alt, neu]) => [neu, alt])), zu = new Set(offen.flatMap((k) => [k.schluessel, schluessel(k.bereich, zurueck[k.id] || k.id)]));
  return { akte, plan, offen, gemerkt: uebernommen(gemerkt, dort, v.dort, zu), entschieden, anders: JSON.stringify(fassungen(akte)) !== JSON.stringify(fassungen(v.hier)) || v.hier.relations.length !== akte.relations.length };
}
/** Nach dem Zusammenführen: was von diesem Gerät jetzt als übernommen gilt. Nicht dabei: was noch auf seine Datei wartet und worüber der Mensch noch entscheiden muss. */
export function uebernommen(gemerkt: Basis, dort: Akte, fertig: Akte, offen: ReadonlySet<string>): Basis {
  const o: Basis = {}, da = new Set(BEREICHE.flatMap((b) => (fertig[b] || []).map((x) => schluessel(b, x.id))));
  for (const b of BEREICHE) for (const x of dort[b] || []) { const k = schluessel(b, x.id); if (da.has(k) && !offen.has(k)) o[k] = fa(b, x); else if (gemerkt[k] !== undefined) o[k] = gemerkt[k]; }
  return o;
}

/**
 * Zurückgeholt (Hinweis der Geld-Sitzung 30.12.2026): Nach einer eingelesenen älteren Sicherung ist dieses Gerät älter als das, was sich alle über es gemerkt haben. Ohne diese Prüfung sähe das
 * Alte wie eine neue Änderung aus und überschriebe das Neuere, und Fehlendes sähe wie gelöscht aus. Erkannt am Protokoll: der jüngste Eintrag der letzten Runde fehlt.
 */
export const spurVon = (akte: Akte, zeit: number): Spur => ({ protokoll: (akte.auditLog || []).reduce<Item | null>((a, e) => (!a || String(e.at || "") >= String(a.at || "") ? e : a), null)?.id || "", zeit, fassungen: fassungen(akte) });
export const zurueckgeholt = (akte: Akte, spur: Spur | null | undefined) => !!spur?.protokoll && !(akte.auditLog || []).some((e) => e.id === spur.protokoll);
/** Nach dem Zurückholen: für Einträge, die hier älter sind als in der letzten Runde und seither nicht bearbeitet wurden, gilt die Fassung des anderen Geräts. Bearbeitete werden gefragt. */
export function nachZurueckholen(hier: Akte, spur: Spur, zettel: Zettel, ich: string): Zettel {
  const kennt: Basis = {}; for (const b of BEREICHE) for (const x of hier[b] || []) { const k = schluessel(b, x.id), f = fa(b, x), t = Date.parse(String(x.updatedAt || "")); if (spur.fassungen[k] !== undefined && spur.fassungen[k] !== f && !(t > spur.zeit)) kennt[k] = f; }
  return { ...zettel, kennt: { ...zettel.kennt, [ich]: kennt } };
}

/** Prüfsummen aller Dateien, die eine Akte braucht (gezeigte Fassung und aufgehobenes Original). */
export function summen(akte: Akte): Map<string, Item> { const m = new Map<string, Item>(); for (const d of akte.documents) for (const s of [d.checksum, (d.original as { checksum?: string } | null | undefined)?.checksum]) if (typeof s === "string" && s && !m.has(s)) m.set(s, d); return m; }
/** Was hinausgehen soll: Dateien, die hier liegen und mindestens einem anderen Gerät fehlen; kleine zuerst, damit schnell viele Briefe ankommen. `gelöscht` auf dem anderen Gerät = nicht noch einmal schicken. */
export function hinaus(hier: Akte, andere: Array<{ akte: Akte; zettel: Zettel }>, ich: string): string[] {
  const groesse = (d: Item) => Number(d.sizeBytes || 0), aus: Array<[string, number]> = [];
  for (const [s, d] of summen(hier)) if (andere.some((a) => !summenVon(a.akte).has(s) && (a.zettel.kennt[ich] || {})[schluessel("documents", d.id)] !== fa("documents", d))) aus.push([s, groesse(d)]);
  return aus.sort((a, b) => a[1] - b[1]).map(([s]) => s);
}
const SUMMEN = new WeakMap<Akte, Set<string>>(); const summenVon = (a: Akte) => { let s = SUMMEN.get(a); if (!s) SUMMEN.set(a, s = new Set(summen(a).keys())); return s; };
