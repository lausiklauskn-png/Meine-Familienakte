// S12 Punkt 2 (07.12.2026): Rückweg zur Mail an der abgelegten Unterlage – wie die Private Akte (pa_herkunft_v1), hier in den Daten
// der Unterlage (`mailHerkunft`). Weg: Private Brain Pro legt über `akte-ablegen` (Rahmen des Postfachs) mit `herkunft` in den Eingang,
// „Zuordnung prüfen“ legt ab → die Unterlage trägt die Herkunft; Bibliothek (Auge) und Vorschau zeigen „aus Mail von …“ mit
// „Mail öffnen ›“, das den Postfach-Rahmen mit `#pb-mail=…` öffnet. Alte Unterlagen: Anker aus der Notiz einmal gelesen, nur wenn sicher.
// Alles erfunden; ProMail gestellt (nur damit es das Postfach gibt).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const KONTO = "11111111-1111-4111-8111-111111111111";
const promail = () => {
  const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
  window.pbMailPrefetch = false;
  window.Capacitor = { Plugins: { ProMail: {
    async index() { return { validity: "123", items: [], done: true }; }, async indexText() { return { items: [] }; },
    async accounts() { return { items: [konto] }; },
    async folders() { return { items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 0 }] }; },
    async messages() { return { validity: "123", total: 0, items: [] }; },
    async message() { return { subject: "", from: "", to: "", date: new Date().toISOString(), text: "", html: "", attachments: [] }; },
    async original() { return { sourceBase64: "" }; }, async action() { return { ok: true }; }, async actions() { return { ok: true, done: 0 }; },
    async saved() { return { items: [] }; }, async savedDraft() { return null; },
  } } };
};

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(windowStub);
  await context.addInitScript(promail);
  const page = await context.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
  const anker = (src) => JSON.parse(decodeURIComponent(((src || "").match(/#pb-mail=(.+)$/) || [])[1] || "null"));

  await footer(page, "Eingang");
  const karte = page.locator("[data-email-wege]");
  await karte.locator('[data-wahl="mail-rein-eigen"]').click();
  await karte.locator("[data-postfach-oeffnen]").click();
  await page.locator("[data-postfach]").waitFor();
  const rahmen = () => page.frames().find((f) => /apps\/pb-mail\//.test(f.url()));
  await page.waitForFunction(() => document.querySelector("[data-postfach-frame]")?.contentWindow?.document?.readyState === "complete");
  await rahmen().evaluate((konto) => {
    const herkunft = { art: "mail", konto, ordner: "INBOX", validity: "123", uid: 7, messageId: "<abschlag@beispiel.invalid>", von: "Stadtwerke Probe <werk@beispiel.invalid>", betreff: "Abschlag", datum: "2026-11-12T08:00:00Z" };
    window.parent.postMessage({ typ: "akte-ablegen", id: "paket-s12", quelle: "private-brain", dateien: [
      { datei: new File(["Abschlag November 80 Euro, Stadtwerke Probe (erfunden)"], "Abschlag-November-Probe.txt", { type: "text/plain" }), bereich: "", titel: "Abschlag November Probe", datum: "2026-11-12", absender: "Stadtwerke Probe", text: "", notiz: "", herkunft }] }, location.origin);
  }, KONTO);
  await page.waitForTimeout(800);
  await page.locator("[data-postfach-schliessen]").click();
  const zeile = () => page.locator(".intake-queue-item", { hasText: /Abschlag/ }).first();
  const modal = page.locator(".intake-modal");
  await zeile().locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
  await zeile().locator("[data-einzeln-pruefen]").click(); await modal.waitFor(); await page.waitForTimeout(1500);
  await modal.locator("button[type=submit]").click(); await modal.waitFor({ state: "detached", timeout: 20000 });
  await zeile().locator("[data-gespeichert]").waitFor();

  let doc;
  await step("Abgelegt aus Private Brain Pro: die Unterlage trägt die Herkunft der Mail in ihren Daten (Konto, Ordner, UID, Message-ID)", async () => {
    for (let i = 0; i < 30 && !doc?.mailHerkunft; i++) { await page.waitForTimeout(300); doc = (await register()).documents.find((d) => /Abschlag-November-Probe/.test(d.originalName)); }
    const m = doc?.mailHerkunft;
    return soll(m && m.konto === KONTO && m.ordner === "INBOX" && m.uid === "7" && m.messageId === "<abschlag@beispiel.invalid>" && m.betreff === "Abschlag", { m, doc: doc && doc.originalName });
  });
  await step("Bibliothek (Auge): „aus Mail von Stadtwerke Probe, 12.11.2026 · „Abschlag““ mit „Mail öffnen ›“; der Tipp öffnet den Postfach-Rahmen mit `#pb-mail=` dieser Mail", async () => {
    await zeile().locator("[data-zum-dokument]").click();
    await page.locator(`[data-bibliothek-treffer="${doc.id}"]`).waitFor();
    // Der Treffer kommt schon aufgeklappt an; sonst das Auge.
    await page.waitForTimeout(500);
    if (!await page.locator(`[data-bibliothek-karte="${doc.id}"]`).count()) await page.locator(`[data-bibliothek-auge="${doc.id}"]`).first().click();
    const satz = (await page.locator(`[data-dokument-herkunft="${doc.id}"]`).innerText({ timeout: 5000 }).catch(async () => { throw new Error("Karte: " + (await page.locator(`[data-bibliothek-karte="${doc.id}"]`).first().innerText().catch(() => "keine")).replace(/\s+/g, " ").slice(0, 400) + " | Karten " + await page.locator(`[data-bibliothek-karte="${doc.id}"]`).count()); })).replace(/\s+/g, " ");
    await page.locator(`[data-dokument-mail-oeffnen="${doc.id}"]`).click();
    await page.locator("[data-postfach]").waitFor();
    const src = await page.locator("[data-postfach-frame]").getAttribute("src"), a = anker(src);
    await page.locator("[data-postfach-schliessen]").click();
    return soll(/aus Mail von Stadtwerke Probe, 12\.11\.2026 · „Abschlag“ · Mail öffnen ›/.test(satz) && src.startsWith(new URL("apps/pb-mail/index.html", app.base).href)
      && a?.a === KONTO && a.f === "INBOX" && a.v === "123" && a.u === 7 && a.m === "<abschlag@beispiel.invalid>", { satz, src });
  });
  await step("Vorschau der Unterlage: dieselbe Herkunft mit „Mail öffnen ›“ (schließt die Vorschau, öffnet die Mail)", async () => {
    await page.locator(`[data-bibliothek-zeile="${doc.id}"] .library-zeile-titel`).first().click();
    const v = page.locator("[data-vorschau-herkunft]"); await v.waitFor();
    const satz = (await v.innerText()).replace(/\s+/g, " ");
    await page.locator("[data-vorschau-mail-oeffnen]").click();
    await page.locator("[data-postfach]").waitFor();
    const a = anker(await page.locator("[data-postfach-frame]").getAttribute("src")); const vorschau = await page.locator(".file-viewer").count();
    await page.locator("[data-postfach-schliessen]").click();
    return soll(/aus Mail von Stadtwerke Probe/.test(satz) && a?.u === 7 && vorschau === 0, { satz, a, vorschau });
  });
  await step("Alte Unterlagen: Anker in der Notiz wird einmal gelesen und gespeichert; nur der Satz „Aus Mail von …“ reicht nicht (nichts geraten)", async () => {
    const ids = await page.evaluate(async (konto) => {
      const f = window.__vaultFixture, h = await f.browserVault();
      const weg = "#pb-mail=" + encodeURIComponent(JSON.stringify({ a: konto, f: "INBOX", v: "123", u: 31, m: "<alt@beispiel.invalid>" }));
      const a = await f.saveLocalDocument(h, new File(["Alte Rechnung Probe"], "Alte-Rechnung-Probe.txt", { type: "text/plain" }), { category: "Finanzen", documentDate: null, notes: `Aus Mail von Probe · Rückweg ${location.origin}/apps/pb-mail/index.html${weg}`, ohneProTresor: true });
      const b = await f.saveLocalDocument(h, new File(["Alter Brief Probe"], "Alter-Brief-Probe.txt", { type: "text/plain" }), { category: "Finanzen", documentDate: null, notes: "Aus Mail von Probe, 01.10.2026 · Betreff „Brief“", ohneProTresor: true });
      return [a.id ?? a.document?.id, b.id ?? b.document?.id];
    }, KONTO);
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    let r; for (let i = 0; i < 30; i++) { await page.waitForTimeout(300); r = (await register()).documents; if (r.find((d) => d.id === ids[0])?.mailHerkunft) break; }
    const alt = r.find((d) => d.id === ids[0]), satz = r.find((d) => d.id === ids[1]);
    const protokoll = (await register()).auditLog.filter((e) => e.action === "Herkunft nachgetragen").length;
    return soll(alt?.mailHerkunft?.uid === "31" && alt.mailHerkunft.messageId === "<alt@beispiel.invalid>" && !satz?.mailHerkunft && protokoll === 2, { alt: alt?.mailHerkunft, satz: satz?.mailHerkunft, protokoll, ids });
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/favicon|ERR_|net::|cdnjs/i.test(x)); return soll(!e.length, e.slice(0, 3).join(" | ")); });
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary("Mail-Herkunft an der Unterlage"));
