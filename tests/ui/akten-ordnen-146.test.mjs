// 2.28.146 „Akten“ (Klaus' Gerätetest mit einer Person und vielen Unterlagen: Person 0, „Familie gemeinsam“ 175): Person › Bereich › Art mit den Zahlen der Bibliothek;
// „n Unterlagen gehören niemandem“ mit Vorschau und Rückgängig; markieren, ziehen und Menü wie im Explorer, mit echter Maus und echten Touch-Ereignissen. 1 Person, 600 Unterlagen, erfunden.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bestandAnlegen, oeffnen } from "./_bestand-600.mjs";
const FOTOS = process.env.FOTOS; if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const app = await startApp(); let browser; const NUR = process.env.NUR_FALL || "";
const fall = (n, f) => NUR && !n.includes(NUR) ? undefined : step(n, f);

/** 600 Unterlagen, eine Person: 510 bei ihr, 90 ohne Person; davon 2 mit einem anderen Namen. */
async function bestand(page) {
  await bestandAnlegen(page, app.base);
  await page.evaluate(async () => {
    const h = await window.__vaultFixture.browserVault(), ordner = await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("00_Register"), datei = await ordner.getFileHandle("Familienakte_Register.json"), i = JSON.parse(await (await datei.getFile()).text());
    const am = "2026-12-01T08:00:00.000Z"; i.records.push({ id: "PERS-000001", recordType: "person", createdAt: am, updatedAt: am, status: "aktiv", source: "Probe", notes: null, data: { displayName: "Erika Probe" } }); i.sequences = { ...i.sequences, person: 1, PERS: 1 };
    i.documents.forEach((d, k) => { if (k < 510) i.relations.push({ id: crypto.randomUUID(), fromType: "document", fromId: d.id, toType: "person", toId: "PERS-000001", relationType: "betrifft", createdAt: am, source: "Probe", notes: null }); });
    i.documents[520].notes += " · Person: Bernd Fremdmann"; i.documents[521].textAuszug = `Musterfirma GmbH · Musterweg 1 · 12345 Musterstadt\n\nHerrn\nKonrad Andersmann\nBeispielweg 3\n12345 Musterstadt\n\nSehr geehrter Herr Andersmann,\nanbei Ihre Unterlagen.`;
    i.revision = (i.revision || 0) + 1; const w = await datei.createWritable(); await w.write(JSON.stringify(i)); await w.close();
  });
  await oeffnen(page, app.base, 600); await vaultFixture(page);
}
const register = (page) => page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h), u = await f.vorbildUnterlagen(h); return { docs: d.documents.map((x) => ({ id: x.id, category: x.category, notes: x.notes, weg: !!x.aussortiert })), rel: d.relations.map((r) => `${r.fromId}|${r.toId}|${r.relationType}`).sort(), u: Object.fromEntries(u.map((x) => [x.id, { person: x.person, bereich: x.bereich, art: x.art, absender: x.absender, hand: x.vonHand || {} }])) }; });
const zuPersonen = async (page) => { await page.evaluate(() => { location.hash = "#family"; }); await page.locator("[data-akten-baum]").first().waitFor(); };
const zahl = async (page, key) => Number(await page.locator(`[data-akten-links] [data-akten-zahl="${key}"]`).innerText());
const meldung = (page) => page.locator("[data-ordnen-meldung]");
const warteMeldung = async (page, re) => { await page.waitForFunction((s) => [...document.querySelectorAll("[data-ordnen-meldung]")].some((t) => new RegExp(s).test(t.innerText)), re.source, { timeout: 20000 }); return (await meldung(page).innerText()).replace(/\s+/g, " "); };
const mitte = async (l) => { const b = await l.boundingBox(); return [b.x + Math.min(b.width / 2, 120), b.y + b.height / 2]; };
async function maus(page, von, nach, { halten = 0 } = {}) { const [a, b] = await mitte(von); await page.mouse.move(a, b); await page.mouse.down(); await page.mouse.move(a + 8, b + 3, { steps: 2 }); const [c, d] = await mitte(typeof nach === "function" ? await nach() : nach); await page.mouse.move(c, d, { steps: 12 }); await page.waitForTimeout(halten || 60); await page.mouse.up(); }
/** Knoten antippen und warten, bis nichts mehr rollt (die rechte Seite rollt sanft ins Bild) */
const steht = (page) => page.evaluate(async () => { let a = "", n = 0; while (n < 6) { await new Promise((r) => setTimeout(r, 50)); const r = document.querySelector("[data-personen-rechts]")?.getBoundingClientRect(), b = `${scrollY}|${r?.top}|${r?.height}`; n = b === a ? n + 1 : 0; a = b; } });
const waehle = async (page, key) => { await page.locator(`[data-akten-links] [data-akten-knoten="${key}"] .akten-name`).click(); await steht(page); };
const P = "p:PERS-000001", dok = (page, id) => page.locator(`[data-akten-datei="${id}"]`);

