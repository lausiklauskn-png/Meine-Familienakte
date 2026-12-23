package de.familyprojekt.familienakte;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.pdf.PdfDocument;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintDocumentInfo;
import android.provider.Settings;
import android.util.Base64;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Drucken der angezeigten Seite (Nutzerbefund 2026-11-04: der Drucker-Knopf tat in der App nichts, weil die
 * Android-WebView window.print() nicht ausführt). Gibt die Seite an Androids Druckdienst; dort wählt man Drucker
 * oder „Als PDF speichern“. Es wird nichts gespeichert oder gesendet, bevor der Nutzer im Druckdialog bestätigt.
 */
@CapacitorPlugin(name = "FamilienakteDruck")
public class FamilienakteDruckPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    private File ablage() { File d = new File(getContext().getCacheDir(), "druck"); d.mkdirs(); return d; }

    private void aufraeumen() {
        File[] alt = ablage().listFiles();
        if (alt == null) return;
        long grenze = System.currentTimeMillis() - 24L * 3600_000L;
        for (File f : alt) if (f.lastModified() < grenze) f.delete();
    }

    /** Eine Unterlage (PDF oder Bild) in Stücken entgegennehmen – wie beim Teilen, damit große Dateien nicht in einem Aufruf reisen. */
    @PluginMethod public void dateiStueck(PluginCall call) {
        String id = call.getString("id", ""); String data = call.getString("data", "");
        if (!DruckDatei.kennungOk(id)) { call.reject("FA_DRUCK_KENNUNG"); return; }
        worker.execute(() -> {
            try (FileOutputStream out = new FileOutputStream(new File(ablage(), id), true)) { out.write(Base64.decode(data, Base64.DEFAULT)); call.resolve(); }
            catch (Exception fehler) { call.reject("FA_DRUCK_SCHREIBEN"); }
        });
    }

    /** Unterlage drucken: PDF direkt, Bild als eine Seite. Es öffnet sich Androids Druckdialog; gedruckt wird erst nach dessen Bestätigung. */
    @PluginMethod public void datei(PluginCall call) {
        String id = call.getString("id", ""); String name = call.getString("name", ""); String mime = call.getString("mime", "");
        if (!DruckDatei.kennungOk(id)) { call.reject("FA_DRUCK_KENNUNG"); return; }
        File quelle = new File(ablage(), id);
        if (!quelle.isFile() || quelle.length() == 0) { call.reject("FA_DRUCK_LEER"); return; }
        boolean pdf = DruckDatei.istPdf(mime, name), bild = !pdf && DruckDatei.istBild(mime, name);
        if (!pdf && !bild) { quelle.delete(); call.reject("FA_DRUCK_ART"); return; }
        String titel = DruckDatei.titel(name);
        aufraeumen();
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                if (manager == null) { call.reject("FA_DRUCK_NICHT_VERFUEGBAR"); return; }
                manager.print(titel, new DateiAdapter(quelle, bild, titel), new PrintAttributes.Builder().build());
                call.resolve(new JSObject().put("geoeffnet", true));
            } catch (Exception fehler) {
                call.reject("FA_DRUCK_NICHT_VERFUEGBAR");
            }
        });
    }

    /** Androids Druckeinstellungen (Druckdienste, Drucker hinzufügen: USB, WLAN/Netz, Bluetooth über Mopria oder Hersteller-Dienst). */
    @PluginMethod public void einstellungen(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_PRINT_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve(new JSObject().put("geoeffnet", true));
        } catch (Exception fehler) { call.reject("FA_DRUCK_EINSTELLUNGEN"); }
    }

    /** Liefert dem Druckdienst die Datei: ein PDF unverändert, ein Bild vorher als eine A4-Seite gezeichnet. */
    private static final class DateiAdapter extends PrintDocumentAdapter {
        private final File quelle; private final boolean bild; private final String titel;
        DateiAdapter(File quelle, boolean bild, String titel) { this.quelle = quelle; this.bild = bild; this.titel = titel; }
        @Override public void onLayout(PrintAttributes alt, PrintAttributes neu, CancellationSignal abbruch, LayoutResultCallback rueck, Bundle extras) {
            if (abbruch.isCanceled()) { rueck.onLayoutCancelled(); return; }
            rueck.onLayoutFinished(new PrintDocumentInfo.Builder(titel + ".pdf").setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true);
        }
        @Override public void onWrite(PageRange[] seiten, ParcelFileDescriptor ziel, CancellationSignal abbruch, WriteResultCallback rueck) {
            try (OutputStream out = new FileOutputStream(ziel.getFileDescriptor())) {
                if (bild) bildAlsSeite(out); else try (InputStream in = new FileInputStream(quelle)) { byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n); }
                rueck.onWriteFinished(new PageRange[] { PageRange.ALL_PAGES });
            } catch (Exception fehler) { rueck.onWriteFailed(null); }
        }
        /** Druckfenster zu (gedruckt oder abgebrochen): der Druckdienst hat seine eigene Fassung, unsere lesbare Kopie geht sofort. */
        @Override public void onFinish() { quelle.delete(); }
        private void bildAlsSeite(OutputStream out) throws Exception {
            Bitmap bmp = BitmapFactory.decodeFile(quelle.getAbsolutePath());
            if (bmp == null) throw new java.io.IOException("bild");
            PdfDocument dok = new PdfDocument();
            int w = 595, h = 842, rand = 28;   // A4 in 1/72 Zoll
            boolean quer = bmp.getWidth() > bmp.getHeight();
            if (quer) { int t = w; w = h; h = t; }
            PdfDocument.Page seite = dok.startPage(new PdfDocument.PageInfo.Builder(w, h, 1).create());
            float f = DruckDatei.seitenFaktor(bmp.getWidth(), bmp.getHeight(), w - 2 * rand, h - 2 * rand);
            Canvas c = seite.getCanvas();
            float bw = bmp.getWidth() * f, bh = bmp.getHeight() * f;
            c.drawBitmap(Bitmap.createScaledBitmap(bmp, Math.max(1, Math.round(bw)), Math.max(1, Math.round(bh)), true), (w - bw) / 2f, (h - bh) / 2f, null);
            dok.finishPage(seite); dok.writeTo(out); dok.close(); bmp.recycle();
        }
    }

    @PluginMethod public void seite(PluginCall call) {
        String titel = call.getString("titel", "Familienakte");
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                if (manager == null) { call.reject("FA_DRUCK_NICHT_VERFUEGBAR"); return; }
                PrintDocumentAdapter adapter = getBridge().getWebView().createPrintDocumentAdapter(titel);
                manager.print(titel, adapter, new PrintAttributes.Builder().build());
                call.resolve(new JSObject().put("geoeffnet", true));
            } catch (Exception fehler) {
                call.reject("FA_DRUCK_NICHT_VERFUEGBAR");
            }
        });
    }
}
