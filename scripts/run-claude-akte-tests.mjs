// Werkzeuge suchen und uebersicht (lib/claude-akte.ts, Stufe K1) an einer erfundenen kleinen Akte: was Claude als Treffer und
// Überblick bekäme – und was wegen Gesundheit gesperrt bleibt. Ohne Dateien, ohne Browser, ohne Netz.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { claudeTor } from "../lib/claude-tor.ts";
import { gesundheitVerdecken, gesundheitVerdeckenSetzen, Kennungen, MailMerker, akteSuchen, akteUebersicht, istGesundheit, dokumentTitel, pruefSperre, vorschlagAufloesen, postNachsehen, postVorschlagAufloesen, postWartet, mailTreffer, mailStueck, mailAdresse, mailVorschlagAufloesen, GESUNDHEIT_GRUND, TREFFER_UNTERLAGEN, POST_ZEIGEN, POST_AUSZUG, MAIL_TREFFER, MAIL_ZEICHEN } from "../lib/claude-akte.ts";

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

// ── V1 · „Gibt es Post?“: der Eingang, wie Claude ihn gezeigt bekäme ────────────────────────────────────────────────────────
const plan = (lifeArea, category, privacyClass = "vertraulich") => ({ lifeArea, category, privacyClass, duplicateIds: [], confidence: "wahrscheinlich" });
const ein = (id, name, status, a) => ({ id, file: { name, type: "application/pdf", size: 1000, lastModified: 0 }, status, savedDocumentId: null,
  analysis: a ? { fileKind: "PDF", title: name.replace(/\.\w+$/, ""), date: null, contentReadable: true, contentHint: "", email: null, possibleDeadline: null, plan: plan("Haus & Wohnung", "Nebenkosten / Reparatur"), ...a } : null });
