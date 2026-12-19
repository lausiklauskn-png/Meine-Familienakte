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
  assert.equal(nachtlaufText({ nr: 4, gesamt: 97, aktuell: { name: "Post März.pdf", seite: 12, seiten: 40 } }), "PDF 4 von 97 · Seite 12 von 40 · Post März.pdf");
  gruen("Kennung = SHA-256 des Inhalts (gleicher Inhalt, anderer Name = derselbe Stapel); Fortschritt „PDF 4 von 97 · Seite 12 von 40 · Post März.pdf“");
}
{
  // Ein ganzer Lauf: kaputter Stapel hält nichts an, nachts „Genau“, danach die Wahl von vorher, Leistenmeldung n von m
  const d = dienste({ kaputt: ["2.pdf"] }), sp = speicher(), uebergeben = [], leiste = [];
  let wahl = "genau"; const wahlen = []; // 2.28.130: im Lauf „Schnell“ (Hybrid: Genau nur für schlecht gelesene Seiten), danach die Wahl von vorher
  const nl = nachtlauf({ dienste: d, speicher: sp, name: "Nachtlauf", leiste: "Familienakte verarbeitet",
    uebergeben: async (q, teile) => { uebergeben.push(`${q.name}:${teile.length}`); return teile.map((_, i) => `${q.name}#${i}`); },
    lesart: { lesen: () => wahl, waehlen: (w) => { wahl = w; wahlen.push(w); } },
    wach: async () => ({ start: async (t) => leiste.push(t), update: async (t) => leiste.push(t), stop: async () => leiste.push("stop") }) });
  await nl.starten(quellen(["1.pdf", "2.pdf", "3.pdf"]));
  const s = nl.stand();
  assert.deepEqual(uebergeben, ["1.pdf:2", "3.pdf:2"], "Stapel 2 kaputt – Stapel 3 kommt trotzdem dran");
  assert.deepEqual(s.fehler, [{ name: "2.pdf", grund: "PDF beschädigt" }]); assert.ok(s.fertig && !s.laeuft && s.teile === 4 && s.erledigt.length === 2);
  assert.deepEqual(wahlen, ["schnell", "genau"], "im Lauf „Schnell“ (Hybrid), danach die Wahl von vorher");
  assert.equal(leiste[0], "Familienakte verarbeitet 1 von 3"); assert.ok(leiste.some((t) => /^Familienakte verarbeitet 3 von 3 · Seite 4 von 4 · 3\.pdf$/.test(t)), leiste.join(" | ")); assert.equal(leiste.at(-1), "stop");
  gruen("Lauf ohne Anhalten: kaputter Stapel steht als Fehler, der nächste kommt dran; im Lauf „Schnell“ (Hybrid), danach „Genau“ wie vorher; Leiste „Familienakte verarbeitet n von m“");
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
{
  // 2.28.122 (Klaus' Nachttest: Motor je Schub zu 6 PDFs, Wachdienst dazwischen aus, Leiste „n von 6“): EIN Lauf über 13 Quellen mit
  // Datei erst bei Bedarf – ein Wachdienst (start 1×, stop 1×), Leiste „n von 13“, jede Datei erst geholt, wenn ihr Stapel dran ist.
  const d = dienste(), sp = speicher(), wach = [], geholt = [];
  const namen = Array.from({ length: 13 }, (_, i) => `S${i + 1}.pdf`);
  const nl = nachtlauf({ dienste: d, speicher: sp, name: "Nachtlauf", leiste: "Familienakte verarbeitet",
    uebergeben: async (q, teile) => { assert.equal(geholt.at(-1), q.name, "Datei des laufenden Stapels geholt"); return teile.map((_, i) => `${q.name}#${i}`); },
    wach: async () => ({ start: async (t) => wach.push(`start:${t}`), update: async (t) => wach.push(`update:${t}`), stop: async () => wach.push("stop") }) });
  await nl.starten(namen.map((name) => ({ key: name, name, datei: async () => { geholt.push(name); return datei(name); } })));
  const starts = wach.filter((x) => x.startsWith("start")).length, stops = wach.filter((x) => x === "stop").length;
  assert.equal(starts, 1); assert.equal(stops, 1); assert.equal(wach[0], "start:Familienakte verarbeitet 1 von 13"); assert.equal(wach.at(-1), "stop");
  assert.ok(wach.some((x) => /^update:Familienakte verarbeitet 13 von 13 · Seite \d+ von \d+ · S13\.pdf/.test(x)), "Leiste zählt bis 13");
  assert.deepEqual(geholt, namen, "jede Datei genau einmal, in Reihenfolge, erst wenn dran");
  // Gegenprobe alter Stand: drei Läufe zu je 6/6/1 (wie der Organizer bis 0.4.43) → drei Wachdienste mit Lücken und „n von 6“
  const w2 = []; const d2 = dienste(); let sp2 = speicher();
  for (const teil of [namen.slice(0, 6), namen.slice(6, 12), namen.slice(12)]) {
    const nl2 = nachtlauf({ dienste: d2, speicher: sp2, name: "N", leiste: "Familienakte verarbeitet", uebergeben: async (_q, t) => t.map(() => "x"),
      wach: async () => ({ start: async (t) => w2.push(`start:${t}`), update: async () => undefined, stop: async () => w2.push("stop") }) });
    await nl2.starten(quellen(teil));
  }
  assert.equal(w2.filter((x) => x.startsWith("start")).length, 3); assert.equal(w2[0], "start:Familienakte verarbeitet 1 von 6");
  gruen("Ein Lauf über 13 Stapel: EIN Wachdienst (start/stop je 1×), Leiste „n von 13“, Dateien erst bei Bedarf (lazy) – Gegenprobe Schübe 6/6/1: 3 Wachdienste mit Lücken, „1 von 6“");
}
{
  // vorStapel: die App meldet vollen Speicher → sofort angehalten mit Grund, keine weitere Datei geholt; Fortsetzen macht dort weiter
  const d = dienste(), sp = speicher(), geholt = [], nach = [];
  let voll = true;
  const q = ["A.pdf", "B.pdf", "C.pdf"].map((name) => ({ key: name, name, datei: async () => { geholt.push(name); return datei(name); } }));
  const nl = nachtlauf({ dienste: d, speicher: sp, name: "N", uebergeben: async (_q, t) => t.map(() => "x"),
    vorStapel: async (i) => (voll && i === 1 ? { anhalten: "Speicher der App ist voll" } : undefined),
    nachStapel: async (qq, e) => { nach.push(`${qq.name}:${e.teile.length}${e.fehler ? `:F:${e.fehler}` : ""}${e.uebersprungen ? ":U" : ""}`); } });
  await nl.starten(q);
  const s = nl.stand();
  assert.ok(s.angehalten && !s.fertig && s.grund === "Speicher der App ist voll", JSON.stringify(s));
  assert.deepEqual(geholt, ["A.pdf"], "nach dem Anhalten keine weitere Datei geholt");
  assert.deepEqual(nach, ["A.pdf:2"]);
  voll = false;
  await nl.fortsetzen(q); while (nl.laeuft()) await new Promise((r) => setImmediate(r));
  const s2 = nl.stand();
  assert.ok(s2.fertig && !s2.grund, JSON.stringify(s2));
  assert.deepEqual(nach, ["A.pdf:2", "A.pdf:0:U", "B.pdf:2", "C.pdf:2"], "Fortsetzen: A übersprungen (erledigt), B und C gelesen – nachStapel meldet jeden");
  gruen("vorStapel „Speicher voll“: sofort angehalten mit Grund, keine weitere Datei geholt; Fortsetzen: Erledigtes übersprungen (nachStapel „übersprungen“), Rest gelesen");
}
{
  // nachStapel meldet auch unlesbare Stapel (fehler) – der Lauf geht weiter
  const d = dienste({ kaputt: ["2.pdf"] }), nach = [];
  const nl = nachtlauf({ dienste: d, speicher: speicher(), name: "N", uebergeben: async (_q, t) => t.map(() => "x"),
    nachStapel: async (q, e) => { nach.push(`${q.name}:${e.teile.length}${e.fehler ? `:${e.fehler}` : ""}`); } });
  await nl.starten(quellen(["1.pdf", "2.pdf", "3.pdf"]));
  assert.deepEqual(nach, ["1.pdf:2", "2.pdf:0:PDF beschädigt", "3.pdf:2"]);
  gruen("nachStapel je Stapel – auch der unlesbare (fehler), der nächste kommt dran");
}
{
  // 2.28.122 Punkt 2: nach der letzten Seite „Briefe speichern k von n“ mit Bewegung je Teil – kein falsches „hängt?“, wenn das Speichern
  // vieler Teile länger als 60 s dauert. Uhr gestellt: jedes Teil braucht 40 s.
  let uhr = 1000; const texte = [];
  const nl = nachtlauf({ dienste: dienste(), speicher: speicher(), name: "N", jetzt: () => uhr,
    vorgang: (m) => { if (m.text) texte.push(m.text); },
    uebergeben: async (_q, teile, _a, teilFertig) => { for (const [k] of teile.entries()) { uhr += 40000; teilFertig?.(k + 1); } return teile.map(() => "x"); } });
  await nl.starten(quellen(["Post.pdf"]));
  const st = texte.filter((t) => /Briefe speichern/.test(t));
  assert.deepEqual(st, ["PDF 1 von 1 · Briefe speichern 0 von 2 · Post.pdf", "PDF 1 von 1 · Briefe speichern 1 von 2 · Post.pdf", "PDF 1 von 1 · Briefe speichern 2 von 2 · Post.pdf"]);
  // Gegenprobe alter Stand: uebergeben ohne Meldung je Teil → nach 2 × 40 s steht die letzte Bewegung 80 s zurück (über HAENGT_AB 60 s)
  uhr = 1000; let ruhig = 0;
  const nl2 = nachtlauf({ dienste: dienste(), speicher: speicher(), name: "N", jetzt: () => uhr,
    uebergeben: async (_q, teile) => { uhr += 40000 * teile.length; ruhig = uhr - nl2.stand().bewegt; return teile.map(() => "x"); } });
  await nl2.starten(quellen(["Post.pdf"]));
  assert.ok(ruhig >= 80000, String(ruhig));
  uhr = 1000; let ruhigNeu = 0;
  const nl3 = nachtlauf({ dienste: dienste(), speicher: speicher(), name: "N", jetzt: () => uhr,
    uebergeben: async (_q, teile, _a, teilFertig) => { for (const [k] of teile.entries()) { uhr += 40000; teilFertig(k + 1); ruhigNeu = Math.max(ruhigNeu, uhr - nl3.stand().bewegt); } return teile.map(() => "x"); } });
  await nl3.starten(quellen(["Post.pdf"]));
  assert.equal(ruhigNeu, 0);
  gruen("Nach der letzten Seite „PDF 1 von 1 · Briefe speichern k von 2 · Post.pdf“, Bewegung je Teil (nie über 60 s still) – Gegenprobe ohne Meldung je Teil: 80 s still → „hängt?“");
}
{
  // 2.28.122 Punkt 4 (große Dateien; Klaus: 72 Seiten in 41 Teile hingen zweimal): mit uebergebenEinzeln entsteht je Teil eine Datei,
  // wird übergeben und freigegeben, bevor die nächste entsteht – höchstens EINE gleichzeitig. Gegenprobe ohne: alle 41 auf einmal.
  const SEITEN = 72, schnitte = new Map(Array.from({ length: 40 }, (_, i) => [1 + i, "vorschlag"]));
  const gross = (zaehler) => ({ ...dienste({ seiten: SEITEN }),
    stapelLesen: async (_f, cb) => { for (let x = 1; x <= SEITEN; x++) cb?.(`Seite ${x}`, { seite: x, n: SEITEN }); return { seiten: Array.from({ length: SEITEN }, () => ({ zeilen: [{ text: "T", y: 10 }] })), vorschlag: { schnitte, weg: new Set() }, wegGrund: {} }; },
    stapelTeilen: async (_f, _a, teile, name, _d, jeTeil) => {
      const mach = (i) => { zaehler.lebend++; zaehler.spitze = Math.max(zaehler.spitze, zaehler.lebend); return datei(name(i + 1, teile.length)); };
      if (jeTeil) { for (const [i] of teile.entries()) await jeTeil(mach(i), i); return []; }
      return teile.map((_, i) => mach(i));
    } });
  const z1 = { lebend: 0, spitze: 0 }, reihe = [], texte = [];
  const nl = nachtlauf({ dienste: gross(z1), speicher: speicher(), name: "N", vorgang: (m) => { if (m.text && /Briefe speichern/.test(m.text)) texte.push(m.text); },
    uebergeben: async () => { throw new Error("darf bei Einzelübergabe nicht gerufen werden"); },
    uebergebenEinzeln: async (_q, teil, k, n2) => { reihe.push(`${k}/${n2}`); assert.ok(teil.datei && teil.seiten.length >= 1); z1.lebend--; return `ID${k}`; },
    nachStapel: async (_q, e) => { assert.equal(e.teile.length, 0); assert.equal(e.anzahl, 41); } });
  await nl.starten(quellen(["Gross 72 Seiten.pdf"]));
  assert.equal(reihe.length, 41); assert.equal(reihe[0], "1/41"); assert.equal(reihe[40], "41/41"); assert.equal(z1.spitze, 1, `höchstens ein Teil gleichzeitig: ${z1.spitze}`);
  assert.equal(nl.stand().teile, 41); assert.ok(texte.includes("PDF 1 von 1 · Briefe speichern 41 von 41 · Gross 72 Seiten.pdf"));
  const z2 = { lebend: 0, spitze: 0 };
  const alt = nachtlauf({ dienste: gross(z2), speicher: speicher(), name: "N", uebergeben: async (_q, teile) => teile.map((_, i) => `ID${i}`) });
  await alt.starten(quellen(["Gross 72 Seiten.pdf"]));
  assert.equal(z2.spitze, 41);
  gruen("Große Datei 72 Seiten → 41 Teile einzeln: je Teil anlegen → übergeben → freigeben (höchstens 1 gleichzeitig), „Briefe speichern 41 von 41“ – Gegenprobe ohne: 41 auf einmal im Speicher");
}

{
  // 2.28.123 (Klaus über HS4): beim Teil-für-Teil-Übergeben (große Dateien) kommen Kopfzeile und Hinweis „Seite passt evtl. zu Brief k“
  // genauso mit wie beim gemeinsamen Übergeben. Erfundene Pensionskasse, die zweite Seite der Mitteilung 2023 liegt im Brief 2022.
  // Gegenprobe: derselbe Lauf mit stapel-werkzeug/nachtlauf.ts von ef94e0b gibt beim Einzeln-Weg weder Kopfzeile noch Hinweis.
  const zeile = (text, y, h = 1.4) => ({ text, y, h, x: 8, w: 60 });
  const mitteilung = (j) => [
    { zeilen: [zeile("Pensionskasse Musterland VVaG", 3), zeile(`Jährliche Mitteilung ${j}`, 10, 3), zeile("Herrn Max Probe", 18), zeile("Ahornweg 3", 20), zeile("54321 Probehausen", 22), zeile(`Stand 31.12.${j}`, 27), zeile("Sehr geehrter Herr Probe,", 34), zeile("Ihre Anwartschaft beträgt …", 40)] },
    { zeilen: [zeile("Pensionskasse Musterland VVaG", 3), zeile(`Stichtag 31.12.${j}`, 12), zeile("Versicherungsnummer: PK-778899", 16), zeile("Pensionskasse, Postfach 10, 54300 Kassenstadt", 22), zeile("Beitrag Arbeitgeber 1.200,00", 40), zeile("Mit freundlichen Grüßen", 80)] }];
  const seiten = [mitteilung(2022)[0], { zeilen: [zeile("Pensionskasse Musterland VVaG", 3), zeile("Jährliche Mitteilung 2023", 10, 3), zeile("Seite 2 von 2", 95), zeile("Fortsetzung", 40)] }, ...mitteilung(2023)];
  const kasse = () => ({ ...dienste({ seiten: 4 }),
    stapelLesen: async (_f, cb) => { for (let x = 1; x <= 4; x++) cb?.(`Seite ${x}`, { seite: x, n: 4 }); return { seiten, vorschlag: { schnitte: new Map([[2, "vorschlag"]]), weg: new Set() }, wegGrund: {} }; },
    stapelTeilen: async (_f, _a, teile, name, _d, jeTeil) => { if (jeTeil) { for (const [i] of teile.entries()) await jeTeil(datei(name(i + 1, teile.length)), i); return []; } return teile.map((_, i) => datei(name(i + 1, teile.length))); } });
  const sicht = (t) => ({ seiten: t.seiten, kopfzeile: t.kopfzeile ?? null, pruefen: t.pruefen ?? [] });
  const einzeln = [];
  await nachtlauf({ dienste: kasse(), speicher: speicher(), name: "N", uebergeben: async () => { throw new Error("darf bei Einzelübergabe nicht gerufen werden"); },
    uebergebenEinzeln: async (_q, teil, k) => { einzeln.push(sicht(teil)); return `ID${k}`; } }).starten(quellen(["Kasse.pdf"]));
  const gemeinsam = [];
  await nachtlauf({ dienste: kasse(), speicher: speicher(), name: "N", uebergeben: async (_q, teile) => { gemeinsam.push(...teile.map(sicht)); return teile.map((_, i) => `ID${i}`); } }).starten(quellen(["Kasse.pdf"]));
  assert.deepEqual(einzeln[0].pruefen, ["Seite 2 passt evtl. zu Brief 2"], `Einzeln-Weg ohne Hinweis: ${JSON.stringify(einzeln[0])}`);
  assert.equal(einzeln[1].kopfzeile, "Jährliche Mitteilung 2023", `Einzeln-Weg ohne Kopfzeile: ${JSON.stringify(einzeln[1])}`);
  assert.deepEqual(einzeln, gemeinsam, "einzeln = gemeinsam");
  gruen("Teil für Teil übergeben: Kopfzeile „Jährliche Mitteilung 2023“ und Hinweis „Seite 2 passt evtl. zu Brief 2“ wie beim gemeinsamen Übergeben – Gegenprobe ef94e0b: beides fehlt");
}

// 2.28.122 (Klaus über HS4): Laufzeile – Phase statt „hängt?“, Stillstand nur ohne Herzschlag
{
  const { phaseText, stillText, phaseVon, dauerText } = await import("../stapel-werkzeug/aktiv-text.ts");
  const { herzschlag, letzterHerzschlag, rechnet } = await import("../stapel-werkzeug/herzschlag.ts");
  assert.equal(phaseText(phaseVon({ seite: 43, seiten: 100 }), 2 * 60000 + 5000), "liest Seite 43 … (seit 2 min)");
  assert.equal(phaseText(phaseVon({ seite: 43, seiten: 100, erkennen: true }), 3 * 60000), "erkennt Text auf Seite 43 … (seit 3 min)");
  assert.equal(phaseVon({ seite: 100, seiten: 100, speichern: { k: 4, n: 14 } }), "schreibt Brief 5 von 14");
  assert.equal(stillText(5 * 60000), "Keine Bewegung seit 5 min");
  assert.equal(dauerText(45000), "45 s");
  for (const t of [phaseText("liest Seite 1", 9e5), stillText(9e5)]) assert.ok(!/hängt/i.test(t), "das Wort „hängt“ kommt nicht vor");
  // Herzschlag: eine laufende Rechnung innerhalb ihrer Frist ist „jetzt“, danach zählt der letzte Schlag
  const vorher = Date.now(); herzschlag(); assert.ok(letzterHerzschlag() >= vorher);
  let fertig; const p = rechnet(new Promise((ok) => { fertig = ok; }), 60000);
  await new Promise((ok) => setTimeout(ok, 30)); assert.ok(Date.now() - letzterHerzschlag() < 5, "Rechnung innerhalb der Frist lebt");
  // Gegenprobe: eine Rechnung über ihrer Frist (Frist 1 ms) gilt NICHT mehr als lebendig
  const stumm = rechnet(new Promise(() => undefined), 1); void stumm; fertig(); await p;
  await new Promise((ok) => setTimeout(ok, 40)); assert.ok(Date.now() - letzterHerzschlag() >= 30, "über der eigenen Frist kein Herzschlag mehr");
  gruen("Laufzeile: „liest Seite 43 … (seit 2 min)“, „schreibt Brief 5 von 14“, „Keine Bewegung seit 5 min“, nie „hängt“; Rechnung lebt nur innerhalb ihrer Frist (Gegenprobe)");
}
{
  // 2.28.123 (Klaus 17.12.): langes Speichern ohne Seitenwechsel ist Bewegung (kein „Keine Bewegung“), jede Leistenmeldung des Dienstes auch;
  // die Zeile bekommt die Kurzform „PDF 1/1 · speichert 0/2“. Gegenprobe alter Stand (__stapelLauf122): beim Speichern kein Lebenszeichen.
  const { letzterHerzschlag } = await import("../stapel-werkzeug/herzschlag.ts");
  async function messen(alt) {
    globalThis.__stapelLauf122 = alt; globalThis.__stapelHerz = undefined;
    const zeilen = [], beimSpeichern = [];
    const nl = nachtlauf({ dienste: dienste({ seiten: 4 }), speicher: speicher(), name: "Nachtlauf", vorgang: (m) => zeilen.push(m),
      uebergeben: async (_q, t) => { // Speichern dauert: 300 ms ohne eigene Meldung
        const t0 = Date.now(); await new Promise((r) => setTimeout(r, 150)); beimSpeichern.push(letzterHerzschlag() - t0); await new Promise((r) => setTimeout(r, 150)); return t.map(() => "x"); },
      wach: async () => ({ start: async () => {}, update: async () => {}, stop: async () => {} }) });
    const vor = Date.now(); await nl.starten(quellen(["Post.pdf"]));
    globalThis.__stapelLauf122 = false;
    return { lebt: beimSpeichern[0] >= 140, zeilen, vorDienst: letzterHerzschlag() >= vor };
  }
  const neu = await messen(false), alt = await messen(true);
  assert.ok(neu.lebt, "während des Speicherns gilt die Arbeit als lebendig (Rechnung innerhalb ihrer Frist)");
  assert.ok(neu.zeilen.some((z) => z.kurz === "PDF 1/1 · speichert 0/2"), JSON.stringify(neu.zeilen.map((z) => z.kurz)));
  assert.ok(neu.zeilen.some((z) => z.kurz === "PDF 1/1 · liest S. 3/4"), "Kurzform beim Lesen");
  assert.ok(neu.zeilen.every((z) => z.fertig ? !z.kurz : true), "fertige Zeile ohne Kurzform");
  assert.ok(neu.vorDienst, "Leistenmeldungen des Dienstes zählen als Herzschlag");
  assert.ok(!alt.lebt && alt.zeilen.every((z) => !z.kurz), "Gegenprobe alter Stand: beim Speichern kein Lebenszeichen, keine Kurzform");
  gruen("langes Speichern ohne Seitenwechsel = Bewegung, Leistenmeldung = Herzschlag, Kurzform „PDF 1/1 · speichert 0/2“ / „liest S. 3/4“; Gegenprobe alter Stand rot");
}
{
  const { laufKurz, HAENGT_AB } = await import("../stapel-werkzeug/aktiv-text.ts");
  assert.equal(HAENGT_AB, 5 * 60000, "Stillstand erst nach 5 min (Klaus 17.12.)");
  assert.equal(laufKurz({ pdf: 70, pdfs: 93, speichern: { k: 2, n: 9 }, seite: 40, seiten: 40 }), "PDF 70/93 · speichert 2/9");
  assert.equal(laufKurz({ seite: 23, seiten: 40 }), "liest S. 23/40");
  assert.equal(laufKurz({ seite: 23, seiten: 40, erkennen: true }), "erkennt S. 23/40");
  gruen("Kurzform der Laufzeile: „PDF 70/93 · speichert 2/9“, „liest S. 23/40“; Stillstand erst nach 5 min");
}
{ // 2.28.125 (DO über HS5): der automatische Lauf gibt nie Titel/Datum als Vorgabe mit – die kämen im Organizer als „von dir“ an
  const { teilAus } = await import("../stapel-werkzeug/nachtlauf.ts");
  const seite = (text) => ({ text, zeilen: text.split("\n").map((t, i) => ({ text: t, y: i * 5 })), leer: false });
  const a = { seiten: [seite("Finanzamt Musterstadt\nSteuerrückstände\nMusterstadt, 17.12.2026"), seite("Seite 2")], vorschlag: [], wegGrund: {} };
  const t = teilAus(a, [[0, 1]], 0, new File(["x"], "Brief.pdf", { type: "application/pdf" }));
  assert.ok(!("titel" in t) && !("datum" in t), JSON.stringify(Object.keys(t)));
  gruen("Automatischer Lauf (teilAus): kein Titel, kein Datum am Teil – Vorgaben nur von Hand an der Schnittlinie");
}
console.log(`\nNachtlauf (2.28.120–123): ${n} grün`);
