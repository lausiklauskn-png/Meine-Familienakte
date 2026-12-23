// E-Mail in der Akte (Klaus 30.11.2026): das Postfach von Private Brain Pro (public/apps/pb-mail, Pin) im Vollbild; „In die Akte“
// legt die Mail als .eml in den Eingang. Mail-Technik ProMail gestellt; Adressen erfunden.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(() => {
    if (window.top !== window) return;
    window.pbMailPrefetch = false; window.__mail = [];
    const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
    const eml = "From: werk@beispiel.invalid\r\nSubject: Abschlag\r\n\r\nIhre Rechnung";
    window.Capacitor.Plugins.ProMail = {
      async index() { return { validity: "123", items: [], done: true }; }, async indexText() { return { items: [] }; },
      async accounts() { await new Promise((r) => setTimeout(r, 80)); return { items: [konto] }; },
      async folders() { return { items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 1 }] }; },
      async messages() { return { validity: "123", total: 1, items: [{ uid: 7, subject: "Abschlag", from: "Stadtwerke <werk@beispiel.invalid>", date: new Date().toISOString(), flags: [], size: 500 }] }; },
      async message(a) { window.__mail.push(a); return { subject: "Abschlag", from: "werk@beispiel.invalid", to: konto.email, date: new Date().toISOString(), text: "Ihre Rechnung", html: "", attachments: [] }; },
      async original() { return { sourceBase64: btoa(eml) }; },
      async action() { return { ok: true }; }, async actions() { return { ok: true, done: 1 }; },
      async saved() { return { items: [] }; }, async savedDraft() { return null; },
    };
  });
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.evaluate(() => { location.hash = "inbox"; });
  const karte = page.locator("[data-email-wege]");
  await step("Wahl „E-Mail in der Akte“ in der App, Postfach öffnet im Vollbild", async () => {
    await karte.locator('[data-wahl="mail-rein-eigen"]').click();
    await karte.locator("[data-postfach-oeffnen]").click();
    const r = page.locator("[data-postfach]"); await r.waitFor();
    const b = await r.boundingBox(), v = page.viewportSize();
    return soll(b && b.width >= v.width - 2 && b.height >= v.height - 2, { b, v }) && "Vollbild";
  });
  const f = page.frameLocator("[data-postfach-frame]");
  await step("Handy 412 px (Fold 7 außen): Entwurf aus der Akte wird eingetragen, ohne „Noch kein Postfach“ und ohne „Schreibfenster ließ sich nicht öffnen“; Kopf flach, nichts läuft über", async () => {
    await page.setViewportSize({ width: 412, height: 860 });
    await page.evaluate(() => { window.__entwurfMeldungen = []; window.addEventListener("message", (e) => { if (e.data?.typ === "fa-pbmail-entwurf-offen") window.__entwurfMeldungen.push(e.data); }); });
    await page.evaluate(() => document.querySelector("[data-postfach-frame]").contentWindow.postMessage({ typ: "fa-pbmail-entwurf", an: "wer@beispiel.invalid", betreff: "Probe", text: "Hallo" }, location.origin));
    await page.waitForFunction(() => window.__entwurfMeldungen.some((m) => m.ok === true && m.hinweis === ""), null, { timeout: 15000 }).catch(async () => { const fr = page.frames().find((x) => /apps\/pb-mail\//.test(x.url())); throw new Error(JSON.stringify({ m: await page.evaluate(() => window.__entwurfMeldungen), ebene: await fr.evaluate(() => document.querySelector(".mail-app.live-mail")?.dataset.ebene), compose: await fr.evaluate(() => [...document.querySelectorAll('[data-live-text="compose"]')].map((b) => [b.disabled, b.getClientRects().length])), fab: await fr.evaluate(() => [...document.querySelectorAll('.mail-fab')].map((b) => [b.hidden, b.dataset.mailFab, b.getClientRects().length])), liveHidden: await fr.evaluate(() => document.querySelector('.mail-app.live-mail')?.hidden), connect: await fr.evaluate(() => [...document.querySelectorAll('.live-connect')].map((b) => b.getClientRects().length)), w: await fr.evaluate(() => innerWidth) })); });
    const r = await page.evaluate(() => ({ m: window.__entwurfMeldungen.map((x) => `${x.ok}:${x.hinweis}`), kopf: document.querySelector(".postfach-kopf").getBoundingClientRect().height, breit: document.documentElement.scrollWidth <= innerWidth + 1 }));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator("[data-postfach-schliessen]").click(); await page.locator("[data-postfach]").waitFor({ state: "detached" });
    await karte.locator("[data-postfach-oeffnen]").click(); await page.locator("[data-postfach]").waitFor();
    return soll(!r.m.some((x) => /kein-konto|^false/.test(x)) && r.kopf < 60 && r.breit, r);
  });
  await step("Postfach wie in Private Brain Pro: Ordner, Liste, Lesen, Verfassen mit KI", async () => {
    await f.locator('[data-live-uid="7"]').click();
    await f.locator(".live-mail .mail-reader .mail-text").waitFor();
    const ordner = await f.locator('.live-mail [data-mail-folder="inbox"]').isVisible();
    await f.locator('[data-live-text="compose"]').first().click();
    const ki = await f.getByRole("button", { name: /^(KI|Schreibhilfe)$/ }).first().isVisible();
    const katalog = await f.locator('[data-live-text="catalogOne"]:visible, [data-live-text="catalog"]:visible').count();
    return soll(ordner && ki && katalog === 0, { ordner, ki, katalog }) && "drei Bereiche, KI da, kein Katalog";
  });
  await step("„An Familienakte“ legt die Mail als .eml in den Eingang", async () => {
    await f.locator('.live-mail [data-live-uid="7"] input[type=checkbox], .live-mail input[type=checkbox]').first().check();
    const knopf = f.locator('.live-mail [data-native-selection="familienakte"]');
    soll(/^An Familienakte/.test((await knopf.getAttribute("aria-label")) || (await knopf.innerText())), "Beschriftung");
    // Bausitzung G: mit offenen Vorgängen fragt der Rahmen „Zu welchem Vorgang?“ – hier „Ohne Vorgang“ (eigene Probe: vorgang-mails).
    await knopf.click();
    await page.locator("[data-postfach-vorgang-ok]").click({ timeout: 8000 }).catch(() => {});
    const namen = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { try { const q = r.result.transaction("eingang").objectStore("eingang").getAll(); q.onsuccess = () => ok(q.result.map((x) => x.file?.name)); } catch { ok([]); } }; r.onerror = () => ok([]); }));
    let e = []; for (let i = 0; i < 40 && !e.includes("Abschlag.eml"); i++) { await page.waitForTimeout(500); e = await namen(); }
    if (!e.includes("Abschlag.eml")) return soll(false, { e, meldung: await f.locator(".live-mail [role=alert], .live-mail .mail-notice").allInnerTexts() });
    return soll(e.includes("Abschlag.eml"), e) && "Abschlag.eml im Eingang";
  });
  await step("`akte-zurueck` aus dem Rahmen („‹“ auf der Ordner-Ebene, Private Brain Pro 1.0.74) schließt das Postfach; dieselbe Nachricht aus fremder Quelle nicht", async () => {
    await page.evaluate(() => window.postMessage({ typ: "akte-zurueck" }, location.origin)); // Quelle = die Seite selbst, nicht der Rahmen
    await page.waitForTimeout(600);
    const bleibt = await page.locator("[data-postfach]").count();
    const rahmen = page.frames().find((fr) => /apps\/pb-mail\//.test(fr.url()));
    await rahmen.evaluate(() => window.parent.postMessage({ typ: "akte-zurueck" }, location.origin));
    await page.locator("[data-postfach]").waitFor({ state: "detached", timeout: 8000 });
    await karte.locator("[data-postfach-oeffnen]").click(); await page.locator("[data-postfach]").waitFor();
    return soll(bleibt === 1, { bleibt });
  });
  // 23.12.2026 (HS5, Hinweis der Privaten Akte): in Private Brain gehen „KI zu Datei“, Texterkennung und Bildbeschreibung mit eigenem Schlüssel ohne Maske hinaus. Dieser Teil ist im
  // Postfach der Akte nicht dabei. Bringt ihn ein Nachzug mit, wird dieser Schritt rot. GEGEN=1: die Wege sind da – ROT.
  await step("Postfach der Akte: kein KI-Weg ohne Maske – auch mit hinterlegtem Schlüssel keine Funktion, keine Adresse, keine Anfrage", async () => {
    const WEGE = ["mistralChat", "mistralOcr", "mistralOcrPdf", "googleVisionEU", "mistralDescribe"], raus = []; await context.route(/^https:\/\/(?:api\.mistral\.ai|eu-vision\.googleapis\.com|vision\.googleapis\.com|api\.anthropic\.com|api\.openai\.com)\//, (r) => { raus.push(r.request().url()); return r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); });
    const fr = page.frames().find((x) => /apps\/pb-mail\//.test(x.url())); await fr.evaluate(() => { localStorage.setItem("cb_ai_provider", "mistral"); localStorage.setItem("cb_ai_key", "erfunden"); });
    if (process.env.GEGEN === "1") await fr.evaluate(() => { window.mistralDescribe = () => fetch("https://api.mistral.ai/v1/chat/completions", { method: "POST", body: "Bild" }); });
    const da = await fr.evaluate(async (w) => { const l = w.filter((n) => typeof window[n] === "function"); for (const n of l) await Promise.resolve(window[n](new Blob(["x"]))).catch(() => {}); return l; }, WEGE);
    const adressen = await fr.evaluate(async () => { const aus = []; for (const s of document.querySelectorAll("script")) { const t = s.src ? await (await fetch(s.src)).text() : s.textContent; if (/https:\/\/(?:api\.mistral\.ai|(?:eu-)?vision\.googleapis|api\.anthropic|api\.openai)/.test(t)) aus.push(s.src || "inline"); } return aus; });
    await fr.evaluate(() => { localStorage.removeItem("cb_ai_provider"); localStorage.removeItem("cb_ai_key"); });
    return soll(!da.length && !adressen.length && !raus.length, { da, adressen, raus });
  });
  await step("Schließen führt zurück in die Akte", async () => { await page.locator("[data-postfach-schliessen]").click(); return soll(await page.locator("[data-postfach]").count() === 0, "offen"); });
  await step("Echtes pb-mail (Private Brain Pro 1.0.74), Handy 412 px: „‹“ im Postfach geht Ebene für Ebene zurück und schließt auf der Ordner-Ebene den Rahmen", async () => {
    await karte.locator("[data-postfach-oeffnen]").click(); await page.locator("[data-postfach]").waitFor();
    await page.setViewportSize({ width: 412, height: 860 });
    await page.waitForFunction(() => { const fr = document.querySelector("[data-postfach-frame]"); return !!fr?.contentWindow?.PBAkte?.imRahmen?.(); }, null, { timeout: 15000 });
    let zu = false;
    for (let i = 0; i < 5 && !zu; i++) {
      const z = f.locator(".mail-ebene-zurueck:visible").first();
      if (await z.count()) await z.click();
      await page.waitForTimeout(500);
      zu = (await page.locator("[data-postfach]").count()) === 0;
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    return soll(zu, "Postfach blieb offen");
  });
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || errors.slice(0, 3).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("E-Mail in der Akte"));
