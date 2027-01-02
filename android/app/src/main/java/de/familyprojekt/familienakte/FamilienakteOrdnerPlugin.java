package de.familyprojekt.familienakte;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import de.familyprojekt.tresor.Ablage;
import de.familyprojekt.tresor.SafAblage;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.security.MessageDigest;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** P5 (Plan 07.11.): Vollsicherung in einen frei gewählten Ordner (Gerät, SD-Karte, USB), getrennt vom Pro-Tresor.
 * Ordnerwahl über Androids Speicherzugriff; die Seite bekommt nur eine Kennung, nie eine URI. Relative Pfade prüft
 * SafAblage (gemeinsamer Tresor-Baustein, unverändert genutzt). Stücke höchstens 1 MiB. Dieselben Aktionen bietet
 * die Windows-Engine (FamilyFolders.java). Die Freigabe gilt nur, solange die App läuft (keine dauerhafte Freigabe). */
@CapacitorPlugin(name = "FamilyFolders")
public final class FamilienakteOrdnerPlugin extends Plugin {
    static final int STUECK = 1024 * 1024;
    static final long MAX_DATEI = 100L * 1024 * 1024 + 8192 + 12;
    /** 2.28.144: zwei Bahnen. Hängt ein Zugriff auf einen weggefallenen Datenträger, geht die Kopie auf diesem Gerät trotzdem weiter. */
    private final ExecutorService worker = Executors.newSingleThreadExecutor(), intern = Executors.newSingleThreadExecutor();
    private final java.util.Set<String> interneToken = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private static final String INTERN = "intern-";
    private ExecutorService bahn(PluginCall c) { return interneToken.contains(c.getString("token", "")) || c.getString("id", "").startsWith(INTERN) ? intern : worker; }
    private final Map<String, Ablage> ordner = new java.util.concurrent.ConcurrentHashMap<>();
    /** Stufe C: Baum-Uri je Kennung, damit eine Freigabe dauerhaft gemerkt werden kann (gemeinsame Festplatte). */
    private final Map<String, Uri> baeume = new java.util.concurrent.ConcurrentHashMap<>();
    /** 2.28.142: Nachsehen und Lesen mit einer Abfrage je Ordner; fehlt der Eintrag (app-eigener Ordner), gilt der Weg über Ablage. */
    private final Map<Ablage, SafOrdner> schnell = java.util.Collections.synchronizedMap(new java.util.IdentityHashMap<>());
    private final Map<String, Schreiben> offen = new java.util.concurrent.ConcurrentHashMap<>();
    private final java.util.Set<String> selbstAngelegt = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private static final class Schreiben { Ablage ablage; String token; String pfad; OutputStream out; long groesse; MessageDigest sha; }
    private interface Arbeit { JSObject run() throws Exception; }

    private void arbeit(PluginCall call, Arbeit a) { arbeit(bahn(call), call, a); }
    private void arbeit(ExecutorService bahn, PluginCall call, Arbeit a) {
        try { bahn.execute(() -> {
            try { call.resolve(a.run()); }
            catch (Exception e) {
                // „CODE [Grund]“: der Code steuert die Meldung in der App, der Grund wird angehängt (Gerätetest 11.11.).
                String text = e.getMessage() == null ? "" : e.getMessage();
                int klammer = text.indexOf(" [");
                String code = klammer > 0 ? text.substring(0, klammer) : text;
                String grund = klammer > 0 && text.endsWith("]") ? text.substring(klammer + 2, text.length() - 1) : "";
                call.reject(grund.isEmpty() ? "Ordnerzugriff fehlgeschlagen" : grund, code.matches("[A-Z0-9_]+") ? code : "FA_ORDNER_NICHT_ERREICHBAR");
            }
        }); } catch (java.util.concurrent.RejectedExecutionException zu) { call.reject("NATIVE_ACTIVITY_CLOSED", "NATIVE_ACTIVITY_CLOSED"); } // das Fenster ist schon zu: abweisen, nicht abstürzen
    }
    private Ablage ablage(PluginCall call) throws IOException {
        Ablage a = ordner.get(call.getString("token", ""));
        if (a == null) throw new IOException("FA_ORDNER_NICHT_ERREICHBAR");
        return a;
    }
    private String merken(SafAblage a, Uri baum) {
        String token = UUID.randomUUID().toString();
        ordner.put(token, a); baeume.put(token, baum); schnell.put(a, new SafOrdner(getContext().getContentResolver(), baum));
        return token;
    }
    /** Nach jedem Löschen: die gemerkte Kennung gilt nicht mehr. */
    private void vergessen(Ablage a, String pfad) { SafOrdner s = schnell.get(a); if (s != null) s.vergessen(pfad); }
    private static String pfad(PluginCall call) { return call.getString("pfad", ""); }

