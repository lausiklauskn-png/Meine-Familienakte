package de.familyprojekt.familienakte;

import static org.junit.Assert.*;

import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

/** Ein Arbeitsplatz (03.12.2026, Befund Private Brain Pro 1.0.67): eine Freigabe, die ein anderer Teil der App benutzt,
 *  darf nicht zurückgegeben werden. */
public class FreigabenTest {
    private static final String SD = "content://com.android.externalstorage.documents/tree/3039-3234%3AFamily_Projekt_de";
    @Test public void gleicherOrtIstInGebrauch() {
        assertTrue(Freigaben.inGebrauch(SD, Arrays.asList("", SD)));
    }
    @Test public void andererOrtNicht() {
        assertFalse(Freigaben.inGebrauch(SD, Collections.singletonList(SD + "%2FBackup")));
        assertFalse(Freigaben.inGebrauch(SD, Collections.emptyList()));
    }
    @Test public void leerNieInGebrauch() {
        assertFalse(Freigaben.inGebrauch("", Collections.singletonList("")));
        assertFalse(Freigaben.inGebrauch(null, Collections.singletonList(SD)));
        assertFalse(Freigaben.inGebrauch(SD, null));
    }
}
