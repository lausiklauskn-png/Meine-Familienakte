// Drehbuch des Erklärvideos „Familienakte“: die Punkte der Eröffnungstafel (zugleich die Kapitel) und alle Szenen.
// Gezeigt wird nur, was die veröffentlichte Fassung kann, mit der eingebauten Demo-Familie (alles erfunden).
/* global B */   // B ist die Bühne (buehne.html): die Funktionen in page.evaluate laufen dort im Browser
export const SZENEN = {};

// Die sieben Punkte der Eröffnung: [Zeichen, Wort, kurze Zeile]
export const PUNKTE = [
  ['🏠', 'Eine Akte', 'Für die ganze Familie'],
  ['👪', 'Personen', 'Jede hat ihren Platz'],
  ['📥', 'Ablegen', 'Die App liest den Brief und findet die Frist'],
  ['🔎', 'Finden', 'Eine Suche für alles'],
  ['🧩', 'Vorgänge', 'Was zusammengehört, bleibt zusammen'],
  ['🗓️', 'Kalender', 'Termine für mehrere, mit Warnung'],
  ['🔒', 'Sicher', 'Ohne Konto, ohne Cloud, verschlüsselt'],
];
// Die Kapitel des Films: [Zeichen, Titel der Karte, Zeile der Karte, kurzer Name für die Kapitelleiste des Abspielers].
// Aus dem kurzen Namen wird die feste Kennung (Ausnahmen: KENNUNGEN in film.mjs). Jedes Kapitel gehört zu einer Seite oder
// Funktion der App und ist für sich verständlich (Klaus 2027-01-01: die App zeigt später auf jeder Seite nur das passende
// Kapitel): es beginnt mit seinem Schild auf der Startseite und endet ruhig.
export const KARTEN = [
  ['🏠', 'Eine Akte für die Familie', 'die Startseite zeigt alles Wichtige', 'Familie'],
  ['👪', 'Jede Person hat ihren Platz', 'Unterlagen, Termine, Tagebuch', 'Personen'],
  ['📥', 'Ablegen', 'die App liest den Brief und findet die Frist', 'Ablegen'],
  ['🔎', 'Finden', 'ein Wort genügt, getippt oder gesprochen', 'Finden'],
  ['🧩', 'Vorgänge', 'was zusammengehört, bleibt zusammen', 'Vorgänge'],
  ['🚗', 'Lebensbereiche', 'vom Auto bis zur Wohnung', 'Lebensbereiche'],
  ['⏳', 'Läuft noch', 'alles, was du noch verfolgst', 'Läuft noch'],
  ['🗓️', 'Familienkalender', 'Termine für mehrere, mit Warnung', 'Kalender'],
  ['🔒', 'Sicher', 'ohne Konto, ohne Cloud, Backup verschlüsselt', 'Sicher'],
  ['✨', 'Co-Pilot', 'Fragen an eine KI, nur mit Maske', 'Co-Pilot'],
];
export const KAPITEL = ['Überblick', ...KARTEN.map(k => k[3])];
const NR = Object.fromEntries(KARTEN.map((k, i) => [k[3], i + 1]));   // Kapitel nach seinem kurzen Namen

// Die Demo-Familie der App (feste Kennungen in der Reihenfolge, in der die Demo sie anlegt)
const JONNA = 'PER-000001', MATTIS = 'PER-000002';
const ELLA = 'Ella Lindqvist-Arenberg';
const WASCHMASCHINE = 'VORG-000001';   // „Waschmaschine – Garantiefall“
const TAG = '2027-01-21';   // Donnerstag in einer Woche (die Uhr der App steht auf dem 14.01.2027)

