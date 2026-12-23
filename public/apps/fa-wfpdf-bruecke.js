/* public/apps/fa-wfpdf-bruecke.js — Klebstoff der Familienakte im eingebetteten Klon von Workflow PDF (Klaus 2026-11-01, Weg B).
   Der Klon unter public/apps/workflow-pdf/ ist byte-1:1; diese Datei steht über die kontrollierte Abweichung in index.html
   (tools/wfpdf-app-patch.mjs) als ERSTES Skript im Kopf, vor jedem Skript von Workflow PDF. Klassisches Skript, kein Modul.
   1. Eigene Bibliothek (Klaus: „Ja, getrennt“): die Familienakte-PWA liegt unter demselben Ursprung wie die Workflow-PDF-PWA
      (lausiklauskn-png.github.io). Ohne Umleitung öffnete der Klon dieselbe Datenbank „WorkflohPDF1“ und dieselben
      Einstellungen „wfpdf_*“. Hier: Datenbank → „FamilienakteWFPDF1“, Schlüssel „wfpdf_*“ → „fa_wfpdf_*“.
   2. Kein Service Worker (Anmelden tut nichts, getRegistrations ist leer) und ⟳ sieht nur eigene Vorräte („fa-wfpdf-…“):
      sonst löschte ⟳ (app.js: caches.keys → delete, getRegistrations → unregister) den Vorrat und den Worker der Akte
      und der Nachbar-Apps am selben Ursprung.
   3. Marke am <html> (data-fa-eingebettet) für fa-wfpdf-thema.css und die Proben; Bereit-Meldung an die Akte. */
