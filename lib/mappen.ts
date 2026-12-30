/**
 * Mappen (2.28.153, Klaus 30.12.2026: „Entwurf sieht gut aus, mach die Mappe“). Jede Unterlage liegt in genau EINER Mappe: Gruppe › Gegenüber (Arbeit › Firma, Bank & Kredite › Bank,
 * Fahrzeuge › Kennzeichen …). Die Mappe wird nicht gespeichert, sondern aus dem gerechnet, was an der Unterlage schon steht (Bereich, Absender, Kennzeichen) – darum ist der Altbestand ohne
 * Umbau und ohne Frage einsortiert, und verschiedene Schreibweisen einer Firma sind eine Mappe. Nur was der Mensch anders will, steht als Angabe „Mappe: …“ in der Notiz.
 * Reine Rechnung ohne DOM und Speicher; Quelle auch für die Private Akte.
 */
import { kennzeichenImText } from "./sortierkern/erkennen.ts";
import { artAusNotiz, notizWert } from "./akte-vorbild.ts";
import { absenderAusNotiz } from "./aehnlich-in-akte.ts";
import type { AktenBaum, AktenKnoten } from "./akten-ordnung.ts";

/** Kurze Gruppen; `bereiche` sind die Lebensbereiche der Akte (family-categories), der erste gilt, wenn man etwas hierher legt. Reihenfolge = Reihenfolge auf der Seite. */
export const MAPPEN_GRUPPEN: ReadonlyArray<{ name: string; bereiche: readonly string[]; /** worum sich eine Mappe dreht */ nach: "absender" | "fahrzeug" }> = [
  { name: "Arbeit & Rente", bereiche: ["Rente, Arbeit & Sozialversicherung"], nach: "absender" },
  { name: "Bank & Kredite", bereiche: ["Finanzen & Konten"], nach: "absender" },
  { name: "Versicherungen", bereiche: ["Versicherungen"], nach: "absender" },
  { name: "Wohnung", bereiche: ["Haus & Wohnung", "Energie & Versorgung", "Garten & Grundstück"], nach: "absender" },
  { name: "Fahrzeuge", bereiche: ["Auto & Mobilität", "Motorrad"], nach: "fahrzeug" },
  { name: "Gesundheit", bereiche: ["Gesundheit & Pflege"], nach: "absender" },
  { name: "Steuern & Behörden", bereiche: ["Steuern & Behörden"], nach: "absender" },
  { name: "Verträge", bereiche: ["Verträge & Abonnements"], nach: "absender" },
  { name: "Belege", bereiche: ["Einkäufe, Rechnungen & Garantien", "Technik, Geräte & Reparaturen"], nach: "absender" },
  { name: "Familie", bereiche: ["Familie & persönliche Dokumente"], nach: "absender" },
  { name: "Vorsorge & Erbe", bereiche: ["Erbschaft, Vollmachten & Vorsorge"], nach: "absender" },
  { name: "Reisen & Freizeit", bereiche: ["Reisen & Freizeit"], nach: "absender" },
  { name: "Sonstige Briefe", bereiche: ["Korrespondenz"], nach: "absender" },
  { name: "Archiv", bereiche: ["Archiv"], nach: "absender" },
];
export const OHNE_GRUPPE = "Noch ohne Bereich", OHNE_ABSENDER = "Ohne Absender", OHNE_FAHRZEUG = "Ohne Kennzeichen", MAPPE_LABEL = "Mappe";
/** Protokoll: Mappe von Hand gewählt bzw. nach einer Korrektur bestätigt. */
export const MAPPE_HAND = "Mappe geändert";

export type MappenUnterlage = { id: string; /** Lebensbereich wie in der Bibliothek */ area: string; title: string; date: string | null; source: { notes?: string | null; textAuszug?: string | null; createdAt?: string | null; addedAt?: string | null } };
export type Mappe = { /** eindeutig: „Gruppe/kern“ */ key: string; gruppe: string; name: string; art: "firma" | "fahrzeug" | "eigen" | "ohne"; ids: string[]; unter: Array<{ name: string; ids: string[] }> };
export type MappenGruppe = { name: string; ids: string[]; mappen: Mappe[] };
export type MappenPlatz = { mappe: string; name: string; gruppe: string; /** Absender in einheitlicher Form, leer = keiner */ absender: string; /** warum die App nicht sicher ist; fehlt = sicher */ frage?: string; /** andere Mappen, die in Frage kommen (Kennungen, beste zuerst) */ auch: string[]; /** Mappe wurde von Hand gewählt */ hand?: true };
export type MappenStand = { gruppen: MappenGruppe[]; platz: Map<string, MappenPlatz>; mappe: Map<string, Mappe> };

