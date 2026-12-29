// Alle Ziele des Hauptmenüs (Startseite, jeder Bereich, jeder Punkt der Untermenüs) anklicken und festhalten, welche Seite aufgeht
// (letzter Teil des Pfads + Überschrift). B13 (HS2 10.12.2026): vor dem Umbau aufgenommen (`kopf-schlank-routen.json`), danach
// muss jede bisherige Route dieselbe Seite öffnen. Menüpunkte, die ein Fenster öffnen (aktion), zählen als „Fenster“.
export async function menueRouten(page, { oeffnen } = {}) {
  const routen = [];
  const seite = () => page.evaluate(() => {
    const pfad = [...document.querySelectorAll("[data-pfad] li, [data-pfad] a, [data-pfad] span")].map((e) => e.textContent.trim()).filter(Boolean);
    const h1 = document.querySelector(".site-main h1")?.textContent?.trim() || "";
    const dialog = !!document.querySelector(".modal-backdrop");
    const werkzeug = document.querySelector("[data-organizer-seite]") ? "Datei-Organizer (Vollbild)" : "";
    return { pfad: werkzeug || pfad[pfad.length - 1] || "", h1: werkzeug ? "" : h1.slice(0, 60), dialog };
  });
  const schliessen = async () => {
    // Vollbild-Werkzeuge (Datei-Organizer) erst verlassen
    const ozu = page.locator("[data-organizer-zurueck]"); if (await ozu.count()) { await ozu.click(); await page.locator("[data-organizer-seite]").waitFor({ state: "detached", timeout: 10000 }); }
    const pzu = page.locator("[data-pm-ort] button[aria-label='Portemonnaie schließen']"); if (await page.locator("[data-pm-ort]").count()) { await pzu.first().click(); await page.locator("[data-pm-ort]").waitFor({ state: "detached", timeout: 10000 }); } // 2.28.149
    for (let i = 0; i < 4 && await page.locator(".modal-backdrop").count(); i++) {
      const zu = page.locator('.modal-backdrop button:is([aria-label*="chließen"], [aria-label*="bbrechen"])').or(page.locator(".modal-backdrop button", { hasText: /^(Abbrechen|Schließen|Fertig)$/ })).first();
      if (await zu.count()) await zu.click({ timeout: 3000 }).catch(() => {}); else await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
    }
  };
  const bereiche = await page.evaluate(() => [...document.querySelectorAll(".main-navigation .nav-cluster > button")].map((b) => b.textContent.trim()));
  for (let i = 0; i < bereiche.length; i++) {
    if (oeffnen) await oeffnen();
    if (await page.locator(".mega-menu").count()) await page.keyboard.press("Escape").then(() => page.locator("body").click({ position: { x: 5, y: 700 } }));
    await page.locator(".main-navigation .nav-cluster > button").nth(i).click();
    const punkte = await page.locator(".mega-menu button:visible").evaluateAll((bs) => bs.map((b) => b.textContent.trim()));
    for (let j = 0; j < punkte.length; j++) {
      if (j > 0) { if (oeffnen) await oeffnen(); if (!(await page.locator(".mega-menu").count())) await page.locator(".main-navigation .nav-cluster > button").nth(i).click(); }
      await page.locator(".mega-menu button:visible").nth(j).click();
      await page.waitForTimeout(250);
      if (/Organizer/.test(punkte[j])) await page.locator("[data-organizer-seite]").waitFor({ timeout: 10000 }).catch(() => {});
      if (/^Portemonnaie/.test(punkte[j])) await page.locator("[data-pm-ort] [data-portemonnaie]").waitFor({ timeout: 10000 });
      const s = await seite();
      routen.push({ bereich: bereiche[i], punkt: punkte[j], ziel: s.dialog ? "Fenster" : `${s.pfad} | ${s.h1}` });
      await schliessen();
    }
  }
  return routen;
}
