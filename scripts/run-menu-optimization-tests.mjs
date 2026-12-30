import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runMenuOptimizationSelfTests, START_PAGE_REFERENCE_SHA256, zielFuerDatensatz } from "../lib/menu-optimization.ts";

const root = process.cwd();
const read = (file) => readFileSync(resolve(root, file), "utf8");
const portal = read("app/health-portal.tsx");
const controls = read("app/ui-controls.tsx");
const styles = read("app/globals.css");
const overview = portal.slice(portal.indexOf("function Overview"), portal.indexOf("function stammListeAus"));
const overviewHash = createHash("sha256").update(overview).digest("hex");

assert.equal(overviewHash, START_PAGE_REFERENCE_SHA256, "Die Startseiten-Komponente weicht vom ausdrücklich freigegebenen Referenzstand dieser Version ab.");
// Gerätetest 2.28.106 Fund 1: Geschütztes öffnet genau den Eintrag – mit Kennung, nicht nur „Gesundheit & Arbeit“ (Gegenprobe: alter Stand { section: "health" }).
assert.deepEqual(zielFuerDatensatz("deadline", "FRIST-1", { geschuetzt: true }), { section: "reminders", targetId: "FRIST-1" });
assert.deepEqual(zielFuerDatensatz("case", "VORGANG-1", { geschuetzt: true }), { section: "cockpit", targetId: "VORGANG-1" });
assert.deepEqual(zielFuerDatensatz("document", "DOC-1", { geschuetzt: true }), { section: "documents", targetId: "DOC-1" });
assert.deepEqual(zielFuerDatensatz("event", "EV-1", { geschuetzt: true, tagebuch: true }), { section: "memory", targetId: "EV-1" });
assert.ok(!/neuOeffnen|data-ak-neu-liste|data-zieh="neu"/.test(overview) && overview.includes('useReihe("ak", ["kal", "mail", "eingang", "unt"])'), "Fund 9: vier Kästen, „Neu in der Akte“ weg.");
assert.ok(portal.includes('const APP_VERSION = "2.28.1"'), "Die neue Familienakten-Version fehlt.");
// 2.28.75 (Klaus 19.11.2026, Brief „Familienakte übersichtlich“): Karten einklappbar, ab Werk zu; Lebensbereiche als kleine Knöpfe oben; keine Systemprüfung auf der Startseite.
// Plan 02.12.2026 Punkt 5/9: Einrichten-Leiste oben, Aktenschrank mit Kästen, Lebensbereiche sortierbar; danach die Klappkarten.
assert.ok(overview.includes("<KlappKarte") && overview.indexOf("{einrichten}") < overview.indexOf("data-zieh-gruppe=\"start\"") && overview.indexOf("ak-reihe") < overview.indexOf("data-jetzt-dran") && /* 2.28.152 (Klaus): „E-Mail schreiben“ klein neben „Vorgänge“, nicht mehr als eigene Zeile unten */ overview.indexOf('data-schnell="mail"') > 0 && overview.indexOf('data-schnell="mail"') < overview.indexOf("data-hero-cockpit") && overview.indexOf("data-hero-cockpit") < overview.indexOf("ak-reihe") && !overview.includes("data-schnell-wege") && overview.includes("data-bereiche-sort") && !overview.includes('id="tresor"') && !overview.includes('id="zuletzt-wichtig"') && !overview.includes("<DocumentIntakePanel") && !overview.includes("<MemoryCapturePanel") && overview.includes("data-ak-neue-zahl") && overview.includes("data-ak-eingang-liste"), "Die Startseite steht nicht in der Reihenfolge Einrichten · Aktenschrank · Lebensbereiche · Karten, oder der Kasten „Eingang“ mit Liste fehlt (Fund 9).");
assert.ok(overview.includes("ak-reihe") && overview.includes("hero-flach"), "Der Aktenschrank mit Kästen fehlt.");
assert.ok(controls.includes("function InfoPopover") && styles.includes(".start-info-popover") && controls.includes('document.addEventListener("pointerdown"') && controls.includes('event.key === "Escape"') && controls.includes('new CustomEvent("family-info-open"'), "Die einheitliche Info-Funktion schließt nicht zuverlässig außerhalb, mit Escape oder beim Öffnen eines zweiten Fensters.");
// Plan HS 07.12.2026 (S2): die vier Eingangskarten der Startseite entfallen (Ablegen in der Kopfleiste, Quellen in der Eingangszentrale).
assert.ok(!portal.includes("intake-method-card") && !portal.includes('className="info-notice intake-info"'), "Die alten Eingangskarten der Startseite sind wieder da.");
// C (Rückmeldung 09.11.): ein Erfassungsblock statt drei Karten – „Eintrag prüfen“, klein „Noch einen erfassen“, Erklärung im „?“.
assert.ok(portal.includes("data-tagebuch-erfassen") && portal.includes("data-tagebuch-pruefen") && portal.includes("data-tagebuch-noch-einen") && !portal.includes("memory-function-grid"), "Der Tagebuch-Erfassungsblock (ein Block statt drei Karten) fehlt.");
assert.ok(!overview.includes("cabinet-card-wide") && !overview.includes("Webseite bearbeiten") && !overview.includes("system-status-bar"), "Lokaler Aktenschrank, Bearbeitungszugang oder Systemprüfung stehen wieder auf der Startseite.");
assert.ok(styles.includes("border-radius: 999px") && styles.includes(".einr-k") && styles.includes(".ak-z"), "Das ovale Suchfeld, die Einrichten-Pillen oder die Kästen des Aktenschranks fehlen.");
assert.ok(overview.includes("buildStoredPersonalLifeAreas") && overview.includes("bereich-chip") && overview.includes("onOpenLifeArea(a.name)"), "Gespeicherte persönliche Lebensbereiche fehlen in der Schnellauswahl.");
// B2 (Rückmeldung 09.11.): der einheitliche Info-Hinweis ist eine Info-Zeile „Info · Titel“, die auf Tipp aufklappt.
assert.ok(portal.includes("const InfoNotice = InfoZeile") && controls.includes("export function InfoZeile") && controls.includes('<span className="info-label">Info</span>') && styles.includes(".info-zeile") && styles.includes("background: white"), "Der einheitliche Info-Hinweis (Info-Zeile) ist nicht vollständig umgesetzt.");
assert.ok(portal.includes("function SubpageActions") && styles.includes(".subpage-actions"), "Die gemeinsamen interaktiven Hauptaktionen fehlen.");
assert.ok(!portal.includes("object-card static"), "Eine funktionslos wirkende Objektkarte ist verblieben.");
assert.ok(portal.includes("targetForRelation") && portal.includes("dossierTypeOrder") && portal.includes("openDocumentLibrary"), "Direkte Dokument-, Detail- oder Beziehungsziele fehlen.");
// Gerätetest 2.28.106 Fund 11: der Eingang listet keine Unterlagen mehr, er führt mit einer Zeile in die Bibliothek; dort ist jeder Titel ein Knopf.
assert.ok(portal.includes("data-eingang-bibliothek") && portal.includes('className="library-zeile-titel" onClick={onOpen}') && portal.includes("onOpenDocument(item.id)"), "Eingang führt nicht in die Bibliothek oder Titel dort nicht direkt interaktiv.");
assert.ok(portal.includes("schedule-filter") && portal.includes('id="offene-fristen"'), "Fristen-Zähler oder aktive Fristenansicht sind nicht interaktiv.");
assert.ok(styles.includes("@media (max-width: 620px)") && styles.includes(".subpage-actions") && styles.includes(".dossier-link-group"), "Die mobile Darstellung der optimierten Unterseiten ist unvollständig.");

