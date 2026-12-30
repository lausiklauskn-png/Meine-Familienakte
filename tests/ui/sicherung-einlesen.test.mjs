// P6 (Plan 07.11., Punkt 2b): Sicherung einlesen in der Android-App (natives Ordner-Plugin gestellt).
// Probe ohne Schreiben; beschädigte Sicherung wird abgewiesen; in die leere Akte einlesen und vergleichen.
// Stufe A (Plan 08.11.): in eine volle Akte wird zusammengeführt – gleicher Stand: nichts zu tun; Unterschied: Wahl je Eintrag.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, fail, summary, collectErrors, vollsicherungStarten, einlesenStarten } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const context = await browser.newContext(DESKTOP);
await context.addInitScript(capacitorStub + "\n" + ordnerStub("android"));
const page = await context.newPage(); page.setDefaultTimeout(10000);
const errors = collectErrors(page);
const dialog = page.locator("[data-sicherung-einlesen]");
const zaehlen = () => page.evaluate(async () => { const f = window.__vaultFixture; const d = await f.readLocalVaultData(await f.browserVault()); return { dokumente: d.documents.length, eintraege: d.records.length }; });
try {
  let vorher, sicherung;
  await step("Akte mit erfundener Familie, Backup auf die SD-Karte", async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    vorher = await zaehlen();
    await footer(page, "Tresor & Backup");
    await vollsicherungStarten(page);
    await page.waitForFunction(() => /Installationsdatei/.test(document.body.innerText), null, { timeout: 60000 });
    sicherung = await page.evaluate(() => window.__ordnerSichern());
    return `${vorher.dokumente} Dokumente, ${vorher.eintraege} Einträge`;
  });
  await step("Probe in der vollen Akte mit gleichem Stand: zusammenführen, nichts zu tun", async () => {
    await einlesenStarten(page);
    await dialog.waitFor({ timeout: 60000 }).catch(async () => { throw new Error(((await page.locator("[aria-live], .notice").allInnerTexts()).join(" ")).slice(0, 300)); });
    const text = (await dialog.innerText()).replace(/\s+/g, " ");
    if (!/per Prüfsumme geprüft/.test(text) || /Fehler/.test(await dialog.locator("[data-einlesen-dateien]").innerText())) throw new Error(text.slice(0, 300));
    if (!(await dialog.locator("[data-einlesen-zusammen]").count())) throw new Error(`kein Zusammenführen: ${text.slice(0, 200)}`);
    if (await dialog.locator("[data-einlesen-start]").count() || !/nichts zusammenzuführen/.test(text)) throw new Error(`gleicher Stand, trotzdem Knopf: ${text.slice(0, 300)}`);
    if (await dialog.locator("[data-einlesen-konflikte]").count()) throw new Error("Konflikte bei gleichem Stand");
    if (/Prüfstand|2\.28\.1/.test(text)) throw new Error("interne Fassung im Fenster");
    await dialog.locator("button", { hasText: "Schließen" }).click();
    return `${(await zaehlen()).dokumente} Dokumente unverändert`;
  });
  await step("2.28.144: eine jüngere, halbfertige Sicherung (SSD fiel weg) wird übergangen – genommen wird die jüngste vollständige", async () => {
    const jung = await page.evaluate(() => { const S = window.__ordner, alt = [...S.ordner].find((o) => /Familienakte_Vollsicherung_[^/|]+$/.test(o)), neu = alt.replace(/Vollsicherung_\d{4}/, "Vollsicherung_2099"); S.ordner.add(neu); S.dateien.set(`${neu}/Zweiter_Ort.json`, new TextEncoder().encode(JSON.stringify({ format: "familienakte-zweiter-ort", fertig: false }))); return neu; });
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 }); const text = (await dialog.innerText()).replace(/\s+/g, " "); await dialog.locator("button", { hasText: "Schließen" }).click();
    await page.evaluate((o) => { const S = window.__ordner; S.ordner.delete(o); S.dateien.delete(`${o}/Zweiter_Ort.json`); }, jung);
    if (!/1 unvollständige übergangen/.test(text) || /2099/.test(text)) throw new Error(text.slice(0, 400)); return "1 unvollständige übergangen";
  });
  // 2.28.151, zwei Fälle: dasselbe Gerät, dessen Speicher leer geworden ist (der Merker im localStorage sagt, dass hier Unterlagen waren – der Fall vom Tablet), und ein neues Gerät ohne Merker.
  // „Leer“ heißt beim ersten nicht mehr „0 Unterlagen“, sondern: das Verzeichnis fehlt und es wurde keins angelegt. Der Weg zum Einlesen ist in beiden derselbe.
  const nichtsDa = async (merker) => { const z = await zaehlen().catch((e) => /Verzeichnis der Akte lässt sich gerade nicht lesen/.test(e.message) ? "fehlt" : Promise.reject(e)), datei = await page.evaluate(async () => { let o = await navigator.storage.getDirectory(); try { for (const n of [window.__vaultFixture.BROWSER_VAULT_NAME, "Me_Myself_and_I_Familienakte", "00_Register"]) o = await o.getDirectoryHandle(n); await o.getFileHandle("Familienakte_Register.json"); return true; } catch { return false; } });
    if (merker ? z !== "fehlt" || datei : z === "fehlt" || z.dokumente || z.eintraege) throw new Error(JSON.stringify({ merker, z, datei })); };
  for (const [geraet, merker] of [["Speicher leer geworden (Merker da)", true], ["Neues Gerät", false]]) {
  await step(`${geraet}: Akte leeren, Sicherung wieder einsetzen`, async () => {
    await page.evaluate(async () => { const f = window.__vaultFixture; await (await navigator.storage.getDirectory()).removeEntry(f.BROWSER_VAULT_NAME, { recursive: true }); });
    if (!merker) await page.evaluate(() => localStorage.removeItem("familienakte-bestand-v1"));
    // Ohne ready(): das legt in Proben von selbst die erfundene Familie an; hier soll die Akte leer bleiben.
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version", { timeout: 120000 });
    await vaultFixture(page).catch(async (e) => { throw new Error(`${e.message.slice(0, 60)} · ${(await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 400)}`); });
    await page.evaluate((d) => window.__ordnerEinsetzen(d, "T2"), sicherung);
    await nichtsDa(merker);
  });
  await step(`${geraet}: beschädigte Datei: Probe nennt den Fehler, Einlesen wird nicht angeboten, nichts geschrieben`, async () => {
    const schluessel = await page.evaluate(() => { const S = window.__ordner; const k = [...S.dateien.keys()].find((x) => x.includes("/Dateien/01_Dokumente/")); const u = S.dateien.get(k); S.__alt = u; const v = u.slice(); v[0] ^= 1; S.dateien.set(k, v); return k; });
    await footer(page, "Tresor & Backup");
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 });
    const f = await dialog.locator("[data-einlesen-fehler]").innerText();
    if (await dialog.locator("[data-einlesen-start]").count()) throw new Error("Einlesen trotz Fehler angeboten");
    await dialog.locator("button", { hasText: "Abbrechen" }).click();
    await page.evaluate((k) => { const S = window.__ordner; S.dateien.set(k, S.__alt); }, schluessel);
    await nichtsDa(merker);
    return f.split("\n").slice(0, 2).join(" · ");
  });
  await step(`${geraet}: Probe bestanden, „Jetzt einlesen“ übernimmt alles ohne Umweg, Zahlen stimmen, danach ist die Akte frei`, async () => {
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 });
    await dialog.locator("[data-einlesen-start]").click();
    await dialog.waitFor({ state: "detached", timeout: 120000 });
    const nachher = await zaehlen();
    if (nachher.dokumente !== vorher.dokumente || nachher.eintraege !== vorher.eintraege) throw new Error(`${JSON.stringify(vorher)} → ${JSON.stringify(nachher)}`);
    if (await page.locator("[data-leer-hinweis]").count()) throw new Error("Hinweis steht nach dem Einlesen noch da"); await page.evaluate(async () => { const f = window.__vaultFixture; await f.createLocalScheduleBundle(await f.browserVault(), { recordType: "task", title: "Erfundene Aufgabe danach", dueAt: "2099-01-05", source: "Probe", references: [] }); });
    // Die Erfolgsmeldung kommt kurz nach dem Schließen des Fensters; bis dahin steht noch „Probe läuft“ da.
    await page.waitForFunction(() => [...document.querySelectorAll("[aria-live], .notice")].some((e) => /eingelesen/.test(e.textContent || "")), null, { timeout: 30000 }).catch(() => {});
    const m = (await page.locator("[aria-live], .notice").allInnerTexts()).join(" ");
    if (!/eingelesen/.test(m)) throw new Error(m.slice(0, 200));
    return m.match(/Sicherung[^.]*eingelesen[^.]*\./)?.[0] || m.slice(0, 120);
  });
  }
  await step("Eingelesenes Original lässt sich öffnen und hat dieselbe Prüfsumme", async () => {
    const ok = await page.evaluate(async () => {
      const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h);
      const doc = d.documents.find((x) => x.checksum); const file = await f.readLocalDocumentFile(h, doc.id);
      const hex = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()))].map((x) => x.toString(16).padStart(2, "0")).join("");
      return { name: doc.originalName, gleich: hex === doc.checksum || `sha256:${hex}` === doc.checksum, checksum: doc.checksum.slice(0, 20), hex: hex.slice(0, 12) };
    });
    if (!ok.gleich) throw new Error(JSON.stringify(ok));
    return ok.name;
  });
  await step("Volle Akte, ein Eintrag geändert: Zusammenführen fragt nach, „meine“ bleibt, nichts geht verloren", async () => {
    const info = await page.evaluate(async () => {
      const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h);
      const r = d.records.find((x) => x.recordType === "person");
      await f.updateLocalPersonContact(h, r.id, { telefon: "0170 1234567" }).catch(() => null);
      return { person: r.id };
    });
    const vorZ = await zaehlen();
    // Ohne Neuladen: der gestellte SD-Ordner lebt nur in dieser Seite.
    await footer(page, "Tresor & Backup");
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 });
    if (!(await dialog.locator("[data-einlesen-zusammen]").count())) throw new Error("kein Zusammenführen");
    const zahl = await dialog.locator("[data-einlesen-zaehlung]").innerText();
    if (!(await dialog.locator("[data-einlesen-konflikte]").count())) throw new Error(`keine Frage zum geänderten Eintrag: ${zahl}`);
    await dialog.locator("[data-einlesen-alle-hier]").click();
    await dialog.locator("[data-einlesen-start]").click();
    await dialog.waitFor({ state: "detached", timeout: 120000 });
    await page.waitForFunction(() => [...document.querySelectorAll("[aria-live], .notice")].some((e) => /zusammengeführt/.test(e.textContent || "")), null, { timeout: 30000 });
    const nachZ = await zaehlen();
    if (nachZ.dokumente !== vorZ.dokumente || nachZ.eintraege !== vorZ.eintraege) throw new Error(`${JSON.stringify(vorZ)} → ${JSON.stringify(nachZ)} (${JSON.stringify(info)})`);
    return `${zahl.replace(/\s+/g, " ").slice(0, 120)} · Zahlen gleich, nichts verloren`;
  });
  await step("2.28.145: zwei Originale leer bzw. weg, Register gleich – das Fenster nennt Datum, Zahl und „2 … kommen zurück“; danach öffnen sie wieder, und es heißt „Jetzt sichern“", async () => {
    const id = await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), d = (await f.readLocalVaultData(h)).documents.filter((x) => x.checksum).slice(0, 2);
      for (const [i, x] of d.entries()) { const t = x.storedPath.split("/"), n = t.pop(); let o = h; for (const y of t) o = await o.getDirectoryHandle(y); if (i) await o.removeEntry(n); else { const w = await (await o.getFileHandle(n)).createWritable(); await w.close(); } } return d.map((x) => x.id); });
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 });
    const stand = await dialog.locator("[data-sicherung-stand]").innerText(), zurueck = await dialog.locator("[data-einlesen-zurueck]").innerText();
    if (!/^Sicherung vom \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} · \d+ Unterlagen/.test(stand) || !/^2 Dateien fehlen oder sind beschädigt/.test(zurueck)) throw new Error(`${stand} | ${zurueck}`);
    if (process.env.FOTOS) for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); await page.screenshot({ path: `${process.env.FOTOS}/sicherung-einlesen-${w}.png` }); } await page.setViewportSize({ width: DESKTOP.viewport.width, height: DESKTOP.viewport.height });
    await dialog.locator("[data-einlesen-start]").click(); await dialog.waitFor({ state: "detached", timeout: 120000 });
    await page.locator(".activity-knoepfe button, [data-meldung-knopf]", { hasText: "Jetzt sichern" }).first().waitFor({ timeout: 30000 });
    const heil = await page.evaluate(async (l) => { const f = window.__vaultFixture, h = await f.browserVault(), out = []; for (const i of l) out.push((await f.readLocalDocumentFile(h, i)).size); return out; }, id);
    if (heil.some((n) => !n)) throw new Error(JSON.stringify(heil)); return `${stand} · ${heil.join(", ")} Bytes zurück`;
  });
  await step("2.28.146: ein Original wurde außerhalb geändert – es steht mit Namen da, ohne Haken wird nichts ersetzt, mit Haken kommt es zurück und die geänderte Datei bleibt daneben liegen", async () => {
    const x = await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), d = (await f.readLocalVaultData(h)).documents.find((y) => y.checksum), t = d.storedPath.split("/"), n = t.pop(); let o = h; for (const y of t) o = await o.getDirectoryHandle(y);
      const w = await (await o.getFileHandle(n)).createWritable(); await w.write("Erfunden, von Hand geändert"); await w.close(); return { ordner: t, name: n, titel: d.titel || d.originalName, bytes: d.sizeBytes }; });
    const lage = () => page.evaluate(async (y) => { let o = await window.__vaultFixture.browserVault(); for (const t of y.ordner) o = await o.getDirectoryHandle(t); const out = {}; for await (const e of o.values()) if (e.kind === "file") out[e.name] = (await e.getFile()).size; return out; }, x);
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 });
    const kasten = dialog.locator("[data-einlesen-veraendert]"), text = await kasten.innerText();
    if (!/^1 Datei ist nicht mehr so/.test(text) || !text.includes(x.titel)) throw new Error(text);
    if (process.env.FOTOS) for (const [w, hh] of [[1280, 800], [360, 740]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); await kasten.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.FOTOS}/sicherung-veraendert-${w}.png` }); } await page.setViewportSize({ width: DESKTOP.viewport.width, height: DESKTOP.viewport.height });
    await dialog.locator("[data-einlesen-start]").click(); await dialog.waitFor({ state: "detached", timeout: 120000 }); // im Register ist noch ein Unterschied offen, darum gibt es den Knopf
    if ((await lage())[x.name] === x.bytes) throw new Error("ohne Haken ersetzt");
    await einlesenStarten(page); await dialog.waitFor({ timeout: 60000 }); await kasten.locator("input").check(); await dialog.locator("[data-einlesen-start]").click(); await dialog.waitFor({ state: "detached", timeout: 120000 });
    const da = await lage(); if (da[x.name] !== x.bytes || !Object.keys(da).some((n) => /_veraendert-/.test(n))) throw new Error(JSON.stringify(da)); return `${x.titel}: zurück, geänderte Datei daneben`;
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); if (e.length) throw new Error(e.join(" | ")); });
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Sicherung einlesen"));
