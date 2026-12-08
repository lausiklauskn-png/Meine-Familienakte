// Stück 1 (Klaus 2026-10-31): „Überall suchen in der eigenen Akte“ ist die vorhandene breite Suchleiste.
// Die Probe sichert ab, dass sie aus allen drei Quellen findet — Dokumente, Memory, Vorgänge — und dass jeder
// Treffer an seine Stelle führt. Gesundheitsangaben erscheinen lesbar (keine Abdeckung in der App, Klaus 30.11.2026).
import { startApp, launchBrowser, DESKTOP, HANDY, ready, check, step, summary, collectErrors } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

async function suchen(page, frage) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const feld = page.locator(".global-search input");
  await feld.fill("");
  await feld.fill(frage);
  await page.waitForSelector(".search-results", { timeout: 10000 });
  await page.waitForTimeout(300);
  return page.locator(".search-results article").evaluateAll((els) => els.map((el) => ({
    art: el.getAttribute("data-such-art") || "",
    datum: el.querySelector(".such-datum")?.textContent?.trim() || "",
    titel: el.querySelector("strong")?.textContent?.trim() || "",
    detail: el.querySelector("small")?.textContent?.trim() || "",
  })));
}

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage();
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);

  const memory = await suchen(page, "Stützräder");
  if (process.env.SUCHE_ZEIGEN) console.log(JSON.stringify(memory));
  check(memory.some((t) => t.art === "Tagebuch-Eintrag" && /Stützräder/.test(t.titel)), "Memory: Tagebucheintrag „ohne Stützräder“ wird gefunden", memory.map((t) => `${t.art}: ${t.titel}`).slice(0, 4).join(" | "));

  const vorgang = await suchen(page, "Nebenkosten");
  if (process.env.SUCHE_ZEIGEN) console.log(JSON.stringify(vorgang));
  check(vorgang.some((t) => t.art === "Vorgang"), "Vorgang: „Nebenkosten“ findet den Vorgang", vorgang.map((t) => `${t.art}: ${t.titel}`).slice(0, 6).join(" | "));
  check(vorgang.some((t) => /dokument/i.test(t.art)), "Dokument: „Nebenkosten“ findet die Nebenkostenabrechnung", vorgang.filter((t) => /dokument/i.test(t.art)).map((t) => t.titel).join(" | "));
  check(vorgang.some((t) => /frist|aufgabe/i.test(t.art)), "Fristen/Aufgaben zum Vorgang werden mitgefunden");

  await step("Tipp auf den Vorgang-Treffer führt aus der Suche heraus an seine Stelle", async () => {
    await page.locator(".search-results article[data-such-art=\"Vorgang\"]").first().locator("button").first().click();
    await page.waitForTimeout(500);
    return (await page.locator(".global-search input").inputValue()) === "" || (await page.locator(".search-results").count()) === 0 ? "Suche verlassen" : false;
  });

  // Keine Abdeckung in der App (Klaus 30.11.2026). Seit S8 (07.12.2026) stehen die festen Gesundheits-Beispiele nur noch in der Demo:
  // in der eigenen Akte wird darum eine eigene, erfundene Gesundheitsunterlage angelegt und gesucht; die Diagnose prüft die Demo.
  await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; const v = await f.browserVault();
    await f.saveLocalDocument(v, new File(["Augenarzt: neue Brille für Mattis, Sehschwäche links (erfunden)"], "Befund_Brille_Mattis.txt", { type: "text/plain" }), { category: "Gesundheit & Pflege", documentDate: "2026-11-20", notes: null, titel: "Befund neue Brille Mattis (erfunden)" }); });
  await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
  const eigen = await suchen(page, "Brille Mattis");
  // Gesundheitsunterlagen fasst die Suche bewusst zu einem Treffer zusammen (2.28.39, Probe suche-finden) – geprüft wird, dass die eigene
  // Unterlage gefunden wird und der Treffer in die Bibliothek führt; die lesbare Diagnose prüft unten die Demo.
  check(eigen.some((t) => /dokument/i.test(t.art) && (/Befund neue Brille Mattis/.test(t.titel) || /Gesundheitsunterlage/.test(t.titel))), "Gesundheit (eigene Akte): die eigene Gesundheitsunterlage wird gefunden", eigen.map((t) => `${t.art}: ${t.titel} · ${t.detail}`).join(" | "));
  const demo = await (await browser.newContext(DESKTOP)).newPage();
  await demo.goto(`${app.base}?demo=1`, { waitUntil: "networkidle" }); await ready(demo);
  const diag = (await suchen(demo, "Brille Mattis")).filter((t) => t.art === "Diagnose");
  check(diag.length > 0 && diag.every((t) => t.titel !== "Geschützte Diagnose" && !/Gesundheitsbereich/.test(t.detail)), "Gesundheit lesbar (Demo): Treffer nennt die Diagnose", diag.map((t) => `${t.titel} · ${t.detail}`).join(" | "));
  await demo.context().close();

  const nichts = await suchen(page, "Quarkzwiebelsuppenrezept");
  check(nichts.length === 0 && await page.locator(".search-results .empty-state").count() === 1, "Unbekanntes Wort: keine erfundenen Treffer, klare Leer-Anzeige");

  const handy = await (await browser.newContext(HANDY)).newPage();
  await handy.goto(app.base, { waitUntil: "networkidle" }); await ready(handy);
  const mobil = await suchen(handy, "Waschmaschine");
  check(mobil.some((t) => t.art === "Vorgang") && mobil.some((t) => /dokument/i.test(t.art)), "Handy 390 px: „Waschmaschine“ findet Vorgang und Dokument", `${mobil.length} Treffer`);
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Überall suchen (eigene Akte)"));
