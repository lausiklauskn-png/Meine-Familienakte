package de.familyprojekt.familienakte;

import android.os.Build;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.WebView;
import androidx.core.view.ViewCompat;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.By;
import androidx.test.uiautomator.UiDevice;
import androidx.test.uiautomator.UiObject2;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.After;
import org.junit.Assume;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/**
 * 2.28.138: Der Kopf der Akte liegt frei von Statusleiste, Fensterleiste und Handy-Tasten – hochkant, quer und im freien Fenster (Android 12:
 * die Fensterleiste steckt dort im Fenster der App). Vorlage: NativeFreiesFensterTest in Workflow PDF Pro. Gegenprobe im selben Lauf: der Abstand am
 * ganzen Fenster (alter Weg) schiebt die Fensterleiste mit, und genau das meldet die Messung. Emulator; Samsung DeX hat eine eigene Leiste.
 */
@RunWith(AndroidJUnit4.class)
public final class FensterRaenderProductTest {
    private final android.app.Instrumentation instr = InstrumentationRegistry.getInstrumentation();
    private final UiDevice geraet = UiDevice.getInstance(instr);
    private final List<String> maengel = new ArrayList<>();
    private MainActivity app;

    private String sh(String befehl) throws Exception { return geraet.executeShellCommand(befehl).trim(); }
    private String js(String code) throws Exception {
        CountDownLatch fertig = new CountDownLatch(1); AtomicReference<String> wert = new AtomicReference<>();
        instr.runOnMainSync(() -> app.getBridge().getWebView().evaluateJavascript(code, r -> { wert.set(r); fertig.countDown(); }));
        assertTrue("WebView antwortet nicht", fertig.await(15, TimeUnit.SECONDS)); return wert.get();
    }
    private void warte(String code, int sekunden) throws Exception {
        long ende = System.nanoTime() + TimeUnit.SECONDS.toNanos(sekunden);
        while (!"true".equals(js(code))) { if (System.nanoTime() > ende) fail("Zeit abgelaufen: " + code); Thread.sleep(150); }
    }
    private void hinweisWeg() { UiObject2 ok = geraet.findObject(By.pkg("android").res("android:id/ok")); if (ok != null) ok.click(); }
    @After public void zurueck() throws Exception { geraet.setOrientationNatural(); geraet.unfreezeRotation(); }

