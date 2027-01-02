// 2.28.143 (Gerätetest 2.28.142, 557 alte Briefe): 147 neue Vorgänge aus Überschriften und offene Fristen zu Briefen, die Jahre zurückliegen. Jetzt entsteht ein neuer
// Vorgang nur bei zwei Briefen mit einem aus den letzten 12 Monaten, ein fehlendes Jahr wird nicht mehr erfunden, und für das schon Entstandene gibt es je eine Zeile
// „Archivieren“ bzw. „Verwerfen“ mit Haken und Rückgängig. Ausgeschriebene Fristen bleiben unter „Stimmt?“. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser(); const JAHR = new Date().getFullYear();
const BRIEFE = [
  ["Alt 1", "2014-03-01", "Jaehrliche Mitteilung 2014", "Zahlbar bis 15.03."],
  ["Alt 2", "2015-04-01", "Kontofuehrung 2015", "Zahlbar bis 20.02."],
  ["Alt 3", null, "Ueberschrift ohne Datum", "Zahlbar bis 10.02."],
  ["Alt 4", "2015-06-01", "Kreditvertrag 2015", `Die Kündigung muss spätestens bis zum 30.09.${JAHR + 4} eingehen.`],
  ["Neu 1", `${JAHR}-11-02`, "Mieterhoehung Probe", `Zahlbar bis 31.12.${JAHR + 1}.`],
  ["Neu 2", "2015-05-01", "Mieterhoehung Probe", "Ohne Termin."],
];
const uebergeben = (fr, liste, vor) => fr.evaluate(async ({ liste, vor }) => {
  const dateien = [], e = [];
  for (const [i, [name0, datum, vorgang, satz]] of liste.entries()) {
    const name = `${vor} ${name0}.txt`, text = `Muster ${vor} GmbH\nErfundener Brief ${vor} ${i}\n${satz}\n${Array.from({ length: 25 }, (_, k) => `wort${vor}${i}x${k}`).join(" ")}\nMit freundlichen Grüßen`;
    const f = new File([text], name, { type: "text/plain", lastModified: 1 }); dateien.push({ pfad: name, datei: f, text });
    e.push({ pfad: name, name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Wohnen & Energie", schriftstueck: "Rechnung", absender: `Muster ${vor}`, vorgang: `${vorgang} ${vor}`, vorgangVon: "ki", ...(datum ? { datum } : {}), dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] }, herkunft: { datei: `${vor}.pdf`, groesse: 9, seiten: [i + 1] } });
  }
  window.__briefe = []; return window.DO_RAHMEN.uebergeben({ ordner: "Scans", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-24T08:00:00.000Z", dateien: e, lernregeln: [], verlauf: [] }), dateien, fehlen: [] });
}, { liste, vor });
const stand = (page, vor) => page.evaluate(async (vor) => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault()), offen = (r) => !["erledigt", "archiviert"].includes(r.status);
  const docs = d.documents.filter((x) => x.originalName.startsWith(`${vor} `)), ids = new Set(docs.map((x) => x.id));
  const fr = d.records.filter((r) => r.recordType === "deadline" && offen(r) && d.relations.some((x) => x.fromId === r.id && ids.has(x.toId)));
  return { docs: docs.length, faelle: d.records.filter((r) => r.recordType === "case" && offen(r) && String(r.data.title).endsWith(` ${vor}`)).map((r) => r.data.title).sort(), fristen: fr.map((r) => r.data.dueAt.slice(0, 10)).sort(), notiert: docs.filter((x) => /(^| · )Vorgang: /.test(x.notes || "")).length, rel: d.relations.length, revision: (await f.akteFuerAbgleich(await f.browserVault())).revision }; }, vor);
const uebergabe = async (page, vor, alt) => {
  await page.evaluate((a) => { window.__vorgangImmerAlt = a; window.__fristJahrAlt = a; }, alt);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click(); await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 }); const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  await fr.evaluate(() => { if (!window.__hoert) { window.__hoert = 1; addEventListener("do-rahmen-brief", (e) => window.__briefe.push(e.detail)); } }); const a = await uebergeben(fr, BRIEFE, vor); soll(a.ok, a.text);
  for (let i = 0; i < 300 && (await fr.evaluate(() => window.__briefe.length)) < BRIEFE.length; i++) await page.waitForTimeout(100);
  await page.evaluate(() => { window.__vorgangImmerAlt = false; window.__fristJahrAlt = false; }); await page.locator("[data-organizer-zurueck]").click(); await page.locator('[data-ak="unt"]').waitFor(); return stand(page, vor);
};
const seite = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(900); };
const eng = async (page, marke) => { await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(500);
  const r = await page.evaluate((m) => ({ ueber: document.documentElement.scrollWidth - innerWidth, raus: [...document.querySelectorAll(`[data-sammelzeile="${m}"] button, [data-sammelzeile="${m}"] input`)].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth || b.left < 0 || b.height > 32); }).length }), marke);
  if (process.env.FOTOS) { await page.locator(`[data-sammelzeile="${marke}"]`).scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.FOTOS}/${marke}-360.png` }); } await page.setViewportSize(DESKTOP.viewport || { width: 1440, height: 1000 }); soll(r.ueber <= 0 && !r.raus, { marke, ...r }); };
try {
  const ctx = await browser.newContext(DESKTOP), page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await step("Übergabe alter Briefe: kein neuer Vorgang von selbst (2.28.153, vorher einer), der Name steht in der Notiz; nur Fristen mit ausgeschriebenem Jahr", async () => {
    const s = await uebergabe(page, "Regel", false);
    return soll(s.docs === 6 && !s.faelle.length && s.notiert === 6 && s.fristen.join() === [`${JAHR + 1}-12-31`, `${JAHR + 4}-09-30`].join(), s) && `kein Vorgang, Fristen ${s.fristen.join(", ")}`;
  });
  let alt;
  await step("Gegenprobe 2.28.142 (__vorgangImmerAlt, __fristJahrAlt): fünf Vorgänge, drei Fristen mit erfundenem Jahr", async () => {
    alt = await uebergabe(page, "Gegen", true); return soll(alt.faelle.length === 5 && alt.fristen.length === 5, alt) && `${alt.faelle.length} Vorgänge, Fristen ${alt.fristen.join(", ")}`;
  });
  await step("Startseite: „Handlungsbedarf“ ohne Fristen aus alten Briefen, der Kasten „Eingang“ heißt „Fristen prüfen“", async () => {
    const r = await page.evaluate(() => ({ jetzt: document.querySelector("[data-jetzt-dran]")?.textContent || "", kasten: document.querySelector("[data-ak-neue-teile]")?.textContent, zahl: document.querySelector("[data-ak-neue-zahl]")?.textContent }));
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/start-1280.png` });
    return soll(!/Alt [1-4]/.test(r.jetzt) && /prüfen$/.test(r.kasten || "") && Number(r.zahl) >= 7, r) && `${r.zahl} · ${r.kasten}`;
  });
  await step("Vorgänge: Zeile zählt die überflüssigen, „Wegräumen“ in EINEM Schreiben, Briefe bleiben, „Rückgängig“ stellt alles wieder her", async () => {
    await seite(page, "#cockpit"); const z = page.locator("[data-sammelzeile=vorgaenge]"); await z.waitFor(); const satz = await z.locator("[data-sz-satz]").innerText(); await z.locator("[data-sz-ansehen]").click(); await eng(page, "vorgaenge");
    soll(/^Deine Dokumente liegen schon in ihren Mappen\. Unter „Vorgänge“ stehen noch 5 alte Überschriften dazu/.test(satz) && await z.locator("[data-sz-eintrag]").count() === 5, satz);
    const vor = await stand(page, "Gegen"); await z.locator("[data-sz-los]").click(); await z.locator("[data-sz-fertig]").waitFor(); const nach = await stand(page, "Gegen");
    soll(!nach.faelle.length && nach.docs === 6 && nach.revision - vor.revision === 1, { vor, nach });
    await z.locator("[data-sz-zurueck]").click(); await z.locator("[data-sz-zurueckgenommen]").waitFor(); const z2 = await stand(page, "Gegen");
    return soll(z2.faelle.length === 5 && z2.rel === vor.rel, { nachher: z2.rel, vorher: vor.rel, weg: nach.rel, n: z2.faelle.length }) && satz;
  });
  await step("Fristen: Zeile „erkannte Fristen aus alten Briefen“, vorgewählt nur die mit ergänztem Jahr; die ausgeschriebene bleibt mit „aus Brief von 2015“ unter „Stimmt?“", async () => {
    await seite(page, "#reminders"); const z = page.locator("[data-sammelzeile=alte-fristen]"); await z.waitFor(); const satz = await z.locator("[data-sz-satz]").innerText(); await z.locator("[data-sz-ansehen]").click(); await eng(page, "alte-fristen");
    const haken = await z.locator('[data-sz-haken="eintrag"]').evaluateAll((l) => l.map((x) => `${x.checked}:${/Jahr ergänzt/.test(x.closest("li").textContent)}`)); soll(haken.length === 5 && haken.filter((h) => h === "true:true").length === 3 && haken.filter((h) => h === "false:false").length === 2, { satz, haken });
    const vor = await stand(page, "Gegen"); await z.locator("[data-sz-los]").click(); await z.locator("[data-sz-fertig]").waitFor(); const nach = await stand(page, "Gegen"); await page.locator("[data-frist-alt]").first().waitFor(); const marken = await page.locator("[data-frist-alt]").allInnerTexts();
    soll(nach.fristen.join() === [`${JAHR + 1}-12-31`, `${JAHR + 4}-09-30`].join() && nach.revision - vor.revision === 1 && marken.length === 2 && marken.every((m) => m === "aus Brief von 2015"), { nach, marken });
    await z.locator("[data-sz-zurueck]").click(); await z.locator("[data-sz-zurueckgenommen]").waitFor(); const z2 = await stand(page, "Gegen");
    return soll(z2.fristen.length === 5 && z2.rel === vor.rel, z2) && satz;
  });
} catch (e) { fail("Ablauf", String(e?.stack || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Altbestand: Vorgänge und Fristen nach einer Übergabe (2.28.143)"));
