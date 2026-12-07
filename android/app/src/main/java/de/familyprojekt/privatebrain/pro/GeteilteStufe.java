package de.familyprojekt.privatebrain.pro;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.security.MessageDigest;
import java.util.List;

/**
 * Eine Stufe der Bedeutungssuche (Mittel/Groß) in der gemeinsamen Ablage aller Pro-Apps (Brief Familienakte 02.12.2026 „Bedeutungsmodell
 * in der gemeinsamen Ablage“). Ohne Android, damit es in der JVM prüfbar ist (tools/native/test-geteilte-stufe.mjs). Ordner wie im
 * Sprachkern (paket('bedeutung-<stufe>')): KI-Modelle/Bedeutungsmodelle/Xenova/multilingual-e5-<base|large>/<Datei wie bei Hugging Face>.
 * Hier wird nur gelesen und geprüft; die Ablage gehört allen Apps, ein falscher Fingerabdruck wird nicht benutzt und nicht gelöscht.
 */
final class GeteilteStufe {
    private GeteilteStufe() {}

    /** Lesezugang zum gewählten Ordner (Android: ModellAblagePlugin über ModellAblageZugang). */
    interface Quelle {
        long groesse(String pfad) throws Exception;     // -1 = fehlt
        String sha256(String pfad) throws Exception;    // darf nach Größe und Datum gemerkt sein
        InputStream oeffne(String pfad) throws Exception;
    }

    static String ordner(String id) { return "Bedeutungsmodelle/" + id + "/"; }
    static String pfad(String id, String entryPath) { return ordner(id) + entryPath.substring("model/".length()); }

    /** "ja" | "nein" | "falsch": liegen alle Modelldateien (Einträge model/…) mit Größe und SHA-256 der Pins im Ordner? */
    static String pruefe(Quelle q, String id, List<SemanticModel.Entry> entries) {
        if (q == null || id == null) return "nein";
        try {
            boolean eine = false;
            for (SemanticModel.Entry e : entries) {
                if (!e.path.startsWith("model/")) continue; eine = true;
                long g = q.groesse(pfad(id, e.path));
                if (g < 0 || (e.size > 0 && g != e.size)) return "nein";
            }
            if (!eine) return "nein";
            for (SemanticModel.Entry e : entries)
                if (e.path.startsWith("model/") && !e.sha256.equals(q.sha256(pfad(id, e.path)))) return "falsch";
            return "ja";
        } catch (Exception error) { return "nein"; }
    }

    /** Eine Modelldatei aus dem Ordner – nur gepinnte Namen, nur wenn die ganze Stufe geprüft da ist. */
    static InputStream datei(Quelle q, String id, List<SemanticModel.Entry> entries, String entryPath) throws Exception {
        boolean bekannt = false;
        for (SemanticModel.Entry e : entries) if (e.path.equals(entryPath) && e.path.startsWith("model/")) bekannt = true;
        if (!bekannt) throw new IOException("MODEL_ASSET_INVALID");
        if (!"ja".equals(pruefe(q, id, entries))) throw new IOException("MODEL_NOT_IN_ABLAGE");
        return q.oeffne(pfad(id, entryPath));
    }

    /** Übernimmt die Bibliothek (lib/…) einer vollständigen Stufe in den gemeinsamen Bibliotheksordner – jede Datei gegen ihre SHA-256
     *  geprüft, danach der Marker. Kein Download. Wirft, wenn etwas nicht stimmt; dann bleibt die Stufe unangetastet. */
    static void libUebernehmen(SemanticModel von, SemanticModel nach) throws Exception {
        if (nach.installed()) return;
        for (SemanticModel.Entry e : nach.entries()) {
            File quelle = von.file(e.path); if (quelle == null) throw new IOException("MODEL_NOT_INSTALLED");
            File ziel = new File(nach.dir(), e.path);
            if (!ziel.getParentFile().isDirectory() && !ziel.getParentFile().mkdirs()) throw new IOException("MODEL_STORAGE");
            // Ohne java.nio.file: Android ab 7 (API 24), java.nio.file gibt es erst ab API 26.
            try (InputStream in = new FileInputStream(quelle); OutputStream out = new FileOutputStream(ziel)) {
                byte[] b = new byte[1 << 16]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            }
            if (!e.sha256.equals(sha(ziel))) { ziel.delete(); throw new IOException("MODEL_CHECKSUM"); }
        }
        try (OutputStream out = new FileOutputStream(new File(nach.dir(), SemanticModel.MARKER))) { out.write(nach.expectedMarker().getBytes(StandardCharsets.UTF_8)); }
        if (!nach.installed()) throw new IOException("MODEL_STORAGE");
    }

    static String sha(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256"); byte[] b = new byte[1 << 16];
        try (InputStream in = new FileInputStream(f)) { for (int n; (n = in.read(b)) > 0; ) md.update(b, 0, n); }
        return SemanticModel.hex(md.digest());
    }
}
