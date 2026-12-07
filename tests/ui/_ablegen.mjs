// Seit S3 (07.12.2026) gibt es „Stapel scannen“ nicht mehr im Menü: die Seite öffnet über Ablegen › Fotografieren.
export async function stapelSeiteOeffnen(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("[data-ablegen-knopf]").first().click({ force: true });
  await page.locator('[data-ablegen="foto"]').click({ force: true });
  await page.locator('[data-ablegen="stapel-ansehen"]').click({ force: true });
}
