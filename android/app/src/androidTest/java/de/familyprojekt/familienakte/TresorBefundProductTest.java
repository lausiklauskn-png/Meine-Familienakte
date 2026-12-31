package de.familyprojekt.familienakte;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.widget.EditText;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.By;
import androidx.test.uiautomator.BySelector;
import androidx.test.uiautomator.StaleObjectException;
import androidx.test.uiautomator.UiDevice;
import androidx.test.uiautomator.UiObject2;
import androidx.test.uiautomator.Until;
import de.familyprojekt.tresor.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicReference;
import org.json.*;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** 2.28.145: der echte Tresor-Anschluss der Akte (Plugin, SAF, Passwort-Dialog, Oberfläche) mit einem Fach, dessen neuestes Inhaltsverzeichnis nur
 * halb geschrieben ist. Der Speicher ist der erfundene des Prüf-Baus (FixtureDocuments); Passwort, Briefe und Tresor sind erfunden. */
@RunWith(AndroidJUnit4.class)
public final class TresorBefundProductTest {
    private static final String KENNWORT = "Erfundenes Kennwort 1";
    private final Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
    private final UiDevice geraet = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());

    private String eval(ActivityScenario<MainActivity> app, String js) throws Exception {
        CountDownLatch done = new CountDownLatch(1); AtomicReference<String> result = new AtomicReference<>();
        app.onActivity(a -> a.getBridge().getWebView().evaluateJavascript(js, v -> { result.set(v); done.countDown(); }));
        assertTrue(done.await(10, TimeUnit.SECONDS)); return result.get();
    }
    private void until(ActivityScenario<MainActivity> app, String js) throws Exception {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(90);
        while (System.nanoTime() < end) { if ("true".equals(eval(app, js))) return; Thread.sleep(150); }
        fail(js + " / " + eval(app, "JSON.stringify({r:window.__r,hinweis:document.querySelector('[data-tresor-befund]')?.textContent})"));
    }
    /** Ein Aufruf am Tresor-Plugin; Antwort oder {fehler}. */
    private JSONObject ruf(ActivityScenario<MainActivity> app, String ausdruck) throws Exception {
        eval(app, "window.__r=null;(async()=>{const T=Capacitor.Plugins.FamilienakteTresor;return " + ausdruck + "})().then(r=>window.__r=r,e=>window.__r={fehler:String(e&&e.code||e)});true");
        until(app, "Boolean(window.__r)"); return new JSONObject((String) new JSONTokener(eval(app, "JSON.stringify(window.__r)")).nextValue());
    }
    private static Eintrag brief(ProTresorAdapter p, int n) throws Exception {
        return p.uebergabeSenden(Fach.PRIVATE_AKTE_APP, "brief-" + n, "dok-" + n, "", "Brief " + n + ".pdf", "application/pdf", new ByteArrayInputStream(("Erfundener Brief " + n).getBytes(StandardCharsets.UTF_8)));
    }
    private void passwort(String wort) throws Exception {
        // CI-Fund #491 (29.12.2026): zwischen Finden des Fensters und des Feldes baut Android das Fenster beim zweiten Versuch neu auf – darum Feld samt Fenster suchen und bei „veraltet“ noch einmal.
        BySelector feld = By.clazz(EditText.class).hasAncestor(By.res("android:id/custom")); // nicht die Suchfelder der Web-Ansicht
        long ende = System.nanoTime() + TimeUnit.SECONDS.toNanos(20); UiObject2 mein = null;
        while (mein == null && System.nanoTime() < ende) try { UiObject2 f = geraet.wait(Until.findObject(feld), 2000); if (f != null) { f.setText(wort); mein = f; } } catch (StaleObjectException neu) { Thread.sleep(200); }
        assertNotNull("Passwort-Fenster", mein);
        // CI-Fund #498 (30.12.2026, API 31): nach dem Tipp kam 30 s lang kein neues Fenster. Verdacht: die aufgehende Tastatur schiebt den Knopf unter dem Tipp weg. Steht DIESES Feld noch da, wurde er verfehlt – noch einmal.
        for (int mal = 0; mal < 3; mal++) {
            UiObject2 knopf = geraet.findObject(By.res("android:id/button1")); if (knopf == null) return;
            try { knopf.click(); for (int i = 0; i < 20; i++) { Thread.sleep(200); mein.isEnabled(); } } catch (StaleObjectException weg) { return; }
        }
        java.io.ByteArrayOutputStream sicht = new java.io.ByteArrayOutputStream(); geraet.dumpWindowHierarchy(sicht); fail("„Öffnen“ im Passwort-Fenster wirkt nicht: " + sicht.toString("UTF-8"));
    }

    @Test public void halbesVerzeichnisGehtAufWirdGezeigtUndNichtsKommtDoppelt() throws Exception {
        String authority = context.getPackageName() + ".fixture.documents"; int rechte = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
        context.getContentResolver().call(Uri.parse("content://" + authority), "fixture-reset", null, null);
        Uri baum = DocumentsContract.buildTreeDocumentUri(authority, "vaultA"); File wurzel = new File(context.getCacheDir(), "fixture-documents/vaultA");
        context.grantUriPermission(context.getPackageName(), baum, rechte | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        context.getContentResolver().takePersistableUriPermission(baum, rechte);
        SafAblage speicher = new SafAblage(context.getContentResolver(), baum); String id; Eintrag zwei;
        try (TresorOrdner t = TresorOrdner.anlegen(speicher, Fach.WORKFLOW_PDF_APP, KENNWORT)) { id = t.id(); }
        try (ProTresorAdapter p = ProTresorAdapter.oeffnen(speicher, id, KENNWORT)) { brief(p, 1); zwei = brief(p, 2); }
        // Hartes Ende wie bis 2.28.144: der neueste Stand halb; dazu ein halber Passwort-Platz.
        File[] staende = new File(wurzel, "Tresorordner/verzeichnis/eingang-private-akte/familienakte").listFiles((d, n) -> n.startsWith("v-")); assertNotNull(staende); Arrays.sort(staende);
        File neuester = staende[staende.length - 1]; try (RandomAccessFile r = new RandomAccessFile(neuester, "rw")) { r.setLength(r.length() / 2); }
        File platz = Objects.requireNonNull(new File(wurzel, "Tresorordner").listFiles((d, n) -> n.startsWith("kennwort-")))[0]; byte[] ganz = Files.readAllBytes(platz.toPath());
        Files.write(new File(wurzel, "Tresorordner/kennwort-" + UUID.randomUUID() + ".json").toPath(), Arrays.copyOf(ganz, ganz.length / 2));
        var merker = context.getSharedPreferences("familienakte-pro-tresor", 0);
        assertTrue(merker.edit().clear().putString("uri", baum.toString()).putString("pfad", "").putString("id", id).putString("name", "Erfundener Speicher").commit());
        FamilyDemoFixture.allowNotifications();
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            until(app, "Boolean(document.querySelector('.site-header')&&window.Capacitor&&Capacitor.Plugins.FamilienakteTresor)");
            // Falsches Passwort: neuer Versuch im selben Vorgang, mit dem Zusatz zum halben Platz; danach das richtige.
            eval(app, "window.__auf=null;Capacitor.Plugins.FamilienakteTresor.entsperren().then(r=>window.__auf=r,e=>window.__auf={fehler:String(e&&e.code||e)});true");
            passwort("Falsches Kennwort 9");
            assertNotNull("Zusatz zum halben Passwort-Platz", geraet.wait(Until.findObject(By.textContains("ein Passwort-Eintrag unlesbar")), 30000)); assertEquals("null", eval(app, "window.__auf"));
            passwort(KENNWORT); until(app, "window.__auf&&window.__auf.status==='offen'"); assertEquals("1", eval(app, "(window.__auf.tresorHinweise||[]).length"));
            // Die Akte selbst fragt den Zustand ab und zeigt den Hinweis.
            eval(app, FamilyDemoFixture.menue("Dokumente", "Tresor & Backup")); eval(app, "window.dispatchEvent(new Event('familienakte:pro-tresor'));true");
            until(app, "/Die Briefe sind noch da\\./.test(document.querySelector('[data-tresor-befund]')?.textContent||'')");
            JSONObject ohne = ruf(app, "T.ohneEintrag({vaultId:'" + id + "'})"); assertEquals(ohne.toString(), 1, ohne.getJSONArray("items").length()); assertEquals(zwei.id, ohne.getJSONArray("items").getJSONObject(0).getString("id"));
            String daten = android.util.Base64.encodeToString("Erfundener Brief 2".getBytes(StandardCharsets.UTF_8), android.util.Base64.NO_WRAP);
            JSONObject wieder = ruf(app, "T.uebergabeSenden({vaultId:'" + id + "',ziel:'private-akte',transferId:'brief-2',documentId:'dok-2',name:'Brief 2.pdf',mime:'application/pdf',data:'" + daten + "'})");
            assertEquals(wieder.toString(), zwei.id, wieder.optString("entryId"));
            // Viele Aufrufe zugleich (Sicherung, Übergabe, Umzug): das Plugin arbeitet sie in EINEM Arbeits-Thread nacheinander ab, nichts geht verloren.
            JSONObject viele = ruf(app, "Promise.all([1,2,3,4,5,6].flatMap(n=>[T.speichern({vaultId:'" + id + "',documentId:'zugleich-'+n,name:'Zugleich '+n+'.txt',mime:'text/plain',date:n,data:btoa('Erfunden '+n)}),T.zustand(),T.uebergabeEingang({vaultId:'" + id + "'})])).then(l=>({n:new Set(l.filter(x=>x.entryId).map(x=>x.entryId)).size}))");
            assertEquals(viele.toString(), 6, viele.optInt("n"));
        } finally { merker.edit().clear().commit(); context.getContentResolver().releasePersistableUriPermission(baum, rechte); }
        assertFalse(neuester.exists()); assertTrue(new File(neuester.getParentFile(), "beiseite-abgeschnitten-" + neuester.getName()).isFile());
        try (TresorOrdner pa = TresorOrdner.oeffnen(speicher, Fach.PRIVATE_AKTE_APP, KENNWORT)) {
            assertEquals("genau zwei Briefe", 2, new Uebergaben(pa).offen().size()); assertEquals("alle sechs Dateien", 6, pa.verzeichnis(Fach.FAMILIENAKTE.slug).size());
        }
    }
}
