// Feste Regel (Klaus 10.12.2026): „Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf stehen – nicht, was gerade ist.“
// Wächter: sucht in allen Knöpfen der Akte (app/*.tsx) Beschriftungen, die je nach Zustand nur den Zustand nennen
// („Gesundheit verdeckt“ / „Gesundheit frei“, „App-Glocke an“ / „aus“ …). Sprachknöpfe hat die Akte keinen (am Text allein
// wäre „EN“ als Ziel nicht von „EN“ als Zustand zu unterscheiden). Ausgenommen sind Knöpfe mit
// `data-schalter-optik` (echte Schalter mit Ein/Aus-Optik, z. B. „Pseudo“ grün an / rot aus). Auswahlgruppen (mehrere Knöpfe,
// der aktive markiert) haben feste Beschriftungen und fallen hier nicht auf. Der Klon `public/apps/workflow-pdf` ist nicht dabei
// (kommt mit Workflow PDF Basic). Gegenprobe im selben Lauf: die alten Beschriftungen werden gefunden.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ZUSTAND = /(^|\s)(an|aus|ein|verdeckt|frei|gesperrt|entsperrt|hell|dunkel|online|offline|aktiv|inaktiv)$/;

/** Kinder jedes `<button …>…</button>` (Ende des Öffnungs-Tags über Klammertiefe und Zeichenketten gefunden). */
function knoepfe(quelle) {
  const aus = [];
  let i = 0;
  while ((i = quelle.indexOf("<button", i)) !== -1) {
    let j = i + 7, tiefe = 0, zeichen = null;
    for (; j < quelle.length; j++) {
      const c = quelle[j];
      if (zeichen) { if (c === "\\") { j++; continue; } if (c === zeichen) zeichen = null; continue; }
      if (c === '"' || c === "'" || c === "`") { zeichen = c; continue; }
      if (c === "{") tiefe++;
      else if (c === "}") tiefe--;
      else if (c === ">" && tiefe === 0) break;
    }
    const ende = quelle.indexOf("</button>", j);
    if (ende === -1) break;
    aus.push({ tag: quelle.slice(i, j + 1), kinder: quelle.slice(j + 1, ende), zeile: quelle.slice(0, i).split("\n").length });
    i = ende;
  }
  return aus;
}

export function zustandsKnoepfe(quelle) {
  const funde = [];
  for (const k of knoepfe(quelle)) {
    if (/data-schalter-optik/.test(k.tag)) continue;
    for (const m of k.kinder.matchAll(/\?\s*"([^"]*)"\s*:\s*"([^"]*)"/g)) {
      const [a, b] = [m[1].trim(), m[2].trim()];
      if (a && b && ZUSTAND.test(a) && ZUSTAND.test(b)) funde.push({ zeile: k.zeile, a, b });
    }
  }
  return funde;
}

/** Symbole zeigen den Ist-Zustand (Klaus 10.12.2026, Präzisierung): kein geschlossenes Schloss an „sperren“, kein offenes an „entsperren“,
 * kein Haken (☑/✓ im Kreis) an einem Knopf, der erst auswählt oder prüft – sonst täuscht das Symbol einen anderen Zustand vor. */
export function taeuschendeSymbole(quelle) {
  const funde = [];
  for (const k of knoepfe(quelle)) {
    const text = k.kinder.replace(/<[^>]*>/g, " ").replace(/\{[^}]*\}/g, " ").replace(/\s+/g, " ").trim();
    if (/<(Lock|LockKeyhole)\b/.test(k.kinder) && /(^|\s)(Jetzt )?sperren\b/i.test(text) && !/entsperren/i.test(text)) funde.push({ zeile: k.zeile, text, grund: "geschlossenes Schloss an „sperren“" });
    if (/<(LockOpen|Unlock|LockKeyholeOpen)\b/.test(k.kinder) && /entsperren/i.test(text)) funde.push({ zeile: k.zeile, text, grund: "offenes Schloss an „entsperren“" });
    if (/<(CheckCircle2|CircleCheck|CheckSquare|SquareCheck|CheckSquare2)\b/.test(k.kinder) && /\b(auswählen|wählen|prüfen)\b/i.test(text)) funde.push({ zeile: k.zeile, text, grund: "Haken an einem Knopf, der erst wählt/prüft" });
  }
  return funde;
}

