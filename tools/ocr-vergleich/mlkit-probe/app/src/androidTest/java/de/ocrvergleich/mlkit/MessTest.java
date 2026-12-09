package de.ocrvergleich.mlkit;

import android.content.res.AssetManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.os.SystemClock;
import android.util.Log;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.services.storage.TestStorage;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Liest alle Seiten aus assets/roh und assets/vor (vorher geputzt) mit ML Kit und schreibt Zeilen + Zeit als JSON. */
@RunWith(AndroidJUnit4.class)
public class MessTest {
    @Test
    public void seitenLesen() throws Exception {
        AssetManager am = InstrumentationRegistry.getInstrumentation().getContext().getAssets();
        TextRecognizer leser = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        JSONArray alle = new JSONArray();
        boolean warm = false;
        for (String satz : new String[] {"roh", "vor"}) {
            String[] namen = am.list(satz);
            if (namen == null) continue;
            for (String name : namen) {
                BitmapFactory.Options o = new BitmapFactory.Options();
                o.inPreferredConfig = Bitmap.Config.ARGB_8888;
                Bitmap bild = BitmapFactory.decodeStream(am.open(satz + "/" + name), null, o);
                InputImage eingabe = InputImage.fromBitmap(bild, 0);
                if (!warm) { Tasks.await(leser.process(eingabe)); warm = true; }   // erstes Laden des Modells nicht mitzählen
                long t0 = SystemClock.elapsedRealtime();
                Text text = Tasks.await(leser.process(eingabe));
                long ms = SystemClock.elapsedRealtime() - t0;
                JSONArray zeilen = new JSONArray();
                for (Text.TextBlock b : text.getTextBlocks()) for (Text.Line l : b.getLines()) {
                    Rect r = l.getBoundingBox();
                    JSONObject z = new JSONObject();
                    z.put("text", l.getText());
                    z.put("sicher", (double) l.getConfidence());
                    if (r != null) { z.put("x", r.left); z.put("y", r.top); z.put("w", r.width()); z.put("h", r.height()); }
                    zeilen.put(z);
                }
                JSONObject e = new JSONObject();
                e.put("satz", satz); e.put("datei", name); e.put("ms", ms);
                e.put("breite", bild.getWidth()); e.put("hoehe", bild.getHeight()); e.put("zeilen", zeilen);
                alle.put(e);
                Log.i("OCRMESSUNG", satz + "/" + name + " " + ms + " ms, " + zeilen.length() + " Zeilen");
                bild.recycle();
            }
        }
        byte[] daten = alle.toString().getBytes(StandardCharsets.UTF_8);
        try (OutputStream aus = new TestStorage().openOutputFile("mlkit-ergebnis.json")) { aus.write(daten); }
        File f = new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getExternalFilesDir(null), "mlkit-ergebnis.json");
        try (FileOutputStream aus = new FileOutputStream(f)) { aus.write(daten); }
        Log.i("OCRMESSUNG", "fertig: " + alle.length() + " Seiten, " + f);
    }

    /** Zeit für einen großen Stapel: 100 Seiten (die Rohseiten reihum), nacheinander. */
    @Test
    public void stapelZeit() throws Exception {
        AssetManager am = InstrumentationRegistry.getInstrumentation().getContext().getAssets();
        TextRecognizer leser = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        String[] namen = am.list("roh");
        if (namen == null || namen.length == 0) return;
        Tasks.await(leser.process(InputImage.fromBitmap(BitmapFactory.decodeStream(am.open("roh/" + namen[0])), 0)));
        long t0 = SystemClock.elapsedRealtime();
        for (int i = 0; i < 100; i++) {
            Bitmap bild = BitmapFactory.decodeStream(am.open("roh/" + namen[i % namen.length]));
            Tasks.await(leser.process(InputImage.fromBitmap(bild, 0)));
            bild.recycle();
        }
        Log.i("OCRMESSUNG", "STAPEL100 " + (SystemClock.elapsedRealtime() - t0) + " ms");
    }
}
