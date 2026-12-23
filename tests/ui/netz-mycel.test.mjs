// Stück 2a (Klaus 2026-10-31: „Eigene Seite Netz“): Mycel/SBKIM in der Familienakte.
// Geprüft: beim Start wird kein SBKIM-Baustein geladen und keine Verbindung geöffnet · Seite „Netz (Mycel)“ lädt die
// byte-gleichen Kanon-Module, öffnet aber nichts ins Netz · kein schwebender Kanon-Knopf · Gerätename wird gemerkt und
// steht im Kanon-Fenster · „Verbinden …“ öffnet nur das Fenster · Seite verlassen schließt es · Handy ohne Querrollen.
import { startApp, launchBrowser, DESKTOP, HANDY, ready, check, step, summary, collectErrors, internetAn, footer, soll } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const ZAEHLER = `(() => { const W = window.WebSocket; window.__ws = [];
  window.WebSocket = function (url, p) { window.__ws.push(String(url)); return new W(url, p); };
  window.WebSocket.prototype = W.prototype; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 }); })();`;
const zurNetzSeite = async (page) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  // 2.28.75 (Klaus 19.11.: „Netz und Mycel in den Hintergrund“); seit Plan HS 07.12.2026 (S1, kein Fuß) unter Einstellungen › Über die App.
  await footer(page, "Einstellungen");
  await page.locator("[data-einstellungen-netz]").click();
  await page.locator("[data-netz-seite]").waitFor();
};

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(ZAEHLER);
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const sbkimAnfragen = [], fremd = [];
  page.on("request", (r) => { const u = r.url(); if (/\/sbkim\//.test(u)) sbkimAnfragen.push(u); if (!u.startsWith(app.base) && !u.startsWith("data:") && !u.startsWith("blob:")) fremd.push(u); });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  // Zähler zusätzlich AUSSEN um den Internetschalter (native-network.js) legen: der wirft bei „Internet aus“ schon vor dem
  // inneren Zähler — ein Verbindungs-VERSUCH soll trotzdem zählen (Gegenprobe „verbindet von selbst“ war sonst blind).
  await page.evaluate(() => { const W = window.WebSocket; window.WebSocket = function (url, p) { window.__ws.push(`versuch:${url}`); return new W(url, p); }; window.WebSocket.prototype = W.prototype; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 }); });
  check(sbkimAnfragen.length === 0 && await page.locator("script[data-familienakte-sbkim]").count() === 0, "Start: kein SBKIM-Baustein geladen", sbkimAnfragen.join(" "));
  check((await page.evaluate(() => window.__ws.length)) === 0, "Start: keine Verbindung (kein WebSocket)");

  await step("Fuß → „Netz (Mycel)“: Seite erscheint, Bausteine bereit", async () => {
    await zurNetzSeite(page);
    await page.locator("[data-netz-zustand]", { hasText: "bereit" }).waitFor({ timeout: 20000 });
    return `${await page.locator("script[data-familienakte-sbkim]").count()} Kanon-Module geladen`;
  });
  check(await page.evaluate(() => !!(window.SbkimRendezvous && window.SbkimRendezvousUI && window.SbkimStorage)), "Kanon-Module laufen (Modul 01, 23, 23-UI)");
  check(await page.evaluate(() => window.SbkimStorage?._meta?.dbName || window.SBKIM_DB_SUFFIX) !== undefined && await page.evaluate(() => window.SBKIM_DB_SUFFIX) === "familienakte", "Eigene Schublade „familienakte“");
  await page.waitForTimeout(1500);
  check((await page.evaluate(() => window.__ws.length)) === 0, "Auf der Seite: weiterhin keine Verbindung", (await page.evaluate(() => window.__ws)).join(" "));
  check(fremd.length === 0, "Keine Anfrage an fremde Adressen", fremd.slice(0, 3).join(" "));
  check(!(await page.locator("#sbkim-rdv-btn").isVisible().catch(() => false)), "Kein schwebender Kanon-Knopf");
  check(await page.locator(".fa-netz-hinweis", { hasText: "Internet für die App ist aus" }).count() === 1, "Internet aus: Hinweis zum Einschalten");

  await step("„Im eigenen Netz antworten“: ab Werk aus, im öffentlichen Netz verweigert, keine Verbindung", async () => {
    const schalter = page.locator("[data-netz-antwort] [data-netz-antworten]");
    if (await schalter.isChecked()) throw new Error("ab Werk an");
    if (await page.locator("[data-netz-ausschnitt]").isChecked() || await page.locator("[data-netz-gesundheit]").isChecked()) throw new Error("Ausschnitt/Gesundheit ab Werk an");
    if (await page.locator("[data-netz-nur-eigen]").count() !== 1) throw new Error("Hinweis „nur im eigenen Netz“ fehlt");
    await schalter.check({ force: true }).catch(() => {});
    await page.locator("[data-netz-antwort-text]", { hasText: "nur im eigenen Netz" }).waitFor({ timeout: 5000 });
    const an = await schalter.isChecked(), ws = await page.evaluate(() => window.__ws.length);
    const antwortet = await page.evaluate(() => !!window.SbkimRendezvous?._meta?.answering);
    return !an && ws === 0 && !antwortet ? "aus geblieben, 0 Verbindungen" : false;
  });
  await step("Gerätename wird gemerkt", async () => {
    await page.locator("[data-netz-seite] [data-sbkim-geraetename]").fill("Tablet Küche");
    return (await page.evaluate(() => localStorage.getItem("sbkim_geraetename"))) === "Tablet Küche";
  });
  await step("„Verbinden …“ öffnet das Kanon-Fenster, Gerätename steht darin, noch keine Verbindung", async () => {
    if (!(await page.locator("[data-netz-verbinden]").isDisabled())) throw new Error("„Verbinden …“ ist bei ausgeschaltetem Internet bedienbar");
    await internetAn(page);
    await page.locator("[data-netz-verbinden]").click();
    await page.locator("#sbkim-rdv-panel").waitFor({ state: "visible" });
    const imFenster = await page.locator("#sbkim-rdv-panel [data-sbkim-geraetename]").inputValue();
    const ws = await page.evaluate(() => window.__ws.length);
    return imFenster === "Tablet Küche" && ws === 0 ? "Fenster offen, 0 Verbindungen" : false;
  });
  // 2.28.137 (HS5, Befund HS-WPP): der „KI-Richter“ schickte Frage und Treffer-Titel im Klartext an einen KI-Anbieter
  const richter = (p2) => p2.evaluate(async () => {
    // Der Richter läuft nur mit der Prüfliste – in der Akte ist sie da, sobald „Direkt mit Claude“ sie geladen hat
    await new Promise((ok, nein) => { const s = document.createElement("script"); s.src = "apps/workflow-pdf/assets/pruefer-mail.js"; s.onload = ok; s.onerror = nein; document.head.appendChild(s); });
    const t = window.SbkimRendezvousUI._test, hinaus = [], echt = window.fetch; window.fetch = (u, o) => { hinaus.push(`${u} ${o?.body || ""}`); return Promise.reject(new Error("gestellt")); };
    try { t.setKi({ on: true, key: "sk-probe", provider: "claude" }); t.renderAnswer({ nodeName: "Probe" }, { tookMs: 100, bestaetigt: true, results: [{ label: "Vertrag Mara Testfeld", score: 0.8 }] }, "Was steht im Vertrag von Mara Testfeld?"); await new Promise((r) => setTimeout(r, 600)); }
    finally { window.fetch = echt; t.setKi({ on: false, key: "" }); }
    const panel = document.getElementById("sbkim-rdv-panel"); return { hinaus, zeile: /KI-Richter/.test(panel.textContent.replace(document.getElementById("sbkim-rdv-out")?.textContent || "\u0000", "")), feld: panel.querySelectorAll('input[type="password"]').length };
  });
  await step("KI-Richter: keine Zeile im Fenster, und auch eingeschaltet geht nichts an einen KI-Anbieter", async () => { const r = await richter(page); if (r.hinaus.length || r.zeile || r.feld) throw new Error(JSON.stringify(r).slice(0, 400)); return "keine Zeile, 0 Anfragen"; });
  // Seit dem Nachzug der Kanon-Dateien (22.12.2026) verdeckt Sage selbst und sendet ohne Namensliste nie. Die Gegenprobe gibt ihm eine: dann geht ohne die Sperre der Akte
  // eine Anfrage hinaus (verdeckt) – die Null oben kommt also von der Sperre, nicht davon, dass die Probe nichts sähe.
  await step("Gegenprobe ohne die Sperre der Akte: die Zeile ist da und eine Anfrage geht an den KI-Anbieter", async () => {
    const alt = await context.newPage(); await alt.addInitScript(() => { window.__mycelRichterAlt = true; window.SAGE_KI_MASKE_NAMEN = ["Mara Testfeld"]; }); await alt.goto(app.base, { waitUntil: "networkidle" }); await zurNetzSeite(alt); await alt.locator("[data-netz-zustand]", { hasText: "bereit" }).waitFor({ timeout: 20000 });
    await alt.evaluate(() => window.FamilienakteMycel.oeffnen()); const r = await richter(alt); await alt.close(); if (!r.zeile || !r.hinaus.length || r.hinaus.some((x) => /Mara Testfeld/.test(x))) throw new Error(JSON.stringify(r).slice(0, 400)); return `Zeile da, ${r.hinaus.length} Anfrage, verdeckt`;
  });
  await step("Seite verlassen schließt das Fenster", async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Dokumente" }).first().click({ force: true });
    await page.locator(".mega-menu button", { hasText: "Eingang" }).first().click();
    await page.waitForTimeout(500);
    return !(await page.locator("#sbkim-rdv-panel").isVisible());
  });
  // 2.28.139 (HS5, Fund Workflow PDF Pro): geht der Tresor zu, während die Akte im eigenen Netz antwortet, antwortet nichts mehr. Netz und Sprachmodell sind gestellt.
  const sperren = async (alt) => {
    const c = await browser.newContext(DESKTOP);
    await c.addInitScript(`${capacitorStub}
;(() => { window.__tresor = "offen"; ${alt ? "window.__netzSperreAlt = true;" : ""} window.Capacitor.Plugins.FamilienakteTresor = { zustand: async () => ({ status: window.__tresor, id: "erfundener-tresor-1", ort: "Tablet/Family-Projekt" }), sperren: async () => { window.__tresor = "gesperrt"; } }; })();`);
    const s = await c.newPage(); await s.goto(app.base, { waitUntil: "networkidle" }); await ready(s); await vaultFixture(s);
    await s.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); }); await s.reload({ waitUntil: "networkidle" }); await ready(s); await zurNetzSeite(s);
    await s.locator("[data-netz-zustand]", { hasText: "bereit" }).waitFor();
    await s.evaluate(async () => {
      const cfg = window.__cfg = {}, vek = (t) => { const v = new Float32Array(384); v[0] = 3; for (const w of t.toLowerCase().split(/[^a-zäöüß0-9]+/)) if (w.length > 2) { let h = 7; for (const z of w) h = Math.imul(h ^ z.codePointAt(0), 16777619); v[1 + Math.abs(h) % 383] += 1; } const n = Math.hypot(...v); return v.map((x) => x / n); };
      window.SbkimEmbedding = { init: async () => {}, embedPassage: async (t) => vek(t), embedQuery: async (t) => vek(t) };
      window.SbkimMatch = { setLocalCorpus() {}, queryLocal: async () => (cfg.korpus || []).slice(0, 3).map((e) => ({ label: e.label, anchorId: e.anchorId })) };
      const m = { network: "eigen", answering: false };
      window.SbkimRendezvous = { _meta: m, configure: (o) => { Object.assign(cfg, o); if (o.prepareCorpus) void o.prepareCorpus().then((k) => { cfg.korpus = k; }); }, connectAndAnnounce: async () => ({ ok: true }), enableAnswering: async () => { m.answering = true; return { ok: true }; }, disableAnswering: () => { m.answering = false; } };
    });
    const schalter = s.locator("[data-netz-antworten]"); await schalter.click();
    await s.locator("[data-netz-antwort-text]", { hasText: "Antwortet im eigenen Netz" }).waitFor({ timeout: 15000 });
    const fragen = () => s.evaluate(async () => (window.__cfg.match ? (await window.__cfg.match.queryLocal("Rechnung", 3)).length : 0));
    const vorher = await fragen(); await s.evaluate(() => { window.__match = window.__cfg.match; window.__tresor = "gesperrt"; });
    const gleich = await s.evaluate(async () => (await window.__match.queryLocal("Rechnung", 3)).length); // die Prüfung je Frage, noch bevor die Seite es merkt
    await s.evaluate(() => window.dispatchEvent(new Event("familienakte:pro-tresor"))); await s.waitForTimeout(400);
    const r = { vorher, gleich, an: await schalter.isChecked(), antwortet: await s.evaluate(() => window.SbkimRendezvous._meta.answering), text: await s.locator("[data-netz-antwort-text]").innerText() };
    await c.close(); return r;
  };
  await step("Tresor gesperrt: keine Antwort mehr, Schalter aus, Grund steht da", async () => { const r = await sperren(false); return soll(r.vorher > 0 && r.gleich === 0 && !r.an && !r.antwortet && /Akte ist gesperrt/.test(r.text), JSON.stringify(r)) && JSON.stringify(r); });
  await step("Gegenprobe alter Stand: bei gesperrtem Tresor geht die Antwort hinaus", async () => { const r = await sperren(true); return soll(r.gleich > 0 && r.antwortet, JSON.stringify(r)) && JSON.stringify(r); });
  const handy = await (await browser.newContext(HANDY)).newPage();
  await handy.goto(app.base, { waitUntil: "networkidle" }); await ready(handy);
  await step("Handy 390 px: Netz-Seite ohne Querrollen", async () => {
    await handy.evaluate(() => window.scrollTo(0, 0));
    await footer(handy, "Einstellungen"); await handy.locator("[data-einstellungen-netz]").click();
    await handy.locator("[data-netz-seite]").waitFor({ timeout: 10000 });
    const ueber = await handy.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    return ueber <= 1 ? `Überlauf ${ueber} px` : false;
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Netz (Mycel)"));