const klein = (s: string) => s.toLocaleLowerCase("de").replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").normalize("NFD").replace(/[̀-ͯ]/g, "");
/** Rechtsformen und Wörter, die zur selben Firma gehören. */
const FORM = new Set("gmbh mbh ag kg kgaa co ohg ug se ev eg gbr gmbhco inc ltd plc nv bv sarl sa spa haftungsbeschraenkt aoer adoer vag vvag deutschland germany holding gruppe group und u der die das fuer an am im in von zu bei".split(" "));
const STELLE = new Set("kundenservice kundencenter kundenbetreuung kundendialog service servicecenter hauptverwaltung zentrale niederlassung filiale geschaeftsstelle abteilung abt team buchhaltung rechnungsstelle postfach vertrieb direktion regionaldirektion personalabteilung lohnbuchhaltung online".split(" "));
/** Wörter, die allein keine Firma benennen: „Sparkasse“ und „Sparkasse Beispielstadt“ sind nicht von selbst dasselbe. */
const GATTUNG = new Set("sparkasse kreissparkasse stadtsparkasse volksbank raiffeisenbank bank stadtwerke stadt gemeinde landkreis kreis finanzamt amtsgericht landgericht jobcenter agentur arbeitsagentur autohaus werkstatt praxis zahnarztpraxis klinik klinikum krankenhaus apotheke versicherung versicherungen krankenkasse rentenversicherung hausverwaltung rechtsanwalt rechtsanwaelte kanzlei steuerberater notar schule kita verein telekom energie dr dres med prof dipl herr frau familie".split(" "));
/** Folgt so ein Wort auf einen Firmennamen, bleibt es dieselbe Firma („Allianz“ = „Allianz Versicherung“). */
const BRANCHE = new Set("versicherung versicherungen krankenkasse energie telekom bank".split(" "));
const ALIAS: Record<string, string> = { tk: "techniker krankenkasse", techniker: "techniker krankenkasse", dkb: "deutsche kreditbank", ing: "ing diba", dak: "dak gesundheit", kkh: "kaufmaennische krankenkasse", drv: "deutsche rentenversicherung", dhl: "dhl paket", aok: "aok" };
const LEER = /^(?:unbekannt|unklar|absender unbekannt|allgemein|-|–|\?)?$/i;

