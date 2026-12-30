// 2.28.152 (Gerätetest 30.12.2026: weiße Schrift auf hellem Grund, wenn ein Knopf aktiv ist, die Maus darauf steht oder er den Fokus bekommt): alle Knöpfe und Links der Hauptseiten in
// jedem Zustand – ruhig, Maus darüber, gedrückt, Fokus, aufgeklappt, nach „Zurück“ markiert – mindestens 4,5:1 (große Schrift 3:1). Gemessen wird die Farbe des Textes gegen die Fläche, auf der er wirklich steht.
// GEGEN=1: eine eingeschmuggelte Regel (weiß auf weiß bei Fokus) muss auffallen. Alle Daten erfunden.
import { startApp, launchBrowser, ready, zuSeite, step, soll, fail, summary } from "./_harness.mjs"; import { vaultFixture } from "./_vault-fixture.mjs"; import { capacitorStub } from "./_capacitor-stub.mjs"; import { ordnerStub } from "./_ordner-stub.mjs";
const app = await startApp(), browser = await launchBrowser();
const SEITEN = ["Startseite", "Tresor & Backup", "Vorgänge", "Dokumente", "Kalender & Fristen", "Eingang", "Einstellungen", "Familie & Personen"];
const HASH = { Startseite: "overview", "Tresor & Backup": "security", Vorgänge: "cockpit", Dokumente: "documents", "Kalender & Fristen": "reminders", Eingang: "inbox", Einstellungen: "einstellungen", "Familie & Personen": "family" };
/** Läuft in der Seite: schlechte Kontraste der sichtbaren Bedienelemente. Verläufe zählen mit ihrer ungünstigsten Farbe. */
const messen = () => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.canvas.width = c.canvas.height = 1;
  const farbe = (t) => { c.clearRect(0, 0, 1, 1); c.fillStyle = "#000"; c.fillStyle = t; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const auf = (o, u) => [0, 1, 2].map((i) => o[i] * o[3] + u[i] * (1 - o[3])).concat(1), hell = (f) => { const l = f.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
  const kontrast = (a, b) => { const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  /** Alle möglichen Flächenfarben hinter einem Element (mehrere bei Verläufen). */
  const flaechen = (el) => { const oben = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e), b = s.backgroundImage; if (/gradient/.test(b)) { const l = (b.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}\b|color\([^)]*\)/gi) || []).map(farbe); const deck = l.filter((f) => f[3] > .99); if (deck.length) return deck.map((g) => oben.reduceRight((u, o) => auf(o, u), g)); for (const f of l.slice(0, 1)) oben.push(f); } const f = farbe(s.backgroundColor); if (f[3] > 0) { if (f[3] > .99) return [oben.reduceRight((u, o) => auf(o, u), f)]; oben.push(f); } } return [oben.reduceRight((u, o) => auf(o, u), [255, 255, 255, 1])]; };
  const aus = [];
  for (const k of document.querySelectorAll("button, a[href], summary, [role=button], select, input:not([type=checkbox]):not([type=radio]):not([type=file])")) {
    const r = k.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || getComputedStyle(k).visibility === "hidden" || k.closest("[aria-hidden=true]") || !k.checkVisibility({ opacityProperty: true })) continue;
    const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT), texte = []; for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.trim() && n.parentElement.checkVisibility() && n.parentElement.getBoundingClientRect().width > 2) texte.push(n.parentElement);
    if (!texte.length && k.querySelector("svg")) texte.push(k); // nur ein Zeichen: es malt mit der Schriftfarbe, 3:1 genügt
    for (const t of new Set(texte)) { const s = getComputedStyle(t), gr = parseFloat(s.fontSize), gross = gr >= 24 || (gr >= 18.66 && +s.fontWeight >= 700) || t === k && !k.innerText.trim(), v = farbe(s.color);
      let deck = 1; for (let e = t; e && e !== document.body; e = e.parentElement) deck *= +getComputedStyle(e).opacity; if (k.matches(":disabled, [aria-disabled=true]")) continue;
      const min = Math.min(...flaechen(t).map((f) => kontrast(auf([v[0], v[1], v[2], v[3] * deck], f), f))); if (min < (gross ? 3 : 4.5) - .05) aus.push({ was: (k.innerText || k.getAttribute("aria-label") || k.title || "").trim().replace(/\s+/g, " ").slice(0, 40), klasse: `${k.tagName.toLowerCase()}.${[...k.classList].join(".")}`.slice(0, 70), an: t === k ? "" : t.className?.toString().slice(0, 30) || t.tagName, k: +min.toFixed(2), farbe: s.color }); } }
  return aus;
};
try { for (const [name, w, h, touch] of [["Handy", 360, 740, true], ["Tablet", 1280, 800, false]]) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, locale: "de-DE", hasTouch: touch, isMobile: touch }); await c.addInitScript(capacitorStub + "\n" + ordnerStub("android")); const p = await c.newPage(); p.setDefaultTimeout(20000);
  await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await vaultFixture(p); await p.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  const cdp = await c.newCDPSession(p); await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
  for (const seite of SEITEN) await step(`${name}, ${seite}: jeder Knopf in jedem Zustand lesbar`, async () => {
    await zuSeite(p, HASH[seite]); await p.waitForTimeout(500);
    if (seite === "Startseite") for (const a of ["kal", "eingang"]) { const k = p.locator(`[data-ak="${a}"]`); if (await k.getAttribute("aria-expanded") === "false") await k.click(); }
    if (seite === "Tresor & Backup") await p.evaluate(() => { for (const d of document.querySelectorAll("details")) d.open = true; });
    if (process.env.GEGEN) await p.addStyleTag({ content: ".button.secondary:focus, .ak-z:focus { color: #fff !important; background: #fff !important; }" }); await p.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" }); await p.mouse.move(0, 0);
    const alle = new Map(), dazu = (zustand, l) => { for (const x of l) { const k = `${x.klasse}|${x.an}|${zustand}`; if (!alle.has(k)) alle.set(k, { zustand, ...x }); } };
    dazu("ruhig", await p.evaluate(messen)); const { root } = await cdp.send("DOM.getDocument", { depth: 0 }), { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "button, a[href], summary, [role=button], select, input" });
    for (const [z, k] of [["Maus darüber", ["hover"]], ["gedrückt", ["hover", "active", "focus"]], ["Fokus", ["focus", "focus-visible"]]]) { for (const nodeId of nodeIds) await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: k }).catch(() => {}); dazu(z, await p.evaluate(messen)); }
    for (const nodeId of nodeIds) await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] }).catch(() => {});
    // „Zurück“ markiert den Knopf, von dem man kam
    await p.evaluate(() => { for (const e of document.querySelectorAll("button, a[href], summary")) e.classList.add("zurueck-hier"); }); dazu("nach Zurück", await p.evaluate(messen));
    const l = [...alle.values()]; if (process.env.LISTE) for (const x of l) console.log("   ", JSON.stringify(x)); return soll(!l.length && nodeIds.length > 5, `${l.length} zu schwach: ${l.slice(0, 6).map((x) => `${x.was} [${x.klasse}] ${x.zustand} ${x.k}`).join(" · ")}`) && `${nodeIds.length} Elemente`;
  });
  await c.close(); } } catch (e) { fail("Abbruch", String(e?.stack || e).slice(0, 700)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Kontrast in allen Zuständen (2.28.152)"));
