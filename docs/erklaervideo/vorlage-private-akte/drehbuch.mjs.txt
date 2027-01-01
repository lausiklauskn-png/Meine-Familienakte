// Drehbuch des Erklärvideos Private Akte. Jede Szene ist eine Funktion; FOLGE ist die Reihenfolge im Film.
// Eröffnung (Klaus 2027-01-01): Titel, dann „Was kann die Private Akte?“ — sieben Punkte, jeder allein und groß, einer
// nach dem anderen; am Ende stehen alle sieben ruhig als Übersicht. Danach beginnt das Handbuch: zehn Kapitel.
export const SZENEN = {};

// Die sieben Punkte der Eröffnung: [Zeichen, Wort, kurze Zeile]
export const PUNKTE = [
  ['🗂️', 'Ein Ort', 'Unterlagen, Termine, Post und Geld'],
  ['📥', 'Ablegen', 'Die App liest jeden Brief selbst'],
  ['🔎', 'Finden', 'Ein Wort, der Sinn oder gesprochen'],
  ['📁', 'Akten', 'Ordnen sich selbst · lesen · markieren'],
  ['👛', 'Portemonnaie', 'Bon fotografieren, Einkäufe, Fragen'],
  ['🗓️', 'Kalender', 'Termine, Fristen, Notizen'],
  ['🔒', 'Sicher', 'Ohne Konto, ohne Cloud, verschlüsselt'],
];
// Die Kapitel des Films: [Zeichen, Titel der Karte, Zeile der Karte, kurzer Name für die Kapitelleiste des Abspielers].
// Aus dem kurzen Namen wird die feste Kennung (ein-ort, ablegen, finden, akten, lesen, portemonnaie, kalender, postfach, sicher,
// co-pilot). Jedes Kapitel gehört zu einer Seite oder Funktion der App und ist für sich verständlich (Klaus 2027-01-01: die Apps
// zeigen später je Seite nur das passende Kapitel): es beginnt mit seinem Schild auf der Startseite und endet ruhig.
export const KARTEN = [
  ['🗂️', 'Alles an einem Ort', 'Unterlagen, Termine, Post und Geld', 'Ein Ort'],
  ['📥', 'Ablegen', 'Datei hinein, die App liest den Text', 'Ablegen'],
  ['🔎', 'Finden', 'ein Wort, der Sinn oder gesprochen', 'Finden'],
  ['📁', 'Akten ordnen sich selbst', 'nach Person, Bereich und Firma', 'Akten'],
  ['🖍️', 'Lesen und Markieren', 'im Dokument suchen, das Original bleibt', 'Lesen'],
  ['👛', 'Portemonnaie', 'Bon fotografieren, Einkäufe, Fragen', 'Portemonnaie'],
  ['🗓️', 'Kalender und Fristen', 'Termine, Notizen und die Glocke', 'Kalender'],
  ['📬', 'Postfach', 'E-Mails lesen, Anhänge in die Akte legen', 'Postfach'],
  ['🔒', 'Sicher auf deinem Gerät', 'ohne Konto, ohne Cloud, Sicherung verschlüsselt', 'Sicher'],
  ['✨', 'Co-Pilot', 'Fragen an eine KI — Namen und Nummern bleiben verdeckt', 'Co-Pilot'],
];
export const KAPITEL = ['Überblick', ...KARTEN.map(k => k[3])];
const NR = Object.fromEntries(KARTEN.map((k, i) => [k[3], i + 1]));   // Kapitel nach seinem kurzen Namen

const tag = iso => iso.split('-').reverse().join('.');

