package de.familyprojekt.familienakte;

import de.familyprojekt.tresor.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;

/** Zwei echte Tresore (Kanon und Adapter wie in der App) hinter JSON-Zeilen für scripts/run-umzug-tresor-tests.mjs. Endet auf Wunsch hart an jeder
 * schreibenden Stelle: Danach schreibt und liest nichts mehr, bis „neustart“ beide Tresore frisch öffnet. Alle Daten erfunden. */
public final class UmzugZweiTresoreBruecke {
    /** Error statt IOException: kein catch im Paket fängt das Ende der App ab. */
    static final class Tot extends Error { Tot() { super("PROBE_TOT"); } }
    static int stelle, bis = -1; static boolean tot, kannUmbenennen = true; static String totBei = "";
    static void schreiben() throws Tot { if (tot) throw new Tot(); if (stelle++ == bis) { tot = true; throw new Tot(); } }
    static void leben() throws Tot { if (tot) throw new Tot(); }
    static final class Abbruch implements Ablage {
        final Ablage a; final boolean zaehlt; Abbruch(Ablage a, boolean zaehlt) { this.a = a; this.zaehlt = zaehlt; }
        void punkt(String p) throws Tot { if (!zaehlt) { leben(); return; } try { schreiben(); } catch (Tot t) { if (totBei.isEmpty()) totBei = p; throw t; } }
        public List<String> liste(String p) throws IOException { leben(); return a.liste(p); }
        public boolean gibtEs(String p) throws IOException { leben(); return a.gibtEs(p); }
        public boolean istOrdner(String p) throws IOException { leben(); return a.istOrdner(p); }
        public void ordner(String p) throws IOException { leben(); a.ordner(p); }
        public byte[] lesen(String p, int n) throws IOException { leben(); return a.lesen(p, n); }
        public Kanal kanal(String p) throws IOException { leben(); return a.kanal(p); }
        public long groesse(String p) throws IOException { leben(); return a.groesse(p); }
        public void loeschen(String p) throws IOException { punkt(p); a.loeschen(p); }
        public boolean umbenennen(String p, String n) throws IOException { if (!kannUmbenennen) return false; punkt(p); boolean r = a.umbenennen(p, n); punkt(p); return r; }
        /** Endet die App mittendrin, liegt die Datei halb da. */
        public OutputStream neu(String p) throws IOException {
            punkt(p); OutputStream o = a.neu(p);
            return new ByteArrayOutputStream() {
                boolean zu;
                @Override public void close() throws IOException {
                    if (zu) return; zu = true;
                    try { punkt(p); } catch (Tot t) { o.write(buf, 0, count / 2); o.close(); throw t; }
                    o.write(buf, 0, count); o.close(); punkt(p);
                }
            };
        }
    }
    static final Map<String, Path> orte = new HashMap<>(); static final Map<String, byte[]> haupt = new HashMap<>(); static final Map<String, ProTresorAdapter> offen = new HashMap<>();
    static String zaehlt = ""; static Path wurzel; static int lauf; static final Set<String> gemeldet = new TreeSet<>();
    static ProTresorAdapter oeffnen(String wer) throws Exception {
        Ablage a = new Abbruch(new DateiAblage(orte.get(wer).toFile()), wer.equals(zaehlt)); // ohne Passwort-Rechnung (je Öffnen rund eine Sekunde): derselbe Adapter über seinen eigenen Konstruktor
        var c = ProTresorAdapter.class.getDeclaredConstructor(Ablage.class, TresorOrdner.class); c.setAccessible(true);
        return c.newInstance(a, TresorOrdner.mitHauptschluessel(a, Fach.FAMILIENAKTE_APP, schluessel(wer)));
    }
    static boolean alt144; static byte[] schluessel(String wer) { return haupt.get(alt144 && wer.equals("a") ? "144" : wer); }
    static ProTresorAdapter an(Map<String, Object> m) throws IOException { for (ProTresorAdapter p : offen.values()) if (p.kennung().equals(m.get("vaultId"))) return p; throw new IOException("FA_TRESOR_FREMDE_KENNUNG"); }
    static void neustart() throws Exception { tot = false; totBei = ""; bis = -1; for (ProTresorAdapter p : offen.values()) p.close(); offen.clear(); for (String w : orte.keySet()) offen.put(w, oeffnen(w)); }
    static String sha(byte[] b) throws Exception { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(b)); }
    static Object tun(Map<String, Object> m) throws Exception {
        Map<String, Object> aus = new LinkedHashMap<>();
        switch ((String) m.get("tun")) {
            case "frisch": { // zwei neue Tresore; im neuen liegt schon ein Brief der Akte an die Private Akte und ein Original einer anderen App
                kannUmbenennen = !Boolean.FALSE.equals(m.get("umbenennen")); zaehlt = ""; tot = false; bis = -1; for (ProTresorAdapter p : offen.values()) p.close(); offen.clear();
                Path vorlage = wurzel.resolve("vorlage"), hier = wurzel.resolve("lauf-" + (++lauf));
                if (!Files.exists(vorlage)) for (String w : List.of("a", "b")) try (TresorOrdner t = TresorOrdner.anlegen(new DateiAblage(vorlage.resolve(w).toFile()), Fach.WORKFLOW_PDF_APP, "Erfundenes Kennwort 1")) {
                    haupt.put(w, t.hauptschluesselKopie()); if (w.equals("b")) t.ablegen(Fach.WORKFLOW_PDF.slug, "", "Fremd.txt", "text/plain", 1, new ByteArrayInputStream("Erfunden, andere App".getBytes(StandardCharsets.UTF_8)), "");
                }
                if (lauf > 1) weg(wurzel.resolve("lauf-" + (lauf - 1))); kopieren(vorlage, hier);
                if (m.get("bestand") instanceof Map<?, ?> alt) { // der bisherige Tresor ist einer aus der veröffentlichten Fassung, geöffnet mit seinem Passwort
                    weg(hier.resolve("a")); for (var e : alt.entrySet()) { Path z = hier.resolve("a").resolve((String) e.getKey()); Files.createDirectories(z.getParent()); Files.write(z, Base64.getDecoder().decode((String) e.getValue())); }
                    if (!haupt.containsKey("144")) try (TresorOrdner t = TresorOrdner.oeffnen(new DateiAblage(hier.resolve("a").toFile()), Fach.FAMILIENAKTE_APP, "Erfundenes Kennwort 1")) { haupt.put("144", t.hauptschluesselKopie()); }
                    alt144 = true;
                } else alt144 = false;
                for (String w : List.of("a", "b")) { orte.put(w, hier.resolve(w)); offen.put(w, oeffnen(w)); aus.put(w, offen.get(w).kennung()); }
                offen.get("b").uebergabeSenden(Fach.PRIVATE_AKTE_APP, "brief-1", "dok-1", "", "Brief.txt", "text/plain", new ByteArrayInputStream("Erfundener Brief".getBytes(StandardCharsets.UTF_8)));
                return aus;
            }
            case "scharf": zaehlt = (String) m.get("wer"); neustart(); stelle = 0; bis = ((Long) m.get("bis")).intValue(); return aus;
            case "stellen": aus.put("n", (long) stelle); aus.put("tot", tot); aus.put("bei", totBei); return aus;
            case "neustart": zaehlt = ""; neustart(); return aus;
            case "halbieren": { // wie nach einem harten Ende bis 2.28.144
                try (var l = Files.list(orte.get(m.get("wer")).resolve(TresorOrdner.VERWALTUNG + "/verzeichnis/" + Fach.FAMILIENAKTE.slug + "/" + Fach.FAMILIENAKTE_APP))) {
                    Path p = l.filter(x -> x.getFileName().toString().startsWith("v-")).max(Comparator.comparing(x -> x.getFileName().toString())).orElseThrow(); byte[] b = Files.readAllBytes(p); Files.write(p, Arrays.copyOf(b, b.length / 2));
                } neustart(); return aus;
            }
            case "handgriff": { // docs/TRESORORDNER.md (Workflow PDF Pro), Grenzen: halbe Fach-Datei eines noch leeren Fachs beiseitelegen
                Path p = orte.get("b").resolve((String) m.get("pfad")); Files.move(p, p.resolveSibling(p.getFileName() + ".kaputt")); neustart(); return aus;
            }
            case "bestand": { // Prüfsumme jeder Datei außerhalb der Verwaltung, dazu die Listen und Hinweise
                String w = (String) m.get("wer"); Map<String, Object> d = new TreeMap<>();
                try (var l = Files.walk(orte.get(w))) { for (Path p : l.filter(Files::isRegularFile).toList()) { String n = orte.get(w).relativize(p).toString(); if (Boolean.TRUE.equals(m.get("alles")) || !n.startsWith(TresorOrdner.VERWALTUNG)) d.put(n, sha(Files.readAllBytes(p))); } }
                List<Object> namen = new ArrayList<>(); if (!Boolean.TRUE.equals(m.get("nurDateien"))) { for (Eintrag e : offen.get(w).dokumente()) namen.add(e.name); aus.put("hinweise", new ArrayList<Object>(offen.get(w).hinweise())); }
                aus.put("dateien", d); aus.put("liste", namen); return aus;
            }
            case "brief": aus.put("id", an(m).uebergabeSenden(Fach.PRIVATE_AKTE_APP, "brief-" + m.get("n"), "dok-" + m.get("n"), "", "Brief " + m.get("n") + ".pdf", "application/pdf", new ByteArrayInputStream(("Erfundener Brief " + m.get("n")).getBytes(StandardCharsets.UTF_8))).id); return aus;
            case "passwort": try (ProTresorAdapter p = ProTresorAdapter.oeffnen(new DateiAblage(orte.get("a").toFile()), offen.get("a").kennung(), "Erfundenes Kennwort 1")) { aus.put("dateien", (long) p.dokumente().size()); aus.put("eingang", (long) p.uebergabeEingang().size()); aus.put("profile", (long) p.profilLesen().size()); return aus; }
            case "schluesselWeg": { Path p = orte.get(m.get("wer")).resolve(TresorOrdner.VERWALTUNG + "/fach-familienakte.json"); aus.put("daten", new String(Files.readAllBytes(p), StandardCharsets.UTF_8)); Files.delete(p); neustart(); return aus; }
            case "schluesselZurueck": Files.write(orte.get(m.get("wer")).resolve(TresorOrdner.VERWALTUNG + "/fach-familienakte.json"), ((String) m.get("daten")).getBytes(StandardCharsets.UTF_8)); neustart(); return aus;
            case "datei": { Path p = orte.get(m.get("wer")).resolve((String) m.get("pfad")); Files.createDirectories(p.getParent()); Files.write(p, ((String) m.get("inhalt")).getBytes(StandardCharsets.UTF_8)); neustart(); return aus; }
            case "fremdeSicht": { // die Private Akte und Workflow PDF Pro öffnen den Tresor selbst (ab Werk den neuen)
                String wer = Json.textOder(m, "wer", "b"); DateiAblage a = new DateiAblage(orte.get(wer).toFile());
                try (TresorOrdner pa = TresorOrdner.mitHauptschluessel(a, Fach.PRIVATE_AKTE_APP, schluessel(wer)); TresorOrdner wp = TresorOrdner.mitHauptschluessel(a, Fach.WORKFLOW_PDF_APP, schluessel(wer))) {
                    aus.put("briefe", (long) new Uebergaben(pa).offen().size()); aus.put("eigene", wp.fachBekannt(Fach.WORKFLOW_PDF.slug) ? (long) wp.verzeichnis(Fach.WORKFLOW_PDF.slug).size() : 0L); aus.put("akte", (long) wp.verzeichnis(Fach.FAMILIENAKTE.slug).size()); return aus;
                }
            }
            case "speichern": {
                Eintrag e = an(m).ablegen((String) m.get("documentId"), (String) m.get("name"), (String) m.get("mime"), (Long) m.get("date"), new ByteArrayInputStream(Base64.getDecoder().decode((String) m.get("data"))), Json.textOder(m, "auszug", ""), Json.textOder(m, "ordner", ""));
                aus.put("vaultId", m.get("vaultId")); aus.put("entryId", e.id); aus.put("sha256", e.sha256); aus.put("size", e.groesse); break;
            }
            case "lesen": aus.put("data", Base64.getEncoder().encodeToString(an(m).lesen((String) m.get("entryId")))); break;
            default: throw new IOException("PROBE_UNBEKANNT");
        }
        for (ProTresorAdapter p : offen.values()) for (Map<String, Object> h : p.hinweise()) gemeldet.add(h.get("tresor") + "|" + h.get("schluessel"));
        return aus;
    }
    static void kopieren(Path von, Path nach) throws IOException { try (var s = Files.walk(von)) { for (Path x : (Iterable<Path>) s::iterator) { Path z = nach.resolve(von.relativize(x).toString()); if (Files.isDirectory(x)) Files.createDirectories(z); else Files.copy(x, z); } } }
    static void weg(Path p) throws IOException { if (Files.exists(p)) try (var s = Files.walk(p)) { for (Path x : (Iterable<Path>) s.sorted(Comparator.reverseOrder())::iterator) Files.delete(x); } }
    public static void main(String[] args) throws Exception {
        wurzel = Files.createTempDirectory("fa-umzug-");
        try (BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8)); PrintStream out = new PrintStream(System.out, true, StandardCharsets.UTF_8)) {
            for (String z; (z = in.readLine()) != null; ) {
                Map<String, Object> r = new LinkedHashMap<>();
                try { r.put("ok", tun(Json.objekt(z))); } catch (IOException | Tot e) { r.put("fehler", String.valueOf(e.getMessage())); } catch (Exception e) { r.put("fehler", "PROBE " + e); }
                out.println(Json.schreiben(r));
            }
        } finally { weg(wurzel); }
    }
}
