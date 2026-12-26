package de.familyprojekt.familienakte;

import de.familyprojekt.tresor.Ablage;
import de.familyprojekt.tresor.Eintrag;
import de.familyprojekt.tresor.Fach;
import de.familyprojekt.tresor.Hauptordner;
import de.familyprojekt.tresor.Profile;
import de.familyprojekt.tresor.TresorOrdner;
import de.familyprojekt.tresor.Umzug;
import de.familyprojekt.tresor.Uebergaben;
import java.util.Map;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.List;

/** Familienakte-Anschluss an den unveränderten Pro-Kanon. Keine Ordnerwahl, kein Ersatzspeicher,
 * keine Hintergrundmigration. Einen neuen Tresor legt nur der ausdrücklich gewählte Ein-Schritt-Weg
 * {@link #einrichten} an (Klaus 2026-11-04: Familienakte darf einen neuen Tresor anlegen). Ein Adapter gehört genau zu einem freigegebenen Ort und einer Kennung.
 * Aufruf auf dem nativen Arbeits-Thread; Schlüssel bleiben nativ und werden beim Sperren verworfen. */
public final class ProTresorAdapter implements Closeable {
    public static final int MAX_BYTES = 20 * 1024 * 1024;
    /** 2.28.144 (Klaus, „Ein Arbeitsplatz“ 03.12.2026): ein NEUER gemeinsamer Tresor heißt immer so. Vorhandene mit anderem Namen
     * werden weiter am Inhalt erkannt. Der Kanon (Hauptordner.VORSCHLAG) bleibt byte-gleich; die Regel steht darum hier. */
    public static final String GEMEINSAM = "Family_Projekt_de";
    private static final String FACH = Fach.FAMILIENAKTE.slug;
    private final Ablage ablage;
    private final String kennung;
    private final TresorOrdner tresor;
    private boolean geschlossen;

    private ProTresorAdapter(Ablage ablage, TresorOrdner tresor) {
        this.ablage = ablage; this.tresor = tresor; this.kennung = tresor.id();
        // 2.28.145: ein halb geschriebenes Inhaltsverzeichnis darf auf den Stand davor zurückfallen. Nur erlaubt, weil jede Antwort die
        // Hinweise mitträgt (hinweise()) und die Oberfläche sie zeigt (app/tresor-befund.tsx) – nie still.
        tresor.heilenErlauben();
    }

    /** Text für jeden Passwort-Dialog nach einem falschen Passwort (neuer Versuch), sonst null. Liegt zusätzlich ein halb geschriebener
     * Passwort-Platz im Tresor, steht das dabei – sonst sähe ein beschädigter Tresor nur wie „falsches Passwort“ aus. */
    public static String nochmalText(Throwable e) {
        if (!(e instanceof IOException) || !"TRESOR_PASSWORT_FALSCH".equals(e.getMessage())) return null;
        return "Das Passwort passt nicht zu diesem Tresor. Es wurde nichts verändert. Bitte noch einmal eingeben."
            + (TresorOrdner.PasswortFalsch.mitHalbemPlatz(e) ? " Außerdem ist im Tresor ein Passwort-Eintrag unlesbar, weil das Speichern einmal unterbrochen wurde. Bist du sicher, dass das Passwort stimmt, versuche das vorherige oder den Ersatzschlüssel in Workflow PDF Pro." : "");
    }

    /** Öffnet ausschließlich einen vorhandenen Tresor. Auch ein leeres Ziel wird nie angelegt. */
    public static ProTresorAdapter oeffnen(Ablage ablage, String erwartet, CharSequence passwort) throws IOException {
        pruefeOrt(ablage, erwartet);
        return new ProTresorAdapter(ablage, TresorOrdner.oeffnen(ablage, Fach.FAMILIENAKTE_APP, passwort));
    }

