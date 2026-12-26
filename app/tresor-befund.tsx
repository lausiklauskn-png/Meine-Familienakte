import { useEffect, useState, useSyncExternalStore } from "react";
import { BEFUND_SATZ, BEFUND_ZUSATZ, ausgangZu, befundErklaerung, hinweisSchluessel, neueHinweise, nochGueltig, ohneEintragText, zeileText, type OhneEintrag, type TresorHinweis } from "../lib/tresor-befund";
import { proTresor, proTresorUebergaben, type ProTresorZustand } from "./pro-tresor";
import { proAusgaengeLesen, proAusgangNochmal, proVerbundFehler, type ProAusgang } from "./pro-verbund";
import { sperrKnopf } from "./gesperrt";
import { InfoPopover } from "./ui-controls";

// 2.28.145: unlesbares Inhaltsverzeichnis im gemeinsamen Tresor – nie still. Jede Antwort der Tresor-Brücke läuft durch tresorMelden()
// (app/pro-tresor.ts umhüllt alle Methoden), kein Aufrufer kann einen Hinweis verwerfen. Von selbst fragt diese Datei nie im Tresor nach
// (Windows bearbeitet eine Anfrage nach der anderen); gesucht wird nur auf Tipp unter Einstellungen › Pro-Apps.
const MERK = "familienakte-tresor-befund-v1";
const gesehen = (): string[] => { try { const l = JSON.parse(localStorage.getItem(MERK) || "[]"); return Array.isArray(l) ? l.filter((x) => typeof x === "string") : []; } catch { return []; } };
const gezeigt = new Set<string>(), hoerer = new Set<() => void>();
let offene: TresorHinweis[] = [], gueltig: TresorHinweis[] = [], kennung = "";
const melden = () => { for (const h of hoerer) h(); };

window.addEventListener("familienakte:tresor-antwort", (e) => {
  const r = (e as CustomEvent<{ status?: string; id?: string }>).detail;
  if (r?.status === "gesperrt" || (r?.status === "offen" && r.id && r.id !== kennung)) { gezeigt.clear(); for (const h of offene) gezeigt.add(hinweisSchluessel(h)); }
  if (r?.status === "offen" && r.id) kennung = r.id;
  const g = nochGueltig(r); if (g && g.map(hinweisSchluessel).join() !== gueltig.map(hinweisSchluessel).join()) { gueltig = g; melden(); }
  const neu = neueHinweise(r, gezeigt, new Set(gesehen()));
  if (!neu.length) return;
  for (const h of neu) gezeigt.add(hinweisSchluessel(h));
  offene = [...offene, ...neu]; melden();
});
/** Nur, was wirklich dastand, gilt als gesehen: Kommt im selben Augenblick ein neuer Hinweis, bleibt er stehen. */
function verstanden(standDa: readonly TresorHinweis[]) {
  try { localStorage.setItem(MERK, JSON.stringify([...new Set([...gesehen(), ...standDa.map(hinweisSchluessel)])].slice(-200))); } catch { /* ohne Merker kommt der Hinweis noch einmal */ }
  offene = offene.filter((h) => !standDa.includes(h)); melden();
}
const abonnieren = (f: () => void) => { hoerer.add(f); return () => { hoerer.delete(f); }; };

export function TresorBefundLeiste({ onAnsehen }: { onAnsehen: () => void }) {
  const liste = useSyncExternalStore(abonnieren, () => offene);
  if (!liste.length) return null;
  return <div className="tresor-befund-leiste" role="status" data-tresor-befund>
    <span><strong>{BEFUND_SATZ}</strong> {BEFUND_ZUSATZ} <InfoPopover label="Was ist passiert?" text={befundErklaerung(liste)}/></span>
    <span className="button-row"><button type="button" className="button secondary" onClick={onAnsehen} data-tresor-befund-ansehen>Ansehen ›</button>
      <button type="button" className="button secondary" onClick={() => verstanden(liste)} data-tresor-befund-verstanden>Verstanden</button></span>
  </div>;
}

/** Ruhige Zeile, solange die Liste einer anderen App unlesbar ist; verschwindet, sobald sie neu geschrieben hat. */
export function TresorBefundZeile() {
  const liste = useSyncExternalStore(abonnieren, () => gueltig);
  return <>{liste.map((h) => <p key={hinweisSchluessel(h)} className="fine-print" data-tresor-befund-zeile>{zeileText(h)}</p>)}</>;
}