// ── Vor der Aufnahme (nicht im Bild): die Akte mit dem erfundenen Bestand füllen ──
export async function VORHER(S) {
  const { LISTE } = S;
  const briefe = LISTE.briefe.filter(b => !b.live && !b.post).sort((a, b) => a.datum < b.datum ? -1 : 1).map(b => ({ ...b, ...S.datei(b.datei) }));
  await S.inApp(async ([briefe, person]) => {
    const T = PrivateAkteTresor, H = T.haushalt, tagD = iso => iso.split('-').reverse().join('.');
    const HEUTE = Date.now(), am = iso => { window.__zurueck = Math.max(0, HEUTE - new Date(iso + 'T09:30:00').getTime()); };   // Uhr zurückstellen: abgelegt zwei Tage nach dem Brief
    const plus = (iso, n) => new Date(new Date(iso + 'T12:00:00').getTime() + n * 864e5).toISOString().slice(0, 10);
    localStorage.setItem('pa_tipps_aus_v1', '1');                      // am Finger gibt es keine Tooltips
    am('2021-06-03');
    const pid = await T.akten.personAnlegen(person.name, 'ich');
    localStorage.setItem('familienakte-ich-v1', pid);                  // „Wem gehört dieses Handy?“ ist beantwortet
    const ids = {};
    for (const b of briefe) {
      am(plus(b.datum, 2));
      const f = new File([Uint8Array.from(atob(b.b64), c => c.charCodeAt(0))], b.datei, { type: 'application/pdf' });
      const t = await T.textLesen(f);
      const d = await T.ablegen(f, { bereich: b.bereich, datum: b.datum, titel: `${b.art} · ${b.absender} · ${tagD(b.datum)}`,
        notiz: `Dokumentart: ${b.art} · Absender: ${b.absender}${b.betrag ? ` · Betrag: ${b.betrag} €` : ''}${b.frist ? ` · Frist: ${tagD(b.frist)}` : ''}`, text: t.text });
      await T.akten.zuordnen(d.id, { akten: [], personen: [pid], absender: b.absender });
      ids[b.datei] = d.id;
    }
    // Fristen und Termine aus den Briefen
    am('2027-01-08');
    const K = T.kalender;
    await K.anlegen({ titel: 'Zahnarzt: Rechnung überweisen (89,40 €)', tag: '2027-01-18', zeit: null, art: 'deadline', docId: ids['Zahnarzt-Rechnung.pdf'] });
    await K.anlegen({ titel: 'Vorsorgeuntersuchung Dr. Sonnberg', tag: '2027-01-21', zeit: '09:30', art: 'task', docId: ids['Praxis-Terminbestaetigung.pdf'] });
    await K.anlegen({ titel: 'Steuerbescheid: Einspruch möglich bis', tag: '2027-01-25', zeit: null, art: 'deadline', docId: ids['Steuerbescheid-2025.pdf'] });
    await K.anlegen({ titel: 'Kfz-Versicherung wird abgebucht', tag: '2027-01-15', zeit: null, art: 'task', docId: ids['Kfz-Versicherung-Beitrag-2027.pdf'] });
    // Portemonnaie: Anfang am 1. Januar, dann ein paar Buchungen
    am('2027-01-01');
    const konto = await H.start({ barCent: 8000, konten: [{ id: null, cent: 184000 }], geschaetzt: true });
    const buchungen = [
      ['2027-01-02', konto, -67000, 'Miete Hausverwaltung Lindenhof', 'wohnen'],
      ['2027-01-04', konto, -6050, 'Stadtwerke Musterstadt Abschlag', 'wohnen'],
      ['2027-01-04', konto, 218460, 'Gehalt Beispiel GmbH', ''],
      ['2027-01-05', konto, 6000, 'Krankenkasse Beispielland Bonus', ''],
      ['2027-01-07', konto, -3146, 'Markt Beispiel', 'lebensmittel'],
      ['2027-01-08', H.BAR, -1295, 'Apotheke am Markt', 'gesundheit'],
      ['2027-01-09', konto, -5820, 'Tankstelle Beispiel', 'auto'],
      ['2027-01-11', H.BAR, -680, 'Bäckerei Sonnenschein', 'lebensmittel'],
    ];
    for (const [tagB, wo, cent, titel, fach] of buchungen) { am(tagB); const r = await H.eintragen({ wo, cent, titel, am: tagB, ...(fach ? { fach } : {}) }); window.__letzte = r; }
    await H.lernen('Markt Beispiel', 'lebensmittel');                 // wie nach „immer Lebensmittel“ für diesen Laden
    window.__zurueck = 0;
    return ids;
  }, [briefe, LISTE.person]);
  await S.appLaden();
  await S.fest(1500);
}

// Hinter der Kapitelkarte: Fenster und Werkzeuge schließen, zur Startseite
async function heim(S) {
  const app = S.app();
  await app.evaluate(async () => {
    const klick = s => { const e = document.querySelector(s); if (e) e.click(); return !!e; };
    for (let i = 0; i < 4; i++) { if (!(klick('.cp [data-c=zu]') | klick('#vollbild [data-a=dok-zu]') | klick('#rahmenort [data-a=rahmen-zu]') | klick('#fensterort [data-a=zu]') | klick('#menueort [data-a=lm-zu]'))) break; await new Promise(r => setTimeout(r, 350)); }
    const leer = document.querySelector('main [data-a=suche-leer]'); if (leer) leer.click();
    const start = [...document.querySelectorAll('nav button')].find(b => /^Start/.test(b.textContent.trim())); if (start) start.click();
    await new Promise(r => setTimeout(r, 300));
    for (const k of ['unt', 'kal']) if (klick(`main [data-a=ak][data-k=${k}][aria-expanded=true]`)) await new Promise(r => setTimeout(r, 250));   // Aufgeklapptes im Aktenschrank wieder zu
    window.scrollTo(0, 0); (document.scrollingElement || document.documentElement).scrollTop = 0; const m = document.getElementById('main'); if (m) m.scrollTop = 0;
  });
  await S.fest(500);
}
// Kapitelanfang: Karte herein, dahinter aufräumen, Karte weg
async function kapitelAnfang(S, name, vor) {
  const nr = NR[name], [zeichen, titel, zeile] = KARTEN[nr - 1];
  await S.text(''); await S.handWeg();
  await S.page.evaluate(([n, t, z]) => B.kapitelKarte(n, t, z, 'wisch', 500), [zeichen, titel, zeile]);
  await S.marke('kapitel:' + nr);          // die Karte steht ganz da: hier landet der Sprung aus der Kapitelleiste
  const t0 = Date.now();
  await heim(S); if (vor) await vor();
  await S.kapitel(zeichen, titel);
  await S.warte(Math.max(200, 2000 - (Date.now() - t0)));   // jede Kapitelkarte steht etwa gleich lang
  await S.kartenWeg('wischHoch');
}

