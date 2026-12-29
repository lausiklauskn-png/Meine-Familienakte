// Gegenprobe zu run-gegenlesen-tests.mjs: jede Sabotage am Kern oder Anschluss muss die Proben rot machen. Läuft in einer Kopie im Temp-Ordner, das Repo bleibt unberührt.
//   node scripts/gegenprobe-gegenlesen.mjs      NUR_FALL=<Teil des Namens> für einen Fall
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"; import { spawnSync } from "node:child_process"; import { tmpdir } from "node:os"; import { join } from "node:path";
const ort = mkdtempSync(join(tmpdir(), "gegenlesen-")), KERN = "lib/gegenlesekern/";
for (const d of ["lib", "app", "tools", "scripts", "stapel-werkzeug", "package.json", "tsconfig.json"]) cpSync(d, join(ort, d), { recursive: true }); for (const d of ["public", "node_modules", "native"]) symlinkSync(join(process.cwd(), d), join(ort, d));
const FAELLE = [
  ["erst gekürzt, dann verdeckt", `${KERN}kern.ts`, "w.tor.verdecken(roh, { ...r.map })", "w.tor.verdecken(roh.slice(0, 18000), { ...r.map })"],
  ["Maske fällt weg", `${KERN}kern.ts`, "text = v.text; map = v.map;", "map = v.map;"],
  ["zweites Netz vor dem Senden fehlt", `${KERN}kern.ts`, "if (!r.offen && w.leck(nachricht))", "if (false)"],
  ["Personenliste unverdeckt", `${KERN}kern.ts`, "return einzeilig(r.text); };", "return einzeilig(t); };"],
  ["Anweisung im Brief geht hinaus", `${KERN}kern.ts`, "if (funde.length) return", "if (false) return"],
  ["Ende des Inhalts nicht entschärft", `${KERN}kern.ts`, "k.text.replace(/<(\\s*\\/?\\s*unterlage)/gi, \"‹$1\")", "k.text"],
  ["Betrag gilt ohne Textstelle", `${KERN}kern.ts`, "if (!wo.length) return { sicher: false,", "if (!wo.length) return { sicher: true,"],
  ["Betrag gilt, auch wenn das Gerät anders liest", `${KERN}kern.ts`, "if (f.cent === cent && f.sicher)", "if (f.sicher)"],
  ["Datum ohne Gegenprobe", `${KERN}kern.ts`, "a.datum, p.sicher, p.grund", "a.datum, true, p.grund"],
  ["von Hand Gesetztes wird vorgeschlagen", `${KERN}kern.ts`, "const hand = !!u.vonHand[feld]", "const hand = false && !!u.vonHand[feld]"],
  ["unbekannte Kennung gilt", `${KERN}kern.ts`, "+m[1] <= n ? +m[1] - 1 : -1", "true ? 0 : -1"],
  ["schon Gelesenes noch einmal", `${KERN}kern.ts`, "if (schonGelesen(k)) { aus.schon++; continue; }", ""],
  ["Grenze erst nach der Anfrage", `${KERN}lauf.ts`, "+ v.hoechstensEur > l.grenzeEur) { if", "> l.grenzeEur) { if"],
  ["laufende Anfragen zählen nicht", `${KERN}lauf.ts`, "l.bezahltEur + l.verlorenEur + Object.values(l.unterwegs).reduce((a, b) => a + b, 0)", "l.bezahltEur + l.verlorenEur"],
  ["Verlorenes nach hartem Ende vergessen", `${KERN}lauf.ts`, "{ l.verlorenEur += eur; delete l.unterwegs[id]; }", "{ void eur; delete l.unterwegs[id]; }"],
  ["Antwort nicht mit gespeichert", `${KERN}lauf.ts`, "() => d.sichern(bild, e)", "() => d.sichern(bild)"],
  ["Netzausfall hält den Lauf an", `${KERN}lauf.ts`, "if (e.art === \"schluessel\" || e.art === \"recht\")", "if (e.art !== \"anfrage\")"],
  ["kaputte Antwort endlos wiederholt", `${KERN}lauf.ts`, "if (n >= 2 || a.endgueltig)", "if (n >= 9)"],
  ["abgeschnittene Antwort gilt", `${KERN}anfrage.ts`, "if (roh.stop_reason === \"refusal\") return { eur, antwort: null, grund: ABGELEHNT, endgueltig: true };", ""],
  ["zwei Lesarten gelten als sicher", "lib/gegenlesen-akte.ts", "return zwei ? { ...f, sicher: false, grund: zwei } : f;", "void zwei; return f;"],
  ["Übernehmen überschreibt von Hand", "app/local-vault.ts", "if (hand[v.feld] || !gleich(heute, v.alt)) continue; d.notes", "d.notes"],
  ["Beträge von Hand überschrieben", "app/local-vault.ts", "if (betragHand.has(id)) continue;\n          const b", "const b"],
  ["Rückgängig ohne Beträge", "app/local-vault.ts", "if (betragGleich && betragAnders) { if (r.vor.betraege)", "if (false) { if (r.vor.betraege)"],
  ["Gesundheit geht hinaus", "lib/gegenlesen-akte.ts", "gesperrt: o.gesundheitVerdeckt && istGesundheitsUnterlage({ bereich: u.bereich, art: u.art, titel: u.titel, text }) ? GESUNDHEIT_BLEIBT : null });", "gesperrt: null });"],
  // Befunde der unabhängigen Prüfung: jeder Fall stellt das alte Verhalten wieder her
  ["gespeicherte Antwort zählt nicht als bezahlt", `${KERN}kern.ts`, "{ ...k, gelesen: { fassung: e.fassung, spur: e.spur } } : k;", "k : k;"],
  ["alte Antwort nimmt neueren Merker weg", "app/local-vault.ts", "|| d.gegengelesen.am > m.am)", ")"],
  ["nur der erste Abriss je Unterlage zählt", `${KERN}lauf.ts`, "if (abriss) { l.verlorenEur += offen;", "if (abriss) { if (!abrisse.has(id)) l.verlorenEur += offen;"],
  ["kurzer Abriss zählt gar nicht", `${KERN}lauf.ts`, "e.angefangen || (e.art === \"netz\" && !e.nichtGesendet)", "e.angefangen"],
  ["Abriss ohne Ende wiederholt", `${KERN}lauf.ts`, "if (n >= ABRISSE_JE_UNTERLAGE)", "if (n >= 99)"],
  ["Serie hält nicht an", `${KERN}lauf.ts`, "if (abriss && inFolge >= ABRISSE_IN_FOLGE)", "if (false)"],
  ["unbekannter Fehler zählt nicht", `${KERN}lauf.ts`, "{ l.verlorenEur += offen; throw e; }", "{ throw e; }"],
  ["sendet, ohne nachzusehen", `${KERN}lauf.ts`, "if (!await d.erreichbar().catch(() => false))", "if (await d.erreichbar().catch(() => false) && false)"],
  ["Höchstpreis zu knapp für Zahlen", `${KERN}kern.ts`, "new TextEncoder().encode(a.nachricht).length + 400", "Math.ceil(tokenVon(a.nachricht.length) * 1.4) + 400"],
  ["Rückgängig nur für das letzte Übernehmen", `${KERN}lauf.ts`, "[...(l || []), s] : [...(l || [])]", "[s] : []"],
  ["Rückgängig in falscher Reihenfolge", `${KERN}lauf.ts`, "[...weg].reverse()", "[...weg]"],
  ["Betrag: Rolle der Stelle zählt nicht", `${KERN}kern.ts`, "if (falsch) { unklar = `dort steht ${falsch}`; continue; }", ""],
  ["Betrag: eigene Endsumme zählt nicht", `${KERN}kern.ts`, "return l.length && !l.includes(cent) ? l[0] : null;", "return null;"],
  ["„inkl. MwSt“ gilt als Mehrwertsteuer", `${KERN}kern.ts`, "const ohne = vor.replace(INKLUSIVE, \" \")", "const ohne = vor"],
  ["Datum: Zahlungstag und Geburtstag gelten", `${KERN}kern.ts`, "if (!art) return { sicher: true, da: true, grund: \"\" };", "return { sicher: true, da: true, grund: \"\" };"],
  ["Art und Bereich immer angehakt", `${KERN}kern.ts`, "sicher = einig || (ohneAngabe(alt) && !e?.sicher);", "sicher = true;"],
  ["Widerspruch des Geräts bei leerer Angabe", `${KERN}kern.ts`, "(ohneAngabe(alt) && !e?.sicher)", "ohneAngabe(alt)"],
  ["vorsichtige Anweisung geht hinaus", `${KERN}kern.ts`, "if (anweisungAnKi(roh)) return { ok: false, grund: GRUND.anweisung };", ""],
  ["Platzhalter als Wert im unverdeckten Lauf", `${KERN}kern.ts`, "if (!tor) return /[⟦⟧]/.test(t) ? \"\" : t;", "if (!tor) return t;"],
  ["„·“ im Wert zerlegt die Notiz", "lib/notiz-teil.ts", "return t.replace(", "return t; t.replace("],
  ["„·“ aus der Mail oder dem Organizer zerlegt die Notiz", "lib/notiz-teil.ts", "teile.map(notizTeil)", "teile.map(String)"],
];
const lauf = () => spawnSync("node", ["scripts/run-gegenlesen-tests.mjs"], { cwd: ort, encoding: "utf8", timeout: 40_000 });
let schlecht = 0; const pinNeu = () => spawnSync("node", ["tools/gegenlesekern-pins.mjs", "--schreiben"], { cwd: ort });
const k = lauf(); if (k.status !== 0) { console.log(`🔴 Kontrolle ohne Sabotage: ${k.stdout.split("\n").filter((z) => z.startsWith("🔴")).join("\n") || k.stderr.slice(0, 400)}`); schlecht++; } else console.log("🟢 Kontrolle ohne Sabotage grün");
const nur = process.env.NUR_FALL || ""; for (const [name, datei, alt, neu] of FAELLE.filter((f) => f[0].includes(nur))) {
  const p = join(ort, datei), vorher = readFileSync(p, "utf8"); if (vorher.split(alt).length !== 2) { console.log(`🔴 ${name}: Anker ${vorher.split(alt).length - 1}×`); schlecht++; continue; }
  writeFileSync(p, vorher.replace(alt, () => neu)); pinNeu(); const r = lauf(), rot = (r.stdout.match(/🔴/g) || []).length; writeFileSync(p, vorher); pinNeu();
  if (r.status === 0) { console.log(`🔴 ${name}: Proben blieben grün`); schlecht++; } else console.log(`🟢 ${name}: ${rot || "Abbruch"} rot`);
}
rmSync(ort, { recursive: true, force: true }); console.log(`Gegenprobe Gegenlesen: ${FAELLE.length} Sabotagen, ${schlecht} nicht gefangen`); process.exit(schlecht ? 1 : 0);
