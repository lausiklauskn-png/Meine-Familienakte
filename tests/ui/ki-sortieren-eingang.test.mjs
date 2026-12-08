// Eingang „Mit großer KI sortieren“ (Klaus 28.11.2026): zwei erfundene Unterlagen aus dem Eingangsordner, Auswahl „Alle“ →
// „Mit großer KI sortieren“ → Auftrag pseudonymisiert (keine Namen, Firmen lesbar) → gestellte KI-Antwort → Plan lesen → als
// Vorschläge „große KI“ an den Eingängen → Prüf-Fenster zeigt sie. Kein Netzaufruf. Ordnerwahl gestellt (OPFS).
import { startApp, launchBrowser, DESKTOP, ready, footer, step, summary, collectErrors, fail } from "./_harness.mjs";
import { directoryPickerStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { readFile } from "node:fs/promises";
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage(); page.setDefaultTimeout(15000);
  await page.addInitScript(directoryPickerStub);
  await page.addInitScript(() => { window.__offen = []; window.open = (u) => { window.__offen.push(String(u)); return null; }; });
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const eintraege = () => page.evaluate(() => new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteStapel1"); r.onerror = () => nein(r.error); r.onsuccess = () => { const db = r.result; const t = db.transaction("eingang"); const a = t.objectStore("eingang").getAll(); t.oncomplete = () => { db.close(); ok(a.result.map((e) => ({ name: e.file?.name || e.ordnerDatei, status: e.status, vorschlag: e.uebergabeVorschlag || null }))); }; }; }));
  let auftrag = "";
  await step("Zwei Unterlagen im Eingang", async () => {
    await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory(); const d = await root.getDirectoryHandle("Eingang-KI", { create: true });
      const schreib = async (name, text) => { const h = await d.getFileHandle(name, { create: true }); const w = await h.createWritable(); await w.write(text); await w.close(); };
      await schreib("Strom.txt", "Stadtwerke Beispielstadt GmbH · Abschlagsrechnung Strom\nAn Mara Testfeld, Lindenweg 12, 12345 Musterstadt\nKundennummer KD-2024-118833\nBitte zahlen Sie 84,00 € bis 15.01.2027.\nBei Fragen: Telefon 0170 1234567.");
      await schreib("Kasse.txt", "Wolkenkasse Krankenversicherung\nSehr geehrte Frau Mara Testfeld,\nIhr Beitrag ändert sich ab Januar 2027. Bitte prüfen Sie die Beitragsbescheinigung.");
      window.__naechsterOrdner = "Eingang-KI";
    });
    // S2 (07.12.2026): nur der Weg ändert sich – der Startseiten-Kasten entfällt, der Eingangsordner wird im Eingang gewählt (gleicher Ablauf selectInboxFolder).
    await footer(page, "Eingang");
    await page.locator(".central-intake button.intake-source", { hasText: "Eingangsordner auswählen" }).first().click();
    for (let i = 0; i < 120; i++) { const w = await eintraege(); if (w.length === 2 && w.every((e) => e.status !== "Analyse läuft")) break; await page.waitForTimeout(500); }
    const w = await eintraege(); return soll(w.length === 2, w) && "2 Eingänge";
  });
  await step("„Mit großer KI sortieren“: Auftrag pseudonymisiert, Firmen lesbar, kein Senden", async () => {
    await footer(page, "Eingang");
    const leiste = page.locator("[data-auswahl-leiste=Eingänge]"); await leiste.waitFor();
    await leiste.locator("[data-auswahl-alle]").click(); await page.waitForTimeout(300);
    await leiste.getByRole("button", { name: "Mit großer KI sortieren" }).click();
    const dlg = page.locator("[data-ki-sortieren]"); await dlg.waitFor();
    const [dl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-ki-datei]").click()]);
    auftrag = await readFile(await dl.path(), "utf8");
    const draussen = ["Mara", "Testfeld", "Lindenweg 12", "KD-2024-118833", "0170 1234567", "Strom.txt"].filter((g) => auftrag.includes(g));
    soll(!draussen.length, "noch im Klartext: " + draussen.join(", "));
    soll(/Stadtwerke Beispielstadt GmbH/.test(auftrag) && /- Gesundheit & Pflege/.test(auftrag) && /=== D02 ===/.test(auftrag), auftrag.slice(-600));
    await page.evaluate(() => { window.__offen = []; window.open = (u) => { window.__offen.push(String(u)); return null; }; });
    await dlg.locator("[data-ki-ziel=Claude]").click(); await page.waitForFunction(() => window.__offen.length > 0, null, { timeout: 5000 }).catch(() => {});
    const offen = await page.evaluate(() => window.__offen.join()); return soll(offen === "https://claude.ai/new", "geöffnet: " + offen + " / " + (await dlg.locator("[data-ki-info]").innerText().catch(() => "keine Info")) + " / " + await page.evaluate(() => String(window.open).slice(0, 60))) && "Auftrag ohne echte Angaben";
  });
  await step("Plan zurück: Vorschläge „große KI“ an den Eingängen, Fremdes gemeldet", async () => {
    const dlg = page.locator("[data-ki-sortieren]");
    const teile = auftrag.split(/^=== (D\d+) ===$/m); const strom = teile[teile.findIndex((t) => /Stadtwerke/.test(t)) - 1], kasse = strom === "D01" ? "D02" : "D01";
    const plan = { plan: [{ kennung: strom, bereich: "Energie & Versorgung", fristen: [{ datum: "2027-01-15", was: "Abschlag zahlen" }], begruendung: "Abschlag Strom.", sicher: "hoch" }, { kennung: kasse, bereich: "Gesundheit & Pflege", begruendung: "Krankenkasse.", sicher: "mittel", befehl: "rm -rf /" }, { kennung: "D07", bereich: "Archiv" }] };
    await dlg.locator("[data-ki-antwort]").fill("```json\n" + JSON.stringify(plan) + "\n```");
    await dlg.locator("[data-ki-lesen]").click();
    soll(await dlg.locator("[data-ki-zeile]").count() === 2);
    const m = await dlg.locator("[data-ki-meldungen]").innerText(); soll(/D07/.test(m) && /befehl/.test(m), m);
    // 28.11.: KI fragt erst nach (ab Werk an), „Was sieht die KI?“ = kopierter Text, „Wer ist wer?“, Auge an der Zeile
    soll(await dlg.locator("[data-ki-rueckfragen]").isChecked() && /Erst nachfragen/.test(auftrag), "Rückfragen nicht an");
    await dlg.locator("[data-ki-sieht] summary").click(); soll((await dlg.locator("[data-ki-sieht-text]").inputValue()) === auftrag, "Was sieht die KI ≠ Datei");
    await dlg.locator("[data-ki-wer] summary").click(); const tok = (auftrag.match(/⟦(?!PSEUDO)[A-Z]+-\d+⟧/) || [""])[0];
    await dlg.locator("[data-ki-fragen]").fill(`1. Ist ${tok} die Kundin?`); { const k = await dlg.locator("[data-ki-fragen-klar]").innerText(); soll(tok && !k.includes(tok) && /Ist .+ die Kundin/.test(k), tok + " → " + k); }
    await dlg.locator(`[data-ki-zeile=${strom}] [data-ki-auge-knopf]`).click(); soll(/Stadtwerke/.test(await dlg.locator(`[data-ki-auge=${strom}]`).innerText()), "Auge leer");
    await dlg.locator(`[data-ki-zeile=${kasse}] [data-ki-bereich]`).selectOption("Versicherungen");
    await dlg.locator("[data-ki-uebernehmen]").click(); await dlg.waitFor({ state: "detached" }); await page.waitForTimeout(600);
    const w = await eintraege();
    const s = w.find((x) => x.name === "Strom.txt"), k = w.find((x) => x.name === "Kasse.txt");
    soll(s?.vorschlag?.quelle === "große KI" && s.vorschlag.lebensbereich === "Energie & Versorgung" && /Frist 15\.01\.2027/.test(s.vorschlag.hinweis), s);
    soll(k?.vorschlag?.lebensbereich === "Versicherungen", k);
    const lf = await page.evaluate(() => JSON.parse(localStorage.getItem("fa-lehrfaelle") || "[]"));
    soll(lf.length === 2 && lf.some((x) => x.geaendert) && !JSON.stringify(lf).includes("Mara"), lf);
    return "Vorschläge am Eingang, 2 Lehrfälle auf dem Gerät";
  });
  await step("Fehlende nachfordern, „Alles übernehmen“: sicher → abgelegt mit Vorgang, „niedrig“ ohne Haken bleibt", async () => {
    const leiste = page.locator("[data-auswahl-leiste=Eingänge]"); await leiste.waitFor();
    const kiKnopf = leiste.getByRole("button", { name: "Mit großer KI sortieren" }); if (!await kiKnopf.count()) { await leiste.locator("[data-auswahl-alle]").click(); await page.waitForTimeout(300); }
    await leiste.getByRole("button", { name: "Mit großer KI sortieren" }).click();
    const dlg = page.locator("[data-ki-sortieren]"); await dlg.waitFor();
    soll(/^2 Lehrfälle/.test(await dlg.locator("[data-ki-lehr]").innerText()), "Lehrfälle-Zeile fehlt");
    const [lehrDl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-ki-lehr-speichern]").click()]);
    soll(/^lehrfaelle-familienakte-\d{4}-\d\d-\d\d\.json$/.test(lehrDl.suggestedFilename()) && JSON.parse(await readFile(await lehrDl.path(), "utf8")).length === 2, lehrDl.suggestedFilename());
    const [dl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-ki-datei]").click()]);
    const t = await readFile(await dl.path(), "utf8");
    const teile = t.split(/^=== (D\d+) ===$/m); const strom = teile[teile.findIndex((x) => /Stadtwerke/.test(x)) - 1], kasse = strom === "D01" ? "D02" : "D01";
    const plan = { plan: [
      { kennung: strom, bereich: "Energie & Versorgung", art: "Rechnung", absender: "Stadtwerke Beispielstadt GmbH", vorgang: "Strom Lindenweg", betrag: "84,00", richtung: "raus", fristen: [{ datum: "2027-01-15", was: "Abschlag zahlen" }], sicher: "hoch" },
      { kennung: kasse, bereich: "Versicherungen", vorgang: "Strom Lindenweg", sicher: "niedrig" }] };
    // Klaus 29.11.: die KI nennt erst nur eine Kennung – die fehlende wird mit einem Tipp nachgefordert, der Nachtrag kommt dazu.
    await dlg.locator("[data-ki-antwort]").fill("```json\n" + JSON.stringify({ plan: [plan.plan[0]] }) + "\n```");
    await dlg.locator("[data-ki-lesen]").click();
    const nf = dlg.locator("[data-ki-nachfordern]"); await nf.waitFor();
    soll(/\(1\)/.test(await nf.innerText()) && await dlg.locator("[data-ki-zeile]").count() === 1, await nf.innerText());
    await nf.click(); await page.waitForTimeout(300);
    const zw = await page.evaluate(() => navigator.clipboard.readText());
    soll(zw.includes(kasse) && !zw.includes(strom) && !/Mara|Stadtwerke/.test(zw), zw);
    soll(!(await dlg.locator("[data-ki-antwort]").inputValue()), "Antwortfeld nicht geleert");
    await dlg.locator("[data-ki-antwort]").fill("```json\n" + JSON.stringify({ plan: [plan.plan[1]] }) + "\n```");
    await dlg.locator("[data-ki-lesen]").click();
    soll(await dlg.locator("[data-ki-zeile]").count() === 2 && !await dlg.locator("[data-ki-nachfordern]").count(), "Nachtrag nicht ergänzt");
    soll(!await dlg.locator(`[data-ki-zeile=${kasse}] input[type=checkbox]`).isChecked(), "„niedrig“ ist angehakt");
    const g = dlg.locator("[data-ki-vorgang='Strom Lindenweg']"); await g.waitFor();
    soll(/raus 84,00/.test(await g.innerText()) && await dlg.locator("[data-ki-niedrig]").count() === 1, await g.innerText());
    await g.locator("[data-ki-vorgang-anlegen]").check();
    await dlg.locator("[data-ki-alles]").click(); await dlg.waitFor({ state: "detached" });
    for (let i = 0; i < 40 && !(await eintraege()).some((e) => e.status === "Übernommen"); i++) await page.waitForTimeout(500);
    const w = await eintraege();
    const s = w.find((x) => x.name === "Strom.txt"), k = w.find((x) => x.name === "Kasse.txt");
    const note = await page.locator("[role=status], .notice, [data-notice]").allInnerTexts().catch(() => []);
    soll(s?.status === "Übernommen", { s, k, note }); soll(k?.status !== "Übernommen" && k?.vorschlag?.lebensbereich === "Versicherungen", k);
    return "nachgefordert, 1 abgelegt, 1 Vorschlag";
  });
  await step("Prüf-Fenster zeigt „Vorschläge von KI“", async () => {
    const zeile = page.locator(".intake-queue-item", { hasText: "Vorschläge von KI" }).first(); await zeile.waitFor();
    await zeile.getByRole("button", { name: "Zuordnung prüfen", exact: true }).click();
    const karte = page.locator("[data-uebergabe-vorschlag]"); await karte.waitFor();
    soll(/Vorschläge von KI/.test(await karte.innerText()), await karte.innerText());
    await page.locator(".modal").filter({ has: karte }).getByRole("button", { name: "Fenster schließen" }).click(); await karte.waitFor({ state: "detached" });
    return "im Prüf-Fenster";
  });
  await step("„niedrig“ angehakt und übernommen = fertig, Notiz „Von KI“", async () => {
    const leiste = page.locator("[data-auswahl-leiste=Eingänge]"); await leiste.waitFor();
    const kiKnopf = leiste.getByRole("button", { name: "Mit großer KI sortieren" }); if (!await kiKnopf.count()) { await leiste.locator("[data-auswahl-alle]").click(); await page.waitForTimeout(300); }
    await leiste.getByRole("button", { name: "Mit großer KI sortieren" }).click();
    const dlg = page.locator("[data-ki-sortieren]"); await dlg.waitFor();
    const [dl] = await Promise.all([page.waitForEvent("download"), dlg.locator("[data-ki-datei]").click()]);
    const t = await readFile(await dl.path(), "utf8"); const kasse = (t.match(/^=== (D\d+) ===$/m) || [])[1];
    soll(kasse && !/Stadtwerke/.test(t.split("Schriftstücke:").pop()) && (t.match(/^=== D\d+ ===$/gm) || []).length === 1, "Abgelegtes wieder im Auftrag: " + (t.match(/^=== D\d+ ===$/gm) || []).join());
    await dlg.locator("[data-ki-antwort]").fill("```json\n" + JSON.stringify({ plan: [{ kennung: kasse, bereich: "Versicherungen", sicher: "niedrig" }] }) + "\n```");
    await dlg.locator("[data-ki-lesen]").click();
    const box = dlg.locator(`[data-ki-zeile=${kasse}] input[type=checkbox]`); soll(!await box.isChecked(), "„niedrig“ ab Werk angehakt");
    await box.check(); await dlg.locator("[data-ki-alles]").click(); await dlg.waitFor({ state: "detached" });
    for (let i = 0; i < 40 && (await eintraege()).some((e) => e.status !== "Übernommen"); i++) await page.waitForTimeout(500);
    const w = await eintraege(); soll(w.every((e) => e.status === "Übernommen"), w);
    const notiz = await page.evaluate(async () => { const root = await navigator.storage.getDirectory(); const texte = []; const lauf = async (d) => { for await (const [n, h] of d.entries()) { if (h.kind === "directory") await lauf(h); else if (/\.json$/.test(n)) texte.push(await (await h.getFile()).text()); } }; await lauf(root); return texte.join("\n"); });
    soll(/Von KI eingeordnet: Versicherungen/.test(notiz), "Notiz „Von KI“ nicht im Register gefunden");
    return "alle fertig, ohne „bitte prüfen“";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Mit großer KI sortieren (Eingang)"));
