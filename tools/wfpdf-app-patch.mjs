// tools/wfpdf-app-patch.mjs — die EINE kontrollierte Abweichung des eingebetteten Klons von Workflow PDF (Klaus 2026-11-01,
// Weg B: „einen Klon von WF PDF integrieren in den Farben von Familienakte“). Alle übrigen Dateien unter
// public/apps/workflow-pdf/ sind byte-1:1 (tools/wfpdf-app-nachziehen.mjs, Pins public/apps/HERKUNFT.json).
// Nur index.html und (seit 2.28.139) eine Zeile in impressum.html werden verändert — reine Funktionen, in scripts/run-ausfuellen-tests.mjs geprüft:
//   1. Familienakte-Brücke (public/apps/fa-wfpdf-bruecke.js) als ERSTES Skript im Kopf: eigene Bibliothek und eigene
//      Einstellungen (Klaus: „Ja, getrennt“), kein Service Worker, ⟳ löscht keine fremden Vorräte.
//   2. Familienakte-Farben (public/apps/fa-wfpdf-thema.css) als letztes Stylesheet.
//   3. Keine eigene Service-Worker-Anmeldung (die Dateien kommen aus dem Vorrat der Familienakte).
//   4. Kein Mycel-Knoten (Klaus: „Weglassen“; die Akte hat ihre eigene Netz-Seite): sbkim-init.js wird nicht geladen.
//   5. „PDFs ohne Reste“ aus public/apps/wfpdf-pro/ statt aus assets/ (2.28.139, wie Workflow PDF Pro selbst): dort liegt die neuere Fassung. Mit beiden
//      hielt der Anschluss des Kerns (pdf-rein-anschluss.js) die ältere fest und warnte vor jeder Rückgabe grundlos.
//   impressum.html: die in der Akte ausgeschalteten Wege (WFP.wegeAus) stehen auch auf der Datenschutzseite nicht; sie öffnet sich ohne die Brücke.
export const WEGE_AUS = ["chrome", "kiErkennen", "chatgpt"];
export const WEGE_ZEILE = `<script>window.WFP={wegeAus:${JSON.stringify(WEGE_AUS)}}</script>`;
export const BRUECKE_ZEILE = '<script src="../fa-wfpdf-bruecke.js?v=2"></script>';
/** Fehlt die Brücke oder bricht sie ab, startet der Kern gar nicht erst (2.28.138, Hinweis der Privaten Akte): ohne sie gälten weder die eigene Bibliothek noch die Maske für Text an
 *  eine KI. `window.stop` beendet das Lesen der Seite, die folgenden Skripte laufen nicht. */
export const RIEGEL_ZEILE = '<script>window.FA_BRUECKE||(window.stop(),document.documentElement.textContent="Workflow PDF konnte nicht sicher starten. Bitte die Familienakte neu laden.")</script>';
export const THEMA_ZEILE = '<link rel="stylesheet" href="../fa-wfpdf-thema.css?v=1">';
export const SW_ERSATZ = "<!-- Familienakte: kein eigener Service Worker im Klon — der Vorrat kommt von der Familienakte (public/apps/HERKUNFT.json) -->";
export const MYCEL_ERSATZ = "<!-- Familienakte: kein Mycel-Knoten im Klon — die Akte hat ihre eigene Netz-Seite -->";
export const REIN_ERSATZ = '<script defer src="../wfpdf-pro/pro-pdf-rein.js"></script>';

const CHARSET = '<meta charset="utf-8">';
const SW_ZEILE = /<script>if\('serviceWorker' in navigator&&location\.protocol==='https:'\)navigator\.serviceWorker\.register\('sw\.js'\)\.catch\(function\(\)\{\}\);<\/script>/;
const MYCEL_ZEILE = /<script defer src="assets\/sbkim-init\.js\?v=\d+"><\/script>/;
const REIN_ZEILE = /<script defer src="assets\/pro-pdf-rein\.js\?v=\d+"><\/script>/;

/** @returns {{html:string, aenderungen:string[]}} wirft, wenn eine Stelle fehlt (dann ist Workflow PDF anders gebaut — nicht raten). */
export function patchIndex(html) {
  const s = String(html);
  if (!s.includes(CHARSET)) throw new Error("index.html: <meta charset> fehlt");
  if (!s.includes("</head>")) throw new Error("index.html: </head> fehlt");
  if (!SW_ZEILE.test(s)) throw new Error("index.html: Service-Worker-Anmeldung nicht gefunden");
  if (!MYCEL_ZEILE.test(s)) throw new Error("index.html: sbkim-init.js nicht gefunden");
  if (!REIN_ZEILE.test(s)) throw new Error("index.html: pro-pdf-rein.js nicht gefunden");
  if (s.includes(BRUECKE_ZEILE) || s.includes(THEMA_ZEILE)) throw new Error("index.html: ist schon gepatcht");
  let out = s.replace(CHARSET, CHARSET + "\n" + BRUECKE_ZEILE + "\n" + RIEGEL_ZEILE);
  out = out.replace(SW_ZEILE, SW_ERSATZ);
  out = out.replace(MYCEL_ZEILE, MYCEL_ERSATZ);
  out = out.replace(REIN_ZEILE, REIN_ERSATZ);
  out = out.replace("</head>", THEMA_ZEILE + "\n</head>");
  return { html: out, aenderungen: ["Brücke als erstes Skript", "Familienakte-Farben als letztes Stylesheet", "Service-Worker-Anmeldung entfernt", "Mycel-Knoten (sbkim-init.js) entfernt", "PDFs ohne Reste aus wfpdf-pro"] };
}

/** Datenschutzseite des Klons: nennt nur, was es in der Akte gibt. Wirft, wenn eine Kennung fehlt (dann stünde ein ausgeschalteter Weg weiter da). */
export function patchImpressum(html) {
  const s = String(html); if (!s.includes(CHARSET)) throw new Error("impressum.html: <meta charset> fehlt");
  for (const w of WEGE_AUS) if (!s.includes(`data-weg="${w}"`)) throw new Error(`impressum.html: data-weg="${w}" nicht gefunden`);
  if (s.includes(WEGE_ZEILE)) throw new Error("impressum.html: ist schon gepatcht");
  return { html: s.replace(CHARSET, CHARSET + "\n" + WEGE_ZEILE), aenderungen: ["ausgeschaltete Wege stehen nicht da"] };
}
/** Alle Dateien mit Abweichung; jede andere ist byte-1:1. */
export const PATCHES = { "index.html": patchIndex, "impressum.html": patchImpressum };

/** Prüft eine gepatchte index.html: alle fünf Abweichungen da, Brücke vor jedem anderen Skript. */
export function istGepatcht(html) {
  const s = String(html);
  const ersteSkript = s.indexOf("<script");
  return s.includes(`${BRUECKE_ZEILE}\n${RIEGEL_ZEILE}`) && s.includes(THEMA_ZEILE) && s.includes(SW_ERSATZ) && s.includes(MYCEL_ERSATZ) && s.includes(REIN_ERSATZ) && !REIN_ZEILE.test(s)
    && !/serviceWorker\.register/.test(s) && !/<script[^>]*sbkim-init\.js/.test(s) && ersteSkript === s.indexOf(BRUECKE_ZEILE)
    && s.lastIndexOf("<link rel=\"stylesheet\"") === s.indexOf(THEMA_ZEILE);
}
