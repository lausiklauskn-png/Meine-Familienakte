package de.familyprojekt.privatebrain.pro;

import android.app.Activity;
import android.net.Uri;

/** Eigener Teil der Familienakte: öffnet Links aus Mails über den Link-Weg von Private Brain Pro im Browser. */
public final class FamilyMailLinks {
    private FamilyMailLinks() {}
    public static boolean istMailLink(Uri uri) {
        String path = uri == null ? null : uri.getPath();
        return path != null && path.startsWith(BrowserLinks.PREFIX);
    }
    /** true = im Browser geöffnet. */
    public static boolean oeffnen(Activity activity, Uri uri, boolean geste) {
        String link = BrowserLinks.resolve(uri);
        if (!geste || link == null) return false;
        BrowserLinks.open(activity, link);
        return true;
    }
}
