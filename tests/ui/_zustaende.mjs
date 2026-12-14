// Regel „Zustände“ (Klaus 14.12.2026 über HS2, verbindlich – CLAUDE.md): offener Pflicht-Schritt = Warnfarbe mit Fragezeichen,
// erledigt = grün mit ✓, grün mit Haken nie für Unerledigtes, kein ✓-Symbol auf Aktionsknöpfen, gesperrter Knopf führt zum offenen Schritt.
// Ein ✓ ist nur erlaubt, wo etwas erledigt IST: am Element oder einem Vorfahren steht eine dieser Marken.
export const ERLEDIGT = "[data-erledigt], [data-stand=gruen], [aria-pressed=true], [aria-checked=true], .success, .gut, .erledigt, .mk-fertig, .queue-gespeichert, .einr-bereit, .erledigt-meldung, .global-activity-row, [role=status], [role=alert]";
// Haken-Symbole (lucide). Bildzeichen wie Klemmbrett-mit-Haken oder Schild-mit-Haken sind keine Haken.
const HAKEN = ["lucide-check", "lucide-check-check", "lucide-circle-check", "lucide-circle-check-big", "lucide-check-circle", "lucide-check-circle-2", "lucide-square-check", "lucide-square-check-big", "lucide-check-square"];

export const zustaendePruefen = (page, { wurzel = "body" } = {}) => page.evaluate(({ wurzel, ERLEDIGT, HAKEN }) => {
  const funde = [], zahl = { knoepfe: 0, haken: 0, offen: 0, erledigt: 0, gesperrt: 0 };
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === "none" || c.visibility === "hidden") return false; } return true; };
  const name = (e) => `${e.tagName.toLowerCase()}${typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""} „${(e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30)}“`;
  const eigen = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join("");
  const w = document.querySelector(wurzel) || document.body;
  // 1 Kein ✓-Symbol auf Aktionsknöpfen (Haken = erledigt, nicht „tu das“).
  for (const b of w.querySelectorAll("button, a.button, [role=button]")) {
    if (!sichtbar(b)) continue; zahl.knoepfe++;
    const svg = [...b.querySelectorAll("svg")].find((s) => HAKEN.some((h) => s.classList.contains(h)));
    const text = /[✓✔☑]/.test(b.textContent || "");
    if (!svg && !text) continue;
    if (b.matches(ERLEDIGT) || b.closest(ERLEDIGT) || (svg && svg.closest(ERLEDIGT)) ) { zahl.erledigt++; continue; }
    funde.push(`${name(b)} trägt einen Haken, obwohl es eine Handlung ist (Haken = erledigt)`);
  }
  // 2 Kein ✓ an etwas Unerledigtem (Text mit Haken ohne Erledigt-Marke).
  for (const e of w.querySelectorAll("*")) {
    if (e.matches("button, a.button, [role=button], script, style") || e.closest("button, a.button, [role=button], svg")) continue;
    if (!/[✓✔]/.test(eigen(e)) || !sichtbar(e)) continue; zahl.haken++;
    if (e.matches(ERLEDIGT) || e.closest(ERLEDIGT)) { zahl.erledigt++; continue; }
    funde.push(`${name(e)} zeigt ✓ ohne Erledigt-Marke (grün mit Haken nur für Erledigtes)`);
  }
  // 3 Offene Pflicht-Schritte: Warnfarbe mit Fragezeichen; erledigt: ✓.
  const rotOderGelb = (e) => { const c = getComputedStyle(e); const f = (c.backgroundColor + " " + c.color + " " + c.borderTopColor).match(/\d+(\.\d+)?/g).map(Number); for (let i = 0; i + 2 < f.length; i += 3) { const [r, g, b] = [f[i], f[i + 1], f[i + 2]]; if (r > g + 25 && r > b + 25) return true; } return false; };
  for (const p of w.querySelectorAll("[data-einrichten-pille]")) {
    if (!sichtbar(p)) continue; const t = p.textContent.trim(), s = p.dataset.stand;
    if (s === "rot") { zahl.offen++; if (!t.endsWith("?")) funde.push(`Einrichten „${t}“ ist offen, aber ohne Fragezeichen`); if (/^✓/.test(t)) funde.push(`Einrichten „${t}“ ist offen und trägt einen Haken`); }
    if (s === "gruen" && !/^✓/.test(t)) funde.push(`Einrichten „${t}“ ist erledigt, aber ohne ✓`);
  }
  for (const s of w.querySelectorAll("[data-eingang-stand]")) {
    if (!sichtbar(s)) continue; const t = s.textContent.trim();
    if (/Prüfung erforderlich/.test(t)) funde.push(`Eingang-Stand „${t}“: offen heißt „Prüfen?“ in Warnfarbe`);
    if (t === "Prüfen?") { zahl.offen++; if (!rotOderGelb(s)) funde.push("Eingang-Stand „Prüfen?“ ohne Warnfarbe"); }
  }
  for (const k of w.querySelectorAll("[data-frist-stimmt]")) {
    if (!sichtbar(k)) continue; zahl.offen++; const t = k.textContent.trim();
    if (!t.endsWith("?")) funde.push(`Frist bestätigen: Knopf „${t}“ ohne Fragezeichen`);
    if (!rotOderGelb(k)) funde.push(`Frist bestätigen: Knopf „${t}“ ohne Warnfarbe`);
    const li = k.closest("li"); if (li) { const c = getComputedStyle(li).backgroundColor.match(/\d+/g).map(Number); if (c[1] > c[0] + 4 && c[1] > c[2] + 4) funde.push("Unbestätigte Frist steht auf grünem Grund"); }
  }
  // 4 Gesperrte Knöpfe mit Grund (Baustein app/gesperrt.ts): antippbar, Grund im title.
  for (const b of w.querySelectorAll("[aria-disabled=true]")) { if (!sichtbar(b)) continue; zahl.gesperrt++; if (!(b.getAttribute("title") || "").trim()) funde.push(`${name(b)} ist gesperrt, nennt aber keinen Grund`); if (b.disabled) funde.push(`${name(b)} ist gesperrt UND stumm (disabled) – der Tipp käme nicht an`); }
  return { zahl, funde };
}, { wurzel, ERLEDIGT, HAKEN });
