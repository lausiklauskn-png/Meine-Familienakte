// 2.28.132 (HS5/Klaus 20.12.): ~60 Unterlagen aus einer früheren Übergabe desselben Scan-Ordners; der Organizer trennt neu (andere Bytes, teils andere
// Nummern). Eine erneute Übergabe erkennt denselben Brief (Stapel + Text, danach Herkunft) und aktualisiert ihn – keine Dublette; die Schlusszeile sagt
// „n schon in der Akte – Angaben aktualisiert“. Zwei verschiedene Briefe mit ähnlichem Text fallen NICHT zusammen. Fotos 360/1280 der Meldung.
// Gegenprobe: alter Stand (__organizerHerkunftAlt) – zweite Übergabe legt eine Dublette an. Alle Daten erfunden.
// GEÄNDERT mit 2.28.144 (Entscheidung HS-WPP 25.12.2026 nach dem Gerätefund mit 557 Dateien): verlangt war hier bis 2.28.143, dass ein neu getrennter Brief ohne Herkunft
// am Text (ab 80 % gleicher Wörter) bzw. an Name + Größe wiedererkannt wird. Verschiedene Formularbriefe erreichen das auch (86 %); der neue Brief wurde dann nicht
// abgelegt und ging verloren. Darum gilt jetzt: sicher sind nur Prüfsumme und Herkunft; Ähnliches wird neu abgelegt und nur als „ähnlich wie …“ gezeigt.
import { mkdirSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const FOTO = "docs/vorschau/2.28.132"; mkdirSync(FOTO, { recursive: true });
const app = await startApp(); const browser = await launchBrowser();
async function seite(init) {
  const ctx = await browser.newContext(DESKTOP); if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push(e.detail)); });
  return { ctx, page, fr };
}
const MONAT = ["Januar", "Februar", "März"];
const lohn = (m, lese = false) => {
  const t = `Muster Lohnbau GmbH · Hafenstraße 6 · 12345 Beispielstadt\nHerrn Ole Probe Lindenweg 4 12345 Beispielstadt\nAbrechnung der Brutto/Netto-Bezüge für ${MONAT[m]} 2002\n`
    + `Personalnummer 004711 Steuerklasse 3 Krankenkasse Muster BKK Gehalt ${2800 + m * 7},00 Gesamt-Brutto ${2826 + m * 7},59 Lohnsteuer ${410 + m},16 `
    + `Solidaritätszuschlag ${22 + m},55 Kirchensteuer ${36 + m},81 Krankenversicherung ${205 + m},50 Rentenversicherung ${270 + m},60 Auszahlung ${1980 + m * 3},42 Überweisung Sparkasse Probstadt`;
  return lese ? t.replace(/ü/g, "u").replace(/ä/g, "a") : t;
};
// eine Übergabe: Briefe [{ name, m, lese, herkunft }] – Datei-Inhalt ist der Text plus eine Kennung (andere Bytes je Lauf)
const geben = (fr, briefe, lauf) => fr.evaluate(async ({ briefe, lauf }) => {
  const dateien = [], eintraege = [];
  for (const b of briefe) {
    const f = new File([`${b.text}\n${lauf}`], b.name, { type: "text/plain", lastModified: 1 });
    dateien.push({ pfad: f.name, datei: f, text: b.text });
    eintraege.push({ pfad: f.name, name: f.name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Rente, Arbeit & Sozialversicherung",
      schriftstueck: "Gehaltsabrechnung", absender: "Muster Lohnbau GmbH", datum: b.datum, dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] }, ...(b.herkunft ? { herkunft: b.herkunft } : {}) });
  }
  const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-20T08:00:00.000Z", dateien: eintraege, lernregeln: [], verlauf: [] });
  return window.DO_RAHMEN.uebergeben({ ordner: "Scans", index, dateien, fehlen: [] });
}, { briefe, lauf });
const B = (name, m, mehr = {}) => ({ name, text: lohn(m, !!mehr.lese), datum: `2002-0${m + 1}-28`, ...mehr });
const briefe = async (fr, n) => { for (let i = 0; i < 80; i++) { const b = await fr.evaluate(() => window.__briefe); if (b.length >= n) return b; await new Promise((r) => setTimeout(r, 500)); } return fr.evaluate(() => window.__briefe); };
const dokumente = (page) => page.evaluate(async () => { const f = window.__vaultFixture; const d = await f.readLocalVaultData(await f.browserVault());
  return d.documents.filter((x) => /^Scan_007 – Brief/.test(x.originalName) && !x.aussortiert).map((x) => ({ name: x.originalName, titel: x.titel, herkunft: x.organizerHerkunft || null })); });
