// 2.28.131: Vorbild-Abgleich in der Akte (lib/akte-vorbild.ts über den Sortier-Kern). Erfundene Unterlagen.
import assert from "node:assert/strict";
import { HAND_AKTION, VORBILD_AKTION, VORBILD_ZURUECK, neuEinordnenPlan, titelPlan, titelFuerAuswahl, notizMitFeld, notizSetzen, notizWert, planSatz, unterlagenAusRegister, vorbildPlan } from "../lib/akte-vorbild.ts";
let n = 0; const gruen = (t) => { n++; console.log(`🟢 ${t}`); };
const iban = "DE89 3704 0044 0532 0130 00"; // bekannte Test-IBAN
const auszug = (i) => ({ id: `ka${i}`, titel: `Kontoauszug ${i}/2025`, absender: "Falsche Bank eG", art: "Kontoauszug", bereich: "Finanzen & Konten",
  text: `Kontoauszug Nr. ${i}\nIBAN: ${iban}\nKontoinhaber: Erika Probe\nAuszug vom 0${(i % 9) + 1}.02.2025\n03.02. Gutschrift Muster GmbH 100,00\n` });
const konto = Array.from({ length: 12 }, (_, i) => auszug(i + 1));
const fremd = { id: "x1", titel: "Kontoauszug anderes Konto", absender: "Falsche Bank eG", art: "Kontoauszug", bereich: "Finanzen & Konten", text: "Kontoauszug Nr. 1\nIBAN: DE02 1203 0000 0000 2020 51\n01.02. Lastschrift 5,00\n" };

{ const p = vorbildPlan([...konto, fremd], { id: "ka1", feld: "absender", wert: "Muster Sparkasse" });
  assert.equal(p.vorschlaege.length, 11); assert.ok(p.vorschlaege.every((v) => v.alt === "Falsche Bank eG" && v.neu === "Muster Sparkasse"));
  assert.ok(!p.vorschlaege.some((v) => v.id === "x1" || v.id === "ka1"));
  assert.equal(planSatz(p), "Auch 11 weitere Unterlagen mit derselben Kontonummer …3000 ändern?");
  gruen("Bankkorrektur an einem Kontoauszug → 11 weitere desselben Kontos (anderes Konto nicht); „Auch 11 weitere Unterlagen mit derselben Kontonummer …3000 ändern?“"); }

{ const liste = konto.map((d, i) => i === 4 ? { ...d, absender: "Von Hand Bank", vonHand: { absender: true } } : i === 6 ? { ...d, vonHand: { absender: true } } : d);
  const p = vorbildPlan(liste, { id: "ka1", feld: "absender", wert: "Muster Sparkasse" });
  assert.equal(p.vorschlaege.length, 9); assert.ok(!p.vorschlaege.some((v) => v.id === "ka5" || v.id === "ka7"));
  gruen("Nie überschreiben, was von Hand gesetzt ist: zwei von Hand gesetzte Auszüge (anderer bzw. alter Wert) bleiben, die übrigen 9 werden vorgeschlagen"); }

{ const az = (i, bereich) => ({ id: `az${i}`, titel: `Schreiben ${i}`, absender: "Muster Versicherung AG", art: "Brief", bereich,
    text: `Muster Versicherung AG\nAktenzeichen: 12 C 3456/25\nSehr geehrte Frau Probe,\nText ${i}\n` });
  const briefe = [az(1, "Versicherungen"), az(2, "Versicherungen"), az(3, "Versicherungen"), az(4, "Versicherungen"), { ...az(5, "Versicherungen"), text: "Aktenzeichen: 99 X 1/26\n" }];
  const p = vorbildPlan(briefe, { id: "az1", feld: "bereich", wert: "Rechtsstreit" });
  assert.deepEqual(p.vorschlaege.map((v) => v.id), ["az2", "az3", "az4"]);
  assert.match(planSatz(p), /^Auch 3 weitere Unterlagen mit demselben Aktenzeichen …/);
  // Aktenzeichen gibt nie den Absender weiter
  assert.equal(vorbildPlan(briefe, { id: "az1", feld: "absender", wert: "Amtsgericht Musterstadt" }), null);
  gruen("Bereichswechsel Versicherung → Rechtsstreit an einer Unterlage mit Aktenzeichen → 3 weitere; das Aktenzeichen gibt den Absender nie weiter"); }

