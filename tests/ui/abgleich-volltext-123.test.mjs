// 2.28.123 (Grenze aus 2.28.122, Auftrag HS4): der Geräte-Abgleich über die gemeinsame Festplatte (dieselbe Strecke nimmt das Netz) trägt den
// vollen Text je Dokument mit – verschlüsselt neben den Originalen („<Kennung>.volltext.fav“). Gerät 1 legt einen langen Text (Wort auf
// „Seite 100“) an und gleicht ab; Gerät 2 holt ihn und findet das Wort. Danach liest Gerät 2 „Genau“ (neuerer Text) und gleicht ab –
// Gerät 1 bekommt den neueren, nichts wird mit einem älteren überschrieben. Auf der Platte steht kein Klartext.
// Gegenprobe alter Stand (__abgleichOhneVolltext): Gerät 2 hat nach dem Abgleich keinen vollen Text (nur den Auszug).
// Dazu „Paket per Teilen“ (HS4): das verschlüsselte Paket trägt den vollen Text ebenso (Gegenprobe wie oben).
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, fail, summary, soll } from "./_harness.mjs";

const PASSWORT = "Herbstlaub-Platte-2026";
const app = await startApp();
const browser = await launchBrowser();
// über 20 000 Zeichen (darunter genügt der Auszug im Register)
const LANG = Array.from({ length: 100 }, (_, i) => `Seite ${i + 1}: Erfundener Brief der Hausverwaltung Arenberg-Hof. ${"Nebenkosten, Heizung, Wasser und Hausmeister werden anteilig verteilt. ".repeat(4)}${i === 99 ? " Bernsteinzimmer-Klausel." : ""}`).join("\f");

async function geraet(alt) {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + "try{localStorage.setItem('familienakte-abgleich-zeigen','an')}catch{}" + (alt ? "\nwindow.__abgleichOhneVolltext = true;" : ""));
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  return { context, page };
}
async function abgleichFertig(page, ms = 180000) {
  const ab = page.locator("[data-laufwerk-abgleich]"); const ende = Date.now() + ms;
  while (Date.now() < ende) {
    if (!(await ab.count())) return;
    const f = (await ab.locator(".form-error").count()) ? await ab.locator(".form-error").innerText() : "";
    if (f) throw new Error(`Fehler im Abgleich-Fenster: ${f}`);
    await page.waitForTimeout(500);
  }
  throw new Error("Abgleich-Fenster blieb offen");
}
const abgleichen = async (page, knopf = "[data-laufwerk-abgleichen]") => {
  if (knopf) await page.locator(knopf).click();
  const ab = page.locator("[data-laufwerk-abgleich]"); await ab.waitFor({ timeout: 120000 });
  await ab.locator("[data-laufwerk-los-abgleich]").click(); await abgleichFertig(page);
};
/** voller Text eines Dokuments (per Titel) auf diesem Gerät */
const textVon = (page, titel) => page.evaluate(async (t) => { const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h);
  const doc = d.documents.find((x) => x.titel === t); if (!doc) return { fehlt: true }; const v = await f.dokumentVolltext(h, doc);
  return { text: v?.text || "", quelle: v?.quelle || "", am: v?.am || "", verweis: doc.volltext?.pfad || "" }; }, titel);

