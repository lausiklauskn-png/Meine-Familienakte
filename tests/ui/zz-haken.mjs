import { startApp, launchBrowser, ready, zuSeite } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
const app = await startApp(); const browser = await launchBrowser();
try {
  for (const [w, h] of [[360, 740], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: "de-DE", serviceWorkers: "block" });
    await context.addInitScript(windowStub);
    await context.addInitScript(() => { try { localStorage.setItem("probe-werkstand", "1"); } catch { /* ohne Speicher: Probe läuft trotzdem */ } });
    const page = await context.newPage(); page.setDefaultTimeout(25000);
    await page.goto(app.base + "?demo=1", { waitUntil: "networkidle" }); await ready(page);
    const scan = async (n) => { await page.waitForTimeout(400); const r = await page.evaluate(() => { const o = []; for (const e of document.querySelectorAll("button, a.button, .badge, .chip, [role=status], [data-stand], .einr-k, span, small, strong, p, li")) { if (!e.offsetParent) continue; const eigen = [...e.childNodes].filter((x) => x.nodeType === 3).map((x) => x.nodeValue).join(""); const svg = e.matches("button, a") && e.querySelector("svg[class*=check]"); if (!/[✓✔☑]/.test(eigen) && !svg) continue; const c = getComputedStyle(e); o.push(`${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/).slice(0, 2).join(".")} „${(e.getAttribute("aria-label") || e.textContent).trim().replace(/\s+/g, " ").slice(0, 40)}“ ${svg ? "[svg " + svg.getAttribute("class").replace("lucide ", "") + "]" : ""} farbe=${c.color} ${e.disabled ? "disabled" : ""} ${e.getAttribute("aria-pressed") || ""}`); } return o; }); const m = new Map(); for (const x of r) m.set(x, (m.get(x) || 0) + 1); console.log(`== ${n}@${w}`); for (const [k, v] of m) console.log(`  ${v}× ${k}`.slice(0, 230)); };
    await scan("start");
    await zuSeite(page, "inbox"); await ready(page);
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: "Notiz_Ahornweg.txt", mimeType: "text/plain", buffer: Buffer.from("Notiz Ahornweg (erfunden)") }, { name: "Rechnung_Birkenhof.txt", mimeType: "text/plain", buffer: Buffer.from("Rechnung Birkenhof 12,50 EUR") }]);
    await page.locator(".intake-queue-item").nth(1).waitFor({ timeout: 30000 }); await scan("inbox");
    await zuSeite(page, "documents"); await ready(page); await page.locator("[data-bibliothek-auge]").first().click(); await scan("documents");
    await zuSeite(page, "cockpit"); await ready(page); await scan("cockpit");
    await page.locator("[data-vorgang-zeile] button[data-cockpit-eintrag]").nth(3).click(); await page.locator("[data-vorgang-werkzeuge]").waitFor(); await scan("vorgang");
    for (const s of ["reminders", "security", "einstellungen", "steuer"]) { await zuSeite(page, s); await ready(page); await scan(s); }
    await context.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(0);
