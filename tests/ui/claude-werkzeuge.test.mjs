// ✦ „Direkt mit Claude“ – Werkzeugliste zum Abhaken (2.28.92, Klaus 01.12.2026): nur Angehaktes geht an Claude, ein ausgeschaltetes
// Werkzeug wird abgewiesen, die Haken bleiben nach dem Neuladen. Mails verschieben und E-Mail senden erst nach dem Tipp an der Karte.
// Dazu „Wer ist wer?“ mit „darf Claude sehen“ und ein Bild zur Frage. Mail-Technik ProMail gestellt, Anthropic gestellt, Daten erfunden.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, internetAn, soll } from "./_harness.mjs";
import { SCHLUESSEL, antwort, text, ruf, letztesErgebnis, anthropicStellen } from "./_claude.mjs";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM44KAARwzEcQDeQxIBU65OPwAAAABJRU5ErkJggg==", "base64");
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(() => {
    if (window.top !== window) return;
    window.pbMailPrefetch = false; window.__mailRufe = []; window.__taten = [];
    const konto = { id: "11111111-1111-4111-8111-111111111111", email: "nutzer@beispiel.invalid", provider: "telekom" };
    const kopf = [{ uid: 7, subject: "Terminvorschlag Ablesung", from: "Hausverwaltung Pustelblume <hv@beispiel.invalid>", messageId: "<a7@beispiel.invalid>", date: Date.now() - 86400000 }];
    const merk = (name, f) => async (a) => { window.__mailRufe.push(name); return f(a || {}); };
    window.Capacitor.Plugins.ProMail = new Proxy({
      accounts: merk("accounts", () => ({ items: [konto] })),
      folders: merk("folders", () => ({ items: [{ path: "INBOX", name: "INBOX", specialUse: "", total: 1 }, { path: "Archiv", name: "Archiv", specialUse: "", total: 0 }, { path: "Trash", name: "Papierkorb", specialUse: "\\Trash", total: 0 }] })),
      index: merk("index", () => ({ validity: "123", next: null, items: kopf })),
      indexText: merk("indexText", (a) => ({ items: (a.uids || []).map((uid) => ({ uid, text: "Termin am 10.12.", html: "", attachments: false, files: [] })) })),
      messages: merk("messages", () => ({ validity: "123", total: 1, items: kopf.map((k) => ({ ...k, date: new Date(k.date).toISOString(), flags: [], size: 500 })) })),
      actions: merk("actions", (a) => { window.__taten.push({ art: "actions", ...a }); return { done: (a.uids || []).length }; }),
      send: merk("send", (a) => { window.__taten.push({ art: "send", ...a }); return { status: "sent" }; }),
      saved: merk("saved", () => ({ items: [] })), savedDraft: merk("savedDraft", () => null),
    }, { get: (ziel, name) => ziel[name] || (typeof name === "string" && !["then", "toJSON"].includes(name) ? merk(name, () => ({ ok: true, items: [] })) : undefined) });
  });
  const page = await context.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await internetAn(page);
  const fenster = page.locator("[data-claude]");
  const fertig = async () => { await fenster.locator("[data-claude-senden]").waitFor(); };
  const fragen = async (t) => { await fenster.locator("[data-claude-frage-feld]").fill(t); await fenster.locator("[data-claude-senden]").click(); };
  const karte = (nr) => fenster.locator(`[data-claude-vorschlag="${nr}"]`);
  const taten = () => page.evaluate(() => [...window.__taten]);
  const oeffnen = async () => { await page.locator(".ki-fab").click(); if (await page.locator("[data-ki-weg-knopf=claude]").isVisible()) await page.locator("[data-ki-weg-knopf=claude]").click(); await page.locator("[data-claude-bereit]").waitFor(); };
  let von = 0;
  const neu = () => buch.anfragen.slice(von);

  await step("Ab Werk: elf Werkzeuge gehen an Claude, die sieben neuen stehen als ausgeschaltet in der Lage", async () => {
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg-knopf=claude]").click();
    await fenster.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await fenster.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    buch.drehbuch = () => antwort([text("Gern.")]);
    await fragen("Was kannst du?"); await fertig();
    const b = buch.anfragen[0].body, namen = b.tools.map((t) => t.name);
    soll(namen.length === 11 && !namen.some((n) => /verschieben|senden|papierkorb|markieren|entfernen|oeffnen|ablegen_vorschlagen/.test(n)), namen);
    soll(/Ausgeschaltete Werkzeuge: [^<]*mail_senden_vorschlagen/.test(JSON.stringify(b.messages)), "Lage nennt die ausgeschalteten nicht");
    return soll(/11 von 18 an/.test(await fenster.locator("[data-claude-werkzeuge] > summary").innerText()), "Zahl in der Überschrift");
  });

  await step("Ruft Claude ein ausgeschaltetes Werkzeug, weist der Kern es ab: keine Karte, am Gerät geschieht nichts", async () => {
    von = buch.anfragen.length;
    buch.drehbuch = (body, n) => n === von + 1 ? antwort([ruf("mail_suchen", { frage: "Ablesung", tage: 30 })], "tool_use")
      : n === von + 2 ? antwort([ruf("mail_verschieben_vorschlagen", { kennungen: ["M1"], ordner: "Archiv" })], "tool_use") : antwort([text("Das Werkzeug ist aus.")]);
    await fragen("Leg die Mail zur Ablesung ins Archiv."); await fertig();
    soll(/ausgeschaltet/.test(letztesErgebnis(neu()[2].body)), letztesErgebnis(neu()[2].body));
    soll((await fenster.locator("[data-claude-vorschlag]").count()) === 0, "Karte erschienen");
    return soll(!(await taten()).length, "Tat am Gerät");
  });

  await step("Haken für „Mails verschieben“ und „E-Mail senden“ bleiben nach dem Neuladen; danach gehen 13 Werkzeuge hinaus", async () => {
    await fenster.locator("[data-claude-werkzeuge] > summary").click();
    await fenster.locator('[data-claude-werkzeug="mail_verschieben_vorschlagen"]').check();
    await fenster.locator('[data-claude-werkzeug="mail_senden_vorschlagen"]').check();
    await page.reload({ waitUntil: "networkidle" }); await ready(page); await internetAn(page);
    await oeffnen();
    await fenster.locator("[data-claude-werkzeuge] > summary").click();
    soll(await fenster.locator('[data-claude-werkzeug="mail_verschieben_vorschlagen"]').isChecked() && await fenster.locator('[data-claude-werkzeug="mail_senden_vorschlagen"]').isChecked()
      && !(await fenster.locator('[data-claude-werkzeug="mail_papierkorb_vorschlagen"]').isChecked()), "Haken nach dem Neuladen");
    von = buch.anfragen.length;
    buch.drehbuch = (body, n) => n === von + 1 ? antwort([ruf("mail_suchen", { frage: "Ablesung", tage: 30 })], "tool_use")
      : n === von + 2 ? antwort([ruf("mail_verschieben_vorschlagen", { kennungen: ["M1"], ordner: "Archiv" })], "tool_use") : antwort([text("Ich schlage vor, sie ins Archiv zu legen.")]);
    await fragen("Leg die Mail zur Ablesung ins Archiv."); await fertig();
    return soll(neu()[0].body.tools.length === 13, neu()[0].body.tools.length);
  });

  await step("Karte „Mails verschieben“: erst der Tipp verschiebt, und nur in den vorhandenen Ordner", async () => {
    await karte("V1").waitFor();
    soll(!(await taten()).length, "schon verschoben");
    const t = await karte("V1").innerText();
    soll(/Mails verschieben/i.test(t) && /Archiv/.test(t) && /Terminvorschlag Ablesung/.test(t), t);
    await karte("V1").locator("[data-claude-vorschlag-ja]").click();
    await fenster.locator('[data-claude-vorschlag="V1"][data-claude-vorschlag-stand="getan"]').waitFor();
    const x = await taten();
    return soll(x.length === 1 && x[0].action === "move" && x[0].target === "Archiv" && x[0].uids?.[0] === 7, x);
  });

  await step("„E-Mail senden“: Karte zeigt Konto und „Jetzt senden“; gesendet wird genau einmal, erst nach dem Tipp", async () => {
    await page.evaluate(() => { window.__taten = []; });
    von = buch.anfragen.length;
    buch.drehbuch = (body, n) => n === von + 1 ? antwort([ruf("mail_suchen", { frage: "Ablesung", tage: 30 })], "tool_use")
      : n === von + 2 ? antwort([ruf("mail_senden_vorschlagen", { an: "", betreff: "Re: Terminvorschlag Ablesung", text: "Der Termin passt.", kennung: "M1", anlage: "" })], "tool_use") : antwort([text("Bitte tipp auf „Jetzt senden“.")]);
    await fragen("Antworte der Hausverwaltung, dass der Termin passt, und schick es ab."); await fertig();
    await karte("V2").waitFor();
    soll(!(await taten()).length, "schon gesendet");
    const t = await karte("V2").innerText();
    soll(/E-Mail senden/i.test(t) && /nutzer@beispiel\.invalid/.test(t) && /hv@beispiel\.invalid/.test(t) && /Jetzt senden/.test(t), t);
    await karte("V2").locator("[data-claude-vorschlag-ja]").click();
    await fenster.locator('[data-claude-vorschlag="V2"][data-claude-vorschlag-stand="getan"]').waitFor();
    const x = await taten();
    soll(x.length === 1 && x[0].art === "send" && x[0].draft?.to === "hv@beispiel.invalid" && x[0].draft?.text === "Der Termin passt.", x);
    return soll(/Gesendet an hv@beispiel\.invalid/.test(await karte("V2").innerText()), await karte("V2").innerText());
  });

  await step("„Wer ist wer?“: der Name ging verdeckt hinaus; mit „darf Claude sehen“ geht er ab der nächsten Frage lesbar hinaus", async () => {
    von = buch.anfragen.length;
    buch.drehbuch = () => antwort([text("Gern.")]);
    await fragen("Schreib einen Gruß an Frau Ilva Sandmoor."); await fertig();
    soll(!JSON.stringify(neu()[0].body.messages.at(-1)).includes("Sandmoor"), "Name ging offen hinaus");
    await fenster.locator("[data-claude-wer]").click();
    const zeile = fenster.locator("[data-claude-wer-zeile]").filter({ hasText: "Sandmoor" }).first();
    await zeile.locator("[data-claude-wer-frei]").check();
    von = buch.anfragen.length;
    await fragen("Und noch einmal an Frau Ilva Sandmoor."); await fertig();
    soll(JSON.stringify(neu()[0].body.messages.at(-1)).includes("Ilva Sandmoor"), "freigegebener Name ging nicht lesbar hinaus");
    soll(await page.evaluate(() => (localStorage.getItem("familienakte-claude-freigaben-v1") || "").includes("Sandmoor")), "Freigabe nicht gemerkt");
    return true;
  });

  await step("Bild zur Frage: Hinweis „unverdeckt“, geht als Bild hinaus, im Protokoll gezählt", async () => {
    await fenster.locator("[data-claude-bild-feld]").setInputFiles({ name: "zaehler.png", mimeType: "image/png", buffer: PNG });
    await fenster.locator("[data-claude-bild-hinweis]").waitFor();
    soll(/unverdeckt/.test(await fenster.locator("[data-claude-bild-hinweis]").innerText()), "Hinweis fehlt");
    von = buch.anfragen.length;
    await fragen("Was steht auf dem Zähler?"); await fertig();
    const inhalt = neu()[0].body.messages.at(-1).content;
    soll(Array.isArray(inhalt) && inhalt[0]?.type === "image" && inhalt[0].source?.media_type === "image/jpeg" && inhalt.some((c) => c.type === "text"), JSON.stringify(inhalt).slice(0, 200));
    soll((await fenster.locator("[data-claude-bilder]").count()) === 0, "Bild bleibt nach dem Senden stehen");
    await fenster.locator("[data-claude-protokoll] > summary").click();
    return soll(/1 Bild \(unverdeckt\)/.test(await fenster.locator("[data-claude-protokoll-auftrag]").innerText()), "Protokoll zählt das Bild nicht");
  });

  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || soll(false, errors.slice(0, 3).join(" | ")));
  await context.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Direkt mit Claude – Werkzeugliste (2.28.92)"));
