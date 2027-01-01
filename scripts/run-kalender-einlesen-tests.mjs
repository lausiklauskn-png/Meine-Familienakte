// Stufe D (Plan 08.11.2026): Termine aus dem Kalender einlesen – reine Regeln.
const assert = (await import("node:assert/strict")).default;
const e = await import("../lib/kalender-einlesen.ts");
const k = await import("../lib/kalender.ts");
let n = 0;
const gruen = (text) => { n++; console.log(`🟢 ${text}`); };
const frist = (id, data, extra = {}) => ({ id, recordType: "deadline", createdAt: "2026-11-01T08:00:00Z", updatedAt: "2026-11-01T08:00:00Z", status: "offen", source: null, notes: null, data, ...extra });
const termin = (eintragId, titel, beginn, extra = {}) => ({ eintragId, kalenderId: "primary", titel, beginn, ende: null, ganztags: false, ...extra });

// Felder in Ortszeit; ganztägig ohne Uhrzeit.
{
  const f = e.felderAus(termin("1", "Zahnarzt", "2026-11-20T13:30:00.000Z"));
  const d = new Date("2026-11-20T13:30:00.000Z");
  assert.equal(f.dueAt, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  assert.equal(f.dueTime, `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
  assert.deepEqual(e.felderAus(termin("2", "Urlaub", "2026-12-24", { ganztags: true })), { title: "Urlaub", dueAt: "2026-12-24", dueTime: null, bisTag: null, endeZeit: null });
  assert.equal(e.felderAus(termin("3", "   ", "2026-12-24", { ganztags: true })).title, "Termin");
  gruen("Fremder Termin → Frist: Datum und Uhrzeit in Ortszeit, ganztägig ohne Uhrzeit, leerer Titel wird „Termin“");
}

// Neue fremde Termine werden angelegt; eigene Einträge der Akte übersprungen.
{
  const eigen = frist("FRI-000001", { title: "Antwort Krankenkasse", dueAt: "2026-11-20", kalenderEintragen: true, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "ev1", stand: "x", am: "t" }] });
  const plan = e.einlesePlan([eigen], [
    termin("ev1", "Antwort Krankenkasse", "2026-11-20T08:00:00Z"),
    termin("g2", "Elternabend", "2026-11-25T18:00:00Z"),
    termin("g3", "Irgendwas", "2026-11-26T18:00:00Z", { uid: `${k.kalenderUid(eigen)}` }),
    termin("g4", "Aus der App", "2026-11-27T18:00:00Z", { beschreibung: "Aus der Familienakte (FRI-000009)." }),
    termin("g5", "Mit Vermerk", "2026-11-28T18:00:00Z", { familienakte: "fa-x@familienakte" }),
    termin("g6", "Schon weg", "2026-11-29T18:00:00Z", { geloescht: true }),
  ], "google", { heute: "2026-11-15" });
  assert.deepEqual(plan.map((s) => s.art), ["eigener", "anlegen", "eigener", "eigener", "eigener"]);
  assert.equal(plan[1].felder.title, "Elternabend");
  // 2.28.162: was ein anderes Gerät eingetragen hat, wird nicht geholt, aber gezählt
  const dort = { ...eigen, id: "FRI-000077", createdAt: "2026-11-01T00:00:00Z" }, mit = (r) => termin("g7", "x", "2026-11-28T18:00:00Z", { beschreibung: `Aus der Familienakte (FRI). Kennung ${k.fristKennungen(r)[0]}` });
  assert.equal(e.einlesePlan([eigen], [mit(dort)], "google")[0].woanders, true); assert.equal(e.einlesePlan([eigen], [mit(eigen)], "google")[0].woanders, undefined);
  gruen("Neuer fremder Termin wird angelegt; eigene Einträge (Zuordnung, UID, Beschreibung, Vermerk) und gelöschte Unbekannte übersprungen");
}

// 2.28.163: Familienakte, Private Akte und Private Brain holen die Termine der jeweils anderen, aber nie die eigenen (Klaus 01.01.2027). GEGEN=1: alle schreiben wieder denselben Satz → rot · GEGEN=3: der Eintrag der Schwester-App gilt wieder als Herkunft der eigenen Frist → rot
{
  const g = await import("../lib/kalender-geraet.ts"), apps = ["familienakte", "private-akte", "private-brain"]; if (process.env.GEGEN === "1") globalThis.__herkunftAlt = true;
  const meins = { ...frist("FRI-000123", { title: "Zahnarzt", dueAt: "2026-11-27", dueTime: "18:00", kalenderEintragen: true }), createdAt: "2026-11-01T00:00:00Z" };
  for (const von of apps) for (const zu of apps) for (const schutz of [false, true]) {
    g.kalenderAppSetzen(von); const e1 = k.kalenderEintrag(meins, { mitKennung: true, geschuetzt: schutz }), imKal = (x = {}) => termin("g1", e1.titel, e1.beginn, { beschreibung: e1.beschreibung, uid: e1.uid, familienakte: e1.uid, ...x });
    g.kalenderAppSetzen(zu); const plan = e.einlesePlan([], [imKal()], "google", { heute: "2026-11-15" });
    assert.equal(plan[0].art, von === zu ? "eigener" : "anlegen", `${von} → ${zu}`); if (von === zu) assert.equal(plan[0].woanders, true); else assert.equal(plan[0].felder.title, e1.titel);
    // geholt und danach noch einmal gelesen: derselbe Termin, kein zweiter
    if (von !== zu) { const da = e.quelleAus(imKal(), "google", plan[0].felder, "My calendar"); assert.deepEqual(e.einlesePlan([frist("FRI-000900", { ...plan[0].felder, kalenderEintragen: true, kalenderQuelle: da })], [imKal()], "google", { heute: "2026-11-15" }).map((s) => s.art), ["gleich"]); }
  }
  // Derselbe Termin in beiden Akten, jede mit eigenem Eintrag: Ändern und Erledigen gehen weiter hinaus (Fund der Notizblock-Sitzung). GEGEN=2 → rot
  if (process.env.GEGEN === "2") globalThis.__doppeltAlt = globalThis.__schwesterAlt = true;
  g.kalenderAppSetzen("private-akte"); const pa = k.kalenderEintrag(meins, {}); g.kalenderAppSetzen("familienakte"); const fa = k.kalenderEintrag(meins, {});
  const beide = { ...meins, data: { ...meins.data, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "mein", stand: fa.stand, satz: fa.satz, am: "t" }] } }, holen = e.einlesePlan([beide], [termin("mein", fa.titel, fa.beginn, { beschreibung: fa.beschreibung }), termin("fremd", pa.titel, pa.beginn, { beschreibung: pa.beschreibung })], "google", { heute: "2026-11-15" });
  assert.deepEqual(holen.map((s) => s.art), ["eigener", "gleich"]); const ziel = { anbieter: "google", kalenderId: "primary" };
  assert.deepEqual(k.abgleichPlan([beide], ziel, {}).map((s) => s.art), ["gleich"]); assert.deepEqual(k.abgleichPlan([{ ...beide, data: { ...beide.data, dueTime: "19:00" } }], ziel, {}).map((s) => s.art), ["aendern"]); assert.deepEqual(k.abgleichPlan([{ ...beide, status: "erledigt" }], ziel, {}).map((s) => s.art), ["entfernen"]);
  // Geräte gemischt alt und neu (Fund HS-WPP 01.01.2027): der alte Satz steht vorn (daran sucht die ältere Fassung), und der gemerkte Stand ist derselbe wie bei ihr, sonst schrieben beide im Wechsel endlos
  for (const mitKennung of [true, false]) { const neu = k.kalenderEintrag(meins, { mitKennung }); globalThis.__herkunftAlt = true; const alt = k.kalenderEintrag(meins, { mitKennung }); globalThis.__herkunftAlt = process.env.GEGEN === "1"; assert.ok(neu.beschreibung.startsWith(alt.beschreibung) && neu.beschreibung !== alt.beschreibung && neu.beschreibung.endsWith("Aus Meiner Familienakte"), neu.beschreibung); assert.equal(neu.stand, alt.stand); assert.equal(k.kennungAus(neu.beschreibung), k.kennungAus(alt.beschreibung)); }
  const vonAlt = { ...beide, data: { ...beide.data, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "mein", stand: fa.stand, am: "t" }] } }, einmal = k.abgleichPlan([vonAlt], ziel, {}); assert.deepEqual(einmal.map((s) => s.art), ["aendern"], "einmal mit dem neuen Satz"); assert.deepEqual(k.abgleichPlan([{ ...vonAlt, data: { ...vonAlt.data, kalender: [{ ...vonAlt.data.kalender[0], stand: einmal[0].eintrag.stand, satz: einmal[0].eintrag.satz }] } }], ziel, {}).map((s) => s.art), ["gleich"], "danach Ruhe");
  // Eigene Frist OHNE Kalendereintrag: der Eintrag der Schwester wird nie ihre Herkunft (sonst archivierte deren „erledigt“ sie), auch ohne Uhrzeit (dort 9 Uhr); erledigt bleibt erledigt. Ein Termin, der selbst aus dem Kalender kam, bekommt dagegen seine Nummer
  if (process.env.GEGEN === "3") globalThis.__schwesterAlt = true;
  for (const zeit of ["18:00", null]) { const f = { ...meins, data: { title: "Zahnarzt", dueAt: "2026-11-27", ...(zeit ? { dueTime: zeit } : {}) } }; g.kalenderAppSetzen("private-akte"); const s = k.kalenderEintrag({ ...f, id: "FRI-000700" }, { mitKennung: true }), dort = termin("schwester", s.titel, s.beginn, { beschreibung: s.beschreibung }); g.kalenderAppSetzen("familienakte");
    const art = (r) => e.einlesePlan([r], [dort], "google", { heute: "2026-11-15" }).map((x) => x.art); assert.deepEqual(art(f), ["gleich"], `offen ${zeit}`); assert.deepEqual(art({ ...f, status: "erledigt" }), ["erledigt"], `erledigt ${zeit}`); assert.deepEqual(art({ ...f, source: "Kalender: Familie" }), ["doppelt"], `geholt ${zeit}`); }
  gruen("Zwei Fassungen nebeneinander: einmal neuer Satz, dann Ruhe; der Eintrag der Schwester-App wird nie Herkunft einer eigenen Frist");
  // „Privat“ bleibt in der App, auch mit gesetztem Haken (Fund HS-WPP 01.01.2027); stand er schon im Kalender, geht er dort weg. GEGEN=4 → rot
  if (process.env.GEGEN === "4") globalThis.__privatAlt = true;
  { const p = { ...meins, data: { ...meins.data, privat: true } }, dort = { ...p, data: { ...p.data, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "p", stand: "x", am: "t" }] } }; assert.deepEqual(k.abgleichPlan([p], ziel, {}), []); assert.deepEqual(k.abgleichPlan([dort], ziel, {}).map((s) => s.art), ["entfernen"]); assert.deepEqual(k.abgleichPlan([meins], ziel, {}).map((s) => s.art), ["anlegen"]); 
    const q = e.quelleAus(termin("q1", "Zahnarzt", "2026-11-27T18:00:00"), "google", { title: "Zahnarzt", dueAt: "2026-11-27", dueTime: "18:00" }), mitQ = { ...p, data: { ...p.data, kalenderQuelle: q, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "q1", stand: "x", am: "t" }, { anbieter: "google", kalenderId: "primary", eintragId: "eigen", stand: "x", am: "t" }] } }; assert.deepEqual(k.abgleichPlan([mitQ], ziel, {}).filter((s) => s.art === "entfernen").map((s) => s.zuordnung.eintragId), ["eigen"], "der des Nutzers bleibt"); gruen("Private Termine gehen in keinen Kalender"); }
  // Einträge von vor dem Update bleiben geschützt, in jeder App
  for (const zu of apps) { g.kalenderAppSetzen(zu); assert.equal(e.einlesePlan([], [termin("g2", "Alt", "2026-11-27T18:00:00Z", { beschreibung: "Aus der Familienakte (FRI-000009). Kennung 0123456789abcdef" })], "google", { heute: "2026-11-15" })[0].art, "eigener"); }
  g.kalenderAppSetzen("familienakte"); gruen("Familienakte, Private Akte und Private Brain holen die Termine der anderen, nie die eigenen; ältere Einträge bleiben geschützt");
}

// Wiedererkennen an der Quelle: nur Kalender geändert → ändern; nur Akte → gleich (geht beim Hinausschreiben); beide → Frage; gelöscht → archivieren.
{
  const t0 = termin("g2", "Elternabend", "2026-11-25T18:00:00Z");
  const felder = e.felderAus(t0);
  const q = e.quelleAus(t0, "google", felder, "Familie");
  const rec = frist("FRI-000002", { ...felder, kalenderEintragen: true, kalenderQuelle: q, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "g2", stand: q.stand, am: q.am }] });
  assert.deepEqual(e.einlesePlan([rec], [t0], "google").map((s) => s.art), ["gleich"]);
  const t1 = { ...t0, titel: "Elternabend Klasse 3", geaendert: "2026-11-10T10:00:00Z" };
  const p1 = e.einlesePlan([rec], [t1], "google"); assert.equal(p1[0].art, "aendern"); assert.equal(p1[0].felder.title, "Elternabend Klasse 3");
  const recLokal = { ...rec, data: { ...rec.data, title: "Elternabend (verschoben)" }, updatedAt: "2026-11-09T10:00:00Z" };
  assert.deepEqual(e.einlesePlan([recLokal], [t0], "google").map((s) => s.art), ["gleich"], "nur hier geändert → nichts einlesen");
  const p2 = e.einlesePlan([recLokal], [t1], "google"); assert.equal(p2[0].art, "konflikt"); assert.equal(p2[0].vorschlag, "dort", "jüngere Änderung vorgeschlagen");
  const p3 = e.einlesePlan([rec], [{ ...t0, geloescht: true }], "google"); assert.equal(p3[0].art, "archivieren");
  assert.deepEqual(e.einleseZaehlung([...p1, ...p2, ...p3]), { anlegen: 0, aendern: 1, archivieren: 1, konflikte: 1, gleich: 0, eigene: 0, doppelt: 0, ergaenzen: 0, erledigt: 0 });
  gruen("Quelle wiedererkannt: Kalender geändert → ändern, Akte geändert → nichts, beide → Frage (jüngere vorgeschlagen), gelöscht → archivieren");
}

// Hinausschreiben (lib/kalender abgleichPlan): eingelesene Termine werden nie entfernt; eine Änderung in der Akte geht nur mit Titel und Zeit zurück.
{
  const t0 = termin("g2", "Elternabend", "2026-11-25T18:00:00Z");
  const felder = e.felderAus(t0); const q = e.quelleAus(t0, "google", felder, "Familie");
  const rec = frist("FRI-000002", { ...felder, kalenderEintragen: true, kalenderQuelle: q, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "g2", stand: "irgendwas", am: q.am }] });
  const ziel = { anbieter: "google", kalenderId: "arbeit" };
  assert.deepEqual(k.abgleichPlan([rec], ziel).map((s) => s.art), ["gleich"], "unverändert: nichts, auch wenn der Stand-Hash nicht passt");
  assert.deepEqual(k.abgleichPlan([{ ...rec, status: "erledigt" }], ziel).map((s) => s.art), ["gleich"], "erledigt löscht den Termin des Nutzers nicht");
  const plan = k.abgleichPlan([{ ...rec, data: { ...rec.data, title: "Elternabend 19 Uhr" } }], ziel);
  assert.equal(plan[0].art, "aendern"); assert.equal(plan[0].kalenderId, "primary", "in seinem Kalender, nicht im Zielkalender der Einstellung");
  assert.equal(plan[0].eintrag.quelle, true);
  const g = k.googleEreignis(plan[0].eintrag); assert.deepEqual(Object.keys(g).sort(), ["end", "start", "summary"]);
  const m = k.graphEreignis(plan[0].eintrag); assert.deepEqual(Object.keys(m).sort(), ["end", "isAllDay", "start", "subject"]);
  const d = k.geraetEreignis(plan[0].eintrag, "Europe/Berlin"); assert.deepEqual(Object.keys(d).sort(), ["beginn", "ende", "ganztags", "titel", "zeitzone"]);
  gruen("Hinausschreiben: eingelesener Termin wird nie entfernt; Änderung geht nur mit Titel und Zeit zurück (Google, Microsoft, Gerät)");
  // Nach dem Hinausschreiben trägt die Zuordnung den Stand des Eintrags (wie kalenderAbgleichen ihn vermerkt): Ruhe.
  const geaendert = { ...rec, data: { ...rec.data, title: "Elternabend 19 Uhr" } };
  const vermerkt = { ...geaendert, data: { ...geaendert.data, kalender: k.zuordnungSetzen(geaendert.data.kalender, { anbieter: "google", kalenderId: "primary", eintragId: "g2", stand: plan[0].eintrag.stand, am: q.am }, { anbieter: "google", kalenderId: "primary" }) } };
  assert.deepEqual(k.abgleichPlan([vermerkt], ziel).map((s) => s.art), ["gleich"], "derselbe Stand wird nicht noch einmal hinausgeschrieben");
  assert.deepEqual(k.abgleichPlan([{ ...vermerkt, data: { ...vermerkt.data, title: "Elternabend 20 Uhr" } }], ziel).map((s) => s.art), ["aendern"], "eine weitere Änderung geht wieder hinaus");
  gruen("Hinausschreiben: ein geänderter eingelesener Termin geht einmal zurück, nicht endlos");
}

// Brief 2026-12-08 Punkt 18 (Klaus 07.12.: „bis“-Datum fehlt, Balken nicht durchgehend): das Ende kommt mit.
{
  const ortsTag = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const ortsUhr = (iso) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  // ganztags 24.–26.12.: Anbieter liefert Ende = 27.12. (Tag danach)
  const g = e.felderAus(termin("m1", "Urlaub", "2026-12-24", { ganztags: true, ende: "2026-12-27" }));
  assert.equal(g.bisTag, "2026-12-26"); assert.equal(g.endeZeit, null);
  // ganztags ein Tag: Ende = Folgetag → kein „bis“
  assert.equal(e.felderAus(termin("m2", "Feiertag", "2026-12-25", { ganztags: true, ende: "2026-12-26" })).bisTag, null);
  // über Monatsgrenze
  assert.equal(e.felderAus(termin("m3", "Reise", "2026-12-30", { ganztags: true, ende: "2027-01-03" })).bisTag, "2027-01-02");
  // mit Uhrzeit, mehrtägig
  const b = "2026-12-10T08:00:00.000Z", en = "2026-12-12T15:30:00.000Z";
  const m = e.felderAus(termin("m4", "Seminar", b, { ende: en }));
  assert.equal(m.bisTag, ortsTag(en)); assert.equal(m.endeZeit, ortsUhr(en));
  // mit Uhrzeit, ein Tag: nur Ende-Uhrzeit
  const k1 = e.felderAus(termin("m5", "Arzt", "2026-12-10T08:00:00.000Z", { ende: "2026-12-10T09:15:00.000Z" }));
  assert.equal(k1.bisTag, ortsTag("2026-12-10T09:15:00.000Z") > ortsTag("2026-12-10T08:00:00.000Z") ? ortsTag("2026-12-10T09:15:00.000Z") : null); assert.equal(k1.endeZeit, ortsUhr("2026-12-10T09:15:00.000Z"));
  gruen("18: Ende → „bis“-Tag (ganztags minus ein Tag) und Ende-Uhrzeit; ein Tag ohne „bis“");

  // Schon geholter Termin ohne Ende (bis 2.28.103): gleicher Stand beim Anbieter → nur Ende nachtragen, einmal.
  const t = termin("m6", "Urlaub", "2026-12-24", { ganztags: true, ende: "2026-12-27" });
  const felder = e.felderAus(t);
  const alt = frist("FRI-000050", { title: "Urlaub", dueAt: "2026-12-24", kalenderQuelle: e.quelleAus(t, "google", { title: "Urlaub", dueAt: "2026-12-24", dueTime: null }) });
  const p1 = e.einlesePlan([alt], [t], "google");
  assert.deepEqual(p1.map((s) => s.art), ["ergaenzen"]); assert.equal(p1[0].felder.bisTag, "2026-12-26");
  assert.equal(e.einleseZaehlung(p1).ergaenzen, 1);
  const neu = { ...alt, data: { ...alt.data, bisTag: "2026-12-26" } };
  assert.deepEqual(e.einlesePlan([neu], [t], "google").map((s) => s.art), ["gleich"], "nach dem Nachtrag kein zweites Mal");
  // Eigenes „bis“ in der Akte wird nicht überschrieben
  const eigen = { ...alt, data: { ...alt.data, bisTag: "2026-12-31" } };
  assert.deepEqual(e.einlesePlan([eigen], [t], "google").map((s) => s.art), ["gleich"]);
  assert.equal(felder.bisTag, "2026-12-26");
  gruen("18: schon geholte Termine bekommen das fehlende Ende einmal nachgetragen; ein eigenes „bis“ bleibt");

  // Rückweg: Termin mit „bis“ geht mit dem richtigen Ende hinaus (nicht 30 Minuten).
  const raus = k.kalenderEintrag(frist("FRI-000051", { title: "Seminar", dueAt: "2026-12-10", dueTime: "09:00", bisTag: "2026-12-12", endeZeit: "16:30" }));
  const ende = new Date(raus.ende);
  assert.equal(`${ende.getFullYear()}-${String(ende.getMonth() + 1).padStart(2, "0")}-${String(ende.getDate()).padStart(2, "0")} ${String(ende.getHours()).padStart(2, "0")}:${String(ende.getMinutes()).padStart(2, "0")}`, "2026-12-12 16:30");
  gruen("18: Rückweg – Termin mit „bis“ geht mit dem echten Ende in den Kalender");
}

{ // 2.28.124: stilles Holen ohne Änderung meldet sich nicht („Kalender geholt: 0 neu … 0 archiviert“)
  const null0 = { angelegt: 0, geaendert: 0, archiviert: 0, konflikteDort: 0, konflikteHier: 0, doppelt: 0, ergaenzt: 0, erledigt: 0 };
  assert.equal(e.einleseGeaendert(null0), false); assert.equal(e.einleseGeaendert({ ...null0, geaendert: 1 }), true);
  globalThis.__kalenderNullAlt = true; assert.equal(e.einleseGeaendert(null0), true); delete globalThis.__kalenderNullAlt;
  n++; console.log("🟢 Kalender geholt ohne Änderung: keine grüne Meldung; mit Änderung schon; Gegenprobe alter Stand meldet 0 neu");
}
// 2.28.137 (Gerätefund Klaus 22.12.2026: „Abgehaktes kommt wieder“): Serien im Gerätekalender, Umhängen, nur im Fenster löschen, eigene Änderung ohne Frage.
{
  const ms = (tag) => Date.parse(`${tag}T16:00:00.000Z`), folge = (tag, titel = "Turnen", basis = "12") => ({ eintragId: `${basis}#${ms(tag)}`, kalenderId: "3", titel, beginn: `${tag}T16:00:00.000Z`, ende: `${tag}T17:00:00.000Z`, ganztags: false });
  const heute = "2026-12-22", tage = ["2026-12-01", "2026-12-08", "2026-12-15", "2026-12-22", "2026-12-29", "2027-01-05"], serie = tage.map((t) => folge(t));
  const alsFrist = (id, t, extra = {}) => { const f = e.felderAus(t), q = e.quelleAus(t, "geraet", f, "Familie"); return frist(id, { ...f, kalenderEintragen: true, kalenderQuelle: q, kalender: [{ anbieter: "geraet", kalenderId: "3", eintragId: t.eintragId, stand: q.stand, am: "t" }] }, extra); };
  const plan = (recs, termine, o = {}) => e.einlesePlan(recs, termine, "geraet", { heute, ...o });
  // neu: heute und künftige Folgen je ein Eintrag, vergangene nicht nachträglich als offen
  assert.deepEqual(plan([], serie).map((s) => [s.art, s.felder.dueAt]), [["anlegen", "2026-12-22"], ["anlegen", "2026-12-29"], ["anlegen", "2027-01-05"]]);
  const da = tage.slice(3).map((t, i) => alsFrist(`FRI-00001${i}`, folge(t))); da[0].status = "erledigt";
  assert.ok(plan(da, serie).every((s) => s.art === "gleich"), "nochmal holen ändert nichts, Abgehaktes bleibt");
  // alter Bestand: EIN Datensatz mit der bloßen EVENT_ID
  const alt = (id, tag, status) => alsFrist(id, { ...folge(tag), eintragId: "12" }, { status });
  const offen = plan([alt("FRI-000020", "2026-12-29", "offen")], serie); assert.deepEqual(offen.map((s) => [s.art, s.felder.dueAt]), [["anlegen", "2026-12-22"], ["umhaengen", "2026-12-29"], ["anlegen", "2027-01-05"]]);
  const fertig = plan([alt("FRI-000021", "2027-01-05", "erledigt")], serie); assert.deepEqual(fertig.map((s) => [s.art, s.felder.dueAt, !!s.tag]), [["umhaengen", "2026-12-22", true], ["anlegen", "2026-12-29", false], ["anlegen", "2027-01-05", false]], "abgehakt und in die Zukunft gesprungen → letzte Folge bis heute");
  // neue Kennung beim Anbieter (Konto neu eingerichtet): derselbe Datensatz, Stand bleibt, nichts wird archiviert
  const einzel = { eintragId: "50", kalenderId: "3", titel: "Zahnarzt", beginn: "2026-12-30T09:00:00.000Z", ende: null, ganztags: false }, neu = { ...einzel, eintragId: "81" }, fenster = { von: new Date("2026-11-22"), bis: new Date("2027-12-22") };
  for (const status of ["offen", "erledigt"]) { const r = alsFrist("FRI-000030", einzel, { status }); assert.deepEqual(plan([r], [neu, ...e.fehlendeTermine([r], [neu], "geraet", "3", fenster)]).map((s) => [s.art, s.recordId]), [["umhaengen", "FRI-000030"]]); }
  // gelöscht gilt nur, was im gelesenen Fenster fehlt
  const weg = (tag) => e.fehlendeTermine([alsFrist("FRI-000040", { ...einzel, beginn: `${tag}T09:00:00.000Z` })], [], "geraet", "3", fenster).length;
  assert.deepEqual(["2026-10-01", "2026-12-30", "2028-02-01"].map(weg), [0, 1, 0]);
  // eigene Änderung kommt zurück: hier und dort gleich → keine Frage
  const g = termin("g9", "Elternabend", "2026-12-29T18:00:00Z"), rg = frist("FRI-000050", { ...e.felderAus({ ...g, titel: "Elternabend Aula" }), kalenderQuelle: e.quelleAus(g, "google", e.felderAus(g)) });
  const still = e.einlesePlan([rg], [{ ...g, titel: "Elternabend Aula" }], "google"); assert.deepEqual([still[0].art, still[0].still], ["aendern", true]); assert.equal(e.einleseZaehlung(still).aendern, 0);
  // zweimal hier geändert, ohne dazwischen zu holen (Rückschritt aus #470, Fund Private Brain Pro): die erste Änderung kommt zurück – keine fremde, keine Frage, die zweite geht hinaus
  {
    const g2 = termin("g11", "Elternabend", "2026-12-29T18:00:00Z", { ende: "2026-12-29T20:00:00Z" }), f0 = e.felderAus(g2), ziel = { anbieter: "google", kalenderId: "primary" };
    const basis = frist("FRI-000051", { ...f0, title: "Elternabend Aula", kalenderEintragen: true, kalenderQuelle: e.quelleAus(g2, "google", f0), kalender: [{ ...ziel, eintragId: "g11", stand: "alt", am: "" }] });
    const raus1 = k.abgleichPlan([basis], ziel)[0]; assert.equal(raus1.art, "aendern");
    const nach1 = { ...basis.data, kalender: [{ ...ziel, eintragId: "g11", stand: raus1.eintrag.stand, am: "" }], kalenderQuelle: { ...basis.data.kalenderQuelle, standLokal: e.lokalStand(e.lokaleFelder(basis)), geschrieben: e.zeitStand(raus1.eintrag) } };
    const zwei = { ...basis, data: { ...nach1, title: "Elternabend Aula 2" } };
    // derselbe Zeitpunkt in anderer Schreibweise des Anbieters
    const dort1 = { ...g2, titel: raus1.eintrag.titel, beginn: "2026-12-29T19:00:00+01:00", ende: "2026-12-29T21:00:00+01:00", geaendert: "2026-12-22T10:00:00Z" };
    assert.deepEqual(e.einlesePlan([zwei], [dort1], "google").map((s) => s.art), ["gleich"]);
    assert.deepEqual(k.abgleichPlan([zwei], ziel).map((s) => [s.art, s.eintrag?.titel]), [["aendern", "Elternabend Aula 2"]]);
    // wirklich dort geändert (Titel, Beginn oder nur das Ende): weiter eine Frage
    for (const x of [{ titel: "Elternabend Turnhalle" }, { beginn: "2026-12-29T18:30:00Z" }, { ende: "2026-12-29T21:30:00Z" }]) assert.deepEqual(e.einlesePlan([zwei], [{ ...dort1, ...x }], "google").map((s) => s.art), ["konflikt"], JSON.stringify(x));
    // ganztägig ebenso
    const u = termin("g12", "Urlaub", "2026-12-24", { ganztags: true, ende: "2026-12-27" }), fu = e.felderAus(u), r1 = frist("FRI-000061", { ...fu, title: "Urlaub A", kalenderEintragen: true, kalenderQuelle: e.quelleAus(u, "google", fu), kalender: [{ ...ziel, eintragId: "g12", stand: "alt", am: "" }] }), w = k.abgleichPlan([r1], ziel)[0].eintrag;
    const r2 = { ...r1, data: { ...r1.data, title: "Urlaub B", kalenderQuelle: { ...r1.data.kalenderQuelle, geschrieben: e.zeitStand(w), standLokal: e.lokalStand(e.lokaleFelder(r1)) } } };
    assert.deepEqual(e.einlesePlan([r2], [{ ...u, titel: "Urlaub A" }], "google").map((s) => s.art), ["gleich"]);
    globalThis.__kalenderEigeneAlt = true; assert.deepEqual(e.einlesePlan([zwei], [dort1], "google").map((s) => s.art), ["konflikt"]); delete globalThis.__kalenderEigeneAlt;
    gruen("Zweimal hier geändert ohne Holen: keine Frage, die zweite Änderung geht hinaus; fremde Änderung fragt weiter; Gegenprobe Stand #470 fragt fälschlich");
  }
  // ganztägig bleibt ganztägig (Google, Microsoft, Gerät)
  const ur = termin("g10", "Urlaub", "2026-12-24", { ganztags: true, ende: "2026-12-27" }), uf = e.felderAus(ur), uq = e.quelleAus(ur, "google", uf), ru = frist("FRI-000060", { ...uf, title: "Urlaub Nordsee", kalenderEintragen: true, kalenderQuelle: uq, kalender: [{ anbieter: "google", kalenderId: "primary", eintragId: "g10", stand: uq.stand, am: "t" }] });
  const ue = k.abgleichPlan([ru], { anbieter: "google", kalenderId: "primary" })[0].eintrag;
  assert.deepEqual(k.googleEreignis(ue), { summary: "Urlaub Nordsee", start: { date: "2026-12-24", dateTime: null }, end: { date: "2026-12-27", dateTime: null } });
  assert.equal(k.graphEreignis(ue).isAllDay, true); assert.deepEqual([k.geraetEreignis(ue, "Europe/Berlin").ganztags, k.geraetEreignis(ue, "Europe/Berlin").ende], [true, Date.UTC(2026, 11, 27)]);
  gruen("Serie: je Folge ein Eintrag, Abgehaktes bleibt; alter Bestand wird umgehängt; neue Kennung behält den Stand; gelöscht nur im Fenster; eigene Änderung ohne Frage; ganztägig bleibt ganztägig");
  // Gegenprobe alter Stand: alle Folgen unter einer Kennung, der abgehakte Datensatz springt
  globalThis.__kalenderSerieAlt = true;
  const altPlan = plan([alt("FRI-000021", "2026-12-22", "erledigt")], serie.map((t) => ({ ...t, eintragId: "12" })));
  assert.ok(altPlan.filter((s) => s.art === "aendern").length >= 4, JSON.stringify(altPlan.map((s) => s.art)));
  assert.equal(e.fehlendeTermine([alsFrist("FRI-000040", { ...einzel, beginn: "2028-02-01T09:00:00.000Z" })], [], "geraet", "3", fenster).length, 1);
  delete globalThis.__kalenderSerieAlt;
  gruen("Gegenprobe alter Stand: ein Datensatz für die ganze Serie springt auf andere Folgen; ein nicht gelesener Termin galt als gelöscht");
}

// 2.28.143 (vier Funde der Privaten Akte, nachgestellt am 24.12.: „Frist · überfällig · 17.12.“): Vergangenes, falsche Art, laufende mehrtägige, doppelt aus zwei Kalendern
{
  const { buildScheduleItems } = await import("../lib/family-reminders.ts"), { buildFamilyCockpit } = await import("../lib/family-cockpit.ts"), K = await import("../lib/kalender.ts");
  const heute = "2026-12-24", now = new Date(2026, 11, 24, 10), mit = (schalter, fn) => { globalThis[schalter] = true; try { return fn(); } finally { delete globalThis[schalter]; } };
  const arten = (l, o = {}) => e.einlesePlan([], l, "geraet", { heute, ...o }).map((x) => x.art);
  const vorbei = termin("v1", "Elternabend Probeschule", "2026-12-17T18:00:00Z"), lauf = termin("v2", "Urlaub Probe", "2026-12-17", { ganztags: true, ende: "2026-12-29" }), zuEnde = termin("v3", "Messe Probe", "2026-12-10", { ganztags: true, ende: "2026-12-13" }), heutiger = termin("v4", "Heute Probe", "2026-12-24", { ganztags: true });
  assert.deepEqual(arten([vorbei]), []); assert.deepEqual(arten([zuEnde]), []); assert.deepEqual(arten([lauf, heutiger]), ["anlegen", "anlegen"], "noch laufend und heute kommen herein");
  assert.deepEqual(mit("__kalenderVergangenesAlt", () => arten([vorbei])), ["anlegen"], "Gegenprobe 2.28.142: der Termin von vor einer Woche kam offen herein");
  gruen("Vergangener Termin (letzter Tag vor heute) wird nie offen angelegt; laufende und heutige schon – Gegenprobe alter Stand");
  // zwei Kalender, derselbe Termin: der Lauf teilt sich `geplant`
  const a = termin("k1", "Chorprobe", "2027-01-10T18:00:00Z"), b = { ...termin("k2", "chorprobe ", "2027-01-10T18:00:00Z"), kalenderId: "zwei" }, geplant = new Set();
  assert.deepEqual([...arten([a], { geplant }), ...arten([b], { geplant })], ["anlegen", "doppelt"]); assert.deepEqual([...arten([a]), ...arten([b])], ["anlegen", "anlegen"], "Gegenprobe: ohne gemeinsame Merkliste zweimal");
  gruen("Derselbe Termin in zwei Kalendern eines Laufs wird einmal angelegt");
  const satz = (id, data, mehr = {}) => ({ id, recordType: "deadline", createdAt: "2026-12-01T08:00:00Z", updatedAt: "2026-12-01T08:00:00Z", status: "offen", source: "Kalender: Privat", notes: null, data: { kalenderQuelle: { anbieter: "geraet", kalenderId: "1", eintragId: id, stand: "x", standLokal: "y", am: "z" }, ...data }, ...mehr });
  const rs = [satz("F1", { title: "Vergangen", dueAt: "2026-12-17" }), satz("F2", { title: "Läuft", dueAt: "2026-12-17", bisTag: "2026-12-28" }), satz("F3", { title: "Eigene Frist", dueAt: "2026-12-17" }, { source: "Von Hand" }), satz("F4", { title: "Kommt", dueAt: "2026-12-26" })];
  const st = (l) => Object.fromEntries(l.map((x) => [x.id, x.displayStatus]));
  assert.deepEqual(st(buildScheduleItems(rs, [], now)), { F1: "past", F2: "dueSoon", F3: "overdue", F4: "dueSoon" }, "nur die eigene Frist ist überfällig");
  assert.deepEqual(mit("__kalenderVorbeiAlt", () => st(buildScheduleItems(rs, [], now))), { F1: "overdue", F2: "overdue", F3: "overdue", F4: "dueSoon" }, "Gegenprobe 2.28.142");
  const l = buildFamilyCockpit({ records: rs, relations: [], documents: [], versions: [], now }).priorities; assert.deepEqual(l.map((x) => x.sourceId).sort(), ["F2", "F3", "F4"]); assert.match(l.find((x) => x.sourceId === "F4").detail, /· Termin$/); assert.match(l.find((x) => x.sourceId === "F3").detail, /· Frist$/);
  assert.equal(K.geholterTermin(rs[0]), true); assert.equal(K.geholterTermin(rs[2]), false);
  gruen("Geholtes heißt „Termin“: vorbei statt überfällig, mehrtägig bis zum letzten Tag, nicht unter „Als Nächstes“; die eigene Frist bleibt eine – Gegenprobe alter Stand");
}

// Löschen bei Google und Outlook: nur, was die App selbst eingetragen hat (2.28.164, Fund HS-WPP; „privat“ ist ein neuer Anlass zum Löschen)
{
  const g = await import("../lib/kalender-geraet.ts"), e = k.kalenderEintrag(frist("FRIST-1", { title: "Erfunden", dueAt: "2027-03-04", dueTime: "10:00" }), { vorgabe: [] }), go = k.googleEreignis(e), ms = k.graphEreignis(e);
  assert.equal(g.unserEintrag(go.description, null), true); assert.equal(g.unserEintrag(`<html><body>${ms.body.content}</body></html>`, null), true);
  assert.equal(g.unserEintrag("vom Nutzer umgeschrieben", go.extendedProperties.private.familienakte), true); assert.equal(g.unserEintrag("", ms.transactionId), true);
  for (const [b, m] of [["Meine eigene Notiz", null], ["", ""], [null, undefined], ["Notiz", "4f1c-outlook-9a"]]) assert.equal(g.unserEintrag(b, m), false);
  assert.equal(g.unserEintrag("Aus der Familienakte (FRIST-9). Aus Private Brain", go.extendedProperties.private.familienakte), false);
  gruen("Löschen bei Google und Outlook: eigener Satz oder eigenes Merkmal, sonst bleibt der Eintrag; der einer anderen App immer");
}

console.log(`\nKalender einlesen: ${n} Proben grün.`);
