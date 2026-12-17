// B10 (HS2 10.12.2026): mehrere Unterlagen mit KI einordnen – Eingang und Bibliothek, derselbe Weg wie „✦ Mit KI bearbeiten“ im
// Stapel (P3). Claude gestellt (tests/ui/_claude.mjs), alle Briefe und Namen erfunden. Geprüft: der Knopf ist nie still (ohne Text,
// ohne Schlüssel → Grund steht da, Kopier-Weg), hinaus geht nur Pseudonymisiertes, EIN benannter Balken, Frist nie vorausgewählt,
// nichts ohne Haken und „Übernehmen“. Gegenprobe: Abbrechen ändert nichts.
import { startApp, launchBrowser, ready, footer, step, summary, collectErrors, fail, soll, internetAn } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { anthropicStellen, antwort, text, SCHLUESSEL } from "./_claude.mjs";
import { bibliothekSuchen } from "./_bibliothek.mjs";

const PERSON = "Hiltrud Beispielfrau";
const BRIEFE = [
  ["Brief Wasser.txt", `Stadtwerke Musterhausen\nKundin ${PERSON}, Lindenweg 4, 12345 Musterhausen\nRechnung Wasser 2026\nBitte zahlen Sie 84,20 Euro bis zum 30.12.2026.`],
  ["Brief Kasse.txt", `Krankenkasse Musterhausen\nFrau ${PERSON}\nBescheid über Ihren Antrag vom 02.11.2026. Der Antrag wird bewilligt.`], // Runde 7 (d): „Frau“ machte den Brief nur zufällig zur Gesundheit
  ["Brief Verein.txt", `Turnverein Beispielstadt e. V.\nLiebe ${PERSON},\nder Jahresbeitrag 2027 wird am 15.01.2027 eingezogen.`],
];
// Die gestellte KI antwortet je Unterlage passend zum Inhalt (eine Unterlage je Anfrage).
const drehbuch = (gesehen) => async (body) => {
  const frage = body.messages[0].content; gesehen.push(frage);
  // Paket 119 (7): ein Auftrag je Stück (bis 12 Unterlagen) – je Block „### Tn“ eine Antwort
  const vorschlag = (block) => { const ist = (w) => block.includes(w);
    return ist("Wasser") ? { absender: "Stadtwerke Musterhausen", art: "Rechnung", datum: "2026-11-20", bereich: "Energie & Versorgung", frist: "2026-12-30", fristWas: "Wasser zahlen" }
      : ist("Antrag") ? { absender: "Musterkasse Gesundheit", art: "Bescheid", datum: "2026-11-05", bereich: "Gesundheit & Pflege", frist: null, fristWas: "" }
      : { absender: "Turnverein Beispielstadt", art: "Brief", datum: "2026-11-10", bereich: "Familie & persönliche Dokumente", frist: "2027-01-15", fristWas: "Beitrag" }; };
  await new Promise((r) => setTimeout(r, 200));
  return antwort([text(JSON.stringify([...frage.matchAll(/^### T(\d+)\n([\s\S]*?)(?=\n### T|(?![\s\S]))/gm)].map((m) => ({ nr: Number(m[1]), ...vorschlag(m[2]) }))))]);
};

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  await page.addInitScript(() => { window.open = () => null; });
  // 2.28.123: der Brief der „Krankenkasse Musterhausen“ liegt im Bereich Gesundheit – mit „Gesundheit verdeckt“ bliebe er hier
  // (geprüft in gesundheit-ki-123). Diese Probe prüft den Weg mit drei Briefen, darum Gesundheit frei.
  await page.addInitScript(() => { try { localStorage.setItem("familienakte-ki-gesundheit-v1", "frei"); } catch { /* ohne Speicher */ } });
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await internetAn(page); await vaultFixture(page);

  const alleWaehlen = async (name, n) => {
    const leiste = page.locator(`[data-auswahl-leiste="${name}"]`);
    if (Number(await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl")) !== n) await leiste.locator("[data-auswahl-alle]").click();
    await page.waitForFunction(([name, n]) => Number(document.querySelector(`[data-auswahl-leiste="${name}"] [data-auswahl-zahl]`)?.dataset.auswahlZahl) === n, [name, n]);
  };
  await step("Ohne Claude-Schlüssel: der Knopf ist nicht still – Kopier-Weg mit Grund", async () => {
    await footer(page, "Eingang");
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles(BRIEFE.map(([name, t]) => ({ name, mimeType: "text/plain", buffer: Buffer.from(t) })));
    await page.waitForFunction(() => [...document.querySelectorAll(".intake-queue-item")].filter((e) => /Brief (Wasser|Kasse|Verein)/.test(e.textContent) && e.querySelector("button.primary")?.disabled === false).length === 3, null, { timeout: 120000 });
    await alleWaehlen("Eingänge", 3);
    await page.locator('[data-auswahl-aktion="kimehr"]').click();
    const grund = page.locator("[data-ki-kopieren-grund]"); await grund.waitFor({ timeout: 20000 });
    const t = await grund.innerText();
    soll(/Schlüssel/.test(t), t);
    // 2.28.123 (Klaus: Rückfragen der KI „T4 …“ ließen sich keiner Datei zuordnen): „Kennungen (n)“ zeigt T1 = Name nur auf dem Gerät.
    const kenn = await page.locator("[data-ki-kennungen]").evaluate((d) => { d.open = true; return [...d.querySelectorAll("[data-ki-kennung]")].map((li) => li.textContent.replace(/\s+/g, " ").trim()); });
    const auftrag = await page.locator("[data-ki-kopier-auftrag]").inputValue();
    soll(kenn.length === 3 && kenn.every((k, i) => k.startsWith(`T${i + 1} `)) && ["Wasser", "Kasse", "Verein"].every((w) => kenn.some((k) => k.includes(w))) && !/Brief (Wasser|Kasse|Verein)/.test(auftrag), { kenn, auftrag: auftrag.slice(0, 200) });
    // Gegenprobe alter Stand: ohne die Liste sind „T1 … T3“ im Fenster nicht zuzuordnen
    await page.evaluate(() => { window.__kennungenAlt = true; });
    await page.locator("[data-ki-kopier-antwort]").fill(" "); await page.locator("[data-ki-kopier-antwort]").fill("");
    soll(!(await page.locator("[data-ki-kennungen]").count()), "Gegenprobe: Kennungen trotz alt sichtbar");
    await page.evaluate(() => { delete window.__kennungenAlt; });
    await page.locator("[data-ki-kopieren-zu]").click();
    soll(/nichts geändert/.test(await page.locator("[data-ki-mehrere-hinweis]").innerText()), "kein Hinweis nach dem Schließen des Kopier-Wegs");
    await page.locator("[data-ki-mehrere] .modal-actions button", { hasText: "Abbrechen" }).click();
    await page.locator("[data-ki-mehrere]").waitFor({ state: "detached" });
    return `${t.slice(0, 80)} · Kennungen T1–T3 mit Namen, nicht im Auftrag`;
  });

  // Schlüssel eintragen (erfunden) über ✦ › Direkt mit Claude – in Basic gilt er nur bis zum Neuladen.
  const schluesselEintragen = async () => {
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
    await page.locator("[data-ki-weg-knopf=claude]").click();
    await page.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await page.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    await page.locator("[data-ki-weg] button[aria-label='Fenster schließen']").click();
  };
  await schluesselEintragen();

  const lies = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const t = r.result.transaction("eingang"); const q = t.objectStore("eingang").getAll(); t.oncomplete = () => { r.result.close(); ok(q.result.filter((x) => /Brief (Wasser|Kasse|Verein)/.test(x.file?.name || "")).map((x) => ({ name: x.file.name, v: x.uebergabeVorschlag || null }))); }; }; }));
  await step("Eingang: 3 gewählt → ein benannter Balken, hinaus nur pseudonymisiert, Vorschläge mit Haken (Frist nie vorausgewählt)", async () => {
    const gesehen = []; buch.drehbuch = drehbuch(gesehen);
    await footer(page, "Eingang");
    await alleWaehlen("Eingänge", 3);
    await page.evaluate(() => { window.__balken = new Set(); new MutationObserver(() => { for (const b of document.querySelectorAll("[data-ki-mehrere-lauf]")) window.__balken.add(b.getAttribute("aria-label")); window.__zwei = window.__zwei || document.querySelectorAll("[data-ki-mehrere-lauf]").length > 1; }).observe(document.body, { subtree: true, childList: true, attributes: true }); });
    await page.locator('[data-auswahl-aktion="kimehr"]').click();
    await page.locator("[data-ki-mehrere-zeile]").nth(2).waitFor({ timeout: 30000 });
    const hinaus = gesehen.join("\n");
    const leck = ["Hiltrud", "Beispielfrau", "Lindenweg"].filter((w) => hinaus.includes(w));
    soll(gesehen.length === 1 && !leck.length, { anfragen: gesehen.length, leck, auszug: hinaus.slice(-500) });
    const balken = await page.evaluate(() => ({ namen: [...window.__balken], zwei: !!window.__zwei }));
    soll(balken.namen.includes("KI ordnet ein") && !balken.zwei, balken);
    await page.screenshot({ path: "docs/vorschau/ki-mehrere/eingang-1280.png" });
    const frist = await page.locator("[data-ki-mehrere-zeile] [data-feld=frist]").evaluateAll((l) => l.map((e) => e.checked));
    soll(frist.length === 2 && frist.every((x) => !x), frist);
    return `1 Anfrage (3 Unterlagen in einem Stück) ohne Namen/Adresse, Balken „${balken.namen.join(", ")}“, Fristen ${frist.length}× nicht vorausgewählt`;
  });
  await step("Gegenprobe: Abbrechen ändert nichts", async () => {
    const vorher = await lies();
    await page.locator("[data-ki-mehrere] .modal-actions button", { hasText: "Abbrechen" }).click();
    const nachher = await lies();
    return soll(JSON.stringify(vorher) === JSON.stringify(nachher) && !nachher.some((x) => x.v?.quelle === "große KI"), nachher) && "unverändert";
  });
  await step("Übernehmen: Bereich und Art als Vorschlag „von KI“ am Eingang, Frist nur im Hinweis wenn angehakt", async () => {
    const gesehen = []; buch.drehbuch = drehbuch(gesehen);
    await alleWaehlen("Eingänge", 3);
    await page.locator('[data-auswahl-aktion="kimehr"]').click();
    await page.locator("[data-ki-mehrere-zeile]").nth(2).waitFor({ timeout: 30000 });
    await page.locator("[data-ki-mehrere-zeile]", { hasText: "Wasser" }).locator("[data-feld=frist]").check();
    await page.locator("[data-ki-mehrere-uebernehmen]").click();
    await page.locator("[data-ki-mehrere-ergebnis]").waitFor();
    const w = await lies(), wasser = w.find((x) => x.name === "Brief Wasser.txt"), verein = w.find((x) => x.name === "Brief Verein.txt");
    soll(wasser?.v?.quelle === "große KI" && wasser.v.dokumentart === "Rechnung" && /Frist: 30\.12\.2026/.test(wasser.v.hinweis || ""), wasser);
    soll(verein?.v?.quelle === "große KI" && !/Frist/.test(verein.v.hinweis || ""), verein);
    await page.locator("[data-ki-mehrere] .modal-actions button", { hasText: "Schließen" }).click();
    return `Wasser: ${wasser.v.dokumentart} · ${wasser.v.hinweis}`;
  });

  await step("Bibliothek: Dokument ohne Text → Grund statt Stille; mit Text → Bereich, Titel und Frist übernommen", async () => {
    const ids = await page.evaluate(async (BRIEFE) => {
      const f = window.__vaultFixture, h = await f.browserVault();
      const a = await f.saveLocalDocument(h, new File([BRIEFE[0][1]], "20261209 1449.txt", { type: "text/plain" }), { category: "Sonstiges", documentDate: null, notes: null, titel: "20261209 1449", textAuszug: BRIEFE[0][1] });
      const b = await f.saveLocalDocument(h, new File(["x"], "Leer Probe.txt", { type: "text/plain" }), { category: "Sonstiges", documentDate: null, notes: null, titel: "Leer Probe", textAuszug: null });
      return [a.id, b.id];
    }, BRIEFE);
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await internetAn(page); await schluesselEintragen();
    // ohne Text
    await bibliothekSuchen(page, "Leer Probe");
    await alleWaehlen("Dokumente", 1);
    await page.locator('[data-auswahl-aktion="kimehr"]').click();
    const h = await page.locator("[data-ki-mehrere-hinweis]").innerText({ timeout: 15000 }).catch(async () => { throw new Error("kein Hinweis: " + JSON.stringify(await page.evaluate(() => ({ modal: document.querySelector("[data-ki-mehrere]")?.innerText?.slice(0, 300) || null, aktion: !!document.querySelector('[data-auswahl-aktion="kimehr"]'), zahl: document.querySelector('[data-auswahl-leiste="Dokumente"] [data-auswahl-zahl]')?.textContent })))); });
    soll(/gelesenen Text/.test(h), h);
    await page.locator("[data-ki-mehrere] .modal-actions button", { hasText: "Abbrechen" }).click();
    // mit Text
    const gesehen = []; buch.drehbuch = drehbuch(gesehen);
    await bibliothekSuchen(page, "20261209");
    await alleWaehlen("Dokumente", 1);
    await page.locator('[data-auswahl-aktion="kimehr"]').click();
    const z = page.locator("[data-ki-mehrere-zeile]").first(); await z.waitFor({ timeout: 30000 }).catch(async () => { throw new Error("keine Zeile: " + JSON.stringify(await page.evaluate(() => document.querySelector("[data-ki-mehrere]")?.innerText?.slice(0, 400) || null)) + ` · ${gesehen.length} Anfragen`); });
    soll(await z.locator("[data-feld=titel-an]").isChecked(), "nichtssagender Titel nicht vorausgewählt");
    await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300);
    const ueber = await page.evaluate(() => { const m = document.querySelector("[data-ki-mehrere]"); return { seite: document.documentElement.scrollWidth > innerWidth, fenster: m.scrollWidth > m.clientWidth + 1, rand: [...m.querySelectorAll("*")].some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }) }; });
    await page.screenshot({ path: "docs/vorschau/ki-mehrere/bibliothek-360.png" });
    soll(!ueber.seite && !ueber.fenster && !ueber.rand, ueber);
    await page.setViewportSize({ width: 1280, height: 900 });
    await z.locator("[data-feld=frist]").check();
    await page.locator("[data-ki-mehrere-uebernehmen]").click();
    const erg = await page.locator("[data-ki-mehrere-ergebnis]").innerText();
    const r = await page.evaluate(async (id) => { const f = window.__vaultFixture; const d = await f.readLocalVaultData(await f.browserVault()); const doc = d.documents.find((x) => x.id === id); const frist = d.records.find((x) => x.recordType === "deadline" && d.relations.some((rel) => rel.fromId === x.id && rel.toId === id)); return { titel: doc?.titel, kat: doc?.category, notes: doc?.notes, frist: frist?.data?.dueAt || null }; }, ids[0]);
    soll(/Stadtwerke Musterhausen/.test(r.titel || "") && r.frist === "2026-12-30" && /Bereich|Titel/.test(erg), { r, erg });
    return `${erg} · Titel „${r.titel}“, Frist ${r.frist}`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")) && "keine"; });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Mehrere Unterlagen mit KI (B10)"));
