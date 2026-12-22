// Explicit opt-in through the normal installed app UI. The real private start
// remains empty; model/output assertions still use the same invented family.
// Since 04.11.2026 the demo starts at the end of the help page ("Demo starten" since 07.11.2026).
// Plan HS 07.12.2026 (S1): kein Fuß mehr. Menüeintrag wie ein Mensch: Gruppe der blauen Menüleiste antippen, dann den Eintrag am
// Namen (per DOM-Klick, damit es auch bei schmalem Fenster geht, wo die Leiste hinter dem Menü-Knopf liegt).
export async function appMenu(page, gruppe, eintrag) {
  const da = await page.evaluate((g) => { const b = [...document.querySelectorAll('.main-navigation .nav-cluster > button')].find((x) => x.textContent.trim() === g); if (!b) return false; if (b.getAttribute('aria-expanded') !== 'true') b.click(); return true; }, gruppe);
  if (!da) throw new Error(`Menügruppe „${gruppe}“ fehlt`);
  await page.waitForFunction((e) => [...document.querySelectorAll('.mega-menu button strong')].some((s) => s.textContent.trim() === e), eintrag, { timeout: 15000 });
  await page.evaluate((e) => [...document.querySelectorAll('.mega-menu button')].find((b) => b.querySelector('strong')?.textContent.trim() === e).click(), eintrag);
}
/** Einstellungen sind eine Liste zum Aufklappen (2.28.136): Seite öffnen und den Abschnitt mit `inhalt` aufklappen, wie ein Nutzer. */
export async function einstellungOeffnen(page, inhalt) {
 await appMenu(page,'Hilfe','Einstellungen');
 const abschnitt=page.locator('details[data-einst]').filter({has:page.locator(inhalt)});await abschnitt.waitFor();
 if(!await abschnitt.evaluate(d=>d.open))await abschnitt.locator('summary').first().click();
 await page.locator(inhalt).waitFor();
}
export async function openDemoFixture(page) {
  await page.waitForSelector('.site-header[data-demo-bereit="ja"]', { state: 'attached', timeout: 120000 });
  if (new URL(page.url()).searchParams.get('demo') !== '1') {
    await appMenu(page, 'Hilfe', 'Hilfe & erste Schritte');
    const start = page.locator('.demo-starten').getByRole('button', { name: 'Demo starten', exact: true });
    await start.scrollIntoViewIfNeeded();
    await Promise.all([
      page.waitForURL(url => url.searchParams.get('demo') === '1', { timeout: 120000 }),
      start.click(),
    ]);
  }
  await page.waitForSelector('.site-header[data-demo-beispiele="ja"][data-demo-bereit="ja"]', { state: 'attached', timeout: 120000 });
}
