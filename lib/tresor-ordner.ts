// B11 (HS2 10.12.2026): Originale im Pro-Tresor liegen je Bereich in einem Unterordner – von selbst, ohne Ordnerwahl:
// `Familienakte/Dokumente/<Bereich>/<Kennung>/<uuid>.fpt` (vorher alles unter `Dokumente/<Kennung>/`). Die Dateien bleiben
// verschlüsselt mit Zufallsnamen; gelesen wird weiter über die Eintragskennung, alte Ablagen bleiben, wo sie sind.
// Fahrzeuge: „Fahrzeuge/Auto“ bzw. „Fahrzeuge/Motorrad“ nur, wenn die Unterlage mit einem Fahrzeug der Akte verknüpft ist (sicher
// erkannt); sonst nur „Fahrzeuge“. Ohne Importe – dieselbe Regel prüft der native Adapter (ProTresorAdapter.ordnerPruefen).

export type FahrzeugArt = "Auto" | "Motorrad";
const FAHRZEUG_BEREICHE = new Set(["Auto & Mobilität", "Motorrad", "Fahrzeuge"]);
/** Erlaubt je Teil: Buchstaben (auch Umlaute), Ziffern, Leerzeichen, Bindestrich; höchstens zwei Teile zu je 60 Zeichen. */
export const TRESOR_ORDNER_TEIL = /^[\p{L}\p{N}][\p{L}\p{N} -]{0,59}$/u;

/** Ordnername für einen Bereich: „&“ → „und“, Satzzeichen weg, Leerzeichen zusammengezogen. Leer, wenn nichts übrig bleibt. */
export function bereichOrdner(bereich: string): string {
  const t = (bereich || "").replace(/&/g, " und ").replace(/[^\p{L}\p{N} -]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60).trim();
  return TRESOR_ORDNER_TEIL.test(t) ? t : "";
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

export const tresorOrdnerGueltig = (ordner: string) => ordner === "" || (ordner.split("/").length <= 2 && ordner.split("/").every((t) => TRESOR_ORDNER_TEIL.test(t)));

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
