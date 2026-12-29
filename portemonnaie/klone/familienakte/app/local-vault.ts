// Eigen (nicht aus der Quelle): das Portemonnaie rechnet und speichert mit dem Tresor DIESER App. `browserVault` ist hier der Tresor, der gerade offen ist
// (Speicher der App, gewählter Ordner, OneDrive oder die Demo) – sonst schriebe es an der offenen Akte vorbei.
import { offenerTresor } from "../../../anschluss.ts";
export * from "../../../../app/local-vault.ts";
export const browserVault = offenerTresor;
