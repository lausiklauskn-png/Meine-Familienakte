// Aus lausiklauskn-png/Private-Akte android/app/src/test/java/de/familyprojekt/privateakte/BankMeldungenTest.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.util.Arrays;
import java.util.Collections;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.junit.Test;

/** Wartende Meldungen der Bank-App: was aufgehoben wird, was nie, verschlüsselt hin und zurück. Alles erfunden. */
public class BankMeldungenTest {
    private static final SecretKey K = new SecretKeySpec(new byte[32], "AES");
    private static String les(String s) { Matcher m = Pattern.compile("\\\\u([0-9a-f]{4})").matcher(s); StringBuffer b = new StringBuffer(); while (m.find()) m.appendReplacement(b, Matcher.quoteReplacement(String.valueOf((char) Integer.parseInt(m.group(1), 16)))); return m.appendTail(b).toString(); }
    /** Dieselbe Liste wie einkauf-rechnen.mjs: aufgehoben wird nur eine abgeschlossene Kartenzahlung, nie ein Code und nie eine lange Zahl. */
    @Test public void nurAbgeschlosseneKartenzahlungen() throws Exception {
        java.io.File d = new java.io.File("tests/bank-mitteilungen.tsv"); if (!d.exists()) d = new java.io.File("../../tests/bank-mitteilungen.tsv"); int ja = 0, nein = 0; StringBuilder falsch = new StringBuilder();
        for (String z : new String(java.nio.file.Files.readAllBytes(d.toPath()), "UTF-8").split("\n")) {
            if (z.isEmpty() || z.startsWith("#")) continue; String[] f = z.split("\t", -1); String titel = les(f[1]), text = les(f[2]); BankMeldungen m = new BankMeldungen(); boolean auf = m.dazu(titel, text, 1000), soll = f[0].equals("ja"); if (soll) ja++; else nein++;
            boolean lang = auf && Pattern.compile("(?<!\\d)\\d{4,8}(?!\\d)").matcher((m.alle().get(0).titel + " " + m.alle().get(0).text).replaceAll("\\d{1,2}\\.\\d{1,2}\\.\\d{4}|\\d{4}-\\d\\d-\\d\\d|\\d+[.,]\\d{2}(?!\\d)", "")).find();
            if (auf != soll || lang) falsch.append('\n').append(z, 0, Math.min(z.length(), 140));
        }
        assertEquals("", falsch.toString()); assertTrue(ja > 20 && nein > 200);
    }
    /** Lag schon etwas da, das der heutige Filter nicht nimmt (ältere Fassung), fällt es beim Abholen weg. */
    @Test public void altesWartendesWirdBeimAbholenGesiebt() throws Exception {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.ENCRYPT_MODE, K); byte[] iv = c.getIV(), zu = c.doFinal("1\na\t1000\tBank\tIhre smsTAN für Kartenzahlung 49,90 EUR bei MUSTERSHOP: 483920\nb\t2000\tKartenzahlung\t5,00 EUR, MARKT\n".getBytes("UTF-8")), b = new byte[1 + iv.length + zu.length];
        b[0] = (byte) iv.length; System.arraycopy(iv, 0, b, 1, iv.length); System.arraycopy(zu, 0, b, 1 + iv.length, zu.length); BankMeldungen m = BankMeldungen.lesen(b, K); assertTrue(m.gesiebt); assertEquals(1, m.zahl()); assertEquals("5,00 EUR, MARKT", m.alle().get(0).text); assertFalse(BankMeldungen.lesen(m.schreiben(K), K).gesiebt);
    }
    @Test public void auchKnoepfeUndNebenzeilenVerraten() { for (String t : new String[] {"Freigeben", "Bestätigen", "Code 483920", "483920", "Approve"}) assertTrue(t, BankMeldungen.heikel(t)); for (String t : new String[] {null, "", "Details", "Konto öffnen", "Musterbank"}) assertFalse(t, BankMeldungen.heikel(t)); }
    @Test public void dieselbeMeldungNurEinmalAberZweiGleicheEinkaeufeSindZwei() {
        BankMeldungen m = new BankMeldungen(); assertTrue(m.dazu("Kartenzahlung", "5,00 EUR, MARKT", 1000)); assertFalse(m.dazu("Kartenzahlung", "5,00 EUR, MARKT", 1000)); assertFalse(m.dazu("Kartenzahlung", "5,00 EUR, MARKT", 9000)); assertTrue(m.dazu("Kartenzahlung", "5,00 EUR, MARKT", 200000)); assertEquals(2, m.zahl());
    }
    @Test public void verschluesseltHinUndZurueck() throws Exception {
        BankMeldungen m = new BankMeldungen(); m.dazu("Karten\tzahlung", "5,00 EUR,\nBÄCKEREI MUSTER", 1000); m.dazu("Kartenzahlung", "6,00 EUR", 2000); byte[] b = m.schreiben(K);
        assertFalse(new String(b, "ISO-8859-1").contains("5,00")); BankMeldungen z = BankMeldungen.lesen(b, K); assertEquals("5,00 EUR, BÄCKEREI MUSTER", z.alle().get(0).text); assertEquals(1000, z.alle().get(0).zeit);
        assertTrue(z.weg(Collections.singletonList(z.alle().get(0).id))); assertEquals(1, z.zahl()); assertFalse(z.weg(Arrays.asList("gibt es nicht")));
        b[b.length - 1] ^= 1; try { BankMeldungen.lesen(b, K); fail("verändert, aber angenommen"); } catch (java.security.GeneralSecurityException erwartet) { /* gut */ }
    }
    @Test public void nieMehrAlsDieGrenze() { BankMeldungen m = new BankMeldungen(); for (int i = 0; i < 400; i++) m.dazu("Kartenzahlung", "1,00 EUR " + i, i); assertEquals(BankMeldungen.HOECHSTENS, m.zahl()); assertEquals(100, m.alle().get(0).zeit); }
}
