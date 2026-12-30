// @ts-nocheck – Aus lausiklauskn-png/Private-Akte src/rettung.ts (bis auf die benannten Ersetzungen gleich). Nie von Hand ändern, nur über tools/portemonnaie-nachziehen.mjs; Pin: portemonnaie/HERKUNFT.json.
/** Fehlt der Akte das Verzeichnis oder ein Teil davon (29.12.2026, Tablet: „Unterlagen 0, Portemonnaie 0“), sieht sie beim Start erst nach und fragt. Bis das geklärt ist, schreibt nichts von selbst: jeder Schreibvorgang verdrängt eine der
 *  fünf Registersicherungen. Der Schutz selbst kommt aus der Familienakte (`local-vault.ts`, hier `PrivateAkteTresor.rettung`); hier steht nur, wie sich das Portemonnaie daran hält. Ohne ihn gilt alles als geklärt. */
type Rettung = { rettungLage: () => "ungeklaert" | "offen" | "frei"; rettungAbwarten: () => Promise<unknown> };
import { rettungHier } from "../anschluss.ts"; const rettung = (): Rettung | undefined => rettungHier();
export const RUHE = "Erst muss geklärt sein, ob in deiner Akte etwas fehlt. So lange wird nichts gespeichert.";
export const istFrei = () => { const r = rettung(); return !r || r.rettungLage() === "frei"; };
const wartet = new Map<string, () => unknown>();
/** Nachholen, sobald es geklärt ist. Je Name höchstens einmal, in der Reihenfolge, in der es dazukam. */
export function wennFrei(name: string, tun: () => unknown): void {
  if (istFrei()) { void tun(); return; } const erster = !wartet.size; wartet.set(name, tun); if (!erster) return;
  rettung()!.rettungAbwarten().then(() => { const l = [...wartet.values()]; wartet.clear(); for (const f of l) try { void f(); } catch { /* die anderen trotzdem */ } }, () => wartet.clear());
}
