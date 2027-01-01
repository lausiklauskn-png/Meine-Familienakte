/** Nur was die App braucht (uqr 0.1.3, MIT). */
export function encode(text: string, options?: { ecc?: "L" | "M" | "Q" | "H"; border?: number }): { size: number; data: boolean[][] };
