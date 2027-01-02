// 2.28.169 (Klaus, Gerätetest mit 175 alten Vorgängen): „Vorgänge aktuell“, mehrere Vorgänge auf einmal wählen und erledigen, Zusammenführen und Wegräumen mit klaren Sätzen und „Rückgängig“.
// 360×740 mit echten Touch-Ereignissen (CDP), 1180×820 und 2000×1125 mit der Maus. Alle Daten erfunden. Jeder Lauf muss mit dem passenden Schalter rot werden:
// GEGEN=ziehen (Ziehen wählt nichts) · GEGEN=leiste (Leiste rollt weg) · GEGEN=rueck („Rückgängig“ überschreibt) · GEGEN=zusammen (Verknüpfungen bleiben am Ziel hängen)
// NUR=handy|tablet|breit fährt eine Größe. FOTOS=<Ordner> legt Bilder ab.
import { startApp, launchBrowser, ready, step, summary, fail, soll, wartenBis, ruhig, menuEintrag, collectErrors, vorgangLeiste } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const N = 175, GEGEN = process.env.GEGEN || "", SCHALTER = { ziehen: "__vgZiehenAlt", leiste: "__vgLeisteAlt", rueck: "__vgRueckAlt", zusammen: "__vgZusammenAlt" }[GEGEN];
const GROESSEN = [["handy", 360, 740], ["tablet", 1180, 820], ["breit", 2000, 1125]].filter(([n]) => !process.env.NUR || process.env.NUR === n);
const app = await startApp(), browser = await launchBrowser();
const anlegen = (page) => page.evaluate(async (N) => {
  const f = window.__vaultFixture, v = await f.browserVault(), i = await f.vaultInternalsForTests.readIndex(v), t = "2026-03-02T08:00:00.000Z";
  i.records = i.records.filter((r) => r.recordType !== "case"); const da = new Set(i.records.map((r) => r.id)); i.relations = i.relations.filter((r) => r.fromType !== "case" && r.toType !== "case" && (r.fromType === "document" || da.has(r.fromId)));
  const doc = i.documents[0];
  for (let k = 1; k <= N; k++) { const id = `VORG-${String(k + 500).padStart(6, "0")}`, am = new Date(Date.parse(t) - k * 6e4).toISOString();
    i.records.push({ id, recordType: "case", createdAt: am, updatedAt: am, status: k % 5 ? "aktiv" : "wartet_auf_antwort", source: k <= 170 ? "Datei-Organizer" : "Probe", notes: null, data: { title: `Erfundener Vorgang ${String(k).padStart(3, "0")}${k % 7 ? "" : " mit einer langen Überschrift, die am Handy nicht in eine Zeile passt"}` } });
    i.documents.push({ ...doc, id: `DOK-169-${k}`, originalName: `Erfundener Brief ${k}.pdf`, titel: `Erfundener Brief ${k}`, checksum: `p169${k}`, notes: "Absender: Muster GmbH", category: "Archiv", aussortiert: undefined, addedAt: am });
    i.relations.push({ id: `VERK-169-${k}`, fromType: "document", fromId: `DOK-169-${k}`, toType: "case", toId: id, relationType: "gehört zu", createdAt: am, source: "Datei-Organizer", notes: null }); }
  await f.vaultInternalsForTests.writeIndex(v, i);
}, N);
const akte = (page) => page.evaluate(async () => { const f = window.__vaultFixture, i = await f.vaultInternalsForTests.readIndex(await f.browserVault()), faelle = i.records.filter((r) => r.recordType === "case");
  return { revision: i.revision, stand: Object.fromEntries(faelle.map((r) => [r.id, r.status])), offen: faelle.filter((r) => !["erledigt", "archiviert"].includes(r.status)).length, docs: JSON.stringify(i.documents.map((d) => [d.id, d.category, d.notes, d.aussortiert])), rel: i.relations.map((r) => `${r.id}|${r.fromId}|${r.toId}`).sort().join() }; });
