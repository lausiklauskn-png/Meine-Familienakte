/* Familienakte: Brücke für die E-Mail-Technik von Private Brain Pro (Klaus 30.11.2026). Läuft als erstes Skript der Mail-Seite.
   - Die Akte bleibt der einzige Speicher: kein Katalog, keine Suche, kein Speicherort von Private Brain Pro. Was Private Brain sonst
     in seinen Katalog legt, geht hier ins Leere; „An Familienakte“ legt Mail und Anhänge in den Eingang der Akte (Nachricht an das
     Fenster darüber, nur gleiche Adresse; seit 07.12.2026 je Anhang einzeln über assets/akte.js, „akte-ablegen“).
   - Capacitor 8 nimmt Aufrufe nur aus dem Hauptfenster an: im Rahmen nimmt die Seite die Brücke des Hauptfensters (wie die Private Akte).
   - Entwurf aus der Akte (01.12.2026, „Direkt mit Claude“ K3): die Akte schickt An, Betreff und Text; die Brücke öffnet das
     Schreibfenster und trägt sie ein. Gesendet wird nie von hier, nur mit dem eigenen Tipp auf „Senden“.
   - Anlage zum Entwurf, Haken an Mails, Liste neu laden (01.12.2026, Werkzeugliste): die Akte schickt, was zu tun ist; die Brücke
     bedient nur das, was die Person auch selbst antippen könnte (Datei wählen, Haken setzen, „Aktualisieren“). Sie löscht, verschiebt
     und sendet nichts.
   Die Dateien von Private Brain Pro bleiben unverändert; hier wird nur gestellt, was sonst dessen Hauptseite stellt. */