const meldung = (page) => page.locator("[data-organizer-meldung]").innerText().catch(() => "");
try {
  const { ctx, page, fr } = await seite();
  // frühere Übergabe (alte Fassung, ohne Herkunft): Januar und Februar
  await geben(fr, [B("Scan_007 – Brief 1 von 2.txt", 0), B("Scan_007 – Brief 2 von 2.txt", 1)], "alt"); await briefe(fr, 2);
  await step("Neu getrennt, die alten Briefe ohne Herkunft: alle drei werden abgelegt, nichts wird überschrieben; im Eingang steht an Januar und Februar „ähnlich wie …“", async () => {
    await geben(fr, [B("Scan_007 – Brief 1 von 3.txt", 2, { herkunft: { datei: "Scan_007.pdf", groesse: 900000, seiten: [1] } }),
      B("Scan_007 – Brief 2 von 3.txt", 0, { lese: true, herkunft: { datei: "Scan_007.pdf", groesse: 900000, seiten: [2] } }),
      B("Scan_007 – Brief 3 von 3.txt", 1, { lese: true, herkunft: { datei: "Scan_007.pdf", groesse: 900000, seiten: [3] } })], "neu");
    const b = await briefe(fr, 5); await page.waitForTimeout(800);
    const d = await dokumente(page), m = await meldung(page);
    const schon = b.slice(2).filter((x) => /Lag schon in der Familienakte/.test(x.text || "")).length;
    for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); await page.locator("[data-organizer-meldung]").scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: `${FOTO}/schon-in-der-akte-${w}.png` }); }
    await page.setViewportSize({ width: DESKTOP.viewport.width, height: DESKTOP.viewport.height });
    const p2 = await ctx.newPage(); await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2); await p2.evaluate(() => { location.hash = "#inbox"; }); await p2.locator("[data-aehnlich-wie]").first().waitFor();
    const wie = await p2.locator("[data-aehnlich-wie]").allInnerTexts(); await p2.locator(".intake-queue-item", { has: p2.locator("[data-aehnlich-wie]") }).first().locator("[data-eingang-zeile]").click(); const satz = await p2.locator("[data-aehnlich-wie-text]").first().innerText();
    if (process.env.FOTOS) for (const [w, hh] of [[1280, 800], [360, 740]]) { await p2.setViewportSize({ width: w, height: hh }); await p2.locator("[data-aehnlich-wie-text]").first().scrollIntoViewIfNeeded(); await p2.waitForTimeout(300); await p2.screenshot({ path: `${process.env.FOTOS}/aehnlich-wie-${w}.png` }); } await p2.close();
    return soll(d.length === 5 && schon === 0 && !/schon in der Akte/.test(m) && d.filter((x) => x.herkunft).length === 3 && wie.length === 2 && /Beide liegen in der Akte/.test(satz), { d, m, b, wie, satz }) && `${d.length} Unterlagen · ${wie.join(" | ")}`;
  });
  await step("Nächste Übergabe: über die gespeicherte Herkunft direkt erkannt (andere Bytes, anderer Name) – keine Dublette", async () => {
    await geben(fr, [B("Scan_007 – Brief 3 von 4.txt", 1, { herkunft: { datei: "Scan_007.pdf", groesse: 900000, seiten: [3] } })], "dritter");
    const b = await briefe(fr, 6); await page.waitForTimeout(500);
    const d = await dokumente(page), m = await meldung(page);
    // 2.28.145: der Brief kommt mit `schonDa` zurück (der Organizer behält ihn, bis du bestätigst); neu Abgelegtes trägt das Kennzeichen nie
    return soll(d.length === 5 && /1 schon in der Akte/.test(m) && b[5]?.schonDa === true && b.slice(0, 5).every((x) => !x.schonDa), { d, m, b }) && `${d.length} Unterlagen · „${m}“`;
  });
  await step("Zwei verschiedene Briefe mit ähnlichem Text (Lohn April gegen März) fallen NICHT zusammen – April wird neu angelegt", async () => {
    MONAT.push("April");
    await geben(fr, [B("Scan_007 – Brief 4 von 4.txt", 3, { lese: true })], "april");
    await briefe(fr, 7); await page.waitForTimeout(500);
    const d = await dokumente(page), m = await meldung(page);
    return soll(d.length === 6 && !/schon in der Akte/.test(m), { d, m }) && `${d.length} Unterlagen · „${m}“`;
  });
  await ctx.close();
  await step("Gegenprobe ohne Herkunft-Regel (__organizerHerkunftAlt): derselbe Brief mit derselben Herkunft wird eine Dublette", async () => {
    const g = await seite(() => { window.__organizerHerkunftAlt = true; });
    await geben(g.fr, [B("Scan_007 – Brief 1 von 2.txt", 0, { herkunft: { datei: "Scan_007.pdf", groesse: 900000, seiten: [1] } })], "alt"); await briefe(g.fr, 1);
    await geben(g.fr, [B("Scan_007 – Brief 1 von 3.txt", 0, { lese: true, herkunft: { datei: "Scan_007.pdf", groesse: 900000, seiten: [1] } })], "neu"); await briefe(g.fr, 2);
    await g.page.waitForTimeout(500); const d = await dokumente(g.page); await g.ctx.close();
    return soll(d.length === 2, d) && `${d.length} Unterlagen (Dublette wie bis 2.28.131)`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: neu getrennte Briefe erkannt (2.28.132)"));
