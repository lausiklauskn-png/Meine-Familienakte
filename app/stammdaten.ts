/**
 * 2.28.121 B Punkt 12: Anschluss der Akte an den Stammdaten-Abgleich (stapel-werkzeug/kern/stammdaten.ts). Die Personen der Akte
 * (Name, Anschrift, Steuer-ID, Versicherungsnummer, IBAN aus dem Steckbrief) liegen nur im Speicher dieser Seite (`__faStamm`) –
 * nie im Netz, nie in einer Datei. Jede automatische Berichtigung wird ein Lernpaar (nur auf diesem Gerät) und ein Zählwert (nur Zahl).
 */
import { stammAusPersonen, type Stamm } from "../stapel-werkzeug/kern/stammdaten.ts";
import { stapelLernpaareLesen, stapelLernpaareSchreiben } from "./stapel-namen";
import { lernZaehlen } from "./lern-zaehler";
import type { FamilyRecordUnion } from "../lib/family-data-model";

type PersonDaten = { displayName?: string; street?: string; postalCode?: string; city?: string; ausweise?: Array<{ art?: string; nummer?: string }>; eintraege?: Array<{ name?: string; wert?: string }> };

export function stammSetzen(records: ReadonlyArray<FamilyRecordUnion>): Stamm {
  const personen = records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => {
    const d = (r as { data?: PersonDaten }).data || {};
    return { name: d.displayName || "", strasse: d.street, ort: [d.postalCode, d.city].filter(Boolean).join(" "),
      nummern: [...(d.ausweise || []).map((a) => ({ art: a.art || "", wert: a.nummer || "" })), ...(d.eintraege || []).map((e) => ({ art: e.name || "", wert: e.wert || "" }))] };
  });
  const stamm = stammAusPersonen(personen);
  (globalThis as { __faStamm?: Stamm }).__faStamm = stamm.woerter.length || stamm.nummern.length ? stamm : undefined;
  return stamm;
}

export function stammGemerkt(alt: string, neu: string) {
  if (!alt || alt === neu) return;
  try {
    const l = stapelLernpaareLesen(); const da = l.find((p) => p.alt === alt);
    if (da) { da.neu = neu; da.n += 1; } else l.push({ alt, neu, n: 1 });
    stapelLernpaareSchreiben(l.slice(-500));
  } catch { /* nur in dieser Sitzung */ }
  lernZaehlen("texterkennung", "stamm.berichtigt");
}
