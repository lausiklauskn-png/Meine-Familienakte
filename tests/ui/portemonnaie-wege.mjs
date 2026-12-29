// Wege im Portemonnaie für die Proben (2.28.150): vorn steht das Geld, alles zum Einstellen hinter ☰. Ein zweiter Tipp klappt zu, darum wird vorher nachgesehen.
const offen = async (p, wo) => (await p.locator(wo).first().getAttribute("aria-expanded")) === "true";
/** Reiter (uebersicht, buchungen, einkaeufe) oder hinter ☰ (konto) mit einer Karte (konto, bank, gleich, liste, hinaus) */
export const reiterAuf = async (p, f, karte = "") => { const z = `[data-a=pm-fach][data-f=${f}]`; if (!(await offen(p, z))) await p.locator(z).click(); if (karte) { const m = `[data-a=hb-menue][data-m=${karte}]`; if (!(await offen(p, m))) await p.locator(m).click(); } };
export const formularAuf = async (p) => { if (!(await p.locator("form[data-form=posten]").count())) await p.locator("[data-a=hb-eintragen]").click(); };
export const klappAuf = async (p, k) => { const z = `[data-a=hb-klapp][data-k=${k}]`; if (!(await offen(p, z))) await p.locator(z).click(); };
/** Fragt das Portemonnaie noch „Womit fängst du an?“, bleibt es dabei; sonst zum Reiter oder zur Karte. */
export const hin = async (p, f, karte) => { await p.locator(".pm-monat").waitFor(); if (f && await p.locator(".hb-oben").count()) await reiterAuf(p, f, karte); };
