// Bausitzung G (Klaus 08.12.2026, Punkte 2 und 3) mit Browser-Akte (Vorgang und Absender erfunden, angelegt über die Testvorbereitung) und gestelltem Postfach (ProMail, Adressen erfunden, *.invalid):
// „Passende Mails suchen“ am Vorgang findet die Mail des Absenders, nicht die Werbung; „aufnehmen“ holt sie als .eml in den Eingang, Vorgang
// schon gewählt; das Prüf-Fenster zeigt „Wird verknüpft mit …“. Annahme aus dem Postfach fragt „Zu welchem Vorgang?“ (Vorschlag aus dem
// Absender), erst danach geht die Antwort `akte-abgelegt` hinaus. Je Punkt eine Gegenprobe.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors, menuEintrag } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, viewport: { width: 1000, height: 900 }, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(() => {
    if (window.top !== window) { window.__akte = []; window.addEventListener("message", (e) => { if (e.origin === location.origin && typeof e.data?.typ === "string" && e.data.typ.startsWith("akte-")) window.__akte.push(e.data); }); return; }
    window.pbMailPrefetch = false;
    const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
    const tag = (n) => Date.now() - n * 86400000;
    const kopf = [
      { uid: 7, subject: "Ihr Reparaturauftrag Trockner", from: "Kundendienst Federleicht <service@beispiel.invalid>", messageId: "<r7@beispiel.invalid>", date: tag(2) },
      { uid: 8, subject: "Rabattwoche", from: "Laden <werbung@beispiel.invalid>", messageId: "<r8@beispiel.invalid>", date: tag(1) },
    ];
    const eml = "From: Kundendienst Federleicht <service@beispiel.invalid>\r\nTo: nutzer@beispiel.invalid\r\nSubject: Ihr Reparaturauftrag Trockner\r\nMessage-ID: <r7@beispiel.invalid>\r\nDate: Mon, 07 Dec 2026 09:00:00 +0100\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nTermin am Donnerstag.\r\n";
    window.Capacitor.Plugins.ProMail = {
      async accounts() { return { items: [konto] }; },
      async folders() { return { items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 2 }] }; },
      async index() { return { validity: "123", next: null, items: kopf }; },
      async indexText(a) { return { items: (a.uids || []).map((uid) => ({ uid, text: "" })) }; },
      async messages() { return { validity: "123", total: 2, items: kopf.map((k) => ({ ...k, date: new Date(k.date).toISOString(), flags: [], size: 500 })) }; },
      async message() { return { subject: "", from: "", to: "", date: new Date().toISOString(), text: "", html: "", attachments: [] }; },
      async original() { return { sourceBase64: btoa(unescape(encodeURIComponent(eml))) }; }, async action() { return { ok: true }; }, async actions() { return { ok: true, done: 0 }; },
      async saved() { return { items: [] }; }, async savedDraft() { return null; },
    };
    window.Capacitor.Plugins.FamilienakteTresor = { zustand: async () => ({ status: "getrennt" }), orte: async () => ({ orte: [] }) };
  });
  const page = await context.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  // Die Demo nimmt keine Dateien von außen an – hier eine echte Browser-Akte mit einem Vorgang, seiner Gegenseite und einer Werbe-Firma ohne Bezug.
  await vaultFixture(page);
  await page.evaluate(async () => {
    const f = window.__vaultFixture; const h = await f.browserVault();
    const org = await f.createLocalFamilyRecord(h, { recordType: "organisation", data: { name: "Kundendienst Federleicht (erfunden)", contactType: "Kundendienst" }, source: "Probe" });
    const fall = await f.createLocalFamilyRecord(h, { recordType: "case", data: { title: "Trockner Garantiefall", caseType: "Reparatur / Garantie" }, source: "Probe" });
    await f.createLocalFamilyRecord(h, { recordType: "case", data: { title: "Umzug Wolkenhain", caseType: "Umzug" }, source: "Probe" });
    await f.createLocalFamilyRelation(h, { fromType: "case", fromId: fall.id, toType: "organisation", toId: org.id, relationType: "Gegenseite", source: "Probe", notes: null });
  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  const eingang = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { try { const q = r.result.transaction("eingang").objectStore("eingang").getAll(); q.onsuccess = () => ok(q.result.map((x) => ({ name: x.file?.name || x.name, v: x.uebergabeVorschlag || x.v || null }))); q.onerror = () => ok([]); } catch { ok([]); } }; r.onerror = () => ok([]); }));
  await menuEintrag(page, "Vorgänge"); await page.locator("#cockpit-cases").waitFor();
  const zeile = page.locator("[data-vorgang-zeile]").filter({ hasText: "Trockner Garantiefall" }).first();
  const fallId = await zeile.getAttribute("data-vorgang-zeile");
  const fallTitel = (await zeile.locator("strong").first().innerText()).trim();
  await zeile.locator("[data-cockpit-eintrag]").click(); await page.locator("[data-vorgang-werkzeuge]").waitFor();

  await step("Passende Mails: Mail des Kundendienstes gefunden (Absender), Werbung nicht (Gegenprobe)", async () => {
    await page.locator('[data-vorgang-werkzeug="mails"]').click(); await page.locator("[data-vorgang-mails]").waitFor();
    await page.locator("[data-vorgang-mail], [data-vorgang-mails-leer], [data-vorgang-mails-hinweis]").first().waitFor();
    const uids = await page.locator("[data-vorgang-mail]").evaluateAll((els) => els.map((e) => e.getAttribute("data-vorgang-mail")));
    const text = await page.locator("[data-vorgang-mails-liste]").innerText();
    return soll(uids.length === 1 && uids[0] === "7" && /Absender/.test(text), { uids, text: text.slice(0, 200) });
  });
  await step("„aufnehmen“ holt die Mail als .eml in den Eingang, mit Herkunft und diesem Vorgang", async () => {
    await page.locator('[data-vorgang-mail-holen="7"]').click();
    await page.locator('[data-vorgang-mail-holen="7"]', { hasText: "im Eingang" }).waitFor();
    let e = []; for (let i = 0; i < 30 && !e.some((x) => /\.eml$/.test(x.name || "")); i++) { await page.waitForTimeout(300); e = await eingang(); }
    const m = e.find((x) => /Reparaturauftrag.*\.eml$/.test(x.name || ""));
    await page.locator("[data-vorgang-mails-zu]").click();
    return soll(m && m.v?.vorgangId === fallId && m.v?.mail?.messageId === "<r7@beispiel.invalid>", { m, alle: e.map((x) => x.name) });
  });
  await step("Im Prüf-Fenster ist der Vorgang schon gewählt („Wird verknüpft mit …“)", async () => {
    await menuEintrag(page, "Eingang");
    const z = page.locator(".intake-queue-item").filter({ hasText: /Reparaturauftrag/ }).first();
    await z.waitFor({ timeout: 20000 });
    const pruefen = z.locator("button", { hasText: "Zuordnung prüfen" }).first();
    const auf = page.locator("button", { hasText: "Alle Zeilen aufklappen" }).first();
    if (!(await pruefen.isVisible()) && (await auf.count())) await auf.click();
    await pruefen.waitFor({ timeout: 30000 }); await pruefen.click();
    const h = page.locator("[data-kontext-stand]"); await h.waitFor({ timeout: 15000 });
    const r = { stand: await h.getAttribute("data-kontext-stand"), text: await h.innerText(), wahl: await page.locator("[data-kontext-vorgang]").inputValue().catch(() => "") };
    await page.keyboard.press("Escape").catch(() => {});
    return soll(r.stand === "verknuepft" && r.text.includes(fallTitel.slice(0, 12)) && r.wahl === fallId, { ...r, fallTitel });
  });

  await step("Annahme aus dem Postfach: „Zu welchem Vorgang?“ mit Vorschlag aus dem Absender; Antwort erst nach der Wahl (Gegenprobe)", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await page.evaluate(() => { location.hash = "inbox"; });
    const karte = page.locator("[data-email-wege]");
    await karte.locator('[data-wahl="mail-rein-eigen"]').click();
    await karte.locator("[data-postfach-oeffnen]").click(); await page.locator("[data-postfach]").waitFor();
    await page.waitForFunction(() => document.querySelector("[data-postfach-frame]")?.contentWindow?.__akte);
    const rahmen = page.frames().find((f) => /apps\/pb-mail\//.test(f.url()));
    await rahmen.evaluate(() => {
      const herkunft = { art: "mail", konto: "11111111-1111-4111-8111-111111111111", ordner: "INBOX", validity: "123", uid: 9, messageId: "<r9@beispiel.invalid>", von: "Kundendienst Federleicht <service@beispiel.invalid>", betreff: "Rechnung Pumpe", datum: "2026-12-08T08:00:00Z" };
      window.parent.postMessage({ typ: "akte-ablegen", id: "paket-g", quelle: "private-brain", dateien: [{ datei: new File(["Rechnung Pumpe 89 Euro"], "Rechnung-Pumpe.txt", { type: "text/plain" }), bereich: "", titel: "Rechnung Pumpe", datum: "2026-12-08", absender: "Kundendienst Federleicht", text: "Rechnung Pumpe 89 Euro", notiz: "", herkunft }] }, location.origin);
    });
    await page.locator("[data-postfach-vorgang]").waitFor();
    const vorschlag = await page.locator("[data-postfach-vorgang-wahl]").inputValue();
    await page.waitForTimeout(400);
    const vorher = await rahmen.evaluate(() => window.__akte.filter((m) => m.typ === "akte-abgelegt").length);
    await page.locator("[data-postfach-vorgang-ok]").click();
    await rahmen.waitForFunction(() => window.__akte.some((m) => m.typ === "akte-abgelegt"), null, { timeout: 30000 });
    let e = []; for (let i = 0; i < 30 && !e.some((x) => x.name === "Rechnung-Pumpe.txt"); i++) { await page.waitForTimeout(300); e = await eingang(); }
    const m = e.find((x) => x.name === "Rechnung-Pumpe.txt");
    return soll(vorschlag === fallId && vorher === 0 && m?.v?.vorgangId === fallId && m.v.vorgang, { vorschlag, fallId, vorher, m });
  });

  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors.slice(0, 3)));
  await context.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Mails zum Vorgang (Bausitzung G)"));
