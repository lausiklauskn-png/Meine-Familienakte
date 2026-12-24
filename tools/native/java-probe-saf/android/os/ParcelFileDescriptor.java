package android.os;
import java.io.*;
/** Nachbau: eine echte Datei. */
public class ParcelFileDescriptor implements Closeable {
    private final FileInputStream in;
    public ParcelFileDescriptor(File f) throws IOException { in = new FileInputStream(f); }
    public FileDescriptor getFileDescriptor() { try { return in.getFD(); } catch (IOException e) { throw new IllegalStateException(e); } }
    @Override public void close() throws IOException { in.close(); }
}
