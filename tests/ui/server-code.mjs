// Karte „Handy, Tablet und PC abgleichen“: seit 2.28.162 steht je nach Lage gleich der neue Code oder das Eingabefeld da; der andere Weg ist ein kleiner Textknopf. Ältere Fassungen (Update-Probe) fragen noch.
export async function codeArt(ort, weg) {
  const soll = weg === "neu" ? "neu" : "eingeben", feld = ort.locator("[data-server-code]"); await feld.waitFor();
  if (await feld.getAttribute("data-server-code") !== soll) await ort.locator(`[data-server-code-${weg}]`).click();
  if (weg === "neu") await ort.locator("[data-server-code-text]").waitFor();
}