for (const [breite, hoehe] of [[1000, 700], [2000, 1125]]) {
  browser = await launchBrowser(); const page = await (await browser.newContext({ viewport: { width: breite, height: hoehe }, locale: "de-DE" })).newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  try {
    await bestand(page);
    await fall(`${breite}: Baum Person › Bereich › Art mit denselben Zahlen wie die Kacheln der Bibliothek; „Familie gemeinsam“ gibt es nicht mehr; öffnet flott`, async () => {
      await page.evaluate(() => { location.hash = "#documents"; }); await page.locator("[data-bereich-kachel]").first().waitFor(); const start = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-bereich-kachel]")].map((e) => [e.dataset.bereichKachel, parseInt(e.querySelector("small").textContent, 10)])));
      const t0 = Date.now(); await zuPersonen(page); const ms = Date.now() - t0;
      const p = await zahl(page, P), o = await zahl(page, "ohne"); await page.locator('[data-akten-links] [data-akten-klapp="ohne"]').click();
      const je = {}; for (const b of Object.keys(start)) je[b] = await zahl(page, `${P}/b:${b}`) + await zahl(page, `ohne/b:${b}`);
      await page.locator(`[data-akten-links] [data-akten-klapp="${P}/b:Haus & Wohnung"]`).click(); const arten = await page.locator(`[data-akten-links] [data-akten-knoten^="${P}/b:Haus & Wohnung/a:"] .akten-name`).allInnerTexts();
      if (FOTOS && breite === 1000) await page.screenshot({ path: `${FOTOS}/akten-1000.png` });
      const text = await page.locator("[data-personen-ansicht]").innerText();
      return soll(p === 510 && o === 90 && Object.keys(start).length >= 5 && Object.entries(start).every(([b, n]) => je[b] === n) && arten.join() === "Rechnung" && !/Familie gemeinsam|ohne Akte/.test(text) && ms < 3000, { p, o, start, je, arten, ms }) && `${ms} ms`;
    });
    await fall(`${breite}: „90 Unterlagen gehören niemandem“: andere Namen stehen oben und sind nicht angehakt; Zuordnen ändert nur die Person; Rückgängig genau zurück`, async () => {
      await zuPersonen(page); const z = page.locator('[data-sammelzeile="ohne-person"]'); await z.waitFor(); const satz = await z.locator("[data-sz-satz]").innerText(), vor = await register(page);
      await z.locator("[data-sz-ansehen]").click(); const ab = await z.locator("[data-sz-eintrag]").evaluateAll((l) => l.filter((e) => !e.querySelector("input").checked).map((e) => [e.dataset.szEintrag, e.innerText.replace(/\s+/g, " ")]));
      if (FOTOS && breite === 1000) await page.screenshot({ path: `${FOTOS}/ohne-person-1000.png` });
      await z.locator("[data-sz-los]").click(); await z.locator("[data-sz-fertig]").waitFor(); const nach = await register(page), p = await zahl(page, P); await z.locator("[data-sz-zurueck]").click(); await z.locator("[data-sz-zurueckgenommen]").waitFor(); const zurueck = await register(page);
      const fremd = nach.u["probe-dok-520"].person === null && nach.u["probe-dok-521"].person === null;
      return soll(/^90 Unterlagen gehören niemandem/.test(satz) && ab.length === 2 && /Bernd Fremdmann/.test(ab[0][1] + ab[1][1]) && /Andersmann/.test(ab[0][1] + ab[1][1]) && p === 598 && fremd && JSON.stringify(nach.docs) === JSON.stringify(vor.docs) && JSON.stringify(zurueck.rel) === JSON.stringify(vor.rel), { satz, ab, p, fremd });
    });
    await fall(`${breite}: Strg und Umschalt markieren; drei mit der Maus auf einen Bereich ziehen ändert nur den Bereich, gilt als von Hand; Rückgängig stellt alles her`, async () => {
      await zuPersonen(page); await waehle(page, `${P}/b:Versicherungen`); const ids = await page.locator("[data-akten-datei]").evaluateAll((l) => l.map((e) => e.dataset.aktenDatei));
      await dok(page, ids[0]).locator("small").click(); await dok(page, ids[3]).locator("small").click({ modifiers: ["Shift"] }); await dok(page, ids[2]).locator("small").click({ modifiers: ["Control"] });
      const an = await page.locator("[data-akten-datei].gewaehlt").evaluateAll((l) => l.map((e) => e.dataset.aktenDatei)), vor = await register(page), drei = [ids[0], ids[1], ids[3]], z = `${P}/b:Energie & Versorgung`, n0 = await zahl(page, z);
      const [x, y] = await mitte(dok(page, ids[1]).locator("small")); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 6, y + 3); await page.mouse.move(x - 20, y + 10, { steps: 3 }); const geist = await page.locator(".zf-geist").innerText();
      const [zx, zy] = await mitte(page.locator(`[data-akten-links] [data-akten-knoten="${z}"]`)); await page.mouse.move(zx, zy, { steps: 10 }); const drueber = await page.locator("[data-zf-drueber]").getAttribute("data-akten-knoten"); if (FOTOS && breite === 1000) await page.screenshot({ path: `${FOTOS}/ziehen-1000.png` }); await page.mouse.up();
      const text = await warteMeldung(page, /3 Unterlagen: Bereich Energie & Versorgung/), nach = await register(page), n1 = await zahl(page, z);
      const recht = drei.every((id) => nach.u[id].bereich === "Energie & Versorgung" && nach.u[id].hand.bereich && nach.u[id].absender === vor.u[id].absender && nach.u[id].person === vor.u[id].person && nach.u[id].art === vor.u[id].art), sonst = Object.keys(vor.u).filter((id) => !drei.includes(id)).every((id) => JSON.stringify(vor.u[id]) === JSON.stringify(nach.u[id]));
      await meldung(page).getByRole("button", { name: "Rückgängig" }).click(); await warteMeldung(page, /Rückgängig gemacht/); const r = await register(page);
      return soll(an.join() === drei.join() && /3 Unterlagen/.test(geist) && drueber === z && /Rückgängig/.test(text) && n1 === n0 + 3 && recht && sonst && JSON.stringify(r.docs) === JSON.stringify(vor.docs) && !r.u[drei[0]].hand.bereich, { an, geist, drueber, text, n0, n1, recht, sonst }) && text;
    });
    await fall(`${breite}: auf eine Art (über dem Bereich warten klappt ihn auf) = Bereich und Art; auf die Person = nur Person`, async () => {
      await zuPersonen(page); await waehle(page, `${P}/b:Versicherungen`); const id = await page.locator("[data-akten-datei]").first().getAttribute("data-akten-datei"), vor = await register(page), b = `${P}/b:Verträge & Abonnements`;
      const [x, y] = await mitte(dok(page, id).locator("small")); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 9, y); const [bx, by] = await mitte(page.locator(`[data-akten-links] [data-akten-knoten="${b}"]`)); await page.mouse.move(bx, by, { steps: 8 });
      const art = page.locator(`[data-akten-links] [data-akten-knoten="${b}/a:Angebot"]`); await art.waitFor(); const [ax, ay] = await mitte(art); await page.mouse.move(ax, ay, { steps: 4 }); await page.mouse.up(); const t1 = await warteMeldung(page, /Bereich Verträge & Abonnements, Art Angebot/), n1 = await register(page);
      await waehle(page, "ohne"); const o = await page.locator("[data-akten-datei]").first().getAttribute("data-akten-datei"); await maus(page, dok(page, o).locator("small"), page.locator(`[data-akten-links] [data-akten-knoten="${P}"]`)); const t2 = await warteMeldung(page, /1 Unterlage: Person Erika Probe/), n2 = await register(page);
      return soll(n1.u[id].bereich === "Verträge & Abonnements" && n1.u[id].art === "Angebot" && n1.u[id].hand.art && n1.u[id].absender === vor.u[id].absender && n2.u[o].person === "PERS-000001" && n2.u[o].bereich === vor.u[o].bereich && n2.u[o].hand.person, { t1, t2, a: n1.u[id], b: n2.u[o] });
    });
    await fall(`${breite}: Vorgang bekommt die Unterlage dazu; Esc beim Ziehen und Loslassen daneben ändern nichts`, async () => {
      await zuPersonen(page); await waehle(page, "ohne"); const id = await page.locator("[data-akten-datei]").nth(3).getAttribute("data-akten-datei"); await page.locator('[data-akten-links] [data-akten-abschnitt-klapp="vorgaenge"]').click(); const v = page.locator('[data-akten-links] [data-akten-knoten^="v:"]').first(); await v.evaluate((e) => { const l = e.closest("[data-akten-links]"); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - l.clientHeight / 2; }); await steht(page); /* Mitte: am Rand rollt die Liste beim Ziehen mit */ const key = await v.getAttribute("data-akten-knoten"), vor = await register(page);
      const [x, y] = await mitte(dok(page, id).locator("small")), [vx, vy] = await mitte(v); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(vx, vy, { steps: 8 }); await page.keyboard.press("Escape"); const geist = await page.locator(".zf-geist").count(); await page.mouse.up(); await maus(page, dok(page, id).locator("small"), page.locator("[data-akten-titel]")); await page.waitForTimeout(400); const gleich = JSON.stringify((await register(page)).rel) === JSON.stringify(vor.rel);
      await maus(page, dok(page, id).locator("small"), v); await warteMeldung(page, /1 Unterlage: Vorgang/); const nach = await register(page);
      return soll(!geist && gleich && nach.rel.length === vor.rel.length + 1 && nach.rel.includes(`${id}|${key.slice(2)}|gehört zu`) && JSON.stringify(nach.u[id]) === JSON.stringify(vor.u[id]), { geist, gleich, n: nach.rel.length - vor.rel.length });
    });
    await fall(`${breite}: rechte Maustaste zeigt Öffnen, Bearbeiten, Verschieben nach …, Löschen; „Verschieben nach …“ mit Suche; Löschen in den Papierkorb und Rückgängig`, async () => {
      await zuPersonen(page); await waehle(page, "ohne"); const ids = await page.locator("[data-akten-datei]").evaluateAll((l) => l.slice(5, 7).map((e) => e.dataset.aktenDatei)), vor = await register(page);
      await dok(page, ids[0]).locator("small").click({ button: "right" }); const m = page.locator("[data-kontext-menue]"); await m.waitFor(); const punkte = await m.locator("[role=menuitem]").allInnerTexts(); if (FOTOS && breite === 1000) await page.screenshot({ path: `${FOTOS}/menue-1000.png` });
      await m.locator('[data-kontext="verschieben"]').click(); const f = page.locator("[data-verschieben-fenster]"); await f.locator("[data-verschieben-suche]").fill("haus"); await f.locator('[data-akten-knoten="z/b:Haus & Wohnung"] .akten-name').click(); await warteMeldung(page, /1 Unterlage: Bereich Haus & Wohnung|Liegt schon dort: Bereich Haus/); const n1 = await register(page);
      await dok(page, ids[0]).locator("[data-akten-wahl]").check(); await dok(page, ids[1]).locator("[data-akten-wahl]").check(); await dok(page, ids[1]).locator("small").click({ button: "right" }); await m.locator('[data-kontext="loeschen"]').click(); const frage = page.locator(".modal, dialog").filter({ hasText: "löschen?" }).last(); await frage.waitFor(); await frage.getByRole("button").filter({ hasNotText: /Abbrechen/ }).last().click();
      await warteMeldung(page, /2 Unterlagen im Papierkorb/); const n2 = await register(page); await meldung(page).getByRole("button", { name: "Rückgängig" }).click(); await warteMeldung(page, /Rückgängig gemacht/); const n3 = await register(page);
      return soll(punkte.map((t) => t.trim()).join("|") === "Öffnen|Bearbeiten|Verschieben nach …|Löschen (Papierkorb)" && n1.u[ids[0]].bereich === "Haus & Wohnung" && n2.docs.filter((d) => d.weg).map((d) => d.id).sort().join() === [...ids].sort().join() && !n3.docs.some((d) => d.weg) && vor.docs.length === n3.docs.length, { punkte });
    });
    await fall(`${breite}: alles mit der Tastatur: Umschalt+F10 am Titel, Pfeile, Enter; Esc gibt den Fokus zurück; Bearbeiten öffnet das Formular in der Bibliothek`, async () => {
      await zuPersonen(page); await waehle(page, "ohne"); const id = await page.locator("[data-akten-datei]").nth(8).getAttribute("data-akten-datei"), t = page.locator(`[data-akten-oeffnen="${id}"]`); await t.focus(); await page.keyboard.press("Shift+F10"); const m = page.locator("[data-kontext-menue]"); await m.waitFor(); await page.keyboard.press("Escape"); await m.waitFor({ state: "detached" }); const zurueck = await t.evaluate((e) => document.activeElement === e);
      await page.keyboard.press("Shift+F10"); await m.waitFor(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await page.locator("[data-umbenennen-form]").waitFor(); const titel = await page.locator("[data-umbenennen-titel]").inputValue();
      return soll(zurueck && titel.length > 5, { zurueck, titel });
    });
    await fall(`${breite}: Bibliothek: Strg markiert, Ziehen zeigt die Tafel mit den Zielen gegenüber, Ablegen auf einen Bereich; Tipp auf den Titel öffnet weiter`, async () => {
      await page.evaluate(() => { location.hash = "#documents"; }); await page.locator("[data-bibliothek-zeile]").first().waitFor(); if (await page.locator("[data-bibliothek-liste-schliessen]").count()) await page.locator("[data-bibliothek-liste-schliessen]").click(); const z = page.locator("[data-bibliothek-neueste] [data-bibliothek-zeile]"), ids = await z.evaluateAll((l) => l.slice(0, 2).map((e) => e.dataset.bibliothekZeile)); const t = (i) => z.nth(i).locator(".library-zeile-datum");
      await t(0).click({ modifiers: ["Control"] }); await t(1).click({ modifiers: ["Control"] }); const tafel0 = await page.locator("[data-ziel-tafel]").isVisible(); const [x, y] = await mitte(t(1)); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 9, y + 2, { steps: 3 }); const tafel = page.locator("[data-ziel-tafel]"); await tafel.waitFor();
      const ziel = tafel.locator('[data-akten-knoten="z/b:Garten & Grundstück"]'); await ziel.scrollIntoViewIfNeeded(); const [c, d] = await mitte(ziel); await page.mouse.move(c, d, { steps: 8 }); if (FOTOS && breite === 1000) await page.screenshot({ path: `${FOTOS}/bibliothek-ziehen-1000.png` }); await page.mouse.up(); await warteMeldung(page, /2 Unterlagen: Bereich Garten & Grundstück/); const n = await register(page);
      return soll(!tafel0 && ids.every((id) => n.u[id].bereich === "Garten & Grundstück") && !await tafel.isVisible(), { tafel0, ids });
    });
    await fall(`${breite}: Zug über 600 Unterlagen ruckelt nicht (alle markiert, längster Bildabstand)`, async () => {
      await zuPersonen(page); await waehle(page, P); await page.locator('[data-akten-links] [data-akten-abschnitt-klapp="vorgaenge"]').isVisible();
      await waehle(page, "ohne"); await page.locator('[data-akten-dateien]').waitFor(); await page.locator("[data-personen-rechts] .vorbild-alle-haken input, [data-personen-rechts] .auswahl-leiste input[type=checkbox]").first().check(); await page.evaluate(() => { window.__b = []; let l = performance.now(); const f = (t) => { window.__b.push(t - l); l = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
      const [x, y] = await mitte(page.locator("[data-akten-datei]").first().locator("small")); await page.mouse.move(x, y); await page.mouse.down(); for (let i = 0; i < 40; i++) await page.mouse.move(x - i * 12, y + (i % 10) * 20); await page.keyboard.press("Escape"); await page.mouse.up(); const m = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return Math.round(Math.max(...window.__b)); });
      return soll(m < 250, { m }) && `${m} ms`;
    });
    await fall(`${breite}: keine Seitenfehler`, async () => soll(!errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, errors));
  } catch (e) { fail(`Ablauf ${breite}`, String(e?.stack || e).slice(0, 600)); } finally { await browser.close(); }
}

