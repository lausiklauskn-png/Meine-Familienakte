// Zieht das Portemonnaie (Haushaltsbuch) aus der Privaten Akte nach portemonnaie/ (2.28.149, Klaus 29.12.2026: „in derselben Art und Weise wie in Privatakte, nur über
// Familienakte Design“). Eine Quelle, nie abschreiben: Verbesserungen entstehen im Repo Private-Akte und kommen nur über dieses Werkzeug herein. Nie von Hand ändern.
//   node tools/portemonnaie-nachziehen.mjs --quelle ../Private-Akte [--stand <commit>]     nachziehen
//   node tools/portemonnaie-nachziehen.mjs --pruefen                                       nur vergleichen (läuft in npm run check:herkunft)
// Der Aufbau unter portemonnaie/ spiegelt die Quelle, damit deren Importe ohne Änderung stimmen. Eigen sind nur portemonnaie/klone/familienakte/ (zeigt auf den Tresor
// dieser App), anschluss.ts, thema.css und app/portemonnaie-seite.tsx. Benannte Ersetzungen (ERSETZEN) sind die einzigen Abweichungen vom Wortlaut der Quelle.
import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ziel = path.join(root, "portemonnaie"), pinDatei = path.join(ziel, "HERKUNFT.json");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const sha = (b) => createHash("sha256").update(b).digest("hex"), wo = (d) => /^(?:public|android|tests)\//.test(d) ? path.join(root, d) : path.join(ziel, d);
/** Die Oberfläche wird aus Stücken von app.js und haushalt.js zusammengesetzt: nennt ein Stück etwas, das nicht mitkam, merkt es sonst erst der Nutzer (serverDa, 2.28.164). */
async function namenFehlen() { const { ESLint } = await import("eslint"), globals = (await import("globals")).default, e = new ESLint({ cwd: root, overrideConfigFile: true, allowInlineConfig: false, overrideConfig: [{ files: ["**/*.js"], languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.browser }, rules: { "no-undef": "error" } }] });
  const l = (await e.lintText(readFileSync(path.join(ziel, "oberflaeche.js"), "utf8"), { filePath: "pm-oberflaeche.js" })).flatMap((x) => x.messages); for (const m of l) console.log(`🔴 portemonnaie/oberflaeche.js:${m.line} ${m.message}`);
  // Auch src/bank.ts ist ein Ausschnitt, und `@ts-nocheck` verschweigt dort fehlende Importe (auszugVergleichen, pdfZeilen, 2.28.170: aufgefallen wäre es erst beim Einlesen eines Auszugs)
  const ts = (await import("typescript-eslint")).default, typen = Object.fromEntries(["Awaited", "ReturnType", "Parameters", "Record", "Partial", "Pick", "Omit", "Exclude", "NonNullable", "Readonly", "ArrayLike"].map((x) => [x, "readonly"])), b = new ESLint({ cwd: root, overrideConfigFile: true, allowInlineConfig: false, overrideConfig: [{ files: ["**/*.ts"], languageOptions: { parser: ts.parser, globals: { ...globals.browser, ...typen } }, rules: { "no-undef": "error" } }] });
  const k = (await b.lintText(readFileSync(path.join(ziel, "src/bank.ts"), "utf8"), { filePath: "pm-bank.ts" })).flatMap((x) => x.messages); for (const m of k) console.log(`🔴 portemonnaie/src/bank.ts:${m.line} ${m.message}`); return l.length + k.length; }
