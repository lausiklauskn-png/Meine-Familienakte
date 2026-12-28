// Bereiche, die das Gegenlesen vorschlagen darf: die festen und die eigenen dieser Akte (wie in „Bereich ändern“).
import { FAWOGA_LIFE_AREAS } from "../lib/document-intake.ts";
import { buildStoredPersonalLifeAreas } from "../lib/document-intake-metadata.ts";
export const bereicheAus = (d: { documents: Parameters<typeof buildStoredPersonalLifeAreas>[0]; aktenBereiche?: { eigene?: string[] } | null }): string[] => [...new Set([...FAWOGA_LIFE_AREAS, ...(d.aktenBereiche?.eigene || []), ...buildStoredPersonalLifeAreas(d.documents).map((b) => b.name)])];
