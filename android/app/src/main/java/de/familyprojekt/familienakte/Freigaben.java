package de.familyprojekt.familienakte;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

/** Ein Arbeitsplatz (Klaus 03.12.2026, Befund Private Brain Pro 1.0.67): eine Android-Ordnerfreigabe wird nur zurückgegeben,
 *  wenn kein anderer Teil der App denselben Ordner benutzt. Eine Freigabe gilt je Baum-Uri für die ganze App – gibt der
 *  Pro-Tresor sie zurück, verliert auch die Modellablage oder das Backup am selben Ordner den Zugriff.
 *  Gezählt werden: Pro-Tresor (familienakte-pro-tresor/uri, u_uri), Modellablage (modellablage/baum) und jeder dauerhaft gemerkte
 *  Ordner der Seite (Backup, zweiter Ort, gemeinsame Festplatte, Eingangsordner, Cloud-Ordner; FamilienakteOrdnerPlugin). */
public final class Freigaben {
    static final String ORDNER = "familienakte-ordner-freigaben";
    public static final String TRESOR = "tresor", MODELLABLAGE = "modellablage";
    private Freigaben() { }

    /** Reine Regel (ohne Android, für JUnit): ist `uri` unter den genutzten Orten? Leer/null gilt nie als genutzt. */
    public static boolean inGebrauch(String uri, Collection<String> genutzt) {
        if (uri == null || uri.isEmpty() || genutzt == null) return false;
        for (String g : genutzt) if (g != null && !g.isEmpty() && g.equals(uri)) return true;
        return false;
    }

    /** Alle Orte, die die App gerade benutzt; `ausser` (TRESOR, MODELLABLAGE oder null) lässt den fragenden Teil selbst weg. */
    static Set<String> genutzt(Context c, String ausser) {
        Set<String> s = new HashSet<>();
        if (!TRESOR.equals(ausser)) s.add(c.getSharedPreferences("familienakte-pro-tresor", 0).getString("uri", ""));
        if (!TRESOR.equals(ausser)) s.add(c.getSharedPreferences("familienakte-pro-tresor", 0).getString("u_uri", "")); // 2.28.144: gemeinsamer Tresor nur für Übergaben
        if (!MODELLABLAGE.equals(ausser)) s.add(c.getSharedPreferences("modellablage", 0).getString("baum", ""));
        s.addAll(c.getSharedPreferences(ORDNER, 0).getStringSet("orte", new HashSet<>()));
        s.remove("");
        return s;
    }
    public static boolean inGebrauch(Context c, String uri, String ausser) { return inGebrauch(uri, genutzt(c, ausser)); }

    /** Ein von der Seite dauerhaft gemerkter Ordner (ordnerMerken/ordnerOeffnen). Wird nie von selbst zurückgegeben. */
    static void merken(Context c, String uri) {
        if (uri == null || uri.isEmpty()) return;
        SharedPreferences p = c.getSharedPreferences(ORDNER, 0);
        Set<String> orte = new HashSet<>(p.getStringSet("orte", new HashSet<>()));
        if (orte.add(uri)) p.edit().putStringSet("orte", orte).apply();
    }

    /** Gibt die Freigabe nur zurück, wenn sie nirgends sonst gebraucht wird. true = zurückgegeben. */
    static boolean freigebenWennFrei(Context c, String uri, String ausser) {
        if (uri == null || uri.isEmpty() || inGebrauch(c, uri, ausser)) return false;
        try {
            c.getContentResolver().releasePersistableUriPermission(Uri.parse(uri), Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            return true;
        } catch (SecurityException keine) { return false; }
    }

    /** War dieser Ort schon vor der neuen Wahl dauerhaft freigegeben? Dann gehört die Freigabe einem anderen Teil (auch einem,
     *  den die Seite vor dieser Fassung gemerkt hat) und wird bei einem Abbruch nicht zurückgegeben. */
    static boolean schonFreigegeben(Context c, Uri baum) {
        if (baum == null) return false;
        for (android.content.UriPermission p : c.getContentResolver().getPersistedUriPermissions())
            if (p.getUri().equals(baum) && p.isReadPermission() && p.isWritePermission()) return true;
        return false;
    }
}
