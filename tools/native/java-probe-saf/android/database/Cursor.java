package android.database;
import java.util.List;
/** Nachbau: Zeilen im Speicher. */
public class Cursor implements AutoCloseable {
    private final List<Object[]> zeilen; private int i = -1;
    public Cursor(List<Object[]> zeilen) { this.zeilen = zeilen; }
    public boolean moveToNext() { return ++i < zeilen.size(); }
    public boolean moveToFirst() { i = 0; return !zeilen.isEmpty(); }
    public String getString(int s) { return (String) zeilen.get(i)[s]; }
    public long getLong(int s) { Object o = zeilen.get(i)[s]; return o == null ? 0 : (Long) o; }
    public boolean isNull(int s) { return zeilen.get(i)[s] == null; }
    @Override public void close() { }
}
