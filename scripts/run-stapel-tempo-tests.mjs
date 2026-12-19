// 2.28.130 (HS5/Klaus 19.12.2026, Tempo: auf dem Tablet nach über 24 h erst 51 von 122 Scans, „liest S. 21/71“): der automatische Lauf
// liest jede Seite erst „Schnell“, nur schlecht gelesene Seiten einmal „Genau“ (Hybrid, Kern: `nachlesen`); er misst die Zeit je Seite
// (gleitendes Mittel) und zeigt „Rest ≈ x h“; ein laufender Lauf beginnt nach einem Update nicht neu. Lese-Dienste gestellt, alles erfunden.
//   node scripts/run-stapel-tempo-tests.mjs              → grün
//   node scripts/run-stapel-tempo-tests.mjs --gegenprobe → alter Stand (jede Seite „Genau“, `__nachtGenauAlt`; Messung je Datei neu, `__restEinseitigAlt`): muss ROT werden
const gegen = process.argv.includes("--gegenprobe");
if (gegen) { globalThis.__nachtGenauAlt = true; globalThis.__stapelGenauFolgeAlt = true; globalThis.__restEinseitigAlt = true; }
const { nachtlauf, nachtlaufText, nachtlaufKurz, restText } = await import("../stapel-werkzeug/nachtlauf.ts");
const { kurzAus } = await import("../stapel-werkzeug/aktiv-text.ts");
const { direktGenau } = await import("../stapel-werkzeug/kern/index.ts");
let gruen = 0, rot = 0;
const soll = (t, b, mehr = "") => { if (b) { gruen++; console.log(`🟢 ${t}`); } else { rot++; console.log(`🔴 ${t}${mehr ? ` – ${mehr}` : ""}`); } };
const datei = (name) => new File([name], name, { type: "application/pdf" });
const quellen = (namen) => namen.map((name) => ({ key: name, name, file: datei(name) }));
function speicher(anfang = null) { let s = anfang ? JSON.parse(JSON.stringify(anfang)) : null; return { lesen: () => (s ? JSON.parse(JSON.stringify(s)) : null), schreiben: (x) => { s = x ? JSON.parse(JSON.stringify(x)) : null; } }; }

// Gestellte Uhr und Lese-Dienste: jede Seite kostet „Schnell“ 10 s, „Genau“ 40 s (≈ 4× langsamer, ein Faden); jede 4. Seite ist schlecht gelesen
// und wird – wenn der Kern `nachlesen` bekommt und „Schnell“ gewählt ist – einmal genau nachgelesen.
let uhr = 0; const jetzt = () => uhr;
function dienste({ seiten = 8, wahl, gemerkt = {} }) {
  const protokoll = [];
  return {
    protokoll, gemerkt,
    stapelAbbrechen: () => undefined, stapelVergessen: async (f) => { delete gemerkt[f.name]; },
    stapelLesen: async (f, cb, lo = {}) => {
      const ab = gemerkt[f.name] || 0;
      for (let s = ab + 1; s <= seiten; s++) {
        cb?.(`Seite ${s} von ${seiten}`, { seite: s, n: seiten, briefe: 1 });
        const w = wahl(); const schlecht = s % 4 === 0;
        uhr += w === "genau" ? 40000 : 10000;
        let genau = w === "genau";
        if (schlecht && w !== "genau" && lo.nachlesen) { uhr += 40000; genau = true; }
        protokoll.push({ f: f.name, s, w, nachgelesen: schlecht && w !== "genau" && !!lo.nachlesen, genau });
        gemerkt[f.name] = s;
      }
      return { seiten: Array.from({ length: seiten }, () => ({ zeilen: [{ text: "Text", y: 10 }] })), vorschlag: { schnitte: new Map(), weg: new Set() }, wegGrund: {}, teile: [Array.from({ length: seiten }, (_, i) => i)] };
    },
    stapelTeilen: async (f, _a, teile, name) => teile.map((_, i) => datei(name(i + 1, teile.length))),
  };
}