    /** Gewählter Ordner VOR der Passwortfrage: nur der Ordner mit tresorordner.json ist ein Tresor.
     * Ein Unterordner (Verwaltung „Tresorordner“, ein Fach wie „Familienakte“ oder „Eingang-…“) wird
     * eigens benannt. Es wird nichts angelegt und nichts geschrieben. */
    public static void tresorOrdnerPruefen(Ablage ablage, String ordnerName, boolean elternIstTresor) throws IOException {
        if (TresorOrdner.vorhanden(ablage)) return;
        if (elternIstTresor || istTresorUnterordner(ordnerName)) throw new IOException("FA_TRESOR_UNTERORDNER");
        throw new IOException("FA_TRESOR_NICHT_VORHANDEN");
    }

    /** Ergebnis des Ein-Schritt-Wegs „Tresor einrichten – nur Speicher wählen“. */
    public static final class Einrichtung {
        public final ProTresorAdapter adapter;
        /** Hauptordner relativ zum gewählten Speicher ("" = der gewählte Ordner selbst). */
        public final String pfad;
        public final boolean angelegt;
        Einrichtung(ProTresorAdapter adapter, String pfad, boolean angelegt) { this.adapter = adapter; this.pfad = pfad; this.angelegt = angelegt; }
    }

    /** Vor jeder Passwortfrage, nur lesend: was liegt im gewählten Speicher? Ein Ordner IM Tresor (Fach, Eingang,
     * Verwaltung) und mehrere Tresore nebeneinander werden abgewiesen, bevor irgendetwas entsteht. */
    public static Hauptordner.Ergebnis einrichtenPruefen(Ablage gewaehlt, String ordnerName) throws IOException {
        Hauptordner.Ergebnis e = Hauptordner.suchen(gewaehlt, letzterTeil(ordnerName));
        if (e.gefunden()) return e;
        // Gerätetest 09.11.: ein selbst angelegter Ordner „Familienakte“ direkt im Speicher ist kein Fach eines Tresors.
        // Nur der Name passt, der Inhalt zeigt keinen Tresor und darüber liegt kein Ordner: darin entsteht ein neuer
        // Hauptordner („Family_Projekt_de“), nie der Tresor selbst unter dem Namen eines Fachs.
        if (nurNameWieFach(gewaehlt, ordnerName)) {
            Hauptordner.Ergebnis n = Hauptordner.suchen(gewaehlt, "");
            if (n.gefunden() || Hauptordner.ANLEGEN_DARIN.equals(n.art)) return n;
            if (Hauptordner.ANLEGEN_HIER.equals(n.art)) return Hauptordner.suchen(new MitPlatzhalter(gewaehlt), "");
        }
        if (Hauptordner.UNTERORDNER.equals(e.art) || istTresorUnterordner(ordnerName)) throw new IOException("FA_TRESOR_UNTERORDNER");
        if (Hauptordner.MEHRERE.equals(e.art)) throw new IOException("FA_TRESOR_MEHRERE");
        if (!e.anlegen()) throw new IOException("FA_TRESOR_ORDNER_" + e.art);
        // Bis 2.28.143 wurde jeder leere Ordner selbst zum Tresor (z. B. „Meine Familienakte“) – die anderen Pro-Apps fanden ihn nicht.
        // Jetzt nur der leere Ordner mit dem festen Namen; in jedem anderen entsteht „Family_Projekt_de“ darin.
        if (GEMEINSAM.equalsIgnoreCase(letzterTeil(ordnerName))) {
            if (Hauptordner.ANLEGEN_HIER.equals(e.art)) return e;
            throw new IOException("TRESOR_NAME_BELEGT"); // heißt so, hat Inhalt, aber keinen lesbaren Tresor: nie einen zweiten darunter
        }
        return Hauptordner.ANLEGEN_HIER.equals(e.art) ? Hauptordner.suchen(new MitPlatzhalter(gewaehlt), "") : e;
    }

