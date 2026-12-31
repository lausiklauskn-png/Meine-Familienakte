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
        assertTrue(FamilienakteKalenderPlugin.vonDerAkte("Aus der Familienakte (FRIST-000001).", "")); assertTrue(FamilienakteKalenderPlugin.vonDerAkte("", "fa-frist-000001-0a1b2c3d@familienakte"));
        assertFalse(FamilienakteKalenderPlugin.vonDerAkte("", "")); assertFalse(FamilienakteKalenderPlugin.vonDerAkte("Zahnarzt, Karte mitnehmen", "abc123@google.com"));
    }
    @Test public void kennungZerlegen() {
        assertArrayEquals(new String[] { "12", "1766500000000" }, FamilienakteKalenderPlugin.folge("12#1766500000000"));
        assertNull(FamilienakteKalenderPlugin.folge("12")); assertNull(FamilienakteKalenderPlugin.folge("12#x")); assertNull(FamilienakteKalenderPlugin.folge(""));
    }
}