/** Einheitliche Form eines Absenders: „Muster-Werke GmbH & Co. KG, Personalabteilung“ → „muster werke“. Leer, wenn nichts Brauchbares dasteht. */
export function absenderKern(roh: string | null | undefined): string {
  const t = (roh || "").trim(); if (LEER.test(t)) return "";
  const w = klein(t).replace(/\be\.\s?v\.?/g, " ev ").replace(/\be\.\s?k\.?\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  let k = w.filter((x) => !FORM.has(x) && !STELLE.has(x) && x.length > 0); if (!k.length) k = w;
  const s = k.slice(0, 6).join(" "); return ALIAS[s] || s;
}
function einTippfehler(a: string, b: string): boolean {
  if (a === b) return true; if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 9 || /\d/.test(a + b)) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++; const ra = a.slice(i), rb = b.slice(i);
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1);
}
/** Sind zwei Kerne dieselbe Firma? Gleich, ein Tippfehler der Texterkennung, oder die eine Form ist der Anfang der anderen und benennt schon für sich eine Firma. */
export function gleicherAbsender(a: string, b: string): boolean {
  if (!a || !b) return false; if (a === b || a.replace(/ /g, "") === b.replace(/ /g, "") || einTippfehler(a, b)) return true;
  const [k, l] = a.length < b.length ? [a, b] : [b, a], w = k.split(" "); if (!l.startsWith(`${k} `)) return false;
  const eigen = w.filter((x) => !GATTUNG.has(x) && x.length >= 3); return eigen.length >= 2 || (eigen.length === 1 && eigen[0].length >= 5 && w.length === 1 && !l.split(" ").slice(w.length).some((x) => GATTUNG.has(x) && !BRANCHE.has(x)));
}
const gruppeVon = (() => { const m = new Map<string, string>(); for (const g of MAPPEN_GRUPPEN) for (const b of g.bereiche) m.set(b, g.name); return (area: string, eigene: readonly string[]) => m.get(area) || eigene.find((e) => klein(e) === klein(area)) || OHNE_GRUPPE; })();
/** Lebensbereich, den eine Unterlage in dieser Gruppe bekommt: ihr bisheriger, wenn er dazugehört, sonst der erste. */
export function bereichFuerGruppe(gruppe: string, bisher: string): string | null { const g = MAPPEN_GRUPPEN.find((x) => x.name === gruppe); return g ? g.bereiche.includes(bisher) ? bisher : g.bereiche[0] : gruppe === OHNE_GRUPPE ? null : gruppe; }
/** Unterordner in einer Mappe: bei der Bank nach dem, worum es geht, sonst nach der Art. */
export function unterordner(gruppe: string, art: string | null, titel = ""): string {
  const t = klein(`${art || ""} ${titel}`);
  if (gruppe === "Bank & Kredite") { if (/darlehen|kredit(?!karte)|ratenplan|tilgung|finanzierung/.test(t)) return "Darlehen & Kredite"; if (/kreditkarte/.test(t)) return "Kreditkarte"; if (/depot|wertpapier|fonds/.test(t)) return "Depot"; if (/konto/.test(t)) return "Konto"; }
  return art?.trim() || "Sonstiges";
}
export const absenderVon = (notes: string | null | undefined) => notizWert(notes, "Absender") || absenderAusNotiz(notes) || "";
/** Klingt nach Auto: dann stehen die Fahrzeuge unter den Vorschlägen (nur Vorschlag, nie Zuordnung). */
const NACH_FAHRZEUG = /\b(?:autohaus|auto|kfz|reifen\w*|inspektion|werkstatt|tuev|dekra|hauptuntersuchung|zulassung\w*)\b/;
const kennungKfz = (s: string) => s.toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g, "");

/**
 * Alle Unterlagen in ihre Mappen. `fahrzeuge` = Kennzeichen, die in der Akte als Fahrzeug stehen. Einmal je Bestand rechnen (600 Unterlagen: wenige Millisekunden je Hundert).
 */
