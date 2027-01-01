// 2.28.137 (Gerätefund Klaus 22.12.2026): „Termine, die ich als erledigt abgehakt habe, werden wieder als unerledigt reingepackt.“ Ursache: im Gerätekalender tragen
// alle Folgen einer Serie dieselbe Kennung – die ganze Serie hing an einem Datensatz, der bei jedem Holen auf eine andere Folge sprang. Gestellter Android-Kalender,
// erfundene Termine: holen → abhaken → noch einmal holen → Neustart → holen; eine Änderung hier geht nur an diese Folge und kommt ohne Frage zurück; alter Bestand
// wird repariert. Gegenprobe GEGEN=1: alter Stand (`__kalenderSerieAlt`), GEGEN=2: Stand #470 (`__kalenderEigeneAlt`).
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, soll, fail, footer } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const GEGEN = process.env.GEGEN === "1";
const TAG = 86400000, um18 = (n) => { const d = new Date(Date.now() + n * TAG); d.setHours(18, 0, 0, 0); return d.getTime(); };
const geraet = `(() => {
  const basis = ${JSON.stringify([-14, -7, 0, 7, 14].map(um18))}, mem = () => JSON.parse(localStorage.getItem("probe-geraet") || '{"geaendert":{},"geschrieben":[]}'), merk = (m) => localStorage.setItem("probe-geraet", JSON.stringify(m));
  window.Capacitor.Plugins.FamilienakteKalender = {
    zustand: async () => ({ erlaubt: true }), erlauben: async () => ({ erlaubt: true }), entfernen: async () => ({ entfernt: true }),
    kalender: async () => ({ kalender: [{ id: "3", name: "Familie", konto: "Mein Gerät", haupt: true }] }),
    lesen: async () => { const g = mem().geaendert; return { termine: [...basis.map((b) => { const id = "12#" + b, x = g[id] || {}; return { eintragId: id, titel: x.titel || "Turnen", beginn: x.beginn || b, ende: x.ende || b + 3600000, ganztags: false }; }), { eintragId: "40", titel: g["40"]?.titel || "Zahnarzt", beginn: g["40"]?.beginn || basis[3] + 7200000, ende: g["40"]?.ende || basis[3] + 9000000, ganztags: false }] }; },
    nachsehen: async ({ nummern }) => { const { termine } = await window.Capacitor.Plugins.FamilienakteKalender.lesen(); return { termine: nummern.flatMap((nummer) => termine.filter((x) => x.eintragId === nummer).map((x) => ({ ...x, nummer, kalenderId: "3" }))) }; }, // wie das Plugin seit 2.28.157
    schreiben: async (a) => { const m = mem(); m.geschrieben.push(a); if (a.eintragId) m.geaendert[a.eintragId] = a; merk(m); return { eintragId: a.eintragId || "99" }; },
  };
  if (localStorage.getItem("probe-verbunden")) localStorage.setItem("familienakte-kalender-v1", localStorage.getItem("familienakte-kalender-v1") || JSON.stringify({ anbieter: "geraet", kalenderId: "3", kalenderName: "Familie", erinnerungen: ["1d"], einlesen: { an: true, kalender: [{ id: "3", name: "Familie" }], staende: {} } }));
  ${GEGEN ? "window.__kalenderSerieAlt = true;" : ""}${process.env.GEGEN === "2" ? "window.__kalenderEigeneAlt = true;" : ""}
})();`;
const app = await startApp(), browser = await launchBrowser();
const tag = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const oeffnen = async (ctx) => { const page = await ctx.newPage(); page.setDefaultTimeout(30000); const errors = collectErrors(page); await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page); return { page, errors }; };
const termine = (page) => page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records.filter((r) => r.data.kalenderQuelle).map((r) => ({ id: r.id, titel: r.data.title, tag: r.data.dueAt, zeit: r.data.dueTime, status: r.status, eintrag: r.data.kalenderQuelle.eintragId })).sort((a, b) => a.tag.localeCompare(b.tag) || a.titel.localeCompare(b.titel)); });
const holen = async (page) => { await page.locator("[data-aktualisieren]").first().click(); await page.waitForFunction(() => /Kalender abgeglichen|entscheiden/.test([...document.querySelectorAll("[aria-live]")].map((e) => e.textContent).join(" ")), null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(700); };
const status = (page, id, s) => page.evaluate(async ([id, s]) => { const f = window.__vaultFixture; await f.updateLocalScheduleStatus(await f.browserVault(), id, s); }, [id, s]);
const kurz = (l) => l.map((t) => `${t.titel} ${t.tag.slice(5)} ${t.status}`).join(" · ");
try {
  const ctx = await browser.newContext({ ...DESKTOP, timezoneId: Intl.DateTimeFormat().resolvedOptions().timeZone });
  await ctx.addInitScript(capacitorStub); await ctx.addInitScript(geraet);
  let { page, errors } = await oeffnen(ctx), heute;
  await page.evaluate(() => localStorage.setItem("probe-verbunden", "1")); await page.close(); ({ page, errors } = await oeffnen(ctx)); // erst jetzt ist der Kalender verbunden
  await step("Holen: heute und jede kommende Folge ist ein eigener Termin, vergangene kommen nicht nachträglich als offen", async () => {
    await holen(page); const t = await termine(page); heute = t.find((x) => x.titel === "Turnen" && x.tag === tag(Date.now()));
    return soll(t.filter((x) => x.titel === "Turnen").length === 3 && t.filter((x) => x.titel === "Zahnarzt").length === 1 && heute && t.every((x) => x.status === "offen"), t) && kurz(t);
  });
  await step("Abhaken und dreimal holen: die Folge bleibt erledigt an ihrem Tag, nichts Neues", async () => {
    const vor = await termine(page); await status(page, (heute || vor.find((x) => x.titel === "Turnen")).id, "erledigt");
    for (let i = 0; i < 3; i++) await holen(page);
    const t = await termine(page), da = t.filter((x) => x.tag === tag(Date.now()));
    return soll(t.length === vor.length && da.length === 1 && da[0].status === "erledigt" && t.filter((x) => x.status === "offen").length === vor.length - 1, t) && kurz(t);
  });
  await step("Nach dem Neustart holen: weiter erledigt, kein zweiter Termin", async () => {
    const vor = await termine(page); await page.close(); ({ page, errors } = await oeffnen(ctx)); await holen(page); const t = await termine(page);
    return soll(JSON.stringify(t) === JSON.stringify(vor) && t.filter((x) => x.tag === tag(Date.now()) && x.status === "erledigt").length === 1, { vor, t }) && kurz(t);
  });
  await step("Eine Folge hier ändern: geht nur mit ihrer Kennung hinaus und kommt ohne Frage zurück", async () => {
    const vor = await termine(page), z = vor.find((x) => x.titel === "Turnen" && x.tag === tag(um18(7)));
    await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.updateLocalScheduleTermin(await f.browserVault(), id, { title: "Turnen (Halle 2)" }); }, z.id);
    await holen(page); await holen(page);
    const g = await page.evaluate(() => JSON.parse(localStorage.getItem("probe-geraet")).geschrieben), t = await termine(page), frage = await page.locator("[data-kalender-hol-konflikte]").count();
    return soll(g.length === 1 && g[0].eintragId === `12#${um18(7)}` && g[0].titel === "Turnen (Halle 2)" && !("beschreibung" in g[0]) && frage === 0 && t.filter((x) => x.titel === "Turnen (Halle 2)").length === 1 && t.length === vor.length, { g, frage, t }) && `${g.length} Mal geschrieben (${g[0].eintragId.slice(0, 5)}…), keine Frage`;
  });
  await step("Zweimal hier geändert, dazwischen nur hinausgeschrieben: beide Änderungen gehen hinaus, keine Frage", async () => {
    await page.evaluate(() => { const m = JSON.parse(localStorage.getItem("probe-geraet")); m.geschrieben = []; localStorage.setItem("probe-geraet", JSON.stringify(m)); });
    // wie der Nutzer: über den Stift. Die App schreibt jede Änderung selbst hinaus; geholt wird dazwischen nicht (kein ⟳).
    const z = (await termine(page)).find((x) => x.titel === "Zahnarzt"), geschrieben = () => page.evaluate(() => JSON.parse(localStorage.getItem("probe-geraet")).geschrieben.map((x) => x.titel));
    await footer(page, "Fristen und Aufgaben"); const zeile = page.locator(`#termin-${z.id}`); await zeile.locator("[data-termin-auge]").click();
    for (const [i, titel] of ["Zahnarzt früh", "Zahnarzt spät"].entries()) {
      await zeile.locator("[data-termin-aendern]").click(); const d = page.locator("[data-termin-bearbeiten]"); await d.waitFor();
      await d.locator("[data-tb-titel]").fill(titel); await d.locator("[data-tb-speichern]").click(); await d.waitFor({ state: "detached" });
      for (let n = 0; n < 60 && (await geschrieben()).length <= i; n++) await page.waitForTimeout(100);
      await page.waitForTimeout(400);
    }
    const g = await geschrieben(); await footer(page, "Startseite"); await holen(page); const frage = await page.locator("[data-kalender-hol-konflikte]").count();
    return soll(JSON.stringify(g) === '["Zahnarzt früh","Zahnarzt spät"]' && !frage, { g, frage }) && g.join(" → ");
  });
  await step("Alter Bestand (ein Datensatz für die ganze Serie, abgehakt, in die Zukunft gesprungen): gehört wieder zu heute, die übrigen Folgen sind offen", async () => {
    await page.evaluate(async (zukunft) => {
      const f = window.__vaultFixture, h = await f.browserVault(), d = await f.readLocalVaultData(h), serie = d.records.filter((r) => /^12#/.test(r.data.kalenderQuelle?.eintragId || ""));
      const dir = await (await h.getDirectoryHandle("Me_Myself_and_I_Familienakte")).getDirectoryHandle("00_Register"), fh = await dir.getFileHandle("Familienakte_Register.json"), reg = JSON.parse(await (await fh.getFile()).text());
      const erster = reg.records.find((r) => r.id === serie[0].id); reg.records = reg.records.filter((r) => !serie.slice(1).some((x) => x.id === r.id));
      Object.assign(erster, { status: "erledigt" }); Object.assign(erster.data, { title: "Turnen", dueAt: zukunft }); erster.data.kalenderQuelle.eintragId = "12"; for (const k of erster.data.kalender || []) k.eintragId = "12"; reg.kalenderErledigt = [];
      const w = await fh.createWritable(); await w.write(JSON.stringify(reg)); await w.close();
      localStorage.setItem("probe-geraet", '{"geaendert":{},"geschrieben":[]}');
    }, tag(um18(14)));
    await holen(page); const t = (await termine(page)).filter((x) => x.titel === "Turnen");
    return soll(t.length === 3 && t[0].tag === tag(Date.now()) && t[0].status === "erledigt" && t.slice(1).every((x) => x.status === "offen") && t.every((x) => /^12#/.test(x.eintrag)), t) && kurz(t);
  });
  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors));
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Kalender: Serien und Abgehaktes (2.28.137)"));
