"use client";
// Geräte verbinden mit einem QR-Code (2.28.164, Klaus 01.01.2027). Ein Gerät zeigt, das andere scannt, egal welches; das verbundene gibt dem neuen den Zugang. Ablauf und Schlüssel: lib/verbinden-qr.ts.
// ⛔ Übergeben wird erst nach dem Tipp am gebenden Gerät, und dort wählt der Mensch, WAS: „Mein Gerät“ (alles) oder „Nur Portemonnaie“. Nichts ist vorgewählt: teilen sich zwei Menschen das Portemonnaie, dürfen die Briefe nie aus Versehen mitgehen.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, CircleCheck, QrCode, X } from "lucide-react";
import { encode } from "../lib/qr/uqr.mjs";
import { Abbruch, bildLesen, bildNeu, bildText, gibtBriefe, treffen, type Bild, type Gespraech, type Hallo } from "../lib/verbinden-qr";
import { codeKennzeichen, codeLesen } from "../lib/geraete-code";
import { kalenderApp } from "../lib/kalender-geraet";
import { sperrKnopf } from "./gesperrt";
import { ebenVerbunden, zugangHolen, type Zugang } from "./portemonnaie-ziel";
import { codeVorschlagen, mitCodeEinschalten, stand } from "./server-abgleich";

const APPS: Record<string, string> = { familienakte: "Familienakte", "private-akte": "Private Akte", "private-brain": "Private Brain" };
const hiesig = () => /Android/i.test(navigator.userAgent) || matchMedia("(pointer:coarse)").matches ? Math.min(screen.width, screen.height) < 600 ? "Handy" : "Tablet" : "PC";
type Paket = { v: 1; nein?: true; geheim?: string; server?: string; /** Code für Briefe, Termine und Notizen */ briefe?: string };
type Schritt = { art: "wahl" } | { art: "zeigen"; bild: Bild; bis: number } | { art: "abgelaufen" } | { art: "scannen"; satz?: string } | { art: "trifft" }
  | { art: "zahl"; g: Gespraech } | { art: "geben"; g: Gespraech; /** ein drittes Gerät hat schon einen Code für die Briefe, dieses noch nicht */ bei: string; /** Briefe sind hier noch aus */ aus: boolean } | { art: "wartet"; g: Gespraech; satz: string } | { art: "nehmen"; g: Gespraech; p: Paket } | { art: "arbeitet"; satz: string } | { art: "fertig"; satz: string } | { art: "erst"; satz: string } | { art: "fehler"; satz: string };

/** Das Bild als Fläche aus Rechtecken: scharf in jeder Größe, mit weißem Rand, den jeder Leser braucht. */
function QrBild({ text }: { text: string }) { const { size, data } = encode(text, { ecc: "M", border: 3 }); let d = ""; data.forEach((z, y) => z.forEach((an, x) => { if (an) d += `M${x} ${y}h1v1h-1z`; })); return <svg className="qr-bild" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label="QR-Code zum Verbinden" data-qr-bild><rect width={size} height={size} fill="#fff"/><path d={d} fill="#000"/></svg>; }

