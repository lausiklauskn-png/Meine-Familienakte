package de.familyprojekt.familienakte;

import static org.junit.Assert.*;

import org.junit.Test;

/** 2.28.65: Die App entfernt am zweiten Ort nur eigene Sicherungsordner – erkannt am Namen (und an der Kennungsdatei). */
public class SicherungEntfernenTest {
    @Test public void eigeneNamen() {
        assertTrue(FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher("Familienakte_Vollsicherung_2026-11-11T20-30-00-000Z").matches());
        assertTrue(FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher("Familienakte_Vollsicherung_2026-11-11T20-30-00-000Z_verschluesselt").matches());
        assertTrue(FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher("Familienakte_Vollsicherung_2026-11-11T20-30-00-000Z_verschluesselt_2").matches());
        assertTrue(FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher("Familienakte_Vollsicherung_2026-12-02_07-57_verschluesselt").matches()); // Ortszeit seit 02.12.2026
        assertTrue(FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher("Familienakte_Backup/Familienakte_Vollsicherung_2026-12-02_07-57_verschluesselt").matches());
        assertTrue(FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher("Private-Akte-Backup/Familienakte_Vollsicherung_2026-12-02_07-57_verschluesselt").matches()); // 07.12.2026: fester Ordner der Privaten Akte
        assertTrue(FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher("Private-Akte-Backup/Private-Akte_Vollsicherung_2026-12-25_12-00_verschluesselt").matches()); // 2.28.144: eigener Name der Privaten Akte
    }
    @Test public void fremdeNamenNie() {
        for (String fremd : new String[] { "", "Fotos", "Fremd_Vollsicherung_2026-12-25_12-00", "Privatakte_Backup_2026-12-25_12-00", "Private-Akte_Vollsicherung_", "Familienakte_Vollsicherung_", "Familienakte_Vollsicherung_2026/../x",
                "Familienakte_Vollsicherung_2026-11-11T20-30-00-000Z/Dateien", "Familienakte-Abgleich", "Familienakte_Vollsicherung_abc_def_ghi", "Fremd-Backup/Familienakte_Vollsicherung_2026-12-02_07-57", "Private-Akte-Backup/../Familienakte_Vollsicherung_2026-12-02_07-57" })
            assertFalse(fremd, FamilienakteOrdnerPlugin.SICHERUNG_NAME.matcher(fremd).matches());
    }
}
