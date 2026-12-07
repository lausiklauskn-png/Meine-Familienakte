// Plan HS „vereinfachen“ 07.12.2026, Sitzung S2 (Start & Termine; Klaus' Ja liegt vor):
// 1. Cockpit heißt „Vorgänge“ und zeigt nur, was nur dort steht (Vorgänge, Objektakten, Ausfüllen, Rückfragen).
// 2. Kalender und „Fristen und Aufgaben“ sind EIN Ort: Menü und Kopf-Knopf öffnen dieselbe Seite mit offenem Kalender, Anlegen über das eine Eingabefenster.
// 3. Startseite ohne „Neue Dokumente erfassen“ und „Was ist heute passiert?“; Dateien auf die Seite ziehen geht weiter.
//    „Erinnern lassen“ am Tagebuch-Eintrag öffnet das eine Eingabefenster, mit dem Eintrag verknüpft.
// 4. Startkasten „Neue Unterlagen“ zählt den Eingang; „Neu in der Akte“ zeigt Neues seit dem letzten Besuch.
import { startApp, launchBrowser, DESKTOP, ready, check, step, summary, collectErrors, footer, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
const register = async (page) => { await vaultFixture(page); return page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records; }); };
const pdf = (name) => { const t = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n"; return { name, mimeType: "application/pdf", buffer: Buffer.from(t, "latin1") }; };
try {
  const context = await browser.newContext(DESKTOP);
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const h1 = () => page.locator("main h1, .page-title h1").first().innerText();

  await step("Startseite: kein „Neue Dokumente erfassen“, kein „Was ist heute passiert?“; Kästen „Neue Unterlagen“ und „Neu in der Akte“", async () => {
    const r = await page.evaluate(() => ({ alt: /Neue Dokumente erfassen|Was ist heute passiert\?/.test(document.querySelector("main")?.textContent || ""), kasten: document.querySelector('[data-ak="eingang"] b')?.textContent, neu: !!document.querySelector('[data-ak="neu"]'), cockpit: document.querySelector("[data-hero-cockpit]")?.textContent || "" }));
    return soll(!r.alt && r.kasten === "Neue Unterlagen" && r.neu && /Vorgänge/.test(r.cockpit) && !/Cockpit/.test(r.cockpit), r);
  });

  await step("Menü „Termine & Aufgaben“: „Kalender & Fristen“, „Vorgänge“, „Tagebuch“ – kein „Cockpit“, kein zweites „Mein Kalender“", async () => {
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Termine & Aufgaben" }).click();
    const punkte = await page.locator(".mega-group button strong").allInnerTexts();
    await page.keyboard.press("Escape").catch(() => {});
    return soll(punkte.join("|") === "Kalender & Fristen|Vorgänge|Tagebuch", punkte);
  });

  await step("„Vorgänge“: Seite heißt so, zeigt Vorgänge, Objektakten und Rückfragen – nicht „Was ist jetzt wichtig?“ und keine To-do-Liste", async () => {
    await page.locator(".mega-group button", { hasText: "Vorgänge" }).first().click();
    await page.locator("#cockpit-cases").waitFor();
    const text = await page.locator("main").innerText();
    const r = { titel: await h1(), pfad: await page.locator("[data-pfad]").innerText(), wichtig: /Was ist jetzt wichtig\?/.test(text), todo: /To-do-Liste/.test(text), objekte: await page.locator("#cockpit-objects").count(), rueck: await page.locator("#cockpit-rueckfragen").count() };
    return soll(r.titel === "Vorgänge" && /Vorgänge/.test(r.pfad) && !/Cockpit/.test(r.pfad) && !r.wichtig && !r.todo && r.objekte === 1 && r.rueck === 1, r);
  });

  await step("Kopf-Knopf Kalender → „Kalender & Fristen“ mit offenem Kalender und der Liste der offenen Fristen", async () => {
    await page.locator("[data-mein-kalender-knopf]").click();
    await page.locator("#mein-kalender[data-mk-bereit]").waitFor();
    const r = await page.evaluate(() => ({ zu: !!document.querySelector('[data-klapp="kalender"].klapp-zu'), liste: !!document.querySelector("#offene-fristen") }));
    return soll((await h1()) === "Kalender & Fristen" && !r.zu && r.liste, { titel: await h1(), ...r });
  });

  await step("„Erinnerung, Frist oder Aufgabe“ öffnet das eine Eingabefenster (Art Erinnerung)", async () => {
    await page.locator("[data-fristen-eingabe]").click();
    const art = await page.locator("[data-notiz-fenster] [data-notiz-art]").getAttribute("data-notiz-art");
    await page.locator("[data-notiz-schliessen]").click(); await page.locator("[data-notiz-fenster]").waitFor({ state: "detached" });
    return soll(art === "erinnerung", art);
  });

  await step("Tagebuch-Eintrag ohne Erinnerung → „Erinnern lassen“ öffnet das Eingabefenster mit Bezug; gespeichert hängt die Aufgabe am Eintrag", async () => {
    await page.locator("[data-notiz-knopf]").click();
    const f = page.locator("[data-notiz-fenster]"); await f.waitFor();
    await f.locator('[data-notiz-art-wahl="tagebuch"]').click();
    await f.locator("[data-notiz-eingabe]").fill("Heizungsableser war da, Zettel liegt in der Küche (erfunden)");
    await f.locator("[data-notiz-speichern]").click(); await f.locator("[data-notiz-liste] li").first().waitFor();
    await f.locator("[data-notiz-fertig]").click(); await f.waitFor({ state: "detached" });
    await footer(page, "Tagebuch");
    await page.locator("button", { hasText: "Heizungsableser" }).first().click();
    await page.locator("[data-erinnerung-aendern]", { hasText: "Erinnern lassen" }).click();
    await f.waitFor();
    const bezug = await f.locator("[data-notiz-bezug]").count();
    const haken = await f.locator("[data-memory-erinnern-haken]").isChecked();
    await f.locator("[data-memory-erinnern-datum]").fill("2026-12-20");
    await f.locator("[data-notiz-speichern]").click(); await f.waitFor({ state: "detached", timeout: 10000 });
    const r = await register(page);
    const ev = r.find((x) => x.recordType === "event" && /Heizungsableser/.test(x.data?.originalText || ""));
    const tasks = r.filter((x) => x.recordType === "task" && x.source === ev?.id);
    const events = r.filter((x) => x.recordType === "event" && /Heizungsableser/.test(JSON.stringify(x.data || {})));
    return soll(bezug === 1 && haken && tasks.length === 1 && tasks[0].data.dueAt === "2026-12-20" && events.length === 1, { bezug, haken, tasks: tasks.map((t) => t.data), events: events.length });
  });

  await step("Startkasten „Neue Unterlagen“ zählt zwei auf die Startseite gezogene Dateien (Eingang)", async () => {
    await page.locator(".site-brand").click(); await page.locator('[data-ak="eingang"]').waitFor();
    const vorher = Number(await page.locator("[data-ak-neue-zahl]").innerText());
    const dateien = [pdf("Zaehlprobe_Eins.pdf"), pdf("Zaehlprobe_Zwei.pdf")].map((d) => ({ name: d.name, typ: d.mimeType, b64: d.buffer.toString("base64") }));
    const dt = await page.evaluateHandle((liste) => { const d = new DataTransfer(); for (const x of liste) d.items.add(new File([Uint8Array.from(atob(x.b64), (c) => c.charCodeAt(0))], x.name, { type: x.typ })); return d; }, dateien);
    await page.dispatchEvent(".startbloecke", "dragover", { dataTransfer: dt });
    const overlay = await page.locator("[data-start-ziehen]").count();
    await page.dispatchEvent(".startbloecke", "drop", { dataTransfer: dt });
    await page.locator(".intake-queue-item", { hasText: "Zaehlprobe Zwei" }).waitFor({ timeout: 20000 });
    await page.locator(".site-brand").click(); await page.locator('[data-ak="eingang"]').waitFor();
    await page.waitForFunction((v) => Number(document.querySelector("[data-ak-neue-zahl]")?.textContent) >= v + 2, vorher, { timeout: 10000 }).catch(() => {});
    const nachher = Number(await page.locator("[data-ak-neue-zahl]").innerText());
    const teile = await page.locator("[data-ak-neue-teile]").innerText();
    return soll(overlay === 1 && nachher === vorher + 2 && /im Eingang/.test(teile), { overlay, vorher, nachher, teile });
  });

  await step("„Neu in der Akte“ klappt eine Liste mit dem neuen Tagebuch-Eintrag auf", async () => {
    await page.locator('[data-ak="neu"]').click();
    await page.locator("[data-ak-neu-liste]").waitFor();
    const text = await page.locator("[data-ak-neu-liste]").innerText();
    const zahl = Number(await page.locator("[data-ak-neu-zahl]").innerText());
    return soll(zahl >= 1 && /Heizungsableser|Erinnerung|Ableser/i.test(text), { zahl, text: text.slice(0, 200) });
  });

  await step("Werkstand: „Frist oder Aufgabe anlegen“ ist ab Werk zugeklappt (angelegt wird über das Eingabefenster)", async () => {
    await page.evaluate(() => { localStorage.setItem("probe-werkstand", "1"); const k = JSON.parse(localStorage.getItem("familienakte.klapp.v1") || "{}"); delete k.fristen; localStorage.setItem("familienakte.klapp.v1", JSON.stringify(k)); });
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    await page.locator("[data-mein-kalender-knopf]").click();
    await page.locator('[data-klapp="anlegen"]').waitFor({ state: "attached" });
    await page.waitForTimeout(300);
    const zu = await page.locator('[data-klapp="anlegen"]').evaluate((el) => el.classList.contains("klapp-zu"));
    return soll(zu, zu);
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
  await context.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Start & Termine (S2)"));
