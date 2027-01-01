package de.familyprojekt.familienakte;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * Ein Arbeitsfaden für ein Plugin. Schließt Android das Fenster (Drehen, Neuaufbau), ruft die alte Seite manchmal noch ein Plugin auf,
 * dessen Faden schon beendet ist. Der übliche Faden wirft dann, und die ganze App stürzt ab (CI 01.01.2027, dort ProFoldersPlugin.state).
 * Hier fällt so ein später Aufruf weg: Die Seite, die auf die Antwort wartet, gibt es nicht mehr.
 */
final class StillerFaden {
    private StillerFaden() { }
    static ExecutorService neu() { return new ThreadPoolExecutor(1, 1, 0L, TimeUnit.MILLISECONDS, new LinkedBlockingQueue<>(), new ThreadPoolExecutor.DiscardPolicy()); }
}
