package de.familyprojekt.familienakte;

import android.os.ParcelFileDescriptor;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.UiDevice;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.After;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** 2.28.158 (Gerätetest 31.12.2026): lange Arbeit bei dunklem Bildschirm und im Tiefschlaf (Doze, erzwungen). Die Seite zählt wie eine Runde des Abgleichs: Uhr, Speicher, Netz.
 *  Gemessen wird, dass sie mit Dienst weiterläuft. Das Netz ist der Rechner des Emulators (10.0.2.2), kein fremder Server. */
@RunWith(AndroidJUnit4.class)
public final class LangeArbeitProductTest {
    private final UiDevice geraet = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());

    private String shell(String befehl) throws Exception {
        try (InputStream in = new ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(befehl))) {
            ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n); return out.toString("UTF-8").trim();
        }
    }
    private String eval(ActivityScenario<MainActivity> app, String js) throws Exception {
        CountDownLatch done = new CountDownLatch(1); AtomicReference<String> r = new AtomicReference<>();
        app.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(js, v -> { r.set(v); done.countDown(); }));
        assertTrue("Seite antwortet", done.await(20, TimeUnit.SECONDS)); return r.get();
    }
    private void until(ActivityScenario<MainActivity> app, String js) throws Exception {
        long ende = System.nanoTime() + TimeUnit.SECONDS.toNanos(90); while (System.nanoTime() < ende) { if ("true".equals(eval(app, js))) return; Thread.sleep(200); } fail(js);
    }
    /** Erreicht die App im Tiefschlaf das Netz? Eine Absage des Rechners (niemand hört zu) heißt: das Paket kam hin und zurück. */
    private static boolean netz() { try (Socket s = new Socket()) { s.connect(new InetSocketAddress("10.0.2.2", 9), 4000); return true; } catch (ConnectException e) { return true; } catch (IOException e) { return false; } }

    @After public void aufwachen() throws Exception { shell("cmd deviceidle unforce"); shell("dumpsys battery reset"); geraet.wakeUp(); shell("wm dismiss-keyguard"); }

    @Test public void langeArbeitLaeuftBeiDunklemBildschirmUndImTiefschlafWeiter() throws Exception {
        shell("pm grant " + InstrumentationRegistry.getInstrumentation().getTargetContext().getPackageName() + " android.permission.POST_NOTIFICATIONS");
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            until(app, "Boolean(window.ProHintergrund&&ProHintergrund.verfuegbar())");
            assertEquals("Emulator: App nicht eingeschränkt", "false", eval(app, "window.__e=null;Capacitor.Plugins.FamilienakteArbeit.akku().then(x=>window.__e=x);false")); until(app, "Boolean(window.__e)&&window.__e.eingeschraenkt===false");
            eval(app, "window.__n=0;(async()=>{const a=await ProHintergrund.beginnen({art:'abgleich',titel:'Briefe zwischen deinen Geräten'});window.__a=a;while(!window.__halt){const u=new Uint8Array(65536);await crypto.subtle.digest('SHA-256',u);"
                + "await new Promise((ok,nein)=>{const r=indexedDB.open('probe-lang',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>{const t=r.result.transaction('s','readwrite');t.objectStore('s').put(u,window.__n);t.oncomplete=()=>{r.result.close();ok()};t.onerror=nein};r.onerror=nein});"
                + "window.__n++;a.stand('Noch '+(500-window.__n)+' Briefe',window.__n,500);await new Promise(f=>setTimeout(f,1000))}a.ende()})();true");
            until(app, "window.__n>2&&window.__a&&window.__a.geschuetzt===true");
            shell("dumpsys battery unplug"); geraet.sleep(); Thread.sleep(3000); assertFalse("Bildschirm ist aus", geraet.isScreenOn());
            String idle = shell("cmd deviceidle force-idle"); assertTrue(idle, idle.contains("idle")); String zustand = shell("cmd deviceidle get deep"); assertEquals("IDLE", zustand);
            int vorher = Integer.parseInt(eval(app, "window.__n")); long t = System.nanoTime(); Thread.sleep(120_000); int nachher = Integer.parseInt(eval(app, "window.__n")); double s = (System.nanoTime() - t) / 1e9;
            String noch = shell("cmd deviceidle get deep"); boolean netz = netz(); String mitteilung = shell("dumpsys notification --noredact");
            android.util.Log.i("LangeArbeit", "Tiefschlaf " + zustand + "→" + noch + ": " + (nachher - vorher) + " Schritte in " + Math.round(s) + " s, Netz " + netz);
            assertEquals("die ganze Zeit im Tiefschlaf", "IDLE", noch); assertTrue("nur " + (nachher - vorher) + " Schritte in " + s + " s", nachher - vorher > s * 0.5); assertTrue("Netz im Tiefschlaf", netz);
            assertTrue("Mitteilung mit Restzahl", mitteilung.contains("Briefe zwischen deinen Ger") && mitteilung.contains("Noch "));
            eval(app, "window.__halt=true;true");
        }
    }
}
