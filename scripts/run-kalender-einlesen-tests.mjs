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
  ], "google");
  assert.deepEqual(plan.map((s) => s.art), ["eigener", "anlegen", "eigener", "eigener", "eigener"]);
  assert.equal(plan[1].felder.title, "Elternabend");
  gruen("Neuer fremder Termin wird angelegt; eigene Einträge (Zuordnung, UID, Beschreibung, Vermerk) und gelöschte Unbekannte übersprungen");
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
  const m = k.graphEreignis(plan[0].eintrag); assert.deepEqual(Object.keys(m).sort(), ["end", "start", "subject"]);
  const d = k.geraetEreignis(plan[0].eintrag, "Europe/Berlin"); assert.deepEqual(Object.keys(d).sort(), ["beginn", "ende", "titel", "zeitzone"]);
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
console.log(`\nKalender einlesen: ${n} Proben grün.`);
