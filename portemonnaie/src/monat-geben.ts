// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/monat-geben.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Monat übergeben (0.9.80): Buchungen und Bons an BookLedgerPro oder die Familienakte, nur auf einen Tipp, nie von selbst. Weg ist der Pro-Tresor (`senden` kommt aus der Hülle), sonst eine Datei.
 *  Reihenfolge wie überall: erst die Bons, zuletzt die Datei, die sie nennt. Bricht es ab, reicht der nächste Versuch denselben Bezug nach; was schon da ist, erkennt der Tresor wieder. */
import { browserVault, listLocalDocuments, readLocalDocumentFile, saveLocalDocument, type LocalDocument } from "../klone/familienakte/app/local-vault.ts";
import { textAlsPdf } from "../klone/familienakte/lib/text-pdf.ts";
import { zipBauen } from "../klone/familienakte/lib/zip-schreiben.ts";
import { INDEX_DOKUMENT, INDEX_NAME, bezugFuer, dokumentIdFuer } from "../klone/familienakte/lib/organizer-ziel.ts";
import { ausgabeArt, hinaus } from "./dokument.ts";
import { monatVon, BAR } from "./haushalt/rechnen.ts";
import { firmaDatei, firmaDateiName, mitBelegen, monatsText, steuerVomBon, type BelegDatei, type FirmaPosten } from "./haushalt/monat.ts";
import type { Einkauf, haushaltBauen } from "./haushalt.ts";
type H = ReturnType<typeof haushaltBauen>; type Lesung = Awaited<ReturnType<H["lesen"]>>;
export type MonatsZiel = "bookledgerpro" | "familienakte";
type Senden = (datei: File, dokumentId: string, bezug: string, ziel: MonatsZiel) => Promise<void>;
const BEREICH = "Einkäufe, Rechnungen & Garantien", KONTEN = "Finanzen & Konten", GRENZE = 20 * 1024 * 1024;
const hex = async (b: BufferSource) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
const jsonDatei = (o: unknown, name: string) => new File([JSON.stringify(o, null, 1)], name, { type: "application/json" });
const nameRein = (t: string) => t.normalize("NFC").replace(/[^\p{L}\p{N} -]+/gu, " ").trim().replace(/\s+/g, "-").slice(0, 40) || "Einkauf";
const monatWort = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString("de-DE", { month: "long", year: "numeric" });

