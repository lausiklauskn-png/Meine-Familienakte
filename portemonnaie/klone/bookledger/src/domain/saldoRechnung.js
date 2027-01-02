// src/domain/saldoRechnung.js — Gegenrechnung für Kontoauszüge aus Text (HS-WPP/Klaus 28.12.2026). Rein, kein DOM.
//
// Klaus: „Wenn oben das erste Mal ein Minus steht, minus 2000 € und ich bekomme nur plus 500 €, dann muss ich immer noch Minus haben.“
// Alter Stand + Umsätze = neuer Stand. Fehlt ein Vorzeichen, sagt die Rechnung, welche Lesart aufgeht. Gehen mehrere auf, wird nicht gewählt,
// sondern gefragt. Diese Datei rechnet nur; was hergeleitet ist, kennzeichnet auszugText.js, bestätigt wird in der Oberfläche.
//
// Zeile  = { _optionen: [{ cent, r: 'einnahme'|'ausgabe', kosten } | { frei: true, r, kosten, roh }] }   die erste Option ist die gelesene
// Stand  = { nach: Anzahl der Umsätze davor, opts: [{ v: Cent mit Vorzeichen, kosten }] }                 zwei opts = Vorzeichen fehlt im Text

const RAUM_MAX = 300000, RAUM_ABSCHNITT = 20000, ABWEICHUNG = 1000, FRAGE_ABSTAND = 2;

/**
 * Passt ein errechneter Betrag zu den gelesenen Ziffern? Überzählige gelesene Ziffern (Kennzeichen, Leerraum als Ziffer) kosten 0,5, eine falsch
 * gelesene 1, eine fehlende 1. Erlaubt höchstens 1,5 (2, wenn die erste Ziffer stimmt).
 */
export function passtZuZiffern(cent, roh) {
  const a = String(cent), b = String(roh).replace(/[^\d]/g, '');
  if (!b) return false;
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) d[i][0] = i;
  for (let j = 1; j <= n; j++) d[0][j] = j * 0.5;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 0.5, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n] <= (a[0] === b[0] ? 2 : 1.5) ? d[m][n] : false;
}

/**
 * Alle Lesarten der Zeilen, die eines der Ziele treffen.
 * @param {Array} zeilen
 * @param {{netto?: Array<{ziel:number, kosten:number}>, ausgabe?:number|null, einnahme?:number|null}} soll  mehrere netto = mehrere Lesarten der Kontostände
 * @returns {Array<{w:Array, kosten:number, z:object|null}>|null}  null = zu viele Möglichkeiten
 */
export function lesartenDieAufgehen(zeilen, soll, raumMax = RAUM_MAX) {
  const ziele = soll.netto && soll.netto.length ? soll.netto : [null], { ausgabe = null, einnahme = null } = soll;
  const wackel = [], wahl = zeilen.map((u) => u._optionen[0]);
  let ein0 = 0, aus0 = 0, raum = 1;
  zeilen.forEach((u, k) => {
    if (u._optionen.length > 1 || u._optionen.some((o) => o.frei)) { wackel.push(k); raum *= u._optionen.length; }
    else if (wahl[k].r === 'einnahme') ein0 += wahl[k].cent; else aus0 += wahl[k].cent;
  });
  if (raum > raumMax) return null;
  const frei = Math.max(1, (ausgabe != null) + (einnahme != null)), aus = [];
  const geht = (e, a, z) => (!z || e - a === z.ziel) && (ausgabe == null || a === ausgabe) && (einnahme == null || e === einnahme);
  const blatt = (kosten, e, a, freie) => {
    for (const z of ziele) {
      if (!freie.length) { if (geht(e, a, z)) aus.push({ w: wahl.slice(), kosten: kosten + (z ? z.kosten : 0), z }); continue; }
      // Freie Beträge aus der Rechnung bestimmen (je Richtung einer, sonst über den Kontostand)
      const w = wahl.slice(); let e2 = e, a2 = a, zusatz = 0, gut = true, offen = freie.slice();
      while (offen.length && gut) {
        const k = offen[0], r = w[k].r, summe = r === 'einnahme' ? einnahme : ausgabe;
        if (summe != null ? offen.filter((x) => w[x].r === r).length !== 1 : !z || offen.length !== 1) { gut = false; break; }
        const c = summe != null ? summe - (r === 'einnahme' ? e2 : a2) : (z.ziel - (e2 - a2)) * (r === 'einnahme' ? 1 : -1);
        const nah = c > 0 ? passtZuZiffern(c, w[k].roh) : false;
        if (nah === false) { gut = false; break; }
        zusatz += nah; w[k] = { ...w[k], cent: c, frei: false, errechnet: true };
        if (r === 'einnahme') e2 += c; else a2 += c;
        offen = offen.slice(1);
      }
      if (gut && geht(e2, a2, z)) aus.push({ w, kosten: kosten + zusatz + (z ? z.kosten : 0), z });
    }
  };
  const rek = (j, kosten, e, a, freie) => {
    if (j === wackel.length) { blatt(kosten, e, a, freie); return; }
    const k = wackel[j];
    for (const o of zeilen[k]._optionen) {
      if (o.frei && freie.length >= frei) continue;
      wahl[k] = o;
      if (o.frei) rek(j + 1, kosten + o.kosten, e, a, [...freie, k]);
      else rek(j + 1, kosten + o.kosten, e + (o.r === 'einnahme' ? o.cent : 0), a + (o.r === 'einnahme' ? 0 : o.cent), freie);
    }
  };
  rek(0, 0, ein0, aus0, []);
  return aus.sort((x, y) => x.kosten - y.kosten);
}

