/* Familienakte: Brücke für den Klon des Datei-Organizers (HS2 10.12.2026, Block B3). Läuft als ERSTES Skript der Seite
   apps/organizer/index.html (tools/organizer-app-nachziehen.mjs). Klassisches Skript, kein Modul. Vorbild: rahmen/organizer-bruecke.js
   der Privaten Akte und fa-pbmail-bruecke.js. Die Dateien des Organizers bleiben unverändert; hier wird nur gestellt, was sonst seine
   eigene App stellt.
   1. Eigener Speicher: Datenbanken des Organizers → „FamilienakteOrganizer…“, Merker „do-…“, „do_…“, „datei-organizer-…“ → „fa_…“.
      Ohne Umleitung teilten sich Akte und Organizer-Web-App unter derselben Adresse die Datenbank „DateiOrganizer1“.
   2. Kein eigener Service Worker, nur eigene Vorräte sind sichtbar.
   3. Lesekern: der Klon bringt keinen eigenen mit; Skripte unter vendor/lesekern/ kommen aus public/lesekern/ der Akte (byte-gleich, im
      Pin geprüft). Modelle lädt der Lesekern neben seinem Skript – also ebenfalls dort.
   4. Capacitor nimmt Aufrufe nur aus dem Hauptfenster an: im Rahmen nimmt der Organizer die Brücke des Hauptfensters. Der Ordnerzugriff
      „FamilyFolders“ der Akte kennt kein „Zuletzt“ – hier nachgebaut über ordnerMerken/ordnerOeffnen der Akte. „Vergessen“ nimmt nur den
      Eintrag aus der Liste; eine Freigabe wird nie zurückgegeben (Regel „Freigaben.inGebrauch“). Arbeits-/Backup-Ordner und
      Sicherung-Löschen des Organizers gibt es in der Akte nicht (fehlen → der Organizer nimmt seinen Rückfall).
   5. Übergabe (window.DO_RAHMEN, src/rahmen.ts des Organizers): Index und Originale gehen als Nachricht an die Akte.
      Dazu Schriftstufe (7) und die freiwilligen Haken Ziel, Fortschritt, Texterkennung, Ordnerwahl (8).
   6. Dateien aus der Akte („fa-organizer-dateien“) landen auf der Fläche des Organizers wie hineingezogen. */