type Leser = (bild: Uint8ClampedArray, b: number, h: number, o: object) => { data: string } | null;
let leser: Promise<Leser> | null = null;
const jsQr = () => leser ||= new Promise<Leser>((ja, nein) => { const f = window as unknown as { jsQR?: Leser }; if (f.jsQR) { ja(f.jsQR); return; } const s = document.createElement("script"); s.src = new URL("vendor/jsqr/jsQR.js", document.baseURI).href; s.onload = () => f.jsQR ? ja(f.jsQR) : nein(new Error("Leser fehlt")); s.onerror = () => { leser = null; nein(new Error("Leser fehlt")); }; document.head.append(s); });
async function leseBild(q: CanvasImageSource, b: number, h: number): Promise<string> { const k = Math.min(1, 1200 / Math.max(b, h)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(b * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(q, 0, 0, c.width, c.height); const r = (await jsQr())(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" }); c.width = c.height = 0; return r?.data || ""; }

/** Am gebenden Gerät: die Zahl vom anderen abtippen, ein Versuch. */
function ZahlFeld({ name, fertig, nein }: { name: string; fertig: (zahl: string) => void; nein: () => void }) { const [z, setZ] = useState(""), feld = useRef<HTMLInputElement>(null);
  return <form className="qr-scan" onSubmit={(e) => { e.preventDefault(); if (z.length === 4) fertig(z); }}><label className="server-abgleich-stand">{name} möchte sich verbinden. Welche Zahl steht dort?<input ref={feld} className="qr-zahl-feld" value={z} onChange={(e) => setZ(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="off" autoFocus data-qr-zahl-feld/></label><div className="button-row"><button type="submit" className="button primary" {...sperrKnopf(z.length !== 4 && { grund: "Die Zahl hat vier Stellen.", ziel: () => feld.current?.focus() }, () => undefined)} data-qr-zahl-weiter>Weiter</button><button type="button" className="button secondary" onClick={nein} data-qr-nein>Dort steht keine</button></div></form>; }

/** Kamera im Fenster. Geht sie nicht (kein Recht, kein Gerät), bleibt „Foto machen“. */
function Scanner({ satz, gelesen }: { satz?: string; gelesen: (text: string) => void }) {
  const film = useRef<HTMLVideoElement>(null), [kamera, setKamera] = useState<"" | "an" | "aus">(""), [hinweis, setHinweis] = useState(satz || ""), [anlauf, setAnlauf] = useState(0), weiter = useRef(gelesen); weiter.current = gelesen;
  useEffect(() => { let lebt = true, strom: MediaStream | null = null, uhr = 0; const aus = () => { window.clearTimeout(uhr); strom?.getTracks().forEach((t) => t.stop()); strom = null; };
    void (async () => { try { if (!navigator.mediaDevices?.getUserMedia) throw new Error("keine Kamera"); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1280 } } }); if (!lebt) { s.getTracks().forEach((t) => t.stop()); return; } strom = s; const v = film.current!; v.srcObject = s; await v.play(); setKamera("an");
      const sehen = async () => { if (!lebt) return; if (v.videoWidth) { const t = await leseBild(v, v.videoWidth, v.videoHeight).catch(() => ""); if (!lebt) return; if (bildLesen(t)) { aus(); weiter.current(t); return; } if (t) setHinweis("Das ist ein anderer QR-Code. Gemeint ist der, den die App auf dem anderen Gerät zeigt."); } uhr = window.setTimeout(() => void sehen(), 250); }; void sehen();
    } catch { aus(); if (lebt) setKamera("aus"); } })();
    const weg = () => { if (document.hidden) aus(); else if (!strom) setAnlauf((x) => x + 1); }; document.addEventListener("visibilitychange", weg); return () => { lebt = false; aus(); document.removeEventListener("visibilitychange", weg); }; }, [anlauf]);
  const foto = async (f?: File) => { if (!f) return; setHinweis("Das Foto wird gelesen …"); try { const b = await createImageBitmap(f); let t = await leseBild(b, b.width, b.height); if (!bildLesen(t) && Math.min(b.width, b.height) > 400) { /* ein großes Foto: die Mitte noch einmal näher */ const q = Math.min(b.width, b.height) * .6, m = await createImageBitmap(b, (b.width - q) / 2, (b.height - q) / 2, q, q); t = await leseBild(m, m.width, m.height) || t; } if (bildLesen(t)) gelesen(t); else setHinweis("Darauf ist der QR-Code nicht zu erkennen. Bitte näher heran und noch einmal."); } catch { setHinweis("Das Foto ließ sich nicht lesen. Bitte noch einmal."); } };
  return <div className="qr-scan" data-qr-scan={kamera || "startet"}>
    <video ref={film} className="qr-film" muted playsInline hidden={kamera === "aus"}/>
    <p className="server-abgleich-stand" role="status" data-qr-hinweis>{hinweis || (kamera === "aus" ? "Die Kamera geht hier nicht. Mach ein Foto vom QR-Code." : "Halte die Kamera auf den QR-Code am anderen Gerät.")}</p>
    <label className={`button ${kamera === "aus" ? "primary" : "secondary"} klein`}><Camera size={15} aria-hidden="true"/> Foto machen<input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void foto(f); }} data-qr-foto/></label>
  </div>;
}

