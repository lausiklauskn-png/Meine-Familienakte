package android.net;
/** Nachbau nur für tools/native/test-ordner-saf.mjs (keine Android-Bibliothek nötig). */
public final class Uri {
    public final String art, id;
    public Uri(String art, String id) { this.art = art; this.id = id; }
    @Override public String toString() { return art + "|" + id; }
}
