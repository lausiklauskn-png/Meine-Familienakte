// Aus lausiklauskn-png/Private-Akte android/app/src/main/java/de/familyprojekt/privateakte/BankAblage.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.security.KeyStore;
import java.util.Collections;
import java.util.List;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;

/** Ablage der wartenden Bank-Meldungen und die Wahl der App. Nur auf diesem Gerät, nie in einem Android-Backup, nie im Protokoll. */
final class BankAblage {
    private static final String NAME = "familienakte-bank-meldungen"; private static final Object SPERRE = new Object();
    private BankAblage() { }
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(NAME, Context.MODE_PRIVATE); }
    static String paket(Context c) { return prefs(c).getString("paket", ""); }
    static String name(Context c) { return prefs(c).getString("name", ""); }
    static ComponentName dienst(Context c) { return new ComponentName(c, BankMeldungDienst.class); }
    /** Ab Werk ist der Dienst abgeschaltet und steht nicht einmal in der Liste von Android; erst „Einschalten“ in der Akte schaltet ihn an. */
    static void schalten(Context c, String paket, String name) throws IOException {
        boolean an = paket != null && !paket.isEmpty();
        synchronized (SPERRE) { // dieselbe Sperre wie `dazu`: eine Mitteilung, die gerade ankommt, liegt entweder vorher da und wird mit gelöscht oder findet keine Wahl mehr
            if (!prefs(c).edit().putString("paket", an ? paket : "").putString("name", an ? name : "").commit()) throw new IOException("WAHL");
            c.getPackageManager().setComponentEnabledSetting(dienst(c), an ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            if (!an) { new AtomicFile(datei(c)).delete(); if (datei(c).exists()) throw new IOException("LOESCHEN"); }
        }
    }
    static File datei(Context c) { return new File(c.getNoBackupFilesDir(), NAME + ".bin"); }
    private static SecretKey schluessel() throws Exception {
        KeyStore k = KeyStore.getInstance("AndroidKeyStore"); k.load(null); java.security.Key da = k.getKey(NAME, null); if (da instanceof SecretKey) return (SecretKey) da;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(NAME, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build()); return g.generateKey();
    }
    private static BankMeldungen laden(Context c) throws Exception { File f = datei(c); if (!f.exists()) return new BankMeldungen(); return BankMeldungen.lesen(new AtomicFile(f).readFully(), schluessel()); }
    private static void sichern(Context c, BankMeldungen m) throws Exception { AtomicFile a = new AtomicFile(datei(c)); byte[] b = m.schreiben(schluessel()); FileOutputStream o = a.startWrite(); try { o.write(b); a.finishWrite(o); } catch (Exception e) { a.failWrite(o); throw e; } }
    /** `von` ist die App, von der die Mitteilung kam: gilt sie nicht mehr als gewählt, wird nichts aufgehoben. */
    static void dazu(Context c, String von, CharSequence titel, CharSequence text, long zeit) { synchronized (SPERRE) { if (von == null || von.isEmpty() || !von.equals(paket(c))) return; try { BankMeldungen m; try { m = laden(c); } catch (Exception beschaedigt) { m = new BankMeldungen(); } if (m.dazu(titel, text, zeit)) sichern(c, m); } catch (Exception still) { /* nie ein Text ins Protokoll; der Kontoauszug bringt die Zahlung später */ } } }
    static List<BankMeldungen.Eintrag> alle(Context c) { synchronized (SPERRE) { try { BankMeldungen m = laden(c); if (m.gesiebt) sichern(c, m); return m.alle(); } catch (Exception e) { return Collections.emptyList(); } } }
    static void weg(Context c, List<String> ids) throws Exception { synchronized (SPERRE) { BankMeldungen m = laden(c); if (m.weg(ids)) sichern(c, m); } }
}