export function VerbindenQr({ handle, zu, tippen }: { handle: FileSystemDirectoryHandle; zu: () => void; /** „Ohne Kamera“: der Weg mit Code zum Abtippen */ tippen: () => void }) {
  const [s, setS] = useState<Schritt>({ art: "wahl" }), [rest, setRest] = useState(0), lauf = useRef<AbortController | null>(null), gespraech = useRef<Gespraech | null>(null);
  const schluss = useCallback(() => { lauf.current?.abort(); lauf.current = null; void gespraech.current?.ende(); gespraech.current = null; }, []);
  useEffect(() => schluss, [schluss]);
  useEffect(() => { if (s.art !== "zeigen") return; const t = () => setRest(Math.max(0, Math.round((s.bis - Date.now()) / 1000))); t(); const u = window.setInterval(t, 1000); return () => window.clearInterval(u); }, [s]);
  const fehler = (e: unknown) => { schluss(); const a = e as Abbruch; if (a?.art === "selbst") return; setS({ art: "fehler", satz: e instanceof Error && e.message ? e.message : "Das hat nicht geklappt. Bitte noch einmal." }); };
  const ich = async (z: Zugang): Promise<Hallo> => { const st = await stand(handle), code = st.an ? await codeLesen(st.code) : null, buch = await z.buch(); return { name: (await z.name()) || hiesig(), app: (globalThis as { __qrApp?: string }).__qrApp /* nur Probe */ || kalenderApp(), verbunden: !!buch, buch, briefe: code ? await codeKennzeichen(code) : "", andererGilt: !!st.andererCode && st.codeHier }; };

  const los = async (bild: Bild, zeigt: boolean) => {
    schluss(); const ab = new AbortController(); lauf.current = ab; const meins = () => lauf.current === ab; setS({ art: "trifft" });
    try { const z = await zugangHolen(), hallo = await ich(z); if (!meins()) return;
      const g = await treffen(bild, hallo, zeigt, (p, o) => z.ruf(bild.server, p, o), { ende: ab.signal, gezeigt: (sek) => { if (meins()) setS({ art: "zeigen", bild, bis: Date.now() + sek * 1000 }); } }).catch((e: unknown) => { if (zeigt && (e as Abbruch)?.art === "vorbei" && meins()) { schluss(); setS({ art: "abgelaufen" }); return null; } throw e; });
      if (!g) return; if (!meins()) { void g.ende(); return; } gespraech.current = g; /** Nach der Begrüßung ist schon alles klar: nur das zuletzt hörende Gerät räumt den Treffpunkt weg */ const fertig = () => { if (!g.zuletzt) { gespraech.current = null; lauf.current = null; } else schluss(); }; const gleicheApp = g.du.app === hallo.app;
      if (g.rolle === "verschieden") { fertig(); setS({ art: "erst", satz: `Beide Geräte sind schon verbunden, aber nicht miteinander. Trenne zuerst eines: Portemonnaie › ☰ › „Mit anderen Geräten abgleichen“ › „Beenden“.` }); return; }
      if (g.rolle === "beide-neu") { fertig(); setS({ art: "erst", satz: zeigt ? `Beide Geräte sind neu. Richte zuerst dieses hier ein, dann zeig den QR-Code noch einmal.` : `Beide Geräte sind neu. Richte zuerst „${g.du.name}“ ein, dann scanne noch einmal.` }); return; }
      // Schon verbunden: fehlen nur noch die Briefe, gibt das Gerät, das sie schon hat (bei zwei Codes das mit dem gültigen, app/server-abgleich.ts)
      const nurBriefe = g.rolle === "schon", gebe = nurBriefe ? gibtBriefe(hallo, g.du) : g.rolle === "geben";
      if (nurBriefe && (!gleicheApp || hallo.briefe === (g.du.briefe || ""))) { fertig(); setS({ art: "fertig", satz: `Mit „${g.du.name}“ ist dieses Gerät schon verbunden.${gleicheApp && !hallo.briefe ? " Für Briefe, Termine und Notizen tippe auf „Einschalten“." : ""}` }); return; }
      if (gebe) { setS({ art: "zahl", g, }); return; }
      setS({ art: "wartet", g, satz: `Tippe diese Zahl jetzt am „${g.du.name}“ ein.` }); const p = await g.hoeren<Paket>(); if (!meins()) return;
      if (p.nein) { schluss(); setS({ art: "fehler", satz: `Am „${g.du.name}“ wurde abgelehnt. Es ist nichts verbunden.` }); return; } if (p.v !== 1) throw new Error("Das andere Gerät hat eine neuere Fassung. Bitte beide aktualisieren.");
      // Briefe gehen nie von App zu App, auch wenn das andere Gerät doch einen Code mitschickt: er wird hier verworfen, nicht erst nach dem Ja
      if (p.briefe && fremd(g) && !(globalThis as { __briefeFremdAlt?: boolean }).__briefeFremdAlt /* nur Gegenprobe */) delete p.briefe; if (!p.geheim && !p.briefe) throw new Error("Von dort kam nichts zum Verbinden."); setS({ art: "nehmen", g, p });
    } catch (e) { if (meins()) fehler(e); }
  };
  /** Hat ein drittes Gerät schon einen Code für die Briefe, darf hier kein zweiter entstehen: dann gleichen sich die Geräte nie ab (Fund HS-GELD). „Alles“ gibt es erst, wenn dieses Gerät den Code kennt. */
  const fragen = async (g: Gespraech) => { const ab = lauf.current; try { const st = await stand(handle); if (lauf.current === ab) setS({ art: "geben", g, bei: fremd(g) || st.code || (globalThis as { __zweiterCodeAlt?: boolean }).__zweiterCodeAlt /* nur Gegenprobe */ ? "" : st.codeBei, aus: !st.an }); } catch (e) { if (lauf.current === ab) fehler(e); } };
  const geben = async (g: Gespraech, alles: boolean) => { const ab = lauf.current; setS({ art: "arbeitet", satz: "Alles wird bereitgelegt …" });
    try { const z = await zugangHolen(), p: Paket = { v: 1 }; let hierAn = false; if (g.rolle !== "schon") Object.assign(p, await z.geben());
      if (alles) { const st = await stand(handle); if (!st.code && st.codeBei) { setS({ art: "geben", g, bei: st.codeBei, aus: !st.an }); return; } /* eben erst beim Abgleich erfahren */ p.briefe = st.code || await codeVorschlagen(); hierAn = !st.an; }
      await g.sagen(p); if (lauf.current !== ab) return; setS({ art: "wartet", g, satz: `Bestätige jetzt am „${g.du.name}“.` }); const r = await g.hoeren<{ ok?: true; satz?: string }>(); /* hier erst nach dem Ja des anderen: lehnt es ab, bleibt alles, wie es war */ const geht = !r.ok || !hierAn || await mitCodeEinschalten(handle, p.briefe!) === "ok"; if (lauf.current !== ab) return; schluss(); if (r.ok) ebenVerbunden(); if (!geht) throw new Error(`„${g.du.name}“ ist verbunden. Briefe, Termine und Notizen ließen sich hier nicht einschalten, bitte unter „Einschalten“ mit dem Code von dort.`);
      setS(r.ok ? { art: "fertig", satz: `„${g.du.name}“ ist verbunden. ${alles ? "Briefe, Termine und Notizen gehen jetzt hinüber." : "Das Portemonnaie gleicht sich jetzt ab."}` } : { art: "fehler", satz: r.satz || `„${g.du.name}“ hat nicht verbunden.` });
    } catch (e) { if (lauf.current === ab) fehler(e); } };
  const nehmen = async (g: Gespraech, p: Paket) => { const ab = lauf.current; try { const z = await zugangHolen(), n = p.geheim ? await z.buchungen() : 0; let leeren = false;
      if (n) { leeren = window.confirm(`Hier ${n === 1 ? "steht schon eine Buchung" : `stehen schon ${n} Buchungen`}. Danach siehst du hier das Portemonnaie von „${g.du.name}“. Deins bleibt aufgehoben, du kannst es dort zurückholen.\n\nWeiter?`); if (!leeren) { await g.sagen({ satz: `Am „${hiesig()}“ wurde abgebrochen.` }).catch(() => undefined); schluss(); setS({ art: "fehler", satz: "Abgebrochen. Hier ist nichts geändert." }); return; } }
      setS({ art: "arbeitet", satz: `Das Portemonnaie von „${g.du.name}“ kommt …` }); if (p.geheim) { const l = await z.nehmen({ geheim: p.geheim, server: p.server || "" }, hiesig(), leeren); if (l.fehler) throw new Error(l.fehler); }
      if (p.briefe && await mitCodeEinschalten(handle, p.briefe) !== "ok") throw new Error("Das Portemonnaie ist verbunden. Der Code für die Briefe passte nicht, bitte noch einmal scannen.");
      await g.sagen({ ok: true }).catch(() => undefined); if (lauf.current !== ab) return; lauf.current = null; gespraech.current = null; /* der Treffpunkt endet beim anderen, sonst verpasste es das „ok“ */ ebenVerbunden(); setS({ art: "fertig", satz: `Verbunden mit „${g.du.name}“. ${p.briefe ? "Briefe, Termine und Notizen kommen jetzt herüber." : "Das Portemonnaie gleicht sich jetzt ab."}` });
    } catch (e) { await g.sagen({ satz: `„${hiesig()}“ konnte nicht verbinden.` }).catch(() => undefined); if (lauf.current === ab) fehler(e); } };

  /** Am gebenden Gerät abgelehnt: das andere erfährt es und räumt den Treffpunkt weg */ const nein = (g: Gespraech, dann: Schritt) => { void g.sagen({ v: 1, nein: true }).catch(() => undefined); lauf.current = null; gespraech.current = null; setS(dann); };
  const zeigen = async () => { setS({ art: "trifft" }); try { const z = await zugangHolen(); await los(bildNeu("akten", await z.server()), true); } catch (e) { fehler(e); } };
  const zahl = (g: Gespraech) => <p className="qr-zahl" data-qr-zahl>{g.zahl}</p>, fremd = (g: Gespraech) => g.du.app !== kalenderApp() ? APPS[g.du.app] || "andere App" : "";
  const knoepfe = <><button type="button" className="button primary" onClick={() => void zeigen()} data-qr-zeigen><QrCode size={16} aria-hidden="true"/> QR-Code zeigen</button><button type="button" className="button primary" onClick={() => setS({ art: "scannen" })} data-qr-scannen><Camera size={16} aria-hidden="true"/> QR-Code scannen</button></>;
  return createPortal(<div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && (s.art === "wahl" || s.art === "fertig")) zu(); }}>
    <div className="modal qr-fenster" role="dialog" aria-modal="true" aria-labelledby="qr-titel" data-qr-fenster={s.art}>
      <div className="modal-head"><h2 id="qr-titel">Geräte verbinden</h2><button type="button" className="icon-button" onClick={() => { schluss(); zu(); }} aria-label="Fenster schließen" data-qr-zu><X/></button></div>
      {s.art === "wahl" && <><p className="server-abgleich-stand">Öffne das Fenster auch am anderen Gerät. Eines zeigt, das andere scannt, egal welches.</p><div className="button-row qr-wahl">{knoepfe}</div><button type="button" className="text-button" onClick={tippen} data-qr-tippen>Ohne Kamera: Code eintippen</button></>}
      {s.art === "zeigen" && <><QrBild text={bildText(s.bild)}/><p className="server-abgleich-stand" data-qr-rest>Am anderen Gerät „QR-Code scannen“ tippen. Gilt noch {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")} Minuten.</p></>}
      {s.art === "abgelaufen" && <><p className="server-abgleich-stand" role="status">Der QR-Code ist abgelaufen.</p><div className="button-row"><button type="button" className="button primary" onClick={() => void zeigen()} data-qr-neu>Neuen Code zeigen</button></div></>}
      {s.art === "scannen" && <Scanner satz={s.satz} gelesen={(t) => { const b = bildLesen(t)!; if (b.art !== "akten") { setS({ art: "fehler", satz: "Dieser QR-Code gehört zu einer anderen App." }); return; } if (b.server && !window.confirm(`Dieser QR-Code benutzt einen eigenen Server:\n${b.server}\n\nDamit verbinden?`)) { setS({ art: "wahl" }); return; } void los(b, false); }}/>}
      {(s.art === "trifft" || s.art === "arbeitet") && <p className="server-abgleich-stand" role="status">{s.art === "arbeitet" ? s.satz : "Die Geräte finden sich …"}</p>}
      {s.art === "zahl" && <ZahlFeld name={`„${s.g.du.name}“${fremd(s.g) ? ` (${fremd(s.g)})` : ""}`} fertig={(z) => { if (z === s.g.zahl) void fragen(s.g); else nein(s.g, { art: "fehler", satz: "Die Zahl stimmt nicht. Zur Sicherheit wurde nichts verbunden. Zeig einen neuen QR-Code." }); }} nein={() => nein(s.g, { art: "wahl" })}/>}
      {s.art === "geben" && <><p className="server-abgleich-stand">Was soll „{s.g.du.name}“{fremd(s.g) ? ` (${fremd(s.g)})` : ""} bekommen?</p><div className="button-row qr-wahl">
        {!fremd(s.g) && !s.bei && <button type="button" className="button primary" onClick={() => void geben(s.g, true)} data-qr-alles>{s.g.rolle === "schon" ? "Ja, auch Briefe und Termine" : "Mein Gerät: alles"}</button>}{s.g.rolle !== "schon" && <button type="button" className={`button ${fremd(s.g) || s.bei ? "primary" : "secondary"}`} onClick={() => void geben(s.g, false)} data-qr-nur-geld>Nur Portemonnaie</button>}
        <button type="button" className="button secondary" onClick={() => nein(s.g, { art: "wahl" })} data-qr-nein>Nein</button></div>
        {!fremd(s.g) && !s.bei && <p className="server-abgleich-stand">„Alles“ heißt: Portemonnaie, Briefe, Termine und Notizen. Gehört das Gerät jemand anderem, nimm „Nur Portemonnaie“.{s.aus ? " Briefe, Termine und Notizen werden dann auch hier eingeschaltet. Alle verbundenen Geräte bekommen sie, auch Geräte anderer Personen." : ""}</p>}
        {fremd(s.g) && <p className="server-abgleich-stand">Alle Buchungen stehen dann auch in der anderen App. Briefe, Termine und Notizen gehen nie von App zu App.</p>}
        {s.bei && <p className="server-abgleich-stand" data-qr-bei>Briefe, Termine und Notizen gibt „{s.bei}“ weiter, dort sind sie schon eingeschaltet. Zeig oder scanne den QR-Code dafür mit „{s.bei}“.</p>}</>}
      {s.art === "wartet" && <>{zahl(s.g)}<p className="server-abgleich-stand" role="status" data-qr-wartet>{s.satz}</p></>}
      {s.art === "nehmen" && <><p className="server-abgleich-stand">„{s.g.du.name}“{fremd(s.g) ? ` (${fremd(s.g)})` : ""} teilt mit diesem Gerät: {[s.p.geheim ? "Portemonnaie" : "", s.p.briefe ? "Briefe, Termine und Notizen" : ""].filter(Boolean).join(", ")}. Es geht in beide Richtungen, gelöscht wird nichts.{fremd(s.g) ? ` Alle Buchungen stehen dann auch in der anderen App (${fremd(s.g)}), auf jedem Gerät, das dort verbunden ist.` : ""}{s.p.briefe ? " Alle verbundenen Geräte bekommen dann auch alle Briefe und Einträge von hier, auch Geräte anderer Personen." : ""}</p><p className="server-abgleich-stand"><strong>Hast du eben am „{s.g.du.name}“ diese Zahl eingetippt?</strong></p>{zahl(s.g)}<p className="server-abgleich-stand">Wenn nicht, tippe auf „Nein“: dann hat ein fremdes Gerät den QR-Code gelesen.</p>{s.p.server && <p className="server-abgleich-stand">Über den eigenen Server {s.p.server}.</p>}<div className="button-row"><button type="button" className="button primary" onClick={() => void nehmen(s.g, s.p)} data-qr-ja>Ja, verbinden</button><button type="button" className="button secondary" onClick={() => { const g = s.g; void g.sagen({ satz: `Am „${hiesig()}“ wurde „Nein“ getippt.` }).catch(() => undefined); lauf.current = null; gespraech.current = null; setS({ art: "wahl" }); }} data-qr-nein>Nein</button></div></>}
      {s.art === "fertig" && <><p className="server-abgleich-stand server-verbindung steht" role="status" data-qr-fertig><CircleCheck size={18} aria-hidden="true"/> {s.satz}</p><div className="button-row"><button type="button" className="button primary" onClick={zu} data-qr-ok>Fertig</button></div></>}
      {s.art === "erst" && <><p className="server-abgleich-stand" role="status" data-qr-erst>{s.satz}</p><div className="button-row"><button type="button" className="button primary" onClick={tippen}>Zum Einrichten ›</button></div></>}
      {s.art === "fehler" && <><p className="server-abgleich-stand fehler" role="alert" data-qr-fehler>{s.satz}</p><div className="button-row qr-wahl">{knoepfe}</div></>}
    </div>
  </div>, document.body);
}
