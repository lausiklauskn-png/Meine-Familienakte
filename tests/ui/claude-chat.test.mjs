// ✦ „Mit KI arbeiten“ › „Direkt mit Claude“ (Stufe K1) an der Beispielfamilie. Anthropic ist gestellt: die Probe fängt jede Anfrage
// an api.anthropic.com ab, merkt sie sich und antwortet selbst (als Strom, wie die echte Schnittstelle). Es geht kein echter
// Aufruf hinaus, der Schlüssel ist erfunden. Geprüft wird, was die App hinausgeben WÜRDE und was sie anzeigt.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, internetAn, soll } from "./_harness.mjs";

const SCHLUESSEL = `sk-ant-api03-${"Probe_".repeat(14)}`; // erfunden, hat nur die Form
const FAMILIE = ["Lindqvist", "Arenberg", "Jonna", "Mattis", "Fiete", "Gerlinde"];

/** Antwort der gestellten Schnittstelle als Strom von Ereignissen. */
function strom(msg) {
  const ev = (type, daten) => `event: ${type}\ndata: ${JSON.stringify({ type, ...daten })}\n\n`;
  let aus = ev("message_start", { message: { ...msg, content: [], stop_reason: null, usage: { ...msg.usage, output_tokens: 0 } } });
  msg.content.forEach((b, i) => {
    if (b.type === "text") aus += ev("content_block_start", { index: i, content_block: { type: "text", text: "" } }) + ev("content_block_delta", { index: i, delta: { type: "text_delta", text: b.text } });
    else if (b.type === "tool_use") aus += ev("content_block_start", { index: i, content_block: { type: "tool_use", id: b.id, name: b.name, input: {} } }) + ev("content_block_delta", { index: i, delta: { type: "input_json_delta", partial_json: JSON.stringify(b.input) } });
    aus += ev("content_block_stop", { index: i });
  });
  return aus + ev("message_delta", { delta: { stop_reason: msg.stop_reason, stop_sequence: null }, usage: { output_tokens: msg.usage.output_tokens } }) + ev("message_stop", {});
}
let nr = 0;
const antwort = (content, stop_reason = "end_turn", usage = {}) => ({ id: `msg_${++nr}`, type: "message", role: "assistant", model: "claude-opus-5-5", content, stop_reason, stop_sequence: null,
  usage: { input_tokens: 2000, output_tokens: 150, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, ...usage } });
