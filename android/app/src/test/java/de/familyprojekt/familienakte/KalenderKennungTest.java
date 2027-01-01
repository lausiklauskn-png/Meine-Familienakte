package de.familyprojekt.familienakte;

import static org.junit.Assert.*;
import org.junit.Test;

/** 2.28.137: jede Folge einer Serie hat eine eigene Kennung; ein einzelner Termin behält seine EVENT_ID. */
public class KalenderKennungTest {
    @Test public void folgenEinerSerieSindVerschieden() {
        String a = FamilienakteKalenderPlugin.kennung(12, 1766500000000L, "FREQ=WEEKLY", "", 0, 0), b = FamilienakteKalenderPlugin.kennung(12, 1767104800000L, "FREQ=WEEKLY", "", 0, 0);
        assertEquals("12#1766500000000", a); assertNotEquals(a, b);
    }
    @Test public void einzelnerTerminBleibt() { assertEquals("12", FamilienakteKalenderPlugin.kennung(12, 1766500000000L, "", "", 0, 0)); }
    @Test public void verschobeneFolgeBehaeltIhreKennung() { assertEquals("12#1766500000000", FamilienakteKalenderPlugin.kennung(77, 1766590000000L, "", "", 12, 1766500000000L)); }
    /** 2.28.157: gelöscht und geändert wird nur, was die Akte selbst eingetragen hat. */
    @Test public void nurEintraegeDerAkte() {
        for (String satz : new String[] { "Aus Meiner Familienakte", "Aus der Privaten Akte", "Aus Private Brain" }) assertTrue(satz, FamilienakteKalenderPlugin.vonDerAkte(satz + " (FRIST-000001). Kennung 0123456789abcdef", ""));
        String neu = "Aus der Familienakte (FRIST-000001). Kennung 0123456789abcdef. Aus Meiner Familienakte"; // so steht es seit 2.28.163 dort: alter Satz vorn, damit ältere Fassungen ihn finden
        assertTrue(FamilienakteKalenderPlugin.vonDerAkte(neu, "")); assertTrue(FamilienakteKalenderPlugin.passt(neu, java.util.List.of("0123456789abcdef"))); assertFalse(FamilienakteKalenderPlugin.passt(neu, java.util.List.of("fedcba9876543210")));
        assertFalse("Notizblock", FamilienakteKalenderPlugin.vonDerAkte("Aus dem Notizblock. Kennung 0123456789abcdef", ""));
        assertTrue(FamilienakteKalenderPlugin.vonDerAkte("Aus der Familienakte (FRIST-000001).", "")); assertTrue(FamilienakteKalenderPlugin.vonDerAkte("", "fa-frist-000001-0a1b2c3d@familienakte"));
        assertFalse(FamilienakteKalenderPlugin.vonDerAkte("", "")); assertFalse(FamilienakteKalenderPlugin.vonDerAkte("Zahnarzt, Karte mitnehmen", "abc123@google.com"));
    }
    /** Zwei gleiche Fristen oder zwei Akten-Apps im selben Kalender: jede rührt nur ihren eigenen Eintrag an. */
    @Test public void nurDieEigeneFrist() {
        java.util.List<String> k = java.util.Arrays.asList("0123456789abcdef");
        assertTrue(FamilienakteKalenderPlugin.passt("Aus der Familienakte (FRIST-000001). Kennung 0123456789abcdef", k)); assertFalse(FamilienakteKalenderPlugin.passt("Aus der Familienakte (FRIST-000001). Kennung fedcba9876543210", k));
        assertTrue("ältere Einträge ohne Kennung", FamilienakteKalenderPlugin.passt("Aus der Familienakte (FRIST-000001).", k)); assertFalse(FamilienakteKalenderPlugin.passt("Aus der Familienakte. Kennung fedcba9876543210", java.util.Collections.emptyList()));
    }
    @Test public void kennungZerlegen() {
        assertArrayEquals(new String[] { "12", "1766500000000" }, FamilienakteKalenderPlugin.folge("12#1766500000000"));
        assertNull(FamilienakteKalenderPlugin.folge("12")); assertNull(FamilienakteKalenderPlugin.folge("12#x")); assertNull(FamilienakteKalenderPlugin.folge(""));
    }
}
