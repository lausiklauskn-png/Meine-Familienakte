// Pin des gemeinsamen Kerns „Gegenlesen mit KI“ (lib/gegenlesekern/, Quelle: dieses Repo). Andere Apps (Private Akte) übernehmen kern.ts, lauf.ts und anfrage.ts byte-gleich mit
// dieser HERKUNFT.json und ändern nichts. Nach jeder Änderung: node tools/gegenlesekern-pins.mjs --schreiben · prüfen: ohne Angabe (Teil von scripts/run-gegenlesen-tests.mjs).
import { createHash } from "node:crypto"; import { readFileSync, writeFileSync } from "node:fs";
const ordner = new URL("../lib/gegenlesekern/", import.meta.url), pin = new URL("HERKUNFT.json", ordner), DATEIEN = ["kern.ts", "lauf.ts", "anfrage.ts"];
export const soll = () => ({ quelle: "lausiklauskn-png/meine-familienakte", pfad: "lib/gegenlesekern/", fassung: Number(/GEGENLESEN_FASSUNG = (\d+)/.exec(readFileSync(new URL("kern.ts", ordner), "utf8"))[1]), hinweis: "byte-gleich übernehmen, nie von Hand ändern; ändern nur in der Familienakte, danach tools/gegenlesekern-pins.mjs --schreiben", dateien: Object.fromEntries(DATEIEN.map((d) => [d, createHash("sha256").update(readFileSync(new URL(d, ordner))).digest("hex")])) });
export const ist = () => JSON.parse(readFileSync(pin, "utf8"));
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  if (process.argv.includes("--schreiben")) { writeFileSync(pin, `${JSON.stringify(soll(), null, 1)}\n`); console.log("lib/gegenlesekern/HERKUNFT.json geschrieben"); }
  else if (JSON.stringify(ist()) !== JSON.stringify(soll())) { console.error("lib/gegenlesekern weicht vom Pin ab – geändert? Dann: node tools/gegenlesekern-pins.mjs --schreiben"); process.exit(1); } else console.log("lib/gegenlesekern gleich dem Pin");
}
