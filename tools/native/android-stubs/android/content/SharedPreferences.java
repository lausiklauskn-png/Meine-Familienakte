package android.content;

/** Nur für die reine Java-Probe (siehe Context). */
public interface SharedPreferences {
    boolean getBoolean(String key, boolean vorgabe);
    Editor edit();
    interface Editor { Editor putBoolean(String key, boolean value); boolean commit(); }
}
