// 2.28.143 (Gerätetest 2.28.142: 557 Dateien übergeben, alle Zeilen „✓“, die Startseite zeigte weiter „Unterlagen 64“). Die Unterlagen lagen im Register, aber die
// Vorgänge wurden erst danach einzeln verknüpft (je ein volles Schreiben), und erst danach las die Akte neu. Wer die App nach dem „✓“ schloss, verlor diese Verknüpfungen.
// Jetzt stehen Absender und Vorgang im selben Schreiben wie die Unterlage, die Zahl läuft mit, und am Ende steht, wo die Briefe liegen. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp(); const browser = await launchBrowser();
const uebergeben = (fr, n, wort0, lang = 0) => fr.evaluate(async ({ n, wort0, lang }) => {
  const wort = (z) => { let s = "", x = (z + wort0.length * 1000 + wort0.charCodeAt(0)) * 7919 + 13; for (let i = 0; i < 7; i++) { s += "bdfgklmnprst"[x % 12] + "aeiou"[(x >> 3) % 5]; x = (x * 31 + 17) % 99991; } return s; };
  const dateien = [], eintraege = [];
  for (let i = 0; i < n; i++) {
    const name = `${wort0} – Brief ${i + 1} von ${n}.txt`, text = `Muster ${wort(i)} GmbH\nErfundener Brief ${i + 1}\n${Array.from({ length: 30 + lang }, (_, k) => wort(i * 100 + k)).join(" ")}\nMit freundlichen Grüßen`;
    const f = new File([text], name, { type: "text/plain", lastModified: 1 }); dateien.push({ pfad: name, datei: f, text });
    eintraege.push({ pfad: name, name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: i % 3 ? "Wohnen & Energie" : "Versicherungen", schriftstueck: "Schreiben", absender: `Muster ${wort0} ${i % 5}`,
      vorgang: `Probe-Vorgang ${wort0} ${i % 4}`, vorgangVon: "ki", datum: `${i < 4 ? new Date().getFullYear() : 2015}-01-${String(1 + (i % 28)).padStart(2, "0")}`, dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] }, herkunft: { datei: `${wort0}.pdf`, groesse: 1000, seiten: [i + 1] } });
  }
  window.__briefe = [];
  return window.DO_RAHMEN.uebergeben({ ordner: "Scans", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-24T08:00:00.000Z", dateien: eintraege, lernregeln: [], verlauf: [] }), dateien, fehlen: [] });
}, { n, wort0, lang });
const offen = async (ctx) => { const page = await ctx.newPage(); page.setDefaultTimeout(30000); await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); return page; };
const organizer = async (page) => {
  await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click(); await page.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await page.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 });
  const fr = page.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url()));
  await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push({ ...e.detail })); }); return fr;
};
const warteAuf = async (fr, n) => { let b = []; for (let i = 0; i < 1200 && b.length < n; i++) { await new Promise((r) => setTimeout(r, 100)); b = await fr.evaluate(() => window.__briefe); } return b; };
/** Je Unterlage dieser Übergabe: hängt ein Absender dran, hängt ein Vorgang dran? */
const stand = (page, wort0) => page.evaluate(async (w) => {
  const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault()), docs = d.documents.filter((x) => x.originalName.startsWith(`${w} – `));
  const hat = (id, typ) => d.relations.some((r) => r.fromId === id && r.toType === typ);
  return { alle: d.documents.length, docs: docs.length, absender: docs.filter((x) => hat(x.id, "organisation")).length, vorgang: docs.filter((x) => hat(x.id, "case")).length, ohne: docs.filter((x) => !hat(x.id, "case")).map((x) => x.originalName),
    vorgaenge: d.records.filter((r) => r.recordType === "case" && String(r.data.title).startsWith(`Probe-Vorgang ${w} `)).length, firmen: d.records.filter((r) => r.recordType === "organisation" && String(r.data.name).startsWith(`Muster ${w} `)).length };
}, wort0);
const zahl = (page) => page.evaluate(() => Number((document.querySelector('[data-ak="unt"]')?.textContent || "").match(/\d+/)?.[0] ?? -1));
/** Übergabe von n Briefen, nach k „✓“ die App schließen, neu öffnen: was fehlt an den Briefen, die schon „✓“ hatten? */
const abbruch = async (ctx, wort0, n, k, alt) => {
  let page = await offen(ctx); await page.evaluate((a) => { window.__verknuepfenSpaetAlt = a; }, alt);
  const fr = await organizer(page); await uebergeben(fr, n, wort0); const b = await warteAuf(fr, k); await page.close({ runBeforeUnload: false });
  page = await offen(ctx); const s = await stand(page, wort0), fertig = new Set(b.filter((x) => x.stand === "abgelegt").map((x) => x.name));
  return { page, gemeldet: fertig.size, s, fehlt: s.ohne.filter((x) => fertig.has(x)).length };
};
try {
  const ctx = await browser.newContext(DESKTOP);
  let page = await offen(ctx); await page.reload({ waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  const N = Number(process.env.BESTAND_N || 60); // mit 557 örtlich geprüft (Zeit)
  await step(`${N} Briefe mit Vorgängen, daneben ein anderer Schreiber: beim letzten „✓“ ist alles gespeichert UND verknüpft, die Startseite zählt unterwegs mit und stimmt sofort`, async () => {
    const vorher = (await stand(page, "Post")).alle, fr = await organizer(page);
    await page.evaluate(() => { const f = window.__vaultFixture; void (async () => { const v = await f.browserVault(); for (let i = 0; !window.__stoerStop; i++) { await f.createLocalScheduleBundle(v, { recordType: "reminder", title: `Probe ${i}`, dueAt: "2030-01-01T08:00", source: "Probe", notes: null, references: [] }).catch(() => undefined); await new Promise((r) => setTimeout(r, 150)); } })(); });
    const a = await uebergeben(fr, N, "Post", 600); soll(a.ok, a.text); await warteAuf(fr, 3);
    await page.locator("[data-organizer-zurueck]").click(); await page.locator('[data-ak="unt"]').waitFor();
    const zahlen = new Set(); let b = [];
    for (let i = 0; i < 9000 && b.length < N; i++) { zahlen.add(await zahl(page)); b = await fr.evaluate(() => window.__briefe); await page.waitForTimeout(80); }
    const sofort = await zahl(page), s = await stand(page, "Post"); await page.evaluate(() => { window.__stoerStop = true; });
    const zwischen = [...zahlen].filter((z) => z > vorher && z < vorher + N);
    return soll(b.every((x) => x.stand === "abgelegt") && s.docs === N && s.absender === N && s.vorgang === N && s.vorgaenge === 4 && s.firmen === 5 && sofort === vorher + N && zwischen.length > 0, { s: { ...s, ohne: s.ohne.length }, vorher, sofort, zwischen }) && `Startseite ${vorher} → ${zwischen.join(" → ")} → ${sofort}`;
  });
  await step("Am Ende steht, wo die Briefe liegen; „Ansehen“ zeigt sie in der Bibliothek, das eben Abgelegte oben", async () => {
    await page.locator("[data-ablegen-knopf]").click(); await page.locator('[data-ablegen="organizer"]').click();
    const satz = await page.locator("[data-organizer-meldung]").innerText(); soll(new RegExp(`✓ ${N} von ${N} in der Familienakte abgelegt – in der Bibliothek: Wohnen & Energie ${Math.floor(N / 3 * 2)}, Versicherungen ${Math.ceil(N / 3)}\\.`).test(satz), satz);
    await page.locator("[data-organizer-ansehen]").click(); await page.locator("[data-bibliothek-liste]").waitFor();
    const r = await page.evaluate(() => ({ sort: document.querySelector("[data-bibliothek-sortierung]")?.value, organizer: !!document.querySelector("[data-organizer-seite]"), text: document.querySelector("[data-bibliothek-liste]")?.textContent || "" }));
    return soll(r.sort === "updated" && !r.organizer && /von \d+ Unterlagen/.test(r.text) && /Muster Post/.test(r.text), { ...r, text: r.text.slice(0, 300) }) && satz;
  });
  await page.close();
  await step("App mitten in der Übergabe geschlossen: jeder Brief, der schon „✓“ hatte, ist mit Absender und Vorgang da; die übrigen legt die Akte nach dem Neustart von selbst ab", async () => {
    const r = await abbruch(ctx, "Abbruch", 24, 10, false); let danach = r.s; for (let i = 0; i < 60 && danach.docs < 24; i++) { await r.page.waitForTimeout(500); danach = await stand(r.page, "Abbruch"); } await r.page.close();
    soll(danach.docs === 24 && danach.vorgang === 24 && danach.absender === 24, danach);
    return soll(r.gemeldet >= 10 && r.fehlt === 0 && r.s.docs >= r.gemeldet && r.s.vorgang === r.s.docs && r.s.absender === r.s.docs, { ...r, page: 0 }) && `${r.gemeldet} „✓“, ${r.s.docs} beim Neustart in der Akte, alle verknüpft; danach 24 von 24`;
  });
  let alt;
  await step("Gegenprobe 2.28.142 (__verknuepfenSpaetAlt): dieselben „✓“, aber nach dem Neustart fehlen die Vorgänge", async () => {
    alt = await abbruch(ctx, "Gegenprobe", 24, 10, true);
    return soll(alt.gemeldet >= 10 && alt.fehlt === alt.gemeldet, { ...alt, page: 0 }) && `${alt.gemeldet} „✓“, ${alt.fehlt} ohne Vorgang`;
  });
  const register = (p) => p.evaluate(async () => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault()); return { rel: d.relations.length, faelle: d.records.filter((r) => r.recordType === "case").length, stand: (await f.akteFuerAbgleich(await f.browserVault())).revision }; });
  await step("Zeile „n Briefe sind noch keinem Vorgang zugeordnet“ (Vorgänge und Bibliothek): Ansehen je Vorgang mit Haken, Zuordnen in EINEM Schreiben, Rückgängig nimmt genau das zurück", async () => {
    const p = alt.page; for (let i = 0; i < 80 && (await stand(p, "Gegenprobe")).docs < 24; i++) await p.waitForTimeout(500); await p.waitForTimeout(1500);
    const s0 = await stand(p, "Gegenprobe"), fehlt = s0.docs - s0.vorgang; soll(s0.docs === 24 && fehlt >= 8, { ...s0, ohne: s0.ohne.length });
    await p.evaluate(() => { location.hash = "#documents"; }); await p.locator("[data-sammelzeile=nachtrag]").waitFor(); const wort = await p.locator("[data-sammelzeile=nachtrag] [data-sz-satz]").innerText();
    await p.evaluate(() => { location.hash = "#cockpit"; }); await p.locator("[data-sammelzeile=nachtrag]").waitFor();
    soll(wort.includes(`${fehlt} Briefe sind noch keinem Vorgang zugeordnet`), { wort, fehlt });
    await p.locator("[data-sammelzeile=nachtrag] [data-sz-ansehen]").click(); const gruppe = p.locator("[data-sammelzeile=nachtrag] [data-sz-gruppe]").first(); await gruppe.locator("[data-sz-auf]").click();
    const g = await p.locator("[data-sammelzeile=nachtrag] [data-sz-gruppe]").count(), briefe = await gruppe.locator("[data-sz-eintrag]").count(); if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/zuordnen-1280.png` });
    await p.setViewportSize({ width: 360, height: 740 }); await p.waitForTimeout(500); if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/zuordnen-360.png` });
    const eng = await p.evaluate(() => ({ ueber: document.documentElement.scrollWidth - innerWidth, raus: [...document.querySelectorAll("[data-sammelzeile=nachtrag] button, [data-sammelzeile=nachtrag] input")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth || r.left < 0 || r.height > 32); }).length })); soll(eng.ueber <= 0 && !eng.raus, eng); await p.setViewportSize({ width: 1440, height: 1000 });
    await gruppe.locator('[data-sz-haken="gruppe"]').click(); const vor = await register(p); await p.locator("[data-sammelzeile=nachtrag] [data-sz-los]").click(); await p.locator("[data-sammelzeile=nachtrag] [data-sz-fertig]").waitFor();
    const s1 = await stand(p, "Gegenprobe"), nach = await register(p); soll(g === 4 && s1.vorgang === 24 - briefe && nach.rel - vor.rel >= fehlt - briefe, { g, briefe, vorgang: s1.vorgang, vor, nach });
    soll(nach.stand - vor.stand === 1, { vor, nach }); // genau EIN Schreiben
    await p.locator("[data-sammelzeile=nachtrag] [data-sz-zurueck]").click(); await p.locator("[data-sammelzeile=nachtrag] [data-sz-zurueckgenommen]").waitFor(); const s2 = await stand(p, "Gegenprobe"), z = await register(p);
    soll(s2.vorgang === s0.vorgang && z.rel === vor.rel && z.faelle === vor.faelle, { s2: s2.vorgang, z, vor });
    await p.locator("[data-sammelzeile=nachtrag] [data-sz-schliessen]").click(); await p.waitForFunction((b) => (document.querySelector("[data-sammelzeile=nachtrag] [data-sz-satz]")?.textContent || "").startsWith(`${b} Brief`), briefe);
    return `${fehlt} angeboten in ${g} Vorgängen, ${fehlt - briefe} zugeordnet und zurückgenommen; Zurückgenommenes wird nicht wieder angeboten, die ${briefe} Abgewählten schon`;
  });
  await step("Zeile schließen: für diese Briefe kommt sie auch nach dem Neuladen nicht wieder", async () => {
    const p = alt.page; await p.locator("[data-sammelzeile=nachtrag] [data-sz-schliessen]").click(); await p.reload({ waitUntil: "networkidle" }); await ready(p); await vaultFixture(p); await p.evaluate(() => { location.hash = "#documents"; }); await p.locator("[data-bibliothek-suche]").waitFor(); await p.waitForTimeout(1500);
    return soll(await p.locator("[data-sammelzeile=nachtrag]").count() === 0, "Zeile wieder da") && "keine Zeile";
  });
  // Allgemein (nicht nur Organizer): 14 Verknüpfungen gleichzeitig – jede muss ankommen
  const zugleich = (p, alt) => p.evaluate(async (alt) => { window.__registerVierAlt = alt; const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h), docs = d.documents.filter((x) => !x.aussortiert).slice(0, 14);
    const fall = await f.createLocalFamilyRecord(h, { recordType: "case", data: { title: `Zugleich ${alt}`, caseType: "Vorgang" }, source: "Probe" });
    const r = await Promise.allSettled(docs.map((x) => f.createLocalFamilyRelation(h, { fromType: "document", fromId: x.id, toType: "case", toId: fall.id, relationType: "gehört zu", source: "Probe", notes: null }))); window.__registerVierAlt = false;
    const n = await Promise.allSettled(Array.from({ length: alt ? 0 : 10 }, (_, i) => f.createLocalFamilyRecord(h, { recordType: "organisation", data: { name: `Zugleich GmbH ${i}` }, source: "Probe" })));
    const e = await f.readLocalVaultData(h); return { gewollt: docs.length, da: e.relations.filter((x) => x.toId === fall.id).length, abgewiesen: r.filter((x) => x.status === "rejected").length, firmen: e.records.filter((x) => /^Zugleich GmbH/.test(x.data.name || "")).length, kennungen: new Set(n.map((x) => x.value?.id)).size }; }, alt);
  await step("14 Verknüpfungen und 10 neue Einträge gleichzeitig: alle da, keine Kennung doppelt", async () => { const r = await zugleich(alt.page, false); return soll(r.gewollt === 14 && r.da === 14 && r.abgewiesen === 0 && r.firmen === 10 && r.kennungen === 10, r) && "14 von 14, 10 von 10"; });
  await step("Gegenprobe 2.28.142 (__registerVierAlt): nach vier Versuchen abgewiesen, Verknüpfungen fehlen", async () => { const r = await zugleich(alt.page, true); return soll(r.abgewiesen > 0 && r.da < 14, r) && `${r.da} von 14, ${r.abgewiesen} abgewiesen`; });
  await step("Dieselben Briefe noch einmal übergeben: nichts doppelt, die fehlenden Verknüpfungen kommen dazu", async () => {
    const fr = await organizer(alt.page), a = await uebergeben(fr, 24, "Gegenprobe"); soll(a.ok, a.text); await warteAuf(fr, 24); const s = await stand(alt.page, "Gegenprobe");
    return soll(s.docs === 24 && s.vorgang === 24 && s.absender === 24 && s.vorgaenge === 4 && s.firmen === 5, { ...s, ohne: s.ohne.length }) && "24 Unterlagen, 24 mit Vorgang, 4 Vorgänge";
  });
  await alt.page.close(); await ctx.close();
  const handy = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await step("Handy: Schlusssatz und „Ansehen“ passen in die Leiste, nichts läuft seitlich über", async () => {
    const p = await offen(handy), fr = await organizer(p); await uebergeben(fr, 3, "Handy"); await warteAuf(fr, 3); await p.locator("[data-organizer-ansehen]").waitFor();
    const r = await p.evaluate(() => { const k = document.querySelector("[data-organizer-ansehen]").getBoundingClientRect(), z = document.querySelector("[data-organizer-zurueck]").getBoundingClientRect(), m = document.querySelector("[data-organizer-meldung]").getBoundingClientRect(); return { b: innerWidth, k: [k.left, k.right, k.height], z: z.right, m: [m.left, m.right, m.width], ueber: document.documentElement.scrollWidth - innerWidth }; });
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/ansehen-360.png` });
    return soll(r.k[0] >= 0 && r.k[1] <= r.b && r.k[2] <= 32 && r.z <= r.b && r.m[1] <= r.b && r.m[2] > 120 && r.ueber <= 0, r) && "in der Breite";
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Organizer: Bestand, Verknüpfungen und Zahl nach der Übergabe (2.28.143)"));