export function mappenRechnen(items: readonly MappenUnterlage[], o: { eigene?: readonly string[]; fahrzeuge?: readonly string[] } = {}): MappenStand {
  const eigene = o.eigene || [], bekannt = new Map((o.fahrzeuge || []).map((k) => [kennungKfz(k), k]));
  type Zeile = { i: MappenUnterlage; gruppe: string; roh: string; kern: string; hand: string; kfz: string[] };
  const zeilen: Zeile[] = items.map((i) => { const notes = i.source.notes, gruppe = gruppeVon(i.area, eigene), roh = absenderVon(notes).trim(), fahrzeug = MAPPEN_GRUPPEN.find((g) => g.name === gruppe)?.nach === "fahrzeug";
    const kopf = `${i.title}\n${notes || ""}\n${(i.source.textAuszug || "").slice(0, 6000)}`, kfz = [...new Set([...[...bekannt].filter(([k]) => kennungKfz(kopf).includes(k)).map(([, n]) => n), ...(fahrzeug ? kennzeichenImText(kopf, { streng: true }).map((k) => bekannt.get(kennungKfz(k)) || k) : [])])];
    return { i, gruppe, roh, kern: absenderKern(roh), hand: notizWert(notes, MAPPE_LABEL) || "", kfz }; });
  // Schreibweisen: die häufigste Form führt, seltenere schließen sich an – über alle Gruppen dieselbe
  const zahl = new Map<string, number>(); for (const z of zeilen) if (z.kern) zahl.set(z.kern, (zahl.get(z.kern) || 0) + 1);
  const fuehrt = new Map<string, string>(), koepfe: string[] = [];
  for (const [k] of [...zahl].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length || a[0].localeCompare(b[0]))) { const treffer = koepfe.filter((x) => gleicherAbsender(x, k)); if (treffer.length === 1 || treffer.includes(k)) fuehrt.set(k, treffer[0]); else { fuehrt.set(k, k); koepfe.push(k); } }
  for (const z of zeilen) z.kern = fuehrt.get(z.kern) || "";
  const namen = new Map<string, Map<string, number>>(); for (const z of zeilen) if (z.kern) { const m = namen.get(z.kern) || new Map<string, number>(); m.set(z.roh, (m.get(z.roh) || 0) + 1); namen.set(z.kern, m); }
  const firmenName = (k: string) => [...namen.get(k)!].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length || a[0].localeCompare(b[0], "de"))[0][0];
  // was der Mensch für einen Absender gewählt hat, gilt auch für neue Briefe, wenn er es an mindestens zwei so bestätigt hat und nirgends anders
  const worum = (z: Zeile) => z.gruppe === "Fahrzeuge" ? z.kfz.length === 1 ? `${z.gruppe}|k:${kennungKfz(z.kfz[0])}` : "" : z.kern && `${z.gruppe}|${z.kern}`;
  const gewaehlt = new Map<string, Map<string, number>>(); for (const z of zeilen) if (z.hand && worum(z)) { const m = gewaehlt.get(worum(z)) || new Map<string, number>(); m.set(z.hand, (m.get(z.hand) || 0) + 1); gewaehlt.set(worum(z), m); }
  const gelernt = (z: Zeile) => { const m = worum(z) ? gewaehlt.get(worum(z)) : undefined; return m && m.size === 1 && [...m.values()][0] >= 2 ? [...m.keys()][0] : ""; };
  const mappe = new Map<string, Mappe>(), platz = new Map<string, MappenPlatz>(), kfzMappen = new Set(zeilen.flatMap((z) => z.gruppe === "Fahrzeuge" ? z.kfz : []));
  const legen = (z: Zeile, name: string, art: Mappe["art"], kennung: string): string => { const key = `${z.gruppe}/${kennung}`; let m = mappe.get(key); if (!m) mappe.set(key, m = { key, gruppe: z.gruppe, name, art, ids: [], unter: [] }); m.ids.push(z.i.id); return key; };
  for (const z of zeilen) {
    const fahrzeug = z.gruppe === "Fahrzeuge", p: MappenPlatz = { mappe: "", name: "", gruppe: z.gruppe, absender: z.kern, auch: [] }, lern = z.hand ? "" : gelernt(z), wahl = z.hand || lern;
    if (wahl) { const k = kennungKfz(wahl), kf = fahrzeug && [...kfzMappen].find((x) => kennungKfz(x) === k), kern = absenderKern(wahl), da = kern && koepfe.find((x) => gleicherAbsender(x, kern) && firmenName(x) === wahl); p.mappe = kf ? legen(z, kf, "fahrzeug", `k:${k}`) : da ? legen(z, wahl, "firma", `f:${da}`) : legen(z, wahl, "eigen", `n:${klein(wahl)}`); if (z.hand) p.hand = true; }
    else if (fahrzeug && z.kfz.length === 1) p.mappe = legen(z, z.kfz[0], "fahrzeug", `k:${kennungKfz(z.kfz[0])}`);
    else if (fahrzeug) { p.mappe = legen(z, OHNE_FAHRZEUG, "ohne", "ohne"); p.frage = z.kfz.length ? "Auf dem Brief stehen mehrere Kennzeichen." : "Auf dem Brief steht kein Kennzeichen."; }
    else if (z.kern) p.mappe = legen(z, firmenName(z.kern), "firma", `f:${z.kern}`);
    else { p.mappe = legen(z, OHNE_ABSENDER, "ohne", "ohne"); p.frage = "Der Absender ließ sich nicht lesen."; }
    if (!p.frage && !z.hand && z.gruppe === OHNE_GRUPPE) p.frage = "Der Bereich ließ sich nicht erkennen.";
    platz.set(z.i.id, p);
  }
  // Ausreißer: derselbe Absender liegt sonst (fast) immer woanders
  const jeAbsender = new Map<string, Map<string, number>>(); for (const p of platz.values()) if (p.absender) { const m = jeAbsender.get(p.absender) || new Map<string, number>(); m.set(p.mappe, (m.get(p.mappe) || 0) + 1); jeAbsender.set(p.absender, m); }
  for (const z of zeilen) { const p = platz.get(z.i.id)!, m = p.absender ? [...jeAbsender.get(p.absender)!].sort((a, b) => b[1] - a[1]) : [], hier = m.find(([k]) => k === p.mappe)?.[1] || 0, sonst = m.find(([k]) => k !== p.mappe);
    if (!p.frage && !p.hand && sonst && hier <= 1 && sonst[1] >= 5 && mappe.get(p.mappe)!.gruppe !== mappe.get(sonst[0])!.gruppe) p.frage = `Die anderen Briefe dieses Absenders liegen in „${mappe.get(sonst[0])!.gruppe}“.`;
    p.auch = [...new Set([...(z.kfz.map((k) => `Fahrzeuge/k:${kennungKfz(k)}`)), ...(!z.kfz.length && (p.gruppe === "Fahrzeuge" || m.some(([k]) => mappe.get(k)!.gruppe === "Fahrzeuge") || NACH_FAHRZEUG.test(klein(`${z.roh} ${z.i.title}`))) ? [...mappe.values()].filter((x) => x.art === "fahrzeug").map((x) => x.key) : []), ...m.map(([k]) => k)])].filter((k) => k !== p.mappe && mappe.has(k) && mappe.get(k)!.art !== "ohne").slice(0, 3);
    p.name = mappe.get(p.mappe)!.name; }
  const nach = new Map(zeilen.map((z) => [z.i.id, z.i]));
  for (const m of mappe.values()) { const u = new Map<string, string[]>(); for (const id of m.ids) { const i = nach.get(id)!, n = unterordner(m.gruppe, artAusNotiz(i.source.notes), i.title), l = u.get(n); if (l) l.push(id); else u.set(n, [id]); } if (u.size > 1 && m.ids.length > 5) m.unter = [...u].map(([name, ids]) => ({ name, ids })).sort((a, b) => Number(a.name === "Sonstiges") - Number(b.name === "Sonstiges") || a.name.localeCompare(b.name, "de")); }
  const reihe = [...MAPPEN_GRUPPEN.map((g) => g.name), ...[...eigene].sort((a, b) => a.localeCompare(b, "de")), OHNE_GRUPPE], gruppen: MappenGruppe[] = [];
  for (const name of reihe) { const l = [...mappe.values()].filter((m) => m.gruppe === name).sort((a, b) => Number(a.art === "ohne") - Number(b.art === "ohne") || a.name.localeCompare(b.name, "de")); if (l.length) gruppen.push({ name, ids: l.flatMap((m) => m.ids), mappen: l }); }
  return { gruppen, platz, mappe };
}

