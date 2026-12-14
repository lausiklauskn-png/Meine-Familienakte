// Feste Höhen und Maße (Klaus 14.12.2026 über HS2, verbindlich; Regel in CLAUDE.md, Werte in `app/globals.css` `:root`).
// Misst JEDEN sichtbaren button / input / select / Chip einer Ansicht:
//   Knopf 28 px · der EINE Hauptknopf (.knopf-haupt) 32 px · Symbolknopf 28×28 · Feld und Auswahl 28 px · Suchfeld 32 px ·
//   Chip/Etikett 22 px mit 12 px Schrift · Knopfschrift 13 px, Gewicht höchstens 600, Rand 1 px ·
//   kein Knopf breiter als sein Inhalt + Polster · nichts höher als 32 px.
// Eine Abweichung braucht eine Begründung im Code-Kommentar UND einen Eintrag hier (Auswahl + Grund + was trotzdem gilt).
export const MASSE = { knopf: 28, haupt: 32, symbol: 28, feld: 28, suche: 32, chip: 22, chipSchrift: 12, knopfSchrift: 13, gewicht: 600, hoechstens: 32 };

// Ausnahmeliste. `frei: "breite"` = nur die Breite ist frei, die Höhe gilt weiter; `hoechstens` = eigene Höhengrenze statt der
// Knopfhöhe (Listenzeile); ohne beides wird das Element nicht gemessen. Jeder Eintrag nennt den Grund – derselbe steht als Kommentar im CSS.
export const AUSNAHMEN = [
  // Kacheln sind keine Knöpfe (CLAUDE.md „Knopfmaß“): Fläche mit Symbol, Titel und Zahl.
  { sel: ".ak-z, .library-area-grid > button, button.card, .sm-kachel, .intake-source, [data-bereich-kachel], [data-kachel]", grund: "Kachel (Symbol, Titel, Zahl) – kein Knopf" },
  { sel: ".mk-tag", grund: "Tagesfeld im Kalender – zeigt Termine des Tages, Höhe folgt dem Raster" },
  { sel: ".ablauf-knoten", grund: "Knoten in einem Ablaufbild der Hilfe" },
  { sel: ".site-brand", grund: "Logo und Name der App (Tipp = Startseite, Versionszeile = Update)" },
  { sel: ".ki-fab", grund: "schwebender ✦-Knopf: einziger seiner Art, wird mit dem Finger gezogen" },
  { sel: ".seitenleiste-griff", grund: "schmaler Griff am Bildschirmrand, kein Knopf in einer Leiste" },
  // Listenzeilen als Ganzes antippbar: Name + EINE Unterzeile, höchstens 52 px; Breite = Liste.
  { sel: ".hero-jetzt > button, .vg-zeile > button[data-cockpit-eintrag], :is(.cockpit-action-list, .cockpit-case-list, .cockpit-object-list, .cockpit-news-list, .case-timeline, .related-context-list) > button, .dossier-link-group > div > button, .case-open-gruppen li button, button.queue-zeile", hoechstens: 52, grund: "Listenzeile (Name + eine Unterzeile), als Ganzes antippbar" },
  { sel: ".dossier-zeile > button[data-dossier-ref]", hoechstens: 36, grund: "einzeilige Listenzeile („Dazu gehört“), als Ganzes antippbar" },
  // Einträge einer Menü- oder Ansichtenleiste (Seitenleiste, Ansichtenliste des Kalenders): so breit wie die Leiste, nie höher als 32 px.
  { sel: ".main-navigation button", hoechstens: 32, grund: "Menüeintrag – füllt die Breite der Leiste" },
  { sel: ".mk-ansichten > button:not(.mk-neu-knopf)", frei: "breite", grund: "Eintrag der Ansichtenliste im Kalender (ab 900 px eine Spalte) – füllt die Spalte" },
  // Textlinks in einer Zeile oder Spalte (Dateiname, Bereich): die Spalte gibt die Breite vor, die Höhe gilt weiter.
  { sel: ".text-link, .library-zeile-titel, .library-zeile-bereich, .library-document-meta button", frei: "breite", grund: "Textlink – die Tippfläche füllt die Spalte" },
];