// Handy 360 px mit echten Touch-Ereignissen (CDP)
browser = await launchBrowser(); try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE" }), page = await ctx.newPage(); page.setDefaultTimeout(20000); await bestand(page); const cdp = await ctx.newCDPSession(page);
  const finger = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const zuOhne = async () => { await zuPersonen(page); await page.locator('[data-akten-links] [data-akten-knoten="ohne"] .akten-name').tap(); await page.locator("[data-akten-dateien]").waitFor(); await page.locator("[data-akten-dateien]").scrollIntoViewIfNeeded(); await page.waitForTimeout(500); };
  await fall("360: Wischen rollt die Liste und hebt nichts an; nichts ragt hinaus", async () => {
    await zuOhne(); const l = page.locator("[data-akten-dateien]"), [x] = await mitte(l), b = await l.boundingBox(), y = Math.min(b.y + b.height - 30, 700); await finger("touchStart", x, y); for (let i = 1; i <= 10; i++) { await finger("touchMove", x, y - i * 18); await page.waitForTimeout(16); } const geist = await page.locator(".zf-geist").count(); await finger("touchEnd"); await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ oben: document.querySelector("[data-akten-dateien]").scrollTop + scrollY, ueber: document.documentElement.scrollWidth - innerWidth })); if (FOTOS) await page.screenshot({ path: `${FOTOS}/akten-360.png` });
    return soll(!geist && r.oben > 0 && r.ueber <= 0, { geist, ...r });
  });
  await fall("360: lange drücken und loslassen = Menü; lange drücken und ziehen zeigt die Tafel, am Rand rollt sie mit, Ablegen ändert den Bereich; Rückgängig", async () => {
    await zuOhne(); const zeile = page.locator("[data-akten-datei]").nth(1); await zeile.scrollIntoViewIfNeeded(); const id = await zeile.getAttribute("data-akten-datei"), vor = await register(page), [x, y] = await mitte(zeile.locator(".akten-datei-titel"));
    await finger("touchStart", x, y); await page.waitForTimeout(650); await finger("touchEnd"); const m = page.locator("[data-kontext-menue]"); await m.waitFor(); const n = await m.locator("[role=menuitem]").count(); await page.waitForTimeout(150); const da = await m.isVisible(); if (FOTOS) await page.screenshot({ path: `${FOTOS}/menue-360.png` }); await page.keyboard.press("Escape");
    const [a, b] = await mitte(zeile.locator(".akten-datei-titel")); await finger("touchStart", a, b); await page.waitForTimeout(600); await finger("touchMove", a + 4, b + 6); const tafel = page.locator("[data-ziel-tafel]"); await tafel.waitFor(); const t = await tafel.boundingBox(), liste = tafel.locator("[data-akten-baum]"), s0 = await liste.evaluate((e) => e.scrollTop);
    const rand = t.y + t.height - 14; await finger("touchMove", 180, rand); const ziel = tafel.locator('[data-akten-knoten="z/b:Rente, Arbeit & Sozialversicherung"]');
    for (let i = 0; i < 60; i++) { await page.waitForTimeout(50); const zb = await ziel.boundingBox(); if (zb && zb.y + zb.height < t.y + t.height - 50) break; await finger("touchMove", 180 + (i % 2), rand); } const s1 = await liste.evaluate((e) => e.scrollTop); await finger("touchMove", 180, t.y + t.height / 2); await page.waitForTimeout(80);
    const [zx, zy] = await mitte(ziel); await finger("touchMove", zx, zy); await page.waitForTimeout(120); if (FOTOS) await page.screenshot({ path: `${FOTOS}/ziehen-360.png` }); await finger("touchEnd"); await warteMeldung(page, /1 Unterlage: Bereich Rente/); const nach = await register(page);
    await meldung(page).getByRole("button", { name: "Rückgängig" }).tap(); await warteMeldung(page, /Rückgängig gemacht/); const zur = await register(page);
    return soll(n === 4 && da && s1 > s0 && nach.u[id].bereich === "Rente, Arbeit & Sozialversicherung" && JSON.stringify(zur.docs) === JSON.stringify(vor.docs), { n, da, s0, s1, b: nach.u[id].bereich });
  });
} catch (e) { fail("Ablauf 360", String(e?.stack || e).slice(0, 600)); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Akten ordnen"));
