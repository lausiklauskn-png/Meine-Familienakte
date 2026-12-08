// Gerätetest 2.28.106 (Klaus 08.12.2026), Vorlage docs/vorschau/startseite-2026-12-08.html, Bausitzung A:
//  Fund 9  Aktenschrank: vier Kästen Termine & Fristen · E-Mails · Eingang · Unterlagen in EINER Reihe; „Neue Unterlagen“ und
//          „Neu in der Akte“ weg; „Eingang“ zählt, was wartet, und klappt eine Liste mit Herkunfts-Schildchen auf.
//          Schrift: Zahlen gleich groß auf einer Linie, Überschriften gleich groß, erst kleiner (bis 11px), dann kürzer, nichts über
//          die Kante – bei 1000/640/380/320px und mit 5 Kästen. Gegenprobe: ohne Messung läuft die Schrift bei 320px über.
//  Fund 1  Ein Tipp in „Als Nächstes“ öffnet genau den Eintrag (auch mit Gesundheitswort im Titel).
//  Fund 2  Zahl „Unterlagen“ = Unterlagen in der Akte = „Alle ansehen“ in der Bibliothek.
//  Fund 8  ⟳ im blauen Feld neben „Vorgänge“.
import { startApp, launchBrowser, ready, step, summary, collectErrors, soll } from "./_harness.mjs";
import { vaultFixture } from "./_vault-fixture.mjs";