export const festeHoehenPruefen = (page, { wurzel = "body", ausnahmen = AUSNAHMEN, masse = MASSE } = {}) => page.evaluate(({ wurzel, ausnahmen, M }) => {
  const funde = []; const zahl = { knopf: 0, haupt: 0, symbol: 0, feld: 0, suche: 0, chip: 0, zeile: 0, ausnahme: 0 };
  const sichtbar = (e) => {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === "none" || c.visibility === "hidden" || +c.opacity === 0) return false; if (x.classList.contains("sr-only")) return false; }
    return true;
  };
  const kl = (x) => (x && typeof x.className === "string" && x.className.trim() ? "." + x.className.trim().split(/\s+/).slice(0, 3).join(".") : "");
  const name = (e) => `${e.tagName.toLowerCase()}${kl(e)}${kl(e) ? "" : ` in ${e.parentElement?.tagName.toLowerCase()}${kl(e.parentElement) || ` in ${e.parentElement?.closest("[class]")?.tagName.toLowerCase() || ""}${kl(e.parentElement?.closest("[class]"))}`}`} „${(e.getAttribute("aria-label") || e.textContent || e.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 28)}“`;
  const CHIP = ".chip, .chip-knopf, .bereich-chip, .kalender-chip, .fristen-chips button, .case-open-summary > div:first-child > button, .library-reference-list button, .badge";
  const alle = new Set(document.querySelectorAll(`${wurzel} :is(button, input, select, a.button, ${CHIP})`));
  for (const e of alle) {
    if (e.matches("input") && /^(checkbox|radio|range|file|hidden|color)$/.test(e.type)) continue;
    if (!sichtbar(e)) continue;
    const aus = ausnahmen.find((a) => e.matches(a.sel));
    const r = e.getBoundingClientRect(), c = getComputedStyle(e), h = Math.round(r.height * 10) / 10, w = Math.round(r.width * 10) / 10;
    const zu = (soll, was) => funde.push(`${name(e)} ${was} (soll ${soll})`);
    if (aus && aus.hoechstens) { zahl.zeile++; if (h > aus.hoechstens + 0.5) zu(`≤ ${aus.hoechstens}`, `Listenzeile ${h} px hoch`); continue; }
    const frei = aus ? aus.frei || "alles" : "";
    if (frei === "alles") { zahl.ausnahme++; continue; }
    if (frei !== "hoehe" && h > M.hoechstens + 0.5) { zu(`≤ ${M.hoechstens}`, `${h} px hoch`); continue; }
    if (e.matches(CHIP) && !e.matches(".button, .icon-button")) {
      zahl.chip++;
      if (frei !== "hoehe" && h > M.chip + 0.5) zu(`${M.chip}`, `Chip ${h} px hoch`);
      if (parseFloat(c.fontSize) > M.chipSchrift + 0.5) zu(`${M.chipSchrift} px`, `Chip-Schrift ${parseFloat(c.fontSize)} px`);
      continue;
    }
    if (e.matches("input, select")) {
      const suche = e.type === "search" || !!e.closest(".such-feld, [role=search]");
      zahl[suche ? "suche" : "feld"]++;
      const soll = suche ? M.suche : M.feld;
      if (frei !== "hoehe" && h > soll + 0.5) zu(`${soll}`, `${suche ? "Suchfeld" : "Feld"} ${h} px hoch`);
      continue;
    }
    // Knöpfe
    // Nur sichtbarer Text zählt (ein am Handy ausgeblendetes Wort nicht); ein einzelnes Zeichen wie „×“, „⋮“, „›“ ist ein Symbol.
    let text = (e.innerText || "").trim(); if (!text && !e.querySelector("svg, img")) text = (e.textContent || "").trim();
    if ([...text].length <= 2 && !/[0-9A-Za-zÄÖÜäöü]/.test(text)) text = "";
    const symbol = !text;
    const echt = e.matches(".button, .fa-knopf, .compact-button, .icon-button, .knopf");
    if (symbol) {
      zahl.symbol++;
      if (frei !== "hoehe" && (h > M.symbol + 0.5 || (echt && h < M.symbol - 0.5))) zu(`${M.symbol}`, `Symbolknopf ${h} px hoch`);
      if (frei !== "breite" && w > M.symbol + 0.5) zu(`${M.symbol}`, `Symbolknopf ${w} px breit`);
      continue;
    }
    const haupt = e.matches(".knopf-haupt"); zahl[haupt ? "haupt" : "knopf"]++;
    const soll = haupt ? M.haupt : M.knopf;
    if (frei !== "hoehe" && (h > soll + 0.5 || (echt && h < soll - 0.5))) zu(`${soll}`, `Knopf ${h} px hoch`);
    if (echt) {
      if (parseFloat(c.fontSize) > M.knopfSchrift + 0.5) zu(`${M.knopfSchrift} px`, `Knopfschrift ${parseFloat(c.fontSize)} px`);
      if ((parseInt(c.fontWeight, 10) || 400) > M.gewicht) zu(`≤ ${M.gewicht}`, `Gewicht ${c.fontWeight}`);
      if (parseFloat(c.borderTopWidth) > 1.01) zu("1 px", `Rand ${c.borderTopWidth}`);
    }
    if (frei !== "breite") {
      // Breite: nie breiter als Inhalt + Polster + Rand (2 px Rundung).
      const rg = document.createRange(); rg.selectNodeContents(e); const inhalt = rg.getBoundingClientRect().width;
      const rand = parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + parseFloat(c.borderLeftWidth) + parseFloat(c.borderRightWidth);
      if (inhalt > 0 && w > Math.max(inhalt + rand + 2, M.symbol + 0.5)) zu(`≤ ${Math.round(inhalt + rand)} = Inhalt + Polster`, `Knopf ${w} px breit`);
    }
  }
  if (zahl.haupt > 1) funde.push(`${zahl.haupt} Hauptknöpfe sichtbar (soll höchstens 1 je Ansicht)`);
  return { zahl, funde };
}, { wurzel, ausnahmen, M: masse });