{ assert.equal(vorbildPlan(konto, { id: "ka1", feld: "absender", wert: "Falsche Bank eG" }), null);
  assert.equal(vorbildPlan([{ id: "o", titel: "ohne", absender: "A", text: "kein Kopf mit Nummer" }, { id: "p", titel: "p", absender: "A", text: "auch nicht" }], { id: "o", feld: "absender", wert: "B" }), null);
  const o = globalThis.__vorbildAlt; globalThis.__vorbildAlt = true; const alt = vorbildPlan(konto, { id: "ka1", feld: "absender", wert: "Muster Sparkasse" }); globalThis.__vorbildAlt = o;
  assert.equal(alt, null);
  gruen("Nichts zu tun: gleicher Wert, keine starke Kennung; Gegenprobe Kern ohne Abgleich (__vorbildAlt) → kein Vorschlag"); }

{ assert.equal(notizWert("FaWoGa: Haus · Absender: Muster AG · Dokumentart: Brief", "Absender"), "Muster AG");
  assert.equal(notizSetzen("FaWoGa: Haus · Absender: Alt AG", "Absender", "Neu AG"), "FaWoGa: Haus · Absender: Neu AG");
  assert.equal(notizSetzen("FaWoGa: Haus", "Dokumentart", "Kontoauszug"), "Dokumentart: Kontoauszug · FaWoGa: Haus");
  assert.equal(notizSetzen("Absender: X", "Absender", null), null);
  gruen("Notiz-Marken lesen, ersetzen, ergänzen, entfernen"); }
{ const docs = [
    { id: "d1", titel: "Auszug", originalName: "a.pdf", category: "Finanzen & Konten", notes: "FaWoGa: Finanzen & Konten · Absender: Bank A · Art: Kontoauszug", textAuszug: "IBAN" },
    { id: "d2", originalName: "b.pdf", category: "Versicherungen", notes: "Dokumentart: Brief · Art: Schreiben", textAuszug: null },
    { id: "d3", originalName: "weg.pdf", category: "X", notes: null, aussortiert: { am: "2026-12-01" } }];
  const rel = [{ fromType: "document", fromId: "d2", toType: "person", toId: "P1", relationType: "betrifft" }, { fromType: "document", fromId: "d1", toType: "object", toId: "O1", relationType: "betrifft" }];
  const log = [{ action: HAND_AKTION.absender, recordId: "d1" }, { action: VORBILD_AKTION, recordId: "d2" }, { action: "Bereich geändert", recordId: "d2" }];
  const u = unterlagenAusRegister(docs, rel, log, (d) => d.category);
  assert.equal(u.length, 2);
  assert.deepEqual(u[0], { id: "d1", titel: "Auszug", text: "IBAN", absender: "Bank A", art: "Kontoauszug", bereich: "Finanzen & Konten", person: null, vonHand: { absender: true }, datum: null });
  assert.deepEqual([u[1].titel, u[1].art, u[1].person, u[1].vonHand], ["b.pdf", "Brief", "P1", { bereich: true }]);
  assert.equal(notizMitFeld("FaWoGa: Alt · Art: Brief", "art", "Mahnung"), "Dokumentart: Mahnung · FaWoGa: Alt · Art: Mahnung");
  assert.equal(notizMitFeld("Im Datei-Organizer eingeordnet: Versicherungen", "bereich", "Rechtsstreit"), "FaWoGa: Rechtsstreit · Im Datei-Organizer eingeordnet: Versicherungen");
  gruen("Register → Unterlagen: Absender/Art aus der Notiz (Dokumentart vor Art), Person aus „betrifft“, von Hand nur aus „… geändert“ (Vorbild zählt nicht), Aussortiertes fehlt; Bereich setzt „FaWoGa:“ vor die Organizer-Marke"); }
{ // Neu einordnen: Auszug 1 von Hand „Muster Sparkasse“, die übrigen 11 gewählt → Absender aus dem Vorbild, vorausgewählt; Person aus dem Text (Akte-Kennung)
  const liste = konto.map((d, i) => i === 0 ? { ...d, absender: "Muster Sparkasse", vonHand: { absender: true } } : i === 3 ? { ...d, bereich: null, person: null } : d);
  const ids = liste.slice(1).map((d) => d.id);
  const v = neuEinordnenPlan(liste, ids, { personImText: (t) => /Erika Probe/.test(t) ? { id: "P-ERIKA", name: "Erika Probe", sicher: true } : null });
  const abs = v.filter((x) => x.feld === "absender");
  assert.equal(abs.length, 11); assert.ok(abs.every((x) => x.neu === "Muster Sparkasse" && x.alt === "Falsche Bank eG" && x.vorausgewaehlt && /^wie bestätigtes Dokument/.test(x.grund)));
  const p4 = v.find((x) => x.id === "ka4" && x.feld === "person"); assert.equal(p4?.neu, "P-ERIKA"); assert.ok(p4.vorausgewaehlt);
  assert.ok(!v.some((x) => x.id === "ka1"));
  // von Hand an einer gewählten Unterlage wird nie vorgeschlagen
  const v2 = neuEinordnenPlan(liste.map((d) => d.id === "ka5" ? { ...d, absender: "Von Hand Bank", vonHand: { absender: true } } : d), ids, {});
  assert.ok(!v2.some((x) => x.id === "ka5" && x.feld === "absender"));
  // Gegenprobe Kern ohne Vorbild-Abgleich → kein Absender aus dem Vorbild
  const o = globalThis.__vorbildAlt; globalThis.__vorbildAlt = true; const v3 = neuEinordnenPlan(liste, ids, {}); globalThis.__vorbildAlt = o;
  assert.ok(!v3.some((x) => x.feld === "absender" && x.neu === "Muster Sparkasse"));
  gruen("Neu einordnen: 11 gewählte Auszüge bekommen den Absender aus dem von Hand korrigierten (vorausgewählt), Person aus dem Text als Akte-Kennung; von Hand Gesetztes nie; Gegenprobe ohne Abgleich kein Vorbild"); }
{ const brief = { id: "b1", titel: "scan_0042", text: "Stadtwerke Musterstadt GmbH\nMusterweg 1, 12345 Musterstadt\nFrau Erika Probe\nLindenweg 5\n12345 Musterstadt\n\nJahresabrechnung Strom 2025\nKundennummer: 4711 0815\nZählernummer: 1ESY1160123456\nSehr geehrte Frau Probe,\nanbei Ihre Jahresabrechnung für Strom. Der Abschlag beträgt künftig 85,00 €.\nMit freundlichen Grüßen\nStadtwerke Musterstadt GmbH" };
  const v = neuEinordnenPlan([brief], ["b1"], {});
  const bereich = v.find((x) => x.feld === "bereich");
  assert.equal(bereich?.neu, "Energie & Versorgung"); assert.equal(bereich.alt, null);
  gruen("Neu einordnen ohne Vorbild: der Sortier-Kern schlägt für eine leere Unterlage den Bereich vor („Energie & Versorgung“)"); }
{ const { zahlendreherWarnung, nummerArt } = await import("../lib/nummer-pruefung.ts");
  // erfundene, gültige Nummern: Test-IBAN, Steuer-ID mit stimmender Prüfziffer, SV-Nr. nach Muster
  const ibanOk = "DE89 3704 0044 0532 0130 00", ibanDreher = "DE89 3704 0044 0523 0130 00";
  assert.equal(zahlendreherWarnung("IBAN", ibanOk), null);
  assert.match(zahlendreherWarnung("Konto", ibanDreher), /^IBAN: Prüfziffer passt nicht – Zahlendreher\?/);
  assert.equal(nummerArt("Handy 2", ibanDreher), "iban");
  assert.equal(zahlendreherWarnung("Steuer-ID", "65929970489"), null);
  assert.match(zahlendreherWarnung("Steuer-ID", "65929970498"), /^Steuer-ID: Prüfziffer passt nicht/);
  assert.equal(zahlendreherWarnung("Steuer-ID", "6592997"), null, "mitten im Tippen keine Warnung");
  assert.equal(zahlendreherWarnung("Sozialversicherungsausweis", "12010180M002"), null);
  assert.match(zahlendreherWarnung("Rentenversicherung", "12001180M002"), /^Sozialversicherungsnummer: Prüfziffer/);
  assert.equal(zahlendreherWarnung("Führerschein", "B072RRE2I55"), null);
  assert.ok(!/65929970498|0523/.test(zahlendreherWarnung("Steuer-ID", "65929970498") + zahlendreherWarnung("IBAN", ibanDreher)));
  gruen("Zahlendreher-Warnung: IBAN, Steuer-ID, SV-Nr. mit falscher Prüfziffer gewarnt (nennt die Nummer nie), gültige und halbe Eingaben still, andere Ausweise ohne Prüfung"); }
{ const doc = [{ id: "z1", originalName: "z.pdf", category: "X", notes: null }];
  const log = [{ id: "r", action: VORBILD_ZURUECK, recordId: "z1", zurueckIds: ["h1"] }, { id: "h1", action: HAND_AKTION.absender, recordId: "z1" }, { id: "h0", action: HAND_AKTION.art, recordId: "z1" }];
  assert.deepEqual(unterlagenAusRegister(doc, [], log, () => "X")[0].vonHand, { art: true });
  gruen("Rückgängig nimmt auch „von Hand“ zurück: der zurückgenommene Absender schützt nicht mehr, die ältere Art bleibt von Hand"); }
{ const ka = (i, o = {}) => ({ id: `t${i}`, titel: `Kontoauszug · Klaus Probe ${i}`, absender: "Santander", art: "Kontoauszug", bereich: "Finanzen & Konten", datum: `2015-${String(i + 2).padStart(2, "0")}-28`, text: `Kontoauszug\nIBAN: ${iban}\n`, ...o });
  const liste = [ka(1), ka(2), ka(3), ka(4, { titelVonHand: true }), ka(5, { datum: null }), { ...ka(6), absender: "Andere Bank", text: "Kontoauszug\nIBAN: DE02 1203 0000 0000 2020 51\n" }];
  const p = titelPlan(liste, { id: "t1", titel: "Kontoauszug · Santander · 03/2015" });
  assert.deepEqual(p.vorschlaege.map((v) => [v.id, v.neu]), [["t2", "Kontoauszug · Santander · 04/2015"], ["t3", "Kontoauszug · Santander · 05/2015"]]);
  assert.equal(titelPlan(liste, { id: "t1", titel: "Mein Lieblingsauszug" }), null, "ohne wechselnden Teil nichts weiterzugeben");
  // gleiche Kennung, anderer Absender-Text → gleiche Gruppe über das Konto
  const p2 = titelPlan([ka(1), { ...ka(2), absender: "Santander Consumer Bank AG" }], { id: "t1", titel: "Auszug 03/2015" });
  assert.equal(p2?.vorschlaege[0]?.neu, "Auszug 04/2015");
  const s = titelFuerAuswahl([ka(1), ka(2), ka(5, { datum: null })], "Konto Santander · März 2015");
  assert.deepEqual(s.map((x) => x.neu), ["Konto Santander · März 2015", "Konto Santander · April 2015"]);
  gruen("Titel wandern mit: „Kontoauszug · Santander · 03/2015“ → 04/2015, 05/2015 aus den eigenen Daten; von Hand benannt, ohne Datum, anderes Konto bleiben; gleiche Kennung genügt; Sammel-Titel für die Auswahl"); }
console.log(`Vorbild-Abgleich in der Akte (mit Zahlendreher): ${n} grün`);
