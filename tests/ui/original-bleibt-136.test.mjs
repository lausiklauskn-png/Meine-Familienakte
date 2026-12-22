// „Original bleibt“ (2.28.136, HS5): beim ersten Zurückspeichern bleibt die bisherige Datei als Original am Eintrag. Gezeigt wird die
// bearbeitete Fassung; Original ansehen, teilen, wiederherstellen (mit Rückfrage). Der Abgleich über Festplatte/Netz und das Paket tragen
// beide Dateien; auch die auf dem anderen Gerät neu bearbeitete Fassung kommt an. Alles erfunden.
// Gegenprobe GEGEN=1 (__originalBleibtAus = Stand 2.28.135): kein Original am Eintrag → ROT.
import { mkdirSync } from "node:fs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { karteOeffnen } from "./_bibliothek.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, fail, summary, soll, check, collectErrors } from "./_harness.mjs";

const PASSWORT = "Herbstlaub-Platte-2026", TITEL = "Mietvertrag Probe", GEGEN = !!process.env.GEGEN, FOTO = process.env.FOTO;
const app = await startApp(), browser = await launchBrowser();
const pdf = (t) => `%PDF-1.4\n${t}\n%%EOF`;
const neu = async (stubs, groesse = DESKTOP) => {
  const ctx = await browser.newContext({ ...groesse, serviceWorkers: "block", acceptDownloads: true, locale: "de-DE" });
  await ctx.addInitScript(`${stubs}\ntry{localStorage.setItem('familienakte-abgleich-zeigen','an');localStorage.setItem('familienakte-probe-beispiele','bleiben')}catch{}${GEGEN ? "\nwindow.__originalBleibtAus = true;" : ""}`);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); return { ctx, page, errors: collectErrors(page) };
};
const laden = async (page) => { await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); };
const anlegen = (page, inhalt) => page.evaluate(async ([inhalt, titel]) => { const f = window.__vaultFixture, h = await f.browserVault(); await f.seedSampleFamily(h, { force: true });
  return (await f.saveLocalDocument(h, new File([inhalt], "Mietvertrag_Probe.pdf", { type: "application/pdf" }), { category: "Wohnen & Haus", documentDate: "2026-03-01", notes: null, titel })).id; }, [inhalt, TITEL]);
const bearbeiten = (page, inhalt) => page.evaluate(async ([inhalt, titel]) => { const f = window.__vaultFixture, h = await f.browserVault(), d = (await f.readLocalVaultData(h)).documents.find((x) => x.titel === titel);
  const { quelle } = await f.beginLocalPdfEdit(h, d.id); await f.saveLocalPdfEdit(h, quelle, new File([inhalt], "b.pdf", { type: "application/pdf" })); }, [inhalt, TITEL]);
/** was dieses Gerät als gezeigte Fassung und als Original liest */
const stand = (page) => page.evaluate(async (titel) => { const f = window.__vaultFixture, h = await f.browserVault(), d = (await f.readLocalVaultData(h)).documents.filter((x) => x.titel === titel);
  const lies = async (g) => { try { return (await (await g()).text()).split("\n")[1]; } catch (e) { return `Fehler: ${e.message}`; } };
  return { n: d.length, gezeigt: await lies(() => f.readLocalDocumentFile(h, d[0].id)), original: d[0].original ? await lies(() => f.readLocalOriginal(h, d[0].id)) : "keins" }; }, TITEL);

