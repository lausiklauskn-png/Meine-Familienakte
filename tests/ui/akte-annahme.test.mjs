// Annahme aus Private Brain Pro (Klaus 04.12.2026: „Familienakte nimmt an wie die Private Akte“): der Postfach-Rahmen bekommt
// `akte-hallo` (Name und Bereiche), ein Paket `akte-ablegen` (eine Mail, Anhänge einzeln) wird je Anhang ein eigener Eingang mit
// Vorschlag und Herkunft „aus Mail von …“, Antwort `akte-abgelegt`; „Mail öffnen ›“ führt zurück ins Postfach an die Mail.
// Die Seite im Rahmen ist das Postfach mit Pin; die Nachrichten stellt die Probe (Private Brain sendet sie erst nach dem Nachzug).
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, fail, summary, collectErrors } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(() => {
    if (window.top !== window) {
      // Im Rahmen: mitschreiben, was die Akte sendet.
      window.__akte = []; window.addEventListener("message", (e) => { if (e.origin === location.origin && typeof e.data?.typ === "string" && e.data.typ.startsWith("akte-")) window.__akte.push(e.data); });
      return;
    }
    window.pbMailPrefetch = false;
    const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
    window.Capacitor.Plugins.ProMail = {
      async index() { return { validity: "123", items: [], done: true }; }, async indexText() { return { items: [] }; },
      async accounts() { return { items: [konto] }; },
      async folders() { return { items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 0 }] }; },
      async messages() { return { validity: "123", total: 0, items: [] }; },
      async message() { return { subject: "", from: "", to: "", date: new Date().toISOString(), text: "", html: "", attachments: [] }; },
      async original() { return { sourceBase64: "" }; }, async action() { return { ok: true }; }, async actions() { return { ok: true, done: 0 }; },
      async saved() { return { items: [] }; }, async savedDraft() { return null; },
    };
  });
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.evaluate(() => { location.hash = "inbox"; });
  const karte = page.locator("[data-email-wege]");
  await karte.locator('[data-wahl="mail-rein-eigen"]').click();
  await karte.locator("[data-postfach-oeffnen]").click();
  await page.locator("[data-postfach]").waitFor();
  const rahmen = () => page.frames().find((f) => /apps\/pb-mail\//.test(f.url()));
  await page.waitForFunction(() => document.querySelector("[data-postfach-frame]")?.contentWindow?.__akte);
  const eingang = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { try { const q = r.result.transaction("eingang").objectStore("eingang").getAll(); q.onsuccess = () => ok(q.result.map((x) => ({ name: x.file?.name, v: x.uebergabeVorschlag || null }))); } catch { ok([]); } }; r.onerror = () => ok([]); }));

  await step("Die Akte meldet sich beim Rahmen: `akte-hallo` mit „Familienakte“ und ihren Bereichen (auch auf `akte-bereit`)", async () => {
    await rahmen().evaluate(() => { window.__akte.length = 0; window.parent.postMessage({ typ: "akte-bereit" }, location.origin); });
    await rahmen().waitForFunction(() => window.__akte.some((m) => m.typ === "akte-hallo"));
    const h = await rahmen().evaluate(() => window.__akte.find((m) => m.typ === "akte-hallo"));
    return soll(h.akte === "Familienakte" && Array.isArray(h.bereiche) && h.bereiche.length >= 5, h) && `${h.bereiche.length} Bereiche`;
  });
  const bereich = await rahmen().evaluate(() => window.__akte.find((m) => m.typ === "akte-hallo").bereiche[0]);
  await step("`akte-ablegen` mit einer Mail und zwei Anhängen: zwei eigene Eingänge mit Vorschlag (Bereich) und Herkunft; Antwort `akte-abgelegt`", async () => {
    await rahmen().evaluate((b) => {
      const u = (t) => new TextEncoder().encode(t);
      window.parent.postMessage({ typ: "akte-ablegen", id: "paket-1", mail: { konto: "11111111-1111-4111-8111-111111111111", ordner: "INBOX", messageId: "<abschlag@beispiel.invalid>", von: "Stadtwerke <werk@beispiel.invalid>", betreff: "Abschlag", datum: "2026-11-12T08:00:00Z" },
        teile: [{ name: "Abschlag-November.txt", typ: "text/plain", bytes: u("Abschlag November 80 Euro"), bereich: b, titel: "Abschlag November", absender: "Stadtwerke" }, { name: "Zaehlerstand.txt", typ: "text/plain", bytes: u("Zählerstand 12345") }, { name: "leer.pdf", typ: "application/pdf", bytes: new Uint8Array(0) }] }, location.origin);
    }, bereich);
    await rahmen().waitForFunction(() => window.__akte.some((m) => m.typ === "akte-abgelegt"), null, { timeout: 30000 });
    const a = await rahmen().evaluate(() => window.__akte.find((m) => m.typ === "akte-abgelegt"));
    let e = []; for (let i = 0; i < 40 && e.filter((x) => /Abschlag-November|Zaehlerstand/.test(x.name || "")).length < 2; i++) { await page.waitForTimeout(300); e = await eingang(); }
    const eins = e.find((x) => x.name === "Abschlag-November.txt"), zwei = e.find((x) => x.name === "Zaehlerstand.txt");
    return soll(a.ok === true && a.id === "paket-1" && a.teile.filter((t) => t.ok).length === 2 && a.teile.find((t) => t.name === "leer.pdf")?.ok === false && /2 Unterlagen liegen im Eingang der Familienakte/.test(a.text)
      && eins?.v?.quelle === "Private Brain Pro" && eins.v.lebensbereich === bereich && eins.v.mail?.messageId === "<abschlag@beispiel.invalid>" && /Aus Mail von Stadtwerke/.test(eins.v.hinweis) && zwei?.v?.mail?.betreff === "Abschlag" && !e.some((x) => x.name === "leer.pdf"), { a, e });
  });
  await step("Das Postfach bleibt offen und sagt oben, was geschah", async () => soll(/2 Unterlagen liegen im Eingang/.test(await page.locator("[data-postfach-annahme]").innerText()) && await page.locator("[data-postfach]").count() === 1, "Meldung fehlt"));
  await step("Gegenprobe: ein Paket ohne Datei wird abgewiesen (`ok: false`), im Eingang kommt nichts dazu", async () => {
    const vorher = (await eingang()).length;
    await rahmen().evaluate(() => { window.__akte.length = 0; window.parent.postMessage({ typ: "akte-ablegen", id: "paket-2", teile: [] }, location.origin); });
    await rahmen().waitForFunction(() => window.__akte.some((m) => m.typ === "akte-abgelegt"));
    const a = await rahmen().evaluate(() => window.__akte.find((m) => m.typ === "akte-abgelegt"));
    await page.waitForTimeout(500);
    return soll(a.ok === false && a.id === "paket-2" && (await eingang()).length === vorher, { a });
  });
  await page.locator("[data-postfach-schliessen]").click();
  await step("Im Eingang: Marke „aus Private Brain“, Herkunft „aus Mail von Stadtwerke, …“ und der Filter „Nur aus Private Brain Pro (2)“", async () => {
    await page.locator("[data-eingang-brain]").first().waitFor();
    const marken = await page.locator("[data-eingang-brain]").count();
    const herkunft = (await page.locator("[data-eingang-herkunft]").first().innerText()).replace(/\s+/g, " ");
    const filter = page.locator("[data-queue-brain]"); const wort = await filter.innerText();
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: [new File(["anderes"], "Anderes.txt", { type: "text/plain" })] } })));
    await page.locator("[data-eingang-zeile]", { hasText: "Anderes" }).waitFor();
    const alle = await page.locator("[data-eingang-zeile]").count();
    await filter.click(); const nur = await page.locator("[data-eingang-zeile]").count(); await filter.click();
    return soll(marken === 2 && /aus Mail von Stadtwerke, \d\d\.11\.2026 · „Abschlag“/.test(herkunft) && /Nur aus Private Brain Pro \(2\)/.test(wort) && alle === 3 && nur === 2, { marken, herkunft, wort, alle, nur });
  });
  await step("„Mail öffnen ›“ öffnet das Postfach und nennt dem Rahmen genau diese Mail (`akte-mail-oeffnen`)", async () => {
    await page.locator("[data-mail-oeffnen]").first().click();
    await page.locator("[data-postfach]").waitFor();
    await page.waitForFunction(() => document.querySelector("[data-postfach-frame]")?.contentWindow?.__akte?.some((m) => m.typ === "akte-mail-oeffnen"), null, { timeout: 15000 });
    const m = await rahmen().evaluate(() => window.__akte.find((x) => x.typ === "akte-mail-oeffnen"));
    await page.locator("[data-postfach-schliessen]").click();
    return soll(m.messageId === "<abschlag@beispiel.invalid>" && m.ordner === "INBOX" && m.konto === "11111111-1111-4111-8111-111111111111", m);
  });
  await step("Im Prüf-Fenster stehen die Vorschläge aus „Private Brain Pro“ mit Bereich und Herkunft", async () => {
    const zeile = page.locator(".intake-queue-item", { hasText: "Abschlag" }).first();
    await zeile.locator("button", { hasText: /Zuordnung prüfen|prüfen/ }).first().click();
    const v = page.locator("[data-uebergabe-vorschlag]"); await v.waitFor();
    const t = (await v.innerText()).replace(/\s+/g, " ");
    return soll(/Vorschläge aus „Private Brain Pro“/.test(t) && t.includes(bereich) && /Aus Mail von Stadtwerke/.test(t), t);
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/favicon|ERR_|net::|cdnjs/i.test(x)); return soll(!e.length, e.slice(0, 3).join(" | ")); });
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary());