// Die Titelkarte steht schon ganz da, wenn die Aufnahme beginnt: das erste Bild des Films ist der Titel.
export async function VORSPANN(S) {
  await S.karte(await S.page.evaluate(() => B.titel('Private Akte <span>Pro</span>', 'Alle Unterlagen an einem Ort — auf deinem Gerät')), 'ohne', null, 1500);
  await S.fest(1500);
}

const FRAGE = 'Was kann die Private Akte?';
SZENEN.anfang = async S => {
  await S.marke('kapitel:0');
  await S.warte(2600);
  if (S.dev) {   // beim Bauen: drei Standbilder statt der ganzen Folge
    for (const i of [0, 4]) { const [z, t, u] = PUNKTE[i]; await S.karte(`<div class="punktnr">${i + 1} von 7</div><div class="frage auf">${FRAGE}</div><div class="sym auf">${z}</div><h1 class="auf">${t}</h1><p class="auf">${u}</p>`, 'blende', null, 900, 'folie'); await S.fest(900); await S.foto('punkt' + (i + 1)); }
    await S.karte(`<h1 class="auf">${FRAGE}</h1><div class="raster">${PUNKTE.map(([z, t]) => `<div class="auf"><div class="z">${z}</div><b>${t}</b></div>`).join('')}</div>`, 'blende', null, 900, 'uebersicht'); await S.fest(1600); await S.foto('uebersicht');
    return;
  }
  await S.page.evaluate(([f, p]) => B.eroeffnung(f, p, 2400, 5600), [FRAGE, PUNKTE]);
};

SZENEN.ort = async S => {
  const { tippe, zeige, text, warte } = S;
  await kapitelAnfang(S, 'Ein Ort');
  await text('Die Startseite: der <b>Aktenschrank</b> — alles Wichtige auf einen Blick');
  await warte(900);
  await S.nah(await S.umriss('main [data-a=ak]'), { rand: 44 });
  for (const k of ['kal', 'mail', 'eingang', 'geld', 'unt']) await zeige(`main [data-a=ak][data-k=${k}]`, { halten: 800, fy: 0.75, rollen: false });
  await S.handWeg(); await S.fern();
  await text('Darunter die <b>Bereiche</b> — ein Tipp öffnet den Ordner');
  await tippe('main [data-a=echt-bereich][data-k="Haus & Wohnung"]', { nachher: 1500 });
  await S.foto('bereich');
  await warte(1200);
  await text('Der <b>Baum</b> zeigt alle Werkzeuge: Scanner, Organizer, Kalender, Portemonnaie');
  await tippe(await S.knopf('nav', /^Baum/), { nachher: 1500 });
  await S.handWeg(); await warte(2300);
};

SZENEN.ablegen = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 'Ablegen');
  await text('Ein neuer Brief? <b>Importieren</b> — oben rechts');
  await tippe('#kopfknoepfe [data-a=import]', { nachher: 1000 });
  await S.waehleDatei('#fensterort [data-a=echt-neu]', 'Stadtwerke-Jahresabrechnung-Strom-2026.pdf');
  await S.warteAuf('#fensterort input[name=bereich]');
  await text('<b>Bereich</b> wählen, Person anhaken — mehr braucht es nicht');
  await tippe('#fensterort input[name=titel]', { nachher: 200 });
  await page.keyboard.press('Control+A');
  await S.tippeText(null, 'Jahresabrechnung Strom 2026', { pause: 45 });
  await S.tippeText('#fensterort input[name=bereich]', 'Haus & Wohnung', { pause: 45 });
  await tippe('#fensterort label.wahlchip', { nachher: 500 });
  await S.tippeText('#fensterort input[name=zabs]', 'Stadtwerke Musterstadt', { pause: 40 });
  await S.foto('form');
  await tippe('#fensterort button[type=submit]', { nachher: 300 });
  await text('Die App <b>liest den Text selbst</b> — auf dem Gerät, ohne Internet');
  await S.handWeg();
  await app.waitForFunction(() => !document.querySelector('#fensterort form[data-form]') || /abgelegt|liegt/i.test(document.getElementById('toast')?.textContent || ''), null, { timeout: 60000 }).catch(() => {});
  await S.fest(900); await S.foto('abgelegt');
  await S.nah(await S.rect('#toast'), { rand: 70, halten: 2300 }); await S.fern(700);
};

