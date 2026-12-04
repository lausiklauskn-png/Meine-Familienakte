// Erzeugt android/…/familienakte/ModellAblagePlugin.java aus der Vorlage im Repo Mein-Mixarium (paket/android/ModellAblagePlugin.java.vorlage,
// Bauregel Sage docs/BAUREGEL_WHISPER_ABLAGE.md). Nie von Hand ändern – nur über dieses Werkzeug. Abweichungen von der Vorlage (benannt):
//  1. {appId} = de.familyprojekt.familienakte.
//  2. Der WebViewClient gehört der MainActivity der Akte (Mail-Links von Private Brain Pro, Modelle der Sinn-Suche): das Plugin setzt
//     keinen eigenen, sondern bietet `abfangen(Uri)` an; MainActivity ruft es im WebViewClient UND im ServiceWorkerClient.
//  3. Darum auch KEIN COOP/COEP auf der Hauptseite: die Akte bettet Seiten in Rahmen ein (Workflow PDF, Postfach, Discovery) und öffnet
//     Anmeldefenster (Kalender); „cross-origin isolated“ hätte diese Wege gefährdet. Folge: Whisper rechnet in der APK auf einem Kern
//     (am Tab S6 ließ die WebView ohnehin nur einen zu, gemessen im Mixarium).
//  4. Ein Arbeitsplatz (Klaus 03.12.2026, Befund Private Brain Pro 1.0.67): die Vorlage gibt beim Wechsel die alte Freigabe ohne
//     Prüfung zurück. Hier nur, wenn kein anderer Teil der Akte denselben Ordner benutzt (Freigaben.inGebrauch: Pro-Tresor, Backup,
//     zweiter Ort, Festplatte, Eingangsordner). Bedarf an der Vorlage im Mixarium im Abschlussbrief notiert.
// Aufruf: node tools/native/modellablage-plugin.mjs [--quelle ../Mein-Mixarium] [--stand <commit>]   ·   --pruefen
import { createHash } from "node:crypto"; import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ZIEL = "android/app/src/main/java/de/familyprojekt/familienakte/ModellAblagePlugin.java", PIN = "native/modellablage-herkunft.json";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
if (process.argv.includes("--pruefen")) {
  const pin = JSON.parse(readFileSync(path.join(root, PIN), "utf8")), voll = path.join(root, ZIEL);
  const ist = existsSync(voll) ? sha(readFileSync(voll)) : "fehlt";
  if (ist === pin.ergebnis) { console.log(`🟢 ${ZIEL} = Vorlage ${pin.quelle} @ ${pin.commit.slice(0, 7)} + benannte Abweichungen`); process.exit(0); }
  console.log(`🔴 ${ZIEL} weicht ab: ${ist} statt ${pin.ergebnis} (von Hand geändert? nur über tools/native/modellablage-plugin.mjs)`); process.exit(1);
}
export function erzeugen(vorlage) {
  let s = vorlage.replace("package {appId};", "package de.familyprojekt.familienakte;");
  const a = s.indexOf("        b.setWebViewClient(new BridgeWebViewClient(b) {"), e = s.indexOf("        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {");
  if (a < 0 || e < 0 || e < a) throw new Error("Vorlage hat sich geändert: Stelle des WebViewClient nicht gefunden");
  s = s.slice(0, a) + "        ICH = this;   /* Familienakte: kein eigener WebViewClient, MainActivity ruft abfangen() (tools/native/modellablage-plugin.mjs) */\n" + s.slice(e);
  const k = "    /* ---------- Ordner im Baum ---------- */";
  if (!s.includes(k)) throw new Error("Vorlage hat sich geändert: Abschnitt „Ordner im Baum“ fehlt");
  s = s.replace(k, `    /** Familienakte: der WebViewClient gehört der MainActivity (Mail-Links, Modelle der Sinn-Suche); sie ruft hier ab – im
     *  WebViewClient und im ServiceWorkerClient. null = nicht die Ablage. Ohne COOP/COEP (Rahmen und Anmeldefenster der Akte). */
    static volatile ModellAblagePlugin ICH;
    public static WebResourceResponse abfangen(Uri u) {
        ModellAblagePlugin m = ICH; String p = u == null ? null : u.getPath();
        if (m == null || p == null || !"localhost".equals(u.getHost()) || !p.startsWith(PFAD)) return null;
        return m.liefere(p.substring(PFAD.length()));
    }

${k}`);
  const frei = "            if (alt != null && !alt.equals(u.toString())) try { cr().releasePersistableUriPermission(";
  if (!s.includes(frei)) throw new Error("Vorlage hat sich geändert: Rückgabe der alten Freigabe nicht gefunden");
  s = s.replace(frei, "            if (alt != null && !alt.equals(u.toString()) && !Freigaben.inGebrauch(getContext(), alt, Freigaben.MODELLABLAGE)) try { cr().releasePersistableUriPermission(");
  return s;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const quelle = path.resolve(root, arg("--quelle", "../Mein-Mixarium")), stand = arg("--stand", "origin/main");
  const commit = execFileSync("git", ["-C", quelle, "rev-parse", stand]).toString().trim();
  const vorlage = execFileSync("git", ["-C", quelle, "show", `${commit}:paket/android/ModellAblagePlugin.java.vorlage`]).toString();
  const out = erzeugen(vorlage);
  writeFileSync(path.join(root, ZIEL), out);
  writeFileSync(path.join(root, PIN), JSON.stringify({ quelle: "lausiklauskn-png/Mein-Mixarium", datei: "paket/android/ModellAblagePlugin.java.vorlage", commit, vorlage: sha(vorlage), ergebnis: sha(out), stand: new Date().toISOString().slice(0, 10), hinweis: "erzeugt von tools/native/modellablage-plugin.mjs; Abweichungen dort benannt" }, null, 1) + "\n");
  console.log(`ModellAblagePlugin.java aus Mein-Mixarium @ ${commit.slice(0, 7)} erzeugt`);
}
