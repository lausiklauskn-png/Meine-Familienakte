// 2.28.120 Punkt 1 (HS2 nach Klaus' Tablet-Test der 119): Nachtlauf-Motor des Stapel-Werkzeugs – Stapel für Stapel ohne Warten, hält nie an,
// Fortsetzen nach Neustart ohne Neuwahl, schon erledigte Stapel (SHA-256) übersprungen, „Anhalten“ nach der aktuellen Datei, nachts „Genau“.
// Lese-Dienste gestellt (die Seiten-Fortsetzung selbst prüft tests/ui/stapel-masse). Alles erfunden.
const assert = (await import("node:assert/strict")).default;
const { nachtlauf, nachtlaufText, stapelKennung } = await import("../stapel-werkzeug/nachtlauf.ts");
let n = 0;
const gruen = (t) => { n++; console.log(`🟢 ${t}`); };

const datei = (name, inhalt = name) => new File([inhalt], name, { type: "application/pdf" });
/** Gestellte Lese-Dienste: merkt, welche Stapel gelesen werden und ab welcher Seite (gemerkte Seiten je Name). */
function dienste({ gemerkt = {}, kaputt = [], seiten = 4, haltBei } = {}) {
  const gelesen = [], abgebrochen = new Set();
  return {
    gelesen, gemerkt,
    stapelAbbrechen: (f) => abgebrochen.add(f.name),
    stapelVergessen: async (f) => { delete gemerkt[f.name]; },
    stapelLesen: async (f, cb) => {
      if (kaputt.includes(f.name)) throw new Error("PDF beschädigt");
      const ab = gemerkt[f.name] || 0; gelesen.push({ name: f.name, ab: ab + 1 });
      for (let s = ab + 1; s <= seiten; s++) {
        if (abgebrochen.has(f.name)) { const e = new Error("Lesen angehalten"); e.name = "StapelAbgebrochen"; abgebrochen.delete(f.name); throw e; }
        gemerkt[f.name] = s; cb?.(`Seite ${s} von ${seiten}`, { seite: s, n: seiten, briefe: 1 }); await haltBei?.(f.name, s);
      }
      return { seiten: Array.from({ length: seiten }, () => ({ zeilen: [{ text: "Text", y: 10 }] })), vorschlag: { schnitte: new Map([[2, "vorschlag"]]), weg: new Set() }, wegGrund: {}, teile: [[0, 1], [2, 3]] };
    },
    stapelTeilen: async (f, _a, teile, name) => teile.map((_, i) => datei(name(i + 1, teile.length))),
  };
}
function speicher(anfang = null) { let s = anfang ? JSON.parse(JSON.stringify(anfang)) : null; return { lesen: () => (s ? JSON.parse(JSON.stringify(s)) : null), schreiben: (x) => { s = x ? JSON.parse(JSON.stringify(x)) : null; }, roh: () => s }; }
const quellen = (namen) => namen.map((name) => ({ key: name, name, file: datei(name) }));

