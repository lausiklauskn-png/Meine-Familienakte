// Gerätetest 2.28.106 (Klaus 08.12.2026), Fund 4 „Rahmen überall“, Bausitzung C:
//   Bei jeder Fensterbreite (Handy 320/380, Tablet hoch 640, Tablet quer/halbes Fenster 1000, DeX/Fenster 1280) bleibt Schrift im Rahmen.
//   Die Probe öffnet die Demo (Beispielfamilie) und misst auf jeder wichtigen Seite JEDES sichtbare Element mit eigenem Text:
//     · Seite schiebt seitlich (documentElement.scrollWidth > Fensterbreite)
//     · Text über die Kante seines Kastens/Knopfs (Textzeile ragt rechts/links über das nächste Element mit Rahmen oder Hintergrund)
//     · Text abgeschnitten ohne „…“ (scrollWidth > clientWidth bei overflow hidden/clip, ohne gewolltes Scrollen)
//     · Wort mitten im Wort umgebrochen (ein Wort liegt auf zwei Zeilen; Trennstrich „-“ und Mail-/Pfad-Adressen ausgenommen)
//     · Zeilenwechsel IM Titel (Text enthält einen harten Zeilenwechsel, der als zweite Zeile erscheint – aus B gemeldet)
//   Gegenprobe: an einer behobenen Stelle den alten Stand (CSS) wieder herstellen → die Messung wird rot.
// Aufruf mit RAHMEN_BERICHT=1 listet alle Funde statt nur zu zählen.
import { vaultFixture } from "./_vault-fixture.mjs";
import { startApp, launchBrowser, ready, step, summary, collectErrors, soll, menuEintrag } from "./_harness.mjs";

const BREITEN = [320, 380, 640, 1000, 1280];
const BERICHT = process.env.RAHMEN_BERICHT === "1";
const app = await startApp();
const browser = await launchBrowser();