SZENEN.finden = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 'Finden');
  // 1 · Ein Wort aus dem Brief
  await text('Ein <b>Wort aus einem Brief</b> genügt — schon beim Tippen kommen Vorschläge');
  await S.tippeText('main input[name=q]', 'Zählerstand', { pause: 90 });
  await S.fest(700); await S.foto('vorschlag');
  await S.handWeg();
  await S.nah(await S.umriss('main input[name=q], #suchvor'), { rand: 46, halten: 2300 }); await S.fern();
  // 2 · Sprechen. Die Erkennung ist gestellt (aufnahme.mjs), die Anzeige der App ist echt.
  await text('Oder <b>sprechen</b>: das Mikrofon im Suchfeld');
  await tippe('main [data-a=suche-leer]', { nachher: 500 });
  await tippe('main [data-a=suche-mikro]', { nachher: 700 });
  await S.handWeg();
  await text('„<b>Steuerbescheid</b>“ — die App schreibt mit und schlägt schon vor');
  for (const t of ['Steuer', 'Steuerbescheid']) { await S.sag(t, false); await S.fest(S.dev ? 120 : 650); }
  await S.sag('Steuerbescheid', true);
  await S.fest(800); await S.foto('gesprochen');
  await S.nah(await S.umriss('main input[name=q], #suchvor'), { rand: 46, halten: 2300 }); await S.fern();
  // 3 · Suche nach Bedeutung: einmal Ja, dann kommt ein Sprachmodell aufs Gerät. Im Film lädt die App die echten Dateien
  //     von einer Kopie (aufnahme.mjs); geprüft und gerechnet wird echt.
  await text('<b>Finden</b> zeigt alle Treffer — und fragt einmal nach der Suche nach Bedeutung');
  await tippe('main form.suche button[type=submit]', { nachher: 1500 });
  await S.handWeg(); await S.foto('treffer');
  if (!S.mitModell) { console.log('    (Sprachmodell fehlt: _roh/modell — die Suche nach Bedeutung ist ausgelassen)'); await warte(2500); return; }
  await S.nah(await S.rect('#bed-frage'), { rand: 40, halten: 3000 });
  await tippe('#bed-frage [data-a=bed-ja]', { nachher: 300 });
  await S.handWeg();
  await text('Einmal <b>Ja</b>: ein Sprachmodell kommt aufs Gerät — danach rechnet es ohne Internet');
  await app.waitForSelector('#bedort progress', { timeout: 20000 }).catch(() => {});
  await S.foto('laden');
  // Das Ende des Ladens kommt nicht in den Film: die Anzeige der App zählt dort über ihre eigene Gesamtangabe hinaus
  // („151 MB von rund 139 MB“) und steht still, bis alle Dateien geprüft sind (README: Beim Drehen gefunden).
  await app.waitForFunction(() => { const p = document.querySelector('#bedort progress'); return !p || p.value >= 90; }, null, { timeout: 180000, polling: 50 });
  await S.auslassen(() => app.waitForFunction(() => !document.querySelector('#bedort progress'), null, { timeout: 180000, polling: 50 }), { vor: 0, nach: 0.05 });
  await S.fest(600); await S.foto('geladen');
  await S.fern(600);
  await text('Beim ersten Mal liest die App <b>alle Unterlagen</b> — das merkt sie sich');
  await warte(S.dev ? 300 : 4200);   // so lange steht der Satz; dauert das erste Lesen länger, kommt der Rest der Wartezeit nicht in den Film
  await S.auslassen(() => app.waitForFunction(() => !/Sucht|läuft/.test(document.querySelector('#bedort')?.textContent || ''), null, { timeout: 600000 }));
  await S.fest(1200);
  await text('Jetzt anders gefragt: <b>„Was hat die Zahnbehandlung gekostet?“</b>');
  await tippe('main [data-a=suche-leer]', { nachher: 400 });
  await S.tippeText('main input[name=q]', 'Was hat die Zahnbehandlung gekostet?', { pause: 60 });
  await tippe('main form.suche button[type=submit]', { nachher: 900 });
  await S.handWeg();
  await app.waitForSelector('#sinn-treffer', { timeout: 120000 });
  await app.waitForFunction(() => !/Sucht|läuft/.test(document.querySelector('#bedort')?.textContent || ''), null, { timeout: 120000 });
  await S.fest(900); await S.foto('sinn');
  await text('„Zahnbehandlung“ steht in keinem Brief — gefunden ist die <b>Rechnung vom Zahnarzt</b>');
  await S.nah(await S.rect('#sinn-treffer'), { rand: 30, halten: 3600 }); await S.fern(800);
};

