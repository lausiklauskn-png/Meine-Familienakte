/* Mail mit Anhängen in die Akte (Arbeitstisch, Klaus 04.12.2026, Brief Teil 4): ein Fenster „In die Akte“ an der Mail.
   Oben die Mail (Absender, Betreff, Datum), darunter jeder Anhang als eigene Zeile mit Haken – PDFs und Dokumente ab Werk an,
   Logos/Signaturbildchen/Kalender-Einladungen ab Werk aus; je Zeile Titel, Bereich (Vorschlag) und Datum. Unten „Mail selbst als
   Unterlage“ (an, wenn kein Anhang da ist). Ein Knopf: „N Unterlagen an <Akte>“. Jede Unterlage trägt die Herkunft mit Rückweg zu
   genau dieser Mail (Konto + Ordner + Message-ID). Nichts doppelt: derselbe Anhang (SHA-256) ist als „schon in der Akte“ markiert
   und ab Werk aus. Alles reist in EINER Übergabe (PBAkte.ablegen). Reine Auswahl-Regeln sind ohne Seite prüfbar (teile()). */
(function (wurzel) {
  'use strict';
  const LS = 'pb_akte_gegeben_v1';
  const W = {
    de: { titel: 'An {akte}', von: 'von', anhang: 'Anhang', mail: 'Mail selbst als Unterlage', schon: 'schon in der {akte}', ohne: 'liegt im Speicherort – erst in der Mail öffnen',
      knopf: '{n} Unterlagen an {akte}', knopf1: '1 Unterlage an {akte}', abbrechen: 'Abbrechen', schliessen: 'Schließen', nichts: 'Nichts gewählt.', bereich: 'Bereich', titelFeld: 'Titel', datum: 'Datum',
      ziel: 'Ziel', laden: 'Mail wird geholt …', ladenFehler: 'Die Mail ließ sich nicht holen: {t}', ausMail: 'aus Mail von {von}, {datum}' },
    en: { titel: 'To {akte}', von: 'from', anhang: 'Attachment', mail: 'The email itself as a document', schon: 'already in {akte}', ohne: 'is in the storage folder – open it in the email first',
      knopf: '{n} documents to {akte}', knopf1: '1 document to {akte}', abbrechen: 'Cancel', schliessen: 'Close', nichts: 'Nothing selected.', bereich: 'Area', titelFeld: 'Title', datum: 'Date',
      ziel: 'Target', laden: 'Fetching the email …', ladenFehler: 'The email could not be fetched: {t}', ausMail: 'from email by {von}, {datum}' },
    ru: { titel: 'В {akte}', von: 'от', anhang: 'Вложение', mail: 'Само письмо как документ', schon: 'уже в {akte}', ohne: 'лежит в хранилище – сначала откройте в письме',
      knopf: 'Документов в {akte}: {n}', knopf1: '1 документ в {akte}', abbrechen: 'Отмена', schliessen: 'Закрыть', nichts: 'Ничего не выбрано.', bereich: 'Раздел', titelFeld: 'Название', datum: 'Дата',
      ziel: 'Куда', laden: 'Письмо загружается …', ladenFehler: 'Не удалось получить письмо: {t}', ausMail: 'из письма от {von}, {datum}' },
    pl: { titel: 'Do {akte}', von: 'od', anhang: 'Załącznik', mail: 'Sama wiadomość jako dokument', schon: 'już w {akte}', ohne: 'jest w miejscu zapisu – najpierw otwórz w wiadomości',
      knopf: 'Dokumentów do {akte}: {n}', knopf1: '1 dokument do {akte}', abbrechen: 'Anuluj', schliessen: 'Zamknij', nichts: 'Nic nie wybrano.', bereich: 'Obszar', titelFeld: 'Tytuł', datum: 'Data',
      ziel: 'Cel', laden: 'Pobieranie wiadomości …', ladenFehler: 'Nie udało się pobrać wiadomości: {t}', ausMail: 'z wiadomości od {von}, {datum}' }
  };
  const lang = () => (wurzel.document && document.documentElement.lang) || 'de';
  const t = (k, v = {}) => String((W[lang()] || W.de)[k] || W.de[k]).replace(/\{(\w+)\}/g, (_, x) => x === 'akte' ? wurzel.PBAkte.name() : String(v[x] ?? ''));
  const tidy = (s) => String(s || '').replace(/\s*<[^>]*>\s*/, ' ').replace(/"/g, '').trim();
  const endung = (n) => (/\.([A-Za-z0-9]{1,5})$/.exec(String(n || '')) || [, ''])[1].toLowerCase();
  const DOKUMENT = /^(pdf|docx?|odt|rtf|txt|xlsx?|ods|csv|pptx?|odp|zip|eml|xml|html?)$/;
  const BILD = /^(png|jpe?g|gif|webp|bmp|svg|heic|tiff?)$/;
  /** Ab Werk gewählt? Dokumente ja; Kalender-Einladungen, eingebettete Bilder, kleine Bildchen (Logo, Signatur) nein; große Bilder (Foto, Scan) ja. */
  function abWerk(a) {
    const e = endung(a.name), gross = Number(a.size || (a.data ? a.data.length * 0.75 : 0));
    if (a.inline) return false;
    if (/^(ics|vcs|vcf|p7s|asc|sig)$/.test(e) || /calendar|pkcs7|pgp-signature/i.test(a.type || '')) return false;
    if (BILD.test(e)) return gross >= 150 * 1024 && !/logo|signatur|signature|banner|icon|facebook|instagram|linkedin|twitter|image0\d\d/i.test(a.name || '');
    return DOKUMENT.test(e) || gross >= 20 * 1024;
  }
  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  async function sha(buf) { const h = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  function gegeben() { try { const v = JSON.parse(localStorage.getItem(LS) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
  function merken(hash, was) {
    const g = gegeben(), alt = g[hash] || { mails: [] };
    g[hash] = { akte: was.akte, bereich: was.bereich, am: Date.now(), mails: [...new Set([...(alt.mails || []), was.messageId].filter(Boolean))].slice(-20) };
    const keys = Object.keys(g); if (keys.length > 5000) for (const k of keys.sort((a, b) => g[a].am - g[b].am).slice(0, keys.length - 5000)) delete g[k];
    try { localStorage.setItem(LS, JSON.stringify(g)); } catch { /* nur diese Sitzung */ }
  }
  /** Die Teile einer Mail für das Fenster: [{art:'anhang'|'mail', name, datei, hash, an, schon, sperre}]. mail: {subject, from, date, text, attachments, sourceBase64|raw, messageId}. */
  async function teile(mail, akte) {
    const g = gegeben(), out = [];
    for (const a of mail.attachments || []) {
      const x = { art: 'anhang', name: a.name || 'anhang', an: abWerk(a), schon: false, sperre: !a.data, datei: null, hash: null };
      if (a.data) {
        const b = bytes(a.data); x.hash = await sha(b.buffer);
        x.datei = new File([b], x.name, { type: a.type || a.contentType || 'application/octet-stream' });
        if (g[x.hash] && g[x.hash].akte === akte) { x.schon = true; x.an = false; }
      } else x.an = false;
      out.push(x);
    }
    const hatUnterlage = out.some((x) => x.an || x.schon);
    const roh = mail.sourceBase64 ? bytes(mail.sourceBase64) : new TextEncoder().encode(String(mail.raw || mail.text || ''));
    const name = ((mail.subject || 'mail').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim().slice(0, 80) || 'mail') + '.eml';
    const m = { art: 'mail', name, an: !hatUnterlage, schon: false, sperre: !roh.length, hash: roh.length ? await sha(roh.buffer) : null, datei: roh.length ? new File([roh], name, { type: 'message/rfc822' }) : null };
    if (m.hash && g[m.hash] && g[m.hash].akte === akte) { m.schon = true; m.an = false; }
    out.push(m);
    return out;
  }
  const herkunftVon = (mail, at) => ({ konto: at?.account, ordner: at?.folder, validity: at?.validity, uid: at?.uid, messageId: mail.messageId || at?.messageId || '', von: tidy(mail.from), betreff: mail.subject || '', datum: mail.date || '' });
  const datumText = (d) => { const x = d ? new Date(d) : null; return x && !isNaN(x) ? x.toLocaleDateString(lang()) : ''; };
  const iso = (d) => { const x = d ? new Date(d) : null; return x && !isNaN(x) ? x.toISOString().slice(0, 10) : ''; };
  /** Übergibt die gewählten Teile in EINER Übergabe; merkt Fingerabdrücke und markiert den Katalog-Eintrag der Mail. */
  async function senden(mail, at, wahl, rec) {
    const A = wurzel.PBAkte, z = A.ziel(), h = herkunftVon(mail, at), auszug = String(mail.text || '').slice(0, 2000);
    const liste = wahl.map((x) => ({ datei: x.datei, hash: null, bereich: x.bereich, titel: x.titel || x.name, datum: x.datum || mail.date, absender: tidy(mail.from),
      text: x.art === 'mail' ? String(mail.text || '') : auszug, notiz: t('ausMail', { von: tidy(mail.from), datum: datumText(mail.date) }), herkunft: h }));
    const erg = await A.ablegen(liste);
    if (erg.ok) {
      for (const x of wahl) if (x.hash) merken(x.hash, { akte: z.akte, bereich: x.bereich, messageId: h.messageId });
      if (rec && typeof idbPut === 'function') { rec.akte = { akte: z.akte, name: z.name, bereich: wahl[0]?.bereich || '', am: Date.now(), weg: z.weg, teile: wahl.length }; try { await idbPut('catalog', rec); } catch { /* bleibt bis zum Neustart */ } }
    }
    return erg;
  }
  /** Ohne Fenster (markierte Mails in der Liste): die Auswahl ab Werk. Ergebnis wie PBAkte.ablegen, dazu n. */
  async function still(mail, at, rec) {
    const A = wurzel.PBAkte, z = A.ziel(), alle = await teile(mail, z.akte), b = A.vorschlag(rec || {}) || 'Sonstiges';
    const wahl = alle.filter((x) => x.an && x.datei).map((x) => ({ ...x, bereich: b, titel: x.art === 'mail' ? (mail.subject || x.name) : x.name, datum: iso(mail.date) }));
    if (!wahl.length) return { ok: true, schon: true, n: 0, text: '' };
    return { ...(await senden(mail, at, wahl, rec)), n: wahl.length };
  }

  /* ---------- Fenster ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  /** arg: { mail, at } (geöffnete Mail) oder { rec } (Katalog-Eintrag einer Anbieter-Mail – wird erst geholt). */
  async function fenster(arg) {
    const A = wurzel.PBAkte, d = el('dialog', 'live-dialog akte-fenster'); d.dataset.akteFenster = '';
    const h2 = el('h2', '', t('titel')), status = el('p'); status.setAttribute('role', 'status'); d.append(h2, status);
    document.body.append(d); d.addEventListener('close', () => d.remove(), { once: true }); d.showModal();
    let mail = arg.mail, at = arg.at, rec = arg.rec || null;
    if (!mail && rec?.mailRemote) {
      status.textContent = t('laden');
      const m = rec.mailRemote; at = { account: m.account, folder: m.folder, validity: m.validity, uid: m.uid, messageId: rec.mailMessageId || m.messageId || rec.mail?.messageId || '' };
      try { mail = await wurzel.PBLiveMail.mailDaten(at); } catch (err) { status.textContent = t('ladenFehler', { t: String(err?.message || err) }); const zu = el('button', '', t('schliessen')); zu.type = 'button'; zu.onclick = () => d.close(); d.append(zu); return; }
      status.textContent = '';
    }
    if (!rec && typeof CATALOG !== 'undefined' && at) rec = CATALOG.find((r) => r.mailRemote && r.mailRemote.account === at.account && r.mailRemote.folder === at.folder && r.mailRemote.uid === at.uid) || null;
    const kopf = el('p', 'akte-kopf', [tidy(mail.from), mail.subject, datumText(mail.date)].filter(Boolean).join(' · ')); h2.after(kopf);
    // Allein (eigene App): Wahl Familienakte oder Private Akte, gemerkt. Im Rahmen einer Akte steht das Ziel fest.
    let zielWahl = null;
    if (!A.imRahmen()) { const l = el('label', 'akte-ziel', t('ziel') + ' '); zielWahl = el('select'); zielWahl.dataset.akteZiel = ''; for (const [k, n] of Object.entries(A.NAMEN)) { const o = el('option', '', n); o.value = k; zielWahl.append(o); } zielWahl.value = A.ziel().akte; l.append(zielWahl); kopf.after(l); }
    const box = el('div', 'akte-teile'), unten = el('div', 'akte-unten'), go = el('button', 'primary'), ab = el('button', '', t('abbrechen')); go.type = ab.type = 'button'; go.dataset.akteSenden = '';
    const dl = el('datalist'); dl.id = 'akte-bereiche';
    unten.append(go, ab); d.insertBefore(box, status); d.insertBefore(dl, status); d.append(unten); ab.onclick = () => d.close();
    let zeilen = [];
    const zaehlen = () => { const n = zeilen.filter((z) => z.cb.checked).length; go.textContent = n === 1 ? t('knopf1') : t('knopf', { n }); go.disabled = !n || A.ziel().weg === 'tresor' && A.ziel().akte !== 'familienakte'; if (A.ziel().weg === 'tresor' && A.ziel().akte !== 'familienakte') status.textContent = A.t('paTresor'); };
    async function zeichnen() {
      h2.textContent = t('titel'); status.textContent = ''; box.replaceChildren(); dl.replaceChildren(...A.bereiche().map((b) => { const o = el('option'); o.value = b; return o; }));
      const vor = (rec && (rec.bereich || A.vorschlag(rec))) || '';
      zeilen = (await teile(mail, A.ziel().akte)).map((x) => {
        const row = el('label', 'akte-teil'); row.dataset.akteTeil = x.art; if (x.schon) row.dataset.akteSchon = '1';
        const cb = el('input'); cb.type = 'checkbox'; cb.checked = x.an; cb.disabled = x.sperre; cb.onchange = zaehlen;
        const art = el('span', 'at-art', x.art === 'mail' ? 'MAIL' : (/\.([A-Za-z0-9]{1,4})$/.exec(x.name) || [, 'DATEI'])[1].toUpperCase());
        const m = el('div'); m.append(el('strong', '', x.art === 'mail' ? t('mail') : x.name), el('small', '', x.schon ? t('schon') : x.sperre ? t('ohne') : x.art === 'mail' ? x.name : t('anhang')));
        const felder = el('div', 'akte-felder');
        const ti = el('input'); ti.value = x.art === 'mail' ? (mail.subject || x.name) : x.name; ti.setAttribute('aria-label', t('titelFeld'));
        const be = el('input'); be.value = vor; be.placeholder = t('bereich'); be.setAttribute('aria-label', t('bereich')); be.setAttribute('list', 'akte-bereiche'); be.dataset.akteBereich = '';
        const da = el('input'); da.type = 'date'; da.value = iso(mail.date); da.setAttribute('aria-label', t('datum'));
        felder.append(ti, be, da); row.append(cb, art, m, felder);
        box.append(row); return { x, cb, ti, be, da };
      });
      zaehlen();
    }
    if (zielWahl) zielWahl.onchange = () => { A.waehlen(zielWahl.value); void zeichnen(); };
    await zeichnen();
    go.onclick = async () => {
      const wahl = zeilen.filter((z) => z.cb.checked && z.x.datei).map((z) => ({ ...z.x, titel: z.ti.value.trim(), bereich: z.be.value.trim() || 'Sonstiges', datum: z.da.value }));
      if (!wahl.length) { status.textContent = t('nichts'); return; }
      go.disabled = ab.disabled = true;
      const erg = await senden(mail, at, wahl, rec);
      status.textContent = erg.text || ''; status.dataset.akteErgebnis = erg.ok ? 'ok' : 'fehler'; ab.disabled = false;
      if (erg.ok) { ab.textContent = t('schliessen'); for (const z of zeilen) z.cb.disabled = true; try { wurzel.PBWorkspace?.renderExplorer(); } catch { /* Explorer nicht offen */ } } else go.disabled = false;
    };
  }
  wurzel.PBArbeitstischMail = { fenster, teile, still, abWerk, gegeben, herkunftVon };
})(typeof window !== 'undefined' ? window : globalThis);
