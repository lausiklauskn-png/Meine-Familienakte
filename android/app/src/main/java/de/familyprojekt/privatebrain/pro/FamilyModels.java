package de.familyprojekt.privatebrain.pro;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

/** Family-owned adapter (eigene Datei der Familienakte, nicht gepinnt; SemanticModel daneben ist byte-gleich aus Private Brain Pro);
 * SemanticModel, all sources and all hashes stay canonical.
 * No document, query or vector enters this downloader. Only an explicit install
 * starts a job; status/asset access never download or silently retry anything. */
public final class FamilyModels implements AutoCloseable {
    private static final List<String> STAGES = Arrays.asList("klein", "mittel", "gross");
    /** Ordner der Bedeutungsmodelle in der gemeinsamen Ablage, wortgleich mit BEDEUTUNG_ORDNER in lib/sprachkern/modellablage.mjs. */
    public static final String ABLAGE_ORDNER = "Bedeutungsmodelle/";

    /** Gemeinsame Ablage der Modelle (Brief 02.12.2026 „Bedeutungsmodell in der gemeinsamen Ablage“). Pfade sind relativ zum gewählten
     *  Ordner, z. B. "Bedeutungsmodelle/Xenova/multilingual-e5-large/onnx/model_quantized.onnx". Android: Ordnerwahl des Systems (SAF);
     *  Windows und Browser haben keine (dort bleibt der eigene Modellordner). Die Ablage gehört keiner App: hier wird nur gelesen. */
    public interface Ablage {
        /** Größe in Bytes, -1 wenn die Datei fehlt oder kein Ordner gewählt ist. */
        long groesse(String pfad) throws Exception;
        /** SHA-256 (hex) der Datei; darf nach Größe und Datum gemerkt sein. */
        String sha256(String pfad) throws Exception;
        InputStream oeffne(String pfad) throws Exception;
    }
    private volatile Ablage ablage;
    /** Die Bibliothek (transformers.js) für Stufen, deren Modelldateien nur in der Ablage liegen; gilt für alle Stufen gleich. */
    private final SemanticModel lib;
    private final Map<String, Slot> models = new LinkedHashMap<>();
    private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "familienakte-modelle"); t.setDaemon(true); return t;
    });
    private Slot active;
    private boolean closed;

    private static final class Slot {
        final SemanticModel model;
        final JSONObject identity;
        volatile boolean running, stop;
        volatile long done;
        volatile String error = "", source = "";
        volatile boolean nurLib;
        Slot(SemanticModel model, JSONObject identity) { this.model = model; this.identity = identity; }
        String ablagePfad(String path) throws Exception { return ABLAGE_ORDNER + identity.getString("id") + "/" + path.substring("model/".length()); }
    }

    public FamilyModels(File root, String meaningPins, String smallPins) throws Exception {
        this(root, new JSONObject(meaningPins), new JSONObject(smallPins), url -> {
            if (!"https".equals(url.getProtocol())) throw new IOException("MODEL_SOURCE_INVALID");
            return (HttpURLConnection) url.openConnection();
        });
    }

    // Package-only constructor lets JVM tests exercise real streaming, resumable
    // files and cancellation with an invented HTTP connection, without changing pins.
    FamilyModels(File root, JSONObject pins, JSONObject small, SemanticModel.Opener opener) throws Exception {
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("MODEL_STORAGE");
        JSONObject definitions = pins.getJSONObject("models");
        for (String stage : STAGES) {
            JSONObject definition = definitions.getJSONObject(stage);
            String id = definition.getString("id"), revision = definition.getString("revision");
            int dim = definition.getInt("dim");
            if (!id.matches("Xenova/multilingual-e5-(small|base|large)") || !revision.matches("[a-f0-9]{40}") ||
                dim != (stage.equals("klein") ? 384 : stage.equals("mittel") ? 768 : 1024)) throw new IOException("MODEL_PINS_INVALID");
            SemanticModel model = new SemanticModel(new File(root, stage + "-" + revision), entries(pins, small, stage), opener);
            models.put(stage, new Slot(model, new JSONObject().put("id", id).put("revision", revision).put("dim", dim)));
        }
        List<SemanticModel.Entry> libEntries = new ArrayList<>();
        for (SemanticModel.Entry e : entries(pins, small, "klein")) if (e.path.startsWith("lib/")) libEntries.add(e);
        lib = new SemanticModel(new File(root, "lib-" + pins.getJSONObject("library").getString("version")), libEntries, opener);
    }

    /** Ablage setzen (Android, sobald der Ordner gewählt ist) oder entfernen (null). */
    public void setAblage(Ablage a) { ablage = a; }

    /** "ja" = alle vier Modelldateien liegen mit Größe und SHA-256 der Pins in der Ablage · "falsch" = da, aber eine Prüfsumme weicht ab
     *  (wird NICHT benutzt und nicht gelöscht – sie gehört allen Apps; die Karte sagt es) · "nein" = fehlt oder keine Ablage. */
    String inAblage(Slot s) {
        Ablage a = ablage; if (a == null) return "nein";
        try {
            for (SemanticModel.Entry e : s.model.entries()) {
                if (!e.path.startsWith("model/")) continue;
                long g = a.groesse(s.ablagePfad(e.path));
                if (g < 0 || (e.size > 0 && g != e.size)) return "nein";
            }
            for (SemanticModel.Entry e : s.model.entries())
                if (e.path.startsWith("model/") && !e.sha256.equals(a.sha256(s.ablagePfad(e.path)))) return "falsch";
            return "ja";
        } catch (Exception error) { return "nein"; }
    }
    private boolean ueberAblage(Slot s) { return !s.model.installed() && lib.installed() && "ja".equals(inAblage(s)); }

    static List<SemanticModel.Entry> entries(JSONObject pins, JSONObject small, String stage) throws Exception {
        if (!STAGES.contains(stage)) throw new IOException("MODEL_STAGE_INVALID");
        JSONObject model = pins.getJSONObject("models").getJSONObject(stage), library = pins.getJSONObject("library");
        List<SemanticModel.Entry> out = new ArrayList<>();
        for (String group : Arrays.asList("library", "model")) {
            JSONObject spec = group.equals("library") ? library : model;
            JSONObject files = spec.getJSONObject("files"), sizes = spec.optJSONObject("sizes");
            java.util.TreeSet<String> names = new java.util.TreeSet<>();
            for (java.util.Iterator<String> i = files.keys(); i.hasNext();) names.add(i.next());
            for (String name : names) {
                String path = (group.equals("library") ? "lib/" : "model/") + name;
                long size = sizes == null ? 0 : sizes.optLong(name, 0);
                if (stage.equals("klein") && size == 0) size = small.getJSONObject("sizes").optLong(path, 0);
                List<String> urls = new ArrayList<>();
                JSONArray sources = pins.getJSONObject("download").getJSONArray(group);
                for (int i = 0; i < sources.length(); i++) urls.add(sources.getString(i)
                    .replace("{id}", model.getString("id")).replace("{revision}", model.getString("revision"))
                    .replace("{version}", library.getString("version")).replace("{file}", name));
                out.add(new SemanticModel.Entry(path, files.getString(name), size, urls));
            }
        }
        if (out.size() != 7) throw new IOException("MODEL_PINS_INVALID");
        return out;
    }


    private Slot slot(String stage) throws IOException {
        Slot slot = models.get(stage); if (slot == null || closed) throw new IOException("MODEL_STAGE_INVALID"); return slot;
    }

    public synchronized JSONObject state() throws Exception {
        JSONObject states = new JSONObject();
        for (Map.Entry<String, Slot> entry : models.entrySet()) {
            Slot s = entry.getValue();
            boolean app = s.model.installed(); String ab = inAblage(s);
            // „installed“ erst nach der Gegenprüfung: solange der Auftrag läuft, weist asset()/oeffne() ab (MODEL_BUSY).
            states.put(entry.getKey(), new JSONObject(s.identity.toString()).put("installed", !s.running && (app || ("ja".equals(ab) && lib.installed())))
                .put("ort", app ? "app" : "ja".equals(ab) ? "ablage" : "").put("ablage", ab)
                .put("running", s.running).put("present", s.model.present()).put("total", s.model.total())
                .put("done", s.done).put("error", s.error).put("source", s.source));
        }
        return new JSONObject().put("models", states);
    }

    public synchronized JSONObject install(String stage) throws Exception {
        Slot s = slot(stage); if (active != null) throw new IOException("MODEL_BUSY");
        final long started = AppNetwork.epoch(); AppNetwork.check(started);
        // Gemeinsame Ablage: liegt das Modell dort geprüft, wird es nicht noch einmal geladen – höchstens die Bibliothek (rund 20 MB).
        s.nurLib = !s.model.installed() && "ja".equals(inAblage(s));
        SemanticModel job = s.nurLib ? lib : s.model;
        s.stop = false; s.running = true; s.error = ""; s.done = job.present(); active = s;
        worker.execute(() -> {
            try {
                job.install((done, total, file, source) -> { s.done = done; s.source = source; }, () -> s.stop || AppNetwork.epoch() != started);
                // A canonical resume stamp saves time; it is not sufficient evidence
                // for execution. Read every final file afresh before marking success.
                for (SemanticModel.Entry e : job.entries()) checked(job, e.path);
            } catch (Exception error) {
                s.error = error instanceof SemanticModel.Failure f ? f.code : error instanceof AppNetwork.Blocked ? "APP_OFFLINE" : "MODEL_FAILED";
            } finally { synchronized (FamilyModels.this) { s.running = false; active = null; } }
        });
        return state();
    }

    public synchronized JSONObject cancel(String stage) throws Exception {
        Slot s = slot(stage); s.stop = true; s.model.cancel(); lib.cancel(); return state();
    }

    public synchronized JSONObject remove(String stage) throws Exception {
        Slot s = slot(stage); if (active != null) throw new IOException("MODEL_BUSY");
        s.model.remove(); s.done = 0; s.error = ""; return state();
    }

    /** Native callers serve this checked file as a local stream. Paths are never
     * accepted from JavaScript; only a stage and one of the seven pinned names. */
    public synchronized File asset(String stage, String path) throws Exception {
        Slot s = slot(stage); if (s.running) throw new IOException("MODEL_BUSY");
        return checked(s.model, path);
    }

    /** Wie asset(), aber auch aus der gemeinsamen Ablage: liegt die Stufe nicht im Speicher der App, kommen die Modelldateien geprüft aus
     *  dem gewählten Ordner und die Bibliothek aus dem gemeinsamen Bibliotheksordner. Nur die sieben gepinnten Namen. */
    public synchronized InputStream oeffne(String stage, String path) throws Exception {
        Slot s = slot(stage); if (s.running) throw new IOException("MODEL_BUSY");
        if (s.model.installed()) return new FileInputStream(checked(s.model, path));
        if (!ueberAblage(s)) throw new IOException("MODEL_NOT_INSTALLED");
        if (path.startsWith("lib/")) return new FileInputStream(checked(lib, path));
        for (SemanticModel.Entry e : s.model.entries()) if (e.path.equals(path)) return ablage.oeffne(s.ablagePfad(path));
        throw new IOException("MODEL_ASSET_INVALID");
    }

    /** Nach dem Umzug (die Seite hat die Modelldateien mit dem Sprachkern in die Ablage kopiert): erst prüfen, dass alle vier dort mit
     *  Größe und SHA-256 liegen, die Bibliothek in den gemeinsamen Bibliotheksordner übernehmen (geprüft, kein Download) – erst dann die
     *  Stufe im Speicher der App löschen. Stimmt etwas nicht, bleibt alles, wie es ist. */
    public synchronized JSONObject nurAblage(String stage) throws Exception {
        Slot s = slot(stage); if (active != null) throw new IOException("MODEL_BUSY");
        if (!"ja".equals(inAblage(s))) throw new IOException("MODEL_NOT_IN_ABLAGE");
        if (!lib.installed()) {
            if (!s.model.installed()) throw new IOException("MODEL_NOT_INSTALLED");
            for (SemanticModel.Entry e : lib.entries()) {
                File von = checked(s.model, e.path), nach = new File(lib.dir(), e.path);
                if (!nach.getParentFile().isDirectory() && !nach.getParentFile().mkdirs()) throw new IOException("MODEL_STORAGE");
                // Ohne java.nio.file: die App läuft ab Android 7 (API 24), java.nio.file gibt es erst ab API 26.
                try (InputStream in = new FileInputStream(von); java.io.OutputStream out = new java.io.FileOutputStream(nach)) {
                    byte[] b = new byte[1 << 16]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                }
            }
            try (java.io.OutputStream out = new java.io.FileOutputStream(new File(lib.dir(), SemanticModel.MARKER))) {
                out.write(lib.expectedMarker().getBytes(java.nio.charset.StandardCharsets.UTF_8));
            }
            for (SemanticModel.Entry e : lib.entries()) checked(lib, e.path);
        }
        s.model.remove(); s.done = 0; s.error = "";
        return state();
    }

    private static File checked(SemanticModel model, String path) throws Exception {
        SemanticModel.Entry expected = null;
        for (SemanticModel.Entry e : model.entries()) if (e.path.equals(path)) expected = e;
        if (expected == null) throw new IOException("MODEL_ASSET_INVALID");
        File file = model.file(path); if (file == null) throw new IOException("MODEL_NOT_INSTALLED");
        // Canonical path equality rejects links in any component, not just the last file.
        if (!file.getAbsoluteFile().equals(file.getCanonicalFile())) throw new IOException("MODEL_ASSET_INVALID");
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(file)) {
            byte[] buffer = new byte[64 * 1024]; for (int n; (n = in.read(buffer)) != -1;) sha.update(buffer, 0, n);
        }
        if (!expected.sha256.equals(SemanticModel.hex(sha.digest()))) {
            new File(model.dir(), SemanticModel.MARKER).delete();
            new File(file.getPath() + ".sha256").delete();
            throw new IOException("MODEL_CHECKSUM");
        }
        return file;
    }

    @Override public synchronized void close() {
        closed = true; for (Slot s : models.values()) { s.stop = true; s.model.cancel(); } lib.cancel(); worker.shutdownNow();
    }
}
