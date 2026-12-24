package de.familyprojekt.familienakte;

import android.content.ContentResolver;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** 2.28.142 (Gerätetest: 557 Briefe in „_Organizer-Arbeit“, Übergabe kam nicht voran): Nachsehen und Lesen in einem gewählten Ordner mit
 * EINER Abfrage je Ordner (Name, Art, Größe, Änderungszeit). Die gemeinsame SafAblage (Tresor-Paket, gepinnt) listet für jede Frage nach
 * einer Datei den ganzen Ordner; eine Liste mit 557 Dateien kostete so über 1100 Auflistungen. Hier merkt sich der Ordner je Pfad die
 * Kennung des Dokuments. Eine gemerkte Kennung wird nie geglaubt, ohne dass Android sie bestätigt: schlägt sie fehl oder heißt das
 * Dokument anders, wird genau einmal neu gesucht. Geschrieben wird weiter über SafAblage. Nur aus dem Arbeits-Thread benutzen. */
final class SafOrdner {
    /** Ein Dokument: Kennung (bleibt in der Hülle), Name, Art, Größe in Bytes, Änderungszeit (0 = unbekannt). */
    static final class Eintrag {
        final String kennung, name; final boolean ordner; final long groesse, geaendert;
        Eintrag(String kennung, String name, boolean ordner, long groesse, long geaendert) {
            this.kennung = kennung; this.name = name; this.ordner = ordner; this.groesse = groesse; this.geaendert = geaendert;
        }
    }
    private static final class Merker { final String kennung; final boolean ordner; Merker(String k, boolean o) { kennung = k; ordner = o; } }
    private static final String[] SPALTEN = { Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE,
        Document.COLUMN_SIZE, Document.COLUMN_LAST_MODIFIED };
    private static final String NICHT_DA = "FA_ORDNER_NICHT_ERREICHBAR";

    private final ContentResolver resolver;
    private final Uri baum;
    private final Merker wurzel;
    private final Map<String, Merker> gemerkt = new HashMap<>();

    SafOrdner(ContentResolver resolver, Uri baum) {
        this.resolver = resolver; this.baum = baum; this.wurzel = new Merker(DocumentsContract.getTreeDocumentId(baum), true);
    }

    private Uri dok(String kennung) { return DocumentsContract.buildDocumentUriUsingTree(baum, kennung); }
    private static String unter(String ordner, String name) { return ordner.isEmpty() ? name : ordner + "/" + name; }
    /** Dieselben Regeln wie SafAblage: relativ, kein leerer Teil, kein „.“/„..“, kein Rückstrich, kein Doppelpunkt. */
    private static String pruefen(String pfad) throws IOException {
        if (pfad == null) throw new IOException("TRESOR_PFAD");
        if (!pfad.isEmpty()) for (String t : pfad.split("/", -1))
            if (t.isEmpty() || t.equals(".") || t.equals("..") || t.indexOf('\\') >= 0 || t.indexOf(':') >= 0) throw new IOException("TRESOR_PFAD");
        return pfad;
    }
    private static Eintrag zeile(Cursor c) {
        boolean dir = Document.MIME_TYPE_DIR.equals(c.getString(2));
        return new Eintrag(c.getString(0), c.getString(1), dir, dir || c.isNull(3) ? 0 : c.getLong(3), c.isNull(4) ? 0 : c.getLong(4));
    }

    /** Die eine Abfrage je Ordner. Merkt sich alle Kinder; was darunter gemerkt war und fehlt, wird vergessen. */
    private List<Eintrag> kinder(String pfad, String kennung) throws IOException {
        List<Eintrag> aus = new ArrayList<>();
        try (Cursor c = resolver.query(DocumentsContract.buildChildDocumentsUriUsingTree(baum, kennung), SPALTEN, null, null, null)) {
            if (c == null) throw new IOException(NICHT_DA);
            while (c.moveToNext()) { Eintrag e = zeile(c); if (e.kennung != null && e.name != null) aus.add(e); }
        } catch (SecurityException | IllegalArgumentException e) { throw new IOException(NICHT_DA); }
        Map<String, Merker> neu = new HashMap<>();
        for (Eintrag e : aus) neu.putIfAbsent(unter(pfad, e.name), new Merker(e.kennung, e.ordner)); // gleicher Name zweimal: der erste, wie SafAblage
        String vorn = pfad.isEmpty() ? "" : pfad + "/";
        Set<String> weg = new HashSet<>();
        for (Map.Entry<String, Merker> m : gemerkt.entrySet()) {
            String p = m.getKey();
            if (!p.startsWith(vorn) || p.length() == vorn.length()) continue;
            int i = p.indexOf('/', vorn.length());
            String kind = i < 0 ? p : p.substring(0, i);
            Merker da = neu.get(kind), alt = gemerkt.get(kind);
            if (da == null || alt == null || !da.kennung.equals(alt.kennung)) weg.add(p);
        }
        gemerkt.keySet().removeAll(weg);
        gemerkt.putAll(neu);
        return aus;
    }

