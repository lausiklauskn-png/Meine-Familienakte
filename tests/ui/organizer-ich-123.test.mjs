// 2.28.123 (HS4/DO): „Person = du“ – der Organizer im Rahmen bekommt den Besitzer dieses Handys (Name + Teile) und fragt die Akte,
// ob der volle Name bzw. die eigene Anschrift in einem Text steht (ja/nein). Die Anschrift selbst kommt nie im Rahmen an.
// Gegenproben: ohne gewählten Besitzer → null; fremde Anschrift → nein; alter Stand (__ichAlt) → kein DO_RAHMEN.ich.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser();
async function organizer(page) {
  await page.locator("[data-ablegen-knopf]").click();
  await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  return page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
}
async function akte({ besitzer, alt, leckAlt, gesAlt }) {
  const ctx = await browser.newContext(DESKTOP);
  if (alt) await ctx.addInitScript(() => { window.__ichAlt = true; });
  if (leckAlt) await ctx.addInitScript(() => { window.__leckPruefenAlt = true; });
  if (gesAlt) await ctx.addInitScript(() => { window.__gesundheitZurKiAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await vaultFixture(page);
  const id = await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault();
    const p = await f.saveLocalStammRecord(h, { recordType: "person", angaben: { name: "Lena Beispiel-Muster", art: "", notiz: "" } });
    await f.saveLocalStammRecord(h, { recordType: "person", angaben: { name: "Jonas Beispiel-Muster", art: "", notiz: "" } });
    await f.updateLocalPersonContact(h, p.id, { street: "Lindenstraße 12", postalCode: "24103", city: "Kiel" });
    return p.id; });
  if (besitzer) await page.evaluate((id) => localStorage.setItem("familienakte-ich-v1", id), id);
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  return { ctx, page, fr: await organizer(page) };
}
try {
  const { ctx, page, fr } = await akte({ besitzer: true });
  await step("DO_RAHMEN.ich gibt Name und Namensteile des Handy-Besitzers – keine Anschrift, keine PLZ", async () => {
    const r = await fr.evaluate(() => window.DO_RAHMEN?.ich?.());
    const roh = JSON.stringify(r || {});
    return soll(r?.name === "Lena Beispiel-Muster" && r.teile.join("|") === "Lena|Beispiel|Muster" && !/Linden|24103|Kiel/.test(roh), r) && roh;
  });
  await step("DO_RAHMEN.ichImText: eigener Name und eigene Anschrift im Brief → ja; Bruder mit gleichem Nachnamen und fremde Anschrift → nein", async () => {
    const r = await fr.evaluate(() => ({
      eigen: window.DO_RAHMEN.ichImText("Frau\nLena Beispiel-Muster\nLindenstr. 12\n24103 Kiel"),
      bruder: window.DO_RAHMEN.ichImText("Herrn Jonas Beispiel-Muster\nAm Hafen 3\n24937 Flensburg") }));
    return soll(r.eigen.name && r.eigen.anschrift && !r.bruder.name && !r.bruder.anschrift, r) && JSON.stringify(r);
  });
  await step("DO_RAHMEN.personImText (2.28.128): Lena mit Anschrift → Lena sicher; Jonas nur mit vollem Namen → Jonas; Rückgabe ohne Anschrift; fremder Brief → null", async () => {
    const r = await fr.evaluate(() => ({
      lena: window.DO_RAHMEN.personImText?.("Frau\nLena Beispiel-Muster\nLindenstr. 12\n24103 Kiel"),
      jonas: window.DO_RAHMEN.personImText?.("Herrn\nJonas Beispiel-Muster\nAm Hafen 3\n24937 Flensburg"),
      fremd: window.DO_RAHMEN.personImText?.("Herrn\nOle Brink\nAm Hafen 3\n24937 Flensburg") }));
    const roh = JSON.stringify(r);
    return soll(r.lena?.name === "Lena Beispiel-Muster" && r.lena.sicher && r.lena.treffer.includes("name") && r.jonas?.name === "Jonas Beispiel-Muster" && r.jonas.id !== r.lena.id && r.fremd === null && !/Linden|24103|Kiel/.test(roh), r) && roh.slice(0, 160);
  });
  await step("DO_RAHMEN.haushalt (2.28.128): alle Personen der Akte mit Vorname/Nachname/Anrede – keine Anschrift", async () => {
    const h = await fr.evaluate(() => window.DO_RAHMEN.haushalt?.());
    const roh = JSON.stringify(h || {});
    const namen = (h?.personen || []).map((p) => `${p.vorname} ${p.name}`);
    return soll(h?.name && namen.includes("Lena Beispiel-Muster") && namen.includes("Jonas Beispiel-Muster") && h.personen.every((p) => p.id && Object.keys(p).sort().join() === "anrede,id,name,vorname") && !/Linden|24103|Kiel/.test(roh), h) && roh.slice(0, 160);
  });
  await step("DO_RAHMEN.personenStand (2.28.131): kurzer Prüfwert ohne Namen/Anschrift; „familienakte:personen-geaendert“ der Akte kommt im Organizer als „do-rahmen-personen“ an", async () => {
    const st = await fr.evaluate(() => window.DO_RAHMEN.personenStand?.());
    await fr.evaluate(() => { window.__personenEreignis = 0; window.addEventListener("do-rahmen-personen", () => { window.__personenEreignis++; }); });
    await page.evaluate(() => window.dispatchEvent(new Event("familienakte:personen-geaendert")));
    await page.waitForTimeout(200);
    const n = await fr.evaluate(() => window.__personenEreignis);
    return soll(typeof st === "string" && /^\d+-[0-9a-f]{8}$/.test(st) && !/Lena|Linden|24103|Kiel/.test(st) && n === 1, { st, n }) && `${st} · Ereignis ${n}×`;
  });
  await step("DO_RAHMEN.leckPruefen (HS4 3c): Name/Straße der Akte im Text → leck, Grund ohne Namen; verdeckter Text → kein Leck", async () => {
    const r = await fr.evaluate(async () => ({ roh: await window.DO_RAHMEN.leckPruefen("Lohnabrechnung für LENA BEISPIEL-MUSTER, Lindenstraße 12"), verdeckt: await window.DO_RAHMEN.leckPruefen("Lohnabrechnung für ⟦NAME-1⟧, ⟦ADRESSE-1⟧") }));
    return soll(r.roh.leck === true && !/Lena|Beispiel|Muster|Linden/i.test(r.roh.grund) && r.roh.grund.length > 10 && r.verdeckt.leck === false, r) && `${r.roh.grund.slice(0, 60)}… · verdeckt: kein Leck`;
  });
  await step("DO_RAHMEN.gesundheitZurKi liest die Wahl „Gesundheit verdeckt / frei“ der Akte (ab Werk verdeckt)", async () => {
    const vorher = await fr.evaluate(() => window.DO_RAHMEN?.gesundheitZurKi?.());
    await page.evaluate(() => localStorage.setItem("familienakte-ki-gesundheit-v1", "frei"));
    const frei = await fr.evaluate(() => window.DO_RAHMEN.gesundheitZurKi());
    await page.evaluate(() => localStorage.setItem("familienakte-ki-gesundheit-v1", "an"));
    const wieder = await fr.evaluate(() => window.DO_RAHMEN.gesundheitZurKi());
    return soll(vorher === "verdeckt" && frei === "frei" && wieder === "verdeckt", { vorher, frei, wieder }) && `${vorher} → ${frei} → ${wieder}`;
  });
  await step("personenStand ändert sich, wenn eine Person dazukommt, sonst nicht", async () => {
    const vorher = await fr.evaluate(() => window.DO_RAHMEN.personenStand?.());
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); const fr2 = await organizer(page);
    const gleich = await fr2.evaluate(() => window.DO_RAHMEN.personenStand?.());
    await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(); await f.saveLocalStammRecord(h, { recordType: "person", angaben: { name: "Mia Beispiel-Muster", art: "", notiz: "" } }); });
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); const fr3 = await organizer(page);
    const nachher = await fr3.evaluate(() => window.DO_RAHMEN.personenStand?.());
    return soll(vorher && vorher === gleich && nachher && nachher !== vorher && Number(nachher.split("-")[0]) === Number(vorher.split("-")[0]) + 1, { vorher, gleich, nachher }) && `${vorher} = ${gleich} → ${nachher}`;
  });
  await ctx.close();
  await step("Gegenprobe: ohne gewählten Besitzer gibt ich() null und ichImText immer nein", async () => {
    const g = await akte({ besitzer: false });
    const r = await g.fr.evaluate(() => ({ ich: window.DO_RAHMEN.ich(), t: window.DO_RAHMEN.ichImText("Lena Beispiel-Muster, Lindenstraße 12, 24103 Kiel") }));
    await g.ctx.close();
    return soll(r.ich === null && !r.t.name && !r.t.anschrift, r) && JSON.stringify(r);
  });
  await step("Gegenprobe alter Stand (__ichAlt / __gesundheitZurKiAlt): kein DO_RAHMEN.ich bzw. gesundheitZurKi", async () => {
    const g = await akte({ besitzer: true, alt: true });
    const da = await g.fr.evaluate(() => typeof window.DO_RAHMEN?.ich);
    const pit = await g.fr.evaluate(() => typeof window.DO_RAHMEN?.personImText);
    const hh = await g.fr.evaluate(() => typeof window.DO_RAHMEN?.haushalt);
    await g.ctx.close();
    const h = await akte({ besitzer: false, leckAlt: true, gesAlt: true });
    const leck = await h.fr.evaluate(() => typeof window.DO_RAHMEN?.leckPruefen);
    const ges = await h.fr.evaluate(() => typeof window.DO_RAHMEN?.gesundheitZurKi);
    await h.ctx.close();
    return soll(da === "undefined" && pit === "undefined" && hh === "undefined" && leck === "undefined" && ges === "undefined", { da, pit, hh, leck, ges }) && `ich: ${da}, personImText: ${pit}, haushalt: ${hh}, leckPruefen: ${leck}, gesundheitZurKi: ${ges}`;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: Person = du (2.28.123)"));
