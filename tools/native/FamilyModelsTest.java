package de.familyprojekt.privatebrain.pro;

import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Invented bytes + HTTP connection; the actual shared downloader writes and
 * reopens real temporary files. This is not an actual e5 quality/device test. */
public final class FamilyModelsTest {
    static int checks;
    static void check(boolean ok, String label) { if (!ok) throw new AssertionError(label); checks++; System.out.println("PASS " + label); }
    interface Work { void run() throws Exception; }
    static void rejects(Work run, String message) throws Exception {
        try { run.run(); throw new AssertionError("not rejected: " + message); }
        catch (IOException expected) { check(true, message); }
    }
    static final class Source implements SemanticModel.Opener {
        final Map<String, byte[]> content = new HashMap<>();
        final List<String> ranges = new CopyOnWriteArrayList<>();
        final List<String> asked = new CopyOnWriteArrayList<>();
        volatile String mode = "ok";
        volatile boolean cut;
        volatile CountDownLatch started = new CountDownLatch(1);
        public HttpURLConnection open(URL url) {
            String name = url.getPath().substring(url.getPath().lastIndexOf('/') + 1);
            byte[] bytes = content.get(name); if (bytes == null) throw new AssertionError("unknown pinned source " + url);
            asked.add(url.toString());
            return new HttpURLConnection(url) {
                volatile boolean disconnected;
                @Override public void disconnect() { disconnected = true; }
                @Override public boolean usingProxy() { return false; }
                @Override public void connect() {}
                int offset() { String r = getRequestProperty("Range"); return r == null ? 0 : Integer.parseInt(r.substring(6, r.length() - 1)); }
                @Override public int getResponseCode() { ranges.add(getRequestProperty("Range") == null ? "full" : getRequestProperty("Range")); return offset() > 0 ? 206 : 200; }
                @Override public InputStream getInputStream() {
                    return new InputStream() {
                        int position = offset();
                        @Override public int read() throws IOException { byte[] one = new byte[1]; return read(one, 0, 1) < 0 ? -1 : one[0] & 255; }
                        @Override public int read(byte[] target, int off, int len) throws IOException {
                            if (mode.equals("block")) {
                                started.countDown(); long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
                                while (!disconnected && mode.equals("block") && System.nanoTime() < end) {
                                    try { Thread.sleep(5); } catch (InterruptedException ex) { throw new IOException(ex); }
                                }
                            }
                            if (disconnected) throw new IOException("closed");
                            if (mode.equals("interrupt") && (cut || position >= 65536)) { cut = true; throw new IOException("invented connection interruption"); }
                            if (position == bytes.length) return -1;
                            int n = Math.min(Math.min(len, 65536), bytes.length - position);
                            System.arraycopy(bytes, position, target, off, n); position += n; return n;
                        }
                    };
                }
            };
        }
    }
    static JSONObject[] fixture(Source source) throws Exception {
        JSONObject pins = new JSONObject(Files.readString(Path.of("public/native/meaning-models.json")));
        JSONObject small = new JSONObject(Files.readString(Path.of("public/native/semantic-model.json")));
        for (String stage : List.of("klein", "mittel", "gross")) {
            JSONObject model = pins.getJSONObject("models").getJSONObject(stage);
            for (JSONObject spec : List.of(pins.getJSONObject("library"), model)) {
                JSONObject sizes = new JSONObject(); spec.put("sizes", sizes);
                for (String name : spec.getJSONObject("files").keySet()) {
                    String leaf = name.substring(name.lastIndexOf('/') + 1);
                    byte[] bytes = source.content.computeIfAbsent(leaf, key -> {
                        byte[] data = new byte[131072]; new Random(key.hashCode()).nextBytes(data); return data;
                    });
                    spec.getJSONObject("files").put(name, SemanticModel.hex(MessageDigest.getInstance("SHA-256").digest(bytes)));
                    sizes.put(name, bytes.length);
                }
            }
        }
        return new JSONObject[] { pins, small };
    }
    static JSONObject stage(FamilyModels models, String stage) throws Exception { return models.state().getJSONObject("models").getJSONObject(stage); }
    static void done(FamilyModels models, String stage) throws Exception {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
        while (stage(models, stage).getBoolean("running") && System.nanoTime() < end) Thread.sleep(10);
        check(!stage(models, stage).getBoolean("running"), "download job completes: " + stage);
    }
    static void erase(Path dir) throws Exception {
        try (var paths = Files.walk(dir)) { for (Path p : paths.sorted(Comparator.reverseOrder()).toList()) Files.delete(p); }
    }
    /** Gestellte gemeinsame Ablage: ein Ordner auf der Platte, Prüfsumme jedes Mal frisch gerechnet. */
    static final class OrdnerAblage implements FamilyModels.Ablage {
        final Path wurzel; OrdnerAblage(Path w) { wurzel = w; }
        public long groesse(String pfad) throws Exception { Path f = wurzel.resolve(pfad); return Files.isRegularFile(f) ? Files.size(f) : -1; }
        public String sha256(String pfad) throws Exception { return SemanticModel.hex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(wurzel.resolve(pfad)))); }
        public InputStream oeffne(String pfad) throws Exception { return Files.newInputStream(wurzel.resolve(pfad)); }
    }
    static void legeInAblage(Path ablage, JSONObject pins, Source source, String stage) throws Exception {
        JSONObject m = pins.getJSONObject("models").getJSONObject(stage);
        for (String name : m.getJSONObject("files").keySet()) {
            Path f = ablage.resolve("Bedeutungsmodelle/" + m.getString("id") + "/" + name); Files.createDirectories(f.getParent());
            Files.write(f, source.content.get(name.substring(name.lastIndexOf('/') + 1)));
        }
    }
    static boolean modellGeladen(Source source) { return source.asked.stream().anyMatch(u -> u.contains("/models/") || u.contains("huggingface")); }
    static byte[] lies(InputStream in) throws Exception { try (in) { return in.readAllBytes(); } }

    /** Brief 02.12.2026: Lader findet das Modell in der Ablage, kein zweiter Download; falscher Fingerabdruck abgewiesen; Umzug. */
    static void ablageProben(JSONObject[] pins, Source source) throws Exception {
        Path root = Files.createTempDirectory("familienakte-ablage-probe-").toRealPath(), ablage = root.resolve("KI-Modelle");
        try {
            AppNetwork.apply(false); source.mode = "ok"; source.asked.clear();
            legeInAblage(ablage, pins[0], source, "gross");
            try (FamilyModels models = new FamilyModels(root.resolve("app").toFile(), pins[0], pins[1], source)) {
                check(stage(models, "gross").getString("ablage").equals("nein") && !stage(models, "gross").getBoolean("installed"), "ohne gewählte Ablage weiß der Lader nichts von ihr");
                models.setAblage(new OrdnerAblage(ablage));
                check(stage(models, "gross").getString("ablage").equals("ja"), "Groß liegt geprüft in der Ablage");
                models.install("gross"); done(models, "gross");
                check(!modellGeladen(source), "kein zweiter Download des Modells (nur die Bibliothek)");
                check(source.asked.stream().allMatch(u -> u.contains("transformers")), "geladen wurde nur die Bibliothek");
                check(stage(models, "gross").getBoolean("installed") && stage(models, "gross").getString("ort").equals("ablage"), "Karte erfährt: installiert, Ort Ablage");
                check(Arrays.equals(lies(models.oeffne("gross", "model/onnx/model_quantized.onnx")), source.content.get("model_quantized.onnx")), "Modelldatei kommt aus der Ablage");
                check(Arrays.equals(lies(models.oeffne("gross", "lib/transformers.min.js")), source.content.get("transformers.min.js")), "Bibliothek kommt aus dem gemeinsamen Bibliotheksordner");
                rejects(() -> models.oeffne("gross", "../../outside"), "kein beliebiger Pfad in die Ablage");
                rejects(() -> models.oeffne("mittel", "model/config.json"), "Mittel liegt nirgends: nicht lesbar");
                // Gegenprobe: ein Byte in der Ablage anders
                Path onnx = ablage.resolve("Bedeutungsmodelle/Xenova/multilingual-e5-large/onnx/model_quantized.onnx");
                byte[] b = Files.readAllBytes(onnx); b[3] ^= 1; Files.write(onnx, b);
                check(stage(models, "gross").getString("ablage").equals("falsch"), "falscher Fingerabdruck wird gemeldet");
                check(!stage(models, "gross").getBoolean("installed"), "falscher Fingerabdruck: nicht benutzt");
                rejects(() -> models.oeffne("gross", "model/onnx/model_quantized.onnx"), "falscher Fingerabdruck: Datei wird nicht ausgeliefert");
                check(Files.isRegularFile(onnx), "fremde Datei der Ablage wird nicht gelöscht");
                b[3] ^= 1; Files.write(onnx, b);
                // Umzug: Klein liegt im App-Speicher, die Seite kopiert die Modelldateien, nurAblage räumt erst nach dem Prüfen
                models.install("klein"); done(models, "klein");
                rejects(() -> models.nurAblage("klein"), "Umzug ohne vollständige Kopie in der Ablage abgewiesen");
                check(stage(models, "klein").getString("ort").equals("app"), "abgewiesener Umzug lässt den App-Speicher stehen");
                legeInAblage(ablage, pins[0], source, "klein"); source.asked.clear();
                models.nurAblage("klein");
                check(stage(models, "klein").getString("ort").equals("ablage") && stage(models, "klein").getBoolean("installed"), "nach dem Umzug: Ort Ablage, weiter nutzbar");
                check(!Files.exists(root.resolve("app").resolve("klein-" + pins[0].getJSONObject("models").getJSONObject("klein").getString("revision"))), "App-Speicher der Stufe geräumt");
                check(source.asked.isEmpty(), "Umzug lädt nichts");
            }
            // Neustart: dieselbe Ablage, frischer Lader
            try (FamilyModels models = new FamilyModels(root.resolve("app").toFile(), pins[0], pins[1], source)) {
                models.setAblage(new OrdnerAblage(ablage));
                check(stage(models, "gross").getBoolean("installed") && stage(models, "klein").getBoolean("installed"), "nach dem Neustart findet der Lader beide Stufen in der Ablage");
            }
        } finally { erase(root); }
    }

    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("familienakte-model-probe-").toRealPath();
        Source source = new Source(); JSONObject[] pins = fixture(source);
        try {
            AppNetwork.apply(true);
            try (FamilyModels models = new FamilyModels(root.toFile(), pins[0], pins[1], source)) {
                check(source.ranges.isEmpty(), "status and construction cause no download");
                rejects(() -> models.install("klein"), "existing offline switch blocks native download");
                AppNetwork.apply(false); source.mode = "interrupt";
                models.install("klein"); done(models, "klein");
                check(!stage(models, "klein").getBoolean("installed"), "partial download never becomes installed");
                check(stage(models, "klein").getLong("present") == 65536, "interrupted bytes remain for restart");
            }
            source.mode = "ok";
            try (FamilyModels models = new FamilyModels(root.toFile(), pins[0], pins[1], source)) {
                models.install("klein"); done(models, "klein");
                check(source.ranges.contains("bytes=65536-"), "restart requests the stored range");
                check(stage(models, "klein").getBoolean("installed"), "all fixed files accepted after complete install");
                File asset = models.asset("klein", "model/config.json");
                check(stage(models, "klein").getString("ort").equals("app"), "ohne Ablage: Ort App-Speicher wie bisher");
                check(Arrays.equals(Files.readAllBytes(asset.toPath()), source.content.get("config.json")), "local route reopens exact checked model bytes");
                rejects(() -> models.asset("klein", "../../outside"), "no arbitrary path through model asset boundary");
                // CI-Fund 25.12.2026 (Windows): der Stand hieß schon „abgelegt“, während die Dateien noch gegengeprüft wurden und gesperrt waren.
                JSONObject waehrend = models.install("klein").getJSONObject("models").getJSONObject("klein");
                check(waehrend.getBoolean("running") && !waehrend.getBoolean("installed"), "not reported as installed while the final check still locks the files");
                done(models, "klein"); check(stage(models, "klein").getBoolean("installed") && models.asset("klein", "model/config.json").isFile(), "installed after the final check, files readable");
                byte[] corrupt = Files.readAllBytes(asset.toPath()); corrupt[0] ^= 1; Files.write(asset.toPath(), corrupt);
                rejects(() -> models.asset("klein", "model/config.json"), "same-size corruption rejected despite original checksum stamp");
                check(!stage(models, "klein").getBoolean("installed"), "corrupt model loses installed marker");
                models.install("klein"); done(models, "klein");
                check(Arrays.equals(Files.readAllBytes(models.asset("klein", "model/config.json").toPath()), source.content.get("config.json")), "explicit retry repairs changed bytes from fixed sources");
                source.mode = "block"; source.started = new CountDownLatch(1);
                models.install("mittel"); check(source.started.await(3, TimeUnit.SECONDS), "new model starts separate native download");
                rejects(() -> models.remove("klein"), "active job prevents removal race");
                check(models.asset("klein", "model/config.json").isFile(), "previous model remains usable during model change");
                AppNetwork.apply(true); done(models, "mittel");
                check(!stage(models, "mittel").getBoolean("installed"), "offline toggle disconnects in-flight download");
                check(stage(models, "klein").getBoolean("installed"), "offline interruption preserves previous complete model");
                AppNetwork.apply(false); source.mode = "block"; source.started = new CountDownLatch(1);
                models.install("gross"); check(source.started.await(3, TimeUnit.SECONDS), "explicit download can start after re-enabling internet");
                models.cancel("gross"); source.mode = "ok"; done(models, "gross");
                check(!stage(models, "gross").getBoolean("installed"), "cancel never installs partial model");
                models.remove("klein"); check(!stage(models, "klein").getBoolean("installed"), "explicit removal clears only requested model");
                check(stage(models, "mittel").getInt("dim") == 768, "other model identity remains intact");
            }
            ablageProben(pins, source);
        } finally { AppNetwork.apply(true); erase(root); }
        System.out.println(checks + " model adapter checks passed (invented HTTP and files)");
    }
}