{
  // Kennung = SHA-256 des Inhalts (nicht des Namens)
  const a = await stapelKennung(datei("a.pdf", "gleich")), b = await stapelKennung(datei("b.pdf", "gleich")), c = await stapelKennung(datei("a.pdf", "anders"));
  assert.ok(a === b && a !== c && /^[0-9a-f]{64}$/.test(a));
  assert.equal(nachtlaufText({ nr: 4, gesamt: 97, aktuell: { name: "Post März.pdf", seite: 12, seiten: 40 } }), "Datei 4 von 97 · Seite 12 von 40 · Post März.pdf");
  gruen("Kennung = SHA-256 des Inhalts (gleicher Inhalt, anderer Name = derselbe Stapel); Fortschritt „Datei 4 von 97 · Seite 12 von 40 · Post März.pdf“");
}
{
  // Ein ganzer Lauf: kaputter Stapel hält nichts an, nachts „Genau“, danach die Wahl von vorher, Leistenmeldung n von m
  const d = dienste({ kaputt: ["2.pdf"] }), sp = speicher(), uebergeben = [], leiste = [];
  let wahl = "schnell"; const wahlen = [];
  const nl = nachtlauf({ dienste: d, speicher: sp, name: "Nachtlauf", leiste: "Familienakte verarbeitet",
    uebergeben: async (q, teile) => { uebergeben.push(`${q.name}:${teile.length}`); return teile.map((_, i) => `${q.name}#${i}`); },
    lesart: { lesen: () => wahl, waehlen: (w) => { wahl = w; wahlen.push(w); } },
    wach: async () => ({ start: async (t) => leiste.push(t), update: async (t) => leiste.push(t), stop: async () => leiste.push("stop") }) });
  await nl.starten(quellen(["1.pdf", "2.pdf", "3.pdf"]));
  const s = nl.stand();
  assert.deepEqual(uebergeben, ["1.pdf:2", "3.pdf:2"], "Stapel 2 kaputt – Stapel 3 kommt trotzdem dran");
  assert.deepEqual(s.fehler, [{ name: "2.pdf", grund: "PDF beschädigt" }]); assert.ok(s.fertig && !s.laeuft && s.teile === 4 && s.erledigt.length === 2);
  assert.deepEqual(wahlen, ["genau", "schnell"], "nachts „Genau“, danach die Wahl von vorher");
  assert.equal(leiste[0], "Familienakte verarbeitet 1 von 3"); assert.ok(leiste.some((t) => /^Familienakte verarbeitet 3 von 3 · Datei 3 von 3 · Seite 4 von 4 · 3\.pdf$/.test(t)), leiste.join(" | ")); assert.equal(leiste.at(-1), "stop");
  gruen("Lauf ohne Anhalten: kaputter Stapel steht als Fehler, der nächste kommt dran; nachts „Genau“, danach „Schnell“ wie vorher; Leiste „Familienakte verarbeitet n von m“");
}
{
  // HS2-Probe: Stand 30/97 + 2 erledigte Stapel → Start bei Stapel 3 (ab Seite 31), keine Doppelung
  const namen = ["A.pdf", "B.pdf", "C.pdf", "D.pdf"];
  const erledigt = [await stapelKennung(datei("A.pdf")), await stapelKennung(datei("B.pdf"))];
  const sp = speicher({ v: 1, laeuft: true, angehalten: false, haltWunsch: false, gesamt: 4, nr: 3, erledigt, uebersprungen: 0, teile: 4, fehler: [], aktuell: { name: "C.pdf", seite: 30, seiten: 97 }, ordner: "Scans", bewegt: 0 });
  const d = dienste({ gemerkt: { "C.pdf": 30 }, seiten: 97 }), uebergeben = [];
  let geholt = 0;
  const nl = nachtlauf({ dienste: d, speicher: sp, name: "Nachtlauf", uebergeben: async (q, t) => { uebergeben.push(q.name); return t.map((_, i) => `${q.name}#${i}`); },
    quellen: async () => { geholt++; return { name: "Scans", quellen: quellen(namen) }; } });
  assert.ok(await nl.weiterWennOffen(), "nach Neustart/Update von selbst weiter (nicht vom Nutzer angehalten)");
  while (nl.laeuft()) await new Promise((r) => setTimeout(r, 5));
  assert.equal(geholt, 1, "Dateien aus dem gemerkten Ordner geholt – keine Neuwahl");
  assert.deepEqual(d.gelesen, [{ name: "C.pdf", ab: 31 }, { name: "D.pdf", ab: 1 }], JSON.stringify(d.gelesen));
  assert.deepEqual(uebergeben, ["C.pdf", "D.pdf"], "A und B nicht noch einmal");
  const s = nl.stand(); assert.equal(s.uebersprungen, 2); assert.equal(s.erledigt.length, 4); assert.equal(s.teile, 8);
  // Gegenprobe: ohne gemerkten Stand liest der Lauf alle vier und übergibt A und B noch einmal
  const d2 = dienste({ seiten: 2 }), ueb2 = [];
  const nl2 = nachtlauf({ dienste: d2, speicher: speicher(), name: "Nachtlauf", uebergeben: async (q, t) => { ueb2.push(q.name); return t.map(() => "x"); } });
  await nl2.starten(quellen(namen)); assert.deepEqual(ueb2, namen);
  gruen("Stand 30/97 + 2 erledigte Stapel → Start bei Stapel 3 ab Seite 31, A und B übersprungen (SHA-256), keine Doppelung; Gegenprobe ohne Stand: alle vier");
}
{
  // „Anhalten“ hält nach der aktuellen Datei; der Stand bleibt; „Fortsetzen“ macht dort weiter; angehalten startet nicht von selbst
  const sp = speicher(); let nl;
  const d = dienste({ seiten: 3, haltBei: async (name, s) => { if (name === "1.pdf" && s === 2) nl.anhalten(); } }), ueb = [];
  nl = nachtlauf({ dienste: d, speicher: sp, name: "Nachtlauf", uebergeben: async (q, t) => { ueb.push(q.name); return t.map(() => "x"); }, quellen: async () => ({ name: "Scans", quellen: quellen(["1.pdf", "2.pdf", "3.pdf"]) }) });
  const seen = []; nl.hoeren((s) => { if (s?.haltWunsch) seen.push("hält an"); });
  await nl.starten(quellen(["1.pdf", "2.pdf", "3.pdf"]));
  assert.ok(seen.length > 0, "sofort sichtbar: „Hält an …“");
  assert.deepEqual(ueb, ["1.pdf"], "die aktuelle Datei wird fertig, dann hält er an");
  assert.ok(sp.roh().angehalten && !sp.roh().laeuft);
  assert.equal(await nl.weiterWennOffen(), false, "vom Nutzer angehalten: kein Weiterlaufen von selbst");
  await nl.fortsetzen(); while (nl.laeuft()) await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(ueb, ["1.pdf", "2.pdf", "3.pdf"], "Fortsetzen: 1 übersprungen, 2 und 3 gelesen");
  gruen("„Anhalten“: Hält an … sofort, nach der aktuellen Datei Schluss, Stand bleibt; nicht von selbst weiter; „Fortsetzen“ ohne Doppelung");
}
{
  // HS2 15.12.: der automatische Lauf liest mit „nachlesen“ und gibt Gründe „bitte prüfen“ je Teil an die Liste
  const opt = [], teile = [];
  const d = dienste({ seiten: 4 });
  const lesen = d.stapelLesen;
  d.stapelLesen = async (f, cb, lo) => { opt.push(lo?.nachlesen === true); const a = await lesen(f, cb); a.seiten[3].schlecht = 30; return a; };
  const nl = nachtlauf({ dienste: d, speicher: speicher(), name: "Lauf", uebergeben: async (_q, t) => { teile.push(...t.map((x) => x.pruefen || [])); return t.map(() => "x"); } });
  await nl.starten(quellen(["1.pdf"]));
  assert.deepEqual(opt, [true], "nachlesen an");
  assert.deepEqual(teile, [[], ["Seite 2 schlecht gelesen"]], JSON.stringify(teile));
  gruen("Automatischer Lauf: liest mit „einmal Genau nachlesen“; ein Teil mit schlecht gelesener Seite trägt „Seite 2 schlecht gelesen“ (bitte prüfen), der andere nichts");
}
console.log(`\nNachtlauf (2.28.120): ${n} grün`);
