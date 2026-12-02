// Windows-App (Klaus 02.12.2026: „die Spracheingabe über die Windows-Plattform … war sehr schlecht. Angeschlossene Mikrofone wurden
// nicht angesprochen“). Gestellt: die Windows-Hülle meldet FamilienakteDiktat.art = "windows-sapi", der Browser kennt zwei
// Mikrofone. Geprüft: die Karte nennt den ersten Weg „Windows“ (nicht „Google“), rät zu „Auf dem Gerät“, die Mikrofon-Liste zeigt
// die angeschlossenen Mikrofone, und der Hinweis sagt, dass Windows nur das Standardmikrofon hört. Gegenrichtung: ohne die Hülle „Google“.
import { readFileSync } from "node:fs";
import { vaultFixture } from "./_vault-fixture.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors } from "./_harness.mjs";

const windowsStub = `(() => {
  window.FamilienakteDiktat = { offlineFaehig: true, art: 'windows-sapi' };
  const md = navigator.mediaDevices || {};
  md.enumerateDevices = async () => [
    { kind: 'audioinput', deviceId: 'default', label: 'Standard' },
    { kind: 'audioinput', deviceId: 'usb-1', label: 'USB-Mikrofon (Konferenz)' },
    { kind: 'audioinput', deviceId: 'bt-2', label: 'Headset (Bluetooth)' },
  ];
})();`;

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const windows of [true, false]) {
    const context = await browser.newContext(DESKTOP);
    if (windows) await context.addInitScript(windowsStub);
    const page = await context.newPage(); page.setDefaultTimeout(15000);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
    const karte = page.locator("[data-spracherkennung]");
    await footer(page, "Sicherheitscenter"); await karte.waitFor();
    if (windows) {
      await step("Windows: erster Weg heißt „Windows“, Rat zu „Auf dem Gerät“", async () => {
        const chip = (await karte.locator('[data-sr-weg="google"]').innerText()).trim();
        soll(chip === "Windows", chip);
        const rat = await karte.locator("[data-sr-windows]").innerText();
        return soll(/Auf dem Gerät/.test(rat) && /Standardmikrofon/.test(rat), rat) && chip;
      });
      await step("Windows: angeschlossene Mikrofone stehen zur Wahl; Hinweis nennt das Standardmikrofon", async () => {
        const opt = await karte.locator("[data-sr-mikrofon] option").allInnerTexts();
        soll(opt.some((t) => /USB-Mikrofon/.test(t)) && opt.some((t) => /Headset/.test(t)) && !opt.some((t) => /^Standard$/.test(t)), opt);
        await karte.locator("[data-sr-mikrofon] select").selectOption("usb-1");
        const hin = await karte.locator("[data-sr-mikrofon] small").innerText();
        return soll(/Standardmikrofon/.test(hin) && (await page.evaluate(() => localStorage.getItem("fb-mikrofon"))) === "usb-1", hin) && opt.join(" · ");
      });
      await step("Whisper schaltet das gewählte Mikrofon in jedem Feld vor (nicht nur nach dem Besuch der Karte)", async () => {
        const q = readFileSync(new URL("../../app/spracherkennung.ts", import.meta.url), "utf8");
        const k = q.slice(q.indexOf("export function whisperKonstruktor"), q.indexOf("export const mikro ="));
        return soll(/mikrofonVorschalten\(window\)/.test(k), "whisperKonstruktor ohne mikrofonVorschalten") && "mikrofonVorschalten im Konstruktor";
      });
    } else {
      await step("Gegenrichtung ohne Windows-Hülle: erster Weg heißt „Google“, kein Windows-Rat", async () => {
        const chip = (await karte.locator('[data-sr-weg="google"]').innerText()).trim();
        return soll(chip === "Google" && await karte.locator("[data-sr-windows]").count() === 0, chip) && chip;
      });
    }
    await step(`Keine Seitenfehler (${windows ? "Windows" : "Browser"})`, async () => { const e = errors.filter((x) => !/cdnjs|ERR_TUNNEL|Failed to load resource|favicon/.test(x)); return soll(!e.length, e.join(" | ")); });
    await context.close();
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Windows-Mikrofon"));
