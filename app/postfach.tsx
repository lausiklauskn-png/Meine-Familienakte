/** E-Mail in der Akte (Klaus 30.11.2026): das Postfach von Private Brain Pro – Konten, Ordner, Liste, Lesen, Schreiben mit KI,
 *  Anhänge – unverändert aus public/apps/pb-mail/ (Pin, tools/pbmail-nachziehen.mjs), immer im Vollbild über der App.
 *  Die Akte bleibt der einzige Speicher: „In die Akte“ legt Mail und Anhänge als .eml in den Eingang; gelesene Mails bleiben
 *  beim Anbieter. Nur in der Android-App (dort gibt es die Mail-Technik ProMail); Schließen, Esc und Android-Zurück schließen. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { ANNAHME_QUELLE, akteAbgelegt, akteAblegenLesen, akteHallo, annahmeSatz, herkunftNotiz, herkunftSatz, type MailHerkunft } from "../lib/akte-annahme";
import type { UebergabeVorschlag } from "../lib/uebergabe-vorschlaege";

// Annahme aus Private Brain Pro (Klaus 04.12.2026): die Akte meldet sich beim Rahmen (`akte-hallo` mit Name und Bereichen) und nimmt
// `akte-ablegen` an – ein Paket je Mail, jeder Anhang wird ein eigener Eingang mit Vorschlag und Herkunft; Antwort `akte-abgelegt`.
let annahmeBereiche: string[] = [];
/** Die Bereiche der Akte für `akte-hallo` (setzt die Hauptseite, sobald sie sie kennt). */
export function annahmeBereicheSetzen(liste: readonly string[]) { annahmeBereiche = [...liste]; if (postfachOffen()) offenerRahmen!.contentWindow!.postMessage(akteHallo(annahmeBereiche), location.origin); }
export const MAIL_OEFFNEN = "familienakte:mail-oeffnen";
/** Rückweg „Mail öffnen ›“: öffnet das Postfach an genau dieser Mail (die Hauptseite hört auf das Ereignis). */
export function mailOeffnen(mail: MailHerkunft) { window.dispatchEvent(new CustomEvent(MAIL_OEFFNEN, { detail: mail })); }
export type AnnahmeZusatz = Map<File, { vorschlag: UebergabeVorschlag; hinweis: string }>;

export const POSTFACH_ADRESSE = "apps/pb-mail/index.html";
export const postfachDa = () => Boolean((window as unknown as { Capacitor?: { Plugins?: { ProMail?: unknown } } }).Capacitor?.Plugins?.ProMail);
export type PostfachEntwurf = { an: string; betreff: string; text: string; anlage?: { name: string; typ: string; bytes: Uint8Array } };

// Das geöffnete Postfach, für „Direkt mit Claude“ (Werkzeugliste, 01.12.2026): Haken an Mails der gezeigten Liste setzen und die Liste
// neu laden. Beides bedient nur, was die Person selbst antippen könnte; gelöscht, verschoben oder gesendet wird darüber nichts.
let offenerRahmen: HTMLIFrameElement | null = null;
export const postfachOffen = () => Boolean(offenerRahmen?.isConnected && offenerRahmen.contentWindow);
export function postfachNeuLaden() { if (postfachOffen()) offenerRahmen!.contentWindow!.postMessage({ typ: "fa-pbmail-neu" }, location.origin); }
/** Setzt (oder nimmt) die Haken an diesen Mails. Antwort: wie viele wirklich einen Haken bekamen und wie viele nicht in der Liste standen. */
export function postfachMarkieren(mails: Array<{ konto: string; uid: number; betreff: string }>, an = true): Promise<{ gesetzt: number; fehlt: number }> {
  return new Promise((fertig, fehler) => {
    const fenster = postfachOffen() ? offenerRahmen!.contentWindow! : null;
    if (!fenster) { fehler(new Error("Das Postfach ist nicht geöffnet.")); return; }
    const id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const zeit = window.setTimeout(() => { window.removeEventListener("message", an2); fehler(new Error("Das Postfach hat nicht geantwortet.")); }, 5000);
    const an2 = (e: MessageEvent) => {
      const d = (e.data || {}) as { typ?: string; id?: string; gesetzt?: number; fehlt?: number };
      if (e.origin !== location.origin || e.source !== fenster || d.typ !== "fa-pbmail-markiert" || d.id !== id) return;
      window.clearTimeout(zeit); window.removeEventListener("message", an2);
      fertig({ gesetzt: Number(d.gesetzt) || 0, fehlt: Number(d.fehlt) || 0 });
    };
    window.addEventListener("message", an2);
    fenster.postMessage({ typ: "fa-pbmail-markieren", id, mails, an }, location.origin);
  });
}

/** `entwurf`: das Postfach öffnet gleich sein Schreibfenster mit An, Betreff und Text (bestätigter Vorschlag aus „Direkt mit
 *  Claude“). Die Brücke trägt nur ein; gesendet wird dort mit eigenem Tipp. */
