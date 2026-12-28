import { ortKlar } from "../lib/datentraeger.ts";
import { stapelDatenbank } from "./stapel-ablage";
import { proUebergabeAnnehmen, proUebergabeBauen, type ProApp, type ProQuittung, type ProUebergabe } from "./pro-uebergabe";
import { proTresor, proTresorCode, proTresorMeldung, proTresorUebergaben, tresorOffen } from "./pro-tresor";
import { merkerLesen } from "../lib/gemeinsamer-tresor";
import { istProBegleitdatei, type BegleitStand } from "../lib/pro-begleitdatei";
import { proBegleitAbgleichen, proBegleitAnnehmen, proBegleitStand } from "./pro-begleit";
import { proUebergabePruefen } from "./pro-uebergabe";
import { ohneReste } from "./pdf-rein";
/** Datei-Organizer Pro sendet nur, er empfängt nichts aus der Familienakte. */
const ORGANIZER_APP = "datei-organizer";
export type ProZiel = Exclude<ProApp, "familienakte" | "datei-organizer">;
export const PRO_ZIELE: Record<ProZiel,string> = { "workflow-pdf-pro": "Workflow PDF Pro", "private-brain": "Private Brain Pro", bookledgerpro: "BookLedgerPro", "private-akte": "Private Akte" };
export function proVerbundFehler(error: unknown): string {
  const wert = typeof error === "string" ? error : error && typeof error === "object" ? String((error as { code?: string; message?: string }).code || (error as { message?: string }).message || "") : "";
  if (/FACH_SCHLUESSEL/.test(wert)) return proTresorMeldung(proTresorCode(error));
  if (/BESCHAEDIGT/.test(wert)) return "Die Liste in diesem Fach des Tresors ist nicht lesbar. Die Briefe wurden nicht verändert und nicht gelöscht. Bitte im Tresor nichts löschen.";
  if (/ZU_GROSS/.test(wert)) return "Die Übergabe überschreitet 20 MiB. Bitte eine kleinere Datei auswählen.";
  if (/PRUEFSUMME|KONFLIKT/.test(wert)) return "Inhalt und Übergabekennung stimmen nicht überein. Bitte die Quelldatei prüfen und eine geänderte Fassung neu weitergeben.";
  if (/VERTRAG|KENNUNG|ZIEL_UNBEKANNT/.test(wert)) return "Diese Datei enthält noch keinen passenden Pro-Übergabevertrag. Bitte in der Quell-App die aktuelle Weitergabe verwenden.";
  if (/GESPERRT|FREMD|NICHT_ERREICHBAR|FEHLT|BERECHTIGUNG/.test(wert)) return "Bitte den zugehörigen Pro-Tresor entsperren sowie Speicher und Ordnerfreigabe prüfen. Die Übergabe bleibt wiederholbar.";
  return wert && !/^(?:FA_|TRESOR_)/.test(wert) ? wert : "Die Übergabe ist noch nicht bestätigt. Bitte Speicher und Ordnerfreigabe prüfen und erneut versuchen. Die Quelle bleibt erhalten.";
}
export type ProAusgang = { id: string; typ: "ausgang"; vaultId: string; vertrag: ProUebergabe; entryId?: string; stand: "offen" | "weitergegeben" | "im-eingang" };
async function ausgangAendern(key: string, update: (alt?: ProAusgang) => ProAusgang): Promise<ProAusgang> {
  const db=await stapelDatenbank();
  try { return await new Promise((resolve,reject) => {
    const t=db.transaction("uebergaben","readwrite"), fach=t.objectStore("uebergaben"), r=fach.get(key);
    let result: ProAusgang; let fehler: unknown;
    t.oncomplete=()=>resolve(result);t.onabort=()=>reject(fehler||t.error||new Error("Ausgang nicht gespeichert."));
    r.onsuccess=()=>{try{result=update(r.result);fach.put(result);}catch(e){fehler=e;t.abort();}};
  }); } finally {db.close();}
}
async function offen() {
  const stand=await proTresor.zustand();
  if(stand.status!=="offen" || !stand.id || !stand.uebergaben) throw new Error("Bitte den gemeinsamen Pro-Tresor in der aktuellen Android-/Windows-App verbinden und entsperren.");
  return stand.id;
}
export const UEBERGABE_MERKER = "familienakte-uebergabe-ort-v1";
/** 2.28.144: Tresor, in den eine Übergabe an diese App geht – nach der gemerkten Antwort (gefragt wird vorher in app/uebergabe-ort.ts). */
export async function uebergabeTresor(ziel: ProZiel): Promise<{ id: string; ort?: string }> {
  const stand=await proTresor.zustand(), m=merkerLesen(localStorage.getItem(UEBERGABE_MERKER),stand.id||"");
  if(stand.id && m.gemeinsam && !m.hier.includes(ziel) && stand.uebergabeOrt) {
    if(stand.uebergabeOrt.status!=="offen") throw new Error(`Der gemeinsame Tresor „${ortKlar(stand.uebergabeOrt.ort)}“ ist ${stand.uebergabeOrt.status==="gesperrt"?"noch gesperrt":"gerade nicht erreichbar"}. Es wurde nichts übergeben.`);
    return {id:stand.uebergabeOrt.id,ort:stand.uebergabeOrt.ort};
  }
  return {id:await offen(),ort:stand.ort};
}
export async function proDateiWeitergeben(roh: File,dokumentId: string,ziel: ProZiel,bezug?: string): Promise<ProAusgang> {
  const {id:vaultId}=await uebergabeTresor(ziel), file=await ohneReste(roh);
  const pdf=file.type==="application/pdf"||/\.pdf$/i.test(file.name),bild=file.type.startsWith("image/")||/\.(jpe?g|png|webp|gif|heic|heif|tiff?)$/i.test(file.name),mail=file.type==="message/rfc822"||/\.eml$/i.test(file.name);
  if(ziel==="workflow-pdf-pro"&&!pdf&&!bild)throw new Error("Workflow PDF Pro nimmt über diesen Weg PDF und Bilder an.");
  // Steuermappe (Bausitzung D, 08.12.2026): zur Mappe gehören die Tabelle und die Daten (steuermappe-<jahr>.json), nur mit passendem Bezug.
  const steuermappe=!!bezug&&/^steuermappe-\d{4}$/.test(bezug)&&(file.name===`${bezug}.json`||file.name===`Steuermappe_${bezug.slice(-4)}.csv`);
  if(ziel==="bookledgerpro"&&(!file.size||(!pdf&&!bild&&!mail&&!steuermappe)))throw new Error("BookLedgerPro nimmt über diesen Weg nicht leere PDF, Bilder und E-Mails (.eml) an.");
  // 2.28.125 (3): die Private Akte nimmt jede nicht leere Datei bis 20 MiB (Organizer-Ziel; Index als organizer-index.json)
  if(ziel==="private-akte"&&!file.size)throw new Error("Eine leere Datei geht nicht an die Private Akte.");
  const m=await proUebergabeBauen(file,"familienakte",ziel,dokumentId);
  if(bezug)m.bezug=bezug;
  const key="ausgang:"+JSON.stringify([vaultId,dokumentId,ziel,m.name,m.mime,m.sha256,m.bezug||""]);
  // Kennung vor der nativen Ablage sichern. Ein Prozessabbruch darf sie nicht wechseln.
  const auftrag=await ausgangAendern(key,alt=>alt||{id:key,typ:"ausgang",vaultId,vertrag:m,stand:"offen"});
  const receipt=await proTresorUebergaben.senden(vaultId,auftrag.vertrag,file);
  return ausgangAendern(key,alt=>{
    if(!alt || alt.vertrag.id!==auftrag.vertrag.id) throw new Error("Der gemerkte Ausgang hat sich geändert.");
    return {...alt,entryId:receipt.entryId,stand:alt.stand==="im-eingang"?"im-eingang":"weitergegeben"};
  });
}
export async function proAusgaengeLesen(vaultId: string): Promise<ProAusgang[]> {
  const db=await stapelDatenbank();
  try {return await new Promise((resolve,reject)=>{const t=db.transaction("uebergaben"),r=t.objectStore("uebergaben").getAll();t.oncomplete=()=>resolve(r.result.filter((x): x is ProAusgang=>x.typ==="ausgang"&&x.vaultId===vaultId));t.onabort=()=>reject(t.error);});}
  finally {db.close();}
}
/** 2.28.144: die Übergabe an eine andere Pro-App, in der diese Datei steckt (Name, dann Größe). Mehrere gleichnamige mit verschiedenem Inhalt = keine – nichts raten. */
export function ausgangZurDatei(ausgaenge: readonly ProAusgang[], datei: { name: string; size: number }): ProAusgang | null {
  const name=datei.name.toLocaleLowerCase("de"), da=ausgaenge.filter(a=>!!a.entryId&&a.vertrag.name.toLocaleLowerCase("de")===name);
  const genau=da.filter(a=>a.vertrag.groesse===datei.size), wahl=genau.length?genau:da;
  return wahl.length&&new Set(wahl.map(a=>a.vertrag.sha256)).size===1?wahl[0]:null;
}
/** Alle offenen Tresore dieser Akte (Arbeitsplatz und Übergabe-Ort) mit ihren Ausgängen. */
export async function gesendeteUebergaben(): Promise<ProAusgang[]> {
  if(!proTresorUebergaben.gesendetLesbar())return [];
  const s=await proTresor.zustand().catch(()=>null); if(!s)return [];
  const ids=[s.status==="offen"?s.id:"",s.uebergabeOrt?.status==="offen"?s.uebergabeOrt.id:""].filter((x): x is string=>!!x);
  return (await Promise.all(ids.map(id=>proAusgaengeLesen(id)))).flat();
}
export async function proAusgangPruefen(auftrag: ProAusgang): Promise<ProAusgang> {
  if(!tresorOffen(await proTresor.zustand(),auftrag.vaultId) || !auftrag.entryId) throw new Error("Bitte den zu dieser Übergabe gehörenden Tresor öffnen und die Datei erneut weitergeben.");
  const {bestaetigt}=await proTresorUebergaben.stand(auftrag.vaultId,auftrag.vertrag.ziel,auftrag.entryId);
  if(!bestaetigt) return auftrag;
  return ausgangAendern(auftrag.id,alt=>{if(!alt || alt.entryId!==auftrag.entryId)throw new Error("Ausgang verändert.");return {...alt,stand:"im-eingang"};});
}
/** 2.28.145: derselbe Brief noch einmal, mit derselben Übergabekennung. Liegt seine Datei ohne Eintrag im Fach, trägt der Tresor sie wieder ein
 *  (gleiche Kennung) – der Empfänger übernimmt nichts doppelt. Nur, wenn die Unterlage noch genau dieselbe ist. */
