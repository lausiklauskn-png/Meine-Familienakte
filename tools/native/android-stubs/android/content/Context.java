package android.content;

/** Nur für die reine Java-Probe tools/native/test-models.mjs: so viel Android, wie AppNetwork aus Private Brain Pro braucht. */
public class Context {
    public static final int MODE_PRIVATE = 0;
    private final java.util.Map<String, Boolean> werte = new java.util.HashMap<>();
    public SharedPreferences getSharedPreferences(String name, int mode) {
        return new SharedPreferences() {
            public boolean getBoolean(String key, boolean vorgabe) { return werte.getOrDefault(name + "/" + key, vorgabe); }
            public Editor edit() {
                return new Editor() {
                    public Editor putBoolean(String key, boolean value) { werte.put(name + "/" + key, value); return this; }
                    public boolean commit() { return true; }
                };
            }
        };
    }
}
