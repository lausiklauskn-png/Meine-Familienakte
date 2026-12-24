// 2.28.144 „Testaufzeichnung“ (Klaus: „ein Player, der alle meine Klicks aufzeichnet“): ab Werk aus, Start per Tipp, roter Punkt, Neustart, „Hier hänge ich“,
// Ansehen/Teilen/Löschen. Kernfrage: erfundene Namen, Titel, Beträge, Dateinamen und ein Passwort dürfen NIRGENDS stehen – weder im Bericht noch im
// Speicher. Gegenprobe: ohne Freigabeliste (Beschriftung roh) stünden sie darin. Handy 360 und 1280. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, footer, step, soll, summary, fail, collectErrors } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { mkdirSync } from "node:fs";

const app = await startApp(), browser = await launchBrowser(), FOTOS = process.env.FOTOS; if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const GEHEIM = ["Wunderlich", "Hildegard", "Lindenweg", "417,35", "Geheimwort-4711", "Kontoauszug_Wunderlich.pdf", "Scheidung"];
const HANDY = { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true };
const roh = (p) => p.evaluate(() => localStorage.getItem("familienakte-testaufzeichnung-v1") || "");
const eintraege = async (p) => { await p.waitForTimeout(450); return JSON.parse(await roh(p) || '{"eintraege":[]}').eintraege; };
const punkt = (p) => p.locator("[data-testaufzeichnung-punkt]");
const oeffnen = async (p) => { await footer(p, "Einstellungen"); const a = p.locator('details[data-einst="testaufzeichnung"]'); await a.scrollIntoViewIfNeeded(); if (!await p.locator("[data-testaufzeichnung]").first().isVisible()) await a.locator("summary").first().click(); await p.locator("[data-testaufzeichnung]").first().waitFor(); };
try {
  for (const [bn, format] of [["1280", DESKTOP], ["360", HANDY]]) {
    const ctx = await browser.newContext({ ...format, serviceWorkers: "block" }), p = await ctx.newPage(); p.setDefaultTimeout(20000); const errors = collectErrors(p);
    const bereit = async () => { await p.waitForSelector('.site-header[data-demo-bereit="ja"]', { state: "attached", timeout: 60000 }); await p.waitForTimeout(500); };
    await p.goto(app.base, { waitUntil: "networkidle" }); await bereit(); // leere Akte, wie beim ersten Start auf einem neuen Gerät
    await step(`${bn}: ab Werk aus – kein Punkt, nichts gespeichert; auf der leeren Startseite steht klein „Test aufzeichnen“`, async () => {
      const klein = await p.locator("[data-test-start-klein]").count(); await p.locator(".site-brand").first().click(); return soll(klein === 1 && !await punkt(p).count() && !await roh(p), { klein, roh: await roh(p) });
    });
    await step(`${bn}: Tipp startet; roter Punkt mit „Hier hänge ich“ und „Anhalten“ auf jeder Seite, ganz im Bild, verdeckt den ✦ nicht`, async () => {
      await p.locator("[data-test-start-klein]").click(); await punkt(p).waitFor(); const m = await p.evaluate(() => { const r = document.querySelector("[data-testaufzeichnung-punkt]").getBoundingClientRect(), k = document.querySelector(".ki-fab")?.getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, h: r.height, breit: innerWidth, hoch: innerHeight, frei: !k || r.right <= k.left || r.top >= k.bottom || r.bottom <= k.top }; });
      if (FOTOS) await p.screenshot({ path: `${FOTOS}/testaufzeichnung-punkt-${bn}.png` }); await footer(p, "Eingang"); return soll(await punkt(p).isVisible() && m.l >= 0 && m.r <= m.breit && m.b <= m.hoch && m.h <= 44 && m.frei && !await p.locator("[data-test-start-klein]").count(), m);
    });
    // Erfundene Inhalte hinein – im laufenden Betrieb, wie ein Mensch es sähe.
    await vaultFixture(p); await p.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault();
      await f.saveLocalDocument(h, new File(["Erfundene Scheidung Wunderlich, 417,35 EUR"], "Kontoauszug_Wunderlich.pdf", { type: "application/pdf" }), { category: "Finanzen & Konten", documentDate: "2026-11-03", notes: null, titel: "Scheidung Hildegard Wunderlich 417,35 EUR" });
      await f.createLocalFamilyRecord(h, { recordType: "person", data: { firstName: "Hildegard", lastName: "Wunderlich", address: "Lindenweg 7" }, status: "aktiv", source: "Probe", notes: null }); });
    await p.reload({ waitUntil: "networkidle" }); await bereit();
    await step(`${bn}: übersteht den Neustart – läuft weiter und sagt es`, async () => { await punkt(p).waitFor(); const e = await eintraege(p); return soll(e.some((x) => x.art === "neustart") && e.some((x) => x.art === "tipp" || x.art === "seite"), e.slice(-4)); });
    await step(`${bn}: Bibliothek mit erfundenem Titel, Suche mit Namen, Passwort getippt, Person angetippt → Knopf und Feld stehen da, der Inhalt nirgends`, async () => {
      await footer(p, "Dokumentenbibliothek"); const zeile = p.getByText(/Scheidung Hildegard/).first(); await zeile.waitFor(); await zeile.click(); await p.waitForTimeout(400); await p.keyboard.press("Escape");
      await footer(p, "Dokumentenbibliothek"); const s = p.locator("#bibliothek-suche"); await s.fill("Hildegard Wunderlich"); await s.press("Tab"); await p.waitForTimeout(500); await p.locator("[data-bibliothek-auge]").first().click();
      await p.evaluate(() => { const i = document.createElement("input"); i.type = "password"; i.id = "erfunden-pw"; i.setAttribute("aria-label", "Geheimwort-4711 von Hildegard"); i.style.cssText = "position:fixed;top:120px;left:40px;z-index:2000"; document.body.append(i); }); await p.locator("#erfunden-pw").click(); await p.locator("#erfunden-pw").fill("Geheimwort-4711"); await p.locator("#erfunden-pw").press("Tab"); await p.evaluate(() => document.querySelector("#erfunden-pw").remove());
      await footer(p, "Personen").catch(() => undefined); await p.getByText(/Hildegard/).first().click({ timeout: 5000 }).catch(() => undefined);
      const e = await eintraege(p), alles = await roh(p), funde = GEHEIM.filter((g) => alles.includes(g)); return soll(!funde.length && e.filter((x) => x.art === "tipp").length >= 3 && e.some((x) => x.art === "feld") && e.some((x) => x.art === "seite" && /bibliothek/i.test(x.k)) && e.some((x) => /\(Inhalt\)/.test(x.k || "")), { funde, e: e.slice(-14) });
    });
    await step(`${bn}: Tipp ins Leere, mehrfach auf dasselbe, Pause über 5 s, Zurück, blockierte Seite, Android-Fenster abgebrochen`, async () => {
      await footer(p, "Hilfe"); await p.waitForTimeout(700); const leer = await p.evaluate(() => { for (let y = 60; y < innerHeight - 90; y += 6) for (let x = 2; x < innerWidth - 2; x += 40) { const e = document.elementFromPoint(x, y); if (e && !e.closest("button, a, summary, label, input, select, textarea, [role=button], [data-testaufzeichnung-punkt], nav")) return { x, y }; } return null; });
      await p.mouse.click(leer.x, leer.y); const k = p.locator(".site-brand").first(); await k.click(); await k.click(); await k.click(); await p.goBack().catch(() => undefined); await p.waitForTimeout(600);
      await p.evaluate(() => { const t = performance.now(); while (performance.now() - t < 1500) { /* erfundene Blockade */ } }); await p.evaluate(() => { window.dispatchEvent(new CustomEvent("familienakte:android-schritt", { detail: { name: "Tresor einrichten", ausgang: "fehler", fehler: "FA_TRESOR_ABGEBROCHEN", ms: 3200 } })); window.dispatchEvent(new CustomEvent("familienakte:android-schritt", { detail: { name: "Tresor einrichten", ausgang: "fehler", fehler: "Ordner Wunderlich fehlt", ms: 10 } })); });
      await p.waitForTimeout(5300); await p.mouse.click(leer.x, leer.y); const e = await eintraege(p), art = (a) => e.filter((x) => x.art === a);
      return soll(art("leer").length >= 1 && art("mehrfach").some((x) => x.n >= 3) && art("zurueck").length >= 1 && art("haengt").some((x) => x.ms > 900) && art("pause").some((x) => x.ms > 5000) && art("android").some((x) => x.k === "Tresor einrichten: abgebrochen") && art("android").some((x) => x.k === "Tresor einrichten: Fehler") && !(await roh(p)).includes("Wunderlich"), { android: art("android").map((x) => x.k), fehlt: Object.fromEntries(["leer", "mehrfach", "zurueck", "haengt", "pause", "android"].map((a) => [a, JSON.stringify(art(a).slice(-2)).slice(0, 160)])) });
    });
    await step(`${bn}: „Hier hänge ich“ mit einem Satz, „Anhalten“ → Punkt weg; danach wird nichts mehr aufgezeichnet`, async () => {
      await p.locator("[data-test-haenge]").click(); await p.locator(".page-dialog textarea").fill("Ich finde den Knopf nicht"); await p.locator(".page-dialog").getByRole("button", { name: "Übernehmen" }).click(); await p.locator("[data-test-punkt-anhalten]").click(); await punkt(p).waitFor({ state: "detached" });
      const vor = await eintraege(p); await p.locator(".site-brand").first().click(); await footer(p, "Eingang"); const nach = await eintraege(p); return soll(vor.some((x) => x.art === "haenge-ich" && x.k === "Ich finde den Knopf nicht") && vor.at(-1).art === "ende" && vor.length === nach.length, { vor: vor.slice(-3), nach: nach.length });
    });
    await step(`${bn}: Einstellungen › Testaufzeichnung: „Ansehen“ zeigt die Liste, „Teilen“ gibt EINE Textdatei ohne erfundene Inhalte, „Löschen“ entfernt sie`, async () => {
      await oeffnen(p); await p.locator("[data-test-ansehen]").first().click(); const t = await p.locator("[data-test-text]").first().innerText(); if (FOTOS) await p.screenshot({ path: `${FOTOS}/testaufzeichnung-ansehen-${bn}.png` });
      await p.evaluate(() => { window.__dateien = []; navigator.canShare = () => true; navigator.share = async (d) => { window.__dateien.push(...d.files); }; }); const laden = p.waitForEvent("download", { timeout: 4000 }).catch(() => null); await p.locator("[data-test-teilen]").first().click(); const d = await laden; await p.waitForTimeout(400);
      const datei = d ? await (await import("node:fs/promises")).readFile(await d.path(), "utf8") : await p.evaluate(async () => window.__dateien.length === 1 ? window.__dateien[0].text() : `(${window.__dateien.length} Dateien)`);
      const funde = GEHEIM.filter((g) => t.includes(g) || datei.includes(g)); await p.locator("[data-test-loeschen]").first().click(); await p.locator(".page-dialog").getByRole("button", { name: "Ja, fortfahren" }).click(); await p.waitForTimeout(200);
      return soll(!funde.length && /HIER HÄNGE ICH: Ich finde den Knopf nicht/.test(t) && /Tipp auf/.test(t) && datei.trim() === t.trim() && !await roh(p), { funde, t: t.slice(0, 400), datei: datei.slice(0, 200) });
    });
    if (bn === "1280") await step("Gegenprobe: dieselben Tipps mit roher Beschriftung statt Freigabeliste → Titel und Name stünden in der Aufzeichnung", async () => {
      await footer(p, "Dokumentenbibliothek"); const r = await p.evaluate(() => [...document.querySelectorAll("button, a")].map((b) => b.getAttribute("aria-label") || b.title || b.textContent || "").join("\n")); return soll(GEHEIM.some((g) => r.includes(g)), r.slice(0, 200));
    });
    await step(`${bn}: keine Seitenfehler`, async () => soll(!errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, errors));
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.stack || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Testaufzeichnung (2.28.144)"));