    /** Hat diese Pro-App den Tresor schon benutzt? Nur an ihren eigenen Spuren in der Verwaltung (eigenes Fach, eigenes
     * Inhaltsverzeichnis) – sie entstehen nur, wenn die App selbst über ihre feste Verbindung hineinschreibt. „Übernommen“-Marken
     * zählen NICHT (Fund Private Akte 25.12.2026): sie holt Briefe auch einmalig aus einem fremden Tresor und hakt sie dort ab,
     * bleibt aber mit ihrem eigenen verbunden. Was die Akte für sie hineingelegt hat, zählt ebenso wenig. Nur lesend. */
    public synchronized boolean appBenutzt(String app) throws IOException {
        bereit();
        if (!Fach.APPS.contains(app)) throw new IOException("TRESOR_ZIEL_UNBEKANNT");
        for (Fach f : Fach.ALLE)
            if ((app.equals(f.besitzer) && tresor.fachBekannt(f.slug)) || ablage.istOrdner(TresorOrdner.VERWALTUNG + "/verzeichnis/" + f.slug + "/" + app)) return true;
        return false;
    }

    /**
     * Gefundener Tresor: nur mit dem Passwort öffnen (falsch → TRESOR_PASSWORT_FALSCH, nichts geschrieben).
     * Kein Tresor: Name und Passwortlänge zuerst prüfen, dann Hauptordner und Tresor anlegen (Fach „Familienakte“
     * entsteht beim ersten Ablegen). In beiden Fällen die Lies-mich-Datei, wenn sie fehlt.
     */
    public static Einrichtung einrichten(Ablage gewaehlt, Hauptordner.Ergebnis e, String neuerName, CharSequence passwort) throws IOException {
        if (e.gefunden()) {
            Ablage haupt = Hauptordner.ablage(gewaehlt, e, null);
            ProTresorAdapter p = oeffnen(haupt, TresorOrdner.kennung(haupt), passwort);
            liesMich(haupt);
            return new Einrichtung(p, e.pfad, false);
        }
        if (!e.anlegen()) throw new IOException("FA_TRESOR_ORDNER_" + e.art);
        if (passwort == null || Character.codePointCount(passwort, 0, passwort.length()) < TresorOrdner.MIN_PASSWORT)
            throw new IOException("TRESOR_PASSWORT_KURZ");
        String name = Hauptordner.ANLEGEN_DARIN.equals(e.art) ? Hauptordner.name(neuerName == null || neuerName.trim().isEmpty() ? GEMEINSAM : neuerName) : "";
        Ablage haupt = Hauptordner.ablage(gewaehlt, e, name);
        String id;
        try (TresorOrdner t = TresorOrdner.anlegen(haupt, Fach.FAMILIENAKTE_APP, passwort)) { id = t.id(); }
        ProTresorAdapter p = oeffnen(haupt, id, passwort);
        liesMich(haupt);
        return new Einrichtung(p, name, true);
    }

    private static void liesMich(Ablage haupt) {
        try { Hauptordner.liesMichAnlegen(haupt); } catch (IOException zusatz) { /* Lies-mich ist ein Zusatz, kein Grund zum Abbruch */ }
    }

    /** Name wie ein Fach („Familienakte“ …), aber direkt im Gerätespeicher („Gerät/Familienakte“) und ohne Tresor-Spuren
     * im Inhalt. Die oberste Ebene des Gerätespeichers kann Android (ab 11) nicht freigeben, also liegt dort nie ein Tresor,
     * dessen Fach das sein könnte. SD-Karte/USB (Tresor direkt im obersten Ordner möglich), tiefere Ordner, Eingänge und
     * die Verwaltung bleiben abgewiesen. */
    static boolean nurNameWieFach(Ablage gewaehlt, String ordnerName) throws IOException {
        if (ordnerName == null) return false;
        String n = ordnerName.replace('\\', '/');
        while (n.endsWith("/")) n = n.substring(0, n.length() - 1);
        if (!n.startsWith("Gerät/") || n.indexOf('/', 6) >= 0) return false;
        String name = n.substring(6).trim();
        boolean fach = false;
        for (Fach f : Fach.ALLE) if (f.empfaenger == null && name.equalsIgnoreCase(f.ordner)) fach = true;
        return fach && !Hauptordner.UNTERORDNER.equals(Hauptordner.suchen(gewaehlt, "").art);
    }