const anders = (a, b) => a.w.some((o, k) => o.cent !== b.w[k].cent || o.r !== b.w[k].r);

/** Zwischenstände, an denen eine Lesart nicht vorbeikommt. */
function verfehlt(start, w, mitte) {
  const lauf = [start]; for (const o of w) lauf.push(lauf[lauf.length - 1] + (o.r === 'einnahme' ? o.cent : -o.cent));
  return mitte.filter((p) => !p.opts.some((o) => o.v === lauf[p.nach]));
}

/** Paare (alter Stand, neuer Stand) je Lesart ihrer Vorzeichen. */
const paare = (start, ende) => start && ende ? start.opts.flatMap((s) => ende.opts.map((e) => ({ s, e, ziel: e.v - s.v, kosten: s.kosten + e.kosten }))) : [];

/** Welche Lesarten der Kontostände kommen ernsthaft infrage? Liefert die Liste nur, wenn es mehr als eine ist. */
function fragen(liste) {
  const best = liste[0], je = new Map();
  for (const l of liste) { if (l.fehlt !== best.fehlt || !l.z || l.kosten > best.kosten + FRAGE_ABSTAND) continue; const k = l.z.s.v + '|' + l.z.e.v; if (!je.has(k)) je.set(k, l); }
  return je.size > 1 ? [...je.values()] : null;
}

/**
 * Rechnet den Auszug gegen.
 * @param {Array} zeilen  @param {{start:object|null, ende:object|null, mitte:Array, ausgabe:number|null, einnahme:number|null}} p
 * @returns {{stimmt:boolean, w:Array|null, z:object|null, rein:boolean, mehrdeutig:boolean, frage:Array|null, verfehlt:Array,
 *   abschnitte:Array<{von:number, bis:number, stimmt:boolean, differenz:number}>|null}}
 *   w = gewählte Lesart je Zeile; abschnitte nur, wenn der ganze Auszug nicht in einem Zug aufgeht
 */
export function gegenrechnen(zeilen, { start, ende, mitte = [], ausgabe = null, einnahme = null }) {
  const netto = paare(start, ende), nichts = { stimmt: false, w: null, z: null, rein: false, mehrdeutig: false, frage: null, verfehlt: [], abschnitte: null };
  const bekannt = netto.length || ausgabe != null || einnahme != null;
  if (!zeilen.length) return nichts;
  if (bekannt) {
    // Alles wie gelesen? Dann gibt es nichts zu wählen.
    const erste = zeilen.map((u) => ({ _optionen: [u._optionen[0]] }));
    if (zeilen.every((u) => !u._optionen[0].frei && !u.ohneRichtung && !u.zweifel)) {
      const r = lesartenDieAufgehen(erste, { netto: netto.slice(0, 1), ausgabe, einnahme });
      if (r.length) return { ...nichts, stimmt: true, rein: true, w: r[0].w, z: r[0].z, verfehlt: start ? verfehlt(r[0].z ? r[0].z.s.v : start.opts[0].v, r[0].w, mitte) : [] };
    }
    const alle = lesartenDieAufgehen(zeilen, { netto, ausgabe, einnahme });
    if (alle && alle.length) {
      for (const l of alle) { l.weg = l.z ? verfehlt(l.z.s.v, l.w, mitte) : []; l.fehlt = l.weg.length; }
      alle.sort((a, b) => a.fehlt - b.fehlt || a.kosten - b.kosten);
      const best = alle[0];
      return { ...nichts, stimmt: true, w: best.w, z: best.z, verfehlt: best.weg, frage: fragen(alle),
        mehrdeutig: alle.some((l) => l.fehlt === best.fehlt && l.kosten === best.kosten && anders(l, best)) };
    }
  }
  return abschnittsweise(zeilen, { start, ende, mitte, ausgabe, einnahme }) || nichts;
}