const eingang = [
  ein("Q-1", "Nebenkosten_2026.pdf", "Bereit zur Übernahme", { title: "Nebenkostenabrechnung 2026", date: "2026-11-20", contentHint: `Hausverwaltung Pustelblume. Nachzahlung 214,30 Euro bis 17.12.2026. ${"Weiterer Text. ".repeat(60)}`, possibleDeadline: "Nachzahlung bis 17.12.2026" }),
  ein("Q-2", "Angebot.eml", "Prüfung erforderlich", { fileKind: "E-Mail (.eml)", title: "Nur diese Woche: Rabatt", contentHint: "Jetzt zugreifen.", email: { sender: "Laden <werbung@beispiel.invalid>", recipients: [], cc: [], subject: "Nur diese Woche: Rabatt", sentAt: "2026-11-30T08:00:00Z", messageId: null, threadHint: null, attachmentNames: ["flyer.pdf"] }, plan: plan("Haus & Wohnung", "Haus / Wohnung / Vermieter") }),
  ein("Q-3", "Befund.pdf", "Prüfung erforderlich", { title: "Befund Orthopädie", contentHint: "Diagnose …", plan: plan("Gesundheit & Pflege", "Ärztliche Unterlage / Befund", "besonders geschützt") }),
  ein("Q-4", "scan0001.jpg", "Analyse läuft", null),
  { ...ein("Q-5", "alt.pdf", "Übernommen", { title: "Schon abgelegt" }), savedDocumentId: "DOC-9" },
  ein("Q-6", "weg.pdf", "Nicht übernommen", { title: "Schon aussortiert" }),
  ein("Q-7", "Gutachten.pdf", "Zurückgestellt", { title: "Gutachten Rentenversicherung", plan: plan("Rente, Arbeit & Sozialversicherung", "Gutachten / Bescheinigungen", "besonders geschützt") }),
];
{ const pk = new Kennungen("P"), bereiche = ["Haus & Wohnung", "Versicherung"];
  const r = postNachsehen(eingang, pk, bereiche, 2), t = alles(r), kopf = r.stuecke[0];
  ok("Post: gezählt wird, was wartet – Abgelegtes und Aussortiertes nicht", eingang.filter(postWartet).length === 5 && /wartet im Eingang: 5/.test(kopf.text) && !/Schon abgelegt|Schon aussortiert/.test(t));
  ok("Post: der Kopf nennt die Übergaben im Pro-Tresor und die Bereiche", kopf.kennung === "Eingang" && /im Pro-Tresor \(Übergaben anderer Apps, noch nicht abgeholt\): 2/.test(kopf.text) && /bereiche: Haus & Wohnung, Versicherung/.test(kopf.text));
  ok("Post: ohne lesbares Fach steht „nicht lesbar“, keine geratene Null", /nicht lesbar/.test(postNachsehen(eingang, new Kennungen("P"), bereiche, null).stuecke[0].text));
  const p1 = r.stuecke.find((s) => s.titel === "Nebenkostenabrechnung 2026"), p2 = r.stuecke.find((s) => /Rabatt/.test(s.titel));
  ok("Post: je Eingang Kennung P…, Vermutung der App, Frist und ein kurzer Auszug", p1.kennung === "P1" && p1.art === "post" && /vermutet: Nebenkosten \/ Reparatur/i.test(p1.text) && /frist \(vermutet\): 17\.12\.2026$/im.test(p1.text) && /auszug: Hausverwaltung Pustelblume/i.test(p1.text)
    && p1.text.length < POST_AUSZUG + 400 && /datum der Unterlage: 20\.11\.2026/i.test(p1.text));
  ok("Post: eine E-Mail nennt Absender, Betreff, Tag und die Zahl der Anhänge", /von: Laden <werbung@beispiel\.invalid> · betreff: Nur diese Woche: Rabatt · gesendet: 30\.11\.2026 · anhänge: 1/i.test(p2.text));
  ok("Post: Gesundheit und „besonders geschützt“ kommen nur als gesperrt, ohne Inhalt", r.gesperrt.length === 2 && r.gesperrt.every((g) => /^P\d$/.test(g.kennung) && /geschützt/.test(g.grund)) && !/Diagnose/.test(t) && !r.stuecke.some((s) => /Befund|Gutachten/.test(s.titel)));
  ok("Post: was noch gelesen wird, steht ohne Inhalt da", /wird noch gelesen/.test(r.stuecke.find((s) => s.titel === "scan0001.jpg").text));
  const viele = Array.from({ length: POST_ZEIGEN + 4 }, (_, i) => ein(`V-${i}`, `Brief_${i}.pdf`, "Prüfung erforderlich", {}));
  const rv = postNachsehen(viele, new Kennungen("P"), bereiche, 0);
  ok("Post: höchstens zwanzig Eingänge, der Rest wird genannt", rv.stuecke.length === POST_ZEIGEN + 1 && /4 weitere Eingänge/.test(rv.stuecke.at(-1).hinweis) && /wartet im Eingang: 24/.test(rv.stuecke[0].text));
  ok("Post: leerer Eingang – der Kopf sagt es", /wartet im Eingang: 0/.test(postNachsehen([], new Kennungen("P"), bereiche, 0).stuecke[0].text));

  const personen = ["Mara Testfeld", "Jonna Testfeld"];
  const pr = (v, liste = eingang) => postVorschlagAufloesen({ nr: "V1", art: "post", person: "", fristTitel: "", fristDatum: "", bereich: "", ...v }, liste, pk, bereiche, personen);
  const ab = pr({ kennung: "P1", was: "ablegen", bereich: "haus und wohnung", person: "mara testfeld", fristTitel: "Nachzahlung überweisen", fristDatum: "2026-12-17" });
  ok("Vorschlag Post ablegen: Bereich und Person in der Schreibweise der Akte, Frist bleibt", ab.ok && ab.bereit.itemId === "Q-1" && ab.bereit.bereich === "Haus & Wohnung" && ab.bereit.person === "Mara Testfeld" && ab.bereit.fristDatum === "2026-12-17" && ab.bereit.standVorher === "Bereit zur Übernahme" && ab.bereit.titel === "Nebenkostenabrechnung 2026");
  const weg = pr({ kennung: "P2", was: "aussortieren" });
  ok("Vorschlag Post aussortieren: möglich, trägt den Stand von vorher für „Rückgängig“", weg.ok && weg.bereit.was === "aussortieren" && weg.bereit.standVorher === "Prüfung erforderlich" && weg.bereit.bereich === "");
  const fremd = pr({ kennung: "P1", was: "ablegen", bereich: "Geheimes Fach" });
  ok("Vorschlag Post: neuen Bereich und unbekannte Person erfindet Claude nicht", !fremd.ok && /^Haus/.test(fremd.daten) && !/Haus/.test(fremd.grund) && !pr({ kennung: "P1", was: "ablegen", bereich: "Versicherung", person: "Erika Unbekannt" }).ok);
  const eigen = pr({ kennung: "P1", was: "ablegen", bereich: "Nebenkosten / Reparatur" });
  ok("Vorschlag Post: der Bereich, den die App für diesen Eingang selbst vermutet, gilt – für einen anderen Eingang nicht", eigen.ok && eigen.bereit.bereich === "Nebenkosten / Reparatur" && !pr({ kennung: "P2", was: "ablegen", bereich: "Nebenkosten / Reparatur" }).ok);
  { // Die echte Maske über das, was Claude bekäme: die festen Beschriftungen der App müssen lesbar bleiben.
    const w = {}; new Function("window", "self", "globalThis", readFileSync("public/native/25_pseudonym.js", "utf8"))(w, w, w);
    const tor = claudeTor(w.SbkimPseudonym || globalThis.SbkimPseudonym, { personen: ["Mara Testfeld"], stellen: [] });
    const hinaus = r.stuecke.map((s) => tor.verdecken(`Titel: ${s.titel}\n${s.text}`, {}).text).join("\n");
    const fest = ["Titel: Eingang\n", "wartet im Eingang: 5", "im Pro-Tresor (Übergaben anderer Apps, noch nicht abgeholt): 2", "bereiche: ", "datei: PDF", "datum der Unterlage: 20.11.2026", "vermutet: ", "frist (vermutet): 17.12.2026", "\nauszug: ", "auszug: Jetzt", "von: ", "betreff: ", "gesendet: 30.11.2026", "anhänge: 1"];
    // Verglichen wird ohne Groß und Klein: es zählt, ob die Maske die Beschriftung stehen lässt, nicht ihre Schreibweise.
    const da = (f) => hinaus.toLocaleLowerCase("de").includes(f.toLocaleLowerCase("de"));
    ok("Post: die Maske lässt die festen Beschriftungen der App stehen", fest.every(da), fest.filter((f) => !da(f)).join(" | ")); }
  ok("Vorschlag Post: unbekannte Kennung, Kennung einer Unterlage – nicht möglich", !pr({ kennung: "P99", was: "aussortieren" }).ok && !pr({ kennung: "U1", was: "aussortieren" }).ok);
  const p3 = r.gesperrt[0].kennung;
  ok("Vorschlag Post: Geschütztes wird weder abgelegt noch aussortiert", !pr({ kennung: p3, was: "ablegen", bereich: "Versicherung" }).ok && !pr({ kennung: p3, was: "aussortieren" }).ok && !/Befund/.test(pr({ kennung: p3, was: "aussortieren" }).grund));
  const p4 = r.stuecke.find((s) => s.titel === "scan0001.jpg").kennung;
  ok("Vorschlag Post: was noch gelesen wird, lässt sich nicht ablegen", !pr({ kennung: p4, was: "ablegen", bereich: "Versicherung" }).ok && pr({ kennung: p4, was: "aussortieren" }).ok);
  const spaeter = eingang.map((e) => (e.id === "Q-1" ? { ...e, status: "Übernommen", savedDocumentId: "DOC-10" } : e));
  ok("Vorschlag Post: inzwischen abgelegt – beim Bestätigen nicht noch einmal", !pr({ kennung: "P1", was: "ablegen", bereich: "Versicherung" }, spaeter).ok && /wartet nicht mehr/.test(pr({ kennung: "P1", was: "aussortieren" }, spaeter).grund));
}

