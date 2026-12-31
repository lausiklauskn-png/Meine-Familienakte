// B11 (HS2 10.12.2026): Originale im Pro-Tresor je Bereich in einem Unterordner – von selbst, ohne Ordnerwahl. Probe über den echten
// Weg „In den Tresor umziehen“ (Android-Hülle und Pro-Tresor gestellt, erfundene Beispielfamilie): der Fahrzeugschein, verknüpft mit
// dem Auto der Akte, geht nach „Fahrzeuge/Auto“; der Impfpass nach „Gesundheit & Pflege“ (Klartext); jedes Original bekommt einen gültigen
// Unterordner. Gegenprobe (alter Stand, siehe PR): kein Unterordner wird übergeben → rot. Die Ablage im Tresor selbst prüft die
// Java-Probe (tools/native/test-pro-tresor.mjs).
import { vaultFixture } from "./_vault-fixture.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { ordnerStub } from "./_ordner-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors } from "./_harness.mjs";

const tresorStub = `(() => {
  const T = window.__tresor = { status: 'offen', id: 'erfundener-tresor-1', dateien: new Map(), ordner: {}, gespeichert: 0 };
  const hex = async (u) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', u))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const unb64 = (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: T.status, id: T.id, ort: 'SD/USB (3039-3234)/Family-Projekt', uebergaben: true }),
    speichern: async (a) => { const u = unb64(a.data), sha256 = await hex(u), entryId = 'e-' + sha256.slice(0, 32); T.dateien.set(entryId, u); T.gespeichert++;
      T.ordner[a.name] = a.ordner === undefined ? null : a.ordner; return { vaultId: a.vaultId, entryId, sha256, size: u.length }; },
    lesen: async (a) => { const u = T.dateien.get(a.entryId); if (!u) throw new Error('fehlt'); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return { data: btoa(s) }; },
    sperren: async () => { T.status = 'gesperrt'; }, entsperren: async () => { T.status = 'offen'; return { status: 'offen', id: T.id }; },
  };
})();`;

const app = await startApp(); const browser = await launchBrowser();
try {
  const context = await browser.newContext(DESKTOP);
  await context.addInitScript(capacitorStub + "\n" + ordnerStub("android") + "\n" + tresorStub);
  const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); await f.saveLocalDocument(await f.browserVault(), new File(["Erfundener eigener Brief"], "Eigener-Brief.txt", { type: "text/plain" }), { category: "Archiv", documentDate: "2026-11-01", notes: null }); }); // nur Beispiele: nichts umzuziehen (2.28.158)
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await footer(page, "Tresor & Backup");
  const panel = page.locator("[data-pro-tresor]");
  await step("„In den Tresor umziehen“ läuft durch", async () => {
    await panel.locator("[data-tresor-umziehen]").click();
    const fertig = panel.locator('[data-tresor-umzug][data-umzug-stand="fertig"], [data-tresor-umzug][data-umzug-stand="fehler"]'); await fertig.waitFor({ timeout: 120000 });
    return (await fertig.innerText()).slice(0, 80);
  });
  const ordner = await page.evaluate(() => window.__tresor.ordner);
  const von = (re) => Object.entries(ordner).filter(([n]) => re.test(n)).map(([, o]) => o);
  await step("Fahrzeugschein (mit dem Auto der Akte verknüpft) → „Fahrzeuge/Auto“", async () => soll(von(/Fahrzeugschein/).length >= 1 && von(/Fahrzeugschein/).every((o) => o === "Fahrzeuge/Auto"), von(/Fahrzeugschein/)) && von(/Fahrzeugschein/)[0]);
  await step("Impfpass → „Gesundheit & Pflege“ (Klartext wie der Bereich)", async () => soll(von(/Impfpass/).every((o) => o === "Gesundheit & Pflege") && von(/Impfpass/).length >= 1, von(/Impfpass/)) && von(/Impfpass/)[0]);
  await step("Jede Unterlage bekommt einen gültigen Unterordner (ohne Ordnerwahl), nur die Fingerabdruck-Liste nicht", async () => {
    const unterlagen = Object.entries(ordner).filter(([n]) => !/fingerabdr/i.test(n));
    const schlecht = unterlagen.filter(([, o]) => typeof o !== "string" || !o || o.split("/").length > 2 || o.split("/").some((t) => !t || t.length > 60 || /[<>:"\\|?*]/.test(t) || [...t].some((z) => z.charCodeAt(0) < 32) || /^[\s.]|[\s.]$/.test(t)));
    const arten = [...new Set(unterlagen.map(([, o]) => o))];
    return soll(unterlagen.length >= 5 && !schlecht.length && arten.length >= 4, { schlecht, arten }) && `${unterlagen.length} Originale in ${arten.length} Ordnern: ${arten.join(" · ")}`;
  });
  await step("keine Seitenfehler", async () => soll(!errors.filter((e) => !/Failed to load resource|cdnjs|ERR_TUNNEL/.test(e)).length, errors));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("B11 Pro-Tresor-Unterordner"));