/** Misst die sichtbare Seite. Gibt Liste der Funde zurück: { art, wo, text }. */
const messen = (page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const funde = [];
  const eins = (el) => { const t = (typeof el.className === "string" ? el.className.split(" ")[0] : "").slice(0, 30); return `${el.tagName.toLowerCase()}${t ? "." + t : ""}`; };
  const name = (el) => [el.parentElement?.parentElement, el.parentElement, el].filter((x) => x && x !== document.body).map(eins).join(">");
  const sichtbar = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05; };
  // Gewolltes seitliches Scrollen (Leisten, Tabellen, Fuß) und Absicht ausgenommen.
  const gewollt = (el) => { for (let p = el; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX)) return true; const pr = p.getBoundingClientRect(); if ((pr.width <= 1 && pr.height <= 1) || (s.clip && s.clip !== "auto") || s.clipPath === "inset(50%)") return true; if (p.hasAttribute("data-rahmen-frei") || p.closest?.("[hidden], dialog:not([open]), .sr-only, .visually-hidden")) return true; } return false; };
  const rahmen = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); const bg = s.backgroundColor; if (parseFloat(s.borderLeftWidth) > 0 || parseFloat(s.borderRightWidth) > 0 || (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") || s.boxShadow !== "none") return p; } return document.documentElement; };

  if (document.documentElement.scrollWidth > vw + 1) {
    // wer schiebt? die breitesten Übeltäter nennen
    const breit = [...document.querySelectorAll("body *")].filter((el) => sichtbar(el) && !gewollt(el) && el.getBoundingClientRect().right > vw + 1).slice(-3);
    funde.push({ art: "Seite schiebt seitlich", wo: breit.map(name).join(" › ") || "?", text: `${document.documentElement.scrollWidth} > ${vw}` });
  }
  const textEls = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeValue.trim().length > 1 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) { const el = n.parentElement; if (el && !/^(SCRIPT|STYLE|NOSCRIPT|OPTION|TEXTAREA)$/.test(el.tagName)) textEls.add(el); }
  for (const el of textEls) {
    if (!sichtbar(el) || gewollt(el)) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 && r.top < -5000) continue;
    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50);
    if (!text) continue;
    // 1) abgeschnitten ohne „…“
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p);
      // Mit „…“ gekürzt = gewollt, der Text ist hier versorgt.
      if (/(hidden|clip)/.test(ps.overflowX) && ps.textOverflow === "ellipsis") break;
      if (/(hidden|clip)/.test(ps.overflowX) && p.scrollWidth > p.clientWidth + 1) {
        // nur zählen, wenn der Text selbst über die Innenkante von p hinausragt
        const range = document.createRange(); range.selectNodeContents(el); const tr = range.getBoundingClientRect(); const pr = p.getBoundingClientRect();
        if (tr.right > pr.right - parseFloat(ps.paddingRight) + 1.5 || tr.left < pr.left + parseFloat(ps.paddingLeft) - 1.5) { funde.push({ art: "abgeschnitten", wo: name(p), text }); }
        break;
      }
      if (p !== el && (parseFloat(ps.borderLeftWidth) > 0 || ps.backgroundColor !== "rgba(0, 0, 0, 0)")) break;
    }
    // 2) über die Kante des Kastens / der Seite
    {
      const range = document.createRange(); range.selectNodeContents(el);
      const rects = [...range.getClientRects()].filter((x) => x.width > 0.5);
      const box = rahmen(el); const br = box === document.documentElement ? { left: 0, right: vw } : box.getBoundingClientRect();
      const ueber = rects.some((x) => x.right > br.right + 1 || x.left < br.left - 1) || rects.some((x) => x.right > vw + 1 || x.left < -1);
      let geschnitten = false; for (let p = el; p && p !== box; p = p.parentElement) if (/(hidden|clip)/.test(getComputedStyle(p).overflowX)) { geschnitten = true; break; }
      if (ueber && !geschnitten) funde.push({ art: "über die Kante", wo: `${name(el)} in ${name(box)}`, text });
    }
    // 3) Wort mitten im Wort umgebrochen; 4) harter Zeilenwechsel im Titel
    for (const n of el.childNodes) {
      if (n.nodeType !== 3) continue;
      const v = n.nodeValue;
      if (/\S\n\s*\S/.test(v) && /^(pre|pre-wrap|pre-line|break-spaces)$/.test(s.whiteSpace)) {
        const range = document.createRange(); range.selectNodeContents(n);
        if ([...range.getClientRects()].filter((x) => x.width > 0.5).length > 1) funde.push({ art: "Zeilenwechsel im Text", wo: name(el), text: v.trim().replace(/\n/g, "⏎").slice(0, 50) });
      }
      const re = /\S{4,}/g; let m;
      while ((m = re.exec(v))) {
        // Satzzeichen am Rand zählen nicht (HS3 15.12.2026: „Empfo hlen:“ und jedes Wort vor einem Punkt fielen sonst durch).
        const wort = m[0], kern = wort.replace(/^[([„«"'‚“]+/, "").replace(/[.,:;!?)\]»“”"'‘…]+$/, ""); if (kern.length < 4 || /[-/@_.:\\]|^https?/.test(kern)) continue;
        const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + wort.length);
        const rs = [...range.getClientRects()].filter((x) => x.width > 0.5);
        if (rs.length > 1 && Math.abs(rs[0].top - rs[rs.length - 1].top) > 2) { funde.push({ art: "Wort umgebrochen", wo: name(el), text: wort }); break; }
      }
    }
  }
  // doppelte zusammenfassen
  const seen = new Set();
  return funde.filter((f) => { const k = `${f.art}|${f.wo}|${f.text}`; if (seen.has(k)) return false; seen.add(k); return true; });
});

