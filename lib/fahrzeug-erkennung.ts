// B1 (HS2 10.12.2026): Auto ↔ Motorrad. Vorher prüfte der Eingang „Motorrad“ vor „Auto“ und über Teilwörter („strada“, „motoria“ –
// erfundene Namen der alten Beispiele): ein Autobrief mit einem dieser Wörter landete bei Motorrad. Jetzt:
// 1. Fahrzeuge der Akte haben Vorrang: steht ihr Kennzeichen (oder ihr eigener Name) im Text, entscheidet ihre Art.
// 2. Sonst Auto vor Motorrad, nur ganze Wörter.
// Ohne Importe, damit Eingang, Tagebuch und Proben dieselbe Regel nehmen.

export type FahrzeugBereich = "Auto & Mobilität" | "Motorrad";
export type AkteFahrzeug = { id: string; name: string; bereich: FahrzeugBereich; kennzeichen: string[] };
type Datensatz = { id: string; recordType: string; status?: string; notes?: string | null; data?: unknown };

const klein = (s: string) => s.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
const flucht = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Ganzes Wort (bzw. ganze Wortfolge) im schon kleingeschriebenen Text. */
const wort = (folge: string) => new RegExp(`(^|[^a-z0-9])${folge}($|[^a-z0-9])`);

// Nur Wörter, die eindeutig das eine oder andere sind. „Fahrzeug“, „Kfz“, „TÜV“ stehen auch im Fahrzeugschein eines Motorrads –
// sie sagen nur „Fahrzeug“, nicht welches (das entscheidet der Aufrufer, Auto ist dann die Vorgabe).
// „Motorrad…“ als Wortanfang zählt mit (Motorradbrief, Motorradhändler) – das ist nie etwas anderes; „auto…“ dagegen nicht (Automatisch).
const MOTORRAD = wort("(motorrad[a-z]*|kraftrad|kraftrads|kraftrader|leichtkraftrad|krad|motorroller)");
const AUTO = wort("(auto|autos|pkw|pkws|personenkraftwagen|wohnmobil)");

/** Bereich aus eindeutigen Wörtern: Auto vor Motorrad, nur ganze Wörter. `null`, wenn keins vorkommt. */
export function fahrzeugWort(text: string): FahrzeugBereich | null {
  const t = klein(text);
  if (AUTO.test(t)) return "Auto & Mobilität";
  if (MOTORRAD.test(t)) return "Motorrad";
  return null;
}

/** Kennzeichen wie „XY-AB 123“, „XY AB 123E“: Buchstaben 1–3, Buchstaben 1–2, Ziffern 1–4, wahlweise E/H. */
const KZ = /\b([A-ZÄÖÜ]{1,3})[\s-]+([A-Z]{1,2})[\s-]*(\d{1,4}[EH]?)\b/g;

/** Eigene Felder ganz; freie Notizen nur hinter dem Wort „Kennzeichen“ (sonst würde „TÜV am 12“ zum Kennzeichen). */
function kennzeichenAus(felder: unknown[], notizen: unknown[]): string[] {
  const funde = new Set<string>();
  const nimm = (s: string) => { for (const m of s.toUpperCase().matchAll(KZ)) funde.add(`${m[1]} ${m[2]} ${m[3]}`); };
  for (const w of felder) if (typeof w === "string" && w.trim()) nimm(w);
  for (const w of notizen) {
    if (typeof w !== "string") continue;
    for (const m of w.matchAll(/kennzeichen\s*[:=]?\s*([^\n,;()]{2,20})/gi)) nimm(m[1]);
  }
  return [...funde];
}

function artVon(objectType: string, name: string): FahrzeugBereich | null {
  const t = klein(`${objectType} ${name}`);
  if (MOTORRAD.test(t)) return "Motorrad";
  if (AUTO.test(t) || /(^|[^a-z])(fahrzeug|kfz|wagen|transporter|anhanger|wohnwagen)($|[^a-z])/.test(t)) return "Auto & Mobilität";
  return null;
}

