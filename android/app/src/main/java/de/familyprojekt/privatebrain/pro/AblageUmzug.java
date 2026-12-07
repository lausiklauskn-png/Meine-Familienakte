package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.Ablage;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.channels.Channels;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import de.familyprojekt.tresor.Json;

/**
 * „Ablage in den Tresor umziehen“ (Klaus 03.12.2026, Plan „Ein Arbeitsplatz, zwei Fragen“, Schritt 2).
 * Reines Java gegen {@link Ablage}: Android ({@code SafAblage}), JVM-Probe ({@code DateiAblage}).
 *
 * Regeln (wie {@code de.familyprojekt.tresor.Umzug} für den Tresor selbst):
 * - Der alte Ort wird nur gelesen; er bleibt, bis der Nutzer ihn selbst löscht.
 * - Am neuen Ort wird nie etwas überschrieben. Liegt dort schon eine Datei mit gleichem Pfad, muss sie byte-gleich sein
 *   (Fortsetzen nach Abbruch), sonst {@code ABLAGE_UMZUG_KONFLIKT}. Ein fremder Kopf ({@code tresor.json} mit anderer
 *   Kennung) ist {@code ABLAGE_UMZUG_FREMD}.
 * - Jede kopierte Datei wird am neuen Ort neu gelesen und per SHA-256 mit dem alten verglichen.
 * - Der Kopf {@code tresor.json} kommt zuletzt: ein halber Umzug ist keine gültige Ablage.
 * - Umgestellt wird erst vom Aufrufer und erst nach Erfolg.
 */
final class AblageUmzug {
    // Gleich Vault.SETTINGS/ROOT und den vier Unterordnern (hier als Text, damit die JVM-Probe ohne Android übersetzt).
    static final String KOPF = "tresor.json", FORMAT = "private-brain-vault", ORDNER = "Private Brain";
    static final String[] UNTER = {"Mails", "Anhänge", "Originale", "Katalog"};
    static final int MAX_DATEIEN = 200_000;

    private AblageUmzug() { }

    /** Ergebnis: Zahl der Dateien, davon neu kopiert, Bytes. */
    static final class Bericht {
        final int dateien, kopiert; final long bytes;
        Bericht(int dateien, int kopiert, long bytes) { this.dateien = dateien; this.kopiert = kopiert; this.bytes = bytes; }
    }
    /** Wird nach jeder Datei gerufen; {@code true} heißt abbrechen (vor der nächsten Datei). */
    interface Stand { boolean abbrechen(int fertig, int gesamt); }

    static String kennung(Ablage a) throws IOException {
        if (!a.gibtEs(KOPF)) return null;
        try {
            Map<String, Object> k = Json.objekt(new String(a.lesen(KOPF, 16384), StandardCharsets.UTF_8));
            Object id = k.get("id");
            return FORMAT.equals(k.get("format")) && id instanceof String ? (String) id : null;
        } catch (IOException | RuntimeException e) { return null; }
    }

    /** Liegt im Zielordner schon eine andere Ablage (Kopf mit anderer Kennung)? Dann bleibt sie unangetastet – {@code ABLAGE_UMZUG_FREMD}. */
    static boolean fremd(Ablage neu, String id) throws IOException { return neu.gibtEs(KOPF) && (id == null || !id.equals(kennung(neu))); }

    /** Freier Name, um eine fremde Ablage beiseitezustellen (Klaus 04.12.2026): „Private Brain alt“, sonst „… alt 2“, „… alt 3“ … */
    static String freierName(Ablage haupt) throws IOException {
        for (int n = 1; n < 100; n++) { String name = n == 1 ? ORDNER + " alt" : ORDNER + " alt " + n; if (!haupt.gibtEs(name)) return name; }
        throw new IOException("ABLAGE_UMZUG_BEISEITE");
    }

    /** Alle Dateien unter dem alten Ort, Kopf zuletzt. */
    static List<String> dateien(Ablage a) throws IOException {
        List<String> aus = new ArrayList<>();
        sammeln(a, "", aus);
        aus.remove(KOPF);
        aus.add(KOPF);
        return aus;
    }
    private static void sammeln(Ablage a, String ordner, List<String> aus) throws IOException {
        for (String n : a.liste(ordner)) {
            String p = ordner.isEmpty() ? n : ordner + "/" + n;
            if (a.istOrdner(p)) sammeln(a, p, aus);
            else { aus.add(p); if (aus.size() > MAX_DATEIEN) throw new IOException("ABLAGE_UMZUG_ZU_GROSS"); }
        }
    }
    static String sha(Ablage a, String p) throws IOException {
        Ablage.Kanal k = a.kanal(p);
        try (InputStream in = Channels.newInputStream(k.kanal)) {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] puffer = new byte[64 * 1024]; int n;
            while ((n = in.read(puffer)) != -1) md.update(puffer, 0, n);
            StringBuilder s = new StringBuilder(); for (byte b : md.digest()) s.append(String.format("%02x", b & 0xff));
            return s.toString();
        } catch (java.security.NoSuchAlgorithmException e) { throw new IOException("ABLAGE_UMZUG_UNBESTAETIGT"); }
        finally { k.besitzer.close(); }
    }

    /** Kopiert und prüft. {@code id} ist die Kennung der eingerichteten Ablage (aus den Einstellungen der App). */
    static Bericht kopieren(Ablage alt, Ablage neu, String id, Stand stand) throws IOException {
        if (id == null || id.isEmpty() || !id.equals(kennung(alt))) throw new IOException("ABLAGE_UMZUG_KEINE_ABLAGE");
        if (neu.gibtEs(KOPF) && !id.equals(kennung(neu))) throw new IOException("ABLAGE_UMZUG_FREMD");
        List<String> liste = dateien(alt);
        int kopiert = 0; long bytes = 0;
        for (int i = 0; i < liste.size(); i++) {
            if (stand != null && stand.abbrechen(i, liste.size())) throw new IOException("ABLAGE_UMZUG_ABGEBROCHEN");
            String p = liste.get(i), soll = sha(alt, p);
            if (neu.gibtEs(p)) {
                if (neu.istOrdner(p) || !soll.equals(sha(neu, p))) throw new IOException("ABLAGE_UMZUG_KONFLIKT");
            } else {
                int s = p.lastIndexOf('/');
                if (s > 0) neu.ordner(p.substring(0, s));
                Ablage.Kanal k = alt.kanal(p);
                try (InputStream in = Channels.newInputStream(k.kanal); OutputStream out = neu.neu(p)) {
                    byte[] puffer = new byte[64 * 1024]; int n;
                    while ((n = in.read(puffer)) != -1) out.write(puffer, 0, n);
                } finally { k.besitzer.close(); }
                if (!soll.equals(sha(neu, p))) throw new IOException("ABLAGE_UMZUG_UNBESTAETIGT");
                kopiert++;
            }
            bytes += alt.groesse(p);
        }
        // Leere Ordner (Mails, Anhänge, Originale, Katalog) mitnehmen, damit die Ablage am neuen Ort vollständig aussieht.
        for (String o : UNTER) if (alt.istOrdner(o)) neu.ordner(o);
        if (stand != null) stand.abbrechen(liste.size(), liste.size());
        if (!id.equals(kennung(neu))) throw new IOException("ABLAGE_UMZUG_UNBESTAETIGT");
        return new Bericht(liste.size(), kopiert, bytes);
    }
}
