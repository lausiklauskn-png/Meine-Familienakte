// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/haushalt/auszug-zeilen.ts (Wortlaut gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Kontoauszug in Zeilen, wie sie auf dem Papier stehen (0.9.92, Fund von Klaus: das Minus hinter der Zahl ging verloren). Rein, ohne Oberfläche.
 *  Der Leser von BookLedgerPro braucht Zeilen und Spalten: Beträge stehen hier mit ihrem rechten Rand an der richtigen Stelle, Text mit dem linken. Ein einzelner Strich gehört zum Betrag, an dem er steht. */
export type AuszugWort = { t: string; x: number; /** Mitte der Schrift */ y: number; b: number; h: number };
const ZAHL = /^[-+−–—(]?[\d.,']*\d[.,]\d{2}[-+−–—)]?(?:[SH])?$/, ENDE = /^(?:betrag|umsatz|soll|haben|saldo|kontostand|belastung(?:en)?|gutschrift(?:en)?|eur|€)$/i;
const mitte = (l: number[]) => { const s = l.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)] || 0; };

export function auszugZeilen(worte: readonly AuszugWort[], breite = 0): { text: string; breite: number } {
  const w = worte.filter((x) => x.t.trim()); if (!w.length) return { text: "", breite };
  const hoehe = mitte(w.filter((x) => /[\p{L}\d]/u.test(x.t)).map((x) => x.h)) || 10, cw = breite || mitte(w.filter((x) => x.t.length >= 4 && x.b > 0).map((x) => x.b / x.t.length)) || hoehe * 0.5;
  // Zuerst die Wörter, dann Striche und Punkte: die hängen sich an die nächste Zeile, statt eine eigene zu beginnen
  const zeilen: Array<{ y: number; s: AuszugWort[] }> = [], rest: AuszugWort[] = [];
  for (const x of w) { if (!/[\p{L}\d]/u.test(x.t)) { rest.push(x); continue; } const z = zeilen.find((q) => Math.abs(q.y - x.y) < hoehe * 0.5); if (z) { z.y = (z.y * z.s.length + x.y) / (z.s.length + 1); z.s.push(x); } else zeilen.push({ y: x.y, s: [x] }); }
  for (const x of rest) { const z = zeilen.slice().sort((a, b) => Math.abs(a.y - x.y) - Math.abs(b.y - x.y))[0]; if (z && Math.abs(z.y - x.y) < hoehe * 0.8) z.s.push(x); else zeilen.push({ y: x.y, s: [x] }); }
  const text = zeilen.sort((a, b) => a.y - b.y).map((z) => { let aus = "", ende = -Infinity;
    for (const x of z.s.sort((a, b) => a.x - b.x)) { const t = x.t.trim(), rechts = x.x + x.b;
      if (x.x - ende < cw * 0.45 && aus) { aus += /^[-+−–—]$/.test(t) && /\d[.,]\d{2}$/.test(aus) ? t : x.x - ende < cw * 0.2 ? t : ` ${t}`; ende = rechts; continue; } // klebt am Wort davor
      const ziel = ZAHL.test(t) || ENDE.test(t) ? Math.round(rechts / cw) - t.length : Math.round(x.x / cw); aus = aus.padEnd(Math.min(400, Math.max(aus ? aus.length + 1 : 0, ziel))) + t; ende = rechts; }
    return aus.trimEnd(); });
  // gemeinsamen linken Rand abschneiden, sonst rückt jede Folgezeile ein
  const rand = Math.min(...text.filter(Boolean).map((t) => t.length - t.trimStart().length)); return { text: text.map((t) => t.slice(rand)).join("\n"), breite: cw };
}

// ---------- „Auszüge nachrechnen“ ----------
export type AuszugUmsatz = { valuta: string; buchung?: string; betragCent: number | null; richtung: string; zweck: string; gegen: string; unsicher?: boolean; grund?: string };
export type Gebucht = { id: string; /** Tag aus dem Auszug */ am: string; cent: number; titel: string; gegen: string; /** hängt an etwas, das hier nicht mitgeändert wird (Umbuchung mit zwei Hälften) */ fest?: boolean };
export type AuszugVorschlag = { id: string; titel: string; am: string; alt: number; neu: number; /** Zeile des neuen Lesens */ zeile: number };
export type AuszugPruefung = { vorschlaege: AuszugVorschlag[]; /** der Auszug geht mit der neuen Lesart auf und mit der alten nicht */ sicher: boolean; geht: boolean; /** Umsätze auf dem Papier, die im Portemonnaie fehlen */ fehlen: number; /** Zeilen des Auszugs, zu denen schon etwas gebucht ist */ zeilen: number[] };
const kern = (s: string) => s.toLocaleLowerCase("de").replace(/[^\p{L}\p{N}]/gu, "");
const nah = (a: string, b: string) => { const p = kern(a), q = kern(b); return !!p && !!q && (p.includes(q) || q.includes(p) || p.slice(0, 8) === q.slice(0, 8)); };

