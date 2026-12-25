/**
 * 2.28.144 (Klaus 25.12.2026: „so denkt man, es ist am selben Speicher, was allerdings nicht ist“): EINE Regel für jeden Ort in der Akte – der Datenträger zuerst
 * und eindeutig, so wie Android ihn nennt („SD-Karte“, „Extreme SSD“), dann der Ordner. Nie „SD/USB“, nie nur „Speicher“. Ohne DOM.
 * Die Namen liefert die App-Hülle (Android StorageVolume.getDescription, Windows Name des Laufwerks); ohne Namen steht die Kennung da.
 */
export type TraegerNamen = Readonly<Record<string, string>>;
export type TraegerArt = "haupt" | "sd" | "usb" | "laufwerk";
export const HAUPTSPEICHER = "Hauptspeicher";

/** Datenträger (klein geschrieben: „primary“, „3039-3234“, „e:“) und Ordner darauf. Kennt den Anzeigenamen des Pro-Tresors („SD/USB (3039-3234)/Ordner“, „Gerät/Ordner“),
 *  Androids Baum-Adresse (…/tree/3039-3234%3AOrdner) und Windows-Pfade. null = kein bekannter Datenträger (Cloud-Ordner, Browser). */
export function ortTeile(ort: string | null | undefined): { traeger: string; ordner: string[] } | null {
  if (!ort) return null;
  let s = ort; try { s = decodeURIComponent(ort); } catch { /* so lassen */ }
  const teile = (t: string) => t.split(/[\\/]+/).filter(Boolean);
  const baum = s.match(/^content:\/\/com\.android\.externalstorage\.documents\/(?:tree|document)\/([^/:]+):([^]*)$/) || s.match(/^content:\/\/[^/]+\/(?:tree|document)\/(primary|[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}):([^]*)$/);
  if (baum) return { traeger: baum[1].toLowerCase(), ordner: teile(baum[2].replace(/\/document\/[^]*$/, "")) };
  const sd = s.match(/^SD\/USB \(([^)]+)\)\/?([^]*)$/); if (sd) return { traeger: sd[1].toLowerCase(), ordner: teile(sd[2]) };
  const g = s.match(/^Gerät(?:\/([^]*))?$/); if (g) return { traeger: "primary", ordner: teile(g[1] || "") };
  const lw = s.match(/^([A-Za-z]):[\\/]?([^]*)$/); if (lw) return { traeger: `${lw[1].toLowerCase()}:`, ordner: teile(lw[2]) };
  return null;
}
export function traegerName(traeger: string, namen: TraegerNamen): string {
  const eigen = (namen[traeger] || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 60);
  if (traeger === "primary") return HAUPTSPEICHER;
  if (/^[a-z]:$/.test(traeger)) return eigen ? `${eigen} (${traeger.toUpperCase()})` : `Laufwerk ${traeger.toUpperCase()}`;
  return eigen || `USB-Speicher (${traeger.toUpperCase()})`;
}
export function traegerArt(traeger: string, namen: TraegerNamen): TraegerArt {
  if (traeger === "primary") return "haupt"; if (/^[a-z]:$/.test(traeger)) return "laufwerk";
  return /\bSD\b|SD-Karte|SD card/i.test(namen[traeger] || "") ? "sd" : "usb";
}
/** „Extreme SSD › Sicherungen › Familienakte_Backup“. `dazu` = fester Unterordner, den die App dort benutzt. Unbekannter Ort: `sonst` (z. B. der Ordnername). */
export function ortAnzeige(ort: string | null | undefined, namen: TraegerNamen, sonst = "", dazu = ""): string {
  const t = ortTeile(ort); if (!t) { const n = sonst || (ort || "").replace(/^content:\/\/[^/]+\/(tree\/)?/, ""); return [n, ...(dazu && n && !n.endsWith(dazu) ? [dazu] : [])].filter(Boolean).join(" › "); }
  return [traegerName(t.traeger, namen), ...t.ordner, ...(dazu && t.ordner[t.ordner.length - 1] !== dazu ? [dazu] : [])].join(" › ");
}
/** Zuletzt aus der Hülle gelesene Namen (app/datentraeger.tsx lädt sie). */
let bekannt: TraegerNamen = {};
export const bekannteNamen = () => bekannt;
export const namenMerken = (n: TraegerNamen) => { bekannt = n; };
/** Ein Ort als Text für Meldungen, mit den bekannten Namen. */
export const ortKlar = (ort: string | null | undefined, sonst = "", dazu = "") => ortAnzeige(ort, bekannt, sonst, dazu);
