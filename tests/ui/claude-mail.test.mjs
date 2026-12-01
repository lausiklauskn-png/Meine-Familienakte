// ✦ „Direkt mit Claude“ – Mail (Stufe K3): Claude sucht und liest im Postfach der Akte (Mail-Technik ProMail gestellt, Adressen
// erfunden) und schlägt den Entwurf einer Antwort vor. Die App zeigt eine Karte; der Tipp öffnet das Schreibfenster des
// Postfachs mit An, Betreff und Text. Gesendet wird nichts. Ohne Postfach (Browser): der Entwurf geht an die Mail-App.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, internetAn, soll } from "./_harness.mjs";
import { SCHLUESSEL, antwort, text, ruf, letztesErgebnis, anthropicStellen } from "./_claude.mjs";

const ECHT = ["hv@beispiel.invalid", "0170 1234567", "Lindenweg 12"];
const ENTWURF = "Guten Tag,\n\nder 10.12. um 9 Uhr passt. Bitte klingeln Sie bei uns.\n\nViele Grüße";

const app = await startApp();
const browser = await launchBrowser();
try {
  // ── Android-App mit Postfach ──────────────────────────────────────────────────────────────────────────────────────────
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(() => {
    if (window.top !== window) return;
    window.pbMailPrefetch = false; window.__mailRufe = [];
    const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
    const tag = (n) => Date.now() - n * 86400000;
    const kopf = [
      { uid: 7, subject: "Terminvorschlag Ablesung", from: "Hausverwaltung Pustelblume <hv@beispiel.invalid>", messageId: "<a7@beispiel.invalid>", date: tag(2) },
      { uid: 8, subject: "Rabattwoche", from: "Laden <werbung@beispiel.invalid>", messageId: "<a8@beispiel.invalid>", date: tag(1) },
      { uid: 9, subject: "Ihr Befund und die Diagnose", from: "Praxis <praxis@beispiel.invalid>", messageId: "<a9@beispiel.invalid>", date: tag(3) },
    ];
    const texte = { 7: "Guten Tag,\n\nwir möchten am 10.12. um 9 Uhr die Zähler ablesen, Lindenweg 12. Passt das? Rückruf 0170 1234567.\n\nIhre Hausverwaltung" };
    const merk = (name, f) => async (a) => { window.__mailRufe.push(name); return f(a || {}); };
    window.Capacitor.Plugins.ProMail = new Proxy({
      accounts: merk("accounts", () => ({ items: [konto] })),
      folders: merk("folders", () => ({ items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 3 }] })),
      index: merk("index", () => ({ validity: "123", next: null, items: kopf })),
      indexText: merk("indexText", (a) => ({ items: (a.uids || []).map((uid) => ({ uid, text: texte[uid] || "", html: "", attachments: false, files: uid === 7 ? [{ name: "Ableseplan.pdf", type: "application/pdf", size: 1000 }] : [] })) })),
      messages: merk("messages", () => ({ validity: "123", total: 3, items: kopf.map((k) => ({ ...k, date: new Date(k.date).toISOString(), flags: [], size: 500 })) })),
      saved: merk("saved", () => ({ items: [] })), savedDraft: merk("savedDraft", () => null),
    }, { get: (ziel, name) => ziel[name] || (typeof name === "string" && !["then", "toJSON"].includes(name) ? merk(name, () => ({ ok: true, items: [] })) : undefined) });
  });
  const page = await context.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await internetAn(page);
  const fenster = page.locator("[data-claude]");
  const fertig = async (f = fenster) => { await f.locator("[data-claude-senden]").waitFor(); };
  const fragen = async (t, f = fenster) => { await f.locator("[data-claude-frage-feld]").fill(t); await f.locator("[data-claude-senden]").click(); };
  const karte = (nr, f = fenster) => f.locator(`[data-claude-vorschlag="${nr}"]`);
  const rufe = () => page.evaluate(() => [...window.__mailRufe]);
  let treffer = "", gelesen = "";
  /** Bilder für docs/vorschau (nur mit BILDER=<Ordner>): das ✦-Fenster oder die ganze Seite. */
  const bild = async (name, ganz = false) => { if (!process.env.BILDER) return; await page.waitForTimeout(300); await (ganz ? page : page.locator(".ki-fliegend")).screenshot({ path: `${process.env.BILDER}/${name}.png` }); };

  await step("✦ › Direkt mit Claude in der App mit Postfach; „E-Mail schreiben“ steht bei den kurzen Wegen", async () => {
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg-knopf=claude]").click();
    await fenster.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await fenster.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    await fenster.locator('[data-claude-kurz="mail"]').click();
    return soll((await fenster.locator("[data-claude-frage-feld]").inputValue()) === "Schreib eine E-Mail an ", "kurzer Weg füllt das Feld nicht");
  });

  await step("Claude sucht und liest im Postfach: Adresse, Anschrift und Rufnummer gehen nur verdeckt hinaus", async () => {
    await page.evaluate(() => { window.__mailRufe = []; });
    buch.drehbuch = (body, n) => {
      if (n === 1) return antwort([ruf("mail_suchen", { frage: "Hausverwaltung", tage: 30 })], "tool_use");
      if (n === 2) { treffer = letztesErgebnis(body); return antwort([ruf("mail_lesen", { kennung: (treffer.match(/<daten quelle="(M\d+)" art="mail">/) || [])[1] || "M99" })], "tool_use"); }
      if (n === 3) { gelesen = letztesErgebnis(body); return antwort([ruf("mail_vorschlagen", { an: "", betreff: "Re: Terminvorschlag Ablesung", text: ENTWURF, kennung: (treffer.match(/<daten quelle="(M\d+)"/) || [])[1] || "M99" })], "tool_use"); }
      return antwort([text("Ich schlage diese Antwort vor. Gesendet wird sie erst von dir.")]);
    };
    await fragen("Bestätige der Hausverwaltung den Termin für die Ablesung."); await fertig();
    if (process.env.ZEIG) console.log("TREFFER>>>\n" + treffer + "\nGELESEN>>>\n" + gelesen + "\n<<<");
    // Mit Maske sieht Claude Betreff und Absender oft nur als Platzhalter (die Maske hält Wortpaare für Namen); der Text bleibt lesbar.
    soll((treffer.match(/<daten /g) || []).length === 1 && /<daten quelle="M1" art="mail">\nTitel: [^\n]+\nvon: [^\n]* · datum: \d\d\.\d\d\.\d{4} · postfach: /.test(treffer) && !/Rabattwoche|Befund/.test(treffer), treffer.slice(0, 400));
    soll(/am 10\.12\. um 9 Uhr die Zähler ablesen/.test(gelesen) && /anhänge: Ableseplan\.pdf/.test(gelesen), gelesen.slice(0, 600));
    const hinaus = JSON.stringify(buch.anfragen.map((a) => a.body.messages));
    soll(!ECHT.some((g) => hinaus.includes(g)), "im Klartext hinaus: " + ECHT.filter((g) => hinaus.includes(g)).join(", "));
    const r = await rufe();
    soll(r.includes("index") && r.includes("indexText") && r.every((x) => ["accounts", "folders", "index", "indexText"].includes(x)), r);
    const spur = await fenster.locator("[data-claude-spur]").last().innerText();
    return soll(/Mail „Terminvorschlag Ablesung“/.test(spur), spur);
  });

  await step("Karte „E-Mail“: Empfänger ist der Absender der Mail, Betreff und Text stehen da – geöffnet oder gesendet ist nichts", async () => {
    await karte("V1").waitFor();
    const t = await karte("V1").innerText();
    soll(/VORSCHLAG · E-MAIL/i.test(t) && t.includes("hv@beispiel.invalid") && t.includes("Re: Terminvorschlag Ablesung") && t.includes("der 10.12. um 9 Uhr passt") && /Antwort auf/i.test(t) && /Im Schreibfenster öffnen/.test(t), t);
    soll((await page.locator("[data-postfach]").count()) === 0, "Postfach schon offen");
    await karte("V1").scrollIntoViewIfNeeded(); await bild("15-mail-entwurf-karte");
    return soll(/Vorschlag V1 steht als Karte/.test(letztesErgebnis(buch.anfragen[3].body)), "Rückmeldung an Claude");
  });

  await step("„Im Schreibfenster öffnen“: das Postfach geht auf, An, Betreff und Text sind eingetragen – gesendet wird nichts", async () => {
    await page.evaluate(() => { window.__mailRufe = []; });
    await karte("V1").locator("[data-claude-vorschlag-ja]").click();
    await page.locator("[data-postfach]").waitFor();
    const f = page.frameLocator("[data-postfach-frame]");
    await f.locator("#pb-live-text").waitFor({ timeout: 40000 });
    await page.locator('[data-postfach-entwurf="offen"]').waitFor({ timeout: 40000 });
    const felder = { an: await f.locator("#pb-live-to").inputValue(), betreff: await f.locator("#pb-live-subject").inputValue(), text: await f.locator("#pb-live-text").inputValue() };
    soll(felder.an === "hv@beispiel.invalid" && felder.betreff === "Re: Terminvorschlag Ablesung" && felder.text === ENTWURF, felder);
    await bild("16-mail-schreibfenster", true);
    const r = await rufe();
    soll(!r.some((x) => /send|submit|queue|action|draft$/i.test(x)), "Aufruf am Gerät: " + r.join(","));
    await page.locator("[data-postfach-schliessen]").click();
    await fenster.locator('[data-claude-vorschlag="V1"][data-claude-vorschlag-stand="getan"]').waitFor();
    const t = await karte("V1").innerText();
    return soll(/Liegt im Schreibfenster des Postfachs\. Gesendet wird erst mit deinem Tipp dort/.test(t) && (await karte("V1").locator("[data-claude-vorschlag-zurueck]").count()) === 0, t);
  });

  await step("Protokoll nennt die gelesene Mail und „ins Schreibfenster gelegt“", async () => {
    await fenster.locator("[data-claude-protokoll] > summary").click();
    const t = await fenster.locator("[data-claude-protokoll-auftrag]").innerText();
    if (process.env.ZEIG) console.log("PROTOKOLL>>>\n" + t + "\n<<<");
    return soll(/1 Mail \(Terminvorschlag Ablesung\)/.test(t) && /ins Schreibfenster gelegt/.test(t), t);
  });
  await step("Keine Seitenfehler (App mit Postfach)", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || soll(false, errors.slice(0, 3).join(" | ")));
  await context.close();

  // ── Browser ohne Postfach ─────────────────────────────────────────────────────────────────────────────────────────────
  const ctx2 = await browser.newContext({ ...DESKTOP });
  await ctx2.addInitScript(() => { window.__mailto = []; const alt = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (/^mailto:/i.test(this.href)) { window.__mailto.push(this.href); return; } return alt.call(this); }; });
  const p2 = await ctx2.newPage(); p2.setDefaultTimeout(20000);
  const buch2 = await anthropicStellen(p2);
  await p2.goto(app.base, { waitUntil: "networkidle" }); await ready(p2);
  await internetAn(p2);
  const f2 = p2.locator("[data-claude]");
  await step("Ohne Postfach: mail_suchen sagt es; der Entwurf geht nach dem Tipp an die Mail-App, ohne zu senden", async () => {
    await p2.locator(".ki-fab").click(); await p2.locator("[data-ki-weg-knopf=claude]").click();
    await f2.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await f2.locator("[data-claude-schluessel-speichern]").click();
    await p2.locator("[data-claude-bereit]").waitFor();
    let such = "";
    buch2.drehbuch = (body, n) => {
      if (n === 1) return antwort([ruf("mail_suchen", { frage: "Hausverwaltung", tage: 30 })], "tool_use");
      if (n === 2) { such = letztesErgebnis(body); return antwort([ruf("mail_vorschlagen", { an: "Hausverwaltung Pustelblume", betreff: "Termin", text: ENTWURF, kennung: "" }), ruf("mail_vorschlagen", { an: "", betreff: "Termin Ablesung", text: ENTWURF, kennung: "" })], "tool_use"); }
      return antwort([text("Hier ist ein Entwurf. Die Adresse trägst du selbst ein.")]);
    };
    await fragen("Schreib der Hausverwaltung, dass der Termin passt.", f2); await fertig(f2);
    soll(/In dieser App gibt es kein Postfach/.test(such), such);
    const antworten = buch2.anfragen[2].body.messages.at(-1).content.map((c) => c.content);
    soll(/^Nicht möglich: Der Empfänger ist keine gültige E-Mail-Adresse/.test(antworten[0]) && /Vorschlag V1 steht als Karte/.test(antworten[1]), antworten);
    soll((await f2.locator("[data-claude-vorschlag]").count()) === 1 && /trägst du im Schreibfenster ein/.test(await karte("V1", f2).innerText()), await karte("V1", f2).innerText());
    soll((await p2.evaluate(() => window.__mailto.length)) === 0, "Mail-App schon geöffnet");
    await karte("V1", f2).locator("[data-claude-vorschlag-ja]").click();
    await f2.locator('[data-claude-vorschlag="V1"][data-claude-vorschlag-stand="getan"]').waitFor();
    const adr = await p2.evaluate(() => window.__mailto);
    soll(adr.length === 1 && /^mailto:\?/.test(adr[0]) && /subject=Termin%20Ablesung/.test(adr[0]) && decodeURIComponent(adr[0]).includes("der 10.12. um 9 Uhr passt"), adr);
    return soll(/An die Mail-App übergeben\. Gesendet wird dort von dir/.test(await karte("V1", f2).innerText()), await karte("V1", f2).innerText());
  });
  await ctx2.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Direkt mit Claude – Mail (K3)"));
