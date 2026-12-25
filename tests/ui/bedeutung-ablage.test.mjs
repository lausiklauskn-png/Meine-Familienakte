// Bedeutungsmodell in der gemeinsamen Ablage (Brief 02.12.2026): die Karte „Private Bedeutungssuche“ nennt den Ort, legt eine Stufe aus
// dem Speicher der App in die Ablage (Sprachkern kopiert und prüft, dann räumt der Lader – nichts wird geladen), und der Mülleimer fragt
// bei einer Stufe in der Ablage nach den anderen Apps. Gestellt: die Hülle (FamilyModels, ModellAblage, Schreibkanal). Kein echtes Modell.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors, internetAn } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const GROSS_SHA = "0a8d65db9a36f810ba5da15249f13145fcdc7890e6656f1fd38cd8b7c4db1fca", GROSS_N = 561768762;
const huelle = `(() => {
  const ORD = 'Bedeutungsmodelle/Xenova/multilingual-e5-large/';
  const st = window.__fa = { ort: 'app', nurAblage: 0, remove: 0, install: 0, geschrieben: {}, inAblage: false, texte: {}, geloescht: [], laden: 0 };
  const modell = (stage, id, revision, dim) => ({ id, revision, dim, installed: stage === 'gross' ? st.ort !== '' : false, running: false, present: stage === 'gross' && st.ort === 'app' ? GROESSE : 0,
    total: GROESSE, done: 0, error: '', source: '', ort: stage === 'gross' ? st.ort : '', ablage: stage === 'gross' && st.inAblage ? 'ja' : 'nein' });
  const GROESSE = 580000000;
  const zustand = () => ({ localAssets: true, models: { klein: modell('klein', 'Xenova/multilingual-e5-small', '761b726dd34fb83930e26aab4e9ac3899aa1fa78', 384),
    mittel: modell('mittel', 'Xenova/multilingual-e5-base', '1ec9243030a27d1a115d5c340572074c125b58b2', 768),
    gross: modell('gross', 'Xenova/multilingual-e5-large', '00fc3aeb3dbb95842de2ac1961d33c6319acf57b', 1024) } });
  const FM = { getState: async () => zustand(), install: async () => { st.install++; return zustand(); }, cancel: async () => zustand(),
    remove: async () => { st.remove++; if (st.ort === 'app') st.ort = ''; return zustand(); },
    nurAblage: async () => { st.nurAblage++; if (!st.inAblage) throw new Error('MODEL_NOT_IN_ABLAGE'); st.ort = 'ablage'; return zustand(); } };
  const groesse = (d) => d === 'onnx/model_quantized.onnx' ? ${GROSS_N} : 100;
  const AB = {
    stand: async () => ({ gewaehlt: true, ort: 'KI-Modelle', schreiben: true, binaer: true }),
    info: async ({ pfad }) => {
      if (st.geschrieben[pfad]) return { da: true, groesse: groesse(pfad.split('/').slice(-2).join('/').replace(/^[^o]*\\//, '')) };
      if (st.inAblage && pfad.startsWith(ORD)) return { da: true, groesse: groesse(pfad.slice(ORD.length)) };
      return { da: false, groesse: 0 };
    },
    pruefsumme: async ({ pfad }) => ({ sha256: /model_quantized\\.onnx$/.test(pfad) && (st.geschrieben[pfad] || st.inAblage) ? '${GROSS_SHA}' : '' }),
    schreibeText: async ({ pfad, text }) => { st.texte[pfad] = text; },
    loeschen: async ({ pfad }) => { st.geloescht.push(pfad); if (pfad === ORD.slice(0, -1)) st.inAblage = false; return { geloescht: true }; },
    umbenennen: async ({ pfad }) => { if (/\\.laedt-/.test(pfad)) { st.inAblage = true; st.geschrieben = {}; } return { ok: true }; },
    checkPermissions: async () => ({ mikrofon: 'granted' }), requestPermissions: async () => ({ mikrofon: 'granted' }),
  };
  let offen = null;
  window.MxAblageSchreiben = { postMessage(m) { if (typeof m === 'string' && m.startsWith('{')) { const j = JSON.parse(m); if (j.art === 'auf') offen = j.pfad; } else if (offen) st.geschrieben[offen] = true;
    setTimeout(() => this.onmessage && this.onmessage({ data: 'ok' }), 0); } };
  const warte = () => { if (window.Capacitor && window.Capacitor.Plugins) { window.Capacitor.Plugins.FamilyModels = FM; window.Capacitor.Plugins.ModellAblage = AB; } else setTimeout(warte, 0); }; warte();
})();`;

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(capacitorStub); await ctx.addInitScript(huelle);
  await ctx.route("**/_fa_models/gross/model/**", (route) => { ctx.__geholt = (ctx.__geholt || 0) + 1; return route.fulfill({ status: 200, body: "x".repeat(64) }); });
  await ctx.route("https://localhost/_modellablage/**", (route) => route.fulfill({ status: 404, headers: { "access-control-allow-origin": "*" }, body: "" }));
  await ctx.route(/huggingface\.co|family-projekt\.de\/models|jsdelivr|unpkg/, (route) => { ctx.__netz = (ctx.__netz || 0) + 1; return route.abort(); });
  const page = await ctx.newPage(); page.setDefaultTimeout(15000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  // In der APK ist die Ablage dieselbe Herkunft (https://localhost); hier ist sie fremd – darum Internet der App an (wie spracherkennung.test).
  await internetAn(page);
  const panel = page.locator(".private-meaning");
  await step("Karte öffnen, Stufe Groß: „Liegt nur in dieser App“ und Knopf „In die gemeinsame Ablage legen“", async () => {
    await footer(page, "Einstellungen"); await panel.waitFor();
    await panel.locator("button", { hasText: "Gerät, Modelle und Suchindex" }).click();
    await panel.locator("select").selectOption("gross");
    await page.waitForSelector('[data-modell-ort="app"]');
    soll(/Liegt nur in dieser App/.test(await panel.locator("[data-modell-ort]").innerText()), "Ort");
    return soll(await panel.locator("[data-ablage-umzug]").count() === 1, "Knopf fehlt") && "Ort: nur in dieser App";
  });
  await step("Umzug: Sprachkern kopiert in Bedeutungsmodelle/Xenova/multilingual-e5-large, Prüfsumme, dann räumt der Lader – kein Download", async () => {
    await panel.locator("[data-ablage-umzug]").click();
    await page.waitForSelector('[data-modell-ort="ablage"]', { timeout: 15000 });
    const st = await page.evaluate(() => window.__fa), msg = await panel.locator('[role="status"]').last().innerText();
    const t = st.texte["Bedeutungsmodelle/LIESMICH.txt"] || "";
    soll(st.nurAblage === 1 && st.install === 0 && !ctx.__netz, { st, netz: ctx.__netz });
    soll(/- Familienakte/.test(t), t); // die Notiz des Sprachkerns auf main nennt je Ordner nur die Stufe Klein; wer den Ordner nutzt, steht darin
    soll(/gemeinsamen Ablage/.test(msg), msg);
    return soll(/gemeinsamen Ablage \(KI-Modelle › Bedeutungsmodelle\)/.test(await panel.locator("[data-modell-ort]").innerText()), "Ort danach") && `${ctx.__geholt} Dateien aus dem App-Speicher kopiert, LIESMICH eingetragen`;
  });
  await step("Knopf „In die gemeinsame Ablage legen“ verschwindet, das Modell bleibt nutzbar (Index aufbauen frei)", async () => {
    soll(await panel.locator("[data-ablage-umzug]").count() === 0, "Knopf noch da");
    return soll(!(await panel.locator("button", { hasText: "Index aufbauen" }).isDisabled()), "Index gesperrt") && "frei";
  });
  await step("Mülleimer: fragt mit den anderen Apps aus LIESMICH; „Abbrechen“ lässt alles stehen, „OK“ löscht in der Ablage", async () => {
    await page.evaluate(() => { const k = "Bedeutungsmodelle/LIESMICH.txt"; window.__fa.texte[k] = window.__fa.texte[k].replace("  - Familienakte", "  - Familienakte\n  - Private Brain Pro"); });
    await ctx.unroute("https://localhost/_modellablage/**");
    await ctx.route("https://localhost/_modellablage/**", async (route) => { const t = await page.evaluate(() => window.__fa.texte["Bedeutungsmodelle/LIESMICH.txt"]); return route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "content-type": "text/plain" }, body: t }); });
    const fenster = page.getByRole("alertdialog");
    await panel.locator("button", { hasText: "Gewähltes Modell entfernen" }).click(); await fenster.waitFor(); const frage = await fenster.innerText(); await fenster.getByRole("button", { name: "Abbrechen" }).click(); await page.waitForTimeout(400);
    soll(/auch von Private Brain Pro benutzt/.test(frage) && await page.evaluate(() => window.__fa.inAblage), { frage });
    await panel.locator("button", { hasText: "Gewähltes Modell entfernen" }).click(); await fenster.getByRole("button", { name: "Ja, fortfahren" }).click();
    await page.waitForFunction(() => !window.__fa.inAblage, null, { timeout: 8000 });
    return `„${frage.split("\n")[1] || frage}“`;
  });
  if (errors.length) console.log("Konsole:", errors.slice(0, 5));
  await ctx.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Bedeutungsmodell in der gemeinsamen Ablage"));
