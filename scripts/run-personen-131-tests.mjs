// 2.28.131 (HS5/Klaus 20.12.2026): Personen in der Akte nachgetragen – der Organizer erfährt es (Prüfwert `personenStand`), eine fast gleiche Nummer
// meldet die Akte als „nummer-aehnlich“ (Zahlendreher), und eine erneute Übergabe aktualisiert auch die Person (von Hand Zugeordnetes bleibt). Erfunden.
//   node scripts/run-personen-131-tests.mjs               → grün
//   node scripts/run-personen-131-tests.mjs --gegenprobe  → alter Stand (Schalter): muss ROT werden
const G = process.argv.includes("--gegenprobe");
if (G) Object.assign(globalThis, { __nummerAehnlichAlt: true, __organizerPersonAlt: true });
const A = await import("../lib/ich-abgleich.ts");
const O = await import("../lib/organizer-aktualisieren.ts");
let gruen = 0, rot = 0;
const soll = (t, b, mehr = "") => { if (b) { gruen++; console.log(`🟢 ${t}`); } else { rot++; console.log(`🔴 ${t}${mehr ? ` – ${mehr}` : ""}`); } };
const lena = { id: "p1", name: "Lena Beispiel", strasse: "Lindenstraße 12", plz: "24103", ort: "Kiel", geburt: "1990-02-24", nummern: ["12240290B502"] };
const jonas = { id: "p2", name: "Jonas Beispiel", nummern: ["4711023"] };

// personenStand
{ const a = A.personenStand?.([lena, jonas]) || "", b = A.personenStand?.([jonas, lena]) || "", c = A.personenStand?.([lena, { ...jonas, nummern: ["4711024"] }]) || "";
  soll("personenStand: gleich bei gleichen Personen (Reihenfolge egal), anders bei geänderter Nummer, ohne Angaben im Wert", !G && !!a && a === b && a !== c && !/Lena|Kiel|4711|24103/.test(a), `${a} / ${b} / ${c}`); }
// nummer-aehnlich
{ const t1 = A.personTreffer(jonas, "Entgeltabrechnung\nPersonalnummer: 4711032\nAuszahlung 1.000,00");
  const t2 = A.personTreffer(jonas, "Personalnummer: 4719932");
  const t3 = A.personTreffer(jonas, "Personalnummer: 4711023");
  const t4 = A.personTreffer(lena, "Versicherungsnummer 12 240290 B 520");
  soll("Personalnummer …032 statt …023 (vertauscht) → Treffer „nummer-aehnlich“", t1.includes("nummer-aehnlich"), JSON.stringify(t1));
  soll("zwei Ziffern anders → kein Treffer; gleiche Nummer → „nummer“ (nicht „nummer-aehnlich“)", !t2.length && t3.includes("nummer") && !t3.includes("nummer-aehnlich"), `${JSON.stringify(t2)} / ${JSON.stringify(t3)}`);
  soll("SV-Nummer mit Leerzeichen und Zahlendreher (…502 → …520) → „nummer-aehnlich“", t4.includes("nummer-aehnlich"), JSON.stringify(t4));
  const r = A.personImText([lena, jonas], "Personalnummer: 4711032");
  soll("„nummer-aehnlich“ allein ist nie sicher (Vorschlag)", r?.name === "Jonas Beispiel" && r.sicher === false, JSON.stringify(r)); }
// Person bei erneuter Übergabe
{ const Q = ["Datei-Organizer", "große KI"];
  const vorh = [{ id: "r1", toId: "p1", source: "Datei-Organizer" }, { id: "r2", toId: "p3", source: "Sammelaktion Bibliothek" }];
  const x = O.personAktualisierung ? O.personAktualisierung(vorh, ["p2"], Q) : { dazu: [], weg: [] };
  soll("erneute Übergabe nennt jetzt Jonas: Jonas kommt dazu, Lena (vom Organizer gesetzt) fällt weg, die von Hand zugeordnete Person bleibt", x.dazu.join() === "p2" && x.weg.join() === "r1", JSON.stringify(x));
  const y = O.personAktualisierung ? O.personAktualisierung(vorh, [], Q) : { dazu: ["?"], weg: [] };
  soll("nennt der Organizer niemanden, ändert sich nichts", !G && !y.dazu.length && !y.weg.length, JSON.stringify(y));
  const z = O.personAktualisierung ? O.personAktualisierung(vorh, ["p1"], Q) : { dazu: ["?"], weg: [] };
  soll("gleiche Person: nichts zu tun", !G && !z.dazu.length && !z.weg.length, JSON.stringify(z)); }

console.log(`\nPersonen 2.28.131: ${gruen} grün, ${rot} rot`);
process.exit(rot ? 1 : 0);
