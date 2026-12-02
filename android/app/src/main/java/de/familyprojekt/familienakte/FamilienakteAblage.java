package de.familyprojekt.familienakte;

import android.content.ContentResolver;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import de.familyprojekt.privatebrain.pro.FamilyModels;
import java.io.InputStream;
import java.security.MessageDigest;

/** Familienakte: Lesezugang des Laders der Sinn-Suche (FamilyModels) zur gemeinsamen Ablage (Brief 02.12.2026 „Bedeutungsmodell in der
 *  gemeinsamen Ablage“). Liest den Ordner, den der Mensch über das Plugin „ModellAblage“ gewählt hat (dieselbe Einstellung
 *  „modellablage“/„baum“); das Plugin selbst bleibt die erzeugte Datei aus der Mixarium-Vorlage. Hier wird nur gelesen, nie geschrieben
 *  oder gelöscht – die Dateien gehören allen Apps. Prüfsummen werden nach Pfad, Größe und Datum gemerkt (sonst je Aufruf 560 MB lesen). */
final class FamilienakteAblage implements FamilyModels.Ablage {
    private final Context context;
    FamilienakteAblage(Context context) { this.context = context.getApplicationContext(); }

    private Uri baum() {
        String s = context.getSharedPreferences("modellablage", Context.MODE_PRIVATE).getString("baum", null);
        return s == null ? null : Uri.parse(s);
    }
    private SharedPreferences gemerkt() { return context.getSharedPreferences("familienakte-ablage-sha", Context.MODE_PRIVATE); }

    /** {id, mime, groesse, geaendert} des Pfads im gewählten Baum oder null. */
    private String[] finde(Uri baum, String pfad) {
        if (baum == null || pfad == null || pfad.contains("..") || pfad.startsWith("/")) return null;
        ContentResolver cr = context.getContentResolver();
        String id = DocumentsContract.getTreeDocumentId(baum); String[] treffer = { id, Document.MIME_TYPE_DIR, "0", "0" };
        for (String teil : pfad.split("/")) {
            if (teil.isEmpty()) continue;
            treffer = null;
            Uri kinder = DocumentsContract.buildChildDocumentsUriUsingTree(baum, id);
            try (Cursor c = cr.query(kinder, new String[] { Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE,
                    Document.COLUMN_SIZE, Document.COLUMN_LAST_MODIFIED }, null, null, null)) {
                while (c != null && c.moveToNext()) if (teil.equals(c.getString(1))) { treffer = new String[] { c.getString(0), c.getString(2), String.valueOf(c.getLong(3)), String.valueOf(c.getLong(4)) }; break; }
            } catch (Exception e) { return null; }
            if (treffer == null) return null;
            id = treffer[0];
        }
        return treffer;
    }

    @Override public long groesse(String pfad) {
        String[] k = finde(baum(), pfad);
        return k == null || Document.MIME_TYPE_DIR.equals(k[1]) ? -1 : Long.parseLong(k[2]);
    }

    @Override public String sha256(String pfad) throws Exception {
        Uri b = baum(); String[] k = finde(b, pfad); if (k == null) return "";
        String schl = b + "|" + pfad + "|" + k[2] + "|" + k[3], alt = gemerkt().getString(schl, null);
        if (alt != null) return alt;
        MessageDigest md = MessageDigest.getInstance("SHA-256"); byte[] puffer = new byte[1 << 20];
        try (InputStream ein = context.getContentResolver().openInputStream(DocumentsContract.buildDocumentUriUsingTree(b, k[0]))) {
            for (int n; (n = ein.read(puffer)) > 0; ) md.update(puffer, 0, n);
        }
        StringBuilder s = new StringBuilder(); for (byte x : md.digest()) s.append(String.format("%02x", x));
        gemerkt().edit().putString(schl, s.toString()).apply();
        return s.toString();
    }

    @Override public InputStream oeffne(String pfad) throws Exception {
        Uri b = baum(); String[] k = finde(b, pfad); if (k == null) throw new java.io.FileNotFoundException(pfad);
        return context.getContentResolver().openInputStream(DocumentsContract.buildDocumentUriUsingTree(b, k[0]));
    }
}
