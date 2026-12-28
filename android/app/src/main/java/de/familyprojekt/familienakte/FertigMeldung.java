package de.familyprojekt.familienakte;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;

/** „Fertig“-Mitteilung (Klaus 10.12.2026, Stapel prüfen im Hintergrund): eigener Kanal mit normaler Wichtigkeit, nicht dauerhaft, Antippen öffnet die App.
 *  Ohne Erlaubnis für Meldungen zeigt die Leiste nichts – die App zeigt den Hinweis oben trotzdem. Die Dauer-Meldung während der Arbeit kommt seit 2.28.145 aus
 *  dem gemeinsamen Baustein der Pro-Apps (de.familyprojekt.hintergrund). */
final class FertigMeldung {
    private static final String KANAL = "familienakte_fertig";
    private static final int NUMMER = 4712;
    private FertigMeldung() { }
    static void zeigen(Context ctx, String titel, String text) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(KANAL) == null) {
            NotificationChannel k = new NotificationChannel(KANAL, "Fertig im Hintergrund (Stapel prüfen)", NotificationManager.IMPORTANCE_DEFAULT);
            k.setDescription("Meldet, wenn ein Stapel im Hintergrund vorbereitet ist.");
            nm.createNotificationChannel(k);
        }
        Intent offen = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        PendingIntent tipp = offen == null ? null : PendingIntent.getActivity(ctx, 1, offen, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, KANAL)
            .setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle(titel).setContentText(text).setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT);
        if (tipp != null) b.setContentIntent(tipp);
        try { nm.notify(NUMMER, b.build()); } catch (Exception ignoriert) { /* ohne Erlaubnis keine Leiste */ }
    }
}