// Eintrag im blauen Menü links: erst die Gruppe, dann der Punkt im aufgeklappten Feld
async function menue(S, gruppe, punkt, { zeigen = true } = {}) {
  const app = S.app();
  const g = await app.evaluate(n => { const k = [...document.querySelectorAll('.main-navigation .nav-cluster > button')]; const i = k.findIndex(b => (b.textContent || b.getAttribute('aria-label') || '').trim() === n || b.getAttribute('aria-label') === n || b.title === n); if (i < 0) return null; k[i].dataset.film = 'gruppe'; return true; }, gruppe);
  if (!g) throw new Error('Menügruppe fehlt: ' + gruppe);
  if (zeigen) await S.tippe('[data-film="gruppe"]', { nachher: 650, rollen: false });
  else await app.evaluate(() => document.querySelector('[data-film="gruppe"]').click());
  await app.evaluate(() => document.querySelector('[data-film="gruppe"]')?.removeAttribute('data-film'));
  await app.waitForSelector('.mega-menu', { timeout: 8000 });
  await app.evaluate(n => { const e = [...document.querySelectorAll('.mega-menu button')].find(b => (b.querySelector('strong')?.textContent || '').trim() === n); if (!e) throw new Error('Menüpunkt fehlt: ' + n); e.dataset.film = 'punkt'; }, punkt);
  if (zeigen) await S.tippe('[data-film="punkt"]', { nachher: 900, rollen: false });
  else { await app.evaluate(() => document.querySelector('[data-film="punkt"]').click()); await S.fest(700); }
}

export async function VORHER(S) {
  const app = S.app();
  // Karten der Startseite wie ab Werk; die Frage „Wem gehört dieses Handy?“ soll im Film frisch kommen.
  // Mattis hat am Donnerstag schon etwas vor: dann warnt der Kalender später (Kapitel 6). Angelegt über die Oberfläche selbst.
  await app.click('[data-mein-kalender-knopf]');
  const kal = '[data-mein-kalender] ';
  await app.waitForSelector(kal + `[data-mk-ich-person="${MATTIS}"]`, { timeout: 30000 });
  await app.click(kal + `[data-mk-ich-person="${MATTIS}"]`); await S.fest(600);
  await app.click(kal + `[data-mk-tag="${TAG}"]`); await S.fest(400);
  await app.click(kal + '[data-mk-neu]'); await S.fest(400);
  await app.fill(kal + '[data-mk-titel]', 'Fußballtraining');
  await app.fill(kal + '[data-mk-uhr]', '18:30'); await app.fill(kal + '[data-mk-ende]', '20:00');
  await app.click(kal + '[data-mk-speichern]');
  await app.waitForSelector(kal + '[data-mk-eintrag]', { timeout: 15000 }); await S.fest(800);
  // Die Antwort auf „Wem gehört dieses Handy?“ wieder vergessen (nur der Merker dieses Browsers)
  const weg = await app.evaluate(() => { const k = []; for (const s of [localStorage, sessionStorage]) for (let i = s.length - 1; i >= 0; i--) { const n = s.key(i); if (/ich-v1/.test(n)) { k.push(n); s.removeItem(n); } } return k; });
  console.log('  Vorbereitung: Fußballtraining für Mattis angelegt; Merker gelöscht: ' + (weg.join(', ') || '(keiner gefunden)'));
  await S.appLaden(); await S.fest(1500);
  // Für das Kapitel „Sicher“: eine eigene Akte neben der Demo, mit dem erfundenen Brief darin. Abgelegt über die Oberfläche selbst.
  if (S.dev && !S.NUR.some(n => n === 'sicher')) return;   // beim Bauen nur, wenn sie gebraucht wird
  const eigen = await S.appLaden(false); await S.fest(1500);
  await eigen.click('[data-ablegen-knopf]');
  const [wahl] = await Promise.all([S.page.waitForEvent('filechooser'), eigen.click('[data-ablegen="dateien"]')]);
  await wahl.setFiles(`${S.BEISPIEL}/Stadtwerke-Jahresabrechnung-Strom-2026.pdf`);
  await eigen.waitForSelector('[data-eingang-zeile]', { timeout: 90000 }); await S.fest(1500);
  for (let i = 0; ; i++) {   // die Liste zeichnet sich beim ersten Start noch einmal neu, dabei geht der Haken verloren
    await S.fest(1500);
    if (!await eigen.isChecked('.intake-queue-item [data-queue-wahl]').catch(() => false)) await eigen.click('.intake-queue-item [data-queue-wahl]', { timeout: 5000 }).catch(() => {});
    await S.fest(600);
    if (await eigen.click('[data-auswahl-aktion=ablegen]', { timeout: 3000 }).then(() => true, () => false)) break;
    if (i > 4) throw new Error('eigene Akte: Ablegen geht nicht');
  }
  await eigen.waitForFunction(() => /1 Dokument abgelegt|1 Dokument liegt/.test(document.body.innerText), null, { timeout: 30000 });
  await S.appLaden();
  await S.fest(1500);
}
// Internetschalter der App: das Mikrofon des Browsers braucht ihn, sonst bleibt er aus (wie ab Werk)
async function internet(S, an) {
  await S.app().evaluate(an => { const k = document.querySelector('.netz-schalter'); if (k && (k.dataset.netz === 'an') !== an) k.click(); }, an); await S.fest(500);
}