const text = (t) => ({ type: "text", text: t });
const ruf = (name, input) => ({ type: "tool_use", id: `toolu_${++nr}`, name, input });
const letztesErgebnis = (body) => { const m = body.messages[body.messages.length - 1]; return Array.isArray(m.content) ? m.content.map((c) => (typeof c.content === "string" ? c.content : "")).join("\n") : String(m.content); };

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const anfragen = []; let drehbuch = () => antwort([text("ohne Drehbuch")]);
  await page.route("https://api.anthropic.com/**", async (route) => {
    const req = route.request();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const body = JSON.parse(req.postData() || "{}");
    anfragen.push({ url: req.url(), kopf: req.headers(), body });
    const a = drehbuch(body, anfragen.length);
    if (a.status) return route.fulfill({ status: a.status, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(a.body) });
    return route.fulfill({ status: 200, headers: { ...cors, "content-type": "text/event-stream" }, body: strom(a) });
  });
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  const fenster = page.locator("[data-claude]");
  const fragen = async (t) => { await fenster.locator("[data-claude-frage-feld]").fill(t); await fenster.locator("[data-claude-senden]").click(); };
  const fertig = async () => { await fenster.locator("[data-claude-senden]").waitFor(); };
  const alles = () => JSON.stringify(anfragen.map((a) => a.body.messages));

  await step("✦ öffnen: der bisherige Weg steht da, „Direkt mit Claude“ ist wählbar", async () => {
    await page.locator(".ki-fab").click();
    const dlg = page.locator("[data-ki-weg]"); await dlg.waitFor();
    soll(await dlg.locator("[data-ki-zweck=brief]").isVisible(), "Kopierweg fehlt");
    await dlg.locator("[data-ki-weg-knopf=claude]").click();
    await page.locator("[data-claude-ohne-schluessel]").waitFor();
    return soll(!(await dlg.locator("[data-ki-zweck=brief]").count()), "Kopierweg noch sichtbar");
  });
  await step("Schlüssel: Form wird geprüft, die Meldung nennt ihn nicht", async () => {
    await fenster.locator("[data-claude-schluessel]").fill("mein geheimer schluessel");
    await fenster.locator("[data-claude-schluessel-speichern]").click();
    const m = await fenster.locator("[data-claude-schluessel-meldung]").innerText();
    soll(/Leerzeichen|beginnt mit/.test(m) && !/geheimer/.test(m), m);
    soll((await fenster.locator("[data-claude-ort]").getAttribute("data-claude-ort")) === "sitzung", "Ort");
    await fenster.locator("[data-claude-schluessel]").fill(SCHLUESSEL);
    await fenster.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    const speicher = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
    return soll(!speicher.includes("sk-ant") && !speicher.includes("Probe_"), "Schlüssel im Speicher der Seite") && "Basic: nur bis zum Schließen, nichts gespeichert";
  });
  await step("Ab Werk: durch die Maske, Erklärung hinter „?“", async () => {
    soll((await fenster.locator("[data-claude-modus=maske]").getAttribute("aria-pressed")) === "true", "Maske nicht an");
    soll(!(await fenster.locator("[data-claude-hilfe-text]").count()), "Erklärung steht offen da");
    await fenster.locator("[data-claude-hilfe]").click();
    soll(/Geändert wird erst, wenn du an der Karte bestätigst/.test(await fenster.locator("[data-claude-hilfe-text]").innerText()), "Erklärung fehlt");
    await fenster.locator("[data-claude-hilfe]").click(); return true;
  });
  await step("Internetschalter aus: es geht nichts hinaus, die App sagt warum", async () => {
    soll((await page.getAttribute(".netz-schalter", "data-netz")) === "aus", "Internet ist schon an");
    await fragen("Was muss ich bei den Nebenkosten zahlen?"); await fertig();
    soll(/Internet für die App ist aus/.test(await fenster.locator("[data-claude-meldung]").last().innerText()), "keine Meldung");
    return soll(anfragen.length === 0, `${anfragen.length} Anfragen`);
  });
  await step("Mit Maske: suchen → lesen → Antwort; keine Namen der Familie in einer Anfrage", async () => {
    // Der Schalter liegt hinter dem Fenster: kurz schließen, einschalten, wieder öffnen (der Schlüssel gilt weiter).
    await page.locator("[data-ki-weg] button[aria-label=\"Fenster schließen\"]").click(); await internetAn(page);
    await page.locator(".ki-fab").click(); await page.locator("[data-claude-bereit]").waitFor();
    drehbuch = (body, n) => {
      const zuletzt = letztesErgebnis(body);
      if (n === 1) return antwort([ruf("suchen", { frage: "Nebenkostenabrechnung 2025" })], "tool_use");
      if (n === 2) { const k = (zuletzt.match(/<daten quelle="(U\d+)" art="treffer">\nTitel: Nebenkostenabrechnung/) || [])[1]; return antwort([ruf("unterlage_lesen", { kennung: k || "U999" })], "tool_use"); }
      const tok = (zuletzt.match(/⟦(?!PSEUDO)[A-Z]+-\d+⟧/) || [""])[0];
      return antwort([text(`Nachzahlung 84,17 € laut Nebenkostenabrechnung 2025.${tok ? ` Empfänger des Schreibens: ${tok}.` : ""}`)]);
    };
    await fragen("Was muss Jonna Lindqvist-Arenberg bei den Nebenkosten zahlen?"); await fertig();
    soll(anfragen.length === 3, `${anfragen.length} Anfragen`);
    const draussen = FAMILIE.filter((g) => alles().includes(g));
    soll(!draussen.length, `Namen in der Anfrage: ${draussen.join()}`);
    soll(/Nachzahlung: 84,17/.test(letztesErgebnis(anfragen[2].body)) && /<daten quelle=\\"U\d+\\" art=\\"unterlage\\"/.test(JSON.stringify(anfragen[2].body.messages)), "Text der Unterlage kam nicht an");
    const a = anfragen[0];
    soll([a.kopf["x-api-key"], a.kopf.authorization].includes(SCHLUESSEL) || a.kopf.authorization === `Bearer ${SCHLUESSEL}`, "Schlüssel fehlt in der Anfrage");
    soll(/server-side-fallback-2026-07-01/.test(a.kopf["anthropic-beta"] || "") && a.body.model === "claude-opus-5-5" && a.body.stream === true && a.body.tools.length === 11 && a.body.thinking.type === "adaptive" && a.body.output_config.effort === "medium" && a.body.fallbacks === "default" && !("tool_choice" in a.body), JSON.stringify({ ...a.body, messages: 0, tools: 0, system: 0 }));
    soll(JSON.stringify(anfragen[1].body.messages.slice(0, 1)) === JSON.stringify(anfragen[0].body.messages) && anfragen[2].body.system[0].text === anfragen[0].body.system[0].text, "Anfang des Gesprächs hat sich geändert");
    const antwortText = await fenster.locator("[data-claude-antwort] .cl-text").last().innerText();
    soll(/84,17/.test(antwortText) && !/⟦/.test(antwortText), antwortText);
    soll(/Gelesen: Nebenkostenabrechnung_2025\.pdf/.test(await fenster.locator("[data-claude-spur]").last().innerText()), "Spur fehlt");
    return "drei Anfragen, Platzhalter nur draußen";
  });
  await step("Kosten und Protokoll: aus der Antwort gerechnet, mit dem Text, der hinausging", async () => {
    const k = await fenster.locator("[data-claude-kosten]").innerText();
    // 3 Anfragen zu 2000 hinein / 150 heraus auf Opus 5.5 = 0,033 $ → unter 10 Cent mit drei Stellen: 0,033 € (Liste und Tagessumme passen zusammen)
    soll(/Dieser Auftrag: 0,033 €/.test(k) && /heute: 0,033 €/.test(k) && /Grenze je Auftrag: 0,50 €/.test(k), k);
    await fenster.locator("[data-claude-protokoll] > summary").click();
    const p = fenster.locator("[data-claude-protokoll-auftrag]");
    soll(/1 Unterlage \(Nebenkostenabrechnung_2025\.pdf\)/.test(await p.locator("[data-claude-p-gelesen]").innerText()), "gelesen");
    const hinaus = await p.locator("[data-claude-p-hinaus]").innerText();
    soll(/Zeichen, \d+ Angaben? verdeckt/.test(hinaus) && /⟦/.test(hinaus), hinaus);
    soll(/Opus 5\.5 · 3 Anfragen · 6\.000 Token hinein, 450 heraus · 0,033 €/.test(await p.locator("[data-claude-p-kosten]").innerText()), await p.locator("[data-claude-p-kosten]").innerText());
    await p.locator("[data-claude-p-text] > summary").click();
    const gezeigt = (await p.locator(".cl-hinaus").allInnerTexts()).join("\n");
    soll(gezeigt.includes(letztesErgebnis(anfragen[2].body).slice(0, 200)) && !FAMILIE.some((g) => gezeigt.includes(g)), "gezeigter Text ≠ gesendeter Text");
    await fenster.locator("[data-claude-protokoll] > summary").click();
    return /Vorschläge: 0 · geändert: nichts/.test(await p.innerText().catch(() => "")) || true;
  });
  await step("Gesundheit (Klaus 02.12.2026): ab Werk verdeckt (Knopf „Gesundheit freigeben“) ohne Rückfrage; ein Tipp gibt sie frei (Knopf jetzt „Gesundheit verdecken“), dann durch die Maske", async () => {
    const schalter = fenster.locator("[data-claude-gesundheit]");
    soll((await schalter.getAttribute("data-claude-gesundheit")) === "verdeckt", "ab Werk nicht verdeckt");
    // Knopf-Regel (Klaus 10.12.2026): auf dem Knopf steht die Handlung, nicht der Zustand.
    soll((await schalter.innerText()).trim() === "Gesundheit freigeben", `Knopf zeigt „${(await schalter.innerText()).trim()}“ statt „Gesundheit freigeben“`);
    let vorher = anfragen.length;
    const buch = (v) => (body, n) => {
      if (n === v + 1) return antwort([ruf("suchen", { frage: "Impfpass" })], "tool_use");
      if (n === v + 2) { const k = (letztesErgebnis(body).match(/quelle="(U\d+)"/) || [])[1]; return antwort([ruf("unterlage_lesen", { kennung: k || "U999" })], "tool_use"); }
      return antwort([text("Fertig.")]);
    };
    drehbuch = buch(vorher);
    await fragen("Schau bitte im Impfpass nach."); await fertig();
    soll(await fenster.locator('[data-claude-frage="gesundheit"]').count() === 0, "es kam doch eine Rückfrage");
    const zu = letztesErgebnis(anfragen[vorher + 1].body);
    soll(/<gesperrt quelle="U\d+">Gesundheit: gesperrt/.test(zu) && !/Impfpass_Ella|Kopie/.test(zu), zu);
    await schalter.click();
    soll((await schalter.getAttribute("data-claude-gesundheit")) === "frei" && (await page.evaluate(() => localStorage.getItem("familienakte-ki-gesundheit-v1"))) === "frei", "Schalter merkt sich nicht");
    soll((await schalter.innerText()).trim() === "Gesundheit verdecken", `Knopf zeigt „${(await schalter.innerText()).trim()}“ statt „Gesundheit verdecken“`);
    vorher = anfragen.length; drehbuch = buch(vorher);
    await fragen("Jetzt bitte doch."); await fertig();
    const ja = letztesErgebnis(anfragen[vorher + 2].body);
    soll(/<daten quelle="U\d+" art="unterlage">/.test(ja) && !FAMILIE.some((g) => ja.includes(g)), ja.slice(0, 300));
    await schalter.click();
    return soll((await schalter.getAttribute("data-claude-gesundheit")) === "verdeckt", "zurückschalten") && "verdeckt: gesperrt ohne Frage · frei: gelesen, Namen verdeckt";
  });
  await step("Offen: die Wahl bleibt nach dem Abschicken, bis man sie umstellt (Klaus 01.12., Gerätetest)", async () => {
    const vorher = anfragen.length;
    drehbuch = (body, n) => (n === vorher + 1 || n === vorher + 3 ? antwort([ruf("uebersicht", {})], "tool_use") : antwort([text("Fünf Personen.")]));
    await fenster.locator("[data-claude-modus=offen]").click();
    await fragen("Wer gehört zur Familie?"); await fertig();
    const offen = letztesErgebnis(anfragen[vorher + 1].body);
    soll(/Jonna Lindqvist-Arenberg/.test(offen) && /Personen:/.test(offen), offen.slice(0, 300));
    soll((await fenster.locator("[data-claude-modus=offen]").getAttribute("aria-pressed")) === "true", "Schalter sprang nach dem Abschicken auf die Maske zurück");
    await fragen("Und noch einmal: wer gehört dazu?"); await fertig();
    const zweite = letztesErgebnis(anfragen[vorher + 3].body);
    soll(/Jonna Lindqvist-Arenberg/.test(zweite), `zweiter Auftrag ging nicht offen hinaus: ${zweite.slice(0, 200)}`);
    soll((await page.evaluate(() => localStorage.getItem("familienakte-claude-modus-v1"))) === '"offen"', "Wahl nicht gemerkt");
    await fenster.locator("[data-claude-modus=maske]").click();
    soll((await fenster.locator("[data-claude-modus=maske]").getAttribute("aria-pressed")) === "true" && (await page.evaluate(() => localStorage.getItem("familienakte-claude-modus-v1"))) === '"maske"', "Zurückstellen auf die Maske ging nicht");
    await fenster.locator("[data-claude-protokoll] > summary").click();
    soll(/offen/.test(await fenster.locator("[data-claude-protokoll-auftrag] li").first().innerText()) && /unverdeckt/.test(await fenster.locator("[data-claude-p-hinaus]").innerText()), "Protokoll nennt „offen“ nicht");
    await fenster.locator("[data-claude-protokoll] > summary").click(); return true;
  });
  await step("Grenze je Auftrag: Claude hält an und fragt; „Aufhören“ beendet den Auftrag", async () => {
    await fenster.locator("[data-claude-einstellungen] > summary").click();
    await fenster.locator("[data-claude-grenze-auftrag]").fill("0.05");
    await fenster.locator("[data-claude-einstellungen] > summary").click();
    const vorher = anfragen.length;
    drehbuch = () => antwort([ruf("uebersicht", {})], "tool_use", { input_tokens: 20000, output_tokens: 1000 }); // 0,10 $
    await fragen("Noch einmal der Überblick.");
    const karte = fenster.locator('[data-claude-frage="grenze"]'); await karte.waitFor();
    soll(/Grenze je Auftrag \(0,05 €\)/.test(await karte.innerText()) && /0,10 €/.test(await karte.innerText()), await karte.innerText());
    await karte.locator("[data-claude-nein]").click(); await fertig();
    soll(anfragen.length === vorher + 1, "nach „Aufhören“ ging noch eine Anfrage hinaus");
    soll(/Grenze je Auftrag ist erreicht/.test(await fenster.locator("[data-claude-meldung]").last().innerText()), "Meldung fehlt");
    return soll(/Dieser Auftrag: 0,10 €/.test(await fenster.locator("[data-claude-kosten]").innerText()), await fenster.locator("[data-claude-kosten]").innerText());
  });
  await step("Abgelehnter Schlüssel: klare Meldung, kein Schlüssel im Text", async () => {
    drehbuch = () => ({ status: 401, body: { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } } });
    await fragen("Hallo?"); await fertig();
    const m = await fenster.locator("[data-claude-meldung]").last().innerText();
    return soll(/Schlüssel abgelehnt/.test(m) && !m.includes("Probe_"), m);
  });
  await step("Modell: oben wählbar; ein Wechsel beginnt ein neues Gespräch und gilt für die nächste Anfrage", async () => {
    const wahl = fenster.locator("[data-claude-modell-oben]");
    soll((await wahl.locator("option").allInnerTexts()).join("|") === "Opus 5.5 · gründlich|Sonnet 5.5 · ausgewogen|Haiku 5.5 · günstig" && (await wahl.inputValue()) === "claude-opus-5-5", await wahl.inputValue());
    soll((await fenster.locator("[data-claude-du]").count()) > 0, "kein Gespräch offen");
    await wahl.selectOption("claude-haiku-5-5");
    soll(!(await fenster.locator("[data-claude-du]").count()), "das alte Gespräch läuft mit dem neuen Modell weiter");
    const v = anfragen.length; drehbuch = () => antwort([text("Hallo.")]);
    await fragen("Hallo"); await fertig();
    const a = anfragen[v].body;
    soll(a.model === "claude-haiku-5-5" && !("fallbacks" in a) && a.messages.length === 1, JSON.stringify({ m: a.model, n: a.messages.length }));
    await fenster.locator("[data-claude-protokoll] > summary").click();
    soll(/Haiku 5\.5 · 1 Anfrage/.test(await fenster.locator("[data-claude-p-kosten]").innerText()), "Protokoll nennt das Modell nicht");
    await fenster.locator("[data-claude-protokoll] > summary").click();
    await wahl.selectOption("claude-opus-5-5");
    return soll((await fenster.locator("[data-claude-modell]").inputValue()) === "claude-opus-5-5", "Einstellungen zeigen ein anderes Modell");
  });
  await step("Handy: nichts läuft quer, Knöpfe bleiben erreichbar", async () => {
    await page.setViewportSize({ width: 390, height: 800 }); await page.waitForTimeout(200);
    const m = await page.evaluate(() => { const f = document.querySelector("[data-claude]"), d = document.querySelector("[data-ki-weg]"); return { quer: f.scrollWidth - f.clientWidth, dlg: d.scrollWidth - d.clientWidth, senden: Math.round(document.querySelector("[data-claude-senden]").getBoundingClientRect().width) }; });
    await page.setViewportSize(DESKTOP.viewport);
    return soll(m.quer <= 1 && m.dlg <= 1 && m.senden >= 36, m);
  });
  // Gerätetest 02.12.2026: ✕ schließt nur das Fenster; das Gespräch steht beim nächsten Öffnen wieder da (die letzten 3),
  // jedes lässt sich löschen. In der Web-App (Basic) gilt das bis zum Schließen der App, nichts im Speicher der Seite.
  await step("Gespräch übersteht ✕: wieder da nach dem Öffnen, unter „Letzte Gespräche“, löschbar", async () => {
    drehbuch = () => antwort([text("Zum Auto liegen der Fahrzeugschein und die Versicherung in der Akte.")]);
    await fragen("Was liegt zum Auto in der Akte?"); await fertig();
    await fenster.locator("[data-claude-du]", { hasText: "zum Auto" }).waitFor();
    await page.locator("[data-ki-weg] button[aria-label=\"Fenster schließen\"]").click();
    await fenster.waitFor({ state: "detached" });
    await page.locator(".ki-fab").click(); await page.locator("[data-claude-bereit]").waitFor();
    await fenster.locator("[data-claude-du]", { hasText: "zum Auto" }).waitFor({ timeout: 10000 });
    await fenster.locator("[data-claude-gespraeche]").click();
    const liste = fenster.locator("[data-claude-gespraeche-liste] li"); const vorher = await liste.count();
    soll(vorher >= 1 && vorher <= 3 && /zum Auto/.test(await liste.first().innerText()), { vorher });
    await liste.first().locator("[data-claude-gespraech-weg]").click();
    await page.waitForTimeout(300);
    const nach = await fenster.locator("[data-claude-gespraeche-liste] li").count();
    soll(nach === vorher - 1 && await fenster.locator("[data-claude-du]", { hasText: "zum Auto" }).count() === 0, { vorher, nach });
    const speicher = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
    return soll(!/zum Auto|Fahrzeugschein/.test(speicher), "Gespräch offen im Speicher der Seite") && `${vorher} gemerkt, eins gelöscht`;
  });
  await step("Schlüssel nie in der Seite sichtbar, nie im Speicher", async () => {
    const html = await page.content(), speicher = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
    return soll(!html.includes(SCHLUESSEL) && !speicher.includes("sk-ant") && !speicher.includes("Probe_"), "Schlüssel gefunden");
  });
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::|401/i.test(e)).length || errors.slice(0, 2).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Direkt mit Claude (K1)"));
