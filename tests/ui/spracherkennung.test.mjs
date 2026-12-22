// Spracherkennung auf dem Gerät (Nachtsitzung 01.12.2026): Karte unter „Tresor & Backup“, Testfeld mit gestellter Google-Erkennung,
// gemeinsame Ablage über ein gestelltes Plugin „ModellAblage“ (Stufe „Klein“ von einer anderen App schon geladen), Whisper am Mikrofon
// des Suchfelds mit gestelltem transformers.js und dem gestellten Mikrofon von Chromium. Kein echtes Modell (zu groß für eine Probe;
// gemessen ist der Kern in Mein Rezeptbuch und Mein Mixarium). Handy 360 px: kein Querlaufen, Kontrast der Knöpfe.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors, internetAn } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const SATZ = "Für 4 Personen 250 Gramm Mehl, 2 Eier und eine Prise Salz verrühren und 20 Minuten bei 180 Grad backen.";
// Gestellte Browser-Erkennung (Chromium hat ein eigenes SpeechRecognition – beide Namen stellen).
const googleStub = `(() => { class G { constructor(){ this.lang='de-DE'; } start(){ setTimeout(()=>{ this.onstart&&this.onstart(); const r=[{transcript:${JSON.stringify(SATZ)}}]; r.isFinal=true; setTimeout(()=>{ this.onresult&&this.onresult({resultIndex:0,results:[r]}); },150); },50); } stop(){ setTimeout(()=>this.onend&&this.onend(),30); } abort(){ this.stop(); } }
  window.SpeechRecognition = G; window.webkitSpeechRecognition = G; })();`;
// Gestelltes Plugin der gemeinsamen Ablage: Klein liegt schon im Ordner (Prüfsummen = Pins des Kerns), geladen von „Mein Mixarium“.
const ablageStub = (gewaehlt) => `(() => {
  const KLEIN = { 'onnx/encoder_model_int8.onnx': ['ca6177401f86a2c6b4dc5f7fc02fbca680678906bd0c22f6d89f0b80f124253f', 23201297], 'onnx/decoder_model_merged_int8.onnx': ['fa3ef9902734ce5ae6f9ef2bdb2ba9a6c4b5785b09f4f420ce036573dc9d090b', 53693315] };
  const ORD = 'Whisper-Sprachmodelle/Klein (whisper-base)/';
  const st = window.__ablage = { gewaehlt: ${gewaehlt}, texte: {}, fragen: 0, erlaubnis: 'prompt' };
  const P = {
    stand: async () => ({ gewaehlt: st.gewaehlt, ort: st.gewaehlt ? 'KI-Modelle' : '', schreiben: true, binaer: true }),
    wahl: async () => { st.gewaehlt = true; return { ort: 'KI-Modelle' }; },
    info: async ({ pfad }) => { if (!st.gewaehlt || !pfad.startsWith(ORD)) return { da: false, groesse: 0 }; const d = pfad.slice(ORD.length); return { da: true, groesse: KLEIN[d] ? KLEIN[d][1] : 100 }; },
    pruefsumme: async ({ pfad }) => ({ sha256: pfad.startsWith(ORD) && KLEIN[pfad.slice(ORD.length)] ? KLEIN[pfad.slice(ORD.length)][0] : '' }),
    schreibeText: async ({ pfad, text }) => { st.texte[pfad] = text; },
    loeschen: async () => ({ geloescht: true }), umbenennen: async () => ({ ok: true }),
    checkPermissions: async () => ({ mikrofon: st.erlaubnis }),
    requestPermissions: async () => { st.fragen++; st.weiterWaehrend = localStorage.getItem('familienakte-sr-weiter-v1'); st.erlaubnis = 'granted'; return { mikrofon: 'granted' }; },
  };
  const warte = () => { if (window.Capacitor && window.Capacitor.Plugins) { window.Capacitor.Plugins.ModellAblage = P; } else setTimeout(warte, 0); }; warte();
})();`;
// Gestelltes transformers.js: ein Modul mit env und pipeline; die Erkennung braucht 1,2 s, damit die drehenden Punkte zu sehen sind.
const TRANSFORMERS = `export const env = { backends: { onnx: { wasm: {} } } };
export async function pipeline() { const f = async () => { await new Promise((r) => setTimeout(r, 1200)); return { text: 'Garantie für die Waschmaschine prüfen' }; }; f.dispose = async () => {}; return f; }`;
const LIESMICH = "Whisper-Sprachmodelle\n\nHier liegen Sprachmodelle.\n\nBenutzt von:\n  - Mein Mixarium\n\nInhalt:\n  Klein (whisper-base) · 77 MB · geladen von Mein Mixarium\n\n";

