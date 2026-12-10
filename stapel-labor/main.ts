// Stapel-Labor – Start. Die Seite liegt in stapel-labor/, die Bausteine der Akte (pdf.js, pdf-lib, Texterkennung, Briefkopf)
// liegen zwei Ebenen höher (Seite: apps/stapel-labor/) und werden relativ zur Seite gesucht (document.baseURI). Darum zuerst die Basis auf die Akte setzen –
// so lädt das Labor GENAU dieselben Dateien wie die Akte. Eigene Dateien (Manifest, Service Worker) vorher fest verankern.
import "./labor.css";

const hier = new URL("./", location.href);
const manifest = document.querySelector<HTMLLinkElement>("link[data-labor-manifest]");
if (manifest) manifest.href = new URL("manifest.webmanifest", hier).href;
for (const l of document.querySelectorAll<HTMLLinkElement>("link[rel=icon]")) l.href = new URL(l.getAttribute("href") || "", hier).href;
const basis = document.createElement("base");
basis.href = new URL("../../", hier).href;
document.head.prepend(basis);

if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !import.meta.env.DEV) {
  navigator.serviceWorker.register(new URL("sw.js", hier).href, { scope: hier.href }).catch(() => undefined);
}

void import("./labor.ts").then((m) => m.starten(document.getElementById("labor")!, hier.href));
