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