const oberflaeche = async () => {
  const { ctx, page, errors } = await neu(capacitorStub); await laden(page); const id = await anlegen(page, pdf("QUELLE"));
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await step("Unbearbeitet: keine Original-Zeile. Nach dem Zurückspeichern steht sie da, gezeigt wird die bearbeitete Fassung", async () => {
    const k0 = await karteOeffnen(page, TITEL); soll(!(await k0.locator("[data-original]").count()), "Zeile schon vor der Bearbeitung");
    await bearbeiten(page, pdf("BEARBEITET")); await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    const k = await karteOeffnen(page, TITEL), z = k.locator("[data-original]"); await z.waitFor({ timeout: 8000 });
    const s = await stand(page), h = await z.locator("[data-original-tat]").evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().height)));
    if (FOTO) { mkdirSync(FOTO, { recursive: true }); for (const [w, ho] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: ho }); await page.waitForTimeout(600); await z.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/original-bleibt-${w}.png` }); } await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(400); }
    return soll(s.gezeigt === "BEARBEITET" && s.original === "QUELLE" && s.n === 1 && h.length === 3 && h.every((x) => x >= 24 && x <= 32) && /Original bleibt/.test(await z.innerText()), { s, h });
  });
  await step("Original teilen gibt die unveränderte Datei weiter, ansehen öffnet sie", async () => {
    const z = page.locator(`[data-original="${id}"]`).first(); await z.locator('[data-original-tat="teilen"]').click();
    await page.waitForFunction(() => (window.__capState.geteilt || []).length === 1); const g = await page.evaluate(() => window.__capState.geteilt[0]);
    await z.locator('[data-original-tat="ansehen"]').click(); await page.waitForFunction(() => /Original – Mietvertrag_Probe\.pdf/.test(document.body.textContent));
    await page.keyboard.press("Escape"); return soll(JSON.stringify(g).includes("Mietvertrag_Probe.pdf") && (g.groesse ?? g.size ?? g.bytes ?? 0) === pdf("QUELLE").length, g);
  });
  await step("360 px: die Zeile läuft nicht über", async () => {
    await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(500);
    const b = await page.locator(`[data-original="${id}"]`).first().evaluate((e) => ({ hoch: Math.round(e.getBoundingClientRect().height), rechts: Math.round(Math.max(...[...e.children].map((x) => x.getBoundingClientRect().right))), rand: Math.round(e.parentElement.getBoundingClientRect().right) }));
    await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(300); return soll(b.hoch <= 36 && b.rechts <= b.rand && b.rechts <= 360, b);
  });
  await step("Wiederherstellen fragt nach; „Abbrechen“ ändert nichts, das Ja zeigt wieder das Original", async () => {
    const z = page.locator(`[data-original="${id}"]`).first(), tat = z.locator('[data-original-tat="zurueck"]');
    await tat.click(); const dlg = page.locator("[role=dialog], [role=alertdialog]").filter({ hasText: "wiederherstellen" }); await dlg.waitFor(); const text = await dlg.innerText();
    await dlg.getByRole("button", { name: "Abbrechen" }).click(); const a = await stand(page);
    await tat.click(); await dlg.waitFor(); await dlg.getByRole("button").filter({ hasNotText: "Abbrechen" }).last().click();
    await page.waitForFunction((id) => !document.querySelector(`[data-original="${id}"]`), id); const b = await stand(page);
    return soll(/bearbeitete Fassung wird entfernt/.test(text) && a.gezeigt === "BEARBEITET" && a.original === "QUELLE" && b.gezeigt === "QUELLE" && b.original === "keins", { a, b });
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | ")); await ctx.close();
};

const abgleichen = async (page, knopf = true) => {
  if (knopf) await page.locator("[data-laufwerk-abgleichen]").click();
  const ab = page.locator("[data-laufwerk-abgleich]"); await ab.waitFor({ timeout: 120000 }); await ab.locator("[data-laufwerk-los-abgleich]").click();
  const ende = Date.now() + 120000; while (await ab.count()) { if (await ab.locator(".form-error").count()) throw new Error(await ab.locator(".form-error").innerText()); if (Date.now() > ende) throw new Error("Abgleich blieb offen"); await page.waitForTimeout(300); }
};
const platte = () => step("Festplatte/Netz: Gerät 2 bekommt Original und bearbeitete Fassung; bearbeitet Gerät 2 weiter, bekommt Gerät 1 die neue Fassung und behält das Original", async () => {
  const stubs = `${capacitorStub}\n${ordnerStub("android")}`, a = await neu(stubs), b = await neu(stubs);
  await laden(a.page); await anlegen(a.page, pdf("QUELLE")); await a.page.reload({ waitUntil: "networkidle" }); await ready(a.page); await vaultFixture(a.page);
  await footer(a.page, "Tresor & Backup"); await a.page.locator("[data-laufwerk-vorbereiten]").click();
  const d = a.page.locator("[data-laufwerk-vorbereiten-dialog]"); await d.locator("[data-laufwerk-name]").fill("Reise-SSD"); await d.locator("[data-passwort]").fill(PASSWORT); await d.locator("[data-passwort-wieder]").fill(PASSWORT); await d.locator("[data-laufwerk-los]").click();
  const blatt = a.page.locator("[data-notfallblatt]"); await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click(); await abgleichen(a.page, false);
  await b.page.goto(app.base, { waitUntil: "networkidle" }); await b.page.waitForSelector(".site-brand-version", { timeout: 120000 }); await vaultFixture(b.page);
  const tragen = async (von, nach, name) => { const p = await von.evaluate(() => window.__ordnerSichern()); await nach.evaluate(([x, n]) => window.__ordnerEinsetzen(x, n), [p, name]); };
  await tragen(a.page, b.page, "T9"); await footer(b.page, "Tresor & Backup"); await b.page.locator("[data-laufwerk-verbinden]").click();
  const pw = b.page.locator("[data-sicherung-passwort-dialog]"); await pw.locator("[data-zugang-wert]").fill(PASSWORT); await pw.locator("[data-zugang-los]").click(); await abgleichen(b.page, false);
  const s0 = await stand(b.page); // unbearbeitet auf beiden
  await bearbeiten(a.page, pdf("EINS")); await tragen(b.page, a.page, "T1"); await abgleichen(a.page); await tragen(a.page, b.page, "T9"); await abgleichen(b.page); const s1 = await stand(b.page);
  await bearbeiten(b.page, pdf("ZWEI")); await abgleichen(b.page); await tragen(b.page, a.page, "T1"); await abgleichen(a.page); const s2 = await stand(a.page), s3 = await stand(b.page);
  await a.ctx.close(); await b.ctx.close();
  return soll(s0.gezeigt === "QUELLE" && s0.original === "keins" && s1.gezeigt === "EINS" && s1.original === "QUELLE" && s2.gezeigt === "ZWEI" && s2.original === "QUELLE" && s3.gezeigt === "ZWEI" && s3.original === "QUELLE" && [s0, s1, s2, s3].every((s) => s.n === 1), { s0, s1, s2, s3 });
});
const paket = () => step("Paket per Teilen: ein neues Gerät bekommt Original und bearbeitete Fassung", async () => {
  const a = await neu(""), b = await neu("");
  await laden(a.page); await anlegen(a.page, pdf("QUELLE")); await bearbeiten(a.page, pdf("EINS")); await a.page.reload({ waitUntil: "networkidle" }); await ready(a.page); await vaultFixture(a.page);
  await footer(a.page, "Tresor & Backup"); await a.page.locator("[data-paket-erstellen]").click(); const d = a.page.locator("[data-paket-dialog]"); await d.locator("[data-paket-ziel]").selectOption("neu");
  await d.locator("[data-passwort]").fill(PASSWORT); await d.locator("[data-passwort-wieder]").fill(PASSWORT); await d.locator("[data-paket-los]").click();
  const blatt = a.page.locator("[data-notfallblatt]"); await blatt.locator("[data-notfall-bestaetigung] input").check({ timeout: 60000 }); await blatt.locator("[data-notfall-fertig]").click(); await a.page.waitForFunction(() => Boolean(window.__faPaket), null, { timeout: 120000 });
  const r = await a.page.evaluate(async () => { const f = window.__faPaket; return { name: f.name, bytes: Array.from(new Uint8Array(await f.arrayBuffer())) }; });
  await b.page.goto(app.base, { waitUntil: "networkidle" }); await b.page.waitForSelector(".site-brand-version", { timeout: 120000 }); await vaultFixture(b.page); await footer(b.page, "Tresor & Backup");
  await b.page.locator("[data-paket-datei]").setInputFiles({ name: r.name, mimeType: "application/octet-stream", buffer: Buffer.from(r.bytes) });
  const pw = b.page.locator("[data-sicherung-passwort-dialog]"); await pw.locator("input[type=password]").first().fill(PASSWORT); await pw.locator("[data-zugang-los]").click();
  await b.page.locator("[data-paket-los-einlesen]").click({ timeout: 60000 }); await b.page.waitForFunction(() => !document.querySelector("[data-paket-vorschau]"), null, { timeout: 120000 }); const s = await stand(b.page);
  await a.ctx.close(); await b.ctx.close(); return soll(s.n === 1 && s.gezeigt === "EINS" && s.original === "QUELLE", s);
});
const wege = { oberflaeche, platte, paket }; // WEG=platte: nur diesen
for (const r of await Promise.allSettled((process.env.WEG ? [process.env.WEG] : Object.keys(wege)).map((w) => wege[w]()))) if (r.status === "rejected") fail("Ablauf", String(r.reason?.message || r.reason).split("\n")[0]);
await browser.close(); await app.stop();
process.exit(summary("Original bleibt (2.28.136)"));
