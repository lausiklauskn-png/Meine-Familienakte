/* Familienakte: Brücke für die E-Mail-Technik von Private Brain Pro (Klaus 30.11.2026). Läuft als erstes Skript der Mail-Seite.
   - Die Akte bleibt der einzige Speicher: kein Katalog, keine Suche, kein Speicherort von Private Brain Pro. Was Private Brain sonst
     in seinen Katalog legt, geht hier ins Leere; „An Familienakte“ legt Mail und Anhänge in den Eingang der Akte (Nachricht an das
     Fenster darüber, nur gleiche Adresse).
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
    let warten = 0;
    const oeffnen = () => {
      const knopf = [...document.querySelectorAll('[data-live-text="compose"]')].find((b) => !b.disabled && b.getClientRects().length);
      // Plan 02.12.2026 P6: „Verfassen“ steht erst da, wenn das Postfach seine Konten geladen hat (mehrere Konten, langsames Netz:
      // deutlich über 20 s). Bis 90 s warten, nach 2 s „lädt“ melden; ohne gespeichertes Konto (Anmeldeseite sichtbar) ehrlich sagen.
      if (!knopf) {
        const live = document.querySelector('.mail-app.live-mail'), anmelden = document.querySelector('.live-connect, [data-live-text="connect"]');
        if (warten > 12 && live && live.hidden && anmelden && anmelden.getClientRects().length) { melden(false, 'kein-konto'); return; }
        if (warten === 8) oben.postMessage({ typ: 'fa-pbmail-entwurf-offen', ok: true, hinweis: 'laedt' }, location.origin);
        if (++warten > 360) melden(false); else setTimeout(oeffnen, 250); return; }
      knopf.click();
      let n = 0;
      const fuellen = () => {
        const felder = { to: document.getElementById('pb-live-to'), subject: document.getElementById('pb-live-subject'), text: document.getElementById('pb-live-text') };
        if (!felder.to || !felder.subject || !felder.text) { if (++n > 40) melden(false); else setTimeout(fuellen, 100); return; }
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

  // In der Akte heißt „An Familienakte“ „In die Akte“ (nur die Beschriftung; der Weg ist oben gestellt).
  const WORT = 'In die Akte';
  const benennen = () => {
    for (const b of document.querySelectorAll('[data-live-text="familienakte"], [data-native-selection="familienakte"]')) {
      if (b.getAttribute('aria-label') !== WORT) { b.setAttribute('aria-label', WORT); b.title = WORT; }
      const cap = b.querySelector('.compact-caption') || (b.children.length ? null : b);
      if (cap && cap.textContent !== WORT) cap.textContent = WORT;
    }
  };
  addEventListener('DOMContentLoaded', () => { benennen(); new MutationObserver(benennen).observe(document.body, { childList: true, subtree: true }); });
})();
