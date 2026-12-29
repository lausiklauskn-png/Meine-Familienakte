// Portemonnaie in der Familienakte (2.28.149, Klaus 29.12.2026): dieselbe Oberfläche und derselbe Rechenkern wie in der Privaten Akte, mit Pin (portemonnaie/), im Aussehen dieser App
// (portemonnaie/thema.css). Es lebt in einem eigenen Schattenbaum: die Klassen der Quelle (.knopf, .karte, .zeile …) und die Regeln dieser App kommen sich nicht ins Gehege.
// Ein Exemplar je offener Akte: wechselt sie, wird das alte stillgelegt und ein neues gebaut (portemonnaie/anschluss.ts). Gebaut wird es erst, wenn man das Portemonnaie öffnet oder wenn in der Akte schon ein Haushaltsbuch liegt (dann zählt es neue Bons auch bei geschlossenem Fenster).
import { portemonnaieBauen } from "../portemonnaie/oberflaeche.js";
import { akteWechseln, KEINE_AKTE, laufen, listeMitInternet, nurMitInternet, registerErneut, sperre } from "../portemonnaie/anschluss.ts";
import { haushaltBauen } from "../portemonnaie/src/haushalt.ts";
import { abgleichBauen } from "../portemonnaie/src/abgleich.ts";
import { einkaufslisteBauen } from "../portemonnaie/src/einkaufsliste.ts";
import { bank, geld } from "../portemonnaie/src/bank.ts";
import { istPdf, pdfZeilen, qrCodes, seitenWorte, textLesen } from "../portemonnaie/src/text-lesen.ts";
import quellCss from "../portemonnaie/haushalt.css?inline";
import themaCss from "../portemonnaie/thema.css?inline";
import { getVaultSummary, type LocalDocument } from "./local-vault";

export type PortemonnaieHuelle = {
  demo: boolean;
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

/** Die Bank-Mitteilungen gehören zu der Akte, in der sie eingeschaltet wurden: in der Demo gibt es sie nicht, eine andere Akte holt und quittiert nichts (sonst fehlte die Zahlung in der richtigen). */
const BANK_AKTE = "fa_bank_akte";
type BankPlugin = Record<"stand" | "apps" | "holen" | "ausschalten" | "einstellungen", () => Promise<Record<string, unknown>>> & Record<"einschalten" | "quittieren", (o: unknown) => Promise<unknown>>;
type MitBank = Window & { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { PaBank?: BankPlugin } } };
export function bankFuer(kennung: string, demo: boolean) {
  const c = (window as MitBank).Capacitor, P = c?.Plugins?.PaBank; if (!P || demo) return undefined;
  const fremd = () => { const w = localStorage.getItem(BANK_AKTE); return !!w && w !== kennung; };
  return { isNativePlatform: () => !!c?.isNativePlatform?.(), Plugins: { PaBank: { stand: async () => { const s = await P.stand(); return fremd() ? { ...s, paket: "", name: "" } : s; }, holen: async () => fremd() ? { meldungen: [] } : P.holen(), quittieren: async (o: unknown) => { if (!fremd()) await P.quittieren(o); },
    ausschalten: async () => fremd() ? {} : P.ausschalten(), einschalten: async (o: unknown) => { await P.einschalten(o); localStorage.setItem(BANK_AKTE, kennung); }, apps: () => P.apps(), einstellungen: () => P.einstellungen() } } };
}

