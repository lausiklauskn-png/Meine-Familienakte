package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.Ablage;
import java.io.IOException;

/**
 * „Wohin sicherst du?“ (Klaus 03.12.2026, Plan „Ein Arbeitsplatz, zwei Fragen“, Schritt 3): der Nutzer wählt nur den Speicher
 * (USB-SSD, Festplatte, andere Karte), die App legt darin einen festen Backup-Ordner an. Reines Java gegen {@link Ablage}
 * (Android {@code SafAblage}, Windows {@code DateiAblage}).
 *
 * - Gewählt wird die oberste Ebene des Speichers; darin entsteht {@link #ORDNER}. Wurde dieser Ordner selbst gewählt, gilt er.
 * - Eine Wahl aus 1.0.67 (Sicherungsordner liegen schon direkt im gewählten Ordner) bleibt, wo sie ist – nichts wird verschoben.
 * - Nie im Arbeitsplatz: ein Ordner mit {@code tresorordner.json} (gemeinsamer Pro-Tresor), {@code tresor.json} (Ablage) oder
 *   einem Namen des Arbeitsplatzes wird abgewiesen ({@code SICHERUNG_IM_TRESOR}). Schutz kommt vom zweiten Datenträger.
 */
final class SicherungsOrt {
    static final String ORDNER = "Private-Brain-Pro-Backup";
    private static final String[] ARBEITSPLATZ = {"Family_Projekt_de", "Family-Projekt", "Private Brain"};

    private SicherungsOrt() { }

    /** Unterordner (relativ zur Wahl), in den gesichert wird: {@link #ORDNER} oder "" (die Wahl selbst). */
    static String festerOrdner(Ablage gewaehlt, String name) throws IOException {
        String n = name == null ? "" : name.trim();
        for (String a : ARBEITSPLATZ) if (a.equalsIgnoreCase(n)) throw new IOException("SICHERUNG_IM_TRESOR");
        if (gewaehlt.gibtEs("tresorordner.json") || gewaehlt.gibtEs("tresor.json")) throw new IOException("SICHERUNG_IM_TRESOR");
        if (ORDNER.equals(n)) return "";
        for (String kind : gewaehlt.liste("")) if (SicherungsZiel.ORDNER.matcher(kind).matches() && gewaehlt.istOrdner(kind)) return "";
        if (gewaehlt.gibtEs(ORDNER) && !gewaehlt.istOrdner(ORDNER)) throw new IOException("SICHERUNG_PFAD");
        gewaehlt.ordner(ORDNER);
        return ORDNER;
    }

    /** Datenträger einer Android-Dokumentkennung („primary:…“, „1234-ABCD:…“): der Teil vor dem Doppelpunkt, sonst "". */
    static String datentraeger(String dokumentKennung) {
        if (dokumentKennung == null) return "";
        int i = dokumentKennung.indexOf(':');
        return i > 0 ? dokumentKennung.substring(0, i).toLowerCase(java.util.Locale.ROOT) : "";
    }
}
