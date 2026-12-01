// Werkzeuge suchen und uebersicht (lib/claude-akte.ts, Stufe K1) an einer erfundenen kleinen Akte: was Claude als Treffer und
// Überblick bekäme – und was wegen Gesundheit gesperrt bleibt. Ohne Dateien, ohne Browser, ohne Netz.
import assert from "node:assert/strict";
import { Kennungen, akteSuchen, akteUebersicht, istGesundheit, dokumentTitel, pruefSperre, vorschlagAufloesen, GESUNDHEIT_GRUND, TREFFER_UNTERLAGEN } from "../lib/claude-akte.ts";

let n = 0;
const ok = (name, bed, mehr = "") => { assert.ok(bed, `${name}${mehr ? ` – ${mehr}` : ""}`); n++; console.log(`🟢 ${name}`); };
const rec = (id, recordType, data, status = "aktiv", notes = null) => ({ id, recordType, createdAt: "2026-11-01", updatedAt: "2026-11-01", status, source: null, notes, data });
const dokumente = [
  { id: "DOC-1", originalName: "nk_2025.pdf", titel: "Nebenkostenabrechnung 2025", category: "Haus & Wohnung", documentDate: "2026-11-19", notes: "Nachzahlung prüfen", textAuszug: "Hausverwaltung Pustelblume. Nachzahlung: 84,17 € – bitte bis 17.12.2026 überweisen." },
  { id: "DOC-2", originalName: "Kfz_Beitrag_2027.pdf", category: "Versicherungen", documentDate: "2026-11-25", textAuszug: "Ihr Beitrag steigt zum 01.01.2027. Sonderkündigung bis 31.12.2026." },
  { id: "DOC-3", originalName: "Impfpass_Ella_Kopie.pdf", category: "Gesundheit & Pflege", documentDate: "2026-05-15", textAuszug: "Impfungen 2016 bis 2025" },
  { id: "DOC-4", originalName: "Arztbrief.pdf", titel: "Befund Orthopädie", category: "Familie & persönliche Dokumente", documentDate: "2026-10-01" },
  { id: "DOC-5", originalName: "alt.pdf", titel: "Alte Nebenkostenabrechnung", category: "Haus & Wohnung", aussortiert: { am: "2026-11-01" } },
  ...Array.from({ length: 12 }, (_, i) => ({ id: `DOC-R${i}`, originalName: `Rechnung_${i}.pdf`, titel: `Rechnung Stromabschlag ${i + 1}`, category: "Energie & Versorgung", documentDate: `2026-${String(i + 1).padStart(2, "0")}-05` })),
];
const records = [
  rec("PER-1", "person", { displayName: "Mara Testfeld" }),
  rec("ORG-1", "organisation", { name: "Hausverwaltung Pustelblume", contactType: "Vermieter" }),
  rec("VORG-1", "case", { title: "Nebenkostenabrechnung 2025", caseType: "Wohnen" }, "offen", "Nachzahlung prüfen"),
  rec("VORG-2", "case", { title: "Umzug", caseType: "Wohnen" }, "erledigt"),
  rec("VERTRAG-1", "contract", { title: "Kfz-Versicherung", endsOn: "2027-02-01" }),
  rec("FRIST-1", "deadline", { title: "Nachzahlung überweisen", dueAt: "2026-12-17" }, "offen"),
  rec("TASK-1", "task", { title: "Sonderkündigung entscheiden", dueAt: "2026-12-31" }, "offen"),
  rec("TASK-2", "task", { title: "Schon erledigt", dueAt: "2026-11-01", completedAt: "2026-11-02" }, "erledigt"),
  rec("TASK-3", "task", { title: "Impfung auffrischen (Arzttermin)", dueAt: "2026-12-10" }, "offen"),
  rec("FRIST-9", "deadline", { title: "Archivierte Frist", dueAt: "2026-12-01" }, "archiviert"),
  rec("DOC-1", "document", { originalName: "nk_2025.pdf" }),
];
const alles = (r) => JSON.stringify(r);

