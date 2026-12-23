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
  { sel: ".seitenleiste-knoepfe > button:not(.seitenleiste-zu)", hoechstens: 32, grund: "Menüeintrag der offenen Seitenleiste rechts – füllt die Breite der Leiste" },
  { sel: ".mk-ansichten > button:not(.mk-neu-knopf)", frei: "breite", grund: "Eintrag der Ansichtenliste im Kalender (ab 900 px eine Spalte) – füllt die Spalte" },
  // Textlinks in einer Zeile oder Spalte (Dateiname, Bereich): die Spalte gibt die Breite vor, die Höhe gilt weiter.
  { sel: ".text-link, .text-button, .library-zeile-titel, .library-zeile-bereich, .library-document-meta button", frei: "breite", grund: "Textlink – die Tippfläche füllt die Spalte" },
];

export const festeHoehenPruefen = (page, { wurzel = "body", ausnahmen = AUSNAHMEN, masse = MASSE } = {}) => page.evaluate(({ wurzel, ausnahmen, M0 }) => {
  // Alle Maße wachsen mit der Schrift („A··A“ setzt die Schriftgröße der Wurzel, 85–150 %): bei 100 % gelten genau die px-Werte.
  const f = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, T = 0.5 * Math.max(1, f);
  const M = Object.fromEntries(Object.entries(M0).map(([k, v]) => [k, k === "gewicht" ? v : Math.round(v * f * 100) / 100]));
  const funde = []; const zahl = { knopf: 0, haupt: 0, symbol: 0, feld: 0, suche: 0, chip: 0, zeile: 0, ausnahme: 0, faktor: f };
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
    if (aus && aus.hoechstens) { zahl.zeile++; if (h > aus.hoechstens * f + T) zu(`≤ ${aus.hoechstens * f}`, `Listenzeile ${h} px hoch`); continue; }
    const frei = aus ? aus.frei || "alles" : "";
    if (frei === "alles") { zahl.ausnahme++; continue; }
    if (frei !== "hoehe" && h > M.hoechstens + T) { zu(`≤ ${M.hoechstens}`, `${h} px hoch`); continue; }
    if (e.matches(CHIP) && !e.matches(".button, .icon-button")) {
      zahl.chip++;
      if (frei !== "hoehe" && h > M.chip + T) zu(`${M.chip}`, `Chip ${h} px hoch`);
      if (parseFloat(c.fontSize) > M.chipSchrift + T) zu(`${M.chipSchrift} px`, `Chip-Schrift ${parseFloat(c.fontSize)} px`);
      continue;
    }
    if (e.matches("input, select")) {
      const suche = e.type === "search" || !!e.closest(".such-feld, [role=search]");
      zahl[suche ? "suche" : "feld"]++;
      const soll = suche ? M.suche : M.feld;
      if (frei !== "hoehe" && h > soll + T) zu(`${soll}`, `${suche ? "Suchfeld" : "Feld"} ${h} px hoch`);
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
      if (frei !== "hoehe" && (h > M.symbol + T || (echt && h < M.symbol - T))) zu(`${M.symbol}`, `Symbolknopf ${h} px hoch`);
      if (frei !== "breite" && w > M.symbol + T) zu(`${M.symbol}`, `Symbolknopf ${w} px breit`);
      continue;
    }
    const haupt = e.matches(".knopf-haupt"); zahl[haupt ? "haupt" : "knopf"]++;
    const soll = haupt ? M.haupt : M.knopf;
    if (frei !== "hoehe" && (h > soll + T || (echt && h < soll - T))) zu(`${soll}`, `Knopf ${h} px hoch`);
    if (echt) {
      if (parseFloat(c.fontSize) > M.knopfSchrift + T) zu(`${M.knopfSchrift} px`, `Knopfschrift ${parseFloat(c.fontSize)} px`);
      if ((parseInt(c.fontWeight, 10) || 400) > M.gewicht) zu(`≤ ${M.gewicht}`, `Gewicht ${c.fontWeight}`);
      if (parseFloat(c.borderTopWidth) > 1.01) zu("1 px", `Rand ${c.borderTopWidth}`);
    }
    // Text nie abgeschnitten: weder in der Höhe (feste px-Höhe bei großer Schrift) noch in der Breite.
    if (e.scrollHeight > e.clientHeight + 2) zu("ganz sichtbar", `Text in der Höhe abgeschnitten (${e.scrollHeight} in ${e.clientHeight} px)`);
    if (echt && e.scrollWidth > e.clientWidth + 2) zu("ganz sichtbar", `Text in der Breite abgeschnitten (${e.scrollWidth} in ${e.clientWidth} px)`);
    if (frei !== "breite") {
      // Breite: nie breiter als Inhalt + Polster + Rand (2 px Rundung).
      const rg = document.createRange(); rg.selectNodeContents(e); const inhalt = rg.getBoundingClientRect().width;
      const rand = parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + parseFloat(c.borderLeftWidth) + parseFloat(c.borderRightWidth);
      if (inhalt > 0 && w > Math.max(inhalt + rand + 2, M.symbol + T)) zu(`≤ ${Math.round(inhalt + rand)} = Inhalt + Polster`, `Knopf ${w} px breit`);
    }
  }
  if (zahl.haupt > 1) funde.push(`${zahl.haupt} Hauptknöpfe sichtbar (soll höchstens 1 je Ansicht)`);
  return { zahl, funde };
}, { wurzel, ausnahmen, M0: masse });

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
  const funde = []; let zeilen = 0; const f = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  for (const z of ZEILEN) for (const e of document.querySelectorAll(`${wurzel} ${z.sel}`)) {
    if (!e.offsetParent) continue;
    if (e.matches(".library-zeile") && (e.querySelector(".library-aktionen") || e.classList.contains("offen") || e.nextElementSibling?.matches?.(".library-zeile-auf, .document-library-card"))) continue;
    if (e.querySelector("[aria-expanded=true]") && !e.matches(".library-zeile")) continue;
    zeilen++;
    const h = Math.round(e.getBoundingClientRect().height * 10) / 10;
    // Einzeilig ist eine Zeile, deren Text in einer Reihe steht (Bibliothek ab 601 px).
    // Ausnahme 2.28.124 „Listenzeile zweizeiliger Titel“ (Klaus' Foto ≈ 320 px: Absender abgeschnitten): am Handy darf der Titel der
    // Bibliothekszeile auf 2 Zeilen umbrechen; darunter Datum + Auge/⋯ (28 px) → bis 72 px. Grund: der Titel ist der Inhalt der Zeile.
    const t = e.matches(".library-zeile") ? e.querySelector(".library-zeile-titel") : null;
    const zweiTitelZeilen = !!t && innerWidth <= 600 && t.getBoundingClientRect().height > parseFloat(getComputedStyle(t).lineHeight || "20") * 1.5;
    const grenze = (e.matches(".library-zeile") && innerWidth > 600 ? einzeilig : zweiTitelZeilen ? 72 : hoechstens) * f;
    if (h > grenze + 0.5 * Math.max(1, f)) funde.push(`${z.name} „${(e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24)}“ ${h} px hoch (soll ≤ ${grenze})`);
  }
  return { zeilen, funde };
}, { wurzel, hoechstens, einzeilig, ZEILEN: ZEILEN.map(({ sel, name }) => ({ sel, name })) });

