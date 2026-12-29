/** E-Mail in der Akte (Klaus 30.11.2026): das Postfach von Private Brain Pro – Konten, Ordner, Liste, Lesen, Schreiben mit KI,
 *  Anhänge – unverändert aus public/apps/pb-mail/ (Pin, tools/pbmail-nachziehen.mjs), immer im Vollbild über der App.
 *  Die Akte bleibt der einzige Speicher: „An Familienakte“ legt Mail und Anhänge (je Datei, akte-ablegen) in den Eingang; gelesene Mails bleiben
 *  beim Anbieter. Nur in der Android-App (dort gibt es die Mail-Technik ProMail); Schließen, Esc und Android-Zurück schließen. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft } from "lucide-react";
import { ANNAHME_QUELLE, akteAbgelegt, akteAblegenLesen, akteHallo, annahmeSatz, herkunftNotiz, herkunftSatz, rueckwegAnker, type MailHerkunft } from "../lib/akte-annahme";
import { notizAusTeilen } from "../lib/notiz-teil.ts";
import type { Pseudonymisierer } from "../lib/ki-auftrag.ts";
import { diagnoseCodes, listeMitTrenner, maskieren } from "../lib/maske.ts";
import type { UebergabeVorschlag } from "../lib/uebergabe-vorschlaege";
import { lernZaehlen } from "./lern-zaehler";

// Annahme aus Private Brain Pro (Klaus 04.12.2026): die Akte meldet sich beim Rahmen (`akte-hallo` mit Name und Bereichen) und nimmt
// `akte-ablegen` an – ein Paket je Mail, jeder Anhang wird ein eigener Eingang mit Vorschlag und Herkunft; Antwort `akte-abgelegt`.
let annahmeBereiche: string[] = [], annahmeOrte: string[] = [];
/** Die Bereiche der Akte und ihre Android-Ordnerfreigaben für `akte-hallo` (setzt die Hauptseite, sobald sie sie kennt). */
export function annahmeBereicheSetzen(liste: readonly string[], orte?: readonly string[]) { annahmeBereiche = [...liste]; if (orte) annahmeOrte = [...orte]; if (postfachOffen()) offenerRahmen!.contentWindow!.postMessage(akteHallo(annahmeBereiche, annahmeOrte), location.origin); }
// Bausitzung G (08.12.2026, Punkt 2): „Zu welchem Vorgang?“ bei der Annahme – die offenen Vorgänge und ein Vorschlag aus Absender/Betreff
// (setzt die Hauptseite). pb-mail bleibt unverändert (Pin); gefragt wird hier im Rahmen der Akte, bevor die Dateien in den Eingang gehen.
let annahmeVorgaenge: Array<{ id: string; titel: string }> = [];
let annahmeVorschlag: ((mail: { von?: string; betreff?: string }) => string | null) | null = null;
export function annahmeVorgaengeSetzen(liste: Array<{ id: string; titel: string }>, vorschlag: (mail: { von?: string; betreff?: string }) => string | null) { annahmeVorgaenge = liste; annahmeVorschlag = vorschlag; }
export const MAIL_OEFFNEN = "familienakte:mail-oeffnen";
/** Rückweg „Mail öffnen ›“: öffnet das Postfach an genau dieser Mail (die Hauptseite hört auf das Ereignis). */
export function mailOeffnen(mail: MailHerkunft) { window.dispatchEvent(new CustomEvent(MAIL_OEFFNEN, { detail: mail })); }
export type AnnahmeZusatz = Map<File, { vorschlag: UebergabeVorschlag; hinweis: string }>;

/** 2.28.147: Das Postfach trägt eine ältere Maske. Die Akte nennt ihm die Namen, die ihre eigene im selben Text findet (Brücke `fa-pbmail-bruecke.js`); null = nicht möglich, dann geht
 *  nichts hinaus. */