SZENEN.akten = async S => {
  const { tippe, zeige, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 'Akten', async () => { await app.evaluate(() => { const a = [...document.querySelectorAll('nav button')].find(b => /^Akten/.test(b.textContent.trim())); a && a.click(); }); });
  await text('<b>Akten</b> ordnen sich von selbst: erst die Person, dann die Gruppe');
  await warte(2000);
  const P = 'main [data-a=akte-auf][data-id="p:PER-000001';
  await tippe(`${P}|r:Versicherungen"]`, { nachher: 1300 });
  await text('Darunter steht <b>jede Firma</b> mit ihren Briefen');
  await S.foto('firmen'); await warte(2200);
  await tippe(`${P}|r:Fahrzeuge"]`, { nachher: 1200 });
  await text('Sogar das <b>Kennzeichen</b> erkennt die Akte — alles zum Auto liegt zusammen');
  await tippe('main [data-a=akte-auf][data-id*="MUAB2027"]', { nachher: 1500 });
  await S.foto('auto'); await warte(1200);
  await text('Das <b>Auge</b> öffnet den Steckbrief: Absender, Betrag, Datum — in einem Satz');
  await tippe('main [data-a=echt-auge]', { nachher: 1400 });
  await S.handWeg(); await S.foto('steckbrief');
  await S.nah(await S.rect('main .esteckbrief .ekurz'), { rand: 90, halten: 2800 }); await S.fern(600);
};

SZENEN.lesen = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 'Lesen', async () => {
    await app.evaluate(() => { const a = [...document.querySelectorAll('nav button')].find(b => /^Akten/.test(b.textContent.trim())); a && a.click(); });
    await S.fest(600);
    await app.evaluate(() => { const k = document.querySelector('main [data-a=akte-auf][data-id*="MUAB2027"]') || document.querySelector('main [data-a=akte-auf][data-id$="r:Fahrzeuge"]'); k && k.click(); });
    await S.fest(600);
  });
  await text('Ein Tipp auf die Unterlage, dann <b>Lesen, suchen, markieren</b>');
  const id = await app.evaluate(async () => (await PrivateAkteTresor.liste()).find(d => /Autohaus/.test(d.titel)).id);
  await tippe(`main [data-a=echt-auf][data-id="${id}"]`, { nachher: 1300, fx: 0.35 });
  await tippe(`main [data-a=leser][data-id="${id}"]`, { nachher: 800 });
  await app.waitForSelector('#dok [data-a=dok-zu]', { timeout: 30000 }); await S.fest(2500);
  await S.handWeg();
  await text('Die <b>Dokumentansicht</b>: lesen, blättern — und im Text suchen');
  await warte(1800);
  await S.tippeText('#dok input[placeholder="Im Dokument suchen"]', 'Rechnungsbetrag', { pause: 80 });
  await page.keyboard.press('Enter'); await app.waitForSelector('#dok .lesermarken .hier', { timeout: 15000 }); await S.fest(900); await S.foto('suche');
  await S.handWeg(); await warte(1600);
  await text('Werkzeug <b>Markieren</b>: mit dem Finger über die Zeile streichen');
  await tippe('#dok [data-a=dok-wz][data-wz=markieren]', { nachher: 900 });
  const m = await S.rect('#dok .lesermarken .hier');
  await S.zieheVon(m.x + 3, m.y + m.h * 0.55, m.w * 3.5, 0, { n: 28, halt: 300 });
  await S.fest(700); await S.foto('markiert');
  await S.handWeg();
  await S.nah({ x: m.x, y: m.y, w: m.w * 3.7, h: m.h }, { rand: 120, halten: 1900 }); await S.fern(600);
  await text('Zurück — das <b>Original bleibt</b>, die Markierung liegt als neue Fassung daneben');
  await tippe('#dok [data-a=dok-zu]', { nachher: 900 });
  await S.handWeg(); await S.fest(600); await S.foto('fassung');
  await S.nah(await S.rect('#toast'), { rand: 70, halten: 2300 }); await S.fern(900);
};

