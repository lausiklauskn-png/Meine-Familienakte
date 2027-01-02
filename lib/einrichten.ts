// Einrichten-Leiste (Plan 02.12.2026 Punkt 9, Vorbild Private Akte `einrichtenLeiste`/`einrSchritte`/`backupNoetig`). Rein, ohne DOM.
export type Stand = "gruen" | "rot" | "grau";
export type SchrittId = "tresor" | "backup" | "sprache" | "ki" | "auto" | "geraete";
export type Schritt = { id: SchrittId; wort: string; stand: Stand; pflicht?: boolean; /** ruhiger Hinweis, der auch nach „Alles bereit“ stehen bleibt (kein Rot, kein „?“) */ bleibt?: boolean };
export const BACKUP_TAGE = 30;

/** Backup nötig = kein Backup der letzten 30 Tage UND seitdem etwas geändert (Klaus 02.12., P11). Ohne Daten nie. */
export function backupNoetig(letzte: string | null | undefined, zuletztGeaendert: string | null | undefined, jetzt = Date.now(), /** 2.28.169: bei eingerichtetem Auto-Backup nie früher als dessen Rot (einmal im Monat: 45 Tage) */ tage = BACKUP_TAGE): boolean {
  if (!zuletztGeaendert) return false;
  const t = letzte ? new Date(letzte).getTime() : NaN;
  if (Number.isNaN(t)) return true;
  const frisch = jetzt - t < tage * 864e5;
  return !frisch && zuletztGeaendert > new Date(t).toISOString();
}

/** 2.28.121 A4: „nicht_lesbar“ = Akte da, aber nicht lesbar (voller Speicher); „ablage“ = Pro-Tresor offen, aber nicht als Ablage gewählt. */
/** 2.28.158: „umziehen“ = der Tresor ist da, aber es liegen noch Originale außerhalb. */
export type TresorStand = "offen" | "gesperrt" | "fehlt" | "nicht_lesbar" | "ablage" | "umziehen";
export type Eingaben = { tresor: TresorStand; /** Umzug in den Tresor läuft: so weit ist er */ umzug?: { n?: number; gesamt?: number } | null; backupMoeglich: boolean; backupNoetig: boolean; /** 2.28.169: „nur von Hand“ gewählt – dann mahnt die Pille ruhig (grau), nicht rot */ backupVonHand?: boolean; /** Sicherung einfach (04.12.2026): Sicherung rot (zu lange nicht gelungen oder echter Fehler) */ backupFehler?: boolean; sprache: boolean; ki: boolean; auto: boolean; /** ein anderes, abgeglichenes Gerät hat frisch gesichert */ gesichertDort?: boolean; geraete: boolean; weg: Partial<Record<SchrittId, boolean>> };
/** Die Pillen mit Stand. pflicht = lässt sich nicht grau schalten. Geräte abgleichen ist grau, bis man es wählt (kein Muss). */
export function schritte(e: Eingaben): Schritt[] {
  if (e.umzug || e.tresor === "umziehen") return [{ id: "tresor", wort: e.umzug ? `Zieht um${e.umzug.gesamt ? ` · ${e.umzug.n || 0} von ${e.umzug.gesamt}` : " …"}` : "In den Tresor umziehen", stand: "grau", pflicht: true, bleibt: true }, ...schritte({ ...e, tresor: "offen", umzug: null }).slice(1)];
  return [
    // 2.28.121 A4 (Klaus 15.12.2026: roter Chip „Tresor?“, obwohl der Pro-Tresor offen war): die Pille sagt, was fehlt – mit „?“
    // (Regel „Zustände“), und genau so heißt der rote Knopf am Ziel (Regel „Roter Faden“).
    { id: "tresor", wort: e.tresor === "nicht_lesbar" ? "Akte lesen" : e.tresor === "ablage" ? "Ablage im Pro-Tresor" : e.tresor === "gesperrt" ? "Tresor entsperren" : e.tresor === "fehlt" ? "Tresor einrichten" : "Tresor",
      stand: e.tresor === "offen" ? "gruen" : "rot", pflicht: true },
    { id: "backup", wort: e.backupMoeglich && e.backupVonHand && e.backupNoetig && !e.backupFehler ? "Backup machen" : "Backup", stand: !e.backupMoeglich ? "grau" : e.backupFehler ? "rot" : e.backupNoetig ? e.backupVonHand ? "grau" : "rot" : "gruen", pflicht: true, ...(e.backupMoeglich && e.backupVonHand && e.backupNoetig ? { bleibt: true } : {}) },
    { id: "sprache", wort: "Spracherkennung", stand: e.sprache ? "gruen" : "grau" },
    { id: "ki", wort: "KI-Schlüssel", stand: e.ki ? "gruen" : e.weg.ki ? "grau" : "rot" },
    { id: "auto", wort: "Auto-Backup", stand: !e.backupMoeglich ? "grau" : e.backupVonHand ? "grau" : e.auto ? "gruen" : e.weg.auto || e.gesichertDort ? "grau" : "rot" },
    { id: "geraete", wort: "Geräte abgleichen", stand: e.geraete ? "gruen" : "grau" },
  ];
}
/** Was die Leiste zeigt: vor „fertig“ alle; danach nur noch, was als Pflicht wieder fehlt. */
export function zeigen(liste: Schritt[], fertig: boolean, heuteNicht: boolean): { pillen: Schritt[]; alleBereit: boolean } {
  const sichtbar = liste.filter((s) => !(s.id === "backup" && heuteNicht && s.stand === "rot"));
  const alleBereit = sichtbar.every((s) => s.stand !== "rot") && !(heuteNicht && liste.some((s) => s.id === "backup" && s.stand === "rot"));
  return { pillen: fertig ? sichtbar.filter((s) => s.bleibt || (s.pflicht && s.stand === "rot")) : sichtbar, alleBereit };
}
/** Beim Schließen fragen: nur bei nötigem Backup, ohne Auto-Backup und nicht schon „Nein, heute nicht“. */
export const beimSchliessenFragen = (e: { backupNoetig: boolean; auto: boolean; heuteNicht: boolean }) => e.backupNoetig && !e.auto && !e.heuteNicht;
