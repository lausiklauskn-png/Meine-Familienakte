package de.familyprojekt.familienakte;

import de.familyprojekt.tresor.*;
import java.io.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/** Echte JVM-Dateien und echte Kanon-Kryptografie; ausschließlich erfundene Originale.
 * Ohne Testbibliothek lokal ausführbar, derselbe Lauf wird in der CI verlangt. */
public final class ProTresorAdapterProbe {
    static final class Schreibgesperrt implements Ablage {
        final Ablage basis;
        Schreibgesperrt(Ablage basis) { this.basis = basis; }
        public List<String> liste(String p) throws IOException { return basis.liste(p); }
        public boolean gibtEs(String p) throws IOException { return basis.gibtEs(p); }
        public boolean istOrdner(String p) throws IOException { return basis.istOrdner(p); }
        public void ordner(String p) throws IOException { basis.ordner(p); }
        public byte[] lesen(String p, int n) throws IOException { return basis.lesen(p, n); }
        public OutputStream neu(String p) throws IOException { throw new IOException("Probe: Speicher voll oder schreibgeschützt"); }
        public Kanal kanal(String p) throws IOException { return basis.kanal(p); }
        public long groesse(String p) throws IOException { return basis.groesse(p); }
        public void loeschen(String p) throws IOException { throw new IOException("Probe: schreibgeschützt"); }
    }
    interface Aktion { void run() throws Exception; }
    static void pruefe(boolean ok, String was) { if (!ok) throw new AssertionError(was); }
    static void fehler(String code, Aktion a) throws Exception {
        try { a.run(); } catch (IOException e) { pruefe(e.getMessage().contains(code), code + ": " + e); return; }
        throw new AssertionError(code + " wurde übergangen");
    }
    static Map<String, String> bestand(Path p) throws Exception {
        Map<String, String> out = new TreeMap<>();
        try (var files = Files.walk(p)) {
            for (Path f : files.filter(Files::isRegularFile).toList())
                out.put(p.relativize(f).toString(), HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(f))));
        }
        return out;
    }
    static Map<String, String> bestandOhne(Path p, String ordner) throws Exception {
        Map<String, String> out = bestand(p); out.keySet().removeIf(k -> k.startsWith(ordner + "/")); return out;
    }
    static ByteArrayInputStream quelle(byte[] b) { return new ByteArrayInputStream(b); }
    /** Wie nach einem harten Ende bis 2.28.144: der neueste Stand des eigenen Inhaltsverzeichnisses ist nur halb geschrieben. */
    static Path halbSchreiben(Path tresor, String fach) throws Exception {
        try (var l = Files.list(tresor.resolve(TresorOrdner.VERWALTUNG + "/verzeichnis/" + fach + "/" + Fach.FAMILIENAKTE_APP))) {
            Path neu = l.filter(p -> p.getFileName().toString().startsWith("v-")).max(Comparator.comparing(p -> p.getFileName().toString())).orElseThrow();
            byte[] b = Files.readAllBytes(neu); Files.write(neu, Arrays.copyOf(b, b.length / 2)); return neu;
        }
    }
    static Eintrag brief(ProTresorAdapter p, int n) throws Exception {
        return p.uebergabeSenden(Fach.PRIVATE_AKTE_APP, "brief-" + n, "dok-" + n, "", "Brief " + n + ".pdf", "application/pdf", quelle(("Erfundener Brief " + n).getBytes(StandardCharsets.UTF_8)));
    }
    static void nichtsWeg(Map<String, String> vorher, Path tresor) throws Exception {
        Map<String, String> jetzt = bestand(tresor);
        for (var e : vorher.entrySet()) if (!e.getKey().startsWith(TresorOrdner.VERWALTUNG)) pruefe(e.getValue().equals(jetzt.get(e.getKey())), "Datei fehlt oder ist verändert: " + e.getKey());
    }
    /** 2.28.145: ein in 2.28.144 beschädigtes Fach geht nach dem Update wieder auf – nichts fehlt, nichts doppelt, nie still. */
    static void halberStand(Path root) throws Exception {
        String zugang = UUID.randomUUID().toString(), id, eingang = Uebergaben.eingang(Fach.PRIVATE_AKTE_APP).slug, eigen = Fach.FAMILIENAKTE.slug;
        Path ort = Files.createDirectory(root.resolve("halber-stand")); DateiAblage a = new DateiAblage(ort.toFile());
        try (TresorOrdner t = TresorOrdner.anlegen(a, Fach.WORKFLOW_PDF_APP, zugang)) { id = t.id(); }
        Eintrag drei, dok3; byte[] inhalt = "Erfundenes Original 3".getBytes(StandardCharsets.UTF_8);
        try (ProTresorAdapter p = ProTresorAdapter.oeffnen(a, id, zugang)) {
            brief(p, 1); brief(p, 2); drei = brief(p, 3);
            for (int n = 1; n < 3; n++) p.ablegen("dok-" + n, "Original " + n + ".pdf", "application/pdf", n, quelle(("Erfundenes Original " + n).getBytes(StandardCharsets.UTF_8)));
            dok3 = p.ablegen("dok-3", "Original 3.pdf", "application/pdf", 3, quelle(inhalt));
            pruefe(p.hinweise().isEmpty() && p.ohneEintrag().isEmpty(), "Hinweis ohne Anlass");
        }
        // Falsches Passwort = neuer Versuch; liegt ein halber Passwort-Platz im Tresor, steht das dabei. Das richtige öffnet trotzdem.
        String ohnePlatz = null, mitPlatz = null; try { ProTresorAdapter.oeffnen(a, id, "Falsches Kennwort 9"); } catch (IOException e) { ohnePlatz = ProTresorAdapter.nochmalText(e); }
        Path platz; try (var l = Files.list(ort.resolve(TresorOrdner.VERWALTUNG))) { platz = l.filter(p -> p.getFileName().toString().startsWith("kennwort-")).findFirst().orElseThrow(); }
        byte[] ganz = Files.readAllBytes(platz); Files.write(platz.resolveSibling("kennwort-" + UUID.randomUUID() + ".json"), Arrays.copyOf(ganz, ganz.length / 2));
        try { ProTresorAdapter.oeffnen(a, id, "Falsches Kennwort 9"); } catch (IOException e) { mitPlatz = ProTresorAdapter.nochmalText(e); }
        pruefe(ohnePlatz != null && !ohnePlatz.contains("unlesbar") && mitPlatz != null && mitPlatz.contains("unlesbar") && ProTresorAdapter.nochmalText(new IOException("TRESOR_BESCHAEDIGT")) == null, "Text nach falschem Passwort: " + ohnePlatz + " / " + mitPlatz);
        // Die Private Akte hat Brief 3 schon übernommen, bevor das Verzeichnis kaputtging.
        try (TresorOrdner pa = TresorOrdner.oeffnen(a, Fach.PRIVATE_AKTE_APP, zugang)) { new Uebergaben(pa).quittieren(drei.id, drei.sha256); }
        halbSchreiben(ort, eingang); halbSchreiben(ort, eigen);
        Map<String, String> kaputt = bestand(ort);
        // Gegenprobe: ohne das Einschalten bleiben beide Fächer zu – so war es in 2.28.144.
        try (TresorOrdner alt = TresorOrdner.oeffnen(a, Fach.FAMILIENAKTE_APP, zugang)) {
            fehler("TRESOR_BESCHAEDIGT", () -> alt.verzeichnis(eingang)); fehler("TRESOR_BESCHAEDIGT", () -> alt.eigenesVerzeichnis(eigen));
        }
        try (ProTresorAdapter p = ProTresorAdapter.oeffnen(a, id, zugang)) {
            pruefe(p.dokumente().size() == 2, "Die Originale vor dem Abbruch sind wieder da");
            List<Map<String, Object>> h = p.hinweise();
            pruefe(h.size() == 2 && h.stream().allMatch(x -> "abgeschnitten".equals(x.get("art")) && id.equals(x.get("tresor")) && Fach.FAMILIENAKTE_APP.equals(x.get("schreiber"))), "Beide Rückfälle werden gemeldet: " + h);
            List<Map<String, Object>> ohne = p.ohneEintrag();
            pruefe(ohne.size() == 1 && Fach.PRIVATE_AKTE_APP.equals(ohne.get(0).get("ziel")) && drei.verweis.equals(ohne.get(0).get("verweis")) && Boolean.TRUE.equals(ohne.get(0).get("quittiert")), "Brief 3 wird genannt: " + ohne);
            pruefe(kaputt.equals(bestand(ort)), "Lesen und Nennen verändert nichts");
            Eintrag wieder = p.ablegen("dok-3", "Original 3.pdf", "application/pdf", 3, quelle(inhalt));
            pruefe(Arrays.equals(inhalt, p.lesen(wieder.id)) && p.dokumente().size() == 3, "Original 3 steht genau einmal im Verzeichnis");
            pruefe(p.dokumente().stream().noneMatch(e -> e.id.equals(dok3.id)) || wieder.id.equals(dok3.id), "Original 3 doppelt");
            brief(p, 4);
            Eintrag nochmal = brief(p, 3);
            pruefe(nochmal.id.equals(drei.id) && brief(p, 3).id.equals(drei.id), "Noch einmal gesendet: dieselbe Datei, dieselbe Kennung");
            pruefe(p.ohneEintrag().isEmpty(), "Nichts mehr ohne Eintrag");
            nichtsWeg(kaputt, ort);
        }
        try (TresorOrdner pa = TresorOrdner.oeffnen(a, Fach.PRIVATE_AKTE_APP, zugang)) {
            List<String> namen = new ArrayList<>(); for (Map<String, Object> m : new Uebergaben(pa).offen()) namen.add((String) ((Map<?, ?>) m.get("vertrag")).get("name"));
            Collections.sort(namen);
            pruefe(namen.equals(List.of("Brief 1.pdf", "Brief 2.pdf", "Brief 4.pdf")), "Die Private Akte bekommt nichts doppelt: " + namen);
            pruefe(pa.verzeichnis(eingang).size() == 4, "Im Fach stehen genau vier Briefe");
        }
        // Endete die App, bevor der Hinweis zu sehen war, kommt er beim nächsten Öffnen wieder.
        try (ProTresorAdapter p = ProTresorAdapter.oeffnen(a, id, zugang)) { pruefe(p.hinweise().size() == 2 && p.hinweise().stream().allMatch(x -> Boolean.TRUE.equals(x.get("beiseite"))), "Hinweis geht nicht verloren"); }
        System.out.println("Halbes Inhaltsverzeichnis aus 2.28.144: beide Fächer wieder offen, gemeldet, nichts fehlt, nichts doppelt; Gegenprobe ohne Heilen bleibt zu grün");
    }
    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("fa-pro-probe-");
        // Zufälliger Wegwerfzugang; nie echte Kennwörter oder Nutzerdaten.
        String zugang = UUID.randomUUID().toString();
        try {
            Path alt = Files.createDirectory(root.resolve("original")), kopie = root.resolve("kopie");
            DateiAblage a = new DateiAblage(alt.toFile());
            byte[] original = "Erfundener Brief für die Familie Beispiel".getBytes(StandardCharsets.UTF_8);
            String id;
            try (TresorOrdner t = TresorOrdner.anlegen(a, Fach.WORKFLOW_PDF_APP, zugang)) {
                id = t.id();
                t.ablegen(Fach.WORKFLOW_PDF.slug, "", "Erfunden.txt", "text/plain", 1, quelle(original), "");
            }
            // Ordnerwahl vor der Passwortfrage: nur der Ordner mit tresorordner.json, Unterordner eigens benannt, nichts angelegt.
            ProTresorAdapter.tresorOrdnerPruefen(a, "SD/USB (1234-5678)/Privat Brain Pro Hauptablageordner", false);
            Path leer = Files.createDirectory(root.resolve("leer"));
            fehler("FA_TRESOR_NICHT_VORHANDEN", () -> ProTresorAdapter.tresorOrdnerPruefen(new DateiAblage(leer.toFile()), "SD/USB (1234-5678)/Alter Ablageordner", false));
            for (String unter : List.of("SD/USB (1234-5678)/Hauptablage/Tresorordner", "Gerät/Hauptablage/Familienakte", "Eingang-Familienakte", "Hauptablage/Workflow PDF Pro/"))
                fehler("FA_TRESOR_UNTERORDNER", () -> ProTresorAdapter.tresorOrdnerPruefen(new DateiAblage(leer.toFile()), unter, false));
            fehler("FA_TRESOR_UNTERORDNER", () -> ProTresorAdapter.tresorOrdnerPruefen(new DateiAblage(leer.toFile()), "Irgendwas", true));
            pruefe(bestand(leer).isEmpty() && !Files.exists(leer.resolve(TresorOrdner.KOPF)), "Falsche Ordnerwahl legt Dateien oder einen Tresor an");
            Map<String, String> unveraendert = bestand(alt);
            Umzug.kopieren(a, new DateiAblage(kopie.toFile()), null);
            DateiAblage k = new DateiAblage(kopie.toFile());
            Map<String, String> vorOeffnen = bestand(kopie);
            fehler("TRESOR", () -> ProTresorAdapter.oeffnen(k, id, UUID.randomUUID().toString()));
            fehler("FA_TRESOR_FREMDE_KENNUNG", () -> ProTresorAdapter.oeffnen(k, "fremd", zugang));
            pruefe(vorOeffnen.equals(bestand(kopie)), "Fehlversuch verändert vorhandene Dateien");
            Eintrag e;
            try (ProTresorAdapter p = ProTresorAdapter.oeffnen(k, id, zugang)) {
                pruefe(p.dokumente().isEmpty(), "Fremdes Fach als eigener Bestand");
                e = p.ablegen("dokument-1", "Original.txt", "text/plain", 2, quelle(original));
                pruefe(Arrays.equals(original, p.lesen(e.id)), "Originalbytes");
                Eintrag doppelt = p.ablegen("dokument-1", "Original.txt", "text/plain", 2, quelle(original));
                pruefe(e.id.equals(doppelt.id) && p.dokumente().size() == 1, "Wiederholung erzeugt Duplikat");
                Eintrag fassung = p.ablegen("dokument-1", "Original.txt", "text/plain", 2, quelle(new byte[] {7, 8}));
                pruefe(!fassung.id.equals(e.id) && Arrays.equals(original, p.lesen(e.id)), "Neue Fassung ersetzt Original");
                // B11: Unterordner je Bereich – liegt dort, ist über die Kennung lesbar, Wiederholung ohne Duplikat
                Eintrag auto = p.ablegen("dokument-auto", "Fahrzeugschein.pdf", "application/pdf", 3, quelle(original), "", "Fahrzeuge/Auto");
                pruefe(auto.verweis.startsWith("Dokumente/Fahrzeuge/Auto/dokument-auto/") && Files.exists(kopie.resolve(Fach.FAMILIENAKTE.ordner).resolve(auto.verweis)), "Unterordner je Bereich: " + auto.verweis);
                pruefe(Arrays.equals(original, p.lesen(auto.id)), "Unterordner: Originalbytes");
                pruefe(auto.id.equals(p.ablegen("dokument-auto", "Fahrzeugschein.pdf", "application/pdf", 3, quelle(original), "", "Fahrzeuge/Auto").id), "Unterordner: Wiederholung erzeugt Duplikat");
                Eintrag gesund = p.ablegen("dokument-g", "Befund.pdf", "application/pdf", 3, quelle(original), "", "Gesundheit & Pflege");
                pruefe(gesund.verweis.startsWith("Dokumente/Gesundheit & Pflege/dokument-g/") && Files.exists(kopie.resolve(Fach.FAMILIENAKTE.ordner).resolve(gesund.verweis)), "Unterordner im Klartext: " + gesund.verweis);
                pruefe(p.ablegen("dokument-k", "R.pdf", "application/pdf", 3, quelle(original), "", "Einkäufe, Rechnungen & Garantien").verweis.startsWith("Dokumente/Einkäufe, Rechnungen & Garantien/"), "Komma und Umlaut im Ordnernamen");
                for (String boese : List.of("../fremd", "a/b/c", ".versteckt", "a:b", "/a", "a/", "Fahrzeuge/../x", "a?b", "x.", " x", "CON", "a\\b", "a\u0001b"))
                    fehler("FA_DOKUMENT_ORDNER_UNGUELTIG", () -> p.ablegen("dokument-x", "X", "text/plain", 3, quelle(original), "", boese));
                Map<String, String> vorGrenze = bestand(kopie);
                fehler("FA_DOKUMENT_ZU_GROSS", () -> p.ablegen("gross", "Gross.bin", "application/octet-stream", 3,
                    new ByteArrayInputStream(new byte[ProTresorAdapter.MAX_BYTES + 1])));
                fehler("FA_DOKUMENT_KENNUNG_UNGUELTIG", () -> p.ablegen("../fremd", "X", "text/plain", 3, quelle(original)));
                fehler("Abbruch", () -> p.ablegen("abbruch", "X", "text/plain", 3, new InputStream() {
                    public int read() throws IOException { throw new IOException("Abbruch"); }
                }));
                pruefe(vorGrenze.equals(bestand(kopie)), "Abgelehnte Eingaben verändern Bestand");
                pruefe(unveraendert.equals(bestand(alt)), "Migration verändert Quelle");
                for (var f : vorOeffnen.entrySet()) pruefe(f.getValue().equals(bestand(kopie).get(f.getKey())), "Fremdes Original verändert");
            }
            Map<String, String> vorSchreibfehler = bestand(kopie);
            try (ProTresorAdapter gesperrt = ProTresorAdapter.oeffnen(new Schreibgesperrt(k), id, zugang)) {
                fehler("Speicher voll", () -> gesperrt.ablegen("schreibfehler", "Neu.txt", "text/plain", 4, quelle(original)));
            }
            pruefe(vorSchreibfehler.equals(bestand(kopie)), "Schreibfehler verliert Bestand");
            try (ProTresorAdapter neu = ProTresorAdapter.oeffnen(k, id, zugang)) {
                pruefe(Arrays.equals(original, neu.lesen(e.id)), "Neustart verliert Original");
                // „Rückweg“: Original im gemeinsamen Format mit dem kanonischen Leser lesbar.
                try (TresorOrdner fremd = TresorOrdner.oeffnen(k, Fach.BOOKLEDGER_APP, zugang);
                     InputStream in = fremd.oeffnen(Fach.FAMILIENAKTE.slug, e)) {
                    pruefe(Arrays.equals(original, in.readAllBytes()), "Kanonischer Rückweg");
                }
                Path datei = kopie.resolve(Fach.FAMILIENAKTE.ordner).resolve(e.verweis);
                byte[] verschluesselt = Files.readAllBytes(datei); verschluesselt[verschluesselt.length - 1] ^= 1;
                Files.write(datei, verschluesselt);
                fehler("TRESOR", () -> neu.lesen(e.id));
                neu.close();
                fehler("FA_TRESOR_GESPERRT", () -> neu.dokumente());
            }
            try (ProTresorAdapter p = ProTresorAdapter.oeffnen(k, id, zugang)) {
                Path kopf = kopie.resolve(TresorOrdner.KOPF), weg = kopie.resolve("kopf-weg");
                Files.move(kopf, weg);
                fehler("", () -> p.dokumente());
                Files.move(weg, kopf);
                Path zweiter = root.resolve("zweiter");
                try (TresorOrdner t = TresorOrdner.anlegen(new DateiAblage(zweiter.toFile()), Fach.FAMILIENAKTE_APP, zugang)) {
                    Files.copy(zweiter.resolve(TresorOrdner.KOPF), kopf, StandardCopyOption.REPLACE_EXISTING);
                    fehler("FA_TRESOR_FREMDE_KENNUNG", () -> p.dokumente());
                }
                Files.copy(alt.resolve(TresorOrdner.KOPF), kopf, StandardCopyOption.REPLACE_EXISTING);
                Umzug.vermerken(k, id, "Erfundener neuer Ort", 1);
                fehler("FA_TRESOR_UMGEZOGEN", () -> p.dokumente());
            }
            // Ein-Schritt-Weg „Tresor einrichten – nur Speicher wählen“ (Klaus 2026-11-04).
            Path sd = Files.createDirectory(root.resolve("sd-leer"));
            DateiAblage sdA = new DateiAblage(sd.toFile());
            Hauptordner.Ergebnis hier = ProTresorAdapter.einrichtenPruefen(sdA, "SD/USB (1234-5678)/" + ProTresorAdapter.GEMEINSAM);
            pruefe(Hauptordner.ANLEGEN_HIER.equals(hier.art), "Leerer Ordner „Family_Projekt_de“: Tresor entsteht hier");
            fehler("TRESOR_PASSWORT_KURZ", () -> ProTresorAdapter.einrichten(sdA, hier, null, "kurz"));
            pruefe(bestand(sd).isEmpty() && Files.list(sd).count() == 0, "Zu kurzes Passwort legt etwas an");
            String idNeu;
            ProTresorAdapter.Einrichtung neuHier = ProTresorAdapter.einrichten(sdA, hier, null, zugang);
            try (ProTresorAdapter p = neuHier.adapter) {
                idNeu = p.kennung();
                pruefe(neuHier.angelegt && neuHier.pfad.isEmpty() && Files.exists(sd.resolve(TresorOrdner.KOPF)), "Neuer Tresor im leeren Speicher");
                pruefe(Files.exists(sd.resolve(Hauptordner.LIES_MICH)), "Lies-mich fehlt");
                Eintrag n = p.ablegen("neu-1", "Neu.txt", "text/plain", 5, quelle(original));
                pruefe(Arrays.equals(original, p.lesen(n.id)), "Neuer Tresor liest Original");
            }
            try (ProTresorAdapter p = ProTresorAdapter.oeffnen(sdA, idNeu, zugang)) { pruefe(p.dokumente().size() == 1, "Neuer Tresor nach Neustart"); }

            // 2.28.144 (Klaus' Fund „SD-Karte/Meine Familienakte“): ein leerer Ordner mit anderem Namen wird nie selbst zum Tresor.
            Path meine = Files.createDirectory(root.resolve("meine-familienakte"));
            DateiAblage meineA = new DateiAblage(meine.toFile());
            pruefe(Hauptordner.ANLEGEN_HIER.equals(Hauptordner.suchen(meineA, "Meine Familienakte").art), "Gegenprobe: der Kanon allein machte den Ordner selbst zum Tresor");
            Hauptordner.Ergebnis inMeine = ProTresorAdapter.einrichtenPruefen(meineA, "SD/USB (1234-5678)/Meine Familienakte");
            pruefe(Hauptordner.ANLEGEN_DARIN.equals(inMeine.art) && Files.list(meine).count() == 0, "Leerer Ordner mit anderem Namen: Hauptordner darin, noch nichts angelegt");
            ProTresorAdapter.Einrichtung neuMeine = ProTresorAdapter.einrichten(meineA, inMeine, null, zugang);
            Path gemeinsam = meine.resolve("Family_Projekt_de");
            try (ProTresorAdapter p = neuMeine.adapter) {
                pruefe("Family_Projekt_de".equals(neuMeine.pfad) && Files.exists(gemeinsam.resolve(TresorOrdner.KOPF)) && !Files.exists(meine.resolve(TresorOrdner.KOPF)), "Neuer Tresor heißt Family_Projekt_de");
                // Spuren der anderen Apps: was die Akte für sie hineinlegt, zählt nicht.
                p.uebergabeSenden(Fach.PRIVATE_AKTE_APP, "ueb-spur", "dok-spur", null, "Brief.txt", "text/plain", quelle(original));
                p.uebergabeSenden(Fach.PRIVATE_BRAIN_APP, "ueb-spur-2", "dok-spur", null, "Brief.txt", "text/plain", quelle(original));
                pruefe(!p.appBenutzt(Fach.PRIVATE_AKTE_APP) && !p.appBenutzt(Fach.PRIVATE_BRAIN_APP) && !p.appBenutzt(Fach.WORKFLOW_PDF_APP), "Eigene Übergaben gelten als Spur der anderen App");
                try (TresorOrdner pa = TresorOrdner.oeffnen(new DateiAblage(gemeinsam.toFile()), Fach.PRIVATE_AKTE_APP, zugang)) {
                    pa.markeSetzen(Fach.EINGANG_PRIVATE_AKTE.slug, "erfunden-1");
                }
                // Fund Private Akte 25.12.2026: einmal Geholtes trägt nur ihre Marke – ihre feste Verbindung kann ein anderer Tresor sein.
                pruefe(Files.isDirectory(gemeinsam.resolve(TresorOrdner.VERWALTUNG).resolve("marken").resolve(Fach.PRIVATE_AKTE_APP)) && !p.appBenutzt(Fach.PRIVATE_AKTE_APP), "Einmal geholt gilt als feste Verbindung");
                try (TresorOrdner pa = TresorOrdner.oeffnen(new DateiAblage(gemeinsam.toFile()), Fach.PRIVATE_AKTE_APP, zugang)) {
                    pa.ablegen(Fach.EINGANG_FAMILIENAKTE.slug, "", "Rueckgabe.txt", "text/plain", 8, quelle(original), "");
                }
                try (TresorOrdner wf = TresorOrdner.oeffnen(new DateiAblage(gemeinsam.toFile()), Fach.WORKFLOW_PDF_APP, zugang)) {
                    wf.ablegen(Fach.WORKFLOW_PDF.slug, "", "Erfunden.pdf", "application/pdf", 7, quelle(original), "");
                }
                pruefe(p.appBenutzt(Fach.PRIVATE_AKTE_APP) && p.appBenutzt(Fach.WORKFLOW_PDF_APP) && !p.appBenutzt(Fach.PRIVATE_BRAIN_APP), "Spuren der anderen Apps erkannt");
                fehler("TRESOR_ZIEL_UNBEKANNT", () -> p.appBenutzt("fremde-app"));
            }
            Path halb = Files.createDirectory(root.resolve("halb"));
            Files.write(halb.resolve("Rest.txt"), "erfunden".getBytes(StandardCharsets.UTF_8));
            fehler("TRESOR_NAME_BELEGT", () -> ProTresorAdapter.einrichtenPruefen(new DateiAblage(halb.toFile()), "SD/USB (1234-5678)/family_projekt_de"));

            Path voll = Files.createDirectory(root.resolve("sd-voll"));
            Files.write(Files.createDirectory(voll.resolve("DCIM")).resolve("Bild.txt"), "erfunden".getBytes(StandardCharsets.UTF_8));
            Files.write(voll.resolve("Urlaub.txt"), "erfunden".getBytes(StandardCharsets.UTF_8));
            DateiAblage vollA = new DateiAblage(voll.toFile());
            Hauptordner.Ergebnis darin = ProTresorAdapter.einrichtenPruefen(vollA, "Gerät");
            pruefe(Hauptordner.ANLEGEN_DARIN.equals(darin.art), "Speicher mit Inhalt: neuer Hauptordner darin");
            Map<String, String> vorName = bestand(voll);
            fehler("TRESOR_NAME_UNGUELTIG", () -> ProTresorAdapter.einrichten(vollA, darin, "Tresorordner", zugang));
            fehler("TRESOR_NAME_UNGUELTIG", () -> ProTresorAdapter.einrichten(vollA, darin, "a/b", zugang));
            fehler("TRESOR_NAME_BELEGT", () -> ProTresorAdapter.einrichten(vollA, darin, "DCIM", zugang));
            fehler("TRESOR_PASSWORT_KURZ", () -> ProTresorAdapter.einrichten(vollA, darin, "Family_Projekt_de", "kurz"));
            pruefe(vorName.equals(bestand(voll)) && !Files.exists(voll.resolve("Family_Projekt_de")), "Abgelehnter Name oder Passwort legt etwas an");
            ProTresorAdapter.Einrichtung neuDarin = ProTresorAdapter.einrichten(vollA, darin, "", zugang);
            neuDarin.adapter.close();
            pruefe("Family_Projekt_de".equals(neuDarin.pfad) && Files.exists(voll.resolve("Family_Projekt_de").resolve(TresorOrdner.KOPF))
                && Files.exists(voll.resolve("Family_Projekt_de").resolve(Hauptordner.LIES_MICH)) && vorName.equals(bestandOhne(voll, "Family_Projekt_de")), "Neuer Hauptordner „Family_Projekt_de“, Rest unberührt");
            pruefe(Hauptordner.GEFUNDEN.equals(ProTresorAdapter.einrichtenPruefen(vollA, "Gerät").art), "Zweiter Lauf findet den eben angelegten Tresor");

            // Vorhandener Tresor einer anderen Pro-App in einem Ordner mit altem Namen: gefunden am Inhalt, nicht am Namen.
            Path karte = Files.createDirectory(root.resolve("sd-alt"));
            Path altHaupt = Files.createDirectory(karte.resolve("Privat Brain Pro Hauptablageordner"));
            Files.write(karte.resolve("Notiz.txt"), "erfunden".getBytes(StandardCharsets.UTF_8));
            String idAlt;
            try (TresorOrdner t = TresorOrdner.anlegen(new DateiAblage(altHaupt.toFile()), Fach.PRIVATE_BRAIN_APP, zugang)) { idAlt = t.id(); }
            Files.write(altHaupt.resolve(Hauptordner.LIES_MICH), "selbst bearbeitet".getBytes(StandardCharsets.UTF_8));
            DateiAblage karteA = new DateiAblage(karte.toFile());
            Hauptordner.Ergebnis gef = ProTresorAdapter.einrichtenPruefen(karteA, "SD/USB (1234-5678)");
            pruefe(gef.gefunden() && "Privat Brain Pro Hauptablageordner".equals(gef.pfad), "Vorhandener Tresor am Inhalt gefunden");
            Map<String, String> vorFalsch = bestand(karte);
            fehler("TRESOR_PASSWORT_FALSCH", () -> ProTresorAdapter.einrichten(karteA, gef, null, UUID.randomUUID().toString()));
            pruefe(vorFalsch.equals(bestand(karte)), "Falsches Passwort verändert etwas");
            ProTresorAdapter.Einrichtung offenAlt = ProTresorAdapter.einrichten(karteA, gef, null, zugang);
            try (ProTresorAdapter p = offenAlt.adapter) {
                pruefe(!offenAlt.angelegt && idAlt.equals(p.kennung()) && "Privat Brain Pro Hauptablageordner".equals(offenAlt.pfad), "Vorhandenen Tresor geöffnet, keinen neuen");
                pruefe("selbst bearbeitet".equals(new String(Files.readAllBytes(altHaupt.resolve(Hauptordner.LIES_MICH)), StandardCharsets.UTF_8)), "Bearbeitete Lies-mich überschrieben");
                Eintrag n = p.ablegen("alt-1", "Brief.txt", "text/plain", 6, quelle(original));
                try (TresorOrdner fremd = TresorOrdner.oeffnen(new DateiAblage(altHaupt.toFile()), Fach.WORKFLOW_PDF_APP, zugang);
                     InputStream in = fremd.oeffnen(Fach.FAMILIENAKTE.slug, n)) {
                    pruefe(Arrays.equals(original, in.readAllBytes()), "Andere Pro-App liest das Original im gemeinsamen Tresor");
                }
            }
            pruefe(Files.list(karte).count() == 2, "Kein zweiter Tresor neben dem vorhandenen");

            // Falsche Wahl: ein Ordner im Tresor oder mehrere Tresore – abgewiesen, bevor etwas entsteht.
            Path fach = Files.createDirectories(altHaupt.resolve(Fach.FAMILIENAKTE.ordner));
            fehler("FA_TRESOR_UNTERORDNER", () -> ProTresorAdapter.einrichtenPruefen(new DateiAblage(fach.toFile()), "SD/Privat Brain Pro Hauptablageordner/" + Fach.FAMILIENAKTE.ordner));
            fehler("FA_TRESOR_UNTERORDNER", () -> ProTresorAdapter.einrichtenPruefen(new DateiAblage(altHaupt.resolve(TresorOrdner.VERWALTUNG).toFile()), "Irgendwie umbenannt"));
            Path leerEingang = Files.createDirectory(root.resolve("Eingang-Familienakte"));
            fehler("FA_TRESOR_UNTERORDNER", () -> ProTresorAdapter.einrichtenPruefen(new DateiAblage(leerEingang.toFile()), "Gerät/Eingang-Familienakte"));
            pruefe(Files.list(leerEingang).count() == 0, "Eingang-Wahl legt etwas an");
            // Gerätetest 09.11.: selbst angelegter, leerer Ordner „Familienakte“ direkt im Gerätespeicher → Hauptordner darin.
            Path eigen = Files.createDirectory(root.resolve("geraet-familienakte"));
            DateiAblage eigenA = new DateiAblage(eigen.toFile());
            Hauptordner.Ergebnis inEigen = ProTresorAdapter.einrichtenPruefen(eigenA, "Gerät/" + Fach.FAMILIENAKTE.ordner);
            pruefe(Hauptordner.ANLEGEN_DARIN.equals(inEigen.art) && Files.list(eigen).count() == 0, "Leerer Ordner „Familienakte“ im Gerät: Hauptordner darin, nichts vorab angelegt");
            ProTresorAdapter.Einrichtung neuEigen = ProTresorAdapter.einrichten(eigenA, inEigen, "", zugang);
            neuEigen.adapter.close();
            pruefe("Family_Projekt_de".equals(neuEigen.pfad) && Files.exists(eigen.resolve("Family_Projekt_de").resolve(TresorOrdner.KOPF)), "Tresor in „Familienakte/Family_Projekt_de“ angelegt");
            pruefe(ProTresorAdapter.einrichtenPruefen(eigenA, "Gerät/" + Fach.FAMILIENAKTE.ordner).gefunden(), "Zweiter Lauf findet ihn");
            Path sdFach = Files.createDirectory(root.resolve("sd-familienakte"));
            fehler("FA_TRESOR_UNTERORDNER", () -> ProTresorAdapter.einrichtenPruefen(new DateiAblage(sdFach.toFile()), "SD/USB (1234-5678)/" + Fach.FAMILIENAKTE.ordner));
            fehler("FA_TRESOR_UNTERORDNER", () -> ProTresorAdapter.einrichtenPruefen(new DateiAblage(sdFach.toFile()), "Gerät/Family-Projekt/" + Fach.FAMILIENAKTE.ordner));
            pruefe(Files.list(sdFach).count() == 0, "Abgewiesene Fach-Wahl legt etwas an");
            Path zwei = Files.createDirectory(root.resolve("sd-zwei"));
            for (String n : List.of("Tresor A", "Tresor B"))
                try (TresorOrdner t = TresorOrdner.anlegen(new DateiAblage(Files.createDirectory(zwei.resolve(n)).toFile()), Fach.WORKFLOW_PDF_APP, zugang)) { }
            fehler("FA_TRESOR_MEHRERE", () -> ProTresorAdapter.einrichtenPruefen(new DateiAblage(zwei.toFile()), "SD"));
            System.out.println("Ein-Schritt-Tresor: leer, mit Inhalt, Name, Passwortlänge, vorhandener Tresor, falsches Passwort, Lies-mich, Unterordner, mehrere grün");

            halberStand(root);
            pruefe(unveraendert.equals(bestand(alt)), "Quelle am Ende verändert");
            System.out.println("Pro-Tresor: Originale, Kopie, Wiederaufnahme, Duplikate, Grenze, Abbruch, Beschädigung, Sperre, Ort und Rückweg grün");
        } finally {
            try (var files = Files.walk(root)) { for (Path p : files.sorted(Comparator.reverseOrder()).toList()) Files.delete(p); }
        }
    }
}
