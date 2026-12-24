// Gerätetest 2.28.106 (Klaus 08.12.2026), gebaut für 2.28.107 – je Punkt Probe und Gegenprobe:
// Fund 7: aus dem Pro-Tresor wird von selbst abgeholt, egal welche Mail-Wahl gilt (hier „eigen“); nur der Haken „von selbst abholen“
//         schaltet es aus. Pro-Tresor gestellt wie in email-wege (Capacitor-Hülle mit FamilienakteTresor).
// Fund 8: Holen aus dem Kalender ist ab Werk an, sobald ein Kalender verbunden ist (Google gestellt wie in kalender-einlesen); ⟳ im
//         blauen Feld und neben „Notizen“ am Kalender; ⟳ meldet; ein Termin hier und im Kalender geändert → ⟳ öffnet die Fragen direkt.
//         Der Knopf „neue Fassung laden“ der Web-App trägt ein anderes Zeichen als ⟳.
// Fund 9 (Nebenbefund): Termine holen bricht nicht mehr mit „zwischenzeitlich geändert“ ab, wenn gleichzeitig ins Register geschrieben
//         wird (beiKonfliktErneut). Gegenprobe ohne die Wiederholung (im Browser gebündelt).
// Alle Daten erfunden.
import { readFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors, footer, internetAn, fail, ROOT } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

// Meldungen der Leiste oben gehen nach einigen Sekunden; die Probe sammelt jede gezeigte Zeile.
const meldungenSammeln = () => {
  window.__meldungen = [];
  setInterval(() => { document.querySelectorAll("[aria-live]").forEach((e) => { const t = (e.textContent || "").trim(); if (t && !window.__meldungen.includes(t)) window.__meldungen.push(t); }); }, 120);
};
const warteMeldung = (page, re, timeout = 30000) => page.waitForFunction((q) => window.__meldungen.some((t) => new RegExp(q).test(t)), re.source, { timeout })
  .catch(async () => { throw new Error(`Meldung ${re} fehlt; gesehen: ${(await page.evaluate(() => window.__meldungen)).join(" | ").slice(0, 400)}`); });

// Pro-Tresor gestellt: eine Übergabe (Mail aus Private Brain Pro) wartet im Fach „eingang-familienakte“.
const tresorStub = () => {
  const eml = "From: hausverwaltung@beispiel.invalid\r\nTo: nutzer@beispiel.invalid\r\nSubject: Nebenkosten Probe\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nErfundene Abrechnung zur Probe.\r\n";
  const bytes = new TextEncoder().encode(eml);
  const S = window.__tresor = { geholt: 0, quittiert: 0, gelistet: 0 };
  const b64 = btoa(String.fromCharCode(...bytes));
  const vertrag = async () => ({ vertrag: "familienakte-uebergabe/1", id: "tresor-probe-1", quelle: "private-brain", ziel: "familienakte", dokumentId: "probe-1", name: "Nebenkosten Probe.eml", mime: "message/rfc822", groesse: bytes.length,
    sha256: [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((x) => x.toString(16).padStart(2, "0")).join("") });
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: "offen", id: "tresor-probe", uebergaben: true }),
    uebergabeEingang: async () => { S.gelistet++; return { items: S.quittiert ? [] : [{ entryId: "p-1", vertrag: await vertrag() }] }; },
    uebergabeLesen: async () => { S.geholt++; return { vertrag: await vertrag(), data: b64 }; },
    uebergabeQuittieren: async () => { S.quittiert++; return { stand: "im-eingang" }; },
    uebergabeStand: async () => ({ bestaetigt: false }),
  };
};
const eingangLesen = (page) => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains("eingang")) { db.close(); ok([]); return; } const t = db.transaction("eingang"); const a = t.objectStore("eingang").getAll(); t.oncomplete = () => { db.close(); ok(a.result.map((e) => e.file?.name)); }; }; r.onerror = () => ok([]); }));

const anmeldung = `
  window.FamilienakteKalenderKonten = { googleWeb: "probe-web.apps.googleusercontent.com", microsoft: "" };
  window.open = (url) => {
    const u = new URL(url); const state = u.searchParams.get("state");
    setTimeout(() => { const k = new BroadcastChannel("familienakte-kalender-anmeldung"); k.postMessage({ state, accessToken: "probe-zugang", expiresIn: "3600", code: null, error: null }); k.close(); }, 50);
    return { close() {} };
  };
`;

