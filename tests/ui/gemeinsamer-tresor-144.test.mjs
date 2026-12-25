// 2.28.144 (Klaus' Fund am Tablet: 557 Übergaben lagen im Tresor „Meine Familienakte“, alle anderen Apps benutzen „Family_Projekt_de“): vor der Übergabe
// fragt die Akte, wohin – und zieht auf Wunsch geprüft um. Zwei gestellte Tresore A (Akte) und B (gemeinsam), jeder mit eigenem Inhalt. Gegenproben:
// gemeinsamer Name bzw. Ziel-App hat A schon benutzt → keine Frage; ohne die Regel (Name egal) ginge die Datei still nach A. Alle Daten erfunden.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, fail, collectErrors } from "./_harness.mjs";
import { mkdirSync } from "node:fs";

const app = await startApp(), browser = await launchBrowser();
const stub = (o) => `(() => { if (location.origin !== ${JSON.stringify(new URL(app.base).origin)}) return;` + capacitorStub + `
  const o = ${JSON.stringify(o)};
  const neu = (id, ort) => ({ id, ort, status: 'offen', dateien: new Map(), sends: [] });
  const T = window.__t = { a: neu('tresor-a', 'SD/USB (1234-5678)/' + o.name), b: neu('tresor-b', 'SD/USB (1234-5678)/Family_Projekt_de'), haupt: 'a', zweit: null, wahl: 0, kaputt: null, abbruch: false };
  const A = 'fixture-tresor-a'; for (const [k, d] of JSON.parse(sessionStorage.getItem(A) || '[]')) T.a.dateien.set(k, { ...d, u: Uint8Array.from(d.u) }); // A übersteht das Neuladen
  const nach = (id) => { const t = [T[T.haupt], T.zweit && T[T.zweit]].find((x) => x && x.id === id); if (!t) throw Object.assign(new Error('fremd'), { code: 'FA_TRESOR_FREMDE_KENNUNG' }); return t; };
  const hex = async (u) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', u))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const unb = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const P = window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: T[T.haupt].status, id: T[T.haupt].id, ort: T[T.haupt].ort, uebergaben: true, ...(T.zweit ? { uebergabeOrt: { id: T[T.zweit].id, ort: T[T.zweit].ort, status: T[T.zweit].status } } : {}) }),
    speichern: async (a) => { const t = nach(a.vaultId), u = unb(a.data), sha256 = await hex(u), entryId = 'e-' + sha256.slice(0, 32); t.dateien.set(entryId, { u, name: a.name, ordner: a.ordner }); if (t === T.a) sessionStorage.setItem(A, JSON.stringify([...t.dateien].map(([k, d]) => [k, { ...d, u: [...d.u] }]))); return { vaultId: a.vaultId, entryId, sha256, size: u.length }; },
    lesen: async (a) => { const d = nach(a.vaultId).dateien.get(a.entryId); if (!d || (T.kaputt && d.name === T.kaputt && a.vaultId === 'tresor-a')) throw new Error('Erfunden unlesbar'); let s = ''; for (let i = 0; i < d.u.length; i += 8192) s += String.fromCharCode(...d.u.subarray(i, i + 8192)); return { data: btoa(s) }; },
    uebergabeSenden: async (a) => { const t = nach(a.vaultId), u = unb(a.data), sha256 = await hex(u); t.sends.push({ ziel: a.ziel, name: a.name }); return { vaultId: a.vaultId, entryId: 'u-' + sha256.slice(13, 21), sha256, size: u.length, stand: 'weitergegeben' }; },
    uebergabeStand: async () => ({ bestaetigt: false }), uebergabeEingang: async () => ({ items: [] }), sperren: async () => {}, entsperren: async () => ({ status: 'offen', id: T[T.haupt].id }),
  };
  if (!o.alteHuelle) Object.assign(P, {
    zielBenutzt: async (a) => ({ benutzt: o.benutzt === true }),
    uebergabeOrtWaehlen: async () => { T.wahl++; if (T.abbruch) throw Object.assign(new Error('x'), { code: 'FA_TRESOR_ABGEBROCHEN' }); T.zweit = 'b'; return { status: 'offen', id: 'tresor-b', ort: T.b.ort }; },
    uebergabeOrtEntsperren: async () => { T[T.zweit].status = 'offen'; return { status: 'offen', id: T[T.zweit].id }; },
    uebergabeOrtVergessen: async () => { T.zweit = null; },
    uebergabeOrtWirdArbeitsplatz: async (a) => { if (T[T.zweit].id !== a.vaultId) throw new Error('falsch'); const alt = T.haupt; T.haupt = T.zweit; T.zweit = alt; return { status: 'offen', id: T[T.haupt].id }; },
  });
})();`;
const fenster = (p) => p.getByRole("alertdialog").filter({ hasText: /gemeinsamen Tresor|denselben Tresor/ });
const stand = (p) => p.evaluate(() => ({ a: window.__t.a.sends, b: window.__t.b.sends, wahl: window.__t.wahl, haupt: window.__t.haupt, zweit: window.__t.zweit }));
async function seite(o, format = DESKTOP) {
  const ctx = await browser.newContext({ ...format, serviceWorkers: "block" }); await ctx.addInitScript(stub(o));
  const p = await ctx.newPage(); p.setDefaultTimeout(20000); const errors = collectErrors(p);
  await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await vaultFixture(p);
  // Drei erfundene Unterlagen, Originale im Tresor A; eine mit vollem Text daneben.
  await p.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); await f.setProDocumentVault(h, "tresor-a");
    for (const [i, n] of ["Erfundener Brief.txt", "Erfundene Rechnung.txt", "Erfundener Vertrag.txt"].entries()) await f.saveLocalDocument(h, new File([`${n} ${"Inhalt ".repeat(20 + i)}`], n, { type: "text/plain" }), { category: "Korrespondenz", documentDate: "2026-12-01", notes: null, ...(i === 2 ? { textAuszug: "Vertrag Muster ".repeat(200), volltext: { text: "Vertrag Muster ".repeat(3000), quelle: "textdatei" } } : {}) }); });
  await p.reload({ waitUntil: "networkidle" }); await ready(p); await vaultFixture(p);
  return { ctx, p, errors };
}
/** Über die echte Oberfläche: Bibliothek › Unterlage aufklappen › An Pro-App geben … › Ziel › weitergeben. */
async function anProApp(p, ziel) {
  if (!await p.locator("[data-pro-weitergeben]").count()) {
    await footer(p, "Dokumentenbibliothek"); const auge = p.locator("[data-bibliothek-auge]").first(); await auge.waitFor(); await auge.click();
    const karte = p.locator(".library-document-card").first(); await karte.waitFor(); const mehr = karte.locator(".mehr-menue > button");
    if (await mehr.isVisible().catch(() => false)) await mehr.click();
    await karte.getByText("An Pro-App geben …", { exact: true }).click();
  }
  await p.locator("[data-pro-weitergeben] select").selectOption(ziel);
  await p.getByRole("button", { name: "Ausgewählte Unterlage weitergeben" }).click();
}
const FOTOS = process.env.FOTOS; if (FOTOS) mkdirSync(FOTOS, { recursive: true });
try {
  for (const [bn, format] of [["1280", DESKTOP], ["360", { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }]]) {
    const { ctx, p, errors } = await seite({ name: "Meine Familienakte" }, format);
    await step(`${bn}: Akte in „Meine Familienakte“ → vor dem Senden kommt die Frage, noch nichts ist übergeben; „Abbrechen“ sendet nichts`, async () => {
      await anProApp(p, "private-akte"); await fenster(p).waitFor(); const vor = await stand(p), t = await fenster(p).innerText();
      const eng = await fenster(p).getByRole("button").evaluateAll((l) => l.filter((k) => k.scrollWidth > k.clientWidth + 1).map((k) => k.textContent)); const erster = await p.evaluate(() => document.activeElement?.textContent); if (FOTOS) await p.screenshot({ path: `${FOTOS}/gemeinsamer-tresor-${bn}.png` });
      await fenster(p).getByRole("button", { name: "Abbrechen" }).click(); await p.waitForTimeout(300); const nach = await stand(p);
      return soll(!vor.a.length && !vor.b.length && !nach.a.length && !nach.b.length && !nach.wahl && /Meine Familienakte/.test(t) && /Family_Projekt_de/.test(t) && erster === "Ja, dorthin" && !eng.length, { eng, vor, nach, t, erster });
    });
    await step(`${bn}: Android-Ordnerwahl abgebrochen → nichts gesendet, nichts gemerkt`, async () => {
      await p.evaluate(() => { window.__t.abbruch = true; }); await anProApp(p, "private-akte"); await fenster(p).getByRole("button", { name: "Ja, dorthin" }).click(); await p.waitForTimeout(400);
      const s = await stand(p), m = await p.evaluate(() => localStorage.getItem("familienakte-uebergabe-ort-v1")); await p.evaluate(() => { window.__t.abbruch = false; });
      return soll(!s.a.length && !s.b.length && s.wahl === 1 && !m, { s, m });
    });
    await step(`${bn}: „Ja, dorthin“ → die Datei liegt im gemeinsamen Tresor, die Akte bleibt in ihrem; die Meldung nennt den Ort und den nächsten Schritt; danach ohne Frage`, async () => {
      await anProApp(p, "private-akte"); await fenster(p).getByRole("button", { name: "Ja, dorthin" }).click();
      const m = p.getByText(/weitergegeben\. Tresor „USB-Speicher \(1234-5678\) › Family_Projekt_de“\. Jetzt Private Akte öffnen/); await m.first().waitFor(); const s1 = await stand(p);
      // An Private Brain Pro gehen zwei Dateien: die Unterlage und danach ihre Angaben (organizer-index.json, 2.28.144).
      await anProApp(p, "private-brain"); await p.waitForFunction(() => window.__t.b.sends.length >= 3); const s2 = await stand(p), brain = s2.b.slice(1);
      return soll(s2.b.length === 3 && brain.every((x) => x.ziel === "private-brain") && brain[0].name !== "organizer-index.json" && brain[1].name === "organizer-index.json" && s1.b.length === 1 && !s1.a.length && s1.haupt === "a" && !s2.a.length && await fenster(p).count() === 0, { s1, s2 });
    });
    await step(`${bn}: gemeinsamer Tresor gesperrt → er wird entsperrt statt nach A zu senden; Karte entnommen → Grund, nichts gesendet`, async () => {
      await p.evaluate(() => { window.__t.b.status = "gesperrt"; }); await anProApp(p, "bookledgerpro").catch(() => undefined); await p.waitForTimeout(600); const auf = await p.evaluate(() => window.__t.b.status);
      await p.evaluate(() => { window.__t.b.status = "nicht_erreichbar"; }); const v = await stand(p); await anProApp(p, "private-akte"); await p.getByText(/gerade nicht erreichbar.*nichts übergeben/).first().waitFor(); const n = await stand(p);
      return soll(auf === "offen" && !n.a.length && n.b.length === v.b.length, { auf, v, n });
    });
    await step(`${bn}: keine Seitenfehler`, async () => soll(!errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, errors));
    await ctx.close();
  }
  await step("„Nein, hier lassen“ → geht in den Tresor der Akte, für diese App ohne neue Frage, für eine andere fragt sie wieder", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }); await anProApp(p, "private-akte"); await fenster(p).getByRole("button", { name: "Nein, hier lassen" }).click(); await p.waitForFunction(() => window.__t.a.sends.length === 1);
    await anProApp(p, "private-akte"); await p.waitForFunction(() => window.__t.a.sends.length === 2); const ohne = await fenster(p).count(); await anProApp(p, "private-brain"); await fenster(p).waitFor(); const s = await stand(p); await ctx.close();
    return soll(ohne === 0 && !s.b.length && s.a.length === 2, { ohne, s });
  });
  for (const [was, o] of [["der Tresor heißt „Family_Projekt_de“", { name: "Family_Projekt_de" }], ["Private Akte hat den Tresor schon benutzt", { name: "Privat Brain Pro Hauptablageordner", benutzt: true }]])
    await step(`Gegenprobe: ${was} → keine Frage, gleich gesendet`, async () => { const { ctx, p } = await seite(o); await anProApp(p, "private-akte"); await p.waitForFunction(() => window.__t.a.sends.length === 1); const n = await fenster(p).count(); await ctx.close(); return soll(n === 0, n); });
  await step("Ältere Hülle/Windows ohne zweiten Platz: Warnung mit „Ja, trotzdem geben“ und Abbrechen, kein Knopf ohne Wirkung", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte", alteHuelle: true }); await anProApp(p, "private-akte"); await fenster(p).waitFor(); const k = await fenster(p).getByRole("button").allInnerTexts(), s = await stand(p); await ctx.close();
    return soll(k.length === 2 && k.some((x) => x === "Ja, trotzdem geben") && k.includes("Abbrechen") && !s.a.length, { k, s });
  });
  await step("„Akte dorthin umziehen …“: jede Datei geprüft in B, Register zeigt auf B, A unverändert, Übergabe in B; eine unlesbare Datei bleibt in A und lesbar verbunden", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }); const vorA = await p.evaluate(() => [...window.__t.a.dateien.keys()].sort().join());
    await p.evaluate(() => { window.__t.kaputt = "Erfundene Rechnung.txt"; }); await anProApp(p, "private-akte"); await fenster(p).getByRole("button", { name: "Akte dorthin umziehen …" }).click();
    await p.getByRole("alertdialog").filter({ hasText: "umziehen?" }).getByRole("button").first().waitFor(); const vorher = await stand(p);
    await p.getByRole("alertdialog").filter({ hasText: "umziehen?" }).getByRole("button", { name: /^(Ja|OK|Weiter|Umziehen|Bestätigen)/ }).click(); await p.waitForFunction(() => window.__t.b.sends.length === 1 || window.__t.a.sends.length, null, { timeout: 60000 });
    await p.evaluate(() => { window.__t.kaputt = null; });
    const r = await p.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), d = { documents: (await f.readLocalVaultData(h)).documents.filter((x) => /^Erfund/.test(x.originalName)) }, lesbar = [];
      for (const x of d.documents) { try { lesbar.push((await (await f.readLocalDocumentFile(h, x.id)).text()).startsWith(x.originalName)); } catch (e) { lesbar.push(String(e)); } }
      return { wo: Object.fromEntries(d.documents.map((x) => [x.originalName, x.storedPath.slice(13, 21)])), voll: d.documents.filter((x) => x.volltext).map((x) => x.volltext.pfad.slice(13, 21)), lesbar, ziel: await f.readProDocumentVault(h), a: [...window.__t.a.dateien.keys()].sort().join() }; });
    const s = await stand(p); await ctx.close(); if (process.env.DBG) console.log(r.lesbar, vorA, r.a, JSON.stringify(s));
    return soll(!vorher.b.length && r.wo["Erfundener Brief.txt"] === "tresor-b" && r.wo["Erfundener Vertrag.txt"] === "tresor-b" && r.wo["Erfundene Rechnung.txt"] === "tresor-a" && r.voll.join() === "tresor-b" && r.lesbar.every((x) => x === true)
      && r.ziel === "tresor-b" && vorA.split(",").every((k) => r.a.split(",").includes(k)) && s.haupt === "b" && s.zweit === "a" && s.b.length === 1 && !s.a.length, { vorher, r, s });
  });
  await step("Gegenprobe Umzug: keine Datei lesbar → die Akte bleibt im bisherigen Tresor, nichts umgestellt, nichts gesendet, Grund steht da", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }); await p.evaluate(() => { window.__t.a.dateien.clear(); });
    await anProApp(p, "private-akte"); await fenster(p).getByRole("button", { name: "Akte dorthin umziehen …" }).click(); await p.getByRole("alertdialog").filter({ hasText: "umziehen?" }).getByRole("button", { name: /^(Ja|OK|Weiter|Umziehen|Bestätigen)/ }).click();
    await p.getByText(/Umzug hat nicht geklappt, die Akte bleibt/).first().waitFor(); const s = await stand(p), ziel = await p.evaluate(async () => { const v = window.__vaultFixture; return v.readProDocumentVault(await v.browserVault()); }); await ctx.close();
    return soll(s.haupt === "a" && ziel === "tresor-a" && !s.a.length && !s.b.length, { s, ziel });
  });
  await step("Übergabe aus dem Datei-Organizer (Klaus' Weg): die Frage steht über dem Vollbild und ist bedienbar; Abbrechen sendet nichts; „Ja, dorthin“ → alles in B, der Ort steht in der Schlussmeldung", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }); await p.locator("[data-ablegen-knopf]").click(); await p.locator('[data-ablegen="organizer"]').click();
    await p.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 }); await p.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
    const fr = p.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())), geben = () => fr.evaluate(async () => {
      const a = new File(["Erfundene Beitragsrechnung der Muster Versicherung AG."], "Beitrag erfunden.txt", { type: "text/plain", lastModified: 1 });
      const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-18T08:00:00.000Z", dateien: [{ pfad: a.name, name: a.name, groesse: a.size, pruefstand: "frei", gruende: {}, kategorie: "Versicherungen", schriftstueck: "Beitragsrechnung", absender: "Muster Versicherung AG", sicherheit: { kategorie: "von dir" } }] });
      return window.DO_RAHMEN.uebergeben({ ordner: "A", index, dateien: [{ pfad: a.name, datei: a }], fehlen: [], ziel: "private-akte" }); });
    const eins = geben(); await fenster(p).waitFor(); const oben = await fenster(p).getByRole("button", { name: "Ja, dorthin" }).evaluate((k) => { const r = k.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === k || k.contains(e); });
    await fenster(p).getByRole("button", { name: "Abbrechen" }).click(); const r1 = await eins, s1 = await stand(p);
    const zwei = geben(); await fenster(p).getByRole("button", { name: "Ja, dorthin" }).click(); const r2 = await zwei; await p.waitForFunction(() => window.__t.b.sends.length === 2); await p.locator("[data-organizer-meldung]").filter({ hasText: "Family_Projekt_de" }).waitFor(); const s2 = await stand(p); await ctx.close();
    return soll(oben && r1.ok === false && /abgebrochen/.test(r1.text) && !s1.b.length && r2.ok === true && !s2.a.length && s2.b.map((x) => x.name).join() === "Beitrag erfunden.txt,organizer-index.json", { oben, r1, r2, s1, s2 });
  });
  await step("Umzug ohne Fehler: der alte Tresor wird nicht mehr gebraucht; Umzug abgelehnt → nur die Übergabe geht nach B", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }); const f = p.getByRole("alertdialog").filter({ hasText: "umziehen?" });
    await anProApp(p, "private-akte"); await fenster(p).getByRole("button", { name: "Akte dorthin umziehen …" }).click(); await f.getByRole("button", { name: /^(Abbrechen|Nein)/ }).click(); await p.waitForFunction(() => window.__t.b.sends.length === 1); const nein = await stand(p);
    await p.evaluate(() => { localStorage.removeItem("familienakte-uebergabe-ort-v1"); window.__t.zweit = null; }); await anProApp(p, "private-akte"); await fenster(p).getByRole("button", { name: "Akte dorthin umziehen …" }).click(); await f.getByRole("button", { name: /^(Ja|OK|Weiter|Umziehen|Bestätigen)/ }).click();
    await p.waitForFunction(() => window.__t.b.sends.length === 2, null, { timeout: 60000 }); const ja = await stand(p), wo = await p.evaluate(async () => { const v = window.__vaultFixture; return (await v.readLocalVaultData(await v.browserVault())).documents.filter((x) => /^Erfund/.test(x.originalName)).map((x) => x.storedPath.slice(13, 21)).join(); }); await ctx.close();
    return soll(nein.haupt === "a" && !nein.a.length && ja.haupt === "b" && ja.zweit === null && wo === "tresor-b,tresor-b,tresor-b", { nein, ja, wo });
  });
} catch (e) { fail("Ablauf", String(e?.stack || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Gemeinsamer Tresor (2.28.144)"));
