// 2.28.144 „Auch geschrieben als“ und „Sind das dieselbe Person?“ (Klaus 24.12.2026): Schreibweise eintragen → Suche findet die Person darüber; zusammenlegen →
// alle Verknüpfungen (Unterlage, Termin „für wen“) ziehen um, Rückgängig stellt genau den Stand davor her; „Nein“ bleibt nach Neustart gemerkt.
// Gegenproben: ohne Schreibweise findet die Suche nichts; anderes Geburtsdatum → keine Frage. 360 und 1280. Alle Personen erfunden.
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, fail, collectErrors } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { mkdirSync } from "node:fs";
const app = await startApp(), browser = await launchBrowser(), FOTOS = process.env.FOTOS; if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const HANDY = { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true };
const stand = (p) => p.evaluate(async () => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault()), leute = d.records.filter((r) => r.recordType === "person" && /Mustermann|Probst/.test(r.data.displayName)).sort((a, b) => a.id.localeCompare(b.id));
  return { leute: leute.map((r) => ({ id: r.id, name: r.data.displayName, auchAls: r.data.auchAls || [], status: r.status, tel: r.data.phone || "", nein: (r.data.nichtGleich || []).length })), rel: d.relations.filter((r) => leute.some((l) => l.id === r.toId || l.id === r.fromId)).map((r) => `${r.fromId}>${r.toId}`).sort(), fuer: d.records.filter((r) => (r.data.fuer || []).some((x) => leute.some((l) => l.id === x))).map((r) => r.data.fuer.join()) }; });
