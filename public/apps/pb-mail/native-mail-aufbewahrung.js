/* Wie lange die Kopie einer Mail in Private Brain (und damit im Fach „Private Brain“ des Pro-Tresors) bleibt.
   Klaus 09.12.2026: „wie macht es ein normales E-Mail-Programm … im Tresor würden sie noch liegen bleiben, 7 oder 30 Tage“ (gewählt 7),
   „aus dem Papierkorb gelöscht bedeutet auch gelöscht“.
   - Papierkorb: ist eine Mail im Postfach gelöscht (kein Ort beim Anbieter mehr), wandert ihre Kopie in den Papierkorb von
     Private Brain (r.papierkorb = Zeitpunkt, r.papierkorbGrund = 'postfach'). Dort bleibt sie korbTage() Tage (ab Werk 7), lässt
     sich zurückholen oder endgültig löschen; danach ist sie weg. Im Inhaltsverzeichnis des Tresors trägt sie solange einen
     Verweis, der mit „Papierkorb/“ beginnt (Vertrag: docs/MAIL-AUFBEWAHRUNG.md).
   - Newsletter (Klaus: „ist der Newsletter abgelaufen, soll er auch gleich komplett gelöscht werden. Nicht mehr hervorholen. Auch
     nicht in Book Ledger Pro“): Kopien von Newslettern und Werbung werden nach Ablauf sofort endgültig gelöscht, ohne Papierkorb.
     Ablauf = Datum aus dem Text („gültig bis“, „Angebot endet“ …, PBMailExpiry) plus ein Tag Nachsicht, ohne Datum 14 Tage nach
     Eingang. Beim Anbieter ändert sich dadurch nichts.
   - Endgültig weg heißt: Katalog-Eintrag gelöscht und ein Grabstein (Message-ID, sonst Kennung) gemerkt, damit der nächste Abruf
     die Mail nicht wieder anlegt.
   Diese Datei läuft gleich in Private Brain Pro, im Postfach der Familienakte und in der Privaten Akte (Klon). */
