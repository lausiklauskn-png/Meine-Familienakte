// Ordner wählen – EIN Baustein für jede Stelle, an der man einen ganzen Ordner hineingibt (HS2/Klaus 14.12.2026, Paket 119 Punkt 1:
// „Ordner wählen …“ ließ am Tablet nur einzelne Dateien zu). Gibt die Dateien samt Pfad im Ordner zurück, Unterordner eingeschlossen.
//
// Reihenfolge der Wege:
//   1. nativ (Android-App: SAF ACTION_OPEN_DOCUMENT_TREE, Windows-App: Ordnerdialog) – der Anschluss der App reicht eine Funktion herein,
//      die einen Ordner wählt und ein Verzeichnis mit `values()` liefert (wie FileSystemDirectoryHandle);
//   2. showDirectoryPicker (Chrome/Edge am PC);
//   3. <input webkitdirectory> (übrige Browser).
// Ohne jede Abhängigkeit von einer App: Familienakte, Datei-Organizer und Private Akte rufen dieselbe Funktion.

export type OrdnerEintrag = { kind: "file" | "directory"; name: string; getFile?: () => Promise<File>; values?: () => AsyncIterable<OrdnerEintrag> };
export type OrdnerVerzeichnis = { name: string; values: () => AsyncIterable<OrdnerEintrag> };
export type OrdnerDatei = { pfad: string; datei: File };
export type OrdnerErgebnis = { name: string; dateien: OrdnerDatei[]; weg: "nativ" | "picker" | "eingabe"; ausgelassen: number };
export type OrdnerWahl = {
  /** Titel für die Ordnerwahl des Geräts. */
  titel?: string;
  /** Nur passende Dateien (z. B. PDFs); ab Werk alle. */
  filter?: (name: string) => boolean;
  /** Wie tief in Unterordner (ab Werk 5). */
  tiefe?: number;
  /** Nativer Weg der App; gibt null zurück, wenn es ihn hier nicht gibt. Abbruch = AbortError werfen. */
  nativ?: () => Promise<OrdnerVerzeichnis | null>;
};

const ABBRUCH = () => new DOMException("Ordnerwahl abgebrochen.", "AbortError");
const AUSGELASSEN = /^(\.|~\$|thumbs\.db$|desktop\.ini$)/i;
const sortieren = (l: OrdnerDatei[]) => l.sort((a, b) => a.pfad.localeCompare(b.pfad, "de", { numeric: true }));

/** Ein Verzeichnis (nativ oder showDirectoryPicker) samt Unterordnern lesen. */
export async function ordnerLesen(v: OrdnerVerzeichnis, o: Pick<OrdnerWahl, "filter" | "tiefe"> = {}): Promise<{ dateien: OrdnerDatei[]; ausgelassen: number }> {
  const aus: OrdnerDatei[] = []; let ausgelassen = 0;
  const tiefe = o.tiefe ?? 5;
  const gehe = async (d: { values: () => AsyncIterable<OrdnerEintrag> }, pfad: string, stufe: number) => {
    for await (const e of d.values()) {
      if (AUSGELASSEN.test(e.name)) continue;
      const rel = pfad ? `${pfad}/${e.name}` : e.name;
      if (e.kind === "directory") { if (stufe < tiefe && e.values) await gehe(e as { values: () => AsyncIterable<OrdnerEintrag> }, rel, stufe + 1); else ausgelassen++; continue; }
      if (o.filter && !o.filter(e.name)) { ausgelassen++; continue; }
      if (e.getFile) aus.push({ pfad: rel, datei: await e.getFile() });
    }
  };
  await gehe(v, "", 0);
  return { dateien: sortieren(aus), ausgelassen };
}

/** Dateien aus <input webkitdirectory> (Pfad = webkitRelativePath ohne den Ordnernamen vorn). */
export function eingabeLesen(dateien: FileList | File[], o: Pick<OrdnerWahl, "filter" | "tiefe"> = {}): OrdnerErgebnis {
  const liste = [...dateien];
  const name = (liste[0] as File & { webkitRelativePath?: string })?.webkitRelativePath?.split("/")[0] || "Ordner";
  const aus: OrdnerDatei[] = []; let ausgelassen = 0;
  for (const f of liste) {
    const rel = ((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name).split("/").slice(1).join("/") || f.name;
    const teile = rel.split("/");
    if (teile.some((t) => AUSGELASSEN.test(t))) continue;
    if ((o.filter && !o.filter(f.name)) || teile.length - 1 > (o.tiefe ?? 5)) { ausgelassen++; continue; }
    aus.push({ pfad: rel, datei: f });
  }
  return { name, dateien: sortieren(aus), weg: "eingabe", ausgelassen };
}

type PickerFenster = Window & { showDirectoryPicker?: (o?: { id?: string; mode?: string }) => Promise<OrdnerVerzeichnis> };

/** Ordner wählen und alle (passenden) Dateien samt Unterordnern holen. Abbruch → AbortError. */
export async function ordnerWaehlen(o: OrdnerWahl = {}): Promise<OrdnerErgebnis> {
  if (o.nativ) {
    const v = await o.nativ();
    if (v) { const r = await ordnerLesen(v, o); return { name: v.name, ...r, weg: "nativ" }; }
  }
  const picker = typeof window !== "undefined" ? (window as PickerFenster).showDirectoryPicker : undefined;
  if (picker) {
    let v: OrdnerVerzeichnis;
    try { v = await picker({ id: "ordner-waehlen", mode: "read" }); } catch (e) { throw (e as DOMException)?.name === "AbortError" ? e : ABBRUCH(); }
    const r = await ordnerLesen(v, o); return { name: v.name, ...r, weg: "picker" };
  }
  return new Promise<OrdnerErgebnis>((ok, nein) => {
    const i = document.createElement("input");
    i.type = "file"; i.multiple = true; i.setAttribute("webkitdirectory", ""); i.setAttribute("directory", "");
    i.style.cssText = "position:fixed;left:-9999px;top:0";
    let fertig = false;
    const weg = () => { i.remove(); window.removeEventListener("focus", fokus); };
    const fokus = () => setTimeout(() => { if (!fertig && !i.files?.length) { fertig = true; weg(); nein(ABBRUCH()); } }, 1500);
    i.addEventListener("change", () => { fertig = true; const f = i.files; weg(); if (!f?.length) { nein(ABBRUCH()); return; } ok(eingabeLesen(f, o)); });
    i.addEventListener("cancel", () => { if (!fertig) { fertig = true; weg(); nein(ABBRUCH()); } });
    document.body.appendChild(i);
    window.addEventListener("focus", fokus);
    i.click();
  });
}