(function () {
  "use strict";
  var W = window, oben = W.top !== W ? W.top : null, eingebettet = W.parent !== W;
  // 1. Speicher
  try {
    var SP = W.Storage && W.Storage.prototype;
    var um = function (k) { k = String(k); return /^(do-|do_|datei-organizer-)/.test(k) ? "fa_" + k : k; };
    ["getItem", "removeItem"].forEach(function (n) { var o = SP[n]; SP[n] = function (k) { return o.call(this, um(k)); }; });
    var set = SP.setItem; SP.setItem = function (k, v) { return set.call(this, um(k), v); };
  } catch { /* ohne diese Fähigkeit läuft der Klon wie vorher */ }
  try {
    var IF = W.IDBFactory && W.IDBFactory.prototype;
    var dbUm = function (n) { n = String(n); return n === "DateiOrganizer1" ? "FamilienakteOrganizer1" : /^(Datei|pseudonym)/i.test(n) ? "FamilienakteOrganizer-" + n : n; };
    var open = IF.open; IF.open = function (n, v) { return arguments.length > 1 ? open.call(this, dbUm(n), v) : open.call(this, dbUm(n)); };
    var del = IF.deleteDatabase; IF.deleteDatabase = function (n) { return del.call(this, dbUm(n)); };
  } catch { /* still */ }
  // 2. Vorräte und Service Worker
  try {
    var CS = W.CacheStorage && W.CacheStorage.prototype;
    var vUm = function (n) { n = String(n); return n.indexOf("datei-organizer-") === 0 ? "fa-organizer-" + n.slice(16) : n; };
    var keys = CS.keys; CS.keys = function () { return keys.call(this).then(function (l) { return l.filter(function (n) { return n.indexOf("fa-organizer-") === 0; }); }); };
    ["open", "delete", "has"].forEach(function (n) { var o = CS[n]; CS[n] = function (x) { return o.call(this, vUm(x)); }; });
  } catch { /* still */ }
  try {
    var SWC = W.ServiceWorkerContainer && W.ServiceWorkerContainer.prototype;
    if (SWC) {
      SWC.register = function () { return Promise.reject(new Error("Im Organizer der Familienakte kein eigener Service Worker.")); };
      SWC.getRegistrations = function () { return Promise.resolve([]); };
      SWC.getRegistration = function () { return Promise.resolve(undefined); };
    }
  } catch { /* still */ }
  // 3. Lesekern der Akte
  W.FA_LESEKERN = new URL("../../lesekern/", location.href).href;
  /* 3b. PDFs ohne Reste (2.28.136, Datenschutz): der Organizer lädt pdf-lib erst beim Trennen/Zusammenführen. Sobald sie da ist, schreibt sie ohne
     gelöschte Seiten und alte Feldinhalte (../wfpdf-pro/pro-pdf-rein.js, byte-gleich aus Workflow PDF Pro) – der Klon selbst bleibt unverändert. */
  function ohneReste() {
    var R = W.WFPPdfRein; if (!R || !W.PDFLib || W.__pdfReinAlt) return; // __pdfReinAlt: Gegenprobe
    R.melden = function (grund) { console.error("PDF aufräumen", grund); try { W.parent.dispatchEvent(new W.parent.CustomEvent("familienakte:pdf-nicht-rein", { detail: grund })); } catch { /* ohne Hülle */ } };
    R.speichernUmhuellen(W.PDFLib);
  }
  document.addEventListener("load", function (e) { if (e.target && /pdf-lib\.min\.js/.test(e.target.src || "")) ohneReste(); }, true);
  document.addEventListener("DOMContentLoaded", function () { if (W.__pdfReinAlt) return; var s = document.createElement("script"); s.src = "../wfpdf-pro/pro-pdf-rein.js"; s.onload = ohneReste; document.head.appendChild(s); });
  try {
    var SE = W.HTMLScriptElement && W.HTMLScriptElement.prototype, d = Object.getOwnPropertyDescriptor(SE, "src");
    var lkUm = function (u) { var s = String(u), i = s.indexOf("/vendor/lesekern/"); return i >= 0 && s.indexOf(location.origin) === 0 ? W.FA_LESEKERN + s.slice(i + 17) : s; };
    Object.defineProperty(SE, "src", { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, lkUm(v)); } });
    var sa = W.Element.prototype.setAttribute;
    W.Element.prototype.setAttribute = function (n, v) { return sa.call(this, n, this instanceof W.HTMLScriptElement && String(n).toLowerCase() === "src" ? lkUm(v) : v); };
  } catch { /* dann lädt der Organizer ohne Lesekern (Tesseract) */ }
  // 4. Capacitor des Hauptfensters, Ordnerzugriff mit „Zuletzt“
  var MERK = "fa_organizer_ordner_v1";
  var liste = function () { try { var l = JSON.parse(W.localStorage.getItem(MERK) || "[]"); return Array.isArray(l) ? l.filter(function (o) { return o && typeof o.id === "string" && typeof o.ort === "string"; }) : []; } catch { return []; } };
  var schreib = function (l) { try { W.localStorage.setItem(MERK, JSON.stringify(l.slice(0, 12))); } catch { /* nur für diese Sitzung */ } };
  function ordnerAdapter(p) {
    var a = {};
    ["ordnerListe", "dateiLesen", "dateiBeginn", "dateiAnhaengen", "dateiFertig", "speicherFrei", "pruefsumme", "arbeitEntfernen"].forEach(function (m) {
      if (typeof p[m] === "function") a[m] = function (x) { return p[m](x); };
    });
    // 2.28.142: Android liefert jetzt auch die Änderungszeit. Der Organizer erkennt einen angefangenen Lauf an Pfad + Zeit und kannte hier
    // bisher 0 – mit echten Zeiten finge er nach dem Update von vorn an. Bis er eine gemerkte 0 gelten lässt, bleibt es in der App bei 0.
    if (a.ordnerListe && oben && oben.Capacitor && oben.Capacitor.getPlatform && oben.Capacitor.getPlatform() === "android") a.ordnerListe = function (x) {
      return p.ordnerListe(x).then(function (r) {
        return Object.assign({}, r, { eintraege: ((r && r.eintraege) || []).map(function (e) { var k = Object.assign({}, e); delete k.geaendert; return k; }) });
      });
    };
    a.ordnerWaehlen = function (x) {
      return p.ordnerWaehlen(x).then(function (r) {
        if (!r || r.cancelled || !r.token || typeof p.ordnerMerken !== "function") return r;
        return p.ordnerMerken({ token: r.token }).then(function (m) {
          if (m && typeof m.ort === "string" && m.ort) {
            var l = liste().filter(function (o) { return o.ort !== m.ort; });
            var id = "o" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
            l.unshift({ id: id, ort: m.ort, name: String(r.name || "Ordner") }); schreib(l);
            return Object.assign({}, r, { id: id });
          }
          return r;
        }, function () { return r; });
      });
    };
    if (typeof p.ordnerMerken === "function" && typeof p.ordnerOeffnen === "function") {
      a.gemerkt = function () { return Promise.resolve({ ordner: liste().map(function (o) { return { id: o.id, name: o.name, da: true }; }) }); };
      a.wiederOeffnen = function (x) {
        var o = liste().find(function (e) { return e.id === (x && x.id); });
        if (!o) return Promise.reject(new Error("Ordner nicht gemerkt."));
        return p.ordnerOeffnen({ ort: o.ort }).then(function (r) {
          if (!r || !r.erreichbar || !r.token) throw new Error("Ordner nicht erreichbar.");
          return { token: r.token, name: r.name || o.name };
        });
      };
      // Nur aus der Liste – die Freigabe bleibt (andere Stellen der Akte können denselben Ordner brauchen).
      a.vergessen = function (x) { schreib(liste().filter(function (o) { return o.id !== (x && x.id); })); return Promise.resolve({}); };
    }
    return a;
  }
  try {
    var cap = oben && oben.location.origin === location.origin ? oben.Capacitor : null;
    if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins) {
      var ff = cap.Plugins.FamilyFolders, plugins = {};
      Object.keys(cap.Plugins).forEach(function (k) { if (k !== "FamilyFolders") plugins[k] = cap.Plugins[k]; });
      if (ff && typeof ff.ordnerWaehlen === "function") plugins.FamilyFolders = ordnerAdapter(ff);
      var eigen = Object.create(cap); eigen.Plugins = plugins;
      Object.defineProperty(W, "Capacitor", { value: eigen, writable: false, configurable: false });
    }
  } catch { /* fremdes Fenster: Browser-Wege des Organizers */ }
  W.FamilienakteOrganizer = { ordnerAdapter: ordnerAdapter };
  // 5. Übergabe an die Akte
  function melde(d) { try { W.parent.postMessage(d, location.origin); } catch { /* still */ } }
  if (eingebettet) {
    var offen = new Map();
    W.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== W.parent) return;
      var d = e.data || {}, p = offen.get(d.id);
      if (d.typ !== "fa-organizer-angenommen" || !p) return;
      offen.delete(d.id); clearTimeout(p.timer); p.fertig({ ok: d.ok === true, text: typeof d.text === "string" ? d.text : undefined,
        // R5 (14.12.2026): Antwort je Datei { pfad, name, stand, text } – stand: angenommen · unbestaetigt · fehlt · fehler; später je Datei
        // noch „fa-organizer-brief“ (abgelegt · fehler; schonDa = lag schon in der Akte, nicht neu abgelegt – der Organizer behält den Brief,
        // bis du ihn bestätigst), das reicht die Brücke als Ereignis „do-rahmen-brief“ weiter.
        je: Array.isArray(d.je) ? d.je : [] });
    });
    W.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== W.parent) return;
      var d = e.data || {};
      // 2.28.121 A2: Knopf „Organizer leeren“ in der Akte → Ereignis „do-rahmen-leeren“ im Organizer (er zeigt seinen eigenen Leeren-Weg).
      if (d.typ === "fa-organizer-leeren") { try { W.dispatchEvent(new CustomEvent("do-rahmen-leeren")); } catch { /* alter Browser */ } return; }
      if (d.typ !== "fa-organizer-brief") return;
      try { W.dispatchEvent(new CustomEvent("do-rahmen-brief", { detail: { uebergabe: d.id, pfad: d.pfad, name: d.name, stand: d.stand, text: d.text, schonDa: d.schonDa === true || undefined, ziel: d.ziel === "private-akte" || d.ziel === "private-brain" ? d.ziel : "familienakte" } })); } catch { /* alter Browser: die Leiste der Akte zeigt es */ }
    });
    W.DO_RAHMEN = {
      name: "Familienakte",
      uebergeben: function (paket) {
        var id = (W.crypto && W.crypto.randomUUID) ? W.crypto.randomUUID() : String(Date.now()) + Math.random();
        return new Promise(function (fertig) {
          var timer = setTimeout(function () { offen.delete(id); fertig({ ok: false, text: "Die Familienakte hat nicht geantwortet. Bitte noch einmal versuchen." }); }, 300000);
          offen.set(id, { fertig: fertig, timer: timer });
          // 2.28.125 (3): paket.ziel = "private-akte" → über den Pro-Tresor an die Private Akte; 2.28.134: „private-brain“ → an Private Brain Pro;
          //    fehlt es, gilt die Familienakte
          melde({ typ: "fa-organizer-uebergabe", id: id, ordner: paket.ordner, index: paket.index, dateien: paket.dateien, fehlen: paket.fehlen, ziel: paket.ziel === "private-akte" || paket.ziel === "private-brain" ? paket.ziel : undefined });
        });
      }
    };
    // 7. Schriftstufe der Akte (A··A; DO-Vertrag 14.12.): DO_RAHMEN.schrift = Faktor (1 = 100 %), jede Änderung als Ereignis
    //    „do-rahmen-schrift“ (detail = Faktor) – im Rahmen gilt die Schriftstufe der Hülle.
    var schriftFaktor = function () { try { var p = Number(W.parent.document.documentElement.dataset.proSchrift || 100); return p > 0 ? p / 100 : 1; } catch { return 1; } };
    W.DO_RAHMEN.schrift = schriftFaktor();
    try {
      new W.parent.MutationObserver(function () {
        var f = schriftFaktor(); if (f === W.DO_RAHMEN.schrift) return;
        W.DO_RAHMEN.schrift = f;
        try { W.dispatchEvent(new CustomEvent("do-rahmen-schrift", { detail: f })); } catch { /* alter Browser: der Organizer liest DO_RAHMEN.schrift beim nächsten Laden */ }
      }).observe(W.parent.document.documentElement, { attributes: true, attributeFilter: ["data-pro-schrift"] });
    } catch { /* ohne Hülle: bleibt 1 */ }
    // 8. Freiwillige Haken des Rahmen-Vertrags (DO 14.12.2026): Ziel (E4), Fortschritt als B7-Zeile der Akte (R6), Texterkennung der
    //    Akte mit ihrer Wahl Genau/Schnell (R9; der Organizer blendet dann seine Karte „Texterkennung“ aus), Ordnerwahl der App (nur in
    //    der Android-/Windows-App, sonst nimmt der Organizer seine eigene). Die Akte stellt die Funktionen als window.FamilienakteRahmen bereit.
    var akte = function () { try { return W.parent.FamilienakteRahmen || null; } catch { return null; } };
    W.DO_RAHMEN.ziel = { name: "Familienakte", art: "akte" };
    // 2.28.125 (3) (Vorschlag an die DO-Sitzung über HS5): wählbare Ziele. „Private Akte“ geht über den gemeinsamen Pro-Tresor ins Fach
    //    eingang-private-akte; zielBereit(id) → Promise<{ ok, grund? }> sagt vor dem Übergeben, ob das gerade geht (Tresor offen).
    //    2.28.134 (HS5): drittes Ziel „Private Brain Pro“ – derselbe Weg, Fach eingang-private-brain.
    W.DO_RAHMEN.ziele = [{ id: "familienakte", name: "Familienakte", art: "akte" }, { id: "private-akte", name: "Private Akte", art: "akte", ueber: "pro-tresor" },
      { id: "private-brain", name: "Private Brain Pro", art: "app", ueber: "pro-tresor" }];
    W.DO_RAHMEN.zielBereit = function (id) {
      if (id !== "private-akte" && id !== "private-brain") return Promise.resolve({ ok: true });
      var a = akte(), weg = a && (id === "private-brain" ? a.privateBrain : a.privateAkte);
      return weg ? weg.bereit() : Promise.resolve({ ok: false, grund: id === "private-brain" ? "Diese Fassung der Familienakte kennt Private Brain Pro als Ziel noch nicht." : "Diese Fassung der Familienakte kennt die Private Akte als Ziel noch nicht." });
    };
    W.DO_RAHMEN.fortschritt = function (v) {
      if (!v || typeof v.id !== "string") return;
      if (v.ende) { melde({ typ: "fa-vorgang", id: v.id, ende: true }); return; }
      melde({ typ: "fa-vorgang", id: v.id, name: v.name, n: v.n, gesamt: v.gesamt > 0 ? v.gesamt : undefined });
    };
    // 2.28.121 A1 (Rahmen-Vertrag, mit der DO-Sitzung abgestimmt): der Organizer meldet „Speicher frei“ (nach „Leeren“ oder
    //    Aufräumen) – die Akte öffnet daraufhin ihren Aktenordner still neu, falls er beim vollen Speicher fehlte. Kein Neustart.
    W.DO_RAHMEN.speicherFrei = function () { melde({ typ: "fa-speicher-frei" }); };
    if (akte() && typeof akte().ocr === "function") W.DO_RAHMEN.ocr = function (c) { return akte().ocr(c); };
    // 2.28.130 (Tempo): der automatische Lauf liest „Schnell“; eine schlecht gelesene Seite liest der Organizer einmal mit „Genau“ der Akte nach
    if (akte() && typeof akte().ocrGenau === "function") W.DO_RAHMEN.ocrGenau = function (c) { return akte().ocrGenau(c); };
    // Lernbericht: Zählwerte des Organizers (ganzer Stand, nur feste Schlüssel) – die Akte nimmt nur den Zuwachs (lernFremdZaehlen)
    if (akte() && typeof akte().lernen === "function") W.DO_RAHMEN.lernen = function (werte) { try { akte().lernen(werte); } catch { /* Lernbericht ist Beiwerk */ } };
    // Dateien aus dem Fenster der Akte sind im Rahmen keine „File“ (anderes Fenster) – als Dateien des Rahmens weitergeben.
    var hier = function (f) { return f instanceof W.File ? f : new W.File([f], f.name, { type: f.type, lastModified: f.lastModified }); };
    try {
      if (akte() && akte().nativ()) W.DO_RAHMEN.ordnerWaehlen = function () {
        return akte().ordnerWaehlen().then(function (r) { return r && { name: r.name, dateien: r.dateien.map(function (d) { return { pfad: d.pfad, datei: hier(d.datei) }; }) }; });
      };
    } catch { /* Browser: eigene Ordnerwahl des Organizers */ }
    // 2.28.120 Nachtlauf (Grundsatz: alles bleibt im Organizer): Wachhalten mit Leistenmeldung, nachts „Genau“, gemerkter Scan-Ordner
    if (akte() && typeof akte().wach === "function") W.DO_RAHMEN.wach = function () { return akte().wach(); };
    // 2.28.123 (Vorschlag DO #177): „Direkt mit Claude“ (Vertrag wie StapelKi.direkt) – der Organizer gibt nur pseudonymisierten Text
    //    hinein. Der Abbruch kommt aus dem Rahmen; die Akte bekommt ein Signal ihres eigenen Fensters (fetch nimmt kein fremdes Signal).
    var kiAlt = false; try { kiAlt = !!W.parent.__kiDirektAlt; } catch { /* ohne Hülle */ } // nur die Gegenprobe: alter Stand ohne Haken
    if (!kiAlt && akte() && typeof akte().kiDirekt === "function") W.DO_RAHMEN.kiDirekt = function () {
      return akte().kiDirekt().then(function (weg) {
        if (!weg || typeof weg.fragen !== "function") return weg;
        return { fragen: function (auftrag, signal) {
          var c = new W.parent.AbortController();
          if (signal) { if (signal.aborted) c.abort(); else signal.addEventListener("abort", function () { c.abort(); }, { once: true }); }
          return weg.fragen(String(auftrag), c.signal);
        } };
      });
    };
    // 2.28.123 (HS4/DO): „Person = du“ – Name und Teile des Handy-Besitzers; die Anschrift nur als Abgleich ja/nein (bleibt in der Akte).
    var ichAlt = false; try { ichAlt = !!W.parent.__ichAlt; } catch { /* ohne Hülle */ } // nur die Gegenprobe: alter Stand ohne Haken
    if (!ichAlt && akte() && typeof akte().ich === "function") {
      W.DO_RAHMEN.ich = function () { var r = akte().ich(); return r ? { name: String(r.name), teile: r.teile.map(String) } : null; };
      W.DO_RAHMEN.ichImText = function (text) { var r = akte().ichImText(String(text || "")); return { name: !!r.name, anschrift: !!r.anschrift }; };
      // 2.28.128 (HS5/Klaus 19.12.): Person für alle Personen der Akte – nur Kennung, Name, Trefferarten, sicher (Anschrift/Nummern bleiben in der Akte)
      if (typeof akte().personImText === "function") W.DO_RAHMEN.personImText = function (text) { var r = akte().personImText(String(text || "")); return r ? { id: String(r.id), name: String(r.name), treffer: (r.treffer || []).map(String), sicher: !!r.sicher } : null; };
      // 2.28.128 (HS5 19.12.): Haushalt = alle Personen der Akte, nur Kennung, Vorname, Nachname, Anrede (keine Anschrift, keine Nummern)
      // 2.28.131 (HS5/Klaus 20.12.): Prüfwert der Personen; ändern sie sich in der Akte, meldet die Brücke „do-rahmen-personen“ – der Organizer ordnet neu ein
      if (typeof akte().personenStand === "function") {
        W.DO_RAHMEN.personenStand = function () { try { return String(akte().personenStand() || ""); } catch { return ""; } };
        try { W.parent.addEventListener("familienakte:personen-geaendert", function () { W.dispatchEvent(new Event("do-rahmen-personen")); }); } catch { /* ohne Hülle */ }
      }
      if (typeof akte().haushalt === "function") W.DO_RAHMEN.haushalt = function () { var h = akte().haushalt(); return h ? { name: String(h.name), personen: h.personen.map(function (p) { return { id: String(p.id), vorname: String(p.vorname), name: String(p.name), anrede: String(p.anrede || "") }; }) } : null; };
    }
    // 2.28.123 (HS4 3c): Leck-Prüfung gegen das Profil der Akte vor jedem Kopieren/Senden – { leck, grund }, nie ein Name.
    var leckAlt = false; try { leckAlt = !!W.parent.__leckPruefenAlt; } catch { /* ohne Hülle */ }
    if (!leckAlt && akte() && typeof akte().leckPruefen === "function") W.DO_RAHMEN.leckPruefen = function (text) {
      return akte().leckPruefen(String(text || "")).then(function (r) { return { leck: !!(r && r.leck), grund: String((r && r.grund) || ""), kennung: r && r.kennung ? String(r.kennung) : undefined, kennungen: r && Array.isArray(r.kennungen) ? r.kennungen.map(String) : [] }; });
    };
    if (W.DO_RAHMEN.leckPruefen && akte().fremdFragt === true) W.DO_RAHMEN.fremdFragt = true; // 2.28.139: die Akte fragt bei anderer Sprache selbst, der Organizer nicht noch einmal
    // 2.28.123 (DO-Vorschlag): Wahl „Gesundheit verdeckt / frei“ der Akte; im Zweifel „verdeckt“ (wie ohne Haken).
    var gesAlt = false; try { gesAlt = !!W.parent.__gesundheitZurKiAlt; } catch { /* ohne Hülle */ }
    if (!gesAlt && akte() && typeof akte().gesundheitZurKi === "function") W.DO_RAHMEN.gesundheitZurKi = function () { try { return akte().gesundheitZurKi() === "frei" ? "frei" : "verdeckt"; } catch { return "verdeckt"; } };
    if (akte() && akte().lesart) W.DO_RAHMEN.lesart = { lesen: function () { return akte().lesart.lesen(); }, waehlen: function (w) { akte().lesart.waehlen(w); } };
    // 2.28.124 (DO „PDF mit Text“ im Organizer): vorhandene Textschicht nutzen (true) / immer selbst lesen (false) – dieselbe Wahl wie
    //    Einstellungen › Texterkennung › „PDF mit Text“. Änderungen von beiden Seiten kommen im Rahmen als Ereignis „do-rahmen-text-nutzen“
    //    (detail = true/false) an. Nur wenn die Akte den Haken hat (typeof) – alter Stand: kein DO_RAHMEN.textNutzen, der Organizer nimmt seine eigene Wahl.
    var textAlt = false; try { textAlt = !!W.parent.__textNutzenAlt; } catch { /* ohne Hülle */ } // nur die Gegenprobe: alter Stand ohne Haken
    if (!textAlt && akte() && akte().textNutzen && typeof akte().textNutzen.lesen === "function" && typeof akte().textNutzen.waehlen === "function") {
      W.DO_RAHMEN.textNutzen = {
        lesen: function () { try { return akte().textNutzen.lesen() !== false; } catch { return true; } },
        waehlen: function (an) { akte().textNutzen.waehlen(an === true); },
      };
      if (typeof akte().textNutzen.hoeren === "function") {
        try { akte().textNutzen.hoeren(function (an) { try { W.dispatchEvent(new CustomEvent("do-rahmen-text-nutzen", { detail: an !== false })); } catch { /* alter Browser: lesen() beim nächsten Lauf */ } }); } catch { /* ohne Ereignis */ }
        // DO #183: hoeren(f) ruft f(true/false) bei jeder Änderung (Akte oder Organizer) und gibt die Abmelde-Funktion zurück.
        W.DO_RAHMEN.textNutzen.hoeren = function (f) {
          if (typeof f !== "function") return function () { /* nichts angemeldet */ };
          var h = function (e) { try { f(e.detail !== false); } catch { /* Fehler des Zuhörers bleiben bei ihm */ } };
          W.addEventListener("do-rahmen-text-nutzen", h);
          return function () { W.removeEventListener("do-rahmen-text-nutzen", h); };
        };
      }
    }
    try {
      if (akte() && akte().nativ() && akte().stapelOrdner) {
        var mitDateien = function (r) { return r && { name: r.name, dateien: r.dateien.map(hier) }; };
        W.DO_RAHMEN.stapelOrdner = {
          gemerkt: function () { return akte().stapelOrdner.gemerkt(); },
          waehlen: function () { return akte().stapelOrdner.waehlen().then(mitDateien); },
          wieder: function () { return akte().stapelOrdner.wieder().then(mitDateien); },
        };
      }
    } catch { /* Browser: ohne gemerkten Ordner */ }
    // 6. Dateien aus der Akte (B5: gerade gezogene Blätter aus „Mehrere Seiten“) – als wären sie auf die Fläche gezogen worden.
    //    Der Organizer fügt sie zu dem dazu, was schon da ist (gleicher Inhalt = doppelt). Wartet, bis die Fläche da ist.
    var hineinlegen = function (dateien, id, versuch) {
      var ziel = document.querySelector("[data-ablage]");
      // DO 0.4.42: die Ablage ist gesperrt, solange der Organizer arbeitet (z. B. beim Start gemerkte Kopien lädt) – dann verpufft
      // ein Hineinziehen still. Warten, bis sie frei ist.
      if (ziel && ziel.disabled) { if (versuch < 300) { setTimeout(function () { hineinlegen(dateien, id, versuch + 1); }, 100); return; } melde({ typ: "fa-organizer-dateien-da", id: id, ok: false }); return; }
      if (!ziel) {
        var nav = document.querySelector('[data-nav="ordner"]');
        if (nav && versuch === 0) nav.click();
        if (versuch < 100) { setTimeout(function () { hineinlegen(dateien, id, versuch + 1); }, 100); return; }
        melde({ typ: "fa-organizer-dateien-da", id: id, ok: false }); return;
      }
      try {
        var dt = new DataTransfer();
        dateien.forEach(function (f) { dt.items.add(f); });
        ziel.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt }));
        melde({ typ: "fa-organizer-dateien-da", id: id, ok: true, anzahl: dateien.length });
      } catch { melde({ typ: "fa-organizer-dateien-da", id: id, ok: false }); }
    };
    W.addEventListener("message", function (e) {
      if (e.origin !== location.origin || e.source !== W.parent) return;
      var d = e.data || {};
      // „Neu hinzufügen“ aus der Leiste der Akte (eine Datei war bei der Übergabe nicht lesbar): zur Ablagefläche springen.
      if (d.typ === "fa-organizer-zeigen" && d.ziel === "ordner") { var nv = document.querySelector('[data-nav="ordner"]'); if (nv) nv.click(); setTimeout(function () { var fl = document.querySelector("[data-ablage]"); if (fl && fl.scrollIntoView) fl.scrollIntoView({ block: "center" }); }, 150); return; }
      if (d.typ !== "fa-organizer-dateien" || !Array.isArray(d.dateien)) return;
      var dateien = d.dateien.filter(function (f) { return f instanceof W.File; });
      if (dateien.length) hineinlegen(dateien, d.id, 0);
    });
    // 7. Reiter mit Namen auch als Hinweis (HS2 10.12.: am Handy stehen sie nur als Symbol, der aktive mit Text – siehe fa-organizer-thema.css).
    var reiterBenennen = function () {
      var knoepfe = document.querySelectorAll(".main-navigation [data-nav]");
      for (var i = 0; i < knoepfe.length; i++) {
        var b = knoepfe[i], name = (b.textContent || "").replace(/\d+/g, "").trim();
        if (name && b.getAttribute("title") !== name) { b.setAttribute("title", name); b.setAttribute("aria-label", name); }
      }
    };
    W.addEventListener("DOMContentLoaded", function () { reiterBenennen(); new MutationObserver(reiterBenennen).observe(document.body, { childList: true, subtree: true }); });
    W.addEventListener("load", function () { melde({ typ: "fa-organizer-bereit" }); });
  }
})();
