// Mail-Aufbewahrung aus Private Brain Pro 1.0.75 (Klaus 09.12.2026: „dass alles nachgezogen wurde von Private Brain …“; Vertrag dort
// docs/MAIL-AUFBEWAHRUNG.md). Im Postfach der Akte: native-mail-aufbewahrung.js lädt vor native-mail-index.js, die Akte ist der Rahmen
// (keine eigenen Kopien im Tresor), und der Papierkorb von Private Brain steht unter „Weitere Aktionen“ (fa-pbmail-bruecke.js):
// Wiederherstellen einzeln/alle, „Endgültig entfernen“, „Papierkorb leeren“ mit einer Rückfrage, Wahl der Tage hinter ⓘ.
// Alle Mails erfunden.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, fail, summary, collectErrors } from "./_harness.mjs";

const app = await startApp();
const browser = await launchBrowser();
const KONTO = "11111111-1111-4111-8111-111111111111";
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript((konto) => {
    if (window.top !== window) return;
    window.pbMailPrefetch = false;
    window.__aktionen = [];
    window.Capacitor.Plugins.ProMail = {
      async index() { return { validity: "123", items: [], done: true }; }, async indexText() { return { items: [] }; },
      async accounts() { return { items: [{ id: konto, email: "nutzer@beispiel.invalid", provider: "telekom" }] }; },
      async folders() { return { items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 0 }, { path: "Trash", name: "Trash", specialUse: "\\Trash", total: 0 }] }; },
      async messages() { return { validity: "123", total: 0, items: [] }; },
      async message() { return { subject: "", from: "", to: "", date: new Date().toISOString(), text: "", html: "", attachments: [] }; },
      async original() { return { sourceBase64: "" }; },
      async locate(a) { window.__aktionen.push({ locate: a }); return { uid: 41, validity: "123" }; },
      async action(a) { window.__aktionen.push(a); return { ok: true }; }, async actions() { return { ok: true, done: 0 }; },
      async saved() { return { items: [] }; }, async savedDraft() { return null; },
    };
  }, KONTO);
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.evaluate(() => { location.hash = "inbox"; });
  const karte = page.locator("[data-email-wege]");
  await karte.locator('[data-wahl="mail-rein-eigen"]').click();
  await karte.locator("[data-postfach-oeffnen]").click();
  await page.locator("[data-postfach]").waitFor();
  const rahmen = () => page.frames().find((f) => /apps\/pb-mail\//.test(f.url()));
  await page.waitForFunction(() => document.querySelector("[data-postfach-frame]")?.contentWindow?.PBMailAufbewahrung);
  const f = rahmen();
  // Erfundene Kopien im Katalog dieser Sitzung: ein abgelaufener Newsletter (beim Anbieter in dessen Papierkorb gelegt), zwei im Postfach gelöschte Mails.
  const fuellen = () => f.evaluate((konto) => {
    const jetzt = Date.now(), DAY = 864e5;
    const mail = (hash, betreff, von, extra) => ({ hash, name: betreff, mail: { from: von, subject: betreff }, mailIndex: 1, date: jetzt - 20 * DAY, mailMessageId: "<" + hash + "@beispiel.invalid>", mailRemotes: [], ...extra });
    window.CATALOG.length = 0;
    window.CATALOG.push(
      mail("nl1", "Wochenangebote bis Sonntag", "Markt <angebote@beispiel.invalid>", { papierkorb: jetzt - DAY, papierkorbGrund: "newsletter", mailList: true,
        mailTrashed: { run: "r1", places: [{ account: konto, from: "INBOX", trash: "Trash" }] } }),
      mail("pf1", "Termin bestätigt", "Praxis <praxis@beispiel.invalid>", { papierkorb: jetzt - 2 * DAY, papierkorbGrund: "postfach" }),
      mail("pf2", "Ein sehr langer Betreff, der am Handy niemals in eine Zeile passt und darum mit drei Punkten enden muss, statt über den Rand zu laufen", "Absender mit einem ziemlich langen Namen <sehr.lange.adresse.fuer.die.probe@beispiel.invalid>", { papierkorb: jetzt - 3 * DAY, papierkorbGrund: "postfach" }),
      mail("ok1", "Bleibt im Postfach", "Bank <bank@beispiel.invalid>", { mailRemotes: [{ account: konto, folder: "INBOX", uid: 3, role: "inbox" }] }));
  }, KONTO);
  const menue = async () => { await f.locator('[data-live-text="tools"]').first().click(); return f.locator("[data-fa-korb-oeffnen]").first(); };

  await step("native-mail-aufbewahrung.js lädt vor native-mail-index.js; im Rahmen der Akte (PBAkte.imRahmen) legt das eingebaute Private Brain keine Kopien im Tresor an", async () => {
    const z = await f.evaluate(async () => {
      const s = [...document.scripts].map((x) => x.getAttribute("src"));
      return { vor: s.indexOf("native-mail-aufbewahrung.js") >= 0 && s.indexOf("native-mail-aufbewahrung.js") < s.indexOf("native-mail-index.js"), rahmen: window.PBAkte?.imRahmen?.(), kopien: await window.PBMailAufbewahrung.kopienNachziehen(), tage: window.PBMailAufbewahrung.korbTage(), zurueck: typeof window.PBMailIndex?.zurueck };
    });
    return soll(z.vor && z.rahmen === true && z.kopien === 0 && z.tage === 7 && z.zurueck === "function", z);
  });
  await step("Stern = immer behalten: ein abgelaufener Newsletter geht in den Papierkorb, mit Stern oder übernommen (r.akte) nie (Gegenprobe ohne Stern)", async () => {
    const z = await f.evaluate(() => {
      const A = window.PBMailAufbewahrung, alt = Date.now() - 30 * 864e5;
      const nl = (extra) => ({ hash: "x" + Math.random(), mail: { from: "x@beispiel.invalid" }, mailIndex: 1, date: alt, mailList: true, ...extra });
      const ohne = nl({}), stern = nl({ mailStar: true }), akte = nl({ akte: { app: "familienakte" } }), anhang = nl({ mailHasAttachments: true });
      const p = A.plan([ohne, stern, akte, anhang]);
      return { ohne: p.newsletter.includes(ohne), stern: p.newsletter.includes(stern), akte: p.newsletter.includes(akte), anhang: p.newsletter.includes(anhang) };
    });
    return soll(z.ohne && !z.stern && !z.akte && !z.anhang, z);
  });
  await fuellen();
  await step("„Weitere Aktionen“ zeigt „Papierkorb von Private Brain (3)“; das Fenster listet die drei Mails mit Grund und Frist, oben „Alle wiederherstellen (3)“ und „Papierkorb leeren (3)“", async () => {
    const b = await menue(); const wort = await b.innerText(); await b.click();
    const fe = f.locator("[data-fa-korb]"); await fe.waitFor();
    const zeilen = await fe.locator("[data-fa-korb-zeile]").count();
    const marken = await fe.locator("[data-fa-korb-marke]").allInnerTexts();
    const alle = await fe.locator('[data-fa-korb-alle="zurueck"]').innerText(), leeren = await fe.locator('[data-fa-korb-alle="leeren"]').innerText();
    return soll(wort === "Papierkorb von Private Brain (3)" && zeilen === 3 && /^Newsletter abgelaufen · im Papierkorb bis \d\d\.\d\d\.\d{4}$/.test(marken[0]) && /^im Postfach gelöscht · im Papierkorb bis/.test(marken[1])
      && alle === "Alle wiederherstellen (3)" && leeren === "Papierkorb leeren (3)", { wort, zeilen, marken, alle, leeren });
  });
  await step("Wahl der Tage (7 · 14 · 30) im Satz, Erklärung nur hinter ⓘ (zu, erst ein Tipp öffnet sie)", async () => {
    const fe = f.locator("[data-fa-korb]");
    const satz = await fe.locator(".pb-aufbewahrung-satz").innerText();
    const optionen = await fe.locator("[data-mail-korb-tage] option").allInnerTexts();
    const zuVorher = await fe.locator(".pb-aufbewahrung-erklaerung").isHidden();
    await fe.locator(".pb-aufbewahrung .pb-help-toggle").click();
    const aufDanach = await fe.locator(".pb-aufbewahrung-erklaerung").isVisible();
    await fe.locator(".pb-aufbewahrung .pb-help-toggle").click();
    return soll(/bleiben 7 Tage im Papierkorb/.test(satz) && optionen.join("|") === "7 Tage|14 Tage|30 Tage" && zuVorher && aufDanach, { satz, optionen, zuVorher, aufDanach });
  });
  await step("Nichts über den Rand: bei 1440, 640, 380 und 320px passt jede Zeile in ihren Kasten (lange Betreffs enden mit „…“), die Seite schiebt nicht seitlich", async () => {
    const funde = [];
    for (const breite of [1440, 640, 380, 320]) {
      await page.setViewportSize({ width: breite, height: 800 }); await page.waitForTimeout(250);
      const z = await f.evaluate(() => {
        const aus = [], fe = document.querySelector("[data-fa-korb] .fa-korb-innen"), kasten = fe.getBoundingClientRect();
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) aus.push("Seite schiebt seitlich");
        for (const n of fe.querySelectorAll("*")) {
          if (!n.getClientRects().length || n.closest("[hidden]")) continue;
          const r = n.getBoundingClientRect();
          if (r.right > kasten.right + 1 || r.left < kasten.left - 1) aus.push("über den Rand: " + (n.textContent || n.tagName).slice(0, 40));
          const cs = getComputedStyle(n);
          if (n.scrollWidth > n.clientWidth + 1 && cs.textOverflow !== "ellipsis" && !["SELECT", "svg", "path", "circle"].includes(n.tagName) && cs.overflowX !== "visible") aus.push("abgeschnitten: " + (n.textContent || "").slice(0, 40));
        }
        return aus;
      });
      for (const x of z) funde.push(breite + "px " + x);
    }
    await page.setViewportSize(DESKTOP.viewport); await page.waitForTimeout(200);
    return soll(!funde.length, funde.slice(0, 6));
  });
  await step("„Wiederherstellen“ am abgelaufenen Newsletter: zurück an den alten Ort beim Anbieter (Papierkorb → Posteingang), Stern gesetzt, Zeile weg", async () => {
    const fe = f.locator("[data-fa-korb]");
    await fe.locator('[data-fa-korb-zeile="nl1"] [data-fa-korb-zurueck]').click();
    await fe.locator("[data-fa-korb-meldung]").waitFor();
    const meldung = await fe.locator("[data-fa-korb-meldung]").innerText();
    const z = await f.evaluate(() => { const r = window.CATALOG.find((x) => x.hash === "nl1"); return { korb: !!r.papierkorb, stern: r.mailStar === true, trashed: !!r.mailTrashed }; });
    const aktionen = await page.evaluate(() => window.__aktionen);
    const verschoben = aktionen.find((a) => a.action === "move");
    const zeilen = await fe.locator("[data-fa-korb-zeile]").count();
    return soll(/auch beim Anbieter zurückgeholt/.test(meldung) && !z.korb && z.stern && !z.trashed && verschoben?.folder === "Trash" && verschoben?.target === "INBOX" && zeilen === 2, { meldung, z, aktionen, zeilen });
  });
  await step("„Papierkorb leeren“ fragt einmal; „Abbrechen“ lässt alles liegen (Gegenprobe), „OK“ nimmt beide endgültig weg – samt Grabstein, ein späterer Abruf legt sie nicht wieder an", async () => {
    const fe = f.locator("[data-fa-korb]");
    let fragen = 0;
    const nein = (d) => { fragen++; void d.dismiss(); };
    page.on("dialog", nein);
    await fe.locator('[data-fa-korb-alle="leeren"]').click(); await page.waitForTimeout(300);
    page.off("dialog", nein);
    const nachNein = await fe.locator("[data-fa-korb-zeile]").count();
    let frage = "";
    const ja = (d) => { fragen++; frage = d.message(); void d.accept(); };
    page.on("dialog", ja);
    await fe.locator('[data-fa-korb-alle="leeren"]').click();
    await fe.locator("[data-fa-korb-leer]").waitFor();
    page.off("dialog", ja);
    const z = await f.evaluate(() => ({ rest: window.CATALOG.map((r) => r.hash), grab: window.PBMailAufbewahrung.begraben("<pf1@beispiel.invalid>"), meldung: document.querySelector("[data-fa-korb-meldung]")?.textContent }));
    return soll(fragen === 2 && nachNein === 2 && /2 Mails sind danach endgültig weg/.test(frage) && z.rest.join(",") === "nl1,ok1" && z.grab && z.meldung === "Papierkorb geleert." && !(await fe.locator("[data-fa-korb-alle]").count()), { fragen, nachNein, frage, z });
  });
  await step("„Alle wiederherstellen“ holt alle zurück (mit Stern); „Endgültig entfernen“ an einer Zeile nimmt nur diese", async () => {
    await f.locator("[data-fa-korb-zu]").click();
    await fuellen();
    await (await menue()).click();
    const fe = f.locator("[data-fa-korb]");
    await fe.locator('[data-fa-korb-zeile="pf2"] [data-fa-korb-weg]').click();
    await fe.locator("[data-fa-korb-meldung]").waitFor();
    const nachWeg = await fe.locator("[data-fa-korb-zeile]").count();
    await fe.locator('[data-fa-korb-alle="zurueck"]').click();
    await fe.locator("[data-fa-korb-leer]").waitFor();
    const z = await f.evaluate(() => ({ hashes: window.CATALOG.map((r) => r.hash).join(","), korb: window.CATALOG.filter((r) => r.papierkorb).length, sterne: window.CATALOG.filter((r) => r.mailStar).map((r) => r.hash).sort().join(",") }));
    await f.locator("[data-fa-korb-zu]").click();
    const wort = await (await menue()).innerText();
    return soll(nachWeg === 2 && z.hashes === "nl1,pf1,ok1" && z.korb === 0 && z.sterne === "nl1,pf1" && wort === "Papierkorb von Private Brain (0)", { nachWeg, z, wort });
  });
  await step("Gelöschte Mails zählen in keiner Liste mit (Postfach „Alle Konten“ zeigt nur, was beim Anbieter liegt)", async () => {
    const z = await f.evaluate(() => { const A = window.PBMailAufbewahrung, r = window.CATALOG.find((x) => x.hash === "ok1"); r.mailStar = false; const vorher = A.inDenKorb(r); return { vorher, korb: !!r.papierkorb }; });
    return soll(z.vorher === "korb" && z.korb, z);
  });
  await step("Keine Seitenfehler", async () => { const e = errors.filter((x) => !/favicon|ERR_|net::|cdnjs/i.test(x)); return soll(!e.length, e.slice(0, 3).join(" | ")); });
} catch (e) { fail("Ablauf", e); } finally { await browser.close(); await app.stop(); }
process.exit(summary("pbmail-papierkorb"));
