// Aus lausiklauskn-png/Private-Akte android/app/src/main/java/de/familyprojekt/privateakte/PaBankPlugin.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeMap;

/** Schalter und Abholstelle für die Meldungen der Bank-App. Die Seite holt die wartenden Meldungen, schreibt sie ins Register und quittiert erst danach. */
@CapacitorPlugin(name = "PaBank")
public final class PaBankPlugin extends Plugin {
    private boolean erlaubt() {
        String l = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners"); if (l == null) return false; ComponentName wir = BankAblage.dienst(getContext());
        for (String x : l.split(":")) if (wir.equals(ComponentName.unflattenFromString(x))) return true; return false;
    }
    @PluginMethod public void stand(PluginCall call) { call.resolve(new JSObject().put("paket", BankAblage.paket(getContext())).put("name", BankAblage.name(getContext())).put("erlaubt", erlaubt()).put("eingeschraenkt", Build.VERSION.SDK_INT >= 33)); }
    /** Nur die Apps mit einem Symbol auf dem Startbildschirm (Manifest: queries), zur Wahl der Bank-App. */
    @PluginMethod public void apps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager(); TreeMap<String, String> l = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)) { String p = r.activityInfo.packageName; if (!p.equals(getContext().getPackageName())) l.put(r.loadLabel(pm) + "\u0000" + p, p); }
        JSArray a = new JSArray(); for (String k : l.keySet()) a.put(new JSObject().put("name", k.substring(0, k.indexOf('\u0000'))).put("paket", l.get(k))); call.resolve(new JSObject().put("apps", a));
    }
    @PluginMethod public void einschalten(PluginCall call) {
        String paket = call.getString("paket", ""), name = call.getString("name", ""); if (paket == null || !paket.matches("[A-Za-z][\\w.]{2,200}")) { call.reject("PA_BANK_APP_FEHLT"); return; }
        try { BankAblage.schalten(getContext(), paket, name); call.resolve(new JSObject().put("erlaubt", erlaubt())); } catch (java.io.IOException e) { call.reject("PA_BANK_EINSCHALTEN"); }
    }
    /** Öffnet die Seite von Android, auf der man das Mitlesen erlaubt oder wieder nimmt. */
    @PluginMethod public void einstellungen(PluginCall call) {
        try { Intent i = Build.VERSION.SDK_INT >= 30 ? new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, BankAblage.dienst(getContext()).flattenToString()) : new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            try { getActivity().startActivity(i); } catch (Exception e) { getActivity().startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); } call.resolve(); }
        catch (Exception e) { call.reject("PA_BANK_EINSTELLUNGEN"); }
    }
    /** Aus: Wahl weg, Dienst abgeschaltet, wartende Meldungen gelöscht. */
    @PluginMethod public void ausschalten(PluginCall call) { try { BankAblage.schalten(getContext(), "", ""); call.resolve(); } catch (java.io.IOException e) { call.reject("PA_BANK_AUSSCHALTEN"); } }
    @PluginMethod public void holen(PluginCall call) {
        JSArray a = new JSArray(); for (BankMeldungen.Eintrag e : BankAblage.alle(getContext())) a.put(new JSObject().put("id", e.id).put("titel", e.titel).put("text", e.text).put("zeit", e.zeit)); call.resolve(new JSObject().put("meldungen", a));
    }
    @PluginMethod public void quittieren(PluginCall call) {
        try { JSArray a = call.getArray("ids", new JSArray()); List<String> l = new ArrayList<>(); for (int i = 0; i < a.length(); i++) l.add(a.getString(i)); BankAblage.weg(getContext(), l); call.resolve(); } catch (Exception e) { call.reject("PA_BANK_QUITTIEREN"); }
    }
}
