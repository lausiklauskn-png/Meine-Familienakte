// B8 (HS2 10.12.2026): Bibliothekskarte und Eingangszeile bei 1280 und 360 px.
// Karte: Titel ist ein Link (farbig, unterstrichen) · „Pfad kopieren“ ist ein Symbol rechts an der Pfadzeile (Haken nach dem Kopieren) ·
// Teilen/Drucken/In Workflow PDF öffnen/Ausfüllen stehen in EINER umbrechenden Reihe im Knopfmaß (360 px: höchstens zwei Reihen).
// Suche: Kasten über die ganze Breite, kein Platzhalter abgeschnitten (Bibliothek und oben). Eingangszeile: der Titel teilt seine Zeile
// nur mit dem Stand, „ähnlich wie … in der Akte“ steht in der Unterzeile; die Handlungen eines Eingangs stehen am Handy nebeneinander.
// B8_FOTOS=1 legt Bilder nach docs/vorschau/fa-kleinbloecke/. Alle Namen erfunden.
import path from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { startApp, launchBrowser, DESKTOP, ready, footer, step, soll, summary, collectErrors, ROOT } from "./_harness.mjs";
import { windowStub } from "./_stubs.mjs";
import { karteOeffnen } from "./_bibliothek.mjs";
import { aktionszeilenPruefen } from "./_aktionszeile.mjs";