    /** Nur zum Lesen für {@link Hauptordner#suchen}: lässt einen leeren Ordner belegt aussehen, damit dort ein eigener
     * Hauptordner entsteht. Ein Eintrag mit Steuerzeichen, den es auf keinem Datenträger geben kann; sonst alles durchgereicht. */
    static final class MitPlatzhalter implements Ablage {
        static final String PLATZ = "\u0000platz";
        private final Ablage a;
        MitPlatzhalter(Ablage a) { this.a = a; }
        @Override public List<String> liste(String o) throws IOException { List<String> l = new ArrayList<>(a.liste(o)); if (o.isEmpty()) l.add(PLATZ); return l; }
        @Override public boolean gibtEs(String p) throws IOException { return !p.startsWith(PLATZ) && a.gibtEs(p); }
        @Override public boolean istOrdner(String p) throws IOException { return !p.startsWith(PLATZ) && a.istOrdner(p); }
        @Override public void ordner(String p) throws IOException { throw new IOException("TRESOR_NUR_LESEN"); }
        @Override public byte[] lesen(String p, int g) throws IOException { return a.lesen(p, g); }
        @Override public java.io.OutputStream neu(String p) throws IOException { throw new IOException("TRESOR_NUR_LESEN"); }
        @Override public Kanal kanal(String p) throws IOException { return a.kanal(p); }
        @Override public long groesse(String p) throws IOException { return a.groesse(p); }
        @Override public void loeschen(String p) throws IOException { throw new IOException("TRESOR_NUR_LESEN"); }
    }

    static String letzterTeil(String ordnerName) {
        if (ordnerName == null) return "";
        String n = ordnerName.replace('\\', '/');
        while (n.endsWith("/")) n = n.substring(0, n.length() - 1);
        return n.substring(n.lastIndexOf('/') + 1).trim();
    }

    /** Letzter Pfadteil eines Anzeigenamens wie „SD/USB (1234-5678)/Hauptablage/Familienakte“. */
    public static boolean istTresorUnterordner(String ordnerName) {
        if (ordnerName == null) return false;
        String n = ordnerName.replace('\\', '/');
        while (n.endsWith("/")) n = n.substring(0, n.length() - 1);
        n = n.substring(n.lastIndexOf('/') + 1).trim();
        if (n.isEmpty()) return false;
        if (n.equalsIgnoreCase(TresorOrdner.VERWALTUNG) || n.equalsIgnoreCase("verzeichnis") || n.equalsIgnoreCase("Uebergaben")) return true;
        for (Fach f : Fach.ALLE) if (n.equalsIgnoreCase(f.ordner)) return true;
        return n.regionMatches(true, 0, "Eingang-", 0, 8);
    }

    private static void pruefeOrt(Ablage ablage, String erwartet) throws IOException {
        if (erwartet == null || erwartet.isEmpty() || !erwartet.equals(TresorOrdner.kennung(ablage)))
            throw new IOException("FA_TRESOR_FREMDE_KENNUNG");
        if (ablage.gibtEs(Umzug.VERMERK)) throw new IOException("FA_TRESOR_UMGEZOGEN");
    }

    private void bereit() throws IOException {
        if (geschlossen) throw new IOException("FA_TRESOR_GESPERRT");
        // Auch nach dem Öffnen: entfernte Karte, ausgetauschter Kopf oder Umzugsvermerk nicht übergehen.
        pruefeOrt(ablage, kennung);
    }

    public String kennung() { return kennung; }

    /** Für JEDE Antwort an die Oberfläche: welche Inhaltsverzeichnisse unlesbar waren oder beiseiteliegen. Leer = nichts gewesen. */
    public synchronized List<Map<String, Object>> hinweise() {
        if (geschlossen) return new ArrayList<>();
        List<Map<String, Object>> aus = new ArrayList<>();
        for (Map<String, Object> h : tresor.alleHinweise()) { Map<String, Object> m = new java.util.LinkedHashMap<>(h); m.put("tresor", kennung); aus.add(m); }
        return aus;
    }

