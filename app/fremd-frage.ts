// Vor jedem Weg zu einer KI (Kopieren, Datei, direkt): fremdsprachiger Text nur nach ausdrücklichem Ja (lib/fremdsprache.ts).
import { fremdErlauben, fremdOffen, FREMD_FRAGE } from "../lib/fremdsprache.ts";
import { askConfirm } from "./page-dialogs";

/** true = darf hinaus (deutsch, schon erlaubt oder jetzt bestätigt); false = bleibt hier. */
export async function fremdFrage(text: string | null | undefined): Promise<boolean> {
  const t = String(text || ""); if (!fremdOffen(t)) return true;
  if (!await askConfirm(FREMD_FRAGE, t)) return false;
  fremdErlauben(t); return true;
}
