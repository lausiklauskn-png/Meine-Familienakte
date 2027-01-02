package de.familyprojekt.familienakte;

import android.content.res.Configuration;

/**
 * 2.28.169: Läuft die App gerade am Monitor mit Taskleiste (Samsung DeX, Gerät im Dock)? Samsung sagt es in zwei eigenen Feldern der Configuration
 * (`semDesktopModeEnabled` gleich `SEM_DESKTOP_MODE_ENABLED`), Android selbst mit dem Modus „Schreibtisch“. Andere Geräte kennen die Felder nicht: dann zählt nur Androids Angabe.
 */
final class Schreibtisch {
    private Schreibtisch() {}

    static boolean an(Configuration c) { return an(c.uiMode, feld(c, "semDesktopModeEnabled"), feld(c, "SEM_DESKTOP_MODE_ENABLED")); }

    /** Rechnung ohne Gerät (JUnit). `sem`/`semAn`: null = kein Samsung-Feld. */
    static boolean an(int uiMode, Integer sem, Integer semAn) {
        return (sem != null && sem.equals(semAn)) || (uiMode & Configuration.UI_MODE_TYPE_MASK) == Configuration.UI_MODE_TYPE_DESK;
    }

    private static Integer feld(Configuration c, String name) {
        try { return c.getClass().getField(name).getInt(c); } catch (ReflectiveOperationException | RuntimeException e) { return null; }
    }
}
