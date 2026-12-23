// Spracheingabe „Android“ aus dem Familienbüro (02.12.2026, Pin lib/sprache/HERKUNFT.json): Android-App mit gestelltem Plugin
// „AndroidDiktat“. Geprüft: ab Werk „Android“ · Pausen (mehrere fertige Abschnitte) · Teilstücke werden nicht fest eingefügt ·
// Ende erst auf den zweiten Tipp · gewähltes Mikrofon (Bluetooth) geht an start · Gegenrichtung „Google“ nimmt das Plugin nicht.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors } from "./_harness.mjs";

const diktatStub = `(() => {
  const l = {}; const st = window.__diktat = { starts: [], stops: 0, emit: (n, d) => (l[n] || []).forEach((f) => f(d)) };
  window.Capacitor.Plugins.AndroidDiktat = {
    verfuegbar: async () => ({ da: true }),
    start: async (o) => { st.starts.push(o); st.emit('zustand', { hoert: true }); return {}; },
    stop: async () => { st.stops++; st.emit('ende', {}); return {}; },
    mikrofone: async () => ({ mikrofone: [{ id: 7, art: 'bluetooth', name: 'Funkgerät' }], waehlbar: true }),
    mikrofonSetzen: async () => ({ ok: true }), mikrofonLoesen: async () => ({}),
    addListener: (n, f) => { (l[n] ||= []).push(f); return { remove() { l[n] = (l[n] || []).filter((x) => x !== f); } }; },
  };
})();`;

