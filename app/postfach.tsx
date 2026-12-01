/** E-Mail in der Akte (Klaus 30.11.2026): das Postfach von Private Brain Pro – Konten, Ordner, Liste, Lesen, Schreiben mit KI,
 *  Anhänge – unverändert aus public/apps/pb-mail/ (Pin, tools/pbmail-nachziehen.mjs), immer im Vollbild über der App.
 *  Die Akte bleibt der einzige Speicher: „In die Akte“ legt Mail und Anhänge als .eml in die Eingangszentrale; gelesene Mails bleiben
 *  beim Anbieter. Nur in der Android-App (dort gibt es die Mail-Technik ProMail); Schließen, Esc und Android-Zurück schließen. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export const POSTFACH_ADRESSE = "apps/pb-mail/index.html";
export const postfachDa = () => Boolean((window as unknown as { Capacitor?: { Plugins?: { ProMail?: unknown } } }).Capacitor?.Plugins?.ProMail);

/** `entwurf`: das Postfach öffnet gleich sein Schreibfenster mit An, Betreff und Text (bestätigter Vorschlag aus „Direkt mit
 *  Claude“). Die Brücke trägt nur ein; gesendet wird dort mit eigenem Tipp. */
export function PostfachRahmen({ onDateien, onClose, entwurf }: { onDateien: (files: File[]) => Promise<boolean>; onClose: () => void; entwurf?: { an: string; betreff: string; text: string } }) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const [src] = useState(() => new URL(POSTFACH_ADRESSE, document.baseURI).href);
  const ablegen = useRef(onDateien); ablegen.current = onDateien;
  const [entwurfStand, setEntwurfStand] = useState<"" | "offen" | "fehler">("");
  const entwurfSenden = () => { if (entwurf) rahmen.current?.contentWindow?.postMessage({ typ: "fa-pbmail-entwurf", an: entwurf.an, betreff: entwurf.betreff, text: entwurf.text }, location.origin); };
  useEffect(() => {
    knopf.current?.focus();
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const zurueck = (e: Event) => { e.preventDefault(); onClose(); };
    const an = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== rahmen.current?.contentWindow) return;
      const d = (e.data || {}) as { typ?: string; id?: string; name?: string; bytes?: Uint8Array; ok?: boolean };
      if (d.typ === "fa-pbmail-entwurf-offen") { setEntwurfStand(d.ok === false ? "fehler" : "offen"); return; }
      if (d.typ !== "fa-pbmail-eingang" || typeof d.id !== "string" || !(d.bytes instanceof Uint8Array) || !d.bytes.length) return;
      const name = (typeof d.name === "string" && d.name.trim() ? d.name.trim() : "E-Mail.eml").replace(/[\\/:*?"<>|]/g, "_").slice(0, 120);
      const file = new File([new Uint8Array(d.bytes)], /\.eml$/i.test(name) ? name : `${name}.eml`, { type: "message/rfc822" });
      const antwort = (ok: boolean) => rahmen.current?.contentWindow?.postMessage({ typ: "fa-pbmail-angenommen", id: d.id, ok }, location.origin);
      void ablegen.current([file]).then(antwort, () => antwort(false));
    };
    window.addEventListener("keydown", taste);
    window.addEventListener("familienakte:zurueck", zurueck);
    window.addEventListener("message", an);
    const vorher = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", taste); window.removeEventListener("familienakte:zurueck", zurueck); window.removeEventListener("message", an); document.body.style.overflow = vorher; };
  }, [onClose]);
  return createPortal(<div className="pro-verbund-rahmen postfach-rahmen" data-postfach role="dialog" aria-modal="true" aria-label="E-Mail">
    <div className="pro-verbund-kopf">
      <strong>E-Mail</strong>
      {entwurf && entwurfStand === "fehler" && <span className="fine-print" role="status" data-postfach-entwurf="fehler">Das Schreibfenster ließ sich nicht öffnen. Der Entwurf steht weiter an der Karte bei Claude.</span>}
      {entwurf && entwurfStand === "offen" && <span className="fine-print" role="status" data-postfach-entwurf="offen">Entwurf eingetragen. Gesendet wird erst mit deinem Tipp.</span>}
      <button ref={knopf} type="button" className="button secondary" data-postfach-schliessen onClick={onClose} aria-label="E-Mail schließen"><X size={16}/> Schließen</button>
    </div>
    <iframe ref={rahmen} title="E-Mail" src={src} data-postfach-frame onLoad={entwurfSenden}/>
  </div>, document.body);
}