export function maskeNamen(text: string): string[] | null {
  const p = (window as unknown as { SbkimPseudonym?: Pseudonymisierer }).SbkimPseudonym; if (!p) return null;
  try {
    const namen = new Set([...listeMitTrenner(text), ...diagnoseCodes(text)]); // 2.28.148: dazu alle Diagnosen und Nummern aus Spalten
    if (!text.includes("⟦")) for (const [k, w] of Object.entries(maskieren(p, text, { personen: [], stellen: [] }).map)) if (/^⟦(?:NAME|PERSON|NUMMER)-/.test(k)) namen.add(w);
    return [...namen].filter((x) => x.length > 1);
  } catch { return null; }
}
if (typeof window !== "undefined") (window as unknown as { faMaskeNamen?: typeof maskeNamen }).faMaskeNamen = maskeNamen;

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
  // Rückweg „Mail öffnen ›“: dieselbe Seite mit dem Anker von Private Brain (`#pb-mail=…`), nie eine fremde Adresse.
  const [src] = useState(() => new URL(POSTFACH_ADRESSE, document.baseURI).href + (oeffne ? rueckwegAnker(oeffne) : ""));
  const ablegen = useRef(onDateien); ablegen.current = onDateien;
  const [frage, setFrage] = useState<{ weiter: (vorgangId: string) => void; anzahl: number } | null>(null);
  const [wahl, setWahl] = useState("");
  // Wird der Rahmen geschlossen, solange die Frage offen ist, gehen die Dateien ohne Vorgang in den Eingang (nichts geht verloren).
  const frageRef = useRef(frage); frageRef.current = frage;
  useEffect(() => () => { frageRef.current?.weiter(""); }, []);
  const [entwurfStand, setEntwurfStand] = useState<"" | "offen" | "ohne-anlage" | "fehler" | "laedt" | "kein-konto">("");
  const entwurfSenden = () => { if (entwurf) rahmen.current?.contentWindow?.postMessage({ typ: "fa-pbmail-entwurf", an: entwurf.an, betreff: entwurf.betreff, text: entwurf.text, ...(entwurf.anlage ? { anlage: entwurf.anlage } : {}) }, location.origin); };
  useEffect(() => { offenerRahmen = rahmen.current; return () => { offenerRahmen = null; }; }, []);
  const [annahme, setAnnahme] = useState("");
  // Rückweg „Mail öffnen ›“ (Klaus 14.12.2026: „blinkt kurz auf und schließt sich wieder“): die Brücke meldet, ob die Mail offen ist
  // („offen“), von selbst wieder zuging („zu“) oder nicht mehr im Postfach liegt („fehlt“ – den Satz mit Grund zeigt das Postfach selbst).
  const [rueckweg, setRueckweg] = useState<"" | "offen" | "zu" | "fehlt">("");
  // Geht das Fenster in den ersten Sekunden nach „Mail öffnen ›“ wieder zu, zählt der Lernbericht nur, WODURCH (Knopf, Esc, Zurück des
  // Geräts, Postfach) – kein Inhalt. So lässt sich am Gerät sehen, was es geschlossen hat.
  const geoeffnet = useRef(Date.now());
  const zu = (grund: "knopf" | "esc" | "zurueck" | "postfach") => { if (oeffne && Date.now() - geoeffnet.current < 6000) lernZaehlen("bedienung", `postfach.frueh-zu.${grund}`); onClose(); };
  const zuRef = useRef(zu); zuRef.current = zu;
  const [hinweisWeg, setHinweisWeg] = useState(false);
  useEffect(() => { setHinweisWeg(false); }, [annahme, entwurfStand, rueckweg]);
  // Hinweise zum Entwurf gehen nach kurzer Zeit von selbst (Geräte-Test 07.12.2026: „Schreibfenster ließ sich nicht öffnen“ stand dauerhaft im Kopf);
  // „Postfach lädt …“ bleibt, solange geladen wird.
  useEffect(() => { if (!entwurfStand || entwurfStand === "laedt") return; const z = window.setTimeout(() => setHinweisWeg(true), 12000); return () => window.clearTimeout(z); }, [entwurfStand]);
  const hallo = () => { rahmen.current?.contentWindow?.postMessage(akteHallo(annahmeBereiche, annahmeOrte), location.origin); };
  useEffect(() => {
    knopf.current?.focus();
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") zuRef.current("esc"); };
    const zurueck = (e: Event) => { e.preventDefault(); zuRef.current("zurueck"); };
    const an = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== rahmen.current?.contentWindow) return;
      const d = (e.data || {}) as { typ?: string; id?: string; name?: string; bytes?: Uint8Array; ok?: boolean; hinweis?: string };
      if (d.typ === "akte-bereit") { hallo(); return; }
      if (d.typ === "akte-zurueck") { zuRef.current("postfach"); return; }
      if (d.typ === "fa-pbmail-rueckweg") { const st = (e.data as { stand?: string }).stand; if (st === "offen" || st === "zu" || st === "fehlt") setRueckweg(st); return; } // „‹“ auf der Ordner-Ebene im Postfach (Private Brain Pro 1.0.74) schließt den Rahmen
      if (d.typ === "akte-ablegen") {
        const fenster = rahmen.current?.contentWindow;
        const kennung = typeof d.id === "string" ? d.id : "";
        let paket;
        try { paket = akteAblegenLesen(e.data); }
        catch (fehler) { const text = fehler instanceof Error ? fehler.message : "Die Übergabe war nicht lesbar."; setAnnahme(text); fenster?.postMessage(akteAbgelegt(kennung, false, text), location.origin); return; }
        const zusatz: AnnahmeZusatz = new Map(); const files: File[] = [];
        for (const t of paket.teile) {
          const hinweis = [herkunftNotiz(t.mail), notizAusTeilen([t.titel ? `Titel: ${t.titel}` : "", t.absender ? `Absender: ${t.absender}` : "", t.datum ? `Datum: ${t.datum.slice(0, 10)}` : "", t.notiz || ""])].filter(Boolean).join(" · ");
          zusatz.set(t.datei, { vorschlag: { quelle: ANNAHME_QUELLE, name: t.name, ...(t.bereich ? { lebensbereich: t.bereich } : {}), ...(hinweis ? { hinweis } : {}), ...(t.mail ? { mail: t.mail } : {}) },
            hinweis: `Aus Private Brain Pro${t.mail ? ` (${herkunftSatz(t.mail)})` : ""}. Der Vorschlag gilt erst nach deiner Prüfung.` });
          files.push(t.datei);
        }
        const fertig = (ok: boolean) => {
          const text = ok ? annahmeSatz(files.length, paket.ausgelassen.length, paket.mail) : "Die Familienakte konnte die Übergabe nicht annehmen. In Private Brain bleibt alles, wie es ist.";
          setAnnahme(text);
          fenster?.postMessage(akteAbgelegt(paket.id, ok, text), location.origin);
        };
        const weiter = (vorgangId: string) => {
          const v = annahmeVorgaenge.find((x) => x.id === vorgangId);
          if (v) for (const z of zusatz.values()) { z.vorschlag.vorgang = v.titel; z.vorschlag.vorgangId = v.id; }
          setFrage(null);
          window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files, zusatz, bleiben: true, bestaetigen: fertig } }));
        };
        if (!annahmeVorgaenge.length || !files.length) { weiter(""); return; }
        const m = paket.mail || paket.teile[0]?.mail || null;
        setWahl((m && annahmeVorschlag?.({ von: m.von, betreff: m.betreff })) || "");
        // Kommt eine zweite Mail, solange die Frage offen ist, gilt die Wahl für beide.
        setFrage((f) => f ? { weiter: (id) => { f.weiter(id); weiter(id); }, anzahl: f.anzahl + files.length } : { weiter, anzahl: files.length });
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
  // Nur einmal: vorher hing die Wirkung an `onClose` (bei jedem Neuzeichnen der Seite neu) und holte den Fokus jedes Mal aus dem Postfach auf „Zurück“.
  }, []);
  return createPortal(<div className="pro-verbund-rahmen postfach-rahmen" data-postfach data-postfach-mail={rueckweg || undefined} role="dialog" aria-modal="true" aria-label="E-Mail">
    {/* Klaus 07.12.2026: Mail im Vollbild – oben nur „‹ Zurück“ (zurück zur Akte mit Navi-Leiste), eine flache Zeile; Hinweise gehen per Tipp weg. */}
    <div className="pro-verbund-kopf postfach-kopf">
      <button ref={knopf} type="button" className="button secondary klein postfach-zurueck" data-postfach-schliessen onClick={() => zu("knopf")} aria-label="E-Mail schließen, zurück zur Familienakte"><ChevronLeft size={16}/> Zurück</button>
      {frage && <span className="postfach-vorgang" data-postfach-vorgang><span className="flach-e">Zu welchem Vorgang?</span>
        <select value={wahl} onChange={(e) => setWahl(e.target.value)} aria-label="Zu welchem Vorgang?" data-postfach-vorgang-wahl><option value="">Ohne Vorgang</option>{annahmeVorgaenge.map((v) => <option key={v.id} value={v.id}>{v.titel}</option>)}</select>
        <button type="button" className="button primary klein" onClick={() => frage.weiter(wahl)} data-postfach-vorgang-ok>In den Eingang ({frage.anzahl})</button></span>}
      {!hinweisWeg && !frage && <span className="postfach-hinweise" onClick={() => setHinweisWeg(true)}>
        {entwurf && entwurfStand === "laedt" && <span className="fine-print" role="status" data-postfach-entwurf="laedt">Postfach lädt …</span>}
        {entwurf && entwurfStand === "kein-konto" && <span className="fine-print" role="status" data-postfach-entwurf="kein-konto">Noch kein Postfach eingerichtet – bitte erst ein Konto verbinden.</span>}
        {entwurf && entwurfStand === "fehler" && <span className="fine-print" role="status" data-postfach-entwurf="fehler">Das Schreibfenster ließ sich nicht öffnen – bitte im Postfach „Verfassen“ tippen{entwurf.text ? "; der Entwurf steht weiter an der Karte bei Claude" : ""}.</span>}
        {entwurf && entwurfStand === "ohne-anlage" && <span className="fine-print" role="status" data-postfach-entwurf="ohne-anlage">Entwurf eingetragen, die Anlage ließ sich nicht anhängen. Bitte dort selbst anhängen.</span>}
        {entwurf && entwurfStand === "offen" && <span className="fine-print" role="status" data-postfach-entwurf="offen">Entwurf eingetragen. Gesendet wird erst mit deinem Tipp.</span>}
        {rueckweg === "zu" && <span className="fine-print" role="status" data-postfach-rueckweg="zu">Die Mail ging von selbst wieder zu, weil das Postfach noch lud. Sie steht in der Liste – bitte dort antippen.</span>}
        {annahme && <span className="fine-print" role="status" data-postfach-annahme>{annahme}</span>}
      </span>}
    </div>
    <iframe ref={rahmen} title="E-Mail" src={src} data-postfach-frame onLoad={() => { entwurfSenden(); hallo(); }}/>
  </div>, document.body);
}
