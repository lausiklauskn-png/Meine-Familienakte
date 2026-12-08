package de.familyprojekt.familienakte;

import java.util.Locale;

/** Reine Hilfen für „Unterlage drucken“ (ohne Android-Klassen, damit JUnit sie prüfen kann). */
final class DruckDatei {
    private DruckDatei() {}

    /** Kennung der zwischengelagerten Datei: nur Buchstaben, Ziffern, Bindestrich, Unterstrich (kein Pfad). */
    static boolean kennungOk(String id) { return id != null && id.matches("[A-Za-z0-9_-]{8,64}"); }

    static boolean istPdf(String mime, String name) {
        return "application/pdf".equalsIgnoreCase(mime) || (name != null && name.toLowerCase(Locale.ROOT).endsWith(".pdf"));
    }

    static boolean istBild(String mime, String name) {
        if (mime != null && mime.toLowerCase(Locale.ROOT).startsWith("image/")) return true;
        return name != null && name.toLowerCase(Locale.ROOT).matches(".*\\.(png|jpe?g|webp|gif|bmp)$");
    }

    /** Druckauftragstitel: ohne Zeilenumbrüche, höchstens 80 Zeichen, nie leer. */
    static String titel(String name) {
        String t = name == null ? "" : name.replaceAll("[\\r\\n\\t]+", " ").trim();
        if (t.isEmpty()) return "Unterlage";
        return t.length() > 80 ? t.substring(0, 80) : t;
    }

    /** Skalierung eines Bildes auf eine Seite (A4 in 1/72 Zoll, Rand 28): Faktor, höchstens 1 (nie vergrößern über die Seite hinaus nötig). */
    static float seitenFaktor(int bildBreite, int bildHoehe, int seiteBreite, int seiteHoehe) {
        if (bildBreite <= 0 || bildHoehe <= 0) return 1f;
        float f = Math.min((float) seiteBreite / bildBreite, (float) seiteHoehe / bildHoehe);
        return f > 0 ? f : 1f;
    }
}