// ---------- Neue Briefe: nur hier wird gefragt ----------
export const NEU_TAGE = 14, BRIEF_ALT_TAGE = 90, STAPEL_AB = 20;
/** Unterlagen, bei denen eine kurze Frage lohnt: in den letzten zwei Wochen einzeln dazugekommen, der Brief selbst nicht alt, und die App ist unsicher. Kommen an einem Tag viele auf einmal, ist das Altbestand. */
export function neueMitFrage(items: readonly MappenUnterlage[], stand: MappenStand, jetzt: number, erledigt: ReadonlySet<string> = new Set()): string[] {
  const kam = (i: MappenUnterlage) => Date.parse(i.source.addedAt || i.source.createdAt || ""), jeTag = new Map<string, number>(); for (const i of items) { const t = kam(i); if (Number.isFinite(t)) { const d = new Date(t).toISOString().slice(0, 10); jeTag.set(d, (jeTag.get(d) || 0) + 1); } }
  return items.filter((i) => { const t = kam(i), p = stand.platz.get(i.id); if (!p?.frage || erledigt.has(i.id) || !Number.isFinite(t) || jetzt - t > NEU_TAGE * 864e5 || jeTag.get(new Date(t).toISOString().slice(0, 10))! >= STAPEL_AB) return false; const d = i.date ? Date.parse(i.date) : NaN; return !Number.isFinite(d) || jetzt - d <= BRIEF_ALT_TAGE * 864e5; }).map((i) => i.id);
}

