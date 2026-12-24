// 2.28.125 (HS5): die Familienakte nimmt Übergaben aus der Privaten Akte (Ziel „familienakte“ über den Pro-Tresor) wie die übrigen
// Pro-Übergaben an – mit den Organizer-Angaben als Vorschlag: die Datei wird ein Eingang, `organizer-index.json` nie eine Unterlage, sondern
// der Vorschlag an diesem Eingang. Vorher (main) wies die Akte `quelle: "private-akte"` ab. Gegenprobe: ein Index von einer anderen App
// (BookLedgerPro) bleibt eine gewöhnliche Übergabe. Pro-Tresor gestellt (Capacitor-Hülle). Alle Daten erfunden.
import { capacitorStub } from "./_capacitor-stub.mjs";
import { startApp, launchBrowser, DESKTOP, ready, step, soll, summary, fail } from "./_harness.mjs";

const tresorStub = (quelleIndex) => {
  const enc = (t) => new TextEncoder().encode(t);
  const datei = enc("Erfundene Beitragsrechnung der Muster Versicherung AG, Beitrag 214,50 EUR.");
  const index = enc(JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-18T08:00:00.000Z", dateien: [{ pfad: "Beitrag 2026.txt", name: "Beitrag 2026.txt", groesse: datei.length,
    pruefstand: "frei", kategorie: "Versicherungen", schriftstueck: "Beitragsrechnung", absender: "Muster Versicherung AG", sicherheit: { kategorie: "bitte prüfen" }, gruende: {}, betraege: [{ rolle: "beitrag", cent: 21450, haupt: true }] }] }));
  const hex = async (b) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const b64 = (b) => btoa(String.fromCharCode(...b));
  const S = window.__tresor = { quittiert: [] };
  const eintraege = async () => [
    { entryId: "pa-1", bytes: datei, vertrag: { vertrag: "familienakte-uebergabe/1", id: "pa-uebergabe-1", quelle: "private-akte", ziel: "familienakte", dokumentId: "organizer:" + (await hex(datei)).slice(0, 32), name: "Beitrag 2026.txt", mime: "text/plain", groesse: datei.length, sha256: await hex(datei), bezug: "organizer-probe" } },
    { entryId: "pa-2", bytes: index, vertrag: { vertrag: "familienakte-uebergabe/1", id: "pa-uebergabe-2", quelle: quelleIndex, ziel: "familienakte", dokumentId: "organizer:index:probe", name: "organizer-index.json", mime: "application/json", groesse: index.length, sha256: await hex(index), bezug: "organizer-probe" } },
  ];
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => ({ status: "offen", id: "tresor-probe-pa", uebergaben: true }),
    uebergabeEingang: async () => ({ items: (await eintraege()).filter((e) => !S.quittiert.includes(e.entryId)).map((e) => ({ entryId: e.entryId, vertrag: e.vertrag })) }),
    uebergabeLesen: async ({ entryId }) => { const e = (await eintraege()).find((x) => x.entryId === entryId); return { vertrag: e.vertrag, data: b64(e.bytes) }; },
    uebergabeQuittieren: async ({ entryId }) => { S.quittiert.push(entryId); return { stand: "im-eingang" }; },
    uebergabeStand: async () => ({ bestaetigt: false }),
  };
};
const eingangLesen = (page) => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains("eingang")) { db.close(); ok([]); return; } const t = db.transaction("eingang"); const a = t.objectStore("eingang").getAll(); t.oncomplete = () => { db.close(); ok(a.result.map((e) => ({ name: e.file?.name, quelle: e.proUebergabe?.quelle, vorschlag: e.uebergabeVorschlag?.quelle || null, art: e.uebergabeVorschlag?.dokumentart || null, hinweis: e.uebergabeVorschlag?.hinweis || "" }))); }; }; r.onerror = () => ok([]); }));