const gewaehlt = (page) => page.evaluate(() => [...document.querySelectorAll("[data-vorgang-haken]")].map((e, i) => e.checked ? i : -1).filter((i) => i >= 0));
const zahl = (page) => page.evaluate(() => Number(document.querySelector("[data-vorgang-leiste]")?.dataset.vorgangLeiste));
const mitte = (page, i, was = "[data-vorgang-spalte]") => page.locator("[data-vorgang-zeile]").nth(i).locator(was).evaluate((e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; });
const meldung = (page, muster) => page.locator("[data-ordnen-meldung]").filter({ hasText: muster });

/** Ein Zeiger für beide Welten: Finger über CDP, sonst die Maus. */
async function zeiger(page, finger) {
  if (!finger) return { ab: async (p) => { await page.mouse.move(p.x, p.y); await page.mouse.down(); }, zu: (p, schritte = 6) => page.mouse.move(p.x, p.y, { steps: schritte }), hoch: () => page.mouse.up() };
  const c = await page.context().newCDPSession(page); let hier;
  const senden = (type, p) => c.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  return { ab: async (p) => { hier = p; await senden("touchStart", p); }, zu: async (p, schritte = 6) => { const von = hier; for (let k = 1; k <= schritte; k++) { await senden("touchMove", { x: von.x + (p.x - von.x) * k / schritte, y: von.y + (p.y - von.y) * k / schritte }); await page.waitForTimeout(16); } hier = p; }, hoch: () => senden("touchEnd") };
}
const insBild = async (page, i) => { await page.locator("[data-vorgang-zeile]").nth(i).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await ruhig(page); };