// Hinter der Kapitelkarte: Fenster schließen, zur Startseite, nach oben
async function heim(S) {
  const app = S.app();
  await S.page.keyboard.press('Escape').catch(() => {});
  await app.evaluate(async () => {
    const klick = s => { const e = document.querySelector(s); if (e) e.click(); return !!e; };
    for (let i = 0; i < 3; i++) { if (!(klick('[data-ki-fenster] [aria-label="Fenster schließen"]') | klick('.modal [aria-label="Schließen"]') | klick('[data-mein-kalender] [data-mk-zu]'))) break; await new Promise(r => setTimeout(r, 300)); }
    const leer = document.querySelector('.search-clear'); if (leer) leer.click();
    const start = [...document.querySelectorAll('.main-navigation > button')].find(b => /Startseite/.test(b.textContent + (b.getAttribute('aria-label') || ''))); if (start) start.click();
    await new Promise(r => setTimeout(r, 400));
    window.scrollTo(0, 0);
  });
  await S.fest(500);
}
async function kapitelAnfang(S, name, vor) {
  const nr = NR[name], [zeichen, titel, zeile] = KARTEN[nr - 1];
  await S.text(''); await S.handWeg();
  await S.page.evaluate(([n, t, z]) => B.kapitelKarte(n, t, z, 'wisch', 500), [zeichen, titel, zeile]);
  await S.marke('kapitel:' + nr);          // die Karte steht ganz da: hier landet der Sprung aus der Kapitelleiste
  let t0 = Date.now();
  await heim(S); if (vor && await vor() === 'neu') t0 = Date.now() - 400;   // neu geladen: diese Zeit ist herausgeschnitten, das Schild steht danach noch
  await S.kapitel(zeichen, titel);
  await S.warte(Math.max(200, 2000 - (Date.now() - t0)));   // jede Kapitelkarte steht etwa gleich lang
  await S.kartenWeg('wischHoch');
}

// Die Titelkarte steht schon ganz da, wenn die Aufnahme beginnt: das erste Bild des Films ist der Titel.
export async function VORSPANN(S) {
  await S.karte(await S.page.evaluate(() => B.titel('Familienakte', 'Die Unterlagen der ganzen Familie — auf deinem Gerät')), 'ohne', null, 1500);
  await S.fest(1500);
}

const FRAGE = 'Was kann die Familienakte?';
SZENEN.anfang = async S => {
  await S.marke('kapitel:0');
  await S.warte(2600);
  if (S.dev) {   // beim Bauen: Standbilder statt der ganzen Folge
    for (const i of [0, 2]) { const [z, t, u] = PUNKTE[i]; await S.karte(`<div class="punktnr">${i + 1} von 7</div><div class="frage auf">${FRAGE}</div><div class="sym auf">${z}</div><h1 class="auf">${t}</h1><p class="auf">${u}</p>`, 'blende', null, 900, 'folie'); await S.fest(900); await S.foto('punkt' + (i + 1)); }
    await S.karte(`<h1 class="auf">${FRAGE}</h1><div class="raster">${PUNKTE.map(([z, t]) => `<div class="auf"><div class="z">${z}</div><b>${t}</b></div>`).join('')}</div>`, 'blende', null, 900, 'uebersicht'); await S.fest(1600); await S.foto('uebersicht');
    return;
  }
  await S.page.evaluate(([f, p]) => B.eroeffnung(f, p, 2400, 5600), [FRAGE, PUNKTE]);
};

