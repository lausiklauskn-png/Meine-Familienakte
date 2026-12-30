// Aus lausiklauskn-png/Private-Akte android/app/src/main/java/de/familyprojekt/privateakte/ListeAnnehmen.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.List;

/**
 * Verbinden ohne Ziffern (Klaus 29.12.2026: „Peer-to-Peer, da so und so alles auf dem Handy ist“): Mein Rezeptbuch auf demselben Handy reicht hier die Einkaufsliste herein. Unsichtbar, nimmt nur das
 * Angebot an und holt die Akte nach vorn; verbunden wird erst nach dem „Ja“ im Portemonnaie.
 * ⛔ Angenommen wird nur, was Mein Rezeptbuch selbst schickt: Android nennt den Absender (startActivityForResult), geprüft werden Paketname und Signatur. Sonst könnte eine fremde App eine eigene Liste
 * unterschieben. Das Angebot liegt nur im Arbeitsspeicher, höchstens fünf Minuten, und wird genau einmal abgeholt; kein Protokoll, keine Datei.
 */
public final class ListeAnnehmen extends Activity {
    static final List<String> VON = Arrays.asList("de.family_projekt.rezeptbuch", "de.family_projekt.muttis");
    /** SHA-256 des Zertifikats, mit dem Mein Rezeptbuch signiert ist (dort signing/android-certificate.json). */
    static final String ZEUGNIS = "398d28e5ca040613cf7215f916abfca97588b2e347ca6cecd34d72d83a5bd2ae";
    static final long FRIST = 5 * 60000;

    static final class Angebot { final String liste, server; final long bis; Angebot(String l, String s, long b) { liste = l; server = s; bis = b; } }
    private static Angebot wartend;
    static synchronized void merken(Angebot a) { wartend = a; }
    static synchronized boolean wartet() { return wartend != null && SystemClock.elapsedRealtime() < wartend.bis; }
    /** Genau einmal: danach ist es hier weg. */
    static synchronized Angebot abholen() { Angebot a = wartet() ? wartend : null; wartend = null; return a; }

    /** Nur, was ein Schlüssel und eine Adresse sein kann. Ob der Server erlaubt ist (https), prüft der Kern beim Annehmen noch einmal. */
    static Angebot lesen(int v, String liste, String server, String von, long jetzt) {
        boolean hier = server != null && von != null && server.equals("handy:" + von);   // 0.9.82: der Briefkasten liegt in der App, die ihn anbietet, nie in einer dritten
        if (v != 1 || liste == null || !liste.matches("[0-9a-f]{64}") || server == null || !(hier || server.matches("https://[a-z0-9.-]{3,200}(:\\d{1,5})?"))) return null;
        return new Angebot(liste, server, jetzt + FRIST);
    }
    private static String zeugnis(PackageManager pm, String paket) throws Exception {
        PackageInfo p = pm.getPackageInfo(paket, Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES);
        Signature[] s = Build.VERSION.SDK_INT >= 28 && p.signingInfo != null ? p.signingInfo.getApkContentsSigners() : p.signatures;
        if (s == null || s.length != 1) return "";
        StringBuilder h = new StringBuilder(); for (byte b : MessageDigest.getInstance("SHA-256").digest(s[0].toByteArray())) h.append(String.format("%02x", b)); return h.toString();
    }
    private String absender() { ComponentName von = getCallingActivity(); return von == null ? null : von.getPackageName(); }
    /** Ist diese App wirklich Mein Rezeptbuch? Paketname und Signatur, für das Angebot und für jeden Griff in seinen Briefkasten. */
    static boolean istRezeptbuch(Context c, String paket) {
        if (paket == null) return false; boolean pruefbau = (c.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        try {
            String z = zeugnis(c.getPackageManager(), paket); if (VON.contains(paket) && ZEUGNIS.equals(z)) return true;
            // Nur im Prüfbau (nie in einer veröffentlichten App): der Absender trägt denselben Prüfschlüssel wie diese App
            return pruefbau && !z.isEmpty() && z.equals(zeugnis(c.getPackageManager(), c.getPackageName()));
        } catch (Exception e) { return false; }
    }

    @Override protected void onCreate(Bundle stand) {
        super.onCreate(stand); setResult(RESULT_CANCELED);
        try {
            Intent i = getIntent(); Angebot a = i == null || stand != null || !istRezeptbuch(this, absender()) ? null : lesen(i.getIntExtra("v", 0), i.getStringExtra("liste"), i.getStringExtra("server"), absender(), SystemClock.elapsedRealtime());
            if (a != null) { merken(a); startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); setResult(RESULT_OK); }
        } catch (RuntimeException e) { /* unlesbares Angebot: nichts angenommen */ }
        finish(); // vor onResume: diese Seite hat nichts zu zeigen (Theme.NoDisplay)
    }
}