// ── K3 · Mail: Kopfzeilen filtern, Text als Stück, Entwurf prüfen ───────────────────────────────────────────────────────────
{ const tag = (t) => new Date(2026, 10, t, 9).getTime();
  const z = (uid, von, betreff, t, konto = "K1") => ({ konto, kontoName: konto === "K1" ? "nutzer@beispiel.invalid" : "zweit@beispiel.invalid", ordner: "INBOX", validity: "7", uid, von, betreff, datum: tag(t) });
  const zeilen = [z(1, "Hausverwaltung Pustelblume <hv@beispiel.invalid>", "Terminvorschlag Ablesung", 28), z(2, "Laden <werbung@beispiel.invalid>", "Rabatt", 30), z(3, "Hausverwaltung Pustelblume <hv@beispiel.invalid>", "Nebenkosten 2025", 12),
    z(4, "Praxis Dr. Beispiel <praxis@beispiel.invalid>", "Ihr Befund und die Diagnose", 29), z(1, "Stadtwerke <werk@beispiel.invalid>", "Abschlag", 27, "K2")];
  const m = new MailMerker();
  const r = mailTreffer(zeilen, "Hausverwaltung", m);
  ok("Mail suchen: Wörter aus Absender oder Betreff, neueste zuerst, Kennungen M…", r.stuecke.map((s) => s.titel).join() === "Terminvorschlag Ablesung,Nebenkosten 2025" && r.stuecke[0].kennung === "M1" && r.stuecke[0].art === "mail" && /von: Hausverwaltung Pustelblume .* · datum: 28\.11\.2026 · postfach: nutzer@beispiel\.invalid/.test(r.stuecke[0].text));
  ok("Mail suchen: dieselbe Mail behält ihre Kennung, gleiche Nummer in einem anderen Postfach ist eine andere Mail", mailTreffer(zeilen, "Terminvorschlag", m).stuecke[0].kennung === "M1" && mailTreffer(zeilen, "Abschlag", m).stuecke[0].kennung === "M3" && m.zeile("M3").konto === "K2" && m.zeile("M99") === null);
  const alle = mailTreffer(zeilen, "", new MailMerker());
  ok("Mail suchen: ohne Wörter die neuesten; Gesundheit nur als gesperrt", alle.stuecke[0].titel === "Rabatt" && alle.gesperrt.length === 1 && alle.gesperrt[0].grund === GESUNDHEIT_GRUND && !alle.stuecke.some((s) => /Befund/.test(s.titel)));
  ok("Mail suchen: passt nicht alles, zählen Mails mit einem Teil der Wörter – und das steht dabei", /einem Teil der Wörter/.test(mailTreffer(zeilen, "Hausverwaltung Kündigung", new MailMerker()).stuecke.at(-1).hinweis));
  ok("Mail suchen: nichts gefunden und leeres Postfach sind zwei Sätze", /Keine Mail mit diesen Wörtern/.test(mailTreffer(zeilen, "Zeppelin", new MailMerker()).leer) && /keine Mail/.test(mailTreffer([], "x", new MailMerker()).leer) && !mailTreffer(zeilen, "Zeppelin", new MailMerker()).stuecke.length);
  const viele = Array.from({ length: MAIL_TREFFER + 5 }, (_, i) => z(100 + i, "Bank <bank@beispiel.invalid>", `Kontoauszug ${i}`, 1 + (i % 20)));
  ok("Mail suchen: höchstens zehn Treffer, der Rest wird genannt", mailTreffer(viele, "Kontoauszug", new MailMerker()).stuecke.length === MAIL_TREFFER && /5 weitere Mails/.test(mailTreffer(viele, "Kontoauszug", new MailMerker()).stuecke.at(-1).hinweis));
  const s = mailStueck("M1", zeilen[0], "Guten Tag,\r\n\r\n\r\n\r\npasst der 10.12.?   \nViele Grüße", ["plan.pdf"]);
  ok("Mail lesen: Kopf, Text ohne Leerzeilen-Berge, Namen der Anhänge", /^von: Hausverwaltung/.test(s.text) && /Guten Tag,\n\npasst der 10\.12\.\?\nViele Grüße/.test(s.text) && /anhänge: plan\.pdf$/.test(s.text) && s.titel === "Terminvorschlag Ablesung" && !s.hinweis);
  ok("Mail lesen: der Text endet wirklich bei der Grenze (2.28.138: der Hinweis stand da, gekürzt wurde nicht)", (() => { const lang = "Ein ganz normaler Satz im Text der Mail. ".repeat(2000), x = mailStueck("M1", zeilen[0], lang, []); return x.text.length < MAIL_ZEICHEN + 300 && x.text.length > MAIL_ZEICHEN - 500; })());
  ok("Mail lesen: sehr lange Mail wird gekürzt, und das steht dabei", /gekürzt/.test(mailStueck("M1", zeilen[0], "x".repeat(MAIL_ZEICHEN + 50), []).hinweis) && /kein lesbarer Text/.test(mailStueck("M1", zeilen[0], "  ", []).text));
  ok("Adresse aus dem Absender", mailAdresse("Hausverwaltung Pustelblume <hv@beispiel.invalid>") === "hv@beispiel.invalid" && mailAdresse("hv@beispiel.invalid") === "hv@beispiel.invalid" && mailAdresse("ohne Adresse") === "");
  const e = (v) => mailVorschlagAufloesen({ nr: "V1", art: "mail", an: "", betreff: "Termin passt", text: "Guten Tag …", kennung: "", ...v }, m);
  const antw = e({ kennung: "M1" });
  ok("Entwurf: bei einer Antwort setzt die App den Absender der Mail als Empfänger ein", antw.ok && antw.vorschlag.an === "hv@beispiel.invalid" && antw.bereit.bezug === "Terminvorschlag Ablesung" && antw.vorschlag.text === "Guten Tag …");
  ok("Entwurf: ein genannter Empfänger bleibt; ohne Empfänger und ohne Bezug trägt ihn die Person ein", e({ kennung: "M1", an: "andere@beispiel.invalid" }).vorschlag.an === "andere@beispiel.invalid" && e({}).ok && e({}).vorschlag.an === "" && e({}).bereit.bezug === null);
  ok("Entwurf: unbekannte Kennung oder ein Name statt einer Adresse – nicht möglich", !e({ kennung: "M99" }).ok && !e({ an: "Hausverwaltung Pustelblume" }).ok && !/Pustelblume/.test(e({ an: "Hausverwaltung Pustelblume" }).grund));
}