// „Der gewonnene Platz rückt auf“ (Klaus 14.12.2026 über HS2): Abstände dürfen nicht wachsen.
//   Polster in Karten höchstens 12 px · Abstand zwischen Karten höchstens 8 px · Lücke zwischen Knöpfen einer Reihe höchstens 6 px ·
//   keine Mindesthöhe (min-height) an Karten, Leisten oder Containern, die leeren Raum erzeugt (geprüft durch Wegnehmen: wird das
//   Element ohne seine Mindesthöhe mehr als 4 px niedriger, stand dort leerer Raum). Alle Grenzen wachsen mit der Schrift (A··A).
export const ABSTAND = { kartePolster: 12, karteLuecke: 8, knopfLuecke: 6, leer: 4 };
// Ausnahmen vom Mindesthöhen-Verbot (Auswahl + Grund): Flächen, deren Höhe etwas zeigt oder trägt.
export const ABSTAND_AUSNAHMEN = [
  { sel: ".mk-tag, .mk-woche, .mk-raster, [class^='mk-r'], .mk-balkenzeile", grund: "Kalenderraster: jedes Tagesfeld gleich hoch, auch ohne Termin" },
  { sel: "textarea, .voice-textarea, .dictation-field", grund: "mehrzeiliges Textfeld" },
  { sel: ".ak-z, .sm-kachel, .intake-source, button.card, .library-area-grid > button, [data-kachel]", grund: "Kachel: alle Kacheln einer Reihe gleich hoch" },
  { sel: ".ki-fab, .seitenleiste-griff, .site-brand", grund: "Ausnahmen der Höhenregel (schwebender Knopf, Griff, Logo)" },
  { sel: ".library-zeile", grund: "Listenzeile: ihre Höhe ist das feste Maß --zeile-hoehe (36 px), auch bei kurzem Inhalt" },
];
export const abstaendePruefen = (page, { wurzel = ".site-main", grenzen = ABSTAND, ausnahmen = ABSTAND_AUSNAHMEN } = {}) => page.evaluate(({ wurzel, G, ausnahmen }) => {
  const f = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, funde = [], zahl = { karten: 0, luecken: 0, reihen: 0, mindest: 0 };
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === "none" || c.visibility === "hidden") return false; } return true; };
  const kl = (x) => `${x.tagName.toLowerCase()}${typeof x.className === "string" && x.className.trim() ? "." + x.className.trim().split(/\s+/).slice(0, 3).join(".") : ""}`;
  const txt = (e) => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24);
  const karten = [...document.querySelectorAll(`${wurzel} .card`)].filter((k) => sichtbar(k) && !k.matches("button"));
  for (const k of karten) {
    zahl.karten++; const c = getComputedStyle(k);
    const p = Math.max(parseFloat(c.paddingTop), parseFloat(c.paddingRight), parseFloat(c.paddingBottom), parseFloat(c.paddingLeft));
    if (p > G.kartePolster * f + 0.5) funde.push(`${kl(k)} „${txt(k)}“ Polster ${Math.round(p * 10) / 10} px (soll ≤ ${G.kartePolster})`);
  }
  // Abstand zwischen Nachbarn: jede Karte zum nächsten sichtbaren Geschwister darunter bzw. daneben.
  for (const k of karten) {
    let n = k.nextElementSibling; while (n && !sichtbar(n)) n = n.nextElementSibling; if (!n) continue;
    const a = k.getBoundingClientRect(), b = n.getBoundingClientRect();
    const unten = b.top - a.bottom, rechts = b.left - a.right;
    const d = unten >= -1 ? unten : rechts >= -1 && Math.abs(b.top - a.top) < 4 ? rechts : null; if (d === null) continue;
    zahl.luecken++;
    if (d > G.karteLuecke * f + 0.5) funde.push(`Abstand ${Math.round(d * 10) / 10} px nach ${kl(k)} „${txt(k)}“ in ${kl(k.parentElement)} (soll ≤ ${G.karteLuecke})`);
  }
  // Lücke zwischen Knöpfen einer Reihe.
  for (const g of document.querySelectorAll(`${wurzel} :is(.button-row, .modal-actions, [data-aktionszeile], .auswahl-aktionen)`)) {
    if (!sichtbar(g)) continue;
    const k = [...g.children].filter((b) => b.matches("button, a.button, .mehr-menue, .info-popover") && sichtbar(b)).map((b) => b.getBoundingClientRect()); if (k.length < 2) continue;
    zahl.reihen++;
    for (let i = 1; i < k.length; i++) { if (Math.abs(k[i].top - k[i - 1].top) > 4) continue; const d = k[i].left - k[i - 1].right; if (d > G.knopfLuecke * f + 0.5 && getComputedStyle(g).justifyContent.includes("start") ) { funde.push(`Lücke ${Math.round(d * 10) / 10} px zwischen Knöpfen in ${kl(g)} „${txt(g)}“ (soll ≤ ${G.knopfLuecke})`); break; } }
  }
  // Mindesthöhen, die leeren Raum erzeugen.
  for (const e of document.querySelectorAll(`${wurzel} *, .site-header, .site-header *`)) {
    if (e.matches("button, input, select, a, svg, svg *, img, canvas, iframe, .badge, .chip, .chip-knopf, .bereich-chip") || e.closest("svg")) continue;
    const c = getComputedStyle(e), m = parseFloat(c.minHeight); if (!(m > 0)) continue;
    if (ausnahmen.some((a) => e.matches(a.sel) || e.closest(a.sel))) continue;
    if (!sichtbar(e)) continue;
    zahl.mindest++;
    const vorher = e.getBoundingClientRect().height, alt = e.getAttribute("style");
    e.style.setProperty("min-height", "0", "important"); const ohne = e.getBoundingClientRect().height;
    if (alt === null) e.removeAttribute("style"); else e.setAttribute("style", alt);
    if (vorher - ohne > G.leer * f) funde.push(`${kl(e)} „${txt(e)}“ Mindesthöhe ${Math.round(m)} px erzeugt ${Math.round(vorher - ohne)} px leeren Raum`);
  }
  return { zahl, funde };
}, { wurzel, G: grenzen, ausnahmen });