function bauen(erst: PortemonnaieHuelle, kennung: string) {
  let h = erst, uhr = 0, still = false; const ende = new AbortController(), uhren: number[] = [], bank$ = bankFuer(kennung, erst.demo);
  /** Lesen kann Minuten dauern (Texterkennung). Wechselt die Akte, wartet niemand darauf. */
  const halt = new Promise<never>((_, nein) => ende.signal.addEventListener("abort", () => nein(new Error(KEINE_AKTE)))); halt.catch(() => undefined);
  const bisHalt = <A extends unknown[], R>(tun: (...a: A) => Promise<R>) => (...a: A): Promise<R> => Promise.race([tun(...a), halt]);
  /** Alles, was die Oberfläche am Rechenkern aufruft, zählt als laufend, bis es fertig ist. */
  const gezaehlt = <T extends object>(o: T): T => new Proxy(o, { get: (z, k) => { const w = Reflect.get(z, k) as unknown; return typeof w === "function" ? (...a: unknown[]) => laufen((w as (...x: unknown[]) => unknown).apply(z, a)) : w; } });
  const wirt = document.createElement("div"), baum = wirt.attachShadow({ mode: "open" }); wirt.className = "pm-wirt";
  baum.innerHTML = `<style>${quellCss}\n${themaCss}</style><div class="fenster ast" role="dialog" aria-label="Portemonnaie" tabindex="-1" data-portemonnaie><div class="fkopf"><h2>Portemonnaie</h2><button class="rund" data-ort="geld" data-pm-zu aria-label="Portemonnaie schließen" title="Schließen">${ic("zu")}</button></div><div id="astinhalt"><div id="fensterort"></div></div></div>
    <input type="file" id="pm-bon" accept="image/*,application/pdf" capture="environment" hidden><input type="file" id="pm-bon-datei" accept="image/*,application/pdf,text/plain" multiple hidden><input type="file" id="pm-auszug" hidden><p id="toast" role="status"></p>`;
  const $ = (id: string) => baum.getElementById(id), s: { offen: string | null } = { offen: null };
  const toast = (t: string) => { if (!s.offen) { h.melden(t); return; } const e = $("toast")!; e.textContent = t; window.clearTimeout(uhr); uhr = window.setTimeout(() => { e.textContent = ""; }, 5200); };
  /** Für die Quelle ist `document` nur dieser Schattenbaum; allein „sichtbar oder nicht“ kommt von der ganzen Seite. */
  const dokument = { get hidden() { return document.hidden; }, get activeElement() { return baum.activeElement; }, createElement: (n: string) => document.createElement(n), querySelector: (q: string) => baum.querySelector(q), querySelectorAll: (q: string) => baum.querySelectorAll(q),
    addEventListener: (art: string, tun: EventListener, wie?: boolean) => (art === "visibilitychange" ? document : baum).addEventListener(art, tun, { capture: !!wie, signal: ende.signal }) };
  const haushalt = haushaltBauen({ sperre, registerErneut, konten: () => bank.konten(), textLesen: bisHalt(textLesen), pdfZeilen: bisHalt((f: File) => istPdf(f) ? pdfZeilen(f) : Promise.resolve("")), seitenWorte: bisHalt(seitenWorte), qrCodes: bisHalt(qrCodes) });
  const abgleich = nurMitInternet(abgleichBauen(haushalt)), einkaufsliste = listeMitInternet(einkaufslisteBauen((neu) => haushalt.listeLernen(neu), kennung)), teile = { geld, bank: { ...gezaehlt(bank), DATUMSFORMEN: bank.DATUMSFORMEN, lesen: bisHalt(bank.lesen) }, haushalt: gezaehlt(haushalt), abgleich: h.demo ? null : gezaehlt(abgleich), einkaufsliste: h.demo ? null : gezaehlt(einkaufsliste) }; // die Demo gleicht nie ab und hat keine Einkaufsliste
  const pm = portemonnaieBauen({ document: dokument, window: { get Capacitor() { return still ? undefined : bank$; } }, $, T: () => still ? null : teile, s, echt: { get liste() { return h.dokumente; }, pmZahl: 0 }, esc, ic, toast, confirm: (t: string) => window.confirm(t), addEventListener: (art: string, tun: EventListener) => window.addEventListener(art, tun, { signal: ende.signal }), setInterval: (tun: () => void, ms: number) => { uhren.push(window.setInterval(tun, ms)); },
    geben: (blob: Blob, name: string) => h.ausgeben(new File([blob], name, { type: blob.type })), echtLaden: () => h.neuLaden(), fEcht: (id: string) => h.oeffnen(id),
    zeichnen: (merken: (o: Element) => unknown, setzen: (o: Element, m: unknown) => void, ansicht: () => string) => { if (!s.offen || still) return; const ort = $("fensterort")!, m = merken(ort); ort.innerHTML = ansicht(); setzen(ort, m); } });
  baum.addEventListener("click", (ev) => { const z = ev.target as Element; if (z.closest("[data-pm-zu]")) { h.schliessen(); return; } const e = z.closest<HTMLElement>("[data-a]"); if (e) (pm.A as Record<string, ((e: HTMLElement, ev: Event) => void) | undefined>)[e.dataset.a!]?.(e, ev); });
  baum.addEventListener("submit", (ev) => ev.preventDefault());
  window.addEventListener("pb:network", () => pm.hbGleichen(), { signal: ende.signal });
  return {
    wirt,
    huelle(neu: PortemonnaieHuelle) { h = neu; },
    auf() { s.offen = "geld"; pm.oeffnen(); const f = $("astinhalt")!.parentElement!; f.scrollTop = 0; f.focus({ preventScroll: true }); },
    /** Zurück ins Fenster, wenn die Tabulatortaste es verlässt (dahinter liegt die verdeckte Seite) */ fokus() { $("astinhalt")!.parentElement!.focus({ preventScroll: true }); },
    /** Die Akte ist zu oder eine andere: nichts läuft mehr, nichts zeichnet mehr. */
    stilllegen() { if (still) return; still = true; s.offen = null; abgleich.abbrechen(); einkaufsliste.abbrechen(); ende.abort(); uhren.forEach((u) => window.clearInterval(u)); wirt.remove(); },
    zu() { s.offen = null; $("toast")!.textContent = ""; $("fensterort")!.innerHTML = ""; },
    /** Neue Unterlagen durchsehen: Bons zählen, auch wenn das Fenster zu ist */
    bons: () => pm.hbBons(),
  };
}
export type Portemonnaie = ReturnType<typeof bauen>;
/** Das Portemonnaie zu dieser offenen Akte, oder null, wenn inzwischen schon wieder eine andere offen ist. */
export async function portemonnaieFuer(handle: FileSystemDirectoryHandle, huelle: PortemonnaieHuelle): Promise<Portemonnaie | null> {
  const { vaultId } = await getVaultSummary(handle); return await akteWechseln({ handle, kennung: vaultId }) ? bauen(huelle, vaultId) : null;
}
