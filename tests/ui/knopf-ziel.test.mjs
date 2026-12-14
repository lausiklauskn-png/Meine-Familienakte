// Feste Regel (Klaus 10.12.2026): „Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf stehen – nicht, was gerade ist.“
// App-Glocke in „Mein Kalender“ und im Notiz-Fenster: in beiden Zuständen steht die Handlung auf dem Knopf, der Zustand bleibt
// am Zeichen (Glocke / durchgestrichene Glocke) und an der Farbe. Gegenprobe: nie das alte „App-Glocke an“ / „App-Glocke aus“.
// Sperr-Knopf im Kopf (Präzisierung 10.12.): Symbol = Ist-Zustand, Text = Handlung – offen: 🔓 „Jetzt sperren“, gesperrt: 🔒 „Entsperren“.
// Der Knopf „Gesundheit freigeben / verdecken“ im ✦-Fenster wird in `claude-chat` geprüft; der Quelltext-Wächter
// `scripts/run-knopf-ziel-tests.mjs` (in build/check) sucht alle Knöpfe ab.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, internetAn, soll } from "./_harness.mjs";
import { speechStub } from "./_stubs.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.clock.install({ time: new Date(2026, 10, 10, 14, 0) });
  await page.addInitScript(speechStub("x"));
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page);
  const kal = page.locator("[data-mein-kalender]");
  const glocke = kal.locator("[data-glocke]");
  const stand = async (g) => ({ zustand: await g.getAttribute("data-glocke"), text: (await g.innerText()).trim(), zeichen: await g.locator("svg").getAttribute("class") });

  await step("Mein Kalender, Glocke an: auf dem Knopf steht „App-Glocke ausschalten“ (Zeichen: Glocke)", async () => {
    await page.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();
    const s = await stand(glocke);
    soll(s.zustand === "an" && s.text === "App-Glocke ausschalten" && /lucide-bell(?!-off)/.test(s.zeichen || ""), s);
    soll(s.text !== "App-Glocke an", "Gegenprobe: alter Zustandstext");
    return true;
  });
  await step("Tipp schaltet aus: jetzt steht „App-Glocke einschalten“ drauf (Zeichen: durchgestrichene Glocke)", async () => {
    await glocke.click();
    await page.waitForFunction(() => document.querySelector("[data-mein-kalender] [data-glocke]")?.getAttribute("data-glocke") === "aus");
    const s = await stand(glocke);
    soll(s.text === "App-Glocke einschalten" && /lucide-bell-off/.test(s.zeichen || ""), s);
    soll(s.text !== "App-Glocke aus", "Gegenprobe: alter Zustandstext");
    return true;
  });
  await step("Notiz-Fenster (kurze Fassung): aus → „Auch in der App läuten“, an → „Nicht mehr in der App läuten“", async () => {
    await page.locator("[data-notiz-knopf]").click();
    const f = page.locator("[data-notiz-fenster]"); await f.waitFor();
    await f.locator("[data-notiz-eingabe]").fill("Erinnere mich morgen um 9 Uhr, den Zahnarzt Wolkenpost anzurufen");
    const g = f.locator("[data-memory-erinnern] [data-glocke]"); await g.waitFor();
    const aus = await stand(g);
    soll(aus.zustand === "aus" && aus.text === "Auch in der App läuten", aus);
    await g.click();
    await page.waitForFunction(() => document.querySelector("[data-memory-erinnern] [data-glocke]")?.getAttribute("data-glocke") === "an");
    const an = await stand(g);
    soll(an.text === "Nicht mehr in der App läuten" && !/^App-Glocke an/.test(an.text), an);
    return true;
  });
  await step("Keine Seitenfehler", async () => soll(errors.length === 0, errors));

  // ---------- Sperr-Knopf mit (gestelltem) Pro-Tresor ----------
  const pro = await browser.newContext(DESKTOP);
  await pro.addInitScript(capacitorStub + `
    window.__proStand = { status: 'offen', id: 'erfundener-tresor-1', ort: 'content://erfundene-sdkarte/Pro-Tresor' };
    window.Capacitor.Plugins.FamilienakteTresor = {
      zustand: async () => ({ ...window.__proStand }),
      entsperren: async () => (window.__proStand = { ...window.__proStand, status: 'offen' }),
      sperren: async () => { window.__proStand.status = 'gesperrt'; },
    };`);
  const p2 = await pro.newPage(); const err2 = collectErrors(p2);
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
  // Der Sperr-Knopf steht ab Werk nur im Menü „Weitere Knöpfe“ der Kopfleiste (`nurMenue`) – erst aufklappen.
  await p2.locator("[data-kopf-auf]").click(); await p2.locator("[data-kl-menue]").waitFor();
  const sperr = p2.locator("[data-kl-menue] [data-sperr-knopf]");
  const sperrStand = async () => ({ zustand: await sperr.getAttribute("data-sperr-knopf"), label: await sperr.getAttribute("aria-label"), wort: (await sperr.locator(".kopf-wort").textContent())?.trim(), zeichen: await sperr.locator("svg").getAttribute("class") });
  await step("Tresor offen: Sperr-Knopf zeigt offenes Schloss 🔓 und „Jetzt sperren“ (Gegenprobe: kein geschlossenes Schloss, nicht „Ausloggen“)", async () => {
    await p2.waitForFunction(() => document.querySelector("[data-kl-menue] [data-sperr-knopf]")?.getAttribute("data-sperr-knopf") === "offen");
    const s = await sperrStand();
    soll(s.label === "Jetzt sperren" && s.wort === "Jetzt sperren" && /lucide-lock-open/.test(s.zeichen || ""), s);
    soll(!/lucide-lock(\s|$)/.test(s.zeichen || "") && s.label !== "Ausloggen", "Gegenprobe: Schloss oder Text täuschen");
    return true;
  });
  await step("Tresor gesperrt: geschlossenes Schloss 🔒 und „Entsperren“ (Gegenprobe: kein offenes Schloss, nicht „Einloggen“)", async () => {
    await p2.evaluate(() => { window.__proStand = { ...window.__proStand, status: "gesperrt" }; window.dispatchEvent(new Event("familienakte:pro-tresor")); });
    await p2.waitForFunction(() => document.querySelector("[data-kl-menue] [data-sperr-knopf]")?.getAttribute("data-sperr-knopf") === "gesperrt");
    const s = await sperrStand();
    soll(s.label === "Entsperren" && s.wort === "Entsperren" && /lucide-lock(\s|$)/.test(s.zeichen || ""), s);
    soll(!/lucide-lock-open/.test(s.zeichen || "") && s.label !== "Einloggen", "Gegenprobe: Schloss oder Text täuschen");
    return true;
  });
  await step("Sperr-Knopf: keine Seitenfehler", async () => soll(err2.length === 0, err2));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Knopf-Regel: App-Glocke und Sperr-Knopf"));
