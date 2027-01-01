// 2.28.65: Auto-Backup (Android-App gestellt): Blöcke, Einrichten mit Passwort und Notfallblatt,
// Aufbewahrung (dort 1, Gerät 2), fremde Ordner bleiben, Abbruch lässt die alte heil, nicht erreichbarer Ort.
// 2.28.151: Eine unveränderte Kopie auf dem Gerät wird nicht noch einmal geschrieben (so gewollt, Tablet 29.12.2026: Kreislauf bei vollem Speicher). Darum ändert sich hier vor jeder Sicherung etwas; den unveränderten Fall prüft ein eigener Schritt.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, fail, summary, collectErrors } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const PW = "Zweiter-Ort-2028";
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(capacitorStub + "\n" + ordnerStub("android"));
  // Sicherung einfach (04.12.2026): „Synchron halten“ erscheint erst mit einem zweiten Gerät – hier gestellt.
  await context.addInitScript(() => { try { localStorage.setItem("familienakte-abgleich-zeigen", "an"); } catch { /* ohne Speicher */ } });
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Tresor & Backup");
  const karte = page.locator("[data-zweiter-ort]");
  const mehr = page.locator("[data-mehr-moeglichkeiten]");
  // Eigene Sicherungen je Speicher: R = gewählter Ordner, G = App-Ordner „sicherungen“.
  const stand = () => page.evaluate(() => {
    const S = window.__ordner, liste = (r) => [...S.ordner].filter((o) => o.startsWith(r + "|") && /^[RG]\|(Familienakte_Backup\/)?Familienakte_Vollsicherung_[^/]+$/.test(o)).map((o) => o.slice(2)).sort();
    const marke = (r, n) => { const u = S.dateien.get(`${r}|${n}/Zweiter_Ort.json`); return u ? JSON.parse(new TextDecoder().decode(u)) : null; };
    return { R: liste("R"), G: liste("G"), erstelltG: liste("G").map((n) => marke("G", n)?.erstellt || null).sort(), erstelltR: liste("R").map((n) => marke("R", n)?.erstellt || null), fertigR: liste("R").map((n) => marke("R", n)?.fertig), apk: liste("R").filter((n) => [...S.dateien.keys()].some((d) => d.startsWith(`R|${n}/Familienakte-Pro-`))).length, fremd: S.dateien.has("R|Fotos/urlaub.jpg") && S.ordner.has("R|Familienakte_Vollsicherung_2020-01-01T00-00-00-000Z") && S.ordner.has("R|Familienakte_Backup/Familienakte_Vollsicherung_2019-01-01T00-00-00-000Z"),
      // Ein Arbeitsplatz (03.12.2026): neue Sicherungen am zweiten Ort liegen im festen Ordner „Familienakte_Backup“.
      fest: liste("R").filter((n) => !/_20(19|20)-/.test(n)).every((n) => n.startsWith("Familienakte_Backup/")) };
  });
  const meldung = async () => (await page.locator("[aria-live], .notice").allInnerTexts()).join(" ").replace(/\s+/g, " ");
  const warteMeldung = (re) => page.waitForFunction((q) => new RegExp(q).test(document.body.innerText), re.source, { timeout: 60000 });

  await step("Hauptkarte ohne Wahlfelder: ein Hauptknopf „Speicher wählen“, Zustand „Noch kein Speicher“ (Vorgaben verschlüsselt und „Nur sichern“ sind fest)", async () => {
    await karte.waitFor();
    const felder = await karte.locator("[data-wahl]").count(); const haupt = await karte.locator(".button.primary").count();
    return soll(felder === 0 && haupt === 1 && /Noch kein Speicher/.test(await karte.locator("[data-zweiter-ort-zustand]").innerText()), { felder, haupt });
  });
  await step("Einrichten: Ort wählen → Passwort zweimal → Notfallblatt → erste Sicherung dort und auf dem Gerät", async () => {
    await page.evaluate(() => { window.__ordner.naechsterName = "OneDrive"; });
    await karte.locator("[data-zweiter-ort-waehlen]").click();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    await d.locator("[data-passwort]").fill(PW); await d.locator("[data-passwort-wieder]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    await page.locator("text=Notfallblatt").first().waitFor({ timeout: 30000 });
    await warteMeldung(/✓ gesichert \d\d:\d\d, \d+ Dateien geprüft/);
    const s = await stand();
    return soll(s.R.length === 1 && s.G.length === 1 && s.fertigR[0] === true && s.apk === 1 && /_verschluesselt$/.test(s.R[0]) && s.fest && s.R[0].startsWith("Familienakte_Backup/"), s) && `dort ${s.R[0]}, Gerät ${s.G[0]}, APK daneben`;
  });
  await step("Notfallblatt schließt erst nach dem Haken", async () => {
    const blatt = page.locator("[data-notfallblatt]");
    await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click();
    await blatt.waitFor({ state: "detached" }); return true;
  });
  await page.evaluate(() => { const S = window.__ordner, u = new TextEncoder().encode("fremd"); S.ordner.add("R|Fotos"); S.dateien.set("R|Fotos/urlaub.jpg", u); S.ordner.add("R|Familienakte_Vollsicherung_2020-01-01T00-00-00-000Z"); S.dateien.set("R|Familienakte_Vollsicherung_2020-01-01T00-00-00-000Z/Vollsicherung_Manifest.json", u); S.ordner.add("R|Familienakte_Backup/Familienakte_Vollsicherung_2019-01-01T00-00-00-000Z"); S.dateien.set("R|Familienakte_Backup/Familienakte_Vollsicherung_2019-01-01T00-00-00-000Z/Vollsicherung_Manifest.json", u); });
  const aendern = async (P) => { if (!await P.evaluate(() => !!window.__vaultFixture)) await vaultFixture(P); await P.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), p = (await f.readLocalVaultData(h)).records.find((r) => r.recordType === "person"); window.__geaendert = (window.__geaendert || 0) + 1; await f.updateLocalPersonContact(h, p.id, { telefon: `0170 000${window.__geaendert}` }); }); }; // an der Beispielfamilie: etwas Eigenes nähme die Beispiele aus der Sicherung
  const jetzt = async (geaendert = true) => { if (geaendert) await aendern(page); await karte.locator("[data-zweiter-ort-jetzt]").click(); await page.waitForFunction(() => document.querySelector("[data-zweiter-ort-jetzt]")?.hasAttribute("disabled"), null, { timeout: 5000 }).catch(() => {}); await page.waitForFunction(() => !document.querySelector("[data-zweiter-ort-jetzt]")?.hasAttribute("disabled"), null, { timeout: 60000 }); await page.waitForTimeout(300); };
  await step("Zweimal „Jetzt sichern“: dort und auf dem Gerät genau eine (2.28.144, HS-WPP: Hauptspeicher fast voll), jeweils die neueste; fremde Ordner bleiben", async () => {
    const vorher = await stand(); await jetzt(); await jetzt();
    const s = await stand();
    // Seit 02.12.2026 heißen Sicherungen nach Ortszeit auf die Minute: zwei in derselben Minute können denselben Namen tragen.
    // Darum wird die eigene Sicherung dort an ihrem Zeitstempel in der Kennungsdatei erkannt, nicht am Namen.
    const alt = vorher.erstelltR.filter(Boolean), neu = s.erstelltR.filter(Boolean);
    return soll(s.R.length === 3 && s.fest && s.R.includes("Familienakte_Vollsicherung_2020-01-01T00-00-00-000Z") && neu.length === 1 && !alt.includes(neu[0]) && s.G.length === 1 && s.erstelltG[0] > vorher.erstelltG.at(-1) && s.fremd, s) && `dort ${s.R.length - 2} eigene + 2 fremde, Gerät ${s.G.length}`;
  });
  await step("2.28.151: nichts geändert → dort neu, die Kopie auf dem Gerät bleibt dieselbe", async () => { const vorher = await stand(); await jetzt(false); const s = await stand(); return soll(s.G.length === 1 && s.erstelltG[0] === vorher.erstelltG[0] && s.erstelltR.filter(Boolean)[0] > vorher.erstelltR.filter(Boolean)[0], { vorher, s }); });
  await step("Gegenprobe Abbruch: scheitert das Schreiben am zweiten Ort, bleibt die alte Sicherung dort heil und es kommt eine Fehlermeldung", async () => {
    const vorher = await stand();
    await page.evaluate(() => { window.__ordner.fertigScheitert = "R|Familienakte_Backup/Familienakte_Vollsicherung_" + new Date().getFullYear(); });
    await jetzt();
    await page.evaluate(() => { window.__ordner.fertigScheitert = null; });
    const s = await stand(); const eigeneVorher = vorher.R.filter((n) => !/_20(19|20)-/.test(n));
    return soll(eigeneVorher.every((n) => s.R.includes(n)) && /Sicherung nach/.test(await meldung()), { vorher, s, m: (await meldung()).slice(0, 200) });
  });
  await step("Nicht erreichbar (Stick abgezogen): Satz statt Absturz, die Sicherung auf dem Gerät läuft trotzdem", async () => {
    const vorher = await stand();
    await page.evaluate(() => { window.__ordner.angesteckt = false; });
    await jetzt();
    await page.evaluate(() => { window.__ordner.angesteckt = true; });
    const s = await stand(); const m = await meldung();
    return soll(/nicht erreichbar/.test(m) && s.G.length === 1 && s.erstelltG[0] > vorher.erstelltG[0], { m: m.slice(0, 200), s });
  });
  await step("Zustand: Speicher nicht eingesteckt ist ein ruhiger Hinweis (letzte Sicherung ist frisch)", async () => soll(/nicht eingesteckt/.test(await karte.locator("[data-zweiter-ort-zustand]").innerText()), await karte.locator("[data-zweiter-ort-zustand]").innerText()));
  // Klaus 04.12.2026 (Tablet: „Oh Mann, wie sollen andere drauf kommen?“): EINE kurze Meldung mit Ort, Wohin-Satz und Knopf; der Weg steht an der Karte vorn.
  await step("Nach zwei Fehlschlägen steht oben EINE Meldung: Ort, „anderer Datenträger … keine Cloud“, Knopf „Beheben“", async () => {
    const zeilen = page.locator(".global-activity-row.activity-error", { hasText: "Sicherung nach" });
    const n = await zeilen.count(); const t = n ? (await zeilen.first().innerText()).replace(/\s+/g, " ") : "";
    const knopf = n ? (await zeilen.first().locator("[data-meldung-knopf]").innerText()).trim() : "";
    return soll(n === 1 && /„OneDrive › Familienakte_Backup“/.test(t) && /Tabletspeicher/.test(t) && /keine Cloud/.test(t) && knopf === "Beheben", { n, t: t.slice(0, 240), knopf });
  });
  await step("An der Karte steht „Anderen Speicher wählen“ immer neben „Jetzt sichern“ (nicht hinter „Mehr“)", async () => {
    const sichtbar = await karte.locator("[data-zweiter-ort-anderer]").isVisible(); const imMehr = await mehr.locator("[data-zweiter-ort-anderer]").count();
    return soll(sichtbar && imMehr === 0, { sichtbar, imMehr });
  });
  await step("„Beheben“ in der Meldung – von einer anderen Seite aus: springt zur Karte, hebt den nächsten Knopf hervor und sagt, was zu tun ist", async () => {
    await footer(page, "Cockpit"); // seit Plan HS 07.12.2026 (S1) ohne Fuß
    const weg = await karte.count();
    await page.locator(".global-activity-row [data-meldung-knopf]").first().click();
    await karte.locator("[data-sicherung-beheben]").waitFor({ timeout: 10000 });
    await page.waitForFunction(() => document.querySelector("[data-zweiter-ort] .zurueck-hier"), null, { timeout: 5000 });
    const zeilenDanach = await page.locator(".global-activity-row.activity-error", { hasText: "Sicherung nach" }).count();
    return soll(weg === 0 && await karte.isVisible() && zeilenDanach === 0, { weg, zeilenDanach });
  });
  await step("„Synchron halten“: Passwort einmal → gemeinsame Festplatte im selben Ordner, gleicher Schlüssel wie die Sicherung", async () => {
    await mehr.locator('[data-wahl="zweiter-ort-modus-synchron"] input').check();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    soll(!(await d.locator("[data-passwort-wieder]").count()), "fragt zweimal");
    await d.locator("[data-passwort]").fill(PW); await d.locator("[data-zweiter-ort-pw-los]").click();
    await page.waitForFunction(() => window.__ordner.dateien.has("R|Familienakte-Abgleich/Familienakte-Laufwerk.json"), null, { timeout: 30000 });
    await page.locator("[data-zweiter-ort-synchron]").waitFor({ timeout: 15000 }).catch(() => {});
    const r = await page.evaluate(() => { const S = window.__ordner, lies = (k) => JSON.parse(new TextDecoder().decode(S.dateien.get(k))); const lw = lies("R|Familienakte-Abgleich/Familienakte-Laufwerk.json"); const sich = [...S.dateien.keys()].find((k) => /^R\|Familienakte_Backup\/Familienakte_Vollsicherung_20\d\d-[^/]+\/Vollsicherung_Verschluesselt\.json$/.test(k)); return { gleich: lw.kdf.salt === lies(sich).kdf.salt, synchron: document.querySelector("[data-zweiter-ort-synchron]") !== null }; });
    return soll(r.gleich && r.synchron, r) && "ein Passwort, ein Notfallblatt für Sicherung und Abgleich";
  });
  await step("Gegenprobe: falsches Passwort für „Synchron halten“ wird abgelehnt, die Wahl springt zurück", async () => {
    await mehr.locator('[data-wahl="zweiter-ort-modus-sichern"] input').check();
    await page.waitForFunction(() => document.querySelector('[data-wahl="zweiter-ort-modus-sichern"] input')?.checked && !document.querySelector("[data-zweiter-ort-synchron]"));
    await mehr.locator('[data-wahl="zweiter-ort-modus-synchron"] input').check();
    const d = page.locator("[data-zweiter-ort-passwort]"); await d.waitFor();
    await d.locator("[data-passwort]").fill("ganz-falsches-pw"); await d.locator("[data-zweiter-ort-pw-los]").click();
    await page.waitForFunction(() => /passt nicht/.test(document.body.innerText), null, { timeout: 30000 });
    return soll(await mehr.locator('[data-wahl="zweiter-ort-modus-sichern"] input').isChecked(), "Wahl nicht zurück");
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
  await context.close();
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Zweiter Ort"));
