// 2.28.145: Ein halb geschriebenes Inhaltsverzeichnis im gemeinsamen Tresor heilt der Tresor (Java, eigene Proben); hier: die Akte zeigt es, nie still.
// Hinweis in einfachen Worten, bleibt bis „Verstanden“; er fragt nie selbst im Tresor nach; „Briefe ohne Eintrag suchen“ nennt nur, noch einmal
// senden geht nur aus dem eigenen Ausgang und mit derselben Kennung. GEGEN=1: ohne den Durchlauf aller Antworten (Hinweis verworfen, wie 2.28.144).
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, fail, collectErrors } from "./_harness.mjs";
import { mkdirSync } from "node:fs";
const app = await startApp(), browser = await launchBrowser(), GEGEN = process.env.GEGEN === "1", FOTOS = process.env.FOTOS; if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const stub = `(() => { if (location.origin !== ${JSON.stringify(new URL(app.base).origin)}) return;` + capacitorStub + `
  const T = window.__t = { status: 'offen', halb: false, rufe: [], sends: [], fremd: '11111111-1111-4111-8111-111111111111', eigen: '22222222-2222-4222-8222-222222222222' };
  try { Object.assign(T, JSON.parse(sessionStorage.getItem('t') || '{}'), { rufe: [] }); } catch {}
  const hex = async (u) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', u))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const dateien = new Map(JSON.parse(sessionStorage.getItem('d') || '[]'));
  const h = [{ schluessel: 'eingang-private-brain|familienakte|v-3', art: 'abgeschnitten', fach: 'eingang-private-brain', ordner: 'Eingang-Private-Brain', schreiber: 'familienakte', revision: 3, tresor: 'tresor-a' }];
  const ab = (name, fn) => async (a) => { T.rufe.push(name); const r = await fn(a || {}); if (T.halb && !${GEGEN}) r.tresorHinweise = h.map((x) => T.beiseite ? { ...x, beiseite: true } : x); return r; };
  const alle = {
    zustand: async () => ({ status: T.status, id: 'tresor-a', ort: 'SD/USB (1234-5678)/Family_Projekt_de', uebergaben: true }),
    speichern: async (a) => { const u = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0)), sha256 = await hex(u), entryId = 'e-' + sha256.slice(0, 32); dateien.set(entryId, a.data); sessionStorage.setItem('d', JSON.stringify([...dateien])); return { vaultId: a.vaultId, entryId, sha256, size: u.length }; },
    lesen: async (a) => ({ data: dateien.get(a.entryId) }),
    uebergabeSenden: async (a) => { const u = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0)); T.sends.push({ id: a.transferId, name: a.name, ziel: a.ziel }); if (T.halb) T.beiseite = true; sessionStorage.setItem('t', JSON.stringify({ sends: T.sends })); return { vaultId: a.vaultId, entryId: T.eigen, sha256: await hex(u), size: u.length, stand: 'weitergegeben' }; },
    uebergabeStand: async () => ({ bestaetigt: false }), uebergabeEingang: async () => ({ items: [] }), entsperren: async () => { T.status = 'offen'; return { status: 'offen', id: 'tresor-a' }; },
    ohneEintrag: async () => ({ items: T.leer ? [] : [{ verweis: 'Uebergaben/' + T.sends[0].id + '/' + T.eigen + '.fpt', id: T.eigen, ziel: 'private-brain', ordner: 'Eingang-Private-Brain', groesse: 2048, lesbar: true, quittiert: false },
      { verweis: 'Uebergaben/fremde-kennung/' + T.fremd + '.fpt', id: T.fremd, ziel: 'private-brain', ordner: 'Eingang-Private-Brain', groesse: 4096, lesbar: true, quittiert: false }] }),
  };
  window.Capacitor.Plugins.FamilienakteTresor = Object.fromEntries(Object.entries(alle).map(([n, f]) => [n, ab(n, f)]));
  window.Capacitor.Plugins.FamilienakteTresor.sperren = async () => { T.status = 'gesperrt'; };
})();`;
const leiste = (p) => p.locator("[data-tresor-befund]");
try {
  for (const [bn, format] of [["1280", { ...DESKTOP, viewport: { width: 1280, height: 800 } }], ["360", { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }]]) {
    const ctx = await browser.newContext({ ...format, serviceWorkers: "block" }); await ctx.addInitScript(stub);
    const p = await ctx.newPage(); p.setDefaultTimeout(20000); const errors = collectErrors(p);
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await vaultFixture(p);
    await p.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); await f.setProDocumentVault(h, "tresor-a");
      await f.saveLocalDocument(h, new File(["Erfundener Brief an Private Brain"], "Erfundener Brief.txt", { type: "text/plain" }), { category: "Korrespondenz", documentDate: "2026-12-01", notes: null }); });
    await p.reload({ waitUntil: "networkidle" }); await ready(p);
    await step(`${bn}: ohne Anlass steht nichts da, auch keine Suche`, async () => {
      await footer(p, "Dokumentenbibliothek"); await p.locator("[data-bibliothek-auge]").first().click(); const karte = p.locator(".library-document-card").first(); await karte.waitFor();
      const mehr = karte.locator(".mehr-menue > button"); if (await mehr.isVisible().catch(() => false)) await mehr.click(); await karte.getByText("An Pro-App geben …", { exact: true }).click();
      await p.locator("[data-pro-weitergeben] select").selectOption("private-brain"); await p.getByRole("button", { name: "Ausgewählte Unterlage weitergeben" }).click(); await p.waitForFunction(() => window.__t.sends.length >= 1); await p.waitForTimeout(400);
      return soll(await leiste(p).count() === 0 && await p.locator("[data-tresor-befund-suche]").count() === 0, "steht ohne Anlass da");
    });
    await step(`${bn}: halbes Verzeichnis → „Die Briefe sind noch da.“ steht oben, bleibt stehen, passt ins Fenster und fragt selbst nichts im Tresor nach`, async () => {
      await p.evaluate(() => { window.__t.halb = true; window.dispatchEvent(new Event("familienakte:pro-tresor")); });
      await footer(p, "Tresor & Backup"); await leiste(p).waitFor({ timeout: 8000 }); await p.waitForTimeout(9000);
      const t = await leiste(p).innerText(), b = await leiste(p).evaluate((e) => ({ h: e.getBoundingClientRect().height, breit: document.documentElement.scrollWidth - innerWidth, knopf: [...e.querySelectorAll(".button")].map((k) => k.getBoundingClientRect().height) })), rufe = await p.evaluate(() => window.__t.rufe);
      if (FOTOS) await p.screenshot({ path: `${FOTOS}/tresor-befund-${bn}.png` });
      return soll(/Die Briefe sind noch da\./.test(t) && !/TRESOR_|beschädigt/i.test(t) && b.breit <= 0 && b.h <= 96 && b.knopf.every((x) => Math.round(x) === 28) && !rufe.includes("ohneEintrag"), { t, b, rufe: rufe.filter((x) => x === "ohneEintrag") });
    });
    await step(`${bn}: „Ansehen“ führt zu Pro-Apps; die Suche nennt beide Dateien, „Noch einmal senden“ gibt es nur für den eigenen Brief`, async () => {
      await p.locator("[data-tresor-befund-ansehen]").click(); await p.locator("[data-tresor-befund-suchen]").waitFor(); await p.locator("[data-tresor-befund-suchen]").click();
      await p.locator("[data-ohne-eintrag]").nth(1).waitFor(); const z = await p.locator("[data-ohne-eintrag]").allInnerTexts();
      if (FOTOS) { await p.locator("[data-tresor-befund-suche]").scrollIntoViewIfNeeded(); await p.screenshot({ path: `${FOTOS}/tresor-befund-suche-${bn}.png` }); }
      return soll(z.length === 2 && z[0].startsWith(`${await p.evaluate(() => window.__t.sends[0].name)} · Private Brain Pro`) && /Noch einmal senden/.test(z[0]) && /Herkunft unklar/.test(z[1]) && !/Noch einmal senden/.test(z[1]) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), z);
    });
    await step(`${bn}: noch einmal senden → dieselbe Kennung, kein neuer Ausgang, „✓ wieder eingetragen“`, async () => {
      const vor = await p.evaluate(() => window.__t.sends.length); await p.locator("[data-ohne-eintrag-senden]").click(); await p.getByText("✓ wieder eingetragen").waitFor();
      const s = await p.evaluate(() => window.__t.sends);
      const a = await p.evaluate(async () => { const r = indexedDB.open("FamilienakteStapel1"), db = await new Promise((j) => { r.onsuccess = () => j(r.result); }); const t = db.transaction("uebergaben").objectStore("uebergaben").getAll(); return new Promise((j) => { t.onsuccess = () => { db.close(); j(t.result.filter((x) => x.typ === "ausgang" && x.vertrag.name === window.__t.sends[0].name).length); }; }); });
      return soll(s.length === vor + 1 && s.at(-1).id === s[0].id && s.at(-1).name === s[0].name && a === 1, { s, a });
    });
    await step(`${bn}: „Verstanden“ → weg, auch nach dem Neuladen; die Suche bleibt erreichbar`, async () => {
      await p.locator("[data-tresor-befund-verstanden]").click(); const weg = await leiste(p).count() === 0;
      await p.evaluate(() => { const T = window.__t; sessionStorage.setItem("t", JSON.stringify({ sends: T.sends, halb: true, beiseite: true })); }); await p.reload({ waitUntil: "networkidle" }); await ready(p); await footer(p, "Einstellungen"); await p.locator("[data-tresor-befund-suchen]").waitFor();
      return soll(weg && await leiste(p).count() === 0, "steht wieder da");
    });
    await step(`${bn}: ein neuer Vorfall wird wieder gezeigt`, async () => {
      await p.evaluate(() => { const P = window.Capacitor.Plugins.FamilienakteTresor, alt = P.zustand; P.zustand = async () => ({ ...await alt(), tresorHinweise: [{ schluessel: "familienakte|familienakte|v-9", art: "veraendert", ordner: "Familienakte", schreiber: "familienakte", tresor: "tresor-a" }] }); });
      await footer(p, "Tresor & Backup"); await leiste(p).waitFor({ timeout: 8000 }); return soll(!errors.length, errors);
    });
    await step(`${bn}: Liste einer anderen App unlesbar → nach „Verstanden“ steht im Tresor-Kasten ruhig, welche App neu schreiben muss, und verschwindet, sobald sie es getan hat`, async () => {
      await p.evaluate(() => { const P = window.Capacitor.Plugins.FamilienakteTresor, alt = P.zustand; window.__fremd = true; P.zustand = async () => { const r = await alt(); r.tresorHinweise = window.__fremd ? [{ schluessel: "eingang-familienakte|private-akte|v-7", art: "abgeschnitten", ordner: "Eingang-Familienakte", schreiber: "private-akte", tresor: "tresor-a" }] : undefined; if (!r.tresorHinweise) delete r.tresorHinweise; return r; }; });
      await footer(p, "Einstellungen"); await footer(p, "Tresor & Backup"); const zeile = p.locator("[data-pro-tresor] [data-tresor-befund-zeile]"); await zeile.waitFor({ timeout: 8000 }); await p.locator("[data-tresor-befund-verstanden]").click(); await p.waitForTimeout(3000);
      const t = await zeile.innerText(), bar = await leiste(p).count(); await p.evaluate(() => { window.__fremd = false; }); await footer(p, "Einstellungen"); await footer(p, "Tresor & Backup"); await p.locator("[data-pro-tresor]").waitFor(); await p.waitForFunction(() => !document.querySelector("[data-tresor-befund-zeile]"), null, { timeout: 8000 });
      return soll(/Private Akte aktualisieren, öffnen/.test(t) && bar === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), { t, bar });
    });
    await step(`${bn}: „Verstanden“ und im selben Augenblick ein neuer Hinweis (davor oder danach) → der neue steht da und gilt nicht als gesehen`, async () => {
      const neu = (n) => `window.dispatchEvent(new CustomEvent("familienakte:tresor-antwort", { detail: { tresorHinweise: [{ schluessel: "familienakte|familienakte|v-${n}", art: "abgeschnitten", ordner: "Ordner-${n}", schreiber: "familienakte", tresor: "tresor-a" }] } }))`;
      const tipp = `document.querySelector("[data-tresor-befund-verstanden]").click()`, gesehen = () => p.evaluate(() => localStorage.getItem("familienakte-tresor-befund-v1") || ""), aus = [];
      await p.evaluate(neu(20)); await leiste(p).waitFor();
      for (const [n, js] of [[21, `${neu(21)}; ${tipp}`], [22, `${tipp}; ${neu(22)}`]]) { await p.evaluate(js); await p.waitForTimeout(400); aus.push({ n, da: await leiste(p).count(), gesehen: (await gesehen()).includes(`v-${n}`) }); }
      await p.evaluate(tipp); await p.waitForTimeout(300);
      return soll(aus.every((x) => x.da === 1 && !x.gesehen) && await leiste(p).count() === 0 && (await gesehen()).includes("v-22"), aus);
    });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.stack || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Tresor-Befund (2.28.145)"));
