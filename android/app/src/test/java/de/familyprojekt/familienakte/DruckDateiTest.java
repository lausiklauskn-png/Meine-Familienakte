package de.familyprojekt.familienakte;

import static org.junit.Assert.*;
import org.junit.Test;

public class DruckDateiTest {
    @Test public void kennungNurSicheresZeichen() {
        assertTrue(DruckDatei.kennungOk("a1b2c3d4-e5f6"));
        assertFalse(DruckDatei.kennungOk("../etc/passwd"));
        assertFalse(DruckDatei.kennungOk("kurz"));
        assertFalse(DruckDatei.kennungOk(null));
    }
    @Test public void artErkennen() {
        assertTrue(DruckDatei.istPdf("application/pdf", "x"));
        assertTrue(DruckDatei.istPdf("", "Brief.PDF"));
        assertFalse(DruckDatei.istPdf("image/png", "a.png"));
        assertTrue(DruckDatei.istBild("image/jpeg", "x"));
        assertTrue(DruckDatei.istBild("", "scan.JPG"));
        assertFalse(DruckDatei.istBild("text/plain", "a.txt"));
    }
    @Test public void titelBereinigt() {
        assertEquals("Unterlage", DruckDatei.titel("  "));
        assertEquals("a b", DruckDatei.titel("a\nb"));
        assertEquals(80, DruckDatei.titel(new String(new char[200]).replace((char) 0, (char) 120)).length());
    }
    @Test public void faktorPasstAufSeite() {
        assertEquals(0.5f, DruckDatei.seitenFaktor(1000, 2000, 500, 1000), 0.001f);
        assertEquals(1f, DruckDatei.seitenFaktor(0, 10, 500, 500), 0.001f);
    }
}
