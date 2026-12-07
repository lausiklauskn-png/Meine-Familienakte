package de.familyprojekt.familienakte;

import android.Manifest;
import android.os.Build;
import androidx.test.core.app.ActivityScenario;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import org.json.JSONObject;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

/** Explicit fixture preparation through the normal Demo button. Real packaged
 * UI, real local files; no production test hook and no native/storage mock. */
final class FamilyDemoFixture {
    private static String eval(ActivityScenario<MainActivity> app, String js) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        AtomicReference<String> result = new AtomicReference<>();
        app.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(js, value -> { result.set(value); done.countDown(); }));
        assertTrue("Fixture WebView evaluation completed", done.await(10, TimeUnit.SECONDS));
        return result.get();
    }
    private static void until(ActivityScenario<MainActivity> app, String condition) throws Exception {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(120);
        while (System.nanoTime() < end) {
            if ("true".equals(eval(app, condition))) return;
            Thread.sleep(150);
        }
        fail("Demo fixture not ready: " + condition + " / " + eval(app, "location.href"));
    }
    /** Since 2.28.39 the App-Glocke is on by default and asks Android for the notification permission as soon as
     * there is a reminder to plan (the demo family has several). The system dialog pauses the Activity, so
     * ActivityScenario.recreate() never sees RESUMED. Grant it up front like every runtime permission in an
     * emulator probe; this is the test environment, not a product change. */
    static void allowNotifications() {
        if (Build.VERSION.SDK_INT < 33) return;
        InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(
            InstrumentationRegistry.getInstrumentation().getTargetContext().getPackageName(), Manifest.permission.POST_NOTIFICATIONS);
    }
    /** Plan HS 07.12.2026 (S1): the footer is gone. Open a menu entry like a person does: tap the group in the blue menu bar,
     *  then the entry by its name once the mega menu has rendered (retries for up to four seconds). Returns JS for eval(). */
    static String menue(String gruppe, String eintrag) {
        return "(()=>{const g=" + JSONObject.quote(gruppe) + ",e=" + JSONObject.quote(eintrag) + ";"
            + "const b=[...document.querySelectorAll('.main-navigation .nav-cluster > button')].find(x=>x.textContent.trim()===g);if(!b)return false;"
            + "if(b.getAttribute('aria-expanded')!=='true')b.click();let n=0;"
            + "const t=()=>{const i=[...document.querySelectorAll('.mega-menu button')].find(x=>((x.querySelector('strong')||{}).textContent||'').trim()===e);"
            + "if(i)i.click();else if(n++<40)setTimeout(t,100);};setTimeout(t,50);return true;})()";
    }
    // Since 07.11.2026 the start button reads "Demo starten" and carries data-demo-start (the box also holds a "?" button).
    static void open(ActivityScenario<MainActivity> app) throws Exception {
        until(app, "Boolean(document.querySelector('.site-header[data-demo-bereit=\\'ja\\']'))");
        if (!"true".equals(eval(app, "new URLSearchParams(location.search).get('demo')==='1'"))) {
            eval(app, menue("Hilfe", "Hilfe & erste Schritte"));
            until(app, "Boolean(document.querySelector('.demo-starten [data-demo-start]')&&!document.querySelector('.demo-starten [data-demo-start]').disabled)");
            eval(app, "document.querySelector('.demo-starten [data-demo-start]').click();true");
        }
        until(app, "Boolean(new URLSearchParams(location.search).get('demo')==='1'&&document.querySelector('.site-header[data-demo-beispiele=\\'ja\\'][data-demo-bereit=\\'ja\\']'))");
    }
}