    /** Dateien ohne Eintrag in den Übergabefächern, in denen ein eigenes Inhaltsverzeichnis unlesbar war oder ist. Nur nennen: Eingetragen
     * wird eine Datei allein durch erneutes Senden aus dem eigenen Ausgang, gelöscht wird nie etwas. */
    public synchronized List<Map<String, Object>> ohneEintrag() throws IOException {
        bereit();
        List<Map<String, Object>> aus = new ArrayList<>();
        for (Fach f : Fach.ALLE) {
            if (!f.istUebergabe() || !f.darfSchreiben(Fach.FAMILIENAKTE_APP) || !tresor.fachBekannt(f.slug) || !tresor.hatBeiseite(f.slug)) continue;
            for (Map<String, Object> d : tresor.ohneEintrag(f.slug)) {
                Map<String, Object> m = new java.util.LinkedHashMap<>(d); m.put("ziel", f.empfaenger); m.put("ordner", f.ordner); aus.add(m);
            }
        }
        return aus;
    }

    public synchronized List<Eintrag> dokumente() throws IOException {
        bereit();
        return new ArrayList<>(tresor.verzeichnis(FACH));
    }

    private static String dokumentPfad(String dokumentId) throws IOException { return dokumentPfad(dokumentId, ""); }

    /** B11 (10.12.2026): Unterordner je Bereich im Klartext, z. B. „Gesundheit & Pflege“ oder „Fahrzeuge/Auto“ (Regel in
     * lib/tresor-ordner.ts): höchstens zwei Teile zu je 1–60 Zeichen, nichts, was ein Dateisystem nicht verträgt
     * (&lt; &gt; : " / \\ | ? *, Steuerzeichen, Punkt/Leerzeichen am Rand, Gerätenamen wie CON/NUL). */
    static String ordnerPruefen(String ordner) throws IOException {
        if (ordner == null || ordner.isEmpty()) return "";
        String[] teile = ordner.split("/", -1);
        if (teile.length > 2) throw new IOException("FA_DOKUMENT_ORDNER_UNGUELTIG");
        for (String t : teile)
            if (t.isEmpty() || t.length() > 60 || t.matches(".*[<>:\"\\\\|?*\\p{Cntrl}].*") || t.matches("^[\\s.].*|.*[\\s.]$")
                || t.matches("(?i)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\\..*)?"))
                throw new IOException("FA_DOKUMENT_ORDNER_UNGUELTIG");
        return ordner;
    }

    private static String dokumentPfad(String dokumentId, String ordner) throws IOException {
        if (dokumentId == null || !dokumentId.matches("[A-Za-z0-9_-]{1,80}"))
            throw new IOException("FA_DOKUMENT_KENNUNG_UNGUELTIG");
        String o = ordnerPruefen(ordner);
        return "Dokumente/" + (o.isEmpty() ? "" : o + "/") + dokumentId + "/";
    }

    /** Für Migration nur EIN ausgewähltes Original. Aufrufer behält die Quelle bis zur eigenen
     * dauerhaften Registerbestätigung. Wiederholung nach Abbruch verwendet dieselbe Fassung. */
    public synchronized Eintrag ablegen(String dokumentId, String name, String mime, long datum, InputStream quelle) throws IOException {
        return ablegen(dokumentId, name, mime, datum, quelle, "");
    }

    /** Wie oben, mit Kurzfassung für das gemeinsame Inhaltsverzeichnis (Titel, Bereich, Datum, Textanfang; der
     * Kanon kürzt auf Eintrag.AUSZUG_MAX). Damit finden die anderen Pro-Apps mit „Überall suchen“ mehr als den Dateinamen.
     * Die Kurzfassung baut die Oberfläche (lib/tresor-kurzfassung.ts); Gesundheitsunterlagen tragen dort keinen Text. */
    public synchronized Eintrag ablegen(String dokumentId, String name, String mime, long datum, InputStream quelle, String auszug) throws IOException {
        return ablegen(dokumentId, name, mime, datum, quelle, auszug, "");
    }

