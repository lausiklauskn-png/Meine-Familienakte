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
export const andereKalenderApp = () => app === "private-akte" ? "die Familienakte" : "die Private Akte";
export const kalenderApp = () => app;
export const mitVermerk = <T extends { anbieter: string; geraet?: string }>(z: T): T => (z.anbieter === "geraet" && dieses ? { ...z, geraet: dieses } : z);
