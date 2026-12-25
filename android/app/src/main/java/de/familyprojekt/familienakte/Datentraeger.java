package de.familyprojekt.familienakte;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.storage.StorageManager;
import android.os.storage.StorageVolume;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/** 2.28.144: Namen der Datenträger, wie Android sie nennt („SD-Karte“, „Extreme SSD“), je Kennung (klein geschrieben, z. B. „3039-3234“).
 *  Einmal gesehene Namen bleiben gemerkt: eine ausgesteckte Platte heißt weiter so. Es wird nichts geöffnet und nichts gelesen. */
final class Datentraeger {
    private Datentraeger() { }
    static Map<String, String> namen(Context c) {
        SharedPreferences p = c.getSharedPreferences("familienakte-datentraeger", Context.MODE_PRIVATE);
        Map<String, String> gemerkt = new TreeMap<>(), da = new TreeMap<>();
        for (Map.Entry<String, ?> e : p.getAll().entrySet()) if (e.getValue() instanceof String) gemerkt.put(e.getKey(), (String) e.getValue());
        try {
            StorageManager s = (StorageManager) c.getSystemService(Context.STORAGE_SERVICE);
            SharedPreferences.Editor neu = p.edit();
            for (StorageVolume v : s.getStorageVolumes()) {
                String id = v.getUuid(), name = v.getDescription(c);
                if (v.isPrimary() || id == null || name == null || name.trim().isEmpty()) continue;
                da.put(id.toLowerCase(Locale.ROOT), name.trim()); neu.putString(id.toLowerCase(Locale.ROOT), name.trim());
            }
            neu.apply();
        } catch (RuntimeException nichtLesbar) { /* dann gelten die gemerkten Namen */ }
        return eindeutig(da, gemerkt);
    }
    /** Eingesteckte heißen schlicht nach ihrem Namen; tragen zwei eingesteckte denselben, kommt die Kennung dazu. Eine nur gemerkte Karte,
     *  die so heißt wie eine andere, bekommt ihre Kennung – sie darf der eingesteckten nicht den Namen nehmen. */
    static Map<String, String> eindeutig(Map<String, String> da, Map<String, String> gemerkt) {
        Map<String, String> aus = new TreeMap<>();
        for (Map.Entry<String, String> e : gemerkt.entrySet()) if (!da.containsKey(e.getKey())) aus.put(e.getKey(), mitKennung(e, zahl(da, e.getValue()) + zahl(gemerkt, e.getValue()) > 1));
        for (Map.Entry<String, String> e : da.entrySet()) aus.put(e.getKey(), mitKennung(e, zahl(da, e.getValue()) > 1));
        return aus;
    }
    private static int zahl(Map<String, String> m, String name) { int n = 0; for (String x : m.values()) if (x.equalsIgnoreCase(name)) n++; return n; }
    private static String mitKennung(Map.Entry<String, String> e, boolean noetig) { return noetig ? e.getValue() + " (" + e.getKey().toUpperCase(Locale.ROOT) + ")" : e.getValue(); }
}