/** Fahrzeuge der Akte (Objekte mit Art Auto/Fahrzeug/Motorrad …), mit ihren Kennzeichen. */
export function akteFahrzeuge(records: readonly Datensatz[]): AkteFahrzeug[] {
  const liste: AkteFahrzeug[] = [];
  for (const r of records) {
    if (r.recordType !== "object" || r.status === "archiviert") continue;
    const d = (r.data || {}) as Record<string, unknown>;
    const name = typeof d.name === "string" ? d.name.trim() : "";
    const bereich = artVon(typeof d.objectType === "string" ? d.objectType : "", name);
    if (!bereich) continue;
    const kennzeichen = kennzeichenAus([d.kennzeichen, d.licensePlate, d.amtlichesKennzeichen], [r.notes, d.notiz, d.beschreibung]);
    liste.push({ id: r.id, name, bereich, kennzeichen });
  }
  return liste;
}

/** Ein Kennzeichen im Text, mit beliebigen Leerzeichen/Strichen zwischen den Teilen, als ganze Wortfolge. */
const kennzeichenRegel = (kz: string) => wort(kz.split(" ").map((teil) => flucht(klein(teil))).join("[\\s-]*"));

/** Allgemeine Wörter sind als Fahrzeugname nicht eindeutig genug („Auto“, „Motorrad“, „Kombi“). */
const nameTaugt = (name: string) => klein(name).replace(/[^a-z0-9 ]/g, " ").trim().length >= 5 && !fahrzeugWortAllein(name);
const fahrzeugWortAllein = (name: string) => { const t = klein(name).trim(); return AUTO.test(t) && t.split(/\s+/).length === 1 || MOTORRAD.test(t) && t.split(/\s+/).length === 1; };

/** Fahrzeug der Akte, das im Text vorkommt: erst über das Kennzeichen, dann über den eigenen Namen. Bei mehreren verschiedener Art: keins. */
export function akteFahrzeugImText(text: string, fahrzeuge: readonly AkteFahrzeug[]): AkteFahrzeug | null {
  if (!fahrzeuge.length || !text) return null;
  const t = klein(text);
  const eindeutig = (treffer: AkteFahrzeug[]) => treffer.length && treffer.every((f) => f.bereich === treffer[0].bereich) ? treffer[0] : null;
  const perKz = fahrzeuge.filter((f) => f.kennzeichen.some((kz) => kennzeichenRegel(kz).test(t)));
  if (perKz.length) return eindeutig(perKz);
  const perName = fahrzeuge.filter((f) => nameTaugt(f.name) && wort(klein(f.name).trim().split(/\s+/).map(flucht).join("[\\s_-]+")).test(t));
  return eindeutig(perName);
}

export function runFahrzeugErkennungSelfTests() {
  const akte = akteFahrzeuge([
    { id: "O1", recordType: "object", notes: "Kennzeichen: QX-ZZ 4711 (erfunden)", data: { name: "Brummwerk Kombi 300", objectType: "Auto" } },
    { id: "O2", recordType: "object", notes: null, data: { name: "Knatterfix 125", objectType: "Motorrad", kennzeichen: "QX-MR 88" } },
  ]);
  return [
    { label: "Kennzeichen aus Notiz und Feld", passed: akte.length === 2 && akte[0].kennzeichen[0] === "QX ZZ 4711" && akte[1].kennzeichen[0] === "QX MR 88" },
    { label: "Kennzeichen eines Motorrads gewinnt", passed: akteFahrzeugImText("Rechnung Reifen für QX-MR 88", akte)?.id === "O2" },
    { label: "Auto vor Motorrad", passed: fahrzeugWort("Auto und Motorrad") === "Auto & Mobilität" },
    { label: "Nur ganze Wörter", passed: fahrzeugWort("Automatische Optimierung Stradivari") === null },
    { label: "„Fahrzeug“ allein sagt nicht Auto", passed: fahrzeugWort("Fahrzeugschein Krafträder Fahrzeug") === "Motorrad" },
  ];
}
