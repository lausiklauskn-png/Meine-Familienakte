package de.familyprojekt.familienakte;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.text.InputType;
import android.util.Base64;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import de.familyprojekt.tresor.*;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Freiwilliger Anschluss an einen Pro-Tresor; keine Migration beim Start. „verbinden“ öffnet nur einen
 * vorhandenen Tresor. „einrichten“ (Klaus 2026-11-04: nur den Speicher wählen) findet den Tresor-Hauptordner
 * am Inhalt oder legt ihn auf ausdrückliche Bestätigung an. Kennwort ausschließlich im nativen Dialog;
 * gespeichert werden nur Ort, Hauptordner-Pfad darunter und Kennung. */
@CapacitorPlugin(name = "FamilienakteTresor")
public class FamilienakteTresorPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private ProTresorAdapter adapter;
    /** 2.28.144: zweiter Platz nur für Übergaben – der gemeinsame Tresor der anderen Pro-Apps, wenn die Akte selbst woanders liegt.
     *  Eigene Merker (u_uri, u_pfad, u_id, u_name); der Arbeitsplatz der Akte (uri, pfad, id) bleibt davon unberührt. */
    private ProTresorAdapter uebergabeAdapter;
    private SharedPreferences prefs() { return getContext().getSharedPreferences("familienakte-pro-tresor", 0); }
    private String ortName(String uri) {
        try {
            Uri baum = Uri.parse(uri);
            String tree = DocumentsContract.getTreeDocumentId(baum);
            if ("com.android.externalstorage.documents".equals(baum.getAuthority()) && tree.contains(":")) {
                String[] teile = tree.split(":", 2);
                return ("primary".equals(teile[0]) ? "Gerät" : "SD/USB (" + teile[0] + ")") + "/" + teile[1];
            }
            Uri wurzel = DocumentsContract.buildDocumentUriUsingTree(baum, tree);
            try (android.database.Cursor c = getContext().getContentResolver().query(wurzel,
                new String[] { DocumentsContract.Document.COLUMN_DISPLAY_NAME }, null, null, null)) {
                if (c != null && c.moveToFirst()) return c.getString(0);
            }
        } catch (Exception nichtLesbar) { /* gemerkter Ort bleibt auch ohne Datenträger erkennbar */ }
        return uri;
    }
    /** Orte, die vor der laufenden Wahl schon dauerhaft freigegeben waren (Backup, Modellablage, Eingangsordner …). */
    private final java.util.Set<String> schonFreigegeben = java.util.Collections.synchronizedSet(new java.util.HashSet<>());
    /** Ein Arbeitsplatz (03.12.2026): nur zurückgeben, was kein anderer Teil der App benutzt (Freigaben.inGebrauch) und was
     *  nicht schon vor dieser Wahl freigegeben war – sonst verlöre z. B. die Modellablage am selben Ordner den Zugriff. */
    private void ungenutztFreigeben(String uri) {
        if (uri == null || uri.isEmpty() || uri.equals(prefs().getString("uri", "")) || uri.equals(prefs().getString("u_uri", "")) || schonFreigegeben.contains(uri)) return;
        Freigaben.freigebenWennFrei(getContext(), uri, null);
    }
    private void vorWahlMerken(Uri baum) {
        if (Freigaben.schonFreigegeben(getContext(), baum)) schonFreigegeben.add(baum.toString());
    }
    /** Gemerkter Ort: Freigabe (uri) plus Hauptordner darunter (pfad, "" = der freigegebene Ordner selbst). */
    private Ablage ablage(String uri, String pfad) throws IOException {
        SafAblage s = ablage(uri);
        return pfad == null || pfad.isEmpty() ? s : new UnterAblage(s, pfad);
    }
    private String pfad() { return prefs().getString("pfad", ""); }
    private String anzeige(String uri, String pfad) { return pfad == null || pfad.isEmpty() ? ortName(uri) : ortName(uri) + "/" + pfad; }
    private SafAblage ablage(String uri) throws IOException {
        if (uri == null || uri.isEmpty()) throw new IOException("FA_TRESOR_NICHT_VERBUNDEN");
        Uri baum = Uri.parse(uri);
        boolean erlaubt = getContext().getContentResolver().getPersistedUriPermissions().stream()
            .anyMatch(p -> p.getUri().equals(baum) && p.isReadPermission() && p.isWritePermission());
        if (!erlaubt) throw new IOException("FA_TRESOR_FREIGABE_FEHLT");
        return new SafAblage(getContext().getContentResolver(), baum);
    }
    /** 2.28.145: Hinweise auf unlesbare Inhaltsverzeichnisse gehen mit jeder Antwort hinaus; gezeigt werden sie in app/tresor-befund.tsx.
     *  Arbeits-Thread. Beide Plätze, damit auch der gemeinsame Tresor für Übergaben nie still zurückfällt. */
    private JSObject mitHinweisen(JSObject z) {
        java.util.List<java.util.Map<String, Object>> neu = new java.util.ArrayList<>();
        if (adapter != null) neu.addAll(adapter.hinweise());
        if (uebergabeAdapter != null) neu.addAll(uebergabeAdapter.hinweise());
        if (!neu.isEmpty()) try { z.put("tresorHinweise", new JSArray(Json.schreiben(neu))); } catch (Exception e) { /* bei der nächsten Antwort wieder */ }
        return z;
    }
    private static final String VOLL = "TRESOR_SPEICHER_VOLL";
    /** Unter diesem Rest kann der Tresor nichts mehr anlegen (Datei, Inhaltsverzeichnis, Sicherheitskopie). */
    private static final long KNAPP = 1024 * 1024L;
    /** Freier Platz am Datenträger des Tresors `id`; -1 = nicht feststellbar (dann gilt nichts als voll). Nur für echte Datenträger (SD, USB, Gerätespeicher). */
    private long frei(String id) {
        try {
            boolean zweiter = id.equals(prefs().getString("u_id", "")) && !id.equals(prefs().getString("id", ""));
            Uri baum = Uri.parse(prefs().getString(zweiter ? "u_uri" : "uri", "")); String pfad = prefs().getString(zweiter ? "u_pfad" : "pfad", "");
            if (!"com.android.externalstorage.documents".equals(baum.getAuthority())) return -1;
            String wurzel = DocumentsContract.getTreeDocumentId(baum), da = wurzel + (wurzel.endsWith(":") ? "" : "/") + (pfad.isEmpty() ? "" : pfad + "/") + "tresorordner.json";
            try (android.os.ParcelFileDescriptor d = getContext().getContentResolver().openFileDescriptor(DocumentsContract.buildDocumentUriUsingTree(baum, da), "r")) {
                if (d == null) return -1;
                android.system.StructStatVfs s = android.system.Os.fstatvfs(d.getFileDescriptor()); return s.f_bavail * s.f_frsize;
            }
        } catch (Exception e) { return -1; }
    }
    @PluginMethod public void platz(PluginCall call) {
        worker.execute(() -> { call.resolve(mitHinweisen(new JSObject().put("frei", frei(call.getString("vaultId", ""))))); });
    }
    private static String code(Exception e) {
        String code = e.getMessage();
        for (Throwable t = e; t != null; t = t.getCause()) if (t.getMessage() != null && t.getMessage().matches("(?s).*(ENOSPC|EDQUOT|No space left).*")) return VOLL;
        return code != null && code.matches("[A-Z0-9_]+") ? code : "FA_TRESOR_NICHT_ERREICHBAR";
    }
    private void fehler(PluginCall call, Exception e) {
        String code = code(e), id = call.getString("vaultId", "");
        // Ein voller Datenträger meldet sich beim Anlegen oft nur als „nicht erreichbar“ – das klang wie „SD-Karte entnommen“.
        if (code.endsWith("_NICHT_ERREICHBAR") && call.getString("data") != null && !id.isEmpty()) { long frei = frei(id); if (frei >= 0 && frei < KNAPP) code = VOLL; }
        call.reject("Der gewählte Pro-Tresor ist nicht verfügbar. Quelle bleibt erhalten.", code);
    }
    @PluginMethod public void zustand(PluginCall call) {
        worker.execute(() -> {
            String uri = prefs().getString("uri", ""), id = prefs().getString("id", "");
            if (uri.isEmpty()) { call.resolve(new JSObject().put("status", "getrennt").put("uebergaben",true)); return; }
            try {
                Ablage a = ablage(uri, pfad());
                if (!id.equals(TresorOrdner.kennung(a))) throw new IOException("FA_TRESOR_FREMDE_KENNUNG");
                if (a.gibtEs(Umzug.VERMERK)) throw new IOException("FA_TRESOR_UMGEZOGEN");
                String ort = prefs().getString("name", ortName(uri));
                JSObject z = new JSObject().put("status", adapter == null ? "gesperrt" : "offen").put("uebergaben",true).put("id", id).put("ort", ort);
                JSObject u = uebergabeOrt(); if (u != null) z.put("uebergabeOrt", u);
                call.resolve(mitHinweisen(z));
            } catch (Exception e) {
                if (adapter != null) { adapter.close(); adapter = null; }
                // Grund mitgeben (z. B. anderer Tresor am gemerkten Ort); der gemerkte Ort bleibt, kein Ersatzspeicher.
                call.resolve(new JSObject().put("status", "nicht_erreichbar").put("code", code(e)).put("id", id).put("ort", prefs().getString("name", ortName(uri))));
            }
        });
    }
    @PluginMethod public void verbinden(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "gewaehlt");
    }
    @ActivityCallback private void gewaehlt(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("Ordnerwahl abgebrochen", "FA_TRESOR_ABGEBROCHEN"); return;
        }
        String uri = data.getData().toString();
        try {
            int benoetigt = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
            vorWahlMerken(data.getData());
            if ((data.getFlags() & benoetigt) != benoetigt) throw new IOException("FA_TRESOR_FREIGABE_FEHLT");
            getContext().getContentResolver().takePersistableUriPermission(data.getData(),
                Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception e) { ungenutztFreigeben(uri); fehler(call, e); return; }
        // Erst prüfen, ob dort tresorordner.json liegt – sonst gar nicht nach dem Passwort fragen
        // und nie einen neuen, leeren Tresor anlegen.
        worker.execute(() -> {
            try { ProTresorAdapter.tresorOrdnerPruefen(ablage(uri), ortName(uri), false); }
            catch (Exception e) { ungenutztFreigeben(uri); fehler(call, e); return; }
            dialog(call, uri, "", null, null);
        });
    }
    /** Ordnerfreigaben, die die Akte hält (Vorbild Private Akte 0.9.37 PaTresorPlugin.orte): Pro-Tresor, Modellablage, jeder gemerkte
     *  Ordner (Backup, zweiter Ort, Festplatte, Eingang) und jede weitere dauerhafte Freigabe. Gehen mit „akte-hallo“ an Private Brain im
     *  Rahmen; weil dessen ProVault in der Akte nicht angemeldet ist (orteMelden liefe ins Leere), trägt die Akte sie hier selbst in
     *  FremdeOrte ein – Private-Brain-Teile der Hülle geben sie dann nie zurück. Nur lesend; gibt selbst nichts zurück. */
    @PluginMethod public void orte(PluginCall call) {
        java.util.LinkedHashSet<String> alle = new java.util.LinkedHashSet<>();
        alle.add(prefs().getString("uri", ""));
        alle.add(prefs().getString("u_uri", ""));
        alle.addAll(Freigaben.genutzt(getContext(), null));
        try { for (android.content.UriPermission p : getContext().getContentResolver().getPersistedUriPermissions()) alle.add(p.getUri().toString()); }
        catch (Exception e) { /* dann nur die gemerkten */ }
        alle.remove("");
        try { de.familyprojekt.privatebrain.pro.FremdeOrte.melden(getContext(), "familienakte", alle); } catch (Exception e) { /* Anzeige geht trotzdem */ }
        JSArray orte = new JSArray(); for (String o : alle) orte.put(o);
        call.resolve(new JSObject().put("orte", orte));
    }

    @PluginMethod public void entsperren(PluginCall call) {
        dialog(call, prefs().getString("uri", ""), pfad(), prefs().getString("id", ""), null);
    }
    /** nochmal: Text nach einem falschen Passwort – das Fenster kommt damit wieder, bis es passt oder der Nutzer abbricht. */
    private void dialog(PluginCall call, String uri, String pfad, String erwartet, String nochmal) {
        getActivity().runOnUiThread(() -> {
            EditText feld = new EditText(getContext());
            feld.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
            feld.setSaveEnabled(false);
            new AlertDialog.Builder(getActivity()).setTitle("Pro-Tresor entsperren").setView(feld)
                .setMessage(nochmal != null ? nochmal : "Passwort des vorhandenen gemeinsamen Tresors. Es wird kein neuer Tresor angelegt.")
                .setNegativeButton("Abbrechen", (d, w) -> { feld.setText(""); ungenutztFreigeben(uri); call.reject("Abgebrochen", "FA_TRESOR_ABGEBROCHEN"); })
                .setOnCancelListener(d -> { feld.setText(""); ungenutztFreigeben(uri); call.reject("Abgebrochen", "FA_TRESOR_ABGEBROCHEN"); })
                .setPositiveButton("Entsperren", (d, w) -> {
                    char[] geheim = new char[feld.length()];
                    feld.getText().getChars(0, feld.length(), geheim, 0); feld.setText("");
                    worker.execute(() -> {
                        try {
                            Ablage a = ablage(uri, pfad);
                            String id = erwartet == null ? TresorOrdner.kennung(a) : erwartet;
                            ProTresorAdapter neu = ProTresorAdapter.oeffnen(a, id, java.nio.CharBuffer.wrap(geheim));
                            call.resolve(mitHinweisen(uebernehmen(neu, uri, pfad).put("status", "offen").put("uebergaben",true)));
                        } catch (Exception e) {
                            String wieder = ProTresorAdapter.nochmalText(e);
                            if (wieder != null) dialog(call, uri, pfad, erwartet, wieder); else { ungenutztFreigeben(uri); fehler(call, e); }
                        }
                        finally { java.util.Arrays.fill(geheim, '\0'); }
                    });
                }).show();
        });
    }
    /** Ort merken (erst gespeichert, dann gilt er), alten Adapter schließen, ungenutzte Freigabe abgeben. Arbeits-Thread. */
    private JSObject uebernehmen(ProTresorAdapter neu, String uri, String pfad) throws IOException {
        String vorher = prefs().getString("uri", "");
        if (!prefs().edit().putString("uri", uri).putString("pfad", pfad == null ? "" : pfad).putString("id", neu.kennung()).putString("name", anzeige(uri, pfad)).commit()) {
            neu.close(); throw new IOException("FA_TRESOR_ORT_NICHT_GESPEICHERT");
        }
        if (adapter != null && adapter != neu) adapter.close();
        adapter = neu;
        ungenutztFreigeben(vorher);
        // Ist der neue Arbeitsplatz selbst der gemeinsame Tresor, braucht es den zweiten Platz nicht mehr.
        if (neu.kennung().equals(prefs().getString("u_id", ""))) {
            String zweit = prefs().getString("u_uri", "");
            if (prefs().edit().remove("u_uri").remove("u_pfad").remove("u_id").remove("u_name").commit()) {
                if (uebergabeAdapter != null && uebergabeAdapter != neu) uebergabeAdapter.close();
                uebergabeAdapter = null; ungenutztFreigeben(zweit);
            }
        }
        return new JSObject().put("id", neu.kennung()).put("ort", anzeige(uri, pfad));
    }

    // ---------- „Tresor einrichten – nur Speicher wählen“ (Klaus 2026-11-04) ----------
    // Speicher wählen → Hauptordner am Inhalt finden oder (immer „Family_Projekt_de“) anlegen → EIN Passwort.
    // Bis zur Bestätigung im Passwort-Fenster ist nichts geschrieben; ein falsches Passwort darf neu versucht werden.
    @PluginMethod public void einrichten(PluginCall call) { speicherWaehlen(call, "einrichtenGewaehlt", startOrt()); }
    private void speicherWaehlen(PluginCall call, String rueckruf, Uri start) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        // Klaus 10.11.: „nur das Laufwerk wählen“ – die Auswahl öffnet gleich am gemerkten Tresor, sonst oben auf dem Gerätespeicher.
        // Android ab 11 lässt die oberste Ebene eines Laufwerks nicht wählen; dort tippt man „Family_Projekt_de“ an oder legt ihn mit
        // „Neuer Ordner“ an. Ein vorhandener Tresor wird am Inhalt erkannt; ein neuer heißt immer „Family_Projekt_de“ (2.28.144).
        if (start != null && android.os.Build.VERSION.SDK_INT >= 26) intent.putExtra(DocumentsContract.EXTRA_INITIAL_URI, start);
        startActivityForResult(call, intent, rueckruf);
    }
    private Uri startOrt() {
        try {
            String gemerkt = prefs().getString("uri", "");
            if (!gemerkt.isEmpty()) { Uri baum = Uri.parse(gemerkt); return DocumentsContract.buildDocumentUriUsingTree(baum, DocumentsContract.getTreeDocumentId(baum)); }
            return DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:");
        } catch (Exception e) { return null; }
    }
    @ActivityCallback private void einrichtenGewaehlt(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("Speicherwahl abgebrochen", "FA_TRESOR_ABGEBROCHEN"); return;
        }
        String uri = data.getData().toString();
        try {
            int benoetigt = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
            vorWahlMerken(data.getData());
            if ((data.getFlags() & benoetigt) != benoetigt) throw new IOException("FA_TRESOR_FREIGABE_FEHLT");
            getContext().getContentResolver().takePersistableUriPermission(data.getData(), benoetigt);
        } catch (Exception e) { ungenutztFreigeben(uri); fehler(call, e); return; }
        worker.execute(() -> {
            try {
                SafAblage s = ablage(uri);
                Hauptordner.Ergebnis e = ProTresorAdapter.einrichtenPruefen(s, ortName(uri));
                String n = Hauptordner.ANLEGEN_DARIN.equals(e.art) ? ProTresorAdapter.GEMEINSAM : null;
                if (n != null && s.gibtEs(n) && (!s.istOrdner(n) || !s.liste(n).isEmpty())) throw new IOException("TRESOR_NAME_BELEGT");
                if (e.gefunden()) getActivity().runOnUiThread(() -> einrichtenPasswort(call, uri, s, e, n));
                else getActivity().runOnUiThread(() -> neuOderVorhanden(call, uri, s, e, n));
            } catch (Exception e) { ungenutztFreigeben(uri); fehler(call, e); }
        });
    }
    /** 2.28.144 (Klaus: „Bei anderen Nutzern darf das mit den zwei Tresoren gar nicht erst passieren“): in der Wahl liegt kein Tresor –
     *  vor dem Anlegen fragen, ob eine andere App schon einen hat. „Diesen wählen“ ist der vorgewählte Knopf. UI-Thread. */
    private void neuOderVorhanden(PluginCall call, String uri, SafAblage s, Hauptordner.Ergebnis e, String name) {
        AlertDialog d = new AlertDialog.Builder(getActivity()).setTitle("Gibt es schon einen gemeinsamen Tresor?")
            .setMessage("In „" + ortName(uri) + "“ liegt keiner.\n\nHast du in einer anderen App (Private Akte, Private Brain Pro, Workflow PDF Pro, BookLedgerPro) schon einen? "
                + "Er heißt meist „" + ProTresorAdapter.GEMEINSAM + "“. Nimm dann denselben, sonst sehen die Apps ihre Dateien gegenseitig nicht.")
            .setPositiveButton("Diesen wählen", (x, w) -> { ungenutztFreigeben(uri); einrichten(call); })
            .setNegativeButton("Neuen anlegen", (x, w) -> einrichtenPasswort(call, uri, s, e, name))
            .setNeutralButton("Abbrechen", (x, w) -> abbruch(call, uri)).create();
        d.setOnCancelListener(x -> abbruch(call, uri));
        d.setOnShowListener(x -> d.getButton(AlertDialog.BUTTON_POSITIVE).requestFocus());
        d.show();
    }

    // ---------- 2.28.144: Übergaben in den gemeinsamen Tresor, die Akte bleibt, wo sie ist ----------
    /** Zweiter Platz für die Anzeige: null = keiner gemerkt. Arbeits-Thread. */
    private JSObject uebergabeOrt() {
        String uri = prefs().getString("u_uri", ""), id = prefs().getString("u_id", "");
        if (uri.isEmpty() || id.isEmpty()) return null;
        JSObject u = new JSObject().put("id", id).put("ort", prefs().getString("u_name", ""));
        try {
            Ablage a = ablage(uri, prefs().getString("u_pfad", ""));
            if (!id.equals(TresorOrdner.kennung(a))) throw new IOException("FA_TRESOR_FREMDE_KENNUNG");
            return u.put("status", uebergabeAdapter == null ? "gesperrt" : "offen");
        } catch (Exception e) {
            if (uebergabeAdapter != null) { uebergabeAdapter.close(); uebergabeAdapter = null; }
            return u.put("status", "nicht_erreichbar").put("code", code(e));
        }
    }
    /** Hat die Ziel-App diesen Tresor schon benutzt? */
    @PluginMethod public void zielBenutzt(PluginCall call) {
        uebergabe(call, (p, c) -> new JSObject().put("benutzt", p.appBenutzt(c.getString("ziel", ""))));
    }
    /** Gemeinsamen Tresor für Übergaben wählen: nur ein vorhandener, nie wird einer angelegt. */
    @PluginMethod public void uebergabeOrtWaehlen(PluginCall call) {
        Uri start; try { start = DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:"); } catch (Exception e) { start = null; }
        // Am Datenträger der Akte beginnen (SD-Karte): dort liegt der gemeinsame Tresor meist direkt daneben.
        try {
            Uri baum = Uri.parse(prefs().getString("uri", ""));
            String tree = DocumentsContract.getTreeDocumentId(baum);
            if ("com.android.externalstorage.documents".equals(baum.getAuthority()) && tree.contains(":"))
                start = DocumentsContract.buildDocumentUri(baum.getAuthority(), tree.substring(0, tree.indexOf(':') + 1));
        } catch (Exception e) { /* dann oben auf dem Gerätespeicher */ }
        speicherWaehlen(call, "uebergabeOrtGewaehlt", start);
    }
    @ActivityCallback private void uebergabeOrtGewaehlt(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) { call.reject("Speicherwahl abgebrochen", "FA_TRESOR_ABGEBROCHEN"); return; }
        String uri = data.getData().toString();
        try {
            int benoetigt = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
            vorWahlMerken(data.getData());
            if ((data.getFlags() & benoetigt) != benoetigt) throw new IOException("FA_TRESOR_FREIGABE_FEHLT");
            getContext().getContentResolver().takePersistableUriPermission(data.getData(), benoetigt);
        } catch (Exception e) { ungenutztFreigeben(uri); fehler(call, e); return; }
        worker.execute(() -> {
            try {
                SafAblage s = ablage(uri);
                Hauptordner.Ergebnis e = ProTresorAdapter.einrichtenPruefen(s, ortName(uri));
                if (!e.gefunden()) throw new IOException("FA_TRESOR_NICHT_VORHANDEN");
                String id = TresorOrdner.kennung(ablage(uri, e.pfad));
                if (id.equals(prefs().getString("id", ""))) throw new IOException("FA_TRESOR_SCHON_ARBEITSPLATZ");
                uebergabeDialog(call, uri, e.pfad, id, null);
            } catch (Exception e) { ungenutztFreigeben(uri); fehler(call, e); }
        });
    }
    @PluginMethod public void uebergabeOrtEntsperren(PluginCall call) {
        uebergabeDialog(call, prefs().getString("u_uri", ""), prefs().getString("u_pfad", ""), prefs().getString("u_id", ""), Boolean.TRUE.equals(call.getBoolean("bisheriger")) ? "Das Passwort deines bisherigen Tresors." : null);
    }
    @PluginMethod public void uebergabeOrtVergessen(PluginCall call) {
        worker.execute(() -> {
            String uri = prefs().getString("u_uri", "");
            if (!prefs().edit().remove("u_uri").remove("u_pfad").remove("u_id").remove("u_name").commit()) { fehler(call, new IOException("FA_TRESOR_ORT_NICHT_GESPEICHERT")); return; }
            if (uebergabeAdapter != null) { uebergabeAdapter.close(); uebergabeAdapter = null; }
            ungenutztFreigeben(uri); call.resolve();
        });
    }
    /** Nach dem geprüften Umzug der Akte: der gemeinsame Tresor wird ihr Arbeitsplatz. Der bisherige Ordner bleibt unverändert liegen
     *  und bleibt als zweiter Platz lesbar, bis der Nutzer ihn vergisst (Dokumente, die nicht umziehen konnten). */
    @PluginMethod public void uebergabeOrtWirdArbeitsplatz(PluginCall call) {
        worker.execute(() -> {
            try {
                ProTresorAdapter neu = uebergabeAdapter;
                if (neu == null || !neu.kennung().equals(call.getString("vaultId", ""))) throw new IOException("FA_TRESOR_GESPERRT");
                SharedPreferences p = prefs();
                if (!p.edit().putString("uri", p.getString("u_uri", "")).putString("pfad", p.getString("u_pfad", "")).putString("id", p.getString("u_id", "")).putString("name", p.getString("u_name", ""))
                    .putString("u_uri", p.getString("uri", "")).putString("u_pfad", p.getString("pfad", "")).putString("u_id", p.getString("id", "")).putString("u_name", p.getString("name", "")).commit())
                    throw new IOException("FA_TRESOR_ORT_NICHT_GESPEICHERT");
                uebergabeAdapter = adapter; adapter = neu;
                call.resolve(mitHinweisen(new JSObject().put("status", "offen").put("id", neu.kennung()).put("ort", prefs().getString("name", ""))));
            } catch (Exception e) { fehler(call, e); }
        });
    }
    private void uebergabeDialog(PluginCall call, String uri, String pfad, String id, String nochmal) {
        getActivity().runOnUiThread(() -> {
            EditText feld = new EditText(getContext());
            feld.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD); feld.setSaveEnabled(false);
            Runnable zu = () -> { feld.setText(""); abbruch(call, uri); };
            new AlertDialog.Builder(getActivity()).setTitle(Boolean.TRUE.equals(call.getBoolean("bisheriger")) ? "Bisherigen Tresor öffnen" : "Gemeinsamen Tresor öffnen").setView(feld)
                .setMessage(anzeige(uri, pfad) + "\n\n" + (nochmal != null ? nochmal : "Das Passwort dieses Tresors (dasselbe wie in den anderen Pro-Apps). Deine Akte bleibt, wo sie ist."))
                .setNegativeButton("Abbrechen", (d, w) -> zu.run()).setOnCancelListener(d -> zu.run())
                .setPositiveButton("Öffnen", (d, w) -> {
                    char[] geheim = new char[feld.length()]; feld.getText().getChars(0, feld.length(), geheim, 0); feld.setText("");
                    worker.execute(() -> {
                        try {
                            ProTresorAdapter neu = ProTresorAdapter.oeffnen(ablage(uri, pfad), id, java.nio.CharBuffer.wrap(geheim));
                            String vorher = prefs().getString("u_uri", "");
                            if (!prefs().edit().putString("u_uri", uri).putString("u_pfad", pfad == null ? "" : pfad).putString("u_id", id).putString("u_name", anzeige(uri, pfad)).commit()) {
                                neu.close(); throw new IOException("FA_TRESOR_ORT_NICHT_GESPEICHERT");
                            }
                            if (uebergabeAdapter != null) uebergabeAdapter.close();
                            uebergabeAdapter = neu; ungenutztFreigeben(vorher);
                            call.resolve(mitHinweisen(new JSObject().put("status", "offen").put("id", id).put("ort", anzeige(uri, pfad))));
                        } catch (Exception e) {
                            String wieder = ProTresorAdapter.nochmalText(e);
                            if (wieder != null) uebergabeDialog(call, uri, pfad, id, wieder); else { ungenutztFreigeben(uri); fehler(call, e); }
                        }
                        finally { java.util.Arrays.fill(geheim, '\0'); }
                    });
                }).show();
        });
    }

    private LinearLayout kasten() {
        LinearLayout box = new LinearLayout(getContext()); box.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (20 * getContext().getResources().getDisplayMetrics().density); box.setPadding(pad, pad / 2, pad, 0);
        return box;
    }
    private void abbruch(PluginCall call, String uri) { ungenutztFreigeben(uri); call.reject("Abgebrochen", "FA_TRESOR_ABGEBROCHEN"); }
    /** EIN Passwort-Fenster. Gefunden: das Passwort des Tresors (falsch → neu versuchen). Neu: zweimal + Bestätigung. UI-Thread. */
    private void einrichtenPasswort(PluginCall call, String uri, SafAblage s, Hauptordner.Ergebnis e, String name) {
        boolean neu = !e.gefunden();
        String zeige = e.gefunden() ? (e.pfad.isEmpty() ? ortName(uri) : ortName(uri) + "/" + e.pfad) : name == null ? ortName(uri) : ortName(uri) + "/" + name;
        LinearLayout box = kasten();
        TextView ort = new TextView(getContext()); ort.setText((neu ? "Neu: " : "Gefunden: ") + zeige); box.addView(ort);
        TextView hilfe = new TextView(getContext());
        hilfe.setText(neu ? "Ein Passwort für den neuen gemeinsamen Tresor. Es verlässt das Gerät nie. Mindestens 10 Zeichen."
            : "Das Passwort dieses Tresors (dasselbe wie in den anderen Pro-Apps). Es wird kein neuer Tresor angelegt.");
        box.addView(hilfe);
        EditText erstes = new EditText(getContext()), zweites = new EditText(getContext());
        for (EditText f : new EditText[] { erstes, zweites }) { f.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD); f.setSaveEnabled(false); }
        erstes.setHint("Passwort"); zweites.setHint("Passwort wiederholen");
        box.addView(erstes); if (neu) box.addView(zweites);
        CheckBox notiert = new CheckBox(getContext());
        notiert.setText("Ich habe das Passwort sicher notiert. Ohne Passwort kann niemand die Dateien wieder lesen.");
        if (neu) box.addView(notiert);
        TextView status = new TextView(getContext()); box.addView(status);
        android.widget.ScrollView scroll = new android.widget.ScrollView(getContext()); scroll.addView(box);
        Runnable leeren = () -> { erstes.setText(""); zweites.setText(""); };
        AlertDialog d = new AlertDialog.Builder(getActivity()).setTitle(neu ? "Tresor einrichten" : "Tresor öffnen").setView(scroll)
            .setNegativeButton("Abbrechen", (x, w) -> { leeren.run(); abbruch(call, uri); })
            .setPositiveButton(neu ? "Einrichten" : "Öffnen", null).create();
        d.setOnCancelListener(x -> { leeren.run(); abbruch(call, uri); });
        d.setOnShowListener(x -> d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            char[] geheim = new char[erstes.length()]; erstes.getText().getChars(0, erstes.length(), geheim, 0);
            if (neu) {
                char[] wieder = new char[zweites.length()]; zweites.getText().getChars(0, zweites.length(), wieder, 0);
                boolean gleich = java.util.Arrays.equals(geheim, wieder); java.util.Arrays.fill(wieder, '\0');
                if (Character.codePointCount(geheim, 0, geheim.length) < TresorOrdner.MIN_PASSWORT || !gleich || !notiert.isChecked()) {
                    java.util.Arrays.fill(geheim, '\0');
                    status.setText("Bitte mindestens 10 Zeichen, zweimal gleich, und das Notieren bestätigen."); return;
                }
            }
            leeren.run(); d.setCancelable(false);
            d.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false); d.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(false);
            status.setText(neu ? "Tresor wird angelegt …" : "Passwort wird geprüft …");
            worker.execute(() -> {
                try {
                    ProTresorAdapter.Einrichtung r = ProTresorAdapter.einrichten(s, e, name, java.nio.CharBuffer.wrap(geheim));
                    JSObject antwort = mitHinweisen(uebernehmen(r.adapter, uri, r.pfad).put("status", "offen").put("uebergaben", true).put("angelegt", r.angelegt));
                    getActivity().runOnUiThread(() -> { d.dismiss(); call.resolve(antwort); });
                } catch (Exception f) {
                    String c = code(f);
                    if (!neu && "TRESOR_PASSWORT_FALSCH".equals(c)) getActivity().runOnUiThread(() -> {
                        status.setText(ProTresorAdapter.nochmalText(f));
                        d.setCancelable(true); d.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(true); d.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(true);
                    });
                    else { ungenutztFreigeben(uri); getActivity().runOnUiThread(d::dismiss); fehler(call, f); }
                } finally { java.util.Arrays.fill(geheim, '\0'); }
            });
        }));
        d.show(); erstes.requestFocus();
    }

    private ProTresorAdapter offen(PluginCall call) throws IOException {
        String gefragt = call.getString("vaultId", "");
        if (uebergabeAdapter != null && uebergabeAdapter.kennung().equals(gefragt)) return uebergabeAdapter;
        if (adapter == null) throw new IOException("FA_TRESOR_GESPERRT");
        if (!adapter.kennung().equals(gefragt)) throw new IOException("FA_TRESOR_FREMDE_KENNUNG");
        return adapter;
    }
    @PluginMethod public void speichern(PluginCall call) {
        worker.execute(() -> {
            try {
                ProTresorAdapter p = offen(call);
                String data = call.getString("data", "");
                if (data.length() > ((ProTresorAdapter.MAX_BYTES + 2L) / 3) * 4) throw new IOException("FA_DOKUMENT_ZU_GROSS");
                byte[] bytes = Base64.decode(data, Base64.NO_WRAP);
                Eintrag e = p.ablegen(call.getString("documentId", ""), call.getString("name", ""), call.getString("mime", ""),
                    call.getData().optLong("date", 0), new ByteArrayInputStream(bytes), call.getString("auszug", ""), call.getString("ordner", ""));
                call.resolve(mitHinweisen(new JSObject().put("entryId", e.id).put("vaultId", p.kennung()).put("sha256", e.sha256).put("size", e.groesse)));
            } catch (Exception e) { fehler(call, e); }
        });
    }
    @PluginMethod public void lesen(PluginCall call) {
        worker.execute(() -> {
            try { byte[] bytes = offen(call).lesen(call.getString("entryId", ""));
                call.resolve(mitHinweisen(new JSObject().put("data", Base64.encodeToString(bytes, Base64.NO_WRAP))));
            } catch (Exception e) { fehler(call, e); }
        });
    }
    private interface UebergabeAktion { JSObject aus(ProTresorAdapter p, PluginCall call) throws Exception; }
    private void uebergabe(PluginCall call,UebergabeAktion aktion) {
        worker.execute(() -> { try { call.resolve(mitHinweisen(aktion.aus(offen(call),call))); } catch(Exception e) { fehler(call,e); } });
    }
    @PluginMethod public void uebergabeEingang(PluginCall call) {
        uebergabe(call,(p,c) -> new JSObject().put("items",new JSArray(Json.schreiben(p.uebergabeEingang()))));
    }
    @PluginMethod public void uebergabeLesen(PluginCall call) {
        uebergabe(call,(p,c) -> {
            String id=c.getString("entryId","");
            return new JSObject().put("vertrag",new JSObject(Json.schreiben(p.uebergabeBeschreibung(id))))
                .put("data",Base64.encodeToString(p.uebergabeLesen(id),Base64.NO_WRAP));
        });
    }
    @PluginMethod public void uebergabeQuittieren(PluginCall call) {
        uebergabe(call,(p,c) -> { p.uebergabeQuittieren(c.getString("entryId",""),c.getString("sha256","")); return new JSObject().put("stand","im-eingang"); });
    }
    @PluginMethod public void uebergabeGesendetLesen(PluginCall call) {
        uebergabe(call,(p,c) -> new JSObject().put("data",Base64.encodeToString(p.uebergabeGesendetLesen(c.getString("ziel",""),c.getString("entryId","")),Base64.NO_WRAP)));
    }
    @PluginMethod public void uebergabeStand(PluginCall call) {
        uebergabe(call,(p,c) -> new JSObject().put("bestaetigt",p.uebergabeStand(c.getString("ziel",""),c.getString("entryId",""))));
    }
    @PluginMethod public void uebergabeSenden(PluginCall call) {
        uebergabe(call,(p,c) -> {
            String data=c.getString("data","");
            if(data.length()>((ProTresorAdapter.MAX_BYTES+2L)/3)*4) throw new IOException("FA_DOKUMENT_ZU_GROSS");
            byte[] bytes=Base64.decode(data,Base64.NO_WRAP);
            Eintrag e=p.uebergabeSenden(c.getString("ziel",""),c.getString("transferId",""),c.getString("documentId",""),c.getString("bezug",""),c.getString("name",""),c.getString("mime",""),new ByteArrayInputStream(bytes));
            return new JSObject().put("vaultId",p.kennung()).put("entryId",e.id).put("sha256",e.sha256).put("size",e.groesse).put("stand","weitergegeben");
        });
    }
    /** 2.28.145: Dateien, die im Übergabefach liegen, aber in keinem Inhaltsverzeichnis stehen. Nur auf Tipp, nur nennen. */
    @PluginMethod public void ohneEintrag(PluginCall call) {
        uebergabe(call,(p,c) -> new JSObject().put("items",new JSArray(Json.schreiben(p.ohneEintrag()))));
    }
    // Stufe C (Plan Pseudonymisieren): Profile für die Maske im gemeinsamen Fach „profile“.
    @PluginMethod public void profilLesen(PluginCall call) {
        uebergabe(call,(p,c) -> new JSObject().put("items",new JSArray(Json.schreiben(p.profilLesen()))));
    }
    @PluginMethod public void profilSchreiben(PluginCall call) {
        uebergabe(call,(p,c) -> {
            String text=c.getString("text","");
            if(text.length()>Profile.MAX_BYTES) throw new IOException("TRESOR_PROFIL_GROESSE");
            Eintrag e=p.profilSchreiben(text);
            return new JSObject().put("vaultId",p.kennung()).put("entryId",e.id).put("sha256",e.sha256).put("size",e.groesse);
        });
    }
    @PluginMethod public void sperren(PluginCall call) {
        worker.execute(() -> { alleSperren(); call.resolve(); });
    }
    private void alleSperren() {
        if (adapter != null) adapter.close();
        if (uebergabeAdapter != null) uebergabeAdapter.close();
        adapter = null; uebergabeAdapter = null;
    }
    @Override protected void handleOnDestroy() {
        worker.execute(this::alleSperren);
        worker.shutdown();
    }
}
