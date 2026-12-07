package de.familyprojekt.privatebrain.pro;

import android.content.Context;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/** Orte, deren Android-Freigabe eine andere App in derselben App-Hülle braucht (Arbeitstisch, Klaus 04.12.2026, Bedarf der
    Privaten Akte „nach 0.9.35“ Punkt 4). Private Akte und Familienakte erben MainActivity und laufen unter derselben App-Kennung:
    eine Freigabe, die Private Brain zurückgibt, ist auch für die Akte weg. Die Akte meldet ihre Orte deshalb hier – beim Öffnen
    des Rahmens per {@code akte-hallo} (→ ProVault.orteMelden) oder nativ über {@link #melden}. Bekannte Orte der Privaten Akte
    (PaTresorPlugin) stehen fest dabei, auch wenn sie sich nie gemeldet hat. Die reinen Teile ({@link #zusammen}, {@link #enthalten})
    laufen ohne Android und werden in der JVM geprüft. */
public final class FremdeOrte {
    static final String PREFS = "pb_fremde_orte";
    /** Fest bekannte Orte anderer Teile der Hülle: {Einstellungsdatei, Schlüssel}. */
    static final String[][] BEKANNT = {{"private-akte-pro-tresor", "uri"}};
    static final int HOECHSTENS = 20;
    private FremdeOrte() { }

    /** Gemeldete Orte als eine Zeile je Ort: nur content://-Adressen, ohne Zeilenumbruch, höchstens 20, ohne Doppelte. */
    static String zusammen(Collection<String> orte) {
        List<String> gut = new ArrayList<>();
        if (orte != null) for (String o : orte) {
            if (o == null || !o.startsWith("content://") || o.length() > 2000 || o.indexOf('\n') >= 0 || o.indexOf('\r') >= 0 || gut.contains(o)) continue;
            gut.add(o); if (gut.size() >= HOECHSTENS) break;
        }
        return String.join("\n", gut);
    }
    /** Steht der Ort in einer der gemeldeten Listen? */
    static boolean enthalten(Map<String, ?> gemeldet, String uri) {
        if (gemeldet == null || uri == null || uri.isEmpty()) return false;
        for (Object v : gemeldet.values()) if (v instanceof String) for (String z : ((String) v).split("\n")) if (uri.equals(z)) return true;
        return false;
    }
    /** App-Name als Schlüssel: nur Kleinbuchstaben, Ziffern, Bindestrich. */
    static String schluessel(String app) {
        String s = app == null ? "" : app.toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9-]", "");
        return s.isEmpty() || s.length() > 40 ? null : s;
    }

    /** Eine andere App der Hülle meldet ihre Orte (ersetzt ihre frühere Meldung; leere Liste = keine mehr). */
    public static boolean melden(Context context, String app, Collection<String> orte) {
        String k = schluessel(app); if (k == null) return false;
        String z = zusammen(orte);
        return z.isEmpty() ? context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(k).commit()
            : context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(k, z).commit();
    }
    /** Braucht ein anderer Teil der Hülle diesen Ort? */
    public static boolean inGebrauch(Context context, String uri) {
        if (uri == null || uri.isEmpty()) return false;
        for (String[] o : BEKANNT) if (uri.equals(context.getSharedPreferences(o[0], Context.MODE_PRIVATE).getString(o[1], ""))) return true;
        return enthalten(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getAll(), uri);
    }
}
