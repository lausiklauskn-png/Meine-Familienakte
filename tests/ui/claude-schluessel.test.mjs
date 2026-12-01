// „Direkt mit Claude“ (Stufe K1) in der Pro-App: der eigene Schlüssel wird verschlüsselt abgelegt und ist nach dem Neuladen wieder da –
// aber nur, solange der Pro-Tresor offen ist. Gestellte Hülle und gestellter Pro-Tresor; der Schlüssel ist erfunden; kein Netz.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, collectErrors } from "./_harness.mjs";

const SCHLUESSEL = `sk-ant-api03-${"Probe_".repeat(14)}`; // erfunden, hat nur die Form
const tresor = () => {
  const K = "__probe_tresor_profil";
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: localStorage.getItem("__probe_tresor_zu") ? "gesperrt" : "offen", id: "tresor-a", uebergaben: true }),
    uebergabeEingang: async () => ({ items: [] }),
    profilLesen: async () => ({ items: localStorage.getItem(K) ? [{ schreiber: "familienakte", datum: 2, sha256: "a".repeat(64), text: localStorage.getItem(K) }] : [] }),
    profilSchreiben: async ({ vaultId, text }) => { localStorage.setItem(K, text); return { vaultId, entryId: "e1", sha256: "c".repeat(64), size: text.length }; },
  };
};
const app = await startApp();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(tresor);
  let anfragen = 0;
  await context.route("https://api.anthropic.com/**", async (route) => { anfragen++; await route.abort(); });
  const page = await context.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const oeffnen = async () => {
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg]").waitFor();
    if ((await page.locator("[data-ki-weg-knopf=claude]").getAttribute("aria-checked")) !== "true") await page.locator("[data-ki-weg-knopf=claude]").click();
    await page.locator("[data-claude-ohne-schluessel], [data-claude-bereit]").first().waitFor();
  };
  const speicher = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  const fenster = page.locator("[data-claude]");

  await step("Pro mit offenem Tresor: Schlüssel eintragen – gespeichert ist nur Verschlüsseltes", async () => {
    await oeffnen();
    soll((await fenster.locator("[data-claude-ort]").getAttribute("data-claude-ort")) === "tresor", "Ort ist nicht der Tresor");
    await fenster.locator("[data-claude-schluessel]").fill(SCHLUESSEL);
    await fenster.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    const s = await speicher();
    soll(/familienakte_claude_schluessel_v1/.test(s) && /familyprojekt-claude-ablage/.test(s), "kein Paket gespeichert");
    return soll(!s.includes("sk-ant") && !s.includes("Probe_"), "Schlüssel im Klartext gespeichert") && "Paket ohne Klartext";
  });
  await step("Nach dem Neuladen: der Schlüssel ist wieder da, gezeigt werden nur die letzten Zeichen", async () => {
    await oeffnen();
    await page.locator("[data-claude-bereit]").waitFor();
    await fenster.locator("[data-claude-einstellungen] > summary").click();
    const t = await fenster.locator("[data-claude-einstellungen]").innerText();
    soll(/… obe_/.test(t) && !t.includes(SCHLUESSEL), t.slice(0, 200));
    return soll(!(await page.content()).includes(SCHLUESSEL), "Schlüssel steht in der Seite");
  });
  await step("Tresor gesperrt: der gespeicherte Schlüssel ist nicht lesbar", async () => {
    await page.evaluate(() => localStorage.setItem("__probe_tresor_zu", "1"));
    await oeffnen();
    await page.locator("[data-claude-ohne-schluessel]").waitFor();
    soll((await fenster.locator("[data-claude-ort]").getAttribute("data-claude-ort")) === "gesperrt", "Ort");
    await page.evaluate(() => localStorage.removeItem("__probe_tresor_zu"));
    await oeffnen(); await page.locator("[data-claude-bereit]").waitFor();
    return "gesperrt: Eingabe verlangt · wieder offen: Schlüssel da";
  });
  await step("„Entfernen“ löscht das Paket", async () => {
    await fenster.locator("[data-claude-einstellungen] > summary").click();
    await fenster.locator("[data-claude-schluessel-weg]").click();
    await page.locator("[data-claude-ohne-schluessel]").waitFor();
    soll(!/familienakte_claude_schluessel_v1/.test(await speicher()), "Paket noch da");
    await oeffnen();
    return soll(await page.locator("[data-claude-ohne-schluessel]").count() === 1, "Schlüssel nach dem Neuladen wieder da");
  });
  await step("Dabei ging keine Anfrage an Anthropic hinaus", async () => soll(anfragen === 0, `${anfragen} Anfragen`));
  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || errors.slice(0, 2).join(" | "));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Direkt mit Claude – Schlüssel in der Pro-App"));