const app = await startApp();
const browser = await launchBrowser();
const pdf = (name) => { const t = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n"; return { name, typ: "application/pdf", b64: Buffer.from(t, "latin1").toString("base64") }; };

/** Misst die Reihe der Kästen im Browser: eine Reihe? gleiche Größen? nichts über der Kante? */
const messen = (page) => page.evaluate(() => {
  const reihe = document.querySelector(".ak-reihe"); const ks = [...reihe.querySelectorAll(":scope > .ak-z")];
  const r = reihe.getBoundingClientRect();
  const bs = ks.map((k) => k.querySelector(":scope > b")), ems = ks.map((k) => k.querySelector(":scope > em"));
  const px = (el) => parseFloat(getComputedStyle(el).fontSize);
  const ueber = (el) => el.scrollWidth > el.clientWidth + 0.5;
  return {
    breite: Math.round(r.width), zahl: ks.length,
    tops: [...new Set(ks.map((k) => Math.round(k.getBoundingClientRect().top)))].length,
    titel: bs.map((b) => b.innerText.trim()), titelPx: [...new Set(bs.map(px))], zahlPx: [...new Set(ems.map(px))],
    zahlUnten: [...new Set(ems.map((e) => Math.round(e.getBoundingClientRect().bottom)))].length,
    ueberTitel: bs.filter(ueber).map((b) => b.innerText), ueberZahl: ems.filter(ueber).map((e) => e.innerText),
    ueberKante: ks.filter((k) => k.getBoundingClientRect().right > r.right + 0.5 || k.getBoundingClientRect().left < r.left - 0.5).length,
    umbruch: bs.filter((b) => b.getClientRects().length > 1 || b.offsetHeight > parseFloat(getComputedStyle(b).lineHeight) * 1.6).length,
  };
});
const passt = (m) => m.tops === 1 && m.titelPx.length === 1 && m.zahlPx.length === 1 && m.zahlUnten === 1 && !m.ueberTitel.length && !m.ueberZahl.length && !m.ueberKante && !m.umbruch && m.titel.every(Boolean);

try {
  const context = await browser.newContext({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  const errors = collectErrors(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page); await vaultFixture(page);
  // Fund 1: eine bald fällige Frist mit Gesundheitswort im Titel (früher: Sprung auf „Gesundheit & Arbeit“ ohne Kennung).
  const fristId = await page.evaluate(async () => { const f = window.__vaultFixture; const morgen = "2026-01-02"; // lange überfällig: steht vorn in „Als Nächstes“
    const b = await f.createLocalScheduleBundle(await f.browserVault(), { recordType: "deadline", title: "Befund beim Arzt abholen", dueAt: morgen, references: [] });
    return (b.record || b.schedule || b).id; });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);

  await step("Fund 1: Tipp in „Als Nächstes“ auf „Befund beim Arzt abholen“ öffnet genau diese Frist (nicht „Gesundheit & Arbeit“)", async () => {
    await page.locator(".site-brand").click(); await page.locator("[data-jetzt-dran]").waitFor();
    const liste = await page.locator("[data-jetzt-dran]").innerText().catch(() => "—"); const termine = await page.locator("[data-ak=\"kal\"] em").innerText().catch(() => "—");
    if (!(await page.locator("[data-jetzt-dran] button", { hasText: "Befund beim Arzt abholen" }).count())) return soll(false, { liste, termine, fristId });
    await page.locator("[data-jetzt-dran] button", { hasText: "Befund beim Arzt abholen" }).click();
    await page.locator(`#termin-${fristId}`).waitFor({ timeout: 10000 });
    const r = { h1: await page.locator("main h1, .page-title h1").first().innerText(), sichtbar: await page.locator(`#termin-${fristId}`).isVisible() };
    return soll(r.sichtbar && !/Gesundheit/.test(r.h1), r);
  });

  await page.evaluate(async () => { const f = window.__vaultFixture; await f.seedSampleFamily(await f.browserVault(), { force: true }); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await page.locator(".site-brand").click(); await page.locator(".ak-reihe").waitFor();

  await step("Fund 9: vier Kästen in der Reihenfolge Termine & Fristen · E-Mails · Eingang · Unterlagen; kein „Neue Unterlagen“, kein „Neu in der Akte“", async () => {
    const r = await page.evaluate(() => ({ ak: [...document.querySelectorAll(".ak-reihe > .ak-z")].map((k) => k.dataset.ak), titel: [...document.querySelectorAll(".ak-reihe > .ak-z > b")].map((b) => b.innerText.trim()),
      alt: /Neue Unterlagen|Neu in der Akte/.test(document.querySelector("[data-hero]")?.innerText || ""), neu: document.querySelectorAll('[data-ak="neu"], [data-ak-neu-liste]').length }));
    return soll(r.ak.join() === "kal,mail,eingang,unt" && r.titel.join("|") === "Termine & Fristen|E-Mails|Eingang|Unterlagen" && !r.alt && !r.neu, r);
  });

  await step("Fund 8: ⟳ „Aktualisieren“ im blauen Feld neben „Vorgänge“", async () => {
    const r = await page.evaluate(() => { const k = document.querySelector("[data-hero] [data-aktualisieren]"), v = document.querySelector("[data-hero-cockpit]");
      return { da: !!k, nachbar: !!k && !!v && k.parentElement === v.parentElement, label: k?.getAttribute("aria-label") }; });
    return soll(r.da && r.nachbar && /Tresor/.test(r.label) && /Kalender/.test(r.label), r);
  });

  for (const w of [1000, 640, 380, 320]) {
    await step(`Fund 9 Schrift bei ${w}px: eine Reihe, gleiche Größen, Zahlen auf einer Linie, nichts über der Kante`, async () => {
      await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(250);
      const m = await messen(page);
      return soll(passt(m) && m.titelPx[0] >= 11, m) && `Reihe ${m.breite}px · Titel ${m.titelPx[0]}px „${m.titel.join(" · ")}“ · Zahl ${m.zahlPx[0]}px`;
    });
  }

  await step("Fund 9 Schrift bei 320px mit 5 Kästen: weiter eine Reihe, alle kleiner, aber nicht unter 11px (Bausitzung C), nichts über der Kante", async () => {
    await page.evaluate(() => { const reihe = document.querySelector(".ak-reihe"); const k = reihe.querySelector('[data-ak="eingang"]').cloneNode(true);
      k.dataset.ak = "probe5"; reihe.style.gridTemplateColumns = "repeat(5, minmax(0, 1fr))"; reihe.appendChild(k); });
    await page.waitForTimeout(250);
    const m = await messen(page);
    await page.evaluate(() => { document.querySelector('[data-ak="probe5"]')?.remove(); document.querySelector(".ak-reihe").style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))"; });
    return soll(m.zahl === 5 && passt(m) && m.titelPx[0] >= 11, m) && `Titel ${m.titelPx[0]}px „${m.titel.join(" · ")}“ · Zahl ${m.zahlPx[0]}px`;
  });

  await step("Gegenprobe: ohne Messung (alle Titel volle Wörter, 16px, Zahl 26px) läuft die Schrift bei 320px über", async () => {
    await page.waitForTimeout(200);
    const m = await page.evaluate(() => { const reihe = document.querySelector(".ak-reihe"); const ks = [...reihe.querySelectorAll(":scope > .ak-z")];
      ks.forEach((k) => { const b = k.querySelector("b"); b.dataset.w = "0"; b.style.fontSize = "16px"; k.querySelector("em").style.fontSize = "26px"; });
      return ks.map((k) => k.querySelector("b")).filter((b) => b.scrollWidth > b.clientWidth + 0.5).length; });
    await page.setViewportSize({ width: 330, height: 900 }); await page.waitForTimeout(200); await page.setViewportSize({ width: 320, height: 900 }); await page.waitForTimeout(250);
    const nachher = await messen(page);
    return soll(m > 0 && passt(nachher), { ueberOhneMessung: m, nachher }) && `${m} Titel über der Kante ohne Messung; nach neuer Messung passt alles`;
  });

  await page.setViewportSize({ width: 1000, height: 900 }); await page.waitForTimeout(200);

  await step("Fund 9: zwei auf die Startseite gezogene Dateien zählen im „Eingang“; Tipp klappt die Liste mit Herkunft auf", async () => {
    const vorher = Number(await page.locator("[data-ak-neue-zahl]").innerText());
    const dt = await page.evaluateHandle((liste) => { const d = new DataTransfer(); for (const x of liste) d.items.add(new File([Uint8Array.from(atob(x.b64), (c) => c.charCodeAt(0))], x.name, { type: x.typ })); return d; }, [pdf("Startprobe_Eins.pdf"), pdf("Startprobe_Zwei.pdf")]);
    await page.dispatchEvent(".startbloecke", "dragover", { dataTransfer: dt });
    await page.dispatchEvent(".startbloecke", "drop", { dataTransfer: dt });
    await page.locator(".intake-queue-item", { hasText: "Startprobe Zwei" }).waitFor({ timeout: 20000 });
    await page.locator(".site-brand").click(); await page.locator('[data-ak="eingang"]').waitFor();
    await page.waitForFunction((v) => Number(document.querySelector("[data-ak-neue-zahl]")?.textContent) >= v + 2, vorher, { timeout: 10000 }).catch(() => {});
    const nachher = Number(await page.locator("[data-ak-neue-zahl]").innerText());
    if (!(await page.locator("[data-ak-eingang-liste]").count())) await page.locator('[data-ak="eingang"]').click();
    const zeilen = await page.locator("[data-ak-eingang-liste] [data-ak-eingang]").evaluateAll((l) => l.map((z) => ({ h: z.dataset.akHerkunft, t: z.innerText.replace(/\s+/g, " ") })));
    const proben = zeilen.filter((z) => /Startprobe/.test(z.t));
    return soll(nachher === vorher + 2 && proben.length === 2 && proben.every((z) => z.h === "Datei") && zeilen.length === nachher, { vorher, nachher, zeilen });
  });

  await step("Fund 9: „Zum Eingang – prüfen und ablegen ›“ führt in den Eingang", async () => {
    await page.locator("[data-ak-eingang-alle]").click();
    await page.locator(".intake-queue-item", { hasText: "Startprobe Eins" }).waitFor({ timeout: 10000 });
    return soll(true);
  });

  await step("Fund 2: Zahl „Unterlagen“ = Unterlagen in der Akte = Bibliothek „Alle ansehen“", async () => {
    await page.locator(".site-brand").click(); await page.locator("[data-ak-unt-zahl]").waitFor();
    const kasten = Number(await page.locator("[data-ak-unt-zahl]").innerText());
    await vaultFixture(page);
    const akte = await page.evaluate(async () => { const f = window.__vaultFixture; return (await f.readLocalVaultData(await f.browserVault())).documents.filter((d) => !d.aussortiert).length; });
    await page.locator('[data-ak="unt"]').click();
    await page.getByRole("button", { name: /Alle ansehen/ }).first().click();
    await page.waitForTimeout(500);
    const text = await page.locator("main").innerText();
    const m = text.match(/(\d+)\s+von\s+(\d+)\s+(?:Unterlagen|Dokumente)/) || text.match(/(\d+)\s+(?:Unterlagen|Dokumente)\b/);
    const bibliothek = m ? Number(m[2] || m[1]) : NaN;
    return soll(kasten === akte && bibliothek === akte && akte > 0, { kasten, akte, bibliothek, treffer: m?.[0] }) && `${kasten} = ${akte} = ${bibliothek}`;
  });

  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors.slice(0, 3)));
  await context.close();
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Startseite 08.12. (Fund 1, 2, 8, 9)"));
