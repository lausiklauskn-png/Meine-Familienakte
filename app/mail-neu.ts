import { useEffect, useState } from "react";

/**
 * Kasten „E-Mails“: ungelesene Mails im Posteingang aller Postfächer (Plan 02.12.2026 P4, gleich wie in der Privaten Akte `mailNeuHolen`).
 * Nur in der Android-App mit dem Postfach von Private Brain (ProMail, IMAP STATUS); beim Start und beim Zurückholen der App, höchstens
 * alle 15 Minuten. Ist das Internet der App aus, lehnt ProMail ab – dann bleibt der Kasten ohne Zahl. Nie eine Meldung, nichts wird geändert.
 */
type ProMail = { accounts: () => Promise<{ items?: Array<{ id: string }> }>; folders: (a: { account: string }) => Promise<{ items?: Array<{ path?: string; unread?: number }> }> };
const stand: { zahl: number | null; zeit: number; laeuft: boolean } = { zahl: null, zeit: 0, laeuft: false };
const EREIGNIS = "familienakte:mail-neu";
/** ⟳ Aktualisieren (Fund 8): sofort nachsehen, ohne die 15 Minuten abzuwarten. */
export async function mailNeuJetzt(): Promise<number | null> { stand.zeit = 0; await holen(); return stand.zahl; }
async function holen() {
  const c = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { ProMail?: Partial<ProMail> } } }).Capacitor, P = c?.Plugins?.ProMail;
  if (!c?.isNativePlatform?.() || typeof P?.accounts !== "function" || typeof P?.folders !== "function") return;
  if (stand.laeuft || Date.now() - stand.zeit < 15 * 60e3) return; stand.laeuft = true; stand.zeit = Date.now();
  try {
    const konten = (await P.accounts())?.items || []; let n = 0, gelesen = 0;
    for (const k of konten) { try { const f = (await P.folders!({ account: k.id }))?.items || []; const ein = f.find((x) => String(x.path || "").toUpperCase() === "INBOX");
      if (ein && Number.isFinite(ein.unread)) { n += ein.unread as number; gelesen++; } } catch { /* dieses Postfach zählt nicht */ } }
    stand.zahl = gelesen ? n : null;
  } catch { stand.zahl = null; } finally { stand.laeuft = false; }
  window.dispatchEvent(new Event(EREIGNIS));
}
export function useMailNeu(): number | null {
  const [zahl, setZahl] = useState(stand.zahl);
  useEffect(() => { const h = () => setZahl(stand.zahl); window.addEventListener(EREIGNIS, h);
    const t = window.setTimeout(() => void holen(), 4000); const sicht = () => { if (document.visibilityState === "visible") void holen(); };
    document.addEventListener("visibilitychange", sicht);
    return () => { window.removeEventListener(EREIGNIS, h); window.clearTimeout(t); document.removeEventListener("visibilitychange", sicht); }; }, []);
  return zahl;
}
