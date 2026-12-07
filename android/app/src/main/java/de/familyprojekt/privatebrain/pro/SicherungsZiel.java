package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.Ablage;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Backup an einen gewählten Ordner (Klaus 03.12.2026, „genauso wie Familienakte“). Reines Java gegen {@link Ablage}:
 * Android reicht eine {@code SafAblage} (dauerhaft freigegebener Ordner, auch USB), Windows eine {@code DateiAblage}.
 * Verschlüsselt wird auf der Seite (assets/sicherungskern/, byte-gleich aus der Familienakte); hier liegen nur Geheimtexte an.
 *
 * Grenzen mit Absicht: geschrieben wird nur in Ordner mit dem Namen dieser App und nur die Dateinamen der Sicherung;
 * gelöscht wird nur ein ganzer Sicherungsordner, der eine Kennungsdatei mit der Kennung dieser Einrichtung trägt.
 */
final class SicherungsZiel {
    static final Pattern ORDNER = Pattern.compile("^PrivateBrainPro_Vollsicherung_[0-9TZ_-]{10,40}(_verschluesselt)?(_[0-9]{1,3})?$");
    static final Pattern DATEI = Pattern.compile("^([0-9]{5}\\.fav|Vollsicherung_Verschluesselt\\.json|Zweiter_Ort\\.json)$");
    static final String MARKE = "Zweiter_Ort.json", MARKE_FORMAT = "familienakte-zweiter-ort";
    static final int STUECK = 4 * 1024 * 1024 + 64, KLEIN = 64 * 1024;

    private static final class Offen { final OutputStream aus; final String pfad; long geschrieben; Offen(OutputStream a, String p) { aus = a; pfad = p; } }
    private final Map<String, Offen> offen = new ConcurrentHashMap<>();

    static String pfad(String pfad, boolean ordnerNoetig) throws IOException {
        String p = pfad == null ? "" : pfad.trim();
        String[] teile = p.split("/", -1);
        if (teile.length == 2 && ORDNER.matcher(teile[0]).matches() && DATEI.matcher(teile[1]).matches()) return p;
        if (!ordnerNoetig && teile.length == 1 && DATEI.matcher(teile[0]).matches()) return p;
        throw new IOException("SICHERUNG_PFAD");
    }

    /** Oberste Ebene: Sicherungsordner dieser App, je mit Kennungsdatei (falls vorhanden) und Kopf-Größe. */
    JSONArray liste(Ablage a) throws Exception {
        JSONArray out = new JSONArray();
        for (String name : a.liste("")) {
            if (!ORDNER.matcher(name).matches() || !a.istOrdner(name)) continue;
            JSONObject e = new JSONObject().put("name", name);
            String marke = name + "/" + MARKE;
            if (a.gibtEs(marke)) e.put("marke", new String(a.lesen(marke, KLEIN), StandardCharsets.UTF_8));
            e.put("vollstaendig", a.gibtEs(name + "/Vollsicherung_Verschluesselt.json"));
            out.put(e);
        }
        return out;
    }

    /** Nur in einem gewählten Sicherungsordner (Einlesen): welche Dateien liegen da. */
    JSONArray dateien(Ablage a) throws Exception {
        JSONArray out = new JSONArray();
        for (String name : a.liste("")) if (DATEI.matcher(name).matches()) out.put(new JSONObject().put("name", name).put("groesse", a.groesse(name)));
        return out;
    }

    void ordner(Ablage a, String name) throws IOException {
        if (name == null || !ORDNER.matcher(name).matches()) throw new IOException("SICHERUNG_PFAD");
        if (a.gibtEs(name)) throw new IOException("SICHERUNG_DA");
        a.ordner(name);
    }

    String beginn(Ablage a, String p) throws IOException {
        String sicher = pfad(p, true);
        OutputStream aus = a.neu(sicher);
        String ticket = UUID.randomUUID().toString();
        offen.put(ticket, new Offen(aus, sicher));
        return ticket;
    }
    void teil(String ticket, byte[] daten) throws IOException {
        Offen o = offen.get(ticket); if (o == null) throw new IOException("SICHERUNG_TICKET");
        try { o.aus.write(daten); o.geschrieben += daten.length; } catch (IOException e) { abbruch(ticket); throw e; }
    }
    long ende(String ticket) throws IOException {
        Offen o = offen.remove(ticket); if (o == null) throw new IOException("SICHERUNG_TICKET");
        o.aus.flush(); o.aus.close(); return o.geschrieben;
    }
    void abbruch(String ticket) { Offen o = offen.remove(ticket); if (o != null) try { o.aus.close(); } catch (IOException ignored) { } }

    byte[] lesen(Ablage a, String p, long offset, int laenge, boolean ordnerNoetig) throws IOException {
        String sicher = pfad(p, ordnerNoetig);
        if (offset < 0 || laenge <= 0 || laenge > STUECK) throw new IOException("SICHERUNG_PFAD");
        Ablage.Kanal k = a.kanal(sicher);
        try {
            long rest = k.kanal.size() - offset; if (rest < 0) throw new IOException("SICHERUNG_PFAD");
            ByteBuffer puffer = ByteBuffer.allocate((int) Math.min(laenge, rest));
            k.kanal.position(offset);
            while (puffer.hasRemaining() && k.kanal.read(puffer) >= 0) { }
            byte[] out = new byte[puffer.position()]; puffer.flip(); puffer.get(out); return out;
        } finally { k.kanal.close(); k.besitzer.close(); }
    }
    long groesse(Ablage a, String p, boolean ordnerNoetig) throws IOException { return a.groesse(pfad(p, ordnerNoetig)); }

    /** Entfernt einen eigenen alten Sicherungsordner: Name dieser App UND Kennungsdatei mit derselben Kennung. Sonst nichts. */
    void entfernen(Ablage a, String name, String kennung) throws Exception {
        if (name == null || !ORDNER.matcher(name).matches() || kennung == null || !kennung.matches("^[A-Za-z0-9-]{8,80}$")) throw new IOException("SICHERUNG_PFAD");
        String marke = name + "/" + MARKE;
        if (!a.gibtEs(marke)) throw new IOException("SICHERUNG_FREMD");
        JSONObject m = new JSONObject(new String(a.lesen(marke, KLEIN), StandardCharsets.UTF_8));
        if (!MARKE_FORMAT.equals(m.optString("format")) || !kennung.equals(m.optString("kennung"))) throw new IOException("SICHERUNG_FREMD");
        for (String kind : a.liste(name)) {
            if (!DATEI.matcher(kind).matches()) throw new IOException("SICHERUNG_FREMD"); // Fremdes im Ordner: ganz stehen lassen
        }
        for (String kind : a.liste(name)) if (!kind.equals(MARKE)) a.loeschen(name + "/" + kind);
        a.loeschen(marke);
        a.loeschen(name);
    }
}
