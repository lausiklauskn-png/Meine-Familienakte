// 2.28.139 (Hinweis der Privaten Akte, HS5): der Organizer (ab 0.4.54) übergibt eine bearbeitete Fassung zusammen mit ihrem unveränderten Original
// (Index `fassungVon` = SHA-256 des Originals). Beide liegen danach in der Akte und sind verknüpft; das Original kommt auch ohne eigenen Haken mit
// und bleibt Byte für Byte gleich; liegt es schon in der Akte, bleiben seine Angaben. Ganzer Weg über den eingebauten Organizer, alles erfunden.
// Gegenprobe: GEGEN=1 (__fassungVonAlt = Stand bis 2.28.138) – das Original bliebe zurück, nichts wäre verknüpft.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const app = await startApp(); const browser = await launchBrowser();
const geben = (fr, dateien) => fr.evaluate(async (dateien) => {
  const hex = async (f) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const files = dateien.map((d) => new File([d.inhalt], d.name, { type: "text/plain", lastModified: 1 })), sha = {}; for (const f of files) sha[f.name] = await hex(f);
  if (dateien.some((d) => d.von && !sha[d.von])) sha[dateien.find((d) => d.von).von] = await hex(new File([dateien.find((d) => d.von).vonInhalt], "x"));
  const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-22T08:00:00.000Z", dateien: dateien.map((d, i) => ({ pfad: d.name, name: d.name, groesse: files[i].size, sha256: sha[d.name], pruefstand: "frei", gruende: {}, sicherheit: d.haken ? { kategorie: "von dir" } : {}, kategorie: d.bereich, schriftstueck: d.art, absender: "Muster Versicherung AG", ...(d.von ? { fassungVon: sha[d.von] } : {}) })) });
  return window.DO_RAHMEN.uebergeben({ ordner: "A", index, nurBestaetigt: true, dateien: files.map((f, i) => ({ pfad: f.name, datei: f, ...(dateien[i].original ? { original: true } : {}) })), fehlen: [] });
}, dateien);
const briefe = async (fr, n) => { for (let i = 0; i < 40; i++) { const b = await fr.evaluate(() => window.__briefe); if (b.length >= n) return b; await new Promise((r) => setTimeout(r, 500)); } return fr.evaluate(() => window.__briefe); };
const stand = (page) => page.evaluate(async () => {
  const f = window.__vaultFixture, v = await f.browserVault(), d = await f.readLocalVaultData(v), aus = {};
  for (const x of d.documents.filter((x) => /^Police/.test(x.originalName) && !x.aussortiert)) (aus[x.originalName] ||= []).push({ id: x.id, titel: x.titel, bereich: x.category, text: await (await f.readLocalDocumentFile(v, x.id)).text() });
  const name = Object.fromEntries(Object.entries(aus).flatMap(([n, l]) => l.map((x) => [x.id, n])));
  return { docs: aus, links: d.relations.filter((r) => r.fromType === "document" && r.toType === "document" && name[r.fromId]).map((r) => `${name[r.fromId]} → ${name[r.toId]} (${r.relationType})`) };
});
const O = { name: "Police.txt", inhalt: "Erfundene Hausrat-Police Nr. 4711 der Muster Versicherung AG, Original." }, F1 = "Police – bearbeitet.txt", F2 = "Police – bearbeitet (2).txt";
try {
  const ctx = await browser.newContext(DESKTOP); if (process.env.GEGEN) await ctx.addInitScript(() => { window.__fassungVonAlt = true; });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 }); await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())); await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push(e.detail)); });
  await step("Nur die Fassung ist bestätigt: Original und Fassung liegen in der Akte, verknüpft; das Original ist unverändert, beide Zeilen im Organizer sagen „abgelegt“", async () => {
    await geben(fr, [{ name: F1, inhalt: `${O.inhalt} Markiert.`, haken: true, bereich: "Versicherungen", art: "Police", von: O.name }, { ...O, original: true, bereich: "Versicherungen", art: "Police" }]);
    const b = await briefe(fr, 2), s = await stand(page);
    return soll(s.docs[O.name]?.length === 1 && s.docs[F1]?.length === 1 && s.docs[O.name][0].text === O.inhalt && s.links.join() === `${O.name} → ${F1} (bearbeitete Fassung)` && b.filter((x) => x.stand === "abgelegt").length === 2, { s, b });
  });
  await step("Eine neue Fassung zum Original, das schon in der Akte liegt und dort umbenannt wurde: seine Angaben bleiben, kein zweites Original, die neue Fassung ist auch verknüpft", async () => {
    const id = (await stand(page)).docs[O.name]?.[0]?.id; if (id) await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.dokumenteBereichSetzen(await f.browserVault(), [id], "Haus & Wohnung"); }, id);
    const vorher = (await stand(page)).docs[O.name]?.[0];
    await geben(fr, [{ name: F2, inhalt: `${O.inhalt} Anders markiert.`, haken: true, bereich: "Versicherungen", art: "Nachtrag", von: O.name }, { ...O, original: true, bereich: "Versicherungen", art: "Nachtrag" }]);
    const b = await briefe(fr, 4), s = await stand(page), o = s.docs[O.name] || [];
    return soll(o.length === 1 && JSON.stringify(o[0]) === JSON.stringify(vorher) && o[0].bereich === "Haus & Wohnung" && s.docs[F2]?.length === 1 && s.links.includes(`${O.name} → ${F2} (bearbeitete Fassung)`) && s.links.length === 2, { s, b, vorher });
  });
  await step("Kommt nur die Fassung (das Original hat den Organizer schon verlassen), wird sie trotzdem mit dem Original in der Akte verknüpft", async () => {
    const F3 = "Police – bearbeitet (3).txt";
    await geben(fr, [{ name: F3, inhalt: `${O.inhalt} Dritte Fassung.`, haken: true, bereich: "Versicherungen", art: "Police", von: O.name, vonInhalt: O.inhalt }]);
    await briefe(fr, 5); const s = await stand(page);
    return soll(s.docs[F3]?.length === 1 && s.links.includes(`${O.name} → ${F3} (bearbeitete Fassung)`), s);
  });
  await ctx.close();
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: bearbeitete Fassung und Original (2.28.139)"));