SZENEN.familie = async S => {
  const { zeige, text, warte } = S;
  await kapitelAnfang(S, 'Familie');
  await text('Die Startseite: <b>alles Wichtige</b> der Familie auf einen Blick');
  await warte(900);
  await S.nah(await S.umriss('.site-main [data-ak]'), { rand: 44 });
  for (const k of ['kal', 'mail', 'eingang', 'unt']) await zeige(`.site-main [data-ak=${k}]`, { halten: 850, fy: 0.75, rollen: false });
  await S.handWeg(); await S.fern();
  await text('<b>Als Nächstes</b>: was fällig ist, steht ganz vorn');
  await zeige('.site-main [data-jetzt-art]', { halten: 2200, fx: 0.3, rollen: false });
  await text('Darunter die <b>Lebensbereiche</b> — vom Auto bis zur Wohnung');
  for (const b of ['Fahrzeuge', 'Gesundheit & Leistung', 'Haus & Wohnung', 'Käufe & Garantien']) await zeige(`.site-main [data-bereich-chip="${b}"]`, { halten: 650, rollen: false });
  await S.handWeg(); await warte(1400);
};

SZENEN.personen = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 'Personen');
  await text('Links im Menü: <b>Familie &amp; Personen</b>');
  await menue(S, 'Familie & Personen', 'Personen');
  await S.handWeg(); await S.foto('personen');
  await text('Jedes Mitglied der Familie hat <b>seinen Platz</b> — mit allem, was dazugehört');
  await S.nah(await S.umriss('.site-main [data-person-zeile]'), { rand: 50, halten: 2400 }); await S.fern(600);
  await tippe(`.site-main [data-person-zeile="${ELLA}"]`, { nachher: 1000 });
  await S.handWeg(); await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(800); await S.foto('ella');
  await text('Ein Tipp auf <b>Ella</b>: Steckbrief, Unterlagen, Vorgänge, Termine, Tagebuch');
  await warte(1800);
  await tippe('.site-main [data-klapp-knopf="person-Termine & Fristen"]', { nachher: 1200 });
  await S.handWeg(); await S.foto('ella-termine');
  await S.nah(await S.umriss('.site-main [data-klapp-knopf="person-Unterlagen"], .site-main [data-klapp-knopf="person-Tagebuch"]'), { rand: 40, halten: 3200 }); await S.fern(700);
};

SZENEN.ablegen = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 'Ablegen');
  await text('Ein neuer Brief? <b>Ablegen</b> — oben in der Leiste');
  await tippe('[data-ablegen-knopf]', { nachher: 900 });
  await S.foto('menue');
  await S.waehleDatei('[data-ablegen="dateien"]', 'Stadtwerke-Jahresabrechnung-Strom-2026.pdf');
  await S.handWeg();
  await text('Die App <b>liest den Brief</b> — auf dem Gerät, ohne Internet');
  await app.waitForSelector('[data-eingang-zeile]', { timeout: 90000 }); await S.fest(1500); await S.foto('eingang');
  await warte(1600);
  await tippe('[data-eingang-zeile]', { nachher: 1200, fx: 0.3 });
  await S.handWeg();
  // Die aufgeklappte Zeile ganz ins Bild: auch die Frist darunter soll zu sehen sein
  await app.evaluate(() => { const e = document.querySelector('.intake-queue-item'); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 150, behavior: 'smooth' }); }); await S.fest(900);
  await S.foto('auf');
  await text('Der Vorschlag: <b>Bereich</b> erkannt — und die <b>Frist</b> gleich mit');
  await S.nah(await S.rect('.intake-queue-item'), { rand: 24, halten: 3200 }); await S.fern(600);
  await text('Noch die <b>Person</b> wählen und die Frist anhaken');
  await S.waehle('.intake-queue-item select[data-angabe=person]', 'Mattis Lindqvist-Arenberg');
  await tippe('.intake-queue-item [data-angaben-speichern]', { nachher: 1000 });
  await S.foto('person');
  await tippe('.intake-queue-item input[type=checkbox]:not([data-queue-wahl])', { nachher: 800 });   // „Frist … beim Ablegen mit anlegen“
  await S.foto('gewaehlt');
  await text('Anhaken und <b>ablegen</b> — gespeichert wird erst nach deinem Ja');
  await tippe('.intake-queue-item [data-queue-wahl]', { nachher: 900 });
  await tippe('[data-auswahl-aktion=ablegen]', { nachher: 1800 });
  await S.handWeg();
  await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(800); await S.foto('abgelegt');
  await text('<b>Abgelegt</b>: der Brief liegt in der Akte, die Frist im Kalender');
  await S.nah(await S.rect('.global-activity-lines'), { rand: 50, halten: 3200 }); await S.fern(600);
};

