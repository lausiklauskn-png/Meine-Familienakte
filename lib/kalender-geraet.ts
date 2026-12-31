/** Welches Gerät ist dieses? Nur für die Nummern des Gerätekalenders (lib/kalender-nummern.ts). Ohne Angabe (reine Rechenproben) gilt jede Nummer als eigene. */
let dieses: string | null = null;
export const kalenderGeraetSetzen = (id: string | null) => { dieses = id; };
export const geraetFuerNummern = () => dieses;
/** Gilt diese Verbindung zum Kalender auf diesem Gerät? */
export const eigeneNummer = (z: { anbieter?: string; geraet?: string }) => z.anbieter !== "geraet" || !dieses || z.geraet === dieses || !!(globalThis as { __nummernAlt?: boolean }).__nummernAlt;
export const mitVermerk = <T extends { anbieter: string; geraet?: string }>(z: T): T => (z.anbieter === "geraet" && dieses ? { ...z, geraet: dieses } : z);
