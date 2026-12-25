// 2.28.144 (Gerätefund 2.28.143): verschiedene Formularbriefe sind sich über 80 % ähnlich. Bis 2.28.143 galt der zweite als „lag schon in der Akte“ und wurde nicht
// abgelegt. Entscheidung HS-WPP 25.12.2026: sicher sind nur Prüfsumme und Herkunft (Quelldatei + Seiten); ähnlicher Text allein ist nie „schon da“ – lieber doppelt als
// verloren. Zahlen, Datum und Namen ordnen nur noch die Hinweise. Der Eingang sagt, was hinter „Übernommen“ wirklich steht. Alle Daten erfunden.
//   node scripts/run-eingang-befund-tests.mjs              → grün
//   node scripts/run-eingang-befund-tests.mjs --gegenprobe → Stand 2.28.143 (__textAlleinAlt): muss ROT werden (exit 1)
if (process.argv.includes("--gegenprobe")) globalThis.__textAlleinAlt = true;
const { aehnlicherBrief, organizerGegenstueck, textAehnlich, textVergleich, merkmaleWidersprechen, textMerkmale, NUR_TEXT, ORGANIZER_AKTUALISIERT, SCHON_IN_AKTE, ueberschrieben } = await import("../lib/organizer-aktualisieren.ts");
const { eingangBefunde, befundOffen, quelleText, wiedererkannt } = await import("../lib/eingang-befund.ts");
const { eingangAufraeumen } = await import("../lib/eingang-bestand.ts");
let gruen = 0, rot = 0;
const soll = (name, bed, mehr = "") => { if (bed) { gruen++; console.log(`🟢 ${name}`); } else { rot++; console.log(`🔴 ${name}${mehr ? ` – ${mehr}` : ""}`); } };
const hu = ({ kz, fin, tag, km, nr, anrede = "Herrn Ole Probe" }) => `Prüfstelle Beispielstadt GmbH Musterweg 1 12345 Beispielstadt Telefon 01234 567890\n${anrede}\nBescheinigung über die Durchführung der Hauptuntersuchung nach Paragraph 29 der Straßenverkehrszulassungsordnung\n`
  + `Bericht Nummer ${nr} Datum der Untersuchung ${tag} Amtliches Kennzeichen ${kz} Fahrzeugidentifizierungsnummer ${fin} Stand des Wegstreckenzählers ${km} Kilometer\n`
  + "Das Fahrzeug wurde nach den geltenden Vorschriften untersucht. Es wurden keine Mängel festgestellt. Die Prüfplakette wurde zugeteilt. Untersuchungsentgelt einschließlich Teiluntersuchung Abgasverhalten nach den geltenden Entgelten in bar erhalten. "
  + "Bitte bewahren Sie diesen Bericht bis zur nächsten Hauptuntersuchung sorgfältig auf und führen Sie ihn auf Verlangen zuständigen Personen vor. Der amtlich anerkannte Sachverständige oder Prüfingenieur Unterschrift und Stempel der Prüfstelle.";
const A = hu({ kz: "XX-AB 123", fin: "WAAZZZ00000000111", tag: "05.01.2015", km: "84.120", nr: "4711001" }), B = hu({ kz: "XX-CD 987", fin: "WBBZZZ00000000222", tag: "09.02.2016", km: "121.733", nr: "4820417" });
const alt = { id: "DOC-A", checksum: "a", originalName: "Scan 7 – Brief 3 von 12.pdf", sizeBytes: 1000, textAuszug: A, addedAt: "2026-12-01T08:00:00.000Z" };
const finde = (docs, name, text, mehr = {}) => organizerGegenstueck(docs, { checksum: "neu", name, size: 2000, text, ...mehr });
// einige Lesefehler, wie sie „Schnell“ statt „Genau“ macht (ein Zehntel der Wörter)
const umlaut = (t) => t.replace(/Prüf/g, "Pruf").replace("Mängel", "Mangel").replace("nächsten", "nachsten");

