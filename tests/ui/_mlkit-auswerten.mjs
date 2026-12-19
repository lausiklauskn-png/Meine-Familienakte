// 2.28.131 Messung ML Kit (HS5/Klaus 19.12.2026, Punkt 3 Weg b): wertet die Messung aus .github/workflows/mlkit-messung.yml aus.
// Treffer wie in _lesetempo-messung.mjs (Anteil der Originalwörter, die richtig gelesen sind, je Wort höchstens einmal).
// Bauen nur, wenn ML Kit bei „gut“ und „gemischt“ höchstens 1 Prozentpunkt unter „Genau“ liegt UND die Fassung „hart“
// ohne Netzrechte und ohne Transport-/Telemetrie-Dienste liest (HS5 19.12.). Die Zeiten stammen von verschiedenen Rechnern
// (ML Kit: Android-Emulator der CI, Genau/Schnell: Chromium auf dem CI-Rechner) – sie sind nur grob vergleichbar.
// node tests/ui/_mlkit-auswerten.mjs <arbeitsordner>   (erwartet wahr.json, mlkit/mlkit.json, genau.json, manifest-*.xml, abhaengigkeiten-*.txt)
import { existsSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import { STAPEL_TEMPO } from "./_mlkit-stapel.mjs";

const w = process.argv[2] || "work";
const lies = (d) => (existsSync(path.join(w, d)) ? readFileSync(path.join(w, d), "utf8") : null);
const wahr = JSON.parse(lies("wahr.json"));
const ml = JSON.parse(lies("mlkit/mlkit.json"));
const genau = lies("genau.json") ? JSON.parse(lies("genau.json")) : null;
const kern = (x) => x.toLocaleLowerCase("de").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const jeDatei = new Map(ml.seiten.map((s) => [s.datei, s]));
const pz = (x) => (x == null ? "–" : `${(x * 100).toFixed(1)} %`);
const sek = (ms) => (ms == null ? "–" : `${(ms / 1000).toFixed(2)} s`);

const zeilen = [];
const ergebnis = { stapel: {}, initMs: ml.initMs };
for (const { kurz, name } of STAPEL_TEMPO) {
  let richtig = 0, gesamt = 0, ms = 0;
  for (const s of wahr[name]) {
    const m = jeDatei.get(s.datei); if (!m) throw new Error(`keine ML-Kit-Antwort für ${s.datei}`);
    ms += m.ms;
    const gelesen = new Map(); for (const x of m.zeilen.flatMap((z) => z.split(/\s+/).map(kern))) gelesen.set(x, (gelesen.get(x) || 0) + 1);
    for (const x of s.woerter) { gesamt++; const n = gelesen.get(x) || 0; if (n > 0) { richtig++; gelesen.set(x, n - 1); } }
  }
  const g = genau?.[name];
  const r = { woerter: gesamt, mlkit: richtig / gesamt, mlkitMsSeite: Math.round(ms / wahr[name].length), genau: g?.genau?.treffer ?? null, genauMsSeite: g?.genau?.msSeite ?? null,
    schnell: g?.schnell?.treffer ?? null, schnellMsSeite: g?.schnell?.msSeite ?? null, hybrid: g?.hybrid?.treffer ?? null, hybridMsSeite: g?.hybrid?.msSeite ?? null, woerterGenau: g?.genau?.woerter ?? null };
  r.abstand = r.genau == null ? null : r.mlkit - r.genau;
  ergebnis.stapel[kurz] = r;
  zeilen.push(`| ${kurz} | ${r.woerter}${r.woerterGenau != null && r.woerterGenau !== r.woerter ? ` (Genau: ${r.woerterGenau})` : ""} | **${pz(r.mlkit)}** · ${sek(r.mlkitMsSeite)} | ${pz(r.genau)} · ${sek(r.genauMsSeite)} | ${pz(r.schnell)} · ${sek(r.schnellMsSeite)} | ${pz(r.hybrid)} · ${sek(r.hybridMsSeite)} | ${r.abstand == null ? "–" : `${(r.abstand * 100).toFixed(1)} Pkt.`} |`);
}

// Netz und Telemetrie: was ML Kit mitbringt (roh) und was nach dem harten Abschalten übrig ist (hart).
const NETZ = /android\.permission\.(INTERNET|ACCESS_NETWORK_STATE|ACCESS_WIFI_STATE)/g;
// Nur echte Bestandteile (service/receiver/provider) zählen; die <meta-data> „com.google.firebase.components:…Registrar“ sind nur
// Einträge für die Komponenten-Suche von ML Kit, kein Dienst und kein Netz.
const BAUTEIL = /<(service|receiver|provider)\b[^>]*?android:name="([^"]+)"/gs;
const TELEMETRIE = /^com\.google\.(android\.datatransport|firebase|android\.gms\.(measurement|ads|analytics|clearcut))/;
const blick = (xml) => xml == null ? null : { rechte: [...new Set([...xml.matchAll(NETZ)].map((m) => m[1]))], dienste: [...new Set([...xml.matchAll(BAUTEIL)].map((m) => m[2]).filter((n) => TELEMETRIE.test(n)))] };
const roh = blick(lies("manifest-roh.xml")), hart = blick(lies("manifest-hart.xml"));
const abh = (lies("abhaengigkeiten-hart.txt") || "");
const bibl = [...new Set([...abh.matchAll(/(com\.google\.(android\.datatransport|firebase|android\.gms)[^:\s]*:[^:\s]+)/g)].map((m) => m[1]))].sort();
const log = lies("mlkit/logcat.txt") || "";
// Nur Zeilen aus dem Prozess der Mess-App (Systemdienste des Emulators wie Clearcut/GMS sind nicht ML Kit).
const pids = new Set([...log.matchAll(/Start proc (\d+):de\.familyprojekt\.mlkitmessung/g)].map((m) => m[1]));
const ausApp = (z) => { const m = z.match(/^\S+\s+\S+\s+(\d+)\s/); return m && pids.has(m[1]); };
const logNetz = log.split("\n").filter((z) => ausApp(z) && /TransportRuntime|datatransport|UnknownHostException|SocketException|EPERM|clearcut|firebase|https?:\/\//i.test(z));
ergebnis.netz = { roh, hart, bibliotheken: bibl, internetRechtZurLaufzeit: ml.internetRecht, flugmodus: (lies("mlkit/flugmodus.txt") || "").trim(), logZeilen: logNetz.length };

const netzSauber = hart && hart.rechte.length === 0 && hart.dienste.length === 0 && ml.internetRecht === false;
const gut = ergebnis.stapel.gut, gem = ergebnis.stapel.gemischt;
const trefferOk = gut.abstand != null && gem.abstand != null && gut.abstand >= -0.01 && gem.abstand >= -0.01;
ergebnis.urteil = { trefferOk, netzSauber, bauen: trefferOk && netzSauber };

const md = [
  "## Messung ML Kit v2 Latein (gebündelt) gegen „Genau“",
  "",
  "| Stapel | Wörter | ML Kit (Emulator) | Genau (PaddleOCR) | Schnell (Tesseract) | Hybrid (ab 2.28.130) | ML Kit − Genau |",
  "|---|---|---|---|---|---|---|",
  ...zeilen,
  "",
  `Modell laden (erster Aufruf, nicht in den Zeiten je Seite): ${sek(ml.initMs)}. Zeiten von verschiedenen Rechnern – nur grob vergleichbar.`,
  "",
  "### Netz und Telemetrie",
  `- **roh** (wie ML Kit es mitbringt): Rechte ${roh?.rechte.join(", ") || "keine"} · Dienste ${roh?.dienste.join(", ") || "keine"}`,
  `- **hart** (per Manifest-Merge entfernt, gemessen): Rechte ${hart?.rechte.join(", ") || "keine"} · Dienste ${hart?.dienste.join(", ") || "keine"} · INTERNET zur Laufzeit ${ml.internetRecht ? "ja" : "nein"} · Flugmodus ${ergebnis.netz.flugmodus || "?"}`,
  `- Bibliotheken im Paket (Google/Firebase): ${bibl.join(", ") || "keine"}`,
  `- Protokollzeilen der Mess-App mit Transport/Netz (Prozess ${[...pids].join(", ") || "?"}): ${logNetz.length}${logNetz.length ? "\n```\n" + logNetz.slice(0, 15).join("\n") + "\n```" : ""}`,
  "",
  `### Urteil: Treffer ${trefferOk ? "✓" : "✗"} (gut ${gut.abstand == null ? "–" : (gut.abstand * 100).toFixed(1)}, gemischt ${gem.abstand == null ? "–" : (gem.abstand * 100).toFixed(1)} Pkt., Grenze −1) · Netz hart aus ${netzSauber ? "✓" : "✗"} → ${ergebnis.urteil.bauen ? "**bauen möglich**" : "**nicht bauen**"}`,
].join("\n");
console.log(md);
writeFileSync(path.join(w, "ergebnis.json"), JSON.stringify(ergebnis, null, 1));
writeFileSync(path.join(w, "ergebnis.md"), md + "\n");
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
