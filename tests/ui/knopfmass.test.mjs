// B12 Knopfmaß (HS2 10.12.2026, Klaus' Foto „Stapel trennen“ am Handy: Knöpfe über 50 % der Fläche). Bei 360×740 und 1280×800 in
// Eingang, Stapel prüfen, Steuer-Fenster, Scanner, Tresor & Backup: jeder sichtbare Knopf ≤ 28 px hoch (seit 14.12.2026 „Feste Höhen und Maße“, vorher 34/38), genau
// eine Textzeile, Text passt (scrollWidth ≤ clientWidth), Knopfreihen zusammen ≤ 25 % der Fensterhöhe; Variablen gesetzt.
// Gegenprobe von Hand (alter Stand, siehe PR): Höhen 42–46 px, umbrochene Texte, Anteil über 25 % → rot.
import { startApp, launchBrowser, ready, footer, menuEintrag, step, soll, summary, collectErrors, ROOT } from "./_harness.mjs";
import path from "node:path";

const FOTOS = path.join(ROOT, "docs/vorschau/fa-kleinbloecke");
const KNOEPFE = ".button, .icon-button, .compact-button, .fa-knopf, .scan .knopf";
const MESSEN = `window.__knopfMessen = (wurzelSel, grenze) => {
  const wurzel = document.querySelector(wurzelSel) || document.body;
  const vh = innerHeight, vw = innerWidth;
  const sichtbar = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw; };
  const zeilen = (el) => { const tops = new Set(); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { let versteckt = false; for (let a = n.parentElement; a && a !== el.parentElement; a = a.parentElement) if (a.getBoundingClientRect().width <= 1) versteckt = true; if (!n.data.trim() || versteckt) continue; const r = document.createRange(); r.selectNodeContents(n); for (const x of r.getClientRects()) if (x.width > 0) tops.add(Math.round(x.top / 4)); } return tops.size; };
  const liste = [...wurzel.querySelectorAll(${JSON.stringify(KNOEPFE)})].filter(sichtbar);
  const fehler = [];
  for (const el of liste) {
    const r = el.getBoundingClientRect(); const name = (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30);
    // der EINE Hauptknopf je Ansicht (.knopf-haupt) darf --knopf-hoehe-haupt (32 px) haben
    if (r.height > (el.matches(".knopf-haupt") ? grenze * 32 / 28 : grenze) + 0.5) fehler.push({ name, fehler: "hoch", h: Math.round(r.height) });
    if (zeilen(el) > 1) fehler.push({ name, fehler: "zwei Zeilen" });
    if (el.scrollWidth > el.clientWidth + 1) fehler.push({ name, fehler: "Text passt nicht", sw: el.scrollWidth, cw: el.clientWidth });
    if (r.right > vw + 1 || r.left < -1) fehler.push({ name, fehler: "über den Rand" });
  }
  // Reihen: je Gruppe (gemeinsamer Elternteil) höchstens zwei
  const gruppen = new Map();
  for (const el of liste) { let g = el.parentElement; let nr = 0; for (let x = el.previousElementSibling; x; x = x.previousElementSibling) if (x.classList.contains("quellen-trenner")) nr++; const k = g; if (!gruppen.has(k)) gruppen.set(k, new Map()); const m = gruppen.get(k); if (!m.has(nr)) m.set(nr, new Set()); m.get(nr).add(Math.round(el.getBoundingClientRect().top / 4)); }
  for (const [g, m] of gruppen) for (const [, tops] of m) if (tops.size > 2) fehler.push({ name: (g.className || g.tagName).toString().slice(0, 30), fehler: "mehr als zwei Reihen", reihen: tops.size });
  // Fläche: Vereinigung der senkrechten Ausdehnung aller Knöpfe im sichtbaren Fenster
  const spannen = liste.map((el) => { const r = el.getBoundingClientRect(); return [Math.max(0, r.top), Math.min(vh, r.bottom)]; }).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
  let summe = 0, ende = -1; for (const [a, b] of spannen) { if (a > ende) { summe += b - a; ende = b; } else if (b > ende) { summe += b - ende; ende = b; } }
  const kacheln = [...document.querySelectorAll(".intake-source")].map((k) => Math.round(k.getBoundingClientRect().height));
  const cs = getComputedStyle(document.documentElement);
  return { anzahl: liste.length, fehler, anteil: Math.round(summe / vh * 100), kacheln, vars: ["--knopf-hoehe", "--knopf-pad", "--knopf-schrift", "--knopf-luecke", "--knopf-schritt-hoehe"].map((v) => cs.getPropertyValue(v).trim()) };
};`;

