package de.familyprojekt.familienakte;

import android.content.ContentResolver;
import android.net.Uri;
import de.familyprojekt.tresor.Ablage;
import de.familyprojekt.tresor.SafAblage;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** 557 erfundene Briefe in „_Organizer-Arbeit“: Zahl der Abfragen, Antwort wie bisher, veraltete Kennungen. Argument „alt“ = Weg bis 2.28.141. */
public final class OrdnerSafProbe {
    static final int N = 557;
    static int rot = 0;
    static void soll(String was, boolean ok, String dazu) { System.out.println((ok ? "✓ " : "✗ ") + was + (dazu.isEmpty() ? "" : " – " + dazu)); if (!ok) rot++; }
    static void schreiben(ContentResolver r, String eltern, String name, String inhalt) throws IOException {
        Uri u = r.anlegen(eltern, "application/octet-stream", name);
        try (OutputStream o = r.openOutputStream(u, "w")) { o.write(inhalt.getBytes(StandardCharsets.UTF_8)); }
    }
    static String brief(int i) { return String.format(Locale.ROOT, "Brief %03d.pdf", i); }
    static String inhalt(int i) { return "Erfundener Brief Nummer " + i + " " + "x".repeat(i); }

    /** Der Weg bis 2.28.141, Zeile für Zeile aus FamilienakteOrdnerPlugin. */
    static List<String> altListe(Ablage a, String p) throws IOException {
        if (!a.istOrdner(p)) throw new IOException("FA_NICHT_GEFUNDEN");
        List<String> l = new ArrayList<>();
        for (String name : a.liste(p)) {
            String voll = p.isEmpty() ? name : p + "/" + name;
            boolean dir = a.istOrdner(voll);
            if (!dir && name.endsWith(".teil")) continue;
            l.add(name + "|" + (dir ? "ordner" : "datei") + "|" + (dir ? 0 : a.groesse(voll)));
        }
        return l;
    }
    static List<String> neuListe(SafOrdner s, String p) throws IOException {
        List<String> l = new ArrayList<>();
        for (SafOrdner.Eintrag e : s.liste(p)) if (e.ordner || !e.name.endsWith(".teil")) l.add(e.name + "|" + (e.ordner ? "ordner" : "datei") + "|" + e.groesse);
        return l;
    }
    static byte[] altLesen(Ablage a, String p, long von, int n) throws IOException {
        if (!a.gibtEs(p) || a.istOrdner(p)) throw new IOException("FA_NICHT_GEFUNDEN");
        Ablage.Kanal k = a.kanal(p);
        try { java.nio.ByteBuffer b = java.nio.ByteBuffer.allocate(n); k.kanal.position(von); while (b.hasRemaining()) if (k.kanal.read(b) < 0) break;
            return Arrays.copyOf(b.array(), b.position()); } finally { k.kanal.close(); k.besitzer.close(); }
    }
    static String fehler(Lauf l) { try { l.run(); return ""; } catch (Exception e) { return String.valueOf(e.getMessage()); } }
    interface Lauf { void run() throws Exception; }

