package android.content;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract.Document;
import java.io.*;
import java.util.*;
/** Nachbau eines Speicheranbieters: Dateien in einem Wegwerf-Ordner, Kennungen ohne Bezug zum Pfad, jede Abfrage gezählt. */
public class ContentResolver {
    public long auflistungen, zeilen, einzelabfragen, geoeffnet, geschrieben, geloescht;
    public final Map<String, Long> jeOrdner = new TreeMap<>();
    private static final class Dok { String id, name, eltern; boolean ordner; File datei; List<String> kinder = new ArrayList<>(); }
    private final Map<String, Dok> doks = new HashMap<>();
    private final File platz; private int nr;
    public ContentResolver(File platz) { this.platz = platz; Dok w = new Dok(); w.id = "wurzel"; w.name = "Scans"; w.ordner = true; doks.put(w.id, w); }
    public void nullen() { auflistungen = zeilen = einzelabfragen = geoeffnet = geschrieben = geloescht = 0; jeOrdner.clear(); }
    private String pfad(Dok d) { return d.eltern == null ? "/" : pfad(doks.get(d.eltern)) + d.name + (d.ordner ? "/" : ""); }
    private Object[] zeile(Dok d, String[] spalten) {
        Object[] z = new Object[spalten.length];
        for (int i = 0; i < z.length; i++) switch (spalten[i]) {
            case Document.COLUMN_DOCUMENT_ID: z[i] = d.id; break;
            case Document.COLUMN_DISPLAY_NAME: z[i] = d.name; break;
            case Document.COLUMN_MIME_TYPE: z[i] = d.ordner ? Document.MIME_TYPE_DIR : "application/octet-stream"; break;
            case Document.COLUMN_SIZE: z[i] = d.ordner ? null : (Object) d.datei.length(); break;
            case Document.COLUMN_LAST_MODIFIED: z[i] = d.ordner ? null : (Object) d.datei.lastModified(); break;
            default: throw new IllegalArgumentException(spalten[i]);
        }
        return z;
    }
    public Cursor query(Uri u, String[] spalten, String a, String[] b, String c) {
        Dok d = doks.get(u.id); List<Object[]> aus = new ArrayList<>();
        if (u.art.equals("kinder")) {
            auflistungen++; if (d == null) return new Cursor(aus); // wie Android: ein gelöschter Ordner liefert keine Zeilen
            jeOrdner.merge(pfad(d), 1L, Long::sum); zeilen += d.kinder.size();
            for (String k : d.kinder) aus.add(zeile(doks.get(k), spalten));
            return new Cursor(aus);
        }
        einzelabfragen++;
        if (d == null) throw new IllegalArgumentException("Missing file for " + u.id);
        aus.add(zeile(d, spalten)); return new Cursor(aus);
    }
    public Uri anlegen(String eltern, String art, String name) throws FileNotFoundException {
        Dok e = doks.get(eltern); if (e == null) throw new FileNotFoundException(eltern);
        Dok d = new Dok(); d.id = "d" + (++nr); d.name = name; d.eltern = eltern; d.ordner = Document.MIME_TYPE_DIR.equals(art);
        if (!d.ordner) { d.datei = new File(platz, d.id); try { d.datei.createNewFile(); } catch (IOException x) { throw new FileNotFoundException(x.getMessage()); } }
        doks.put(d.id, d); e.kinder.add(d.id); return new Uri("dokument", d.id);
    }
    public void entfernen(String id) throws FileNotFoundException {
        Dok d = doks.remove(id); if (d == null) throw new FileNotFoundException(id);
        geloescht++; if (doks.containsKey(d.eltern)) doks.get(d.eltern).kinder.remove(id);
        for (String k : new ArrayList<>(d.kinder)) entfernen(k);
        if (d.datei != null) d.datei.delete();
    }
    public List<String> weg(String id) throws FileNotFoundException {
        LinkedList<String> l = new LinkedList<>(); for (String k = id; k != null; k = doks.get(k).eltern) { if (!doks.containsKey(k)) throw new FileNotFoundException(k); l.addFirst(k); } return l;
    }
    public void umbenennen(String id, String name) throws FileNotFoundException {
        Dok d = doks.get(id); if (d == null) throw new FileNotFoundException(id);
        for (String k : doks.get(d.eltern).kinder) if (doks.get(k).name.equals(name)) throw new FileNotFoundException("gibt es schon"); d.name = name;
    }
    private File datei(Uri u) throws FileNotFoundException { Dok d = doks.get(u.id); if (d == null || d.ordner) throw new FileNotFoundException(u.id); return d.datei; }
    public InputStream openInputStream(Uri u) throws IOException { geoeffnet++; return new FileInputStream(datei(u)); }
    public OutputStream openOutputStream(Uri u, String m) throws IOException { geschrieben++; return new FileOutputStream(datei(u)); }
    public ParcelFileDescriptor openFileDescriptor(Uri u, String m) throws IOException { geoeffnet++; return new ParcelFileDescriptor(datei(u)); }
}