    /** Wie oben, im Unterordner des Bereichs (leer = wie bisher direkt unter „Dokumente/“). Gelesen wird weiter über die Eintragskennung. */
    public synchronized Eintrag ablegen(String dokumentId, String name, String mime, long datum, InputStream quelle, String auszug, String ordner) throws IOException {
        bereit();
        String pfad = dokumentPfad(dokumentId, ordner);
        if (name == null || name.isEmpty() || name.length() > Eintrag.NAME_MAX || mime == null || mime.length() > 200 || datum < 0)
            throw new IOException("FA_DOKUMENT_METADATEN_UNGUELTIG");
        byte[] bytes;
        try (InputStream in = quelle) { bytes = begrenztLesen(in); }
        String summe = sha256(bytes);
        for (Eintrag e : tresor.eigenesVerzeichnis(FACH)) {
            if (e.verweis.startsWith(pfad) && e.sha256.equals(summe) && e.name.equals(name) && e.art.equals(mime) && e.datum == datum) {
                // Kein Erfolg allein aufgrund der Metadaten: bestehende Originalbytes erneut prüfen.
                lesen(e.id);
                return e;
            }
        }
        if (!tresor.fachBekannt(FACH) && hatVerschluesseltes(Fach.FAMILIENAKTE.ordner, 20)) throw new IOException("TRESOR_FACH_SCHLUESSEL_FEHLT");
        // Kanon schreibt verschlüsselt, liest zur Probe zurück und bestätigt erst sein Verzeichnis.
        return tresor.ablegen(FACH, pfad.substring(0, pfad.length() - 1), name, mime, datum,
            new ByteArrayInputStream(bytes), auszug == null ? "" : auszug);
    }

    /** Fehlt der Schlüssel des eigenen Fachs, legt der Kanon nur in ein leeres einen neuen. Er erkennt „.fpt“; „.pbv“ (Format von Private Brain) sieht er nicht –
     * die Akte schreibt es nie, aber ein neuer Schlüssel daneben wäre auch dann falsch. Nur beim allerersten Ablegen in ein Fach gefragt. */
    private boolean hatVerschluesseltes(String ordner, int tiefe) throws IOException {
        for (String n : ablage.liste(ordner)) {
            if (n.toLowerCase(java.util.Locale.ROOT).contains(".pbv")) return true;
            if (tiefe > 0 && n.indexOf(':') < 0 && n.indexOf('\\') < 0 && ablage.istOrdner(ordner + "/" + n) && hatVerschluesseltes(ordner + "/" + n, tiefe - 1)) return true;
        }
        return false;
    }

    public synchronized byte[] lesen(String eintragId) throws IOException {
        bereit();
        Eintrag gefunden = null;
        for (Eintrag e : tresor.verzeichnis(FACH)) if (e.id.equals(eintragId)) { gefunden = e; break; }
        if (gefunden == null) throw new IOException("FA_DOKUMENT_FEHLT");
        if (!"fpt1".equals(gefunden.verschluesselung)) throw new IOException("FA_DOKUMENT_FREMDES_FORMAT");
        if (gefunden.groesse > MAX_BYTES) throw new IOException("FA_DOKUMENT_ZU_GROSS");
        byte[] bytes;
        try (InputStream in = tresor.oeffnen(FACH, gefunden)) { bytes = begrenztLesen(in); }
        if (bytes.length != gefunden.groesse || !sha256(bytes).equals(gefunden.sha256))
            throw new IOException("FA_DOKUMENT_PRUEFSUMME");
        return bytes;
    }

