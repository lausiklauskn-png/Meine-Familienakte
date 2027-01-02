// Portemonnaie in der Familienakte (2.28.149, Klaus 29.12.2026): dieselbe Oberfläche und derselbe Rechenkern wie in der Privaten Akte, mit Pin (portemonnaie/), im Aussehen dieser App
// (portemonnaie/thema.css). Es lebt in einem eigenen Schattenbaum: die Klassen der Quelle (.knopf, .karte, .zeile …) und die Regeln dieser App kommen sich nicht ins Gehege.
// Ein Exemplar je offener Akte: wechselt sie, wird das alte stillgelegt und ein neues gebaut (portemonnaie/anschluss.ts). Gebaut wird es erst, wenn man das Portemonnaie öffnet oder wenn in der Akte schon ein Haushaltsbuch liegt (dann zählt es neue Bons auch bei geschlossenem Fenster).
import { portemonnaieBauen } from "../portemonnaie/oberflaeche.js";
import { akteWechseln, KEINE_AKTE, laufen, listeMitInternet, nurMitInternet, registerErneut, sperre } from "../portemonnaie/anschluss.ts";
import { haushaltBauen } from "../portemonnaie/src/haushalt.ts";
import { abgleichBauen, kennzeichenVon } from "../portemonnaie/src/abgleich.ts";
import { einkaufslisteBauen } from "../portemonnaie/src/einkaufsliste.ts";
import { bank, geld } from "../portemonnaie/src/bank.ts";
import { monatGebenBauen } from "../portemonnaie/src/monat-geben.ts";
import { bonAnsicht, bonTeile, bonTexte, fotoKleiner, istPdf, pdfZeilen, qrCodes, seitenWorte, textLesen } from "../portemonnaie/src/text-lesen.ts";
import quellCss from "../portemonnaie/haushalt.css?inline";
import auszugCss from "../portemonnaie/auszug.css?inline";
import bonCss from "../portemonnaie/bon-pruefen.css?inline";
import themaCss from "../portemonnaie/thema.css?inline";
import { dienstOffen } from "./arbeit-dienst";
import { pdfLibLaden } from "./stapel";
import { naeheAnschliessen } from "./portemonnaie-naehe";
import { vorDenBriefen, zugang, type Zugang } from "./portemonnaie-ziel";
import { GEAENDERT, stand as briefeStand, treffpunktRuf, vomServer } from "./server-abgleich";
import { getVaultSummary, rettungAbwarten, rettungLage, type LocalDocument } from "./local-vault";
import { diktatMoeglich, diktatSitzung, type DiktatSitzung } from "./diktat";
import { androidAktiv } from "./android-erkennung";
import { geraetAktiv, sprechSprache, wahl } from "./spracherkennung";