const suchen = async (p, wort) => { await p.locator(".site-brand").first().click(); const f = p.locator(".global-search input"); await f.fill(wort); await f.press("Enter"); await p.waitForTimeout(900); return p.evaluate(() => /Alles zu Max Mustermann/.test(document.body.innerText)); };
try {
  for (const [bn, format] of [["1280", DESKTOP], ["360", HANDY]]) {
    const ctx = await browser.newContext({ ...format, serviceWorkers: "block" }), p = await ctx.newPage(); p.setDefaultTimeout(20000); const errors = collectErrors(p);
    await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await vaultFixture(p);
    await p.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), neu = (data) => f.createLocalFamilyRecord(h, { recordType: "person", data, status: "aktiv", source: "Probe", notes: null });
      const a = await neu({ displayName: "Max Mustermann", street: "Lindenweg 7", city: "Kiel" }), b = await neu({ displayName: "Max Peter Mustermann", phone: "0431 123456" }); await neu({ displayName: "Lea Probst", birthDate: "1950-01-01" }); await neu({ displayName: "Lea Maria Probst", birthDate: "1985-02-02" });
      for (const [n, wer] of [["Brief A.txt", a], ["Brief B.txt", b]]) await f.saveLocalDocument(h, new File([`Erfunden ${n}`], n, { type: "text/plain" }), { category: "Korrespondenz", documentDate: null, notes: null, assignmentLinks: [{ toType: "person", toId: wer.id, relationType: "betrifft" }] });
      await f.createLocalFamilyRecord(h, { recordType: "deadline", data: { title: "Erfundener Termin", dueDate: "2036-05-04", fuer: [b.id] }, status: "offen", source: "Probe", notes: null }); });
    await p.reload({ waitUntil: "networkidle" }); await ready(p); await vaultFixture(p); const vor = await stand(p), [A, B] = vor.leute.filter((x) => /Mustermann/.test(x.name)).map((x) => x.id);
    await step(`${bn}: „Auch geschrieben als“ mit „/“ eintragen → zwei Schildchen, Anzeigename bleibt; Suche nach der Schreibweise findet die Person (vorher nicht)`, async () => {
      const vorher = await suchen(p, "Mäxchen Beispielmann"); await footer(p, "Personen"); await p.locator('[data-person-zeile="Max Mustermann"]').click(); const f = p.locator("[data-schreibweise-feld]"); await f.scrollIntoViewIfNeeded(); await f.fill("Mäxchen Beispielmann / Max Mustermann / M. Mustermann-Alt"); await p.locator("[data-schreibweise-dazu]").click(); await p.locator('[data-schreibweise="M. Mustermann-Alt"]').waitFor();
      if (FOTOS) await p.screenshot({ path: `${FOTOS}/schreibweisen-${bn}.png` }); const s = await stand(p), nachher = await suchen(p, "Mäxchen Beispielmann"); return soll(!vorher && nachher && s.leute.find((x) => x.id === A).auchAls.join("|") === "Mäxchen Beispielmann|M. Mustermann-Alt" && s.leute.find((x) => x.id === A).name === "Max Mustermann", { vorher, nachher, s: s.leute });
    });
    await step(`${bn}: Schreibweise wieder entfernen`, async () => { await footer(p, "Personen"); await p.locator('[data-person-zeile="Max Mustermann"]').click(); await p.locator('[data-schreibweise="M. Mustermann-Alt"] button').click(); await p.locator('[data-schreibweise="M. Mustermann-Alt"]').waitFor({ state: "detached" }); const s = await stand(p); return soll(s.leute.find((x) => x.id === A).auchAls.join() === "Mäxchen Beispielmann", s.leute); });
    const ausgang = await stand(p);
    await step(`${bn}: „Sind das dieselbe Person?“ fragt nur für Max (Lea hat zwei Geburtsdaten); nichts ist von selbst zusammengelegt`, async () => { const k = p.locator("[data-person-doppelt]"); await k.waitFor(); const t = await k.innerText(); if (FOTOS) await p.screenshot({ path: `${FOTOS}/person-doppelt-${bn}.png` }); return soll(/Max Mustermann \/ Max Peter Mustermann/.test(t) && !/Lea/.test(t) && await k.getAttribute("data-person-doppelt") === "1" && ausgang.leute.filter((x) => x.status === "archiviert").length === 0, t); });
    await step(`${bn}: „Zusammenlegen“ → eine Person, beide Briefe und der Termin hängen an ihr, Telefon kommt dazu, der andere Name ist Schreibweise`, async () => {
      await p.locator("[data-person-zusammenlegen]").click(); await p.locator("[data-person-zusammen-fertig]").waitFor(); const s = await stand(p), a = s.leute.find((x) => x.id === A), b = s.leute.find((x) => x.id === B);
      return soll(a.status === "aktiv" && b.status === "archiviert" && a.auchAls.join("|") === "Mäxchen Beispielmann|Max Peter Mustermann" && a.tel === "0431 123456" && s.rel.length === 2 && s.rel.every((r) => r.includes(A) && !r.includes(B)) && s.fuer.join() === A && !await p.locator('[data-person-zeile="Max Peter Mustermann"]').count(), s);
    });
    await step(`${bn}: „Rückgängig“ → genau der Stand davor (Namen, Telefon, Verknüpfungen, Termin)`, async () => { await p.locator("[data-person-zusammen-zurueck]").click(); await p.locator('[data-person-zeile="Max Peter Mustermann"]').waitFor(); const s = await stand(p); return soll(JSON.stringify(s) === JSON.stringify(ausgang), { s, ausgang }); });
    await step(`${bn}: „Nein, zwei Personen“ → Frage weg, auch nach dem Neustart`, async () => { await p.locator("[data-person-nicht-gleich]").click(); await p.locator("[data-person-doppelt]").waitFor({ state: "detached" }); await p.reload({ waitUntil: "networkidle" }); await ready(p); await vaultFixture(p); await footer(p, "Personen"); await p.locator('[data-person-zeile="Max Mustermann"]').waitFor(); await p.waitForTimeout(300); const s = await stand(p); return soll(!await p.locator("[data-person-doppelt]").count() && s.leute.filter((x) => /Muster/.test(x.name)).every((x) => x.nein === 1 && x.status === "aktiv"), s.leute); });
    await step(`${bn}: nichts läuft seitlich über, keine Seitenfehler`, async () => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); return soll(o <= 0 && !errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, { o, errors }); });
    await ctx.close();
  }
} catch (e) { fail("Ablauf", String(e?.stack || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Schreibweisen je Person (2.28.144)"));
