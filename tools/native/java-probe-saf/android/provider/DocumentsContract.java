package android.provider;
import android.content.ContentResolver;
import android.net.Uri;
import java.io.FileNotFoundException;
/** Nachbau: nur, was SafAblage und SafOrdner benutzen. */
public final class DocumentsContract {
    public static final class Document {
        public static final String COLUMN_DOCUMENT_ID = "document_id", COLUMN_DISPLAY_NAME = "_display_name", COLUMN_MIME_TYPE = "mime_type",
            COLUMN_SIZE = "_size", COLUMN_LAST_MODIFIED = "last_modified", MIME_TYPE_DIR = "vnd.android.document/directory";
    }
    public static String getTreeDocumentId(Uri baum) { return baum.id; }
    public static String getDocumentId(Uri u) { return u.id; }
    public static Uri buildDocumentUriUsingTree(Uri baum, String id) { return new Uri("dokument", id); }
    public static Uri buildChildDocumentsUriUsingTree(Uri baum, String id) { return new Uri("kinder", id); }
    public static Uri createDocument(ContentResolver r, Uri eltern, String art, String name) throws FileNotFoundException { return r.anlegen(eltern.id, art, name); }
    public static boolean deleteDocument(ContentResolver r, Uri u) throws FileNotFoundException { r.entfernen(u.id); return true; }
}