let zeilen = [];
{
  let wahl = "genau"; const wahlen = [];
  uhr = 0; zeilen = [];
  const d = dienste({ seiten: 8, wahl: () => wahl });
  const nl = nachtlauf({ dienste: d, speicher: speicher(), name: "Nachtlauf", jetzt,
    lesart: { lesen: () => wahl, waehlen: (w) => { wahl = w; wahlen.push(w); } },
    vorgang: (m) => zeilen.push(m),
    uebergeben: async (q, t) => t.map((_, i) => `${q.name}#${i}`) });
  await nl.starten(quellen(["1.pdf", "2.pdf", "3.pdf"]));
  const p = d.protokoll, schnell = p.filter((x) => x.w === "schnell").length, nach = p.filter((x) => x.nachgelesen).length;
  soll("Im Lauf jede Seite erst „Schnell“ (Hybrid), danach die Wahl von vorher („Genau“)", schnell === p.length && wahlen.join(",") === "schnell,genau", `${schnell}/${p.length} schnell, Wahlen ${wahlen.join(",")}`);
  soll("Nur schlecht gelesene Seiten einmal „Genau“ nachgelesen (6 von 24)", nach === 6 && p.filter((x) => x.genau).length === 6, `${nach} nachgelesen`);
  const zeit = uhr, alt = 24 * 40000;
  soll(`Zeit höchstens halb so lang wie „jede Seite Genau“ bei jeder 4. Seite schlecht (${Math.round(zeit / 1000)} s statt ${alt / 1000} s; echte Messung: tests/ui/lesetempo-messung)`, zeit * 2 <= alt, `${zeit} ms`);
  const mitRest = zeilen.filter((m) => /Rest ≈/.test(m.text || "")), letzte = mitRest.at(-1);
  soll("Laufzeile nennt „Rest ≈ …“ (lang und kurz), sobald 3 Seiten gemessen sind", mitRest.length > 0 && /Rest ≈/.test(letzte?.kurz || "") && !/Rest ≈/.test(zeilen[0]?.text || ""), `${mitRest.length} Zeilen, letzte: ${letzte?.text} / ${letzte?.kurz}`);
  const st = nl.stand();
  soll("Nach dem Lauf: Zeit je Seite gemerkt, keine Restzeit mehr", st.msSeite > 0 && st.restMs === undefined && st.seitenJeDatei?.length === 3, JSON.stringify({ ms: st.msSeite, rest: st.restMs }));
}
{
  // Restzeit-Schätzung: Datei 2 von 5, Seite 5 von 10 gelesen (4 fertig), 12 s je Seite, frühere Dateien hatten 10 Seiten
  // → (10 − 4) + 3 × 10 = 36 Seiten × 12 s = 432 s ≈ 7 min
  const t = nachtlaufText({ nr: 2, gesamt: 5, aktuell: { name: "Scan.pdf", seite: 5, seiten: 10 }, restMs: 432000 });
  soll("„Rest ≈ 7 min“ am Ende der Laufzeile; Stunden als „3 h 10 min“, ab 10 h nur Stunden", t === "PDF 2 von 5 · Seite 5 von 10 · Scan.pdf · Rest ≈ 7 min" && restText(3 * 3600000 + 10 * 60000) === "3 h 10 min" && restText(13.6 * 3600000) === "14 h" && restText(20000) === "1 min" && /^PDF 2\/5 · liest S\. 5\/10 · Rest ≈ 7 min$/.test(nachtlaufKurz({ nr: 2, gesamt: 5, aktuell: { name: "x", seite: 5, seiten: 10 }, restMs: 432000 })), `${t} | ${restText(3 * 3600000 + 10 * 60000)} | ${restText(13.6 * 3600000)}`);
}
{
  // Ein laufender Lauf beginnt nach einem Update nicht neu: Stand PDF 51 von 122, Seite 21 von 71 gemerkt → weiter ab Seite 22, Restzeit gemerkt
  uhr = 0;
  let wahl = "schnell";
  const namen = Array.from({ length: 4 }, (_, i) => `scan_${String(i + 50).padStart(4, "0")}.pdf`);
  const sp = speicher({ v: 1, laeuft: true, angehalten: false, haltWunsch: false, gesamt: 4, nr: 2, erledigt: [], uebersprungen: 0, teile: 0, fehler: [], aktuell: { name: namen[1], seite: 21, seiten: 71 }, ordner: "Scans", bewegt: 0, msSeite: 30000, seitenJeDatei: [60] });
  const d = dienste({ seiten: 71, wahl: () => wahl, gemerkt: { [namen[1]]: 21 } });
  const nl = nachtlauf({ dienste: d, speicher: sp, name: "Nachtlauf", jetzt, lesart: { lesen: () => wahl, waehlen: (w) => { wahl = w; } },
    uebergeben: async (q, t) => t.map(() => "x"), quellen: async () => ({ name: "Scans", quellen: quellen(namen.slice(1)) }) });
  const s0 = nl.stand();
  soll("Nach dem Update: Stand bleibt (PDF 2 von 4, Seite 21 von 71, 30 s je Seite) – nichts beginnt neu", s0.nr === 2 && s0.aktuell?.seite === 21 && s0.msSeite === 30000 && s0.laeuft === true, JSON.stringify(s0));
  await nl.weiterWennOffen(); while (nl.laeuft()) await new Promise((r) => setTimeout(r, 5));
  const erste = d.protokoll[0];
  soll("Weiter ab Seite 22 der aktuellen Datei", erste?.f === namen[1] && erste?.s === 22, JSON.stringify(erste));
}
{
  // Hybrid passt sich an (Kern `direktGenau`): 12 schlecht gescannte Seiten – nach 2 schlechten in Folge gleich „Genau“, jede 4. Seite wieder erst „Schnell“.
  // Kosten: Schnell 10 s, Genau 40 s. Ohne Anpassung liest der Lauf jede schlechte Seite zweimal (12 × 50 s = 600 s, 1,25× „nur Genau“ = 480 s).
  const plan = (schlecht) => { let folge = 0, seit = 0, t = 0; const art = [];
    for (const b of schlecht) { if (direktGenau(folge, seit)) { t += 40; seit++; art.push("G"); } else { t += 10; seit = 0; folge = b ? folge + 1 : 0; if (b) { t += 40; art.push("S+G"); } else art.push("S"); } }
    return { t, art: art.join(" ") }; };
  const alle = plan(Array(12).fill(true)), gut = plan(Array(12).fill(false));
  soll(`Ganz schlecht: nach 2 schlechten Seiten gleich „Genau“ – ${alle.t} s statt 600 s, höchstens 10 % über „nur Genau“ (480 s)`, alle.t <= 528 && /^S\+G S\+G G G G S\+G G G G S\+G/.test(alle.art), alle.art);
  soll("Gut gescannt: nur „Schnell“, nie „Genau“", gut.t === 120 && !/G/.test(gut.art), gut.art);
}
{ // Lauter einseitige Scans (Fund DO-125 19.12.): die Zeit je Seite wird über den Wechsel zur nächsten Datei gemessen → „Rest ≈“ erscheint
  uhr = 0; const z1 = []; let w1 = "schnell";
  const d1 = dienste({ seiten: 1, wahl: () => w1 });
  const nl1 = nachtlauf({ dienste: d1, speicher: speicher(), name: "Nachtlauf", jetzt, lesart: { lesen: () => w1, waehlen: (w) => { w1 = w; } },
    vorgang: (m) => z1.push(m), uebergeben: async (q, t) => t.map((_, i) => `${q.name}#${i}`) });
  await nl1.starten(quellen(Array.from({ length: 12 }, (_, i) => `e${i + 1}.pdf`)));
  const r1 = z1.filter((m) => /Rest ≈/.test(m.text || ""));
  soll(`Einseitige Scans: „Rest ≈ …“ erscheint (12 PDF zu je 1 Seite, 10 s je Seite; ${r1.length} Zeilen mit Restzeit)`, r1.length > 0 && /Rest ≈ 1 min/.test(r1[0].text), r1[0]?.text || z1.at(-1)?.text);
}
soll("Kurzform aus dem langen Wortlaut behält die Restzeit (Organizer-Laufzeile)", kurzAus("PDF 51 von 122 · Seite 21 von 71 · scan.pdf · Rest ≈ 9 h 15 min") === "PDF 51/122 · liest S. 21/71 · Rest ≈ 9 h 15 min" && kurzAus("PDF 2 von 5 · Seite 1 von 3 · a.pdf") === "PDF 2/5 · liest S. 1/3");
console.log(`\n${gruen} grün, ${rot} rot (Lesetempo 2.28.130${gegen ? ", Gegenprobe" : ""})`);
process.exit(rot ? 1 : 0);
