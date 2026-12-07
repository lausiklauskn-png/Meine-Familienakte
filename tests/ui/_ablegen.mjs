// Seit S3 (07.12.2026) gibt es „Stapel scannen“ nicht mehr im Menü: die Seite öffnet über Ablegen › Fotografieren.
export async function stapelSeiteOeffnen(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("[data-ablegen-knopf]").first().click({ force: true });
  await page.locator('[data-ablegen="foto"]').click({ force: true });
  await page.locator('[data-ablegen="stapel-ansehen"]').click({ force: true });
}

/** „Neue Unterlage“ / „Unterlage hinzufügen“ öffnet das Ablegen-Menü (wie der Kopf-Knopf); Dateien gehen in den Eingang,
 *  „Zuordnung prüfen“ öffnet dort denselben Prüfdialog wie früher das eigene Fenster. */
export async function unterlageAblegenUndPruefen(page, knopf, dateien) {
  await knopf.click();
  await page.locator("[data-ablegen-auswahl]").waitFor();
  await page.locator('[data-ablegen-eingabe="dateien"]').setInputFiles(dateien);
  const pruefen = page.locator(".intake-queue-item button", { hasText: "Zuordnung prüfen" }).first();
  await page.locator(".intake-queue-item").first().waitFor({ timeout: 30000 });
  const auf = page.locator("button", { hasText: "Alle Zeilen aufklappen" }).first();
  if (!(await pruefen.isVisible()) && (await auf.count())) await auf.click();
  try { await pruefen.waitFor({ timeout: 30000 }); } catch (e) { console.log("EINGANG:", ((await page.locator("main").innerText()).replace(/\s+/g, " ")).slice(0, 700)); throw e; }
  await pruefen.click();
  await page.locator(".modal").first().waitFor();
}
