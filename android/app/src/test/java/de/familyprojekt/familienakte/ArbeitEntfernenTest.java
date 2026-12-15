package de.familyprojekt.familienakte;

import static org.junit.Assert.*;

import org.junit.Test;

/** 2.28.121: Der Datei-Organizer darf nach der Übergabe nur seine Arbeitsdateien entfernen – „_Organizer-Arbeit/<name>“, sonst nichts. */
public class ArbeitEntfernenTest {
    @Test public void arbeitsdateien() {
        for (String ok : new String[] { "_Organizer-Arbeit/Brief 3.pdf", "_Organizer-Arbeit/Stapel 1", "_Organizer-Arbeit/Rechnung, Müller & Söhne (2).pdf" })
            assertTrue(ok, FamilienakteOrdnerPlugin.ARBEIT_NAME.matcher(ok).matches());
    }
    @Test public void fremdesNie() {
        for (String fremd : new String[] { "", "fremd.txt", "_Organizer-Arbeit", "_Organizer-Arbeit/", "_Organizer-Arbeit/..", "_Organizer-Arbeit/.",
                "_Organizer-Arbeit/../fremd.txt", "_Organizer-Arbeit/a/b", "Andere/_Organizer-Arbeit/x", "_Organizer-Arbeit\\x", "_Organizer-Arbeit/a:b" })
            assertFalse(fremd, FamilienakteOrdnerPlugin.ARBEIT_NAME.matcher(fremd).matches());
    }
}
