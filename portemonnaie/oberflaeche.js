// @ts-nocheck
/* eslint-disable */
// Aus lausiklauskn-png/Private-Akte app.js und haushalt.js (zusammengesetzt, Wortlaut bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** `huelle`: was in der Quelle app.js mitbringt. `document` ist hier nur das Fenster des Portemonnaies, nie die ganze Seite. */
export function portemonnaieBauen(huelle) {
const { document, window, $, T, s, echt, esc, ic, toast, geben, echtLaden, fEcht, confirm, addEventListener, setInterval } = huelle, A = { sprache: () => huelle.spracheZeigen() };
const stadtNeu = () => huelle.zeichnen(tippMerken, tippSetzen, portemonnaie);
const tagText = t => `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}`;
const fehlerText = e => (e && e.message) || 'Das hat nicht geklappt.';
const infoI = (t, wo) => `<details class="pa-info" data-info${wo ? `="${wo}"` : ''}><summary aria-label="Erklärung">ⓘ</summary><p>${esc(t)}</p></details>`;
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
const pm = { liste:null, monat:(d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)(new Date()), gegeben:{}, konten:null, konto:'', lesen:null, kontoNeu:false };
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
function pmKontoForm(k){
  const v = k?.verfahren || 'hand';
  return `<form class="felder pm-form karte" data-form="pm-konto" ${k ? `data-id="${esc(k.id)}"` : ''} style="margin:8px 0">
    <div class="reihe" style="margin:0"><input class="feld" name="bank" placeholder="Bank" aria-label="Name der Bank" required maxlength="80" value="${esc(k?.bank || '')}" style="flex:1 1 140px"><input class="feld" name="name" placeholder="Girokonto" aria-label="Name des Kontos" maxlength="80" value="${esc(k?.name || '')}" style="flex:1 1 120px"></div>
    <div class="reihe" style="margin:0"><input class="feld" name="iban" placeholder="IBAN (freiwillig)" aria-label="IBAN, freiwillig" maxlength="42" value="${esc(k?.iban || '')}" autocomplete="off" style="flex:2 1 180px"><input class="feld" name="anfang" inputmode="decimal" placeholder="Stand jetzt, ungefähr" aria-label="Kontostand jetzt" ${k ? 'hidden' : ''} style="flex:1 1 100px"></div>
    <div class="reihe" style="margin:0"><select class="feld" name="verfahren" aria-label="Verfahren" style="flex:1 1 120px">${T().bank.VERFAHREN.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${VERFAHREN_NAME[x]}</option>`).join('')}</select>
    <button class="knopf pm-knopf" type="submit" style="flex:1">${k ? 'Speichern' : 'Konto anlegen'}</button>${pm.konten.length ? `<button class="knopf hell" type="button" data-a="pm-konto-zu">Abbrechen</button>` : ''}${k ? `<button class="rund klein geist" type="button" data-a="pm-konto-weg" data-id="${esc(k.id)}" aria-label="Konto herausnehmen" title="Konto herausnehmen">${ic('muell')}</button>` : ''}</div></form>`;
}
function pmLesenAnsicht(k){
  const l = pm.lesen, g = T().geld;
  if (l.art === 'tabelle' && !l.zeilen) {
    const t = l.tabelle, kopf = t.kopf.length ? t.kopf : (t.beispiele[0] || []).map((_, i) => `Spalte ${i + 1}`), z = t.einstellung.zuordnung;
    const r = T().bank.tabelleLesen(t.eingabe, t.einstellung), u = r.gelesen.umsaetze[0];
    const wahl = (feld, name) => `<label class="pm-wahl">${name} <select class="feld" data-pm-feld="${feld}"><option value="-1">—</option>${kopf.map((x, i) => `<option value="${i}" ${z[feld] === i ? 'selected' : ''}>${esc(x || 'Spalte ' + (i + 1))}</option>`).join('')}</select></label>`;
    return `<div class="karte pm-lesen" data-pm-lesen="tabelle" style="margin:8px 0"><b>${esc(l.datei.name)}</b> <span class="marke2 ${t.gemerkt ? 'm-ok' : 'm-arbeit'}">${t.gemerkt ? 'Spalten gemerkt' : 'Spalten prüfen'}</span>
      <div class="reihe pm-wahlen">${wahl('datum', 'Datum')}${wahl('betrag', 'Betrag')}${wahl('soll', 'Soll')}${wahl('haben', 'Haben')}${wahl('sh', 'S/H')}${wahl('text', 'Text')}${wahl('gegen', 'Gegenseite')}${wahl('saldo', 'Saldo')}
      <label class="pm-wahl">Datum als <select class="feld" data-pm-feld="datumsform">${T().bank.DATUMSFORMEN.map(x => `<option ${x === t.einstellung.datumsform ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="pm-wahl">Komma <select class="feld" data-pm-feld="dezimal"><option ${t.einstellung.dezimal === ',' ? 'selected' : ''}>,</option><option ${t.einstellung.dezimal === '.' ? 'selected' : ''}>.</option></select></label></div>
      <p class="lesestand">${u ? `${tagText(u.buchung || u.valuta)} · ${u.richtung === 'einnahme' ? '+' : '−'} ${g.euro(u.betragCent)} · ${esc((u.gegen || u.zweck || '').slice(0, 50))} · ${r.gelesen.umsaetze.length} Umsätze` : 'Keine Umsätze erkannt.'}</p>
      ${r.fehler.length ? `<p class="rot">${r.fehler.includes('datum-fehlt') ? 'Spalte für das Datum fehlt.' : ''} ${r.fehler.includes('betrag-fehlt') ? 'Spalte für den Betrag fehlt.' : ''}</p>` : ''}
      <div class="reihe" style="margin:0"><button class="knopf pm-knopf" style="flex:1" data-a="pm-tabelle-weiter" ${r.fehler.length || !u ? 'disabled' : ''}>Weiter</button><button class="knopf hell" data-a="pm-lesen-zu">Abbrechen</button></div></div>`;
  }
  const an = l.zeilen.filter(x => x.an).length, p = l.pruef, diff = p?.warnungen.find(w => w.code === 'saldo-differenz');
  return `<div class="karte pm-lesen" data-pm-lesen="${l.art}" style="margin:8px 0"><b>${esc(l.datei.name)}</b> <span class="marke2 m-grau">${l.art === 'pdf' ? 'PDF' : l.art === 'tabelle' ? 'Tabelle' : esc(l.gelesen.format || '')}</span>
    ${diff ? `<p class="rot" data-pm-saldo="falsch">Saldo geht nicht auf: ${g.euro(Math.abs(diff.differenzCent))} Unterschied.</p>` : p && p.saldoEndeCent != null ? `<p class="lesestand" data-pm-saldo="ok">Saldo stimmt: ${g.euro(p.saldoEndeCent)}</p>` : ''}
    <div class="liste pm-vorschlag">${l.zeilen.map((x, i) => `<label class="zeile ${x.unsicher ? 'pm-unsicher' : ''}"><input type="checkbox" class="haken" data-pm-zeile="${i}" ${x.an ? 'checked' : ''}><span class="mitte">${l.art === 'pdf'
      ? `<input class="feld" data-pm-text="${i}" value="${esc(x.textNeu ?? (x.zweck || x.gegen || ''))}" aria-label="Text"><small>${tagText(x.buchung || x.valuta)}</small>`
      : `<strong>${esc((x.zweck || x.gegen || '').slice(0, 80))}</strong><small>${tagText(x.buchung || x.valuta)}${x.gegen && x.zweck ? ' · ' + esc(x.gegen.slice(0, 40)) : ''}</small>`}</span>${l.art === 'pdf'
      ? `<input class="feld pm-betrag" data-pm-betrag="${i}" inputmode="decimal" value="${esc(x.betragNeu ?? (x.richtung === 'einnahme' ? '' : '-') + g.euro(x.betragCent).replace(' €', ''))}" aria-label="Betrag">`
      : `<span class="${x.richtung === 'einnahme' ? 'plus' : 'minus'}">${x.richtung === 'einnahme' ? '+' : '−'} ${g.euro(x.betragCent)}</span>`}</label>`).join('')}</div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" style="flex:1" data-a="pm-uebernehmen" ${an ? '' : 'disabled'}>Übernehmen (${an})</button><button class="knopf hell" data-a="pm-lesen-zu">Abbrechen</button></div></div>`;
}
function pmBank(){
  const g = T().geld;
  if (!pm.konten.length || pm.kontoNeu === true) return pmKontoForm(null);
  const k = pm.konten.find(x => x.id === pm.konto) || pm.konten[0];
  if (pm.kontoNeu === 'aendern') return pmKontoForm(k);
  const b = H().blick(hb.l, pm.monat).staende.find(x => x.id === k.id);
  return `<div class="reiter pm-konten">${pm.konten.map(x => `<button class="chip ${x.id === k.id ? 'an' : ''}" data-a="pm-konto" data-id="${esc(x.id)}">${esc(x.bank)} · ${esc(x.name)}</button>`).join('')}<button class="chip" data-a="pm-konto-neu" aria-label="Konto anlegen">${ic('plus')}</button></div>
   <div class="karte" style="margin:8px 0"><small style="color:var(--muted)">${esc(k.bank)} · ${esc(k.name)} ${ibanKurz(k.iban)}</small><div class="geld" id="pm-kontostand">${T().geld.euro(b?.cent || 0)}</div>
    <button class="rund klein geist" style="float:right;margin-top:-28px" data-a="pm-konto-aendern" aria-label="Konto ändern">${ic('stift')}</button></div>
   ${pm.lesen ? pmLesenAnsicht(k) : `<label class="knopf pm-knopf voll" for="pm-auszug" data-annehmen="${VERFAHREN_ANNEHMEN[k.verfahren] ? VERFAHREN_ANNEHMEN[k.verfahren] + ',' : ''}.csv,.xml,.sta,.940,.txt,.pdf,.xlsx">${ic('runter')} Kontoauszug einlesen${k.verfahren !== 'hand' ? ' · ' + VERFAHREN_NAME[k.verfahren] : ''}</label>`}`;
}
async function pmKontoSpeichern(f){
  const roh = f.anfang.value.trim(), stand = roh ? H().cent(roh) : null, id = f.dataset.id;
  if (roh && stand === null) return toast('Den Kontostand bitte als Betrag, z. B. 1.250,00 oder -80,00.');
  const e = { bank:f.bank.value, name:f.name.value, iban:f.iban.value, verfahren:f.verfahren.value };
  try { if (id) await T().bank.kontoAendern(id, e); else { pm.konto = await T().bank.kontoAnlegen(e); if (stand !== null) await H().standSetzen(pm.konto, stand, false); }
    f.dataset.fertig = '1'; pm.kontoNeu = false; await pmLaden(); toast(id ? 'Konto gespeichert.' : 'Konto angelegt.'); } catch (err) { toast(fehlerText(err)); }
}
async function pmAuszugWahl(datei){
  const k = pm.konten.find(x => x.id === pm.konto); if (!k || !datei) return;
  try { const r = await T().bank.lesen(datei, k);
    if (r.art === 'leer') { pm.lesen = null; stadtNeu(); return toast('In dieser Datei wurden keine Umsätze erkannt.'); }
    pm.lesen = { datei, ...r, zeilen: r.gelesen ? r.gelesen.umsaetze.map(u => ({ ...u, an:true })) : null }; stadtNeu();
  } catch (e) { toast(fehlerText(e)); }
}
async function pmUebernehmen(){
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
  try { const r = await H().uebernehmen(k, l.datei, zeilen, { einstellung: l.art === 'tabelle' ? l.tabelle.einstellung : undefined, saldoEndeCent: l.pruef?.saldoEndeCent ?? null, saldoStimmt: zeilen.length === l.zeilen.length && !l.pruef?.warnungen.some(w => w.code === 'saldo-differenz') });
    pm.lesen = null; await pmLaden(); if (r.auszug) echtLaden();
    toast(`${r.neu} ${r.neu === 1 ? 'Umsatz' : 'Umsätze'} übernommen${r.schon ? `, ${r.schon} waren schon da` : ''}${r.bestaetigt ? `, ${r.bestaetigt} davon ${r.bestaetigt === 1 ? 'gehört' : 'gehören'} zu vorhandenen Buchungen` : ''}.${r.drin ? ` ${r.drin === 1 ? 'Einer' : r.drin} vom Tag deines Stands ${r.drin === 1 ? 'steckt' : 'stecken'} schon darin.` : ''}`); } catch (e) { toast(fehlerText(e)); }
}
document.addEventListener('click', ev => { const l = ev.target.closest && ev.target.closest('label[data-annehmen]'); if (l) $('pm-auszug').accept = l.dataset.annehmen; }, true);
document.addEventListener('change', ev => { const t = ev.target;
  if (t.id === 'pm-auszug' && t.files[0]) { const f = t.files[0]; t.value = ''; pmAuszugWahl(f); }
  if (t.dataset.pmFeld && pm.lesen?.tabelle) { const e = pm.lesen.tabelle.einstellung; if (['datumsform', 'dezimal'].includes(t.dataset.pmFeld)) e[t.dataset.pmFeld] = t.value; else e.zuordnung[t.dataset.pmFeld] = +t.value; stadtNeu(); }
  if ((t.dataset.pmText || t.dataset.pmBetrag) && pm.lesen?.zeilen) pmZeileMerken(t);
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
 'pm-konto-weg': async e => { const k = pm.konten.find(x => x.id === e.dataset.id); if (!k || !confirm(`„${k.bank} · ${k.name}“ herausnehmen? Umsätze und Kontoauszüge bleiben in der Akte.`)) return;
   try { await T().bank.kontoEntfernen(k.id); pm.konto = null; pm.kontoNeu = false; pm.lesen = null; await pmLaden(); toast('Konto herausgenommen.'); } catch (err) { toast(fehlerText(err)); } },
 'pm-lesen-zu': () => { pm.lesen = null; stadtNeu(); },
 'pm-tabelle-weiter': () => { const l = pm.lesen, r = T().bank.tabelleLesen(l.tabelle.eingabe, l.tabelle.einstellung); l.gelesen = r.gelesen; l.pruef = r.pruef; l.zeilen = r.gelesen.umsaetze.map(u => ({ ...u, an:true })); stadtNeu(); },
 'pm-uebernehmen': () => pmUebernehmen(),
 'pm-tabelle': () => {
   const zeilen = H().csv(hb.l, pm.monat); geben(new Blob(['\ufeff' + zeilen], {type:'text/csv'}), `portemonnaie-${pm.monat}.csv`).catch(err => toast(fehlerText(err))); },
 'an-bookledger': () => {
   const b = H(), datei = b.monatsdatei(hb.l, pm.monat);
   geben(new Blob([JSON.stringify(datei, null, 1)], {type:'application/json'}), b.monatsdateiName(pm.monat)).catch(err => toast(fehlerText(err)));
   pm.gegeben[pm.monat] = true; stadtNeu(); toast(`${monatName(pm.monat)} liegt als Datei für BookLedgerPro bereit.`); },
});
document.addEventListener('submit', ev => { if (ev.target.dataset?.form === 'pm-konto') { ev.preventDefault(); pmKontoSpeichern(ev.target); } });
/* Haushaltsbuch im Portemonnaie (0.9.69, Klaus 24.12.2026: „ganz einfach, aber perfekt“). Vier Ansichten: Übersicht (wofür), Buchungen, Einkäufe (was, 0.9.70), Konto.
   Gerechnet und gespeichert wird in `T().haushalt` (src/haushalt.ts, Rechenteil src/haushalt/). Hier nur die Oberfläche; Kontoauszug und Konten
   bleiben in app.js (`pmBank`). Lädt nach app.js und benutzt dessen Bausteine (T, esc, ic, A, toast, stadtNeu, pm). */
