// Werkzeuge der Dokumentansicht im eingebetteten Workflow PDF (2.28.136): die Leiste des Kerns (#mBearbeiten, #mAusfuellen) steht jetzt hinter der
// schwebenden Werkzeugleiste. Hier der Weg, den ein Mensch geht.
/** Gruppe öffnen und ihr Werkzeug antippen, z. B. ("ausfuellen", "felder"). */
export async function werkzeug(raum, gruppe, id) {
  await raum.locator(`button[data-gruppe="${gruppe}"]`).waitFor();
  if (await raum.locator(`#wppUnter[data-gruppe="${gruppe}"]`).count() === 0) await raum.locator(`button[data-gruppe="${gruppe}"]`).click();
  if (id) await raum.locator(`#wppUnter [data-werkzeug="${id}"]`).click();
}
/** Modus „Felder setzen“ (die Zeile „Feld setzen“ des Kerns erscheint). Ist er schon an, bleibt er an. */
export async function felderSetzen(raum) { if (!await raum.locator("#sc-ed.wpp-felder-an").count()) await werkzeug(raum, "ausfuellen", "felder"); await raum.locator('[data-t="text"]').waitFor(); }
/** Modus „Ausfüllen“ des Kerns. */
export async function ausfuellen(raum) { if (await raum.evaluate(() => window.__wfpdf.S.modus) !== "ausfuellen") await werkzeug(raum, "ausfuellen", "ausfuellen"); }
/** Der Kern meldet ein abgebrochenes Zeichnen (Seite wird gerade neu gebaut oder herangezoomt) in der Konsole als Fehler und zeichnet danach neu: kein Seitenfehler. */
export const echteFehler = (errors) => errors.filter((e) => !/^console: RenderingCancelledException\b/.test(e));