let fehler = 0;
const pruefe = (name, ok, info = "") => { console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : ` – ${info}`}`); if (!ok) fehler++; };

const ordner = fileURLToPath(new URL("../app/", import.meta.url)); // unter Windows liefert .pathname „/D:/…“
const alle = [];
for (const datei of readdirSync(ordner).filter((d) => d.endsWith(".tsx"))) {
  for (const f of zustandsKnoepfe(readFileSync(join(ordner, datei), "utf8"))) alle.push(`app/${datei}:${f.zeile} „${f.a}“ / „${f.b}“`);
}
pruefe("Kein Knopf der Akte nennt nur den Zustand (Handlung oder Ziel steht drauf)", alle.length === 0, alle.join("; "));

const symbole = [];
for (const datei of readdirSync(ordner).filter((d) => d.endsWith(".tsx"))) {
  for (const f of taeuschendeSymbole(readFileSync(join(ordner, datei), "utf8"))) symbole.push(`app/${datei}:${f.zeile} „${f.text}“ (${f.grund})`);
}
pruefe("Kein Schloss täuscht einen anderen Zustand vor", !symbole.some((x) => x.includes("Schloss")), symbole.filter((x) => x.includes("Schloss")).join("; "));
pruefe("Kein Zustandssymbol (Haken) auf Handlungs-Knöpfen, die erst wählen oder prüfen", !symbole.some((x) => x.includes("Haken")), symbole.filter((x) => x.includes("Haken")).join("; "));

/** Verbindungen sind keine Schlösser (Klaus 10.12.2026): OneDrive- und PC-/USB-Ordner werden verbunden und getrennt –
 * das Trennen vergisst nur die Freigabe, ein „Entsperren“ gibt es dort nicht. Der Knopf heißt „Verbindung trennen“, ohne Schloss. */
export function verbindungsKnoepfe(quelle) {
  const funde = [];
  for (const k of knoepfe(quelle)) {
    if (!/onClick=\{onLock(OneDrive|Local)\}/.test(k.tag)) continue;
    const text = k.kinder.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (text !== "Verbindung trennen" || /<(Lock|LockKeyhole|LockOpen|Unlock)\b/.test(k.kinder)) funde.push({ zeile: k.zeile, text });
  }
  return funde;
}
const portal = readFileSync(join(ordner, "health-portal.tsx"), "utf8");
const trennen = verbindungsKnoepfe(portal);
pruefe("OneDrive und PC/USB: „Verbindung trennen“ ohne Schloss", trennen.length === 0 && (portal.match(/onClick=\{onLock(OneDrive|Local)\}/g) || []).length === 2, JSON.stringify(trennen));
const altTrennen = '<button className="button secondary" disabled={busy} onClick={onLockOneDrive}><LockKeyhole size={17}/> Sperren</button><button className="button secondary" disabled={busy} onClick={onLockLocal}><LockOpen size={17} aria-hidden="true"/> Jetzt sperren</button>';
pruefe("Gegenprobe Verbindung: „🔒 Sperren“ und „🔓 Jetzt sperren“ an OneDrive/USB werden gefunden", verbindungsKnoepfe(altTrennen).length === 2, JSON.stringify(verbindungsKnoepfe(altTrennen)));
const altSymbole = [
  '<button className="button tertiary" onClick={selectVisible}><CheckCircle2/> Dateien auswählen</button>',
  '<button className="button secondary" type="button" onClick={() => void ausfuehren("sperren")}><Lock size={16}/> Jetzt sperren</button>',
  '<button className="button primary" type="button" onClick={() => void ausfuehren("entsperren")}><LockOpen size={16}/> Pro-Tresor entsperren …</button>',
].join("\n");
pruefe("Gegenprobe Symbole: Haken an „auswählen“, geschlossenes Schloss an „sperren“, offenes an „entsperren“ werden gefunden", taeuschendeSymbole(altSymbole).length === 3, JSON.stringify(taeuschendeSymbole(altSymbole)));
const neuSymbole = [
  '<button className="button secondary" type="button" onClick={() => void ausfuehren("sperren")} data-pro-tresor-sperren><LockOpen size={16} aria-hidden="true"/> Jetzt sperren</button>',
  '<button className="button primary" type="button" onClick={() => void ausfuehren("entsperren")} data-pro-tresor-entsperren><Lock size={16} aria-hidden="true"/> Pro-Tresor entsperren …</button>',
].join("\n");
pruefe("Richtige Symbole bleiben unbeanstandet (🔓 + „Jetzt sperren“, 🔒 + „entsperren“)", taeuschendeSymbole(neuSymbole).length === 0, JSON.stringify(taeuschendeSymbole(neuSymbole)));

// Gegenprobe: die Beschriftungen vor dem 10.12.2026 werden gefunden, die neuen und Schalter mit Ein/Aus-Optik nicht.
const alt = [
  '<button type="button" className="cl-knopf" aria-pressed={gesundheitAn} onClick={() => setGesundheitAn(!gesundheitAn)} data-claude-gesundheit={gesundheitAn ? "verdeckt" : "frei"}>{gesundheitAn ? "Gesundheit verdeckt" : "Gesundheit frei"}</button>',
  '<button type="button" onClick={schalten} data-glocke={s.an ? "an" : "aus"}>{s.an ? <Bell/> : <BellOff/>}<span>{`App-Glocke ${s.an ? "an" : "aus"}`}</span></button>',
].join("\n");
pruefe("Gegenprobe: alte Beschriftungen (Gesundheit, App-Glocke) werden gefunden", zustandsKnoepfe(alt).length === 2, JSON.stringify(zustandsKnoepfe(alt)));
const neu = [
  '<button type="button" data-claude-gesundheit={gesundheitAn ? "verdeckt" : "frei"}>{gesundheitAn ? <>Gesundheit freigeben</> : <>Gesundheit verdecken</>}</button>',
  '<button type="button" data-glocke={s.an ? "an" : "aus"}><span>{`App-Glocke ${s.an ? "ausschalten" : "einschalten"}`}</span></button>',
  '<button type="button" data-schalter-optik data-pseudo-knopf={an ? "an" : "aus"}><small>{an ? "an" : "aus"}</small></button>',
].join("\n");
pruefe("Neue Beschriftungen und Schalter mit Ein/Aus-Optik bleiben unbeanstandet", zustandsKnoepfe(neu).length === 0, JSON.stringify(zustandsKnoepfe(neu)));

console.log(fehler ? `\n${fehler} Fehler` : "\nKnopf-Regel: alles grün");
process.exit(fehler ? 1 : 0);
