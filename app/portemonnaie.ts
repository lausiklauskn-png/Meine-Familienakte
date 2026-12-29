// Portemonnaie in der Familienakte (2.28.149, Klaus 29.12.2026): dieselbe Oberfläche und derselbe Rechenkern wie in der Privaten Akte, mit Pin (portemonnaie/), im Aussehen dieser App
// (portemonnaie/thema.css). Es lebt in einem eigenen Schattenbaum: die Klassen der Quelle (.knopf, .karte, .zeile …) und die Regeln dieser App kommen sich nicht ins Gehege.
// Ein Exemplar je Seite. Es wird erst gebaut, wenn man das Portemonnaie öffnet oder wenn in der Akte schon ein Haushaltsbuch liegt (dann zählt es neue Bons auch bei geschlossenem Fenster).
import { portemonnaieBauen } from "../portemonnaie/oberflaeche.js";
import { nurMitInternet, registerErneut, sperre, tresorSetzen } from "../portemonnaie/anschluss.ts";
import { haushaltBauen } from "../portemonnaie/src/haushalt.ts";
import { abgleichBauen } from "../portemonnaie/src/abgleich.ts";
import { bank, geld } from "../portemonnaie/src/bank.ts";
import { istPdf, pdfZeilen, qrCodes, seitenWorte, textLesen } from "../portemonnaie/src/text-lesen.ts";
import quellCss from "../portemonnaie/haushalt.css?inline";
import themaCss from "../portemonnaie/thema.css?inline";
import type { LocalDocument } from "./local-vault";

export type PortemonnaieHuelle = {
  handle: FileSystemDirectoryHandle | null; demo: boolean;
  /** Unterlagen der Akte; null, solange sie noch lädt */ dokumente: LocalDocument[] | null;
  /** Akte neu lesen (ein Bon oder Kontoauszug ist dazugekommen) */ neuLaden: () => Promise<unknown>;
  oeffnen: (id: string) => void; melden: (text: string) => void; ausgeben: (datei: File) => Promise<unknown>; schliessen: () => void;
};
/** Linien wie die übrigen Zeichen der App (lucide, 24er Raster) */
const LINIEN: Record<string, string> = {
  plus: '<path d="M5 12h14M12 5v14"/>', zu: '<path d="M18 6 6 18M6 6l12 12"/>', stift: '<path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2 2 22l5.8-1.8Z"/><path d="m15 5 4 4"/>',
  kamera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z"/><circle cx="12" cy="13" r="3"/>',
  hinaus: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>', runter: '<path d="M12 15V3M7 10l5 5 5-5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
};
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const ic = (n: string) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${LINIEN[n] || ""}</svg>`;

function bauen(erst: PortemonnaieHuelle) {
  let h = erst, uhr = 0;
  const wirt = document.createElement("div"), baum = wirt.attachShadow({ mode: "open" }); wirt.className = "pm-wirt";
  baum.innerHTML = `<style>${quellCss}\n${themaCss}</style><div class="fenster ast" role="dialog" aria-label="Portemonnaie" data-portemonnaie><div class="fkopf"><h2>Portemonnaie</h2><button class="rund" data-ort="geld" data-pm-zu aria-label="Portemonnaie schließen" title="Schließen">${ic("zu")}</button></div><div id="astinhalt"><div id="fensterort"></div></div></div>
    <input type="file" id="pm-bon" accept="image/*,application/pdf" capture="environment" hidden><input type="file" id="pm-bon-datei" accept="image/*,application/pdf,text/plain" multiple hidden><input type="file" id="pm-auszug" hidden><p id="toast" role="status"></p>`;
  const $ = (id: string) => baum.getElementById(id), s: { offen: string | null } = { offen: null };
  const toast = (t: string) => { if (!s.offen) { h.melden(t); return; } const e = $("toast")!; e.textContent = t; window.clearTimeout(uhr); uhr = window.setTimeout(() => { e.textContent = ""; }, 5200); };
  /** Für die Quelle ist `document` nur dieser Schattenbaum; allein „sichtbar oder nicht“ kommt von der ganzen Seite. */
  const dokument = { get hidden() { return document.hidden; }, get activeElement() { return baum.activeElement; }, createElement: (n: string) => document.createElement(n), querySelector: (q: string) => baum.querySelector(q), querySelectorAll: (q: string) => baum.querySelectorAll(q),
    addEventListener: (art: string, tun: EventListener, wie?: boolean) => (art === "visibilitychange" ? document : baum).addEventListener(art, tun, wie) };
  const haushalt = haushaltBauen({ sperre, registerErneut, konten: () => bank.konten(), textLesen, pdfZeilen: (f: File) => istPdf(f) ? pdfZeilen(f) : Promise.resolve(""), seitenWorte, qrCodes });
  const abgleich = nurMitInternet(abgleichBauen(haushalt)), teile = { geld, bank, haushalt, get abgleich() { return h.demo ? null : abgleich; } }; // die Demo gleicht nie ab
  const pm = portemonnaieBauen({ document: dokument, window, $, T: () => teile, s, echt: { get liste() { return h.dokumente; }, pmZahl: 0 }, esc, ic, toast, confirm: (t: string) => window.confirm(t), addEventListener: window.addEventListener.bind(window), setInterval: window.setInterval.bind(window),
    geben: (blob: Blob, name: string) => h.ausgeben(new File([blob], name, { type: blob.type })), echtLaden: () => h.neuLaden(), fEcht: (id: string) => h.oeffnen(id),
    zeichnen: (merken: (o: Element) => unknown, setzen: (o: Element, m: unknown) => void, ansicht: () => string) => { if (!s.offen) return; const ort = $("fensterort")!, m = merken(ort); ort.innerHTML = ansicht(); setzen(ort, m); } });
  baum.addEventListener("click", (ev) => { const z = ev.target as Element; if (z.closest("[data-pm-zu]")) { h.schliessen(); return; } const e = z.closest<HTMLElement>("[data-a]"); if (e) (pm.A as Record<string, ((e: HTMLElement, ev: Event) => void) | undefined>)[e.dataset.a!]?.(e, ev); });
  baum.addEventListener("submit", (ev) => ev.preventDefault());
  window.addEventListener("pb:network", () => pm.hbGleichen());
  return {
    wirt,
    huelle(neu: PortemonnaieHuelle) { h = neu; tresorSetzen(neu.handle); },
    auf() { s.offen = "geld"; pm.oeffnen(); $("astinhalt")!.parentElement!.scrollTop = 0; },
    zu() { s.offen = null; $("toast")!.textContent = ""; $("fensterort")!.innerHTML = ""; },
    /** Neue Unterlagen durchsehen: Bons zählen, auch wenn das Fenster zu ist */
    bons: () => pm.hbBons(),
  };
}
let eins: ReturnType<typeof bauen> | null = null;
export function portemonnaie(huelle: PortemonnaieHuelle) { tresorSetzen(huelle.handle); eins ||= bauen(huelle); eins.huelle(huelle); return eins; }