SZENEN.finden = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  const feld = '.site-main input[aria-label^="Gesamte Akte"]';
  await kapitelAnfang(S, 'Finden', () => internet(S, true));
  await text('Oben steht <b>eine Suche für alles</b>: Unterlagen, Termine, Geräte, Tagebuch');
  await S.tippeText(feld, 'Waschmaschine', { pause: 90, rollen: false });
  await S.fest(1500); await S.handWeg(); await S.foto('treffer');
  await text('Ein Wort genügt: die Treffer stehen <b>nach Art getrennt</b>');
  await S.nah(await S.umriss('.site-main .such-zeile-knopf'), { rand: 30, f: 1.3, halten: 3200 }); await S.fern(600);
  await text('Ein <b>Tipp</b> auf einen Treffer öffnet ihn');
  await tippe('.site-main .such-zeile-knopf', { nachher: 1800, fx: 0.25 });
  await S.handWeg(); await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(700); await S.foto('offen'); await warte(2400);
  // Sprechen. Die Erkennung ist gestellt (aufnahme.mjs), die Anzeige der App ist echt.
  await text('Oder <b>sprechen</b>: das Mikrofon neben dem Suchfeld');
  await tippe('.main-navigation > button', { nachher: 900, rollen: false });
  await tippe('.site-main [data-such-feld] .dictation-button', { nachher: 900, rollen: false });
  await S.handWeg(); await S.foto('mikro');
  await text('„<b>Schulausflug</b>“ — die App schreibt mit und sucht gleich');
  for (const t of ['Schul', 'Schulausflug']) { await S.sag(t, false); await S.fest(S.dev ? 120 : 650); }
  await S.sag('Schulausflug', true);
  await S.fest(1400); await S.foto('gesprochen');
  await S.nah(await S.umriss(feld + ', .site-main .such-zeile-knopf'), { rand: 30, f: 1.25, halten: 3200 }); await S.fern(700);
  await tippe('.site-main [data-such-feld] .dictation-button', { nachher: 700, rollen: false });   // Aufnahme beenden
  await S.handWeg();
};

SZENEN.vorgang = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 'Vorgänge', () => internet(S, false));
  await text('Die Waschmaschine ist kaputt: Briefe, Termine, ein Gerät — ein <b>Vorgang</b>');
  await menue(S, 'Termine & Aufgaben', 'Läuft noch');
  await S.foto('liste');
  await tippe(`.site-main [data-cockpit-eintrag="${WASCHMASCHINE}"]`, { nachher: 1600, fx: 0.4 });
  await S.handWeg(); await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(800); await S.foto('vorgang');
  await text('Der Vorgang hält <b>alles zusammen</b>, was zu dieser Sache gehört');
  await warte(3000);
  await text('Die <b>Zeitleiste</b>: was war, der Reihe nach');
  await app.evaluate(() => window.scrollBy({ top: 330, behavior: 'smooth' })); await S.fest(900); await S.foto('chronik');
  await warte(3000);
  await text('Und er weiß, <b>was noch offen ist</b>');
  await app.evaluate(() => window.scrollBy({ top: 380, behavior: 'smooth' })); await S.fest(900); await S.foto('offen');
  await warte(3000);
  await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(900);
  await text('<b>Weitergeben</b>: alles zu dieser Sache als ein PDF, mit Deckblatt');
  await tippe(await S.knopf('[data-vorgang-werkzeuge]', /^Weitergeben$/), { nachher: 1300 });
  await S.handWeg(); await S.foto('weitergeben'); await warte(3400);
};

