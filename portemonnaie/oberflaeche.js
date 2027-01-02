// @ts-nocheck
/* eslint-disable */
// Aus lausiklauskn-png/Private-Akte app.js und haushalt.js (zusammengesetzt, Wortlaut bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** `huelle`: was in der Quelle app.js mitbringt. `document` ist hier nur das Fenster des Portemonnaies, nie die ganze Seite. */
export function portemonnaieBauen(huelle) {
const { document, window, $, T, s, echt, esc, ic, toast, geben, echtLaden, fEcht, confirm, addEventListener, setInterval, arbeitet, arbeitZeichen, hintergrund, PAFrage, vollbildZu, paTresor, anFaSenden, fStadt, zbAufbauen, br, brLesen } = huelle, A = { sprache: () => huelle.spracheZeigen() };
const stadtNeu = () => huelle.zeichnen(tippMerken, tippSetzen, portemonnaie);
const tagText = t => `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}`;
const fehlerText = e => (e && ['REGISTER_RETTUNG', 'REGISTER_FEHLT'].includes(e.code) && T()?.haushalt?.RUHE) || (e && e.message) || 'Das hat nicht geklappt.';
const infoI = (t, wo) => `<details class="pa-info" data-info${wo ? `="${wo}"` : ''}><summary aria-label="Erklärung">ⓘ</summary><p>${esc(t)}</p></details>`;
const serverDa = l => !!l && l.an && !l.fehler && Math.abs(Date.now() - l.zuletzt) < 300000, serverUhr = z => { const d = new Date(z), h = new Date(); return `${d.toDateString() === h.toDateString() ? 'heute' : `am ${d.getDate()}.${d.getMonth() + 1}.`} um ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const serverSteht = l => `<span class="server-da" data-server="da">✓ Verbindung zum Server steht</span> · ${serverUhr(l.zuletzt)}`;
const tippKey = f => `${f.dataset.form}|${f.dataset.id || ''}`;
const tippFelder = f => [...f.elements].filter(e => e.name && !['submit', 'button', 'file'].includes(e.type));
function tippMerken(wo){
  const m = [], akt = document.activeElement; if (!wo) return m;
  for (const f of wo.querySelectorAll('form[data-form]')) { if (f.dataset.fertig) continue; const zahl = {}, felder = [];
    for (const e of tippFelder(f)) { const nr = zahl[e.name] = (zahl[e.name] ?? -1) + 1, hak = e.type === 'checkbox' || e.type === 'radio', wahl = e.tagName === 'SELECT';
      const neu = f.dataset.form === 'steckbrief' ? false /* steht schon in stb.entwurf */ : hak ? e.checked !== e.defaultChecked : wahl ? [...e.options].some(o => o.selected !== o.defaultSelected) && e.selectedIndex !== Math.max(0, [...e.options].findIndex(o => o.defaultSelected)) : e.value !== e.defaultValue;
      let marke = null; if (e === akt) { try { marke = [e.selectionStart, e.selectionEnd]; } catch { marke = [null, null]; } }
      if (neu || marke) felder.push({n:e.name, nr, wert:e.value, hak, an:e.checked, neu, marke}); }
    if (felder.length) m.push({k:tippKey(f), felder}); }
  return m;
}
function tippSetzen(wo, m){
  if (!wo) return; const formen = new Map([...wo.querySelectorAll('form[data-form]')].map(f => [tippKey(f), f]));
  for (const {k, felder} of m) { const f = formen.get(k); if (!f) continue;
    for (const x of felder) { const gleich = tippFelder(f).filter(e => e.name === x.n), e = x.hak ? gleich.find(y => y.value === x.wert) : gleich[x.nr]; if (!e) continue;
      if (x.neu) { if (x.hak) e.checked = x.an; else e.value = x.wert; if (x.n === 'zb') zbAufbauen(f); }
      if (x.marke) { e.focus({preventScroll:true}); try { if (x.marke[0] !== null) e.setSelectionRange(x.marke[0], x.marke[1]); } catch { /* Feld ohne Schreibmarke */ } } } }
}
const tippFertig = wo => { for (const f of (wo || document).querySelectorAll('form[data-form]')) f.dataset.fertig = '1'; };

/* Portemonnaie, echt (0.7.0): Geld rein / Geld raus, im Tresor (`T().geld`). Rechnen mit den Bausteinen aus BookLedgerPro (Klon mit Pin).
   Bon fotografieren: das Foto wird eine Unterlage, der Betrag wird vom Bon gelesen und nur vorgeschlagen. */
const pm = { liste:null, monat:(d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)(new Date()), konten:null, konto:'', lesen:null, kontoNeu:false };
const MONATE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const monatName = m => `${MONATE[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
const monatPlus = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
async function pmLaden(neu = true){ /* liest das ganze Haushaltsbuch (haushalt.js); Zeichnen und danach die Bons, die inzwischen in die Akte kamen */
  try { await hbLaden(); pm.liste = hb.l.echte; pm.konten = hb.l.konten; echt.pmZahl = pm.liste.length; } catch (e) { pm.liste = pm.liste || []; pm.konten = pm.konten || []; pm.fehler = fehlerText(e); toast(pm.fehler); return; }
  if (!pm.konten.some(k => k.id === pm.konto)) pm.konto = pm.konten[0]?.id || '';
  if (neu) { stadtNeu(); hbBons(); }
}
const VERFAHREN_NAME = { hand:'von Hand', csv:'CSV', camt:'CAMT', mt940:'MT940', pdf:'PDF', excel:'Excel' };
const VERFAHREN_ANNEHMEN = { csv:'.csv,text/csv,text/plain', camt:'.xml,application/xml,text/xml', mt940:'.sta,.940,.mt940,.txt', pdf:'.pdf,application/pdf', excel:'.xlsx' };
const ibanKurz = i => i ? '… ' + i.slice(-4) : '';
function portemonnaie(){
  if (!T()) return '<p class="leer">Der Tresor ist in diesem Browser nicht geladen.</p>';
  if (!hb.l || pm.liste === null || pm.konten === null) { if (pm.liste === null) pmLaden(); return '<p class="leer">Wird geöffnet …</p>'; }
  return hbAnsicht();
}
const pmKontoName = k => [k.bank, k.name].filter(Boolean).join(' · ');
function pmKontoForm(k){
  const v = k?.verfahren || 'hand';
  const mehr = !!k && !!(k.iban || k.karten?.length || v !== 'hand');
  return `<form class="felder pm-form karte" data-form="pm-konto" ${k ? `data-id="${esc(k.id)}"` : ''} style="margin:8px 0">
    <div class="reihe" style="margin:0"><input class="feld" name="name" placeholder="Name oder Kürzel, z. B. Visa" aria-label="Name oder Kürzel des Kontos" maxlength="80" value="${esc(k?.name || '')}" autocomplete="off" style="flex:2 1 150px"><input class="feld" name="anfang" inputmode="decimal" placeholder="Stand, ungefähr" aria-label="Kontostand jetzt" ${k ? 'hidden' : ''} style="flex:1 1 100px"></div>
    <details class="pm-mehr" ${mehr ? 'open' : ''}><summary>Bank, Karten, Kontonummer</summary><div class="felder" style="margin-top:6px"><input class="feld" name="bank" placeholder="Bank (freiwillig)" aria-label="Name der Bank, freiwillig" maxlength="80" value="${esc(k?.bank || '')}">
    <input class="feld" name="karten" inputmode="numeric" placeholder="Karten: letzte 4 Ziffern, z. B. 1234, 5678" aria-label="Karten dieses Kontos, je die letzten vier Ziffern" maxlength="80" value="${esc((k?.karten || []).join(', '))}" autocomplete="off">
    <input class="feld" name="iban" placeholder="IBAN (freiwillig)" aria-label="IBAN, freiwillig" maxlength="42" value="${esc(k?.iban || '')}" autocomplete="off">
    <select class="feld" name="verfahren" aria-label="Kontoauszug als">${T().bank.VERFAHREN.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${VERFAHREN_NAME[x]}</option>`).join('')}</select></div></details>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">${k ? 'Speichern' : 'Konto anlegen'}</button>${pm.konten.length ? `<button class="knopf hell" type="button" data-a="pm-konto-zu">Abbrechen</button>` : ''}${k ? `<button class="rund klein geist" type="button" data-a="pm-konto-weg" data-id="${esc(k.id)}" aria-label="Konto herausnehmen" title="Konto herausnehmen">${ic('muell')}</button>` : ''}</div></form>`;
}
/* Warum eine Zeile gelb ist (0.9.92), in einem kurzen Wort; der lange Grund des Lesers bleibt im Hintergrund. */
const pmGrund = x => { const t = String(x.grund || ''); return !x.unsicher ? '' : ` · <b>${x.betragCent == null || /unleserlich|kein Betrag/.test(t) ? 'Betrag prüfen' : /Vorzeichen|Plus nur angenommen/.test(t) ? '+/− prüfen' : /Datum/.test(t) ? 'Tag prüfen' : 'prüfen'}</b>`; };
/* Zeilen einer Tabelle, deren Betrag sich nicht lesen ließ: bis 0.9.91 fielen sie still weg. */
const pmOhne = l => { const n = (l || []).filter(x => x.grund === 'kein-betrag').length; return n ? ` <b data-pm-ohne>${n} ${n === 1 ? 'Zeile' : 'Zeilen'} ohne lesbaren Betrag</b>` : ''; };
/* Passen zwei Lesarten zu den Kontoständen, entscheidet der Mensch, nie die App. */
const pmSaldoFrage = (l, g) => { const f = l.gelesen?.saldoFrage; return f && f.length > 1 && l.gelesen.text ? `<div class="reihe pm-saldofrage" data-pm-saldofrage><span>Kontostand am Anfang?</span>${f.slice(0, 3).map((x, i) => `<button class="knopf hell klein" data-a="pm-saldo-antwort" data-i="${i}">${g.euro(x.saldoStartCent)}</button>`).join('')}</div>` : ''; };
function pmLesenAnsicht(k){
  const l = pm.lesen, g = T().geld; if (l.art === 'foto') return pmFotoAnsicht(k);
  if (l.art === 'tabelle' && !l.zeilen) {
    const t = l.tabelle, kopf = t.kopf.length ? t.kopf : (t.beispiele[0] || []).map((_, i) => `Spalte ${i + 1}`), z = t.einstellung.zuordnung;
    const r = T().bank.tabelleLesen(t.eingabe, t.einstellung), u = r.gelesen.umsaetze[0];
    const wahl = (feld, name) => `<label class="pm-wahl">${name} <select class="feld" data-pm-feld="${feld}"><option value="-1">—</option>${kopf.map((x, i) => `<option value="${i}" ${z[feld] === i ? 'selected' : ''}>${esc(x || 'Spalte ' + (i + 1))}</option>`).join('')}</select></label>`;
    return `<div class="karte pm-lesen" data-pm-lesen="tabelle" style="margin:8px 0"><b>${esc(l.datei.name)}</b> <span class="marke2 ${t.gemerkt ? 'm-ok' : 'm-arbeit'}">${t.gemerkt ? 'Spalten gemerkt' : 'Spalten prüfen'}</span>
      <div class="reihe pm-wahlen">${wahl('datum', 'Datum')}${wahl('betrag', 'Betrag')}${wahl('soll', 'Soll')}${wahl('haben', 'Haben')}${wahl('sh', 'S/H')}${wahl('text', 'Text')}${wahl('gegen', 'Gegenseite')}${wahl('saldo', 'Saldo')}
      <label class="pm-wahl">Datum als <select class="feld" data-pm-feld="datumsform">${T().bank.DATUMSFORMEN.map(x => `<option ${x === t.einstellung.datumsform ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="pm-wahl">Komma <select class="feld" data-pm-feld="dezimal"><option ${t.einstellung.dezimal === ',' ? 'selected' : ''}>,</option><option ${t.einstellung.dezimal === '.' ? 'selected' : ''}>.</option></select></label></div>
      <p class="lesestand">${u ? `${tagText(u.buchung || u.valuta)} · ${u.richtung === 'einnahme' ? '+' : '−'} ${g.euro(u.betragCent)} · ${esc((u.gegen || u.zweck || '').slice(0, 50))} · ${r.gelesen.umsaetze.length} Umsätze` : 'Keine Umsätze erkannt.'}${pmOhne(r.gelesen.uebersprungen)}</p>
      ${r.fehler.length ? `<p class="rot">${r.fehler.includes('datum-fehlt') ? 'Spalte für das Datum fehlt.' : ''} ${r.fehler.includes('betrag-fehlt') ? 'Spalte für den Betrag fehlt.' : ''}</p>` : ''}
      <div class="reihe" style="margin:0"><button class="knopf pm-knopf" style="flex:1" data-a="pm-tabelle-weiter" ${r.fehler.length || !u ? 'disabled' : ''}>Weiter</button><button class="knopf hell" data-a="pm-lesen-zu">Abbrechen</button></div></div>`;
  }
  const an = l.zeilen.filter(x => x.an).length, p = l.pruef, diff = p?.warnungen.find(w => w.code === 'saldo-differenz');
  return `<div class="karte pm-lesen" data-pm-lesen="${l.art}" style="margin:8px 0"><b>${esc(l.datei.name)}</b> <span class="marke2 m-grau">${l.art === 'pdf' ? 'PDF' : l.art === 'tabelle' ? 'Tabelle' : esc(l.gelesen.format || '')}</span>
    ${l.art === 'pdf' ? pmSaldoFrage(l, g) : ''}${diff ? `<p class="rot" data-pm-saldo="falsch">Saldo geht nicht auf: ${g.euro(Math.abs(diff.differenzCent))} Unterschied.</p>` : p && p.saldoEndeCent != null ? `<p class="lesestand" data-pm-saldo="ok">Saldo stimmt: ${g.euro(p.saldoEndeCent)}</p>` : ''}
    <div class="liste pm-vorschlag">${l.zeilen.map((x, i) => `<label class="zeile ${x.unsicher ? 'pm-unsicher' : ''}"><input type="checkbox" class="haken" data-pm-zeile="${i}" ${x.an ? 'checked' : ''}><span class="mitte">${l.art === 'pdf'
      ? `<input class="feld" data-pm-text="${i}" value="${esc(x.textNeu ?? (x.zweck || x.gegen || ''))}" aria-label="Text"><small>${tagText(x.buchung || x.valuta)}${pmGrund(x)}</small>`
      : `<strong>${esc((x.zweck || x.gegen || '').slice(0, 80))}</strong><small>${tagText(x.buchung || x.valuta)}${x.gegen && x.zweck ? ' · ' + esc(x.gegen.slice(0, 40)) : ''}</small>`}</span>${l.art === 'pdf'
      ? `<input class="feld pm-betrag" data-pm-betrag="${i}" inputmode="decimal" value="${esc(x.betragNeu ?? (x.betragCent == null ? '' : (x.richtung === 'einnahme' ? '' : '-') + g.euro(x.betragCent).replace(/\s?€/, '')))}" aria-label="Betrag">`
      : `<span class="${x.richtung === 'einnahme' ? 'plus' : 'minus'}">${x.richtung === 'einnahme' ? '+' : '−'} ${g.euro(x.betragCent)}</span>`}</label>`).join('')}</div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" style="flex:1" data-a="pm-uebernehmen" ${an ? '' : 'disabled'}>Übernehmen (${an})</button><button class="knopf hell" data-a="pm-lesen-zu">Abbrechen</button></div></div>`;
}
function pmBank(){
  const g = T().geld;
  if (!pm.konten.length || pm.kontoNeu === true) return pmKontoForm(null);
  const k = pm.konten.find(x => x.id === pm.konto) || pm.konten[0];
  if (pm.kontoNeu === 'aendern') return pmKontoForm(k);
  const b = H().blick(hb.l, pm.monat).staende.find(x => x.id === k.id);
  return `<div class="reiter pm-konten">${pm.konten.map(x => `<button class="chip ${x.id === k.id ? 'an' : ''}" data-a="pm-konto" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}<button class="chip" data-a="pm-konto-neu">${ic('plus')} Konto</button></div>
   <div class="karte" style="margin:8px 0"><small style="color:var(--muted)">${esc(pmKontoName(k))} ${ibanKurz(k.iban)}${k.karten?.length ? ` Karte ${k.karten.map(x => '…' + x).join(', ')}` : ''}</small><div class="geld" id="pm-kontostand">${T().geld.euro(b?.cent || 0)}</div>
    <button class="rund klein geist" style="float:right;margin-top:-28px" data-a="pm-konto-aendern" aria-label="Konto ändern">${ic('stift')}</button></div>
   ${pm.nachr ? pmNachrAnsicht() : pm.lesen ? pmLesenAnsicht(k) : `<label class="knopf pm-knopf voll" for="pm-auszug" data-annehmen="${VERFAHREN_ANNEHMEN[k.verfahren] ? VERFAHREN_ANNEHMEN[k.verfahren] + ',' : ''}.csv,.xml,.sta,.940,.txt,.pdf,.xlsx,image/*">${ic('runter')} Kontoauszug oder Bildschirmfoto${k.verfahren !== 'hand' ? ' · ' + VERFAHREN_NAME[k.verfahren] : ''}</label>${hb.l?.echte.some(b => b.auszug) ? '<button class="knopf hell klein nra-knopf" data-a="pm-nachrechnen">Auszüge nachrechnen</button>' : ''}`}`;
}
/* ---------- „Auszüge nachrechnen“ (0.9.92) ----------
   Klaus 02.01.2027: das Minus hinter der Zahl war nicht erkannt worden, obwohl es sich aus altem und neuem Kontostand ergibt. Schon Eingelesenes wird mit dem heutigen Leser noch einmal gelesen und verglichen.
   Nur Vorschläge; angehakt nur, wenn der Auszug jetzt genau aufgeht und vorher nicht. */
function pmNachrAnsicht(){ const r = pm.nachr, g = T().geld, geld = c => `<span class="${c > 0 ? 'plus' : 'minus'}">${c > 0 ? '+' : '−'} ${g.euro(Math.abs(c))}</span>`, kopf = `<div class="nra-kopf"><b>Auszüge nachrechnen</b><button class="rund klein geist" data-a="pm-nachr-zu" aria-label="Schließen">${ic('zu')}</button></div>`;
  if (r.laeuft) return `<div class="karte pm-nachr" data-nra="laeuft">${kopf}<p class="lesestand">Auszug ${r.i || 1}${r.n ? ` von ${r.n}` : ''} …</p></div>`;
  const mit = r.auszuege.map((a, i) => ({ a, i })).filter(x => x.a.pruefung.vorschlaege.length), fehlen = r.auszuege.reduce((n, a) => n + a.pruefung.fehlen, 0);
  return `<div class="karte pm-nachr" data-nra="fertig">${kopf}${mit.length ? `<form data-form="auszuege">${mit.map(({ a, i }) => `<div class="nra-auszug" data-nra-auszug="${i}"><strong>${esc(a.name)}</strong><small class="${a.pruefung.geht ? 'nra-ok' : 'nra-offen'}">${a.pruefung.geht ? `Kontostand geht jetzt auf: ${g.euro(a.saldoEndeCent)}` : 'Kontostand geht nicht auf, bitte mit dem Papier vergleichen'}</small>
      ${a.pruefung.vorschlaege.map((v, n) => `<label class="ordzeile nachr"><input type="checkbox" class="haken" name="v" value="${i}|${n}" ${a.pruefung.sicher ? 'checked' : ''}><span class="mitte"><strong>${esc(v.titel)}</strong><small>${tagText(v.am)} · ${geld(v.alt)} → <b>${geld(v.neu)}</b></small></span></label>`).join('')}</div>`).join('')}
      <button class="knopf pm-knopf voll" type="submit">Übernehmen</button></form>` : `<p class="lesestand" data-nra-leer>${r.gelesen ? 'Alle Umsätze stimmen mit den Auszügen überein.' : 'Kein Auszug ließ sich lesen.'}</p>`}
    ${fehlen ? `<p class="lesestand" data-nra-fehlen>${fehlen} ${fehlen === 1 ? 'Umsatz fehlt' : 'Umsätze fehlen'} noch. Lies den Auszug danach noch einmal ein, Vorhandenes zählt nicht doppelt.</p>` : ''}${r.offen ? `<p class="lesestand" data-nra-offen>${r.offen} ${r.offen === 1 ? 'Auszug ließ' : 'Auszüge ließen'} sich nicht lesen.</p>` : ''}</div>`; }
async function pmNachrechnen(){ if (pm.nachr?.laeuft) return; const r = pm.nachr = { laeuft:true }, da = () => pm.nachr === r; stadtNeu(); const los = hbArbeit('Kontoauszüge werden nachgerechnet', 'Rechnet nach');
  try { const e = await T().bank.auszuegePruefen((i, n) => { Object.assign(r, { i, n }); los.stand(`${i} von ${n}`); if (da() && s.offen === 'geld') stadtNeu(); }, () => !da()); if (da()) { pm.nachr = e; if (s.offen === 'geld') stadtNeu(); } } catch (e) { if (da()) { pm.nachr = null; stadtNeu(); } toast(fehlerText(e)); } finally { los.ende(); } }
document.addEventListener('submit', ev => { const f = ev.target; if (f.dataset.form !== 'auszuege') return; ev.preventDefault(); const wahl = new Map(), r0 = pm.nachr;
  for (const x of f.querySelectorAll('input[name=v]:checked')) { const [i, n] = x.value.split('|').map(Number), a = r0.auszuege[i], v = a.pruefung.vorschlaege[n]; if (!wahl.has(i)) wahl.set(i, { konto:a.konto, bis:a.bis, saldoEndeCent:a.saldoEndeCent, a, wahl:[] }); wahl.get(i).wahl.push({ id:v.id, alt:v.alt, neu:v.neu, umsatz:a.umsaetze[v.zeile] }); }
  if (!wahl.size) return toast('Nichts angehakt.'); const gegeben = m => { try { return !!(JSON.parse(localStorage.getItem('fa_pm_gegeben') || '{}') || {})[m]; } catch { return false; } };
  void hbTun(async () => { const r = await H().auszugBerichtigen([...wahl.values()].map(({ a, ...x }) => ({ ...x, ganz:a.pruefung.geht && !a.pruefung.fehlen && x.wahl.length === a.pruefung.vorschlaege.length }))); pm.nachr = null; return r; },
    r => { const schon = r.monate.filter(gegeben); return `${r.n} ${r.n === 1 ? 'Umsatz' : 'Umsätze'} berichtigt.${r.fragen ? ` ${r.fragen} bitte noch ansehen.` : ''}${schon.length ? ` Schon übergeben war ${schon.map(m => `${m.slice(5)}/${m.slice(0, 4)}`).join(', ')}: bitte noch einmal übergeben.` : ''}`; },
    r => r.n ? [{ wort:'Rückgängig', tun:() => hbTun(() => H().auszugZurueck(r.rueck), n => n === r.n ? 'Wie vorher.' : `${n} von ${r.n} wie vorher, der Rest wurde inzwischen geändert.`) }] : []); });
async function pmKontoSpeichern(f){
  const roh = f.anfang.value.trim(), stand = roh ? H().cent(roh) : null, id = f.dataset.id;
  if (roh && stand === null) return toast('Den Kontostand bitte als Betrag, z. B. 1.250,00 oder -80,00.');
  const e = { bank:f.bank.value, name:f.name.value, iban:f.iban.value, verfahren:f.verfahren.value, karten:f.karten.value };
  try { if (id) await T().bank.kontoAendern(id, e); else { pm.konto = await T().bank.kontoAnlegen(e); if (stand !== null) await H().standSetzen(pm.konto, stand, false); }
    f.dataset.fertig = '1'; pm.kontoNeu = false; await pmLaden(); toast(id ? 'Konto gespeichert.' : 'Konto angelegt.'); } catch (err) { toast(fehlerText(err)); }
}
async function pmAuszugWahl(datei){
  const k = pm.konten.find(x => x.id === pm.konto); if (!k || !datei) return; const los = hbArbeit('Kontoauszug wird gelesen', 'Liest den Auszug');
  try { const r = await T().bank.lesen(datei, k);
    if (r.art === 'leer') { pm.lesen = null; stadtNeu(); return toast('In dieser Datei wurden keine Umsätze erkannt.'); }
    pm.lesen = { datei, ...r, zeilen: r.gelesen ? r.gelesen.umsaetze.map(u => ({ ...u, an:true })) : null }; stadtNeu();
  } catch (e) { toast(fehlerText(e)); } finally { los.ende(); }
}
/* Bildschirmfotos der Bank-App (0.9.92): ein Vorschlag je Umsatz, nichts zählt ohne „Übernehmen“. Die Fotos selbst kommen nicht in die Akte. */
async function pmFotosWahl(l){
  const k = pm.konten.find(x => x.id === pm.konto) || pm.konten[0]; if (!k) return; const los = hbArbeit('Bildschirmfotos werden gelesen', 'Liest');
  try { const r = await T().bank.fotosLesen(l, (i, n) => los.stand(n > 1 ? `${i} von ${n}` : 'Liest')); if (!r.zeilen.length) { pm.lesen = null; stadtNeu(); return toast('Auf diesen Bildern wurden keine Umsätze erkannt.'); }
    pm.lesen = { art:'foto', konto:k.id, datei:{ name:l.length === 1 ? 'Bildschirmfoto' : `${l.length} Bildschirmfotos` }, leer:r.leer, zeilen:r.zeilen.map(z => ({ ...z, an:!z.aus })) }; stadtNeu();
  } catch (e) { toast(fehlerText(e)); } finally { los.ende(); }
}
const PM_GRUND = { vorzeichen:'rein oder raus?', tag:'Tag?', betrag:'Betrag?', name:'Name?', doppelt:'auf zwei Bildern', offen:'noch nicht gebucht' };
function pmFotoAnsicht(k){ const l = pm.lesen, g = T().geld, an = l.zeilen.filter(x => x.an).length, gelb = l.zeilen.filter(x => x.unsicher).length;
  return `<div class="karte pm-lesen" data-pm-lesen="foto" style="margin:8px 0"><b>${esc(l.datei.name)}</b> ${infoI('Gelesen wird auf deinem Gerät. Gelb ist nicht sicher gelesen, bitte ansehen. Ein Tipp auf + oder − tauscht rein und raus. Übernommen wird nur, was angehakt ist. Kommt später der Kontoauszug, zählt nichts doppelt.', 'foto')}${gelb ? ` <span class="marke2 m-arbeit">${gelb} prüfen</span>` : ''}${l.leer ? ` <small>${l.leer === 1 ? 'Ein Bild war' : `${l.leer} Bilder waren`} nicht zu lesen.</small>` : ''}
    <div class="liste pm-vorschlag">${l.zeilen.map((x, i) => `<div class="zeile pm-foto ${x.unsicher ? 'pm-unsicher' : ''}"><input type="checkbox" class="haken" data-pm-zeile="${i}" ${x.an ? 'checked' : ''} aria-label="Übernehmen"><span class="mitte"><input class="feld" data-pm-text="${i}" value="${esc(x.textNeu ?? x.titel)}" aria-label="Name"><small>${!x.am || x.gruende.includes('tag') ? `<input type="date" class="feld" data-pm-tag="${i}" value="${esc(x.am)}" aria-label="Tag">` : tagText(x.am)}${x.gruende.length ? ` <b>${x.gruende.map(y => PM_GRUND[y]).join(' · ')}</b>` : x.zusatz ? ` · ${esc(x.zusatz.slice(0, 40))}` : ''}</small></span>
      <button type="button" class="knopf hell pm-vz ${(x.rein ?? x.cent > 0) ? 'plus' : 'minus'}" data-a="pm-vz" data-i="${i}" aria-label="${(x.rein ?? x.cent > 0) ? 'Geld rein' : 'Geld raus'}, tauschen">${(x.rein ?? x.cent > 0) ? '+' : '−'}</button><input class="feld pm-betrag" data-pm-betrag="${i}" inputmode="decimal" value="${esc(x.betragNeu ?? (x.cent === null ? '' : g.euro(Math.abs(x.cent)).replace(/\s?€/, '')))}" aria-label="Betrag"></div>`).join('')}</div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" style="flex:1" data-a="pm-uebernehmen" ${an ? '' : 'disabled'}>Übernehmen (${an})</button><button class="knopf hell" data-a="pm-lesen-zu">Abbrechen</button></div></div>`; }
async function pmFotosUebernehmen(){ const l = pm.lesen, zeilen = []; for (const [i, x] of l.zeilen.entries()) { if (!x.an) continue; const c = x.betragNeu !== undefined ? H().cent(x.betragNeu) : x.cent === null ? null : Math.abs(x.cent), zeig = was => { document.querySelector(`[data-pm-${was}="${i}"]`)?.focus(); }; if (!(c > 0)) { zeig('betrag'); return toast(`„${x.textNeu ?? x.titel}“: bitte den Betrag eintragen.`); } if (!x.am) { zeig('tag'); return toast(`„${x.textNeu ?? x.titel}“: an welchem Tag?`); } if (x.am > H().heute()) { zeig('tag'); return toast('Der Tag liegt in der Zukunft.'); }
    zeilen.push({ am:x.am, cent:(x.rein ?? x.cent > 0) ? c : -c, titel:(x.textNeu ?? x.titel).trim(), gelesen:x.titel }); }
  await hbTun(() => H().fotosUebernehmen(l.konto, zeilen), r => { pm.lesen = null; return `${r.neu.length ? `${hbZahlWort(r.neu.length, 'Umsatz', 'Umsätze')} übernommen` : 'Nichts Neues'}${r.schon + r.gehoert ? `, ${r.schon + r.gehoert} ${r.schon + r.gehoert === 1 ? 'war' : 'waren'} schon da` : ''}.${r.fragen ? ` ${r.fragen === 1 ? 'Einer braucht' : `${r.fragen} brauchen`} noch eine Antwort.` : ''}`; }, r => r.neu.length ? [hbRueck(r.neu)] : []); }
async function pmUebernehmen(){
  if (pm.lesen?.art === 'foto') return pmFotosUebernehmen();
  const k = pm.konten.find(x => x.id === pm.konto), l = pm.lesen; if (!k || !l) return;
  const g = T().geld, zeilen = [];
  for (const [i, x] of l.zeilen.entries()) {
    if (!x.an) continue;
    if (l.art === 'pdf') { const tx = document.querySelector(`[data-pm-text="${i}"]`), bx = document.querySelector(`[data-pm-betrag="${i}"]`);
      const c = bx ? g.cent(bx.value.replace(/^[-−]/, '')) : x.betragCent, neg = bx ? /^\s*[-−]/.test(bx.value) : x.richtung === 'ausgabe';
      if (!(c > 0)) return toast(`Zeile ${i + 1}: bitte einen Betrag eintragen.`);
      zeilen.push({ ...x, zweck:tx ? tx.value.trim() : x.zweck, betragCent:c, richtung:neg ? 'ausgabe' : 'einnahme' }); }
    else zeilen.push(x);
  }
  const los = arbeitet('Speichert'); try { const r = await H().uebernehmen(k, l.datei, zeilen, { einstellung: l.art === 'tabelle' ? l.tabelle.einstellung : undefined, saldoEndeCent: l.pruef?.saldoEndeCent ?? null, saldoStimmt: zeilen.length === l.zeilen.length && !l.pruef?.warnungen.some(w => w.code === 'saldo-differenz') });
    pm.lesen = null; await pmLaden(); if (r.auszug) echtLaden();
    toast(`${r.neu} ${r.neu === 1 ? 'Umsatz' : 'Umsätze'} übernommen${r.schon ? `, ${r.schon} ${r.schon === 1 ? 'war' : 'waren'} schon da` : ''}${r.bestaetigt ? `, ${r.bestaetigt} davon ${r.bestaetigt === 1 ? 'gehört' : 'gehören'} zu vorhandenen Buchungen` : ''}.${r.drin ? ` ${r.drin === 1 ? 'Einer' : r.drin} vom Tag deines Stands ${r.drin === 1 ? 'steckt' : 'stecken'} schon darin.` : ''}${r.anders ? ` ${r.anders === 1 ? 'Einer steht' : `${r.anders} stehen`} hier anders als auf dem Auszug: bitte „Auszüge nachrechnen“.` : ''}`); } catch (e) { toast(fehlerText(e)); } finally { los(); }
}
document.addEventListener('click', ev => { const l = ev.target.closest && ev.target.closest('label[data-annehmen]'); if (l) $('pm-auszug').accept = l.dataset.annehmen; }, true);
document.addEventListener('change', ev => { const t = ev.target;
  if (t.id === 'pm-auszug' && t.files[0]) { const l = [...t.files], bilder = l.filter(f => /^image\//.test(f.type)); t.value = ''; if (bilder.length === l.length) pmFotosWahl(l); else if (l.length > 1) toast('Bitte einen Kontoauszug nach dem anderen. Bildschirmfotos gehen mehrere auf einmal.'); else pmAuszugWahl(l[0]); }
  if (t.dataset.pmFeld && pm.lesen?.tabelle) { const e = pm.lesen.tabelle.einstellung; if (['datumsform', 'dezimal'].includes(t.dataset.pmFeld)) e[t.dataset.pmFeld] = t.value; else e.zuordnung[t.dataset.pmFeld] = +t.value; stadtNeu(); }
  if ((t.dataset.pmText || t.dataset.pmBetrag) && pm.lesen?.zeilen) pmZeileMerken(t);
  if (t.dataset.pmTag && pm.lesen?.zeilen) { const x = pm.lesen.zeilen[+t.dataset.pmTag]; x.am = t.value; }
  if (t.dataset.pmZeile && pm.lesen?.zeilen) { pm.lesen.zeilen[+t.dataset.pmZeile].an = t.checked; const k = document.querySelector('[data-a="pm-uebernehmen"]'); if (k) { const n = pm.lesen.zeilen.filter(x => x.an).length; k.textContent = `Übernehmen (${n})`; k.disabled = !n; } }
});
/* Auszug aus einem PDF: was der Nutzer an einer Zeile berichtigt, steht gleich in pm.lesen (0.9.58) – sonst war es beim nächsten Zeichnen weg. */
function pmZeileMerken(t){ const i = +(t.dataset.pmText ?? t.dataset.pmBetrag), x = pm.lesen.zeilen[i]; if (!x) return; if (t.dataset.pmText !== undefined) x.textNeu = t.value; else x.betragNeu = t.value; }
document.addEventListener('input', ev => { const t = ev.target; if (t.dataset && (t.dataset.pmText || t.dataset.pmBetrag) && pm.lesen?.zeilen) pmZeileMerken(t); });

Object.assign(A, {
 'pm-monat': e => { pm.monat = monatPlus(pm.monat, +e.dataset.n); hb.offen = null; stadtNeu(); },
 'pm-bon-weg': () => { hbBonWeg(); stadtNeu(); },
 'pm-weg': e => { const id = e.dataset.id; hb.offen = null; hbTun(() => H().entfernen([id]), 'Buchung herausgenommen.', ids => [{ wort:'Rückgängig', tun:() => hbTun(() => H().zurueck(ids), 'Wieder da.') }]); },
 'pm-fach': e => { hb.tab = hb.tab === e.dataset.f ? '' : e.dataset.f; hb.offen = null; hb.menue = null; if (e.dataset.f !== 'konto') try { localStorage.setItem('fa_pm_fach', hb.tab); } catch { /* nur gemerkt, wenn möglich */ } stadtNeu(); },
 'pm-konto': e => { pm.konto = e.dataset.id; pm.lesen = null; stadtNeu(); },
 'pm-konto-neu': () => { pm.kontoNeu = true; pm.lesen = null; stadtNeu(); },
 'pm-konto-aendern': () => { pm.kontoNeu = 'aendern'; stadtNeu(); },
 'pm-konto-zu': () => { tippFertig($('fensterort')); pm.kontoNeu = false; stadtNeu(); },
 'pm-konto-weg': async e => { const k = pm.konten.find(x => x.id === e.dataset.id); if (!k || !confirm(`„${pmKontoName(k)}“ herausnehmen? Umsätze und Kontoauszüge bleiben in der Akte.`)) return;
   try { await T().bank.kontoEntfernen(k.id); pm.konto = null; pm.kontoNeu = false; pm.lesen = null; await pmLaden(); toast('Konto herausgenommen.'); } catch (err) { toast(fehlerText(err)); } },
 'pm-lesen-zu': () => { pm.lesen = null; stadtNeu(); },
 'pm-tabelle-weiter': () => { const l = pm.lesen, r = T().bank.tabelleLesen(l.tabelle.eingabe, l.tabelle.einstellung); l.gelesen = r.gelesen; l.pruef = r.pruef; l.zeilen = r.gelesen.umsaetze.map(u => ({ ...u, an:true })); stadtNeu(); },
 'pm-vz': e => { const x = pm.lesen.zeilen[+e.dataset.i]; x.rein = !(x.rein ?? x.cent > 0); const y = document.querySelector('.pm-vorschlag')?.scrollTop || 0; stadtNeu(); const n = document.querySelector('.pm-vorschlag'); if (n) n.scrollTop = y; },
 'pm-uebernehmen': () => pmUebernehmen(), 'pm-nachrechnen': () => pmNachrechnen(), 'pm-nachr-zu': () => { pm.nachr = null; stadtNeu(); },
 'pm-saldo-antwort': b => { const l = pm.lesen, f = l?.gelesen?.saldoFrage?.[+b.dataset.i]; if (!f) return; const r = T().bank.auszugAntwort(l.gelesen.text, { startCent:f.saldoStartCent, endeCent:f.saldoEndeCent }); Object.assign(l, r, { zeilen:r.gelesen.umsaetze.map((u, i) => ({ ...u, an:l.zeilen[i]?.an ?? true })) }); stadtNeu(); },
 'pm-tabelle': () => {
   const zeilen = H().csv(hb.l, pm.monat); geben(new Blob(['\ufeff' + zeilen], {type:'text/csv'}), `portemonnaie-${pm.monat}.csv`).catch(err => toast(fehlerText(err))); },
});
document.addEventListener('submit', ev => { if (ev.target.dataset?.form === 'pm-konto') { ev.preventDefault(); pmKontoSpeichern(ev.target); } });
/* Haushaltsbuch im Portemonnaie (0.9.69, Klaus 24.12.2026: „ganz einfach, aber perfekt“). Vier Ansichten: Übersicht (wofür), Buchungen, Einkäufe (was, 0.9.70), Konto.
   Gerechnet und gespeichert wird in `T().haushalt` (src/haushalt.ts, Rechenteil src/haushalt/). Hier nur die Oberfläche; Kontoauszug und Konten
   bleiben in app.js (`pmBank`). Lädt nach app.js und benutzt dessen Bausteine (T, esc, ic, A, toast, stadtNeu, pm). */
const hb = { l:null, laeuft:new Set(), tab:'uebersicht', menue:null, eintragen:false, zu:(() => { try { const w = JSON.parse(localStorage.getItem('fa_hb_zu')); return Array.isArray(w) ? w : ['regel']; } catch { return ['regel']; } })(),
  offen:null, fach:null, fachStift:null, form:null, meldung:null, fragen:[], ohneStart:false, prueft:false, bon:null, bonText:'', bonLesung:null, liest:false, frageNr:0, lauf:'', artikel:null, teile:[], weiter:null, ware:null, such:'', sort:'betrag' };
const H = () => T().haushalt;
const hbEuro = c => H().euro(c), hbZahl = c => hbEuro(c).replace(/\s?€/, ''), hbVor = c => (c < 0 ? '− ' : '+ ') + hbEuro(Math.abs(c));
const TAKT = [[1, 'monatlich'], [3, 'alle drei Monate'], [6, 'halbjährlich'], [12, 'jährlich']];
const hbTagKurz = t => `${t.slice(8, 10)}.${t.slice(5, 7)}.`;
/** Ein Konto (oder das Bargeld) für sich ansehen, im selben Portemonnaie: ein Tipp auf den Namen, noch ein Tipp zeigt wieder alles. Bei einem einzigen Konto gibt es nichts zu wechseln. */
const hbS = () => hb.nur && hb.l.konten.length > 1 && (hb.nur === 'bar' || hb.l.konten.some(k => k.id === hb.nur)) ? H().nur(hb.l, hb.nur) : hb.l;
const hbOrt = wo => wo === 'bar' ? 'Bargeld' : hb.l.konten.length > 1 ? (hb.l.konten.find(k => k.id === wo)?.name || 'Konto') : 'Konto';
const hbFaecher = () => hb.l.buch.faecher.filter(f => !f.ziel);
const hbFachName = id => hb.l.buch.faecher.find(f => f.id === id)?.name || 'Sonstiges';
const hbFachWahl = (an, name = 'fach', extra = '') => `<select class="feld" name="${name}" aria-label="Fach" ${extra}>${hbFaecher().map(f => `<option value="${esc(f.id)}" ${f.id === an ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>`;
const hbOrtWahl = (an, name = 'wo') => `<select class="feld" name="${name}" aria-label="Bargeld oder Konto">${an === '' ? '<option value="" selected>Welches Konto?</option>' : ''}<option value="bar" ${an === 'bar' ? 'selected' : ''}>Bar</option>${hb.l.konten.map(k => `<option value="${esc(k.id)}" ${an === k.id ? 'selected' : ''}>${hb.l.konten.length > 1 ? esc(k.name) : 'Karte / Konto'}</option>`).join('')}</select>`;

async function hbLaden(){ hb.l = await H().lesen(); }
/** Solange nicht geklärt ist, ob der Akte etwas fehlt, wird nichts geschrieben (src/rettung.ts). Was von selbst läuft, holt `wennFrei` nach; was jemand gerade tippt, bleibt stehen. */
const hbGesperrt = () => { if (H().istFrei()) return false; toast(H().RUHE); return true; };
/** Von welchem Knopf oder Formular kommt es? Ein zweiter Tipp darauf gilt erst, wenn der erste gespeichert ist, auch solange die App noch nachsieht: auf einem langsamen Gerät stand die Buchung sonst zweimal da (Fund HS-WPP 2, 02.01.2027). */
/* ⛔ Gemerkt an der Wurzel, nicht aus window.event: das ist im Schattenbaum der Familienakte leer, die Sperre griff dort nie. Gilt nur, solange der Tipp verarbeitet wird. */
let hbTipp = null; for (const t of ['click', 'submit']) document.addEventListener(t, ev => { const z = hbTipp = { e:ev.target }; setTimeout(() => { if (hbTipp === z) hbTipp = null; }, 0); }, true);
const hbWoher = () => { const e = window.__hbEinmalAlt /* nur Gegenprobe */ ? null : hbTipp?.e?.closest?.('[data-form],[data-a]'); return e ? JSON.stringify({ ...e.dataset, fertig:undefined }) : ''; };
const hbLaeuft = (k, an) => { if (!k) return; if (an) hb.laeuft.add(k); else hb.laeuft.delete(k); document.body.classList.toggle('hb-speichert', hb.laeuft.size > 0); };
/* Nach jeder Änderung: neu lesen, neu zeichnen. Eine Meldung mit Knöpfen (Rückgängig, Immer so) steht oben im Portemonnaie, bis die nächste kommt. */
async function hbTun(arbeit, meldung, knoepfe){
  if (hbGesperrt()) return null;
  const k = hbWoher(); if (k && hb.laeuft.has(k)) { toast('Einen Augenblick, das wird noch gespeichert.'); return null; } hbLaeuft(k, true); let frei = Promise.resolve();
  const los = arbeitet('Speichert'); try { const r = await arbeit(); hbGleichen(false); await pmLaden(false); hb.meldung = meldung ? { text: typeof meldung === 'function' ? meldung(r) : meldung, knoepfe: (typeof knoepfe === 'function' ? knoepfe(r) : knoepfe) || [] } : null; stadtNeu(); hbInsBild(); if (hb.li?.l?.an) void hbListe(); return r; }
  catch (e) { if (e?.art === 'ungewiss') { hbUngewiss(e); frei = e.klar; } else toast(fehlerText(e)); return null; } finally { los(); void frei.finally(() => hbLaeuft(k, false)); }
}
/** Ob es gespeichert ist, ließ sich noch nicht nachsehen (src/nachsehen.ts): die Meldung bleibt stehen, bis die App es weiß. Steht es da, geht auch das Formular zu, sonst trüge man es noch einmal ein. */
function hbUngewiss(e){
  const werte = () => { const f = $('fensterort').querySelector('[data-form=posten]'); return f ? [...f.elements].map(x => x.value).join('\n') : ''; }, war = werte(), bon = hb.bonId;
  hb.meldung = { text:e.message, knoepfe:[] }; stadtNeu(); hbInsBild();
  void e.klar.then(async da => { const text = da ? 'Steht schon drin.' : da === false ? 'Das wurde nicht gespeichert. Bitte noch einmal.' : 'Die Akte lässt sich nicht lesen. Bitte die App neu öffnen und dann nachsehen.';
    if (da !== null) await pmLaden(false).catch(() => {}); if (da) { if (werte() === war) { hb.eintragen = false; if (hb.bonId === bon) hbBonWeg(); } /* inzwischen Neues getippt: das bleibt */ hbGleichen(false); } if (s.offen !== 'geld') return toast(text); hb.meldung = { text, knoepfe:[] }; stadtNeu(); hbInsBild(); });
}
/** Fragen, die gerade beantwortet wurden: eine Durchsicht, die vorher begann, darf sie nicht noch einmal zeigen. Misslingt das Schreiben, ist die Frage wieder offen. */
hb.beantwortet = new Set();
const hbFrei = (id, lauf) => lauf.then(r => { if (r === null) hb.beantwortet.delete(id); return r; });
const hbInsBild = () => { const m = hb.meldung && document.querySelector('#hb-meldung'); if (m) { const r = m.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) m.scrollIntoView({block:'center'}); } };
const hbRueck = ids => ({ wort:'Rückgängig', tun:() => hbTun(() => H().entfernen(ids), 'Rückgängig gemacht.') });

/* ---------- Bons, die auf irgendeinem Weg in die Akte kamen ---------- */
/** Eine Arbeit, die dauern kann: drei Punkte und ein Wort in der Kopfzeile, in Android dazu die Mitteilung, mit der sie auch bei dunklem Bildschirm weiterläuft. Nach acht Sekunden sagt eine kurze Einblendung, dass man nicht warten muss; nichts verschiebt sich dadurch. */
const HB_LANG = 8000;
function hbArbeit(titel, wort, art = 'lesen'){ const hg = hintergrund(art, titel), los = arbeitet(wort), still = tun => { try { tun(); } catch { /* die Anzeige darf die Arbeit nie aufhalten */ } }, a = { stand(t, i, n){ los.stand(t); still(() => hg.stand(t, i, n)); }, ende(){ clearTimeout(uhr); los(); still(() => hg.ende()); } }, uhr = setTimeout(() => { if (s.offen === 'geld') toast('Läuft weiter, auch wenn du das Portemonnaie schließt.'); }, HB_LANG); return a; }
const hbLauf = t => { if (t) { if (hb.laufA) hb.laufA.stand(t); else hb.laufA = hbArbeit('Bons werden gelesen', t); } else if (hb.laufA) { hb.laufA.ende(); hb.laufA = null; } };
const hbZahlWort = (n, eins, viele) => n === 1 ? `1 ${eins}` : `${n} ${viele}`;
async function hbBons(nur){
  if (T()?.haushalt && !H().istFrei()) { H().wennFrei('bons', () => hbBons()); return null; }
  if (!nur && T()?.haushalt && typeof hbBonsHolen === 'function') void hbBonsHolen();
  if (!T() || !H || !T().haushalt || hb.prueft) return null; hb.prueft = true; let r = null;
  try { const gemeldet = await hbMeldungen(); if (gemeldet && s.offen === 'geld') await pmLaden(false); r = await H().bonsPruefen(nur, hbLauf, T().briefe?.vomServer); if (gemeldet && s.offen === 'geld' && !r.gezaehlt.length) { hb.meldung = { text:gemeldet.text, knoepfe:gemeldet.neu.length ? [hbRueck(gemeldet.neu.map(x => x.id))] : [] }; stadtNeu(); } else if (gemeldet) toast(gemeldet.text); const alt = JSON.stringify(hb.fragen); hb.fragen = r.fragen.filter(f => !hb.beantwortet.has(f.id)); /* gerade beantwortet, das Schreiben läuft noch */ hb.frageNr = 0; hbLauf('');
    if (r.gezaehlt.length) { const n = r.gezaehlt, t = n.length === 1 ? `Bon gezählt: ${n[0].titel}, ${hbEuro(-n[0].cent)}.` : `${n.length} Bons gezählt, zusammen ${hbEuro(-n.reduce((a, x) => a + x.cent, 0))}.`;
      if (s.offen === 'geld') { await pmLaden(false); hb.meldung = { text:t, knoepfe:[hbRueck(n.map(x => x.id))] }; } else toast(t); }
    if (s.offen === 'geld') { if (r.gezaehlt.length || JSON.stringify(hb.fragen) !== alt) stadtNeu(); } else { const e = document.querySelector('.ak-z[data-k=geld] em'); if (e && hb.fragen.length) e.textContent = hb.fragen.length === 1 ? '1 Frage' : hb.fragen.length + ' Fragen'; }
    if (gemeldet || r.gezaehlt.length) hbGleichen(false); void hbListe(); if (!hb.nachgetragen) { hb.nachgetragen = true; void hbArtikelNach(); }
  } catch { /* beim nächsten Öffnen wieder */ } finally { hb.prueft = false; hbLauf(''); }
  return r;
}
/* ---------- Kartenzahlungen aus den Mitteilungen der Bank-App (nur Android; Plugin PaBank) ---------- */
const hbBank = () => { const c = window.Capacitor; return c?.isNativePlatform?.() && c.Plugins?.PaBank || null; };
const hbBankKonto = () => { let k = ''; try { k = localStorage.getItem('fa_bank_meldung_konto') || ''; } catch { /* dann das erste */ } const l = hb.l?.konten || pm.konten || []; return l.some(x => x.id === k) ? k : l.length === 1 ? l[0].id : k; };
/* Holen, in einem Schreiben aufnehmen, erst danach quittieren: bricht etwas ab, liegt die Meldung noch da und kommt wieder. Zweimal zählt sie nie (Kennung an der Buchung). */
async function hbMeldungen(){
  const P = hbBank(); if (!P) return null; const st = await P.stand().catch(() => null); hb.bank = st; if (!st?.paket) return null;
  const { meldungen } = await P.holen(); if (!meldungen.length) return null; if (!hb.l) await hbLaden(); const konto = hbBankKonto(), e = konto ? await H().meldungenAufnehmen(meldungen, konto) : null; if (!e) return null;
  await P.quittieren({ ids:meldungen.map(m => m.id) }); hb.bankUnklar = (hb.bankUnklar || 0) + e.unklar; const n = e.neu; if (!n.length && !e.angehaengt) return null;
  return { neu:n, text:[n.length === 1 ? `Mit Karte bezahlt: ${n[0].titel}, ${hbEuro(-n[0].cent)}.` : n.length ? `${n.length} Kartenzahlungen, zusammen ${hbEuro(-n.reduce((a, x) => a + x.cent, 0))}.` : '', e.angehaengt ? `${hbZahlWort(e.angehaengt, 'Zahlung', 'Zahlungen')} gehört zu einer Buchung, die schon da war.`.replace('Zahlungen gehört', 'Zahlungen gehören').replace('einer Buchung, die schon da war', e.angehaengt > 1 ? 'Buchungen, die schon da waren' : 'einer Buchung, die schon da war') : ''].filter(Boolean).join(' ') };
}
const HB_BANK_INFO = 'Android zeigt jeder App, die Mitteilungen lesen darf, alle Mitteilungen. Die Akte prüft zuerst, von welcher App eine Mitteilung kommt, und wirft alles andere ungelesen weg. Aufgehoben werden nur Kartenzahlungen mit Betrag, verschlüsselt auf diesem Gerät. Codes und TANs nie. Die Akte zahlt nichts und meldet sich nicht bei der Bank an.';
function hbBankKarte(){
  const st = hb.bank; if (!hbBank() || !st) return ''; const kopf = `<b>Kartenzahlungen sofort sehen</b>${infoI(HB_BANK_INFO)}`;
  if (hb.bankApps) { const w = (hb.bankSuche || '').toLocaleLowerCase('de'), l = hb.bankApps.filter(x => !w || x.name.toLocaleLowerCase('de').includes(w)); return `<div class="karte hb-karte" id="hb-bank">${kopf}<p style="margin:4px 0">Welche App meldet deine Kartenzahlungen?</p><p class="hinweis" data-hb-bank-was style="margin:4px 0;text-align:left">Die Akte liest dann nur Mitteilungen dieser App und behält nur Kartenzahlungen, auf diesem Gerät. Ausschalten geht jederzeit hier.</p>${hb.l.konten.length > 1 ? `<label class="felder">Zu welchem Konto?<select class="feld" id="hb-bank-konto">${hb.l.konten.map(k => `<option value="${esc(k.id)}" ${k.id === hbBankKonto() ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label>` : ''}<input class="feld" id="hb-bank-suche" type="search" placeholder="Name der App" aria-label="App suchen" value="${esc(hb.bankSuche || '')}" autocomplete="off"><div class="liste hb-apps">${l.slice(0, 60).map(x => `<button class="zeile" data-a="hb-bank-app" data-p="${esc(x.paket)}" data-n="${esc(x.name)}"><span class="mitte">${esc(x.name)}</span></button>`).join('') || '<p class="leer">Keine App gefunden.</p>'}</div><button class="knopf hell klein" data-a="hb-bank-zu">Abbrechen</button></div>`; }
  if (!st.paket) return `<div class="karte hb-karte" id="hb-bank">${kopf}<button class="knopf pm-knopf voll" style="margin-top:8px" data-a="hb-bank-an">Einschalten</button></div>`;
  return `<div class="karte hb-karte" id="hb-bank">${kopf}<div style="margin:4px 0" data-hb-bank="${st.erlaubt ? 'an' : 'fehlt'}">${st.erlaubt ? `An, gelesen wird nur „${esc(st.name)}“.` : `Gewählt: „${esc(st.name)}“. Jetzt noch in Android erlauben.`}${hb.bankUnklar ? ` ${hbZahlWort(hb.bankUnklar, 'Mitteilung war', 'Mitteilungen waren')} keine lesbare Zahlung.` : ''}${!st.erlaubt && st.eingeschraenkt ? infoI('Sagt Android „Eingeschränkte Einstellung“: lange auf das Symbol der Familienakte drücken, App-Info, oben rechts die drei Punkte, „Eingeschränkte Einstellungen zulassen“. Danach hier noch einmal auf „In Android erlauben“.', 'bank') : ''}</div>
    <div class="reihe" style="margin:8px 0 0">${st.erlaubt ? '' : '<button class="knopf pm-knopf" style="flex:1" data-a="hb-bank-android">In Android erlauben</button>'}<button class="knopf hell" data-a="hb-bank-aus">Ausschalten</button></div></div>`;
}
/* Wahr nur, wenn wirklich nichts mehr gelesen wird und nichts mehr wartet. */
const hbBankAus = async () => { try { await hbBank().ausschalten(); hb.bankUnklar = 0; return !(await hbBank().stand()).paket; } catch { return false; } };
const hbBankNeu = async () => { hb.bank = await hbBank()?.stand().catch(() => null) || null; if (s.offen === 'geld') stadtNeu(); };
document.addEventListener('visibilitychange', () => { if (document.hidden || !hbBank()) return; if (hb.bankApps === undefined && s.offen === 'geld' && hb.tab === 'konto') void hbBankNeu(); if (hb.bank?.paket) void hbBons(); });

/* Bons, die 0.9.69 schon gezählt hat: ihre Artikel im Hintergrund nachlesen, in kleinen Schritten. */
async function hbArtikelNach(){
  try { for (let i = 0; i < 40 && await H().artikelNachtragen(); i++) await new Promise(ja => setTimeout(ja, 400));
    if (s.offen === 'geld' && hb.tab === 'einkaeufe') { await hbLaden(); stadtNeu(); } } catch { /* beim nächsten Start weiter */ }
}
/* Mehrere Dateien oder ein Stapel in einer Datei: ablegen, dann denselben Weg wie jeder Bon in der Akte. */
async function hbBonDateien(dateien, gelesen, gemerkt = null){
  if (!H().istFrei()) { const m = gemerkt || await hbMerken(dateien); H().wennFrei(`dateien${++hbWarteNr}`, () => hbBonDateien(dateien, gelesen, m)); return hbSpaeter(); }
  hb.liest = true; hb.meldung = null; stadtNeu(); hbLauf('Liest die Bons'); const ids = []; let leer = 0;
  // Bis eine Datei in der Akte liegt, ist sie gemerkt: endet die App vorher, geht es beim nächsten Öffnen weiter
  const nr = gemerkt || (gelesen ? [] : await hbMerken(dateien));
  try { const l = gelesen ? [{ datei:dateien[0], r:gelesen, von:[] }] : await H().bonGruppen(dateien, hbLauf); for (const { datei, r, von } of l) { if (!r?.text) leer++; ids.push(await H().bonAblegen(r?.datei || datei, r?.text || '', r?.bon || {})); for (const i of von) void H().bonVergessen(nr[i]); }
    while (hb.prueft) await new Promise(ja => setTimeout(ja, 200)); for (const x of [...hb.beantwortet]) if (ids.includes(String(x).split('#')[0])) hb.beantwortet.delete(x); /* von Hand noch einmal gewählt: die alte Antwort gilt nicht mehr */ const vor = hb.fragen.length, r = await hbBons(ids); hb.liest = false; if (!r) { stadtNeu(); return toast('Die Bons liegen in der Akte und werden beim nächsten Öffnen gelesen.'); }
    const n = r.gezaehlt.length, fr = Math.max(0, r.fragen.length - vor), teile = [n ? `${hbZahlWort(n, 'Bon', 'Bons')} gezählt, zusammen ${hbEuro(-r.gezaehlt.reduce((a, x) => a + x.cent, 0))}` : '', fr ? `${hbZahlWort(fr, 'Frage', 'Fragen')} offen` : '', r.alt ? `${hbZahlWort(r.alt, 'Bon', 'Bons')} von vor dem Anfang nur abgelegt` : '', leer ? `${hbZahlWort(leer, 'Datei', 'Dateien')} ohne lesbaren Text, bitte von Hand eintragen` : ''].filter(Boolean);
    hb.meldung = { text:teile.length ? teile.join(' · ') + '.' : 'Darin war kein Bon zu erkennen. Die Datei liegt in der Akte.', knoepfe:n ? [hbRueck(r.gezaehlt.map(x => x.id))] : [] }; await pmLaden(false); stadtNeu(); hbInsBild(); echtLaden();
  } catch (e) { hb.liest = false; hbLauf(''); stadtNeu(); toast(fehlerText(e)); }
}

/* ---------- Handy und Tablet abgleichen (0.9.75; Netz und Schlüssel in src/abgleich.ts) ---------- */
const G = () => T()?.abgleich;
const HB_GLEICH_INFO = 'Beide Geräte zeigen dasselbe Portemonnaie. Was du auf einem einträgst, steht danach auf dem anderen, sobald dort die Akte offen ist. Es läuft verschlüsselt über einen Server: er kann nichts davon lesen und behält es höchstens sieben Tage. Die Bons selbst bleiben auf dem Gerät, auf dem sie liegen.';
const hbGeraet = () => /Android/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches ? Math.min(screen.width, screen.height) < 600 ? 'Handy' : 'Tablet' : 'PC';
const hbUhr = t => { const d = new Date(t), heute = new Date().toDateString() === d.toDateString(); return `${heute ? 'heute' : `am ${d.getDate()}.${d.getMonth() + 1}.`} um ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
/* Der Server von Family-Projekt steht nicht offen da (Klaus 29.12.2026: „hinter einem versteckten Button … drei Sekunden auf die Überschrift“): erst danach ist er auf diesem Gerät die Vorgabe.
   Das ist nur eine Ordnung der Oberfläche, kein Schutz: hinein kommt man auf dem Server nur mit einer Einladung oder dem eigenen Code. */
/** Freigeschaltet mit den vier Ziffern: nur solange die Karte offen ist, gemerkt wird nichts. Ohne sie steht nirgends, dass es den Family-Projekt-Server gibt. */
const hbFamilie = () => !!hb.gl?.frei;
/* Drei Sekunden auf die Überschrift drücken (Klaus 30.12.2026: „Drück da … 3 Sekunden. Dann öffnet sich ein Codefenster“): verbunden → die vier Ziffern vergeben, sonst → sie eingeben */
{ let uhr = 0; const aus = () => { clearTimeout(uhr); uhr = 0; };
  document.addEventListener('pointerdown', e => { if (!e.target.closest?.('[data-hb-druck]') || !hb.gl) return; aus(); uhr = setTimeout(() => { navigator.vibrate?.(30); hbGleichMerken(); void hbZiffern(); }, 3000); });
  for (const w of ['pointerup', 'pointercancel']) document.addEventListener(w, aus, true); document.addEventListener('contextmenu', e => { if (e.target.closest?.('[data-hb-druck]')) e.preventDefault(); }); }
async function hbZiffern(){
  const zeig = teil => { hbGleichNeu(teil); $('fensterort').querySelector('[name=z]')?.focus({ preventScroll:true }); };
  if (!hb.gl.l?.an) return zeig({ schritt:'ziffern' });
  try { const f = await G().freiLage(); if (!f.darf) return toast(f.gesetzt ? 'Die vier Ziffern hat hier jemand anders festgelegt.' : 'Auf diesem Gerät geht das nicht. Leg die vier Ziffern in der Datei-Post fest.'); zeig({ schritt:'ziffern-neu', gesetzt:f.gesetzt, ruht:!!f.ruht }); } catch (e) { toast(fehlerText(e)); }
}
/** Der Code, den die Briefe in DIESER Verbindung schon haben: dann gilt genau der auch hier. ⛔ Nie einer aus einer früheren, den kann eine andere Person kennen: `stand().code` nennt nur den der jetzigen. */
const hbBriefeCode = async () => { const x = await T().briefe?.stand().catch(() => null); return x?.code || ''; };
/** Getipptes überlebt das Neuzeichnen der Karte. */
const hbGleichMerken = () => { const f = document.querySelector('#hb-gleich form'); if (!f || !hb.gl) return; for (const n of ['p', 'k', 's', 'c']) if (f[n]) hb.gl[n] = f[n].value; };
/** Server aus dem Formular: '' = Family-Projekt, null = es fehlt noch einer. */
const hbServer = f => hbFamilie() || !f.s ? '' : G().serverForm(f.s.value) || G().zugangLesen(f.c?.value || '')?.server || null;
function hbGleichKarte(){
  const g = hb.gl; if (!G() || !g) return ''; const kopf = `<b data-hb-druck>Mit anderen Geräten abgleichen</b>${infoI(HB_GLEICH_INFO, 'gleich')}`, familie = hbFamilie(), vorschlag = '<button class="hb-wort" type="button" data-a="hb-gleich-vorschlag">Vorschlag</button>', wort = `<label>Dein Name<input class="feld" name="p" value="${esc(g.p || '')}" maxlength="60" autocomplete="off"></label><label><span class="hb-lz">Dein eigener Code${infoI('Denk ihn dir selbst aus, mindestens zehn Zeichen. Damit verbindest du jedes weitere Gerät. Groß und klein ist egal. Niemand kann ihn dir wieder sagen, auch Family-Projekt nicht: schreib ihn auf.', 'eigen')}${/code|eigen/.test(g.schritt) ? vorschlag : ''}</span><input class="feld" name="k" value="${esc(g.k || '')}" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`, serverFeld = familie ? '<p class="hinweis" data-hb-familie style="margin:0;text-align:left">Family-Projekt-Server</p>' : `<label><span class="hb-lz">Adresse deines Servers${infoI('Du brauchst einen eigenen Server mit der Datei-Post (kostenlos auf GitHub: lausiklauskn-png/Datei-Post). Die Akte schickt dort nur Verschlüsseltes hin.', 'server')}</span><input class="feld" name="s" value="${esc(g.s || '')}" placeholder="https://" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`, zu = '<button class="knopf hell" type="button" data-a="hb-gleich-zu">Abbrechen</button>', name = `<label>Wie heißt dieses Gerät?<input class="feld" name="n" value="${esc(hbGeraet())}" maxlength="40" autocomplete="off"></label>`, karte = x => `<div class="karte hb-karte" id="hb-gleich">${kopf}${x}</div>`;
  if (g.schritt === 'warten') return karte(`<p data-hb-gleich="warten">${esc(g.text)}</p><div class="reihe" style="margin:0">${zu}</div>`);
  if (g.schritt === 'ziffern') return karte(`<form class="felder hb-klein" data-form="hb-gleich-frei"><label>Vier Ziffern<input class="feld" name="z" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····"></label><div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Weiter</button>${zu}</div></form>`);
  if (g.schritt === 'ziffern-neu') return karte(`<form class="felder hb-klein" data-form="hb-gleich-freigeben"><div class="hb-lz">${g.ruht ? 'Es wurde zu oft falsch geraten. Bitte neu festlegen.' : g.gesetzt ? 'Neue vier Ziffern festlegen' : 'Vier Ziffern festlegen'}${infoI('Mit ihnen kommt ein Freund auf deinen Server, statt mit einer Einladung: er drückt genauso lange auf die Überschrift und gibt sie ein. Er bekommt sein eigenes Portemonnaie mit eigenem Code. Deins sieht er nicht, und du siehst seins nicht. Änderst du die Ziffern, bleibt jeder verbunden, der es schon ist.', 'frei')}</div><label>Vier Ziffern<input class="feld" name="z" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····"></label><label>Noch einmal<input class="feld" name="z2" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····"></label><div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Festlegen</button>${zu}</div></form>`);
  if (g.schritt === 'frei') return karte(`<form class="felder hb-klein" data-form="hb-gleich-einfach">${name}<label><span class="hb-lz">Code von deinem ersten Gerät${infoI('Ist das hier dein erstes Gerät, lass das Feld leer: die App gibt dir dann einen Code. Auf jedem weiteren Gerät tippst du ihn hier ein. Er steht auf dem ersten Gerät unter „Gerät hinzufügen“.', 'einfach')}</span><input class="feld" name="k" value="${esc(g.k || '')}" placeholder="beim ersten Gerät leer lassen" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label><div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Verbinden</button>${zu}</div><button class="hb-wort" type="button" data-a="hb-gleich-dazu">Ich habe Name und eigenen Code</button></form>`);
  if (g.schritt === 'zeigen') return karte(`<div class="hb-lz">Dein Code für deine anderen Geräte${infoI('Auf dem anderen Gerät: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“, drei Sekunden auf diese Überschrift drücken, die vier Ziffern eingeben, dann diesen Code. Schreib ihn auf. Er ist nur für deine eigenen Geräte: wer ihn hat, sieht dein Portemonnaie und, wenn du „Auch Briefe und Dokumente“ einschaltest, alle deine Briefe. Ein Freund braucht nur die vier Ziffern und bekommt einen eigenen Code.', 'zeigen')}</div><output class="br-code" data-hb-code>${esc(g.code)}</output><p style="margin:4px 0">Nur für deine eigenen Geräte.</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-zu">Gut</button></div><div class="hb-worte">${g.l?.tuer ? '<button class="hb-wort" data-a="hb-gleich-eigen">Eigenen Code ändern</button>' : ''}<button class="hb-wort" data-a="hb-gleich-einladen">Geräte nebeneinander</button></div>`);
  if (g.schritt === 'woanders') return karte(`<p style="margin:4px 0" data-hb-gleich="woanders">${esc(g.text)}</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-zu">Gut</button></div><div class="hb-worte"><button class="hb-wort" data-a="hb-gleich-laden" data-trotzdem="1">Das Gerät habe ich nicht mehr</button></div>`);
  if (g.schritt === 'nummer') return karte(`<p style="margin:4px 0">Am anderen Gerät: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“ › „Weiteres Gerät“ › „Geräte nebeneinander“, dann diese Zahl:</p><p class="hb-ziffern" data-hb-nummer>${esc(g.nummer)}</p><div class="reihe" style="margin:0">${zu}</div>`);
  if (g.schritt === 'pruefen') return karte(`<p style="margin:4px 0">Steht auf beiden Geräten dieselbe Zahl?</p><p class="hb-ziffern" data-hb-pruefzahl>${esc(g.zahl)}</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-ja">Ja, dieselbe</button><button class="knopf hell" data-a="hb-gleich-nein">Nein</button></div>`);
  if (g.schritt === 'code') return karte(`<form class="felder hb-klein" data-form="hb-gleich-code">${serverFeld}<label><span class="hb-lz">Einladung${infoI('Der Link oder der Zugangscode, den du für den Server bekommen hast. Du brauchst ihn nur einmal, auf diesem Gerät. Wer den Server betreibt, erzeugt ihn dort mit „Person zulassen“.', 'code')}</span><input class="feld" name="c" value="${esc(g.c || '')}" placeholder="vom Server" autocomplete="off" spellcheck="false"></label>${wort}${name}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Beginnen</button>${zu}</div></form>`);
  const frueher = hb.l?.buch.vorher?.[0]; // beim Verbinden ersetzt (0.9.83)
  if (g.schritt === 'dazu') return karte(`<form class="felder hb-klein" data-form="hb-gleich-dazu">${serverFeld}<p class="hinweis" style="margin:0;text-align:left">Derselbe Name und derselbe Code wie auf deinem ersten Gerät.</p>${wort}${name}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Verbinden</button>${zu}</div><button class="hb-wort" type="button" data-a="hb-gleich-ziffern">Geräte nebeneinander</button></form>`);
  if (g.schritt === 'eigen') return karte(`<form class="felder hb-klein" data-form="hb-gleich-eigen">${wort}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Festlegen</button>${zu}</div></form>`);
  if (g.schritt === 'mehr') return karte(`<p style="margin:4px 0" data-hb-mehr>${g.l?.server ? 'Auf dem anderen Gerät: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“ › „Weiteres Gerät“. Dort die Adresse deines Servers, deinen Namen und deinen Code eingeben.' : 'Auf dem anderen Gerät: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“ antippen, dann drei Sekunden auf diese Überschrift drücken. Die vier Ziffern eingeben, dann „Ich habe Name und eigenen Code“.'}</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-zu">Gut</button></div><div class="hb-worte"><button class="hb-wort" data-a="hb-gleich-eigen">Code ändern</button><button class="hb-wort" data-a="hb-gleich-einladen">Geräte nebeneinander</button></div>`);
  if (g.schritt === 'zahl') return karte(`<form class="felder hb-klein" data-form="hb-gleich-zahl">${serverFeld}<label>Die vier Ziffern vom anderen Gerät<input class="feld" name="z" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000"></label>${name}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Verbinden</button>${zu}</div></form>`);
  if (!g.l?.an) return karte(`${g.l?.fehler === 'beendet' ? '<p style="margin:4px 0" data-hb-gleich="beendet">Der Abgleich wurde beendet. Deine Buchungen sind alle noch da.</p>' : ''}${familie ? '<p class="hinweis" data-hb-familie style="margin:4px 0 0;text-align:left">Family-Projekt-Server</p>' : ''}<div class="reihe" style="margin:6px 0 0">${T().verbinden ? '<button class="knopf pm-knopf" data-a="verbinden-qr">Mit QR-Code</button>' : ''}<button class="knopf hell" data-a="hb-gleich-beginnen">Erstes Gerät</button><button class="knopf hell" data-a="hb-gleich-dazu">Weiteres Gerät</button></div>${frueher ? `<p style="margin:8px 0 0" data-hb-frueher>Früheres Haushaltsbuch, ${hbZahlWort(frueher.zahl, 'Buchung', 'Buchungen')}<br><button class="hb-wort" type="button" data-a="hb-frueher">Zurückholen</button></p>` : ''}`);
  const l = g.l; if (g.schritt === 'ende') return karte(`<p style="margin:4px 0">Die Buchungen bleiben auf allen Geräten.</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-weg">Nur dieses Gerät abmelden</button><button class="knopf hell rot-text" data-a="hb-gleich-weg" data-alle="1">Für alle Geräte beenden</button>${zu}</div>`);
  return karte(`<p style="margin:4px 0" data-hb-gleich="${l.fehler ? 'fehler' : 'an'}">${esc(l.geraete.join(', '))}<br><small style="color:${l.fehler ? 'var(--red)' : 'var(--muted)'}">${serverDa(l) ? serverSteht(l) : ''}${l.fehler ? `${esc(l.fehler)} Wird von selbst nachgeholt.` : ''}${l.zuletzt && !serverDa(l) ? `${l.fehler ? ' Zuletzt' : 'Abgeglichen'} ${hbUhr(l.zuletzt)}.` : ''}</small></p>
    <div class="hb-worte"><button class="hb-wort" data-a="hb-gleich-jetzt">Jetzt abgleichen</button>${T().verbinden ? '<button class="hb-wort" data-a="verbinden-qr">Gerät mit QR-Code hinzufügen</button>' : ''}<button class="hb-wort" data-a="hb-gleich-laden">Gerät hinzufügen</button><button class="hb-wort" data-a="hb-gleich-ende">Beenden</button>${T().briefe && !br.s?.an ? '<button class="hb-wort" data-a="br-weiter">Auch Briefe und Dokumente ›</button>' : ''}${frueher ? '<button class="hb-wort" data-a="hb-frueher">Früheres zurückholen</button>' : ''}</div>`);
}
/** Hier steht schon ein Haushaltsbuch: erst fragen, dann verbinden. Ein Ja gilt, bis die Karte zu ist (falscher Code, noch einmal). */
const hbErsetzen = async () => { if (!hb.gl.voll || hb.gl.ersetzen) return true; const n = hb.l.echte.length, ja = await window.PAFrage('Haushaltsbuch auf diesem Gerät ersetzen?', `${n ? `Hier ${n === 1 ? 'steht' : 'stehen'} ${hbZahlWort(n, 'Buchung', 'Buchungen')}. ` : ''}Danach siehst du hier das Haushaltsbuch vom anderen Gerät. Deins bleibt aufgehoben, du kannst es hier zurückholen.`); if (ja) hb.gl.ersetzen = true; return ja; };
const hbGleichNeu = (teil = {}) => { hb.gl = { ...hb.gl, ...teil }; if (s.offen === 'geld' && hb.tab === 'konto') stadtNeu(); };
const hbGleichStand = async () => { if (G()) hbGleichNeu({ l:await G().lage() }); };
const hbGleichAb = e => { G().abbrechen(); hbGleichNeu({ schritt:null, frei:false, code:'' }); if (e) toast(fehlerText(e)); };
/* Die Prüfzahl zeigen und auf „Ja“ oder „Nein“ warten */
const hbGleichFrage = zahl => new Promise(ja => { hb.glAntwort = ok => { hb.glAntwort = null; if (ok) hbGleichNeu({ schritt:'warten', text:'Verbinde …' }); ja(ok); }; hbGleichNeu({ schritt:'pruefen', zahl }); });
async function hbGleichEinladen(){
  hbGleichNeu({ schritt:'warten', text:'Zahl wird geholt …' });
  try { const ok = await G().einladen(nummer => hbGleichNeu({ schritt:'nummer', nummer }), hbGleichFrage); hbGleichNeu({ schritt:null }); if (ok) { toast('Verbunden. Das andere Gerät holt jetzt alles.'); setTimeout(hbGleichen, 5000); } } catch (e) { hbGleichAb(e); }
}
/* Von selbst: beim Öffnen, beim Zurückkehren, kurz nach jeder Änderung, jede Minute, solange die Akte zu sehen ist */
let hbGleichUhr = 0; const hbGleichen = (gleich = true) => { if (!G()) return; clearTimeout(hbGleichUhr); hbGleichUhr = setTimeout(async () => { try { const l = await G().lage(); if (l.an) await G().jetzt(); else if (!hb.gl) hbGleichNeu({ l }); } catch { /* nächstes Mal */ } }, gleich === true ? 0 : 1500); };
addEventListener('privateakte:abgeglichen', async ev => { const d = ev.detail; hb.gl = { ...hb.gl, l:d };
  if (d.anders) { if (s.offen === 'geld') { await pmLaden(false); if (d.neu && !hb.meldung) hb.meldung = { text:`Vom anderen Gerät: ${hbZahlWort(d.neu, 'Buchung', 'Buchungen')}.`, knoepfe:[] }; stadtNeu(); } void hbBons(); }
  else if (s.offen === 'geld' && hb.tab === 'konto' && !hb.gl.schritt) stadtNeu(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) hbGleichen(); }); addEventListener('online', () => hbGleichen()); setInterval(() => { if (!document.hidden) hbGleichen(); }, 60000);

/* ---------- Bon hakt die Einkaufsliste ab (0.9.77; src/einkaufsliste.ts, Zuordnung src/haushalt/liste.ts) ---------- */
const EL = () => T()?.einkaufsliste;
const HB_LISTE_INFO = 'Die Liste kommt aus Mein Rezeptbuch. Liest die Akte einen Bon, hakt sie ab, was darauf steht. Ist sie nicht sicher, fragt sie und merkt sich die Antwort. Du kannst hier auch etwas dazuschreiben. Läden, Beträge und Bons gehen nie dorthin. Mit Mein Rezeptbuch auf demselben Handy bleibt alles auf dem Handy. Mit einem anderen Gerät läuft es verschlüsselt über den Server von Family-Projekt. Abgeglichen wird, solange die Akte offen ist.';
/* Mein Rezeptbuch auf demselben Handy (0.9.82): ein Tipp führt hin, dort ein Tipp, hier ein „Ja“ – keine Ziffern, kein Server */
const hbRezeptbuch = async () => { try { return !!(await window.Capacitor.Plugins.PaListe.rezeptbuch()).da; } catch { return false; } };
const hbListeNeu = (teil = {}, ueberall) => { hb.li = { ...hb.li, ...teil }; if (s.offen === 'geld' && (ueberall || hb.tab === 'konto' || hb.tab === 'einkaeufe')) stadtNeu(); };
function hbListeKarte(){
  const g = hb.li; if (!EL() || !g?.l) return ''; const karte = x => `<div class="karte hb-karte" id="hb-liste">${`<b>Einkaufsliste abhaken</b>${infoI(HB_LISTE_INFO, 'liste')}`}${x}</div>`, zu = '<button class="knopf hell" type="button" data-a="hb-liste-zu">Abbrechen</button>';
  if (g.schritt === 'warten') return karte(`<p data-hb-liste="warten">Verbinde …</p><div class="reihe" style="margin:0">${zu}</div>`);
  if (g.schritt === 'pruefen') return karte(`<p style="margin:4px 0">Steht in Mein Rezeptbuch dieselbe Zahl?</p><p class="hb-ziffern" data-hb-pruefzahl>${esc(g.zahl)}</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-liste-ja">Ja, dieselbe</button><button class="knopf hell" data-a="hb-liste-nein">Nein</button></div>`);
  if (g.schritt === 'zahl') return karte(`<form class="felder hb-klein" data-form="hb-liste-zahl"><label>Vier Ziffern aus Mein Rezeptbuch${infoI('In Mein Rezeptbuch: Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ › „Weiteres Gerät“ › „Nur die Einkaufsliste“. Sind beide Apps auf demselben Handy, geht es ohne Ziffern: dort „Portemonnaie auf diesem Handy“ antippen (Mein Rezeptbuch ab 0.55.0).', 'liste-zahl')}<input class="feld" name="z" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000"></label><div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Verbinden</button>${zu}</div></form>`);
  if (!g.l.an) return karte(`<div class="reihe" style="margin:6px 0 0">${g.hier ? '<button class="knopf pm-knopf" data-a="hb-liste-hier">Auf diesem Handy verbinden</button><button class="knopf hell" data-a="hb-liste-dazu">Anderes Gerät</button>' : '<button class="knopf pm-knopf" data-a="hb-liste-dazu">Mit Mein Rezeptbuch verbinden</button>'}</div>`);
  return karte(`<p style="margin:4px 0" data-hb-liste="${g.l.fehler ? 'fehler' : 'an'}">Verbunden, ${hbZahlWort(g.l.offen.length, 'Sache', 'Sachen')} offen.<br><small style="color:${g.l.fehler ? 'var(--red)' : 'var(--muted)'}">${g.l.fehler ? esc(g.l.fehler) : ''}${g.l.zuletzt ? `${g.l.fehler ? ' Zuletzt' : 'Abgeglichen'} ${hbUhr(g.l.zuletzt)}.` : ''}</small></p><div class="hb-worte"><button class="hb-wort" data-a="hb-liste-jetzt">Jetzt abgleichen</button><button class="hb-wort" data-a="hb-liste-ende">Beenden</button></div>`);
}
/* Unter „Einkäufe“: eine Zeile, ein Tipp zeigt, was noch offen ist. Eine Sache antippen: Zahl und Zutat in zwei Feldern (Klaus 30.12.2026); bei Zutaten aus einem Rezept nur die Zahl. */
const hbListeSache = x => { const k = esc(x.schluessel); return hb.li.aendert?.k === x.schluessel ? `<form class="hb-li-form" data-form="hb-liste-aendern" autocomplete="off"><input class="feld hb-li-zahl" name="z" value="${esc(x.zahl)}" inputmode="decimal" maxlength="24" enterkeyhint="done" aria-label="Zahl">${x.einheiten.length ? `<select class="feld hb-li-einheit" name="e" aria-label="Einheit">${x.einheiten.map(([w, t]) => `<option value="${esc(w)}" ${w === x.wahl ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}${x.eigen ? `<input class="feld" name="n" value="${esc(x.rest)}" maxlength="120" enterkeyhint="done" aria-label="Was">` : `<span>${esc(x.name)}</span>`}<button class="knopf" type="submit" aria-label="Fertig">${ic('haken')}</button></form>` : `<span class="hb-li">${x.zeig ? `<button type="button" class="hb-li-menge" data-a="hb-liste-sache" data-einheit="1" data-k="${k}" aria-label="${esc(`${x.menge} ${x.name}: Menge ändern`)}"><b>${esc(x.zeig)}</b></button> ` : ''}<button type="button" class="hb-li-was" data-a="hb-liste-ab" data-k="${k}">${esc(x.name)}${x.preis ? ` <i>${esc(x.preis)}</i>` : ''}</button><button type="button" class="hb-li-stift" data-a="hb-liste-sache" data-k="${k}" aria-label="${esc(x.name)} ändern">${ic('stift')}</button></span>`; };
/* Nach dem Abhaken rückt die nächste Zeile unter den Finger: ein schneller zweiter Tipp träfe das Falsche (0.9.83) */
let hbListeRuhe = 0;
const hbListeZeile = () => { const l = hb.li?.l; if (!l?.an) return ''; const auf = hb.li.auf !== false; return `<button class="hb-liste-zeile" data-a="hb-liste-auf" aria-expanded="${auf}"><span>Einkaufsliste</span><span>${l.offen.length ? `${l.offen.length} offen` : 'alles da'}</span></button>${auf && l.offen.length ? `<div class="hb-liste-offen" data-hb-liste-offen>${l.offen.map(hbListeSache).join('')}</div>` : ''}${auf ? `<form class="reihe hb-liste-dazu" data-form="hb-liste-neu"><input class="feld" name="t" maxlength="120" placeholder="Was fehlt noch?" aria-label="Auf die Einkaufsliste schreiben" autocomplete="off" enterkeyhint="done">${hbSprichGeht() ? `<button type="button" class="suchknopf hb-mikro ${hbMik.an && hbMik.wo === 'liste' ? 'an' : ''}" data-a="hb-sprich" aria-label="Für die Einkaufsliste sprechen" aria-pressed="${hbMik.an && hbMik.wo === 'liste'}" title="Sprechen: 10 Eier, Milch und Brot">${ic('mikro')}</button>` : ''}<button class="chip" type="submit">Dazu</button></form>` : ''}`; };
/* Einkaufsliste per Sprache (Klaus 29.12.2026: „wenn man keinen Finger frei hat zum Tippen, ist das wichtig“): einmal tippen, reden, fertig. Zwei Sekunden Ruhe nach dem letzten Wort, dann steht es auf der Liste, mit
   „Rückgängig“. Ein zweiter Tipp beendet sofort. Wer selbst ins Feld tippt, behält es dort. Gehört wird mit derselben Erkennung wie überall in der Akte (sprache.js), die Wahl steht hinter ☰ › Spracherkennung. */
const HB_RUHE = 2000, hbMik = { an:false, sitzung:null, startet:false, uhr:0, vor:'', wo:'liste' };
/** Mit eigenem Namen und Code dazukommen. Gehört das Buch der anderen App (Private Akte oder Familienakte), wird vorher gefragt. */
/** Gehört das Buch der anderen Akte, wird vorher gefragt. */
const hbAndere = tun => tun(false).catch(e => { if (e?.art !== 'andere') throw e; if (!confirm(e.message)) throw new Error('Nicht verbunden.'); return tun(true); });
const hbVerbinden = (eigen, n, voll, server) => hbAndere(ja => G().verbinden(eigen, n, voll, server, ja));
const hbVerbunden = l => { hb.gl = { l, schritt:null }; hbGleichNeu(); return pmLaden(false).then(() => { hb.ohneStart = false; stadtNeu(); toast(l.fehler ? l.fehler : 'Verbunden. Beide Geräte zeigen jetzt dasselbe.'); }); };
const hbSprichGeht = () => !!T()?.diktat?.moeglich?.() && !!EL()?.gesprochen, hbSprichFeld = () => $('fensterort').querySelector(hbMik.wo === 'frage' ? '#hb-frage-feld' : '[data-form=hb-liste-neu] [name=t]');
const hbMikZeig = () => { for (const k of document.querySelectorAll('[data-a=hb-sprich]')) { const an = hbMik.an && (k.dataset.wo || 'liste') === hbMik.wo; k.classList.toggle('an', an); k.setAttribute('aria-pressed', String(an)); } };
function hbSprichEnde(nehmen){ clearTimeout(hbMik.uhr); const an = hbMik.an; hbMik.an = false; if (an) hbMik.sitzung?.stop(); hbMikZeig(); const f = hbSprichFeld(), t = f?.value.trim(); if (!nehmen || !an || !t) return; if (hbMik.wo === 'frage') return hbFragen(t); f.value = ''; void hbGesprochen(t); }
async function hbGesprochen(satz){
  if (hb.li.schreibt) return; hb.li.schreibt = true;
  try { const r = await EL().gesprochen(satz, window.PASprache?.sprich?.() || 'de'), l = await EL().lage(), teile = [];
    if (r.dazu.length) teile.push(`Auf der Einkaufsliste: ${r.dazu.map(x => x.text).join(', ')}.`); if (r.ab.length) teile.push(`Abgehakt: ${r.ab.map(x => x.name).join(', ')}.`); if (r.schon.length) teile.push(`Steht schon da: ${r.schon.join(', ')}.`);
    for (const x of r.nicht) teile.push(x.art === 'ab' ? `„${x.text}“ steht nicht auf der Liste.` : 'Läden und Löschen gehen in Mein Rezeptbuch.');
    if ((r.dazu.length || r.ab.length) && l.fehler) teile.push('Geht hinaus, sobald das Netz da ist.');
    hb.li = { ...hb.li, l }; hb.meldung = { text:[...new Set(teile)].join(' ') || 'Das habe ich nicht verstanden.', knoepfe:r.dazu.length || r.ab.length ? [{ wort:'Rückgängig', tun:async () => { try { for (const x of r.dazu) await EL().dazuZurueck(x.id); if (r.ab.length) await EL().zurueck(r.ab.map(x => x.schluessel)); hbListeNeu({ l:await EL().lage() }, true); } catch (e) { toast(fehlerText(e)); } } }] : [] };
  } catch (e) { const f = hbSprichFeld(); if (f && !f.value) f.value = satz; toast(fehlerText(e)); return; } finally { hb.li.schreibt = false; }
  stadtNeu();
}
document.addEventListener('input', ev => { if (hbMik.an && ev.isTrusted && ev.target === hbSprichFeld()) hbSprichEnde(false); });
function hbListeFrage(){
  const f = hb.li?.fragen || []; if (!f.length || hb.fragen.length) return ''; const l = f.slice(0, 8), an = hb.li.an || {};
  return `<div class="karte hb-frage hb-liste-frage" data-hb-frage="liste"><b>Einkaufsliste: ist es das?</b>${l.map((x, i) => `<label class="hb-haken"><input type="checkbox" data-hb-liste-an="${i}" ${(an[i] ?? x.an) ? 'checked' : ''}><span>${esc(x.menge ? `${x.menge} ${x.name}` : x.name)} <small>Bon: ${esc(x.artikel)}${x.knapp ? `, nur ${esc(x.knapp)}` : ''}</small></span></label>`).join('')}<div class="hb-worte"><button class="hb-wort" data-a="hb-liste-antwort">Fertig</button></div></div>`;
}
/* Neue Bons gegen die Liste halten: nach jedem Bon, beim Öffnen des Portemonnaies, wenn das Netz wiederkommt. Nie zweimal zugleich. */
let hbListeLauf = null, hbListeNochmal = false;
async function hbListe(still){
  if (T()?.haushalt && !H().istFrei()) return H().wennFrei('liste', () => hbListe(true));
  if (!EL()) return; if (hbListeLauf) { hbListeNochmal = true; return hbListeLauf; }
  return hbListeLauf = (async () => { try {
    const l0 = await EL().lage(); if (!l0.an) { const hier = await hbRezeptbuch(); if (!hb.li?.l || hb.li.l.an || !!hb.li.hier !== hier) hbListeNeu({ l:l0, fragen:[], hier }); return; } if (!hb.li?.l) hb.li = { ...hb.li, l:l0 };
    const r = await EL().pruefen(await H().lesen()); while (hb.liest || hb.prueft) await new Promise(ja => setTimeout(ja, 150)); /* erst sagt der Bon, was er ist */ if (r.lage.an && !(await EL().lage()).an) return; /* inzwischen abgemeldet */ const jetzt = await H().lesen(); if (H().trennt(jetzt) && await H().listeIstPrivat(jetzt, (id, n) => EL().getroffen(id, n))) { await pmLaden(false); if (s.offen === 'geld') stadtNeu(); } const alt = JSON.stringify([hb.li?.fragen, hb.li?.l]); if (JSON.stringify(hb.li?.fragen) !== JSON.stringify(r.fragen)) hb.li = { ...hb.li, an:{} }; hb.li = { ...hb.li, l:r.lage, fragen:r.fragen };
    if (r.ab.length) { const t = `Einkaufsliste: ${r.ab.length > 3 ? `${r.ab.length} Sachen` : r.ab.map(x => x.name).join(', ')} abgehakt.`, k = { wort:'Haken zurück', tun:() => hbListeZurueck(r.ab.map(x => x.schluessel)) };
      if (s.offen === 'geld') { hb.meldung = hb.meldung ? { text:`${hb.meldung.text} ${t}`, knoepfe:[...hb.meldung.knoepfe, k] } : { text:t, knoepfe:[k] }; stadtNeu(); hbInsBild(); } else if (!still) toast(t); }
    else if (JSON.stringify([hb.li.fragen, hb.li.l]) !== alt && s.offen === 'geld' && !document.activeElement?.closest?.('#fensterort form')) stadtNeu();
  } catch { /* beim nächsten Mal */ } finally { hbListeLauf = null; if (hbListeNochmal) { hbListeNochmal = false; void hbListe(still); } } })();
}
async function hbListeZurueck(schluessel, gelernt = []){ try { if (gelernt.length) await H().listeLernen(Object.fromEntries(gelernt.map(k => [k, null]))); const l = await EL().zurueck(schluessel); hb.meldung = { text:'Steht wieder offen auf der Liste.', knoepfe:[] }; hbListeNeu({ l }, true); } catch (e) { toast(fehlerText(e)); } }
document.addEventListener('change', ev => { const id = ev.target.dataset?.hbUm, nach = ev.target.value; if (!id || !nach) return; hb.offen = null; void hbTun(() => H().umbuchen(id, nach), `Auf eigenes Konto (${hbOrt(nach)}). Zählt nicht als Ausgabe.`, z => [{ wort:'Rückgängig', tun:() => hbTun(() => H().umbuchenZurueck(z), 'Rückgängig gemacht.') }]); });
document.addEventListener('change', ev => { const d = ev.target.dataset?.hbMit; if (d && hb.geben) hb.geben.ohne = ev.target.checked ? hb.geben.ohne.filter(x => x !== d) : [...hb.geben.ohne, d]; });
document.addEventListener('change', ev => { const i = ev.target.dataset?.hbListeAn; if (i !== undefined) hb.li.an = { ...hb.li.an, [i]:ev.target.checked }; });
/* Verbinden ohne Ziffern (Klaus 29.12.2026, 0.9.78): Mein Rezeptbuch auf demselben Handy hat seine Einkaufsliste herübergereicht (Android, ListeAnnehmen). Hier ein „Ja“, dann läuft es wie mit den vier Ziffern. */
async function hbAngebot(){
  if (T()?.haushalt && !H().istFrei()) return H().wennFrei('angebot', hbAngebot);
  let a; try { a = await window.Capacitor.Plugins.PaListe.holen(); } catch { return; } if (!a?.liste) return;
  for (let i = 0; i < 300 && (echt.liste === null || !EL()); i++) await new Promise(ja => setTimeout(ja, 200)); if (!EL()) return;
  try { const da = await EL().kennt(a); if (da === 'gleich') { toast('Die Einkaufsliste ist schon verbunden.'); return void hbListe(); }
    if (!await PAFrage('Einkaufsliste verbinden?', `Dein Portemonnaie hakt dann in Mein Rezeptbuch ab, was auf dem Bon steht.${da ? ' Die bisherige Verbindung endet.' : ''}`)) return;
    const l = await EL().uebernehmen(a, 'Portemonnaie', await H().lesen()); hb.li = { l }; toast(l.fehler || `Verbunden, ${hbZahlWort(l.offen.length, 'Sache', 'Sachen')} offen.`);
    if (!$('rahmenort').innerHTML && !window.PADok?.offen && (!$('fensterort').innerHTML || s.offen === 'geld')) { hb.tab = 'einkaeufe'; fStadt('geld'); await pmLaden(); }
  } catch (e) { toast(fehlerText(e)); }
}
/* Dreifach nachgesehen (Ereignis, Zurückkehren, Start): abgeholt wird das Angebot trotzdem nur einmal */
if (window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.PaListe) { window.Capacitor.Plugins.PaListe.addListener?.('da', () => void hbAngebot()); document.addEventListener('visibilitychange', () => { if (!document.hidden) void hbAngebot(); }); setTimeout(hbAngebot); }
addEventListener('online', () => { if (hb.li?.l?.an) void hbListe(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && (hb.li?.l?.an || (s.offen === 'geld' && hb.li?.l))) void hbListe(true); });

/* ---------- Ansicht ----------
   Klaus 29.12.2026: „nur noch die Beträge zu sehen, wie in einem Portemonnaie … erst, wenn ich sie heraushole … die anderen Sachen in der Strich-Icon verborgen“. Vorn stehen Monat, Beträge, „Bon fotografieren“ und
   „Eintragen“. Darunter die Reiter, ein zweiter Tipp legt sie weg; die Listen klappen mit ihrer Summe ein. Alles zum Einstellen steht hinter ☰, immer nur eine Karte offen.
   ⛔ Regel (Klaus): was neu dazukommt, kommt hinter ☰, Erklärungen hinter ⓘ, nie als neue Karte nach vorn. Vorn bleiben nur Rückmeldungen und Fragen, die etwas von ihm brauchen. */
const hbZusammen = () => { let w = null; try { w = localStorage.getItem('fa_pm_fach'); } catch { /* dann die Übersicht */ } hb.tab = ['', 'buchungen', 'einkaeufe'].includes(w) ? w : 'uebersicht'; hb.menue = null; hb.nur = ''; hb.eintragen = false; hbSprichEnde(false); hb.fr = { auf:false, text:'', zeit:null, erg:null, gruppen:[], dazu:[], nah:[], mehr:false, denkt:false }; }; hbZusammen();
/** Eine Liste mit Summe in der Kopfzeile, ein Tipp klappt sie ein oder aus (Klaus: „Eine Art Dashboard … wenn ich es aufklappe, wie viel habe ich dafür ausgegeben“). Gemerkt je Gerät. */
const hbKlapp = (k, name, wert, inhalt) => { const auf = !hb.zu.includes(k); return `<div class="hb-klapp" id="hb-klapp-${k}"><button class="hb-m-zeile" data-a="hb-klapp" data-k="${k}" aria-expanded="${auf}"><span>${name}</span><small>${wert}</small><i aria-hidden="true">${auf ? '▴' : '▾'}</i></button>${auf ? `<div class="hb-t-innen">${inhalt()}</div>` : ''}</div>`; };
/* ---------- Privat oder Firma (0.9.80) ---------- Ab Werk aus: wer es nicht einschaltet, sieht davon nichts. */
const hbTrennt = () => !!hb.l && H().trennt(hb.l);
const hbFirmaKarte = () => `<b>Privat und Firma trennen</b>${infoI('An jedem Artikel steht dann „privat“ oder „Firma“. Ein Tipp stellt um, mit dem Finger nach unten ziehen stellt mehrere auf einmal um. Die Akte merkt es sich für das nächste Mal. Was auf der Einkaufsliste stand, ist privat.', 'firma')}<div class="reihe" style="margin:6px 0 0"><button class="knopf ${hbTrennt() ? 'hell' : 'pm-knopf'}" data-a="hb-trennen" data-an="${hbTrennt() ? 0 : 1}">${hbTrennt() ? 'Ausschalten' : 'Einschalten'}</button></div>`;
const hbPF = (f, attr) => `<button type="button" class="hb-pf ${f ? 'firma' : ''}" ${attr} aria-pressed="${!!f}" aria-label="${f ? 'Firma, umstellen auf privat' : 'privat, umstellen auf Firma'}">${f ? 'Firma' : 'privat'}</button>`;
const hbPFAlle = (id, l, ganz) => { const alle = l.length ? l.every(x => x.f) : !!ganz, keine = l.length ? !l.some(x => x.f) : !ganz; return `<div class="hb-pf-alle" role="group" aria-label="Alles auf einmal"><button type="button" class="chip ${keine ? 'an' : ''}" data-a="hb-firma" data-id="${esc(id)}" data-nr="alle" data-f="0">Alles privat</button><button type="button" class="chip ${alle ? 'an' : ''}" data-a="hb-firma" data-id="${esc(id)}" data-nr="alle" data-f="1">Alles Firma</button></div>`; };
const hbFirmaListe = () => hbS().echte.filter(b => b.am.slice(0, 7) === pm.monat).map(b => ({ b, c:H().firmaCent(b) })).filter(x => x.c > 0);
const hbFirmaAuf = () => { const l = hbFirmaListe(); return `${l.map(({ b, c }) => `<button class="hb-posten" data-a="hb-zum-kauf" data-id="${esc(b.id)}" data-am="${b.am}"><span>${tagText(b.am)} · ${esc(b.titel)}${c < -b.cent ? ` <small>von ${hbEuro(-b.cent)}</small>` : ''}</span><span class="hb-cent">${hbEuro(c)}</span></button>`).join('') || '<p class="leer">In diesem Monat nichts für die Firma.</p>'}${l.length ? '<button class="knopf hell klein" style="margin-top:8px" data-a="hb-firma-tabelle">Als Tabelle</button>' : ''}`; };
const hbFirmaCsv = () => { const q = t => `"${String(t).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`; return ['Tag;Laden;Was;Betrag', ...hbFirmaListe().flatMap(({ b, c }) => { const l = (b.artikel || []).filter(x => x.f), s = l.reduce((a, x) => a + x.c, 0); return [...l.map(x => [b.am, q(b.titel), q(H().wareName(hb.l, x.n)), hbZahl(x.c)].join(';')), ...(s !== c ? [[b.am, q(b.titel), q(l.length ? 'nicht einzeln gelesen' : 'Ausgabe'), hbZahl(c - s)].join(';')] : [])]; })].join('\r\n'); };
const hbFirma = async (id, nr, f) => { await hbTun(() => H().firmaSetzen(id, nr, f), null); bpFirma(id, nr, f); };
/* „Haken setzen, von oben nach unten“ (Klaus): der erste Tipp bestimmt, wohin; wer den Finger dabei herunterzieht, stellt jede Zeile darunter mit um. Geschrieben wird einmal, beim Loslassen. */
{ let z = null; const mal = e => { const n = +e.dataset.nr; if (z.nr.has(n)) return; z.nr.add(n); e.classList.toggle('firma', z.f); e.setAttribute('aria-pressed', String(z.f)); e.textContent = z.f ? 'Firma' : 'privat'; };
  document.addEventListener('pointerdown', ev => { const e = ev.target.closest?.('.hb-pf'); if (!e || ev.button > 0) return; ev.preventDefault(); z = { id:e.dataset.pf, f:e.getAttribute('aria-pressed') !== 'true', nr:new Set() }; mal(e); });
  document.addEventListener('pointermove', ev => { if (!z) return; const e = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.hb-pf'); if (e && e.dataset.pf === z.id) mal(e); });
  const los = () => { if (!z) return; const { id, f, nr } = z; z = null; void hbFirma(id, [...nr], f); }; document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
  document.addEventListener('click', ev => { const e = ev.target.closest?.('.hb-pf'); if (e && ev.detail === 0) void hbFirma(e.dataset.pf, [+e.dataset.nr], e.getAttribute('aria-pressed') !== 'true'); }); /* Tastatur */ }
const HB_STRICHE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
/* ---------- Fragen (0.9.83) ----------
   Klaus 30.12.2026: „wie viel Geld habe ich ausgegeben für … Autofahren … Dieses Jahr. Oder 2025 … Und dann wird es automatisch zusammengezogen.“ Die Lupe macht aus der Monatszeile das Suchfeld, vorn kommt nichts dazu.
   Gezählt wird nur Sicheres. Was ähnlich klingt oder dem Sinn nach passt, steht unter „Vielleicht auch“ und zählt erst nach einem Tipp. */
const hbFrageNr = { n:0 };
function hbFragen(text, zeit = null){
  const f = hb.fr, t = (text ?? f.text).trim(); if (!t) return $('hb-frage-feld')?.focus(); const nr = ++hbFrageNr.n;
  hb.fr = { ...f, auf:true, text:t, zeit, gruppen:[], dazu:t === f.text ? f.dazu : [], nah:[], mehr:false, denkt:false }; hbFrageRechnen(); stadtNeu();
  const r = hb.fr.erg; if (r) void H().verwandt(r).catch(() => []).then(l => { if (nr !== hbFrageNr.n || !l.length) return; hb.fr.nah = l; if (s.offen === 'geld' && hb.fr.auf) { const o = $('hb-f-vielleicht'); if (o) o.innerHTML = hbFrageVielleicht(); } });
}
/* Erst weg mit der alten Antwort, dann rechnen: geht etwas schief, steht nie die Summe der vorigen Frage unter der neuen (Fund HS-WPP) */
const hbFrageRechnen = () => { hb.fr.erg = null; hb.fr.fehler = false; try { hb.fr.erg = H().frage(hbS(), hb.fr.text, hb.fr.zeit || undefined); } catch (e) { hb.fr.fehler = true; console.warn('Frage ans Portemonnaie:', e?.name); } };
const hbFrageErgebnis = () => { hbFrageRechnen(); if (hb.fr.erg) try { return hbAntwort(); } catch (e) { hb.fr.erg = null; hb.fr.fehler = true; console.warn('Frage ans Portemonnaie:', e?.name); } return '<div class="karte hb-antwort" data-hb-antwort data-hb-f-fehler role="status"><p style="margin:0">Das konnte ich nicht ausrechnen. Bitte frag es mit anderen Worten.</p></div>'; };
/** Vorschläge: erst, was ähnlich heißt, dann, was dem Sinn nach passt */
const hbFrageVor = () => { const { erg, nah } = hb.fr, da = new Set(erg.a.vielleicht.map(g => g.name)); return [...erg.a.vielleicht.slice(0, 8), ...nah.filter(g => !da.has(g.name))]; };
const hbFrageVielleicht = () => { const l = hbFrageVor(); return l.length ? `<b>Vielleicht auch</b><div class="chips">${l.map(g => { const an = hb.fr.dazu.includes(g.name); return `<button type="button" class="chip ${an ? 'an' : ''}" data-a="hb-f-dazu" data-n="${esc(g.name)}" aria-pressed="${an}">${an ? '✓' : '+'} ${esc(g.name)} ${hbEuro(g.cent)}</button>`; }).join('')}</div>` : ''; };
const hbFrageZeile = () => `<form class="hb-f-zeile" data-form="hb-frage" role="search">${ic('lupe')}<input class="feld" id="hb-frage-feld" name="t" value="${esc(hb.fr.text)}" maxlength="200" placeholder="Wie viel für …?" aria-label="Frage ans Portemonnaie" autocomplete="off" enterkeyhint="search">${T()?.diktat?.moeglich?.() ? `<button type="button" class="suchknopf hb-mikro ${hbMik.an && hbMik.wo === 'frage' ? 'an' : ''}" data-a="hb-sprich" data-wo="frage" aria-label="Frage sprechen" aria-pressed="${hbMik.an && hbMik.wo === 'frage'}" title="Sprechen: Wie viel für Tanken dieses Jahr?">${ic('mikro')}</button>` : ''}<button type="button" class="suchknopf" data-a="hb-frage-zu" aria-label="Suche schließen">${ic('zu')}</button></form>`;
function hbAntwort(){
  const { g, a } = hb.fr.erg, dazu = hbFrageVor().filter(x => hb.fr.dazu.includes(x.name)), gruppen = [...a.gruppen, ...dazu].sort((x, y) => y.cent - x.cent), cent = a.cent + dazu.reduce((n, x) => n + x.cent, 0);
  const zeiten = H().zeitWahl(), neben = [a.imMonat && !dazu.length ? `rund ${hbEuro(a.imMonat)} im Monat` : '', a.geschaetzt ? `davon ${hbEuro(a.geschaetzt)} geschätzt` : ''].filter(Boolean).join(' · ');
  const posten = x => x.posten.slice(0, 40).map(p => `<button class="hb-posten" data-a="hb-zum-kauf" data-id="${esc(p.buchung)}" data-am="${p.am}"><span>${tagText(p.am)}${p.laden && p.laden !== x.name ? ` · ${esc(p.laden)}` : ''}${p.geschaetzt ? ' <small>geschätzt</small>' : ''}</span><span class="hb-cent">${hbEuro(p.cent)}</span></button>`).join('') + (x.posten.length > 40 ? `<p class="hb-f-satz">und ${x.posten.length - 40} ältere</p>` : '');
  const zeigen = hb.fr.mehr ? gruppen : gruppen.slice(0, 12);
  if (g.unklar) return `<div class="karte hb-antwort" data-hb-antwort data-hb-unklar><div class="hb-f-kopf"><span>${esc(g.name)}<small>Den Zeitraum habe ich nicht verstanden. Welcher soll es sein?</small></span></div><div class="chips hb-f-zeit" role="group" aria-label="Zeitraum">${zeiten.map((z, i) => `<button type="button" class="chip" data-a="hb-f-zeit" data-i="${i}" aria-pressed="false">${z.knopf}</button>`).join('')}</div></div>`; /* nie eine Summe zu einem Zeitraum, den niemand gemeint hat */
  return `<div class="karte hb-antwort" data-hb-antwort><div class="hb-f-kopf"><span>${esc(g.name)}<small>${esc(g.zeit.name)}</small></span><b id="hb-f-summe">${hbEuro(cent)}</b></div>${neben ? `<p class="hb-f-satz" data-hb-neben>${neben}</p>` : ''}
    <div class="chips hb-f-zeit" role="group" aria-label="Zeitraum">${zeiten.map((z, i) => { const an = z.von === g.zeit.von && z.bis === g.zeit.bis; return `<button type="button" class="chip ${an ? 'an' : ''}" data-a="hb-f-zeit" data-i="${i}" aria-pressed="${an}">${z.knopf}</button>`; }).join('')}</div>
    ${gruppen.length ? `<div class="hb-f-liste">${zeigen.map(x => { const auf = hb.fr.gruppen.includes(x.name); return `<button class="hb-m-zeile" data-a="hb-f-gruppe" data-n="${esc(x.name)}" aria-expanded="${auf}"><span>${esc(x.name)}${x.posten.length > 1 ? ` <em>${x.posten.length}×</em>` : ''}</span><small>${hbEuro(x.cent)}</small><i aria-hidden="true">${auf ? '▴' : '▾'}</i></button>${auf ? `<div class="hb-t-innen">${posten(x)}</div>` : ''}`; }).join('')}</div>${gruppen.length > zeigen.length ? `<button class="hb-wort" data-a="hb-f-mehr">${gruppen.length - zeigen.length} weitere</button>` : ''}` : `<p class="leer" data-hb-nichts>Dazu ist nichts eingetragen.</p>`}
    <div id="hb-f-vielleicht" class="hb-f-vor">${hbFrageVielleicht()}</div>${a.ohneArtikel ? `<p class="hb-f-satz" data-hb-ohne>Bei ${hbEuro(a.ohneArtikel)} für Lebensmittel steht nicht, was gekauft wurde.</p>` : ''}${a.zurueck ? `<p class="hb-f-satz" data-hb-zurueck>Zurückbekommen: ${hbEuro(a.zurueck)}</p>` : ''}</div>`;
}
/** Was hinter ☰ steht: [Kennung, Name, Zustand, Karte] */
function hbMenue(){
  const gl = hb.gl?.l, li = hb.li?.l, zeilen = [['konto', 'Konto und Kontoauszug', pm.konten.length ? hbZahlWort(pm.konten.length, 'Konto', 'Konten') : 'noch keins', () => `<b>Konto und Kontoauszug</b>${pmBank()}`],
    ['bank', 'Kartenzahlungen sofort sehen', hb.bank?.paket ? hb.bank.erlaubt ? 'an' : 'noch erlauben' : 'aus', hbBankKarte], ['gleich', 'Mit anderen Geräten abgleichen', gl?.an ? gl.fehler ? 'gerade nicht' : 'an' : 'aus', hbGleichKarte], ['liste', 'Einkaufsliste', li?.an ? li.fehler ? 'gerade nicht' : 'verbunden' : 'aus', hbListeKarte], ['firma', 'Privat und Firma trennen', hbTrennt() ? 'an' : 'aus', hbFirmaKarte], ['hinaus', 'Monat übergeben', hbWegStand(), hbWeg]];
  return `<div class="hb-menue" id="hb-menue">${zeilen.map(([k, name, stand, karte]) => { const html = karte(); if (!html) return ''; const auf = hb.menue === k;
    return auf ? `<div class="hb-m-karte" data-hb-karte="${k}">${html}<button class="hb-m-zu" data-a="hb-menue" data-m="${k}" aria-expanded="true" aria-label="${name} zuklappen">▴</button></div>` : `<button class="hb-m-zeile" data-a="hb-menue" data-m="${k}" aria-expanded="false"><span>${name}</span><small ${stand === 'gerade nicht' ? 'class="rot"' : ''}>${stand}</small><i aria-hidden="true">▾</i></button>`; }).join('')}${window.PASprache ? `<button class="hb-m-zeile" data-a="hb-sprache"><span>Spracherkennung</span><small>${esc(window.PASprache.beschreibung())}</small><i aria-hidden="true">▾</i></button>` : ''}<button class="hb-m-zeile" data-a="hb-neu"><span>Portemonnaie neu anfangen</span></button></div>`;
}
function hbAnsicht(){
  const b = H().blick(hbS(), pm.monat), viele = hb.l.konten.length > 1, nur = hbS().nur, staende = nur ? H().blick(hb.l, pm.monat).staende : b.staende, hatWas = hb.l.echte.length || hb.l.buch.start;
  const stoert = hb.gl?.l?.an && hb.gl.l.fehler || hb.li?.l?.an && hb.li.l.fehler;
  const kopf = `<div class="pm-monat"><button class="hb-strich" data-a="pm-fach" data-f="konto" aria-expanded="${hb.tab === 'konto'}" aria-label="Einstellungen${stoert ? ', etwas braucht dich' : ''}" title="Einstellungen">${HB_STRICHE}<i aria-hidden="true">${hb.tab === 'konto' ? '▴' : '▾'}</i>${stoert ? '<u></u>' : ''}</button><button class="rund klein" data-a="pm-monat" data-n="-1" aria-label="Monat davor">‹</button><b>${monatName(pm.monat)}</b><button class="rund klein" data-a="pm-monat" data-n="1" aria-label="Nächster Monat">›</button>${hatWas ? `<button class="hb-lupe" data-a="hb-frage-auf" aria-label="Fragen: wie viel wofür?" title="Fragen: wie viel wofür?">${ic('lupe')}</button>` : ''}</div>`;
  if (!hatWas && !hb.l.konten.length && !hb.ohneStart) return kopf + (hb.tab === 'konto' ? hbMenue() : hbStartKarte(false)) + hbMeldung();
  if (hb.fr.auf && hatWas) { if (hb.fr.erg || hb.fr.fehler) return hbFrageZeile() + hbMeldung() + hbFrage() + hbFrageErgebnis(); }
  return (hb.fr.auf && hatWas ? hbFrageZeile() : kopf) + (hb.tab === 'konto' ? hbMenue() : '') + `<div class="karte hb-oben"><div class="hb-zahlen"><span>Eingenommen<b id="hb-ein">${hbEuro(b.ein)}</b></span><span>Ausgegeben<b id="hb-aus">${hbEuro(b.aus)}</b></span><span>Übrig<b id="hb-uebrig">${hbEuro(b.uebrig)}</b></span></div>
    <div class="hb-staende">${staende.map(x => `<button ${viele ? `data-a="hb-nur" aria-pressed="${nur === x.id}" ${nur && nur !== x.id ? 'class="leise"' : ''}` : `data-a="hb-stand" aria-expanded="${hb.form === 'stand:' + x.id}"`} data-wo="${esc(x.id)}"><span>${esc(x.name)}</span> <b ${x.id === 'bar' ? 'id="pm-rest"' : `data-hb-konto="${esc(x.id)}"`}>${hbEuro(x.cent)}</b>${x.geschaetzt ? ' <span class="marke2 m-arbeit">geschätzt</span>' : x.bestaetigtAm ? ` <small>Auszug vom ${hbTagKurz(x.bestaetigtAm)}</small>` : ''}${x.vorgemerkt ? ` <small>davon vorgemerkt ${hbEuro(Math.abs(x.vorgemerkt))}</small>` : ''}</button>`).join('')}</div>${nur ? `<div class="hb-nur" data-hb-nur><span>Nur ${esc(hbOrt(nur))}</span><button class="hb-wort" data-a="hb-stand" data-wo="${esc(nur)}" aria-expanded="${hb.form === 'stand:' + nur}">Stand ändern</button><button class="hb-wort" data-a="hb-nur" data-wo="">Alles zeigen</button></div>` : ''}
    ${b.rest.map(r => `<p class="hb-rest" data-hb-rest="${esc(r.wo)}">Nicht zugeordnet (${esc(r.name)}): ${hbVor(r.cent)}</p>`).join('')}${hb.form?.startsWith('stand:') ? hbStandForm(hb.form.slice(6), b) : ''}</div>
   ${hbMeldung()}${!hb.l.buch.start ? hbStartKarte(true) : ''}${hbFrage()}${hbListeFrage()}
   ${hbBonReihe()}<div class="reiter pm-faecher">${[['uebersicht', 'Übersicht'], ['buchungen', 'Buchungen'], ['einkaeufe', 'Einkäufe']].map(([t, n]) => `<button class="chip ${hb.tab === t ? 'an' : ''}" aria-expanded="${hb.tab === t}" data-a="pm-fach" data-f="${t}">${n}</button>`).join('')}</div>
   ${hb.tab === 'buchungen' ? hbBuchungen(b) : hb.tab === 'einkaeufe' ? hbEinkaeufe() : hb.tab === 'uebersicht' ? hbUebersicht(b) : ''}`;
}
const hbMeldung = () => hb.meldung ? `<div class="hb-meldung ${hb.meldung.knoepfe.length > 1 ? 'zwei' : ''}" id="hb-meldung" role="status"><span>${esc(hb.meldung.text)}</span>${hb.meldung.knoepfe.map((k, i) => `<button class="hb-wort" data-a="hb-m" data-i="${i}">${esc(k.wort)}</button>`).join('')}<button class="hb-x" data-a="hb-m-zu" aria-label="Meldung schließen">${ic('zu')}</button></div>` : '';
function hbStartKarte(spaeter){
  if (spaeter && hb.form !== 'start') return `<button class="knopf pm-knopf voll" data-a="hb-form" data-f="start">Anfangsstand eingeben</button>`;
  return `<form class="karte felder hb-start" data-form="hb-start"><b>${spaeter ? 'Was ist gerade da?' : 'Womit fängst du an?'}</b><span class="lesestand" style="margin:0">Ungefähr reicht. Du kannst es jederzeit ändern.</span>
    <div class="hb-zwei"><label>Bargeld im Portemonnaie<input class="feld" name="bar" inputmode="decimal" placeholder="z. B. 80" autocomplete="off"></label>${(hb.l.konten.length > 1 ? hb.l.konten : [{ id:hb.l.konten[0]?.id || '', name:'' }]).map(k => `<label>Auf dem Konto${k.name ? ` „${esc(k.name)}“` : ''}<input class="feld" name="konto" data-konto="${esc(k.id)}" inputmode="decimal" placeholder="z. B. 1.200" autocomplete="off"></label>`).join('')}</div>
    <label class="hb-haken"><input type="checkbox" class="haken" name="g" checked> geschätzt, nicht genau</label>
    <button class="knopf pm-knopf voll" type="submit">Los geht’s</button>${spaeter ? '<button class="knopf hell klein" type="button" data-a="hb-form" data-f="">Später</button>' : '<button class="knopf hell klein" type="button" data-a="hb-form" data-f="ohne-start">Ohne Anfangsstand</button>'}</form>`;
}
function hbStandForm(wo, b){ const x = b.staende.find(y => y.id === wo); if (!x) return '';
  return `<form class="felder hb-stand" data-form="hb-stand" data-wo="${esc(wo)}"><label>${wo === 'bar' ? 'Wie viel Bargeld ist jetzt im Portemonnaie?' : `Was steht jetzt auf dem Konto${x.name !== 'Konto' ? ` „${esc(x.name)}“` : ''}?`}<input class="feld" name="b" inputmode="decimal" autocomplete="off" placeholder="${esc(hbZahl(x.cent))}"></label>
    <label class="hb-haken"><input type="checkbox" class="haken" name="g"> geschätzt, nicht genau</label>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">Stand übernehmen</button><button class="knopf hell" type="button" data-a="hb-form" data-f="">Abbrechen</button></div></form>`; }

/* Fragen: eine nach der anderen, jede mit einem Tipp erledigt. */
function hbFrage(){
  const n = hb.fragen.length; if (!n) return ''; const f = hb.fragen[Math.min(hb.frageNr, n - 1)], zahl = n > 1 ? `<small>Frage 1 von ${n} · </small>` : '';
  if (f.art === 'doppelt') return `<div class="karte hb-frage" data-hb-frage="doppelt">${zahl}<b>Ist das derselbe Betrag?</b><p>„${esc(f.titel)}“ und „${esc(f.anderer)}“ vom ${tagText(f.am)}, je ${hbEuro(Math.abs(f.cent))}</p><div class="reihe"><button class="knopf pm-knopf" data-a="hb-doppelt" data-ja="1">Ja, nur einmal zählen</button><button class="knopf pm-knopf" data-a="hb-doppelt">Nein, das sind zwei</button></div></div>`;
  const b = f.bon, viele = hb.l.konten.length > 1;
  return `<form class="karte felder hb-frage" data-form="hb-bon" data-id="${esc(f.id)}" data-hb-frage="bon">${zahl}<b>Bon: ${esc(f.titel)}${f.teil ? ` <small>(${f.teil}. im Stapel, Seite ${f.seite})</small>` : ''}</b><span>${esc(f.grund)}</span>
    <div class="hb-zwei"><label>Betrag<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${b.cent ? esc(hbZahl(b.cent)) : ''}"></label><label>Tag<input class="feld" type="date" name="am" value="${esc(b.tag || hb.l.heute)}"></label></div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" name="art" value="bar">Bar bezahlt</button>${hb.l.konten.map(k => `<button class="knopf pm-knopf" name="art" value="karte" data-wo="${esc(k.id)}">Mit Karte${viele ? `, ${esc(k.name)}` : ''}</button>`).join('')}${b.rueckgabe ? [{ id:'bar', name:'bar' }, ...hb.l.konten.map(k => ({ id:k.id, name:viele ? `auf ${k.name}` : 'auf das Konto' }))].map(k => `<button class="knopf pm-knopf" name="art" value="zurueck" data-wo="${esc(k.id)}">Geld zurück, ${esc(k.name)}</button>`).join('') : ''}<button class="knopf hell" name="art" value="nicht">Nicht zählen</button><button class="knopf hell" type="button" data-a="hb-ansehen" data-id="${esc(f.id.split('#')[0])}" data-seite="${f.seite > 1 ? f.seite : ''}">Bon ansehen</button>${b.cent ? `<button class="knopf hell" type="button" data-a="bp-auf" data-ziel="${esc(f.id)}">Bon prüfen</button>` : ''}</div></form>`;
}

/* ---------- Übersicht: Fächer, Regelmäßiges ---------- */
function hbUebersicht(b){
  const f = hbFaecher(), max = Math.max(1, ...f.map(x => Math.max(b.faecher[x.id]?.cent || 0, x.grenzeCent || 0)));
  return (hbTrennt() ? hbKlapp('firma', 'Davon Firma', hbEuro(hbFirmaListe().reduce((a, x) => a + x.c, 0)), hbFirmaAuf) : '') + hbKlapp('wofuer', 'Wofür', hbEuro(b.aus), () => `<div id="hb-faecher">${f.map(x => { const d = b.faecher[x.id] || {cent:0, n:0}, v = b.vorgaenger[x.id]?.cent || 0, ueber = x.grenzeCent && d.cent > x.grenzeCent, auf = hb.fach === x.id;
    return `<div class="hb-fach ${auf ? 'auf' : ''} ${d.cent || x.grenzeCent ? '' : 'nix'}" data-fach="${esc(x.id)}"><button class="hb-griff" aria-label="${esc(x.name)} verschieben, auch mit den Pfeiltasten">⠿</button><button class="hb-zeile" data-a="hb-fach" data-id="${esc(x.id)}" aria-expanded="${auf}"><span><b>${esc(x.name)}</b>${x.grenzeCent ? `<small class="${ueber ? 'rot' : ''}">${ueber ? 'über der' : ''} Grenze ${hbEuro(x.grenzeCent)}</small>` : ''}</span><span class="hb-cent">${hbEuro(d.cent)}</span><span class="hb-balken"><i style="width:${(d.cent / max * 100).toFixed(1)}%"></i>${x.grenzeCent ? `<u style="left:${(x.grenzeCent / max * 100).toFixed(1)}%"></u>` : ''}</span></button>${auf ? hbFachAuf(x, d, v) : ''}</div>`; }).join('')}</div>
    ${hb.fachStift === 'neu' ? hbFachForm(null) : `<button class="knopf hell klein" data-a="hb-fach-stift" data-id="neu">${ic('plus')} Fach</button>`}`) + hbRegelmaessig(b);
}
function hbFachAuf(x, d, v){
  const l = hbS().alle.filter(b => b.am.slice(0, 7) === pm.monat && b.cent < 0 && !b.umbuchung && H().fach(hb.l, b) === x.id).reverse();
  return `<div class="hb-innen"><p class="lesestand" style="margin:0 0 4px">${d.n === 1 ? '1 Buchung' : d.n + ' Buchungen'} · im Monat davor ${hbEuro(v)} <button class="rund klein geist" data-a="hb-fach-stift" data-id="${esc(x.id)}" aria-label="Fach ${esc(x.name)} ändern">${ic('stift')}</button></p>${hb.fachStift === x.id ? hbFachForm(x) : ''}${l.map(hbZeile).join('') || '<p class="leer" style="padding:8px">Noch nichts in diesem Monat.</p>'}</div>`;
}
const hbFachForm = x => `<form class="felder hb-klein" data-form="hb-fach" data-id="${x ? esc(x.id) : ''}"><div class="hb-zwei"><label>Name<input class="feld" name="n" maxlength="40" value="${x ? esc(x.name) : ''}" autocomplete="off"></label><label>Grenze im Monat (freiwillig)<input class="feld" name="g" inputmode="decimal" autocomplete="off" value="${x?.grenzeCent ? esc(hbZahl(x.grenzeCent)) : ''}"></label></div>
  ${x && x.id !== 'sonstiges' ? `<label>Zusammenlegen mit<select class="feld" name="z"><option value="">nicht zusammenlegen</option>${hbFaecher().filter(f => f.id !== x.id).map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></label>` : ''}
  <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">${x ? 'Speichern' : 'Fach anlegen'}</button><button class="knopf hell" type="button" data-a="hb-fach-stift" data-id="">Abbrechen</button></div></form>`;
function hbRegelmaessig(b){
  const l = hbS().buch.regelmaessig.filter(r => H().regelLebt(r)), aus = l.filter(r => r.cent < 0).reduce((a, r) => a - H().jeMonat(r), 0), ein = l.filter(r => r.cent > 0).reduce((a, r) => a + H().jeMonat(r), 0), kommt = b.kommt.filter(k => l.some(r => r.id === k.regel));
  return hbKlapp('regel', 'Regelmäßig', aus ? `${hbEuro(aus)} im Monat` : '', () => `<div id="hb-regelmaessig">${l.length ? `<p class="lesestand" style="margin:0 0 4px">Im Monat: raus ${hbEuro(aus)}${ein ? ` · rein ${hbEuro(ein)}` : ''}${infoI('Beträge, die nicht jeden Monat kommen, sind hier auf die Monate verteilt. Gerechnet wird ein Betrag erst am Tag, an dem er fällig ist, und bleibt „geschätzt“, bis ihn ein Kontoauszug bestätigt.')}</p>` : ''}
    ${l.map(r => `<div class="zeile hb-regel"><span class="mitte"><strong>${esc(r.name)}</strong><small>${TAKT.find(t => t[0] === r.takt)?.[1]}, am ${r.tag}.${r.takt > 1 ? ' ' + MONATE[(r.monat || 1) - 1] : ''}${kommt.some(k => k.regel === r.id) ? ' · kommt noch' : ''}</small></span><span class="${r.cent < 0 ? 'minus' : 'plus'}">${hbVor(r.cent)}</span><button class="rund klein geist" data-a="hb-form" data-f="regel:${esc(r.id)}" aria-label="${esc(r.name)} ändern">${ic('stift')}</button></div>${hb.form === 'regel:' + r.id ? hbRegelForm(r) : ''}`).join('')}
    ${hb.form === 'regel' ? hbRegelForm(null) : `<button class="knopf hell klein" style="margin-top:8px" data-a="hb-form" data-f="regel">${ic('plus')} Regelmäßiges</button>`}</div>`);
}
function hbRegelForm(r){ const konto = hb.l.konten[0]?.id || 'bar';
  return `<form class="felder hb-klein" data-form="hb-regel" data-id="${r ? esc(r.id) : ''}"><div class="hb-zwei"><label>Was?<input class="feld" name="n" maxlength="80" autocomplete="off" placeholder="z. B. Miete" value="${r ? esc(r.name) : ''}"></label><label>Betrag, ungefähr<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${r ? esc(hbZahl(Math.abs(r.cent))) : ''}"></label>
    <label>Wie oft?<select class="feld" name="t">${TAKT.map(([t, n]) => `<option value="${t}" ${(r?.takt || 1) === t ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Am wievielten?<input class="feld" name="d" type="number" min="1" max="31" inputmode="numeric" value="${r ? r.tag : 1}"></label>
    <label class="hb-nur-selten" ${(r?.takt || 1) === 1 ? 'hidden' : ''}>In welchem Monat?<select class="feld" name="m">${MONATE.map((m, i) => `<option value="${i + 1}" ${(r?.monat || 1) === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label>Fach${hbFachWahl(r?.fach || 'wohnen')}</label><label>Woher?${hbOrtWahl(r?.wo || konto)}</label></div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" name="art" value="aus" style="flex:1">− Ausgabe</button><button class="knopf pm-knopf" name="art" value="ein" style="flex:1">+ Einnahme</button>${r ? `<button class="knopf hell" type="button" data-a="hb-regel-weg" data-id="${esc(r.id)}">Beenden</button>` : ''}<button class="knopf hell" type="button" data-a="hb-form" data-f="">Abbrechen</button></div></form>`; }

/* ---------- Buchungen ---------- */
function hbPostenForm(){
  const heute = hb.l.heute, v = hb.bonLesung, konto = v?.zahlart === 'karte' ? hbKontoVon(v) || '' : hbS().nur || 'bar';
  return `<form class="felder pm-form" data-form="posten">${hb.bon ? `<p class="lesestand" id="pm-bonzeile" style="margin:0">Bon: ${esc(hb.bon.name)}${v && v.cent ? ' · erkannt ' + hbEuro(v.cent) : ' · kein Betrag erkannt'}. Bitte prüfen. <button type="button" class="knopf hell klein" data-a="pm-bon-weg">Bon weg</button></p>` : ''}
    <div class="hb-zwei"><input class="feld" name="t" placeholder="Wo oder was?" aria-label="Wo oder was" value="${hb.bon ? esc(v?.laden || 'Einkauf') : ''}" autocomplete="off"><input class="feld" name="b" inputmode="decimal" placeholder="Betrag" aria-label="Betrag" autocomplete="off" value="${v?.cent ? esc(hbZahl(v.cent)) : ''}">
     <input class="feld" type="date" name="am" value="${v?.tag || (pm.monat === heute.slice(0, 7) ? heute : pm.monat + '-01')}" aria-label="Tag">${hbOrtWahl(konto ?? 'bar')}
     <select class="feld" name="fach" aria-label="Fach"><option value="">Fach von selbst</option>${hbFaecher().map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" name="art" value="aus" style="flex:1">− Ausgabe</button><button class="knopf pm-knopf" name="art" value="ein" style="flex:1">+ Einnahme</button><button class="knopf pm-knopf" name="art" value="ab" style="flex:1">Abgehoben</button></div></form>`;
}
function hbBuchungen(){
  const l = hbS().alle.filter(b => b.am.slice(0, 7) === pm.monat).reverse();
  return `<div class="liste" id="pm-liste">${l.map(hbZeile).join('') || '<p class="leer">Noch nichts in diesem Monat.</p>'}</div>`;
}
const HB_STAND = {vorgemerkt:['m-arbeit', 'vorgemerkt'], bestaetigt:['m-ok', 'bestätigt'], geschaetzt:['m-arbeit', 'geschätzt']};
/** Abgehoben, oder zwischen zwei eigenen Konten verschoben. */
const hbUmWort = b => { const z = b.paar && hb.l.echte.find(x => x.paar === b.paar && x.id !== b.id); return z && z.wo !== 'bar' && b.wo !== 'bar' ? `${b.cent < 0 ? 'auf' : 'von'} ${esc(hbOrt(z.wo))}, keine Ausgabe` : 'abgehoben, keine Ausgabe'; };
function hbZeile(b){
  const auf = hb.offen === b.id, m = HB_STAND[b.stand];
  return `<button class="zeile hb-buchung" data-a="hb-buchung" data-id="${esc(b.id)}" aria-expanded="${auf}"><span class="mitte"><strong>${esc(b.titel)}</strong><small>${tagText(b.am)} · ${esc(hbOrt(b.wo))} · ${b.umbuchung ? hbUmWort(b) : b.cent > 0 ? 'Einnahme' : esc(hbFachName(H().fach(hb.l, b)))}${b.wofuer ? ' · ' + esc(b.wofuer) : ''}</small>${m || b.bon || (hbTrennt() && H().firmaCent(b)) ? `<span class="hb-marken">${m ? `<span class="marke2 ${m[0]}">${m[1]}</span>` : ''}${b.bon ? `<span class="marke2 ${b.geprueft ? 'm-ok' : 'm-grau'}">Bon${b.geprueft ? ' geprüft' : ''}</span>` : ''}${hbTrennt() && H().firmaCent(b) ? `<span class="marke2 m-firma">Firma${H().firmaCent(b) < -b.cent ? ' ' + hbEuro(H().firmaCent(b)) : ''}</span>` : ''}</span>` : ''}</span><span class="${b.umbuchung ? '' : b.cent < 0 ? 'minus' : 'plus'} hb-cent">${hbVor(b.cent)}</span></button>${auf ? hbAuf(b) : ''}`;
}
function hbAuf(b){
  const auszug = !!b.auszug || (b.stand === 'bestaetigt' && !b.erzeugt);
  return `<form class="felder hb-innen" data-form="hb-buchung" data-id="${esc(b.id)}"><div class="hb-zwei"><label>Wo oder was?<input class="feld" name="t" value="${esc(b.titel)}" maxlength="200" autocomplete="off"></label>${auszug ? '' : `<label>Betrag<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${esc(hbZahl(Math.abs(b.cent)))}"></label><label>Tag<input class="feld" type="date" name="am" value="${esc(b.am)}"></label>`}
    ${b.cent < 0 && !b.umbuchung ? `<label>Fach${hbFachWahl(H().fach(hb.l, b))}</label>` : ''}${auszug || b.erzeugt || b.umbuchung ? '' : `<label>Bezahlt mit${hbOrtWahl(b.wo)}</label>`}${hb.l.konten.length > 1 && !b.umbuchung && !b.erzeugt && !b.bon && !b.bonFern && b.wo !== 'bar' ? `<label>${b.cent < 0 ? 'Ging auf ein eigenes Konto?' : 'Kam von einem eigenen Konto?'}<select class="feld" data-hb-um="${esc(b.id)}"><option value="">Nein</option>${hb.l.konten.filter(k => k.id !== b.wo).map(k => `<option value="${esc(k.id)}">${esc(k.name)}</option>`).join('')}</select></label>` : ''}</div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">Speichern</button>${b.bon ? `<button class="knopf hell" type="button" data-a="hb-ansehen" data-id="${esc(b.bon)}" data-seite="${b.seite || ''}">Bon ansehen</button>${b.cent < 0 ? `<button class="knopf hell" type="button" data-a="bp-auf" data-ziel="${esc(b.id)}">Bon prüfen</button>` : ''}` : b.bonFern ? '<small class="lesestand" style="align-self:center;margin:0">Der Bon liegt auf dem anderen Gerät.</small>' : ''}${b.auszug ? `<button class="knopf hell" type="button" data-a="hb-ansehen" data-id="${esc(b.auszug)}">Auszug ansehen</button>` : ''}${b.erzeugt ? `<button class="knopf hell" type="button" data-a="hb-auslassen" data-r="${esc(b.regel)}">Diesmal nicht</button>` : `<button class="knopf hell" type="button" data-a="pm-weg" data-id="${esc(b.id)}">Herausnehmen</button>`}</div></form>${hbTrennt() && b.cent < 0 && !b.umbuchung && !b.erzeugt && !b.artikel?.length && !b.bon && !b.bonFern ? `<div class="hb-innen">${hbPFAlle(b.id, [], b.firma)}</div>` : ''}${hbArtikelListe(b)}`;
}
/* ---------- Was habe ich gekauft ---------- */
const hbMenge = x => x.e === 'g' && x.m && x.a === 1 ? `${String(x.m).replace('.', ',')} g` : x.a === 1 ? '' : `${String(x.a).replace('.', ',')} ×`;
function hbArtikelListe(b){
  if (b.cent >= 0 || b.umbuchung || b.erzeugt || (!b.bon && !b.bonFern && !b.artikel?.length)) return ''; const l = (b.artikel || []).map(x => ({ ...x, n:H().wareName(hb.l, x.n) })), rest = H().artikelRest(l, b.cent), form = (x, nr) => `<form class="felder hb-klein" data-form="hb-artikel" data-id="${esc(b.id)}" data-nr="${nr}"><div class="hb-drei"><label>Was?<input class="feld" name="n" maxlength="80" autocomplete="off" value="${esc(x?.n || '')}"></label><label>Anzahl<input class="feld" name="a" inputmode="decimal" autocomplete="off" value="${x ? String(x.a).replace('.', ',') : 1}"></label><label>Zusammen<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${x ? esc(hbZahl(x.c)) : rest > 0 ? esc(hbZahl(rest)) : ''}"></label></div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">Speichern</button>${x ? `<button class="knopf hell" type="button" data-a="hb-artikel-weg" data-id="${esc(b.id)}" data-nr="${nr}">Weg</button>` : ''}<button class="knopf hell" type="button" data-a="hb-artikel" data-k="">Abbrechen</button></div></form>`;
  const pf = hbTrennt(); return `<div class="hb-innen hb-artikel ${pf ? 'pf' : ''}"><b>Gekauft</b>${pf ? hbPFAlle(b.id, l, b.firma) : ''}${l.map((x, nr) => { const k = `${b.id}:${nr}`; return `${pf ? hbPF(x.f, `data-pf="${esc(b.id)}" data-nr="${nr}"`) : ''}<button class="hb-posten ${x.x ? 'neben' : ''}" data-a="hb-artikel" data-k="${esc(k)}" aria-expanded="${hb.artikel === k}"><span>${hbMenge(x) ? `<small>${hbMenge(x)}</small> ` : ''}${esc(x.n)}${EL()?.getroffen(b.id, x.n) ? ' <small data-hb-auf-liste>✓ Liste</small>' : ''}</span><span class="hb-cent">${hbEuro(x.c)}</span></button>${hb.artikel === k ? form(x, nr) : ''}`; }).join('')}
    ${l.length && rest ? `<p class="hb-rest" data-hb-offen>${rest > 0 ? 'Nicht gelesen' : 'Zu viel gelesen'}: ${hbEuro(Math.abs(rest))}</p>` : ''}${hb.artikel === b.id + ':neu' ? form(null, 'neu') : `<button class="knopf hell klein" data-a="hb-artikel" data-k="${esc(b.id)}:neu">${ic('plus')} Artikel</button>`}</div>`;
}
function hbWarenListe(){
  const w = H().waren(hbS(), hb.such.trim() ? null : pm.monat), wort = hb.such.toLocaleLowerCase('de').trim(), l = w.waren.filter(x => !wort || wort.split(/\s+/).every(t => x.name.toLocaleLowerCase('de').includes(t))).sort((a, b) => hb.sort === 'name' ? a.name.localeCompare(b.name, 'de') : b.c - a.c || a.name.localeCompare(b.name, 'de'));
  const zahl = x => x.a > 1 ? `${String(Math.round(x.a * 100) / 100).replace('.', ',')} ×` : '1 ×';
  return `${l.slice(0, 300).map(x => { const auf = hb.ware === x.k; return `<button class="zeile hb-buchung hb-ware" data-a="hb-ware" data-k="${esc(x.k)}" aria-expanded="${auf}"><span class="mitte"><strong>${esc(x.name)}</strong><small>${zahl(x)} · zuletzt ${hbTagKurz(x.kaeufe[0].am)} ${esc(x.kaeufe[0].laden)}</small></span><span class="hb-cent">${hbEuro(x.c)}</span></button>${auf ? hbWareAuf(x) : ''}`; }).join('') || `<p class="leer">${wort ? 'Nichts gefunden.' : 'Noch keine Artikel in diesem Monat.'}</p>`}
    ${wort ? '' : `${w.neben ? `<p class="lesestand">Pfand, Tüten und Rabatte: ${hbEuro(w.neben)}</p>` : ''}${w.rest ? `<p class="lesestand" data-hb-offen>Auf Bons nicht gelesen: ${hbEuro(w.rest)}</p>` : ''}${w.ohne ? `<p class="lesestand">Ausgaben ohne Artikel: ${hbEuro(w.ohne)}</p>` : ''}`}`;
}
function hbWareAuf(x){
  const alle = H().waren(hb.l, null).waren.find(w => w.k === x.k) || x, preise = alle.kaeufe.map(k => ({ ...k, p:H().stueckpreis(k) })), gleich = preise.filter(k => k.p && k.p.je === preise[0].p?.je), billig = gleich.length > 1 ? gleich.reduce((a, k) => k.p.cent < a.p.cent ? k : a) : null;
  return `<div class="hb-innen">${billig && gleich.some(k => k.p.cent !== billig.p.cent) ? `<p class="lesestand" style="margin:0 0 4px">Am günstigsten: ${hbEuro(billig.p.cent)} je ${billig.p.je}, ${esc(billig.laden)}, ${tagText(billig.am)}</p>` : ''}
    ${preise.slice(0, 30).map(k => `<button class="hb-posten" data-a="hb-zum-kauf" data-id="${esc(k.buchung)}" data-am="${k.am}"><span>${tagText(k.am)} · ${esc(k.laden)}${hbMenge(k) || k.p?.je === 'kg' ? ` <small>${hbMenge(k)}${k.p ? `, ${hbEuro(k.p.cent)} je ${k.p.je}` : ''}</small>` : ''}</span><span class="hb-cent">${hbEuro(k.c)}</span></button>`).join('')}
    <form class="reihe" data-form="hb-ware" data-name="${esc(x.name)}" style="margin:6px 0 0"><input class="feld" name="n" maxlength="60" autocomplete="off" aria-label="So soll es in der Liste heißen" value="${esc(x.name)}" style="flex:1"><button class="knopf hell" type="submit">So nennen</button></form></div>`;
}
/* Vorn, immer zu sehen: Bon fotografieren, von Hand eintragen. Ist am Bon etwas unklar, steht das Formular gleich hier, auf derselben Seite wie die offene Einkaufsliste. */
const hbBonReihe = () => `<div class="reihe hb-bonreihe"><label class="knopf pm-knopf" for="pm-bon">${ic('kamera')} ${hb.liest && !hb.schlange?.length ? 'Bon wird gelesen …' : hb.liest ? 'Nächster Bon' : 'Bon fotografieren'}</label><button class="knopf pm-knopf" data-a="hb-eintragen" aria-expanded="${hb.eintragen}">${ic('plus')} Eintragen</button><label class="hb-datei" for="pm-bon-datei" title="Bon als Datei wählen" aria-label="Bon als Datei wählen">${ic('datei')}</label></div>${hb.weiter ? hbWeiterFrage() : hb.eintragen || (hb.bon && !hb.mehrLiest) ? hbPostenForm() : ''}`;
const HB_WEITER_INFO = 'Fotografiere den Rest so, dass zwei oder drei Zeilen doppelt darauf sind. Daran erkennt die Akte, wo es weitergeht, und setzt die Fotos zusammen. Die Reihenfolge ist egal.';
function hbWeiterFrage(){ const w = hb.weiter, n = w.artikel.filter(x => !x.x).length, c = w.artikel.reduce((a, x) => a + x.c, 0);
  return `<div class="karte hb-frage" data-hb-frage="weiter"><b>${w.passtNicht ? 'Das passt nicht aneinander' : 'Geht der Bon weiter?'}</b>${infoI(HB_WEITER_INFO, 'weiter')}<p>${w.passtNicht ? 'Bitte noch einmal, mit zwei oder drei Zeilen doppelt.' : `Bis hier ${hbZahlWort(n, 'Artikel', 'Artikel')}, ${hbEuro(c)}${w.bon.cent ? ` von ${hbEuro(w.bon.cent)}` : ', noch ohne Summe'}.`}</p><div class="reihe"><label class="knopf pm-knopf" for="pm-bon-mehr">${ic('kamera')} ${w.passtNicht ? 'Noch einmal' : 'Nächstes Foto'}</label><button class="knopf hell" data-a="hb-weiter-nein">${w.passtNicht && w.mit ? 'Trotzdem zusammen' : 'Das ist alles'}</button><button class="knopf hell" data-a="pm-bon-weg">Bon weg</button></div></div>`; }
const hbEinkaeufe = () => { const w = H().waren(hbS(), pm.monat).waren; return hbListeZeile() + hbKlapp('waren', w.length ? hbZahlWort(w.length, 'Artikel', 'Artikel') : 'Artikel', w.length ? hbEuro(w.reduce((a, x) => a + x.c, 0)) : '', () => `<div class="reihe hb-such"><input class="feld" id="hb-suche" type="search" placeholder="Was suchst du?" aria-label="In allen Einkäufen suchen" value="${esc(hb.such)}" autocomplete="off"><button class="chip" data-a="hb-sort" aria-label="Reihenfolge ändern">${hb.sort === 'name' ? 'A bis Z' : 'Nach Betrag'}</button></div>
  <div class="liste" id="hb-waren">${hbWarenListe()}</div><button class="knopf hell klein" style="margin-top:12px" data-a="hb-waren-tabelle">Liste als Tabelle</button>`); };
/* Monat übergeben (0.9.80): Buchungen und Bons, nur auf Tipp. Der Weg ist der Pro-Tresor, ist er nicht offen, eine Datei. */
const HB_ZIEL = { bookledgerpro:'BookLedgerPro', familienakte:'Familienakte' }, HB_WEG_INFO = 'Buchungen und Bons dieses Monats gehen gesammelt hinaus, nur wenn du tippst, als Datei. Ist „Privat und Firma trennen“ an, bekommt BookLedgerPro nur den Firmenteil. Die Datei öffnest du in BookLedgerPro. Noch einmal schadet nicht: was schon drüben ist, kommt nicht doppelt.';
const hbGegeben = () => { try { return JSON.parse(localStorage.getItem('fa_pm_gegeben') || '{}') || {}; } catch { return {}; } };
const hbGegebenMerken = (monat, ziel) => { const g = hbGegeben(); g[monat] = { ...g[monat], [ziel]:H().heute() }; try { localStorage.setItem('fa_pm_gegeben', JSON.stringify(g)); } catch { /* nur gemerkt, wenn möglich */ } };
/* Zeile hinter ☰: der vorige Monat ist noch da – nur, wenn schon einmal übergeben wurde. */
const hbWegStand = () => { const g = hbGegeben(), vor = H().monatPlus(H().heute().slice(0, 7), -1); return Object.keys(g).length && !g[vor] && hb.l.echte.some(b => b.am.startsWith(vor)) ? `${MONATE[+vor.slice(5, 7) - 1]} noch nicht` : ''; };
function hbWegFrage(){ const f = hb.geben, v = T().monat.vorschau(hb.l, pm.monat, f.ziel);
  return `<div class="hb-weg-frage" data-hb-frage="monat">${v.gemischt.length ? `<b>Auf ${v.gemischt.length === 1 ? 'diesem Bon' : 'diesen Bons'} steht auch Privates</b>${infoI('In den Zahlen steht nur der Firmenteil. Das Bild zeigt aber den ganzen Bon. Ohne Haken geht nur die Zahl hinaus.', 'gemischt')}${v.gemischt.map(x => `<label class="hb-weg-bon"><input type="checkbox" data-hb-mit="${esc(x.dok)}" ${f.ohne.includes(x.dok) ? '' : 'checked'}><span>${esc(x.titel)}, ${hbTagKurz(x.am)}</span><small>Firma ${hbEuro(x.firma)} von ${hbEuro(x.cent)}</small></label>`).join('')}` : ''}
  ${v.fern ? `<p class="lesestand" style="margin:4px 0">${v.fern === 1 ? 'Ein Bon liegt' : `${v.fern} Bons liegen`} auf dem anderen Gerät und ${v.fern === 1 ? 'geht' : 'gehen'} von hier nicht mit.</p>` : ''}
  <div class="reihe" style="margin:6px 0 0"><button class="knopf pm-knopf" data-a="hb-geben-ja">Übergeben</button><button class="knopf hell" data-a="hb-geben-nein">Abbrechen</button></div></div>`; }
const hbWeg = () => { const n = T().monat.vorschau(hb.l, pm.monat, 'familienakte'), g = hbGegeben()[pm.monat] || {}, zu = hb.gibt ? 'disabled' : '';
  return `<div class="hb-weg"><b>Monat übergeben</b>${infoI(HB_WEG_INFO, 'weg')}<p class="lesestand" data-hb-weg-stand role="status" style="margin:0 0 6px">${hb.gibt ? esc(hb.gibt) : `${monatName(pm.monat)}: ${hbZahlWort(n.buchungen, 'Buchung', 'Buchungen')}, ${hbZahlWort(n.bons, 'Bon', 'Bons')}${n.firmaCent === null ? '' : `, davon Firma ${hbEuro(n.firmaCent)}`}`}</p>
  ${hb.geben ? hbWegFrage() : `<div class="reihe" style="margin:0"><button class="knopf pm-knopf" style="flex:1" data-a="an-bookledger" ${zu}>Für BookLedgerPro</button></div>
  <div class="reihe" style="margin:6px 0 0"><button class="knopf hell klein" data-a="hb-in-akte" ${zu}>Übersicht hier ablegen</button><button class="knopf hell klein" data-a="pm-tabelle" ${zu}>Als Tabelle</button></div>`}
  ${Object.entries(g).filter(([z]) => HB_ZIEL[z]).map(([z, am]) => `<p class="lesestand" data-hb-gegeben="${z}" style="margin:6px 0 0">✓ ${HB_ZIEL[z]}, ${tagText(am)}</p>`).join('')}</div>`; };
/** Erst fragen, wenn es etwas zu sagen gibt (gemischte Bons, Bons auf dem anderen Gerät), sonst gleich übergeben. */
function hbGeben(ziel){ const v = T().monat.vorschau(hb.l, pm.monat, ziel); if (!v.buchungen) return toast(v.nurFirma ? `Im ${monatName(pm.monat)} ist nichts als Firma angehakt.` : `Im ${monatName(pm.monat)} steht noch keine Buchung.`);
  hb.geben = { ziel, ohne:[] }; hb.meldung = null; if (v.gemischt.length || v.fern) return stadtNeu(); return hbGebenJetzt(); }
async function hbGebenJetzt(){ const { ziel, ohne } = hb.geben, monat = pm.monat, wohin = ziel === 'bookledgerpro' ? 'an BookLedgerPro' : 'an die Familienakte'; if (hb.gibt) return; hb.geben = null; hb.gibt = 'Wird vorbereitet …'; stadtNeu(); const fertig = hbArbeit(`${monatName(monat)} wird übergeben`, 'Übergibt', 'uebergeben');
  const sag = (k, n) => { hb.gibt = `Wird übergeben: ${k + 1} von ${n}`; fertig.stand(`${k + 1} von ${n}`, k + 1, n); const e = document.querySelector('[data-hb-weg-stand]'); if (e) e.textContent = hb.gibt; };
  try { const t = paTresor(), z = t ? await t.zustand().catch(() => null) : null, tresor = z?.status === 'offen'; let r;
    if (tresor) r = await T().monat.inTresor(monat, ziel, anFaSenden, ohne, sag); else { r = await T().monat.alsDatei(monat, ziel, ohne); if (!await geben(r.datei, r.name)) return; }
    hbGegebenMerken(monat, ziel); const was = `${hbZahlWort(r.buchungen, 'Buchung', 'Buchungen')}${r.bons ? ` und ${hbZahlWort(r.bons, 'Bon', 'Bons')}` : ''}`;
    hb.meldung = { text:`${monatName(monat)} ${tresor ? `${wohin} übergeben` : `als Datei gespeichert (${r.name})`}: ${was}.${r.fehlt.length ? ` Ohne Bild, weil es sich nicht lesen ließ: ${r.fehlt.join(', ')}.` : ''}`, knoepfe:[] }; }
  catch (e) { hb.meldung = { text:`Nicht übergeben: ${fehlerText(e)}`, knoepfe:[] }; }
  finally { fertig.ende(); hb.gibt = ''; if (s.offen === 'geld') { stadtNeu(); hbInsBild(); } else if (hb.meldung) toast(hb.meldung.text); } }

/* ---------- Tun ---------- */
const hbFormZu = f => { f.dataset.fertig = '1'; hb.form = null; };
const hbImmer = (laden, fach) => H().schluessel(laden) ? [{ wort:'Ja, immer', tun:() => hbTun(() => H().lernen(laden, fach), `Gemerkt: „${laden}“ kommt künftig in „${hbFachName(fach)}“.`) }] : [];
Object.assign(A, {
  'hb-menue': e => { hbGleichMerken(); hb.menue = hb.menue === e.dataset.m ? null : e.dataset.m; stadtNeu(); document.querySelector(`[data-hb-karte="${hb.menue}"]`)?.scrollIntoView({block:'nearest'}); },
  'hb-klapp': e => { const k = e.dataset.k; hb.zu = hb.zu.includes(k) ? hb.zu.filter(x => x !== k) : [...hb.zu, k]; try { localStorage.setItem('fa_hb_zu', JSON.stringify(hb.zu)); } catch { /* nur gemerkt, wenn möglich */ } stadtNeu(); },
  'hb-sprich': e => {
    const wo = e.dataset.wo || 'liste'; if (hbMik.an && hbMik.wo !== wo) hbSprichEnde(false); hbMik.wo = wo;
    if (hbMik.an && window.PASprache?.hoert()) { window.PASprache.stopp(); return; } if (hbMik.an) return hbSprichEnde(true);   /* Whisper: der zweite Tipp beendet nur das Zuhören, der Text kommt gleich */
    window.PASprache?.anker(e); const f = hbSprichFeld(); if (!f) return; if (wo === 'frage' && !hbMik.an) f.value = ''; /* eine neue Frage, nicht die alte mit etwas dahinter */ hbMik.vor = f.value.trim(); f.blur();
    hbMik.sitzung ||= T().diktat.sitzung({
      text: t => { const x = hbSprichFeld(); if (!hbMik.an || !t) return; if (!x) return hbSprichEnde(false); x.value = hbMik.vor && !t.startsWith(hbMik.vor) ? `${hbMik.vor}, ${t}` : t; clearTimeout(hbMik.uhr); hbMik.uhr = setTimeout(() => hbSprichEnde(true), HB_RUHE); },
      zustand: an => { if (!an && hbMik.an && !hbMik.startet && !hbMik.sitzung.active) { if (hbSprichFeld()?.value.trim()) hbSprichEnde(true); else { hbMik.an = false; hbMikZeig(); } } },
      hinweis: (t, fehler) => { if (t && (fehler || /bitte tippen/.test(t))) { hbSprichEnde(false); toast(t); } } });
    hbMik.an = true; hbMik.startet = true; hbMikZeig(); try { hbMik.sitzung.start('', false); } finally { hbMik.startet = false; }
  },
  'hb-sprache': () => { A.sprache(); const o = $('fensterort').querySelector('.fenster'); if (o) o.insertAdjacentHTML('afterbegin', `<button class="einst-zur" data-a="hb-sprache-zu">${ic('zurueck')} Portemonnaie</button>`); },
  'hb-sprache-zu': () => { hb.menue = null; s.offen = 'geld'; hb.tab = 'konto'; fStadt('geld'); },
  'hb-weiter-nein': () => { const w = hb.weiter; if (!w) return; if (w.passtNicht && w.mit) { hb.teile = w.alle; hb.bon = w.mit.datei; hbBonDa(w.mit); } else hbBonDa(w); },
  'hb-nur': e => { tippFertig($('fensterort')); hb.nur = hb.nur === e.dataset.wo ? '' : e.dataset.wo; hb.form = null; hb.offen = null; stadtNeu(); },
 'an-bookledger': () => hbGeben('bookledgerpro'), 'an-familienakte': () => hbGeben('familienakte'), 'hb-geben-ja': () => hbGebenJetzt(), 'hb-geben-nein': () => { hb.geben = null; stadtNeu(); },
 'hb-in-akte': async () => { try { const id = await T().monat.inDieAkte(pm.monat); hb.meldung = { text:`Übersicht ${monatName(pm.monat)} liegt in der Akte.`, knoepfe:[{ wort:'Ansehen', tun:() => fEcht(id) }] }; stadtNeu(); hbInsBild(); echtLaden(); } catch (e) { toast(fehlerText(e)); } },
 'hb-trennen': e => { const an = e.dataset.an === '1'; hbTun(() => H().trennen(an), null); },
  'hb-firma': e => { const id = e.dataset.id, f = e.dataset.f === '1', nr = e.dataset.nr; void hbFirma(id, nr === 'alle' ? 'alle' : [+nr], f); },
  'hb-firma-tabelle': () => geben(new Blob(['\ufeff' + hbFirmaCsv()], {type:'text/csv'}), `firma-${pm.monat}.csv`).catch(err => toast(fehlerText(err))),
  'hb-eintragen': () => { tippFertig($('fensterort')); hb.eintragen = !hb.eintragen; stadtNeu(); if (hb.eintragen) $('fensterort').querySelector('[data-form=posten] [name=t]')?.focus({preventScroll:true}); },
  'hb-liste-hier': async () => { try { await window.Capacitor.Plugins.PaListe.oeffnen(); } catch { toast('Mein Rezeptbuch lässt sich nicht öffnen.'); } },
  'hb-liste-dazu': () => { hbListeNeu({ schritt:'zahl' }); $('fensterort').querySelector('[data-form=hb-liste-zahl] .feld')?.focus(); }, 'hb-liste-zu': () => { EL().abbrechen(); hb.liAntwort?.(false); hbListeNeu({ schritt:null }); },
  'hb-liste-ja': () => hb.liAntwort?.(true), 'hb-liste-nein': () => hb.liAntwort?.(false), 'hb-liste-jetzt': () => hbListe(), 'hb-liste-auf': () => hbListeNeu({ auf:hb.li.auf === false, aendert:null }),
  // wie in Mein Rezeptbuch (Klaus 30.12.2026): ein Tipp auf das Feld hakt ab, der Stift ändert
  'hb-liste-ab': async e => { if (performance.now() < hbListeRuhe) return; const x = hb.li.l.offen.find(y => y.schluessel === e.dataset.k); if (!x) return; e.disabled = true; try { hb.li = { ...hb.li, l:await EL().abhaken(x.schluessel) }; hbListeRuhe = performance.now() + 450; hb.meldung = { text:`Abgehakt: ${x.text || x.name}.`, knoepfe:[{ wort:'Rückgängig', tun:() => hbListeZurueck([x.schluessel]) }] }; stadtNeu(); } catch (f) { e.disabled = false; toast(fehlerText(f)); } },
  'hb-liste-sache': e => { if (performance.now() < hbListeRuhe) return; const x = hb.li.l.offen.find(y => y.schluessel === e.dataset.k); if (!x) return; hbListeNeu({ aendert:{ k:x.schluessel, von:x.text } }); const f = $('fensterort').querySelector('.hb-li-form'), z = f?.elements.z, u = e.dataset.einheit && f?.elements.e; if (u) { u.focus({ preventScroll:true }); try { u.showPicker(); } catch { /* dann klappt der nächste Tipp sie auf */ } } else { z?.focus({ preventScroll:true }); z?.select(); } },
  'hb-liste-ende': async () => { try { const l = await EL().beenden(); hb.li = { l }; hb.meldung = { text:'Einkaufsliste abgemeldet. In Mein Rezeptbuch bleibt sie.', knoepfe:[] }; stadtNeu(); } catch (e) { toast(fehlerText(e)); } },
  'hb-liste-antwort': async () => { const f = hb.li.fragen.slice(0, 8), ja = [...document.querySelectorAll('[data-hb-liste-an]')].filter(e => e.checked).map(e => +e.dataset.hbListeAn); if (hb.li.sendet) return; hb.li.sendet = true;
    try { const r = await EL().antworten(f, ja); hb.li = { ...hb.li, sendet:false, an:{}, fragen:hb.li.fragen.slice(8), l:await EL().lage() }; await pmLaden(false); hbGleichen(false); hb.meldung = { text:ja.length ? `Abgehakt: ${[...new Set(ja.map(i => f[i].name))].join(', ')}. Beim nächsten Mal von selbst.` : 'Gemerkt, danach fragt die Akte nicht mehr.', knoepfe:[{ wort:'Rückgängig', tun:() => hbListeZurueck(r.schluessel, r.gelernt) }] }; stadtNeu(); } catch (e) { hb.li.sendet = false; toast(fehlerText(e)); } },
  'hb-form': e => { tippFertig($('fensterort')); hb.form = e.dataset.f || null; if (hb.form === 'ohne-start') { hb.ohneStart = true; hb.form = null; } stadtNeu(); $('fensterort').querySelector('form.hb-klein .feld,form.hb-start .feld')?.focus({preventScroll:true}); },
  'hb-stand': e => { const f = 'stand:' + e.dataset.wo; tippFertig($('fensterort')); hb.form = hb.form === f ? null : f; stadtNeu(); $('fensterort').querySelector('.hb-stand .feld')?.focus(); },
  'hb-m': e => { const k = hb.meldung?.knoepfe[+e.dataset.i]; hb.meldung = null; if (k) k.tun(); }, 'hb-m-zu': () => { hb.meldung = null; stadtNeu(); },
  'hb-fach': e => { hb.fach = hb.fach === e.dataset.id ? null : e.dataset.id; hb.fachStift = null; hb.offen = null; stadtNeu(); },
  'hb-fach-stift': e => { tippFertig($('fensterort')); hb.fachStift = hb.fachStift === e.dataset.id ? null : e.dataset.id || null; stadtNeu(); $('fensterort').querySelector('[data-form=hb-fach] .feld')?.focus({preventScroll:true}); },
  'hb-buchung': e => { tippFertig($('fensterort')); hb.offen = hb.offen === e.dataset.id ? null : e.dataset.id; stadtNeu(); },
  'hb-ansehen': async e => { const id = e.dataset.id; if (!(echt.liste || []).some(d => d.id === id)) await echtLaden(); fEcht(id, +e.dataset.seite || undefined); },
  'hb-artikel': e => { tippFertig($('fensterort')); hb.artikel = hb.artikel === e.dataset.k ? null : e.dataset.k || null; stadtNeu(); $('fensterort').querySelector('[data-form=hb-artikel] .feld')?.focus({preventScroll:true}); },
  'hb-artikel-weg': e => { const b = hb.l.echte.find(x => x.id === e.dataset.id), alt = b?.artikel; if (!alt) return; const f = e.closest('form'); if (f) f.dataset.fertig = '1'; hb.artikel = null; hbTun(() => H().artikelSetzen(b.id, alt.filter((_, i) => i !== +e.dataset.nr)), 'Artikel weg. Der Betrag bleibt.', [{ wort:'Rückgängig', tun:() => hbTun(() => H().artikelZurueck(b.id, +e.dataset.nr, alt[+e.dataset.nr]), 'Wieder da.') }]); },
  'hb-ware': e => { tippFertig($('fensterort')); hb.ware = hb.ware === e.dataset.k ? null : e.dataset.k; stadtNeu(); },
  'hb-bank-an': async () => { try { hb.bankApps = (await hbBank().apps()).apps; hb.bankSuche = ''; stadtNeu(); $('fensterort').querySelector('#hb-bank')?.scrollIntoView({block:'start'}); } catch { toast('Die Liste der Apps war nicht zu bekommen.'); } },
  'hb-bank-zu': () => { hb.bankApps = undefined; stadtNeu(); },
  'hb-bank-app': async e => { const konto = document.querySelector('#hb-bank-konto')?.value || hb.l.konten[0]?.id || ''; try { localStorage.setItem('fa_bank_meldung_konto', konto); } catch { /* dann gilt das einzige Konto */ } try { await hbBank().einschalten({ paket:e.dataset.p, name:e.dataset.n }); hb.bankApps = undefined; await hbBankNeu(); if (!hb.bank?.erlaubt) await hbBank().einstellungen(); } catch { toast('Das ließ sich nicht einschalten.'); } },
  'hb-bank-android': () => hbBank().einstellungen().catch(() => toast('Bitte in Android unter „Benachrichtigungszugriff“ die Familienakte einschalten.')),
  'hb-bank-aus': async () => { const ok = await hbBankAus(); await hbBankNeu(); toast(ok ? 'Aus. Wartende Mitteilungen sind gelöscht, deine Buchungen bleiben.' : 'Das Ausschalten hat nicht geklappt. Bitte noch einmal, oder in Android unter „Benachrichtigungszugriff“ die Familienakte ausschalten.'); },
  'hb-gleich-beginnen': () => { hbGleichNeu({ schritt:'code' }); $('fensterort').querySelector('[data-form=hb-gleich-code] .feld')?.focus({preventScroll:true}); },
  'hb-gleich-dazu': () => { hbGleichNeu({ schritt:'dazu', ersetzen:false, voll:!!(hb.l.echte.length || hb.l.buch.start) }); $('fensterort').querySelector('[data-form=hb-gleich-dazu] .feld')?.focus({preventScroll:true}); },
  'hb-gleich-ziffern': () => { hbGleichMerken(); hbGleichNeu({ schritt:'zahl' }); $('fensterort').querySelector('[data-form=hb-gleich-zahl] [name=z]')?.focus({preventScroll:true}); },
  'hb-gleich-vorschlag': () => { const f = document.querySelector('#hb-gleich form'); if (!f) return; f.k.value = G().codeVorschlag(); hbGleichMerken(); toast('Bitte aufschreiben: damit verbindest du deine anderen Geräte.'); }, 'hb-gleich-eigen': () => hbGleichNeu({ schritt:'eigen', k:'' }), 'hb-gleich-einladen': () => hbGleichEinladen(),
  'hb-gleich-zu': () => { hb.glAntwort?.(false); hbGleichAb(); }, 'hb-gleich-ja': () => hb.glAntwort?.(true), 'hb-gleich-nein': () => { hb.glAntwort?.(false); hbGleichNeu({ schritt:null }); toast('Nicht verbunden. Bitte noch einmal von vorn.'); },
  'hb-gleich-laden': async e => { if (hb.gl.l?.server) return hbGleichNeu({ schritt:hb.gl.l.tuer ? 'mehr' : 'eigen', k:'' }); const los = arbeitet('Holt den Code'); try { hbGleichNeu({ schritt:'zeigen', code:await G().geraeteCode(await hbBriefeCode(), !!e?.dataset?.trotzdem) }); } catch (f) { if (f?.art === 'woanders') hbGleichNeu({ schritt:'woanders', text:fehlerText(f) }); else toast(fehlerText(f)); } finally { los(); } }, 'hb-gleich-ende': () => hbGleichNeu({ schritt:'ende' }),
  'hb-frueher': async () => { const v = hb.l?.buch.vorher?.[0], an = !!hb.gl?.l?.an; if (!v || !await window.PAFrage('Früheres Haushaltsbuch zurückholen?', `Es hat ${hbZahlWort(v.zahl, 'Buchung', 'Buchungen')}. ${an ? 'Dieses Gerät gleicht danach nicht mehr ab. ' : ''}Das jetzige bleibt aufgehoben.`)) return;
    try { if (an) { await G().beenden(false); if ((await G().lage()).an) throw new Error('Der Abgleich läuft noch. Bitte gleich noch einmal.'); } const n = await H().vorherHolen(); hb.gl = { l:await G().lage(), schritt:null }; await pmLaden(false); stadtNeu(); void brLesen(); toast(`${hbZahlWort(n, 'Buchung', 'Buchungen')} zurückgeholt.`); } catch (e) { await hbGleichStand(); toast(fehlerText(e)); } },
  'hb-gleich-jetzt': async () => { const los = arbeitet('Gleicht ab'), l = await G().jetzt().finally(los); hbGleichNeu({ l }); toast(l.fehler ? l.fehler : 'Abgeglichen.'); },
  'hb-gleich-weg': async e => { try { await G().beenden(!!e.dataset.alle); hbGleichNeu({ schritt:null, l:await G().lage() }); void brLesen(); toast('Abgleich beendet. Deine Buchungen sind alle noch da.'); } catch (err) { toast(fehlerText(err)); } },
  'hb-sort': () => { hb.sort = hb.sort === 'name' ? 'betrag' : 'name'; stadtNeu(); },
  'hb-frage-auf': () => { hb.fr.auf = true; if (hb.tab === 'konto') hb.tab = 'uebersicht'; stadtNeu(); const f = $('hb-frage-feld'); if (!hb.fr.erg) f?.focus({ preventScroll:true }); },
  'hb-frage-zu': () => { if (hbMik.wo === 'frage') hbSprichEnde(false); ++hbFrageNr.n; hb.fr = { ...hb.fr, auf:false, text:'', zeit:null, erg:null, fehler:false, gruppen:[], dazu:[], nah:[] }; stadtNeu(); },
  'hb-f-zeit': e => { const { knopf, ...z } = H().zeitWahl()[+e.dataset.i]; hbFragen(hb.fr.text, z); },
  'hb-f-gruppe': e => { const n = e.dataset.n; hb.fr.gruppen = hb.fr.gruppen.includes(n) ? hb.fr.gruppen.filter(x => x !== n) : [...hb.fr.gruppen, n]; stadtNeu(); },
  'hb-f-dazu': e => { const n = e.dataset.n; hb.fr.dazu = hb.fr.dazu.includes(n) ? hb.fr.dazu.filter(x => x !== n) : [...hb.fr.dazu, n]; stadtNeu(); },
  'hb-f-mehr': () => { hb.fr.mehr = true; stadtNeu(); },
  'hb-zum-kauf': e => { hb.fr.auf = false; pm.monat = e.dataset.am.slice(0, 7); hb.tab = 'buchungen'; hb.offen = e.dataset.id; stadtNeu(); $('fensterort').querySelector(`.hb-buchung[data-id="${CSS.escape(e.dataset.id)}"]`)?.scrollIntoView({block:'center'}); },
  'hb-waren-tabelle': () => geben(new Blob(['\ufeff' + H().warenCsv(hbS(), pm.monat)], {type:'text/csv'}), `einkaeufe-${pm.monat}.csv`).catch(err => toast(fehlerText(err))),
  'hb-doppelt': e => { const f = hb.fragen[0]; if (!f) return; hb.fragen.shift(); hb.beantwortet.add(f.id); hbFrei(f.id, hbTun(() => H().zusammen(f.id, f.andere, !!e.dataset.ja), e.dataset.ja ? 'Nur einmal gezählt.' : 'Es bleiben zwei Buchungen.')); },
  'hb-auslassen': e => { const r = e.dataset.r; hb.offen = null; hbTun(() => H().regelAuslassen(r), 'Diesmal ausgelassen.', [{ wort:'Rückgängig', tun:() => hbTun(() => H().regelAuslassen(r, false), 'Wieder da.') }]); },
  'hb-regel-weg': e => { const f = e.closest('form'); if (f) hbFormZu(f); hbTun(() => H().regelBeenden(e.dataset.id), 'Beendet. Was schon gerechnet ist, bleibt.'); },
  'hb-neu': async () => { const mit = !!(hbBank() && hb.bank?.paket); if (!confirm(`Portemonnaie leeren und neu anfangen?\n\nBuchungen, Konten und Regelmäßiges verschwinden. Bons und Kontoauszüge bleiben in der Akte, deine Fächer und alles Gelernte bleiben auch.${mit ? ' Das Lesen der Bank-Mitteilungen wird ausgeschaltet.' : ''}${hb.gl?.l?.an ? ' Das gilt auch für die anderen Geräte, mit denen abgeglichen wird.' : ''}`)) return;
    if (mit && !await hbBankAus()) { await hbBankNeu(); return toast('Das Lesen der Bank-Mitteilungen ließ sich nicht ausschalten. Es wurde nichts geleert.'); } if (mit) hb.bank = await hbBank().stand().catch(() => null);
    hb.fragen = []; hb.beantwortet.clear(); hb.ohneStart = false; hb.form = null; hb.offen = null; hb.fach = null; pm.konto = ''; hbZusammen(); hbTun(() => H().neuAnfangen(), 'Das Portemonnaie ist leer.', z => [{ wort:'Rückgängig', tun:() => hbTun(() => H().neuAnfangenZurueck(z), 'Alles wieder da.') }]); },
});
/* Ein Tipp daneben übernimmt die geänderte Zahl, wie im Rezeptbuch */
document.addEventListener('click', ev => { const f = document.querySelector('.hb-li-form'); if (f && !f.contains(ev.target)) f.requestSubmit(); }, true);
document.addEventListener('submit', ev => { const f = ev.target, art = ev.submitter?.value, form = f.dataset?.form || ''; if (form !== 'posten' && !form.startsWith('hb-')) return;
  if (!form.startsWith('hb-liste') && hbGesperrt()) return;
  const betrag = (e, leer) => { const t = e.value.trim(); if (!t && leer) return null; const c = H().cent(t); if (c === null) { toast('Bitte einen Betrag eintragen, zum Beispiel 12,50.'); e.focus(); return undefined; } return c; };
  if (form === 'hb-frage') { if (hbMik.an) hbSprichEnde(false); f.t.blur(); return hbFragen(f.t.value); }
  if (form === 'hb-liste-neu') { const t = f.t.value.trim(); if (!t) return f.t.focus(); if (hb.li.schreibt) return; hb.li.schreibt = true; f.t.value = '';
    EL().dazu(t).then(async r => { const l = await EL().lage(); hb.li = { ...hb.li, l, schreibt:false }; hb.meldung = r.schon ? { text:`„${r.schon}“ steht schon auf der Liste.`, knoepfe:[] } : { text:`Auf der Einkaufsliste: ${t}.${l.fehler ? ' Geht hinaus, sobald das Netz da ist.' : ''}`, knoepfe:[{ wort:'Rückgängig', tun:async () => { try { hbListeNeu({ l:await EL().dazuZurueck(r.id) }, true); } catch (e) { toast(fehlerText(e)); } } }] };
      stadtNeu(); $('fensterort').querySelector('[data-form=hb-liste-neu] .feld')?.focus({preventScroll:true}); }, e => { hb.li.schreibt = false; f.t.value = f.t.value || t; toast(fehlerText(e)); }); return; }
  if (form === 'hb-liste-aendern') { const a = hb.li.aendert; if (!a) return; EL().aendern(a.k, a.von, f.z.value, f.n?.value, f.e?.value).then(async r => { if (r === false) { f.z.setAttribute('aria-invalid', 'true'); f.z.focus(); f.z.select(); return; } const l = await EL().lage();
      if (r) hb.meldung = { text:`Auf der Einkaufsliste: ${r.text}.${l.fehler ? ' Geht hinaus, sobald das Netz da ist.' : ''}`, knoepfe:[{ wort:'Rückgängig', tun:async () => { try { hb.meldung = null; hbListeNeu({ l:await EL().aendernZurueck(a.k, r.alt) }, true); } catch (e) { toast(fehlerText(e)); } } }] };
      hbListeNeu({ l, ...(hb.li.aendert === a ? { aendert:null } : {}) }, true); }, e => toast(fehlerText(e))); return; }
  if (form === 'hb-liste-zahl') { const z = f.z.value.trim(); if (!/^\d{4}$/.test(z)) { f.z.focus(); return toast('Bitte die vier Ziffern aus Mein Rezeptbuch eingeben.'); } f.dataset.fertig = '1'; hbListeNeu({ schritt:'warten' });
    H().lesen().then(l => EL().verbinden(z, 'Portemonnaie', zahl => new Promise(ja => { hb.liAntwort = ok => { hb.liAntwort = null; hbListeNeu({ schritt:ok ? 'warten' : null }); ja(ok); }; hbListeNeu({ schritt:'pruefen', zahl }); }), l)).then(l => { hbListeNeu({ schritt:null, fragen:[], ...(l ? { l } : {}) }); }, e => { hbListeNeu({ schritt:null }); toast(fehlerText(e)); }); return; }
  if (form === 'hb-gleich-frei') { const z = f.z.value.trim(); if (!/^\d{4}$/.test(z)) { f.z.focus(); return toast('Bitte die vier Ziffern eingeben.'); } f.dataset.fertig = '1'; hbGleichNeu({ schritt:'warten', text:'Wird geprüft …' });
    G().freischalten(z).then(() => { hbGleichNeu({ schritt:'frei', frei:true, ersetzen:false, voll:!!(hb.l.echte.length || hb.l.buch.start) }); $('fensterort').querySelector('[data-form=hb-gleich-einfach] [name=k]')?.focus({ preventScroll:true }); }, e => { hbGleichNeu({ schritt:'ziffern' }); toast(fehlerText(e)); }); return; }
  if (form === 'hb-gleich-freigeben') { const z = f.z.value.trim(); if (!/^\d{4}$/.test(z)) { f.z.focus(); return toast('Bitte genau vier Ziffern.'); } if (z !== f.z2.value.trim()) { f.z2.value = ''; f.z2.focus(); return toast('Die beiden stimmen nicht überein. Bitte noch einmal.'); } f.dataset.fertig = '1';
    G().freiSetzen(z).then(() => { hbGleichNeu({ schritt:null }); toast('Festgelegt. Damit kommen andere auf deinen Server, nicht an dein Portemonnaie.'); }, e => { hbGleichNeu({}); toast(fehlerText(e)); }); return; }
  if (form === 'hb-gleich-einfach') { hbGleichMerken(); const k = f.k.value.trim(), n = f.n.value, einladung = k && G().zugangLesen(k); if (!n.trim()) { f.n.focus(); return toast('Bitte einen Namen für dieses Gerät eingeben.'); }
    void (async () => { const code = k && !einladung; if (code && !await G().istCode(k)) { f.k.focus(); return toast('Der Code ist vertippt. Er hat 16 Zeichen, in vier Gruppen zu vier.'); } if (code && !await hbErsetzen()) return; const voll = hb.gl.voll; f.dataset.fertig = '1'; hbGleichNeu({ schritt:'warten', text:code ? 'Wird verbunden …' : 'Wird eingerichtet …' });
      try { const l = await (code ? hbAndere(ja => G().mitCode(k, n, !!voll, '', ja)) : einladung ? G().neuMitEinladung(k, n) : G().neuNachZiffern(n));
        if (code) return hbVerbunden(l); hb.gl = { l, schritt:'zeigen', code:await G().codeDa() }; hbGleichNeu(); } catch (e) { hbGleichNeu({ schritt:e?.art === 'pass' ? 'ziffern' : 'frei' }); toast(fehlerText(e)); } })(); return; }
  if (['hb-gleich-code', 'hb-gleich-dazu', 'hb-gleich-eigen'].includes(form)) { hbGleichMerken(); const server = hbServer(f), c = f.c?.value, n = f.n?.value, eigen = { person:f.p.value, code:f.k.value };
    if (form === 'hb-gleich-code' && !G().zugangLesen(c)) { f.c.focus(); return toast('Bitte die ganze Einladung einfügen. Der Zugangscode darin hat zwölf Zeichen, in drei Gruppen zu vier.'); } if (server === null) { f.s.focus(); return toast('Bitte die Adresse deines Servers eingeben. Sie beginnt mit https://'); }
    if (!eigen.person.trim()) { f.p.focus(); return toast('Bitte deinen Namen eingeben.'); } if (!G().eigenerCode(eigen.code)) { f.k.focus(); return toast(form === 'hb-gleich-dazu' ? 'Dein Code hat mindestens zehn Zeichen. Er steht so auf deinem ersten Gerät.' : 'Dein Code braucht mindestens zehn Zeichen, keine einfache Reihe. „Vorschlag“ hilft.'); }
    if (form === 'hb-gleich-dazu' && hb.gl.voll && !hb.gl.ersetzen) return void hbErsetzen().then(ja => { if (ja) document.querySelector('[data-form=hb-gleich-dazu]')?.requestSubmit(); });
    const zurueck = form.slice(10), voll = hb.gl.voll; f.dataset.fertig = '1'; hbGleichNeu({ schritt:'warten', text:zurueck === 'dazu' ? 'Wird verbunden …' : 'Wird eingerichtet …' });
    (zurueck === 'code' ? G().beginnen(c, n, eigen, server) : zurueck === 'dazu' ? hbVerbinden(eigen, n, !!voll, server) : G().codeSetzen(eigen)).then(l => { hb.gl = { l, schritt:zurueck === 'dazu' ? null : 'mehr' }; return zurueck !== 'dazu' ? hbGleichNeu() : hbVerbunden(l); }, e => { hbGleichNeu({ schritt:zurueck }); toast(fehlerText(e)); }); return; }
  if (form === 'hb-gleich-zahl') { const z = f.z.value.trim(), n = f.n.value; if (!/^\d{4}$/.test(z)) { f.z.focus(); return toast('Bitte die vier Ziffern vom anderen Gerät eingeben.'); } hbGleichMerken(); const server = hbServer(f); if (server === null) { f.s.focus(); return toast('Bitte die Adresse deines Servers eingeben. Sie beginnt mit https://'); } if (hb.gl.voll && !hb.gl.ersetzen) return void hbErsetzen().then(ja => { if (ja) document.querySelector('[data-form=hb-gleich-zahl]')?.requestSubmit(); }); const voll = hb.gl.voll; f.dataset.fertig = '1'; hbGleichNeu({ schritt:'warten', text:'Warte auf das andere Gerät …' });
    G().beitreten(z, n, hbGleichFrage, !!voll, server).then(async l => { hbGleichNeu({ schritt:null, ...(l ? { l } : {}) }); if (l) { await pmLaden(false); hb.ohneStart = false; stadtNeu(); toast(l.fehler ? l.fehler : 'Verbunden. Beide Geräte zeigen jetzt dasselbe.'); } }, hbGleichAb); return; }
  if (form === 'hb-start') { const b = betrag(f.bar, true); if (b === undefined) return; const k = []; for (const e of f.querySelectorAll('[name=konto]')) { const c = betrag(e, true); if (c === undefined) return; if (c !== null) k.push({ id:e.dataset.konto || null, cent:c }); } if (b === null && !k.length) return toast('Bitte mindestens einen Betrag eintragen, ungefähr reicht.');
    const g = f.g.checked; hbFormZu(f); return hbTun(() => H().start({ barCent:b, konten:k, geschaetzt:g }), 'Los geht’s. Ab jetzt wird gezählt.'); }
  if (form === 'hb-stand') { const c = betrag(f.b); if (c === undefined) return; const wo = f.dataset.wo, g = f.g.checked, alt = H().blick(hb.l, hb.l.heute.slice(0, 7)), vor = alt.staende.find(x => x.id === wo), erster = !vor?.hatStart, u = c - (vor?.cent || 0); hbFormZu(f);
    return hbTun(() => H().standSetzen(wo, c, g), erster || !u ? 'Stand übernommen.' : `Stand übernommen. ${hbEuro(Math.abs(u))} stehen als „nicht zugeordnet“ da, bis du sie nachträgst.`); }
  if (form === 'hb-bon') { const id = f.dataset.id, q = hb.fragen.find(x => x.id === id); if (!q) return;
    if (art === 'nicht') { f.dataset.fertig = '1'; hb.beantwortet.add(id); hb.fragen = hb.fragen.filter(x => x !== q); return hbFrei(id, hbTun(() => H().bonNicht(id), 'Der Bon liegt nur in der Akte.', [{ wort:'Doch zählen', tun:() => { hb.beantwortet.delete(id); hb.fragen.unshift(q); hbTun(() => H().bonNicht(id, false), null); } }])); }
    const c = betrag(f.b); if (c === undefined) return; if (!c) return toast('Bitte einen Betrag eintragen.'); f.dataset.fertig = '1'; hb.beantwortet.add(id); hb.fragen = hb.fragen.filter(x => x !== q);
    const wo = ev.submitter?.dataset.wo || 'bar', cent = art === 'zurueck' ? Math.abs(c) : -Math.abs(c);
    return hbFrei(id, hbTun(() => H().bonZaehlen(id, { cent, wo, titel:q.titel, am:f.am.value, karte:hb.l.konten.length > 1 ? q.bon.karte : undefined }), r => r.angehaengt ? 'Der Bon hängt jetzt an der Buchung, die schon da war.' : `Gezählt: ${hbEuro(Math.abs(cent))}.`, r => r.angehaengt ? [] : [hbRueck([r.id])])); }
  if (form === 'hb-fach') { const g = betrag(f.g, true); if (g === undefined) return; const id = f.dataset.id || undefined, n = f.n.value, z = f.z?.value || undefined; if (!n.trim()) return toast('Bitte einen Namen eintragen.');
    return hbTun(async () => { const r = await H().fachSpeichern({ id, name:n, grenzeCent:g === null ? null : Math.abs(g), ziel:z }); f.dataset.fertig = '1'; hb.fachStift = null; if (z) hb.fach = z; return r; }, z ? `Zusammengelegt mit „${hbFachName(z)}“.` : 'Fach gespeichert.'); }
  if (form === 'hb-ware') { const alt = f.dataset.name, neu = f.n.value.trim(); if (neu === alt) return; f.dataset.fertig = '1'; hb.ware = neu ? H().artikelSchluessel(neu) : null; return hbTun(() => H().wareNennen(alt, neu), neu ? `„${alt}“ heißt jetzt „${neu}“, auch auf späteren Bons.` : 'Heißt wieder wie auf dem Bon.', neu ? [{ wort:'Rückgängig', tun:() => hbTun(() => H().wareNennen(alt, ''), 'Heißt wieder wie auf dem Bon.') }] : []); }
  if (form === 'hb-artikel') { const c = betrag(f.b); if (c === undefined) return; const n = f.n.value.trim(), a = Number(f.a.value.replace(',', '.')); if (!n) return toast('Bitte eintragen, was es war.'); if (!(a > 0)) return toast('Bitte eine Anzahl eintragen.'); const b = hb.l.echte.find(x => x.id === f.dataset.id); if (!b) return;
    const l = [...(b.artikel || [])], alt = f.dataset.nr === 'neu' ? null : l[+f.dataset.nr], x = { ...(alt || {}), n, a, c }; if (alt) l[+f.dataset.nr] = x; else l.push(x); f.dataset.fertig = '1'; hb.artikel = null;
    return hbTun(() => H().artikelSetzen(b.id, l), 'Gespeichert.', alt && H().artikelSchluessel(H().wareName(hb.l, alt.n)) !== H().artikelSchluessel(n) ? [{ wort:'Immer so nennen', tun:() => hbTun(() => H().wareNennen(alt.n, n), `„${alt.n}“ heißt künftig „${n}“.`) }] : []); }
  if (form === 'hb-regel') { const c = betrag(f.b); if (c === undefined) return; const e = { id:f.dataset.id || undefined, name:f.n.value, cent:(art === 'ein' ? 1 : -1) * Math.abs(c), takt:+f.t.value, tag:+f.d.value, monat:+f.m.value, fach:f.fach.value, wo:f.wo.value };
    return hbTun(async () => { const r = await H().regelSpeichern(e); hbFormZu(f); return r; }, `${e.name.trim()} ist eingetragen.`); }
  if (form === 'hb-buchung') { const b = hb.l.alle.find(x => x.id === f.dataset.id); if (!b) return; const c = f.b ? betrag(f.b) : undefined; if (f.b && c === undefined) return;
    const e = {}; if (f.t.value.trim() !== b.titel) e.titel = f.t.value; if (f.b && Math.abs(c) !== Math.abs(b.cent)) e.cent = Math.sign(b.cent) * Math.abs(c); if (f.am && f.am.value !== b.am) e.am = f.am.value; const fachNeu = f.fach && f.fach.value !== H().fach(hb.l, b) ? f.fach.value : null; if (fachNeu) e.fach = fachNeu; if (f.wo && f.wo.value !== b.wo) e.wo = f.wo.value;
    f.dataset.fertig = '1'; hb.offen = null;
    if (b.erzeugt) return hbTun(() => H().eintragen({ wo:b.wo, cent:e.cent ?? b.cent, titel:e.titel ?? b.titel, am:e.am ?? b.am, fach:fachNeu || H().fach(hb.l, b), stand:'vorgemerkt', regel:b.regel }), 'Für diesen Monat festgehalten.', r => [hbRueck([r.id])]);
    if (!Object.keys(e).length) { stadtNeu(); return; }
    const laden = b.gegen || e.titel || b.titel; return hbTun(() => H().aendern(b.id, e), fachNeu ? `Liegt jetzt in „${hbFachName(fachNeu)}“. „${laden}“ immer dorthin?` : 'Gespeichert.', fachNeu ? hbImmer(laden, fachNeu) : []); }
  if (form === 'posten') { const c = betrag(f.b); if (c === undefined) return; if (!c) return toast('Bitte einen Betrag eintragen.'); const am = f.am.value || hb.l.heute, wo = f.wo.value, konto = hb.l.konten[0]?.id || null; if (!wo) { toast('Bitte das Konto wählen.'); f.wo.focus(); return; }
    if (art === 'ab' && wo === 'bar' && hb.l.konten.length > 1) { toast('Bitte das Konto wählen, von dem das Geld kommt.'); f.wo.focus(); return; }
    if (art === 'ab') { f.dataset.fertig = '1'; hb.eintragen = false; pm.monat = am.slice(0, 7); return hbTun(() => H().abheben(c, am, wo !== 'bar' ? wo : konto), konto ? `${hbEuro(Math.abs(c))} vom Konto ins Portemonnaie.` : `${hbEuro(Math.abs(c))} ins Portemonnaie.`, ids => [hbRueck(ids)]); }
    const e = { wo, cent:(art === 'ein' ? 1 : -1) * Math.abs(c), titel:f.t.value.trim() || (art === 'ein' ? 'Einnahme' : hb.bon ? 'Einkauf' : 'Ausgabe'), am, fach:f.fach.value || undefined, stand:wo === 'bar' ? '' : 'vorgemerkt', bon:hb.bon, bonText:hb.bonText, karte:hb.l.konten.length > 1 ? hb.bonLesung?.karte : undefined, foto:hb.bonId }, mitBon = !!hb.bon;
    return hbTun(async () => { const r = await H().eintragen(e); f.dataset.fertig = '1'; hbBonWeg(); hb.eintragen = false; pm.monat = am.slice(0, 7); if (mitBon) echtLaden(); return r; }, `${art === 'ein' ? 'Eingetragen' : 'Abgezogen'}: ${hbEuro(Math.abs(c))}.${mitBon ? ' Der Bon liegt in der Akte.' : ''}`, r => [hbRueck([r.id]), ...hbSchonDrin(r.id, wo, am, e.cent)]); }
});
/* Stand eben nachgetragen und jetzt fällt ein, wofür das Geld war: dieselbe Buchung nicht noch einmal abziehen. */
const hbSchonDrin = (id, wo, am, cent) => { const r = H().blick(hb.l, am.slice(0, 7)).rest.find(x => x.wo === wo && x.am === am && Math.sign(x.cent) === Math.sign(cent) && Math.abs(cent) <= Math.abs(x.cent));
  return r ? [{ wort:'War im Stand schon drin', tun:() => hbTun(() => H().schonImStand(id), 'Zugeordnet. Der Stand bleibt, wie er war.') }] : []; };
const hbBonWeg = () => { if (hb.bonId != null) void H().bonVergessen(hb.bonId); hb.bonId = null; hb.bon = null; hb.teile = []; hb.weiter = null; hb.bonText = ''; hb.bonLesung = null; if (hb.da?.length) setTimeout(hbNaechster, 0); };
/* Bon aus dem Portemonnaie: ist alles klar, wird sofort gezählt (Klaus: „schon beim Einscannen“). Sonst steht das Gelesene zum Prüfen im Formular. */
document.addEventListener('input', ev => { if (ev.target.id === 'hb-bank-suche') { hb.bankSuche = ev.target.value; const o = document.querySelector('#hb-bank .hb-apps'), t = document.createElement('div'); t.innerHTML = hbBankKarte(); if (o) o.replaceWith(t.querySelector('.hb-apps')); return; } if (ev.target.id !== 'hb-suche') return; hb.such = ev.target.value; hb.ware = null; const e = document.querySelector('#hb-waren'); if (e) e.innerHTML = hbWarenListe(); });
document.addEventListener('change', async ev => { const t = ev.target;
  if (t.name === 't' && t.closest?.('[data-form=hb-regel]')) { const m = t.closest('form').querySelector('.hb-nur-selten'); if (m) m.hidden = t.value === '1'; return; }
  if (!['pm-bon', 'pm-bon-datei', 'pm-bon-mehr'].includes(t.id) || !t.files[0]) return;
  const alle = [...t.files], mehr = t.id === 'pm-bon-mehr'; t.value = ''; /* dieselbe Datei darf noch einmal gewählt werden */
  if (mehr && hb.teile.length) return void hbNach(() => hbBonMehr(alle)); if (alle.length > 1) return void hbNach(() => hbBonDateien(alle)); await hbBonDazu(alle[0]);
});
/* Mehrere Bons am Stück (Klaus 29.12.2026: „OCR … im Hintergrund“): fotografieren, gleich das nächste. Gelesen wird der Reihe nach. Bis ein Bon gezählt, abgelegt oder verworfen ist, liegt das Foto in
   `PrivateAkteBons1` – beendet Android die App, geht es beim nächsten Öffnen weiter. Braucht einer eine Antwort, wartet er, bis der Platz vorn frei ist. Bis 0.9.79 verdrängte das zweite Foto das erste. */
hb.hier = new Set(); hb.schlange = []; hb.da = []; hb.gezaehlt = [];
const hbNach = tun => (hb.kette = (hb.kette || Promise.resolve()).then(tun, tun).catch(() => {}));
const hbMerken = dateien => Promise.all(dateien.map(f => H().bonMerken(f).then(id => { hb.hier.add(id); return id; }).catch(() => null)));
let hbWarteNr = 0; const hbSpaeter = () => toast('Der Bon ist gemerkt. Gelesen wird er, sobald geklärt ist, ob in deiner Akte etwas fehlt.');
async function hbBonDazu(datei, id = null){ if (!H().istFrei()) { if (id === null) [id] = await hbMerken([datei]); H().wennFrei(`bon${++hbWarteNr}`, () => hbBonDazu(datei, id)); return hbSpaeter(); }
  if (!hb.liest) { hb.gezaehlt = []; hb.von = hb.nr = 0; } hb.liest = true; hb.von++; if (id === null) id = await H().bonMerken(datei).catch(() => null); hb.schlange.push({ id, datei }); hb.liest = true; hb.meldung = null; if (s.offen === 'geld') stadtNeu(); hbStandZeigen(); return hbNach(hbLesen); }
const hbStandZeigen = () => hb.les?.stand(hb.von > 1 ? `Bon ${hb.nr} von ${hb.von}` : 'Liest den Bon', hb.nr, hb.von);
async function hbLesen(){
  const x = hb.schlange[0]; if (!x) return; hb.nr++; const fertig = hb.les = hbArbeit('Bon wird gelesen', 'Liest den Bon'); hbStandZeigen(); let r = null;
  try { if (!hb.l) await hbLaden(); r = await H().bonLesen(x.datei).catch(() => null); } finally { hb.les = null; hb.schlange.shift(); fertig.ende(); hb.liest = hb.schlange.length > 0; }
  if (r?.stapel) { await hbBonDateien([x.datei], r); hb.liest = hb.schlange.length > 0; void H().bonVergessen(x.id); return; }
  if (r && !r.weiter && hbBonKlar(r.bon)) { const z = await hbBonZaehlen(r.datei || x.datei, r, x.id); if (z) { void H().bonVergessen(x.id); return; } } // ging es nicht, verschwindet der Bon nicht: er steht im Formular
  hb.da.push({ ...x, r }); hbNaechster();
}
/** Der nächste Bon, der eine Antwort braucht – sobald der vorige erledigt ist. */
function hbNaechster(){ if (hb.bon || !hb.da.length) { if (s.offen === 'geld') stadtNeu(); return; } const x = hb.da.shift(); hb.bonId = x.id; hb.bon = x.datei; hb.teile = [x.datei]; if (x.r?.weiter) hbWeiter(x.r); else hbBonDa(x.r); }
/** Nach einem Neustart: was noch nicht erledigt war, wird weitergelesen. */
async function hbBonsHolen(){ if (!H().istFrei()) return H().wennFrei('holen', hbBonsHolen); if (hb.geholt) return; hb.geholt = true;
  // zwei Fenster zugleich läsen dasselbe Foto zweimal: das erste nimmt sie, solange es offen ist
  // Ist es zu (oder nach einem Neuladen noch einen Moment da), übernimmt dieses hier von selbst.
  if (navigator.locks) await new Promise(ja => navigator.locks.request('pa-bons', l => { ja(); return new Promise(() => {}); }).catch(ja));
  const l = await H().bonGemerkt().catch(() => []); if (!l.length) return; if (!hb.l) await hbLaden().catch(() => {});
  for (const x of l) if (hb.l && H().bonErledigt(hb.l, x.id)) void H().bonVergessen(x.id); else if (!hb.hier.has(x.id) && !hb.schlange.some(y => y.id === x.id) && !hb.da.some(y => y.id === x.id) && hb.bonId !== x.id) void hbBonDazu(x.datei, x.id); }
/* Ein langer Bon passt nicht auf ein Foto (Klaus 29.12.2026): fehlt oben oder unten etwas, fragt die Akte nach dem nächsten Foto und setzt beide dort zusammen, wo dieselben Zeilen stehen. */
const hbWeiter = r => { hb.weiter = r; if (s.offen === 'geld') stadtNeu(); document.querySelector('[data-hb-frage=weiter]')?.scrollIntoView({block:'nearest'}); };
async function hbBonMehr(neu){
  const vor = hb.teile, war = hb.weiter, alle = [...vor, ...neu]; hb.liest = hb.mehrLiest = true; hb.weiter = null; stadtNeu(); const los = hbArbeit('Bon wird zusammengesetzt', 'Setzt zusammen'); let r = null; try { r = await H().bonTeile(alle); } catch { /* bleibt bei dem, was da ist */ } los.ende(); hb.mehrLiest = false; hb.liest = hb.schlange.length > 0; if (hb.teile !== vor) return;
  if (!r?.passt) return hbWeiter({ ...war, passtNicht:true, alle, mit:r }); hb.teile = alle; hb.bon = r.datei; return r.weiter ? hbWeiter(r) : hbBonDa(r);
}
/* Gelesen: ist alles klar, wird gezählt, sonst steht es im Formular. In die Akte kommt das PDF, nicht das große Foto. */
/** Konto zur Karte auf dem Bon: ein einziges Konto, eine schon bekannte Endnummer, sonst das gerade gewählte Konto. Sonst fragt die App. */
const hbKontoVon = b => { const nur = hb.l && hbS().nur; return hb.l ? H().kontoFuer(hb.l, b?.karte) || (nur && nur !== 'bar' ? nur : null) : null; }, hbBonSchon = b => hb.l.echte.some(x => x.bon && Math.abs(x.cent) === b.cent && x.am === b.tag);
const hbBonKlar = b => !!b && H().bonKlar(b) && !hbBonSchon(b) && !(b.zahlart === 'karte' && !hbKontoVon(b));
function hbBonDa(r){
  const datei = hb.bon = r?.datei || hb.bon, b = r?.bon; hb.weiter = null; hb.bonText = r?.text || ''; hb.bonLesung = b || null;
  if (!hbBonKlar(b)) { if (b && H().bonKlar(b) && hbBonSchon(b)) hb.meldung = { text:'Diesen Betrag gab es an dem Tag schon einmal. Ist es ein neuer Bon?', knoepfe:[] }; if (s.offen === 'geld') stadtNeu(); return; }
  void hbBonZaehlen(datei, r, hb.bonId).then(z => { if (z) hbBonWeg(); if (s.offen === 'geld') stadtNeu(); });
}
/** Klar gelesen: ablegen und zählen. Mehrere am Stück stehen zusammen in EINER Meldung, „Rückgängig“ nimmt alle zurück. */
async function hbBonZaehlen(datei, r, id = null){
  const b = r.bon, konto = hbKontoVon(b), vorn = s.offen === 'geld';
  const wort = x => { hb.gezaehlt.push({ id:x.id, cent:b.cent, neu:!x.angehaengt }); const l = hb.gezaehlt; return l.length > 1 ? `${l.length} Bons gezählt, zusammen ${hbEuro(l.reduce((a, y) => a + y.cent, 0))}.` : x.angehaengt ? `Bon erkannt: ${hbEuro(b.cent)}. Er hängt an der Buchung, die schon da war.` : `Bon gezählt: ${b.laden || 'Einkauf'}, ${hbEuro(b.cent)}, ${b.zahlart === 'bar' ? 'bar' : hb.l.konten.length > 1 ? hbOrt(konto) : 'mit Karte'}.`; };
  const tun = async () => { const d = await H().bonAblegen(datei, r.text, b), x = await H().bonZaehlen(d, { cent:-b.cent, wo:b.zahlart === 'bar' ? 'bar' : konto, titel:b.laden || 'Einkauf', am:b.tag, artikel:r.artikel, foto:id }); if (vorn) pm.monat = b.tag.slice(0, 7); echtLaden(); return x; };
  if (!vorn) { try { const x = await tun(); toast(wort(x)); await hbLaden(); hbGleichen(false); void hbListe(); return x; } catch (e) { toast(fehlerText(e)); return null; } }
  return hbTun(tun, wort, x => { const l = hb.gezaehlt, neu = l.filter(y => y.neu).map(y => y.id); return [...(l.length > 1 ? [] : [{ wort:'Prüfen', tun:() => { stadtNeu(); bonPruefen(x.id); } }]), ...(neu.length ? [hbRueck(neu)] : [])]; });
}
/* Fächer verschieben: am Griff ziehen oder mit den Pfeiltasten. Gespeichert wird beim Loslassen. */
(() => { let z = null; const reihe = () => [...document.querySelectorAll('#hb-faecher .hb-fach')].map(e => e.dataset.fach), merken = () => H().faecherReihe(reihe()).then(() => hbLaden()).then(stadtNeu).catch(e => toast(fehlerText(e)));
  document.addEventListener('pointerdown', ev => { const g = ev.target.closest?.('.hb-griff'); if (!g || ev.button > 0) return; z = { el:g.closest('.hb-fach'), alt:reihe().join() }; z.el.classList.add('zieht'); ev.preventDefault(); });
  document.addEventListener('pointermove', ev => { if (!z) return; const o = [...document.querySelectorAll('#hb-faecher .hb-fach')].find(e => e !== z.el && (r => ev.clientY > r.top && ev.clientY < r.bottom)(e.getBoundingClientRect())); if (!o) return; const r = o.getBoundingClientRect(); o.parentNode.insertBefore(z.el, ev.clientY < r.top + r.height / 2 ? o : o.nextSibling); });
  const los = () => { if (!z) return; const { el, alt } = z; z = null; el.classList.remove('zieht'); if (reihe().join() !== alt) merken(); };
  document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
  document.addEventListener('keydown', ev => { const g = ev.target.closest?.('.hb-griff'); if (!g || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return; ev.preventDefault(); const e = g.closest('.hb-fach'), n = ev.key === 'ArrowUp' ? e.previousElementSibling : e.nextElementSibling; if (!n) return; ev.key === 'ArrowUp' ? n.before(e) : n.after(e); const id = e.dataset.fach; merken().then(() => document.querySelector(`.hb-fach[data-fach="${CSS.escape(id)}"] .hb-griff`)?.focus()); });
})();
hbGleichen(false);
if (echt.liste) { void hbBons(); void hbBonsHolen(); } /* die Akte war schneller geladen als dieses Skript */

/* Bon prüfen (0.9.80, Klaus 29.12.2026: „Abgleich … zwischen dem fotografierten Kassenbon und dem in der Hand … stimmt, stimmt, stimmt … Doppelklick auf dem Text, der über den Kassenbon gesetzt wurde“).
   Das gerade gezogene Bild, darüber jede gelesene Zeile an ihrer Stelle. Tippen: stimmt. Doppelt tippen: ändern. Gerechnet wird in src/haushalt/lage.ts, gespeichert über H().bonBerichtigen, jede Änderung
   sofort und in einem Schreiben. Lädt nach haushalt.js und benutzt dessen Bausteine. Die Fläche heißt `#vollbild`: Zurück, Esc und der Co-Pilot behandeln sie wie jedes Vollbild. */
const bp = { ziel:null, p:null, a:null, l:null, ok:new Set(), wahl:null, form:null, zoom:1, zurueck:[], url:'', tipp:{ t:0, k:'' } };
const BP_INFO = 'Vergleiche mit dem Bon in deiner Hand. Einmal tippen: stimmt. Doppelt tippen: ändern. Gelb heißt: hier hat sich die Texterkennung vielleicht verlesen. Was du änderst, merkt sich die Akte für das nächste Mal. Zahlen ändert sie nie von selbst.';
const bpDa = () => document.querySelector('#vollbild.bonpruefen');
async function bonPruefen(ziel){
  if (!hb.l) await hbLaden(); const p = H().pruefling(hb.l, ziel); if (!p) return toast('Zu diesem Bon gibt es hier kein Bild.');
  vollbildZu(); Object.assign(bp, { ziel, p, a:null, l:null, ok:new Set(), wahl:null, form:null, zoom:1, zurueck:[] });
  document.body.insertAdjacentHTML('beforeend', `<div id="vollbild" class="vollbild bonpruefen" role="dialog" aria-label="Bon prüfen"><div class="bp-kopf"><b>${esc(p.titel)}</b>${infoI(BP_INFO, 'bon')}${arbeitZeichen()}<span class="bp-zoom"><button data-a="bp-zoom" data-z="-1" aria-label="Kleiner">−</button><button data-a="bp-zoom" data-z="1" aria-label="Größer">+</button></span><button class="rund bp-zu" data-a="vollbild-zu" aria-label="Schließen">${ic('zu')}</button></div><div class="bp-feld"><p class="leer">Bon wird gelesen …</p></div><div class="bp-fuss"></div></div>`);
  const v = bpDa(), los = arbeitet('Liest den Bon'); try { const a = await H().bonAnsicht(p).finally(los); if (bpDa() !== v) return; bp.a = a; } catch (e) { if (bpDa() !== v) return; bp.a = { zeilen:[], breite:1, hoehe:1, bild:null }; toast('Das Bild ließ sich nicht lesen. Ändern kannst du trotzdem.'); }
  if (bp.url) URL.revokeObjectURL(bp.url); bp.url = bp.a.bild ? URL.createObjectURL(bp.a.bild) : ''; bpNeu();
}
const bpZeile = nr => { const q = bp.l.posten[nr]; return q?.zeile == null ? null : bp.a.zeilen[q.zeile]; };
/** Alles neu zeichnen; das Feld bleibt, wo es gerollt war. */
function bpNeu(){
  const v = bpDa(); if (!v || !bp.a) return; const { p, a } = bp; bp.l = H().bonLage(hb.l, bp.ziel, a.zeilen, p.artikel, p.cent); const L = bp.l, feld = v.querySelector('.bp-feld'), oben = feld.scrollTop, links = feld.scrollLeft;
  /* Höhe des Bands = üblicher Zeilenabstand, damit sich Nachbarn nicht überdecken */
  const mitten = a.zeilen.map(z => z.y + z.h / 2), weg = mitten.slice(1).map((m, i) => m - mitten[i]).filter(x => x > 4).sort((x, y) => x - y), hoch = weg.length ? Math.min(weg[Math.floor(weg.length * 0.4)], a.hoehe / 8) : a.hoehe / 30, kanten = L.posten.flatMap(q => q.zeile == null || a.zeilen[q.zeile].cent === null ? [] : a.zeilen[q.zeile].rechts).sort((x, y) => x - y), bis = Math.min(a.breite, (kanten[kanten.length >> 1] || a.breite * 0.9) + a.breite * 0.006), von = Math.min(a.breite, ...L.posten.map(q => q.zeile == null ? a.breite : a.zeilen[q.zeile].x));
  const band = (z, k, art, text, cent) => { const y = z.y + z.h / 2 - hoch / 2, x = Math.min(z.x, von); return `<button class="bp-z ${art} ${bp.wahl === k ? 'wahl' : ''}" data-bp="${k}" aria-pressed="${bp.ok.has(k)}" style="left:${(x / a.breite * 100).toFixed(2)}%;top:${(y / a.hoehe * 100).toFixed(2)}%;width:${((Math.max(bis, z.rechts + a.breite * 0.006) - x) / a.breite * 100).toFixed(2)}%;height:${(hoch / a.hoehe * 100).toFixed(2)}%"><span>${text}</span><b style="margin-right:${(Math.max(0, z.rechts + a.breite * 0.006 - bis) / (Math.max(bis, z.rechts + a.breite * 0.006) - x) * 100).toFixed(2)}%">${cent === null ? '' : esc(hbZahl(cent))}</b></button>`; };
  const trennt = hbTrennt(), pf = (nr, z) => `<i class="bp-pf" style="top:${((z.y + z.h / 2 - hoch / 2) / a.hoehe * 100).toFixed(2)}%;height:${(hoch / a.hoehe * 100).toFixed(2)}%">${hbPF(p.artikel[nr].f, `data-pf="${esc(bp.ziel)}" data-nr="${nr}"`)}</i>`;
  const name = x => `${hbMenge(x) ? `<i>${hbMenge(x)}</i> ` : ''}${esc(x.n)}${x.m && x.e !== 'g' ? ` <i>${String(x.m).replace('.', ',')} ${esc(x.e === 'stk' ? 'Stk' : x.e)}</i>` : ''}`, los = L.posten.filter(q => q.zeile == null).map(q => q.nr);
  const lage = L.posten.map(q => q.zeile == null ? '' : band(a.zeilen[q.zeile], q.nr, bp.ok.has(q.nr) ? 'ok' : q.gelb ? 'gelb' : '', name(p.artikel[q.nr]), p.artikel[q.nr].c) + (trennt ? pf(q.nr, a.zeilen[q.zeile]) : '')).join('') + L.frei.map(i => band(a.zeilen[i], 'f' + i, 'frei', 'Nicht erkannt: ' + esc(a.zeilen[i].t.replace(/\s*[-–−]?\d+[.,]\d{2}.*$/, '')), a.zeilen[i].cent)).join('') + (L.summe == null ? '' : band(a.zeilen[L.summe], 's', bp.ok.has('s') ? 'summe ok' : 'summe', 'Summe', p.cent));
  feld.innerHTML = `${bp.url ? `<div class="bp-bild ${trennt ? 'pf' : ''}" style="width:${trennt ? `calc(${bp.zoom * 100}% - 62px)` : bp.zoom * 100 + '%'};aspect-ratio:${a.breite}/${a.hoehe}"><img alt="" src="${bp.url}">${lage}</div>` : ''}${los.length || !bp.url ? `<div class="bp-los ${trennt ? 'pf' : ''}">${bp.url ? '<small>Steht nicht auf dem Bild:</small>' : ''}${los.map(nr => `<button class="bp-z los ${bp.ok.has(nr) ? 'ok' : ''} ${bp.wahl === nr ? 'wahl' : ''}" data-bp="${nr}" aria-pressed="${bp.ok.has(nr)}"><span>${name(p.artikel[nr])}</span><b>${esc(hbZahl(p.artikel[nr].c))}</b></button>${trennt ? hbPF(p.artikel[nr].f, `data-pf="${esc(bp.ziel)}" data-nr="${nr}"`) : ''}`).join('')}</div>` : ''}`;
  bpSchrift(hoch); feld.scrollTop = oben; feld.scrollLeft = links; bpFuss();
}
/* Schrift so groß wie das Band, aber nie breiter als die Zeile. */
function bpSchrift(hoch){ const b = bpDa()?.querySelector('.bp-bild'); if (!b) return; const px = Math.max(8, Math.min(26, b.clientWidth / bp.a.breite * hoch * 0.74)); b.style.fontSize = px + 'px';
  for (const z of b.querySelectorAll('.bp-z')) { const s = z.firstElementChild; if (s.scrollWidth > s.clientWidth + 1 && s.clientWidth) z.style.fontSize = Math.max(7, px * s.clientWidth / s.scrollWidth) + 'px'; } }
const bpAlle = () => [...bp.p.artikel.keys(), ...(bp.l.summe == null ? [] : ['s'])];
function bpFuss(){
  const f = bpDa()?.querySelector('.bp-fuss'); if (!f) return; const { p, l } = bp, k = bp.form;
  if (k !== null) {
    if (k === 's') { f.innerHTML = `<form class="felder" data-form="bp-summe"><label>Summe auf dem Bon<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${esc(hbZahl(p.cent))}"></label>${bpKnoepfe()}</form>`; }
    else { const neu = typeof k === 'string', z = neu ? bp.a.zeilen[+k.slice(1)] : null, x = neu ? { n:z ? z.t.replace(/^\s*\d{4,}\s+/, '').replace(/\s*[-–−]?\d+[.,]\d{2}.*$/, '') : '', a:1, c:z?.cent ?? (l.rest > 0 ? l.rest : 0) } : p.artikel[k], v = neu ? null : l.posten[k].vorschlag;
      f.innerHTML = `<form class="felder" data-form="bp-zeile"><div class="hb-drei"><label>Was?<input class="feld" name="n" maxlength="80" autocomplete="off" value="${esc(x.n)}"></label><label>Anzahl<input class="feld" name="a" inputmode="decimal" autocomplete="off" value="${String(x.a).replace('.', ',')}"></label><label>Zusammen<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${x.c ? esc(hbZahl(x.c)) : ''}"></label></div>${v !== null ? `<button type="button" class="chip bp-v" data-a="bp-vorschlag" data-c="${v}">Steht da ${esc(hbZahl(v))}? Dann geht der Bon auf.</button>` : ''}${bpKnoepfe(!neu)}</form>`; }
    return;
  }
  const n = bpAlle(), fertig = n.every(x => bp.ok.has(x)), w = bp.wahl;
  f.innerHTML = `<p class="bp-stand ${l.rest ? 'offen' : 'gut'}" data-bp-stand>${l.rest ? `${hbEuro(p.cent)} · ${l.rest > 0 ? `${hbEuro(l.rest)} fehlen noch` : `${hbEuro(-l.rest)} zu viel`}` : `${ic('haken')} ${hbEuro(p.cent)}, geht genau auf`}</p>${hbTrennt() ? hbPFAlle(bp.ziel, p.artikel) : ''}<div class="reihe">${bp.zurueck.length ? '<button class="hb-wort" data-a="bp-zurueck">Rückgängig</button>' : ''}<button class="knopf hell" data-a="bp-aendern" ${w === null ? 'hidden' : ''}>Ändern</button><button class="knopf hell" data-a="bp-neu" ${l.rest > 0 && !l.frei.length && w === null ? '' : 'hidden'}>${ic('plus')} Artikel</button><button class="knopf pm-knopf" data-a="bp-fertig">${fertig ? 'Fertig' : 'Alles stimmt'}</button></div>`;
}
const bpKnoepfe = weg => `<div class="reihe"><button class="knopf pm-knopf" type="submit" style="flex:1">Speichern</button>${weg ? '<button class="knopf hell" type="button" data-a="bp-weg">Weg</button>' : ''}<button class="knopf hell" type="button" data-a="bp-ab">Abbrechen</button></div>`;
const bpForm = k => { if (k === 's' && bp.p.fest) return toast('Dieser Betrag steht so im Kontoauszug.'); bp.form = bp.wahl = k; bpNeu(); const e = bpDa()?.querySelector(`[data-bp="${k}"]`), f = bpDa()?.querySelector('.bp-fuss .feld'); f?.focus({preventScroll:true}); f?.select?.(); e?.scrollIntoView({block:'center'}); };
/** Ein Schreiben, dann das Portemonnaie dahinter nachziehen. */
async function bpTun(e, danach){
  const { ziel, p } = bp, vor = { artikel:p.artikel, cent:p.cent }; try { const war = await H().bonBerichtigen(ziel, e); if (!e.geprueft) bp.zurueck.push({ ...vor, vergessen:war });
    if (e.artikel) p.artikel = e.artikel; if (e.cent !== undefined) p.cent = e.cent; await pmLaden(false); const q = hb.fragen.find(x => x.id === ziel); if (q && e.cent !== undefined) q.bon = { ...q.bon, cent:e.cent }; if (s.offen === 'geld') stadtNeu(); hbGleichen(false); danach?.(war); bpNeu(); return true; } catch (x) { toast(fehlerText(x)); return false; }
}
/** Privat oder Firma umgestellt: die Ansicht zieht nach, ohne den Bon neu zu lesen. */
const bpFirma = (ziel, nr, f) => { if (!bpDa() || bp.ziel !== ziel) return; bp.p.artikel = bp.p.artikel.map((x, i) => { if (nr !== 'alle' && !nr.includes(i)) return x; const y = { ...x }; if (f) y.f = 1; else delete y.f; return y; }); bpNeu(); };
Object.assign(A, {
  'bp-auf': e => { tippFertig($('fensterort')); void bonPruefen(e.dataset.ziel); },
  'bp-zoom': e => { bp.zoom = Math.max(1, Math.min(4, bp.zoom * (e.dataset.z > 0 ? 1.5 : 1 / 1.5))); if (bp.a) bpNeu(); },
  'bp-aendern': () => { if (bp.wahl !== null) bpForm(bp.wahl); }, 'bp-neu': () => bpForm('n'), 'bp-ab': () => { bp.form = null; bpNeu(); },
  'bp-vorschlag': e => { const f = e.closest('form'); f.b.value = hbZahl(+e.dataset.c); f.requestSubmit(); },
  'bp-weg': () => { const nr = bp.form; if (typeof nr !== 'number') return; bp.form = bp.wahl = null; void bpTun({ artikel:bp.p.artikel.filter((_, i) => i !== nr) }, () => { bp.ok = new Set([...bp.ok].flatMap(k => typeof k !== 'number' ? [k] : k === nr ? [] : [k > nr ? k - 1 : k])); }); },
  'bp-zurueck': async () => { const z = bp.zurueck.pop(); if (!z) return; if (await bpTun({ artikel:z.artikel, ...(z.cent !== bp.p.cent ? { cent:z.cent } : {}), vergessen:z.vergessen })) { bp.zurueck.pop(); bp.wahl = null; bp.ok.clear(); bpNeu(); } else bp.zurueck.push(z); },
  'bp-fertig': async () => { bp.ok = new Set(bpAlle()); const auf = !bp.l.rest; if (!bp.p.offen && !bp.p.geprueft && !await bpTun({ geprueft:true })) return; vollbildZu(); toast(bp.p.offen ? 'Geprüft. Jetzt nur noch die Frage beantworten.' : auf ? 'Bon geprüft.' : `Bon geprüft. ${hbEuro(Math.abs(bp.l.rest))} ${bp.l.rest > 0 ? 'stehen als „Nicht gelesen“ da' : 'sind zu viel'}.`); },
});
document.addEventListener('click', ev => { const e = ev.target.closest?.('.bonpruefen .bp-z'); if (!e || !bp.l) return; const k = /^\d+$/.test(e.dataset.bp) ? +e.dataset.bp : e.dataset.bp, zwei = bp.tipp.k === k && ev.timeStamp - bp.tipp.t < 420; bp.tipp = { t:zwei ? 0 : ev.timeStamp, k };
  if (typeof k === 'string' && k[0] === 'f') return bpForm(k); if (zwei) { bp.ok.delete(k); return bpForm(k); } if (bp.form !== null && bp.form !== k) { bp.form = null; } if (bp.form === k) return;
  bp.ok.has(k) ? bp.ok.delete(k) : bp.ok.add(k); bp.wahl = k; bpNeu(); bpDa()?.querySelector(`[data-bp="${k}"]`)?.focus({preventScroll:true}); });
document.addEventListener('submit', ev => { const f = ev.target, form = f.dataset?.form; if (form !== 'bp-zeile' && form !== 'bp-summe') return; ev.preventDefault();
  const c = H().cent(f.b.value.trim()); if (c === null || !c) { toast('Bitte einen Betrag eintragen, zum Beispiel 12,50.'); return f.b.focus(); }
  if (form === 'bp-summe') { bp.form = null; return void bpTun({ cent:Math.abs(c) }, () => bp.ok.add('s')); }
  const n = f.n.value.trim(), a = Number(f.a.value.replace(',', '.')); if (!n) { toast('Bitte eintragen, was es war.'); return f.n.focus(); } if (!(a > 0)) { toast('Bitte eine Anzahl eintragen.'); return f.a.focus(); }
  const k = bp.form, l = [...bp.p.artikel]; let nr = k, alt = null; if (typeof k === 'number') { alt = l[k]; l[k] = { ...alt, n, a, c }; } else { const i = k[0] === 'f' ? +k.slice(1) : Infinity, nach = bp.l.posten.findIndex(q => q.zeile !== null && q.zeile > i); nr = nach < 0 ? l.length : nach; l.splice(nr, 0, { n, a, c, ...(c < 0 ? { x:1 } : {}) }); }
  bp.form = null; if (alt && alt.n === n && alt.a === a && alt.c === c) { bp.ok.add(nr); return bpNeu(); }
  void bpTun({ artikel:l, ...(alt && alt.n !== n ? { lernen:[alt.n, n] } : {}) }, war => { if (!alt) bp.ok = new Set([...bp.ok].map(q => typeof q === 'number' && q >= nr ? q + 1 : q)); bp.ok.add(nr); bp.wahl = nr; if (war.length) toast(`Gemerkt: „${alt.n}“ heißt künftig „${n}“.`); }); });
addEventListener('resize', () => { if (bpDa() && bp.l && bp.form === null) bpNeu(); });

return { A, hb, pm, stadtNeu, hbBons, hbGleichen, /** Alles zuklappen, Mikrofon aus */ zusammen: hbZusammen, oeffnen(){ hbZusammen(); pm.liste = null; hb.meldung = null; hb.form = null; hb.offen = null; stadtNeu(); } };
}
