// 2.28.131 (Klaus 20.12.2026 über HS5): Vorbild-Abgleich in der Akte. Korrektur an EINER Unterlage in der Bibliothek → EINE Zeile
// „Auch n weitere Unterlagen mit derselben … ändern? [Alle ändern] [Einzeln ansehen]“ → nichts ohne Tipp, Verlauf, Rückgängig; Bereichswechsel
// verschiebt keine Datei. Alle Daten erfunden (Test-IBAN DE89 3704 0044 0532 0130 00).
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { bibliothekSuchen, listenZeilen } from "./_bibliothek.mjs";

const FOTO = "docs/vorschau/akte-vorbild-131"; mkdirSync(FOTO, { recursive: true });
const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(DESKTOP);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => {
    const f = window.__vaultFixture, h = await f.browserVault();
    const iban = "DE89 3704 0044 0532 0130 00";
    const leg = (name, titel, notes, text, category) => f.saveLocalDocument(h, new File([text], name, { type: "text/plain" }), { category, documentDate: null, notes, titel, textAuszug: text });
    for (let i = 1; i <= 12; i++) await leg(`ka${i}.txt`, `Kontoauszug ${i}/2025 Probe`, "FaWoGa: Finanzen & Konten · Absender: Falsche Bank eG · Dokumentart: Kontoauszug",
      `Kontoauszug Nr. ${i}\nIBAN: ${iban}\nKontoinhaber: Erika Probe\nAuszug vom 0${(i % 9) + 1}.02.2025\n03.02. Gutschrift Muster GmbH 100,00\n`, "Finanzen & Konten");
    await leg("fremd.txt", "Kontoauszug anderes Konto Probe", "FaWoGa: Finanzen & Konten · Absender: Falsche Bank eG · Dokumentart: Kontoauszug",
      "Kontoauszug Nr. 1\nIBAN: DE02 1203 0000 0000 2020 51\n01.02. Lastschrift 5,00\n", "Finanzen & Konten");
    for (let i = 1; i <= 4; i++) await leg(`az${i}.txt`, `Schreiben ${i} Aktenprobe`, "FaWoGa: Versicherungen · Absender: Muster Versicherung AG · Dokumentart: Brief",
      `Muster Versicherung AG\nAktenzeichen: 12 C 3456/25\nSehr geehrte Frau Probe,\nText ${i}\n`, "Versicherungen");
    await leg("az5.txt", "Schreiben fremdes Aktenzeichen Probe", "FaWoGa: Versicherungen · Absender: Muster Versicherung AG · Dokumentart: Brief", "Muster Versicherung AG\nAktenzeichen: 99 X 1/26\nText\n", "Versicherungen");
    await leg("rs.txt", "Klage Probe", "FaWoGa: Rechtsstreit · Dokumentart: Klage", "Amtsgericht Musterstadt\nKlage\n", "Rechtsstreit");
  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); return f.vorbildUnterlagen(h); });
  const pfade = () => page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); return Object.fromEntries((await f.listLocalDocuments(h)).map((d) => [d.titel, d.storedPath])); });
  const bearbeiten = async (titel) => {
    await bibliothekSuchen(page, titel);
    const z = listenZeilen(page, titel).first(); await z.waitFor(); const id = await z.getAttribute("data-bibliothek-zeile");
    await page.locator(`[data-bibliothek-bearbeiten="${id}"]`).first().click();
    const form = page.locator("[data-umbenennen-form]"); await form.waitFor(); return form;
  };
  const absenderVon = (liste, re) => liste.filter((u) => re.test(u.titel)).map((u) => u.absender);

  await step("Bankkorrektur an Kontoauszug 1 → EINE Zeile „Auch 11 weitere Unterlagen mit derselben Kontonummer …3000 ändern?“, vorher nichts still geändert", async () => {
    const form = await bearbeiten("Kontoauszug 1/2025 Probe");
    const vorbelegt = await form.locator("[data-umbenennen-absender]").inputValue();
    await form.locator("[data-umbenennen-absender]").fill("Muster Sparkasse");
    await form.locator("[data-umbenennen-speichern]").click();
    const zeile = page.locator("[data-vorbild-zeile]"); await zeile.waitFor();
    const satz = (await zeile.locator("[data-vorbild-satz]").innerText()).trim(), zeilen = await page.locator("[data-vorbild-zeile]").count();
    const r = await register(), nochFalsch = absenderVon(r, /^Kontoauszug \d+\/2025/).filter((a) => a === "Falsche Bank eG").length;
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250); await zeile.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/zeile-${w}.png` }); }
    await page.setViewportSize({ width: 1440, height: 1000 });
    return soll(vorbelegt === "Falsche Bank eG" && satz === "Auch 11 weitere Unterlagen mit derselben Kontonummer …3000 ändern?" && zeilen === 1 && nochFalsch === 11, { vorbelegt, satz, zeilen, nochFalsch });
  });

  await step("„Alle ändern“ → 11 Auszüge desselben Kontos „Muster Sparkasse“, anderes Konto bleibt; Verlauf „Aus Vorbild übernommen“ (nicht „von Hand“); „✓ 11 Unterlagen geändert“", async () => {
    await page.locator("[data-vorbild-alle]").click();
    const fertig = page.locator("[data-vorbild-fertig]"); await fertig.waitFor(); const text = (await fertig.innerText()).trim();
    const r = await register();
    const konto = absenderVon(r, /^Kontoauszug \d+\/2025/), fremd = absenderVon(r, /anderes Konto/)[0];
    // Mitgeändertes zählt im Verlauf nicht als „von Hand“ (eigener Eintrag „Aus Vorbild übernommen“) – nur Auszug 1 ist von Hand
    const hand = r.filter((u) => /^Kontoauszug \d+\/2025/.test(u.titel) && u.vonHand?.absender).map((u) => u.titel);
    return soll(text === "✓ 11 Unterlagen geändert" && konto.length === 12 && konto.every((a) => a === "Muster Sparkasse") && fremd === "Falsche Bank eG" && hand.length === 1 && /^Kontoauszug 1\//.test(hand[0]), { text, konto, fremd, hand });
  });

  await step("„Rückgängig“ → die 11 wieder „Falsche Bank eG“, die Korrektur von Hand an Auszug 1 bleibt", async () => {
    await page.locator("[data-vorbild-zurueck]").click(); await page.locator("[data-vorbild-zurueckgenommen]").waitFor();
    const r = await register(), konto = r.filter((u) => /^Kontoauszug \d+\/2025/.test(u.titel));
    const eins = konto.find((u) => /^Kontoauszug 1\//.test(u.titel)), rest = konto.filter((u) => u !== eins).map((u) => u.absender);
    return soll(eins.absender === "Muster Sparkasse" && eins.vonHand?.absender && rest.length === 11 && rest.every((a) => a === "Falsche Bank eG"), { eins, rest });
  });

  await step("Nie überschreiben, was von Hand gesetzt ist: Auszug 5 von Hand „Andere Bank“ → bei der nächsten Korrektur nur 10 vorgeschlagen, Auszug 5 bleibt", async () => {
    await page.locator("[data-vorbild-schliessen]").click();
    let form = await bearbeiten("Kontoauszug 5/2025 Probe");
    await form.locator("[data-umbenennen-absender]").fill("Andere Bank"); await form.locator("[data-umbenennen-speichern]").click();
    await page.waitForFunction(() => /Gespeichert ✓ Absender „Andere Bank“/.test(document.body.innerText));
    // Auszug 5 ist selbst ein Vorbild – die Zeile dazu wegtippen (nichts ändern)
    if (await page.locator("[data-vorbild-nein]").count()) await page.locator("[data-vorbild-nein]").click();
    form = await bearbeiten("Kontoauszug 2/2025 Probe");
    await form.locator("[data-umbenennen-absender]").fill("Muster Sparkasse"); await form.locator("[data-umbenennen-speichern]").click();
    const satz = (await page.locator("[data-vorbild-satz]").innerText()).trim();
    await page.locator("[data-vorbild-einzeln]").click(); await page.locator("[data-vorbild-liste]").waitFor();
    const eintraege = await page.locator("[data-vorbild-eintrag]").evaluateAll((l) => l.map((e) => e.innerText.split("\n")[0]));
    const alle = page.locator("[data-vorbild-alle-haken]");
    await alle.click(); const aus = await page.locator("[data-vorbild-haken]:checked").count();
    await alle.click(); const an = await page.locator("[data-vorbild-haken]:checked").count();
    await page.locator("[data-vorbild-haken]").nth(0).uncheck(); const strich = await alle.getAttribute("aria-checked");
    soll(aus === 0 && an === 9 && strich === "mixed", { aus, an, strich });
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(250); await page.locator("[data-vorbild-zeile]").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${FOTO}/einzeln-${w}.png` }); }
    await page.setViewportSize({ width: 1440, height: 1000 });
    const knopf = (await page.locator("[data-vorbild-uebernehmen]").innerText()).trim();
    await page.locator("[data-vorbild-uebernehmen]").click(); await page.locator("[data-vorbild-fertig]").waitFor();
    const r = await register(), fuenf = absenderVon(r, /^Kontoauszug 5\//)[0];
    const sparkasse = absenderVon(r, /^Kontoauszug \d+\/2025/).filter((a) => a === "Muster Sparkasse").length;
    // Auszug 1 + 2 (von Hand) + 9 übernommen (10 vorgeschlagen, einer abgehakt)
    return soll(/^Auch 9 weitere/.test(satz) && eintraege.length === 9 && !eintraege.some((t) => /Kontoauszug 5\//.test(t)) && knopf === "Übernehmen (8)" && fuenf === "Andere Bank" && sparkasse === 10, { satz, n: eintraege.length, knopf, fuenf, sparkasse });
  });

  await step("Bereichswechsel Versicherungen → Rechtsstreit an Schreiben 1 (Aktenzeichen) → „Auch 3 weitere … mit demselben Aktenzeichen“; Register ja, Dateien bleiben, wo sie sind", async () => {
    if (await page.locator("[data-vorbild-schliessen]").count()) await page.locator("[data-vorbild-schliessen]").click();
    const vorher = await pfade();
    const form = await bearbeiten("Schreiben 1 Aktenprobe");
    await form.locator("[data-umbenennen-bereich]").selectOption("Rechtsstreit"); await form.locator("[data-umbenennen-speichern]").click();
    const satz = (await page.locator("[data-vorbild-satz]").innerText()).trim();
    await page.locator("[data-vorbild-alle]").click(); await page.locator("[data-vorbild-fertig]").waitFor();
    const r = await register(), bereich = Object.fromEntries(r.filter((u) => /Aktenprobe|fremdes Aktenzeichen/.test(u.titel)).map((u) => [u.titel, u.bereich]));
    const nachher = await pfade(), bewegt = Object.keys(vorher).filter((t) => vorher[t] !== nachher[t]);
    await bibliothekSuchen(page, "Schreiben 3 Aktenprobe");
    const zeile = (await listenZeilen(page, "Schreiben 3 Aktenprobe").first().getAttribute("title")) || (await listenZeilen(page, "Schreiben 3 Aktenprobe").first().innerText());
    return soll(/^Auch 3 weitere Unterlagen mit demselben Aktenzeichen/.test(satz) && ["Schreiben 1 Aktenprobe", "Schreiben 2 Aktenprobe", "Schreiben 3 Aktenprobe", "Schreiben 4 Aktenprobe"].every((t) => bereich[t] === "Rechtsstreit")
      && bereich["Schreiben fremdes Aktenzeichen Probe"] === "Versicherungen" && !bewegt.length, { satz, bereich, bewegt, zeile: String(zeile).slice(0, 80) });
  });

  await step("Gegenprobe: Kern ohne Vorbild-Abgleich (__vorbildAlt) → nach der Korrektur keine Zeile, nur „Gespeichert ✓“", async () => {
    if (await page.locator("[data-vorbild-schliessen]").count()) await page.locator("[data-vorbild-schliessen]").click();
    await page.evaluate(() => { globalThis.__vorbildAlt = true; });
    const form = await bearbeiten("Kontoauszug 3/2025 Probe");
    await form.locator("[data-umbenennen-absender]").fill("Dritte Bank"); await form.locator("[data-umbenennen-speichern]").click();
    await page.waitForFunction(() => /Gespeichert ✓ Absender „Dritte Bank“/.test(document.body.innerText));
    await page.waitForTimeout(400); const n = await page.locator("[data-vorbild-zeile]").count();
    await page.evaluate(() => { delete globalThis.__vorbildAlt; });
    return soll(n === 0, { n });
  });

  const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x));
  await step("Keine Seitenfehler", async () => soll(!e.length, e.join(" | ")));
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Vorbild-Abgleich in der Akte (131)"));
