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
}
