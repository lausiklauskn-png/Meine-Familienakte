// 2.28.146 „Doppelte suchen“ (Bibliothek › Filter): derselbe Brief zweimal gescannt wird gezeigt, zwei Formularbriefe (anderes Auto, anderer Tag) nie. Nichts ist
// vorausgewählt, alle auf einmal geht nicht, weg heißt „Aussortiert“, „Sind verschiedene Briefe“ kommt nicht wieder. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, HANDY, ready, footer, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { mkdirSync } from "node:fs";
const FOTOS = process.env.FOTOS; if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const app = await startApp(), browser = await launchBrowser();
try { for (const [name, geraet] of [["1280", DESKTOP], ["360", { ...HANDY, viewport: { width: 360, height: 740 } }]]) {
  const page = await (await browser.newContext(geraet)).newPage(); page.setDefaultTimeout(15000); await page.addInitScript(windowStub); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const ids = await page.evaluate(async () => { const f = window.__vaultFixture, v = await f.browserVault();
    const W = "Prüfstelle Beispielstadt Untersuchung Hauptuntersuchung Fahrzeug Halter Ergebnis ohne festgestellte Mängel Plakette zugeteilt nächste Vorführung spätestens Bremsen Beleuchtung Reifen Abgasuntersuchung bestanden Sachverständiger Unterschrift Gebühr einschließlich Umsatzsteuer Zahlung dankend erhalten Bericht aufbewahren Zulassungsstelle vorlegen";
    const neu = async (n, titel, datum, tag, kz, zusatz = "") => (await f.saveLocalDocument(v, new File([`${n} ${titel}`], n, { type: "text/plain" }), { category: "Fahrzeuge", documentDate: datum, notes: null, titel, textAuszug: `${W}${zusatz} Datum ${tag} Kennzeichen XX-AB ${kz} Nummer 4711${kz}` })).id;
    return { a: await neu("scan1.txt", "Prüfbericht · Prüfstelle Beispielstadt · 05.01.2015", "2015-01-05", "05.01.2015", "123"), b: await neu("scan2.txt", "Bericht vom zweiten Scan", "2015-01-05", "5. Januar 2015", "123", " verlesn"), c: await neu("scan3.txt", "Prüfbericht anderes Auto", "2016-02-09", "09.02.2016", "456") }; });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); await footer(page, "Dokumentenbibliothek");
  const f = page.locator("[data-doppelte-unterlagen]"), auf = async () => { const k = page.locator("[data-bibliothek-doppelte]"); if (!await k.isVisible().catch(() => false)) await page.locator("[data-bibliothek-filter-knopf]").click(); await k.click(); await f.waitFor(); await f.locator("[data-doppelte-liste], [data-doppelte-leer]").first().waitFor(); };
  await step(`${name}: der zweimal gescannte Brief steht als Gruppe da, der ähnliche Formularbrief nicht; nichts vorausgewählt; ohne Überlauf`, async () => {
    await auf(); const g = f.locator("[data-doppelt-gruppe]"), n = await g.count(), drin = await f.locator("[data-doppelt-weg]").evaluateAll((l) => l.map((x) => [x.getAttribute("data-doppelt-weg"), x.checked]));
    const mass = await f.evaluate((e) => ({ ueber: document.documentElement.scrollWidth - innerWidth, raus: [...e.querySelectorAll("button, small, input")].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < 0); }).length, hoch: [...e.querySelectorAll(".modal-actions button")].filter((x) => x.getBoundingClientRect().height > 32).length })); if (FOTOS) await page.screenshot({ path: `${FOTOS}/doppelte-unterlagen-${name}.png` });
    return soll(n === 1 && drin.length === 2 && drin.every(([id, an]) => id !== ids.c && !an) && mass.ueber <= 0 && !mass.raus && !mass.hoch, { n, drin, ids, mass });
  });
  await step(`${name}: Tipp auf den Titel zeigt den Brief über dem Fenster; danach ist die Liste noch da`, async () => {
    await f.locator(`[data-doppelt-ansehen="${ids.b}"]`).click(); const v = page.locator(".file-viewer, [data-datei-vorschau], .viewer-backdrop, [role=dialog]").filter({ hasNot: page.locator("[data-doppelte-liste]") }).last(); await v.waitFor();
    const oben = await v.evaluate((e) => { const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(40, r.height / 2)); return e.contains(x) || x?.contains(e); }); await page.keyboard.press("Escape"); await page.waitForTimeout(400); if (await v.isVisible().catch(() => false)) await v.getByRole("button", { name: /schließen/i }).first().click();
    return soll(oben && await f.isVisible(), { oben });
  });
  await step(`${name}: ohne Haken und mit allen Haken gesperrt, mit Grund; mit einem geht genau dieser nach „Aussortiert“`, async () => {
    const los = f.locator("[data-doppelte-los]"), grund = async () => { await los.click({ force: true }); const t = await page.locator("[data-gesperrt-grund]").last().innerText(); await page.waitForTimeout(100); return t; }; const g1 = await grund(); for (const id of [ids.a, ids.b]) await f.locator(`[data-doppelt-weg="${id}"]`).check(); const g2 = await los.getAttribute("title");
    await f.locator(`[data-doppelt-weg="${ids.a}"]`).uncheck(); await los.click(); await f.locator("[data-doppelte-meldung]").waitFor(); await f.locator("[data-doppelte-leer]").waitFor();
    const d = await page.evaluate(async () => { const x = window.__vaultFixture; return (await x.readLocalVaultData(await x.browserVault())).documents.map((y) => [y.id, !!y.aussortiert]); }); const weg = d.filter(([, w]) => w).map(([i]) => i).join();
    return soll(/anhaken/.test(g1) && /muss bleiben/.test(g2 || "") && weg === ids.b && [ids.a, ids.b, ids.c].every((i) => d.some(([x]) => x === i)), { g1, g2, d });
  });
  await step(`${name}: „Sind verschiedene Briefe“ wird gemerkt und kommt nicht wieder`, async () => {
    await page.evaluate(async (id) => { const x = window.__vaultFixture, h = await x.browserVault(), d = (await x.readLocalVaultData(h)).documents.find((y) => y.id === id); await x.saveLocalDocument(h, new File(["dritter Scan"], "scan4.txt", { type: "text/plain" }), { category: "Fahrzeuge", documentDate: "2015-01-05", notes: null, titel: "Dritter Scan", textAuszug: `${d.textAuszug} nochmal` }); }, ids.a);
    await f.getByRole("button", { name: "Schließen", exact: true }).click(); await auf(); const n1 = await f.locator("[data-doppelt-gruppe]").count(); await f.locator("[data-doppelt-getrennt]").click(); const n2 = await f.locator("[data-doppelt-gruppe]").count(); await f.getByRole("button", { name: "Schließen", exact: true }).click(); await auf(); const n3 = await f.locator("[data-doppelt-gruppe]").count();
    return soll(n1 === 1 && n2 === 0 && n3 === 0, { n1, n2, n3 });
  });
  await step(`${name}: keine Seitenfehler`, async () => soll(!errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, errors));
  await page.context().close();
} } catch (e) { fail("Ablauf", String(e?.message || e)); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Doppelte Unterlagen"));