// Kontrast nach WCAG zwischen Schrift und dem ersten nicht durchsichtigen Hintergrund.
const kontrastSkript = () => [...document.querySelectorAll(".spracherkennung-karte button:not(:disabled), .spracherkennung-karte small, .spracherkennung-karte .sr-hin")].map((el) => {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  let bg = null; for (let n = el; n && !bg; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || (c.length === 4 && c[3] > 0.5)) bg = c.slice(0, 3); } bg ||= [255, 255, 255];
  const fg = rgb(getComputedStyle(el).color).slice(0, 3); const a = lum(fg), b = lum(bg);
  return { text: (el.textContent || "").trim().slice(0, 30), ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
}).filter((x) => x.text);

const GEGEN = process.env.GEGEN === "1"; // Gegenprobe zu „Stopp vor dem Öffnen“: Stand bis 2.28.138 (__aufnahmeAlt)
const app = await startApp();
const browser = await launchBrowser({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
try {
  /* ---------- Web-App (kein Plugin) ---------- */
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(googleStub);
  const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const karte = page.locator("[data-spracherkennung]");
  await step("Tresor & Backup: Karte „Spracherkennung“, ab Werk Google, „Auf dem Gerät“ gesperrt, drei Stufen als Zeilen mit „Laden“", async () => {
    await footer(page, "Einstellungen"); await karte.waitFor();
    const text = (await karte.innerText()).replace(/\s+/g, " ");
    soll(await karte.locator('[data-sr-weg="google"][aria-checked="true"]').count() === 1 && await karte.locator('[data-sr-weg="geraet"]').isDisabled(), "Wahl");
    soll(await karte.locator("[data-sr-laden]").count() === 3 && /Mittel · empfohlen · 249 MB Laden/.test(text) && /Klein · 77 MB Laden/.test(text), text.slice(0, 300));
    // HS2 14.12.2026: je Stufe eine schlanke Zeile, kein zweites „Google“ oben rechts, Erklärsatz hinter ⓘ bzw. als Grund am gesperrten Knopf
    const zeilen = await karte.locator("[data-sr-stufe]").evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().height)));
    soll(zeilen.every((h) => h <= 44) && (text.match(/Google/g) || []).length === 1 && !/wird wählbar/.test(text) && /wählbar, sobald eine Stufe geladen ist/.test(await karte.locator('[data-sr-weg="geraet"]').getAttribute("title") || ""), { zeilen, text: text.slice(0, 200) });
    return "Google · 3× Laden · Mittel empfohlen";
  });
  await step("Erklärtexte hinter dem Fragezeichen, anfangs zu; in der Web-App keine „Ablage wählen“", async () => {
    soll(await page.locator(".start-info-panel").count() === 0 && await karte.locator(".start-info-trigger").count() >= 1, "Info offen?");
    return soll(await karte.locator("[data-sr-ablage]").count() === 0, "Ablage in der Web-App?") && "zu · keine Ablage";
  });
  await step("Testfeld: Google über denselben Weg wie das Diktat – Text, Trefferquote 100 %, „Google nehmen“", async () => {
    await karte.locator("[data-sr-test]").click();
    await karte.locator("[data-sr-satz]").waitFor();
    soll(await karte.locator('[data-sr-los="geraet"]').isDisabled(), "Whisper ohne Stufe wählbar?");
    await karte.locator('[data-sr-los="google"]').click();
    await page.waitForTimeout(800);   /* erst sprechen, dann „Fertig“ */
    await karte.locator("[data-sr-fertig]").click();
    await page.waitForFunction(() => /100 %/.test(document.querySelector('[data-sr-ergebnis="google"] [data-sr-quote]')?.textContent || ""), null, { timeout: 8000 });
    const t = await karte.locator('[data-sr-ergebnis="google"]').innerText();
    return soll(/Mehl/.test(t) && /Google nehmen/.test(t), t) && "100 %";
  });
  await step("Handy 360 px: kein Querlaufen, Kontrast jeder Beschriftung ≥ 4,5:1", async () => {
    await page.setViewportSize({ width: 360, height: 800 }); await page.waitForTimeout(400);
    const quer = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const k = await page.evaluate(kontrastSkript), schwach = k.filter((x) => x.ratio < 4.5);
    return soll(quer <= 0 && !schwach.length, { quer, schwach }) && `quer ${quer} px · ${k.length} Beschriftungen, kleinster Kontrast ${Math.min(...k.map((x) => x.ratio)).toFixed(1)}:1`;
  });
  if (errors.length) console.log("Konsole:", errors.slice(0, 5));
  await context.close();

  /* ---------- Android-App (gestellte Hülle + Ablage) ---------- */
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(capacitorStub); await ctx.addInitScript(ablageStub(false));
  await ctx.route("https://localhost/_modellablage/**", (route) => { const u = decodeURIComponent(new URL(route.request().url()).pathname); return u.endsWith("Whisper-Sprachmodelle/LIESMICH.txt") ? route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "content-type": "text/plain" }, body: LIESMICH }) : route.fulfill({ status: 404, headers: { "access-control-allow-origin": "*" }, body: "" }); });
  await ctx.route("https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/**", (route) => route.fulfill({ status: 200, headers: { "content-type": "text/javascript", "access-control-allow-origin": "*" }, body: TRANSFORMERS }));
  const p2 = await ctx.newPage(); p2.setDefaultTimeout(15000); const fehler2 = collectErrors(p2);
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2); await vaultFixture(p2);
  // In der APK ist die Ablage dieselbe Herkunft (https://localhost); hier ist sie fremd – darum Internet der App an.
  await internetAn(p2);
  const k2 = p2.locator("[data-spracherkennung]");
  await step("APK: „Ablage wählen“ mit dem Satz zu KI-Modelle; nach der Wahl trägt sich die Akte in LIESMICH.txt ein (neben Mein Mixarium)", async () => {
    await footer(p2, "Einstellungen"); await k2.waitFor();
    soll(/Lege einen Ordner KI-Modelle an und wähle ihn\. Alle Apps wählen denselben\./.test((await k2.innerText()).replace(/\s+/g, " ")), "Satz fehlt");
    await k2.locator("[data-sr-ablage-waehlen]").click();
    await p2.waitForFunction(() => /Ablage gewählt/.test(document.querySelector("[data-sr-meldung]")?.textContent || ""), null, { timeout: 15000 });
    const t = await p2.evaluate(() => window.__ablage.texte["Whisper-Sprachmodelle/LIESMICH.txt"] || "");
    return soll(/- Mein Mixarium/.test(t) && /- Familienakte/.test(t) && /Klein \(whisper-base\) · 77 MB · geladen von Mein Mixarium/.test(t), t) && "eingetragen, „geladen von“ bleibt";
  });
  await step("Stufe Klein liegt schon im Ordner: „vorhanden (von Mein Mixarium geladen)“, kein Download, „Auf dem Gerät“ wählbar", async () => {
    await p2.waitForFunction(() => /vorhanden \(von Mein Mixarium geladen\)/.test(document.querySelector('[data-sr-stufe="klein"]')?.textContent || ""), null, { timeout: 10000 });
    soll(await k2.locator('[data-sr-laden="klein"]').count() === 0 && !(await k2.locator('[data-sr-weg="geraet"]').isDisabled()), "Klein");
    return /in KI-Modelle/.test(await k2.locator("[data-sr-ablage]").innerText()) && "vorhanden";
  });
  await step("„Auf dem Gerät“ wählen: Klein in Gebrauch, gemerkt", async () => {
    await k2.locator('[data-sr-weg="geraet"]').click();
    const w = await p2.evaluate(() => JSON.parse(localStorage.getItem("familienakte-spracherkennung-v1") || "{}"));
    return soll(w.weg === "geraet" && w.stufe === "klein" && /in Gebrauch/.test(await k2.locator('[data-sr-stufe="klein"]').innerText()), w) && "geraet/klein";
  });
  await step("Fail-soft: Internet der App aus und Modell noch nicht geladen → das Mikrofon nimmt Androids Sprachfenster (Google)", async () => {
    await p2.evaluate(() => window.scrollTo(0, 0));
    await p2.click(".netz-schalter"); await p2.waitForSelector('.netz-schalter[data-netz="aus"]');
    const vorher = await p2.evaluate(() => window.__capState.spoken.length);
    await p2.locator(".dictation-button").first().click();
    await p2.waitForFunction((n) => window.__capState.spoken.length > n, vorher, { timeout: 5000 });
    await p2.waitForTimeout(800);
    soll(await p2.evaluate(() => window.__ablage.fragen) === 0, "Whisper-Erlaubnis gefragt?");
    await internetAn(p2); await p2.waitForTimeout(300);
    return "Sprachfenster, keine Mikrofon-Frage";
  });
  await step("Mikrofon im Suchfeld: Erlaubnis vorab über das Plugin (mit „Weiter“-Merker), Whisper hört, „Modell erkennt … N s“ mit drehenden Punkten, Text kommt ins Feld", async () => {
    await p2.evaluate(() => window.scrollTo(0, 0));
    const knopf = p2.locator(".dictation-button").first();
    soll(!(await knopf.isDisabled()), "Mikrofon gesperrt (Internet aus, aber Whisper braucht keins)");
    await knopf.click();
    await p2.waitForFunction(() => window.__ablage.fragen === 1, null, { timeout: 5000 });
    await p2.locator(".dictation-status").first().waitFor({ timeout: 15000 });
    await p2.waitForTimeout(600); await knopf.click();   /* Fertig: nur die Aufnahme endet, das Ergebnis kommt noch */
    await p2.locator("[data-denkt]").first().waitFor({ timeout: 8000 });
    const denkt = await p2.locator("[data-denkt]").first().innerText();
    await p2.waitForFunction(() => [...document.querySelectorAll(".such-feld input, .voice-field input")].some((i) => /Waschmaschine/.test(i.value)), null, { timeout: 15000 });
    const st = await p2.evaluate(() => ({ weiter: window.__ablage.weiterWaehrend, danach: localStorage.getItem("familienakte-sr-weiter-v1") }));
    soll(/Modell (lädt|erkennt) … \d+ s/.test(denkt) && /"wo":"diktat"/.test(st.weiter || "") && st.danach === null, { denkt, st });
    await p2.waitForFunction(() => !document.querySelector("[data-denkt]"), null, { timeout: 5000 });
    return `„${denkt}“ · Weiter-Merker während der Frage, danach weg`;
  });
  // 22.12.2026 (Fund Workflow PDF Pro): ein Stopp, bevor das Mikrofon offen ist, wurde verschluckt – es ging danach auf und blieb an. Gezählt werden geöffnete und geschlossene Mikrofone.
  await p2.evaluate((alt) => {
    window.__aufnahmeAlt = alt; const m = navigator.mediaDevices, o = m.getUserMedia.bind(m), x = window.__mik = { langsam: 900, frage: 0, auf: 0, zu: 0 }, warte = (n) => new Promise((r) => setTimeout(r, n));
    m.getUserMedia = async (c) => { await warte(x.langsam); const s = await o(c); x.auf++; for (const t of s.getTracks()) { const stop = t.stop.bind(t); t.stop = () => { x.zu++; stop(); }; } return s; };
    const P = window.Capacitor.Plugins.ModellAblage, e = P.checkPermissions; P.checkPermissions = async () => { await warte(x.frage); return e(); };
  }, GEGEN);
  const mik = () => p2.evaluate(() => ({ auf: window.__mik.auf, offen: window.__mik.auf - window.__mik.zu }));
  const aus = async () => { await p2.waitForTimeout(1500); return p2.evaluate(() => !document.querySelector(".dictation-status") && !document.querySelector("[data-denkt]")); };
  await step("Stopp, bevor das Mikrofon offen ist: es geht gleich wieder zu, die Anzeige ist aus", async () => {
    const knopf = p2.locator(".dictation-button").first(); await knopf.click(); await p2.locator(".dictation-status").first().waitFor({ timeout: 5000 }); await knopf.click();
    const still = await aus(), m = await mik(); return soll(still && m.offen === 0 && m.auf === 1, { still, m }) && "auf und sofort zu";
  });
  await step("Zweiter Tipp während der Erlaubnis-Frage: das Mikrofon geht gar nicht erst auf", async () => {
    await p2.evaluate(() => { window.__mik.frage = 700; window.__mik.langsam = 0; }); const vorher = await mik(), knopf = p2.locator(".dictation-button").first();
    await knopf.click(); await p2.waitForTimeout(150); await knopf.click();
    const still = await aus(), m = await mik(); return soll(still && m.auf === vorher.auf, { still, vorher, m }) && "zu geblieben";
  });
  if (!GEGEN) await step("Danach geht das Diktat wie immer: aufnehmen, „Fertig“, Text im Feld, Mikrofon zu", async () => {
    await p2.evaluate(() => { window.__mik.frage = 0; }); const feld = p2.locator(".such-feld input, .voice-field input").first(); await feld.fill(""); const knopf = p2.locator(".dictation-button").first();
    await knopf.click(); await p2.locator(".dictation-status").first().waitFor({ timeout: 5000 }); await p2.waitForTimeout(900); await knopf.click();
    await p2.waitForFunction(() => [...document.querySelectorAll(".such-feld input, .voice-field input")].some((i) => /Waschmaschine/.test(i.value)), null, { timeout: 15000 });
    const m = await mik(); return soll(m.offen === 0, m) && "Text da, Mikrofon zu";
  });
  await step("Fest gewähltes Mikrofon, das nicht mehr da ist (zweite Anfrage im Baustein): Stopp dazwischen – kein Mikrofon bleibt offen", async () => {
    await p2.evaluate(() => { localStorage.setItem("fb-mikrofon", "abgesteckt"); window.__mik.langsam = 700; }); const knopf = p2.locator(".dictation-button").first();
    await knopf.click(); await p2.locator(".dictation-status").first().waitFor({ timeout: 5000 }); await p2.waitForTimeout(300); await knopf.click();
    const still = await aus(), m = await mik(); await p2.evaluate(() => localStorage.removeItem("fb-mikrofon")); return soll(still && m.offen === 0, { still, m }) && "zu";
  });
  await step("Aufnahme scheitert nach dem Öffnen (kein AudioContext): das Mikrofon geht wieder zu", async () => {
    await p2.evaluate(() => { window.__mik.langsam = 0; window.__AC = window.AudioContext; window.AudioContext = class { constructor() { throw new Error("kein Ton"); } }; }); const vorher = await mik(), knopf = p2.locator(".dictation-button").first();
    await knopf.click(); await p2.waitForFunction((n) => window.__mik.auf > n, vorher.auf, { timeout: 5000 });
    const still = await aus(), m = await mik(); await p2.evaluate(() => { window.AudioContext = window.__AC; }); return soll(still && m.offen === vorher.offen && m.offen === 0, { still, vorher, m }) && "zu";
  });
  await step("Testfeld in den Einstellungen: „Fertig“ vor dem Öffnen beendet, kein Mikrofon bleibt offen", async () => {
    await p2.evaluate(() => { window.__mik.langsam = 900; }); await footer(p2, "Einstellungen"); const k = p2.locator("[data-spracherkennung]"); await k.waitFor(); if (!await k.locator("[data-sr-satz]").count()) await k.locator("[data-sr-test]").click();
    const vorher = await mik(); await k.locator('[data-sr-los="geraet"]').click(); await k.locator("[data-sr-fertig]").click(); await k.locator('[data-sr-los="geraet"]').waitFor({ timeout: 5000 });
    await p2.waitForTimeout(1200); const m = await mik(); return soll(m.offen === vorher.offen && m.offen === 0, { vorher, m }) && "beendet";
  });
  if (fehler2.length) console.log("Konsole (APK):", fehler2.slice(0, 8));
  await ctx.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Spracherkennung"));