SZENEN.bereiche = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 'Lebensbereiche');
  await text('Auf der Startseite stehen die <b>Lebensbereiche</b> — ein Tipp öffnet einen');
  await tippe('.site-main [data-bereich-chip="Käufe & Garantien"]', { nachher: 1500 });
  await S.handWeg(); await S.foto('kaeufe');
  await text('<b>Käufe und Garantien</b>: Belege, Garantien und ihre Fristen an einem Ort');
  await S.nah(await S.rect('.site-main [data-bereich-unterlagen]'), { rand: 30, halten: 3400 }); await S.fern(600);
  await app.evaluate(() => window.scrollBy({ top: 300, behavior: 'smooth' })); await S.fest(900); await S.foto('kaeufe-2');
  await warte(2600);
  await text('Genauso <b>Fahrzeuge</b>: alles zum Auto, mit Terminen und Papieren');
  await tippe('.main-navigation > button', { nachher: 900, rollen: false });
  await tippe('.site-main [data-bereich-chip="Fahrzeuge"]', { nachher: 1500 });
  await S.handWeg(); await S.foto('auto'); await warte(3600);
};

SZENEN.laeuft = async S => {
  const { tippe, text, warte } = S; const app = S.app();
  await kapitelAnfang(S, 'Läuft noch');
  await text('Links im Menü: <b>Termine &amp; Aufgaben</b>, dann <b>Läuft noch</b>');
  await menue(S, 'Termine & Aufgaben', 'Läuft noch');
  await S.handWeg(); await S.foto('seite');
  await text('Hier steht, was du <b>noch verfolgst</b> — mit der nächsten Aufgabe dazu');
  await app.evaluate(() => { const e = document.querySelector('.site-main [data-cockpit-eintrag]'); window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 190, behavior: 'smooth' }); }); await S.fest(900); await S.foto('liste');
  await S.nah(await S.umriss('.site-main [data-vorgang-auge]').then(async a => { const b = await S.umriss('.site-main [data-cockpit-eintrag^="VORG"]'); return { ...b, w: a.x + a.w - b.x }; }), { rand: 30, f: 1.45, halten: 2600 }); await S.fern(600);
  await text('Das <b>Auge</b> zeigt kurz, worum es geht');
  const auge = `.site-main [data-vorgang-auge="${WASCHMASCHINE}"]`;
  await tippe(auge, { nachher: 1000 });
  await S.handWeg(); await S.foto('auge'); await warte(3200);
  await tippe(auge, { nachher: 700 });
  await text('Daneben die <b>Akten zu Dingen</b>: Auto, Wohnung, Waschmaschine, Fahrrad');
  await tippe(await S.knopf('.site-main', /^Brummwerk Kombi/), { nachher: 1500, fx: 0.3 });
  await S.foto('objekt'); await warte(900);
  await tippe(await S.knopf('.modal, [role=dialog]', /^Ganze Akte ansehen/), { nachher: 1500, fx: 0.4 });
  await S.handWeg(); await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(800);
  await text('Die Akte vom <b>Auto</b>: Papiere, Termine und Vorgänge dazu');
  await S.foto('auto'); await warte(3600);
};

