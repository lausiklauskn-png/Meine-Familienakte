import { Ort } from "./datentraeger";
import { useEffect, useState } from "react";
import { PRO_BEGLEIT_MELDUNG, PRO_ZIELE, proVerbundFehler, proAusgaengeLesen, proAusgangPruefen, proAusgangVergessen, proEingangAufnehmen, proEingangLesen, UEBERGABE_MERKER, type ProAusgang } from "./pro-verbund";
import { merkerLesen } from "../lib/gemeinsamer-tresor";
import { istProBegleitdatei } from "../lib/pro-begleitdatei";
import type { ProUebergabe } from "./pro-uebergabe";
import type { ProTresorZustand } from "./pro-tresor";
import { InfoPopover } from "./ui-controls";
import { TresorBefundSuche, TresorBefundZeile } from "./tresor-befund";
type Eingang = { entryId: string; vertrag?: ProUebergabe; fehler?: string };
export function ProVerbundAnschluss({ stand, dateiLesen }: { stand: ProTresorZustand; dateiLesen?: (dokumentId: string) => Promise<File> }) {
  const [eingang,setEingang]=useState<{vaultId:string;items:Eingang[]}|null>(null),[ausgaenge,setAusgaenge]=useState<ProAusgang[]>([]),[busy,setBusy]=useState(false),[meldung,setMeldung]=useState("");
  const zweiter=stand.uebergabeOrt?.id;
  const lesen=async()=>[...(stand.id?await proAusgaengeLesen(stand.id):[]),...(zweiter?await proAusgaengeLesen(zweiter):[])];
  const merker=merkerLesen(localStorage.getItem(UEBERGABE_MERKER),stand.id||"");
  useEffect(()=>{let lebt=true;if(stand.id)void lesen().then(rows=>{if(lebt)setAusgaenge(rows)}).catch(()=>{if(lebt)setMeldung("Der gemerkte Ausgang konnte nicht gelesen werden.")});return()=>{lebt=false;};},[stand.id,zweiter]); // eslint-disable-line react-hooks/exhaustive-deps
  if(!stand.uebergaben)return null;
  async function tun(fn:()=>Promise<void>) {setBusy(true);setMeldung("");try{await fn();}catch(e){setMeldung(proVerbundFehler(e));}finally{setBusy(false);}}
  const offen=stand.status==="offen";
  return <div data-pro-verbund>
    <span className="ui-heading-help"><h4>Zusammenarbeit mit Pro-Apps</h4><InfoPopover label="Zusammenarbeit mit Pro-Apps erklären" text="Eine ausgewählte Unterlage kannst du in der Dokumentenbibliothek an Workflow PDF Pro, Private Brain Pro oder BookLedgerPro geben. Jede App bleibt einzeln nutzbar. Weitergegeben bedeutet noch nicht im Ziel aufgenommen. Gemeinsame Originale werden nicht gelöscht."/></span>
    {(merker.gemeinsam||merker.hier.length>0)&&<p className="ui-heading-help" data-uebergabe-ort><span>Übergaben gehen in {merker.gemeinsam&&stand.uebergabeOrt?(stand.uebergabeOrt.ort?<Ort ort={stand.uebergabeOrt.ort}/>:"den gemeinsamen Tresor"):"den Tresor deiner Akte"}.</span>
      <button type="button" className="text-button" data-uebergabe-ort-neu onClick={()=>{localStorage.removeItem(UEBERGABE_MERKER);setMeldung("Bei der nächsten Übergabe fragt die Akte wieder, wohin.");}}>Neu wählen</button></p>}
    <button type="button" className="button secondary" disabled={!offen||busy} onClick={()=>void tun(async()=>{setEingang(await proEingangLesen());})}>Pro-Eingang prüfen</button>
    {eingang && eingang.vaultId===stand.id && <div>{!eingang.items.length&&<p>Keine offenen Pro-Übergaben.</p>}{eingang.items.map(e=><div key={e.entryId} className="card">
      <p>{istProBegleitdatei(e.vertrag)?"Vorsortierung zu einer Mail (kein Dokument)":e.vertrag?.name||"Übergabe prüfen"} · {({...PRO_ZIELE,"datei-organizer":"Datei-Organizer Pro"} as Record<string,string>)[e.vertrag?.quelle||""]||"Herkunft noch ungeprüft"}</p>
      {e.fehler?<p role="alert">{proVerbundFehler(e.fehler)} Quelle bleibt unverändert.</p>:<button type="button" className="button secondary" disabled={!offen||busy} data-pro-begleit={istProBegleitdatei(e.vertrag)||undefined} onClick={()=>void tun(async()=>{
        const r=await proEingangAufnehmen(eingang.vaultId,e.entryId);
        window.dispatchEvent(new Event("familienakte:pro-eingang"));
        setEingang(await proEingangLesen());setMeldung("begleit" in r?(r.meldung||PRO_BEGLEIT_MELDUNG[r.stand]):"Dauerhaft im Eingang aufgenommen. Bitte im Eingang die Zuordnung prüfen.");
      })}>{istProBegleitdatei(e.vertrag)?"Als Vorschlag übernehmen":"In Familienakte-Eingang aufnehmen"}</button>}
    </div>)}</div>}
    {ausgaenge.length>0&&<div><h4>Gemerkter Ausgang</h4>{ausgaenge.map(a=><div key={a.id}>
      <p>{a.vertrag.name} → {PRO_ZIELE[a.vertrag.ziel as keyof typeof PRO_ZIELE]||a.vertrag.ziel}: {a.stand==="im-eingang"?"vom Ziel im Eingang bestätigt":a.stand==="weitergegeben"?"weitergegeben – Zielbestätigung offen":"noch offen – Unterlage erneut weitergeben"}</p>
      <span className="button-row">{a.entryId&&<button type="button" className="button secondary compact-button" disabled={!offen||busy} onClick={()=>void tun(async()=>{await proAusgangPruefen(a);setAusgaenge(await lesen());})}>Zielbestätigung prüfen</button>}
      <button type="button" className="button secondary compact-button" disabled={busy} data-ausgang-vergessen={a.id} title="Nur den Merker auf diesem Gerät entfernen; im Tresor und in der Ziel-App ändert sich nichts" onClick={()=>void tun(async()=>{await proAusgangVergessen(a.id);setAusgaenge(await lesen());setMeldung("Aus der Liste genommen. Im Tresor und in der Ziel-App ändert sich nichts.");})}>Aus der Liste nehmen</button></span>
      {a.entryId&&!offen&&<p className="fine-print" data-ausgang-gesperrt>„Zielbestätigung prüfen“ geht erst, wenn der Pro-Tresor entsperrt ist.</p>}
    </div>)}</div>}
    <TresorBefundZeile/>
    <TresorBefundSuche stand={stand} dateiLesen={dateiLesen}/>
    {meldung&&<p role="status">{meldung}</p>}
  </div>;
}
