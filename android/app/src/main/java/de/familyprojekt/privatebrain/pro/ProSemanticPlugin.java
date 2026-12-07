package de.familyprojekt.privatebrain.pro;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Switch for the meaning model (Klaus 2026-10-21). Loads the files natively (SemanticModel),
 * reports progress, removes them on request and remembers when the view died while the model
 * was starting, so the next start does not load it again by itself.
 */
@CapacitorPlugin(name = "ProSemantic")
public class ProSemanticPlugin extends Plugin {
    static final String PINS = "public/semantic-model.json";
    private static SemanticModel shared;
    // Shared across activity restarts: a download keeps running when the view is recreated.
    private static final ExecutorService worker = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean running = new AtomicBoolean();

    static synchronized SemanticModel model(Context context) {
        if (shared == null) {
            try {
                shared = new SemanticModel(new File(context.getFilesDir(), "semantic"), entries(context),
                    url -> (HttpURLConnection) url.openConnection());
            } catch (Exception error) {
                shared = new SemanticModel(new File(context.getFilesDir(), "semantic"), new ArrayList<>(), url -> (HttpURLConnection) url.openConnection());
            }
        }
        return shared;
    }

    static List<SemanticModel.Entry> entries(Context context) throws Exception {
        String text;
        try (InputStream in = context.getAssets().open(PINS)) {
            java.io.ByteArrayOutputStream all = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0; ) all.write(b, 0, n);
            text = all.toString(StandardCharsets.UTF_8.name());
        }
        return entries(text);
    }

    /** Parses a pin file (semantic-model.json or caption-model.json): library and model files with their sources. */
    static List<SemanticModel.Entry> entries(String text) throws Exception {
        JSONObject pins = new JSONObject(text), lib = pins.getJSONObject("library"), mod = pins.getJSONObject("model");
        JSONObject sizes = pins.optJSONObject("sizes"), download = pins.getJSONObject("download");
        List<SemanticModel.Entry> list = new ArrayList<>();
        add(list, "lib/", lib.getJSONObject("files"), sizes, download.getJSONArray("library"), lib.getString("version"), "", "");
        add(list, "model/", mod.getJSONObject("files"), sizes, download.getJSONArray("model"), "", mod.getString("id"), mod.getString("revision"));
        return list;
    }

    /**
     * The second meaning model (Pro-Umbau 5, Klaus 2026-10-28: only for the search inside the app; Mycel stays on
     * Modul 03). Parses tools/native/meaning-models.json for one stage ("mittel" = e5-base, "gross" = e5-large):
     * the library and that stage's model files, each with its fingerprint, size and sources. "klein" is Modul 03's
     * own model and is not loaded a second time; any other stage gives an empty list (nothing is loaded).
     */
    static List<SemanticModel.Entry> meaningEntries(String text, String stage) throws Exception {
        List<SemanticModel.Entry> list = new ArrayList<>();
        if (!"mittel".equals(stage) && !"gross".equals(stage)) return list;
        JSONObject pins = new JSONObject(text), lib = pins.getJSONObject("library"), download = pins.getJSONObject("download");
        JSONObject mod = pins.getJSONObject("models").optJSONObject(stage);
        if (mod == null) return list;
        JSONObject sizes = new JSONObject();
        JSONObject libSizes = lib.optJSONObject("sizes"), modSizes = mod.optJSONObject("sizes");
        if (libSizes != null) for (Iterator<String> it = libSizes.keys(); it.hasNext(); ) { String k = it.next(); sizes.put("lib/" + k, libSizes.getLong(k)); }
        if (modSizes != null) for (Iterator<String> it = modSizes.keys(); it.hasNext(); ) { String k = it.next(); sizes.put("model/" + k, modSizes.getLong(k)); }
        add(list, "lib/", lib.getJSONObject("files"), sizes, download.getJSONArray("library"), lib.getString("version"), "", "");
        if (list.isEmpty()) return list;
        List<SemanticModel.Entry> model = new ArrayList<>();
        add(model, "model/", mod.getJSONObject("files"), sizes, download.getJSONArray("model"), "", mod.getString("id"), mod.getString("revision"));
        if (model.isEmpty()) { list.clear(); return list; }
        list.addAll(model);
        return list;
    }

    private static void add(List<SemanticModel.Entry> list, String prefix, JSONObject files, JSONObject sizes, JSONArray templates,
                            String version, String id, String revision) throws Exception {
        for (Iterator<String> it = files.keys(); it.hasNext(); ) {
            String name = it.next();
            List<String> urls = new ArrayList<>();
            for (int i = 0; i < templates.length(); i++)
                urls.add(templates.getString(i).replace("{version}", version).replace("{id}", id).replace("{revision}", revision).replace("{file}", name));
            long size = sizes == null ? 0 : sizes.optLong(prefix + name, 0);
            if (files.getString(name).isEmpty()) { list.clear(); return; }   // a file without fingerprint: nothing is loaded at all
            list.add(new SemanticModel.Entry(prefix + name, files.getString(name), size, urls));
        }
    }

    private static SharedPreferences prefs(Context context) { return context.getSharedPreferences("semantic", Context.MODE_PRIVATE); }

    /** Called by MainActivity when the WebView's renderer ended. */
    static void rendererGone(Context context, boolean didCrash, int priority) {
        SharedPreferences p = prefs(context);
        SharedPreferences.Editor e = p.edit()
            .putString("lastGone", (didCrash ? "crash" : "killed") + " priority=" + priority + " at=" + System.currentTimeMillis());
        if (p.getBoolean("loading", false)) e.putBoolean("loading", false).putInt("crashes", p.getInt("crashes", 0) + 1);
        e.commit();
    }

    private JSObject state() {
        SemanticModel m = model(getContext());
        SharedPreferences p = prefs(getContext());
        return new JSObject()
            .put("installed", m.installed() || ModellAblageZugang.bedeutungDa(getContext()))
            .put("ablage", !m.installed() && ModellAblageZugang.bedeutungDa(getContext()))
            .put("running", running.get())
            .put("present", m.present())
            .put("total", m.total())
            .put("files", m.entries().size())
            .put("crashes", p.getInt("crashes", 0))
            .put("lastGone", p.getString("lastGone", ""));
    }

    /** Gibt es die Bibliothek (transformers.js 2.17.2) schon in einem Modellordner der App? Dieselben Fingerabdrücke in allen Pins. */
    static boolean bibliothekDa(Context c) {
        return model(c).installed() || ProMeaningPlugin.lib(c).installed() || ProMeaningPlugin.model(c, "mittel").installed() || ProMeaningPlugin.model(c, "gross").installed();
    }

    @PluginMethod public void getState(PluginCall call) { call.resolve(state()); }

    @PluginMethod public void install(PluginCall call) {
        if (!running.compareAndSet(false, true)) { call.reject("Already loading", "BUSY"); return; }
        SemanticModel m = model(getContext());
        worker.execute(() -> {
            // Gemeinsame Ablage (Nachtsitzung 01.12.2026): erst dort nachsehen; liegt das Modell geprüft im Ordner, wird nichts geladen.
            // Brief 02.12.2026: Modul 03 braucht dazu die Bibliothek (transformers.js); fehlt sie überall, wird nur sie geladen (rund 20 MB).
            SemanticModel job = m;
            if (!m.installed() && ModellAblageZugang.bedeutungDa(getContext())) {
                if (bibliothekDa(getContext())) { running.set(false); call.resolve(state()); return; }
                job = ProMeaningPlugin.lib(getContext());
            }
            SemanticModel laden = job;
            long[] last = {0};
            try {
                laden.install((done, total, file, source) -> {
                    long now = System.currentTimeMillis();
                    if (now - last[0] < 250 && done < total) return;
                    last[0] = now;
                    notifyListeners("progress", new JSObject().put("done", done).put("total", total).put("file", file).put("source", source));
                });
                running.set(false);
                prefs(getContext()).edit().putInt("crashes", 0).commit();
                call.resolve(state());
            } catch (SemanticModel.Failure f) {
                running.set(false); call.reject(f.getMessage(), f.code);
            } catch (Exception error) {
                running.set(false); call.reject("Model download failed", "DOWNLOAD");
            }
        });
    }

    @PluginMethod public void cancel(PluginCall call) { model(getContext()).cancel(); call.resolve(state()); }

    @PluginMethod public void remove(PluginCall call) {
        model(getContext()).cancel();
        worker.execute(() -> {
            try {
                // Liegt das Modell geprüft in der Ablage (Umzug), bleibt die Bibliothek für Modul 03 erhalten (geprüft kopiert, kein Download).
                SemanticModel m = model(getContext());
                if (m.installed() && ModellAblageZugang.bedeutungDa(getContext())) GeteilteStufe.libUebernehmen(m, ProMeaningPlugin.lib(getContext()));
                m.remove();
                prefs(getContext()).edit().clear().commit();
                call.resolve(state());
            } catch (Exception error) { call.reject("Model could not be removed", "REMOVE_FAILED"); }
        });
    }

    /** The page is about to start the model; a renderer end until markLoaded counts as a crash. */
    @PluginMethod public void markLoading(PluginCall call) { prefs(getContext()).edit().putBoolean("loading", true).commit(); call.resolve(state()); }

    @PluginMethod public void markLoaded(PluginCall call) { prefs(getContext()).edit().putBoolean("loading", false).putInt("crashes", 0).commit(); call.resolve(state()); }

    /** Klaus tapped "try again" after a crash. */
    @PluginMethod public void clearCrash(PluginCall call) { prefs(getContext()).edit().putInt("crashes", 0).commit(); call.resolve(state()); }
}
