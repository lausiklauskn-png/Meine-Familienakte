// ✦ „Direkt mit Claude“ – Vorschläge (Stufe K2) an der Beispielfamilie: Claude schlägt Termin, Notiz und Einordnen vor, die App
// zeigt eine Karte, und erst „Bestätigen“ ändert die Akte; „Rückgängig“ nimmt es zurück. Anthropic ist gestellt (_claude.mjs).
// Ob etwas in der Akte steht, liest die Probe über denselben Weg wie Claude: eine Suche, deren Ergebnis die App zusammenstellt.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, internetAn, soll } from "./_harness.mjs";
import { SCHLUESSEL, antwort, text, ruf, letztesErgebnis, anthropicStellen } from "./_claude.mjs";

const FAMILIE = ["Lindqvist", "Arenberg", "Jonna", "Mattis", "Fiete", "Gerlinde"];
const FRIST = "Probe-Frist Claude 4711", NOTIZ = "Probe-Notiz Zählerstand 4711";
// Die Maske verdeckt auch den erfundenen Titel (sie hält ihn für einen Namen). Erkannt wird der Eintrag darum an Art und Nummer.
const FRIST_DA = /Titel: Frist: .*4711/;

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await internetAn(page);
  const fenster = page.locator("[data-claude]");
  const fragen = async (t) => { await fenster.locator("[data-claude-frage-feld]").fill(t); await fenster.locator("[data-claude-senden]").click(); };
  const fertig = async () => { await fenster.locator("[data-claude-senden]").waitFor(); };
  const karte = (nr) => fenster.locator(`[data-claude-vorschlag="${nr}"]`);
  const stand = (nr) => karte(nr).getAttribute("data-claude-vorschlag-stand");
  /** Sucht über Claudes Werkzeug in der Akte und gibt zurück, was die App als Ergebnis hinausgäbe. */
  const inDerAkte = async (suchwort) => {
    const vorher = buch.anfragen.length;
    buch.drehbuch = (body, n) => (n === vorher + 1 ? antwort([ruf("suchen", { frage: suchwort })], "tool_use") : antwort([text("Nachgesehen.")]));
    await fragen(`Bitte nachsehen: ${suchwort}`); await fertig();
    return { ergebnis: letztesErgebnis(buch.anfragen[vorher + 1].body), lage: String(buch.anfragen[vorher].body.messages.at(-1).content) };
  };
  const kennungVon = (ergebnis, titel) => (ergebnis.match(new RegExp(`<daten quelle="(U\\d+)" art="treffer">\\nTitel: ${titel}`)) || [])[1];

  await step("✦ › Direkt mit Claude, Schlüssel für die Sitzung", async () => {
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg-knopf=claude]").click();
    await fenster.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await fenster.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor(); return true;
  });
  await step("Termin: Claude schlägt vor, die Karte zeigt Was, Wann und die Unterlage – eingetragen ist noch nichts", async () => {
    buch.drehbuch = (body, n) => {
      if (n === 1) return antwort([ruf("suchen", { frage: "Nebenkostenabrechnung 2025" })], "tool_use");
      if (n === 2) return antwort([ruf("termin_vorschlagen", { art: "frist", titel: FRIST, datum: "2026-12-17", uhrzeit: "", kennung: kennungVon(letztesErgebnis(body), "Nebenkostenabrechnung") || "U999" })], "tool_use");
      return antwort([text("Ich schlage eine Frist für die Nachzahlung vor.")]);
    };
    await fragen("Merk mir die Nachzahlung der Nebenkosten als Frist vor."); await fertig();
    await karte("V1").waitFor();
    const t = await karte("V1").innerText();
    soll(/VORSCHLAG · FRIST/i.test(t) && t.includes(FRIST) && /17\.12\.2026/.test(t) && /Nebenkostenabrechnung_2025\.pdf/.test(t), t);
    soll((await stand("V1")) === "offen" && (await karte("V1").locator("[data-claude-vorschlag-ja]").isVisible()), "Karte nicht offen");
    soll(/Vorschlag V1 steht als Karte/.test(letztesErgebnis(buch.anfragen[2].body)) && !FAMILIE.some((g) => JSON.stringify(buch.anfragen.map((a) => a.body.messages)).includes(g)), "Rückmeldung an Claude");
    const r = await inDerAkte(FRIST);
    soll(!FRIST_DA.test(r.ergebnis), `ohne Bestätigen schon in der Akte: ${r.ergebnis.slice(0, 200)}`);
    return soll(/Deine Vorschläge bisher: V1 offen/.test(r.lage), r.lage.slice(0, 200));
  });
  await step("Bestätigen: jetzt steht die Frist in der Akte, Karte und Protokoll sagen es", async () => {
    await karte("V1").locator("[data-claude-vorschlag-ja]").click();
    await fenster.locator('[data-claude-vorschlag="V1"][data-claude-vorschlag-stand="getan"]').waitFor();
    soll(/ERLEDIGT · FRIST/i.test(await karte("V1").innerText()) && /Mein Kalender/.test(await karte("V1").innerText()), await karte("V1").innerText());
    const r = await inDerAkte(FRIST);
    soll(FRIST_DA.test(r.ergebnis) && /art="eintrag"/.test(r.ergebnis) && /fällig 17\.12\.2026/.test(r.ergebnis), r.ergebnis.slice(0, 600).replace(/\n/g, " ⏎ "));
    return soll(/Deine Vorschläge bisher: V1 bestätigt/.test(r.lage), r.lage.slice(0, 200));
  });
  await step("Protokoll: der Auftrag nennt den Vorschlag und was bestätigt wurde", async () => {
    await fenster.locator("[data-claude-protokoll] > summary").click();
    await fenster.locator("[data-claude-protokoll] .cl-frueher > summary").click();
    const alle = await fenster.locator("[data-claude-protokoll]").innerText();
    await fenster.locator("[data-claude-protokoll] > summary").click();
    // Der Auftrag mit dem Vorschlag ist nicht mehr der neueste; die Zeile „geändert“ steht am neuesten nur, wenn er es war.
    return soll(/Vorschläge: 0 · geändert: nichts/.test(alle), alle.slice(0, 400)) && "neuester Auftrag: nichts geändert";
  });
  await step("Rückgängig: die Frist ist wieder weg", async () => {
    await karte("V1").locator("[data-claude-vorschlag-zurueck]").click();
    await fenster.locator('[data-claude-vorschlag="V1"][data-claude-vorschlag-stand="zurueck"]').waitFor();
    const r = await inDerAkte(FRIST);
    return soll(!FRIST_DA.test(r.ergebnis) && /V1 zurückgenommen/.test(r.lage), r.ergebnis.slice(0, 200));
  });
  await step("Notiz: verwerfen ändert nichts; ein neuer Vorschlag bestätigt steht im Tagebuch, Rückgängig nimmt ihn heraus", async () => {
    const vorschlagen = async (frage) => {
      const v = buch.anfragen.length;
      buch.drehbuch = (body, n) => (n === v + 1 ? antwort([ruf("notiz_vorschlagen", { text: NOTIZ })], "tool_use") : antwort([text("Ich schlage eine Notiz vor.")]));
      await fragen(frage); await fertig();
    };
    const NOTIZ_DA = /Tagebuch-Eintrag: .*4711/; // die Maske verdeckt auch diesen erfundenen Titel
    await vorschlagen("Notier bitte den Zählerstand.");
    await karte("V2").waitFor();
    soll((await karte("V2").innerText()).includes(NOTIZ), "Text fehlt auf der Karte");
    await karte("V2").locator("[data-claude-vorschlag-nein]").click();
    soll((await stand("V2")) === "verworfen" && !(await karte("V2").locator("[data-claude-vorschlag-ja]").count()), "nicht verworfen");
    soll(!NOTIZ_DA.test((await inDerAkte("Zählerstand 4711")).ergebnis), "verworfen und trotzdem in der Akte");
    await vorschlagen("Doch, bitte noch einmal vorschlagen.");
    await karte("V3").locator("[data-claude-vorschlag-ja]").click();
    await fenster.locator('[data-claude-vorschlag="V3"][data-claude-vorschlag-stand="getan"]').waitFor();
    soll(/Tagebuch/.test(await karte("V3").innerText()), "Ort fehlt");
    const da = (await inDerAkte("Zählerstand 4711")).ergebnis;
    soll(NOTIZ_DA.test(da), `bestätigt und nicht in der Akte: ${da.slice(0, 300).replace(/\n/g, " ⏎ ")}`);
    await karte("V3").locator("[data-claude-vorschlag-zurueck]").click();
    await fenster.locator('[data-claude-vorschlag="V3"][data-claude-vorschlag-stand="zurueck"]').waitFor();
    soll(!NOTIZ_DA.test((await inDerAkte("Zählerstand 4711")).ergebnis), "zurückgenommen und noch in der Akte");
    return "verworfen · bestätigt · zurückgenommen";
  });
  await step("Einordnen: Karte nennt bisher und neu; bestätigt liegt die Unterlage im neuen Bereich, Rückgängig legt sie zurück", async () => {
    const v = buch.anfragen.length;
    buch.drehbuch = (body, n) => {
      if (n === v + 1) return antwort([ruf("suchen", { frage: "Nebenkostenabrechnung 2025" })], "tool_use");
      if (n === v + 2) return antwort([ruf("einordnen_vorschlagen", { kennung: kennungVon(letztesErgebnis(body), "Nebenkostenabrechnung") || "U999", bereich: "versicherung" })], "tool_use");
      return antwort([text("Ich schlage einen anderen Bereich vor.")]);
    };
    await fragen("Leg die Nebenkostenabrechnung zu den Versicherungen."); await fertig();
    soll(await karte("V4").count(), letztesErgebnis(buch.anfragen[v + 2].body).replace(/\n/g, " ⏎ "));
    const t = await karte("V4").innerText();
    soll(/Nebenkostenabrechnung_2025\.pdf/.test(t) && /Bisher\s+Nebenkosten \/ Reparatur/.test(t) && /Neu\s+Versicherung/.test(t), t);
    soll(/Bereich: Nebenkosten \/ Reparatur/.test((await inDerAkte("Nebenkostenabrechnung 2025")).ergebnis), "Bereich schon geändert");
    await karte("V4").locator("[data-claude-vorschlag-ja]").click();
    await fenster.locator('[data-claude-vorschlag="V4"][data-claude-vorschlag-stand="getan"]').waitFor();
    soll(/Titel: Nebenkostenabrechnung_2025\.pdf\nBereich: Versicherung ·/.test((await inDerAkte("Nebenkostenabrechnung 2025")).ergebnis), "Bereich nicht geändert");
    await karte("V4").locator("[data-claude-vorschlag-zurueck]").click();
    await fenster.locator('[data-claude-vorschlag="V4"][data-claude-vorschlag-stand="zurueck"]').waitFor();
    return soll(/Titel: Nebenkostenabrechnung_2025\.pdf\nBereich: Nebenkosten \/ Reparatur/.test((await inDerAkte("Nebenkostenabrechnung 2025")).ergebnis), "nicht zurückgelegt");
  });
  await step("Gesundheit und erfundener Bereich: keine Karte, Claude erfährt den Grund", async () => {
    const v = buch.anfragen.length;
    buch.drehbuch = (body, n) => {
      if (n === v + 1) return antwort([ruf("suchen", { frage: "Impfpass" })], "tool_use");
      if (n === v + 2) return antwort([ruf("einordnen_vorschlagen", { kennung: (letztesErgebnis(body).match(/<gesperrt quelle="(U\d+)">Gesundheit/) || [])[1] || "U999", bereich: "Versicherung" }), ruf("einordnen_vorschlagen", { kennung: "U1", bereich: "Geheimes Fach" })], "tool_use");
      return antwort([text("Das geht nicht.")]);
    };
    await fragen("Leg den Impfpass woanders hin."); await fertig();
    const z = letztesErgebnis(buch.anfragen[v + 2].body);
    soll(/Nicht möglich: Gesundheit: solche Unterlagen ordnet die App/.test(z) && /Nicht möglich: Diesen Bereich gibt es nicht\. Vorhanden sind: /.test(z) && /Nebenkosten \/ Reparatur/.test(z) && !/Impfpass_Ella/.test(z), z.replace(/\n/g, " ⏎ "));
    return soll((await fenster.locator("[data-claude-vorschlag]").count()) === 4, "neue Karte trotz Ablehnung");
  });
  await step("Handy: die Karten laufen nicht quer", async () => {
    await page.setViewportSize({ width: 390, height: 800 }); await page.waitForTimeout(200);
    const quer = await page.evaluate(() => { const f = document.querySelector("[data-claude]"); return f.scrollWidth - f.clientWidth; });
    await page.setViewportSize(DESKTOP.viewport);
    return soll(quer <= 1, `quer ${quer}`);
  });
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || errors.slice(0, 2).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Direkt mit Claude – Vorschläge (K2)"));
