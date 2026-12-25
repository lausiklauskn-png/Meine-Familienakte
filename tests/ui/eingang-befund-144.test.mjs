// 2.28.144 (Gerätefund 2.28.143, 557 Dateien aus dem Organizer): zwei verschiedene Prüfbescheinigungen (anderes Auto, anderes Jahr) sind sich zu 86 % ähnlich. Bis
// 2.28.143 galt die zweite als „lag schon in der Akte“ und wurde nicht abgelegt. Ablauf: Stand 2.28.143 gestellt (__textAlleinAlt) → der Brief fehlt; neue Fassung →
// oben „1 von 1 wiedererkannten Briefen bitte ansehen?“, Zeile „Anderer Brief?“, „Diesen Brief jetzt ablegen“ holt ihn aus der eigenen Übergabe im (gestellten)
// Pro-Tresor. Dazu Zeilen ohne Unterlage mit ihrem Grund. Alle Daten erfunden.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, fail, soll } from "./_harness.mjs";
import { capacitorStub } from "./_capacitor-stub.mjs";
import { windowStub } from "./_stubs.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";
const app = await startApp(), browser = await launchBrowser(), FOTO = process.env.FOTOS;
const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
// Der gestellte Tresor merkt sich Gesendetes im localStorage – er übersteht das Neuladen wie eine SD-Karte.
await ctx.addInitScript(`(() => { if (location.origin !== ${JSON.stringify(new URL(app.base).origin)} || window.top !== window) return;` + capacitorStub + `
  const lager = () => JSON.parse(localStorage.getItem('probe-tresor') || '{}');
  window.Capacitor.Plugins.FamilienakteTresor = {
    zustand: async () => (localStorage.getItem('probe-gesperrt') ? { status: 'gesperrt' } : { status: 'offen', id: 'erfundener-tresor', uebergaben: true }),
    entsperren: async () => ({ status: 'offen', id: 'erfundener-tresor' }), sperren: async () => {},
    uebergabeSenden: async (a) => { const bytes = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0)); const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((x) => x.toString(16).padStart(2, '0')).join('');
      const l = lager(); l['e-' + sha.slice(0, 30)] = { ziel: a.ziel, data: a.data }; localStorage.setItem('probe-tresor', JSON.stringify(l)); return { vaultId: a.vaultId, entryId: 'e-' + sha.slice(0, 30), sha256: sha, size: bytes.length, stand: 'weitergegeben' }; },
    uebergabeGesendetLesen: async (a) => { const e = lager()[a.entryId]; if (!e || e.ziel !== a.ziel) throw Object.assign(new Error('fehlt'), { code: 'FA_DOKUMENT_FEHLT' }); return { data: localStorage.getItem('probe-verfaelscht') ? btoa('andere Bytes') : e.data }; },
    uebergabeStand: async () => ({ bestaetigt: false }), uebergabeEingang: async () => ({ items: [] }),
  }; })();`);
await ctx.addInitScript(windowStub);
await ctx.addInitScript(() => { if (localStorage.getItem("probe-alt")) globalThis.__textAlleinAlt = true; });
const hu = (kz, fin, tag, km, nr) => `Prüfstelle Beispielstadt GmbH Musterweg 1 12345 Beispielstadt\nBescheinigung über die Durchführung der Hauptuntersuchung nach Paragraph 29 der Straßenverkehrszulassungsordnung\nBericht Nummer ${nr} Datum der Untersuchung ${tag} Amtliches Kennzeichen ${kz} Fahrzeugidentifizierungsnummer ${fin} Wegstrecke ${km} Kilometer\n`
  + "Das Fahrzeug wurde nach den geltenden Vorschriften untersucht. Es wurden keine Mängel festgestellt. Die Prüfplakette wurde zugeteilt. Untersuchungsentgelt einschließlich Teiluntersuchung Abgasverhalten in bar erhalten. Bitte bewahren Sie diesen Bericht bis zur nächsten Hauptuntersuchung sorgfältig auf und führen Sie ihn auf Verlangen zuständigen Personen vor. Der amtlich anerkannte Sachverständige oder Prüfingenieur Unterschrift und Stempel der Prüfstelle.";
