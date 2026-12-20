// 2.28.131 (Klaus 20.12.2026 über HS5), Teile 2 und 3: Bibliothek › Auswahl › „Neu einordnen“ (Sortier-Kern + Vorbilder, Haken, Rückgängig),
// „✦ Mit KI bearbeiten“ mit Absender/Art/Person und verdeckt mitgegebenem Vorbild (Claude gestellt), Steckbrief → „n Unterlagen könnten zu … gehören –
// prüfen?“ und Zahlendreher-Warnung. Alle Daten erfunden (Test-IBAN DE89 3704 0044 0532 0130 00).
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, ready, step, summary, collectErrors, fail, soll, internetAn, allesAufklappen } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";
import { bibliothekSuchen } from "./_bibliothek.mjs";

const FOTO = "docs/vorschau/akte-vorbild-131"; mkdirSync(FOTO, { recursive: true });
const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.addInitScript(() => { window.open = () => null; });
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page); await vaultFixture(page);
  await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault();
    await f.saveLocalStammRecord(h, { recordType: "person", angaben: { name: "Erika Probe", art: "", notiz: "" } });
    const leg = (name, titel, notes, t, category) => f.saveLocalDocument(h, new File([t], name, { type: "text/plain" }), { category, documentDate: null, notes, titel, textAuszug: t });
    const iban = "DE89 3704 0044 0532 0130 00";
    for (let i = 1; i <= 12; i++) await leg(`ka${i}.txt`, `Auszug ${i}/2025 Neuprobe`, "FaWoGa: Finanzen & Konten · Absender: Falsche Bank eG · Dokumentart: Kontoauszug",
      `Kontoauszug Nr. ${i}\nIBAN: ${iban}\nAuszug vom 0${(i % 9) + 1}.02.2025\n03.02. Gutschrift Muster GmbH 100,00\n`, "Finanzen & Konten");
    const docs = await f.listLocalDocuments(h); const ka1 = docs.find((d) => d.titel === "Auszug 1/2025 Neuprobe");
    await f.dokumenteFelderSetzen(h, [{ id: ka1.id, feld: "absender", wert: "Muster Sparkasse" }]); // von Hand korrigiert
    const vers = (i, mitName) => `Muster Versicherung AG\nVersicherungsnummer: VS-4471-2290\n${mitName ? "Frau Erika Probe\nLindenweg 5\n12345 Musterstadt\n" : ""}Beitragsrechnung ${i} für Ihre Hausratversicherung über 12,50 Euro monatlich. Bitte überweisen Sie den Beitrag.\n`;
    await leg("v0.txt", "Versicherung bestätigt Neuprobe", "FaWoGa: Versicherungen · Absender: Muster Versicherung AG · Dokumentart: Beitragsrechnung", vers(0, false), "Versicherungen");
    for (let i = 1; i <= 2; i++) await leg(`v${i}.txt`, `scan_00${i} Neuprobe`, null, vers(i, true), "Archiv");
    for (const [i, tag] of [[1, "2015-03-31"], [2, "2015-04-30"], [3, "2015-05-29"]]) await f.saveLocalDocument(h, new File([`Santander Auszug ${i}`], `s${i}.txt`, { type: "text/plain" }),
      { category: "Finanzen & Konten", documentDate: tag, notes: "FaWoGa: Finanzen & Konten · Absender: Santander · Dokumentart: Kontoauszug", titel: `Kontoauszug · Klaus Titelprobe ${i}`, textAuszug: `Santander Auszug ${i}` });
    for (let i = 1; i <= 2; i++) await leg(`k${i}.txt`, `Mitteilung Kasse ${i} Neuprobe`, "FaWoGa: Gesundheit & Pflege", `Krankenkasse Muster\nVersichertennummer: K123456789\nMitteilung ${i} über Ihre Beiträge.\n`, "Gesundheit & Pflege");
  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await internetAn(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); return f.vorbildUnterlagen(h); });
  const alleWaehlen = async (n) => {
    const leiste = page.locator('[data-auswahl-leiste="Dokumente"]');
    if (Number(await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl")) !== n) await leiste.locator("[data-auswahl-alle]").click();
    await page.waitForFunction((n) => Number(document.querySelector('[data-auswahl-leiste="Dokumente"] [data-auswahl-zahl]')?.dataset.auswahlZahl) === n, n);
  };

  await step("Neu einordnen (12 Auszüge): Absender aus dem von Hand korrigierten Auszug für die 11 anderen, vorausgewählt, Marke „Vorbild“; nichts vor „Übernehmen“", async () => {
    await bibliothekSuchen(page, "Neuprobe Auszug"); await page.locator("#bibliothek-suche").fill("/2025 Neuprobe"); await page.waitForTimeout(400);
    await alleWaehlen(12);
    await page.locator('[data-auswahl-aktion="neu"]').click();
    const fenster = page.locator("[data-neu-einordnen]"); await fenster.waitFor();
    const abs = fenster.locator('input[data-feld="absender"]');
    const n = await abs.count(), an = await fenster.locator('input[data-feld="absender"]:checked').count(), marken = await fenster.locator("[data-neu-einordnen-vorbild]").count();
    const eins = await fenster.locator("[data-neu-einordnen-zeile]", { hasText: "Auszug 1/2025" }).count();
    const vorher = (await register()).filter((u) => /Neuprobe/.test(u.titel) && u.absender === "Falsche Bank eG").length;
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250); await page.screenshot({ path: `${FOTO}/neu-einordnen-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 900 });
    return soll(n === 11 && an === 11 && marken === 11 && eins === 0 && vorher === 11, { n, an, marken, eins, vorher });
  });

  await step("Übernehmen → 11 geändert (Verlauf „Neu eingeordnet“, nicht von Hand) → Rückgängig → wie vorher", async () => {
    const fenster = page.locator("[data-neu-einordnen]");
    const knopf = (await fenster.locator("[data-neu-einordnen-uebernehmen]").innerText()).trim();
    await fenster.locator("[data-neu-einordnen-uebernehmen]").click(); await fenster.locator("[data-neu-einordnen-ergebnis]").waitFor();
    const r1 = (await register()).filter((u) => /\/2025 Neuprobe/.test(u.titel));
    const sparkasse = r1.filter((u) => u.absender === "Muster Sparkasse").length, hand = r1.filter((u) => u.vonHand?.absender).length;
    await fenster.locator("[data-neu-einordnen-rueckgaengig]").click(); await fenster.locator("[data-neu-einordnen-zurueck-fertig]").waitFor();
    const r2 = (await register()).filter((u) => /\/2025 Neuprobe/.test(u.titel)).filter((u) => u.absender === "Falsche Bank eG").length;
    await fenster.locator(".modal-actions button", { hasText: "Schließen" }).click();
    return soll(knopf === "Übernehmen (11)" && sparkasse === 12 && hand === 1 && r2 === 11, { knopf, sparkasse, hand, r2 });
  });

  await step("Gegenprobe: Kern ohne Vorbild-Abgleich (__vorbildAlt) → kein Absender-Vorschlag aus dem Vorbild", async () => {
    await page.evaluate(() => { globalThis.__vorbildAlt = true; });
    await alleWaehlen(12);
    await page.locator('[data-auswahl-aktion="neu"]').click();
    const fenster = page.locator("[data-neu-einordnen]"); await fenster.waitFor();
    const marken = await fenster.locator("[data-neu-einordnen-vorbild]").count(), sparkasse = await fenster.locator("[data-neu-einordnen-zeile]", { hasText: "Muster Sparkasse" }).count();
    await fenster.locator(".modal-actions button", { hasText: "Abbrechen" }).click();
    await page.evaluate(() => { delete globalThis.__vorbildAlt; });
    return soll(marken === 0 && sparkasse === 0, { marken, sparkasse });
  });

  // Schlüssel eintragen (erfunden) über ✦ › Direkt mit Claude
  await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
  await page.locator("[data-ki-weg-knopf=claude]").click();
  await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click();
  await page.locator("[data-claude-bereit]").waitFor();
  await page.locator("[data-ki-weg] button[aria-label='Fenster schließen']").click();

  await step("✦ Mit KI bearbeiten (2 Scans): Vorbild der Versicherung geht VERDECKT mit (Regel + „[Vorbild …]“, kein Name), Absender/Art/Person als Haken → übernommen", async () => {
    const gesehen = [];
    buch.drehbuch = async (body) => { const frage = body.messages[0].content; gesehen.push(frage);
      return antwort([text(JSON.stringify([...frage.matchAll(/^### T(\d+)\n/gm)].map((m) => ({ nr: Number(m[1]), absender: "Muster Versicherung AG", art: "Beitragsrechnung", datum: "2025-03-01", bereich: "Versicherungen", frist: null, fristWas: "" }))))]); };
    const ids = (await register()).filter((u) => /^scan_00/.test(u.titel)).map((u) => u.id);
    await bibliothekSuchen(page, "scan_00"); await alleWaehlen(2);
    await page.locator('[data-auswahl-aktion="kimehr"]').click();
    await page.locator("[data-ki-mehrere-zeile]").nth(1).waitFor({ timeout: 30000 });
    const hinaus = gesehen.join("\n");
    const vorbild = /\[Vorbild \(von mir bestätigt, gleiche [^\]]*\): Absender: Muster Versicherung AG/.test(hinaus) && /Übernimm Absender, Person, Bereich und Art von dort/.test(hinaus);
    const leck = ["Erika", "Lindenweg"].filter((w) => hinaus.includes(w));
    const zeile = page.locator("[data-ki-mehrere-zeile]").first();
    const haken = { absender: await zeile.locator('input[data-feld="absender"]').isChecked(), art: await zeile.locator('input[data-feld="art"]').isChecked(), person: await zeile.locator('input[data-feld="person"]').isChecked() };
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250); await page.screenshot({ path: `${FOTO}/ki-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator("[data-ki-mehrere-uebernehmen]").click(); await page.locator("[data-ki-mehrere-ergebnis]").waitFor();
    const r = (await register()).filter((u) => ids.includes(u.id));
    const ok = r.length === 2 && r.every((u) => u.absender === "Muster Versicherung AG" && u.art === "Beitragsrechnung" && u.person && !u.vonHand?.absender);
    await page.locator("[data-ki-mehrere] .modal-actions button", { hasText: "Schließen" }).click();
    return soll(vorbild && !leck.length && haken.absender && haken.art && haken.person && ok, { vorbild, leck, haken, r: r.map((u) => [u.absender, u.art, u.person, u.vonHand]) , frage: hinaus.slice(0, 300) });
  });

  await step("Steckbrief: Zahlendreher-Warnung bei falscher IBAN-Prüfziffer, weg nach der Berichtigung (nennt die Nummer nicht)", async () => {
    await page.locator(".main-navigation .nav-cluster > button", { hasText: "Familie & Personen" }).first().click({ force: true });
    await page.locator(".mega-menu button", { hasText: "Personen" }).first().click();
    await page.locator("[data-personen-ansicht]").waitFor(); await allesAufklappen(page);
    await page.locator('[data-person-zeile="Erika Probe"]').first().click();
    const sb = page.locator("[data-person-steckbrief]"); await sb.waitFor();
    if ((await sb.locator('[data-klapp="person-eintraege"]').getAttribute("data-klapp-offen")) !== "ja") await sb.locator('[data-klapp-knopf="person-eintraege"]').click();
    await sb.locator("[data-eintrag-neu]").click();
    await sb.locator("[data-eintrag-name]").last().fill("IBAN"); await sb.locator("[data-eintrag-wert]").last().fill("DE89 3704 0044 0523 0130 00");
    const warn = sb.locator("[data-zahlendreher]"); await warn.waitFor(); const t = await warn.innerText();
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250); await warn.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/zahlendreher-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 900 });
    await sb.locator("[data-eintrag-wert]").last().fill("DE89 3704 0044 0532 0130 00"); await page.waitForTimeout(200);
    const weg = await sb.locator("[data-zahlendreher]").count();
    // Eintrag wieder weg (die IBAN passt sonst – zu Recht – auf die 12 Auszüge des Kontos)
    await sb.locator('[aria-label="IBAN entfernen"]').click();
    return soll(/^IBAN: Prüfziffer passt nicht – Zahlendreher\?/.test(t) && !/0523/.test(t) && weg === 0, { t, weg });
  });

  await step("Steckbrief mit Versichertennummer gespeichert → „2 Unterlagen könnten zu Erika Probe gehören – prüfen?“ → Alle zuordnen → verknüpft → Rückgängig", async () => {
    const sb = page.locator("[data-person-steckbrief]");
    await sb.locator("[data-eintrag-neu]").click();
    await sb.locator("[data-eintrag-name]").last().fill("Versichertennummer"); await sb.locator("[data-eintrag-wert]").last().fill("K123456789");
    await sb.locator("[data-steckbrief-speichern]").first().click();
    const zeile = page.locator("[data-vorbild-zeile]"); await zeile.waitFor({ timeout: 20000 });
    const satz = (await zeile.locator("[data-vorbild-satz]").innerText()).trim();
    await page.waitForTimeout(200); await zeile.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/person-1280.png` });
    await zeile.locator("[data-vorbild-alle]").click(); await zeile.locator("[data-vorbild-fertig]").waitFor();
    const nachher = (await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); const rel = await f.listLocalFamilyRelations(h); const d = await f.listLocalDocuments(h); return d.filter((x) => /Mitteilung Kasse/.test(x.titel || "")).map((x) => rel.filter((r) => r.fromId === x.id && r.toType === "person").length); }));
    await zeile.locator("[data-vorbild-zurueck]").click(); await page.locator("[data-vorbild-zurueckgenommen]").waitFor();
    const zurueck = (await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); const rel = await f.listLocalFamilyRelations(h); const d = await f.listLocalDocuments(h); return d.filter((x) => /Mitteilung Kasse/.test(x.titel || "")).map((x) => rel.filter((r) => r.fromId === x.id && r.toType === "person").length); }));
    return soll(satz === "2 Unterlagen könnten zu Erika Probe gehören – prüfen?" && nachher.join() === "1,1" && zurueck.join() === "0,0", { satz, nachher, zurueck });
  });

  await step("Sammel-Bearbeiten: 2 gewählt → Absender + Art → Vorschau alt → neu (4 Haken) → Übernehmen (von Hand) → Rückgängig", async () => {
    await bibliothekSuchen(page, "Mitteilung Kasse"); await alleWaehlen(2);
    await page.locator('[data-auswahl-aktion="angaben"]').click();
    const form = page.locator('[data-sammel-form="angaben"]'); await form.waitFor();
    await form.locator('[data-angaben="absender"]').fill("Krankenkasse Muster"); await form.locator('[data-angaben="art"]').fill("Mitteilung");
    await form.locator("[data-angaben-vorschau]").click();
    const fenster = page.locator('[data-neu-einordnen="Angaben ändern"]'); await fenster.waitFor();
    const haken = await fenster.locator('[data-neu-einordnen-liste] input:checked').count();
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250); await page.screenshot({ path: `${FOTO}/angaben-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 900 });
    await fenster.locator("[data-neu-einordnen-uebernehmen]").click(); await fenster.locator("[data-neu-einordnen-ergebnis]").waitFor();
    const r = (await register()).filter((u) => /Mitteilung Kasse/.test(u.titel));
    const gesetzt = r.every((u) => u.absender === "Krankenkasse Muster" && u.art === "Mitteilung" && u.vonHand?.absender && u.vonHand?.art);
    await fenster.locator("[data-neu-einordnen-rueckgaengig]").click(); await fenster.locator("[data-neu-einordnen-zurueck-fertig]").waitFor();
    const zurueck = (await register()).filter((u) => /Mitteilung Kasse/.test(u.titel)).every((u) => !u.absender && !u.art && !u.vonHand?.absender && !u.vonHand?.art);
    await fenster.locator(".modal-actions button", { hasText: "Schließen" }).click();
    return soll(haken === 4 && gesetzt && zurueck, { haken, gesetzt, zurueck, r: r.map((u) => [u.absender, u.art]) });
  });

  const titelVon = async () => Object.fromEntries((await register()).filter((u) => /Santander|Titelprobe/.test(u.titel)).map((u) => [u.id, u.titel]));
  await step("Titel wandern mit: einen Auszug „Kontoauszug · Santander · 03/2015“ nennen → „Auch 2 weitere Unterlagen so benennen?“ → 04/2015, 05/2015 aus ihren Daten → Rückgängig", async () => {
    const vorher = await titelVon();
    await bibliothekSuchen(page, "Klaus Titelprobe 1");
    const z = page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]").filter({ hasText: "Titelprobe 1" }).first(); await z.waitFor();
    await page.locator(`[data-bibliothek-bearbeiten="${await z.getAttribute("data-bibliothek-zeile")}"]`).first().click();
    const form = page.locator("[data-umbenennen-form]"); await form.waitFor();
    await form.locator("[data-umbenennen-titel]").fill("Kontoauszug · Santander · 03/2015"); await form.locator("[data-umbenennen-speichern]").click();
    const zeile = page.locator("[data-vorbild-zeile]"); await zeile.waitFor();
    const satz = (await zeile.locator("[data-vorbild-satz]").innerText()).trim();
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250); await zeile.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/titel-${w}.png` }); }
    await page.setViewportSize({ width: 1280, height: 900 });
    await zeile.locator("[data-vorbild-alle]").click(); await zeile.locator("[data-vorbild-fertig]").waitFor();
    const nachher = Object.values(await titelVon()).sort();
    await zeile.locator("[data-vorbild-zurueck]").click(); await page.locator("[data-vorbild-zurueckgenommen]").waitFor();
    const zurueck = await titelVon();
    const zwei = Object.keys(vorher).filter((id) => !/Titelprobe 1$/.test(vorher[id]));
    if (await page.locator("[data-vorbild-schliessen]").count()) await page.locator("[data-vorbild-schliessen]").click();
    return soll(satz === "Auch 2 weitere Unterlagen so benennen?" && nachher.join("|") === "Kontoauszug · Santander · 03/2015|Kontoauszug · Santander · 04/2015|Kontoauszug · Santander · 05/2015"
      && zwei.every((id) => zurueck[id] === vorher[id]), { satz, nachher, zurueck });
  });

  await step("Sammel-Bearbeiten mit Titelmuster: 3 Auszüge → „Konto Santander · März 2015“ für den ersten → die anderen aus ihren Daten (Vorschau; von Hand benannter nicht vorausgewählt)", async () => {
    await bibliothekSuchen(page, "Santander"); await page.waitForTimeout(300);
    await alleWaehlen(3);
    await page.locator('[data-auswahl-aktion="angaben"]').click();
    const form = page.locator('[data-sammel-form="angaben"]'); await form.waitFor();
    const erster = await form.locator("label.umbenennen-titel span").first().innerText();
    const datum = { "Kontoauszug · Santander · 03/2015": "2015-03", "Kontoauszug · Klaus Titelprobe 2": "2015-04", "Kontoauszug · Klaus Titelprobe 3": "2015-05" };
    const monat = Object.entries(datum).find(([t]) => erster.includes(`„${t}“`))?.[1] || "2015-03";
    const name = { "2015-03": "März", "2015-04": "April", "2015-05": "Mai" }[monat];
    await form.locator('[data-angaben="titel"]').fill(`Konto Santander · ${name} 2015`);
    await form.locator("[data-angaben-vorschau]").click();
    const fenster = page.locator('[data-neu-einordnen="Angaben ändern"]'); await fenster.waitFor();
    // der vorher per Stift (von Hand) benannte Auszug ist angeboten, aber nicht vorausgewählt – bewusst anhaken
    const titelHaken = await fenster.locator('input[data-feld="titel"]:checked').count(), angeboten = await fenster.locator('input[data-feld="titel"]').count();
    await fenster.locator('input[data-feld="titel"]:not(:checked)').check();
    await fenster.locator("[data-neu-einordnen-uebernehmen]").click(); await fenster.locator("[data-neu-einordnen-ergebnis]").waitFor();
    const t = Object.values(await titelVon()).sort();
    await fenster.locator(".modal-actions button", { hasText: "Schließen" }).click();
    return soll(titelHaken === 2 && angeboten === 3 && t.join("|") === "Konto Santander · April 2015|Konto Santander · Mai 2015|Konto Santander · März 2015", { titelHaken, t, erster });
  });

  const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x));
  await step("Keine Seitenfehler", async () => soll(!e.length, e.join(" | ")));
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Neu einordnen, KI und Person (131)"));
