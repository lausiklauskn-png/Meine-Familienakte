// Aus lausiklauskn-png/Private-Akte android/app/src/test/java/de/familyprojekt/privateakte/ListeAnnehmenTest.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import static org.junit.Assert.*;

import org.junit.Test;

/** Verbinden ohne Ziffern (0.9.78): was als Angebot durchgeht. Alles erfunden; wer der Absender ist, prüft erst der Emulator (ListeAnnehmenEmulatorTest). */
public class ListeAnnehmenTest {
    private static final String L = "0123456789abcdef".repeat(4), S = "https://dateien.example";
    @Test public void brauchbaresKommtDurch() { ListeAnnehmen.Angebot a = ListeAnnehmen.lesen(1, L, S, null, 1000); assertNotNull(a); assertEquals(L, a.liste); assertEquals(S, a.server); assertEquals(1000 + 5 * 60000, a.bis); assertNotNull(ListeAnnehmen.lesen(1, L, S + ":8443", null, 0)); }
    @Test public void allesAndereNicht() {
        for (String l : new String[] { null, "", L.substring(1), L + "0", L.toUpperCase(), L.replace('0', 'g'), L + "\n" }) assertNull(String.valueOf(l), ListeAnnehmen.lesen(1, l, S, null, 0));
        for (String s : new String[] { null, "", "http://dateien.example", "https://", "https://a@b.example", "https://dateien.example/pfad", "https://dateien.example\n", "javascript:alert(1)" }) assertNull(String.valueOf(s), ListeAnnehmen.lesen(1, L, s, "de.beispiel.a", 0));
        assertNull(ListeAnnehmen.lesen(0, L, S, null, 0)); assertNull(ListeAnnehmen.lesen(2, L, S, null, 0));
    }
    @Test public void aufDemHandyNurBeimAbsender() {
        assertNotNull(ListeAnnehmen.lesen(1, L, "handy:de.beispiel.a", "de.beispiel.a", 0));
        for (String s : new String[] { "handy:de.beispiel.b", "handy:", "handy:de.beispiel.a/x", "handy:de.beispiel.a\n", "content://de.beispiel.a" }) assertNull(s, ListeAnnehmen.lesen(1, L, s, "de.beispiel.a", 0));
        assertNull(ListeAnnehmen.lesen(1, L, "handy:null", null, 0));
    }
}