const A = hu("XX-AB 123", "WAAZZZ00000000111", "05.01.2015", "84.120", "4711001"), B = hu("XX-CD 987", "WBBZZZ00000000222", "09.02.2016", "121.733", "4820417"), C = hu("XX-EF 555", "WCCZZZ00000000333", "11.03.2017", "9.870", "4930822");
const offen = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(40000); await p.goto(app.base, { waitUntil: "networkidle" }); await ready(p); await vaultFixture(p); return p; };
const organizer = async (p) => { await p.locator("[data-ablegen-knopf]").click(); await p.locator('[data-ablegen="organizer"]').click(); await p.locator('[data-organizer-seite="bereit"]').waitFor({ timeout: 60000 });
  await p.frameLocator("[data-organizer-rahmen]").locator("[data-ordner-wahl]").waitFor({ timeout: 60000 }); const fr = p.frames().find((x) => /apps\/organizer\/index\.html/.test(x.url())); await fr.evaluate(() => { window.__briefe = []; addEventListener("do-rahmen-brief", (e) => window.__briefe.push({ ...e.detail })); }); return fr; };
const geben = async (fr, briefe, ziel) => { const vor = await fr.evaluate(() => window.__briefe.length); await fr.evaluate(async ({ briefe, ziel }) => { const dateien = [], ein = [];
  for (const b of briefe) { const f = new File([b.text], b.name, { type: "text/plain", lastModified: 1 }); dateien.push({ pfad: b.name, datei: f, text: b.text });
    ein.push({ pfad: b.name, name: b.name, groesse: f.size, pruefstand: "frei", sicherheit: { kategorie: "von dir" }, gruende: {}, kategorie: "Auto & Mobilität", schriftstueck: "Bescheinigung", absender: "Prüfstelle Beispielstadt GmbH", datum: b.datum, dringlichkeit: "keine", nummern: [], kurzfassung: "", paperless: { tags: [] }, ...(b.seite ? { herkunft: { datei: "Scan 7.pdf", groesse: 900, seiten: [b.seite] } } : {}) }); }
  return window.DO_RAHMEN.uebergeben({ ordner: "Scans", index: JSON.stringify({ format: "datei-organizer-index", fassung: 1, erstellt: "2026-12-24T08:00:00.000Z", dateien: ein, lernregeln: [], verlauf: [] }), dateien, fehlen: [], ...(ziel ? { ziel } : {}) }); }, { briefe, ziel });
  let b = []; for (let i = 0; i < 160; i++) { b = await fr.evaluate(() => window.__briefe); if (b.length >= vor + briefe.length) break; await new Promise((r) => setTimeout(r, 250)); } return b.slice(vor).map((x) => `${x.stand}: ${x.text}`); };
