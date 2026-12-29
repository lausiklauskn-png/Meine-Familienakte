// Typ-Hülle der Familienakte (eigen, nicht gepinnt)
type Huelle = Record<string, unknown> & { zeichnen: (merken: (o: Element) => unknown, setzen: (o: Element, m: unknown) => void, ansicht: () => string) => void };
export function portemonnaieBauen(huelle: Huelle): { A: Record<string, unknown>; hb: Record<string, unknown>; pm: Record<string, unknown>; stadtNeu: () => void; oeffnen: () => void; zusammen: () => void; hbBons: (nur?: string[]) => Promise<unknown>; hbGleichen: (gleich?: boolean) => void };