// Große Schrift („A··A“ bis 150 %): die Seite läuft nicht seitlich über und kein Wort wird mitten im Wort umgebrochen.
// Gemessen wird jedes sichtbare Wort ab vier Buchstaben; Pfade, Dateinamen und Adressen (Stücke mit - _ / . @ :) dürfen brechen.
export const schriftPruefen = (page, { wurzel = "body" } = {}) => page.evaluate((wurzel) => {
  const funde = []; let woerter = 0;
  if (document.documentElement.scrollWidth > innerWidth + 1) funde.push(`Seite läuft seitlich über (${document.documentElement.scrollWidth} in ${innerWidth} px)`);
  // Abgeschnitten ohne „…“: ein Element mit eigenem Text, das seinen Inhalt waagerecht kappt (gewolltes Kürzen zeigt „…“).
  for (const e of (document.querySelector(wurzel) || document.body).querySelectorAll("*")) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
    const c = getComputedStyle(e); if (c.visibility === "hidden" || e.closest("svg, .sr-only, [data-rahmen-frei]") || !e.getClientRects().length || e.clientWidth < 2) continue;
    const wer = `${e.tagName.toLowerCase()}${typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : ""}`, was = e.textContent.trim().replace(/\s+/g, " ").slice(0, 24);
    if (e.scrollWidth <= e.clientWidth + 2) continue;
    if (/hidden|clip/.test(c.overflowX) && c.textOverflow !== "ellipsis") funde.push(`„${was}“ abgeschnitten ohne „…“ (${e.scrollWidth} in ${e.clientWidth} px, ${wer})`);
    // Einzeiliger Text, der aus seinem Kasten läuft (und dann unter dem Nachbarn liegt).
    else if (c.whiteSpace === "nowrap" && c.overflowX === "visible" && c.display !== "inline" && !e.matches("button, a, summary, label")) funde.push(`„${was}“ läuft über seinen Kasten (${e.scrollWidth} in ${e.clientWidth} px, ${wer})`);
  }
  const lauf = document.createTreeWalker(document.querySelector(wurzel) || document.body, NodeFilter.SHOW_TEXT);
  const rg = document.createRange(); const gesehen = new Set();
  for (let n = lauf.nextNode(); n; n = lauf.nextNode()) {
    const p = n.parentElement; if (!p || !n.nodeValue.trim() || p.closest("svg, script, style, textarea, .sr-only, [data-rahmen-frei]")) continue;
    const c = getComputedStyle(p); if (c.visibility === "hidden" || c.display === "none" || !p.getClientRects().length) continue;
    for (const m of n.nodeValue.matchAll(/[A-Za-zÄÖÜäöüß]{4,}/g)) {
      // Teil eines Pfads, Dateinamens oder einer Adresse (das ganze Stück ohne Leerzeichen enthält - _ / . @ :): darf dort brechen.
      const t = n.nodeValue; let a = m.index, b = m.index + m[0].length; while (a > 0 && !/\s/.test(t[a - 1])) a--; while (b < t.length && !/\s/.test(t[b])) b++;
      // Satzzeichen am Rand gehören nicht zum Stück (HS3 15.12.2026: „Empfo hlen:“ fiel durch, weil der Doppelpunkt am Ende es zur „Adresse“ machte).
      if (/[-_/.@:\\]/.test(t.slice(a, b).replace(/^[([„«"'‚“]+/, "").replace(/[.,:;!?)\]»“”"'‘…]+$/, ""))) continue;
      woerter++; rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
      const r = [...rg.getClientRects()].filter((x) => x.width > 0.5); if (r.length < 2) continue;
      if (Math.abs(r[r.length - 1].top - r[0].top) > 3 && !gesehen.has(m[0])) { gesehen.add(m[0]); funde.push(`„${m[0]}“ mitten im Wort umgebrochen (in ${p.tagName.toLowerCase()}${typeof p.className === "string" && p.className.trim() ? "." + p.className.trim().split(/\s+/)[0] : ""})`); }
    }
  }
  return { woerter, funde };
}, wurzel);