soll(`Zwei Prüfbescheinigungen (anderes Auto, anderes Jahr) sind sich ähnlich (${textAehnlich(A, B).toFixed(2)}) und trotzdem zwei Briefe`, textAehnlich(A, B) > 0.8 && finde([alt], "Scan 7 – Brief 9 von 12.pdf", B) === null);
soll("Auch bei gleichem Namen „Brief 3 von 12“ (50-%-Regel)", finde([alt], "Scan 7 – Brief 3 von 12.pdf", B) === null);
soll("Ähnlicher, sogar gleicher Text ALLEIN ist nie „schon da“ (Entscheidung 25.12.2026: lieber doppelt als verloren)", finde([alt], "Scan 7 – Brief 4 von 13.pdf", umlaut(A)) === null && finde([alt], "Scan 7 – Brief 3 von 12.pdf", A) === null);
soll("Gleicher Name und gleiche Größe allein ebenso, auch ohne Prüfsumme an der alten Unterlage", finde([{ ...alt, originalName: "Scan.pdf", sizeBytes: 2000 }], "Scan.pdf", A) === null && finde([{ ...alt, checksum: null, originalName: "Scan.pdf", sizeBytes: 2000 }], "Scan.pdf", A) === null);
soll("Sicher bleibt sicher: gleiche Prüfsumme und gleiche Herkunft (Quelldatei + Seiten)", organizerGegenstueck([alt], { checksum: "a", name: "egal.pdf", size: 1 })?.wie === "pruefsumme" && finde([{ ...alt, organizerHerkunft: { datei: "Scan 7.pdf", groesse: 900, seiten: [3] } }], "x.pdf", B, { herkunft: { datei: "Scan 7.pdf", groesse: 900, seiten: [3] } })?.wie === "herkunft");
const h1 = aehnlicherBrief([alt], { name: "Scan 7 – Brief 4 von 13.pdf", text: umlaut(A) }), h2 = aehnlicherBrief([alt, { ...alt, id: "DOC-Z", textAuszug: umlaut(B) }], { name: "Scan 7 – Brief 9 von 12.pdf", text: B });
soll("Hinweis „ähnlich wie“: derselbe Brief neu getrennt ohne Widerspruch; bei mehreren steht der ohne Widerspruch vorn", h1?.doc.id === "DOC-A" && h1.widerspruch === false && h2?.doc.id === "DOC-Z" && !h2.widerspruch && aehnlicherBrief([alt], { name: "Scan 7 – Brief 9 von 12.pdf", text: B })?.widerspruch === true);
soll("Kein Hinweis bei anderem Stapel oder ohne Text", aehnlicherBrief([alt], { name: "Scan 8 – Brief 1 von 2.pdf", text: A }) === null && aehnlicherBrief([alt], { name: "Scan 7 – Brief 1 von 2.pdf", text: "" }) === null);
soll("Vergleich: gleich · anders · unklar (eine Zahl fehlt auf einer Seite, gar kein Text)", textVergleich(A, umlaut(A)) === "gleich" && textVergleich(A, B) === "anders" && textVergleich(A, A.replace("4711001", "")) === "unklar" && textVergleich(A, "") === "unklar" && textVergleich("nur Worte", "nur Worte") === "unklar");
soll("Anderes Datum oder andere Person in der Anschrift ist „anders“", textVergleich(A, A.replace("05.01.2015", "05.01.2017")) === "anders" && textVergleich(A, A.replace("Herrn Ole Probe", "Frau Ida Probe")) === "anders");

// Klaus' Lage: B wurde für A gehalten; A trägt seitdem die Herkunft von B und den Vermerk im Protokoll
const herkunftB = { datei: "Scan 7.pdf", groesse: 900, seiten: [9] }, verdreht = { ...alt, organizerHerkunft: herkunftB };
const protokoll = [{ id: "p1", at: "2026-12-24T17:00:00.000Z", action: ORGANIZER_AKTUALISIERT, recordId: "DOC-A", details: `Titel: „x“ → „y“ · ${NUR_TEXT} – Datei bleibt die vorhandene` }, { id: "p0", at: "2026-12-01T08:00:00.000Z", action: "Dokument erfasst", recordId: "DOC-A", details: "" }];
const ueberText = new Set(["DOC-A"]);
soll("Brief B noch einmal übergeben (gleiche Herkunft wie der falsche Vermerk) → wird jetzt eigene Unterlage", finde([verdreht], "Scan 7 – Brief 9 von 12.pdf", B, { herkunft: herkunftB, ueberText }) === null);
soll("… auch wenn eine Zahl unlesbar ist (im Zweifel neu ablegen)", finde([verdreht], "Scan 7 – Brief 9 von 12.pdf", A.replace("4711001", ""), { herkunft: herkunftB, ueberText }) === null);
soll("War es wirklich derselbe Brief (gleiche Angaben), gilt die Herkunft weiter – nichts doppelt", finde([verdreht], "Scan 7 – Brief 9 von 12.pdf", umlaut(A), { herkunft: herkunftB, ueberText })?.wie === "herkunft");
soll("Richtige Herkunft gilt weiter, auch bei Lesefehlern in Zahlen (kein Vermerk „nur Text“)", finde([{ ...alt, organizerHerkunft: herkunftB }], "Scan 7 – Brief 9 von 12.pdf", A.replace("4711001", "4711OO1"), { herkunft: herkunftB })?.wie === "herkunft");