(function () {
  "use strict";
  var W = window, eingebettet = W.parent !== W;
  var DB_ALT = "WorkflohPDF1", DB_NEU = "FamilienakteWFPDF1";
  var arbeitsraum = eingebettet && new URLSearchParams(location.search).get("akte") === "1";
  var STRICHE = arbeitsraum ? "FamilienakteStricheRaum1" : "FamilienakteStriche1", stricheBereit = false;
  var raumQuelle = null, raumDokument = null, raumSpeicher = new Map(), raumSicher = true;
  // A document opened from the Familienakte lives only in this iframe's memory.
  // 2.28.135: what the user has entered and not yet returned is additionally kept as a draft on this device (Abschnitt „Entwurf“ unten).
  var entwurf = { angestossen: function () {}, notstand: function () {}, dateien: function () {} };
  // The canonical PDF core stays byte-identical; its DB interface is adapted here.
  if (arbeitsraum) {
    var tabellen = new Map();
    var tabelle = function (name) { if (!tabellen.has(name)) tabellen.set(name, new Map()); return tabellen.get(name); };
    var kopie = function (v) { return v === undefined ? undefined : structuredClone(v); };
    var ableitungenWeg = function (id) {
      tabelle("texte").delete(id);
      for (var key of tabelle("vektoren").keys()) if (key === id || String(key).indexOf(id + "#") === 0) tabelle("vektoren").delete(key);
    };
    var memoryDb = {
      all: async function (name) { return Array.from(tabelle(name).values(), kopie); },
      keys: async function (name) { return Array.from(tabelle(name).keys()); },
      get: async function (name, id) { return kopie(tabelle(name).get(id)); },
      // 2.28.136 (Datenverlust): die Bausteine aus Workflow PDF Pro ersetzen die PDF mit put("files", …) statt putFile – auch das ist eine Eingabe
      put: async function (name, obj) { if (!obj || obj.id == null) throw new Error("Arbeitskennung fehlt"); tabelle(name).set(obj.id, kopie(obj)); if (name === "files") entwurf.dateien(obj.id); entwurf.angestossen(); return obj.id; },
      // Kern 1.2.5 (2.28.134, Datenverlust): lesen, fn setzt nur die eigenen Felder, schreiben – ohne Pause dazwischen. Wie DB.aendern im Kern:
      // fn === false schreibt nichts, ein inzwischen gelöschter Datensatz wird nicht wieder angelegt (Ergebnis null), fn wirft → nichts geschrieben.
      aendern: async function (name, id, fn) { var d = kopie(tabelle(name).get(id)); if (!d || fn(d) === false) return null; tabelle(name).set(id, kopie(d)); entwurf.angestossen(); return d; },
      del: async function (name, id) { tabelle(name).delete(id); if (name === "files") { tabelle(name).delete(id + "~original"); ableitungenWeg(id); } entwurf.angestossen(); },
      putFile: async function (id, bytes) { tabelle("files").set(id, { id: id, bytes: kopie(bytes) }); ableitungenWeg(id); entwurf.dateien(id); entwurf.angestossen(); },
      getFile: async function (id) { var f = tabelle("files").get(id); return f ? kopie(f.bytes) : null; },
      vektorenWeg: async function (id) { for (var k of tabelle("vektoren").keys()) if (k === id || String(k).indexOf(id + "#") === 0) tabelle("vektoren").delete(k); },
      persist: async function () { return false; }
    };
    var raumWfp = W.WFP || {};
    Object.defineProperty(raumWfp, "DB", { configurable: false, enumerable: true, get: function () { return memoryDb; }, set: function () {} });
    W.WFP = raumWfp;
  }
  // 0a. „Mit KI übersetzen“ (2.28.138, Datenschutz): der Kern schickt Text nur verdeckt an eine KI, wenn ihm die Hülle eine Maske gibt (WFP.kiMaske, Kern ab
  //     1.2.14). Hier steht sie, bevor ein Skript des Kerns läuft, und lässt sich nicht ersetzen. Gerechnet wird mit der Maske der Akte (lib/uebersetzen-maske.ts);
  //     ist sie nicht erreichbar, geht nichts hinaus. `kiMaskePflicht` (Kern ab 1.2.15): ohne Maske sperrt der Kern selbst.
  if (!W.__kiMaskeAlt) (function () { // __kiMaskeAlt: Gegenprobe
    var SPERRE = "Die Maske der Akte ist nicht erreichbar.";
    // Seitentext aus den Wortstücken [Text, x, y, Breite, Höhe] der Bibliothek: Zeile für Zeile, große Lücken bleiben Spalten
    var seite = function (stuecke) {
      var zeilen = []; (Array.isArray(stuecke) ? stuecke : []).filter(function (s) { return Array.isArray(s) && typeof s[0] === "string"; }).sort(function (a, b) { return a[2] - b[2] || a[1] - b[1]; }).forEach(function (s) {
        var z = zeilen[zeilen.length - 1]; if (z && Math.abs(z.y - s[2]) < Math.max(0.6, (+s[4] || 1) * 0.45)) z.s.push(s); else zeilen.push({ y: s[2], s: [s] }); });
      return zeilen.map(function (z) { var ende = null; return z.s.sort(function (a, b) { return a[1] - b[1]; }).map(function (s) { var luecke = ende === null ? "" : s[1] - ende > 3 ? "\t" : " "; ende = s[1] + (+s[3] || 0); return luecke + s[0]; }).join(""); }).join("\n");
    };
    var maske = { verdecken: async function (texte, info) {
      try {
        var akte = eingebettet && W.parent.FamilienakteUebersetzen; if (!akte) throw new Error();
        var ganz = ""; if (info && info.dok) { var d = await W.WFP.DB.get("texte", info.dok); if (d && Array.isArray(d.seiten)) ganz = d.seiten.map(seite).join("\n"); }
        var r = await akte.verdecken(texte, info || {}, ganz);
        if (!r || r.sperre || !Array.isArray(r.texte) || r.texte.length !== texte.length) return { texte: [], sperre: (r && r.sperre) || SPERRE, zurueck: function () { return Promise.reject(new Error(SPERRE)); } };
        return { texte: Array.from(r.texte, String), sperre: "", zurueck: async function (a) { return Array.from(await r.zurueck(a), String); } };
      } catch { return { texte: [], sperre: SPERRE, zurueck: function () { return Promise.reject(new Error(SPERRE)); } }; }
    } };
    var wfp = W.WFP = W.WFP || {};
    Object.defineProperty(wfp, "kiMaske", { configurable: false, enumerable: true, get: function () { return maske; }, set: function () {} });
    Object.defineProperty(wfp, "kiMaskePflicht", { value: true });
  })();
  // 0b. Wege, auf denen Text oder Seitenbilder unverdeckt hinausgingen (2.28.139, HS5 23.12.2026): in der Akte liegen Gesundheits- und Personendaten. „Mit
  //     Chrome übersetzen“ (Text an Google), „Mit KI erkennen“ und ChatGPT im Scanner (Seitenbild – ein Bild kann die Maske nicht verdecken) gibt es hier nicht.
  //     `wegeAus` wirkt im Kern ab 1.2.15 (Knopf, Hilfe, Datenschutztext); bis dahin blendet fa-wfpdf-thema.css sie aus, und ein Tipp darauf tut nichts.
  //     Dazu ein Riegel am Netz: eine Anfrage mit Bild an eine KI verlässt den Rahmen nie, gleich woher sie kommt.
  var UNVERDECKT = '[data-weg="chrome"], [data-tabreihe], .wahl[data-ki], [data-bildki], [data-bildnach], [data-bildholen]';
  if (!W.__wegeAlt) { // __wegeAlt: Gegenprobe
    W.WFP = W.WFP || {}; W.WFP.wegeAus = ["chrome", "kiErkennen", "chatgpt"];
    document.documentElement.setAttribute("data-fa-verdeckt", "1");
    W.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest(UNVERDECKT)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    var netz = W.fetch; if (netz) W.fetch = function (u, o) {
      var k = o && typeof o.body === "string" ? o.body : "";
      if (k && /"(?:image_url|media_type)"\s*:|"type"\s*:\s*"image"|data:image\//.test(k)) return Promise.reject(new Error("Seitenbilder gehen aus der Akte nicht an eine KI."));
      return netz.apply(W, arguments);
    };
  }
  // 0. Diktat (Klaus 2026-11-24, Galaxy Z Fold 7): die WebView der App hat keine eigene Spracherkennung. Die Akte setzt dafür
  //    das Sprachfenster des Systems ein (native/familienakte-android.js bzw. -windows.js, Marke FamilienakteDiktat); im Rahmen
  //    nimmt der Klon dasselbe, damit sein Mikrofon (sprechen.js, byte-1:1) über die Akte hört. Im Browser bleibt alles wie es ist.
  try {
    var oben = eingebettet && W.parent.FamilienakteDiktat && (W.parent.SpeechRecognition || W.parent.webkitSpeechRecognition);
    if (oben) { W.SpeechRecognition = oben; W.webkitSpeechRecognition = oben; }
  } catch { /* fremder Rahmen: Diktat wie vorher */ }
  var KEY_ALT = "wfpdf_", KEY_NEU = "fa_", VORRAT = "fa-wfpdf-";
  // 1a. Einstellungen
  try {
    var SP = W.Storage && W.Storage.prototype;
    // wfpdf_x → fa_wfpdf_x
    var um = function (k) { k = String(k); return k.indexOf(KEY_ALT) === 0 ? KEY_NEU + k : k; };
    var nurImRaum = function (k) { return arbeitsraum && /^wfpdf_(?:notstand|weiter)(?:_|$)/.test(String(k)); };
    ["getItem", "removeItem"].forEach(function (n) { var o = SP[n]; SP[n] = function (k) {
      if (nurImRaum(k)) { if (n === "removeItem") { raumSpeicher.delete(String(k)); return; } return raumSpeicher.get(String(k)) ?? null; }
      return o.call(this, um(k));
    }; });
    var set = SP.setItem; SP.setItem = function (k, v) { if (nurImRaum(k)) { raumSpeicher.set(String(k), String(v)); if (/^wfpdf_notstand/.test(String(k))) entwurf.notstand(String(v)); return; } return set.call(this, um(k), v); };
  } catch { if (arbeitsraum) raumSicher = false; }
  // 1c. „Durchsuchbar“ im Scanner ab Werk an (Klaus 2026-11-04): einmal je Gerät gesetzt (Marke), danach gilt die eigene Wahl.
  //     Nicht im Arbeitsraum (der bekommt keine bleibenden Einstellungen). scanner.js bleibt byte-1:1 und liest wfpdf_scan_v1.
  try {
    var LS = W.localStorage;
    if (!arbeitsraum && LS && !LS.getItem("fa_scan_durchsuchbar_ab_werk_v1")) {
      var merk = {}; try { merk = JSON.parse(LS.getItem("wfpdf_scan_v1") || "{}") || {}; } catch { merk = {}; }
      merk.durchsuchbar = true;
      LS.setItem("wfpdf_scan_v1", JSON.stringify(merk));
      LS.setItem("fa_scan_durchsuchbar_ab_werk_v1", "1");
    }
  } catch { /* ohne Speicher: Scanner-Vorgabe wie bisher */ }
  // 1b. Datenbank
  try {
    var IF = W.IDBFactory && W.IDBFactory.prototype;
    //     Auch der Notstand der Markierungen (native-dokument.js ab 1.0.32) bekommt einen eigenen Namen: am selben Ursprung teilten sich sonst Workflow PDF Pro und
    //     die Akte eine Datenbank. Arbeitsraum und Bibliothek getrennt; der Name der Akte steht auch in app/wfpdf-entwurf.ts.
    var DB_UM = {}; DB_UM[DB_ALT] = DB_NEU; DB_UM.WPPStricheNotstand1 = STRICHE;
    //     Ebenso die Lesestände von „Stapel prüfen“ im Klon (stapel.js). In der Android- und Windows-App teilt niemand den Ursprung: dort bleibt der bisherige
    //     Name, damit angefangene Stapel nicht verschwinden.
    var huelle = false; try { var C = W.parent.Capacitor; huelle = !!(W.parent.__TAURI__ || W.parent.__TAURI_INTERNALS__ || C && C.isNativePlatform && C.isNativePlatform()); } catch { /* fremder Rahmen */ }
    if (!huelle && !W.__stapelNameAlt) DB_UM.WorkflohPDFStapel1 = "FamilienakteWFPDFStapel1";
    var dbUm = function (n) { return Object.prototype.hasOwnProperty.call(DB_UM, n) ? DB_UM[n] : n; };
    var open = IF.open; IF.open = function (n, v) { return arguments.length > 1 ? open.call(this, dbUm(n), v) : open.call(this, dbUm(n)); };
    var del = IF.deleteDatabase; IF.deleteDatabase = function (n) { return del.call(this, dbUm(n)); };
    if (IF.databases) {
      var dbs = IF.databases;
      IF.databases = function () {
        return dbs.call(this).then(function (l) {
          return l.filter(function (d) { return !Object.prototype.hasOwnProperty.call(DB_UM, d.name); }).map(function (d) { return d.name === DB_NEU ? { name: DB_ALT, version: d.version } : d; });
        });
      };
    }
  } catch { /* still: ohne diese Fähigkeit läuft der Klon wie vorher */ }
  // 2a. Vorräte: nur eigene sichtbar, „workfloh-pdf-geteilt“ → „fa-wfpdf-geteilt“
  try {
    var CS = W.CacheStorage && W.CacheStorage.prototype;
    var vUm = function (n) { n = String(n); return n === "workfloh-pdf-geteilt" ? VORRAT + "geteilt" : n; };
    var keys = CS.keys; CS.keys = function () { return keys.call(this).then(function (l) { return l.filter(function (n) { return n.indexOf(VORRAT) === 0; }); }); };
    ["open", "delete", "has"].forEach(function (n) { var o = CS[n]; CS[n] = function (x) { return o.call(this, vUm(x)); }; });
  } catch { /* still: ohne diese Fähigkeit läuft der Klon wie vorher */ }
  // 2b. Kein Service Worker im Klon
  try {
    var SWC = W.ServiceWorkerContainer && W.ServiceWorkerContainer.prototype;
    if (SWC) {
      SWC.register = function () { return Promise.reject(new Error("Im Klon der Familienakte kein eigener Service Worker.")); };
      SWC.getRegistrations = function () { return Promise.resolve([]); };
      SWC.getRegistration = function () { return Promise.resolve(undefined); };
    }
  } catch { /* still: ohne diese Fähigkeit läuft der Klon wie vorher */ }
  // 3. Marke und Bereit-Meldung
  var html = document.documentElement;
  html.setAttribute("data-fa-eingebettet", eingebettet ? "1" : "0");
  function melde(d) { if (!eingebettet) return; try { W.parent.postMessage(d, location.origin); } catch { /* still: ohne diese Fähigkeit läuft der Klon wie vorher */ } }
  W.FA_BRUECKE = { eingebettet: eingebettet, db: DB_NEU, schluessel: KEY_NEU, melde: melde, arbeitsraum: arbeitsraum };
  W.addEventListener("load", function () { melde({ typ: "fa-wfpdf-bereit" }); });
  // 3a. Bausteine aus Workflow PDF Pro (public/apps/wfpdf-pro/, byte-gleich mit Pin, tools/wfpdf-pro-nachziehen.mjs). Sie bauen auf dem Kern auf, darum
  //     nach dessen Skripten; „load“ und damit die Bereit-Meldung an die Akte warten auf sie. Der Klon selbst bleibt byte-1:1.
  //     schreiben.js (2.28.136): Tipp-Brücke – entstehen die Seiten neu (Drehen, Zoom, geteilter Bildschirm), bleibt das Feld, in dem getippt wird,
  //     samt Schreibstelle; dazu Schreiben je Angabe (WPPDocAendern) und je Datei nacheinander (WPPDateiFolge).
  //     native-pdf-rein.js (1.0.32): was vor dem Aufräumen in der Bibliothek abgelegt wurde, geht schon sauber hinaus; geschrieben wird dabei nie. Nicht im
  //     Arbeitsraum: dort liegt die Unterlage der Akte, die ohne Änderung byte-gleich bleibt.
  //     textkern/ + pro-text-aendern.js (1.0.33): „Text ändern“. Was der Baustein von der Texterkennung braucht, liefert fa-wfpdf-text.js (Akte), ohne die
  //     Unterlage anzufassen.
  var TEXT = W.__textAendernAus ? [] : ["../fa-wfpdf-text.js", "textkern/text-kern.js", "textkern/text-bild.js", "textkern/text-aendern.js", "textkern/text-umgebung.js", "pro-text-aendern.js"];
  //     pro-pdf-rein.js lädt index.html selbst (Abweichung 5 in tools/wfpdf-app-patch.mjs) an der Stelle, an der der Kern seine ältere Fassung lüde.
  var BAUSTEINE = (W.__pdfReinAlt || arbeitsraum || W.__altbestandAlt ? [] : ["native-pdf-rein.js"]).concat(["schreiben.js", "pro-markieren.js", "pro-ziehen.js", "pro-zusammen.js"], TEXT, ["native-dokument.js", "native-scan-gerade.js", "native-seiten-gerade.js"]), BAUSTEIN_FORMEN = ["pro-markieren.css", "pro-zusammen.css", "native-dokument.css", "pro-text-aendern.css"];
  //     PDFs ohne Reste (Datenschutz): pdf-lib schrieb gelöschte Seiten und alte Feldinhalte mit; ab hier speichert im Rahmen jeder Weg ohne sie.
  var letzterRest = ""; // Grund, warum in der zuletzt geschriebenen PDF noch Gelöschtes stecken kann – reist mit in die Akte (4a)
  function ohneReste() {
    var R = W.WFPPdfRein; if (!R || W.__pdfReinAlt) return; // __pdfReinAlt: Gegenprobe
    var melden = function (grund) { console.error("PDF aufräumen", grund); letzterRest = grund; try { W.parent.dispatchEvent(new W.parent.CustomEvent("familienakte:pdf-nicht-rein", { detail: grund })); } catch { /* ohne Hülle */ } };
    R.melden = melden; R.speichernUmhuellen(W.PDFLib);
    if (BAUSTEINE.indexOf("native-pdf-rein.js") < 0) return;
    // native-pdf-rein.js bindet sich beim Laden der Seite an; hier kommt es erst danach – seine Anbindung läuft darum sofort. Der eigene Hinweis bleibt aus, die Akte meldet.
    W.WPPPdfRein = { zurueckschreiben: false, hinweis: false, melden: melden };
    var an = document.addEventListener; document.addEventListener = function (art, tun) { if (art === "DOMContentLoaded") { document.addEventListener = an; tun(); return; } return an.apply(document, arguments); };
  }
  document.addEventListener("DOMContentLoaded", function () {
    var thema = document.querySelector('link[href*="fa-wfpdf-thema.css"]'); // die Farben der Akte bleiben das letzte Stylesheet
    BAUSTEIN_FORMEN.forEach(function (n) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "../wfpdf-pro/" + n; document.head.insertBefore(l, thema); });
    ohneReste();
    BAUSTEINE.forEach(function (n) { var s = document.createElement("script"); s.async = false; s.src = "../wfpdf-pro/" + n; if (n === "native-pdf-rein.js") s.onload = s.onerror = function () { delete document.addEventListener; }; document.head.appendChild(s); });
  });
  //     Die Dokumentansicht (2.28.136, von Klaus in Workflow PDF Pro bestätigt): schmaler Kopf, schwebende Werkzeugleiste, Markieren, Radieren, Notizen,
  //     Filter, Seiten ordnen, Zusammenführen. Was die Akte anders macht, steht hier und in fa-wfpdf-thema.css („Dokumentansicht“):
  //     • Beschriftung sagt, was der Druck hier tut: „Teilen“ legt in die Akte ab (4a) → „In die Akte“; im Arbeitsraum speichert das Speichern-Symbol
  //       und „Speichern“ in die Akte zurück → „In Akte zurückspeichern“ (statt „In diesem Browser gespeichert“).
  //     • Schriftstufe der Akte (A··A): die Maße der Bausteine stehen in rem.
  W.WPP_PROGRAMM = "Familienakte"; // Name in zusammengeführten PDFs und an Anmerkungen (sonst „Workflow PDF Pro“)
  if (arbeitsraum) html.setAttribute("data-fa-raum", "1");
  // arabische Einträge: die Schrift liegt bei den Bausteinen, nicht im Klon
  var holen = W.fetch; if (holen) W.fetch = function (u, o) { return holen.call(W, typeof u === "string" && u.indexOf("native/schriften/") === 0 ? "../wfpdf-pro/" + u.slice(7) : u, o); };
  try {
    var oben2 = eingebettet && W.parent.document.documentElement;
    var schrift = function () { var f = Number(oben2.dataset.proSchrift || 100); html.style.fontSize = f > 0 && f !== 100 ? f + "%" : ""; };
    if (oben2) { schrift(); new MutationObserver(schrift).observe(oben2, { attributes: true, attributeFilter: ["data-pro-schrift"] }); }
  } catch { /* fremder Rahmen: 100 % */ }
  var RUECK = "In Akte zurückspeichern", ABLEGEN = "In die Akte";
  var deutsch = function () { return String(html.lang || "de").slice(0, 2) === "de"; };
  var beschriften = function () {
    if (!eingebettet || !deutsch()) return;
    var setz = function (wahl, text) { document.querySelectorAll(wahl).forEach(function (b) {
      if (b.title === text) return; b.title = text; b.setAttribute("aria-label", text); var w = b.querySelector("span"); if (w) w.textContent = text;
    }); };
    setz("[data-dok-teilen], #wppUnter [data-werkzeug=teilen]", ABLEGEN);
    if (arbeitsraum) setz("[data-dok-speichern], #wppLeisteMehr [data-werkzeug=speichern]", RUECK);
  };
  document.addEventListener("DOMContentLoaded", function () { new MutationObserver(beschriften).observe(document.body, { childList: true, subtree: true }); });
  if (arbeitsraum) document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-dok-speichern], [data-werkzeug=speichern]"); if (!b || !W.FA_BRUECKE.zurueck) return;
    e.preventDefault(); e.stopImmediatePropagation(); W.FA_BRUECKE.zurueck();
  }, true);
  // 3b. Entwurf (2.28.135, HS5 22.12.2026, Datenverlust): Eingetragenes überlebt Seitenwechsel, Neuladen und App-Ende. Nur für die an die Akte
  //     gebundene Unterlage und nur, solange etwas davon nicht zurückgespeichert ist; nur auf diesem Gerät (eigene Datenbank, nie Tresor/Sicherung).
  //     Gegenstück der Akte: app/wfpdf-entwurf.ts (anbieten, verwerfen, nach 30 Tagen löschen).
  if (arbeitsraum) {
    var EDB = "FamilienakteWfpdfEntwurf1", ENOT = "fa_wfpdf_entwurf_notstand";
    var grund = null, bytesNeu = false, dateiNr = 0, geschriebenNr = -1, geschrieben = false, zu = false, lauf = null, nochmal = false;
    var eMit = function (modus, f) {
      return new Promise(function (ok, nein) {
        var r = W.indexedDB.open(EDB, 1);
        r.onupgradeneeded = function () { ["kopf", "dateien"].forEach(function (n) { r.result.createObjectStore(n, { keyPath: "id" }); }); };
        r.onerror = function () { nein(r.error); };
        r.onsuccess = function () {
          var db = r.result, t = db.transaction(["kopf", "dateien"], modus), q = f(t);
          t.oncomplete = function () { db.close(); ok(q ? q.result : undefined); };
          t.onerror = t.onabort = function () { db.close(); nein(t.error); };
        };
      });
    };
    var eId = function () { return raumQuelle.vaultId + "|" + raumQuelle.dokumentId; };
    // Nur was du änderst zählt (Name, Felder, Seiten, PDF) – Prüfung und Texterkennung im Hintergrund sind kein Entwurf.
    var eStand = function (d) { return JSON.stringify([d.name, d.fields || [], (d.pages || []).map(function (p) { return [p.w, p.h]; })]); };
    var eDok = function () { var s = W.__wfpdf && W.__wfpdf.S.doc; return s && s.id === raumDokument && tabelle("docs").has(raumDokument) ? s : tabelle("docs").get(raumDokument); };
    entwurf.offen = function () { if (zu || grund === null) return false; var d = eDok(); return !!d && (bytesNeu || eStand(d) !== grund); };
    entwurf.grundSetzen = function (g, b) { grund = g === undefined ? eStand(eDok()) : g; bytesNeu = !!b; };
    entwurf.dateien = function (id) { dateiNr++; if (grund !== null && id === raumDokument) bytesNeu = true; };
    var eNotWeg = function (bis) { try { var n = JSON.parse(W.localStorage.getItem(ENOT) || "null"); if (n && n.id === eId() && (bis === undefined || (n.stand || "") <= bis)) W.localStorage.removeItem(ENOT); } catch { /* nichts gemerkt */ } };
    var eSchreiben = async function () {
      if (zu || grund === null) return;
      if (!entwurf.offen()) {
        if (geschrieben) { await eMit("readwrite", function (t) { t.objectStore("kopf").delete(eId()); t.objectStore("dateien").delete(eId()); }); geschrieben = false; geschriebenNr = -1; }
        eNotWeg(); return;
      }
      var d = kopie(eDok()), nr = dateiNr;
      var kopf = { id: eId(), nr: nr, zeit: Date.now(), name: d.name, checksum: raumQuelle.checksum, dok: raumDokument, grund: grund, bytesNeu: bytesNeu,
        docs: Array.from(tabelle("docs").values(), function (x) { return x.id === d.id ? d : kopie(x); }), folders: Array.from(tabelle("folders").values(), kopie) };
      var dateien = nr === geschriebenNr ? null : { id: eId(), files: Array.from(tabelle("files").values(), kopie) };
      await eMit("readwrite", function (t) { t.objectStore("kopf").put(kopf); if (dateien) t.objectStore("dateien").put(dateien); });
      geschrieben = true; geschriebenNr = nr; eNotWeg(d.updatedAt || "");
    };
    // Höchstens ein Schreiben zugleich; was währenddessen dazukommt, folgt sofort danach.
    entwurf.angestossen = function () {
      if (zu || grund === null) return Promise.resolve();
      if (lauf) { nochmal = true; return lauf; }
      lauf = (async function () { try { do { nochmal = false; await eSchreiben(); } while (nochmal && !zu); melde({ typ: "fa-wfpdf-entwurf", sitzung: raumQuelle.sitzung, ok: true }); } catch (e) { melde({ typ: "fa-wfpdf-entwurf", sitzung: raumQuelle.sitzung, ok: false, text: String(e && e.message || e) }); } finally { lauf = null; } })();
      return lauf;
    };
    // Beim Verstecken/Verlassen schreibt der Kern synchron seine Notstand-Kopie der Felder; sie überlebt auch, wenn IndexedDB nicht mehr fertig wird.
    entwurf.notstand = function (v) {
      try { if (!raumQuelle || !entwurf.offen()) return; var n = JSON.parse(v); if (n.id !== raumDokument) return;
        W.localStorage.setItem(ENOT, JSON.stringify({ id: eId(), nr: dateiNr, zeit: Date.now(), name: n.name, checksum: raumQuelle.checksum, dok: n.id, stand: n.updatedAt || "", fields: n.fields })); } catch { /* zu groß: der Entwurf in IndexedDB bleibt */ }
    };
    // Zurückgespeichert oder verworfen: nichts mehr schreiben, laufendes Schreiben abwarten, dann löschen.
    // Markierungen, die beim Ende der App noch nicht in der PDF standen (native-dokument.js, Notstand): sie gehören zur Unterlage, nicht zur Arbeitskennung des
    // Fensters. Beim Öffnen auf die neue Arbeitskennung umhängen, dann trägt der Baustein sie nach (er prüft Zahl, Größe und Inhalt der Seiten). `ablage` = Unterlage. Verworfen wird mit dem Entwurf (app/wfpdf-entwurf.ts).
    W.WFPNativeVault = { gate: { get blocked() { return !stricheBereit; }, fault: null }, aktiv: function () { return raumQuelle ? { id: eId() } : null; } };
    var sMit = function (tun) { return new Promise(function (ok, nein) {
      var r = W.indexedDB.open(STRICHE, 1); r.onupgradeneeded = function () { r.result.createObjectStore("schritte", { keyPath: "nr", autoIncrement: true }); }; r.onerror = function () { nein(r.error); };
      r.onsuccess = function () { var db = r.result, t = db.transaction("schritte", "readwrite"); t.objectStore("schritte").openCursor().onsuccess = function (e) { var c = e.target.result; if (!c) return; if (c.value.ablage === eId()) tun(c); c.continue(); };
        t.oncomplete = function () { db.close(); ok(); }; t.onerror = t.onabort = function () { db.close(); nein(t.error); }; }; }); };
    entwurf.striche = async function () {
      try { await sMit(function (c) { if (c.value.k !== raumDokument) c.update(Object.assign(c.value, { k: raumDokument })); }); } catch (e) { console.warn("Notstand der Markierungen", e); }
      stricheBereit = true;
    };
    entwurf.weg = async function () { zu = true; if (lauf) await lauf; eNotWeg(); await sMit(function (c) { c.delete(); }).catch(function () {}); await eMit("readwrite", function (t) { t.objectStore("kopf").delete(eId()); t.objectStore("dateien").delete(eId()); }); };
    entwurf.lesen = async function () {
      var kopf = await eMit("readonly", function (t) { return t.objectStore("kopf").get(eId()); }), dateien = kopf ? await eMit("readonly", function (t) { return t.objectStore("dateien").get(eId()); }) : null, not = null;
      try { not = JSON.parse(W.localStorage.getItem(ENOT) || "null"); if (!not || not.id !== eId() || !Array.isArray(not.fields)) not = null; } catch { not = null; }
      if (kopf && !dateien) throw new Error("Der Entwurf ist unvollständig.");
      return { kopf: kopf, dateien: dateien, not: not };
    };
    /** Stellt den Entwurf her; true = Arbeitsdatei steht bereit, false = nur die Notstand-Kopie ist da (dann erst die Quelle einlesen, danach notEinspielen). */
    entwurf.herstellen = function (e) {
      if (!e.kopf) return false;
      e.kopf.docs.forEach(function (x) { tabelle("docs").set(x.id, x); }); e.kopf.folders.forEach(function (x) { tabelle("folders").set(x.id, x); }); e.dateien.files.forEach(function (x) { tabelle("files").set(x.id, x); });
      raumDokument = e.kopf.dok; W.__wfpdf.S.docs = Array.from(tabelle("docs").values(), kopie);
      grund = e.kopf.grund; bytesNeu = e.kopf.bytesNeu; if (e.kopf.nr !== undefined) dateiNr = e.kopf.nr; geschrieben = true; geschriebenNr = dateiNr;
      return true;
    };
    // Die Notstand-Kopie trägt nur Felder: sie gilt nur für die PDF, zu der sie gehört (nr zählt jede ersetzte Datei). Nach „Seiten ordnen“ lägen
    // die Felder sonst auf der falschen Seite.
    entwurf.notEinspielen = function (e) {
      if (e.not && e.not.nr !== undefined && e.not.nr !== dateiNr) return;
      var d = tabelle("docs").get(raumDokument); if (!e.not || !d || (e.kopf && (e.not.dok !== raumDokument || (d.updatedAt || "") >= e.not.stand))) return;
      d.fields = e.not.fields; if (e.not.name) d.name = e.not.name; d.updatedAt = e.not.stand;
    };
    W.FA_BRUECKE.entwurf = { offen: function () { return entwurf.offen(); }, sichern: function () { return entwurf.angestossen(); }, weg: function () { return entwurf.weg(); } };
  }
  // 4. Stück 2 (Klaus 2026-11-01): Ergebnis in die Akte, Unterlage aus der Akte. Nur eingebettet.
  if (eingebettet) {
    var istDatei = function (f) { return f && typeof f.name === "string" && typeof f.size === "number"; };
    var hex = function (b) { return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join(""); };
    var hash = async function (b) { return hex(await crypto.subtle.digest("SHA-256", b)); };
    var quittungen = new Map();
    W.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== W.parent) return;
      var d = e.data || {}, p = quittungen.get(d.id);
      if (d.typ !== "fa-wfpdf-abgelegt" || !p) return;
      quittungen.delete(d.id); clearTimeout(p.timer);
      if (d.ok === true) { p.resolve(); if (p.sitzung) { var fertigMelden = function () { melde({ typ: "fa-wfpdf-rueckgabe-fertig", id: d.id, sitzung: p.sitzung }); }; entwurf.weg().then(fertigMelden, fertigMelden); } } else p.reject(new Error("Die Familienakte hat den Eingang nicht bestätigt. Die Quelle bleibt erhalten."));
    });
    var abgeben = async function (fs, quelle) {
      if (arbeitsraum) {
        if (!raumQuelle || !raumDokument || fs.length !== 1 || fs[0].type !== "application/pdf") throw new Error("Der Arbeitsraum kann nur die geöffnete PDF an ihre Quelle zurückgeben.");
        var ids = W.__wfpdf.ausgabeHerkunft(fs[0]);
        if (ids.length !== 1 || ids[0] !== raumDokument) throw new Error("Die Ausgabe gehört nicht zur geöffneten Unterlage. Es wurde nichts ersetzt.");
      }
      var vertraege = [];
      for (var f of fs) {
        if (!istDatei(f) || f.size > 20 * 1024 * 1024) throw new Error("Die Familienakte nimmt höchstens 20 MiB je Dokument an.");
        var sha = await hash(await f.arrayBuffer());
        // Inhaltskennung bleibt beim erneuten Teilen derselben Fassung gleich, auch nach Neustart.
        var id = "wfpdf-" + await hash(new TextEncoder().encode(JSON.stringify([f.name, f.type, sha])));
        vertraege.push({ vertrag: "familienakte-uebergabe/1", id: id, quelle: "workflow-pdf-pro", ziel: "familienakte", dokumentId: "d-" + await hash(new TextEncoder().encode(f.name)),
          name: f.name, mime: f.type, groesse: f.size, sha256: sha });
      }
      var anfrage = crypto.randomUUID();
      return new Promise(function (resolve, reject) {
        var timer = setTimeout(function () { quittungen.delete(anfrage); reject(new Error("Noch keine Eingangsbestätigung. Quelle behalten und erneut teilen.")); }, 60000);
        quittungen.set(anfrage, { resolve: resolve, reject: reject, timer: timer, sitzung: arbeitsraum ? raumQuelle.sitzung : null });
        melde({ typ: "fa-wfpdf-ablegen", id: anfrage, quelle: quelle, dateien: fs, vertraege: vertraege, bearbeitung: arbeitsraum ? raumQuelle.sitzung : null, rest: arbeitsraum && letzterRest ? letzterRest : undefined });
      });
    };
    // 4a. Teilen wartet auf Datei + Eingangsdatensatz + wiederholbare Quittung der Familienakte.
    try {
      var N = W.navigator;
      var teilen = N.share ? N.share.bind(N) : null;
      N.share = function (daten) {
        var fs = daten && daten.files ? Array.from(daten.files) : [];
        if (fs.length) return abgeben(fs, "teilen"); // in die Akte, nicht nach draußen: die Rückfrage zu Resten stellt die Akte beim Weitergeben
        return teilen ? teilen(daten) : Promise.reject(new Error("Teilen nicht möglich."));
      };
      N.share.__wppRest = true;
      var kann = N.canShare ? N.canShare.bind(N) : null;
      N.canShare = function (daten) { if (daten && daten.files && daten.files.length) return Array.from(daten.files).every(function(f) { return istDatei(f) && f.size <= 20 * 1024 * 1024; }); return kann ? kann(daten) : false; };
    } catch { /* ohne Browserfähigkeit bleibt das Werkzeug verfügbar */ }
    // 4b. Die kanonische launchQueue gibt den Import NICHT als Promise zurück. Deshalb benutzt
    // diese bestehende Brücke den bereits offengelegten normalen Importer (gleiche Prüfung/Ablage).
    // Der Klon bleibt bytegleich. Vor einer Quittung werden Metadaten UND Originalbytes nachgelesen.
    var oeffnenLauf = Promise.resolve();
    var empfangen = async function (fs, bindung, mitEntwurf) {
      if (arbeitsraum) {
        if (!raumSicher || !bindung || typeof bindung.sitzung !== "string" || !bindung.dokumentId || !/^[a-f0-9]{64}$/.test(bindung.checksum) || fs.length !== 1) throw new Error("Der Bearbeitungsraum ist nicht sicher an eine Quelle gebunden.");
        if (await hash(await fs[0].arrayBuffer()) !== bindung.checksum) throw new Error("Die Arbeitsdatei passt nicht zur Quelle.");
        if (raumQuelle) { if (raumQuelle.sitzung !== bindung.sitzung || raumQuelle.dokumentId !== bindung.dokumentId) throw new Error("Der Arbeitsraum gehört bereits zu einer anderen Unterlage."); if (raumDokument) return; }
        raumQuelle = bindung; letzterRest = "";
      }
      if (!W.__wfpdf || !W.WFP || !W.WFP.DB) throw new Error("Workflow PDF ist noch nicht bereit.");
      var db = W.WFP.DB, alt = arbeitsraum && mitEntwurf ? await entwurf.lesen() : null, wieAbgelegt = db.getFile.__kern || db.getFile; // ohne Aufräumen beim Lesen
      if (alt && entwurf.herstellen(alt)) { entwurf.notEinspielen(alt); await W.__wfpdf.oeffneDok(raumDokument); await entwurf.striche(); return; }
      for (var f of fs) {
        if (!istDatei(f) || f.size > 20 * 1024 * 1024) throw new Error("Dateigrenze überschritten.");
        var sha = await hash(await f.arrayBuffer()), name = f.name.replace(/\.[^.]+$/, "");
        var originalId = function (d) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name) ? d.id + "~original" : d.id; };
        var passt = async function (d) {
          if (!d || d.name !== name) return false;
          var bytes = await wieAbgelegt.call(db, originalId(d));
          return bytes && await hash(bytes) === sha && !!await db.get("docs", d.id) && !!await db.getFile(d.id);
        };
        var gefunden = null;
        for (var d of await db.all("docs")) { if (await passt(d)) { gefunden = d; break; } }
        if (!gefunden) {
          var neu = await W.__wfpdf.importDateien([f]);
          if (!neu || neu.length !== 1 || !await passt(neu[0])) throw new Error("Workflow PDF hat die Arbeitsdatei nicht bestätigt.");
          gefunden = neu[0];
        }
        if (arbeitsraum) { raumDokument = gefunden.id; entwurf.grundSetzen(); if (alt) entwurf.notEinspielen(alt); await W.__wfpdf.oeffneDok(raumDokument); if (alt) void entwurf.angestossen(); await entwurf.striche(); }
      }
    };
    if (arbeitsraum) W.FA_BRUECKE.zurueck = function () {
        void (async function () {
          if (!raumQuelle || !raumDokument) throw new Error("Die Arbeitsdatei ist noch nicht bereit.");
          var kern = W.__wfpdf, marken = W.WPPDokument && W.WPPDokument.marker;
          if (marken && marken.ruhe) await marken.ruhe(); // der letzte Strich steht erst dann in der PDF
          if (kern.S.doc && kern.S.doc.id !== raumDokument) throw new Error("Bitte zuerst zur aus der Akte geöffneten Unterlage zurückkehren.");
          if (!kern.S.doc) {
            if (!await W.WFP.DB.get("docs", raumDokument)) throw new Error("Die Arbeitsdatei wurde verworfen. Die Unterlage in der Akte bleibt erhalten.");
            await kern.oeffneDok(raumDokument);
          }
          await kern.dlg.teilenDocs([raumDokument]);
        })().catch(function (err) { W.__wfpdf.dlg.toast(err.message); });
    };
    W.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== W.parent) return;
      var d = e.data || {};
      if (d.typ === "fa-wfpdf-zurueck" && arbeitsraum && raumQuelle && d.sitzung === raumQuelle.sitzung) { W.FA_BRUECKE.zurueck(); return; }
      if (d.typ !== "fa-wfpdf-oeffnen" || typeof d.id !== "string" || d.id.length > 160 || !Array.isArray(d.dateien) || !d.dateien.length) return;
      var lauf = oeffnenLauf.then(function () { return empfangen(d.dateien, d.bindung, d.entwurf === true); });
      oeffnenLauf = lauf.catch(function () {});
      lauf.then(function () { melde({ typ: "fa-wfpdf-geoeffnet", id: d.id, ok: true }); }, function () { melde({ typ: "fa-wfpdf-geoeffnet", id: d.id, ok: false }); });
    });
    // 4c. Scan aus der Akte (?scan=1&von=Familienakte): das fertige PDF des Scanners geht zusätzlich gleich in die Akte.
    try {
      var q = new URLSearchParams(location.search);
      if (q.get("scan") === "1" && q.get("von") === "Familienakte") {
        var wickeln = function (SC) {
          if (!SC || SC.__fa) return; SC.__fa = true;
          var auf = SC.oeffnen;
          SC.oeffnen = function (opt) {
            if (!SC.__faErst && opt && typeof opt.fertig === "function" && !opt.__fa) {
              SC.__faErst = true;   // nur der Scan, mit dem die Akte den Klon geöffnet hat
              var f0 = opt.fertig; opt.__fa = true;
              opt.fertig = function (bytes, info) {
                try { var n = String((info && info.name) || "Scan").replace(/[\\/:*?"<>|]+/g, "_").trim() || "Scan"; abgeben([new File([bytes], n + ".pdf", { type: "application/pdf" })], "scan").catch(function (e) { if (W.__wfpdf) W.__wfpdf.dlg.toast(e.message); }); } catch { /* still: ohne diese Fähigkeit läuft der Klon wie vorher */ }
                return f0.apply(this, arguments);
              };
            }
            return auf.apply(this, arguments);
          };
        };
        var wfp = W.WFP || {};
        var sc = wfp.Scanner;
        Object.defineProperty(wfp, "Scanner", { configurable: true, enumerable: true, get: function () { return sc; }, set: function (v) { sc = v; wickeln(v); } });
        if (sc) wickeln(sc);
        W.WFP = wfp;
      }
    } catch { /* still: ohne diese Fähigkeit läuft der Klon wie vorher */ }
  }
})();
