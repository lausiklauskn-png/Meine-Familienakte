// B11 (HS2 10.12.2026): Originale im Pro-Tresor liegen je Bereich in einem Unterordner – von selbst, ohne Ordnerwahl:
// `Familienakte/Dokumente/<Bereich>/<Kennung>/<uuid>.fpt` (vorher alles unter `Dokumente/<Kennung>/`). Die Dateien bleiben
// verschlüsselt mit Zufallsnamen; gelesen wird weiter über die Eintragskennung, alte Ablagen bleiben, wo sie sind.
// Fahrzeuge: „Fahrzeuge/Auto“ bzw. „Fahrzeuge/Motorrad“ nur, wenn die Unterlage mit einem Fahrzeug der Akte verknüpft ist (sicher
// erkannt); sonst nur „Fahrzeuge“. Ordnernamen im Klartext wie die Bereiche (Klaus 10.12.2026), Dateinamen bleiben unlesbar.
// Ohne Importe – dieselbe Regel prüft der native Adapter (ProTresorAdapter.ordnerPruefen).

export type FahrzeugArt = "Auto" | "Motorrad";
const FAHRZEUG_BEREICHE = new Set(["Auto & Mobilität", "Motorrad", "Fahrzeuge"]);
/** Ein Ordnerteil: Klartext wie der Bereich (Klaus 10.12.2026), nur was kein Dateisystem verträgt, ist ausgeschlossen –
 *  `< > : " / \ | ? *`, Steuerzeichen, Punkt oder Leerzeichen am Anfang/Ende, Windows-Gerätenamen (CON, NUL, COM1 …); höchstens 60 Zeichen. */
const VERBOTEN = /[<>:"/\\|?*\u0000-\u001f\u007f]/u;
const GERAET = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
export const tresorOrdnerTeilGueltig = (t: string) => t.length >= 1 && t.length <= 60 && !VERBOTEN.test(t) && !/^[\s.]|[\s.]$/.test(t) && !GERAET.test(t);

/** Ordnername für einen Bereich im Klartext („Gesundheit & Pflege“); Unzulässiges wird zu „-“, Rand bereinigt. Leer, wenn nichts übrig bleibt. */
export function bereichOrdner(bereich: string): string {
  let t = (bereich || "").replace(/[<>:"/\\|?*]+/gu, "-").replace(/[\u0000-\u001f\u007f]+/gu, "").replace(/\s+/g, " ").replace(/^[\s.-]+|[\s.]+$/g, "").slice(0, 60).replace(/[\s.]+$/g, "");
  if (GERAET.test(t)) t = `${t}_`;
  return tresorOrdnerTeilGueltig(t) ? t : "";
}

/** Fahrzeugart eines Objekts der Akte (Art/Name), sonst null. Motorrad zuerst, weil „Fahrzeug“ beide meint. */
export function fahrzeugArtVon(objekt: { objectType?: unknown; name?: unknown } | null | undefined): FahrzeugArt | null {
  if (!objekt) return null;
  const t = `${typeof objekt.objectType === "string" ? objekt.objectType : ""} ${typeof objekt.name === "string" ? objekt.name : ""}`.toLocaleLowerCase("de");
  if (/(^|[^a-zäöüß])(motorrad\w*|kraftrad|krad|motorroller)(?![a-zäöüß])/.test(t)) return "Motorrad";
  if (/(^|[^a-zäöüß])(auto|pkw|fahrzeug|kfz|wagen|wohnmobil|transporter)(?![a-zäöüß])/.test(t)) return "Auto";
  return null;
}

/** Unterordner im Fach „Familienakte“ unter „Dokumente/“. `fahrzeug`: Art des verknüpften Fahrzeugs der Akte (sicher), sonst null. */
export function tresorUnterordner(bereich: string, fahrzeug: FahrzeugArt | null = null): string {
  if (FAHRZEUG_BEREICHE.has(bereich)) return fahrzeug ? `Fahrzeuge/${fahrzeug}` : "Fahrzeuge";
  return bereichOrdner(bereich);
}

export const tresorOrdnerGueltig = (ordner: string) => ordner === "" || (ordner.split("/").length <= 2 && ordner.split("/").every(tresorOrdnerTeilGueltig));

/** Fahrzeug, mit dem eine Unterlage verknüpft ist (Verknüpfungen + Objekte der Akte). Mehrere verschiedener Art: keins. */
export function verknuepftesFahrzeug(zielIds: readonly string[], objekte: ReadonlyArray<{ id: string; recordType: string; data?: unknown }>): FahrzeugArt | null {
  const arten = new Set<FahrzeugArt>();
  for (const id of zielIds) {
    const o = objekte.find((r) => r.id === id && r.recordType === "object");
    const art = fahrzeugArtVon((o?.data || null) as { objectType?: unknown; name?: unknown } | null);
    if (art) arten.add(art);
  }
  return arten.size === 1 ? [...arten][0] : null;
}