    /** Pfad von der Wurzel aus suchen; je Ebene höchstens eine Abfrage. frisch = Gemerktes auf dem Weg nicht benutzen. */
    private Merker suchen(String pfad, boolean frisch) throws IOException {
        Merker m = wurzel; String bisher = "";
        for (String teil : pfad.split("/")) {
            if (!m.ordner) return null;
            String naechster = unter(bisher, teil);
            Merker da = frisch ? null : gemerkt.get(naechster);
            if (da == null) { kinder(bisher, m.kennung); da = gemerkt.get(naechster); }
            if (da == null) return null;
            m = da; bisher = naechster;
        }
        return m;
    }
    private Merker finden(String pfad) throws IOException {
        if (pfad.isEmpty()) return wurzel;
        Merker m = gemerkt.get(pfad);
        if (m != null) return m;
        try { m = suchen(pfad, false); } catch (IOException veraltet) { m = null; }
        return m != null ? m : suchen(pfad, true); // ein gemerkter Oberordner kann veraltet sein
    }
    void vergessen(String pfad) {
        String vorn = pfad + "/";
        gemerkt.keySet().removeIf((p) -> p.equals(pfad) || p.startsWith(vorn));
    }

    /** Das Dokument zu einer Kennung, wenn Android es noch unter genau diesem Namen kennt; sonst null. */
    private Eintrag einzeln(String pfad, Merker m) {
        try (Cursor c = resolver.query(dok(m.kennung), SPALTEN, null, null, null)) {
            if (c == null || !c.moveToFirst()) return null;
            Eintrag e = zeile(c);
            return pfad.substring(pfad.lastIndexOf('/') + 1).equals(e.name) ? e : null;
        } catch (RuntimeException weg) { return null; }
    }

    /** Alle Kinder eines Ordners, nach Namen; FA_NICHT_GEFUNDEN, wenn es den Ordner nicht gibt. */
    List<Eintrag> liste(String pfad) throws IOException {
        pruefen(pfad);
        boolean ausMerker = gemerkt.containsKey(pfad);
        Merker m = finden(pfad);
        if (m == null || !m.ordner) { if (!ausMerker) throw new IOException("FA_NICHT_GEFUNDEN"); m = null; }
        // Ein inzwischen gelöschter Ordner darf nicht als leer gelten: eine gemerkte Kennung zuerst bestätigen lassen.
        if (m != null && ausMerker) { Eintrag e = einzeln(pfad, m); if (e == null || !e.ordner) m = null; }
        if (m == null) {
            vergessen(pfad); m = suchen(pfad, true);
            if (m == null || !m.ordner) throw new IOException("FA_NICHT_GEFUNDEN");
        }
        List<Eintrag> aus = kinder(pfad, m.kennung);
        aus.sort((a, b) -> a.name.compareTo(b.name));
        return aus;
    }

    /** Datei oder Ordner; null, wenn es ihn nicht gibt. */
    Eintrag info(String pfad) throws IOException {
        pruefen(pfad);
        if (pfad.isEmpty()) return new Eintrag(wurzel.kennung, "", true, 0, 0);
        Merker m = finden(pfad);
        Eintrag e = m == null ? null : einzeln(pfad, m);
        if (e != null || m == null) return e;
        vergessen(pfad); m = suchen(pfad, true);
        return m == null ? null : einzeln(pfad, m);
    }

    /** Ein Stück einer Datei. Die gemerkte Kennung reicht (keine Auflistung je Stück); geht sie nicht mehr auf, wird einmal neu gesucht. */
    byte[] lesen(String pfad, long von, int laenge) throws IOException {
        pruefen(pfad);
        boolean ausMerker = gemerkt.containsKey(pfad);
        Merker m = finden(pfad);
        if (m != null && !m.ordner) {
            try { return stueck(m.kennung, von, laenge); }
            catch (IOException | RuntimeException e) { if (!ausMerker) throw e instanceof IOException ? (IOException) e : new IOException(NICHT_DA); }
        } else if (!ausMerker) throw new IOException("FA_NICHT_GEFUNDEN");
        vergessen(pfad); m = suchen(pfad, true);
        if (m == null || m.ordner) throw new IOException("FA_NICHT_GEFUNDEN");
        try { return stueck(m.kennung, von, laenge); } catch (RuntimeException e) { throw new IOException(NICHT_DA); }
    }
    private byte[] stueck(String kennung, long von, int laenge) throws IOException {
        try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(dok(kennung), "r")) {
            if (pfd == null) throw new IOException(NICHT_DA);
            try (FileInputStream in = new FileInputStream(pfd.getFileDescriptor())) {
                FileChannel k = in.getChannel(); ByteBuffer b = ByteBuffer.allocate(laenge);
                k.position(von);
                while (b.hasRemaining()) { if (k.read(b) < 0) break; }
                byte[] aus = new byte[b.position()]; b.flip(); b.get(aus);
                return aus;
            }
        }
    }

    /** Eine einzelne Datei löschen, die info() eben bestätigt hat (nie einen Ordner). */
    void dateiLoeschen(String pfad, Eintrag e) throws IOException {
        if (e.ordner) throw new IOException("FA_NICHT_ERLAUBT");
        try { DocumentsContract.deleteDocument(resolver, dok(e.kennung)); }
        catch (Exception x) { throw new IOException(NICHT_DA); }
        finally { vergessen(pfad); }
    }
}