(() => {
  'use strict';
  const oben = window.top !== window ? window.top : null;
  try {
    const cap = oben && oben.location.origin === location.origin ? oben.Capacitor : null;
    if (cap && cap.Plugins && cap.Plugins.ProMail) Object.defineProperty(window, 'Capacitor', { value: cap, writable: false, configurable: false });
  } catch { /* fremdes Fenster */ }

  // Rückweg „Mail öffnen ›“ (Klaus 14.12.2026, Termine › „Erkannt – bitte bestätigen“: „blinkt kurz auf und schließt sich wieder“).
  // Die Seite von Private Brain öffnet die Mail selbst (assets/akte.js, `#pb-mail=…`). Hier nur der Wächter: geht die geöffnete Mail
  // ohne Zutun der Person wieder zu (der Start des Postfachs zeichnet darüber), wird sie EINMAL wieder geöffnet; bleibt sie nicht
  // offen oder liegt sie nicht mehr im Postfach, erfährt es die Akte (Nachricht „fa-pbmail-rueckweg“) und sagt den Grund.
  // Die Angabe wird gelesen, bevor akte.js die Adresse auf „#mail“ zurücksetzt.
  (() => {
    const m = /#pb-mail=([^&]+)/.exec(location.hash || '');
    if (!m || !oben || window.__faRueckwegWaechterAus) return;
    let ref; try { ref = JSON.parse(decodeURIComponent(m[1])); } catch { return; }
    if (!ref || typeof ref !== 'object') return;
    const melden = (stand) => { try { oben.postMessage({ typ: 'fa-pbmail-rueckweg', stand }, location.origin); } catch { /* Fenster weg */ } };
    let beruehrt = false, war = false, seit = 0, neu = 0;
    const start = Date.now();
    for (const n of ['pointerdown', 'keydown']) addEventListener(n, (e) => { if (e.isTrusted !== false) beruehrt = true; }, true);
    const takt = setInterval(async () => {
      const ende = (stand) => { clearInterval(takt); if (stand) melden(stand); };
      if (beruehrt || Date.now() - start > 60000) return ende('');
      if (document.querySelector('.pb-akte-rueckweg')) return ende('fehlt');
      const offen = document.querySelector('.mail-app.live-mail')?.dataset.view === 'reader';
      if (offen) { if (!war) { war = true; seit = Date.now(); melden('offen'); } else if (Date.now() - seit > 10000) ende(''); return; }
      if (!war) return; // noch nicht geöffnet: akte.js wartet auf das Postfach
      if (neu >= 1) return ende('zu');
      neu++; war = false;
      let ok = false;
      try { ok = !!(ref.a && Number.isSafeInteger(ref.u) && await window.PBLiveMail?.openRemote?.({ account: ref.a, folder: ref.f, validity: ref.v, uid: ref.u, messageId: ref.m })); } catch { ok = false; }
      if (!ok) ende('zu');
    }, 300);
  })();

  // 2.28.147: Beide KI-Wege des Postfachs („KI beim Schreiben“, „Was die KI sieht“) verdecken über Modul 25. Die Akte liest mit ihrer eigenen, neueren Maske mit
  // (window.faMaskeNamen, app/postfach.tsx) und nennt die Namen, die dort fehlen, etwa aus einer Klassenliste. Ohne die Akte darüber wird nichts verdeckt
  // ausgegeben, also geht auch nichts hinaus.
  if (!window.__faMaskeNamenAus) {
    let modul;
    Object.defineProperty(window, 'SbkimPseudonym', { configurable: true, enumerable: true, get: () => modul, set: (p) => {
      if (!p || typeof p.pseudonymize !== 'function') { modul = p; return; }
      modul = Object.assign(Object.create(Object.getPrototypeOf(p)), p, { pseudonymize(text, wahl) {
        const namen = oben && typeof oben.faMaskeNamen === 'function' ? oben.faMaskeNamen(String(text || '')) : null;
        if (!namen) throw new Error('Die Angaben ließen sich nicht sicher verdecken.');
        return p.pseudonymize(text, { ...(wahl || {}), values: [...((wahl && wahl.values) || []), ...namen] });
      } });
    } });
  }

  // Was die Hauptseite von Private Brain sonst stellt – hier ohne Speicher.
  window.CATALOG = [];
  window.idbPut = async () => {};
  window.rebuildIndex = () => {};
  window.refreshAll = () => {};
  window.sha256 = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('');

  // Arbeitsbereich von Private Brain (Explorer, Katalog) gibt es hier nicht; nur so viel, dass Anordnung und Postfach laufen.
  window.PBWorkspace = { explorerState: () => ({}), restoreExplorer() {}, explorerSections: () => [], explorerSection: () => ({ key: 'all', label: '' }),
    navigate() {}, prepareImport: async () => false, storeItem: async () => null };

  // An die Akte geben: Mail als .eml in den Eingang (die Akte liest, schlägt vor, legt ab).
  const b64Bytes = (s) => { const t = atob(s || ''); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  let n = 0;
  const anAkte = (name, bytes) => new Promise((ok) => {
    if (!oben) { ok(false); return; }
    const id = 'pbm' + (++n) + Date.now().toString(36);
    const fertig = (e) => { if (e.origin === location.origin && e.data?.typ === 'fa-pbmail-angenommen' && e.data.id === id) { removeEventListener('message', fertig); ok(e.data.ok !== false); } };
    addEventListener('message', fertig);
    oben.postMessage({ typ: 'fa-pbmail-eingang', id, name, bytes }, location.origin);
    setTimeout(() => { removeEventListener('message', fertig); ok(false); }, 30000);
  });
  const verbund = {
    familienakteTresor: async () => ({ vorhanden: true, offen: true }),
    familienakteOeffnen: async () => true,
    mailAnFamilienakte: async (_at, meta) => {
      try { if (meta?.pruefen) await meta.pruefen(); } catch { /* Befund steht im Eingang */ }
      // In der App liefert die Liste/Leseansicht den Rohtext nicht mit: dann die Mail beim Gerät holen (wie Private Brain Pro).
      let b64 = typeof meta?.sourceBase64 === 'string' ? meta.sourceBase64 : '';
      if (!b64) { try { b64 = (await window.PBMailDevice?.original?.(_at))?.sourceBase64 || ''; } catch { b64 = ''; } }
      const bytes = b64Bytes(b64);
      if (!bytes.length) return { ergebnis: 'fehler', grund: 'laden' };
      return (await anAkte(meta?.name || 'E-Mail.eml', bytes)) ? { ergebnis: 'uebergeben', begleit: 'ja' } : { ergebnis: 'fehler', grund: 'fehler' };
    },
  };
  Object.defineProperty(window, 'PBProVerbund', { get: () => verbund, set: () => {}, configurable: false });
  window.FamilienakteMail = { anAkte };

  // Entwurf aus der Akte: warten, bis das Postfach steht, „Verfassen“ öffnen, Felder füllen (als wäre getippt worden).
  addEventListener('message', (e) => {
    if (!oben || e.origin !== location.origin || e.source !== oben || e.data?.typ !== 'fa-pbmail-entwurf') return;
    const kurz = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
    const werte = { to: kurz(e.data.an, 400).replace(/[\r\n]/g, ' '), subject: kurz(e.data.betreff, 200).replace(/[\r\n]/g, ' '), text: kurz(e.data.text, 8000) };
    const melden = (ok, hinweis) => oben.postMessage({ typ: 'fa-pbmail-entwurf-offen', ok, hinweis: hinweis || '' }, location.origin);
    let warten = 0, keinKonto = 0, kontoGemeldet = false, zurueckGeklickt = 0;
    const oeffnen = () => {
      const knopf = [...document.querySelectorAll('[data-live-text="compose"]')].find((b) => !b.disabled && b.getClientRects().length)
        // Handyformat: dort ersetzt der runde Knopf unten rechts („Neue Mail“) den Verfassen-Knopf der Kopfzeile.
        || [...document.querySelectorAll('.mail-fab[data-mail-fab="compose"]')].find((b) => !b.disabled && b.getClientRects().length);
      // Plan 02.12.2026 P6: „Verfassen“ steht erst da, wenn das Postfach seine Konten geladen hat (mehrere Konten, langsames Netz:
      // deutlich über 20 s). Bis 90 s warten, nach 2 s „lädt“ melden; ohne gespeichertes Konto (Anmeldeseite sichtbar) ehrlich sagen.
      if (!knopf) {
        const live = document.querySelector('.mail-app.live-mail'), anmelden = document.querySelector('.live-connect, [data-live-text="connect"]');
        // Geräte-Test 07.12.2026 (Handy): „Noch kein Postfach eingerichtet“ stand da, obwohl Konten verbunden waren – die Anmeldeseite ist
        // auch kurz sichtbar, solange die Konten laden. Darum erst nach 15 s ununterbrochen Anmeldeseite ohne Konto melden, und das Warten
        // geht weiter: erscheint „Verfassen“ doch noch, wird der Entwurf eingetragen und der Hinweis ersetzt.
        const ohneKonto = warten > 12 && live && live.hidden && anmelden && anmelden.getClientRects().length && !document.querySelector('select[aria-label="Mailkonto"]');
        // Schreibfenster schon offen (Verfassen-Knopf ist dann ausgeblendet): leer → Entwurf dort eintragen; sonst nichts überschreiben.
        const offen = document.getElementById('pb-live-to');
        if (offen && offen.getClientRects().length) {
          if (!offen.value && !document.getElementById('pb-live-subject')?.value && !document.getElementById('pb-live-text')?.value) { fuellenSpaeter(); return; }
          melden(false, 'besetzt'); return;
        }
        // Handyformat (Postfach in Ebenen): steht das Postfach auf der Mail-Ebene, ist „Verfassen“ nicht zu sehen – einen Schritt zurück auf die Liste.
        const app = document.querySelector('.mail-app.live-mail');
        if (app && app.dataset.ebene === 'mail' && warten > 0 && warten % 8 === 0 && zurueckGeklickt < 3) { const z = app.querySelector('.mail-ebene-zurueck'); if (z) { zurueckGeklickt++; z.click(); } }
        keinKonto = ohneKonto ? keinKonto + 1 : 0;
        if (keinKonto > 60 && !kontoGemeldet) { kontoGemeldet = true; melden(false, 'kein-konto'); }
        if (warten === 8 && !kontoGemeldet) oben.postMessage({ typ: 'fa-pbmail-entwurf-offen', ok: true, hinweis: 'laedt' }, location.origin);
        if (++warten > 360) { if (!kontoGemeldet) melden(false); } else setTimeout(oeffnen, 250); return; }
      knopf.click();
      fuellenStart();
    };
    const fuellenSpaeter = () => fuellenStart();
    const fuellenStart = () => {
      let n = 0;
      const fuellen = () => {
        const felder = { to: document.getElementById('pb-live-to'), subject: document.getElementById('pb-live-subject'), text: document.getElementById('pb-live-text') };
        // Geräte-Test 07.12.2026: „Das Schreibfenster ließ sich nicht öffnen“ nach nur 4 s – auf dem Handy öffnet „Verfassen“ langsamer (Konten
        // laden, Fenster baut sich auf). Jetzt 30 s; erst danach gilt es als echter Fehlschlag.
        if (!felder.to || !felder.subject || !felder.text) { if (++n > 300) melden(false); else setTimeout(fuellen, 100); return; }
        for (const k of ['to', 'subject', 'text']) { felder[k].value = werte[k]; felder[k].dispatchEvent(new Event('input', { bubbles: true })); }
        // Anlage: als hätte die Person die Datei gewählt (das Postfach prüft Größe und Inhalt wie bei jeder Anlage).
        const a = e.data.anlage;
        if (a && a.bytes instanceof Uint8Array && a.bytes.length && typeof a.name === 'string') {
          const wahl = document.querySelector('.mail-reader input[type="file"]');
          if (!wahl) { melden(true, 'ohne-anlage'); return; }
          try {
            const dt = new DataTransfer();
            dt.items.add(new File([a.bytes], a.name.replace(/[\\/:*?"<>|]/g, '_').slice(0, 120), { type: typeof a.typ === 'string' ? a.typ : 'application/octet-stream' }));
            wahl.files = dt.files; wahl.dispatchEvent(new Event('change', { bubbles: true }));
          } catch { melden(true, 'ohne-anlage'); return; }
        }
        melden(true);
      };
      fuellen();
    };
    oeffnen();
  });

  // Haken an Mails der gezeigten Liste setzen oder wegnehmen (Vorschlag „zum Löschen markieren“). Gezählt wird, was wirklich
  // einen Haken bekam: eine Mail, die nicht in der Liste steht, bleibt unberührt. Gelöscht wird hier nie – den Mülleimer tippt die Person.
  const kontoJetzt = () => { const w = document.querySelector('select[aria-label="Mailkonto"]'); return w ? w.value : ''; };
  const haken = (mails, an) => {
    let gesetzt = 0;
    for (const m of mails) {
      if (!m || !Number.isSafeInteger(m.uid)) continue;
      for (const knopf of document.querySelectorAll('.live-mail .mail-list [data-live-uid="' + m.uid + '"]')) {
        const zeile = knopf.closest('.mail-item'), kasten = zeile && zeile.querySelector('input[type="checkbox"]');
        if (!kasten || kasten.disabled) continue;
        // Dieselbe Nummer gibt es in jedem Ordner und Konto: Konto und Betreff müssen passen.
        const konto = knopf.dataset.liveAccount || kontoJetzt();
        const betreff = (knopf.querySelector('.mail-subject')?.textContent || '').replace(/^★ /, '').trim();
        if (konto !== m.konto || (typeof m.betreff === 'string' && m.betreff.trim() && betreff !== m.betreff.trim())) continue;
        if (kasten.checked !== an) { kasten.checked = an; kasten.dispatchEvent(new Event('change', { bubbles: true })); }
        gesetzt++; break;
      }
    }
    return gesetzt;
  };
  addEventListener('message', (e) => {
    if (!oben || e.origin !== location.origin || e.source !== oben) return;
    if (e.data?.typ === 'fa-pbmail-markieren' && Array.isArray(e.data.mails)) {
      const mails = e.data.mails.slice(0, 20), gesetzt = haken(mails, e.data.an !== false);
      oben.postMessage({ typ: 'fa-pbmail-markiert', id: e.data.id, gesetzt, fehlt: mails.length - gesetzt }, location.origin);
    }
    if (e.data?.typ === 'fa-pbmail-neu') {
      const knopf = [...document.querySelectorAll('[data-live-text="refresh"]')].find((b) => !b.disabled);
      if (knopf) knopf.click();
    }
  });

  // Der Knopf heißt wie in Private Brain „An Familienakte“ (07.12.2026, Arbeitstisch): assets/akte.js öffnet das Fenster mit den
  // Anhängen einzeln und übergibt per „akte-ablegen“ an die Akte darüber (app/postfach.tsx). Meldet sich die Akte nicht
  // („akte-hallo“ bleibt aus), gilt weiter der Weg oben: die Mail als .eml in den Eingang.

  // Papierkorb von Private Brain (Private Brain Pro 1.0.75, Klaus 09.12.2026; Vertrag dort docs/MAIL-AUFBEWAHRUNG.md). Private Brain zeigt
  // ihn in seinem Explorer – den gibt es hier nicht. Darum steht er unter „Weitere Aktionen“: Wiederherstellen einzeln oder alle,
  // „Endgültig entfernen“, „Papierkorb leeren“ (eine Rückfrage), dazu die Wahl der Tage mit ⓘ (aus native-mail-aufbewahrung.js).
  // Hier gibt es keinen Katalog über die Sitzung hinaus (oben: CATALOG ohne Speicher) – der Papierkorb zeigt, was seit dem Öffnen
  // des Postfachs hineinkam (im Postfach gelöscht oder als Newsletter abgelaufen). Wiederherstellen holt einen abgelaufenen Newsletter
  // beim Anbieter an seinen alten Ort zurück und gibt ihm den Stern (Stern = immer behalten).
  const KT = {
    menue: 'Papierkorb von Private Brain ({n})', titel: 'Papierkorb von Private Brain', zu: 'Schließen', leer: 'Der Papierkorb ist leer.',
    alle: 'Alle wiederherstellen ({n})', leeren: 'Papierkorb leeren ({n})', zurueck: 'Wiederherstellen', weg: 'Endgültig entfernen',
    frage: 'Den Papierkorb leeren? {n} Mails sind danach endgültig weg.', geleert: 'Papierkorb geleert.', alleZurueck: 'Alle wiederhergestellt.',
    einsZurueck: 'Wiederhergestellt.', anbieter: 'Wiederhergestellt – auch beim Anbieter zurückgeholt.', entfernt: 'Endgültig entfernt.',
    newsletter: 'Newsletter abgelaufen', postfach: 'im Postfach gelöscht', ohne: '(ohne Betreff)',
  };
  const kt = (k, n) => KT[k].replace('{n}', String(n ?? ''));
  const A = () => window.PBMailAufbewahrung;
  const korb = () => (Array.isArray(window.CATALOG) ? window.CATALOG : []).filter((r) => r && r.mail && r.papierkorb);
  const tag = (name, cls, text) => { const n = document.createElement(name); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  let fenster = null, meldung = '';
  function korbZeichnen() {
    if (!fenster) return;
    const liste = korb().sort((a, b) => (b.papierkorb || 0) - (a.papierkorb || 0));
    const innen = fenster.querySelector('.fa-korb-innen');
    innen.querySelectorAll(':scope > :not(.fa-korb-kopf)').forEach((n) => n.remove());
    const leiste = tag('div', 'fa-korb-leiste');
    if (liste.length) {
      const alle = tag('button', 'mail-button', kt('alle', liste.length)); alle.type = 'button'; alle.dataset.faKorbAlle = 'zurueck';
      alle.onclick = () => void allesZurueck();
      const leeren = tag('button', 'mail-button', kt('leeren', liste.length)); leeren.type = 'button'; leeren.dataset.faKorbAlle = 'leeren';
      leeren.onclick = () => void korbLeeren();
      leiste.append(alle, leeren);
    }
    if (A()?.einstellungZeile) leiste.append(A().einstellungZeile());
    innen.append(leiste);
    if (meldung) { const m = tag('p', 'fa-korb-meldung', meldung); m.setAttribute('role', 'status'); m.dataset.faKorbMeldung = ''; innen.append(m); }
    if (!liste.length) { const p = tag('p', 'fa-korb-leer', kt('leer')); p.dataset.faKorbLeer = ''; innen.append(p); }
    const ul = tag('ul', 'fa-korb-liste');
    for (const r of liste) {
      const li = tag('li', 'fa-korb-zeile'); li.dataset.faKorbZeile = r.hash || '';
      const text = tag('div', 'fa-korb-text');
      const betreff = tag('strong', 'fa-korb-eine', String(r.mail?.subject || r.name || '').trim() || kt('ohne'));
      const von = tag('span', 'fa-korb-eine fa-korb-klein', String(r.mail?.from || ''));
      const bis = A()?.korbMarke?.(r) || '';
      const marke = tag('span', 'fa-korb-eine fa-korb-klein', [r.papierkorbGrund === 'newsletter' ? kt('newsletter') : kt('postfach'), bis].filter(Boolean).join(' · '));
      marke.dataset.faKorbMarke = '';
      text.append(betreff, von, marke);
      const knoepfe = tag('div', 'fa-korb-knoepfe');
      const zur = tag('button', 'mail-button', kt('zurueck')); zur.type = 'button'; zur.dataset.faKorbZurueck = '';
      zur.onclick = () => void einsZurueck(r);
      const weg = tag('button', 'mail-button', kt('weg')); weg.type = 'button'; weg.dataset.faKorbWeg = '';
      weg.onclick = () => void einsWeg(r);
      knoepfe.append(zur, weg);
      li.append(text, knoepfe); ul.append(li);
    }
    innen.append(ul);
  }
  const fertig = (text) => { meldung = text; try { A()?.nachziehen?.(); } catch { /* Liste bleibt */ } korbZeichnen(); menueZahl(); };
  async function einsZurueck(r) {
    let anbieter = null;
    try { anbieter = await A()?.zurueckholen?.(r); } catch { anbieter = null; }
    fertig(anbieter?.zurueck ? kt('anbieter') : kt('einsZurueck'));
  }
  async function einsWeg(r) { try { await A()?.wegNehmen?.(r); } catch { /* bleibt im Korb */ } fertig(kt('entfernt')); }
  async function allesZurueck() { for (const r of korb()) { try { await A()?.zurueckholen?.(r); } catch { /* nächste */ } } fertig(kt('alleZurueck')); }
  async function korbLeeren() {
    const liste = korb();
    if (!liste.length || !confirm(kt('frage', liste.length))) return;
    for (const r of liste) { try { await A()?.wegNehmen?.(r); } catch { /* nächste */ } }
    fertig(kt('geleert'));
  }
  function korbOeffnen() {
    meldung = '';
    if (!fenster) {
      fenster = tag('div', 'fa-korb'); fenster.dataset.faKorb = ''; fenster.setAttribute('role', 'dialog'); fenster.setAttribute('aria-modal', 'true');
      const innen = tag('div', 'fa-korb-innen'), kopf = tag('div', 'fa-korb-kopf');
      const h = tag('h2', 'fa-korb-eine', kt('titel')); h.id = 'fa-korb-titel'; fenster.setAttribute('aria-labelledby', h.id);
      const zu = tag('button', 'mail-button', kt('zu')); zu.type = 'button'; zu.dataset.faKorbZu = '';
      zu.onclick = () => { fenster.hidden = true; };
      kopf.append(h, zu); innen.append(kopf); fenster.append(innen);
      fenster.addEventListener('click', (e) => { if (e.target === fenster) fenster.hidden = true; });
      document.body.append(fenster);
    }
    fenster.hidden = false; korbZeichnen();
  }
  // Nur schreiben, wenn sich die Zahl ändert – sonst weckt jeder Schreibvorgang den Beobachter unten wieder (Endlosschleife).
  function menueZahl() { const w = kt('menue', korb().length); for (const b of document.querySelectorAll('[data-fa-korb-oeffnen]')) if (b.textContent !== w) b.textContent = w; }
  // Der Eintrag kommt in das Menü „Weitere Aktionen“, sobald live-mail.js es gebaut hat (und nach jedem Neubau wieder).
  const einhaengen = () => {
    if (!A()) return;
    for (const menu of document.querySelectorAll('.mail-account-menu')) {
      if (menu.querySelector('[data-fa-korb-oeffnen]')) continue;
      const b = tag('button', 'mail-button', kt('menue', korb().length)); b.type = 'button'; b.dataset.faKorbOeffnen = '';
      b.onclick = () => korbOeffnen();
      menu.append(b);
    }
    menueZahl();
  };
  const start = () => { einhaengen(); new MutationObserver(einhaengen).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  window.FAPBMailKorb = { oeffnen: korbOeffnen, zahl: () => korb().length };
})();
