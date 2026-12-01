/* Familienakte: Brücke für die E-Mail-Technik von Private Brain Pro (Klaus 30.11.2026). Läuft als erstes Skript der Mail-Seite.
   - Die Akte bleibt der einzige Speicher: kein Katalog, keine Suche, kein Speicherort von Private Brain Pro. Was Private Brain sonst
     in seinen Katalog legt, geht hier ins Leere; „An Familienakte“ legt Mail und Anhänge in den Eingang der Akte (Nachricht an das
     Fenster darüber, nur gleiche Adresse).
   - Capacitor 8 nimmt Aufrufe nur aus dem Hauptfenster an: im Rahmen nimmt die Seite die Brücke des Hauptfensters (wie die Private Akte).
   - Entwurf aus der Akte (01.12.2026, „Direkt mit Claude“ K3): die Akte schickt An, Betreff und Text; die Brücke öffnet das
     Schreibfenster und trägt sie ein. Gesendet wird nie von hier, nur mit dem eigenen Tipp auf „Senden“.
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
    const melden = (ok) => oben.postMessage({ typ: 'fa-pbmail-entwurf-offen', ok }, location.origin);
    let warten = 0;
    const oeffnen = () => {
      const knopf = [...document.querySelectorAll('[data-live-text="compose"]')].find((b) => !b.disabled && b.getClientRects().length);
      if (!knopf) { if (++warten > 80) melden(false); else setTimeout(oeffnen, 250); return; }
      knopf.click();
      let n = 0;
      const fuellen = () => {
        const felder = { to: document.getElementById('pb-live-to'), subject: document.getElementById('pb-live-subject'), text: document.getElementById('pb-live-text') };
        if (!felder.to || !felder.subject || !felder.text) { if (++n > 40) melden(false); else setTimeout(fuellen, 100); return; }
        for (const k of ['to', 'subject', 'text']) { felder[k].value = werte[k]; felder[k].dispatchEvent(new Event('input', { bubbles: true })); }
        melden(true);
      };
      fuellen();
    };
    oeffnen();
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
