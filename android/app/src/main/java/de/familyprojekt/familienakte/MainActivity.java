package de.familyprojekt.familienakte;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.view.View;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Arrays;

/**
 * Hülle um den unveränderten Vite-Build (dist/). Eigene Seiten nur von https://localhost; jede andere
 * Adresse geht an den Browser bzw. die zuständige App, nie in dieses Fenster. Vorbild: BookLedgerPro
 * MainActivity (f6633c8) und Private Brain Pro (b0a28dd).
 *
 * E-Mail (Klaus 30.11.2026: „nur die E-Mail-Technik von Private Brain Pro, unsichtbar“): die Hülle erbt von der unveränderten
 * MainActivity aus Private Brain Pro (tools/pbmail-nachziehen.mjs), weil dessen ProMailPlugin die Gmail-Anmeldung über genau diese
 * Klasse holt. Von dessen Plugins lässt die Akte nur die Mail-Teile zu (registerPlugin unten); die übrigen (Katalog, Speicherort,
 * Modelle, Teilen-Empfang …) und die gleichnamigen ProNetwork/ProDevice/ProSpeech bleiben die der Akte. Danach setzt die Akte wie
 * bisher ihren eigenen WebViewClient, Zurück und den Worker-Weg.
 */
public class MainActivity extends de.familyprojekt.privatebrain.pro.MainActivity {
    private static final java.util.Set<String> PB_ERLAUBT = new java.util.HashSet<>(Arrays.asList(
        "de.familyprojekt.privatebrain.pro.ProMailPlugin", "de.familyprojekt.privatebrain.pro.ProLinksPlugin"));
    private boolean eigene;
    /** Bleibt die Bildschirmtastatur nach dem Antippen eines Textfelds aus, holt sie die Verbindung einmal neu (gemeinsame Klasse mit Workflow PDF Pro, 2.28.139). */
    private de.familyprojekt.fenster.TastaturHilfe tastaturHilfe;
    @Override public boolean dispatchTouchEvent(android.view.MotionEvent e) { if (tastaturHilfe != null) tastaturHilfe.beruehrt(e); return super.dispatchTouchEvent(e); }
    @Override public void registerPlugin(Class<? extends com.getcapacitor.Plugin> plugin) {
        String name = plugin.getName();
        if (!eigene && (name.startsWith("de.familyprojekt.privatebrain.") || name.startsWith("de.familyprojekt.hintergrund.")) && !PB_ERLAUBT.contains(name)) return;
        super.registerPlugin(plugin);
    }
    /** Je Start der App einmal, neben dem Hauptfaden: alte lesbare Kopien (Teilen, Drucken, Mail-Anlagen, Kamerabilder) entfernen. */
    private static final java.util.concurrent.atomic.AtomicBoolean geraeumt = new java.util.concurrent.atomic.AtomicBoolean();
    private void zwischenkopienRaeumen() {
        if (!geraeumt.compareAndSet(false, true)) return;
        java.io.File cache = getCacheDir(), bilder = getExternalFilesDir(android.os.Environment.DIRECTORY_PICTURES);
        new Thread(() -> {
            try { long jetzt = System.currentTimeMillis(); Zwischenkopien.zwischenspeicher(cache, jetzt); Zwischenkopien.raeumen(bilder, Zwischenkopien.KAMERA, false, jetzt); }
            catch (RuntimeException egal) { /* Aufräumen hält den Start nie auf */ }
        }, "zwischenkopien").start();
    }
    @Override public void onCreate(Bundle state) {
        AppNetwork.initialize(this);
        FamilyOutputCache.start(this);
        zwischenkopienRaeumen();
        eigene = true;
        registerPlugin(de.familyprojekt.workflowpdf.pro.ProFilesPlugin.class);
        registerPlugin(FamilienakteNetworkPlugin.class);
        registerPlugin(FamilienakteSpeechPlugin.class);
        // Spracheingabe ohne Fenster und Mikrofon-Wahl (Familienbüro, Pin lib/sprache/HERKUNFT.json; 02.12.2026)
        registerPlugin(AndroidDiktatPlugin.class);
        registerPlugin(FamilienakteSharePlugin.class);
        registerPlugin(FamilienakteUpdatesPlugin.class);
        registerPlugin(FamilienakteTresorPlugin.class);
        registerPlugin(FamilienakteDevicePlugin.class);
        registerPlugin(FamilienakteModelsPlugin.class);
        registerPlugin(FamilienakteDruckPlugin.class);
        registerPlugin(FamilienakteAppPlugin.class);
        registerPlugin(FamilienakteKalenderPlugin.class);
        registerPlugin(FamilienakteGlockePlugin.class);
        registerPlugin(FamilienakteOrdnerPlugin.class);
        registerPlugin(FamilienakteArbeitPlugin.class);
        // 2.28.145: Sicherung, Übergabe und Lesen laufen bei dunklem Bildschirm weiter (gemeinsamer Baustein, Quelle Private Brain Pro)
        registerPlugin(de.familyprojekt.hintergrund.ProHintergrundPlugin.class);
        registerPlugin(FamilienakteNetzPlugin.class);
        // Portemonnaie (2.28.149): Kartenzahlungen aus den Mitteilungen der gewählten Bank-App, ab Werk aus; mit Pin aus der Privaten Akte
        registerPlugin(PaBankPlugin.class);
        // 2.28.155: Einkaufsliste direkt aus Mein Rezeptbuch auf demselben Gerät, ohne Server und ohne Code
        registerPlugin(PaListePlugin.class);
        // Gemeinsame Ablage der Sprachmodelle (Nachtsitzung 01.12.2026), erzeugt aus der Vorlage im Mixarium.
        registerPlugin(ModellAblagePlugin.class);
        eigene = false;
        super.onCreate(state);
        de.familyprojekt.fenster.FensterRaender.anInhalt(this); // Leisten, Fensterleiste, Tasten, Tastatur – am Inhalt, nie am Fenster; Capacitors Weg ist aus (insetsHandling)
        de.familyprojekt.fenster.TastenStreifen.anwenden(this);   // Android 15, dunkles System: eingeblendete Tasten sonst kaum zu sehen (2.28.139)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) workerWeg();
        vollbild();
        if (bridge == null) return;
        leisteUeberDerSeite((View) bridge.getWebView().getParent());
        tastaturHilfe = new de.familyprojekt.fenster.TastaturHilfe(this, bridge.getWebView());
        // Internetschalter (Standard aus): auch Bilder, Schriften und der Service Worker bleiben im Gerät.
        // Textzoom fest 100 %: die WebView vergrößert sonst nur den Text nach der System-Schriftgröße (Chrome zoomt die
        // ganze Seite). Folge war eine 1,5-fach große, zerschossene Darstellung gegenüber der PWA (Klaus 2026-10-28).
        bridge.getWebView().getSettings().setTextZoom(100);
        bridge.getWebView().getSettings().setBlockNetworkLoads(AppNetwork.isOffline());
        bridge.getWebView().setNetworkAvailable(!AppNetwork.isOffline());
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override public void onPageFinished(WebView view, String url) { super.onPageFinished(view, url); untenFreiSenden(); }
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (de.familyprojekt.privatebrain.pro.FamilyMailLinks.istMailLink(request.getUrl()))
                    return new android.webkit.WebResourceResponse("text/plain", "UTF-8", new java.io.ByteArrayInputStream(new byte[0]));
                // Gemeinsame Ablage (https://localhost/_modellablage/…): Datei aus dem gewählten Ordner als Datenstrom.
                var ablage = ModellAblagePlugin.abfangen(request.getUrl());
                if (ablage != null) return ablage;
                var local = FamilienakteModelsPlugin.asset(MainActivity.this, request.getUrl());
                return local != null ? local : super.shouldInterceptRequest(view, request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (de.familyprojekt.privatebrain.pro.FamilyMailLinks.istMailLink(uri)) {
                    // Link aus einer Mail: nie das Fenster der Akte verlassen, nur den Browser öffnen.
                    try { de.familyprojekt.privatebrain.pro.FamilyMailLinks.oeffnen(MainActivity.this, uri, request.hasGesture()); }
                    catch (Exception none) { android.widget.Toast.makeText(MainActivity.this, "Browser nicht verfügbar", android.widget.Toast.LENGTH_SHORT).show(); }
                    return true;
                }
                if ("https".equals(uri.getScheme()) && "localhost".equals(uri.getHost()) && uri.getPort() == -1)
                    return super.shouldOverrideUrlLoading(view, request);
                // Video-Handbuch: nur die Videoseite, nur im Rahmen, nie statt der App
                if (VideoRahmen.erlaubt(uri.getScheme(), uri.getHost(), uri.getPort(), uri.getPath(), request.isForMainFrame())) return AppNetwork.isOffline();
                boolean erlaubt = request.isForMainFrame() && Arrays.asList("http", "https", "mailto", "tel").contains(uri.getScheme()) && request.hasGesture() && !AppNetwork.isOffline();
                if (erlaubt) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
                    catch (Exception none) { android.widget.Toast.makeText(MainActivity.this, "Keine App für diese Adresse", android.widget.Toast.LENGTH_SHORT).show(); }
                } else if (AppNetwork.isOffline() && request.isForMainFrame()) {
                    android.widget.Toast.makeText(MainActivity.this, "Internet für die App ist aus", android.widget.Toast.LENGTH_SHORT).show();
                }
                return true;
            }
        });
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (bridge == null) return;
                WebView web = bridge.getWebView();
                // Back belongs to the document/view history. Reaching its beginning
                // never closes or backgrounds the app (also for a mouse Back key).
                web.evaluateJavascript("window.familienakteZurueck?.() === true", handled -> {
                    if (!"true".equals(handled) && web.canGoBack()) web.goBack();
                });
            }
        });
    }

    /**
     * Immer Vollbild (Klaus 07.11.2026): Status- und Navigationsleiste ausblenden; ein Wischen vom Rand holt sie kurz zurück.
     * Drehen: android:screenOrientation="fullUser" im Manifest (alle vier Lagen, die Drehsperre des Geräts gilt).
     */
    private void vollbild() {
        WindowInsetsControllerCompat leisten = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        // 2.28.169: am Monitor (Samsung DeX) bleibt die Taskleiste stehen oder kommt mit der Maus zurück. Ausgeblendet meldet Android für sie keinen Rand, die Seite reichte dann bis
        // dahinter (✦-Knopf und Videofenster abgeschnitten). Dort bleiben die Leisten an: FensterRaender hält die Seite darüber, wie in den anderen Pro-Apps.
        if (Schreibtisch.an(getResources().getConfiguration())) { leisten.show(WindowInsetsCompat.Type.systemBars()); return; }
        leisten.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        leisten.hide(WindowInsetsCompat.Type.systemBars());
    }

    /**
     * 2.28.133 Unten frei (Gerätefund Klaus: Tablet quer, Navigationsleiste eingeblendet – „APK wird geladen …“ lag darunter). Die Akte blendet die
     * Systemleisten aus; eine eingewischte Leiste liegt dann ÜBER der Seite und bekommt keinen Rand (`getInsets` meldet 0). Ist die Navigationsleiste
     * sichtbar, bekommt die Seite ihre Höhe abzüglich des schon gehaltenen Rands als CSS-Variable `--unten-frei` (in CSS-Pixeln); 0 = Variable entfernt.
     * Hier wird nur gemessen: jeden Rand setzt FensterRaender (2.28.138). Der Wert wird nirgends gemerkt.
     */
    private void leisteUeberDerSeite(View huelle) {
        if (huelle == null) return;
        final View inhalt = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(huelle, (v, insets) -> { untenFreiMessen(insets, inhalt.getPaddingBottom()); return insets; });
        ViewCompat.requestApplyInsets(huelle);
    }
    private int untenFreiPx = 0;
    private void untenFreiMessen(WindowInsetsCompat insets, int schonFrei) {
        int leiste = insets.isVisible(WindowInsetsCompat.Type.navigationBars()) || Schreibtisch.an(getResources().getConfiguration())
            ? Math.max(insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom, insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.navigationBars()).bottom) : 0;
        float dichte = getResources().getDisplayMetrics().density;
        int px = Math.round(Math.max(0, leiste - schonFrei) / (dichte > 0 ? dichte : 1));
        if (px == untenFreiPx) return;
        untenFreiPx = px;
        untenFreiSenden();
    }
    private void untenFreiSenden() {
        if (bridge == null || bridge.getWebView() == null) return;
        String js = untenFreiPx > 0
            ? "document.documentElement.style.setProperty('--unten-frei','" + untenFreiPx + "px')"
            : "document.documentElement.style.removeProperty('--unten-frei')";
        bridge.getWebView().post(() -> bridge.getWebView().evaluateJavascript(js, null));
    }

    /** Hell/Dunkel-Wechsel des Systems lädt die Seite nicht neu (configChanges) – der Streifen hinter den Tasten zieht hier nach. */
    @Override public void onConfigurationChanged(android.content.res.Configuration neu) {
        super.onConfigurationChanged(neu);
        de.familyprojekt.fenster.TastenStreifen.anwenden(this);
        vollbild(); // an den Monitor gesteckt oder abgezogen: Leisten an bzw. wieder aus
    }

    @Override public void onMultiWindowModeChanged(boolean geteilt, android.content.res.Configuration neu) {
        super.onMultiWindowModeChanged(geteilt, neu);
        vollbild();
        if (bridge != null) ViewCompat.requestApplyInsets((View) bridge.getWebView().getParent());
    }

    @Override public void onWindowFocusChanged(boolean fokus) {
        super.onWindowFocusChanged(fokus);
        // Nach Dialogen, Teilen-Fenstern oder dem Wechsel aus einer anderen App wieder ausblenden.
        if (fokus) vollbild();
    }
    /** Private Brain Pro legt für Worker seinen eigenen Weg an (Modelle aus seinem App-Speicher); die Akte nimmt wieder ihren. */
    @android.annotation.TargetApi(android.os.Build.VERSION_CODES.N)
    private void workerWeg() {
        if (bridge == null) return;
        android.webkit.ServiceWorkerController c = android.webkit.ServiceWorkerController.getInstance();
        c.getServiceWorkerWebSettings().setBlockNetworkLoads(AppNetwork.isOffline());
        c.setServiceWorkerClient(new android.webkit.ServiceWorkerClient() {
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                var ablage = ModellAblagePlugin.abfangen(request.getUrl());
                if (ablage != null) return ablage;
                var local = FamilienakteModelsPlugin.asset(MainActivity.this, request.getUrl());
                return local != null ? local : bridge.getLocalServer().shouldInterceptRequest(request);
            }
        });
    }
}