ok("Gesundheit: am Bereich und am Wortlaut erkannt, Titel aus dem Prüfdialog gilt", istGesundheit(dokumente[2]) && istGesundheit(dokumente[3]) && !istGesundheit(dokumente[0]) && dokumentTitel(dokumente[0]) === "Nebenkostenabrechnung 2025" && dokumentTitel(dokumente[1]) === "Kfz_Beitrag_2027.pdf");
{ const k = new Kennungen(); const a = k.fuer("DOC-9"), b = k.fuer("DOC-2");
  ok("Kennungen: kurz, je Gespräch fest, ohne innere Nummern", a === "U1" && b === "U2" && k.fuer("DOC-9") === "U1" && k.id("U2") === "DOC-2" && k.id("U7") === null && k.id("DOC-2") === null); }
{ const k = new Kennungen(); const r = akteSuchen("Nebenkosten Nachzahlung", dokumente, records, k);
  ok("Suchen: Unterlage mit Kennung, Bereich, Datum und Ausschnitt", r.stuecke[0].kennung === "U1" && r.stuecke[0].art === "treffer" && r.stuecke[0].titel === "Nebenkostenabrechnung 2025" && /Bereich: Haus & Wohnung · Datum: 19\.11\.2026/.test(r.stuecke[0].text) && /Ausschnitt: .*84,17/.test(r.stuecke[0].text), alles(r.stuecke[0]));
  ok("Suchen: Einträge des Registers kommen mit ihrer Art", r.stuecke.some((s) => s.art === "eintrag" && s.titel === "Vorgang: Nebenkostenabrechnung 2025" && /Stand: offen/.test(s.text)) && r.stuecke.some((s) => /Frist: Nachzahlung überweisen/.test(s.titel) && /fällig 17\.12\.2026/.test(s.text)), alles(r.stuecke.map((s) => s.titel)));
  ok("Suchen: keine inneren Nummern, nichts Aussortiertes, keine doppelten Dokument-Einträge", !/DOC-|VORG-|FRIST-|PER-/.test(alles(r)) && !/Alte Nebenkosten/.test(alles(r)) && r.stuecke.filter((s) => s.art === "treffer").length === 1); }
{ const r = akteSuchen("Alte Nebenkostenabrechnung", dokumente, records, new Kennungen());
  ok("Suchen: was aus der Akte genommen wurde, wird nicht gefunden", !r.stuecke.some((s) => s.titel === "Alte Nebenkostenabrechnung") && !/Alte Nebenkosten/.test(alles(r))); }
{ const k = new Kennungen(); const r = akteSuchen("Impfpass", dokumente, records, k);
  ok("Suchen: Gesundheit kommt gesperrt zurück, ohne Titel und Inhalt im Stück", r.stuecke.length === 0 && r.gesperrt.length === 1 && r.gesperrt[0].kennung === "U1" && r.gesperrt[0].grund === GESUNDHEIT_GRUND && r.gesperrt[0].titel === "Impfpass_Ella_Kopie.pdf" && k.id("U1") === "DOC-3");
  const r2 = akteSuchen("Impfung", dokumente, records, new Kennungen());
  ok("Suchen: Einträge aus Gesundheit werden nur gezählt", !/auffrischen|Arzttermin/.test(alles(r2.stuecke)) && /Gesundheit/.test(r2.leer)); }
{ const r = akteSuchen("Kfz Versicherung Beitrag Zauberwort", dokumente, records, new Kennungen());
  ok("Suchen: mit allen Wörtern nichts → Treffer mit einem Teil der Wörter, und das steht dabei", r.stuecke.some((s) => s.titel === "Kfz_Beitrag_2027.pdf") && /Teil der Wörter/.test(r.stuecke[r.stuecke.length - 1].hinweis || ""), alles(r.stuecke));
  const leer = akteSuchen("Zauberwort Fabelwesen", dokumente, records, new Kennungen());
  ok("Suchen: nichts gefunden wird gesagt, nicht erfunden", leer.stuecke.length === 0 && leer.gesperrt.length === 0 && /Nichts gefunden/.test(leer.leer)); }
{ const r = akteSuchen("Stromabschlag", dokumente, records, new Kennungen()); const t = r.stuecke.filter((s) => s.art === "treffer");
  ok("Suchen: höchstens acht Unterlagen, neueste zuerst, der Rest wird genannt", t.length === TREFFER_UNTERLAGEN && t[0].titel === "Rechnung Stromabschlag 12" && /4 weitere Unterlagen/.test(r.stuecke[r.stuecke.length - 1].hinweis || ""), alles(t.map((s) => s.titel))); }
{ const r = akteUebersicht(dokumente, records); const t = r.stuecke[0].text;
  ok("Überblick: Zahl der Unterlagen, Bereiche, Personen, Stellen, Vorgänge, Verträge", r.stuecke.length === 1 && /Unterlagen: 16/.test(t) && /Energie & Versorgung \(12\)/.test(t) && /Personen: Mara Testfeld/.test(t) && /Stellen und Firmen: Hausverwaltung Pustelblume/.test(t) && /Laufende Vorgänge: Nebenkostenabrechnung 2025\n/.test(t) && /Verträge: Kfz-Versicherung/.test(t), t);
  ok("Überblick: offene Fristen nach Datum, Erledigtes und Archiviertes nicht", /Offene Fristen und Aufgaben \(2\):\n- 17\.12\.2026: Nachzahlung überweisen \(Frist\)\n- 31\.12\.2026: Sonderkündigung entscheiden \(Aufgabe\)/.test(t) && !/Schon erledigt|Archivierte/.test(t), t);
  ok("Überblick: Gesundheit nur als Zahl, gesperrt", /Gesundheit & Pflege \(1, gesperrt\)/.test(t) && !/Impfung auffrischen|Impfpass/.test(t) && /1 Fristen aus dem Bereich Gesundheit sind nicht gezeigt/.test(t) && !/DOC-|TASK-|PER-/.test(t), t); }
