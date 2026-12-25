// 2.28.144 „Testaufzeichnung“ (Auftrag Klaus 24.12.2026): Freigabeliste der Beschriftungen, die wirklich in unserem Quelltext stehen. Die Aufzeichnung
// nimmt NUR Texte auf, die sie hier wiederfindet; alles andere wird „(Inhalt)“. Entsteht beim Bauen (Vite-Baustein `knopfTexte()`), wird erst beim
// Einschalten nachgeladen. Ein Eintrag ist eine Liste fester Stücke; zwischen den Stücken stand im Quelltext ein Wert (Zahl, Name, Titel) – der geht nie mit.
// Beispieldaten, Wörterlisten und Vornamen bleiben draußen: genommen werden nur JSX-Texte, sichtbare Attribute, benannte Beschriftungsfelder und ganze Sätze.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORDNER = ["app", "lib", "stapel-werkzeug"];
/** Beispielfamilie, feste Beispielangaben, Fassungsliste, Hilfe-Beispiele: dort stehen erfundene Personen und Beträge. */
const OHNE = /(sample-family|portal-data|fassungen|hilfe-beispiele|bsp-|demo-daten|beispiel|sortierkern|pseudokern|sprachkern|claudekern|pdfkennung|vornamen|sortier-woerter|lib\/maske|lib\/uebersetzen|fremdsprache|system-check|stapel-werkzeug\/kern)/;
/** Windows trennt Pfade mit „\\“ – dort griff die Ausnahme sonst nicht (CI-Fund auf #484: Vornamen aus Beispielsätzen standen in der Liste). */
export const ausgelassen = (pfad) => OHNE.test(pfad.replace(/\\/g, "/"));
const ATTRIBUTE = new Set(["title", "aria-label", "placeholder", "label", "titel", "name", "alt", "unter", "summary"]);
const FELDER = new Set(["titel", "title", "label", "kurz", "kurzName", "name", "text", "unter", "beschriftung", "leer"]);
const ZEICHEN = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&nbsp;": " ", "&quot;": "\"" };
const sauber = (s) => s.replace(/&(amp|lt|gt|nbsp|quot);/g, (z) => ZEICHEN[z]).replace(/\s+/g, " ");
const buchstaben = (t) => (t.join("").match(/\p{L}/gu) || []).length;

function dateien(o, aus = []) {
  for (const e of readdirSync(o, { withFileTypes: true })) {
    const p = path.join(o, e.name);
    if (e.isDirectory()) { if (!/node_modules/.test(p)) dateien(p, aus); }
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.d\.ts$/.test(e.name) && !ausgelassen(path.relative(WURZEL, p))) aus.push(p);
  }
  return aus;
}
/** Ein Ausdruck als feste Stücke; null = trägt keinen festen Text. */
function stuecke(n) {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return [n.text];
  if (ts.isTemplateExpression(n)) return [n.head.text, ...n.templateSpans.map((s) => s.literal.text)];
  if (ts.isParenthesizedExpression(n)) return stuecke(n.expression);
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) { const a = stuecke(n.left) || ["", ""], b = stuecke(n.right) || ["", ""]; return [...a.slice(0, -1), a.at(-1) + b[0], ...b.slice(1)]; }
  return null;
}
export function knopfTexteLesen(quellen = ORDNER.flatMap((o) => dateien(path.join(WURZEL, o)))) {
  const alle = new Map();
  const nimm = (t) => {
    if (!t) return;
    const s = t.map(sauber); s[0] = s[0].trimStart(); s[s.length - 1] = s[s.length - 1].trimEnd();
    while (s.length > 1 && !s[0].trim() && !s[1].trim()) s.shift(); // zwei Werte hintereinander sind einer
    const kurz = s.length === 1 ? 2 : 4; // ein Muster mit Wert braucht genug festen Text, sonst passt es auf alles
    if (buchstaben(s) < kurz || s.join("").length > 240) return;
    alle.set(JSON.stringify(s), s);
  };
  for (const p of quellen) {
    const quelle = ts.createSourceFile(p, readFileSync(p, "utf8"), ts.ScriptTarget.Latest, true, p.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const imJsx = (n, tief) => { // alle festen Texte eines Ausdrucks im JSX: a ? "x" : `y ${z}`
      const t = stuecke(n); if (t) { nimm(t); return; }
      if (tief > 6) return;
      if (ts.isConditionalExpression(n)) { imJsx(n.whenTrue, tief + 1); imJsx(n.whenFalse, tief + 1); }
      else if (ts.isBinaryExpression(n)) { imJsx(n.left, tief + 1); imJsx(n.right, tief + 1); }
      else if (ts.isParenthesizedExpression(n)) imJsx(n.expression, tief + 1);
    };
    const gehe = (n) => {
      if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
        // „{n} offen“: Text und Werte eines Elements bilden zusammen ein Muster; dazu jeder Text für sich.
        const teile = [""]; let fest = false;
        for (const k of n.children) {
          if (ts.isJsxText(k)) { const t = k.text.replace(/\s*\n\s*/g, k.text.trim() ? " " : ""); teile[teile.length - 1] += t; if (t.trim()) { fest = true; nimm([t]); } }
          else if (ts.isJsxExpression(k)) { if (!k.expression) continue; const t = stuecke(k.expression); if (t) { teile[teile.length - 1] += t[0]; teile.push(...t.slice(1)); fest = true; } else { imJsx(k.expression, 0); teile.push(""); } }
          else if (ts.isJsxElement(k) || ts.isJsxFragment(k)) teile.push(""); // eigenes Element, eigener Eintrag
        }
        if (fest && teile.length > 1) nimm(teile);
      } else if (ts.isJsxAttribute(n) && n.initializer && ATTRIBUTE.has(n.name.getText())) {
        if (ts.isStringLiteral(n.initializer)) nimm([n.initializer.text]); else if (ts.isJsxExpression(n.initializer) && n.initializer.expression) imJsx(n.initializer.expression, 0);
      } else if (ts.isPropertyAssignment(n) && (ts.isIdentifier(n.name) || ts.isStringLiteral(n.name)) && FELDER.has(n.name.text)) imJsx(n.initializer, 0);
      else if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "androidFenster" && n.arguments[0]) nimm(stuecke(n.arguments[0])); // Namen der Android-Fenster
      else if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)) && !ts.isImportDeclaration(n.parent)) {
        const t = stuecke(n); if (t && (t.join(" ").match(/\p{L}{2,}/gu) || []).length >= 4 && /^\p{Lu}|^[„✓]/u.test(t[0].trim() || "x")) nimm(t); // ganze Sätze: Hinweise und Fehler
      }
      ts.forEachChild(n, gehe);
    };
    gehe(quelle);
  }
  return [...alle.values()].sort((a, b) => a.join("\u0001").localeCompare(b.join("\u0001")));
}
const NAME = "virtual:knopf-texte";
export function knopfTexte() {
  return { name: "familienakte-knopf-texte", resolveId: (id) => id === NAME ? `\0${NAME}` : undefined, load: (id) => id === `\0${NAME}` ? `export default ${JSON.stringify(knopfTexteLesen())};` : undefined };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const l = knopfTexteLesen(), a = process.argv.slice(2);
  if (a.length) for (const x of a) console.log(x, "→", l.filter((t) => t.join("…").includes(x)).slice(0, 5));
  else console.log(`${l.length} Beschriftungen, ${Math.round(JSON.stringify(l).length / 1024)} KB`);
}
