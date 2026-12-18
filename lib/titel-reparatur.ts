// 2.28.124 (Klaus' Bibliothek nach der Organizer-Übergabe in 2.28.123): einmalige, vorsichtige Reparatur schon abgelegter Titel – nur Dokumente
// aus der Organizer-Übergabe, nur der Titel. Entfernt: das angehängte Ablagedatum, wenn es kein Briefdatum gibt; Strich am Ende, Zeitraum-Teile
// („ab …“, „vom … bis …“), doppelte Teile (titelSaeubern); reine Nummern-Teile („09081168N031“); Teile, die einem Personennamen der Akte
// entsprechen (auch „Nachname Vorname“, „Nachname, Vorname“ und mit Lesefehler-Leerzeichen). Von Hand geänderte Titel fasst der Aufrufer nie an.
// Gegenprobe-Schalter `__titelReparaturAlt`. Ohne Oberfläche.
import { titelSaeubern } from "./organizer-uebernahme.ts";

export type ReparaturDokument = { titel?: string | null; documentDate?: string | null; addedAt?: string | null; notes?: string | null };
const ORGANIZER = /Im Datei-Organizer eingeordnet|Datei-Organizer/;
const norm = (s: string) => s.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z]/g, "");
const tagVon = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };

/** Formen eines Personennamens: „Vorname Nachname“, „Nachname Vorname“ (Leerzeichen/Komma/Bindestrich egal). */
function namensFormen(name: string): string[] {
  const t = name.replace(/,/g, " ").split(/\s+/).filter(Boolean);
  if (t.length < 2) return [];
  return [norm(t.join("")), norm([...t.slice(1), t[0]].join("")), norm([t[t.length - 1], ...t.slice(0, -1)].join(""))];
}

/** Neuer Titel oder null (nichts zu tun / kein Organizer-Dokument). */
export function titelReparieren(d: ReparaturDokument, personen: string[] = []): string | null {
  if ((globalThis as { __titelReparaturAlt?: boolean }).__titelReparaturAlt) return null;
  const alt = (d.titel || "").trim();
  if (!alt || !ORGANIZER.test(d.notes || "")) return null;
  let t = alt;
  const ablage = tagVon(d.addedAt);
  if (!d.documentDate && ablage) t = t.replace(new RegExp(`\\s*·\\s*${ablage.replace(/\./g, "\\.")}$`), "");
  t = titelSaeubern(t);
  const formen = new Set(personen.flatMap(namensFormen).filter((f) => f.length >= 6));
  t = t.split(/\s+·\s+/).filter((teil) => {
    if (/^[A-Z0-9][A-Z0-9 ./-]{6,}$/i.test(teil) && /\d{4,}/.test(teil) && !/^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(teil)) return false; // reine Nummer
    return !formen.has(norm(teil));
  }).join(" · ");
  return t && t !== alt ? t : null;
}