SZENEN.kalender = async S => {
  const { tippe, zeige, text, warte, page } = S; const app = S.app();
  const kal = '[data-mein-kalender] ';
  await kapitelAnfang(S, 'Kalender');
  await text('Der <b>Kalender</b> — oben in der Leiste');
  await tippe('[data-mein-kalender-knopf]', { nachher: 1300 });
  await S.foto('frage');
  await text('<b>Wem gehört dieses Handy?</b> Jede Person hat ihren eigenen Kalender');
  await S.nah(await S.rect(kal + '[data-mk-ich-wahl]'), { rand: 40, halten: 1800 }); await S.fern(500);
  await tippe(kal + `[data-mk-ich-person="${JONNA}"]`, { nachher: 1300 });
  await S.handWeg(); await S.foto('jonna');
  await text('Jonnas Kalender: ihre Termine, dazu die <b>Fristen aus den Briefen</b>');
  await warte(2600);
  await tippe(kal + `[data-mk-tag="${TAG}"]`, { nachher: 900 });
  await tippe(kal + '[data-mk-neu]', { nachher: 900 });
  await text('Ein neuer Termin: <b>Elternabend</b>, Donnerstag um 19 Uhr');
  await S.tippeText(kal + '[data-mk-titel]', 'Elternabend Klasse 4', { pause: 55 });
  await zeige(kal + '[data-mk-uhr]', { halten: 300, rollen: false }); await page.evaluate(() => B.druck());
  await app.fill(kal + '[data-mk-uhr]', '19:00'); await S.fest(500); await S.foto('termin');
  await text('<b>Für wen noch?</b> Mattis soll mitkommen');
  await tippe(kal + `[data-mk-mit="${MATTIS}"]`, { nachher: 1200 });
  await S.handWeg(); await S.foto('warnung');
  await text('Die Akte <b>warnt</b>: Mattis hat da schon etwas vor');
  await S.nah(await S.rect(kal + '[data-mk-warnung]'), { rand: 120, halten: 3000 }); await S.fern(600);
  await text('Also erst einmal <b>vorläufig</b> — und eintragen');
  await tippe(kal + '[data-mk-vorlaeufig]', { nachher: 800 });
  await tippe(kal + '[data-mk-speichern]', { nachher: 1500 });
  await S.handWeg();
  // Nach dem Eintragen steht die Seite weiter unten: zurück zur Liste des Tages
  await app.evaluate(() => document.querySelector('[data-mein-kalender] [data-mk-eintrag]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); await S.fest(900); await S.foto('gespeichert');
  await text('Der Termin steht im Kalender — <b>vorläufig</b>, bis Mattis Bescheid gibt');
  await S.nah(await S.umriss(kal + '[data-mk-eintrag]'), { rand: 70, halten: 2800 }); await S.fern(600);
  await text('Darunter die <b>Fristen der ganzen Familie</b> — ein Tipp zeigt nur die einer Person');
  await app.evaluate(() => { const e = document.querySelector('#offene-fristen'); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' }); }); await S.fest(900); await S.foto('fristen');
  await warte(1200);
  await tippe('#offene-fristen [data-fam-person="PER-000003"]', { nachher: 1300 });
  await S.handWeg(); await S.foto('fristen-ella'); await warte(2800);
};

SZENEN.sicher = async S => {
  const { tippe, text, warte } = S;
  // In der Demo legt die App kein Backup an. Darum läuft hier die App ohne Demo, mit einer eigenen kleinen Akte (VORHER).
  await kapitelAnfang(S, 'Sicher', () => S.auslassen(async () => { await S.appLaden(false); await S.fest(9000); return 'neu'; }));
  const app = S.app(), karte = '[data-sicherung-karte] ';
  await text('Die Akte liegt <b>nur auf deinem Gerät</b> — ohne Konto, ohne Cloud');
  await menue(S, 'Hilfe', 'Tresor & Backup');
  await S.handWeg(); await S.foto('tresor'); await warte(2400);
  await text('Ein <b>Backup</b> gehört auf einen zweiten Speicher, zum Beispiel einen USB-Stick');
  await warte(1500);
  await tippe(karte + '[data-zweiter-ort-waehlen]', { nachher: 1200 });
  await S.foto('wahl');
  await text('Ein <b>Passwort</b> — damit ist das Backup verschlüsselt');
  await S.tippeText('[data-zweiter-ort-passwort] [data-passwort]', 'Sonnenblume-2027', { pause: 55 });
  await S.tippeText('[data-zweiter-ort-passwort] [data-passwort-wieder]', 'Sonnenblume-2027', { pause: 45 });
  await S.foto('passwort');
  await tippe('[data-zweiter-ort-pw-los]', { nachher: 300 });
  await S.handWeg();
  await app.waitForSelector('[data-notfallblatt]', { timeout: 60000 }); await S.fest(900);
  await text('Das <b>Notfallblatt</b> hilft, wenn das Passwort einmal fehlt');
  await S.foto('blatt'); await S.nah(await S.rect('[data-notfallblatt]'), { rand: 20, halten: 3000 }); await S.fern(600);
  await tippe('[data-notfall-bestaetigung] input', { nachher: 600 });
  await tippe('[data-notfall-fertig]', { nachher: 900 });
  await S.handWeg();
  await S.auslassen(async () => {
    const gut = () => app.waitForFunction(() => document.querySelector('[data-sicherung-karte]')?.dataset.ampel === 'gut', null, { timeout: 8000 }).then(() => true, () => false);
    if (!await gut()) { console.log('    (Sicherung noch einmal: ' + await app.evaluate(() => document.querySelector('[data-zweiter-ort-zustand]')?.textContent) + ')'); await app.click('[data-zweiter-ort-jetzt]'); if (!await gut()) throw new Error('Sicherung wird nicht grün'); }
  });
  await app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await S.fest(900);
  await text('Fertig: <b>gesichert und geprüft</b>. Ab jetzt sichert die App von selbst');
  await S.foto('fertig');
  await S.nah(await S.rect('[data-sicherung-karte]'), { rand: 40, halten: 3400 }); await S.fern(900);
};

SZENEN.copilot = async S => {
  const { tippe, text } = S;
  await kapitelAnfang(S, 'Co-Pilot', () => S.auslassen(async () => { await S.appLaden(); await S.fest(1200); return 'neu'; }));
  const app = S.app();
  await text('Der <b>Stern ✦</b> unten rechts: eine KI hilft beim Schreiben — nur wenn du willst');
  await tippe('.ki-fab', { nachher: 1400 });
  await tippe('[data-ki-weg-knopf="kopieren"]', { nachher: 700 });
  await S.tippeText('[data-ki-wunsch]', 'Bitte die Hausverwaltung um Einsicht in die Belege. Absender: Mattis Lindqvist-Arenberg, Pustelblumenweg 7.', { pause: 32 });
  await S.foto('wunsch');
  await text('<b>Was sieht die KI?</b> Name und Anschrift gehen nur verdeckt hinaus');
  await tippe('[data-ki-sieht] summary', { nachher: 1200, fx: 0.2 });
  await S.handWeg();
  // Im Kasten bis zum eigenen Wunsch rollen (der Kopf des Auftrags steht darüber)
  await app.evaluate(() => {
    const e = document.querySelector('[data-ki-sieht-text]'); if (!e) return;
    const i = e.value.indexOf('Mein Wunsch'); if (i < 0) return;
    const m = document.createElement('div'), cs = getComputedStyle(e);
    m.style.cssText = `position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:content-box;width:${e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)}px;font:${cs.font};line-height:${cs.lineHeight};letter-spacing:${cs.letterSpacing}`;
    m.textContent = e.value.slice(0, i); document.body.appendChild(m);
    const h = m.getBoundingClientRect().height; m.remove();
    e.scrollTo({ top: Math.max(0, h - 4), behavior: 'smooth' });
  });
  await S.fest(900); await S.foto('maske');
  await S.nah(await S.rect('[data-ki-sieht-text]'), { rand: 30, halten: 4200 }); await S.fern(700);
  await text('<b>Wer ist wer?</b> Das weiß nur dein Gerät');
  await tippe('[data-ki-wer] summary', { nachher: 1100, fx: 0.2 });
  await S.handWeg(); await S.foto('wer');
  await S.nah(await S.rect('[data-ki-wer] ul'), { rand: 70, halten: 3400 }); await S.fern(900);
};

SZENEN.schluss = async S => {
  await S.text(''); await S.kapitel('', ''); await S.handWeg();
  await S.marke('schluss');
  await S.karte(await S.page.evaluate(() => `<div class="logo plopp" style="background-image:url(${B.LOGO})"></div><h1 class="auf">Familienakte</h1>
    <p class="auf2">ohne Konto · ohne Cloud · die Akte der Familie bleibt auf deinem Gerät</p><div class="adresse auf2">family-projekt.de</div>`), 'irisMitte', null, 5200);
};

// Reihenfolge im Film
export const FOLGE = ['anfang', 'familie', 'personen', 'ablegen', 'finden', 'vorgang', 'bereiche', 'laeuft', 'kalender', 'sicher', 'copilot', 'schluss'];