const hb = { l:null, tab:'uebersicht', menue:null, eintragen:false, zu:(() => { try { const w = JSON.parse(localStorage.getItem('fa_hb_zu')); return Array.isArray(w) ? w : ['regel']; } catch { return ['regel']; } })(),
  offen:null, fach:null, fachStift:null, form:null, meldung:null, fragen:[], ohneStart:false, prueft:false, bon:null, bonText:'', bonLesung:null, liest:false, frageNr:0, lauf:'', artikel:null, ware:null, such:'', sort:'betrag' };
const H = () => T().haushalt;
const hbEuro = c => H().euro(c), hbZahl = c => hbEuro(c).replace(/\s?€/, ''), hbVor = c => (c < 0 ? '− ' : '+ ') + hbEuro(Math.abs(c));
const TAKT = [[1, 'monatlich'], [3, 'alle drei Monate'], [6, 'halbjährlich'], [12, 'jährlich']];
const hbTagKurz = t => `${t.slice(8, 10)}.${t.slice(5, 7)}.`;
const hbOrt = wo => wo === 'bar' ? 'Bargeld' : hb.l.konten.length > 1 ? (hb.l.konten.find(k => k.id === wo)?.name || 'Konto') : 'Konto';
const hbFaecher = () => hb.l.buch.faecher.filter(f => !f.ziel);
const hbFachName = id => hb.l.buch.faecher.find(f => f.id === id)?.name || 'Sonstiges';
const hbFachWahl = (an, name = 'fach', extra = '') => `<select class="feld" name="${name}" aria-label="Fach" ${extra}>${hbFaecher().map(f => `<option value="${esc(f.id)}" ${f.id === an ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>`;
const hbOrtWahl = (an, name = 'wo') => `<select class="feld" name="${name}" aria-label="Bargeld oder Konto">${an === '' ? '<option value="" selected>Welches Konto?</option>' : ''}<option value="bar" ${an === 'bar' ? 'selected' : ''}>Bar</option>${hb.l.konten.map(k => `<option value="${esc(k.id)}" ${an === k.id ? 'selected' : ''}>${hb.l.konten.length > 1 ? esc(k.name) : 'Karte / Konto'}</option>`).join('')}</select>`;

async function hbLaden(){ hb.l = await H().lesen(); }
/* Nach jeder Änderung: neu lesen, neu zeichnen. Eine Meldung mit Knöpfen (Rückgängig, Immer so) steht oben im Portemonnaie, bis die nächste kommt. */
async function hbTun(arbeit, meldung, knoepfe){
  try { const r = await arbeit(); hbGleichen(false); await pmLaden(false); hb.meldung = meldung ? { text: typeof meldung === 'function' ? meldung(r) : meldung, knoepfe: (typeof knoepfe === 'function' ? knoepfe(r) : knoepfe) || [] } : null; stadtNeu(); hbInsBild(); if (hb.li?.l?.an) void hbListe(); return r; }
  catch (e) { toast(fehlerText(e)); return null; }
}
const hbInsBild = () => { const m = hb.meldung && document.querySelector('#hb-meldung'); if (m) { const r = m.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) m.scrollIntoView({block:'center'}); } };
const hbRueck = ids => ({ wort:'Rückgängig', tun:() => hbTun(() => H().entfernen(ids), 'Rückgängig gemacht.') });

/* ---------- Bons, die auf irgendeinem Weg in die Akte kamen ---------- */
const hbLauf = t => { hb.lauf = t; const e = document.querySelector('#hb-lauf'); if (e) { e.textContent = t ? t + ' …' : ''; e.hidden = !t; } };
const hbZahlWort = (n, eins, viele) => n === 1 ? `1 ${eins}` : `${n} ${viele}`;
async function hbBons(nur){
  if (!T() || !H || !T().haushalt || hb.prueft) return null; hb.prueft = true; let r = null;
  try { const gemeldet = await hbMeldungen(); if (gemeldet && s.offen === 'geld') await pmLaden(false); r = await H().bonsPruefen(nur, hbLauf); if (gemeldet && s.offen === 'geld' && !r.gezaehlt.length) { hb.meldung = { text:gemeldet.text, knoepfe:gemeldet.neu.length ? [hbRueck(gemeldet.neu.map(x => x.id))] : [] }; stadtNeu(); } else if (gemeldet) toast(gemeldet.text); const alt = JSON.stringify(hb.fragen); hb.fragen = r.fragen; hb.frageNr = 0; hbLauf('');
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
async function hbBonDateien(dateien, gelesen){
  hb.bon = null; hb.liest = true; hb.meldung = null; stadtNeu(); const ids = []; let leer = 0;
  try { for (const [i, f] of dateien.entries()) { if (dateien.length > 1) hbLauf(`Datei ${i + 1} von ${dateien.length}`); const r = gelesen && !i ? gelesen : await H().bonLesen(f).catch(() => null); if (!r?.text) leer++; ids.push(await H().bonAblegen(f, r?.text || '', r?.bon || {})); }
    while (hb.prueft) await new Promise(ja => setTimeout(ja, 200)); const vor = hb.fragen.length, r = await hbBons(ids); hb.liest = false; if (!r) { stadtNeu(); return toast('Die Bons liegen in der Akte und werden beim nächsten Öffnen gelesen.'); }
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
const hbFamilie = () => { try { return localStorage.getItem('fa_family_server') === '1'; } catch { return false; } };
{ let uhr = 0; const aus = () => { clearTimeout(uhr); uhr = 0; };
  document.addEventListener('pointerdown', e => { if (!e.target.closest?.('[data-hb-druck]') || hb.gl?.l?.an) return; aus(); uhr = setTimeout(() => { const an = !hbFamilie(); try { an ? localStorage.setItem('fa_family_server', '1') : localStorage.removeItem('fa_family_server'); } catch { /* dann eben nur jetzt nicht */ } navigator.vibrate?.(30); hbGleichMerken(); hbGleichNeu(); toast(an ? 'Family-Projekt-Server gewählt.' : 'Eigener Server gewählt.'); }, 3000); });
  for (const w of ['pointerup', 'pointercancel']) document.addEventListener(w, aus, true); document.addEventListener('contextmenu', e => { if (e.target.closest?.('[data-hb-druck]')) e.preventDefault(); }); }
/** Getipptes überlebt das Neuzeichnen der Karte. */
const hbGleichMerken = () => { const f = document.querySelector('#hb-gleich form'); if (!f || !hb.gl) return; for (const n of ['p', 'k', 's', 'c']) if (f[n]) hb.gl[n] = f[n].value; };
/** Server aus dem Formular: '' = Family-Projekt, null = es fehlt noch einer. */
const hbServer = f => hbFamilie() || !f.s ? '' : G().serverForm(f.s.value) || G().zugangLesen(f.c?.value || '')?.server || null;
function hbGleichKarte(){
  const g = hb.gl; if (!G() || !g) return ''; const kopf = `<b data-hb-druck>Mit anderen Geräten abgleichen</b>${infoI(HB_GLEICH_INFO, 'gleich')}`, familie = hbFamilie(), vorschlag = '<button class="hb-wort" type="button" data-a="hb-gleich-vorschlag">Vorschlag</button>', wort = `<label>Dein Name<input class="feld" name="p" value="${esc(g.p || '')}" maxlength="60" autocomplete="off"></label><label><span class="hb-lz">Dein eigener Code${infoI('Denk ihn dir selbst aus, mindestens zehn Zeichen. Damit verbindest du jedes weitere Gerät. Groß und klein ist egal. Niemand kann ihn dir wieder sagen, auch Family-Projekt nicht: schreib ihn auf.', 'eigen')}${/code|eigen/.test(g.schritt) ? vorschlag : ''}</span><input class="feld" name="k" value="${esc(g.k || '')}" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`, serverFeld = familie ? '<p class="hinweis" data-hb-familie style="margin:0;text-align:left">Family-Projekt-Server</p>' : `<label><span class="hb-lz">Adresse deines Servers${infoI('Du brauchst einen eigenen Server mit der Datei-Post (kostenlos auf GitHub: lausiklauskn-png/Datei-Post). Die Akte schickt dort nur Verschlüsseltes hin.', 'server')}</span><input class="feld" name="s" value="${esc(g.s || '')}" placeholder="https://" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`, zu = '<button class="knopf hell" type="button" data-a="hb-gleich-zu">Abbrechen</button>', name = `<label>Wie heißt dieses Gerät?<input class="feld" name="n" value="${esc(hbGeraet())}" maxlength="40" autocomplete="off"></label>`, karte = x => `<div class="karte hb-karte" id="hb-gleich">${kopf}${x}</div>`;
  if (g.schritt === 'warten') return karte(`<p data-hb-gleich="warten">${esc(g.text)}</p><div class="reihe" style="margin:0">${zu}</div>`);
  if (g.schritt === 'nummer') return karte(`<p style="margin:4px 0">Am anderen Gerät: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“ › „Weiteres Gerät“ › „Mit vier Ziffern“, dann diese Zahl:</p><p class="hb-ziffern" data-hb-nummer>${esc(g.nummer)}</p><div class="reihe" style="margin:0">${zu}</div>`);
  if (g.schritt === 'pruefen') return karte(`<p style="margin:4px 0">Steht auf beiden Geräten dieselbe Zahl?</p><p class="hb-ziffern" data-hb-pruefzahl>${esc(g.zahl)}</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-ja">Ja, dieselbe</button><button class="knopf hell" data-a="hb-gleich-nein">Nein</button></div>`);
  if (g.schritt === 'code') return karte(`<form class="felder hb-klein" data-form="hb-gleich-code">${serverFeld}<label><span class="hb-lz">Einladung${infoI('Der Link oder der Zugangscode, den du für den Server bekommen hast. Du brauchst ihn nur einmal, auf diesem Gerät. Wer den Server betreibt, erzeugt ihn dort mit „Person zulassen“.', 'code')}</span><input class="feld" name="c" value="${esc(g.c || '')}" placeholder="7K4M-P2QX-9TRB" autocomplete="off" spellcheck="false"></label>${wort}${name}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Beginnen</button>${zu}</div></form>`);
  const vollSatz = g.voll ? '<p class="hinweis" data-hb-gleich-voll style="margin:0;text-align:left">Hier ist schon ein Haushaltsbuch. Es wird durch das vom anderen Gerät ersetzt. Bons und Auszüge bleiben in der Akte.</p>' : '';
  if (g.schritt === 'dazu') return karte(`<form class="felder hb-klein" data-form="hb-gleich-dazu">${serverFeld}<p class="hinweis" style="margin:0;text-align:left">Derselbe Name und derselbe Code wie auf deinem ersten Gerät.</p>${wort}${name}${vollSatz}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Verbinden</button>${zu}</div><button class="hb-wort" type="button" data-a="hb-gleich-ziffern">Mit vier Ziffern</button></form>`);
  if (g.schritt === 'eigen') return karte(`<form class="felder hb-klein" data-form="hb-gleich-eigen">${wort}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Festlegen</button>${zu}</div></form>`);
  if (g.schritt === 'mehr') return karte(`<p style="margin:4px 0" data-hb-mehr>${g.l?.server ? 'Auf dem anderen Gerät: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“ › „Weiteres Gerät“. Dort die Adresse deines Servers, deinen Namen und deinen Code eingeben.' : 'Auf dem anderen Gerät: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“ antippen, dann drei Sekunden auf diese Überschrift drücken. Dann „Weiteres Gerät“, deinen Namen und deinen Code eingeben.'}</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-zu">Gut</button></div><div class="hb-worte"><button class="hb-wort" data-a="hb-gleich-eigen">Code ändern</button><button class="hb-wort" data-a="hb-gleich-einladen">Mit vier Ziffern</button></div>`);
  if (g.schritt === 'zahl') return karte(`<form class="felder hb-klein" data-form="hb-gleich-zahl">${serverFeld}<label>Die vier Ziffern vom anderen Gerät<input class="feld" name="z" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000"></label>${name}${vollSatz}<div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Verbinden</button>${zu}</div></form>`);
  if (!g.l?.an) return karte(`${g.l?.fehler === 'beendet' ? '<p style="margin:4px 0" data-hb-gleich="beendet">Der Abgleich wurde beendet. Deine Buchungen sind alle noch da.</p>' : ''}${familie ? '<p class="hinweis" data-hb-familie style="margin:4px 0 0;text-align:left">Family-Projekt-Server</p>' : ''}<div class="reihe" style="margin:6px 0 0"><button class="knopf pm-knopf" data-a="hb-gleich-beginnen">Erstes Gerät</button><button class="knopf hell" data-a="hb-gleich-dazu">Weiteres Gerät</button></div>`);
  const l = g.l; if (g.schritt === 'ende') return karte(`<p style="margin:4px 0">Die Buchungen bleiben auf allen Geräten.</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-gleich-weg">Nur dieses Gerät abmelden</button><button class="knopf hell rot-text" data-a="hb-gleich-weg" data-alle="1">Für alle Geräte beenden</button>${zu}</div>`);
  return karte(`<p style="margin:4px 0" data-hb-gleich="${l.fehler ? 'fehler' : 'an'}">${esc(l.geraete.join(', '))}<br><small style="color:${l.fehler ? 'var(--red)' : 'var(--muted)'}">${l.fehler ? `${esc(l.fehler)} Wird von selbst nachgeholt.` : ''}${l.zuletzt ? `${l.fehler ? ' Zuletzt' : 'Abgeglichen'} ${hbUhr(l.zuletzt)}.` : ''}</small></p>
    <div class="hb-worte"><button class="hb-wort" data-a="hb-gleich-jetzt">Jetzt abgleichen</button><button class="hb-wort" data-a="hb-gleich-laden">Gerät hinzufügen</button><button class="hb-wort" data-a="hb-gleich-ende">Beenden</button></div>`);
}
/** Mit eigenem Namen und Code dazukommen. Gehört das Buch der anderen App (Private Akte oder Familienakte), wird vorher gefragt. */
const hbVerbinden = (eigen, n, voll, server) => G().verbinden(eigen, n, voll, server).catch(e => { if (e?.art !== 'andere') throw e; if (!confirm(e.message)) throw new Error('Nicht verbunden.'); return G().verbinden(eigen, n, voll, server, true); });
const hbGleichNeu = (teil = {}) => { hb.gl = { ...hb.gl, ...teil }; if (s.offen === 'geld' && hb.tab === 'konto') stadtNeu(); };
const hbGleichStand = async () => { if (G()) hbGleichNeu({ l:await G().lage() }); };
const hbGleichAb = e => { G().abbrechen(); hbGleichNeu({ schritt:null }); if (e) toast(fehlerText(e)); };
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
const HB_LISTE_INFO = 'Die Liste kommt aus Mein Rezeptbuch. Liest die Akte einen Bon, hakt sie ab, was darauf steht. Ist sie nicht sicher, fragt sie und merkt sich die Antwort. Du kannst hier auch etwas dazuschreiben. Läden, Beträge und Bons gehen nie dorthin. Es läuft verschlüsselt über den Server von Family-Projekt, solange die Akte offen ist.';
const hbListeNeu = (teil = {}, ueberall) => { hb.li = { ...hb.li, ...teil }; if (s.offen === 'geld' && (ueberall || hb.tab === 'konto' || hb.tab === 'einkaeufe')) stadtNeu(); };
function hbListeKarte(){
  const g = hb.li; if (!EL() || !g?.l) return ''; const karte = x => `<div class="karte hb-karte" id="hb-liste">${`<b>Einkaufsliste abhaken</b>${infoI(HB_LISTE_INFO, 'liste')}`}${x}</div>`, zu = '<button class="knopf hell" type="button" data-a="hb-liste-zu">Abbrechen</button>';
  if (g.schritt === 'warten') return karte(`<p data-hb-liste="warten">Verbinde …</p><div class="reihe" style="margin:0">${zu}</div>`);
  if (g.schritt === 'pruefen') return karte(`<p style="margin:4px 0">Steht in Mein Rezeptbuch dieselbe Zahl?</p><p class="hb-ziffern" data-hb-pruefzahl>${esc(g.zahl)}</p><div class="reihe" style="margin:0"><button class="knopf pm-knopf" data-a="hb-liste-ja">Ja, dieselbe</button><button class="knopf hell" data-a="hb-liste-nein">Nein</button></div>`);
  if (g.schritt === 'zahl') return karte(`<form class="felder hb-klein" data-form="hb-liste-zahl"><label>Vier Ziffern aus Mein Rezeptbuch${infoI('In Mein Rezeptbuch: Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ › „Weiteres Gerät“ › „Nur die Einkaufsliste“.', 'liste-zahl')}<input class="feld" name="z" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000"></label><div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit">Verbinden</button>${zu}</div></form>`);
  if (!g.l.an) return karte('<div class="reihe" style="margin:6px 0 0"><button class="knopf pm-knopf" data-a="hb-liste-dazu">Mit Mein Rezeptbuch verbinden</button></div>');
  return karte(`<p style="margin:4px 0" data-hb-liste="${g.l.fehler ? 'fehler' : 'an'}">Verbunden, ${hbZahlWort(g.l.offen.length, 'Sache', 'Sachen')} offen.<br><small style="color:${g.l.fehler ? 'var(--red)' : 'var(--muted)'}">${g.l.fehler ? esc(g.l.fehler) : ''}${g.l.zuletzt ? `${g.l.fehler ? ' Zuletzt' : 'Abgeglichen'} ${hbUhr(g.l.zuletzt)}.` : ''}</small></p><div class="hb-worte"><button class="hb-wort" data-a="hb-liste-jetzt">Jetzt abgleichen</button><button class="hb-wort" data-a="hb-liste-ende">Beenden</button></div>`);
}
/* Unter „Einkäufe“: eine Zeile, ein Tipp zeigt, was noch offen ist */
const hbListeZeile = () => { const l = hb.li?.l; if (!l?.an) return ''; const auf = hb.li.auf !== false; return `<button class="hb-liste-zeile" data-a="hb-liste-auf" aria-expanded="${auf}"><span>Einkaufsliste</span><span>${l.offen.length ? `${l.offen.length} offen` : 'alles da'}</span></button>${auf && l.offen.length ? `<p class="hb-liste-offen" data-hb-liste-offen>${l.offen.map(x => esc(x.menge ? `${x.menge} ${x.name}` : x.name)).join(' · ')}</p>` : ''}${auf ? `<form class="reihe hb-liste-dazu" data-form="hb-liste-neu"><input class="feld" name="t" maxlength="120" placeholder="Was fehlt noch?" aria-label="Auf die Einkaufsliste schreiben" autocomplete="off" enterkeyhint="done">${hbSprichGeht() ? `<button type="button" class="suchknopf hb-mikro ${hbMik.an ? 'an' : ''}" data-a="hb-sprich" aria-label="Für die Einkaufsliste sprechen" aria-pressed="${hbMik.an}" title="Sprechen: 10 Eier, Milch und Brot">${ic('mikro')}</button>` : ''}<button class="chip" type="submit">Dazu</button></form>` : ''}`; };
/* Einkaufsliste per Sprache (Klaus 29.12.2026: „wenn man keinen Finger frei hat zum Tippen, ist das wichtig“): einmal tippen, reden, fertig. Zwei Sekunden Ruhe nach dem letzten Wort, dann steht es auf der Liste, mit
   „Rückgängig“. Ein zweiter Tipp beendet sofort. Wer selbst ins Feld tippt, behält es dort. Gehört wird mit derselben Erkennung wie überall in der Akte (sprache.js), die Wahl steht hinter ☰ › Spracherkennung. */