try { for (const [name, width, height] of GROESSEN) {
  const finger = name === "handy", ctx = await browser.newContext({ viewport: { width, height }, locale: "de-DE", ...(finger ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }), page = await ctx.newPage(); page.setDefaultTimeout(20000); const fehler = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); await anlegen(page); if (SCHALTER) await page.addInitScript((s) => { window[s] = true; }, SCHALTER);
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const foto = async (was) => { if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/${name}-${was}.png` }); };
  const z = await zeiger(page, finger);

  await step(`${name}: heißt überall „Vorgänge aktuell“ – Menü, Pfad, Seite, Mappen; das „aktuell“ ist klein; „Läuft noch“ steht nirgends`, async () => {
    await menuEintrag(page, "Mappen"); const mappe = await page.locator("[data-mappen-laeuft]").innerText(); await page.locator("[data-mappen-laeuft]").click(); await page.locator("#cockpit-cases").waitFor();
    const r = await page.evaluate(() => { const h = document.querySelector(".page-title h1 .kopf-text"), k = h.querySelector(".name-zusatz"); return { h1: h.innerText.trim(), pfad: document.querySelector(".breadcrumb .pfad-ende").innerText.trim(), klein: parseFloat(getComputedStyle(k).fontSize) / parseFloat(getComputedStyle(h).fontSize), zusaetze: document.querySelectorAll("main .page-title .name-zusatz").length, alt: /Läuft noch/.test(document.body.innerText), quer: document.documentElement.scrollWidth - innerWidth }; });
    return soll(mappe.replace(/\s+/g, " ").trim() === `Vorgänge aktuell ${N}` && r.h1 === "Vorgänge aktuell" && r.pfad === "Vorgänge aktuell" && r.klein < 0.8 && r.zusaetze === 1 && !r.alt && r.quer <= 0, { mappe, ...r });
  });
  await step(`${name}: die Suche findet den Ort unter demselben Namen und führt hin`, async () => {
    const f = page.locator(".global-search input").first(); await f.fill("vorgänge"); await f.press("Enter"); const t = page.locator('.such-zeile[data-such-art="Ort"] .such-zeile-knopf').filter({ has: page.locator(".name-zusatz") }).first(); await t.waitFor(); const wort = (await t.locator("strong").innerText()).trim(); await t.click(); await page.locator("#cockpit-cases").waitFor(); return soll(wort === "Vorgänge aktuell", wort);
  });
  await foto("liste");
  await step(`${name}: die Zeile über alte Einträge nennt zuerst die Dokumente und stimmt: jede Unterlage liegt in einer Mappe`, async () => {
    const s = page.locator('[data-sammelzeile="vorgaenge"]'); await s.waitFor(); const satz = (await s.locator("[data-sz-satz]").innerText()).trim(); await s.locator("[data-sz-ansehen]").click(); const text = await s.locator("[data-sz-hinweistext]").innerText(); await foto("wegraeumen"); await s.locator("[data-sz-ansehen]").click();
    return soll(satz.startsWith("Deine Dokumente liegen schon in ihren Mappen. Unter „Vorgänge“ stehen noch 170 alte Überschriften dazu, keine Dateien.") && text === "Alle Dokumente bleiben in ihren Mappen. Nur die Einträge in dieser Liste verschwinden.", { satz, text });
  });
  await step(`${name}: Ziehen über die Haken-Spalte wählt mehrere, zurückziehen nimmt sie wieder heraus; die Seite rollt dabei nicht`, async () => {
    await insBild(page, 4); const y = await page.evaluate(() => scrollY), a = await mitte(page, 2), b = await mitte(page, 7), c = await mitte(page, 5);
    await z.ab(a); await z.zu(b); await wartenBis(page, () => document.querySelectorAll("[data-vorgang-haken]:checked").length === 6, null, { timeout: 3000 }); const weit = await gewaehlt(page); await z.zu(c); await wartenBis(page, () => document.querySelectorAll("[data-vorgang-haken]:checked").length === 4, null, { timeout: 3000 }); await z.hoch(); await page.waitForTimeout(450);
    const nah = await gewaehlt(page), y2 = await page.evaluate(() => scrollY); return soll(weit.join() === "2,3,4,5,6,7" && nah.join() === "2,3,4,5" && y === y2, { weit, nah, y, y2 });
  });
  await step(`${name}: daneben rollt die Seite wie immer und wählt nichts`, async () => {
    const vor = await zahl(page), y = await page.evaluate(() => scrollY), a = await mitte(page, 6, "[data-cockpit-eintrag]");
    if (finger) { await z.ab(a); await z.zu({ x: a.x, y: a.y - 200 }, 12); await z.hoch(); } else { await page.mouse.move(a.x, a.y); await page.mouse.wheel(0, 200); }
    await wartenBis(page, (y) => scrollY > y + 80, y, { timeout: 4000 }); await ruhig(page); return soll(await zahl(page) === vor && await page.locator("#cockpit-dossier").count() === 0, { vor, nach: await zahl(page) });
  });
  await step(`${name}: am Rand rollt es mit, bis weit über das Bild hinaus`, async () => {
    await page.locator("[data-auswahl-leiste] [data-auswahl-alle]").evaluate((e) => { if (e.dataset.auswahlAlle === "mixed") e.click(); }); await page.locator("[data-auswahl-leiste] [data-auswahl-alle]").click(); await wartenBis(page, () => document.querySelector("[data-vorgang-leiste]").dataset.vorgangLeiste === "0");
    await insBild(page, 6); const y = await page.evaluate(() => scrollY), a = await mitte(page, 6); await z.ab(a); await z.zu({ x: a.x, y: height - 6 }, 8); await wartenBis(page, () => Number(document.querySelector("[data-vorgang-leiste]").dataset.vorgangLeiste) >= 30, null, { timeout: 15000 }); await z.hoch(); await page.waitForTimeout(450);
    const g = await gewaehlt(page), y2 = await page.evaluate(() => scrollY); return soll(g[0] === 6 && g.length >= 30 && g.every((x, k) => x === 6 + k) && y2 > y + 300, { erster: g[0], n: g.length, y, y2 }) && `${g.length} gewählt`;
  });
  await step(`${name}: die Leiste bleibt beim Rollen im Bild, unter Pfad und Kopf, einzeilig, ohne ✦ und Ränder zu berühren`, async () => {
    await insBild(page, 40); const r = await page.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(), l = b(".vg-leiste"), p = b(".breadcrumb"), f = document.querySelector(".ki-fab")?.getBoundingClientRect(), karte = b("#cockpit-cases"), kreuzt = (q) => q && !(q.right <= l.left || q.left >= l.right || q.bottom <= l.top || q.top >= l.bottom), knoepfe = [...document.querySelectorAll(".vg-leiste button, .vg-leiste input")].filter((e) => e.getClientRects().length).map((e) => { const q = (e.closest("label") || e).getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), oben: document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)?.closest(".vg-leiste") !== null, raus: q.right > innerWidth || q.left < 0 }; });
      return { top: l.top, unten: l.bottom, pfad: p.bottom, hoehe: l.height, fab: kreuzt(f), breite: l.right <= karte.right + 1 && l.left >= karte.left - 1, knoepfe, quer: document.documentElement.scrollWidth - innerWidth }; });
    await foto("auswahl"); return soll(r.top >= r.pfad - 1 && r.top < r.pfad + 6 && r.hoehe <= 46 && !r.fab && r.breite && r.quer <= 0 && r.knoepfe.length >= 2 && r.knoepfe.every((k) => k.h >= 24 && k.w >= 24 && k.oben && !k.raus), r);
  });
  await step(`${name}: Leertaste stellt genau den einen Haken um, Umschalt+Klick wählt den Bereich`, async () => {
    await page.locator("[data-auswahl-leiste] [data-auswahl-alle]").click(); await page.locator("[data-auswahl-leiste] [data-auswahl-alle]").click(); await wartenBis(page, () => document.querySelector("[data-vorgang-leiste]").dataset.vorgangLeiste === "0"); await insBild(page, 10);
    await page.locator("[data-vorgang-haken]").nth(8).focus(); await page.keyboard.press("Space"); const eins = await gewaehlt(page); await page.locator("[data-vorgang-haken]").nth(12).click({ modifiers: ["Shift"] }); const fuenf = await gewaehlt(page); await page.locator("[data-vorgang-haken]").nth(11).click(); const ohne = await gewaehlt(page);
    return soll(eins.join() === "8" && fuenf.join() === "8,9,10,11,12" && ohne.join() === "8,9,10,12" && await page.evaluate(() => String(getSelection())) === "", { eins, fuenf, ohne });
  });
  await step(`${name}: Zusammenführen sagt zuerst, was mit den Dokumenten ist; „Rückgängig“ stellt Vorgänge und Verknüpfungen genau zurück`, async () => {
    const vor = await akte(page);
    await vorgangLeiste(page, "data-vorgang-zusammenfuehren"); const ziel = page.locator("[data-vorgang-ziel-wahl]"), bleibt = (await ziel.locator("option").first().innerText()).trim(); await foto("zusammen-wahl"); await page.locator("[data-vorgang-zusammenfuehren-los]").click();
    const d = page.locator(".page-dialog"); await d.waitFor(); const t = await d.innerText(); await foto("zusammen-frage"); await d.locator("button[type=submit]").click(); await meldung(page, /Alle Dokumente bleiben erhalten\. Sie liegen jetzt gemeinsam unter/).waitFor(); const nach = await akte(page), hoch = (await page.locator("[data-ordnen-meldung]").boundingBox()).height; await foto("zusammen-fertig");
    await page.locator("[data-ordnen-zurueck]").click(); await meldung(page, /wie vorher/).waitFor(); const z2 = await akte(page);
    return soll(t.includes(`Alle Dokumente bleiben erhalten. Sie liegen danach gemeinsam unter ‚${bleibt}‘. Die anderen gewählten Namen verschwinden aus der Liste. Mit ‚Rückgängig‘ holst du sie zurück.`) && !/Papierkorb/.test(t) && nach.offen === N - 3 && nach.docs === vor.docs && z2.rel === vor.rel && JSON.stringify(z2.stand) === JSON.stringify(vor.stand) && z2.docs === vor.docs && (name !== "handy" || hoch < 190), { hoch, t, offen: nach.offen, rel: z2.rel === vor.rel });
  });
  await step(`${name}: „Alle anhaken“ und „Erledigt“: 175 in EINEM Schreiben, flott; „Rückgängig“ holt jeden Stand zurück, nur der inzwischen geänderte bleibt`, async () => {
    await menuEintrag(page, "Vorgänge"); await page.locator("#cockpit-cases").waitFor(); const wort = (await page.locator(".vg-leiste .auswahl-alle").innerText()).trim(), vor = await akte(page);
    await page.locator("[data-auswahl-leiste] [data-auswahl-alle]").click(); await wartenBis(page, (n) => document.querySelector("[data-vorgang-leiste]").dataset.vorgangLeiste === String(n), N);
    const t0 = Date.now(); await page.locator("[data-vorgaenge-erledigt]").click(); await meldung(page, /^Alle Dokumente bleiben erhalten\. Die 175 Vorgänge gelten als fertig und stehen nicht mehr unter ‚aktuell‘\./).waitFor(); const ms = Date.now() - t0, nach = await akte(page), leer = await page.locator("#cockpit-cases .empty-state").innerText(); await foto("erledigt");
    const einer = Object.keys(vor.stand)[0]; await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.vorgangStatusSetzen(await f.browserVault(), id, "in_bearbeitung"); }, einer);
    await page.locator("[data-ordnen-zurueck]").click(); await meldung(page, /174 Vorgänge sind wie vorher\. 1 blieb, wie er ist: Er wurde inzwischen geändert\.|alles wie vorher/).waitFor(); const z2 = await akte(page);
    return soll(wort === "Alle anhaken" && nach.offen === 0 && nach.revision === vor.revision + 1 && nach.docs === vor.docs && nach.rel === vor.rel && /Gerade nichts aktuell/.test(leer) && JSON.stringify(z2.stand) === JSON.stringify({ ...vor.stand, [einer]: "in_bearbeitung" }) && z2.docs === vor.docs && ms < 5000, { wort, offen: nach.offen, rev: nach.revision - vor.revision, leer, einer: z2.stand[einer], ms }) && `${ms} ms`;
  });
  if (name === "tablet") await step("tablet: Ziehen bleibt flüssig (längster Takt unter 120 ms bei 175 Vorgängen)", async () => {
    await page.locator("[data-liste-mehr] button").click(); await insBild(page, 20); await page.evaluate(() => { window.__takt = []; let t = performance.now(); const f = (n) => { window.__takt.push(n - t); t = n; window.__taktAn = requestAnimationFrame(f); }; window.__taktAn = requestAnimationFrame(f); });
    const a = await mitte(page, 16), b = await mitte(page, 26); await z.ab(a); for (let k = 0; k < 4; k++) { await z.zu(b, 20); await z.zu(a, 20); } await z.hoch(); const l = await page.evaluate(() => { cancelAnimationFrame(window.__taktAn); return window.__takt.slice(1); }); const max = Math.round(Math.max(...l)); await page.waitForTimeout(450);
    return soll(max < 120, { max }) && `längster ${max} ms`;
  });
  await step(`${name}: Wegräumen: nur die Einträge gehen, danach derselbe Satz; im Papierkorb heißt die Gruppe „Vorgänge (ohne Dokumente)“; „Rückgängig“ stellt alles zurück`, async () => {
    const vor = await akte(page), s = page.locator('[data-sammelzeile="vorgaenge"]'); await page.waitForTimeout(900); /* die Zeile rechnet 0,4 s nach einer Änderung neu */ await s.locator("[data-sz-los]").click(); await s.locator("[data-sz-fertig]").waitFor(); const t = await s.innerText(), nach = await akte(page), korb = page.locator("[data-papierkorb] summary"); await korb.waitFor(); const k = await korb.innerText(); await s.locator("[data-sz-zurueck]").click(); await s.locator("[data-sz-zurueckgenommen]").waitFor(); const z2 = await akte(page);
    return soll(/Alle Dokumente bleiben in ihren Mappen\. Nur die Einträge in dieser Liste verschwinden\./.test(t) && !/Papierkorb/.test(t) && /Vorgänge \(ohne Dokumente\)/.test(k) && nach.offen < vor.offen && nach.docs === vor.docs && z2.rel === vor.rel && JSON.stringify(z2.stand) === JSON.stringify(vor.stand), { t, k, vor: vor.offen, nach: nach.offen });
  });
  await step(`${name}: keine Fehler in der Konsole`, async () => soll(!fehler.length, fehler.slice(0, 3)));
  await ctx.close();
} } catch (e) { fail("Ablauf", String(e?.stack || e).slice(0, 600)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary(`Vorgänge: Name, Mehrfachauswahl, Hinweise (2.28.169)${GEGEN ? ` · GEGEN=${GEGEN}` : ""}`));
