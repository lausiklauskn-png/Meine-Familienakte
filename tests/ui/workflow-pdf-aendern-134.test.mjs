// 2.28.134 (Kern Workflow PDF 1.2.5, HS5 21.12.2026, Datenverlust): der Kern ändert einen Datensatz jetzt in EINEM Schritt (DB.aendern).
// Geprüft in beiden Ablagen der Akte: der Arbeitsraum (Speicher der Brücke, fa-wfpdf-bruecke.js) und die eigene Bibliothek „FamilienakteWFPDF1“.
//   node tests/ui/workflow-pdf-aendern-134.test.mjs            → grün
//   GEGEN=1 node tests/ui/workflow-pdf-aendern-134.test.mjs    → Gegenprobe: ohne „aendern“ (Brücke/Kern bis 2.28.133) geht eine Änderung verloren – ROT
import { startApp, launchBrowser, DESKTOP, check, summary, collectErrors } from "./_harness.mjs";

const GEGEN = process.env.GEGEN === "1";
const app = await startApp(), browser = await launchBrowser();
try {
  for (const [name, suche] of [["Arbeitsraum", "?akte=1"], ["Bibliothek", ""]]) {
    const page = await (await browser.newContext({ ...DESKTOP, serviceWorkers: "block" })).newPage(), errors = collectErrors(page);
    await page.goto(app.base);
    await page.evaluate((u) => { document.body.innerHTML = ""; const f = document.createElement("iframe"); f.src = u; f.style.cssText = "width:1200px;height:700px"; document.body.append(f); }, `apps/workflow-pdf/index.html${suche}`);
    await page.waitForFunction(() => document.querySelector("iframe")?.contentWindow?.__wfpdf && document.querySelector("iframe").contentWindow.WFP?.dbAendern, null, { timeout: 30000 });
    const klon = page.frames().find((f) => f.url().includes("/apps/workflow-pdf/"));
    const e = await klon.evaluate(async (gegen) => {
      const DB = window.WFP.DB, eigen = typeof DB.aendern === "function"; if (gegen) delete DB.aendern;
      const andern = (id, fn) => window.WFP.dbAendern(DB, "docs", id, fn);
      const doc = (id) => ({ id, name: "Erfundener Beleg", pages: [1], felder: { a: "alt" } });
      await DB.put("docs", doc("p1"));
      // Umbenennen, neue Seite und Prüfergebnis kommen gleichzeitig (Hintergrundprüfung, während du arbeitest)
      await Promise.all([andern("p1", (d) => { d.name = "Neuer Name"; }), andern("p1", (d) => { d.pages.push(2); }), andern("p1", (d) => { d.pruefung = "ok"; })]);
      const zusammen = await DB.get("docs", "p1");
      const nichts = await andern("p1", (d) => { d.name = "darf nicht"; return false; });
      const wurf = await andern("p1", (d) => { d.name = "darf nicht"; throw new Error("Probe"); }).then(() => "kein Fehler", (x) => x.message);
      const danach = await DB.get("docs", "p1");
      const d2 = await andern("p1", (d) => { d.felder.a = "neu"; }); d2.felder.a = "von außen"; const kopie = (await DB.get("docs", "p1")).felder.a;
      // inzwischen gelöscht: die späte Änderung legt das Dokument nicht wieder an
      await DB.put("docs", doc("p2")); const weg = DB.del("docs", "p2"), spaet = andern("p2", (d) => { d.pruefung = "ok"; }); await weg; const s = await spaet;
      // Kern 1.2.6: WFP.dokSetzen – die Hintergrundarbeit schreibt nur ihre Angabe, während im Editor getippt und gespeichert wird;
      // Liste, Editor und Ablage zeigen danach dasselbe. Ein inzwischen gelöschtes Dokument kommt nicht zurück.
      await DB.put("docs", doc("p3")); const S = { docs: [await DB.get("docs", "p3")], doc: doc("p3") }; S.doc.felder.a = "getippt";
      if (gegen) await DB.put("docs", { ...(await DB.get("docs", "p3")), pruefung: "ok" }).then(() => DB.put("docs", S.doc));
      else await Promise.all([window.WFP.dokSetzen(S, DB, "p3", (d) => { d.pruefung = "ok"; }), andern("p3", (d) => { d.felder.a = S.doc.felder.a; })]);
      const satz = { ablage: await DB.get("docs", "p3"), editor: S.doc, liste: S.docs[0] };
      const fort = await window.WFP.dokSetzen({ docs: [], doc: null }, DB, "gibt-es-nicht", (d) => { d.x = 1; });
      return { satz, fort, eigen, zusammen, nichts, wurf, danach, kopie, s, da: !!(await DB.get("docs", "p2")) };
    }, GEGEN);
    check(e.eigen, `${name}: die Ablage bietet DB.aendern an`);
    check(e.zusammen.name === "Neuer Name" && e.zusammen.pages.length === 2 && e.zusammen.pruefung === "ok", `${name}: drei gleichzeitige Änderungen bleiben alle erhalten`, JSON.stringify(e.zusammen));
    check(e.nichts === null && e.wurf === "Probe" && e.danach.name !== "darf nicht", `${name}: abgelehnte und abgebrochene Änderung schreiben nichts`, JSON.stringify([e.nichts, e.wurf, e.danach.name]));
    check(e.kopie === "neu", `${name}: das Ergebnis ist eine Kopie, der gespeicherte Stand bleibt`, e.kopie);
    check(e.s === null && !e.da, `${name}: ein inzwischen gelöschtes Dokument kommt nicht zurück`, JSON.stringify([e.s, e.da]));
    check(e.satz.ablage.pruefung === "ok" && e.satz.ablage.felder.a === "getippt" && e.satz.editor.pruefung === "ok" && e.satz.editor.felder.a === "getippt" && e.satz.liste.pruefung === "ok" && e.fort === null, `${name}: dokSetzen (1.2.6) – Getipptes und Prüfergebnis bleiben beide`, JSON.stringify(e.satz));
    check(!errors.length, `${name}: keine Seitenfehler`, errors.join(" | "));
    await page.context().close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Workflow PDF: Ändern in einem Schritt"));
