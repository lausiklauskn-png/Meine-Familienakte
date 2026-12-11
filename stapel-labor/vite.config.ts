// Stapel-Labor (Bausitzung N, 09.12.2026): eigene kleine PWA zum Prüfen der Stapel-Trennung.
// Rechnet mit DEMSELBEN Kern wie der Akten-Ablauf „Stapel prüfen“ (../stapel-werkzeug/kern/) – keine eigene Logik.
// Baut nach dist/apps/stapel-labor/ (apps/ = eigene Seiten, der Service Worker der Akte liefert dort nicht die Akte aus) (nach dem Bau der Akte, vor scripts/build-pwa.mjs). Entfernen: docs/STAPEL-LABOR-ENTFERNEN.md.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const hier = path.dirname(fileURLToPath(import.meta.url));
const ziel = path.resolve(hier, "../dist/apps/stapel-labor");

// Service Worker mit Vorratsliste: alle gebauten Dateien des Labors (eigener Vorrat „stapel-labor-…“).
function vorratSchreiben(): Plugin {
  return {
    name: "stapel-labor-vorrat",
    apply: "build",
    writeBundle() {
      const liste: string[] = [];
      const lauf = (d: string, p = "") => { for (const n of readdirSync(d)) { const v = path.join(d, n), r = p ? `${p}/${n}` : n; if (statSync(v).isDirectory()) lauf(v, r); else if (r !== "sw.js") liste.push(`./${r}`); } };
      lauf(ziel);
      liste.sort();
      const stempel = Date.now().toString(36);
      const vorlage = readFileSync(path.join(hier, "sw-vorlage.js"), "utf8");
      writeFileSync(path.join(ziel, "sw.js"), vorlage.replace("__VORRAT__", `stapel-labor-${stempel}`).replace("/*__DATEIEN__*/[]", JSON.stringify(liste)));
    },
  };
}

export default defineConfig({
  root: hier,
  base: "./",
  publicDir: path.join(hier, "public"),
  plugins: [vorratSchreiben()],
  build: { outDir: ziel, emptyOutDir: true, chunkSizeWarningLimit: 1400 },
  server: { port: 5174, fs: { allow: [path.resolve(hier, "..")] } },
});