const stand = (p) => p.evaluate(async () => { const f = window.__vaultFixture, d = await f.readLocalVaultData(await f.browserVault()); return { kz: ["AB 123", "CD 987", "EF 555"].filter((k) => d.documents.some((x) => (x.textAuszug || "").includes(k))), n: d.documents.filter((x) => /^Scan 7/.test(x.originalName)).length, a: d.documents.filter((x) => (x.textAuszug || "").includes("AB 123")).map((x) => `${x.titel} ${x.documentDate} ${x.category}`).join() }; });
const eingang = async (p) => { await p.evaluate(() => { location.hash = "#inbox"; }); await p.locator("[data-eingang-kopf]").waitFor(); };
const warte = async (p, f, ms = 20000) => { for (let t = 0; t < ms; t += 200) { const x = await f(); if (x) return x; await p.waitForTimeout(200); } return null; };
try {
  let p = await offen(); await p.reload({ waitUntil: "networkidle" }); await ready(p); await vaultFixture(p);
  await step("Ausgangslage, zugleich Gegenprobe (Stand 2.28.143): Bescheinigung fürs zweite Auto gilt als „lag schon in der Akte“ und wird nicht abgelegt", async () => {
    let fr = await organizer(p); await geben(fr, [{ name: "Scan 7 – Brief 1 von 2.txt", text: A, datum: "2015-01-05" }]);
    await p.evaluate(() => localStorage.setItem("probe-alt", "1")); await p.close(); p = await offen(); fr = await organizer(p);
    const b = { name: "Scan 7 – Brief 2 von 3.txt", text: B, datum: "2016-02-09", seite: 2 };
    await geben(fr, [b], "private-akte"); const r = await geben(fr, [b]), s = await stand(p); await p.evaluate(() => localStorage.removeItem("probe-alt")); await p.close();
    return soll(/Lag schon in der Familienakte/.test(r[0]) && s.n === 1 && s.kz.join() === "AB 123", { r, s }) && `${r[0]} – in der Akte nur ${s.kz.join()}`;
  });
  p = await offen();
  await step("Neue Fassung: Meldung mit „Ansehen“ führt in den Eingang, oben „1 von 1 wiedererkannten Briefen bitte ansehen?“ (rot), die Zeile heißt „Anderer Brief?“", async () => {
    const knopf = p.locator(".activity-knoepfe button, [data-meldung-knopf]").filter({ hasText: "Ansehen" }).first(); await knopf.waitFor(); await knopf.click();
    await p.locator("[data-eingang-befund-zeigen]").waitFor(); const an = await p.locator("[data-eingang-befund-zeigen]").innerText(), zeilen = await p.locator(".intake-queue-item").count(), schild = await p.locator("[data-befund=verwechselt]").innerText();
    await p.locator("[data-eingang-befund-zeigen]").click(); const aus = await p.locator("[data-eingang-befund-zeigen]").innerText(), rot = await p.locator("[data-befund=verwechselt]").getAttribute("data-stand");
    return soll(/Alle Zeilen zeigen/.test(an) && zeilen === 1 && schild === "Anderer Brief?" && rot === "rot" && /^1 von 1 wiedererkannten Briefen bitte ansehen\?$/.test(aus), { an, zeilen, schild, rot, aus }) && aus;
  });
  await step("Aufgeklappt: der Satz nennt die verwechselte Unterlage; 360 und 1280 px ohne Überlauf, Knöpfe höchstens 32 px", async () => {
    const satz = await p.locator("[data-befund-text=verwechselt]").innerText(), maße = [];
    for (const [w, h] of [[1280, 800], [360, 740]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); await p.evaluate(() => scrollTo(0, 0)); if (FOTO) await p.screenshot({ path: `${FOTO}/eingang-befund-oben-${w}.png` });
      await p.locator("[data-befund-text=verwechselt]").scrollIntoViewIfNeeded(); await p.waitForTimeout(200); if (FOTO) await p.screenshot({ path: `${FOTO}/eingang-befund-${w}.png` });
      maße.push(await p.evaluate(() => ({ ueber: document.documentElement.scrollWidth - innerWidth, raus: [...document.querySelectorAll(".eingang-befund button, .intake-queue-item button, .intake-queue-item .badge")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < 0); }).map((e) => e.textContent), hoch: [...document.querySelectorAll(".eingang-befund .button, [data-nachholen]")].filter((e) => e.getBoundingClientRect().height > 32).length, ab: [...document.querySelectorAll(".eingang-befund .button, [data-nachholen]")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }))); }
    await p.setViewportSize(DESKTOP.viewport);
    return soll(/hielt diesen Brief für „.*Prüfstelle Beispielstadt.*05\.01\.2015“/.test(satz) && maße.every((m) => m.ueber <= 0 && !m.raus.length && !m.hoch && !m.ab.length), { satz, maße }) && satz;
  });
  await step("Gegenproben: Tresor gesperrt oder Datei verändert → nichts abgelegt, die Meldung sagt warum, die Zeile bleibt", async () => {
    await p.evaluate(() => localStorage.setItem("probe-gesperrt", "1")); await p.locator("[data-nachholen]").click(); const m1 = await warte(p, async () => { const t = await p.locator("body").innerText(); return /liegt nicht in einem geöffneten Pro-Tresor/.test(t); });
    await p.evaluate(() => { localStorage.removeItem("probe-gesperrt"); localStorage.setItem("probe-verfaelscht", "1"); }); await p.locator("[data-nachholen]").click(); const m2 = await warte(p, async () => /stimmt nicht mit der Übergabe überein/.test(await p.locator("body").innerText()));
    await p.evaluate(() => localStorage.removeItem("probe-verfaelscht")); const s = await stand(p);
    return soll(m1 && m2 && s.n === 1 && await p.locator("[data-befund=verwechselt]").count() === 1, { m1, m2, s }) && "nichts geändert";
  });
  await step("„⋯ Mehr“: „Alten Titel zurückgeben“ setzt nur die verwechselte Unterlage zurück (die Zeile bleibt); „Ist derselbe Brief“ nimmt den Hinweis weg, ohne etwas abzulegen", async () => {
    const mehr = async (sel) => { if (!await p.locator(sel).isVisible().catch(() => false)) await p.locator(".intake-queue-item", { has: p.locator("[data-befund=verwechselt]") }).locator("[data-aktionen-mehr], [aria-haspopup]").first().click(); await p.locator(sel).click(); };
    const vor = await stand(p); await mehr("[data-befund-angaben]"); const nach = await warte(p, async () => { const x = await stand(p); return /05\.01\.2015/.test(x.a) && x; }); await warte(p, async () => !/heißt seitdem/.test(await p.locator("[data-befund-text]").innerText()));
    const noch = await p.locator("[data-befund=verwechselt]").count(); await mehr("[data-befund-derselbe]"); const weg = await warte(p, async () => await p.locator("[data-eingang-befund]").count() === 0), s = await stand(p);
    // zurück auf „noch offen“ für den nächsten Schritt
    await p.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => ok(r.result); }), t = db.transaction("eingang", "readwrite"), o = t.objectStore("eingang"), l = await new Promise((ok) => { const r = o.getAll(); r.onsuccess = () => ok(r.result); }); for (const x of l) if (x.dasselbe) o.put({ ...x, dasselbe: false }); await new Promise((ok) => { t.oncomplete = ok; }); db.close(); });
    await p.reload({ waitUntil: "networkidle" }); await ready(p); await vaultFixture(p); await eingang(p); await p.locator("[data-eingang-befund-zeigen]").click(); await p.locator("[data-nachholen]").waitFor();
    return soll(/09\.02\.2016 2016-02-09/.test(vor.a) && nach && noch === 1 && weg && s.n === 1, { vor, nach, noch, weg, s }) && nach.a;
  });
  await step("„Diesen Brief jetzt ablegen“: aus der eigenen Übergabe geholt und als eigene Unterlage abgelegt; die verwechselte Unterlage hat Titel und Datum zurück; Zeile und Hinweis oben sind weg", async () => {
    await p.locator("[data-nachholen]").click(); const s = await warte(p, async () => { const x = await stand(p); return x.n === 2 && x; }) || await stand(p);
    const weg = await warte(p, async () => await p.locator("[data-eingang-befund], [data-befund]").count() === 0);
    return soll(s.n === 2 && s.kz.join() === "AB 123,CD 987" && weg && /05\.01\.2015 2015-01-05/.test(s.a), { s, weg }) && `${s.n} Unterlagen (${s.kz.join(", ")})`;
  });
  await step("Neue Übergabe mit der neuen Regel: ein drittes Auto wird gleich eigene Unterlage; dieselbe Herkunft (Brief 2) wird erkannt und nicht doppelt", async () => {
    const fr = await organizer(p), r = await geben(fr, [{ name: "Scan 7 – Brief 3 von 4.txt", text: C, datum: "2017-03-11", seite: 3 }, { name: "Scan 7 – Brief 2 von 4.txt", text: `${B.replace("Prüfplakette", "Prufplakette")} `, datum: "2016-02-09", seite: 2 }]), s = await stand(p);
    return soll(s.n === 3 && s.kz.length === 3 && /Lag schon/.test(r.join()) && /abgelegt: Liegt in der Familienakte/.test(r.join()), { r, s }) && `${s.n} Unterlagen`;
  });
  await step("Zeilen ohne Unterlage nennen den Grund: endgültig gelöscht (mit Tag), aus einer anderen Akte, wirklich verschwunden („Fehlt?“ rot)", async () => {
    await p.locator("[data-organizer-zurueck]").click();
    await p.evaluate(async () => { const f = window.__vaultFixture, v = await f.browserVault(), d = await f.readLocalVaultData(v), id = (k) => d.documents.find((x) => (x.textAuszug || "").includes(k)).id;
      await f.dokumenteAussortieren(v, [id("EF 555")]); await f.dokumenteEndgueltigLoeschen(v, [id("EF 555")]);
      const db = await new Promise((ok) => { const r = indexedDB.open("FamilienakteStapel1"); r.onsuccess = () => ok(r.result); }), t = db.transaction("eingang", "readwrite"), o = t.objectStore("eingang"), alle = await new Promise((ok) => { const r = o.getAll(); r.onsuccess = () => ok(r.result); });
      const muster = alle.find((x) => x.status === "Übernommen"), z = (n, sid, text) => ({ ...muster, id: `zeile-${n}`, folge: 100 + n, savedDocumentId: sid, organizerText: text, analysis: { ...muster.analysis, contentHint: text }, organizerFertig: undefined, file: { ...muster.file, name: `Alt ${n}.txt`, size: 10 + n } });
      o.put(z(1, "nie-hier-gewesen", "Ganz anderer Brief 998 vom 01.02.2003")); o.put(z(2, "verschwunden-1", "Noch ein anderer Brief 776 vom 03.04.2005")); await new Promise((ok) => { t.oncomplete = ok; }); db.close();
      // „verschwunden“: im Protokoll erfasst, aber ohne Löschung nicht mehr da
      const dir = await (await v.getDirectoryHandle("Me_Myself_and_I_Familienakte", { create: false }).catch(() => v)).getDirectoryHandle("00_Register").catch(() => null); window.__registerOrdner = !!dir;
      if (dir) { const fh = await dir.getFileHandle("Familienakte_Register.json"), j = JSON.parse(await (await fh.getFile()).text()); j.auditLog.unshift({ id: "p-1", at: "2026-12-20T10:00:00.000Z", action: "Dokument erfasst", recordId: "verschwunden-1", details: "" }); const w = await fh.createWritable(); await w.write(JSON.stringify(j)); await w.close(); } });
    await p.close(); p = await offen(); await eingang(p); await p.locator("[data-befund=geloescht]").waitFor();
    const r = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-befund]")].map((e) => [e.dataset.befund, `${e.textContent}${e.dataset.stand ? ` (${e.dataset.stand})` : ""}`]))); const ordner = await p.evaluate(() => document.querySelector("[data-eingang-befund-zeigen]")?.textContent);
    if (FOTO) { await p.locator("[data-befund=geloescht]").scrollIntoViewIfNeeded(); await p.screenshot({ path: `${FOTO}/eingang-befund-gruende-1280.png` }); }
    return soll(r.geloescht === "endgültig gelöscht" && r.fremd === "aus einer anderen Akte" && r.fehlt === "Fehlt? (rot)" && /^1 Zeile im Eingang bitte ansehen\?$/.test(ordner || ""), { r, ordner }) && Object.values(r).join(" · ");
  });
  await step("„Erledigte aus der Liste nehmen“ lässt stehen, was noch anzusehen ist", async () => {
    const n = await p.locator(".intake-queue-item").count(), t = await p.locator("[data-erledigte-weg]").innerText(); return soll(t.includes(`(${n - 1})`), { n, t }) && t;
  });
} catch (e) { fail("Ablauf", String(e?.message || e)); }
finally { await browser.close(); await app.stop(); }
process.exit(summary("Eingang: nicht abgelegte Briefe finden und nachholen (2.28.144)"));