const app = await startApp();
const browser = await launchBrowser();
const context = await browser.newContext(DESKTOP);
await context.addInitScript(capacitorStub + "\n" + diktatStub);
if (process.env.GEGEN === "1") await context.addInitScript(() => { window.__aufnahmeAlt = true; window.__androidStummAlt = true; }); // Gegenprobe: Stand bis 2.28.138
const page = await context.newPage(); page.setDefaultTimeout(15000);
const errors = collectErrors(page);
try {
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(() => window.__capState && (window.__capState.offline = false));
  const karte = page.locator("[data-spracherkennung]");
  await step("Karte „Spracherkennung“: Google · Android · Auf dem Gerät, ab Werk „Android“; Mikrofon-Liste mit Bluetooth", async () => {
    await footer(page, "Einstellungen"); await karte.waitFor();
    soll(await karte.locator('[data-sr-weg="android"][aria-checked="true"]').count() === 1 && await karte.locator('[data-sr-weg="google"][aria-checked="false"]').count() === 1, "ab Werk nicht Android");
    const opt = await karte.locator("[data-sr-mikrofon] option").allInnerTexts();
    return soll(opt.some((t) => /Funkgerät/.test(t)), opt) && opt.join(" · ");
  });
  await step("Mikrofon „Funkgerät“ wählen – die Wahl bleibt", async () => {
    const wert = await karte.locator("[data-sr-mikrofon] option", { hasText: "Funkgerät" }).getAttribute("value");
    await karte.locator("[data-sr-mikrofon] select").selectOption(wert);
    return soll((await page.evaluate(() => localStorage.getItem("fb-mikrofon"))) === wert, wert) && wert;
  });
  await step("Suchfeld-Mikrofon: hört über das Plugin, Pausen erlaubt, Teilstück nicht fest, Ende erst auf zweiten Tipp", async () => {
    const feld = page.locator(".global-search input").first();
    const knopf = page.locator(".global-search .dictation-control button").first();
    await knopf.click();
    await page.waitForFunction(() => window.__diktat.starts.length === 1, null, { timeout: 5000 });
    const start = await page.evaluate(() => window.__diktat.starts[0]);
    soll(start.mikrofon === 7 && /^de-DE$/.test(start.language), start);
    await page.evaluate(() => { window.__diktat.emit('teil', { text: 'Rechnung vom Mai', fertig: true }); window.__diktat.emit('teil', { text: 'und noch', fertig: false }); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { window.__diktat.emit('teil', { text: 'und noch die Garantie', fertig: true }); });
    await page.waitForTimeout(300);
    const wert = await feld.inputValue();
    soll(/Rechnung vom Mai/.test(wert) && /Garantie/.test(wert) && await page.evaluate(() => window.__diktat.stops) === 0, { wert });
    await knopf.click();
    await page.waitForFunction(() => window.__diktat.stops === 1, null, { timeout: 5000 });
    return wert;
  });
  // 22.12.2026: wie das echte Plugin – solange die Erlaubnis gefragt wird, hört es nicht zu, und stop() tut dann nichts.
  await step("Stopp während Androids Erlaubnis-Frage: danach hört das Plugin nicht weiter zu", async () => {
    await page.evaluate(() => { const P = window.Capacitor.Plugins.AndroidDiktat, d = window.__diktat; window.__alt = { start: P.start, stop: P.stop }; d.hoert = false;
      P.start = async (o) => { d.starts.push(o); await new Promise((r) => setTimeout(r, 800)); d.hoert = true; return {}; }; P.stop = async () => { d.stops++; if (d.hoert) { d.hoert = false; d.emit("ende", {}); } return {}; }; });
    const n = await page.evaluate(() => window.__diktat.starts.length), knopf = page.locator(".global-search .dictation-control button").first();
    await knopf.click(); await page.waitForFunction((x) => window.__diktat.starts.length > x, n, { timeout: 5000 }); await page.waitForTimeout(150); await knopf.click(); await page.waitForTimeout(1300);
    const hoert = await page.evaluate(() => { const h = window.__diktat.hoert; Object.assign(window.Capacitor.Plugins.AndroidDiktat, window.__alt); return h; });
    return soll(!hoert, "Plugin hört noch zu") && "aus";
  });
  if (process.env.GEGEN !== "1") await step("Stopp während der Frage und gleich neu gestartet: der späte Halt des ersten beendet das zweite Diktat nicht", async () => {
    await page.evaluate(() => { const P = window.Capacitor.Plugins.AndroidDiktat, d = window.__diktat; window.__alt = { start: P.start, stop: P.stop }; d.hoert = false; let warten = 900;
      P.start = async (o) => { d.starts.push(o); const w = warten; warten = 100; await new Promise((r) => setTimeout(r, w)); d.hoert = true; return {}; }; P.stop = async () => { d.stops++; if (d.hoert) { d.hoert = false; d.emit("ende", {}); } return {}; }; });
    const knopf = page.locator(".global-search .dictation-control button").first();
    await knopf.click(); await page.waitForTimeout(100); await knopf.click(); await page.waitForTimeout(100); await knopf.click(); await page.waitForTimeout(1300);
    const hoert = await page.evaluate(() => window.__diktat.hoert), an = await knopf.getAttribute("aria-pressed"); await knopf.click(); await page.waitForTimeout(200);
    const danach = await page.evaluate(() => { const h = window.__diktat.hoert; Object.assign(window.Capacitor.Plugins.AndroidDiktat, window.__alt); return h; });
    return soll(hoert && an === "true" && !danach, { hoert, an, danach }) && "läuft weiter, Stopp wirkt";
  });
  // 23.12.2026 (Fund Workflow PDF Pro, Android 12): der Dienst nimmt den Auftrag an und meldet gar nichts mehr. Vorher lief „Aufnahme läuft“ endlos ohne Text und ohne Hinweis.
  const stumm = (art, nichtsAb = 20000) => page.evaluate(([w, n]) => { const P = window.Capacitor.Plugins.AndroidDiktat, S = window.Capacitor.Plugins.ProSpeech, d = window.__diktat; window.__androidStummAb = 700; window.__androidNichtsAb = n;
    window.__alt = { start: P.start, SR: window.SpeechRecognition, W: window.webkitSpeechRecognition, listen: S.listen }; window.__fenster = 0; S.listen = async () => { window.__fenster++; return { text: "aus dem Sprachfenster" }; };
    P.start = async (o) => { d.starts.push(o); if (w === "hoert") d.emit("zustand", { hoert: true }); if (w === "sprache") setTimeout(() => d.emit("ende", { fehler: "language-not-supported" }), 50); return {}; };
    if (w === "ohne") { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; } }, [art, nichtsAb]);
  const zurueck = () => page.evaluate(() => { const { start, SR, W, listen } = window.__alt; window.Capacitor.Plugins.AndroidDiktat.start = start; window.Capacitor.Plugins.ProSpeech.listen = listen; window.SpeechRecognition = SR; window.webkitSpeechRecognition = W; });
  const mikro = page.locator(".global-search .dictation-control button").first(), suche = page.locator(".global-search input").first(), aus = async () => { if (await mikro.getAttribute("aria-pressed") === "true") await mikro.click(); await zurueck(); await page.waitForTimeout(200); };
  await step("Der Dienst hört zu, versteht aber nichts: ein sichtbarer Hinweis nennt den Weg, das Diktat läuft weiter", async () => {
    await stumm("hoert", 600); await suche.fill(""); await mikro.click(); try { await page.waitForFunction(() => /Noch nichts verstanden/.test(document.body.innerText), null, { timeout: 4000 }); return soll(await mikro.getAttribute("aria-pressed") === "true" && await page.evaluate(() => window.__fenster === 0), "Diktat beendet") && "Hinweis da, hört weiter"; } finally { await aus(); }
  });
  await step("Die Sprache fehlt dem Dienst: Androids Sprachfenster übernimmt", async () => {
    await stumm("sprache"); await suche.fill(""); await mikro.click(); try { await page.waitForFunction(() => /aus dem Sprachfenster/.test(document.querySelector(".global-search input").value), null, { timeout: 4000 }); return "Text aus dem Sprachfenster"; } finally { await aus(); }
  });
  await step("Der Dienst antwortet gar nicht und es gibt kein Sprachfenster: das Diktat endet mit Grund", async () => {
    await stumm("ohne"); await suche.fill(""); await mikro.click(); try { await page.waitForFunction(() => /antwortet nicht/.test(document.body.innerText), null, { timeout: 4000 }); return soll(await mikro.getAttribute("aria-pressed") === "false", "läuft noch") && "Grund steht da"; } finally { await aus(); }
  });
  await step("Der Dienst antwortet gar nicht: nach der Zeitgrenze kommt der Text aus Androids Sprachfenster, der Dienst ist gestoppt; der nächste Tipp geht gleich dorthin", async () => {
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await page.evaluate(() => window.__capState && (window.__capState.offline = false));
    await stumm("still"); await suche.fill(""); const vor = await page.evaluate(() => window.__diktat.stops); await mikro.click();
    try { await page.waitForFunction(() => /aus dem Sprachfenster/.test(document.querySelector(".global-search input").value), null, { timeout: 4000 }); const a = await page.evaluate(() => ({ f: window.__fenster, st: window.__diktat.stops, n: window.__diktat.starts.length }));
      await suche.fill(""); await mikro.click(); await page.waitForFunction(() => window.__fenster === 2, null, { timeout: 500 }); const b = await page.evaluate(() => window.__diktat.starts.length);
      return soll(a.f === 1 && a.st === vor + 1 && a.n === b, { a, b, vor }) && "Sprachfenster, danach direkt"; } finally { await aus(); }
  });
  await step("Gegenrichtung: „Google“ gewählt – das Plugin wird nicht gestartet", async () => {
    await footer(page, "Einstellungen"); await karte.waitFor();
    await karte.locator('[data-sr-weg="google"]').click();
    const vorher = await page.evaluate(() => window.__diktat.starts.length);
    await page.locator(".global-search .dictation-control button").first().click();
    await page.waitForTimeout(800);
    return soll(await page.evaluate(() => window.__diktat.starts.length) === vorher, "Plugin trotzdem gestartet") && "Plugin bleibt aus";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource|favicon/.test(x)); return soll(!e.length, e.join(" | ")); });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Spracheingabe Android"));