    private static String id(View v) { try { return v.getId() == View.NO_ID ? "" : v.getResources().getResourceEntryName(v.getId()); } catch (Exception e) { return ""; } }
    private static View fensterleiste(View v) {
        if (id(v).equals("caption") && v.getVisibility() == View.VISIBLE && v.getHeight() > 0) return v;
        if (v instanceof ViewGroup && !(v instanceof WebView)) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View t = fensterleiste(((ViewGroup) v).getChildAt(i)); if (t != null) return t; }
        return null;
    }
    /** Lage im Fenster: Kopf und unterstes Ende der Seite gegen sichtbare Leisten. Rückgabe leer = in Ordnung. */
    private String messen(String lage) throws Exception {
        Thread.sleep(1500); hinweisWeg(); Thread.sleep(300);
        double kopfCss = Double.parseDouble(js("(()=>{const k=[...document.querySelectorAll('.masthead button,.masthead a')].map(x=>x.getBoundingClientRect()).filter(r=>r.width>2&&r.height>2);return k.length?Math.min(...k.map(r=>r.top)):-1})()"));
        double jeCss = Double.parseDouble(js("devicePixelRatio"));
        StringBuilder mangel = new StringBuilder(), stand = new StringBuilder();
        instr.runOnMainSync(() -> {
            View fenster = app.getWindow().getDecorView(); WebView seite = app.getBridge().getWebView(); int[] o = new int[2]; seite.getLocationInWindow(o);
            int kopf = (int) Math.round(o[1] + kopfCss * jeCss), unten = o[1] + seite.getHeight(), oben = 0, frei = fenster.getHeight(), links = 0, rechts = fenster.getWidth();
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets l = fenster.getRootWindowInsets().getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()); oben = l.top; frei -= l.bottom; links = l.left; rechts -= l.right;
            }
            View leiste = fensterleiste(fenster); int[] c = new int[2]; if (leiste != null) { leiste.getLocationInWindow(c); oben = Math.max(oben, c[1] + leiste.getHeight()); if (c[1] > 1) mangel.append(" Fensterleiste um ").append(c[1]).append(" verschoben;"); }
            if (kopfCss < 0) mangel.append(" Kopf der Akte nicht gefunden;");
            if (kopf < oben) mangel.append(" Kopf um ").append(oben - kopf).append(" verdeckt;");
            if (o[1] > oben + 2) mangel.append(" leerer Streifen oben ").append(o[1] - oben).append(";");
            if (unten > frei + 2) mangel.append(" Seite unten um ").append(unten - frei).append(" verdeckt;");
            if (o[0] < links - 2 || o[0] + seite.getWidth() > rechts + 2) mangel.append(" Seite seitlich verdeckt;");
            stand.append("Fenster ").append(fenster.getWidth()).append('x').append(fenster.getHeight()).append(", Leisten bis ").append(oben).append(", Kopf ab ").append(kopf).append(", Seite ").append(o[0]).append(',').append(o[1]).append('–').append(unten).append(leiste == null ? ", ohne Fensterleiste" : ", Fensterleiste " + c[1] + "+" + leiste.getHeight());
        });
        android.util.Log.i("FA-Fenster", lage + " · " + stand + " ·" + (mangel.length() == 0 ? " in Ordnung" : mangel));
        // Gradle holt diesen Ordner nach dem Lauf ab (die App selbst wird danach entfernt)
        String ablage = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir"); File ordner = ablage != null ? new File(ablage) : new File(app.getExternalFilesDir(null), "fenster"); ordner.mkdirs(); geraet.takeScreenshot(new File(ordner, lage.replaceAll("[^A-Za-z0-9]+", "-") + "-" + Build.VERSION.SDK_INT + ".png"), 0.5f, 90);
        return mangel.toString();
    }
    private void soll(String lage) throws Exception { String m = messen(lage); if (!m.isEmpty()) maengel.add(lage + ":" + m); }
    private void bereit() throws Exception { warte("!!document.querySelector('.masthead button')", 90); }

    @Test public void kopfBleibtFreiHochkantUndQuer() throws Exception {
        FamilyDemoFixture.allowNotifications();
        try (ActivityScenario<MainActivity> s = ActivityScenario.launch(MainActivity.class)) {
            s.onActivity(a -> app = a); bereit(); hinweisWeg();
            geraet.setOrientationNatural(); soll("1 Grundlage"); geraet.setOrientationLeft(); soll("2 gedreht links"); geraet.setOrientationRight(); soll("3 gedreht rechts"); geraet.setOrientationNatural(); soll("4 wieder gerade");
        }
        assertTrue(maengel.size() + " Mängel:\n" + String.join("\n", maengel), maengel.isEmpty());
    }

    @Test public void kopfBleibtFreiImFreienFenster() throws Exception {
        // Freie Fenster schaltet die CI nur im Lauf mit Android 12 ein (tools/native/freie-fenster-an.sh, samt Neustart); dort ist der Schritt Pflicht.
        Assume.assumeTrue("freie Fenster sind auf diesem Gerät aus", "1".equals(sh("settings get global enable_freeform_support")) && Build.VERSION.SDK_INT >= 30);
        FamilyDemoFixture.allowNotifications();
        try (ActivityScenario<MainActivity> s = ActivityScenario.launch(MainActivity.class)) {
            s.onActivity(a -> app = a); bereit(); hinweisWeg();
            sh("am start -n " + app.getPackageName() + "/" + MainActivity.class.getName() + " --windowingMode 5"); Thread.sleep(2500);
            assertTrue("Freies Fenster nicht verfügbar", app.isInMultiWindowMode());
            sh("am task resize " + app.getTaskId() + " 100 150 920 1350"); soll("5 freies Fenster klein");
            sh("am task resize " + app.getTaskId() + " 200 200 1500 1300"); soll("6 freies Fenster breit");
            // Gegenprobe: alter Weg – Abstand am ganzen Fenster statt am Inhalt
            instr.runOnMainSync(() -> { View f = app.getWindow().getDecorView(), i = app.findViewById(android.R.id.content); int oben = i.getPaddingTop(); ViewCompat.setOnApplyWindowInsetsListener(f, (v, r) -> r); i.setPadding(0, 0, 0, 0); f.setPadding(0, oben, 0, 0); });
            String alt = messen("7 Gegenprobe alter Weg"); assertTrue("Die Messung erkennt den alten Weg nicht:" + alt, alt.contains("verschoben") || alt.contains("verdeckt"));
        }
        assertTrue(maengel.size() + " Mängel:\n" + String.join("\n", maengel), maengel.isEmpty());
    }
}