const BREITEN = [{ name: "360", viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, grenze: 28, hoehe: "1.75rem" }, { name: "1280", viewport: { width: 1280, height: 800 }, grenze: 28, hoehe: "1.75rem" }];
const app = await startApp(); const browser = await launchBrowser();
const pruefe = async (page, b, ort, wurzel, foto) => {
  await page.waitForTimeout(300);
  const r = await page.evaluate(([w, g]) => window.__knopfMessen(w, g), [wurzel, b.grenze]);
  if (foto) await page.screenshot({ path: path.join(FOTOS, `knopfmass-${foto}-${b.name}.png`) });
  return soll(r.anzahl >= 1 && !r.fehler.length && r.anteil <= 25 && r.vars[0] === b.hoehe, { ort, ...r, fehler: r.fehler.slice(0, 8) }) && `${r.anzahl} Knöpfe, ${r.anteil} % der Höhe${r.kacheln.length ? ` (Eingangs-Kacheln, nur gemeldet: ${r.kacheln.join("/")} px)` : ""}`;
};
try {
  for (const b of BREITEN) {
    const neu = async (adresse) => { const c = await browser.newContext({ viewport: b.viewport, locale: "de-DE", isMobile: !!b.isMobile, hasTouch: !!b.hasTouch, serviceWorkers: "block" });
      const pg = await c.newPage(); pg.setDefaultTimeout(30000); const errors = collectErrors(pg); await pg.addInitScript(MESSEN);
      await pg.goto(adresse, { waitUntil: "networkidle" }); await ready(pg); return { c, pg, errors }; };
    const { c, pg: page, errors } = await neu(app.base);
    await step(`${b.name}: Eingang`, async () => { await footer(page, "Eingang"); await page.locator("[data-eingang-kacheln]").waitFor();
      await page.evaluate(() => document.querySelector(".central-drop .button")?.scrollIntoView({ block: "center" })); return pruefe(page, b, "Eingang", "main", "eingang"); });
    await step(`${b.name}: Stapel prüfen (Schritt Wählen)`, async () => {
      await page.evaluate(() => dispatchEvent(new Event("familienakte:stapel-pruefen-oeffnen"))); await page.locator('[data-stapel-pruefen="Wählen"]').waitFor();
      const r = await pruefe(page, b, "Stapel", "[data-stapel-pruefen]", "stapel");
      await page.locator("[data-stapel-schliessen]").click(); return r;
    });
    await step(`${b.name}: Scanner`, async () => { await page.locator("[data-formular-scannen]").click(); await page.locator(".scan [data-galerie]").first().waitFor(); const r = await pruefe(page, b, "Scanner", ".scan", "scanner"); await page.locator(".scan [data-schliessen]").click(); return r; });
    await step(`${b.name}: Tresor & Backup`, async () => { await footer(page, "Tresor & Backup"); await page.locator("[data-zweiter-ort]").waitFor(); return pruefe(page, b, "Tresor & Backup", "main", "tresor"); });
    await step(`${b.name}: keine Seitenfehler`, async () => soll(!errors.length, errors.slice(0, 3)));
    await c.close();
    const d = await neu(`${app.base}?demo=1`);
    await step(`${b.name}: Steuer-Fenster`, async () => {
      await menuEintrag(d.pg, "Steuermappe"); await d.pg.locator("[data-steuermappe]").waitFor();
      await d.pg.locator("[data-steuer-vorschlag]").first().locator("[data-steuer-andere]").click(); await d.pg.locator("[data-steuer-dialog]").waitFor();
      return pruefe(d.pg, b, "Steuer", "[data-steuer-dialog]", "steuer");
    });
    await d.c.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("B12 Knopfmaß"));
