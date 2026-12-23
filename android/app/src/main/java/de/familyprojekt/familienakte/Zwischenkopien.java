package de.familyprojekt.familienakte;

import java.io.File;
import java.util.regex.Pattern;

/**
 * Zwischenkopien lesbarer Unterlagen aufräumen (HS5 23.12.2026, Fund Workflow PDF Pro). Beim Teilen, Öffnen mit einer anderen App, Drucken und für Mail-Anlagen
 * liegt kurz eine unverschlüsselte Kopie im Zwischenspeicher der App, ein Kamerabild in ihrem Bilderordner. Geräumt wird beim Start, was älter als ein Tag ist –
 * auch nach einem Absturz. Jünger bleibt: die andere App liest vielleicht noch. Nur diese Ordner, nie Verweise, nie etwas daneben.
 * Reines Java: der Windows-Kern übersetzt dieselbe Datei mit (windows/tools/build-pro-tresor.mjs).
 */
final class Zwischenkopien {
    private Zwischenkopien() {}
    static final long TAG = 24L * 3600_000L;
    /** Unterordner des Zwischenspeichers, in denen nur solche Kopien liegen. */
    static final String[] ORDNER = { "geteilt-ausgang", "geteilt-eingang", "druck", "exports", "workflow-exports", "vault-download" };
    static final Pattern ALLES = Pattern.compile("(?s).*"), KAMERA = Pattern.compile("JPEG_\\d{8}_\\d{6}_.*\\.jpg"), WINDOWS_AUSGABE = Pattern.compile("familienakte-ausgabe-.*\\.teil");

    static int zwischenspeicher(File cache, long jetzt) {
        int n = 0;
        if (cache != null) for (String o : ORDNER) { File d = new File(cache, o); if (!verweis(d)) n += raeumen(d, ALLES, true, jetzt); }
        return n;
    }
    /** Alte Dateien mit passendem Namen in diesem Ordner entfernen (auf Wunsch samt Unterordnern); liefert, wie viele. */
    static int raeumen(File ordner, Pattern name, boolean tief, long jetzt) {
        int n = 0;
        File[] alle = ordner == null ? null : ordner.listFiles();
        if (alle == null) return 0;
        for (File f : alle) {
            if (verweis(f)) continue;
            boolean alt = alt(f, jetzt);   // vor dem Leeren gemessen: das Löschen darin macht den Ordner wieder jung
            if (f.isDirectory()) { if (tief) { n += raeumen(f, name, true, jetzt); if (alt) f.delete(); } }   // ein nicht leerer Ordner bleibt
            else if (alt && name.matcher(f.getName()).matches() && f.delete()) n++;
        }
        return n;
    }
    /** Älter als ein Tag – oder deutlich in der Zukunft (verstellte Uhr), sonst bliebe die Kopie für immer. */
    private static boolean alt(File f, long jetzt) { long t = f.lastModified(); return t < jetzt - TAG || t > jetzt + TAG; }
    private static boolean verweis(File f) {
        try { File p = f.getParentFile(), echt = p == null ? f : new File(p.getCanonicalFile(), f.getName()); return !echt.getCanonicalFile().equals(echt.getAbsoluteFile()); }
        catch (java.io.IOException fehler) { return true; }
    }
}
