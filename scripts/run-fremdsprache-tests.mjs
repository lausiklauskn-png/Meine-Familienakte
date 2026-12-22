// 2.28.138 (HS5, Datenschutz): Text in einer anderen Sprache wird erkannt, bevor er an eine KI geht (lib/fremdsprache.ts); jeder Weg zur KI fragt
// vorher (app/fremd-frage.ts). Alle Angaben erfunden. Gegenprobe `--gegenprobe` (__fremdAlt = Stand bis 2.28.137): jeder Fall ROT.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const GEGEN = process.argv.includes("--gegenprobe"); if (GEGEN) globalThis.__fremdAlt = true;
const { fremdsprachig, fremdOffen, fremdErlauben, fremdVergessen, FREMD_FRAGE, FREMD_NEIN } = await import("../lib/fremdsprache.ts");
let gruen = 0, rot = 0;
const fall = (name, f) => { try { f(); gruen++; console.log(`🟢 ${name}`); } catch (e) { rot++; console.log(`🔴 ${name} – ${String(e.message).split("\n")[0]}`); } };
const immer = (name, f) => (GEGEN ? undefined : fall(name, f)); // gilt im alten wie im neuen Stand
const FREMD = {
  Englisch: "Dear Mrs Testfield,\nplease pay the invoice by 12 March. You live at 14 Meadow Road, Leeds LS1 4AP. Passport no. 533401372.",
  "englische Anschrift": "Mr John Probewood, 221 Harbour Street, Springfield, IL 62704, call (217) 555-0134.",
  Russisch: "Уважаемая Анна Петровна Тестова! Ваш адрес: ул. Садовая, д. 12, кв. 5.", Polnisch: "Szanowna Pani Anna Testowa, ul. Kwiatowa 12, 00-001 Warszawa.",
  Türkisch: "Sayın Ayşe Deneme, Çiçek Sokak 12, İstanbul. Lütfen faturayı ödeyin.", Französisch: "Madame, votre facture est due. Vous habitez 12 rue des Lilas à Lyon.",
  Spanisch: "Estimada señora Prueba, le rogamos pagar la factura por favor.", Italienisch: "Gentile signora Prova, la fattura è scaduta.",
  Niederländisch: "Geachte mevrouw Proef, wij hebben uw betaling niet ontvangen.", Tschechisch: "Vážená paní Zkušební, prosím zaplaťte fakturu.",
  Ungarisch: "Tisztelt Próba Anna, kérjük fizesse be az összeget.", Griechisch: "Αγαπητή κυρία Δοκιμή, παρακαλώ πληρώστε.", Arabisch: "السيدة آنا المحترمة، يرجى دفع الفاتورة",
};
fall("Kurze Zeilen (Beleg, Suchfrage, nur Anschrift) – allein und mitten in einem langen deutschen Auftrag", () => {
  const deutsch = "Bitte ordne die folgenden Unterlagen ein und antworte nur mit der Liste.\n".repeat(20);
  for (const t of ["BILL TO: John Inventedson, 12 Elm Street, Sampletown", "Refund 50.00 EUR to John Inventedson", "FATURA\nAlıcı: Kerem Örnekoğlu\nToplam 119,00 EUR", "12 rue des Tilleuls, 75999 Exempleville", "Rogamos devolver 50,00 EUR a Lucía Inventada", "Si prega di rimborsare 50,00 EUR a Ginevra Inventati", "ИНН 770099012345 счёт", "Passport No. 533401372, date of birth 12 March 1980", "Phone 0113 496 0123, John Probewood, 14 Meadow Road"])
    for (const x of [t, `${deutsch}${t}\n${deutsch}`]) assert.ok(fremdsprachig(x), t);
});
for (const [s, t] of Object.entries(FREMD)) fall(`${s} erkannt, auch mitten in einem deutschen Auftrag`, () => {
  assert.ok(fremdsprachig(t)); const deutsch = "Bitte ordne die folgenden Unterlagen ein und antworte nur mit der Liste. Die Namen sind durch Platzhalter ersetzt.\n".repeat(20);
  assert.ok(fremdsprachig(`${deutsch}### T1\n${t}\n${deutsch}`), "im Auftrag");
  assert.ok(fremdsprachig(t.replace(/Anna|John|Testfield/g, "⟦NAME-1⟧")), "schon teilweise verdeckt");
});
immer("Deutsche Texte, fremde Namen und Produktnamen lösen keine Frage aus", () => {
  for (const t of ["Sehr geehrte Frau Testfeld, bitte zahlen Sie den Betrag bis 12.03. an die Stadtwerke.", "Adobe Creative Cloud All Apps, The North Face Jacke, Bed and Breakfast London, USB-C Cable for iPhone, House of Cards", "Best of Rock – Tickets for the Show in Kiel, 2 Karten zu je 40 EUR",
    "Łukasz Testowski, Çiçek Deneme, José Prueba, Zoë Prova", "De La Cruz, Maria; Van der Heide, Ole; El Hadi, Omar", "α, β und γ sind Winkel. Ω = 5", "Netflix Premium Monthly, Spotify Family, Amazon Prime Video, Google One", "TÜV NORD IT OR NO", "Mr. Wash Autoservice AG Rechnung 12,50 EUR", "10 Euro pro St. und 5 Stück", "via Telefon 0431 987654", "Amazon Prime Mitgliedschaft 8,99", "Café Crème 3,20", "Honorar (russisch): счёт, Rechnung 12", ""]) assert.equal(fremdsprachig(t), false, t);
  for (const d of readdirSync(new URL("../tests/testdateien/", import.meta.url)).filter((x) => /\.(txt|csv)$/.test(x))) assert.equal(fremdsprachig(readFileSync(new URL(`../tests/testdateien/${d}`, import.meta.url), "utf8")), false, d);
});
fall("Ein Ja gilt für genau diesen Text, auch in Teilen und im nächsten Auftrag; ein anderer fragt neu", () => {
  fremdVergessen(); assert.ok(fremdOffen(FREMD.Englisch)); fremdErlauben(FREMD.Englisch); assert.equal(fremdOffen(FREMD.Englisch), false);
  assert.equal(fremdOffen(`Bitte übersetze:\n${FREMD.Englisch}\nDanke.`), false); assert.ok(fremdOffen(`${FREMD.Englisch}\n${FREMD.Polnisch}`), "neuer Text dabei"); fremdVergessen(); assert.ok(fremdOffen(FREMD.Englisch));
});
immer("Der Satz der Rückfrage ist fest und trägt nichts aus dem Text; lange Texte in einem Durchgang", () => {
  assert.ok(!/\$\{/.test(FREMD_FRAGE + FREMD_NEIN)); const t0 = Date.now(); fremdsprachig("Betrag Haus Baum ".repeat(200000)); fremdsprachig("a".repeat(1_000_000)); assert.ok(Date.now() - t0 < 3000, `${Date.now() - t0} ms`);
});
immer("Jeder Weg zu einer KI fragt vorher: Claude, Mistral, Pseudo-Fenster, ✦, Sortieren, Ausfüllen, Vorschläge, Kopier-Aufträge, Organizer", () => {
  const lies = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  for (const [p, muster] of [["app/claude-bote.ts", /!o\.offen && !await fremdFrage\(letzterText\(bitte[^\n]*throw/], ["app/mistral-senden.ts", /if \(!await fremdFrage\(fassung\)\) throw[^\n]*\n\s*const r = await fetch/], ["app/pseudo-knopf.tsx", /(?:await fremdFrage\([\s\S]*){2}/],
    ["app/ki-auftrag-dialog.tsx", /(?:darfHinaus\(auftrag\.text\)[\s\S]*){3}/], ["app/ki-sortieren-eingang.tsx", /(?:await darfHinaus\(\)[\s\S]*){2}/], ["app/ausfuellen-dialog.tsx", /(?:darfHinaus\(ki\.text\)[\s\S]*){2}/], ["app/app-vorschlaege.tsx", /await fremdFrage\(r\.text\)/],
    ["stapel-werkzeug/ki-kopieren.tsx", /await darfHinaus\?\.\(jetzt\.auftrag\)[^\n]*clipboard/], ["stapel-werkzeug/stapel-pruefen.tsx", /<KiKopierFenster[^\n]*darfHinaus=/], ["app/ki-mehrere.tsx", /<KiKopierFenster[^\n]*darfHinaus=/], ["app/akte-ki.ts", /darfHinaus: async/], ["app/organizer-seite.tsx", /await fremdFrage\(text\)/]]) assert.match(lies(p), muster, p);
  // Wer sonst direkt mit einer KI spräche, stünde hier: nur diese zwei Dateien rufen eine KI auf
  const rufer = readdirSync(new URL("../app/", import.meta.url)).filter((d) => /\.tsx?$/.test(d) && /@anthropic-ai\/sdk"|fetch\(MISTRAL_ADRESSE/.test(lies(`app/${d}`))); assert.deepEqual(rufer.sort(), ["claude-bote.ts", "mistral-senden.ts"]);
});
console.log(`Text in einer anderen Sprache: ${gruen} grün · ${rot} rot${GEGEN ? " (Gegenprobe, erwartet rot)" : ""}`);
process.exit(GEGEN ? (gruen ? 0 : 1) : rot ? 1 : 0);