SZENEN.geld = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 'Portemonnaie');
  await text('Das <b>Portemonnaie</b> — oben in der Leiste');
  await tippe('#werkleiste [data-a=bon-start]', { nachher: 1600 });
  await S.handWeg();
  await text('Eingenommen, ausgegeben, übrig — und <b>wofür</b> das Geld ging');
  await S.foto('uebersicht'); await warte(3000);
  await text('<b>Bon fotografieren</b>: die App liest Laden, Betrag und jeden Artikel');
  await S.waehleDatei('#fensterort label[for=pm-bon]', 'bon-markt.jpg');
  await S.handWeg();
  await app.waitForFunction(() => /Bon gezählt/.test(document.querySelector('#fensterort')?.innerText || ''), null, { timeout: 90000 });
  await S.fest(800); await S.foto('bon');
  await S.nah(await S.rect('#hb-meldung'), { rand: 70, halten: 2400 }); await S.fern(600);
  await text('Unter <b>Einkäufe</b> steht jeder Artikel mit seinem Preis');
  await tippe('#fensterort [data-a=pm-fach][data-f=einkaeufe]', { nachher: 1300 });
  await S.handWeg(); await S.foto('einkaeufe'); await warte(2600);
  await text('Oder einfach <b>fragen</b> — die Lupe neben dem Monat');
  await tippe('#fensterort [data-a=hb-frage-auf]', { nachher: 700 });
  await S.tippeText('#hb-frage-feld', 'Wie viel für Lebensmittel?', { pause: 70, rollen: false });
  await page.keyboard.press('Enter'); await S.fest(1500); await S.foto('frage');
  await S.handWeg();
  await S.nah(await S.rect('[data-hb-antwort]'), { rand: 36, halten: 2800 }); await S.fern(700);
};

SZENEN.kalender = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 'Kalender');
  await text('Eine <b>Notiz</b> — getippt oder gesprochen');
  await tippe('#werkleiste [data-a=notiz]', { nachher: 800 });
  const R = await S.rahmen('iframe#rahmen');
  await R.frame.waitForSelector('[data-notiz-eingabe]', { timeout: 60000 }); await S.fest(1500);
  await S.tippeText('[data-notiz-eingabe]', 'Erinnere mich morgen um 9 Uhr, den Zählerstand abzulesen', { pause: 55, in: R });
  await S.handWeg(); await S.fest(900);
  await text('<b>Tag und Uhrzeit</b> erkennt die App selbst');
  await S.foto('erkannt');
  await S.nah(await S.rect('[data-memory-erinnern-datum]', R.sel), { rand: 150, f: 1.5, halten: 2600 }); await S.fern();
  await tippe('[data-notiz-speichern]', { in: R, nachher: 1500 });
  await S.foto('gespeichert'); await warte(1200);
  await tippe('[data-notiz-fertig]', { in: R, nachher: 900 });
  await S.handWeg();
  await text('Der <b>Kalender</b> zeigt alles: Termine, Fristen aus Briefen, Erinnerungen');
  await S.fest(800); await S.foto('kalender');
  for (const tag of ['2027-01-15', '2027-01-18', '2027-01-21', '2027-01-25']) await zeige(`[data-mk-tag="${tag}"]`, { in: R, halten: 700, fy: 0.7, rollen: false });
  await S.handWeg(); await warte(1200);
  await text('Zurück in der Akte: die <b>Glocke</b> sammelt, was ansteht');
  await tippe('#rahmenort [data-a=rahmen-zu]', { nachher: 1200 });
  await tippe('#kopf [data-a=glocke]', { nachher: 1000 });
  await S.handWeg(); await S.foto('glocke');
  await S.nah(await S.umriss('.gzeile'), { rand: 40, halten: 2700 }); await S.fern(600);
};

// Das kleinste sichtbare Element eines Bereichs, dessen Text das Wort enthält, bekommt eine Marke (für tippe/zeige)
async function markiere(R, bereich, wort, name) {
  const ok = await R.frame.evaluate(([b, w, n]) => { let best = null;
    for (const e of document.querySelectorAll(b + ' *')) if (e.getClientRects().length && (e.textContent || '').includes(w) && (!best || best.contains(e))) best = e;
    if (best) best.dataset.film = n; return !!best; }, [bereich, wort, name]);
  if (!ok) throw new Error(`nicht gefunden: „${wort}“ in ${bereich}`);
  return `[data-film="${name}"]`;
}