type Zeile = { d: OhneEintrag; vaultId: string; ausgang: ProAusgang | null; gesendet?: boolean };
/** „Dateien ohne Eintrag suchen“: nur, wenn schon einmal ein Verzeichnis unlesbar war. Nennt nur; noch einmal senden geht aus dem eigenen Ausgang, gelöscht wird nie. */
export function TresorBefundSuche({ stand, dateiLesen }: { stand: ProTresorZustand; dateiLesen?: (dokumentId: string) => Promise<File> }) {
  const liste = useSyncExternalStore(abonnieren, () => offene);
  const [anlass, setAnlass] = useState(false), [busy, setBusy] = useState(false), [text, setText] = useState(""), [zeilen, setZeilen] = useState<Zeile[]>([]);
  useEffect(() => { setAnlass(liste.length > 0 || gesehen().length > 0); }, [liste]);
  if (!anlass || !proTresorUebergaben.ohneEintragVerfuegbar()) return null;
  const offen = [stand.status === "offen" ? stand.id : "", stand.uebergabeOrt?.status === "offen" ? stand.uebergabeOrt.id : ""].filter((x): x is string => !!x);
  async function suchen() {
    setBusy(true); setText("Sucht …"); setZeilen([]);
    try {
      const alle: Zeile[] = [];
      for (const vaultId of offen) {
        const items = await proTresorUebergaben.ohneEintrag(vaultId); if (!items.length) continue;
        const ausgaenge = await proAusgaengeLesen(vaultId);
        for (const d of items) alle.push({ d, vaultId, ausgang: ausgangZu(d, vaultId, ausgaenge) });
      }
      setZeilen(alle); setText(alle.length ? "" : "✓ Alle Briefe stehen in der Liste.");
    } catch (e) { setText(proVerbundFehler(e)); } finally { setBusy(false); }
  }
  async function nochmal(z: Zeile) {
    if (!z.ausgang || busy) return; setBusy(true); setText("");
    try {
      if (!dateiLesen) throw new Error("Bitte zuerst deine Akte öffnen.");
      const datei = await dateiLesen(z.ausgang.vertrag.dokumentId).catch(() => { throw new Error("Diese Unterlage liegt nicht mehr in der Akte. Die Datei im Tresor bleibt, wie sie ist."); });
      await proAusgangNochmal(z.ausgang, datei);
      setZeilen((alt) => alt.map((x) => x.d.id === z.d.id ? { ...x, gesendet: true } : x));
    } catch (e) { setText(proVerbundFehler(e)); } finally { setBusy(false); }
  }
  return <div data-tresor-befund-suche>
    <p className="ui-heading-help"><button type="button" className="button secondary" disabled={busy} aria-busy={busy || undefined} {...sperrKnopf(offen.length ? null : { grund: "Erst den Pro-Tresor entsperren.", ziel: () => void proTresor.entsperren().then(() => window.dispatchEvent(new Event("familienakte:pro-tresor")), () => undefined) }, () => void suchen())} data-tresor-befund-suchen>Briefe ohne Eintrag suchen</button>
      <InfoPopover label="Briefe ohne Eintrag erklären" text="Zeigt Dateien, die im Tresor liegen, aber in keiner Liste stehen – zum Beispiel, weil eine App beim Speichern unterbrochen wurde. Sie können auch von einer anderen App stammen, die gerade etwas weitergibt. Noch einmal senden geht nur, was diese Akte selbst weitergegeben hat; es kommt nicht doppelt an. Gelöscht wird nichts."/></p>
    {zeilen.length > 0 && <ul className="tresor-befund-liste">{zeilen.map((z) => <li key={z.vaultId + z.d.id} data-ohne-eintrag={z.d.id}>
      <span>{ohneEintragText(z.d, z.ausgang?.vertrag.name)}</span>
      {z.gesendet ? <span data-erledigt>✓ wieder eingetragen</span> : z.ausgang && <button type="button" className="button secondary" aria-busy={busy || undefined} onClick={() => void nochmal(z)} data-ohne-eintrag-senden>Noch einmal senden</button>}
    </li>)}</ul>}
    {text && <p role="status" data-erledigt={text.startsWith("✓") || undefined}>{text}</p>}
  </div>;
}
