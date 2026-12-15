// Zählt `disabled` an Knöpfen: nur „läuft gerade“ (erlaubt) gegen „gesperrt ohne Grund“ (Zustände-Regel). Ohne Netz, nur lesend.
import { readFileSync, readdirSync } from "node:fs";
const dateien = [...readdirSync("app").filter((f) => /\.tsx$/.test(f)).map((f) => "app/" + f), ...readdirSync("stapel-werkzeug").filter((f) => /\.tsx$/.test(f)).map((f) => "stapel-werkzeug/" + f)];
const LAUF = /^(!?\s*)?(busy|laeuft|lauf|arbeit|arbeitet|loading|saving|speichert|pending|running|vaultBusy|sammelLaeuft|ladend|laedt|wird\w*|sending|senden|holt|holen|aktiv|beschaeftigt|running|submitting|savingNote|laedt|working|erstellt|schreibt|prueft|exportiert|importiert|\w*Busy|props\.busy|\w+\.laeuft|\w*[Bb]usy\w*|\w*[Ll]aeuft\w*|\w*[Ll]auf\b)$/;
const out = { gesamt: 0, lauf: 0, rest: 0, proDatei: {} };
const restListe = [];
for (const d of dateien) {
  const s = readFileSync(d, "utf8");
  for (const m of s.matchAll(/(?<![-\w])disabled=\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)) {
    out.gesamt++;
    const teile = m[1].split(/\|\|/).map((t) => t.trim().replace(/^Boolean\((.*)\)$/, "$1").replace(/^!!/, "").replace(/^\(|\)$/g, "").trim());
    const nurLauf = teile.every((t) => LAUF.test(t));
    if (nurLauf) out.lauf++; else { out.rest++; out.proDatei[d] = (out.proDatei[d] || 0) + 1; restListe.push(`${d}: ${m[1].slice(0, 90)}`); }
  }
  for (const _ of s.matchAll(/(?<![-\w])disabled(?=[\s>/])(?!=)/g)) { void _; out.gesamt++; out.rest++; out.proDatei[d] = (out.proDatei[d] || 0) + 1; restListe.push(`${d}: (fest)`); }
}
console.log(JSON.stringify({ gesamt: out.gesamt, lauf: out.lauf, rest: out.rest }));
console.log(Object.entries(out.proDatei).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([d, n]) => `${n} ${d}`).join("\n"));
if (process.argv.includes("--liste")) {
  const fs = await import("node:fs");
  const kopf = `# Gesperrte Knöpfe ohne Grund – offene Stellen (Stand ${new Date().toISOString().slice(0, 10)})\n\nErzeugt mit \`node tools/gesperrt-zaehlen.mjs --liste\` (Zustände-Regel, 2.28.121 C Punkt 15).\n\n` +
    `- \`disabled\` gesamt: ${out.gesamt}; davon nur „läuft gerade“ (erlaubt): ${out.lauf}; **ohne Grund: ${out.rest}**.\n` +
    `- Umbau: Baustein \`sperrKnopf\` aus \`app/gesperrt.ts\` (Grund + Sprung zum offenen Schritt); echtes \`disabled\` nur für „läuft gerade“.\n\n## Offen (Datei: Bedingung)\n\n`;
  fs.writeFileSync("docs/GESPERRT-OFFEN.md", kopf + restListe.map((z) => `- \`${z.replace(/`/g, "'")}\``).join("\n") + "\n");
}
