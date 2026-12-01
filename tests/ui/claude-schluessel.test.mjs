// „Direkt mit Claude“ in der Pro-App: der eigene Schlüssel wird verschlüsselt im Speicher der App abgelegt und ist nach dem Neuladen
// wieder da – auch bei gesperrtem Pro-Tresor (Klaus 01.12.2026, Gerätetest: nach dem Update war der Schlüssel weg). Eine Ablage von
// vor 2.28.91 (hinter dem Tresor) wird nach „Tresor entsperren“ gelesen und umgezogen.
// Gestellte Hülle und gestellter Pro-Tresor; der Schlüssel ist erfunden; kein Netz.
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
    entsperren: async () => { localStorage.removeItem("__probe_tresor_zu"); return { status: "offen", id: "tresor-a", uebergaben: true }; },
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
    soll((await fenster.locator("[data-claude-ort]").getAttribute("data-claude-ort")) === "geraet", "Ort ist nicht der Speicher der App");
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
  await step("Tresor gesperrt (wie nach einem Update): der Schlüssel ist trotzdem da", async () => {
    await page.evaluate(() => localStorage.setItem("__probe_tresor_zu", "1"));
    await oeffnen();
    await page.locator("[data-claude-bereit]").waitFor();
    await fenster.locator("[data-claude-einstellungen] > summary").click();
    soll(/… obe_/.test(await fenster.locator("[data-claude-einstellungen]").innerText()), "Schlüssel fehlt bei gesperrtem Tresor");
    await page.evaluate(() => localStorage.removeItem("__probe_tresor_zu"));
    return "gesperrt: Schlüssel da";
  });
  await step("Ablage von früher (hinter dem Tresor): gesperrt steht „Tresor entsperren“ da; danach ist der Schlüssel da und umgezogen", async () => {
    // Ein Paket, wie es 2.28.89/90 abgelegt haben: mit dem Geheimnis der Profile verschlossen, das im (gestellten) Tresor liegt.
    await page.evaluate(async (klar) => {
      const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
      const unhex = (t) => Uint8Array.from(t.match(/../g), (h) => parseInt(h, 16));
      const b64 = (b) => { let t = ""; for (const x of new Uint8Array(b)) t += String.fromCharCode(x); return btoa(t); };
      const geheim = hex(crypto.getRandomValues(new Uint8Array(32)));
      const k = hex(await crypto.subtle.digest("SHA-256", unhex(geheim))).slice(0, 8);
      localStorage.setItem("__probe_tresor_profil", JSON.stringify({ format: "familyprojekt-maske-profil", version: 1, schreiber: "familienakte", geaendert: Date.now(), schluessel: { [k]: geheim }, eigenerSchluessel: k, eintraege: [], nieVerdecken: [] }));
      const te = new TextEncoder(), F = "familyprojekt-claude-ablage";
      const basis = await crypto.subtle.importKey("raw", unhex(geheim), "HKDF", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: te.encode(F), info: te.encode("schluessel-v1") }, basis, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const daten = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(`schluessel|${k}`) }, key, te.encode(klar));
      localStorage.setItem("familienakte_claude_schluessel_v1", JSON.stringify({ format: F, v: 1, zweck: "schluessel", k, iv: b64(iv), daten: b64(daten) }));
      localStorage.setItem("__probe_tresor_zu", "1");
    }, SCHLUESSEL);
    await oeffnen();
    await page.locator("[data-claude-ohne-schluessel]").waitFor();
    soll((await fenster.locator("[data-claude-ort]").getAttribute("data-claude-ort")) === "gesperrt", "Hinweis auf den Tresor fehlt");
    await fenster.locator("[data-claude-tresor-entsperren]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    const paket = await page.evaluate(() => JSON.parse(localStorage.getItem("familienakte_claude_schluessel_v1") || "{}"));
    soll(paket.k === "geraet", `nicht umgezogen: k=${paket.k}`);
    await page.evaluate(() => localStorage.setItem("__probe_tresor_zu", "1"));
    await oeffnen(); await page.locator("[data-claude-bereit]").waitFor();
    await page.evaluate(() => localStorage.removeItem("__probe_tresor_zu"));
    await oeffnen(); await page.locator("[data-claude-bereit]").waitFor();
    const s = await speicher();
    return soll(!s.includes("sk-ant") && !s.includes("Probe_"), "Schlüssel im Klartext gespeichert") && "entsperrt → gelesen → umgezogen → auch gesperrt lesbar";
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
