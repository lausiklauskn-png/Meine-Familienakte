// Gerätetest 2.28.106 Fund 11: abgelegte Unterlagen stehen nur noch in der Dokumentenbibliothek (die Liste „Lokale Unterlagen“ der
// Eingang-Seite ist weg). Hilfen für die Proben: suchen, Zeile in der ganzen Liste holen, Auge öffnen, Karte zurückgeben.
// Zeilen gibt es zweimal im DOM (ganze Liste und „Neueste Dokumente“) – darum immer auf [data-bibliothek-liste] beschränkt.
import { footer } from "./_harness.mjs";

/** Bibliothek öffnen und ein Suchwort eintragen; danach steht die ganze Liste („n von N Unterlagen“) da. */
export async function bibliothekSuchen(page, wort) {
  await footer(page, "Dokumentenbibliothek");
  const feld = page.locator("#bibliothek-suche");
  await feld.waitFor();
  await feld.fill(wort);
  await page.locator("[data-bibliothek-liste] [data-bibliothek-anzahl]").waitFor();
  await page.waitForTimeout(300);
}

/** Zeilen der ganzen Liste, deren Text (Titel, Datum, Bereich) zum Muster passt. */
export function listenZeilen(page, text) {
  const alle = page.locator("[data-bibliothek-liste] [data-bibliothek-zeile]");
  return text === undefined ? alle : alle.filter({ hasText: text });
}

/** Anzahl der Zeilen mit Text in der ganzen Liste. */
export async function zeilenAnzahl(page, text) { return listenZeilen(page, text).count(); }

/** Suchen, erste passende Zeile holen (optional mit Filter), Auge öffnen, Karte [data-bibliothek-karte] zurückgeben. */
export async function karteOeffnen(page, wort, { text, ohne, timeout = 20000 } = {}) {
  await bibliothekSuchen(page, wort);
  let zeilen = listenZeilen(page, text);
  if (ohne) zeilen = zeilen.filter({ hasNotText: ohne });
  const zeile = zeilen.first();
  await zeile.waitFor({ timeout });
  const id = await zeile.getAttribute("data-bibliothek-zeile");
  const karte = page.locator(`[data-bibliothek-liste] [data-bibliothek-karte="${id}"]`);
  if (!(await karte.count())) await zeile.locator(`[data-bibliothek-auge="${id}"]`).click();
  await karte.waitFor();
  return karte;
}

/** Wartet, bis eine Unterlage (Suchwort) in der ganzen Liste der Bibliothek steht. */
export async function inBibliothek(page, wort, { text, timeout = 20000 } = {}) {
  await bibliothekSuchen(page, wort);
  await listenZeilen(page, text).first().waitFor({ timeout });
  return true;
}

/** Sucht in der ganzen Liste die Zeile, deren aufgeklappte Karte zum Muster passt (z. B. Dateiname „.pdf“ nur auf der Karte);
 *  wartet bis `timeout` und gibt die Karte zurück (sonst Fehler mit den gesehenen Karten). */
export async function karteMit(page, wort, karteMuster, { text, timeout = 20000 } = {}) {
  const ende = Date.now() + timeout; let gesehen = [];
  while (Date.now() < ende) {
    await bibliothekSuchen(page, wort);
    const zeilen = listenZeilen(page, text); gesehen = [];
    for (let i = 0; i < await zeilen.count(); i++) {
      const id = await zeilen.nth(i).getAttribute("data-bibliothek-zeile");
      const karte = page.locator(`[data-bibliothek-liste] [data-bibliothek-karte="${id}"]`);
      if (!(await karte.count())) { await zeilen.nth(i).locator(`[data-bibliothek-auge="${id}"]`).click(); await karte.waitFor(); }
      const t = (await karte.innerText()).replace(/\s+/g, " ");
      if (karteMuster.test(t)) return karte;
      gesehen.push(t.slice(0, 120));
    }
    await page.waitForTimeout(500);
  }
  throw new Error(`keine Karte zu „${wort}“ passt zu ${karteMuster}: ${gesehen.join(" | ") || "keine Zeile"}`);
}

/** Wie karteOeffnen, aber die Zeile über die Kennung der Unterlage (Register-id = data-bibliothek-zeile). */
export async function karteZuId(page, wort, id, { timeout = 20000 } = {}) {
  await bibliothekSuchen(page, wort);
  const zeile = page.locator(`[data-bibliothek-liste] [data-bibliothek-zeile="${id}"]`);
  await zeile.waitFor({ timeout });
  const karte = page.locator(`[data-bibliothek-liste] [data-bibliothek-karte="${id}"]`);
  if (!(await karte.count())) await zeile.locator(`[data-bibliothek-auge="${id}"]`).click();
  await karte.waitFor();
  return karte;
}

/** 2.28.124 (Bibliothekszeile: Titel hat Vorrang): bei Tablet-Breite und am Handy stehen an der Zeile nur Auge und „⋯“ – KI, Stift,
 *  „Für die Steuer“ und Papierkorb sind im Menü der Zeile. Diese Hilfe tippt den Knopf direkt, wenn er sichtbar ist, sonst über „⋯“.
 *  `was`: ki | bearbeiten | steuer | loeschen; `zeile`: Locator der Zeile. */
export async function zeilenHandlung(zeile, was) {
  const direkt = was === "steuer" ? zeile.locator("[data-bibliothek-steuer]").first() : zeile.locator(`[data-bibliothek-${was}]`).first();
  if (await direkt.isVisible().catch(() => false)) return direkt.click();
  await zeile.locator(".nur-schmal [data-aktion-mehr]").click();
  await zeile.page().locator(`[data-bibliothek-mehr-${was}]`).first().click();
}

/** Bereich einer Zeile: aus der Bereichs-Spalte, wo sie steht, sonst aus dem Tooltip des Titels („Titel · Bereich“). */
export async function zeilenBereich(zeile) {
  const spalte = zeile.locator(".library-zeile-bereich");
  if (await spalte.isVisible().catch(() => false)) return (await spalte.innerText()).trim();
  return ((await zeile.locator(".library-zeile-titel").getAttribute("title")) || "").split(" · ").pop().trim();
}