const app = await startApp(); const browser = await launchBrowser();
const lauf = async (quelleIndex) => {
  const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  await context.addInitScript(capacitorStub);
  await context.addInitScript(tresorStub, quelleIndex);
  await context.addInitScript(() => { localStorage.setItem("familienakte-mail-wahl-v1", JSON.stringify({ empfang: "eigen", versand: "mailapp", brainAuto: true })); });
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await page.waitForFunction(() => window.__tresor.quittiert.length >= 2, null, { timeout: 45000 }).catch(() => undefined);
  let e = []; for (let i = 0; i < 40; i++) { e = await eingangLesen(page); if (e.some((x) => x.vorschlag) || (e.length >= 2)) break; await page.waitForTimeout(500); }
  const q = await page.evaluate(() => window.__tresor.quittiert); await context.close();
  return { e, q };
};
try {
  await step("Aus der Privaten Akte: Datei wird ein Eingang mit Vorschlag „Datei-Organizer“ (Art, Absender, Betrag), der Index ist keine Unterlage; beide quittiert", async () => {
    const { e, q } = await lauf("private-akte");
    const datei = e.find((x) => x.name === "Beitrag 2026.txt");
    const ok = e.length === 1 && datei?.quelle === "private-akte" && datei.vorschlag === "Datei-Organizer" && datei.art === "Beitragsrechnung" && /Muster Versicherung AG/.test(datei.hinweis) && /Beitrag 214,50 €/.test(datei.hinweis) && q.length === 2;
    return soll(ok, { e, q }) && `${e.length} Eingang „${datei?.name}“ · Vorschlag ${datei?.vorschlag}: ${datei?.art} · ${datei?.hinweis.slice(0, 70)}`;
  });
  await step("Gegenprobe: derselbe Index von BookLedgerPro ist keine Organizer-Sortierung – er bleibt eine gewöhnliche Übergabe (zweiter Eingang), die Datei bekommt keinen Vorschlag", async () => {
    const { e } = await lauf("bookledgerpro");
    return soll(e.length === 2 && e.some((x) => x.name === "organizer-index.json") && !e.find((x) => x.name === "Beitrag 2026.txt")?.vorschlag, e) && e.map((x) => x.name).join(", ");
  });
  // 2.28.142 (HS-WPP): Verlustwege aus der Privaten Akte – hier am Eingang aus dem Pro-Tresor.
  await step("Unlesbares und Beschädigtes wird nicht quittiert und bleibt im Tresor; zwei verschiedene Dateien gleichen Namens (und gleicher Größe) werden zwei Eingänge, jede einzeln quittiert", async () => {
    const context = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
    await context.addInitScript(capacitorStub);
    await context.addInitScript(() => {
      const hex = async (b) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join(""), enc = (t) => new TextEncoder().encode(t);
      const S = window.__tresor = { quittiert: [] }, L = [["gut-1", "Bescheid.txt", "Erfundener Bescheid A, 12 Euro."], ["gut-2", "Bescheid.txt", "Erfundener Bescheid B, 19 Euro."], ["unlesbar", "Kaputt.txt", "Erfundener Brief C."], ["beschaedigt", "Verfälscht.txt", "Erfundener Brief D."]];
      const v = async ([id, name, t]) => { const b = enc(t); return { vertrag: "familienakte-uebergabe/1", id: "u-" + id, quelle: "private-akte", ziel: "familienakte", dokumentId: "dok-" + id, name, mime: "text/plain", groesse: b.length, sha256: await hex(b), bezug: "organizer-probe" }; };
      window.Capacitor.Plugins.FamilienakteTresor = {
        zustand: async () => ({ status: "offen", id: "tresor-probe-pa", uebergaben: true }),
        uebergabeEingang: async () => ({ items: await Promise.all(L.filter(([id]) => !S.quittiert.includes(id)).map(async (e) => ({ entryId: e[0], vertrag: await v(e) }))) }),
        uebergabeLesen: async ({ entryId }) => { const e = L.find((x) => x[0] === entryId); if (entryId === "unlesbar") throw Object.assign(new Error("x"), { code: "TRESOR_BESCHAEDIGT" });
          return { vertrag: await v(e), data: btoa(String.fromCharCode(...enc(entryId === "beschaedigt" ? "Erfundener Brief X." : e[2]))) }; },
        uebergabeQuittieren: async ({ entryId }) => { S.quittiert.push(entryId); return { stand: "im-eingang" }; }, uebergabeStand: async () => ({ bestaetigt: false }),
      };
      localStorage.setItem("familienakte-mail-wahl-v1", JSON.stringify({ empfang: "eigen", versand: "mailapp", brainAuto: true }));
    });
    const page = await context.newPage(); page.setDefaultTimeout(15000);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    await page.waitForFunction(() => window.__tresor.quittiert.length >= 2, null, { timeout: 45000 }); await page.waitForTimeout(2500);
    const e = await eingangLesen(page), q = await page.evaluate(() => window.__tresor.quittiert); await context.close();
    return soll(e.length === 2 && e.every((x) => x.name === "Bescheid.txt") && [...q].sort().join() === "gut-1,gut-2", { e, q }) && `quittiert: ${q.join(", ")}; offen geblieben: unlesbar, beschaedigt`;
  });
} catch (err) { fail("Ablauf", String(err?.message || err)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Annahme aus der Privaten Akte (2.28.125)"));
