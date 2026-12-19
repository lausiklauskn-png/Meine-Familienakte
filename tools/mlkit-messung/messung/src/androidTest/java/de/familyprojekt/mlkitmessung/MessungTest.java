package de.familyprojekt.mlkitmessung;

import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.SystemClock;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/** Liest jede erfundene Seite einmal mit ML Kit (Latein, gebündelt) und schreibt Zeilen und Zeit je Seite nach mlkit.json. */
@RunWith(AndroidJUnit4.class)
public class MessungTest {
    @Test
    public void lesen() throws Exception {
        Context test = InstrumentationRegistry.getInstrumentation().getContext();
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        String[] namen = test.getAssets().list("");
        namen = Arrays.stream(namen).filter(n -> n.endsWith(".jpg")).sorted().toArray(String[]::new);
        if (namen.length == 0) throw new AssertionError("keine Seitenbilder in der Prüf-APK");
        TextRecognizer leser = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        JSONArray seiten = new JSONArray();
        long initMs = -1;
        for (int i = 0; i < namen.length; i++) {
            Bitmap bild;
            try (InputStream in = test.getAssets().open(namen[i])) { bild = BitmapFactory.decodeStream(in); }
            InputImage eingabe = InputImage.fromBitmap(bild, 0);
            if (i == 0) { // erster Aufruf lädt das Modell – eigens gezählt, nicht in der Zeit je Seite
                long t0 = SystemClock.elapsedRealtime();
                Tasks.await(leser.process(eingabe));
                initMs = SystemClock.elapsedRealtime() - t0;
            }
            long t0 = SystemClock.elapsedRealtime();
            Text text = Tasks.await(leser.process(eingabe));
            long ms = SystemClock.elapsedRealtime() - t0;
            JSONArray zeilen = new JSONArray();
            for (Text.TextBlock block : text.getTextBlocks()) for (Text.Line zeile : block.getLines()) zeilen.put(zeile.getText());
            seiten.put(new JSONObject().put("datei", namen[i]).put("ms", ms).put("breite", bild.getWidth()).put("hoehe", bild.getHeight()).put("zeilen", zeilen));
        }
        leser.close();
        JSONObject aus = new JSONObject()
            .put("initMs", initMs)
            .put("internetRecht", app.checkSelfPermission("android.permission.INTERNET") == PackageManager.PERMISSION_GRANTED)
            .put("seiten", seiten);
        File datei = new File(app.getExternalFilesDir(null), "mlkit.json");
        try (FileOutputStream out = new FileOutputStream(datei)) { out.write(aus.toString(1).getBytes(StandardCharsets.UTF_8)); }
    }
}
