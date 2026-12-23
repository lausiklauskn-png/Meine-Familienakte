package de.familyprojekt.familienakte;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;

/** Echte Dateien in einem Wegwerf-Ordner: was älter als ein Tag ist, geht; alles andere bleibt. Gestartet von tools/native/test-android.mjs. */
public class ZwischenkopienProbe {
    static final long JETZT = System.currentTimeMillis(), TAG = 24L * 3600_000L;
    static Path lege(Path p, long alter) throws Exception { Files.createDirectories(p.getParent()); Files.writeString(p, "%PDF erfunden"); Files.setLastModifiedTime(p, FileTime.fromMillis(JETZT - alter)); return p; }
    static void alt(Path d) throws Exception { Files.setLastModifiedTime(d, FileTime.fromMillis(JETZT - 3 * TAG)); }
    static void soll(boolean ok, String was) { if (!ok) { System.out.println("ROT " + was); System.exit(1); } }
    public static void main(String[] a) throws Exception {
        Path cache = Path.of(a[0], "cache"), aussen = lege(Path.of(a[0], "aussen", "wichtig.pdf"), 9 * TAG);
        Path[] weg = { lege(cache.resolve("geteilt-ausgang/k1.d/Rechnung.pdf"), 2 * TAG), lege(cache.resolve("geteilt-ausgang/halb-0001"), 2 * TAG), lege(cache.resolve("druck/k2"), 25 * 3600_000L),
            lege(cache.resolve("exports/mail-1/Brief.eml"), 5 * TAG), lege(cache.resolve("exports/files/x/Vertrag.pdf"), 5 * TAG), lege(cache.resolve("druck/zukunft"), -40 * TAG) };
        Path[] bleibt = { lege(cache.resolve("geteilt-ausgang/k3.d/Neu.pdf"), 3600_000L), lege(cache.resolve("druck/k4"), 23 * 3600_000L), lege(cache.resolve("update/app.apk"), 9 * TAG), lege(cache.resolve("WebView/x"), 9 * TAG), aussen };
        alt(cache.resolve("geteilt-ausgang/k1.d")); alt(cache.resolve("exports/mail-1"));
        boolean verweis = true; try { Files.createSymbolicLink(cache.resolve("druck/verweis"), aussen.getParent()); } catch (Exception ohne) { verweis = false; }
        int n = Zwischenkopien.zwischenspeicher(cache.toFile(), JETZT);
        for (Path p : weg) soll(!Files.exists(p), "liegt noch: " + p);
        for (Path p : bleibt) soll(Files.exists(p), "fehlt: " + p);
        soll(!Files.exists(cache.resolve("geteilt-ausgang/k1.d")) && Files.exists(cache.resolve("geteilt-ausgang/k3.d")), "leerer Ordner"); soll(n == weg.length, "Zahl " + n);
        Path bilder = Path.of(a[0], "Pictures"), foto = lege(bilder.resolve("JPEG_20261101_081500_123.jpg"), 2 * TAG), jung = lege(bilder.resolve("JPEG_20261101_081500_456.jpg"), 60_000L), fremd = lege(bilder.resolve("Urlaub.jpg"), 9 * TAG), tief = lege(bilder.resolve("Album/JPEG_20261101_081500_789.jpg"), 9 * TAG);
        Zwischenkopien.raeumen(bilder.toFile(), Zwischenkopien.KAMERA, false, JETZT);
        soll(!Files.exists(foto) && Files.exists(jung) && Files.exists(fremd) && Files.exists(tief), "Kamerabilder");
        Path temp = Path.of(a[0], "temp"), teil = lege(temp.resolve("familienakte-ausgabe-1.teil"), 2 * TAG), andere = lege(temp.resolve("andere.teil"), 9 * TAG);
        Zwischenkopien.raeumen(temp.toFile(), Zwischenkopien.WINDOWS_AUSGABE, false, JETZT); soll(!Files.exists(teil) && Files.exists(andere), "Windows");
        Zwischenkopien.zwischenspeicher(new File(a[0], "gibtsnicht"), JETZT); Zwischenkopien.raeumen(null, Zwischenkopien.ALLES, true, JETZT);
        System.out.println("GRUEN" + (verweis ? " mit Verweis" : ""));
    }
}