export type PortemonnaieHuelle = {
  demo: boolean;
  /** Unterlagen der Akte; null, solange sie noch lädt */ dokumente: LocalDocument[] | null;
  /** Akte neu lesen (ein Bon oder Kontoauszug ist dazugekommen) */ neuLaden: () => Promise<unknown>;
  /** Einstellungen › Spracherkennung */ spracheZeigen: () => void; oeffnen: (id: string) => void; melden: (text: string) => void; ausgeben: (datei: File) => Promise<unknown>; schliessen: () => void; /** Portemonnaie nach vorn holen (Angebot aus Mein Rezeptbuch) */ zeigen: () => void; /** Weiter zu „Auch Briefe und Dokumente“ in „Tresor & Backup“ */ zuBriefen: () => void;
};
/** Linien wie die übrigen Zeichen der App (lucide, 24er Raster) */
const LINIEN: Record<string, string> = {
  plus: '<path d="M5 12h14M12 5v14"/>', datei: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>', mikro: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>', zu: '<path d="M18 6 6 18M6 6l12 12"/>', stift: '<path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2 2 22l5.8-1.8Z"/><path d="m15 5 4 4"/>',
  lupe: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', haken: '<path d="M20 6 9 17l-5-5"/>', zurueck: '<path d="m15 18-6-6 6-6"/>', muell: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
  kamera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z"/><circle cx="12" cy="13" r="3"/>',
  hinaus: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>', runter: '<path d="M12 15V3M7 10l5 5 5-5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
};
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const ic = (n: string) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${LINIEN[n] || ""}</svg>`;

/** Die Bank-Mitteilungen gehören zu der Akte, in der sie eingeschaltet wurden: in der Demo gibt es sie nicht, eine andere Akte holt und quittiert nichts (sonst fehlte die Zahlung in der richtigen). */
const BANK_AKTE = "fa_bank_akte";
type BankPlugin = Record<"stand" | "apps" | "holen" | "ausschalten" | "einstellungen", () => Promise<Record<string, unknown>>> & Record<"einschalten" | "quittieren", (o: unknown) => Promise<unknown>>;
type ListenPlugin = { addListener?: (art: string, tun: () => void) => unknown; holen: () => Promise<unknown>; rezeptbuch: () => Promise<unknown>; oeffnen: () => Promise<unknown> };
type MitBank = Window & { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { PaBank?: BankPlugin; PaListe?: ListenPlugin } } };
export function bankFuer(kennung: string, demo: boolean) {
  const c = (window as MitBank).Capacitor, P = c?.Plugins?.PaBank, L = c?.Plugins?.PaListe; if (!P || demo) return undefined;
  const fremd = () => { const w = localStorage.getItem(BANK_AKTE); return !!w && w !== kennung; };
  return { isNativePlatform: () => !!c?.isNativePlatform?.(), Plugins: { ...(L ? { PaListe: L } : {}), PaBank: { stand: async () => { const s = await P.stand(); return fremd() ? { ...s, paket: "", name: "" } : s; }, holen: async () => fremd() ? { meldungen: [] } : P.holen(), quittieren: async (o: unknown) => { if (!fremd()) await P.quittieren(o); },
    ausschalten: async () => fremd() ? {} : P.ausschalten(), einschalten: async (o: unknown) => { await P.einschalten(o); localStorage.setItem(BANK_AKTE, kennung); }, apps: () => P.apps(), einstellungen: () => P.einstellungen() } } };
}

function bauen(erst: PortemonnaieHuelle, kennung: string, handle: FileSystemDirectoryHandle) {
  let h = erst, uhr = 0, still = false; const ende = new AbortController(), uhren: number[] = [], bank$ = bankFuer(kennung, erst.demo);
  /** Lesen kann Minuten dauern (Texterkennung). Wechselt die Akte, wartet niemand darauf. */
  const halt = new Promise<never>((_, nein) => ende.signal.addEventListener("abort", () => nein(new Error(KEINE_AKTE)))); halt.catch(() => undefined);
  const bisHalt = <A extends unknown[], R>(tun: (...a: A) => Promise<R>) => (...a: A): Promise<R> => Promise.race([tun(...a), halt]);
  /** Alles, was die Oberfläche am Rechenkern aufruft, zählt als laufend, bis es fertig ist. */
  const gezaehlt = <T extends object>(o: T): T => new Proxy(o, { get: (z, k) => { const w = Reflect.get(z, k) as unknown; return typeof w === "function" ? (...a: unknown[]) => laufen((w as (...x: unknown[]) => unknown).apply(z, a)) : w; } });
  /** Was die Quelle vom Mikrofon wissen will; gehört wird mit der Erkennung dieser App (app/diktat.ts). */
  let hoerer: DiktatSitzung | null = null;
  const sprache = { hoert: () => !!hoerer?.hoert, stopp: () => hoerer?.fertig(), anker: () => undefined, sprich: () => sprechSprache().slice(0, 2), beschreibung: () => wahl().weg === "geraet" && geraetAktiv(sprechSprache()) ? "Auf dem Gerät" : androidAktiv(false) ? "Android" : "Google" };
  const diktat = { moeglich: diktatMoeglich, sitzung: (o: Parameters<typeof diktatSitzung>[0]) => (hoerer = diktatSitzung(o)) };
  const ARBEIT = `<span class="fk-arbeit" aria-hidden="true" hidden><i class="drei"><b></b><b></b><b></b></i><span></span></span>`, wirt = document.createElement("div"), baum = wirt.attachShadow({ mode: "open" }); wirt.className = "pm-wirt";
  baum.innerHTML = `<style>${quellCss}\n${auszugCss}\n${bonCss}\n${themaCss}</style><div class="fenster ast" role="dialog" aria-label="Portemonnaie" tabindex="-1" data-portemonnaie><div class="fkopf"><h2>Portemonnaie</h2>${ARBEIT}<button class="rund" data-ort="geld" data-pm-zu aria-label="Portemonnaie schließen" title="Schließen">${ic("zu")}</button></div><button type="button" class="knopf pm-knopf pm-weiter" data-pm-weiter hidden>Verbunden. Weiter: Auch Briefe und Dokumente ›</button><div id="astinhalt"><div id="fensterort"></div></div></div><div id="pm-oben"></div><div id="rahmenort" hidden></div>
    <input type="file" id="pm-bon" accept="image/*,application/pdf" capture="environment" hidden><input type="file" id="pm-bon-datei" accept="image/*,application/pdf,text/plain" multiple hidden><input type="file" id="pm-auszug" multiple hidden><p id="toast" role="status"></p>`;
  const $ = (id: string) => baum.getElementById(id), s: { offen: string | null } = { offen: null };
  const toast = (t: string) => { if (!s.offen) { h.melden(t); return; } const e = $("toast")!; e.textContent = t; window.clearTimeout(uhr); uhr = window.setTimeout(() => { e.textContent = ""; }, 5200); };
  /** Für die Quelle ist `document` nur dieser Schattenbaum; allein „sichtbar oder nicht“ kommt von der ganzen Seite. */
  const dokument = { /** Vollbild der Quelle (Bon prüfen): über dem Fenster, im selben Schattenbaum */ get body() { return baum.getElementById("pm-oben"); }, get hidden() { return document.hidden; }, get activeElement() { return baum.activeElement; }, createElement: (n: string) => document.createElement(n), querySelector: (q: string) => baum.querySelector(q), querySelectorAll: (q: string) => baum.querySelectorAll(q),
    addEventListener: (art: string, tun: EventListener, wie?: boolean) => (art === "visibilitychange" ? document : baum).addEventListener(art, tun, { capture: !!wie, signal: ende.signal }) };
  // Drei wandernde Punkte in der Kopfzeile, sobald etwas länger als 0,3 s dauert (Quelle: `arbeitet`)
  const laeuft = new Map<number, { text: string; an: boolean }>(); let nr = 0;
  const arbeitMalen = () => { const wort = [...laeuft.values()].filter((x) => x.an).pop()?.text || ""; for (const e of baum.querySelectorAll<HTMLElement>(".fk-arbeit")) { e.lastElementChild!.textContent = wort; e.hidden = !wort; } };
  const arbeitet = (text: string, ab = 300) => { const n = ++nr, x = { text, an: !ab }; laeuft.set(n, x); const u = ab ? window.setTimeout(() => { x.an = true; arbeitMalen(); }, ab) : 0; if (x.an) arbeitMalen(); return Object.assign(() => { window.clearTimeout(u); laeuft.delete(n); arbeitMalen(); }, { stand: (t: string) => { x.text = t; if (x.an) arbeitMalen(); } }); };
  const hintergrund = (art: string, titel: string) => { const d = dienstOffen({ art, titel }); d.start(); return { stand: (t: string, i?: number, n?: number) => d.stand(t, i, n), ende: () => d.ende(), verweigert: async () => false }; };
  /* Die Antwort kommt erst nach dem laufenden Ereignis: sonst übergeht der Browser das erneute Absenden desselben Formulars (Verbinden) */
  /** Schließt „Bon prüfen“; wahr, wenn es offen war */ const vollbildZu = () => { const v = baum.getElementById("vollbild"); v?.remove(); return !!v; };
  const frage = async (titel: string, satz: string) => { const ja = window.confirm(`${titel}\n\n${satz}`); await new Promise((r) => window.setTimeout(r)); return ja; };
  const haushalt = haushaltBauen({ sperre, registerErneut, konten: () => bank.konten(), textLesen: bisHalt(textLesen), pdfZeilen: bisHalt((f: File) => istPdf(f) ? pdfZeilen(f) : Promise.resolve("")), seitenWorte: bisHalt(seitenWorte), qrCodes: bisHalt(qrCodes), bonTexte: bisHalt(bonTexte), bonAnsicht: bisHalt(bonAnsicht), bonTeile: bisHalt((f: File[], rund: (t: string) => boolean) => bonTeile(f, rund, pdfLibLaden as never)), fotoKleiner: bisHalt(fotoKleiner), bedeutung: erst.demo ? undefined : bisHalt(naeheAnschliessen(kennung)) });
  const brief = { s: { an: true } }; const briefStand = () => void briefeStand(handle).then((x) => x.an, () => true).then((an) => { brief.s.an = an; });
  const abgleich: ReturnType<typeof abgleichBauen> = nurMitInternet(abgleichBauen(haushalt, async () => { const x = await briefeStand(handle); return x.heftKennzeichen || kennzeichenVon(x.code || await abgleich.codeDa()); })), einkaufsliste = listeMitInternet(einkaufslisteBauen((neu) => haushalt.listeLernen(neu), kennung)), teile = { diktat, geld, bank: { ...gezaehlt(bank), DATUMSFORMEN: bank.DATUMSFORMEN, lesen: bisHalt(bank.lesen), fotosLesen: bisHalt((...a: Parameters<typeof bank.fotosLesen>) => bank.fotosLesen(...a)), auszuegePruefen: bisHalt((...a: Parameters<typeof bank.auszuegePruefen>) => bank.auszuegePruefen(...a)) }, haushalt: gezaehlt(haushalt), monat: gezaehlt(monatGebenBauen(haushalt)), abgleich: h.demo ? null : gezaehlt(abgleich), einkaufsliste: h.demo ? null : gezaehlt(einkaufsliste), /** Unterlagen vom anderen Gerät: Bons darunter zählen hier nicht noch einmal */ briefe: h.demo ? null : { vomServer: async () => new Set(await vomServer(handle)), /** Haben die Briefe in DIESER Verbindung schon einen Code (stand nennt nie einen aus einer früheren), gilt genau der auch beim „Gerät hinzufügen“, selbst wenn sie gerade aus sind */ stand: async () => { const x = await briefeStand(handle); return { an: !!x.code, code: x.code }; } } }; // die Demo gleicht nie ab und hat keine Einkaufsliste
  const pm = portemonnaieBauen({ document: dokument, window: { get Capacitor() { return still ? undefined : bank$; }, PASprache: sprache, PAFrage: frage, /* nur Gegenprobe */ get __hbEinmalAlt() { return (globalThis as { __hbEinmalAlt?: boolean }).__hbEinmalAlt; } }, $, T: () => still ? null : teile, s, echt: { get liste() { return h.dokumente; }, pmZahl: 0 }, esc, ic, toast, confirm: (t: string) => window.confirm(t), addEventListener: (art: string, tun: EventListener) => window.addEventListener(art, tun, { signal: ende.signal }), setInterval: (tun: () => void, ms: number) => { uhren.push(window.setInterval(tun, ms)); },
    geben: (blob: Blob, name: string) => h.ausgeben(new File([blob], name, { type: blob.type })), echtLaden: () => h.neuLaden(), fEcht: (id: string) => h.oeffnen(id),
    spracheZeigen: () => h.spracheZeigen(), arbeitet, br: brief, brLesen: briefStand, arbeitZeichen: () => ARBEIT, hintergrund, PAFrage: frage, vollbildZu, /** Der Weg über den Pro-Tresor folgt; bis dahin geht der Monat als Datei hinaus */ paTresor: () => null, fStadt: () => { if (s.offen) pm.stadtNeu(); else h.zeigen(); }, zeichnen: (merken: (o: Element) => unknown, setzen: (o: Element, m: unknown) => void, ansicht: () => string) => { if (!s.offen || still) return; const ort = $("fensterort")!, m = merken(ort); ort.innerHTML = ansicht(); setzen(ort, m); } });
  if (!erst.demo) { briefStand(); window.addEventListener(GEAENDERT, briefStand, { signal: ende.signal }); }
  const vorher = async () => (await abgleich.lage()).an ? abgleich.jetzt() : null; if (!erst.demo) vorDenBriefen.tun = vorher;
  const mein: Zugang = { kennung, buchungen: async () => { const l = await haushalt.lesen(); return l.echte.length || (l.buch.start ? 1 : 0); }, buch: () => abgleich.buchKennzeichen(), name: async () => (await abgleich.lage()).name, server: async () => (await abgleich.lage()).server || "", geben: () => abgleich.zugangGeben(), nehmen: (z, name, leeren) => abgleich.zugangNehmen(z, name, leeren), familieLesen: () => abgleich.familieLesen(), familieSetzen: (w, buch) => abgleich.familieSetzen(w, buch), ruf: treffpunktRuf }; if (!erst.demo) zugang.jetzt = mein;
  Object.assign(pm.A, { "br-weiter": () => h.zuBriefen(), "vollbild-zu": vollbildZu });
  /** „Für alle Geräte beenden“ nimmt auf dem Server auch den Platz der Akte mit (2.28.170): vorher sagen, wen es trifft. „Nur dieses Gerät abmelden“ lässt sie, wie sie ist. */
  { const A = pm.A as Record<string, ((e: HTMLElement, ev: Event) => unknown) | undefined>, weg = A["hb-gleich-weg"]; A["hb-gleich-weg"] = async (e, ev) => { if (e.dataset.alle) { const x = await briefeStand(handle).catch(() => null), { an, namen } = x?.amPortemonnaie || { an: false, namen: [] }, wer = namen.map((n) => `„${n}“`).join(", "), satz = an ? `Damit endet auch der Abgleich der Akte${wer ? ` mit ${wer}` : ""}.` : wer ? `Gleicht ${wer} darüber auch die Akte ab, endet das mit.` : "";
    if (satz && !window.confirm(`${satz}\n\nAlle Unterlagen bleiben auf allen Geräten. Soll nur das Portemonnaie hier enden, nimm „Nur dieses Gerät abmelden“.\n\nFür alle Geräte beenden?`)) return; } return weg?.(e, ev); }; }
  baum.addEventListener("click", (ev) => { const z = ev.target as Element; if (z.closest("[data-pm-zu]")) { h.schliessen(); return; } if (z.closest("[data-pm-weiter]")) { h.zuBriefen(); return; } const e = z.closest<HTMLElement>("[data-a]"); if (e) (pm.A as Record<string, ((e: HTMLElement, ev: Event) => void) | undefined>)[e.dataset.a!]?.(e, ev); });
  baum.addEventListener("submit", (ev) => ev.preventDefault());
  window.addEventListener("pb:network", () => pm.hbGleichen(), { signal: ende.signal });
  return {
    wirt,
    huelle(neu: PortemonnaieHuelle) { h = neu; },
    auf() { s.offen = "geld"; if (!h.demo) briefStand(); pm.oeffnen(); const f = $("astinhalt")!.parentElement!; f.scrollTop = 0; f.focus({ preventScroll: true }); },
    /** 2.28.154: gleich „Mit anderen Geräten abgleichen“ zeigen (Knopf „Geräte verbinden“ in „Tresor & Backup“) */
    async zeigeGeraete() { for (let i = 0; i < 60 && s.offen && !still; i++) { const k = (q: string) => baum.querySelector<HTMLElement>(q), fach = k("[data-a=pm-fach][data-f=konto]"), karte = k("[data-a=hb-menue][data-m=gleich]"); if (karte) { if (karte.getAttribute("aria-expanded") !== "true") karte.click(); return; } (fach || k("[data-a=hb-form][data-f=ohne-start]"))?.click(); await new Promise((r) => window.setTimeout(r, 100)); } },
    /** Kam man über „Geräte verbinden“: sobald verbunden ist, steht oben der Weg zu den Briefen. Das Fenster bleibt, dort steht, was man am anderen Gerät eingibt. */
    async weiterZuBriefen() { while (s.offen && !still) { if ((await abgleich.lage().catch(() => null))?.an) { baum.querySelector<HTMLElement>("[data-pm-weiter]")!.hidden = !s.offen; return; } await new Promise((r) => window.setTimeout(r, 700)); } },
    /** Zurück ins Fenster, wenn die Tabulatortaste es verlässt (dahinter liegt die verdeckte Seite) */ fokus() { $("astinhalt")!.parentElement!.focus({ preventScroll: true }); },
    /** Die Akte ist zu oder eine andere: nichts läuft mehr, nichts zeichnet mehr. */
    stilllegen() { if (still) return; if (vorDenBriefen.tun === vorher) vorDenBriefen.tun = null; if (zugang.jetzt === mein) zugang.jetzt = null; pm.zusammen(); still = true; s.offen = null; abgleich.abbrechen(); einkaufsliste.abbrechen(); ende.abort(); uhren.forEach((u) => window.clearInterval(u)); wirt.remove(); },
    vollbildZu,
    zu() { baum.querySelector<HTMLElement>("[data-pm-weiter]")!.hidden = true; vollbildZu(); pm.zusammen(); s.offen = null; $("toast")!.textContent = ""; $("fensterort")!.innerHTML = ""; },
    /** Neue Unterlagen durchsehen: Bons zählen, auch wenn das Fenster zu ist */
    bons: () => pm.hbBons(),
  };
}
export type Portemonnaie = ReturnType<typeof bauen>;
/** Das Portemonnaie zu dieser offenen Akte, oder null, wenn inzwischen schon wieder eine andere offen ist. */
export async function portemonnaieFuer(handle: FileSystemDirectoryHandle, huelle: PortemonnaieHuelle): Promise<Portemonnaie | null> {
  await rettungAbwarten(handle); // fehlt im Verzeichnis etwas, rechnet, liest und gleicht das Portemonnaie erst danach ab
  const { vaultId } = await getVaultSummary(handle); return await akteWechseln({ handle, kennung: vaultId, rettung: { rettungLage: () => rettungLage(handle), rettungAbwarten: () => rettungAbwarten(handle) } }) ? bauen(huelle, vaultId, handle) : null;
}