// Listenzeilen: einzeilig höchstens 36 px, zweizeilig (Name + EINE Unterzeile) höchstens 52 px. Gemessen wird die zugeklappte Zeile;
// eine aufgeklappte Karte (Auge, Tipp auf die Zeile) zählt nicht.
export const ZEILEN = [
  { sel: ".library-zeile", zu: (e) => !e.querySelector(".library-aktionen, .document-library-card") , name: "Bibliothekszeile" },
  { sel: ".intake-queue-item button.queue-zeile", name: "Eingangszeile" },
  { sel: ".vg-zeile > button[data-cockpit-eintrag]", name: "Vorgangszeile" },
  { sel: ".mk-liste li", name: "Kalenderliste" },
  { sel: ".schedule-item.schedule-flach", name: "Fristenzeile" },
];
export const zeilenPruefen = (page, { wurzel = "body", hoechstens = 52, einzeilig = 36 } = {}) => page.evaluate(({ wurzel, hoechstens, einzeilig, ZEILEN }) => {
  const funde = []; let zeilen = 0;
  for (const z of ZEILEN) for (const e of document.querySelectorAll(`${wurzel} ${z.sel}`)) {
    if (!e.offsetParent) continue;
    if (e.matches(".library-zeile") && (e.querySelector(".library-aktionen") || e.classList.contains("offen") || e.nextElementSibling?.matches?.(".library-zeile-auf, .document-library-card"))) continue;
    if (e.querySelector("[aria-expanded=true]") && !e.matches(".library-zeile")) continue;
    zeilen++;
    const h = Math.round(e.getBoundingClientRect().height * 10) / 10;
    // Einzeilig ist eine Zeile, deren Text in einer Reihe steht (Bibliothek ab 601 px).
    const grenze = e.matches(".library-zeile") && innerWidth > 600 ? einzeilig : hoechstens;
    if (h > grenze + 0.5) funde.push(`${z.name} „${(e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24)}“ ${h} px hoch (soll ≤ ${grenze})`);
  }
  return { zeilen, funde };
}, { wurzel, hoechstens, einzeilig, ZEILEN: ZEILEN.map(({ sel, name }) => ({ sel, name })) });
