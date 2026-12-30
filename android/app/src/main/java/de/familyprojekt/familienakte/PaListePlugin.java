// Aus lausiklauskn-png/Private-Akte android/app/src/main/java/de/familyprojekt/privateakte/PaListePlugin.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Reicht das Angebot aus Mein Rezeptbuch (ListeAnnehmen) an die Seite weiter. „da“ sagt nur, dass etwas wartet; der Schlüssel geht erst mit `holen` hinüber und ist danach hier weg. */
@CapacitorPlugin(name = "PaListe")
public final class PaListePlugin extends Plugin {
    /** Kommt die Akte nach vorn (auch beim ersten Start, dann wartet das Ereignis auf die Seite), sieht sie nach. */
    @Override protected void handleOnResume() { super.handleOnResume(); if (ListeAnnehmen.wartet()) notifyListeners("da", new JSObject(), true); }
    @PluginMethod public void holen(PluginCall call) {
        ListeAnnehmen.Angebot a = ListeAnnehmen.abholen(); JSObject o = new JSObject(); if (a != null) o.put("v", 1).put("liste", a.liste).put("server", a.server); call.resolve(o);
    }
    /** Mein Rezeptbuch auf diesem Handy, das den Weg ohne Server kennt (ab 0.55.0); sonst null. */
    private static String rezeptbuch(Context c) { for (String p : ListeAnnehmen.VON) if (c.getPackageManager().resolveContentProvider(p + ".handyfach", 0) != null && ListeAnnehmen.istRezeptbuch(c, p)) return p; return null; }
    @PluginMethod public void rezeptbuch(PluginCall call) { call.resolve(new JSObject().put("da", rezeptbuch(getContext()) != null)); }
    /** Dort geht nur das Fenster zum Verbinden auf; übergeben wird erst nach einem Tipp im Rezeptbuch, verbunden erst nach dem „Ja“ hier. */
    @PluginMethod public void oeffnen(PluginCall call) {
        String p = rezeptbuch(getContext()); Intent i = p == null ? null : getContext().getPackageManager().getLaunchIntentForPackage(p); if (i == null) { call.reject("REZEPTBUCH_FEHLT"); return; }
        getActivity().startActivity(i.putExtra("portemonnaie", true)); call.resolve();
    }
    /** Der Briefkasten im Speicher von Mein Rezeptbuch (HandyFach dort): nur die Einkaufsliste, nur Verschlüsseltes, kein Netz. {server: "handy:<App>", art, pfad, token, stand, bytes (Base64)} → {status, stand, bytes}. */
    @PluginMethod public void fach(PluginCall call) {
        String s = call.getString("server", ""), p = s.startsWith("handy:") ? s.substring(6) : ""; if (!ListeAnnehmen.istRezeptbuch(getContext(), p)) { call.reject("REZEPTBUCH_FEHLT"); return; }
        try {
            Bundle b = new Bundle(); for (String k : new String[] { "art", "pfad", "token" }) b.putString(k, call.getString(k)); b.putLong("stand", call.getData().optLong("stand", 0)); String t = call.getString("bytes"); if (t != null) b.putByteArray("bytes", Base64.decode(t, Base64.DEFAULT));
            Bundle r = getContext().getContentResolver().call(Uri.parse("content://" + p + ".handyfach"), "ruf", null, b); if (r == null) { call.reject("REZEPTBUCH_FEHLT"); return; }
            byte[] w = r.getByteArray("bytes"); call.resolve(new JSObject().put("status", r.getInt("status")).put("stand", r.getLong("stand")).put("bytes", w == null ? "" : Base64.encodeToString(w, Base64.NO_WRAP)));
        } catch (RuntimeException e) { call.reject("REZEPTBUCH_FEHLT"); }
    }
}