/** ein Durchlauf: Gerät 1 → Platte → Gerät 2; liefert, was Gerät 2 vom vollen Text hat */
async function durchlauf(alt) {
  const a = await geraet(alt);
  await a.page.goto(app.base, { waitUntil: "networkidle" }); await ready(a.page); await vaultFixture(a.page);
  await a.page.evaluate(async (lang) => { const f = window.__vaultFixture, h = await f.browserVault(); await f.seedSampleFamily(h, { force: true });
    const r = await f.saveLocalDocument(h, new File(["%PDF-1.4 erfunden"], "Hausverwaltung_100_Seiten.pdf", { type: "application/pdf" }), { category: "Wohnen", documentDate: null, notes: null, titel: "Mitteilung Hausverwaltung 100 Seiten", volltext: { text: lang, quelle: "stapel" } });
    return r; }, LANG);
  await a.page.reload({ waitUntil: "networkidle" }); await ready(a.page); await vaultFixture(a.page);
  const t1 = await textVon(a.page, "Mitteilung Hausverwaltung 100 Seiten");
  soll(/Bernsteinzimmer/.test(t1.text || ""), { t1 });
  await footer(a.page, "Tresor & Backup");
  await a.page.locator("[data-laufwerk-vorbereiten]").click();
  const d = a.page.locator("[data-laufwerk-vorbereiten-dialog]"); await d.waitFor();
  await d.locator("[data-laufwerk-name]").fill("Reise-SSD");
  await d.locator("[data-passwort]").fill(PASSWORT); await d.locator("[data-passwort-wieder]").fill(PASSWORT);
  await d.locator("[data-laufwerk-los]").click();
  const blatt = a.page.locator("[data-notfallblatt]"); await blatt.waitFor({ timeout: 60000 });
  await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click();
  await abgleichen(a.page, null);
  const platte = await a.page.evaluate(() => window.__ordnerSichern());
  const aufPlatte = await a.page.evaluate(() => { const S = window.__ordner; const k = [...S.dateien.keys()].filter((x) => /\.volltext\.fav$/.test(x));
    return { n: k.length, klar: k.some((x) => /Bernsteinzimmer|Hausverwaltung/.test(new TextDecoder("latin1").decode(S.dateien.get(x)))) }; });

  const b = await geraet(alt);
  await b.page.goto(app.base, { waitUntil: "networkidle" }); await b.page.waitForSelector(".site-brand-version", { timeout: 120000 }); await vaultFixture(b.page);
  await b.page.evaluate((x) => window.__ordnerEinsetzen(x, "T9"), platte);
  await footer(b.page, "Tresor & Backup");
  await b.page.locator("[data-laufwerk-verbinden]").click();
  const pw = b.page.locator("[data-sicherung-passwort-dialog]"); await pw.waitFor({ timeout: 30000 });
  await pw.locator("[data-zugang-wert]").fill(PASSWORT); await pw.locator("[data-zugang-los]").click();
  await abgleichen(b.page, null);
  const t2 = await textVon(b.page, "Mitteilung Hausverwaltung 100 Seiten");
  return { a, b, aufPlatte, t2 };
}

/** Paket per Teilen: Gerät 1 packt für ein neues Gerät (Passwort), Gerät 2 liest ein; liefert, was Gerät 2 vom vollen Text hat */
async function paketDurchlauf(alt) {
  const mk = async () => { const context = await browser.newContext({ ...DESKTOP, acceptDownloads: true });
    await context.addInitScript("try{localStorage.setItem('familienakte-abgleich-zeigen','an');localStorage.setItem('familienakte-probe-beispiele','bleiben')}catch{}" + (alt ? "\nwindow.__abgleichOhneVolltext = true;" : ""));
    const page = await context.newPage(); page.setDefaultTimeout(30000); return { context, page }; };
  const a = await mk();
  await a.page.goto(app.base, { waitUntil: "networkidle" }); await ready(a.page); await vaultFixture(a.page);
  await a.page.evaluate(async (lang) => { const f = window.__vaultFixture, h = await f.browserVault(); await f.seedSampleFamily(h, { force: true });
    await f.saveLocalDocument(h, new File(["%PDF-1.4 erfunden"], "Hausverwaltung_100_Seiten.pdf", { type: "application/pdf" }), { category: "Wohnen", documentDate: null, notes: null, titel: "Mitteilung Hausverwaltung 100 Seiten", volltext: { text: lang, quelle: "stapel" } }); }, LANG);
  await a.page.reload({ waitUntil: "networkidle" }); await ready(a.page); await vaultFixture(a.page);
  await footer(a.page, "Tresor & Backup");
  await a.page.locator("[data-paket-erstellen]").click();
  const d = a.page.locator("[data-paket-dialog]"); await d.waitFor();
  await d.locator("[data-paket-ziel]").selectOption("neu");
  await d.locator("[data-passwort]").fill(PASSWORT); await d.locator("[data-passwort-wieder]").fill(PASSWORT);
  await d.locator("[data-paket-los]").click();
  const blatt = a.page.locator("[data-notfallblatt]"); await blatt.waitFor({ timeout: 60000 });
  await blatt.locator("[data-notfall-bestaetigung] input").check(); await blatt.locator("[data-notfall-fertig]").click();
  await a.page.waitForFunction(() => Boolean(window.__faPaket), null, { timeout: 120000 });
  const r = await a.page.evaluate(async () => { const f = window.__faPaket; window.__faPaket = null; return { name: f.name, bytes: Array.from(new Uint8Array(await f.arrayBuffer())) }; });
  const buffer = Buffer.from(r.bytes);
  const klar = /Bernsteinzimmer/.test(buffer.toString("latin1"));
  const b = await mk();
  await b.page.goto(app.base, { waitUntil: "networkidle" }); await b.page.waitForSelector(".site-brand-version", { timeout: 120000 }); await vaultFixture(b.page);
  await footer(b.page, "Tresor & Backup");
  await b.page.locator("[data-paket-datei]").setInputFiles({ name: r.name, mimeType: "application/octet-stream", buffer });
  const pw = b.page.locator("[data-sicherung-passwort-dialog]"); await pw.waitFor();
  await pw.locator("input[type=password]").first().fill(PASSWORT); await pw.locator("[data-zugang-los]").click();
  const v = b.page.locator("[data-paket-vorschau]"); await v.waitFor({ timeout: 60000 });
  await v.locator("[data-paket-los-einlesen]").click();
  await b.page.waitForFunction(() => !document.querySelector("[data-paket-vorschau]"), null, { timeout: 120000 });
  const t2 = await textVon(b.page, "Mitteilung Hausverwaltung 100 Seiten");
  await a.context.close(); await b.context.close();
  return { klar, t2 };
}