export function monatGebenBauen(h: H) {
  const buchungen = (l: Lesung, monat: string) => l.echte.filter((b) => monatVon(b.am) === monat);
  /** An BookLedgerPro geht mit Trennung nur, was für die Firma ist. */
  const gewaehlt = (l: Lesung, monat: string, ziel: MonatsZiel) => buchungen(l, monat).filter((b) => ziel !== "bookledgerpro" || !h.trennt(l) || h.firmaCent(b) > 0);
  const M = {
    /** Was hinausginge. `gemischt`: Bons, auf denen auch Privates steht; das PDF zeigt immer den ganzen Bon. */
    vorschau(l: Lesung, monat: string, ziel: MonatsZiel) {
      const alle = gewaehlt(l, monat, ziel), nurFirma = ziel === "bookledgerpro" && h.trennt(l);
      return { nurFirma, buchungen: alle.length, bons: new Set(alle.flatMap((b) => b.bon || [])).size, fern: alle.filter((b) => !b.bon && b.bonFern).length, firmaCent: h.trennt(l) ? alle.reduce((s, b) => s + h.firmaCent(b), 0) : null,
        gemischt: nurFirma ? M.gemischt(l, alle) : [] };
    },
    /** Ein Bon ist gemischt, wenn eine Buchung daran nicht ganz Firma ist – auch eine, die gar nicht mitgeht (Stapel in einem PDF). */
    gemischt(l: Lesung, alle: Einkauf[]) { const aus = new Map<string, { dok: string; titel: string; am: string; cent: number; firma: number }>();
      for (const b of alle) if (b.bon && !aus.has(b.bon)) { const daran = l.echte.filter((x) => x.bon === b.bon), cent = daran.reduce((s, x) => s - x.cent, 0), firma = daran.reduce((s, x) => s + h.firmaCent(x), 0); if (firma !== cent) aus.set(b.bon, { dok: b.bon, titel: b.titel, am: b.am, cent, firma }); }
      return [...aus.values()]; },
    /** Alle Dateien der Übergabe. `ohne`: Bons, die nicht mitsollen. */
    async packen(monat: string, ziel: MonatsZiel, ohne: string[] = [], schritt?: (k: number, n: number) => void) {
      const gid = await h.gids(), l = await h.lesen(), alle = gewaehlt(l, monat, ziel), vault = await browserVault(), docs = new Map((await listLocalDocuments(vault)).map((d) => [d.id, d])), nurFirma = ziel === "bookledgerpro" && h.trennt(l);
      if (!alle.length) throw new Error(nurFirma ? `Im ${monatWort(monat)} ist nichts als Firma angehakt.` : `Im ${monatWort(monat)} steht noch keine Buchung.`);
      const dok = [...new Set(alle.flatMap((b) => b.bon || []))].filter((d) => !ohne.includes(d)), dateien: Array<{ file: File; sha: string; doc: LocalDocument; b: Einkauf }> = [], fehlt: string[] = [], namen = new Set<string>();
      for (const [i, id] of dok.entries()) { schritt?.(i, dok.length); const b = alle.find((x) => x.bon === id)!, doc = docs.get(id);
        try { if (!doc) throw 0; const roh = await hinaus(await readLocalDocumentFile(vault, id), await ausgabeArt(id)); if (!roh.size || roh.size > GRENZE) throw 0;
          const end = (/\.[a-z0-9]{2,5}$/i.exec(doc.originalName) || [".pdf"])[0].toLowerCase(), kern = `Bon-${b.am}-${nameRein(b.titel)}`; let name = kern + end; for (let n = 2; namen.has(name); n++) name = `${kern}-${n}${end}`; namen.add(name);
          const file = new File([roh], name, { type: roh.type || doc.mimeType || "application/pdf" }); dateien.push({ file, sha: await hex(await file.arrayBuffer()), doc, b }); } catch { fehlt.push(b.titel); } }
      const belegVon = new Map<string, BelegDatei>(dateien.map((d) => [d.doc.id, { sha256: d.sha, name: d.file.name }])), beleg = Object.fromEntries(alle.flatMap((b) => (b.bon && belegVon.has(b.bon) ? [[b.id, belegVon.get(b.bon)!]] : [])));
      if (nurFirma) {
        const posten: FirmaPosten[] = alle.map((b) => { const cent = h.firmaCent(b), d = b.bon ? docs.get(b.bon) : undefined, steuer = d && !b.teil ? steuerVomBon(d.textAuszug || "", -b.cent, b.artikel || [], cent) : null;
          return { gid: gid[b.id], datum: b.am, cent, gesamtCent: -b.cent, text: b.titel, wo: b.wo === BAR ? "bargeld" : "bank", ...(beleg[b.id] ? { beleg: beleg[b.id] } : {}), ...(steuer ? { steuer } : {}) }; });
        return { dateien, fehlt, buchungen: alle.length, haupt: jsonDatei(firmaDatei(monat, posten), firmaDateiName(monat)) };
      }
      const monatsdatei = mitBelegen(h.monatsdatei(l, monat), gid, beleg);
      if (ziel === "bookledgerpro") return { dateien, fehlt, buchungen: alle.length, haupt: jsonDatei(monatsdatei, h.monatsdateiName(monat)) };
      const bild = M.uebersichtDatei(l, monat), sicher = { kategorie: "von dir" }; // der Bereich steht fest: Bons und die Übersicht des Portemonnaies
      const eintrag = async (file: File, r: Record<string, unknown>) => ({ pfad: file.name, name: file.name, groesse: file.size, sha256: await hex(await file.arrayBuffer()), sicherheit: sicher, pruefstand: "geprüft", ...r });
      const index = { format: "datei-organizer-index", fassung: 1, erstellt: new Date().toISOString(), quelle: "familienakte", dateien: [await eintrag(bild, { titel: `Portemonnaie ${monatWort(monat)}`, kategorie: KONTEN, schriftstueck: "Übersicht" }),
        ...await Promise.all(dateien.map((d) => eintrag(d.file, { titel: d.doc.titel || `Bon ${d.b.titel}`, kategorie: BEREICH, schriftstueck: "Kassenbon", absender: d.b.titel, datum: d.b.am, ...(d.b.teil ? {} : { betrag: (-d.b.cent / 100).toFixed(2).replace(".", ",") + " €" }), text: d.doc.textAuszug || "" })))] };
      return { dateien, fehlt, buchungen: alle.length, bild, haupt: jsonDatei(index, INDEX_NAME) };
    },
    uebersichtDatei(l: Lesung, monat: string) {
      const je = new Map<string, number>(); for (const b of buchungen(l, monat)) if (b.cent < 0 && !b.umbuchung) { const f = h.fach(l, b), n = l.buch.faecher.find((x) => x.id === f)?.name || "Sonstiges"; je.set(n, (je.get(n) || 0) - b.cent); }
      const firma = h.trennt(l) ? buchungen(l, monat).reduce((s, b) => s + h.firmaCent(b), 0) : null, t = monatsText(monatWort(monat), h.monatsdatei(l, monat), [...je].map(([name, cent]) => ({ name, cent })).sort((a, b) => b.cent - a.cent), firma);
      return new File([textAlsPdf(t, `Portemonnaie ${monatWort(monat)}`) as Uint8Array<ArrayBuffer>], `Portemonnaie-${monat}.pdf`, { type: "application/pdf" });
    },
    /** In den Pro-Tresor, zuletzt die Datei, die alles nennt. */
    async inTresor(monat: string, ziel: MonatsZiel, senden: Senden, ohne: string[] = [], schritt?: (k: number, n: number) => void) {
      const p = await M.packen(monat, ziel, ohne), fa = ziel === "familienakte", kern = `portemonnaie-${monat}`, bezug = fa ? bezugFuer(kern) : kern, alle = p.dateien.length + 1 + (p.bild ? 1 : 0); let k = 0;
      for (const d of p.dateien) { schritt?.(k++, alle); await senden(d.file, fa ? dokumentIdFuer(d.sha) : `pa-bon-${d.sha.slice(0, 32)}`, bezug, ziel); }
      if (p.bild) { schritt?.(k++, alle); await senden(p.bild, dokumentIdFuer(await hex(await p.bild.arrayBuffer())), bezug, ziel); }
      schritt?.(k, alle); await senden(p.haupt, fa ? INDEX_DOKUMENT(kern) : p.haupt.name.replace(/\.json$/, ""), bezug, ziel); return { buchungen: p.buchungen, bons: p.dateien.length, fehlt: p.fehlt };
    },
    /** Ohne Tresor: eine Datei. Ohne Bons an BookLedgerPro bleibt es die Monatsdatei allein, wie bisher. */
    async alsDatei(monat: string, ziel: MonatsZiel, ohne: string[] = []) {
      const p = await M.packen(monat, ziel, ohne), r = { buchungen: p.buchungen, bons: p.dateien.length, fehlt: p.fehlt }; if (!p.dateien.length && !p.bild) return { ...r, datei: p.haupt as Blob, name: p.haupt.name };
      const inhalt = await Promise.all([p.haupt, ...(p.bild ? [p.bild] : []), ...p.dateien.map((d) => d.file)].map(async (f) => ({ name: f.name, daten: new Uint8Array(await f.arrayBuffer()) })));
      return { ...r, datei: new Blob([zipBauen(inhalt) as Uint8Array<ArrayBuffer>], { type: "application/zip" }), name: `portemonnaie-${monat}${ziel === "familienakte" ? "-Familienakte" : ""}.zip` };
    },
    /** Die Übersicht als Unterlage in dieser Akte. Die Bons liegen schon darin. */
    async inDieAkte(monat: string) { const l = await h.lesen(); if (!buchungen(l, monat).length) throw new Error(`Im ${monatWort(monat)} steht noch keine Buchung.`); const f = M.uebersichtDatei(l, monat);
      return (await saveLocalDocument(await browserVault(), f, { category: KONTEN, documentDate: l.heute, notes: "Übersicht aus dem Portemonnaie", titel: `Portemonnaie ${monatWort(monat)}`, textAuszug: null })).id; },
  };
  return M;
}
