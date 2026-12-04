// Kalender-Fehler aus Klaus' Test 04.12.2026 (Familienakte 2.28.99 / Private Akte 0.9.34), Sitzung A:
// A1 „Tag (n)“ bleibt stehen, „Zeitraum“/„Alle offenen“ schalten nur die Liste · A2 der Tag greift beständig (zweiter Tipp, 2 Wochen, Tipp auf einen Balken)
// A3 zwei Einträge mit derselben Kennung (aus einem älteren Stand): Stift und Erledigt am zweiten treffen den zweiten · A4 überfällig abhaken nimmt ihn aus „Überfällig“.
// Erfundene Einträge. Gegenprobe: den alten Stand von app/mein-kalender.tsx, app/local-vault.ts, lib/abgleich.ts bauen → rot.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, viewport: { width: 1280, height: 1100 } });
  const page = await context.newPage(); const errors = collectErrors(page);
  await page.clock.install({ time: new Date(2026, 11, 20, 10, 0) });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  // Physio-Reihe 04./17./18.12., dazu zwei im November (einer erledigt, einer überfällig). Dann wie in Klaus' Akte: 17.12. trägt die Kennung von 04.12.,
  // der überfällige die Kennung des erledigten (so entstand es durch den Zähler-Fehler beim Backup einlesen).
  await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault();
    const neu = async (title, dueAt, dueTime) => (await f.createLocalScheduleBundle(h, { recordType: "deadline", title, dueAt, dueTime, references: [] }));
    for (const [t, d, z] of [["Physiotherapie Schulter", "2026-12-04", "14:00"], ["Physiotherapie Schulter", "2026-12-17", "14:00"], ["Physiotherapie Schulter", "2026-12-18", "15:00"], ["Zahnarzt Kontrolle", "2026-11-05", "09:00"], ["Antrag Wohngeld abgeben", "2026-11-10", "10:00"], ["Elternabend", "2026-12-17", "19:00"]]) await neu(t, d, z);
    async function finde(d) { for await (const x of d.values()) { if (x.kind === "file" && x.name === "Familienakte_Register.json" && d.name === "00_Register") return d; if (x.kind === "directory" && x.name !== "Sicherungen") { const r = await finde(x); if (r) return r; } } return null; }
    const dir = await finde(h), datei = await dir.getFileHandle("Familienakte_Register.json"), reg = JSON.parse(await (await datei.getFile()).text());
    const nach = (t, d) => reg.records.find((r) => r.data?.title === t && r.data?.dueAt?.startsWith(d));
    const p4 = nach("Physiotherapie Schulter", "2026-12-04"), p17 = nach("Physiotherapie Schulter", "2026-12-17"), zahn = nach("Zahnarzt Kontrolle", "2026-11-05"), antrag = nach("Antrag Wohngeld abgeben", "2026-11-10");
    zahn.status = "erledigt"; p17.id = p4.id; antrag.id = zahn.id; reg.revision = (reg.revision || 0) + 1;
    const w = await datei.createWritable(); await w.write(JSON.stringify(reg, null, 2)); await w.close();

  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  const kal = page.locator("[data-mein-kalender]");
  await page.locator("[data-mein-kalender-knopf]").click(); await kal.waitFor();
  if (await kal.locator('[data-mk-ansicht-knopf="monat"]').count()) await kal.locator('[data-mk-ansicht-knopf="monat"]').click();
  const liste = () => kal.locator(".mk-zeitraum").getAttribute("data-mk-liste");
  const zeilen = () => kal.locator(".mk-zeitraum [data-mk-eintrag]").count();
  const tagChip = kal.locator('[data-mk-umfang="tag"]');

  await step("A1 Tipp auf den 17.: „Tag (2)“; „Zeitraum“ → Knopf „Tag“ bleibt stehen; Tipp auf „Tag“ → wieder nur der 17.", async () => {
    await kal.locator('[data-mk-tag="2026-12-17"]').first().click();
    const a = { liste: await liste(), n: await zeilen(), chip: await tagChip.innerText() };
    await kal.locator('[data-mk-umfang="zeitraum"]').click();
    const b = { liste: await liste(), n: await zeilen(), chip: await tagChip.count() };
    await kal.locator('[data-mk-umfang="alle"]').click();
    const c = { chip: await tagChip.count() };
    await tagChip.click();
    const d = { liste: await liste(), n: await zeilen() };
    return soll(a.liste === "tag" && a.n === 2 && /Tag \(2\)/.test(a.chip) && b.liste === "zeitraum" && b.n > 2 && b.chip === 1 && c.chip === 1 && d.liste === "tag" && d.n === 2, { a, b, c, d });
  });
  await step("A2 zweiter Tipp auf denselben Tag schaltet nicht ab; nach 2 s weiter nur der Tag", async () => {
    await kal.locator('[data-mk-tag="2026-12-17"]').first().click(); await kal.locator('[data-mk-tag="2026-12-17"]').first().click();
    await page.waitForTimeout(2000);
    return soll(await liste() === "tag" && await zeilen() === 2, { liste: await liste(), n: await zeilen() });
  });
  await step("A2 Tipp auf einen Balken (18.12.) wählt den Tag darunter: Liste „Tag“ mit dem 18.", async () => {
    await kal.locator('[data-mk-umfang="zeitraum"]').click();
    const b = kal.locator(".mk-balken", { hasText: "Physiotherapie" }).filter({ hasText: "15:00" }).first();
    await b.click();
    const titel = await kal.locator("[data-mk-liste-titel]").innerText();
    const texte = await kal.locator(".mk-zeitraum [data-mk-eintrag] strong").allInnerTexts();
    return soll(await liste() === "tag" && /18\. Dezember/.test(titel) && texte.some((t) => /Physiotherapie/.test(t)) && !texte.some((t) => /Elternabend/.test(t)), { liste: await liste(), titel, texte });
  });
  await step("A2 Ansicht „2 Wochen“: Tipp auf einen Tag der zweiten Woche verschiebt den Zeitraum nicht, „Tag“ greift", async () => {
    await kal.locator('[data-mk-ansicht-knopf="w2"]').click();
    const vorher = await kal.locator("[data-mk-monat]").innerText();
    await kal.locator('[data-mk-tag="2026-12-24"]').first().click();
    const nachher = await kal.locator("[data-mk-monat]").innerText();
    const r = { vorher, nachher, titel: await kal.locator("[data-mk-liste-titel]").innerText(), chip: await tagChip.getAttribute("aria-pressed") };
    await kal.locator('[data-mk-ansicht-knopf="monat"]').click();
    return soll(vorher === nachher && /24\. Dezember/.test(r.titel) && r.chip === "true", r);
  });
  await step("Ansicht wechseln: Tipp auf den 18. im Monat, dann „Tag“ – Kopf und Liste zeigen den 18. mit seinem Termin (Fund Sitzung B)", async () => {
    await kal.locator('[data-mk-tag="2026-12-18"]').first().click();
    await kal.locator('[data-mk-ansicht-knopf="tag"]').click();
    const kopf = await kal.locator("[data-mk-monat]").innerText(), titel = await kal.locator("[data-mk-liste-titel]").innerText();
    const texte = await kal.locator(".mk-zeitraum [data-mk-eintrag] strong").allInnerTexts().catch(() => []);
    await kal.locator('[data-mk-ansicht-knopf="woche"]').click();
    const woche = await kal.locator("[data-mk-monat]").innerText();
    await kal.locator('[data-mk-ansicht-knopf="monat"]').click();
    return soll(/18\. Dezember/.test(kopf) && /18\. Dezember/.test(titel) && texte.some((t) => /Physiotherapie/.test(t)) && /14\.12\. – 20\.12\./.test(woche), { kopf, titel, texte, woche });
  });
  await step("A3 Stift am Termin vom 17.12. öffnet genau diesen (nicht den vom 04.12. mit derselben alten Kennung)", async () => {
    await kal.locator('[data-mk-tag="2026-12-17"]').first().click();
    const zeile = kal.locator(".mk-zeitraum [data-mk-eintrag]", { hasText: "Physiotherapie" }).first();
    await zeile.locator("[data-mk-aendern]").click();
    const dlg = page.locator("[data-termin-bearbeiten]"); await dlg.waitFor();
    const tag = await dlg.locator("[data-tb-tag]").inputValue();
    await page.keyboard.press("Escape"); if (await dlg.count()) await dlg.locator("button", { hasText: /Abbrechen|Schließen/ }).first().click().catch(() => {});
    await page.mouse.click(5, 5).catch(() => {});
    return soll(tag === "2026-12-17", { tag });
  });
  await step("A3 Erledigt am 17.12.: dieser Termin wird verblasst „erledigt“, der vom 04.12. bleibt offen", async () => {
    if (await page.locator("[data-termin-bearbeiten]").count()) await page.locator("[data-termin-bearbeiten]").evaluate((e) => e.closest(".modal-backdrop")?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    const zeile = kal.locator(".mk-zeitraum [data-mk-eintrag]", { hasText: "Physiotherapie" }).first();
    await zeile.locator("[data-mk-erledigt]").click();
    await kal.locator("[data-mk-erledigt-meldung]").waitFor();
    const r = await page.evaluate(async () => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault());
      const p = d.records.filter((x) => x.data?.title === "Physiotherapie Schulter"); return { ids: p.map((x) => x.id), stand: Object.fromEntries(p.map((x) => [x.data.dueAt.slice(0, 10), x.status])) }; });
    return soll(new Set(r.ids).size === 3 && r.stand["2026-12-17"] === "erledigt" && r.stand["2026-12-04"] === "offen" && r.stand["2026-12-18"] === "offen", r);
  });
  await step("Frage 5 (Klaus): in „Tag“ nur Offenes – der erledigte 17.12. fällt aus der Tagesliste, im Zeitraum steht er verblasst", async () => {
    const tag = await kal.locator(".mk-zeitraum [data-mk-eintrag] strong").allInnerTexts();
    const chip = await tagChip.innerText();
    await kal.locator('[data-mk-umfang="zeitraum"]').click();
    const blass = await kal.locator(".mk-zeitraum [data-mk-eintrag][data-mk-fertig=\"erledigt\"]", { hasText: "Physiotherapie" }).count();
    await tagChip.click();
    return soll(!tag.some((t) => /Physiotherapie/.test(t)) && tag.some((t) => /Elternabend/.test(t)) && /Tag \(1\)/.test(chip) && blass >= 1, { tag, chip, blass });
  });
  await step("A4 Überfällig: „Antrag Wohngeld“ (gleiche alte Kennung wie ein erledigter Termin) abhaken → nicht mehr unter „Überfällig“", async () => {
    const box = kal.locator("[data-mk-ueberfaellig]"); await box.locator("summary").click();
    const vorher = await box.locator("[data-mk-eintrag]", { hasText: "Antrag Wohngeld" }).count();
    await box.locator("[data-mk-eintrag]", { hasText: "Antrag Wohngeld" }).locator("[data-mk-erledigt]").click();
    await kal.locator("[data-mk-erledigt-meldung]", { hasText: "Antrag Wohngeld" }).waitFor();
    const nachher = await kal.locator("[data-mk-ueberfaellig] [data-mk-eintrag]", { hasText: "Antrag Wohngeld" }).count();
    return soll(vorher === 1 && nachher === 0, { vorher, nachher });
  });
  await step("Register: keine Kennung doppelt, Trennung im Protokoll vermerkt", async () => {
    const r = await page.evaluate(async () => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault());
      return { n: d.records.length, eindeutig: new Set(d.records.map((x) => x.id)).size, log: d.auditLog.filter((e) => e.action === "Doppelte Kennung getrennt").length }; });
    return soll(r.n === r.eindeutig && r.log >= 2, r);
  });
  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Kalender: Tag und Kennungen"));