    @PluginMethod public void ordnerWaehlen(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        startActivityForResult(call, intent, "ordnerGewaehlt");
    }
    @ActivityCallback private void ordnerGewaehlt(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) { call.resolve(new JSObject().put("cancelled", true)); return; }
        Uri baum = data.getData();
        arbeit(call, () -> {
            SafAblage a = new SafAblage(getContext().getContentResolver(), baum);
            a.liste(""); // Probe: lesbar
            String token = merken(a, baum);
            String name = baum.getLastPathSegment() == null ? "Ordner" : baum.getLastPathSegment();
            int i = name.lastIndexOf(':'); if (i >= 0) name = name.substring(i + 1);
            return new JSObject().put("token", token).put("name", name.isEmpty() ? "Speicher" : name);
        });
    }
    /** Stufe C (Plan 08.11.): Freigabe dauerhaft merken; die Seite bekommt einen Ort-Text zurück, den ordnerOeffnen wieder öffnet. */
    @PluginMethod public void ordnerMerken(PluginCall call) {
        arbeit(call, () -> {
            Uri baum = baeume.get(call.getString("token", ""));
            if (baum == null) throw new IOException("FA_ORDNER_NICHT_ERREICHBAR");
            getContext().getContentResolver().takePersistableUriPermission(baum, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            Freigaben.merken(getContext(), baum.toString()); // Ein Arbeitsplatz: Tresor und Modellablage geben diesen Ort nie zurück
            return new JSObject().put("ort", baum.toString());
        });
    }
    private static String ortName(Uri baum) {
        String name = baum.getLastPathSegment() == null ? "Ordner" : baum.getLastPathSegment();
        int i = name.lastIndexOf(':'); if (i >= 0) name = name.substring(i + 1);
        return name.isEmpty() ? "Speicher" : name;
    }
    private boolean freigegeben(Uri baum) {
        return getContext().getContentResolver().getPersistedUriPermissions().stream()
            .anyMatch(p -> p.getUri().equals(baum) && p.isReadPermission() && p.isWritePermission());
    }
    /** 2.28.144: Namen der Datenträger für die Anzeige der Orte. */
    @PluginMethod public void datentraeger(PluginCall call) {
        arbeit(intern, call, () -> { JSObject n = new JSObject(); for (java.util.Map.Entry<String, String> e : Datentraeger.namen(getContext()).entrySet()) n.put(e.getKey(), e.getValue()); return new JSObject().put("namen", n); });
    }
    /** Gemerkten Ort wieder öffnen; ohne Freigabe oder ohne Laufwerk kommt erreichbar=false statt eines Fehlers. */
    @PluginMethod public void ordnerOeffnen(PluginCall call) {
        arbeit(call, () -> {
            Uri baum = Uri.parse(call.getString("ort", ""));
            if (!freigegeben(baum)) return new JSObject().put("erreichbar", false).put("grund", "FA_FREIGABE_FEHLT");
            Freigaben.merken(getContext(), baum.toString()); // vor 03.12.2026 gemerkte Orte nachtragen
            try {
                SafAblage a = new SafAblage(getContext().getContentResolver(), baum); a.liste("");
                String token = merken(a, baum);
                return new JSObject().put("erreichbar", true).put("token", token).put("name", ortName(baum));
            } catch (Exception e) { return new JSObject().put("erreichbar", false).put("grund", "FA_ORDNER_NICHT_ERREICHBAR"); }
        });
    }
    /** Alle dauerhaft freigegebenen Orte nach einer Kennungsdatei absuchen (z. B. Familienakte-Abgleich/Familienakte-Laufwerk.json). */
    @PluginMethod public void laufwerkeSuchen(PluginCall call) {
        arbeit(call, () -> {
            String datei = call.getString("datei", "");
            JSArray treffer = new JSArray();
            if (datei.isEmpty()) return new JSObject().put("treffer", treffer);
            for (android.content.UriPermission p : getContext().getContentResolver().getPersistedUriPermissions()) {
                if (!p.isReadPermission() || !p.isWritePermission()) continue;
                try {
                    SafAblage a = new SafAblage(getContext().getContentResolver(), p.getUri());
                    if (!a.gibtEs(datei) || a.istOrdner(datei)) continue;
                    byte[] b = a.lesen(datei, 65536);
                    treffer.put(new JSObject().put("ort", p.getUri().toString()).put("name", ortName(p.getUri())).put("inhalt", new String(b, java.nio.charset.StandardCharsets.UTF_8)));
                } catch (Exception ignoriert) { /* dieser Ort ist gerade nicht da */ }
            }
            return new JSObject().put("treffer", treffer);
        });
    }
    /** 2.28.144: freier Platz im Hauptspeicher, bevor die Kopie auf diesem Gerät geschrieben wird. */
    @PluginMethod public void speicherplatz(PluginCall call) {
        arbeit(intern, call, () -> { android.os.StatFs s = new android.os.StatFs(getContext().getFilesDir().getAbsolutePath()); return new JSObject().put("frei", s.getAvailableBytes()).put("gesamt", s.getTotalBytes()); });
    }
    /** Stufe F: app-eigener Ordner (Gastgeber des Netz-Abgleichs) als Ordner-Kennung, dieselben Aktionen wie ein gewählter Ordner. */
    @PluginMethod public void ordnerIntern(PluginCall call) {
        arbeit(intern, call, () -> {
            String name = call.getString("name", "");
            if (!name.matches("[A-Za-z0-9_-]{1,64}")) throw new IOException("FA_PFAD_UNGUELTIG");
            java.io.File wurzel = new java.io.File(getContext().getFilesDir(), name);
            if (!wurzel.isDirectory() && !wurzel.mkdirs()) throw new IOException("FA_ORDNER_NICHT_ERREICHBAR");
            String token = UUID.randomUUID().toString(); ordner.put(token, new de.familyprojekt.tresor.DateiAblage(wurzel)); interneToken.add(token);
            return new JSObject().put("token", token).put("name", name).put("pfad", wurzel.getAbsolutePath());
        });
    }
    @PluginMethod public void ordnerListe(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String p = pfad(call); SafOrdner saf = schnell.get(a);
            JSArray liste = new JSArray();
            if (saf != null) {
                for (SafOrdner.Eintrag e : saf.liste(p)) {
                    if (!e.ordner && e.name.endsWith(".teil")) continue;
                    liste.put(new JSObject().put("name", e.name).put("art", e.ordner ? "ordner" : "datei").put("groesse", e.groesse).put("geaendert", e.geaendert));
                }
                return new JSObject().put("eintraege", liste);
            }
            if (!a.istOrdner(p)) throw new IOException("FA_NICHT_GEFUNDEN");
            for (String name : a.liste(p)) {
                String voll = p.isEmpty() ? name : p + "/" + name;
                boolean dir = a.istOrdner(voll);
                if (!dir && name.endsWith(".teil")) continue;
                liste.put(new JSObject().put("name", name).put("art", dir ? "ordner" : "datei").put("groesse", dir ? 0 : a.groesse(voll)));
            }
            return new JSObject().put("eintraege", liste);
        });
    }
    @PluginMethod public void ordnerAnlegen(PluginCall call) {
        arbeit(call, () -> { Ablage a = ablage(call); String p = pfad(call); if (p.isEmpty()) throw new IOException("FA_PFAD_UNGUELTIG");
            if (a.gibtEs(p) && !a.istOrdner(p)) throw new IOException("FA_ART_FALSCH"); a.ordner(p); return new JSObject().put("ok", true); });
    }
    @PluginMethod public void dateiInfo(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String p = pfad(call); SafOrdner saf = schnell.get(a);
            if (saf != null) {
                SafOrdner.Eintrag e = saf.info(p);
                if (e == null) throw new IOException("FA_NICHT_GEFUNDEN");
                return new JSObject().put("art", e.ordner ? "ordner" : "datei").put("groesse", e.groesse).put("geaendert", e.geaendert);
            }
            if (!a.gibtEs(p)) throw new IOException("FA_NICHT_GEFUNDEN");
            boolean dir = a.istOrdner(p);
            return new JSObject().put("art", dir ? "ordner" : "datei").put("groesse", dir ? 0 : a.groesse(p));
        });
    }
    @PluginMethod public void dateiLesen(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String p = pfad(call);
            long von = Math.max(0, zahl(call, "offset", 0L)); int laenge = (int) Math.min(STUECK, Math.max(0, zahl(call, "laenge", 0L)));
            SafOrdner saf = schnell.get(a);
            if (saf != null) return new JSObject().put("data", Base64.encodeToString(saf.lesen(p, von, laenge), Base64.NO_WRAP));
            if (!a.gibtEs(p) || a.istOrdner(p)) throw new IOException("FA_NICHT_GEFUNDEN");
            Ablage.Kanal k = a.kanal(p);
            try {
                ByteBuffer b = ByteBuffer.allocate(laenge); k.kanal.position(von);
                while (b.hasRemaining()) { int r = k.kanal.read(b); if (r < 0) break; }
                byte[] aus = new byte[b.position()]; b.flip(); b.get(aus);
                return new JSObject().put("data", Base64.encodeToString(aus, Base64.NO_WRAP));
            } finally { zu(k); }
        });
    }
    /** Nur Dateien, die diese Sitzung selbst angelegt hat (z. B. die Schreibprobe); kein allgemeines Löschen. */
    @PluginMethod public void eigeneDateiEntfernen(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String p = pfad(call);
            String schluessel = call.getString("token", "") + "|" + p;
            if (!selbstAngelegt.contains(schluessel) || !a.gibtEs(p) || a.istOrdner(p)) throw new IOException("FA_NICHT_ERLAUBT");
            a.loeschen(p); vergessen(a, p); selbstAngelegt.remove(schluessel); return new JSObject().put("ok", true);
        });
    }
    /** 2.28.65 (Sicherung an einem zweiten Ort): eine eigene, ältere Sicherung entfernen. Nur ein Ordner direkt im gewählten
     *  Ordner, Name „Familienakte_Vollsicherung_…“, mit der Kennungsdatei „Zweiter_Ort.json“ (Format familienakte-zweiter-ort)
     *  und der passenden Kennung. Fremde Ordner und Dateien bleiben unberührt; gelöscht wird von innen nach außen. */
    @PluginMethod public void sicherungEntfernen(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String p = pfad(call); String kennung = call.getString("kennung", "");
            if (!SICHERUNG_NAME.matcher(p).matches() || !kennung.matches("[A-Za-z0-9-]{8,80}") || !a.istOrdner(p)) throw new IOException("FA_NICHT_ERLAUBT");
            String marke = p + "/" + MARKE;
            if (!a.gibtEs(marke) || a.istOrdner(marke)) throw new IOException("FA_NICHT_ERLAUBT");
            String inhalt = new String(a.lesen(marke, 65536), java.nio.charset.StandardCharsets.UTF_8);
            if (!inhalt.contains("\"familienakte-zweiter-ort\"") || !inhalt.contains("\"" + kennung + "\"")) throw new IOException("FA_NICHT_ERLAUBT");
            int n = baumLoeschen(a, p, 0); vergessen(a, p);
            return new JSObject().put("ok", true).put("entfernt", n);
        });
    }
    /** 2.28.121 (DO-Sitzung über HS3): Arbeitsdateien des Datei-Organizers entfernen, nachdem er sie an die Akte übergeben hat. Nur
     *  „_Organizer-Arbeit/<name>“ direkt im gewählten Ordner (ein Name, kein Pfad, kein „..“); eine Datei oder ein Ordner (von innen
     *  nach außen). Alles andere: FA_NICHT_ERLAUBT. Nicht da: ok mit entfernt 0. */
    @PluginMethod public void arbeitEntfernen(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String p = call.getString("pfad", "");
            if (!ARBEIT_NAME.matcher(p).matches()) throw new IOException("FA_NICHT_ERLAUBT");
            SafOrdner saf = schnell.get(a);
            if (saf != null) {
                SafOrdner.Eintrag e = saf.info(p);
                if (e == null) return new JSObject().put("ok", true).put("entfernt", 0);
                if (!e.ordner) { saf.dateiLoeschen(p, e); return new JSObject().put("ok", true).put("entfernt", 1); }
            }
            if (!a.gibtEs(p)) return new JSObject().put("ok", true).put("entfernt", 0);
            int n = baumLoeschen(a, p, 0); vergessen(a, p);
            return new JSObject().put("ok", true).put("entfernt", n);
        });
    }
    static final java.util.regex.Pattern ARBEIT_NAME = java.util.regex.Pattern.compile("_Organizer-Arbeit/(?!\\.{1,2}$)[^/\\\\:*?\"<>|\\x00-\\x1f]{1,200}");
    static final java.util.regex.Pattern SICHERUNG_NAME = java.util.regex.Pattern.compile("((Familienakte_Backup|Private-Akte-Backup)/)?(Familienakte|Private-Akte)_Vollsicherung_[0-9TZ_-]{10,40}(_verschluesselt)?(_[0-9]{1,3})?"); // Ein Arbeitsplatz 03.12.2026: auch im festen Backup-Ordner (07.12.2026: auch „Private-Akte-Backup/“ der Privaten Akte)
    static final String MARKE = "Zweiter_Ort.json";
    private static int baumLoeschen(Ablage a, String pfad, int tiefe) throws IOException {
        if (tiefe > 12) throw new IOException("FA_NICHT_ERLAUBT");
        int n = 0;
        if (a.istOrdner(pfad)) for (String name : a.liste(pfad)) n += baumLoeschen(a, pfad + "/" + name, tiefe + 1);
        a.loeschen(pfad);
        return n + 1;
    }
    @PluginMethod public void dateiBeginn(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String p = pfad(call);
            if (p.isEmpty() || a.istOrdner(p)) throw new IOException("FA_ORDNER_UNGUELTIG");
            if (a.gibtEs(p)) { a.loeschen(p); vergessen(a, p); }
            Schreiben s = new Schreiben(); s.ablage = a; s.token = call.getString("token", ""); s.pfad = p; s.out = a.neu(p); s.sha = MessageDigest.getInstance("SHA-256");
            String id = (interneToken.contains(s.token) ? INTERN : "") + UUID.randomUUID(); offen.put(id, s);
            return new JSObject().put("id", id);
        });
    }
    @PluginMethod public void dateiAnhaengen(PluginCall call) {
        arbeit(call, () -> {
            Schreiben s = offen.get(call.getString("id", ""));
            String data = call.getString("data", "");
            if (s == null) throw new IOException("FA_STUECK_UNGUELTIG [Schreibvorgang unbekannt]");
            if (zahl(call, "offset", -1L) != s.groesse) throw new IOException("FA_STUECK_UNGUELTIG [Versatz " + zahl(call, "offset", -1L) + " statt " + s.groesse + " · " + s.pfad + "]");
            if (data.length() > ((STUECK + 2) / 3) * 4) throw new IOException("FA_STUECK_UNGUELTIG [Stück zu groß · " + s.pfad + "]");
            byte[] b = Base64.decode(data, Base64.NO_WRAP);
            if (s.groesse + b.length > MAX_DATEI) throw new IOException("FA_AUSGABE_ZU_GROSS");
            s.out.write(b); s.sha.update(b); s.groesse += b.length;
            return new JSObject().put("size", s.groesse);
        });
    }
    @PluginMethod public void dateiFertig(PluginCall call) {
        arbeit(call, () -> {
            String id = call.getString("id", ""); Schreiben s = offen.get(id);
            if (s == null) throw new IOException("FA_STUECK_UNGUELTIG [Schreibvorgang unbekannt]");
            if (zahl(call, "size", -1L) != s.groesse) throw new IOException("FA_STUECK_UNGUELTIG [Größe " + zahl(call, "size", -1L) + " statt " + s.groesse + " · " + s.pfad + "]");
            s.out.flush(); s.out.close(); offen.remove(id);
            String sha = hex(s.sha.digest());
            // Gerätetest 11.11. (SD-Karte): die von Android gemeldete Größe (COLUMN_SIZE) kann direkt nach dem Schreiben veraltet sein.
            // Darum Größe und Prüfsumme beim Zurücklesen selbst bestimmen und bei Abweichung kurz warten und erneut lesen.
            String grund = pruefenMitGeduld(s.ablage, s.pfad, s.groesse, sha);
            if (grund != null) { s.ablage.loeschen(s.pfad); vergessen(s.ablage, s.pfad); throw new IOException("FA_AUSGABE_PRUEFSUMME [" + grund + " · " + s.pfad + "]"); }
            selbstAngelegt.add(s.token + "|" + s.pfad);
            return new JSObject().put("size", s.groesse).put("sha256", sha);
        });
    }
    @PluginMethod public void dateiVerwerfen(PluginCall call) {
        arbeit(call, () -> {
            Schreiben s = offen.remove(call.getString("id", ""));
            if (s != null) { try { s.out.close(); } catch (IOException ignoriert) { } s.ablage.loeschen(s.pfad); vergessen(s.ablage, s.pfad); }
            return new JSObject().put("ok", true);
        });
    }
    /** Frage s: die eigene Installationsdatei (APK) neben die Sicherung legen, damit sie ohne Internet neu installiert werden kann. */
    @PluginMethod public void programmBeilegen(PluginCall call) {
        arbeit(call, () -> {
            Ablage a = ablage(call); String ordnerPfad = pfad(call);
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            String name = ("Private-Akte-Pro".equals(call.getString("name")) ? "Private-Akte-Pro-" : "Familienakte-Pro-") + info.versionName.replaceAll("[^0-9A-Za-z.\\-]", "_") + ".apk";
            String ziel = ordnerPfad.isEmpty() ? name : ordnerPfad + "/" + name;
            if (a.gibtEs(ziel)) a.loeschen(ziel);
            MessageDigest d = MessageDigest.getInstance("SHA-256"); long n = 0;
            try (InputStream in = new FileInputStream(getContext().getApplicationInfo().sourceDir); OutputStream out = a.neu(ziel)) {
                byte[] b = new byte[65536]; int r;
                while ((r = in.read(b)) > 0) { out.write(b, 0, r); d.update(b, 0, r); n += r; }
            }
            String sha = hex(d.digest());
            String grund = pruefenMitGeduld(a, ziel, n, sha);
            if (grund != null) { a.loeschen(ziel); throw new IOException("FA_AUSGABE_PRUEFSUMME [" + grund + " · " + ziel + "]"); }
            return new JSObject().put("name", name).put("groesse", n).put("sha256", sha).put("fassung", info.versionName);
        });
    }
    /**
     * Zahl aus dem Aufruf (Gerätetest 11.11.2026): Capacitors getLong liefert nur echte Long-Werte; kleine Zahlen kommen aus
     * dem JSON aber als Integer an – dann gab getLong den Ersatzwert (-1 bzw. 0) zurück und jedes Schreiben/Lesen über die
     * Ordnerwahl scheiterte („Größe -1 statt 0“). Darum jede Zahl annehmen.
     */
    static long zahl(Object wert, long ersatz) { return wert instanceof Number ? ((Number) wert).longValue() : ersatz; }
    private static long zahl(PluginCall call, String name, long ersatz) { return zahl(call.getData().opt(name), ersatz); }
    /** null = Datei stimmt; sonst der Grund. Liest die Datei selbst (Länge und SHA-256), bis zu vier Versuche mit kurzer Pause. */
    private static String pruefenMitGeduld(Ablage a, String p, long soll, String sha) throws Exception {
        String grund = null;
        for (int versuch = 0; versuch < 4; versuch++) {
            if (versuch > 0) Thread.sleep(250L * versuch);
            String[] gelesen = hashUndLaenge(a, p);
            long ist = Long.parseLong(gelesen[1]);
            if (ist == soll && sha.equals(gelesen[0])) return null;
            grund = ist != soll ? "Größe " + ist + " statt " + soll + " Bytes" : "Inhalt weicht ab";
        }
        return grund;
    }
    private static String[] hashUndLaenge(Ablage a, String p) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256"); long n = 0;
        Ablage.Kanal k = a.kanal(p);
        try {
            ByteBuffer b = ByteBuffer.allocate(65536); int r;
            while ((r = k.kanal.read(b)) != -1) { n += r; b.flip(); d.update(b); b.clear(); }
        } finally { zu(k); }
        return new String[] { hex(d.digest()), Long.toString(n) };
    }
    private static String hash(Ablage a, String p) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        Ablage.Kanal k = a.kanal(p);
        try {
            ByteBuffer b = ByteBuffer.allocate(65536);
            while (k.kanal.read(b) > 0) { b.flip(); d.update(b); b.clear(); }
        } finally { zu(k); }
        return hex(d.digest());
    }
    private static void zu(Ablage.Kanal k) {
        try { k.kanal.close(); } catch (IOException ignoriert) { }
        try { if (k.besitzer != null) k.besitzer.close(); } catch (IOException ignoriert) { }
    }
    private static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }
    @Override protected void handleOnDestroy() {
        for (Schreiben s : offen.values()) { try { s.out.close(); s.ablage.loeschen(s.pfad); } catch (Exception ignoriert) { } }
        offen.clear(); ordner.clear(); schnell.clear(); selbstAngelegt.clear(); interneToken.clear(); worker.shutdownNow(); intern.shutdownNow();
    }
}
