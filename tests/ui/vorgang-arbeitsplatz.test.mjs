// Bausitzung G (Klaus 08.12.2026, Punkte 1 und 4) in der Demo (erfundene Beispielfamilie): Vorgang als eigener Arbeitsplatz.
// Auge in der Liste · Tipp öffnet nur diesen Vorgang (keine Listen daneben) · Werkzeuge oben · Weitergeben als ZIP (sprechende Namen, Abgewähltes
// fehlt) und als ein PDF · Frist/Aufgabe gleich am Vorgang · Erledigt mit Rückgängig · Ausfüllen-Wahl nur PDFs · Zusammen ansehen · Zusammenführen
// mit Rückfrage und Papierkorb (Zurückholen). Je Punkt eine Gegenprobe.
import { readFile } from "node:fs/promises";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors, menuEintrag, vorgangLeiste } from "./_harness.mjs";

const zipNamen = (buf) => { const n = []; for (let i = 0; i + 30 < buf.length; i++) if (buf.readUInt32LE(i) === 0x02014b50) { const l = buf.readUInt16LE(i + 28); n.push(buf.subarray(i + 46, i + 46 + l).toString("utf8")); } return n; };
const app = await startApp(); const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, viewport: { width: 1000, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  await page.goto(`${app.base}?demo=1`, { waitUntil: "networkidle" }); await ready(page);
  const vorgaenge = async () => { await menuEintrag(page, "Vorgänge"); await page.locator("#cockpit-cases").waitFor(); };
  await vorgaenge();
  const zeile = page.locator("[data-vorgang-zeile]").filter({ hasText: "Waschmaschine" }).first();
  const id = await zeile.getAttribute("data-vorgang-zeile");

  await step("Auge an der Zeile klappt schlank auf (Absender, Zeichen, nächste Frist, Zahl Unterlagen/Mails), zweiter Tipp klappt zu", async () => {
    const vorher = await page.locator("[data-vorgang-auge-inhalt]").count();
    await zeile.locator("[data-vorgang-auge]").click();
    const inhalt = await page.locator(`[data-vorgang-auge-inhalt="${id}"]`).innerText();
    const zeilen = await page.locator(`[data-vorgang-auge-inhalt="${id}"] small`).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    await zeile.locator("[data-vorgang-auge]").click();
    const danach = await page.locator("[data-vorgang-auge-inhalt]").count();
    return soll(vorher === 0 && /Absender:/.test(inhalt) && /Nächste Frist:/.test(inhalt) && /\d+ Unterlagen? · \d+ Mails?/.test(inhalt) && /zuletzt \d/.test(inhalt) && !/Status: aktiv/.test(inhalt) /* 2.28.152: „aktiv“ sagte nichts */ && zeilen.length === 5 && Math.max(...zeilen) < 26 && danach === 0, { vorher, inhalt, zeilen, danach });
  });

  await step("Tipp öffnet den Arbeitsplatz: nur dieser Vorgang, Werkzeuge oben; Gegenprobe Zurück zeigt die Listen wieder", async () => {
    await zeile.locator("[data-cockpit-eintrag]").click(); await page.locator("#cockpit-dossier").waitFor();
    const r = { listen: await page.locator("#cockpit-cases, #cockpit-objects, [data-cockpit-rueckfragen], [data-vorgaenge-zaehler], #context-review").count(),
      werkzeuge: await page.locator("[data-vorgang-werkzeuge] [data-vorgang-werkzeug]").evaluateAll((els) => els.map((e) => e.getAttribute("data-vorgang-werkzeug"))) };
    await page.locator("#cockpit-dossier button", { hasText: "Zurück" }).first().click(); await page.locator("#cockpit-cases").waitFor();
    const zurueck = await page.locator("#cockpit-cases").count();
    await zeile.locator("[data-cockpit-eintrag]").click(); await page.locator("#cockpit-dossier").waitFor();
    return soll(r.listen === 0 && ["weitergeben", "unterlage", "ausfuellen", "termin", "tagebuch", "erledigt"].every((w) => r.werkzeuge.includes(w)) && zurueck === 1, { ...r, zurueck });
  });

  let anzahl = 0;
  await step("Weitergeben als ZIP: Deckblatt + Einzeldateien mit sprechendem Namen; abgewählte Unterlage fehlt (Gegenprobe)", async () => {
    await page.locator('[data-vorgang-werkzeug="weitergeben"]').click(); await page.locator("[data-vorgang-weitergeben]").waitFor();
    const zeilen = page.locator("[data-vorgang-weitergeben-zeile]"); anzahl = await zeilen.count();
    const ersterTitel = (await zeilen.first().locator("strong").innerText()).trim();
    await zeilen.first().locator("input").uncheck();
    const stand = await page.locator("[data-vorgang-weitergeben]").innerText();
    await page.locator('[data-vorgang-format="zip"]').click();
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.locator('[data-vorgang-weg="speichern"]').click()]);
    const namen = zipNamen(Buffer.from(await readFile(await dl.path())));
    const r = { datei: dl.suggestedFilename(), namen, anzahl, ersterTitel };
    const ohneErste = !namen.some((n) => n.startsWith("01_") && n.includes(ersterTitel.slice(0, 8).replace(/\s+/g, "_")));
    return soll(anzahl >= 2 && new RegExp(`${anzahl - 1} von ${anzahl} gewählt`).test(stand) && /^Vorgang_.*\.zip$/.test(r.datei) && namen[0] === "00_Deckblatt.pdf" && namen.length === anzahl && namen.slice(1).every((n) => /^\d\d_(\d{4}-\d{2}-\d{2}|ohne_Datum)_[^ /]+\.[a-z0-9]+$/.test(n)) && ohneErste, r);
  });
  await step("Weitergeben als ein PDF: Deckblatt und Unterlagen in einer Datei; Gegenprobe alles abgewählt → nur Deckblatt, viel kleiner", async () => {
    await page.locator("[data-vorgang-weitergeben-alle]").check();
    await page.locator('[data-vorgang-format="pdf"]').click();
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), page.locator('[data-vorgang-weg="speichern"]').click()]);
    const voll = await readFile(await dl.path());
    await page.locator("[data-vorgang-weitergeben-alle]").uncheck();
    const [dl2] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.locator('[data-vorgang-weg="speichern"]').click()]);
    const leer = await readFile(await dl2.path());
    const meldung = await page.locator(".notice, [role=status]").allInnerTexts().catch(() => []);
    await page.locator("[data-vorgang-weitergeben-zu]").click();
    return soll(/\.pdf$/.test(dl.suggestedFilename()) && voll.subarray(0, 5).toString() === "%PDF-" && leer.subarray(0, 5).toString() === "%PDF-" && voll.length > leer.length * 2, { voll: voll.length, leer: leer.length, meldung: meldung.slice(0, 2) });
  });

  await step("Frist/Aufgabe: Fenster legt die Frist an und sie steht gleich unter „Dazu gehört“ (Gegenprobe: vorher nicht da)", async () => {
    const titel = "Probe Frist Arbeitsplatz";
    const vorher = await page.locator("[data-dossier-zeilen]").innerText();
    await page.locator('[data-vorgang-werkzeug="termin"]').click(); await page.locator("[data-vorgang-termin]").waitFor();
    await page.locator("[data-vorgang-termin-name]").fill(titel);
    await page.locator("[data-vorgang-termin-tag]").fill("2027-01-15");
    await page.locator("[data-vorgang-termin-speichern]").click();
    await page.locator("[data-vorgang-termin]").waitFor({ state: "detached" });
    await page.waitForTimeout(600);
    const danach = await page.locator("[data-dossier-zeilen]").innerText();
    return soll(!vorher.includes(titel) && danach.includes(titel), { vorher: vorher.slice(0, 200), danach: danach.slice(0, 300) });
  });

  await step("Ausfüllen: Wahl zeigt nur die PDFs des Vorgangs mit „Ausfüllen“ und „Workflow PDF“", async () => {
    await page.locator('[data-vorgang-werkzeug="ausfuellen"]').click(); await page.locator("[data-vorgang-ausfuellen]").waitFor();
    const n = await page.locator("[data-vorgang-ausfuellen-zeile]").count();
    const knoepfe = await page.locator("[data-vorgang-ausfuellen-felder], [data-vorgang-ausfuellen-wfpdf]").count();
    await page.locator("[data-vorgang-ausfuellen] .icon-button").click();
    return soll(n >= 1 && n <= anzahl && knoepfe === n * 2, { n, anzahl, knoepfe });
  });

  await step("Erledigt mit Rückgängig: Meldung, Knopf wird „Wieder öffnen“; Rückgängig stellt den Vorgang wieder offen", async () => {
    await page.locator('[data-vorgang-werkzeug="erledigt"]').click(); await page.locator("[data-erledigt-meldung]").waitFor();
    const nach = await page.locator('[data-vorgang-werkzeug="erledigt"]').innerText();
    await page.locator("[data-erledigt-rueckgaengig]").click(); await page.waitForTimeout(800);
    const zurueck = await page.locator('[data-vorgang-werkzeug="erledigt"]').innerText();
    return soll(/Wieder öffnen/.test(nach) && /^\s*Erledigt/.test(zurueck), { nach, zurueck });
  });

  await vorgaenge();
  const faelle = await page.locator("[data-vorgang-zeile]").count();
  await step("Zusammen ansehen: zwei Haken → gemeinsame Zeitleiste mit Kennzeichen A/B; Gegenprobe ein Haken → keine Auswahl-Leiste", async () => {
    const haken = page.locator("[data-vorgang-haken]");
    await haken.nth(0).check(); const eins = await page.locator("[data-vorgang-auswahl]").count();
    await haken.nth(1).check();
    await vorgangLeiste(page, "data-vorgang-zusammen-ansehen"); await page.locator("[data-vorgaenge-zusammen]").waitFor();
    const legende = await page.locator("[data-vorgaenge-zusammen-link]").allInnerTexts();
    const zeichen = await page.locator("[data-vorgaenge-zusammen-eintrag] .vg-zeichen").allInnerTexts();
    return soll(eins === 0 && faelle >= 2 && legende.length === 2 && /^A/.test(legende[0]) && /^B/.test(legende[1]) && zeichen.includes("A") && zeichen.includes("B"), { eins, legende, zeichen: [...new Set(zeichen)] });
  });
  await step("Zusammenführen mit Rückfrage: Abbrechen ändert nichts (Gegenprobe); Ja → ein Vorgang weniger, alter im Papierkorb; Wiederherstellen holt ihn zurück", async () => {
    await vorgangLeiste(page, "data-vorgang-zusammenfuehren"); await page.locator("[data-vorgang-ziel]").waitFor();
    await page.locator("[data-vorgang-zusammenfuehren-los]").click();
    await page.locator(".page-dialog").waitFor(); await page.locator(".page-dialog button", { hasText: "Abbrechen" }).click();
    const nachAbbruch = await page.locator("[data-vorgang-zeile]").count();
    await page.locator("[data-vorgang-zusammenfuehren-los]").click();
    await page.locator(".page-dialog").waitFor(); await page.locator(".page-dialog button", { hasText: "Ja, fortfahren" }).click();
    await page.locator("#cockpit-dossier").waitFor();
    await vorgaenge(); await page.waitForTimeout(500);
    const nachher = await page.locator("[data-vorgang-zeile]").count();
    const korb = page.locator("[data-papierkorb]"); await korb.locator("summary").click();
    const eintrag = await korb.locator("[data-papierkorb-eintrag]").first().innerText();
    await korb.locator("[data-papierkorb-zurueck]").first().click(); await page.waitForTimeout(1000);
    const wieder = await page.locator("[data-vorgang-zeile]").count();
    return soll(nachAbbruch === faelle && nachher === faelle - 1 && /Vorgang/.test(eintrag) && wieder === faelle, { faelle, nachAbbruch, nachher, eintrag, wieder });
  });

  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors.slice(0, 3)));
  await ctx.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Vorgang als Arbeitsplatz (Bausitzung G)"));