// Das Postfach ist Private Brain Pro im Rahmen der Akte. Mails holt es über das Gerät; im Film sind Konten und Mails
// gestellt (postfach.mjs), die Oberfläche ist die App-Seite aus der Android-App.
SZENEN.post = async S => {
  const { tippe, text, warte } = S;
  await kapitelAnfang(S, 'Postfach');
  if (!S.mitPostfach) { console.log('    (Postfach fehlt: _roh/postfach — Szene ausgelassen)'); return; }
  await text('Die <b>E-Mails</b> — in der Android-App öffnet ein Tipp das Postfach');
  await tippe('main [data-a=ak][data-k=mail]', { nachher: 1200 });
  const R = await S.rahmen('iframe#rahmen');
  await R.frame.waitForSelector('#mailWorkspace [data-live-uid]', { timeout: 60000 });
  await S.fest(2200); await S.handWeg(); await S.foto('postfach');
  await text('Alle Konten und Ordner — das Gerät holt die Mails <b>direkt beim Anbieter</b> ab');
  await warte(3400);
  await text('Eine Mail mit Anhang: die <b>Nebenkostenabrechnung</b>');
  await tippe('[data-live-uid="99"]', { in: R, nachher: 1800 });
  await S.handWeg(); await S.foto('mail');
  await S.nah(await S.rect(await markiere(R, '#mailWorkspace', 'Freundliche Grüße', 'brief'), R.sel), { rand: 110, halten: 2800 }); await S.fern();
  await text('<b>An Private Akte teilen</b> — im Menü der Nachricht');
  await tippe(await markiere(R, '#mailWorkspace', 'Nachrichtenaktionen', 'aktionen'), { in: R, nachher: 1000 });
  await S.foto('aktionen');
  await tippe('[data-live-text=familienakte]', { in: R, nachher: 1500 });
  await S.handWeg(); await R.frame.waitForSelector('[data-akte-fenster] [data-akte-senden]', { timeout: 30000 }); await S.fest(900); await S.foto('fenster');
  await text('Der <b>Anhang</b> ist schon angehakt — nur noch den Bereich wählen');
  await S.nah(await S.rect('[data-akte-fenster]', R.sel), { rand: 26, halten: 1500 });
  await S.tippeText('[data-akte-teil=anhang] [data-akte-bereich]', 'Haus & Wohnung', { in: R, pause: 45, rollen: false });
  await S.foto('bereich');
  await tippe('[data-akte-senden]', { in: R, nachher: 600, rollen: false });
  await S.handWeg();
  await R.frame.waitForSelector('[data-akte-fenster] [data-akte-ergebnis]', { timeout: 60000 }); await S.fest(700); await S.foto('gesendet');
  await text('Die Abrechnung liegt jetzt <b>in der Privaten Akte</b>');
  await warte(3000); await S.fern(700);
  await tippe(await markiere(R, '[data-akte-fenster]', 'Schließen', 'zu'), { in: R, nachher: 700 });
  await text('Zurück in der Akte: sie liegt im Bereich <b>Haus & Wohnung</b>');
  await tippe('#rahmenort [data-a=rahmen-zu]', { nachher: 1200 });
  await tippe('main [data-a=echt-bereich][data-k="Haus & Wohnung"]', { nachher: 1500 });
  await S.handWeg(); await S.foto('inakte');
  await S.nah(await S.umriss('main [data-a=echt-auf].ezeile'), { rand: 60, halten: 2800 }); await S.fern(700);
};

SZENEN.sicher = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  await kapitelAnfang(S, 'Sicher');
  await text('Deine Unterlagen liegen <b>nur auf deinem Gerät</b> — ohne Konto, ohne Cloud');
  await tippe('#kopfknoepfe [data-a=export]', { nachher: 1500 });
  await S.handWeg(); await S.foto('karte'); await warte(2600);
  await text('Die <b>Sicherung</b>: ein Passwort — dann auf SD-Karte oder USB-Stick');
  await tippe('#fensterort [data-a=kopie-neu]', { nachher: 1100 });
  await S.tippeText('#fensterort input[name=p1]', 'Sonnenblume-2027', { pause: 55 });
  await S.tippeText('#fensterort input[name=p2]', 'Sonnenblume-2027', { pause: 45 });
  await S.foto('passwort');
  await tippe('#fensterort button[type=submit]', { nachher: 600 });
  await app.waitForFunction(() => /Notfallschlüssel/.test(document.querySelector('#fensterort')?.innerText || ''), null, { timeout: 90000 });
  await S.handWeg();
  await text('Verschlüsselt gesichert. Der <b>Notfallschlüssel</b> hilft, wenn das Passwort fehlt');
  await S.fest(800); await S.foto('notfall');
  await S.nah(await S.rect('#notfall'), { rand: 130, halten: 2700 }); await S.fern(700);
  await tippe('#fensterort [data-a=notfall-sicher]', { nachher: 1200 });
  await app.evaluate(() => { const z = document.querySelector('#fensterort [data-a=zu]'); z && z.click(); }); await S.fest(600);
  await text('Oben steht es jetzt grün: <b>Backup</b> und Auto-Backup');
  await S.nah(await S.umriss('#einrichten .einr-k'), { rand: 60, f: 1.6 });
  await zeige('main [data-a=einr-tipp][data-id=backup]', { halten: 1900, fy: 0.8, rollen: false });
  await S.handWeg(); await S.fern();
  await S.foto('danach'); await warte(900);
};

