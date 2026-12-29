// Aus lausiklauskn-png/Private-Akte android/app/src/main/java/de/familyprojekt/privateakte/BankMeldungen.java (Wortlaut gleich, anderer Paketname). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
package de.familyprojekt.familienakte;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Wartende Meldungen der gewählten Bank-App (Haushaltsbuch, Klaus 24.12.2026), ohne Android prüfbar. Aufgehoben wird nur eine erkennbare, abgeschlossene Kartenzahlung mit einem Betrag;
 * Codes, TANs, Freigaben und alles Fragliche nie. Auf dem Gerät liegt die Liste verschlüsselt (AES-GCM, Schlüssel im Schlüsselspeicher von Android), höchstens {@link #HOECHSTENS} Stück.
 */
final class BankMeldungen {
    static final int HOECHSTENS = 300, LANG = 400, LESEN = 2000;
    // ⛔ Wortgleich mit src/haushalt/meldung-filter.ts (dort beschrieben; test-native vergleicht), beide laufen über tests/bank-mitteilungen.tsv.
    static final String GEHEIM = "tans?(?!\\p{L})|tan[ -]?(?:nummer|code|verfahren|liste|eingabe|generator)|(?<!\\p{L})t[ ._-]a[ ._-]n(?!\\p{L})|(?<!\\p{L})(?:sms|app|mobile|online)?[ -]?pins?(?!\\p{L})|code|kode|passwor|kennwort|geheimzahl|kennzahl|einmal|one[ -]?time|(?<!\\p{L})otp(?!\\p{L})|3[ -]?d[ -]?secure|identity ?check|verified by|sicherheits|security|best(?:ä|ae|a)tig(?!t(?!\\p{L}))|autorisier(?!t(?!\\p{L}))|authori[sz](?!ed(?!\\p{L}))|freigab|freigeb|freizug|freischalt|confirm(?!ed(?!\\p{L}))|approv(?!ed(?!\\p{L}))|verif|authenti|anmeld|einlog|login|zugang|registrier";
    static final String SONST = "\\?|(?<!\\p{L})(?:nicht|noch|bitte|muss|m(?:ü|ue)ssen|soll|sollen|wird|werden|offen|tippen|klicken|(?:ö|oe)ffnen|not|please|must|needs?|tap|click|open)(?!\\p{L})|wart(?:e|et|en)(?!\\p{L})|ausstehend|angefragt|anfrage|request|required|pending|waiting|abgelehnt|fehlgeschlagen|gescheitert|storn|widerruf|declin|reject|failed|cancel|revers|r(?:ü|ue)ck(?:erstatt|zahl|buch)|erstatt|refund|gutschr|gutgeschr|eingang|erhalten|received|credited|deposit|kontostand|saldo|guthaben|verf(?:ü|ue)gbar|verf(?:ü|ue)gungsrahmen|kreditrahmen|restbetrag|balance|available|(?<!\\p{L})limits?(?!\\p{L})|geldautomat|bargeld|auszahlung|abhebung|abgehoben|withdraw|cashback|(?<!\\p{L})atm(?!\\p{L})|(?:ü|ue)berweis|lastschrift|dauerauftrag|f(?:ä|ae)llig|unbezahlt|mahnung|angebot|gewinn|sichern|gratis|bonus|pr(?:ä|ae)mie|jetzt|rabatt";
    static final String KARTE = "kart(?:e|en)[ -]?(?:zahlung|umsatz|verf(?:ü|ue)gung|einsatz)|zahlung mit (?:der |ihrer |deiner )?karte|giro ?card|(?:kredit|debit|giro|ec)[ -]?karte|debit|visa(?!\\p{L})|master ?card|maestro|american express|(?:be|ge)zahlt|autorisiert|card (?:payment|purchase|transaction)|purchase|(?<!\\p{L})(?:paid|spent)(?!\\p{L})|authori[sz]ed";
    static final String GELD = "(?<![\\d.,])(?:\\d{1,3}(?:[.,]\\d{3})+[.,]\\d{2}|\\d{1,6}[.,]\\d{2})(?!\\d) ?(?:eur|euro|€|usd|us\\$|\\$|gbp|£|chf|pln|dkk|sek|nok|czk|huf|try)(?!\\p{L})|(?<!\\p{L})(?:eur|euro|€|usd|us\\$|\\$|gbp|£|chf|pln|dkk|sek|nok|czk|huf|try) ?(?:\\d{1,3}(?:[.,]\\d{3})+[.,]\\d{2}|\\d{1,6}[.,]\\d{2})(?!\\d)(?![.,]\\d)";
    static final String FREI = "(?<!\\d)(?:0?[1-9]|[12]\\d|3[01])\\.(?:0?[1-9]|1[0-2])\\.(?:20\\d{2}|\\d{2})?(?!\\d)|(?<!\\d)20\\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])(?!\\d)|(?<!\\d)(?:0?[1-9]|[12]\\d|3[01])/(?:0?[1-9]|1[0-2])/20\\d{2}(?!\\d)|(?<!\\d)(?:[01]?\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?(?!\\d)";
    static final String ZIFFERN = "\\d+(?:[ ._/–—-]{1,3}\\d+)*";
    static final String KENNUNG = "(?:karten?(?:nummer|nr)?\\.?|card|endziffern?|endet auf|ending(?: in)?)[ :.*x•#-]*$";
    private static Pattern p(String s) { return Pattern.compile(s, Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE); }
    private static final Pattern geheim = p(GEHEIM), sonst = p(SONST), karte = p(KARTE), geld = p(GELD), frei = p(FREI), ziffern = p(ZIFFERN), kennung = p(KENNUNG), vorCode = p("[:=#] ?$");
    /** Kennung, Titel, Text, Zeit der Meldung */
    static final class Eintrag { final String id, titel, text; final long zeit; Eintrag(String id, String titel, String text, long zeit) { this.id = id; this.titel = titel; this.text = text; this.zeit = zeit; } }
    /** Beim Lesen fiel etwas weg, das der heutige Filter nicht mehr nimmt: die Ablage schreibt sich dann neu. */
    boolean gesiebt;
    private final Map<String, Eintrag> liste = new LinkedHashMap<>();

    static String glatt(CharSequence t) { return t == null ? "" : Normalizer.normalize(t, Normalizer.Form.NFKC).replaceAll("[\\p{Cf}\\p{Mn}\\p{Me}]", "").replaceAll("[\\p{Cc}\\s\\p{Z}]+", " ").trim(); }
    private static String leer(Pattern p, String t) { Matcher m = p.matcher(t); char[] c = t.toCharArray(); while (m.find()) Arrays.fill(c, m.start(), m.end(), '§'); return new String(c); }
    /** Text ohne lange Zahlen; null: darin steht etwas, das ein Code sein könnte. Betrag, Tag und Uhrzeit zählen nicht. */
    static String ohneZahlen(String t) {
        for (int i = 0; i < t.length(); i++) if (Character.isDigit(t.charAt(i)) && (t.charAt(i) < '0' || t.charAt(i) > '9')) return null;
        String rest = leer(geld, leer(frei, t)); StringBuilder aus = new StringBuilder(); int ab = 0; Matcher m = ziffern.matcher(rest);
        while (m.find()) {
            String[] teile = m.group().split("[^0-9]+"); int n = 0; for (String x : teile) n += x.length(); if (n <= 3) continue; String vor = rest.substring(0, m.start());
            if (n <= 8 && (n >= 6 || (teile.length > 1 && n >= 5) || teile.length > 2 || (vorCode.matcher(vor).find() && !kennung.matcher(vor).find()))) return null;
            aus.append(t, ab, m.start()); ab = m.end();
        }
        return aus.append(t.substring(ab)).toString().replaceAll(" +", " ").trim();
    }
    /** Geheimes in irgendeinem Teil der Mitteilung, auch in ihren Knöpfen? */
    static boolean heikel(CharSequence t) { if (t == null) return false; String g = glatt(t); return t.length() > LESEN || geheim.matcher(g).find() || ohneZahlen(g) == null; }
    /** Titel und Text, wie sie aufgehoben werden dürfen, sonst null. */
    static String[] pruefen(CharSequence titel, CharSequence text) {
        if (heikel(titel) || heikel(text)) return null; String a = ohneZahlen(glatt(titel)), b = ohneZahlen(glatt(text)); if (a == null || b == null) return null; String ganz = a + "\n" + b;
        if (geheim.matcher(ganz).find() || sonst.matcher(ganz).find() || !karte.matcher(ganz).find()) return null; Set<String> cent = new HashSet<>(); Matcher m = geld.matcher(ganz); while (m.find()) cent.add(m.group().replaceAll("[^0-9]", ""));
        return cent.size() == 1 ? new String[] {a, b} : null;
    }
    private static String kurz(String s) { return s.length() > LANG ? s.substring(0, LANG) : s; }
    /** Android meldet dieselbe Mitteilung oft mehrmals (Aktualisierung, Neustart des Dienstes): derselbe Text binnen einer Minute ist eine. */
    boolean dazu(CharSequence titel, CharSequence text, long zeit) {
        String[] ok = pruefen(titel, text); if (ok == null) return false; String a = kurz(ok[0]), b = kurz(ok[1]);
        String id = Long.toString(zeit, 36) + "-" + Integer.toHexString((a + "\n" + b).hashCode()); if (liste.containsKey(id)) return false;
        for (Eintrag e : liste.values()) if (Math.abs(e.zeit - zeit) < 60000 && e.titel.equals(a) && e.text.equals(b)) return false;
        liste.put(id, new Eintrag(id, a, b, zeit)); while (liste.size() > HOECHSTENS) liste.remove(liste.keySet().iterator().next()); return true;
    }
    List<Eintrag> alle() { return new ArrayList<>(liste.values()); }
    boolean weg(List<String> ids) { return liste.keySet().removeAll(ids); }
    int zahl() { return liste.size(); }

    /** Eine Zeile je Meldung, mit Tab getrennt; Tabs und Umbrüche kommen in den Texten nicht vor (`kurz`). */
    byte[] schreiben(SecretKey schluessel) throws GeneralSecurityException {
        StringBuilder s = new StringBuilder("1\n"); for (Eintrag e : liste.values()) s.append(e.id).append('\t').append(String.format(Locale.ROOT, "%d", e.zeit)).append('\t').append(e.titel).append('\t').append(e.text).append('\n');
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.ENCRYPT_MODE, schluessel); byte[] iv = c.getIV(), zu = c.doFinal(s.toString().getBytes(StandardCharsets.UTF_8)), aus = new byte[1 + iv.length + zu.length];
        aus[0] = (byte) iv.length; System.arraycopy(iv, 0, aus, 1, iv.length); System.arraycopy(zu, 0, aus, 1 + iv.length, zu.length); return aus;
    }
    static BankMeldungen lesen(byte[] b, SecretKey schluessel) throws GeneralSecurityException, IOException {
        BankMeldungen m = new BankMeldungen(); if (b == null || b.length == 0) return m; int n = b[0]; if (n < 12 || n > 16 || b.length < 1 + n + 16) throw new IOException("BESCHAEDIGT");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.DECRYPT_MODE, schluessel, new GCMParameterSpec(128, Arrays.copyOfRange(b, 1, 1 + n)));
        for (String z : new String(c.doFinal(b, 1 + n, b.length - 1 - n), StandardCharsets.UTF_8).split("\n")) { String[] f = z.split("\t", -1); if (f.length == 4) try { if (pruefen(f[2], f[3]) == null) m.gesiebt = true; else m.liste.put(f[0], new Eintrag(f[0], f[2], f[3], Long.parseLong(f[1]))); } catch (NumberFormatException ignored) { /* Zeile weg, die übrigen bleiben */ } }
        return m;
    }
}