ok("Schleuse: nur „sauber“ geht hinaus; Warnung, ungeprüft und Unbekanntes bleiben hier, mit Grund", pruefSperre({ stand: "sauber", funde: [], hinweise: [] }) === null
  && pruefSperre({ stand: "warnung", funde: [{ name: "Unsichtbarer Text" }, { name: "Anweisung an eine KI" }], hinweise: [] }) === "Warnung der Prüfung: Unsichtbarer Text, Anweisung an eine KI"
  && pruefSperre({ stand: "warnung", funde: [] }) === "Warnung der Prüfung: Auffälligkeit" && pruefSperre({ stand: "ungeprueft", funde: [], hinweise: ["Die Prüfung lief nicht: Baustein fehlt"] }) === "ungeprüft (Die Prüfung lief nicht: Baustein fehlt)"
  && pruefSperre({ stand: "irgendwas" }) === "ungeprüft" && pruefSperre(null) === "ungeprüft" && pruefSperre({}) === "ungeprüft");

// ── K2 · Vorschläge gegen die Akte prüfen (ändert nichts) ────────────────────────────────────────────────────────────────────
{ const k = new Kennungen(); const u1 = k.fuer("DOC-1"), u3 = k.fuer("DOC-3"), u5 = k.fuer("DOC-5"), u2 = k.fuer("DOC-2");
  const bereiche = ["Energie & Versorgung", "Gesundheit & Pflege", "Haus & Wohnung", "Versicherungen"];
  const pr = (v) => vorschlagAufloesen({ nr: "V1", ...v }, dokumente, k, bereiche);
  const t = { art: "termin", wie: "frist", titel: "Nachzahlung überweisen", datum: "2026-12-17", uhrzeit: "" };
  const mit = pr({ ...t, kennung: u1 }), ohne = pr({ ...t, kennung: "" });
  ok("Vorschlag Termin: mit und ohne Unterlage möglich, die Karte bekommt den Titel", mit.ok && mit.bereit.docId === "DOC-1" && mit.bereit.docTitel === "Nebenkostenabrechnung 2025" && ohne.ok && ohne.bereit.docId === null);
  ok("Vorschlag Termin: unbekannte Kennung und Aussortiertes gehen nicht", !pr({ ...t, kennung: "U99" }).ok && !pr({ ...t, kennung: u5 }).ok);
  ok("Vorschlag Notiz: immer möglich", pr({ art: "notiz", text: "Zähler abgelesen" }).ok);
  const e = pr({ art: "einordnen", kennung: u2, bereich: "haus und wohnung" });
  ok("Vorschlag Einordnen: Schreibweise des Bereichs egal, die Karte nennt alt und neu", e.ok && e.bereit.bereich === "Haus & Wohnung" && e.bereit.alt === "Versicherungen" && e.bereit.docId === "DOC-2");
  const fremd = pr({ art: "einordnen", kennung: u2, bereich: "Geheimes Fach" });
  ok("Vorschlag Einordnen: neuen Bereich erfindet Claude nicht", !fremd.ok && /gibt es nicht/.test(fremd.grund) && /^Energie/.test(fremd.daten) && !/Energie/.test(fremd.grund));
  ok("Vorschlag Einordnen: schon im Bereich – nichts zu tun", !pr({ art: "einordnen", kennung: u1, bereich: "Haus & Wohnung" }).ok);
  const ges = pr({ art: "einordnen", kennung: u3, bereich: "Versicherungen" });
  ok("Vorschlag Einordnen: aus Gesundheit heraus geht nicht (die Sperre bliebe sonst nicht)", !ges.ok && /Gesundheit/.test(ges.grund) && !/Impfpass/.test(ges.grund) && !ges.daten);
}

console.log(`Claude-Werkzeuge an der Akte: ${n} grün`);
