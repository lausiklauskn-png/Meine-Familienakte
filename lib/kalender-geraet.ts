/** Welches Gerät ist dieses? Nur für die Nummern des Gerätekalenders (lib/kalender-nummern.ts). Ohne Angabe (reine Rechenproben) gilt jede Nummer als eigene. */
let dieses: string | null = null;
export const kalenderGeraetSetzen = (id: string | null) => { dieses = id; };
export const geraetFuerNummern = () => dieses;
/** Gilt diese Verbindung zum Kalender auf diesem Gerät? */
export const eigeneNummer = (z: { anbieter?: string; geraet?: string }) => z.anbieter !== "geraet" || !dieses || z.geraet === dieses || !!(globalThis as { __nummernAlt?: boolean }).__nummernAlt;
/** Welche App trägt ein? Familienakte und Private Akte können denselben Kalender benutzen; keine rührt die Einträge der anderen an. */
let app = "familienakte";
export const kalenderAppSetzen = (name: string) => { app = name; };
/** Die Schwester-App, deren Einträge im selben Kalender stehen können: in der Familienakte „die Private Akte“ und umgekehrt. */
export const andereKalenderApp = () => app === "private-akte" ? "die Familienakte" : app === "private-brain" ? "die Familienakte oder die Private Akte" : "die Private Akte";
/** So heißt diese App in Meldungen, am Satzanfang. */
export const dieseKalenderApp = () => app === "private-akte" ? "Die Private Akte" : app === "private-brain" ? "Private Brain" : "Die Familienakte";
export const kalenderApp = () => app;
/** So heißt die Akte dieser App am Bildschirm („Nur Familienakte“, „Nur Privatakte“) */
export const akteName = () => app === "private-akte" ? "Privatakte" : "Familienakte";
/** So nennt sich jede App im Kalendereintrag (2.28.163). Bis dahin schrieben alle drei „Aus der Familienakte“: jede hielt die Termine der anderen für eigene und holte sie nie (Klaus 01.01.2027).
 *  Der alte Satz bleibt VORN stehen, der neue kommt dahinter: ältere Fassungen auf dem zweiten Gerät finden ihre Einträge nur an ihm, sonst trügen sie alles noch einmal ein (Fund HS-WPP).
 *  ⛔ Die Sätze nie ändern: daran erkennen sich die Apps (auch der Notizblock und das Android-Plugin). Ihre Einträge schreibt jede App nach dem Update einmal neu. */
const SAETZE: Record<string, string> = { familienakte: "Aus Meiner Familienakte", "private-akte": "Aus der Privaten Akte", "private-brain": "Aus Private Brain" }; export const ALT = "Aus der Familienakte";
export const herkunftSatz = () => (globalThis as { __herkunftAlt?: boolean }).__herkunftAlt /* nur Gegenprobe */ ? ALT : SAETZE[app] || ALT;
/** Wer hat den Eintrag geschrieben? Der neue Satz geht vor, der alte steht in jedem Eintrag. `alt` = eine der Apps vor 2.28.163; wem er gehört, ist nicht zu erkennen, darum bleibt er geschützt wie ein eigener. */
export function herkunft(beschreibung: string | null | undefined): "eigen" | "andere" | "alt" | null {
  const t = beschreibung || ""; if (t.includes(herkunftSatz())) return "eigen";
  return Object.values(SAETZE).some((s) => t.includes(s)) ? "andere" : t.includes(ALT) ? "alt" : null;
}
/** Ein Eintrag dieser App oder einer vor 2.28.163 */
export const eigenOderAlt = (beschreibung: string | null | undefined) => { const h = herkunft(beschreibung); return h === "eigen" || h === "alt"; };
/** Darf diese App den Eintrag bei Google oder Outlook löschen? Nur, wenn er von ihr kommt: ihr Satz in der Beschreibung oder ihr Merkmal am Eintrag (bleibt, auch wenn jemand die Beschreibung ändert). Trägt er den Satz einer anderen App, nie. */
export const unserEintrag = (beschreibung: string | null | undefined, merkmal?: string | null) => { const h = herkunft(beschreibung); return h !== "andere" && (h !== null || /familienakte$/i.test(merkmal || "")); };
export const mitVermerk = <T extends { anbieter: string; geraet?: string }>(z: T): T => (z.anbieter === "geraet" && dieses ? { ...z, geraet: dieses } : z);
