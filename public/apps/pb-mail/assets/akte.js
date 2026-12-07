/* In die Akte (Arbeitstisch, Klaus 04.12.2026, Brief BRIEF_SITZUNG_2026-12-04_ARBEITSTISCH-DATEIEN-IN-DIE-AKTE.md, Teil 3/4).
   Private Brain ist der Arbeitstisch, die Akte das Archiv. Name und Ziel folgen der Akte, in der Private Brain läuft:
   • im Rahmen einer Akte (Private Akte, später Familienakte): die Akte meldet sich mit „akte-hallo“ (Name, Bereiche, Orte);
     Übergabe per Nachricht „akte-ablegen“ an das Fenster darüber, Antwort „akte-abgelegt“ (Muster pa-wfpdf-ablegen);
   • allein (eigene App): über den Pro-Tresor an die Familienakte wie bisher; die Private Akte über den Tresor braucht ein Fach
     „Eingang-Private-Akte“ im Tresor-Paket (Quelle Workflow PDF Pro) – bis dahin sagt die Wahl das, statt still etwas anderes zu tun.
   Nachrichten nur zwischen Fenstern derselben Adresse. Datei, Bereich, Datum, Titel, Absender, Text und Herkunft (Mail: Konto,
   Ordner, Message-ID, Rückweg) reisen immer zusammen in EINER Übergabe. Nach der Übergabe wird die Datei hier nur markiert
   („in der Akte · Bereich“), nichts verschwindet von selbst (Festgelegt, Klaus 04.12.). */
