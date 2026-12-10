// B7 (HS2 10.12.2026): je Vorgang genau ein benannter Fortschrittsbalken, nie zwei übereinander; Hintergrund-Vorgänge als je eine
// benannte Zeile oben in der Hülle – auch aus einem eingebetteten Rahmen (postMessage, wie künftig Organizer/Workflow PDF).
// Teil 1 bei 1280 und 360 px: drei Vorgänge gleichzeitig (zwei per Ereignis, einer aus einem Rahmen) → drei Zeilen, jede mit Namen
// und Balken, keine überlagert eine andere, nichts über den Rand; Ende nimmt nur die eigene Zeile. Teil 2: echte Sicherung (gestellte
// SD-Karte) – während sie läuft genau EIN Balken „Sicherung“, keine zweite Anzeige („Sicherung läuft …“ als Meldung) dazu.
// Gegenprobe (alter Stand, siehe PR): keine Zeilen, Sicherung nur als Textmeldung ohne Balken → rot.
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, ready, footer, step, soll, summary, collectErrors, vollsicherungStarten, ROOT } from "./_harness.mjs";
import path from "node:path";

const FOTOS = path.join(ROOT, "docs/vorschau/fa-kleinbloecke");
const app = await startApp(); const browser = await launchBrowser();
try {
  for (const b of [{ name: "1280", viewport: { width: 1280, height: 800 } }, { name: "360", viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }]) {
    const ctx = await browser.newContext({ viewport: b.viewport, locale: "de-DE", isMobile: !!b.isMobile, hasTouch: !!b.hasTouch });
    const page = await ctx.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await step(`${b.name}: drei Vorgänge gleichzeitig → drei benannte Zeilen mit Balken, keine überlagert eine andere`, async () => {
      await page.evaluate(() => {
        const melde = (d) => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: d }));
        melde({ id: "probe-sicherung", name: "Sicherung", n: 12, gesamt: 40, text: "Dateien geprüft" });
        melde({ id: "probe-eingang", name: "Eingang lesen" });
        const f = document.createElement("iframe"); f.srcdoc = "<script>parent.postMessage({ typ: 'fa-vorgang', id: 'organizer', name: 'Organizer sortiert', n: 3, gesamt: 9 }, '*')</scr" + "ipt>";
        f.setAttribute("data-probe-rahmen", ""); document.body.appendChild(f);
      });
      await page.waitForFunction(() => document.querySelectorAll("[data-hintergrund-zeilen] [role=progressbar]").length === 3, null, { timeout: 5000 }).catch(() => {});
      const r = await page.evaluate(() => {
        const zeilen = [...document.querySelectorAll("[data-hintergrund-zeilen] [role=progressbar]")];
        const kaesten = zeilen.map((z) => z.getBoundingClientRect());
        const ueber = kaesten.some((a, i) => kaesten.some((c, j) => j > i && a.top < c.bottom - 1 && c.top < a.bottom - 1 && a.left < c.right && c.left < a.right));
        return { namen: zeilen.map((z) => z.getAttribute("aria-label")), balken: zeilen.map((z) => !!z.querySelector(".fa-fortschritt-balken")), ueber,
          raus: kaesten.some((k) => k.right > innerWidth + 1 || k.left < -1), oben: zeilen.length ? Math.round(kaesten[0].top) : null };
      });
      return soll(r.namen.length === 3 && r.namen.includes("Sicherung") && r.namen.includes("Eingang lesen") && r.namen.includes("Organizer sortiert") && r.balken.every(Boolean) && !r.ueber && !r.raus, r) && r.namen.join(" · ");
    });
    await step(`${b.name}: Stand steht am Balken („12 von 40“), unbestimmt läuft ein Streifen (kein Drehen)`, async () => {
      const r = await page.evaluate(() => ({ stand: document.querySelector("[data-hintergrund-vorgang='probe-sicherung']")?.textContent || "",
        breite: document.querySelector("[data-hintergrund-vorgang='probe-sicherung'] .fa-fortschritt-balken > i")?.style.width,
        unbestimmt: document.querySelector("[data-hintergrund-vorgang='probe-eingang']")?.classList.contains("unbestimmt"),
        dreht: document.querySelectorAll("[data-hintergrund-zeilen] .punkte, [data-hintergrund-zeilen] .spin").length }));
      return soll(/12 von 40/.test(r.stand) && r.breite === "30%" && r.unbestimmt && r.dreht === 0, r);
    });
    await page.screenshot({ path: path.join(FOTOS, `hintergrund-zeilen-${b.name}.png`) });
    await step(`${b.name}: gleicher Vorgang meldet neu → dieselbe Zeile (nicht zwei); Ende nimmt nur seine Zeile`, async () => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: { id: "probe-sicherung", n: 20, gesamt: 40 } })));
      const zwei = await page.locator("[data-hintergrund-zeilen] [role=progressbar][aria-label='Sicherung']").count();
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("familienakte:vorgang", { detail: { id: "probe-eingang", ende: true } })));
      await page.waitForTimeout(100);
      const rest = await page.locator("[data-hintergrund-zeilen] [role=progressbar]").evaluateAll((z) => z.map((x) => x.getAttribute("aria-label")));
      return soll(zwei === 1 && rest.length === 2 && !rest.includes("Eingang lesen"), { zwei, rest });
    });
    await step(`${b.name}: keine Seitenfehler`, async () => soll(!errors.length, errors.slice(0, 3)));
    await ctx.close();
  }

  // ---------- Teil 2: echte Sicherung ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "de-DE" });
  await ctx.addInitScript(capacitorStub + "\n" + ordnerStub("android"));
  await ctx.addInitScript(() => {
    // Mitschreiben: wie viele Balken/Anzeigen für die Sicherung höchstens gleichzeitig standen.
    window.__sicherungMax = { balken: 0, meldung: 0, beide: 0 };
    new MutationObserver(() => {
      const balken = document.querySelectorAll("[role=progressbar][aria-label='Sicherung']").length;
      const meldung = [...document.querySelectorAll(".global-activity-row")].filter((r) => /Sicherung läuft/.test(r.textContent || "")).length;
      const m = window.__sicherungMax; m.balken = Math.max(m.balken, balken); m.meldung = Math.max(m.meldung, meldung); m.beide = Math.max(m.beide, balken + meldung);
    }).observe(document, { childList: true, subtree: true, characterData: true, attributes: true });
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await step("Echte Sicherung: genau EIN benannter Balken „Sicherung“, keine zweite Anzeige dazu; danach weg", async () => {
    await footer(page, "Tresor & Backup");
    await vollsicherungStarten(page);
    await page.waitForFunction(() => /Installationsdatei/.test(document.body.innerText), null, { timeout: 60000 });
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ ...window.__sicherungMax, danach: document.querySelectorAll("[role=progressbar][aria-label='Sicherung']").length }));
    return soll(r.balken === 1 && r.beide === 1 && r.danach === 0, r) && JSON.stringify(r);
  });
  await step("keine Seitenfehler (Sicherung)", async () => soll(!errors.length, errors.slice(0, 3)));
  await ctx.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("B7 Fortschritt"));
