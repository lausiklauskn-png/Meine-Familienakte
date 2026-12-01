// ✦ „Direkt mit Claude“ – „Gibt es Post?“ (Stufe V1) an der Beispielfamilie: drei erfundene Dateien kommen in den Eingang,
// Claude sieht mit post_nachsehen nach und schlägt je Eingang etwas vor. Die App zeigt Karten; erst der Tipp legt ab oder
// sortiert aus. Anthropic ist gestellt (_claude.mjs). Was im Eingang steht, liest die Probe aus dem Speicher der App.
import { startApp, launchBrowser, DESKTOP, ready, step, summary, collectErrors, internetAn, soll } from "./_harness.mjs";
import { SCHLUESSEL, antwort, text, ruf, letztesErgebnis, anthropicStellen } from "./_claude.mjs";

const ECHT = ["Mara", "Testfeld", "Lindenweg 12", "0170 1234567", "KD-2024-118833"];

const app = await startApp();
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ ...DESKTOP });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errors = collectErrors(page);
  const buch = await anthropicStellen(page);
  await page.goto(app.base, { waitUntil: "networkidle" }); await ready(page);
  await internetAn(page);
  const fenster = page.locator("[data-claude]");
  const fertig = async () => { await fenster.locator("[data-claude-senden]").waitFor(); };
  const fragen = async (t) => { await fenster.locator("[data-claude-frage-feld]").fill(t); await fenster.locator("[data-claude-senden]").click(); };
  const karte = (nr) => fenster.locator(`[data-claude-vorschlag="${nr}"]`);
  const standVon = (nr) => karte(nr).getAttribute("data-claude-vorschlag-stand");
  const eingang = () => page.evaluate(() => new Promise((ok, nein) => { const r = indexedDB.open("FamilienakteStapel1"); r.onerror = () => nein(r.error);
    r.onsuccess = () => { const db = r.result; const t = db.transaction("eingang"); const a = t.objectStore("eingang").getAll(); t.oncomplete = () => { db.close(); ok(a.result.map((e) => ({ name: e.file?.name || e.name, status: e.status, doc: e.savedDocumentId || null }))); }; }; }));
  const von = async (name) => (await eingang()).find((e) => e.name === name);
  const kennung = (ergebnis, titel) => (ergebnis.match(new RegExp(`<daten quelle="(P\\d+)" art="post">\\nTitel: [^\\n]*${titel}`)) || [])[1];
  let gezeigt = "", bereich = "";
  /** Bilder für docs/vorschau (nur mit BILDER=<Ordner>): das ✦-Fenster oder die ganze Seite. */
  const bild = async (name, ganz = false) => { if (!process.env.BILDER) return; await page.waitForTimeout(300); await (ganz ? page : page.locator(".ki-fliegend")).screenshot({ path: `${process.env.BILDER}/${name}.png` }); };

  await step("Drei Dateien kommen in den Eingang (Rechnung, Werbung, Befund)", async () => {
    await page.evaluate(() => {
      const datei = (name, inhalt) => new File([inhalt], name, { type: "text/plain" });
      window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: [
        datei("Stromabschlag.txt", "Stadtwerke Beispielstadt GmbH · Abschlagsrechnung Strom\nAn Mara Testfeld, Lindenweg 12, 12345 Musterstadt\nKundennummer KD-2024-118833\nBitte zahlen Sie 84,00 € bis 15.01.2027.\nRückruf 0170 1234567."),
        datei("Rabattwoche.txt", "Nur diese Woche: 20 Prozent Rabatt auf alle Gartenmöbel. Jetzt zugreifen! Ihr Möbelhaus Beispielstadt."),
        datei("Befund_Orthopaedie.txt", "Arztbrief · Befund Orthopädie\nDiagnose: Schulterprellung. Krankschreibung für zwei Wochen. Praxis Dr. Beispiel."),
      ] } }));
    });
    let e = [];
    for (let i = 0; i < 120; i++) { e = await eingang(); if (e.length >= 3 && e.every((x) => x.status !== "Analyse läuft" && x.status !== "Neu")) break; await page.waitForTimeout(500); }
    return soll(e.length === 3 && e.every((x) => !x.doc), e) && e.map((x) => `${x.name}: ${x.status}`).join(" · ");
  });

  await step("✦ › Direkt mit Claude; der kurze Weg „Gibt es Post?“ steht über der Eingabe", async () => {
    await page.locator(".ki-fab").click(); await page.locator("[data-ki-weg-knopf=claude]").click();
    await fenster.locator("[data-claude-schluessel]").fill(SCHLUESSEL); await fenster.locator("[data-claude-schluessel-speichern]").click();
    await page.locator("[data-claude-bereit]").waitFor();
    return soll(await fenster.locator('[data-claude-kurz="post"]').isVisible(), "kurzer Weg fehlt");
  });

  await step("„Gibt es Post?“: Claude bekommt den Eingang durch die Maske, den Befund nur als gesperrt – und schlägt zwei Karten vor", async () => {
    buch.drehbuch = (body, n) => {
      if (n === 1) return antwort([ruf("post_nachsehen", {})], "tool_use");
      if (n === 2) {
        gezeigt = letztesErgebnis(body);
        // Der Bereich, den die App für die Rechnung selbst vermutet (steht beim Eingang).
        bereich = ((gezeigt.match(/Titel: [^\n]*Stromabschlag[\s\S]*?\nvermutet: ([^\n]+)/) || [])[1] || "").trim();
        return antwort([
          ruf("post_vorschlagen", { kennung: kennung(gezeigt, "Stromabschlag") || "P99", was: "ablegen", bereich, person: "", frist_titel: "Abschlag bezahlen", frist_datum: "2027-01-15" }),
          ruf("post_vorschlagen", { kennung: kennung(gezeigt, "Rabattwoche") || "P98", was: "aussortieren", bereich: "", person: "", frist_titel: "", frist_datum: "" }),
        ], "tool_use");
      }
      return antwort([text("Drei Eingänge warten. Ich schlage vor: die Stromrechnung ablegen, die Werbung aussortieren. Der dritte ist geschützt, den siehst du dir selbst an.")]);
    };
    await fenster.locator('[data-claude-kurz="post"]').click(); await fertig();
    soll((await fenster.locator("[data-claude-du]").last().innerText()).trim() === "Gibt es Post?", "Frage");
    if (process.env.ZEIG) console.log("GEZEIGT>>>\n" + gezeigt + "\n<<<");
    soll(/Titel: Eingang\nwartet im Eingang: 3/.test(gezeigt) && /\nbereiche: /.test(gezeigt) && /<daten quelle="P\d" art="post">\nTitel: [^\n]*Stromabschlag/.test(gezeigt) && /\nauszug: Stadtwerke/.test(gezeigt) && /\nauszug: Nur diese Woche/.test(gezeigt) && /\nfrist \(vermutet\): 15\.01\.2027\n/.test(gezeigt) && bereich, gezeigt.slice(0, 900));
    const hinaus = JSON.stringify(buch.anfragen.map((a) => a.body.messages));
    soll(!ECHT.some((g) => hinaus.includes(g)), "im Klartext hinaus: " + ECHT.filter((g) => hinaus.includes(g)).join(", "));
    soll(/<gesperrt quelle="P\d">Gesundheit oder besonders geschützt/.test(gezeigt) && !/Schulterprellung|Orthop/.test(hinaus), "Befund nicht gesperrt");
    await karte("V2").waitFor();
    const k1 = await karte("V1").innerText(), k2 = await karte("V2").innerText();
    soll(/VORSCHLAG · EINGANG ABLEGEN/i.test(k1) && k1.includes("Stromabschlag") && k1.includes(bereich) && /Abschlag bezahlen/.test(k1) && /15\.01\.2027/.test(k1), k1);
    soll(/VORSCHLAG · EINGANG AUSSORTIEREN/i.test(k2) && /nicht gelöscht/.test(k2), k2);
    const spur = await fenster.locator("[data-claude-spur]").last().innerText();
    soll(/2 Eingänge/.test(spur), spur);
    await karte("V1").scrollIntoViewIfNeeded(); await bild("13-post-karten");
    const e = await eingang();
    return soll(e.every((x) => !x.doc && x.status !== "Übernommen" && x.status !== "Nicht übernommen"), e) && "ohne Tipp ist nichts geschehen";
  });

  await step("Für den geschützten Eingang nimmt die App keinen Vorschlag an", async () => {
    const gesperrt = (gezeigt.match(/<gesperrt quelle="(P\d+)">/) || [])[1];
    const vorher = buch.anfragen.length;
    buch.drehbuch = (body, n) => (n === vorher + 1 ? antwort([ruf("post_vorschlagen", { kennung: gesperrt, was: "aussortieren", bereich: "", person: "", frist_titel: "", frist_datum: "" })], "tool_use") : antwort([text("Den sehe ich mir nicht an.")]));
    await fragen("Und den dritten?"); await fertig();
    const r = letztesErgebnis(buch.anfragen[vorher + 1].body);
    soll(/^Nicht möglich: Gesundheit oder besonders geschützt/.test(r), r);
    return soll((await fenster.locator("[data-claude-vorschlag]").count()) === 2, "dritte Karte");
  });

  await step("„Alle 2 Eingänge bestätigen“: die Rechnung liegt in der Akte, die Werbung ist aussortiert, der Befund wartet weiter", async () => {
    const alle = fenster.locator("[data-claude-alle-ja]");
    soll(/Alle 2 Eingänge bestätigen/.test(await alle.innerText()), await alle.innerText());
    await alle.click();
    await fenster.locator('[data-claude-vorschlag="V1"][data-claude-vorschlag-stand="getan"]').waitFor({ timeout: 60000 });
    await fenster.locator('[data-claude-vorschlag="V2"][data-claude-vorschlag-stand="getan"]').waitFor({ timeout: 60000 });
    const strom = await von("Stromabschlag.txt"), werbung = await von("Rabattwoche.txt"), befund = await von("Befund_Orthopaedie.txt");
    soll(strom.status === "Übernommen" && strom.doc && werbung.status === "Nicht übernommen" && !werbung.doc && !befund.doc && befund.status !== "Übernommen" && befund.status !== "Nicht übernommen", { strom, werbung, befund });
    const k1 = await karte("V1").innerText(), k2 = await karte("V2").innerText();
    soll(/ERLEDIGT · EINGANG ABLEGEN/i.test(k1) && k1.includes(`Liegt in der Akte unter „${bereich}“`) && /Aussortiert\. Die Datei wurde nicht gelöscht/.test(k2), k1 + k2);
    await karte("V1").scrollIntoViewIfNeeded(); await bild("14-post-bestaetigt");
    return soll((await fenster.locator("[data-claude-alle-ja]").count()) === 0, "Sammelknopf noch da");
  });

  await step("Die abgelegte Rechnung steht im Bereich und trägt die Frist; Claude findet sie über seine Suche", async () => {
    const vorher = buch.anfragen.length;
    buch.drehbuch = (body, n) => (n === vorher + 1 ? antwort([ruf("suchen", { frage: "Stadtwerke Abschlagsrechnung" }), ruf("suchen", { frage: "Abschlag bezahlen" })], "tool_use") : antwort([text("Nachgesehen.")]));
    await fragen("Liegt die Stromrechnung jetzt in der Akte?"); await fertig();
    const r = letztesErgebnis(buch.anfragen[vorher + 1].body);
    if (process.env.ZEIG) console.log("SUCHE>>>\n" + r + "\n<<<");
    const fest = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    soll(new RegExp(`<daten quelle="U\\d+" art="treffer">\\nTitel: [^\\n]*Stadtwerke[^\\n]*\\nBereich: ${fest(bereich)} · [^\\n]*Von Claude vorgeschlagen, bestätigt`).test(r), r.slice(0, 500));
    soll(/art="eintrag">\nTitel: Frist: [^\n]*\n[^\n]*fällig 15\.01\.2027/.test(r), "Frist fehlt: " + r.slice(-600));
    const lage = String(buch.anfragen[vorher].body.messages.at(-1).content);
    return soll(/V1 bestätigt, V2 bestätigt/.test(lage), lage.slice(0, 300));
  });

  await step("Rückgängig am Aussortierten: der Eingang wartet wieder; Ablegen hat kein Rückgängig", async () => {
    soll((await karte("V1").locator("[data-claude-vorschlag-zurueck]").count()) === 0, "Rückgängig am Abgelegten");
    await karte("V2").locator("[data-claude-vorschlag-zurueck]").click();
    await fenster.locator('[data-claude-vorschlag="V2"][data-claude-vorschlag-stand="zurueck"]').waitFor();
    const werbung = await von("Rabattwoche.txt");
    return soll(werbung.status !== "Nicht übernommen" && !werbung.doc, werbung) && werbung.status;
  });

  await step("Protokoll: Eingänge gezeigt, Vorschläge und was bestätigt wurde", async () => {
    await fenster.locator("[data-claude-protokoll] > summary").click();
    await fenster.locator("details.cl-frueher > summary").click();
    const t = await fenster.locator("[data-claude-protokoll]").innerText();
    return soll(/Vorschläge: \d/.test(t), t.slice(0, 400));
  });

  await step("Keine Seitenfehler", async () => !errors.filter((e) => !/favicon|ERR_|net::/i.test(e)).length || soll(false, errors.slice(0, 3).join(" | ")));
} finally { await browser.close(); await app.stop(); }
process.exit(summary("Direkt mit Claude – Gibt es Post? (V1)"));
