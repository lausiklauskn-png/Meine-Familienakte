package de.familyprojekt.familienakte;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Mitteilung „fertig“ nach Arbeit im Hintergrund. Wachhalten, Stand und „Anhalten“ während der Arbeit: ProHintergrund (de.familyprojekt.hintergrund),
 *  angesprochen über app/arbeit-dienst.ts. */
@CapacitorPlugin(name = "FamilienakteArbeit")
public class FamilienakteArbeitPlugin extends Plugin {
    @PluginMethod public void fertig(PluginCall call) {
        FertigMeldung.zeigen(getContext(), call.getString("titel", "Familienakte"), call.getString("text", ""));
        call.resolve(new JSObject().put("ok", true));
    }
    /** Hat Android (oder der Nutzer, bei Samsung auch von selbst) die App für den Hintergrund eingeschränkt? Dann endet auch ein Dienst mit Mitteilung vorzeitig. */
    @PluginMethod public void akku(PluginCall call) {
        android.app.ActivityManager am = getContext().getSystemService(android.app.ActivityManager.class);
        call.resolve(new JSObject().put("eingeschraenkt", android.os.Build.VERSION.SDK_INT >= 28 && am != null && am.isBackgroundRestricted()));
    }
    /** Öffnet die Android-Seite dieser App; dort steht „Akku“. Geändert wird nur, was der Nutzer selbst tippt. */
    @PluginMethod public void akkuOeffnen(PluginCall call) {
        try {
            getContext().startActivity(new android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.fromParts("package", getContext().getPackageName(), null)).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve(new JSObject().put("ok", true));
        } catch (android.content.ActivityNotFoundException e) { call.reject("FA_AKKU_SEITE"); }
    }
}
