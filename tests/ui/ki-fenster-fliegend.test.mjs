// ✦ „Mit KI arbeiten“ als schwebendes Fenster (Klaus 01.12.2026): am Kopf ziehen, drei Größen (klein, normal, Vollbild), die Seite
// dahinter bleibt sichtbar und bedienbar; der ✦-Knopf lässt sich versetzen. Platz und Größe merkt sich das Gerät.
import { startApp, launchBrowser, DESKTOP, HANDY, ready, step, summary, collectErrors, internetAn, soll } from "./_harness.mjs";
import { SCHLUESSEL, antwort, text, ruf, anthropicStellen } from "./_claude.mjs";

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await internetAn(page);
  const dlg = page.locator("[data-ki-weg]"), fab = page.locator(".ki-fab");
  const box = async (l) => { const b = await l.boundingBox(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
  const ziehen = async (von, dx, dy) => { await page.mouse.move(von.x, von.y); await page.mouse.down(); await page.mouse.move(von.x + dx / 2, von.y + dy / 2, { steps: 4 }); await page.mouse.move(von.x + dx, von.y + dy, { steps: 4 }); await page.mouse.up(); };
  /** Ein Punkt im Kopf, an dem sich ziehen lässt: am Titel, oder – ist der links hinausgeschoben – links neben den Knöpfen. */
  const kopfPunkt = async () => { const k = await box(dlg.locator(".modal-head h2")); if (k.x + 14 > 4) return { x: k.x + 14, y: k.y + Math.round(k.h / 2) }; const kn = await box(dlg.locator(".ki-kopf-knoepfe")); return { x: kn.x - 40, y: kn.y + 10 }; };

  await step("✦-Knopf: ein Tipp öffnet das Fenster – ohne dunklen Schleier, die Seite dahinter bleibt bedienbar", async () => {
    await fab.click(); await dlg.waitFor();
    const schleier = await page.evaluate(() => { const b = document.querySelector(".modal-backdrop.ki-schwebt"); const s = getComputedStyle(b); return { bg: s.backgroundColor, pe: s.pointerEvents }; });
    soll(/rgba\(0, 0, 0, 0\)|transparent/.test(schleier.bg) && schleier.pe === "none", schleier);
    // Ein Tipp neben das Fenster trifft die Seite dahinter und schließt das Fenster nicht.
    const b = await box(dlg);
    const unten = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return Boolean(e && !e.closest("[data-ki-weg]") && !e.closest(".modal-backdrop")); }, [Math.max(8, b.x - 40), b.y + 40]);
    soll(unten, "neben dem Fenster liegt nicht die Seite");
    await page.mouse.click(Math.max(8, b.x - 40), b.y + 40);
    return soll(await dlg.isVisible(), "Tipp daneben hat das Fenster geschlossen");
  });
  await step("Fenster am Kopf ziehen: es folgt, bleibt dort und gibt frei, was dahinter lag", async () => {
    const vor = await box(dlg);
    await ziehen(await kopfPunkt(), 260, 120);
    const nach = await box(dlg);
    soll(Math.abs(nach.x - vor.x - 260) <= 2 && Math.abs(nach.y - vor.y - 120) <= 2, { vor, nach });
    return soll(await page.evaluate(([x, y]) => !document.elementFromPoint(x, y)?.closest("[data-ki-weg]"), [vor.x + 20, vor.y + 20]), "die alte Stelle ist nicht frei");
  });
  await step("Knöpfe im Kopf ziehen nicht mit; weit hinausgeschoben bleibt der Kopf greifbar", async () => {
    const vor = await box(dlg);
    const zu = await box(dlg.locator('[data-ki-stufe-knopf="klein"]'));
    await page.mouse.move(zu.x + 5, zu.y + 5); await page.mouse.down(); await page.mouse.move(zu.x + 80, zu.y + 60, { steps: 3 }); await page.mouse.up();
    const b1 = await box(dlg);
    soll(Math.abs(b1.x - vor.x) <= 1 && Math.abs(b1.y - vor.y) <= 1, "Ziehen am Knopf hat das Fenster bewegt");
    if ((await dlg.getAttribute("data-ki-stufe")) !== "normal") await dlg.locator('[data-ki-stufe-knopf="normal"]').click();
    await ziehen(await kopfPunkt(), 3000, 3000);
    const b = await box(dlg), vw = DESKTOP.viewport.width, vh = DESKTOP.viewport.height;
    soll(b.x <= vw - 72 + 1 && b.y <= vh - 72 + 1 && b.y >= 0, b);
    // Nach links hinaus: rechts im Kopf stehen die Knöpfe – links davon muss noch Griff im Fenster bleiben.
    await ziehen(await kopfPunkt(), -6000, -6000);
    const l = await box(dlg), g = await kopfPunkt();
    const greifbar = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return Boolean(e && e.closest(".ki-griff") && !e.closest("button, a, input")); }, [g.x, g.y]);
    return soll(l.y === 0 && l.x + l.w >= 240 - 1 && g.x > 4 && greifbar, { l, g, greifbar }) && `rechts hinaus bleibt 72 px, links hinaus ${l.x + l.w} px`;
  });
  await step("Der Platz bleibt nach Schließen und Öffnen; Doppeltipp auf den Kopf setzt zurück", async () => {
    await ziehen(await kopfPunkt(), 420, 260);
    const gemerkt = await box(dlg);
    await dlg.locator('button[aria-label="Fenster schließen"]').click(); await dlg.waitFor({ state: "detached" });
    await fab.click(); await dlg.waitFor();
    const wieder = await box(dlg);
    soll(Math.abs(wieder.x - gemerkt.x) <= 2 && Math.abs(wieder.y - gemerkt.y) <= 2, { gemerkt, wieder });
    const p = await kopfPunkt(); await page.mouse.dblclick(p.x, p.y);
    const mitte = await box(dlg);
    return soll(Math.abs(mitte.x + mitte.w / 2 - DESKTOP.viewport.width / 2) <= 12, mitte) && "wieder in der Mitte";
  });
  await step("Vollbild und zurück; die Größe bleibt nach dem Schließen", async () => {
    await dlg.locator('[data-ki-stufe-knopf="voll"]').click();
    const voll = await box(dlg);
    soll(voll.x === 0 && voll.y === 0 && voll.w === DESKTOP.viewport.width && voll.h === DESKTOP.viewport.height, voll);
    await dlg.locator('button[aria-label="Fenster schließen"]').click(); await dlg.waitFor({ state: "detached" });
    await fab.click(); await dlg.waitFor();
    soll((await dlg.getAttribute("data-ki-stufe")) === "voll", "Vollbild nicht gemerkt");
    await dlg.locator('[data-ki-stufe-knopf="normal"]').click();
    const normal = await box(dlg);
    return soll(normal.w < DESKTOP.viewport.width && normal.w >= 360, normal);
  });
  await step("Desktop: an der Ecke größer ziehen – das Maß bleibt", async () => {
    soll((await dlg.evaluate((e) => getComputedStyle(e).resize)) === "both", "keine Ecke zum Ziehen");
    // Der Browser schreibt beim Ziehen an der Ecke Breite und Höhe ans Element; die Probe tut dasselbe.
    await dlg.evaluate((e) => { e.style.width = "860px"; e.style.height = "640px"; });
    await page.waitForTimeout(500);
    await dlg.locator('button[aria-label="Fenster schließen"]').click(); await dlg.waitFor({ state: "detached" });
    await fab.click(); await dlg.waitFor();
    const b = await box(dlg);
    return soll(Math.abs(b.w - 860) <= 2 && Math.abs(b.h - 640) <= 2, b);
  });
  await step("Klein: nur Kopf und Eingabe; fragen geht, die Antwort steht als Zeile da, ein Tipp zeigt das Gespräch", async () => {
    await dlg.locator("[data-ki-weg-knopf=claude]").click();
    await dlg.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await dlg.locator("[data-claude-schluessel-speichern]").click(); await page.locator("[data-claude-bereit]").waitFor();
    await dlg.locator('[data-ki-stufe-knopf="klein"]').click();
    await page.locator("[data-claude-klein]").waitFor();
    const k = await box(dlg);
    soll(k.w <= 432 && k.h <= 190, k);
    soll(!(await dlg.locator("[data-ki-weg-wahl]").isVisible()) && !(await dlg.locator("[data-claude-protokoll]").count()) && (await dlg.locator("[data-claude-frage-feld]").isVisible()), "klein zeigt mehr als die Eingabe");
    buch.drehbuch = () => antwort([text("Die Nachzahlung beträgt 84,17 €.")]);
    await dlg.locator("[data-claude-frage-feld]").fill("Was muss ich zahlen?"); await dlg.locator("[data-claude-senden]").click();
    await dlg.locator("[data-claude-stand]").filter({ hasText: "84,17" }).waitFor();
    await ziehen(await kopfPunkt(), -200, 150);
    soll((await dlg.getAttribute("data-ki-stufe")) === "klein", "Ziehen hat die Stufe geändert");
    // Ganz an den unteren Rand geschoben und dann aufgeklappt: das Fenster kommt von selbst ganz ins Bild.
    await ziehen(await kopfPunkt(), 3000, 3000);
    await dlg.locator("[data-claude-stand]").click();
    await dlg.locator("[data-claude-antwort]").waitFor();
    const gross = await box(dlg);
    soll(gross.x >= 0 && gross.y >= 0 && gross.x + gross.w <= DESKTOP.viewport.width && gross.y + gross.h <= DESKTOP.viewport.height, gross);
    return soll((await dlg.getAttribute("data-ki-stufe")) === "normal" && /84,17/.test(await dlg.locator("[data-claude-antwort] .cl-text").innerText()), "Gespräch fehlt nach dem Aufklappen");
  });
  await step("Claude rechnet: drei große drehende Punkte mit Zeit an der Stelle der Antwort; klein: Punkte in der Zeile (Klaus 01.12., Gerätetest)", async () => {
    let los; const warten = new Promise((r) => { los = r; });
    buch.drehbuch = async () => { await warten; return antwort([text("Fertig gerechnet.")]); };
    await dlg.locator("[data-claude-frage-feld]").fill("Rechne bitte nach."); await dlg.locator("[data-claude-senden]").click();
    const anzeige = dlg.locator("[data-claude-laeuft]"); await anzeige.waitFor();
    const m = await anzeige.evaluate((e) => { const p = e.querySelector(".cl-punkte"), b = p.getBoundingClientRect(), s = getComputedStyle(e), ps = getComputedStyle(p);
      // „an der Stelle der Antwort“: nach der Anzeige steht im Gespräch kein Text mehr, davor die eigene Frage.
      let n = e.nextElementSibling, danach = ""; while (n) { danach += n.innerText || ""; n = n.nextElementSibling; }
      return { punkte: p.querySelectorAll("b").length, breite: Math.round(b.width), schrift: parseFloat(s.fontSize), dreht: ps.animationName, dauer: ps.animationDuration, amEnde: !danach.trim() && /Rechne bitte nach/.test(e.previousElementSibling?.innerText || ""), text: e.innerText }; });
    soll(m.punkte === 3 && m.breite >= 30 && m.schrift >= 16 && m.dreht !== "none" && m.amEnde && /Claude rechnet/.test(m.text), m);
    await page.waitForFunction(() => /[1-9]\d* s/.test(document.querySelector("[data-claude-laeuft]")?.textContent || ""), null, { timeout: 5000 });
    await dlg.locator('[data-ki-stufe-knopf="klein"]').click();
    const zeile = dlg.locator("[data-claude-stand]"); await zeile.waitFor();
    soll(/Claude rechnet/.test(await zeile.innerText()) && (await zeile.locator(".cl-punkte b").count()) === 3 && (await zeile.locator(".cl-punkte").isVisible()), "klein: keine Punkte in der Zeile");
    los();
    await zeile.filter({ hasText: "Fertig gerechnet" }).waitFor();
    soll(!(await zeile.locator(".cl-punkte").count()), "Punkte drehen nach der Antwort weiter");
    await dlg.locator('[data-ki-stufe-knopf="normal"]').click();
    return soll(!(await dlg.locator("[data-claude-laeuft]").count()), "Anzeige bleibt nach der Antwort stehen");
  });
  await step("Klein: braucht Claude ein Ja (Grenze), klappt das Fenster von selbst auf; ein Vorschlag meldet sich in der Zeile", async () => {
    await dlg.locator('[data-ki-stufe-knopf="klein"]').click(); await page.locator("[data-claude-klein]").waitFor();
    let v = buch.anfragen.length;
    buch.drehbuch = (body, n) => (n === v + 1 ? antwort([ruf("notiz_vorschlagen", { text: "Zählerstand notieren" })], "tool_use") : antwort([text("Ich schlage eine Notiz vor.")]));
    await dlg.locator("[data-claude-frage-feld]").fill("Notier das bitte."); await dlg.locator("[data-claude-senden]").click();
    await dlg.locator("[data-claude-stand].wartet").waitFor();
    soll(/1 Vorschlag wartet/.test(await dlg.locator("[data-claude-stand]").innerText()), await dlg.locator("[data-claude-stand]").innerText());
    // Seit 02.12.2026 fragt Claude bei Gesundheit nicht mehr nach; ein Ja braucht es noch an der Grenze je Auftrag.
    await dlg.locator('[data-ki-stufe-knopf="normal"]').click();
    await dlg.locator("[data-claude-einstellungen] > summary").click(); await dlg.locator("[data-claude-grenze-auftrag]").fill("0.05"); await dlg.locator("[data-claude-einstellungen] > summary").click();
    await dlg.locator('[data-ki-stufe-knopf="klein"]').click(); await page.locator("[data-claude-klein]").waitFor();
    buch.drehbuch = () => antwort([ruf("uebersicht", {})], "tool_use", { input_tokens: 20000, output_tokens: 1000 });
    await dlg.locator("[data-claude-frage-feld]").fill("Noch einmal der Überblick."); await dlg.locator("[data-claude-senden]").click();
    const karte = dlg.locator('[data-claude-frage="grenze"]'); await karte.waitFor();
    soll((await dlg.getAttribute("data-ki-stufe")) === "normal", "Fenster blieb klein, die Frage wäre nicht zu sehen");
    await karte.locator("[data-claude-nein]").click(); await dlg.locator("[data-claude-senden]").waitFor();
    await dlg.locator("[data-claude-einstellungen] > summary").click(); await dlg.locator("[data-claude-grenze-auftrag]").fill("0.5"); await dlg.locator("[data-claude-einstellungen] > summary").click(); return true;
  });
  await step("✦-Knopf versetzen: Ziehen öffnet nichts, der Platz bleibt nach dem Neuladen", async () => {
    await dlg.locator('button[aria-label="Fenster schließen"]').click(); await dlg.waitFor({ state: "detached" });
    const vor = await box(fab);
    await ziehen({ x: vor.x + vor.w / 2, y: vor.y + vor.h / 2 }, -400, -300);
    const nach = await box(fab);
    soll(Math.abs(nach.x - vor.x + 400) <= 2 && Math.abs(nach.y - vor.y + 300) <= 2, { vor, nach });
    soll(!(await dlg.count()), "Ziehen hat das Fenster geöffnet");
    await ziehen({ x: nach.x + nach.w / 2, y: nach.y + nach.h / 2 }, -5000, 5000);
    const rand = await box(fab);
    soll(rand.x >= 0 && rand.y + rand.h <= DESKTOP.viewport.height, rand);
    await page.reload({ waitUntil: "networkidle" }); await ready(page);
    const wieder = await box(fab);
    soll(Math.abs(wieder.x - rand.x) <= 2 && Math.abs(wieder.y - rand.y) <= 2, { rand, wieder });
    await fab.click(); await dlg.waitFor(); return "Tipp öffnet weiter";
  });
  await step("Immer oben: Knopf über Vollbild-Rahmen (Postfach), weicht offenen Fenstern aus (07.12.); das ✦-Fenster liegt über allem (Klaus 01.12., Gerätetest)", async () => {
    // Gemessen wird mit den echten Ebenen der Akte: je eine Fläche mit der Klasse des Rahmens bzw. Dialogs über die ganze Seite gelegt,
    // dann gefragt, was an der Stelle von Knopf und Fensterkopf oben liegt. Selbst-Riegel: die Fläche deckt die Seite wirklich zu.
    const EBENEN = ["pro-verbund-rahmen", "af-backdrop", "file-viewer-backdrop", "page-dialog-backdrop", "intake-choice-backdrop", "modal-backdrop"];
    const messen = (was) => page.evaluate(([klassen, sel]) => {
      const ziel = document.querySelector(sel); const b = ziel.getBoundingClientRect();
      const x = b.left + Math.min(b.width / 2, 24), y = b.top + Math.min(b.height / 2, 14);
      const aus = [];
      for (const k of klassen) {
        const d = document.createElement("div"); d.className = k; d.style.position = "fixed"; d.style.inset = "0"; document.body.appendChild(d);
        const oben = document.elementFromPoint(x, y);
        // Riegel: irgendwo abseits von Knopf und Fenster liegt die Fläche oben (sonst mäße die Zeile nichts).
        let deckt = false;
        for (const [px, py] of [[6, 6], [innerWidth / 2, 6], [6, innerHeight / 2], [innerWidth - 6, 6]]) { const e = document.elementFromPoint(px, py); if (e === d) deckt = true; }
        aus.push({ k, oben: Boolean(oben && (oben === ziel || ziel.contains(oben))), deckt, weicht: getComputedStyle(ziel).display === "none" });
        d.remove();
      }
      return aus;
    }, [EBENEN, was]);
    if (await dlg.isVisible()) await dlg.locator("[data-ki-schliessen], .modal-head button[aria-label='Schließen']").first().click().catch(() => {});
    const amBody = async (sel) => page.evaluate((s2) => { const e = document.querySelector(s2); return Boolean(e && (e.parentElement === document.body || e.closest(".modal-backdrop")?.parentElement === document.body)); }, sel);
    const knopf = await messen(".ki-fab");
    soll(knopf.every((e) => e.deckt), `Riegel: Fläche deckt nicht ${JSON.stringify(knopf.filter((e) => !e.deckt))}`);
    // Gerätetest 07.12.2026 abends (Klaus, Bild 8; HS an S1): bei einem offenen Fenster (modal-backdrop) verdeckt ✦ keine Eingaben –
    // der Knopf weicht aus (ist ausgeblendet). Über Vollbild-Rahmen (Postfach, Vorschau, Ausfüllen) bleibt er oben wie bisher.
    soll(knopf.every((e) => e.k === "modal-backdrop" ? e.weicht && !e.oben : e.oben), `Knopf: ${JSON.stringify(knopf.filter((e) => e.k === "modal-backdrop" ? !e.weicht : !e.oben))}`);
    soll(await amBody(".ki-fab"), "Knopf hängt nicht am <body>");
    if (!(await dlg.isVisible())) { await fab.click(); await dlg.waitFor(); }
    const fenster = await messen("[data-ki-weg] .modal-head");
    soll(fenster.every((e) => e.oben), `Fenster verdeckt von ${fenster.filter((e) => !e.oben).map((e) => e.k).join(", ")}`);
    return soll(await amBody("[data-ki-weg]"), "Fenster hängt nicht am <body>");
  });
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || errors.slice(0, 2).join(" | "));

  // Handy: mit dem Finger
  const hctx = await browser.newContext({ ...HANDY });
  const h = await hctx.newPage(); h.setDefaultTimeout(20000);
  await h.goto(app.base, { waitUntil: "networkidle" }); await ready(h);
  await step("Handy: mit dem Finger am Kopf ziehen, das Fenster rückt beiseite; keine Ecke zum Größerziehen", async () => {
    await h.locator(".ki-fab").tap(); const d = h.locator("[data-ki-weg]"); await d.waitFor();
    const vor = await d.boundingBox(), k = await d.locator(".modal-head h2").boundingBox();
    const cdp = await hctx.newCDPSession(h);
    const p = { x: Math.round(k.x + 14), y: Math.round(k.y + k.height / 2) };
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [p] });
    for (const f of [0.3, 0.6, 1]) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: p.x + 150 * f, y: p.y + 300 * f }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const nach = await d.boundingBox();
    soll(nach.x - vor.x >= 140 && nach.y - vor.y >= 280, { vor: [vor.x, vor.y], nach: [nach.x, nach.y] });
    return soll((await d.evaluate((e) => getComputedStyle(e).resize)) === "none", "Ecke am Handy");
  });
} finally { await browser.close(); await app.stop(); }
process.exit(summary("✦-Fenster schwebend"));