{ const lang = "Frau Zora Kruthoff\n" + "Ein ganz normaler Satz. ".repeat(60) + "Der Zählerstand von Kruthoff fehlt.";
  const r = akteSuchen("Zählerstand", [{ ...dokumente[0], id: "K1", titel: "Ablesung", textAuszug: lang }], [], new Kennungen()).stuecke.find((x) => x.art === "treffer");
  ok("Suche: der Treffer trägt den ganzen Text nur für die Maske mit, gezeigt wird der Ausschnitt – auch bei einem Suchwort mit Umlaut", r && /Zählerstand/.test(r.text) && r.kontext.includes("Frau Zora Kruthoff") && !r.text.includes("Frau Zora Kruthoff") && r.text.length < 900); }

// Klaus 02.12.2026: Schalter „Gesundheit verdecken“ statt Rückfrage – ab Werk an (oben geprüft), ausgeschaltet geht Gesundheit wie alles
// andere hinaus (die Maske verdeckt Namen im Kern). Gespeichert je Gerät.
{ const speicher = new Map(); globalThis.localStorage = { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, String(v)) };
  ok("Schalter: ab Werk „verdeckt“", gesundheitVerdecken() === true);
  gesundheitVerdeckenSetzen(false);
  ok("Schalter aus: gemerkt, Gesundheit nicht mehr erkannt als gesperrt", gesundheitVerdecken() === false && !istGesundheit(dokumente[2]) && speicher.get("familienakte-ki-gesundheit-v1") === "frei");
  const r = akteSuchen("Impfpass", dokumente, records, new Kennungen());
  ok("Schalter aus: der Impfpass kommt als Treffer, nichts gesperrt", r.gesperrt.length === 0 && r.stuecke.some((x) => x.art === "treffer"), alles(r));
  ok("Schalter aus: der Überblick nennt Gesundheit ohne „gesperrt“", !/gesperrt|nicht gezeigt/.test(akteUebersicht(dokumente, records).stuecke[0].text));
  gesundheitVerdeckenSetzen(true);
  ok("Schalter wieder an: Impfpass gesperrt", akteSuchen("Impfpass", dokumente, records, new Kennungen()).gesperrt.length === 1);
  delete globalThis.localStorage; }

console.log(`Claude-Werkzeuge an der Akte: ${n} grün`);