SZENEN.copilot = async S => {
  const { tippe, text } = S;
  await kapitelAnfang(S, 'Co-Pilot');
  await text('Der <b>Co-Pilot ✦</b>: Fragen an eine KI — nur wenn du willst');
  await tippe('.cp-stern', { nachher: 2200 });
  await tippe('.cp [data-c=g-voll]', { nachher: 900 });
  await tippe('.cp [data-c=w-kopie]', { nachher: 800 });
  await S.tippeText('#cp-feld', 'Wann muss Anna Beispiel die Zahnarzt-Rechnung bezahlen?', { pause: 45 });
  await tippe('#cp-senden', { nachher: 1800 });
  await S.handWeg();
  await text('<b>Namen und Nummern</b> gehen nur verdeckt hinaus: aus Anna Beispiel wird ⟦NAME-1⟧');
  await S.foto('maske');
  const k = await S.rect('#cp-kopie-text');   // der Text steht links: dorthin, damit er groß genug wird
  await S.nah(k && { x: k.x, y: k.y, w: k.w * 0.58, h: k.h }, { rand: 44, halten: 3600 }); await S.fern(900);
};

SZENEN.schluss = async S => {
  await S.text(''); await S.kapitel('', ''); await S.handWeg();
  await S.marke('schluss');
  await S.karte(await S.page.evaluate(() => `<div class="logo plopp" style="background-image:url(${B.LOGO})"></div><h1 class="auf">Private Akte <span>Pro</span></h1>
    <p class="auf2">ohne Konto · ohne Cloud · deine Unterlagen bleiben auf deinem Gerät</p><div class="adresse auf2">family-projekt.de</div>`), 'irisMitte', null, 5200);
};

// Reihenfolge im Film
export const FOLGE = ['anfang', 'ort', 'ablegen', 'finden', 'akten', 'lesen', 'geld', 'kalender', 'post', 'sicher', 'copilot', 'schluss'];

// Nur zum Bauen (--dev --nur=sinnprobe): welche Fragen beantwortet die Suche nach Bedeutung bei diesem Bestand?
SZENEN.sinnprobe = async S => {
  const app = S.app(), t0 = Date.now();
  // wie nach dem Kapitel „Ablegen“: der Brief der Stadtwerke liegt dann auch in der Akte
  await S.inApp(async b => { const T = PrivateAkteTresor, f = new File([Uint8Array.from(atob(b.b64), c => c.charCodeAt(0))], b.name, { type: 'application/pdf' }); const t = await T.textLesen(f);
    const d = await T.ablegen(f, { bereich: 'Haus & Wohnung', datum: '2027-01-11', titel: 'Jahresabrechnung Strom 2026', notiz: '', text: t.text }); await T.akten.zuordnen(d.id, { akten: [], personen: [], absender: 'Stadtwerke Musterstadt' }); }, S.datei('Stadtwerke-Jahresabrechnung-Strom-2026.pdf'));
  await app.evaluate(async () => { const T = PrivateAkteTresor; await T.bedeutung.laden(); for (;;) { const z = await T.bedeutung.zustand(); if (z.geladen) break; if (z.fehler || !z.laeuft) throw new Error(z.fehler || 'Laden'); await new Promise(r => setTimeout(r, 300)); } });
  console.log(`    geladen nach ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const frage of (process.env.FRAGEN || 'Was kostet mein Wagen?|Wagen|Verdienst|Doktor|Wo wohne ich?|Werkstatt|Einkommen|Fahrzeug|Mein Zuhause|Wie viel verdiene ich?|Was kostet mein Auto?').split('|')) {
    const t1 = Date.now();
    const r = await app.evaluate(async f => { const T = PrivateAkteTresor, l = await T.liste(), stand = l.map(d => d.id + ':' + (d.updatedAt || d.addedAt || '')).join('|');
      const h = await T.bedeutung.suchen(f, stand, { weiter: () => true, zwischen: () => {} }); const dok = new Map(l.map(d => [d.id, d.title || d.titel || d.originalName]));
      let wort = []; try { wort = T.suchen(f, l); } catch { /* ohne */ }
      return { wort: wort.map(id => dok.get(id)), sinn: h.slice(0, 7).map(x => `${x.naehe == null ? ' –  ' : x.naehe.toFixed(2)} ${x.imText ? 'T' : ' '} ${dok.get(x.id)}`) }; }, frage);
    console.log(`  „${frage}“ (${((Date.now() - t1) / 1000).toFixed(1)} s) Wörter: ${r.wort.length ? r.wort.join(' | ') : '—'}\n     ` + r.sinn.join('\n     '));
  }
};