const app = await startApp();
const browser = await launchBrowser();
try {
  // ---------- Fund 7: Tresor abholen unabhängig von der Mail-Wahl ----------
  const fund7 = async (brainAuto) => {
    const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
    await context.addInitScript(capacitorStub);
    await context.addInitScript(tresorStub);
    await context.addInitScript(meldungenSammeln);
    // Mail-Wahl „eigenes Mail-Programm“ – derselbe Speicher wie die App (lib/mail-wege.ts, MAIL_WAHL_SCHLUESSEL).
    await context.addInitScript((auto) => { localStorage.setItem("familienakte-mail-wahl-v1", JSON.stringify({ empfang: "eigen", versand: "mailapp", brainAuto: auto })); }, brainAuto);
    const page = await context.newPage(); page.setDefaultTimeout(15000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    return { context, page, errors };
  };
  {
    const { context, page, errors } = await fund7(true);
    await step("Fund 7: Mail-Wahl „eigen“ – die Übergabe im Pro-Tresor kommt von selbst in den Eingang, Meldung „aus dem Tresor in den Eingang geholt“", async () => {
      await page.waitForFunction(() => window.__tresor.quittiert >= 1, null, { timeout: 40000 });
      await warteMeldung(page, /1 aus dem Tresor in den Eingang geholt/);
      const e = await eingangLesen(page);
      const wahl = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-mail-wahl-v1") || "{}").empfang);
      return soll(wahl === "eigen" && e.filter((n) => n === "Nebenkosten Probe.eml").length === 1, { wahl, e }) && "Nebenkosten Probe.eml im Eingang, einmal quittiert";
    });
    await step("Fund 7: Haken „Aus dem Pro-Tresor von selbst abholen“ steht auch bei der Wahl „eigen“ (angehakt)", async () => {
      await page.evaluate(() => { location.hash = "inbox"; });
      const haken = page.locator("[data-mail-brain-auto] input"); await haken.waitFor();
      return soll(await haken.isChecked() && !(await page.locator("[data-mail-brain-jetzt]").count()), "Haken fehlt oder nicht angehakt") && "sichtbar, an";
    });
    await step("Fund 7: keine Seitenfehler", async () => soll(!errors.filter((x) => !/Failed to load resource|ERR_/.test(x)).length, errors));
    await context.close();
  }
  {
    const { context, page } = await fund7(false);
    await step("Fund 7 Gegenprobe: Haken aus (brainAuto false) → nach Start und 14 s nichts abgeholt, Eingang ohne die Übergabe", async () => {
      await page.waitForTimeout(14000);
      const s = await page.evaluate(() => window.__tresor);
      const e = await eingangLesen(page);
      const gemeldet = await page.evaluate(() => window.__meldungen.some((t) => /aus dem Tresor in den Eingang geholt/.test(t)));
      return soll(s.geholt === 0 && s.quittiert === 0 && !e.includes("Nebenkosten Probe.eml") && !gemeldet, { s, e, gemeldet }) && "nichts geholt";
    });
    await context.close();
  }

  // ---------- Fund 8: Kalender holt ab Werk, ⟳ ----------
  const context = await browser.newContext({ ...DESKTOP, timezoneId: "Europe/Berlin" });
  await context.addInitScript(anmeldung);
  await context.addInitScript(meldungenSammeln);
  const google = { laeufe: [], antwort: { items: [], nextSyncToken: "tok1" }, puts: [] };
  await context.route("https://www.googleapis.com/calendar/v3/**", async (route) => {
    const r = route.request(), url = new URL(r.url());
    if (r.headers().authorization !== "Bearer probe-zugang") return route.fulfill({ status: 401, body: "{}" });
    if (url.pathname.endsWith("/calendarList")) return route.fulfill({ json: { items: [{ id: "primary", summary: "Familie", primary: true }, { id: "arbeit@group", summary: "Arbeit" }] } });
    if (r.method() === "GET" && /\/events$/.test(url.pathname)) { google.laeufe.push({ sync: url.searchParams.get("syncToken") }); return route.fulfill({ json: google.antwort }); }
    if (r.method() === "PATCH") { google.puts.push({ id: url.pathname.split("/").pop(), body: r.postDataJSON() }); return route.fulfill({ json: { id: url.pathname.split("/").pop() } }); }
    if (r.method() === "POST") return route.fulfill({ json: { id: `ev-${Date.now()}` } });
    if (r.method() === "GET" && url.pathname.includes("/events/")) return route.fulfill({ json: { id: url.pathname.split("/").pop(), status: "confirmed" } });
    return route.fulfill({ status: 404, body: "{}" });
  });
  const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await internetAn(page);
  const einst = () => page.evaluate(() => JSON.parse(localStorage.getItem("familienakte-kalender-v1") || "null"));
  const register = () => page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).records.filter((r) => r.recordType === "deadline"); });
  const fertig = (sel) => page.waitForFunction((s) => document.querySelector(s)?.getAttribute("data-aktualisieren") === "bereit", sel, { timeout: 30000 });

  await step("Fund 8: Google verbinden → „Termine holen“ ist ab Werk an, vorgewählt der verbundene Kalender (gespeichert)", async () => {
    await footer(page, "Fristen und Aufgaben");
    const karte = page.locator("[data-kalender-karte]");
    if (!(await karte.evaluate((e) => e.open))) await karte.locator("summary").first().click();
    await karte.locator("[data-kalender-anbieter-wahl]").selectOption("google");
    await karte.locator("[data-kalender-liste]").waitFor({ timeout: 10000 });
    await karte.locator("button", { hasText: "Diesen Kalender verwenden" }).click();
    await karte.locator('[data-kalender-holen="an"]').waitFor({ timeout: 10000 });
    const e = await einst();
    return soll(e?.einlesen?.an === true && e.einlesen.kalender.map((k) => k.id).join() === "primary", e?.einlesen) && "einlesen.an = true, Kalender „Familie“";
  });

  await step("Fund 8: ⟳ steht am Kalender neben „Notizen“ und im blauen Feld der Startseite", async () => {
    await page.locator("[data-mein-kalender-knopf]").click();
    await page.locator("#mein-kalender[data-mk-bereit]").waitFor();
    const k = page.locator("#mein-kalender [data-aktualisieren]");
    const nebenNotizen = await k.evaluate((el) => !!el.parentElement?.querySelector("[data-mk-notizen]"));
    const kal = await k.isVisible();
    await page.locator(".site-brand").click();
    const hero = await page.locator("[data-hero] [data-aktualisieren]").isVisible();
    return soll(kal && nebenNotizen && hero, { kal, nebenNotizen, hero }) && "Kalender (neben Notizen) und Startseite";
  });

  await step("Fund 8: ⟳ im blauen Feld meldet (Kalender abgeglichen) und öffnet ohne Unterschiede keine Fragen", async () => {
    await page.evaluate(() => { window.__meldungen.length = 0; });
    await page.locator("[data-hero] [data-aktualisieren]").click();
    await fertig("[data-hero] [data-aktualisieren]");
    await warteMeldung(page, /Kalender abgeglichen|Alles aktuell/);
    const t = await page.evaluate(() => window.__meldungen.join(" | "));
    return soll(!(await page.locator("[data-kalender-hol-konflikte]").count()), "Fragen offen") && t.slice(0, 120);
  });

  let probeId = null;
  await step("Fund 8: ⟳ am Kalender holt einen neuen Termin aus Google sofort in die Akte", async () => {
    google.antwort = { items: [{ id: "g-probe", summary: "Wasserzähler ablesen", start: { dateTime: "2036-12-18T09:00:00Z" }, end: { dateTime: "2036-12-18T09:30:00Z" }, updated: "2026-12-08T08:00:00Z" }], nextSyncToken: "tok2" };
    await page.evaluate(() => { window.__meldungen.length = 0; });
    await page.locator("[data-mein-kalender-knopf]").click();
    await page.locator("#mein-kalender [data-aktualisieren]").click();
    await fertig("#mein-kalender [data-aktualisieren]");
    await warteMeldung(page, /Geholt: .*1 neu|1 neu/);
    const r = (await register()).find((x) => x.data?.kalenderQuelle?.eintragId === "g-probe");
    probeId = r?.id;
    return soll(r && r.data.title === "Wasserzähler ablesen", r?.data) && `Frist ${r.id}`;
  });

  await step("Fund 8: hier und im Kalender geändert → ⟳ im blauen Feld öffnet die Fragen direkt; Wahl wird übernommen", async () => {
    await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.updateLocalScheduleTermin(await f.browserVault(), id, { title: "Wasserzähler ablesen (Keller)" }); }, probeId);
    google.antwort = { items: [{ id: "g-probe", summary: "Wasserzähler ablesen 10 Uhr", start: { dateTime: "2036-12-18T09:00:00Z" }, end: { dateTime: "2036-12-18T09:30:00Z" }, updated: new Date(Date.now() + 60000).toISOString() }], nextSyncToken: "tok3" };
    await page.locator(".site-brand").click();
    await page.locator("[data-hero] [data-aktualisieren]").click();
    const frage = page.locator("[data-kalender-hol-konflikte]"); await frage.waitFor({ timeout: 30000 });
    const text = (await frage.innerText()).replace(/\s+/g, " ");
    soll(/Wasserzähler ablesen \(Keller\)/.test(text) && /Wasserzähler ablesen 10 Uhr/.test(text), text.slice(0, 300));
    await frage.locator("[data-kalender-hol-los]").click(); await frage.waitFor({ state: "detached", timeout: 30000 });
    const nach = (await register()).find((x) => x.id === probeId);
    return soll(nach.data.title === "Wasserzähler ablesen 10 Uhr", nach.data) && "Fragen direkt offen, jüngere Fassung (Kalender) übernommen";
  });

  await step("2.28.137: „Fassung der Akte“ gewählt → sie geht in den Kalender; die Änderung dort wurde vor der Frage nicht überschrieben", async () => {
    await page.evaluate(async (id) => { const f = window.__vaultFixture; await f.updateLocalScheduleTermin(await f.browserVault(), id, { title: "Wasserzähler ablesen (Bad)" }); }, probeId);
    google.puts = []; google.antwort = { items: [{ id: "g-probe", summary: "Wasserzähler ablesen 11 Uhr", start: { dateTime: "2036-12-18T10:00:00Z" }, end: { dateTime: "2036-12-18T10:30:00Z" }, updated: new Date(Date.now() + 60000).toISOString() }], nextSyncToken: "tok4" };
    await page.locator("[data-hero] [data-aktualisieren]").click();
    const frage = page.locator("[data-kalender-hol-konflikte]"); await frage.waitFor({ timeout: 30000 }); const vorher = google.puts.length;
    await frage.locator("[data-kalender-hol-konflikt] input").first().check(); await frage.locator("[data-kalender-hol-los]").click(); await frage.waitFor({ state: "detached", timeout: 30000 });
    google.antwort = { items: [], nextSyncToken: "tok5" }; await page.locator("[data-hero] [data-aktualisieren]").click();
    for (let i = 0; i < 100 && !google.puts.length; i++) await page.waitForTimeout(100);
    return soll(vorher === 0 && google.puts.length >= 1 && google.puts[0].id === "g-probe" && google.puts[0].body.summary === "Wasserzähler ablesen (Bad)", { vorher, puts: google.puts }) && `erst gefragt, dann geschrieben: „${google.puts[0].body.summary}“`;
  });

  await step("Fund 8: „neue Fassung laden“ (Web-App) trägt ein anderes Zeichen als ⟳", async () => {
    const r = await page.evaluate(() => ({ pwa: document.querySelector("[data-pwa-aktualisieren] svg")?.getAttribute("class") || "", start: document.querySelector("[data-hero] [data-aktualisieren] svg")?.getAttribute("class") || "", name: document.querySelector("[data-pwa-aktualisieren]")?.getAttribute("aria-label") }));
    return soll(/lucide-cloud-download/.test(r.pwa) && /lucide-refresh/.test(r.start) && r.pwa !== r.start && r.name === "Neue Fassung der App laden", r) && `${r.pwa.split(" ").find((c) => c.startsWith("lucide-") && c !== "lucide-icon") || r.pwa} ≠ ${r.start.split(" ").find((c) => c.startsWith("lucide-") && c !== "lucide-icon") || r.start}`;
  });

  // ---------- Fund 9 (Nebenbefund): Termine holen bei gleichzeitigem Schreiben ins Register ----------
  // Drei Holläufe (je ein Termin) und eine Änderung an einer Frist schreiben gleichzeitig ins Register – fünf Runden. Gegenprobe: derselbe
  // Lauf mit dem Stand vor der Änderung (aus git) bricht mit „zwischenzeitlich … geändert“ ab.
  const parallel = (modul, runde) => page.evaluate(async ({ modul, runde }) => {
    const f = window[modul], h = await f.browserVault();
    const frist = (await f.readLocalVaultData(h)).records.find((r) => r.recordType === "deadline" && r.status !== "archiviert");
    const tags = [0, 1, 2].map((i) => `${modul}-${runde}-${i}-${Date.now()}`);
    const holen = tags.map((tag) => f.kalenderTermineEinlesen(h, [{ art: "anlegen", termin: { eintragId: `par-${tag}`, kalenderId: "primary", titel: `Parallel ${tag}`, beginn: "2026-12-21", ganztags: true }, felder: { title: `Parallel ${tag}`, dueAt: "2026-12-21", dueTime: null } }], "google", "Familie"));
    const andere = frist ? [window.__vaultFixture.updateLocalScheduleTermin(h, frist.id, { title: `${frist.data.title.replace(/ · Runde \d+$/, "")} · Runde ${runde}` })] : [];
    const r = (await Promise.allSettled([...holen, ...andere])).slice(0, 3);
    const titel = new Set((await f.readLocalVaultData(h)).records.map((x) => x.data?.title));
    return { ok: r.filter((x) => x.status === "fulfilled").length, fehler: r.filter((x) => x.status === "rejected").map((x) => String(x.reason?.message || x.reason).slice(0, 90)), da: tags.filter((t) => titel.has(`Parallel ${t}`)).length };
  }, { modul, runde });
  await step("Fund 9: Termine holen mit gleichzeitigem Schreiben ins Register – fünf Runden, jeder Hollauf kommt an, kein „zwischenzeitlich geändert“", async () => {
    const ergebnisse = []; for (let i = 0; i < 5; i++) ergebnisse.push(await parallel("__vaultFixture", i));
    return soll(ergebnisse.every((e) => e.ok === 3 && e.da === 3), ergebnisse) && "5 Runden × 3 Holläufe, alle geholt";
  });
  await step("Fund 9 Gegenprobe: ohne Wiederholung (Stand vor der Änderung) bricht unter denselben Bedingungen mit „zwischenzeitlich geändert“ ab", async () => {
    // Stand vor der Änderung: derselbe Code, nur ohne beiKonfliktErneut um kalenderTermineEinlesen (unabhängig von der git-Tiefe der CI).
    const neu = readFileSync(path.join(ROOT, "app/local-vault.ts"), "utf8");
    const mitWiederholung = "return beiKonfliktErneut(() => kalenderTermineEinlesenEinmal(handle, schritte, anbieter, kalenderName, wahl));";
    soll(neu.includes(mitWiederholung), "Wiederholung um kalenderTermineEinlesen nicht gefunden – Gegenprobe nicht möglich");
    const altQuelle = neu.replace(mitWiederholung, "return kalenderTermineEinlesenEinmal(handle, schritte, anbieter, kalenderName, wahl);");
    const quelle = (await build({ stdin: { contents: 'export * from "./app/local-vault.ts";', resolveDir: ROOT }, bundle: true, write: false, format: "esm", platform: "browser", target: "es2022", tsconfig: path.join(ROOT, "tsconfig.json"),
      plugins: [{ name: "alter-stand", setup(b) { b.onLoad({ filter: /[\\/]app[\\/]local-vault\.ts$/ }, () => ({ contents: altQuelle, loader: "ts", resolveDir: path.join(ROOT, "app") })); } }] })).outputFiles[0].text;
    await page.evaluate(async (q) => { const url = URL.createObjectURL(new Blob([q], { type: "text/javascript" })); try { window.__altVault = await import(url); } finally { URL.revokeObjectURL(url); } }, quelle);
    const ergebnisse = []; for (let i = 0; i < 5; i++) ergebnisse.push(await parallel("__altVault", i));
    const abgebrochen = ergebnisse.flatMap((e) => e.fehler).filter((t) => /zwischenzeitlich/.test(t));
    return soll(abgebrochen.length >= 1, ergebnisse) && `ohne Wiederholung: ${abgebrochen.length} von 15 Holläufen abgebrochen`;
  });

  // ---------- Fund 8: Vorgabe aus dem Speicher (ohne „einlesen“) und Gegenprobe ----------
  await step("Fund 8: gespeicherte Einstellung ohne „einlesen“ → nach dem Laden einlesen.an = true mit dem verbundenen Kalender", async () => {
    await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("familienakte-kalender-v1")); delete e.einlesen; localStorage.setItem("familienakte-kalender-v1", JSON.stringify(e)); });
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version");
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("familienakte-kalender-v1") || "{}").einlesen?.an === true, null, { timeout: 15000 }).catch(() => {});
    const e = await einst();
    return soll(e?.einlesen?.an === true && e.einlesen.kalender.map((k) => k.id).join() === "primary", e?.einlesen) && "an, primary";
  });
  await step("Fund 8 Gegenprobe: einlesen.an = false bleibt nach dem Laden aus", async () => {
    await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("familienakte-kalender-v1")); e.einlesen = { an: false, kalender: [], staende: {} }; localStorage.setItem("familienakte-kalender-v1", JSON.stringify(e)); });
    await page.reload({ waitUntil: "networkidle" }); await page.waitForSelector(".site-brand-version"); await page.waitForTimeout(3000);
    const e = await einst();
    return soll(e?.einlesen?.an === false, e?.einlesen) && "bleibt aus";
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource/.test(x)); return soll(!e.length, e.join(" | ")); });
  await context.close();
} catch (error) { fail("Abbruch", String(error?.message || error)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Aktualisieren: Tresor und Kalender (Fund 7–9)"));
