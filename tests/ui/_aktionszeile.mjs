// Knopfmaß-Zusatz „Handy“ (Klaus 10.12.2026 über HS2): jede Aktionszeile `[data-aktionszeile]` – bei ≤ 600 px EINE Zeile (≤ 40 px hoch,
// nichts läuft über), kein sichtbarer Knopf außer dem Hauptknopf breiter als 33 % des Fensters, jeder Knopf mit Namen (Text oder aria-label).
export const aktionszeilenPruefen = (page, wurzel = "body") => page.evaluate((sel) => {
  const vw = innerWidth, schmal = vw <= 600, funde = [];
  let zeilen = 0;
  for (const z of document.querySelectorAll(`${sel} [data-aktionszeile]`)) {
    if (!z.offsetParent) continue; zeilen++;
    const r = z.getBoundingClientRect();
    if (schmal && r.height > 40) funde.push(`Aktionszeile ${Math.round(r.height)} px hoch`);
    if (z.scrollWidth > z.clientWidth + 1) funde.push("Aktionszeile läuft über");
    for (const b of z.querySelectorAll("button")) {
      if (!b.offsetParent || b.closest(".mehr-liste")) continue;
      const w = b.getBoundingClientRect().width;
      if (schmal && !b.classList.contains("primary") && w > vw * 0.33) funde.push(`„${b.textContent.trim() || b.getAttribute("aria-label")}“ ${Math.round(w)} px breit`);
      if (!(b.textContent.trim() || b.getAttribute("aria-label"))) funde.push("Knopf ohne Namen");
    }
  }
  return { zeilen, funde };
}, wurzel);

// Knopfmaß: „bei 360 px höchstens zwei Reihen je Gruppe“ – für Knopfgruppen, die (noch) keine Aktionszeile sind (`.button-row`, `.modal-actions`).
export const knopfgruppenPruefen = (page, wurzel = "body") => page.evaluate((sel) => {
  const funde = []; let gruppen = 0;
  for (const g of document.querySelectorAll(`${sel} :is(.button-row, .modal-actions)`)) {
    if (!g.offsetParent || g.closest("[data-aktionszeile]")) continue;
    const k = [...g.querySelectorAll(":scope > button, :scope > a.button")].filter((b) => b.offsetParent); if (k.length < 2) continue; gruppen++;
    const reihen = new Set(k.map((b) => Math.round(b.getBoundingClientRect().top / 6))).size;
    if (innerWidth <= 600 && reihen > 2) funde.push(`${k.length} Knöpfe in ${reihen} Reihen: ${k.map((b) => (b.textContent.trim() || b.getAttribute("aria-label") || "?").slice(0, 16)).join(" | ").slice(0, 120)}`);
  }
  return { gruppen, funde };
}, wurzel);