export function PostfachRahmen({ onDateien, onClose, entwurf, oeffne }: { onDateien: (files: File[]) => Promise<boolean>; onClose: () => void; entwurf?: PostfachEntwurf; /** Rückweg: diese Mail gleich zeigen */ oeffne?: MailHerkunft | null }) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const [src] = useState(() => new URL(POSTFACH_ADRESSE, document.baseURI).href);
  const ablegen = useRef(onDateien); ablegen.current = onDateien;
  const [entwurfStand, setEntwurfStand] = useState<"" | "offen" | "ohne-anlage" | "fehler" | "laedt" | "kein-konto">("");
  const entwurfSenden = () => { if (entwurf) rahmen.current?.contentWindow?.postMessage({ typ: "fa-pbmail-entwurf", an: entwurf.an, betreff: entwurf.betreff, text: entwurf.text, ...(entwurf.anlage ? { anlage: entwurf.anlage } : {}) }, location.origin); };
  useEffect(() => { offenerRahmen = rahmen.current; return () => { offenerRahmen = null; }; }, []);
  const [annahme, setAnnahme] = useState("");
  const hallo = () => { const w = rahmen.current?.contentWindow; if (!w) return; w.postMessage(akteHallo(annahmeBereiche), location.origin); if (oeffne) w.postMessage({ typ: "akte-mail-oeffnen", konto: oeffne.konto || "", ordner: oeffne.ordner || "", messageId: oeffne.messageId || "", betreff: oeffne.betreff || "" }, location.origin); };
  useEffect(() => {
    knopf.current?.focus();
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const zurueck = (e: Event) => { e.preventDefault(); onClose(); };
    const an = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== rahmen.current?.contentWindow) return;
      const d = (e.data || {}) as { typ?: string; id?: string; name?: string; bytes?: Uint8Array; ok?: boolean; hinweis?: string };
      if (d.typ === "akte-bereit") { hallo(); return; }
      if (d.typ === "akte-ablegen") {
        const fenster = rahmen.current?.contentWindow;
        const kennung = typeof d.id === "string" ? d.id : "";
        let paket;
        try { paket = akteAblegenLesen(e.data); }
        catch (fehler) { const text = fehler instanceof Error ? fehler.message : "Die Übergabe war nicht lesbar."; setAnnahme(text); fenster?.postMessage(akteAbgelegt(kennung, false, text), location.origin); return; }
        const zusatz: AnnahmeZusatz = new Map(); const files: File[] = [];
        for (const t of paket.teile) {
          const file = new File([new Uint8Array(t.bytes)], t.name, { type: t.typ, ...(t.datum ? { lastModified: Date.parse(t.datum) } : {}) });
          const hinweis = [herkunftNotiz(paket.mail), t.titel ? `Titel: ${t.titel}` : "", t.absender ? `Absender: ${t.absender}` : "", t.datum ? `Datum: ${t.datum.slice(0, 10)}` : ""].filter(Boolean).join(" · ");
          zusatz.set(file, { vorschlag: { quelle: ANNAHME_QUELLE, name: t.name, ...(t.bereich ? { lebensbereich: t.bereich } : {}), ...(hinweis ? { hinweis } : {}), ...(paket.mail ? { mail: paket.mail } : {}) },
            hinweis: `Aus Private Brain Pro${paket.mail ? ` (${herkunftSatz(paket.mail)})` : ""}. Der Vorschlag gilt erst nach deiner Prüfung.` });
          files.push(file);
        }
        const fertig = (ok: boolean) => {
          const text = ok ? annahmeSatz(files.length, paket.ausgelassen.length, paket.mail) : "Die Familienakte konnte die Übergabe nicht annehmen. In Private Brain bleibt alles, wie es ist.";
          setAnnahme(text);
          fenster?.postMessage(akteAbgelegt(paket.id, ok, text, [...paket.teile.map((t) => ({ name: t.name, ok, ...(t.bereich ? { bereich: t.bereich } : {}), stand: ok ? "eingang" as const : "nicht-angenommen" as const })), ...paket.ausgelassen.map((a) => ({ name: a.name, ok: false, stand: "nicht-angenommen" as const, grund: a.grund }))]), location.origin);
        };
        window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files, zusatz, bleiben: true, bestaetigen: fertig } }));
        return;
      }
      if (d.typ === "fa-pbmail-entwurf-offen") { setEntwurfStand(d.ok === false ? (d.hinweis === "kein-konto" ? "kein-konto" : "fehler") : d.hinweis === "ohne-anlage" ? "ohne-anlage" : d.hinweis === "laedt" ? "laedt" : "offen"); return; }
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
      {entwurf && entwurfStand === "laedt" && <span className="fine-print" role="status" data-postfach-entwurf="laedt">Postfach lädt …</span>}
      {entwurf && entwurfStand === "kein-konto" && <span className="fine-print" role="status" data-postfach-entwurf="kein-konto">Noch kein Postfach eingerichtet – bitte erst ein Konto verbinden.</span>}
      {entwurf && entwurfStand === "fehler" && <span className="fine-print" role="status" data-postfach-entwurf="fehler">Das Schreibfenster ließ sich nicht öffnen – bitte im Postfach „Verfassen“ tippen{entwurf.text ? "; der Entwurf steht weiter an der Karte bei Claude" : ""}.</span>}
      {entwurf && entwurfStand === "ohne-anlage" && <span className="fine-print" role="status" data-postfach-entwurf="ohne-anlage">Entwurf eingetragen, die Anlage ließ sich nicht anhängen. Bitte dort selbst anhängen.</span>}
      {entwurf && entwurfStand === "offen" && <span className="fine-print" role="status" data-postfach-entwurf="offen">Entwurf eingetragen. Gesendet wird erst mit deinem Tipp.</span>}
      {annahme && <span className="fine-print" role="status" data-postfach-annahme>{annahme}</span>}
      <button ref={knopf} type="button" className="button secondary" data-postfach-schliessen onClick={onClose} aria-label="E-Mail schließen"><X size={16}/> Schließen</button>
    </div>
    <iframe ref={rahmen} title="E-Mail" src={src} data-postfach-frame onLoad={() => { entwurfSenden(); hallo(); }}/>
  </div>, document.body);
}
