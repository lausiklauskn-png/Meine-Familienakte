// B2 (HS2 10.12.2026): Gesperrte Knöpfe im Scanner („PDF erstellen“, „Teilen“ …) sagen hinter einem ⓘ, warum sie gesperrt sind.
// Der Scanner (public/wfpdf/scanner.js) ist byte-gleich aus Workflow PDF und zeichnet seinen Fuß bei jeder Änderung neu – darum hängt
// dieser Klebstoff das ⓘ nach jedem Neuzeichnen wieder an. Ohne gesperrten Knopf kein ⓘ.

export const SCAN_GESPERRT_TEXT = "Erst eine Seite aufnehmen – mit „Kamera“ oder „Aus der Galerie“. Danach lassen sich PDF erstellen, Teilen und Herunterladen tippen.";

let beobachter: MutationObserver | null = null;

function anhaengen(fuss: Element) {
  const leiste = fuss.querySelector(".scan-aktionen");
  if (!leiste) return;
  const gesperrt = !!leiste.querySelector(".knopf:disabled");
  const da = leiste.querySelector("[data-scan-gesperrt-info]");
  if (!gesperrt) { da?.remove(); leiste.querySelector("[data-scan-gesperrt-text]")?.remove(); return; }
  if (da) return;
  const knopf = document.createElement("button");
  knopf.type = "button"; knopf.className = "scan-info"; knopf.textContent = "ⓘ";
  knopf.setAttribute("aria-label", "Warum gesperrt?"); knopf.setAttribute("aria-expanded", "false");
  knopf.dataset.scanGesperrtInfo = "";
  knopf.onclick = () => {
    const offen = leiste.querySelector("[data-scan-gesperrt-text]");
    if (offen) { offen.remove(); knopf.setAttribute("aria-expanded", "false"); return; }
    const p = document.createElement("p");
    p.className = "scan-info-text"; p.dataset.scanGesperrtText = ""; p.textContent = SCAN_GESPERRT_TEXT;
    leiste.appendChild(p); knopf.setAttribute("aria-expanded", "true");
  };
  leiste.appendChild(knopf);
}

/** Nach `WFP.Scanner.oeffnen` aufrufen; beobachtet den Fuß des offenen Scanners, bis er geschlossen wird. */
export function scanHinweisAnbinden() {
  if ((window as Window & { __scanHinweisAus?: boolean }).__scanHinweisAus) return;   // nur für die Gegenprobe
  beobachter?.disconnect();
  const scan = document.querySelector(".scan");
  const fuss = scan?.querySelector("[data-fuss]");
  if (!scan || !fuss) return;
  anhaengen(fuss);
  beobachter = new MutationObserver(() => {
    if (!scan.isConnected) { beobachter?.disconnect(); beobachter = null; return; }
    anhaengen(fuss);
  });
  beobachter.observe(fuss, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
}
