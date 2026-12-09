package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.Ablage;
import de.familyprojekt.tresor.Fach;
import de.familyprojekt.tresor.TresorOrdner;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.channels.Channels;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.TreeSet;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Mail-Aufbewahrung (Klaus 09.12.2026, docs/MAIL-AUFBEWAHRUNG.md), der Teil im gemeinsamen Pro-Tresor:
 * <ul>
 * <li>{@link #marken}: welche Einträge des Fachs „Private Brain“ andere Pro-Apps als übernommen markiert haben (die vorhandenen
 *     „übernommen“-Marken des Tresor-Pakets, {@code Tresorordner/marken/<app>/private-brain--<eintrag>.json}). Solche Mails löscht
 *     Private Brain nie von selbst.</li>
 * <li>{@link #sperre}: nur eine App zur Zeit räumt auf – Private Brain Pro, das Postfach der Familienakte und die Private Akte
 *     (Klon) laufen mit derselben Regel. Eine kleine Datei {@code Private Brain/aufraeumen-sperre.json} (wer, bis wann; kein Inhalt
 *     einer Mail). Angelegt wird sie nur, wenn es sie nicht gibt (Anlegen ohne Überschreiben), danach zurückgelesen.</li>
 * <li>{@link #kopieAblegen}, {@link #kopieVerschieben}, {@link #kopieLoeschen}: je Mail eine Kopie im gemeinsamen Format
 *     („fpt1“) im eigenen Fach – {@code Private Brain/Mail/<uuid>.fpt}, im Papierkorb {@code Private Brain/Papierkorb/<uuid>.fpt}
 *     (die Verschlüsselung hängt an Kennung und Fach, nicht am Ordner; verschoben werden die verschlüsselten Bytes, geprüft per
 *     SHA-256). Nur eigene Kopien mit genau diesem Muster werden verschoben oder gelöscht.</li>
 * </ul>
 * Reines Java ohne Android – Windows nimmt dieselbe Klasse (windows/engine/build.mjs).
 */
final class MailAufbewahrung {
    static final String SPERRE = Fach.PRIVATE_BRAIN.ordner + "/aufraeumen-sperre.json";
    static final String FORMAT = "pb-aufraeumen-sperre";
    static final long MIN_MS = 60_000L, MAX_MS = 3_600_000L;
    private static final String WER = "[A-Za-z0-9._-]{1,120}";
    static final String KOPIEN = "Mail", KORB = "Papierkorb";
    static final String KOPIE_MUSTER = "(Mail|Papierkorb)/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\\.fpt";
    static final int MAX_KOPIE = 64 * 1024 * 1024;

    private MailAufbewahrung() { }

    /** Kennungen der Einträge im Fach „Private Brain“, die eine andere App übernommen hat, mit der Zahl je App. */
    static JSONObject marken(TresorOrdner offen) throws IOException, JSONException {
        Set<String> alle = new TreeSet<>();
        JSONObject jeApp = new JSONObject();
        for (String app : Fach.APPS) {
            if (Fach.PRIVATE_BRAIN_APP.equals(app)) continue;
            Set<String> m = offen.marken(Fach.PRIVATE_BRAIN.slug, app);
            jeApp.put(app, m.size());
            alle.addAll(m);
        }
        JSONArray liste = new JSONArray();
        for (String id : alle) liste.put(id);
        return new JSONObject().put("ort", "tresor").put("marken", liste).put("apps", jeApp);
    }

    /**
     * Sperre nehmen ({@code nehmen}) oder freigeben. Eine fremde, noch gültige Sperre bleibt unangetastet ({@code gehalten:false}).
     * Eine abgelaufene oder eigene wird ersetzt. Gleichzeitig angelegt gewinnt, wer die Datei zuerst anlegt.
     */
    static JSONObject sperre(Ablage a, String wer, boolean nehmen, long ms, long jetzt) throws IOException, JSONException {
        if (wer == null || !wer.matches(WER)) throw new IOException("INVALID_INPUT");
        long dauer = Math.max(MIN_MS, Math.min(MAX_MS, ms));
        JSONObject alt = lesen(a);
        if (alt != null && alt.optLong("bis") > jetzt && !wer.equals(alt.optString("wer")))
            return new JSONObject().put("ort", "tresor").put("gehalten", false).put("wer", alt.optString("wer")).put("bis", alt.optLong("bis"));
        if (a.gibtEs(SPERRE)) a.loeschen(SPERRE);
        if (!nehmen) return new JSONObject().put("ort", "tresor").put("gehalten", false).put("frei", true);
        JSONObject neu = new JSONObject().put("format", FORMAT).put("version", 1).put("wer", wer).put("am", jetzt).put("bis", jetzt + dauer);
        try (OutputStream out = a.neu(SPERRE)) { out.write(neu.toString().getBytes(StandardCharsets.UTF_8)); }
        catch (IOException e) { if (!"TRESOR_DATEI_DA".equals(e.getMessage())) throw e; }
        JSONObject jetztDa = lesen(a);
        boolean mein = jetztDa != null && wer.equals(jetztDa.optString("wer")) && jetztDa.optLong("am") == jetzt;
        JSONObject r = new JSONObject().put("ort", "tresor").put("gehalten", mein);
        if (jetztDa != null) r.put("wer", jetztDa.optString("wer")).put("bis", jetztDa.optLong("bis"));
        return r;
    }

    /** Eine Mail (.eml) als Kopie ins eigene Fach „Private Brain/Mail/“ legen; Ergebnis die Zeile (id = Datei-Kennung). */
    static JSONObject kopieAblegen(TresorOrdner t, byte[] eml, String name, long datum, String auszug) throws IOException, JSONException {
        if (eml == null || eml.length == 0 || eml.length > MAX_KOPIE) throw new IOException("INVALID_INPUT");
        String n = (name == null ? "" : name.trim()).replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "_");
        if (n.isEmpty()) n = "Mail";
        if (n.length() > 240) n = n.substring(0, Character.isHighSurrogate(n.charAt(239)) ? 239 : 240);
        if (!n.toLowerCase(java.util.Locale.ROOT).endsWith(".eml")) n += ".eml";
        de.familyprojekt.tresor.Eintrag e = t.ablegen(Fach.PRIVATE_BRAIN.slug, KOPIEN, n, "message/rfc822", Math.max(0, datum),
            new ByteArrayInputStream(eml), auszug == null ? "" : auszug);
        return new JSONObject(e.alsMap());
    }

    static String kopiePfad(String verweis) throws IOException {
        if (verweis == null || !verweis.matches(KOPIE_MUSTER)) throw new IOException("TRESOR_EINTRAG_UNGUELTIG");
        return Fach.PRIVATE_BRAIN.ordner + "/" + verweis;
    }

    private static String sha(Ablage a, String pfad) throws IOException {
        Ablage.Kanal k = a.kanal(pfad);
        try (InputStream in = Channels.newInputStream(k.kanal)) {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            byte[] puffer = new byte[64 * 1024]; int n;
            while ((n = in.read(puffer)) != -1) d.update(puffer, 0, n);
            StringBuilder h = new StringBuilder();
            for (byte b : d.digest()) h.append(String.format(java.util.Locale.ROOT, "%02x", b));
            return h.toString();
        } catch (java.security.GeneralSecurityException e) { throw new IOException("TRESOR_NICHT_VERFUEGBAR"); }
        finally { if (k.besitzer != null) k.besitzer.close(); }
    }

    /**
     * Kopie nach „Mail/“ oder „Papierkorb/“ verschieben: verschlüsselte Bytes kopieren, beide per SHA-256 vergleichen, erst dann
     * die alte Datei löschen. Liegt sie schon am Ziel (abgebrochener Lauf), wird nur die alte entfernt.
     */
    static JSONObject kopieVerschieben(Ablage a, String verweis, String nach) throws IOException, JSONException {
        if (!KOPIEN.equals(nach) && !KORB.equals(nach)) throw new IOException("INVALID_INPUT");
        String von = kopiePfad(verweis), datei = verweis.substring(verweis.indexOf('/') + 1), neuVerweis = nach + "/" + datei;
        String ziel = kopiePfad(neuVerweis);
        if (von.equals(ziel)) return new JSONObject().put("verweis", neuVerweis);
        boolean quelle = a.gibtEs(von), schon = a.gibtEs(ziel);
        if (!quelle && !schon) throw new IOException("TRESOR_KOPIE_FEHLT");
        if (quelle) {
            if (!schon) {
                a.ordner(Fach.PRIVATE_BRAIN.ordner + "/" + nach);
                Ablage.Kanal k = a.kanal(von);
                try (InputStream in = Channels.newInputStream(k.kanal); OutputStream out = a.neu(ziel)) {
                    byte[] puffer = new byte[64 * 1024]; int n;
                    while ((n = in.read(puffer)) != -1) out.write(puffer, 0, n);
                } finally { if (k.besitzer != null) k.besitzer.close(); }
            }
            if (!sha(a, von).equals(sha(a, ziel))) { if (!schon) a.loeschen(ziel); throw new IOException("TRESOR_BESCHAEDIGT"); }
            a.loeschen(von);
        }
        return new JSONObject().put("verweis", neuVerweis);
    }

    /** Endgültig: die eigene Kopie löschen (nur genau das Muster Mail|Papierkorb/<uuid>.fpt). Fehlt sie schon, ist das gut. */
    static JSONObject kopieLoeschen(Ablage a, String verweis) throws IOException, JSONException {
        String pfad = kopiePfad(verweis);
        boolean da = a.gibtEs(pfad);
        if (da) a.loeschen(pfad);
        return new JSONObject().put("geloescht", da);
    }

    /** Die Sperre, wenn es eine lesbare gibt; eine kaputte zählt als keine (sie wird beim nächsten Nehmen ersetzt). */
    static JSONObject lesen(Ablage a) throws IOException {
        if (!a.gibtEs(SPERRE)) return null;
        try {
            JSONObject o = new JSONObject(new String(a.lesen(SPERRE, 4096), StandardCharsets.UTF_8));
            return FORMAT.equals(o.optString("format")) && o.optString("wer").matches(WER) ? o : null;
        } catch (JSONException e) { return null; }
    }
}