/** Von Stand zu Stand rechnen: so zeigt sich, in welchem Stück der Fehler steckt. Unleserliche Beträge werden dabei nicht errechnet (das geht nur über den ganzen Auszug). */
function abschnittsweise(zeilen, { start, ende, mitte, ausgabe, einnahme }) {
  let staende = [...(start ? [{ ...start, nach: 0 }] : []), ...mitte, ...(ende ? [{ ...ende, nach: zeilen.length }] : [])];
  if (staende.length < 2 || !mitte.length) return null;
  const merk = new Map(), weg = [];
  const stueck = (p, q, a, b) => {
    const k = `${p.nach}|${q.nach}|${b.v - a.v}`;
    if (!merk.has(k)) { const l = lesartenDieAufgehen(zeilen.slice(p.nach, q.nach).map((u) => ({ _optionen: u._optionen.some((o) => !o.frei) ? u._optionen.filter((o) => !o.frei) : [{ cent: NaN, r: 'ausgabe', kosten: 0 }] })), { netto: [{ ziel: b.v - a.v, kosten: 0 }] }, RAUM_ABSCHNITT); merk.set(k, l && l.length ? l[0] : null); }
    return merk.get(k);
  };
  // Bester Weg durch die Lesarten der Stände, je Lesart des ersten Stands
  const wege = () => staende[0].opts.flatMap((s) => {
    let lage = [{ o: s, kosten: s.kosten, teile: [] }];
    for (let j = 1; j < staende.length; j++) lage = staende[j].opts.map((b) => lage.map((l) => {
      const t = stueck(staende[j - 1], staende[j], l.o, b);
      return { o: b, kosten: l.kosten + b.kosten + (t ? t.kosten : ABWEICHUNG), teile: [...l.teile, { von: staende[j - 1].nach, bis: staende[j].nach, a: l.o, b, l: t }] };
    }).sort((x, y) => x.kosten - y.kosten)[0]);
    return lage.map((l) => ({ ...l, z: { s, e: l.o } }));
  }).sort((x, y) => x.kosten - y.kosten);
  let liste = wege();
  // Ein Zwischenstand, ohne den die Rechnung aufgeht, ist selbst falsch gelesen.
  for (let runde = 0; runde < 5; runde++) {
    const t = liste[0].teile, j = t.findIndex((x, i) => i > 0 && !x.l && !t[i - 1].l && staende[i - 1].opts.some((a) => staende[i + 1].opts.some((b) => stueck(staende[i - 1], staende[i + 1], a, b))));
    if (j < 0) break;
    weg.push(staende[j]); staende = staende.filter((_, i) => i !== j); liste = wege();
  }
  const best = liste[0], falsch = best.teile.filter((x) => !x.l).length;
  if (best.teile.length > 2 && falsch * 2 > best.teile.length) return null;     // die Stände passen nicht zur Reihenfolge der Zeilen: kein Fingerzeig
  const w = zeilen.map((u) => u._optionen[0]);
  for (const x of best.teile) if (x.l) x.l.w.forEach((o, i) => { w[x.von + i] = o; });
  const summe = (r) => w.reduce((s, o) => s + (o.r === r && o.cent != null ? o.cent : 0), 0);
  const ganz = !!start && !!ende && !falsch, stimmt = ganz && (ausgabe == null || summe('ausgabe') === ausgabe) && (einnahme == null || summe('einnahme') === einnahme);
  const abschnitte = best.teile.map((x) => ({ von: x.von, bis: x.bis, stimmt: !!x.l,
    differenz: x.l ? 0 : x.b.v - x.a.v - w.slice(x.von, x.bis).reduce((s, o) => s + (o.cent == null ? 0 : o.r === 'einnahme' ? o.cent : -o.cent), 0) }));
  return { stimmt, w, z: start && ende ? best.z : null, rein: false, mehrdeutig: false, verfehlt: weg, abschnitte,
    frage: start && ende ? fragen(liste.map((l) => ({ ...l, fehlt: l.teile.filter((x) => !x.l).length, w: l.teile.flatMap((x) => (x.l ? x.l.w : zeilen.slice(x.von, x.bis).map((u) => u._optionen[0]))) }))) : null };
}