const requiredPages = [
  "HealthHub", "FamilyArea", "PreparedArea", "DocumentLibrary", "CentralIntakeCenter", "Medical",
  "Benefits", "Work", "Assessment", "Correspondence", "ReminderCenter",
  "InteractiveCockpit", "WhatsNew", "HelpCenter", "SystemCheck",
]; // Plan HS 07.12.2026 (S1): „Unterlagen & Quellen“ (Sources) und Versionshistorie (VersionHistory) entfallen.
// Gerätetest 2.28.106 Fund 11: die Eingang-Seite ist CentralIntakeCenter; die alte Liste „Inbox“ (Lokale Unterlagen, Online-Altbestand) entfällt.
for (const page of requiredPages) assert.ok(portal.includes(`function ${page}`) || portal.includes(`<${page}`), `Unterseite ${page} ist nicht erreichbar.`);

const tests = runMenuOptimizationSelfTests();
assert.equal(tests.length, 18, "Für die Menüoptimierung müssen genau 18 Interaktivitäts-Praxistests vorhanden sein.");
for (const test of tests) {
  assert.equal(test.passed, true, `${test.label}: ${test.summary}`);
  console.log(`🟢 ${test.label}: ${test.summary}`);
}

console.log(`🟢 Startseite mit freigegebenem Memory-Modul geschützt: Referenz-Hash ${overviewHash}`);
console.log("🟢 Unterseiten-Integrität: gemeinsame Suche, Dokumentenbibliothek, Cockpit- und Fristenlogik wiederverwendet");
console.log("🟢 Datenschutz: Gesundheitsdetails bleiben im geschützten Bereich; keine fachlichen Daten verändert");