// ---------- Umlegen ----------
export type MappenZiel = { art: "mappe"; key: string; gruppe: string; name: string; mappenArt: Mappe["art"] };
/** Was sich an einer Unterlage ändert, wenn sie in diese Mappe kommt: der Bereich immer, bei einer Firma der Absender (dann ergibt sich die Mappe von selbst), sonst die Angabe „Mappe“.
 *  Datum und Betrag nie. Nichts zu ändern = leere Liste. */
export function mappenFelder(i: MappenUnterlage, z: MappenZiel): Array<{ feld: "bereich" | "absender" | "mappe"; wert: string }> {
  const aus: Array<{ feld: "bereich" | "absender" | "mappe"; wert: string }> = [], b = bereichFuerGruppe(z.gruppe, i.area), marke = notizWert(i.source.notes, MAPPE_LABEL) || "";
  if (b && b !== i.area) aus.push({ feld: "bereich", wert: b });
  if (z.mappenArt === "firma") { if (!gleicherAbsender(absenderKern(absenderVon(i.source.notes)), absenderKern(z.name))) aus.push({ feld: "absender", wert: z.name }); if (marke && marke !== z.name) aus.push({ feld: "mappe", wert: "" }); }
  else if (z.mappenArt !== "ohne" && marke !== z.name) aus.push({ feld: "mappe", wert: z.name });
  return aus;
}
/** Die anderen Unterlagen desselben Absenders, die nach einer Korrektur mitgehen könnten: nicht schon dort, nicht von Hand woanders hingelegt. */
export function weitereDesAbsenders(stand: MappenStand, id: string, ziel: string): string[] { const p = stand.platz.get(id); return !p?.absender ? [] : [...stand.platz].filter(([x, q]) => x !== id && q.absender === p.absender && q.mappe !== ziel && !q.hand).map(([x]) => x); }

/** Der Baum für Seite, Ablegen und „Verschieben nach …“ (gleiche Bausteine wie „Akten“). `zeigen` begrenzt auf eine Person oder Treffer der Suche; leere Mappen fallen dann weg. */
export function mappenBaum(stand: MappenStand, zeigen?: ReadonlySet<string> | null, /** Mappen, die auch ohne Treffer bleiben (Name passt zur Suche) */ auch?: (m: Mappe) => boolean): AktenBaum {
  const f = (ids: string[]) => zeigen ? ids.filter((i) => zeigen.has(i)) : ids, gruppen: AktenKnoten[] = [];
  for (const g of stand.gruppen) {
    const kinder = g.mappen.flatMap((m): AktenKnoten[] => { const ids = auch?.(m) ? m.ids : f(m.ids); if (!ids.length) return []; const key = `g:${m.key}`, da = new Set(ids);
      return [{ key, art: "mappe", name: m.name, ids, id: m.key, ziel: m.art === "ohne" ? null : { art: "mappe", key: m.key, gruppe: m.gruppe, name: m.name, mappenArt: m.art }, kinder: m.unter.flatMap((u): AktenKnoten[] => { const l = u.ids.filter((i) => da.has(i)); return l.length ? [{ key: `${key}/u:${u.name}`, art: "art", name: u.name, ids: l, ziel: null, kinder: [] }] : []; }) }]; });
    if (kinder.length) gruppen.push({ key: `g:${g.name}`, art: "bereich", name: g.name, ids: kinder.flatMap((k) => k.ids), ziel: g.name === OHNE_GRUPPE ? null : { art: "gruppe", gruppe: g.name }, kinder });
  }
  return { personen: [], ohne: { key: "z", art: "ohne", name: "Mappen", ids: gruppen.flatMap((k) => k.ids), ziel: null, kinder: gruppen }, eigene: [], vorgaenge: [] };
}