const zeile = (id, o = {}) => ({ id, status: "Übernommen", savedDocumentId: "DOC-A", addedAt: "2026-12-24T17:00:00.000Z", file: { name: "Scan 7 – Brief 9 von 12.pdf", size: 2000 }, analysis: { contentHint: B, title: "B" }, organizerFertig: { herkunft: herkunftB }, ...o });
const dok = (o = {}) => ({ ...verdreht, titel: "Bescheinigung · Prüfstelle Beispielstadt", ...o });
const bef = async (q, docs, p = protokoll) => Object.fromEntries([...await eingangBefunde(q, docs, p)].map(([k, v]) => [k, v.art]));
soll("Eingang: der verschluckte Brief B heißt „verwechselt“, der echte A nicht", JSON.stringify(await bef([zeile("b"), zeile("a", { analysis: { contentHint: A } })], [dok()])) === '{"b":"verwechselt"}' && befundOffen({ art: "verwechselt" }));
const unklar = (await eingangBefunde([zeile("b", { analysis: { contentHint: A.replace("4711001", "") } })], [dok()], protokoll)).get("b");
soll("Fehlt auf einer Seite eine Zahl, steht die Zeile auch da – als „bitte vergleichen“", unklar?.art === "verwechselt" && unklar.unklar === true);
soll("Der Satz an den Organizer bleibt wortgleich (daran erkennt er „lag schon da“)", SCHON_IN_AKTE === "Lag schon in der Familienakte – dort aktualisiert.");
soll("Die Zeile nennt Quelldatei und Seiten, damit nur dieser Scan noch einmal übergeben werden muss; ohne Herkunft steht keine da", unklar.quelle === "Scan 7.pdf, Seite 9" && quelleText({ datei: "S.pdf", groesse: 1, seiten: [3, 4, 5] }) === "S.pdf, Seite 3–5" && !(await eingangBefunde([zeile("b", { organizerFertig: undefined })], [dok()], protokoll)).get("b").quelle);
soll("„Ist derselbe Brief“ vom Nutzer bestätigt → kein Hinweis mehr; die eigene Zeile der Unterlage ist nie verdächtig", JSON.stringify(await bef([zeile("b", { dasselbe: true }), zeile("a", { addedAt: "2026-12-01T07:59:00.000Z", analysis: { contentHint: "kurz" } })], [dok()])) === "{}");
soll("Liegt B inzwischen als eigene Unterlage da, verschwindet der Hinweis", JSON.stringify(await bef([zeile("b")], [dok(), { ...dok(), id: "DOC-B", textAuszug: B }])) === "{}");
soll("Ohne den Vermerk „nur Text“ wird nichts verdächtigt", JSON.stringify(await bef([zeile("b")], [dok()], protokoll.slice(1))) === "{}");
const w = (p, docs = [], o = {}) => bef([zeile("x", { savedDocumentId: "WEG", ...o })], docs, p);
soll("Unterlage weg, derselbe Brief liegt als neue da → „gleich“", (await w([], [{ ...dok(), id: "NEU", organizerHerkunft: null, textAuszug: umlaut(B) }])).x === "gleich");
soll("Unterlage weg, nur ein ähnlicher Brief da → nicht „gleich“", (await w([], [{ ...dok(), organizerHerkunft: null }])).x === "fremd");
soll("Unterlage weg, im Protokoll endgültig gelöscht → „geloescht“ mit Tag", (await eingangBefunde([zeile("x", { savedDocumentId: "WEG" })], [], [{ at: "2026-12-20T10:00:00.000Z", action: "Endgültig gelöscht", recordId: "WEG" }, { action: "Dokument erfasst", recordId: "WEG" }])).get("x")?.am === "2026-12-20T10:00:00.000Z");
soll("Unterlage weg, war hier erfasst, keine Löschung → „fehlt“ (offen, rot)", (await w([{ at: "2026-12-20T10:00:00.000Z", action: "Dokument erfasst", recordId: "WEG" }])).x === "fehlt" && befundOffen({ art: "fehlt", am: "" }));
soll("Unterlage weg, im Protokoll unbekannt → „fremd“ (andere Akte), nicht offen", (await w([])).x === "fremd" && !befundOffen({ art: "fremd" }));
soll("Zählt die nur am Text wiedererkannten Briefe (je Unterlage einmal)", wiedererkannt([zeile("a"), zeile("b"), zeile("c", { savedDocumentId: "ANDERE" })], protokoll) === 1);
const u = ueberschrieben(`${NUR_TEXT} – Datei bleibt die vorhandene · Titel: „Bescheinigung · Muster · 05.01.2015“ → „Bescheinigung · Muster · 09.02.2016“ · Datum: „–“ → „2016-02-09“ · Angaben aus dem Organizer (Art, Absender, Betrag …)`);
soll("Liest aus dem Protokoll, was überschrieben wurde (Titel mit „·“, leeres Datum)", u.titel?.alt === "Bescheinigung · Muster · 05.01.2015" && u.titel.neu.endsWith("2016") && u.documentDate?.alt === null && !u.category);
soll("Aufräumen: zwei verschiedene Briefe auf derselben Unterlage – beide Zeilen bleiben; derselbe Brief zweimal – der ältere geht", eingangAufraeumen([zeile("b"), zeile("a", { addedAt: "2026-12-23T17:00:00.000Z", analysis: { contentHint: A } })], new Date("2026-12-25")).size === 0
  && [...eingangAufraeumen([zeile("b"), zeile("b2", { addedAt: "2026-12-23T17:00:00.000Z" })], new Date("2026-12-25"))].join() === "b2");
soll("Abgeschnittener Text (über 4000 Zeichen) ist kein Widerspruch", !merkmaleWidersprechen(textMerkmale(`${"Wort ".repeat(798)}Nummer 471100199`), textMerkmale(`${"Wort  ".repeat(700)}Nummer 471100199 Ende`.repeat(2))));
console.log(`\nEingang-Befund: ${gruen} grün · ${rot} rot`);
process.exit(rot ? 1 : 0);
