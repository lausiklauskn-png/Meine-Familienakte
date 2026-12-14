// Feste Regel „Erste Bildschirmseite“ (HS2 14.12.2026): auf einer Startansicht sind alle Knöpfe und Bereiche ohne Scrollen sichtbar.
// `ersteSeitePruefen(page, wurzel)` misst jeden sichtbaren Knopf, jedes Feld und jede Überschrift unter `wurzel` gegen die Fensterhöhe.
export async function ersteSeitePruefen(page, wurzel = ".site-main") {
  return page.evaluate((w) => {
    const hoehe = innerHeight, funde = []; let letzte = 0, zahl = 0;
    const sichtbar = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 1 && r.height > 1 && !e.closest("[hidden], .sr-only"); };
    for (const e of document.querySelectorAll(`${w} :is(button, a.button, select, input, h1, h2, h3, [role=button])`)) {
      if (!sichtbar(e)) continue;
      const r = e.getBoundingClientRect(); zahl++; letzte = Math.max(letzte, Math.round(r.bottom));
      if (r.bottom > hoehe + 0.5 || r.right > innerWidth + 0.5 || r.left < -0.5) funde.push(`${(e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 30)} (unten ${Math.round(r.bottom)} von ${hoehe}, rechts ${Math.round(r.right)})`);
    }
    return { zahl, letzte, hoehe, scrollt: document.documentElement.scrollHeight > hoehe + 1, funde };
  }, wurzel);
}