(function (wurzel) {
  'use strict';
  const NAMEN = { 'private-akte': 'Private Akte', familienakte: 'Familienakte' };
  const LS = 'pb_akte_ziel_v1';
  /** Hauptbereiche, solange keine Akte ihre eigenen gemeldet hat (gemeinsam für Private Akte und Familienakte). */
  const HAUPT = ['Finanzen', 'Wohnen', 'Versicherungen', 'Gesundheit', 'Arbeit', 'Steuern', 'Behörden', 'Fahrzeug', 'Familie', 'Verträge', 'Schule und Ausbildung', 'Sonstiges'];
  const T = {
    de: { an: 'An {akte}', inDie: 'In die Akte', keineAntwort: 'Die {akte} hat nicht geantwortet. Nichts wurde übergeben.', abgelegt: '{n} in der {akte} abgelegt.', schon: '{n} lagen schon in der {akte}.',
      fehler: 'Übergabe an die {akte} ging nicht: {t}', paTresor: 'Private Brain läuft gerade allein. In die Private Akte geht es aus dem Private Brain der Privaten Akte – über den Pro-Tresor fehlt dafür noch das Fach „Eingang-Private-Akte“ (kommt mit dem Tresor-Paket).',
      kopie: 'Die Mail liegt nicht mehr im Postfach.', kopieAuf: 'Kopie in Private Brain öffnen', keineKopie: 'Die Mail liegt nicht mehr im Postfach, und Private Brain hat keine Kopie. Die Unterlagen liegen in der Akte.' },
    en: { an: 'To {akte}', inDie: 'Into the file', keineAntwort: '{akte} did not answer. Nothing was passed on.', abgelegt: '{n} filed in {akte}.', schon: '{n} were already in {akte}.',
      fehler: 'Passing on to {akte} failed: {t}', paTresor: 'Private Brain runs on its own right now. Files go to Private Akte from the Private Brain inside Private Akte – the Pro vault still lacks the inbox “Eingang-Private-Akte” (comes with the vault package).',
      kopie: 'The email is no longer in the mailbox.', kopieAuf: 'Open copy in Private Brain', keineKopie: 'The email is no longer in the mailbox and Private Brain has no copy. The documents are in the file.' },
    ru: { an: 'В {akte}', inDie: 'В архив', keineAntwort: '{akte} не ответила. Ничего не передано.', abgelegt: 'Сохранено в {akte}: {n}.', schon: 'Уже было в {akte}: {n}.',
      fehler: 'Передача в {akte} не удалась: {t}', paTresor: 'Private Brain сейчас работает отдельно. В Private Akte файлы идут из Private Brain внутри Private Akte – в сейфе Pro ещё нет ящика «Eingang-Private-Akte».',
      kopie: 'Письма больше нет в почтовом ящике.', kopieAuf: 'Открыть копию в Private Brain', keineKopie: 'Письма больше нет в ящике, копии в Private Brain нет. Документы лежат в архиве.' },
    pl: { an: 'Do {akte}', inDie: 'Do akt', keineAntwort: '{akte} nie odpowiedziała. Nic nie przekazano.', abgelegt: 'Odłożono w {akte}: {n}.', schon: 'Już było w {akte}: {n}.',
      fehler: 'Przekazanie do {akte} nie powiodło się: {t}', paTresor: 'Private Brain działa teraz samodzielnie. Do Private Akte pliki trafiają z Private Brain wewnątrz Private Akte – w sejfie Pro brakuje jeszcze skrzynki „Eingang-Private-Akte”.',
      kopie: 'Wiadomości nie ma już w skrzynce.', kopieAuf: 'Otwórz kopię w Private Brain', keineKopie: 'Wiadomości nie ma już w skrzynce, a Private Brain nie ma kopii. Dokumenty są w aktach.' }
  };
  const lang = () => (wurzel.document && document.documentElement.lang) || 'de';
  const t = (k, v = {}) => String((T[lang()] || T.de)[k] || T.de[k]).replace(/\{(\w+)\}/g, (_, x) => x === 'akte' ? name() : String(v[x] ?? ''));

  const st = { rahmen: null, rahmenName: '', bereiche: [], orte: [], warten: new Map() };
  const eltern = () => { try { return wurzel.parent && wurzel.parent !== wurzel ? wurzel.parent : null; } catch { return null; } };
  /** Läuft Private Brain im Rahmen einer Akte, die sich gemeldet hat? */
  const imRahmen = () => !!st.rahmen;
  function gemerkt() { try { const v = localStorage.getItem(LS); return NAMEN[v] ? v : ''; } catch { return ''; } }
  /** Ziel: { akte: 'private-akte'|'familienakte', weg: 'rahmen'|'tresor', name }. */
  function ziel() {
    if (st.rahmen) return { akte: st.rahmen, weg: 'rahmen', name: st.rahmenName || NAMEN[st.rahmen] };
    const akte = gemerkt() || 'familienakte';
    return { akte, weg: 'tresor', name: NAMEN[akte] };
  }
  function name() { return ziel().name; }
  function waehlen(akte) { if (!NAMEN[akte]) return false; try { localStorage.setItem(LS, akte); } catch { /* nur für diese Sitzung */ } melden(); return true; }
  /** Schreibt „Familienakte“ in einem Text auf die Akte um, in der Private Brain läuft (Knöpfe, Meldungen der Mail). */
  function wort(s) {
    if (typeof s !== 'string' || !s) return s;
    const z = ziel(); if (z.akte === 'familienakte') return s;
    return s.replace(/Familienakte/g, z.name);
  }
  /** Bereiche: was die Akte gemeldet hat, sonst die Hauptbereiche; dazu, was der Sortier-Kern schon vorgeschlagen hat. */
  function bereiche() {
    const out = new Set(st.bereiche.length ? st.bereiche : HAUPT);
    if (!st.bereiche.length) try { for (const r of (typeof CATALOG !== 'undefined' ? CATALOG : [])) { const b = r.bereich || r.kern?.bereich; if (b && out.size < 60) out.add(String(b).slice(0, 60)); } } catch { /* nur die festen */ }
    return [...out];
  }
  /** Vorschlag für eine Datei: eigene Wahl, sonst der Bereich des Sortier-Kerns, sonst nichts. Passt er zu einem Bereich der Akte, dessen Schreibweise. */
  function vorschlag(r) {
    const v = (r && (r.bereich || r.kern?.bereich || r.eigeneKategorie)) || '';
    const treffer = bereiche().find((b) => b.toLocaleLowerCase('de') === String(v).toLocaleLowerCase('de'));
    return treffer || v;
  }
  function melden() { beschriften(); try { wurzel.dispatchEvent(new CustomEvent('pb-akte-ziel', { detail: ziel() })); } catch { /* ohne Seite */ } }
  /** Knöpfe der Mail, die schon stehen, auf die Akte umschreiben (Text, Hinweis, Name für Vorleser). */
  const KNOEPFE = '[data-mail-familienakte],[data-native-selection="familienakte"],[data-mail-familienakte-send],[data-mail-familienakte-frage] h2';
  function beschriften(root) {
    if (!wurzel.document) return;
    for (const b of (root || document).querySelectorAll(KNOEPFE)) {
      for (const n of b.childNodes) if (n.nodeType === 3 && /Familienakte/.test(n.nodeValue)) n.nodeValue = wort(n.nodeValue);
      for (const a of ['title', 'aria-label']) { const v = b.getAttribute(a); if (v && /Familienakte/.test(v)) b.setAttribute(a, wort(v)); }
    }
  }
  if (wurzel.MutationObserver && wurzel.document) new MutationObserver(() => { if (ziel().akte !== 'familienakte') beschriften(); }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- Handschlag mit der Akte darüber ---------- */
  function anEltern(nachricht) { const p = eltern(); if (!p) return false; try { p.postMessage(nachricht, location.origin); return true; } catch { return false; } }
  function nachricht(ev) {
    const p = eltern();
    if (!p || ev.source !== p || ev.origin !== location.origin) return;
    const d = ev.data || {};
    if (d.typ === 'akte-hallo' && NAMEN[d.akte]) {
      st.rahmen = d.akte; st.rahmenName = typeof d.name === 'string' && d.name.length < 60 ? d.name : NAMEN[d.akte];
      st.bereiche = (Array.isArray(d.bereiche) ? d.bereiche : []).filter((b) => typeof b === 'string' && b.trim() && b.length <= 60).slice(0, 80).map((b) => b.trim());
      st.orte = (Array.isArray(d.orte) ? d.orte : []).filter((o) => typeof o === 'string' && /^content:\/\//.test(o)).slice(0, 20);
      // Orte der Akte: Private Brain gibt deren Android-Freigabe nie zurück (ProVault.freigabeInGebrauch → FremdeOrte).
      const vault = wurzel.Capacitor?.Plugins?.ProVault;
      if (vault?.orteMelden) vault.orteMelden({ app: d.akte, orte: st.orte }).catch(() => {});
      document.documentElement.dataset.pbAkte = d.akte;
      melden();
    }
    if (d.typ === 'akte-abgelegt' && st.warten.has(d.id)) { const w = st.warten.get(d.id); st.warten.delete(d.id); w(d); }
  }
  if (wurzel.addEventListener && wurzel.document) {
    wurzel.addEventListener('message', nachricht);
    // Die Akte antwortet auf „akte-bereit“ mit „akte-hallo“; ohne Antwort bleibt Private Brain „allein“.
    anEltern({ typ: 'akte-bereit', app: 'private-brain', protokoll: 1 });
  }

  /* ---------- Ablegen ---------- */
  const sauber = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  const tag = (d) => { const x = d ? new Date(d) : null; return x && !isNaN(x) ? x.toISOString().slice(0, 10) : null; };
  /** Ein Teil einer Übergabe, geprüft und begrenzt. */
  function teil(x) {
    return {
      datei: x.datei, bereich: sauber(x.bereich, 60) || 'Sonstiges', titel: sauber(x.titel, 160) || null, datum: tag(x.datum),
      absender: sauber(x.absender, 160) || null, text: String(x.text || '').slice(0, 60000), notiz: sauber(x.notiz, 1000) || null,
      herkunft: x.herkunft ? herkunft(x.herkunft) : null, hash: /^[a-f0-9]{64}$/.test(x.hash || '') ? x.hash : null
    };
  }
  /** Herkunft einer Mail: genug, um genau diese Mail in Private Brain wieder zu öffnen (Rückweg „Mail öffnen ›“). */
  function herkunft(h) {
    const m = { art: 'mail', konto: sauber(h.konto, 200), ordner: sauber(h.ordner, 300), validity: sauber(h.validity, 20), uid: Number.isSafeInteger(h.uid) ? h.uid : null,
      messageId: sauber(h.messageId, 300), von: sauber(h.von, 200), betreff: sauber(h.betreff, 300), datum: sauber(h.datum, 60) };
    m.rueckweg = rueckweg(m);
    return m;
  }
  function rueckweg(m) {
    const ref = { a: m.konto, f: m.ordner, v: m.validity, u: m.uid, m: m.messageId };
    let basis = ''; try { basis = location.origin + location.pathname; } catch { /* ohne Seite */ }
    return basis + '#pb-mail=' + encodeURIComponent(JSON.stringify(ref));
  }
  /** Übergibt Teile an die Akte. Ergebnis { ok, text, abgelegt, schon }. */
  async function ablegen(teile, opt = {}) {
    const liste = (teile || []).filter((x) => x && x.datei instanceof Blob).map(teil);
    if (!liste.length) return { ok: false, text: t('fehler', { t: '—' }) };
    const z = ziel();
    let antwort;
    if (z.weg === 'rahmen') antwort = await perNachricht(liste, opt);
    else if (z.akte === 'familienakte') antwort = await perTresor(liste, opt);
    else return { ok: false, text: t('paTresor'), code: 'PA_TRESOR_FEHLT' };
    if (antwort.ok) await markieren(liste, antwort, z);
    return antwort;
  }
  function perNachricht(liste, opt) {
    const id = 'pb-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    return new Promise((fertig) => {
      const uhr = setTimeout(() => { st.warten.delete(id); fertig({ ok: false, text: t('keineAntwort') }); }, opt.wartezeit || 60000);
      st.warten.set(id, (d) => {
        clearTimeout(uhr);
        const erg = Array.isArray(d.ergebnisse) ? d.ergebnisse : [];
        fertig({ ok: d.ok === true, text: typeof d.text === 'string' ? d.text.slice(0, 400) : '', ergebnisse: erg });
      });
      const ok = anEltern({ typ: 'akte-ablegen', id, quelle: 'private-brain', dateien: liste.map(({ hash, ...rest }) => rest) });
      if (!ok) { clearTimeout(uhr); st.warten.delete(id); fertig({ ok: false, text: t('keineAntwort') }); }
    });
  }
  /** Allein: über den Pro-Tresor an die Familienakte (jede Datei eine Übergabe, dazu EINE Begleitdatei mit allen Teilen). */
  async function perTresor(liste, opt) {
    const V = wurzel.PBProVerbund, B = wurzel.PBFamilienakteBegleitung;
    if (!V?.send) return { ok: false, text: t('fehler', { t: 'Pro-Tresor' }) };
    if (V.familienakteOeffnen && !(await V.familienakteOeffnen())) return { ok: false, text: t('fehler', { t: 'Pro-Tresor' }) };
    let erste = null, n = 0, schon = 0; const eintraege = [];
    try {
      for (const x of liste) {
        const file = x.datei instanceof File ? x.datei : new File([x.datei], x.titel || 'datei', { type: x.datei.type || 'application/octet-stream' });
        const r = await V.send(file, x.hash, 'familienakte', { einmal: true, ...(erste ? { bezug: erste } : {}) });
        if (r?.schon) schon++; else n++;
        if (!erste && r?.vertrag?.id) erste = r.vertrag.id;
        if (B) eintraege.push({ r: { name: x.titel || file.name, kern: { bereich: x.bereich, absender: x.absender || '' }, date: x.datum ? Date.parse(x.datum) : 0, type: file.type, ext: (file.name.split('.').pop() || '') },
          name: file.name, sha256: r?.vertrag?.sha256, extra: { bereich: x.bereich, titel: x.titel, datum: x.datum, herkunft: x.herkunft } });
      }
      if (B && eintraege.length) {
        const b = B.begleitdatei(eintraege);
        if (b) await V.send(new File([b.text], b.name, { type: 'application/json' }), null, 'familienakte', erste ? { bezug: erste } : {});
      }
    } catch (e) { return { ok: false, text: t('fehler', { t: String(e?.message || e) }) }; }
    return { ok: true, text: [n ? t('abgelegt', { n }) : '', schon ? t('schon', { n: schon }) : ''].filter(Boolean).join(' ') };
  }
  /** Danach zeigt die Zeile „in der Akte · Bereich“ – nur markiert, nichts verschwindet. */
  async function markieren(liste, antwort, z) {
    if (typeof CATALOG === 'undefined') return;
    const jetzt = Date.now();
    for (const x of liste) {
      if (!x.hash) continue;
      const r = CATALOG.find((y) => y.hash === x.hash); if (!r) continue;
      r.akte = { akte: z.akte, name: z.name, bereich: x.bereich, am: jetzt, weg: z.weg };
      try { if (typeof idbPut === 'function') await idbPut('catalog', r); } catch { /* bleibt bis zum Neustart sichtbar */ }
    }
    try { wurzel.dispatchEvent(new CustomEvent('pb-akte-abgelegt', { detail: { ziel: z, n: liste.length, text: antwort.text } })); } catch { /* ohne Seite */ }
  }

  /* ---------- Rückweg „Mail öffnen ›“: #pb-mail={a,f,v,u,m} ---------- */
  async function rueckwegOeffnen() {
    const m = /#pb-mail=([^&]+)/.exec(location.hash || ''); if (!m) return false;
    let ref; try { ref = JSON.parse(decodeURIComponent(m[1])); } catch { return false; }
    if (!ref || typeof ref !== 'object') return false;
    try { history.replaceState(null, '', location.pathname + location.search + '#mail'); } catch { /* bleibt */ }
    // Schlanke Postfach-Seite (pb-mail der Familienakte): kein Explorer, keine Seitenwahl – dort nicht warten.
    for (let i = 0; document.getElementById('panel-explorer') && !wurzel.PBWorkspace?.navigate && i < 30; i++) await new Promise((r) => setTimeout(r, 200));
    try { wurzel.PBWorkspace?.navigate('mail'); } catch { /* Seite bleibt */ }
    const laden = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; !wurzel.PBLiveMail?.openRemote && i < 30; i++) await laden(200);
    // Das Postfach startet beim Öffnen der Seite von selbst; erst danach die Mail öffnen, sonst zeichnet der Start darüber.
    for (let i = 0; i < 30 && !(document.querySelector('.live-mail [data-live-uid]') && !document.querySelector('.live-mail[aria-busy]')); i++) await laden(200);
    let offen = false;
    try { offen = !!(ref.a && Number.isSafeInteger(ref.u) && await wurzel.PBLiveMail?.openRemote?.({ account: ref.a, folder: ref.f, validity: ref.v, uid: ref.u, messageId: ref.m })); } catch { offen = false; }
    if (offen) return true;
    // Liegt nicht mehr im Postfach: die Kopie in Private Brain (Katalog über die Message-ID), sonst ein ehrlicher Satz.
    const kopie = typeof CATALOG !== 'undefined' && ref.m ? CATALOG.find((r) => (r.mailMessageId || r.mail?.messageId || r.mailRemote?.messageId) === ref.m) : null;
    const box = document.createElement('div'); box.className = 'note pb-akte-rueckweg'; box.setAttribute('role', 'status');
    box.append(document.createTextNode(kopie ? t('kopie') + ' ' : t('keineKopie')));
    if (kopie) { const b = document.createElement('button'); b.type = 'button'; b.className = 'primary'; b.textContent = t('kopieAuf'); b.dataset.akteKopie = kopie.hash; b.onclick = () => { box.remove(); wurzel.openFile?.(kopie.hash); }; box.append(b); }
    (document.getElementById('mailWorkspace') || document.body).prepend(box);
    return false;
  }
  if (wurzel.document) { wurzel.addEventListener('hashchange', () => void rueckwegOeffnen()); setTimeout(() => void rueckwegOeffnen(), 0); }

  wurzel.PBAkte = { ziel, name, waehlen, wort, bereiche, vorschlag, imRahmen, ablegen, beschriften, rueckweg, rueckwegOeffnen, t, NAMEN, HAUPT, herkunft };
})(typeof window !== 'undefined' ? window : globalThis);