    public synchronized Eintrag uebergabeSenden(String ziel,String id,String dokumentId,String bezug,String name,String mime,InputStream quelle) throws IOException {
        bereit(); return new Uebergaben(tresor).senden(ziel,id,dokumentId,bezug,name,mime,quelle);
    }
    public synchronized List<Map<String,Object>> uebergabeEingang() throws IOException {
        bereit(); return new Uebergaben(tresor).offen();
    }
    public synchronized Map<String,Object> uebergabeBeschreibung(String eintragId) throws IOException {
        bereit(); return new Uebergaben(tresor).beschreibung(eintragId);
    }
    public synchronized byte[] uebergabeLesen(String eintragId) throws IOException {
        bereit(); return new Uebergaben(tresor).lesen(eintragId);
    }
    /** 2.28.144: eine selbst gesendete Übergabe noch einmal lesen (ein Brief wurde weitergegeben, hier aber nicht abgelegt). Nur Einträge, die diese App
     * geschrieben hat, im Fach der Ziel-App; geprüft gegen Länge und Prüfsumme. Marken bleiben unberührt. */
    public synchronized byte[] uebergabeGesendetLesen(String ziel,String eintragId) throws IOException {
        bereit(); String fach = Uebergaben.eingang(ziel).slug;
        for (Eintrag e : tresor.eigenesVerzeichnis(fach)) if (e.id.equals(eintragId)) {
            if (!"fpt1".equals(e.verschluesselung)) throw new IOException("FA_DOKUMENT_FREMDES_FORMAT");
            if (e.groesse > MAX_BYTES) throw new IOException("FA_DOKUMENT_ZU_GROSS");
            byte[] bytes; try (InputStream in = tresor.oeffnen(fach, e)) { bytes = begrenztLesen(in); }
            if (bytes.length != e.groesse || !sha256(bytes).equals(e.sha256)) throw new IOException("FA_DOKUMENT_PRUEFSUMME");
            return bytes;
        }
        throw new IOException("FA_DOKUMENT_FEHLT");
    }
    public synchronized void uebergabeQuittieren(String eintragId,String sha256) throws IOException {
        bereit(); new Uebergaben(tresor).quittieren(eintragId,sha256);
    }
    public synchronized boolean uebergabeStand(String ziel,String eintragId) throws IOException {
        bereit(); return new Uebergaben(tresor).bestaetigt(ziel,eintragId);
    }

    /** Profile für die Maske (Plan Pseudonymisieren, Stufe C): eigene Profil-Datei als neue Fassung im gemeinsamen Fach „profile“.
     * Inhalt ist das JSON aus lib/maske-profil.ts (Nummern nur als Fingerabdruck); der Kanon verschlüsselt wie jedes Fach. */
    public synchronized Eintrag profilSchreiben(String text) throws IOException {
        bereit();
        if (text == null || text.isEmpty()) throw new IOException("TRESOR_PROFIL_GROESSE");
        return new Profile(tresor).schreiben(text.getBytes(java.nio.charset.StandardCharsets.UTF_8), System.currentTimeMillis());
    }

    /** Neueste Profil-Datei je Pro-App (eigene zuerst): schreiber, datum, sha256 und text – oder fehler. */
    public synchronized List<Map<String, Object>> profilLesen() throws IOException {
        bereit();
        List<Map<String, Object>> aus = new ArrayList<>();
        for (Profile.Stand s : new Profile(tresor).lesen()) {
            Map<String, Object> m = new java.util.LinkedHashMap<>();
            m.put("schreiber", s.schreiber); m.put("datum", s.datum); m.put("sha256", s.sha256);
            byte[] b = s.daten();
            if (b != null) m.put("text", new String(b, java.nio.charset.StandardCharsets.UTF_8)); else m.put("fehler", s.fehler);
            aus.add(m);
        }
        return aus;
    }

    private static byte[] begrenztLesen(InputStream in) throws IOException {
        if (in == null) throw new IOException("FA_DOKUMENT_FEHLT");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] puffer = new byte[64 * 1024];
        int n;
        while ((n = in.read(puffer)) != -1) {
            if (n > MAX_BYTES - out.size()) throw new IOException("FA_DOKUMENT_ZU_GROSS");
            out.write(puffer, 0, n);
        }
        return out.toByteArray();
    }

    private static String sha256(byte[] bytes) {
        try {
            byte[] summe = MessageDigest.getInstance("SHA-256").digest(bytes);
            StringBuilder s = new StringBuilder();
            for (byte b : summe) s.append(String.format(java.util.Locale.ROOT, "%02x", b & 255));
            return s.toString();
        } catch (NoSuchAlgorithmException unmoeglich) { throw new IllegalStateException(unmoeglich); }
    }

    @Override public synchronized void close() { geschlossen = true; tresor.close(); }
}