/** Vergleicht, was gespeichert ist, mit dem, was der Leser heute auf demselben Auszug liest. Ändert nichts und erfindet nichts: nur Richtung und Betrag schon vorhandener Umsätze. */
export function auszugVergleichen(gebucht: readonly Gebucht[], g: { umsaetze: readonly AuszugUmsatz[]; saldoStartCent: number | null; saldoEndeCent: number | null; saldoStimmt?: boolean; saldoFrage?: unknown; saldoHergeleitet?: unknown }): AuszugPruefung {
  const neu = g.umsaetze.map((u, zeile) => ({ zeile, am: u.buchung || u.valuta, tage: [u.buchung, u.valuta], cent: u.betragCent == null ? null : (u.richtung === "einnahme" ? 1 : -1) * u.betragCent, name: `${u.gegen} ${u.zweck}`, gegen: u.gegen }));
  const frei = new Set(neu.filter((u) => u.cent !== null).map((u) => u.zeile)), offen = new Set(gebucht.map((b) => b.id)), paar = new Map<string, number>();
  const selberName = (b: Gebucht, u: (typeof neu)[number]) => nah(`${b.gegen} ${b.titel}`, u.name) || nah(b.gegen || b.titel, u.gegen || u.name) || nah(b.titel, u.name);
  const runde = (passt: (b: Gebucht, u: (typeof neu)[number]) => boolean, eindeutig: boolean) => { for (const b of gebucht) { if (!offen.has(b.id)) continue; const l = neu.filter((u) => frei.has(u.zeile) && u.tage.includes(b.am) && passt(b, u)); if (!l.length || (eindeutig && l.length > 1)) continue;
    if (eindeutig && gebucht.filter((x) => offen.has(x.id) && x.am === b.am && passt(x, l[0])).length > 1) continue; offen.delete(b.id); frei.delete(l[0].zeile); paar.set(b.id, l[0].zeile); } };
  runde((b, u) => u.cent === b.cent && selberName(b, u), false); runde((b, u) => u.cent === b.cent, false); // stimmt schon
  runde((b, u) => u.cent === -b.cent && selberName(b, u), false); runde((b, u) => u.cent === -b.cent, true); // nur die Richtung ist falsch
  runde((b, u) => selberName(b, u), true); // derselbe Umsatz, anderer Betrag
  if (!(globalThis as { __zweiGleicheAlt?: boolean }).__zweiGleicheAlt /* nur Gegenprobe */) runde((b, u) => selberName(b, u), false); // zweimal derselbe Laden am selben Tag, beide früher falsch gelesen: der Reihe nach
  const vorschlaege = gebucht.flatMap((b) => { const z = paar.get(b.id), c = z === undefined ? null : neu[z].cent; return c === null || z === undefined || c === b.cent || !c ? [] : [{ id: b.id, titel: b.titel || b.gegen, am: b.am, alt: b.cent, neu: c, zeile: z, fest: !!b.fest }]; });
  const summe = (l: Array<number | null>) => l.reduce<number>((s, c) => s + (c || 0), 0), soll = g.saldoStartCent === null || g.saldoEndeCent === null ? null : g.saldoEndeCent - g.saldoStartCent, geht = soll !== null && g.saldoStimmt === true && !g.saldoFrage && !g.saldoHergeleitet && summe(neu.map((u) => u.cent)) === soll && neu.every((u) => u.cent !== null);
  const altGeht = soll !== null && summe(gebucht.map((b) => b.cent)) === soll;
  return { vorschlaege: vorschlaege.filter((v) => !v.fest).map(({ fest: _f, ...v }) => v), sicher: geht && !altGeht && !vorschlaege.some((v) => v.fest), geht, fehlen: frei.size, zeilen: [...paar.values()] };
}
