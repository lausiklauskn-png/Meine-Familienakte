// Personen übersichtlich (2.28.75, Klaus 19.11.2026, Brief „Familienakte übersichtlich“ Punkt 5 und 9).
// Einmal „Personen“ öffnen → links alle Personen → Tipp auf eine Person → rechts alles zu ihr:
// Steckbrief (Kontakt, Ausweise, weitere Einträge) und ihre Akten, Unterlagen, Termine und Tagebuch aus allen Bereichen.
// Vorbild „Akten“ der Privaten Akte (vAkten: links Baum, rechts Inhalt mit Pfad).
// 2.28.146 (Klaus' Gerätetest: Person 0, „Familie gemeinsam“ 175): links Person › Bereich › Art mit denselben Zahlen wie in der Bibliothek, darunter getrennt
// eigene Bereiche und Vorgänge; rechts die Unterlagen zum Markieren, Ziehen und mit Menü (app/akten-ansicht.tsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, ChevronRight, FileText, Folder, Pencil, Plus, Trash2, UserRound, Users } from "lucide-react";
import type { FamilyRecordUnion, FamilyRelation } from "../lib/family-data-model";
import { buildCockpitDossier, type CockpitReference, type FamilyCockpitDocument } from "../lib/family-cockpit";
import { stammLesen } from "../lib/familie-stamm";
import { KONTAKT_BESCHRIFTUNG, KONTAKT_FELDER, kontaktPruefen, type PersonKontakt } from "../lib/person-kontakt";
import { AUSWEIS_ARTEN, ausweisStand, steckbriefLesen, steckbriefPruefen, type Ausweis, type Steckbrief, type SteckbriefEintrag } from "../lib/person-steckbrief";
import { dokumenteFelderSetzen, dokumenteFelderZurueck, papierkorbWiederherstellen, personenNichtGleich, personenZusammenlegen, personSchreibweisenSetzen, readLocalDocumentFile, saveLocalDocument, saveLocalStammRecord, updateLocalPersonSteckbrief } from "./local-vault";
import { alleNamen, auchAls, doppeltePersonen, schreibweisenLesen } from "../lib/person-namen";
import { handyBesitzer, handyBesitzerSetzen } from "./handy-besitzer";
import { personKandidaten } from "./person-kandidaten";
import { VorbildZeile } from "./vorbild-zeile";
import { zahlendreherWarnung } from "../lib/nummer-pruefung";
import type { VorbildPlan } from "../lib/akte-vorbild";
import { KlappKarte, klappSetzen } from "./klapp-karte";
import { InfoPopover, VoiceInput } from "./ui-controls";
import { aktenBaum, knotenWeg, type AktenKnoten } from "../lib/akten-ordnung";
import type { DocumentLibraryItem } from "../lib/document-library";
import { BaumListe, useOffen } from "./unterlagen-ordnen";
import { AktenDateien, type OrdnenTun } from "./akten-ansicht";

const MERKER = "fa_person_gewaehlt";
const neueId = () => (crypto.randomUUID?.() || String(Date.now() + Math.random())).slice(0, 36);
/** Andere Stellen (Suche) wählen eine Person vor, bevor sie „Personen“ öffnen. */
export function personVorwaehlen(id: string) { try { sessionStorage.setItem(MERKER, id); } catch { /* nur jetzt */ } }

type Gruppe = { titel: string; typen: string[] };
const GRUPPEN: Gruppe[] = [
  { titel: "Vorgänge", typen: ["case"] },
  { titel: "Termine & Fristen", typen: ["task", "deadline", "reminder", "appointment"] },
  { titel: "Tagebuch", typen: ["event"] },
  { titel: "Objekte & Verträge", typen: ["object", "contract", "warranty", "insurance"] },
  { titel: "Organisationen", typen: ["organisation"] },
];

