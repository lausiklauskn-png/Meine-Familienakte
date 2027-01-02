package de.familyprojekt.familienakte;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.content.res.Configuration;
import org.junit.Test;

/** 2.28.169: am Monitor bleiben die Leisten an, am Gerät selbst nicht. */
public class SchreibtischTest {
    private static final int NORMAL = Configuration.UI_MODE_TYPE_NORMAL | Configuration.UI_MODE_NIGHT_YES, TISCH = Configuration.UI_MODE_TYPE_DESK | Configuration.UI_MODE_NIGHT_NO;

    @Test public void samsungFelderEntscheiden() {
        assertTrue(Schreibtisch.an(NORMAL, 1, 1));
        assertFalse(Schreibtisch.an(NORMAL, 0, 1));
    }

    @Test public void ohneSamsungZaehltAndroidsModus() {
        assertTrue(Schreibtisch.an(TISCH, null, null));
        assertFalse(Schreibtisch.an(NORMAL, null, null));
    }
}
