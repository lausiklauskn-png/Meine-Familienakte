/* public/apps/fa-wfpdf-text.js — „Text ändern“ in der Familienakte: was der Baustein aus Workflow PDF Pro (public/apps/wfpdf-pro/pro-text-aendern.js,
   byte-gleich) von der Texterkennung braucht (2.28.139, HS5/HS-WPP). Klassisches Skript, geladen von der Brücke vor den Bausteinen.
   Workflow PDF Pro hat dafür native-ocr.js mit Knopf „OCR“; es schreibt den gelesenen Text als unsichtbare Schicht in die PDF. Das tut die Akte nicht: eine
   Unterlage, in der nichts geändert wurde, bleibt Byte für Byte gleich. Hier liest der Kern wie bisher von selbst, der Text liegt nur im Fach „texte“.
     halten()     → der Kern liest nach der laufenden Seite nicht weiter, solange eine Zeile offen ist (er schriebe sonst seinen alten Stand über den geänderten
                    Seitentext); die gelieferte Funktion gibt ihn frei, kurz danach liest er den Rest.
     seiteLesen(i)→ liest nur diese Seite mit dem Lesekern des Klons, Ergebnis nur ins Fach „texte“. */
(function () {
  "use strict";
  var W = window; if (W.WPPOcr) return;
  var gehalten = 0, uhr = 0, WEITER_NACH = 4000, LEER = 20, laeuft = false, roh = null;
  var S = function () { return W.__wfpdf && W.__wfpdf.S; }, DB = function () { return W.WFP.DB; };
  var r2 = function (v) { return Math.round(v * 100) / 100; }, abs = function (u) { return new URL(u, location.href).href; };
  var zeichen = function (l) { return (l || []).reduce(function (n, a) { return n + String(a[0] || "").trim().length; }, 0); };
  function kernLiest() { var e = document.getElementById("edOcr"); return !!e && !e.hidden; }
  function vomKern() { try { return /ocrWorkerHolen/.test(String(new Error().stack || "")); } catch { return false; } }
  var wartet = function () { return Promise.reject(new Error("Texterkennung wartet (Text ändern)")); };
  // Nur die Arbeitskraft des Kerns lässt sich anhalten; Prüfkern und Scanner lesen weiter.
  function anbinden(T) {
    if (!T || T.__faText || typeof T.createWorker !== "function") return T;
    var machen = T.createWorker; roh = function () { return machen.apply(T, arguments); };
    T.createWorker = function () {
      if (!vomKern()) return machen.apply(T, arguments);
      if (gehalten) return wartet();
      return Promise.resolve(machen.apply(T, arguments)).then(function (w) {
        var lesen = w.recognize.bind(w); w.recognize = function () { return gehalten ? wartet() : lesen.apply(null, arguments); }; return w;
      });
    };
    try { Object.defineProperty(T, "__faText", { value: true }); } catch { /* bleibt ungebunden */ }
    return T;
  }
  var d = Object.getOwnPropertyDescriptor(W, "Tesseract");
  if (d && d.get && d.set && d.configurable) { // der Lesekern hängt schon daran
    Object.defineProperty(W, "Tesseract", { configurable: true, enumerable: true, get: d.get, set: function (neu) { d.set.call(W, neu); anbinden(d.get.call(W)); } });
    anbinden(d.get.call(W));
  } else if (W.Tesseract) anbinden(W.Tesseract);
  else { var T0; Object.defineProperty(W, "Tesseract", { configurable: true, enumerable: true, get: function () { return T0; }, set: function (neu) { T0 = anbinden(neu); } }); }

  async function offen() {
    var s = S(), dok = s && s.doc, ed = document.getElementById("sc-ed"); if (!dok || !ed || !ed.classList.contains("on")) return null;
    var rec = await DB().get("texte", dok.id).catch(function () { return null; }); if (!rec || !Array.isArray(rec.seiten) || rec.seiten.length !== (dok.pages || []).length) return dok;
    var erk = new Set((rec.ocr && rec.ocr.erkannt) || []); return rec.seiten.some(function (l, i) { return zeichen(l) < LEER && !erk.has(i); }) ? dok : null;
  }
  async function weiterlesen() {
    if (laeuft) return; laeuft = true;
    try { var dok = await offen(); if (dok && !gehalten && !kernLiest() && !(W.WPPText && W.WPPText.an)) await W.WPPDocNeuOeffnen(dok.id); } catch (e) { console.warn("Texterkennung", e); } finally { laeuft = false; }
  }
  var angehalten = false;
  async function halten() {
    clearTimeout(uhr); gehalten++; var frei = false;
    for (var n = 0; n < 1200 && kernLiest(); n++) { angehalten = true; await new Promise(function (r) { setTimeout(r, 100); }); }
    return function () {
      if (frei) return; frei = true; gehalten--; clearTimeout(uhr);
      if (!gehalten && angehalten) uhr = setTimeout(function erneut() { if (gehalten) return; if (W.WPPText && W.WPPText.an) { uhr = setTimeout(erneut, WEITER_NACH); return; } angehalten = false; void weiterlesen(); }, WEITER_NACH);
    };
  }
  async function seiteLesen(i) {
    var s = S(), id = s.doc.id, n = s.doc.pages.length, pdf = null, w = null, frei = await halten();
    try {
      if (!s.doc || s.doc.id !== id) return null;
      if (!W.Tesseract) await new Promise(function (ok, nein) { var q = document.createElement("script"); q.src = "vendor/tesseract/tesseract.min.js"; q.onload = ok; q.onerror = function () { nein(new Error("Texterkennung lädt nicht")); }; document.head.appendChild(q); });
      if (!roh) anbinden(W.Tesseract);
      pdf = await W.pdfjsLib.getDocument({ data: s.bytes.slice(0) }).promise;
      // Maße wie im Kern (scanTextLesen)
      var p = await pdf.getPage(i + 1), v1 = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: Math.min(1800 / v1.width, 2600 / v1.height) }), c = document.createElement("canvas");
      c.width = Math.round(vp.width); c.height = Math.round(vp.height); var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: vp }).promise;
      w = await roh("deu", 1, { workerPath: abs("vendor/tesseract/worker.min.js"), corePath: abs("vendor/tesseract/"), langPath: abs("vendor/tesseract/lang"), gzip: false, cacheMethod: "none" });
      await w.setParameters({ user_defined_dpi: String(Math.round(72 * vp.scale)), debug_file: "/dev/null" });
      var r = await w.recognize(c, {}, { blocks: true, text: false }), liste = [], B = c.width, H = c.height;
      (r.data.blocks || []).forEach(function (b) { (b.paragraphs || []).forEach(function (a) { (a.lines || []).forEach(function (l) { (l.words || []).forEach(function (o) {
        var t = String(o.text || "").trim(); if (!t || (o.confidence != null && o.confidence < 30) || !/[\p{L}\p{N}]/u.test(t)) return; var q = o.bbox, e = [t, r2(q.x0 / B * 100), r2(q.y0 / H * 100), r2((q.x1 - q.x0) / B * 100), r2((q.y1 - q.y0) / H * 100)];
        if (o.schrift && Math.abs(o.schrift.winkel) >= 0.05) e.push([].concat.apply([], o.schrift.ecken.map(function (k) { return [r2(k[0] / B * 100), r2(k[1] / H * 100)]; })));
        liste.push(e); }); }); }); });
      c.width = c.height = 0;
      var da = await W.WPPDateiFolge(id, async function () {
        var dok = await DB().get("docs", id), rec = await DB().get("texte", id).catch(function () { return null; }); if (!dok || dok.pages.length !== n) return false; // gelöscht oder Seiten geändert
        if (!rec || !Array.isArray(rec.seiten) || rec.seiten.length !== n) { rec = { id: id, v: 1, seiten: [] }; for (var k = 0; k < n; k++) rec.seiten.push(await W.WPPDokument.seitenStuecke(pdf, k)); }
        var erk = new Set((rec.ocr && rec.ocr.erkannt) || []); if (erk.has(i)) return true; erk.add(i); var seiten = rec.seiten.slice(); seiten[i] = liste;
        await DB().put("texte", Object.assign({}, rec, { seiten: seiten, ocr: Object.assign({}, rec.ocr, { erkannt: Array.from(erk), am: new Date().toISOString() }) }));
        var su = W.__wfpdf.suche; if (su && su.TEXTE) su.TEXTE.delete(id); return true;
      });
      return da ? liste.length : null;
    } finally { if (w) try { await w.terminate(); } catch { /* schon weg */ } if (pdf) try { pdf.destroy(); } catch { /* schon weg */ } frei(); }
  }
  /* Wer ein Dokument löscht, löscht auch die Fassung vor der ersten Textänderung („‹id›~vorText“); der Kern kennt sie nicht. */
  function loeschenMit(db) {
    if (!db || !db.del || db.del.__faText) return; var del = db.del;
    db.del = function (fach, id) { var r = del.apply(db, arguments); if (fach === "files" && id && String(id).indexOf("~") < 0) Promise.resolve(r).then(function () { return del.call(db, "files", id + "~vorText"); }).catch(function () {}); return r; };
    db.del.__faText = true;
  }
  W.WPPOcr = { an: function () { return true; }, setzen: function () {}, halten: halten, seiteLesen: seiteLesen, kernLiest: kernLiest, loeschenMit: loeschenMit,
    ohneTextschicht: async function () { return { grund: "keine" }; } };
})();
