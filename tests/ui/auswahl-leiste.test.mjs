// 2.28.39 (Punkt 6/7): eine gemeinsame Auswahl-Leiste für Listen mit mehreren Einträgen. In der Bibliothek: „Alle“ hakt die
// sichtbaren eigenen Dokumente an (halb, wenn nur einige), Sammelaktionen „Bereich ändern“ und „Person zuordnen“ enden mit
// „Speichern“ (seit 121 ohne Haken – Handlung) und „Gespeichert ✓“ an derselben Stelle. Alle Einträge erfunden.
import { startApp, launchBrowser, DESKTOP, ready, footer, check, step, summary, collectErrors } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
// step() wertet einen zurückgegebenen Text als grün; darum scheitert soll() mit einer Ausnahme.
const soll = (ok, info) => { if (!ok) throw new Error(typeof info === "string" ? info : JSON.stringify(info)); return true; };

const app = await startApp();
const browser = await launchBrowser();
try {
  const page = await (await browser.newContext(DESKTOP)).newPage();
  page.setDefaultTimeout(15000);
  await page.addInitScript(windowStub);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const ids = await page.evaluate(async () => {
    const f = window.__vaultFixture; const v = await f.browserVault();
    const neu = async (n, titel) => (await f.saveLocalDocument(v, new File([`Inhalt ${titel} (erfunden)`], n, { type: "text/plain" }), { category: "Sammelprobe Ahornweg", documentDate: "2026-10-20", notes: null, titel })).id;
    const person = await f.createLocalFamilyRecord(v, { recordType: "person", data: { displayName: "Mila Sonnenweg" }, status: "aktiv", source: "Probe" });
    return { a: await neu("ahorn_eins.txt", "Ahornweg Brief eins"), b: await neu("ahorn_zwei.txt", "Ahornweg Brief zwei"), c: await neu("ahorn_drei.txt", "Ahornweg Brief drei"), person: person.id };
  });
  await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture; return f.readLocalVaultData(await f.browserVault()); });
  await footer(page, "Dokumentenbibliothek");
  await page.locator("#bibliothek-suche").fill("Ahornweg");
  const leiste = page.locator('[data-auswahl-leiste="Dokumente"]');

  await step("Leiste zeigt die Zahl, „Alle“ ist leer; ein Haken macht „Alle“ halb", async () => {
    await page.locator(`[data-bibliothek-liste] [data-bibliothek-zeile="${ids.a}"]`).waitFor();
    const leer = await leiste.locator("[data-auswahl-zahl]").innerText();
    await page.locator(`[data-bibliothek-wahl="${ids.a}"]`).first().check();
    const halb = await leiste.locator("[data-auswahl-alle]").evaluate((el) => el.indeterminate);
    return soll(/3 Dokumente/.test(leer) && halb, { leer, halb });
  });
  await step("„Alle“ hakt alle sichtbaren an, zweites Tippen hebt auf", async () => {
    await leiste.locator("[data-auswahl-alle]").click();
    const alle = await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl");
    await leiste.locator("[data-auswahl-alle]").click();
    const keine = await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl");
    const aktionen = await leiste.locator("[data-auswahl-aktion]").count();
    return soll(alle === "3" && keine === "0" && aktionen === 0, { alle, keine, aktionen });
  });
  // Feste Regel „Alle-Haken“ (Klaus 14.12.2026 über HS2): an → alle, aus → 0, einer weg → Zwischenzustand (aria-checked „mixed“),
  // der nächste Tipp wählt wieder alle; daneben „(n gewählt)“ und direkt „✦ Mit KI bearbeiten (n)“.
  const alleHaken = async (l, wahl, n) => {
    const haken = l.locator("[data-auswahl-alle]"); const stand = () => haken.getAttribute("aria-checked"); const zahl = () => l.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl");
    // der Eingang merkt die Auswahl im Gerät – die Zahl folgt einen Augenblick später, darum je Schritt auf die Zahl warten
    const bis = (z) => l.locator(`[data-auswahl-zahl="${z}"]`).waitFor({ timeout: 8000 }).catch(() => {});
    const s0 = await stand();
    await haken.click(); await bis(n); const an = [await stand(), await zahl(), await l.locator("[data-auswahl-zahl]").innerText()];
    const erste = await l.locator(".auswahl-aktionen > button").first().innerText().catch(() => "");
    await wahl().first().click(); await bis(n - 1); const halb = [await stand(), await zahl(), await haken.evaluate((el) => el.indeterminate)];
    await haken.click(); await bis(n); const wieder = [await stand(), await zahl()];
    await haken.click(); await bis(0); const aus = [await stand(), await zahl()];
    return soll(s0 === "false" && an[0] === "true" && an[1] === String(n) && an[2].trim() === `(${n} gewählt)` && halb[0] === "mixed" && halb[1] === String(n - 1) && halb[2] === true
      && wieder[0] === "true" && wieder[1] === String(n) && aus[0] === "false" && aus[1] === "0" && (erste === "" || erste.includes(`Mit KI bearbeiten (${n})`)), { s0, an, erste, halb, wieder, aus });
  };
  await step("Handy 360 px: Auswahl-Leiste ist EINE Zeile – [Alle (n)] [✦ KI (n)] [⋯], schmal und deckend (schwebt beim Scrollen), nichts läuft über; Bibliothekszeile zweizeilig mit ganzem Titel", async () => {
    const alt = page.viewportSize(); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300);
    const haken = leiste.locator("[data-auswahl-alle]"); if ((await haken.getAttribute("aria-checked")) !== "true") { await haken.click(); if ((await haken.getAttribute("aria-checked")) !== "true") await haken.click(); }
    const r = await leiste.evaluate((l) => { const b = l.getBoundingClientRect(), cs = getComputedStyle(l); const k = [...l.querySelectorAll("button, input, strong, label")].filter((e) => e.offsetParent && !e.closest(".mehr-liste")).map((e) => e.getBoundingClientRect());
      return { hoch: Math.round(b.height), reihen: new Set(k.map((x) => Math.round((x.top + x.bottom) / 2 / 12))).size, ueber: k.filter((x) => x.right > innerWidth + 0.5).length, karte: b.height > 44, deckend: cs.backgroundColor !== "rgba(0, 0, 0, 0)", text: l.innerText.replace(/\s+/g, " ").trim(), mehr: l.querySelectorAll("[data-aktion-mehr]").length }; });
    const zeile = await page.locator("[data-bibliothek-liste] .library-zeile").first().evaluate((z) => { const t = z.querySelector(".library-zeile-titel").getBoundingClientRect(), d = z.querySelector(".library-zeile-datum").getBoundingClientRect(), k = z.querySelector(".library-zeile-knoepfe").getBoundingClientRect(), zb = z.getBoundingClientRect();
      return { titelBreit: Math.round(t.width), zeileBreit: Math.round(zb.width), titelOben: t.bottom <= d.top + 2 && t.bottom <= k.top + 2, gleicheReihe: Math.abs((d.top + d.bottom) / 2 - (k.top + k.bottom) / 2) <= 8, datumLinks: d.left < k.left }; });
    await haken.click(); await page.setViewportSize(alt); await page.waitForTimeout(300);
    return soll(r.hoch <= 44 && r.reihen === 1 && !r.ueber && !r.karte && r.deckend && r.mehr === 1 && /^Alle \(3\) ✦ KI \(3\)$/.test(r.text) && zeile.titelBreit >= zeile.zeileBreit * 0.75 && zeile.titelOben && zeile.gleicheReihe && zeile.datumLinks, { r, zeile });
  });
  await step("Alle-Haken Bibliothek: an → alle, einer weg → „mixed“, Tipp → wieder alle, noch einmal → 0; „(n gewählt)“ und direkt „✦ Mit KI bearbeiten (n)“", async () =>
    alleHaken(leiste, () => page.locator(`[data-bibliothek-liste] [data-bibliothek-wahl]`), 3));
  await step("Mehrfachauswahl mit Abwahl: zwei anhaken, eines abwählen, der Alle-Haken leert alles (kein Knopf „Auswahl aufheben“ mehr)", async () => {
    await page.locator(`[data-bibliothek-wahl="${ids.a}"]`).first().check();
    await page.locator(`[data-bibliothek-wahl="${ids.b}"]`).first().check();
    const zwei = await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl");
    await page.locator(`[data-bibliothek-wahl="${ids.a}"]`).first().uncheck();
    const eins = await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl");
    // HS2 14.12.2026: „Auswahl aufheben“ gibt es nicht mehr – der Alle-Haken leert: aus der Teilauswahl erst alle, dann keine.
    const aufheben = await leiste.locator("[data-auswahl-aufheben]").count();
    await leiste.locator("[data-auswahl-alle]").click(); await leiste.locator("[data-auswahl-alle]").click();
    const keine = await leiste.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl");
    soll(aufheben === 0, "Knopf „Auswahl aufheben“ ist noch da");
    return soll(zwei === "2" && eins === "1" && keine === "0", { zwei, eins, keine });
  });
  await step("„Bereich ändern“: Auswahl, „Speichern“ (ohne Haken), „Gespeichert ✓“ an der Stelle, Register geändert", async () => {
    await page.locator(`[data-bibliothek-wahl="${ids.a}"]`).first().check();
    await page.locator(`[data-bibliothek-wahl="${ids.b}"]`).first().check();
    await leiste.locator('[data-auswahl-aktion="bereich"]').click();
    const form = leiste.locator('[data-sammel-form="bereich"]');
    const optionen = await form.locator("[data-sammel-wert] option").allInnerTexts();
    const ziel = optionen.find((o) => o === "Versicherungen") || optionen.find((o) => o !== "Bitte wählen" && o !== "Sammelprobe Ahornweg");
    await form.locator("[data-sammel-wert]").selectOption({ label: ziel });
    const knopf = await form.locator("[data-sammel-speichern]").innerText();
    await form.locator("[data-sammel-speichern]").click();
    const meldung = page.locator("[data-bibliothek-meldung]"); await meldung.waitFor();
    const text = await meldung.innerText();
    const d = (await register()).documents;
    const kat = [ids.a, ids.b, ids.c].map((id) => d.find((x) => x.id === id).category);
    return soll(/^Speichern$/.test(knopf.trim()) && /Gespeichert ✓/.test(text) && kat[0] === ziel && kat[1] === ziel && kat[2] === "Sammelprobe Ahornweg", { knopf, text, kat, ziel });
  });
  await step("„Person zuordnen“: Name in der Auswahl (keine Kennung), Verknüpfung „betrifft“ angelegt", async () => {
    await page.locator("#bibliothek-suche").fill("Ahornweg Brief drei");
    await page.locator(`[data-bibliothek-wahl="${ids.c}"]`).first().check();
    await leiste.locator('[data-auswahl-aktion="person"]').click();
    const form = leiste.locator('[data-sammel-form="person"]');
    const optionen = await form.locator("[data-sammel-wert] option").allInnerTexts();
    await form.locator("[data-sammel-wert]").selectOption({ value: ids.person });
    await form.locator("[data-sammel-speichern]").click();
    await page.locator("[data-bibliothek-meldung]", { hasText: "Mila Sonnenweg" }).waitFor();
    const r = (await register()).relations.filter((x) => x.fromId === ids.c && x.toId === ids.person && x.relationType === "betrifft");
    return soll(optionen.some((o) => /Mila Sonnenweg/.test(o)) && !optionen.some((o) => o.includes(ids.person)) && r.length === 1, { optionen, r: r.length });
  });
  await step("Eingang nutzt dieselbe Leiste", async () => {
    await footer(page, "Eingang");
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Notiz_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Notiz Ahornweg (erfunden)") }]);
    const l = page.locator('[data-auswahl-leiste="Eingänge"]'); await l.waitFor();
    return soll(await l.locator("[data-auswahl-alle]").count() === 1, "keine gemeinsame Leiste");
  });
  await step("Alle-Haken Eingang: derselbe Haken – an → alle, einer weg → „mixed“, Tipp → alle, noch einmal → 0", async () => {
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Zettel_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Zettel Ahornweg (erfunden)") }]);
    const l = page.locator('[data-auswahl-leiste="Eingänge"]'); await page.locator(".intake-queue-item").nth(1).waitFor();
    await page.locator(".intake-queue-item [data-eingang-stand]:has-text('läuft')").first().waitFor({ state: "detached", timeout: 30000 }).catch(() => {});
    // Ausgangslage: nichts gewählt
    for (let i = 0; i < 2 && (await l.locator("[data-auswahl-zahl]").getAttribute("data-auswahl-zahl")) !== "0"; i++) await l.locator("[data-auswahl-alle]").click();
    const n = await page.locator(".intake-queue-item .queue-select input[type=checkbox]").count();
    return alleHaken(l, () => page.locator(".intake-queue-item .queue-select input[type=checkbox]"), n);
  });
  await step("Handy 360 px, Eingang: EINE Reihe [Alle (n)] [✦ KI (n)] [✓ n] [⋯]; „Ablegen“ ist ✓ mit Zahl und Namen, die Erklärung steht im Menü („Was passiert hier?“)", async () => {
    const l = page.locator('[data-auswahl-leiste="Eingänge"]'); const haken = l.locator("[data-auswahl-alle]");
    const alt = page.viewportSize(); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300);
    const n = await page.locator(".intake-queue-item [data-queue-wahl]").count();
    for (let i = 0; i < 2 && (await haken.getAttribute("aria-checked")) !== "true"; i++) { await haken.click(); await l.locator(`[data-auswahl-zahl="${n}"]`).waitFor({ timeout: 8000 }).catch(() => {}); }
    const r = await l.evaluate((e) => { const k = [...e.querySelectorAll("button, input, strong, label")].filter((x) => x.offsetParent && !x.closest(".mehr-liste")).map((x) => x.getBoundingClientRect()); const a = e.querySelector('[data-auswahl-aktion="ablegen"]');
      return { hoch: Math.round(e.getBoundingClientRect().height), reihen: new Set(k.map((x) => Math.round((x.top + x.bottom) / 2 / 12))).size, ueber: k.filter((x) => x.right > innerWidth + 0.5).length, text: e.innerText.replace(/\s+/g, " ").trim(), ablegen: a ? [a.textContent.trim(), a.getAttribute("aria-label"), a.title, Math.round(a.getBoundingClientRect().width)] : null, info: e.querySelectorAll(".start-info-trigger").length }; });
    // der Haken der Karte sitzt an der Titelzeile und liegt nicht über dem Schild darunter (einzeiliger Titel)
    const haekchen = await page.locator(".intake-queue-item").first().evaluate((z) => { const h = z.querySelector("[data-queue-wahl]").getBoundingClientRect(), u = z.querySelector("[data-eingang-unterzeile]")?.getBoundingClientRect(); return { unten: Math.round(h.bottom), unterzeile: u ? Math.round(u.top) : null }; });
    soll(haekchen.unterzeile === null || haekchen.unten <= haekchen.unterzeile + 1, haekchen);
    await l.locator("[data-aktion-mehr]").click(); const menue = await l.locator(".mehr-liste").innerText();
    await l.locator("[data-auswahl-erklaeren]").click(); const satz = await l.locator("[data-auswahl-hinweis]").innerText();
    await page.setViewportSize(alt); await page.waitForTimeout(300);
    const breit = await l.locator('[data-auswahl-aktion="ablegen"]').innerText();
    for (let i = 0; i < 2 && (await haken.getAttribute("aria-checked")) !== "false"; i++) { await haken.click(); await l.locator('[data-auswahl-zahl="0"]').waitFor({ timeout: 8000 }).catch(() => {}); }
    return soll(r.hoch <= 44 && r.reihen === 1 && !r.ueber && r.info === 0 && r.ablegen && /^\d+$/.test(String(r.ablegen[0]).trim()) && !/✓/.test(r.ablegen[0]) && /^Ablegen \(\d+\)$/.test(r.ablegen[1] || "") && /^Ablegen \(\d+\)$/.test(r.ablegen[2] || "") && r.ablegen[3] <= 60
      && new RegExp(`^Alle \\(${n}\\) ✦ KI \\(${n}\\) \\d+$`).test(r.text) && /Was passiert hier\?/.test(menue) && /Zurückstellen/.test(menue) && /einzeln geprüft|einzeln prüfen/.test(satz) && /ausgewählte ablegen|Ablegen/.test(breit) && breit.length > 6, { r, menue: menue.replace(/\n/g, " | "), satz, breit });
  });
  check(errors.length === 0, "keine Seitenfehler", errors.join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Auswahl-Leiste"));
