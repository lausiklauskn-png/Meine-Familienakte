// Oberfläche 119 a (Klaus' Gerätetest 14.12.2026): Termine › „Erkannt – bitte bestätigen“ › „Mail öffnen ›“ – das Mail-Fenster blinkte
// kurz auf und ging wieder zu. Am Prüfrechner nicht nachgestellt (Fenster und Mail bleiben offen); geprüft wird darum der Schutz:
// die Mail bleibt offen · geht sie ohne Zutun wieder zu, öffnet die Brücke sie einmal neu (Gegenprobe ohne Wächter: bleibt zu) ·
// geht sie ein zweites Mal zu, sagt die Akte es einmal · liegt die Mail nicht mehr im Postfach, bleibt das Fenster offen und nennt den
// Grund · geht das Fenster früh zu, zählt der Lernbericht nur, wodurch. Alles erfunden; ProMail gestellt.
import { startApp, launchBrowser, ready, zuSeite, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const KONTO = "11111111-1111-4111-8111-111111111111";
const promail = () => {
  const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
  window.pbMailPrefetch = false;
  const fehlt = () => { try { return top.localStorage.getItem("probe-mail-fehlt") === "1"; } catch { return false; } };
  try { if (top.localStorage.getItem("probe-waechter-aus") === "1") window.__faRueckwegWaechterAus = true; } catch { /* ohne Speicher */ }
  const mails = () => fehlt() ? [] : [{ uid: 7, subject: "Neue Angebote Probe", from: "Laden Probe <laden@beispiel.invalid>", date: "2026-12-10T08:00:00Z", flags: [], messageId: "<angebot@beispiel.invalid>" }];
  window.Capacitor = { Plugins: { ProMail: {
    async index() { return { validity: "123", items: [], done: true }; }, async indexText() { return { items: [] }; },
    async accounts() { return { items: [konto] }; },
    async folders() { return { items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: mails().length }] }; },
    async messages() { return { validity: "123", total: mails().length, items: mails() }; },
    async message() { if (fehlt()) throw new Error("Die Mail gibt es nicht mehr."); return { subject: "Neue Angebote Probe", from: "Laden Probe <laden@beispiel.invalid>", to: "nutzer@beispiel.invalid", date: "2026-12-10T08:00:00Z", text: "Nur bis 20.12.2026: Angebote (erfunden).", html: "", attachments: [] }; },
    async original() { return { sourceBase64: "" }; }, async action() { return { ok: true }; }, async actions() { return { ok: true, done: 0 }; },
    async saved() { return { items: [] }; }, async savedDraft() { return null; }, async locate() { return null; },
  } } };
};

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const b of [{ name: "Handy 360", vp: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: "de-DE" } }, { name: "1280", vp: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "de-DE" } }]) {
    const context = await browser.newContext({ ...b.vp, serviceWorkers: "block" });
    await context.addInitScript(windowStub); await context.addInitScript(promail);
    const page = await context.newPage(); page.setDefaultTimeout(20000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await page.evaluate(async (konto) => { const f = window.__vaultFixture; const h = await f.browserVault();
      await f.createLocalScheduleBundle(h, { recordType: "deadline", title: "Frist: Mail: Neue Angebote Probe", dueAt: "2026-12-20", reminderAt: null, source: "Postfach: Laden Probe", notes: null, references: [],
        fristPruefung: { stand: "erkannt", weg: "kern", art: "allgemein", zitat: "Nur bis 20.12.2026", seite: null, erste: "2026-12-20", zweite: "2026-12-20", zweiteZitat: "", abgleich: "gleich", erkanntAm: new Date().toISOString(), teil: "Mailtext",
          mail: { konto, ordner: "INBOX", validity: "123", uid: "7", messageId: "<angebot@beispiel.invalid>", von: "Laden Probe", betreff: "Neue Angebote Probe" } } }); }, KONTO);
    const neu = async (schalter = {}) => {
      await page.evaluate((s) => { for (const k of ["probe-mail-fehlt", "probe-waechter-aus"]) localStorage.removeItem(k); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.removeItem("familienakte-lernen-v1"); }, schalter);
      await zuSeite(page, "reminders"); await ready(page);
      const knopf = page.locator("[data-frist-mail-oeffnen]").first(); await knopf.waitFor(); await knopf.scrollIntoViewIfNeeded();
      if (b.vp.hasTouch) await knopf.tap(); else await knopf.click();
      await page.locator("[data-postfach]").waitFor();
    };
    const rahmen = () => page.frames().find((f) => /apps\/pb-mail\//.test(f.url()));
    const ansicht = () => rahmen().evaluate(() => document.querySelector(".mail-app.live-mail")?.dataset.view || "");
    const zuklappen = () => rahmen().evaluate(() => { document.querySelector(".mail-app.live-mail").dataset.view = "list"; });
    const offenWarten = (stand = "offen") => page.locator(`[data-postfach][data-postfach-mail="${stand}"]`).waitFor({ timeout: 30000 });

    await step(`${b.name}: „Mail öffnen ›“ an der erkannten Frist – das Fenster bleibt offen und zeigt die Mail (6 s lang gemessen)`, async () => {
      await neu(); await offenWarten();
      const verlauf = [];
      for (let i = 0; i < 12; i++) { await page.waitForTimeout(500); verlauf.push(`${await page.locator("[data-postfach]").count()}${await ansicht()}`); }
      const text = await rahmen().evaluate(() => document.querySelector(".mail-app.live-mail .mail-reader")?.innerText || "");
      return soll(verlauf.every((v) => v === "1reader") && /Neue Angebote Probe/.test(text), { verlauf, text: text.slice(0, 120) });
    });
    await step(`${b.name}: geht die Mail ohne Zutun wieder zu, öffnet die Brücke sie einmal neu`, async () => {
      await neu(); await offenWarten(); await page.waitForTimeout(600);
      await zuklappen();
      await rahmen().waitForFunction(() => document.querySelector(".mail-app.live-mail")?.dataset.view === "reader", null, { timeout: 15000 });
      const hinweis = await page.locator("[data-postfach-rueckweg]").count();
      return soll((await page.locator("[data-postfach]").count()) === 1 && hinweis === 0, { hinweis });
    });
    await step(`${b.name}: geht sie ein zweites Mal zu, sagt die Akte es einmal mit Grund (nichts doppelt)`, async () => {
      await page.waitForTimeout(700); await zuklappen();
      const zeile = page.locator('[data-postfach-rueckweg="zu"]'); await zeile.waitFor({ timeout: 10000 });
      const text = await zeile.innerText();
      return soll((await zeile.count()) === 1 && /ging von selbst wieder zu, weil das Postfach noch lud/.test(text) && /in der Liste/.test(text) && (await page.locator("[data-postfach]").count()) === 1, text);
    });
    await step(`${b.name}: Gegenprobe ohne Wächter (alter Stand) – die zugegangene Mail bleibt zu, keine Meldung`, async () => {
      await neu({ "probe-waechter-aus": "1" });
      await rahmen().waitForFunction(() => document.querySelector(".mail-app.live-mail")?.dataset.view === "reader", null, { timeout: 30000 });
      await page.waitForTimeout(600); await zuklappen(); await page.waitForTimeout(3000);
      return soll((await ansicht()) === "list" && (await page.locator("[data-postfach-rueckweg]").count()) === 0 && !(await page.locator("[data-postfach]").getAttribute("data-postfach-mail")), await ansicht());
    });
    await step(`${b.name}: die Mail liegt nicht mehr im Postfach – das Fenster bleibt offen und nennt den Grund`, async () => {
      await neu({ "probe-mail-fehlt": "1" }); await offenWarten("fehlt");
      const satz = await rahmen().evaluate(() => document.querySelector(".pb-akte-rueckweg")?.textContent || "");
      await page.waitForTimeout(1500);
      return soll(/liegt nicht mehr im Postfach/.test(satz) && (await page.locator("[data-postfach]").count()) === 1 && (await page.locator("[data-postfach-rueckweg]").count()) === 0, satz);
    });
    await step(`${b.name}: geht das Fenster früh zu, zählt der Lernbericht nur, wodurch (hier: Knopf „Zurück“)`, async () => {
      await neu(); await page.locator("[data-postfach-schliessen]").click(); await page.locator("[data-postfach]").waitFor({ state: "detached" });
      const z = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-lernen-v1") || "{}"));
      const b2 = z.bedienung || z?.werte?.bedienung || {};
      return soll(b2["postfach.frueh-zu.knopf"] === 1, JSON.stringify(z).slice(0, 300));
    });
    await step(`${b.name}: keine Seitenfehler`, async () => { const e = errors.filter((x) => !/favicon|ERR_|net::|cdnjs|Die Mail gibt es nicht mehr/i.test(x)); return soll(!e.length, e.slice(0, 3).join(" | ")); });
    await context.close();
  }
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Mail öffnen an der erkannten Frist"));