export async function proAusgangNochmal(auftrag: ProAusgang,roh: File): Promise<ProAusgang> {
  const v=auftrag.vertrag, file=await ohneReste(new File([roh],v.name,{type:v.mime,lastModified:roh.lastModified}));
  const summe=[...new Uint8Array(await crypto.subtle.digest("SHA-256",await file.arrayBuffer()))].map(b=>b.toString(16).padStart(2,"0")).join("");
  if(file.size!==v.groesse||summe!==v.sha256)throw new Error("Die Unterlage wurde seitdem geändert. Bitte sie neu weitergeben; die Datei im Tresor bleibt, wie sie ist.");
  const receipt=await proTresorUebergaben.senden(auftrag.vaultId,v,file);
  return ausgangAendern(auftrag.id,alt=>{if(!alt||alt.vertrag.id!==v.id)throw new Error("Der gemerkte Ausgang hat sich geändert.");return {...alt,entryId:receipt.entryId,stand:alt.stand==="im-eingang"?"im-eingang":"weitergegeben"};});
}
/** Brief 2026-12-08 Punkt 12: einen gemerkten Ausgang aus der Liste nehmen (nur der Merker auf diesem Gerät; im Tresor ändert sich nichts). */
export async function proAusgangVergessen(id: string): Promise<void> {
  const db=await stapelDatenbank();
  try {await new Promise<void>((resolve,reject)=>{const t=db.transaction("uebergaben","readwrite");t.objectStore("uebergaben").delete(id);t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error);});}
  finally {db.close();}
}
export async function proEingangLesen() {
  const vaultId=await offen();return {vaultId,...await proTresorUebergaben.eingang(vaultId)};
}
/** Ergebnis einer Vorsortierung aus Private Brain Pro: kein Dokument, nur ein Vorschlag an der passenden Mail. */
export type ProBegleitErgebnis = { begleit: true; stand: BegleitStand; grund: string; meldung?: string };
export const PRO_BEGLEIT_MELDUNG: Record<BegleitStand,string> = {
  zugeordnet: "Die Vorsortierung aus Private Brain Pro steht als Vorschlag an der Mail. Sie gilt erst nach deiner Prüfung.",
  wartet: "Die Vorsortierung aus Private Brain Pro ist gemerkt. Sie erscheint als Vorschlag, sobald die Mail dazu im Eingang ist.",
  "zu-spaet": "Die Mail war schon geprüft oder abgelegt. Die Vorsortierung wurde nicht mehr verwendet; an der Mail ändert sich nichts.",
  unbrauchbar: "Eine Vorsortierung aus Private Brain Pro war nicht lesbar und wurde nicht verwendet. Die Mail selbst ist davon nicht betroffen.",
  verfallen: "Zu einer Vorsortierung aus Private Brain Pro kam keine passende Mail. Sie wurde nicht verwendet.",
};
export async function proEingangAufnehmen(vaultId: string,entryId: string): Promise<ProQuittung|ProBegleitErgebnis> {
  if(await offen()!==vaultId) throw new Error("Die Übergabe gehört zu einem anderen Tresor.");
  const {vertrag,file}=await proTresorUebergaben.lesen(vaultId,entryId);
  if(istProBegleitdatei(vertrag)) {
    // Vorsortierung: nie ein Dokument und nie ein Eingang. Erst dauerhaft merken, dann quittieren, dann zuordnen.
    const gemerkt=await proBegleitAnnehmen(vertrag,file);
    await proTresorUebergaben.quittieren(vaultId,entryId,gemerkt.sha256);
    const lauf=await proBegleitAbgleichen();
    const stand=lauf.staende[gemerkt.id]||await proBegleitStand(gemerkt.id)||{stand:"wartet" as const,grund:""};
    return {begleit:true,stand:stand.stand,grund:stand.grund};
  }
  // Sortierung aus Datei-Organizer Pro: nie ein Dokument. Erst merken, dann quittieren, dann an die Eingänge legen.
  // Erst bei einer Übergabe vom Organizer laden (hält den Verbund-Kern schlank).
  // 2.28.125 (HS5): ebenso ein Organizer-Index aus der Privaten Akte (Ziel „familienakte“) – erkannt am Inhalt, sonst normale Übergabe
  const quelle=(vertrag as {quelle?:string}).quelle;
  const organizer=quelle===ORGANIZER_APP||quelle==="private-akte"?await import("./pro-organizer"):null;
  if(organizer) {
    const {proOrganizerMerken,proOrganizerAbgleichen}=organizer;
    const text=await (await import("../lib/organizer-uebernahme")).organizerIndexText(file);
    if(text) {
      const m=await proUebergabePruefen(vertrag,file,"familienakte");
      await proOrganizerMerken(m,text);
      await proTresorUebergaben.quittieren(vaultId,entryId,m.sha256);
      const n=await proOrganizerAbgleichen();
      return {begleit:true,stand:"zugeordnet",grund:"",meldung:n?`Sortierung aus dem Datei-Organizer: ${n} ${n===1?"Eingang hat":"Eingänge haben"} jetzt einen Vorschlag; was dort bestätigt ist, wird abgelegt.`:"Sortierung aus dem Datei-Organizer gemerkt. Sie gilt, sobald die Dateien dazu im Eingang sind."};
    }
  }
  // Empfang erst nach bestätigter Datei + Datensatz + wiederholbarer Quittung.
  const quittung=await proUebergabeAnnehmen(vertrag,file);
  await proTresorUebergaben.quittieren(vaultId,entryId,quittung.sha256);
  // Eine Vorsortierung, die vor ihrer Mail kam, wird jetzt zugeordnet. Scheitert das, bleibt die Mail trotzdem aufgenommen.
  if(quittung.quelle==="private-brain") await proBegleitAbgleichen().catch(()=>null);
  if(organizer) await organizer.proOrganizerAbgleichen().catch(()=>0);
  return quittung;
}