const HB_RUHE = 2000, hbMik = { an:false, sitzung:null, startet:false, uhr:0, vor:'' };
const hbSprichGeht = () => !!T()?.diktat?.moeglich?.() && !!EL()?.gesprochen, hbSprichFeld = () => $('fensterort').querySelector('[data-form=hb-liste-neu] [name=t]');
const hbMikZeig = () => { const k = document.querySelector('[data-a=hb-sprich]'); if (k) { k.classList.toggle('an', hbMik.an); k.setAttribute('aria-pressed', String(hbMik.an)); } };
function hbSprichEnde(nehmen){ clearTimeout(hbMik.uhr); const an = hbMik.an; hbMik.an = false; if (an) hbMik.sitzung?.stop(); hbMikZeig(); const f = hbSprichFeld(), t = f?.value.trim(); if (!nehmen || !an || !t) return; f.value = ''; void hbGesprochen(t); }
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
  if (!EL()) return; if (hbListeLauf) { hbListeNochmal = true; return hbListeLauf; }
  return hbListeLauf = (async () => { try {
    const l0 = await EL().lage(); if (!l0.an) { if (!hb.li?.l || hb.li.l.an) hbListeNeu({ l:l0, fragen:[] }); return; } if (!hb.li?.l) hb.li = { ...hb.li, l:l0 };
    const r = await EL().pruefen(await H().lesen()); while (hb.liest || hb.prueft) await new Promise(ja => setTimeout(ja, 150)); /* erst sagt der Bon, was er ist */ if (r.lage.an && !(await EL().lage()).an) return; /* inzwischen abgemeldet */ const alt = JSON.stringify([hb.li?.fragen, hb.li?.l]); if (JSON.stringify(hb.li?.fragen) !== JSON.stringify(r.fragen)) hb.li = { ...hb.li, an:{} }; hb.li = { ...hb.li, l:r.lage, fragen:r.fragen };
    if (r.ab.length) { const t = `Einkaufsliste: ${r.ab.length > 3 ? `${r.ab.length} Sachen` : r.ab.map(x => x.name).join(', ')} abgehakt.`, k = { wort:'Haken zurück', tun:() => hbListeZurueck(r.ab.map(x => x.schluessel)) };
      if (s.offen === 'geld') { hb.meldung = hb.meldung ? { text:`${hb.meldung.text} ${t}`, knoepfe:[...hb.meldung.knoepfe, k] } : { text:t, knoepfe:[k] }; stadtNeu(); hbInsBild(); } else if (!still) toast(t); }
    else if (JSON.stringify([hb.li.fragen, hb.li.l]) !== alt && s.offen === 'geld' && !document.activeElement?.closest?.('#fensterort form')) stadtNeu();
  } catch { /* beim nächsten Mal */ } finally { hbListeLauf = null; if (hbListeNochmal) { hbListeNochmal = false; void hbListe(still); } } })();
}
async function hbListeZurueck(schluessel, gelernt = []){ try { if (gelernt.length) await H().listeLernen(Object.fromEntries(gelernt.map(k => [k, null]))); const l = await EL().zurueck(schluessel); hb.meldung = { text:'Steht wieder offen auf der Liste.', knoepfe:[] }; hbListeNeu({ l }, true); } catch (e) { toast(fehlerText(e)); } }
document.addEventListener('change', ev => { const i = ev.target.dataset?.hbListeAn; if (i !== undefined) hb.li.an = { ...hb.li.an, [i]:ev.target.checked }; });
/* Verbinden ohne Ziffern (Klaus 29.12.2026, 0.9.78): Mein Rezeptbuch auf demselben Handy hat seine Einkaufsliste herübergereicht (Android, ListeAnnehmen). Hier ein „Ja“, dann läuft es wie mit den vier Ziffern. */
async function hbAngebot(){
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
addEventListener('online', () => { if (hb.li?.l?.an) void hbListe(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && hb.li?.l?.an) void hbListe(true); });

/* ---------- Ansicht ----------
   Klaus 29.12.2026: „nur noch die Beträge zu sehen, wie in einem Portemonnaie … erst, wenn ich sie heraushole … die anderen Sachen in der Strich-Icon verborgen“. Vorn stehen Monat, Beträge, „Bon fotografieren“ und
   „Eintragen“. Darunter die Reiter, ein zweiter Tipp legt sie weg; die Listen klappen mit ihrer Summe ein. Alles zum Einstellen steht hinter ☰, immer nur eine Karte offen.
   ⛔ Regel (Klaus): was neu dazukommt, kommt hinter ☰, Erklärungen hinter ⓘ, nie als neue Karte nach vorn. Vorn bleiben nur Rückmeldungen und Fragen, die etwas von ihm brauchen. */
const hbZusammen = () => { let w = null; try { w = localStorage.getItem('fa_pm_fach'); } catch { /* dann die Übersicht */ } hb.tab = ['', 'buchungen', 'einkaeufe'].includes(w) ? w : 'uebersicht'; hb.menue = null; hb.eintragen = false; hbSprichEnde(false); }; hbZusammen();
/** Eine Liste mit Summe in der Kopfzeile, ein Tipp klappt sie ein oder aus (Klaus: „Eine Art Dashboard … wenn ich es aufklappe, wie viel habe ich dafür ausgegeben“). Gemerkt je Gerät. */
const hbKlapp = (k, name, wert, inhalt) => { const auf = !hb.zu.includes(k); return `<div class="hb-klapp" id="hb-klapp-${k}"><button class="hb-m-zeile" data-a="hb-klapp" data-k="${k}" aria-expanded="${auf}"><span>${name}</span><small>${wert}</small><i aria-hidden="true">${auf ? '▴' : '▾'}</i></button>${auf ? `<div class="hb-t-innen">${inhalt()}</div>` : ''}</div>`; };
const HB_STRICHE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
/** Was hinter ☰ steht: [Kennung, Name, Zustand, Karte] */
function hbMenue(){
  const gl = hb.gl?.l, li = hb.li?.l, zeilen = [['konto', 'Konto und Kontoauszug', pm.konten.length ? hbZahlWort(pm.konten.length, 'Konto', 'Konten') : 'noch keins', () => `<b>Konto und Kontoauszug</b>${pmBank()}`],
    ['bank', 'Kartenzahlungen sofort sehen', hb.bank?.paket ? hb.bank.erlaubt ? 'an' : 'noch erlauben' : 'aus', hbBankKarte], ['gleich', 'Mit anderen Geräten abgleichen', gl?.an ? gl.fehler ? 'gerade nicht' : 'an' : 'aus', hbGleichKarte], ['liste', 'Einkaufsliste', li?.an ? li.fehler ? 'gerade nicht' : 'verbunden' : 'aus', hbListeKarte], ['hinaus', 'Weg nach außen', '', hbWeg]];
  return `<div class="hb-menue" id="hb-menue">${zeilen.map(([k, name, stand, karte]) => { const html = karte(); if (!html) return ''; const auf = hb.menue === k;
    return auf ? `<div class="hb-m-karte" data-hb-karte="${k}">${html}<button class="hb-m-zu" data-a="hb-menue" data-m="${k}" aria-expanded="true" aria-label="${name} zuklappen">▴</button></div>` : `<button class="hb-m-zeile" data-a="hb-menue" data-m="${k}" aria-expanded="false"><span>${name}</span><small ${stand === 'gerade nicht' ? 'class="rot"' : ''}>${stand}</small><i aria-hidden="true">▾</i></button>`; }).join('')}${window.PASprache ? `<button class="hb-m-zeile" data-a="hb-sprache"><span>Spracherkennung</span><small>${esc(window.PASprache.beschreibung())}</small><i aria-hidden="true">▾</i></button>` : ''}<button class="hb-m-zeile" data-a="hb-neu"><span>Portemonnaie neu anfangen</span></button></div>`;
}
function hbAnsicht(){
  const b = H().blick(hb.l, pm.monat), hatWas = hb.l.echte.length || hb.l.buch.start;
  const stoert = hb.gl?.l?.an && hb.gl.l.fehler || hb.li?.l?.an && hb.li.l.fehler;
  const kopf = `<div class="pm-monat"><button class="hb-strich" data-a="pm-fach" data-f="konto" aria-expanded="${hb.tab === 'konto'}" aria-label="Einstellungen${stoert ? ', etwas braucht dich' : ''}" title="Einstellungen">${HB_STRICHE}<i aria-hidden="true">${hb.tab === 'konto' ? '▴' : '▾'}</i>${stoert ? '<u></u>' : ''}</button><button class="rund klein" data-a="pm-monat" data-n="-1" aria-label="Monat davor">‹</button><b>${monatName(pm.monat)}</b><button class="rund klein" data-a="pm-monat" data-n="1" aria-label="Nächster Monat">›</button></div>`;
  if (!hatWas && !hb.l.konten.length && !hb.ohneStart) return kopf + (hb.tab === 'konto' ? hbMenue() : hbStartKarte(false)) + hbMeldung();
  return kopf + (hb.tab === 'konto' ? hbMenue() : '') + `<div class="karte hb-oben"><div class="hb-zahlen"><span>Eingenommen<b id="hb-ein">${hbEuro(b.ein)}</b></span><span>Ausgegeben<b id="hb-aus">${hbEuro(b.aus)}</b></span><span>Übrig<b id="hb-uebrig">${hbEuro(b.uebrig)}</b></span></div>
    <div class="hb-staende">${b.staende.map(x => `<button data-a="hb-stand" data-wo="${esc(x.id)}" aria-expanded="${hb.form === 'stand:' + x.id}"><span>${esc(x.name)}</span> <b ${x.id === 'bar' ? 'id="pm-rest"' : `data-hb-konto="${esc(x.id)}"`}>${hbEuro(x.cent)}</b>${x.geschaetzt ? ' <span class="marke2 m-arbeit">geschätzt</span>' : x.bestaetigtAm ? ` <small>Auszug vom ${hbTagKurz(x.bestaetigtAm)}</small>` : ''}${x.vorgemerkt ? ` <small>davon vorgemerkt ${hbEuro(Math.abs(x.vorgemerkt))}</small>` : ''}</button>`).join('')}</div>
    ${b.rest.map(r => `<p class="hb-rest" data-hb-rest="${esc(r.wo)}">Nicht zugeordnet (${esc(r.name)}): ${hbVor(r.cent)}</p>`).join('')}${hb.form?.startsWith('stand:') ? hbStandForm(hb.form.slice(6), b) : ''}</div>
   <p class="hb-lauf" id="hb-lauf" role="status" ${hb.lauf ? '' : 'hidden'}>${hb.lauf ? esc(hb.lauf) + ' …' : ''}</p>${hbMeldung()}${!hb.l.buch.start ? hbStartKarte(true) : ''}${hbFrage()}${hbListeFrage()}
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
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" name="art" value="bar">Bar bezahlt</button>${hb.l.konten.map(k => `<button class="knopf pm-knopf" name="art" value="karte" data-wo="${esc(k.id)}">Mit Karte${viele ? `, ${esc(k.name)}` : ''}</button>`).join('')}${b.rueckgabe ? [{ id:'bar', name:'bar' }, ...hb.l.konten.map(k => ({ id:k.id, name:viele ? `auf ${k.name}` : 'auf das Konto' }))].map(k => `<button class="knopf pm-knopf" name="art" value="zurueck" data-wo="${esc(k.id)}">Geld zurück, ${esc(k.name)}</button>`).join('') : ''}<button class="knopf hell" name="art" value="nicht">Nicht zählen</button><button class="knopf hell" type="button" data-a="hb-ansehen" data-id="${esc(f.id.split('#')[0])}" data-seite="${f.seite > 1 ? f.seite : ''}">Bon ansehen</button></div></form>`;
}

/* ---------- Übersicht: Fächer, Regelmäßiges ---------- */
function hbUebersicht(b){
  const f = hbFaecher(), max = Math.max(1, ...f.map(x => Math.max(b.faecher[x.id]?.cent || 0, x.grenzeCent || 0)));
  return hbKlapp('wofuer', 'Wofür', hbEuro(b.aus), () => `<div id="hb-faecher">${f.map(x => { const d = b.faecher[x.id] || {cent:0, n:0}, v = b.vorgaenger[x.id]?.cent || 0, ueber = x.grenzeCent && d.cent > x.grenzeCent, auf = hb.fach === x.id;
    return `<div class="hb-fach ${auf ? 'auf' : ''} ${d.cent || x.grenzeCent ? '' : 'nix'}" data-fach="${esc(x.id)}"><button class="hb-griff" aria-label="${esc(x.name)} verschieben, auch mit den Pfeiltasten">⠿</button><button class="hb-zeile" data-a="hb-fach" data-id="${esc(x.id)}" aria-expanded="${auf}"><span><b>${esc(x.name)}</b>${x.grenzeCent ? `<small class="${ueber ? 'rot' : ''}">${ueber ? 'über der' : ''} Grenze ${hbEuro(x.grenzeCent)}</small>` : ''}</span><span class="hb-cent">${hbEuro(d.cent)}</span><span class="hb-balken"><i style="width:${(d.cent / max * 100).toFixed(1)}%"></i>${x.grenzeCent ? `<u style="left:${(x.grenzeCent / max * 100).toFixed(1)}%"></u>` : ''}</span></button>${auf ? hbFachAuf(x, d, v) : ''}</div>`; }).join('')}</div>
    ${hb.fachStift === 'neu' ? hbFachForm(null) : `<button class="knopf hell klein" data-a="hb-fach-stift" data-id="neu">${ic('plus')} Fach</button>`}`) + hbRegelmaessig(b);
}
function hbFachAuf(x, d, v){
  const l = hb.l.alle.filter(b => b.am.slice(0, 7) === pm.monat && b.cent < 0 && !b.umbuchung && H().fach(hb.l, b) === x.id).reverse();
  return `<div class="hb-innen"><p class="lesestand" style="margin:0 0 4px">${d.n === 1 ? '1 Buchung' : d.n + ' Buchungen'} · im Monat davor ${hbEuro(v)} <button class="rund klein geist" data-a="hb-fach-stift" data-id="${esc(x.id)}" aria-label="Fach ${esc(x.name)} ändern">${ic('stift')}</button></p>${hb.fachStift === x.id ? hbFachForm(x) : ''}${l.map(hbZeile).join('') || '<p class="leer" style="padding:8px">Noch nichts in diesem Monat.</p>'}</div>`;
}
const hbFachForm = x => `<form class="felder hb-klein" data-form="hb-fach" data-id="${x ? esc(x.id) : ''}"><div class="hb-zwei"><label>Name<input class="feld" name="n" maxlength="40" value="${x ? esc(x.name) : ''}" autocomplete="off"></label><label>Grenze im Monat (freiwillig)<input class="feld" name="g" inputmode="decimal" autocomplete="off" value="${x?.grenzeCent ? esc(hbZahl(x.grenzeCent)) : ''}"></label></div>
  ${x && x.id !== 'sonstiges' ? `<label>Zusammenlegen mit<select class="feld" name="z"><option value="">nicht zusammenlegen</option>${hbFaecher().filter(f => f.id !== x.id).map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></label>` : ''}
  <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">${x ? 'Speichern' : 'Fach anlegen'}</button><button class="knopf hell" type="button" data-a="hb-fach-stift" data-id="">Abbrechen</button></div></form>`;
function hbRegelmaessig(b){
  const l = hb.l.buch.regelmaessig.filter(r => H().regelLebt(r)), aus = l.filter(r => r.cent < 0).reduce((a, r) => a - H().jeMonat(r), 0), ein = l.filter(r => r.cent > 0).reduce((a, r) => a + H().jeMonat(r), 0), kommt = b.kommt.filter(k => l.some(r => r.id === k.regel));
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
  const heute = hb.l.heute, v = hb.bonLesung, konto = v?.zahlart === 'karte' ? (hb.l.konten.length > 1 ? '' : hb.l.konten[0]?.id) : 'bar';
  return `<form class="felder pm-form" data-form="posten">${hb.bon ? `<p class="lesestand" id="pm-bonzeile" style="margin:0">Bon: ${esc(hb.bon.name)}${v && v.cent ? ' · erkannt ' + hbEuro(v.cent) : ' · kein Betrag erkannt'}. Bitte prüfen. <button type="button" class="knopf hell klein" data-a="pm-bon-weg">Bon weg</button></p>` : ''}
    <div class="hb-zwei"><input class="feld" name="t" placeholder="Wo oder was?" aria-label="Wo oder was" value="${hb.bon ? esc(v?.laden || 'Einkauf') : ''}" autocomplete="off"><input class="feld" name="b" inputmode="decimal" placeholder="Betrag" aria-label="Betrag" autocomplete="off" value="${v?.cent ? esc(hbZahl(v.cent)) : ''}">
     <input class="feld" type="date" name="am" value="${v?.tag || (pm.monat === heute.slice(0, 7) ? heute : pm.monat + '-01')}" aria-label="Tag">${hbOrtWahl(konto ?? 'bar')}
     <select class="feld" name="fach" aria-label="Fach"><option value="">Fach von selbst</option>${hbFaecher().map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" name="art" value="aus" style="flex:1">− Ausgabe</button><button class="knopf pm-knopf" name="art" value="ein" style="flex:1">+ Einnahme</button><button class="knopf pm-knopf" name="art" value="ab" style="flex:1">Abgehoben</button></div></form>`;
}
function hbBuchungen(){
  const l = hb.l.alle.filter(b => b.am.slice(0, 7) === pm.monat).reverse();
  return `<div class="liste" id="pm-liste">${l.map(hbZeile).join('') || '<p class="leer">Noch nichts in diesem Monat.</p>'}</div>`;
}
const HB_STAND = {vorgemerkt:['m-arbeit', 'vorgemerkt'], bestaetigt:['m-ok', 'bestätigt'], geschaetzt:['m-arbeit', 'geschätzt']};
function hbZeile(b){
  const auf = hb.offen === b.id, m = HB_STAND[b.stand];
  return `<button class="zeile hb-buchung" data-a="hb-buchung" data-id="${esc(b.id)}" aria-expanded="${auf}"><span class="mitte"><strong>${esc(b.titel)}</strong><small>${tagText(b.am)} · ${esc(hbOrt(b.wo))} · ${b.umbuchung ? 'abgehoben, keine Ausgabe' : b.cent > 0 ? 'Einnahme' : esc(hbFachName(H().fach(hb.l, b)))}${b.wofuer ? ' · ' + esc(b.wofuer) : ''}</small>${m || b.bon ? `<span class="hb-marken">${m ? `<span class="marke2 ${m[0]}">${m[1]}</span>` : ''}${b.bon ? '<span class="marke2 m-grau">Bon</span>' : ''}</span>` : ''}</span><span class="${b.umbuchung ? '' : b.cent < 0 ? 'minus' : 'plus'} hb-cent">${hbVor(b.cent)}</span></button>${auf ? hbAuf(b) : ''}`;
}
function hbAuf(b){
  const auszug = !!b.auszug || (b.stand === 'bestaetigt' && !b.erzeugt);
  return `<form class="felder hb-innen" data-form="hb-buchung" data-id="${esc(b.id)}"><div class="hb-zwei"><label>Wo oder was?<input class="feld" name="t" value="${esc(b.titel)}" maxlength="200" autocomplete="off"></label>${auszug ? '' : `<label>Betrag<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${esc(hbZahl(Math.abs(b.cent)))}"></label><label>Tag<input class="feld" type="date" name="am" value="${esc(b.am)}"></label>`}
    ${b.cent < 0 && !b.umbuchung ? `<label>Fach${hbFachWahl(H().fach(hb.l, b))}</label>` : ''}${auszug || b.erzeugt || b.umbuchung ? '' : `<label>Bezahlt mit${hbOrtWahl(b.wo)}</label>`}</div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">Speichern</button>${b.bon ? `<button class="knopf hell" type="button" data-a="hb-ansehen" data-id="${esc(b.bon)}" data-seite="${b.seite || ''}">Bon ansehen</button>` : b.bonFern ? '<small class="lesestand" style="align-self:center;margin:0">Der Bon liegt auf dem anderen Gerät.</small>' : ''}${b.auszug ? `<button class="knopf hell" type="button" data-a="hb-ansehen" data-id="${esc(b.auszug)}">Auszug ansehen</button>` : ''}${b.erzeugt ? `<button class="knopf hell" type="button" data-a="hb-auslassen" data-r="${esc(b.regel)}">Diesmal nicht</button>` : `<button class="knopf hell" type="button" data-a="pm-weg" data-id="${esc(b.id)}">Herausnehmen</button>`}</div></form>${hbArtikelListe(b)}`;
}
/* ---------- Was habe ich gekauft ---------- */
const hbMenge = x => x.e === 'g' && x.m && x.a === 1 ? `${String(x.m).replace('.', ',')} g` : x.a === 1 ? '' : `${String(x.a).replace('.', ',')} ×`;
function hbArtikelListe(b){
  if (b.cent >= 0 || b.umbuchung || b.erzeugt || (!b.bon && !b.bonFern && !b.artikel?.length)) return ''; const l = b.artikel || [], rest = H().artikelRest(l, b.cent), form = (x, nr) => `<form class="felder hb-klein" data-form="hb-artikel" data-id="${esc(b.id)}" data-nr="${nr}"><div class="hb-drei"><label>Was?<input class="feld" name="n" maxlength="80" autocomplete="off" value="${esc(x?.n || '')}"></label><label>Anzahl<input class="feld" name="a" inputmode="decimal" autocomplete="off" value="${x ? String(x.a).replace('.', ',') : 1}"></label><label>Zusammen<input class="feld" name="b" inputmode="decimal" autocomplete="off" value="${x ? esc(hbZahl(x.c)) : rest > 0 ? esc(hbZahl(rest)) : ''}"></label></div>
    <div class="reihe" style="margin:0"><button class="knopf pm-knopf" type="submit" style="flex:1">Speichern</button>${x ? `<button class="knopf hell" type="button" data-a="hb-artikel-weg" data-id="${esc(b.id)}" data-nr="${nr}">Weg</button>` : ''}<button class="knopf hell" type="button" data-a="hb-artikel" data-k="">Abbrechen</button></div></form>`;
  return `<div class="hb-innen hb-artikel"><b>Gekauft</b>${l.map((x, nr) => { const k = `${b.id}:${nr}`; return `<button class="hb-posten ${x.x ? 'neben' : ''}" data-a="hb-artikel" data-k="${esc(k)}" aria-expanded="${hb.artikel === k}"><span>${hbMenge(x) ? `<small>${hbMenge(x)}</small> ` : ''}${esc(x.n)}${EL()?.getroffen(b.id, x.n) ? ' <small data-hb-auf-liste>✓ Liste</small>' : ''}</span><span class="hb-cent">${hbEuro(x.c)}</span></button>${hb.artikel === k ? form(x, nr) : ''}`; }).join('')}
    ${l.length && rest ? `<p class="hb-rest" data-hb-offen>${rest > 0 ? 'Nicht gelesen' : 'Zu viel gelesen'}: ${hbEuro(Math.abs(rest))}</p>` : ''}${hb.artikel === b.id + ':neu' ? form(null, 'neu') : `<button class="knopf hell klein" data-a="hb-artikel" data-k="${esc(b.id)}:neu">${ic('plus')} Artikel</button>`}</div>`;
}
function hbWarenListe(){
  const w = H().waren(hb.l, hb.such.trim() ? null : pm.monat), wort = hb.such.toLocaleLowerCase('de').trim(), l = w.waren.filter(x => !wort || wort.split(/\s+/).every(t => x.name.toLocaleLowerCase('de').includes(t))).sort((a, b) => hb.sort === 'name' ? a.name.localeCompare(b.name, 'de') : b.c - a.c || a.name.localeCompare(b.name, 'de'));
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
const hbBonReihe = () => `<div class="reihe hb-bonreihe"><label class="knopf pm-knopf" for="pm-bon">${ic('kamera')} ${hb.liest ? 'Bon wird gelesen …' : 'Bon fotografieren'}</label><button class="knopf pm-knopf" data-a="hb-eintragen" aria-expanded="${hb.eintragen}">${ic('plus')} Eintragen</button><label class="hb-datei" for="pm-bon-datei" title="Bon als Datei wählen" aria-label="Bon als Datei wählen">${ic('datei')}</label></div>${hb.eintragen || (hb.bon && !hb.liest) ? hbPostenForm() : ''}`;
const hbEinkaeufe = () => { const w = H().waren(hb.l, pm.monat).waren; return hbListeZeile() + hbKlapp('waren', w.length ? hbZahlWort(w.length, 'Artikel', 'Artikel') : 'Artikel', w.length ? hbEuro(w.reduce((a, x) => a + x.c, 0)) : '', () => `<div class="reihe hb-such"><input class="feld" id="hb-suche" type="search" placeholder="Was suchst du?" aria-label="In allen Einkäufen suchen" value="${esc(hb.such)}" autocomplete="off"><button class="chip" data-a="hb-sort" aria-label="Reihenfolge ändern">${hb.sort === 'name' ? 'A bis Z' : 'Nach Betrag'}</button></div>
  <div class="liste" id="hb-waren">${hbWarenListe()}</div><button class="knopf hell klein" style="margin-top:12px" data-a="hb-waren-tabelle">Liste als Tabelle</button>`); };
const hbWeg = () => `<div class="karte" style="margin-top:12px"><b>Weg nach außen</b>${infoI('Der Monat geht als Datei an BookLedgerPro.', 'weg')}${pm.gegeben[pm.monat] ? ` <span class="marke2 m-ok">${MONATE[+pm.monat.slice(5, 7) - 1]} übergeben</span>` : ''}
  <div class="reihe" style="margin:0"><button class="knopf pm-knopf" style="flex:2" data-a="an-bookledger">${ic('hinaus')} An BookLedgerPro geben</button><button class="knopf pm-knopf" style="flex:1" data-a="pm-tabelle">Als Tabelle</button></div></div>`;

/* ---------- Tun ---------- */
const hbFormZu = f => { f.dataset.fertig = '1'; hb.form = null; };
const hbImmer = (laden, fach) => H().schluessel(laden) ? [{ wort:'Ja, immer', tun:() => hbTun(() => H().lernen(laden, fach), `Gemerkt: „${laden}“ kommt künftig in „${hbFachName(fach)}“.`) }] : [];
Object.assign(A, {
  'hb-menue': e => { hbGleichMerken(); hb.menue = hb.menue === e.dataset.m ? null : e.dataset.m; stadtNeu(); document.querySelector(`[data-hb-karte="${hb.menue}"]`)?.scrollIntoView({block:'nearest'}); },
  'hb-klapp': e => { const k = e.dataset.k; hb.zu = hb.zu.includes(k) ? hb.zu.filter(x => x !== k) : [...hb.zu, k]; try { localStorage.setItem('fa_hb_zu', JSON.stringify(hb.zu)); } catch { /* nur gemerkt, wenn möglich */ } stadtNeu(); },
  'hb-sprich': e => {
    if (hbMik.an && window.PASprache?.hoert()) { window.PASprache.stopp(); return; } if (hbMik.an) return hbSprichEnde(true);   /* Whisper: der zweite Tipp beendet nur das Zuhören, der Text kommt gleich */
    window.PASprache?.anker(e); const f = hbSprichFeld(); if (!f) return; hbMik.vor = f.value.trim(); f.blur();
    hbMik.sitzung ||= T().diktat.sitzung({
      text: t => { const x = hbSprichFeld(); if (!hbMik.an || !t) return; if (!x) return hbSprichEnde(false); x.value = hbMik.vor && !t.startsWith(hbMik.vor) ? `${hbMik.vor}, ${t}` : t; clearTimeout(hbMik.uhr); hbMik.uhr = setTimeout(() => hbSprichEnde(true), HB_RUHE); },
      zustand: an => { if (!an && hbMik.an && !hbMik.startet && !hbMik.sitzung.active) { if (hbSprichFeld()?.value.trim()) hbSprichEnde(true); else { hbMik.an = false; hbMikZeig(); } } },
      hinweis: (t, fehler) => { if (t && (fehler || /bitte tippen/.test(t))) { hbSprichEnde(false); toast(t); } } });
    hbMik.an = true; hbMik.startet = true; hbMikZeig(); try { hbMik.sitzung.start('', false); } finally { hbMik.startet = false; }
  },
  'hb-sprache': () => { A.sprache(); const o = $('fensterort').querySelector('.fenster'); if (o) o.insertAdjacentHTML('afterbegin', `<button class="einst-zur" data-a="hb-sprache-zu">${ic('zurueck')} Portemonnaie</button>`); },
  'hb-sprache-zu': () => { hb.menue = null; s.offen = 'geld'; hb.tab = 'konto'; fStadt('geld'); },
  'hb-eintragen': () => { tippFertig($('fensterort')); hb.eintragen = !hb.eintragen; stadtNeu(); if (hb.eintragen) $('fensterort').querySelector('[data-form=posten] [name=t]')?.focus({preventScroll:true}); },
  'hb-liste-dazu': () => { hbListeNeu({ schritt:'zahl' }); $('fensterort').querySelector('[data-form=hb-liste-zahl] .feld')?.focus(); }, 'hb-liste-zu': () => { EL().abbrechen(); hb.liAntwort?.(false); hbListeNeu({ schritt:null }); },
  'hb-liste-ja': () => hb.liAntwort?.(true), 'hb-liste-nein': () => hb.liAntwort?.(false), 'hb-liste-jetzt': () => hbListe(), 'hb-liste-auf': () => hbListeNeu({ auf:hb.li.auf === false }),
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
  'hb-gleich-dazu': () => { hbGleichNeu({ schritt:'dazu', voll:!!(hb.l.echte.length || hb.l.buch.start) }); $('fensterort').querySelector('[data-form=hb-gleich-dazu] .feld')?.focus({preventScroll:true}); },
  'hb-gleich-ziffern': () => { hbGleichMerken(); hbGleichNeu({ schritt:'zahl' }); $('fensterort').querySelector('[data-form=hb-gleich-zahl] [name=z]')?.focus({preventScroll:true}); },
  'hb-gleich-vorschlag': () => { const f = document.querySelector('#hb-gleich form'); if (!f) return; f.k.value = G().codeVorschlag(); hbGleichMerken(); toast('Bitte aufschreiben: damit verbindest du deine anderen Geräte.'); }, 'hb-gleich-eigen': () => hbGleichNeu({ schritt:'eigen', k:'' }), 'hb-gleich-einladen': () => hbGleichEinladen(),
  'hb-gleich-zu': () => { hb.glAntwort?.(false); hbGleichAb(); }, 'hb-gleich-ja': () => hb.glAntwort?.(true), 'hb-gleich-nein': () => { hb.glAntwort?.(false); hbGleichNeu({ schritt:null }); toast('Nicht verbunden. Bitte noch einmal von vorn.'); },
  'hb-gleich-laden': () => hbGleichNeu({ schritt:hb.gl.l?.tuer ? 'mehr' : 'eigen', k:'' }), 'hb-gleich-ende': () => hbGleichNeu({ schritt:'ende' }),
  'hb-gleich-jetzt': async () => { const l = await G().jetzt(); hbGleichNeu({ l }); toast(l.fehler ? l.fehler : 'Abgeglichen.'); },
  'hb-gleich-weg': async e => { try { await G().beenden(!!e.dataset.alle); hbGleichNeu({ schritt:null, l:await G().lage() }); toast('Abgleich beendet. Deine Buchungen sind alle noch da.'); } catch (err) { toast(fehlerText(err)); } },
  'hb-sort': () => { hb.sort = hb.sort === 'name' ? 'betrag' : 'name'; stadtNeu(); },
  'hb-zum-kauf': e => { pm.monat = e.dataset.am.slice(0, 7); hb.tab = 'buchungen'; hb.offen = e.dataset.id; stadtNeu(); $('fensterort').querySelector(`.hb-buchung[data-id="${CSS.escape(e.dataset.id)}"]`)?.scrollIntoView({block:'center'}); },
  'hb-waren-tabelle': () => geben(new Blob(['\ufeff' + H().warenCsv(hb.l, pm.monat)], {type:'text/csv'}), `einkaeufe-${pm.monat}.csv`).catch(err => toast(fehlerText(err))),
  'hb-doppelt': e => { const f = hb.fragen[0]; if (!f) return; hb.fragen.shift(); hbTun(() => H().zusammen(f.id, f.andere, !!e.dataset.ja), e.dataset.ja ? 'Nur einmal gezählt.' : 'Es bleiben zwei Buchungen.'); },
  'hb-auslassen': e => { const r = e.dataset.r; hb.offen = null; hbTun(() => H().regelAuslassen(r), 'Diesmal ausgelassen.', [{ wort:'Rückgängig', tun:() => hbTun(() => H().regelAuslassen(r, false), 'Wieder da.') }]); },
  'hb-regel-weg': e => { const f = e.closest('form'); if (f) hbFormZu(f); hbTun(() => H().regelBeenden(e.dataset.id), 'Beendet. Was schon gerechnet ist, bleibt.'); },
  'hb-neu': async () => { const mit = !!(hbBank() && hb.bank?.paket); if (!confirm(`Portemonnaie leeren und neu anfangen?\n\nBuchungen, Konten und Regelmäßiges verschwinden. Bons und Kontoauszüge bleiben in der Akte, deine Fächer und alles Gelernte bleiben auch.${mit ? ' Das Lesen der Bank-Mitteilungen wird ausgeschaltet.' : ''}${hb.gl?.l?.an ? ' Das gilt auch für die anderen Geräte, mit denen abgeglichen wird.' : ''}`)) return;
    if (mit && !await hbBankAus()) { await hbBankNeu(); return toast('Das Lesen der Bank-Mitteilungen ließ sich nicht ausschalten. Es wurde nichts geleert.'); } if (mit) hb.bank = await hbBank().stand().catch(() => null);
    hb.fragen = []; hb.ohneStart = false; hb.form = null; hb.offen = null; hb.fach = null; pm.konto = ''; hbZusammen(); hbTun(() => H().neuAnfangen(), 'Das Portemonnaie ist leer.', z => [{ wort:'Rückgängig', tun:() => hbTun(() => H().neuAnfangenZurueck(z), 'Alles wieder da.') }]); },
});
document.addEventListener('submit', ev => { const f = ev.target, art = ev.submitter?.value, form = f.dataset?.form || ''; if (form !== 'posten' && !form.startsWith('hb-')) return;
  const betrag = (e, leer) => { const t = e.value.trim(); if (!t && leer) return null; const c = H().cent(t); if (c === null) { toast('Bitte einen Betrag eintragen, zum Beispiel 12,50.'); e.focus(); return undefined; } return c; };
  if (form === 'hb-liste-neu') { const t = f.t.value.trim(); if (!t) return f.t.focus(); if (hb.li.schreibt) return; hb.li.schreibt = true; f.t.value = '';
    EL().dazu(t).then(async r => { const l = await EL().lage(); hb.li = { ...hb.li, l, schreibt:false }; hb.meldung = r.schon ? { text:`„${r.schon}“ steht schon auf der Liste.`, knoepfe:[] } : { text:`Auf der Einkaufsliste: ${t}.${l.fehler ? ' Geht hinaus, sobald das Netz da ist.' : ''}`, knoepfe:[{ wort:'Rückgängig', tun:async () => { try { hbListeNeu({ l:await EL().dazuZurueck(r.id) }, true); } catch (e) { toast(fehlerText(e)); } } }] };
      stadtNeu(); $('fensterort').querySelector('[data-form=hb-liste-neu] .feld')?.focus({preventScroll:true}); }, e => { hb.li.schreibt = false; f.t.value = f.t.value || t; toast(fehlerText(e)); }); return; }
  if (form === 'hb-liste-zahl') { const z = f.z.value.trim(); if (!/^\d{4}$/.test(z)) { f.z.focus(); return toast('Bitte die vier Ziffern aus Mein Rezeptbuch eingeben.'); } f.dataset.fertig = '1'; hbListeNeu({ schritt:'warten' });
    H().lesen().then(l => EL().verbinden(z, 'Portemonnaie', zahl => new Promise(ja => { hb.liAntwort = ok => { hb.liAntwort = null; hbListeNeu({ schritt:ok ? 'warten' : null }); ja(ok); }; hbListeNeu({ schritt:'pruefen', zahl }); }), l)).then(l => { hbListeNeu({ schritt:null, fragen:[], ...(l ? { l } : {}) }); }, e => { hbListeNeu({ schritt:null }); toast(fehlerText(e)); }); return; }
  if (['hb-gleich-code', 'hb-gleich-dazu', 'hb-gleich-eigen'].includes(form)) { hbGleichMerken(); const server = hbServer(f), c = f.c?.value, n = f.n?.value, eigen = { person:f.p.value, code:f.k.value };
    if (form === 'hb-gleich-code' && !G().zugangLesen(c)) { f.c.focus(); return toast('Bitte die ganze Einladung einfügen. Der Zugangscode darin hat zwölf Zeichen, zum Beispiel 7K4M-P2QX-9TRB.'); } if (server === null) { f.s.focus(); return toast('Bitte die Adresse deines Servers eingeben. Sie beginnt mit https://'); }
    if (!eigen.person.trim()) { f.p.focus(); return toast('Bitte deinen Namen eingeben.'); } if (!G().eigenerCode(eigen.code)) { f.k.focus(); return toast(form === 'hb-gleich-dazu' ? 'Dein Code hat mindestens zehn Zeichen. Er steht so auf deinem ersten Gerät.' : 'Dein Code braucht mindestens zehn Zeichen, keine einfache Reihe. „Vorschlag“ hilft.'); }
    const zurueck = form.slice(10), voll = hb.gl.voll; f.dataset.fertig = '1'; hbGleichNeu({ schritt:'warten', text:zurueck === 'dazu' ? 'Wird verbunden …' : 'Wird eingerichtet …' });
    (zurueck === 'code' ? G().beginnen(c, n, eigen, server) : zurueck === 'dazu' ? hbVerbinden(eigen, n, !!voll, server) : G().codeSetzen(eigen)).then(l => { hb.gl = { l, schritt:zurueck === 'dazu' ? null : 'mehr' }; if (zurueck !== 'dazu') return hbGleichNeu(); hbGleichNeu(); return pmLaden(false).then(() => { hb.ohneStart = false; stadtNeu(); toast(l.fehler ? l.fehler : 'Verbunden. Beide Geräte zeigen jetzt dasselbe.'); }); }, e => { hbGleichNeu({ schritt:zurueck }); toast(fehlerText(e)); }); return; }
  if (form === 'hb-gleich-zahl') { const z = f.z.value.trim(), n = f.n.value; if (!/^\d{4}$/.test(z)) { f.z.focus(); return toast('Bitte die vier Ziffern vom anderen Gerät eingeben.'); } hbGleichMerken(); const server = hbServer(f); if (server === null) { f.s.focus(); return toast('Bitte die Adresse deines Servers eingeben. Sie beginnt mit https://'); } const voll = hb.gl.voll; f.dataset.fertig = '1'; hbGleichNeu({ schritt:'warten', text:'Warte auf das andere Gerät …' });
    G().beitreten(z, n, hbGleichFrage, !!voll, server).then(async l => { hbGleichNeu({ schritt:null, ...(l ? { l } : {}) }); if (l) { await pmLaden(false); hb.ohneStart = false; stadtNeu(); toast(l.fehler ? l.fehler : 'Verbunden. Beide Geräte zeigen jetzt dasselbe.'); } }, hbGleichAb); return; }
  if (form === 'hb-start') { const b = betrag(f.bar, true); if (b === undefined) return; const k = []; for (const e of f.querySelectorAll('[name=konto]')) { const c = betrag(e, true); if (c === undefined) return; if (c !== null) k.push({ id:e.dataset.konto || null, cent:c }); } if (b === null && !k.length) return toast('Bitte mindestens einen Betrag eintragen, ungefähr reicht.');
    const g = f.g.checked; hbFormZu(f); return hbTun(() => H().start({ barCent:b, konten:k, geschaetzt:g }), 'Los geht’s. Ab jetzt wird gezählt.'); }
  if (form === 'hb-stand') { const c = betrag(f.b); if (c === undefined) return; const wo = f.dataset.wo, g = f.g.checked, alt = H().blick(hb.l, hb.l.heute.slice(0, 7)), vor = alt.staende.find(x => x.id === wo), erster = !vor?.hatStart, u = c - (vor?.cent || 0); hbFormZu(f);
    return hbTun(() => H().standSetzen(wo, c, g), erster || !u ? 'Stand übernommen.' : `Stand übernommen. ${hbEuro(Math.abs(u))} stehen als „nicht zugeordnet“ da, bis du sie nachträgst.`); }
  if (form === 'hb-bon') { const id = f.dataset.id, q = hb.fragen.find(x => x.id === id); if (!q) return;
    if (art === 'nicht') { f.dataset.fertig = '1'; hb.fragen = hb.fragen.filter(x => x !== q); return hbTun(() => H().bonNicht(id), 'Der Bon liegt nur in der Akte.', [{ wort:'Doch zählen', tun:() => { hb.fragen.unshift(q); hbTun(() => H().bonNicht(id, false), null); } }]); }
    const c = betrag(f.b); if (c === undefined) return; if (!c) return toast('Bitte einen Betrag eintragen.'); f.dataset.fertig = '1'; hb.fragen = hb.fragen.filter(x => x !== q);
    const wo = ev.submitter?.dataset.wo || 'bar', cent = art === 'zurueck' ? Math.abs(c) : -Math.abs(c);
    return hbTun(() => H().bonZaehlen(id, { cent, wo, titel:q.titel, am:f.am.value }), r => r.angehaengt ? 'Der Bon hängt jetzt an der Buchung, die schon da war.' : `Gezählt: ${hbEuro(Math.abs(cent))}.`, r => r.angehaengt ? [] : [hbRueck([r.id])]); }
  if (form === 'hb-fach') { const g = betrag(f.g, true); if (g === undefined) return; const id = f.dataset.id || undefined, n = f.n.value, z = f.z?.value || undefined; if (!n.trim()) return toast('Bitte einen Namen eintragen.');
    return hbTun(async () => { const r = await H().fachSpeichern({ id, name:n, grenzeCent:g === null ? null : Math.abs(g), ziel:z }); f.dataset.fertig = '1'; hb.fachStift = null; if (z) hb.fach = z; return r; }, z ? `Zusammengelegt mit „${hbFachName(z)}“.` : 'Fach gespeichert.'); }
  if (form === 'hb-ware') { const alt = f.dataset.name, neu = f.n.value.trim(); if (neu === alt) return; f.dataset.fertig = '1'; hb.ware = neu ? H().artikelSchluessel(neu) : null; return hbTun(() => H().wareNennen(alt, neu), neu ? `„${alt}“ heißt jetzt „${neu}“, auch auf späteren Bons.` : 'Heißt wieder wie auf dem Bon.', neu ? [{ wort:'Rückgängig', tun:() => hbTun(() => H().wareNennen(alt, ''), 'Heißt wieder wie auf dem Bon.') }] : []); }
  if (form === 'hb-artikel') { const c = betrag(f.b); if (c === undefined) return; const n = f.n.value.trim(), a = Number(f.a.value.replace(',', '.')); if (!n) return toast('Bitte eintragen, was es war.'); if (!(a > 0)) return toast('Bitte eine Anzahl eintragen.'); const b = hb.l.echte.find(x => x.id === f.dataset.id); if (!b) return;
    const l = [...(b.artikel || [])], alt = f.dataset.nr === 'neu' ? null : l[+f.dataset.nr], x = { ...(alt || {}), n, a, c }; if (alt) l[+f.dataset.nr] = x; else l.push(x); f.dataset.fertig = '1'; hb.artikel = null;
    return hbTun(() => H().artikelSetzen(b.id, l), 'Gespeichert.', alt && H().artikelSchluessel(alt.n) !== H().artikelSchluessel(n) ? [{ wort:'Immer so nennen', tun:() => hbTun(() => H().wareNennen(alt.n, n), `„${alt.n}“ heißt künftig „${n}“.`) }] : []); }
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
    const e = { wo, cent:(art === 'ein' ? 1 : -1) * Math.abs(c), titel:f.t.value.trim() || (art === 'ein' ? 'Einnahme' : hb.bon ? 'Einkauf' : 'Ausgabe'), am, fach:f.fach.value || undefined, stand:wo === 'bar' ? '' : 'vorgemerkt', bon:hb.bon, bonText:hb.bonText }, mitBon = !!hb.bon;
    return hbTun(async () => { const r = await H().eintragen(e); f.dataset.fertig = '1'; hbBonWeg(); hb.eintragen = false; pm.monat = am.slice(0, 7); if (mitBon) echtLaden(); return r; }, `${art === 'ein' ? 'Eingetragen' : 'Abgezogen'}: ${hbEuro(Math.abs(c))}.${mitBon ? ' Der Bon liegt in der Akte.' : ''}`, r => [hbRueck([r.id]), ...hbSchonDrin(r.id, wo, am, e.cent)]); }
});
/* Stand eben nachgetragen und jetzt fällt ein, wofür das Geld war: dieselbe Buchung nicht noch einmal abziehen. */
const hbSchonDrin = (id, wo, am, cent) => { const r = H().blick(hb.l, am.slice(0, 7)).rest.find(x => x.wo === wo && x.am === am && Math.sign(x.cent) === Math.sign(cent) && Math.abs(cent) <= Math.abs(x.cent));
  return r ? [{ wort:'War im Stand schon drin', tun:() => hbTun(() => H().schonImStand(id), 'Zugeordnet. Der Stand bleibt, wie er war.') }] : []; };
const hbBonWeg = () => { hb.bon = null; hb.bonText = ''; hb.bonLesung = null; };
/* Bon aus dem Portemonnaie: ist alles klar, wird sofort gezählt (Klaus: „schon beim Einscannen“). Sonst steht das Gelesene zum Prüfen im Formular. */
document.addEventListener('input', ev => { if (ev.target.id === 'hb-bank-suche') { hb.bankSuche = ev.target.value; const o = document.querySelector('#hb-bank .hb-apps'), t = document.createElement('div'); t.innerHTML = hbBankKarte(); if (o) o.replaceWith(t.querySelector('.hb-apps')); return; } if (ev.target.id !== 'hb-suche') return; hb.such = ev.target.value; hb.ware = null; const e = document.querySelector('#hb-waren'); if (e) e.innerHTML = hbWarenListe(); });
document.addEventListener('change', async ev => { const t = ev.target;
  if (t.name === 't' && t.closest?.('[data-form=hb-regel]')) { const m = t.closest('form').querySelector('.hb-nur-selten'); if (m) m.hidden = t.value === '1'; return; }
  if ((t.id !== 'pm-bon' && t.id !== 'pm-bon-datei') || !t.files[0]) return;
  const alle = [...t.files], datei = alle[0]; if (alle.length > 1) { t.value = ''; return hbBonDateien(alle); } t.value = ''; /* dieselbe Datei darf noch einmal gewählt werden */ hb.bon = datei; hb.bonText = ''; hb.bonLesung = null; hb.liest = true; hb.meldung = null; stadtNeu();
  let r = null; try { r = await H().bonLesen(datei); } catch { /* dann von Hand */ } hb.liest = false; if (hb.bon !== datei) return; if (r?.stapel) return hbBonDateien([datei], r); hb.bonText = r?.text || ''; hb.bonLesung = r?.bon || null;
  const b = r?.bon, konto = hb.l?.konten.length === 1 ? hb.l.konten[0].id : null, schon = b && hb.l.echte.some(x => x.bon && Math.abs(x.cent) === b.cent && x.am === b.tag);
  if (!b || !H().bonKlar(b) || schon || (b.zahlart === 'karte' && !konto)) { if (schon) hb.meldung = { text:'Diesen Betrag gab es an dem Tag schon einmal. Ist es ein neuer Bon?', knoepfe:[] }; return stadtNeu(); }
  hbTun(async () => { const d = await H().bonAblegen(datei, r.text, b); const x = await H().bonZaehlen(d, { cent:-b.cent, wo:b.zahlart === 'bar' ? 'bar' : konto, titel:b.laden || 'Einkauf', am:b.tag, artikel:r.artikel }); hbBonWeg(); pm.monat = b.tag.slice(0, 7); echtLaden(); return x; },
    x => x.angehaengt ? `Bon erkannt: ${hbEuro(b.cent)}. Er hängt an der Buchung, die schon da war.` : `Bon gezählt: ${b.laden || 'Einkauf'}, ${hbEuro(b.cent)}, ${b.zahlart === 'bar' ? 'bar' : 'mit Karte'}.`, x => x.angehaengt ? [] : [hbRueck([x.id])]);
});
/* Fächer verschieben: am Griff ziehen oder mit den Pfeiltasten. Gespeichert wird beim Loslassen. */
(() => { let z = null; const reihe = () => [...document.querySelectorAll('#hb-faecher .hb-fach')].map(e => e.dataset.fach), merken = () => H().faecherReihe(reihe()).then(() => hbLaden()).then(stadtNeu).catch(e => toast(fehlerText(e)));
  document.addEventListener('pointerdown', ev => { const g = ev.target.closest?.('.hb-griff'); if (!g || ev.button > 0) return; z = { el:g.closest('.hb-fach'), alt:reihe().join() }; z.el.classList.add('zieht'); ev.preventDefault(); });
  document.addEventListener('pointermove', ev => { if (!z) return; const o = [...document.querySelectorAll('#hb-faecher .hb-fach')].find(e => e !== z.el && (r => ev.clientY > r.top && ev.clientY < r.bottom)(e.getBoundingClientRect())); if (!o) return; const r = o.getBoundingClientRect(); o.parentNode.insertBefore(z.el, ev.clientY < r.top + r.height / 2 ? o : o.nextSibling); });
  const los = () => { if (!z) return; const { el, alt } = z; z = null; el.classList.remove('zieht'); if (reihe().join() !== alt) merken(); };
  document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
  document.addEventListener('keydown', ev => { const g = ev.target.closest?.('.hb-griff'); if (!g || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return; ev.preventDefault(); const e = g.closest('.hb-fach'), n = ev.key === 'ArrowUp' ? e.previousElementSibling : e.nextElementSibling; if (!n) return; ev.key === 'ArrowUp' ? n.before(e) : n.after(e); const id = e.dataset.fach; merken().then(() => document.querySelector(`.hb-fach[data-fach="${CSS.escape(id)}"] .hb-griff`)?.focus()); });
})();
hbGleichen(false);
if (echt.liste) void hbBons(); /* die Akte war schneller geladen als dieses Skript */

return { A, hb, pm, stadtNeu, hbBons, hbGleichen, /** Alles zuklappen, Mikrofon aus */ zusammen: hbZusammen, oeffnen(){ hbZusammen(); pm.liste = null; hb.meldung = null; hb.form = null; hb.offen = null; stadtNeu(); } };
}