/** Alles einmal bei jeder Breite messen. Rückgabe: { breite: funde[] } */
async function rundum(page, vorbereiten) {
  const aus = {};
  for (const w of BREITEN) {
    await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(250);
    if (vorbereiten) await vorbereiten(w);
    aus[w] = await messen(page);
  }
  await page.setViewportSize({ width: 1000, height: 900 }); await page.waitForTimeout(150);
  return aus;
}
const zusammen = (aus) => Object.entries(aus).flatMap(([w, l]) => l.map((f) => `${w}px ${f.art}: ${f.wo} „${f.text}“`));

let alle = 0;
async function seite(titel, page, oeffnen, vorbereiten) {
  await step(`${titel}: bei ${BREITEN.join("/")}px nichts über der Kante, nichts abgeschnitten, kein Wort zerrissen`, async () => {
    await page.setViewportSize({ width: 1000, height: 900 }); await page.waitForTimeout(150);
    await oeffnen();
    const liste = zusammen(await rundum(page, vorbereiten));
    alle += liste.length;
    if (BERICHT && liste.length) console.log(liste.map((z) => "     " + z).join("\n"));
    return soll(!liste.length, liste.slice(0, 8));
  });
}

try {
  const context = await browser.newContext({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await context.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  await page.goto(`${app.base}?demo=1`, { waitUntil: "networkidle" }); await ready(page);

  const start = async () => { await menuEintrag(page, "Startseite"); await page.locator(".ak-reihe").waitFor(); };
  await seite("Startseite", page, start);
  await seite("Startseite mit aufgeklapptem „Termine & Fristen“", page, async () => { await start(); if ((await page.locator('[data-ak="kal"]').getAttribute("aria-expanded")) !== "true") await page.locator('[data-ak="kal"]').click(); await page.waitForTimeout(300); });
  await seite("Startseite mit aufgeklapptem „Eingang“", page, async () => { await start(); if ((await page.locator('[data-ak="eingang"]').getAttribute("aria-expanded")) !== "true") await page.locator('[data-ak="eingang"]').click(); await page.waitForTimeout(300); });
  await seite("Menü (Kopfleiste offen)", page, async () => { await start(); }, async (w) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    const knopf = page.locator(".mobile-menu-button");
    if (await knopf.isVisible()) { if (!(await page.locator(".main-navigation.mobile-open").count())) await knopf.click(); }
    else if (await page.locator(".main-navigation.menue-zu").count()) await page.locator("[data-menue-einklappen]").click();
    const gruppe = page.locator(".main-navigation .nav-cluster > button").first();
    if ((await gruppe.getAttribute("aria-expanded")) !== "true") await gruppe.click({ force: true });
    await page.waitForTimeout(200); void w;
  });
  await page.keyboard.press("Escape").catch(() => {}); await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await seite("Dokumentenbibliothek", page, async () => { await menuEintrag(page, "Dokumentenbibliothek"); });
  await seite("Dokumentenbibliothek „Alle ansehen“", page, async () => { await menuEintrag(page, "Dokumentenbibliothek"); await page.getByRole("button", { name: /Alle ansehen/ }).first().click(); await page.waitForTimeout(400); });
  await seite("Eingang", page, async () => { await menuEintrag(page, "Eingang"); });
  // Bausitzung D (08.12.2026), Klaus' Korrektur (a) zur Vorschau: in der Steuermappe erzeugt kein Text eine zusätzliche Zeile.
  await seite("Steuermappe (Kategorie und Situation offen)", page, async () => { await menuEintrag(page, "Steuermappe"); await page.locator("[data-steuer-kachel]").first().click(); await page.locator("[data-steuer-situation-aendern]").click(); await page.waitForTimeout(300); });
  await seite("Kalender & Fristen", page, async () => { await menuEintrag(page, "Kalender & Fristen"); });
  // 2.28.143: „Mögliche Zusammenhänge“ ist zugeklappt – zum Messen aufklappen (die Zahl kommt nebenbei)
  const zusammenhaengeAuf = async () => { const k = page.locator('[data-zusammenhaenge-ansehen][aria-expanded="false"]'); await k.waitFor({ timeout: 15000 }).catch(() => undefined); if (await k.count()) await k.click(); };
  // 2.28.147: ein Vorschlag braucht jetzt einen echten Grund – die Beispiele haben keinen offenen mehr, also zwei Unterlagen mit derselben Schadennummer (erfunden, langer Name)
  await vaultFixture(page); await page.evaluate(async () => { const f = window.__vaultFixture, h = await f.browserVault(), text = "Musterversicherung\nSchadennummer 4711-22/09\nSehr geehrte Damen und Herren,", neu = async (name) => (await f.saveLocalDocument(h, new File([name], name, { type: "text/plain" }), { category: "Archiv", documentDate: "2026-11-02", notes: "FaWoGa: Archiv", textAuszug: text })).id;
    const id = await neu("Schadenmeldung.txt"); await neu("Haftpflichtschadenregulierungsbestaetigung_Musterversicherung.txt"); const i = await f.vaultInternalsForTests.readIndex(h), fall = i.records.find((r) => r.recordType === "case" && r.status === "offen"); i.relations = i.relations.filter((r) => r.fromId !== id); i.relations.push({ id: "probe-rahmen", fromType: "document", fromId: id, toType: "case", toId: fall.id, relationType: "gehört zu", createdAt: "2026-11-02T00:00:00Z", source: "Probe", notes: null }); await f.vaultInternalsForTests.writeIndex(h, i); });
  await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await seite("Vorgänge", page, async () => { await menuEintrag(page, "Vorgänge"); await zusammenhaengeAuf(); });
  // Bausitzung G (08.12.2026): Liste mit Auge und Auswahl, Arbeitsplatz eines Vorgangs, Fenster „Vorgang weitergeben“, Zusammen ansehen.
  const vgListe = async () => { await menuEintrag(page, "Vorgänge"); await page.locator("[data-vorgang-zeile]").first().waitFor(); };
  await seite("Vorgänge mit Auge und Auswahl", page, async () => { await vgListe(); await page.locator("[data-vorgang-auge]").first().click(); await page.locator("[data-vorgang-haken]").nth(0).check(); await page.locator("[data-vorgang-haken]").nth(1).check(); await page.locator("[data-vorgang-zusammenfuehren]").click(); await page.waitForTimeout(200); });
  await seite("Vorgänge „Zusammen ansehen“", page, async () => { await vgListe(); for (const i of [0, 1]) if (!(await page.locator("[data-vorgang-haken]").nth(i).isChecked())) await page.locator("[data-vorgang-haken]").nth(i).check(); await page.locator("[data-vorgang-zusammen-ansehen]").click(); await page.locator("[data-vorgaenge-zusammen]").waitFor(); });
  await seite("Vorgangsseite (Arbeitsplatz)", page, async () => { await vgListe(); await page.locator("[data-vorgang-zeile] [data-cockpit-eintrag]").first().click(); await page.locator("[data-vorgang-werkzeuge]").waitFor(); });
  await seite("Vorgang weitergeben (Fenster)", page, async () => { await vgListe(); await page.locator("[data-vorgang-zeile] [data-cockpit-eintrag]").first().click(); await page.locator('[data-vorgang-werkzeug="weitergeben"]').click(); await page.locator("[data-vorgang-weitergeben]").waitFor(); });
  await page.keyboard.press("Escape").catch(() => {}); await page.reload({ waitUntil: "networkidle" }); await ready(page);
  await seite("Tresor & Backup", page, async () => { await menuEintrag(page, "Tresor & Backup"); });
  await seite("Einstellungen", page, async () => { await menuEintrag(page, "Einstellungen"); });
  await seite("Hilfe", page, async () => { await menuEintrag(page, "Hilfe"); });

  // Gegenprobe: der alte Stand (CSS vor Bausitzung C) an drei behobenen Stellen wird wieder eingesetzt → die Messung muss Funde haben.
  const ALT = {
    "Vorgänge": ".context-review-list > article { grid-template-columns: 1fr !important; } .context-review-list > article > div { min-width: auto !important; } .context-review-list > article strong { overflow-wrap: normal !important; }",
    "Steuermappe": ".sm-flach { white-space: normal !important; overflow: visible !important; overflow-wrap: normal !important; } .sm-zwei { grid-template-columns: 1fr 1fr !important; }",
    "Kalender & Fristen": ".flach-e { flex: 0 0 auto !important; overflow: visible !important; text-overflow: clip !important; } .fz-kopf .mk-text > strong { text-overflow: clip !important; } .flach-e, .fz-kopf .mk-text > strong { min-width: max-content !important; white-space: nowrap !important; }", // seit „Feste Höhen“ (schmalere Knöpfe) passt der Titel sonst auch mit dem alten CSS
  };
  for (const [ort, css] of Object.entries(ALT)) {
    await step(`Gegenprobe ${ort}: mit altem CSS bei 320px rot, ohne wieder grün`, async () => {
      await page.setViewportSize({ width: 1000, height: 900 }); await menuEintrag(page, ort); if (ort === "Vorgänge") await zusammenhaengeAuf();
      await page.setViewportSize({ width: 320, height: 900 }); await page.waitForTimeout(250);
      await page.evaluate((css) => { const st = document.createElement("style"); st.id = "rahmen-alt"; st.textContent = css; document.head.appendChild(st); }, css);
      await page.waitForTimeout(250); const alt = await messen(page);
      await page.evaluate(() => document.getElementById("rahmen-alt")?.remove());
      await page.waitForTimeout(250); const neu = await messen(page);
      return soll(alt.length > 0 && neu.length === 0, { alt: alt.slice(0, 4), neu: neu.slice(0, 4) }) && `alter Stand ${alt.length} Funde (z. B. ${alt[0].art} „${alt[0].text}“), neu 0`;
    });
  }

  await step("Gegenprobe Vorgangsseite (Bausitzung G): ohne die neuen Regeln (Pfad, Zeitleiste) bei 320px rot, mit wieder grün", async () => {
    await page.setViewportSize({ width: 1000, height: 900 }); await menuEintrag(page, "Vorgänge");
    await page.locator("[data-vorgang-zeile] [data-cockpit-eintrag]").first().click(); await page.locator("[data-vorgang-werkzeuge]").waitFor();
    await page.setViewportSize({ width: 320, height: 900 }); await page.waitForTimeout(250);
    await page.evaluate(() => { const st = document.createElement("style"); st.id = "rahmen-alt"; st.textContent = ".breadcrumb .pfad > button { flex: none !important; overflow: visible !important; } .cockpit-dossier .case-timeline > button strong { white-space: normal !important; overflow: visible !important; } .cockpit-dossier .case-timeline > button > span:not(.badge) { min-width: auto !important; } .cockpit-dossier .case-timeline > button { max-height: none !important; overflow: visible !important; } .cockpit-dossier .case-timeline > button > span:not(.badge), .cockpit-dossier .case-timeline > button strong { white-space: nowrap !important; overflow: visible !important; text-overflow: clip !important; min-width: max-content !important; }"; document.head.appendChild(st); });
    await page.waitForTimeout(250); const alt = await messen(page);
    await page.evaluate(() => document.getElementById("rahmen-alt")?.remove());
    await page.waitForTimeout(250); const neu = await messen(page);
    return soll(alt.length > 0 && neu.length === 0, { alt: alt.slice(0, 4), neu: neu.slice(0, 4) }) && `alter Stand ${alt.length} Funde, neu 0`;
  });
  await step("Keine Fehler in der Konsole", async () => soll(!errors.length, errors.slice(0, 3)));
  await context.close();
} finally { await browser.close(); await app.stop(); }
if (BERICHT) console.log(`   Funde gesamt: ${alle}`);
process.exit(summary("Rahmen überall (Fund 4)"));
