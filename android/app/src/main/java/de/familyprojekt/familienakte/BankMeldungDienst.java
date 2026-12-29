// Aus lausiklauskn-png/Private-Akte android/app/src/main/java/de/familyprojekt/privateakte/BankMeldungDienst.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Liest Kartenzahlungen aus den Mitteilungen EINER gewählten Bank-App (Haushaltsbuch, Klaus 24.12.2026). Android gibt einem solchen Dienst alle Mitteilungen; hier wird zuerst der
 * Paketname geprüft, vor jedem Blick in den Inhalt – alles andere ist sofort weg. Der Dienst zeigt nichts an, löscht keine Mitteilung, antwortet nie und hat keinen Weg ins Netz.
 */
public class BankMeldungDienst extends NotificationListenerService {
    private static final String[] TEILE = {Notification.EXTRA_TITLE, Notification.EXTRA_TITLE_BIG, Notification.EXTRA_TEXT, Notification.EXTRA_BIG_TEXT, Notification.EXTRA_SUB_TEXT, Notification.EXTRA_SUMMARY_TEXT, Notification.EXTRA_INFO_TEXT};
    @Override public void onNotificationPosted(StatusBarNotification s) {
        String paket = BankAblage.paket(this); if (s == null || paket.isEmpty() || !paket.equals(s.getPackageName())) return;
        nehmen(s);
    }
    /** Nach dem Einschalten oder einem Neustart: was von der Bank-App noch oben in der Leiste steht. */
    @Override public void onListenerConnected() {
        String paket = BankAblage.paket(this); if (paket.isEmpty()) return;
        try { StatusBarNotification[] da = getActiveNotifications(); if (da != null) for (StatusBarNotification s : da) if (paket.equals(s.getPackageName())) nehmen(s); } catch (RuntimeException ignored) { /* Dienst noch nicht verbunden */ }
    }
    private void nehmen(StatusBarNotification s) {
        Notification n = s.getNotification(); if (n == null || n.extras == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return; Bundle e = n.extras;
        // Steht irgendwo in der Mitteilung oder auf ihren Knöpfen etwas von Code oder Freigabe, wird sie ganz verworfen
        for (String k : TEILE) if (BankMeldungen.heikel(e.getCharSequence(k))) return;
        CharSequence[] zeilen = e.getCharSequenceArray(Notification.EXTRA_TEXT_LINES); if (zeilen != null) for (CharSequence z : zeilen) if (BankMeldungen.heikel(z)) return;
        if (n.actions != null) for (Notification.Action a : n.actions) if (a != null && BankMeldungen.heikel(a.title)) return;
        CharSequence lang = e.getCharSequence(Notification.EXTRA_BIG_TEXT), text = lang != null && lang.length() > 0 ? lang : e.getCharSequence(Notification.EXTRA_TEXT);
        BankAblage.dazu(this, s.getPackageName(), e.getCharSequence(Notification.EXTRA_TITLE), text, s.getPostTime());
    }
}
