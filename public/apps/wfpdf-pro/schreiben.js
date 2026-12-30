/* Ausschnitt aus Workflow PDF Pro native/native-ocr.js, wortgleich (tools/wfpdf-pro-nachziehen.mjs) — nie von Hand ändern. */
(function () {
  'use strict';
  /* Datei ersetzen und den Seitentext in derselben Folge neu setzen, ohne dass das Fach „texte“ zwischendurch fehlt.
     DB.putFile (Kern, auch der Tresor) löscht „texte“ und die Vektoren, damit kein veralteter Text bleibt; wer den neuen Text schon hat,
     schreibt ihn hier gleich darüber: erst die Datei, dann den Text (überschreiben, nie löschen), dann die Vektoren weg (die Bedeutungssuche
     ordnet neu ein). Ohne Text (rec = null) bleibt es beim Weg des Kerns. Gegenprobe-Schalter window.__dateiAltLoeschen = alter Weg. */
  async function dateiMitText(DB, id, bytes, rec) {
    if (DB.dateiMitText && !window.__dateiAltLoeschen) return DB.dateiMitText(id, bytes, rec);   // Tresor: ein Zug, gesammelt und verschlüsselt zwischengelegt (vault-db.js)
    if (!rec || window.__dateiAltLoeschen) { await DB.putFile(id, bytes); if (rec) await DB.put('texte', rec); return; }
    await DB.put('files', { id: id, bytes: bytes });
    await DB.put('texte', rec);
    if (typeof DB.vektorenWeg === 'function') await DB.vektorenWeg(id);
  }
  window.WPPDateiMitText = dateiMitText;
  /* Je Dokument schreibt immer nur einer die Datei (Textschicht, Markieren, Seiten): Lesen, Rechnen und Ablegen laufen nacheinander.
     Sonst legte der langsamere eine Datei ab, die auf dem alten Stand beruht, und die Arbeit des anderen wäre weg. */
  var folgen = new Map();
  /* Dokument-Datensatz ändern, nur die eigenen Angaben (Kern 1.2.5, DB.aendern): Lesen, Ändern und Schreiben in einem Zug. Wer den ganzen
     Datensatz schriebe, nähme zurück, was inzwischen ein anderer gespeichert hat (Name, Ordner, Feldwert). fn(x) setzt nur Eigenes, mit
     eigenen Kopien (JSON), und läuft auch auf den Objekten im Speicher (offenes Dokument, Eintrag der Liste), sonst überschriebe deren
     nächstes Speichern es wieder. Ergebnis: der Datensatz, null = Dokument inzwischen gelöscht (wird nicht wieder angelegt). */
  window.WPPDocAendern = async function (id, fn) {
    var S = window.__wfpdf && window.__wfpdf.S, eintrag = function () { return ((S && S.docs) || []).find(function (x) { return x.id === id; }); };
    if (S && S.doc && S.doc.id === id) fn(S.doc);
    var e = eintrag(); if (e && e !== S.doc) fn(e);
    var r = await window.WFP.dbAendern(window.WFP.DB, 'docs', id, function (x) { fn(x); });
    var e2 = eintrag(); if (r && e2 && e2 !== e && e2 !== S.doc) fn(e2);   // die Liste wurde inzwischen neu geladen
    return r;
  };
  /* Dokumente ohne Felder oder Seitenangaben gelten seit Kern 1.2.20 als heil. Der Kern trägt die Seiten nach dem Laden der Bibliothek nach, eins nach dem anderen; die Hülle liest
     Datensätze auch direkt, nach dem Schließen oder ungeöffnet – ohne Seitenangaben bekäme ein Scan keine Textschicht, und beim Anhängen fielen die alten Seiten
     weg. Darum kommt das Fehlende einmal in den Datensatz selbst: die Seiten aus der PDF, sonst wird nichts geändert, auch das Datum nicht. */
  var luecke = function (x) { return !!x && !WFP.Stand.schaden(x) && (!x.fields || !x.pages || !x.pages.length); }, lueckeLauf = new Map();
  window.WPPLuecken = function (id) {
    if (!id || window.__lueckenBleiben) return Promise.resolve(); if (lueckeLauf.has(id)) return lueckeLauf.get(id);
    var p = (async function () {
      var DB = window.WFP.DB, S = window.__wfpdf.S, d = await DB.get('docs', id); if (!luecke(d)) return;
      var seiten = S.doc && S.doc.id === id ? S.doc.pages : null, pdf = null;
      if (!(d.pages && d.pages.length) && !(seiten && seiten.length)) try {
        var b = await DB.getFile(id); if (!b) return; pdf = await window.pdfjsLib.getDocument({ data: b.slice(0) }).promise; seiten = [];
        for (var n = 1; n <= pdf.numPages; n++) { var s = await pdf.getPage(n), vp = s.getViewport({ scale: 1 }); seiten.push({ w: vp.width, h: vp.height, t: vp.transform.slice(), rot: s.rotate || 0 }); }
      } finally { if (pdf) try { pdf.destroy(); } catch (_) {} }
      var fuellen = function (x) { if (!luecke(x)) return false; if (!x.fields) x.fields = []; if (!x.pages || !x.pages.length) x.pages = JSON.parse(JSON.stringify(seiten || [])); };
      await window.WFP.dbAendern(DB, 'docs', id, fuellen); (S.docs || []).forEach(function (x) { if (x.id === id) fuellen(x); });
    })().catch(function (e) { console.warn('Seitenangaben ergänzen', e); }).finally(function () { lueckeLauf.delete(id); });
    lueckeLauf.set(id, p); return p;
  };
  // Für die ganze Bibliothek macht das der Kern selbst (seitenNachtragen nach dem Laden); hier nur für das eine Dokument, mit dem die Hülle gerade arbeitet.
  function feldEl(fid) { return Array.from(document.querySelectorAll('#seiten .feld')).filter(function (el) { return el.dataset.id === String(fid); }).map(function (el) { return el.querySelector('input,textarea'); })[0] || null; }
  /* Brücke beim Weitertippen (dritte Abnahme HS-WPP, 22.12.2026: „Mara Testfeld“ → „Mara Testfd“). Entstehen die Seiten neu, verschwindet das
     Eingabefeld für 60–230 ms, und echte Tasten gingen ins Leere. Darum übernimmt VOR dem Umbau ein unsichtbares Feld an derselben Stelle Wert,
     Schreibstelle und Fokus (die Tastatur bleibt offen); danach gehen Wert und Schreibstelle ins neue Feld, der Kern speichert über dessen
     input-Ereignis.
     Vor dem Umbau aufrufen, die gelieferte Funktion danach (auch nach Fehlern). Verschachtelt = dieselbe Brücke, das äußerste Ende zählt.
     • Tippt der Nutzer währenddessen in ein anderes Feld (oder Tab), wandert die Brücke mit; tippt er woanders hin, wird nur noch gespeichert.
     • Dokument inzwischen gewechselt oder zu: der Text geht in den Datensatz SEINES Dokuments.
     • Zusammensetzende Eingabe (Wortvorschläge): Text sofort übertragen, der Fokus erst nach compositionend oder 1,5 s Ruhe. */
  var bruecke = null, FELDER = '#seiten .feld input, #seiten .feld textarea';
  var istFeld = function (el) { return !!el && !!el.closest && !!el.closest('#seiten .feld') && 'value' in el; };
  var stelleVon = function (el) { try { return el.selectionStart == null ? null : [el.selectionStart, el.selectionEnd]; } catch (_) { return null; } };
  var stelleSetzen = function (el, st) { if (st) try { el.setSelectionRange(st[0], st[1]); } catch (_) {} };
  function brueckeAuf(id) {
    var B = { id: id, n: 1, el: null, fid: null, alt: null, werte: {}, komp: false, uhr: 0, nachlauf: false };
    var S = window.__wfpdf.S;
    B.merken = function () { if (!B.el || !B.fid) return; B.werte[B.fid].jetzt = B.el.value; if (!B.nachlauf && B.alt && B.alt.isConnected) B.alt.value = B.el.value; };
    B.auf = function (feld) { // Brücke für dieses Feld (neu oder gewandert)
      B.merken(); var fid = feld.closest('.feld').dataset.id, st = stelleVon(feld), w = B.werte[fid] = B.werte[fid] || { start: feld.value, jetzt: feld.value }, r = feld.getBoundingClientRect();
      B.fid = fid; B.alt = feld;
      var el = document.createElement(feld.tagName === 'TEXTAREA' ? 'textarea' : 'input'); if (feld.type && el.tagName === 'INPUT') el.type = feld.type;
      ['inputmode', 'enterkeyhint', 'autocapitalize', 'autocomplete', 'autocorrect', 'spellcheck', 'lang', 'dir', 'aria-label'].forEach(function (a) { if (feld.hasAttribute(a)) el.setAttribute(a, feld.getAttribute(a)); });
      el.className = 'wpp-bruecke'; el.tabIndex = -1; el.dataset.keinUe = '';
      el.style.cssText = 'position:fixed;margin:0;padding:0;border:0;opacity:0;pointer-events:none;z-index:-1;font-size:16px;left:' + Math.max(0, Math.min(innerWidth - 40, r.left)) + 'px;top:' + Math.max(0, Math.min(innerHeight - 30, r.top)) + 'px;width:' + Math.max(40, Math.min(innerWidth, r.width)) + 'px;height:' + Math.max(16, Math.min(200, r.height)) + 'px';
      el.value = w.jetzt; var weg = B.el; B.el = el; B.komp = false; document.body.appendChild(el); el.focus({ preventScroll: true }); stelleSetzen(el, st); if (weg) weg.remove();
      // schreibt inzwischen jemand anders ins alte Feld (Diktat, Copilot), gilt dessen Stand
      feld.addEventListener('input', function () { if (bruecke === B && B.alt === feld && B.el === el && feld.value !== el.value) { el.value = feld.value; B.merken(); } });
      el.addEventListener('compositionstart', function () { B.komp = true; });
      el.addEventListener('compositionend', function () { B.komp = false; if (B.nachlauf) setTimeout(B.schluss, 0); });
      el.addEventListener('input', function () { B.merken(); if (B.nachlauf) { B.uebertragen(); B.ruhe(); } });
      el.addEventListener('keydown', function (e) { if (e.key !== 'Tab' || e.ctrlKey || e.altKey) return; var l = Array.from(document.querySelectorAll(FELDER)), k = l.findIndex(function (x) { return x.closest('.feld').dataset.id === B.fid; }), z = l[k + (e.shiftKey ? -1 : 1)]; if (k >= 0 && z) { e.preventDefault(); z.focus(); } });
    };
    // Ein Feld, das in dieser Zeit angetippt wird, verschwindet ebenso: die Brücke wandert dorthin (nach dem Tipp, dann steht die Schreibstelle)
    B.fokus = function (e) { var f = e.target; if (istFeld(f) && f !== B.alt && !B.nachlauf) setTimeout(function () { if (bruecke === B && !B.nachlauf && document.activeElement === f) B.auf(f); }, 0); };
    B.ruhe = function () { clearTimeout(B.uhr); B.uhr = setTimeout(B.schluss, 1500); };
    B.uebertragen = function () {
      var offen = !!S.doc && S.doc.id === id && document.getElementById('sc-ed').classList.contains('on'), rest = [];
      Object.keys(B.werte).forEach(function (fid) {
        var w = B.werte[fid]; if (w.jetzt === w.start) return; var i = offen ? feldEl(fid) : null;
        if (!i) { rest.push([fid, w.jetzt]); w.start = w.jetzt; return; }
        w.start = w.jetzt; i.value = w.jetzt; i.dispatchEvent(new Event('input', { bubbles: true }));
      });
      if (rest.length) window.WPPDocAendern(id, function (x) { rest.forEach(function (p) { var f = (x.fields || []).find(function (y) { return String(y.id) === p[0]; }); if (f) f.value = p[1]; }); x.updatedAt = new Date().toISOString(); }).catch(function (e) { console.error(e); });
    };
    B.schluss = function () {
      if (bruecke !== B) return; clearTimeout(B.uhr); bruecke = null; document.removeEventListener('focusin', B.fokus, true); B.merken();
      var da = B.el ? document.activeElement === B.el : document.activeElement === document.body || !document.activeElement, st = B.el ? stelleVon(B.el) : B.alt && stelleVon(B.alt); B.uebertragen();
      var i = da && B.fid && S.doc && S.doc.id === id && document.getElementById('sc-ed').classList.contains('on') ? feldEl(B.fid) : null;
      if (i) { i.focus({ preventScroll: true }); stelleSetzen(i, st); }
      if (B.el) B.el.remove();
    };
    document.addEventListener('focusin', B.fokus, true);
    if (istFeld(document.activeElement)) B.auf(document.activeElement);
    return B;
  }
  /* Wache für jedes Zeichnen in einem Zug (Zoom, Drehen des Geräts, der zweite Schritt des Kerns unter 50 %): verschwindet das Feld, in dem
     getippt wird, bekommt sein Nachfolger Fokus und Schreibstelle, noch bevor die nächste Taste ankommt. */
  var zuletzt = null;
  document.addEventListener('focusin', function (e) { zuletzt = istFeld(e.target) ? { el: e.target, fid: e.target.closest('.feld').dataset.id, id: window.__wfpdf.S.doc && window.__wfpdf.S.doc.id } : null; }, true);
  document.addEventListener('focusout', function (e) { setTimeout(function () { if (zuletzt && zuletzt.el === e.target && e.target.isConnected && document.activeElement !== e.target) zuletzt = null; }, 0); }, true);
  function wacheStellen() {
    var box = document.getElementById('seiten'); if (!box) return;
    new MutationObserver(function () {
      var z = zuletzt; if (!z || z.el.isConnected || bruecke || window.__ohneWache) return; var S = window.__wfpdf.S;
      if (!S.doc || S.doc.id !== z.id || (document.activeElement && document.activeElement !== document.body)) { zuletzt = null; return; }
      var i = feldEl(z.fid), st = stelleVon(z.el); if (i) { i.focus({ preventScroll: true }); stelleSetzen(i, st); } else zuletzt = null;
    }).observe(box, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wacheStellen); else wacheStellen();
  window.WPPCursorMerken = function (id) {
    var S = window.__wfpdf.S; if (!S.doc || S.doc.id !== id || window.__ohneBruecke) return function () {}; // __ohneBruecke: nur Gegenprobe, die GANZE Brücke (auch ihr Schluss setzt den Fokus zurück)
    if (bruecke && bruecke.id !== id) bruecke.schluss();
    if (bruecke) { bruecke.n++; bruecke.nachlauf = false; clearTimeout(bruecke.uhr); } else bruecke = brueckeAuf(id);
    var B = bruecke, zu = false;
    return function () { if (zu) return; zu = true; if (--B.n > 0 || bruecke !== B) return; if (B.komp && document.activeElement === B.el) { B.nachlauf = true; B.merken(); B.uebertragen(); B.ruhe(); } else B.schluss(); };
  };
  /* Dasselbe Dokument an derselben Stelle neu öffnen, ohne Eintrag im Verlauf. Wer dabei weitertippt, schreibt noch in das alte Objekt: was
     zwischen dem Lesen und dem Neuzeichnen dazukam (die letzten Zeichen), wird nachgetragen (Befund Abnahme 21.12.2026: „Mara Te“ → „Mara“). */
  window.WPPDocNeuOeffnen = async function (id) {
    var w = window.__wfpdf, S = w.S, alt = S.doc && S.doc.id === id ? S.doc : null, push = history.pushState;
    if (location.hash === '#dok') history.pushState = function (s, t, u) { return history.replaceState(s, t, u); };
    var cursor = window.WPPCursorMerken(id);
    // Der Dokumentname im Kopf ebenso: der Kern setzt beim Zeichnen den gelesenen Namen ein, die letzten Zeichen kämen weg
    var nameEl = document.getElementById('edName'), getippt = null, nameStelle = null, nameTippt = function () { getippt = nameEl.value; nameStelle = stelleVon(nameEl); }; if (nameEl) nameEl.addEventListener('input', nameTippt);
    try {
    try { await w.oeffneDok(id, null, { auffrischen: true }); } finally { history.pushState = push; if (nameEl) nameEl.removeEventListener('input', nameTippt); }
    var neu = S.doc; if (!alt || !neu || neu === alt || neu.id !== id || window.__nichtNachtragen) return;
    var spaet = [], name = getippt != null && (getippt.trim() || 'Dokument') !== neu.name;
    if (name) { var ns = stelleVon(nameEl), imNamen = document.activeElement === nameEl; nameEl.value = getippt; if (imNamen) stelleSetzen(nameEl, nameStelle || ns); } // sofort, vor der nächsten Taste
    (alt.fields || []).forEach(function (f) { var n = (neu.fields || []).find(function (y) { return y.id === f.id; }); if (n && n.value !== f.value) spaet.push([n.id, f.value]); });
    if (!spaet.length && !name) return;
    await window.WPPDocAendern(id, function (x) { if (name) x.name = nameEl.value.trim() || 'Dokument'; spaet.forEach(function (p) { var n = (x.fields || []).find(function (y) { return y.id === p[0]; }); if (n) n.value = p[1]; }); });
    spaet.forEach(function (p) { var i = feldEl(p[0]); if (i && typeof p[1] === 'string') i.value = p[1]; });
    } finally { cursor(); }
  };
  window.WPPDateiFolge = function (id, tun) {
    if (window.__dateiOhneFolge) return Promise.resolve().then(tun);
    var p = (folgen.get(id) || Promise.resolve()).then(tun), q = p.catch(function () {});
    folgen.set(id, q); q.then(function () { if (folgen.get(id) === q) folgen.delete(id); });
    return p;
  };

})();
