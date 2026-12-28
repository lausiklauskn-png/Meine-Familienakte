package de.familyprojekt.familienakte;

import de.familyprojekt.tresor.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/** Dieselbe Engine wie im Windows-Installer, nur die beiden nativen Dialoge gestellt. */
public final class ProTresorEngineProbe {
    static void pruefe(boolean ok, String was) { if (!ok) throw new AssertionError(was); }
    interface Aktion { void run() throws Exception; }
    static void fehler(String code, Aktion aktion) throws Exception {
        try { aktion.run(); } catch (IOException e) { pruefe(e.getMessage().contains(code), code + ": " + e); return; }
        throw new AssertionError(code + " wurde übergangen");
    }
    @SuppressWarnings("unchecked") static Map<String, Object> aufruf(ProTresorEngine e, String aktion) throws Exception {
        return (Map<String, Object>) e.aufruf(Map.of("aktion", aktion));
    }
    static final class Dialoge implements ProTresorEngine.Dialoge {
        Path ordner, ausgabe, sicherung; String zugang; int outputCalls;
        public Path ordner() { return ordner; }
        public Path sicherungsordner(String titel) { return sicherung; }
        public char[] kennwort() { return erstFalsch ? "Falsches Kennwort 9".toCharArray() : zugang == null ? null : zugang.toCharArray(); }
        boolean erstFalsch; final List<String> gruende = new ArrayList<>();
        public char[] kennwortNochmal(String grund) { gruende.add(grund); return zugang == null ? null : zugang.toCharArray(); }
        public Path ausgabe(String name) { outputCalls++; return ausgabe; }
    }
    static void pipeProbe() throws Exception {
        Path root = Files.createTempDirectory("fa-windows-pipe-");
        try {
            Dialoge dialog = new Dialoge(); dialog.ordner = root.resolve("tresor"); dialog.zugang = UUID.randomUUID().toString(); dialog.ausgabe = root.resolve("Paket.familienakte-paket");
            try (TresorOrdner t = TresorOrdner.anlegen(new DateiAblage(dialog.ordner.toFile()), Fach.WORKFLOW_PDF_APP, dialog.zugang)) { }
            try (ProTresorEngine e = new ProTresorEngine(root.resolve("config.json"), dialog);
                 Reader in = new BufferedReader(new InputStreamReader(System.in, java.nio.charset.StandardCharsets.UTF_8));
                 PrintWriter out = new PrintWriter(new OutputStreamWriter(System.out, java.nio.charset.StandardCharsets.UTF_8), true)) {
                out.println(Json.schreiben(Map.of("bereit", aufruf(e, "verbinden"))));
                ProTresorEngine.bedienen(e, in, out);
            }
        } finally { try (var files = Files.walk(root)) { for (Path p : files.sorted(Comparator.reverseOrder()).toList()) Files.delete(p); } }
        System.exit(0);
    }
    public static void main(String[] args) throws Exception {
        if (args.length == 1 && args[0].equals("--pipe")) { pipeProbe(); return; }
        Path root = Files.createTempDirectory("fa-windows-pro-");
        try {
            Path tresor = root.resolve("sd-karte"), config = root.resolve("arbeitsstand/pro-tresor.json");
            Dialoge dialog = new Dialoge(); dialog.ordner = tresor; dialog.zugang = UUID.randomUUID().toString();
            byte[] outputBytes = "Erfundene Ausgabedatei".getBytes(java.nio.charset.StandardCharsets.UTF_8);
            String outputHash = HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(outputBytes));
            Map<String,Object> output = Map.of("aktion", "dateiExportieren", "name", "Empfang.familienakte-quittung", "data", Base64.getEncoder().encodeToString(outputBytes), "sha256", outputHash);
            try (ProTresorEngine engine = new ProTresorEngine(config, dialog)) {
                pruefe(Boolean.TRUE.equals(((Map<?,?>)engine.aufruf(output)).get("cancelled")), "Abbruch der Ausgabe als Erfolg");
                dialog.ausgabe = root.resolve("Empfang.familienakte-quittung");
                Files.writeString(dialog.ausgabe, "Vorhandene erfundene Datei");
                Map<String,Object> bad = new HashMap<>(output); bad.put("sha256", "0".repeat(64));
                int count = dialog.outputCalls;
                final Map<String,Object> hashInput = bad;
                fehler("FA_AUSGABE_PRUEFSUMME", () -> engine.aufruf(hashInput));
                pruefe(dialog.outputCalls == count && Files.readString(dialog.ausgabe).equals("Vorhandene erfundene Datei"), "Fehlerhafte Ausgabe verändert vorhandene Datei");
                bad = new HashMap<>(output); bad.put("name", "../Pfad"); final Map<String,Object> pathInput = bad;
                fehler("FA_AUSGABE_NAME", () -> engine.aufruf(pathInput));
                pruefe(Boolean.TRUE.equals(((Map<?,?>)engine.aufruf(output)).get("saved")) && Arrays.equals(outputBytes, Files.readAllBytes(dialog.ausgabe)), "Native Ausgabe verändert Bytes");
                dialog.ausgabe = root.resolve("entfernt/Paket.bin");
                fehler("FA_AUSGABE_ORT", () -> engine.aufruf(output));
                byte[] tooBig = new byte[FamilyFileOutput.MAX_BYTES + 1];
                Map<String,Object> large = new HashMap<>(output); large.put("data", Base64.getEncoder().encodeToString(tooBig));
                fehler("FA_AUSGABE_ZU_GROSS", () -> engine.aufruf(large));
                pruefe(!Files.exists(config), "Dateiausgabe legt ungefragt Tresor an");
            }
            System.out.println("Windows-Ausgabe: Abbruch, Hash, Pfad, Originalerhalt, Systemdialoggrenze und Größenlimit grün");
            String id;
            try (TresorOrdner t = TresorOrdner.anlegen(new DateiAblage(tresor.toFile()), Fach.WORKFLOW_PDF_APP, dialog.zugang)) { id = t.id(); }
            String eintrag;
            byte[] original = new byte[] { 1, 2, 3, 4, 5 };
            try (ProTresorEngine e = new ProTresorEngine(config, dialog)) {
                pruefe("getrennt".equals(aufruf(e, "zustand").get("status")), "Windows legt Ersatzspeicher an");
                pruefe(!Files.exists(config), "Start erzeugt schon Konfiguration");
                Map<String, Object> stand = aufruf(e, "verbinden");
                pruefe("offen".equals(stand.get("status")) && id.equals(stand.get("id")), "Windows verbindet falschen Tresor");
                Map<String, Object> cfg = Json.objekt(Files.readString(config));
                pruefe(cfg.size() == 2 && cfg.containsKey("ort") && cfg.containsKey("id"), "Geheimnis im Arbeitsstand");
                @SuppressWarnings("unchecked") Map<String, Object> gespeichert = (Map<String, Object>) e.aufruf(Map.of("aktion", "speichern", "vaultId", id,
                    "documentId", "dokument-1", "name", "Erfunden.bin", "mime", "application/octet-stream", "date", 1L, "data", Base64.getEncoder().encodeToString(original)));
                eintrag = (String) gespeichert.get("entryId");
                @SuppressWarnings("unchecked") Map<String, Object> gelesen = (Map<String, Object>) e.aufruf(Map.of("aktion", "lesen", "vaultId", id, "entryId", eintrag));
                pruefe(Arrays.equals(original, Base64.getDecoder().decode((String) gelesen.get("data"))), "Windows-Brücke verändert Original");
                for(String ziel:List.of(Fach.WORKFLOW_PDF_APP,Fach.PRIVATE_BRAIN_APP,Fach.BOOKLEDGER_APP)) {
                    @SuppressWarnings("unchecked") Map<String,Object> hin=(Map<String,Object>)e.aufruf(Map.of("aktion","uebergabeSenden","vaultId",id,"ziel",ziel,"transferId","hin-"+ziel,"documentId","dokument-1","name","Erfunden.bin","mime","application/octet-stream","data",Base64.getEncoder().encodeToString(original)));
                    String hinId=(String)hin.get("entryId");
                    pruefe("weitergegeben".equals(hin.get("stand")),"Weitergabe als Empfang behauptet");
                    @SuppressWarnings("unchecked") Map<String,Object> ohne=(Map<String,Object>)e.aufruf(Map.of("aktion","uebergabeStand","vaultId",id,"ziel",ziel,"entryId",hinId));
                    pruefe(Boolean.FALSE.equals(ohne.get("bestaetigt")),"Vor Zielaufnahme bestätigt");
                    String rueckId;
                    try(TresorOrdner gegenstelle=TresorOrdner.oeffnen(new DateiAblage(tresor.toFile()),ziel,dialog.zugang)) {
                        Uebergaben u=new Uebergaben(gegenstelle);
                        pruefe(Arrays.equals(original,u.lesen(hinId)),"Ziel liest andere Originalbytes");
                        u.quittieren(hinId,(String)u.beschreibung(hinId).get("sha256"));
                        rueckId=u.senden(Fach.FAMILIENAKTE_APP,"rueck-"+ziel,"dok-1","hin-"+ziel,"Antwort.bin","application/octet-stream",new ByteArrayInputStream(original)).id;
                    }
                    @SuppressWarnings("unchecked") Map<String,Object> ja=(Map<String,Object>)e.aufruf(Map.of("aktion","uebergabeStand","vaultId",id,"ziel",ziel,"entryId",hinId));
                    pruefe(Boolean.TRUE.equals(ja.get("bestaetigt")),"Empfängermarke nicht zurückgemeldet");
                    // 2.28.144: selbst Gesendetes noch einmal lesen; Fremdes nie auf diesem Weg
                    @SuppressWarnings("unchecked") Map<String,Object> nochmal=(Map<String,Object>)e.aufruf(Map.of("aktion","uebergabeGesendetLesen","vaultId",id,"ziel",ziel,"entryId",hinId));
                    pruefe(Arrays.equals(original,Base64.getDecoder().decode((String)nochmal.get("data"))),"Gesendetes kommt verändert zurück");
                    fehler("FA_DOKUMENT_FEHLT",()->e.aufruf(Map.of("aktion","uebergabeGesendetLesen","vaultId",id,"ziel",Fach.FAMILIENAKTE_APP,"entryId",rueckId)));
                    @SuppressWarnings("unchecked") Map<String,Object> rueck=(Map<String,Object>)e.aufruf(Map.of("aktion","uebergabeLesen","vaultId",id,"entryId",rueckId));
                    pruefe(Arrays.equals(original,Base64.getDecoder().decode((String)rueck.get("data"))),"Rückweg verändert Bytes");
                    @SuppressWarnings("unchecked") Map<String,Object> vertrag=(Map<String,Object>)rueck.get("vertrag");
                    pruefe(ziel.equals(vertrag.get("quelle")),"Falsche Rückwegquelle");
                    fehler("TRESOR_UEBERGABE_PRUEFSUMME",()->e.aufruf(Map.of("aktion","uebergabeQuittieren","vaultId",id,"entryId",rueckId,"sha256","0".repeat(64))));
                    e.aufruf(Map.of("aktion","uebergabeQuittieren","vaultId",id,"entryId",rueckId,"sha256",vertrag.get("sha256")));
                }
                // Stufe C (Plan Pseudonymisieren): Profil schreiben und lesen, andere App sieht es, kein Klartext im Ordner.
                String profilText = "{\"format\":\"familyprojekt-maske-profil\",\"probe\":\"Testfeld\"}";
                @SuppressWarnings("unchecked") Map<String,Object> pw=(Map<String,Object>)e.aufruf(Map.of("aktion","profilSchreiben","vaultId",id,"text",profilText));
                pruefe(id.equals(pw.get("vaultId")),"Profil im falschen Tresor");
                @SuppressWarnings("unchecked") Map<String,Object> pl=(Map<String,Object>)e.aufruf(Map.of("aktion","profilLesen","vaultId",id));
                @SuppressWarnings("unchecked") List<Map<String,Object>> items=(List<Map<String,Object>>)pl.get("items");
                pruefe(items.size()==1 && profilText.equals(items.get(0).get("text")) && Fach.FAMILIENAKTE_APP.equals(items.get(0).get("schreiber")),"Profil nicht unverändert zurück");
                try(TresorOrdner pb=TresorOrdner.oeffnen(new DateiAblage(tresor.toFile()),Fach.PRIVATE_BRAIN_APP,dialog.zugang)) {
                    List<Profile.Stand> st=new Profile(pb).lesen();
                    pruefe(st.size()==1 && profilText.equals(new String(st.get(0).daten(),StandardCharsets.UTF_8)),"Andere Pro-App liest das Profil nicht");
                }
                try (java.util.stream.Stream<Path> alle = Files.walk(tresor)) {
                    for (Path f : alle.filter(Files::isRegularFile).toList()) pruefe(!new String(Files.readAllBytes(f), StandardCharsets.ISO_8859_1).contains("Testfeld"), "Profil im Klartext: " + f);
                }
                // 2.28.145: falsches Passwort = neuer Versuch mit Grund, bei halbem Passwort-Platz mit Zusatz; Abbrechen danach meldet das falsche Passwort.
                Path platz; try (var l = Files.list(tresor.resolve(TresorOrdner.VERWALTUNG))) { platz = l.filter(p -> p.getFileName().toString().startsWith("kennwort-")).findFirst().orElseThrow(); }
                byte[] platzGanz = Files.readAllBytes(platz); Path halberPlatz = platz.resolveSibling("kennwort-" + UUID.randomUUID() + ".json"); Files.write(halberPlatz, Arrays.copyOf(platzGanz, platzGanz.length / 2));
                aufruf(e, "sperren"); dialog.erstFalsch = true; pruefe("offen".equals(aufruf(e, "entsperren").get("status")) && dialog.gruende.size() == 1 && dialog.gruende.get(0).contains("unlesbar"), "Neuer Versuch mit Zusatz: " + dialog.gruende);
                aufruf(e, "sperren"); String merk = dialog.zugang; dialog.zugang = null; fehler("TRESOR_PASSWORT_FALSCH", () -> aufruf(e, "entsperren")); dialog.zugang = merk; dialog.erstFalsch = false; Files.delete(halberPlatz); pruefe("offen".equals(aufruf(e, "entsperren").get("status")), "wieder offen");
                // 2.28.145: halbes Inhaltsverzeichnis (hartes Ende) – jede Antwort trägt den Hinweis, das Fach bleibt benutzbar, „ohneEintrag“ nennt den Brief.
                pruefe(!aufruf(e, "zustand").containsKey("tresorHinweise"), "Hinweis ohne Anlass");
                for (int n = 1; n < 3; n++) { byte[] b = ("Erfundener Brief " + n).getBytes(StandardCharsets.UTF_8);
                    e.aufruf(Map.of("aktion", "uebergabeSenden", "vaultId", id, "ziel", Fach.PRIVATE_AKTE_APP, "transferId", "brief-" + n, "documentId", "dok-" + n, "name", "Brief.pdf", "mime", "application/pdf", "data", Base64.getEncoder().encodeToString(b))); }
                Path halb; try (var l = Files.list(tresor.resolve(TresorOrdner.VERWALTUNG + "/verzeichnis/" + Fach.EINGANG_PRIVATE_AKTE.slug + "/" + Fach.FAMILIENAKTE_APP))) { halb = l.max(Comparator.comparing(p -> p.getFileName().toString())).orElseThrow(); }
                byte[] ganz = Files.readAllBytes(halb); Files.write(halb, Arrays.copyOf(ganz, ganz.length / 2));
                @SuppressWarnings("unchecked") Map<String,Object> ohne = (Map<String,Object>) e.aufruf(Map.of("aktion", "ohneEintrag", "vaultId", id));
                pruefe(((List<?>) ohne.get("items")).size() == 1 && ohne.get("tresorHinweise") instanceof List<?> hin && hin.size() == 1, "ohneEintrag und Hinweis: " + ohne);
                pruefe(aufruf(e, "zustand").get("tresorHinweise") instanceof List<?> h2 && h2.size() == 1 && Json.schreiben(h2).contains("abgeschnitten"), "zustand trägt den Hinweis");
                fehler("FA_TRESOR_FREMDE_KENNUNG", () -> e.aufruf(Map.of("aktion", "profilLesen", "vaultId", "fremd")));
                System.out.println("Windows-Profile: schreiben, lesen, andere App liest, verschlüsselt, fremde Kennung grün");
                fehler("FA_TRESOR_FREMDE_KENNUNG", () -> e.aufruf(Map.of("aktion", "lesen", "vaultId", "fremd", "entryId", eintrag)));
                fehler("FA_TRESOR_AKTION_UNGUELTIG", () -> aufruf(e, "shell"));
                Path falsch = root.resolve("falsch"); Files.createDirectories(falsch); dialog.ordner = falsch;
                byte[] vorher = Files.readAllBytes(config);
                fehler("FA_TRESOR_NICHT_VORHANDEN", () -> aufruf(e, "verbinden"));
                pruefe(Arrays.equals(vorher, Files.readAllBytes(config)), "Fehlwechsel überschreibt Ort");
                pruefe(!Files.exists(falsch.resolve(TresorOrdner.KOPF)), "Falscher Ordner wird zum neuen Tresor");
                for (String unter : List.of(TresorOrdner.VERWALTUNG, Fach.FAMILIENAKTE.ordner)) {
                    dialog.ordner = tresor.resolve(unter);
                    fehler("FA_TRESOR_UNTERORDNER", () -> aufruf(e, "verbinden"));
                    pruefe(Arrays.equals(vorher, Files.readAllBytes(config)), "Unterordner überschreibt Ort");
                }
                pruefe("offen".equals(aufruf(e, "zustand").get("status")), "Fehlwechsel sperrt alten Tresor");
                dialog.ordner = null;
                fehler("FA_TRESOR_ABGEBROCHEN", () -> aufruf(e, "verbinden"));
                pruefe("gesperrt".equals(aufruf(e, "sperren").get("status")), "Windows sperrt nicht");
                fehler("FA_TRESOR_GESPERRT", () -> e.aufruf(Map.of("aktion", "lesen", "vaultId", id, "entryId", eintrag)));
            }
            try (ProTresorEngine e = new ProTresorEngine(config, dialog)) {
                pruefe("gesperrt".equals(aufruf(e, "zustand").get("status")), "Neustart entsperrt ohne Kennwort");
                pruefe("offen".equals(aufruf(e, "entsperren").get("status")), "Erneutes Entsperren scheitert");
                Path entfernt = root.resolve("entfernt"); Files.move(tresor, entfernt);
                Map<String, Object> fehlt = aufruf(e, "zustand");
                pruefe("nicht_erreichbar".equals(fehlt.get("status")) && id.equals(fehlt.get("id")), "Windows vergisst entfernten Tresor");
                pruefe("FA_TRESOR_NICHT_ERREICHBAR".equals(fehlt.get("code")), "Entfernter Tresor ohne Grund");
                pruefe(!Files.exists(tresor), "Windows erzeugt stillen Ersatzordner");
                try (TresorOrdner anderer = TresorOrdner.anlegen(new DateiAblage(tresor.toFile()), Fach.WORKFLOW_PDF_APP, dialog.zugang)) { }
                Map<String, Object> fremd = aufruf(e, "zustand");
                pruefe("nicht_erreichbar".equals(fremd.get("status")) && "FA_TRESOR_FREMDE_KENNUNG".equals(fremd.get("code")) && id.equals(fremd.get("id")), "Anderer Tresor am gemerkten Ort nicht benannt");
                try (var files = Files.walk(tresor)) { for (Path p : files.sorted(Comparator.reverseOrder()).toList()) Files.delete(p); }
                Files.move(entfernt, tresor);
                pruefe("gesperrt".equals(aufruf(e, "zustand").get("status")), "Rückkehr entsperrt ohne Kennwort");
            }
            try (TresorOrdner fremd = TresorOrdner.oeffnen(new DateiAblage(tresor.toFile()), Fach.BOOKLEDGER_APP, dialog.zugang)) {
                Eintrag e = fremd.verzeichnis(Fach.FAMILIENAKTE.slug).get(0);
                try (InputStream in = fremd.oeffnen(Fach.FAMILIENAKTE.slug, e)) { pruefe(Arrays.equals(original, in.readAllBytes()), "Windows-Datei nicht kanonisch lesbar"); }
            }
            Files.writeString(config, "kaputt");
            try (ProTresorEngine e = new ProTresorEngine(config, dialog)) {
                Map<String, Object> defekt = aufruf(e, "zustand");
                pruefe("nicht_erreichbar".equals(defekt.get("status")) && "FA_TRESOR_ZUSTAND_BESCHAEDIGT".equals(defekt.get("code")), "Beschädigte Konfiguration als leer behandelt");
                pruefe("kaputt".equals(Files.readString(config)), "Beschädigte Konfiguration ungefragt verändert");
                dialog.ordner = tresor;
                pruefe("offen".equals(aufruf(e, "verbinden").get("status")), "Beschädigte Konfiguration verhindert bewusste Reparatur");
                try (var files = Files.list(config.getParent())) {
                    Path alt = files.filter(p -> p.getFileName().toString().startsWith("pro-tresor.json.beschaedigt-")).findFirst().orElseThrow();
                    pruefe("kaputt".equals(Files.readString(alt)), "Alter Konfigurationsstand nicht erhalten");
                }
            }
            // Die zugesagte Obergrenze muss mit demselben Heap wie in der Tauri-Hülle funktionieren.
            try (ProTresorEngine e = new ProTresorEngine(config, dialog)) {
                aufruf(e, "entsperren");
                byte[] grenze = new byte[20 * 1024 * 1024];
                new Random(71).nextBytes(grenze);
                String erwarteterHash = HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(grenze));
                @SuppressWarnings("unchecked") Map<String, Object> receipt = (Map<String, Object>) e.aufruf(Map.of("aktion", "speichern", "vaultId", id,
                    "documentId", "grenzdatei", "name", "Grenze.bin", "mime", "application/octet-stream", "date", 0L, "data", Base64.getEncoder().encodeToString(grenze)));
                pruefe(erwarteterHash.equals(receipt.get("sha256")), "20-MiB-Ablage verändert Inhalt");
                grenze = null;
                @SuppressWarnings("unchecked") Map<String, Object> read = (Map<String, Object>) e.aufruf(Map.of("aktion", "lesen", "vaultId", id, "entryId", receipt.get("entryId")));
                byte[] rueckweg = Base64.getDecoder().decode((String) read.get("data"));
                pruefe(rueckweg.length == 20 * 1024 * 1024 && erwarteterHash.equals(HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(rueckweg))), "20-MiB-Rückweg verändert Inhalt");
            }
            System.out.println("Windows-Pro-Tresor: Zustand, native Dialoggrenze, Ablage, Rückweg, Fehlwechsel, Sperre, Neustart und entfernter Speicher grün");
            ordnerProbe(root);
        } finally { try (var files = Files.walk(root)) { for (Path p : files.sorted(Comparator.reverseOrder()).toList()) Files.delete(p); } }
    }

    @SuppressWarnings("unchecked") static Map<String, Object> ruf(ProTresorEngine e, Object... kv) throws Exception {
        Map<String, Object> m = new HashMap<>(); for (int i = 0; i < kv.length; i += 2) m.put((String) kv[i], kv[i + 1]);
        return (Map<String, Object>) e.aufruf(m);
    }
    /** P4/P5: frei gewählter Sicherungsordner und stückweise Ausgabe über 20 MB. */
    static void ordnerProbe(Path root) throws Exception {
        Dialoge dialog = new Dialoge(); dialog.sicherung = root.resolve("usb-stick"); Files.createDirectories(dialog.sicherung);
        try (ProTresorEngine e = new ProTresorEngine(root.resolve("ordner-config.json"), dialog)) {
            String token = (String) ruf(e, "aktion", "ordnerWaehlen", "titel", "Sicherung").get("token");
            ruf(e, "aktion", "ordnerAnlegen", "token", token, "pfad", "Familienakte_Vollsicherung/Dateien");
            fehler("FA_PFAD_UNGUELTIG", () -> ruf(e, "aktion", "ordnerAnlegen", "token", token, "pfad", "../draussen"));
            fehler("FA_PFAD_UNGUELTIG", () -> ruf(e, "aktion", "dateiInfo", "token", token, "pfad", "a//b"));
            fehler("FA_ORDNER_NICHT_ERREICHBAR", () -> ruf(e, "aktion", "ordnerListe", "token", "fremd"));
            byte[] daten = new byte[FamilyFolders.STUECK * 2 + 123]; new Random(7).nextBytes(daten);
            String id = (String) ruf(e, "aktion", "dateiBeginn", "token", token, "pfad", "Familienakte_Vollsicherung/Dateien/erfunden.bin").get("id");
            for (int o = 0; o < daten.length; o += FamilyFolders.STUECK) {
                byte[] teil = Arrays.copyOfRange(daten, o, Math.min(daten.length, o + FamilyFolders.STUECK));
                ruf(e, "aktion", "dateiAnhaengen", "id", id, "offset", (long) o, "data", Base64.getEncoder().encodeToString(teil));
            }
            fehler("FA_STUECK_UNGUELTIG", () -> ruf(e, "aktion", "dateiAnhaengen", "id", id, "offset", 0L, "data", "AA=="));
            ruf(e, "aktion", "dateiFertig", "id", id, "size", (long) daten.length);
            Path datei = dialog.sicherung.resolve("Familienakte_Vollsicherung/Dateien/erfunden.bin");
            pruefe(Arrays.equals(daten, Files.readAllBytes(datei)), "Sicherungsdatei verändert");
            List<?> liste = (List<?>) ruf(e, "aktion", "ordnerListe", "token", token, "pfad", "Familienakte_Vollsicherung/Dateien").get("eintraege");
            pruefe(liste.size() == 1, "Liste zeigt halbe Dateien: " + liste);
            String gelesen = (String) ruf(e, "aktion", "dateiLesen", "token", token, "pfad", "Familienakte_Vollsicherung/Dateien/erfunden.bin", "offset", (long) FamilyFolders.STUECK * 2, "laenge", 1000L).get("data");
            pruefe(Base64.getDecoder().decode(gelesen).length == 123, "Lesen am Ende");
            fehler("FA_NICHT_ERLAUBT", () -> ruf(e, "aktion", "eigeneDateiEntfernen", "token", token, "pfad", "Familienakte_Vollsicherung"));
            Files.writeString(dialog.sicherung.resolve("fremd.txt"), "fremde Datei");
            fehler("FA_NICHT_ERLAUBT", () -> ruf(e, "aktion", "eigeneDateiEntfernen", "token", token, "pfad", "fremd.txt"));
            pruefe(Files.exists(dialog.sicherung.resolve("fremd.txt")), "fremde Datei gelöscht");
            fehler("FA_TRESOR_AKTION_UNGUELTIG", () -> ruf(e, "aktion", "dateiLoeschen", "token", token, "pfad", "fremd.txt"));
            ruf(e, "aktion", "eigeneDateiEntfernen", "token", token, "pfad", "Familienakte_Vollsicherung/Dateien/erfunden.bin");
            pruefe(!Files.exists(datei), "eigene Datei nicht entfernt");
            // 2.28.121: Arbeitsdateien des Organizers – nur „_Organizer-Arbeit/<name>“ (Datei oder Ordner); alles andere abgewiesen
            Path arbeit = dialog.sicherung.resolve("_Organizer-Arbeit"); Files.createDirectories(arbeit.resolve("Stapel 1"));
            Files.writeString(arbeit.resolve("Brief 3.pdf"), "erfunden"); Files.writeString(arbeit.resolve("Stapel 1/Seite 1.png"), "erfunden");
            pruefe(Integer.valueOf(1).equals(ruf(e, "aktion", "arbeitEntfernen", "token", token, "pfad", "_Organizer-Arbeit/Brief 3.pdf").get("entfernt")) && !Files.exists(arbeit.resolve("Brief 3.pdf")), "Arbeitsdatei nicht entfernt");
            pruefe(Integer.valueOf(2).equals(ruf(e, "aktion", "arbeitEntfernen", "token", token, "pfad", "_Organizer-Arbeit/Stapel 1").get("entfernt")) && !Files.exists(arbeit.resolve("Stapel 1")), "Arbeitsordner nicht entfernt");
            pruefe(Integer.valueOf(0).equals(ruf(e, "aktion", "arbeitEntfernen", "token", token, "pfad", "_Organizer-Arbeit/gibt-es-nicht.pdf").get("entfernt")), "nicht da = ok mit 0");
            for (String fremd : new String[] { "fremd.txt", "_Organizer-Arbeit", "_Organizer-Arbeit/..", "_Organizer-Arbeit/../fremd.txt", "_Organizer-Arbeit/a/b", "Andere/_Organizer-Arbeit/x", "_Organizer-Arbeit\\x" })
                fehler("FA_NICHT_ERLAUBT", () -> ruf(e, "aktion", "arbeitEntfernen", "token", token, "pfad", fremd));
            pruefe(Files.exists(dialog.sicherung.resolve("fremd.txt")) && Files.isDirectory(arbeit), "Gegenprobe: Fremdes und der Arbeitsordner selbst bleiben");
            // Ausgabe über 20 MB stückweise, Abbruch verändert nichts
            dialog.ausgabe = null;
            String aus = (String) ruf(e, "aktion", "ausgabeBeginn", "name", "Gross.pdf").get("id");
            byte[] gross = new byte[21 * 1024 * 1024];
            for (int o = 0; o < gross.length; o += FamilyFolders.STUECK) ruf(e, "aktion", "ausgabeAnhaengen", "id", aus, "offset", (long) o, "data", Base64.getEncoder().encodeToString(Arrays.copyOfRange(gross, o, Math.min(gross.length, o + FamilyFolders.STUECK))));
            ruf(e, "aktion", "ausgabeFertig", "id", aus, "size", (long) gross.length);
            pruefe(Boolean.TRUE.equals(ruf(e, "aktion", "ausgabeSpeichern", "id", aus).get("cancelled")), "Abbruch");
            dialog.ausgabe = root.resolve("Gross.pdf");
            pruefe(Boolean.TRUE.equals(ruf(e, "aktion", "ausgabeSpeichern", "id", aus).get("saved")) && Files.size(dialog.ausgabe) == gross.length, "Große Ausgabe");
            ruf(e, "aktion", "ausgabeVerwerfen", "id", aus);
            fehler("FA_STUECK_UNGUELTIG", () -> ruf(e, "aktion", "ausgabeSpeichern", "id", aus));
        }
        System.out.println("Windows-Ordner: frei gewählter Sicherungsordner, Pfadschutz, Stücke, Lesen, Organizer-Arbeit entfernen, Ausgabe 21 MB grün");
    }
}
