package de.familyprojekt.familienakte;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;

/** Vordergrunddienst mit Dauer-Meldung (Stufe E). Zeigt nur Text und Fortschritt; die Daten bleiben in der App. */
public class ArbeitDienst extends Service {
    static final String KANAL = "familienakte_arbeit";
    static final int ID = 4711;
    private static String titel = "Familienakte arbeitet", text = "";
    private static int fortschritt = -1, gesamt = -1;

    static void kanal(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;   // Kanäle gibt es erst ab Android 8
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm != null && nm.getNotificationChannel(KANAL) == null) {
            NotificationChannel k = new NotificationChannel(KANAL, "Arbeit im Hintergrund (Eingangsordner)", NotificationManager.IMPORTANCE_LOW);
            k.setDescription("Zeigt, solange die Familienakte Dateien aus dem Eingangsordner verarbeitet.");
            nm.createNotificationChannel(k);
        }
    }
    static Notification meldung(Context ctx) {
        kanal(ctx);
        Intent offen = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        PendingIntent tipp = offen == null ? null : PendingIntent.getActivity(ctx, 0, offen, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, KANAL)
            .setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle(titel).setContentText(text).setOngoing(true).setOnlyAlertOnce(true).setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW);
        if (tipp != null) b.setContentIntent(tipp);
        if (gesamt > 0 && fortschritt >= 0) b.setProgress(gesamt, Math.min(fortschritt, gesamt), false);
        return b.build();
    }
    /** „Fertig“-Mitteilung (Klaus 10.12.2026, Stapel prüfen im Hintergrund): eigener Kanal mit normaler Wichtigkeit, nicht dauerhaft,
     *  Antippen öffnet die App. Ohne Erlaubnis für Meldungen zeigt die Leiste nichts – die App zeigt den Hinweis oben trotzdem. */
    static final String KANAL_FERTIG = "familienakte_fertig";
    static void fertigMelden(Context ctx, String titel, String text) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(KANAL_FERTIG) == null) {
            NotificationChannel k = new NotificationChannel(KANAL_FERTIG, "Fertig im Hintergrund (Stapel prüfen)", NotificationManager.IMPORTANCE_DEFAULT);
            k.setDescription("Meldet, wenn ein Stapel im Hintergrund vorbereitet ist.");
            nm.createNotificationChannel(k);
        }
        Intent offen = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        PendingIntent tipp = offen == null ? null : PendingIntent.getActivity(ctx, 1, offen, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, KANAL_FERTIG)
            .setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle(titel).setContentText(text).setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT);
        if (tipp != null) b.setContentIntent(tipp);
        try { nm.notify(ID + 1, b.build()); } catch (Exception ignoriert) { /* ohne Erlaubnis keine Leiste */ }
    }
    static void aktualisieren(Context ctx, String neuerText, int f, int g) { aktualisieren(ctx, null, neuerText, f, g); }
    /** 2.28.120 (Nachtlauf): Titel der Leistenmeldung mitändern („Familienakte verarbeitet 4 von 97“). */
    static void aktualisieren(Context ctx, String neuerTitel, String neuerText, int f, int g) {
        if (neuerTitel != null && !neuerTitel.isEmpty()) titel = neuerTitel;
        text = neuerText == null ? "" : neuerText; fortschritt = f; gesamt = g;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm != null) { try { nm.notify(ID, meldung(ctx)); } catch (Exception ignoriert) { /* ohne Erlaubnis keine Leiste */ } }
    }

    /** 2.28.120 (Nachtlauf, Klaus' Tablet-Test der 119): der Prozessor bleibt wach, auch bei ausgeschaltetem Bildschirm – solange der
     *  Dienst läuft, höchstens 10 Stunden (danach gibt Android ihn frei, auch wenn die App ihn nicht mehr freigeben konnte). */
    private static PowerManager.WakeLock wach;
    static final long WACH_HOECHSTENS = 10L * 60 * 60 * 1000;
    private void wachHalten() {
        try {
            if (wach == null) { PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE); if (pm == null) return; wach = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "familienakte:arbeit"); wach.setReferenceCounted(false); }
            if (!wach.isHeld()) wach.acquire(WACH_HOECHSTENS);
        } catch (Exception ignoriert) { /* ohne Wachhalten läuft es, solange das Gerät wach ist */ }
    }
    private static void wachLoslassen() { try { if (wach != null && wach.isHeld()) wach.release(); } catch (Exception ignoriert) { /* schon frei */ } }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) { titel = intent.getStringExtra("titel") == null ? titel : intent.getStringExtra("titel"); text = intent.getStringExtra("text") == null ? "" : intent.getStringExtra("text"); }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) startForeground(ID, meldung(this), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            else startForeground(ID, meldung(this));
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        wachHalten();
        return START_NOT_STICKY;
    }
    @Override public void onDestroy() { wachLoslassen(); fortschritt = -1; gesamt = -1; titel = "Familienakte arbeitet"; super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
