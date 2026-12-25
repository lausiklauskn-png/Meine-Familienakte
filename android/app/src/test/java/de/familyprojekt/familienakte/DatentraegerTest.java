package de.familyprojekt.familienakte;

import static org.junit.Assert.assertEquals;
import java.util.Map;
import java.util.TreeMap;
import org.junit.Test;

public class DatentraegerTest {
    private static Map<String, String> m(String... kv) { Map<String, String> m = new TreeMap<>(); for (int i = 0; i < kv.length; i += 2) m.put(kv[i], kv[i + 1]); return m; }
    @Test public void eingesteckteBehaltenIhrenNamen() {
        Map<String, String> r = Datentraeger.eindeutig(m("3039-3234", "SD-Karte", "1a2b-3c4d", "Extreme SSD"), m("3039-3234", "SD-Karte", "1a2b-3c4d", "Extreme SSD", "9999-0000", "SD-Karte"));
        assertEquals("SD-Karte", r.get("3039-3234")); assertEquals("Extreme SSD", r.get("1a2b-3c4d")); assertEquals("SD-Karte (9999-0000)", r.get("9999-0000"));
    }
    @Test public void zweiGleichnamigeEingesteckteUndAusgesteckte() {
        Map<String, String> r = Datentraeger.eindeutig(m("aaaa-1111", "SD-Karte", "bbbb-2222", "SD-Karte"), m());
        assertEquals("SD-Karte (AAAA-1111)", r.get("aaaa-1111")); assertEquals("SD-Karte (BBBB-2222)", r.get("bbbb-2222"));
        assertEquals("Extreme SSD", Datentraeger.eindeutig(m(), m("1a2b-3c4d", "Extreme SSD")).get("1a2b-3c4d"));
    }
}
