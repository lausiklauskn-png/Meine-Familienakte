// 2.28.125 (3) (Klaus 18.12. über HS5): Organizer in der Akte mit zweitem Ziel „Private Akte“ – Übergabe über den gemeinsamen Pro-Tresor ins
// Fach eingang-private-akte (gestellter Tresor, zählt die Sendungen). Nur im Organizer Bestätigtes geht hinaus, zuletzt der Index nur mit
// diesen Dateien; nichts kommt in den Eingang der Familienakte. Gegenproben: Tresor gesperrt → Grund je Datei, nichts gesendet; ohne Ziel →
// Weg der Familienakte (nichts an den Tresor). Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll, footer } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { windowStub } from "./_stubs.mjs";

const app = await startApp(); const browser = await launchBrowser();
async function seite(status) {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await ctx.addInitScript(`(() => { if (location.origin !== ${JSON.stringify(new URL(app.base).origin)}) return;` + capacitorStub + `
    window.__pa = { sends: [] };
    window.Capacitor.Plugins.FamilienakteTresor = {
      zustand: async () => (${JSON.stringify(status)} === 'offen' ? { status: 'offen', id: 'erfundener-tresor-pa', uebergaben: true } : { status: 'gesperrt' }),
      entsperren: async () => ({ status: 'offen', id: 'erfundener-tresor-pa' }), sperren: async () => {},
      uebergabeSenden: async (a) => { const bytes = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0)); const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((x) => x.toString(16).padStart(2, '0')).join('');
        if (window.__pa.indexWeg && /json/.test(a.mime)) throw Object.assign(new Error('Erfundener Ausfall'), { code: 'FA_ORDNER_NICHT_ERREICHBAR' });
        window.__pa.sends.push({ sha, size: bytes.length, transferId: a.transferId, ziel: a.ziel, name: a.name, mime: a.mime, bezug: a.bezug, documentId: a.documentId, text: /json/.test(a.mime) ? new TextDecoder().decode(bytes) : '' });
        return { vaultId: a.vaultId, entryId: 'e-' + sha.slice(0, 30), sha256: sha, size: bytes.length, stand: 'weitergegeben' }; },
      uebergabeStand: async () => ({ bestaetigt: false }), uebergabeEingang: async () => ({ items: [] }),
    }; })();`);
  await ctx.addInitScript(windowStub);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
  await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push(e.detail)); });
  return { ctx, page, fr };
}
const uebergeben = (fr, ziel) => fr.evaluate(async (ziel) => {
  const a = new File(["Erfundene Beitragsrechnung der Muster Versicherung AG, Beitrag 214,50 EUR."], "Beitrag 2026.txt", { type: "text/plain", lastModified: 1 });
  const b = new File(["Erfundener Werbebrief ohne Bedeutung."], "Werbung.txt", { type: "text/plain", lastModified: 1 });
  const e = (f, mehr) => ({ pfad: f.name, name: f.name, groesse: f.size, pruefstand: "frei", gruende: {}, ...mehr });
  const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-18T08:00:00.000Z", dateien: [
    e(a, { kategorie: "Versicherungen", schriftstueck: "Beitragsrechnung", absender: "Muster Versicherung AG", sicherheit: { kategorie: "von dir" }, betraege: [{ rolle: "beitrag", cent: 21450, haupt: true }] }),
    e(b, { kategorie: "Versicherungen", sicherheit: { kategorie: "bitte prüfen" } })] });
  const bereit = window.DO_RAHMEN.zielBereit ? await window.DO_RAHMEN.zielBereit(ziel || "private-akte") : null;
  const antwort = await window.DO_RAHMEN.uebergeben({ ordner: "A", index, dateien: [{ pfad: a.name, datei: a }, { pfad: b.name, datei: b }], fehlen: [], ...(ziel ? { ziel } : {}) });
  return { bereit, antwort, ziele: (window.DO_RAHMEN.ziele || []).map((z) => z.id) };
}, ziel);
const warten = async (page, f, ms = 20000) => { for (let t = 0; t < ms; t += 250) { if (await f()) return true; await page.waitForTimeout(250); } return false; };
try {
  await step("Ziel „Private Akte“: bestätigte Datei + Index (nur diese Datei) gehen ins Fach der Privaten Akte, Brief „an die Private Akte übergeben“, Unbestätigtes bleibt, nichts im Eingang", async () => {
    const { ctx, page, fr } = await seite("offen");
    const r = await uebergeben(fr, "private-akte");
    await warten(page, async () => (await fr.evaluate(() => window.__briefe.length)) >= 1 && (await page.evaluate(() => window.__pa.sends.length)) >= 2);
    const sends = await page.evaluate(() => window.__pa.sends); const briefe = await fr.evaluate(() => window.__briefe);
    const leiste = await page.locator("[data-organizer-meldung]").innerText().catch(() => "");
    // nichts im Eingang: der Eingang zeigt keine Zeile aus dieser Übergabe
    await page.locator("[data-organizer-zurueck]").click(); await footer(page, "Eingang"); await page.locator("[data-eingang-kopf]").waitFor(); await page.waitForTimeout(800);
    const eingang = await page.evaluate(() => [...document.querySelectorAll(".intake-queue-item")].filter((z) => /Beitrag 2026|Werbung/.test(z.textContent || "")).length);
    await ctx.close();
    const idx = sends[1] ? JSON.parse(sends[1].text) : null;
    const ok = r.ziele.join() === "familienakte,private-akte,private-brain" && r.bereit?.ok === true && r.antwort.ok === true
      && sends.length === 2 && sends.every((s) => s.ziel === "private-akte" && s.bezug === sends[0].bezug && /^organizer-/.test(s.bezug)) && sends[0].name === "Beitrag 2026.txt" && /^organizer:[0-9a-f]{32}$/.test(sends[0].documentId)
      && sends[1].name === "organizer-index.json" && idx.dateien.length === 1 && idx.dateien[0].pfad === "Beitrag 2026.txt" && idx.dateien[0].betraege[0].rolle === "beitrag"
      && briefe.length === 1 && briefe[0].stand === "abgelegt" && briefe[0].ziel === "private-akte" && /Private Akte/.test(briefe[0].text)
      && (r.antwort.je || []).some((j) => j.name === "Werbung.txt" && j.stand === "unbestaetigt") && /1 von 1 an die Private Akte übergeben/.test(leiste) && eingang === 0;
    return soll(ok, { r, sends: sends.map((s) => ({ ...s, text: s.text.slice(0, 80) })), briefe, leiste, eingang }) && `${sends.length} Sendungen (${sends.map((s) => s.name).join(", ")}) · Leiste „${leiste.slice(0, 70)}…“`;
  });
  // 2.28.134 (HS5 21.12.2026): drittes Ziel „Private Brain Pro“ – derselbe Weg, Fach eingang-private-brain (ziel „private-brain“)
  await step("Ziel „Private Brain Pro“: bestätigte Datei + Index (nur diese Datei) gehen mit ziel „private-brain“, Brief „an Private Brain Pro übergeben“, nichts im Eingang", async () => {
    const { ctx, page, fr } = await seite("offen");
    const r = await uebergeben(fr, "private-brain");
    await warten(page, async () => (await fr.evaluate(() => window.__briefe.length)) >= 1 && (await page.evaluate(() => window.__pa.sends.length)) >= 2);
    const sends = await page.evaluate(() => window.__pa.sends); const briefe = await fr.evaluate(() => window.__briefe);
    const leiste = await page.locator("[data-organizer-meldung]").innerText().catch(() => "");
    await page.locator("[data-organizer-zurueck]").click(); await footer(page, "Eingang"); await page.locator("[data-eingang-kopf]").waitFor(); await page.waitForTimeout(800);
    const eingang = await page.evaluate(() => [...document.querySelectorAll(".intake-queue-item")].filter((z) => /Beitrag 2026|Werbung/.test(z.textContent || "")).length);
    await ctx.close();
    const idx = sends[1] ? JSON.parse(sends[1].text) : null;
    const ok = r.ziele.includes("private-brain") && r.bereit?.ok === true && r.antwort.ok === true
      && sends.length === 2 && sends.every((s) => s.ziel === "private-brain" && s.bezug === sends[0].bezug) && sends[0].name === "Beitrag 2026.txt"
      && sends[1].name === "organizer-index.json" && idx.dateien.length === 1 && idx.dateien[0].pfad === "Beitrag 2026.txt"
      && briefe.length === 1 && briefe[0].stand === "abgelegt" && briefe[0].ziel === "private-brain" && /Private Brain Pro/.test(briefe[0].text)
      && /1 von 1 an Private Brain Pro übergeben/.test(leiste) && eingang === 0;
    return soll(ok, { r, sends: sends.map((s) => ({ ...s, text: s.text.slice(0, 80) })), briefe, leiste, eingang }) && `${sends.length} Sendungen an private-brain · Leiste „${leiste.slice(0, 70)}…“`;
  });
  await step("Gegenprobe Private Brain Pro bei gesperrtem Pro-Tresor: Grund je Datei, nichts gesendet", async () => {
    const { ctx, page, fr } = await seite("gesperrt");
    const r = await uebergeben(fr, "private-brain"); await page.waitForTimeout(500);
    const sends = await page.evaluate(() => window.__pa.sends); await ctx.close();
    return soll(r.bereit?.ok === false && /Private Brain Pro/.test(r.bereit.grund) && r.antwort.ok === false && r.antwort.je.every((j) => j.stand === "fehler" && /Pro-Tresor/.test(j.text)) && !sends.length, { r, sends }) && `„${r.bereit.grund.slice(0, 60)}…“`;
  });
  await step("Gegenprobe Pro-Tresor gesperrt: zielBereit nennt den Grund, jede Datei kommt mit Grund zurück, nichts gesendet", async () => {
    const { ctx, page, fr } = await seite("gesperrt");
    const r = await uebergeben(fr, "private-akte"); await page.waitForTimeout(500);
    const sends = await page.evaluate(() => window.__pa.sends); await ctx.close();
    return soll(r.bereit?.ok === false && /Pro-Tresor/.test(r.bereit.grund) && r.antwort.ok === false && (r.antwort.je || []).length === 2 && r.antwort.je.every((j) => j.stand === "fehler" && /Pro-Tresor/.test(j.text)) && !sends.length, { r, sends }) && `„${r.bereit.grund.slice(0, 60)}…“`;
  });
  await step("Gegenprobe ohne Ziel: Weg der Familienakte – nichts geht an den Pro-Tresor", async () => {
    const { ctx, page, fr } = await seite("offen");
    await uebergeben(fr, null); await page.waitForTimeout(1500);
    const sends = await page.evaluate(() => window.__pa.sends); await ctx.close();
    return soll(!sends.length, sends) && "0 Sendungen an die Private Akte";
  });
  // 2.28.142 (HS-WPP, Bitte von Private Brain Pro): im Index steht zu jeder Datei die Prüfsumme der wirklich gesendeten Bytes.
  // Die PDFs entstehen in einem Fenster ohne den Baustein „ohne Reste“ (wie von einer älteren Fassung): eine gelöschte Seite steckt noch darin.
  const { createHash } = await import("node:crypto"), alter = await (await browser.newContext()).newPage();
  await alter.setContent("<p>x</p>"); await alter.addScriptTag({ path: "dist/wfpdf/pdf-lib.min.js" });
  const pdf = async (wort) => {
    const b64 = await alter.evaluate(async (wort) => { const d = await window.PDFLib.PDFDocument.create(), a = d.addPage([300, 300]), b = d.addPage([300, 300]); a.drawText(wort, { x: 20, y: 250 }); b.drawText("GELOESCHT", { x: 20, y: 250 }); d.setCreator("Datei-Organizer · Stapel getrennt"); await d.flush(); d.removePage(1);
      const u = await d.save({ useObjectStreams: false }); return btoa(Array.from(u, (c) => String.fromCharCode(c)).join("")); }, wort);
    return { b64, sha: createHash("sha256").update(Buffer.from(b64, "base64")).digest("hex") };
  };
  const pdfGeben = (fr, pfad, p, absender, ziel) => fr.evaluate(async ({ pfad, p, absender, ziel }) => {
    const f = new File([Uint8Array.from(atob(p.b64), (c) => c.charCodeAt(0))], pfad.split("/").pop(), { type: "application/pdf", lastModified: 1 });
    const index = JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-24T08:00:00.000Z", dateien: [{ pfad, name: f.name, groesse: f.size, sha256: p.sha, pruefstand: "frei", gruende: {}, kategorie: "Wohnen", schriftstueck: "Rechnung", absender, sicherheit: { kategorie: "von dir" } }] });
    return window.DO_RAHMEN.uebergeben({ ordner: "A", index, dateien: [{ pfad, datei: f }], fehlen: [], ziel });
  }, { pfad, p, absender, ziel });
  await step("Zwei Dateien gleichen Namens, beim Senden bereinigt: im Index steht die Prüfsumme der gesendeten Bytes, die alte als bereinigtVon; erst scheitert der Index (Meldung sagt es), die nächste Übergabe reicht beide nach – neue Kennung, gleicher Bezug", async () => {
    const { ctx, page, fr } = await seite("offen"); const eins = await pdf("STROM"), zwei = await pdf("GAS");
    await page.evaluate(() => { window.__pa.indexWeg = true; });
    await pdfGeben(fr, "Stapel 1/Rechnung.pdf", eins, "Muster Strom", "private-brain");
    await warten(page, async () => /Sortierung/.test(await page.locator("[data-organizer-meldung]").innerText().catch(() => "")));
    const leiste = await page.locator("[data-organizer-meldung]").innerText();
    await page.evaluate(() => { window.__pa.indexWeg = false; });
    await pdfGeben(fr, "Stapel 2/Rechnung.pdf", zwei, "Muster Gas", "private-brain");
    await warten(page, async () => (await page.evaluate(() => window.__pa.sends.length)) >= 3);
    await uebergeben(fr, "private-brain"); await warten(page, async () => (await page.evaluate(() => window.__pa.sends.length)) >= 5);
    const s = await page.evaluate(() => window.__pa.sends), briefe = await fr.evaluate(() => window.__briefe); await ctx.close();
    const idx = JSON.parse(s[2].text), von = (a) => idx.dateien.find((d) => d.absender === a), danach = JSON.parse(s[4].text);
    const ok = /^1 von 1 an Private Brain Pro übergeben/.test(leiste) && /Die Sortierung ging nicht mit/.test(leiste) && s.length === 5
      && s[0].sha !== eins.sha && s[1].sha !== zwei.sha && idx.dateien.length === 2 && von("Muster Strom")?.sha256 === s[0].sha && von("Muster Gas")?.sha256 === s[1].sha
      && von("Muster Strom").groesse === s[0].size && von("Muster Strom").bereinigtVon === eins.sha && von("Muster Gas").bereinigtVon === zwei.sha
      && s[0].bezug === s[1].bezug && s[1].bezug === s[2].bezug && new Set(s.map((x) => x.transferId)).size === 5 && s[2].documentId !== s[4].documentId
      && danach.dateien.length === 1 && s[3].bezug !== s[0].bezug && briefe.length === 3 && briefe.every((b) => b.stand === "abgelegt");
    return soll(ok, { leiste, s: s.map((x) => ({ ...x, text: x.text.slice(0, 700) })), eins: eins.sha, zwei: zwei.sha, briefe }) && `„${leiste.slice(0, 150)}“ · Index danach mit 2 Einträgen, der übernächste wieder nur mit 1`;
  });
  await step("Gegenprobe bis 2.28.141 (__indexSummeAlt): Datei aus einem Unterordner – ihr Eintrag fehlt im Index", async () => {
    const { ctx, page, fr } = await seite("offen"); await page.evaluate(() => { window.__indexSummeAlt = true; });
    await pdfGeben(fr, "Stapel 1/Rechnung.pdf", await pdf("STROM"), "Muster Strom", "private-akte"); await page.waitForTimeout(3000);
    const s = await page.evaluate(() => window.__pa.sends); await ctx.close();
    return soll(s.length === 1 && s[0].name === "Rechnung.pdf", s.map((x) => x.name)) && "nur die Datei, ohne Angaben";
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer-Ziel Private Akte (2.28.125)"));