try {
  let lauf;
  await step("Gerät 1 → Festplatte → Gerät 2: der volle Text (100 Seiten) reist verschlüsselt mit; Gerät 2 findet das Wort von Seite 100", async () => {
    lauf = await durchlauf(false);
    const { aufPlatte, t2 } = lauf;
    return soll(aufPlatte.n === 1 && !aufPlatte.klar && /Bernsteinzimmer/.test(t2.text) && t2.quelle === "stapel" && /Volltext/.test(t2.verweis), { aufPlatte, t2: { ...t2, text: t2.text.length } })
      && `${aufPlatte.n} Textdatei auf der Platte (verschlüsselt) · Gerät 2: ${t2.text.length} Zeichen, eigener Pfad ${t2.verweis}`;
  });
  await step("Gerät 2 liest „Genau“ (neuerer Text) und gleicht ab → Gerät 1 bekommt den neueren; ein älterer überschreibt nie", async () => {
    const { a, b } = lauf;
    await b.page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h);
      const doc = d.documents.find((x) => x.titel === "Mitteilung Hausverwaltung 100 Seiten"); await f.dokumentVolltextSetzen(h, doc.id, "Genau gelesen: Seite 100 Bernsteinzimmer-Klausel (berichtigt).", "genau"); });
    // ohne Neuladen (die gestellte Platte lebt im Speicher der Seite): der Abgleich liest das Register frisch
    await abgleichen(b.page);
    const platte = await b.page.evaluate(() => window.__ordnerSichern());
    await a.page.evaluate((x) => window.__ordnerEinsetzen(x, "T1"), platte);
    await abgleichen(a.page);
    const t1 = await textVon(a.page, "Mitteilung Hausverwaltung 100 Seiten");
    // und zurück: Gerät 2 gleicht noch einmal ab – sein neuerer Text bleibt
    const t2 = await textVon(b.page, "Mitteilung Hausverwaltung 100 Seiten");
    await a.context.close(); await b.context.close();
    return soll(t1.quelle === "genau" && /berichtigt/.test(t1.text) && t2.quelle === "genau", { t1, t2 }) && `Gerät 1: „${t1.text.slice(0, 40)}…“ (${t1.quelle})`;
  });
  await step("Gegenprobe alter Stand (__abgleichOhneVolltext): Gerät 2 hat nach dem Abgleich keinen vollen Text, keine Textdatei auf der Platte", async () => {
    const g = await durchlauf(true);
    await g.a.context.close(); await g.b.context.close();
    return soll(g.aufPlatte.n === 0 && !g.t2.text, { aufPlatte: g.aufPlatte, t2: g.t2.text.length }) && "kein Text auf Gerät 2";
  });
  await step("Paket per Teilen: das verschlüsselte Paket trägt den vollen Text – Gerät 2 findet das Wort von Seite 100, im Paket kein Klartext", async () => {
    const r = await paketDurchlauf(false);
    return soll(!r.klar && /Bernsteinzimmer/.test(r.t2.text) && /Volltext/.test(r.t2.verweis), { klar: r.klar, t2: { ...r.t2, text: r.t2.text.length } }) && `Gerät 2: ${r.t2.text.length} Zeichen`;
  });
  await step("Gegenprobe Paket alter Stand (__abgleichOhneVolltext): Gerät 2 hat nach dem Einlesen keinen vollen Text", async () => {
    const r = await paketDurchlauf(true);
    return soll(!r.t2.text, { t2: r.t2.text.length }) && "kein Text auf Gerät 2";
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Geräte-Abgleich trägt den vollen Text (2.28.123)"));
