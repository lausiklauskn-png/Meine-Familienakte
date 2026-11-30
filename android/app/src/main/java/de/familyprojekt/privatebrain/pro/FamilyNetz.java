package de.familyprojekt.privatebrain.pro;

/** Familienakte (Klaus 30.11.2026): ein Internetschalter für die ganze Akte – auch die E-Mail-Technik von Private Brain Pro und die
 *  Modelle folgen ihm sofort (AppNetwork aus Private Brain Pro, dieselbe Einstellung „app-network“/„offline“, offene Verbindungen
 *  werden abgebrochen). Nur Android; unter Windows stellt FamilyModelsEngine den Schalter direkt. */
public final class FamilyNetz {
    private FamilyNetz() {}
    public static void setze(android.content.Context context, boolean offline) {
        try { AppNetwork.setOffline(context, offline); } catch (java.io.IOException ignored) { /* die Einstellung schreibt die Akte selbst */ }
    }
}
