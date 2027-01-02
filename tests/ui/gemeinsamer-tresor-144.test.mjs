// 2.28.144 (Klaus' Fund am Tablet: 557 Übergaben lagen im Tresor „Meine Familienakte“, alle anderen Apps benutzen „Family_Projekt_de“): vor der Übergabe
// fragt die Akte, wohin – und zieht auf Wunsch geprüft um. Zwei gestellte Tresore A (Akte) und B (gemeinsam), jeder mit eigenem Inhalt. Gegenproben:
// gemeinsamer Name bzw. Ziel-App hat A schon benutzt → keine Frage; ohne die Regel (Name egal) ginge die Datei still nach A. Alle Daten erfunden.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, fail, collectErrors } from "./_harness.mjs";
import { mkdirSync, readFileSync } from "node:fs";
// Ist der Umzug freigegeben (app/akten-umzug.ts), steht an der Karte ein Knopf, sonst keiner. Die Übergabe selbst zieht nie etwas um.
const UMZUG_FREI = /export const UMZUG_FREI: boolean = true;/.test(readFileSync("app/akten-umzug.ts", "utf8"));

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
      const eng = await fenster(p).getByRole("button").evaluateAll((l) => l.filter((k) => k.scrollWidth > k.clientWidth + 1).map((k) => k.textContent)); /* der Fokus kommt einen Augenblick nach dem Fenster */ await p.waitForFunction(() => document.activeElement?.closest('[role=alertdialog]')?.querySelector('button') && document.activeElement.tagName === 'BUTTON', null, { timeout: 3000 }).catch(() => undefined); const erster = await p.evaluate(() => document.activeElement?.textContent); if (FOTOS) await p.screenshot({ path: `${FOTOS}/gemeinsamer-tresor-${bn}.png` });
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
  // Unabhängige Prüfung 25.12.2026: der Umzug der ganzen Akte konnte Originale im alten Tresor zurücklassen – er ist in 2.28.144 nicht dabei (Wächter über den Quelltext: run-gemeinsamer-tresor-tests).
  await step(`${UMZUG_FREI ? "Umzug freigegeben" : "Kein Umzug der Akte"}: vor der Übergabe nur „Ja, dorthin“, „Nein, hier lassen“ und Abbrechen; an der Tresor-Karte ${UMZUG_FREI ? "der" : "kein"} Knopf; nach „Ja, dorthin“ liegt jede Unterlage der Akte unverändert in ihrem Tresor`, async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }), lage = () => p.evaluate(async () => { const v = window.__vaultFixture, h = await v.browserVault(), l = (await v.readLocalVaultData(h)).documents.filter((x) => /^Erfund/.test(x.originalName)), lesbar = []; for (const x of l) lesbar.push((await (await v.readLocalDocumentFile(h, x.id)).text()).startsWith(x.originalName)); return { wo: l.map((x) => x.storedPath.slice(13, 21)).join(), lesbar, ziel: await v.readProDocumentVault(h), a: [...window.__t.a.dateien.keys()].sort().join() }; });
    const vor = await lage(); await anProApp(p, "private-akte"); await fenster(p).waitFor(); const k = await fenster(p).getByRole("button").allInnerTexts(), t = await fenster(p).innerText(); await fenster(p).getByRole("button", { name: "Ja, dorthin" }).click(); await p.waitForFunction(() => window.__t.b.sends.length === 1); const nach = await lage(), s = await stand(p);
    await footer(p, "Tresor & Backup"); await p.locator("[data-pro-tresor]").waitFor(); await p.waitForTimeout(400); const karte = (await p.locator("[data-pro-tresor]").first().innerText()) + (await p.locator("[data-pro-tresor] button").allInnerTexts()).join(" "); await ctx.close();
    return soll(k.join("|") === "Abbrechen|Nein, hier lassen|Ja, dorthin" && !/umzieh/i.test(t) && /umziehen …/i.test(karte) === UMZUG_FREI && /* 2.28.152: der gemeinsame steht nur noch hinter dem ⓘ (geprüft in sicherung-anzeige-144) */ /Eigener Ordner, alles in Ordnung\./.test(karte) && vor.wo === nach.wo && vor.a.split(",").every((x) => nach.a.split(",").includes(x)) && nach.wo === "tresor-a,tresor-a,tresor-a" && nach.lesbar.every(Boolean) && nach.ziel === "tresor-a" && s.haupt === "a" && !s.a.length, { k, wo: nach.wo, lesbar: nach.lesbar, ziel: nach.ziel, haupt: s.haupt, a: s.a.length, umz: karte.match(/.{0,30}umziehen.{0,20}/gi), eigen: /Eigener Ordner/.test(karte) });
  });
  // 2.28.145 Punkt 4: der neu gebaute Umzug, hier nur mit dem Proben-Schalter sichtbar (Kern und hartes Ende an jeder Stelle: scripts/run-akten-umzug-tests.mjs).
  await step("2.28.145 Umzug (nur mit Proben-Schalter): Abbrechen meldet keinen Erfolg und ändert nichts; scheitert eine Datei, wird nichts umgestellt; zweiter Versuch; scheitert der letzte Schritt, schließt „Umzug abschließen“ ab; nirgends der Rat zu löschen", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }); await p.evaluate(() => { window.__umzugProbe = true; }); await footer(p, "Tresor & Backup"); await p.locator("[data-pro-tresor]").first().waitFor();
    const zeile = p.locator("[data-akten-umzug]").first(), frage = p.locator(".page-dialog"), los = async (ja) => { await zeile.locator("[data-akten-umzug-start]").click(); await frage.waitFor(); const t = await frage.innerText(); await (ja ? frage.locator('button[type="submit"]') : frage.getByRole("button", { name: "Abbrechen" })).click(); return t; };
    const lage = () => p.evaluate(async () => { const v = window.__vaultFixture, h = await v.browserVault(), l = (await v.readLocalVaultData(h)).documents.filter((x) => /^Erfund/.test(x.originalName)), lesbar = []; for (const x of l) lesbar.push((await v.readLocalDocumentFile(h, x.id)).size > 0); return { wo: [...new Set(l.map((x) => new URL(x.storedPath).hostname))].join(), lesbar: lesbar.every(Boolean) && lesbar.length === 3, haupt: window.__t.haupt, wahl: window.__t.wahl, a: window.__t.a.dateien.size }; });
    await zeile.locator("[data-akten-umzug-start]").waitFor(); const vor = await lage(), text = await los(false); await p.waitForTimeout(300); const t1 = await zeile.innerText(), s1 = await lage();
    await p.evaluate(() => { window.__t.abbruch = true; }); await los(true); await p.waitForTimeout(400); const t2 = await zeile.innerText(), s2 = await lage(); await p.evaluate(() => { window.__t.abbruch = false; });
    await p.evaluate(() => { const P = window.Capacitor.Plugins.FamilienakteTresor, echt = P.speichern; let n = 0; P.speichern = async (x) => { if (x.vaultId === "tresor-b" && ++n >= 2) throw Object.assign(new Error("voll"), { code: "TRESOR_ORDNER_NICHT_ERREICHBAR" }); return echt(x); }; window.__heil = () => { P.speichern = echt; }; });
    await los(true); await p.locator('[data-akten-umzug="fehler"]').first().waitFor({ timeout: 30000 }); const t3 = await zeile.innerText(), s3 = await lage();
    await p.evaluate(() => { window.__heil(); const P = window.Capacitor.Plugins.FamilienakteTresor, echt = P.uebergabeOrtWirdArbeitsplatz; P.uebergabeOrtWirdArbeitsplatz = async () => { throw Object.assign(new Error("x"), { code: "FA_TRESOR_ORT_NICHT_GESPEICHERT" }); }; window.__heil2 = () => { P.uebergabeOrtWirdArbeitsplatz = echt; }; });
    await los(true); await zeile.locator("[data-akten-umzug-abschliessen]").waitFor({ timeout: 30000 }); const t4 = await zeile.innerText(), s4 = await lage(); await p.evaluate(() => window.__heil2()); await zeile.locator("[data-akten-umzug-abschliessen]").click(); await p.waitForFunction(() => window.__t.haupt === "b"); await p.locator('[data-akten-umzug="ergebnis"]').first().waitFor(); const t5 = await zeile.innerText(), s5 = await lage();
    if (FOTOS) await p.locator("[data-pro-tresor]").first().screenshot({ path: `${FOTOS}/akten-umzug-ausgeblendet.png` }); await ctx.close(); const alle = [text, t1, t2, t3, t4, t5];
    return soll([t1, t2].every((t) => /abgebrochen – es wurde nichts geändert/.test(t) && !/✓/.test(t)) && [s1, s2, s3].every((x) => x.wo === "tresor-a" && x.haupt === "a" && x.lesbar) && s1.wahl === 0 && /nicht fertig.*nichts umgestellt/.test(t3) && !/✓/.test(t3)
      && /vollständig im neuen Tresor.*letzte Schritt fehlt/.test(t4) && s4.wo === "tresor-b" && s4.lesbar && /✓ Umzug abgeschlossen/.test(t5) && s5.haupt === "b" && s5.lesbar && s5.a === vor.a && !alle.some((t) => /lösch/i.test(t)) && /bitte so liegen lassen/.test(text), { alle, vor, s1, s2, s3, s4, s5 });
  });
  await step("2.28.146 Umzug (nur mit Proben-Schalter): zu wenig Platz steht vorher da; ein unlesbares Original wird genannt, Abbrechen ändert nichts, „Ja“ zieht den Rest um; liegt nach einem Neustart noch etwas im bisherigen, sagt es die App mit Zahl und fragt nach dessen Passwort; der bisherige bleibt gemerkt", async () => {
    const { ctx, p } = await seite({ name: "Meine Familienakte" }); await p.evaluate(() => { window.__umzugProbe = true; const P = window.Capacitor.Plugins.FamilienakteTresor; window.__frei = 5e6; P.platz = async () => ({ frei: window.__frei }); window.__auf = []; const echt = P.uebergabeOrtEntsperren; P.uebergabeOrtEntsperren = async (a) => { window.__auf.push(a || {}); return echt(a); }; }); await footer(p, "Tresor & Backup");
    const zeile = p.locator("[data-akten-umzug]").first(), frage = p.locator(".page-dialog"), ja = () => frage.locator('button[type="submit"]').click(), nein = () => frage.getByRole("button", { name: "Abbrechen" }).click(), wann = (t) => frage.filter({ hasText: t }).waitFor({ timeout: 30000 });
    const wo = () => p.evaluate(async () => { const v = window.__vaultFixture, l = (await v.readLocalVaultData(await v.browserVault())).documents.filter((x) => /^Erfund/.test(x.originalName)); return l.map((x) => new URL(x.storedPath).hostname).sort().join(); });
    await zeile.locator("[data-akten-umzug-start]").click(); await wann("Akte in den gemeinsamen Tresor umziehen"); await ja(); await wann("zu wenig Platz"); const platz = await frage.innerText(); if (FOTOS) await p.screenshot({ path: `${FOTOS}/umzug-platz.png` }); await nein(); const t1 = await zeile.innerText(), w1 = await wo();
    await p.evaluate(() => { window.__frei = 5e10; window.__t.kaputt = "Erfundener Brief.txt"; }); await zeile.locator("[data-akten-umzug-start]").click(); await wann("Akte in den gemeinsamen Tresor umziehen"); await ja(); await wann("nicht lesen"); const unlesbar = await frage.innerText(); if (FOTOS) await p.screenshot({ path: `${FOTOS}/umzug-unlesbar.png` }); await nein(); await zeile.filter({ hasText: "Sicherung einlesen" }).waitFor(); const w2 = await wo();
    await zeile.locator("[data-akten-umzug-start]").click(); await wann("Akte in den gemeinsamen Tresor umziehen"); await ja(); await wann("nicht lesen"); await ja(); await p.waitForFunction(() => window.__t.haupt === "b", null, { timeout: 30000 }); await zeile.filter({ hasText: "✓" }).waitFor(); const w3 = await wo();
    // Nachzügler, und nach einem „Neustart“ ist der bisherige Tresor zu
    await p.evaluate(async () => { const v = window.__vaultFixture, h = await v.browserVault(); await v.setProDocumentVault(h, null).catch(() => {}); window.__t.kaputt = null; const alt = window.__t.haupt; window.__t.haupt = "a"; window.__t.zweit = "b"; await v.setProDocumentVault(h, "tresor-a"); await v.saveLocalDocument(h, new File(["Erfundener Nachzügler"], "Erfundener Nachzügler.txt", { type: "text/plain" }), { category: "Korrespondenz", documentDate: "2026-12-02", notes: null }); window.__t.haupt = alt; window.__t.zweit = "a"; await v.setProDocumentVault(h, "tresor-b"); window.__t.a.status = "gesperrt"; window.dispatchEvent(new Event("familienakte:pro-tresor")); });
    await footer(p, "Hilfe").catch(() => {}); await footer(p, "Tresor & Backup"); await zeile.locator("[data-akten-umzug-abschliessen]").waitFor({ timeout: 30000 }); const t4 = await zeile.innerText(); if (FOTOS) await zeile.screenshot({ path: `${FOTOS}/umzug-rest.png` }); await zeile.locator("[data-akten-umzug-abschliessen]").click(); await zeile.filter({ hasText: "✓ Umzug abgeschlossen" }).waitFor({ timeout: 30000 });
    const w5 = await wo(), ende = await p.evaluate(() => ({ zweit: window.__t.zweit, auf: window.__auf })); await ctx.close();
    return soll(/braucht etwa \d+ MB, frei sind 5 MB/.test(platz) && /nichts geändert/.test(t1) && w1 === "tresor-a,tresor-a,tresor-a" && /„Erfundener Brief/.test(unlesbar) && /Sicherung einlesen/.test(unlesbar) && w2 === w1 && w3 === "tresor-a,tresor-b,tresor-b"
      && /aber 1 Datei liegt noch nur im bisherigen/.test(t4) && !/vollständig/.test(t4) && w5 === "tresor-a,tresor-b,tresor-b,tresor-b" && ende.zweit === "a" && ende.auf.length === 1 && ende.auf[0].bisheriger === true, { platz, t1, w1, unlesbar, w2, w3, t4, w5, ende }) && t4;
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
} catch (e) { fail("Ablauf", String(e?.stack || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Gemeinsamer Tresor (2.28.144)"));
