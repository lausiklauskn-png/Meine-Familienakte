package de.familyprojekt.privatebrain.pro;

import android.content.Context;
import android.webkit.WebResourceResponse;
import java.lang.reflect.Method;

/**
 * Zugang zur gemeinsamen Ablage der Modelle (de.familyprojekt.modellablage.ModellAblagePlugin, Nachtsitzung 01.12.2026) ohne festen
 * Bezug: Familienakte und Private Akte erben MainActivity und übernehmen das Paket privatebrain/pro, aber nicht die Ablage (die braucht
 * androidx.webkit). Fehlt die Klasse, ist die Ablage einfach aus – nichts bricht.
 */
final class ModellAblageZugang {
    static final String KLASSE = "de.familyprojekt.modellablage.ModellAblagePlugin";
    static final String PFAD = "/_modellablage/";
    private static final Class<?> K = finde();
    private static Class<?> finde() { try { return Class.forName(KLASSE); } catch (Throwable e) { return null; } }
    private ModellAblageZugang() {}

    @SuppressWarnings("unchecked")
    static Class<? extends com.getcapacitor.Plugin> plugin() {
        return K != null && com.getcapacitor.Plugin.class.isAssignableFrom(K) ? (Class<? extends com.getcapacitor.Plugin>) K : null;
    }
    private static Object rufe(String name, Class<?>[] typen, Object... werte) {
        if (K == null) return null;
        try { Method m = K.getMethod(name, typen); return m.invoke(null, werte); } catch (Throwable e) { return null; }
    }
    /** Antwort für https://localhost/_modellablage/… oder null (dann normal weiter). */
    static WebResourceResponse antwort(Context c, android.net.Uri url) {
        String p = url.getPath();
        if (K == null || !"localhost".equals(url.getHost()) || p == null || !p.startsWith(PFAD)) return null;
        return (WebResourceResponse) rufe("liefere", new Class<?>[] { Context.class, String.class }, c, p.substring(PFAD.length()));
    }
    static boolean isolation(Context c) { return Boolean.TRUE.equals(rufe("isolation", new Class<?>[] { Context.class }, c)); }
    static boolean bedeutungDa(Context c) { return Boolean.TRUE.equals(rufe("bedeutungDa", new Class<?>[] { Context.class }, c)); }
    /** Lesezugang für Mittel/Groß der Bedeutungssuche (GeteilteStufe, Brief 02.12.2026); null ohne Plugin. */
    static GeteilteStufe.Quelle quelle(Context c) {
        if (K == null) return null;
        return new GeteilteStufe.Quelle() {
            public long groesse(String pfad) { Object r = rufe("groesse", new Class<?>[] { Context.class, String.class }, c, pfad); return r instanceof Long ? (Long) r : -1; }
            public String sha256(String pfad) { Object r = rufe("sha256", new Class<?>[] { Context.class, String.class }, c, pfad); return r instanceof String ? (String) r : ""; }
            public java.io.InputStream oeffne(String pfad) throws java.io.IOException {
                Object r = rufe("oeffne", new Class<?>[] { Context.class, String.class }, c, pfad);
                if (!(r instanceof java.io.InputStream)) throw new java.io.FileNotFoundException(pfad);
                return (java.io.InputStream) r;
            }
        };
    }
    /** Datei des Bedeutungsmodells aus dem Ordner, wenn die App selbst keins geladen hat. */
    static WebResourceResponse bedeutung(Context c, String rest) {
        return (WebResourceResponse) rufe("bedeutung", new Class<?>[] { Context.class, String.class }, c, rest);
    }
}