const FORM = path.join(ROOT, "tests/testdateien/Garantiebeleg_Waschautomat_Lavorix.pdf");
const FOTOS = process.env.B8_FOTOS ? path.join(ROOT, "docs/vorschau/fa-kleinbloecke") : null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const HERKUNFT = "b8b8c3d4e5f60718a1b2c3d4e5f60718";
function pdf(name, zeilen, id) {
  const stream = zeilen.map((z, i) => `BT /F1 12 Tf 50 ${780 - i * 22} Td (${z}) Tj ET`).join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>", `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n"; const off = []; objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /ID [<${id[0]}> <${id[1]}>] >>\nstartxref\n${x}\n%%EOF\n`;
  return { name, mimeType: "application/pdf", buffer: Buffer.from(out, "latin1") };
}
/** Platzhalter passt ganz ins Feld (gemessen mit der Schrift des Feldes). */
const platzhalter = (page, sel) => page.evaluate((s) => {
  const i = document.querySelector(s); if (!i) return { fehlt: s };
  const cs = getComputedStyle(i); const c = document.createElement("canvas").getContext("2d"); c.font = cs.font;
  const platz = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  return { text: i.placeholder, breite: Math.round(c.measureText(i.placeholder).width), platz: Math.round(platz) };
}, sel);

const app = await startApp();
const browser = await launchBrowser();
try {
  for (const breite of [1280, 360]) {
    const page = await (await browser.newContext({ ...DESKTOP, viewport: { width: breite, height: breite === 360 ? 740 : 800 }, serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"] })).newPage();
    page.setDefaultTimeout(25000);
    await page.addInitScript(windowStub);
    const errors = collectErrors(page);
    await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
    const knopfHoehe = await page.evaluate(() => (() => { const c = getComputedStyle(document.documentElement), v = c.getPropertyValue("--knopf-hoehe").trim(); return parseFloat(v) * (v.endsWith("rem") ? parseFloat(c.fontSize) : 1); })()); // Variable steht in rem (wächst mit A··A)
    const zeile = (t) => page.locator(".intake-queue-item", { hasText: t }).first();

    await footer(page, "Eingang");
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([{ name: path.basename(FORM), mimeType: "application/pdf", buffer: readFileSync(FORM) }, pdf("Rundschreiben_Wolkenhaus.pdf", ["Rundschreiben Wolkenhaus Dezember (erfunden)", "Hausverwaltung Pustelblume"], [HERKUNFT, "11112222333344445555666677778888"])]);
    for (const t of ["Garantiebeleg", "Rundschreiben"]) {
      await zeile(t).locator("[data-eingang-stand]:not(:has-text('läuft'))").waitFor({ timeout: 30000 });
      if (!(await zeile(t).locator("button", { hasText: "Zuordnung prüfen" }).isVisible())) await zeile(t).locator("[data-eingang-zeile]").click();
      await zeile(t).locator("button", { hasText: "Zuordnung prüfen" }).click();
      await page.locator(".intake-modal button[type=submit]").click();
      await page.locator(".intake-modal").waitFor({ state: "detached", timeout: 20000 });
    }
    // Neue Fassung derselben PDF (gleiche Herkunft) mit langem Namen → „ähnlich wie „Rundschreiben …“ in der Akte“
    await page.locator(".central-intake input[type=file]:not([accept])").setInputFiles([pdf("Rundschreiben_Wolkenhaus_Januar_Gemeinschaftsflaeche_Sammelmitteilung_Hausverwaltung.pdf", ["Rundschreiben Wolkenhaus Januar (erfunden)"], [HERKUNFT, "99998888777766665555444433332222"])]);
    const neu = zeile("Januar");
    await neu.locator("[data-aehnlich]").waitFor({ state: "attached", timeout: 30000 });

    await step(`${breite} px Eingangszeile: Titel hat seine Zeile für sich; Stand und „ähnlich wie …“ in der Unterzeile, nichts über dem Rand`, async () => {
      if (await neu.getAttribute("data-eingang-auf") === "ja") await neu.locator("[data-eingang-zeile]").click();
      const m = await neu.evaluate((el) => {
        const r = (e) => e.getBoundingClientRect(); const z = el.querySelector(".queue-zeile");
        const titel = r(z.querySelector(".queue-zeile-titel")), stand = r(z.querySelector("[data-eingang-stand]")), aehnlich = r(z.querySelector("[data-aehnlich]")), zr = r(z);
        const ueber = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const schilder = [...z.querySelectorAll(".badge")].map(r);
        const funde = schilder.flatMap((a, i) => schilder.slice(i + 1).filter((b) => ueber(a, b)).map(() => "Schild über Schild")).concat(schilder.filter((s) => s.right > zr.right + 1 || s.left < zr.left - 1).map(() => "Schild über dem Rand"));
        return { titelBreite: Math.round(titel.width), zeile: Math.round(zr.width), aehnlichUnten: aehnlich.top >= titel.bottom - 1, standNeben: stand.top < titel.bottom - 1 && stand.bottom > titel.top + 1, standUnter: stand.top >= titel.bottom - 1, funde, seitlich: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      const titelOk = m.titelBreite >= m.zeile * 0.8 && m.standUnter; // Klaus 10.12.: Titel zuerst, alles andere in einer Unterzeile
      if (FOTOS) { await neu.evaluate((e) => e.scrollIntoView({ block: "center" })); await neu.screenshot({ path: path.join(FOTOS, `b8-eingangszeile-${breite}.png`) }); }
      return soll(titelOk && m.aehnlichUnten && !m.funde.length && !m.seitlich, m) && `Titel ${m.titelBreite} von ${m.zeile} px, „ähnlich“ darunter`;
    });
    await step(`${breite} px Eingangskarte aufgeklappt (Klaus 10.12. über HS2): EINE Aktionszeile, Titel ≤ 2 Zeilen, „ähnlich“ nur einmal, Erklärungen hinter ⓘ, Karte am Handy ≤ 40 % der Höhe`, async () => {
      await neu.locator("[data-eingang-zeile]").click();
      await neu.locator("[data-aktionszeile]").waitFor();
      const m = await neu.evaluate((el) => {
        const z = el.querySelector("[data-aktionszeile]"), zr = z.getBoundingClientRect();
        const knoepfe = [...z.querySelectorAll("button")].filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.getAttribute("aria-label"));
        const t = el.querySelector(".queue-zeile-titel"), zeilenTitel = Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight));
        const offen = [...el.querySelectorAll(".queue-details p")].filter((p) => p.offsetParent && !p.querySelector("button") && !p.matches(".queue-warning, .form-error, .queue-herkunft, .frist-nicht-pruefbar")).map((p) => p.textContent.trim().slice(0, 40)); // sichtbar bleibt nur, was zu tun ist oder fehlt
        const aehnlich = [...el.querySelectorAll("[data-aehnlich], [data-aehnlich-block]")].filter((e) => e.offsetParent).length;
        return { knoepfe, zeileH: Math.round(zr.height), zeilenTitel, offen, aehnlich, hoehe: Math.round(el.getBoundingClientRect().height), fenster: innerHeight };
      });
      const p = await aktionszeilenPruefen(page, `[id="${await neu.getAttribute("id")}"]`);
      if (process.env.B8_DEBUG) console.log(JSON.stringify(p));
      if (FOTOS) { await neu.evaluate((e) => e.scrollIntoView({ block: "center" })); await neu.screenshot({ path: path.join(FOTOS, `b8-eingang-auf-${breite}.png`) }); }
      const handy = breite === 360;
      const knoepfeOk = handy ? m.knoepfe.includes("Mehr") && m.knoepfe.includes("Prüfen") && !m.knoepfe.includes("Zurückstellen") : ["Zuordnung prüfen", "Zurückstellen", "An KI", "Beide behalten"].every((k) => m.knoepfe.includes(k));
      return soll(!p.funde.length && m.zeileH <= 40 && m.zeilenTitel <= 2 && m.aehnlich === 1 && !m.offen.length && knoepfeOk && (!handy || m.hoehe <= m.fenster * 0.4), { ...m, p }) && `Karte ${m.hoehe} px (${Math.round(100 * m.hoehe / m.fenster)} %) · ${m.knoepfe.join(" · ")}`;
    });
    await step(`${breite} px Eingangskarte: ⓘ zeigt die Erklärungen vollständig (Name, Lesestand, „Ähnlich wie …“)`, async () => {
      await neu.locator("[data-eingang-erklaer-knopf]").click();
      const t = await neu.locator("[data-eingang-erklaerung]").innerText();
      await neu.locator("[data-eingang-erklaer-knopf]").click();
      await neu.locator("[data-eingang-zeile]").click();
      return soll(/Name:.*Gemeinschaftsflaeche/s.test(t) && /Inhalt wurde|gelesen/.test(t) && /Ähnlich wie „Rundschreiben Wolkenhaus“/.test(t), t) && t.replace(/\s+/g, " ").slice(0, 120);
    });
    await step(`${breite} px Gegenprobe der Aktionszeilen-Probe: ein absichtlich fetter Knopf wird erkannt`, async () => {
      await neu.locator("[data-eingang-zeile]").click(); await neu.locator("[data-aktionszeile]").waitFor();
      await neu.evaluate((el) => { const b = document.createElement("button"); b.className = "button secondary"; b.textContent = "Ein absichtlich fetter Testknopf mit viel Text"; b.style.minWidth = "180px"; b.dataset.testFett = "1"; el.querySelector("[data-aktionszeile]").append(b); });
      const p = await aktionszeilenPruefen(page);
      await neu.evaluate((el) => el.querySelector("[data-test-fett]")?.remove());
      await neu.locator("[data-eingang-zeile]").click();
      return soll(breite === 360 ? p.funde.length > 0 : true, p) && (breite === 360 ? `erkannt: ${p.funde.join(" · ")}` : "1280 px: keine Grenze (Text sichtbar)");
    });

    await footer(page, "Dokumentenbibliothek");
    await step(`${breite} px Suche: Kasten über die ganze Breite, Platzhalter der Bibliothekssuche nicht abgeschnitten`, async () => {
      const b = await page.evaluate(() => { const k = document.querySelector("[data-bibliothek-suche]"); const f = document.querySelector("#bibliothek-suche").closest("[data-such-feld]"); return { kasten: Math.round(k.getBoundingClientRect().width), feld: Math.round(f.getBoundingClientRect().width) }; });
      const unten = await platzhalter(page, "#bibliothek-suche"); // obere Suchzeile gehört dem Hauptstrang (B13)
      if (FOTOS) await page.locator("[data-bibliothek-suche]").first().screenshot({ path: path.join(FOTOS, `b8-suche-${breite}.png`) });
      const breitOk = b.feld >= b.kasten * (breite === 1280 ? 0.6 : 0.8);
      const langOk = breite !== 1280 || /Aktenzeichen/.test(unten.text) && /Dateiname/.test(unten.text);
      return soll(breitOk && langOk && unten.breite <= unten.platz, { b, unten }) && `Feld ${b.feld} von ${b.kasten} px · „${unten.text}“`;
    });

    const karte = await karteOeffnen(page, "Garantiebeleg", { text: /Garantiebeleg/ });
    await karte.locator(breite === 360 ? "[data-aktion-mehr]" : "[data-af-oeffnen]").waitFor({ timeout: 20000 }); // am Handy steht „Ausfüllen“ unter „⋯ Mehr“
    await step(`${breite} px Karte: Titel ist ein Link (farbig, unterstrichen)`, async () => {
      const m = await karte.locator(".library-document-title").evaluate((t) => { const cs = getComputedStyle(t), p = getComputedStyle(t.closest(".library-document-copy")); return { farbe: cs.color, text: p.color, strich: cs.textDecorationLine }; });
      return soll(m.farbe !== m.text && /underline/.test(m.strich), m) && `${m.farbe}, ${m.strich}`;
    });
    await step(`${breite} px Karte (Klaus 10.12.): Bereich/Art als kleine Links statt großer Schilder, Datum·Stand·Datei in EINER Zeile, Pfad höchstens 2 Zeilen (ganz hinter ⓘ), Bereich/Art nicht noch einmal im Text`, async () => {
      const m = await karte.evaluate((k) => {
        const zeilen = (e) => e ? Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || "16")) : 0;
        const kicker = [...k.querySelectorAll(".library-document-kicker button")].map((b) => { const cs = getComputedStyle(b); return { h: Math.round(b.getBoundingClientRect().height), gross: cs.textTransform, rand: cs.borderTopWidth, schrift: parseFloat(cs.fontSize), strich: cs.textDecorationLine }; });
        const pfad = k.querySelector("[data-datei-ort-pfad]"), kopier = k.querySelector("[data-datei-ort-kopieren]").getBoundingClientRect(), pr = pfad.getBoundingClientRect();
        const meta = k.querySelector(".library-document-meta"); const mitten = [...meta.children].filter((c) => c.offsetParent).map((c) => { const r = c.getBoundingClientRect(); return (r.top + r.bottom) / 2; }); const metaTops = { size: Math.max(...mitten) - Math.min(...mitten) <= 8 ? 1 : 2 };
        const text = k.querySelector(".library-beschreibung")?.textContent || "";
        return { kicker, pfadZeilen: zeilen(pfad), pfadMitKopie: kopier.top < pr.bottom && kopier.bottom > pr.top, metaZeilen: metaTops.size, doppelt: /Lebensbereich:|Dokumentart:/.test(text), hoehe: Math.round(k.getBoundingClientRect().height) };
      });
      const kickerOk = m.kicker.length >= 2 && m.kicker.every((x) => x.gross === "none" && x.rand === "0px" && x.schrift <= 13 && x.h <= 22 && /underline/.test(x.strich));
      return soll(kickerOk && m.pfadZeilen <= 2 && m.pfadMitKopie && m.metaZeilen === 1 && !m.doppelt, m) && `Karte ${m.hoehe} px hoch · Pfad 1 Zeile · Bereich/Art klein`;
    });
    await step(`${breite} px Karte: „Pfad kopieren“ ist ein Symbol rechts an der Pfadzeile; nach dem Tipp Haken und Pfad in der Zwischenablage`, async () => {
      const m = await karte.evaluate((k) => { const p = k.querySelector("[data-datei-ort-pfad]").getBoundingClientRect(), b = k.querySelector("[data-datei-ort-kopieren]"), r = b.getBoundingClientRect(); return { rechts: r.left >= p.right - 1, gleicheZeile: r.top < p.bottom && r.bottom > p.top, text: b.textContent.trim(), name: b.getAttribute("aria-label"), h: Math.round(r.height), w: Math.round(r.width) }; });
      await karte.locator("[data-datei-ort-kopieren]").click();
      await karte.locator("[data-datei-ort-kopieren] .lucide-check").waitFor({ timeout: 5000 });
      const kopie = await page.evaluate(() => navigator.clipboard.readText());
      return soll(m.rechts && m.gleicheZeile && !m.text && m.name === "Pfad kopieren" && Math.abs(m.h - knopfHoehe) <= 1 && /Garantiebeleg/.test(kopie), { m, kopie }) && `Symbol ${m.w}×${m.h} px rechts vom Pfad`;
    });
    await step(`${breite} px Dokumentkarte: EINE Aktionszeile – am Handy Teilen/Drucken als Symbol (aria-label), In Workflow PDF/Ausfüllen unter „⋯ Mehr“; ab 601 px mit Text`, async () => {
      const m = await karte.evaluate((k) => { const z = k.querySelector("[data-aktionszeile]"); return { h: Math.round(z.getBoundingClientRect().height), knoepfe: [...z.querySelectorAll("button")].filter((b) => b.offsetParent).map((b) => ({ t: b.textContent.trim(), name: b.getAttribute("aria-label") })) }; });
      const p = await aktionszeilenPruefen(page, "[data-bibliothek-liste]");
      if (FOTOS) { await karte.evaluate((e) => e.scrollIntoView({ block: "center" })); await karte.screenshot({ path: path.join(FOTOS, `b8-karte-${breite}.png`) }); }
      const namen = m.knoepfe.map((b) => b.t || b.name);
      let ok;
      if (breite === 360) {
        await karte.locator("[data-aktion-mehr]").click();
        const menue = await karte.locator(".mehr-liste").innerText();
        await karte.locator("[data-aktion-mehr]").click();
        ok = m.h <= 40 && ["Teilen", "Drucken", "Mehr"].every((n) => namen.includes(n)) && m.knoepfe.filter((b) => b.name).every((b) => !b.t) && /In Workflow PDF öffnen/.test(menue) && /Ausfüllen/.test(menue);
      } else ok = ["Teilen", "Drucken", "In Workflow PDF öffnen", "Ausfüllen"].every((n) => namen.includes(n)) && m.h <= 40;
      return soll(ok && !p.funde.length, { m, p }) && `${namen.join(" · ")} · Zeile ${m.h} px`;
    });
    await step(`${breite} px: keine Fehler auf der Seite`, async () => soll(!errors.length, errors.slice(0, 3)));
  }
} finally { await browser.close(); await app.stop(); }
process.exit(summary("B8 Bibliothek und Eingangszeile"));