export function PersonenAnsicht({ items, eigene, ordnen, records, relations, dokumente, vaultHandle, onRefresh, onOeffne, onSaveContact, onBearbeiten, onNotice }: {
  /** Unterlagen wie in der Bibliothek; `ordnen` = verschieben, löschen, bearbeiten, öffnen (null = Akte nur zum Ansehen) */
  items: DocumentLibraryItem[]; eigene: string[]; ordnen: OrdnenTun | null;
  records: FamilyRecordUnion[]; relations: FamilyRelation[]; dokumente: FamilyCockpitDocument[];
  vaultHandle: FileSystemDirectoryHandle | null; onRefresh: () => Promise<void>;
  onOeffne: (ref: CockpitReference) => void; onSaveContact: (id: string, kontakt: PersonKontakt) => Promise<boolean>;
  onBearbeiten: (record: FamilyRecordUnion) => void; onNotice: (n: { kind: "success" | "error" | "info"; text: string }) => void;
}) {
  const personen = useMemo(() => records.filter((r) => r.recordType === "person" && r.status !== "archiviert")
    .map((r) => ({ record: r, ...stammLesen(r) })).sort((a, b) => (a.name || a.record.id).localeCompare(b.name || b.record.id, "de")), [records]);
  // Kennung des Knotens im Baum („p:<Person>“, „p:<Person>/b:<Bereich>/a:<Art>“, „ohne“, „e:<eigener Bereich>“, „v:<Vorgang>“)
  const [knoten, setKnoten] = useState<string>(() => { try { const v = sessionStorage.getItem(MERKER); if (v) { sessionStorage.removeItem(MERKER); return `p:${v}`; } } catch { /* egal */ }
    // genau eine Person: ihr Steckbrief steht am breiten Bildschirm gleich da (am Handy zuerst der Baum)
    return personen.length === 1 && typeof matchMedia === "function" && matchMedia("(min-width: 901px)").matches ? `p:${personen[0].record.id}` : ""; });
  const ersteWahl = useRef(knoten);
  const gewaehlt = knoten.startsWith("p:") && !knoten.includes("/") ? knoten.slice(2) : "", setGewaehlt = (id: string) => setKnoten(id ? `p:${id}` : "");
  const baum = useMemo(() => aktenBaum(items, records, eigene), [items, records, eigene]);
  // eine Person allein steht gleich aufgeklappt da
  const [offen, umschalten] = useOffen(baum.personen.length === 1 ? [baum.personen[0].key] : []);
  const weg = useMemo(() => knotenWeg(baum, knoten), [baum, knoten]), hier = weg[weg.length - 1]?.key === knoten ? weg[weg.length - 1] : null;
  const [neu, setNeu] = useState(false);
  const [neuName, setNeuName] = useState(""); const [neuRolle, setNeuRolle] = useState(""); const [arbeit, setArbeit] = useState(false);
  const input = { records, relations, documents: dokumente, versions: [], now: new Date() };
  const person = personen.find((p) => p.record.id === gewaehlt);
  useEffect(() => { if (knoten === ersteWahl.current) return; ersteWahl.current = ""; if (knoten) document.querySelector("[data-personen-rechts]")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [knoten]);
  const waehlen = (k: AktenKnoten) => { setKnoten(k.key); if (k.kinder.length) umschalten(k.key, true); };

  const anlegen = async () => {
    if (!vaultHandle) { onNotice({ kind: "error", text: "Bitte zuerst einen Speicherort für die Akte verbinden." }); return; }
    setArbeit(true);
    try { const r = await saveLocalStammRecord(vaultHandle, { recordType: "person", angaben: { name: neuName, art: neuRolle, notiz: "" } }); await onRefresh(); setGewaehlt(r.id); setNeu(false); setNeuName(""); setNeuRolle(""); onNotice({ kind: "success", text: `Gespeichert ✓ Person „${neuName.trim()}“.` }); }
    catch (e) { onNotice({ kind: "error", text: e instanceof Error ? e.message : "Die Person konnte nicht angelegt werden." }); }
    finally { setArbeit(false); }
  };

  // 2.28.144: dieselbe Person mit zwei Namen – nur fragen, nie von selbst zusammenlegen; „Nein“ ist an beiden gemerkt.
  const doppelte = useMemo(() => doppeltePersonen(records), [records]);
  const [zusammen, setZusammen] = useState<{ rueck: string; text: string; besitzer: string | null } | null>(null);
  /** 2.28.144: was `f` zurückgibt, läuft erst nach dem Neulesen – sonst stand „✓ Zusammengelegt“ da, während die Liste noch beide Personen zeigte. */
  const tun = async (f: (h: FileSystemDirectoryHandle) => Promise<void | (() => void)>) => { if (arbeit) return; if (!vaultHandle) { onNotice({ kind: "error", text: "Bitte zuerst einen Speicherort für die Akte verbinden." }); return; } setArbeit(true); try { const danach = await f(vaultHandle); await onRefresh(); danach?.(); } catch (e) { onNotice({ kind: "error", text: e instanceof Error ? e.message : "Das hat nicht geklappt." }); } finally { setArbeit(false); } };
  const paar = doppelte[0];

  return <div className="personen-ansicht" data-personen-ansicht>
    {(paar || zusammen) && <div className="person-doppelt" data-person-doppelt={paar ? doppelte.length : 0}>
      {zusammen && <p role="status" data-person-zusammen-fertig>{zusammen.text} <button type="button" className="text-button" aria-busy={arbeit || undefined} data-person-zusammen-zurueck onClick={() => void tun(async (h) => { await papierkorbWiederherstellen(h, zusammen.rueck); if (zusammen.besitzer) handyBesitzerSetzen(zusammen.besitzer); return () => { setZusammen(null); onNotice({ kind: "success", text: "Rückgängig gemacht: Es sind wieder zwei Personen." }); }; })}>Rückgängig</button></p>}
      {paar && <><p><strong>Sind das dieselbe Person?</strong> {paar.nameA} / {paar.nameB}{doppelte.length > 1 && <span className="muted"> · noch {doppelte.length - 1}</span>}</p>
        <div className="button-row">
          <button type="button" className="button primary" aria-busy={arbeit || undefined} data-person-zusammenlegen onClick={() => void tun(async (h) => { const besitzer = handyBesitzer(), r = await personenZusammenlegen(h, paar.a, paar.b); if (besitzer === paar.b) handyBesitzerSetzen(paar.a); if (gewaehlt === paar.b) setGewaehlt(paar.a); return () => setZusammen({ rueck: r.rueck, text: `✓ Zusammengelegt als „${r.name}“. ${r.verknuepfungen} ${r.verknuepfungen === 1 ? "Verknüpfung" : "Verknüpfungen"} übernommen.`, besitzer: besitzer === paar.b ? paar.b : null }); })}>Zusammenlegen</button>
          <button type="button" className="button secondary" aria-busy={arbeit || undefined} data-person-nicht-gleich onClick={() => void tun(async (h) => { await personenNichtGleich(h, paar.a, paar.b); })}>Nein, zwei Personen</button>
        </div></>}
    </div>}
    <section className="card personen-links" aria-label="Personen">
      <div className="personen-kopf"><h2><Users size={18}/> Personen <span className="klapp-zahl">{personen.length}</span></h2>
        <button type="button" className="button secondary compact-button" onClick={() => setNeu((n) => !n)} aria-expanded={neu} data-person-neu><Plus size={16}/> Person</button></div>
      {neu && <div className="person-neu" data-person-neu-formular>
        <label><span>Name</span><VoiceInput value={neuName} onValueChange={setNeuName} speechLabel="Name" autoComplete="off" data-person-neu-name/></label>
        <label><span>Rolle, optional</span><VoiceInput value={neuRolle} onValueChange={setNeuRolle} speechLabel="Rolle" placeholder="z. B. Mutter, Kind" autoComplete="off"/></label>
        <button type="button" className="button primary compact-button" disabled={arbeit || !neuName.trim()} onClick={() => void anlegen()} data-person-neu-speichern>Speichern</button>
      </div>}
      <div className="akten-links" data-akten-links><BaumListe name="Akten" baum={baum} offen={offen} umschalten={umschalten} gewaehlt={knoten} onWahl={waehlen}/></div>
      {!personen.length && <p className="muted">Noch keine Person. Mit „+ Person“ legst du die erste an.</p>}
    </section>
    <section className="card personen-rechts" data-personen-rechts aria-live="polite">
      {!hier && <p className="muted personen-leer">Links wählen: eine Person zeigt alles zu ihr, ein Bereich oder eine Art zeigt die Unterlagen.</p>}
      {hier && !person && <>
        {weg.length > 1 && <nav className="pfad personen-pfad" aria-label="Pfad">{weg.map((k, i) => i < weg.length - 1 ? <span key={k.key} className="pfad-glied"><button type="button" className="text-link" onClick={() => setKnoten(k.key)} data-akten-pfad={k.key}>{k.name}</button><ChevronRight size={13}/></span> : <strong key={k.key}>{k.name}</strong>)}</nav>}
        <h2 className="akten-titel" data-akten-titel>{hier.name} <span className="klapp-zahl">{hier.ids.length}</span>{hier.art === "vorgang" && hier.id && <button type="button" className="text-link" onClick={() => onOeffne({ id: hier.id!, type: "case", label: hier.name, section: "cockpit", sensitive: false })} data-akten-vorgang-oeffnen>Vorgang öffnen ›</button>}</h2>
        <AktenDateien key={knoten} ids={hier.ids} mitBereich={hier.art === "ohne" || hier.art === "vorgang"} items={items} records={records} eigene={eigene} baum={baum} tun={ordnen}/>
      </>}
      {person && <PersonSteckbrief key={person.record.id} record={person.record} name={person.name} rolle={person.art} notiz={person.notiz}
        unterlagen={hier && <KlappKarte id="person-Unterlagen" titel="Unterlagen" zahl={hier.ids.length} vorgabe>
          {hier.kinder.length ? <ul className="person-bezug">{hier.kinder.map((k) => <li key={k.key}><button type="button" onClick={() => { umschalten(hier.key, true); waehlen(k); }} data-person-bereich={k.name}><Folder size={15}/><span>{k.name}</span><span className="klapp-zahl">{k.ids.length}</span><ChevronRight size={14}/></button></li>)}</ul> : <p className="muted">Noch keine Unterlage bei dieser Person.</p>}
        </KlappKarte>}
        bezug={buildCockpitDossier(input, person.record.id)?.related || []} vaultHandle={vaultHandle} onRefresh={onRefresh} records={records} relations={relations}
        onOeffne={onOeffne} onSaveContact={onSaveContact} onBearbeiten={() => onBearbeiten(person.record)} onNotice={onNotice}/>}
    </section>
  </div>;
}

function PersonSteckbrief({ unterlagen, record, name, rolle, notiz, bezug, vaultHandle, onRefresh, onOeffne, onSaveContact, onBearbeiten, onNotice, records, relations }: {
  /** Karte „Unterlagen“ mit den Bereichen der Person */ unterlagen: React.ReactNode;
  record: FamilyRecordUnion; name: string; rolle: string; notiz: string; bezug: CockpitReference[]; records: FamilyRecordUnion[]; relations: FamilyRelation[];
  vaultHandle: FileSystemDirectoryHandle | null; onRefresh: () => Promise<void>; onOeffne: (ref: CockpitReference) => void;
  onSaveContact: (id: string, kontakt: PersonKontakt) => Promise<boolean>; onBearbeiten: () => void;
  onNotice: (n: { kind: "success" | "error" | "info"; text: string }) => void;
}) {
  const daten = (record.data || {}) as Record<string, unknown>;
  const kontaktAus = () => Object.fromEntries(KONTAKT_FELDER.map((k) => [k, String(daten[k] ?? "")])) as PersonKontakt;
  const [kontakt, setKontakt] = useState<PersonKontakt>(kontaktAus);
  const [sb, setSb] = useState<Steckbrief>(() => steckbriefLesen(daten));
  const [geaendert, setGeaendert] = useState<"" | "kontakt" | "steckbrief">("");
  const [arbeit, setArbeit] = useState(false);
  const kontaktZahl = KONTAKT_FELDER.filter((k) => String(daten[k] ?? "").trim()).length;
  const gespeichert = steckbriefLesen(daten);
  // 2.28.131: nach dem Speichern von Steckbrief oder Anschrift – „n Unterlagen könnten zu … gehören – prüfen“ (nichts still)
  const [kandidaten, setKandidaten] = useState<VorbildPlan | null>(null);
  const kandidatenPruefen = async (neueDaten: Record<string, unknown>) => {
    if (!vaultHandle) return;
    try { setKandidaten(await personKandidaten(vaultHandle, record.id, records.map((r) => r.id === record.id ? { ...r, data: { ...(r.data || {}), ...neueDaten } } as FamilyRecordUnion : r), relations)); }
    catch { setKandidaten(null); }
  };

  const kontaktSpeichern = async () => {
    const p = kontaktPruefen(kontakt); if (p.fehler.length) { onNotice({ kind: "error", text: p.fehler.join(" ") }); return; }
    setArbeit(true); try { if (await onSaveContact(record.id, p.kontakt)) { setGeaendert(""); void kandidatenPruefen({ ...p.kontakt }); } } finally { setArbeit(false); }
  };
  const sbSpeichern = async (neu: Steckbrief = sb) => {
    if (!vaultHandle) { onNotice({ kind: "error", text: "Bitte zuerst einen Speicherort für die Akte verbinden." }); return false; }
    const p = steckbriefPruefen(neu); if (p.fehler.length) { onNotice({ kind: "error", text: p.fehler.join(" ") }); return false; }
    setArbeit(true);
    try { await updateLocalPersonSteckbrief(vaultHandle, record.id, p.steckbrief); await onRefresh(); setSb(p.steckbrief); setGeaendert(""); onNotice({ kind: "success", text: "Gespeichert ✓ Steckbrief." }); void kandidatenPruefen({ ausweise: p.steckbrief.ausweise, eintraege: p.steckbrief.eintraege }); return true; }
    catch (e) { onNotice({ kind: "error", text: e instanceof Error ? e.message : "Der Steckbrief konnte nicht gespeichert werden." }); return false; }
    finally { setArbeit(false); }
  };
  const ausweisSetzen = (id: string, teil: Partial<Ausweis>) => { setSb((s) => ({ ...s, ausweise: s.ausweise.map((a) => a.id === id ? { ...a, ...teil } : a) })); setGeaendert("steckbrief"); };
  const eintragSetzen = (id: string, teil: Partial<SteckbriefEintrag>) => { setSb((s) => ({ ...s, eintraege: s.eintraege.map((e) => e.id === id ? { ...e, ...teil } : e) })); setGeaendert("steckbrief"); };
  // Foto eines Ausweises: als Unterlage im Tresor („Familie & persönliche Dokumente“), mit der Person verknüpft; der Steckbrief merkt die Kennung.
  const fotoAblegen = async (a: Ausweis, file: File) => {
    if (!vaultHandle) { onNotice({ kind: "error", text: "Bitte zuerst einen Speicherort für die Akte verbinden." }); return; }
    setArbeit(true);
    try {
      const doc = await saveLocalDocument(vaultHandle, file, { category: "Familie & persönliche Dokumente", documentDate: null, notes: null, titel: `${a.art || "Ausweis"} – ${name}`, allowDuplicate: true, assignmentLinks: [{ toType: "person", toId: record.id, relationType: "betrifft" }] });
      const neu: Steckbrief = { ...sb, ausweise: sb.ausweise.map((x) => x.id === a.id ? { ...x, dokumentIds: [...(x.dokumentIds || []), doc.id] } : x) };
      await sbSpeichern(neu);
    } catch (e) { onNotice({ kind: "error", text: e instanceof Error ? e.message : "Das Foto konnte nicht abgelegt werden." }); }
    finally { setArbeit(false); }
  };
  const gruppen = GRUPPEN.map((g) => ({ ...g, items: bezug.filter((r) => g.typen.includes(r.type)) })).filter((g) => g.items.length);
  const abgelaufen = gespeichert.ausweise.filter((a) => ausweisStand(a.gueltigBis) === "abgelaufen").length;

  return <div className="person-steckbrief" data-person-steckbrief={name}>
    <nav className="pfad personen-pfad" aria-label="Pfad"><span>Alle Personen</span><ChevronRight size={13}/><strong>{name || "Ohne Namen"}</strong></nav>
    <div className="person-kopf"><UserRound size={22}/><div><h2>{name || "Ohne Namen"}</h2>{rolle && <small>{rolle}</small>}{notiz && <p className="muted">{notiz}</p>}</div>
      {vaultHandle && <button type="button" className="icon-button" onClick={onBearbeiten} aria-label={`${name} ändern: Name, Rolle, Notiz`} title="Name, Rolle, Notiz ändern" data-person-aendern><Pencil size={16}/></button>}</div>

    {kandidaten && vaultHandle && <VorbildZeile key={kandidaten.vorschlaege.map((v) => v.id).join()} plan={kandidaten} alleText="Alle zuordnen"
      satz={`${kandidaten.vorschlaege.length} ${kandidaten.vorschlaege.length === 1 ? "Unterlage könnte" : "Unterlagen könnten"} zu ${name || "dieser Person"} gehören – prüfen?`}
      wertText={() => name || "diese Person"}
      uebernehmen={async (ids) => { const r = await dokumenteFelderSetzen(vaultHandle, ids.map((id) => ({ id, feld: "person" as const, wert: record.id })), { von: name, grund: "im Text erkannt, bestätigt", aktion: "Person zugeordnet (Steckbrief)" }, { personDazu: true }); await onRefresh(); return r; }}
      zurueck={async (rueck) => { const n = await dokumenteFelderZurueck(vaultHandle, rueck); await onRefresh(); return n; }} onFertig={() => setKandidaten(null)}/>}

    <Schreibweisen record={record} name={name} vaultHandle={vaultHandle} onRefresh={onRefresh} onNotice={onNotice}/>

    <KlappKarte id="person-kontakt" titel="Kontakt" zahl={kontaktZahl || null} hilfe="Anschrift, E-Mail und Telefon. Wird beim Ausfüllen eines Formulars als Vorschlag eingesetzt.">
      <div className="person-felder">{KONTAKT_FELDER.map((k) => <label key={k}><span>{KONTAKT_BESCHRIFTUNG[k]}</span>
        <VoiceInput type={k === "email" ? "email" : k === "phone" ? "tel" : "text"} value={kontakt[k] || ""} speechLabel={KONTAKT_BESCHRIFTUNG[k]} autoComplete="off" data-kontakt={k}
          onValueChange={(v) => { setKontakt((x) => ({ ...x, [k]: v })); setGeaendert("kontakt"); }}/></label>)}</div>
      {geaendert === "kontakt" && <button type="button" className="button primary compact-button" disabled={arbeit} onClick={() => void kontaktSpeichern()} data-kontakt-speichern>Speichern</button>}
    </KlappKarte>

    <KlappKarte id="person-ausweise" titel="Ausweise & Nummern" zahl={gespeichert.ausweise.length || null} unter={abgelaufen ? `${abgelaufen} abgelaufen` : undefined} unterArt="warnung"
      hilfe="Personalausweis, Führerschein, Sozialversicherung, Steuer-ID, Reisepass, Krankenkasse … je mit Nummer und „gültig bis“. Fotos der Ausweise liegen als Unterlage im Tresor bei der Person. Alles nur im verschlüsselten Tresor und im Backup.">
      {sb.ausweise.map((a) => { const stand = ausweisStand(a.gueltigBis); return <div className="ausweis-zeile" key={a.id} data-ausweis={a.art}>
        <label><span>Art</span><VoiceInput list="fa-ausweis-arten" value={a.art} speechLabel="Art" onValueChange={(v) => ausweisSetzen(a.id, { art: v })} autoComplete="off" data-ausweis-art/></label>
        {/* Keine Abdeckung in der App (Klaus 30.11.2026): der Tresor verschlüsselt, verdeckt wird nur, was hinausgeht. */}<label><span>Nummer</span><VoiceInput value={a.nummer} speechLabel="Nummer" onValueChange={(v) => ausweisSetzen(a.id, { nummer: v })} autoComplete="off" data-ausweis-nummer/>{zahlendreherWarnung(a.art, a.nummer) && <em className="ausweis-stand gelb zahlendreher" role="alert" data-zahlendreher>{zahlendreherWarnung(a.art, a.nummer)}</em>}</label>
        <label><span>Gültig bis</span><input type="date" value={a.gueltigBis} onChange={(e) => ausweisSetzen(a.id, { gueltigBis: e.target.value })} data-ausweis-gueltig/>{stand === "abgelaufen" ? <em className="ausweis-stand rot">abgelaufen</em> : stand === "bald" ? <em className="ausweis-stand gelb">läuft bald ab</em> : null}</label>
        <div className="ausweis-fotos">{(a.dokumentIds || []).map((id) => <AusweisFoto key={id} id={id} vaultHandle={vaultHandle} onOeffne={() => onOeffne({ id, type: "document", label: a.art, section: "documents", sensitive: false })}/>)}
          <label className="button secondary compact-button ausweis-foto-knopf"><Camera size={15}/> Foto<input type="file" accept="image/*,application/pdf" className="sr-only" disabled={arbeit || !vaultHandle} onChange={(e) => { const f = e.target.files?.[0]; e.currentTarget.value = ""; if (f) void fotoAblegen(a, f); }} data-ausweis-foto/></label>
          <button type="button" className="icon-button" onClick={() => { setSb((s) => ({ ...s, ausweise: s.ausweise.filter((x) => x.id !== a.id) })); setGeaendert("steckbrief"); }} aria-label={`${a.art || "Ausweis"} entfernen`}><Trash2 size={15}/></button></div>
      </div>; })}
      <datalist id="fa-ausweis-arten">{AUSWEIS_ARTEN.map((a) => <option key={a} value={a}/>)}</datalist>
      <div className="button-row"><button type="button" className="button secondary compact-button" onClick={() => { const id = neueId(); setSb((s) => ({ ...s, ausweise: [...s.ausweise, { id, art: "", nummer: "", gueltigBis: "" }] })); }} data-ausweis-neu><Plus size={15}/> Ausweis</button>
        {geaendert === "steckbrief" && <button type="button" className="button primary compact-button" disabled={arbeit} onClick={() => void sbSpeichern()} data-steckbrief-speichern>Speichern</button>}</div>
    </KlappKarte>

    <KlappKarte id="person-eintraege" titel="Weitere Einträge" zahl={gespeichert.eintraege.length || null} hilfe="Eigene Angaben mit Namen und Wert, z. B. „Handy 2“ oder „Mitgliedsnummer ADAC“.">
      {sb.eintraege.map((e) => <div className="eintrag-zeile" key={e.id} data-eintrag={e.name}>
        <label><span>Name</span><VoiceInput value={e.name} speechLabel="Name des Eintrags" onValueChange={(v) => eintragSetzen(e.id, { name: v })} autoComplete="off" data-eintrag-name/></label>
        <label><span>Wert</span><VoiceInput value={e.wert} speechLabel="Wert" onValueChange={(v) => eintragSetzen(e.id, { wert: v })} autoComplete="off" data-eintrag-wert/></label>
        <button type="button" className="icon-button" onClick={() => { setSb((s) => ({ ...s, eintraege: s.eintraege.filter((x) => x.id !== e.id) })); setGeaendert("steckbrief"); }} aria-label={`${e.name || "Eintrag"} entfernen`}><Trash2 size={15}/></button>
        {zahlendreherWarnung(e.name, e.wert) && <em className="ausweis-stand gelb zahlendreher" role="alert" data-zahlendreher>{zahlendreherWarnung(e.name, e.wert)}</em>}
      </div>)}
      <div className="button-row"><button type="button" className="button secondary compact-button" onClick={() => setSb((s) => ({ ...s, eintraege: [...s.eintraege, { id: neueId(), name: "", wert: "" }] }))} data-eintrag-neu><Plus size={15}/> Eintrag</button>
        {geaendert === "steckbrief" && <button type="button" className="button primary compact-button" disabled={arbeit} onClick={() => void sbSpeichern()} data-steckbrief-speichern>Speichern</button>}</div>
    </KlappKarte>

    {unterlagen}
    <h3 className="person-alles">Alles zu {name || "dieser Person"} <InfoPopover label="Alles zu dieser Person erklären" text="Was in der Akte mit dieser Person verknüpft ist – aus allen Bereichen: Vorgänge, Termine und Fristen, Tagebuch. Die Unterlagen stehen darüber nach Bereichen. Ein Tipp öffnet den Eintrag an seinem Platz."/></h3>
    {!gruppen.length && <p className="muted">Noch keine Vorgänge, Termine oder Tagebuch-Einträge zu dieser Person.</p>}
    {gruppen.map((g) => <KlappKarte key={g.titel} id={`person-${g.titel}`} titel={g.titel} zahl={g.items.length} vorgabe={g.typen.includes("case")}>
      <ul className="person-bezug">{g.items.map((r) => <li key={r.id}><button type="button" onClick={() => onOeffne(r)} data-person-bezug={r.label}><FileText size={15}/><span>{r.sensitive ? "Geschützter Eintrag" : r.label}</span><ChevronRight size={14}/></button></li>)}</ul>
    </KlappKarte>)}
  </div>;
}

/** 2.28.144 „Auch geschrieben als“: weitere Namen aus Briefen. Der Name oben bleibt der Anzeigename. */
function Schreibweisen({ record, name, vaultHandle, onRefresh, onNotice }: { record: FamilyRecordUnion; name: string; vaultHandle: FileSystemDirectoryHandle | null; onRefresh: () => Promise<void>; onNotice: (n: { kind: "success" | "error" | "info"; text: string }) => void }) {
  const namen = auchAls(record.data as Record<string, unknown>), [neu, setNeu] = useState(""), [arbeit, setArbeit] = useState(false);
  const setzen = async (liste: string[]) => {
    if (arbeit) return;
    if (!vaultHandle) { onNotice({ kind: "error", text: "Bitte zuerst einen Speicherort für die Akte verbinden." }); return; }
    setArbeit(true); try { await personSchreibweisenSetzen(vaultHandle, record.id, liste); setNeu(""); await onRefresh(); } catch (e) { onNotice({ kind: "error", text: e instanceof Error ? e.message : "Die Schreibweise konnte nicht gespeichert werden." }); } finally { setArbeit(false); }
  };
  const dazu = schreibweisenLesen(neu, name).filter((n) => !alleNamen(record.data as Record<string, unknown>).includes(n));
  return <div className="person-schreibweisen" data-person-schreibweisen>
    <span className="ui-heading-help"><strong>Auch geschrieben als</strong><InfoPopover label="Auch geschrieben als erklären" text={"Wie Briefe diese Person noch nennen, z. B. mit zweitem Vornamen oder „Nachname, Vorname“.\n• Mehrere Namen mit „/“ trennen.\n• Suche, Zuordnung und die Maske für die KI kennen dann alle Schreibweisen.\n• Angezeigt wird immer der Name oben."}/></span>
    {namen.length > 0 && <span className="chip-raster">{namen.map((n) => <span key={n} className="bereich-chip" data-schreibweise={n}>{n}<button type="button" className="schreibweise-weg" aria-busy={arbeit || undefined} aria-label={`„${n}“ entfernen`} title="Entfernen" onClick={() => void setzen(namen.filter((x) => x !== n))}>×</button></span>)}</span>}
    <form className="schreibweise-neu" onSubmit={(e) => { e.preventDefault(); if (dazu.length) void setzen([...namen, ...dazu]); else onNotice({ kind: "info", text: "Diesen Namen kennt die Akte schon." }); }}><VoiceInput value={neu} onValueChange={setNeu} speechLabel="Auch geschrieben als" placeholder="weiterer Name" aria-label="Auch geschrieben als" autoComplete="off" data-schreibweise-feld/>
      {neu.trim() && <button type="submit" className="button secondary" aria-busy={arbeit || undefined} data-schreibweise-dazu>Hinzufügen</button>}</form>
  </div>;
}

function AusweisFoto({ id, vaultHandle, onOeffne }: { id: string; vaultHandle: FileSystemDirectoryHandle | null; onOeffne: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let aus = false; let u = "";
    if (vaultHandle) void readLocalDocumentFile(vaultHandle, id).then((f) => { if (aus || !f.type.startsWith("image/")) return; u = URL.createObjectURL(f); setUrl(u); }).catch(() => undefined);
    return () => { aus = true; if (u) URL.revokeObjectURL(u); };
  }, [id, vaultHandle]);
  return <button type="button" className="ausweis-foto" onClick={onOeffne} aria-label="Foto ansehen" data-ausweis-foto-vorschau>{url ? <img src={url} alt=""/> : <FileText size={20}/>}</button>;
}

/** Für die Hilfe/Suche: Karte „Kontakt“ usw. vor dem Sprung öffnen. */
export const personKarteAuf = (titel: "Kontakt" | "Ausweise & Nummern") => klappSetzen(titel === "Kontakt" ? "person-kontakt" : "person-ausweise", true);