    public static void main(String[] arg) throws Exception {
        boolean alt = arg.length > 1 && arg[1].equals("alt");
        ContentResolver r = new ContentResolver(new File(arg[0]));
        Uri baum = new Uri("baum", "wurzel");
        String arbeit = r.anlegen("wurzel", "vnd.android.document/directory", "_Organizer-Arbeit").id;
        r.anlegen(arbeit, "vnd.android.document/directory", "Alte Briefe");
        for (int i = N; i >= 1; i--) schreiben(r, arbeit, brief(i), inhalt(i));
        schreiben(r, arbeit, "halb.pdf.teil", "halb"); schreiben(r, "wurzel", "Scan 1.pdf", "Erfundener Scan");
        SafAblage a = new SafAblage(r, baum); SafOrdner s = new SafOrdner(r, baum);

        List<String> vorher = altListe(a, "_Organizer-Arbeit");
        r.nullen();
        List<String> liste = alt ? altListe(a, "_Organizer-Arbeit") : neuListe(s, "_Organizer-Arbeit");
        soll("Liste mit " + N + " Briefen: höchstens zwei Auflistungen und keine Frage je Datei", r.auflistungen <= 2 && r.einzelabfragen <= 1, r.auflistungen + " Auflistungen, " + r.zeilen + " Zeilen, " + r.einzelabfragen + " Einzelabfragen");
        soll("Liste wie bisher: Name, Art, Größe, Reihenfolge, ohne .teil", liste.equals(vorher) && liste.size() == N + 1 && liste.get(0).equals("Alte Briefe|ordner|0"), liste.size() + " Einträge");

        r.nullen();
        for (int i = 1; i <= N; i++) { String p = "_Organizer-Arbeit/" + brief(i); byte[] b = alt ? altLesen(a, p, 0, 1 << 20) : s.lesen(p, 0, 1 << 20);
            if (!new String(b, StandardCharsets.UTF_8).equals(inhalt(i))) soll("Inhalt " + i, false, ""); }
        soll(N + " Briefe lesen: keine Auflistung je Brief, jeder Inhalt stimmt", r.auflistungen <= 2, r.auflistungen + " Auflistungen, " + r.zeilen + " Zeilen, " + r.geoeffnet + " Dateien geöffnet");

        // Der Organizer (ab 0.4.60) liest ohne vorherige Liste, mit gemerkter Größe + 1 Byte über das Dateiende hinaus.
        SafOrdner frisch = new SafOrdner(r, baum); SafAblage frischAlt = new SafAblage(r, baum); r.nullen();
        for (int i = 1; i <= N; i++) { String p = "_Organizer-Arbeit/" + brief(i); int g = inhalt(i).length(); byte[] b = alt ? altLesen(frischAlt, p, 0, g + 1) : frisch.lesen(p, 0, g + 1);
            if (b.length != g || !new String(b, StandardCharsets.UTF_8).equals(inhalt(i)) || (!alt && frisch.lesen(p, g, 1).length != 0)) soll("Ende " + i, false, ""); }
        soll("ohne vorherige Liste, über das Dateiende hinaus: höchstens eine Auflistung je Ordner auf dem Weg", r.auflistungen <= 2, r.auflistungen + " Auflistungen für " + N + " Briefe");

        r.nullen();
        for (int off = 0; off < 40; off++) { byte[] b = alt ? altLesen(a, "_Organizer-Arbeit/" + brief(200), off, 5) : s.lesen("_Organizer-Arbeit/" + brief(200), off, 5);
            if (!new String(b, StandardCharsets.UTF_8).equals(inhalt(200).substring(off, off + 5))) soll("Stück ab " + off, false, ""); }
        soll("eine Datei in 40 Stücken: keine Auflistung je Stück, Versatz stimmt", r.auflistungen <= 2, r.auflistungen + " Auflistungen");

        r.nullen();
        for (int i = 1; i <= N; i++) { String p = "_Organizer-Arbeit/" + brief(i);
            if (alt) { if (!a.gibtEs(p) || a.istOrdner(p) || a.groesse(p) != inhalt(i).length()) soll("Info " + i, false, ""); }
            else { SafOrdner.Eintrag e = s.info(p); if (e == null || e.ordner || e.groesse != inhalt(i).length() || e.geaendert <= 0) soll("Info " + i, false, ""); } }
        soll(N + " Briefe nachsehen (Größe): keine Auflistung je Brief", r.auflistungen <= 2, r.auflistungen + " Auflistungen, " + r.einzelabfragen + " Einzelabfragen");

        // Nach der Übergabe räumt der Organizer Brief für Brief auf (arbeitEntfernen).
        r.nullen();
        for (int i = 11; i <= N; i++) { String p = "_Organizer-Arbeit/" + brief(i);
            if (alt) { if (a.gibtEs(p) && !a.istOrdner(p)) a.loeschen(p); } else { SafOrdner.Eintrag e = s.info(p); s.dateiLoeschen(p, e); } }
        soll("danach aufräumen: keine Auflistung je Brief", r.auflistungen <= 2, r.auflistungen + " Auflistungen für " + (N - 10) + " Briefe");
        List<String> rest = alt ? altListe(a, "_Organizer-Arbeit") : neuListe(s, "_Organizer-Arbeit");
        soll("Liste danach richtig: 10 Briefe und der Ordner", rest.size() == 11 && rest.equals(altListe(new SafAblage(r, baum), "_Organizer-Arbeit")), rest.size() + " Einträge");
        if (alt) { ende(); return; }

        // Gemerktes darf nie täuschen.
        String b1 = "_Organizer-Arbeit/" + brief(1), b2 = "_Organizer-Arbeit/" + brief(2);
        a.loeschen(b1); schreiben(r, arbeit, brief(1), "NEU geschrieben");
        soll("von außen ersetzt (gleicher Name, neue Kennung): der neue Inhalt kommt", new String(s.lesen(b1, 0, 100), StandardCharsets.UTF_8).equals("NEU geschrieben") && s.info(b1).groesse == 15, "");
        a.loeschen(b2);
        soll("von außen gelöscht: Lesen und Nachsehen melden „nicht gefunden“", fehler(() -> s.lesen(b2, 0, 5)).equals("FA_NICHT_GEFUNDEN") && s.info(b2) == null, fehler(() -> s.lesen(b2, 0, 5)));
        soll("fehlt / Ordner statt Datei / Datei statt Ordner", fehler(() -> s.lesen("_Organizer-Arbeit/fehlt.pdf", 0, 5)).equals("FA_NICHT_GEFUNDEN")
            && fehler(() -> s.lesen("_Organizer-Arbeit/Alte Briefe", 0, 5)).equals("FA_NICHT_GEFUNDEN") && fehler(() -> s.liste(b1)).equals("FA_NICHT_GEFUNDEN") && fehler(() -> s.liste("gibt es nicht")).equals("FA_NICHT_GEFUNDEN"), "");
        soll("unzulässige Pfade abgewiesen", fehler(() -> s.info("../x")).equals("TRESOR_PFAD") && fehler(() -> s.liste("_Organizer-Arbeit/..")).equals("TRESOR_PFAD") && fehler(() -> s.lesen("a:b", 0, 1)).equals("TRESOR_PFAD") && fehler(() -> s.info("a//b")).equals("TRESOR_PFAD"), "");
        schreiben(r, arbeit, "Nachzügler.pdf", "spät");
        soll("neu hinzugekommen: sofort gefunden", s.info("_Organizer-Arbeit/Nachzügler.pdf").groesse == 5, "");
        r.entfernen(arbeit);
        soll("ganzer Ordner gelöscht: „nicht gefunden“ statt leerer Liste", fehler(() -> s.liste("_Organizer-Arbeit")).equals("FA_NICHT_GEFUNDEN") && s.info(b1) == null, "");
        String neu = r.anlegen("wurzel", "vnd.android.document/directory", "_Organizer-Arbeit").id; schreiben(r, neu, brief(1), "wieder da");
        soll("Ordner neu angelegt: wird gefunden", s.liste("_Organizer-Arbeit").size() == 1 && new String(s.lesen(b1, 0, 100), StandardCharsets.UTF_8).equals("wieder da"), "");
        soll("einen Ordner löscht dateiLoeschen nie", fehler(() -> s.dateiLoeschen("_Organizer-Arbeit", s.info("_Organizer-Arbeit"))).equals("FA_NICHT_ERLAUBT") && s.info(b1) != null, "");
        ende();
    }
    static void ende() { System.out.println(rot == 0 ? "OK" : rot + " rot"); System.exit(rot == 0 ? 0 : 1); }
}