(() => {
  'use strict';
  if (window.PBMailAufbewahrung) return;
  const DAY = 864e5, TAGE_AB_WERK = 7, TAGE_ERLAUBT = [7, 14, 30], NEWSLETTER_TAGE = 14;
  const KEYS = { tage: 'pb_mail_korb_tage_v1', grab: 'pb_mail_grabsteine_v1' };
  const GRAB_MAX = 5000, GRAB_ALTER = 400 * DAY;
  const sprachen = ['de', 'en', 'ru', 'pl'];
  const texte = {
    korbZeile: ['Gelöschte Mails bleiben {n} Tage im Papierkorb, dann sind sie endgültig weg.', 'Deleted emails stay in the trash for {n} days, then they are gone for good.', 'Удалённые письма хранятся в корзине {n} дн., затем удаляются навсегда.', 'Usunięte wiadomości zostają w koszu {n} dni, potem znikają na stałe.'],
    korbHilfe: ['Wird eine Mail im Postfach gelöscht, bleibt ihre Kopie in Private Brain und im Tresor noch so lange im Papierkorb. Dort lässt sie sich zurückholen oder gleich endgültig löschen. Mails, die in eine App übernommen oder markiert wurden, bleiben immer.', 'When an email is deleted in the mailbox, its copy in Private Brain and in the vault stays in the trash for this long. You can restore it there or delete it for good right away. Emails taken over by an app or marked by you always stay.', 'Если письмо удалено в почтовом ящике, его копия в Private Brain и в сейфе остаётся в корзине на это время. Там её можно восстановить или сразу удалить навсегда. Письма, переданные в приложение или отмеченные вами, остаются всегда.', 'Gdy wiadomość zostanie usunięta ze skrzynki, jej kopia w Private Brain i w sejfie zostaje w koszu przez ten czas. Można ją tam przywrócić lub od razu usunąć na stałe. Wiadomości przejęte przez aplikację lub oznaczone przez Ciebie zostają zawsze.'],
    tage: ['{n} Tage', '{n} days', '{n} дн.', '{n} dni'],
    korbBis: ['im Papierkorb bis {d}', 'in trash until {d}', 'в корзине до {d}', 'w koszu do {d}'],
    hilfe: ['Erklärung', 'Explanation', 'Пояснение', 'Wyjaśnienie'],
    oeffnenKopie: ['Diese Mail liegt nicht mehr im Postfach. Gezeigt wird ihre Kopie in Private Brain.', 'This email is no longer in the mailbox. Showing its copy in Private Brain.', 'Этого письма больше нет в почтовом ящике. Показана его копия в Private Brain.', 'Tej wiadomości nie ma już w skrzynce. Pokazano jej kopię w Private Brain.'],
    oeffnenKorb: ['Diese Mail liegt nicht mehr im Postfach. Gezeigt wird ihre Kopie aus dem Papierkorb von Private Brain (dort bis {d}).', 'This email is no longer in the mailbox. Showing its copy from the Private Brain trash (kept until {d}).', 'Этого письма больше нет в почтовом ящике. Показана копия из корзины Private Brain (хранится до {d}).', 'Tej wiadomości nie ma już w skrzynce. Pokazano kopię z kosza Private Brain (do {d}).'],
    oeffnenWeg: ['Diese Mail gibt es nicht mehr: sie wurde in Private Brain endgültig gelöscht.', 'This email no longer exists: it was deleted for good in Private Brain.', 'Этого письма больше нет: оно удалено в Private Brain навсегда.', 'Tej wiadomości już nie ma: została usunięta na stałe w Private Brain.'],
    oeffnenFehlt: ['Diese Mail findet Private Brain nicht – weder im Postfach noch als Kopie.', 'Private Brain cannot find this email – neither in the mailbox nor as a copy.', 'Private Brain не находит это письмо – ни в почтовом ящике, ни в виде копии.', 'Private Brain nie znajduje tej wiadomości – ani w skrzynce, ani jako kopii.'],
    oeffnenUngueltig: ['Der Auftrag, eine Mail zu öffnen, war nicht lesbar. Nichts wurde geöffnet.', 'The request to open an email could not be read. Nothing was opened.', 'Запрос на открытие письма не удалось прочитать. Ничего не открыто.', 'Nie udało się odczytać prośby o otwarcie wiadomości. Nic nie otwarto.'],
    schliessen: ['Schließen', 'Close', 'Закрыть', 'Zamknij']
  };
  const lang = () => Math.max(0, sprachen.indexOf(String(document.documentElement.lang || 'de').slice(0, 2)));
  const t = (key, werte = {}) => String((texte[key] || [key])[lang()] || texte[key]?.[0] || key).replace(/\{(\w+)\}/g, (_, k) => werte[k] ?? '');
  function laden(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
  function merken(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* nur eine Vorliebe */ } }
  const katalog = () => (typeof CATALOG !== 'undefined' ? CATALOG : []);

  // ---------- Papierkorb ----------
  /** Tage im Papierkorb: 7 (ab Werk), 14 oder 30. */
  function korbTage() { const n = Number(laden(KEYS.tage, TAGE_AB_WERK)); return TAGE_ERLAUBT.includes(n) ? n : TAGE_AB_WERK; }
  function korbTageSetzen(n) { n = Number(n); if (!TAGE_ERLAUBT.includes(n)) return false; merken(KEYS.tage, n); return true; }
  const istMail = r => Boolean(r && r.mail);
  // Fristen gelten nur für Kopien aus dem Abruf „Alle Postfächer“. Selbst eingelesene Mail-Dateien und andere Dateien im Papierkorb
  // bleiben dort, bis Klaus sie selbst entfernt (wie bisher im Arbeitstisch).
  const ausDemPostfach = r => Boolean(r && r.mail && r.mailIndex);
  /** Wann die Kopie im Papierkorb endgültig weg ist (nur Mails aus dem Postfach haben eine Frist). */
  const korbEnde = r => (ausDemPostfach(r) && r.papierkorb ? Number(r.papierkorb) + korbTage() * DAY : null);

  // ---------- Immer behalten = Stern (Vertrag docs/MAIL-AUFBEWAHRUNG.md, Punkt 3) ----------
  // Klaus 09.12.2026: „die Markierung für die Apps mit Sternchen als Favorit“. Eine Mail mit Stern wird nie von selbst gelöscht.
  // Wer eine Mail in eine App gibt (Akte, Familienakte, BookLedgerPro – auch über die Marke „übernommen“ im Tresor), gibt ihr den
  // Stern: in Private Brain (r.mailStar) und, solange sie beim Anbieter liegt, auch dort (\Flagged) – so steht er überall.
  // Marken anderer Pro-Apps: Kennung der Zeile im Inhaltsverzeichnis (Kopie: Datei-Kennung, sonst Katalog-Kennung).
  let fremdeMarken = new Set();
  /** Liest die Marken. null: der Tresor ist gewählt, aber gesperrt oder nicht erreichbar – dann wird nicht aufgeräumt. */
  async function markenLesen() {
    const api = window.Capacitor?.Plugins?.ProVault;
    if (typeof api?.tresorMarken !== 'function') { fremdeMarken = new Set(); return fremdeMarken; }
    let r;
    try { r = await api.tresorMarken({}); } catch { return null; }
    if (r?.ort === 'keiner') { fremdeMarken = new Set(); return fremdeMarken; }
    if (r?.ort !== 'tresor' || !Array.isArray(r.marken)) return null;
    fremdeMarken = new Set(r.marken.map(String));
    return fremdeMarken;
  }
  const markiert = (r, marken = fremdeMarken) => Boolean(marken && ((r.hash && marken.has(r.hash)) || (r.tresorKopie?.id && marken.has(r.tresorKopie.id))));
  /** In eine App übernommen: im Rahmen der Akte (r.akte), aus dem Postfach übergeben (r.mailAbgelegt) oder im Tresor markiert. */
  const uebernommen = (r, marken = fremdeMarken) => Boolean(r.akte || r.mailAbgelegt || markiert(r, marken));
  /** Nie von selbst löschen: Stern (in Private Brain oder beim Anbieter), Absender „Ist wichtig“, früher zurückgeholt, übernommen. */
  function behalten(r, marken = fremdeMarken) {
    return Boolean(r.mailFlagged || r.mailStar || r.mailSenderMark === 'important' || r.mailKeep || r.mailBehalten || uebernommen(r, marken));
  }
  /** Stern setzen: in Private Brain und an jeder Stelle beim Anbieter (außer Papierkorb/Spam). Fehler beim Anbieter halten nichts auf. */
  async function sternSetzen(r) {
    r.mailStar = true;
    const device = window.PBMailDevice;
    if (device?.request) for (const l of r.mailRemotes || []) {
      if (!l?.account || ['trash', 'spam'].includes(l.role) || r.mailFlagged) continue;
      try { await device.request('/' + encodeURIComponent(l.account) + '/messages/' + l.uid + '/action', { folder: l.folder, validity: l.validity, action: 'star' }); r.mailFlagged = true; r.mailSternGesendet = Date.now(); }
      catch { /* beim nächsten Aufräumen wieder versucht */ }
    }
    try { if (typeof idbPut === 'function') await idbPut('catalog', r); } catch { /* bleibt bis zum Neustart */ }
  }
  /** Eine Mail wurde an eine App übergeben (Familienakte, BookLedgerPro …): Vermerk und Stern – nie mehr von selbst gelöscht. */
  async function vermerken(ref, app, jetzt = Date.now()) {
    if (!ref || !/^[a-z0-9-]{1,40}$/.test(String(app || ''))) return false;
    const r = katalog().find(x => x.mail && ((ref.messageId && x.mailMessageId === ref.messageId)
      || (ref.account && (x.mailRemotes || [x.mailRemote]).some(l => l && l.account === ref.account && l.folder === ref.folder && l.uid === ref.uid))));
    if (!r) return false;
    r.mailAbgelegt = { app, am: jetzt };
    if (r.papierkorb && r.papierkorbGrund) { delete r.papierkorb; delete r.papierkorbGrund; }
    await sternSetzen(r);
    return true;
  }

  // ---------- Newsletter ----------
  /** Newsletter oder Werbung: Kennzeichen im Kopf der Mail (List-Id/Precedence: bulk, List-Unsubscribe) oder von Klaus als
   *  „Ist Werbung“ markiert. Nie: Absender „Ist wichtig“, Mails mit Anhang (Rechnungen, Belege) und ein Abmelde-Link nur im Text. */
  function istNewsletter(r) {
    if (!ausDemPostfach(r) || r.mailSenderMark === 'important') return false;
    if (r.mailHasAttachments || (r.mailFiles || []).length) return false;
    return Boolean(r.mailList || r.mailUnsub?.https || r.mailUnsub?.mailto || r.mailSenderMark === 'ad');
  }
  /** Ende eines Newsletters: letzter gültiger Tag aus dem Text plus ein Tag, sonst Eingang plus 14 Tage. */
  function newsletterEnde(r) {
    const eingang = Number(r.date) || 0;
    const v = window.PBMailExpiry ? PBMailExpiry.find((r.name || '') + '\n' + (r.mailBody || ''), eingang || Date.now()) : { until: null };
    return v.until ? v.until + DAY : eingang + NEWSLETTER_TAGE * DAY;
  }
  /** Kopie in den Papierkorb (grund 'postfach': im Postfach gelöscht; 'newsletter': abgelaufen). Ergebnis 'korb' | 'schon' |
   *  'behalten' (Stern oder übernommen: sie bleibt als Kopie nur in Private Brain, r.mailNurHier, und geht nie in den Papierkorb). */
  function inDenKorb(r, jetzt = Date.now(), grund = 'postfach') {
    if (r.papierkorb) return 'schon';
    if (behalten(r)) { r.mailNurHier = r.mailNurHier || jetzt; return 'behalten'; }
    r.papierkorb = jetzt; r.papierkorbGrund = grund;
    bald();
    return 'korb';
  }
  /** Die Mail liegt wieder beim Anbieter (z. B. dort aus dem Papierkorb geholt): die Kopie kommt aus dem Papierkorb zurück. */
  function wiedergefunden(r) {
    if (r.papierkorb && (r.papierkorbGrund === 'postfach' || r.papierkorbGrund === 'newsletter')) { delete r.papierkorb; delete r.papierkorbGrund; bald(); return true; }
    return false;
  }
  /** „Wiederherstellen“ im Papierkorb: die Mail bekommt den Stern (Klaus: Stern = behalten); hatte Private Brain sie beim Anbieter
   *  in dessen Papierkorb gelegt (abgelaufener Newsletter), holt es sie dort zurück. Ergebnis: was beim Anbieter geschah. */
  async function zurueckholen(r) {
    delete r.papierkorb; delete r.papierkorbGrund;
    if (istMail(r)) r.mailStar = true;
    let anbieter = null;
    if (istMail(r) && r.mailTrashed?.places?.length && window.PBMailIndex?.zurueck) {
      try { anbieter = await PBMailIndex.zurueck(r); } catch { anbieter = { zurueck: 0, weg: 0, fehler: 1 }; }
    }
    if (istMail(r)) await sternSetzen(r);
    await kopieAbgleichen(r);
    try { if (typeof idbPut === 'function') await idbPut('catalog', r); } catch { /* bleibt bis zum Neustart */ }
    return anbieter;
  }

  // ---------- Kopie im Fach „Private Brain“ des Tresors (gemeinsames Format, für die anderen Apps lesbar) ----------
  // r.tresorKopie = {id, verweis: 'Mail/<id>.fpt' | 'Papierkorb/<id>.fpt', sha256, groesse}. Die Datei liegt im Ordner, der zum
  // Stand passt (Papierkorb ↔ Mail); endgültig gelöscht wird sie mit dem Eintrag. Was gerade nicht geht (Tresor gesperrt), wird
  // beim nächsten Aufräumen nachgeholt (Löschungen merkt pb_mail_kopien_weg_v1).
  const vault = () => window.Capacitor?.Plugins?.ProVault;
  const KOPIEN_WEG = 'pb_mail_kopien_weg_v1', KOPIE = /^(Mail|Papierkorb)\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.fpt$/;
  async function kopieAbgleichen(r) {
    const k = r.tresorKopie; if (!k?.verweis || !KOPIE.test(k.verweis)) return true;
    const soll = r.papierkorb ? 'Papierkorb' : 'Mail';
    if (k.verweis.startsWith(soll + '/')) return true;
    if (typeof vault()?.tresorKopieAendern !== 'function') return false;
    try { const res = await vault().tresorKopieAendern({ verweis: k.verweis, nach: soll }); if (typeof res?.verweis === 'string' && KOPIE.test(res.verweis)) k.verweis = res.verweis; }
    catch (e) { if (String(e?.code || e?.message || '').includes('TRESOR_KOPIE_FEHLT')) delete r.tresorKopie; else return false; }
    try { if (typeof idbPut === 'function') await idbPut('catalog', r); } catch { /* bleibt bis zum Neustart */ }
    return true;
  }
  async function kopieLoeschen(verweis) {
    if (!KOPIE.test(String(verweis || ''))) return true;
    if (typeof vault()?.tresorKopieAendern !== 'function') return false;
    try { await vault().tresorKopieAendern({ verweis, nach: 'weg' }); return true; } catch { return false; }
  }
  let baldTimer = 0;
  function bald() { clearTimeout(baldTimer); baldTimer = setTimeout(() => { void (async () => { for (const r of katalog()) if (r.tresorKopie) await kopieAbgleichen(r); nachziehen(); })().catch(() => {}); }, 1500); }

  // ---------- Grabsteine: endgültig gelöschte Mails nie wieder anlegen ----------
  const grabKey = r => (r?.mailMessageId ? 'id:' + r.mailMessageId : r?.hash ? 'h:' + r.hash : '');
  function grabsteine() { const v = laden(KEYS.grab, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function grabsteinSetzen(r, jetzt = Date.now()) {
    const key = grabKey(r); if (!key) return;
    const alle = grabsteine(); alle[key] = jetzt;
    const behalten = Object.entries(alle).filter(([, at]) => jetzt - at < GRAB_ALTER).sort((a, b) => b[1] - a[1]).slice(0, GRAB_MAX);
    merken(KEYS.grab, Object.fromEntries(behalten));
  }
  /** Ist diese Mail (Message-ID) schon endgültig gelöscht worden? */
  const begraben = messageId => Boolean(messageId && grabsteine()['id:' + messageId]);

  /** Endgültig: Katalog-Eintrag weg (Gerät und Speicher), Grabstein gesetzt. Das Inhaltsverzeichnis im Tresor folgt beim nächsten Schreiben. */
  async function wegNehmen(r) {
    if (istMail(r)) grabsteinSetzen(r);
    if (r.tresorKopie?.verweis && !(await kopieLoeschen(r.tresorKopie.verweis))) merken(KOPIEN_WEG, [...new Set([...laden(KOPIEN_WEG, []), r.tresorKopie.verweis])].slice(-5000));
    try { if (typeof CATALOG !== 'undefined') { const i = CATALOG.indexOf(r); if (i >= 0) CATALOG.splice(i, 1); else { const j = CATALOG.findIndex(x => x.hash === r.hash); if (j >= 0) CATALOG.splice(j, 1); } } } catch { /* ohne Katalog */ }
    try { if (typeof HASHSET !== 'undefined') HASHSET.delete(r.hash); } catch { /* ohne Kennungsliste */ }
    try { if (typeof idbDelete === 'function') await idbDelete('catalog', r.hash); } catch { /* bleibt bis zum Neustart */ }
  }
  /** Nach dem Aufräumen: Suche, Listen und das Inhaltsverzeichnis im Tresor sofort nachziehen. */
  function nachziehen() {
    try { if (typeof rebuildIndex === 'function') rebuildIndex(); } catch { /* ohne Suche */ }
    try { if (typeof refreshAll === 'function') refreshAll(); } catch { /* ohne Seite */ }
    try { window.PBMailIndex?.announce?.(); } catch { /* ohne Postfach */ }
    try { void window.PBTresorordner?.aktualisieren?.(true)?.catch?.(() => {}); } catch { /* ohne Tresor */ }
  }

  // ---------- Plan: was jetzt endgültig weg darf ----------
  /** Rein rechnend (für Proben ohne Seite): Kopien, deren Frist im Papierkorb um ist. */
  function plan(liste, jetzt = Date.now()) {
    // Proben älterer Werkzeuge („Aufräumen“ mit abgelaufenen Angeboten) schalten den Newsletter-Ablauf mit
    // window.pbMailNewsletterAblauf = false ab, wie das Vorausladen mit pbMailPrefetch.
    const korb = [], newsletter = [], nlAn = typeof window === 'undefined' || window.pbMailNewsletterAblauf !== false;
    for (const r of liste || []) {
      if (!ausDemPostfach(r) || behalten(r)) continue;
      if (r.papierkorb) { if (korbEnde(r) <= jetzt) korb.push(r); }
      else if (nlAn && istNewsletter(r) && newsletterEnde(r) <= jetzt) newsletter.push(r);
    }
    return { korb, newsletter };
  }

  // ---------- Gleichlauf: nur eine App zur Zeit räumt auf ----------
  // Private Brain Pro, das Postfach der Familienakte und die Private Akte (Klon) laufen mit derselben Regel. Mit gewähltem Tresor
  // nimmt die App die Sperre im Fach „Private Brain“ (ProVault.aufraeumSperre, wer = Paketname, höchstens 10 Minuten); ohne Tresor
  // eine Sperre im Speicher dieser Seite (mehrere Fenster derselben App). Hält eine andere App die Sperre, wird diesmal nicht
  // aufgeräumt – beim nächsten Mal wieder versucht.
  const SPERRE_MS = 10 * 60 * 1000, LOKAL = 'pb_mail_aufraeumen_sperre_v1';
  const ich = (() => { try { return crypto.randomUUID(); } catch { return String(Math.random()).slice(2); } })();
  let letzteSperre = null;
  async function sperreNehmen() {
    const api = window.Capacitor?.Plugins?.ProVault;
    if (typeof api?.aufraeumSperre === 'function') {
      let r;
      try { r = await api.aufraeumSperre({ nehmen: true, ms: SPERRE_MS }); } catch { return null; }
      letzteSperre = r || null;
      if (r?.ort === 'tresor') return r.gehalten ? { ort: 'tresor' } : null;
      if (r?.ort !== 'keiner') return null;
    }
    const jetzt = Date.now(), alt = laden(LOKAL, null);
    if (alt && alt.bis > jetzt && alt.wer !== ich) { letzteSperre = { ort: 'lokal', gehalten: false, bis: alt.bis }; return null; }
    merken(LOKAL, { wer: ich, bis: jetzt + SPERRE_MS });
    return laden(LOKAL, null)?.wer === ich ? { ort: 'lokal' } : null;
  }
  async function sperreFreigeben(s) {
    if (s?.ort === 'tresor') { try { await window.Capacitor?.Plugins?.ProVault?.aufraeumSperre({ nehmen: false }); } catch { /* läuft nach 10 Minuten ab */ } return; }
    try { if (laden(LOKAL, null)?.wer === ich) localStorage.removeItem(LOKAL); } catch { /* läuft nach 10 Minuten ab */ }
  }

  // ---------- Kopien nachziehen: je Mail eine Kopie im Fach (nur Private Brain Pro selbst, nicht im Rahmen einer Akte) ----------
  const NACHZUG = 40;
  async function kopienNachziehen(jetzt = Date.now()) {
    const device = window.PBMailDevice, api = vault();
    if (typeof device?.tresorKopie !== 'function' || typeof api?.tresorZustand !== 'function') return 0;
    if (window.PBAkte?.imRahmen?.()) return 0;
    let z; try { z = await api.tresorZustand({}); } catch { return 0; }
    if (!(z?.offen && z.eingezogen && z.pruefung === 'PASST')) return 0;
    const offen = katalog().filter(r => ausDemPostfach(r) && !r.tresorKopie && !r.papierkorb && !(r.tresorKopieFehler > jetzt - DAY)
      && (r.mailRemotes || []).some(l => l?.account && l.uid != null && !['trash', 'spam'].includes(l.role))).sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, NACHZUG);
    let n = 0;
    for (const r of offen) {
      const l = r.mailRemotes.find(x => x?.account && x.uid != null && !['trash', 'spam'].includes(x.role));
      try {
        const e = await device.tresorKopie({ account: l.account, folder: l.folder, validity: l.validity, uid: l.uid, name: dateiName(r), datum: Number(r.date) || 0, auszug: String(r.snippet || r.summary || '').slice(0, 1000) });
        if (!e?.id || !KOPIE.test(String(e.verweis || ''))) throw new Error('TRESOR_EINTRAG_UNGUELTIG');
        r.tresorKopie = { id: e.id, verweis: e.verweis, sha256: e.sha256 || '', groesse: Number(e.groesse) || 0 }; delete r.tresorKopieFehler; n++;
      } catch (err) {
        if (/APP_OFFLINE|TRESOR_GESPERRT/.test(String(err?.code || err?.message || ''))) break;
        r.tresorKopieFehler = jetzt;
      }
      try { if (typeof idbPut === 'function') await idbPut('catalog', r); } catch { /* bleibt bis zum Neustart */ }
    }
    return n;
  }

  let laeuft = null;
  /** Räumt auf (unter der Sperre): Sterne für Übernommenes, abgelaufene Newsletter in den Papierkorb (auch beim Anbieter),
   *  abgelaufene Kopien im Papierkorb endgültig weg, Kopien im Fach nachziehen. */
  function aufraeumen(jetzt = Date.now()) {
    if (laeuft) return laeuft;
    laeuft = (async () => {
      // Ohne die Marken der anderen Apps (Tresor gesperrt oder fern) wird nichts gelöscht.
      if (!(await markenLesen())) return { korb: 0, newsletter: 0, uebersprungen: 'tresor' };
      const sperre = await sperreNehmen();
      if (!sperre) return { korb: 0, newsletter: 0, uebersprungen: 'sperre', wer: letzteSperre?.wer || '' };
      try {
        let geaendert = 0;
        for (const r of katalog()) {
          if (!ausDemPostfach(r)) continue;
          // Übernommen (Akte, Übergabe, Marke im Tresor), aber noch ohne Stern: Stern setzen – auch beim Anbieter.
          if (uebernommen(r) && !r.mailStar) { await sternSetzen(r); geaendert++; }
          // Erst nachträglich markiert: raus aus dem Papierkorb, nur noch hier.
          if (r.papierkorb && r.papierkorbGrund && behalten(r)) { delete r.papierkorb; delete r.papierkorbGrund; r.mailNurHier = r.mailNurHier || jetzt; geaendert++;
            try { if (typeof idbPut === 'function') await idbPut('catalog', r); } catch { /* bleibt bis zum Neustart */ } }
        }
        const p = plan(katalog(), jetzt);
        // Abgelaufene Newsletter: beim Anbieter in dessen Papierkorb (Klaus 09.12.: ohne Rückfrage, dort zurückholbar), hier in den
        // Papierkorb von Private Brain – wiederherstellbar wie jede gelöschte Mail.
        if (p.newsletter.length && window.PBMailIndex?.trash) { try { await PBMailIndex.trash(p.newsletter.filter(r => r.mailMessageId && (r.mailRemotes || []).length), 'ablauf'); } catch { /* beim Anbieter später */ } }
        for (const r of p.newsletter) { inDenKorb(r, jetzt, 'newsletter'); try { if (typeof idbPut === 'function') await idbPut('catalog', r); } catch { /* bleibt */ } }
        for (const r of p.korb) await wegNehmen(r);
        // Was beim letzten Mal nicht gelöscht werden konnte (Tresor zu), jetzt nachholen.
        const reste = laden(KOPIEN_WEG, []), bleiben = [];
        for (const v of Array.isArray(reste) ? reste : []) if (!(await kopieLoeschen(v))) bleiben.push(v);
        merken(KOPIEN_WEG, bleiben);
        for (const r of katalog()) if (r.tresorKopie) await kopieAbgleichen(r);
        const neu = await kopienNachziehen(jetzt);
        if (geaendert || p.korb.length || p.newsletter.length || neu || reste.length !== bleiben.length) nachziehen();
        return { korb: p.korb.length, newsletter: p.newsletter.length, kopien: neu };
      } finally { await sperreFreigeben(sperre); }
    })().finally(() => { laeuft = null; });
    return laeuft;
  }

  // ---------- Bedienung: Zeile mit der Frist (Papierkorb-Ansicht, Aufräumen) ----------
  function datum(ms) { return ms ? new Date(ms).toLocaleDateString(document.documentElement.lang || 'de', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''; }
  /** Kleiner Hinweis an einer Zeile im Papierkorb: „im Papierkorb bis 16.12.2026“. */
  const korbMarke = r => { const ende = korbEnde(r); return ende ? t('korbBis', { d: datum(ende) }) : ''; };
  function hilfeKnopf(text) {
    const wrap = document.createElement('span'); wrap.className = 'pb-aufbewahrung-hilfe';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pb-help-toggle'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', t('hilfe'));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    const c = document.createElementNS(svg.namespaceURI, 'circle'); c.setAttribute('cx', '12'); c.setAttribute('cy', '12'); c.setAttribute('r', '9');
    const l = document.createElementNS(svg.namespaceURI, 'path'); l.setAttribute('d', 'M12 10v7m0-10v.01'); svg.append(c, l); b.append(svg);
    const p = document.createElement('p'); p.className = 'pb-help-content pb-aufbewahrung-erklaerung'; p.hidden = true; p.textContent = text;
    b.onclick = () => { p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); };
    return { knopf: b, text: p };
  }
  /** „Gelöschte Mails bleiben [7 Tage] im Papierkorb …“ mit Wahl 7/14/30 und ⓘ. */
  function einstellungZeile() {
    const box = document.createElement('div'); box.className = 'pb-aufbewahrung'; box.dataset.mailAufbewahrung = 'korb';
    const zeile = document.createElement('div'); zeile.className = 'pb-aufbewahrung-zeile';
    const satz = document.createElement('span'); satz.className = 'pb-aufbewahrung-satz';
    const wahl = document.createElement('select'); wahl.dataset.mailKorbTage = '1'; wahl.setAttribute('aria-label', t('korbZeile', { n: '' }).replace(/\s+/g, ' ').trim());
    for (const n of TAGE_ERLAUBT) { const o = document.createElement('option'); o.value = String(n); o.textContent = t('tage', { n }); wahl.append(o); }
    wahl.value = String(korbTage());
    const zeichnen = () => { satz.textContent = t('korbZeile', { n: korbTage() }); };
    wahl.onchange = () => { korbTageSetzen(wahl.value); zeichnen(); nachziehen(); };
    zeichnen();
    const h = hilfeKnopf(t('korbHilfe'));
    zeile.append(satz, wahl, h.knopf); box.append(zeile, h.text);
    return box;
  }

  // Eigenes kleines Aussehen (die Datei läuft auch in den Klonen der Akten, ohne eigene CSS-Datei). Text bricht um, nie über den Rand.
  if (!document.getElementById('pb-aufbewahrung-stil')) {
    const st = document.createElement('style'); st.id = 'pb-aufbewahrung-stil';
    st.textContent = '.pb-aufbewahrung{flex:1 1 100%;min-width:0;max-width:100%;font-size:12px;color:var(--mut,inherit)}'
      + '.pb-aufbewahrung-zeile{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}'
      + '.pb-aufbewahrung-satz{flex:1 1 12em;min-width:0;overflow-wrap:anywhere}'
      + '.pb-aufbewahrung select{font-size:12px;min-height:26px;max-width:100%}'
      + '.pb-aufbewahrung .pb-help-toggle{width:26px;height:26px;min-height:26px;padding:3px;flex:0 0 auto;background:none;border:0;color:inherit}'
      + '.pb-aufbewahrung .pb-help-toggle svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}'
      + '.pb-aufbewahrung-erklaerung{margin:4px 0 0;overflow-wrap:anywhere}'
      + '.pb-aufbewahrung-oeffnen{display:flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:100%;overflow-wrap:anywhere}'
      + '.pb-aufbewahrung-oeffnen>span{flex:1 1 14em;min-width:0}';
    (document.head || document.documentElement).append(st);
  }
  // ---------- Punkt 5: Mail gezielt öffnen (Auftrag einer anderen Pro-App) ----------
  // Vertrag docs/MAIL-AUFBEWAHRUNG.md: Android-Intent an Private Brain Pro mit String-Extra fp_oeffnen =
  // {"art":"mail","datei":"<Name der .eml im Fach Private Brain>","messageId":"<Message-ID>"}. Geöffnet wird nur – nie gelöscht.
  /** Name, unter dem die Kopie im Inhaltsverzeichnis des Tresors steht (wie PBTresorordner.zeilen). */
  function dateiName(r) {
    let name = String(r.name || '').trim() || 'Eintrag';
    if (r.ext && !name.toLowerCase().endsWith('.' + String(r.ext).toLowerCase())) name += '.' + r.ext;
    return name.slice(0, 255);
  }
  function melden(text) {
    document.querySelectorAll('[data-mail-oeffnen-hinweis]').forEach(n => n.remove());
    const box = document.createElement('div'); box.className = 'note pb-aufbewahrung-oeffnen'; box.setAttribute('role', 'status'); box.dataset.mailOeffnenHinweis = '1';
    const satz = document.createElement('span'); satz.textContent = text;
    const zu = document.createElement('button'); zu.type = 'button'; zu.className = 'ghost'; zu.textContent = t('schliessen'); zu.onclick = () => box.remove();
    box.append(satz, zu);
    (document.getElementById('mailWorkspace') || document.body).prepend(box);
    return text;
  }
  const warten = ms => new Promise(r => setTimeout(r, ms));
  /** Öffnet die Mail eines Auftrags. Ergebnis: 'postfach' | 'kopie' | 'weg' | 'fehlt' | 'ungueltig'. */
  async function mailOeffnen(auftrag) {
    let a = null;
    try { a = typeof auftrag === 'string' ? JSON.parse(auftrag) : auftrag; } catch { a = null; }
    const messageId = typeof a?.messageId === 'string' ? a.messageId.trim().slice(0, 998) : '';
    const datei = typeof a?.datei === 'string' ? a.datei.trim().slice(0, 255) : '';
    try { window.PBWorkspace?.navigate?.('mail'); } catch { /* Seite bleibt */ }
    if (!a || a.art !== 'mail' || (!messageId && !datei && !a.id && !a.verweis)) { melden(t('oeffnenUngueltig')); return 'ungueltig'; }
    // Reihenfolge (Vertrag mit BookLedgerPro): Message-ID, Kennung der Zeile (Kopie oder Katalog), Verweis, Dateiname.
    const id = typeof a?.id === 'string' ? a.id.trim().slice(0, 80) : '', verweis = typeof a?.verweis === 'string' ? a.verweis.trim().slice(0, 1000) : '';
    const r = (messageId && katalog().find(x => x.mail && x.mailMessageId === messageId))
      || (id && katalog().find(x => x.mail && (x.hash === id || x.tresorKopie?.id === id)))
      || (verweis && katalog().find(x => x.mail && x.tresorKopie?.verweis === verweis))
      || (datei && katalog().find(x => x.mail && dateiName(x) === datei)) || null;
    if (!r) { const weg = begraben(messageId); melden(t(weg ? 'oeffnenWeg' : 'oeffnenFehlt')); return weg ? 'weg' : 'fehlt'; }
    const orte = r.papierkorb ? [] : (r.mailRemotes || []).filter(l => l && l.account && !['trash', 'spam'].includes(l.role));
    if (orte.length) {
      for (let i = 0; !window.PBLiveMail?.openRemote && i < 30; i++) await warten(200);
      // Das Postfach startet beim Öffnen der Seite von selbst; erst danach die Mail öffnen (wie der Rückweg in akte.js).
      for (let i = 0; i < 30 && !(document.querySelector('.live-mail [data-live-uid]') && !document.querySelector('.live-mail[aria-busy]')); i++) await warten(200);
      for (const l of orte) {
        try {
          if (await window.PBLiveMail?.openRemote?.({ account: l.account, folder: l.folder, validity: l.validity, uid: l.uid, messageId: r.mailMessageId || '', subject: r.name, from: r.mail?.from || '', date: r.date }))
            return 'postfach';
        } catch { /* nächster Ort, sonst die Kopie */ }
      }
    }
    melden(r.papierkorb ? t('oeffnenKorb', { d: datum(korbEnde(r)) }) : t('oeffnenKopie'));
    try { await window.openFile?.(r.hash); } catch { /* der Satz steht da */ }
    return 'kopie';
  }
  // Aufträge über Android (ProShare): beim Start abholen, danach über das Ereignis. Derselbe Auftrag gilt nur einmal.
  (() => {
    const plugin = window.Capacitor?.Plugins?.ProShare;
    if (typeof plugin?.oeffnenAbholen !== 'function') return;
    let zuletzt = '', zuletztAm = 0;
    const nehmen = auftrag => {
      if (typeof auftrag !== 'string' || !auftrag) return;
      if (auftrag === zuletzt && Date.now() - zuletztAm < 3000) return;
      zuletzt = auftrag; zuletztAm = Date.now();
      // Katalog und Postfach brauchen einen Moment nach dem Start.
      void (async () => { for (let i = 0; (typeof db === 'undefined' || !db) && i < 50; i++) await warten(200); await mailOeffnen(auftrag); })();
    };
    plugin.addListener?.('oeffnen', e => { void plugin.oeffnenAbholen().catch(() => null); nehmen(e?.auftrag); });
    const start = () => void plugin.oeffnenAbholen().then(r => nehmen(r?.auftrag)).catch(() => {});
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  })();

  // Täglich und beim Öffnen: abgelaufene Kopien endgültig weg (ohne Seite nichts).
  function spaeter() { void aufraeumen().catch(() => {}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(spaeter, 8000), { once: true });
  else setTimeout(spaeter, 8000);
  setInterval(spaeter, 60 * 60 * 1000);

  window.PBMailAufbewahrung = Object.freeze({
    DAY, TAGE_AB_WERK, TAGE_ERLAUBT, NEWSLETTER_TAGE, istNewsletter, newsletterEnde, behalten, vermerken, markenLesen, mailOeffnen, dateiName, korbTage, korbTageSetzen, korbEnde, korbMarke, inDenKorb, wiedergefunden, zurueckholen, sternSetzen, kopienNachziehen,
    grabsteinSetzen, begraben, wegNehmen, nachziehen, plan, aufraeumen, einstellungZeile, t
  });
})();
