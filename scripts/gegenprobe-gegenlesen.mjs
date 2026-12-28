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
  ["Datum ohne Gegenprobe", `${KERN}kern.ts`, "a.datum, da && liest, da && liest", "a.datum, true, da && liest"],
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