if (process.argv.includes("--pruefen")) {
  const pin = JSON.parse(readFileSync(pinDatei, "utf8")); let rot = 0, gut = 0;
  for (const [d, s] of Object.entries(pin.dateien)) { const ist = existsSync(wo(d)) ? sha(readFileSync(wo(d))) : "fehlt"; if (ist === s) gut++; else { rot++; console.log(`🔴 portemonnaie: ${d} weicht ab: ${ist} statt ${s}`); } }
  console.log(`${rot ? "🔴" : "🟢"} portemonnaie/: ${gut} von ${gut + rot} Dateien wie aus ${pin.quelle} @ ${pin.commit.slice(0, 7)}`); process.exit(await namenFehlen() || rot ? 1 : 0);
}
const quelle = path.resolve(root, arg("--quelle", "../Private-Akte")), git = (...a) => execFileSync("git", ["-C", quelle, ...a], { maxBuffer: 1 << 27 }), commit = git("rev-parse", arg("--stand", "origin/main")).toString().trim();
const lies = (p) => git("show", `${commit}:${p}`), text = (p) => lies(p).toString("utf8");
/** Genau einmal, sonst Abbruch: ändert sich die Quelle an einer dieser Stellen, soll ein Mensch hinsehen. */
const einmal = (t, a, wozu) => { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${wozu}: „${a.slice(0, 80)}“ kommt ${n}-mal vor, erwartet einmal.`); return t.indexOf(a); };
const ausschnitt = (t, von, bis, wozu) => { const i = einmal(t, von, wozu), j = t.indexOf(bis, i + von.length); if (j < 0) throw new Error(`${wozu}: Ende „${bis}“ fehlt.`); return t.slice(i, j); };
const zeile = (t, anfang, wozu) => { const i = einmal(t, anfang, wozu); return t.slice(i, t.indexOf("\n", i) + 1); };
const ersetzen = (t, paare, wozu) => { for (const [a, b, mal = 1] of paare) { const n = t.split(a).length - 1; if (n !== mal) throw new Error(`${wozu}: „${a.slice(0, 80)}“ kommt ${n}-mal vor, erwartet ${mal}.`); t = t.split(a).join(b); } return t; };

/** Eigener Merker und eigener Zugang zum Server: das Portemonnaie der Privaten Akte verbindet sich hier nie von selbst (im Browser teilen sich beide Apps die Adresse). */
const ERSETZEN = {
  "src/abgleich.ts": [['const DB = "PrivateAkteAbgleich1"', 'const DB = "FamilienakteAbgleich1"'], ['l.request("pa-abgleich", tun)', 'l.request("fa-abgleich", tun)'],
    // Eigener Code: derselbe Name und Code in beiden Apps darf nie zwei Haushaltsbücher mischen, darum hat jede ihre eigene Tür. Beim Dazukommen gilt die eigene zuerst, dann die der Privaten Akte (0.9.80)
    ['const TUEREN = [`${FORMAT}|eigener-code`, "familienakte|eigener-code"];', 'const TUEREN = ["familienakte|eigener-code", `${FORMAT}|eigener-code`];'],
    // Je Akte ein eigener Zugang (Ordner, OneDrive, Speicher der App): sonst mischte er beim Wechsel zwei Akten
    ['s.get("jetzt")', 's.get(akteKennung())'], ['s.put(a, "jetzt")', 's.put(a, akteKennung())'], ['s.delete("jetzt")', 's.delete(akteKennung())'], ['import { teilVonDing } from "./haushalt/gleich-akte.ts";', 'import { teilVonDing } from "./haushalt/gleich-akte.ts";\nimport { akteKennung } from "../anschluss.ts";']],
  // Je Akte eine eigene Verbindung zur Einkaufsliste: das Exemplar bekommt die Kennung seiner Akte (app/portemonnaie.ts)
  "src/einkaufsliste.ts": [['const DB = "PrivateAkteEinkaufsliste1"', 'const DB = "FamilienakteEinkaufsliste1"'], ['export function einkaufslisteBauen(lernen: (neu: Gelernt) => Promise<unknown>) {', 'export function einkaufslisteBauen(lernen: (neu: Gelernt) => Promise<unknown>, akte: string) {'],
    ['merkOeffnen(DB, FACH)', 'merkOeffnen(`${DB}|${akte}`, FACH)'], ['sperre: "pa-einkaufsliste"', 'sperre: `fa-einkaufsliste|${akte}`']],
  "src/haushalt.ts": [['quelle: "private-akte"', 'quelle: "familienakte"']],
  "src/text-lesen.ts": [['"klone/familienakte/public/apps/workflow-pdf/vendor/tesseract/"', '"apps/workflow-pdf/vendor/tesseract/"'], ['"vendor/dokument/native-ocr-schrift.js"', '"vendor/ocr-schrift/native-ocr-schrift.js"'], ['const TEXT_DB = "PrivateAkteText1"', 'const TEXT_DB = "FamilienakteText1"']],
  // Der Schutz bei lückenhaftem Verzeichnis gehört hier zur offenen Akte (app/portemonnaie.ts reicht ihn herein)
  "src/rettung.ts": [['const rettung = () => (globalThis as { PrivateAkteTresor?: { rettung?: Rettung } }).PrivateAkteTresor?.rettung;', 'import { rettungHier } from "../anschluss.ts"; const rettung = (): Rettung | undefined => rettungHier();']],
  "src/bon-bild.ts": [['const WP = "klone/workflow-pdf/"', 'const WP = "apps/workflow-pdf/"'], ['"klone/familienakte/public/lesekern/seite-putzen.js"', '"lesekern/seite-putzen.js"']],
  "src/monat-geben.ts": [['quelle: "private-akte"', 'quelle: "familienakte"']],
  "src/pdf-ersatz.ts": [['"klone/familienakte/public/vendor/pdfjs"', '"vendor/pdfjs"']],
  "haushalt.js": [["'pa_pm_fach'", "'fa_pm_fach'"], ["'hb_zu'", "'fa_hb_zu'", 2], ["'pa_bank_meldung_konto'", "'fa_bank_meldung_konto'", 2], ["die Private Akte einschalten", "die Familienakte einschalten"], ["die Private Akte ausschalten", "die Familienakte ausschalten"], ["das Symbol der Privaten Akte drücken", "das Symbol der Familienakte drücken"], ["'pa_pm_gegeben'", "'fa_pm_gegeben'", 2],
    // Monat übergeben: von hier nur an BookLedgerPro und als Datei; „An die Familienakte“ gibt es hier nicht (sie ist es selbst)
    ['<button class="knopf pm-knopf" style="flex:1" data-a="an-familienakte" ${zu}>An die Familienakte</button>', ""], ["nur wenn du tippst. In der App über den Pro-Tresor, sonst als Datei.", "nur wenn du tippst, als Datei."], ["Noch einmal übergeben schadet nicht: was schon drüben ist, kommt nicht doppelt.", "Die Datei öffnest du in BookLedgerPro. Noch einmal schadet nicht: was schon drüben ist, kommt nicht doppelt."], [">An BookLedgerPro</button>", ">Für BookLedgerPro</button>"]],
};
const HINWEIS = (p, was) => `Aus lausiklauskn-png/Private-Akte ${p} (${was}). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.`;
const aus = {}, legen = (p, b) => { aus[p] = Buffer.isBuffer(b) ? b : Buffer.from(b, "utf8"); };
const ts = (p) => legen(p, `// @ts-nocheck – ${HINWEIS(p, ERSETZEN[p] ? "bis auf die benannten Ersetzungen gleich" : "Wortlaut gleich")}\n${ersetzen(text(p), ERSETZEN[p] || [], p)}`);

for (const p of git("ls-tree", "--name-only", commit, "src/haushalt/").toString().trim().split("\n")) ts(p);
for (const p of ["src/haushalt.ts", "src/rettung.ts", "src/bon-bild.ts", "src/monat-geben.ts", "src/abgleich.ts", "src/einkaufsliste.ts", "src/text-lesen.ts", "src/pdf-ersatz.ts", "src/merk-db.ts", "src/nachsehen.ts"]) ts(p);
for (const k of ["bookledger", "rezeptbuch"]) for (const d of JSON.parse(text(`klone/${k}.herkunft.json`)).auswahl) legen(`klone/${k}/${d}`, lies(`klone/${k}/${d}`));
legen("haushalt.css", lies("haushalt.css"));
// In der Quelle stehen diese Regeln in app.css: „Auszüge nachrechnen“, Vorschlag und Umsätze von Bildschirmfotos am schmalen Handy
{ const c = text("app.css"); legen("auszug.css", `/* ${HINWEIS("app.css", "Ausschnitt, Wortlaut gleich")} */\n${zeile(c, ".nra-knopf{", "app.css Auszüge")}${zeile(c, ".pm-foto{align-items", "app.css Bildschirmfotos")}`); } legen("bon-pruefen.css", lies("bon-pruefen.css"));
for (const d of ["jsQR.js", "LICENSE"]) legen(`public/vendor/jsqr/${d}`, lies(`vendor/jsqr/${d}`));
legen("public/vendor/ocr-schrift/native-ocr-schrift.js", lies("vendor/dokument/native-ocr-schrift.js"));

for (const d of ["HERKUNFT.json", "Halter.java", "HandyLager.java.vorlage", "halten.mjs"]) legen(`tests/handyfach/${d}`, lies(`tests/handyfach/${d}`));
// Android: Einkaufsliste direkt aus Mein Rezeptbuch auf demselben Gerät (Paketname und Signatur geprüft) und Kartenzahlungen aus den Mitteilungen der gewählten Bank-App (ab Werk aus). Nur Paket- und Ablagename sind andere.
for (const [art, n] of [["main", "ListeAnnehmen"], ["main", "PaListePlugin"], ["test", "ListeAnnehmenTest"], ["main", "BankMeldungen"], ["main", "BankMeldungDienst"], ["main", "BankAblage"], ["main", "PaBankPlugin"], ["test", "BankMeldungenTest"]]) {
  const p = `android/app/src/${art}/java/de/familyprojekt/privateakte/${n}.java`;
  legen(p.replace("privateakte", "familienakte"), `// ${HINWEIS(p, "Wortlaut gleich, anderer Paketname")}\n${ersetzen(text(p), [["package de.familyprojekt.privateakte;", "package de.familyprojekt.familienakte;"], ...(n === "BankAblage" ? [['"private-akte-bank-meldungen"', '"familienakte-bank-meldungen"']] : [])], p)}`);
}
legen("tests/bank-mitteilungen.tsv", lies("tests/bank-mitteilungen.tsv"));
// Nur für die Probe: der echte Briefkasten des Servers (Repo Datei-Post), wie ihn die Private Akte benutzt
for (const d of ["briefkasten.mjs", "freischalten.mjs", "server.mjs", "HERKUNFT.json"]) legen(`tests/briefkasten/${d}`, lies(`tests/briefkasten/${d}`));

// Konten und Kontoauszug: in der Quelle ein Stück von src/tresor.ts
{ const t = text("src/tresor.ts"), imp = (n) => zeile(t, `import { ${n}`, "tresor.ts Importe");
  legen("src/bank.ts", `// @ts-nocheck – ${HINWEIS("src/tresor.ts", "Ausschnitt geld und bank")}
import { akteFuerAbgleich, akteNachAbgleichSchreiben, browserVault, createLocalFamilyRecord, createLocalFamilyRelation, readLocalDocumentFile, readLocalVaultData, saveLocalDocument } from "../klone/familienakte/app/local-vault.ts";
import { registerErneut } from "../anschluss.ts";
${imp("auszugVergleichen")}${imp("auszugText")}${imp("aufnahmeTag")}${imp("parseEuroToCents")}${imp("parseBankauszug")}${imp("leseAuszugText")}${imp("errateCsv")}${imp("xlsxZeilen")}${zeile(t, "type Stand = Awaited<", "tresor.ts Stand")}${zeile(t, "const lebt = (r:", "tresor.ts lebt")}
${ausschnitt(t, "type Posten = { id: string; titel", "\n};\n// ", "tresor.ts geld").trimEnd()}
};
// ${ausschnitt(t, "Bank im Portemonnaie (0.8.0", "\n};\n", "tresor.ts bank")}
};
export { bank, geld };
`); }

// Oberfläche: haushalt.js und die Teile aus app.js, in einer Funktion. Was dort Fenster und Seite sind, reicht die Familienakte herein (app/portemonnaie-seite.tsx).
{ const a = text("app.js"), kopf = ersetzen(ausschnitt(a, "/* Portemonnaie, echt (0.7.0)", "function sortierer(){", "app.js Portemonnaie"), [["'pa_pm_gegeben'", "'fa_pm_gegeben'"]], "app.js Portemonnaie"), tun = ersetzen(ausschnitt(a, " 'pm-monat': e =>", " 'bon-start':", "app.js Knöpfe"), [["'pa_pm_fach'", "'fa_pm_fach'"]], "app.js Knöpfe"), tipp = ausschnitt(a, "const tippKey = f =>", "/* Angefangenes bleibt", "app.js Tipp-Brücke");
  legen("oberflaeche.js", `// @ts-nocheck
/* eslint-disable */
// ${HINWEIS("app.js und haushalt.js", "zusammengesetzt, Wortlaut bis auf die benannten Ersetzungen gleich")}
/** \`huelle\`: was in der Quelle app.js mitbringt. \`document\` ist hier nur das Fenster des Portemonnaies, nie die ganze Seite. */
export function portemonnaieBauen(huelle) {
const { document, window, $, T, s, echt, esc, ic, toast, geben, echtLaden, fEcht, confirm, addEventListener, setInterval, arbeitet, arbeitZeichen, hintergrund, PAFrage, vollbildZu, paTresor, anFaSenden, fStadt, zbAufbauen, br, brLesen } = huelle, A = { sprache: () => huelle.spracheZeigen() };
const stadtNeu = () => huelle.zeichnen(tippMerken, tippSetzen, portemonnaie);
${zeile(a, "const tagText = t =>", "app.js tagText")}${zeile(a, "const fehlerText = e =>", "app.js fehlerText")}${zeile(a, "const infoI = (t, wo) =>", "app.js infoI")}${zeile(a, "const serverDa = l =>", "app.js serverDa")}${zeile(a, "const serverSteht = l =>", "app.js serverSteht")}${tipp}
${kopf}
Object.assign(A, {
${tun}});
document.addEventListener('submit', ev => { if (ev.target.dataset?.form === 'pm-konto') { ev.preventDefault(); pmKontoSpeichern(ev.target); } });
${ersetzen(text("haushalt.js"), ERSETZEN["haushalt.js"], "haushalt.js")}
${ersetzen(text("bon-pruefen.js"), ERSETZEN["bon-pruefen.js"] || [], "bon-pruefen.js")}
return { A, hb, pm, stadtNeu, hbBons, hbGleichen, /** Alles zuklappen, Mikrofon aus */ zusammen: hbZusammen, oeffnen(){ hbZusammen(); pm.liste = null; hb.meldung = null; hb.form = null; hb.offen = null; stadtNeu(); } };
}
`); }

for (const [p, b] of Object.entries(aus)) if (/^(?:src\/|oberflaeche)/.test(p)) { const m = /["'`](?:klone\/[^"'`]+\.js|(?:rahmen|native)\/[^"'`]+)["'`]/.exec(b.toString("utf8").replace(/^import .*$|^export .* from .*$/gm, "")); if (m) throw new Error(`${p}: Pfad ${m[0]} gibt es in dieser App nicht – in ERSETZEN eintragen.`); }
mkdirSync(ziel, { recursive: true }); const dateien = {};
for (const [p, b] of Object.entries(aus)) { mkdirSync(path.dirname(wo(p)), { recursive: true }); writeFileSync(wo(p), b); dateien[p] = sha(b); }
writeFileSync(pinDatei, JSON.stringify({ quelle: "lausiklauskn-png/Private-Akte", commit, stand: new Date().toISOString().slice(0, 10), hinweis: "Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs. Prüfsummen der fertigen Dateien; Abweichungen vom Wortlaut stehen dort unter ERSETZEN.", dateien }, null, 1) + "\n");
console.log(`${Object.keys(dateien).length} Dateien aus der Privaten Akte @ ${commit.slice(0, 7)} nach portemonnaie/`);
