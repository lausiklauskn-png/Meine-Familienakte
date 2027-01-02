// Prüft die Android-Hülle ohne Android-SDK: Manifest, Plugins, Klebstoff, Version, keine Schlüssel. Rückgabe 1 bei Rot.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
let gruen = 0, rot = 0;
const check = (name, ok, detail = "") => { if (ok) { gruen++; console.log(`🟢 ${name}`); } else { rot++; console.log(`🔴 ${name}${detail ? " – " + detail : ""}`); } };
const pkg = JSON.parse(read("package.json"));
const manifest = read("android/app/src/main/AndroidManifest.xml");
const gradle = read("android/app/build.gradle");
const main = read("android/app/src/main/java/de/familyprojekt/familienakte/MainActivity.java");
const cap = JSON.parse(read("capacitor.config.json"));
check("capacitor.config: Paket de.familyprojekt.familienakte, webDir dist, https", cap.appId === "de.familyprojekt.familienakte" && cap.webDir === "dist" && cap.server?.androidScheme === "https");
check("WebView: Textzoom fest 100 % (Darstellung wie in Chrome, Klaus 2026-10-28)", main.includes("setTextZoom(100)"));
check("versionName im Gradle = package.json", gradle.includes(`versionName "${pkg.version}"`), pkg.version);
check("versionCode aus FAMILIENAKTE_BUILD_NUMBER", gradle.includes("FAMILIENAKTE_BUILD_NUMBER"));
check("Manifest: keine Android-Sicherung des App-Speichers, kein Klartext-HTTP", manifest.includes('android:allowBackup="false"') && manifest.includes('android:usesCleartextTraffic="false"'));
check("Manifest: Teilen (SEND, SEND_MULTIPLE) und Öffnen mit (VIEW) für PDF, Bilder, E-Mail", ["android.intent.action.SEND", "android.intent.action.SEND_MULTIPLE", "android.intent.action.VIEW", 'android:mimeType="application/pdf"', 'android:mimeType="image/*"', 'android:mimeType="message/rfc822"'].every((s) => manifest.includes(s)));
// Tafel-Evolution (benannt, Nachtsitzung 01.12.2026, Klaus' Freigabe): bis 2.28.86 galt „kein Mikrofon-Recht“. Für Whisper auf dem
// Gerät nimmt die WebView selbst auf; Google bleibt ab Werk über Androids Sprachfenster.
const ablage = existsSync(path.join(root, "android/app/src/main/java/de/familyprojekt/familienakte/ModellAblagePlugin.java")) ? read("android/app/src/main/java/de/familyprojekt/familienakte/ModellAblagePlugin.java") : "";
check("Manifest: RECORD_AUDIO und MODIFY_AUDIO_SETTINGS (Whisper auf dem Gerät)", manifest.includes("android.permission.RECORD_AUDIO") && manifest.includes("android.permission.MODIFY_AUDIO_SETTINGS"));
check("Gradle: androidx.webkit (Schreibkanal der Ablage)", /implementation\s+"androidx\.webkit:webkit:/.test(gradle));
check("ModellAblage: Plugin da, angemeldet, Erlaubnis „mikrofon“, Schreibkanal MxAblageSchreiben", ablage.includes('name = "ModellAblage"') && ablage.includes('alias = "mikrofon"') && ablage.includes('"MxAblageSchreiben"') && main.includes("registerPlugin(ModellAblagePlugin.class)"));
check("ModellAblage: Lesen /_modellablage/ im WebViewClient UND im ServiceWorkerClient der Akte (kein zweiter WebViewClient)", (main.match(/ModellAblagePlugin\.abfangen\(/g) || []).length === 2 && !ablage.includes("setWebViewClient") && main.includes("FamilyMailLinks.istMailLink"));
check("Manifest: Kamera nur optional (Dokument fotografieren)", manifest.includes("android.permission.CAMERA") && manifest.includes('android:required="false"'));
// 2.28.145: der CI-Lauf brach bei lintDebug ab (NewApi) – DocumentsContract.Path gibt es erst ab Android 8, die App läuft ab Android 7
const fixture = read("android/app/src/debug/java/de/familyprojekt/familienakte/FixtureDocuments.java");
const pfadGeschuetzt = (q) => /findDocumentPath\([^{]*\{[^}]*?if\(Build\.VERSION\.SDK_INT<Build\.VERSION_CODES\.O\)throw [^;]+;[\s\S]*?new android\.provider\.DocumentsContract\.Path\(/.test(q);
check("Prüf-Speicher: DocumentsContract.Path nur ab Android 8", pfadGeschuetzt(fixture));
check("Prüf-Speicher: Gegenprobe – ohne die Abfrage erkannt", !pfadGeschuetzt(fixture.replace(/if\(Build\.VERSION\.SDK_INT<Build\.VERSION_CODES\.O\)throw [^;]+;/, "")));
// 2.28.133 Unten frei: eine sichtbare Navigationsleiste, die über der Seite liegt, kommt als --unten-frei an die Seite (auch nach jedem Seitenladen)
const untenFrei = (q) => /isVisible\(WindowInsetsCompat\.Type\.navigationBars\(\)\)/.test(q) && q.includes("getInsetsIgnoringVisibility(WindowInsetsCompat.Type.navigationBars())")
  && q.includes("'--unten-frei'") && /onPageFinished[^\n]*untenFreiSenden\(\)/.test(q) && /untenFreiMessen\(insets, inhalt\.getPaddingBottom\(\)\)/.test(q);
// 2.28.136 Datenverlust: jede Änderung, für die das Fenster nicht angemeldet ist, baut die Activity neu auf und lädt die Seite neu – offene Eingaben weg
const WECHSEL = ["orientation", "screenSize", "smallestScreenSize", "screenLayout", "density", "keyboard", "keyboardHidden", "navigation", "touchscreen", "uiMode", "locale", "layoutDirection", "fontScale", "fontWeightAdjustment", "colorMode", "grammaticalGender", "mcc", "mnc"];
const wechselFehlt = (m) => { const da = (/android:configChanges="([^"]+)"/.exec(m)?.[1] || "").split("|"); return WECHSEL.filter((w) => !da.includes(w)); };
check("Manifest: kein Neuaufbau bei Drehen, Falten, DeX, Tastatur, Schriftgröße, Farbmodus, Sprache; Textzoom bleibt fest 100 %", !wechselFehlt(manifest).length && main.includes("setTextZoom(100)"), wechselFehlt(manifest).join(", "));
check("Manifest: Gegenprobe – Stand 2.28.135 (ohne fontScale …) erkannt", wechselFehlt(manifest.replace("|fontScale|fontWeightAdjustment|layoutDirection|colorMode|touchscreen|grammaticalGender|mcc|mnc", "")).length === 8);
// 2.28.145: Sicherung und Übergabe laufen bei dunklem Bildschirm weiter – gemeinsamer Dienst der Pro-Apps, unverändert (Pin in native/HERKUNFT.json), Recht zum Wachhalten, angemeldet
const HINTERGRUND = "android/app/src/main/java/de/familyprojekt/hintergrund/", dienstQ = read(`${HINTERGRUND}ProHintergrundDienst.java`), dienstP = read(`${HINTERGRUND}ProHintergrundPlugin.java`);
const dienstDa = (m, akt, d) => m.includes('<service android:name="de.familyprojekt.hintergrund.ProHintergrundDienst" android:exported="false" android:foregroundServiceType="dataSync"') && ["WAKE_LOCK", "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_DATA_SYNC"].every((r) => m.includes(`"android.permission.${r}"`))
  && akt.includes("registerPlugin(de.familyprojekt.hintergrund.ProHintergrundPlugin.class)") && /onTimeout[\s\S]*anhalten\(\)/.test(d) && /onTaskRemoved[^\n]*anhalten\(\)/.test(d) && /wach\.acquire\(WACH_MS\)/.test(d);
// 2.28.149 Portemonnaie: Kartenzahlungen aus den Mitteilungen EINER Bank-App (Java mit Pin aus der Privaten Akte)
const bankTeile = ["BankMeldungDienst", "BankAblage", "BankMeldungen", "PaBankPlugin"].map((n) => read(`android/app/src/main/java/de/familyprojekt/familienakte/${n}.java`)), bankAus = (m) => /<service android:name="\.BankMeldungDienst" android:enabled="false" android:exported="true"[^>]*android:permission="android\.permission\.BIND_NOTIFICATION_LISTENER_SERVICE"/.test(m), bankStill = (j) => !/\bLog\.|System\.out|java\.net|HttpURL|cancelNotification|snooze|PendingIntent|RemoteInput/.test(j), bankZuerst = (j) => /!paket\.equals\(s\.getPackageName\(\)\)/.test(j);
check("Bank-Mitteilungen: ab Werk aus, nur Android darf den Dienst binden, die App wird vor dem Inhalt geprüft, kein Protokoll, kein Netz, angemeldet", bankAus(manifest) && bankZuerst(bankTeile[0]) && bankStill(bankTeile.join("\n")) && main.includes("registerPlugin(PaBankPlugin.class)"));
check("Bank-Mitteilungen: Gegenproben – ab Werk an, ohne Prüfung der App, mit Protokoll erkannt", !bankAus(manifest.replace('android:enabled="false" android:exported="true" android:label="@string/bank', 'android:enabled="true" android:exported="true" android:label="@string/bank')) && !bankZuerst(bankTeile[0].replace("!paket.equals(s.getPackageName())", "false")) && !bankStill(bankTeile[0] + "Log.d("));
check("Hintergrundaufgabe: Dienst im Manifest, Rechte, angemeldet; endet bei Zeitgrenze und beim Wegwischen, Wake Lock läuft ab", dienstDa(manifest, main, dienstQ) && dienstP.includes("dispatchWindowVisibilityChanged"));
check("Hintergrundaufgabe: Gegenproben – ohne Dienst, ohne Recht, nicht angemeldet erkannt", !dienstDa(manifest.replace("hintergrund.ProHintergrundDienst", "x"), main, dienstQ) && !dienstDa(manifest.replace("permission.WAKE_LOCK", "x"), main, dienstQ) && !dienstDa(manifest, main.replace("hintergrund.ProHintergrundPlugin.class", "x"), dienstQ));
check("Hintergrundaufgabe: nur EIN Dauer-Dienst, die Seite lädt den Baustein", !existsSync(path.join(root, "android/app/src/main/java/de/familyprojekt/familienakte/ArbeitDienst.java")) && read("index.html").includes("./native/pro-hintergrund.js"));
check("MainActivity: sichtbare Navigationsleiste → CSS --unten-frei (WindowInsets, nach jedem Seitenladen)", untenFrei(main));
check("MainActivity: Gegenprobe – ohne Weitergabe an die Seite erkannt", !untenFrei(main.replace("untenFreiMessen(insets, inhalt.getPaddingBottom());", "")));
// 2.28.169 Tablet am Monitor (DeX): dort werden die Leisten nicht ausgeblendet und die Taskleiste zählt immer, sonst reicht die Seite bis dahinter.
const dex = (q) => /if \(Schreibtisch\.an\(getResources\(\)\.getConfiguration\(\)\)\) \{ leisten\.show\(WindowInsetsCompat\.Type\.systemBars\(\)\); return; \}/.test(q) && q.indexOf("Schreibtisch.an(") < q.indexOf("leisten.hide(") && /navigationBars\(\)\) \|\| Schreibtisch\.an\(/.test(q) && /TastenStreifen\.anwenden\(this\);\s*vollbild\(\);/.test(q);
check("MainActivity: am Monitor (DeX) bleiben die Leisten an, auch nach dem Anstecken", dex(main));
check("MainActivity: Gegenproben – wieder ausgeblendet, nicht gezählt, Wechsel nicht bemerkt erkannt", !dex(main.replace("leisten.show(", "leisten.hide(")) && !dex(main.replace("|| Schreibtisch.an(", "&& Schreibtisch.an(")) && !dex(main.replace("vollbild(); // an den Monitor", "// an den Monitor")));
// 2.28.138 Fensterränder: genau EINE Stelle hält Abstand (FensterRaender am Inhalt, byte-gleich mit Pin); Capacitors eigener Weg am ganzen Fenster ist aus, sonst
// rutscht im freien Fenster (Android 12, DeX) die Fensterleiste über den Kopf der App. Ohne viewport-fit=cover, nichts wird gemerkt. Im Fenster: FensterRaenderProductTest.
const sysBars = read("node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/plugin/SystemBars.java"), fensterR = read("android/app/src/main/java/de/familyprojekt/fenster/FensterRaender.java");
const raender = (seite, q, config, r) => !/viewport-fit\s*=\s*cover/.test(seite) && /super\.onCreate\(state\);\s*de\.familyprojekt\.fenster\.FensterRaender\.anInhalt\(this\);/.test(q) && !/setPadding\(/.test(q)
  && JSON.parse(config).plugins?.SystemBars?.insetsHandling === "disable" && /inhalt\.setPadding\(a\.left, a\.top, a\.right, a\.bottom\);/.test(r) && !/fenster\.setPadding/.test(r);
const kapa = read("capacitor.config.json");
check("Fensterränder: FensterRaender am Inhalt, Capacitors Weg aus, kein zweiter Abstand in MainActivity, kein viewport-fit=cover", raender(read("index.html"), main, kapa, fensterR) && /INSETS_HANDLING_DISABLE\.equals\(insetsHandling\)\) \{\s*return;/.test(sysBars));
check("Fensterränder: Gegenprobe – cover, Capacitors Weg an, zweiter Abstand oder Stand 2.28.137 erkannt", !raender(read("index.html").replace("initial-scale=1", "initial-scale=1, viewport-fit=cover"), main, kapa, fensterR) && !raender(read("index.html"), main, kapa.replace("disable", "css"), fensterR)
  && !raender(read("index.html"), `${main}\nv.setPadding(0, 48, 0, 0);`, kapa, fensterR) && !raender(read("index.html"), main.replace(/de\.familyprojekt\.fenster\.FensterRaender\.anInhalt\(this\);/, ""), kapa, fensterR));
// 2.28.139 Tastatur-Hilfe (gemeinsame Klasse, byte-gleich mit Pin): sieht jede Berührung und ändert sie nicht; entsteht erst, wenn die WebView da ist.
const tastatur = (q) => /dispatchTouchEvent\(android\.view\.MotionEvent e\) \{ if \(tastaturHilfe != null\) tastaturHilfe\.beruehrt\(e\); return super\.dispatchTouchEvent\(e\); \}/.test(q) && q.indexOf("if (bridge == null) return;") > 0 && q.indexOf("tastaturHilfe = new") > q.indexOf("if (bridge == null) return;");
check("Tastatur-Hilfe: an jede Berührung angeschlossen, das Ereignis geht weiter; Gegenprobe ohne Anschluss erkannt", tastatur(main) && !tastatur(main.replace("tastaturHilfe.beruehrt(e);", "")) && !tastatur(main.replace("tastaturHilfe = new", "// ")));
const tastaturPlatz = (m) => /android:windowSoftInputMode="adjustResize"/.test(m);
check("Manifest: die Tastatur verkleinert die Seite (adjustResize); Gegenprobe ohne erkannt", tastaturPlatz(manifest) && !tastaturPlatz(manifest.replace('="adjustResize"', '="adjustPan"')));
const streifen = (q) => /FensterRaender\.anInhalt\(this\);[^\n]*\n\s*de\.familyprojekt\.fenster\.TastenStreifen\.anwenden\(this\);/.test(q) && /super\.onConfigurationChanged\(neu\);\s*de\.familyprojekt\.fenster\.TastenStreifen\.anwenden\(this\);/.test(q);
check("TastenStreifen: beim Start und nach jedem Hell/Dunkel-Wechsel; Gegenprobe ohne den zweiten Aufruf erkannt", streifen(main) && !streifen(main.replace(/super\.onConfigurationChanged\(neu\);\s*de\.familyprojekt\.fenster\.TastenStreifen\.anwenden\(this\);/, "super.onConfigurationChanged(neu);")));
check("MainActivity registriert ProNetwork, ProSpeech, FamilienakteShare", ["FamilienakteNetworkPlugin", "FamilienakteSpeechPlugin", "FamilienakteSharePlugin"].every((p) => main.includes(`registerPlugin(${p}.class)`)));
// 2.28.144 Gemeinsamer Tresor: vor dem Anlegen fragen, neu nur „Family_Projekt_de“, der zweite Platz für Übergaben hält seine Freigabe und legt nie einen Tresor an.
{
  const j = (n) => read(`android/app/src/main/java/de/familyprojekt/familienakte/${n}.java`), t = j("FamilienakteTresorPlugin");
  const fragt = (q) => /if \(e\.gefunden\(\)\) getActivity\(\)\.runOnUiThread\(\(\) -> einrichtenPasswort\(call, uri, s, e, n\)\);\s*else getActivity\(\)\.runOnUiThread\(\(\) -> neuOderVorhanden\(/.test(q) && /setPositiveButton\("Diesen wählen"/.test(q);
  check("Tresor: vor dem Anlegen kommt die Frage nach dem gemeinsamen; Gegenprobe ohne Frage erkannt", fragt(t) && !fragt(t.replace("neuOderVorhanden(call, uri, s, e, n)", "einrichtenPasswort(call, uri, s, e, n)")));
  // 2.28.145: Heilen nur, wenn JEDE Tresor-Antwort die Hinweise trägt – sonst fiele der Tresor still auf ein altes Verzeichnis zurück.
  const ohneHinweis = (q) => [...q.matchAll(/call\.resolve\(([^;]*)\);/g)].map((m) => m[1]).filter((x) => x && !x.startsWith("mitHinweisen(") && x !== "antwort" && !/"status", "(getrennt|nicht_erreichbar)"|"orte"/.test(x));
  check("Tresor: jede Antwort trägt die Hinweise, Heilen ist eingeschaltet; Gegenprobe mit einer nackten Antwort erkannt",
    j("ProTresorAdapter").includes("tresor.heilenErlauben();") && /JSObject antwort = mitHinweisen\(/.test(t) && !ohneHinweis(t).length && ohneHinweis(t.replace("call.resolve(mitHinweisen(aktion.aus(offen(call),call)))", "call.resolve(aktion.aus(offen(call),call))")).length === 1, ohneHinweis(t).join(" | "));
  // Der Tresor verträgt nur EINEN Arbeits-Thread: außerhalb von worker.execute und den nur dort benutzten Helfern berührt nichts den Tresor.
  // Hintergrundaufgabe und Umzug laufen in der Oberfläche und rufen nur dieses Plugin; kein anderer Teil der App öffnet einen Tresor.
  const block = (q, i) => { let n = 0; for (let j = q.indexOf("{", i); j < q.length; j++) { if (q[j] === "{") n++; else if (q[j] === "}" && !--n) return j + 1; } return q.length; };
  const helfer = ["uebernehmen", "uebergabeOrt", "mitHinweisen", "offen", "alleSperren", "ablage"];
  const draussen = (q) => {
    for (const h of helfer) for (let m; (m = new RegExp(`private \\w+ ${h}\\([^)]*\\)[^{;]*\\{`).exec(q));) q = q.slice(0, m.index) + q.slice(block(q, m.index));
    for (let i; (i = q.search(/worker\.execute\(\(\) -> \{/)) >= 0;) q = q.slice(0, i) + q.slice(block(q, i));
    return [...q.replace(/worker\.execute\(this::alleSperren\)/g, "").matchAll(/\b(?:adapter|uebergabeAdapter)\s*(?:\.|=[^=])|ProTresorAdapter\.(?:oeffnen|einrichten\w*|tresorOrdnerPruefen)\(|TresorOrdner\.(?:kennung|vorhanden|oeffnen)\(|\b(?:offen|ablage|uebernehmen|uebergabeOrt|mitHinweisen|alleSperren)\(/g)].map((m) => m[0]);
  };
  const faden = j("StillerFaden"), einFaden = (q) => /static ExecutorService neu\(\) \{ return new ThreadPoolExecutor\(1, 1, 0L,/.test(q); // höchstens EIN Faden; ein später Aufruf fällt weg, statt die App abstürzen zu lassen
  check("Tresor: der Arbeitsfaden ist genau einer; Gegenprobe mit zwei Fäden erkannt", einFaden(faden) && !einFaden(faden.replace("ThreadPoolExecutor(1, 1,", "ThreadPoolExecutor(1, 2,")) && !einFaden(faden.replace("ThreadPoolExecutor(1, 1,", "ThreadPoolExecutor(2, 2,")));
  check("Tresor: jeder Zugriff läuft im einen Arbeits-Thread des Plugins; Gegenprobe mit einem Zugriff daneben erkannt", /worker = StillerFaden\.neu\(\)/.test(t) && !draussen(t).length && draussen(t.replace("@PluginMethod public void sperren(PluginCall call) {", "@PluginMethod public void sperren(PluginCall call) { alleSperren();")).length === 1, draussen(t).join(" | "));
  const andere = readdirSync("android/app/src/main/java/de/familyprojekt", { recursive: true }).map(String).filter((f) => f.endsWith(".java") && /^(?:familienakte|hintergrund)[\\/]/.test(f) && !/FamilienakteTresorPlugin|ProTresorAdapter/.test(f)).filter((f) => /ProTresorAdapter|TresorOrdner|new Uebergaben/.test(read(`android/app/src/main/java/de/familyprojekt/${f}`)));
  check("Tresor: kein anderer Teil der Akte und die Hintergrundaufgabe nicht öffnen einen Tresor", !andere.length, andere.join(" "));
  check("Tresor: jedes Passwort-Fenster fragt nach einem falschen Passwort noch einmal und sagt den halben Platz dazu", (t.match(/ProTresorAdapter\.nochmalText\(/g) || []).length === 3);
  check("Tresor: neuer Name fest „Family_Projekt_de“", /GEMEINSAM = "Family_Projekt_de"/.test(j("ProTresorAdapter")) && !/Hauptordner\.VORSCHLAG/.test(t));
  const ort = t.slice(t.indexOf("private void uebergabeOrtGewaehlt("), t.indexOf("private LinearLayout kasten()"));
  check("Übergabe-Ort: nur ein vorhandener Tresor, nie anlegen; seine Freigabe zählt als benutzt", /if \(!e\.gefunden\(\)\) throw new IOException\("FA_TRESOR_NICHT_VORHANDEN"\)/.test(ort) && !/ProTresorAdapter\.einrichten\(/.test(ort) && /"u_uri"/.test(j("Freigaben")) && /prefs\(\)\.getString\("u_uri", ""\)\) \|\| schonFreigegeben/.test(t));
}
check("Internetschalter: Standard aus in AppNetwork", read("android/app/src/main/java/de/familyprojekt/familienakte/AppNetwork.java").includes('getBoolean("offline", true)'));
check("Plugin-Namen passen zum Klebstoff (ProNetwork, ProSpeech, FamilienakteShare)", read("android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteNetworkPlugin.java").includes('name = "ProNetwork"') && read("android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteSpeechPlugin.java").includes('name = "ProSpeech"') && read("android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteSharePlugin.java").includes('name = "FamilienakteShare"'));
check("Klebstoff liegt im Paket und ist in index.html eingebunden", existsSync(path.join(root, "public/native/familienakte-android.js")) && read("index.html").includes("native/familienakte-android.js") && read("index.html").includes("native/native-network.js"));
check("Klebstoff läuft nur in der App (isNativePlatform)", read("public/native/familienakte-android.js").includes("isNativePlatform"));
check("Startsymbole in allen Dichten", ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"].every((d) => existsSync(path.join(root, `android/app/src/main/res/mipmap-${d}/ic_launcher.png`))));
// Ein Arbeitsplatz (Klaus 03.12.2026, Befund Private Brain Pro 1.0.67): keine Ordnerfreigabe zurückgeben, die ein anderer Teil benutzt.
const javaOrdner = "android/app/src/main/java/de/familyprojekt/familienakte";
const freigabeStellen = readdirSync(path.join(root, javaOrdner)).filter((n) => n.endsWith(".java")).flatMap((n) => {
  const zeilen = read(`${javaOrdner}/${n}`).split("\n");
  return zeilen.map((z, i) => ({ n, i, z })).filter((x) => x.z.includes("releasePersistableUriPermission"));
});
check("Freigaben: jede Rückgabe einer Ordnerfreigabe prüft vorher Freigaben.inGebrauch (Tresor, Modellablage, Backup, Festplatte, Eingang)",
  freigabeStellen.length > 0 && freigabeStellen.every((x) => x.n === "Freigaben.java" ? read(`${javaOrdner}/Freigaben.java`).includes("inGebrauch(c, uri, ausser)) return false") : x.z.includes("Freigaben.inGebrauch(")),
  freigabeStellen.filter((x) => x.n !== "Freigaben.java" && !x.z.includes("Freigaben.inGebrauch(")).map((x) => `${x.n}:${x.i + 1}`).join(", "));
check("Freigaben: Tresor gibt nur über Freigaben zurück und schont vorher Freigegebenes; gemerkte Ordner werden eingetragen",
  read(`${javaOrdner}/FamilienakteTresorPlugin.java`).includes("Freigaben.freigebenWennFrei(") && read(`${javaOrdner}/FamilienakteTresorPlugin.java`).includes("schonFreigegeben.contains(uri)")
  && (read(`${javaOrdner}/FamilienakteOrdnerPlugin.java`).match(/Freigaben\.merken\(/g) || []).length >= 2);
// S11 Punkt 4 (Vorbild Private Akte PaTresor.orte → akte-hallo.orte): ProVault ist in der Akte nicht angemeldet, „orteMelden“ aus Private Brain
// liefe ins Leere. Die Akte liefert ihre Orte selbst (Tresor, Modellablage, gemerkte Ordner, dauerhafte Freigaben), trägt sie in FremdeOrte ein
// und schickt sie mit akte-hallo; die Methode gibt selbst nichts zurück.
{
  const t = read(`${javaOrdner}/FamilienakteTresorPlugin.java`);
  const orte = (t.match(/public void orte\(PluginCall call\) \{[\s\S]*?\n {4}\}/) || [""])[0];
  check("Orte: FamilienakteTresor.orte meldet Tresor, Modellablage, gemerkte Ordner und Freigaben an FremdeOrte und an akte-hallo (ohne Rückgabe)",
    orte.includes('prefs().getString("uri"') && orte.includes("Freigaben.genutzt(getContext(), null)") && orte.includes("getPersistedUriPermissions()")
    && orte.includes('FremdeOrte.melden(getContext(), "familienakte"') && !orte.includes("releasePersistableUriPermission")
    && read("app/pro-tresor.ts").includes("p.orte()") && read("app/health-portal.tsx").includes("akteFreigabeOrte()"));
}
const kalJava = read("android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteKalenderPlugin.java");
check("Kalender: Plugin FamilienakteKalender registriert, Rechte READ/WRITE_CALENDAR im Manifest und erst beim Verbinden erfragt", main.includes("registerPlugin(FamilienakteKalenderPlugin.class)") && kalJava.includes('name = "FamilienakteKalender"') && manifest.includes("android.permission.READ_CALENDAR") && manifest.includes("android.permission.WRITE_CALENDAR") && kalJava.includes('requestPermissionForAlias("kalender"'));
check("Kalender: nur eigene Einträge über ihre Nummer, Erinnerungen über Reminders, keine Abfrage fremder Termine", kalJava.includes("CalendarContract.Reminders.CONTENT_URI") && kalJava.includes("withAppendedId(CalendarContract.Events.CONTENT_URI") && !/query\(CalendarContract\.Events\.CONTENT_URI/.test(kalJava));
const keyfiles = [];
const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { if (e.name === "node_modules" || e.name === ".git" || e.name === "dist") continue; const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (/\.(jks|keystore|p12|pem|key)$/i.test(e.name)) keyfiles.push(path.relative(root, p)); } };
walk(root);
const feedJava = read("android/app/src/main/java/de/familyprojekt/familienakte/UpdateFeed.java"), updJava = read("android/app/src/main/java/de/familyprojekt/familienakte/FamilienakteUpdatesPlugin.java"), updRs = read("windows/src-tauri/src/update.rs");
const pubJava = /SCHLUESSEL = "([^"]+)"/.exec(feedJava)?.[1], pubRs = /SCHLUESSEL: &str = "([^"]+)"/.exec(updRs)?.[1];
check("Server-Update Android: feste Basis family-projekt.de/updates/familienakte/, derselbe öffentliche Schlüssel wie Windows", feedJava.includes('BASIS = "https://family-projekt.de/updates/familienakte/"') && !!pubJava && pubJava === pubRs, `${pubJava} / ${pubRs}`);
check("Server-Update Android: Unterschrift, Name, versionCode; vor dem Installieren gleiches Paket + Zertifikat + höherer Code; Internetschalter", feedJava.includes("UPDATE_UNTERSCHRIFT_FALSCH") && feedJava.includes('"Familienakte-android-v" + v + ".apk"') && feedJava.includes("code <= installiertCode") && updJava.includes("zertifikat(ich).equals(zertifikat(neu))") && updJava.includes("AppNetwork.isOffline()") && main.includes("registerPlugin(FamilienakteUpdatesPlugin.class)") && manifest.includes("REQUEST_INSTALL_PACKAGES") && gradle.includes("net.i2p.crypto:eddsa:0.3.0"));
check("Signatur: dauerhafte Identität nur verschlüsselt (signing/), Freigabe nur aus der Umgebung android-production", read(".github/workflows/android-release.yml").includes("environment: android-production") && read(".github/workflows/android-release.yml").includes("tools/signing/cli.mjs sign-apk") && read(".github/workflows/signing-identity.yml").includes("secrets.FA_SIGNING_UNLOCK") && !existsSync(path.join(root, "signing/android-release.p12")));
check("Hochladen nur mit „ja“, nur dauerhaft signiert, Server-Kennung fest", read(".github/workflows/android-release.yml").includes("inputs.server == 'ja'") && read(".github/workflows/android-release.yml").includes('[ "$ART" = "dauerhaft" ]') && read(".github/workflows/android-release.yml").includes("AAAAC3NzaC1lZDI1NTE5AAAAIIhzSmN0kY2Vk2oem2u6dH8rq04A8UXVZyay2WWRjOmR"));
check("keine Schlüsseldateien im Repo", keyfiles.length === 0, keyfiles.join(", "));
check("Release-Workflow legt keinen Schlüssel ab und verlangt main", read(".github/workflows/android-release.yml").includes("refs/heads/main") && !read(".github/workflows/android-release.yml").includes("storepass \"familienakte"));
if (existsSync(path.join(root, "dist/index.html"))) check("dist: Klebstoff im Paket", existsSync(path.join(root, "dist/native/familienakte-android.js")));
// 2.28.139 Zwischenkopien (HS5, Fund Workflow PDF Pro): beim Start geht, was an lesbaren Kopien älter als ein Tag ist; die Druckkopie gleich nach dem Druckfenster
{
  const druck = read(`${javaOrdner}/FamilienakteDruckPlugin.java`);
  const raeumt = (m) => /onCreate\(Bundle state\) \{[\s\S]{0,200}?zwischenkopienRaeumen\(\)/.test(m) && m.includes("Zwischenkopien.zwischenspeicher(cache, jetzt)") && m.includes("getExternalFilesDir(android.os.Environment.DIRECTORY_PICTURES)");
  check("Zwischenkopien: jeder Start räumt Teilen, Drucken, Mail-Anlagen und Kamerabilder auf", raeumt(main));
  check("Zwischenkopien: Gegenprobe – Stand 2.28.138 (nur beim nächsten Teilen oder Drucken) erkannt", !raeumt(main.replace("        zwischenkopienRaeumen();\n", "")));
  check("Drucken: die lesbare Kopie geht, sobald das Druckfenster zu ist", /onFinish\(\) \{ quelle\.delete\(\); \}/.test(druck));
  // jeder Ordner, in den ein in der Akte zugelassenes Plugin lesbare Kopien legt, steht in der Liste
  const liste = read(`${javaOrdner}/Zwischenkopien.java`), genutzt = [`${javaOrdner}/FamilienakteSharePlugin.java`, `${javaOrdner}/FamilienakteDruckPlugin.java`, "android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProMailPlugin.java", "android/app/src/main/java/de/familyprojekt/workflowpdf/pro/ProFilesPlugin.java"]
    .flatMap((f) => [...read(f).matchAll(/getCacheDir\(\), "([^"]+)"/g)].map((m) => m[1].split("/")[0]));
  check("Zwischenkopien: alle benutzten Ordner stehen in der Liste", genutzt.length >= 4 && genutzt.every((o) => liste.includes(`"${o}"`)), genutzt.join(", "));
  check("Windows: der Kern räumt beim Start seine Ausgabe-Kopien im Temp-Ordner auf", read("windows/java/de/familyprojekt/familienakte/ProTresorEngine.java").includes("Zwischenkopien.WINDOWS_AUSGABE") && read("windows/tools/build-pro-tresor.mjs").includes("familienakte/Zwischenkopien.java"));
  const { spawnSync } = await import("node:child_process"), { mkdtempSync, rmSync } = await import("node:fs"), { tmpdir } = await import("node:os");
  if (spawnSync("javac", ["-version"]).status === 0) {
    const ort = mkdtempSync(path.join(tmpdir(), "fa-kopien-"));
    try {
      const b = spawnSync("javac", ["-encoding", "UTF-8", "-d", path.join(ort, "k"), path.join(root, javaOrdner, "Zwischenkopien.java"), path.join(root, "tools/native/java-probe/de/familyprojekt/familienakte/ZwischenkopienProbe.java")], { encoding: "utf8" });
      const r = spawnSync("java", ["-cp", path.join(ort, "k"), "de.familyprojekt.familienakte.ZwischenkopienProbe", ort], { encoding: "utf8" });
      check("Zwischenkopien (echte Dateien): Altes weg, Junges, Fremdes und das Ziel eines Verweises bleiben", r.status === 0 && r.stdout.startsWith("GRUEN"), `${b.stderr}${r.stdout}${r.stderr}`.slice(0, 600));
    } finally { rmSync(ort, { recursive: true, force: true }); }
  } else console.log("• javac nicht installiert: Zwischenkopien nur am Text geprüft");
}
// 16.12.2026 (Maven Central drosselte die CI mit 429): Googles Spiegel vor Maven Central in BEIDEN Blöcken; jeder Lauf mit gradlew speichert Gradle zwischen
{
  const spiegelZuerst = (t) => { const bloecke = [...t.matchAll(/repositories \{([\s\S]*?)\n\s*\}/g)].map((m) => m[1]);
    return bloecke.length >= 2 && bloecke.every((b) => { const g = b.indexOf("maven-central.storage-download.googleapis.com"), c = b.indexOf("mavenCentral()"); return g >= 0 && c > g; }); };
  const gradle = read("android/build.gradle");
  check("Gradle: Googles Spiegel von Maven Central vor mavenCentral() (buildscript und allprojects)", spiegelZuerst(gradle));
  check("Gradle: Gegenprobe – ohne Spiegel erkannt", !spiegelZuerst(gradle.replaceAll("maven-central.storage-download.googleapis.com", "x.invalid")));
  // 22.12.2026 (Lauf 51090904408): :capacitor-android bringt ein eigenes buildscript mit mavenCentral() mit – der Spiegel muss auch dort zuerst stehen.
  // Mit echtem Gradle an einem Nachbau gemessen: Reihenfolge der Quellen je Projekt, ohne etwas zu laden.
  const block = read("android/settings.gradle").match(/gradle\.beforeProject \{[\s\S]*?\n\}/)?.[0] || "";
  check("Gradle: Spiegel steht in settings.gradle vor der Auswertung jedes Projekts", /buildscript\.repositories/.test(block) && /maven-central\.storage-download\.googleapis\.com/.test(block));
  const { spawnSync } = await import("node:child_process"), { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs"), { tmpdir } = await import("node:os");
  if (spawnSync("gradle", ["--version"], { encoding: "utf8" }).status === 0) {
    const messen = (vorspann) => {
      const ort = mkdtempSync(path.join(tmpdir(), "fa-spiegel-"));
      try {
        mkdirSync(path.join(ort, "unter")); writeFileSync(path.join(ort, "settings.gradle"), `${vorspann}\ninclude ':unter'\n`); writeFileSync(path.join(ort, "build.gradle"), gradle.match(/allprojects \{[\s\S]*?\n\}/)[0]);
        const eigene = read("node_modules/@capacitor/android/capacitor/build.gradle").match(/buildscript \{\s*(repositories \{[\s\S]*?\n {4}\})/)?.[1] || "repositories { mavenCentral() }";
        writeFileSync(path.join(ort, "unter/build.gradle"), `buildscript { ${eigene} }\nprintln "QUELLEN " + buildscript.repositories.collect { it.url.toString() }.join(" ")\nprintln "QUELLEN " + repositories.collect { it.url.toString() }.join(" ")\n`);
        const r = spawnSync("gradle", ["-q", "--no-daemon", "--offline", "help"], { cwd: ort, encoding: "utf8", timeout: 180000 }), zeilen = r.stdout.split("\n").filter((z) => z.startsWith("QUELLEN"));
        return { ok: zeilen.length === 2 && zeilen.every((z) => { const g = z.indexOf("maven-central.storage-download.googleapis.com"), c = z.indexOf("repo.maven.apache.org"); return g >= 0 && c > g; }), text: zeilen.join(" | ") || r.stderr.slice(0, 400) };
      } finally { rmSync(ort, { recursive: true, force: true }); }
    };
    const mit = messen(block), ohne = messen("");
    check("Gradle (echt): im Unterprojekt mit eigenem buildscript kommt der Spiegel vor Maven Central", mit.ok, mit.text);
    check("Gradle (echt): Gegenprobe – ohne den Block fragt es Maven Central zuerst", !ohne.ok && /repo\.maven\.apache\.org/.test(ohne.text), ohne.text);
  } else console.log("• Gradle nicht installiert: Reihenfolge der Quellen nur am Text geprüft");
  const { readdirSync } = await import("node:fs");
  const ohneCache = readdirSync(path.join(root, ".github/workflows")).filter((f) => /\.ya?ml$/.test(f)).filter((f) => { const t = read(`.github/workflows/${f}`); return /gradlew/.test(t) && !/cache: gradle/.test(t); });
  check("CI: jeder Lauf mit gradlew speichert Gradle zwischen (setup-java cache: gradle)", ohneCache.length === 0, ohneCache.join(", "));
}
console.log(`Android-Hülle: ${gruen} grün · ${rot} rot`);
process.exit(rot ? 1 : 0);
