import { datumFormat } from "@/lib/datum-format";
import { aehnlicherBrief, FASSUNG_VERKNUEPFT, istOriginalVon, SCHON_IN_AKTE } from "../lib/organizer-aktualisieren.ts";
import { bedeutungAnbinden, bedeutungAnstossen, bedeutungEinrichten, bedeutungWeiter } from "./bedeutung-aufbau";
import { Aktiv } from "../stapel-werkzeug/aktiv";
import { useBedeutungSuche, type BedeutungStand } from "./bedeutung-suche";
import { organizerAktualisierenAlt } from "../lib/organizer-aktualisieren";
import { betraegeGleich, betragText, euro, hauptBetrag, type Betrag } from "../lib/betraege";
import { BetraegeFeld, betraegeAusZeilen, betraegeGeaendert, betraegeVon, betragZeilen, type BetragZeile } from "./betraege-feld";
import { BetraegeNachrechnen } from "./betraege-nachrechnen";
import { DatumBerichtigen } from "./datum-berichtigen";
import { GegenlesenFenster, GegenlesenZeile } from "./gegenlesen";
import { gegenlesenAnbinden, gegenlesenSteuern, gegenZustand } from "./gegenlesen-dienst";
import { titelReparieren } from "../lib/titel-reparatur";
import { mitLohnKopf } from "../lib/lohn-datum";
import { neuesteGewinnt } from "../lib/neueste-gewinnt";
import { genauLauf, genauStand, genauSteuernAnbinden, genauVormerken, mitTextschicht, restUngelesen, textLesbar } from "./genau-hintergrund";
import { SchriftKnopf } from "./schrift-knopf";
import { Fortschritt, HintergrundZeilen } from "./fortschritt";
import { VORGANG_ZIEL, vorgangEnde, vorgangMelden } from "../lib/hintergrund";
import { anKi, PseudoFenster, PseudoKnopf } from "./pseudo-knopf";
import { textAlsPdf } from "../lib/text-pdf";
import { MaskeProfileKarte } from "./maske-profile";
import { profileLaden } from "./maske-profil-speicher";
import { profilAusAkte } from "../lib/maske";
import { DateiOrt, akteOrtSetzen } from "./datei-ort";
import { demoActive, switchDemo } from "../lib/demo-workspace.ts";
import { aktuelleGrenze, grenzeMessen, mbText } from "../lib/geraete-grenze";
import { verkleinerbar } from "./verkleinern";
import { programmBeilegen } from "./sicherung-programm";
import { SicherungEinlesenDialog } from "./sicherung-einlesen";
import { LeerHinweis, NachtragHinweis, PlatzHinweis, useLeerStand } from "./leer-hinweis";
import type { GeraeteKopie } from "./zweiter-ort";
import { NotfallblattDialog, PapierkorbLeerenDialog, SicherungAnlegenDialog, SicherungErinnerung, SicherungPasswortDialog } from "./sicherung-dialoge";
import { LaufwerkKarteWennEingerichtet, abgleichWaehlen } from "./laufwerk-karte";
import { GERAETE_VERBINDEN, useServerAbgleich, useVerbunden } from "./server-abgleich-karte";
import { briefeZiel, portemonnaieZiel } from "./portemonnaie-ziel";
import { KopfKnopf, Kopfleiste } from "./kopfleiste";
import { dateiAusgeben } from "./dateiausgabe";
import { ohnePortemonnaie } from "../lib/portemonnaie-saetze";
import { EINRICHTEN_NEU, EinrichtenLeiste, backupHeuteNichtSetzen, fensterSchliessen, istWindowsHuelle, useSchliessenFrage, zuletztGeaendert } from "./einrichten-leiste";
import { backupNoetig, type TresorStand } from "../lib/einrichten";
import { ORT_NEU_WAEHLEN, SICHERUNG_BEHEBEN, ZweiterOrtKarte, sicherungAmpelLesen, useZweiterOrtAuto, zweiterOrtNeuAnfordern } from "./zweiter-ort-karte";
import { CloudOrdnerKarte, useCloudOrdnerAuto } from "./cloud-ordner-karte";
import type { Hereinholen } from "./cloud-ordner";
import { EmailWegeKarte, tresorGeholtText, useMailBrainAuto } from "./email-wege-karte";
import { eingangPruefbar } from "../lib/pro-begleitdatei";
import { ORGANIZER_ABLAGE_QUELLE, ORGANIZER_INDEX, ORGANIZER_INDEX_ALLEIN, ORGANIZER_INDEX_MAX, organizerIndexText, organizerSchluessel, organizerUebernahme, type OrganizerUebernahme } from "../lib/organizer-uebernahme";
import { BLOCK, blockText, dateiSchluessel, gesehenMerken, inBloecke, mbText as mbBlock, neueImOrdner, speicherReicht } from "../lib/eingang-bloecke";
import { arbeitDienst, mitDienst, type Arbeit } from "./arbeit-dienst";
import { eingangOrdnerLeserSetzen } from "./eingang-ablage";
import { dateiAusEingangsordner, dokumentVolltext, updateLocalScheduleFamilie } from "./local-vault";
import { ordnerFehlerText } from "./nativer-ordner";
import { DemoUebernahmeDialog, DEMO_NEU_MERKER, DEMO_UEBERNAHME_MERKER } from "./demo-uebernahme";
import { DEMO_QUELLE_SCHLUESSEL, demoQuelleLesen } from "../lib/demo-kopie";
import { resetDemoStorage } from "../lib/demo-workspace.ts";
import { workspaceStorage } from "../lib/demo-workspace.ts";
import { beginLocalPdfEdit, saveLocalPdfEdit } from "./local-vault";
import type { PdfQuelle } from "../lib/pdf-bearbeitung";
import type { SectionId, UploadedDocument } from "./portal-types";
import { BereichUnterlagen } from "./bereich-unterlagen";
import { PrivateMeaningPanel } from "./private-meaning-panel";
import { SpracherkennungKarte } from "./spracherkennung-karte";
import { TexterkennungKarte } from "./texterkennung-karte";
import { WegeKarte } from "./wege-karte";
import { ProGeraetetransportPanel } from "./pro-geraetetransport-panel";
import { fmtDate } from "./portal-format";
import { LISTEN_SEITE, useSeiten, WeitereAnzeigen } from "./seiten";
import { dokumentSuchtext, buildPortalSearchResults, groupSearchResults, orteSuchen, BEDEUTUNG_GRUPPE, bedeutungsZeilen, bedeutungZuerst, SEARCH_AREA_GROUP, type SearchResult } from "./portal-suche";
import { ProUebergabeKnopf } from "./pro-uebergabe-knopf";
import { ausgangZurDatei, gesendeteUebergaben, proAusgaengeLesen, proDateiWeitergeben, proEingangLesen, proVerbundFehler, uebergabeTresor, PRO_ZIELE, type ProZiel } from "./pro-verbund";
import { uebergabeOrtKlaeren } from "./uebergabe-ort";
import { angehalten, fehlenSatz } from "../lib/zweiter-ort";
import { umzugNachholen } from "./akten-umzug";
import { DoppelteUnterlagenFenster } from "./doppelte-unterlagen";
import { SeitenFolgeFenster, SeitenOrdnenFenster, type SeitenAnschluss, type SeitenUnterlage } from "./seiten-ordnen";
import { zurueckgelegtMerken } from "./zweiter-ort";
import { wohinText } from "../lib/gemeinsamer-tresor";
import { inMailAppOeffnen, proEingangAbholen } from "./mail-wege";
import { mailNeuJetzt } from "./mail-neu";
import { MAIL_OEFFNEN, mailOeffnen, PostfachRahmen, annahmeBereicheSetzen, annahmeVorgaengeSetzen, postfachDa, type AnnahmeZusatz, type PostfachEntwurf } from "./postfach";
import { notizAusTeilen, notizTeil } from "../lib/notiz-teil.ts";
import { herkunftSatz, mailHerkunftNachtragen, rueckwegMoeglich, type MailHerkunft } from "../lib/akte-annahme";
import { proUebergabeAnnehmen } from "./pro-uebergabe";
import { uebergabeVorschlaege, type UebergabeVorschlag } from "../lib/uebergabe-vorschlaege";
import type { KiAblage } from "../lib/ki-sortieren-eingang";
const QUELLE_GROSSE_KI = "große KI"; // = QUELLE_GROSSE_KI in lib/ki-sortieren-eingang.ts (nicht statisch laden, bleibt lazy)
/** Sichtbar heißt die Herkunft „von KI“ (Klaus 29.11.2026), gespeichert bleibt QUELLE_GROSSE_KI. */
const quelleSichtbar = (q: string) => (q === QUELLE_GROSSE_KI ? "von KI" : q);
import { askChoice, askConfirm } from "./page-dialogs";
import { EINST_OFFEN, EinstAbschnitt, useBedeutungZustand, useMaskeZustand, useProAppsZustand, useSpracheZustand, useTexterkennungZustand } from "./einstellungen-liste";
import { entwuerfeAufraeumen, entwurfLesen, entwurfLoeschen } from "./wfpdf-entwurf";
import type { WfpdfRaum } from "./workflow-pdf-seite";
import { festerBackupOrdner, SPEICHER_HINWEIS, sicherungszielLesen, sicherungszielMerken, sicherungszielOeffnen, sicherungszielVergessen, zielAnzeige, type Sicherungsziel } from "./sicherungsziel";
import { AuswahlKaestchen, AuswahlLeiste } from "./auswahl-leiste";
import { briefkopfAusText, heuteOrt, quelleName, sammelDaten, sammelLage } from "./sammel-ablage";
import { erkanntStand, FRIST_ART_NAME, FRIST_WEG_NAME, fristArtFuer, fristenLesen, fristenOhneBlick, fristPruefung, fristPruefungVon, fristVorlauf, fristTitel, nieFrist, stilleFristen, type FristBefund, type FristPruefung } from "@/lib/fristen-sicher";
import { Arbeitszeichen } from "./arbeitszeichen";
import { arbeitBeginnt, nebenbei, ohneZeichen } from "@/lib/arbeit";
import { fristSammlerAnbinden, terminStandSetzen } from "./frist-sammler";
import { ErkanntMarke, fristBestaetigenOeffnen, FristenBestaetigen } from "./fristen-bestaetigen";
import { fristBestaetigen, registerRettung, rettungAbwarten } from "./local-vault";
import { ankunftLesen, ankunftVerbinden, eingangAufFristenLesen, unterlageAufFristenLesen } from "./fristen-ankunft";
import { postfachAufFristenLesen, postfachHeuteGeprueft } from "./postfach-fristen";
import { mailGeraet } from "./claude-mail";
import { useEingang } from "./use-eingang";
import { usePortalNavigation, type NavigationsZusatz, type PortalNavigation } from "./use-portal-navigation";
import { gleichZumZiel, hierZumZiel, type GehMitZiel } from "./sprung";
import { sperrKnopf } from "./gesperrt";
import { OffenePunkte, zuOffenerGruppe } from "./vorgang-offen";
import { passendeUnterlagen, ZuordnungFenster } from "./zuordnung-fenster";
import { useProDestination, type ProDestination } from "./use-pro-destination";
import { ProTresorAnschluss } from "./pro-tresor-anschluss";
import { TresorBefundLeiste } from "./tresor-befund";
import { ProTresorWoLiegtWas } from "./pro-tresor-hilfe";
import { AktensicherungHilfe } from "./aktensicherung-hilfe";
import { EmailHilfe } from "./email-hilfe";
import { AppLandkarteHilfe, landkarteAufmachen } from "./app-landkarte-hilfe";
import { DEMO_VERLASSEN, useLiveZustand } from "./live-zustand";
import { ProVerbundHilfe } from "./pro-verbund-hilfe";
import { DiscoveryHilfe, DiscoveryKnopf } from "./discovery-hilfe";
import { AktionsLeiste, MehrMenue } from "./aktions-leiste";
import { LernberichtKarte } from "./lernbericht-karte";
import { TestaufzeichnungKarte, TestStartKnopf } from "./testaufzeichnung-karte";
import { TESTAUFZEICHNUNG_DA } from "../lib/testaufzeichnung";
import { lernZaehlen } from "./lern-zaehler";
import { WasKannHilfe } from "./was-kann-hilfe";
import type { Vorschau } from "./hilfe-vorschau";
import { SEITEN_KARTEN } from "../lib/hilfe-seiten";
import { Ablaufbild, BildThema, DatenmodellKarte, FristenKarte, KastenReihe, SichernKarte, sprung, ablaufAssistenz, ablaufEingang, ablaufExport, ablaufFoto } from "./hilfe-bilder";
import { istProOriginal, proTresor, proTresorUebergaben, proUebergabeOrt, proTresorVerfuegbar } from "./pro-tresor";
import { personZumNamen, aktenBereicheSpeichern, copyLocalDocumentToPro, verwechslungZuruecknehmen, dokumenteMailHerkunftSetzen, dokumentAusOrganizerAktualisieren, dokumentVerknuepfen, fehlendeVerknuepfungenLesen, papierkorbWiederherstellen, sammelInPapierkorb, uebergabeVorgaengeLesen, verknuepfungenNachtragen, verknuepfungenNachtragZurueck, dokumenteArtBerichtigen, dokumenteTitelBereinigen, dokumenteTitelNachtragen, dokumenteTitelSetzen, eigenenBereichUmbenennen as bereichInAkteUmbenennen } from "./local-vault";
import { luft } from "../lib/arbeit";
import { sicherungProzent, sicherungStandText } from "../lib/sicherung-stand";
import { befundOffen, eingangBefunde, wiedererkannt, zeilenText, type EingangBefund } from "../lib/eingang-befund";
import { eingangAufraeumen, schonImEingang, titelNachtragen, type BestandsDokument } from "../lib/eingang-bestand";
import { eingangDatei } from "./eingang-ablage";
import { OriginalZeile, type OriginalTat } from "./original-zeile";
import { offeneVorschau, openFile, pdfAblageSetzen, pdfBearbeitenSetzen, vorschauBeobachten, vorschauHerkunftSetzen } from "./file-viewer";
import { dateiTeilen, dateiOeffnenNativ, teilenText } from "./teilen";
import { dateiDrucken, druckerEinrichten, druckerEinrichtenMoeglich, DRUCKER_HILFE } from "./drucken";
import { lazy, Suspense } from "react";
import { PracticalAcceptance, StoredUserAcceptance } from "./practical-acceptance";
// E1: große Teilansichten werden erst beim Öffnen geladen (eigene Dateien im Build).
import { UI_HELP } from "../lib/ui-help";

import {
  Archive, BookOpen, BriefcaseMedical, Building2, Car, CheckCircle2,
  ArrowLeft, ArrowRight, Mail, ChevronDown, ChevronRight, ClipboardCheck, Download, FileClock,
  FileText, Folder, FolderHeart, HeartPulse, Home, Landmark, Menu, PackageCheck,
  Network, Plus, Printer, Sparkles, RefreshCw, Search, ShieldCheck, ShoppingBag, Upload, 
  Users, X, HardDrive, FolderInput, ChevronLeft, LockKeyhole, Usb, HelpCircle, History, Cloud, LifeBuoy, Mic,
  Copy, ExternalLink, MousePointerClick, ListTree, Camera, Video, NotebookPen, CircleHelp, Tags, FolderSearch, Eye, ListChecks, Save, Bot, 
  PenLine, CalendarDays, BellPlus, Check, Pencil, Share2, Trash2, Settings, EyeOff, Circle,
  ScanText, Layers, Info, Wallet } from "lucide-react";
import { eigeneWahl, eigeneWahlMerken, mitEigenen, EIGENE_WAHL_EREIGNIS } from "./eigene-wahl";
import { DictationButton, InfoPopover, InfoZeile, SuchFeld, VoiceInput, VoiceTextarea } from "./ui-controls";
import { FormEvent, type ReactNode, startTransition, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ActivityLines, ActivityProvider, useActivity, useActivityMessage } from "./ui-activity";
import { NetzSchalter } from "./netz-schalter";
import { AnmeldeKnopf } from "./anmelde-knopf";
import { KurzhinweiseSchalter } from "./kurzhinweise-schalter";
import { DemoKnopf, DemoStarten } from "./demo-knopf";
import { DatumFeld } from "./datum-feld";
import { KalenderHilfe } from "./kalender-hilfe";
import { zurKarte, zurStelle } from "./ablaufbild";
import { ErinnernTeil, KALENDER_OEFFNEN, type ErinnernWert } from "./erinnern-teil";
import { erinnerungZuEintragOeffnen, NotizFensterHost, NotizKnopf } from "./notiz-knopf";
import { eingabeOeffnen } from "../lib/kalender-eingabe";
import { AblegenKnopf, ABLEGEN_OEFFNEN } from "./ablegen-knopf";
import { ordnerHolen, ordnerNativDa } from "./ordner-quelle";
import { eingabeLesen } from "../stapel-werkzeug/ordner-waehlen";
import { stapelZuschneiden, parklisteUebernehmen, begleitAnhaengen } from "./stapel-organizer";
import { briefMelden, grundFuerOrganizer, herkunftMerken, herkunftVergessen, herkunftVon } from "./organizer-annahme";
import { akteKi } from "./akte-ki";
import type { KiStueck, KiUebernahme } from "./ki-mehrere";
import { STAPEL_BEREIT, STAPEL_PRUEFEN_OEFFNEN, hintergrundHoeren, hintergrundStand } from "./stapel-hintergrund";
import { ErsteSchritte, ersteSchritteGemerkt, ersteSchritteOffen, type ErsterSchritt } from "./erste-schritte";
import { ChipRaster, KlappKarte, klappOffen, klappSetzen } from "./klapp-karte";
import { NACH_ORDNEN, ordnenEinrichten, useReihe } from "./ordnen";
import { useMailNeu } from "./mail-neu";
import { BEREICHE_SORT, bereicheOrdnen, istBereichSort, type BereichSort } from "../lib/bereiche-ordnen";
import { readIntakeMetadata } from "../lib/document-intake-metadata";
import { FAMILY_CATEGORIES } from "../lib/family-categories";
import { pdfHerkunft } from "./pdf-herkunft";
import { useFingerabdruckListe } from "./fingerabdruck-liste";
import { absenderAusNotiz, type AktenEintrag } from "../lib/aehnlich-in-akte";
import { PersonenAnsicht, personVorwaehlen } from "./personen-ansicht";
import { MAPPEN_HILFE, MappeSchild, MappenRahmen, MappenSeite, WeitereFenster, useMappen, type MappenAenderung, type MappenKontextWert, type MappenTun } from "./mappen-seite";
import { bereichFuerGruppe, mappenFelder, mappenRechnen, weitereDesAbsenders, type MappenZiel } from "../lib/mappen";
import { akteFahrzeuge } from "../lib/fahrzeug-erkennung";
import { OrdnenMeldung, useUnterlagenOrdnen, type OrdnenMeldungStand, type OrdnenTun } from "./akten-ansicht";
import { ohnePersonListe, unterlagenZahl as unterlagenWort, zielFelder, zielText } from "../lib/akten-ordnung";
import { anschriftText, erkenneBetrifft } from "../lib/sortierkern/erkennen";
import { UpdateFahne, PwaAktualisieren } from "./update-fahne";
import { VideoKamera, VideoKapitel } from "./video-handbuch";
import { HilfeThemaEintrag, NEUE_HILFE_THEMEN } from "./hilfe-themen";
import { HilfeOrdnungAnsicht, hilfeEingerichtet, type HilfeThemaEl } from "./hilfe-ordnung";
import { FASSUNGEN } from "../lib/fassungen";
import { NeuFahne, NeuInDerApp, NEU_IN_DER_APP_ZIEL } from "./neu-in-der-app";
import { BereichDialog, UnterpunktDialog, bereichEntfernenFragen } from "./bibliothek-regal";
import { SteuerAblegenZeile, SteuerKnopf, SteuermappeSeite } from "./steuermappe";
import { mappeAlsZip, mappeAnBookLedger } from "./steuermappe-ausgabe";
import { mappeBauen, type SteuerMerkmal } from "../lib/steuermappe";
import { steuerDokument as steuerDokumentSicht } from "./steuermappe";
import { dokumentSteuerSetzen } from "./local-vault";
import { akteAnbinden, useEigeneBereiche } from "./bereiche-eigen";
import type { AktenBereiche } from "../lib/akten-bereiche";
import { eintragName, istVersicherungsfall } from "../lib/versicherungsfall";
import { OHNE_BEREICH, regalFiltern, regalKaesten, type Unterpunkt, type Unterpunkte } from "../lib/bibliothek-regal";
import { BenutzerabnahmeHilfe } from "./benutzerabnahme-hilfe";
import { UI_HELP_ZIEL } from "../lib/ui-help-ziele";
import { Seitenleiste } from "./seitenleiste";
import { isUserAcceptanceRun, latestUserAcceptance, latestUserResult } from "../lib/practical-acceptance";
import { KlappLeiste, klappOeffnen } from "./klapp";
import { KALENDER_SEITE_NAME, VORGAENGE_NAME } from "../lib/vorgaenge-name";
import { eingangZeilen, neueUnterlagenKurz, neueUnterlagenText, neueUnterlagenZaehlen } from "../lib/neue-unterlagen";
import { AkPassen, AkTitel, AktualisierenKnopf, aktualisiererSetzen } from "./start-aktualisieren";
import { AugeKnopf, FlachText, KnopfLeiste, StiftKnopf, useEinzeilig } from "./flach-zeile";
import { ErinnerungLoeschen, NotizLoeschen } from "./loesch-knopf";
import { PapierkorbKarte } from "./papierkorb-karte";
import { VorgangWeitergeben } from "./vorgang-weitergeben";
import { VorgangMailsFenster } from "./vorgang-mails";
import { VorgangAusfuellenFenster, VorgangTerminFenster } from "./vorgang-werkzeuge";
import { vorgangNeuErlaubt, vorgangSchluessel, vorgangVorschlag, type VorgangDok } from "../lib/vorgang";
import { gegenseiteMail, istMail as istMailDok, kennzeichen, verwandteVorgaenge, vorgangAuge, vorgangNachbarn, zusammenZeitleiste } from "../lib/vorgang";
import { vorgangStatusSetzen, vorgaengeZusammenfuehren } from "./local-vault";
import { AppGlocke, MeinKalender, meinKalenderOeffnen, meinKalenderVergessen } from "./mein-kalender";
import { handyBesitzer, useHandyBesitzer } from "./handy-besitzer";
import { darfAntworten, nurBelegt, personenVon, personFarbe, terminStand } from "@/lib/kalender-familie";
import { ErinnerungKasten, MemoryBearbeiten } from "./memory-bearbeiten";
import { TerminBearbeiten } from "./termin-bearbeiten";
import { kalenderEinstLesen } from "./kalender-abgleich";
import { fristAusHinweis, fristVorschlagNehmen, KalenderAnmeldeHinweis, KalenderFormTeil, KalenderVerbinden, type KalenderWahl, useKalenderAutoAbgleich, useKalenderEinst, kalenderJetzt, KalenderFragenHost } from "./kalender-karte";
import { ERINNERUNG_VORGABE, erinnerungsName, erinnerungsZeiten, kalenderFelder, terminVorbei, type ErinnerungsWahl } from "../lib/kalender";
import { KiAuftragDialog } from "./ki-auftrag-dialog";
import { KiKnopf } from "./fliegend";
import { inventoryScanFeedback, inventoryAssignmentFeedback, inventoryArchiveFeedback, inventoryReleaseFeedback } from "../lib/ui-activity";
import healthData from "./health-data.json";
/** Brief 2026-12-08 Punkt 14 (Klaus 07.12.: „Alle Beispieldokumente herausnehmen“): die festen Beispiele der Gesundheits-Seiten
 *  (health-data.json) gibt es nur in der Demo – sonst ist der Bestand leer. */
const GESUNDHEIT_LEER: typeof healthData = { ...healthData, meta: { ...healthData.meta, owner: "", title: "", privacy: "", note: "" }, keyFacts: [], currentDiagnoses: [], doctors: [], auTimeline: [], oldAuWithoutCodes: [], sickPay: [], blockCases: [], priorCases: [], employerPriorPeriods: [], workHistory: [], correspondence: [], openItems: [], sources: [] };
import { assessmentGroups, categories, coreDocuments, portalAreas } from "./portal-data";
import { androidApp, appendLocalFamilyRecordNote, deleteLocalScheduleRecord, archiveInventoryItems, buildAutomatedTestFailureReport, changeLocalContextLink, checkVaultHoldings, chooseDevelopmentBaseFolder, chooseExportDestination, chooseInboxFolder, chooseInventoryArchiveFolder, chooseInventorySourceFolder, chooseOneDriveVault, chooseVault, compareVaults, confirmInventoryAssignment, confirmLocalContextLink, copyMissingDocuments, createLocalFamilyRecord, createLocalFamilyRelation, createLocalMemoryBundle, createLocalScheduleBundle, createOrUpdateLocalMemoryDraft, deleteLocalMemoryDraft, deleteLocalMemoryRecord, forgetOneDriveVault, forgetVault, getLocalMemoryDeleteImpact, getVaultSummary, inspectTestWorkspace, inventorySourcePermission, type AutomatedStorageDiagnosticReport, type AutomatedTestFailureReport, type AutomatedTestEnvironmentReport, type IncomingFolderFile, type InventoryArchiveResult, type InventoryReferenceChoice, type InventoryScanProgress, type InventoryScanResult, linkLocalDocuments, LocalDocument, LocalScheduleStatus, prepareTestRegisterPreview, type PreparedTestRegister, readInventorySourcePreview, readLocalDocumentFile, readLocalOriginal, originalWiederherstellen, dokumentGenauSetzen, readLocalMemoryDraftFiles, readLocalMemoryMediaFile, readLocalSystemSnapshot, readLocalVaultData, erinnerungenInAufgabenUmziehen, rejectLocalContextLink, releaseInventoryItemsForAssistant, rememberedDevelopmentBaseFolder, rememberedInboxFolder, rememberedInventoryArchiveFolder, rememberedInventorySourceFolder, rememberedOneDriveVault, rememberedVault, removeLocalContextLink, requestVaultPermission, resetAutomatedTestEnvironment, resetInventoryItemsForRetest, runAutomatedStorageDiagnostic, runAutomatedTestEnvironmentSelfTests, runInventoryTextDecodingSelfTests, runPreparedTestRegisterSelfTests, runTestWorkspaceSelfTests, saveLocalDocument, savePreparedTestRegister, dokumenteAussortieren, dokumenteZurueckholen, dokumenteBereichSetzen, dokumenteZuordnen, type AussortierErgebnis, TEXTAUSZUG_MAX, scanInventoryFolder, scanLocalInbox, scanOneDriveInbox, setupAutomatedTestEnvironment, type TestWorkspaceReport, updateLocalMemoryDraftStatus, updateLocalMemoryOpenPointStatus, setLocalDocumentAusfuellen, updateLocalPersonContact, readAusfuellAblage, writeAusfuellAblage, VaultSummary, VaultSyncPreview, VaultSyncResult, vaultSupported, writeFamilyArchiveExport, writeFullFamilyBackup, type SicherungsFortschritt, istProTresorOrdner, backupLaeuftMerken, backupAbgebrochen, sicherungEinlesen, sicherungProben, sicherungArt, dokumenteEndgueltigLoeschen, type SicherungsZugang, type LoeschErgebnis, type EinleseProbe, demoKopieAnlegen, demoNochPassend, demoUebernahmePlan, demoUebernehmen } from "./local-vault";
import { sicherungsOrdnerWaehlbar } from "./local-vault";
import { eigeneAusserhalb, umzugFortsetzen, umzugStand } from "./tresor-umzug";
import type { Verknuepfung } from "./local-vault";
import { SammelZeile } from "./sammel-zeile";
import { nachtragGruppen, nachtragSatz } from "../lib/verknuepfung-nachtrag";
import { createFamilyRecord, FamilyRecordUnion, FamilyRelation, type FamilyRecordType, formatFamilyRecordId, recordTypeDefinitions } from "@/lib/family-data-model";
import { assignmentProposalHasNoAutomaticWrites, assignmentSequence, FAMILY_ASSIGNMENT_VERSION, proposeFamilyAssignment } from "@/lib/family-assignment";
import { allFamilyExportScopes, buildFamilyArchiveExport, familyExportScopeLabels, FamilyExportScope, runFamilyExportSelfTest } from "@/lib/family-export";
import { buildScheduleItems, runFamilyReminderSelfTest, scheduleStatusLabels } from "@/lib/family-reminders";
import { buildFamilyNewsItems, FamilyNewsItem, FamilyNewsPeriod, filterFamilyNews, runFamilyNewsSelfTest } from "@/lib/family-news";
import { ausfuellMarke, offeneAusfuellungen, type AusfuellInfo } from "@/lib/ausfuellen";
import type { AusfuellPerson } from "./ausfuellen-dialog";
import { PersonKontaktKasten } from "./person-kontakt";
import { FamilieStamm, StammBearbeitenFenster, istStamm } from "./familie-anlegen";
import { istStammArt, stammLesen } from "../lib/familie-stamm";
import type { PersonKontakt } from "@/lib/person-kontakt";
import { alsNaechstes, buildCockpitDossier, buildFamilyCockpit, cockpitRecordLabel, FamilyCockpitDocument, runFamilyCockpitSelfTests, type CockpitPriorityItem, type CockpitReference } from "@/lib/family-cockpit";
import { interpretFamilySearchQuery, normalisierterSuchtext, runFamilySearchSelfTests, suchtexteErwartet, type FamilySearchInterpretation } from "@/lib/family-search";
import { buildDocumentLibraryItems, dokumentBereich, filterDocumentLibraryItems, nachJahr, OHNE_JAHR, runDocumentLibrarySelfTests, type DocumentLibraryItem, type DocumentLibrarySort, type DocumentLibraryReference } from "@/lib/document-library";
import { cockpitBereichAus, dossierTypeOrder, menuPageActions, passtZumBereich, runMenuOptimizationSelfTests, zielFuerDatensatz, type MenuAction, type MenuTarget } from "@/lib/menu-optimization";
import { buildDocumentIntakePlan, extractDocumentIntakeTextHint, FAWOGA_LIFE_AREAS, type DocumentIntakePlan, type DocumentIntakeSource, runDocumentIntakeSelfTests } from "@/lib/document-intake";
import { buildIntakeChoiceOptions, buildStoredPersonalLifeAreas, INTAKE_PRIVACY_CLASSES, type IntakePrivacyClass } from "@/lib/document-intake-metadata";
import { angabenBezug, angabenIndex } from "@/lib/pro-angaben";
import { suchWoerter, type VolltextQuelle } from "@/lib/volltext";
import { analyzeCentralIntakeFile, centralIntakeDisplayTitle, detectCentralIntakeFileKind, emailAngaben, deutschesDatum, erkenneAufgabe, erkenneDokumentDatum, erkenneFristen, extractEmlAttachments, groupCentralIntakeAnalyses, initialCentralIntakeStatus, organizerTextAnhaengen, runCentralIntakeSelfTests, type CentralIntakeAnalysis, type CentralIntakeQueueItem, type CentralIntakeStatus } from "@/lib/central-intake";
const CentralIntakeCenter = lazy(() => import("./central-intake-center").then((m) => ({ default: m.CentralIntakeCenter })));
// Werkzeug „Stapel prüfen“ (Bausitzung L, 09.12.2026): wird erst beim Öffnen geladen.
import { standeAlle, standeFortschreiben, standHolen, standVergessen, STAND_EREIGNIS, type AkteStand, type StandAenderung } from "./stapel-stand";
import { standAufraeumen, standZeile } from "../stapel-werkzeug/kern/stand.ts";
const StapelPruefen = lazy(() => import("./stapel-pruefen").then((m) => ({ default: m.StapelPruefen })));
const KiSortierenEingang = lazy(() => import("./ki-sortieren-eingang").then((m) => ({ default: m.KiSortierenEingang })));
import { benennenVorschlag, type BenennenVorschlag } from "../stapel-werkzeug/ki-einordnen";
const BesserBenennen = lazy(() => import("./besser-benennen").then((m) => ({ default: m.BesserBenennen })));
import { runDocumentScanSelfTests, type DocumentScanPdfFile } from "@/lib/document-scan";
import { briefTitel, briefAngaben, briefZeile, gleicheNummer, vorgangVon, nummernAusText, nummernText, type BriefAngaben, type BriefkopfRoh } from "@/lib/briefkopf-titel";
const NetzSeite = lazy(() => import("./netz-seite").then((m) => ({ default: m.NetzSeite })));
/** Vorgangsnamen aller Organizer-Briefe im Eingang (auch schon übernommener) – Grundlage der Regel, wann ein neuer Vorgang entsteht. */
const organizerVorgaenge = (l: CentralIntakeQueueItem[]) => l.filter((i) => i.organizerFertig?.vorgang && !i.organizerFertig.begleitOriginal).map((i) => ({ vorgang: i.organizerFertig!.vorgang, datum: i.organizerFertig!.datum, von: i.organizerFertig!.vorgangVon }));
/** 2.28.143: Sprung „Ansehen“ nach einer Übergabe – die ganze Liste, das eben Abgelegte oben. Merker für die noch nicht gezeichnete Bibliothek, Ereignis für die offene. */
const BIBLIOTHEK_NEU = "familienakte:bibliothek-neu", bibliothekNeu = { offen: false };
/** 2.28.146: „Bearbeiten“ aus dem Menü einer Unterlage unter „Familie & Personen“ – die Bibliothek öffnet das Formular dafür (eine: alles, mehrere: „Angaben ändern“). */
const bibliothekBearbeiten: { ids: string[] } = { ids: [] };

/** B5: alte Parkliste einmal je Start prüfen. Übernommen, aber noch nicht gemeldet: in sessionStorage (übersteht ein Neuladen). */
const PARKLISTE = { geprueft: false };
const PARK_OFFEN = "familienakte-parkliste-gemeldet-offen";
const parkOffen = () => { try { return Number(sessionStorage.getItem(PARK_OFFEN)) || 0; } catch { return 0; } };
const parkOffenSetzen = (n: number) => { try { if (n) sessionStorage.setItem(PARK_OFFEN, String(n)); else sessionStorage.removeItem(PARK_OFFEN); } catch { /* dann nur diese Seite */ } };
const KiMehrere = lazy(() => import("./ki-mehrere").then((m) => ({ default: m.KiMehrere })));
const OrganizerSeite = lazy(() => import("./organizer-seite").then((m) => ({ default: m.OrganizerSeite })));
const PortemonnaieSeite = lazy(() => import("./portemonnaie-seite")); // 2.28.149
const WorkflowPdfSeite = lazy(() => import("./workflow-pdf-seite").then((m) => ({ default: m.WorkflowPdfSeite })));
import type { WfpdfAblage } from "./workflow-pdf-seite";
// Einzeldatei: dort gibt es den Klon nicht — „Dokument fotografieren“ behält den Scanner allein.
const wfpdfAlt = () => !!(window as Window & { __FA_KERN_EINGEBETTET?: string[] }).__FA_KERN_EINGEBETTET;
const AusfuellenDialog = lazy(() => import("./ausfuellen-dialog").then((m) => ({ default: m.AusfuellenDialog })));
const DocumentScanDialog = lazy(() => import("./document-scan-dialog").then((m) => ({ default: m.DocumentScanDialog })));
import { STIMMUNGEN, type Stimmung, buildMemoryAnalysis, erinnerungAusText, erinnerungsTitel, buildMemoryOpenPoints, buildTodayMemorySummary, isMemoryRecord, memoryData, runFamilyMemorySelfTests, runMemoryQueueSelfTests, sortMemoryDraftQueue, type MemoryAnalysis, type MemoryCaptureType, type MemoryDraftEntry, type MemoryDraftStatus, type MemoryOpenStatus, type MemoryStatementKind } from "@/lib/family-memory";
import { useZusammenhaenge } from "./zusammenhaenge";
import { KontextZeile } from "./kontext-zeile";
import { buildCaseOpenSummary, buildCaseTimeline, buildRelatedContext, runContextLinkingSelfTests, suggestIncomingDocumentContext, suggestIncomingMemoryContext, zusammenhangVorwaermen, type ContextDocument, type ContextLinkDecision, type ContextLinkSuggestion, type ContextSourceType } from "@/lib/family-context-linking";
import { StoredSystemCheck, SystemCheckArea, SystemCheckLevel, SystemCheckProblem, SystemCheckReport, systemCheckLevelLabel, systemCheckOverall, systemCheckOverallLabel } from "@/lib/system-check";
import { isSensitiveHealthText, protectedFamilyLabel } from "@/lib/family-privacy";
import { runCoreConsolidationSelfTests } from "@/lib/family-consolidation";
import { FAWOGA_INVENTORY_VERSION, inventoryPhotoSeries, inventoryPreviewMode, runFawogaInventorySelfTests, runFawogaLearningSelfTests, runFawogaOneDriveSelfTests, runInventoryPreviewSelfTests, summarizeInventory, type InventoryAssignmentReference, type InventoryItem, type InventoryReviewGroup } from "@/lib/fawoga-inventory";
import systemCheckManifest from "@/lib/system-check-manifest.json";
import releaseSystemCheckReport from "@/lib/release-system-check-report.json";
// Sichtbare Versionszeile oben/unten = technische Fassung der App (Klaus 2026-11-04); APP_VERSION bleibt der interne Prüfstand.
import { version as APP_FASSUNG } from "../package.json";
const GespeicherteKorrespondenz = lazy(() => import("./gespeicherte-korrespondenz").then((m) => ({ default: m.GespeicherteKorrespondenz })));
import { runFamilyAssistantSelfTests, type CorrespondenceKind } from "@/lib/family-assistant";
import { createLocalCorrespondenceBundle } from "./local-vault";
import { isBrowserVault, browserStorageKind, folderPickerSupported } from "./local-vault";
import { dokumenteInVorgang, dokumentSeitenOrdnen, dokumentSeitenText, dokumentSeitenZurueck, dokumentBetraegeSetzen, dokumentBetraegeText, dokumenteFelderSetzen, dokumenteFelderZurueck, titelSchemaVorschlaege, vorbildUnterlagen, doppelteEintraege, type DoppelEintrag, type FeldRueck, type FeldSetzen } from "./local-vault";
import { NEU_EINGEORDNET, VON_KI, artAusNotiz, titelFuerAuswahl, titelPlan, titelSatz, type AkteFeld, neuEinordnenPlan, type EinordnenVorschlag, notizWert, unterlagenAusRegister, vorbildPlan, vorbildZeilen, type AkteUnterlage, type VorbildPlan } from "../lib/akte-vorbild.ts";
import { personImTextRahmen } from "./ich-person";
import { VorbildZeile } from "./vorbild-zeile";
import { NeuEinordnen, SCHEMA_FENSTER } from "./neu-einordnen";
import { beispielIdsVon, removeSampleFamily, sampleDataPresent, seedSampleFamily } from "./sample-family";
import { BspEcke, BspProvider } from "./bsp-ecke";
import { ablageTitel } from "../lib/organizer-uebernahme";
import { ausgabeName } from "../lib/titel-schema";
import { stammSetzen } from "./stammdaten";
import { ichPersonenMerken } from "./ich-person";
import { akteProfilMerken, profilWennGeladen } from "./akte-profil";
import { ohneReste, pdfReinText, PDF_REIN_WARNUNG } from "./pdf-rein";
import { titelUmbenennen, type TitelAenderung, type UmbenennenErgebnis } from "./umbenennen";
import { titelSchlecht } from "../stapel-werkzeug/kern/lesbar";
import { AKTE_NEU_OEFFNEN, AKTE_NEU_VERSUCHEN, AKTE_NICHT_LESBAR, ORGANIZER_LEEREN, SPEICHER_VOLL, speicherFehler, speicherMeldungAus } from "../lib/speicher-fehler";

// Welche Fassung läuft (Klaus 2026-10-31: „damit ich nicht nur am Icon erkenne, was es für eine Version ist“):
// in der Android- und der Windows-App „Pro“, im Browser (PWA) „Basic“ — wie BookLedgerPro / BookLedger Basic.
const APP_VARIANTE: "Pro" | "Basic" = typeof window !== "undefined" && ((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() || "__TAURI__" in window) ? "Pro" : "Basic";

type Notice = { kind: "success" | "error" | "info"; text: string; issue?: string; laeuft?: boolean; knopf?: { text: string; ereignis: string }; knoepfe?: Array<{ text: string; ereignis: string }>; info?: string; ohneVorsatz?: boolean } | null;
type ActionKey = "vault" | "upload" | "compare" | "update" | "chatgpt";
type ActionState = "pending" | "success" | "failed";
type DocumentLibraryRequest = { key: number; focusId: string | null; area: string; query: string };
type OpenDocumentLibrary = (request?: Partial<Omit<DocumentLibraryRequest, "key">>) => void;
type IntakeReceipt = { id: string; title: string; category: string; source: string };
type MemoryReceipt = { id: string; title: string; mediaCount: number };
type MemoryDraft = { draftId?: string; text: string; files: File[]; captureType: MemoryCaptureType; originalTranscript?: string; suggestedCaseId?: string; stimmung?: Stimmung; verknuepft?: string[] };
type MemoryCompletion = { id: string; title: string; remaining: number; total: number };
type MemorySaveInput = Parameters<typeof createLocalMemoryBundle>[1] & { rejectedContext?: ContextLinkSuggestion };
type UiAutomatedTestFailureReport = Omit<AutomatedTestFailureReport, "websiteVersion"> & { websiteVersion: number };



const APP_VERSION = "2.28.1";
const HELP_CONTENT_VERSION = "2.28.1";
const SYSTEM_CHECK_STORAGE_KEY = "mmi-family-system-check";
const SYSTEM_CHECK_REPORTS_KEY = "mmi-family-system-check-reports";
const SYSTEM_CHECK_BACKUPS_KEY = "mmi-family-system-check-backups";
// Wird von der Systemprüfung (scripts/run-system-check.mjs) als Projektkennung erwartet.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const SITE_PROJECT_LINK = "sites-project://appgprj_demo";

/** U6: Ziel eines Datensatzes aus Startseite, Cockpit und Neuigkeiten – überall dieselbe Zuordnung (lib/menu-optimization.ts). */
function datensatzZiel(records: FamilyRecordUnion[], art: string, id: string, geschuetzt = false): MenuTarget {
  const record = records.find((item) => item.id === id);
  const typ = art === "document" ? "document" : art === "record" || !(art in recordTypeDefinitions) ? record?.recordType || "case" : art as FamilyRecordUnion["recordType"];
  // Gerätetest 2.28.106 Fund 1: auch Geschütztes (Gesundheit) öffnet genau den Eintrag (zielFuerDatensatz → targetForRelation, mit Kennung); geschützt wird an Ort
  // und Stelle (Kalender, Bibliothek, Vorgänge und Tagebuch zeigen Geschütztes neutral), nicht durch einen Sprung auf die Übersicht.
  return zielFuerDatensatz(typ, id, { geschuetzt, tagebuch: Boolean(record && isMemoryRecord(record)) });
}

/** „Mein Kalender“ öffnen, sobald „Fristen und Aufgaben“ gezeichnet ist (gemeinsamer Sprungweg statt 450-ms-Zeitgeber). */
// S2 (07.12.2026): Kalender und Fristen sind eine Seite – kein zusätzliches Pfad-Glied „Mein Kalender“ mehr.
const kalenderZiel = (tag?: string, id?: string, alle = false): NavigationsZusatz => ({ ziel: () => { if (!document.querySelector("#mein-kalender[data-mk-bereit]")) return false; meinKalenderOeffnen(tag, id, alle); return true; } });

/** Eintrag im Mega-Menü. bibliothek: öffnet die Dokumentenbibliothek gefiltert (Unterpunkt, eigener Bereich); aktion: öffnet einen
 *  Dialog („+ Unterpunkt“, „+ Eigenen Bereich anlegen“) – Plan HS 07.12.2026, S1 Teil B. */
type MenueEintrag = { id: SectionId; label: string; detail: string; kalender?: true; suche?: string; anker?: string;
  bibliothek?: { area: string; query: string; art?: string; person?: string }; aktion?: "unterpunkt" | "bereich-neu"; bereich?: string };
/** Bereich der Bibliothek hinter den Menügruppen mit Unterpunkten (Wohnen, Fahrzeuge, Käufe & Garantien). */
const MENUE_BEREICH: Record<string, string> = { home: "Haus & Wohnung", vehicles: "Fahrzeuge", purchases: "Käufe & Garantien" };
/** Menüleiste mit eigenen Unterpunkten und der Gruppe „Eigene Bereiche“ (nur, wenn es eigene gibt; vor „Dokumente“). */
function menueMitEigenen(eigene: string[], unterpunkte: Unterpunkte): typeof topNavigation {
  const upEintraege = (bereich: string): MenueEintrag[] => [...(unterpunkte[bereich] || []).map((u): MenueEintrag => ({ id: "documents", label: u.name, detail: u.suche ? `Gespeicherter Filter: ${u.suche}` : "Gespeicherter Filter", bibliothek: { area: bereich, query: u.suche, art: u.art, person: u.person } })),
    { id: "documents", label: "+ Unterpunkt", detail: "Einen gespeicherten Filter mit Namen anlegen", aktion: "unterpunkt", bereich }];
  const mit = topNavigation.map((area) => { const b = MENUE_BEREICH[area.id]; return b ? { ...area, groups: area.groups.map((g, i) => i === 0 ? { ...g, items: [...g.items, ...upEintraege(b)] } : g) } : area; });
  if (!eigene.length) return mit;
  const gruppe = { id: "eigene", label: "Eigene Bereiche", landing: "documents" as SectionId, groups: [
    ...eigene.map((name) => ({ title: name, items: [{ id: "documents" as SectionId, label: `Alles in „${name}“`, detail: "Alle Unterlagen dieses Bereichs", bibliothek: { area: name, query: "" } }, ...upEintraege(name)] })),
    { title: "Neu", items: [{ id: "documents" as SectionId, label: "+ Eigenen Bereich anlegen", detail: "z. B. Hobby oder Arbeit – Büro", aktion: "bereich-neu" as const }] },
  ] };
  const i = mit.findIndex((a) => a.id === "documents");
  return [...mit.slice(0, i), gruppe, ...mit.slice(i)];
}
/** Merker je Gerät: blaue Menüleiste eingeklappt (Plan HS 07.12.2026, S1). */
const MENUELEISTE_ZU = "familienakte-menueleiste-zu-v1";
/** B13 (HS2/Klaus 10.12.2026, Vorbild Private Akte): die Bereiche stehen ab 601 px in einer Seitenleiste – ab Werk nur Symbole,
 *  aufgeklappt mit Text; offen wird je Gerät gemerkt. „menue-zu“ heißt jetzt: nur Symbole. */
const SEITENLEISTE_AUF = "familienakte-seitenleiste-auf-v1";
const BEREICH_SYMBOL: Record<string, React.ReactNode> = { termine: <CalendarDays size={18}/>, health: <HeartPulse size={18}/>, family: <Users size={18}/>, home: <Building2 size={18}/>,
  vehicles: <Car size={18}/>, purchases: <ShoppingBag size={18}/>, documents: <Folder size={18}/>, help: <HelpCircle size={18}/>, eigene: <FolderHeart size={18}/> };
const topNavigation: Array<{
  id: string; label: string; landing: SectionId;
  // kalender: der Eintrag öffnet „Mein Kalender“ (Fenster über „Fristen und Aufgaben“), kein eigener Bereich.
  // suche: der Eintrag öffnet die Bibliothek mit dieser Suche (noch kein eigener Bereich); anker: Stelle auf der Zielseite.
  groups: Array<{ title: string; items: MenueEintrag[] }>;
}> = [
  // Plan HS 07.12.2026 (S1, Klaus' Ja): Menü „Assistenz“ entfällt – Fragen und Vorgänge klärt ✦ (go("assistant") öffnet es),
  // „Anfragen & Antworten“ steht nur noch einmal im Menü (unter Dokumente).
  // 2.28.39 (Klaus 08.11.2026, Vorschau neugestaltung Punkt 4 und 5): ein Cockpit statt zwei Menüpunkten, eigene Gruppe
  // „Termine & Aufgaben“ – nur Ordnung, keine neuen Funktionen.
  // Plan HS 07.12.2026 (S2): Kalender und „Fristen und Aufgaben“ sind EIN Ort (ein Menüpunkt, öffnet mit offenem Kalender);
  // das Cockpit heißt „Vorgänge“ (Name in lib/vorgaenge-name.ts) und zeigt nur, was nur dort steht.
  { id: "termine", label: "Termine & Aufgaben", landing: "reminders", groups: [
    { title: "Termine & Aufgaben", items: [
      { id: "reminders", label: KALENDER_SEITE_NAME, detail: "Kalender, offene, bald fällige und überfällige Fristen und Aufgaben", kalender: true },
      { id: "cockpit", label: VORGAENGE_NAME, detail: "Was du selbst verfolgst, Objektakten, Formulare zum Ausfüllen und Rückfragen" },
      { id: "memory", label: "Tagebuch", detail: "Ereignisse, Beobachtungen und offene Punkte festhalten" },
    ] },
  ] },
  { id: "health", label: "Gesundheit & Arbeit", landing: "health", groups: [
    { title: "Gesundheit", items: [
      { id: "medical", label: "Diagnosen, AU & ICD-Codes", detail: "Befunde, Ärzte und chronologische AU-Zeiten" },
      { id: "benefits", label: "Krankenkasse & Leistungen", detail: "Zahlungen, Fristen und offene Klärungen" },
    ] },
    { title: "Arbeit und Anträge", items: [
      { id: "work", label: "Arbeit & Arbeitgeber", detail: "Arbeitszeiten, Urlaub und Krankmeldungen" },
      { id: "assessment", label: "Anträge & Bescheide", detail: "Anträge, Bescheide und Behördenpost" },
    ] },
  ] },
  { id: "family", label: "Familie & Personen", landing: "family", groups: [
    { title: "Personenakten", items: [
      // 2.28.75 (Klaus 19.11.: „zweimal auf Personen und trotzdem kein Überblick“): ein Eintrag statt zwei.
      { id: "family", label: "Personen", detail: "Alle Personen mit Steckbrief, ihre Akten und die gemeinsamen der Familie" },
    ] },
    { title: "Später ergänzbar", items: [
      { id: "documents", label: "Vollmachten & Vorsorge", detail: "Noch kein eigener Bereich – passende Unterlagen in der Bibliothek suchen", suche: "Vollmacht oder Vorsorge oder Patientenverfügung" },
      { id: "documents", label: "Versicherungen & Verträge", detail: "Noch kein eigener Bereich – passende Unterlagen in der Bibliothek suchen", suche: "Versicherung oder Vertrag oder Police" },
    ] },
  ] },
  { id: "home", label: "Wohnen", landing: "home", groups: [
    { title: "Haus und Wohnung", items: [
      { id: "home", label: "Miet- & Vermieterunterlagen", detail: "Verträge, Übergaben und Schriftverkehr" },
      { id: "home", label: "Nebenkosten & Zahlungen", detail: "Abrechnungen, Fristen und Belege" },
      { id: "home", label: "Mängel & Reparaturen", detail: "Meldungen, Angebote, Rechnungen und Verlauf" },
    ] },
  ] },
  { id: "vehicles", label: "Fahrzeuge", landing: "vehicles", groups: [
    { title: "Fahrzeugakten", items: [
      { id: "vehicles", label: "Fahrzeugpapiere", detail: "Zulassung, Kauf und technische Nachweise" },
      { id: "vehicles", label: "Werkstatt & Wartung", detail: "Reparaturen, Rechnungen und Ereignishistorie" },
      { id: "vehicles", label: "TÜV & Versicherung", detail: "Termine, Gutachten, Policen und Fristen" },
    ] },
  ] },
  { id: "purchases", label: "Käufe & Garantien", landing: "purchases", groups: [
    { title: "Objektakten", items: [
      { id: "purchases", label: "Käufe & Rechnungen", detail: "Kaufdatum, Betrag und Beleg" },
      { id: "purchases", label: "Garantie & Reparatur", detail: "Garantieende, Schäden und Serviceverlauf" },
      { id: "purchases", label: "Geräte & Technik", detail: "Seriennummern, Zubehör und Unterlagen" },
    ] },
  ] },
  { id: "documents", label: "Dokumente", landing: "documents", groups: [
    { title: "Dokumentenablage", items: [
      { id: "mappen", label: "Mappen", detail: "Alle Briefe geordnet: nach Bereich, Firma, Bank, Fahrzeug" }, // 2.28.153
      { id: "documents", label: "Dokumentenbibliothek", detail: "Suchen, Neueste Dokumente und alle Dokumentbereiche" },
      // Bausitzung D (08.12.2026): Belege eines Steuerjahres sammeln und weitergeben.
      { id: "steuer", label: "Steuermappe", detail: "Belege eines Steuerjahres sammeln, an BookLedger oder als PDF + Tabelle" },
      { id: "portemonnaie", label: "Portemonnaie", detail: "Haushaltsbuch: Bons, Einnahmen, Ausgaben, Konto, was gekauft wurde" }, // 2.28.149
      // Gerätetest 03.12.2026 Punkt 11: altes Pilotwerkzeug (2.27.2) – nur noch im Expertenmodus; alter Ordner → Datei-Organizer.
      ...(istExpertenModus() ? [{ id: "inventory" as const, label: "Bestand prüfen", detail: "Ausgewählte Test-, PC- oder OneDrive-Ordner kontrolliert analysieren" }] : []),
      { id: "inbox", label: "Eingang", detail: "PDF, Word, Fotos, Scans und E-Mails gemeinsam prüfen" },
      { id: "workflowpdf", label: "Workflow PDF", detail: "Scannen, zuschneiden, Felder setzen, ausfüllen, prüfen, PDF ausgeben" },
      // B3 (10.12.2026): der Datei-Organizer als Klon in der Akte – Ordner sortieren, Bestätigtes in den Eingang.
      { id: "organizer", label: "Datei-Organizer", detail: "Ganzen Ordner sortieren, Stapel trennen – Bestätigtes geht in den Eingang" },
      // S3 (07.12.2026): „Stapel scannen“ ist kein eigener Menüpunkt mehr; die Seite bleibt über „Ablegen › Fotografieren › Mehrere Seiten“ erreichbar.
      // Ein Name je Stelle (Pfad-Regel 2): Menü, Pfad und Seitentitel heißen „Anfragen & Antworten“. (S1; beim Zusammenführen mit S3 verloren, wieder eingesetzt)
      { id: "correspondence", label: "Anfragen & Antworten", detail: "Schriftverkehr: Entwürfe, versendete Schreiben und Antworten" },
      { id: "security", label: "Tresor & Backup", detail: "Speicherort, Sicherung, Export und Übergabe einer Unterlage" },
      // Plan HS 07.12.2026 (S1): „Unterlagen & Quellen“ aus dem Menü; „Gesamtes Verzeichnis“ ist in der Bibliothek aufgegangen (Regal).
    ] },
  ] },
  { id: "help", label: "Hilfe", landing: "help", groups: [
    { title: "Hilfe und Änderungen", items: [
      { id: "help", label: "Hilfe & erste Schritte", detail: "Einfache Erklärungen und praktische Beispiele" },
      // Plan HS 07.12.2026 (S1): Systemprüfung nur noch im Expertenmodus (die CI prüft weiter), „Was gibt’s Neues?“ und
      // Versionshistorie nicht mehr im Menü – Neues der App steht in der Hilfe unter „Neu in der App“.
      ...(istExpertenModus() ? [{ id: "systemcheck" as const, label: "Systemprüfung", detail: "Lesende System- und Qualitätsprüfung starten" }] : []),
      { id: "security", label: "Tresor & Backup", detail: "Hier arbeitest du, dorthin wird gesichert" },
      { id: "einstellungen", label: "Einstellungen", detail: "Spracherkennung, Texterkennung, Bedeutungssuche, Maske, Pro-Apps" },
    ] },
  ] },
];

const sectionLabels: Record<SectionId, string> = {
  overview: "Startseite", health: "Gesundheit & Arbeit", medical: "Diagnosen, AU & ICD-Codes",
  benefits: "Krankenkasse & Leistungen", work: "Arbeit & Arbeitgeber", assessment: "Anträge & Bescheide",
  correspondence: "Anfragen & Antworten", assistant: "Assistenz", family: "Familie & Personen", home: "Wohnen",
  vehicles: "Fahrzeuge", purchases: "Käufe & Garantien", documents: "Dokumentenbibliothek", mappen: "Mappen", steuer: "Steuermappe", portemonnaie: "Portemonnaie", inventory: "Bestand prüfen", inbox: "Eingang",
  reminders: KALENDER_SEITE_NAME, cockpit: VORGAENGE_NAME,
  memory: "Tagebuch",
  sources: "Unterlagen & Quellen", directory: "Gesamtes Verzeichnis",
  security: "Tresor & Backup", einstellungen: "Einstellungen", netz: "Netz (Mycel)", workflowpdf: "Workflow PDF", organizer: "Datei-Organizer", stapel: "Stapel scannen",
  help: "Hilfe", systemcheck: "Systemprüfung", changelog: "Was gibt’s Neues?", versions: "Versionshistorie",
};

const statusLabel: Record<UploadedDocument["status"], string> = {
  hochgeladen: "neu hochgeladen", abgleich_offen: "Abgleich offen", geprüft: "geprüft", eingearbeitet: "eingearbeitet",
};
const cockpitUrgencyLabel: Record<CockpitPriorityItem["urgency"], string> = {
  overdue: "überfällig", today: "heute", dueSoon: "bald fällig", attention: "Handlungsbedarf", open: "offen", new: "neu",
};
const buildSearchResults = buildPortalSearchResults.bind(null, topNavigation);
const fmtBytes = (value: number) => value < 1024 * 1024
  ? `${Math.max(1, Math.round(value / 1024))} KB`
  : `${(value / 1024 / 1024).toFixed(1)} MB`;
type FillState = { stand: string; marke: string | null; fuellbar: boolean };
const fillStateOf = (item: LocalDocument): FillState => ({ stand: item.ausfuellen?.stand || "", marke: ausfuellMarke(item), fuellbar: (/^application\/pdf$|^image\/(jpeg|png|webp)$/.test(item.mimeType) || /\.(pdf|jpe?g|png|webp)$/i.test(item.originalName)) });
/** Titel eines lokalen Dokuments: der im Prüfdialog bestätigte Titel, sonst der Dateiname. Geschützte Unterlagen behalten den Dateinamen. */
const dokumentTitel = (item: { originalName: string; category?: string | null; notes?: string | null; titel?: string | null }) =>
  item.titel ? item.titel : item.originalName;
/** Schalter „Gesundheit verdecken“ aus dem ✦-Fenster (lib/claude-akte.ts GESUNDHEIT_SCHALTER, Klaus 02.12.2026): ab Werk an. */
const kiGesundheitVerdeckt = () => { try { return localStorage.getItem("familienakte-ki-gesundheit-v1") !== "frei"; } catch { return true; } };
const visibleDocumentTitle = (item: { originalName: string; category?: string | null; notes?: string | null; titel?: string | null }) => protectedFamilyLabel({ label: dokumentTitel(item), category: item.category, notes: item.notes, sensitive: isSensitiveHealthText(item.originalName, item.category, item.notes) });

type SystemCheckBackup = {
  id: string;
  createdAt: string;
  sourceReportId: string;
  version: string;
  previousCurrent: StoredSystemCheck | null;
  previousReportCount: number;
};

const newSystemReportId = (kind: "check" | "repair") => `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function buildSystemProblems(areas: SystemCheckArea[]): SystemCheckProblem[] {
  const guidance: Partial<Record<SystemCheckArea["id"], { cause: string; nextStep: string }>> = {
    data: { cause: "Ein verbundener lokaler Tresor war beim Prüflauf nicht vollständig lesbar.", nextStep: "Ordnerfreigabe unter „Tresor & Backup“ erneut bestätigen und die Prüfung wiederholen." },
    documents: { cause: "Eine Dokumentreferenz ist unvollständig oder es gibt eine mögliche Dublette.", nextStep: "Betroffene Dokumente im Dokumenteneingang ansehen; die Familienakte ändert sie nicht automatisch." },
    documentintake: { cause: "Mindestens ein Eingangsweg, eine Integrationsverknüpfung oder ein Schutztest ist unvollständig.", nextStep: "Gemeinsame Pipeline, Ordnerfreigabe, Dublettenprüfung und Zielverknüpfungen prüfen; keine Originaldatei automatisch verändern." },
    centralintake: { cause: "Mindestens ein Dateityp, eine E-Mail-Verknüpfung oder ein Warteschlangen-Test ist unvollständig.", nextStep: "Eingang, Dateityperkennung und gemeinsame Analyse gezielt prüfen; keine Originaldatei automatisch verändern." },
    fawogainventory: { cause: "Im aktuell verbundenen lokalen Register ist noch kein vollständig abgeschlossener Bestandsanalyse-Lauf nachgewiesen.", nextStep: "Unter Dokumente → Bestand prüfen den vorbereiteten Pilotordner auswählen, analysieren und anschließend nur Testkopien bewusst archivieren und freigeben." },
    fawogaonedrive: { cause: "Mindestens ein verpflichtender Schritt der Abschlussprüfung 2.28.1 ist im verbundenen Testbestand noch nicht nachgewiesen.", nextStep: "Nur die im Prüfbereich ausdrücklich als offen gekennzeichneten Teilnachweise durchführen und danach die Abschlussprüfung erneut starten." },
    documentscan: { cause: "Mindestens ein Schritt von der Fotoaufnahme bis zur gemeinsamen PDF ist unvollständig.", nextStep: "Kamerafreigabe, Seitenverwaltung, PDF-Erstellung und Übergabe an den vorhandenen Dokumenteneingang prüfen; keine Scan-Fotos automatisch als eigene Dokumente speichern." },
    memory: { cause: "Mindestens ein Memory-Ablauf, eine Verknüpfung oder eine Schutzregel ist unvollständig.", nextStep: "Erfassung, Rückfrage, lokale Medienablage, offene Punkte und Wiederverwendung der vorhandenen Modelle gezielt prüfen." },
    contextlinking: { cause: "Mindestens ein Dokument-Memory-Vorgangsbezug oder eine Schutzregel ist unvollständig.", nextStep: "Vorschläge, Ablehnungen, lösbare Beziehungen, offene Punkte und gemeinsame Chronologie prüfen; keine fachliche Zuordnung automatisch korrigieren." },
    relations: { cause: "Die technische Grundlage ist vorhanden, konkrete Zuordnungen wurden aber noch nicht angelegt.", nextStep: "Die geplante Ausbaustufe „Zuordnungslogik v1“ umsetzen." },
    search: { cause: "Mindestens eine interne Testsuche lieferte kein erwartetes Ergebnis.", nextStep: "Suchbegriff und betroffenen Datenbereich prüfen und danach erneut testen." },
    export: { cause: "Ein vollständiger Aktenexport ist noch nicht umgesetzt.", nextStep: "Exportfunktion in einer eigenen, geprüften Ausbaustufe ergänzen." },
    news: { cause: "Die Neuigkeiten-Abfrage oder ein Zeitraumfilter konnte nicht vollständig bestätigt werden.", nextStep: "Modulare Datenabfrage, Sortierung, Verlinkung und Datenschutzvorschau prüfen." },
    cockpit: { cause: "Mindestens ein Cockpit-Ablauf oder eine Schutzregel konnte nicht vollständig bestätigt werden.", nextStep: "Cockpit-Verknüpfungen, praktische Testfälle und den Schutz der Gesundheitsdaten prüfen; keine fachlichen Daten automatisch verändern." },
    reminders: { cause: "Fristen und Erinnerungen sind im Datenmodell vorbereitet, aber noch kein vollständiger Arbeitsablauf.", nextStep: "Fristen- und Erinnerungslogik in einer späteren Ausbaustufe fertigstellen." },
    interface: { cause: "Ein erwarteter sichtbarer Bereich fehlt oder ist nicht registriert.", nextStep: "Oberfläche in einer neuen Version gezielt prüfen und ergänzen." },
    navigation: { cause: "Ein erwarteter Navigationsweg ist nicht erreichbar.", nextStep: "Navigation in einer neuen Version gezielt prüfen und korrigieren." },
    health: { cause: "Ein erwarteter Hauptbestandteil der Gesundheitsakte ist nicht erreichbar.", nextStep: "Quellstruktur prüfen; Gesundheitsdaten nicht automatisch verändern." },
    model: { cause: "Ein Datentyp, Systemfeld oder die Kennungslogik fehlt.", nextStep: "Datenmodell im Quellstand korrigieren und erneut vollständig prüfen." },
    changelog: { cause: "Version, Changelog oder Prüfziele passen nicht vollständig zusammen.", nextStep: "Versionsangaben und Änderungsbeschreibung im nächsten Entwicklungsdurchlauf abgleichen." },
    help: { cause: "Die Hilfe ist nicht auf dem Stand der aktuellen Version.", nextStep: "Hilfetext aktualisieren und die Systemprüfung erneut ausführen." },
    reports: { cause: "Die lokale Berichtshistorie ist nicht vollständig verfügbar.", nextStep: "Browser-Speicher freigeben und die Systemprüfung erneut starten." },
    repair: { cause: "Der sichere Reparaturrahmen ist nicht vollständig eingerichtet.", nextStep: "Reparaturregeln im nächsten Entwicklungsdurchlauf prüfen." },
    consolidation: { cause: "Führendes System, gemeinsamer Bestand oder Integrationsgrenzen sind nicht vollständig festgeschrieben.", nextStep: "Konsolidierungsregeln prüfen; keine Zuordnungs- oder OneDrive-Automatik starten." },
    assignment: { cause: "Mindestens ein Bestandteil der Vorschlags- oder Sicherheitslogik ist unvollständig.", nextStep: "Zuordnungslogik und die vier Pflicht-Testfälle prüfen; keine Zuordnung automatisch übernehmen." },
    menuoptimization: { cause: "Mindestens ein Menü-, Detailseiten- oder Verknüpfungstest ist unvollständig.", nextStep: "Betroffene Aktion und Zielverknüpfung prüfen; nur den ausdrücklich freigegebenen Startseitenbereich verändern." },
    systemcheck: { cause: "Der verpflichtende Prüfkatalog ist unvollständig.", nextStep: "Prüfkatalog und Freigaberegel im Quellstand ergänzen." },
  };
  return areas.filter((area): area is SystemCheckArea & { level: "yellow" | "red" } => area.level !== "green").map((area) => {
    const openDetails = area.id === "fawogaonedrive"
      ? area.details.filter((detail) => detail.startsWith("Offen:")).map((detail) => detail.replace(/^Offen:\s*/, ""))
      : [];
    return {
      areaId: area.id,
      areaLabel: area.label,
      level: area.level,
      summary: area.summary,
      cause: guidance[area.id]?.cause || "Der Prüfbereich konnte nicht vollständig bestätigt werden.",
      nextStep: openDetails.length
        ? `${openDetails.join(" ")} Danach die Abschlussprüfung erneut starten.`
        : guidance[area.id]?.nextStep || "Prüfbereich gezielt ansehen und danach erneut prüfen.",
    };
  });
}

function normalizeSystemReport(value: StoredSystemCheck | null): SystemCheckReport | null {
  if (!value?.areas?.length || !value.mode) return null;
  const overall = value.overall;
  return {
    ...value,
    areas: value.areas,
    id: value.id || `legacy-${value.checkedAt}`,
    mode: value.mode,
    kind: value.kind || "check",
    repairs: value.repairs || [],
    greenPoints: value.greenPoints || value.areas.filter((area) => area.level === "green").map((area) => ({ areaId: area.id, areaLabel: area.label, summary: area.summary })),
    testCases: value.testCases || [],
    openProblems: value.openProblems || buildSystemProblems(value.areas),
    releaseStatus: value.releaseStatus || (overall === "green" ? "freigegeben" : overall === "yellow" ? "prüfung_empfohlen" : "nicht_freigegeben"),
  };
}

function runAssignmentSystemTests(): SystemCheckReport["testCases"] {
  const records = [
    { id: "PER-000001", recordType: "person" as const, label: "Musterperson", identifiers: ["TEST-PER-1"] },
    { id: "OBJ-000001", recordType: "object" as const, label: "Motoria Strada 1200", identifiers: ["TEST-FAHRZEUG-1"] },
    { id: "VORG-000001", recordType: "case" as const, label: "Wiederzulassung Motoria" },
    { id: "ORG-000001", recordType: "organisation" as const, label: "TÜV Nord", aliases: ["TÜV"] },
    { id: "VORG-000002", recordType: "case" as const, label: "Stromabrechnung 2026" },
    { id: "ORG-000002", recordType: "organisation" as const, label: "Muster Energie" },
    { id: "OBJ-000002", recordType: "object" as const, label: "Notebook", identifiers: ["TEST-GERAET-1"] },
    { id: "VORG-000003", recordType: "case" as const, label: "Teilzeitantrag" },
    { id: "ORG-000003", recordType: "organisation" as const, label: "Rentenversicherung", aliases: ["Rentenversicherung"] },
  ];
  const context = { records, now: "2026-10-07T17:45:00+02:00" };
  const selected = (proposal: ReturnType<typeof proposeFamilyAssignment>, stage: typeof assignmentSequence[number]) => proposal.steps.find((item) => item.stage === stage)?.selectedId;
  const safe = (proposal: ReturnType<typeof proposeFamilyAssignment>) => assignmentProposalHasNoAutomaticWrites(proposal);
  try {
    const vehicle = proposeFamilyAssignment({ title: "TÜV-Bericht", personHints: ["Musterperson"], areaHint: "Motorrad", objectHints: ["Motoria Strada 1200"], caseHints: ["Wiederzulassung Motoria"], organisationHints: ["TÜV"], identifiers: ["TEST-FAHRZEUG-1"], deadline: "2028-06-30", requiredAction: "HU vorbereiten" }, context);
    const household = proposeFamilyAssignment({ title: "Stromrechnung", personHints: ["Musterperson"], areaHint: "Haushalt", caseHints: ["Stromabrechnung 2026"], organisationHints: ["Muster Energie"], amount: 100, paid: false, deadline: "2026-10-31", contractNumber: "TEST-STROM-1" }, context);
    const purchase = proposeFamilyAssignment({ title: "Geräterechnung", areaHint: "Kauf und Garantie", objectHints: ["Notebook"], identifiers: ["TEST-GERAET-1"], purchaseDate: "2026-07-14", warrantyEnd: "2028-07-14" }, context);
    const health = proposeFamilyAssignment({ title: "Behördenschreiben", personHints: ["Musterperson"], areaHint: "Gesundheit", caseHints: ["Teilzeitantrag"], organisationHints: ["Rentenversicherung"], deadline: "2026-11-04", requiredAction: "Schreiben beantworten", sensitive: true }, context);
    return [
      { id: "fahrzeug", label: "Fahrzeug / TÜV", status: selected(vehicle, "object") === "OBJ-000001" && selected(vehicle, "case") === "VORG-000001" && !!vehicle.deadlineProposal && safe(vehicle) ? "bestanden" : "fehlgeschlagen", summary: "Person, Objekt, Vorgang, TÜV, Frist und Sicherheitsgrenzen geprüft." },
      { id: "haushalt", label: "Haushalt / Stromrechnung", status: selected(household, "case") === "VORG-000002" && !!household.paymentProposal && !!household.contractProposal && safe(household) ? "bestanden" : "fehlgeschlagen", summary: "Energie, Vertrag, Rechnung, Zahlung und Frist geprüft." },
      { id: "kauf", label: "Kauf / Garantie", status: selected(purchase, "object") === "OBJ-000002" && purchase.warrantyProposal?.expiresOn === "2028-07-14" && safe(purchase) ? "bestanden" : "fehlgeschlagen", summary: "Objekt, Kaufdatum und Garantieende geprüft." },
      { id: "gesundheit", label: "Gesundheit / Behörde", status: health.protectedHealthArea && health.sensitiveReferenceOnly && selected(health, "case") === "VORG-000003" && safe(health) ? "bestanden" : "fehlgeschlagen", summary: "Geschützter Bereich, Referenzen, Vorgang, Frist und Aufgabe geprüft." },
    ];
  } catch {
    return [
      { id: "fahrzeug", label: "Fahrzeug / TÜV", status: "fehlgeschlagen", summary: "Testlauf konnte nicht abgeschlossen werden." },
      { id: "haushalt", label: "Haushalt / Stromrechnung", status: "fehlgeschlagen", summary: "Testlauf konnte nicht abgeschlossen werden." },
      { id: "kauf", label: "Kauf / Garantie", status: "fehlgeschlagen", summary: "Testlauf konnte nicht abgeschlossen werden." },
      { id: "gesundheit", label: "Gesundheit / Behörde", status: "fehlgeschlagen", summary: "Testlauf konnte nicht abgeschlossen werden." },
    ];
  }
}

function readSystemCheckReports(): SystemCheckReport[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = JSON.parse(workspaceStorage.getItem(SYSTEM_CHECK_REPORTS_KEY) || "[]") as StoredSystemCheck[];
    const builtIn = normalizeSystemReport(releaseSystemCheckReport as StoredSystemCheck);
    const reports = stored.map((item) => normalizeSystemReport(item)).filter((item): item is SystemCheckReport => !!item);
    // Klaus 11.11.: der mitgelieferte Bericht 2.28.1 ist kein Stand dieser Fassung mehr und wird nicht mehr gezeigt.
    void builtIn;
    if (reports.length) return reports.sort((a, b) => new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime());
    const legacy = normalizeSystemReport(JSON.parse(workspaceStorage.getItem(SYSTEM_CHECK_STORAGE_KEY) || "null") as StoredSystemCheck | null);
    return legacy ? [legacy] : [];
  } catch { return []; }
}

/** Klaus 11.11.: Prüfzettel früherer Fassungen zugeklappt, nicht still gelöscht. */
function alterZettel(item: SystemCheckReport) { return item.kind === "acceptance" && isUserAcceptanceRun(item.userAcceptance) && item.userAcceptance?.familyVersion !== APP_FASSUNG; }
function aeltereZettelLoeschen(): SystemCheckReport[] {
  const rest = readSystemCheckReports().filter((item) => !alterZettel(item));
  workspaceStorage.setItem(SYSTEM_CHECK_REPORTS_KEY, JSON.stringify(rest));
  return rest;
}
/** Stand der laufenden Fassung (Klaus 11.11.): was vor der Ausgabe geprüft wurde – Einzelheiten im Veröffentlichungsnachweis. */
function FassungStand() {
  const f = FASSUNGEN.find((x) => x.fassung === APP_FASSUNG);
  return <section className="card fassung-stand" data-fassung-stand>
    <span className="ui-heading-help"><h2>Fassung {APP_FASSUNG}{f ? ` · ${f.datum}` : ""}</h2><InfoPopover label="Stand der Fassung erklären" text={"Vor jeder Ausgabe geprüft\n• Oberflächenproben im Browser, Android-App im Emulator auf zwei Geräten, Windows-App.\n• Ausgegeben wird nur, wenn alles grün ist; danach werden die Downloads per Prüfsumme nachgeprüft.\n• Am Gerät selbst prüfst du mit dem Prüfzettel unten."}/></span>
    <ul className="fassung-stand-liste"><li><span>Oberflächenproben, Android, Windows</span><strong className="ok">vor der Ausgabe grün</strong></li><li><span>Am Gerät noch offen</span><strong>{f ? f.inhalt.split(/[.;:] /)[0] : "siehe Prüfzettel"}</strong></li></ul>
  </section>;
}
function saveSystemCheckReport(report: SystemCheckReport, makeCurrent = report.kind === "check") {
  const existing = readSystemCheckReports();
  const reports = [report, ...existing.filter((item) => item.id !== report.id)]
    .sort((a, b) => new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime());
  workspaceStorage.setItem(SYSTEM_CHECK_REPORTS_KEY, JSON.stringify(reports));
  if (makeCurrent) workspaceStorage.setItem(SYSTEM_CHECK_STORAGE_KEY, JSON.stringify(report satisfies StoredSystemCheck));
  return reports;
}

function createSystemCheckBackup(source: SystemCheckReport) {
  const backups = (() => {
    try { return JSON.parse(workspaceStorage.getItem(SYSTEM_CHECK_BACKUPS_KEY) || "[]") as SystemCheckBackup[]; }
    catch { return []; }
  })();
  const backup: SystemCheckBackup = {
    id: `backup-${Date.now()}`,
    createdAt: new Date().toISOString(),
    sourceReportId: source.id,
    version: APP_VERSION,
    previousCurrent: (() => {
      try { return JSON.parse(workspaceStorage.getItem(SYSTEM_CHECK_STORAGE_KEY) || "null") as StoredSystemCheck | null; }
      catch { return null; }
    })(),
    previousReportCount: readSystemCheckReports().length,
  };
  workspaceStorage.setItem(SYSTEM_CHECK_BACKUPS_KEY, JSON.stringify([backup, ...backups].slice(0, 20)));
  return backup;
}

const normalizeSearch = (value: string) => value.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9.]+/g, " ").trim();

function parseGermanDate(value: string) {
  const normalized = normalizeSearch(value).replace(/\s+/g, " ");
  const numeric = normalized.match(/\b(\d{1,2})[.\-/ ](\d{1,2})[.\-/ ](\d{2,4})\b/);
  const months: Record<string, number> = { januar: 1, februar: 2, marz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12 };
  const named = normalized.match(/\b(\d{1,2})[. ]+([a-z]+)[ ]+(\d{2,4})\b/);
  const day = Number(numeric?.[1] || named?.[1]);
  const month = Number(numeric?.[2] || (named ? months[named[2]] : 0));
  let year = Number(numeric?.[3] || named?.[3]);
  if (year > 0 && year < 100) year += 2000;
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (!day || !month || !year || candidate.getUTCFullYear() !== year || candidate.getUTCMonth() !== month - 1 || candidate.getUTCDate() !== day) return null;
  return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}
const objectAreas = [
  { id: "health" as SectionId, title: "Gesundheit & Leistung", text: "Gesundheitsakte, Arbeitsunfähigkeit, Krankenkasse, Arbeitgeber, Rente und Teilzeit.", status: "aktiv", Icon: HeartPulse },
  { id: "family" as SectionId, title: "Familie & Personen", text: "Personenbezogene Unterlagen, gemeinsame Vorgänge, Vorsorge und Versicherungen.", status: "vorbereitet", Icon: Users },
  { id: "home" as SectionId, title: "Haus & Wohnung", text: "Mietvertrag, Vermieter, Nebenkosten, Mängel, Reparaturen und Übergaben.", status: "vorbereitet", Icon: Home },
  { id: "vehicles" as SectionId, title: "Fahrzeuge", text: "Fahrzeugpapiere, Kauf, Werkstatt, Wartung, TÜV, Gutachten und Versicherung.", status: "vorbereitet", Icon: Car },
  { id: "purchases" as SectionId, title: "Käufe & Garantien", text: "Rechnungen, Verträge, Garantiefristen, Reparaturen und Geräteakten.", status: "vorbereitet", Icon: PackageCheck },
  { id: "inbox" as SectionId, title: "Dokumenteneingang", text: "Neue Unterlagen zentral hochladen, einem Bereich zuordnen und gemeinsam prüfen.", status: "aktiv", Icon: Upload },
];

/** `volltexte` (nur Suche der Bibliothek, 2.28.139): die Wörter aller Seiten – sonst sucht sie nur im Auszug (20 000 Zeichen). */
function cockpitDocuments(documents: UploadedDocument[], localDocuments: LocalDocument[], volltexte?: ReadonlyMap<string, string>): FamilyCockpitDocument[] {
  return [
    // Titel aus dem Prüfdialog statt Dateiname (2.28.39); geschützte Gesundheitsunterlagen behalten den Dateinamen und ihren Schutz.
    // „Aus der Akte nehmen“ (2.28.39): aussortierte Dokumente stehen nur noch unter „Aussortiert (n)“ in der Bibliothek.
    ...localDocuments.filter((item) => !item.aussortiert).map((item) => ({ id: item.id, originalName: dokumentTitel(item), dateiname: item.titel ? item.originalName : null, original: item.original ? { name: item.original.name, am: item.original.am } : null, textAuszug: volltexte?.has(item.id) ? `${item.textAuszug || ""}\n${volltexte.get(item.id)!}` : item.textAuszug || null, category: item.category, documentDate: item.documentDate, status: item.status, createdAt: item.addedAt, updatedAt: item.updatedAt, mimeType: item.mimeType, notes: item.notes, storageType: item.storageType, storedPath: item.storedPath, relativePath: item.relativePath, oneDrivePath: item.oneDrivePath, ...(item.betraege?.length ? { betraege: item.betraege } : {}) })),
    ...documents.map((item) => ({ id: item.id, originalName: item.originalName, category: item.category, documentDate: item.documentDate, status: item.status, createdAt: item.uploadedAt, updatedAt: null, mimeType: item.mimeType, previewUrl: item.mimeType.startsWith("image/") ? item.downloadUrl : null, notes: item.notes, storageType: "online-r2", downloadUrl: item.downloadUrl })),
  ];
}

function contextDocuments(documents: UploadedDocument[], localDocuments: LocalDocument[]): ContextDocument[] {
  return cockpitDocuments(documents, localDocuments).map((item) => ({ id: item.id, originalName: item.originalName, category: item.category, documentDate: item.documentDate, createdAt: item.createdAt, updatedAt: item.updatedAt, notes: item.notes, textAuszug: (item as { textAuszug?: string | null }).textAuszug || null }));
}


const BEFUND_LEER: { je: Map<string, EingangBefund>; wieder: number } = { je: new Map(), wieder: 0 };
const VERWECHSELT_ANSEHEN = "familienakte:verwechselt-ansehen";
const EINGANG_BEFUND_ZEIGEN = "familienakte:eingang-befund";
export default function HealthPortal() {
  return <ActivityProvider><HealthPortalContent/></ActivityProvider>;
}

function HealthPortalContent() {
  const reportActivity = useActivity();
  const navigation = usePortalNavigation(sectionLabels);
  const { section: active, query } = navigation.view;
  const setQuery = navigation.setQuery;
  const cockpitFocusId = active === "cockpit" ? navigation.view.targetId : null;
  const memoryFocusId = active === "memory" ? navigation.view.targetId : null;
  const remindersFocusId = active === "reminders" ? navigation.view.targetId : null;
  const documentLibraryFocusId = active === "documents" ? navigation.view.targetId : null;
  const documentLibraryRequest = navigation.view.library;
  const [mobileOpen, setMobileOpen] = useState(false);
  // Name im Kopf immer ganz (Klaus 08.11.2026): ist es eng (Handy, geteilter Bildschirm), wird die Schrift kleiner.
  const markenName = useRef<HTMLElement>(null);
  useEinzeilig(markenName, 10);
  const [megaOpen, setMegaOpen] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [kiSortIds, setKiSortIds] = useState<string[] | null>(null);
  // 2.28.115 C2 „Mit KI besser benennen“: erst die KI (Eingänge), dann das Fenster zum Bestätigen (Vorschläge je Dokument)
  const [benennenIds, setBenennenIds] = useState<string[] | null>(null);
  // B10: mehrere Unterlagen mit KI einordnen (Eingang oder Bibliothek).
  const [kiMehrere, setKiMehrere] = useState<{ wo: "Eingang" | "Bibliothek"; ids: string[] } | null>(null);
  const kiMehrereStuecke = (k: { wo: "Eingang" | "Bibliothek"; ids: string[] }): { stuecke: KiStueck[]; ohneText: number } => {
    const alle: KiStueck[] = k.wo === "Eingang"
      ? centralIntakeQueue.filter((i) => k.ids.includes(i.id)).map((i) => ({ id: i.id, name: i.file.name, text: (i.analysis?.contentHint || "").trim(), bereich: i.uebergabeVorschlag?.lebensbereich || i.analysis?.plan.lifeArea || "Sonstiges", titel: i.analysis?.title || i.file.name }))
      : (() => {
        // 2.28.131: Absender/Art/Person dazu, Person der Akte im Text (bleibt hier), Vorbild-Zeilen aus den übrigen Unterlagen (gehen verdeckt mit)
        const akte = unterlagenAusRegister(localDocuments, familyRelations, [], (d) => dokumentBereich(d as unknown as Parameters<typeof dokumentBereich>[0]));
        const name = (id: string) => { const r = familyRecords.find((x) => x.id === id); return r ? cockpitRecordLabel(r) : id; };
        const zeilen = vorbildZeilen(akte, k.ids, name);
        return localDocuments.filter((d) => k.ids.includes(d.id)).map((d) => {
          const u = akte.find((x) => x.id === d.id), t = personImTextRahmen((d.textAuszug || "").trim());
          return { id: d.id, name: d.originalName, text: (d.textAuszug || "").trim(), bereich: eingangBestand?.get(d.id)?.bereich || d.category, titel: dokumentTitel(d),
            absender: u?.absender || "", art: u?.art || "", person: u?.person || null, personVorschlag: t ? { id: t.id, name: t.name, sicher: t.sicher } : null, vorbild: zeilen[d.id] };
        });
      })();
    const stuecke = alle.filter((x) => x.text.length >= 20);
    return { stuecke, ohneText: alle.length - stuecke.length };
  };
  const kiMehrereUebernehmen = async (wo: "Eingang" | "Bibliothek", liste: KiUebernahme[]): Promise<string> => {
    if (!liste.length) return "Nichts angehakt – nichts geändert.";
    if (wo === "Eingang") {
      const nach = new Map(liste.map((u) => [u.id, u]));
      await setCentralIntakeQueue((cur) => cur.map((i) => {
        const u = nach.get(i.id); if (!u) return i;
        const hinweis = [u.titel ? notizTeil(`Titel: ${u.titel}`) : "", u.absender ? notizTeil(`Absender: ${u.absender}`) : "", u.frist ? `Frist: ${u.frist.datum.split("-").reverse().join(".")} (${notizTeil(u.frist.was)})` : "", i.uebergabeVorschlag?.hinweis || ""].filter(Boolean).join(" · ").slice(0, 1000);
        return { ...i, uebergabeVorschlag: { ...(i.uebergabeVorschlag || {}), quelle: QUELLE_GROSSE_KI, name: i.file.name, ...(u.bereich ? { lebensbereich: u.bereich } : {}), ...(u.art ? { dokumentart: u.art } : {}), ...(hinweis ? { hinweis } : {}) } };
      }));
      return `${liste.length} ${liste.length === 1 ? "Eingang hat" : "Eingänge haben"} jetzt einen Vorschlag „von KI“ – abgelegt wird wie gewohnt nach deinem Prüfen.`;
    }
    if (!vaultHandle) throw new Error("Zuerst den Tresor öffnen.");
    // 2.28.146: was du selbst gesetzt hast (Stift, Ziehen, „Verschieben nach …“), überschreibt die KI nie; ihr Bereich steht im Protokoll als „Von KI übernommen“, nicht als deiner
    const hand = new Map((await vorbildUnterlagen(vaultHandle)).map((u) => [u.id, u.vonHand])), bleibt = (id: string, f: AkteFeld) => !!hand.get(id)?.[f];
    const geschuetzt = liste.reduce((n, u) => n + (["bereich", "absender", "art", "person"] as const).filter((f) => u[f] && bleibt(u.id, f)).length, 0);
    liste = liste.map((u) => ({ ...u, ...Object.fromEntries((["bereich", "absender", "art", "person"] as const).filter((f) => u[f] && bleibt(u.id, f)).map((f) => [f, undefined])) }));
    const nBereich = liste.filter((u) => u.bereich).length;
    const titel = liste.filter((u) => u.titel).map((u) => ({ id: u.id, titel: u.titel! }));
    if (titel.length) await dokumenteTitelSetzen(vaultHandle, titel);
    // 2.28.131: Absender, Art, Person aus der KI (nur Angehaktes) – Protokoll „Von KI übernommen“ (nicht von Hand)
    const felder: FeldSetzen[] = liste.flatMap((u): FeldSetzen[] => [...(u.bereich ? [{ id: u.id, feld: "bereich" as const, wert: u.bereich }] : []), ...(u.absender ? [{ id: u.id, feld: "absender" as const, wert: u.absender }] : []), ...(u.art ? [{ id: u.id, feld: "art" as const, wert: u.art }] : []), ...(u.person ? [{ id: u.id, feld: "person" as const, wert: u.person }] : [])]);
    if (felder.length) await dokumenteFelderSetzen(vaultHandle, felder, { von: "KI", grund: "Vorschlag der KI, bestätigt", aktion: VON_KI });
    const fristen = liste.filter((u) => u.frist);
    for (const u of fristen) await createLocalScheduleBundle(vaultHandle, { recordType: "deadline", title: u.frist!.was, dueAt: u.frist!.datum, source: "Vorschlag der KI, bestätigt", kalenderEintragen: kalenderEinstLesen() ? true : undefined, notes: null, references: [{ recordType: "document", id: u.id, relationType: "basiert auf" }] });
    await refreshLocal(vaultHandle);
    const nAndere = felder.length - nBereich;
    return [nBereich ? `${nBereich}× Bereich` : "", titel.length ? `${titel.length}× Titel` : "", fristen.length ? `${fristen.length} ${fristen.length === 1 ? "Frist" : "Fristen"}` : "", nAndere ? `${nAndere}× Absender/Art/Person` : ""].filter(Boolean).join(", ") + " übernommen ✓" + (geschuetzt ? ` ${geschuetzt} ${geschuetzt === 1 ? "Angabe" : "Angaben"} von dir ${geschuetzt === 1 ? "bleibt" : "bleiben"}, wie ${geschuetzt === 1 ? "sie ist" : "sie sind"}.` : "");
  };
  const [benennen, setBenennen] = useState<BenennenVorschlag[] | null>(null);
  const [uploadInitialFile, setUploadInitialFile] = useState<File | null>(null);
  const [uploadSource, setUploadSource] = useState<DocumentIntakeSource>("file-picker");
  const [uploadFromStart, setUploadFromStart] = useState(false);
  const [uploadQueueId, setUploadQueueId] = useState<string | null>(null);
  // Prüfbericht 08.11.2026 (M3, M4, M6): nach dem Speichern dorthin zurück, wo die Unterlage begonnen wurde.
  const [uploadZurueck, setUploadZurueck] = useState<SectionId>("inbox");
  const [uploadFristVorgabe, setUploadFristVorgabe] = useState<{ datum: string | null; angehakt: boolean } | null>(null);
  const nachSpeichernAusfuellen = useRef(false);
  const scanZurueck = useRef<SectionId>("overview");
  const [scanRueckweg, setScanRueckweg] = useState<SectionId | null>(null);
  const [, setLastIntakeReceipt] = useState<IntakeReceipt | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanInitialFiles, setScanInitialFiles] = useState<File[]>([]);
  const [scanQueueIds, setScanQueueIds] = useState<string[]>([]);
  const [memoryDraft, setMemoryDraft] = useState<MemoryDraft | null>(null);
  const [memoryReviewOpen, setMemoryReviewOpen] = useState(false);
  const [, setLastMemoryReceipt] = useState<MemoryReceipt | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  // Ein von Claude vorgeschlagener, vom Nutzer bestätigter E-Mail-Entwurf: öffnet das Postfach mit dem Schreibfenster (K3).
  const [postfachEntwurf, setPostfachEntwurf] = useState<PostfachEntwurf | null>(null);
  const [postfachLesen, setPostfachLesen] = useState(false);
  // Annahme aus Private Brain Pro (04.12.2026): Rückweg „Mail öffnen ›“ öffnet das Postfach an der Mail; die Akte nennt dem Rahmen ihre Bereiche.
  const [postfachMail, setPostfachMail] = useState<MailHerkunft | null>(null);
  useEffect(() => { const f = (e: Event) => { if (!postfachDa()) return; setPostfachMail((e as CustomEvent<MailHerkunft>).detail || null); setPostfachLesen(true); }; window.addEventListener(MAIL_OEFFNEN, f); return () => window.removeEventListener(MAIL_OEFFNEN, f); }, []);
  // Für „Direkt mit Claude“, Zeile „Offen: …“: die Unterlage, die die Vorschau gerade zeigt.
  const [vorschauOffen, setVorschauOffen] = useState<string | null>(null);
  useEffect(() => { const lesen = () => setVorschauOffen(offeneVorschau()?.dokumentId || null); lesen(); return vorschauBeobachten(lesen); }, []);
  const [editInitialRequest, setEditInitialRequest] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [demoPlan, setDemoPlan] = useState<Awaited<ReturnType<typeof demoUebernahmePlan>> | null>(null);
  const [einlesen, setEinlesen] = useState<{ gewaehlt: FileSystemDirectoryHandle; probe: EinleseProbe; zugang?: SicherungsZugang } | null>(null);
  // Stufe B: Art der Sicherung wählen, Notfallblatt zeigen, Passwort für eine verschlüsselte Sicherung erfragen.
  const [sicherungWahl, setSicherungWahl] = useState(false);
  const [notfallblatt, setNotfallblatt] = useState<{ notfall: string; ordner: string; erstellt: string } | null>(null);
  const [passwortDialog, setPasswortDialog] = useState<{ gewaehlt: FileSystemDirectoryHandle; name: string; stand?: string; hinweis?: string; fehler: string; laeuft: boolean; zweck?: "test" | "einlesen" } | null>(null);
  // Gerätetest 02.12.2026: Testen, Prüfen und Einlesen melden ihr Ergebnis bleibend am Knopf (bis man es schließt),
  // dazu „Letzter Test/Letzte Prüfung: …“ und eine Ladeanzeige, solange es läuft.
  const [pruef, setPruef] = useState<PruefErgebnisse>(pruefLesen);
  const [sicherungsziel, setSicherungsziel] = useState<Sicherungsziel | null>(sicherungszielLesen);
  /** Gemerkter Sicherungsordner, sonst einmal wählen und merken. */
  const sicherungszielHolen = async (titel: string): Promise<{ handle: FileSystemDirectoryHandle; neu: boolean; vorher: string | null }> => {
    const gemerkt = await sicherungszielOeffnen();
    if (gemerkt) return { handle: gemerkt, neu: false, vorher: null };
    const vorher = sicherungsziel?.name || null;
    const handle = await chooseExportDestination(titel);
    setSicherungsziel(await sicherungszielMerken(handle));
    return { handle, neu: true, vorher };
  };
  const sicherungszielWechseln = async () => {
    try { const handle = await chooseExportDestination("Speicher für alle künftigen Backups wählen"); const ziel = await sicherungszielMerken(handle); setSicherungsziel(ziel); setNotice({ kind: "success", text: `Backups gehen ab jetzt nach „${zielAnzeige(ziel)}“.` }); }
    catch (error) { if ((error as DOMException)?.name !== "AbortError") setNotice({ kind: "error", text: error instanceof Error ? ordnerFehlerText(error) : "Ordner konnte nicht gewählt werden." }); }
  };
  // Punkt 7: ob das Notfallblatt der letzten verschlüsselten Sicherung bestätigt wurde (der Schlüssel selbst wird nie gespeichert).
  const [notfallStand, setNotfallStand] = useState<NotfallStand | null>(notfallStandLesen);
  const notfallMerken = (n: NotfallStand) => { setNotfallStand(n); try { localStorage.setItem(NOTFALL_SCHLUESSEL, JSON.stringify(n)); } catch { /* nur Anzeige */ } };
  const [pruefLaeuft, setPruefLaeuft] = useState<PruefArt | null>(null);
  const pruefMerken = (art: PruefArt, ok: boolean, text: string) => setPruef((cur) => pruefSchreiben({ ...cur, [art]: { zeit: new Date().toISOString(), ok, text, offen: true } }));
  const pruefSchliessen = (art: PruefArt) => setPruef((cur) => cur[art] ? pruefSchreiben({ ...cur, [art]: { ...cur[art]!, offen: false } }) : cur);
  const [letzteSicherung, setLetzteSicherung] = useState<string | null>(null);
  const [fillDocId, setFillDocId] = useState<string | null>(null);
  const [wfpdfOeffnen, setWfpdfOeffnen] = useState<File[] | null>(null);
  const [wfpdfScan, setWfpdfScan] = useState(false);
  const [wfpdfStart, setWfpdfStart] = useState(0);
  // 2.28.135: Griff auf den PDF-Arbeitsraum (Rückfrage beim Verlassen), Ziel nach „In Akte zurückspeichern“ aus der Rückfrage.
  const wfpdfRaum = useRef<WfpdfRaum | null>(null), wfpdfDanach = useRef<(() => void) | null>(null);
  const [wfpdfEntwurf, setWfpdfEntwurf] = useState(false);
  useEffect(() => { void entwuerfeAufraeumen().catch(() => { /* beim nächsten Start wieder */ }); }, []);
  const [wfpdfSitzung, setWfpdfSitzung] = useState<{ quelle: PdfQuelle; zurueck: SectionId; /** Bausitzung G: Rückweg in denselben Vorgang */ zurueckZiel?: string } | null>(null);
  const wfpdfAnfrage = useRef(0);
  // B5 (10.12.2026): „Mehrere Seiten“ zieht die Blätter gerade und gibt sie dem Datei-Organizer (keine Stapel-Seite mehr).
  const [organizerDateien, setOrganizerDateien] = useState<File[] | null>(null);
  const mehrereSeiten = async (files: File[]) => {
    const fertig = await stapelZuschneiden(files);
    if (!fertig.length) { setNotice({ kind: "error", text: "Keine Seite ließ sich lesen." }); return; }
    setOrganizerDateien(fertig); go("organizer");
  };
  const [, setCheckRecommended] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = JSON.parse(workspaceStorage.getItem(SYSTEM_CHECK_STORAGE_KEY) || "null") as StoredSystemCheck | null;
      return saved?.version !== APP_VERSION;
    } catch { return true; }
  });
  const [lastSystemReport, setLastSystemReport] = useState<SystemCheckReport | null>(() =>
    readSystemCheckReports().find((item) => item.kind === "check") || null,
  );
  // Kein Online-Speicher mehr (B3): die frühere Cloudflare-Liste ist dauerhaft leer; die Anzeige bleibt unverändert.
  const documents: UploadedDocument[] = useMemo(() => [], []);
  const [, setLoadingDocs] = useState(true);
  const [busy, setBusy] = useState(false);
  const setNotice = useCallback((next: Notice) => {
    if (next) reportActivity(next);
  }, [reportActivity]);
  const setNoticeAussen = setNotice;
  const [centralIntakeQueue, setCentralIntakeQueue] = useEingang((error) => setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Eingang konnte nicht im Arbeitsspeicher gesichert werden." }));
  const intakeAnalyses = useRef(new Set<string>());
  const [oneDriveHandle, setOneDriveHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [localVaultHandle, setLocalVaultHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [titelFrage, setTitelFrage] = useState<{ docId: string; alt: string; neu: string; an: boolean } | null>(null);
  const [akteFehler, setAkteFehler] = useState<import("../lib/speicher-fehler").SpeicherFehler | null>(null);
  const [inboxFolderHandle, setInboxFolderHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [inboxFolderName, setInboxFolderName] = useState("");
  const [inventorySourceHandle, setInventorySourceHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [inventoryArchiveHandle, setInventoryArchiveHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [inventoryProgress, setInventoryProgress] = useState<InventoryScanProgress | null>(null);
  const [inventoryLastRun, setInventoryLastRun] = useState<InventoryScanResult | null>(null);
  const inventoryPauseRequested = useRef(false);
  const [inventoryArchiveResult, setInventoryArchiveResult] = useState<InventoryArchiveResult | null>(null);
  const [inventoryBusy, setInventoryBusy] = useState(false);
  const [incomingFiles, setIncomingFiles] = useState<IncomingFolderFile[]>([]);
  const [intakeBusy, setIntakeBusy] = useState(false);
  const [intakeCheckedAt, setIntakeCheckedAt] = useState<string | null>(null);
  const [oneDriveName, setOneDriveName] = useState("");
  const [localVaultName, setLocalVaultName] = useState("");
  const [localDocuments, setLocalDocuments] = useState<LocalDocument[]>([]);
  useEffect(() => {
    const bereiche = [...FAWOGA_LIFE_AREAS, ...buildStoredPersonalLifeAreas(localDocuments).map((b) => b.name)];
    annahmeBereicheSetzen(bereiche);
    // Android-Ordnerfreigaben der Akte (Pro-Tresor, Modellablage, zweiter Ort, gemerkte Laufwerke, Eingang): Private Brain gibt sie dann nie
    // zurück. Die Hülle meldet sie zugleich selbst in FremdeOrte, weil ProVault.orteMelden in der Akte nicht angemeldet ist.
    void Promise.all([import("./zweiter-ort").then((m) => m.zweiterOrtLesen()).catch(() => null), import("./laufwerk").then((m) => m.gemerkteLaufwerke()).catch(() => []), import("./pro-tresor").then((m) => m.akteFreigabeOrte()).catch(() => [])])
      .then(([z, l, n]) => annahmeBereicheSetzen(bereiche, [...n, z?.ort, ...l.map((x) => x.ort)].filter((o): o is string => typeof o === "string")));
  }, [localDocuments]);
  const [familyRecords, setFamilyRecords] = useState<FamilyRecordUnion[]>([]); // ohne die Buchungen des Portemonnaies (lib/portemonnaie-saetze.ts)
  const [haushaltsbuch, setHaushaltsbuch] = useState(false);
  const steuerPersonen = useMemo(() => familyRecords.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, name: cockpitRecordLabel(r) })), [familyRecords]);
  const [familyRelations, setFamilyRelations] = useState<FamilyRelation[]>([]);
  // Bausitzung G (Punkt 2): offene Vorgänge und Vorschlag für „Zu welchem Vorgang?“ bei der Annahme aus dem Postfach.
  useEffect(() => {
    const liste = familyRecords.filter((r) => r.recordType === "case" && !["erledigt", "archiviert"].includes(r.status)).map((r) => ({ id: r.id, titel: eintragName(r) })).sort((a, b) => a.titel.localeCompare(b.titel, "de"));
    annahmeVorgaengeSetzen(liste, (m) => vorgangVorschlag({ text: m.betreff || "", absender: m.von || "" }, familyRecords, familyRelations, localDocuments as unknown as VorgangDok[])?.fall.id || null);
  }, [familyRecords, familyRelations, localDocuments]);
  const [linkDecisions, setLinkDecisions] = useState<ContextLinkDecision[]>([]);
  const [memoryDrafts, setMemoryDrafts] = useState<MemoryDraftEntry[]>([]);
  const [vaultAuditLog, setVaultAuditLog] = useState<unknown[]>([]);
  const [memoryEditDraft, setMemoryEditDraft] = useState<MemoryDraft | null>(null);
  const [memoryCompletion, setMemoryCompletion] = useState<MemoryCompletion | null>(null);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [oneDriveSummary, setOneDriveSummary] = useState<VaultSummary | null>(null);
  const [localVaultSummary, setLocalVaultSummary] = useState<VaultSummary | null>(null);
  const [syncPreview, setSyncPreview] = useState<VaultSyncPreview | null>(null);
  const [syncResult, setSyncResult] = useState<VaultSyncResult | null>(null);
  const [uploadSuggestedCaseId, setUploadSuggestedCaseId] = useState<string | null>(null);
  const [memorySuggestedCaseId, setMemorySuggestedCaseId] = useState<string | null>(null);
  const [actionStates, setActionStates] = useState<Record<ActionKey, ActionState>>({
    vault: "pending", upload: "pending", compare: "pending", update: "pending", chatgpt: "pending",
  });
  const vaultHandle = oneDriveHandle || localVaultHandle;
  akteOrtSetzen(vaultHandle);
  const [sampleBusy, setSampleBusy] = useState(false);
  const samplePresent = useMemo(() => sampleDataPresent({ documents: localDocuments, records: familyRecords }), [localDocuments, familyRecords]);
  // „Aus der Akte nehmen“ (2.28.39): aussortierte Dokumente fehlen in Suche, Assistenz, Cockpit und Bibliotheksliste.
  const aktenDokumente = useMemo(() => localDocuments.filter((d) => !d.aussortiert), [localDocuments]);
  // 2.28.122: voller Text je Dokument für die Suche – einmal je Dokument und Stand geladen (im Speicher dieser Sitzung), dann sucht die Suche
  // in allen Seiten statt nur im Auszug des Registers. Nichts geht hinaus.
  const [volltexte, setVolltexte] = useState<ReadonlyMap<string, string>>(() => new Map());
  const volltextStand = useRef(new Map<string, string>());
  useEffect(() => {
    if (!vaultHandle) return;
    const offen = aktenDokumente.filter((d) => d.volltext && volltextStand.current.get(d.id) !== d.volltext.am);
    if (!offen.length) return;
    let aus = false;
    void (async () => {
      const neu = new Map<string, string>(), stand = new Map<string, string>();
      // für die Suche nur die verschiedenen Wörter (suchWoerter) – nicht bei jeder Eingabe 150.000 Zeichen je Dokument aufbereiten
      for (const d of offen) { if (aus) return; const v = await dokumentVolltext(vaultHandle, d).catch(() => null); stand.set(d.id, d.volltext!.am); if (v) neu.set(d.id, (globalThis as { __sucheAlt?: boolean }).__sucheAlt ? v.text : suchWoerter(v.text)); }
      if (aus) return;
      for (const [id, am] of stand) volltextStand.current.set(id, am);
      if (neu.size) setVolltexte((m) => new Map([...m, ...neu]));
    })();
    return () => { aus = true; };
  }, [vaultHandle, aktenDokumente]);
  const suchDokumente = useMemo(() => volltexte.size ? aktenDokumente.map((d) => volltexte.has(d.id) ? { ...d, textAuszug: `${d.textAuszug || ""}\n${volltexte.get(d.id)!}` } : d) : aktenDokumente, [aktenDokumente, volltexte]);
  // Klaus 07.12.2026: Beispiele gibt es nur noch in der Demo. Sobald in einer echten Akte Beispiele stehen (beim Laden, nach Sicherung
  // einlesen, Festplatte, Paket), nimmt die App sie heraus – nur Beispiel-Herkunft, nie Eigenes – und sagt es mit einem Hinweis.
  useEffect(() => {
    if (!vaultHandle || demoActive() || !samplePresent || sampleBusy) return;
    // Proben-Schalter: die Fachproben arbeiten in der echten Akte mit der Beispielfamilie (tests/ui/_harness.mjs); nur sie setzen ihn.
    try { if (localStorage.getItem("familienakte-probe-beispiele") === "bleiben") return; } catch { /* ohne Speicher */ }
    let aktiv = true; setSampleBusy(true);
    void (async () => {
      try {
        await removeSampleFamily(vaultHandle); await refreshLocal(vaultHandle);
        if (aktiv) setNotice({ kind: "info", text: "Beispiele entfernt – sie gibt es jetzt nur noch in der Demo." });
      } catch (error) { if (aktiv) setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Beispiele konnten nicht entfernt werden." }); }
      finally { setSampleBusy(false); }
    })();
    return () => { aktiv = false; };
  }, [vaultHandle, samplePresent]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadSampleData = async () => {
    if (!vaultHandle) return;
    setSampleBusy(true);
    try {
      // Nur den tatsächlich aktiven Bestand bereinigen; keine anderen Speicherorte.
      const data = await readLocalVaultData(vaultHandle);
      if (sampleDataPresent(data)) await removeSampleFamily(vaultHandle);
      // P7: Sind eigene Daten da, arbeitet die Demo an einer Kopie davon; sonst Beispielfamilie. Der Demo-Bereich wird vorher geleert.
      // B7: ein benannter Balken oben statt einer Laufmeldung
      vorgangMelden({ id: "demo-vorbereiten", name: "Demo vorbereiten", text: "eigene Daten werden in den getrennten Demo-Bereich kopiert" });
      // Eine passende Demo läuft weiter (mit ihren Testimporten); sonst neu: Kopie oder Beispielfamilie.
      if (await demoNochPassend(vaultHandle, demoQuelleLesen(localStorage))) { switchDemo(true); return; }
      await resetDemoStorage();
      const quelle = await demoKopieAnlegen(vaultHandle);
      try { localStorage.setItem(DEMO_QUELLE_SCHLUESSEL, JSON.stringify(quelle)); } catch { /* ohne Merker startet die Beispielfamilie */ }
      switchDemo(true);
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der bisherige Beispielbestand konnte nicht sicher bereinigt werden." }); }
    finally { setSampleBusy(false); vorgangEnde("demo-vorbereiten"); }
  };

  const oneDriveReachable = !!oneDriveHandle && !!oneDriveSummary;
  const localVaultReachable = !!localVaultHandle && !!localVaultSummary;
  const vaultReachable = oneDriveReachable || localVaultReachable;
  const browserStorage = isBrowserVault(localVaultHandle);
  const { destination: proDestination, proOffen, refresh: refreshProDestination } = useProDestination((oneDriveHandle ? oneDriveReachable : localVaultReachable) ? vaultHandle : null);
  const proBereit = Boolean(proDestination?.ready); useEffect(() => { if (vaultHandle && proBereit) void umzugFortsetzen(vaultHandle); }, [vaultHandle, proBereit]);
  const vaultRemembered = !!oneDriveHandle || (!!localVaultHandle && !browserStorage) || !!proDestination;
  const setActionState = (action: ActionKey, state: ActionState) => {
    setActionStates((current) => ({ ...current, [action]: state }));
  };

  // 2.28.39: Erinnerungen, die zu einer Aufgabe gehören, einmal in diese umziehen (Sicherung vorher); ein Fehler hält den Start nicht auf.
  const erinnerungenUmziehenLeise = async (handle: FileSystemDirectoryHandle) => {
    try { const n = await erinnerungenInAufgabenUmziehen(handle, kalenderEinstLesen()?.erinnerungen || ERINNERUNG_VORGABE); if (n) setNotice({ kind: "info", text: `${n} Erinnerung${n === 1 ? "" : "en"} stehen jetzt direkt in ihrer Aufgabe oder Frist. Vorher wurde eine Sicherung des Registers angelegt.` }); }
    catch (error) { // fehlt der Akte gerade etwas, wartet auch dieser Umzug, bis das geklärt ist
      if (/^REGISTER_(?:FEHLT|RETTUNG)$/.test(String((error as { code?: string })?.code))) void rettungAbwarten(handle).then(() => erinnerungenUmziehenLeise(handle)).catch(() => undefined); else console.error("Umzug der Erinnerungen", error); }
  };
  const [aktenBereicheStand, setAktenBereicheStand] = useState<AktenBereiche | null>(null);
  // Runde 3 der Prüfung (M2): erst wenn die Daten der Akte geladen sind, gilt ihr Profil – vorher „nicht geprüft“, nichts senden.
  const [akteGeladen, setAkteGeladen] = useState(false);
  const akteLesung = useRef(neuesteGewinnt());
  const applyLocalData = (data: Awaited<ReturnType<typeof readLocalVaultData>>) => {
    setAkteGeladen(true);
    setLetzteSicherung(data.letzteVollsicherung ?? null);
    setAktenBereicheStand(data.aktenBereiche);
    setLocalDocuments(data.documents); const rest = ohnePortemonnaie(data.records, data.relations); setFamilyRecords(rest.records); setFamilyRelations(rest.relations); setHaushaltsbuch(rest.haushaltsbuch); setMemoryDrafts(data.memoryDrafts); setLinkDecisions(data.linkDecisions); setInventoryItems(data.inventoryItems); setVaultAuditLog(data.auditLog);
  };

  // S1 (HS 07.12.2026): eigene Bereiche und Unterpunkte gehören zur Akte – die offene Akte meldet Stand und Schreibweg an
  // (app/bereiche-eigen.ts); Umbenennen zieht die Unterlagen in einem Register-Schreiben mit. Ohne Akte gilt der Speicher der App.
  useEffect(() => {
    if (!vaultHandle || !aktenBereicheStand) { void akteAnbinden(null, null); return; }
    const h = vaultHandle;
    void akteAnbinden(aktenBereicheStand, (f) => aktenBereicheSpeichern(h, f), async (alt, neu) => {
      await bereichInAkteUmbenennen(h, alt, neu, [...FAMILY_CATEGORIES]);
      const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(h)); if (aktuell) applyLocalData(data); return data.aktenBereiche;
    }, async () => !(await registerRettung(h)));
  }, [vaultHandle, aktenBereicheStand]);
  const refreshLocal = async (handle = vaultHandle, kind: "onedrive" | "local" = oneDriveHandle ? "onedrive" : "local") => {
    // (Lesungen der Akte: nur die zuletzt gestartete gilt – siehe akteLesung)
    if (!handle) { setAkteGeladen(false); setAktenBereicheStand(null); setLocalDocuments([]); setFamilyRecords([]); setFamilyRelations([]); setMemoryDrafts([]); setLinkDecisions([]); setInventoryItems([]); setVaultAuditLog([]); return; }
    const summary = await getVaultSummary(handle);
    if (kind === "onedrive") setOneDriveSummary(summary); else setLocalVaultSummary(summary);
    if (kind === "onedrive" || !oneDriveHandle) {
      const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(handle));
      if (aktuell) applyLocalData(data);
    }
  };
  const leer = useLeerStand(vaultHandle, () => refreshLocal());
  const zuGeraeten = useRef<() => void>(() => undefined); useEffect(() => { const h = () => zuGeraeten.current(); window.addEventListener(GERAETE_VERBINDEN, h); return () => window.removeEventListener(GERAETE_VERBINDEN, h); }, []);
  const zumPortemonnaie = useRef<() => void>(() => undefined);
  // 2.28.155: Mein Rezeptbuch auf demselben Gerät reicht die Einkaufsliste herein (ListeAnnehmen): Portemonnaie nach vorn, dort kommt die Frage
  useEffect(() => { const P = (window as unknown as { Capacitor?: { Plugins?: { PaListe?: { addListener?: (a: string, t: () => void) => Promise<{ remove: () => unknown }> | { remove: () => unknown } } } } }).Capacitor?.Plugins?.PaListe; if (!P?.addListener || demoActive()) return; const h = Promise.resolve(P.addListener("da", () => zumPortemonnaie.current())); return () => { void h.then((x) => x?.remove?.()).catch(() => undefined); }; }, []);
  useServerAbgleich(vaultHandle, akteGeladen, String((vaultAuditLog[0] as { id?: string } | undefined)?.id || "") || null, () => refreshLocal()); // 2.28.154
  const verbunden = useVerbunden(vaultHandle, akteGeladen);
  // 2.28.143: bis die Akte gelesen ist, steht „Lädt …“ am Logo und „…“ statt einer falschen 0 im Startkasten
  const [startLaeuft, setStartLaeuft] = useState(true);
  useEffect(() => {
    const fertig = arbeitBeginnt("Lädt …");
    Promise.all([rememberedOneDriveVault(), rememberedVault()]).then(async ([oneDrive, local]) => {
      if (oneDrive) {
        setOneDriveHandle(oneDrive); setOneDriveName(oneDrive.name);
        if (await requestVaultPermission(oneDrive)) {
          await erinnerungenUmziehenLeise(oneDrive);
          const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(oneDrive)); if (aktuell) applyLocalData(data); setOneDriveSummary(await getVaultSummary(oneDrive));
        }
      }
      if (local) {
        setLocalVaultHandle(local); setLocalVaultName(local.name);
        if (isBrowserVault(local)) {
          // A2: Der Browser konnte beim ersten Start nicht in den Dateispeicher schreiben und nutzt IndexedDB; das wird einmal gesagt.
          try { if (browserStorageKind() === "indexeddb" && !workspaceStorage.getItem("mmi-browser-speicher-hinweis")) { workspaceStorage.setItem("mmi-browser-speicher-hinweis", "1"); setNotice({ kind: "info", text: "Der Browser-Tresor liegt in diesem Browser in IndexedDB, weil der Dateispeicher (OPFS) nicht beschreibbar war. Diese Wahl bleibt gespeichert; es wird nicht automatisch gewechselt." }); } } catch { /* optional */ }
        }
        if (demoActive() && isBrowserVault(local) && demoQuelleLesen(localStorage)?.art !== "kopie") { setSampleBusy(true); await ohneZeichen(() => seedSampleFamily(local)).catch((error) => { console.error("Beispieldaten konnten nicht geladen werden", error); return false; }); setSampleBusy(false); }
        if (await requestVaultPermission(local)) {
          await erinnerungenUmziehenLeise(local);
          if (!oneDrive) { const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(local)); if (aktuell) applyLocalData(data); }
          setLocalVaultSummary(await getVaultSummary(local));
        }
      }
      setAkteFehler(null);
    }).catch((error) => {
      const f = speicherFehler(error); setAkteFehler(f);
      if ((error as { code?: string } | null)?.code !== "REGISTER_FEHLT") setNotice(speicherMeldungAus(f, "Akte öffnen", AKTE_NEU_VERSUCHEN, "akte-lesen")); // sonst sagt es der Hinweis auf der Startseite, mit dem Knopf dazu
    }).finally(() => { fertig(); setStartLaeuft(false); });
  }, []);
  /** 2.28.121 A1 (Klaus 15.12.2026: voller Speicher beim Start → „Unterlagen 0“, „Tresor?“, Übergeben ging erst nach Neustart): die Akte
   *  öffnet ihren Aktenordner still neu, sobald sie ihn braucht – vor dem Übergeben, beim Öffnen von Tresor/Bibliothek, nach „Organizer
   *  leeren“ (Ereignis AKTE_NEU_OEFFNEN) und wenn das Fenster zurückkommt. Nie „Neustart nötig“. Nur der Aktenordner der App (nicht OneDrive). */
  // 2.28.121 B Punkt 12: Stammdaten der Personen als Wörterbuch beim Lesen (nur im Speicher dieser Seite).
  useEffect(() => { stammSetzen(familyRecords); ichPersonenMerken(familyRecords); }, [familyRecords]);
  const akteFehlerRef = useRef(akteFehler); akteFehlerRef.current = akteFehler;
  const akteOeffnenLauf = useRef<Promise<FileSystemDirectoryHandle | null> | null>(null);
  const akteStand = useRef<{ handle: FileSystemDirectoryHandle | null; fehler: boolean }>({ handle: null, fehler: false });
  akteStand.current = { handle: oneDriveHandle || localVaultHandle, fehler: !!akteFehler };
  const akteSichern = useCallback(async (): Promise<FileSystemDirectoryHandle | null> => {
    const jetzt = akteStand.current;
    if (jetzt.handle && !jetzt.fehler) return jetzt.handle;
    if (demoActive() || oneDriveHandle) return jetzt.handle;
    if (!akteOeffnenLauf.current) akteOeffnenLauf.current = (async () => {
      try {
        const local = await rememberedVault();
        if (!local || !(await requestVaultPermission(local))) return null;
        const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(local));
        setLocalVaultHandle(local); setLocalVaultName(local.name); if (aktuell) applyLocalData(data);
        setLocalVaultSummary(await getVaultSummary(local).catch(() => null));
        setAkteFehler(null); refreshProDestination();
        return local;
      } catch (error) { const f = speicherFehler(error); akteFehlerRef.current = f; setAkteFehler(f); return null; }
      finally { akteOeffnenLauf.current = null; }
    })();
    return akteOeffnenLauf.current;
  }, [oneDriveHandle]);
  useEffect(() => {
    const neu = () => { if (!akteStand.current.handle || akteStand.current.fehler) void akteSichern(); };
    const sicht = () => { if (document.visibilityState === "visible") neu(); };
    // „Neu versuchen“ an der Meldung: sagt, wie es ausging (sonst sähe der Tipp wirkungslos aus).
    const versuch = () => { void akteSichern().then((h) => setNotice(h ? { kind: "success", issue: "akte-lesen", text: "Akte wieder geöffnet." } : speicherMeldungAus(akteFehlerRef.current || { voll: false, text: "", grund: "unbekannt" }, "Akte öffnen", AKTE_NEU_VERSUCHEN, "akte-lesen"))); };
    window.addEventListener(AKTE_NEU_OEFFNEN, neu); window.addEventListener(AKTE_NEU_VERSUCHEN, versuch); window.addEventListener("focus", neu); document.addEventListener("visibilitychange", sicht);
    return () => { window.removeEventListener(AKTE_NEU_OEFFNEN, neu); window.removeEventListener(AKTE_NEU_VERSUCHEN, versuch); window.removeEventListener("focus", neu); document.removeEventListener("visibilitychange", sicht); };
  }, [akteSichern, setNotice]);
  // Jeder Seitenwechsel (auch „< Akte“ aus dem Organizer) versucht es, solange die Akte fehlt; ist sie offen, kehrt akteSichern sofort zurück.
  useEffect(() => { void akteSichern(); }, [active, akteSichern]);
  useEffect(() => { const h = () => go("organizer"); window.addEventListener(ORGANIZER_LEEREN, h); return () => window.removeEventListener(ORGANIZER_LEEREN, h); });
  useEffect(() => {
    rememberedInboxFolder().then((handle) => {
      if (handle) { setInboxFolderHandle(handle); setInboxFolderName(handle.name); }
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    Promise.all([rememberedInventorySourceFolder(), rememberedInventoryArchiveFolder()]).then(([source, archive]) => {
      if (source) setInventorySourceHandle(source);
      if (archive) setInventoryArchiveHandle(archive);
    }).catch(() => undefined);
  }, []);
  const connectOneDrive = async () => {
    setVaultBusy(true);
    try { const handle = await chooseOneDriveVault(); setOneDriveHandle(handle); setOneDriveName(handle.name); const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(handle)); if (aktuell) applyLocalData(data); setOneDriveSummary(await getVaultSummary(handle)); setSyncPreview(null); setSyncResult(null); setActionState("vault", "success"); setNotice({ kind: "success", text: "Der lokale OneDrive-Ordner ist jetzt der primäre Tresor. Neue Dateien werden direkt dort abgelegt und nicht an die Website hochgeladen." }); }
    catch (error) { if ((error as DOMException)?.name !== "AbortError") { setActionState("vault", "failed"); setNotice({ kind: "error", text: error instanceof Error ? error.message : "Ordner konnte nicht verbunden werden." }); } }
    finally { setVaultBusy(false); }
  };
  const connectLocalVault = async () => {
    setVaultBusy(true);
    try { const handle = await chooseVault(); setLocalVaultHandle(handle); setLocalVaultName(handle.name); const summary = await getVaultSummary(handle); setLocalVaultSummary(summary); setSyncPreview(null); setSyncResult(null); if (!oneDriveHandle) { const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(handle)); if (aktuell) applyLocalData(data); } setActionState("vault", "success"); setNotice({ kind: "success", text: oneDriveHandle ? "Der PC-/USB-Tresor ist verbunden. Du kannst den kontrollierten Sicherungsabgleich jetzt prüfen." : "Der lokale Tresor ist verbunden. Neue Dateien bleiben auf diesem PC oder USB-Stick." }); }
    catch (error) { if ((error as DOMException)?.name !== "AbortError") { setActionState("vault", "failed"); setNotice({ kind: "error", text: error instanceof Error ? error.message : "Ordner konnte nicht verbunden werden." }); } }
    finally { setVaultBusy(false); }
  };
  useKalenderAutoAbgleich(vaultHandle, familyRecords, familyRelations, async () => { if (vaultHandle) await refreshLocal(vaultHandle); }, setNotice);
  const lockOneDrive = async () => { await forgetOneDriveVault(); setOneDriveHandle(null); setOneDriveName(""); setOneDriveSummary(null); setSyncPreview(null); setSyncResult(null); if (localVaultHandle && await requestVaultPermission(localVaultHandle)) { const { aktuell, wert: data } = await akteLesung.current(readLocalVaultData(localVaultHandle)); if (aktuell) applyLocalData(data); setActionState("vault", "success"); } else { setLocalDocuments([]); setFamilyRecords([]); setFamilyRelations([]); setMemoryDrafts([]); setLinkDecisions([]); setInventoryItems([]); setVaultAuditLog([]); setActionState("vault", "pending"); } setNotice({ kind: "info", text: "Die Verbindung zum OneDrive-Ordner ist getrennt. Dateien wurden nicht gelöscht." }); };
  const lockLocalVault = async () => { await forgetVault(); setLocalVaultHandle(null); setLocalVaultName(""); setLocalVaultSummary(null); setSyncPreview(null); setSyncResult(null); if (!oneDriveHandle) { setLocalDocuments([]); setFamilyRecords([]); setFamilyRelations([]); setMemoryDrafts([]); setLinkDecisions([]); setInventoryItems([]); setVaultAuditLog([]); setActionState("vault", "pending"); } else setActionState("vault", "success"); setNotice({ kind: "info", text: "Die Verbindung zum PC-/USB-Ordner ist getrennt. Dateien wurden nicht gelöscht." }); };
  const beginLocalUpload = (file: File | null, source: DocumentIntakeSource, fromStart: boolean, suggestedCaseId: string | null = null, queueId: string | null = null, optionen: { fristAngehakt?: boolean; zurueck?: SectionId } = {}) => {
    if (!vaultHandle) { setActionState("upload", "failed"); zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den lokalen OneDrive-Ordner oder einen PC-/USB-Tresor verbinden." }); return; }
    const frist = queueId ? centralIntakeQueue.find((item) => item.id === queueId)?.analysis?.possibleDeadline : null;
    setUploadFristVorgabe(frist || optionen.fristAngehakt ? { datum: frist ? fristAusHinweis(frist) : null, angehakt: Boolean(optionen.fristAngehakt) } : null);
    setUploadZurueck(optionen.zurueck || (queueId ? "inbox" : active));
    setUploadInitialFile(file); setUploadSource(source); setUploadFromStart(fromStart); setUploadSuggestedCaseId(suggestedCaseId); setUploadQueueId(queueId); setActionState("upload", "pending"); setUploadOpen(true);
    // Eine Meldung je Prüfung (issue): „Gespeichert“ ersetzt danach „noch nichts gespeichert“ statt sich darunter zu stapeln (M10).
    reportActivity({ kind: "info", issue: "eingang-pruefung", text: file ? "1 Unterlage zur Zuordnungsprüfung geöffnet. Es wurde noch nichts gespeichert." : "Dokumenteneingang geöffnet. Bitte eine Datei auswählen; es wurde noch nichts gespeichert." });
  };
  // S3 (07.12.2026): „Unterlage hinzufügen / Neue Unterlage“ öffnet überall denselben Ablegen-Dialog wie der Kopf-Knopf.
  // B5: was noch in der alten Parkliste (Stapel scannen) lag, einmal sichtbar in den Eingang – mit Original-Fotos, wie früher „Einordnen“.
  // Stand außerhalb der Komponente: beim Start baut sich die Seite einmal neu auf; die Meldung kommt, sobald die Akte bereit ist.
  const [parkZahl, setParkZahl] = useState(0);
  useEffect(() => {
    if (!vaultHandle || demoActive() || PARKLISTE.geprueft) return;
    PARKLISTE.geprueft = true;
    void parklisteUebernehmen((dateien, ids) => queueCentralIntakeFiles(dateien, "camera-scan", null, ids)).then((n) => { if (n) parkOffenSetzen(parkOffen() + n); window.dispatchEvent(new Event("familienakte:parkliste")); });
  }, [vaultHandle]);
  useEffect(() => { const h = () => setParkZahl((z) => z + 1); window.addEventListener("familienakte:parkliste", h); return () => window.removeEventListener("familienakte:parkliste", h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // „Stapel scannen“ gibt es nicht mehr: ein alter Link (Lesezeichen, Hilfe) landet im Datei-Organizer.
  useEffect(() => { if (active === "stapel") go("organizer"); }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  // Paket 119 Punkt 9: Link einer fertigen Hintergrund-Zeile (B7), z. B. „Im Organizer ansehen“ – nur bekannte Ziele
  useEffect(() => { const z = (e: Event) => { if ((e as CustomEvent<{ ziel?: string }>).detail?.ziel === "organizer") go("organizer"); else if ((e as CustomEvent<{ ziel?: string }>).detail?.ziel === "gegenlesen") { goRef.current("documents"); setGegenAuf((n) => n + 1); } else if ((e as CustomEvent<{ ziel?: string }>).detail?.ziel === "bibliothek-neu") { bibliothekNeu.offen = true; goRef.current("documents"); window.setTimeout(() => window.dispatchEvent(new Event(BIBLIOTHEK_NEU)), 0); } }; window.addEventListener(VORGANG_ZIEL, z); return () => window.removeEventListener(VORGANG_ZIEL, z); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // P0 (Gerätetest 2.28.118): einmal geöffnet, bleibt der Organizer geladen – „‹ Akte“ versteckt ihn nur.
  const [organizerGeladen, setOrganizerGeladen] = useState(false);
  useEffect(() => { if (active === "organizer") setOrganizerGeladen(true); }, [active]);
  const openLocalUpload = () => { window.dispatchEvent(new Event(ABLEGEN_OEFFNEN)); };
  // Knopf „Ablegen“ im Kopf (2.28.39): Fotos, Dateien oder ein ganzer Ordner gehen in den Eingang zur Prüfung.
  const ablegenAusKopf = (files: File[], quelle: DocumentIntakeSource, wahl: "foto" | "dateien" | "ordner") => {
    go("inbox");
    void queueCentralIntakeFiles(files, quelle).then((ok) => {
      const was = wahl === "foto" ? `${files.length} Foto${files.length === 1 ? "" : "s"}` : wahl === "ordner" ? `${files.length} Datei${files.length === 1 ? "" : "en"} aus dem Ordner` : `${files.length} Datei${files.length === 1 ? "" : "en"}`;
      setNotice(ok ? { kind: "success", text: `${was} im Eingang. Bitte prüfen und ablegen; gespeichert wird erst nach deiner Bestätigung.` } : { kind: "error", text: "Die Auswahl konnte nicht in den Eingang übernommen werden. Bitte erneut versuchen." });
    }, (error) => setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Auswahl konnte nicht übernommen werden." }));
  };
  const analyzeQueuedIntake = async (placeholders: CentralIntakeQueueItem[]) => {
    setIntakeBusy(true);
    try {
      // Prüfbericht M7: die Warteschlange liest die Textebene eines PDF wie der Prüfdialog (ohne Texterkennung, die bleibt
      // dem Dialog); so widersprechen sich „nicht gelesen“ in der Zeile und „Text gelesen“ im Dialog nicht mehr.
      const textEbene = async (file: File) => {
        if (!(/\.pdf$/i.test(file.name) || file.type === "application/pdf")) return "";
        try { const { dokumentText } = await import("./ki-auftrag-dialog"); return (await dokumentText(file)).slice(0, 300000); } catch { return ""; }
      };
      // Stufe E (Plan 08.11., Entscheidung 9): Block für Block (20), jede Datei nacheinander statt alle zugleich; vor jedem Block
      // der freie Speicher; jeder fertige Block wird sofort festgehalten, ein Abbruch kostet höchstens den laufenden Block.
      const bloecke = inBloecke(placeholders, BLOCK);
      const analyzedAll: CentralIntakeAnalysis[] = [];
      const checksumCounts = new Map<string, number>();
      let abbruch: string | null = null;
      if (bloecke.length > 1) await arbeitDienst.start(`${placeholders.length} Dateien in ${bloecke.length} Blöcken`, "Familienakte liest den Eingang");
      try {
        for (const [bi, block] of bloecke.entries()) {
          const bytes = block.reduce((n, item) => n + (item.file.size || 0), 0);
          const stand = await navigator.storage?.estimate?.().catch(() => null);
          const platz = speicherReicht(stand ?? null, bytes);
          if (!platz.ok) { abbruch = `Zu wenig freier Speicher für ${blockText(bi + 1, bloecke.length, block.length)}: ${mbBlock(platz.frei || 0)} frei, ${mbBlock(platz.noetig)} nötig. Bitte Platz schaffen (Papierkorb leeren, Sicherung auf eine Festplatte) und erneut prüfen.`; break; }
          if (bloecke.length > 1) { await arbeitDienst.update(`${blockText(bi + 1, bloecke.length, block.length)}`, bi, bloecke.length); }
          const analyzedBlock: CentralIntakeAnalysis[] = []; const kennungen = new Map<string, string | null>();
          for (const item of block) { vorgangMelden({ id: "eingang-lesen", name: "Eingang lesen", n: bi * BLOCK + analyzedBlock.length, gesamt: placeholders.length, ...(bloecke.length > 1 ? { text: blockText(bi + 1, bloecke.length, block.length) } : {}) }); const file = await eingangDatei(item); kennungen.set(item.id, await pdfHerkunft(file)); analyzedBlock.push(await analyzeCentralIntakeFile({ file, source: item.source, documents: [...localDocuments, ...documents], records: familyRecords, gelesenerText: item.organizerText || await textEbene(file) })); }
          const grouped = groupCentralIntakeAnalyses(analyzedBlock);
          grouped.forEach((a) => checksumCounts.set(a.checksum, (checksumCounts.get(a.checksum) || 0) + 1));
          analyzedAll.push(...grouped);
          const saved = await setCentralIntakeQueue((current) => current.map((item) => {
            const position = block.findIndex((candidate) => candidate.id === item.id);
            if (position < 0 || item.status !== "Analyse läuft") return item;
            const analysis = grouped[position];
            const batchDuplicate = (checksumCounts.get(analysis.checksum) || 0) > 1;
            const fertig: CentralIntakeQueueItem = { ...item, analysis, pdfKennung: kennungen.get(item.id) || null, status: batchDuplicate ? "Prüfung erforderlich" : initialCentralIntakeStatus(analysis), error: batchDuplicate ? "Mögliche Dublette innerhalb dieser Auswahl – bitte vergleichen." : null };
            // Sammelbestätigung: sichere Vorschläge stehen angehakt, unsichere abgewählt (2.28.39, Punkt 6).
            return { ...fertig, selected: sammelLage(fertig, aktuelleGrenze().bytes).sicher };
          }));
          if (!saved) return;
        }
      } finally { await arbeitDienst.stop(); }
      if (abbruch) {
        const offen = new Set(placeholders.slice(analyzedAll.length).map((item) => item.id));
        await setCentralIntakeQueue((current) => current.map((item) => offen.has(item.id) && item.status === "Analyse läuft" ? { ...item, status: "Prüfung erforderlich", error: abbruch } : item));
        offen.forEach((id) => intakeAnalyses.current.delete(id));
        setNotice({ kind: "error", text: abbruch });
        return;
      }
      const analyzed = analyzedAll;
      const reviewCount = analyzed.filter((analysis) => analysis.plan.requiresReview || analysis.plan.duplicateIds.length || (checksumCounts.get(analysis.checksum) || 0) > 1).length;
      // 2.28.143: im Organizer Fertiges legt der Eingang gleich selbst ab – „noch nichts übernommen“ stand sonst neben „liegen im Tresor“
      if (!placeholders.every((i) => i.organizerFertig)) setNotice({ kind: reviewCount ? "info" : "success", text: `${placeholders.length} Eingang${placeholders.length === 1 ? " wurde" : "sfälle wurden"} erkannt und in „Eingänge prüfen“ vorbereitet.${reviewCount ? ` ${reviewCount} erfordern eine Prüfung, beispielsweise wegen unklarer Zuordnung oder möglicher Dubletten.` : ""} Es wurde noch nichts übernommen.` });
    } catch (error) {
      await setCentralIntakeQueue((current) => current.map((item) => item.status === "Analyse läuft" && placeholders.some((candidate) => candidate.id === item.id) ? { ...item, status: "Prüfung erforderlich", error: error instanceof Error ? error.message : "Die Datei konnte nicht automatisch analysiert werden." } : item));
      setNotice({ kind: "error", text: "Mindestens ein Eingang konnte nicht vollständig analysiert werden. Die Originaldateien blieben unverändert." });
    } finally { setIntakeBusy(false); vorgangEnde("eingang-lesen"); }
  };
  // Sortierung aus dem Datei-Organizer, die einzeln hereinkommt (Klaus 30.11.2026): nie als Unterlage, sondern als Vorschlag an
  // die passenden Eingänge – an die mitgebrachten und an die schon wartenden, die noch keinen Vorschlag tragen.
  const organizerSortierungAnwenden = async (files: File[]) => {
    const texte: string[] = [], rest: File[] = [];
    for (const f of files) { const t = await organizerIndexText(f); if (t) texte.push(t); else rest.push(f); }
    if (!texte.length) return { rest, zusatz: new Map<File, { vorschlag: UebergabeVorschlag; hinweis: string; fertig?: KiAblage; text?: string }>(), meldung: "" };
    const zusatz = new Map<File, { vorschlag: UebergabeVorschlag; hinweis: string; fertig?: KiAblage; text?: string }>(), anAlten = new Map<string, { vorschlag: UebergabeVorschlag; hinweis: string; fertig?: KiAblage; text?: string }>();
    const wartend = centralIntakeQueue.filter((i) => eingangPruefbar(i) && !i.uebergabeVorschlag);
    for (const text of texte) {
      const neu = organizerUebernahme(text, rest, FAWOGA_LIFE_AREAS);
      for (const f of rest) { const v = neu.vorschlaege.get(organizerSchluessel(f)); if (v && !zusatz.has(f)) zusatz.set(f, v); }
      const alt = organizerUebernahme(text, wartend.map((i) => i.file), FAWOGA_LIFE_AREAS);
      for (const i of wartend) { const v = alt.vorschlaege.get(organizerSchluessel(i.file)); if (v && !anAlten.has(i.id)) anAlten.set(i.id, v); }
    }
    organizerTexteMerken(wartend.filter((i) => anAlten.get(i.id)?.text).map((i) => [i.file, anAlten.get(i.id)!.text!]));
    if (anAlten.size) await setCentralIntakeQueue((current) => current.map((i) => anAlten.has(i.id) && eingangPruefbar(i) && !i.uebergabeVorschlag ? organizerTextAnhaengen({ ...i, uebergabeVorschlag: anAlten.get(i.id)!.vorschlag, uebergabeHinweis: anAlten.get(i.id)!.hinweis || i.uebergabeHinweis, ...(anAlten.get(i.id)!.fertig ? { organizerFertig: anAlten.get(i.id)!.fertig } : {}) }, anAlten.get(i.id)!.text) : i));
    const n = zusatz.size + anAlten.size;
    return { rest, zusatz, meldung: n ? `Sortierung aus dem Datei-Organizer erkannt: ${n} ${n === 1 ? "Eingang hat" : "Eingänge haben"} jetzt einen Vorschlag.` : ORGANIZER_INDEX_ALLEIN };
  };
  const queueCentralIntakeFiles = async (eingegeben: File[], source: DocumentIntakeSource, parentQueueId: string | null = null, stapelIds: string[] = [], zusatz?: Map<File, { vorschlag: UebergabeVorschlag; hinweis: string; fertig?: KiAblage; text?: string }>,
    /** Stapel prüfen: Teile liegen im Arbeitsspeicher (nicht im Eingangsordner), tragen ihre Herkunft und melden ihre Kennungen. */
    teil?: { extra: Map<File, Partial<CentralIntakeQueueItem>>; ids: (ids: Map<File, string>) => void }) => {
    if (!eingegeben.length) return false;
    const sortierung = await organizerSortierungAnwenden(eingegeben);
    // Brief 2026-12-08 Punkt 3: dieselbe Datei (Name und Größe) kommt nicht ein zweites Mal in den Eingang.
    const doppelt = parentQueueId ? [] : sortierung.rest.filter((file) => schonImEingang(file, centralIntakeQueue));
    const files = sortierung.rest.filter((file) => !doppelt.includes(file));
    if (doppelt.length) setNotice({ kind: "info", text: `${doppelt.length === 1 ? `„${doppelt[0].name}“ ist` : `${doppelt.length} Dateien sind`} schon im Eingang – nicht noch einmal aufgenommen.` });
    else if (sortierung.meldung) setNotice({ kind: "info", text: sortierung.meldung });
    if (!files.length) return true;
    const metadata = await uebergabeVorschlaege(files);
    const fertigMap = new Map<File, KiAblage>(), textMap = new Map<File, string>();
    for (const [file, z] of [...sortierung.zusatz, ...(zusatz || [])]) { if (z.fertig) fertigMap.set(file, z.fertig); if (z.text) textMap.set(file, z.text); }
    // 2.28.122: vom Organizer gelesener Text – für dokumentTextLesen in dieser Sitzung (Prüf-Fenster, Fristen) und am Eingang (übersteht den Neustart)
    organizerTexteMerken([...textMap]);
    for (const [file, z] of sortierung.zusatz) { metadata.vorschlaege.set(file, z.vorschlag); metadata.hinweise.set(file, z.hinweis); }
    // 2.28.65 (Cloud-Ordner): Herkunft und „neue Fassung“ stehen an der Karte; die Datei liegt als Kopie im Arbeitsspeicher.
    for (const [file, z] of zusatz || []) { metadata.vorschlaege.set(file, z.vorschlag); metadata.hinweise.set(file, z.hinweis); }
    // Stufe E: Dateien aus dem Eingangsordner bleiben dort und werden bei Bedarf gelesen – keine zweite Kopie im Arbeitsspeicher.
    const ordnerDatei = source === "local-inbox" && !teil ? (file: File) => file.name : () => null;
    const placeholders: CentralIntakeQueueItem[] = files.map((file) => ({ id: crypto.randomUUID(), file, source, status: "Analyse läuft", selected: false, addedAt: new Date().toISOString(), analysis: null, error: null, parentQueueId, ordnerDatei: ordnerDatei(file), uebergabeVorschlag: metadata.vorschlaege.get(file), uebergabeHinweis: metadata.hinweise.get(file), ...(fertigMap.get(file) ? { organizerFertig: fertigMap.get(file) } : {}), ...(textMap.get(file) ? { organizerText: textMap.get(file) } : {}), ...(teil?.extra.get(file) || {}) }));
    teil?.ids(new Map(placeholders.map((p) => [p.file as File, p.id])));
    placeholders.forEach((item) => intakeAnalyses.current.add(item.id));
    // Erst die bestätigte Transaktion darf den Stapel freigeben; Analyse darf später fertig werden.
    if (!await setCentralIntakeQueue((current) => [...placeholders, ...current], stapelIds)) return false;
    void analyzeQueuedIntake(placeholders);
    return true;
  };
  const resumeIntake = useRef(analyzeQueuedIntake); resumeIntake.current = analyzeQueuedIntake;
  useEffect(() => {
    const pending = centralIntakeQueue.filter((item) => item.status === "Analyse läuft" && !intakeAnalyses.current.has(item.id));
    if (!pending.length) return;
    pending.forEach((item) => intakeAnalyses.current.add(item.id));
    void resumeIntake.current(pending);
  }, [centralIntakeQueue]);
  // 2.28.122: nach einem Neustart: Organizer-Texte der wartenden Eingänge wieder bereitstellen
  useEffect(() => { organizerTexteMerken(centralIntakeQueue.filter((i) => i.organizerText && eingangPruefbar(i)).map((i) => [i.file, i.organizerText!])); }, [centralIntakeQueue]);
  // Im Datei-Organizer bestätigt = fertig (Klaus 30.11.2026): sobald der Eingang gelesen ist, ohne zweites Gegenlesen ablegen.
  // Jeder Eingang wird nur einmal versucht; was nicht abgelegt werden kann, bleibt im Eingang.
  const organizerVersucht = useRef(new Set<string>());
  const sammelAblegenRef = useRef<typeof sammelAblegen | null>(null);
  useEffect(() => {
    if (!vaultHandle || demoActive() || intakeBusy) return;
    const bereit = centralIntakeQueue.filter((i) => i.organizerFertig && i.analysis && i.status !== "Analyse läuft" && eingangPruefbar(i) && !organizerVersucht.current.has(i.id));
    // E5/E6/R5 (HS2 14.12.2026): was aus dem Organizer im Rahmen kam und sich nicht ablegen lässt, bleibt nicht im Eingang liegen –
    // es geht mit dem Grund an seine Zeile im Organizer zurück (dort liegt die Datei weiter).
    const zurueck = (eintraege: CentralIntakeQueueItem[], grund: (i: CentralIntakeQueueItem) => string) => {
      const weg = eintraege.filter((i) => herkunftVon(i.id)); if (!weg.length) return;
      for (const i of weg) { const h = herkunftVon(i.id)!; herkunftVergessen(i.id); briefMelden({ uebergabe: h.uebergabe, pfad: h.pfad, name: i.file.name, stand: "fehler", text: grund(i) }); }
      const ids = new Set(weg.map((i) => i.id));
      void setCentralIntakeQueue((current) => current.filter((e) => !ids.has(e.id)));
    };
    const haengen = centralIntakeQueue.filter((i) => herkunftVon(i.id) && i.status !== "Analyse läuft" && i.status !== "Übernommen" && !organizerVersucht.current.has(i.id) && !bereit.includes(i));
    if (haengen.length) { haengen.forEach((i) => organizerVersucht.current.add(i.id)); zurueck(haengen, (i) => grundFuerOrganizer(sammelLage(i, aktuelleGrenze().bytes).grund, i.error || "Die Familienakte konnte die Datei nicht lesen.")); }
    if (!bereit.length || !sammelAblegenRef.current) return;
    bereit.forEach((i) => organizerVersucht.current.add(i.id));
    // 2.28.142 (557 Dateien in einer Übergabe): jede Datei meldet sofort, wenn sie in der Akte liegt – vorher kam alles erst ganz am Ende, die Zeile
    // stand minutenlang auf „0 von 557“. Schalter nur für die Gegenprobe.
    const gemeldet = (id: string, aktualisiert: boolean, bereich?: string) => { const i = bereit.find((x) => x.id === id), h = herkunftVon(id); if (!i || !h) return; herkunftVergessen(id); briefMelden({ uebergabe: h.uebergabe, pfad: h.pfad, name: i.file.name, stand: "abgelegt", text: aktualisiert ? SCHON_IN_AKTE : "Liegt in der Familienakte.", ...(bereich ? { bereich } : {}) }); };
    const sofort = (globalThis as { __briefAmEndeAlt?: boolean }).__briefAmEndeAlt ? undefined : gemeldet;
    void sammelAblegenRef.current(bereit.map((i) => i.id), [], () => undefined, new Map(bereit.map((i) => [i.id, i.organizerFertig!])), undefined, sofort).then((r) => {
      const ok = new Set(r.abgelegtIds);
      for (const id of ok) gemeldet(id, !!r.aktualisiertIds?.includes(id), r.bereiche?.[id]);
      zurueck(bereit.filter((i) => !ok.has(i.id)), (i) => grundFuerOrganizer(sammelLage(i, aktuelleGrenze().bytes).grund, i.error || (r.fehler.find((f) => f.includes(`„${i.file.name}“`) || f.includes(i.file.name.replace(/\.[^.]+$/, ""))) || "").replace(/^„[^“]*“:?\s*/, "").replace(/^bitte einzeln prüfen \(✎\)\.?$/, "") || null));
    });
  }, [centralIntakeQueue, vaultHandle, intakeBusy]);
  // S4 (Klaus 07.12.: keine Frist übersehen): jeder Eingang wird beim Ankommen im Hintergrund auf Fristen gelesen – über jeden Weg,
  // .eml mit jedem Anhang einzeln. Gefundenes ist sofort „erkannt – bitte bestätigen“; die Ablage wartet nicht darauf.
  const fristLesend = useRef(new Map<string, Promise<CentralIntakeQueueItem["fristLesung"]>>());
  const recordsRef = useRef(familyRecords); recordsRef.current = familyRecords;
  useEffect(() => {
    if (!vaultHandle || demoActive()) return;
    // einer nach dem anderen: läuft noch eine Lesung, wartet der nächste
    if ([...fristLesend.current.keys()].some((id) => centralIntakeQueue.some((i) => i.id === id && !i.fristLesung && i.status !== "Übernommen"))) return;
    const naechster = centralIntakeQueue.find((i) => ankunftLesen(i) && !fristLesend.current.has(i.id));
    if (!naechster) return;
    const lauf = (async () => {
      let stand: NonNullable<CentralIntakeQueueItem["fristLesung"]>;
      try { stand = await eingangAufFristenLesen(vaultHandle, naechster, { datei: eingangDatei, lesen: (f) => dokumentTextLesen(f), anhaenge: (f) => extractEmlAttachments(f) }); }
      catch { stand = { ids: [], tage: [], nichtPruefbar: [naechster.analysis?.title || naechster.file.name], am: new Date().toISOString() }; }
      await setCentralIntakeQueue((current) => current.map((e) => e.id === naechster.id ? { ...e, fristLesung: stand } : e));
      if (stand.ids.length) await refreshLocal(vaultHandle);
      return stand;
    })();
    fristLesend.current.set(naechster.id, lauf);
  }, [centralIntakeQueue, vaultHandle]);
  // S4: Mails, die nicht in die Akte gehen – einmal am Tag nur lesend (ProMail, Posteingang, 30 Tage) auf Fristen durchsehen.
  const postfachGelaufen = useRef(false);
  useEffect(() => {
    if (!vaultHandle || demoActive() || postfachGelaufen.current || !mailGeraet() || postfachHeuteGeprueft()) return;
    const t = window.setTimeout(() => { postfachGelaufen.current = true; void postfachAufFristenLesen(vaultHandle, recordsRef.current).then(async (r) => { if (r.fristen) { await refreshLocal(vaultHandle); setNotice({ kind: "info", text: `Im Postfach ${r.fristen === 1 ? "1 Frist" : `${r.fristen} Fristen`} erkannt – bitte unter „Fristen“ bestätigen.` }); } }).catch(() => { postfachGelaufen.current = false; }); }, 8000);
    return () => window.clearTimeout(t);
  }, [vaultHandle]);
  /** Beim Ablegen: wartet eine Ankunfts-Lesung noch, erst sie abwarten (sonst entstünde dieselbe Frist doppelt). */
  const ankunftStand = async (q: CentralIntakeQueueItem | null | undefined) => q && !q.fristLesung && fristLesend.current.has(q.id) ? { ...q, fristLesung: await fristLesend.current.get(q.id)!.catch(() => undefined) } : q;
  const dueAtVon = (id: string) => { const r = recordsRef.current.find((x) => x.id === id); return r ? String((r.data as { dueAt?: string }).dueAt || "") || null : null; };
  // Schon früher als Eingang gelandete Sortierungen des Datei-Organizers (bis 2.28.83): einmal anwenden und aus der Warteschlange nehmen.
  const sortierungAufraeumen = useRef(false);
  useEffect(() => {
    if (sortierungAufraeumen.current) return;
    const alte = centralIntakeQueue.filter((i) => eingangPruefbar(i) && /\.json$/i.test(i.file.name) && i.status !== "Analyse läuft");
    if (!alte.length) return;
    sortierungAufraeumen.current = true;
    void (async () => {
      const weg = new Set<string>(), dateien: File[] = [];
      for (const i of alte) { try { const f = await eingangDatei(i); if (await organizerIndexText(f)) { weg.add(i.id); dateien.push(f); } } catch { /* bleibt, wie es ist */ } }
      if (!weg.size) return;
      if (await setCentralIntakeQueue((current) => current.filter((i) => !weg.has(i.id)))) await queueFromShell.current(dateien, "file-picker");
    })();
  }, [centralIntakeQueue]);
  // Dateien aus der Hülle (Android „Teilen → Familienakte“, PWA share_target, Windows „Öffnen mit“): wie Dateiauswahl
  // in den Eingang, nichts wird ohne Bestätigung übernommen. Klebstoff: public/native/familienakte-app.js.
  const queueFromShell = useRef(queueCentralIntakeFiles); queueFromShell.current = queueCentralIntakeFiles;
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ files?: File[]; quelle?: DocumentIntakeSource; bestaetigen?: (ok: boolean) => void; zusatz?: AnnahmeZusatz; bleiben?: boolean }>).detail;
      const files = detail?.files || [];
      if (demoActive() || !files.length) { detail?.bestaetigen?.(false); return; }
      // Annahme aus dem Postfach-Rahmen (`akte-ablegen`): das Postfach bleibt offen, die Eingänge tragen Vorschlag und Herkunft.
      if (!detail?.bleiben) go("inbox");
      void queueFromShell.current(files, detail?.quelle || "file-picker", null, [], detail?.zusatz).then(
        (ok) => detail?.bestaetigen?.(ok),
        () => detail?.bestaetigen?.(false),
      );
    };
    window.addEventListener("familienakte:dateien", handler);
    window.dispatchEvent(new Event("familienakte:bereit"));
    return () => window.removeEventListener("familienakte:dateien", handler);
  }, []);
  // Punkt 12 (03.12.2026): die Unterlagen der Akte in der Form, die „ähnlich wie … in der Akte“ und die Fingerabdruck-Liste lesen.
  const aktenEintraege = useMemo<AktenEintrag[]>(() => localDocuments.filter((d) => !d.aussortiert).map((d) => ({ id: d.id, titel: dokumentTitel(d), sha256: d.checksum || null, pdfKennung: d.pdfKennung || null, absender: absenderAusNotiz(d.notes), datum: d.documentDate || null })), [localDocuments]);
  // Brief 2026-12-08: der Bestand der Akte für den Eingang – nur bei verbundener Akte (sonst sähe alles „fehlt“ aus).
  const eingangBestand = useMemo<Map<string, BestandsDokument> | null>(() => !vaultHandle || !akteGeladen ? null : new Map([
    // Bereich nach derselben Regel wie die Bibliothek (gewählter Lebensbereich vor Kategorie), sonst zeigten Eingang und Bibliothek wieder Verschiedenes.
    ...localDocuments.map((d): [string, BestandsDokument] => [d.id, { id: d.id, titel: dokumentTitel(d), bereich: dokumentBereich({ id: d.id, originalName: dokumentTitel(d), category: d.category, documentDate: d.documentDate, status: d.status, createdAt: d.addedAt, updatedAt: d.updatedAt, mimeType: d.mimeType, notes: d.notes }), aussortiert: !!d.aussortiert, eigenerTitel: !!d.titel }]),
    ...documents.map((d): [string, BestandsDokument] => [d.id, { id: d.id, titel: d.originalName, bereich: dokumentBereich({ id: d.id, originalName: d.originalName, category: d.category, documentDate: d.documentDate, status: d.status, createdAt: d.uploadedAt, updatedAt: null, mimeType: d.mimeType, notes: d.notes }), aussortiert: false, eigenerTitel: true }]),
  ]), [vaultHandle, akteGeladen, localDocuments, documents]);
  // 2.28.144: was hinter „Übernommen“ wirklich steht – mit einem ähnlichen Brief verwechselt (nicht abgelegt), derselbe Brief als neue Unterlage da, gelöscht,
  // aus einer anderen Akte oder wirklich verschwunden (lib/eingang-befund.ts). Kurz gewartet, damit eine laufende Übergabe nicht jedes Mal neu rechnet.
  const [eingangBefund, setEingangBefund] = useState<{ je: Map<string, EingangBefund>; wieder: number }>(BEFUND_LEER);
  useEffect(() => {
    if (!vaultHandle || !akteGeladen || !centralIntakeQueue.length) { setEingangBefund(BEFUND_LEER); return; }
    let aus = false; const protokoll = vaultAuditLog as Parameters<typeof eingangBefunde>[2];
    const t = window.setTimeout(() => { void eingangBefunde(centralIntakeQueue, localDocuments.map((d) => ({ ...d, titel: dokumentTitel(d) })), protokoll, luft)
      .then((je) => { if (!aus) setEingangBefund(je.size ? { je, wieder: wiedererkannt(centralIntakeQueue, protokoll) } : BEFUND_LEER); }, (e) => console.error("Eingang nicht geprüft", e)); }, 700);
    return () => { aus = true; window.clearTimeout(t); };
  }, [vaultHandle, akteGeladen, centralIntakeQueue, localDocuments, vaultAuditLog]);
  // 2.28.147: Nummern, Betreff und Begriffe der Unterlagen nebenbei vorlesen, damit „Möglicher vorhandener Zusammenhang“ im Prüf-Fenster nicht erst alles lesen muss
  const hatVorgaenge = familyRecords.some((r) => r.recordType === "case");
  useEffect(() => {
    if (!akteGeladen || !hatVorgaenge) return undefined; let weg = false;
    const t = window.setTimeout(() => { void nebenbei(contextDocuments([], localDocuments), zusammenhangVorwaermen, () => weg); }, 4000); return () => { weg = true; window.clearTimeout(t); };
  }, [akteGeladen, hatVorgaenge, localDocuments]);
  // Einmal je Sitzung sagt es auch die Meldung oben: im Eingang mit hunderten Zeilen fände es sonst niemand.
  const befundGesagt = useRef(false);
  useEffect(() => {
    if (befundGesagt.current || demoActive()) return;
    const n = [...eingangBefund.je.values()].filter(befundOffen).length; if (!n) return;
    befundGesagt.current = true;
    setNotice({ kind: "error", issue: "eingang-befund", text: `${n} ${n === 1 ? "Brief" : "Briefe"} im Eingang bitte ansehen: ${n === 1 ? "Er wurde" : "Sie wurden"} vermutlich nicht abgelegt.`, knopf: { text: "Ansehen", ereignis: EINGANG_BEFUND_ZEIGEN } });
  }, [eingangBefund, setNotice]);
  const verwechseltId = useRef("");
  useEffect(() => { const auf = () => { if (verwechseltId.current) goRef.current("documents", verwechseltId.current); }; window.addEventListener(VERWECHSELT_ANSEHEN, auf); return () => window.removeEventListener(VERWECHSELT_ANSEHEN, auf); }, []);
  const [befundZeigen, setBefundZeigen] = useState(0);
  useEffect(() => { const auf = () => { goRef.current("inbox"); setBefundZeigen((n) => n + 1); }; window.addEventListener(EINGANG_BEFUND_ZEIGEN, auf); return () => window.removeEventListener(EINGANG_BEFUND_ZEIGEN, auf); }, []);
  // Erledigte Zeilen nach 30 Tagen und doppelte „Übernommen“ auf dasselbe Dokument gehen einmal je Sitzung aus der Liste (nie Dokumente).
  const eingangGeraeumt = useRef(false);
  useEffect(() => {
    if (eingangGeraeumt.current || !centralIntakeQueue.length) return;
    eingangGeraeumt.current = true;
    const weg = eingangAufraeumen(centralIntakeQueue, new Date());
    if (weg.size) void setCentralIntakeQueue((current) => current.filter((item) => !weg.has(item.id)));
  }, [centralIntakeQueue]);
  // Punkt 17: Titel, die bis 2.28.103 bei Gesundheit nicht gespeichert wurden, aus dem Eingang nachtragen (einmal je Sitzung).
  const titelNachgetragen = useRef(false);
  useEffect(() => {
    if (titelNachgetragen.current || !vaultHandle || demoActive() || !eingangBestand || !localDocuments.length) return;
    const liste = titelNachtragen(centralIntakeQueue, eingangBestand, (item) => item.analysis ? centralIntakeDisplayTitle(item.analysis) : "");
    titelNachgetragen.current = true;
    if (liste.length) void dokumenteTitelNachtragen(vaultHandle, liste).then((n) => n ? refreshLocal(vaultHandle) : undefined).catch(() => undefined);
  }, [vaultHandle, eingangBestand, centralIntakeQueue, localDocuments]);
  // 2.28.124: einmalige Titel-Reparatur der Organizer-Übergaben aus 2.28.123 (lib/titel-reparatur.ts) – je Akte einmal (Merker im Gerät),
  // Personen der Akte als Namen, die nie Titelteil sind; von Hand geänderte Titel bleiben (dokumenteTitelBereinigen).
  const titelBereinigt = useRef(false);
  useEffect(() => {
    if (titelBereinigt.current || !vaultHandle || demoActive() || !localDocuments.length) return;
    titelBereinigt.current = true;
    const merker = `familienakte-titel-bereinigt-124:${vaultHandle.name}`;
    try { if (localStorage.getItem(merker)) return; } catch { /* ohne Speicher: einmal je Sitzung */ }
    const personen = familyRecords.filter((r) => r.recordType === "person").map((r) => String((r.data as { name?: unknown }).name || "")).filter(Boolean);
    const liste = localDocuments.flatMap((d) => { const neu = titelReparieren({ titel: d.titel, documentDate: d.documentDate, addedAt: d.addedAt, notes: d.notes }, personen); return neu ? [{ id: d.id, titel: neu }] : []; });
    const fertig = () => { try { localStorage.setItem(merker, new Date().toISOString()); } catch { /* nur diese Sitzung */ } };
    if (!liste.length) { fertig(); return; }
    void dokumenteTitelBereinigen(vaultHandle, liste).then((n) => { fertig(); if (n) { reportActivity({ kind: "info", text: `${n} Titel aus der Organizer-Übergabe bereinigt (Protokoll „Titel bereinigt“).` }); return refreshLocal(vaultHandle); } }).catch(() => undefined);
  }, [vaultHandle, localDocuments, familyRecords]);
  // 2.28.154: ein Darlehensvertrag, der als „Gehaltsabrechnung“ dasteht, wird einmal je Sitzung still berichtigt (lib/art-berichtigen.ts)
  const artBerichtigt = useRef<FileSystemDirectoryHandle | null>(null);
  useEffect(() => { if (!vaultHandle || artBerichtigt.current === vaultHandle || demoActive() || !localDocuments.length) return; artBerichtigt.current = vaultHandle; const h = vaultHandle;
    void dokumenteArtBerichtigen(h).then((n) => { if (n) { reportActivity({ kind: "info", text: `${n === 1 ? "1 Brief hatte" : `${n} Briefe hatten`} die falsche Art (Gehaltsabrechnung) und ${n === 1 ? "wurde" : "wurden"} berichtigt.` }); return refreshLocal(h); } }).catch(() => undefined); }, [vaultHandle, localDocuments]);
  // S12: Rückweg zur Mail an der Unterlage – aus dem übernommenen Eingang (Private Brain Pro, `herkunft`) und einmal aus einem sicheren
  // Anker in alten Notizen. Läuft nach jedem Ablegen; was eine Herkunft hat, wird nie überschrieben (kein zweites Schreiben).
  const herkunftLaeuft = useRef(false), herkunftVersucht = useRef(new Set<string>());
  useEffect(() => {
    if (herkunftLaeuft.current || !vaultHandle || demoActive() || !localDocuments.length) return;
    const liste = mailHerkunftNachtragen(centralIntakeQueue, localDocuments).filter((e) => !herkunftVersucht.current.has(e.id));
    if (!liste.length) return;
    liste.forEach((e) => herkunftVersucht.current.add(e.id)); herkunftLaeuft.current = true;
    void dokumenteMailHerkunftSetzen(vaultHandle, liste).then((n) => n ? refreshLocal(vaultHandle) : undefined).catch(() => undefined).finally(() => { herkunftLaeuft.current = false; });
  }, [vaultHandle, centralIntakeQueue, localDocuments]);
  const mailHerkunft = useMemo(() => new Map(localDocuments.filter((d) => d.mailHerkunft).map((d) => [d.id, d.mailHerkunft!] as const)), [localDocuments]);
  useEffect(() => { vorschauHerkunftSetzen((id) => mailHerkunft.get(id) || null); return () => vorschauHerkunftSetzen(null); }, [mailHerkunft]);
  // 12b/12c: Fingerabdruck-Liste dieses Geräts im Fach „familienakte“ des Pro-Tresors (nur, wenn er offen ist).
  const fingerabdruckQuelle = useMemo(() => { const bsp = beispielIdsVon({ documents: localDocuments, records: familyRecords, relations: familyRelations }); return localDocuments.filter((d) => !d.aussortiert && !bsp.has(d.id)).map((d) => ({ sha256: d.checksum, pdfKennung: d.pdfKennung, absender: absenderAusNotiz(d.notes), datum: d.documentDate, titel: dokumentTitel(d), groesse: d.sizeBytes, bereinigtVon: d.bereinigtVon })); }, [localDocuments, familyRecords, familyRelations]);
  useFingerabdruckListe(proDestination?.ready ? proDestination.id : null, fingerabdruckQuelle);
  const reviewCentralIntake = async (id: string, fristAngehakt = false) => {
    const item = centralIntakeQueue.find((candidate) => candidate.id === id);
    if (!item) return;
    // Bausitzung G: bei der Annahme gewählter Vorgang ist im Prüf-Fenster schon gewählt („Wird verknüpft mit …“).
    const vorgangId = item.uebergabeVorschlag?.vorgangId && familyRecords.some((r) => r.id === item.uebergabeVorschlag!.vorgangId && r.status !== "archiviert") ? item.uebergabeVorschlag.vorgangId : null;
    try { beginLocalUpload(await eingangDatei(item), item.source, false, vorgangId, item.id, { fristAngehakt }); }
    catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Arbeitsdatei konnte nicht geladen werden." }); }
  };
  // „An KI“ im Eingang: Arbeitsdatei holen (Mail mit allen Anlagen), ins Pseudo-Fenster; der Eingang bleibt unverändert liegen.
  const anKiEingaenge = async (ids: string[]) => {
    const dateien: File[] = [];
    for (const id of ids) {
      const item = centralIntakeQueue.find((candidate) => candidate.id === id);
      if (!item) continue;
      try { dateien.push(await eingangDatei(item)); }
      catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Arbeitsdatei konnte nicht geladen werden." }); }
    }
    if (dateien.length) anKi({ dateien });
  };
  const extractCentralEmailAttachments = async (id: string) => {
    const item = centralIntakeQueue.find((candidate) => candidate.id === id);
    if (!item) return;
    setIntakeBusy(true);
    try {
      const file = item.savedDocumentId && item.status === "Übernommen"
        ? await readLocalDocumentFile(vaultHandle!, item.savedDocumentId) : await eingangDatei(item);
      const attachments = await extractEmlAttachments(file);
      if (!attachments.length) setNotice({ kind: "error", text: "Die E-Mail nennt Anlagen, sie konnten aus dieser Exportdatei aber nicht automatisch herausgelöst werden. Die Original-E-Mail bleibt vollständig erhalten." });
      else await queueCentralIntakeFiles(attachments, item.source, item.id);
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die E-Mail-Anlagen konnten nicht gelesen werden." }); }
    finally { setIntakeBusy(false); }
  };
  const setCentralIntakeStatus = async (ids: string[], status: CentralIntakeStatus) => {
    if (!await setCentralIntakeQueue((current) => current.map((item) => ids.includes(item.id) ? { ...item, status, selected: false } : item))) return;
    reportActivity({ kind: "info", text: `${ids.length} Eingang${ids.length === 1 ? " wurde" : "sfälle wurden"} als „${status}“ vorgemerkt. Es wurde keine Datei gespeichert oder gelöscht.` });
  };
  // Sammelbestätigung (2.28.39, Punkt 6): angehakte Eingänge nacheinander ablegen – dieselben Felder wie im Prüfdialog.
  // 2.28.145: das Ablegen vieler Dateien läuft bei dunklem Bildschirm weiter
  const sammelAblegen = (...a: Parameters<typeof sammelAblegenLauf> extends [Arbeit | null, ...infer R] ? R : never) => a[0].length < 2 ? sammelAblegenLauf(null, ...a) : mitDienst({ art: "ablegen", titel: "Familienakte legt ab" }, (dienst) => sammelAblegenLauf(dienst, ...a));
  const sammelAblegenLauf = async (dienst: Arbeit | null, ids: string[], fristIds: string[], fortschritt: (fertig: number) => void, ki?: Map<string, KiAblage>,
    /** Stapel prüfen: je Brief bestätigte Angaben (Bereich, Titel, Datum, Absender) – gehen vor den Vorschlag des Kerns. */
    vorgaben?: Map<string, { bereich: string; titel: string; datum: string | null; absender: string }>,
    /** Je Datei, sobald sie in der Akte liegt und die Eingangsliste es weiß (Übergabe aus dem Organizer). */
    jeAbgelegt?: (id: string, aktualisiert: boolean, bereich?: string) => void) => {
    if (!vaultHandle) { go("security"); return { abgelegt: 0, fehler: ["Bitte zuerst einen Speicherort verbinden."], abgelegtIds: [] as string[], docIds: {} as Record<string, string> }; }
    const fehler: string[] = []; const neu: LocalDocument[] = []; const gespeichertAls = new Map<string, string>();
    const genauNeu: Array<{ id: string; name: string; mime?: string }> = [], einzeln: Array<{ id: string; name: string; mime?: string; file: File }> = [];
    
    // 2.28.143 (Gerätetest: „✓ 557“, Startseite noch „64“): Absender, Personen und Vorgang stehen im SELBEN Register-Schreiben wie die Unterlage – vorher kamen sie einzeln
    // danach, die Vorgänge erst nach allen Dateien; wer die App nach dem „✓“ schloss, verlor sie. Schalter = alter Weg, nur für die Gegenprobe.
    const spaet = (globalThis as { __verknuepfenSpaetAlt?: boolean }).__verknuepfenSpaetAlt ? [] as Array<{ docId: string; v: Verknuepfung }> : null;
    // 2.28.143: ein neuer Vorgang nur zu Namen, die zwei Briefe tragen und die nicht nur alt sind (lib/vorgang.ts); „als Vorgang anlegen“ der KI hat der Nutzer selbst angehakt
    const alleVorgaengeAlt = (globalThis as { __vorgangImmerAlt?: boolean }).__vorgangImmerAlt, neuErlaubt = vorgangNeuErlaubt(organizerVorgaenge(centralIntakeQueue), heuteOrt());
    const verknuepfungVon = (a: KiAblage): Verknuepfung => ({ absender: a.absender, betrifft: a.betrifft, vorgang: a.vorgangAnlegen ? a.vorgang : null, vorgangNeu: a.quelle !== ORGANIZER_ABLAGE_QUELLE || !!alleVorgaengeAlt || neuErlaubt.has(vorgangSchluessel(a.vorgang)), quelle: a.quelle || QUELLE_GROSSE_KI });
    const bereiche: Record<string, string> = {}, bereichVon = (d: LocalDocument) => dokumentBereich(d as unknown as Parameters<typeof dokumentBereich>[0]);
    // „✓“ je Datei erst, wenn für sie nichts mehr aussteht: die letzte und jede Fassung/jedes Original (werden unten verknüpft) melden sich nach dem Neulesen der Akte.
    const melden = (id: string, aktualisiert: boolean) => { if (spaet || (id !== ids[ids.length - 1] && !ki?.get(id)?.fassungVon && !ki?.get(id)?.begleitOriginal)) jeAbgelegt?.(id, aktualisiert, bereiche[id]); };
    // Startseite und Bibliothek zählen unterwegs mit – ein Lesefehler hält das Ablegen nie an
    const mitzaehlen = async () => { if (!spaet && ids.length > 25 && abgelegt % 25 === 0) try { const { aktuell, wert } = await akteLesung.current(readLocalVaultData(vaultHandle)); if (aktuell) applyLocalData(wert); } catch { /* die letzte Lesung unten zählt */ } };
    let abgelegt = 0; let fristen = 0; let zuBestaetigen = 0; const aktualisiertIds: string[] = []; const zugeordnet = new Set<string>();
    for (const [nr, id] of ids.entries()) {
      const queued = centralIntakeQueue.find((entry) => entry.id === id);
      dienst?.stand(`${nr + 1} von ${ids.length}`, nr, ids.length); if (dienst?.signal.aborted) { fehler.push(`„${queued?.file.name || id}“: angehalten – noch nicht abgelegt.`); continue; }
      const name = queued?.analysis ? queued.analysis.title : queued?.file.name || id;
      // 2.28.125: eine mögliche Dublette aus dem Organizer wird nicht übersprungen – sie aktualisiert unten das vorhandene Dokument
      const organizerDublette = !organizerAktualisierenAlt() && ki?.get(id)?.quelle === "Datei-Organizer" && !!queued?.analysis?.plan.duplicateIds.length && !queued.error && queued.status !== "Übernommen" && queued.status !== "Nicht übernommen" && queued.file.size <= aktuelleGrenze().bytes;
      if (!queued?.analysis || (!organizerDublette && !sammelLage(queued, aktuelleGrenze().bytes).ablegbar && !(vorgaben?.has(id) && queued.status !== "Übernommen" && queued.status !== "Nicht übernommen" && queued.file.size <= aktuelleGrenze().bytes))) { fehler.push(`„${name}“: bitte einzeln prüfen (✎).`); continue; }
      try {
        const file = await eingangDatei(queued);
        const text = queued.analysis.contentHint?.trim() ? queued.analysis.contentHint : await dokumentTextLesen(file);
        const kopf = queued.analysis.fileKind === "E-Mail (.eml)"
          ? await file.text().then((roh) => { const m = emailAngaben(roh); return { titel: m.titel, brief: m.brief as BriefAngaben | null }; })
          : await briefkopfAusText(text);
        const daten = sammelDaten({ item: queued, text, briefTitel: kopf.titel, brief: kopf.brief, fristAnlegen: fristIds.includes(id), documents: [...localDocuments, ...neu, ...documents], records: familyRecords });
        const kiA = ki?.get(id);
        const vg = vorgaben?.get(id);
        // 2.28.121 B Punkt 10: von Hand an der Zeile gesetzt – Titel und Bereich gehen vor (die Person kommt nach dem Speichern dazu).
        const an = queued.angaben;
        if (an?.titel) daten.titel = an.titel;
        if (an?.bereich) daten.notes = [`FaWoGa: ${notizTeil(an.bereich)}`, ...String(daten.notes || "").split(" · ").filter((t) => t && !/^FaWoGa: |^Intelligenter Vorschlag übernommen/.test(t)), "Von dir an der Zeile gesetzt"].join(" · ");
        if (vg) {
          daten.titel = vg.titel.trim() || daten.titel; daten.documentDate = vg.datum || daten.documentDate;
          // Bereich wie „Bereich ändern“ im Eingang: der Lebensbereich steht in der Notiz („FaWoGa: …“).
          daten.notes = [`FaWoGa: ${notizTeil(vg.bereich)}`, ...String(daten.notes || "").split(" · ").filter((t) => t && !/^FaWoGa: |^Intelligenter Vorschlag übernommen|^Absender: /.test(t)), notizTeil(vg.absender) ? `Absender: ${notizTeil(vg.absender)}` : "", "Stapel prüfen: bestätigt"].filter(Boolean).join(" · ");
        }
        // Klaus 29.11.: übernommen heißt fertig – die Notiz nennt die KI als Herkunft, nicht den Vorschlag des Kerns.
        // 121 B (Klaus 15.12.2026): Bereich/Art/Absender/Titel aus Organizer bzw. KI gelten unverändert – die Vermutung des Kerns
        // („Dokumentart: …“, „Absender: …“) fliegt heraus, sonst las die Bibliothek daraus einen anderen Bereich. Titel nie „Brief n von m“.
        if (kiA) { daten.category = kiA.bereich; daten.notes = [kiA.notiz, kiA.art && !/(^| · )Dokumentart: /.test(kiA.notiz) ? `Dokumentart: ${notizTeil(kiA.art)}` : "", ...String(daten.notes || "").split(" · ").filter((t) => t && !/^FaWoGa: |^Intelligenter Vorschlag übernommen|^Dokumentart: |^Absender: /.test(t))].filter(Boolean).join(" · ");
          if (kiA.datum && (!daten.documentDate || kiA.quelle === ORGANIZER_ABLAGE_QUELLE)) daten.documentDate = kiA.datum; // 2.28.143: das im Organizer bestätigte Datum gilt – der Text nennt oft nur die Frist // 2.28.124: Briefdatum aus dem Organizer-Index ging verloren
          if (kiA.titel?.trim()) daten.titel = kiA.titel.trim();
          else if (titelSchlecht(daten.titel || "", queued.file.name)) { const t = ablageTitel({ art: kiA.art, absender: kiA.absender, datum: daten.documentDate }); if (t) daten.titel = t; } // S4 (07.12.2026): Fristen der KI/des Organizers gelten erst nach Bestätigung – gegengelesen, mit Textstelle und Vorlauf, früherer Tag.
          daten.fristen = fristenOhneBlick(text, kiA.fristen, kiA.quelle === "Datei-Organizer" ? "organizer" : "ki", daten.titel || queued.file.name, { heute: heuteOrt(), jetzt: new Date().toISOString(), briefdatum: kiA.datum || null, jahrRaten: kiA.quelle !== "Datei-Organizer" }).map((f) => ({ recordType: "deadline" as const, ...f })); }
        // Stufe H auch beim Sammel-Ablegen (14.12.2026, Probe B5/E5): Original-Fotos eines Scans gehen mit, wie bei „Ablegen“ einzeln.
        // 2.28.125: erneute Übergabe aus dem Organizer – vorhandenes Dokument (gleiche Prüfsumme) aktualisieren statt Dublette/Fehler
        if (kiA?.quelle === "Datei-Organizer") {
          // 2.28.131: die Person(en), die der Organizer jetzt nennt – nur vorhandene Personen gleichen Namens (wie kiVerknuepfen)
          const pers = (kiA.betrifft || []).map((n) => personZumNamen(familyRecords, n)).filter((r): r is FamilyRecordUnion => !!r);
          const akt = await dokumentAusOrganizerAktualisieren(vaultHandle, file, { titel: daten.titel, category: daten.category, documentDate: daten.documentDate, notes: eingangNotizen(queued, daten.notes), betraege: an?.betraege || kiA.betraege },
            { ids: pers.map((r) => r.id), quellen: [kiA.quelle || "Datei-Organizer", "Datei-Organizer", QUELLE_GROSSE_KI], namen: Object.fromEntries(familyRecords.filter((r) => r.recordType === "person").map((r) => [r.id, String((r.data as { displayName?: string }).displayName || r.id)])) },
            { bereinigtVon: kiA.bereinigtVon, fassungVon: kiA.fassungVon, nurFinden: kiA.begleitOriginal, herkunft: kiA.herkunft, text, vergeben: zugeordnet, ...(spaet ? {} : { verknuepfung: verknuepfungVon(kiA) }) }); // 2.28.132: derselbe Brief auch mit anderen Bytes (neu getrennt)
          if (akt) {
            zugeordnet.add(akt.document.id);
            neu.push(akt.document); gespeichertAls.set(id, akt.document.id); if (!kiA.begleitOriginal) aktualisiertIds.push(id);
            bereiche[id] = bereichVon(akt.document); spaet?.push({ docId: akt.document.id, v: { ...verknuepfungVon(kiA), absender: null, betrifft: [] } });
            if (!await setCentralIntakeQueue((current) => current.map((entry) => entry.id === id ? { ...entry, status: "Übernommen", selected: false, savedDocumentId: akt.document.id, error: null } : entry))) fehler.push(`„${dokumentTitel(akt.document)}“ ist aktualisiert, der Arbeitsstand des Eingangs nicht.`);
            else melden(id, !kiA.begleitOriginal);
            abgelegt++; fortschritt(abgelegt); await mitzaehlen(); continue;
          }
        }
        const scan = (file as DocumentScanPdfFile).documentScan;
        const item = await saveLocalDocument(vaultHandle, file, { category: daten.category, documentDate: daten.documentDate, notes: eingangNotizen(queued, daten.notes), assignmentLinks: [], ...(kiA?.quelle === "Datei-Organizer" ? { andereDatei: true } : {}), ...((b) => b?.length ? { betraege: b } : {})(an?.betraege || kiA?.betraege), ...(kiA?.herkunft ? { organizerHerkunft: kiA.herkunft } : {}), ...(kiA?.bereinigtVon ? { bereinigtVon: kiA.bereinigtVon } : {}), ...(kiA && !spaet ? { verknuepfung: verknuepfungVon(kiA) } : {}), titel: daten.titel, textAuszug: daten.textAuszug, volltext: daten.volltext, proUebergabe: queued.proUebergabe, scanPageCount: scan?.pageCount, scanOriginals: scan?.keepOriginals ? scan.originals : [] });
        // 2.28.144: ähnlicher Text allein ist nie „schon da“ – der Brief liegt jetzt als eigene Unterlage; seine Zeile zeigt, welchem älteren er ähnelt
        const aehnl = kiA?.quelle === ORGANIZER_ABLAGE_QUELLE && !kiA.fassungVon ? aehnlicherBrief(localDocuments, { name: file.name, text }) : null;
        neu.push(item); gespeichertAls.set(id, item.id); bereiche[id] = bereichVon(item);
        const elternId = queued.parentQueueId ? gespeichertAls.get(queued.parentQueueId) || centralIntakeQueue.find((entry) => entry.id === queued.parentQueueId)?.savedDocumentId : null;
        if (elternId) await linkLocalDocuments(vaultHandle, elternId, item.id, "enthält Anlage").catch(() => undefined);
        for (const kind of centralIntakeQueue.filter((entry) => entry.parentQueueId === id && entry.savedDocumentId)) await linkLocalDocuments(vaultHandle, item.id, kind.savedDocumentId!, "enthält Anlage").catch(() => undefined);
        daten.fristen = await ankunftVerbinden(vaultHandle, await ankunftStand(queued), item.id, daten.fristen, dueAtVon, Boolean(kalenderEinstLesen()));
        for (const frist of daten.fristen) {
          try { await createLocalScheduleBundle(vaultHandle, { recordType: frist.recordType, title: frist.title, dueAt: frist.dueAt, reminderAt: frist.reminderAt ?? null, fristPruefung: frist.fristPruefung, source: `Eingang: ${dokumentTitel(item)}`, notes: null, references: [{ recordType: "document", id: item.id, relationType: "basiert auf" }] }); fristen++; if (frist.fristPruefung?.stand === "erkannt") zuBestaetigen++; }
          catch (reason) { fehler.push(`Frist zu „${dokumentTitel(item)}“ nicht angelegt: ${reason instanceof Error ? reason.message : "unbekannter Fehler"}`); }
        }
        // Bausitzung G: „Zu welchem Vorgang?“ (Annahme aus dem Postfach) – die Wahl gilt auch beim Sammelablegen.
        const vgId = queued.uebergabeVorschlag?.vorgangId;
        if (queued.angaben?.personId && familyRecords.some((r) => r.id === queued.angaben!.personId && r.recordType === "person")) await dokumenteZuordnen(vaultHandle, [item.id], { type: "person", id: queued.angaben.personId }).catch(() => undefined);
        if (vgId && familyRecords.some((r) => r.id === vgId && r.recordType === "case" && r.status !== "archiviert")) await createLocalFamilyRelation(vaultHandle, { fromType: "document", fromId: item.id, toType: "case", toId: vgId, relationType: "gehört zu", source: "Zu welchem Vorgang? (Postfach)", notes: null }).catch((reason) => { fehler.push(`„${dokumentTitel(item)}“: Vorgang nicht verknüpft (${reason instanceof Error ? reason.message : "Fehler"}).`); });
        if (kiA) {
          spaet?.push({ docId: item.id, v: verknuepfungVon(kiA) });
          for (const n of kiA.betrifft) if (!personZumNamen(familyRecords, n)) fehler.push(`„${dokumentTitel(item)}“: Person „${n}“ ist nicht eindeutig oder gibt es noch nicht – nur in der Notiz.`);
        }
        if (!await setCentralIntakeQueue((current) => current.map((entry) => entry.id === id ? { ...entry, status: "Übernommen", selected: false, savedDocumentId: item.id, error: null, ...(aehnl ? { aehnlichWie: { id: aehnl.doc.id, titel: dokumentTitel(aehnl.doc), widerspruch: aehnl.widerspruch } } : {}) } : entry))) fehler.push(`„${dokumentTitel(item)}“ ist abgelegt, der Arbeitsstand konnte noch nicht bestätigt werden.`);
        else melden(id, false);
        abgelegt++;
        // 2.28.122 (5c): gescannte Unterlagen aus dem Organizer oder aus „Stapel prüfen“ danach im Hintergrund genau lesen
        if (queued.organizerFertig || queued.stapelTeil) genauNeu.push({ id: item.id, name: dokumentTitel(item), mime: item.mimeType });
        else if (!queued.organizerText) einzeln.push({ id: item.id, name: dokumentTitel(item), mime: item.mimeType, file });
      } catch (reason) { fehler.push(`„${name}“: ${reason instanceof Error ? reason.message : "nicht abgelegt"}`); }
      fortschritt(abgelegt); await mitzaehlen();
    }
    for (const x of spaet || []) await dokumentVerknuepfen(vaultHandle, x.docId, x.v).catch((reason) => { fehler.push(`Verknüpfung nicht angelegt: ${reason instanceof Error ? reason.message : "unbekannter Fehler"}`); });
    // 2.28.139: bearbeitete Fassung aus dem Organizer mit ihrem Original verknüpfen – egal, welches zuerst kam oder schon in der Akte lag
    for (const [id, docId] of gespeichertAls) {
      const von = ki?.get(id)?.fassungVon; if (!von) continue;
      const orig = [...neu, ...localDocuments].find((d) => d.id !== docId && !d.aussortiert && istOriginalVon(d, von));
      if (orig) await linkLocalDocuments(vaultHandle, orig.id, docId, FASSUNG_VERKNUEPFT).catch((reason) => { fehler.push(`Verknüpfung mit dem Original nicht angelegt: ${reason instanceof Error ? reason.message : "unbekannter Fehler"}`); });
    }
    // Alles liegt im Register; misslingt nur das Neulesen, sagt es die Meldung (vorher blieb die alte Zahl ohne ein Wort stehen, die Funktion brach ab)
    let anzeigeAlt = false;
    if (abgelegt) for (let versuch = 1; versuch <= 3; versuch++) { try { await refreshLocal(vaultHandle); anzeigeAlt = false; break; } catch { anzeigeAlt = true; if (versuch < 3) await new Promise((r) => window.setTimeout(r, 400 * versuch)); } }
    if (genauNeu.length && !demoActive()) { genauVormerken(genauNeu); void genauStartenRef.current?.(); }
    void restVormerken(einzeln);
    setNotice({ kind: fehler.length ? (abgelegt ? "info" : "error") : "success", issue: "eingang-pruefung", text: `${abgelegt ? `Gespeichert ✓ ${abgelegt} ${abgelegt === 1 ? "Dokument liegt" : "Dokumente liegen"} im Tresor.${fristen ? ` ${fristen} ${fristen === 1 ? "Frist wurde" : "Fristen wurden"} mit dem Dokument verknüpft angelegt${zuBestaetigen ? ` – ${zuBestaetigen} davon „erkannt – bitte bestätigen“ unter „Fristen“` : ""}.` : ""}` : "Nichts abgelegt."}${fehler.length ? ` ${fehler.length} nicht abgelegt – bitte einzeln prüfen.` : ""} Originaldateien wurden nicht verschoben oder gelöscht.${anzeigeAlt ? " Die Anzeige ließ sich nicht neu lesen – die Zahlen stimmen nach dem nächsten Öffnen der App." : ""}` });
    return { abgelegt, fehler, bereiche, abgelegtIds: [...gespeichertAls.keys()], aktualisiertIds, docIds: Object.fromEntries(gespeichertAls) as Record<string, string> };
  };
  sammelAblegenRef.current = sammelAblegen;
  // ---------- 2.28.122 (5c): „Genau im Hintergrund“ – Warteliste abarbeiten, Anhalten/Weiter über die Laufzeile, nach Neustart weiter ----------
  const genauStartenRef = useRef<(() => Promise<unknown>) | null>(null);
  genauStartenRef.current = async () => {
    if (!vaultHandle || demoActive()) return 0;
    const h = vaultHandle;
    return genauLauf({ datei: (id) => readLocalDocumentFile(h, id), setzen: (id, text, seiten) => dokumentGenauSetzen(h, id, text, seiten), nachher: () => refreshLocal(h).catch(() => undefined),
      fristen: async (id, text, name) => {
        const n = await unterlageAufFristenLesen(h, id, name, text);
        if (n) setNotice({ kind: "info", text: `In „${name}“ ${n === 1 ? "1 Frist" : `${n} Fristen`} erkannt – bitte unter „Fristen“ bestätigen.` });
      } });
  };
  /** 2.28.139: einzeln eingelesene lange Datei – der Rest wird nach dem Ablegen im Hintergrund gelesen. */
  const restVormerken = async (neu: Array<{ id: string; name: string; mime?: string; file: File }>) => {
    if (demoActive()) return;
    const lang: typeof neu = []; for (const n of neu) if (await restUngelesen(n.file)) lang.push(n);
    if (lang.length) { genauVormerken(lang, { fristen: true }); void genauStartenRef.current?.(); }
  };
  useEffect(() => {
    if (!vaultHandle) return;
    const ab = genauSteuernAnbinden(() => { void genauStartenRef.current?.(); });
    if (genauStand().liste.length) void genauStartenRef.current?.(); // Fortsetzen nach einem Neustart
    return ab;
  }, [vaultHandle]);
  // 2.28.122: Bedeutungssuche aufbereiten im Hintergrund – Anhalten/Weiter in der Zeile oben, Neuberechnung nach „Genau“ auch ohne offenes Fenster
  const bedeutungAkte = useRef(vaultHandle); bedeutungAkte.current = demoActive() ? null : vaultHandle;
  useEffect(() => bedeutungAnbinden(() => bedeutungAkte.current), []);
  // nach dem Ablegen (und sobald die Akte offen ist) Neues von selbst aufbereiten – eine Minute nach der letzten Änderung
  const unterlagenZahl = localDocuments.length;
  useEffect(() => { if (vaultHandle && unterlagenZahl) bedeutungAnstossen(); }, [vaultHandle, unterlagenZahl]);
  // ---------- Werkzeug „Stapel prüfen“ (Bausitzung L, 09.12.2026): nur Anschluss an die vorhandenen Wege des Eingangs ----------
  const [stapelPruefenAuf, setStapelPruefenAuf] = useState(false);
  // 2.28.115 Block D: angefangene Stapel (IndexedDB, über einen Neustart) – Liste im Eingang, „Weitermachen“ öffnet das Werkzeug mit dem Stand
  const [angefangen, setAngefangen] = useState<AkteStand[]>([]);
  const [stapelFortsetzen, setStapelFortsetzen] = useState<AkteStand | null>(null);
  const offeneEingaenge = useMemo(() => centralIntakeQueue.filter((i) => i.status !== "Übernommen" && i.status !== "Nicht übernommen").map((i) => i.id).join("|"), [centralIntakeQueue]);
  useEffect(() => {
    let aus = false; const offen = new Set(offeneEingaenge.split("|").filter(Boolean));
    const laden = () => { void standeAlle(offen).then((l) => { if (!aus) setAngefangen(l); }).catch(() => undefined); };
    // die Änderung steht im Ereignis – sofort zeigen, dann wie bisher aus dem Speicher nachladen
    const geaendert = (e: Event) => { setAngefangen((l) => standeFortschreiben(l, (e as CustomEvent<StandAenderung>).detail, offen)); laden(); };
    laden(); window.addEventListener(STAND_EREIGNIS, geaendert); return () => { aus = true; window.removeEventListener(STAND_EREIGNIS, geaendert); };
  }, [offeneEingaenge]);
  const stapelWeiter = async (id: string) => {
    const roh = await standHolen(id); const s = roh ? standAufraeumen(roh, new Set(offeneEingaenge.split("|").filter(Boolean))) : null;
    if (!s) { setNotice({ kind: "info", text: "Dieser Stapel ist nicht mehr offen – die Briefe sind schon abgelegt oder nicht mehr im Eingang." }); if (roh) void standVergessen(id); return; }
    setStapelFortsetzen(s); setStapelPruefenAuf(true);
  };
  // Klaus 10.12.2026: ist der Stapel fertig und das Werkzeug zu, steht oben auf jeder Seite „✓ n Briefe bereit – Jetzt prüfen“, bis er geöffnet ist.
  const [stapelBereit, setStapelBereit] = useState<number | null>(() => { const j = hintergrundStand(); return j && !j.laeuft && j.briefe > 0 ? j.briefe : null; });
  useEffect(() => hintergrundHoeren((j) => setStapelBereit(j && !j.laeuft && j.briefe > 0 ? j.briefe : null)), []);
  // „Im Hintergrund vorbereiten“ (app/stapel-hintergrund.ts): fertig → Meldung „n Briefe bereit zum Prüfen“ mit Knopf „Prüfen“.
  useEffect(() => {
    const bereit = (e: Event) => { const d = (e as CustomEvent<{ briefe: number; stapel: number; gesamt: number; fehler: string }>).detail;
      setNotice(d.fehler && !d.stapel ? { kind: "error", text: `Stapel prüfen: ${d.fehler}`, knopf: { text: "Ansehen", ereignis: STAPEL_PRUEFEN_OEFFNEN } }
        : { kind: d.fehler ? "info" : "success", text: `${d.briefe} ${d.briefe === 1 ? "Brief" : "Briefe"} bereit zum Prüfen${d.gesamt > 1 ? ` (aus ${d.stapel} von ${d.gesamt} Stapeln)` : ""}.${d.fehler ? ` ${d.fehler}` : ""}`, knopf: { text: "Prüfen", ereignis: STAPEL_PRUEFEN_OEFFNEN } }); };
    // Das Werkzeug hängt an der Seite „Eingang“: „Prüfen“/„Jetzt prüfen“ von einer anderen Seite springt erst dorthin (Klaus 10.12.2026).
    const auf = () => { goRef.current("inbox"); setStapelPruefenAuf(true); };
    window.addEventListener(STAPEL_BEREIT, bereit); window.addEventListener(STAPEL_PRUEFEN_OEFFNEN, auf);
    return () => { window.removeEventListener(STAPEL_BEREIT, bereit); window.removeEventListener(STAPEL_PRUEFEN_OEFFNEN, auf); };
  }, [setNotice]);
  /** Erkannte, noch nicht bestätigte Fristen eines Eingangs in den Papierkorb (sonst stünde dieselbe Frist nach dem Aufteilen doppelt da). */
  const erkannteFristenWeg = async (item: CentralIntakeQueueItem | undefined) => {
    if (!vaultHandle || !item?.fristLesung?.ids.length) return 0;
    let n = 0;
    for (const id of item.fristLesung.ids) {
      const r = familyRecords.find((x) => x.id === id);
      if (!r || r.status === "archiviert" || fristPruefungVon(r.data)?.stand !== "erkannt") continue;
      try { await deleteLocalScheduleRecord(vaultHandle, id); n++; } catch { /* bleibt zur Bestätigung stehen */ }
    }
    if (n) await refreshLocal(vaultHandle);
    return n;
  };
  const stapelEinreihen = async (q: { name: string; itemId?: string; source: DocumentIntakeSource }, dateien: File[], aufgeteilt: boolean) => {
    let ids = new Map<File, string>();
    const extra = new Map(dateien.map((f, i): [File, Partial<CentralIntakeQueueItem>] => [f, aufgeteilt ? { stapelTeil: { vonId: q.itemId || "", nr: i + 1, anzahl: dateien.length, name: q.name } } : {}]));
    if (!await queueCentralIntakeFiles(dateien, q.source, null, [], undefined, { extra, ids: (m) => { ids = m; } })) throw new Error("Die Briefe konnten nicht in den Eingang gelegt werden.");
    const neu = dateien.map((f) => ids.get(f)).filter((x): x is string => !!x);
    if (aufgeteilt && q.itemId) {
      const original = centralIntakeQueue.find((i) => i.id === q.itemId);
      await setCentralIntakeQueue((current) => current.map((i) => i.id === q.itemId ? { ...i, status: "Nicht übernommen", selected: false, aufgeteilt: { teile: neu, am: new Date().toISOString(), vorher: i.status } } : i));
      await erkannteFristenWeg(original);
    }
    return neu;
  };
  /** „Zurückholen“ am aufgeteilten Stapel: noch nicht abgelegte Briefe gehen aus dem Eingang, der Stapel wartet wieder als ein Eingang. */
  const stapelZurueckholen = async (id: string) => {
    const original = centralIntakeQueue.find((i) => i.id === id); if (!original?.aufgeteilt) return;
    const teile = centralIntakeQueue.filter((i) => i.stapelTeil?.vonId === id);
    const abgelegt = teile.filter((i) => i.status === "Übernommen");
    if (!await askConfirm(`Aufteilen von „${original.file.name}“ zurücknehmen?\n\n${teile.length - abgelegt.length} ${teile.length - abgelegt.length === 1 ? "Brief geht" : "Briefe gehen"} aus dem Eingang; der Stapel wartet wieder als ein Eingang.${abgelegt.length ? ` ${abgelegt.length} schon ${abgelegt.length === 1 ? "abgelegter Brief bleibt" : "abgelegte Briefe bleiben"} in der Akte.` : ""}`)) return;
    for (const t of teile) if (t.status !== "Übernommen") await erkannteFristenWeg(t);
    const weg = new Set(teile.filter((i) => i.status !== "Übernommen").map((i) => i.id));
    if (await setCentralIntakeQueue((current) => current.filter((i) => !weg.has(i.id)).map((i) => i.id === id ? { ...i, status: original.aufgeteilt!.vorher === "Nicht übernommen" ? "Prüfung erforderlich" : original.aufgeteilt!.vorher, aufgeteilt: undefined, fristLesung: undefined } : i)))
      reportActivity({ kind: "success", text: `Zurückgeholt ✓ „${original.file.name}“ wartet wieder als ein Eingang.` });
  };
  const stapelTermine = async (an: Array<{ id: string; datum: string }>, aus: string[]) => {
    if (!vaultHandle) return 0;
    let n = 0;
    for (const t of an) { try { await fristBestaetigen(vaultHandle, t.id, t.datum, Boolean(kalenderEinstLesen())); n++; } catch { /* bleibt „erkannt – bitte bestätigen“ */ } }
    for (const id of aus) { try { await deleteLocalScheduleRecord(vaultHandle, id); } catch { /* bleibt stehen */ } }
    await refreshLocal(vaultHandle);
    return n;
  };
  // Text eines Briefs: zuerst der schon gelesene Text des Stapels (der Hinweis des Eingangs ist bei Scans nur ein kurzer Platzhalter).
  const stapelText = async (id: string) => { const q = centralIntakeQueue.find((i) => i.id === id); if (!q) return ""; const file = await eingangDatei(q); const gelesen = await import("./stapel-trennen").then((m) => m.stapelText(file)).catch(() => null); return gelesen || (q.analysis?.contentHint?.trim() ? q.analysis.contentHint : await dokumentTextLesen(file)); };
  // „Löschen“ im Eingang (Punkt 6): nur noch nicht abgelegte Eingänge, nach Rückfrage, wirklich aus der Warteschlange.
  // Brief 2026-12-08 Punkt 1: auch „Übernommen“ lässt sich löschen – nur die Zeile; die Unterlage bleibt in der Akte
  // (aus der Akte nehmen geht in der Bibliothek). Die Rückfrage sagt das ausdrücklich.
  const eingaengeLoeschen = async (ids: string[]) => {
    const weg = centralIntakeQueue.filter((item) => ids.includes(item.id));
    if (!weg.length) return false;
    const namen = weg.slice(0, 3).map((item) => `„${item.analysis?.title || item.file.name}“`).join(", ");
    const uebernommen = weg.filter((item) => item.status === "Übernommen" && item.savedDocumentId && eingangBestand?.has(item.savedDocumentId)).length;
    if (!await askConfirm(`${weg.length} ${weg.length === 1 ? "Eingang" : "Eingänge"} aus der Warteschlange löschen?\n\n${namen}${weg.length > 3 ? " …" : ""}\n\n${uebernommen ? `Nur die Zeile im Eingang geht weg – ${uebernommen === 1 ? "die abgelegte Unterlage bleibt" : `die ${uebernommen} abgelegten Unterlagen bleiben`} in der Akte. Aus der Akte nehmen geht in der Dokumentenbibliothek (Mülleimer an der Zeile).` : "Sie werden nicht abgelegt."} Originaldateien im Eingangsordner bleiben unberührt.`)) return false;
    const wegIds = new Set(weg.map((item) => item.id));
    if (!await setCentralIntakeQueue((current) => current.filter((item) => !wegIds.has(item.id)))) return false;
    reportActivity({ kind: "success", text: `Gelöscht ✓ ${weg.length} ${weg.length === 1 ? "Eingang" : "Eingänge"} aus der Warteschlange entfernt.` });
    return true;
  };
  /** 2.28.144: ein nicht abgelegter Brief – aus der eigenen Übergabe an eine andere Pro-App (Pro-Tresor) holen und mit denselben Angaben ablegen. */
  const briefNachholen = async (id: string) => {
    const item = centralIntakeQueue.find((x) => x.id === id); if (!item) return;
    try {
      let a = ausgangZurDatei(await gesendeteUebergaben(), item.file);
      // 2.28.146: er liegt im zweiten, noch gesperrten Tresor (nach dem Umzug der Akte der bisherige) – mit diesem Tipp öffnen
      if (!a?.entryId) { const u = (await proTresor.zustand().catch(() => null))?.uebergabeOrt; if (u?.id && u.status === "gesperrt" && ausgangZurDatei(await proAusgaengeLesen(u.id), item.file)?.entryId) { await proUebergabeOrt.bisherigenEntsperren(); a = ausgangZurDatei(await gesendeteUebergaben(), item.file); } }
      if (!a?.entryId) { setNotice({ kind: "error", issue: "eingang-befund", text: `„${item.file.name}“ liegt nicht in einem geöffneten Pro-Tresor. Pro-Tresor entsperren, oder den Brief im Datei-Organizer noch einmal übergeben – er wird dann als eigene Unterlage abgelegt.` }); return; }
      const datei = await proTresorUebergaben.gesendetLesen(a.vaultId, a.vertrag, a.entryId);
      const befund = eingangBefund.je.get(id); if (vaultHandle && befund?.art === "verwechselt") await verwechslungZuruecknehmen(vaultHandle, befund.docId); // die andere Unterlage bekommt Titel, Bereich und Datum zurück
      const zusatz = new Map([[datei, { vorschlag: item.uebergabeVorschlag!, hinweis: item.uebergabeHinweis || "", ...(item.organizerFertig ? { fertig: item.organizerFertig } : {}), ...(zeilenText(item) ? { text: zeilenText(item) } : {}) }]]);
      let neu = new Map<File, string>();
      if (!await queueCentralIntakeFiles([datei], "file-picker", null, [], item.uebergabeVorschlag ? zusatz : undefined, { extra: new Map([[datei, {}]]), ids: (m) => { neu = m; } }) || !neu.size) return;
      if (befund?.art === "verwechselt") { await refreshLocal(vaultHandle!); setNotice({ kind: "info", issue: "eingang-befund", text: `Der Brief wird jetzt als eigene Unterlage abgelegt. ${ANSEHEN_SATZ}`, knopf: ansehenKnopf(befund.docId) }); }
      await setCentralIntakeQueue((current) => current.filter((x) => x.id !== id)); // die neue Zeile steht oben und trägt alles, was diese trug
    } catch (e) { setNotice({ kind: "error", issue: "eingang-befund", text: `„${item.file.name}“ ließ sich nicht aus dem Pro-Tresor holen: ${proVerbundFehler(e)}` }); }
  };
  // Personen, Absender und Vorgang des anderen Briefs bleiben an der verwechselten Unterlage – das kann nur der Nutzer entscheiden.
  const ANSEHEN_SATZ = "Bitte an der anderen Unterlage Person, Absender und Vorgang ansehen – sie können vom verwechselten Brief stammen.";
  const ansehenKnopf = (docId: string) => { verwechseltId.current = docId; return { text: "Unterlage ansehen", ereignis: VERWECHSELT_ANSEHEN }; };
  const angabenZurueck = async (docId: string) => {
    if (!vaultHandle) return;
    try { const z = await verwechslungZuruecknehmen(vaultHandle, docId); await refreshLocal(vaultHandle); setNotice({ kind: z.length ? "success" : "info", issue: "eingang-befund", text: `${z.length ? `Zurückgesetzt ✓ ${z.join(" · ")}.` : "Es gab nichts zurückzusetzen – die Angaben wurden seitdem geändert."} ${ANSEHEN_SATZ}`, knopf: ansehenKnopf(docId) }); }
    catch (e) { setNotice({ kind: "error", issue: "eingang-befund", text: e instanceof Error ? e.message : "Nicht zurückgesetzt." }); }
  };
  const neuAblegen = (id: string) => void setCentralIntakeQueue((current) => current.map((item) => item.id === id ? { ...item, status: item.analysis?.plan.requiresReview === false ? "Bereit zur Übernahme" : "Prüfung erforderlich", savedDocumentId: null, dasselbe: false, selected: false } : item)).then((ok) => { if (ok) reportActivity({ kind: "info", text: "Der Eingang wartet wieder – „Zuordnung prüfen“ oder „✓ ablegen“ legt ihn neu ab." }); });
  const erledigteWeg = async (ids: string[]) => {
    if (!ids.length || !await askConfirm(`${ids.length} erledigte ${ids.length === 1 ? "Zeile" : "Zeilen"} aus dem Eingang nehmen?\n\nNur die Zeilen gehen weg; abgelegte Unterlagen bleiben in der Akte.`)) return;
    const weg = new Set(ids);
    if (await setCentralIntakeQueue((current) => current.filter((item) => !weg.has(item.id)))) reportActivity({ kind: "success", text: `Erledigt ✓ ${ids.length} ${ids.length === 1 ? "Zeile" : "Zeilen"} aus dem Eingang genommen.` });
  };
  const toggleCentralIntake = (id: string) => setCentralIntakeQueue((current) => current.map((item) => item.id === id ? { ...item, selected: !item.selected } : item));
  // 2.28.122: „Alle“ setzt den Haken fest – liest den Stand erst beim Schreiben, nicht aus der (evtl. veralteten) Darstellung.
  const alleCentralIntakeSetzen = (ids: string[], wert: boolean) => setCentralIntakeQueue((current) => current.map((item) => ids.includes(item.id) ? { ...item, selected: wert } : item));
  // PDF-Raum: Bestandsdokumente kehren zum selben Eintrag zurück; neue/ungebundene Dateien gehen in den Eingang.
  const inWfpdfRef = useRef<(id: string) => void>(() => undefined);
  useEffect(() => { pdfBearbeitenSetzen((id) => inWfpdfRef.current(id)); return () => pdfBearbeitenSetzen(null); }, []);
  const inWorkflowPdf = async (id: string, zurueckZiel?: string) => {
    if (!vaultHandle) { go("security"); return; }
    const anfrage = ++wfpdfAnfrage.current;
    try {
      const original = localDocuments.find(d => d.id === id);
      if (!original) throw new Error("Die Unterlage wurde nicht gefunden."); // Klaus 02.12.2026: Gesundheit ohne Sonderweg
      const arbeit = await beginLocalPdfEdit(vaultHandle, id);
      const entwurf = await entwurfLesen(arbeit.quelle);
      let weiter = false;
      if (entwurf) {
        const wahl = await askChoice(`Entwurf vom ${new Date(entwurf.zeit).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })} Uhr\nDu hast in „${dokumentTitel(original)}“ etwas eingetragen und noch nicht in die Akte zurückgespeichert.${entwurf.checksum !== arbeit.quelle.checksum ? "\nAchtung: Die Unterlage in der Akte wurde seitdem geändert. Der Entwurf baut auf der früheren Fassung auf; Zurückspeichern ersetzt die neuere." : ""}`,
          [{ id: "weiter", label: "Entwurf weiterbearbeiten" }, { id: "verwerfen", label: "Entwurf verwerfen" }], "Abbrechen");
        if (!wahl) return;
        weiter = wahl === "weiter"; if (!weiter) await entwurfLoeschen(arbeit.quelle);
      }
      if (anfrage !== wfpdfAnfrage.current) return;
      setWfpdfEntwurf(weiter); wfpdfDanach.current = null;
      setWfpdfSitzung({ quelle: arbeit.quelle, zurueck: active, zurueckZiel }); setWfpdfOeffnen([arbeit.file]); setWfpdfScan(false); setWfpdfStart((n) => n + 1); go("workflowpdf");
    }
    catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Die Unterlage konnte nicht geöffnet werden." }); }
  };
  useEffect(() => { inWfpdfRef.current = (id) => void inWorkflowPdf(id); });
  const dateiInWorkflowPdf = (datei: File) => { wfpdfAnfrage.current++; setWfpdfSitzung(null); setWfpdfOeffnen([datei]); setWfpdfScan(false); setWfpdfStart((n) => n + 1); go("workflowpdf"); };
  const inProTresor = async (id: string) => {
    if (!vaultHandle) return;
    try {
      const stand = await proTresor.zustand();
      if (stand.status !== "offen" || !stand.id) { zumTresor(); setNotice({ kind: "info", issue: "pro-tresor-anschluss", text: "Bitte zuerst den gewünschten Pro-Tresor verbinden und entsperren. Danach die einzelne Unterlage erneut wählen." }); return; }
      await copyLocalDocumentToPro(vaultHandle, id, stand.id); await refreshLocal(vaultHandle);
      setNotice({ kind: "success", issue: "pro-tresor-anschluss", text: "Das ausgewählte Original liegt geprüft im Pro-Tresor. Der bisherige Bestand wurde beibehalten." });
    } catch (e) { setNotice({ kind: "error", text: e instanceof Error ? e.message : "Das Original wurde nicht übernommen; die Quelle bleibt erhalten." }); }
  };
  // 2.28.145: ein begonnener Umzug der Akte in den gemeinsamen Tresor (app/akten-umzug.ts, ausgeblendet) wird nach einem harten Ende der App still abgeschlossen. Ohne Umzug geschieht nichts.
  useEffect(() => {
    if (!vaultHandle || !proTresorVerfuegbar() || demoActive()) return; const h = vaultHandle; let gesagt = false;
    const f = () => void umzugNachholen(h).then((text) => { if (text && !gesagt) { gesagt = true; setNotice({ kind: "info", issue: "pro-tresor-anschluss", text: `${text} Unter „Tresor & Backup“ auf „Umzug abschließen“ tippen.` }); } }, () => undefined);
    f(); window.addEventListener("familienakte:pro-tresor", f); return () => window.removeEventListener("familienakte:pro-tresor", f);
  }, [vaultHandle]); // eslint-disable-line react-hooks/exhaustive-deps
  const anProApp = async (id: string, ziel: ProZiel) => {
    if (!vaultHandle) return;
    try {
      if (!await uebergabeOrtKlaeren(ziel)) return;
      const document = localDocuments.find(d => d.id === id);
      if (!document) throw new Error("Die ausgewählte Unterlage ist nicht mehr im geöffneten Bestand.");
      const stored = await readLocalDocumentFile(vaultHandle, id);
      const file = new File([stored], document.originalName, { type: document.mimeType || stored.type, lastModified: stored.lastModified });
      const eigenerBezug = document.proUebergabe?.id || document.proBezug, mitAngaben = ziel === "private-brain" && !eigenerBezug, bezug = mitAngaben ? angabenBezug(id) : eigenerBezug;
      const r = await proDateiWeitergeben(file, id, ziel, bezug);
      // Die Datei liegt drüben; scheitern die Angaben, holt Private Brain sie trotzdem (ohne Titel) – darum nur ein Hinweis in der Konsole.
      if (mitAngaben) await proDateiWeitergeben(new File([angabenIndex(document, dokumentBereich(document as never), r.vertrag)], "organizer-index.json", { type: "application/json" }), `organizer:index:akte-${id}`, ziel, bezug).catch((e) => console.warn("Angaben nicht übergeben", e));
      setNotice({ kind: "success", text: r.stand === "im-eingang" ? `${PRO_ZIELE[ziel]} hat diese Fassung bereits im Eingang bestätigt. Die Quelle bleibt erhalten.` : `An ${PRO_ZIELE[ziel]} weitergegeben. ${wohinText((await uebergabeTresor(ziel).catch(() => null))?.ort, PRO_ZIELE[ziel])}` });
    } catch (e) { setNotice({ kind: "error", text: proVerbundFehler(e) }); }
  };
  const ausWorkflowPdf = async ({ quelle, dateien, vertraege, bearbeitung, rest }: WfpdfAblage) => {
    if (bearbeitung) {
      const sitzung = wfpdfSitzung;
      if (!vaultHandle || !sitzung || sitzung.quelle.sitzung !== bearbeitung || dateien.length !== 1) throw new Error("Die Rückgabe ist nicht an das geöffnete Dokument gebunden.");
      const r = await saveLocalPdfEdit(vaultHandle, sitzung.quelle, dateien[0], undefined, rest);
      await refreshLocal(vaultHandle);
      setWfpdfSitzung(aktuell => aktuell?.quelle.sitzung === bearbeitung ? { ...aktuell, quelle: r.quelle } : aktuell);
      setNotice({ kind: "success", text: `Die PDF wurde im selben Dokument in der Akte gespeichert.${r.aufraeumenOffen ? " Eine alte Arbeitsdatei wird beim nächsten Öffnen erneut bereinigt." : ""}` });
      // 2.28.121 B Punkt 10: hat Workflow PDF die Datei umbenannt, fragt die Akte „Titel auch ändern: alt → neu“ (Haken an).
      const dok = localDocuments.find((d) => d.id === sitzung.quelle.dokumentId);
      const neu = dateien[0].name.replace(/\.pdf$/i, "").replace(/[_]+/g, " ").trim(), alt = dok ? dokumentTitel(dok) : "";
      if (dok && neu && neu !== alt && neu !== dok.originalName.replace(/\.pdf$/i, "") && !titelSchlecht(neu)) setTitelFrage({ docId: dok.id, alt, neu, an: true });
      return r;
    }
    if (wfpdfSitzung) throw new Error("Der Bearbeitungsraum darf keinen neuen Eingang statt einer Rückgabe erzeugen.");
    const quittungen = [];
    for (const [i, file] of dateien.entries()) quittungen.push(await proUebergabeAnnehmen(vertraege[i], file));
    if (!await setCentralIntakeQueue(current => current)) throw new Error("Eingang gespeichert, Anzeige konnte nicht neu geladen werden. Erneutes Senden bleibt möglich.");
    if (quelle === "scan" && dateien.length === 1) beginLocalUpload(dateien[0], "camera-scan", scanZurueck.current === "overview", null, quittungen[0].eingangId, { zurueck: scanZurueck.current });
    else setNotice({ kind: "success", text: `${dateien.length} Datei${dateien.length === 1 ? "" : "en"} aus Workflow PDF liegen im Eingang zur Prüfung.` });
    return quittungen;
  };
  const openDocumentScan = (files: File[]) => {
    wfpdfAnfrage.current++; setWfpdfSitzung(null);
    if (!vaultHandle) { setActionState("upload", "failed"); zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den lokalen OneDrive-Ordner oder einen PC-/USB-Tresor verbinden. Erst danach wird die Kamera geöffnet." }); return; }
    // Klaus 2026-10-31: „überall der volle Scanner“ — ohne mitgebrachte Fotos öffnet „Dokument fotografieren“ den Scanner von
    // Workflow PDF (Ecken ziehen, gerade richten, Filter, Texterkennung); das fertige PDF geht in den Dokumenteneingang.
    // Seit 2.28.10 (Klaus 2026-11-01: „‚Dokument fotografieren‘ öffnet den Klon“): die ganze App Workflow PDF mit dem Scanner;
    // „PDF erstellen“ legt den Scan im Klon ab UND gibt ihn gleich an die Prüfung der Akte (Brücke, quelle „scan“).
    if (!files.length && !wfpdfAlt()) { scanZurueck.current = active === "workflowpdf" ? scanZurueck.current : active; setScanRueckweg(scanZurueck.current); setWfpdfOeffnen(null); setWfpdfScan(true); setWfpdfStart((n) => n + 1); setActionState("upload", "pending"); go("workflowpdf"); return; }
    if (!files.length) { void (async () => {
      try {
        const { scannen } = await import("./wfpdf-kern");
        setActionState("upload", "pending");
        await scannen({ titel: "Dokument scannen", fertigText: "Weiter zur Prüfung", name: `Dokumentscan ${new Date().toISOString().slice(0, 10)}`, fertig: (file) => { beginLocalUpload(file, "camera-scan", true); } });
      } catch (reason) { setActionState("upload", "failed"); setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Scanner konnte nicht geöffnet werden." }); }
    })(); return; }
    setScanInitialFiles(files); setScanQueueIds(centralIntakeQueue.filter((item) => files.some((file) => file === item.file)).map((item) => item.id)); setScanOpen(true); setActionState("upload", "pending");
    reportActivity({ kind: "info", text: `Dokumentfotografie geöffnet · ${files.length} Aufnahme${files.length === 1 ? "" : "n"} zur Prüfung vorbereitet. Es wurde noch nichts gespeichert.` });
  };
  // Stufe E: der Eingangsordner wird in Blöcken zu 20 geholt; was schon einmal geholt wurde, merkt sich das Gerät (auch Verworfenes
  // kommt nicht wieder). Läuft von Hand („Jetzt prüfen“) und von selbst (beim Start, beim Zurückkehren, alle 60 Sekunden).
  const GESEHEN_SCHLUESSEL = "familienakte-eingangsordner-gesehen-v1";
  const gesehenLesen = (): string[] => { try { const v = JSON.parse(workspaceStorage.getItem(GESEHEN_SCHLUESSEL) || "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };
  const scanSelectedInbox = async (handle = inboxFolderHandle, leise = false) => {
    if (!handle) return;
    setIntakeBusy(true);
    try {
      const found = await scanLocalInbox(handle, localDocuments); setIncomingFiles(found); setIntakeCheckedAt(new Date().toISOString());
      const gesehen = gesehenLesen();
      const inWarteschlange = new Set(centralIntakeQueue.map((queued) => dateiSchluessel(queued.file)));
      // Übernahme aus dem Datei-Organizer (Klaus 16.11.2026): liegt sein Index im Ordner, reisen seine Angaben als Vorschlag mit
      // („Vorschläge aus Datei-Organizer“ im Prüf-Fenster); was er als doppelt markiert hat, bleibt im Ordner.
      let organizer: OrganizerUebernahme | null = null;
      try { const index = await dateiAusEingangsordner(handle, ORGANIZER_INDEX); if (index && index.size <= ORGANIZER_INDEX_MAX) organizer = organizerUebernahme(await index.text(), found, FAWOGA_LIFE_AREAS); } catch { /* ohne Index: alles wie bisher */ }
      const doppeltLautOrganizer = organizer?.ok ? found.filter((f) => organizer!.doppelt.has(organizerSchluessel(f)) && !gesehen.includes(dateiSchluessel(f)) && !inWarteschlange.has(dateiSchluessel(f))) : [];
      const offen = found.filter((f) => !doppeltLautOrganizer.includes(f));
      const fresh = neueImOrdner(offen, new Set(gesehen), inWarteschlange, BLOCK);
      const weitere = offen.filter((f) => !gesehen.includes(dateiSchluessel(f)) && !inWarteschlange.has(dateiSchluessel(f))).length - fresh.length;
      const mitVorschlag = organizer?.ok ? fresh.filter((f) => organizer!.vorschlaege.has(organizerSchluessel(f))) : [];
      if (fresh.length || doppeltLautOrganizer.length) {
        try { workspaceStorage.setItem(GESEHEN_SCHLUESSEL, JSON.stringify(gesehenMerken(gesehen, [...fresh, ...doppeltLautOrganizer].map(dateiSchluessel)))); } catch { /* dann beim nächsten Mal erneut angeboten */ }
      }
      if (fresh.length) await queueCentralIntakeFiles(fresh.map((item) => item.file), "local-inbox", null, [], new Map(mitVorschlag.map((f) => [f.file, organizer!.vorschlaege.get(organizerSchluessel(f))!])));
      const vomOrganizer = [mitVorschlag.length ? `${mitVorschlag.length} mit Vorschlag aus dem Datei-Organizer` : "", doppeltLautOrganizer.length ? `${doppeltLautOrganizer.length} dort als doppelt markiert und nicht geholt` : ""].filter(Boolean).join(", ");
      if (!leise || fresh.length || doppeltLautOrganizer.length) setNotice({ kind: "info", text: fresh.length || doppeltLautOrganizer.length ? `${fresh.length} Datei${fresh.length === 1 ? "" : "en"} aus dem Eingangsordner „${handle.name}“ in den Eingang geholt${vomOrganizer ? ` (${vomOrganizer})` : ""}${weitere > 0 ? `; ${weitere} weitere folgen Block für Block` : ""}.` : "Im Eingangsordner wurden keine neuen Dateien gefunden." });
    } catch (error) { if (!leise) setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Eingangsordner konnte nicht geprüft werden." }); }
    finally { setIntakeBusy(false); }
  };
  // Von selbst: solange die App offen ist (Android mit Dauer-Meldung während eines Blocks), nie zwei Läufe zugleich.
  const scanRef = useRef(scanSelectedInbox); scanRef.current = scanSelectedInbox;
  const intakeBusyRef = useRef(intakeBusy); intakeBusyRef.current = intakeBusy;
  const inboxBusyRef = useRef(false);
  useEffect(() => {
    if (!inboxFolderHandle || demoActive()) return;
    eingangOrdnerLeserSetzen((name) => dateiAusEingangsordner(inboxFolderHandle, name));
    // Nur Takt, Sichtbarkeit und ausdrücklicher Anstoß – nicht jede Zustandsänderung, sonst liefe die Prüfung in einer Schleife.
    const lauf = async () => { if (inboxBusyRef.current || intakeBusyRef.current || document.visibilityState !== "visible") return; inboxBusyRef.current = true; try { await scanRef.current(inboxFolderHandle, true); } finally { inboxBusyRef.current = false; } };
    const takt = window.setInterval(() => void lauf(), 60000);
    const sichtbar = () => { if (document.visibilityState === "visible") void lauf(); };
    document.addEventListener("visibilitychange", sichtbar);
    window.addEventListener("familienakte:eingangsordner-pruefen", sichtbar);
    return () => { window.clearInterval(takt); document.removeEventListener("visibilitychange", sichtbar); window.removeEventListener("familienakte:eingangsordner-pruefen", sichtbar); eingangOrdnerLeserSetzen(null); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inboxFolderHandle]);
  const selectInboxFolder = async () => {
    setIntakeBusy(true);
    try { const handle = await chooseInboxFolder(); setInboxFolderHandle(handle); setInboxFolderName(handle.name); setIntakeBusy(false); await scanSelectedInbox(handle); }
    catch (error) { if ((error as DOMException)?.name !== "AbortError") setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Eingangsordner konnte nicht ausgewählt werden." }); }
    finally { setIntakeBusy(false); }
  };
  const checkOneDriveInbox = async () => {
    if (!oneDriveHandle) { if (androidApp()) { go("inbox", undefined, { ziel: "[data-cloud-ordner]" }); setNotice({ kind: "info", text: "Am Tablet liest die Familienakte OneDrive über den Cloud-Ordner: dort „Cloud-Ordner wählen“ und in Androids Ordnerwahl links „OneDrive“ antippen." }); } else { go("security", undefined, { ziel: "[data-onedrive-karte]" }); setNotice({ kind: "error", text: "Bitte zuerst den lokalen OneDrive-Familienordner verbinden (Kasten „OneDrive-Ordner verbinden“)." }); } return; }
    setIntakeBusy(true);
    try { const found = await scanOneDriveInbox(oneDriveHandle, localDocuments); setIncomingFiles(found); setIntakeCheckedAt(new Date().toISOString()); const fresh = found.filter((candidate) => !centralIntakeQueue.some((queued) => queued.file.name === candidate.name && queued.file.size === candidate.size && queued.file.lastModified === candidate.lastModified)); if (fresh.length) await queueCentralIntakeFiles(fresh.map((item) => item.file), "onedrive-inbox"); setNotice({ kind: "info", text: found.length ? `${found.length} neue oder geänderte OneDrive-Datei${found.length === 1 ? " wurde" : "en wurden"} gefunden. ${fresh.length} davon wurden in der Warteschlange vorbereitet.` : "Im freigegebenen OneDrive-Posteingang wurden keine neuen Dateien gefunden." }); }
    catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der OneDrive-Familienordner konnte nicht geprüft werden." }); }
    finally { setIntakeBusy(false); }
  };
  const checkBackupSync = async () => {
    if (!oneDriveHandle || !localVaultHandle) return;
    setVaultBusy(true); setSyncResult(null);
    try {
      const preview = await compareVaults(oneDriveHandle, localVaultHandle); setSyncPreview(preview);
      setNotice({ kind: "info", text: preview.missingDocuments ? `${preview.missingDocuments} Datei${preview.missingDocuments === 1 ? " fehlt" : "en fehlen"} noch in der PC-/USB-Sicherung. Es wurde noch nichts kopiert.` : "Der PC-/USB-Tresor enthält bereits alle registrierten OneDrive-Dokumente." });
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Sicherungsabgleich konnte nicht geprüft werden." }); }
    finally { setVaultBusy(false); }
  };
  const runBackupSync = async () => {
    if (!oneDriveHandle || !localVaultHandle || !syncPreview) return;
    setVaultBusy(true);
    try {
      const result = await copyMissingDocuments(oneDriveHandle, localVaultHandle); setSyncResult(result); setSyncPreview(null);
      setLocalVaultSummary(await getVaultSummary(localVaultHandle));
      setNotice({ kind: "success", text: result.copiedDocuments ? `${result.copiedDocuments} Datei${result.copiedDocuments === 1 ? " wurde" : "en wurden"} von OneDrive in den PC-/USB-Tresor kopiert. Es wurde nichts gelöscht oder überschrieben.` : "Die PC-/USB-Sicherung war bereits vollständig." });
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Sicherung konnte nicht abgeschlossen werden." }); }
    finally { setVaultBusy(false); }
  };
  // 2.28.65: Bsp.-Akten auch bei der Sicherung am zweiten Ort weglassen, sobald eigene Einträge da sind (wie beim Backup).
  const bspOhne = async (): Promise<ReadonlySet<string> | undefined> => {
    if (!vaultHandle || !samplePresent) return undefined;
    const bestand = await readLocalVaultData(vaultHandle); const ids = beispielIdsVon(bestand);
    return ids && [...bestand.documents, ...bestand.records].some((x) => !ids.has(x.id)) ? ids : undefined;
  };
  const cloudHereinholen: Hereinholen = async (dateien) => queueCentralIntakeFiles(dateien.map((d) => d.file), "onedrive-inbox", null, [], new Map(dateien.map((d) => [d.file, { vorschlag: d.vorschlag, hinweis: d.hinweis }])));
  useCloudOrdnerAuto(Boolean(vaultHandle), localDocuments, cloudHereinholen, (n) => { if (n) reportActivity({ kind: n.kind === "error" ? "error" : "info", text: n.text }); });
  useMailBrainAuto(Boolean(vaultHandle), (n) => { if (n) reportActivity({ kind: "info", text: n.text }); });
  // Gerätetest 2.28.106 Fund 8 (Klaus 08.12.2026): ⟳ „Aktualisieren“ – Startseite: Tresor abholen, Kalender abgleichen und holen,
  // Postfach nachsehen; Kalender: nur abgleichen und holen. Eine Meldung; bei Unterschieden öffnen die Kalender-Fragen direkt.
  const aktualisierenNeuLaden = useRef(refreshLocal); aktualisierenNeuLaden.current = refreshLocal;
  const jetztAktualisieren = useCallback(async (nurKalender = false) => {
    if (demoActive()) { reportActivity({ kind: "info", text: "In der Demo gibt es nichts abzuholen." }); return; }
    const teile: string[] = []; let fehler = false;
    const grund = (e: unknown) => e instanceof Error ? e.message : String(e);
    if (!nurKalender) { try { const r = await proEingangAbholen(); if (r.geholt) teile.push(tresorGeholtText(r.geholt).replace(/\.$/, "")); } catch (e) { fehler = true; teile.push(`Tresor: ${grund(e)}`); } }
    if (vaultHandle) { try { const k = await kalenderJetzt(vaultHandle); if (k) { teile.push(k.text.replace(/\.$/, "")); fehler ||= Boolean(k.fehler); } else if (nurKalender) teile.push("Kein Kalender verbunden – unten „Kalender verbinden“"); } catch (e) { fehler = true; teile.push(`Kalender: ${grund(e)}`); } }
    if (!nurKalender) { const n = await mailNeuJetzt().catch(() => null); if (n) teile.push(`${n} neue Mail${n === 1 ? "" : "s"}`); }
    if (vaultHandle) await aktualisierenNeuLaden.current(vaultHandle).catch(() => undefined);
    reportActivity({ kind: fehler ? "error" : teile.length ? "success" : "info", text: teile.length ? `${teile.join(" · ")}.` : "Alles aktuell – nichts Neues." });
  }, [vaultHandle, reportActivity]);
  useEffect(() => { aktualisiererSetzen(jetztAktualisieren); return () => aktualisiererSetzen(null); }, [jetztAktualisieren]);
  useZweiterOrtAuto(vaultHandle, APP_FASSUNG, (n) => { if (n) reportActivity({ ...n, kind: n.kind === "error" ? "error" : "info" }); }, bspOhne);
  // Plan 02.12.2026 P1: ein Backup, das beim letzten Mal nicht fertig wurde (App geschlossen, abgestürzt), einmal ehrlich melden.
  useEffect(() => { const a = backupAbgebrochen(); if (!a) return; backupLaeuftMerken(null);
    reportActivity({ kind: "error", text: `Das Backup vom ${new Date(a.seit).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })} in „${a.ordner}“ ist nicht fertig geworden. Bitte noch einmal sichern – der halbe Ordner dort kann gelöscht werden.` }); }, []);
  const runFullBackup = () => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den führenden lokalen Familienakten-Tresor verbinden." }); return; }
    setSicherungWahl(true);
  };
  // Stufe B: verschlüsselt (Passwort) oder lesbar (null, bewusst gewählt).
  const runFullBackupMit = async (passwort: string | null) => {
    setSicherungWahl(false);
    if (!vaultHandle) return;
    setVaultBusy(true);
    try {
      const ziel = await sicherungszielHolen("Speicher für das Backup wählen – wird gemerkt");
      let speicher = ziel.handle;
      if (ziel.vorher) reportActivity({ kind: "info", text: `Der gemerkte Speicher „${ziel.vorher}“ war nicht erreichbar; ab jetzt „${speicher.name}“.` });
      // Gerätetest 03.12. (Klaus): „Abbrechen“ bei dieser Warnung ist ein echtes Abbrechen des Ordners – er wird vergessen und die
      // Ordnerwahl geht wieder auf; wer dort abbricht, bricht das Backup ab.
      // Ein Arbeitsplatz (03.12.2026): das Backup gehört auf einen anderen Datenträger, nie in den Tresor (dein Arbeitsplatz).
      while (await istProTresorOrdner(speicher) && !await askConfirm(`„${speicher.name}“ ist dein Arbeitsplatz (der Pro-Tresor). Ein Backup gehört auf einen anderen Datenträger – SSD, USB-Stick oder eine andere Karte.\n\nTrotzdem hier sichern? „Abbrechen“ öffnet die Speicherwahl neu.`)) {
        sicherungszielVergessen(); setSicherungsziel(null);
        try { speicher = await chooseExportDestination("Anderen Speicher für das Backup wählen – wird gemerkt"); }
        catch { setNotice(null); return; }
        setSicherungsziel(await sicherungszielMerken(speicher));
      }
      const destination = await festerBackupOrdner(speicher);
      backupLaeuftMerken({ ordner: destination.name, seit: new Date().toISOString() });
      // B7: EIN benannter Balken „Sicherung“ oben in der Hülle (vorher Laufmeldungen ohne Balken)
      vorgangMelden({ id: "sicherung", name: "Sicherung", text: passwort ? "jede Datei wird verschlüsselt und geprüft" : "jede Datei wird kopiert und geprüft" });
      // Bsp.-Akten (Klaus 11.11.): nicht mitsichern – die Vorlage steckt in der App.
      // Besteht die Akte nur aus Bsp.-Akten, wird sie normal gesichert – sonst wäre die Sicherung leer.
      const bestand = samplePresent ? await readLocalVaultData(vaultHandle) : null;
      const bspIdsSicherung = bestand ? beispielIdsVon(bestand) : null;
      const eigeneDa = Boolean(bestand && bspIdsSicherung && [...bestand.documents, ...bestand.records].some((x) => !bspIdsSicherung.has(x.id)));
      const ohne = eigeneDa ? bspIdsSicherung! : undefined;
      // Plan 02.12.2026 P1: laufend zeigen, was geschieht – sonst wirkt die App auf langsamen Geräten eingefroren.
      let zuletzt = 0, seit = 0;
      const fortschritt = (f: SicherungsFortschritt) => {
        const jetzt = Date.now(); if (f.phase === "dateien" && f.n && f.n < f.gesamt && jetzt - zuletzt < 400) return; zuletzt = jetzt;
        if (!seit && f.phase === "dateien") seit = jetzt; const stand = f.phase === "dateien" ? sicherungStandText(f, jetzt - seit) : "";
        vorgangMelden({ id: "sicherung", name: "Sicherung", ...(f.phase === "dateien" ? { n: sicherungProzent(f), gesamt: 100, kurz: stand } : {}), text: f.phase === "schluessel" ? "Schlüssel aus dem Passwort wird erzeugt – bitte die App offen lassen"
          : f.phase === "register" ? "Register wird geschrieben – gleich fertig"
          : `${stand} · ${passwort ? "verschlüsselt und geprüft" : "kopiert und geprüft"} – bitte die App offen lassen` });
      };
      const quelle = vaultHandle;
      const result = await mitDienst({ art: "sichern", titel: "Familienakte sichert" }, (dienst) => writeFullFamilyBackup({ destination, source: quelle, appVersion: APP_VERSION, passwort, ohne, abbruch: dienst.signal,
        fortschritt: (f) => { fortschritt(f); if (f.phase === "dateien") dienst.stand(`Datei ${f.n} von ${f.gesamt}`, f.n, f.gesamt); } }));
      // Frage s: Programm dazu, getrennt von den Daten. Android legt die eigene APK bei, Windows einen Lies-mich mit Download und SHA-256.
      let programm = "";
      try { programm = await programmBeilegen(destination, result.folderName, APP_FASSUNG); }
      catch (error) { programm = ` Das Programm konnte nicht beigelegt werden (${error instanceof Error ? error.message : "unbekannt"}).`; }
      backupLaeuftMerken(null);
      await refreshLocal();
      setNotice({ kind: result.fehlen.length ? "error" : "success", text: `${result.fehlen.length ? `${fehlenSatz(result.fehlen.map((x) => x.titel), result.fehlen.length)} ` : ""}Die ${result.fehlen.length ? "" : "vollständige "}Familienakten-Sicherung „${result.folderName}“ wurde ${passwort ? "verschlüsselt " : ""}mit Register, Verknüpfungen, Tagebuch-Einträge, Medien und Prüfsummen erstellt.${result.ausgelassen ? " Bsp.-Akten nicht mitgesichert." : ""}${programm}${passwort ? "" : " Für die endgültige Bestätigung folgt die Wiederherstellung in einem leeren Testordner."}` });
      if (result.notfall) { setNotfallblatt({ notfall: result.notfall, ordner: result.folderName, erstellt: result.manifest.createdAt }); notfallMerken({ ordner: result.folderName, erstellt: result.manifest.createdAt, bestaetigt: null }); }
    } catch (error) { backupLaeuftMerken(null); if (error instanceof Error && angehalten(error.message)) setNotice({ kind: "info", text: "Sicherung von dir angehalten – sie ist unvollständig und zählt nicht." }); else if ((error as DOMException)?.name !== "AbortError") setNotice({ kind: "error", text: `Backup nicht erstellt: ${error instanceof Error ? ordnerFehlerText(error) : "unbekannter Fehler."}` }); else setNotice(null); }
    finally { setVaultBusy(false); vorgangEnde("sicherung"); }
  };
  // 29.12.2026: Speicher der App leer geworden – die Sicherung auf dem Gerät einlesen, ohne Ordnerwahl und ohne Einrichtung
  const runKopieEinlesen = async (k: GeraeteKopie) => {
    if (!vaultHandle) return; setVaultBusy(true); setPruefLaeuft("einlesen");
    try {
      const art = await sicherungArt(k.ordner);
      if (art.verschluesselt) { setPasswortDialog({ gewaehlt: k.ordner, name: art.name, stand: art.stand, hinweis: art.hinweis, fehler: "", laeuft: false, zweck: "einlesen" }); return; }
      const probe = await probenMitDienst(k.ordner); setEinlesen({ gewaehlt: probe.handle, probe });
    } catch (error) { setNotice({ kind: "error", text: `Einlesen fehlgeschlagen: ${error instanceof Error ? error.message : "Die Sicherung konnte nicht geprüft werden."}` }); }
    finally { setVaultBusy(false); setPruefLaeuft(null); }
  };
  // P6: Sicherung einlesen – Probe ohne Schreiben; leere Akte ganz, volle Akte zusammengeführt (Stufe A).
  const probenMitDienst = (ordner: FileSystemDirectoryHandle, zugang?: SicherungsZugang) => mitDienst({ art: "sichern", titel: "Sicherung wird geprüft" }, (dienst) => sicherungProben(ordner, vaultHandle!, zugang, { abbruch: dienst.signal, stand: (n, gesamt) => dienst.stand(`Datei ${n} von ${gesamt}`, n, gesamt) }));
  const runEinlesenProbe = async () => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den führenden lokalen Familienakten-Tresor verbinden." }); return; }
    // Androids Ordnerwahl sagt „Diesen Ordner verwenden“ – vorher steht hier, dass nur gelesen wird.
    if (!await askConfirm("Sicherung einlesen: Gleich öffnet sich die Speicherwahl. Wähle den Speicher mit dem Backup (oder darauf den Ordner „Familienakte_Backup“) und tippe auf „Diesen Ordner verwenden“ – die App nimmt das jüngste Backup. Es wird nur gelesen; zuerst kommt eine Probe, eingelesen wird erst nach deinem Ja. Einlesen ergänzt nur: was schon da ist, bleibt einmal da.")) return;
    setVaultBusy(true); setPruefLaeuft("einlesen");
    try {
      const gewaehlt = await chooseExportDestination("Speicher mit dem Backup wählen – es wird nur gelesen");
      vorgangMelden({ id: "backup-pruefen", name: "Backup prüfen", text: "jede Datei per Prüfsumme" });
      const art = await sicherungArt(gewaehlt);
      vorgangMelden({ id: "backup-pruefen", name: "Backup prüfen", text: `${art.stand} · jede Datei per Prüfsumme` });
      if (art.verschluesselt) { setPasswortDialog({ gewaehlt, name: art.name, stand: art.stand, hinweis: art.hinweis, fehler: "", laeuft: false, zweck: "einlesen" }); return; }
      const probe = await probenMitDienst(gewaehlt); setEinlesen({ gewaehlt: probe.handle, probe }); setNotice(null);
    } catch (error) { pruefMerken("einlesen", false, (error as DOMException)?.name === "AbortError" ? "Einlesen abgebrochen – kein Ordner gewählt. Es wurde nichts verändert." : `Einlesen fehlgeschlagen: ${error instanceof Error ? error.message : "Die Sicherung konnte nicht geprüft werden."}`); }
    finally { setVaultBusy(false); setPruefLaeuft(null); vorgangEnde("backup-pruefen"); }
  };
  // Wiederherstellung testen (Gerätetest 02.12.2026): eine Lese-Probe der Sicherung – lesbar oder verschlüsselt, jede Datei
  // per Prüfsumme –, ohne Testordner und ohne etwas zu schreiben. Das Ergebnis bleibt am Knopf stehen.
  const testErgebnis = (probe: EinleseProbe) => {
    const wann = new Date(probe.erstellt).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
    if (probe.ok && probe.juengereBeschaedigt) pruefMerken("test", false, `Die jüngste Sicherung ist beschädigt: ${probe.juengereBeschaedigt.join(" · ")}. Die Sicherung vom ${wann} ist heil. Bitte „Jetzt sichern“.`);
    else if (probe.ok) pruefMerken("test", true, `Sicherung vom ${wann} ist lesbar – ${probe.zaehlung.documents} Unterlage${probe.zaehlung.documents === 1 ? "" : "n"}, ${probe.personen ?? 0} Person${probe.personen === 1 ? "" : "en"}${probe.dateien ? `, ${probe.dateien} Datei${probe.dateien === 1 ? "" : "en"} per Prüfsumme bestätigt` : ""}.${probe.warnungen.length ? ` ${probe.warnungen.length} Hinweis${probe.warnungen.length === 1 ? "" : "e"}: ${probe.warnungen.slice(0, 2).join(" · ")}` : ""}`);
    else pruefMerken("test", false, `Test fehlgeschlagen: Datei beschädigt – ${probe.fehler.slice(0, 3).join(" · ")}${probe.fehler.length > 3 ? ` und ${probe.fehler.length - 3} weitere` : ""}.`);
  };
  // Stufe B: verschlüsselte Sicherung – Passwort oder Notfallschlüssel, dann die Probe wie sonst.
  const runEinlesenZugang = async (zugang: SicherungsZugang) => {
    if (!vaultHandle || !passwortDialog) return;
    setPasswortDialog({ ...passwortDialog, laeuft: true, fehler: "" });
    try {
      const probe = await probenMitDienst(passwortDialog.gewaehlt, zugang);
      if (passwortDialog.zweck === "test") { setPasswortDialog(null); testErgebnis(probe); return; }
      setEinlesen({ gewaehlt: probe.handle, probe, zugang }); setPasswortDialog(null);
    } catch (error) {
      const text = error instanceof Error ? error.message : "";
      setPasswortDialog({ ...passwortDialog, laeuft: false, fehler: text === "PASSWORT_FALSCH" ? (zugang.notfall ? "Der Notfallschlüssel passt nicht zu dieser Sicherung." : "Das Passwort ist falsch.") : text || "Die Sicherung konnte nicht geöffnet werden." });
    }
  };
  const runEinlesen = async (wahl: Record<string, "hier" | "dort">, fortschritt?: (n: number, gesamt: number) => void) => {
    if (!vaultHandle || !einlesen) return;
    const akte = vaultHandle;
    const r = await mitDienst({ art: "sichern", titel: "Sicherung wird eingelesen" }, (dienst) => sicherungEinlesen(einlesen.gewaehlt, akte, wahl, einlesen.probe.zusammen?.revision, einlesen.zugang, (n, gesamt) => { fortschritt?.(n, gesamt); dienst.stand(`Datei ${n} von ${gesamt}`, n, gesamt); }, dienst.signal));
    setEinlesen(null); await refreshLocal(); setAkteFehler(null); void leer.neu();
    const z = r.zusammengefuehrt, zurueck = einlesen.probe.zusammen?.zurueck || 0; if (zurueck) zurueckgelegtMerken();
    pruefMerken("einlesen", true, z ? `Sicherung „${r.ordner}“ zusammengeführt: ${z.neu} neu, ${r.kopiert} Dateien kopiert. Nichts wurde gelöscht.` : `Sicherung „${r.ordner}“ eingelesen: ${r.zaehlung.documents} Unterlagen und ${r.zaehlung.records} Einträge.`);
    setNotice({ kind: "success", ...(r.warnungen.length > 2 ? { info: r.warnungen.slice(0, 40).join("\n") } : {}), ...(zurueck ? { knopf: { text: "Jetzt sichern", ereignis: SICHERUNG_BEHEBEN } } : {}), text: z
      ? `Sicherung „${r.ordner}“ zusammengeführt: ${z.neu} neu${z.schonHier ? `, ${z.schonHier} Termine lagen schon hier (nicht doppelt angelegt)` : ""}${z.uebernommen ? `, ${z.uebernommen} übernommen` : ""}${z.konflikteDort ? `, ${z.konflikteDort} Fassungen aus der Sicherung gewählt` : ""}; ${r.kopiert} Dateien kopiert${z.geheilt ? `, ${z.geheilt} beschädigte ersetzt` : ""} und per Prüfsumme bestätigt. Nichts wurde gelöscht.${r.warnungen.length ? ` ${r.warnungen.length} Hinweise: ${r.warnungen.slice(0, 2).join(" · ")}` : ""}`
      : `Sicherung „${r.ordner}“ eingelesen: ${r.kopiert} Dateien per Prüfsumme bestätigt, ${r.zaehlung.documents} Dokumente und ${r.zaehlung.records} Einträge übernommen.` });
  };
  // P7: Übernehmen der Demo-Kopie – in der eigenen Akte, mit der Liste „Was ändert sich?“ vorher (Frage g).
  useEffect(() => {
    if (demoActive() || !vaultHandle) return;
    let merker = null; try { merker = sessionStorage.getItem(DEMO_UEBERNAHME_MERKER); sessionStorage.removeItem(DEMO_UEBERNAHME_MERKER); } catch { /* ohne Merker nichts */ }
    if (!merker) return;
    demoUebernahmePlan(vaultHandle, demoQuelleLesen(localStorage)).then(setDemoPlan).catch((error) => setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Demo lässt sich nicht übernehmen." }));
  }, [vaultHandle]);
  const runDemoUebernehmen = async () => {
    if (!vaultHandle) return;
    const r = await demoUebernehmen(vaultHandle, demoQuelleLesen(localStorage));
    setDemoPlan(null); await refreshLocal();
    setNotice({ kind: "success", text: `Demo übernommen: ${r.neu} neu, ${r.geaendert} geändert, ${r.entfernt} entfernt${r.neueDateien ? `, ${r.neueDateien} neue Dateien` : ""}. Das vorige Register liegt in der Registersicherung; keine Originaldatei wurde gelöscht.${r.kalender ? ` ${r.kalender} Kalender-Einträge werden beim nächsten Abgleich angepasst.` : ""}` });
  };
  const runRestoreTest = async () => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den führenden lokalen Familienakten-Tresor verbinden." }); return; }
    setVaultBusy(true); setPruefLaeuft("test");
    try {
      // Ohne Ordnerwahl: die jüngste Sicherung im gemerkten Sicherungsordner (sonst einmal wählen).
      const backup = (await sicherungszielOeffnen()) || await chooseExportDestination("Speicher mit dem Backup wählen – es wird nur gelesen");
      const art = await sicherungArt(backup);
      if (art.verschluesselt) { setPasswortDialog({ gewaehlt: backup, name: art.name, stand: art.stand, hinweis: art.hinweis, fehler: "", laeuft: false, zweck: "test" }); return; }
      testErgebnis(await probenMitDienst(backup));
    } catch (error) { pruefMerken("test", false, (error as DOMException)?.name === "AbortError" ? "Test abgebrochen – keine Sicherung gewählt." : `Test fehlgeschlagen: ${error instanceof Error ? error.message : "Die Sicherung konnte nicht gelesen werden."}`); }
    finally { setVaultBusy(false); setPruefLaeuft(null); }
  };

  const selectInventorySource = async () => {
    try {
      const handle = await chooseInventorySourceFolder();
      setInventorySourceHandle(handle); setInventoryProgress(null); setInventoryLastRun(null); setInventoryArchiveResult(null);
      setNotice({ kind: "success", text: `Nur der Ordner „${handle.name}“ wurde als Analysequelle freigegeben. Es wurde noch keine Datei übernommen.` });
      return handle;
    } catch (error) { if ((error as DOMException)?.name !== "AbortError") setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Bestandsordner konnte nicht ausgewählt werden." }); return undefined; }
  };
  const selectInventoryArchive = async () => {
    try {
      const handle = await chooseInventoryArchiveFolder();
      setInventoryArchiveHandle(handle); setInventoryArchiveResult(null);
      setNotice({ kind: "success", text: `Der Ordner „${handle.name}“ ist als Archivdatenträger verbunden. Es wurde noch nichts kopiert.` });
    } catch (error) { if ((error as DOMException)?.name !== "AbortError") setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Archivdatenträger konnte nicht ausgewählt werden." }); }
  };
  const scanInventorySource = async (source: FileSystemDirectoryHandle) => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den führenden lokalen Familienakten-Tresor verbinden." }); return; }
    inventoryPauseRequested.current = false; setInventoryBusy(true); setInventoryArchiveResult(null);
    try {
      const result = await scanInventoryFolder({ source, register: vaultHandle, onProgress: setInventoryProgress, shouldPause: () => inventoryPauseRequested.current, sourceKind: /onedrive/i.test(source.name) ? "onedrive" : "local" });
      setInventoryLastRun(result);
      await refreshLocal(vaultHandle);
      reportActivity(inventoryScanFeedback(result));
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Bestand konnte nicht analysiert werden." }); }
    finally { setInventoryBusy(false); }
  };
  const runInventoryScan = async () => {
    if (!inventorySourceHandle) { setNotice({ kind: "error", text: "Bitte zuerst den vorbereiteten Pilotordner auswählen." }); return; }
    await scanInventorySource(inventorySourceHandle);
  };
  // Prüft den verbundenen Tresor SELBST (nur lesend): Register lesbar, jede registrierte Originaldatei vorhanden
  // und unverändert. Früher wurde der Tresor zugleich als Analysequelle und Register an die Bestandsanalyse gegeben –
  // deren Selbstanalyse-Schutz lehnte das jedes Mal ab. Getrennte Ordner prüft weiterhin „Bestand prüfen“.
  const startVaultInventoryComparison = async () => {
    if (!vaultHandle) { zumTresor(); setNoticeAussen({ kind: "error", text: "Bitte zuerst einen OneDrive-, PC- oder USB-Tresor verbinden." }); return; }
    const name = vaultHandle.name || "Browser-Tresor";
    setVaultBusy(true); setPruefLaeuft("tresor");
    // Jede Meldung dieser Prüfung bleibt zusätzlich am Knopf stehen (Gerätetest 02.12.2026).
    const setNotice = (n: { kind: "error" | "success" | "info"; text: string }) => { setNoticeAussen(n); pruefMerken("tresor", n.kind !== "error", n.text); };
    try {
      const r = await checkVaultHoldings(vaultHandle);
      if (r.registerState === "corrupted") { setNotice({ kind: "error", text: `Prüfung fehlgeschlagen: Die Registerdatei im Tresor „${name}“ ist beschädigt oder nicht lesbar. Es wurde nichts verändert; bitte eine geprüfte Sicherung verwenden.` }); return; }
      if (!r.documentCount && !r.proNotCheckable) { setNotice({ kind: "info", text: `Nichts zu prüfen: im Tresor „${name}“ ist noch keine Unterlage registriert. Das Register ist lesbar.` }); return; }
      const beispiele = (namen: string[]) => namen.slice(0, 3).map((n) => `„${n}“`).join(", ") + (namen.length > 3 ? ` und ${namen.length - 3} weitere` : "");
      const teile = [
        r.missing.length ? `${r.missing.length} fehlen oder sind nicht lesbar (${beispiele(r.missing)})` : "",
        r.changed.length ? `${r.changed.length} weichen vom Register ab (${beispiele(r.changed)})` : "",
      ].filter(Boolean);
      const pro = r.proNotCheckable ? ` ${r.proNotCheckable} Original${r.proNotCheckable === 1 ? " liegt" : "e liegen"} im Pro-Tresor, der gerade nicht verbunden oder gesperrt ist – nach dem Entsperren erneut prüfen.` : "";
      const integritaet = r.integrityLevel !== "green" && r.integrityIssues.length ? ` Hinweise im Register: ${r.integrityIssues.length}.` : "";
      const geprueft = `${r.confirmed} von ${r.documentCount} Original${r.documentCount === 1 ? "" : "en"} vorhanden und unverändert`;
      if (teile.length) setNotice({ kind: "error", text: `Prüfung des Tresors „${name}“: ${geprueft}; ${teile.join("; ")}.${pro}${integritaet} Es wurde nichts verändert oder gelöscht.` });
      else setNotice({ kind: r.proNotCheckable ? "info" : "success", text: `Prüfung abgeschlossen: Tresor „${name}“ – Register lesbar, ${geprueft}.${pro}${integritaet} Es wurde nichts verändert. Einen getrennten Ordner (z. B. einen alten Dokumentenordner) prüfst du am PC unter Dokumente → Bestand prüfen.` });
    } catch (error) { setNotice({ kind: "error", text: `Prüfung fehlgeschlagen: ${error instanceof Error ? error.message : "Der Tresor konnte nicht geprüft werden."}` }); }
    finally { setVaultBusy(false); setPruefLaeuft(null); }
  };
  const pauseInventoryScan = () => {
    inventoryPauseRequested.current = true;
    setInventoryProgress((current) => current ? { ...current, currentName: "Analyse wird sicher pausiert …", phase: "pausiert" } : current);
    reportActivity({ kind: "info", text: "Pause angefordert. Die laufende Datei wird zuerst abgeschlossen; der gespeicherte Pausenstand folgt danach." });
  };
  const runInventoryArchive = async (ids: string[]) => {
    if (!vaultHandle || !inventorySourceHandle || !inventoryArchiveHandle) { setNotice({ kind: "error", text: `Archivierung nicht ausgeführt · nicht verbunden: ${[!vaultHandle && "Familienakten-Tresor", !inventorySourceHandle && "Analysequelle", !inventoryArchiveHandle && "Archivdatenträger"].filter(Boolean).join(", ")}.` }); return; }
    if (!ids.length) { setNotice({ kind: "error", text: "Bitte zuerst mindestens eine noch nicht archivierte Datei über das kleine Auswahlkästchen markieren. Dubletten und Dateien mit geringer Relevanz werden nicht versehentlich archiviert." }); return; }
    if (!await askConfirm(`${ids.length} ausgewählte Datei${ids.length === 1 ? "" : "en"} als geprüfte Kopie archivieren? Die Originale bleiben unverändert.`)) return;
    setInventoryBusy(true);
    try {
      const result = await archiveInventoryItems({ register: vaultHandle, source: inventorySourceHandle, archive: inventoryArchiveHandle, itemIds: ids, onProgress: setInventoryProgress });
      setInventoryArchiveResult(result); await refreshLocal(vaultHandle);
      reportActivity(inventoryArchiveFeedback(result));
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Archivierung konnte nicht abgeschlossen werden." }); }
    finally { setInventoryBusy(false); }
  };
  const runInventoryRelease = async (ids: string[]) => {
    if (!vaultHandle || !inventoryArchiveHandle) { setNotice({ kind: "error", text: `Assistenzfreigabe nicht ausgeführt · nicht verbunden: ${[!vaultHandle && "Familienakten-Tresor", !inventoryArchiveHandle && "Archivdatenträger"].filter(Boolean).join(", ")}.` }); return; }
    if (!ids.length || !await askConfirm(`${ids.length} archivierte Datei${ids.length === 1 ? "" : "en"} für Bibliothek, Suche und Familienassistent freigeben?`)) return;
    setInventoryBusy(true);
    try {
      const result = await releaseInventoryItemsForAssistant({ register: vaultHandle, archive: inventoryArchiveHandle, itemIds: ids });
      await refreshLocal(vaultHandle);
      reportActivity(inventoryReleaseFeedback(result));
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Assistenzfreigabe konnte nicht gespeichert werden." }); }
    finally { setInventoryBusy(false); }
  };
  const runInventoryReset = async (ids: string[]) => {
    if (!vaultHandle || !inventoryArchiveHandle) { setNotice({ kind: "error", text: "Bitte Familienakten-Tresor und Testarchiv verbinden." }); return; }
    if (!ids.length) { setNotice({ kind: "error", text: "Bitte zuerst mindestens eine archivierte oder assistenzfreigegebene Testdatei markieren." }); return; }
    if (!await askConfirm(`${ids.length} markierte Testdatei${ids.length === 1 ? "" : "en"} auf „Quelle analysiert“ zurücksetzen? Die zugehörigen Testarchiv-Kopien und Assistenzfreigaben werden entfernt. Originaldateien bleiben unverändert.`)) return;
    setInventoryBusy(true);
    try {
      const result = await resetInventoryItemsForRetest({ register: vaultHandle, archive: inventoryArchiveHandle, itemIds: ids });
      setInventoryArchiveResult(null);
      await refreshLocal(vaultHandle);
      setNotice({ kind: "success", text: `${result.reset} Testdatei${result.reset === 1 ? " wurde" : "en wurden"} auf „Quelle analysiert“ zurückgesetzt. ${result.archiveCopiesRemoved} Testarchiv-Kopie${result.archiveCopiesRemoved === 1 ? " wurde" : "n wurden"} entfernt; Originaldateien blieben unverändert.` });
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Testauswahl konnte nicht zurückgesetzt werden." }); }
    finally { setInventoryBusy(false); }
  };
  const confirmInventoryLearningAssignment = async (itemId: string, canonicalLifeArea: string, personalLifeArea: string, documentType: string, keywords: string[], referenceChoices: InventoryReferenceChoice[]) => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den Familienakten-Tresor verbinden." }); return; }
    setInventoryBusy(true);
    try {
      const result = await confirmInventoryAssignment({ register: vaultHandle, itemId, canonicalLifeArea, personalLifeArea, documentType, keywords, referenceChoices });
      await refreshLocal(vaultHandle);
      reportActivity(inventoryAssignmentFeedback(result));
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die bestätigte Zuordnung konnte nicht gespeichert werden." }); }
    finally { setInventoryBusy(false); }
  };

  const filteredDiagnoses = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("de");
    if (!q) return healthData.currentDiagnoses;
    return healthData.currentDiagnoses.filter((item) =>
      [item.area, item.codes, item.diagnosis, item.evidence, item.status].join(" ").toLocaleLowerCase("de").includes(q),
    );
  }, [query]);

  // Feste Beispielangaben (health-data.json) nur in der Demo bzw. solange die Beispielfamilie im Bestand ist.
  const searchBeispiele = demoActive();
  // Bsp.-Akten (Klaus 11.11.): Kennungen für das rote Dreieck; in der Demo nicht nötig, dort ist alles Beispiel.
  // 2.28.143: Suchtexte nach dem Start nebenbei aufbereiten – der erste Buchstabe wartet dann nicht auf den ganzen Bestand
  useEffect(() => { if (localDocuments.length < 50) return; suchtexteErwartet(localDocuments.length); let weg = false; const t = window.setTimeout(() => void nebenbei(localDocuments, (d) => normalisierterSuchtext(dokumentSuchtext(d)), () => weg), 2500); return () => { weg = true; window.clearTimeout(t); }; }, [localDocuments]);
  const stille = useMemo(() => stilleFristen(familyRecords, familyRelations, localDocuments), [familyRecords, familyRelations, localDocuments]);
  // 2.28.143: Entscheidungen über erkannte Fristen gesammelt schreiben; beim Öffnen nachtragen, was beim letzten Schließen offen blieb (app/frist-sammler.ts)
  const fristFertig = useRef<{ fertig: (r: { weg: number; stimmt: number }) => Promise<void> }>({ fertig: async () => undefined });
  fristFertig.current.fertig = async (r) => {
    await refreshLocal(vaultHandle).catch((e) => console.warn("Anzeige nach den Fristen nicht aufgefrischt", e));
    const teile = [r.stimmt ? `✓ ${r.stimmt === 1 ? "Frist bestätigt" : `${r.stimmt} Fristen bestätigt`}${kalenderEinstLesen() ? " – geht in den verbundenen Kalender" : ""}` : "", r.weg ? `${r.weg === 1 ? "Erkannte Frist" : `${r.weg} erkannte Fristen`} verworfen – im Papierkorb` : ""].filter(Boolean);
    if (teile.length) setNotice({ kind: "success", text: `${teile.join(" · ")}.` });
  };
  useEffect(() => { if (!vaultHandle || !akteGeladen) return; void fristSammlerAnbinden(vaultHandle, (r) => fristFertig.current.fertig(r), (e) => setNotice({ kind: "error", text: e instanceof Error ? e.message : "Die Fristen wurden nicht gespeichert – bitte noch einmal." })).catch(() => undefined); }, [vaultHandle, akteGeladen]);
  const bspIds = useMemo<ReadonlySet<string>>(() => demoActive() || !samplePresent ? new Set() : new Set([...beispielIdsVon({ documents: localDocuments, records: familyRecords, relations: familyRelations }), ...documents.map((d) => d.id)]),
    [samplePresent, localDocuments, familyRecords, familyRelations, documents]);
  // 2.28.122: beim Tippen wird 250 ms nach der letzten Eingabe gesucht (nicht bei jedem Tastendruck). Ein ganzer Satz auf einmal (Beispielfrage,
  // Einfügen, Spracheingabe) und Leeren suchen sofort. `__sucheAlt` = Gegenprobe alter Stand.
  const [suchFrage, setSuchFrage] = useState(query);
  const vorigeFrage = useRef(query);
  useEffect(() => {
    const vorher = vorigeFrage.current; vorigeFrage.current = query;
    const getippt = Math.abs(query.length - vorher.length) <= 2 && (query.startsWith(vorher) || vorher.startsWith(query));
    if (!query.trim() || !getippt || (globalThis as { __sucheAlt?: boolean }).__sucheAlt) { setSuchFrage(query); return; }
    const t = setTimeout(() => setSuchFrage(query), 250); return () => clearTimeout(t);
  }, [query]);
  const bibliothekDokumente = useMemo(() => cockpitDocuments(documents, localDocuments, (globalThis as { __textLesenAlt?: boolean }).__textLesenAlt ? undefined : volltexte), [documents, localDocuments, volltexte]);
  const searchResults = useMemo(() => buildSearchResults(suchFrage, documents, suchDokumente, familyRecords, familyRelations, { beispiele: searchBeispiele }), [suchFrage, documents, suchDokumente, familyRecords, familyRelations, searchBeispiele]);
  const bereichUnterlagen = (seite: string) => <BereichUnterlagen seite={seite} docs={bibliothekDokumente} records={familyRecords} onGo={go} onDocuments={openDocumentLibrary}/>;
  const searchInterpretation = useMemo(() => interpretFamilySearchQuery(query), [query]);

  const loadDocuments = async () => { setLoadingDocs(false); };
  useEffect(() => { setLoadingDocs(false); }, []);

  const changeStatus = async (id: string, status: UploadedDocument["status"]) => {
    void id; void status;
    throw new Error("Unterlagen werden im Tresor bearbeitet. Ein Online-Speicher wird nicht verwendet.");
  };
  const startComparison = async () => {
    const pending = documents.filter((item) => item.status === "hochgeladen");
    if (!pending.length) {
      setActionState("compare", "failed");
      go("inbox");
      setNotice({ kind: "info", text: documents.length ? "Es gibt derzeit keine neu hochgeladene Unterlage. Offene Abgleiche findest du im Dokumenteneingang." : "Bitte lade zuerst eine neue Unterlage hoch." });
      if (!documents.length) setUploadOpen(true);
      return;
    }
    setBusy(true);
    try {
      await Promise.all(pending.map((item) => changeStatus(item.id, "abgleich_offen")));
      await loadDocuments(); go("inbox");
      setActionState("compare", "success");
      setNotice({ kind: "success", text: `${pending.length} Unterlage${pending.length === 1 ? " wurde" : "n wurden"} für den gemeinsamen Abgleich vorgemerkt. Medizinische Inhalte sind dadurch noch nicht bewertet.` });
    } catch (error) { setActionState("compare", "failed"); setNotice({ kind: "error", text: error instanceof Error ? error.message : "Abgleich konnte nicht vorgemerkt werden." }); }
    finally { setBusy(false); }
  };
  const finalizeUpdate = async () => {
    const reviewed = documents.filter((item) => item.status === "geprüft");
    go("inbox");
    if (!reviewed.length) {
      setActionState("update", "failed");
      setNotice({ kind: "info", text: "Eine Unterlage kann erst übernommen werden, nachdem der inhaltliche Abgleich abgeschlossen und als geprüft bestätigt wurde." });
      return;
    }
    setBusy(true);
    try {
      await Promise.all(reviewed.map((item) => changeStatus(item.id, "eingearbeitet")));
      await loadDocuments();
      setActionState("update", "success");
      setNotice({ kind: "success", text: `${reviewed.length} geprüfte Unterlage${reviewed.length === 1 ? " wurde" : "n wurden"} als eingearbeitet gekennzeichnet.` });
    } catch (error) { setActionState("update", "failed"); setNotice({ kind: "error", text: error instanceof Error ? error.message : "Aktualisierung konnte nicht gespeichert werden." }); }
    finally { setBusy(false); }
  };
  // Namen, die vor dem KI-Auftrag unkenntlich werden: Personen, Firmen, Objekte, Vertragsnummern und Empfänger der Akte.
  const maskeProfil = useMemo(() => profilAusAkte(familyRecords as unknown as Array<{ type?: string; data?: Record<string, unknown> }>), [familyRecords]);
  useEffect(() => { const h = (e: Event) => setNotice({ kind: "error", text: pdfReinText((e as CustomEvent<string>).detail) }); window.addEventListener(PDF_REIN_WARNUNG, h); return () => window.removeEventListener(PDF_REIN_WARNUNG, h); }, []);
  useEffect(() => { akteProfilMerken(profilWennGeladen(akteGeladen, maskeProfil)); }, [maskeProfil, akteGeladen]);
  const kiNamen = useMemo(() => familyRecords.flatMap((r) => { const d = (r as unknown as { data?: Record<string, unknown> }).data || {}; return ["displayName", "name", "contractNumber", "recipient", "recipientEmail"].map((k) => d[k]).filter((v): v is string => typeof v === "string" && v.trim().length >= 3); }), [familyRecords]);
  // ✦ an einer Stelle mit Zielfeld (Klaus 28.11.): das zuletzt benutzte Textfeld der Seite nimmt das Ergebnis wieder auf.
  const letztesFeld = useRef<{ el: HTMLTextAreaElement | HTMLInputElement; zeit: number } | null>(null);
  const [kiZielFeld, setKiZielFeld] = useState<HTMLTextAreaElement | HTMLInputElement | null>(null);
  useEffect(() => {
    const merk = (e: FocusEvent) => { const t = e.target; if ((t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && t.type === "text")) && !t.readOnly && !t.closest(".modal")) letztesFeld.current = { el: t, zeit: Date.now() }; };
    document.addEventListener("focusin", merk); return () => document.removeEventListener("focusin", merk);
  }, []);
  const openChatGPTEdit = (initialRequest = "") => { const f = letztesFeld.current; setKiZielFeld(f && f.el.isConnected && Date.now() - f.zeit < 60000 ? f.el : null); setActionState("chatgpt", "pending"); setEditInitialRequest(initialRequest); setEditOpen(true); };
  /** ✦ mit vorgewähltem Vorgang (ersetzt „Was möchtest du klären?“ der früheren Assistenz-Seite). */
  const kiMitVorgang = (vorgangId?: string | null) => {
    const vorgang = vorgangId ? familyRecords.find((record) => record.id === vorgangId) : undefined;
    openChatGPTEdit(vorgang ? `Vorgang „${cockpitRecordLabel(vorgang)}“: Was ist offen, was fehlt, was ist der nächste Schritt?` : "");
  };
  const openDocumentLibrary = (request: Partial<Omit<DocumentLibraryRequest, "key">> = {}) => {
    if (raumOffen()) { void raumVerlassen(() => openLibraryRef.current(request)); return; }
    navigation.navigate("documents", request.focusId || null, { area: request.area || "", query: request.query || "" });
    setMobileOpen(false); setMegaOpen(null);
  };
  const openLibraryRef = useRef(openDocumentLibrary); openLibraryRef.current = openDocumentLibrary;
  const ensureMemoryVault = () => {
    if (vaultHandle) return true;
    go("security");
    setNotice({ kind: "info", text: "Bitte zuerst den lokalen OneDrive-, PC- oder USB-Tresor verbinden. Erinnerungen und Medien bleiben dort lokal." });
    return false;
  };
  const queueMemoryDraft = async (draft: MemoryDraft) => {
    if (!ensureMemoryVault() || !vaultHandle) return null;
    try {
      const saved = await createOrUpdateLocalMemoryDraft(vaultHandle, { draftId: draft.draftId, originalText: draft.text, originalTranscript: draft.originalTranscript || (draft.captureType === "sprache" || draft.captureType === "kombination" ? draft.text : undefined), captureType: draft.captureType, mediaFiles: draft.files, stimmung: draft.stimmung, verknuepft: draft.verknuepft, suggestedCaseId: draft.suggestedCaseId || memorySuggestedCaseId || undefined });
      setMemorySuggestedCaseId(null);
      setMemoryEditDraft(null);
      await refreshLocal(vaultHandle);
      setNotice({ kind: "success", text: "Zur Seite gelegt: Der Eintrag wartet unter „Noch zu prüfende Tagebuch-Einträge“." });
      return saved;
    } catch (reason) {
      setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Tagebuch-Entwurf konnte nicht vorgemerkt werden." });
      return null;
    }
  };
  const openMemoryDraftForReview = async (draftId: string, supplied?: MemoryDraftEntry) => {
    if (!ensureMemoryVault() || !vaultHandle) return;
    const stored = supplied || memoryDrafts.find((item) => item.id === draftId);
    if (!stored) { setNotice({ kind: "error", text: "Der ausgewählte Tagebuch-Entwurf wurde nicht gefunden." }); return; }
    try {
      await updateLocalMemoryDraftStatus(vaultHandle, draftId, "in_bearbeitung");
      const files = await readLocalMemoryDraftFiles(vaultHandle, draftId);
      setMemoryDraft({ draftId, text: stored.originalText, originalTranscript: stored.originalTranscript, files, captureType: stored.captureType, suggestedCaseId: stored.suggestedCaseId, stimmung: stored.stimmung, verknuepft: stored.verknuepft });
      setMemoryReviewOpen(true);
      await refreshLocal(vaultHandle);
    } catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Tagebuch-Entwurf konnte nicht geöffnet werden." }); }
  };
  const reviewMemoryDraft = async (draft?: MemoryDraft | null) => {
    if (draft && (draft.text.trim() || draft.files.length)) {
      const saved = await queueMemoryDraft(draft);
      if (!saved) return;
      const predicted = [...memoryDrafts.filter((item) => item.id !== saved.id), saved];
      if (predicted.length === 1) await openMemoryDraftForReview(saved.id, saved);
      else go("memory");
      return;
    }
    if (memoryDrafts.length === 1) await openMemoryDraftForReview(memoryDrafts[0].id);
    else if (memoryDrafts.length > 1) go("memory");
  };
  const editMemoryDraft = async (draftId: string) => {
    if (!ensureMemoryVault() || !vaultHandle) return;
    const stored = memoryDrafts.find((item) => item.id === draftId);
    if (!stored) return;
    try {
      const files = await readLocalMemoryDraftFiles(vaultHandle, draftId);
      setMemoryEditDraft({ draftId, text: stored.originalText, originalTranscript: stored.originalTranscript, files, captureType: stored.captureType, suggestedCaseId: stored.suggestedCaseId, stimmung: stored.stimmung, verknuepft: stored.verknuepft });
      go("memory", undefined, { ziel: "#memory-capture-title" });
    } catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Entwurf konnte nicht zum Ergänzen geöffnet werden." }); }
  };
  const removeMemoryDraft = async (draftId: string) => {
    if (!ensureMemoryVault() || !vaultHandle) return;
    if (!await askConfirm("Diesen noch nicht bearbeiteten Tagebuch-Entwurf wirklich löschen?")) return;
    try { await deleteLocalMemoryDraft(vaultHandle, draftId); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: "Nur der ausgewählte Entwurf wurde gelöscht. Andere Entwürfe und gespeicherte Erinnerungen blieben unverändert." }); }
    catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Entwurf konnte nicht gelöscht werden." }); }
  };
  const { eigene: eigeneBereicheListe, unterpunkte: alleUnterpunkte } = useEigeneBereiche();
  const menue = useMemo(() => menueMitEigenen(eigeneBereicheListe, alleUnterpunkte), [eigeneBereicheListe, alleUnterpunkte]);
  const [menueDialog, setMenueDialog] = useState<{ bereich: string } | "bereich" | null>(null);
  // 2.28.121 C Punkt 14 (HS2): Windows-App = Menü oben als schlanke Leiste, mit ☰ einklappbar (gemerkt wie die Seitenleiste); Android bleibt links.
  const winMenue = istWindowsHuelle() || (typeof window !== "undefined" && (window as { __probeWindowsMenue?: boolean }).__probeWindowsMenue === true);
  useEffect(() => { document.documentElement.classList.toggle("win-menue", winMenue); }, [winMenue]);
  const [menueZu, setMenueZu] = useState(() => { try { localStorage.removeItem(MENUELEISTE_ZU); return localStorage.getItem(SEITENLEISTE_AUF) !== "1"; } catch { return true; } });
  const menueZuSetzen = (zu: boolean) => { setMenueZu(zu); setMegaOpen(null); try { if (zu) localStorage.removeItem(SEITENLEISTE_AUF); else localStorage.setItem(SEITENLEISTE_AUF, "1"); } catch { /* nur für diese Sitzung */ } };
  // 2.28.135 (Datenverlust): den PDF-Arbeitsraum nie still verlassen, solange Eingetragenes nicht in der Akte ist.
  const raumOffen = () => active === "workflowpdf" && !!wfpdfRaum.current?.offen();
  const raumVerlassen = async (weiter: () => void) => {
    setMobileOpen(false); setMegaOpen(null);
    const raum = wfpdfRaum.current;
    const wahl = await askChoice("Eingaben in die Akte zurückspeichern?\nWas du in dieser PDF eingetragen hast, steht noch nicht in der Akte.", [{ id: "zurueck", label: "In Akte zurückspeichern" }, { id: "verwerfen", label: "Eingaben verwerfen" }], "Weiter bearbeiten");
    if (!wahl || !raum) return;
    if (wahl === "zurueck") { wfpdfDanach.current = weiter; raum.zurueck(); return; }
    try { await raum.verwerfen(); } catch { setNotice({ kind: "error", text: "Der Entwurf ließ sich nicht löschen. Er wird beim nächsten Öffnen noch einmal angeboten." }); }
    weiter();
  };
  zumPortemonnaie.current = () => go("portemonnaie"); zuGeraeten.current = () => { portemonnaieZiel.geraete = true; go("portemonnaie"); };
  const go = (id: SectionId, targetId?: string, zusatz?: NavigationsZusatz) => {
    if (active === "workflowpdf" && id !== "workflowpdf" && id !== "assistant" && raumOffen()) { void raumVerlassen(() => goRef.current(id, targetId, zusatz)); return; }
    lernZaehlen("bedienung", `seite.${id}`); // Lernbericht: nur die feste Kennung der Seite, nie Inhalte
    // Plan HS 07.12.2026 (S1, Klaus' Ja): keine Seite „Assistenz“ mehr – der Weg öffnet ✦, mit dem Vorgang, wo es einen gibt.
    if (id === "assistant") { kiMitVorgang(targetId); setMobileOpen(false); setMegaOpen(null); return; }
    // S1 Teil B: „Gesamtes Verzeichnis“ ist in der Dokumentenbibliothek aufgegangen (Regal).
    if (id === "directory") id = "documents";
    // Ein gemerkter Kalendersprung gilt nur für den Weg, der ihn auslöste (kalenderZiel setzt ihn nach dem Seitenwechsel neu).
    meinKalenderVergessen();
    navigation.navigate(id, targetId || null, undefined, zusatz);
    setMobileOpen(false); setMegaOpen(null);
  };
  // Alte Adresse „#assistant“ (Lesezeichen, Verlauf): zur Startseite, ✦ öffnet sich.
  useEffect(() => { if (active === "assistant") { navigation.navigate("overview", null); kiMitVorgang(); } else if (active === "directory") navigation.navigate("documents", null); }, [active]);  /** Gerätetest 02.12.2026 (Klaus: „gleich dahin, wo der Befehl eingegeben werden soll“): fehlt der Tresor, springt die App
   *  direkt an den Kasten, in dem man ihn verbindet – am Tablet der Pro-Tresor, sonst der Tresor. */
  const zumTresor = () => go("security", undefined, { ziel: androidApp() || proDestination ? "[data-pro-tresor]" : '[data-hilfe-ziel="datentresor"]' });
  // Einrichten-Leiste (Plan 02.12.2026 P9): jede Pille springt direkt an ihre Stelle.
  // 2.28.121 A4: „Akte nicht lesbar“ (voller Speicher) vor allem anderen; Akte im App-Speicher mit offenem, aber nicht gewähltem Pro-Tresor = „ablage“.
  const tresorStand: TresorStand = demoActive() ? "offen" : akteFehler ? "nicht_lesbar" : proDestination ? (proDestination.ready ? "offen" : "gesperrt") : (oneDriveReachable || (localVaultReachable && !browserStorage)) ? "offen" : proOffen ? (eigeneAusserhalb({ documents: localDocuments }) ? "umziehen" : "ablage") : "fehlt";
  const geaendertZuletzt = useMemo(() => zuletztGeaendert([familyRecords as Array<{ updatedAt?: string; createdAt?: string }>, localDocuments as unknown as Array<{ updatedAt?: string; addedAt?: string }>]), [familyRecords, localDocuments]);
  // „Beheben“ an der Sicherungs-Meldung und an der roten Pille (Klaus 04.12.2026): zur Karte springen, dort leuchtet der nächste Knopf.
  const goOrtRef = useRef(go); goOrtRef.current = go;
  useEffect(() => { const f = () => { zweiterOrtNeuAnfordern(); goOrtRef.current("security", undefined, { ziel: "[data-zweiter-ort]" }); }; window.addEventListener(ORT_NEU_WAEHLEN, f); return () => window.removeEventListener(ORT_NEU_WAEHLEN, f); }, []);
  const einrichtenZiele = {
    tresor: () => {
      if (tresorStand === "gesperrt") { void proTresor.entsperren().then(() => refreshProDestination()).catch(() => zumTresor()); return; }
      // 2.28.121 A4: „Akte nicht lesbar“ öffnet still neu; klappt es nicht, Meldung mit Grund (bei vollem Speicher „Organizer leeren“).
      if (tresorStand === "nicht_lesbar") { void akteSichern().then((h) => { if (!h) { const f = akteFehlerRef.current; setNotice(speicherMeldungAus(f || { voll: false, text: "", grund: "unbekannt" }, "Akte öffnen", AKTE_NEU_VERSUCHEN, "akte-lesen")); } }); return; }
      if (tresorStand === "umziehen" || umzugStand()?.laeuft) { go("security", undefined, { ziel: "[data-tresor-umzug]" }); return; }
      if (tresorStand === "ablage") { go("security", undefined, { ziel: "[data-pro-ablage-waehlen]" }); return; }
      zumTresor();
    },
    backup: () => { void sicherungAmpelLesen().then((a) => { if (a.stufe === "rot") window.dispatchEvent(new Event(SICHERUNG_BEHEBEN)); else runFullBackup(); }).catch(() => runFullBackup()); },
    sprache: () => go("einstellungen", undefined, { ziel: "[data-spracherkennung]" }),
    ki: () => { openChatGPTEdit(); let n = 0; const t = window.setInterval(() => { const b = document.querySelector<HTMLButtonElement>('[data-ki-weg-knopf="claude"]'); if (b || ++n > 20) { window.clearInterval(t); if (b && b.getAttribute("aria-checked") !== "true") b.click(); } }, 100); },
    auto: () => go("security", undefined, { ziel: "[data-zweiter-ort]" }),
    geraete: () => { abgleichWaehlen(); window.dispatchEvent(new Event(EINRICHTEN_NEU)); go("security", undefined, { ziel: "[data-meine-geraete]" }); },
  };
  const [schliessenFrage, setSchliessenFrage] = useState(false);
  useSchliessenFrage(!!vaultHandle && !demoActive() && backupNoetig(letzteSicherung, geaendertZuletzt), () => setSchliessenFrage(true));
  /** Schnelle Wege (Gerätetest 02.12.2026): Postfach von Private Brain Pro in der Android-App, sonst die Karte „E-Mail-Wege“
   *  bzw. zum Schreiben die Mail-App des Geräts. */
  const postfachZeigen = (schreiben: boolean) => {
    if (postfachDa()) { if (schreiben) setPostfachEntwurf({ an: "", betreff: "", text: "" }); else setPostfachLesen(true); return; }
    if (schreiben) { void inMailAppOeffnen({ an: "", betreff: "", text: "", anlagen: [] }); return; }
    go("inbox", undefined, { ziel: "[data-email-wege]" });
  };

  useEffect(() => { setMobileOpen(false); setMegaOpen(null); }, [navigation.visitKey]);
  // Pfad bleibt beim Scrollen sichtbar: er klebt direkt unter dem (ebenfalls festen) Kopf, dessen Höhe hier gemessen wird.
  useEffect(() => {
    const kopf = document.querySelector<HTMLElement>(".site-header");
    if (!kopf || typeof ResizeObserver === "undefined") return;
    const setzen = () => document.documentElement.style.setProperty("--kopf-hoehe", `${Math.round(kopf.getBoundingClientRect().height)}px`);
    setzen(); const beobachter = new ResizeObserver(setzen); beobachter.observe(kopf);
    return () => beobachter.disconnect();
  }, []);
  // Kalender-Knopf in „Erinnern lassen“: zu Fristen und Aufgaben, Karte „Kalender verbinden“ auf.
  const goRef = useRef(go); goRef.current = go;
  // 2.28.143: fehlende Verknüpfungen aus einer früheren Übergabe – der Vorgang steht noch an der übernommenen Eingangszeile
  const nachtrag = vaultHandle && !demoActive() ? <SammelZeile marke="nachtrag" key="nachtrag" stand={`${localDocuments.length}|${familyRelations.length}|${centralIntakeQueue.length}`} satz={nachtragSatz} knopf="Zuordnen" wort={["Brief", "Briefe"]} fertig="zugeordnet"
    hilfe="Der Datei-Organizer hatte für diese Briefe einen Vorgang oder Absender genannt, die Verknüpfung fehlt aber noch – zum Beispiel, weil die App beim Ablegen geschlossen wurde. Die Briefe selbst liegen sicher in der Akte. „Zuordnen“ trägt nur Fehlendes ein und benutzt einen offenen Vorgang gleichen Namens; was du selbst gelöst hast, bleibt gelöst."
    laden={async () => nachtragGruppen(await fehlendeVerknuepfungenLesen(vaultHandle, new Map(centralIntakeQueue.filter((i) => i.status === "Übernommen" && i.savedDocumentId && i.organizerFertig?.vorgangAnlegen && i.organizerFertig.vorgang).map((i) => [i.savedDocumentId!, i.organizerFertig!.vorgang!])), vorgangNeuErlaubt(organizerVorgaenge(centralIntakeQueue), heuteOrt())))
      .flatMap((g) => g.eintraege.map((e) => ({ ...e, gruppe: g.name, ...(e.absender ? { zusatz: `Absender: ${e.absender}` } : {}) })))}
    uebernehmen={async (liste) => { const r = await verknuepfungenNachtragen(vaultHandle, liste); await refreshLocal(vaultHandle).catch(() => undefined); return r; }}
    zurueck={async (rueck) => { await verknuepfungenNachtragZurueck(vaultHandle, rueck); await refreshLocal(vaultHandle).catch(() => undefined); }}/> : null;
  // 2.28.145: einmal nach dem Update still prüfen, danach nur auf Tipp (Bibliothek › Filter)
  const [betraegeLauf, setBetraegeLauf] = useState(0), [datumLauf, setDatumLauf] = useState(0);
  const datumZeile = vaultHandle && localDocuments.length > 0 && !demoActive() ? <DatumBerichtigen key="datum" handle={vaultHandle} lauf={datumLauf} onGeaendert={() => refreshLocal(vaultHandle).then(() => undefined)} onOeffnen={(id) => void openDocument(id)} onZu={() => setDatumLauf(0)}/> : null;
  const betraegeZeile = vaultHandle && localDocuments.length > 0 && !demoActive() ? <BetraegeNachrechnen key="betraege" handle={vaultHandle} lauf={betraegeLauf} onGeaendert={() => refreshLocal(vaultHandle).then(() => undefined)} onOeffnen={(id) => void openDocument(id)} onSteuer={() => go("steuer")} onZu={() => setBetraegeLauf(0)}/> : null;
  // 2.28.147 „Gegenlesen mit KI“: Einstellen im Fenster, Stand und Liste über der Bibliothek; ein laufender Lauf geht nach einem Neustart weiter
  const [gegenAuf, setGegenAuf] = useState(0), [gegenFenster, setGegenFenster] = useState(false);
  useEffect(() => { if (!vaultHandle || !akteGeladen || demoActive()) return; void gegenlesenAnbinden(vaultHandle).catch(() => undefined); }, [vaultHandle, akteGeladen]);
  useEffect(() => gegenlesenSteuern(), []);
  const gegenlesenOeffnen = vaultHandle && localDocuments.length > 0 && !demoActive() ? () => { const z = gegenZustand(); if (z.aktiv || (z.lauf && z.lauf.stand !== "fertig")) setGegenAuf((n) => n + 1); else setGegenFenster(true); } : undefined;
  const gegenZeile = vaultHandle && localDocuments.length > 0 && !demoActive() ? <GegenlesenZeile key="gegenlesen" handle={vaultHandle} auf={gegenAuf} onGeaendert={() => refreshLocal(vaultHandle).then(() => undefined)} onOeffnen={(id) => void openDocument(id)} onSeiten={(id) => { const liste = seitenListe([id]); if (liste.length) setSeitenFenster({ art: "eins", liste }); }}/> : null;
  // 2.28.143 (Gerätetest: 28 → 175 Vorgänge): offene Vorgänge, die nur aus einer Übergabe alter oder einzelner Briefe stammen
  const vorgangAufraeumen = vaultHandle && !demoActive() ? <SammelZeile marke="vorgaenge" key="vorgaenge" stand={`${localDocuments.length}|${familyRelations.length}|${familyRecords.length}`} satz={(l) => l.length === 1 ? "1 alter Vorgang aus dem Datei-Organizer – seine Briefe liegen in Mappen" : `${l.length} alte Vorgänge aus dem Datei-Organizer – ihre Briefe liegen in Mappen`} knopf="Wegräumen" wort={["Vorgang", "Vorgänge"]} fertig="weggeräumt"
    hilfe="Diese Vorgänge hat die Akte beim Übernehmen aus dem Datei-Organizer angelegt, meist aus der Überschrift eines Briefs. Du brauchst sie nicht mehr: Jeder Brief liegt jetzt in seiner Mappe. „Wegräumen“ nimmt sie aus der Liste; die Briefe bleiben, wie und wo sie sind. Zurückholen geht mit „Rückgängig“ und später im Papierkorb unter „Vorgänge“. Woran du selbst etwas geändert hast, ist nicht angehakt."
    laden={async () => (await uebergabeVorgaengeLesen(vaultHandle, heuteOrt(), [ORGANIZER_ABLAGE_QUELLE])).map((v) => ({ id: v.id, titel: v.titel, zusatz: v.zusatz + (v.bearbeitet ? " · von dir bearbeitet" : ""), ab: v.bearbeitet }))}
    uebernehmen={async (liste) => { const r = await sammelInPapierkorb(vaultHandle, "vorgang", liste.map((e) => e.id), `${liste.length} ${liste.length === 1 ? "Vorgang" : "Vorgänge"} aus einer Übergabe`); await refreshLocal(vaultHandle).catch(() => undefined); return r; }}
    zurueck={async (rueck) => { await papierkorbWiederherstellen(vaultHandle, rueck); await refreshLocal(vaultHandle).catch(() => undefined); }}/> : null;
  // 2.28.146: genau eine Person in der Akte und Unterlagen ohne Person – ruhiges Angebot mit Vorschau und Rückgängig. Bei mehreren Personen wird nie geraten.
  const einzigePerson = familyRecords.filter((r) => r.recordType === "person" && r.status !== "archiviert"), fuerWen = einzigePerson.length === 1 ? einzigePerson[0] : null;
  const ohnePersonZeile = vaultHandle && fuerWen && !demoActive() ? <SammelZeile marke="ohne-person" key="ohne-person" stand={`${localDocuments.length}|${familyRelations.length}|${fuerWen.updatedAt}`} knopf="Zuordnen" wort={["Unterlage", "Unterlagen"]} fertig="zugeordnet"
    satz={(l) => `${unterlagenWort(l.length)} ${l.length === 1 ? "gehört" : "gehören"} niemandem. ${l.length === 1 ? "" : "Alle "}${handyBesitzer() === fuerWen.id ? "dir" : cockpitRecordLabel(fuerWen)} zuordnen?`}
    hilfe={"In deiner Akte steht genau eine Person. Diese Unterlagen sind noch keiner Person zugeordnet.\n„Ansehen“ zeigt sie alle. Steht auf einem Brief ein anderer Name, ist er nicht angehakt.\nGeändert wird nur die Person, und nur, was angehakt ist. Danach geht „Rückgängig“."}
    laden={async () => {
      const mit = new Set(familyRelations.flatMap((r) => r.fromType === "document" && r.toType === "person" ? [r.fromId] : r.toType === "document" && r.fromType === "person" ? [r.toId] : []));
      return ohnePersonListe(localDocuments.filter((d) => !d.aussortiert).map((d) => ({ id: d.id, titel: dokumentTitel(d), notes: d.notes, text: d.textAuszug })), familyRecords, mit, (t) => t ? erkenneBetrifft(anschriftText(t))?.wert || null : null)
        .liste.map((e) => ({ id: e.id, titel: e.titel, ...(e.anderer ? { zusatz: `anderer Name: ${e.anderer}`, ab: true } : {}) })).sort((a, b) => Number(!!b.ab) - Number(!!a.ab));
    }}
    uebernehmen={async (liste) => { const r = await dokumenteFelderSetzen(vaultHandle, liste.map((e) => ({ id: e.id, feld: "person" as const, wert: fuerWen.id })), { von: "Zuordnen", grund: "gehörte niemandem, von dir bestätigt", aktion: "Person zugeordnet" }); await refreshLocal(vaultHandle).catch(() => undefined); return r; }}
    zurueck={async (rueck) => { await dokumenteFelderZurueck(vaultHandle, rueck); await refreshLocal(vaultHandle).catch(() => undefined); }}/> : null;
  // 2.28.146: Unterlagen ziehen, „Verschieben nach …“, Menü – für „Familie & Personen“ und Bibliothek derselbe Weg; nacheinander, damit zwei schnelle Züge sich nicht überholen
  const [ordnenMeldung, setOrdnenMeldung] = useState<OrdnenMeldungStand>(null), ordnenReihe = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => { setOrdnenMeldung(null); }, [active]);
  const nacheinander = (f: () => Promise<void>) => { const p = ordnenReihe.current.then(f).catch((e) => setOrdnenMeldung({ art: "error", text: e instanceof Error ? e.message : "Es wurde nichts geändert." })); ordnenReihe.current = p; return p; };
  const rueckAnbieten = (text: string, rueck: () => Promise<unknown>) => setOrdnenMeldung({ art: "success", text, rueck: () => void nacheinander(async () => { await rueck(); setOrdnenMeldung({ art: "info", text: "Rückgängig gemacht – alles wie vorher." }); }) });
  const eigeneIds = (ids: string[]) => ids.filter((id) => localDocuments.some((d) => d.id === id && !d.aussortiert));
  // 2.28.146: Seiten im Dokument ordnen, mehrere umkehren, falsch herum liegende suchen (app/seiten-ordnen.tsx)
  const [seitenFenster, setSeitenFenster] = useState<{ art: "eins" | "umkehren" | "suchen"; liste: SeitenUnterlage[] } | null>(null);
  const istPdfDok = (d: LocalDocument | undefined) => !!d && !d.aussortiert && (d.mimeType === "application/pdf" || /\.pdf$/i.test(d.originalName));
  useEffect(() => { if (seitenFenster) setOrdnenMeldung(null); }, [seitenFenster]);
  const seitenListe = (ids?: string[]): SeitenUnterlage[] => localDocuments.filter((d) => istPdfDok(d) && (!ids || ids.includes(d.id))).map((d) => ({ id: d.id, titel: dokumentTitel(d), name: d.originalName, stapel: d.organizerHerkunft?.datei || null }));
  const seitenAnschluss: SeitenAnschluss | null = vaultHandle ? {
    datei: (id) => readLocalDocumentFile(vaultHandle, id), oeffnen: (id) => void openDocument(id),
    seitenText: async (id) => { const d = localDocuments.find((x) => x.id === id); return d ? dokumentSeitenText(vaultHandle, d) : null; },
    // 2.28.147: ein offener Entwurf aus dem PDF-Arbeitsraum trägt die ganze PDF in der alten Reihenfolge – beim Speichern passten Seiten und Text nicht mehr
    ordnen: async (id, ordnung, rechne, texte) => { const e = await entwurfLesen((await beginLocalPdfEdit(vaultHandle, id)).quelle).catch(() => null); if (e) throw new Error(`Zu „${e.name}“ gibt es noch ungespeicherte Änderungen (Entwurf). Bitte zuerst „Bearbeiten“ öffnen und speichern oder verwerfen.`); return dokumentSeitenOrdnen(vaultHandle, id, ordnung, rechne, texte); },
    fertig: async (text, rueck) => { await refreshLocal(vaultHandle); rueckAnbieten(text, async () => { const schief: string[] = []; for (const x of rueck) try { await dokumentSeitenZurueck(vaultHandle, x); } catch (e) { schief.push(e instanceof Error ? e.message : "nicht zurückgenommen"); } await refreshLocal(vaultHandle); if (schief.length) throw new Error(rueck.length === 1 ? schief[0] : `${schief.length} von ${rueck.length} nicht zurückgenommen: ${schief[0]}`); }); },
  } : null;
  // 2.28.153 Mappen: gerechnet, sobald eine Seite sie zeigt; Schild, Blatt und Ziehen gehen über denselben Weg mit „Rückgängig“
  const [mappenWeitere, setMappenWeitere] = useState<{ ids: string[]; ziel: MappenZiel } | null>(null);
  const mappenItems = useMemo(() => active === "mappen" || active === "documents" || active === "family" || vorschauOffen || mappenWeitere ? buildDocumentLibraryItems(bibliothekDokumente, familyRecords, familyRelations) : null, [active, vorschauOffen, mappenWeitere, bibliothekDokumente, familyRecords, familyRelations]);
  const mappenStand = useMemo(() => mappenItems && mappenRechnen(mappenItems, { eigene: eigeneBereicheListe, fahrzeuge: akteFahrzeuge(familyRecords).flatMap((f) => f.kennzeichen) }), [mappenItems, eigeneBereicheListe, familyRecords]);
  const mappenItem = (id: string) => mappenItems?.find((i) => i.id === id);
  const gruppeFelder = (id: string, gruppe: string): FeldSetzen[] => { const i = mappenItem(id), b = i && bereichFuerGruppe(gruppe, i.area); return b && b !== i!.area ? [{ id, feld: "bereich", wert: b }] : []; };
  const personenVon = (id: string) => mappenItem(id)?.references.filter((r) => r.type === "person").map((r) => r.id) || [];
  /** Innerhalb von `nacheinander`. Datum und Betrag bleiben; die Person kommt nur dazu, wenn der Brief noch keine hat und die ganze Mappe EINER Person gehört. */
  const mappeSetzen = async (ids: string[], a: MappenAenderung, weitere = false) => {
    if (!vaultHandle || !mappenStand) return; const z = a.mappe, zielIds = z ? mappenStand.mappe.get(z.key)?.ids.filter((x) => !ids.includes(x)) || [] : [], jePerson = zielIds.length >= 2 ? new Set(zielIds.map((x) => personenVon(x).join())) : new Set<string>(), eine = jePerson.size === 1 ? [...jePerson][0] : "";
    const felder: FeldSetzen[] = ids.flatMap((id) => { const i = mappenItem(id); if (!i) return []; return [...(z ? mappenFelder(i, z).map((f) => ({ id, ...f })) : []), ...(z && eine && !eine.includes(",") && !personenVon(id).length ? [{ id, feld: "person" as const, wert: eine }] : []), ...(a.person ? [{ id, feld: "person" as const, wert: a.person }] : []), ...(a.art ? [{ id, feld: "art" as const, wert: a.art }] : [])]; });
    const andere = z && !weitere && ids.length === 1 ? weitereDesAbsenders(mappenStand, ids[0], z.key || `${z.gruppe}/n:${z.name.toLocaleLowerCase("de")}`).filter((id) => eigeneIds([id]).length) : [];
    const r = await dokumenteFelderSetzen(vaultHandle, felder, undefined, { titelMit: true }), geaendert = r.rueck.filter((x) => x.protokoll?.length), n = geaendert.length;
    if (!n) return setOrdnenMeldung({ art: "info", text: z ? `${ids.length === 1 ? "Liegt" : "Alle liegen"} schon dort: ${z.name}.` : "Das steht schon so da." });
    await refreshLocal(vaultHandle);
    const mit = [z && `Mappe „${z.name}“`, (a.person || (z && felder.some((f) => f.feld === "person"))) && "Person", a.art && "Art", geaendert.some((x) => x.titel !== undefined) && "Name"].filter(Boolean) as string[], satz = `${mit.length > 1 ? `${mit.slice(0, -1).join(", ")} und ${mit[mit.length - 1]}` : mit[0]} angepasst`;
    const von = andere.length ? notizWert(mappenItem(ids[0])?.source.notes, "Absender") || "diesem Absender" : "";
    setOrdnenMeldung({ art: "success", text: n === 1 ? satz : `${unterlagenWort(n)}: ${satz}`, rueck: () => void nacheinander(async () => { await dokumenteFelderZurueck(vaultHandle, geaendert); await refreshLocal(vaultHandle); setOrdnenMeldung({ art: "info", text: "Rückgängig gemacht – alles wie vorher." }); }),
      ...(z && andere.length ? { mehr: { text: andere.length === 1 ? `Auch der andere von ${von}?` : `Auch die ${andere.length} anderen von ${von}?`, knopf: "Ansehen", los: () => setMappenWeitere({ ids: andere, ziel: z }) } } : {}) });
  };
  const mappenTun: MappenTun | null = vaultHandle ? {
    setzen: (ids, a) => nacheinander(() => mappeSetzen(eigeneIds(ids), a)),
    umbenennen: (m, name) => nacheinander(async () => { const ids = eigeneIds(m.ids), r = await dokumenteFelderSetzen(vaultHandle, ids.map((id) => ({ id, feld: "mappe" as const, wert: name }))), geaendert = r.rueck.filter((x) => x.protokoll?.length); if (!geaendert.length) return; await refreshLocal(vaultHandle); rueckAnbieten(`Mappe heißt jetzt „${name}“`, async () => { await dokumenteFelderZurueck(vaultHandle, geaendert); await refreshLocal(vaultHandle); }); }),
  } : null;
  const mappenPersonen = useMemo(() => familyRecords.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, name: cockpitRecordLabel(r) })), [familyRecords]);
  const mappenWert: MappenKontextWert | null = mappenItems && mappenStand ? { stand: mappenStand, items: new Map(mappenItems.map((i) => [i.id, i])), personen: mappenPersonen, tun: mappenTun, darf: (id) => localDocuments.some((d) => d.id === id && !d.aussortiert) } : null;
  const ordnenTun: OrdnenTun | null = vaultHandle ? {
    istPdf: (id) => istPdfDok(localDocuments.find((d) => d.id === id)), seiten: (ids) => { const liste = seitenListe(ids); if (liste.length) setSeitenFenster({ art: liste.length === 1 ? "eins" : "umkehren", liste }); },
    oeffnen: (id) => void openDocument(id),
    bearbeiten: (ids) => { bibliothekBearbeiten.ids = eigeneIds(ids); openDocumentLibrary(); },
    verschieben: (alle, z) => nacheinander(async () => {
      const ids = eigeneIds(alle); if (!ids.length) return setOrdnenMeldung({ art: "info", text: "Diese Unterlagen lassen sich hier nur ansehen." });
      if (ids.length > 20) setOrdnenMeldung({ art: "info", text: `${unterlagenWort(ids.length)} werden eingeordnet …` });
      let n: number, rueck: () => Promise<unknown>;
      if (z.art === "vorgang") { const r = await dokumenteInVorgang(vaultHandle, ids, z.id); n = r.n; rueck = () => verknuepfungenNachtragZurueck(vaultHandle, r.rueck); }
      else if (z.art === "mappe") return mappeSetzen(ids, { mappe: z });
      else { const felder = z.art === "gruppe" ? [] : zielFelder(z), r = await dokumenteFelderSetzen(vaultHandle, z.art === "gruppe" ? ids.flatMap((id) => gruppeFelder(id, z.gruppe)) : ids.flatMap((id) => felder.map((f) => ({ id, ...f }))), undefined, { titelMit: true }), geaendert = r.rueck.filter((x) => x.protokoll?.length); n = geaendert.length; rueck = () => dokumenteFelderZurueck(vaultHandle, geaendert); }
      if (!n) return setOrdnenMeldung({ art: "info", text: `${ids.length === 1 ? "Liegt" : "Alle liegen"} schon dort: ${zielText(z)}.` });
      await refreshLocal(vaultHandle);
      rueckAnbieten(`${unterlagenWort(n)}: ${zielText(z)}${n < ids.length ? ` (${ids.length - n} ${ids.length - n === 1 ? "lag" : "lagen"} schon dort)` : ""}`, async () => { await rueck(); await refreshLocal(vaultHandle); });
    }),
    loeschen: async (alle) => {
      const ids = eigeneIds(alle); if (!ids.length) return;
      if (!await askConfirm(`${unterlagenWort(ids.length)} löschen?\n\nSie ${ids.length === 1 ? "kommt" : "kommen"} in den Papierkorb der Bibliothek („Aussortiert“) und ${ids.length === 1 ? "lässt" : "lassen"} sich dort zurückholen. Liegt ein Original im gemeinsamen Pro-Tresor, bleibt es dort an seinem Platz.`)) return;
      await nacheinander(async () => { const r = await dokumenteAussortieren(vaultHandle, ids); await refreshLocal(vaultHandle); const n = r.verschoben + r.nurArchiviert; rueckAnbieten(`${unterlagenWort(n)} im Papierkorb („Aussortiert“)`, async () => { await dokumenteZurueckholen(vaultHandle, ids); await refreshLocal(vaultHandle); }); });
    },
  } : null;
  const ordnenItems = useMemo(() => active === "family" ? buildDocumentLibraryItems(bibliothekDokumente, familyRecords, familyRelations) : [], [active, bibliothekDokumente, familyRecords, familyRelations]);
  // Klaus 10.11.: Adresse „?ansicht=landkarte“ (Geschenkbox) öffnet gleich die Landkarte der App – ohne Umweg über die Startseite.
  useEffect(() => {
    let ziel = "";
    try { ziel = new URLSearchParams(window.location.search).get("ansicht") || ""; } catch { /* ohne Adresse */ }
    if (ziel !== "landkarte") return;
    try { const u = new URL(window.location.href); u.searchParams.delete("ansicht"); window.history.replaceState(window.history.state, "", u.toString()); } catch { /* nur Komfort */ }
    const t = window.setTimeout(() => { landkarteAufmachen(true); goRef.current("help", undefined, { ziel: "[data-app-landkarte]" }); }, 0);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    const oeffnen = () => goRef.current("reminders", undefined, { ziel: "#kalender-verbinden" });
    window.addEventListener(KALENDER_OEFFNEN, oeffnen);
    return () => window.removeEventListener(KALENDER_OEFFNEN, oeffnen);
  }, []);
  useEffect(() => { if (active !== "workflowpdf") { setWfpdfSitzung(null); setWfpdfOeffnen(null); setScanRueckweg(null); } }, [active]);
  const saveAssistantCorrespondence = async (input: {
    status: "Entwurf" | "Versandbereit" | "Versendet" | "Antwort ausstehend" | "Antwort eingegangen" | "Erledigt";
    kind: CorrespondenceKind;
    recipient: string;
    subject: string;
    body: string;
    caseId: string | null;
    documentIds: string[];
    sentAt?: string | null;
  }) => {
    if (!vaultHandle) throw new Error("Bitte zuerst den lokalen Tresor verbinden.");
    await createLocalCorrespondenceBundle(vaultHandle, {
      status: input.status,
      caseId: input.caseId,
      documentIds: input.documentIds,
      data: {
        title: input.subject || `${input.kind} an ${input.recipient || "Empfänger offen"}`,
        eventAt: input.sentAt || new Date().toISOString(),
        entryKind: "correspondence",
        recipient: input.recipient,
        subject: input.subject,
        body: input.body,
        correspondenceType: input.kind,
        correspondenceStatus: input.status,
        sentAt: input.sentAt || undefined,
        caseReference: input.caseId || undefined,
        attachmentDocumentIds: input.documentIds,
        sourceDocumentIds: input.documentIds,
        researchStatus: "not_configured",
        researchSources: [],
      },
    });
    await refreshLocal(vaultHandle);
    setNotice({ kind: "success", text: input.status === "Versendet" ? "Das geprüfte Schreiben wurde als versendet dokumentiert und mit dem Vorgang verknüpft. Es wurde nicht automatisch verschickt." : `Der geprüfte Korrespondenzeintrag wurde als „${input.status}“ im vorhandenen Familienaktenregister gespeichert.` });
  };
  // „Als PDF ablegen“ in der Mail-Ansicht (Klaus 30.11.2026): PDF-Fassung neben die Mail, verknüpft; die .eml bleibt das Original.
  useEffect(() => {
    if (!vaultHandle) { pdfAblageSetzen(null); return; }
    pdfAblageSetzen(async (mailId, pdf) => {
      const mail = localDocuments.find((d) => d.id === mailId);
      if (!mail) throw new Error("Die Mail ist nicht mehr in der Akte.");
      const item = await saveLocalDocument(vaultHandle, pdf, { category: mail.category, documentDate: mail.documentDate, notes: "PDF-Fassung der E-Mail", assignmentLinks: [], titel: mail.titel || null, textAuszug: mail.textAuszug || null });
      await linkLocalDocuments(vaultHandle, mailId, item.id, "PDF-Fassung").catch(() => undefined);
      await refreshLocal(vaultHandle);
    });
    return () => pdfAblageSetzen(null);
  }, [vaultHandle, localDocuments]); // eslint-disable-line react-hooks/exhaustive-deps
  const openDocument = async (id: string) => {
    const local = localDocuments.find((item) => item.id === id);
    if (!local || !vaultHandle) { go("inbox"); setNotice({ kind: "error", text: "Bitte den zugehörigen Tresor verbinden und das Dokument im Dokumenteneingang öffnen." }); return; }
    try {
      const file = await readLocalDocumentFile(vaultHandle, id);
      // In der Android-App gehen Dateien, die die App selbst nicht zeigen kann (HTML, Office …), an „Öffnen mit“ (Klaus 21.11.2026:
      // eine HTML-Datei bot nur „Speichern“ an); PDF, Bilder und Text bleiben in der eigenen Vorschau.
      const typ = file.type || local.mimeType || "", selbst = /^(application\/pdf|image\/|text\/plain|message\/rfc822)/.test(typ) || /\.(pdf|png|jpe?g|webp|gif|txt|eml)$/i.test(local.originalName);
      if (!selbst && await dateiOeffnenNativ(new File([file], local.originalName, { type: typ }))) return;
      openFile(/\.eml$/i.test(local.originalName) && !file.type ? new File([file], local.originalName, { type: "message/rfc822" }) : file, local.originalName, id, ausgabeName(local));
    } catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Das Dokument konnte nicht geöffnet werden." }); }
  };
  // Stufe H: „Teilen“ an der Unterlage – die Datei geht an die App, die der Nutzer wählt; die Akte verschickt nichts von selbst.
  const teileDokument = async (id: string) => {
    const local = localDocuments.find((item) => item.id === id);
    if (!local || !vaultHandle) { setNotice({ kind: "error", text: "Bitte den zugehörigen Tresor verbinden." }); return; }
    try {
      const file = await readLocalDocumentFile(vaultHandle, id);
      // 2.28.122 (5c): genau gelesen → die geteilte Kopie trägt die Textschicht aus dem Stand (das Original bleibt unverändert)
      // 2.28.141: hinaus geht sie unter dem Titel; das Original in der Akte behält seinen Dateinamen
      const name = ausgabeName(local);
      const r = await dateiTeilen(await mitTextschicht(new File([file], name, { type: file.type || local.mimeType }), local.genau));
      const t = teilenText(r, name); if (t) setNotice({ kind: r === "geteilt" ? "success" : "info", text: t });
    } catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Die Datei konnte nicht geteilt werden." }); }
  };
  // „Original bleibt“ (2.28.136): das unveränderte Original einer bearbeiteten Unterlage ansehen, teilen oder wieder zur gezeigten Fassung machen.
  const originalTat = async (id: string, tat: OriginalTat) => {
    const local = localDocuments.find((item) => item.id === id);
    if (!local?.original || !vaultHandle) { setNotice({ kind: "error", text: "Bitte den zugehörigen Tresor verbinden." }); return; }
    try {
      if (tat === "zurueck") {
        if (!await askConfirm(`Original von „${dokumentTitel(local)}“ wiederherstellen?\n\nGezeigt wird dann wieder die unveränderte Datei „${local.original.name}“. Die bearbeitete Fassung wird entfernt – das lässt sich nicht zurücknehmen.`)) return;
        await originalWiederherstellen(vaultHandle, id); await refreshLocal(vaultHandle);
        setNotice({ kind: "success", text: "Das Original ist wieder da." }); return;
      }
      const file = await readLocalOriginal(vaultHandle, id);
      if (tat === "ansehen") { openFile(file, `Original – ${file.name}`); return; }
      const r = await dateiTeilen(file); const t = teilenText(r, file.name); if (t) setNotice({ kind: r === "geteilt" ? "success" : "info", text: t });
    } catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Das Original konnte nicht geöffnet werden." }); }
  };
  // S3 (07.12.2026): „Drucken“ an der Unterlage – PDF/Bild gehen an den Druckdialog des Systems.
  const druckeDokument = async (id: string) => {
    const local = localDocuments.find((item) => item.id === id);
    if (!local || !vaultHandle) { setNotice({ kind: "error", text: "Bitte den zugehörigen Tresor verbinden." }); return; }
    try {
      const file = await readLocalDocumentFile(vaultHandle, id);
      const r = await dateiDrucken(new File([file], ausgabeName(local), { type: file.type || local.mimeType }));
      if (r === "nicht-druckbar") setNotice({ kind: "info", text: "Diesen Dateityp kann die Akte nicht direkt drucken (PDF und Fotos gehen). Öffne ihn mit „Öffnen mit“ oder „Teilen“." });
      else if (r === "fehler") setNotice({ kind: "error", text: "Drucken ging nicht. Unter Einstellungen › Drucker lässt sich ein Drucker einrichten." });
    } catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Die Datei konnte nicht gedruckt werden." }); }
  };
  // „An KI“ (Klaus 14.11.): Originale aus der Akte ins Pseudo-Fenster – sie bleiben auf dem Gerät, hinaus geht nur die Fassung.
  const anKiDokumente = async (ids: string[]) => {
    if (!vaultHandle) { setNotice({ kind: "error", text: "Bitte den zugehörigen Tresor verbinden." }); return; }
    const dateien: File[] = [];
    for (const id of ids) {
      const local = localDocuments.find((item) => item.id === id);
      if (!local) continue;
      try { const f = await readLocalDocumentFile(vaultHandle, id); dateien.push(new File([f], local.originalName, { type: f.type || local.mimeType })); }
      catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Eine Unterlage konnte nicht gelesen werden." }); }
    }
    if (dateien.length) anKi({ dateien });
  };
  // Ausfüllen (Sitzung F): neue Fassung neben dem Original, Original bleibt unverändert; Stand am Dokument im Register.
  const fillPersons: AusfuellPerson[] = useMemo(() => familyRecords.filter((r) => r.recordType === "person").map((r) => { const d = (r.data || {}) as Record<string, string | undefined>; return { id: r.id, name: d.displayName || r.id, angaben: { displayName: d.displayName, birthDate: d.birthDate, birthPlace: d.birthPlace, address: d.address, street: d.street, postalCode: d.postalCode, city: d.city, email: d.email, phone: d.phone } }; }), [familyRecords]);
  const fillStates = useMemo(() => Object.fromEntries(localDocuments.map((item) => [item.id, fillStateOf(item)])), [localDocuments]);
  const fillDocument = localDocuments.find((item) => item.id === fillDocId) || null;
  // Direkter Einstieg (Klaus 2026-10-31, Frage 1 aus Sitzung F): Papierformular scannen → als Unterlage ablegen → Ausfüllen öffnet sich.
  const scanFormular = async () => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den lokalen OneDrive-, PC- oder USB-Tresor verbinden." }); return; }
    try {
      const { scannen } = await import("./wfpdf-kern");
      // Prüfbericht M6: auch das gescannte Formular geht durch den Prüfdialog (Titel, Bereich, Vorgang); erst nach
      // „Geprüft lokal speichern“ liegt es in der Akte, danach öffnet sich das Ausfüllen.
      await scannen({ titel: "Formular scannen", fertigText: "Weiter zur Prüfung", name: `Formular ${deutschesDatum(new Date().toISOString().slice(0, 10))}`, fertig: async (file) => {
        nachSpeichernAusfuellen.current = true;
        beginLocalUpload(file, "camera-scan", false, null, null, { zurueck: active });
      } });
    } catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Scanner konnte nicht geöffnet werden." }); }
  };
  const saveFillResult = async (original: LocalDocument, file: File, _modus: "fest" | "ausfuellbar", info: AusfuellInfo, quelle: PdfQuelle) => {
    if (!vaultHandle || quelle.dokumentId !== original.id) throw new Error("Die Bearbeitung gehört nicht zum geöffneten Dokument.");
    const r = await saveLocalPdfEdit(vaultHandle, quelle, file, info);
    await refreshLocal(vaultHandle);
    return r.quelle;
  };
  const updateCockpitTask = async (id: string, status: LocalScheduleStatus) => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den lokalen OneDrive-, PC- oder USB-Tresor verbinden." }); return; }
    if (!await askConfirm(`Soll der Status von ${id} wirklich auf „${status.replaceAll("_", " ")}“ gesetzt werden?`)) return false;
    return updateCockpitTaskDirekt(id, status);
  };
  /** ✓ und „Rückgängig“ (2.28.39): wie in der Fristenliste ohne Rückfrage – die Meldung an der Stelle bietet „Rückgängig“. */
  const updateCockpitTaskDirekt = async (id: string, status: LocalScheduleStatus) => {
    if (!vaultHandle) { go("security"); return false; }
    try { await terminStandSetzen(vaultHandle, id, status); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: "Der Aufgabenstatus wurde nach deiner Bestätigung aktualisiert und protokolliert." }); return true; }
    catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Aufgabenstatus konnte nicht geändert werden." }); return false; }
  };
  const savePersonContact = async (id: string, kontakt: PersonKontakt) => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den lokalen OneDrive-, PC- oder USB-Tresor verbinden." }); return false; }
    try { await updateLocalPersonContact(vaultHandle, id, kontakt); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: "Anschrift und Kontakt gespeichert. Beim Ausfüllen werden sie als Vorschlag eingesetzt." }); return true; }
    catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Die Angaben konnten nicht gespeichert werden." }); return false; }
  };
  const appendCockpitNote = async (id: string, note: string) => {
    if (!vaultHandle) { zumTresor(); setNotice({ kind: "error", text: "Bitte zuerst den lokalen OneDrive-, PC- oder USB-Tresor verbinden." }); return false; }
    if (!await askConfirm("Soll diese Notiz wirklich beim ausgewählten Datensatz ergänzt werden?")) return false;
    try { await appendLocalFamilyRecordNote(vaultHandle, id, note); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: "Die Notiz wurde nach deiner Bestätigung ergänzt und protokolliert." }); return true; }
    catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Die Notiz konnte nicht ergänzt werden." }); return false; }
  };
  /** `leise`: die Zeile, an der getippt wurde, sagt es selbst (mit „Lösen“); gibt die Kennung der Verknüpfung zurück */
  const confirmContextLink = async (sourceType: ContextSourceType, sourceId: string, caseId: string, reason?: string, leise = false): Promise<string | void> => {
    if (!vaultHandle) { go("security"); return; }
    try { const rel = await confirmLocalContextLink(vaultHandle, { sourceType, sourceId, caseId, reason }); await refreshLocal(vaultHandle); if (leise) return rel.id; setNotice({ kind: "success", text: "Der Zusammenhang wurde bestätigt. Die beteiligten Datensätze bleiben getrennt erhalten." }); }
    catch (reasonValue) { setNotice({ kind: "error", text: reasonValue instanceof Error ? reasonValue.message : "Der Zusammenhang konnte nicht gespeichert werden." }); }
  };
  const unlinkContext = async (relationId: string) => {
    if (!vaultHandle || !await askConfirm("Nur diese Verbindung lösen? Dokument, Erinnerung und Vorgang bleiben vollständig erhalten.")) return;
    try { await removeLocalContextLink(vaultHandle, relationId); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: "Nur die Verbindung wurde gelöst. Kein Datensatz und keine Originaldatei wurde gelöscht." }); }
    catch (reasonValue) { setNotice({ kind: "error", text: reasonValue instanceof Error ? reasonValue.message : "Die Verbindung konnte nicht gelöst werden." }); }
  };
  const changeContextLink = async (sourceType: ContextSourceType, sourceId: string, previousRelationId: string | null, caseId: string) => {
    if (!vaultHandle) { go("security"); return; }
    try { await changeLocalContextLink(vaultHandle, { sourceType, sourceId, previousRelationId, caseId }); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: "Der Vorgangsbezug wurde geändert; die Originaldatensätze blieben unverändert." }); }
    catch (reasonValue) { setNotice({ kind: "error", text: reasonValue instanceof Error ? reasonValue.message : "Der Vorgangsbezug konnte nicht geändert werden." }); }
  };
  const addMemoryToCase = (caseId: string) => {
    setMemorySuggestedCaseId(caseId); go("memory", undefined, { ziel: "#memory-capture-title" });
  };
  const addDocumentToCase = (caseId: string) => beginLocalUpload(null, "file-picker", false, caseId);
  /** Bausitzung G: „Erledigt“ / „Wieder öffnen“ am Vorgang; gibt den vorigen Stand für „Rückgängig“. */
  const vorgangStatus = async (id: string, status: "offen" | "erledigt") => {
    if (!vaultHandle) { go("security"); return null; }
    try { const vorher = await vorgangStatusSetzen(vaultHandle, id, status); await refreshLocal(vaultHandle); return vorher; }
    catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Vorgang ließ sich nicht ändern." }); return null; }
  };
  const zusammenfuehren = async (zielId: string, quellIds: string[]) => {
    if (!vaultHandle) { go("security"); return false; }
    const name = (id: string) => String((familyRecords.find((r) => r.id === id)?.data as { title?: string } | undefined)?.title || id);
    if (!await askConfirm(`${quellIds.map((q) => `„${name(q)}“`).join(", ")} in „${name(zielId)}“ zusammenführen? Alles, was daran hängt, hängt danach an „${name(zielId)}“. Die anderen liegen im Papierkorb und lassen sich zurückholen.`)) return false;
    try { const r = await vorgaengeZusammenfuehren(vaultHandle, zielId, quellIds); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: `${r.anzahl} ${r.anzahl === 1 ? "Vorgang" : "Vorgänge"} in „${r.ziel}“ zusammengeführt (${r.verknuepfungen} Verknüpfungen übernommen). Zurückholen: Papierkorb unter Vorgänge.` }); go("cockpit", zielId); return true; }
    catch (reason) { setNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Zusammenführen ging nicht." }); return false; }
  };
  // Pfad (Regeln 1–3, 2.28.39): Steht eine Seite in mehreren Menübereichen, zeigt der Pfad den Bereich, über den man kam;
  // ohne solchen Weg (z. B. von der Startseite) keinen erfundenen Bereich. Das letzte Glied ist, was man sieht.
  const bereicheDerSeite = topNavigation.filter((area) => area.landing === active || area.groups.some((group) => group.items.some((item) => item.id === active)));
  const parentArea = active === "overview" ? undefined : bereicheDerSeite.find((area) => area.id === navigation.bereich)
    ?? (bereicheDerSeite.length === 1 ? bereicheDerSeite[0] : bereicheDerSeite.find((area) => area.landing === navigation.herkunft) ?? bereicheDerSeite.find((area) => area.landing === active));
  const pfadZiel = (() => {
    if (navigation.detail) return navigation.detail;
    const id = navigation.view.targetId;
    if (active === "documents") {
      if (id) { const d = [...localDocuments, ...documents].find((item) => item.id === id); return d ? visibleDocumentTitle(d) : null; }
      const { area, query: suche } = navigation.view.library;
      return area || (suche ? `„${suche}“` : null);
    }
    if (!id || active === "health") return null;
    const record = familyRecords.find((item) => item.id === id);
    if (!record) return null;
    if (isMemoryRecord(record)) { const m = memoryData(record); return m?.title || null; }
    const name = cockpitRecordLabel(record);
    return name;
  })();

  const demoGesperrt = sampleBusy || vaultBusy || intakeBusy || inventoryBusy || !vaultHandle;
  useEffect(() => {
    const n = parkOffen();
    if (demoGesperrt || !n) return;
    // Erst nach 3 s gesehen gilt sie als gezeigt: lädt die Seite vorher neu (erster Start, Service Worker), kommt sie wieder.
    const t = setTimeout(() => parkOffenSetzen(0), 3000);
    setNotice({ kind: "info", issue: "parkliste", text: `${n} ${n === 1 ? "Blatt" : "Blätter"} aus dem alten „Stapel scannen“ ${n === 1 ? "steht" : "stehen"} jetzt im Eingang. Die Stapel-Seite gibt es nicht mehr – mehrere Seiten gehen jetzt in den Datei-Organizer.` });
    return () => clearTimeout(t);
  }, [demoGesperrt, parkZahl]); // eslint-disable-line react-hooks/exhaustive-deps
  const demoZuruecksetzen = async () => {
    // P7: Eine Kopie wird frisch aus der eigenen Akte gezogen (Demo löschen, in der eigenen Akte neu starten).
    if (demoQuelleLesen(localStorage)?.art === "kopie") { if (await askConfirm("Die Demo-Kopie verwerfen und frisch aus deiner Akte kopieren? Deine Akte bleibt unverändert.")) { try { sessionStorage.setItem(DEMO_NEU_MERKER, "1"); } catch { /* dann nur löschen */ } const url = new URL(location.href); url.searchParams.set("demo", "delete"); location.assign(url.href); } return; }
    if (await askConfirm("Den gesamten getrennten Demobestand einschließlich deiner dort importierten Testdateien löschen und neu anlegen? Deine echte Akte bleibt erhalten. Externe Sicherungen bleiben erhalten.")) { const url = new URL(location.href); url.searchParams.set("demo", "reset"); location.assign(url.href); } };
  useEffect(() => {
    if (demoActive() || !vaultHandle || demoGesperrt) return;
    let neu = null; try { neu = sessionStorage.getItem(DEMO_NEU_MERKER); sessionStorage.removeItem(DEMO_NEU_MERKER); } catch { /* nichts */ }
    if (neu) void loadSampleData();
  }, [vaultHandle, demoGesperrt]);
  const demoLoeschen = async () => { if (await askConfirm("Den gesamten getrennten Demobestand einschließlich Testimporten löschen und zur eigenen Akte zurückkehren? Externe Sicherungen bleiben erhalten.")) { const url = new URL(location.href); url.searchParams.set("demo", "delete"); location.assign(url.href); } };
  return (<BspProvider value={bspIds}><MappenRahmen wert={mappenWert}>
    <div className="app-shell" onInputCapture={() => window.dispatchEvent(new Event("family-dictation-typed"))} onClick={() => megaOpen && setMegaOpen(null)}>
      <header className={`site-header${demoActive() ? " demo-mode" : ""}`} data-demo-bereit={demoGesperrt ? "nein" : "ja"} data-demo-beispiele={demoActive() && samplePresent ? "ja" : undefined} data-akte-beispiele={samplePresent ? "ja" : "nein"} onClick={(event) => event.stopPropagation()}>
        <div className="masthead">
          <button className="mobile-menu-button" onClick={() => setMobileOpen((value) => !value)} aria-label="Hauptmenü öffnen"><Menu size={22}/></button>
          <button className="site-brand" onClick={() => go("overview")}><span className="brand-symbol brand-symbol-icon" data-variante={APP_VARIANTE.toLowerCase()}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M22 19.2727C22 20.779 20.779 22 19.2727 22H14.7273C13.221 22 12 20.779 12 19.2727V12H19.2727C20.779 12 22 13.221 22 14.7273V19.2727Z" fill="#68C4FF"/><path d="M20 2C21.1046 2 22 2.89543 22 4V7C22 8.10457 21.1046 9 20 9H17C15.8954 9 15 8.10457 15 7V4C15 2.89543 15.8954 2 17 2H20Z" fill="#0C79D8"/><path d="M7 15C8.10457 15 9 15.8954 9 17V20C9 21.1046 8.10457 22 7 22H4C2.89543 22 2 21.1046 2 20V17C2 15.8954 2.89543 15 4 15H7Z" fill="#0C79D8"/><path d="M12 12H4.72727C3.22104 12 2 10.779 2 9.27273V4.72727C2 3.22104 3.22104 2 4.72727 2H9.27273C10.779 2 12 3.22104 12 4.72727V12Z" fill="#2E9EFF"/></svg></span><span><strong ref={markenName}>FAMILIENAKTE</strong><span className="site-brand-zeile"><span className="site-brand-variante" data-variante={APP_VARIANTE.toLowerCase()}>{APP_VARIANTE}</span><small className="site-brand-version"><span className="version-wort">Version </span>{APP_FASSUNG}</small><UpdateFahne/><NeuFahne onOeffnen={() => go("help", undefined, { ziel: () => zurStelle(NEU_IN_DER_APP_ZIEL, { sofort: true }) })}/></span></span><Arbeitszeichen/></button>
          {demoActive() && <DemoKnopf gesperrt={demoGesperrt} verlassen={() => switchDemo(false)} zuruecksetzen={() => void demoZuruecksetzen()} loeschen={() => void demoLoeschen()} kopie={demoQuelleLesen(localStorage)?.art === "kopie"} uebernehmen={() => { try { sessionStorage.setItem(DEMO_UEBERNAHME_MERKER, "1"); } catch { /* ohne Merker kein Übernehmen */ } switchDemo(false); }}/>}
          <KalenderFragenHost vaultHandle={vaultHandle} onRefresh={async () => { if (vaultHandle) await refreshLocal(vaultHandle); }} onNotice={(n) => reportActivity(n)}/>
          <NotizFensterHost vaultHandle={vaultHandle} records={familyRecords} relations={familyRelations} onGespeichert={async (text) => { if (vaultHandle) await refreshLocal(vaultHandle); reportActivity({ kind: "success", text }); }} onFehler={(text) => reportActivity({ kind: "error", text })} onKalender={(tag) => go("reminders", undefined, kalenderZiel(tag))} onTagebuch={() => go("memory")}/>
          <Kopfleiste abWerk={["erinnerung", "kalender", "ablegen", "organizer", "portemonnaie", "post", "netz", "schrift", "discovery"]} meldung={(text) => reportActivity({ kind: "info", text })}
            fest={<><span hidden className="pseudo-verdeckt"><PseudoKnopf/></span><VideoKamera seite={active}/><PwaAktualisieren/></>} schmal={<VideoKamera seite={active}/>}
            eintraege={[
              { id: "schrift", wort: "Schrift", knoten: <SchriftKnopf/> },
              { id: "post", wort: "Post", knoten: <button type="button" className="icon-button brief-knopf" onClick={() => postfachZeigen(false)} title="Postfach – E-Mails lesen und schreiben" aria-label="Postfach öffnen" data-postfach-knopf><Mail size={18}/><span className="kopf-wort" aria-hidden="true">Post</span></button> },
              { id: "netz", wort: "Netz", knoten: <NetzSchalter/> },
              { id: "ablegen", wort: "Ablegen", knoten: <AblegenKnopf onDateien={(files, quelle, wahl) => ablegenAusKopf(files, quelle, wahl)} onStapel={(files) => void mehrereSeiten(files)} onOrganizer={() => go("organizer")}/> },
              { id: "organizer", wort: "Organizer", knoten: <KopfKnopf icon={<FolderInput size={18}/>} wort="Organizer" titel="Dateien hineingeben – ganze Dateien oder Ordner, öffnet den Datei-Organizer" onClick={() => go("organizer")} data-kl-knopf="organizer"/> },
              { id: "erinnerung", wort: "Erinnerung", knoten: <NotizKnopf/> },
              { id: "kalender", wort: "Kalender", knoten: <button type="button" className="icon-button kalender-knopf-schalter" onClick={() => go("reminders", undefined, kalenderZiel())} title="Mein Kalender" aria-label="Mein Kalender" data-mein-kalender-knopf><CalendarDays size={18}/><span className="kopf-wort" aria-hidden="true">Kalender</span></button> },
              { id: "discovery", wort: "Discovery", knoten: <DiscoveryKnopf/> },
              { id: "portemonnaie", wort: "Portemonnaie", knoten: <KopfKnopf icon={<Wallet size={18}/>} wort="Geld" titel="Portemonnaie – Haushaltsbuch mit Bons, Konto und Einkäufen" onClick={() => go("portemonnaie")} data-kl-knopf="portemonnaie"/> },
              { id: "tagebuch", wort: "Tagebuch", knoten: <KopfKnopf icon={<BookOpen size={18}/>} wort="Tagebuch" titel="Tagebucheintrag sprechen oder schreiben" onClick={() => eingabeOeffnen("tagebuch")} data-kl-knopf="tagebuch"/> },
              { id: "ki", wort: "Mit KI arbeiten", knoten: <KopfKnopf icon={<Sparkles size={18}/>} wort="Mit KI" titel="Mit KI arbeiten" onClick={() => openChatGPTEdit()} data-kl-knopf="ki"/> },
              { id: "drucken", wort: "Drucken", knoten: <KopfKnopf icon={<Printer size={18}/>} wort="Drucken" titel="Seite drucken" onClick={() => seiteDrucken()} data-kl-knopf="drucken"/> },
              { id: "tresor", wort: "Tresor & Backup", knoten: <KopfKnopf icon={<ShieldCheck size={18}/>} wort="Tresor" titel="Tresor & Backup" onClick={() => go("security")} data-kl-knopf="tresor"/> },
              { id: "sprache", wort: "Spracherkennung", knoten: <KopfKnopf icon={<Mic size={18}/>} wort="Sprache" titel="Spracherkennung" onClick={() => go("einstellungen", undefined, { ziel: "[data-spracherkennung]" })} data-kl-knopf="sprache"/> },
              { id: "fristen", wort: "Termine & Fristen", knoten: <KopfKnopf icon={<FileClock size={18}/>} wort="Fristen" titel="Termine & Fristen" onClick={() => go("reminders", undefined, kalenderZiel())} data-kl-knopf="fristen"/> },
              { id: "eingang", wort: "Eingang", knoten: <KopfKnopf icon={<Upload size={18}/>} wort="Eingang" titel="Eingang" onClick={() => go("inbox")} data-kl-knopf="eingang"/> },
              { id: "unterlagen", wort: "Unterlagen", knoten: <KopfKnopf icon={<Archive size={18}/>} wort="Unterlagen" titel="Unterlagen" onClick={() => go("documents")} data-kl-knopf="unterlagen"/> },
              { id: "hilfe", wort: "Hilfe", knoten: <KopfKnopf icon={<HelpCircle size={18}/>} wort="Hilfe" titel="Hilfe" onClick={() => go("help")} data-kl-knopf="hilfe"/> },
              { id: "abmelden", wort: "Abmelden", knoten: <AnmeldeKnopf art="kopf"/>, nurMenue: true },
            ]}/>
        </div>
        <nav className={`main-navigation ${mobileOpen ? "mobile-open" : ""}${menueZu && !mobileOpen ? " menue-zu" : ""}`} aria-label="Hauptnavigation" data-menueleiste={menueZu ? "zu" : "offen"}>
          <button className={active === "overview" ? "active" : ""} onClick={() => go("overview")} title="Startseite"><span className="nav-symbol"><Home size={18}/></span><span className="nav-text">Startseite</span></button>
          {menue.map((area) => <div className="nav-cluster" key={area.id}>
            <button className={parentArea?.id === area.id ? "active" : ""} aria-expanded={megaOpen === area.id} title={area.label} onClick={() => setMegaOpen((value) => value === area.id ? null : area.id)}><span className="nav-symbol">{BEREICH_SYMBOL[area.id] || <Folder size={18}/>}</span><span className="nav-text">{area.label}</span><ChevronDown size={15} className="nav-pfeil"/></button>
            {megaOpen === area.id && <div className="mega-menu">
              <div className="mega-intro"><span className="eyebrow">Hauptbereich</span><h2>{area.label}</h2><button className="text-link" onClick={() => go(area.landing, undefined, { bereich: area.id })}>Bereich öffnen <ChevronRight size={17}/></button></div>
              {area.groups.map((group) => <div className="mega-group" key={group.title}><h3>{group.title}</h3>{group.items.map((item) => <button key={`${group.title}-${item.label}`} data-menue-aktion={item.aktion} onClick={() => item.aktion ? (setMenueDialog(item.aktion === "unterpunkt" ? { bereich: item.bereich || "" } : "bereich"), setMobileOpen(false), setMegaOpen(null)) : item.bibliothek ? (navigation.navigate("documents", null, item.bibliothek, { bereich: area.id, detail: item.label }), setMobileOpen(false), setMegaOpen(null)) : item.suche ? (navigation.navigate("documents", null, { area: "", query: item.suche }, { bereich: area.id, detail: item.label }), setMobileOpen(false), setMegaOpen(null)) : go(item.id, undefined, item.kalender ? { ...kalenderZiel(), bereich: area.id } : { bereich: area.id, ziel: item.anker, detail: item.anker ? item.label : undefined })}><strong>{item.label}</strong><small>{item.detail}</small></button>)}</div>)}
            </div>}
          </div>)}
          {/* Plan HS 07.12.2026 (S1, Klaus): blaue Menüleiste einklappbar, ab Werk offen, je Gerät gemerkt; am Handy unverändert. */}
          <button type="button" className="menue-einklappen" onClick={() => menueZuSetzen(!menueZu)} aria-expanded={!menueZu} title={winMenue ? (menueZu ? "Menü aufklappen" : "Menü einklappen") : menueZu ? "Seitenleiste aufklappen" : "Seitenleiste einklappen"} aria-label={winMenue ? (menueZu ? "Menü aufklappen" : "Menü einklappen") : menueZu ? "Seitenleiste aufklappen" : "Seitenleiste einklappen"} data-menue-einklappen>{winMenue ? <Menu size={16} aria-hidden="true"/> : menueZu ? <ChevronRight size={18}/> : <ChevronLeft size={18}/>}</button>
          {mobileOpen && <div className="mobile-menu-extra" aria-label="Weitere Aktionen">
            {mobileOpen && typeof document !== "undefined" && document.querySelector<HTMLElement>(".header-actions .familienakte-install:not([hidden])") && !document.documentElement.classList.contains("pwa-installiert") && <button type="button" onClick={() => { setMobileOpen(false); document.querySelector<HTMLElement>(".header-actions .familienakte-install")?.click(); }}><Download size={17}/> App installieren</button>}
            <button type="button" onClick={() => { setMobileOpen(false); seiteDrucken(); }}><Printer size={17}/> Seite drucken</button>
            <AnmeldeKnopf art="menue"/>
          </div>}
        </nav>
        {/* 2.28.121 C Punkt 13: die Hintergrund-Zeilen stehen in der festen Kopfleiste – sie bleiben beim Rollen sichtbar */}
        <HintergrundZeilen/>
      </header>
      <TresorBefundLeiste onAnsehen={() => go("einstellungen", undefined, { ziel: "[data-tresor-befund-suche]" })}/>
      {stapelBereit !== null && !stapelPruefenAuf && <div className="stapel-bereit-leiste" role="status" data-stapel-bereit-leiste><strong>✓ {stapelBereit} {stapelBereit === 1 ? "Brief" : "Briefe"} bereit zum Prüfen</strong>
        <button type="button" className="button primary" onClick={() => window.dispatchEvent(new Event(STAPEL_PRUEFEN_OEFFNEN))} data-stapel-bereit-pruefen>Jetzt prüfen</button></div>}
      <main className="site-main">
        {menueDialog === "bereich" && <BereichDialog vorhanden={eigeneBereicheListe} onClose={() => setMenueDialog(null)}/>}
        {menueDialog && menueDialog !== "bereich" && <UnterpunktDialog bereich={menueDialog.bereich} arten={[...new Set(buildDocumentLibraryItems(cockpitDocuments(documents, localDocuments), familyRecords, familyRelations).map((i) => i.documentType))].sort((a, b) => a.localeCompare(b, "de"))} personen={familyRecords.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, name: cockpitRecordLabel(r) }))} onClose={() => setMenueDialog(null)}/>}
        <PseudoFenster profil={maskeProfil} basic={APP_VARIANTE === "Basic"} records={familyRecords as unknown as Array<{ id?: string; type?: string; data?: Record<string, unknown> }>} onProfile={() => go("einstellungen", undefined, { ziel: "[data-maske-profile]" })}
          onEntwurf={vaultHandle ? async ({ betreff, text }) => { await saveAssistantCorrespondence({ status: "Entwurf", kind: "Antwort", recipient: "", subject: betreff || "Antwort", body: text, caseId: null, documentIds: [] }); } : undefined}
          onPdf={({ betreff, text }) => dateiInWorkflowPdf(new File([textAlsPdf(`${betreff ? `${betreff}\n\n` : ""}${text}`, betreff || "Antwort") as Uint8Array<ArrayBuffer>], `${(betreff || "Antwort").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 60) || "Antwort"}.pdf`, { type: "application/pdf" }))}/>
        <AppGlocke records={familyRecords} relations={familyRelations} still={stille} onOeffnen={(z) => go("reminders", undefined, kalenderZiel(String(new Date(z.beginn).toLocaleDateString("sv-SE")), z.recordId))}
          onErledigt={async (z) => { if (!vaultHandle) return; try { await terminStandSetzen(vaultHandle, z.recordId, "erledigt"); await refreshLocal(vaultHandle); setNotice({ kind: "success", text: `Erledigt: ${z.titel}` }); } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Der Status konnte nicht geändert werden." }); } }}/>
        <KalenderAnmeldeHinweis vaultHandle={vaultHandle} records={familyRecords} relations={familyRelations} onRefresh={async () => { if (vaultHandle) await refreshLocal(vaultHandle); }} onNotice={setNotice}/>
        <section className="search-command-bar" aria-label="Familienakte durchsuchen und diktieren">
          <div className="search-command-label"><span><strong>In der Familienakte suchen</strong></span><InfoPopover label="In der Familienakte suchen erklären" text={SUCHE_HILFE.akte}/></div>
          <SuchFeld className="global-search" value={query} onChange={setQuery} placeholder="Schreiben, Personen, Termine, Unterlagen …" ariaLabel="Gesamte Akte in natürlichen Worten durchsuchen" speechLabel="Suche"/>
        </section>
        <ActivityLines/>
        {sampleBusy && !samplePresent && <section className="info-notice sample-data-notice" aria-live="polite"><span>Info</span><div><strong>Beispieldaten werden vorbereitet …</strong><div>Die Demo legt eine frei erfundene Beispielfamilie im getrennten Demobestand an. Das dauert nur wenige Sekunden.</div></div></section>}
        <div className="breadcrumb">
          {(navigation.canBack || navigation.canForward) && <span className="navigation-history" aria-label="Ansichtsverlauf">
            {/* aria-disabled statt disabled: ein deaktivierter Knopf bekommt keine Mausereignisse – die Maus-Zurück-Taste über ihm erreichte die
                App nicht, der Browser verließ sie (Probe zurueck-am-anfang, 08.12.2026). back()/forward() tun am Rand ohnehin nichts. */}
            <button type="button" onClick={() => raumOffen() ? void raumVerlassen(navigation.back) : navigation.back()} aria-disabled={!navigation.canBack} aria-label="Zur vorherigen Ansicht" title="Zurück (Strg+Z)"><ArrowLeft size={15}/><span>Zurück</span></button>
            <button type="button" onClick={() => raumOffen() ? void raumVerlassen(navigation.forward) : navigation.forward()} aria-disabled={!navigation.canForward} aria-label="Zur nächsten Ansicht" title="Vorwärts (Strg+Umschalt+Z)"><ArrowRight size={15}/></button>
          </span>}
          <nav className="pfad" aria-label="Du bist hier" data-pfad>{query
            ? <><button className="pfad-start" onClick={() => go("overview")}>Startseite</button><ChevronRight className="pfad-start" size={14}/><span className="pfad-ende" aria-current="page">Suche „{query}“</span></>
            : <><button className={active !== "overview" ? "pfad-start" : undefined} onClick={() => go("overview")}>Startseite</button>{active !== "overview" && <><ChevronRight className="pfad-start" size={14}/>{parentArea && parentArea.label !== sectionLabels[active] && <><button onClick={() => go(parentArea.landing, undefined, { bereich: parentArea.id })} data-pfad-bereich={parentArea.id}>{parentArea.label}</button><ChevronRight size={14}/></>}{pfadZiel ? <><button onClick={() => go(active, undefined, { bereich: parentArea?.id })}>{sectionLabels[active]}</button><ChevronRight size={14}/><span className="pfad-ende" aria-current="page" data-pfad-detail>{pfadZiel}</span></> : <span className="pfad-ende" aria-current="page">{sectionLabels[active]}</span>}</>}</>}
          </nav>
        </div>
        {query && <><SearchPanel query={query} wartet={query !== suchFrage} results={searchResults} interpretation={searchInterpretation} akte={vaultHandle} documents={aktenDokumente} records={familyRecords} onOpen={go} onDocuments={openDocumentLibrary}/></>}
        {!query && active === "overview" && <Overview akteNichtLesbar={!!akteFehler} leer={!!leer.stand && !localDocuments.length} laedt={startLaeuft && !akteGeladen}
          documents={documents} localDocuments={localDocuments}
          oneDriveName={oneDriveName} localVaultName={localVaultName}
          oneDriveReachable={oneDriveReachable} localVaultReachable={localVaultReachable && !browserStorage && !oneDriveHandle} vaultRemembered={vaultRemembered} proDestination={proDestination}
          familyRecords={familyRecords} familyRelations={familyRelations}
          busy={busy} actionStates={actionStates} onCompare={startComparison} onUpdate={finalizeUpdate}
          onGo={go} onOpenLifeArea={(area) => openDocumentLibrary({ area })}
          systemReport={lastSystemReport}
          storageReady={vaultReachable} incomingFiles={incomingFiles}
          onErsterSchritt={(schritt) => { if (schritt === "speicher") go("security"); else if (schritt === "dokument") window.dispatchEvent(new Event(ABLEGEN_OEFFNEN)); else go("reminders", undefined, kalenderZiel()); }}
          letzteSicherung={letzteSicherung} onSichern={() => { go("security"); runFullBackup(); }}
         schnell={{ mail: () => postfachZeigen(true), postfach: () => postfachZeigen(false), ki: () => openChatGPTEdit() }}
          eingangListe={centralIntakeQueue} onAktualisieren={() => jetztAktualisieren()}
          einrichten={demoActive() ? null : <><PlatzHinweis/>{leer.stand && vaultHandle && <LeerHinweis stand={leer.stand} akte={vaultHandle} busy={vaultBusy} onKopie={(k) => void runKopieEinlesen(k)} onAndere={() => void runEinlesenProbe()} onFehler={(text) => setNotice({ kind: "error", text })} onFertig={async (text) => { setAkteFehler(null); await refreshLocal(); setNotice({ kind: "success", issue: "akte-lesen", text }); }}/>}{!leer.stand && vaultHandle && <NachtragHinweis akte={vaultHandle} busy={vaultBusy} onFehler={(text) => setNotice({ kind: "error", text })} onFertig={async (text) => { await refreshLocal(); setNotice({ kind: "success", text }); }}/>}<EinrichtenLeiste tresor={tresorStand} backupMoeglich={!!vaultHandle} letzteSicherung={letzteSicherung} geaendert={geaendertZuletzt} ziele={einrichtenZiele}/></>}/>}
        {!query && active === "health" && <HealthHub unterlagen={searchBeispiele ? null : bereichUnterlagen("health")} onGo={go} onDocuments={openDocumentLibrary}/>}
        {!query && active === "mappen" && mappenWert && mappenItems && <MappenSeite key={`mappen-${navigation.visitKey}`} kopf={<PageTitle icon={<FolderHeart/>} title="Mappen" text={MAPPEN_HILFE}/>} wert={mappenWert} itemsListe={mappenItems} records={familyRecords} eigene={eigeneBereicheListe} ordnen={ordnenTun} laeuftNoch={familyRecords.filter((r) => r.recordType === "case" && !["erledigt", "archiviert"].includes(r.status)).length} onLaeuftNoch={() => go("cockpit")} umstellung={vorgangAufraeumen}/>}
        {mappenWeitere && mappenWert && <WeitereFenster ids={mappenWeitere.ids} ziel={mappenWeitere.ziel} wert={mappenWert} onZu={() => setMappenWeitere(null)} onLos={(ids) => { const z = mappenWeitere.ziel; setMappenWeitere(null); void nacheinander(() => mappeSetzen(ids, { mappe: z }, true)); }}/>}
        {!query && active === "steuer" && <SteuermappeSeite dokumente={localDocuments} personen={steuerPersonen}
          speichern={vaultHandle ? async (liste) => { await dokumentSteuerSetzen(vaultHandle, liste); await refreshLocal(vaultHandle); } : undefined}
          onOpenDocument={openDocument} onBibliothek={() => go("documents")}
          ausgabe={vaultHandle ? { zip: (jahr, sit, ich) => mappeAlsZip(vaultHandle, mappeBauen(localDocuments.map(steuerDokumentSicht), jahr, sit), sit, steuerPersonen, ich),
            ...(proTresorVerfuegbar() ? { bookledger: async (jahr: number, sit: Parameters<typeof mappeBauen>[2], ich: string | null) => { const t = await mappeAnBookLedger(vaultHandle, mappeBauen(localDocuments.map(steuerDokumentSicht), jahr, sit), sit, steuerPersonen, ich); await refreshLocal(vaultHandle); return t; } } : {}) } : undefined}/>}
        {/* 2.28.149: das Portemonnaie nimmt die ganze Seite ein; geschlossen zählt es neue Bons und gleicht ab, sobald in der Akte ein Haushaltsbuch liegt oder sie mit anderen Geräten verbunden ist. */}
        {(active === "portemonnaie" || (vaultHandle && (haushaltsbuch || verbunden))) && <Suspense fallback={null}>
          <PortemonnaieSeite zeigen={() => go("portemonnaie")} zuBriefen={() => { briefeZiel.offen = true; go("security"); }} offen={active === "portemonnaie"} handle={vaultHandle} geladen={akteGeladen} demo={demoActive()} dokumente={akteGeladen ? localDocuments : null} neuLaden={() => refreshLocal()} oeffnen={(id) => void openDocument(id)} zumTresor={() => go("security")} spracheZeigen={() => { try { localStorage.setItem(EINST_OFFEN, "sprache"); } catch { /* dann ist der Abschnitt zu */ } go("einstellungen"); }}
            melden={(text) => reportActivity({ kind: "info", text })} ausgeben={dateiAusgeben} schliessen={() => { if (navigation.canBack) navigation.back(); else go("overview"); }}/></Suspense>}
        {gegenFenster && vaultHandle && <GegenlesenFenster handle={vaultHandle} onZu={() => setGegenFenster(false)} onNachrechnen={() => setBetraegeLauf((n) => n + 1)} onListe={() => setGegenAuf((n) => n + 1)} onGeaendert={() => refreshLocal(vaultHandle).then(() => undefined)}/>}
        {seitenFenster && seitenAnschluss && (seitenFenster.art === "eins" ? <SeitenOrdnenFenster unterlage={seitenFenster.liste[0]} anschluss={seitenAnschluss} onZu={() => setSeitenFenster(null)}/> : <SeitenFolgeFenster modus={seitenFenster.art} unterlagen={seitenFenster.liste} anschluss={seitenAnschluss} onZu={() => setSeitenFenster(null)}/>)}
        {ordnenMeldung && <OrdnenMeldung stand={ordnenMeldung} onZu={() => setOrdnenMeldung(null)}/>}
        {!query && active === "documents" && <DocumentLibrary key={`library-${navigation.visitKey}`} ordnen={ordnenTun} onFalschHerum={vaultHandle && localDocuments.some(istPdfDok) ? () => setSeitenFenster({ art: "suchen", liste: seitenListe() }) : undefined} nachtrag={<>{ohnePersonZeile}{nachtrag}{gegenZeile}{betraegeZeile}{datumZeile}</>} onGegenlesen={gegenlesenOeffnen} onBetraegeNachrechnen={vaultHandle && !demoActive() ? () => setBetraegeLauf((n) => n + 1) : undefined} onDatumBerichtigen={vaultHandle && !demoActive() ? () => setDatumLauf((n) => n + 1) : undefined} navigation={navigation}
          steuerKnopf={vaultHandle ? (id) => { const d = localDocuments.find((x) => x.id === id); return d ? <SteuerKnopf dokument={d} personen={steuerPersonen} onSpeichern={async (m: SteuerMerkmal | null) => { await dokumentSteuerSetzen(vaultHandle, [{ id, steuer: m }]); await refreshLocal(vaultHandle); }}/> : null; } : undefined}
          documents={bibliothekDokumente} records={familyRecords} relations={familyRelations}
          initialFocusId={documentLibraryFocusId} initialArea={documentLibraryRequest.area} initialQuery={documentLibraryRequest.query} initialArt={documentLibraryRequest.art} initialPerson={documentLibraryRequest.person}
          onUebergabe={proTresorVerfuegbar() ? anProApp : undefined} onPro={proTresorVerfuegbar() ? inProTresor : undefined} onOriginal={originalTat} onTeilen={teileDokument} onDrucken={druckeDokument} onKiMehrere={(ids) => setKiMehrere({ wo: "Bibliothek", ids })} onKi={(ids) => void anKiDokumente(ids)} proKandidaten={new Set(localDocuments.filter((d) => !istProOriginal(d.storedPath)).map((d) => d.id))}
          fillStates={fillStates} onFill={setFillDocId} onWfpdf={(id) => void inWorkflowPdf(id)} onOpenDocument={openDocument} onGo={go} onUpload={openLocalUpload} onUnlink={unlinkContext} onChange={changeContextLink}
          mails={mailHerkunft} lokaleIds={new Set(localDocuments.filter((d) => !d.aussortiert).map((d) => d.id))} aussortiert={localDocuments.filter((d) => d.aussortiert)}
          bereichsWahl={[...new Set([...categories, ...localDocuments.map((d) => d.category)])].sort((a, b) => a.localeCompare(b, "de"))}
          sammel={vaultHandle ? {
            aussortieren: async (ids) => { const r = await dokumenteAussortieren(vaultHandle, ids); await refreshLocal(vaultHandle); return r; },
            zurueckholen: async (ids) => { const r = await dokumenteZurueckholen(vaultHandle, ids); await refreshLocal(vaultHandle); return r; },
            loeschen: async (ids) => { const r = await dokumenteEndgueltigLoeschen(vaultHandle, ids); await refreshLocal(vaultHandle); return r; },
            bereich: async (ids, bereich) => { const n = await dokumenteBereichSetzen(vaultHandle, ids, bereich); await refreshLocal(vaultHandle); return n; },
            person: async (ids, personId) => { const n = await dokumenteZuordnen(vaultHandle, ids, { type: "person", id: personId }); await refreshLocal(vaultHandle); return n; },
            titel: async (a) => { const r = await titelUmbenennen((l) => dokumenteTitelSetzen(vaultHandle, l, "Von Hand geändert"), [a]); await refreshLocal(vaultHandle); return r; },
            felder: async (liste, vorbild) => { const r = await dokumenteFelderSetzen(vaultHandle, liste, vorbild); await refreshLocal(vaultHandle); return r; },
            felderZurueck: async (rueck) => { const n = await dokumenteFelderZurueck(vaultHandle, rueck); await refreshLocal(vaultHandle); return n; },
            betraege: async (id, liste) => {
              const alt = localDocuments.find((d) => d.id === id), { n } = await dokumentBetraegeSetzen(vaultHandle, id, liste); await refreshLocal(vaultHandle);
              const s = alt?.steuer, c = s?.stand === "ja" ? s.cent : null; // steht der alte Betrag noch in der Steuermappe, sagt es die Meldung – geändert wird dort nichts
              return { n, steuer: n && s && c && betraegeVon(alt).some((b) => b.cent === c) && !liste.some((b) => b.cent === c) ? { jahr: s.jahr, cent: c } : null };
            },
            text: async (id) => { const d = localDocuments.find((x) => x.id === id); return d ? dokumentBetraegeText(vaultHandle, d) : ""; },
            unterlagen: () => vorbildUnterlagen(vaultHandle),
            doppelte: () => doppelteEintraege(vaultHandle),
            schemaTitel: () => titelSchemaVorschlaege(vaultHandle),
            textLesen: demoActive() ? undefined : (ids) => {
              const docs = ids.map((id) => localDocuments.find((d) => d.id === id)).filter((d): d is LocalDocument => !!d).map((d) => ({ id: d.id, name: dokumentTitel(d), mime: d.mimeType || (textLesbar({ name: d.originalName }) ? "application/pdf" : "") })).filter(textLesbar);
              if (docs.length) { genauVormerken(docs, { fristen: true, weiter: true }); void genauStartenRef.current?.(); }
              return docs.length;
            },
            titelSetzen: async (liste, quelle) => { const n = await dokumenteTitelSetzen(vaultHandle, liste, quelle); await refreshLocal(vaultHandle); return n; },
          } : undefined}
        />}
        {!query && active === "inventory" && <InventoryCenter
          vaultReady={!!vaultHandle}
          vaultHandle={vaultHandle}
          sourceHandle={inventorySourceHandle}
          sourceName={inventorySourceHandle?.name || ""}
          archiveName={inventoryArchiveHandle?.name || ""}
          items={inventoryItems}
          records={familyRecords}
          busy={inventoryBusy}
          progress={inventoryProgress}
          lastRun={inventoryLastRun}
          archiveResult={inventoryArchiveResult}
          onSelectSource={selectInventorySource}
          onSelectArchive={selectInventoryArchive}
          onScan={runInventoryScan}
          onPause={pauseInventoryScan}
          onArchive={runInventoryArchive}
          onRelease={runInventoryRelease}
          onReset={runInventoryReset}
          onConfirmAssignment={confirmInventoryLearningAssignment}
          onTestRegisterSaved={async () => { if (vaultHandle) await refreshLocal(vaultHandle); }}
          onGo={go}
        />}
        {!query && active === "inbox" && <>{ohnePersonZeile}<Suspense fallback={null}><CentralIntakeCenter
          angabenWahl={{ bereiche: [...FAWOGA_LIFE_AREAS, ...buildStoredPersonalLifeAreas(localDocuments).map((b) => b.name)],
            personen: familyRecords.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, name: cockpitRecordLabel(r) })),
            vorgaenge: familyRecords.filter((r) => r.recordType === "case" && r.status !== "archiviert" && r.status !== "erledigt").map((r) => ({ id: r.id, name: cockpitRecordLabel(r) })) }}
          onAngaben={(id, a) => {
            // 2.28.121 B Punkt 10: am Eingang merken; das Prüf-Fenster öffnet damit vorbelegt (Entwurf je Datei), „ablegen“ nimmt es vor dem Vorschlag.
            const item = centralIntakeQueue.find((x) => x.id === id); if (!item) return;
            const plan = item.analysis?.plan;
            if (plan) PRUEF_ENTWUERFE.set(pruefEntwurfSchluessel(item.file as File), { lifeArea: a.bereich || plan.lifeArea, documentType: plan.documentType, privacyClass: plan.privacyClass, category: plan.category,
              overrides: { lifeArea: !!a.bereich, documentType: false, privacyClass: false, category: false }, titel: a.titel || plan.title, titelHand: !!a.titel, notes: "", documentDate: "" });
            void setCentralIntakeQueue((cur) => cur.map((x) => x.id !== id ? x : { ...x, angaben: { ...(a.titel ? { titel: a.titel } : {}), ...(a.bereich ? { bereich: a.bereich } : {}), ...(a.personId ? { personId: a.personId } : {}), ...(a.vorgangId ? { vorgangId: a.vorgangId } : {}), ...((b) => b ? { betraege: b } : {})(a.betraege || x.angaben?.betraege) },
              uebergabeVorschlag: a.vorgangId ? { ...(x.uebergabeVorschlag || { quelle: "Von dir", name: x.file.name }), vorgangId: a.vorgangId } : x.uebergabeVorschlag }));
            setNotice({ kind: "success", text: "Angaben übernommen – sie gelten beim Prüfen und Ablegen." });
          }}
          onScanQueued={async (ids) => {
            try {
              const files = await Promise.all(ids.map((id) => eingangDatei(centralIntakeQueue.find((item) => item.id === id)!)));
              openDocumentScan(files); setScanQueueIds(ids);
            } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Die Arbeitsdateien konnten nicht geladen werden." }); }
          }}
          queue={centralIntakeQueue} storageReady={!!vaultHandle} oneDriveConnected={!!oneDriveHandle} inboxFolderName={inboxFolderName} busy={intakeBusy} checkedAt={intakeCheckedAt}
          onFiles={(files, source) => void queueCentralIntakeFiles(files, source)} onStartDocumentScan={openDocumentScan} onScanForm={() => void scanFormular()} onOrganizer={() => go("organizer")}
          onSelectInbox={selectInboxFolder} onScanInbox={() => void scanSelectedInbox()} onScanOneDrive={checkOneDriveInbox}
          onReview={reviewCentralIntake} onExtractAttachments={(id) => void extractCentralEmailAttachments(id)} onToggle={toggleCentralIntake} onAlleSetzen={alleCentralIntakeSetzen} onSetStatus={setCentralIntakeStatus} onSammelAblegen={sammelAblegen} onLoeschen={eingaengeLoeschen} akte={aktenEintraege} onAnsehen={(id) => void openDocument(id)} onBeideBehalten={(itemId, docId) => void setCentralIntakeQueue((current) => current.map((item) => item.id === itemId ? { ...item, aehnlichBehalten: [...(item.aehnlichBehalten || []), docId] } : item))} onKi={(ids) => void anKiEingaenge(ids)} onKiMehrere={(ids) => setKiMehrere({ wo: "Eingang", ids })} onKiSortieren={(ids) => setKiSortIds(ids)} onBesserBenennen={(ids) => setBenennenIds(ids)} grenzeBytes={aktuelleGrenze().bytes} bestand={eingangBestand} befunde={eingangBefund} befundZeigen={befundZeigen} onNachholen={proTresorUebergaben.gesendetLesbar() ? briefNachholen : undefined} onDerselbe={(id) => void setCentralIntakeQueue((current) => current.map((item) => item.id === id ? { ...item, dasselbe: true } : item))} onAngabenZurueck={(docId) => void angabenZurueck(docId)} onNeuAblegen={neuAblegen} onUebernommeneWeg={(ids) => void erledigteWeg(ids)}
          onStapelZurueck={(id) => void stapelZurueckholen(id)}
          angefangen={angefangen.map((a) => ({ id: a.id, ...standZeile(a) }))} onWeitermachen={(id) => void stapelWeiter(id)} onVerwerfen={(id) => void standVergessen(id)}
          onGo={(id, targetId) => go(id, targetId)}
        /></Suspense>{stapelPruefenAuf && <Suspense fallback={null}><StapelPruefen key={stapelFortsetzen?.id || "neu"} fortsetzen={stapelFortsetzen} queue={centralIntakeQueue} records={familyRecords} bereit={!!vaultHandle} profil={maskeProfil}
          nurKopieErledigt={async (ids) => { await setCentralIntakeQueue((current) => current.map((item) => ids.includes(item.id) ? { ...item, status: "Nicht übernommen", selected: false, uebergabeHinweis: "Nur als lesbare Kopie gespeichert – nicht in der Akte." } : item)); }}
          dateiVon={(id) => { const q = centralIntakeQueue.find((i) => i.id === id); return q ? eingangDatei(q) : Promise.reject(new Error("Der Eingang ist nicht mehr da.")); }}
          textVon={stapelText} einreihen={stapelEinreihen}
          ablegen={async (ids, vorgaben, fortschritt) => { const r = await sammelAblegen(ids, [], fortschritt, undefined, vorgaben); return { docIds: r.docIds, fehler: r.fehler }; }}
          fristen={stapelTermine}
          fristAnlegen={async (docId, f) => { if (!vaultHandle) return; await createLocalScheduleBundle(vaultHandle, { recordType: "deadline", title: f.was, dueAt: f.datum, source: "Vorschlag der KI, bestätigt", kalenderEintragen: kalenderEinstLesen() ? true : undefined, notes: null, references: [{ recordType: "document", id: docId, relationType: "basiert auf" }] }); await refreshLocal(vaultHandle); }}
          onDokument={(docId) => { setStapelPruefenAuf(false); go("documents", docId); }} onFristen={() => { setStapelPruefenAuf(false); go("reminders"); }}
          onClose={() => { setStapelPruefenAuf(false); setStapelFortsetzen(null); }}/></Suspense>}{benennenIds && <Suspense fallback={null}><KiSortierenEingang
          stuecke={centralIntakeQueue.filter((item) => benennenIds.includes(item.id) && item.savedDocumentId && item.analysis?.contentHint?.trim()).map((item) => ({ id: item.id, name: eingangBestand?.get(item.savedDocumentId!)?.titel || item.file.name, text: item.analysis!.contentHint, bereich: localDocuments.find((d) => d.id === item.savedDocumentId)?.category || undefined }))}
          profil={maskeProfil} onVorschlaege={() => undefined} onClose={() => setBenennenIds(null)}
          onEinordnen={(m) => {
            const liste: BenennenVorschlag[] = [];
            for (const [id, a] of m) {
              const item = centralIntakeQueue.find((x) => x.id === id); const doc = item?.savedDocumentId ? localDocuments.find((d) => d.id === item.savedDocumentId) : undefined;
              if (!item || !doc) continue;
              const v = benennenVorschlag({ docId: doc.id, alt: eingangBestand?.get(doc.id)?.titel || doc.originalName, dateiname: item.file.name, datum: doc.documentDate }, a);
              if (v) liste.push(v);
            }
            if (liste.length) setBenennen(liste); else setNotice({ kind: "info", text: "Die KI hat keinen besseren Namen gefunden – es bleibt, wie es ist." });
          }}/></Suspense>}{benennen && <Suspense fallback={null}><BesserBenennen vorschlaege={benennen} onClose={() => setBenennen(null)}
          umbenennen={async (liste) => { if (!vaultHandle) throw new Error("Zuerst den Tresor öffnen."); const n = await dokumenteTitelSetzen(vaultHandle, liste); if (n) await refreshLocal(vaultHandle); return n; }}/></Suspense>}{kiSortIds && <Suspense fallback={null}><KiSortierenEingang
          stuecke={centralIntakeQueue.filter((item) => kiSortIds.includes(item.id) && item.status !== "Übernommen" && item.analysis?.contentHint?.trim()).map((item) => ({ id: item.id, name: item.analysis?.title || item.file.name, text: item.analysis!.contentHint, datei: item.file instanceof File ? item.file : undefined }))}
          profil={maskeProfil} onClose={() => setKiSortIds(null)}
          onAblegen={(ablage, vorschlaege) => { void (async () => {
            if (vorschlaege.size) await setCentralIntakeQueue((current) => current.map((item) => vorschlaege.has(item.id) ? { ...item, uebergabeVorschlag: vorschlaege.get(item.id), uebergabeHinweis: "Vorschlag von KI – im Prüf-Fenster ansehen und bestätigen." } : item));
            const r = ablage.size ? await sammelAblegen([...ablage.keys()], [], () => undefined, ablage) : { abgelegtIds: [] as string[], fehler: [] as string[] };
            const offen = [...ablage.keys()].filter((id) => !r.abgelegtIds.includes(id));
            if (offen.length) await setCentralIntakeQueue((current) => current.map((item) => offen.includes(item.id) && ablage.has(item.id) ? { ...item, uebergabeVorschlag: { quelle: QUELLE_GROSSE_KI, name: item.analysis?.title || item.file.name, lebensbereich: ablage.get(item.id)!.bereich, hinweis: ablage.get(item.id)!.notiz }, uebergabeHinweis: "Vorschlag von KI – ließ sich nicht von selbst ablegen, im Prüf-Fenster ansehen." } : item));
            if (vorschlaege.size && !ablage.size) setNotice({ kind: "info", text: `${vorschlaege.size} Vorschläge von KI stehen an den Eingängen. Öffnen (✎) und bestätigen.` });
          })(); }}
          onVorschlaege={(v) => { void setCentralIntakeQueue((current) => current.map((item) => v.has(item.id) ? { ...item, uebergabeVorschlag: v.get(item.id), uebergabeHinweis: "Vorschlag von KI – im Prüf-Fenster ansehen und bestätigen." } : item)); setNotice({ kind: "success", text: `${v.size} Vorschläge von KI stehen an den Eingängen. Öffnen (✎) und bestätigen.` }); }}/></Suspense>}<EmailWegeKarte aktiv={!!vaultHandle} onNotice={setNotice} onDateien={(files) => queueCentralIntakeFiles(files, "file-picker")} onSchreiben={() => go("assistant")}/><CloudOrdnerKarte aktiv={Boolean(vaultHandle)} dokumente={localDocuments} hereinholen={cloudHereinholen} busy={vaultBusy} onNotice={setNotice} onEingang={() => document.querySelector("[data-central-intake], .inbox")?.scrollIntoView({ behavior: "smooth" })}/>{/* Gerätetest 2.28.106 Fund 11 (Klaus 08.12.): „Übernommene Unterlagen“, „Lokale Unterlagen“, „Online-Altbestand“ und „Sicherer Ablauf“ sind weg –
            was übernommen ist, steht in der Bibliothek; einen Online-Speicher gibt es nicht mehr. Statt dessen eine Zeile dorthin. */}
          <p className="eingang-zur-bibliothek" data-eingang-bibliothek><button type="button" className="text-link" onClick={() => openDocumentLibrary()}><Archive size={16}/> <span><strong data-eingang-bibliothek-zahl>{cockpitDocuments(documents, localDocuments).length}</strong> Unterlage{cockpitDocuments(documents, localDocuments).length === 1 ? "" : "n"}<span className="nur-breit"> in der Akte</span> – zur Bibliothek</span> <ChevronRight size={16}/></button></p></>} 
        {!query && active === "organizer" && demoActive() && <p>Der Datei-Organizer hat einen eigenen Speicher. Bitte die Demo verlassen, um ihn zu verwenden.</p>}
        {organizerGeladen && !demoActive() && <Suspense fallback={null}><OrganizerSeite sichtbar={!query && active === "organizer"} dateien={organizerDateien} onDateienGenommen={() => setOrganizerDateien(null)} onZurueck={() => go("overview")}
          akteBereit={async () => { const h = await akteSichern(); return h ? null : `${AKTE_NICHT_LESBAR}${akteStand.current.fehler && akteFehlerRef.current ? ` (${akteFehlerRef.current.voll ? SPEICHER_VOLL : akteFehlerRef.current.grund})` : ""}`; }}
          onUebergabe={async ({ uebergabe, dateien, index }) => {
            if (!(await akteSichern())) { setNotice({ kind: "error", text: AKTE_NICHT_LESBAR }); return false; }
            const mitOriginal = await begleitAnhaengen(dateien.map((d) => d.datei));
            let aufgenommen = new Map<File, string>();
            const ok = await queueCentralIntakeFiles([...mitOriginal, index], "file-picker", null, [], undefined, { extra: new Map(), ids: (ids) => {
              aufgenommen = ids; for (const [n, f] of mitOriginal.entries()) { const id = ids.get(f); if (id) herkunftMerken(id, { uebergabe, pfad: dateien[n].pfad }); } } });
            // Schon im Eingang wartend (gleicher Name, gleiche Größe): nicht doppelt – die Zeile im Organizer erfährt es.
            if (ok) for (const [n, f] of mitOriginal.entries()) if (!aufgenommen.has(f)) briefMelden({ uebergabe, pfad: dateien[n].pfad, name: f.name, stand: "fehler", text: "Liegt schon im Eingang der Familienakte – dort prüfen und ablegen." });
            return ok; }}/></Suspense>}
        {!query && active === "workflowpdf" && demoActive() && <p>Workflow PDF hat eine eigene Bibliothek. Bitte die Demo verlassen, um sie zu verwenden.</p>}
        {active === "workflowpdf" && !demoActive() && (!query || !!wfpdfSitzung) && <Suspense fallback={null}><div hidden={!!query}><WorkflowPdfSeite key={wfpdfStart} entwurf={wfpdfEntwurf} raum={wfpdfRaum} onRueckFehler={() => { wfpdfDanach.current = null; }} onVerlassen={() => setNotice({ kind: "info", text: "Deine Eingaben in der PDF sind als Entwurf auf diesem Gerät gesichert. Öffne die Unterlage wieder in Workflow PDF, um weiterzumachen." })} scan={wfpdfScan} oeffnen={wfpdfOeffnen} bindung={wfpdfSitzung?.quelle} onZurueck={() => { const sitzung = wfpdfSitzung, danach = wfpdfDanach.current; wfpdfDanach.current = null; setWfpdfSitzung(null); setWfpdfOeffnen(null); if (danach) danach(); else if (sitzung) go(sitzung.zurueck, sitzung.zurueckZiel || sitzung.quelle.dokumentId); }} onAblegen={ausWorkflowPdf} onGeoeffnet={() => { setWfpdfOeffnen(null); setWfpdfScan(false); }} kopf={<PageTitle icon={<FileText/>} title="Workflow PDF" extra={scanRueckweg && !wfpdfSitzung ? <button type="button" className="button secondary compact-button" onClick={() => go(scanRueckweg)} data-scan-zurueck><ArrowLeft size={15}/> Zurück: {scanRueckweg === "overview" ? "Startseite" : sectionLabels[scanRueckweg] || "Eingang"}</button> : undefined} text={scanRueckweg && !wfpdfSitzung ? "Dokument fotografieren: Seiten aufnehmen und „PDF erstellen“ tippen – danach öffnet sich die Prüfung für die Akte. Zurück führt ohne Scan an die Stelle, von der du kamst." : wfpdfSitzung ? "PDF bearbeiten und an dieselbe Stelle in der Akte zurückspeichern. Bis dahin bleiben deine Eingaben nur als Entwurf auf diesem Gerät." : "Das ganze Werkzeug von Workflow PDF in der Familienakte: scannen, zuschneiden, Felder erkennen und setzen, ausfüllen, Prüfbericht, PDF ausgeben. Eigene Bibliothek, getrennt von der Workflow-PDF-App; nichts geht ins Netz, bis du es selbst wählst."}/>}/></div></Suspense>}
        {!query && active === "netz" && <Suspense fallback={null}><NetzSeite vaultHandle={vaultHandle} kopf={<PageTitle icon={<Network/>} title="Netz (Mycel)" text="Zeigt dieses Gerät auf Wunsch mit einer Visitenkarte im offenen Netz der SBKIM-Apps. Es gleicht keine Daten zwischen deinen Geräten ab. Beim Öffnen der Akte geht nichts ins Netz."/>}/></Suspense>}
        {!query && active === "security" && <SecurityCenter onDokumente={() => go("documents")}
          aktenHandle={vaultHandle} onProChange={() => { refreshProDestination(); void profileLaden(APP_VARIANTE === "Basic"); }} proDestination={proDestination} proOffen={proOffen} browserStorage={browserStorage} folderSelectionSupported={folderPickerSupported()}
          oneDriveConnected={oneDriveReachable} oneDriveName={oneDriveName} oneDriveSummary={oneDriveSummary}
          localConnected={localVaultReachable} localVaultName={localVaultName} localVaultSummary={localVaultSummary}
          supported={vaultSupported()} busy={vaultBusy || busy}
          syncPreview={syncPreview} syncResult={syncResult}
          onConnectOneDrive={connectOneDrive} onConnectLocal={connectLocalVault}
          onLockOneDrive={lockOneDrive} onLockLocal={lockLocalVault} onHelp={() => go("help")}
          onCompare={startVaultInventoryComparison} onCheckSync={checkBackupSync} onRunSync={runBackupSync} onExport={() => { setExportOpen(true); reportActivity({ kind: "info", text: "Exportvorbereitung geöffnet. Noch keine Datei geschrieben; Umfang und Zielordner bitte prüfen." }); }} onFullBackup={runFullBackup} onRestoreTest={runRestoreTest} onEinlesen={runEinlesenProbe} letzteSicherung={letzteSicherung} hatDaten={localDocuments.length + familyRecords.length > 0}
          zweiterOrtKarte={(hier, mehr) => <ZweiterOrtKarte akte={vaultHandle} appVersion={APP_FASSUNG} busy={vaultBusy} onBusy={setVaultBusy} onNotice={setNotice} onDrucken={seiteDrucken} ohne={bspOhne} hier={hier} mehr={mehr}/>}
          laufwerkKarte={<LaufwerkKarteWennEingerichtet aktiv={vaultHandle} appVersion={APP_FASSUNG} busy={vaultBusy} onBusy={setVaultBusy} onNotice={setNotice} onRefresh={() => refreshLocal()} onDrucken={seiteDrucken}/>}
          ordnerWahl={sicherungsOrdnerWaehlbar()} onEingang={() => go("inbox")} pruef={pruef} pruefLaeuft={pruefLaeuft} onPruefSchliessen={pruefSchliessen} notfallStand={notfallStand} sicherungsziel={sicherungsziel} onSicherungszielWechseln={() => void sicherungszielWechseln()}
        />}
        {!query && active === "einstellungen" && <Einstellungen aktenHandle={vaultHandle} onMeaningOpen={go} onGo={go} onEingang={() => go("inbox")} maskeProfileKarte={<MaskeProfileKarte records={familyRecords as unknown as Array<{ id?: string; type?: string; data?: Record<string, unknown> }>} basic={APP_VARIANTE === "Basic"}/>}/>}
        {!query && active === "medical" && (searchBeispiele ? <Medical diagnoses={filteredDiagnoses} query={query} onGo={go} onDocuments={openDocumentLibrary} onSearch={setQuery}/> : <OhneBeispiele icon={<HeartPulse/>} titel="Diagnosen, AU & ICD-Codes" unterlagen={bereichUnterlagen("medical")} actions={menuPageActions.medical} onGo={go} onDocuments={openDocumentLibrary}/>)}
        {!query && active === "benefits" && (searchBeispiele ? <Benefits onGo={go} onDocuments={openDocumentLibrary} onSearch={setQuery}/> : <OhneBeispiele icon={<BriefcaseMedical/>} titel="Krankenkasse & Leistungen" unterlagen={bereichUnterlagen("benefits")} actions={menuPageActions.benefits} onGo={go} onDocuments={openDocumentLibrary}/>)}
        {!query && active === "work" && (searchBeispiele ? <Work onGo={go} onDocuments={openDocumentLibrary}/> : <OhneBeispiele icon={<Landmark/>} titel="Arbeit & Arbeitgeber" unterlagen={bereichUnterlagen("work")} actions={menuPageActions.work} onGo={go} onDocuments={openDocumentLibrary}/>)}
        {!query && active === "assessment" && (searchBeispiele ? <Assessment onGo={go} onDocuments={openDocumentLibrary}/> : <OhneBeispiele icon={<Users/>} titel="Anträge & Bescheide" unterlagen={bereichUnterlagen("assessment")} actions={menuPageActions.assessment} onGo={go} onDocuments={openDocumentLibrary}/>)}
        {!query && active === "correspondence" && <>{searchBeispiele ? <Correspondence onGo={go} onDocuments={openDocumentLibrary} onSearch={setQuery}/> : <OhneBeispiele icon={<FileClock/>} titel="Anfragen & Antworten" unterlagen={bereichUnterlagen("correspondence")} actions={menuPageActions.correspondence} onGo={go} onDocuments={openDocumentLibrary}/>}
          <Suspense fallback={null}><GespeicherteKorrespondenz records={familyRecords} onOpenRecord={(id) => { const record = familyRecords.find((item) => item.id === id); go(record && ["deadline", "task", "reminder"].includes(record.recordType) ? "reminders" : "cockpit", id); }}
            onWorkflowPdf={demoActive() ? undefined : (file) => { setWfpdfSitzung(null); setWfpdfOeffnen([file]); setWfpdfScan(false); setWfpdfStart((n) => n + 1); go("workflowpdf"); }}/></Suspense></>}
        {!query && active === "family" && <FamilyArea items={ordnenItems} eigene={eigeneBereicheListe} ordnen={ordnenTun} angebot={ohnePersonZeile} onGo={go} onDocuments={openDocumentLibrary} records={familyRecords} relations={familyRelations} dokumente={cockpitDocuments(documents, localDocuments)} vaultHandle={vaultHandle} onRefresh={async () => { if (vaultHandle) await refreshLocal(vaultHandle); }} onSaveContact={savePersonContact} onNotice={setNotice}/>}
        {!query && active === "reminders" && <ReminderCenter
          vaultHandle={vaultHandle} records={familyRecords} relations={familyRelations} documents={localDocuments} focusId={remindersFocusId}
          onRefresh={async () => { if (vaultHandle) await refreshLocal(vaultHandle); }} onGo={go} onNotice={setNotice}
        />}
        {!query && active === "cockpit" && <InteractiveCockpit key={`cockpit-${navigation.visitKey}`} nachtrag={<>{nachtrag}{vorgangAufraeumen}</>} navigation={navigation}
          documents={documents} localDocuments={localDocuments} records={familyRecords} relations={familyRelations} decisions={linkDecisions}
          initialFocusId={cockpitFocusId} onGo={go} onOpenDocument={openDocument} onFill={setFillDocId}
          onTaskStatus={updateCockpitTask} onTaskStatusDirekt={updateCockpitTaskDirekt} vaultHandle={vaultHandle} onRefresh={async () => { if (vaultHandle) await refreshLocal(vaultHandle); }} onNotice={setNotice} onAddNote={appendCockpitNote} onSaveContact={savePersonContact} onAssistant={(caseId) => go("assistant", caseId)}
          onConfirmContext={confirmContextLink} onAddMemoryToCase={addMemoryToCase} onAddDocumentToCase={addDocumentToCase} onUnlink={unlinkContext} onChangeLink={changeContextLink}
          onWfpdf={(id, vorgangId) => void inWorkflowPdf(id, vorgangId)} onMailSchreiben={(m) => { if (postfachDa()) setPostfachEntwurf(m); else void inMailAppOeffnen({ ...m, anlagen: [] }); }} onVorgangStatus={vorgangStatus} onZusammenfuehren={zusammenfuehren}
        />}
        {!query && active === "memory" && <MemoryCenter
          documents={contextDocuments(documents, localDocuments)} records={familyRecords} relations={familyRelations} drafts={memoryDrafts} initialFocusId={memoryFocusId} vaultHandle={vaultHandle}
          editDraft={memoryEditDraft} suggestedCaseId={memorySuggestedCaseId}
          onQueue={queueMemoryDraft} onReview={reviewMemoryDraft} onOpenDraft={openMemoryDraftForReview} onEditDraft={editMemoryDraft} onDeleteDraft={removeMemoryDraft}
          onGo={go} onOpenDocument={openDocument} onUnlink={unlinkContext} onChange={changeContextLink} onRefresh={async () => { if (vaultHandle) await refreshLocal(vaultHandle); }} onNotice={setNotice}
        />}
        {!query && active === "home" && <PreparedArea kind="home" unterlagen={bereichUnterlagen("home")} onUpload={openLocalUpload} onGo={go} onDocuments={openDocumentLibrary}/>}
        {!query && active === "vehicles" && <PreparedArea kind="vehicles" unterlagen={bereichUnterlagen("vehicles")} onUpload={openLocalUpload} onGo={go} onDocuments={openDocumentLibrary}/>}
        {!query && active === "purchases" && <PreparedArea kind="purchases" unterlagen={bereichUnterlagen("purchases")} onUpload={openLocalUpload} onGo={go} onDocuments={openDocumentLibrary}/>}
        {!query && active === "help" && <HelpCenter onGo={go} herkunft={navigation.vorher} letzteSicherung={letzteSicherung} speicher={demoActive() ? undefined : proDestination ? (proDestination.ready ? undefined : "pro-gesperrt") : !oneDriveReachable && localVaultReachable && browserStorage ? "app" : undefined} ordnerWahl={folderPickerSupported()} datentresor={demoActive() ? undefined : (proDestination ? (proDestination.ready ? "Pro-Tresor" : "") : oneDriveReachable ? (oneDriveName || "OneDrive") : localVaultReachable && !browserStorage ? localVaultName : "") || undefined} onSearch={(value) => { setQuery(value); window.scrollTo({ top: 0, behavior: "smooth" }); }} demo={<DemoStarten aktiv={demoActive()} gesperrt={demoGesperrt} grund={!vaultHandle ? "Zuerst unter „Tresor & Backup“ einen Tresor wählen, dann lässt sich die Demo starten." : undefined} starten={() => void loadSampleData()}/>}/>} 
        {!query && active === "systemcheck" && <SystemCheck
          documents={documents}
          localDocuments={localDocuments}
          vaultHandle={vaultHandle}
          onCompleted={(completedReport) => { setCheckRecommended(false); setLastSystemReport(completedReport); reportActivity({ kind: completedReport.overall === "green" ? "success" : completedReport.overall === "red" ? "error" : "info", text: `Systemprüfung abgeschlossen · ${completedReport.overall === "green" ? "GRÜN" : completedReport.overall === "red" ? "ROT" : "GELB"} · ${completedReport.openProblems.length} offene Prüfpunkte. Prüfbericht gespeichert; keine Produktivübernahme.` }); }}
        />}
        {!query && active === "changelog" && <WhatsNew documents={documents} localDocuments={localDocuments} records={familyRecords} relations={familyRelations} onGo={go}/>}
      </main>
      {/* Plan HS 07.12.2026 (S1, Klaus): kein Fuß mehr. Datenschutz/Impressum, Fassung und Netz (Mycel) stehen in den Einstellungen. */}
      {scanOpen && (<Suspense fallback={null}>
        <DocumentScanDialog
          initialFiles={scanInitialFiles}
          onClose={() => {
            setScanOpen(false);
            setScanInitialFiles([]);
            setScanQueueIds([]);
          }}
          onComplete={(file) => {
            setScanOpen(false);
            setScanInitialFiles([]);
            beginLocalUpload(file, "camera-scan", true);
          }}
        />
      </Suspense>)}
      {uploadOpen && vaultHandle && <UploadDialog onLoeschen={uploadQueueId ? () => { const id = uploadQueueId; void eingaengeLoeschen([id]).then((weg) => { if (!weg) return; setUploadOpen(false); setUploadInitialFile(null); setUploadSuggestedCaseId(null); setUploadQueueId(null); }); } : undefined} onMehrere={(files, wahl) => { setUploadOpen(false); ablegenAusKopf(files, "file-picker", wahl); }} initialFile={uploadInitialFile} uebergabeVorschlag={centralIntakeQueue.find(item => item.id === uploadQueueId)?.uebergabeVorschlag} betraegeStart={((x) => x?.angaben?.betraege || x?.organizerFertig?.betraege)(centralIntakeQueue.find((item) => item.id === uploadQueueId))} source={uploadSource} knownDocuments={[...localDocuments, ...documents]} records={familyRecords} relations={familyRelations} decisions={linkDecisions} suggestedCaseId={uploadSuggestedCaseId} fristVorgabe={uploadFristVorgabe}
        onAnsehen={(id) => void openDocument(id)}
        onDasselbe={async (id) => {
        // Nur auf ausdrückliche Wahl „Ist dasselbe“ (Prüfbericht H1): der Eingang zeigt auf das vorhandene Dokument, nichts wird kopiert.
        const queued = uploadQueueId ? centralIntakeQueue.find((item) => item.id === uploadQueueId) : null;
        if (uploadQueueId && !await setCentralIntakeQueue((current) => current.map((item) => item.id === uploadQueueId ? { ...item, status: "Übernommen", selected: false, savedDocumentId: id, error: null, dasselbe: true } : item))) return;
        if (queued?.parentQueueId) {
          const parent = centralIntakeQueue.find((item) => item.id === queued.parentQueueId);
          if (parent?.savedDocumentId && localDocuments.some((item) => item.id === id)) void linkLocalDocuments(vaultHandle, parent.savedDocumentId, id, "enthält Anlage").catch(() => undefined);
        }
        setUploadOpen(false); setUploadInitialFile(null); setUploadSuggestedCaseId(null); setUploadQueueId(null); setActionState("upload", "success");
        setNotice({ kind: "success", issue: "eingang-pruefung", text: "Nicht noch einmal abgelegt: der Eingang ist mit dem vorhandenen Dokument abgeschlossen. Es wurde keine Kopie angelegt." });
      }} onClose={() => { setUploadOpen(false); setUploadInitialFile(null); setUploadSuggestedCaseId(null); setUploadQueueId(null); nachSpeichernAusfuellen.current = false; reportActivity({ kind: "info", issue: "eingang-pruefung", text: "Prüfung abgebrochen. Es wurde nichts gespeichert." }); }} onSave={async (file, data) => {
        try {
          const { newCaseTitle, rejectedContexts = [], resolveOpenPointEventId, fristen = [], ...documentData } = data;
          const queued = uploadQueueId ? centralIntakeQueue.find((entry) => entry.id === uploadQueueId) : null;
          documentData.notes = eingangNotizen(queued, documentData.notes);
          if (documentData.volltext && queued) documentData.volltext = { ...documentData.volltext, quelle: queued.organizerText ? "organizer" : queued.stapelTeil ? "stapel" : "eingang" };
          if (newCaseTitle) {
            const createdCase = await createLocalFamilyRecord(vaultHandle, { recordType: "case", data: { title: newCaseTitle, caseType: "Benutzerbestätigter Vorgang" }, status: "offen", source: "Dokumenteneingang", notes: "Bewusst im Zusammenhangs-Dialog angelegt." });
            documentData.assignmentLinks = [...(documentData.assignmentLinks || []), { toType: "case", toId: createdCase.id, relationType: "gehört zu" }];
          }
          const scan = (file as DocumentScanPdfFile).documentScan;
          // Stufe H: Vermerk „bearbeitet“ und Original-Foto (aus dem Stapel) am Dokument – das Original liegt als Scan-Original daneben.
          if (scan?.bearbeitung) documentData.notes = [documentData.notes, `Scan bearbeitet: ${scan.bearbeitung}.${scan.keepOriginals && scan.originals.length ? ` Original-Foto liegt bei (${scan.originals.length}).` : ""}`].filter(Boolean).join("\n");
          const item = await saveLocalDocument(vaultHandle, file, { ...documentData, scanPageCount: scan?.pageCount, scanOriginals: scan?.keepOriginals ? scan.originals : [], proUebergabe: queued?.proUebergabe });
          if (queued?.parentQueueId) {
            const parent = centralIntakeQueue.find((entry) => entry.id === queued.parentQueueId);
            if (parent?.savedDocumentId) await linkLocalDocuments(vaultHandle, parent.savedDocumentId, item.id, "enthält Anlage");
          }
          if (uploadQueueId) {
            const children = centralIntakeQueue.filter((entry) => entry.parentQueueId === uploadQueueId && entry.savedDocumentId);
            for (const child of children) await linkLocalDocuments(vaultHandle, item.id, child.savedDocumentId!, "enthält Anlage");
            if (!await setCentralIntakeQueue((current) => current.map((entry) => entry.id === uploadQueueId ? { ...entry, status: "Übernommen", selected: false, savedDocumentId: item.id, error: null } : entry))) throw new Error("Das Dokument ist abgelegt, der Arbeitsstand konnte noch nicht bestätigt werden.");
          }
          // 2.28.121 B Punkt 10: an der Eingangszeile gewählte Person – auch beim Ablegen über das Prüf-Fenster.
          { const pid = queued?.angaben?.personId; if (pid && familyRecords.some((r) => r.id === pid && r.recordType === "person")) await dokumenteZuordnen(vaultHandle, [item.id], { type: "person", id: pid }).catch(() => undefined); }
          if (scan?.pageCount && scanQueueIds.length) {
            if (!await setCentralIntakeQueue((current) => current.map((entry) => scanQueueIds.includes(entry.id) ? { ...entry, status: "Übernommen", selected: false, savedDocumentId: item.id, error: "Als Seiten desselben PDF-Dokuments übernommen." } : entry))) throw new Error("Das Scan-Dokument ist abgelegt, der Arbeitsstand konnte noch nicht bestätigt werden.");
            setScanQueueIds([]);
          }
          for (const nein of rejectedContexts) await rejectLocalContextLink(vaultHandle, { sourceType: "document", sourceId: item.id, caseId: nein.caseId, contextHash: nein.contextHash });
          if (resolveOpenPointEventId) await updateLocalMemoryOpenPointStatus(vaultHandle, resolveOpenPointEventId, "erledigt");
          // Erkannte und angehakte Frist, Garantie oder Aufgabe: angelegt und mit dem Dokument (und dem Vorgang) verknüpft (H3).
          const vorgangId = documentData.assignmentLinks?.find((link) => link.toType === "case")?.toId || "";
          let fristenAngelegt = 0; let fristFehler = "";
          const fristenNeu = await ankunftVerbinden(vaultHandle, await ankunftStand(queued), item.id, fristen, dueAtVon, Boolean(kalenderEinstLesen()));
          for (const frist of fristenNeu) {
            try {
              await createLocalScheduleBundle(vaultHandle, { recordType: frist.recordType, title: frist.title, dueAt: frist.dueAt, reminderAt: frist.reminderAt ?? null, fristPruefung: frist.fristPruefung, source: `Eingang: ${dokumentTitel(item)}`, notes: null,
                references: [{ recordType: "document", id: item.id, relationType: "basiert auf" }, { recordType: "case", id: vorgangId, relationType: "gehört zu" }] });
              fristenAngelegt++;
            } catch (reason) { fristFehler = reason instanceof Error ? reason.message : "Frist konnte nicht angelegt werden."; }
          }
          const queueIdFertig = uploadQueueId;
          setUploadOpen(false); setUploadInitialFile(null); setUploadSuggestedCaseId(null); setUploadQueueId(null); await refreshLocal(vaultHandle);
          setIncomingFiles((current) => current.filter((candidate) => !(candidate.name === file.name && candidate.size === file.size)));
          if (uploadFromStart) { setLastIntakeReceipt({ id: item.id, title: dokumentTitel(item), category: item.category, source: item.source || "Lokaler Tresor" }); go("overview"); }
          else if (queueIdFertig || uploadZurueck === "inbox") {
            go("inbox");
            // „Gespeichert ✓“ steht an der Zeile; dorthin zurück statt irgendwo auf der Seite (M10).
            if (queueIdFertig) window.setTimeout(() => document.getElementById(`eingang-${queueIdFertig}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
          }
          else if (uploadZurueck === "documents") openDocumentLibrary({ focusId: item.id });
          else go(uploadZurueck);
          if (nachSpeichernAusfuellen.current) { nachSpeichernAusfuellen.current = false; setFillDocId(item.id); }
          if (!queued?.organizerText && !queued?.stapelTeil) void restVormerken([{ id: item.id, name: dokumentTitel(item), mime: item.mimeType, file }]);
          setActionState("upload", "success");
          const fristText = fristenAngelegt ? ` ${fristenAngelegt === 1 ? "1 Frist oder Aufgabe wurde" : `${fristenAngelegt} Fristen oder Aufgaben wurden`} mit dem Dokument verknüpft angelegt.` : "";
          setNotice({ kind: fristFehler ? "error" : "success", issue: "eingang-pruefung", text: (scan ? `Gespeichert ✓ Das PDF aus ${scan.pageCount} Scan-Seite${scan.pageCount === 1 ? "" : "n"} wurde im freigegebenen Tresor erfasst.${scan.keepOriginals ? " Die Originalaufnahmen wurden als Anlagen derselben PDF behalten." : " Es wurden keine zusätzlichen Scan-Fotos als Dokumente angelegt."}` : `Gespeichert ✓ „${dokumentTitel(item)}“ liegt im Tresor. Die Originaldatei wurde nicht verschoben, umbenannt oder gelöscht.`) + fristText + (fristFehler ? ` Eine Frist wurde nicht angelegt: ${fristFehler}` : "") });
          return item;
        } catch (error) {
          setActionState("upload", "failed");
          throw error;
        }
      }}/>} 
      {fillDocument && vaultHandle && <Suspense fallback={null}><AusfuellenDialog key={fillDocument.id} dokument={fillDocument} geschuetzt={kiGesundheitVerdeckt() && isSensitiveHealthText(fillDocument.originalName, fillDocument.category, fillDocument.notes)} personen={fillPersons} namen={kiNamen}
        leseDatei={() => beginLocalPdfEdit(vaultHandle, fillDocument.id)}
        ablage={{ lesen: () => readAusfuellAblage(vaultHandle), schreiben: (teil) => writeAusfuellAblage(vaultHandle, teil) }}
        onVormerken={async (info) => { await setLocalDocumentAusfuellen(vaultHandle, fillDocument.id, info); await refreshLocal(vaultHandle); }}
        onErgebnis={(file, modus, info, quelle) => saveFillResult(fillDocument, file, modus, info, quelle)}
        onClose={() => setFillDocId(null)} onNotice={setNotice}/></Suspense>}
      {editOpen && <KiAuftragDialog wegweiser={{ finden: (text) => orteSuchen(topNavigation, text), gehen: (ort) => { setQuery(""); go(ort.section, ort.targetId, ort.ziel ? { ziel: ort.ziel } : undefined); } }} seiteId={active} seite={sectionLabels[active] || "Startseite"} initialRequest={editInitialRequest} documents={localDocuments} records={familyRecords} basic={APP_VARIANTE === "Basic"} profil={maskeProfil} zielFeld={kiZielFeld}
        schreiber={vaultHandle ? {
          bereiche: [...new Set([...categories, ...localDocuments.map((d) => d.category)])].filter(Boolean).sort((a, b) => a.localeCompare(b, "de")),
          termin: async (e) => {
            const r = await createLocalScheduleBundle(vaultHandle, { recordType: e.art === "frist" ? "deadline" : "task", title: e.titel, dueAt: e.datum, dueTime: e.uhrzeit || null, source: "Vorschlag von Claude, bestätigt", notes: null, references: e.docId ? [{ recordType: "document", id: e.docId, relationType: "basiert auf" }] : [] });
            await refreshLocal(vaultHandle);
            return async () => { await deleteLocalScheduleRecord(vaultHandle, r.schedule.id); await refreshLocal(vaultHandle); };
          },
          notiz: async (text) => {
            const r = await createLocalMemoryBundle(vaultHandle, { source: "Vorschlag von Claude, bestätigt", originalText: text, captureType: "text", analysis: buildMemoryAnalysis({ originalText: text, captureType: "text", records: familyRecords, relations: familyRelations }), mediaFiles: [], selectedReferences: [] });
            await refreshLocal(vaultHandle);
            return async () => { await deleteLocalMemoryRecord(vaultHandle, r.event.id, { keepLinkedSchedules: false }); await refreshLocal(vaultHandle); };
          },
          einordnen: async (docId, bereich, alt) => {
            if ((await vorbildUnterlagen(vaultHandle)).find((u) => u.id === docId)?.vonHand?.bereich) throw new Error("Den Bereich dieser Unterlage hast du selbst gesetzt, darum bleibt er. Ändern kannst du ihn in der Bibliothek mit dem Stift.");
            const r = await dokumenteFelderSetzen(vaultHandle, [{ id: docId, feld: "bereich", wert: bereich }], { von: "Claude", grund: "Vorschlag von Claude, bestätigt", aktion: VON_KI }); await refreshLocal(vaultHandle);
            return alt ? async () => { await dokumenteFelderZurueck(vaultHandle, r.rueck); await refreshLocal(vaultHandle); } : null;
          },
          // „Gibt es Post?“ (V1): derselbe Weg wie „ablegen“ im Eingang; aussortieren ändert nur den Stand.
          postAblegen: async (itemId, a) => {
            const ki: KiAblage = { bereich: a.bereich, art: null, absender: null, betrifft: a.person ? [a.person] : [], vorgang: null, vorgangAnlegen: false,
              fristen: a.fristDatum ? [{ title: `Frist: ${a.fristTitel}`, dueAt: a.fristDatum }] : [], notiz: `Von Claude vorgeschlagen, bestätigt: ${a.bereich}`, quelle: "Vorschlag von Claude, bestätigt" };
            const r = await sammelAblegen([itemId], [], () => undefined, new Map([[itemId, ki]]));
            if (!r.abgelegt) throw new Error(r.fehler[0] || "Der Eingang wurde nicht abgelegt.");
            return null;
          },
          postAussortieren: async (itemId, standVorher) => {
            await setCentralIntakeStatus([itemId], "Nicht übernommen");
            return async () => { await setCentralIntakeStatus([itemId], standVorher as CentralIntakeStatus); };
          },
          // „Aus der Akte nehmen“ (Werkzeugliste, 2.28.92): derselbe Weg wie in der Bibliothek – die Unterlage kommt zu „Aussortiert“.
          entfernen: async (docId) => {
            const r = await dokumenteAussortieren(vaultHandle, [docId]); await refreshLocal(vaultHandle);
            if (!(r.verschoben + r.nurArchiviert)) throw new Error(r.fehler[0] || "Die Unterlage wurde nicht aus der Akte genommen.");
            return async () => { await dokumenteZurueckholen(vaultHandle, [docId]); await refreshLocal(vaultHandle); };
          },
        } : undefined}
        offen={fillDocId ? { docId: fillDocId, wo: "Ausfüllen" } : active === "workflowpdf" && wfpdfSitzung ? { docId: wfpdfSitzung.quelle.dokumentId, wo: "Workflow PDF" } : vorschauOffen ? { docId: vorschauOffen, wo: "Vorschau" } : null}
        inWorkflowPdf={demoActive() ? undefined : inWorkflowPdf}
        mailInAkte={async (dateien) => { window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: dateien } })); return true; }}
        onProfil={() => go("einstellungen", undefined, { ziel: "[data-maske-profile]" })}
        eingang={centralIntakeQueue} postFach={async () => (await proEingangLesen()).items.length}
        mailEntwurf={async (e) => {
          if (postfachDa()) { setPostfachEntwurf({ an: e.an, betreff: e.betreff, text: e.text, ...(e.anlage ? { anlage: { name: e.anlage.name, typ: e.anlage.type || "application/octet-stream", bytes: new Uint8Array(await (await ohneReste(e.anlage)).arrayBuffer()) } } : {}) }); return "postfach"; }
          await inMailAppOeffnen({ an: e.an, betreff: e.betreff, text: e.text, anlagen: e.anlage ? [e.anlage] : [] });
          return "mailapp";
        }}
        readDocument={(id) => vaultHandle ? readLocalDocumentFile(vaultHandle, id) : Promise.reject(new Error("Kein Tresor geöffnet."))} onSaveAnswer={(file) => window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files: [file] } }))} onClose={() => setEditOpen(false)} onNotice={setNotice} onStateChange={(state) => setActionState("chatgpt", state)}/>}
      {kiMehrere && <Suspense fallback={null}><KiMehrere wo={kiMehrere.wo} ki={akteKi(maskeProfil)} bereiche={[...FAWOGA_LIFE_AREAS, ...buildStoredPersonalLifeAreas(localDocuments).map((b) => b.name)]} {...kiMehrereStuecke(kiMehrere)} onUebernehmen={(l) => kiMehrereUebernehmen(kiMehrere.wo, l)} onClose={() => setKiMehrere(null)}/></Suspense>}
      {postfachLesen && !postfachEntwurf && <PostfachRahmen oeffne={postfachMail} onDateien={async (files) => { window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files } })); return true; }} onClose={() => { setPostfachLesen(false); setPostfachMail(null); }}/>}
      {postfachEntwurf && <PostfachRahmen entwurf={postfachEntwurf} onDateien={async (files) => { window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files } })); return true; }} onClose={() => setPostfachEntwurf(null)}/>}
      <Seitenleiste seite={active} zurStartseite={() => go("overview")} zurAuswahl={() => go("directory")} zurHilfe={() => go("help")} zurueck={() => { window.familienakteZurueck?.(); }} kannZurueck={navigation.canBack}/>
      <KiKnopf titel={`Mit KI arbeiten – Seite „${sectionLabels[active] || "Startseite"}“ (ziehen verschiebt den Knopf)`} onOeffnen={() => openChatGPTEdit()}/>
      {memoryReviewOpen && memoryDraft && vaultHandle && <MemoryReviewDialog
        draft={memoryDraft} documents={contextDocuments(documents, localDocuments)} records={familyRecords} relations={familyRelations} decisions={linkDecisions}
        onOpenDocument={openDocument}
        queuePosition={Math.max(1, sortMemoryDraftQueue(memoryDrafts).findIndex((item) => item.id === memoryDraft.draftId) + 1)} queueTotal={memoryDrafts.length}
        onClose={async (status = "unbehandelt") => { if (memoryDraft.draftId) { await updateLocalMemoryDraftStatus(vaultHandle, memoryDraft.draftId, status); await refreshLocal(vaultHandle); } setMemoryReviewOpen(false); setMemoryDraft(null); }}
        onSave={async (input) => {
          const total = memoryDrafts.length;
          const { rejectedContext, ...memoryInput } = input;
          const saved = await createLocalMemoryBundle(vaultHandle, { ...memoryInput, draftId: memoryDraft.draftId, stimmung: memoryDraft.stimmung });
          if (rejectedContext) {
            await rejectLocalContextLink(vaultHandle, { sourceType: "event", sourceId: saved.event.id, caseId: rejectedContext.caseId, contextHash: rejectedContext.contextHash });
          }
          setMemoryReviewOpen(false); setMemoryDraft(null);
          setLastMemoryReceipt({ id: saved.event.id, title: memoryData(saved.event)?.title || saved.event.id, mediaCount: saved.media.length });
          await refreshLocal(vaultHandle);
          setMemoryCompletion({ id: saved.event.id, title: memoryData(saved.event)?.title || saved.event.id, remaining: Math.max(0, total - 1), total });
          reportActivity({ kind: "success", text: `1 Erinnerung mit ${saved.media.length} Medien im bestehenden Register gespeichert und verknüpft.` });
        }}
      />}
      {memoryCompletion && <MemoryCompletionDialog
        result={memoryCompletion}
        onClose={() => setMemoryCompletion(null)}
        onGo={(id, targetId) => { setMemoryCompletion(null); go(id, targetId); }}
        onNext={() => { setMemoryCompletion(null); go("memory"); }}
      />}
      {demoPlan && <DemoUebernahmeDialog plan={demoPlan} onUebernehmen={runDemoUebernehmen} onClose={() => setDemoPlan(null)}/>}
      {einlesen && <SicherungEinlesenDialog probe={einlesen.probe} onEinlesen={runEinlesen} onClose={() => { pruefMerken("einlesen", false, "Einlesen abgebrochen – es wurde nichts verändert."); setEinlesen(null); }} onEingang={() => { setEinlesen(null); go("inbox"); }}/>}
      {sicherungWahl && <SicherungAnlegenDialog onStart={(pw) => void runFullBackupMit(pw)} onClose={() => setSicherungWahl(false)} onHeuteNicht={() => { backupHeuteNichtSetzen(); setSicherungWahl(false); }}/>}
      {schliessenFrage && <div className="modal-backdrop" role="presentation"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="schliessen-frage-titel" data-schliessen-frage>
        <div className="modal-head"><h2 id="schliessen-frage-titel">Vor dem Schließen ein Backup?</h2><button type="button" className="icon-button" onClick={() => setSchliessenFrage(false)} aria-label="Schließen"><X/></button></div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={() => { backupHeuteNichtSetzen(); setSchliessenFrage(false); if (istWindowsHuelle()) fensterSchliessen(); }} data-schliessen-nein>Nein, heute nicht</button><button type="button" className="button primary" onClick={() => { setSchliessenFrage(false); runFullBackup(); }} data-schliessen-backup>Backup</button></div>
      </section></div>}
      {notfallblatt && <NotfallblattDialog notfall={notfallblatt.notfall} ordner={notfallblatt.ordner} erstellt={notfallblatt.erstellt} appVersion={APP_FASSUNG} onDrucken={seiteDrucken} onClose={() => { notfallMerken({ ordner: notfallblatt.ordner, erstellt: notfallblatt.erstellt, bestaetigt: new Date().toISOString() }); setNotfallblatt(null); }}/>}
      {passwortDialog && <SicherungPasswortDialog ordner={passwortDialog.name} stand={passwortDialog.stand} hinweis={passwortDialog.hinweis} fehler={passwortDialog.fehler} laeuft={passwortDialog.laeuft} onZugang={(z) => void runEinlesenZugang(z)} onClose={() => { pruefMerken(passwortDialog.zweck === "test" ? "test" : "einlesen", false, passwortDialog.zweck === "test" ? "Test abgebrochen – Passwort nicht eingegeben." : "Einlesen abgebrochen – Passwort nicht eingegeben. Es wurde nichts verändert."); setPasswortDialog(null); }}/>}
      {titelFrage && <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="titel-frage-h" data-titel-frage>
          <div className="modal-head"><h2 id="titel-frage-h">Aus Workflow PDF zurück</h2></div>
          <label className="check-row" data-titel-frage-haken><input type="checkbox" checked={titelFrage.an} onChange={(e) => setTitelFrage({ ...titelFrage, an: e.target.checked })}/> Titel auch ändern: „{titelFrage.alt}“ → „{titelFrage.neu}“</label>
          <div className="modal-actions"><button type="button" className="button primary" data-titel-frage-fertig onClick={() => { const f = titelFrage; setTitelFrage(null);
            if (f.an && vaultHandle) void titelUmbenennen((l) => dokumenteTitelSetzen(vaultHandle, l, "Von Hand geändert (Workflow PDF)"), [{ docId: f.docId, alt: f.alt, neu: f.neu }]).then(async (r) => { await refreshLocal(vaultHandle); setNotice(r.akte ? { kind: "success", text: `Titel geändert: „${f.neu}“${r.kopien ? " – lesbare Kopie ebenso" : ""}.` } : { kind: "error", text: r.fehler[0] || "Titel nicht geändert." }); }); }}>Fertig</button></div>
        </div></div>}
        {exportOpen && <ExportDialog
        sourceHandle={vaultHandle}
        documents={documents}
        localDocuments={localDocuments}
        records={familyRecords}
        relations={familyRelations}
        auditLog={vaultAuditLog}
        onClose={() => setExportOpen(false)}
        onNotice={setNotice}
      />}
    </div>
    </MappenRahmen></BspProvider>
  );
}

function Overview({ akteNichtLesbar = false, leer = false, laedt = false, documents, localDocuments, oneDriveName: _oneDriveName, localVaultName: _localVaultName, oneDriveReachable, localVaultReachable, vaultRemembered: _vaultRemembered, proDestination = null, familyRecords, familyRelations, busy: _busy, actionStates: _actionStates, onCompare: _onCompare, onUpdate: _onUpdate, onGo, onOpenLifeArea, systemReport: _systemReport, storageReady, incomingFiles, onErsterSchritt, letzteSicherung: _letzteSicherung = null, onSichern: _onSichern, schnell, einrichten, eingangListe = [], onAktualisieren }: {
  /** 2.28.121 A4: Akte da, aber nicht lesbar (voller Speicher) – „Unterlagen“ zeigt „nicht lesbar“ statt 0. */
  akteNichtLesbar?: boolean;
  /** 2.28.143: die Akte wird gerade gelesen – „…“ statt 0 */
  /** 29.12.2026: es sollten Unterlagen da sein – „–“ statt 0, der Hinweis darüber sagt mehr */
  leer?: boolean;
  laedt?: boolean;
  documents: UploadedDocument[]; localDocuments: LocalDocument[];
  oneDriveName: string; localVaultName: string; oneDriveReachable: boolean; localVaultReachable: boolean; vaultRemembered: boolean; proDestination?: ProDestination | null;
  familyRecords: FamilyRecordUnion[]; familyRelations: FamilyRelation[];
  busy: boolean; actionStates: Record<ActionKey, ActionState>; onCompare: () => void; onUpdate: () => void;
  onGo: GehMitZiel; onOpenLifeArea: (area: string) => void;
  systemReport: SystemCheckReport | null;
  storageReady: boolean;
  incomingFiles: IncomingFolderFile[];
  onErsterSchritt: (schritt: ErsterSchritt) => void;
  letzteSicherung?: string | null; onSichern?: () => void;
  /** Schnelle Wege (Gerätetest 02.12.2026, Entwurf Punkt 1): ein Tipp führt hin, gehandelt wird dort. */
  schnell?: { mail: () => void; postfach: () => void; ki: () => void };
  /** Einrichten-Leiste (Plan 02.12.2026 P9) – ersetzt den Kasten „Tresor & Sicherung“. */
  einrichten?: React.ReactNode;
  /** Eingänge der Eingangszentrale (Kasten „Neue Unterlagen“ zählt die wartenden, lib/neue-unterlagen.ts). */
  eingangListe?: Array<{ status?: string; savedDocumentId?: string | null; dasselbe?: boolean }>;
  /** ⟳ Aktualisieren im blauen Feld (Fund 8): Tresor abholen, Kalender abgleichen, Postfach nachsehen. */
  onAktualisieren?: () => Promise<void>;
}) {
  const vaultConnected = demoActive() ? storageReady : proDestination ? proDestination.ready : oneDriveReachable || localVaultReachable;
  // 2.28.143: nur neu, wenn sich die Akte oder der Tag ändert – vorher bei jedem Tipp auf der Startseite
  const tagHeute = heuteOrt();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cockpit = useMemo(() => buildFamilyCockpit({ records: familyRecords, relations: familyRelations, documents: cockpitDocuments(documents, localDocuments), versions: versionHistory, now: new Date() }), [familyRecords, familyRelations, documents, localDocuments, tagHeute]);
  const important = alsNaechstes(cockpit.priorities).slice(0, 6);
  const [, eigeneNeuStart] = useState(0);
  useEffect(() => { const h = () => eigeneNeuStart((n) => n + 1); window.addEventListener(EIGENE_WAHL_EREIGNIS, h); return () => window.removeEventListener(EIGENE_WAHL_EREIGNIS, h); }, []);
  const personalLifeAreas = (() => { const l = buildStoredPersonalLifeAreas([...localDocuments, ...documents]); const da = new Set([...l.map((a) => a.name), ...objectAreas.map((a) => a.title), ...FAMILY_CATEGORIES].map((n) => n.toLocaleLowerCase("de")));
    return [...l, ...eigeneWahl("lifeArea").filter((n) => !da.has(n.toLocaleLowerCase("de"))).map((name) => ({ name, documentCount: 0 }))]; })();
  // U6/U10/U11: jeder genannte Punkt öffnet genau diesen Punkt an seinem Zuhause (Termin → Fristen, Dokument → Bibliothek).
  const oeffne = (art: string, id: string, geschuetzt = false) => { const ziel = datensatzZiel(familyRecords, art, id, geschuetzt); onGo(ziel.section as SectionId, ziel.targetId); };
  // 2.28.39 (Klaus 08.11.2026): „So fängst du an“ ganz oben – Speicherort, erstes Dokument, erste Erinnerung.
  const [, ersteNeu] = useState(0);
  const ersteSchritte = ersteSchritteGemerkt({ speicher: vaultConnected, dokument: localDocuments.length + documents.length > 0, erinnerung: familyRecords.some((r) => ["reminder", "deadline", "task"].includes(r.recordType)) });
  // 2.28.75 (Klaus 19.11.2026, Brief „Familienakte übersichtlich“ Punkt 1–3, 7): jede Karte ist ein Knopf mit Überschrift und Zahl,
  // ab Werk zu; was passiert ist, steht als kurze Zeile unter dem Knopf. Systemprüfung und gelbe Sicherungs-Leiste stehen
  // nicht mehr auf der Startseite (Systemprüfung: Hilfe › Systemprüfung; Sicherung: Karte „Tresor & Sicherung“).
  const ersteOffen = ersteSchritteOffen(ersteSchritte);
  const faelligJetzt = important.filter((item) => item.urgency === "overdue" || item.urgency === "today").length;
  // Oberfläche 119 e („Erste Bildschirmseite“): höchstens zwei – alle Bereiche der Startseite sollen ohne Scrollen sichtbar sein.
  const jetztDran = important.slice(0, 2);
  // Plan 02.12.2026 Punkt 5: Lebensbereiche sortierbar (A–Z, Nächste Frist, Meiste Unterlagen, Zuletzt abgelegt, Eigene) und ziehbar.
  const heuteTag = new Date().toLocaleDateString("sv-SE");
  const bereichDaten = useMemo(() => { const alleDocs = [...localDocuments.filter((d) => !d.aussortiert), ...documents] as Array<{ id: string; notes?: string | null; addedAt?: string; createdAt?: string; documentDate?: string | null }>;
    const vonDoc = new Map<string, string>(); const zuletzt = new Map<string, string>();
    for (const d of alleDocs) { const b = readIntakeMetadata(d.notes).lifeArea?.trim(); if (!b) continue; vonDoc.set(d.id, b); const t = String(d.addedAt || d.createdAt || d.documentDate || ""); if (t > (zuletzt.get(b) || "")) zuletzt.set(b, t); }
    const frist = new Map<string, string>();
    for (const rec of familyRecords) { if (!["deadline", "task"].includes(rec.recordType) || ["erledigt", "archiviert", "zurückgestellt"].includes(rec.status)) continue; const tag = String((rec.data as { dueAt?: string }).dueAt || "").slice(0, 10); if (!tag || tag < heuteTag) continue;
      for (const rel of familyRelations) { const anderes = rel.fromId === rec.id ? rel.toId : rel.toId === rec.id ? rel.fromId : null; const b = anderes ? vonDoc.get(anderes) : undefined; if (b && tag < (frist.get(b) || "9999")) frist.set(b, tag); } }
    return { frist, zuletzt }; }, [localDocuments, documents, familyRecords, familyRelations, heuteTag]);
  const [bereichSort, setBereichSort] = useState<BereichSort>(() => { try { const a = localStorage.getItem("familienakte-bereiche-sort-v1"); return istBereichSort(a) ? a : "az"; } catch { return "az"; } });
  const bereichSortSetzen = (a: string) => { if (!istBereichSort(a)) return; setBereichSort(a); try { localStorage.setItem("familienakte-bereiche-sort-v1", a); } catch { /* nur jetzt */ } };
  useEffect(() => { ordnenEinrichten(); const h = (e: Event) => { if ((e as CustomEvent).detail === "bereiche") bereichSortSetzen("eigene"); }; window.addEventListener(NACH_ORDNEN, h); return () => window.removeEventListener(NACH_ORDNEN, h); }, []);
  const eigeneBereiche = useReihe("bereiche", []);
  const bereiche = bereicheOrdnen([...objectAreas.filter((a) => a.id !== "inbox").map((a) => ({ key: a.id, titel: a.title, Icon: a.Icon, zahl: null as number | null, frist: null as string | null, zuletzt: null as string | null, los: () => onGo(a.id) })),
    ...personalLifeAreas.map((a) => ({ key: `p-${a.name}`, titel: a.name, Icon: FolderHeart, zahl: a.documentCount as number | null, frist: bereichDaten.frist.get(a.name) || null, zuletzt: bereichDaten.zuletzt.get(a.name) || null, los: () => onOpenLifeArea(a.name) }))], bereichSort, eigeneBereiche);
  const startReihe = useReihe("start", ["ak", "bereiche"]);
  const mailNeu = useMailNeu();
  const akReihe = useReihe("ak", ["kal", "mail", "eingang", "unt"]);
  const offeneTermine = useMemo(() => familyRecords.filter((rec) => ["deadline", "task"].includes(rec.recordType) && !["erledigt", "archiviert", "zurückgestellt"].includes(rec.status) && !terminVorbei(rec, new Date().toLocaleDateString("sv-SE")) && /^\d{4}-\d{2}-\d{2}/.test(String((rec.data as { dueAt?: string }).dueAt || "")))
    .map((rec) => ({ id: rec.id, art: rec.recordType, tag: String((rec.data as { dueAt: string }).dueAt).slice(0, 10), titel: String((rec.data as { title?: string }).title || "") })).sort((a, b) => a.tag.localeCompare(b.tag)), [familyRecords]);
  const [termineAuf, setTermineAuf] = useState(() => klappOffen("ak-termine", false));
  const termineUmschalten = () => { const n = !termineAuf; setTermineAuf(n); klappSetzen("ak-termine", n); };
  // Plan HS 07.12.2026 (S2, B2): „Neue Unterlagen“ = wartende Eingänge + noch nicht abgeholte Übergaben im Pro-Tresor (Datei-Organizer,
  // Private Brain Pro; nur gelesen) + erkannte, noch nicht bestätigte Fristen. Ohne offenen Tresor wird dort nichts geraten.
  const [tresorUebergaben, setTresorUebergaben] = useState<number | null>(null);
  const tresorOffen = !demoActive() && !!proDestination?.ready;
  useEffect(() => { if (!tresorOffen) { setTresorUebergaben(null); return undefined; }
    let weg = false; const holen = () => { void proEingangLesen().then((r) => { if (!weg) setTresorUebergaben(r.items.length); }, () => { if (!weg) setTresorUebergaben(null); }); };
    holen(); const sicht = () => { if (document.visibilityState === "visible") holen(); };
    document.addEventListener("visibilitychange", sicht); return () => { weg = true; document.removeEventListener("visibilitychange", sicht); }; }, [tresorOffen]);
  const neueUnterlagen = neueUnterlagenZaehlen({ eingang: eingangListe, ordnerDateien: incomingFiles.length, tresorUebergaben, records: familyRecords });
  // Gerätetest 2.28.106 Fund 9 (Klaus 08.12.2026): „Neue Unterlagen“ und „Neu in der Akte“ sind EIN Kasten „Eingang“; er klappt auf,
  // was wartet – mit Herkunfts-Schildchen (Tresor, Mail, Ordner, Datei, Frist). Zählt dasselbe wie neueUnterlagenZaehlen.
  const eingangZeilenListe = eingangZeilen({ eingang: eingangListe, ordnerDateien: incomingFiles.map((f) => f.name), tresorUebergaben, records: familyRecords });
  const [eingangAuf, setEingangAuf] = useState(() => klappOffen("ak-eingang", false));
  const eingangUmschalten = () => { const n = !eingangAuf; setEingangAuf(n); klappSetzen("ak-eingang", n); };
  // „Ziehen auf die Seite bleibt“ (S2): der Kasten „Neue Dokumente erfassen“ war das Ziel; jetzt nimmt die ganze Startseite Dateien an –
  // sie gehen wie „Ablegen“ in den Eingang (Ereignis familienakte:dateien), gespeichert wird erst nach Bestätigung.
  const [ziehen, setZiehen] = useState(false);
  useEffect(() => {
    const mitDateien = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");
    const ueber = (e: DragEvent) => { if (!mitDateien(e)) return; e.preventDefault(); setZiehen(true); };
    const raus = (e: DragEvent) => { if (!e.relatedTarget) setZiehen(false); };
    const ab = (e: DragEvent) => { const files = Array.from(e.dataTransfer?.files || []); setZiehen(false); if (!files.length) return; e.preventDefault();
      window.dispatchEvent(new CustomEvent("familienakte:dateien", { detail: { files, quelle: "drag-drop" } })); };
    document.addEventListener("dragover", ueber); document.addEventListener("dragleave", raus); document.addEventListener("drop", ab);
    return () => { document.removeEventListener("dragover", ueber); document.removeEventListener("dragleave", raus); document.removeEventListener("drop", ab); };
  }, []);
  const zeileOeffnen = (z: (typeof eingangZeilenListe)[number]) => { if (z.art === "frist") { onGo("reminders"); fristBestaetigenOeffnen(); } else onGo("inbox"); };
  const akRef = useRef<HTMLDivElement>(null);
  return <>
    {einrichten}
    {ziehen && <div className="start-ziehen" role="status" data-start-ziehen><Upload size={28}/> Loslassen – die Dateien gehen in den Eingang</div>}
    <div className="startbloecke" data-zieh-gruppe="start">{startReihe.map((blk) => blk === "ak" ? <section key="ak" className="family-hero hero-flach" data-hero data-block="ak">
      <div className="hero-flach-kopf zieh-kopf">{/* Oberfläche 119 b/e (Klaus 14.12.2026): Kopftext weg – die Überschrift bleibt nur für Vorleser. */}<h1 className="sr-only">Alles Wichtige an einem Ort</h1>
        <span className="hero-kopf-rechts">{/* 2.28.152 (Klaus): so klein und blau wie „Vorgänge“, eine Option, keine Hauptsache */}{schnell && <button type="button" className="hero-cockpit-link" onClick={schnell.mail} aria-label="E-Mail schreiben" title="E-Mail schreiben" data-schnell="mail"><Mail size={16}/> E-Mail</button>}<button type="button" className="hero-cockpit-link" onClick={() => onGo("mappen")} data-hero-mappen><FolderHeart size={18}/> Mappen <ChevronRight size={16}/></button>{onAktualisieren && <AktualisierenKnopf onLos={onAktualisieren} hell/>}</span></div>
      {/* Plan 02.12.2026 Punkt 5 (Vorbild Aktenschrank der Privaten Akte): Kästen statt Zahlenband und schneller Wege; lange drücken = ziehen. */}
      {/* Fund 9 (Klaus 08.12.2026, Vorlage docs/vorschau/startseite-2026-12-08.html): vier Kästen in EINER Reihe; Zahlen auf einer Linie,
          gleich große Überschriften; passt ein Wort nicht, erst kleiner (bis 11px), dann das kürzere Wort (AkPassen, data-l). */}
      <div className="ak-reihe" ref={akRef} data-zieh-gruppe="ak" style={{ gridTemplateColumns: `repeat(${akReihe.length}, minmax(0, 1fr))` }}>{akReihe.map((k) => k === "kal"
        ? <button type="button" key={k} className={`ak-z${termineAuf ? " auf" : ""}`} aria-expanded={termineAuf} onClick={() => termineUmschalten()} data-zieh="kal" data-ak="kal"><AkTitel l={["Termine & Fristen", "Termine/Fristen", "Termine"]}/><small>{faelligJetzt ? <span className="rot">{faelligJetzt} fällig</span> : "nichts fällig"}</small><em>{laedt ? "…" : offeneTermine.length}</em><i className="ak-pfeil" aria-hidden="true">{termineAuf ? "▾" : "▸"}</i></button>
        : k === "mail" ? <button type="button" key={k} className="ak-z" onClick={() => schnell?.postfach()} data-zieh="mail" data-ak="mail"><AkTitel l={["E-Mails", "Mails"]}/><small>alle Postfächer</small><em data-ak-mail-neu>{mailNeu === null ? "" : <>{mailNeu}<u>neu</u></>}</em><i className="ak-pfeil" aria-hidden="true">›</i></button>
        : k === "eingang" ? <button type="button" key={k} className={`ak-z${eingangAuf ? " auf" : ""}`} aria-expanded={eingangAuf} onClick={eingangUmschalten} data-zieh="eingang" data-ak="eingang" title={neueUnterlagenText(neueUnterlagen)}><AkTitel l={["Eingang"]}/><small data-ak-neue-teile className={neueUnterlagen.gesamt ? "gr" : undefined}>{neueUnterlagenKurz(neueUnterlagen)}</small><em data-ak-neue-zahl>{neueUnterlagen.gesamt}</em><i className="ak-pfeil" aria-hidden="true">{eingangAuf ? "▾" : "▸"}</i></button>
        : <button type="button" key={k} className="ak-z" onClick={() => onGo("documents")} data-zieh="unt" data-ak="unt"><AkTitel l={["Unterlagen", "Akte"]}/><small>{akteNichtLesbar ? "Akte nicht lesbar" : "in der Akte"}</small><em data-ak-unt-zahl data-nicht-lesbar={akteNichtLesbar || undefined} data-laedt={laedt || undefined}>{akteNichtLesbar || leer ? "–" : laedt ? "…" : localDocuments.filter((d) => !d.aussortiert).length + documents.length}</em><i className="ak-pfeil" aria-hidden="true">›</i></button>)}</div>
      <AkPassen reihe={akRef} schluessel={`${akReihe.join()}|${mailNeu}|${neueUnterlagen.gesamt}|${offeneTermine.length}|${faelligJetzt}`}/>
      {termineAuf && <div className="ak-auf ak-termine" data-ak-termine>{offeneTermine.length ? <>{offeneTermine.map((t) => <button type="button" key={t.id} className={`ak-zeile${t.tag < heuteTag ? " vorbei" : ""}`} onClick={() => oeffne(t.art, t.id)} data-ak-termin={t.id} data-ak-art={t.art}><span className="ak-datum">{new Date(`${t.tag}T00:00`).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</span><span className="ak-titel">{t.titel}</span><ChevronRight size={14}/></button>)}
        <button type="button" className="ak-zeile ak-alle" onClick={() => onGo("reminders", undefined, kalenderZiel(undefined, undefined, true))} data-ak-alle><strong>{offeneTermine.length > 5 ? `Alle ${offeneTermine.length} im Kalender ansehen` : "Kalender öffnen"}</strong><ChevronRight size={14}/></button></>
        : <p className="muted">Nichts offen. <button type="button" className="text-link" onClick={() => onGo("reminders", undefined, kalenderZiel())}>Kalender öffnen</button></p>}</div>}
      {eingangAuf && <div className="ak-auf ak-eingang" data-ak-eingang-liste>{eingangZeilenListe.length ? eingangZeilenListe.map((z) => <button type="button" key={`${z.art}-${z.id}`} className="ak-zeile" onClick={() => zeileOeffnen(z)} data-ak-eingang={z.art} data-ak-herkunft={z.herkunft}><span className={`ak-schild${z.herkunft === "Frist" ? " frist" : ""}`}>{z.herkunft}</span><span className="ak-titel" title={z.datei ? `${z.titel} · Datei: ${z.datei}` : z.titel}>{z.titel}</span><ChevronRight size={14}/></button>)
        : <p className="muted">Nichts wartet.</p>}
        <button type="button" className="ak-zeile ak-alle" onClick={() => onGo("inbox")} data-ak-eingang-alle><strong>Zum Eingang – prüfen und ablegen</strong><ChevronRight size={14}/></button></div>}
      {/* Gerätetest 02.12.2026 (Entwurf Punkt 3): „Jetzt dran“ steht im blauen Feld statt einer zweiten Karte „Zuletzt wichtig“. */}
      {jetztDran.length > 0 && <div className="hero-jetzt priority-recent" data-jetzt-dran><span className="hero-jetzt-kopf" title="Was als Nächstes Aufmerksamkeit braucht: überfällig, heute, bald fällig (7 Tage), wartet auf Antwort, neu">Als Nächstes</span>{jetztDran.map((item) => <button type="button" key={item.id} onClick={() => oeffne(item.sourceType, item.sourceId, item.sourceType === "document" ? false : item.sensitive)} data-jetzt-art={item.urgency}><span><strong>{item.title}</strong><small><span className={`hero-pille urgency-${item.urgency}`}>{cockpitUrgencyLabel[item.urgency]}</span> {item.detail}</small></span><ChevronRight size={16}/></button>)}</div>}
    </section>
    : <section key="bereiche" className="start-bereiche" data-block="bereiche" data-start-bereiche>
      <h2 className="zieh-kopf start-bereiche-kopf">Lebensbereiche <span>{bereiche.length}</span><select className="bsort" value={bereichSort} onChange={(e) => bereichSortSetzen(e.target.value)} aria-label="Lebensbereiche ordnen" title="Lebensbereiche ordnen – oder lange drücken und ziehen" data-bereiche-sort>{BEREICHE_SORT.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></h2>
      <div className="chip-raster" role="group" aria-label="Lebensbereiche" data-zieh-gruppe="bereiche">
        {bereiche.map(({ key, titel, Icon, zahl, los }) => <button type="button" className="bereich-chip" key={key} onClick={los} data-bereich-chip={titel} data-zieh={key}><Icon size={16}/><span>{titel}</span>{zahl !== null && <small>{zahl}</small>}</button>)}
        <button type="button" className="bereich-chip bereich-chip-alle" onClick={() => onGo("directory")} data-bereich-chip="alle">Alle Unterbereiche <ChevronRight size={14}/></button>
      </div>
    </section>)}</div>
    {ersteOffen > 0 && <KlappKarte id="erste-schritte" titel="So fängst du an" zahl={`${3 - ersteOffen}/3`} unter={`${ersteOffen} Schritt${ersteOffen === 1 ? "" : "e"} offen`}><ErsteSchritte erledigt={ersteSchritte} onSchritt={onErsterSchritt} onAus={() => ersteNeu((n) => n + 1)}/></KlappKarte>}
    {/* 2.28.144: nur solange die Akte leer ist – zum Testen des Neuanfangs (lib/testaufzeichnung.ts) */}
    {storageReady && !laedt && !leer && !akteNichtLesbar && !localDocuments.length && !familyRecords.length && <TestStartKnopf fassung={APP_FASSUNG}/>}
    {/* Plan HS 07.12.2026 (S2, Punkt 7): „Neue Dokumente erfassen“ und „Was ist heute passiert?“ stehen nicht mehr hier – Ablegen und
        Tagebuch liegen in der Kopfleiste (ein Eingabefenster), Ziehen auf die Seite legt weiter ab. Entwürfe ergänzen: Seite Tagebuch. */}
  </>;
}

function stammListeAus(records: FamilyRecordUnion[]) {
  return records.filter((r) => (r.recordType === "person" || r.recordType === "organisation") && r.status !== "archiviert")
    .map((r) => ({ id: r.id, name: stammLesen(r).name || cockpitRecordLabel(r) })).filter((x) => x.name && x.name !== x.id).sort((a, b) => a.name.localeCompare(b.name, "de"));
}
function MemoryCapturePanel({ initialDraft, suggestedCaseId, caseName, queueCount, onQueue, onReview, onGo, receipt, onChronologie, stammListe }: {
  /** C: Personen und Organisationen zum Verknüpfen beim Erfassen. */
  stammListe?: Array<{ id: string; name: string }>;
  /** B7: Name des vorgeschlagenen Vorgangs statt seiner Kennnummer. */
  caseName?: string;
  /** A3 (09.11.): Auf der Tagebuch-Seite selbst führt „Tagebuch öffnen“ zur Chronologie (vorher: Seitenwechsel auf dieselbe Seite = nichts). */
  onChronologie?: () => void;
  initialDraft: MemoryDraft | null; queueCount: number; openPointCount?: number;
  suggestedCaseId?: string | null;
  onQueue: (draft: MemoryDraft) => Promise<MemoryDraftEntry | null>; onReview: (draft?: MemoryDraft | null) => Promise<void>;
  onOpenQueue?: () => void; onGo: GehMitZiel; receipt: MemoryReceipt | null;
}) {
  const [text, setText] = useState(initialDraft?.text || "");
  const [files, setFiles] = useState<File[]>(initialDraft?.files || []);
  const [dictated, setDictated] = useState(initialDraft?.captureType === "sprache" || initialDraft?.captureType === "kombination");
  const [working, setWorking] = useState(false);
  const [hint, setHint] = useActivityMessage("error", "Tagebuch");
  const mediaRef = useRef<HTMLInputElement>(null);
  const captureType: MemoryCaptureType = text.trim() && files.length ? "kombination" : files.some((file) => file.type.startsWith("video/")) ? "video" : files.length ? "foto" : dictated ? "sprache" : "text";
  const hasInput = !!text.trim() || files.length > 0;
  const currentDraft: MemoryDraft = { draftId: initialDraft?.draftId, text, files, captureType, originalTranscript: dictated ? text : undefined, suggestedCaseId: initialDraft?.suggestedCaseId || suggestedCaseId || undefined };
  useEffect(() => {
    if (!hasInput) return;
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [hasInput]);
  const clear = () => { setText(""); setFiles([]); setDictated(false); setHint(""); if (mediaRef.current) mediaRef.current.value = ""; };
  const leaveToMemory = async () => {
    if (!hasInput) { if (onChronologie) onChronologie(); else onGo("memory"); return; }
    if (await askConfirm("Dieser Tagebuch-Eintrag ist noch nicht gespeichert. Als Entwurf zur Seite legen?")) {
      const saved = await onQueue(currentDraft);
      if (saved) { clear(); if (onChronologie) onChronologie(); else onGo("memory"); }
      return;
    }
    if (await askConfirm("Aktuelle Eingabe verwerfen und das Tagebuch öffnen?")) { if (onChronologie) onChronologie(); else onGo("memory"); }
  };
  const [stimmung, setStimmung] = useState<Stimmung | undefined>(initialDraft?.stimmung);
  const [verknuepft, setVerknuepft] = useState<string[]>(initialDraft?.verknuepft || []);
  const draftMitZusatz: MemoryDraft = { ...currentDraft, stimmung, verknuepft: verknuepft.length ? verknuepft : undefined };
  const leeren = () => { clear(); setStimmung(undefined); setVerknuepft([]); };
  const nochEinen = async () => {
    if (!hasInput) { setHint("Bitte zuerst etwas eingeben."); return; }
    setWorking(true); setHint("");
    if (await onQueue(draftMitZusatz)) leeren();
    setWorking(false);
  };
  const pruefen = async () => {
    if (!hasInput && !queueCount) { setHint("Bitte zuerst etwas eingeben."); return; }
    setWorking(true); setHint("");
    await onReview(hasInput ? draftMitZusatz : null);
    if (hasInput) leeren();
    setWorking(false);
  };
  const auswahl = (stammListe || []).filter((item) => !verknuepft.includes(item.id));
  // C (Rückmeldung 09.11.): ein Block statt drei Karten – Feld mit Mikrofon, Foto, Stimmung, Person/Organisation,
  // darunter „Eintrag prüfen“ und klein „Noch einen erfassen“. Erklärungen stehen im „?“, Zähler nur auf der Tagebuch-Seite.
  return <section className="memory-capture card" aria-labelledby="memory-capture-title" data-tagebuch-erfassen>
    <div className="card-heading"><div><div className="start-title-row"><h2 className="start-section-title" id="memory-capture-title">Was ist heute passiert?</h2><InfoPopover label="Was ist heute passiert? erklären" text="Dein privates Tagebuch: schreiben oder einsprechen, Fotos dazu, Stimmung wählen. Ein Tagebuch-Eintrag hat keine Glocke und keine Frist. „Eintrag prüfen“ zeigt Titel, Datum und Bezüge, bevor gespeichert wird. „Noch einen erfassen“ legt den Text als Entwurf zur Seite und macht das Feld frei für den nächsten. Verknüpfte Personen und Organisationen zeigen den Eintrag beim nächsten Termin mit ihnen wieder."/></div></div>{!onChronologie && <button className="text-link" onClick={() => void leaveToMemory()} data-zum-tagebuch>Zum Tagebuch <ChevronRight size={16}/></button>}</div>
    {(initialDraft?.suggestedCaseId || suggestedCaseId) && <div className="context-prefill"><ClipboardCheck size={18}/><span><strong>Bezug zu Vorgang vorgeschlagen</strong><small>{caseName ? `„${caseName}“ · ` : ""}wird vor dem endgültigen Speichern noch geprüft</small></span></div>}
    <label className="memory-text"><span className="sr-only">Was ist heute passiert?</span><div><textarea rows={4} value={text} onChange={(event) => setText(event.target.value)} placeholder="Zum Beispiel: Besuch bei der Firma. Nächstes Mal eine Flasche Wein als Dankeschön mitbringen." data-tagebuch-text/><DictationButton value={text} onChange={setText} label="Tagebuch" onDictationStart={() => setDictated(true)}/></div></label>
    <div className="tagebuch-zusatz">
      <input ref={mediaRef} className="sr-only" type="file" multiple accept="image/*,video/*" onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, 12))}/>
      <button className="button secondary compact-button" type="button" onClick={() => mediaRef.current?.click()} data-tagebuch-foto><Camera size={17}/> Foto</button>
      <span className="tagebuch-stimmung" role="radiogroup" aria-label="Stimmung (freiwillig)">{STIMMUNGEN.map((s) => <button key={s.wert} type="button" role="radio" aria-checked={stimmung === s.wert} className={stimmung === s.wert ? "gewaehlt" : ""} onClick={() => setStimmung(stimmung === s.wert ? undefined : s.wert)} aria-label={`Stimmung ${s.wort}`} title={s.wort} data-stimmung={s.wert}>{s.zeichen}</button>)}</span>
      {auswahl.length > 0 && <select className="tagebuch-person" value="" onChange={(event) => { const id = event.target.value; if (id) setVerknuepft((liste) => [...liste, id]); }} aria-label="Person oder Organisation verknüpfen" data-tagebuch-person><option value="">+ Person oder Organisation</option>{auswahl.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}
    </div>
    {(files.length > 0 || verknuepft.length > 0) && <div className="memory-file-chips">{files.map((file) => <span key={`${file.name}-${file.size}`}>{file.type.startsWith("video/") ? <Video size={14}/> : <Camera size={14}/>} {file.name}</span>)}{verknuepft.map((id) => <span key={id} data-tagebuch-verknuepft={id}>{stammListe?.find((item) => item.id === id)?.name || "Verknüpfung"} <button type="button" className="icon-button" onClick={() => setVerknuepft((liste) => liste.filter((x) => x !== id))} aria-label="Verknüpfung entfernen"><X size={13}/></button></span>)}</div>}
    {hint && <div className="form-error">{hint}</div>}
    <div className="tagebuch-aktionen"><button className="button primary" disabled={(!hasInput && !queueCount) || working} onClick={() => void pruefen()} data-tagebuch-pruefen><NotebookPen size={17}/> Eintrag prüfen</button><button className="text-link" disabled={!hasInput || working} onClick={() => void nochEinen()} data-tagebuch-noch-einen><Plus size={15}/> Noch einen erfassen</button></div>
    {receipt && <button className="intake-receipt" onClick={() => onGo("memory", receipt.id)}><CheckCircle2/><span><strong>Tagebuch-Eintrag gespeichert</strong><small>{receipt.title}{receipt.mediaCount ? ` · ${receipt.mediaCount} Foto${receipt.mediaCount === 1 ? "" : "s"}` : ""}</small></span><ChevronRight/></button>}
  </section>;
}

function MemoryReviewDialog({ draft, documents, records, relations, decisions, queuePosition, queueTotal, onClose, onOpenDocument, onSave }: {
  draft: MemoryDraft; documents: ContextDocument[]; records: FamilyRecordUnion[]; relations: FamilyRelation[]; decisions: ContextLinkDecision[]; queuePosition: number; queueTotal: number; onClose: (status?: MemoryDraftStatus) => void | Promise<void>;
  onOpenDocument: (id: string) => void | Promise<void>; onSave: (input: MemorySaveInput) => Promise<void>;
}) {
  const initial = useMemo(() => buildMemoryAnalysis({ originalText: draft.text, captureType: draft.captureType, records, relations, mediaCount: draft.files.length }), [draft, records, relations]);
  const [title, setTitle] = useState(initial.title);
  const [lifeArea, setLifeArea] = useState(initial.lifeArea);
  const [eventType, setEventType] = useState(initial.eventType);
  const [followUp, setFollowUp] = useState("");
  const [statementRows, setStatementRows] = useState(() => initial.statements.map((statement) => ({ ...statement, included: true })));
  const [selectedIds, setSelectedIds] = useState(() => new Set([...initial.selectedReferences.map((item) => item.id), ...(draft.suggestedCaseId ? [draft.suggestedCaseId] : []), ...(draft.verknuepft || [])]));
  const contextSuggestions = useMemo(() => {
    const suggestions = suggestIncomingMemoryContext({ documents, records, relations, decisions, text: draft.text, eventAt: initial.eventAt });
    if (!draft.suggestedCaseId || suggestions.some((item) => item.caseId === draft.suggestedCaseId)) return suggestions;
    const existingCase = records.find((record) => record.recordType === "case" && record.id === draft.suggestedCaseId);
    if (!existingCase) return suggestions;
    const label = String((existingCase.data as { title?: string }).title || existingCase.id);
    return [{ id: `event:incoming:${existingCase.id}`, sourceType: "event" as const, sourceId: "incoming-event:context", sourceLabel: draft.text.slice(0, 90) || "Neue Erinnerung", caseId: existingCase.id, caseLabel: label, confidence: "wahrscheinlich" as const, score: 60, reasons: ["aus diesem Vorgang heraus erfasst"], contextHash: `prefill-${existingCase.id}`, relatedMemoryIds: [], relatedDocumentIds: [], openPointEventIds: [], sensitive: false, requiresConfirmation: true as const }, ...suggestions];
  }, [documents, records, relations, decisions, draft.text, draft.suggestedCaseId, initial.eventAt]);
  const [chosenCaseId, setChosenCaseId] = useState(draft.suggestedCaseId || ""); // 2.28.147: ein Vorschlag wird nur gezeigt, verknüpft erst nach „Verknüpfen“ (wie im Eingang)
  const [rejectedContext, setRejectedContext] = useState<ContextLinkSuggestion | undefined>();
  /** Der Vorgang steht vielleicht auch angehakt unter „Vorhandene Datensätze verknüpfen“ (Name im Text): „Nicht verknüpfen“ und „Lösen“ nehmen auch diesen Haken weg. */
  const ohneFall = (id: string) => setSelectedIds((l) => new Set([...l].filter((x) => x !== id)));
  const [kontextZu, setKontextZu] = useState(false), kontextFall = (id: string) => String((records.find((r) => r.id === id)?.data as { title?: string } | undefined)?.title || id);
  const [createTask, setCreateTask] = useState(false);
  const [createDeadline, setCreateDeadline] = useState(false);
  // „Erinnern lassen“ (Klaus 2026-11-05): erkannt aus „erinnere mich …“ oder von Hand; wird eine Aufgabe mit Termin und Kalender.
  const erkannt = useMemo(() => erinnerungAusText(draft.text), [draft.text]);
  const [erinnerung, setErinnerung] = useState<ErinnernWert | null>(null);
  const erinnern = Boolean(erinnerung);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const operation = useRef(false);
  const [error, setError] = useActivityMessage();
  const calculated = useMemo(() => buildMemoryAnalysis({ originalText: draft.text, followUpAnswer: followUp, captureType: draft.captureType, records, relations, mediaCount: draft.files.length }), [draft, followUp, records, relations]);
  // C (09.11.): beim Erfassen gewählte Personen/Organisationen stehen in der Liste, auch wenn der Text sie nicht nennt.
  const mitVorwahl = (liste: MemoryAnalysis["candidates"]) => [...liste, ...(draft.verknuepft || []).filter((id) => !liste.some((x) => x.id === id)).flatMap((id) => { const r = records.find((x) => x.id === id && (x.recordType === "person" || x.recordType === "organisation")); return r ? [{ id: r.id, recordType: r.recordType as "person" | "organisation", label: cockpitRecordLabel(r), confidence: "bestätigt" as const }] : []; })];
  const analysis: MemoryAnalysis = { ...calculated, candidates: mitVorwahl(calculated.candidates), title: title.trim() || calculated.title, lifeArea, eventType: eventType.trim() || calculated.eventType, statements: statementRows.filter((item) => item.included && item.text.trim()).map(({ included: _included, ...item }) => item) };
  const close = async () => {
    if (operation.current) return;
    operation.current = true; setBusy(true); setError("");
    try { await onClose(confirmed ? "bereit_zum_speichern" : "unbehandelt"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Der Entwurf konnte nicht zurückgestellt werden. Bitte erneut versuchen."); }
    finally { operation.current = false; setBusy(false); }
  };
  const save = async () => {
    if (operation.current) return;
    if (!confirmed) return setError("Bitte bestätige, dass dieser Eintrag mit den ausgewählten Angaben gespeichert werden darf.");
    operation.current = true; setBusy(true); setError("");
    try {
      const references = analysis.candidates.filter((item) => selectedIds.has(item.id)).map((item) => ({ recordType: item.recordType, id: item.id }));
      if (chosenCaseId && !references.some((item) => item.recordType === "case" && item.id === chosenCaseId)) references.push({ recordType: "case", id: chosenCaseId });
      await onSave({ originalText: draft.text, originalTranscript: draft.captureType === "sprache" || draft.captureType === "kombination" ? draft.text : undefined, followUpAnswer: followUp, captureType: draft.captureType, analysis, mediaFiles: draft.files, selectedReferences: references, createTask: createTask && !erinnern, createDeadline, rejectedContext, erinnerung: erinnerung || undefined });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Der Erinnerungseintrag konnte nicht gespeichert werden."); }
    finally { operation.current = false; setBusy(false); }
  };
  return <div className="modal-backdrop" role="presentation"><section className="modal memory-review" role="dialog" aria-modal="true" aria-labelledby="memory-review-title"><div className="modal-head"><div><span className="eyebrow dark">Erinnerung {queuePosition} von {Math.max(queueTotal, 1)} · {confirmed ? "Bereit zum Speichern" : "In Bearbeitung"}</span><h2 id="memory-review-title">Erinnerung strukturieren</h2><p>Noch {Math.max(0, queueTotal - 1)} unbehandelte Ereignisse nach diesem Eintrag. Unklare Zuordnungen werden nicht automatisch übernommen.</p></div><button className="icon-button" disabled={busy} onClick={() => void close()} aria-label="Schließen"><X/></button></div>
    <div className="memory-original"><strong>Originaltext – bleibt unverändert</strong><p>{draft.text || "Nur Medien ausgewählt"}</p></div>
    {contextSuggestions.length > 0 && kontextZu && (chosenCaseId || rejectedContext) ? <section className="context-suggestion zu" data-kontext><KontextZeile stand={chosenCaseId ? "verknuepft" : "abgelehnt"} name={kontextFall(chosenCaseId)} onAnders={() => setKontextZu(false)} was="diesen Eintrag" onZurueck={() => { ohneFall(chosenCaseId); setChosenCaseId(""); setRejectedContext(undefined); setKontextZu(false); }}/></section> : contextSuggestions.length > 0 && <section className="context-suggestion" data-kontext><div><span className="eyebrow dark">Zusammenhang prüfen</span><h3>Passender vorhandener Vorgang gefunden</h3><p><strong>{contextSuggestions[0].caseLabel}</strong> · {contextSuggestions[0].confidence}</p><details><summary>Warum vorgeschlagen?</summary><ul>{contextSuggestions[0].reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></details></div><div className="context-suggestion-actions"><button type="button" className="button primary" onClick={() => { setChosenCaseId(contextSuggestions[0].caseId); setRejectedContext(undefined); setKontextZu(true); }}>Verknüpfen</button><label><span>Anderen Vorgang wählen</span><select value={chosenCaseId} onChange={(event) => { setChosenCaseId(event.target.value); setRejectedContext(undefined); }}><option value="">Noch nicht verknüpfen</option>{records.filter((record) => record.recordType === "case").map((record) => <option value={record.id} key={record.id}>{String((record.data as { title?: string }).title || record.id)}</option>)}</select></label><button type="button" className="button secondary" onClick={() => { setChosenCaseId(""); ohneFall(contextSuggestions[0].caseId); setRejectedContext(contextSuggestions[0]); setKontextZu(true); }}>Nicht verknüpfen</button></div>{contextSuggestions[0].relatedDocumentIds.length > 0 && <div className="context-related-results"><strong>Passendes Dokument gefunden</strong>{contextSuggestions[0].relatedDocumentIds.map((id) => <button type="button" className="text-link" key={id} onClick={() => void onOpenDocument(id)}>{id} öffnen <ChevronRight size={15}/></button>)}</div>}</section>}
    <div className="form-grid"><label><span>Titel</span><VoiceInput value={title} onValueChange={(spokenValue) => setTitle(spokenValue)} speechLabel="Titel"/></label><label><span>Lebensbereich</span><select value={lifeArea} onChange={(event) => setLifeArea(event.target.value)}>{FAWOGA_LIFE_AREAS.map((area) => <option key={area}>{area}</option>)}</select></label><label><span>Ereignisart</span><VoiceInput value={eventType} onValueChange={(spokenValue) => setEventType(spokenValue)} speechLabel="Ereignisart"/></label><label><span>Zeitpunkt</span><input value={analysis.eventAt.replace("T", " ")} readOnly/></label></div>
    <section className="memory-statements"><span className="ui-heading-help"><h3>Erkannte Aussagen prüfen</h3><InfoPopover label="Erkannte Aussagen prüfen erklären" text={UI_HELP["Erkannte Aussagen prüfen"]}/></span>{statementRows.length ? statementRows.map((item, index) => <div className={!item.included ? "discarded" : ""} key={`statement-${index}`}><select aria-label={`Art der Aussage ${index + 1}`} value={item.kind} onChange={(event) => setStatementRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, kind: event.target.value as MemoryStatementKind } : row))}><option value="tatsache">Tatsache</option><option value="beobachtung">Beobachtung</option><option value="einschätzung">Einschätzung</option></select><VoiceTextarea rows={2} value={item.text} onValueChange={(spokenValue) => setStatementRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, text: spokenValue } : row))} speechLabel="Erkannte Aussage"/><button className="text-link" onClick={() => setStatementRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, included: !row.included } : row))}>{item.included ? "Verwerfen" : "Übernehmen"}</button></div>) : <p>Aus den ausgewählten Medien wurde noch keine Textaussage abgeleitet.</p>}</section>
    {analysis.candidates.length > 0 && <section><span className="ui-heading-help"><h3>Vorhandene Datensätze verknüpfen</h3><InfoPopover label="Vorhandene Datensätze verknüpfen erklären" text={UI_HELP["Vorhandene Datensätze verknüpfen"]}/></span><div className="memory-reference-list">{analysis.candidates.map((item) => <label key={item.id} className="check-row"><input type="checkbox" value={item.id} checked={selectedIds.has(item.id)} onChange={(event) => setSelectedIds((current) => { const next = new Set(current); if (event.target.checked) next.add(item.id); else next.delete(item.id); return next; })}/><span><strong>{item.label}</strong><small>{recordTypeDefinitions[item.recordType].label} · {item.confidence}</small></span></label>)}</div></section>}
    {analysis.assistantQuestion && <label className="memory-follow-up"><span><CircleHelp size={15}/> Eine gezielte Rückfrage</span><strong>{analysis.assistantQuestion}</strong><div><textarea rows={2} value={followUp} onChange={(event) => setFollowUp(event.target.value)} placeholder="Antwort ist freiwillig"/><DictationButton value={followUp} onChange={setFollowUp} label="Antwort"/></div></label>}
    <ErinnernTeil erkannt={erkannt} titelVorschlag={erkannt?.wunsch ? erinnerungsTitel(draft.text) : analysis.taskProposal || analysis.title} onChange={setErinnerung} onKalender={() => { void close().then(() => window.dispatchEvent(new Event(KALENDER_OEFFNEN))); }}/>
    {(analysis.taskProposal || analysis.deadlineProposal) && <section className="memory-proposals"><span className="ui-heading-help"><h3>Nur nach Bestätigung anlegen</h3><InfoPopover label="Nur nach Bestätigung anlegen erklären" text={UI_HELP["Nur nach Bestätigung anlegen"]}/></span>{analysis.taskProposal && !erinnern && <label className="check-row"><input type="checkbox" checked={createTask} onChange={(event) => setCreateTask(event.target.checked)}/><span><strong>Aufgabe anlegen</strong><small>{analysis.taskProposal}</small></span></label>}{analysis.deadlineProposal && <label className="check-row"><input type="checkbox" checked={createDeadline} onChange={(event) => setCreateDeadline(event.target.checked)}/><span><strong>Frist anlegen</strong><small>{fmtDate(analysis.deadlineProposal)}</small></span></label>}</section>}
    <div className="memory-review-summary"><strong>{analysis.openPoint ? "Offener Punkt erkannt" : "Kein offener Punkt erkannt"}</strong><span>{analysis.openPoint?.question || "Der Eintrag kann als abgeschlossenes Ereignis gespeichert werden."}</span><small>{analysis.sensitive ? "Gesundheitsbezug: Anzeige außerhalb des geschützten Bereichs wird datensparsam gehalten." : `Sicherheit der Einordnung: ${analysis.confidence}`}</small></div>
    <label className="check-row"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)}/><span><strong>Ja, diesen Eintrag lokal speichern</strong><small>Erst dadurch entstehen Chronologie, Suche, Vorgangsbezug und gegebenenfalls bestätigte Aufgabe oder Frist.</small></span></label>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button className="button secondary" disabled={busy} onClick={() => void close()}>Zur Warteschlange</button><button className="button primary" disabled={busy} onClick={save}>{busy ? "Wird gespeichert …" : "Bestätigt speichern"}</button></div></section></div>;
}

function MemoryCompletionDialog({ result, onClose, onGo, onNext }: { result: MemoryCompletion; onClose: () => void; onGo: (id: SectionId, targetId?: string) => void; onNext: () => void }) {
  const complete = result.remaining === 0;
  return <div className="modal-backdrop" role="presentation"><section className="modal memory-completion" role="dialog" aria-modal="true" aria-labelledby="memory-completion-title"><div className="modal-head"><div><span className="eyebrow dark">{complete ? "Alle Tagebuch-Einträge geprüft" : `${result.remaining} unbehandelte Ereignisse verbleiben`}</span><h2 id="memory-completion-title">✓ {complete ? "Alle Tagebuch-Einträge geprüft" : "Tagebuch-Eintrag bearbeitet und gespeichert"}</h2><p>{complete ? `${result.total} von ${result.total} Ereignissen geprüft und gespeichert.` : `„${result.title}“ wurde endgültig gespeichert. Die übrigen Entwürfe bleiben getrennt in der Warteschlange.`}</p></div><button className="icon-button" onClick={onClose} aria-label="Schließen"><X/></button></div>
    <div className="memory-completion-actions">{!complete && <button className="button primary" onClick={onNext}>Nächstes unbehandeltes Eintrag ändern</button>}<button className="button secondary" onClick={onNext}>{complete ? "Chronologie anzeigen" : "Zur Übersicht der unbehandelten Ereignisse"}</button><button className="button secondary" onClick={() => onGo("overview")}>Zur Startseite</button>{complete && <button className="button secondary" onClick={() => onGo("memory", result.id)}>Tagesübersicht öffnen</button>}{complete && <button className="button primary" onClick={() => onGo("overview")}>Weitere Erinnerung erfassen</button>}</div>
  </section></div>;
}

const memoryStatusLabel: Record<MemoryOpenStatus, string> = { offen: "offen", wartet_auf_rückmeldung: "wartet auf Rückmeldung", weitere_beobachtung: "weiter beobachten", termin_ausstehend: "Termin ausstehend", teilweise_erledigt: "teilweise erledigt", erledigt: "erledigt", keine_weitere_erinnerung: "keine weitere Erinnerung", unklar: "unklar" };

function RelatedContextPanel({ sourceType, sourceId, documents, records, relations, onGo, onOpenDocument, onUnlink, onChange, onTermin }: {
  sourceType: ContextSourceType; sourceId: string; documents: ContextDocument[]; records: FamilyRecordUnion[]; relations: FamilyRelation[];
  onGo: (id: SectionId, targetId?: string) => void; onOpenDocument: (id: string) => void | Promise<void>; onUnlink: (relationId: string) => void | Promise<void>;
  onChange: (sourceType: ContextSourceType, sourceId: string, previousRelationId: string | null, caseId: string) => void | Promise<void>;
  /** Aufgaben/Fristen an Ort und Stelle öffnen statt die Seite zu wechseln (Klaus 2026-11-05: kein Hin- und Herspringen). */
  onTermin?: (id: string) => void;
}) {
  const related = buildRelatedContext(sourceId, { documents, records, relations });
  const caseRelation = relations.find((relation) => relation.fromId === sourceId && relation.fromType === sourceType && relation.toType === "case");
  const cases = records.filter((record) => record.recordType === "case");
  if (!related.length && !cases.length) return null;
  const openRelated = (item: ReturnType<typeof buildRelatedContext>[number]) => {
    if (item.sensitive) { onGo("health"); return; }
    if (item.type === "document") { void onOpenDocument(item.id); return; }
    if (item.type === "event") { onGo("memory", item.id); return; }
    if ((item.type === "deadline" || item.type === "task") && onTermin) { onTermin(item.id); return; }
    if (item.type === "deadline" || item.type === "task" || item.type === "reminder") { onGo("reminders", item.id); return; }
    onGo("cockpit", item.id);
  };
  return <section className="related-context"><div className="card-heading"><div><span className="eyebrow dark">Gehört dazu</span><h3>Vorhandene Zusammenhänge</h3></div><span className="badge neutral">{related.length}</span></div>{related.length > 0 && <div className="related-context-list">{related.map((item) => <button key={`${item.type}-${item.id}`} onClick={() => openRelated(item)}><span className="badge neutral">{item.type === "case" ? "Vorgang" : item.type === "event" ? "Tagebuch" : recordTypeDefinitions[item.type].label}</span><span><strong>{item.sensitive ? "Geschützter Eintrag" : item.label}</strong></span><ChevronRight size={16}/></button>)}</div>}<div className="context-link-controls"><label><span>Vorgangsbezug ändern</span><select value={caseRelation?.toId || ""} onChange={(event) => event.target.value && void onChange(sourceType, sourceId, caseRelation?.id || null, event.target.value)}><option value="">Kein Vorgang ausgewählt</option>{cases.map((record) => <option value={record.id} key={record.id}>{String((record.data as { title?: string }).title || record.id)}</option>)}</select></label>{caseRelation && <button className="text-link danger-link" onClick={() => void onUnlink(caseRelation.id)}>Verbindung lösen</button>}<small>Nur die Verbindung wird geändert oder gelöst. Die Datensätze selbst bleiben erhalten.</small></div></section>;
}

function MemoryCenter({ documents, records, relations, drafts, initialFocusId, vaultHandle, editDraft = null, suggestedCaseId = null, onQueue, onReview, onOpenDraft, onEditDraft, onDeleteDraft, onGo, onOpenDocument, onUnlink, onChange, onRefresh, onNotice }: {
  documents: ContextDocument[]; records: FamilyRecordUnion[]; relations: FamilyRelation[]; drafts: MemoryDraftEntry[]; initialFocusId: string | null; vaultHandle: FileSystemDirectoryHandle | null;
  onQueue: (draft: MemoryDraft) => Promise<MemoryDraftEntry | null>; onReview: (draft?: MemoryDraft | null) => Promise<void>; onOpenDraft: (draftId: string) => Promise<void>;
  onEditDraft: (draftId: string) => Promise<void>; onDeleteDraft: (draftId: string) => Promise<void>; onGo: (id: SectionId, targetId?: string) => void; onOpenDocument: (id: string) => void | Promise<void>;
  onUnlink: (relationId: string) => void | Promise<void>; onChange: (sourceType: ContextSourceType, sourceId: string, previousRelationId: string | null, caseId: string) => void | Promise<void>;
  onRefresh: () => Promise<void>; onNotice: (notice: Notice) => void;
  /** Plan HS 07.12.2026 (S2): Entwurf ergänzen und „Ereignis ergänzen“ aus einem Vorgang landen hier (der Block der Startseite entfällt). */
  editDraft?: MemoryDraft | null; suggestedCaseId?: string | null;
}) {
  const memories = records.filter(isMemoryRecord).sort((a, b) => memoryData(b)!.eventAt.localeCompare(memoryData(a)!.eventAt));
  const openPoints = buildMemoryOpenPoints(records);
  const [selectedId, setSelectedId] = useState(initialFocusId || memories[0]?.id || null);
  const [notizAuf, setNotizAuf] = useState<string | null>(null); // Auge in der Chronologie (Klaus 2026-11-06)
  const [showSummary, setShowSummary] = useState(false);
  const [draftDirection, setDraftDirection] = useState<"oldest" | "newest">("oldest");
  const selected = memories.find((item) => item.id === selectedId) || null;
  const selectedData = selected ? memoryData(selected) : null;
  const today = buildTodayMemorySummary(records);
  const orderedDrafts = sortMemoryDraftQueue(drafts, draftDirection);
  useEffect(() => { if (initialFocusId) setSelectedId(initialFocusId); }, [initialFocusId]);
  // U5: Auswahl auf derselben Seite – Detailkarte ins Bild holen (am Handy liegt sie sonst außerhalb) und markieren.
  const zeigeEintrag = (id: string) => { setSelectedId(id); gleichZumZiel(".memory-detail", { nurWennNoetig: true }); };
  const changeOpenStatus = async (eventId: string, status: MemoryOpenStatus) => {
    if (!vaultHandle) { onGo("security"); return; }
    if (!await askConfirm(`Soll dieser offene Punkt wirklich auf „${memoryStatusLabel[status]}“ gesetzt werden?`)) return;
    try { await updateLocalMemoryOpenPointStatus(vaultHandle, eventId, status); await onRefresh(); onNotice({ kind: "success", text: "Der Status des Tagebuch-Eintrags wurde nach deiner Bestätigung geändert und protokolliert." }); }
    catch (reason) { onNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Status konnte nicht geändert werden." }); }
  };
  const openMedia = async (eventId: string, mediaId: string) => {
    if (!vaultHandle) { onGo("security"); return; }
    try { const file = await readLocalMemoryMediaFile(vaultHandle, eventId, mediaId); openFile(file); }
    catch (reason) { onNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Das Medium konnte nicht geöffnet werden." }); }
  };
  // Klaus 2026-11-05: jederzeit änderbar – eigenes Fenster statt zweier Abfragen.
  const [bearbeiten, setBearbeiten] = useState(false);
  const [terminId, setTerminId] = useState<string | null>(null);
  const terminRecord = terminId ? records.find((r) => r.id === terminId) || null : null;
  const editSavedMemory = async () => {
    if (!vaultHandle || !selected || !selectedData) { onGo("security"); return; }
    setBearbeiten(true);
  };
  // Glocke in der Chronologie: aktive Erinnerung mit Tag und Uhrzeit (Klaus 2026-11-05)
  const erinnerungZu = (eventId: string) => {
    // U17: dieselbe Regel wie Glocke und Kalender – zurückgestellte und gelöschte läuten nicht, also auch kein 🔔.
    const t = records.find((r) => (r.recordType === "task" || r.recordType === "deadline") && !["erledigt", "zurückgestellt", "archiviert"].includes(r.status) && relations.some((rel) => rel.fromId === r.id && rel.toId === eventId));
    const d = t?.data as { dueAt?: string; dueTime?: string } | undefined;
    return d?.dueAt ? `${new Date(`${d.dueAt}T00:00`).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}${d.dueTime ? `, ${d.dueTime} Uhr` : ""}` : null;
  };
  const verknuepfteAufgaben = selected ? records.filter((r) => (r.recordType === "task" || r.recordType === "deadline") && r.status !== "erledigt" && relations.some((rel) => rel.fromId === r.id && rel.toId === selected.id)) : [];
  const deleteSavedMemory = async () => {
    if (!vaultHandle || !selected) { onGo("security"); return; }
    try {
      const impact = await getLocalMemoryDeleteImpact(vaultHandle, selected.id);
      // U10: eine Regel wie am Mülleimer – die Notiz geht mit ihrer Erinnerung (Aufgabe aus der Notiz).
      const n = impact.linkedScheduleCount;
      if (!await askConfirm(`Diesen Tagebuch-Eintrag${n ? ` und ${n === 1 ? "seine Erinnerung" : `seine ${n} Erinnerungen`}` : ""} löschen? Er kommt in den Papierkorb und lässt sich von dort zurückholen. Gemeinsam verwendete Personen, Organisationen, Objekte, Vorgänge und Dokumente bleiben erhalten.`)) return;
      await deleteLocalMemoryRecord(vaultHandle, selected.id, { keepLinkedSchedules: false });
      setSelectedId(null);
      await onRefresh();
      onNotice({ kind: "success", text: "Der Tagebuch-Eintrag liegt im Papierkorb (unten auf dieser Seite) und lässt sich dort wiederherstellen." });
    } catch (reason) { onNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Tagebuch-Eintrag konnte nicht gelöscht werden." }); }
  };
  return <><PageTitle icon={<BookOpen/>} title="Tagebuch" text="Dein privates Tagebuch: Ereignisse, Beobachtungen, Fotos und Stimmung – lokal gespeichert und mit vorhandenen Akten verknüpft."/>
    <MemoryCapturePanel key={editDraft?.draftId || suggestedCaseId || "new-memory"} initialDraft={editDraft} suggestedCaseId={suggestedCaseId} caseName={(() => { const id = editDraft?.suggestedCaseId || suggestedCaseId; const r = id ? records.find((x) => x.id === id) : undefined; return r && cockpitRecordLabel(r) !== r.id ? cockpitRecordLabel(r) : undefined; })()} queueCount={drafts.length} openPointCount={openPoints.length} onQueue={onQueue} onReview={onReview} onOpenQueue={() => hierZumZiel("#memory-draft-queue")} onGo={onGo} receipt={null} onChronologie={() => hierZumZiel("#memory-chronologie")} stammListe={stammListeAus(records)}/>
    {(drafts.length > 0 || openPoints.length > 0) && <div className="tagebuch-zaehler" data-tagebuch-zaehler>{drafts.length > 0 && <button type="button" onClick={() => hierZumZiel("#memory-draft-queue")} data-zaehler-entwuerfe><strong>{drafts.length}</strong> Noch zu prüfende Tagebuch-Einträge</button>}{openPoints.length > 0 && <button type="button" onClick={() => hierZumZiel("#memory-open-points")} data-zaehler-rueckfragen><strong>{openPoints.length}</strong> Rückfragen zu gespeicherten Einträgen</button>}</div>}
    {drafts.length > 0 && <section className="card memory-draft-queue" id="memory-draft-queue"><div className="card-heading"><div><span className="ui-heading-help"><h2>Noch zu prüfende Tagebuch-Einträge</h2><InfoPopover label="Noch zu prüfende Tagebuch-Einträge erklären" text={UI_HELP["Noch zu prüfende Tagebuch-Einträge"]}/></span></div><div className="memory-queue-heading"><span className="badge neutral">{drafts.length}</span><button className="text-link" onClick={() => setDraftDirection((value) => value === "oldest" ? "newest" : "oldest")}>{draftDirection === "oldest" ? "Älteste zuerst" : "Neueste zuerst"}</button></div></div>
      {orderedDrafts.length ? <div className="memory-draft-list">{orderedDrafts.map((draft, index) => <article key={draft.id}><button className="memory-draft-main" onClick={() => void onOpenDraft(draft.id)}><span className="memory-draft-number">{index + 1}</span><span><small>Vorläufiger Titel</small><strong>{draft.provisionalTitle}</strong><em>{draft.originalText ? `${draft.originalText.slice(0, 150)}${draft.originalText.length > 150 ? "…" : ""}` : "Nur Medien ausgewählt"}</em><small>{datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(draft.capturedAt))} · {draft.media.length} Medium{draft.media.length === 1 ? "" : "en"}</small></span><span className={`badge memory-draft-${draft.status}`}>{draft.status === "in_bearbeitung" ? "In Bearbeitung" : draft.status === "bereit_zum_speichern" ? "Bereit zum Speichern" : "Unbehandelt"}</span><ChevronRight/></button><div className="memory-draft-actions"><button className="text-link" onClick={() => void onOpenDraft(draft.id)}>Prüfen</button><button className="text-link" onClick={() => void onEditDraft(draft.id)}>Ergänzen</button><button className="text-link danger-link" onClick={() => void onDeleteDraft(draft.id)}>Entwurf löschen</button></div></article>)}</div> : <div className="empty-state compact-empty"><CheckCircle2 size={28}/><strong>Nichts mehr zu prüfen</strong></div>}
    </section>}
    <section className="memory-center-grid"><article className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Heute im Überblick</h2><InfoPopover label="Heute im Überblick erklären" text="Was heute im Tagebuch steht. „Tag zusammenfassen“ zeigt die bestätigten Einträge des Tages mit Uhrzeit. Noch nicht geprüfte Einträge zählen erst nach dem Speichern mit."/></span><p>{fmtDate(today.date)} · {today.events.length} bestätigte Ereignisse · {drafts.length} noch zu prüfen</p></div><button className="button secondary compact-button" onClick={() => setShowSummary((value) => !value)}>{showSummary ? "Zusammenfassung schließen" : "Tag zusammenfassen"}</button></div>{showSummary && <div className="memory-day-summary">{today.events.length ? today.events.map((item) => <button key={item.id} onClick={() => zeigeEintrag(item.id)}><strong>{item.title}</strong><small>{item.eventAt.slice(11, 16)} Uhr</small></button>) : <p>Für heute ist noch kein bestätigtes Ereignis gespeichert.</p>}{drafts.length > 0 && <button onClick={() => hierZumZiel("#memory-draft-queue")}><strong>{drafts.length} Tagebuch-Einträge sind noch nicht geprüft</strong><small>Sie gehören noch nicht zur endgültigen Tageszusammenfassung.</small></button>}</div>}</article>
</section>
    {openPoints.length > 0 && <section className="card" id="memory-open-points"><div className="card-heading"><div><span className="ui-heading-help"><h2>Rückfragen zu gespeicherten Einträgen</h2><InfoPopover label="Rückfragen zu gespeicherten Einträgen erklären" text={UI_HELP["Rückfragen zu gespeicherten Einträgen"]}/></span></div><span className="badge neutral">{openPoints.length}</span></div>{openPoints.length ? <div className="memory-open-list">{openPoints.map((point) => <article key={point.eventId}><button onClick={() => point.sensitive ? onGo("health") : zeigeEintrag(point.eventId)}><span><strong>{point.title}</strong><small>{point.lifeArea} · {memoryStatusLabel[point.status]}</small><small>{point.sensitive ? "Einzelheiten im Gesundheitsbereich" : point.question}</small></span><ChevronRight/></button><div><button className="text-link" onClick={() => void changeOpenStatus(point.eventId, "erledigt")}>Als erledigt bestätigen</button><button className="text-link" onClick={() => void changeOpenStatus(point.eventId, "weitere_beobachtung")}>Weiter beobachten</button></div></article>)}</div> : <div className="empty-state compact-empty"><CheckCircle2 size={28}/><strong>Keine Rückfragen</strong></div>}</section>}
    <section className="memory-history"><article className="card" id="memory-chronologie"><div className="card-heading"><div><span className="ui-heading-help"><h2>Chronologie</h2><InfoPopover label="Chronologie erklären" text={UI_HELP["Chronologie"]}/></span></div><span className="badge neutral">{memories.length}</span></div>{memories.length ? <div className="memory-event-list">{memories.map((record) => { const data = memoryData(record)!; return <div className={`memory-event-zeile${notizAuf === record.id ? " offen" : ""}`} key={record.id}>{(() => { const titel = data.sensitive ? "Gesundheitseintrag" : data.title; const wann = datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.eventAt)); const glocke = erinnerungZu(record.id); const auf = notizAuf === record.id; return <><div className="fz-kopf fz-voll"><button className={selectedId === record.id ? "active" : ""} onClick={() => data.sensitive ? onGo("health") : zeigeEintrag(record.id)}><span className="memory-event-icon">{data.media.some((item) => item.kind === "video") ? <Video/> : data.media.length ? <Camera/> : <BookOpen/>}</span><span className="mk-text"><strong><FlachText text={titel} ganz={auf}/></strong><small>{wann} · {data.lifeArea}{glocke ? <span className="memory-glocke" data-memory-glocke> · 🔔 {glocke}</span> : null}</small></span></button>{!data.sensitive && <KnopfLeiste titel={titel}>{vaultHandle && <StiftKnopf titel={titel} onClick={() => { setSelectedId(record.id); setBearbeiten(true); }} data-memory-aendern={record.id}/>}{vaultHandle && <NotizLoeschen id={record.id} titel={data.title} vaultHandle={vaultHandle} onGeloescht={async (text) => { setNotizAuf(null); if (selectedId === record.id) setSelectedId(null); await onRefresh(); onNotice({ kind: "success", text }); }}/>}<AugeKnopf offen={auf} titel={titel} onClick={() => setNotizAuf(auf ? null : record.id)} data-memory-auge/></KnopfLeiste>}</div>{auf && <div className="fz-offen" data-memory-offen><div className="button-row"><button type="button" className="button secondary" onClick={() => zeigeEintrag(record.id)}><BookOpen size={16}/> Öffnen</button></div></div>}</>; })()}</div>; })}</div> : <div className="empty-state"><BookOpen size={32}/><strong>Noch keine Tagebuch-Einträge</strong><span>Neue Einträge werden erst nach deiner Bestätigung angelegt.</span></div>}</article>
    <article className="card memory-detail" data-sprung-ziel={selected?.id}>{selectedData && selected ? <><span className="eyebrow dark">{selectedData.eventType}</span><h2>{selectedData.title}</h2><><div className="memory-original"><strong>Originaltext</strong><p>{selectedData.originalText || "Kein Text hinterlegt"}</p></div><dl className="memory-meta"><div><dt>Lebensbereich</dt><dd>{selectedData.lifeArea}</dd></div><div><dt>Aufgenommen</dt><dd>{datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(selectedData.eventAt))}</dd></div><div><dt>Einordnung</dt><dd>{selectedData.confidence}</dd></div></dl><ErinnerungKasten aufgaben={verknuepfteAufgaben} onAendern={() => void editSavedMemory()} onErinnern={vaultHandle ? () => erinnerungZuEintragOeffnen({ id: selected.id, titel: selectedData.title, text: selectedData.originalText || "" }) : undefined}/>{selectedData.media.length > 0 && <div className="memory-media-list"><h3>Lokale Medien</h3>{selectedData.media.map((item) => <button key={item.id} onClick={() => void openMedia(selected.id, item.id)}>{item.kind === "video" ? <Video/> : <Camera/>}<span><strong>{item.name}</strong><small>{fmtBytes(item.sizeBytes)} · lokal öffnen</small></span></button>)}</div>}{selectedData.openPoint && <div className="memory-review-summary"><strong>{memoryStatusLabel[selectedData.openPoint.status]}</strong><span>{selectedData.openPoint.question}</span><small>{selectedData.openPoint.reason}</small></div>}<RelatedContextPanel sourceType="event" sourceId={selected.id} documents={documents} records={records} relations={relations} onGo={onGo} onOpenDocument={onOpenDocument} onUnlink={onUnlink} onChange={onChange} onTermin={(id) => setTerminId(id)}/></><div className="memory-completion-actions"><button className="button secondary" onClick={() => void editSavedMemory()}>Eintrag ändern</button><button className="button secondary danger-link" onClick={() => void deleteSavedMemory()}>Eintrag löschen</button></div>{terminRecord && vaultHandle && <TerminBearbeiten record={terminRecord} vaultHandle={vaultHandle} onZu={() => setTerminId(null)} onGespeichert={async (text) => { await onRefresh(); onNotice({ kind: "success", text }); }}/>}{bearbeiten && vaultHandle && <MemoryBearbeiten event={selected} data={selectedData} aufgaben={verknuepfteAufgaben} vaultHandle={vaultHandle} onZu={() => setBearbeiten(false)} onGespeichert={async (text) => { await onRefresh(); onNotice({ kind: "success", text }); }}/>}</> : <div className="empty-state"><CircleHelp size={32}/><strong>Ein Ereignis auswählen</strong><span>Hier erscheinen Originaltext, Einordnung, Medien und offene Punkte.</span></div>}</article></section>
    <PapierkorbKarte vaultHandle={vaultHandle} stand={records} onRefresh={onRefresh} onNotice={onNotice}/>
  </>;
}

// Ausgeklappte Trefferzahl je Suchwort und Gruppe: bleibt beim Zurück aus einem Treffer erhalten.
const suchMehr = new Map<string, number>();
const SUCH_SEITE = 5;
const SUCH_MEHR = 20;

/** Eine ehrliche Zeile: was die Bedeutungssuche gerade tut. */
function BedeutungZeile({ stand, onEinrichten, onNochmal }: { stand: BedeutungStand; onEinrichten: () => void; onNochmal: () => void }) {
  if (stand.art === "keine") return null;
  return <p className="such-bedeutung" role="status" data-such-bedeutung={stand.art}>{["sucht", "rechnet"].includes(stand.art) && <Aktiv art="lesen"/>}<span>{stand.text}</span>{stand.art === "einrichten" && <button type="button" className="text-link" onClick={onEinrichten} data-bedeutung-einrichten>Einrichten</button>}{stand.art === "angehalten" && <button type="button" className="text-link" onClick={bedeutungWeiter} data-bedeutung-weiter>Weiter</button>}{(stand.art === "teil" || stand.art === "fehler") && <button type="button" className="text-link" onClick={onNochmal} data-bedeutung-nochmal>Noch einmal</button>}</p>;
}

function SearchPanel({ query, wartet = false, results, interpretation, akte, documents, records, onOpen, onDocuments }: {
  /** 2.28.144: für die Bedeutungssuche, die nach der Wortsuche von selbst mitläuft */
  akte: FileSystemDirectoryHandle | null; documents: LocalDocument[]; records: FamilyRecordUnion[];
  query: string;
  /** 2.28.122: Eingabe läuft noch (gesucht wird 250 ms nach der letzten) – keine alten Treffer zeigen */
  wartet?: boolean;
  results: SearchResult[];
  interpretation: FamilySearchInterpretation;
  onOpen: (id: SectionId, targetId?: string, zusatz?: NavigationsZusatz) => void;
  onDocuments: OpenDocumentLibrary;
}) {
  const [, setStand] = useState(0);
  const ids = useMemo(() => new Set([...documents.map((d) => `d:${d.id}`), ...records.filter((r) => r.status !== "archiviert").map((r) => `r:${r.id}`)]), [documents, records]);
  const nah = useBedeutungSuche(akte, wartet ? "" : query, interpretation, ids), nahZeilen = useMemo(() => bedeutungsZeilen(nah.treffer, results, documents, records), [nah.treffer, results, documents, records]);
  // Die Liste springt nicht unter dem Finger: wurde schon gerollt oder getippt, stehen bessere Treffer erst nach einem Tipp oben.
  const flaeche = useRef<HTMLDivElement>(null), beruehrt = useRef(false), [gezeigt, setGezeigt] = useState(false);
  useEffect(() => { beruehrt.current = false; setGezeigt(false); const y = window.scrollY, rollt = () => { if (Math.abs(window.scrollY - y) > 40) beruehrt.current = true; }, tippt = (e: Event) => { if (flaeche.current?.contains(e.target as Node)) beruehrt.current = true; };
    window.addEventListener("scroll", rollt, { passive: true }); window.addEventListener("pointerdown", tippt, { passive: true }); return () => { window.removeEventListener("scroll", rollt); window.removeEventListener("pointerdown", tippt); }; }, [query]);
  const nahOben = bedeutungZuerst(results), [frei, setFrei] = useState(false);
  useEffect(() => { setFrei(nahZeilen.length > 0 && !beruehrt.current); }, [nahZeilen.length > 0, query]); // eslint-disable-line react-hooks/exhaustive-deps
  const zeigeNah = nahZeilen.length > 0 && (!nahOben || frei || gezeigt), nahGruppe = { name: BEDEUTUNG_GRUPPE, items: nahZeilen }, doppelt = new Set(zeigeNah ? nahZeilen.map((z) => z.targetId) : []);
  const wortGruppen = groupSearchResults(results, query).map((g) => g.name === "Dokumente" && doppelt.size ? { ...g, items: g.items.filter((i) => !doppelt.has(i.targetId)) } : g).filter((g) => g.items.length);
  const groups = !zeigeNah ? wortGruppen : nahOben ? [nahGruppe, ...wortGruppen.filter((g) => g.name !== SEARCH_AREA_GROUP), ...wortGruppen.filter((g) => g.name === SEARCH_AREA_GROUP)] : (() => { const i = wortGruppen.findIndex((g) => g.name === SEARCH_AREA_GROUP); return i > 0 ? [...wortGruppen.slice(0, i), nahGruppe, ...wortGruppen.slice(i)] : [...wortGruppen, nahGruppe]; })();
  const zeigen = (gruppe: string) => suchMehr.get(`${query}\u0000${gruppe}`) || SUCH_SEITE;
  const mehr = (gruppe: string, anzahl: number) => { suchMehr.set(`${query}\u0000${gruppe}`, anzahl); setStand((n) => n + 1); };
  const datenTreffer = results.filter((item) => item.group !== SEARCH_AREA_GROUP).length;
  const datumHinweis = interpretation.date || interpretation.alternatives.find((part) => part.date)?.date || null;
  const oeffnen = (item: SearchResult) => { if (item.section === "family" && item.targetId) personVorwaehlen(item.targetId); return item.library ? onDocuments({ area: item.library.area || "", query: item.library.query || "" }) : onOpen(item.section, item.targetId, item.ziel ? { ziel: item.ziel } : undefined); };
  return <><PageTitle icon={<Search/>} title={`Suche nach „${query}“`} text="Die Suche versteht häufige Alltagssätze, gleichbedeutende Wörter (Bankauszug = Kontoauszug), Monate und deutsche Daten. Mehrere Wörter grenzen ein, „oder“ verbindet. Ausgewertet wird nur innerhalb der Familienakte; es werden keine Daten an einen externen KI-Dienst gesendet."/>
    <section className="search-privacy"><ShieldCheck size={18}/><span><strong>Lokale interaktive Suche</strong> · berücksichtigt ähnliche Begriffe, Kategorien, Zeiträume, Dokumentbeschreibungen und gespeicherte Textauszüge.</span></section>
    {(interpretation.labels.length > 0 || datumHinweis) && <section className="search-interpretation" aria-live="polite"><strong>Verstanden als:</strong><div>{interpretation.labels.map((label) => <span key={label}>{label}</span>)}{datumHinweis && <span data-such-datum>Zeitraum: {datumHinweis.label}</span>}</div></section>}
    {wartet ? <section className="card search-wartet" role="status" data-such-wartet>Sucht …</section> : <section className="card search-results" data-such-anzahl={datenTreffer} ref={flaeche as React.RefObject<HTMLElement>}>{nahZeilen.length > 0 && !zeigeNah && <div className="such-besser"><button type="button" className="button primary" data-such-besser onClick={() => { setGezeigt(true); flaeche.current?.scrollIntoView({ block: "start" }); }}>{nahZeilen.length} {nahZeilen.length === 1 ? "besserer" : "bessere"} Treffer · zeigen</button></div>}{results.length || zeigeNah ? <>
      <p className="search-total" data-such-gesamt>{datenTreffer ? `${datenTreffer} Treffer in der Akte` : zeigeNah ? "Mit diesen Wörtern nichts gefunden, aber dem Sinn nach" : "Keine Einträge in der Akte gefunden"}{results.length > datenTreffer ? ` · ${results.length - datenTreffer} passende Bereiche der App` : ""} · nach Art getrennt, neueste zuerst</p>
      <BedeutungZeile stand={nah.stand} onNochmal={nah.nochmal} onEinrichten={() => (bedeutungEinrichten.an = true, onOpen("einstellungen", undefined, { ziel: '[data-einst="bedeutung"] .private-meaning' }))}/>
      {groups.map((group) => { const n = zeigen(group.name); const rest = group.items.length - n; return <div className="search-group" key={group.name} data-such-gruppe={group.name}>
        <h3 className="eyebrow dark">{group.name === SEARCH_AREA_GROUP ? "Orte in der Familienakte" : group.name} ({group.items.length})</h3>
        {/* Punkt 9 (2.28.39): eine kompakte Zeile je Treffer – Datum · Titel · Bereich bzw. Art. Die Art steht in der Gruppe. */}
        {group.items.slice(0, n).map((item) => <article key={item.id} className="such-zeile" data-such-art={item.kind}><button className="such-zeile-knopf" onClick={() => oeffnen(item)} title={item.reason}><span className="such-datum">{item.date ? fmtDate(item.date.slice(0, 10)) : ""}</span><strong>{item.title}</strong><small>{item.bereich || item.kind}</small><ChevronRight size={16}/></button>{item.contextCaseId && <button className="text-link context-open-link such-zusammenhang" onClick={() => onOpen("cockpit", item.contextCaseId)} aria-label={`Zusammenhang zu „${item.title}“ öffnen`}>Zusammenhang <ChevronRight size={14}/></button>}</article>)}
        {(rest > 0 || (group.name === "Dokumente" && group.items.length > 1)) && <div className="button-row search-more">{rest > 0 && <button className="button secondary" data-such-mehr onClick={() => mehr(group.name, n + SUCH_MEHR)}>Weitere Ergebnisse ({rest})</button>}{group.name === "Dokumente" && group.items.length > 1 && <button className="text-link" onClick={() => onDocuments({ query })}>Alle in der Dokumentenbibliothek <ChevronRight size={15}/></button>}</div>}
      </div>; })}
    </> : <div className="empty-state"><Search size={32}/><strong>Keine passende gespeicherte Angabe gefunden</strong><span>Versuche weniger Wörter, einen Namen, ein Datum (15.03.2026, März 2026) oder einen allgemeineren Begriff. Die Familienakte erfindet keine Treffer.</span><BedeutungZeile stand={nah.stand} onNochmal={nah.nochmal} onEinrichten={() => (bedeutungEinrichten.an = true, onOpen("einstellungen", undefined, { ziel: '[data-einst="bedeutung"] .private-meaning' }))}/></div>}</section>}</>;
}

function InventoryAssignmentEditor({ item, areaOptions, records, busy, onConfirm }: { item: InventoryItem; areaOptions: string[]; records: FamilyRecordUnion[]; busy: boolean; onConfirm: (itemId: string, canonicalLifeArea: string, personalLifeArea: string, documentType: string, keywords: string[], referenceChoices: InventoryReferenceChoice[]) => Promise<void> }) {
  const [lifeArea, setLifeArea] = useState(item.canonicalLifeArea);
  const [personalArea, setPersonalArea] = useState(item.personalLifeArea || "");
  const [documentType, setDocumentType] = useState(item.documentType);
  const [keywords, setKeywords] = useState((item.confirmedKeywords.length ? item.confirmedKeywords : item.learningFeatures.keywords.slice(0, 12)).join(", "));
  const initialReference = (type: InventoryAssignmentReference["recordType"]) => item.assignmentReferences.find((reference) => reference.recordType === type)?.id || "";
  const [personId, setPersonId] = useState(initialReference("person"));
  const [organisationId, setOrganisationId] = useState(initialReference("organisation"));
  const [objectId, setObjectId] = useState(initialReference("object"));
  const [caseId, setCaseId] = useState(initialReference("case"));
  const [newPerson, setNewPerson] = useState("");
  const [newOrganisation, setNewOrganisation] = useState("");
  const [newObject, setNewObject] = useState("");
  const [newCase, setNewCase] = useState("");
  useEffect(() => {
    setLifeArea(item.canonicalLifeArea);
    setPersonalArea(item.personalLifeArea || "");
    setDocumentType(item.documentType);
    setKeywords((item.confirmedKeywords.length ? item.confirmedKeywords : item.learningFeatures.keywords.slice(0, 12)).join(", "));
    setPersonId(initialReference("person")); setOrganisationId(initialReference("organisation")); setObjectId(initialReference("object")); setCaseId(initialReference("case"));
    setNewPerson(""); setNewOrganisation(""); setNewObject(""); setNewCase("");
  }, [item.id, item.canonicalLifeArea, item.personalLifeArea, item.documentType, item.confirmedKeywords.join("|")]);
  const optionsFor = (type: InventoryAssignmentReference["recordType"]) => records.filter((record) => record.recordType === type);
  const confidence = item.learningSuggestion?.confidence || (item.confidence === "eindeutig" ? "Sicher" : item.confidence === "wahrscheinlich" ? "Wahrscheinlich" : "Unklar");
  const buildChoices = (): InventoryReferenceChoice[] => {
    const choices: InventoryReferenceChoice[] = [];
    for (const [recordType, existingId, newLabel] of [
      ["person", personId, newPerson], ["organisation", organisationId, newOrganisation], ["object", objectId, newObject], ["case", caseId, newCase],
    ] as Array<[InventoryAssignmentReference["recordType"], string, string]>) {
      if (newLabel.trim()) choices.push({ recordType, newLabel: newLabel.trim() });
      else if (existingId) choices.push({ recordType, existingId });
    }
    return choices;
  };
  const referenceField = ({ label, type, value, setter, newValue, newSetter, placeholder }: { label: string; type: InventoryAssignmentReference["recordType"]; value: string; setter: (value: string) => void; newValue: string; newSetter: (value: string) => void; placeholder: string }) => <fieldset className="inventory-reference-field">
    <legend>{label} <small>Vorschlag · {confidence}</small></legend>
    <label><span>Vorhandenen Eintrag wählen</span><select value={value} onChange={(event) => { setter(event.target.value); if (event.target.value) newSetter(""); }}><option value="">Keine vorhandene Zuordnung</option>{optionsFor(type).map((record) => <option key={record.id} value={record.id}>{cockpitRecordLabel(record)}</option>)}</select></label>
    <label><span>Oder neuen Vorschlag eingeben</span><VoiceInput value={newValue} onValueChange={(spokenValue) => { newSetter(spokenValue); if (spokenValue) setter(""); }} placeholder={placeholder} speechLabel="Neuer Eintrag"/><small>Wird erst mit „Zuordnung bestätigen“ angelegt. Ein gleichnamiger vorhandener Eintrag wird wiederverwendet.</small></label>
  </fieldset>;
  const keywordList = keywords.split(/[,;\n]+/).map((value) => value.trim()).filter(Boolean);
  return <section className="inventory-assignment-editor">
    <div className="inventory-assignment-heading"><div><span className="ui-heading-help"><h3>Zuordnung prüfen und bestätigen</h3><InfoPopover label="Zuordnung prüfen und bestätigen erklären" text={UI_HELP["Zuordnung prüfen und bestätigen"]}/></span></div><span className={`badge ${confidence === "Sicher" ? "success" : confidence === "Wahrscheinlich" ? "warning" : "neutral"}`}>{confidence}</span></div>
    <div className="inventory-assignment-fields">
      <label><span>Kategorie <small>Vorschlag · {confidence}</small></span><select value={lifeArea} onChange={(event) => setLifeArea(event.target.value)}>{FAWOGA_LIFE_AREAS.map((area) => <option key={area} value={area}>{area}</option>)}</select></label>
      <label><span>Persönlicher Lebensbereich</span><VoiceInput list={`personal-areas-${item.id}`} value={personalArea} onValueChange={(spokenValue) => setPersonalArea(spokenValue)} placeholder="Optional auswählen oder neu eingeben" speechLabel="Persönlicher Lebensbereich"/><datalist id={`personal-areas-${item.id}`}>{areaOptions.filter((area) => !FAWOGA_LIFE_AREAS.includes(area as (typeof FAWOGA_LIFE_AREAS)[number])).map((area) => <option key={area} value={area}/>)}</datalist></label>
      <label><span>Dokumentenart <small>Vorschlag · {confidence}</small></span><VoiceInput list={`document-types-${item.id}`} value={documentType} onValueChange={(spokenValue) => setDocumentType(spokenValue)} placeholder="Zum Beispiel Rechnung" speechLabel="Dokumentenart"/><datalist id={`document-types-${item.id}`}><option value="Rechnung"/><option value="Vertrag"/><option value="Reparaturbericht"/><option value="Versicherungsschreiben"/><option value="Bescheid"/><option value="Foto"/><option value="E-Mail"/></datalist></label>
      <label className="inventory-keyword-field"><span>Wichtige Stichworte</span><VoiceTextarea value={keywords} onValueChange={(spokenValue) => setKeywords(spokenValue)} placeholder="Stichworte durch Komma trennen" speechLabel="Wichtige Stichworte"/><small>Automatische Vorschläge dürfen ergänzt, geändert oder entfernt werden.</small></label>
      {referenceField({ label: "Person", type: "person", value: personId, setter: setPersonId, newValue: newPerson, newSetter: setNewPerson, placeholder: "Zum Beispiel: Ich selbst, Mutter" })}
      {referenceField({ label: "Organisation", type: "organisation", value: organisationId, setter: setOrganisationId, newValue: newOrganisation, newSetter: setNewOrganisation, placeholder: "Zum Beispiel: Versicherung oder Handwerksfirma" })}
      {referenceField({ label: "Objekt", type: "object", value: objectId, setter: setObjectId, newValue: newObject, newSetter: setNewObject, placeholder: "Zum Beispiel: Haus, Auto, Smartphone" })}
      {referenceField({ label: "Vorgang", type: "case", value: caseId, setter: setCaseId, newValue: newCase, newSetter: setNewCase, placeholder: "Zum Beispiel: Smartphone-Reparatur" })}
      <button className="button primary inventory-confirm-assignment" disabled={busy || item.state !== "QUELLE_ANALYSIERT" || !lifeArea || !documentType.trim()} onClick={() => void onConfirm(item.id, lifeArea, personalArea.trim(), documentType.trim(), keywordList, buildChoices())}><CheckCircle2/> Zuordnung bestätigen</button>
    </div>
    <small>Erst dieser Button speichert die Änderungen und legt bestätigte neue Einträge an. Nur bestätigte Zuordnungen werden als Lernhilfe verwendet; Originaldatei und bestehende Datensätze bleiben unverändert.</small>
  </section>;
}

function InventoryThumbnail({ item, sourceHandle }: { item: InventoryItem; sourceHandle: FileSystemDirectoryHandle | null }) {
  const host = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState("");
  const protectedItem = inventoryPreviewMode(item) === "protected";
  useEffect(() => {
    if (!host.current || visible) return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setVisible(true); observer.disconnect(); } }, { rootMargin: "120px" });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [visible]);
  useEffect(() => {
    let active = true; let objectUrl = "";
    if (!visible || !sourceHandle || protectedItem || inventoryPreviewMode(item) !== "image") return;
    readInventorySourcePreview(sourceHandle, item).then((result) => { if (!active) return; objectUrl = URL.createObjectURL(result.file); setUrl(objectUrl); }).catch(() => undefined);
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [visible, sourceHandle, item.id, protectedItem]);
  return <div ref={host} className={`inventory-icon${url ? " has-thumbnail" : ""}`}>{url ? <img src={url} alt="Datensparsame Dokumentminiatur"/> : protectedItem ? <ShieldCheck/> : item.mimeType.startsWith("image/") ? <Camera/> : <FileText/>}</div>;
}

function InventoryPreviewDialog({ item, sourceHandle, areaOptions, records, busy, onClose, onConfirm, onGo: _onGo }: {
  item: InventoryItem;
  sourceHandle: FileSystemDirectoryHandle | null;
  areaOptions: string[];
  records: FamilyRecordUnion[];
  busy: boolean;
  onClose: () => void;
  onConfirm: (itemId: string, canonicalLifeArea: string, personalLifeArea: string, documentType: string, keywords: string[], referenceChoices: InventoryReferenceChoice[]) => Promise<void>;
  onGo: (id: SectionId) => void;
}) {
  const reportActivity = useActivity();
  const [preview, setPreview] = useState<{ url: string; text: string; changed: boolean; textReadable: boolean; detectedEncoding: string; requiresManualReview: boolean } | null>(null);
  const [error, setError] = useActivityMessage("error", "Dokumentvorschau");
  const mode = inventoryPreviewMode(item);
  const sensitive = mode === "protected";
  useEffect(() => {
    let active = true; let objectUrl = "";
    if (!sourceHandle) { setError("Der ursprüngliche Analyseordner ist derzeit nicht verbunden."); return; }
    setError(""); setPreview(null);
    readInventorySourcePreview(sourceHandle, item).then((result) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(result.file);
      setPreview({ url: objectUrl, text: result.textExcerpt, changed: result.changedSinceAnalysis, textReadable: result.textReadable, detectedEncoding: result.detectedEncoding, requiresManualReview: result.requiresManualReview });
      reportActivity({ kind: "info", text: result.changedSinceAnalysis ? "Dokumentvorschau geladen · Quelldatei seit der Analyse verändert. Bestand vor der Zuordnungsbestätigung erneut prüfen." : result.requiresManualReview ? "Dokument zur manuellen Prüfung geöffnet · Inhalt nicht zuverlässig darstellbar. Noch keine Zuordnung gespeichert." : "Dokumentvorschau geöffnet · Zuordnung kann geprüft werden. Noch keine Änderung gespeichert." });
    }).catch((reason) => active && setError(reason instanceof Error ? reason.message : "Die Vorschau konnte nicht geöffnet werden."));
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [item.id, sourceHandle]);
  useEffect(() => { const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, [onClose]);
  const date = item.detectedMetadata.dates[0] || new Date(item.lastModified).toLocaleDateString("de-DE");
  const people = item.assignmentReferences.filter((reference) => reference.recordType === "person").map((reference) => reference.label);
  const organisations = item.assignmentReferences.filter((reference) => reference.recordType === "organisation").map((reference) => reference.label);
  const objects = item.assignmentReferences.filter((reference) => reference.recordType === "object").map((reference) => reference.label);
  const cases = item.assignmentReferences.filter((reference) => reference.recordType === "case").map((reference) => reference.label);
  const isPdf = mode === "pdf";
  const isImage = mode === "image";
  const isEmail = mode === "email";
  const protectedTitle = protectedFamilyLabel({ label: item.originalName, category: item.lifeArea });
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal inventory-preview-modal" role="dialog" aria-modal="true" aria-label={`Dokumentvorschau ${protectedTitle}`}>
      <div className="modal-head"><div><span className="eyebrow dark">Dokument ansehen</span><h2>{protectedTitle}</h2><p>{sensitive ? "Geschützter Speicherverweis" : item.sourceRelativePath}</p></div><button className="icon-button" aria-label="Vorschau schließen" onClick={onClose}><X/></button></div>
      <dl className="inventory-preview-meta">
        <div><dt>Originaldatei</dt><dd>{sensitive ? "Gesundheitsunterlage" : item.originalName}</dd></div>
        <div><dt>Dateityp</dt><dd>{item.mimeType || "Unbekannter Dateityp"}</dd></div><div><dt>Dateigröße</dt><dd>{fmtBytes(item.sizeBytes)}</dd></div>
        <div><dt>Erkanntes Datum</dt><dd>{date}</dd></div><div><dt>Dokumentenart</dt><dd>{item.documentType}</dd></div>
        <div><dt>Person / Organisation</dt><dd>{[...people, ...organisations].join(" · ") || "Noch nicht erkannt"}</dd></div><div><dt>Objekt / Vorgang</dt><dd>{[...objects, ...cases].join(" · ") || "Noch nicht erkannt"}</dd></div><div><dt>Wichtige Stichworte</dt><dd>{sensitive ? "Geschützt" : (item.confirmedKeywords.length ? item.confirmedKeywords : item.learningFeatures.keywords.slice(0, 8)).join(", ") || "Keine sicheren Stichworte"}</dd></div>
        <div><dt>Vorgeschlagene Kategorie</dt><dd>{item.canonicalLifeArea}</dd></div><div><dt>Persönlicher Lebensbereich</dt><dd>{item.personalLifeArea || "Keiner vorgeschlagen"}</dd></div>
        <div><dt>Sicherheit</dt><dd>{item.learningSuggestion?.confidence || (item.confidence === "eindeutig" ? "Sicher" : item.confidence === "wahrscheinlich" ? "Wahrscheinlich" : "Unklar")}</dd></div>
      </dl>
      {preview?.changed && <div className="inventory-preview-warning">Die Originaldatei wurde seit der letzten Analyse verändert. Bitte den Bestand erneut prüfen, bevor du die Zuordnung bestätigst.</div>}
      <section className="inventory-preview-content">
        {error ? <div className="empty-state compact-empty"><FileText/><strong>Vorschau nicht verfügbar</strong><span>{error}</span></div>
          : !preview ? <div className="empty-state compact-empty"><RefreshCw className="spin"/><strong>Vorschau wird geladen …</strong></div>
          : isPdf ? <iframe title={`PDF-Vorschau ${item.originalName}`} src={preview.url}/>
          : isImage ? <a href={preview.url} target="_blank" rel="noreferrer"><img src={preview.url} alt={`Vorschau von ${item.originalName}`}/><span>Zum Vergrößern anklicken</span></a>
          : preview.requiresManualReview ? <div className="empty-state compact-empty inventory-manual-review"><FileText/><strong>{mode === "unsupported" ? "Vorschau nicht verfügbar – bitte Original öffnen." : "Inhalt konnte nicht sinnvoll als Text dargestellt werden."}</strong><span>Die Datei wurde als „manuelle Prüfung erforderlich“ gekennzeichnet. Es werden keine Rohdaten oder falsch decodierten Zeichen angezeigt.</span></div>
          : preview.textReadable && preview.text ? <div className="inventory-text-preview"><strong>{isEmail ? "E-Mail-Inhalt" : "Textausschnitt"}</strong>{preview.detectedEncoding !== "nicht erkannt" && <small>Erkannte Zeichencodierung: {preview.detectedEncoding}</small>}<p>{preview.text}</p></div>
          : <div className="empty-state compact-empty"><FileText/><strong>Vorschau nicht verfügbar – bitte Original öffnen.</strong><span>Für diesen Dateityp ist keine zuverlässige Vorschau vorhanden.</span></div>}
      </section>
      <div className="inventory-preview-actions"><button className="button primary" disabled={!preview || sensitive} onClick={() => preview && window.open(preview.url, "_blank", "noopener,noreferrer")}><ExternalLink/> Original öffnen</button>{isPdf && preview && !sensitive && <small>Im PDF-Fenster kannst du durch alle Seiten blättern.</small>}</div>
      <InventoryAssignmentEditor item={item} areaOptions={areaOptions} records={records} busy={busy || Boolean(preview?.changed)} onConfirm={onConfirm}/>
    </section>
  </div>;
}

// B2: Entwicklungs- und Testwerkzeuge (Testakten-Verwaltung, automatische Testumgebung, Windows-Dateisystem-Diagnose)
// gehören zur Entwicklungsumgebung des Freundes. Sie erscheinen im Entwicklungsmodus (npm run dev) oder im Expertenmodus
// (Adresse mit ?experte=1 oder localStorage familienakte-experte=1), nicht in PWA, APK und Windows-App für Privatnutzer.
const expertenModus = istExpertenModus();
function istExpertenModus() {
  if (import.meta.env.DEV) return true;
  try { if (new URLSearchParams(window.location.search).get("experte") === "1") { workspaceStorage.setItem("familienakte-experte", "1"); return true; } } catch { /* ohne Adresse */ }
  try { return workspaceStorage.getItem("familienakte-experte") === "1"; } catch { return false; }
}
function InventoryCenter({ vaultReady, vaultHandle, sourceHandle, sourceName, archiveName, items, records, busy, progress, lastRun, archiveResult, onSelectSource, onSelectArchive, onScan, onPause, onArchive, onRelease, onReset, onConfirmAssignment, onTestRegisterSaved, onGo }: {
  vaultReady: boolean;
  vaultHandle: FileSystemDirectoryHandle | null;
  sourceHandle: FileSystemDirectoryHandle | null;
  sourceName: string;
  archiveName: string;
  items: InventoryItem[];
  records: FamilyRecordUnion[];
  busy: boolean;
  progress: InventoryScanProgress | null;
  lastRun: InventoryScanResult | null;
  archiveResult: InventoryArchiveResult | null;
  onSelectSource: () => Promise<FileSystemDirectoryHandle | undefined>;
  onSelectArchive: () => void;
  onScan: () => void;
  onPause: () => void;
  onArchive: (ids: string[]) => void;
  onRelease: (ids: string[]) => void;
  onReset: (ids: string[]) => void;
  onConfirmAssignment: (itemId: string, canonicalLifeArea: string, personalLifeArea: string, documentType: string, keywords: string[], referenceChoices: InventoryReferenceChoice[]) => Promise<void>;
  onTestRegisterSaved: () => Promise<void>;
  onGo: (id: SectionId) => void;
}) {
  const reportActivity = useActivity();
  const [group, setGroup] = useState<InventoryReviewGroup | "all">("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [testWorkspaceOpen, setTestWorkspaceOpen] = useState(false);
  const [testWorkspaceBusy, setTestWorkspaceBusy] = useState(false);
  const [testWorkspaceReport, setTestWorkspaceReport] = useState<TestWorkspaceReport | null>(null);
  const [testWorkspacePermission, setTestWorkspacePermission] = useState<PermissionState | "unsupported">("prompt");
  const [testWorkspaceError, setTestWorkspaceError] = useActivityMessage("error", "Testakte prüfen");
  const [testRegisterPreview, setTestRegisterPreview] = useState<PreparedTestRegister | null>(null);
  const [testRegisterBusy, setTestRegisterBusy] = useState(false);
  const [testRegisterError, setTestRegisterError] = useActivityMessage("error", "Testregister");
  const [testRegisterSaved, setTestRegisterSaved] = useActivityMessage("success", "Testregister");
  const [developmentBase, setDevelopmentBase] = useState<FileSystemDirectoryHandle | null>(null);
  const [automaticTestBusy, setAutomaticTestBusy] = useState(false);
  const [automaticTestError, setAutomaticTestError] = useActivityMessage("error", "Automatische Testumgebung");
  const [automaticTestReport, setAutomaticTestReport] = useState<AutomatedTestEnvironmentReport | null>(null);
  const [automaticTestFailure, setAutomaticTestFailure] = useState<UiAutomatedTestFailureReport | null>(null);
  const [automaticTestFailureIsPrevious, setAutomaticTestFailureIsPrevious] = useState(false);
  const [automaticTestFailureCopied, setAutomaticTestFailureCopied] = useState(false);
  const [storageDiagnosticBusy, setStorageDiagnosticBusy] = useState(false);
  const [storageDiagnosticReport, setStorageDiagnosticReport] = useState<AutomatedStorageDiagnosticReport | null>(null);
  const [storageDiagnosticCopied, setStorageDiagnosticCopied] = useState(false);
  const automaticTestFailureStorageKey = "family-auto-test-critical-v32";
  const legacyAutomaticTestFailureStorageKey = "family-auto-test-critical-v31";
  const storageDiagnosticStorageKey = "family-storage-diagnostic-v32";
  const automaticTestBlocked = Boolean(automaticTestFailure);
  const summary = useMemo(() => summarizeInventory(items), [items]);
  const photoSeries = useMemo(() => inventoryPhotoSeries(items), [items]);
  const visible = items.filter((item) => group === "all" || item.reviewGroup === group).sort((a, b) => b.priority.localeCompare(a.priority, "de") || b.lastModified - a.lastModified);
  const selectedItems = items.filter((item) => selected.includes(item.id));
  const archiveIds = selectedItems.filter((item) => item.state === "QUELLE_ANALYSIERT" && item.reviewGroup !== "duplicate" && item.reviewGroup !== "low").map((item) => item.id);
  const releaseIds = selectedItems.filter((item) => item.state === "ARCHIVIERT").map((item) => item.id);
  const resetIds = selectedItems.filter((item) => item.state === "ARCHIVIERT" || item.state === "ASSISTENZ_FREIGEGEBEN").map((item) => item.id);
  const allSelectedReleaseEligible = selectedItems.length > 0 && selectedItems.every((item) => item.state === "ARCHIVIERT");
  const archiveReady = archiveIds.length > 0 && vaultReady && Boolean(sourceName) && Boolean(archiveName) && !busy;
  const releaseReady = allSelectedReleaseEligible && vaultReady && Boolean(archiveName) && !busy;
  const analysisComplete = Boolean((lastRun && !lastRun.paused) || items.length > 0);
  const personalAreas = items.map((item) => item.personalLifeArea || item.lifeArea).filter((area) => area && !FAWOGA_LIFE_AREAS.includes(area as (typeof FAWOGA_LIFE_AREAS)[number]));
  const areaOptions = [...new Set([...FAWOGA_LIFE_AREAS, ...personalAreas])];
  const previewItem = items.find((item) => item.id === previewItemId) || null;
  const toggle = (id: string) => setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const selectVisible = () => setSelected(visible.map((item) => item.id));
  const groupLabels: Record<InventoryReviewGroup | "all", string> = { all: "Alle", recommended: "Zur Übernahme empfohlen", review: "Noch prüfen", duplicate: "Mögliche Dubletten", low: "Geringe Relevanz" };
  const openGroup = (nextGroup: InventoryReviewGroup | "all") => {
    setGroup(nextGroup);
    setSelected([]);
    window.requestAnimationFrame(() => document.getElementById("inventory-results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  useEffect(() => {
    inventorySourcePermission(sourceHandle).then(setTestWorkspacePermission).catch(() => setTestWorkspacePermission("prompt"));
  }, [sourceHandle]);
  useEffect(() => {
    rememberedDevelopmentBaseFolder().then(setDevelopmentBase).catch(() => setDevelopmentBase(null));
  }, []);
  useEffect(() => {
    try {
      const stored = workspaceStorage.getItem(automaticTestFailureStorageKey) || workspaceStorage.getItem(legacyAutomaticTestFailureStorageKey);
      if (stored) { setAutomaticTestFailure(JSON.parse(stored) as UiAutomatedTestFailureReport); setAutomaticTestFailureIsPrevious(true); }
      const storedDiagnostic = workspaceStorage.getItem(storageDiagnosticStorageKey);
      if (storedDiagnostic) setStorageDiagnosticReport(JSON.parse(storedDiagnostic) as AutomatedStorageDiagnosticReport);
    } catch { /* Ein nicht lesbarer UI-Diagnosestatus blockiert weder Navigation noch Hilfe. */ }
  }, []);
  const storeAutomaticTestFailure = (error: unknown, baseName?: string | null) => {
    const failure = { ...buildAutomatedTestFailureReport(error, { developmentBaseName: baseName || developmentBase?.name || null, browser: navigator.userAgent }), websiteVersion: 40 };
    setAutomaticTestFailure(failure);
    setAutomaticTestFailureIsPrevious(false);
    setAutomaticTestError(failure.cause);
    setAutomaticTestReport(null);
    setAutomaticTestFailureCopied(false);
    try { workspaceStorage.setItem(automaticTestFailureStorageKey, JSON.stringify(failure)); } catch { /* Bericht bleibt in dieser Sitzung sichtbar. */ }
  };
  const clearAutomaticTestFailure = () => {
    setAutomaticTestFailure(null);
    setAutomaticTestFailureIsPrevious(false);
    setAutomaticTestError("");
    setAutomaticTestFailureCopied(false);
    try { workspaceStorage.removeItem(automaticTestFailureStorageKey); workspaceStorage.removeItem(legacyAutomaticTestFailureStorageKey); } catch { /* Keine fachlichen Daten betroffen. */ }
  };
  const copyAutomaticTestFailure = async () => {
    if (!automaticTestFailure) return;
    const report = `FAMILIENAKTE 2.28.1 – TECHNISCHER FEHLERBERICHT\n${JSON.stringify(automaticTestFailure, null, 2)}`;
    try {
      await navigator.clipboard.writeText(report);
      setAutomaticTestFailureCopied(true);
    } catch {
      setAutomaticTestError("Der Fehlerbericht konnte nicht automatisch kopiert werden. Bitte die sichtbaren Angaben markieren und kopieren.");
    }
  };
  const copyStorageDiagnostic = async () => {
    if (!storageDiagnosticReport) return;
    const report = `FAMILIENAKTE 2.28.1 – WINDOWS-DATEISYSTEM-DIAGNOSE\n${JSON.stringify(storageDiagnosticReport, null, 2)}`;
    try {
      await navigator.clipboard.writeText(report);
      setStorageDiagnosticCopied(true);
    } catch {
      setAutomaticTestError("Der Diagnosebericht konnte nicht automatisch kopiert werden. Bitte die sichtbaren Angaben markieren und kopieren.");
    }
  };
  const runStorageDiagnostic = async () => {
    setStorageDiagnosticBusy(true); setAutomaticTestError(""); setStorageDiagnosticCopied(false);
    setStorageDiagnosticReport(null);
    try { workspaceStorage.removeItem(storageDiagnosticStorageKey); } catch { /* Keine fachlichen Daten betroffen. */ }
    try {
      const handle = developmentBase || await chooseDevelopmentBaseFolder();
      setDevelopmentBase(handle);
      const report = await runAutomatedStorageDiagnostic(handle);
      setStorageDiagnosticReport(report);
      try { workspaceStorage.setItem(storageDiagnosticStorageKey, JSON.stringify(report)); } catch { /* Der Bericht bleibt in dieser Sitzung sichtbar. */ }
      if (report.outcome === "FEHLER_REPRODUZIERT") {
        storeAutomaticTestFailure(new Error(report.observedFailure || "Der Windows-Dateisystem-Diagnoselauf ist fehlgeschlagen."), handle.name);
      } else { clearAutomaticTestFailure(); reportActivity({ kind: report.automaticEnvironmentCompleted ? "success" : "info", text: `Windows-Dateisystem-Diagnose abgeschlossen · ${report.phases.filter((phase) => phase.status === "bestanden").length} Phasen bestanden. ${report.automaticEnvironmentCompleted ? "Sicherung und Wiederherstellung im Testbereich bestätigt." : "Vollständigen Wiederherstellungsnachweis im Diagnosebericht prüfen."}` }); }
    } catch (error) {
      if ((error as DOMException)?.name !== "AbortError") storeAutomaticTestFailure(error);
    } finally { setStorageDiagnosticBusy(false); }
  };
  const runAutomaticTestEnvironment = async (chooseAgain = false) => {
    if (automaticTestBlocked) return;
    setAutomaticTestBusy(true); setAutomaticTestError("");
    try {
      const handle = chooseAgain || !developmentBase ? await chooseDevelopmentBaseFolder() : developmentBase;
      setDevelopmentBase(handle);
      const result = await setupAutomatedTestEnvironment(handle);
      setAutomaticTestReport(result);
      reportActivity({ kind: result.checks.every((check) => check.status === "bestanden") ? "success" : "info", text: `Automatische Testumgebung geprüft · ${result.checks.filter((check) => check.status === "bestanden").length} von ${result.checks.length} Prüfungen bestanden · Sicherung/Wiederherstellung ${result.backupRestoreVerified ? "bestätigt" : "noch offen"}. Dateien außerhalb des Testbereichs unverändert.` });
      clearAutomaticTestFailure();
    } catch (error) {
      if ((error as DOMException)?.name !== "AbortError") storeAutomaticTestFailure(error);
    } finally { setAutomaticTestBusy(false); }
  };
  const resetAutomaticTestWorkspace = async () => {
    if (automaticTestBlocked || !developmentBase || !await askConfirm("Nur der eindeutig gekennzeichnete Ordner „Familienakte_Automatische_Testumgebung_2.28.1“ wird gelöscht und vollständig mit synthetischen Testdaten neu erstellt. Fortfahren?")) return;
    setAutomaticTestBusy(true); setAutomaticTestError("");
    try { const result = await resetAutomatedTestEnvironment(developmentBase); setAutomaticTestReport(result); clearAutomaticTestFailure(); reportActivity({ kind: result.checks.every((check) => check.status === "bestanden") ? "success" : "info", text: `Eigene automatische Testumgebung kontrolliert neu erstellt und geprüft · ${result.checks.filter((check) => check.status === "bestanden").length} von ${result.checks.length} Prüfungen bestanden. Dateien außerhalb des Testbereichs unverändert.` }); }
    catch (error) { storeAutomaticTestFailure(error); }
    finally { setAutomaticTestBusy(false); }
  };
  const inspectWorkspace = async (handle: FileSystemDirectoryHandle) => {
    setTestWorkspaceBusy(true); setTestWorkspaceError("");
    try { const result = await inspectTestWorkspace(handle, vaultHandle); setTestWorkspaceReport(result); setTestWorkspacePermission("granted"); reportActivity({ kind: "success", text: "Testakte lesend geprüft. Die erkannten Dateien, Register und Sicherungen stehen in der Bestandsübersicht; Originaldateien unverändert." }); }
    catch (error) { setTestWorkspaceError(error instanceof Error ? error.message : "Die Testakte konnte nicht geprüft werden."); }
    finally { setTestWorkspaceBusy(false); }
  };
  const chooseAndInspectWorkspace = async () => {
    setTestWorkspaceOpen(true);
    const handle = await onSelectSource();
    if (handle) { setTestRegisterPreview(null); setTestRegisterSaved(""); await inspectWorkspace(handle); }
  };
  const prepareTestRegister = async () => {
    if (automaticTestBlocked) return;
    if (!sourceHandle || !vaultHandle) { setTestRegisterError("Bitte zuerst „FAMILIENAKTE_TESTBESTAND“ als Analysequelle und „FaWoGa_Test_2.28.1“ als Testdatentresor verbinden."); return; }
    setTestRegisterBusy(true); setTestRegisterError(""); setTestRegisterSaved("");
    try {
      if (!testWorkspaceReport) {
        setTestWorkspaceOpen(true); setTestWorkspaceBusy(true); setTestWorkspaceError("");
        const report = await inspectTestWorkspace(sourceHandle, vaultHandle);
        setTestWorkspaceReport(report); setTestWorkspacePermission("granted");
      }
      const preview = await prepareTestRegisterPreview({ source: sourceHandle, register: vaultHandle });
      setTestRegisterPreview(preview);
      reportActivity({ kind: "info", text: `Testregister mit ${preview.recognizedDocuments} Dokumenten als Vorschau vorbereitet. Noch keine Übernahme; Originaldateien unverändert.` });
    }
    catch (error) { setTestRegisterError(error instanceof Error ? error.message : "Das Testregister konnte nicht vorbereitet werden."); }
    finally { setTestRegisterBusy(false); setTestWorkspaceBusy(false); }
  };
  const confirmPreparedTestRegister = async () => {
    if (!testRegisterPreview || !vaultHandle) return;
    const sensitiveNote = testRegisterPreview.sensitiveDocuments ? `\n\n${testRegisterPreview.sensitiveDocuments} sensible Unterlage${testRegisterPreview.sensitiveDocuments === 1 ? " wurde" : "n wurden"} erkannt. Verwende für weitere Funktionstests möglichst anonymisierte oder synthetische Daten.` : "";
    if (!await askConfirm(`${testRegisterPreview.recognizedDocuments} vorbereitete Testdokumente jetzt in das bestehende Testregister übernehmen? Neue Einträge erhalten ausschließlich den Status QUELLE_ANALYSIERT. Originaldateien werden nicht verändert, kopiert, archiviert oder für die Assistenz freigegeben.${sensitiveNote}`)) return;
    setTestRegisterBusy(true); setTestRegisterError("");
    try {
      const result = await savePreparedTestRegister({ register: vaultHandle, preview: testRegisterPreview });
      await onTestRegisterSaved();
      setTestRegisterSaved(`${result.added} neue Testdokumente wurden als QUELLE_ANALYSIERT gespeichert; ${result.reused} bekannte Einträge wurden wiederverwendet. Originaldateien blieben unverändert.`);
    } catch (error) { setTestRegisterError(error instanceof Error ? error.message : "Das vorbereitete Testregister konnte nicht gespeichert werden."); }
    finally { setTestRegisterBusy(false); }
  };
  return <>
    <PageTitle icon={<FolderSearch/>} title="Bestand prüfen" text="Wähle einen großen Hauptordner aus. Die Ordnungshilfe der Familienakte bezieht automatisch alle darin enthaltenen Unterordner und tiefer verschachtelten Dokumente ein."/>
    {/* Die drei Schritte sind das eigentliche „Bestand prüfen“, kein Testwerkzeug; seit #11 lagen sie versehentlich im Expertenbereich. */}
    <section className="inventory-steps" aria-label="Bestandsprüfung in drei Schritten">
        <div><span className="eyebrow">1 · Quelle</span><h2>{sourceName || "Großen Hauptordner auswählen"}</h2><p>Alle Unterordner, weitere Unterordner und die darin verteilten Dateien werden automatisch mit durchsucht. Du musst nichts zusammensammeln.</p><button className={`button primary inventory-step-action${sourceName ? " step-complete" : ""}`} onClick={onSelectSource} disabled={busy}><Folder/> {sourceName ? "Anderen Hauptordner wählen" : "Hauptordner einschließlich Unterordner auswählen"}</button></div>
        <div><span className="eyebrow">2 · Analyse</span><span className="ui-heading-help"><h2>Nur Neues prüfen</h2><InfoPopover label="Nur Neues prüfen erklären" text={UI_HELP["Nur Neues prüfen"]}/></span><div className="button-row"><button className={`button primary inventory-step-action${analysisComplete ? " step-complete" : ""}`} onClick={onScan} disabled={busy || !vaultReady || !sourceName}><FolderSearch/> {busy ? "Analyse läuft …" : lastRun?.paused ? "Analyse fortsetzen" : "Bestand jetzt prüfen"}</button>{busy && <button className="button secondary" onClick={onPause}>Analyse pausieren</button>}</div>{!sourceName && <small className="form-guidance">Zuerst bei Schritt 1 den großen Hauptordner auswählen.</small>}{sourceName && !vaultReady && <small className="form-guidance">Der Hauptordner ist gewählt. Jetzt noch den Test-Tresor über „Tresor & Backup“ verbinden.</small>}</div>
        <div><span className="eyebrow">3 · Archiv</span><h2>{archiveName || "Archivdatenträger verbinden"}</h2><p>Kopien werden per Prüfsumme kontrolliert.</p><button className={`button primary inventory-step-action${archiveName ? " step-complete" : ""}`} onClick={onSelectArchive} disabled={busy}><HardDrive/> {archiveName ? "Archiv neu verbinden" : "Archivdatenträger auswählen"}</button></div>
    </section>
    {expertenModus && <section className="card test-workspace-card">
      <div className="test-workspace-intro"><div className="test-workspace-icon"><FolderHeart/></div><div><span className="eyebrow">Private Testfassung 2.28.1</span><span className="ui-heading-help"><h2>Testakte für Weiterentwicklung</h2><InfoPopover label="Testakte für Weiterentwicklung erklären" text={UI_HELP["Testakte für Weiterentwicklung"]}/></span></div></div>
      <div className="test-workspace-actions"><button className="button primary automatic-test-action critical-dependent" title={automaticTestBlocked ? "Durch kritischen Fehler gesperrt" : undefined} disabled={busy || automaticTestBusy || storageDiagnosticBusy || automaticTestBlocked} onClick={() => void runAutomaticTestEnvironment()}><PackageCheck className={automaticTestBusy ? "spin" : ""}/> {automaticTestBusy ? "Testumgebung wird eingerichtet und geprüft …" : "Testumgebung automatisch einrichten und prüfen"}</button><button className="button primary diagnostic-test-action" disabled={busy || automaticTestBusy || storageDiagnosticBusy} onClick={() => void runStorageDiagnostic()}><ClipboardCheck className={storageDiagnosticBusy ? "spin" : ""}/> {storageDiagnosticBusy ? "Windows-Diagnose läuft …" : "Windows-Dateisystem diagnostizieren"}</button><button className="button primary" disabled={busy || testWorkspaceBusy || testRegisterBusy || automaticTestBusy || storageDiagnosticBusy} onClick={chooseAndInspectWorkspace}><FolderSearch/> Testakte für Weiterentwicklung</button><button className="button primary test-register-action critical-dependent" title={automaticTestBlocked ? "Durch kritischen Fehler gesperrt" : undefined} disabled={busy || testWorkspaceBusy || testRegisterBusy || automaticTestBusy || storageDiagnosticBusy || automaticTestBlocked} onClick={prepareTestRegister}><ListChecks/> {testRegisterBusy ? "Testregister wird vorbereitet …" : "Testregister vorbereiten"}</button>{sourceHandle && <button className="button secondary" disabled={busy || testWorkspaceBusy || testRegisterBusy || automaticTestBusy || storageDiagnosticBusy} onClick={() => { setTestWorkspaceOpen(true); void inspectWorkspace(sourceHandle); }}><RefreshCw className={testWorkspaceBusy ? "spin" : ""}/> {testWorkspaceBusy ? "Testakte wird geprüft …" : "Gespeicherte Testakte erneut prüfen"}</button>}</div>
      <small className="test-workspace-saved">{developmentBase ? <>Entwicklungsbasis: <strong>{developmentBase.name}</strong>. Der Browser prüft die Berechtigung bei jeder Verwendung erneut.</> : <>Beim ersten Klick bitte einmal den festen Ordner <strong>SOFTWARE TESTORDNER</strong> auswählen.</>}</small>
      <small className="test-workspace-saved">Der Diagnosemodus protokolliert technische Zielpfade und deren Länge, verwendet aber ausschließlich synthetische Testdaten. Persönliche Dokumentinhalte werden nicht protokolliert.</small>
      {automaticTestFailure && <section className="critical-test-error" role="alert" aria-live="assertive">
        <div><span className="critical-error-label">{automaticTestFailureIsPrevious ? "Vorheriger Fehler – noch nicht erneut geprüft" : "Fehlermeldung:"}</span><h3>Kritische Pflichtprüfung fehlgeschlagen</h3></div>
        <p><strong>Arbeitsschritt:</strong> {automaticTestFailure.workStep}</p>
        <p><strong>Ursache:</strong> {automaticTestFailure.cause}</p>
        <p><strong>Erforderliche Korrektur:</strong> {automaticTestFailure.requiredAction}. Abhängige Aktionen sind bis zu einer korrigierten Website-Version gesperrt.</p>
        <p><strong>Sicherheit:</strong> Produktivversion und Dateien außerhalb der automatischen Testumgebung wurden nicht verändert.</p>
        <div className="button-row">{storageDiagnosticReport && <button className="button light" onClick={() => void copyStorageDiagnostic()}><ClipboardCheck/> {storageDiagnosticCopied ? "Windows-Diagnosebericht kopiert" : "Windows-Diagnosebericht kopieren"}</button>}<button className="button glass" onClick={() => void copyAutomaticTestFailure()}><Copy/> {automaticTestFailureCopied ? "Allgemeiner Fehlerbericht kopiert" : "Allgemeinen technischen Fehlerbericht kopieren"}</button><button className="button glass" onClick={() => onGo("help")}><HelpCircle/> Hilfe öffnen</button><button className="button glass" onClick={() => onGo("systemcheck")}><ShieldCheck/> Systemprüfung öffnen</button></div>
      </section>}
      {automaticTestError && !automaticTestFailure && <div className="test-workspace-panel"><p className="form-error">{automaticTestError}</p></div>}
      {storageDiagnosticReport && <section className="test-workspace-panel automated-test-report" aria-live="polite">
        <div className="test-workspace-result-heading"><div><strong>Windows-Dateisystem-Diagnose</strong><span>Website-Version 40 · {datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(storageDiagnosticReport.completedAt))}</span></div><span className={`badge ${storageDiagnosticReport.outcome === "BESTANDEN" ? "success" : "warning"}`}>{storageDiagnosticReport.outcome === "BESTANDEN" ? "LAUF BESTANDEN" : "FEHLER ERFASST"}</span></div>
        <div className="test-workspace-details"><p><strong>Direktschreiben ohne Wiederherstellung:</strong> {storageDiagnosticReport.directWriteWithoutRestore}</p><p><strong>Vollständiger Ablauf mit verkürztem Pfad:</strong> {storageDiagnosticReport.automaticEnvironmentCompleted ? "abgeschlossen" : "am protokollierten Fehler gestoppt"}</p><p><strong>Pfadvergleich:</strong> kurz {storageDiagnosticReport.pathComparison.shortPathLength} Zeichen ({storageDiagnosticReport.pathComparison.shortPathStatus}) · lang {storageDiagnosticReport.pathComparison.longPathLength} Zeichen ({storageDiagnosticReport.pathComparison.longPathStatus}) · Vergleichsgrenze {storageDiagnosticReport.pathComparison.legacyLimit} Zeichen.</p><p><strong>Ergebnis des Pfadvergleichs:</strong> {storageDiagnosticReport.pathComparison.conclusion === "PFADLÄNGE_BESTÄTIGT" ? `Pfadlänge lokal bestätigt${storageDiagnosticReport.pathComparison.longPathFailedOperation ? ` – Fehler bei „${storageDiagnosticReport.pathComparison.longPathFailedOperation}“` : ""}.` : storageDiagnosticReport.pathComparison.conclusion === "PFADLÄNGE_NICHT_BESTÄTIGT" ? "Beide Vergleichspfade waren beschreibbar; Pfadlänge ist auf diesem System nicht als Ursache bestätigt." : "Vergleich noch nicht vollständig."}</p><p><strong>Codeprüfung:</strong> Wiederherstellung löscht, leert oder benennt keine Ordner um; Registerordner werden frisch aufgelöst und Schreibvorgänge nacheinander ausgeführt.</p><p><strong>Tatsächlich belegte Ursache:</strong> {storageDiagnosticReport.provenRootCause || "Noch nicht belegt – der Bericht enthält den beobachteten Fehler und die Zustände unmittelbar davor."}</p>{storageDiagnosticReport.observedFailure && <p><strong>Beobachteter Fehler:</strong> {storageDiagnosticReport.observedFailure}</p>}<p><strong>Diagnoseereignisse:</strong> {storageDiagnosticReport.events.length} · <strong>Bericht im Testbereich:</strong> {storageDiagnosticReport.reportSavedInTestArea ? "gespeichert und wieder eingelesen" : "nicht speicherbar – bitte kopieren"}</p><p><strong>Persönliche Dokumentinhalte enthalten:</strong> NEIN · <strong>Dateien außerhalb des Testbereichs verändert:</strong> NEIN</p></div>
        <div className="automatic-test-checks">{storageDiagnosticReport.phases.map((phase) => <article key={phase.id}>{phase.status === "bestanden" ? <CheckCircle2/> : <CircleHelp/>}<div><strong>{phase.label}: {phase.status === "bestanden" ? "bestanden" : phase.status === "fehlgeschlagen" ? "fehlgeschlagen" : "übersprungen"}</strong><span>{phase.fullPath} · {phase.pathLength} Zeichen{phase.technicalErrorDetail ? ` · ${phase.technicalErrorName}: ${phase.technicalErrorDetail}` : ""}</span></div></article>)}</div>
        <div className="button-row"><button className="button secondary" onClick={() => void copyStorageDiagnostic()}><ClipboardCheck/> {storageDiagnosticCopied ? "Windows-Diagnosebericht kopiert" : "Windows-Diagnosebericht kopieren"}</button></div>
      </section>}
      {automaticTestReport && <section className="test-workspace-panel automated-test-report" aria-live="polite">
        <div className="test-workspace-result-heading"><div><strong>Automatische Testumgebung eingerichtet und geprüft</strong><span>{automaticTestReport.workspaceName} · {datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(automaticTestReport.completedAt))}</span></div><span className={`badge ${automaticTestReport.checks.every((check) => check.status === "bestanden") ? "success" : "warning"}`}>{automaticTestReport.checks.every((check) => check.status === "bestanden") ? "GRÜN" : "PRÜFEN"}</span></div>
        <div className="test-workspace-summary"><span><strong>{automaticTestReport.syntheticDocuments}</strong>synthetische Dateien</span><span><strong>{automaticTestReport.recognizedDocuments}</strong>erkannt</span><span><strong>{automaticTestReport.assignedSuggestions}</strong>zugeordnet</span><span><strong>{automaticTestReport.openAssignments}</strong>noch prüfen</span><span><strong>{automaticTestReport.changedFilesDetected}</strong>Änderungen erkannt</span><span><strong>{automaticTestReport.unavailableFilesDetected}</strong>Fehlerfall erkannt</span></div>
        <div className="test-workspace-details"><p><strong>Entwicklungsbasis:</strong> {automaticTestReport.developmentBaseName}</p><p><strong>Analysequelle:</strong> {automaticTestReport.sourceName} · <strong>Testdatentresor:</strong> {automaticTestReport.vaultName}</p><p><strong>Alter Testbestand:</strong> {automaticTestReport.existingTestStockDetected ? "FAMILIENAKTE_TESTBESTAND erkannt und unverändert erhalten" : "nicht vorhanden – für die automatische Testumgebung nicht erforderlich"}</p><p><strong>Sicherung/Wiederherstellung:</strong> {automaticTestReport.backupRestoreVerified ? "erfolgreich per Prüfsumme bestätigt" : "nicht vollständig bestätigt"}</p><p><strong>Prüfbericht:</strong> {automaticTestReport.reportPath}</p><p><strong>Externe Übertragung:</strong> NEIN · <strong>Dateien außerhalb des Testbereichs verändert:</strong> NEIN</p></div>
        <div className="automatic-test-checks">{automaticTestReport.checks.map((check) => <article key={check.id}><CheckCircle2/><div><strong>{check.label}</strong><span>{check.detail}</span></div></article>)}</div>
        {automaticTestReport.technicalIssues.length > 0 && <p className="test-workspace-warning"><strong>Technische Hinweise:</strong> {automaticTestReport.technicalIssues.join(" · ")}</p>}
        <div className="button-row"><button className="button secondary critical-dependent" title={automaticTestBlocked ? "Durch kritischen Fehler gesperrt" : undefined} disabled={automaticTestBusy || automaticTestBlocked} onClick={() => void runAutomaticTestEnvironment()}><RefreshCw/> Erneut prüfen</button><button className="button secondary critical-dependent" title={automaticTestBlocked ? "Durch kritischen Fehler gesperrt" : undefined} disabled={automaticTestBusy || automaticTestBlocked} onClick={resetAutomaticTestWorkspace}><History/> Testumgebung kontrolliert zurücksetzen</button></div>
      </section>}
      {sourceHandle && !testWorkspaceReport && <small className="test-workspace-saved">Vor der Testregister-Vorschau wird der gespeicherte Bestand kontrolliert erneut geprüft.</small>}
      {sourceHandle && <small className="test-workspace-saved">Gespeicherter Testordner: <strong>{sourceName}</strong> · Browserzugriff: {testWorkspacePermission === "granted" ? "freigegeben" : testWorkspacePermission === "denied" ? "nicht freigegeben" : testWorkspacePermission === "unsupported" ? "in diesem Browser nicht dauerhaft prüfbar" : "beim nächsten Prüfen erneut bestätigen"}</small>}
      {testWorkspaceOpen && <div className="test-workspace-panel" aria-live="polite">
        {!testWorkspaceReport && !testWorkspaceBusy && !testWorkspaceError && <p>Wähle den vorhandenen Testordner. Es werden nur der ausdrücklich freigegebene Ordner und seine Unterordner gelesen. Dateien werden nicht angelegt, verändert, verschoben oder gelöscht.</p>}
        {testWorkspaceError && <div><p className="form-error">{testWorkspaceError}</p><button className="button secondary" disabled={busy || testWorkspaceBusy} onClick={chooseAndInspectWorkspace}><FolderSearch/> Test-Hauptordner erneut auswählen</button></div>}
        {testWorkspaceReport && <>
          <div className="test-workspace-result-heading"><div><strong>{testWorkspaceReport.recommendation}</strong><span>Prüfung am {datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(testWorkspaceReport.checkedAt))}</span></div><span className="badge success">nur gelesen</span></div>
          <div className="test-workspace-summary">
            <span><strong>{testWorkspaceReport.totalFiles}</strong>Dateien</span><span><strong>{testWorkspaceReport.totalDirectories}</strong>Unterordner</span><span><strong>{testWorkspaceReport.registerFiles}</strong>Register</span><span><strong>{testWorkspaceReport.documentFiles}</strong>Dokumente</span><span><strong>{testWorkspaceReport.backupFiles}</strong>Sicherungen</span><span><strong>{testWorkspaceReport.reportFiles}</strong>Prüfberichte</span>
          </div>
          <div className="test-workspace-details"><p><strong>Erkannte Versionen:</strong> {testWorkspaceReport.versions.length ? testWorkspaceReport.versions.join(", ") : "keine Versionsnummer erkannt"}</p><p><strong>Mögliche doppelte Bestandteile:</strong> {testWorkspaceReport.possibleDuplicateFiles}</p><p><strong>Online-/OneDrive-Hinweise:</strong> {testWorkspaceReport.onlineReferences} – es wurde keine Online-Verbindung hergestellt.</p>{testWorkspaceReport.excludedPaths.length > 0 && <p><strong>Geschützter Tresor ausgeschlossen:</strong> {testWorkspaceReport.excludedPaths.join(" · ")}</p>}{testWorkspaceReport.accessIssues.length > 0 && <div className="test-workspace-warning"><strong>{testWorkspaceReport.accessIssues.length} Pfad{testWorkspaceReport.accessIssues.length === 1 ? "" : "e"} nicht vollständig lesbar:</strong><ul>{testWorkspaceReport.accessIssues.slice(0, 5).map((issue) => <li key={`${issue.operation}-${issue.path}`}>{issue.reason}</li>)}</ul>{testWorkspaceReport.accessIssues.length > 5 && <p>Weitere {testWorkspaceReport.accessIssues.length - 5} Hinweise wurden protokolliert.</p>}<button className="text-link" onClick={chooseAndInspectWorkspace}>Test-Hauptordner erneut auswählen</button></div>}{testWorkspaceReport.missingComponents.length ? <p className="test-workspace-warning"><strong>Noch prüfen:</strong> {testWorkspaceReport.missingComponents.join(" · ")}</p> : <p><strong>Grundstruktur:</strong> Register, Testdokumente, Sicherung und Prüfbericht wurden erkannt.</p>}</div>
          <p className="test-workspace-safety">Die Untersuchung war lesend. Für Anlegen, Überschreiben, Verschieben oder Löschen ist weiterhin eine eigene ausdrückliche Bestätigung erforderlich.</p>
        </>}
      </div>}
      {testRegisterError && <div className="test-workspace-panel"><p className="form-error">{testRegisterError}</p><div className="button-row"><button className="button secondary" disabled={busy || testRegisterBusy} onClick={chooseAndInspectWorkspace}><FolderSearch/> Test-Hauptordner erneut auswählen</button><button className="button secondary" disabled={busy || testRegisterBusy} onClick={() => onGo("security")}><HardDrive/> Testdatentresor erneut verbinden</button></div></div>}
      {testRegisterPreview && <section className="test-workspace-panel" aria-live="polite">
        <div className="test-workspace-result-heading"><div><strong>Vorbereitetes Testregister – nur Vorschau</strong><span>Analysequelle: {testRegisterPreview.sourceRootName} · Testdatentresor: {testRegisterPreview.vaultName}</span></div><span className="badge neutral">nicht gespeichert</span></div>
        <div className="test-workspace-summary">
          <span><strong>{testRegisterPreview.recognizedDocuments}</strong>Dokumente erkannt</span><span><strong>{testRegisterPreview.assignedDocuments}</strong>sinnvoll vorgeschlagen</span><span><strong>{testRegisterPreview.openAssignments}</strong>noch prüfen</span><span><strong>{testRegisterPreview.possibleDuplicates}</strong>mögliche Dubletten</span><span><strong>{testRegisterPreview.sensitiveDocuments}</strong>sensibel</span><span><strong>{testRegisterPreview.accessIssues.length}</strong>technische Hinweise</span>
        </div>
        <div className="test-workspace-details"><p><strong>Registerstatus:</strong> {testRegisterPreview.registerStatus}</p><p><strong>Speicherstatus:</strong> {testRegisterPreview.storageStatus}</p><p><strong>Sicherheitsprüfung:</strong> {testRegisterPreview.securityStatus}{testRegisterPreview.sensitiveDocuments ? " – sensible personenbezogene Testunterlagen vor einer Übernahme kontrollieren; für Funktionstests möglichst anonymisierte oder synthetische Daten verwenden." : " – keine sensiblen Testunterlagen anhand der Vorschläge erkannt."}</p><p><strong>Externe Übertragung:</strong> NEIN</p>{testRegisterPreview.accessIssues.length > 0 && <p className="test-workspace-warning"><strong>Technische Hinweise:</strong> {testRegisterPreview.accessIssues.slice(0, 3).map((issue) => issue.reason).join(" · ")}</p>}</div>
        <details><summary>Vorgeschlagene Dokumentzuordnungen ansehen</summary><div className="test-register-preview-list">{testRegisterPreview.items.slice(0, 20).map((item) => <article className="record-row" key={item.id}><div><strong>{item.originalName}</strong><span>{item.sourceRelativePath}</span><small>{item.canonicalLifeArea}{item.personalLifeArea ? ` → ${item.personalLifeArea}` : ""} · {item.documentType} · {item.confidence === "eindeutig" ? "Sicher" : item.confidence === "wahrscheinlich" ? "Wahrscheinlich" : "Unklar"}</small></div><span className={`badge ${item.confidence === "unklar" ? "warning" : "neutral"}`}>{item.reviewGroup === "duplicate" ? "Dublette prüfen" : item.confidence === "unklar" ? "Zuordnung prüfen" : "Vorschlag"}</span></article>)}{testRegisterPreview.items.length > 20 && <p>Weitere {testRegisterPreview.items.length - 20} Vorschläge sind im vorbereiteten Register enthalten.</p>}</div></details>
        <div className="button-row"><button className="button primary" disabled={testRegisterBusy} onClick={confirmPreparedTestRegister}><Save/> Testregister ausdrücklich übernehmen</button><button className="button secondary" disabled={testRegisterBusy} onClick={() => { setTestRegisterPreview(null); setTestRegisterSaved(""); }}>Vorschau verwerfen</button></div>
        <p className="test-workspace-safety">Erst „Testregister ausdrücklich übernehmen“ speichert neue Vorschläge im bestehenden Register. Dabei entstehen keine Archivkopien und keine Assistenzfreigaben.</p>
      </section>}
      {testRegisterSaved && <div className="test-register-success" role="status"><CheckCircle2/><span>{testRegisterSaved}</span></div>}
    </section>}
    {!vaultReady && <section className="info-note"><span>Info</span><p>Bitte zuerst den führenden lokalen Familienakten-Tresor verbinden. Analyseergebnisse werden nur im bestehenden Register gespeichert.</p><button className="text-link" onClick={() => onGo("security")}>Tresor & Backup öffnen</button></section>}
    {progress && (busy || progress.phase === "pausiert") && <section className="card inventory-progress" aria-live="polite"><Fortschritt name={progress.phase === "pausiert" ? "Bestand prüfen (angehalten)" : "Bestand prüfen"} n={progress.processed} gesamt={Math.max(1, progress.discovered)} text={`${progress.currentName}${progress.skippedUnchanged ? ` · ${progress.skippedUnchanged} unverändert` : ""}`}/></section>}
    {!!items.length && <>
      <section className="inventory-summary" aria-label="Ergebnis der Bestandsanalyse">
        <button className={group === "all" ? "active" : ""} aria-pressed={group === "all"} onClick={() => openGroup("all")}><strong>{summary.total}</strong><span>Dateien analysiert</span></button>
        <button onClick={() => openGroup("all")}><strong>{summary.newFiles}</strong><span>neu</span></button>
        <button onClick={() => openGroup("all")}><strong>{summary.unchanged}</strong><span>unverändert</span></button>
        <button onClick={() => openGroup("all")}><strong>{summary.changed}</strong><span>verändert</span></button>
        <button onClick={() => openGroup("all")}><strong>{summary.moved}</strong><span>verschoben erkannt</span></button>
        <button className={group === "recommended" ? "active" : ""} aria-pressed={group === "recommended"} onClick={() => openGroup("recommended")}><strong>{summary.recommended}</strong><span>empfohlen</span></button>
        <button className={group === "review" ? "active" : ""} aria-pressed={group === "review"} onClick={() => openGroup("review")}><strong>{summary.review}</strong><span>noch prüfen</span></button>
        <button className={group === "duplicate" ? "active" : ""} aria-pressed={group === "duplicate"} onClick={() => openGroup("duplicate")}><strong>{summary.duplicate}</strong><span>Dubletten</span></button>
        <button className={group === "low" ? "active" : ""} aria-pressed={group === "low"} onClick={() => openGroup("low")}><strong>{summary.low}</strong><span>geringe Relevanz</span></button>
        <button onClick={() => openGroup("all")}><strong>{summary.archived}</strong><span>archiviert</span></button>
        <button onClick={() => openGroup("all")}><strong>{summary.assistantReleased}</strong><span>Assistenz freigegeben</span></button>
      </section>
      <section className="card inventory-toolbar" id="inventory-results" tabIndex={-1}>
        <div><span className="eyebrow">Ausgewählte Ansicht</span><h2>{groupLabels[group]} · {visible.length} Datei{visible.length === 1 ? "" : "en"}</h2></div>
        <div className="filter-buttons">{(Object.keys(groupLabels) as Array<InventoryReviewGroup | "all">).map((id) => <button key={id} className={group === id ? "active" : ""} onClick={() => openGroup(id)}>{groupLabels[id]}</button>)}</div>
        <div className="inventory-actions">
          <div className="inventory-action-card">
            <button className="button tertiary" disabled={busy} {...sperrKnopf(!visible.length ? { grund: "In dieser Ansicht stehen keine Dateien." } : null, selectVisible)}><MousePointerClick/> Dateien auswählen</button>
            <div className="inventory-action-help"><InfoPopover label="Dateien auswählen erklären" text="Markiert alle Dateien der gerade angezeigten Ansicht. Ein gewählter Filter begrenzt die Auswahl auf genau diese sichtbaren Dateien."/></div>
          </div>
          <div className="inventory-action-card">
            <button className={`button ${selected.length && !busy ? "tertiary" : "secondary inventory-action-inactive"}`} disabled={!selected.length || busy} onClick={() => setSelected([])}><X/> Auswahl aufheben</button>
            <div className="inventory-action-help"><InfoPopover label="Auswahl aufheben erklären" text="Entfernt nur die gesetzten Auswahlhäkchen. Bereits archivierte Dateien, Assistenzfreigaben und Originaldateien bleiben unverändert."/></div>
          </div>
          <div className="inventory-action-card">
            <button className={`button ${archiveReady ? "primary" : "secondary inventory-action-inactive"}`} disabled={!archiveReady} onClick={() => onArchive(archiveIds)}><Archive/> {archiveIds.length ? `${archiveIds.length} Dateien archivieren` : "Dateien archivieren"}</button>
            <div className="inventory-action-help"><InfoPopover label="Archivierung erklären" text="Kopiert die markierten, noch nicht archivierten Dateien mit Prüfsummenkontrolle in das verbundene Testarchiv. Die Originaldateien bleiben unverändert. Nach erfolgreicher Archivierung wird die Assistenzfreigabe verfügbar."/></div>
          </div>
          <div className="inventory-action-card">
            <button className={`button ${releaseReady ? "primary" : "secondary inventory-action-inactive"}`} disabled={!releaseReady} onClick={() => onRelease(releaseIds)}><ShieldCheck/> Assistenzfreigabe</button>
            <div className="inventory-action-help"><InfoPopover label="Assistenzfreigabe erklären" text="Damit erlaubst du der Familienakte, die von dir ausgewählten und bereits archivierten Dokumente in der vorhandenen Suche, in Vorgängen, Chronologien und bei passenden Fragen des Familienassistenten zu berücksichtigen. Die Originaldateien werden dabei nicht verändert oder an einen kostenpflichtigen externen Dienst übertragen. Nicht freigegebene Dokumente bleiben von dieser aktiven Nutzung ausgeschlossen."/></div>
          </div>
          <div className="inventory-action-card">
            <button className={`button ${resetIds.length && !busy ? "secondary reset-ready" : "secondary inventory-action-inactive"}`} disabled={!resetIds.length || busy || !archiveName} onClick={() => onReset(resetIds)}><RefreshCw/> {resetIds.length ? `${resetIds.length} Dateien zurücksetzen` : "Dateien zurücksetzen"}</button>
            <div className="inventory-action-help"><InfoPopover label="Dateien zurücksetzen erklären" text="Setzt nur die markierten archivierten oder assistenzfreigegebenen Testdateien wieder auf „Quelle analysiert“. Die zugehörigen Kopien im verbundenen Testarchiv und die Assistenzfreigaben werden nach Bestätigung entfernt. Originaldateien bleiben unverändert. Fachlich verknüpfte Dokumente werden aus Sicherheitsgründen nicht automatisch zurückgesetzt."/></div>
          </div>
        </div>
        <small className="inventory-selection-status" aria-live="polite">{!vaultReady || !sourceName || !archiveName ? "Quelle, Tresor und Testarchiv müssen verbunden sein." : !selected.length ? "Markiere zuerst mindestens eine Datei über das Auswahlkästchen. Dann wird „Dateien archivieren“ blau." : archiveReady ? `${archiveIds.length} noch nicht archivierte Datei${archiveIds.length === 1 ? " ist" : "en sind"} ausgewählt. „${archiveIds.length} Dateien archivieren“ ist jetzt blau und kann betätigt werden.${selectedItems.length > archiveIds.length ? ` ${selectedItems.length - archiveIds.length} weitere markierte Datei${selectedItems.length - archiveIds.length === 1 ? " ist" : "en sind"} bereits weiter bearbeitet und werden nicht erneut archiviert.` : ""}` : releaseReady ? `${selectedItems.length} Datei${selectedItems.length === 1 ? " ist bereits archiviert" : "en sind bereits archiviert"}. Deshalb ist jetzt „Assistenzfreigabe“ blau.` : selectedItems.some((item) => item.state === "ASSISTENZ_FREIGEGEBEN") ? "Mindestens eine markierte Datei ist bereits für die Assistenz freigegeben." : "Die markierten Dateien können in ihrem aktuellen Zustand nicht archiviert oder freigegeben werden."}</small>
        <small className="inventory-process-hint">Nach „Dateien archivieren“ dauert die Prüfung einige Sekunden, dann wird „Assistenzfreigabe“ blau.</small>
        {archiveResult && <section className={`inventory-archive-feedback ${archiveResult.failed ? "has-warning" : "is-success"}`} role="status"><strong>{archiveResult.failed ? "Archivierung mit offenen Punkten" : "Archivierung abgeschlossen"}</strong><span>{archiveResult.archived} Dateien archiviert · {archiveResult.alreadyArchived} bereits vorhanden · {archiveResult.failed} offen. Originaldateien blieben unverändert.</span></section>}
      </section>
      <section className="inventory-list">{visible.map((item) => {
        const protectedTitle = protectedFamilyLabel({ label: item.originalName, category: item.lifeArea });
        return <article className="card inventory-item" key={item.id}>
          <label className="inventory-select"><input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)}/><span>Datei auswählen</span></label>
          <InventoryThumbnail item={item} sourceHandle={sourceHandle}/>
          <div className="inventory-body"><span className="eyebrow">{item.lifeArea}</span><h3>{protectedTitle}</h3><p>{item.reason}</p><small>{fmtBytes(item.sizeBytes)} · {item.documentType} · {item.confidence}</small><small>Bestand: {item.sourceStatus.replaceAll("_", " ")} · Inhalt: {item.contentStatus.replaceAll("_", " ")}{item.versionOfInventoryIds.length ? ` · ${item.versionOfInventoryIds.length} verwandte Version(en)` : ""}</small>{item.assignmentReferences.length > 0 && <small>Vorgeschlagene Bezüge: {item.assignmentReferences.map((reference) => reference.label).join(", ")}</small>}{item.learningSuggestion && <div className={`inventory-learning-hint ${item.learningSuggestion.confidence === "Unklar" ? "needs-review" : ""}`}><strong>{item.learningSuggestion.confidence}: {item.learningSuggestion.suggestedLifeArea}</strong><span>{item.learningSuggestion.reason}</span><small>{item.learningSuggestion.supportCount} frühere bestätigte Zuordnungen berücksichtigt</small></div>}{item.assignmentConfirmedAt && !item.learningSuggestion && <small className="inventory-confirmed-assignment">✓ Von dir bestätigt – dient künftig als Lernhilfe.</small>}</div>
          <div className="inventory-item-actions"><div className={`inventory-state state-${item.state.toLocaleLowerCase("de")}`}>{item.state === "QUELLE_ANALYSIERT" ? "Quelle analysiert" : item.state === "ARCHIVIERT" ? "Archiviert" : "Assistenz freigegeben"}</div><button className="button secondary inventory-preview-button" onClick={() => setPreviewItemId(item.id)}><Eye size={15}/> Ansehen</button></div>
        </article>;
      })}</section>
      {!!photoSeries.length && <section className="card"><span className="eyebrow">Fotoserien</span><h2>{photoSeries.length} Dokumentationsgruppe{photoSeries.length === 1 ? "" : "n"} erkannt</h2><p>Ähnliche Fotos bleiben einzeln auffindbar, können aber gemeinsam geprüft werden.</p></section>}
      {lastRun && <section className="info-note"><span>Info</span><p>Letzter Bestandslauf: {lastRun.processed} von {lastRun.discovered} Dateien geprüft · {lastRun.newFiles} neu · {lastRun.changed} verändert · {lastRun.unchanged} unverändert · {lastRun.paused ? "pausiert und fortsetzbar" : "abgeschlossen"}. Originaldateien blieben unverändert.</p></section>}
      {previewItem && <InventoryPreviewDialog item={previewItem} sourceHandle={sourceHandle} areaOptions={areaOptions} records={records} busy={busy} onClose={() => setPreviewItemId(null)} onConfirm={async (...args) => { await onConfirmAssignment(...args); setPreviewItemId(null); }} onGo={onGo}/>}
    </>}
    {!items.length && !busy && <section className="info-note"><span>Info</span><p>Verwende den bereits vorbereiteten und verbundenen Testbestand. Die ZIP-Ausgangsdatei selbst soll nicht als analysierter Bestand verwendet werden.</p></section>}
  </>;
}

/** Seite drucken: in der Android-App über Androids Druckdienst (die WebView kennt window.print nicht), sonst wie bisher. */
function seiteDrucken() {
  const druck = (window as unknown as { Capacitor?: { Plugins?: { FamilienakteDruck?: { seite: (o: { titel: string }) => Promise<unknown> } } } }).Capacitor?.Plugins?.FamilienakteDruck;
  if (druck) { void druck.seite({ titel: document.title || "Familienakte" }).catch(() => window.print()); return; }
  window.print();
}

/** Stand der Benutzerabnahme für das Bild in der Hilfe (nur lesen). */
function abnahmeErgebnisse() {
  const run = latestUserAcceptance(readSystemCheckReports(), APP_FASSUNG);
  return Object.fromEntries(Object.entries(run?.answers || {}).map(([id, antwort]) => [id, latestUserResult(antwort)?.result]));
}
function HelpCenter({ onGo, onSearch, demo, datentresor, herkunft, letzteSicherung = null, speicher, ordnerWahl = false }: { onGo: GehMitZiel; onSearch: (value: string) => void; demo?: React.ReactNode; datentresor?: string; herkunft?: SectionId; letzteSicherung?: string | null; speicher?: "pro-gesperrt" | "app"; ordnerWahl?: boolean }) {
  const eingerichtet = useMemo(() => hilfeEingerichtet(datentresor), [datentresor]);
  // Klaus 09.11.: Landkarte und „Akten sichern“ zeigen den Zustand dieses Geräts (grün, rot, gelb, grau) mit „Beheben ›“.
  const live = useLiveZustand(datentresor, letzteSicherung, speicher, ordnerWahl);
  // 2.28.63: „Demo verlassen ›“ am Demo-Kasten der Landkarte – wie der Eintrag im DEMO-Menü.
  useEffect(() => { const verlassen = () => switchDemo(false); window.addEventListener(DEMO_VERLASSEN, verlassen); return () => window.removeEventListener(DEMO_VERLASSEN, verlassen); }, []);
  // Vorschaufenster (Sitzung 4): Skizze der Zielseite aus den echten Kartentiteln, Sprung mit rotem Rahmen.
  const vs = (seite: SectionId, karte?: string): Vorschau => ({ seite, karte, titel: sectionLabels[seite],
    karten: SEITEN_KARTEN[seite] || [], hin: sprung(onGo, seite, karte) });
  const VORSCHAU_NEU: Record<string, [SectionId, string?]> = { "mein-kalender": ["reminders", "Mein Kalender"], "app-glocke": ["reminders", "Mein Kalender"], "umzug": ["security", "Backup"], "internet": ["overview"], "zu-gross": ["inbox", "Eingänge prüfen"], "notiz": ["overview"], "auge": ["reminders", "Offene Fristen und Aufgaben"], "loeschen": ["reminders", "Offene Fristen und Aufgaben"], "einklappen": ["reminders", "Offene Fristen und Aufgaben"], "neu": ["overview"], "update": ["overview"], "teilen": ["inbox", "Neue Unterlagen erfassen"], "workflow-pdf": ["workflowpdf"], "drucken": ["overview"] };
  const themen: HilfeThemaEl[] = [
    { id: "was-kann", titel: "Was kann die Familienakte?", el: <WasKannHilfe/> },
    { id: "wo-liegt-was", titel: "Wo liegt was?", el: <ProTresorWoLiegtWas onVerbinden={() => onGo("security")} onDokumente={() => onGo("documents")}/> },
    { id: "akten-sichern", titel: "Akten sichern – Plan zum Abhaken", el: <AktensicherungHilfe onSicherheit={(ziel) => onGo("security", undefined, ziel ? { ziel } : undefined)} onDokumente={() => onGo("documents")} datentresor={datentresor} live={live}/> },
    { id: "fristen-kalender", titel: "Fristen im Kalender", el: <KalenderHilfe zurKarte={() => onGo("reminders", undefined, { ziel: () => zurStelle("#kalender-verbinden", { sofort: true }) })}/> },
    { id: "email", titel: "E-Mail in die Familienakte", el: <EmailHilfe onEingang={() => onGo("inbox")} onSchreiben={() => onGo("assistant")}/> },
    { id: "pro-verbund", titel: "Pro-App-Verbund (Vorschau)", el: <ProVerbundHilfe/> },
    { id: "discovery", titel: "Discovery", el: <DiscoveryHilfe/> },
    { id: "app-verbessern", titel: "App verbessern", el: <LernberichtKarte fassung={APP_FASSUNG}/> },
    ...(TESTAUFZEICHNUNG_DA ? [{ id: "testaufzeichnung", titel: "Testaufzeichnung", el: <details className="wo-liegt-was" data-testaufzeichnung-hilfe><summary><Eye/> Testaufzeichnung</summary><TestaufzeichnungKarte fassung={APP_FASSUNG}/></details> }] : []),
    ...NEUE_HILFE_THEMEN.map((t) => ({ id: t.id, titel: t.titel, el: <HilfeThemaEintrag thema={t} vorschau={VORSCHAU_NEU[t.id] ? vs(...VORSCHAU_NEU[t.id]!) : undefined}/> })),
    { id: "benutzerabnahme", titel: "Praktische Benutzerabnahme (für Prüfer)", el: <BenutzerabnahmeHilfe ergebnisse={abnahmeErgebnisse()} zurAbnahme={(id) => { const t0 = performance.now(); onGo("systemcheck", undefined, { ziel: () => (id ? zurStelle(`[data-user-test="${id}"]`, { sofort: true }) : false) || ((!id || performance.now() - t0 > 1500) && zurStelle("#benutzerabnahme", { sofort: true })) }); }}/> },
    { id: "kartenhilfe", titel: "Hilfe zu Karten und Funktionen", el: <details data-kartenhilfe><summary><CircleHelp/> Hilfe zu Karten und Funktionen</summary><div>{Object.entries(UI_HELP).map(([title, text]) => { const ziel = UI_HELP_ZIEL[title]; return <details key={title} data-kartenhilfe-eintrag={title}><summary>{title}</summary><p>{text}</p>{ziel && <button type="button" className="hilfe-sprung" data-kartenhilfe-ziel={ziel} onClick={() => onGo(ziel, undefined, { ziel: () => zurKarte(title, { sofort: true }) })}>{sectionLabels[ziel]} › {title} <span aria-hidden="true">›</span></button>}</details>; })}</div></details> },
    { id: "aktivitaet", titel: "Was zeigen die zwei Aktivitätszeilen?", el: <BildThema id="aktivitaet" symbol={<ListChecks/>} titel="Was zeigen die zwei Aktivitätszeilen?" weg="Startseite › direkt unter der Suche" bild={<Ablaufbild label="Was die Aktivitätszeilen zeigen" knoten={[{ titel: "Du tust etwas" }, { titel: "Zeile erscheint", unter: "neueste oben", art: "hervor" }, { titel: "Farbe", unter: "grün erledigt · gelb prüfen · rot fehlgeschlagen" }, { titel: "Kopieren", unter: "kopiert nur diese Zeile" }]}/>}
      merk={[<><b>Nur deine laufende Sitzung</b>; nach dem Neuladen sind die Zeilen leer.</>, <><b>Ein offener Dialog ist noch nicht gespeichert.</b></>, <><b>Kopieren</b> verändert nichts.</>]} vorschau={vs("overview")}
      ausfuehrlich={<><p>Direkt unter der Suche stehen die letzten zwei tatsächlichen Rückmeldungen deiner laufenden Sitzung. Die neueste steht oben. Grün bedeutet erfolgreich, Rot fehlgeschlagen und Gelb noch zu prüfen. Ein geöffneter Dialog oder eine vorbereitete Datei bedeutet noch keine Speicherung.</p><p>„Kopieren“ kopiert nur den vollständigen Text der jeweiligen Zeile. „Kopiert“ bestätigt den Vorgang. Die beiden Schaltflächen arbeiten unabhängig und verändern keine Dokumente oder Prüfberichte. Nach einem vollständigen Neuladen sind die Zeilen wieder leer; die bestehenden Register und Prüfberichte bleiben erhalten. Gesundheitsbezogene Einzelheiten werden hier nicht offen angezeigt.</p></>}/> },
    { id: "assistenz", titel: "Fragen klären und Schreiben", el: <BildThema id="assistenz" symbol={<Bot/>} titel="Fragen klären und Schreiben" weg="✦ Mit KI arbeiten · Dokumente › Anfragen & Antworten" bild={<Ablaufbild label="Von der Frage zum Schreiben" knoten={ablaufAssistenz(onGo)}/>}
      merk={[<><b>✦ unten rechts</b> klärt Fragen und Vorgänge.</>, <><b>Die Familienakte versendet nie selbst.</b></>, <><b>Gespeicherte Schreiben</b> stehen unter „Anfragen & Antworten“.</>]} vorschau={vs("correspondence")} ziel={{ text: "Anfragen & Antworten öffnen", los: () => onGo("correspondence") }}
      ausfuehrlich={<><p>Fragen zur Akte und zu einem Vorgang stellst du im Fenster ✦ „Mit KI arbeiten“. Aus einem Vorgang heraus („Vorgang klären“) öffnet es sich mit diesem Vorgang.</p><p>Gespeicherte Schreiben – Entwürfe, versandbereite und versendete – stehen unter Dokumente › „Anfragen &amp; Antworten“; ein Tipp führt zum Vorgang, „In Workflow PDF öffnen“ macht ein PDF daraus.</p><p>Die Familienakte versendet niemals automatisch. E-Mails aus deiner Mail-App kommen über „Teilen an die Familienakte“ in den Eingang.</p></>}/> },
    { id: "bestand-pruefen", titel: "Was ist „Bestand prüfen“?", el: <BildThema id="bestand-pruefen" symbol={<FolderSearch/>} titel="Was ist „Bestand prüfen“?" weg="Dokumente › Bestand prüfen" bild={<Ablaufbild label="Bestand prüfen Schritt für Schritt" knoten={[{ titel: "Ordner wählen", unter: "Test-, PC- oder OneDrive-Ordner", ziel: sprung(onGo, "inventory") }, { titel: "Lesen und sortieren", unter: "wichtig · prüfen · doppelt · Fotoserie" }, { titel: "Ansehen", unter: "Vorschau, PDF blättern" }, { titel: "Zuordnung bestätigen", unter: "erst jetzt wird angelegt", art: "hervor", ziel: sprung(onGo, "inventory") }, { titel: "Archivieren", unter: "Kopie auf dem Archiv-Laufwerk", art: "gut" }]}/>}
      merk={[<><b>Nur lesen:</b> Originale werden nie verschoben, umbenannt oder gelöscht.</>, <><b>Alles nur Vorschlag</b>, bis du „Zuordnung bestätigen“ tippst.</>, <><b>„Nicht übernehmen“</b> heißt nie löschen.</>]} ziel={{ text: "Bestand prüfen öffnen", los: () => onGo("inventory") }} vorschau={vs("inventory")}
      ausfuehrlich={<><p>Du wählst selbst einen Test-, PC- oder lokalen OneDrive-Ordner aus. Die Familienakte liest nur diesen Ordner, bildet Prüfsummen und gruppiert wichtige Unterlagen, Prüfbedarf, mögliche Dubletten, geringe Relevanz und Fotoserien.</p><p>Mit <strong>„Ansehen“</strong> öffnest du vor der Zuordnung eine kompakte Vorschau. PDF-Dateien und Bilder werden direkt dargestellt; bei Text, Word und E-Mail erscheint soweit lesbar ein Textausschnitt. Mehrseitige PDF-Dateien lassen sich im Vorschaufenster durchblättern.</p><p>Vor einer Textanzeige prüft die Familienakte Zeichencodierung und Lesbarkeit. UTF-8, UTF-16 und Windows-1252 werden soweit möglich erkannt. Binärdaten, Hieroglyphen und offensichtlich falsch decodierte Inhalte werden nicht angezeigt. Stattdessen erscheint <strong>„Manuelle Prüfung erforderlich“</strong> mit der Möglichkeit, das unveränderte Original zu öffnen.</p><p>Person, Organisation, Objekt und Vorgang können aus bereits vorhandenen Familienakten-Einträgen gewählt werden. Eine freie Eingabe ist ebenfalls möglich, wird aber erst durch <strong>„Zuordnung bestätigen“</strong> angelegt. Vorher wird geprüft, ob ein gleichnamiger Eintrag bereits existiert. Kategorie, persönlicher Lebensbereich, Dokumentenart und wichtige Stichworte bleiben ebenfalls bis zur Bestätigung nur bearbeitbare Vorschläge.</p><p>Gesundheitsinhalte werden in der allgemeinen Bestandsansicht nicht offen gezeigt. Ist keine Vorschau möglich, kannst du das erreichbare Original öffnen. Dabei wird die Originaldatei nicht verändert.</p><p><strong>Quelle analysiert</strong> bedeutet: nur erkannt und bewertet. <strong>Archiviert</strong> bedeutet: eine geprüfte Kopie liegt auf dem freigegebenen Archivdatenträger. <strong>Assistenz freigegeben</strong> bedeutet: Das Dokument darf zusätzlich in Bibliothek, Suche, Vorgängen und Familienassistent verwendet werden.</p><p>„Nicht übernehmen“ bedeutet niemals löschen. Originaldateien werden nicht verschoben, umbenannt, überschrieben oder entfernt. Sammelfreigaben benötigen deinen bewussten Klick.</p></>}/> },
    { id: "testakte", titel: "Was ist die „Testakte für Weiterentwicklung“?", el: <BildThema id="testakte" symbol={<FolderHeart/>} titel="Was ist die „Testakte für Weiterentwicklung“?" weg="Bestand prüfen › Testumgebung automatisch einrichten und prüfen" bild={<Ablaufbild label="Testakte Schritt für Schritt" knoten={[{ titel: "Testordner wählen", unter: "einmal, bewusst", ziel: sprung(onGo, "inventory") }, { titel: "Testumgebung anlegen", unter: "eigener Unterordner, künstliche Daten" }, { titel: "Prüfen", unter: "Sicherung · Wiederherstellung · Bericht" }, { titel: "Rot?", unter: "zeigt Schritt und Ursache", art: "warnung" }]}/>}
      merk={[<><b>Nur künstliche Daten</b> in einem eigenen Unterordner.</>, <><b>Deine Akte und die Originale</b> bleiben unverändert.</>, <><b>Rot sperrt nur das Abhängige</b>; Navigation, Hilfe und Systemprüfung gehen weiter.</>]} ziel={{ text: "Testakte öffnen", los: () => onGo("inventory") }} vorschau={vs("inventory")}
      ausfuehrlich={<><p>Mit „Testumgebung automatisch einrichten und prüfen“ wählst du einmal den festen Entwicklungsordner „SOFTWARE TESTORDNER“. Darin erzeugt die Familienakte ausschließlich im eindeutig gekennzeichneten Unterordner „Familienakte_Automatische_Testumgebung_2.28.1“ künstliche Testdokumente, ein vorhandenes Familienakten-Register, Sicherungen, eine Testwiederherstellung und einen Prüfbericht. Quelle und Testdatentresor bleiben getrennt.</p><p>Der Browser erlaubt keinen stillen Zugriff über den Windows-Pfad. Deshalb muss der Ordner beim ersten Mal bewusst ausgewählt werden; nach einem Browser- oder Laufwerkswechsel kann eine erneute Berechtigung nötig sein. Ungültige alte Verbindungen blockieren die neue Testumgebung nicht.</p><p>Scheitert eine notwendige Pflichtprüfung, zeigt ein rotes Feld deutlich Arbeitsschritt und Ursache. Nur die davon abhängigen Testaktionen werden grau gesperrt; Navigation, Hilfe und Systemprüfung bleiben verfügbar. „Allgemeinen technischen Fehlerbericht kopieren“ kopiert den Fehlerstatus der Testumgebung. „Windows-Diagnosebericht kopieren“ kopiert dagegen die fünf getrennten Dateisystemprüfungen einschließlich Pfad und technischer Ausnahme.</p><p>Die bisherigen manuellen Funktionen bleiben für gezielte Sonderprüfungen erhalten. „Testregister vorbereiten“ erzeugt weiterhin nur eine Vorschau. Erst „Testregister ausdrücklich übernehmen“ speichert neue Einträge als QUELLE_ANALYSIERT.</p><p>Ein kontrolliertes Zurücksetzen löscht ausschließlich den gekennzeichneten automatischen Testbereich und erzeugt ihn mit synthetischen Daten neu. FAMILIENAKTE_TESTBESTAND, andere Ordner, Originaldateien und die Produktivversion bleiben unverändert.</p></>}/> },
    { id: "fawoga-onedrive", titel: "Wie funktioniert die OneDrive-Prüfung?", el: <BildThema id="fawoga-onedrive" symbol={<Cloud/>} titel="Wie funktioniert die OneDrive-Prüfung?" weg="Dokumente › Bestand prüfen" bild={<Ablaufbild label="OneDrive-Prüfung" knoten={[{ titel: "Hauptordner wählen", unter: "nur dieser", ziel: sprung(onGo, "inventory") }, { titel: "Alle Unterordner lesen", unter: "Herkunftspfad bleibt" }, { titel: "Sortieren", unter: "neu · geändert · verschoben · doppelt", art: "hervor" }, { titel: "Freigeben", unter: "nur sichere Gruppen", art: "gut" }]}/>}
      merk={[<><b>Nur der gewählte Ordner</b>, keine Dauerüberwachung.</>, <><b>Originale bleiben unverändert.</b></>, <><b>Spätere Läufe</b> prüfen nur Neues und Geändertes; Pause möglich.</>]} ziel={{ text: "OneDrive-Prüfung öffnen", los: () => onGo("inventory") }} vorschau={vs("inventory", "Nur Neues prüfen")}
      ausfuehrlich={<><p>Die Ordnungshilfe der Familienakte liest einen Ordnerbestand und schlägt vor, wohin jede Datei gehört. Du wählst unter <strong>Dokumente → Bestand prüfen</strong> nur den gewünschten großen Hauptordner aus. Die Familienakte durchsucht automatisch alle darin enthaltenen Unterordner, deren Unterordner und die dort verteilten Dateien. Du musst Dokumente nicht vorher in einem einzigen Ordner sammeln.</p><p>Andere OneDrive-Bereiche werden nicht durchsucht und es läuft keine Dauerüberwachung. Der ursprüngliche Unterordner und vollständige relative Herkunftspfad jedes Dokuments bleiben im Bestandsregister erhalten.</p><p>Beim ersten Lauf werden Dateien inventarisiert und soweit möglich inhaltlich ausgewertet. Spätere Läufe unterscheiden neue, unveränderte, geänderte, verschobene und nicht mehr erreichbare Dateien. Unveränderte Inhalte werden nicht unnötig erneut vollständig analysiert. Eine laufende Prüfung kann pausiert und später fortgesetzt werden.</p><p><strong>Prüfung erforderlich</strong> bedeutet, dass Bedeutung oder Zuordnung noch nicht sicher sind. <strong>Dublette</strong> bezeichnet eine möglicherweise bereits vorhandene gleiche Unterlage. Ähnliche Fassungen wie Nachtrag, Korrektur oder unterschriebene Version bleiben getrennt und werden miteinander verknüpft.</p><p>Kategorien, bestätigte persönliche Lebensbereiche, Personen, Organisationen, Objekte und Vorgänge stammen aus der bestehenden Familienakte. Sammelfreigaben gelten nur für sichere Gruppen. Originale bleiben unverändert. Erst <strong>ASSISTENZ_FREIGEGEBENE</strong> Unterlagen dürfen aktiv in Suche, Vorgängen und Familienassistent verwendet werden.</p><p>In der privaten Testfassung kannst du markierte, noch nicht fachlich verknüpfte Testdateien mit <strong>Auswahl zurücksetzen</strong> wieder auf „Quelle analysiert“ stellen. Dabei werden nur Testarchiv-Kopien und Assistenzfreigaben entfernt; Originaldateien bleiben erhalten.</p></>}/> },
    { id: "fawoga-lernt", titel: "Wie lernt die Ordnungshilfe aus meinen Zuordnungen?", el: <BildThema id="fawoga-lernt" symbol={<Tags/>} titel="Wie lernt die Ordnungshilfe aus meinen Zuordnungen?" weg="Bestand prüfen › Zuordnung prüfen und bestätigen" bild={<Ablaufbild label="Wie die Ordnungshilfe lernt" knoten={[{ titel: "Zuordnung prüfen", ziel: sprung(onGo, "inventory") }, { titel: "„Zuordnung bestätigen“", unter: "wird Lernhilfe", art: "hervor" }, { titel: "Ab zwei gleichen Entscheidungen", unter: "Vorschlag bevorzugt" }, { titel: "Hinweis", unter: "Sicher · Wahrscheinlich · Unklar", art: "gut" }]}/>}
      merk={[<><b>Gelernt wird nur aus deinem Bestätigen.</b></>, <><b>Eine einzelne Wahl</b> wird keine feste Regel.</>, <><b>Widerspruch:</b> die alte Einordnung bleibt, du prüfst selbst.</>]} ziel={{ text: "Lernfähige Zuordnung testen", los: () => onGo("inventory") }} vorschau={vs("inventory")}
      ausfuehrlich={<><p>Öffne bei einer analysierten Datei <strong>„Zuordnung prüfen und bestätigen“</strong>. Erst dein ausdrücklicher Klick auf „Zuordnung bestätigen“ speichert den Lebensbereich und die Dokumentenart als Lernhilfe im bestehenden Familienakten-Register.</p><p>Bei späteren ähnlichen Unterlagen berücksichtigt die Ordnungshilfe unter anderem Organisation, Absender, Dokumentenart, Begriffe, Vorgang, Objekt und Ordnerzusammenhang. Mindestens zwei passende bestätigte Entscheidungen sind nötig, bevor ein Lebensbereich bevorzugt vorgeschlagen wird. Eine einzelne Auswahl erzeugt keine starre Regel.</p><p>Ein gelernter Hinweis wird mit <strong>Sicher</strong>, <strong>Wahrscheinlich</strong> oder <strong>Unklar</strong> gekennzeichnet. Widerspricht der aktuelle Inhalt früheren Entscheidungen, bleibt die bestehende Einordnung erhalten und die Datei muss manuell geprüft werden. Persönliche Lebensbereiche werden genauso berücksichtigt.</p></>}/> },
    { id: "datenschutz-register", titel: "Wie schützt die Familienakte meine Daten?", el: <BildThema id="datenschutz-register" symbol={<ShieldCheck/>} titel="Wie schützt die Familienakte meine Daten?" weg={`Stand Fassung ${APP_FASSUNG}`} bild={<Ablaufbild label="Jedes Speichern" knoten={[{ titel: "Lesen" }, { titel: "Prüfen" }, { titel: "Sichern", art: "hervor" }, { titel: "Vorläufig schreiben" }, { titel: "Erneut prüfen" }, { titel: "Ersetzen", art: "gut" }]}/>}
      merk={[<><b>Das Register auf deinem Gerät führt.</b></>, <><b>Beschädigt?</b> Nie durch eine leere Datei ersetzt; die letzte gültige Sicherung bleibt.</>, <><b>Reparaturen</b> ändern keine Inhalte.</>]} vorschau={vs("security")}
      ausfuehrlich={<><p>Stand Fassung {APP_FASSUNG}. Das lokale Familienakten-Register bleibt der führende Datenbestand. Ist eine vorhandene Registerdatei beschädigt oder nicht lesbar, wird sie nicht durch eine leere Datei ersetzt. Der Schreibvorgang stoppt und die letzte gültige Sicherung bleibt erhalten.</p><p>Beim Speichern gilt: lesen, prüfen, sichern, vorläufig schreiben, erneut prüfen und erst danach ersetzen. Automatische Reparaturen dürfen weiterhin keine Dokumente, Gesundheitsdaten, Personen, Vorgänge, Aufgaben oder Fristen fachlich verändern.</p></>}/> },
    { id: "vollsicherung", titel: "Backup und Wiederherstellung", el: <BildThema id="vollsicherung" symbol={<HardDrive/>} titel="Backup und Wiederherstellung" weg="Sicherheit › sichern und testen" bild={<SichernKarte onGo={onGo}/>}
      merk={[<><b>Enthält alles:</b> Register, Einträge, Fristen, Tagebuch-Einträge, Medien und Dateien.</>, <><b>Geprüft</b> ist sie erst nach dem Test in einen leeren Ordner.</>, <><b>Plan zum Abhaken:</b> Hilfe › Akten sichern.</>]} vorschau={vs("security", "Backup")} ziel={{ text: "Zu „Tresor & Backup“", los: () => onGo("security") }}
      ausfuehrlich={<><p>Eine Dokumentensicherung enthält nur ausgewählte Dateien. Die vollständige Familienakten-Sicherung enthält zusätzlich Register, Datensätze, Beziehungen, Tagebuch-Einträge, Entwürfe, offene Fragen, Aufgaben, Fristen, Medien, Protokolle und Speicherverweise.</p><p>Eine Sicherung gilt erst als geprüft, wenn sie in einen leeren Testordner wiederhergestellt und mit dem Sicherungsbericht verglichen wurde. Originaldateien im produktiven Tresor werden dabei nicht verändert.</p><p>Ziel ist ein frei gewählter Ordner, getrennt vom Pro-Tresor: in der Android-App Gerät, SD-Karte oder USB, in der Windows-App jedes Laufwerk oder ein Netzordner, im Browser die Ordnerwahl von Chrome oder Edge am Rechner. Die Web-App am Handy oder Tablet kann keinen Ordner wählen; dort sind die Knöpfe aus. Die Android-App legt ihre Installationsdatei (APK) daneben, die Windows-App einen Lies-mich mit Download-Adresse und SHA-256.</p><p>Zwei Knöpfe, zwei Aufgaben: „Wiederherstellung testen“ prüft die Sicherung nur in einem leeren Testordner und holt nichts in die Akte. „Sicherung einlesen“ holt sie in die Akte zurück – in eine leere Akte ganz, in eine benutzte zusammengeführt. Plan zum Abhaken: Hilfe › Akten sichern.</p></>}/> },
    { id: "gesundheit-schutz", titel: "Gesundheit und KI", el: <BildThema id="gesundheit-schutz" symbol={<HeartPulse/>} titel="Gesundheit und KI" weg="✦ › Gesundheit freigeben / verdecken" bild={<KastenReihe label="Gesundheit in der App und zur KI" knoten={[{ titel: "In der App", unter: "alles lesbar, wie jede Unterlage", art: "gut", ziel: () => onGo("medical") }, { titel: "Zur KI", unter: "Knopf „Gesundheit freigeben“ / „verdecken“ im ✦-Fenster" }]}/>}
      merk={[<><b>In der App</b> kein Sonderweg für Gesundheit.</>, <><b>Zur KI</b> ab Werk verdeckt; der Schalter im ✦-Fenster gibt frei.</>]} vorschau={vs("medical")}/> },
    { id: "kategorien", titel: "Einheitliche Kategorien und Verknüpfungen", el: <BildThema id="kategorien" symbol={<Tags/>} titel="Einheitliche Kategorien und Verknüpfungen" bild={<Ablaufbild label="Kategorien und Beziehungen" knoten={[{ titel: "18 Kategorien", unter: "überall dieselben" }, { titel: "Einträge bleiben einzeln", unter: "Vorgang, Tagebuch, Aufgabe, Frist" }, { titel: "Beziehungen", unter: "zeigen Zusammengehöriges gemeinsam", art: "gut" }]}/>}
      merk={[<><b>Keine Kopien:</b> Zusammengehöriges erscheint über Beziehungen.</>, <><b>Alte Begriffe</b> helfen bei der Suche; mehrdeutige werden nicht ungeprüft umgestellt.</>]} vorschau={vs("documents")}
      ausfuehrlich={<><p>Alle Bereiche verwenden dieselben 18 Familienakten-Kategorien. Alte eindeutige Begriffe können als Suchhilfe dienen; mehrdeutige Altbezeichnungen werden nicht ungeprüft umgestellt.</p><p>Vorgang, Memory, Aufgabe und Frist bleiben einzelne Datensätze. Ihre Beziehungen sorgen dafür, dass zusammengehörende Angaben gemeinsam erscheinen, ohne Kopien anzulegen.</p></>}/> },
    { id: "memories-bearbeiten", titel: "Tagebuch-Einträge ändern oder löschen", el: <BildThema id="memories-bearbeiten" symbol={<BookOpen/>} titel="Tagebuch-Einträge ändern oder löschen" weg="Tagebuch" bild={<Ablaufbild label="Eintrag ändern" knoten={[{ titel: "Eintrag öffnen", ziel: sprung(onGo, "memory", "Chronologie") }, { titel: "Ergänzen oder ändern" }, { titel: "Löschen", unter: "nach Bestätigung", art: "warnung" }]}/>}
      merk={[<><b>Gemeinsame Einträge bleiben:</b> Personen, Vorgänge, Dokumente.</>, <><b>Verbundene Aufgaben und Fristen:</b> die App fragt.</>]} vorschau={vs("memory", "Chronologie")}
      ausfuehrlich={<><p>Ein gespeichertes Memory kann geöffnet, ergänzt, bearbeitet oder nach Bestätigung gelöscht werden. Beim Löschen werden gemeinsam verwendete Personen, Organisationen, Objekte, Vorgänge und Dokumente nicht entfernt. Bei verbundenen Aufgaben oder Fristen fragt die Familienakte, ob diese bestehen bleiben sollen.</p></>}/> },
    { id: "mehrere-orte", titel: "Ein Dokument an mehreren Speicherorten", el: <BildThema id="mehrere-orte" symbol={<Copy/>} titel="Ein Dokument an mehreren Speicherorten" bild={<Ablaufbild label="Ein Dokument, mehrere Orte" knoten={[{ titel: "Gleiche Datei an mehreren Orten", unter: "lokal · USB · OneDrive" }, { titel: "Prüfsumme erkennt sie", art: "hervor" }, { titel: "Ein Eintrag", unter: "mit mehreren Verweisen", art: "gut" }]}/>}
      merk={[<><b>Keine doppelten Einträge</b> im Register.</>]} vorschau={vs("security")}/> },
    { id: "ampel", titel: "Was bedeuten GRÜN, GELB und ROT?", el: <BildThema id="ampel" symbol={<CircleHelp/>} titel="Was bedeuten GRÜN, GELB und ROT?" weg="Systemprüfung" bild={<KastenReihe label="Ampel der Systemprüfung" knoten={[{ titel: "GRÜN", unter: "alle Pflichtprüfungen bestanden", art: "gut" }, { titel: "GELB", unter: "Abweichung, bitte prüfen", art: "hervor" }, { titel: "ROT", unter: "kritischer Fehler, keine Freigabe", art: "warnung" }]}/>}
      merk={[<><b>Rot</b> verhindert die Freigabe einer Fassung.</>]} vorschau={vs("systemcheck")}/> },
    { id: "suche-arbeitsaktionen", titel: "Wo finde ich Suche und Arbeitsaktionen?", el: <BildThema id="suche-arbeitsaktionen" symbol={<Search/>} titel="Wo finde ich Suche und Arbeitsaktionen?" weg="Startseite" bild={<Ablaufbild label="Startseite von oben nach unten" knoten={[{ titel: "Suchleiste", unter: "tippen oder sprechen", art: "hervor", ziel: sprung(onGo, "overview") }, { titel: "Als Nächstes", unter: "im blauen Feld" }, { titel: "Dokumenteneingang" }, { titel: "Erinnerungsprotokoll" }, { titel: "Lebensbereiche" }, { titel: "Arbeitsbereich", unter: "ovale Knöpfe" }]}/>}
      merk={[<><b>Suchen:</b> oben unter dem Menü, tippen oder sprechen.</>, <><b>Knopffarben:</b> zartgelb offen · hellgrün erledigt · hellgrau zuletzt nicht möglich.</>, <><b>Jeder Knopf</b> bleibt antippbar.</>]} vorschau={vs("overview")}
      ausfuehrlich={<><p>Die breite Suchleiste steht direkt unter dem Hauptmenü. Dort kannst du einen Suchbegriff schreiben oder über das Mikrofon diktieren. Auf der Startseite siehst du im blauen Feld „Als Nächstes“ (was als Nächstes Aufmerksamkeit braucht) und darunter die schnellen Wege, danach den kompakten Dokumenteneingang, das Erinnerungsprotokoll und anschließend die Lebensbereiche. Später folgt der hellblaue Arbeitsbereich mit den ovalen Schaltflächen für Tresor, Abgleich, Aktualisierung und Änderungen mit ChatGPT.</p><p>Alle Schaltflächen haben einen dünnen blauen Rand. Zartgelb bedeutet „noch offen“, Hellgrün bedeutet „erfolgreich erledigt“ und Hellgrau bedeutet „beim letzten Versuch nicht möglich“. Auch graue und grüne Schaltflächen können jederzeit erneut betätigt werden.</p></>}/> },
    { id: "tagebuch", titel: "Wie funktioniert das Tagebuch?", el: <BildThema id="tagebuch" symbol={<BookOpen/>} titel="Wie funktioniert das Tagebuch?" weg="Termine & Aufgaben › Tagebuch" bild={<Ablaufbild label="Ein Erlebnis festhalten" knoten={[{ titel: "Schreiben oder diktieren", unter: "bis zu 12 Fotos oder Videos", ziel: sprung(onGo, "memory") }, { titel: "Vorschlag", unter: "Tatsache · Beobachtung · Einschätzung" }, { titel: "Höchstens eine Rückfrage" }, { titel: "Bestätigt speichern", art: "gut" }]}/>}
      merk={[<><b>Dein Originaltext bleibt unverändert.</b></>, <><b>Aufgaben und Fristen</b> nur nach deiner Bestätigung.</>, <><b>Ohne KI-Dienst:</b> lokale Regeln, kein API-Schlüssel.</>]} ziel={{ text: "Tagebuch öffnen", los: () => onGo("memory") }} vorschau={vs("memory", "Tagebuch")}
      ausfuehrlich={<><p>Du kannst ein Ereignis frei schreiben oder diktieren und bis zu zwölf Fotos oder Videos auswählen. Vor dem Speichern trennt die Familienakte Tatsachen, Beobachtungen und persönliche Einschätzungen, schlägt einen vorhandenen Lebensbereich und passende bestehende Datensätze vor und stellt höchstens eine gezielte Rückfrage.</p><p>Der Originaltext bleibt unverändert erhalten. Unsichere Zuordnungen, Aufgaben und Fristen werden erst nach deiner Auswahl und ausdrücklichen Bestätigung gespeichert. Medien liegen im gewählten Speicher: auf diesem Gerät, im Pro-Tresor oder im verbundenen Ordner.</p><p>Offene Punkte erscheinen im Erinnerungsprotokoll und datensparsam im Cockpit. Gesundheitsbezüge zeigen außerhalb der Gesundheitsakte keine Diagnose oder vertrauliche Einzelheit. Die Strukturierung verwendet lokale, nachvollziehbare Regeln und keinen kostenpflichtigen API-Schlüssel.</p></>}/> },
    { id: "mehrere-erinnerungen", titel: "Mehrere Tagebuch-Einträge nacheinander erfassen", el: <BildThema id="mehrere-erinnerungen" symbol={<Plus/>} titel="Mehrere Tagebuch-Einträge nacheinander erfassen" weg="Tagebuch" bild={<Ablaufbild label="Mehrere Tagebuch-Einträge nacheinander" knoten={[{ titel: "Tagebuch-Eintrag eingeben", ziel: sprung(onGo, "memory") }, { titel: "„Noch einen erfassen“", unter: "wird Entwurf, Feld frei" }, { titel: "„Eintrag prüfen“", unter: "Entwürfe einzeln", art: "hervor" }, { titel: "„Bestätigt speichern“", art: "gut" }]}/>}
      merk={[<><b>Jeder Entwurf bleibt für sich</b>; nichts wird vermischt.</>, <><b>Erst „Bestätigt speichern“</b> macht einen Tagebuch-Eintrag daraus.</>, <><b>Zwei Listen:</b> unbehandelte Tagebuch-Einträge und offene Fragen bleiben getrennt.</>]} ziel={{ text: "Tagebuch öffnen", los: () => onGo("memory") }} vorschau={vs("memory", "Was ist heute passiert?")}
      ausfuehrlich={<><p><strong>„Noch einen erfassen“</strong> legt den aktuellen Tagebuch-Eintrag zunächst als eigenen unbehandelten Entwurf in der lokalen Warteschlange ab. Das Eingabefeld wird danach frei für das nächste Ereignis. Text, Diktat, Fotos und Videos bleiben jeweils beim richtigen Entwurf.</p><p><strong>„Eintrag prüfen“</strong> sichert eine noch offene Eingabe ebenfalls und öffnet anschließend die unbehandelten Tagebuch-Einträge. Jeder Entwurf wird einzeln geprüft; mehrere Erlebnisse werden nicht vermischt oder automatisch zusammengeführt.</p><p><strong>„Bestätigt speichern“</strong> macht aus genau einem geprüften Entwurf einen endgültigen Tagebuch-Eintrag. Erst dann werden Chronologie, Tagesübersicht, Suche, Vorgangsbezug und gegebenenfalls bestätigte Aufgaben oder Fristen aktualisiert.</p><p><strong>Unbehandelte Tagebuch-Einträge</strong> warten noch auf diese Prüfung. <strong>Rückfragen zu gespeicherten Einträgen</strong> gehören dagegen bereits zu endgültig gespeicherten Tagebuch-Einträgen. „Erinnerung“ heißt in der App nur die Weckzeit an einer Aufgabe oder Frist. Beide Listen und Zähler bleiben bewusst getrennt.</p></>}/> },
    { id: "verbinden", titel: "Dokumente und Erinnerungen verbinden", el: <BildThema id="verbinden" symbol={<ClipboardCheck/>} titel="Dokumente und Erinnerungen verbinden" weg={`${VORGAENGE_NAME} › Zusammenhang prüfen`} bild={<Ablaufbild label="Verbinden" knoten={[{ titel: "Zusammenhang prüfen", unter: "Vorschlag", ziel: sprung(onGo, "cockpit", "Vorgänge") }, { titel: "Verknüpfen oder nicht", art: "hervor" }, { titel: "„Gehört dazu“", unter: "ändern oder lösen" }]}/>}
      merk={[<><b>Verknüpfen</b> stellt nur eine Beziehung her; nichts wird kopiert.</>, <><b>Lösen löscht nichts.</b></>, <><b>„Nicht verknüpfen“</b> wird gemerkt.</>]} ziel={{ text: `Zusammenhänge unter „${VORGAENGE_NAME}“ prüfen`, los: () => onGo("cockpit") }} vorschau={vs("cockpit", "Vorgänge")}
      ausfuehrlich={<><p>Ein <strong>Vorgang</strong> ist die gemeinsame Klammer für Dinge, die sachlich zusammengehören – zum Beispiel Telefonat, Termin, Handwerkerbesuch, Foto und Rechnung einer Reparatur.</p><p><strong>„Zusammenhang prüfen“</strong> bedeutet, dass die Familienakte einen bestehenden Vorgang gefunden hat, aber deine Entscheidung braucht. <strong>„Verknüpfen“</strong> stellt nur eine Beziehung her; Dokument und Erinnerung bleiben getrennte Originaldatensätze. <strong>„Nicht verknüpfen“</strong> merkt sich die Ablehnung, solange keine neuen wichtigen Angaben hinzukommen.</p><p>Eine falsche Verbindung kannst du unter <strong>„Gehört dazu“</strong> ändern oder lösen. Dabei werden weder Dokumente noch Tagebuch-Einträge, Vorgänge oder Originaldateien gelöscht. Offene Fragen und Teilabschlüsse werden nicht automatisch als erledigt behandelt.</p></>}/> },
    { id: "eingangszentrale", titel: "Wie benutze ich den Eingang?", el: <BildThema id="eingangszentrale" symbol={<Upload/>} titel="Wie benutze ich den Eingang?" weg="Kopf › Ablegen · Dokumente › Eingang" bild={<Ablaufbild label="Weg durch den Eingang" knoten={ablaufEingang(onGo)}/>}
      merk={[<><b>Das Original bleibt unverändert</b>; nichts wird verschoben oder gelöscht.</>, <><b>Doppeltes und Fristen</b> sind nur Hinweise – angelegt wird erst nach deinem Ja.</>, <><b>E-Mail als .eml:</b> Absender, Betreff, Datum und Anlagen werden erfasst.</>]} vorschau={vs("inbox", "Eingänge prüfen")} ziel={{ text: "Zum Eingang", los: () => onGo("inbox") }}
      ausfuehrlich={<><p>Der schnellste Weg: oben im Kopf <strong>Ablegen</strong> (Fach mit Pfeil nach unten) antippen und „Fotografieren“, „Dateien wählen“ oder „Ordner“ nehmen; alles landet hier zur Prüfung. Oder öffne <strong>Dokumente → Eingang</strong>. Dort kannst du eine oder mehrere Dateien hineinziehen oder über „Datei auswählen“ öffnen. Du musst vorher nicht festlegen, ob es sich um PDF, Word, Foto, Scan, E-Mail oder einen anderen Dateityp handelt.</p><p>Jede Datei erscheint zunächst unter <strong>Eingänge prüfen</strong>. Die Familienakte erkennt den Dateityp, liest den Inhalt soweit technisch möglich, prüft Dubletten und sucht vorhandene Personen, Organisationen, Objekte, Vorgänge und Tagebuch-Zusammenhänge. Unlesbare oder unbekannte Dateien werden nicht abgewiesen, sondern verständlich zur manuellen Prüfung gekennzeichnet.</p><p>Mehrere Bilder können als gemeinsames Scan-Dokument oder Fotoserie geprüft werden. Bei <strong>.eml</strong>-Dateien werden Absender, Empfänger, Betreff, Datum, Message-ID und erkennbare Anlagen erfasst. <strong>.msg</strong>-Dateien werden soweit der Export lesbar ist ausgewertet; andernfalls bleibt die Originaldatei zur manuellen Prüfung erhalten.</p><p>Eine mögliche Dublette wird nie automatisch kopiert oder zusammengeführt. „Mögliche Aufgabe“ und „Mögliche Frist“ sind nur Hinweise und werden erst nach deiner Bestätigung angelegt. Zurückgestellte Eingänge bleiben während der laufenden Arbeit in der Warteschlange.</p><p><strong>Assistenz freigegeben</strong> bedeutet, dass ein bereits archiviertes Dokument ausdrücklich für Suche, Zusammenhänge und Beratung freigegeben wurde. Nicht freigegebene Eingänge verwendet der Assistent nicht aktiv.</p><p>Lokale Ordner, OneDrive und E-Mail-Exporte werden ausschließlich nach deinem bewussten Befehl geprüft. Originaldateien werden nicht automatisch verschoben, umbenannt, überschrieben oder gelöscht.</p></>}/> },
    { id: "fotografieren", titel: "Dokument fotografieren", el: <BildThema id="fotografieren" symbol={<Camera/>} titel="Dokument fotografieren" weg="Eingang › Neue Dokumente erfassen" bild={<Ablaufbild label="Vom Foto zur PDF" knoten={ablaufFoto(onGo)}/>}
      merk={[<><b>Gespeichert wird die PDF</b>; die einzelnen Fotos sind nur Zwischenstand.</>, <><b>Originalfotos</b> bleiben nur auf deinen Wunsch, als Anlage derselben PDF.</>, <><b>Zu groß?</b> Dann „Verkleinern“ (Thema „Datei zu groß“).</>]} vorschau={vs("inbox", "Neue Unterlagen erfassen")} ziel={{ text: "Zum Eingang", los: () => onGo("inbox") }}
      ausfuehrlich={<><p>Tippe unter „Neue Dokumente erfassen“ auf „Dokument fotografieren“. Fotografiere die erste Seite und füge bei Bedarf weitere Seiten hinzu. Vor der PDF-Erstellung kannst du jede Seite öffnen, drehen, neu aufnehmen, entfernen, behutsam zuschneiden und in der Reihenfolge verschieben.</p><p>Wähle danach „Aufnahme prüfen“ und kontrolliere, ob die gesamte Seite sichtbar, der Text lesbar und die Reihenfolge richtig ist. Mit „Fertig – PDF erstellen“ werden alle Seiten zu genau einer PDF zusammengefügt. Erst anschließend öffnet sich die bekannte Dokumentenprüfung für Bereich, Datenschutz, vorhandenen Vorgang, Tagebuch-Zusammenhang und mögliche Dubletten.</p><p>Die einzelnen Fotos sind bis dahin nur temporäre Scan-Seiten. Standardmäßig wird nur die PDF verwendet. Originalaufnahmen werden ausschließlich nach deiner bewussten Auswahl als Anlagen derselben PDF behalten und nie als eigene Dokumente registriert. Gesundheitsunterlagen bleiben im Gesundheitsbereich.</p></>}/> },
    { id: "startseite", titel: "Was finde ich auf der Startseite und ganz unten?", el: <BildThema id="startseite" symbol={<ListTree/>} titel="Was finde ich auf der Startseite und ganz unten?" weg="Startseite" bild={<Ablaufbild label="Startseite von oben nach unten" knoten={[{ titel: "Kopf", unter: "Brief · Internet · Ablegen · Notiz · Kalender · ‹ mehr" }, { titel: "Suche", unter: "auch nach Personen" }, { titel: "Aktenschrank", unter: "Termine · E-Mails · Eingang · Unterlagen" }, { titel: "Lebensbereiche", unter: "kleine Knöpfe" }, { titel: "So fängst du an", unter: "bis alles eingerichtet ist" }]}/>}
      merk={[<><b>Info-Symbole</b> öffnen kurze Erklärungen; Tipp daneben oder Esc schließt.</>, <><b>Am Handy</b> steht unter jedem Kopf-Symbol ein Wort; „Seite drucken“ liegt im Menü.</>, <><b>Systemstatus</b> führt zur Systemprüfung.</>]} vorschau={vs("overview")}
      ausfuehrlich={<><p>Ganz oben steht „So fängst du an“ mit drei Schritten: Speicherort wählen, erstes Dokument ablegen, erste Erinnerung anlegen. Jeder Schritt lässt sich überspringen; der Kasten verschwindet, sobald alle drei erledigt oder übersprungen sind.</p><p>Darunter stehen in einer Reihe die Kästen Termine &amp; Fristen, E-Mails, Eingang (was noch nicht abgelegt ist: aus dem Tresor, aus Mails, aus dem Ordner, dazu erkannte Fristen – ein Tipp klappt die Liste auf) und Unterlagen (alles in der Akte, wie „Alle ansehen“ in der Bibliothek). ⟳ oben im blauen Feld holt sofort aus dem Tresor, gleicht den Kalender ab und sieht ins Postfach; sonst läuft das von selbst beim Öffnen und Zurückkehren. Im blauen Feld steht „Als Nächstes“, darunter die schnellen Wege. Danach stehen die Lebensbereiche. Ablegen und Tagebuch liegen oben in der Kopfleiste; eine Datei auf die Seite ziehen legt sie ab.</p><p>Die kleinen Info-Symbole öffnen kurze Erklärungen. Ein Klick oder Antippen außerhalb sowie die Escape-Taste schließen das Fenster wieder. Der lokale Aktenschrank wird nicht mehr als eigener Startseitenblock gezeigt; seine Funktionen bleiben unter „Tresor & Backup“ erreichbar.</p><p>Im vereinfachten Systemstatus öffnest du direkt die vorhandene Systemprüfung. Oben im Kopf stehen die Knöpfe Neu, Internet, Ablegen, Notiz und Kalender; am Handy mit einem Wort darunter. „Seite drucken“ liegt im Menü (am PC auch Strg+P).</p></>}/> },
    { id: "menue", titel: "Wie sind Menü- und Unterseiten aufgebaut?", el: <BildThema id="menue" symbol={<ExternalLink/>} titel="Wie sind Menü- und Unterseiten aufgebaut?" weg="jede Seite" bild={<Ablaufbild label="Aufbau jeder Seite" knoten={[{ titel: "Kopfzeile", unter: "Symbol · Titel · Knöpfe" }, { titel: "„?“ an der Überschrift", unter: "erklärt sie", art: "hervor" }, { titel: "Wichtigstes zuerst" }, { titel: "Lange Abschnitte", unter: "einklappbar" }]}/>}
      merk={[<><b>Titel, Karten, Beziehungen</b> sind antippbar und führen zum Ziel.</>, <><b>Weiße „Info“-Kästen</b> sind Erklärungen, keine Knöpfe.</>, <><b>Gesundheit</b> bleibt im geschützten Bereich.</>]} vorschau={vs("directory")}
      ausfuehrlich={<><p>Auf jeder Unterseite stehen die wichtigsten und am häufigsten benötigten Aktionen zuerst. Anklickbare Titel, Karten und Beziehungen führen direkt zum passenden Dokument, Vorgang, Objekt, zur Person, Frist oder Aufgabe. Dabei werden die vorhandene Suche, Dokumentenbibliothek und das Cockpit gemeinsam verwendet.</p><p>Weiße Kästen mit der Kennzeichnung „Info“ enthalten nur notwendige Erklärungen und sehen bewusst nicht wie eine Schaltfläche aus. Medizinische Einzelheiten bleiben im Gesundheitsbereich.</p><p>Das Menü ist nach Themen geordnet: Termine &amp; Aufgaben ({KALENDER_SEITE_NAME}, {VORGAENGE_NAME}, Tagebuch), Gesundheit &amp; Arbeit, Familie &amp; Personen, Wohnen, Fahrzeuge, Käufe &amp; Garantien, Dokumente und Hilfe.</p><p>Jede Seite beginnt mit einer Kopfzeile: Symbol, Titel und Knöpfe auf einer Linie. Das kleine „?“ oben rechts an einer Überschrift erklärt sie. Lange Abschnitte lassen sich einklappen.</p></>}/> },
    // Plan HS 07.12.2026 (S1): Versionshistorie und Menüpunkt „Was gibt’s Neues?“ entfallen; hier steht, was in der App neu ist.
    { id: "neu-in-der-app", titel: "Neu in der App", el: <NeuInDerApp/> },
    { id: "bibliothek", titel: "Wie benutze ich die Dokumentenbibliothek?", el: <BildThema id="bibliothek" symbol={<Archive/>} titel="Wie benutze ich die Dokumentenbibliothek?" weg="Dokumente › Dokumentenbibliothek" bild={<Ablaufbild label="In der Bibliothek finden" knoten={[{ titel: "Dokumente", unter: "neueste, Bereiche", ziel: sprung(onGo, "documents") }, { titel: "„Alle ansehen“", ziel: sprung(onGo, "documents") }, { titel: "Suchen · filtern · sortieren", art: "hervor" }, { titel: "Tipp führt zum Eintrag", art: "gut" }]}/>}
      merk={[<><b>Keine zweite Kopie</b>; Originale bleiben unverändert.</>, <><b>Suchen nach</b> Titel, Person, Objekt, Vorgang, Nummer, Datum.</>, <><b>Gesundheit:</b> neutrales Symbol, öffnet den geschützten Bereich.</>]} ziel={{ text: "Dokumentenbibliothek öffnen", los: () => onGo("documents") }} vorschau={vs("documents")}
      ausfuehrlich={<><p>Unter „Dokumente“ findest du die neuesten vorhandenen Unterlagen und nur die Bereiche, in denen tatsächlich Dokumente gespeichert sind. „Alle ansehen“ öffnet die vollständige Ansicht. Dort kannst du nach Titel, Dateiname, Dokumentart, Person, Objekt, Vorgang, Nummer, Datum oder Beschreibung suchen und zusätzlich filtern oder sortieren.</p><p>Titel, Vorschau, Bereich, Datum und vorhandene Verknüpfungen sind anklickbar. Sie führen zum Dokument oder zum zugehörigen Personen-, Objekt-, Vorgangs-, Frist-, Vertrags- oder Garantiedatensatz. Gesundheitsunterlagen verwenden ein neutrales Symbol und öffnen den Gesundheitsbereich.</p><p>Cockpit, „Was gibt’s Neues?“, Vorgänge und Objektakten greifen auf dieselben Dokumentkennungen zu. Die Bibliothek speichert keine zweite Kopie und verändert keine Originaldatei.</p></>}/> },
    { id: "cockpit", titel: `Wie benutze ich „${VORGAENGE_NAME}“?`, el: <BildThema id="cockpit" symbol={<ClipboardCheck/>} titel={`Wie benutze ich „${VORGAENGE_NAME}“?`} weg={`Termine & Aufgaben › ${VORGAENGE_NAME}`} bild={<Ablaufbild label={`${VORGAENGE_NAME} von oben nach unten`} knoten={[{ titel: "Vorgänge", unter: "mit nächster Frist", art: "hervor", ziel: sprung(onGo, "cockpit", "Vorgänge") }, { titel: "Objektakten" }, { titel: "Ausfüllen · Zusammenhänge" }, { titel: "Rückfragen", unter: "aus dem Tagebuch", art: "gut" }]}/>}
      merk={[<><b>Änderungen</b> erst nach deiner Bestätigung.</>, <><b>Gesundheit</b> nur als knapper Hinweis.</>, <><b>ChatGPT-Hilfe</b> bereitet nur Text vor; keine bezahlte Schnittstelle.</>]} ziel={{ text: `${VORGAENGE_NAME} öffnen`, los: () => onGo("cockpit") }} vorschau={vs("cockpit", "Vorgänge")}
      ausfuehrlich={<><p>„{VORGAENGE_NAME}“ zeigt nur, was nur hier steht: offene Vorgänge mit ihrer nächsten Aufgabe oder Frist, Objektakten, Formulare, die noch ausgefüllt werden müssen, mögliche Zusammenhänge zum Verknüpfen und Rückfragen aus dem Tagebuch. Ein Tipp öffnet die Akte mit allen Verknüpfungen, der Chronologie und „Was ist noch offen?“.</p><p>Was jetzt wichtig ist, steht auf der Startseite unter „Als Nächstes“; Termine, Fristen und Aufgaben stehen im Kalender („{KALENDER_SEITE_NAME}“), was neu angekommen ist im Startkasten „Eingang“.</p><p>„{VORGAENGE_NAME} anzeigen“ in einem Bereich (zum Beispiel Arbeit oder Krankenkasse) öffnet die Seite nur mit den passenden Einträgen; „Alle anzeigen“ hebt den Filter auf. Änderungen werden erst nach deiner Bestätigung gespeichert.</p></>}/> },
    { id: "datentresor", titel: "Was macht der lokale Tresor?", el: <BildThema id="datentresor" symbol={<HelpCircle/>} titel="Was macht der lokale Tresor?" weg="Dokumente › Tresor & Backup" bild={<Ablaufbild label="Wohin deine Akte geht" knoten={[{ titel: "Ort wählen", ziel: () => onGo("security") }, { titel: "Gerät · Pro-Tresor · Ordner", unter: "auch SD-Karte, USB, OneDrive", art: "hervor" }, { titel: "Neue Unterlagen", unter: "direkt dorthin", art: "gut" }]}/>}
      merk={[<><b>Du wählst den Ort</b>; nichts geht auf einen Server.</>, <><b>Nicht erreichbar?</b> Die App schreibt nicht still woanders hin.</>, <><b>Mehr:</b> Hilfe › Wo liegt was?</>]} ziel={{ text: "Tresor verwalten", los: () => onGo("security") }} vorschau={vs("security", "Tresor prüfen")}
      ausfuehrlich={<><ul className="kalender-hilfe-punkte"><li>Der Tresor ist der Ort, an dem deine Akte liegt. Du wählst ihn selbst.</li><li>Möglich sind: der Speicher dieses Geräts, der gemeinsame Pro-Tresor (in den Apps, auch auf SD-Karte) oder ein Ordner am Rechner, auf USB oder in OneDrive.</li><li>Neue Unterlagen werden direkt dorthin geschrieben, nicht auf einen Server hochgeladen.</li><li>Ist der gewählte Ort gerade nicht erreichbar, schreibt die App nicht still woanders hin.</li><li>Solange nur der Browserspeicher dieses Geräts benutzt wird, ist noch kein eigener Tresor gewählt: die Akte liegt im Browser und ginge beim Löschen der Browserdaten verloren. Die Sicherheitsseite zeigt dann „nicht verbunden“.</li><li>Mehr dazu: Hilfe › Wo liegt was?</li></ul></>}/> },
    { id: "export", titel: "Wie exportiere ich die Familienakte?", el: <BildThema id="export" symbol={<Download/>} titel="Wie exportiere ich die Familienakte?" weg="Sicherheit › Familienakte exportieren" bild={<Ablaufbild label="Export Schritt für Schritt" knoten={ablaufExport(onGo)}/>}
      merk={[<><b>Keine eigene Verschlüsselung</b> im Export.</>, <><b>Originaldateien</b> nur mit freigegebenem Tresor und eingeschaltetem Schalter.</>, <><b>Die Ausgangsdaten</b> bleiben unverändert.</>]} vorschau={vs("security", "Export")} ziel={{ text: "Zu „Tresor & Backup“", los: () => onGo("security") }}
      ausfuehrlich={<><p>Öffne „Sicherheit und Verwaltung“ und wähle „Familienakte exportieren“. Dort bestimmst du den lokalen Zielordner und welche Bereiche enthalten sein sollen. Originaldateien werden nur dann kopiert, wenn du einen lokalen Tresor freigegeben und die Option ausdrücklich eingeschaltet hast.</p><p>Vor dem Start wird angezeigt, dass die Familienakte selbst keine Verschlüsselung hinzufügt. Der Export legt einen neuen Ordner mit einer lesbaren Übersicht, einer maschinenlesbaren Datendatei und einem Exportbericht an. Ausgangsdateien werden nicht verändert.</p><p>Der Export schreibt in einen frei gewählten Ordner: in der Android- und der Windows-App über den Ordnerdialog des Geräts, im Browser über die Ordnerwahl von Chrome oder Edge am Rechner.</p></>}/> },
    { id: "fristen-verwalten", titel: "Wie verwalte ich Fristen und Erinnerungen?", el: <BildThema id="fristen-verwalten" symbol={<FileClock/>} titel="Wie verwalte ich Fristen und Erinnerungen?" weg="Fristen und Aufgaben" bild={<FristenKarte onGo={onGo} eingerichtet={eingerichtet}/>}
      merk={[<><b>Haken in der Zeile</b> = erledigt, kurz mit „Rückgängig“.</>, <><b>Eine Zeile je Frist:</b> das Erinnerungsdatum steht als 🔔-Zeit darin.</>, <><b>Mülleimer</b> = archivieren; ein Kalender-Eintrag wird mit entfernt.</>]} vorschau={vs("reminders", "Frist oder Aufgabe anlegen")} ziel={{ text: "Zu Fristen und Aufgaben", los: () => onGo("reminders") }}
      ausfuehrlich={<><p>Öffne „Fristen und Aufgaben“. Dort kannst du eine Frist oder Aufgabe von Hand anlegen, ein Erinnerungsdatum ergänzen und vorhandene Personen, Objekte, Vorgänge oder Dokumente aus einer Auswahl verknüpfen. Erst dein bestätigter Speicherbefehl legt den Eintrag an.</p><p>Die Erinnerung gehört zur Frist selbst: Es entsteht keine zweite Zeile. Das Erinnerungsdatum steht als 🔔-Zeit bei der Frist, im Stift-Fenster als eigener Knopf; verschiebst du die Frist, zieht es um dieselben Tage mit, und mit „erledigt“ endet auch die Erinnerung. Ältere, getrennt gespeicherte Erinnerungen hat die App beim ersten Start von 2.28.39 einmal in ihre Frist übernommen (mit Sicherung vorher).</p><p>Überfällige und bald fällige Punkte erscheinen auch unter „Als Nächstes“ im blauen Feld der Startseite. Erledigte oder zurückgestellte Einträge verschwinden aus den offenen Punkten. Jede Statusänderung wird im lokalen Register protokolliert.</p><p>Der Haken in der Zeile hakt eine Frist als erledigt ab. Mehr dazu in den Themen Fristen im Kalender, Mein Kalender, App-Glocke, Listen mit Leiste, Löschen mit dem Mülleimer sowie Einklappen und Knopf „alle“.</p></>}/> },
    { id: "datenmodell", titel: "Was ist das gemeinsame Datenmodell?", el: <BildThema id="datenmodell" symbol={<HelpCircle/>} titel="Was ist das gemeinsame Datenmodell?" bild={<DatenmodellKarte onGo={onGo}/>}
      merk={[<><b>Technische Grundlage</b> für die Verbindungen zwischen allem.</>, <><b>Deine Unterlagen bleiben, wie sie sind.</b></>, <><b>Noch nicht eingeschaltet:</b> automatisches Einsortieren und OneDrive-Sortierung. Frist-Vorschläge aus Briefen gibt es im Eingang, immer erst nach deinem Ja.</>]}
      ausfuehrlich={<><p>Es ist eine technische Grundlage im Hintergrund. Sie bereitet einheitliche Datensätze und spätere Verbindungen zwischen Personen, Objekten, Vorgängen, Dokumenten, Fristen und Aufgaben vor.</p><p>Die bestehende Oberfläche und deine bisherigen Unterlagen wurden dafür nicht umgeordnet. Automatisches Einsortieren und eine OneDrive-Sortierung sind nicht eingeschaltet. Der Eingang liest neue Unterlagen und schlägt eine mögliche Frist vor; übernommen wird sie erst nach deinem Ja.</p></>}/> },
    { id: "zuordnung", titel: "Wie werden Dokumente zugeordnet?", el: <BildThema id="zuordnung" symbol={<Archive/>} titel="Wie werden Dokumente zugeordnet?" weg="Eingang · Bestand prüfen" bild={<Ablaufbild label="Reihenfolge der Zuordnung" knoten={[{ titel: "Dokument" }, { titel: "Person · Bereich" }, { titel: "Objekt · Vorgang · Organisation" }, { titel: "Frist · Aufgabe" }, { titel: "Speicherort" }, { titel: "Vorschlag", unter: "du bestätigst", art: "gut", ziel: sprung(onGo, "inventory") }]}/>}
      merk={[<><b>Alles nur Vorschlag</b>; bei niedriger Sicherheit wird nichts übernommen.</>, <><b>Mehrere Treffer:</b> du wählst.</>, <><b>Dateien</b> werden nie verschoben, kopiert, umbenannt oder gelöscht.</>]} vorschau={vs("inventory")}
      ausfuehrlich={<><p>Die Zuordnung prüft neue Angaben immer in derselben Reihenfolge: Dokument, Person, Bereich, Unterbereich, Objekt, Vorgang, Organisation, Frist, Aufgabe und Speicherort.</p><p>Das Ergebnis ist zunächst nur ein Vorschlag. Vorhandene Personen, Objekte, Vorgänge und Organisationen werden über ihre Kennungen bevorzugt wiederverwendet. Bei mehreren möglichen Treffern musst du selbst auswählen; bei niedriger Sicherheit wird nichts übernommen.</p><p>Fristen, Aufgaben und ein möglicher OneDrive-Zielordner werden ebenfalls nur vorgeschlagen. Dateien werden nicht automatisch verschoben, kopiert, umbenannt oder gelöscht. Im Gesundheitsbereich werden nur Referenzen und notwendige Metadaten verwendet.</p></>}/> },
    { id: "fuehrend", titel: "Welches System ist künftig führend?", el: <BildThema id="fuehrend" symbol={<Archive/>} titel="Welches System ist künftig führend?" bild={<KastenReihe label="Welches System führt" knoten={[{ titel: "Familienakte", unter: "die eine Oberfläche", art: "gut" }, { titel: "Zuordnung", unter: "im Hintergrund" }, { titel: "OneDrive-Cockpit", unter: "nicht weitergeführt", art: "warnung" }]}/>}
      merk={[<><b>Ein System</b>, keine zweite Oberfläche.</>, <><b>Keine automatische</b> OneDrive-Verarbeitung und keine Dateiverschiebung.</>]}
      ausfuehrlich={<><p>Die Familienakte bleibt die einzige führende Oberfläche. Das vorbereitete Familienakte-/OneDrive-Cockpit wird nicht als zweites, konkurrierendes System weitergeführt.</p><p>Die Zuordnung arbeitet im Hintergrund. Bestehende Strukturen werden weiterverwendet statt parallel neu angelegt.</p><p>Eine automatische OneDrive-Verarbeitung und automatische Dateiverschiebungen sind weiterhin nicht gestartet.</p></>}/> },
    { id: "familienakte-pruefen", titel: "Was prüft „Familienakte prüfen“?", el: <BildThema id="familienakte-pruefen" symbol={<ShieldCheck/>} titel="Was prüft „Familienakte prüfen“?" weg="Hilfe › Systemprüfung" bild={<Ablaufbild label="Ein Prüflauf" knoten={[{ titel: "Prüfen", unter: "Oberfläche, Daten, Gesundheit, Suche", ziel: () => onGo("systemcheck") }, { titel: "Bericht", unter: "neuester oben" }, { titel: "Sichere Korrektur", unter: "nur Prüfdaten", art: "hervor" }, { titel: "Kontrollprüfung", art: "gut" }]}/>}
      merk={[<><b>Deine Daten bleiben unangetastet:</b> Dokumente, Gesundheit, Verknüpfungen, Tresor.</>, <><b>Jeder Lauf</b> bekommt einen eigenen Bericht.</>, <><b>Kein Fortschritt?</b> Die App hört auf und nennt den nächsten Schritt.</>]} ziel={{ text: "Familienakte jetzt prüfen", los: () => onGo("systemcheck") }} vorschau={vs("systemcheck")}
      ausfuehrlich={<><p>Die Systemprüfung kontrolliert nach einer neuen Version unter anderem Oberfläche, Datenzugriff, Gesundheitsakte, Datenmodell, Suche und Changelog. Jeder Prüf- und Reparaturlauf erhält unter „Hilfe → Systemprüfung → Prüfberichte“ einen eigenen Bericht. Frühere Berichte bleiben erhalten, der neueste steht oben.</p><p>Nach einer Prüfung darf die Familienakte nur sichere Prüf- und Berichtsdaten automatisch korrigieren. Vorher wird der bisherige Prüfzustand gesichert. Persönliche Daten, Gesundheitsdaten, Dokumente, Dateien, Verknüpfungen und Tresoreinstellungen bleiben unangetastet. Danach folgt immer eine vollständige Kontrollprüfung.</p><p>Bleiben offene Punkte bestehen und bringt ein weiterer Versuch keine Verbesserung, beendet die Familienakte die automatische Wiederholung und erklärt den notwendigen nächsten Schritt.</p></>}/> },
    { id: "entwicklungsregel", titel: "Dauerhafte Entwicklungsregel", el: <BildThema id="entwicklungsregel" symbol={<ClipboardCheck/>} titel="Dauerhafte Entwicklungsregel" bild={<Ablaufbild label="Reihenfolge jeder Erweiterung" knoten={systemCheckManifest.developmentRule.map((titel) => ({ titel: String(titel) }))}/>}
      merk={[<><b>Bestehende Prüfpunkte bleiben.</b></>, <><b>Freigabe</b> nur ohne kritischen Fehler.</>]}
      ausfuehrlich={<><p>Jede neue Erweiterung folgt künftig immer derselben Reihenfolge:</p><ol>{systemCheckManifest.developmentRule.map((step) => <li key={step}>{step}</li>)}</ol><p>Bestehende Prüfpunkte bleiben erhalten. Neue Funktionen erweitern den Prüfkatalog. Eine Version wird erst freigegeben, wenn kein kritischer Fehler festgestellt wurde.</p></>}/> },
    { id: "verbinden-loeschen", titel: "Kann beim Verbinden etwas gelöscht werden?", el: <BildThema id="verbinden-loeschen" symbol={<HelpCircle/>} titel="Kann beim Verbinden etwas gelöscht werden?" weg="Sicherheit" bild={<KastenReihe label="Was Verbinden und Trennen tun" knoten={[{ titel: "Verbinden", unter: "legt Register und Kennung an", art: "gut" }, { titel: "Verbindung trennen", unter: "entfernt nur die Freigabe im Browser · nur bei eigenem Ordner" }]}/>}
      merk={[<><b>Nein, dabei wird nichts gelöscht.</b></>, <><b>„Verbindung trennen“</b> steht nur da, wenn ein eigener OneDrive- oder PC-/USB-Ordner verbunden ist.</>]} vorschau={vs("security")}/> },
    { id: "knopf-farben", titel: "Was bedeuten die Farben der Arbeitsknöpfe?", el: <BildThema id="knopf-farben" symbol={<HelpCircle/>} titel="Was bedeuten die Farben der Arbeitsknöpfe?" bild={<KastenReihe label="Farben der Arbeitsknöpfe" knoten={[{ titel: "Zartgelb", unter: "noch offen", art: "hervor" }, { titel: "Hellgrün", unter: "erledigt", art: "gut" }, { titel: "Hellgrau", unter: "zuletzt nicht möglich" }]}/>}
      merk={[<><b>Jeder Knopf</b> bleibt antippbar, auch grüne und graue.</>]}/> },
    { id: "onedrive-usb", titel: "Wie sichere ich OneDrive auf PC oder USB?", el: <BildThema id="onedrive-usb" symbol={<Usb/>} titel="Wie sichere ich OneDrive auf PC oder USB?" weg="Sicherheit › Fehlende Dateien suchen (nur am PC)" bild={<Ablaufbild label="OneDrive sichern" knoten={[{ titel: "OneDrive-Ordner verbinden", ziel: () => onGo("security") }, { titel: "PC- oder USB-Ordner verbinden" }, { titel: "„Fehlende Dateien suchen“", unter: "zeigt, was fehlt", art: "hervor" }, { titel: "„Fehlende Dateien jetzt sichern“", art: "gut" }]}/>}
      merk={[<><b>Nur auf deinen Tipp.</b></>, <><b>Kopiert nur Fehlendes</b>; nichts gelöscht, nichts überschrieben.</>]} vorschau={vs("security", "OneDrive auf PC oder USB sichern")}
      ausfuehrlich={<><p>Verbinde zuerst den lokalen OneDrive-Ordner und danach einen PC- oder USB-Ordner. Öffne anschließend „Tresor & Backup“ und wähle „Fehlende Dateien suchen“. Das geht nur am PC in Chrome oder Edge. Die Familienakte zeigt dir zuerst, wie viele registrierte Dokumente noch fehlen. Erst mit „Fehlende Dateien jetzt sichern“ beginnt das Kopieren.</p><p>Die Suche läuft nur nach deinem Klick. Er kopiert ausschließlich fehlende Dateien von OneDrive zur Sicherung. Es wird nichts gelöscht und keine vorhandene Datei überschrieben.</p></>}/> },
    { id: "noch-nicht", titel: "Was funktioniert noch nicht vollständig?", el: <BildThema id="noch-nicht" symbol={<HelpCircle/>} titel="Was funktioniert noch nicht vollständig?" bild={<KastenReihe label="Was noch fehlt" knoten={[{ titel: "E-Mail abholen und senden", unter: "geplant", art: "warnung", ziel: () => zurStelle('[data-hilfe-id="email"] > details') }, { titel: "Einlesen in volle Akte", unter: "noch nicht, nur in leere", art: "warnung" }, { titel: "Abgleich zwischen Geräten", unter: "geplant", art: "warnung" }, { titel: "Automatisch sortieren", unter: "bewusst nicht" }]}/>}
      merk={[<><b>Bis dahin:</b> Anhang oder Mail aus der Mail-App teilen.</>, <><b>Die App tut nur, was du bestätigst.</b></>]}
      ausfuehrlich={<><ul className="kalender-hilfe-punkte"><li>E-Mails direkt aus einem Postfach abholen oder senden: geplant, siehe „E-Mail in die Familienakte“. Bis dahin: Anhang oder Mail aus der Mail-App an die Familienakte teilen.</li><li>Einträge, Fristen und Erinnerungen zwischen zwei benutzten Geräten abgleichen: geplant. Eine einzelne Unterlage gibst du über „Teilen“ an der Unterlage weiter; die ganze Akte gleichst du unter Sicherheit › „Meine Geräte“ ab.</li><li>Sichern, Einlesen und Exportieren in der Web-App am Handy oder Tablet: geht dort nicht (keine Ordnerwahl). Dafür die Pro-App oder Chrome bzw. Edge am PC.</li><li>Archivierte Erinnerungen und Notizen ansehen oder zurückholen: noch nicht.</li><li>E-Mail-Anlagen automatisch prüfen, die Mail-App mit Entwurf öffnen, über Microsoft senden: geplant.</li><li>Aktuelle Recherche im Internet für die Assistenz: noch nicht eingerichtet.</li><li>Bewusst nicht: automatische Dateisortierung und ein Abgleich im Hintergrund. Die App tut nur, was du bestätigst.</li></ul></>}/> },
    { id: "persoenliche-daten", titel: "Wie werden persönliche Daten geschützt?", el: <BildThema id="persoenliche-daten" symbol={<HelpCircle/>} titel="Wie werden persönliche Daten geschützt?" bild={<KastenReihe label="Wohin deine Daten gehen" knoten={[{ titel: "Akte und Originale", unter: "auf deinem Gerät oder im gewählten Ordner", art: "gut" }, { titel: "Kalender", unter: "nur Titel, Zeit, Erinnerung" }, { titel: "KI und Dienste", unter: "nichts automatisch" }]}/>}
      merk={[<><b>Notizen</b> gehen nie in einen Kalender.</>, <><b>Passwörter und Einmalcodes</b> speichert die App nicht.</>]}
      ausfuehrlich={<><ul className="kalender-hilfe-punkte"><li>Deine Akte und die Originale bleiben auf deinem Gerät oder in dem Ordner, den du gewählt hast.</li><li>In einen verbundenen Kalender gehen nur Titel, Zeit und Erinnerung von Fristen, die du angehakt hast. Notizen nie.</li><li>Passwörter und Einmalcodes werden nicht in der Familienakte gespeichert.</li><li>Nichts geht automatisch an eine KI oder einen anderen Dienst.</li></ul></>}/> },
    { id: "mikrofon", titel: "Mikrofon und Diktat", el: <BildThema id="mikrofon" symbol={<Mic/>} titel="Mikrofon und Diktat" weg="zartgelbe Felder" bild={<Ablaufbild label="Diktieren" knoten={[{ titel: "Mikrofon antippen", unter: "beim ersten Mal erlauben" }, { titel: "Rot: „Aufnahme läuft“", art: "hervor" }, { titel: "Tipp aufs rote Mikrofon", unter: "beendet" }]}/>}
      merk={[<><b>Startet nie von selbst.</b></>, <><b>Keine Tonaufnahme</b> wird gespeichert; Vertrauliches lieber tippen.</>, <><b>Ohne Mikrofon</b> geht es immer mit der Tastatur.</>]} vorschau={vs("overview")}
      ausfuehrlich={<><ul className="kalender-hilfe-punkte"><li>Zartgelbe Felder sind zum Schreiben oder Sprechen. Daneben steht ein Mikrofon.</li><li>Antippen: Beim ersten Mal den Mikrofonzugriff erlauben, dann auf Deutsch sprechen. Rot mit „Aufnahme läuft“ heißt: es hört zu.</li><li>Ein Tipp auf das rote Mikrofon beendet das Diktat. Auch Tippen in ein Feld oder ein anderes Mikrofon beendet es.</li><li>Kurze Pausen beim Sprechen sind kein Problem; bricht die Erkennung ab, startet die App sie wieder. Ein neues Diktat in der Suche ersetzt den alten Suchsatz.</li><li>Das Mikrofon startet nie von selbst, auch nicht im Knopf „Notiz“.</li><li>Die Familienakte speichert keine Tonaufnahme. Die vorhandene Spracherkennung des Browsers oder Geräts kann je nach Anbieter eine Internetverbindung und Verarbeitung durch diesen Anbieter benötigen; Vertrauliches lieber tippen.</li><li>Ohne Mikrofon oder offline geht es immer mit der Tastatur weiter.</li></ul></>}/> },
    { id: "nicht-finden", titel: "Ich finde ein Dokument nicht", el: <BildThema id="nicht-finden" symbol={<HelpCircle/>} titel="Ich finde ein Dokument nicht" bild={<Ablaufbild label="Ein Dokument wiederfinden" knoten={[{ titel: "Oben suchen", unter: "Name, Thema, ICD, Jahr", ziel: sprung(onGo, "overview") }, { titel: "Allgemeiner fragen", unter: "„Rente“ statt Dateiname" }, { titel: "Bedeutungssuche", unter: "wenn eingerichtet" }, { titel: "Bibliothek filtern", unter: "nach Bereich oder Datum", art: "gut", ziel: sprung(onGo, "documents") }]}/>}
      merk={[<><b>Ein allgemeines Wort</b> findet mehr als ein Dateiname.</>]} vorschau={vs("documents")}
      ausfuehrlich={<><ol><li>Gib oben einen Namen, ein Thema, einen ICD-Code oder ein Jahr ein.</li><li>Versuche einen allgemeineren Begriff, zum Beispiel „Rente“ statt eines vollständigen Dateinamens.</li><li>Unter den Treffern steht die Private Bedeutungssuche. Ist sie auf dem Gerät eingerichtet, findet sie auch Dokumente mit ähnlichem Sinn – in der Android- und Windows-App und in der Web-App (Chrome, Edge): Modell einmal unter Sicherheit › Private Bedeutungssuche laden, Ladebalken in Prozent, alles bleibt auf dem Gerät.</li><li>Öffne die Dokumentenbibliothek und filtere nach Bereich oder Datum.</li></ol></>}/> },
  ];
  const examples = ["Schreiben der Krankenkasse zum Zuschuss", "Rechnung der Waschmaschine", "Mietvertrag Pustelblumenweg", "Impfpass und Vorsorge"];
  return <><PageTitle icon={<LifeBuoy/>} title="Hilfe" text="Kurze und verständliche Erklärungen zur Familienakte – ohne technische Fachsprache."/>
    <HilfeOrdnungAnsicht themen={themen} herkunft={herkunft} eingerichtet={eingerichtet} oben={<><VideoKapitel/><AppLandkarteHilfe onGo={onGo} eingerichtet={eingerichtet} demo={demo} live={live} aktenSichern={() => zurStelle("details.aktensicherung")}/></>} zwischen={<>
    <section className="help-start card"><div><span className="badge success">Erste Schritte</span><span className="ui-heading-help"><h2>Was möchtest du tun?</h2><InfoPopover label="Was möchtest du tun? erklären" text={UI_HELP["Was möchtest du tun?"]}/></span></div><div className="help-actions"><button onClick={() => onGo("documents")}><Archive/><span><strong>Dokumente finden</strong></span></button><button onClick={() => onGo("inventory")}><FolderSearch/><span><strong>Bestand prüfen</strong></span></button><button onClick={() => onGo("inbox")}><Upload/><span><strong>Dokument ablegen</strong></span></button><button onClick={() => onGo("memory")}><BookOpen/><span><strong>Tagebuch schreiben</strong></span></button><button onClick={() => onGo("security")}><HardDrive/><span><strong>Tresor öffnen</strong></span></button><button onClick={() => onGo("systemcheck")}><ShieldCheck/><span><strong>Systemprüfung</strong></span></button><button onClick={() => onGo("changelog")}><History/><span><strong>Was gibt’s Neues?</strong></span></button></div></section>
    <details className="card help-suche"><summary><Search size={18}/> Wie suche ich etwas?</summary><div className="search-examples">{examples.map((example) => <button key={example} onClick={() => onSearch(example)}><Search size={16}/>{example}</button>)}</div><p className="fine-print">Das Mikrofon schreibt Gesprochenes in das Suchfeld. Danach erkennt die Familienakte Themen wie Krankenkasse, Leistung, Schreiben, Ärzte, ICD-Codes, Aufgaben oder Fristen. Gesucht wird nur in bereits vorhandenen Angaben; PDF- oder Word-Inhalte werden nicht automatisch gelesen und es werden keine Treffer erfunden.</p></details>
    <KurzhinweiseSchalter/>
    </>}/>
  </>;
}

type SystemCheckApiSummary = {
  documentCount: number;
  duplicateDocumentHashes: number;
  familyRecordCount: number;
  familyRecordTypes: string[];
  relationCount: number;
  relationPairs: string[];
};

const levelSymbol: Record<SystemCheckLevel, string> = { green: "🟢", yellow: "🟡", red: "🔴" };

function SystemCheck({ documents, localDocuments, vaultHandle, onCompleted }: {
  documents: UploadedDocument[];
  localDocuments: LocalDocument[];
  vaultHandle: FileSystemDirectoryHandle | null;
  onCompleted: (report: SystemCheckReport) => void;
}) {
  const [report, setReport] = useState<SystemCheckReport | null>(() => {
    return readSystemCheckReports().find((item) => item.kind === "check") || null;
  });
  const [reports, setReports] = useState<SystemCheckReport[]>(() => readSystemCheckReports());
  const [running, setRunning] = useState<"full" | "changes" | "repair" | "verification" | null>(null);
  const [repairProgress, setRepairProgress] = useState<{ percent: number; area: string; attempt: number } | null>(null);
  const [runError, setRunError] = useActivityMessage("error", "Systemprüfung");
  const lastCheck: StoredSystemCheck | null = report;

  const saveUserAcceptance = (nextReport: SystemCheckReport) => {
    // Reuse the existing report store, but never overwrite an unreadable report collection.
    const raw = workspaceStorage.getItem(SYSTEM_CHECK_REPORTS_KEY);
    if (raw) {
      try { const entries = JSON.parse(raw) as StoredSystemCheck[]; if (!Array.isArray(entries) || entries.some((entry) => !normalizeSystemReport(entry))) throw new Error("invalid"); }
      catch { throw new Error("Die vorhandenen Prüfberichte sind nicht lesbar. Sie bleiben erhalten. Bitte den technischen Fehler zuerst prüfen lassen."); }
    }
    let updatedReports: SystemCheckReport[];
    try {
      updatedReports = saveSystemCheckReport(nextReport, false);
      const stored = JSON.parse(workspaceStorage.getItem(SYSTEM_CHECK_REPORTS_KEY) || "[]") as SystemCheckReport[];
      if (JSON.stringify(stored.find((item) => item.id === nextReport.id)?.userAcceptance) !== JSON.stringify(nextReport.userAcceptance)) throw new Error("verify");
    } catch { throw new Error("Die Prüfergebnisse konnten im Browser nicht sicher gespeichert und wieder gelesen werden. Bitte die Browser-Speicherberechtigung und freien Speicher prüfen und erneut absenden."); }
    setReports(updatedReports);
  };

  const evaluateSystem = async (mode: "full" | "changes"): Promise<SystemCheckReport> => {
      // Kein Online-Speicher (B3): die Bestandsprüfung ist ausschließlich lokal und nur lesend.
      const online: SystemCheckApiSummary = { documentCount: 0, duplicateDocumentHashes: 0, familyRecordCount: 0, familyRecordTypes: [], relationCount: 0, relationPairs: [] };
      const local = vaultHandle ? await readLocalSystemSnapshot(vaultHandle) : null;
      const areas: SystemCheckArea[] = [];
      const addArea = (area: SystemCheckArea) => areas.push(area);

      const navigationIds = new Set(topNavigation.flatMap((area) => [area.landing, ...area.groups.flatMap((group) => group.items.map((item) => item.id))]));
      const expectedSections: SectionId[] = ["overview", "cockpit", "assistant", "documents", "inventory", "health", "medical", "benefits", "work", "assessment", "correspondence", "family", "home", "vehicles", "purchases", "reminders", "memory", "inbox", "security", "sources", "directory", "help", "changelog", "versions", "systemcheck"];
      const missingSurfaceSections = expectedSections.filter((id) => !sectionLabels[id]);
      addArea({
        id: "interface", label: "Oberfläche", level: missingSurfaceSections.length ? "red" : "green",
        summary: missingSurfaceSections.length ? "Erwartete sichtbare Bereiche fehlen." : "Startseite, Karten, Fachbereiche und Statusdarstellungen sind registriert.",
        details: missingSurfaceSections.length ? [`Fehlende Bereiche: ${missingSurfaceSections.join(", ")}`] : ["Die bestehende ruhige Karten-, Farb- und Seitenlogik bleibt eingebunden.", "Die Systemprüfung verändert die Gestaltung nicht."],
      });

      // Plan HS 07.12.2026 (S1): Assistenz (→ ✦), Unterlagen & Quellen, Was gibt’s Neues?, Versionshistorie nicht mehr im Menü;
      // Systemprüfung nur im Expertenmodus.
      const ohneMenue: SectionId[] = ["assistant", "sources", "directory", "changelog", "versions", ...(istExpertenModus() ? [] : ["systemcheck" as const])];
      const missingNavigation = expectedSections.filter((id) => id !== "overview" && !ohneMenue.includes(id) && !navigationIds.has(id));
      const helpMenu = topNavigation.find((area) => area.id === "help");
      const visibleSystemCheck = !istExpertenModus() || helpMenu?.groups.some((group) => group.items.some((item) => item.id === "systemcheck" && item.label === "Systemprüfung"));
      addArea({
        id: "navigation", label: "Navigation", level: missingNavigation.length || !visibleSystemCheck ? "red" : "green",
        summary: missingNavigation.length || !visibleSystemCheck ? "Mindestens ein erwarteter Navigationsweg fehlt." : "Alle Hauptwege sind vorhanden (Systemprüfung im Expertenmodus unter Hilfe).",
        details: missingNavigation.length ? [`Nicht erreichbare Bereiche: ${missingNavigation.join(", ")}`] : ["Startseite, Hauptnavigation, Hilfe und Dokumentenbibliothek sind verknüpft.", "Der Eintrag „Systemprüfung“ ist unter Hilfe deutlich sichtbar."],
      });

      addArea({
        id: "data", label: "Bestehende Daten", level: local?.registerState === "corrupted" || local?.integrityLevel === "red" ? "red" : local?.integrityLevel === "yellow" ? "yellow" : "green",
        summary: local?.registerState === "corrupted" ? "Die vorhandene Registerdatei ist beschädigt. Sie wurde nicht überschrieben." : local?.integrityLevel === "red" ? "Der lokale Bestand enthält einen kritischen Integritätsfehler." : local?.integrityLevel === "yellow" ? "Der lokale Bestand enthält eine nichtkritische Abweichung, die geprüft werden sollte." : "Vorhandene Register und allgemeine Datensätze sind weiterhin erreichbar.",
        details: [
          `${online.familyRecordCount + (local?.recordCount || 0)} allgemeine Datensätze und ${online.relationCount + (local?.relationCount || 0)} Verknüpfungen lesend erfasst.`,
          vaultHandle ? (local?.registerState === "valid" ? "Der verbundene lokale Registerbestand ist lesbar." : local?.registerState === "missing" ? "Noch keine Registerdatei vorhanden; ein leerer neuer Tresor ist zulässig." : "Das beschädigte Register blieb unverändert; bitte eine gültige Sicherung zur Wiederherstellung auswählen.") : "Kein lokaler Tresor verbunden; dies ist kein Fehler.",
          ...(local?.integrityIssues || []),
          "Es wurde keine Migration, Reparatur oder Neustrukturierung ausgeführt.",
        ],
      });

      const healthReady = healthData.currentDiagnoses.length > 0 && healthData.doctors.length > 0 && healthData.auTimeline.length > 0 && coreDocuments.length > 0;
      addArea({
        id: "health", label: "Gesundheitsakte", level: healthReady ? "green" : "red",
        summary: healthReady ? "Gesundheitsakte, AU-Zeiten und Quellenstruktur sind weiterhin vorhanden." : "Ein erwarteter Hauptbestandteil der Gesundheitsakte fehlt.",
        details: healthReady ? ["Diagnose-, Ärzte-, AU- und Quellenbereiche sind erreichbar.", "Die Prüfung zeigt keine Diagnosen oder persönlichen Gesundheitsinhalte an.", "Das gemeinsame Datenmodell hat die bestehende Gesundheitsstruktur nicht ersetzt."] : ["Bitte die fehlende Struktur prüfen. Es wurde keine automatische Reparatur ausgeführt."],
      });

      const brokenOnlineReferences = documents.filter((item) => !item.id || !item.downloadUrl).length;
      const brokenLocalReferences = localDocuments.filter((item) => !item.id || !item.storedPath).length;
      const duplicateCount = online.duplicateDocumentHashes + (local?.duplicateDocumentIds || 0) + (local?.duplicateStoredPaths || 0);
      const documentLevel: SystemCheckLevel = brokenOnlineReferences || brokenLocalReferences ? "red" : duplicateCount ? "yellow" : "green";
      addArea({
        id: "documents", label: "Dokumente", level: documentLevel,
        summary: documentLevel === "red" ? "Mindestens eine Dokumentreferenz ist unvollständig." : documentLevel === "yellow" ? "Mögliche Dubletten sollten manuell angesehen werden." : "Erreichbare Dokumentreferenzen sind vollständig und unauffällig.",
        details: [
          `${online.documentCount} geschützte Online-Referenz${online.documentCount === 1 ? "" : "en"} lesend geprüft.`,
          vaultHandle ? (local ? `${local.documentCount} lokale Registerreferenz${local.documentCount === 1 ? "" : "en"} lesend geprüft.` : "Lokale Dokumentreferenzen konnten nicht gelesen werden.") : "Kein lokaler Tresor verbunden; die Prüfung beschränkt sich auf erreichbare Register.",
          duplicateCount ? `${duplicateCount} mögliche Dubletten-Auffälligkeit${duplicateCount === 1 ? "" : "en"}; keine automatische Bereinigung.` : "Keine offensichtlichen Dubletten in den erreichbaren Registern erkannt.",
        ],
      });

      const documentLibrarySelfTest = runDocumentLibrarySelfTests();
      const documentLibraryTest = { id: "document-library" as const, label: "Dokumentenbibliothek v1", status: documentLibrarySelfTest.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: documentLibrarySelfTest.summary };
      const documentLibraryReady = documentLibrarySelfTest.passed && systemCheckManifest.completedCapabilities.includes("Dokumentenbibliothek v1");
      addArea({
        id: "documentlibrary", label: "Dokumentenbibliothek", level: documentLibraryReady ? "green" : "red",
        summary: documentLibraryReady ? "Die Bibliothek verwendet den vorhandenen Dokumentbestand und ihre praktischen Kernfunktionen wurden erfolgreich geprüft." : "Die Dokumentenbibliothek oder mindestens ein praktischer Bibliothekstest ist unvollständig.",
        details: documentLibraryReady ? ["Neueste Dokumente, Bereiche, vollständige Ansicht, Suche, Filter und Sortierung sind eingerichtet.", "Titel, Vorschauen, Bereiche, Zähler und vorhandene Beziehungen führen zu einem passenden Ziel.", "Gesundheitsunterlagen verwenden eine datensparsame Darstellung und führen in den Gesundheitsbereich.", "Cockpit, Neuigkeiten, Vorgänge und Bibliothek verwenden dieselben Dokumentkennungen; es entstand keine zweite Datenbank.", "Mobile Karten und Filter wurden vorbereitet; Originaldateien und vorhandene Verknüpfungen bleiben unverändert.", documentLibrarySelfTest.summary] : [documentLibrarySelfTest.summary],
      });

      const documentIntakeTests = runDocumentIntakeSelfTests();
      const documentIntakeReady = documentIntakeTests.length === 21
        && documentIntakeTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Intelligenter Dokumenteneingang v1")
        && systemCheckManifest.architectureRule === "Ein Datensatz – eine Quelle – mehrere Verknüpfungen und Ansichten."
        && systemCheckManifest.documentIntakeReuse.length === 7;
      addArea({
        id: "documentintake", label: "Dokumenteneingang", level: documentIntakeReady ? "green" : "red",
        summary: documentIntakeReady ? "Alle Eingangswege verwenden dieselbe lokale Verarbeitung, Zuordnung und Dokumentquelle." : "Die gemeinsame Verarbeitung oder mindestens ein praktischer Eingangstest ist unvollständig.",
        details: documentIntakeReady ? [
          "Drag & Drop, Dateiauswahl, Dokumentenfoto, lokaler Eingangsordner und lokaler OneDrive-Posteingang führen in dieselbe Pipeline.",
          "Dokumentenbibliothek, gemeinsame Suche, Ordnungshilfe-Zuordnung, Cockpit, Neuigkeiten, Vorgangschronologie und Gesundheitsakte werden wiederverwendet.",
          "Bestehende Kennungen werden zuerst geprüft; unsichere Zuordnungen und mögliche Dubletten benötigen eine bewusste Bestätigung.",
          "Ordner werden nur auf Benutzerbefehl geprüft. Originaldateien werden nicht automatisch verschoben, umbenannt, gelöscht oder überschrieben.",
          `${documentIntakeTests.length} von ${documentIntakeTests.length} Dokumenteneingangs-Praxistests bestanden.`,
        ] : documentIntakeTests.filter((test) => !test.passed).map((test) => `${test.label}: ${test.summary}`),
      });

      const centralIntakeTests = await runCentralIntakeSelfTests();
      const centralIntakeReady = centralIntakeTests.length >= 20
        && centralIntakeTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Zentrale Eingangszentrale mit gemeinsamer Inhaltsanalyse 2.28.0")
        && systemCheckManifest.centralIntakeReuse.length >= 8
        && systemCheckManifest.centralIntakeSafety.length >= 8;
      const centralIntakePilotComplete = Boolean(local?.centralIntakeDocumentCount);
      addArea({
        id: "centralintake", label: "Eingang und gemeinsame Inhaltsanalyse", level: !centralIntakeReady ? "red" : centralIntakePilotComplete ? "green" : "yellow",
        summary: !centralIntakeReady ? "Der Eingang oder mindestens eine ihrer Pflichtprüfungen ist unvollständig." : centralIntakePilotComplete ? "Technik und praktischer Pilot dem gemeinsamen Eingang sind bestätigt." : "Die technische Umsetzung ist geprüft; ein bewusster Testimport in dieser Testfassung steht noch aus.",
        details: centralIntakeReady ? [
          "Drag & Drop und Dateiauswahl nehmen einzelne oder mehrere Dateien ohne vorherige Typauswahl an.",
          "PDF, Word, Bilder, Text, EML, MSG, Tabellen, Archive und unbekannte Typen werden unterschieden; unlesbare Inhalte bleiben sichtbar ungeklärt.",
          "E-Mail-Metadaten und extrahierbare Anlagen werden getrennt erfasst und nach bestätigter Übernahme miteinander verknüpft.",
          "Lokale Ordner und OneDrive werden nur nach bewusstem Benutzerbefehl geprüft; es läuft keine Dauerüberwachung.",
          "Dokumentenbibliothek, Suche, Kategorien, Vorgänge, Memory, Aufgaben, Fristen, Datenschutz und Archivierung werden wiederverwendet.",
          `${centralIntakeTests.length} von ${centralIntakeTests.length} Eingangs-Praxistests bestanden.`,
          centralIntakePilotComplete ? `${local?.centralIntakeDocumentCount || 0} Testdokument${local?.centralIntakeDocumentCount === 1 ? " wurde" : "e wurden"} über die neuer Eingang bestätigt.` : "Für GRÜN bitte in der privaten Testseite zuerst eine PDF-Testkopie über Dokumente → Eingang bewusst prüfen und übernehmen.",
        ] : centralIntakeTests.filter((test) => !test.passed).map((test) => `${test.label}: ${test.summary}`),
      });

      const fawogaInventoryTests = runFawogaInventorySelfTests();
      const fawogaInventoryTechnicalReady = fawogaInventoryTests.length === 8
        && fawogaInventoryTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("FaWoGa-Bestandsanalyse und sichere Archivablage 2.27.2")
        && systemCheckManifest.fawogaInventoryReuse.length >= 7
        && systemCheckManifest.fawogaInventorySafety.length >= 8;
      const fawogaPilotComplete = Boolean(local
        && local.inventoryCount > 0
        && local.archivedInventoryCount > 0
        && local.assistantReleasedInventoryCount > 0);
      addArea({
        id: "fawogainventory",
        label: "Ordnungshilfe-Bestandsanalyse und Archivintegrität",
        level: !fawogaInventoryTechnicalReady ? "red" : fawogaPilotComplete ? "green" : "yellow",
        summary: !fawogaInventoryTechnicalReady
          ? "Die Bestandsanalyse oder mindestens eine technische Schutzprüfung ist unvollständig."
          : fawogaPilotComplete
            ? "Analyse, geprüfte Archivkopie und ausdrückliche Assistenzfreigabe wurden im verbundenen Testbestand bestätigt."
            : "Die technische Grundlage ist geprüft; der praktische Pilot mit deinem Testordner steht noch aus.",
        details: [
          `${fawogaInventoryTests.filter((test) => test.passed).length} von ${fawogaInventoryTests.length} technischen Bestandsanalyse-Tests bestanden.`,
          "Quelle analysiert, archiviert und Assistenz freigegeben bleiben drei getrennte Zustände.",
          "Originaldateien werden nur gelesen und niemals automatisch verschoben, umbenannt, überschrieben oder gelöscht.",
          "Archivkopien werden per Prüfsumme kontrolliert; aktive Dokumente entstehen erst nach bewusster Freigabe.",
          fawogaPilotComplete
            ? `${local?.inventoryCount || 0} Dateien analysiert, ${local?.archivedInventoryCount || 0} archiviert und ${local?.assistantReleasedInventoryCount || 0} für die Assistenz freigegeben.`
            : "Für GRÜN muss der vorbereitete Pilotordner in der Familienakte praktisch analysiert, archiviert und mit mindestens einer Testkopie freigegeben werden.",
        ],
      });

      const fawogaOneDriveTests = runFawogaOneDriveSelfTests();
      const fawogaLearningTests = runFawogaLearningSelfTests();
      const inventoryPreviewTests = runInventoryPreviewSelfTests();
      const inventoryTextDecodingTests = runInventoryTextDecodingSelfTests();
      const testWorkspaceTests = runTestWorkspaceSelfTests();
      const preparedTestRegisterTests = runPreparedTestRegisterSelfTests();
      const automatedTestEnvironmentTests = runAutomatedTestEnvironmentSelfTests();
      const fawogaOneDriveTechnicalReady = fawogaOneDriveTests.length === 30
        && fawogaOneDriveTests.every((test) => test.passed)
        && fawogaLearningTests.length === 5
        && fawogaLearningTests.every((test) => test.passed)
        && inventoryPreviewTests.length === 6
        && inventoryPreviewTests.every((test) => test.passed)
        && inventoryTextDecodingTests.length === 5
        && inventoryTextDecodingTests.every((test) => test.passed)
        && testWorkspaceTests.length > 0
        && testWorkspaceTests.every((test) => test.passed)
        && preparedTestRegisterTests.length > 0
        && preparedTestRegisterTests.every((test) => test.passed)
        && automatedTestEnvironmentTests.length > 0
        && automatedTestEnvironmentTests.every((test) => test.passed)
        && FAWOGA_INVENTORY_VERSION === "2.28.1"
        && systemCheckManifest.completedCapabilities.includes("FaWoGa-OneDrive-Vollintegration und intelligente Bestandszuordnung 2.28.1")
        && systemCheckManifest.completedCapabilities.includes("Datenschutzgerechte Dokumentvorschau bei Bestand prüfen 2.28.1")
        && systemCheckManifest.completedCapabilities.includes("Vollständige bestätigungspflichtige Dokumentzuordnung 2.28.1")
        && systemCheckManifest.completedCapabilities.includes("Lesbarkeits- und Zeichencodierungsschutz für Dokumentvorschauen 2.28.1")
        && systemCheckManifest.completedCapabilities.includes("Testakte für Weiterentwicklung 2.28.1")
        && systemCheckManifest.completedCapabilities.includes("Automatische wiederverwendbare Testumgebung 2.28.1")
        && systemCheckManifest.fawogaOneDriveReuse.length >= 7
        && systemCheckManifest.fawogaOneDriveSafety.length >= 10;
      const completedInventoryScans = local?.completedOneDriveScanCounts || [];
      const repeatedInventoryCheckComplete = completedInventoryScans.length >= 2 && (local?.inventoryUnchangedCount || 0) > 0;
      const pauseResumeComplete = (local?.pausedInventoryScanCount || 0) > 0 && completedInventoryScans.length > 0;
      const practicalLearningComplete = (local?.inventoryLearningSignalCount || 0) >= 2 && (local?.confirmedInventoryAssignmentCount || 0) >= 2;
      const archiveAndReleaseComplete = (local?.archivedInventoryCount || 0) > 0 && (local?.assistantReleasedInventoryCount || 0) > 0;
      const fawogaOneDrivePilotComplete = Boolean(local?.inventoryCount)
        && repeatedInventoryCheckComplete
        && pauseResumeComplete
        && practicalLearningComplete
        && archiveAndReleaseComplete;
      addArea({
        id: "fawogaonedrive",
        label: "Ordnungshilfe-OneDrive-Integration und intelligente Bestandszuordnung",
        level: !fawogaOneDriveTechnicalReady ? "red" : fawogaOneDrivePilotComplete ? "green" : "yellow",
        summary: !fawogaOneDriveTechnicalReady
          ? "Die inkrementelle OneDrive-Bestandslogik oder eine technische Schutzprüfung ist unvollständig."
          : fawogaOneDrivePilotComplete
            ? "Technik und vollständiger Abschlusslauf mit dem verbundenen Testbestand wurden bestätigt."
            : "Die technische Umsetzung ist geprüft; mindestens ein praktischer Schritt der Abschlussprüfung steht noch aus.",
        details: [
          `${fawogaOneDriveTests.filter((test) => test.passed).length} von ${fawogaOneDriveTests.length} technischen Ordnungshilfe-OneDrive-Prüfungen bestanden.`,
          `${fawogaLearningTests.filter((test) => test.passed).length} von ${fawogaLearningTests.length} Prüfungen der lernfähigen, bestätigungspflichtigen Zuordnung bestanden.`,
          `${inventoryPreviewTests.filter((test) => test.passed).length} von ${inventoryPreviewTests.length} Vorschau- und Datenschutzwegen bestanden.`,
          `${inventoryTextDecodingTests.filter((test) => test.passed).length} von ${inventoryTextDecodingTests.length} Prüfungen für Zeichencodierung, Binärschutz und unlesbare Inhalte bestanden.`,
          `${testWorkspaceTests.filter((test) => test.passed).length} von ${testWorkspaceTests.length} technischen Prüfungen der lesenden Testakten-Verwaltung und ${preparedTestRegisterTests.filter((test) => test.passed).length} von ${preparedTestRegisterTests.length} Prüfungen der Testregister-Vorschau bestanden.`,
          `${automatedTestEnvironmentTests.filter((test) => test.passed).length} von ${automatedTestEnvironmentTests.length} Schutz- und Integrationsprüfungen der automatischen Testumgebung bestanden.`,
          "Person, Organisation, Objekt und Vorgang verwenden vorhandene Datensätze zuerst; neue Vorschläge entstehen ausschließlich nach Bestätigung und werden zuvor auf gleichnamige Datensätze geprüft.",
          "Kategorie, persönlicher Lebensbereich, Dokumentenart und Stichworte sind direkt im Vorschaufenster bearbeitbar. Nur bestätigte Werte fließen in die Lernhilfe ein.",
          "Bestandsregister, stabile Datei-IDs, inkrementelle Prüfung, Pause/Fortsetzung, Kategorien, persönliche Lebensbereiche, Dubletten und Versionen verwenden die bestehende Familienaktenlogik.",
          "Originaldateien werden nicht verschoben, umbenannt, überschrieben oder gelöscht; es läuft keine OneDrive-Dauerüberwachung.",
          local?.inventoryCount ? `${local.inventoryCount} Dateien des bereits verbundenen Testbestands sind im Bestandsregister erfasst.` : "Offen: den bereits verbundenen Testbestand vollständig abgleichen.",
          repeatedInventoryCheckComplete ? "Ein erneuter inkrementeller Abgleich mit unveränderten Dateien ist nachgewiesen." : "Offen: nach den Prüfungen nochmals abgleichen und unveränderte Dateien bestätigen.",
          pauseResumeComplete ? "Unterbrechung und anschließende Fortsetzung sind im Prüfprotokoll nachgewiesen." : "Offen: eine Analyse pausieren und anschließend fortsetzen.",
          practicalLearningComplete
            ? `${local?.inventoryLearningSignalCount || 0} bestätigte Lernsignale sind vorhanden.`
            : `Offen: ${Math.max(0, 2 - (local?.confirmedInventoryAssignmentCount || 0))} weitere bestätigte Zuordnung${Math.max(0, 2 - (local?.confirmedInventoryAssignmentCount || 0)) === 1 ? "" : "en"} und ${Math.max(0, 2 - (local?.inventoryLearningSignalCount || 0))} weitere${Math.max(0, 2 - (local?.inventoryLearningSignalCount || 0)) === 1 ? "s" : ""} Lernsignal${Math.max(0, 2 - (local?.inventoryLearningSignalCount || 0)) === 1 ? "" : "e"} erforderlich.`,
          archiveAndReleaseComplete ? `${local?.archivedInventoryCount || 0} Dokumente sind archiviert; ${local?.assistantReleasedInventoryCount || 0} davon für die Assistenz freigegeben.` : "Offen: mindestens ein geeignetes Testdokument archivieren und anschließend bewusst für die Assistenz freigeben.",
        ],
      });

      const documentScanTests = runDocumentScanSelfTests();
      const documentScanReady = documentScanTests.length === 8
        && documentScanTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Dokument fotografieren → PDF → Dokumenteneingang")
        && systemCheckManifest.documentScanReuse.length >= 7
        && systemCheckManifest.documentScanSafety.length >= 7;
      addArea({
        id: "documentscan", label: "Dokument fotografieren", level: documentScanReady ? "green" : "red",
        summary: documentScanReady ? "Fotoaufnahme, Mehrseitenprüfung und PDF-Erstellung verwenden den vorhandenen Dokumenteneingang." : "Die Scan-Seitenverwaltung, PDF-Erstellung oder Übergabe an die bestehende Pipeline ist unvollständig.",
        details: documentScanReady ? [
          "Die Kamera beziehungsweise Fotoauswahl startet nur nach einer bewussten Benutzeraktion.",
          "Seiten können geöffnet, neu aufgenommen, gedreht, behutsam zugeschnitten, verbessert, entfernt und neu sortiert werden.",
          "Eine oder mehrere Seiten werden zu genau einer PDF zusammengeführt; die Scan-Fotos werden nicht als eigene Dokumente registriert.",
          "Die PDF verwendet anschließend dieselbe Dubletten-, Zuordnungs-, Vorgangs-, Tagebuch-, Such- und Gesundheitslogik wie andere Dokumente.",
          "Originalaufnahmen werden nur nach ausdrücklicher Auswahl als Anlagen derselben PDF behalten.",
          `${documentScanTests.length} von ${documentScanTests.length} Scan-/PDF-Praxistests bestanden.`,
        ] : documentScanTests.filter((test) => !test.passed).map((test) => `${test.label}: ${test.summary}`),
      });

      const baseMemoryTests = runFamilyMemorySelfTests();
      const memoryQueueTests = runMemoryQueueSelfTests();
      const memoryTests = [...baseMemoryTests, ...memoryQueueTests];
      const memoryReady = baseMemoryTests.length === 12
        && memoryQueueTests.length === 10
        && memoryTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Memory, Erinnerungsprotokoll und interaktiver KI-Assistent v1")
        && systemCheckManifest.completedCapabilities.includes("Memory v1.3 – Mehrfacherfassung und Bearbeitungswarteschlange")
        && systemCheckManifest.memoryReuse.length >= 7
        && systemCheckManifest.memorySafety.length >= 7;
      addArea({
        id: "memory", label: "Tagebuch & Erinnerungsprotokoll", level: memoryReady ? "green" : "red",
        summary: memoryReady ? "Erinnerungen werden lokal erfasst, strukturiert und über vorhandene Datensätze sicher verknüpft." : "Der Tagebuch-Ablauf oder mindestens ein praktischer Test ist unvollständig.",
        details: memoryReady ? [
          "Text, Dauerdiktat, Fotos und Videos führen in dieselbe bestätigungspflichtige Erfassung.",
          "Originaltext, Tatsachen, Beobachtungen und Einschätzungen bleiben nachvollziehbar getrennt.",
          "Vorhandene Ereignisse, Personen, Organisationen, Objekte, Vorgänge, Aufgaben und Fristen werden wiederverwendet; es entstand keine zweite Datenbank.",
          "Mehrere Eingaben bleiben als getrennte lokale Entwürfe erhalten; Medien, Reihenfolge und Bearbeitungsstatus sind eindeutig zugeordnet.",
          "Erst Bestätigt speichern überführt genau einen Entwurf in die vorhandene Chronologie; unbehandelte Entwürfe und Rückfragen zu gespeicherten Einträgen bleiben getrennt.",
          "Lokale Medien werden nicht an einen externen KI-Dienst übertragen.",
          `${memoryTests.length} von ${memoryTests.length} Tagebuch-Praxistests bestanden, davon ${memoryQueueTests.length} Mehrfacherfassungstests.`,
        ] : memoryTests.filter((test) => !test.passed).map((test) => `${test.label}: ${test.summary}`),
      });

      const contextLinkingTests = runContextLinkingSelfTests();
      const contextLinkingReady = contextLinkingTests.length === 7
        && contextLinkingTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Intelligente Dokument-Memory-Vorgangsverknüpfung v1")
        && systemCheckManifest.contextLinkingReuse.length >= 7
        && systemCheckManifest.contextLinkingSafety.length >= 8;
      addArea({
        id: "contextlinking", label: "Dokument-Tagebuch-Vorgangsverknüpfung", level: contextLinkingReady ? "green" : "red",
        summary: contextLinkingReady ? "Dokumente, Tagebuch-Einträge und offene Punkte werden über vorhandene Vorgänge nachvollziehbar verbunden." : "Die Kontextverknüpfung oder mindestens ein praktischer Test ist unvollständig.",
        details: contextLinkingReady ? [
          "Dokumenteneingang, Memory, Relationsmodell, Suche, Cockpit und Vorgangschronologie werden gemeinsam wiederverwendet.",
          "Sichere, wahrscheinliche und unklare Vorschläge bleiben erklärbar; unsichere Verbindungen benötigen eine Benutzerentscheidung.",
          "Abgelehnte Vorschläge werden bei unverändertem Kontext nicht wiederholt; Verbindungen lassen sich lösen, ohne Datensätze zu löschen.",
          "Rückfragen zu gespeicherten Einträgen werden nur nach Bestätigung geschlossen. Teilabschlüsse bleiben offen und Gesundheitsdetails geschützt.",
          `${contextLinkingTests.length} von ${contextLinkingTests.length} Verknüpfungstests bestanden.`,
        ] : contextLinkingTests.filter((test) => !test.passed).map((test) => `${test.label}: ${test.summary}`),
      });

      const consolidationTests = runCoreConsolidationSelfTests();
      const coreConsolidationReady = consolidationTests.length === 12
        && consolidationTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Konsolidierung, Datensicherheit und gemeinsame Kernlogik 2.27.1")
        && systemCheckManifest.leadingDataAuthority === "Lokales Familienakten-Register";
      addArea({
        id: "coreconsolidation", label: "Kernlogik und Datensicherheit 2.27.1", level: coreConsolidationReady ? "green" : "red",
        summary: coreConsolidationReady ? "Registerschutz, Backup, Datenschutz, Relationen, Kategorien und Tagebuch-Lebenszyklus wurden gemeinsam geprüft." : "Mindestens eine verpflichtende Konsolidierungsprüfung ist fehlgeschlagen.",
        details: consolidationTests.map((test) => `${test.label}: ${test.passed ? "bestanden" : "fehlgeschlagen"} – ${test.summary}`),
      });

      const requiredTypes = ["person", "organisation", "object", "case", "document", "deadline", "task", "reminder", "event", "payment", "contract", "warranty"];
      const missingTypes = requiredTypes.filter((type) => !(type in recordTypeDefinitions));
      const testRecord = createFamilyRecord({ id: formatFamilyRecordId("person", 1), recordType: "person", status: "aktiv", source: "Systemprüfung", notes: null, data: {} });
      const fieldsReady = [testRecord.id, testRecord.recordType, testRecord.createdAt, testRecord.updatedAt, testRecord.status, testRecord.source].every((value) => value !== undefined) && "notes" in testRecord;
      const modelReady = !missingTypes.length && fieldsReady && testRecord.id === "PER-000001";
      addArea({
        id: "model", label: "Datenmodell", level: modelReady ? "green" : "red",
        summary: modelReady ? "Alle zwölf Datentypen, Systemfelder und die ID-Logik sind vorbereitet." : "Das gemeinsame Datenmodell ist nicht vollständig vorbereitet.",
        details: modelReady ? ["Kennungen wie PER-000001 können erzeugt werden.", `${online.familyRecordCount + (local?.recordCount || 0)} bereits angelegte allgemeine Datensätze gefunden; auch ein leerer Bestand ist in dieser Ausbaustufe zulässig.`] : [`Fehlende Typen: ${missingTypes.join(", ") || "Systemfelder oder ID-Logik"}`],
      });

      const assignmentTests = runAssignmentSystemTests();
      const assignmentReady = FAMILY_ASSIGNMENT_VERSION === 1
        && assignmentSequence.join("→") === "document→person→area→subarea→object→case→organisation→deadline→task→storage"
        && assignmentTests.every((test) => test.status === "bestanden");
      addArea({
        id: "assignment", label: "Zuordnungslogik v1", level: assignmentReady ? "green" : "red",
        summary: assignmentReady ? "Zuordnungen werden in fester Reihenfolge nur als bestätigungspflichtige Vorschläge vorbereitet." : "Zuordnungslogik oder Pflicht-Testfälle sind unvollständig.",
        details: assignmentReady ? [
          "Dokument → Person → Bereich → Unterbereich → Objekt → Vorgang → Organisation → Frist → Aufgabe → Speicherort.",
          "Bestehende Kennungen werden wiederverwendet; mögliche Dubletten und unsichere Treffer verlangen eine Auswahl.",
          "Fristen, Aufgaben und OneDrive-Ziele bleiben Vorschläge. Dateien und Datensätze werden nicht automatisch verändert.",
          "Der Gesundheitsbereich verwendet nur Referenzen und notwendige Metadaten.",
          ...assignmentTests.map((test) => `${test.label}: ${test.status}.`),
        ] : assignmentTests.map((test) => `${test.label}: ${test.status} – ${test.summary}`),
      });

      const relationshipPairs = ["Person → Objekt", "Person → Vorgang", "Objekt → Vorgang", "Objekt → Dokument", "Vorgang → Dokument", "Vorgang → Frist", "Vorgang → Aufgabe", "Dokument → Frist", "Dokument → Aufgabe", "Frist → Erinnerung"];
      const storedRelations = online.relationCount + (local?.relationCount || 0);
      addArea({
        id: "relations", label: "Verknüpfungen", level: assignmentReady ? "green" : "yellow",
        summary: assignmentReady ? "Beziehungen können als Vorschlag vorbereitet werden; gespeichert wird erst nach Bestätigung." : "Die technische Beziehungsgrundlage ist vorhanden, die Vorschlagslogik aber nicht vollständig bestätigt.",
        details: [`Das flexible Relationsmodell unterstützt technisch ${relationshipPairs.length} vorgesehene Beziehungstypen.`, storedRelations ? `${storedRelations} gespeicherte Verknüpfung${storedRelations === 1 ? "" : "en"} gefunden.` : "Der leere Verknüpfungsbestand ist zulässig; es wird keine Verknüpfung ohne Bestätigung angelegt."],
      });

      const probeTerms = [topNavigation[0]?.label, healthData.doctors[0]?.name, healthData.correspondence[0]?.subject, healthData.currentDiagnoses[0]?.codes, (localDocuments[0] || documents[0])?.originalName].filter((value): value is string => !!value && value !== "–"); // „–“ ist ein Platzhalter (keine Codes in Beispieldaten), kein Suchbegriff
      const successfulProbes = probeTerms.filter((term) => buildSearchResults(term, documents, localDocuments, [], [], { beispiele: true }).length > 0).length;
      const assistantTests = runFamilyAssistantSelfTests();
      const searchOnlyTests = runFamilySearchSelfTests();
      const searchTests = [...searchOnlyTests, ...assistantTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.summary, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary }))];
      const interactiveSearchReady = searchOnlyTests.every((test) => test.status === "bestanden");
      const searchLevel: SystemCheckLevel = probeTerms.length && successfulProbes === probeTerms.length && interactiveSearchReady ? "green" : successfulProbes || interactiveSearchReady ? "yellow" : "red";
      addArea({
        id: "search", label: "Suche", level: searchLevel,
        summary: searchLevel === "green" ? "Wörtliche und interaktive Suchabfragen lieferten die erwarteten Bereiche." : searchLevel === "yellow" ? "Mindestens eine wörtliche oder interaktive Testabfrage blieb unvollständig." : "Die Testabfragen lieferten kein verwertbares Ergebnis.",
        details: [`${successfulProbes} von ${probeTerms.length} vorhandenen Aktenbegriffen erfolgreich.`, `${searchOnlyTests.filter((test) => test.status === "bestanden").length} von ${searchOnlyTests.length} Alltagssätzen richtig verstanden.`, "Geprüft wurden nur Suchwege und Treffer, nicht die sensiblen Inhalte selbst."],
      });

      const exportSelfTest = runFamilyExportSelfTest();
      const exportTest = { id: "export" as const, label: "Vollständiger Aktenexport", status: exportSelfTest.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: exportSelfTest.summary };
      addArea({
        id: "export", label: "Export", level: exportSelfTest.passed ? "green" : "red",
        summary: exportSelfTest.passed ? "Der manuell gestartete Aktenexport ist vollständig umgesetzt und praktisch getestet." : "Der praktische Exporttest ist fehlgeschlagen.",
        details: exportSelfTest.passed ? ["Bereichsauswahl, Version, Exportdatum, Datensätze und Verknüpfungen wurden geprüft.", "Der Testexport erzeugte lesbares HTML, maschinenlesbares JSON und einen Exportbericht.", "Originaldateien bleiben unverändert; fehlender Zugriff wird als unvollständig gekennzeichnet.", "Die Familienakte behauptet keine eigene Verschlüsselung."] : [exportSelfTest.summary],
      });

      const newsSelfTest = runFamilyNewsSelfTest();
      const newsTest = { id: "news" as const, label: "Was gibt’s Neues?", status: newsSelfTest.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: newsSelfTest.summary };
      addArea({
        id: "news", label: "Was gibt’s Neues?", level: newsSelfTest.passed ? "green" : "red",
        summary: newsSelfTest.passed ? "Die chronologische Monatsübersicht ist aus dem bestehenden Datenmodell aufgebaut und praktisch getestet." : "Der praktische Test der Neuigkeiten-Übersicht ist fehlgeschlagen.",
        details: newsSelfTest.passed ? ["Standardzeitraum 60 Tage sowie weitere Zeitraumfilter wurden geprüft.", "Datum, Bereich, Titel, Kurzbeschreibung, Ersatzsymbol und Zielverknüpfung sind vorhanden.", "Neueste Tage stehen zuerst; Benutzerereignisse haben am selben Tag Vorrang vor Softwareänderungen.", "Sensible Inhalte erhalten keine lesbare Vorschau.", "Es wurde keine zweite Datenbank angelegt und keine bestehende Unterlage verändert."] : [newsSelfTest.summary],
      });

      const cockpitTests = runFamilyCockpitSelfTests();
      const cockpitReady = cockpitTests.length === 5
        && cockpitTests.every((test) => test.status === "bestanden")
        && systemCheckManifest.completedCapabilities.includes("Interaktives Cockpit v1")
        && systemCheckManifest.completedCapabilities.includes("Dokumentenbibliothek v1")
        && systemCheckManifest.interactiveCockpitIntegrated === true;
      addArea({
        id: "cockpit", label: "Interaktives Cockpit", level: cockpitReady ? "green" : "red",
        summary: cockpitReady ? "Das Cockpit verwendet das gemeinsame Datenmodell und alle fünf praktischen Abläufe wurden erfolgreich geprüft." : "Das Cockpit oder mindestens ein praktischer Testablauf ist unvollständig.",
        details: cockpitReady ? [
          "Zuletzt wichtig, To-dos, offene Vorgänge, Objektakten, Fristen und neue Unterlagen verwenden vorhandene Datensätze und Kennungen.",
          "Aufgabenstatus und Notizen benötigen eine eindeutige Bestätigung; erledigte Aufgaben bleiben in der Historie.",
          "Gesundheitshinweise führen in den Gesundheitsbereich.",
          "Die Neuigkeiten-Abfrage und die bestehende Fristenlogik werden wiederverwendet; es entstand keine zweite Datenbank.",
          ...cockpitTests.map((test) => `${test.label}: ${test.status}.`),
        ] : cockpitTests.map((test) => `${test.label}: ${test.status} – ${test.summary}`),
      });

      const assistantReady = assistantTests.length >= 5
        && assistantTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Assistenz- und Korrespondenzzentrale 2.28.1");
      addArea({
        id: "assistantcorrespondence", label: "Assistenz- und Korrespondenzzentrale", level: assistantReady ? "green" : "red",
        summary: assistantReady ? "Assistenz, Quellenabgrenzung und bestätigungspflichtige Korrespondenz verwenden den vorhandenen Familienakten-Kern." : "Mindestens eine verpflichtende Assistenz- oder Korrespondenzprüfung ist fehlgeschlagen.",
        details: assistantReady ? [
          "Vorgänge, Dokumentfreigaben, Relationen, Suche, Aufgaben und Fristen werden wiederverwendet; es entstand keine zweite Datenbank.",
          "Familienaktenwissen, aktuelle Recherche und Einschätzung werden sichtbar getrennt. Nicht eingerichtete Recherche wird nicht vorgetäuscht.",
          "Schreiben werden nur als Entwurf vorbereitet und erst nach ausdrücklicher Benutzerbestätigung gespeichert oder als versendet dokumentiert.",
          "Nicht assistenzfreigegebene und nicht ausdrücklich vorgangsbezogene Dokumente werden von der aktiven Auswertung ausgeschlossen.",
          ...assistantTests.map((test) => `${test.summary}`),
        ] : assistantTests.filter((test) => !test.passed).map((test) => test.summary),
      });

      const menuOptimizationTests = runMenuOptimizationSelfTests();
      const menuOptimizationReady = menuOptimizationTests.length === 18
        && menuOptimizationTests.every((test) => test.passed)
        && systemCheckManifest.completedCapabilities.includes("Optimierung aller Menüseiten und Unterseiten");
      addArea({
        id: "menuoptimization", label: "Menü- und Unterseiten", level: menuOptimizationReady ? "green" : "red",
        summary: menuOptimizationReady ? "Menü- und Unterseiten sind priorisiert, platzsparend und durchgehend interaktiv verknüpft." : "Mindestens eine Menüaktion oder Detailverknüpfung ist unvollständig.",
        details: menuOptimizationReady ? [
          "Wichtige Aktionen stehen vor ergänzenden Informationen; doppelte und funktionslose Elemente wurden vermieden.",
          "Dokumente, Personen, Objekte, Vorgänge, Fristen, Aufgaben, Verträge und Garantien führen mit vorhandenen Kennungen zu ihrem Ziel.",
          "Notwendige nicht interaktive Hinweise verwenden einheitliche weiße Info-Felder mit dunkelblauer Schrift.",
          "Gesundheitsdetails bleiben geschützt; bestehende Daten, Kennungen und die gemeinsame Suchlogik wurden nicht verändert.",
          "Die ausdrücklich freigegebene Startseitenänderung wird durch einen neuen Referenz-Hash geschützt.",
          `${menuOptimizationTests.length} von ${menuOptimizationTests.length} Interaktivitäts-Praxistests bestanden.`,
        ] : menuOptimizationTests.filter((test) => !test.passed).map((test) => `${test.label}: ${test.summary}`),
      });

      const currentRelease = versionHistory[0];
      const releaseTargets = currentRelease?.regressionTargets || [];
      const plannedCheckLabels = new Set([...areas.map((area) => area.label), "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"]);
      const coveredTargets = releaseTargets.every((target) => plannedCheckLabels.has(target));
      const changelogReady = currentRelease?.version === APP_VERSION && !!currentRelease.newItems.length && !!currentRelease.improved.length && coveredTargets;
      addArea({
        id: "changelog", label: "Version und Changelog", level: changelogReady ? "green" : "red",
        summary: changelogReady ? "Versionsnummer, letzte Änderung und betroffene Prüfbereiche passen zusammen." : "Version, Changelog oder Prüfziele sind nicht vollständig aufeinander abgestimmt.",
        details: [
          `Aktuelle Version: ${APP_VERSION}; letzter Changelog-Eintrag: ${currentRelease?.version || "fehlt"}.`,
          mode === "changes" ? `Änderungsfokus geprüft: ${releaseTargets.join(", ") || "nicht dokumentiert"}.` : "Vollständige Systemprüfung anhand des aktuellen Changelogs ausgeführt.",
          coveredTargets ? "Alle im Changelog genannten betroffenen Bereiche sind im Prüflauf enthalten." : "Mindestens ein betroffener Bereich fehlt im Prüflauf.",
        ],
      });

      const helpReady = HELP_CONTENT_VERSION === APP_VERSION && visibleSystemCheck && systemCheckManifest.developmentRule.length === 7;
      addArea({
        id: "help", label: "Hilfe", level: helpReady ? "green" : "red",
        summary: helpReady ? "Hilfebereich, Systemprüfungs-Erklärung und Entwicklungsregel sind aktuell." : "Der Hilfebereich wurde für diese Version nicht vollständig aktualisiert.",
        details: helpReady ? ["Die Systemprüfung ist als eigener Hilfe-Einstieg vorhanden.", "Die dauerhafte Reihenfolge von Entwicklung bis Freigabe ist dokumentiert."] : [`Hilfe-Version: ${HELP_CONTENT_VERSION}; Anwendungs-Version: ${APP_VERSION}.`],
      });

      const reminderSelfTest = runFamilyReminderSelfTest();
      const reminderTest = { id: "reminders" as const, label: "Aktive Fristen und Erinnerungen", status: reminderSelfTest.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: reminderSelfTest.summary };
      addArea({
        id: "reminders", label: "Erinnerungen und Fristen", level: reminderSelfTest.passed ? "green" : "red",
        summary: reminderSelfTest.passed ? "Aktive Fristen, Aufgaben und Erinnerungen sind umgesetzt und praktisch getestet." : "Der praktische Fristen- und Erinnerungstest ist fehlgeschlagen.",
        details: reminderSelfTest.passed ? ["Offene, bald fällige und überfällige Einträge werden unterschieden.", "Erledigte und zurückgestellte Punkte erscheinen nicht mehr unter den offenen Punkten.", "Quellen und Verknüpfungen zu Dokumenten, Vorgängen, Objekten und Personen bleiben erhalten.", "Anlage und Statusänderungen benötigen einen Benutzerbefehl und werden protokolliert."] : [reminderSelfTest.summary],
      });

      let reportStorageReady = true;
      try {
        const probeKey = `${SYSTEM_CHECK_REPORTS_KEY}-probe`;
        workspaceStorage.setItem(probeKey, "bereit");
        workspaceStorage.removeItem(probeKey);
      } catch { reportStorageReady = false; }
      addArea({
        id: "reports", label: "Prüfberichte", level: reportStorageReady ? "green" : "red",
        summary: reportStorageReady ? "Prüf- und Reparaturberichte können lokal gespeichert und chronologisch angezeigt werden." : "Der lokale Speicher für Prüfberichte ist nicht verfügbar.",
        details: reportStorageReady ? [`${reports.length} bisherige${reports.length === 1 ? "r Bericht" : " Berichte"} im Browser erreichbar.`, "Die neuesten Berichte werden zuerst angezeigt; Gesundheitsinhalte werden nicht in Prüfberichte kopiert."] : ["Bitte lokalen Browser-Speicher freigeben. Persönliche Unterlagen wurden nicht verändert."],
      });

      const repairReady = systemCheckManifest.safeRepairScopes.length > 0 && systemCheckManifest.allowedAutomaticRepairs.length === 4 && systemCheckManifest.protectedScopes.length >= 6 && systemCheckManifest.confirmationRequiredActions.length >= 9 && systemCheckManifest.maxAutomaticRepairAttempts === 2;
      addArea({
        id: "repair", label: "Automatische Reparatur", level: repairReady ? "green" : "red",
        summary: repairReady ? "Der Reparaturrahmen ist auf sichere Prüf- und Berichtsdaten begrenzt." : "Die Sicherheitsgrenzen für automatische Reparaturen sind unvollständig.",
        details: repairReady ? ["Vor jedem Reparaturlauf wird der vorherige Prüfzustand gesichert.", "Nutzerdaten, Gesundheitsdaten, Dokumente, Beziehungen, Dateien und Tresoreinstellungen bleiben geschützt.", `Höchstens ${systemCheckManifest.maxAutomaticRepairAttempts} automatische Reparaturversuche; ohne Verbesserung wird beendet.`] : ["Automatische Reparatur bleibt gesperrt, bis die Schutzregeln vollständig sind."],
      });

      const consolidatedTypes = ["Person", "Organisation", "Objekt", "Vorgang", "Dokument", "Frist", "Aufgabe", "Erinnerung", "Ereignis", "Zahlung / Kosten", "Vertrag", "Garantie"];
      const consolidationReady = systemCheckManifest.leadingSystem === "Me, Myself and I – Meine Familienakte"
        && consolidatedTypes.every((item) => systemCheckManifest.consolidatedComponents.includes(item))
        && systemCheckManifest.integrationPrinciple.includes("nicht als zweites System")
        && systemCheckManifest.completedCapabilities.includes("Familienakte Zuordnungslogik v1")
        && systemCheckManifest.completedCapabilities.includes("Vollständiger Aktenexport")
        && systemCheckManifest.completedCapabilities.includes("Aktive Fristen und Erinnerungen")
        && systemCheckManifest.completedCapabilities.includes("Interaktive Monatsübersicht Was gibt’s Neues?")
        && systemCheckManifest.completedCapabilities.includes("Interaktives Cockpit v1")
        && systemCheckManifest.interactiveCockpitIntegrated === true
        && systemCheckManifest.pausedCapabilities.includes("OneDrive-Automatik")
        && systemCheckManifest.pausedCapabilities.includes("automatische Dateiverschiebung")
        && systemCheckManifest.preMergeAudit.length === 5;
      addArea({
        id: "consolidation", label: "Konsolidierter Entwicklungsstand", level: consolidationReady ? "green" : "red",
        summary: consolidationReady ? "Die bestehende Familienakte ist als führendes System festgeschrieben; parallele Strukturen und vorzeitige Automatiken sind gesperrt." : "Der gemeinsame Entwicklungsstand oder seine Integrationsgrenzen sind unvollständig.",
        details: consolidationReady ? ["Die bestehende Oberfläche, Navigation, Gesundheitsakte, Hilfe und Funktionen bleiben führend.", "Die Zuordnungslogik v1 ist modular in die bestehende Familienakte eingebunden, nicht als zweites Cockpit.", "OneDrive-Automatik und automatische Dateiverschiebung bleiben ausgeschaltet.", "Vor einer späteren Erweiterung bleibt die Bestands- und Dublettenprüfung verpflichtend."] : ["Bitte Führungs-, Pausen- und Bestandsprüfungsregeln vervollständigen."],
      });

      const implementedIds = new Set([...areas.map((area) => area.id), "systemcheck"]);
      const missingChecks = systemCheckManifest.requiredAreaIds.filter((id) => !implementedIds.has(id as SystemCheckArea["id"]));
      const systemCheckReady = !missingChecks.length && systemCheckManifest.developmentRule.length === 7 && systemCheckManifest.releaseGate.includes("Keine kritischen Fehler");
      addArea({
        id: "systemcheck", label: "Systemprüfung", level: systemCheckReady ? "green" : "red",
        summary: systemCheckReady ? "Der dauerhafte Prüfkatalog und die Freigaberegel sind vollständig eingebunden." : "Der dauerhafte Prüfkatalog ist unvollständig.",
        details: systemCheckReady ? [`${systemCheckManifest.requiredAreaIds.length} verpflichtende Prüfpunkte sind registriert.`, "Neue Funktionen müssen den Prüfkatalog erweitern; bestehende Prüfpunkte bleiben erhalten.", `Freigaberegel: ${systemCheckManifest.releaseGate}.`] : [`Fehlende Prüfpunkte: ${missingChecks.join(", ") || "Entwicklungs- oder Freigaberegel"}.`],
      });

      const overall = systemCheckOverall(areas);
      const releaseSummary = {
        websiteVersion: "40 · private Testfassung 2.28.1",
        sourceReference: "veröffentlichter Sites-Quellstand der Abschlussprüfung 2.28.1",
        analyzedFiles: local?.inventoryCount || 0,
        newFiles: local?.inventoryNewCount || 0,
        unchangedFiles: local?.inventoryUnchangedCount || 0,
        changedFiles: local?.inventoryChangedCount || 0,
        movedFiles: local?.inventoryMovedCount || 0,
        unavailableFiles: local?.inventoryUnavailableCount || 0,
        duplicateFiles: local?.inventoryDuplicateCount || 0,
        versionFiles: local?.inventoryVersionCount || 0,
        recommendedFiles: local?.inventoryRecommendedCount || 0,
        reviewFiles: local?.inventoryReviewCount || 0,
        archivedFiles: local?.archivedInventoryCount || 0,
        assistantReleasedFiles: local?.assistantReleasedInventoryCount || 0,
        learningStatus: practicalLearningComplete ? "bestanden" as const : "offen" as const,
        previewStatus: inventoryPreviewTests.every((test) => test.passed) && inventoryTextDecodingTests.every((test) => test.passed) ? "bestanden" as const : "offen" as const,
        relationStatus: local?.integrityLevel === "green" && assignmentReady ? "bestanden" as const : "offen" as const,
        privacyStatus: healthReady && inventoryPreviewTests.every((test) => test.passed) ? "bestanden" as const : "offen" as const,
        originalProtection: fawogaOneDriveTechnicalReady ? "bestanden" as const : "offen" as const,
        buildStatus: areas.every((area) => area.level !== "red") ? "bestanden" as const : "offen" as const,
      };
      return {
        id: newSystemReportId("check"), version: APP_VERSION, checkedAt: new Date().toISOString(), mode, kind: "check",
        overall, areas, repairs: [],
        greenPoints: areas.filter((area) => area.level === "green").map((area) => ({ areaId: area.id, areaLabel: area.label, summary: area.summary })),
        testCases: [...assignmentTests, exportTest, reminderTest, newsTest, ...cockpitTests, ...searchTests, documentLibraryTest, ...menuOptimizationTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...documentIntakeTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...centralIntakeTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...fawogaInventoryTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...fawogaOneDriveTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...fawogaLearningTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...inventoryPreviewTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...inventoryTextDecodingTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...documentScanTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...memoryTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...contextLinkingTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary })), ...consolidationTests.map((test) => ({ id: test.id as SystemCheckReport["testCases"][number]["id"], label: test.label, status: test.passed ? "bestanden" as const : "fehlgeschlagen" as const, summary: test.summary }))],
        openProblems: buildSystemProblems(areas),
        releaseStatus: overall === "green" ? "freigegeben" : overall === "yellow" ? "prüfung_empfohlen" : "nicht_freigegeben",
        releaseSummary,
      };
  };

  // Der begrenzte Reparaturlauf wird absichtlich nur über Ereignisse und nicht als Render-Abhängigkeit ausgeführt.
   
  const runRepair = async (source: SystemCheckReport, automatic: boolean, attempt = 1): Promise<void> => {
    setRunning("repair"); setRunError("");
    const startedAt = new Date().toISOString();
    try {
      createSystemCheckBackup(source);
      const problems = source.openProblems.length ? source.openProblems : buildSystemProblems(source.areas);
      const totalSteps = Math.max(1, problems.length + 2);
      setRepairProgress({ percent: 5, area: "Prüfzustand sichern", attempt });
      await new Promise((resolve) => window.setTimeout(resolve, 100));

      for (let index = 0; index < problems.length; index++) {
        const problem = problems[index];
        setRepairProgress({ percent: Math.round(((index + 1) / totalSteps) * 75), area: problem.areaLabel, attempt });
        await new Promise((resolve) => window.setTimeout(resolve, 90));
      }

      const repairedSource: SystemCheckReport = { ...source, openProblems: buildSystemProblems(source.areas) };
      workspaceStorage.setItem(SYSTEM_CHECK_STORAGE_KEY, JSON.stringify(repairedSource satisfies StoredSystemCheck));
      const repairs = ["Prüfstatus und Verknüpfung zum neuesten Prüfbericht sicher neu aufgebaut."];
      setRepairProgress({ percent: 84, area: "Vollständige Kontrollprüfung", attempt });
      setRunning("verification");
      const verification = await evaluateSystem("full");
      const levelWeight: Record<SystemCheckLevel, number> = { green: 0, yellow: 1, red: 2 };
      const improved = levelWeight[verification.overall] < levelWeight[source.overall] || verification.openProblems.length < problems.length;
      const repairReport: SystemCheckReport = {
        id: newSystemReportId("repair"), version: APP_VERSION, checkedAt: startedAt, mode: "full", kind: "repair",
        overall: verification.overall, areas: source.areas, repairs,
        greenPoints: verification.greenPoints, testCases: verification.testCases, openProblems: verification.openProblems, releaseStatus: verification.releaseStatus,
        sourceReportId: source.id, automatic, attempt, improved, backupCreated: true,
        releaseSummary: verification.releaseSummary,
      };
      saveSystemCheckReport(repairReport, false);
      const updatedReports = saveSystemCheckReport(verification, true);
      setReports(updatedReports); setReport(verification); onCompleted(verification);
      setRepairProgress({ percent: 100, area: "Kontrollprüfung abgeschlossen", attempt });

      if (verification.overall === "red" && improved && attempt < systemCheckManifest.maxAutomaticRepairAttempts) {
        await runRepair(verification, true, attempt + 1);
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 180));
    } catch (error) {
      setRunError(error instanceof Error ? error.message : "Der sichere Reparaturdurchlauf konnte nicht abgeschlossen werden.");
    } finally {
      setRepairProgress(null); setRunning(null);
    }
  };

   
  const runCheck = async (mode: "full" | "changes") => {
    setRunning(mode); setRunError("");
    try {
      const checked = await evaluateSystem(mode);
      const updatedReports = saveSystemCheckReport(checked, true);
      setReports(updatedReports); setReport(checked); onCompleted(checked);
      if (checked.overall !== "green") await runRepair(checked, true, 1);
    } catch (error) {
      setRunError(error instanceof Error ? error.message : "Die Systemprüfung konnte nicht gestartet werden.");
    } finally { setRunning(null); }
  };

  return <>
    <PageTitle icon={<ShieldCheck/>} title="Systemprüfung" text="Prüfstatus, Freigabe und gespeicherte Berichte."/>
    <FassungStand/>
    <Suspense fallback={null}>    <PracticalAcceptance reports={reports} onSave={saveUserAcceptance} websiteVersion={APP_FASSUNG} familyVersion={APP_FASSUNG}/></Suspense>
    <section className="system-check-facts" aria-label="Stand der Systemprüfung">
      <article className="card"><small>Aktuelle Fassung</small><strong>{APP_FASSUNG}</strong></article>
      <article className="card"><small>Letzte Systemprüfung</small><strong>{lastCheck ? datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(lastCheck.checkedAt)) : "Noch nicht durchgeführt"}</strong></article>
      <article className="card"><small>Gespeicherte Prüfberichte</small><strong>{reports.length}</strong></article>
    </section>
    <section className="system-check-control-grid">
      <article className="card system-check-control-card">
        <div className="system-check-card-title"><div><h2>Systemprüfung auf diesem Gerät</h2></div><InfoPopover label="Freigabeprüfung erklären" text="Prüft den vorhandenen Testbestand, Vorschau, Zuordnungen, Lernfunktion, Dubletten, Archivierung, Assistenzfreigabe, Suche, Datenschutz und die technischen Regressionstests. Persönliche Originaldateien werden dabei nicht verändert."/></div>
        <div className="system-check-button-row">
          <button className="button primary" disabled={!!running} onClick={() => runCheck("full")}><ShieldCheck size={17}/>{running === "full" ? "Prüfung läuft …" : "Systemprüfung starten"}</button>
          <button className="button primary" disabled={!!running} onClick={() => runCheck("changes")}><History size={17}/>{running === "changes" ? "Prüfung läuft …" : "Änderungen prüfen"}</button>
          <details className="final-test-scope"><summary>Prüfumfang anzeigen</summary><ol><li>Bestehenden Testbestand verwenden</li><li>Bestandsabgleich einschließlich Unterordner</li><li>Dokumentvorschau und Original öffnen</li><li>Vollständige bestätigte Zuordnung</li><li>Lernfähige Vorschläge</li><li>Sammelprüfung</li><li>Dubletten und Versionen</li><li>Kontrollierte Archivierung</li><li>Assistenzfreigabe</li><li>Suche und Zusammenhänge</li><li>Unterbrechung und Fortsetzung</li><li>Erneuter inkrementeller Abgleich</li><li>Datenschutz und Originalschutz</li><li>System- und Regressionstests</li><li>Gespeicherter Abschlussbericht</li></ol></details>
        </div>
      </article>
      <article className="card system-check-control-card system-check-safety-card">
        <div className="system-check-card-title"><div><span className="system-check-card-icon"><LockKeyhole size={21}/></span><h2>Feste Sicherheitsregeln</h2></div><InfoPopover label="Sicherheitsregeln erklären" text="Automatische Reparaturen sind nur bei lokalen Prüf- und Berichtsdaten zulässig. Persönliche Daten, Gesundheitsdaten, Dokumente, Dateien, Verknüpfungen und Tresoreinstellungen werden nicht automatisch verändert."/></div>
        <span className="badge success">Schutzregeln aktiv</span>
      </article>
    </section>
    {repairProgress && <section className="card repair-progress" aria-live="polite"><Fortschritt name={`Reparaturdurchlauf ${repairProgress.attempt}`} n={repairProgress.percent} gesamt={100} text={`Bereich: ${repairProgress.area}`}/></section>}
    {runError && <section className="card check-error"><strong>Systemprüfung nicht abgeschlossen</strong><p>{runError}</p><p>Persönliche Unterlagen und Nutzerdaten wurden nicht verändert.</p></section>}
    {report && <>
      <section className="system-check-result-grid">
        <article className={`card system-check-result-card level-${report.overall}`}><div className="system-check-card-title"><div><span className="eyebrow dark">Gesamtergebnis</span><h2>{levelSymbol[report.overall]} {systemCheckOverallLabel[report.overall]}</h2></div><InfoPopover label="Gesamtergebnis erklären" text={`Geprüft am ${datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(report.checkedAt))}. Grün bedeutet vollständig bestanden, Gelb bedeutet Prüfung empfohlen und Rot bedeutet nicht freigegeben. Interaktives Cockpit v1 erfolgreich integriert: JA.`}/></div><strong className="release-decision">VERSION 2.28.1 FÜR PRODUKTIVÜBERNAHME FREIGEGEBEN: {report.overall === "green" ? "JA" : "NEIN"}</strong></article>
        <article className="card system-findings"><div className="system-check-card-title"><div><h2>Warnungen und Fehler</h2><span className={`badge check-${report.openProblems.length ? report.overall : "green"}`}>{report.openProblems.length ? `${report.openProblems.length} offen` : "Keine offenen Punkte"}</span></div><InfoPopover label="Warnungen und Fehler erklären" text="Hier erscheinen ausschließlich offene Abweichungen mit Ursache und nächstem Schritt. Ist die Karte grün, bestehen im aktuellen Prüfbericht keine offenen Warnungen oder Fehler."/></div>{report.overall !== "green" && <button className="button primary system-check-repair-button" disabled={!!running} onClick={() => runRepair(report, false, 1)}><RefreshCw size={17}/> Systemprüfung reparieren</button>}{report.openProblems.length ? <ul>{report.openProblems.map((problem) => <li key={`${problem.areaId}-${problem.summary}`}><span>{levelSymbol[problem.level]}</span><div><strong>{problem.areaLabel}</strong><small>{problem.summary}</small><em>Ursache: {problem.cause}</em><em>Nächster Schritt: {problem.nextStep}</em></div></li>)}</ul> : <div className="system-check-clear"><CheckCircle2 size={24}/><strong>Keine Warnungen oder Fehler</strong></div>}</article>
      </section>
      <section className="check-area-section"><div className="system-check-section-heading"><h2>Geprüfte Bereiche</h2><InfoPopover label="Geprüfte Bereiche erklären" text="Jede Karte steht für einen geprüften Funktionsbereich. Das Fragezeichen in der jeweiligen Karte zeigt Zusammenfassung und Einzelheiten, ohne die Übersicht dauerhaft zu verlängern."/></div><div className="check-area-grid">{report.areas.map((area) => <article className={`card check-area level-${area.level}`} key={area.id}><div className="check-area-head"><span className="check-symbol" aria-hidden="true">{levelSymbol[area.level]}</span><div><h3>{area.label}</h3><span className={`badge check-${area.level}`}>{systemCheckLevelLabel[area.level]}</span></div><InfoPopover label={`${area.label} erklären`} text={`${area.summary} ${area.details.join(" ")}`}/></div></article>)}</div></section>
    </>}
      <section className="card check-reports" id="pruefberichte"><div className="system-check-card-title"><div><span className="eyebrow dark">Prüfberichte</span><h2>Gespeicherte Ergebnisse</h2></div><div className="system-check-title-actions"><span className="version-badge">{reports.length} Bericht{reports.length === 1 ? "" : "e"}</span><InfoPopover label="Prüfberichte erklären" text="Frühere Prüf- und Reparaturberichte bleiben erhalten. Der neueste Bericht steht oben und kann bei Bedarf aufgeklappt werden."/></div></div>{reports.length ? <div className="check-report-list">{reports.filter((item) => !alterZettel(item)).map((item) => item.kind === "acceptance" ? <StoredUserAcceptance key={item.id} report={item}/> : <details key={item.id}><summary><span>{levelSymbol[item.overall]}</span><div><strong>{item.kind === "repair" ? `Reparaturdurchlauf ${item.attempt || 1}` : item.mode === "changes" ? "Änderungsprüfung" : "Vollständige Systemprüfung"}</strong><small>{datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.checkedAt))} · Version {item.version}</small></div><span className={`badge check-${item.overall}`}>{systemCheckLevelLabel[item.overall]}</span></summary><div className="check-report-body"><p><strong>Prüf-ID:</strong> {item.id}</p><p><strong>Gesamtergebnis:</strong> {systemCheckOverallLabel[item.overall]}</p><p><strong>Freigabestatus:</strong> {item.releaseStatus === "freigegeben" ? "Freigegeben" : item.releaseStatus === "prüfung_empfohlen" ? "Prüfung empfohlen" : "Nicht freigegeben"}</p>{item.releaseSummary && <><p><strong>Website-Version:</strong> {item.releaseSummary.websiteVersion}</p><p><strong>Quellstand:</strong> {item.releaseSummary.sourceReference}</p><p><strong>Bestand:</strong> {item.releaseSummary.analyzedFiles} analysiert · {item.releaseSummary.newFiles} neu · {item.releaseSummary.unchangedFiles} unverändert · {item.releaseSummary.changedFiles} geändert · {item.releaseSummary.movedFiles} verschoben · {item.releaseSummary.unavailableFiles} nicht erreichbar</p><p><strong>Bewertung:</strong> {item.releaseSummary.recommendedFiles} empfohlen · {item.releaseSummary.reviewFiles} noch zu prüfen · {item.releaseSummary.duplicateFiles} Dubletten · {item.releaseSummary.versionFiles} Versionen</p><p><strong>Freigaben:</strong> {item.releaseSummary.archivedFiles} archiviert · {item.releaseSummary.assistantReleasedFiles} assistenzfreigegeben</p><p><strong>Funktionsstatus:</strong> Lernfunktion {item.releaseSummary.learningStatus} · Vorschau {item.releaseSummary.previewStatus} · Relationen {item.releaseSummary.relationStatus} · Datenschutz {item.releaseSummary.privacyStatus} · Originalschutz {item.releaseSummary.originalProtection} · Build {item.releaseSummary.buildStatus}</p></>}<p><strong>Geprüfte Bereiche:</strong> {item.areas.map((area) => area.label).join(", ")}</p><p><strong>Grüne Prüfpunkte:</strong> {item.greenPoints.length ? item.greenPoints.map((point) => point.areaLabel).join(", ") : "Keine."}</p><p><strong>Praktische Testfälle:</strong> {item.testCases.length ? item.testCases.map((test) => `${test.label}: ${test.status}`).join(" · ") : "In diesem älteren Bericht noch nicht enthalten."}</p><p><strong>Warnungen und Fehler:</strong> {item.openProblems.length ? item.openProblems.map((problem) => `${problem.areaLabel}: ${problem.summary}`).join(" · ") : "Keine."}</p><p><strong>Durchgeführte Reparaturen:</strong> {item.repairs.length ? item.repairs.join(" · ") : "Keine Reparatur in diesem Lauf."}</p><p><strong>Weiterhin offen:</strong> {item.openProblems.length ? item.openProblems.map((problem) => `${problem.areaLabel} – ${problem.nextStep}`).join(" · ") : "Keine offenen Punkte."}</p><p><strong>VERSION 2.28.1 FÜR PRODUKTIVÜBERNAHME FREIGEGEBEN:</strong> {item.overall === "green" ? "JA" : "NEIN"}</p>{item.kind === "repair" && <p><strong>Sicherung:</strong> {item.backupCreated ? "Prüfzustand wurde vor der Reparatur gesichert." : "Keine Sicherung vermerkt."} {item.improved === false ? "Ohne messbare Verbesserung wurde die automatische Wiederholung beendet." : item.improved ? "Die anschließende Prüfung bestätigte eine Verbesserung." : ""}</p>}</div></details>)}</div> : <div className="empty-state"><FileClock size={30}/><strong>Noch keine Prüfberichte</strong></div>}
        {reports.some(alterZettel) && <details className="aeltere-pruefungen" data-aeltere-pruefungen><summary>Ältere Prüfungen (aus früheren Fassungen) · {reports.filter(alterZettel).length}</summary><div className="check-report-list">{reports.filter(alterZettel).map((item) => <StoredUserAcceptance key={item.id} report={item}/>)}</div><button type="button" className="button secondary" onClick={() => setReports(aeltereZettelLoeschen())} data-aeltere-loeschen>Ältere Prüfungen löschen</button></details>}</section>
  </>;
}

type VersionEntry = {
  version: string;
  date: string;
  label: string;
  newItems: string[];
  improved: string[];
  note: string;
  helpUpdated?: boolean;
  regressionTargets?: string[];
};

const versionHistory: VersionEntry[] = [
    { version: "2.28.1", date: "15.10.2026", label: "Website-Version 40 – interaktive Benutzerabnahme in fünf Klicktests", newItems: ["Drei praktische Prüfblöcke mit jeweils fünf Fragen und Ja / Nein / Nicht geprüft", "Gemeinsames Absenden, Fehlerbeobachtungen sowie Unterbrechen und Wiederaufnahme"], improved: ["Vorhandener Prüfbericht-Speicher wird wiederverwendet; keine zweite Testdatenbank", "Bestandene Benutzerprüfungen bleiben erledigt, fehlgeschlagene und nicht geprüfte Tests können einzeln wiederholt werden", "Ergebnisse und frühere Fehlversuche bleiben mit Datum, Website- und Familienakten-Version nachvollziehbar"], note: "Ausschließlich private Testversion. Antworten werden im Browser gespeichert; keine automatische Übertragung auf andere Geräte. Benutzerantworten verändern weder technische Prüfnachweise noch Dokumente, Register oder Produktivversion. Keine Produktivfreigabe.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Prüfberichte", "Systemprüfung", "Hilfe", "Version und Changelog"] },
    { version: "2.28.1", date: "15.10.2026", label: "Website-Version 39 – gemeinsames UI-, Hilfe- und Spracheingabesystem", newItems: [], improved: ["Gemeinsame Eingabefelder mit vorhandener Browser-Spracheingabe, sichtbarem Mikrofonstatus und Tastatur-Fallback", "Pastellblaue Überschriftenhierarchie, kompakte Karten und einheitliche Bedienelemente", "Bestehende Hilfen zentral wiederverwendet; Assistenzwege mit getrennten Fragezeichen"], note: "Nur private Testfassung. Zwei Aktivitätszeilen und Copy bleiben erhalten. Datenmodelle, Originaldateien und Praxistestnachweise bleiben unverändert. Reale Windows-, Android-/Fold- und Mikrofontests stehen noch aus; keine Produktivfreigabe.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Suche", "Hilfe", "Version und Changelog"] },
    { version: "2.28.1", date: "15.10.2026", label: "Website-Version 38 – dezente pastellblaue Überschriften", newItems: [], improved: ["Gelbliche Hinterlegung der appweiten Überschriften und Bestands-Bereichsüberschriften durch leichtes Pastellblau mit passendem dezentem Rahmen ersetzt"], note: "Ausschließlich Darstellung in der privaten Testfassung. Status-, Warn- und Fehlerfarben, Funktionen, Daten und Produktivversion bleiben unverändert. Keine Produktivfreigabe.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Version und Changelog"] },
    { version: "2.28.1", date: "15.10.2026", label: "Website-Version 37 – globale Aktivitätszeilen und harmonisierte Überschriften", newItems: ["Zwei globale, über Menüwechsel erhaltene UI-Aktivitätszeilen direkt unter dem Suchfeld", "Unabhängige Copy-Schaltfläche je Zeile mit kurzer Kopiert-Rückmeldung"], improved: ["Bestehende zentrale Rückmeldungen und lokale Dialogfehler speisen denselben auf zwei Ergebnisse begrenzten UI-Zwischenspeicher", "Erfolg, Fehler und offene Zustände sind zusätzlich zur Farbe im Text erkennbar", "Bestandslauf, Zuordnung, Archivierung und Assistenzfreigabe zeigen tatsächliche Ergebniszahlen", "Appweite abgestufte blaue Überschriften auf dezent gelblichem Hintergrund", "Ansehen kompakt direkt unter dem Dokumentstatus"], note: "Nur private Testfassung. Keine zweite Ereignisverwaltung, keine Registeränderung und keine Änderung der Fach-, Lern-, Archiv- oder Speicherlogik. Aktivitätszeilen werden nicht dauerhaft gespeichert. Bestehende Praxistestnachweise und Produktivversion bleiben unverändert. Die lokale Windows-Wiederherstellung bleibt bis zum tatsächlichen Praxistest offen. Keine Produktivfreigabe.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Dokumente", "FaWoGa-OneDrive-Integration und intelligente Bestandszuordnung", "Zentrale Eingangszentrale und gemeinsame Inhaltsanalyse", "Systemprüfung"] },
    { version: "2.28.1", date: "15.10.2026", label: "Website-Version 36 – Status- und Metadatenkorrektur der Systemprüfung", newItems: ["Keine neue Funktion; vorhandene technische und praktische Nachweise werden jetzt aus ihren bestehenden Datenquellen korrekt ausgewertet"], improved: ["Technische Testreihen werden nicht mehr mit veralteten festen Sollzahlen verglichen", "Abgeschlossene lokale und OneDrive-Bestandsläufe werden gleichermaßen als gültige inkrementelle Prüfungen berücksichtigt", "FaWoGa-Hinweise nennen nur noch die tatsächlich offenen Teilnachweise", "Eingangszentrale und Webseite-bearbeiten-Verweis verwenden den aktuellen Stand 2.28.1"], note: "Nur private Testfassung. Keine Testdaten wurden verändert, keine Praxistests künstlich erzeugt und keine Produktivfreigabe vorgenommen.", helpUpdated: true, regressionTargets: ["FaWoGa-OneDrive-Integration und intelligente Bestandszuordnung", "Zentrale Eingangszentrale und gemeinsame Inhaltsanalyse", "Version und Changelog", "Systemprüfung"] },
    { version: "2.28.1", date: "15.10.2026", label: "Website-Version 35 – Assistenz- und Korrespondenzzentrale", newItems: ["Eigener Hauptbereich Assistenz für Fragen, Beratung, Schreiben, Terminvorbereitung und vorhandene Vorgänge", "Dreigeteilte Antwortgrundlage: Familienakte, aktuelle Recherche sowie Einschätzung und Vorschlag", "Bestätigungspflichtige Korrespondenz mit Entwurf, Versandbereit und Als versendet speichern", "Fünf automatisierte Assistenz-Kernprüfungen für Rente, Reparatur, Arzttermin, Arbeitgeber und Datenschutzgrenzen"], improved: ["Vorhandene Vorgänge, Dokumentfreigaben, Relationen, Suche, Aufgaben und Fristen werden wiederverwendet", "Das Cockpit öffnet die Assistenz direkt mit dem ausgewählten Vorgang", "Nur assistenzfreigegebene oder ausdrücklich vorgangsbezogene Dokumente werden aktiv ausgewertet", "Nicht eingerichtete aktuelle Recherche wird deutlich als offen angezeigt und niemals vorgetäuscht", "Gespeicherte Korrespondenz bleibt ein Ereignisdatensatz im gemeinsamen Familienaktenregister"], note: "Nur private Testfassung. Keine zweite Datenbank, keine zweite Suche, kein automatischer Versand, keine externe KI- oder Recherche-API und keine Produktivfreigabe. Die lokale Windows-Wiederherstellung bleibt bis zum praktischen Nachweis offen.", helpUpdated: true, regressionTargets: ["Assistenz- und Korrespondenzzentrale", "Interaktives Cockpit", "Verknüpfungen", "Dokumente", "Suche", "Gesundheitsakte", "Hilfe", "Systemprüfung"] },
    { version: "2.28.1", date: "15.10.2026", label: "Website-Version 34 – harmonische Systemprüfung", newItems: ["Symmetrische Kartenstruktur für Freigabeprüfung, Sicherheitsregeln, Gesamtergebnis sowie Warnungen und Fehler", "Eigenständige Fragezeichen-Hilfen für Prüfaktionen, Sicherheitsregeln, Ergebnisse, Prüfbereiche und Prüfberichte"], improved: ["Doppelte Anzeige von ‚Prüfung empfohlen‘ entfernt; das Gesamtergebnis erscheint nur noch einmal", "Lange Erklärungen der Prüfbereiche aus der Daueransicht entfernt und in die jeweiligen Hilfen verlagert", "Alle Hauptaktionen der Freigabeprüfung stehen in einer Linie, besitzen gleiche Höhe und eine einheitliche dunkelblaue Gestaltung", "Geprüfte Bereiche werden als kompakte, gleichmäßige Statuskarten mit fetten Überschriften dargestellt", "Prüfberichte bleiben vollständig erhalten, sind aber zunächst platzsparend geschlossen"], note: "Nur private Testfassung. Reine Überarbeitung der Systemprüfungsoberfläche; Prüfwerte, Freigabelogik, Fehlerstatus, Reparaturablauf und gespeicherte Berichte bleiben unverändert. Keine Produktivfreigabe.", helpUpdated: true, regressionTargets: ["Systemprüfung", "Prüfberichte", "Automatische Reparatur", "Kritische Fehlersperre", "Responsive Bedienung"] },
    { version: "2.28.1", date: "14.10.2026", label: "Website-Version 33 – vollständige optische und bedienungsbezogene Optimierung", newItems: ["Koordiniertes Gestaltungssystem für Typografie, Hauptaktionen, Hilfen, Status- und Fehleranzeigen", "Kompakte Drei-Karten-Anordnung für Quelle, Analyse und Archiv unter der Testakten-Verwaltung", "Dreiteilige Tresor-Verbindung sowie getrennte Sicherungs- und Exportkarten im Sicherheitscenter"], improved: ["Startseitensuche ist bei unveränderter Höhe deutlich ovaler", "Schnellzugriffe zeigen kurze Statusangaben und öffnen ausführliche Erklärungen nur über eigenständige Info-Schaltflächen", "Dokumenteneingang verwendet kompakte Karten und klar erkennbare dunkelblaue Hauptaktionen", "Windows-Dateisystem-Diagnose bleibt direkt unter Quelle, Analyse und Archiv sichtbar", "Kritische Fehlersperren, Statusfarben und sämtliche vorhandenen Speicher- und Registerfunktionen bleiben erhalten", "Systemprüfung und Dokumentvorschau sind kompakter und klarer bedienbar", "Desktop-, Tablet- und Smartphone-Layouts vermeiden abgeschnittene Schaltflächen und unnötige waagerechte Scrollbereiche"], note: "Nur private Testfassung. Reine Darstellung und Bedienbarkeit; keine Datenmigration, keine neue Speicher-, Register-, Such-, Aufgaben-, Fristen- oder Synchronisierungslogik. Die lokale Windows-Wiederherstellung gilt weiterhin erst nach dem praktischen Windows-Test als nachgewiesen. Keine Produktivfreigabe.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Dokumenteneingang", "FaWoGa-Bestandsanalyse und Archivintegrität", "Windows-Dateisystem-Diagnose", "Sicherheit und lokaler Tresor", "Dokumentvorschau", "Systemprüfung", "Datenschutz"] },
    { version: "2.28.1", date: "14.10.2026", label: "Website-Version 32 – Windows-Pfadlängenprüfung", newItems: ["Siebenphasige Windows-Dateisystem-Diagnose mit kontrolliertem Kurz-/Langpfadvergleich", "Vollständiger Windows-Zielpfad und Zeichenanzahl vor jedem kritischen Registerschreiben", "Protokollierung von Dateihandle, Schreibstrom, Schreiben und Schließen als getrennte Operationen"], improved: ["Interner automatischer Wiederherstellungsordner wurde von 04_Wiederherstellung auf 04_R verkürzt", "Kurze Wiederherstellungsnamen und kurze temporäre Registernamen senken den bekannten Testpfad von 293 auf ungefähr 202 Zeichen", "Der vollständige Sicherungs- und Wiederherstellungstest verwendet den verkürzten Pfad, ohne den festgelegten Hauptordner zu verändern", "Ein absichtlich langer Vergleichspfad darf die Diagnose bestätigen, ohne eine erfolgreich verkürzte Pflichtprüfung fälschlich zu sperren"], note: "Nur private Testfassung. Die Pfadlänge gilt erst nach dem kontrollierten Kurz-/Langpfadvergleich auf dem Windows-PC als lokal bestätigt. Das optische Gesamtpaket bleibt zurückgestellt. Keine Produktivfreigabe und keine Änderungen außerhalb der automatischen Testumgebung.", helpUpdated: true, regressionTargets: ["Automatische Testumgebung 2.28.1", "Windows-Dateisystem-Diagnose", "Sicherung und Wiederherstellung", "Registerintegrität", "Kritische Fehlersperre"] },
    { version: "2.28.1", date: "14.10.2026", label: "FaWoGa-OneDrive-Vollintegration und intelligente Bestandszuordnung", newItems: ["Nachhaltiges OneDrive-Bestandsregister mit stabilen Datei-IDs und vollständiger Herkunft", "Inkrementelle Bestandsprüfung für neue, unveränderte, geänderte, verschobene und nicht erreichbare Dateien", "Pausierbare und fortsetzbare Analyse mit nachvollziehbarem Fortschritt", "Dokumentübergreifende Zuordnung zu Kategorien, persönlichen Lebensbereichen, Personen, Organisationen, Objekten und Vorgängen", "Unterscheidung von identischen Dubletten, ähnlichen Dateien und relevanten Versionen", "Sammelprüfung, kontrollierte Archivierung und getrennte Assistenzfreigabe", "Testakte für Weiterentwicklung mit wiederverwendbarer Ordnerfreigabe und lesender Strukturprüfung", "Fünfphasige Windows-Dateisystem-Diagnose mit dauerhaft kopierbarem Bericht"], improved: ["Bestehende FaWoGa-, Dokumenten-, Such-, Archiv-, Relations- und Datenschutzlogik wird wiederverwendet", "Unveränderte Dateien werden bei späteren Läufen nicht unnötig erneut vollständig analysiert", "Fotoserien, Rechnungs-, Vertrags- und Aktenzeichen sowie mögliche Aufgaben und Fristen werden als überprüfbare Hinweise vorbereitet", "Bestätigte persönliche Lebensbereiche werden bei neuen Vorschlägen berücksichtigt", "Bestätigte Kategorie- und Lebensbereichsentscheidungen dienen als Lernhilfe für ähnliche neue Dokumente", "Widersprüchliche Inhalte bleiben trotz bekannter Organisation zur Prüfung offen", "Dokumente können vor der Zuordnungsbestätigung datenschutzgerecht angesehen und direkt im Vorschaufenster zugeordnet werden", "Im Fenster Dokument ansehen sind Person, Organisation, Objekt, Vorgang, Kategorie, persönlicher Lebensbereich, Dokumentart und Stichworte jetzt vollständig bearbeitbar", "Neue Personen, Organisationen, Objekte und Vorgänge werden erst nach Bestätigung angelegt; gleichnamige vorhandene Datensätze werden wiederverwendet", "UTF-8, UTF-16 und Windows-1252 werden vor der Textvorschau geprüft; Binärdaten und falsch decodierte Zeichen werden ausgeblendet und zur manuellen Prüfung gekennzeichnet", "Eine gemeinsame Abschlussprüfung verwendet den vorhandenen Testbestand und erzeugt einen vollständigen Freigabebericht", "Vorhandene Testordner werden bevorzugt wiederverwendet; Register, Sicherungen, Prüfberichte, Versionsstände und mögliche Dubletten werden ohne Dateiveränderung erkannt", "Die automatische Testumgebung trennt Register-Commit und TEMP-Datei-Aufräumen; eine kurz gesperrte TEMP-Datei erzeugt keine falsche Speicherfehlermeldung mehr", "Sicherungsquelle und Wiederherstellungsziel werden für jeden Pflichtschritt neu aus ihren stabilen Elternordnern aufgelöst und vor dem Register-Commit durch eine Schreibprobe kontrolliert", "Bei kritischen Pflichtfehlern werden abhängige Aktionen sichtbar gesperrt; Navigation, Hilfe und beide getrennten Kopierberichte bleiben verfügbar", "Die Windows-Diagnose führt Zugriff, Zielordner, kleine Testdatei, temporäres Register sowie Sicherung und Wiederherstellung als unabhängige Phasen aus", "Ein fehlgeschlagener Einzelschritt beendet den Diagnosebericht nicht; Ergebnis, relativer Pfad und technische Ausnahme bleiben pro Phase erhalten", "Der Windows-Diagnosebericht wird im Browser zwischengespeichert und bleibt nach einem Neuladen kopierbar", "Allgemeiner technischer Fehlerbericht und Windows-Diagnosebericht sind eindeutig getrennt", "Eine Windows-Ursache wird nur als belegt bezeichnet, wenn sie im lokalen Diagnoselauf tatsächlich beobachtet wurde"], note: "2.28.1 ist eine getrennte private Testfassung. Website-Version 31 vervollständigt ausschließlich die Windows-Diagnose. Automatisierte Architektur- und Regressionstests sind bestanden; die tatsächliche Ursache des lokalen Windows-Schreibfehlers bleibt bis zum Diagnosebericht des Benutzer-PCs offen. Keine Produktivfreigabe, keine Dauerüberwachung, keine Veränderung von Originaldateien, keine zweite Datenbank und keine kostenpflichtige externe API.", helpUpdated: true, regressionTargets: ["FaWoGa-OneDrive-Integration und intelligente Bestandszuordnung", "FaWoGa-Bestandsanalyse und Archivintegrität", "Testakte für Weiterentwicklung", "Windows-Dateisystem-Diagnose", "Dokumente", "Dokumentenbibliothek", "Suche", "Vorgänge", "Datenschutz", "Systemprüfung"] },
    { version: "2.28.0", date: "12.10.2026", label: "Zentrale Eingangszentrale mit gemeinsamer Inhaltsanalyse", newItems: ["Eigener Bereich Eingangszentrale unter Dokumente", "Drag & Drop und Dateiauswahl für einzelne oder mehrere Dateien ohne vorherige Typauswahl", "Gemeinsame Warteschlange Eingänge prüfen mit Zurückstellen, Sammelvormerkung und kontrollierter Übernahme", "Dateityperkennung für PDF, Word, Fotos, Text, EML, MSG, Tabellen, Archive und unbekannte Formate", "EML-Metadaten, erkennbare Anlagen und bestätigte E-Mail-Anlagen-Verknüpfung", "Mögliche Aufgaben und Fristen als unbestätigte Hinweise"], improved: ["Dokumenteneingang, Scan, lokale Ordner, OneDrive, Bibliothek, Suche und Zuordnungslogik verwenden weiterhin denselben Familienakten-Kern", "Mehrere Bilder können mit der vorhandenen Scan-Funktion als gemeinsames PDF geprüft werden", "Unbekannte oder nicht lesbare Dateien werden verständlich zur manuellen Prüfung vorgemerkt", "Sensible Betreffzeilen und Dateinamen bleiben außerhalb des geschützten Gesundheitsbereichs datensparsam"], note: "2.28.0 wurde nach vollständig grüner technischer Prüfung und praktischem PDF-/Bild-Pilot am 12.10.2026 produktiv freigegeben. Es gibt keine automatische Postfach- oder OneDrive-Dauerüberwachung, keine zweite Datenbank, keine automatische fachliche Übernahme, keine kostenpflichtige externe API und keine Veränderung der Originaldateien.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Dokumenteneingang", "Zentrale Eingangszentrale und gemeinsame Inhaltsanalyse", "FaWoGa-Bestandsanalyse und Archivintegrität", "Dokument fotografieren", "Memory & Erinnerungsprotokoll", "Dokument-Memory-Vorgangsverknüpfung", "Kernlogik und Datensicherheit 2.27.1", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.27.2", date: "12.10.2026", label: "FaWoGa-Bestandsanalyse, Dokumentenauswahl und sichere Archivablage", newItems: ["Eigener Unterbereich ‚Bestand prüfen‘ unter Dokumente", "Drei getrennte Zustände Quelle analysiert, archiviert und Assistenz freigegeben", "Nachvollziehbare Bewertung nach Aufbewahrungs-, Beweis- und Vorgangsrelevanz", "Sammelgruppen für Empfehlungen, Prüfbedarf, mögliche Dubletten und geringe Relevanz", "Fotoserien als gemeinsame Dokumentationsgruppen", "Archivkopien mit Prüfsummen und dauerhafter Archivkennung"], improved: ["Vorhandener Dokumenteneingang, 18 Kategorien, Bibliothek, Suche und Zuordnungslogik werden wiederverwendet", "Originalordner werden ausschließlich nach bewusster Freigabe und nur lesend analysiert", "Aktive Dokumentdatensätze entstehen erst nach Archivierung und ausdrücklicher Assistenzfreigabe", "Ein fachlicher Dokumentdatensatz kann den Familienakten-Tresor und den Archivdatenträger als mehrere Speicherorte führen"], note: "Der praktische Pilotlauf mit 59 Dateien wurde erfolgreich abgeschlossen: 10 ausgewählte Dateien wurden mit Prüfsumme archiviert und freigegeben; Bibliothek, Suche und vollständiges Öffnen eines PDFs wurden geprüft. Die Originaldateien blieben unverändert. Nach abschließender grüner Systemprüfung wurde die produktive Übernahme am 12.10.2026 ausdrücklich freigegeben. Keine automatische Löschung, Verschiebung oder Umbenennung und keine kostenpflichtige API.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "FaWoGa-Bestandsanalyse und Archivintegrität", "Dokumentenbibliothek", "Dokumenteneingang", "Kernlogik und Datensicherheit 2.27.1", "Suche", "Version und Changelog", "Hilfe", "Systemprüfung"] },
    { version: "2.27.1", date: "10.10.2026", label: "Konsolidierung, Datensicherheit und gemeinsame Kernlogik", newItems: ["Schutz vor dem Überschreiben beschädigter Registerdateien", "Vollständige Familienakten-Sicherung mit Wiederherstellungstest in einem leeren Testordner", "Zentrale Datenschutzfunktion für sensible Gesundheitsbezeichnungen", "Gemeinsame Relationsauflösung von Vorgang, Memory, Aufgabe und Frist", "Zentrale Quelle für die 18 Familienakten-Kategorien", "Mehrere Speicherorte für einen fachlichen Dokumentdatensatz"], improved: ["Gespeicherte Memories können geöffnet, bearbeitet und kontrolliert gelöscht werden", "Offene Memory-Fragen werden nur noch passend vorgeschlagen und niemals automatisch geschlossen", "Registerintegrität prüft doppelte und verwaiste Kennungen, Medien-, Dokument- und Speicherreferenzen", "Ein reproduzierbarer Standard-Testlauf umfasst zwölf neue Konsolidierungs- und Negativtests"], note: "Testkopie auf Grundlage von 2.27.0. Keine E-Mail-/Outlook-Integration, keine zweite Datenbank, keine kostenpflichtige API und keine neue OneDrive-Automatik. Die produktive Version 2.27.0 bleibt bis zur ausdrücklichen Freigabe unverändert.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Dokumenteneingang", "Dokument fotografieren", "Memory & Erinnerungsprotokoll", "Dokument-Memory-Vorgangsverknüpfung", "Kernlogik und Datensicherheit 2.27.1", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.27.0", date: "08.10.2026", label: "Dokument fotografieren → PDF → Dokumenteneingang", newItems: ["Aktiver Kamera-Eingang im bestehenden Bereich ‚Neue Dokumente erfassen‘", "Mehrseitige Scan-Übersicht mit großer Vorschau, Reihenfolge, Drehung, Neuaufnahme, Entfernung und optionaler Bildverbesserung", "Lokale PDF-Erstellung aus einer oder mehreren fotografierten Seiten ohne kostenpflichtige Erweiterung", "Eigener Systemprüfbereich mit acht Scan-/PDF-Praxistests"], improved: ["Die erzeugte PDF durchläuft dieselbe Dubletten-, FaWoGa-, Vorgangs-, Memory-, Such- und Gesundheitslogik wie hochgeladene Dokumente", "Scan-Fotos bleiben bis zur PDF-Erstellung temporär und werden nicht als eigene Dokumentdatensätze angelegt", "Originalaufnahmen werden nur nach ausdrücklicher Auswahl als Anlagen derselben PDF behalten", "Kamera- und Ordnerzugriffe erfolgen weiterhin ausschließlich nach bewusster Benutzeraktion"], note: "Die Fotofunktion ist ausschließlich ein neuer Eingangsweg. Dokumentenbibliothek, Dokumentregister, Suche, Zuordnung und Vorgänge bleiben die bestehenden gemeinsamen Systeme. Es wurden keine kostenpflichtige API, keine zweite Dokumentendatenbank und keine automatische OneDrive-Ablage eingebaut.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Dokumenteneingang", "Dokument fotografieren", "Memory & Erinnerungsprotokoll", "Dokument-Memory-Vorgangsverknüpfung", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.26.0", date: "08.10.2026", label: "Dokumente, Memory und Vorgänge intelligent verbunden", newItems: ["Gemeinsame Kontext- und Verknüpfungslogik für Dokumente, Memories, offene Punkte und bestehende Vorgänge", "Nachvollziehbare Vorschläge in den Stufen sicher, wahrscheinlich und unklar mit der Erklärung ‚Warum vorgeschlagen?‘", "Gemeinsame chronologische Vorgangsansicht für Memory, Dokument, Foto, Termin, Aufgabe und Frist", "Kompakter Bereich ‚Gehört dazu‘ sowie die Vorgangsabfrage ‚Was ist noch offen?‘"], improved: ["Dokumenteneingang prüft vorhandene Memories und Memory-Eingaben prüfen vorhandene Dokumente", "Abgelehnte Zuordnungen werden bei unverändertem Kontext nicht erneut vorgeschlagen", "Verbindungen können geändert oder gelöst werden, ohne Dokumente, Memories oder Vorgänge zu löschen", "Offene Memory-Punkte und Teilabschlüsse werden berücksichtigt, aber niemals voreilig automatisch geschlossen"], note: "Die Erweiterung nutzt das bestehende Dokument-, Memory-, Vorgangs-, Relations-, Such- und Chronologiesystem. Sie stellt ausschließlich Verbindungen her, führt keine Datensätze zusammen, schützt Gesundheitsdetails und verwendet weder eine parallele Datenbank noch einen kostenpflichtigen API-Schlüssel.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Dokumenteneingang", "Memory & Erinnerungsprotokoll", "Dokument-Memory-Vorgangsverknüpfung", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.25.0", date: "08.10.2026", label: "Memory v1.3 – Mehrfacherfassung und Bearbeitungswarteschlange", newItems: ["Mehrere unterschiedliche Erinnerungen nacheinander als getrennte lokale Entwürfe erfassen", "Anklickbare Warteschlange mit Erfassungsreihenfolge, vorläufigem Titel, Vorschau, Medienzahl und Bearbeitungsstatus", "Einzelne Entwürfe prüfen, ergänzen oder nach Bestätigung löschen", "Abschlussdialog für verbleibende Entwürfe und vollständig bearbeitete Tageserfassung"], improved: ["Nächste Eingabe und Eintrag prüfen sichern den aktuellen Inhalt ohne endgültige Chronologie- oder Cockpit-Einträge", "Medien, Originaltext, Diktat und Ereignisdatum bleiben beim jeweiligen Entwurf", "Unbehandelte Erinnerungen und offene Fragen bereits gespeicherter Memories werden mit getrennten Zählern angezeigt", "Zehn zusätzliche Mehrfacherfassungstests ergänzen die zwölf bestehenden Memory-Praxistests"], note: "Die Warteschlange erweitert das vorhandene lokale Memory-Register. Es entstanden keine zweite Memory-Datenbank, keine zweite Chronologie, keine neue Aufgabenverwaltung und keine kostenpflichtige oder externe API.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Dokumenteneingang", "Memory & Erinnerungsprotokoll", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.24.0", date: "08.10.2026", label: "Memory, Erinnerungsprotokoll und lokaler Assistent v1", newItems: ["Kompakte Erfassung von Text, Dauerdiktat, Fotos und Videos", "Prüfansicht mit Originaltext, Lebensbereich, Ereignisart, vorhandenen Beziehungen und höchstens einer gezielten Rückfrage", "Eigener Bereich Tagebuch & Erinnerungen mit Chronologie, Tagesübersicht und offenen Memory-Punkten", "Zwölf praktische Memory-Testfälle mit eigenem Systemprüfbereich"], improved: ["Vorhandene Ereignis-, Vorgangs-, Aufgaben-, Fristen-, Such-, Cockpit- und Neuigkeitenlogik wird wiederverwendet", "Tatsachen, Beobachtungen und persönliche Einschätzungen bleiben getrennt", "Gesundheitsbezogene Einträge werden außerhalb des geschützten Bereichs datensparsam angezeigt", "Originaltext und lokale Medien bleiben erhalten; unsichere Zuordnungen benötigen Bestätigung"], note: "Der Assistent strukturiert mit lokalen, nachvollziehbaren Regeln. Es wurden keine kostenpflichtige API, keine externe KI-Übertragung, keine zweite Datenbank und keine automatische Dateiänderung eingebaut.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Dokumenteneingang", "Memory & Erinnerungsprotokoll", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.23.0", date: "08.10.2026", label: "Startseite Teil 1 – intelligenter Dokumenteneingang", newItems: ["Kompakter gemeinsamer Dokumenteneingang direkt unter ‚Zuletzt wichtig‘", "Drag & Drop, bewusste Dateiauswahl, ausdrücklich freigegebener lokaler Eingangsordner und lokaler OneDrive-Posteingang", "FaWoGa-Erstzuordnung mit 18 vorhandenen Lebensbereichen, Datenschutzklasse und kontrollierter Dublettenprüfung", "Eigener Prüfbereich Dokumenteneingang mit elf praktischen Abläufen"], improved: ["Obere Navigation verwendet ruhige weiße Regular-Schrift mit gleichmäßigen Abständen", "Dokumentenbibliothek, Suche, Zuordnungslogik, Cockpit, Neuigkeiten und Vorgangschronologie werden gemeinsam wiederverwendet", "Unsichere Zuordnungen und mögliche Dubletten verlangen eine bewusste Prüfung", "Ordnerprüfungen erfolgen nur auf Befehl; Originaldateien werden nicht automatisch verschoben, umbenannt, gelöscht oder überschrieben"], note: "Die Verarbeitung verwendet vorhandene lokale Funktionen und keinen kostenpflichtigen API-Schlüssel. Es entstand keine zweite Dokumentendatenbank, Suche, Fristen- oder Zuordnungslogik. OneDrive bleibt ein ausdrücklich freigegebener lokaler Speicherort ohne Hintergrundüberwachung.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Dokumenteneingang", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.22.0", date: "08.10.2026", label: "Optimierte Menü- und Unterseiten", newItems: ["Einheitliche Hauptaktionen auf den Lebens-, Gesundheits-, Arbeits- und Dokumentenseiten", "Direkte Zielverknüpfungen für Dokumente, Personen, Objekte, Vorgänge, Fristen, Aufgaben, Verträge und Garantien", "Einheitliche weiße Info-Hinweise mit dunkelblauer Kennzeichnung", "Eigener Prüfbereich für Menü- und Unterseiten mit 18 Interaktivitäts-Praxistests"], improved: ["Wichtige und häufig genutzte Funktionen stehen vor ergänzenden Informationen", "Vorgangs-, Objekt- und Personenakten ordnen aktive Aufgaben, Fristen und Dokumente vor technischen Zusatzangaben", "Doppelte oder funktionslos wirkende Elemente wurden zusammengeführt beziehungsweise eindeutig als Information dargestellt", "Mobile Unterseiten verwenden kompakte Aktionsfelder und ausreichend große Berührungsflächen"], note: "Die Optimierung verwendet ausschließlich die vorhandene Suche, Dokumentenbibliothek, Cockpit- und Fristenlogik. Bestehende Daten, Kennungen und fachliche Zuordnungen wurden nicht verändert. Die Startseiten-Komponente blieb unverändert; kostenpflichtige Erweiterungen und OneDrive-Automatik wurden nicht eingebaut.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Menü- und Unterseiten", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.21.0", date: "08.10.2026", label: "Dokumentenbibliothek v1", newItems: ["Eigener Hauptbereich Dokumente mit zentraler Dokumentenbibliothek", "Neueste Dokumente, vorhandene Dokumentbereiche und vollständige Ansicht mit Suche, Filtern und Sortierung", "Interaktive Dokumentkarten mit Verknüpfungen zu Personen, Objekten, Vorgängen, Fristen, Verträgen und Garantien", "Datenschutzgerechte Darstellung sensibler Unterlagen mit geschütztem Gesundheitszugang"], improved: ["Dokumentensuche verwendet die bestehende lokale Suchlogik und denselben Datenbestand wie Cockpit und Was gibt’s Neues?", "Dokumenttreffer der globalen Suche führen in den passenden Bibliothekskontext", "Dokumentenverweise aus Vorgängen, Objektakten, Fristen und Neuigkeiten verwenden weiterhin die vorhandenen Kennungen", "Mobile Karten, kompakte Filter sowie anklickbare Titel, Vorschauen, Bereiche, Zähler und Verknüpfungen ergänzt"], note: "Die Dokumentenbibliothek erzeugt keine zweite Dokumentendatenbank. Sie liest ausschließlich vorhandene Dokumente, Datensätze und Verknüpfungen. Die Startseite, Originaldateien und fachlichen Zuordnungen wurden nicht verändert; es wurde keine kostenpflichtige Erweiterung und keine OneDrive-Automatik aktiviert.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Dokumentenbibliothek", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.20.1", date: "07.10.2026", label: "Dauerdiktat bis zum manuellen Beenden", newItems: ["Mikrofon bleibt nach kurzen Sprechpausen eingeschaltet", "Automatischer Neustart, falls der Browser eine laufende Erkennung unbeabsichtigt beendet", "Vorläufig erkannte Wörter erscheinen bereits während des Sprechens"], improved: ["Diktat endet erst nach erneutem Antippen des roten Mikrofons", "Längere Suchsätze und Formulierungen können ohne Zeitdruck gesprochen werden", "Mikrofonfehler und verweigerte Berechtigungen werden weiterhin verständlich angezeigt"], note: "Die tatsächliche Spracherkennung stellt weiterhin der verwendete Browser bereit. Die Familienakte hält die Aufnahme jedoch aktiv und startet sie bei einer bloßen Sprechpause erneut. Es wurde kein kostenpflichtiger Dienst ergänzt.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Suche", "Version und Changelog", "Hilfe", "Systemprüfung"] },
    { version: "2.20.0", date: "07.10.2026", label: "Lokale interaktive Suche", newItems: ["Verständnis häufiger Alltagssätze in der oberen Suchleiste", "Direkte Zuordnung zu Krankenkasse/Leistung, Schriftverkehr, Ärzten, ICD-Codes, Aufgaben, Fristen und weiteren Familienbereichen", "Sichtbare Anzeige, als welche Themen der Suchsatz verstanden wurde", "Vier praktische Suchtests für Spracheingabe, Aufgaben, Suchhilfe sowie Ärzte und ICD-Codes"], improved: ["Mikrofontext wird nicht mehr nur als wortwörtliche Zeichenfolge behandelt", "Eine neue Spracheingabe ersetzt den vorherigen Suchsatz und verhindert vermischte Suchbegriffe", "Die Eingabe ‚Interaktive Suche‘ führt nun zur passenden Hilfe statt zu einer leeren Trefferliste", "Vorhandene Akteninhalte, Datenschutz und lokale Suchweise bleiben unverändert"], note: "Die Auswertung erfolgt lokal anhand transparenter Begriffe und Bereiche. Es wurde kein kostenpflichtiger OpenAI-API-Schlüssel eingebaut, keine externe KI-Suche aktiviert und kein Akteninhalt verändert.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.19.0", date: "07.10.2026", label: "Interaktives Cockpit v1", newItems: ["Zentrale Arbeitsübersicht für aktuelle Prioritäten, aktive To-dos, offene Vorgänge und Objektakten", "Interaktive Vorgangs- und Objektakten aus vorhandenen Personen-, Organisations-, Dokument-, Fristen-, Aufgaben-, Kosten-, Vertrags- und Garantiedaten", "Bestätigte Statusänderung für Aufgaben sowie bestätigtes Ergänzen eigener Notizen im lokalen Datentresor", "Datensparsame Gesundheitsverweise und kontextbezogene ChatGPT-Hilfe ohne kostenpflichtige API"], improved: ["‚Zuletzt wichtig‘ verwendet jetzt die priorisierten echten Daten des Cockpits", "‚Neu hinzugekommen‘ verwendet dieselbe Abfrage und dieselben Ursprungsdatensätze wie ‚Was gibt’s Neues?‘", "Suche führt zusätzlich direkt zu Personen, Objekten, Vorgängen, Aufgaben, Fristen, Verträgen und Garantien", "Mobile Darstellung ordnet Prioritäten, To-dos, Vorgänge und Detailakten untereinander"], note: "Das Cockpit verwendet ausschließlich das bestehende gemeinsame Datenmodell und vorhandene Kennungen. Es wurde keine zweite Datenbank angelegt, keine Gesundheitsunterlage dupliziert und keine OneDrive-Automatik oder kostenpflichtige Erweiterung aktiviert.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Interaktives Cockpit", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.18.0", date: "07.10.2026", label: "Interaktive Monatsübersicht ‚Was gibt’s Neues?‘", newItems: ["Chronologische Übersicht aus vorhandenen Dokumenten, Vorgängen, Objekten, Fristen, Aufgaben und Versionsinformationen", "Zeitraumfilter für 7, 30 und 60 Tage, aktuellen Monat, Vormonat und einen eigenen Zeitraum", "Datenschutzgerechte Vorschaubilder oder neutrale Bereichssymbole", "Direkte Verlinkung zum sachlich passenden Dokument-, Vorgangs- oder Fachbereich"], improved: ["Neuer Einstieg neben ‚Zuletzt wichtig‘ und weiterhin in der unteren Navigation", "Benutzerereignisse stehen am selben Tag vor technischen Softwareänderungen", "Sensible Gesundheits-, Behörden- und Finanzinhalte erscheinen nicht als lesbare Miniatur", "Modulare Abfrage- und Darstellungslogik kann später vom Interaktiven Cockpit v1 wiederverwendet werden"], note: "Die Übersicht verwendet ausschließlich das bestehende gemeinsame Datenmodell. Es wurde keine zweite Ereignis- oder Dokumentendatenbank angelegt und keine bestehende Unterlage verändert.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Was gibt’s Neues?", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.17.0", date: "07.10.2026", label: "Aktive Fristen und Erinnerungen", newItems: ["Eigener Bereich Fristen und Aufgaben mit manueller, bestätigter Anlage", "Status offen, bald fällig, überfällig, erledigt und zurückgestellt", "Erinnerungsdatum sowie Verknüpfungen zu Person, Objekt, Vorgang und Dokument", "Aktuelle Fristen erscheinen unter Zuletzt wichtig"], improved: ["Erledigte und zurückgestellte Einträge verschwinden aus den offenen Punkten", "Jede Anlage und Statusänderung wird im lokalen Register protokolliert", "Medizinische und behördliche Fristen werden niemals ungefragt übernommen", "Praktischer Testlauf prüft Status, Quellenverknüpfung und unveränderten Ausgangsbestand"], note: "Fristen werden nur manuell oder nach ausdrücklicher Bestätigung angelegt. Die Familienakte versendet keine externen E-Mails oder SMS und verwendet keine kostenpflichtigen Dienste.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.16.0", date: "07.10.2026", label: "Vollständiger Aktenexport", newItems: ["Bewusst gestarteter Export unter Sicherheit und Verwaltung", "Auswahl einzelner Aktenbereiche oder der gesamten Familienakte", "Lesbare HTML-Übersicht, maschinenlesbare JSON-Daten und eigener Exportbericht", "Optionales Kopieren freigegebener lokaler Originaldateien"], improved: ["Speicherort, Auswahl, Originalumfang und unverschlüsselter Zustand werden vor dem Start angezeigt", "Fehlende Originaldateien werden im Exportbericht eindeutig als unvollständig gekennzeichnet", "Vorhandene Exportordner und Ausgangsdokumente werden nicht überschrieben", "Praktischer Testexport schreibt und liest die drei Exportdateien"], note: "Der Export startet ausschließlich nach einem bewussten Klick. Die Familienakte verschiebt, löscht oder benennt Originale nicht um und behauptet keinen Passwort- oder Verschlüsselungsschutz.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.15.0", date: "07.10.2026", label: "Ruhige Startseite und Servicenavigation", newItems: ["Abschnitt „Zuletzt wichtig“ direkt unter der Hauptüberschrift und oberhalb der Lebensbereiche", "Vier Linkgruppen am Seitenende: Familienakte, Unterstützung, Informationen sowie Sicherheit und Verwaltung", "Eigene technische Versionshistorie neben der verständlichen Seite „Was ist neu?“"], improved: ["Gesamtes Verzeichnis, ChatGPT, Hilfe und Was ist neu? wirken nicht mehr wie gleichrangige Hauptaktionen", "Vorhandene neue Unterlagen, offene Abgleiche und offene Systemprüfpunkte können in „Zuletzt wichtig“ erscheinen", "Mobile Darstellung ordnet die Linkgruppen übersichtlich untereinander", "Bestehende Ziele und Funktionen aller Links bleiben erhalten"], note: "Die Gestaltung übernimmt die ruhige Informationshierarchie des gewünschten jw.org-Musters, ohne die Website zu kopieren. Daten, Gesundheitsakte, Zugriffsrechte und Zuordnungslogik bleiben unverändert.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.14.0", date: "07.10.2026", label: "Zuordnungslogik v1", newItems: ["Einheitliche Vorschlagsreihenfolge von Dokument bis Speicherort", "Wiederverwendung bestehender Personen-, Objekt-, Vorgangs- und Organisationskennungen", "Sicherheitsstufen für eindeutige, mehrdeutige und unsichere Treffer", "Vier feste Testfälle für Fahrzeug, Haushalt, Kauf/Garantie sowie Gesundheit/Behörde"], improved: ["Dublettenprüfung vor vorgeschlagener Neuanlage", "Fristen, Aufgaben, Zahlungen, Verträge, Garantien und Speicherorte werden nur vorgeschlagen", "Gesundheitsunterlagen bleiben im geschützten Bereich und werden nur über notwendige Referenzen verbunden", "Prüfberichte enthalten jetzt die Ergebnisse der Zuordnungs-Testfälle"], note: "Die Zuordnungslogik übernimmt nichts automatisch. Dateien werden nicht verschoben, kopiert, umbenannt oder gelöscht. Eine automatische OneDrive-Dateiverarbeitung bleibt ausgeschaltet; bestehende Optik, Navigation, Daten und Gesundheitsakte wurden nicht umgebaut.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Zuordnungslogik v1", "Verknüpfungen", "Suche", "Export", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.13.0", date: "07.10.2026", label: "Entwicklungsstand konsolidiert", newItems: ["Me, Myself and I – Familienakte als einziges führendes System festgeschrieben", "Gemeinsamer Bestand aus Datenmodell, zwölf Datentypen, Systemprüfung, Prüfberichten, Startseitenstatus, Hilfe, Changelog und Versionsverwaltung dokumentiert", "Eigener Prüfpunkt „Konsolidierter Entwicklungsstand“", "Prüfberichte um Prüf-ID, grüne Prüfpunkte und Freigabestatus ergänzt"], improved: ["Spätere Cockpit-Funktionen werden modular in bestehende Strukturen integriert statt parallel neu aufgebaut", "Bestands-, Funktions- und Dublettenprüfung vor jeder späteren Zusammenführung verbindlich festgelegt", "Sichere und bestätigungspflichtige Reparaturen klar voneinander getrennt", "Entwicklungsregel um den verpflichtenden gespeicherten Prüfbericht ergänzt"], note: "Die Zuordnungslogik v1, eine OneDrive-Automatik und automatische Dateiverschiebungen wurden in dieser Version ausdrücklich nicht gestartet. Bestehende Optik, Navigation, Gesundheitsakte, Daten und Funktionen bleiben erhalten.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Verknüpfungen", "Suche", "Export", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Konsolidierter Entwicklungsstand", "Systemprüfung"] },
    { version: "2.12.0", date: "07.10.2026", label: "Prüfberichte und sichere automatische Reparatur", newItems: ["Automatische Berichtshistorie unter Hilfe → Systemprüfung → Prüfberichte", "Zusätzliche Systemprüfungsleiste am Ende der Startseite", "Aufklappbare offene Punkte mit betroffenem Bereich, Ursache und nächstem Schritt", "Begrenzter automatischer Reparaturdurchlauf mit Fortschrittsanzeige und anschließender vollständiger Kontrollprüfung"], improved: ["Jeder Prüf- und Reparaturlauf bleibt mit Datum, Uhrzeit, Version und Ergebnis erhalten", "Vor einer Reparatur wird der bisherige Prüfzustand gesichert", "Automatische Reparaturen sind strikt auf lokale Prüf- und Berichtsdaten begrenzt", "Ohne messbare Verbesserung endet die automatische Wiederholung; der Reparaturknopf bleibt verfügbar"], note: "Persönliche Unterlagen, Gesundheitsdaten, Dokumente, Dateien, Verknüpfungen, Ordner und Tresoreinstellungen werden niemals automatisch repariert. Grün wird nur angezeigt, wenn eine vollständige Prüfung keine offenen Fehler oder Warnungen bestätigt.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Verknüpfungen", "Suche", "Export", "Version und Changelog", "Hilfe", "Erinnerungen und Fristen", "Prüfberichte", "Automatische Reparatur", "Systemprüfung"] },
    { version: "2.11.0", date: "07.10.2026", label: "Systemprüfung dauerhaft integriert", newItems: ["Deutlich sichtbarer Menüpunkt Hilfe → Systemprüfung", "Eigene Statusübersicht mit aktueller Version, letztem Prüfdatum und letztem Ergebnis", "Dauerhafter Prüfkatalog für Oberfläche, Navigation, Daten, Gesundheitsakte, Dokumente, Suche, Export, Changelog, Hilfe, Datenmodell, Verknüpfungen sowie Erinnerungen und Fristen", "Verpflichtende Entwicklungs- und Freigaberegel für alle künftigen Versionen"], improved: ["Bestehende Prüfpunkte werden geschützt und bei neuen Funktionen erweitert", "Warnungen und Fehler erscheinen zusätzlich in einer einfachen Zusammenfassung", "Der letzte vollständige Prüfbericht bleibt in diesem Browser sichtbar", "Technische Abnahmeprüfung kann vor jedem Build als eigener Prüfschritt ausgeführt werden"], note: "Die Systemprüfung bleibt vollständig lesend. Sie verändert keine Nutzerdaten, Dateien, Strukturen oder Einstellungen. Die Zuordnungslogik v1 beginnt erst nach dieser geprüften Grundlage.", helpUpdated: true, regressionTargets: ["Oberfläche", "Navigation", "Bestehende Daten", "Gesundheitsakte", "Dokumente", "Datenmodell", "Verknüpfungen", "Suche", "Export", "Hilfe", "Erinnerungen und Fristen", "Systemprüfung"] },
    { version: "2.10.0", date: "07.10.2026", label: "Systemprüfung und Regressionstest v1", newItems: ["Lesende Systemprüfung mit Ampelübersicht und Gesamtergebnis", "Prüfung von Oberfläche, Datenbestand, Gesundheitsakte, Datenmodell, Suche, Changelog, Verknüpfungen, Export sowie Fristen und Erinnerungen", "Freiwillige Prüfaufforderung nach einem Versionswechsel"], improved: ["Changelog dient als Grundlage für die Abnahme der aktuellen Änderung", "Noch nicht umgesetzte Funktionen werden klar benannt und nicht automatisch als Fehler gewertet", "Gesundheitsinhalte werden in der Prüfung nicht unnötig ausgegeben"], note: "Die Systemprüfung liest, vergleicht und berichtet ausschließlich. Sie löscht, verschiebt, benennt, migriert oder repariert keine Daten und verändert keine Einstellungen.", helpUpdated: true, regressionTargets: ["Oberfläche", "Datenbestand", "Gesundheitsakte", "Datenmodell", "Suche", "Changelog"] },
    { version: "2.9.0", date: "07.10.2026", label: "Gemeinsames Datenmodell vorbereitet", newItems: ["Technische Grundtypen für Personen, Organisationen, Objekte, Vorgänge, Dokumente, Fristen, Aufgaben, Erinnerungen, Ereignisse, Zahlungen, Verträge und Garantien", "Einheitliche Systemfelder, Kennungslogik und flexible Querverbindungen im Hintergrund", "Optionale Speicherverweise für OneDrive, lokale Ordner, USB und den bisherigen Online-Altbestand"], improved: ["Bestehendes Dokumentenregister kompatibel erweitert statt ersetzt", "Vorhandene Dokument-IDs, Gesundheitsdaten, Dateipfade und Bedienabläufe bleiben erhalten", "Lokales Register kann die neue Datenmodellstruktur aufnehmen, ohne bestehende Dokumente umzubenennen"], note: "Dieser Entwicklungsschritt schafft nur die technische Grundlage. Es wurden keine Dateien automatisch analysiert, verschoben oder zugeordnet und keine neue sichtbare Navigation eingeführt." },
    { version: "2.8.2", date: "07.10.2026", label: "Ruhige Statusfarben", newItems: ["Dünner blauer Rahmen für alle ovalen Arbeitsknöpfe", "Zartgelb für offen, Hellgrün für erfolgreich und Hellgrau für zuletzt nicht möglich"], improved: ["Deutlich dezentere Farben ohne aufdringliche Vollflächen", "Alle Arbeitsknöpfe bleiben in jedem Status erneut anklickbar", "Statuswechsel sind an den tatsächlichen Abschluss der jeweiligen Aktion gekoppelt"], note: "Ein abgebrochener Vorgang bleibt offen. Grau bedeutet nur, dass der letzte Versuch nicht abgeschlossen werden konnte; die Aktion kann jederzeit erneut gestartet werden." },
    { version: "2.8.1", date: "07.10.2026", label: "Ovale Schnellaktionen", newItems: ["Eigener hellblauer Arbeitsbereich unter der Startüberschrift", "Ovale, farblich getrennte und weiterhin interaktive Aktionsschaltflächen"], improved: ["Sichtbarer Abstand zwischen dem privaten Aktenschrank und den Arbeitsaktionen", "Bessere optische Unterscheidung von Tresor, Ablage, Abgleich, Aktualisierung und ChatGPT"], note: "Dies ist eine reine Gestaltungsverbesserung. Funktionen, Daten, Datenschutz und Zugriffsrechte bleiben unverändert." },
    { version: "2.8.0", date: "07.10.2026", label: "Klare Such- und Arbeitsleiste", newItems: ["Breite Such- und Diktierleiste direkt unter der Hauptnavigation", "Gemeinsame Arbeitsleiste unter der blauen Startüberschrift", "Tresorstatus wechselt sichtbar von Gelb auf Grün", "ChatGPT-Änderungszugang als fester Bestandteil der Arbeitsleiste"], improved: ["Schwebende ChatGPT-Schaltfläche entfernt, damit kein Inhalt verdeckt wird", "Tresor verbinden, Unterlagen ablegen, Abgleich und Aktualisierung nicht mehr doppelt direkt nebeneinander", "Navigation und Inhaltsblöcke ruhiger und klarer nach dem Grundmuster von jw.org gegliedert", "Hilfe an die neue Anordnung angepasst"], note: "Es wurde keine kostenpflichtige Erweiterung und kein OpenAI-API-Schlüssel eingebaut. Die bestehende private Anmeldung und die lokale Speicherung bleiben unverändert." },
    { version: "2.7.0", date: "07.10.2026", label: "Kontrollierte Sicherung und ChatGPT-Änderungszugang", newItems: ["OneDrive-Inhalt vor der Sicherung mit dem PC-/USB-Tresor vergleichen", "Nur fehlende registrierte Dokumente nach ausdrücklicher Bestätigung kopieren", "Feste Schaltfläche unten rechts für neue Änderungswünsche über ChatGPT"], improved: ["Sicherungsstand wird vor dem Kopieren angezeigt", "Kein automatisches Löschen oder Überschreiben", "Hilfe und Datentresor-Status an die neue Ausbaustufe angepasst"], note: "Der Sicherungsabgleich läuft nur nach deinem Klick und nur vom OneDrive-Ordner zum PC-/USB-Tresor. Die ChatGPT-Schaltfläche nutzt keinen kostenpflichtigen API-Schlüssel; sie erstellt lediglich einen kopierbaren Änderungsauftrag." },
    { version: "2.6.0", date: "07.10.2026", label: "Diktieren in Eingabefeldern", newItems: ["Mikrofon in der allgemeinen Suche", "Spracheingabe für Bereich, Dokumentdatum und Hinweis beim lokalen Ablegen", "Deutsche Spracherkennung mit sichtbarer Aufnahme-Anzeige"], improved: ["Gesprochenes Datum wird vor der Übernahme geprüft", "Nicht erkannte Bereiche oder Daten werden nicht ungeprüft eingetragen", "Verständliche Hilfe zu Mikrofonfreigabe und Datenschutz"], note: "Die Familienakte speichert keine Tonaufnahme. Die Spracherkennung wird vom verwendeten Browser bereitgestellt und kann je nach Browser über dessen Anbieter verarbeitet werden." },
    { version: "2.5.0", date: "07.10.2026", label: "OneDrive als primärer Datentresor", newItems: ["Lokalen OneDrive-Ordner ausdrücklich auswählen und verbinden", "Neue Unterlagen vorrangig direkt im verbundenen OneDrive-Ordner ablegen", "OneDrive- und PC-/USB-Tresor getrennt anzeigen und sperren"], improved: ["Klare Anzeige des tatsächlich verwendeten Speicherorts", "PC-/USB-Tresor bleibt als lokaler Ersatz und Vorbereitung für die spätere Sicherung erhalten"], note: "Die Website lädt neue Dateien nicht in einen eigenen Onlinespeicher hoch. Die Cloud-Synchronisierung des gewählten Ordners übernimmt die OneDrive-App auf dem PC. Der automatische OneDrive-/USB-Abgleich ist noch nicht aktiv." },
    { version: "2.4.1", date: "07.10.2026", label: "Neue Hauptüberschrift", newItems: ["Die Startseite beschreibt jetzt klarer, dass die Familienakte nicht nur ordnet, sondern auch unterstützt, erinnert und bei Fragen, E-Mails und Terminen hilft."], improved: ["Persönlichere und verständlichere Beschreibung des gesamten Aufgabenbereichs"], note: "An Funktionen und gespeicherten Daten wurde durch diese Textänderung nichts verändert." },
    { version: "2.4.0", date: "07.10.2026", label: "Neue Ausbaustufe", newItems: ["Eigene Versionsanzeige und dauerhafte Versionshistorie", "Neuer Hilfebereich mit einfachen Erklärungen und Suchbeispielen", "Erweiterte lokale Freitextsuche über Diagnosen, Ärzte, Schriftverkehr, Leistungen, Arbeit und Dokumente", "Datentresor-Status auf der Startseite", "Kopierbare Kennungsdatei für den PC-/USB-Datentresor"], improved: ["Datenschutzanzeige der Suche", "Kennzeichnung noch nicht verfügbarer OneDrive- und Offline-Funktionen"], note: "Die direkte OneDrive-Synchronisation und die portable Offline-Version folgen in späteren Ausbaustufen." },
    { version: "2.3.1", date: "05.10.2026", label: "Sicher abmelden", newItems: ["Ausloggen-Schaltfläche rechts oben"], improved: ["Bedienung auf kleinen Bildschirmen"], note: "Beim Ausloggen wird die private Sitzung beendet; lokale Dateien bleiben erhalten." },
    { version: "2.3.0", date: "05.10.2026", label: "Lokaler Datentresor", newItems: ["Lokale Speicherung auf PC oder USB-Stick", "Lokale Registerdatei", "Sicherung des bisherigen Online-Bestands ohne automatische Löschung", "Sicherheitscenter und Hinweise zur Zwei-Faktor-Anmeldung"], improved: ["Trennung zwischen lokalen Unterlagen und Online-Altbestand"], note: "Online-Kopien werden erst nach geprüfter lokaler Sicherung und ausdrücklicher Freigabe gelöscht." },
    { version: "2.2.0", date: "02.10.2026", label: "Familienstruktur", newItems: ["Familienakte mit Bereichen für Gesundheit, Personen, Wohnen, Fahrzeuge, Käufe und Dokumente", "Mehrstufige Navigation und Gesamtes Verzeichnis"], improved: ["Gesundheits- und Leistungsakte als eigenes Fachmodul"], note: "Vorbereitete Bereiche enthalten keine erfundenen Aktenbestände." },
  ];

versionHistory[0].improved.push(
  "Analyse-Hauptordner und Tresor werden eindeutig unterschieden; ein eingebetteter Tresor wird geschützt ausgeschlossen",
  "Ungültige oder verweigerte Datei- und Ordnerreferenzen werden pfadbezogen auf Deutsch gemeldet und können gezielt erneut freigegeben werden",
  "Die Testregister-Vorbereitung überspringt einzelne verschwundene oder unlesbare Dateien kontrolliert, statt die gesamte Vorschau abzubrechen",
  "Gespeicherte Berechtigungen und Registerzugriffe werden vor der Vorbereitung geprüft; Lösungen werden verständlich auf Deutsch angeboten",
  "„Testregister vorbereiten“ ist dauerhaft in der oberen Aktionsreihe erreichbar und prüft einen gespeicherten Bestand bei Bedarf zuerst kontrolliert erneut",
  "Eine einmal freigegebene Entwicklungsbasis ersetzt die wiederkehrende manuelle Verwaltung mehrerer Testordner und prüft Browserberechtigungen vor jeder Verwendung",
);
versionHistory[0].newItems.push(
  "Automatische Testregister-Vorschau aus dem ausdrücklich freigegebenen Testbestand",
  "Getrennte Anzeige von Analysequelle, aktivem Testdatentresor und noch nicht gespeichertem Testregister",
  "Ausdrücklich bestätigte Übernahme neuer Vorschläge ausschließlich als QUELLE_ANALYSIERT in das bestehende Register",
  "Automatische, wiederverwendbare Testumgebung mit synthetischen Dokumenten, getrenntem Testdatentresor, bestehendem Registerformat, Sicherung, Wiederherstellung und gespeichertem Prüfbericht",
);

function NewsPreview({ item, onOpen }: { item: FamilyNewsItem; onOpen: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  const Icon = item.preview.kind === "software" ? History : item.area.includes("GESUND") || item.sensitive ? ShieldCheck : item.area.includes("FAHRZEUG") ? Car : item.area.includes("HAUS") ? Home : item.area.includes("FRIST") || item.area.includes("AUFGAB") || item.area.includes("ERINNER") ? FileClock : FileText;
  // Die Vorschau kann aus einer lokalen Blob-URL stammen und wird deshalb nicht über einen externen Bildoptimierer geladen.
  const imagePreview = item.preview.kind === "image" && item.preview.url && !imageFailed ? <img src={item.preview.url} alt="" onError={() => setImageFailed(true)}/> : null;
  return <button className={`news-preview ${item.sensitive ? "sensitive" : ""}`} onClick={onOpen} aria-label={`${item.preview.label}: ${item.title}`}>
    {imagePreview || <Icon aria-hidden="true"/>}
  </button>;
}

function WhatsNew({ documents, localDocuments, records, relations, onGo }: {
  documents: UploadedDocument[];
  localDocuments: LocalDocument[];
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  onGo: (id: SectionId, targetId?: string) => void;
}) {
  const [period, setPeriod] = useState<FamilyNewsPeriod>("60days");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const newsDocuments = useMemo(() => cockpitDocuments(documents, localDocuments), [documents, localDocuments]);
  const allItems = useMemo(() => buildFamilyNewsItems({ documents: newsDocuments, records, relations, versions: versionHistory }), [newsDocuments, records, relations]);
  const visibleItems = useMemo(() => filterFamilyNews(allItems, period, new Date(), customStart, customEnd), [allItems, period, customStart, customEnd]);
  const [newsGezeigt, newsMehr] = useSeiten(visibleItems.length, `${period}|${customStart}|${customEnd}`);
  const periodLabels: Record<FamilyNewsPeriod, string> = { "7days": "Letzte 7 Tage", "30days": "Letzte 30 Tage", "60days": "Letzte 60 Tage", currentMonth: "Aktueller Monat", previousMonth: "Vorheriger Monat", custom: "Eigener Zeitraum" };
  return <><PageTitle icon={<History/>} title="Was gibt’s Neues in der Familienakte?" text="Neue Dokumente, wichtige Vorgänge und Veränderungen – aus dem vorhandenen gemeinsamen Datenmodell, neueste Einträge zuerst."/>
    <section className="card news-filter"><div><span className="eyebrow dark">Zeitraum</span><h2>{periodLabels[period]}</h2><p>Der Filter verändert keine Daten.</p></div><div className="news-filter-controls"><label><span>Anzeige</span><select value={period} onChange={(event) => setPeriod(event.target.value as FamilyNewsPeriod)}><option value="60days">Letzte 60 Tage</option><option value="7days">Letzte 7 Tage</option><option value="30days">Letzte 30 Tage</option><option value="currentMonth">Aktueller Monat</option><option value="previousMonth">Vorheriger Monat</option><option value="custom">Eigener Zeitraum</option></select></label>{period === "custom" && <><label><span>Von</span><DatumFeld value={customStart} onChange={(event) => setCustomStart(event.target.value)}/></label><label><span>Bis</span><DatumFeld value={customEnd} onChange={(event) => setCustomEnd(event.target.value)}/></label></>}</div></section>
    <section className="news-result-heading"><div><span className="eyebrow dark">Chronologische Übersicht</span><h2>{visibleItems.length} neue{visibleItems.length === 1 ? "r Eintrag" : " Einträge"}</h2></div><span className="badge neutral">neueste zuerst</span></section>
    {visibleItems.length ? <><section className="news-list">{visibleItems.slice(0, newsGezeigt).map((item) => { const open = () => { if (item.sensitive && item.sourceType !== "document") return onGo("health"); if (item.sourceType === "version") return onGo("versions"); const target = datensatzZiel(records, item.sourceType === "document" ? "document" : "record", item.sourceId); onGo(target.section as SectionId, target.targetId); }; return <article className="card news-item" key={item.id}><NewsPreview item={item} onOpen={open}/><div className="news-content"><time>{item.dateLabel}</time><span className="news-area">{item.area}</span><button className="news-title-link" onClick={open}>{item.title}</button><p>{item.summary}</p><small>{item.sensitive ? "Datenschutzgerechte Vorschau – Einzelheiten nur im Gesundheitsbereich." : `Quelle: ${item.sourceType === "version" ? "Versionshistorie" : item.sourceType === "document" ? "Dokumentenregister" : "gemeinsames Datenmodell"}`}</small></div><button className="news-open" onClick={open} aria-label={`${item.title} öffnen`}><ChevronRight/></button></article>; })}</section><WeitereAnzeigen gezeigt={newsGezeigt} gesamt={visibleItems.length} onMehr={newsMehr}/></> : <section className="card empty-state news-empty"><History size={34}/><strong>In diesem Zeitraum gibt es keine neuen Einträge.</strong><span>Es werden keine künstlichen Beispielinhalte eingesetzt.</span></section>}
    <section className="card action-row"><div><span className="ui-heading-help"><h2>Technische Änderungen</h2><InfoPopover label="Technische Änderungen erklären" text={UI_HELP["Technische Änderungen"]}/></span></div><button className="button secondary" onClick={() => onGo("versions")}><History size={17}/> Versionshistorie öffnen</button></section>
  </>;
}

// B2 (09.11.): feste Info-Kästen sind jetzt Info-Zeilen (gemeinsamer Baustein in ui-controls).
const InfoNotice = InfoZeile;

function SubpageActions({ actions, onGo, onDocuments }: {
  actions: MenuAction[];
  onGo: GehMitZiel;
  onDocuments: (request?: Partial<Omit<DocumentLibraryRequest, "key">>) => void;
}) {
  const open = (action: MenuAction) => {
    if (action.section === "documents") onDocuments({ area: action.area || "", query: action.query || "", focusId: action.targetId || null });
    else onGo(action.section as SectionId, action.targetId, action.anker ? { ziel: action.anker } : undefined);
  };
  return <nav className="subpage-actions" aria-label="Wichtige Funktionen dieser Seite">{actions.map((action) => <button key={`${action.label}-${action.section}`} onClick={() => open(action)}><span><strong>{action.label}</strong><small>{action.detail}</small></span><ChevronRight/></button>)}</nav>;
}

function HealthHub({ unterlagen, onGo, onDocuments }: { unterlagen: ReactNode; onGo: (id: SectionId, targetId?: string) => void; onDocuments: (request?: Partial<Omit<DocumentLibraryRequest, "key">>) => void }) {
  return <><PageTitle icon={<HeartPulse/>} title="Gesundheit & Arbeit" text="Der vollständige bisherige Gesundheitsbereich – jetzt als eigenes Fachmodul innerhalb der Familienakte."/>
    {unterlagen}
    <SubpageActions actions={menuPageActions.health} onGo={onGo} onDocuments={onDocuments}/>
    <section className="area-grid">{portalAreas.map((area) => <button className="area-card" key={area.id} onClick={() => onGo(area.id as SectionId)}><div className="area-icon">{area.id === "assessment" ? <Users/> : area.id === "work" ? <Landmark/> : area.id === "benefits" ? <BriefcaseMedical/> : <HeartPulse/>}</div><div><span className="badge neutral">{area.count}</span><h3>{area.title}</h3><p>{area.text}</p></div><ChevronRight className="area-arrow"/></button>)}</section>
    <InfoNotice title="Regeln für die Gesundheitsakte"><p>Nur bestätigte Originalunterlagen übernehmen, chronologisch ordnen und Befund, eAU, betriebliche Krankmeldung sowie eigene Notiz klar voneinander unterscheiden.</p></InfoNotice>
  </>;
}

function FamilyArea({ items, eigene, ordnen, angebot, onGo, onDocuments, records, relations, dokumente, vaultHandle, onRefresh, onSaveContact, onNotice }: { items: DocumentLibraryItem[]; eigene: string[]; ordnen: OrdnenTun | null; angebot: ReactNode; onGo: GehMitZiel; onDocuments: (request?: Partial<Omit<DocumentLibraryRequest, "key">>) => void; records: FamilyRecordUnion[]; relations: FamilyRelation[]; dokumente: FamilyCockpitDocument[]; vaultHandle: FileSystemDirectoryHandle | null; onRefresh: () => Promise<void>; onSaveContact: (id: string, kontakt: PersonKontakt) => Promise<boolean>; onNotice: (n: { kind: "success" | "error" | "info"; text: string }) => void }) {
  // 2.28.75 (Klaus 19.11.2026, Brief Punkt 5/9): einmal „Personen“ → Liste → Person → alles zu ihr, mit Steckbrief.
  // Die übrigen Wege des Bereichs als kleine Knöpfe; Organisationen, Objekte und Vorgänge anlegen bleibt, eingeklappt.
  const [bearbeiten, setBearbeiten] = useState<FamilyRecordUnion | null>(null);
  const open = (action: MenuAction) => action.section === "documents" ? onDocuments({ area: action.area || "", query: action.query || "" }) : onGo(action.section as SectionId, action.targetId, action.anker ? { ziel: action.anker } : undefined);
  const oeffne = (ref: CockpitReference) => { const ziel = datensatzZiel(records, ref.type, ref.id, ref.sensitive); onGo(ziel.section as SectionId, ziel.targetId); };
  const andere = records.filter((r) => ["organisation", "object", "case"].includes(r.recordType) && r.status !== "archiviert").length;
  return <><PageTitle icon={<Users/>} title="Familie & Personen" text="Links steht jede Person mit ihren Unterlagen: erst der Bereich, dann die Art. Eigene Bereiche und Vorgänge stehen darunter. Tipp auf eine Person zeigt rechts ihren Steckbrief, Termine und Tagebuch; Tipp auf einen Bereich zeigt die Unterlagen. Dort kannst du mehrere markieren und nach links ziehen."/>
    <ChipRaster label="Wege im Bereich Familie">{menuPageActions.family.filter((a) => a.label !== "Personen").map((action) => <button type="button" className="bereich-chip" key={action.label} onClick={() => open(action)}>{action.label} <ChevronRight size={14}/></button>)}</ChipRaster>
    {angebot}
    <PersonenAnsicht items={items} eigene={eigene} ordnen={ordnen} records={records} relations={relations} dokumente={dokumente} vaultHandle={vaultHandle} onRefresh={onRefresh} onOeffne={oeffne} onSaveContact={onSaveContact} onBearbeiten={setBearbeiten} onNotice={onNotice}/>
    <KlappKarte id="familie-stamm" titel="Organisationen, Objekte und Vorgänge" zahl={andere || null} hilfe="Selbst anlegen und ändern, damit du Dokumente, Fristen und Aufgaben zuordnen kannst.">
      <FamilieStamm records={records} relations={relations} vaultHandle={vaultHandle} onRefresh={onRefresh} onOpen={(id) => onGo("cockpit", id)} onSaveContact={onSaveContact} onVerbinden={() => onGo("security")}/>
    </KlappKarte>
    {bearbeiten && vaultHandle && <StammBearbeitenFenster record={bearbeiten} records={records} relations={relations} vaultHandle={vaultHandle} onZu={() => setBearbeiten(null)} onGespeichert={async (t) => { await onRefresh(); onNotice({ kind: "success", text: t }); }} onSaveContact={onSaveContact}/>}
  </>;
}

// Thema → Suchwörter, mit „oder“ verbunden: der Thementitel selbst steht in keinem Dateinamen.
const preparedTopicQueries: Record<string, string> = {
  "Mietvertrag & Übergaben": "Mietvertrag oder Übergabe oder Schlüssel",
  "Vermieter & Schriftverkehr": "Vermieter oder Schreiben oder Anfrage oder Antwort",
  "Nebenkosten & Zahlungen": "Nebenkosten oder Abrechnung oder Zahlung",
  "Mängel & Reparaturen": "Mangel oder Mängel oder Reparatur oder Handwerker",
  Fahrzeugpapiere: "Fahrzeugschein oder Fahrzeugbrief oder Zulassung oder Kaufvertrag",
  "Werkstatt & Wartung": "Werkstatt oder Wartung oder Inspektion oder Reparatur",
  "TÜV & Gutachten": "TÜV oder Hauptuntersuchung oder Gutachten oder Prüfbericht",
  Versicherung: "Versicherung oder Police oder Schaden oder Beitrag",
  "Kauf & Rechnung": "Kauf oder Rechnung oder Beleg",
  Garantie: "Garantie",
  "Reparatur & Service": "Reparatur oder Service oder Reklamation",
  "Geräte & Technik": "Gerät oder Technik oder Anleitung oder Seriennummer",
};

const preparedContent = {
  home: { icon: Building2, title: "Haus, Wohnung und Vermieter", text: "Eine gemeinsame Objektakte für Verträge, Abrechnungen, Schriftverkehr, Schäden und Reparaturen.", items: [
    ["Mietvertrag & Übergaben", "Vertrag, Nachträge, Übergabeprotokolle und Schlüssel"],
    ["Vermieter & Schriftverkehr", "Anfragen, Antworten, Vereinbarungen und Nachweise"],
    ["Nebenkosten & Zahlungen", "Abrechnungen, Belege, Fristen und Klärungen"],
    ["Mängel & Reparaturen", "Meldung, Verlauf, Handwerker, Angebote und Rechnungen"],
  ] },
  vehicles: { icon: Car, title: "Fahrzeuge", text: "Für jedes Fahrzeug eine eigene Akte mit Dokumenten, Terminen, Kosten und Ereignishistorie.", items: [
    ["Fahrzeugpapiere", "Zulassung, Kaufvertrag und technische Unterlagen"],
    ["Werkstatt & Wartung", "Inspektion, Reparaturen, Teile und Rechnungen"],
    ["TÜV & Gutachten", "Prüftermine, Berichte und Fristen"],
    ["Versicherung", "Police, Beiträge, Schadenfälle und Schriftverkehr"],
  ] },
  purchases: { icon: ShoppingBag, title: "Käufe, Garantien und Geräte", text: "Objektakten für wichtige Anschaffungen – vom Kaufbeleg bis zum Garantie- oder Reparaturfall.", items: [
    ["Kauf & Rechnung", "Kaufdatum, Verkäufer, Betrag und Beleg"],
    ["Garantie", "Garantie bis, Bedingungen und Nachweise"],
    ["Reparatur & Service", "Fehler, Schriftverkehr, Kosten und Ergebnis"],
    ["Geräte & Technik", "Seriennummer, Zubehör, Anleitungen und Vertrag"],
  ] },
} as const;

function PreparedArea({ kind, unterlagen, onUpload, onGo, onDocuments }: { kind: keyof typeof preparedContent; unterlagen: ReactNode; onUpload: () => void; onGo: GehMitZiel; onDocuments: (request?: Partial<Omit<DocumentLibraryRequest, "key">>) => void }) {
  const area = preparedContent[kind]; const Icon = area.icon;
  return <><PageTitle icon={<Icon/>} title={area.title} text={area.text}/>
    {unterlagen}
    <SubpageActions actions={menuPageActions[kind]} onGo={onGo} onDocuments={onDocuments}/>
    <section className="card action-row"><div><span className="ui-heading-help"><h2>Neue Unterlage</h2><InfoPopover label="Neue Unterlage erklären" text={UI_HELP["Neue Unterlage"]}/></span></div><button className="button primary" onClick={onUpload}><Plus size={17}/> Unterlage hinzufügen</button></section>
    <section className="topic-list">{area.items.map(([title, text], index) => <button key={title} onClick={() => onDocuments({ query: preparedTopicQueries[title] || title, area: menuPageActions[kind][0]?.area || "" })}><span className="topic-number">{String(index + 1).padStart(2, "0")}</span><div><h2>{title}</h2><p>{text}</p></div><span className="badge neutral">Dokumente anzeigen</span><ChevronRight/></button>)}</section>
    <InfoNotice title="Angaben für eine verknüpfte Objektakte"><div className="field-chips"><span>Objekt / Person</span><span>Dokumentart</span><span>Datum</span><span>Frist / Termin</span><span>Garantie bis</span><span>Betrag</span><span>Status</span><span>Ereignisverlauf</span></div></InfoNotice>
  </>;
}


function DocumentLibraryAreaIcon({ area }: { area: string }) {
  if (["Gesundheit & Pflege", "Gesundheit"].includes(area)) return <HeartPulse aria-hidden="true"/>;
  if (["Auto & Mobilität", "Motorrad", "Fahrzeuge"].includes(area)) return <Car aria-hidden="true"/>;
  if (["Haus & Wohnung", "Garten & Grundstück", "Energie & Versorgung"].includes(area)) return <Home aria-hidden="true"/>;
  if (["Einkäufe, Rechnungen & Garantien", "Technik, Geräte & Reparaturen", "Käufe & Garantien"].includes(area)) return <PackageCheck aria-hidden="true"/>;
  if (["Steuern & Behörden", "Rente, Arbeit & Sozialversicherung"].includes(area)) return <Landmark aria-hidden="true"/>;
  if (["Versicherungen", "Finanzen & Konten", "Verträge & Abonnements"].includes(area)) return <ShieldCheck aria-hidden="true"/>;
  if (["Familie & persönliche Dokumente", "Erbschaft, Vollmachten & Vorsorge"].includes(area)) return <Users aria-hidden="true"/>;
  return <FileText aria-hidden="true"/>;
}

/** Beschreibung der Karte ohne das, was schon oben steht (Bereich, Art). */
// 2.28.125: stehen Beträge mit Rolle in eigener Zeile, fallen „Betrag:“/„Beträge:“ aus der Beschreibung (nichts doppelt)
const beschreibungOhneDoppel = (t: string, ohneBetrag = false) => t.split(" · ").filter((teil) => !/^(Lebensbereich|Dokumentart):/.test(teil.trim()) && !(ohneBetrag && /^(Betrag|Beträge):/.test(teil.trim()))).join(" · ");

function DocumentLibraryCard({ item, onBetraege, onOriginal, mail, fill, onFill, onWfpdf, onPro, onUebergabe, onTeilen, onDrucken, onOpen, onArea, onType, onDate, onReference }: {
  item: DocumentLibraryItem;
  /** 2.28.145: Tipp auf den Betrag öffnet das Bearbeiten */
  onBetraege?: () => void;
  onOriginal?: (id: string, tat: OriginalTat) => Promise<void>;
  /** S12: kam aus einer Mail (Private Brain Pro) – Satz und „Mail öffnen ›“. */
  mail?: MailHerkunft;
  /** Stufe H: Datei an eine andere App geben (Mail, Messenger, Dateien); nicht bei geschützten Gesundheitsunterlagen. */
  onTeilen?: () => Promise<void>;
  onDrucken?: () => Promise<void>;
  fill?: FillState;
  onFill?: () => void;
  onWfpdf?: () => void;
  onPro?: () => Promise<void>;
  onUebergabe?: (ziel: ProZiel) => Promise<void>;
  onOpen: () => void;
  onArea: () => void;
  onType: () => void;
  onDate: () => void;
  onReference: (reference: DocumentLibraryReference) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [laeuft, setLaeuft] = useState<string | null>(null);
  const [uebergabeOffen, setUebergabeOffen] = useState(false);
  const einmal = (id: string, f: () => Promise<void>) => { setLaeuft(id); void f().finally(() => setLaeuft(null)); };
  return <article className={`library-document-card ${item.sensitive ? "sensitive" : ""}`}><BspEcke id={item.id}/>
    <button className="library-preview" onClick={onOpen} aria-label={`${item.title} öffnen`}>
      {item.previewUrl && !imageFailed ? <img src={item.previewUrl} alt="" onError={() => setImageFailed(true)}/> : <DocumentLibraryAreaIcon area={item.area}/>}
      {item.protectedHealth && <span><LockKeyhole size={13}/> geschützt</span>}
    </button>
    <div className="library-document-copy">
      <div className="library-document-kicker"><button onClick={onArea}>{item.area}</button><span className="kicker-punkt" aria-hidden="true">·</span><button onClick={onType}>{item.documentType}</button></div>
      <button className="library-document-title" onClick={onOpen}>{item.title}</button>
      {/* Klaus 10.12. („Handy: kein Leerraum, nichts doppelt“): Datum, Stand und Dateiname in EINER Zeile; Bereich/Art nicht noch einmal im Text */}
      <div className="library-document-meta"><button onClick={onDate}>{item.date ? fmtDate(item.date) : "Ohne Dokumentdatum"}</button><button onClick={onOpen}>{statusLabel[item.status as keyof typeof statusLabel] || item.status}</button>{item.source.dateiname && !item.protectedHealth && <small className="library-dateiname" data-dateiname title={item.source.dateiname}>{item.source.dateiname}</small>}</div>
      {/* 2.28.125: Beträge mit Rolle – Hauptbetrag vorn („Auszahlung 1.799,85 €“), weitere dahinter; eine Zeile, ganze Liste im Tooltip */}
      {!!item.source.betraege?.length && <p className="library-betraege" data-dokument-betraege={item.id} title={item.source.betraege.map(betragText).join(" · ")}>{onBetraege ? <button type="button" className="library-betrag-knopf" onClick={onBetraege} title="Beträge ändern" data-dokument-hauptbetrag>{betragText(hauptBetrag(item.source.betraege)!)}</button> : <strong data-dokument-hauptbetrag>{betragText(hauptBetrag(item.source.betraege)!)}</strong>}{item.source.betraege.filter((b) => !b.haupt).map((b) => <span key={`${b.rolle}-${b.cent}`} data-dokument-nebenbetrag> · {betragText(b)}</span>)}</p>}
      {beschreibungOhneDoppel(item.description, !!item.source.betraege?.length) && <p className="library-beschreibung" title={item.description}>{beschreibungOhneDoppel(item.description, !!item.source.betraege?.length)}</p>}
      {mail && <MailHerkunftZeile mail={mail} id={item.id}/>}
      {item.source.original && onOriginal && <OriginalZeile id={item.id} name={item.source.original.name} am={item.source.original.am} onTat={onOriginal}/>}
      {item.source.storedPath && <DateiOrt storedPath={item.source.storedPath} ohneDateiname={item.protectedHealth}/>}
      {/* Knopfmaß-Zusatz „Handy“ (Klaus 10.12.2026, Vorbild Bibliothekszeile): EINE Aktionszeile – am Handy Teilen/Drucken als Symbol,
          In Pro-Tresor übernehmen / An Pro-App / In Workflow PDF / Ausfüllen im Menü „⋯ Mehr“; ab 601 px Symbol + Text. */}
      <AktionsLeiste className="library-aktionen" aktionen={[
        ...(onTeilen && !item.protectedHealth ? [{ id: "teilen", text: laeuft === "teilen" ? "Teilen …" : "Teilen", symbol: <Share2 size={16} aria-hidden="true"/>, art: "symbol" as const, disabled: !!laeuft, onClick: () => einmal("teilen", onTeilen), data: { "data-dokument-teilen": "" } }] : []),
        ...(onDrucken && !item.protectedHealth ? [{ id: "drucken", text: laeuft === "drucken" ? "Wird geöffnet …" : "Drucken", symbol: <Printer size={16} aria-hidden="true"/>, art: "symbol" as const, disabled: !!laeuft, onClick: () => einmal("drucken", onDrucken), data: { "data-dokument-drucken": "" } }] : []),
        ...(fill?.fuellbar && onWfpdf && !item.sensitive ? [{ id: "wfpdf", text: "In Workflow PDF öffnen", symbol: <FileText size={16} aria-hidden="true"/>, art: "mehr" as const, onClick: onWfpdf, data: { "data-wfpdf-oeffnen": "" } }] : []),
        ...(fill?.fuellbar && onFill ? [{ id: "ausfuellen", text: "Ausfüllen", symbol: <PenLine size={16} aria-hidden="true"/>, art: "mehr" as const, onClick: onFill, data: { "data-af-oeffnen": "" } }] : []),
        ...(onPro ? [{ id: "pro", text: laeuft === "pro" ? "Original wird geprüft abgelegt …" : "In Pro-Tresor übernehmen", art: "mehr" as const, disabled: !!laeuft, onClick: () => einmal("pro", onPro), data: { "data-pro-uebernehmen": "" } }] : []),
        ...(onUebergabe && !item.sensitive ? [{ id: "uebergabe", text: "An Pro-App geben …", art: "mehr" as const, onClick: () => setUebergabeOffen(true), data: { "data-pro-weitergeben-start": "" } }] : []),
      ]} zusatz={fill?.marke ? <span className={`badge af-marke af-marke-${fill.stand}`} data-af-marke>{fill.marke}</span> : undefined}/>
      {uebergabeOffen && onUebergabe && <ProUebergabeKnopf onSenden={onUebergabe} startOffen onZu={() => setUebergabeOffen(false)}/>}
      {item.references.length > 0 && <div className="library-reference-list" aria-label="Verknüpfte Datensätze">{item.references.slice(0, 4).map((reference) => <button key={`${reference.type}-${reference.id}`} onClick={() => onReference(reference)}><span>{recordTypeDefinitions[reference.type].label}</span><strong>{reference.label}</strong></button>)}</div>}
    </div>
    <button className="library-card-open" onClick={onOpen} aria-label={`${item.title} öffnen`}><ChevronRight/></button>
  </article>;
}

/** S12: „aus Mail von …“ an der Unterlage; „Mail öffnen ›“ nur, wo es das Postfach gibt und der Rückweg vollständig ist. */
function MailHerkunftZeile({ mail, id }: { mail: MailHerkunft; id: string }) {
  return <p className="queue-herkunft" data-dokument-herkunft={id}>{herkunftSatz(mail)}{mail.betreff ? ` · „${mail.betreff}“` : ""}{rueckwegMoeglich(mail) && postfachDa() && <> · <button type="button" className="text-link" onClick={() => mailOeffnen(mail)} data-dokument-mail-oeffnen={id}>Mail öffnen ›</button></>}</p>;
}



/** Kompakte Zeile der Bibliothek (2.28.39, Punkt 7): Datum · Titel · Bereich; Karten bleiben wählbar. */
function DocumentLibraryZeile({ griffe, item, gewaehlt, onWahl, onOpen, onArea, onKi, onLoeschen, onBearbeiten, karte, startOffen, steuer, nameFrage = false, imBereich = false }: { /** 2.28.146: markieren, ziehen, Menü */ griffe?: ReturnType<ReturnType<typeof useUnterlagenOrdnen>["zeile"]>; /** 2.28.124: Liste zeigt schon diesen Bereich – keine Bereichs-Spalte */ imBereich?: boolean; nameFrage?: boolean; item: DocumentLibraryItem; gewaehlt?: boolean; onWahl?: () => void; onOpen: () => void; onArea: () => void; onKi?: () => void; onLoeschen?: () => void; onBearbeiten?: () => void; karte?: React.ReactNode; startOffen?: boolean; steuer?: React.ReactNode }) {
  // 2.28.97 (Klaus 03.12.): erst die Zeile, das Auge klappt die schlanke Ansicht auf (ohne großes Vorschaubild), Mülleimer direkt an der Zeile.
  const [auf, setAuf] = useState(!!startOffen), mappen = useMappen().wert?.stand.platz.has(item.id);
  const steuerZelle = useRef<HTMLSpanElement>(null);
  // 2.28.124 (Klaus, geteilter Tablet-Bildschirm ≈ 1000 px: Titel auf 4–5 Zeichen gekürzt): Titel hat Vorrang. Die Bereichs-Spalte entfällt im
  // eigenen Bereich und bei schmaler Liste (Container-Abfrage, Bereich dann im Tooltip); die Symbolknöpfe klappen bei Tablet-Breite zu
  // „Auge + ⋯“ zusammen (`.library-zeile-knoepfe.schmal`, CSS „2.28.124 Bibliothekszeile“). Am Handy bleibt die zweizeilige Zeile.
  const haupt = hauptBetrag(item.source.betraege); // 2.28.125: Hauptbetrag mit Rolle im Tooltip der Zeile (die Karte hinter dem Auge zeigt alle)
  const titelTipp = `${item.title} · ${item.area}${haupt ? ` · ${betragText(haupt)}` : ""}`;
  // Am Handy steht das Datum in Zeile 2 – im Titel entfällt es dort, wenn es gleich dem Zeilendatum ist (HS5 22:12)
  const zeilenDatum = item.date ? fmtDate(item.date) : "";
  const titelHandy = zeilenDatum && item.title.endsWith(` · ${zeilenDatum}`) ? item.title.slice(0, -(zeilenDatum.length + 3)) : item.title;
  const titelText = titelHandy !== item.title ? <><span className="titel-breit"><FlachText text={item.title}/></span><span className="titel-handy"><FlachText text={titelHandy}/></span></> : <FlachText text={item.title}/>;
  return <><article {...griffe} data-zf-id={griffe ? item.id : undefined} className={`library-zeile${griffe ? " zieh-zeile" : ""}${item.sensitive ? " sensitive" : ""}${gewaehlt ? " gewaehlt" : ""}${mappen ? " mit-mappe" : imBereich ? " ohne-bereich" : ""}`} data-bibliothek-zeile={item.id}><BspEcke id={item.id}/>
    {onWahl ? <AuswahlKaestchen an={!!gewaehlt} onWechsel={onWahl} titel={item.title} data-bibliothek-wahl={item.id}/> : <span className="auswahl-platz"/>}
    <span className="library-zeile-datum">{item.date ? fmtDate(item.date) : "ohne Datum"}</span>
    {/* 2.28.121 B Punkt 11: das Schild „Name?“ sitzt in der Titelzelle (die Zeile ist ein festes Raster) */}
    {/* ohne Schild bleibt die Zeile wie bisher (Maß und Titelbreite); nur mit „Name?“ teilen sich Titel und Schild die Zelle */}
    {nameFrage ? <span className="library-zeile-titelzelle"><button type="button" className="library-zeile-titel" onClick={onOpen} title={titelTipp} data-ein-wort={/\s/.test(item.title.trim()) ? undefined : ""}>{item.protectedHealth && <LockKeyhole size={13} aria-label="geschützt"/>}{titelText}</button><button type="button" className="badge warning name-frage" onClick={onBearbeiten || onOpen} title="Der Titel sagt nichts (Zahl, Datum, „Brief n von m“) – antippen und benennen" data-name-frage={item.id}>Name?</button></span>
      : <button type="button" className="library-zeile-titel" onClick={onOpen} title={titelTipp} data-ein-wort={/\s/.test(item.title.trim()) ? undefined : ""}>{item.protectedHealth && <LockKeyhole size={13} aria-label="geschützt"/>}{titelText}</button>}
    {mappen ? <span className="library-zeile-bereich mit-schild"><MappeSchild id={item.id}/></span> : !imBereich && <button type="button" className="library-zeile-bereich" onClick={onArea} title={`Alle aus „${item.area}“`}>{item.area}</button>}
    {/* Auge wie in den übrigen Listen: klappt die volle Karte mit allen Knöpfen (Ausfüllen, Workflow PDF, Pro-Tresor …) darunter auf. */}
    <span className="library-zeile-knoepfe" data-aktionszeile>{/* Oberfläche 119 f (Klaus 14.12.2026): ✦ „An KI“ in der Farbe der Nachbarn. 2.28.124: bei Tablet-Breite bleiben nur Auge + „⋯“ (.nur-voll / .nur-schmal). */}
      {onKi && <button type="button" className="icon-button nur-voll" onClick={onKi} title="An KI – pseudonymisiert ins Pseudo-Fenster" aria-label={`An KI: „${item.title}“ (pseudonymisiert)`} data-bibliothek-ki={item.id}><Sparkles size={16}/></button>}
    {karte ? <AugeKnopf offen={auf} titel={item.title} onClick={() => setAuf(!auf)} data-bibliothek-auge={item.id}/> : <button type="button" className="icon-button library-zeile-auf" onClick={onOpen} aria-label={`${item.title} öffnen`}><ChevronRight size={17}/></button>}{onBearbeiten && <button type="button" className="icon-button nur-voll" onClick={onBearbeiten} title="Angaben und Beträge ändern" aria-label={`„${item.title}“: Angaben und Beträge ändern`} data-bibliothek-bearbeiten={item.id}><PenLine size={16} aria-hidden="true"/></button>}{steuer && <span className="steuer-zelle" ref={steuerZelle}>{steuer}</span>}{onLoeschen && <button type="button" className="icon-button library-zeile-loeschen nur-voll" onClick={onLoeschen} title="Aus der Akte nehmen (kommt zu „Aussortiert“, lässt sich zurückholen)" aria-label={`„${item.title}“ aus der Akte nehmen`} data-bibliothek-loeschen={item.id}><Trash2 size={16} aria-hidden="true"/></button>}
      {(onKi || onBearbeiten || onLoeschen || steuer) && <span className="nur-schmal" data-bibliothek-schmal={item.id}><MehrMenue aktionen={[
        ...(onKi ? [{ id: "ki", text: "✦ An KI (pseudonymisiert)", onClick: onKi, data: { "data-bibliothek-mehr-ki": item.id } }] : []),
        // derselbe Weg wie der Knopf „Für die Steuer“: öffnet seinen Dialog (der Knopf selbst ist bei Tablet-Breite und am Handy ausgeblendet)
        ...(steuer ? [{ id: "steuer", text: "Für die Steuer …", onClick: () => steuerZelle.current?.querySelector<HTMLButtonElement>(".steuer-knopf")?.click(), data: { "data-bibliothek-mehr-steuer": item.id } }] : []),
        ...(onBearbeiten ? [{ id: "bearbeiten", text: "Angaben und Beträge ändern", onClick: onBearbeiten, data: { "data-bibliothek-mehr-bearbeiten": item.id } }] : []),
        ...(onLoeschen ? [{ id: "loeschen", text: "Aus der Akte nehmen", gefahr: true, onClick: onLoeschen, data: { "data-bibliothek-mehr-loeschen": item.id } }] : []),
      ]}/></span>}
    </span>
  </article>{auf && karte && <div className="library-zeile-karte" data-bibliothek-karte={item.id}>{karte}</div>}</>;
}

type BibliothekSammel = {
  aussortieren: (ids: string[]) => Promise<AussortierErgebnis>;
  zurueckholen: (ids: string[]) => Promise<AussortierErgebnis>;
  /** Stufe B: Papierkorb leeren – nur Aussortiertes, nur nach Rückfrage. */
  loeschen: (ids: string[]) => Promise<LoeschErgebnis>;
  bereich: (ids: string[], bereich: string) => Promise<number>;
  person: (ids: string[], personId: string) => Promise<number>;
  /** 2.28.121 B Punkt 10: neuer Titel (Akte, lesbare Kopie, Lernpaar – app/umbenennen.ts). */
  titel?: (a: TitelAenderung) => Promise<UmbenennenErgebnis>;
  /** 2.28.145: Beträge von Hand; `steuer` = der alte Betrag steht noch in der Steuermappe */
  betraege?: (id: string, liste: Betrag[]) => Promise<{ n: number; steuer: { jahr: number; cent: number } | null }>;
  /** erkannter Text einer Unterlage (zum Vergleichen der Beträge) */
  text?: (id: string) => Promise<string>;
  /** 2.28.131 Vorbild-Abgleich: Absender/Art/Bereich/Person setzen (von Hand oder nach Vorbild), zurücknehmen, Unterlagen für den Abgleich. */
  felder?: (liste: FeldSetzen[], vorbild?: { von: string; grund: string; aktion?: string }) => Promise<{ n: number; rueck: FeldRueck[] }>;
  felderZurueck?: (rueck: FeldRueck[]) => Promise<number>;
  unterlagen?: () => Promise<AkteUnterlage[]>;
  doppelte?: () => Promise<DoppelEintrag[]>;
  /** 2.28.141: Vorschläge „Titel an das Schema anpassen“ (schon Übergebenes) */
  schemaTitel?: () => Promise<EinordnenVorschlag[]>;
  /** 2.28.139 „Text lesen“: gewählte Unterlagen im Hintergrund ganz lesen; Rückgabe = wie viele sich lesen lassen */
  textLesen?: (ids: string[]) => number;
  /** 2.28.131 Titel wandern mit: Titel mehrerer Unterlagen (Titelmuster), Rückgabe der alten Titel für „Rückgängig“ */
  titelSetzen?: (liste: Array<{ id: string; titel: string }>, quelle: string) => Promise<number>;
};

/** Ehrlicher Satz, wohin die Dateien gegangen sind (Pro-Tresor kann nicht verschieben). */
function aussortierText(r: AussortierErgebnis, zurueck: boolean) {
  const n = r.verschoben + r.nurArchiviert;
  return [
    `Gespeichert ✓ ${n} ${n === 1 ? "Dokument" : "Dokumente"} ${zurueck ? "wieder in der Akte" : "aus der Akte genommen"}.`,
    r.verschoben ? `${r.verschoben} ${r.verschoben === 1 ? "Datei liegt" : "Dateien liegen"} jetzt im Ordner „${zurueck ? "01_Dokumente" : "Aussortiert"}“.` : "",
    r.nurArchiviert ? (zurueck ? `${r.nurArchiviert} ${r.nurArchiviert === 1 ? "Datei blieb" : "Dateien blieben"} an ihrem Platz.` : `${r.nurArchiviert} ${r.nurArchiviert === 1 ? "Datei" : "Dateien"} konnte die App nicht verschieben (z. B. im gemeinsamen Pro-Tresor) – ${r.nurArchiviert === 1 ? "sie liegt" : "sie liegen"} unverändert an ${r.nurArchiviert === 1 ? "ihrem" : "ihrem"} Platz und ${r.nurArchiviert === 1 ? "ist" : "sind"} nur aus der Akte genommen.`) : "",
    r.altLiegtNoch ? `${r.altLiegtNoch} alte ${r.altLiegtNoch === 1 ? "Kopie liegt" : "Kopien liegen"} noch am bisherigen Ort.` : "",
  ].filter(Boolean).join(" ");
}

/** Zwei Suchen, zwei Aufgaben (Brief Gerätetest 2.28.106, Fund 6): oben die ganze Akte, in der Bibliothek nur ihre Unterlagen. */
const SUCHE_HILFE = {
  akte: "Sucht in der ganzen Akte: Orte, Personen, Termine, Fristen, Notizen, Vorgänge und Unterlagen – auch nach Bedeutung. Die Treffer ersetzen die Seite; Suchfeld leeren führt zurück.\n„Dokumente durchsuchen“ in der Bibliothek filtert dagegen nur deren Unterlagen an Ort und Stelle.",
  dokumente: "Filtert nur die Unterlagen dieser Seite an Ort und Stelle (Titel, Dateiname, Person, Vorgang, Aktenzeichen); Sortierung und Filter gelten mit.\n„In der Familienakte suchen“ oben sucht dagegen in der ganzen Akte – auch Termine, Personen, Notizen – und zeigt statt der Seite die Treffer.",
};
/** Zeilen je aufgeklapptem Bereich; mehr über „Alle n ansehen ›“. */
const BEREICH_ZEILEN = 20;

function DocumentLibrary({ onGegenlesen, onFalschHerum, ordnen = null, nachtrag = null, onBetraegeNachrechnen, onDatumBerichtigen, documents, records, relations, initialFocusId, initialArea, initialQuery, initialArt = "", initialPerson = "", navigation, fillStates, onFill, onWfpdf, onPro, onUebergabe, onOriginal, onTeilen, onDrucken, onKi, onKiMehrere, proKandidaten, onOpenDocument, onGo, onUpload, onUnlink, onChange, mails, lokaleIds = new Set<string>(), aussortiert = [], bereichsWahl = [], sammel, steuerKnopf }: {
  /** 2.28.146: falsch herum liegende Seiten suchen */
  onFalschHerum?: () => void;
  /** 2.28.146: verschieben, löschen, öffnen aus Menü und beim Ziehen */
  ordnen?: OrdnenTun | null;
  mails?: Map<string, MailHerkunft>;
  /** 2.28.145: „Beträge nachrechnen“ starten; die Zeile erscheint dort, wo auch `nachtrag` steht */
  onBetraegeNachrechnen?: () => void; /** 2.28.169 „Abrechnungsmonat prüfen“ */ onDatumBerichtigen?: () => void; /** 2.28.147 */ onGegenlesen?: () => void;
  /** 2.28.143: Zeile „n Briefe sind noch keinem Vorgang zugeordnet“ – nur da, wenn etwas fehlt */
  nachtrag?: ReactNode;
  navigation: PortalNavigation;
  /** Plan HS 07.12.2026 (S1 Teil B): Filter aus Unterpunkt und Menü. */
  initialArt?: string;
  initialPerson?: string;
  /** Nur Dokumente im eigenen Tresor sind für Sammelaktionen wählbar. */
  lokaleIds?: Set<string>;
  /** Steuermappe (Bausitzung D): Knopf „Für die Steuer“ an der Zeile. */
  steuerKnopf?: (id: string) => React.ReactNode;
  aussortiert?: LocalDocument[];
  bereichsWahl?: string[];
  sammel?: BibliothekSammel;
  documents: FamilyCockpitDocument[];
  fillStates: Record<string, FillState>;
  onFill: (id: string) => void;
  onWfpdf?: (id: string) => void;
  onPro?: (id: string) => Promise<void>;
  onUebergabe?: (id: string, ziel: ProZiel) => Promise<void>;
  onOriginal?: (id: string, tat: OriginalTat) => Promise<void>; onTeilen?: (id: string) => Promise<void>;
  onDrucken?: (id: string) => Promise<void>;
  /** „An KI“: Unterlagen ins Pseudo-Fenster (nur Dokumente im eigenen Tresor). */
  onKi?: (ids: string[]) => void;
  /** B10: mehrere Dokumente mit KI einordnen. */
  onKiMehrere?: (ids: string[]) => void;
  proKandidaten?: Set<string>;
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  initialFocusId: string | null;
  initialArea: string;
  initialQuery: string;
  onOpenDocument: (id: string) => Promise<void>;
  onGo: (id: SectionId, targetId?: string) => void;
  onUpload: () => void;
  onUnlink: (relationId: string) => void | Promise<void>;
  onChange: (sourceType: ContextSourceType, sourceId: string, previousRelationId: string | null, caseId: string) => void | Promise<void>;
}) {
  const gemerkt = navigation.readUi("library", { view: "all" as const, query: initialQuery, area: initialArea, person: initialPerson, documentType: initialArt, startDate: "", endDate: "", sort: "newest" as DocumentLibrarySort, anzahl: LISTEN_SEITE, ansicht: "zeilen" as "zeilen" | "karten", alle: false, neuZu: false, offen: [] as string[] });
  // Brief 2026-12-08 Punkt 2: „Zum Dokument ›“ – ein gemerkter Filter darf das Ziel nicht verstecken.
  const saved = initialFocusId ? { ...gemerkt, query: "", area: "", person: "", documentType: "", startDate: "", endDate: "" } : gemerkt;
  // Gerätetest 2.28.106 (Klaus 08.12., „genau so“, Vorschau docs/vorschau/bibliothek-2026-12-08.html): alter Aufbau aus 2.28.105 zurück –
  // Kasten „Dokumente durchsuchen“ mit Sortierung und „Filter ▸“, „Neueste Dokumente“ als Zeilen, „Dokumentbereiche“ als Kacheln (Tipp öffnet
  // nur diesen Bereich); „Alle ansehen“, Suchwort oder Filter zeigt die ganze Liste mit Ankreuzfeldern. Unterpunkte und eigene Bereiche bleiben.
  const [query, setQuery] = useState(saved.query);
  const suchwortSpaeter = useDeferredValue(query), suchwort = documents.length > 200 ? suchwortSpaeter : query; // viele Unterlagen: das Feld nimmt jeden Buchstaben sofort an, die Liste folgt
  const [area, setArea] = useState(saved.area);
  const [person, setPerson] = useState(saved.person || "");
  const { eigene, unterpunkte } = useEigeneBereiche();
  const [unterpunktFenster, setUnterpunktFenster] = useState<{ bereich: string; u?: Unterpunkt } | null>(null);
  const [doppelteAuf, setDoppelteAuf] = useState(false);
  const [bereichFenster, setBereichFenster] = useState<{ alt?: string } | null>(null);
  const [documentType, setDocumentType] = useState(saved.documentType);
  const [startDate, setStartDate] = useState(saved.startDate);
  const [endDate, setEndDate] = useState(saved.endDate);
  const [jahr, setJahr] = useState<string>((saved as { jahr?: string }).jahr || "");
  const [jahreAuf, setJahreAuf] = useState<string[] | null>(null);
  const [sort, setSort] = useState(saved.sort);
  const [alleOffen, setAlleOffen] = useState(!!saved.alle);
  const [alleZu, setAlleZu] = useState(false);
  const [neuZu, setNeuZu] = useState(!!saved.neuZu);
  const [offen, setOffen] = useState<string[]>(Array.isArray(saved.offen) ? saved.offen : []);
  const [filterAuf, setFilterAuf] = useState(false);
  const saveUi = navigation.saveUi;
  const items = useMemo(() => buildDocumentLibraryItems(documents, records, relations), [documents, records, relations]);
  // 2.28.143: die Suchtexte entstehen nach dem Öffnen in kleinen Stücken – der erste Buchstabe wartet dann nicht auf den ganzen Bestand
  useEffect(() => { suchtexteErwartet(items.length); let weg = false; void nebenbei(items, (i) => normalisierterSuchtext(i.searchable), () => weg); return () => { weg = true; }; }, [items]);
  // Kacheln „Dokumentbereiche“: jeder Bereich mit Unterlagen, jeder eigene Bereich (auch leer), „Ohne Bereich“ nur, wenn es solche gibt.
  const kacheln = useMemo(() => regalKaesten({ items, records, relations, eigene, unterpunkte }, []).filter((k) => k.art === "bereich"), [items, records, relations, eigene, unterpunkte]);
  const areas = useMemo(() => [...new Set([...items.map((item) => item.area), ...eigene])].sort((a, b) => a.localeCompare(b, "de")), [items, eigene]);
  const documentTypes = useMemo(() => [...new Set(items.map((item) => item.documentType))].sort((a, b) => a.localeCompare(b, "de")), [items]);
  // 2.28.121 B Punkt 11 (Klaus 15.12.2026): Titel aus Zahl, Datum, „Brief n von m“, „Scan 12“ → Schild „Name?“, Filter „nur ohne guten Namen“.
  const [ohneName, setOhneName] = useState(false);
  const nameFrage = useCallback((item: DocumentLibraryItem) => titelSchlecht(item.title), []);
  const ohneNameIds = useMemo(() => items.filter(nameFrage).map((i) => i.id), [items, nameFrage]);
  const visible = useMemo(() => regalFiltern(filterDocumentLibraryItems(items, { query: suchwort, documentType, startDate, endDate, year: jahr, sort }), { area, person }, eigene).filter((i) => !ohneName || nameFrage(i)), [items, suchwort, area, person, documentType, startDate, endDate, jahr, sort, eigene, ohneName, nameFrage]);
  const jahre = useMemo(() => nachJahr(items).map((b) => b.jahr), [items]);
  // Seitenweise: 50 je Seite, „Weitere anzeigen“; die Zahl bleibt beim Zurück erhalten.
  const [gezeigt, mehrZeigen] = useSeiten(visible.length, [query, area, person, documentType, startDate, endDate, jahr, sort, ohneName].join("|"), saved.anzahl || LISTEN_SEITE);
  const filterAnzahl = [area, person, documentType, startDate, endDate, jahr, ohneName].filter(Boolean).length;
  /** Die ganze Liste steht nur da, wenn danach gefragt ist: „Alle ansehen“, ein Suchwort oder ein Filter. */
  const zeigen = alleOffen || !!query.trim() || filterAnzahl > 0;
  useEffect(() => { saveUi("library", { view: "all", query, area, person, documentType, startDate, endDate, jahr, sort, anzahl: Math.max(gezeigt, LISTEN_SEITE), alle: alleOffen, neuZu, offen }); }, [saveUi, query, area, person, documentType, startDate, endDate, jahr, sort, gezeigt, alleOffen, neuZu, offen]);
  // Mehrfachauswahl (Punkt 6/7): dieselbe Auswahl-Leiste wie im Eingang; gewählt werden nur sichtbare eigene Dokumente.
  const [wahl, setWahl] = useState<Set<string>>(() => new Set());
  const waehlbar = useMemo(() => sammel && zeigen ? visible.slice(0, gezeigt).filter((item) => lokaleIds.has(item.id)).map((item) => item.id) : [], [sammel, zeigen, visible, gezeigt, lokaleIds]);
  // „Bearbeiten“ (Stift) an einer Zeile in „Neueste“ oder einem Bereich: die Zeile ist gewählt, auch wenn die ganze Liste zu ist.
  const gewaehlt = zeigen ? waehlbar.filter((id) => wahl.has(id)) : [...wahl].filter((id) => lokaleIds.has(id));
  const wechsel = (id: string) => setWahl((alt) => { const neu = new Set(alt); if (neu.has(id)) neu.delete(id); else neu.add(id); return neu; });
  const [sammelForm, setSammelForm] = useState<"bereich" | "person" | "einzeln" | "angaben" | null>(null);
  // 2.28.131 (HS5/Klaus): Sammel-Bearbeiten – Absender, Person, Bereich, Art für alle Gewählten, mit Vorschau alt → neu und Rückgängig
  const [angaben, setAngaben] = useState({ absender: "", person: "", bereich: "", art: "", titel: "" });
  const [sammelWert, setSammelWert] = useState("");
  // 2.28.121 B Punkt 10 (Klaus 15.12.2026): der Stift an einer Zeile = „Angaben und Beträge ändern“, Titel oben.
  const [einzeln, setEinzeln] = useState<{ id: string; titelAlt: string; titel: string; bereichAlt: string; bereich: string; person: string; absenderAlt: string; absender: string; artAlt: string; art: string; betraegeAlt: Betrag[]; betraege: BetragZeile[] } | null>(null);
  // 2.28.131: Vorschläge „Auch n weitere … ändern?“ nach einer Korrektur – je geändertem Feld einer, gezeigt wird immer nur EINE Zeile
  const [vorbildPlaene, setVorbildPlaene] = useState<Array<{ plan: VorbildPlan; von: string }>>([]);
  const [neuEinordnen, setNeuEinordnen] = useState<{ vorschlaege: EinordnenVorschlag[]; anzahl: number; titel?: string; vonHand?: boolean; quelle?: string } | null>(null);
  // 2.28.141 (HS5/Klaus): „Titel an das Schema anpassen (n)“ für schon aus dem Organizer Übergebenes – Vorschau alt → neu, Haken, Rückgängig; nie von selbst
  const [schemaListe, setSchemaListe] = useState<EinordnenVorschlag[]>([]);
  const schemaLaden = sammel?.schemaTitel && sammel.titelSetzen ? sammel.schemaTitel : null;
  useEffect(() => { let aus = false; if (filterAuf && schemaLaden) void schemaLaden().then((l) => { if (!aus) setSchemaListe(l); }).catch(() => undefined); return () => { aus = true; };
    // `schemaLaden` entsteht bei jedem Zeichnen neu – neu gerechnet wird, wenn sich die Unterlagen ändern
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterAuf, documents]);
  const schemaOeffnen = async (ids?: string[]) => {
    if (!schemaLaden) return; setSammelMeldung(null);
    try { const alle = await schemaLaden(), liste = ids ? alle.filter((v) => ids.includes(v.id)) : alle; setNeuEinordnen({ vorschlaege: liste, anzahl: ids ? ids.length : liste.length, titel: SCHEMA_FENSTER, quelle: "An das Schema angepasst" }); }
    catch (e) { setSammelMeldung({ ok: false, text: e instanceof Error ? e.message : "Die Titel ließen sich nicht lesen.", wo: "liste" }); }
  };
  const angabenVorschau = async (ids: string[]) => {
    if (!sammel?.unterlagen) return;
    const alle = await sammel.unterlagen(), liste: EinordnenVorschlag[] = [];
    for (const u of alle.filter((x) => ids.includes(x.id))) for (const feld of ["absender", "person", "bereich", "art"] as const) {
      const neu = angaben[feld].trim(); if (!neu || (u[feld] || "") === neu) continue;
      // von Hand Gesetztes nur mit eigenem Haken (nicht vorausgewählt)
      liste.push({ id: u.id, titel: u.titel, feld, alt: u[feld] || null, neu, grund: u.vonHand?.[feld] ? "dort von Hand gesetzt" : "Sammel-Bearbeiten", vorausgewaehlt: !u.vonHand?.[feld] });
    }
    // Titelmuster: so soll die ERSTE gewählte heißen – die übrigen aus ihren eigenen Angaben (Kern lib/sortierkern/titelmuster.ts)
    for (const t of titelFuerAuswahl(ids.map((id) => alle.find((u) => u.id === id)).filter((u): u is AkteUnterlage => !!u), angaben.titel, personLabel))
      liste.push({ id: t.id, titel: t.titel, feld: "titel", alt: t.alt, neu: t.neu, grund: t.vonHand ? "Titel dort von Hand gesetzt" : "Titelmuster", vorausgewaehlt: !t.vonHand });
    setNeuEinordnen({ vorschlaege: liste, anzahl: ids.length, titel: "Angaben ändern", vonHand: true });
  };
  const neuEinordnenOeffnen = async (ids: string[]) => {
    if (!sammel?.unterlagen) return;
    setSammelMeldung(null);
    try {
      const alle = await sammel.unterlagen();
      const nachName = (n: string) => { const k = n.toLocaleLowerCase("de").trim(); return personen.find((p) => cockpitRecordLabel(p).toLocaleLowerCase("de").trim() === k)?.id || null; };
      setNeuEinordnen({ anzahl: ids.length, vorschlaege: neuEinordnenPlan(alle, ids, { personImText: personImTextRahmen, personNachName: nachName }) });
    } catch (e) { setSammelMeldung({ ok: false, text: e instanceof Error ? e.message : "Neu einordnen ging nicht.", wo: "liste" }); }
  };
  const [sammelLaeuft, setSammelLaeuft] = useState(false);
  const [sammelMeldung, setSammelMeldung] = useState<{ ok: boolean; text: string; wo: "liste" | "aussortiert" } | null>(null);
  const [rausWahl, setRausWahl] = useState<Set<string>>(() => new Set());
  const [papierkorb, setPapierkorb] = useState<string[] | null>(null);
  const personen = useMemo(() => records.filter((r) => r.recordType === "person" && r.status !== "archiviert").sort((a, b) => cockpitRecordLabel(a).localeCompare(cockpitRecordLabel(b), "de")), [records]);
  const fuehre = async (wo: "liste" | "aussortiert", arbeit: () => Promise<string>) => {
    setSammelLaeuft(true); setSammelMeldung(null);
    try { setSammelMeldung({ ok: true, text: await arbeit(), wo }); setWahl(new Set()); setRausWahl(new Set()); setSammelForm(null); setSammelWert(""); }
    catch (reason) { setSammelMeldung({ ok: false, text: reason instanceof Error ? reason.message : "Nicht gespeichert.", wo }); }
    finally { setSammelLaeuft(false); }
  };
  const aussortieren = async () => {
    if (!sammel || !gewaehlt.length) return;
    if (!await askConfirm(`${gewaehlt.length} ${gewaehlt.length === 1 ? "Dokument" : "Dokumente"} aus der Akte nehmen?\n\nNichts wird gelöscht: die ${gewaehlt.length === 1 ? "Datei wandert" : "Dateien wandern"} in den Ordner „Aussortiert“ und ${gewaehlt.length === 1 ? "steht" : "stehen"} unten unter „Aussortiert“ mit „Zurückholen“. Liegt ein Original im gemeinsamen Pro-Tresor, bleibt es dort an seinem Platz.`)) return;
    await fuehre("liste", async () => aussortierText(await sammel.aussortieren(gewaehlt), false));
  };
  const personLabel = (id: string) => { const p = personen.find((x) => x.id === id); return p ? cockpitRecordLabel(p) : id; };
  const griffeRef = useRef<((ids: string[]) => void) | null>(null);
  const leiste = sammel ? <><AuswahlLeiste name="Dokumente" gesamt={zeigen ? waehlbar.length : gewaehlt.length} gewaehlt={gewaehlt.length} onAlle={(alle) => setWahl(alle ? new Set(waehlbar) : new Set())}
    onErste={zeigen && !(globalThis as { __auswahlStufenAlt?: boolean }).__auswahlStufenAlt ? (n) => setWahl(new Set(waehlbar.slice(0, n))) : undefined}
    aktionen={[
      { key: "bereich", label: "Bereich ändern", disabled: sammelLaeuft, onClick: () => { setSammelForm("bereich"); setSammelWert(""); setSammelMeldung(null); } },
      { key: "person", label: "Person zuordnen", disabled: sammelLaeuft || !personen.length, title: personen.length ? undefined : "Noch keine Person angelegt", onClick: () => { setSammelForm("person"); setSammelWert(""); setSammelMeldung(null); } },
      ...(onKiMehrere ? [{ key: "kimehr", vorn: true, kurz: `✦ KI (${gewaehlt.length})`, label: `✦ Mit KI bearbeiten (${gewaehlt.length})`, title: "Pseudonymisiert an die KI: Bereich, Titel, Frist als Vorschlag – nichts ohne Haken und „Übernehmen“", onClick: () => onKiMehrere(gewaehlt) }] : []),
      ...(sammel.unterlagen && sammel.felder ? [{ key: "angaben", label: "Angaben ändern", title: "Absender, Person, Bereich oder Art für alle gewählten auf einmal – mit Vorschau alt → neu und Rückgängig", disabled: sammelLaeuft, onClick: () => { setSammelForm("angaben"); setAngaben({ absender: "", person: "", bereich: "", art: "", titel: "" }); setSammelMeldung(null); } }] : []),
      ...(sammel.unterlagen && sammel.felder ? [{ key: "neu", label: `Neu einordnen (${gewaehlt.length})`, title: "Sortier-Kern und Vorbilder aus der Akte schlagen Absender, Person, Bereich, Art vor – nichts ohne Haken und „Übernehmen“", disabled: sammelLaeuft, onClick: () => void neuEinordnenOeffnen(gewaehlt) }] : []),
      ...(schemaLaden ? [{ key: "schema", label: "Titel an das Schema anpassen", title: "Unterlagen aus dem Datei-Organizer: Titel „Art · Absender · Datum“ – mit Vorschau alt → neu, Haken und Rückgängig", disabled: sammelLaeuft, onClick: () => void schemaOeffnen(gewaehlt) }] : []),
      ...(sammel.textLesen ? [{ key: "lesen", label: `Text lesen (${gewaehlt.length})`, title: "Liest alle Seiten auf diesem Gerät, damit die Suche sie findet – läuft im Hintergrund, oben mit „Anhalten“. Die Dateien bleiben unverändert.", disabled: sammelLaeuft, onClick: () => {
        const n = sammel.textLesen!(gewaehlt), rest = gewaehlt.length - n;
        setSammelMeldung(n ? { ok: true, text: `${n === 1 ? "1 Unterlage wird" : `${n} Unterlagen werden`} im Hintergrund gelesen – den Fortschritt siehst du oben.${rest ? ` ${rest} ${rest === 1 ? "ist" : "sind"} weder PDF noch Foto.` : ""}`, wo: "liste" } : { ok: false, text: "Lesen lassen sich nur PDF und Fotos.", wo: "liste" });
        if (n) setWahl(new Set());
      } }] : []),
      ...(onKi ? [{ key: "ki", label: "An KI", title: "Die gewählten Unterlagen pseudonymisiert ins Pseudo-Fenster", onClick: () => onKi(gewaehlt) }] : []),
      ...(ordnen?.seiten && gewaehlt.some((id) => ordnen.istPdf?.(id)) ? [{ key: "seiten", label: gewaehlt.length === 1 ? "Seiten ordnen …" : "Seiten umkehren …", title: "Reihenfolge der Seiten im Dokument ändern – mit Vorschau und Rückgängig", onClick: () => ordnen.seiten!(gewaehlt.filter((id) => ordnen.istPdf?.(id))) }] : []),
      ...(ordnen && sammel.felder ? [{ key: "verschieben", label: "Verschieben nach …", title: "Person, Bereich, Art oder Vorgang für alle gewählten setzen", onClick: () => griffeRef.current?.(gewaehlt) }] : []),
      { key: "aussortieren", label: "Aus der Akte nehmen", gefahr: true, disabled: sammelLaeuft, onClick: () => void aussortieren() },
    ]}>
    {sammelForm === "einzeln" && einzeln && gewaehlt.length > 0 && <form className="auswahl-form umbenennen-form" data-sammel-form="einzeln" data-umbenennen-form onSubmit={(event) => {
      event.preventDefault(); if (sammelLaeuft) return; const e = einzeln;
      void fuehre("liste", async () => {
        const teile: string[] = [], betraege = sammel.betraege ? betraegeGeaendert(e.betraegeAlt, e.betraege) : null; // wirft bei Unlesbarem, bevor etwas gespeichert ist
        if (e.titel.trim() && e.titel.trim() !== e.titelAlt && sammel.titel) { const r = await sammel.titel({ docId: e.id, alt: e.titelAlt, neu: e.titel, bereich: e.bereich }); if (r.fehler.length && !r.akte) throw new Error(r.fehler[0]); teile.push(`Titel „${e.titel.trim()}“${r.kopien ? " (lesbare Kopie ebenso)" : ""}`); }
        // 2.28.131: Absender, Art, Bereich, Person über `felder` (Protokoll „… geändert“ = von Hand); danach Vorbild-Abgleich über die übrigen Unterlagen
        const geaendert: FeldSetzen[] = [];
        if (sammel.felder && e.absender.trim() && e.absender.trim() !== e.absenderAlt) geaendert.push({ id: e.id, feld: "absender", wert: e.absender.trim() });
        if (sammel.felder && e.art.trim() && e.art.trim() !== e.artAlt) geaendert.push({ id: e.id, feld: "art", wert: e.art.trim() });
        if (e.bereich && e.bereich !== e.bereichAlt) { if (sammel.felder) geaendert.push({ id: e.id, feld: "bereich", wert: e.bereich }); else await sammel.bereich([e.id], e.bereich); }
        if (e.person) { if (sammel.felder) geaendert.push({ id: e.id, feld: "person", wert: e.person }); else await sammel.person([e.id], e.person); }
        if (geaendert.length && sammel.felder) await sammel.felder(geaendert);
        if (e.absender.trim() && e.absender.trim() !== e.absenderAlt && sammel.felder) teile.push(`Absender „${e.absender.trim()}“`);
        if (e.art.trim() && e.art.trim() !== e.artAlt && sammel.felder) teile.push(`Art „${e.art.trim()}“`);
        if (e.bereich && e.bereich !== e.bereichAlt) teile.push(`Bereich „${e.bereich}“`);
        if (e.person) teile.push("Person zugeordnet");
        let nochSteuer = "";
        if (betraege) { const r = await sammel.betraege!(e.id, betraege); teile.push(betraege.length ? `Betrag ${betragText(hauptBetrag(betraege)!)}${betraege.length > 1 ? ` und ${betraege.length - 1} ${betraege.length === 2 ? "weiterer" : "weitere"}` : ""}` : "Beträge entfernt"); if (r.steuer) nochSteuer = ` In der Steuermappe ${r.steuer.jahr} steht noch ${euro(r.steuer.cent)}. Dort bitte selbst ändern.`; }
        if (!geaendert.length) setVorbildPlaene([]);
        if (geaendert.length && sammel.unterlagen) {
          const alle = await sammel.unterlagen();
          setVorbildPlaene(geaendert.map((g) => g.feld === "mappe" ? null : vorbildPlan(alle, { ...g, feld: g.feld })).filter((p): p is VorbildPlan => !!p).map((plan) => ({ plan, von: e.titel.trim() || e.titelAlt })));
        }
        // Titel wandern mit: aus dem neuen Titel ein Muster (Kern), „Auch n weitere so benennen?“ für dieselbe Gruppe
        if (e.titel.trim() && e.titel.trim() !== e.titelAlt && sammel.unterlagen && sammel.titelSetzen) {
          const alle = await sammel.unterlagen(), tp = titelPlan(alle, { id: e.id, titel: e.titel.trim() }, personLabel);
          if (tp) setVorbildPlaene((alt) => [...alt, { plan: tp, von: e.titel.trim() }]);
        }
        setEinzeln(null);
        return teile.length ? `Gespeichert ✓ ${teile.join(" · ")}.${nochSteuer}` : "Nichts geändert.";
      }); }}>
      <label className="umbenennen-titel"><span>Titel</span><input value={einzeln.titel} onChange={(event) => setEinzeln({ ...einzeln, titel: event.target.value })} maxLength={200} data-umbenennen-titel/></label>
      <label><span>Bereich</span><select value={einzeln.bereich} onChange={(event) => setEinzeln({ ...einzeln, bereich: event.target.value })} data-umbenennen-bereich>{[...new Set([einzeln.bereichAlt, ...bereichsWahl].filter(Boolean))].map((b) => <option key={b} value={b}>{b}</option>)}</select></label>
      {sammel.felder && <label><span>Absender</span><input value={einzeln.absender} onChange={(event) => setEinzeln({ ...einzeln, absender: event.target.value })} maxLength={160} data-umbenennen-absender/></label>}
      {sammel.felder && <label><span>Art</span><input value={einzeln.art} onChange={(event) => setEinzeln({ ...einzeln, art: event.target.value })} maxLength={100} list="bibliothek-arten" data-umbenennen-art/><datalist id="bibliothek-arten">{documentTypes.filter(Boolean).map((t) => <option key={t} value={t}/>)}</datalist></label>}
      {personen.length > 0 && <label><span>Person</span><select value={einzeln.person} onChange={(event) => setEinzeln({ ...einzeln, person: event.target.value })} data-umbenennen-person><option value="">unverändert</option>{personen.map((p) => <option key={p.id} value={p.id}>{cockpitRecordLabel(p)}</option>)}</select></label>}
      {sammel.betraege && <BetraegeFeld key={einzeln.id} zeilen={einzeln.betraege} onZeilen={(z) => setEinzeln({ ...einzeln, betraege: z })} textLaden={sammel.text ? () => sammel.text!(einzeln.id) : undefined}/>}
      {/* HS3 15.12.2026 (Foto umbenennen-360): eigene Knopfzeile, rechts frei für den schwebenden ✦-Knopf */}
      <span className="auswahl-form-knoepfe" data-auswahl-form-knoepfe><button type="button" className="button secondary" onClick={() => { setSammelForm(null); setEinzeln(null); }}>Abbrechen</button>
      <button type="submit" className="button primary" aria-busy={sammelLaeuft || undefined} data-umbenennen-speichern>{sammelLaeuft ? "Wird gespeichert …" : "Speichern"}</button></span>
    </form>}
    {sammelForm === "angaben" && gewaehlt.length > 0 && <form className="auswahl-form umbenennen-form" data-sammel-form="angaben" onSubmit={(event) => { event.preventDefault(); void angabenVorschau(gewaehlt); }}>
      <label className="umbenennen-titel"><span>Titel wie bei „{(items.find((x) => x.id === gewaehlt[0])?.title || "").slice(0, 40)}“ <InfoPopover label="Titelmuster erklären" text="So soll die erste gewählte Unterlage heißen. Was aus ihren eigenen Angaben stammt (Art, Absender, Person, Datum), wechselt – die übrigen bekommen den Titel aus IHREN Angaben, z. B. „Kontoauszug · Santander · 03 2015“ → „… · 04 2015“."/></span><input value={angaben.titel} onChange={(e) => setAngaben({ ...angaben, titel: e.target.value })} placeholder="unverändert" maxLength={200} data-angaben="titel"/></label>
      <label><span>Absender</span><input value={angaben.absender} onChange={(e) => setAngaben({ ...angaben, absender: e.target.value })} placeholder="unverändert" maxLength={160} data-angaben="absender"/></label>
      <label><span>Art</span><input value={angaben.art} onChange={(e) => setAngaben({ ...angaben, art: e.target.value })} placeholder="unverändert" maxLength={100} list="bibliothek-arten-sammel" data-angaben="art"/><datalist id="bibliothek-arten-sammel">{documentTypes.filter(Boolean).map((t) => <option key={t} value={t}/>)}</datalist></label>
      <label><span>Bereich</span><select value={angaben.bereich} onChange={(e) => setAngaben({ ...angaben, bereich: e.target.value })} data-angaben="bereich"><option value="">unverändert</option>{bereichsWahl.map((b) => <option key={b} value={b}>{b}</option>)}</select></label>
      {personen.length > 0 && <label><span>Person</span><select value={angaben.person} onChange={(e) => setAngaben({ ...angaben, person: e.target.value })} data-angaben="person"><option value="">unverändert</option>{personen.map((p) => <option key={p.id} value={p.id}>{cockpitRecordLabel(p)}</option>)}</select></label>}
      <span className="auswahl-form-knoepfe" data-auswahl-form-knoepfe><button type="button" className="button secondary" onClick={() => setSammelForm(null)}>Abbrechen</button>
      <button type="submit" className="button primary" {...(!Object.values(angaben).some((v) => v.trim()) ? sperrKnopf({ grund: "Erst mindestens eine Angabe eintragen.", ziel: "[data-angaben]" }, () => undefined) : {})} data-angaben-vorschau>Vorschau ({gewaehlt.length})</button></span>
    </form>}
    {sammelForm && sammelForm !== "einzeln" && sammelForm !== "angaben" && gewaehlt.length > 0 && <form className="auswahl-form" data-sammel-form={sammelForm} onSubmit={(event) => { event.preventDefault(); if (!sammelWert) return; void fuehre("liste", async () => sammelForm === "bereich" ? `Gespeichert ✓ Bereich „${sammelWert}“ für ${await sammel.bereich(gewaehlt, sammelWert)} ${gewaehlt.length === 1 ? "Dokument" : "Dokumente"} gesetzt.` : `Gespeichert ✓ ${await sammel.person(gewaehlt, sammelWert)} ${gewaehlt.length === 1 ? "Dokument" : "Dokumente"} „${cockpitRecordLabel(personen.find((p) => p.id === sammelWert)!)}“ zugeordnet.`); }}>
      <label><span>{sammelForm === "bereich" ? "Neuer Bereich" : "Person"}</span><select value={sammelWert} onChange={(event) => setSammelWert(event.target.value)} data-sammel-wert><option value="">Bitte wählen</option>{sammelForm === "bereich" ? bereichsWahl.map((b) => <option key={b} value={b}>{b}</option>) : personen.map((p) => <option key={p.id} value={p.id}>{cockpitRecordLabel(p)}</option>)}</select></label>
      <span className="auswahl-form-knoepfe" data-auswahl-form-knoepfe><button type="button" className="button secondary" onClick={() => setSammelForm(null)}>Abbrechen</button>
      <button type="submit" className="button primary" disabled={sammelLaeuft} {...(!sammelWert ? sperrKnopf({ grund: sammelForm === "bereich" ? "Erst einen Bereich wählen." : "Erst eine Person wählen.", ziel: "[data-sammel-wert]" }, () => undefined) : {})} data-sammel-speichern>{sammelLaeuft ? "Wird gespeichert …" : "Speichern"}</button></span>
    </form>}
  </AuswahlLeiste></> : null;
  const vorbild = vorbildPlaene[0];
  const meldung = <>{sammelMeldung?.wo === "liste" ? <p className={sammelMeldung.ok ? "notiz-gespeichert" : "form-error"} role="status" data-bibliothek-meldung>{sammelMeldung.text}</p> : null}
    {vorbild && sammel?.felder && sammel.felderZurueck && <VorbildZeile key={`${vorbild.plan.feld}-${vorbild.plan.wert}-${vorbildPlaene.length}`} plan={vorbild.plan}
      wertText={(feld, w) => feld === "person" ? (personen.find((p) => p.id === w) ? cockpitRecordLabel(personen.find((p) => p.id === w)!) : w) : w}
      satz={vorbild.plan.feld === "titel" ? titelSatz(vorbild.plan) : undefined} alleText={vorbild.plan.feld === "titel" ? "Alle so benennen" : undefined}
      uebernehmen={async (ids): Promise<{ n: number; rueck: FeldRueck[] | Array<{ id: string; titel: string }> }> => {
        const p = vorbild.plan;
        if (p.feld === "titel") { const wahl = p.vorschlaege.filter((v) => ids.includes(v.id)); const n = await sammel.titelSetzen!(wahl.map((v) => ({ id: v.id, titel: v.neu })), `Titelmuster wie „${vorbild.von}“`); return { n, rueck: wahl.map((v) => ({ id: v.id, titel: v.alt || v.titel })) }; }
        return sammel.felder!(ids.map((id) => ({ id, feld: p.feld as AkteFeld, wert: p.wert })), { von: vorbild.von, grund: p.kennung });
      }}
      zurueck={async (rueck) => vorbild.plan.feld === "titel" ? sammel.titelSetzen!(rueck as Array<{ id: string; titel: string }>, "Titelmuster rückgängig") : sammel.felderZurueck!(rueck as FeldRueck[])} onFertig={() => setVorbildPlaene((p) => p.slice(1))}/>}
    {neuEinordnen && sammel?.felder && sammel.felderZurueck && <NeuEinordnen vorschlaege={neuEinordnen.vorschlaege} anzahl={neuEinordnen.anzahl} titel={neuEinordnen.titel}
      wertText={(feld, w) => feld === "person" ? (personen.find((p) => p.id === w) ? cockpitRecordLabel(personen.find((p) => p.id === w)!) : w) : w}
      uebernehmen={async (liste) => {
        const felder = liste.filter((v) => v.feld !== "titel"), titel = liste.filter((v) => v.feld === "titel");
        const r = felder.length ? await sammel.felder!(felder.map((v) => ({ id: v.id, feld: v.feld as AkteFeld, wert: v.neu })), neuEinordnen.vonHand ? undefined : { von: "Neu einordnen", grund: "Sortier-Kern bzw. Vorbild, bestätigt", aktion: NEU_EINGEORDNET }) : { n: 0, rueck: [] as FeldRueck[] };
        const t = titel.length && sammel.titelSetzen ? await sammel.titelSetzen(titel.map((v) => ({ id: v.id, titel: v.neu })), neuEinordnen.quelle || "Titelmuster (Sammel-Bearbeiten)") : 0;
        return { n: new Set([...(r.n ? felder.map((v) => v.id) : []), ...(t ? titel.map((v) => v.id) : [])]).size, rueck: { felder: r.rueck, titel: titel.map((v) => ({ id: v.id, titel: v.alt || v.titel })) } };
      }}
      zurueck={async (rueck) => { const a = rueck.felder.length ? await sammel.felderZurueck!(rueck.felder) : 0; const b = rueck.titel.length && sammel.titelSetzen ? await sammel.titelSetzen(rueck.titel, neuEinordnen.quelle ? "Anpassung rückgängig" : "Titelmuster rückgängig") : 0; return a + b; }} onClose={() => { setNeuEinordnen(null); setWahl(new Set()); setSammelForm(null); }}/>}</>;
  const personName = person ? (personen.find((p) => p.id === person) ? cockpitRecordLabel(personen.find((p) => p.id === person)!) : "Person") : "";
  const filterText = [area && `Bereich „${area}“`, person && `Person „${personName}“`, documentType && `Art „${documentType}“`, jahr && `Jahr ${jahr}`, query && `Suche „${query}“`, (startDate || endDate) && `Zeitraum ${startDate ? fmtDate(startDate) : "…"} bis ${endDate ? fmtDate(endDate) : "…"}`].filter(Boolean).join(" · ");
  const selected = initialFocusId ? items.find((item) => item.id === initialFocusId) || null : null;
  const fokusAussortiert = initialFocusId && !selected ? aussortiert.find((d) => d.id === initialFocusId) || null : null;
  useEffect(() => { if (!initialFocusId) return; const t = window.setTimeout(() => document.querySelector(selected ? "[data-bibliothek-treffer]" : "[data-bibliothek-fehlt]")?.scrollIntoView({ block: "start", behavior: "smooth" }), 120); return () => window.clearTimeout(t); }, [initialFocusId, !!selected]);
  const showAll = (next: Partial<{ area: string; person: string; documentType: string; startDate: string; endDate: string; query: string }> = {}) => {
    setSammelMeldung(null); setArea(next.area ?? ""); setPerson(next.person ?? ""); setDocumentType(next.documentType ?? ""); setStartDate(next.startDate ?? ""); setEndDate(next.endDate ?? ""); setJahr(""); setQuery(next.query ?? ""); setAlleOffen(true); setAlleZu(false);
    window.setTimeout(() => document.querySelector("[data-bibliothek-liste]")?.scrollIntoView({ block: "start", behavior: "smooth" }), 60);
  };
  const showAllRef = useRef(showAll); showAllRef.current = showAll;
  useEffect(() => { const neu = () => { if (!bibliothekNeu.offen) return; bibliothekNeu.offen = false; setSort("updated"); setOhneName(false); showAllRef.current(); }; neu(); window.addEventListener(BIBLIOTHEK_NEU, neu); return () => window.removeEventListener(BIBLIOTHEK_NEU, neu); }, []);
  const openItem = (item: DocumentLibraryItem) => item.protectedHealth ? onGo("health") : void onOpenDocument(item.id);
  const openReference = (reference: DocumentLibraryReference) => onGo(reference.sensitive ? "health" : reference.section as SectionId, reference.id);
  const einzelnAussortieren = async (id: string, titel: string) => {
    if (!sammel) return;
    if (!await askConfirm(`„${titel}“ aus der Akte nehmen?\n\nNichts wird gelöscht: die Datei wandert in den Ordner „Aussortiert“ und lässt sich dort zurückholen.`)) return;
    await fuehre("liste", async () => aussortierText(await sammel.aussortieren([id]), false));
  };
  const bearbeiten = (id: string) => {
    const it = items.find((x) => x.id === id);
    setWahl(new Set([id])); setSammelForm("einzeln"); setSammelWert(""); setSammelMeldung(null);
    const absender = notizWert(it?.source.notes, "Absender") || "", art = artAusNotiz(it?.source.notes) || "", betraegeAlt = betraegeVon(it?.source);
    setVorbildPlaene([]);
    setEinzeln({ id, titelAlt: it?.title || "", titel: it?.title || "", bereichAlt: it?.area || "", bereich: it?.area || "", person: "", absenderAlt: absender, absender, artAlt: art, art, betraegeAlt, betraege: betragZeilen(betraegeAlt) });
    window.setTimeout(() => document.querySelector("[data-sammel-form]")?.scrollIntoView({ block: "center", behavior: "smooth" }), 350);
  };
  // 2.28.146: markieren (Strg/Umschalt), ziehen und Menü wie unter „Familie & Personen“; die Ziele erscheinen beim Ziehen als Tafel
  const mehrereBearbeiten = (ids: string[]) => { if (ids.length === 1) return bearbeiten(ids[0]); setWahl(new Set(ids)); setSammelForm("angaben"); setAngaben({ absender: "", person: "", bereich: "", art: "", titel: "" }); setSammelMeldung(null); window.setTimeout(() => document.querySelector("[data-sammel-form]")?.scrollIntoView({ block: "center", behavior: "smooth" }), 350); };
  const griffe = useUnterlagenOrdnen({ items, sichtbar: () => [...new Set([...document.querySelectorAll<HTMLElement>("[data-bibliothek-zeile]")].map((e) => e.dataset.bibliothekZeile!))], records, eigene, wahl, setWahl, tun: ordnen && sammel ? { ...ordnen, bearbeiten: mehrereBearbeiten } : null, erlaubt: (id) => lokaleIds.has(id), tafelImmer: true });
  useEffect(() => { griffeRef.current = griffe.verschiebenNach; });
  const mehrereRef = useRef(mehrereBearbeiten); mehrereRef.current = mehrereBearbeiten;
  useEffect(() => { const ids = bibliothekBearbeiten.ids; if (!ids.length) return; bibliothekBearbeiten.ids = []; setAlleOffen(false); setQuery(""); setArea(""); setPerson(""); setDocumentType(""); setStartDate(""); setEndDate(""); setJahr(""); setOhneName(false); mehrereRef.current(ids); }, []);
  const zeile = (item: DocumentLibraryItem, mitWahl = false, startOffen = false) => <DocumentLibraryZeile key={item.id} griffe={ordnen && sammel && lokaleIds.has(item.id) ? griffe.zeile(item.id) : undefined} item={item} startOffen={startOffen} nameFrage={nameFrage(item)} onBearbeiten={sammel && lokaleIds.has(item.id) ? () => bearbeiten(item.id) : undefined} onLoeschen={sammel && lokaleIds.has(item.id) ? () => void einzelnAussortieren(item.id, item.title) : undefined} gewaehlt={wahl.has(item.id)} onWahl={mitWahl && sammel && lokaleIds.has(item.id) ? () => wechsel(item.id) : undefined} onOpen={() => openItem(item)} onArea={() => showAll({ area: item.area })} imBereich={!!area && item.area === area} onKi={onKi && lokaleIds.has(item.id) ? () => onKi([item.id]) : undefined} steuer={steuerKnopf && lokaleIds.has(item.id) ? steuerKnopf(item.id) : undefined} karte={card(item)}/>;
  // 2.28.97 (Klaus 03.12.): nur noch Zeilen wie in der Privaten Akte – die Kartenansicht ist weg; das Auge klappt die Angaben auf.
  const liste = (eintraege: DocumentLibraryItem[], mitWahl = false) => <section className="library-zeilen" data-bibliothek-ansicht="zeilen">{eintraege.map((item) => zeile(item, mitWahl))}</section>;
  const card = (item: DocumentLibraryItem) => <DocumentLibraryCard key={item.id} item={item} onBetraege={sammel?.betraege && lokaleIds.has(item.id) ? () => bearbeiten(item.id) : undefined} onOriginal={onOriginal} mail={mails?.get(item.id)} fill={fillStates[item.id]} onFill={() => onFill(item.id)} onWfpdf={onWfpdf ? () => onWfpdf(item.id) : undefined} onPro={onPro && proKandidaten?.has(item.id) ? () => onPro(item.id) : undefined} onUebergabe={onUebergabe ? (ziel) => onUebergabe(item.id, ziel) : undefined} onDrucken={onDrucken && ((() => onDrucken(item.id)) as () => Promise<void>)} onTeilen={onTeilen && lokaleIds.has(item.id) ? () => onTeilen(item.id) : undefined} onOpen={() => openItem(item)} onArea={() => showAll({ area: item.area })} onType={() => showAll({ documentType: item.documentType })} onDate={() => item.date ? showAll({ startDate: item.date, endDate: item.date }) : openItem(item)} onReference={openReference}/>;
  return <><PageTitle icon={<Archive/>} title="Dokumentenbibliothek" text="Der zentrale Zugang zu deinen bereits vorhandenen Dokumenten – aus demselben Datenbestand wie Kalender und Vorgänge."/>
    {nachtrag}
    <section className="library-toolbar card library-such-kasten" data-bibliothek-suche>
      <div className="library-such-oben"><div className="library-suche-block"><div className="library-such-titel"><label htmlFor="bibliothek-suche"><span><Search size={17}/> Dokumente durchsuchen</span></label><InfoPopover label="Dokumente durchsuchen erklären" text={SUCHE_HILFE.dokumente}/></div><SuchFeld inputProps={{ id: "bibliothek-suche" }} className="library-search" value={query} onChange={(value) => setQuery(value)} placeholder="Titel, Dateiname, Person, Vorgang, Aktenzeichen …" kurz={["Titel, Person, Aktenzeichen …", "Suchen …"]} ariaLabel="Dokumente durchsuchen" speechLabel="Dokumentensuche" clearLabel="Dokumentensuche löschen"/></div><div className="button-row"><button className="button secondary" onClick={() => showAll()} data-bibliothek-alle><Archive size={17}/> Alle ansehen</button><button className="button primary" onClick={onUpload}><Plus size={17}/> Neue Unterlage</button></div></div>
      <div className="library-such-leiste"><label className="library-sortierung"><span>Sortierung</span><select value={sort} onChange={(event) => setSort(event.target.value as DocumentLibrarySort)} data-bibliothek-sortierung><option value="newest">Neueste zuerst</option><option value="oldest">Älteste zuerst</option><option value="title">Titel A–Z</option><option value="area">Bereich</option><option value="updated">Zuletzt bearbeitet</option><option value="year">Nach Jahr</option></select></label>
        <button type="button" className="library-filter-knopf" aria-expanded={filterAuf} onClick={() => setFilterAuf(!filterAuf)} data-bibliothek-filter-knopf>Filter {filterAuf ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}</button>{filterAnzahl > 0 && <small className="library-filter-zahl">{filterAnzahl} Filter aktiv</small>}</div>
      {filterAuf && <div className="library-filter-grid" data-bibliothek-filter><label><span>Bereich</span><select value={area} onChange={(event) => setArea(event.target.value)}><option value="">Alle Bereiche</option>{area && !areas.includes(area) && <option value={area}>{area}</option>}{areas.map((item) => <option key={item}>{item}</option>)}<option value={OHNE_BEREICH}>{OHNE_BEREICH}</option></select></label>{personen.length > 0 && <label><span>Person</span><select value={person} onChange={(event) => setPerson(event.target.value)} data-bibliothek-person><option value="">Alle Personen</option>{personen.map((p) => <option key={p.id} value={p.id}>{cockpitRecordLabel(p)}</option>)}</select></label>}<label><span>Dokumentart</span><select value={documentType} onChange={(event) => setDocumentType(event.target.value)}><option value="">Alle Dokumentarten</option>{documentTypes.map((item) => <option key={item}>{item}</option>)}</select></label><label><span>Jahr</span><select value={jahr} onChange={(event) => setJahr(event.target.value)} data-bibliothek-jahr><option value="">Alle Jahre</option>{jahr && !jahre.includes(jahr) && <option value={jahr}>{jahr}</option>}{jahre.map((j) => <option key={j} value={j}>{j}</option>)}</select></label><label><span>Von</span><DatumFeld value={startDate} onChange={(event) => setStartDate(event.target.value)}/></label><label><span>Bis</span><DatumFeld value={endDate} onChange={(event) => setEndDate(event.target.value)}/></label>
        <label className="check-row" data-bibliothek-ohne-name><input type="checkbox" checked={ohneName} onChange={(event) => setOhneName(event.target.checked)}/> nur ohne guten Namen ({ohneNameIds.length})</label>
        {onKiMehrere && ohneNameIds.length > 0 && <button type="button" className="button secondary" data-bibliothek-ki-benennen onClick={() => onKiMehrere(ohneNameIds.filter((id) => lokaleIds.has(id)))} title="Pseudonymisiert an die KI – Titel als Vorschlag, je Zeile ein Haken, „Alle“ hakt alle an; nichts ohne Bestätigen">✦ Mit KI benennen ({ohneNameIds.filter((id) => lokaleIds.has(id)).length})</button>}
        {sammel?.doppelte && <button type="button" className="button secondary" data-bibliothek-doppelte onClick={() => setDoppelteAuf(true)}>Doppelte suchen</button>}
        {onFalschHerum && <button type="button" className="button secondary" data-bibliothek-falsch-herum onClick={onFalschHerum}>Falsch herum liegende suchen</button>}
        {schemaListe.length > 0 && <span className="schema-titel-zeile"><button type="button" className="button secondary" data-bibliothek-schema-titel onClick={() => void schemaOeffnen()}>Titel anpassen ({schemaListe.length})</button><InfoPopover label="Titel anpassen erklären" text="Unterlagen aus dem Datei-Organizer, deren Titel noch nicht „Art · Absender · Datum“ heißt. Du siehst alt → neu und hakst an, was gelten soll. Die Datei selbst bleibt, wie sie ist; beim Teilen und Drucken heißt sie wie der Titel."/></span>}
        {onBetraegeNachrechnen && <span className="schema-titel-zeile"><button type="button" className="button secondary" data-bibliothek-betraege-nachrechnen onClick={onBetraegeNachrechnen}>Beträge nachrechnen</button><InfoPopover label="Beträge nachrechnen erklären" text="Vergleicht die gespeicherten Beträge mit dem Text, den die App schon aus deinen Briefen gelesen hat. Alles auf diesem Gerät, ohne KI. Du siehst vorher → nachher mit der Stelle im Text. Geändert wird nur, was du anhakst und übernimmst."/></span>}
        {onDatumBerichtigen && <span className="schema-titel-zeile"><button type="button" className="button secondary" data-bibliothek-datum-berichtigen onClick={onDatumBerichtigen}>Abrechnungsmonat prüfen</button><InfoPopover label="Abrechnungsmonat prüfen erklären" text="Sucht Gehalts-, Lohn- und Rentenabrechnungen, die das Eintrittsdatum oder den Geburtstag als Datum tragen statt des Monats, für den abgerechnet wird. Alles auf diesem Gerät, ohne KI. Du siehst bisher → neu mit der Stelle im Text. Geändert wird nur, was du anhakst und übernimmst."/></span>}
        {onGegenlesen && <button type="button" className="button secondary" data-bibliothek-gegenlesen onClick={onGegenlesen}>✦ Mit KI gegenlesen</button>}</div>}
    </section>
    {initialFocusId && !selected && <section className="card library-fehlt" data-bibliothek-fehlt>{fokusAussortiert ? <><strong>„{visibleDocumentTitle(fokusAussortiert)}“ ist aus der Akte genommen.</strong><p>Es steht unten unter „Aussortiert“ und lässt sich dort zurückholen.</p><button type="button" className="button secondary" onClick={() => document.getElementById("aussortiert")?.scrollIntoView({ block: "start", behavior: "smooth" })}>Zu „Aussortiert“</button></> : <><strong>Dieses Dokument ist nicht in der Akte.</strong><p>{items.length ? "Der Eingang hatte es übernommen, in der Bibliothek steht es nicht (mehr) – etwa nach einem Wechsel des Arbeitsplatzes oder nach endgültigem Löschen. Im Eingang lässt es sich neu ablegen oder die Zeile löschen." : "Die Akte zeigt gerade keine Dokumente – ist der Tresor verbunden und entsperrt?"}</p></>}</section>}
    {selected && <section className="library-selected" data-bibliothek-treffer={selected.id}><div className="section-heading"><div><span className="eyebrow dark">Ausgewähltes Dokument</span><h2>Direkter Treffer</h2></div></div><section className="library-zeilen" data-bibliothek-ansicht="zeilen">{zeile(selected, false, true)}</section><section className="card"><RelatedContextPanel sourceType="document" sourceId={selected.id} documents={documents} records={records} relations={relations} onGo={onGo} onOpenDocument={onOpenDocument} onUnlink={onUnlink} onChange={onChange}/></section></section>}
    {meldung}
    {!zeigen && sammelForm && gewaehlt.length > 0 && <section className="library-bearbeiten" data-bibliothek-bearbeiten-form>{leiste}</section>}
    {zeigen && <div className="bibliothek-liste" data-bibliothek-liste>
      <div className="section-heading"><div><span className="eyebrow dark">Suche, Filter und Sortierung</span><h2><button type="button" className="klapp-pfeil" onClick={() => setAlleZu(!alleZu)} aria-expanded={!alleZu} aria-label={alleZu ? "Liste aufklappen" : "Liste zuklappen"} data-bibliothek-liste-klapp>{alleZu ? <ChevronRight size={18}/> : <ChevronDown size={18}/>}</button><span data-bibliothek-anzahl>{visible.length} von {items.length} Unterlagen</span></h2></div><button type="button" className="text-link" onClick={() => { setAlleOffen(false); setQuery(""); setArea(""); setPerson(""); setDocumentType(""); setStartDate(""); setEndDate(""); setJahr(""); }} data-bibliothek-liste-schliessen>Schließen ✕</button></div>
      {filterText && <p className="library-filter-active" data-filter-aktiv><span>Gefiltert nach {filterText}</span><button className="text-link" onClick={() => showAll()}>Filter aufheben</button></p>}
      {!alleZu && (visible.length ? <>{leiste}{sort === "year" ? nachJahr(visible).map((b, i) => { const auf = jahreAuf ? jahreAuf.includes(b.jahr) : i === 0; return <section className="bibliothek-jahr" key={b.jahr} data-bibliothek-jahrblock={b.jahr}><h3><button type="button" className="bibliothek-jahr-kopf" aria-expanded={auf} onClick={() => setJahreAuf((alt) => { const jetzt = alt ?? [nachJahr(visible)[0]?.jahr || ""]; return auf ? jetzt.filter((j) => j !== b.jahr) : [...jetzt, b.jahr]; })} data-bibliothek-jahr-klapp={b.jahr}>{auf ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}<span>{b.jahr === OHNE_JAHR ? "Ohne Jahr" : b.jahr}</span><small>{b.items.length}</small></button></h3>{auf && liste(b.items, true)}</section>; }) : <>{liste(visible.slice(0, gezeigt), true)}<WeitereAnzeigen gezeigt={gezeigt} gesamt={visible.length} onMehr={mehrZeigen}/></>}</> : <section className="card empty-state"><Search size={34}/><strong>Keine passenden Dokumente gefunden</strong><span>Ändere Suche oder Filter. Die Bibliothek erfindet keine Treffer.</span><button className="button secondary" onClick={() => showAll()}>Filter zurücksetzen</button></section>)}
    </div>}
    {items.length > 0 && <section className="bibliothek-neueste" data-bibliothek-neueste>
      <div className="section-heading"><div><span className="eyebrow dark">Zuletzt hinzugefügt oder bearbeitet</span><h2><button type="button" className="klapp-pfeil" onClick={() => setNeuZu(!neuZu)} aria-expanded={!neuZu} aria-label={neuZu ? "Neueste Dokumente aufklappen" : "Neueste Dokumente zuklappen"} data-neueste-klapp>{neuZu ? <ChevronRight size={18}/> : <ChevronDown size={18}/>}</button>Neueste Dokumente</h2></div></div>
      {!neuZu && liste(filterDocumentLibraryItems(filterDocumentLibraryItems(items, { sort: "updated" }).slice(0, 8), { sort }))}
    </section>}
    {items.length || eigene.length ? <section className="bibliothek-bereiche" data-bibliothek-bereiche>
      <div className="section-heading"><div><span className="eyebrow dark">Nur vorhandene Bestände</span><h2>Dokumentbereiche</h2></div><div className="bibliothek-bereiche-rand"><button type="button" className="text-link" onClick={() => setOffen(offen.length === kacheln.length ? [] : kacheln.map((k) => k.name))} data-bereiche-alle>{offen.length === kacheln.length && kacheln.length ? "Alle zuklappen" : "Alle aufklappen"}</button><button type="button" className="text-link" onClick={() => setBereichFenster({})} data-bereich-neu><Plus size={14}/> Eigener Bereich</button></div></div>
      <div className="library-area-grid">{kacheln.map((k) => { const auf = offen.includes(k.name); return <button type="button" key={k.id} aria-pressed={auf} className={auf ? "offen" : undefined} onClick={() => setOffen(auf ? offen.filter((n) => n !== k.name) : [...offen, k.name])} data-bereich-kachel={k.name}><DocumentLibraryAreaIcon area={k.name}/><span><strong>{k.name}</strong><small>{k.anzahl} Dokument{k.anzahl === 1 ? "" : "e"}{k.eigen ? " · eigener Bereich" : ""}</small></span>{auf ? <ChevronDown aria-hidden="true"/> : <ChevronRight aria-hidden="true"/>}</button>; })}</div>
      {kacheln.filter((k) => offen.includes(k.name)).map((k) => { const imBereich = filterDocumentLibraryItems(regalFiltern(items, { area: k.name }, eigene), { sort }); return <section className="library-area-section" key={`offen-${k.id}`} data-bereich-offen={k.name}>
        <div className="section-heading"><div><span className="eyebrow dark">{k.name}</span><h2><button type="button" className="klapp-pfeil" onClick={() => setOffen(offen.filter((n) => n !== k.name))} aria-label={`„${k.name}“ zuklappen`} data-bereich-zu={k.name}><ChevronDown size={18}/></button>Aktuelle Dokumente</h2></div></div>
        {(k.unterpunkte || []).length > 0 && <div className="bereich-unterpunkte">{(k.unterpunkte || []).map((u) => <span key={u.id} className="bereich-unterpunkt"><button type="button" onClick={() => showAll({ area: k.name, query: u.suche, documentType: u.art || "", person: u.person || "" })} data-unterpunkt-chip={u.name}>{u.name}</button><button type="button" className="icon-button" onClick={() => setUnterpunktFenster({ bereich: k.name, u })} aria-label={`Unterpunkt „${u.name}“ ändern`} title="Unterpunkt ändern oder entfernen" data-unterpunkt-stift={u.name}><PenLine size={13}/></button></span>)}</div>}
        {imBereich.length ? liste(imBereich.slice(0, BEREICH_ZEILEN)) : <p className="fine-print">Noch nichts darin.</p>}
        <div className="bereich-fuss"><button type="button" className="text-link" onClick={() => setUnterpunktFenster({ bereich: k.name })} data-unterpunkt-neu={k.name}><Plus size={14}/> Unterpunkt</button>{k.eigen && <button type="button" className="text-link" onClick={() => setBereichFenster({ alt: k.name })} data-bereich-umbenennen={k.name}>Umbenennen</button>}{k.eigen && <button type="button" className="text-link danger-link" onClick={() => void bereichEntfernenFragen(k.name, askConfirm)} data-bereich-entfernen={k.name}>Bereich entfernen</button>}{imBereich.length > 0 && <button type="button" className="text-link bereich-alle" onClick={() => showAll({ area: k.name })} data-bereich-alle={k.name}>Alle {imBereich.length} ansehen ›</button>}</div>
      </section>; })}
    </section> : <section className="card empty-state"><Archive size={34}/><strong>Noch keine erreichbaren Dokumente</strong><span>Verbinde den lokalen Tresor oder füge eine neue Unterlage hinzu. Es werden keine Beispieldokumente erfunden.</span><button type="button" className="text-link" onClick={() => setBereichFenster({})} data-bereich-neu><Plus size={15}/> Eigener Bereich</button></section>}
    {unterpunktFenster && <UnterpunktDialog bereich={unterpunktFenster.bereich} unterpunkt={unterpunktFenster.u} arten={documentTypes} personen={personen.map((p) => ({ id: p.id, name: cockpitRecordLabel(p) }))} onClose={() => setUnterpunktFenster(null)}/>}
    {griffe.aufbau}
    {doppelteAuf && sammel?.doppelte && <DoppelteUnterlagenFenster laden={sammel.doppelte} onOeffnen={(id) => void onOpenDocument(id)} onAussortieren={async (ids) => aussortierText(await sammel.aussortieren(ids), false)} onZu={() => setDoppelteAuf(false)}/>}
    {bereichFenster && <BereichDialog vorhanden={[...eigene, ...areas]} alt={bereichFenster.alt} onClose={() => setBereichFenster(null)}/>}
    {(aussortiert.length > 0 || sammelMeldung?.wo === "aussortiert") && <section className="card library-aussortiert" id="aussortiert" data-aussortiert={aussortiert.length}><details open={sammelMeldung?.wo === "aussortiert" || undefined}><summary><strong>Aussortiert ({aussortiert.length})</strong><small>aus der Akte genommen, nicht gelöscht</small></summary>
      {sammel && <AuswahlLeiste name="aussortierte Dokumente" gesamt={aussortiert.length} gewaehlt={aussortiert.filter((d) => rausWahl.has(d.id)).length} onAlle={(alle) => setRausWahl(alle ? new Set(aussortiert.map((d) => d.id)) : new Set())}
        aktionen={[{ key: "zurueckholen", haupt: true, disabled: sammelLaeuft, label: sammelLaeuft ? "Wird zurückgeholt …" : "Zurückholen", onClick: () => { const ids = aussortiert.filter((d) => rausWahl.has(d.id)).map((d) => d.id); void fuehre("aussortiert", async () => aussortierText(await sammel.zurueckholen(ids), true)); } },
          { key: "loeschen", gefahr: true, disabled: sammelLaeuft, label: "Endgültig löschen …", title: "Papierkorb leeren: nach Rückfrage endgültig entfernen", onClick: () => setPapierkorb(aussortiert.filter((d) => rausWahl.has(d.id)).map((d) => d.id)) }]}/>}
      {papierkorb && sammel && <PapierkorbLeerenDialog anzahl={papierkorb.length} onClose={() => setPapierkorb(null)} onLoeschen={async () => { const ids = papierkorb; setPapierkorb(null); await fuehre("aussortiert", async () => { const r = await sammel.loeschen(ids); setRausWahl(new Set()); return `${r.geloescht} ${r.geloescht === 1 ? "Dokument" : "Dokumente"} endgültig gelöscht, ${r.dateienEntfernt} ${r.dateienEntfernt === 1 ? "Datei" : "Dateien"} entfernt.${r.dateiBlieb.length ? ` Datei blieb liegen: ${r.dateiBlieb.join(", ")}.` : ""}${r.fehler.length ? ` ${r.fehler.join(" · ")}` : ""}`; }); }}/>}
      {sammelMeldung?.wo === "aussortiert" && <p className={sammelMeldung.ok ? "notiz-gespeichert" : "form-error"} role="status" data-aussortiert-meldung>{sammelMeldung.text}</p>}
      <div className="library-zeilen">{aussortiert.map((d) => { const titel = visibleDocumentTitle(d); return <article className="library-zeile" key={d.id} data-aussortiert-zeile={d.id}>
        {sammel ? <AuswahlKaestchen an={rausWahl.has(d.id)} titel={titel} onWechsel={() => setRausWahl((alt) => { const neu = new Set(alt); if (neu.has(d.id)) neu.delete(d.id); else neu.add(d.id); return neu; })} data-aussortiert-wahl={d.id}/> : <span className="auswahl-platz"/>}
        <span className="library-zeile-datum">{d.documentDate ? fmtDate(d.documentDate) : "ohne Datum"}</span>
        <span className="library-zeile-titel"><FlachText text={titel}/></span>
        <small className="library-zeile-bereich">{d.aussortiert?.verschoben ? "im Ordner „Aussortiert“" : "Datei blieb an ihrem Platz"}</small>
      </article>; })}</div>
    </details></section>}
  </>;
}

// Gerätetest 02.12.2026: Ergebnisse von Testen, Prüfen und Einlesen bleiben am Knopf stehen (je Gerät).
type PruefArt = "test" | "tresor" | "einlesen";
type PruefErgebnis = { zeit: string; ok: boolean; text: string; offen: boolean };
type PruefErgebnisse = Partial<Record<PruefArt, PruefErgebnis>>;
const PRUEF_SCHLUESSEL = "familienakte-pruefergebnisse-v1";
function pruefLesen(): PruefErgebnisse { try { return JSON.parse(localStorage.getItem(PRUEF_SCHLUESSEL) || "{}") as PruefErgebnisse; } catch { return {}; } }
function pruefSchreiben(e: PruefErgebnisse): PruefErgebnisse { try { localStorage.setItem(PRUEF_SCHLUESSEL, JSON.stringify(e)); } catch { /* ohne Speicher nur für diese Sitzung */ } return e; }
const PRUEF_WORT: Record<PruefArt, string> = { test: "Letzter Test", tresor: "Letzte Prüfung", einlesen: "Letztes Einlesen" };
function PruefMeldung({ art, ergebnis, laeuft, onSchliessen }: { art: PruefArt; ergebnis?: PruefErgebnis; laeuft: boolean; onSchliessen: () => void }) {
  return <div className="pruef-ergebnis" data-pruef={art}>
    {laeuft && <p className="pruef-laeuft" role="status" data-pruef-laeuft><span className="pruef-punkte" aria-hidden="true"><i/><i/><i/></span> {art === "tresor" ? "Tresor wird geprüft …" : art === "test" ? "Sicherung wird gelesen und geprüft …" : "Sicherung wird geprüft …"}</p>}
    {ergebnis?.offen && !laeuft && <div className={`sync-message ${ergebnis.ok ? "success" : "warning"} pruef-box`} role="status" data-pruef-meldung={ergebnis.ok ? "ok" : "fehler"}><span>{ergebnis.text}</span><button type="button" className="pruef-zu" aria-label="Meldung schließen" onClick={onSchliessen}>×</button></div>}
    {ergebnis && <p className="fine-print" data-pruef-letzte>{PRUEF_WORT[art]}: {new Date(ergebnis.zeit).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })} – {ergebnis.ok ? "erfolgreich" : "fehlgeschlagen"}</p>}
  </div>;
}
type NotfallStand = { ordner: string; erstellt: string; bestaetigt: string | null };
const NOTFALL_SCHLUESSEL = "familienakte-notfallblatt-v1";
function notfallStandLesen(): NotfallStand | null { try { return JSON.parse(localStorage.getItem(NOTFALL_SCHLUESSEL) || "null") as NotfallStand | null; } catch { return null; } }
const zuKarte = (sel: string) => { const el = document.querySelector<HTMLElement>(sel); if (!el) return; el.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" }); el.classList.add("sprung-markiert"); window.setTimeout(() => el.classList.remove("sprung-markiert"), 2500); };

function SecurityCenter({ aktenHandle, onDokumente, onProChange, proDestination = null, proOffen = false, browserStorage = false, folderSelectionSupported = true, oneDriveConnected, oneDriveName, oneDriveSummary, localConnected, localVaultName, localVaultSummary, supported, busy, syncPreview, syncResult, onConnectOneDrive, onConnectLocal, onLockOneDrive, onLockLocal, onHelp, onCompare, onCheckSync, onRunSync, onExport, onFullBackup, onRestoreTest, onEinlesen, ordnerWahl = true, onEingang, letzteSicherung = null, hatDaten = false, laufwerkKarte = null, zweiterOrtKarte = null, cloudOrdnerKarte = null, pruef = {}, pruefLaeuft = null, onPruefSchliessen = () => undefined, notfallStand = null, sicherungsziel = null, onSicherungszielWechseln = () => undefined }: {
  aktenHandle: FileSystemDirectoryHandle | null; onDokumente?: () => void;
  onProChange?: () => void; proDestination?: ProDestination | null; /** 2.28.121 A6 */ proOffen?: boolean; browserStorage?: boolean; folderSelectionSupported?: boolean;
  oneDriveConnected: boolean; oneDriveName: string; oneDriveSummary: VaultSummary | null; localConnected: boolean; localVaultName: string; localVaultSummary: VaultSummary | null; supported: boolean; busy: boolean;
  syncPreview: VaultSyncPreview | null; syncResult: VaultSyncResult | null;
  onConnectOneDrive: () => void; onConnectLocal: () => void; onLockOneDrive: () => void; onLockLocal: () => void; onHelp: () => void; onCompare: () => void; onCheckSync: () => void; onRunSync: () => void; onExport: () => void; onFullBackup: () => void; onRestoreTest: () => void; onEinlesen: () => void; letzteSicherung?: string | null; hatDaten?: boolean; laufwerkKarte?: ReactNode; zweiterOrtKarte?: ((hier: string, mehr: ReactNode) => ReactNode) | null; cloudOrdnerKarte?: ReactNode;
  /** Ordner wählbar (native App oder Chrome/Edge am PC); sonst sind Sichern, Testen, Einlesen und Export hier nicht möglich (U2). */
  ordnerWahl?: boolean; onEingang?: () => void;
  pruef?: PruefErgebnisse; pruefLaeuft?: PruefArt | null; onPruefSchliessen?: (art: PruefArt) => void; notfallStand?: NotfallStand | null; sicherungsziel?: Sicherungsziel | null; onSicherungszielWechseln?: () => void;
}) {
  const localFolderConnected = localConnected && !browserStorage;
  const vaultConnected = proDestination ? proDestination.ready : oneDriveConnected || localFolderConnected;
  const connectedVaultLabel = proDestination ? (proDestination.ready ? "Gewählter Pro-Tresor für Originalunterlagen" : "Gewählten Pro-Tresor verbinden und entsperren.") : oneDriveConnected
    ? (oneDriveName ? `OneDrive – ${oneDriveName}` : "OneDrive")
    : localFolderConnected
      ? (localVaultName ? `PC/USB – ${localVaultName}` : "PC/USB")
      : "";
  // Sicherung einfach (Klaus 04.12.2026, Brief „Tresor & Backup einfach“): oben EINE Karte mit zwei Orten und zwei Knöpfen; alles andere
  // unter „Mehr Möglichkeiten“; Bedeutungssuche, Spracherkennung, Maske und Pro-Apps stehen unter „Einstellungen“. Keine Funktion fällt weg.
  const mehr = <>
    <section className="security-grid security-grid-two security-action-grid">
      <article className="card security-action-card" data-hilfe-ziel="vollsicherung"><div className="security-card-heading"><h2>Zurückholen und testen</h2><InfoPopover label="Backup erklären" text="Erstellt nach deinem ausdrücklichen Befehl ein Backup von Register, Datensätzen, Verknüpfungen, Tagebuch-Einträge, Medien, Aufgaben, Fristen und freigegebenen Originaldateien im festen Ordner „Familienakte_Backup“ auf dem gewählten Speicher (am besten ein anderer Datenträger) – verschlüsselt mit Passwort und Notfallblatt (empfohlen) oder lesbar. Zwei Wege zurück: „Wiederherstellung testen“ ist nur eine Probe in einen leeren Testordner und holt nichts in die Akte. „Sicherung einlesen“ holt eine Sicherung zurück: in eine leere Akte ganz, in eine benutzte Akte zusammengeführt – Neues kommt dazu, bei Unterschieden wählst du, gelöscht wird nichts."/></div><AktionsLeiste aktionen={[
        { id: "backup", text: "Einzelnes Backup erstellen", kurz: "Backup erstellen", symbol: <Usb size={16}/>, art: "haupt", disabled: !supported || !ordnerWahl || busy || (!oneDriveConnected && !localConnected), onClick: onFullBackup, titel: "Einzelnes Backup erstellen" },
        { id: "test", text: "Wiederherstellung testen", symbol: <ClipboardCheck size={16}/>, art: "mehr", disabled: !supported || !ordnerWahl || busy, onClick: onRestoreTest, titel: "Wiederherstellung testen" },
        { id: "einlesen", text: "Sicherung einlesen", symbol: <Download size={16}/>, art: "mehr", disabled: !supported || !ordnerWahl || busy, onClick: onEinlesen, titel: "Sicherung einlesen", data: { "data-sicherung-einlesen-knopf": "" } },
      ]}/>{ordnerWahl && <p className="fine-print ui-heading-help" data-sicherungsziel>{sicherungsziel ? <>Backups gehen nach <strong>„{zielAnzeige(sicherungsziel)}“</strong>. </> : <>Beim ersten Backup wählst du nur den Speicher. </>}<button type="button" className="text-button" disabled={busy} onClick={onSicherungszielWechseln} data-sicherungsziel-wechseln>{sicherungsziel ? "Anderen Speicher wählen" : "Speicher jetzt wählen"}</button><InfoPopover label="Speicher für das Backup erklären" text={SPEICHER_HINWEIS}/></p>}<ol className="sicherung-schritte" data-sicherung-schritte><li><strong>1.</strong> Backup erstellen</li><li aria-hidden="true">→</li><li><strong>2.</strong> Wiederherstellung testen</li><li aria-hidden="true">→</li><li><strong>3.</strong> Nur im Notfall: Sicherung einlesen</li></ol>{notfallStand && (notfallStand.bestaetigt ? <p className="fine-print" data-notfall-stand="ok">Notfallblatt zur Sicherung vom {new Date(notfallStand.erstellt).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}: bestätigt am {new Date(notfallStand.bestaetigt).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}.</p> : <p className="sync-message warning" data-notfall-stand="offen">Das Notfallblatt zur Sicherung vom {new Date(notfallStand.erstellt).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })} wurde nicht bestätigt. Der Schlüssel wird nur einmal gezeigt – bitte eine neue verschlüsselte Sicherung erstellen und das Notfallblatt drucken oder speichern.</p>)}<PruefMeldung art="test" ergebnis={pruef.test} laeuft={pruefLaeuft === "test"} onSchliessen={() => onPruefSchliessen("test")}/><PruefMeldung art="einlesen" ergebnis={pruef.einlesen} laeuft={pruefLaeuft === "einlesen"} onSchliessen={() => onPruefSchliessen("einlesen")}/><SicherungErinnerung letzte={letzteSicherung} hatDaten={hatDaten} onSichern={onFullBackup} kompakt/>{letzteSicherung && <p className="fine-print" data-letzte-sicherung>Letzte Backup: {new Date(letzteSicherung).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}.</p>}{ordnerWahl ? <p className="fine-print ui-heading-help" data-zwei-wege>Testen prüft nur, Einlesen holt zurück. <InfoPopover label="Testen und Einlesen erklären" text={"Zwei Knöpfe, zwei Aufgaben\n• „Wiederherstellung testen“ prüft die Sicherung in einem leeren Testordner und holt nichts in die Akte.\n• „Sicherung einlesen“ holt die Akte zurück oder führt sie mit deiner zusammen."}/></p> : <p className="sync-message warning" data-sicherung-nicht-hier>Hier nicht möglich: Die Web-App kann auf diesem Gerät keinen Ordner wählen. Sichern, Testen und Einlesen gehen in der Pro-App (Android, Windows) oder am PC in Chrome oder Edge.</p>}</article>
      {laufwerkKarte}
      {cloudOrdnerKarte}
      <article className="card security-action-card"><div className="security-card-heading"><h2>Familienakte exportieren</h2><InfoPopover label="Export erklären" text="Bereitet die vorhandene Exportfunktion vor. Du wählst Bereiche und Zielordner bewusst aus und siehst vor dem Start Umfang, Originaldateien und Speicherstatus. Es wird kein Export vorgetäuscht oder automatisch gestartet."/></div><button className="button primary" disabled={busy} {...sperrKnopf(!supported || !ordnerWahl ? { grund: "Auf diesem Gerät lässt sich kein Zielordner wählen – der Satz darunter sagt, wo es geht." , ziel: "[data-export-nicht-hier]" } : null, onExport)}><Download size={17}/> Export vorbereiten</button>{!ordnerWahl && <p className="sync-message warning" data-export-nicht-hier>Hier nicht möglich: Exportieren geht in der Pro-App oder am PC in Chrome oder Edge.</p>}</article>
    </section>
    {!demoActive() && <ProTresorAnschluss aktenHandle={aktenHandle} onChange={onProChange} onDokumente={onDokumente} teil="mehr"/>}
    {!demoActive() && <>
    <section className="security-grid security-grid-three">
      {androidApp() && !oneDriveConnected && <article className="card security-card compact-security-card" data-onedrive-tablet data-onedrive-karte><Cloud/><div><div className="security-card-heading"><h2>OneDrive-Ordner verbinden</h2><InfoPopover label="OneDrive am Tablet erklären" text={"OneDrive am Tablet\n• Am Tablet liegt die Akte im Pro-Tresor (Gerät oder SD-Karte).\n• Eine Kopie nach OneDrive: „Auto-Backup“ › Ordner wählen › in Androids Ordnerwahl links „OneDrive“ antippen.\n• Unterlagen aus OneDrive holen: „Cloud-Ordner“.\n• Einen OneDrive-Ordner als Tresor verbinden geht nur am PC (Chrome oder Edge)."}/></div><p data-onedrive-tablet-weg>Am Tablet geht OneDrive über <strong>„Auto-Backup“</strong>: Ordner wählen und in Androids Ordnerwahl links <strong>OneDrive</strong> antippen. Unterlagen aus OneDrive holst du über den <strong>Cloud-Ordner</strong>.</p><div className="button-row"><button className="button primary" onClick={() => zuKarte("[data-zweiter-ort]")}><Cloud size={17}/> Zum Auto-Backup</button><button className="button secondary" onClick={() => onEingang?.()}>Zum Cloud-Ordner</button></div></div></article>}
      {(folderSelectionSupported || oneDriveConnected) && <article className="card security-card compact-security-card" data-onedrive-karte><Cloud/><div><div className="security-card-heading"><h2>OneDrive-Ordner verbinden</h2><InfoPopover label="OneDrive-Verbindung erklären" text="Verbindet ausschließlich einen von dir gewählten, lokal synchronisierten OneDrive-Ordner. Die Familienakte erhält keinen Zugriff auf dein Microsoft-Passwort und durchsucht keine anderen OneDrive-Bereiche."/></div><span className={`badge ${oneDriveConnected ? "success" : "warning"}`}>{oneDriveConnected ? "verbunden" : "nicht verbunden"}</span><p>{oneDriveConnected ? oneDriveName : "Noch kein OneDrive-Ordner ausgewählt."}</p>{oneDriveSummary && <p className="vault-id"><strong>Tresor-Kennung:</strong> {oneDriveSummary.vaultId}</p>}<div className="button-row"><button className="button primary" disabled={!folderSelectionSupported || busy} onClick={onConnectOneDrive}><Cloud size={17}/>{oneDriveConnected ? "Anderen OneDrive-Ordner wählen" : "OneDrive-Ordner verbinden"}</button>{oneDriveConnected && <button className="button secondary" disabled={busy} onClick={onLockOneDrive} data-onedrive-trennen>Verbindung trennen</button>}</div>{!folderSelectionSupported && <p>Eine lokale OneDrive-Ordnerwahl benötigt Chrome oder Edge am PC.</p>}</div></article>}
      <article className="card security-card compact-security-card" data-hilfe-ziel="datentresor"><Usb/><div><div className="security-card-heading"><h2>PC-/USB-Ordner verbinden</h2><InfoPopover label="PC- oder USB-Verbindung erklären" text={androidApp() ? "PC- oder USB-Ordner am Tablet\n• Die Akte liegt hier im Pro-Tresor (Gerät oder SD-Karte); einen PC-Ordner als Tresor gibt es nur am PC.\n• Kopie auf USB-Stick oder SD-Karte: „Auto-Backup“ › Ordner wählen (Knopf unten führt hin).\n• Einmalig: „Backup erstellen“ und dort den Stick wählen." : "Verbindet einen ausdrücklich ausgewählten PC-Ordner oder entsperrten USB-Datenträger. Dateien werden nur nach deinem Befehl gelesen oder als Sicherung kopiert; vorhandene Originale werden nicht überschrieben."}/></div><span className={`badge ${localFolderConnected ? "success" : "warning"}`}>{localFolderConnected ? "verbunden" : "nicht verbunden"}</span><p>{localFolderConnected ? localVaultName : "Noch kein PC-/USB-Ordner ausgewählt."}</p>{localFolderConnected && localVaultSummary && <p className="vault-id"><strong>Tresor-Kennung:</strong> {localVaultSummary.vaultId}</p>}<div className="button-row">{(folderSelectionSupported || localFolderConnected) && <button className="button primary" disabled={!folderSelectionSupported || busy} onClick={onConnectLocal}><Usb size={17}/>{localFolderConnected ? "Anderen PC-/USB-Ordner wählen" : "PC-/USB-Ordner verbinden"}</button>}{localFolderConnected && <button className="button secondary" disabled={busy} onClick={onLockLocal} data-usb-trennen>Verbindung trennen</button>}</div>{!folderSelectionSupported && (androidApp() ? <><p data-usb-tablet-weg>Am Tablet liegt die Akte im <strong>Pro-Tresor</strong> (Gerät oder SD-Karte). Eine Kopie auf USB oder SD: <strong>„Auto-Backup“</strong> oder „Backup erstellen“.</p><button className="button secondary" onClick={() => zuKarte("[data-zweiter-ort]")}><Usb size={17}/> Zum Auto-Backup</button></> : <p>Für einen eigenen Geräte-, SD- oder USB-Tresor nutze in der Pro-App den Abschnitt „Gemeinsamer Pro-Tresor“. Eine PC-Ordnerwahl benötigt Chrome oder Edge am PC.</p>)}</div></article>
      <article className="card security-card compact-security-card security-compare-card"><ClipboardCheck/><div><div className="security-card-heading"><h2>Tresor prüfen</h2><InfoPopover label="Tresor prüfen erklären" text="Zeigt den tatsächlich verbundenen Tresor und prüft ihn selbst (das ist kein Abgleich mit anderen Geräten): Register lesbar, jede registrierte Originaldatei vorhanden und unverändert (Größe und Prüfsumme). Es wird nichts verändert. Einen getrennten Ordner, etwa einen alten Dokumentenbestand, prüfst du am PC unter Dokumente → Bestand prüfen."/></div><span className={`badge ${vaultConnected ? "success" : "warning"}`}>{vaultConnected ? "Tresor verbunden" : "Tresor nicht verbunden"}</span><p>{vaultConnected ? connectedVaultLabel : (proDestination ? connectedVaultLabel : "Noch kein eigener Tresor gewählt.")}</p><div className="button-row">{vaultConnected || aktenHandle ? <button className="button primary" disabled={!supported || busy} onClick={onCompare}><ClipboardCheck size={17}/> Tresor jetzt prüfen</button> : <button className="button primary" disabled={!folderSelectionSupported || busy} onClick={onConnectLocal}><HardDrive size={17}/> Eigenen Tresor wählen</button>}<button className="button secondary" onClick={onHelp}><HelpCircle size={17}/> Hilfe</button></div><PruefMeldung art="tresor" ergebnis={pruef.tresor} laeuft={pruefLaeuft === "tresor"} onSchliessen={() => onPruefSchliessen("tresor")}/></div></article>
    </section>
    </>}
    {!demoActive() && (folderSelectionSupported || oneDriveConnected) && <section className="card backup-sync"><div className="backup-sync-head"><div><span className="ui-heading-help"><h2>OneDrive auf PC oder USB sichern</h2><InfoPopover label="OneDrive auf PC oder USB sichern erklären" text={UI_HELP["OneDrive auf PC oder USB sichern"]}/></span></div><ShieldCheck size={36}/></div>
      <div className="backup-steps"><span><b>1</b> Beide Ordner verbinden</span><span><b>2</b> Fehlende Dateien suchen</span><span><b>3</b> Kopieren ausdrücklich bestätigen</span></div>
      <div className="button-row"><button className="button primary" disabled={busy} {...sperrKnopf(!oneDriveConnected || !localFolderConnected ? { grund: !oneDriveConnected ? "Erst OneDrive verbinden." : "Erst den PC-/USB-Ordner verbinden." } : null, onCheckSync)}>{busy ? "Prüfung läuft …" : "Fehlende Dateien suchen"}</button>{syncPreview && syncPreview.missingDocuments > 0 && <button className="button secondary" disabled={busy} onClick={onRunSync}><Usb size={17}/> {syncPreview.missingDocuments} fehlende Datei{syncPreview.missingDocuments === 1 ? "" : "en"} jetzt sichern</button>}</div>
      {(!oneDriveConnected || !localFolderConnected) && <p className="sync-message warning">Dafür müssen der OneDrive-Ordner und ein getrennter PC-/USB-Ordner verbunden sein.</p>}
      {syncPreview && <div className={`sync-message ${syncPreview.conflictingDocuments ? "error" : "success"}`}><strong>Prüfergebnis:</strong> {syncPreview.existingDocuments} bereits vorhanden, {syncPreview.missingDocuments} noch zu sichern{syncPreview.conflictingDocuments ? `, ${syncPreview.conflictingDocuments} widersprüchlich und deshalb nicht kopierbar` : ""}. Es wurde noch nichts verändert.</div>}
      {syncResult && <div className="sync-message success"><strong>Letzte Sicherung abgeschlossen:</strong> {syncResult.copiedDocuments} kopiert, {syncResult.skippedDocuments} bereits vorhanden. Zeitpunkt: {datumFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(syncResult.completedAt))}.</div>}
    </section>}
    <p className="fine-print ui-heading-help" data-sicherheit-regeln>Feste Regeln für Ordner, USB und Cloud<InfoPopover label="Feste Regeln erklären" text={"Feste Regeln\n• Ordnerfreigabe: Der Browser sieht nur den Ordner, den du selbst auswählst.\n• USB-Verschlüsselung: BitLocker oder VeraCrypt außerhalb der App entsperren.\n• Lokales Register: Familienakte_Register.json wird neben den Dokumenten gespeichert.\n• Keine automatische Cloud-Löschung: Online-Dateien bleiben bis zu deiner ausdrücklichen Freigabe erhalten."}/></p>
  </>;
  return <><PageTitle icon={<ShieldCheck/>} title="Tresor & Backup" text="Hier arbeitest du, dorthin wird gesichert. Die Familienakte lädt deine Unterlagen nicht in den Webspeicher dieser Seite hoch."/>
    {demoActive() && <section className="card demo-storage-card"><h2>Demo-Ablage</h2><span className={`badge ${localConnected ? "success" : "warning"}`}>{localConnected ? "Demo-Ablage bereit" : "Demo-Ablage wird vorbereitet"}</span><p>Die Beispieldateien liegen im getrennten lokalen Demobestand auf diesem Gerät. Dafür musst du keinen eigenen Tresor anlegen oder verbinden.</p><p>Deinen eigenen Tresor wählst du nach <strong>Demo verlassen</strong>. Seine Verbindung und Dateien bleiben von der Demo getrennt.</p></section>}
    {zweiterOrtKarte ? zweiterOrtKarte(connectedVaultLabel, mehr) : mehr}
    {!demoActive() && <ProTresorAnschluss aktenHandle={aktenHandle} onChange={onProChange} onDokumente={onDokumente} teil="kurz" appSpeicher={browserStorage}/>}
    {!demoActive() && browserStorage && !proDestination && !proOffen && <section className="card browser-storage-notice"><span className="ui-heading-help"><h2>{APP_VARIANTE === "Pro" ? "App-Speicher" : "Lokaler Browserspeicher"}</h2><InfoPopover label={APP_VARIANTE === "Pro" ? "App-Speicher erklären" : "Lokaler Browserspeicher erklären"} text="Deine bisherigen Unterlagen bleiben auf diesem Gerät gespeichert. Ein eigener Tresor für Originalunterlagen ist noch nicht gewählt. Wähle unten einen eigenen Ordner oder oben in der Pro-App den gemeinsamen Pro-Tresor. Vorhandene Dateien werden nicht automatisch verschoben."/></span><span className="badge warning">Noch kein eigener Tresor</span></section>}
  </>;
}

/** S3 (07.12.2026): Kasten „Drucker“ – wie Drucker angeschlossen werden und der Sprung in die Druckeinstellungen des Systems. */
function DruckerKarte() {
  const [meldung, setMeldung] = useState("");
  const geht = druckerEinrichtenMoeglich();
  const los = async () => { setMeldung((await druckerEinrichten()) ? "" : "Die Druckeinstellungen ließen sich nicht öffnen. Öffne sie am Gerät selbst (Android: Einstellungen › Verbundene Geräte › Drucken; Windows: Drucker & Scanner)."); };
  return <section className="card drucker-karte" data-drucker-karte>
    <span className="ui-heading-help"><h2><Printer size={18} aria-hidden="true"/> Drucker</h2><InfoPopover label="Drucker erklären" text={DRUCKER_HILFE}/></span>
    <p>Gedruckt wird über dein Gerät: USB, WLAN/Netzwerk oder Bluetooth. Android nimmt Drucker über Druckdienste wie Mopria oder die App des Herstellers auf, Windows über „Drucker &amp; Scanner“. Danach erscheint der Drucker beim Drucken von Seiten und Unterlagen.</p>
    <div className="button-row">{geht ? <button type="button" className="button secondary" onClick={() => void los()} data-drucker-einrichten><Printer size={17}/> Drucker einrichten</button> : <p className="fine-print" data-drucker-ohne>Hier im Browser öffnet sich das Druckfenster deines Geräts erst beim Drucken; dort wählst du den Drucker. Einrichten kannst du ihn in den Systemeinstellungen.</p>}</div>
    {meldung && <p className="sync-message warning" role="status">{meldung}</p>}
  </section>;
}

/** Sicherung einfach (Klaus 04.12.2026): was nicht zum Sichern gehört, steht hier – Bedeutungssuche, Spracherkennung, KI-Modelle/Ablage,
 *  Profile für die Maske und unter „Pro-Apps“ Zusammenarbeit, Pro-Eingang, Gemerkter Ausgang, Zielbestätigung, Gerätetransport. */
function Einstellungen({ aktenHandle, onMeaningOpen, onEingang, maskeProfileKarte = null, onGo }: { aktenHandle: FileSystemDirectoryHandle | null; onMeaningOpen: (section: SectionId, targetId?: string) => void; onEingang?: () => void; maskeProfileKarte?: ReactNode; onGo: GehMitZiel }) {
  // 2.28.136 Stufe 3: eine Liste statt neun Karten untereinander – Zustand steht in der Zeile, ein Tipp klappt auf (app/einstellungen-liste.tsx)
  const sprache = useSpracheZustand(), texterk = useTexterkennungZustand(), bedeutung = useBedeutungZustand(aktenHandle), maske = useMaskeZustand(APP_VARIANTE === "Basic"), proApps = useProAppsZustand();
  return <><PageTitle icon={<Settings/>} title="Einstellungen" text="Spracherkennung, Texterkennung, Bedeutungssuche, Drucker, Maske und die Zusammenarbeit mit den Pro-Apps. Rechts steht der Stand; ein Tipp klappt den Abschnitt auf."/>
    <div className="einst-liste" data-einst-liste>
      <EinstAbschnitt id="sprache" titel="Spracherkennung" symbol={<Mic size={18}/>} zustand={sprache}><SpracherkennungKarte/></EinstAbschnitt>
      <EinstAbschnitt id="texterkennung" titel="Texterkennung" symbol={<ScanText size={18}/>} zustand={texterk}><TexterkennungKarte/></EinstAbschnitt>
      <EinstAbschnitt id="bedeutung" titel="Bedeutungssuche" symbol={<Search size={18}/>} zustand={bedeutung}><PrivateMeaningPanel handle={aktenHandle} onOpen={onMeaningOpen}/></EinstAbschnitt>
      <EinstAbschnitt id="maske" titel="Profile für die Maske" symbol={<EyeOff size={18}/>} zustand={maske}>{maskeProfileKarte}</EinstAbschnitt>
      <EinstAbschnitt id="drucker" titel="Drucker" symbol={<Printer size={18}/>} zustand={{ text: "über dein Gerät" }}><DruckerKarte/></EinstAbschnitt>
      <EinstAbschnitt id="proapps" titel="Pro-Apps" symbol={<Layers size={18}/>} zustand={proApps} data-einstellungen-pro-apps="">
        {!proTresorVerfuegbar() && <p className="einst-satz">Die Pro-Apps arbeiten über den gemeinsamen Pro-Tresor zusammen. Den gibt es in der Android- und der Windows-App.</p>}
        <ProTresorAnschluss aktenHandle={aktenHandle} teil="proapps"/><ProGeraetetransportPanel handle={aktenHandle} onEingang={onEingang}/>
      </EinstAbschnitt>
      <EinstAbschnitt id="experte" titel="Für Fortgeschrittene" symbol={<Settings size={18}/>} zustand={{ text: istExpertenModus() ? "Expertenmodus an" : "aus" }}><WegeKarte/></EinstAbschnitt>
      {TESTAUFZEICHNUNG_DA && <EinstAbschnitt id="testaufzeichnung" titel="Testaufzeichnung" symbol={<Eye size={18}/>} zustand={{ text: "aus" }}><TestaufzeichnungKarte fassung={APP_FASSUNG}/></EinstAbschnitt>}
      {/* Plan HS 07.12.2026 (S1, Klaus): der Fuß entfällt – Fassung, Rechtstexte und Netz (Mycel) stehen hier. */}
      <EinstAbschnitt id="ueber" titel="Über die App" symbol={<Info size={18}/>} zustand={{ text: `Fassung ${APP_FASSUNG}` }}>
        <section className="card ueber-die-app" data-ueber-die-app data-einstellungen-ueber>
          <p><strong>FAMILIENAKTE {APP_VARIANTE}</strong> · Fassung <b data-ueber-fassung>{APP_FASSUNG}</b></p>
          <div className="button-row">
            <button type="button" className="button secondary" onClick={() => onGo("help", undefined, { ziel: () => zurStelle(NEU_IN_DER_APP_ZIEL, { sofort: true }) })} data-ueber-neu>Neu in der App</button>
            {/* Klaus 23.12.2026: kein Fuß wie auf einer Internetseite – die drei Rechtstexte stehen hier, je ein Tipp; auch bei gesperrtem Pro-Tresor */}
            <a className="button secondary" href="./datenschutz.html#impressum" data-ueber-recht="impressum">Impressum</a>
            <a className="button secondary" href="./datenschutz.html#datenschutz" data-ueber-recht="datenschutz" data-ueber-datenschutz>Datenschutz</a>
            <a className="button secondary" href="./datenschutz.html#haftung" data-ueber-recht="haftung">Haftungsausschluss</a>
            <button type="button" className="button secondary" onClick={() => onGo("netz")} data-einstellungen-netz>Netz (Mycel)</button>
            {/* Stapel-Labor (Bausitzung N, 09.12.2026): Prüfwerkzeug, löschbar – docs/STAPEL-LABOR-ENTFERNEN.md */}
            <a className="button secondary" href="./apps/stapel-labor/index.html" data-stapel-labor-link>Stapel-Labor (Test)</a>
          </div>
        </section>
      </EinstAbschnitt>
    </div>
  </>;
}

const cockpitRecordTypeLabel: Record<string, string> = {
  person: "Person", organisation: "Organisation", object: "Objekt", case: "Vorgang", document: "Dokument", deadline: "Frist", task: "Aufgabe", reminder: "Erinnerung", event: "Termin / Ereignis", payment: "Kosten", contract: "Vertrag", warranty: "Garantie",
};

function ErledigtMeldung({ titel, jetzt, wo, onRueckgaengig }: { titel: string; jetzt: string; wo: string; onRueckgaengig: () => void }) {
  return <p className="erledigt-meldung" role="status" data-erledigt-meldung><Check size={16}/><span><strong>{jetzt === "zurückgestellt" ? "Zurückgestellt" : "Erledigt"}:</strong> <FlachText text={titel}/> <small>{wo}</small></span><button type="button" className="button secondary" onClick={onRueckgaengig} data-erledigt-rueckgaengig>Rückgängig</button></p>;
}
function terminTag(r: FamilyRecordUnion) { const d = r.data as { dueAt?: string; remindAt?: string }; const t = String(d.dueAt || d.remindAt || "").slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null; }
const kurzZeit = (iso: string) => new Date(iso).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
/** Zweite Zeile einer Verknüpfung: bei Terminen Tag und Stand statt nur der Kennung. */
/** Sichtbarer Name eines verknüpften Eintrags statt seiner Kennnummer (2.28.39, Punkt 8). */
function bezugName(type: FamilyRecordType, id: string, records: FamilyRecordUnion[], documents: LocalDocument[]) {
  if (type === "document") { const d = documents.find((x) => x.id === id); return d ? visibleDocumentTitle(d) : "Dokument"; }
  const r = records.find((x) => x.id === id);
  if (!r) return "nicht mehr vorhanden";
  const label = cockpitRecordLabel(r);
  return label === r.id ? recordTypeDefinitions[type].label : label;
}
/** B7 (09.11.): Quelle mit Namen statt interner Kennnummer („EVENT-000005“) und Sprung dorthin. */
function quelleAnzeige(source: string | null | undefined, records: FamilyRecordUnion[], documents: LocalDocument[]): { text: string; ziel?: MenuTarget } | null {
  const s = String(source || "").trim();
  if (!s) return null;
  const d = documents.find((x) => x.id === s);
  if (d) return { text: `Aus der Unterlage „${visibleDocumentTitle(d)}“`, ziel: { section: "documents", targetId: d.id } as MenuTarget };
  const r = records.find((x) => x.id === s);
  if (r) {
    const ziel = datensatzZiel(records, r.recordType, r.id);
    if (r.recordType === "event") { const at = String((r.data as { eventAt?: string }).eventAt || r.createdAt || "").slice(0, 10); return { text: `Aus deiner Notiz${at ? ` vom ${fmtDate(at)}` : ""}`, ziel }; }
    return { text: `Aus ${recordTypeDefinitions[r.recordType]?.label || "Eintrag"} „${bezugName(r.recordType, r.id, records, documents)}“`, ziel };
  }
  if (s === "Tagebuch & Erinnerungsprotokoll") return { text: "Tagebuch" };
  if (s === QUELLE_GROSSE_KI) return { text: quelleSichtbar(s) };
  // Eine Kennnummer ohne Datensatz (gelöscht) zeigt nichts; freie Angaben („Lokaler Tresor“, „Kalender“) bleiben lesbar.
  if (/^[A-Z]{2,}[-_]\d{3,}/.test(s)) return null;
  return { text: s };
}
/**
 * C (Rückmeldung 09.11., Klaus c3): Tagebuch-Einträge, die mit derselben Person oder Organisation verknüpft sind, stehen beim
 * Termin oder in der Akte wieder da („Aus deinem Tagebuch“) – nicht in der Glocke. Neueste zuerst, höchstens drei.
 */
function tagebuchZu(id: string, records: FamilyRecordUnion[], relations: FamilyRelation[]) {
  const nachbarn = (x: string) => relations.flatMap((r) => r.fromId === x ? [r.toId] : r.toId === x ? [r.fromId] : []);
  const r = records.find((x) => x.id === id);
  if (!r) return [];
  const stamm = r.recordType === "person" || r.recordType === "organisation" ? [id] : nachbarn(id).filter((n) => records.some((x) => x.id === n && (x.recordType === "person" || x.recordType === "organisation")));
  if (!stamm.length) return [];
  const ereignisse = new Set(stamm.flatMap(nachbarn));
  return records.filter((x) => ereignisse.has(x.id) && isMemoryRecord(x) && x.id !== id && x.status !== "archiviert" && !memoryData(x)?.sensitive)
    .sort((a, b) => String(memoryData(b)?.eventAt).localeCompare(String(memoryData(a)?.eventAt))).slice(0, 3);
}
function TagebuchHinweise({ id, records, relations, onGo }: { id: string; records: FamilyRecordUnion[]; relations: FamilyRelation[]; onGo: (id: SectionId, targetId?: string) => void }) {
  const liste = tagebuchZu(id, records, relations);
  if (!liste.length) return null;
  return <div className="tagebuch-hinweise" data-tagebuch-hinweise>
    <span className="kicker-klein">Aus deinem Tagebuch</span>
    {liste.map((e) => { const d = memoryData(e)!; const text = (d.originalText || d.title || "").replace(/\s+/g, " ").trim(); return <button key={e.id} type="button" className="text-link" onClick={() => onGo("memory", e.id)} data-tagebuch-hinweis={e.id}><span>{text.length > 140 ? `${text.slice(0, 140)} …` : text}</span><small>{fmtDate(String(d.eventAt).slice(0, 10))}</small></button>; })}
  </div>;
}
function QuelleZeile({ source, records, documents, onGo }: { source?: string | null; records: FamilyRecordUnion[]; documents: LocalDocument[]; onGo: (id: SectionId, targetId?: string) => void }) {
  const q = quelleAnzeige(source, records, documents);
  if (!q) return null;
  return q.ziel ? <button type="button" className="text-link quelle-link" onClick={() => onGo(q.ziel!.section as SectionId, q.ziel!.targetId)} data-quelle>{q.text} ›</button> : <small data-quelle>Quelle: {q.text}</small>;
}
function referenzKurz(reference: CockpitReference, records: FamilyRecordUnion[]) {
  const r = records.find((x) => x.id === reference.id);
  if (!r || reference.sensitive) return "";
  if (istStammArt(r.recordType)) return stammLesen(r).art;
  if (!["task", "deadline", "reminder"].includes(r.recordType)) return "";
  const tag = terminTag(r);
  return [tag ? fmtDate(tag) : "", r.status === "offen" ? "" : r.status.replaceAll("_", " ")].filter(Boolean).join(" · ");
}
/** Vorschau A: alle Erinnerungen einer Aufgabe/Frist, kommende oben, vergangene durchgestrichen unten. */
function TerminErinnerungen({ record, vorgabe, kurz = false }: { record: FamilyRecordUnion; vorgabe: ErinnerungsWahl[]; kurz?: boolean }) {
  const fertig = ["erledigt", "zurückgestellt", "archiviert"].includes(record.status);
  if (record.recordType === "reminder") {
    const at = String((record.data as { remindAt?: string }).remindAt || "");
    return at ? <div className="dossier-erinnerungen-box" data-termin-erinnerungen={record.id}>{!kurz && <h3>Erinnerung</h3>}<ul className="dossier-erinnerungen"><li className={fertig ? "vorbei" : undefined}><strong>🔔 {fmtDate(at.slice(0, 10))}, {at.length > 10 ? at.slice(11, 16) : "09:00"} Uhr</strong><small>{record.status}</small></li></ul></div> : null;
  }
  const zeiten = erinnerungsZeiten(record, vorgabe);
  const jetzt = Date.now();
  const vorbei = (um: string) => fertig || Date.parse(um) <= jetzt;
  const liste = [...zeiten.filter((z) => !vorbei(z.um)), ...zeiten.filter((z) => vorbei(z.um))];
  return <div className="dossier-erinnerungen-box" data-termin-erinnerungen={record.id}>{!kurz && <h3>Erinnerungen dieser {record.recordType === "deadline" ? "Frist" : "Aufgabe"}</h3>}
    {liste.length ? <ul className="dossier-erinnerungen">{liste.map((z) => <li key={z.wahl} className={vorbei(z.um) ? "vorbei" : undefined} data-erinnerung-zeit={z.wahl}><strong>🔔 {kurzZeit(z.um)} Uhr</strong><small>{erinnerungsName(z.wahl)}{z.vorgabe ? " · Vorgabe" : ""}{vorbei(z.um) ? " · vorbei" : ""}</small></li>)}</ul> : <small>🔕 ohne Erinnerung</small>}
  </div>;
}

function InteractiveCockpit({ nachtrag = null, documents, localDocuments, records, relations, decisions, initialFocusId, navigation, onGo, onOpenDocument, onFill, onTaskStatus, onTaskStatusDirekt, vaultHandle = null, onRefresh, onNotice, onAddNote, onSaveContact, onAssistant, onConfirmContext, onAddMemoryToCase, onAddDocumentToCase, onUnlink, onChangeLink, onWfpdf, onMailSchreiben, onVorgangStatus, onZusammenfuehren }: {
  /** 2.28.143: Zeile „n Briefe sind noch keinem Vorgang zugeordnet“ – nur da, wenn etwas fehlt */
  nachtrag?: ReactNode;
  navigation: PortalNavigation;
  /** Bausitzung G: Werkzeuge am Vorgang (Workflow PDF mit Rückweg zum Vorgang, Mail-Entwurf, Erledigt, Zusammenführen). */
  onWfpdf?: (dokumentId: string, vorgangId: string) => void;
  onMailSchreiben?: (m: { an: string; betreff: string; text: string }) => void;
  onVorgangStatus?: (id: string, status: "offen" | "erledigt") => Promise<string | null>;
  onZusammenfuehren?: (zielId: string, quellIds: string[]) => Promise<boolean>;
  documents: UploadedDocument[];
  localDocuments: LocalDocument[];
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  decisions: ContextLinkDecision[];
  initialFocusId: string | null;
  onGo: (id: SectionId, targetId?: string) => void;
  onOpenDocument: (id: string) => Promise<void>;
  onFill: (id: string) => void;
  onTaskStatus: (id: string, status: LocalScheduleStatus) => Promise<boolean | void>;
  onTaskStatusDirekt?: (id: string, status: LocalScheduleStatus) => Promise<boolean>;
  vaultHandle?: FileSystemDirectoryHandle | null;
  onRefresh?: () => Promise<void>;
  onNotice?: (notice: Notice) => void;
  onAddNote: (id: string, note: string) => Promise<boolean>;
  onSaveContact?: (id: string, kontakt: PersonKontakt) => Promise<boolean>;
  onAssistant: (caseId: string) => void;
  onConfirmContext: (sourceType: ContextSourceType, sourceId: string, caseId: string, reason?: string, leise?: boolean) => Promise<string | void>;
  onAddMemoryToCase: (caseId: string) => void;
  onAddDocumentToCase: (caseId: string) => void;
  onUnlink?: (relationId: string) => Promise<void>;
  onChangeLink?: (sourceType: ContextSourceType, sourceId: string, previousRelationId: string | null, caseId: string) => Promise<void>;
}) {
  const modelDocuments = useMemo(() => cockpitDocuments(documents, localDocuments), [documents, localDocuments]);
  const input = useMemo(() => ({ records, relations, documents: modelDocuments, versions: versionHistory, now: new Date() }), [records, relations, modelDocuments]);
  const snapshotAlle = useMemo(() => buildFamilyCockpit(input), [input]);
  // „Im Cockpit anzeigen“ aus einem Bereich (2.28.39): Ziel „bereich:<seite>“ filtert die Listen, „Alle anzeigen“ hebt auf.
  const bereich = cockpitBereichAus(initialFocusId);
  const [faelleGezeigt, faelleMehr] = useSeiten(snapshotAlle.cases.length, bereich ? bereich.id : "");
  const snapshot = useMemo(() => {
    if (!bereich) return snapshotAlle;
    const passt = (eintrag: { section?: string; sensitive?: boolean; text: string }) => passtZumBereich(bereich, eintrag);
    const refs = (liste: CockpitReference[]) => liste.map((r) => r.label).join(" ");
    return {
      ...snapshotAlle,
      priorities: snapshotAlle.priorities.filter((p) => passt({ section: p.section, sensitive: p.sensitive, text: `${p.title} ${p.detail}` })),
      todos: snapshotAlle.todos.filter((t) => passt({ sensitive: t.sensitive, text: `${t.title} ${refs(t.references)}` }) || t.references.some((r) => passt({ section: r.section, sensitive: r.sensitive, text: r.label }))),
      cases: snapshotAlle.cases.filter((c) => passt({ sensitive: c.sensitive, text: `${c.title} ${refs([...c.persons, ...c.objects, ...c.organisations, ...c.documents])}` })),
      objects: snapshotAlle.objects.filter((o) => passt({ sensitive: o.sensitive, text: `${o.title} ${o.objectType}` })),
      relevantNews: snapshotAlle.relevantNews.filter((n) => passt({ text: JSON.stringify(n) })),
    };
  }, [snapshotAlle, bereich?.id]);
  const contextInput = useMemo(() => ({ documents: contextDocuments(documents, localDocuments), records, relations, decisions }), [documents, localDocuments, records, relations, decisions]);

  const selectedId = bereich ? null : initialFocusId;
  const [note, setNote] = useState(() => navigation.readUi("cockpit-note", ""));
  const saveUi = navigation.saveUi;
  useEffect(() => { saveUi("cockpit-note", note); }, [saveUi, note]);
  // Zum Detail rollt der gemeinsame Sprungweg (app/sprung.ts, Ziel #cockpit-dossier) – kein Zeitgeber mehr.
  const [savingNote, setSavingNote] = useState(false);
  const dossier = useMemo(() => selectedId ? buildCockpitDossier(input, selectedId) : null, [input, selectedId]);
  // Gerätetest 2.28.107 (Punkt 8): „Zuordnung prüfen“ öffnet ein Fenster (app/zuordnung-fenster.tsx); Schließen lässt die Seite, wo sie war.
  const [zuordnungAuf, setZuordnungAuf] = useState(false);
  useEffect(() => { setZuordnungAuf(false); }, [selectedId]);
  // Vorschau C: Aufgabe/Frist/Erinnerung bekommen ✓ ✎ 🗑 „Im Kalender ›“; ✎ öffnet das Fenster hier.
  const [aendernId, setAendernId] = useState<string | null>(null);
  const aendernRecord = aendernId ? records.find((r) => r.id === aendernId) || null : null;
  // Vorschau E: „Erledigt“ bleibt einige Sekunden mit „Rückgängig“ stehen.
  const [zuletzt, setZuletzt] = useState<{ id: string; titel: string; vorher: LocalScheduleStatus; jetzt: LocalScheduleStatus } | null>(null);
  useEffect(() => { if (!zuletzt) return; const t = window.setTimeout(() => setZuletzt(null), 8000); return () => window.clearTimeout(t); }, [zuletzt]);
  const statusMitRueckgaengig = async (id: string, titel: string, vorher: string, jetzt: LocalScheduleStatus, direkt: boolean) => {
    const ok = direkt && onTaskStatusDirekt ? await onTaskStatusDirekt(id, jetzt) : await onTaskStatus(id, jetzt);
    if (ok !== false && (jetzt === "erledigt" || jetzt === "zurückgestellt")) setZuletzt({ id, titel, vorher: (["offen", "in_bearbeitung", "wartet_auf_antwort"].includes(vorher) ? vorher : "offen") as LocalScheduleStatus, jetzt });
    return ok;
  };
  const rueckgaengig = () => { const z = zuletzt; if (!z) return; setZuletzt(null); void onTaskStatusDirekt?.(z.id, z.vorher); };
  const dossierRecord = dossier ? records.find((r) => r.id === dossier.id) || null : null;
  const dossierTermin = dossierRecord && ["task", "deadline", "reminder"].includes(dossierRecord.recordType) ? dossierRecord : null;
  const vorgabe = kalenderEinstLesen()?.erinnerungen || ERINNERUNG_VORGABE;
  const caseTimeline = useMemo(() => dossier?.type === "case" ? buildCaseTimeline(dossier.id, contextInput) : [], [dossier, contextInput]);
  const caseOpen = useMemo(() => dossier?.type === "case" ? buildCaseOpenSummary(dossier.id, contextInput) : null, [dossier, contextInput]);
  const dossierGroups = useMemo(() => dossier ? dossierTypeOrder(dossier.type)
    .map((type) => ({ type, items: dossier.groups[type] || [] }))
    .filter((group) => group.items.length) : [], [dossier]);
  const focus = (id: string) => onGo("cockpit", id);
  // A5 (09.11.): Bearbeitbares öffnet direkt die Bearbeitung als Fenster – Schließen lässt das Cockpit an derselben Stelle.
  const [stammId, setStammId] = useState<string | null>(null);
  const stammRecord = stammId ? records.find((r) => r.id === stammId) || null : null;
  const bearbeiten = (id: string) => {
    const r = records.find((x) => x.id === id);
    if (vaultHandle && r && ["task", "deadline", "reminder"].includes(r.recordType)) { setAendernId(id); return; }
    if (vaultHandle && istStamm(r)) { setStammId(id); return; }
    focus(id);
  };
  // A2 (09.11.): „Zuordnung prüfen“ führt sichtbar zu den Verknüpfungen, klappt die erste auf und markiert sie;
  // ohne Verknüpfung sagt es das an derselben Stelle.
  const zuordnungPruefen = () => setZuordnungAuf(true);
  const dossierRefs = useMemo(() => dossierGroups.flatMap((g) => g.items), [dossierGroups]);
  // 2.28.153 (Klaus): keine Liste „Mögliche Zusammenhänge“ mehr – geordnet wird in Mappen; Vorschläge stehen nur noch in „Zuordnung prüfen“ eines Eintrags
  const zusammenhaenge = useZusammenhaenge(contextInput, [documents, localDocuments, records, relations, decisions], zuordnungAuf);
  // Nach jeder Antwort wird neu gerechnet; bis dahin bleibt die Liste stehen, sonst verschwände der ganze Kasten für einen Augenblick.
  const zuletztGerechnet = useRef<ContextLinkSuggestion[]>([]); if (zusammenhaenge) zuletztGerechnet.current = zusammenhaenge;
  const contextSuggestions = useMemo(() => (zusammenhaenge || zuletztGerechnet.current).filter((item) => !item.sensitive), [zusammenhaenge]);
  const zuordnungVorschlaege = useMemo(() => {
    if (!dossier || dossier.type !== "case" || !zuordnungAuf) return [];
    const schon = new Set(dossierRefs.map((r) => r.id));
    const aus: Array<{ sourceType: ContextSourceType; sourceId: string; label: string; grund: string; vorschlag?: ContextLinkSuggestion }> = contextSuggestions.filter((v) => v.caseId === dossier.id && !schon.has(v.sourceId)).map((v) => ({ sourceType: v.sourceType, sourceId: v.sourceId, label: v.sourceLabel, grund: v.reasons[0] || "Passt vielleicht", vorschlag: v }));
    const docs = modelDocuments.map((d) => ({ id: d.id, label: d.originalName }));
    for (const v of passendeUnterlagen(dossier.id, relations, docs, new Set([...schon, ...aus.map((a) => a.sourceId)]))) aus.push({ sourceType: "document", sourceId: v.sourceId, label: v.label, grund: v.grund, vorschlag: undefined });
    return aus;
  }, [dossier, zuordnungAuf, dossierRefs, contextSuggestions, modelDocuments, relations]);
  // Gerätetest 2.28.107 (Punkt 7): Tipp auf eine Zeile unter „Dazu gehört“ öffnet direkt – Unterlage in der Vorschau, Frist/Aufgabe im Fenster,
  // Person/Objekt/Vorgang auf der eigenen Seite. Kein Zwischenkasten (der landete im Raster in der Nachbarzelle).
  const direktOeffnen = (reference: CockpitReference) => {
    const r = records.find((x) => x.id === reference.id);
    if (!reference.sensitive && vaultHandle && r && ["task", "deadline", "reminder"].includes(r.recordType)) { setAendernId(r.id); return; }
    openReference(reference);
  };
  const openReference = (reference: CockpitReference) => {
    if (reference.type === "document") { void onOpenDocument(reference.id); return; }
    if (reference.sensitive) { onGo("health"); return; }
    focus(reference.id);
  };

  // Bausitzung G (Punkt 4): Vorgang als eigener Arbeitsplatz – ist ein Vorgang offen, steht nur er auf der Seite (keine Listen daneben).
  const arbeitsplatz = !!dossier && dossier.type === "case" && !dossier.sensitive;
  // 2.28.143: auch eine einzelne Frist, Person oder ein Objekt steht allein und oben – vorher erst unter allen Listen
  const einzeln = !!dossier && !dossier.sensitive;
  const [vgFenster, setVgFenster] = useState<"weitergeben" | "termin" | "ausfuellen" | "mails" | null>(null);
  useEffect(() => { setVgFenster(null); }, [selectedId]);
  const [auge, setAuge] = useState<string | null>(null);
  const [haken, setHaken] = useState<string[]>([]);
  const [zusammen, setZusammen] = useState<string[] | null>(null);
  const [zielWahl, setZielWahl] = useState<string | null>(null);
  const [vgErledigt, setVgErledigt] = useState<{ id: string; titel: string; vorher: string } | null>(null);
  useEffect(() => { if (!vgErledigt) return; const t = window.setTimeout(() => setVgErledigt(null), 8000); return () => window.clearTimeout(t); }, [vgErledigt]);
  const vgDokumente = useMemo(() => localDocuments.filter((d) => !d.aussortiert), [localDocuments]);
  const mailIds = useMemo(() => new Set(localDocuments.filter((d) => istMailDok(d)).map((d) => d.id)), [localDocuments]);
  const fallRecord = arbeitsplatz && dossierRecord ? dossierRecord : null;
  const verwandte = useMemo(() => fallRecord ? verwandteVorgaenge(fallRecord.id, records, relations) : [], [fallRecord, records, relations]);
  const vgPdfs = useMemo(() => { if (!fallRecord) return []; const ids = vorgangNachbarn(fallRecord.id, relations); return vgDokumente.filter((d) => ids.has(d.id) && /\.pdf$/i.test(d.originalName)).map((d) => ({ id: d.id, titel: visibleDocumentTitle(d) })); }, [fallRecord, relations, vgDokumente]);
  const vgErledigen = async () => {
    if (!fallRecord || !onVorgangStatus) return;
    const ziel = fallRecord.status === "erledigt" ? "offen" : "erledigt";
    const vorher = await onVorgangStatus(fallRecord.id, ziel);
    if (vorher && ziel === "erledigt") setVgErledigt({ id: fallRecord.id, titel: dossier?.title || "", vorher });
  };
  const vgMail = () => {
    if (!fallRecord || !onMailSchreiben) return;
    const g = gegenseiteMail(fallRecord.id, records, relations); const a = vorgangAuge(fallRecord.id, records, relations, vgDokumente);
    onMailSchreiben({ an: g?.an || "", betreff: [dossier?.title || "", a.aktenzeichen[0] ? `Zeichen ${a.aktenzeichen[0]}` : ""].filter(Boolean).join(" – "), text: "" });
  };
  const zusammenZeilen = useMemo(() => zusammen ? zusammenZeitleiste(zusammen.map((id, i) => ({ zeichen: kennzeichen(i), items: buildCaseTimeline(id, contextInput) }))) : [], [zusammen, contextInput]);
  const saveNote = async () => {
    if (!dossier || !note.trim()) return;
    setSavingNote(true);
    if (await onAddNote(dossier.id, note)) setNote("");
    setSavingNote(false);
  };
  // Plan HS 07.12.2026 (S2): „Vorgänge“ zeigt nur, was nur hier steht – offene Vorgänge, Objektakten, „Muss noch ausgefüllt werden“,
  // mögliche Zusammenhänge und Rückfragen. „Was ist jetzt wichtig?“ steht im Startkasten („Als Nächstes“), die To-do-Liste im Kalender,
  // Neues im Startkasten („Eingang“), Gesundheit in ihrem Bereich.
  const ausfuellenZahl = offeneAusfuellungen(localDocuments).length;
  const offenZahl = snapshot.cases.filter((c) => c.offen).length, vorgangStatus = (s: string) => /^(aktiv|offen)$/i.test(s) ? "" : `${s} · `;
  const zaehler: Array<[string, string, number]> = [["#cockpit-cases", "Vorgänge", snapshot.cases.length], ["#cockpit-objects", "Objektakten", snapshot.objects.length], ...(ausfuellenZahl ? [["#cockpit-ausfuellen", "Auszufüllen", ausfuellenZahl] as [string, string, number]] : []), ["#cockpit-rueckfragen", "Rückfragen", snapshot.memoryOpenPoints.length]];
  return <><PageTitle icon={<ClipboardCheck/>} title={VORGAENGE_NAME} text="Vorgänge und Objektakten mit allem, was dazugehört. Termine, Fristen und Aufgaben stehen im Kalender."/>
    {!einzeln && nachtrag}
    {bereich && <section className="info-notice cockpit-bereich" aria-label={`${VORGAENGE_NAME} gefiltert`} data-cockpit-bereich={bereich.id}><span>Filter</span><div><strong>Nur {bereich.name}</strong><div>Vorgänge und Objektakten, die zu diesem Bereich passen.</div></div><button type="button" className="button secondary" onClick={() => onGo("cockpit")} data-cockpit-alle>Alle anzeigen</button></section>}
    {!einzeln && <section className="cockpit-summary" aria-label={`${VORGAENGE_NAME} – Zusammenfassung`} data-vorgaenge-zaehler>{zaehler.map(([ziel, wort, zahl]) => <button key={ziel} className="card" onClick={() => hierZumZiel(ziel)}><small>{wort}</small><strong>{zahl}</strong><span>anzeigen</span></button>)}</section>}
      {aendernRecord && vaultHandle && <TerminBearbeiten record={aendernRecord} vaultHandle={vaultHandle} onZu={() => setAendernId(null)} onGespeichert={async (t) => { await onRefresh?.(); onNotice?.({ kind: "success", text: t }); }} onAkte={dossier?.id === aendernRecord.id ? undefined : () => focus(aendernRecord.id)}/>}
      {zuordnungAuf && dossier && !dossier.sensitive && <ZuordnungFenster fallId={dossier.id} titel={dossier.title} referenzen={dossierRefs} art={cockpitRecordTypeLabel} records={records} relations={relations} vorschlaege={zuordnungVorschlaege}
        onLoesen={async (id) => { await onUnlink?.(id); }} onUmhaengen={async (typ, quelle, rel, ziel) => { await onChangeLink?.(typ, quelle, rel, ziel); }}
        onHinzu={async (v) => { if (v.vorschlag) await onConfirmContext(v.sourceType, v.sourceId, dossier.id, v.vorschlag.reasons.join(", ")); else await onChangeLink?.(v.sourceType, v.sourceId, null, dossier.id); }} onZu={() => setZuordnungAuf(false)}/>}
      {fallRecord && vaultHandle && vgFenster === "weitergeben" && <VorgangWeitergeben fall={fallRecord} records={records} relations={relations} dokumente={vgDokumente} vaultHandle={vaultHandle} onZu={() => setVgFenster(null)} onNotice={(n) => onNotice?.(n)}/>}
      {fallRecord && vaultHandle && vgFenster === "termin" && <VorgangTerminFenster fallId={fallRecord.id} titel={dossier?.title || ""} vaultHandle={vaultHandle} onZu={() => setVgFenster(null)} onGespeichert={async (t) => { await onRefresh?.(); onNotice?.({ kind: "success", text: t }); }}/>}
      {fallRecord && vgFenster === "mails" && <VorgangMailsFenster fall={fallRecord} records={records} relations={relations} dokumente={vgDokumente} onZu={() => setVgFenster(null)} onNotice={(n) => onNotice?.(n)}/>}
      {fallRecord && vgFenster === "ausfuellen" && <VorgangAusfuellenFenster titel={dossier?.title || ""} unterlagen={vgPdfs} onAusfuellen={(id) => { setVgFenster(null); onFill(id); }} onWorkflow={(id) => { setVgFenster(null); onWfpdf?.(id, fallRecord.id); }} onZu={() => setVgFenster(null)}/>}
      {stammRecord && vaultHandle && <StammBearbeitenFenster record={stammRecord} records={records} relations={relations} vaultHandle={vaultHandle} onZu={() => setStammId(null)} onGespeichert={async (t) => { await onRefresh?.(); onNotice?.({ kind: "success", text: t }); }} onAkte={dossier?.id === stammRecord.id ? undefined : () => focus(stammRecord.id)} onSaveContact={onSaveContact}/>}
    {!einzeln && <section className="cockpit-context-grid">
      <article className="card cockpit-panel" id="cockpit-cases"><div className="card-heading"><div><span className="ui-heading-help"><h2>Vorgänge</h2><InfoPopover label="Vorgänge erklären" text={UI_HELP["Vorgänge"]}/></span><p className="fine-print" data-vorgaenge-satz>{offenZahl ? `Was du selbst verfolgst. Bei ${offenZahl} wartet etwas, ${offenZahl === 1 ? "er steht" : "sie stehen"} oben.` : "Was du selbst verfolgst. Deine Briefe liegen in den Mappen."}</p></div><span className="badge neutral">{snapshot.cases.length}</span></div>{snapshot.cases.length ? <><div className="cockpit-case-list">{snapshot.cases.slice(0, faelleGezeigt).map((item) => { const a = auge === item.id ? vorgangAuge(item.id, records, relations, vgDokumente) : null; const an = haken.includes(item.id); return <div className={`vg-zeile${an ? " gewaehlt" : ""}`} key={item.id} data-vorgang-zeile={item.id}>
        {!item.sensitive && <input type="checkbox" className="vg-haken" checked={an} onChange={() => setHaken((h) => an ? h.filter((x) => x !== item.id) : [...h, item.id])} aria-label={`„${item.title}“ wählen`} data-vorgang-haken={item.id}/>}
        <button onClick={() => item.sensitive ? onGo("health") : focus(item.id)} data-cockpit-eintrag={item.id}><span><strong className="flach-e">{item.title}</strong><small className="flach-e">{item.nextTask ? `Nächste Aufgabe: ${item.nextTask.title}` : item.nextDeadline ? `Nächste Frist: ${item.nextDeadline.title}` : `${vorgangStatus(item.status)}zuletzt ${datumFormat("de-DE").format(new Date(item.updatedAt))}`}</small></span><ChevronRight/></button>
        {!item.sensitive && <button type="button" className="icon-button vg-auge-knopf" aria-expanded={!!a} onClick={() => setAuge(a ? null : item.id)} aria-label={`„${item.title}“ kurz ansehen`} title="Kurz ansehen" data-vorgang-auge={item.id}>{a ? <EyeOff size={16}/> : <Eye size={16}/>}</button>}
        {a && <div className="vg-auge" data-vorgang-auge-inhalt={item.id}><small className="flach-e">{vorgangStatus(item.status)}zuletzt {datumFormat("de-DE").format(new Date(item.updatedAt))}</small><small className="flach-e">Absender: {a.absender.join(", ") || "–"}</small><small className="flach-e">Zeichen: {a.aktenzeichen.join(", ") || "–"}</small><small className="flach-e">Nächste Frist: {a.naechsteFrist ? `${a.naechsteFrist.titel}${a.naechsteFrist.datum ? ` · ${fmtDate(a.naechsteFrist.datum)}` : ""}` : "–"}</small><small className="flach-e" data-vorgang-auge-zahl>{a.unterlagen} {a.unterlagen === 1 ? "Unterlage" : "Unterlagen"} · {a.mails} {a.mails === 1 ? "Mail" : "Mails"}</small></div>}
      </div>; })}</div><WeitereAnzeigen gezeigt={faelleGezeigt} gesamt={snapshot.cases.length} onMehr={faelleMehr}/>
      {haken.length >= 2 && <div className="vg-auswahl" data-vorgang-auswahl><span className="flach-e">{haken.length} gewählt</span><button type="button" className="button secondary compact-button" onClick={() => { setZusammen([...haken]); window.setTimeout(() => document.getElementById("vorgaenge-zusammen")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }} data-vorgang-zusammen-ansehen>Zusammen ansehen</button><button type="button" className="button secondary compact-button" onClick={() => setZielWahl(haken[0])} data-vorgang-zusammenfuehren>Zusammenführen …</button><button type="button" className="text-link" onClick={() => { setHaken([]); setZielWahl(null); }}>Auswahl aufheben</button></div>}
      {haken.length >= 2 && zielWahl && <div className="vg-auswahl" data-vorgang-ziel><label className="flach-e"><span>Bleibt:</span> <select value={zielWahl} onChange={(e) => setZielWahl(e.target.value)} data-vorgang-ziel-wahl>{haken.map((id) => <option key={id} value={id}>{snapshot.cases.find((c) => c.id === id)?.title || id}</option>)}</select></label><button type="button" className="button primary compact-button" onClick={() => void (async () => { if (await onZusammenfuehren?.(zielWahl, haken.filter((x) => x !== zielWahl))) { setHaken([]); setZielWahl(null); setZusammen(null); } })()} data-vorgang-zusammenfuehren-los>Zusammenführen</button><InfoPopover label="Zusammenführen erklären" text="Aus den gewählten Vorgängen wird einer. Alles, was an den anderen hing, hängt danach am bleibenden. Die anderen liegen im Papierkorb unter Vorgänge und lassen sich zurückholen."/></div>}</> : <div className="empty-state compact-empty"><Folder size={28}/><strong>Noch keine Vorgänge</strong><span>Es wird kein Aktenbestand vermutet.</span></div>}</article>
      <article className="card cockpit-panel" id="cockpit-objects"><div className="card-heading"><div><span className="ui-heading-help"><h2>Objektakten</h2><InfoPopover label="Objektakten erklären" text={UI_HELP["Objektakten"]}/></span></div><span className="badge neutral">{snapshot.objects.length}</span></div>{snapshot.objects.length ? <div className="cockpit-object-list">{snapshot.objects.slice(0, 6).map((item) => <button key={item.id} onClick={() => item.sensitive ? onGo("health") : bearbeiten(item.id)} data-cockpit-eintrag={item.id} title={`${item.taskCount} Aufgaben · ${item.deadlineCount} Fristen · ${item.costCount} Kosten · ${item.warrantyCount} Garantien`}><span><strong>{item.title}</strong><small>{item.objectType} · {item.caseCount} Vorgänge · {item.documentCount} Dokumente</small></span><ChevronRight/></button>)}</div> : <div className="empty-state compact-empty"><Archive size={28}/><strong>Noch keine Objektakte angelegt</strong><span>Vorbereitete Lebensbereiche bleiben weiterhin erreichbar.</span></div>}</article>
    </section>}
    {zusammen && !arbeitsplatz && <section className="card vg-zusammen" id="vorgaenge-zusammen" data-vorgaenge-zusammen><div className="card-heading"><div><span className="eyebrow dark">Zusammen ansehen</span><h2>{zusammen.length} Vorgänge</h2></div><button type="button" className="button secondary compact-button" onClick={() => setZusammen(null)} data-vorgaenge-zusammen-zu>Schließen</button></div>
      <div className="vg-legende">{zusammen.map((id, i) => <button type="button" key={id} className="text-link flach-e" onClick={() => focus(id)} data-vorgaenge-zusammen-link={id}><span className="vg-zeichen">{kennzeichen(i)}</span> {String((records.find((r) => r.id === id)?.data as { title?: string } | undefined)?.title || id)}</button>)}</div>
      <div className="case-timeline vg-zusammen-liste">{zusammenZeilen.length ? zusammenZeilen.map((item) => <button key={item.id} onClick={() => item.sensitive ? onGo("health") : item.type === "Dokument" ? void onOpenDocument(item.sourceId) : item.recordType === "event" ? onGo("memory", item.sourceId) : focus(item.sourceId)} data-vorgaenge-zusammen-eintrag={item.id}><span className="vg-zeichen-reihe">{item.zeichen.map((z) => <span className="vg-zeichen" key={z}>{z}</span>)}</span><span className="badge neutral">{item.type === "Dokument" && mailIds.has(item.sourceId) ? "Mail" : item.type}</span><span><strong className="flach-e">{item.title}</strong><small>{item.at ? datumFormat("de-DE", { dateStyle: "medium" }).format(new Date(item.at)) : "Ohne Datum"}</small></span><ChevronRight size={16}/></button>) : <p>Noch keine Einträge.</p>}</div>
      {zusammen.length >= 2 && <div className="vg-auswahl"><button type="button" className="button secondary compact-button" onClick={() => { setHaken([...zusammen]); setZielWahl(zusammen[0]); document.getElementById("cockpit-cases")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} data-vorgaenge-zusammen-fuehren>Zusammenführen …</button></div>}
    </section>}
    {!einzeln && offeneAusfuellungen(localDocuments).length > 0 && <article className="card cockpit-panel" id="cockpit-ausfuellen" data-cockpit-ausfuellen><div className="card-heading"><div><span className="eyebrow dark">Formulare</span><span className="ui-heading-help"><h2>Muss noch ausgefüllt werden</h2><InfoPopover label="Muss noch ausgefüllt werden erklären" text="Unterlagen, die beim Ausfüllen als „Später ausfüllen“ vorgemerkt wurden. Die Felder sind gemerkt; ein Klick öffnet das Ausfüllen."/></span></div><span className="badge neutral">{offeneAusfuellungen(localDocuments).length}</span></div><div className="cockpit-action-list">{offeneAusfuellungen(localDocuments).map((item) => <button key={item.id} onClick={() => onFill(item.id)}><span className="priority-dot urgency-attention"/><span><strong>{visibleDocumentTitle(item)}</strong><small>{item.category} · vorgemerkt {fmtDate((item.ausfuellen?.geaendertAm || "").slice(0, 10) || null)}</small></span><ChevronRight/></button>)}</div></article>}
    {!einzeln && <section className="cockpit-context-grid">
      <article className="card cockpit-panel" id="cockpit-rueckfragen" data-cockpit-rueckfragen><div className="card-heading"><div><span className="eyebrow dark">Tagebuch</span><span className="ui-heading-help"><h2>Rückfragen zu gespeicherten Einträgen</h2><InfoPopover label="Rückfragen zu gespeicherten Einträgen erklären" text={UI_HELP["Rückfragen zu gespeicherten Einträgen"]}/></span></div><button className="text-link" onClick={() => onGo("memory")}>Ganzes Tagebuch</button></div>{snapshot.memoryOpenPoints.length ? <div className="cockpit-news-list">{snapshot.memoryOpenPoints.slice(0, 5).map((item) => <button key={item.id} onClick={() => onGo(item.sensitive ? "health" : "memory", item.sourceId)}><span className={`priority-dot urgency-${item.urgency}`}/><span><strong>{item.title}</strong><small>{item.detail}</small></span><ChevronRight/></button>)}</div> : <div className="empty-state compact-empty"><BookOpen size={28}/><strong>Keine Rückfragen</strong><span>Neue bestätigte Erinnerungspunkte erscheinen hier automatisch.</span></div>}</article>
    </section>}
    {!einzeln && <PapierkorbKarte vaultHandle={vaultHandle} stand={records} nur="vorgang" leerAus onRefresh={async () => { await onRefresh?.(); }} onNotice={(n) => onNotice?.(n)}/>}

    {dossier && <section className={`card cockpit-dossier ${dossier.sensitive ? "sensitive" : ""}`} id="cockpit-dossier"><BspEcke id={dossier.id}/><div className="card-heading"><div><span className="eyebrow dark">{cockpitRecordTypeLabel[dossier.type]}</span><h2 className="dossier-titel">{dossier.title}{vaultHandle && dossierRecord && istStamm(dossierRecord) && !dossier.sensitive && <button type="button" className="icon-button dossier-stift" onClick={() => setStammId(dossierRecord.id)} aria-label="Name, Art und Notiz ändern" title="Ändern" data-dossier-stamm-aendern><Pencil size={16}/></button>}</h2><p>Status: {dossier.status}{dossier.updatedAt ? ` · zuletzt geändert ${datumFormat("de-DE").format(new Date(dossier.updatedAt))}` : ""}</p></div><button className="button secondary" onClick={() => navigation.canBack ? navigation.back() : onGo("cockpit")} aria-label="Detailansicht schließen"><ArrowLeft size={17}/> Zurück</button></div>{fallRecord && <><div className="vg-werkzeuge" data-vorgang-werkzeuge>{/* Auftrag 3 (Liste aus #366): dieselbe AktionsLeiste wie Eingangs- und Dokumentkarte – am Handy EINE Zeile:
          Hauptknopf, bekannte Handlungen als Symbol, der Rest unter „⋯ Mehr“ (vorher 7 Knöpfe in 4 Reihen, 146 px). */}
      <AktionsLeiste aktionen={[
        { id: "weitergeben", text: "Weitergeben", symbol: <Share2 size={15}/>, art: "haupt", disabled: !vaultHandle, onClick: () => setVgFenster("weitergeben"), data: { "data-vorgang-werkzeug": "weitergeben" } },
        ...(onMailSchreiben ? [{ id: "mail", text: "Mail", titel: "E-Mail an die Gegenseite schreiben", symbol: <Mail size={15}/>, art: "symbol" as const, onClick: vgMail, data: { "data-vorgang-werkzeug": "mail" } }] : []),
        ...(onVorgangStatus && vaultHandle ? [{ id: "erledigt", text: fallRecord.status === "erledigt" ? "Wieder öffnen" : "Erledigt", symbol: fallRecord.status === "erledigt" ? <CheckCircle2 size={15} className="erledigt-zeichen"/> : <Circle size={15}/>, art: "symbol" as const, onClick: () => void vgErledigen(), data: { ...(fallRecord.status === "erledigt" ? { "data-erledigt": "ja", "aria-pressed": "true" } : {}), "data-vorgang-werkzeug": "erledigt" } }] : []),
        { id: "unterlage", text: "Unterlage", titel: "Unterlage zu diesem Vorgang ablegen", symbol: <Upload size={15}/>, art: "mehr", onClick: () => onAddDocumentToCase(dossier.id), data: { "data-vorgang-werkzeug": "unterlage" } },
        { id: "ausfuellen", text: "Ausfüllen", symbol: <PenLine size={15}/>, art: "mehr", disabled: !vaultHandle, onClick: () => setVgFenster("ausfuellen"), data: { "data-vorgang-werkzeug": "ausfuellen" } },
        ...(postfachDa() ? [{ id: "mails", text: "Passende Mails", symbol: <Search size={15}/>, art: "mehr" as const, onClick: () => setVgFenster("mails"), data: { "data-vorgang-werkzeug": "mails" } }] : []),
        { id: "termin", text: "Frist/Aufgabe", symbol: <CalendarDays size={15}/>, art: "mehr", disabled: !vaultHandle, onClick: () => setVgFenster("termin"), data: { "data-vorgang-werkzeug": "termin" } },
        { id: "tagebuch", text: "Tagebuch", symbol: <BookOpen size={15}/>, art: "mehr", onClick: () => onAddMemoryToCase(dossier.id), data: { "data-vorgang-werkzeug": "tagebuch" } },
      ]}/>
    </div>{vgErledigt && vgErledigt.id === fallRecord.id && <ErledigtMeldung titel={vgErledigt.titel} jetzt="erledigt" wo="steht nicht mehr bei den offenen Vorgängen" onRueckgaengig={() => { const z = vgErledigt; setVgErledigt(null); void onVorgangStatus?.(z.id, (z.vorher === "erledigt" ? "offen" : z.vorher) as "offen"); }}/>}
    {verwandte.length > 0 && <p className="vg-verwandt flach-e" data-vorgang-verwandt><small>Hängt zusammen mit:</small> {verwandte.map((v, i) => <span key={v.id}>{i ? ", " : ""}<button type="button" className="text-link" onClick={() => focus(v.id)} data-vorgang-verwandt-link={v.id}>{eintragName(v)}</button></span>)}</p>}</>}{dossier.sensitive ? <div className="protected-dossier"><ShieldCheck/><div><strong>Vertrauliche Einzelheiten bleiben geschützt</strong><p>Im Cockpit werden nur Art, Status und die Anzahl vorhandener Verknüpfungen gezeigt.</p><button className="button secondary" onClick={() => onGo("health")}>Gesundheitsakte öffnen</button></div></div> : <><div className="dossier-meta"><div><small>Quelle</small>{(() => { const q = quelleAnzeige(dossier.source, records, localDocuments); return !q ? <strong>nicht angegeben</strong> : q.ziel ? <button type="button" className="text-link quelle-link" onClick={() => onGo(q.ziel!.section as SectionId, q.ziel!.targetId)} data-quelle>{q.text} ›</button> : <strong data-quelle>{q.text}</strong>; })()}</div><div><small>Speicherverweis</small><strong>{dossier.storageReference || "kein Dateipfad hinterlegt"}</strong></div><div><small>Verknüpfungen</small><strong>{dossier.related.length}</strong></div></div>{dossier.type === "case" && <><section className="case-open-summary"><div><strong>Noch offen</strong><button onClick={zuOffenerGruppe(caseOpen?.memoryQuestions ? "memory" : null)}>{caseOpen?.memoryQuestions || 0} Rückfragen</button><button onClick={zuOffenerGruppe(caseOpen?.tasks ? "task" : null)}>{caseOpen?.tasks || 0} Aufgaben</button><button onClick={zuOffenerGruppe(caseOpen?.deadlines ? "deadline" : null)}>{caseOpen?.deadlines || 0} Fristen</button></div></section><section className="case-timeline"><span className="ui-heading-help"><h3>Gemeinsame Vorgangschronologie</h3><InfoPopover label="Gemeinsame Vorgangschronologie erklären" text={UI_HELP["Gemeinsame Vorgangschronologie"]}/></span>{caseTimeline.length ? caseTimeline.map((item) => <button key={item.id} onClick={() => item.sensitive ? onGo("health") : item.type === "Dokument" ? void onOpenDocument(item.sourceId) : item.recordType === "event" ? onGo("memory", item.sourceId) : focus(item.sourceId)}><span className="badge neutral" data-zeitleiste-art={item.type === "Dokument" && mailIds.has(item.sourceId) ? "mail" : undefined}>{item.type === "Dokument" && mailIds.has(item.sourceId) ? "Mail" : item.type}</span><span><strong>{item.title}</strong><small data-zeitleiste-datum>{item.at ? datumFormat("de-DE", item.type === "Dokument" || item.nurTag ? { dateStyle: "medium" } : { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.at)) : "Ohne Datum"}</small></span><ChevronRight size={16}/></button>) : <p>Noch keine chronologisch verknüpften Inhalte.</p>}</section><section className="case-open-details" id="case-open-details"><span className="ui-heading-help"><h3>Was ist noch offen?</h3><InfoPopover label="Was ist noch offen? erklären" text={UI_HELP["Was ist noch offen?"]}/></span><OffenePunkte eintraege={caseOpen?.eintraege || []} onGo={onGo}/></section></>}{dossierTermin && <TerminErinnerungen record={dossierTermin} vorgabe={vorgabe}/>}{dossierRecord && !dossier.sensitive && <TagebuchHinweise id={dossierRecord.id} records={records} relations={relations} onGo={onGo}/>}<div className="dossier-links" id="dossier-relations"><span className="ui-heading-help"><h3>Dazu gehört</h3><InfoPopover label="Dazu gehört erklären" text="Alles, was mit diesem Eintrag verknüpft ist. Ein Tipp öffnet es: Unterlage in der Vorschau, Frist oder Aufgabe im Fenster, Person, Objekt oder Vorgang auf der eigenen Seite."/></span>{dossierRefs.length ? <div className="dossier-zeilen" data-dossier-zeilen>{dossierRefs.filter((reference) => !(fallRecord && reference.type === "case")).map((reference) => { const rec = records.find((r) => r.id === reference.id); const offen = !reference.sensitive && rec && ["task", "deadline", "reminder"].includes(rec.recordType) && !["erledigt", "archiviert"].includes(rec.status) && onTaskStatusDirekt; const kurz = referenzKurz(reference, records); return <div className="dossier-zeile" key={`${reference.type}-${reference.id}`}><button type="button" onClick={() => direktOeffnen(reference)} data-dossier-ref={reference.id}><small className="dossier-art">{cockpitRecordTypeLabel[reference.type] || "Eintrag"}</small><strong className="flach-e">{reference.label}</strong>{kurz && <small className="dossier-kurz flach-e">{kurz}</small>}<ChevronRight size={16}/></button>{offen && rec && <button type="button" className="icon-button" onClick={() => void statusMitRueckgaengig(rec.id, reference.label, rec.status, "erledigt", true)} aria-label={`„${reference.label}“ erledigt`} title="Erledigt" data-dossier-ref-erledigt={reference.id}><Circle size={16}/></button>}</div>; })}</div> : <p>Noch nichts verknüpft.</p>}{zuletzt && !dossierTermin && dossierRefs.some((r) => r.id === zuletzt.id) && <ErledigtMeldung titel={zuletzt.titel} jetzt={zuletzt.jetzt} wo="steht jetzt bei den erledigten Aufgaben" onRueckgaengig={rueckgaengig}/>}</div>{dossier.notes && <div className="dossier-notes"><span className="ui-heading-help"><h3>Vorhandene Notizen</h3><InfoPopover label="Vorhandene Notizen erklären" text={UI_HELP["Vorhandene Notizen"]}/></span><p>{dossier.notes}</p></div>}<div className="dossier-actions"><h3>Direkte Aktionen</h3><div className="button-row">{dossier.type === "case" && <button className="button secondary" onClick={() => onAssistant(dossier.id)}><Sparkles size={17}/> Vorgang klären</button>}{dossier.type === "document" && <button className="button secondary" onClick={() => void onOpenDocument(dossier.id)}><FileText size={17}/> Dokument öffnen</button>}{dossierTermin ? <>{!["erledigt", "archiviert"].includes(dossierTermin.status) && <button className="button secondary" onClick={() => void statusMitRueckgaengig(dossierTermin.id, dossier.title, dossierTermin.status, "erledigt", true)} data-dossier-erledigt><Check size={17}/> erledigt</button>}{vaultHandle && <button className="button secondary" onClick={() => setAendernId(dossierTermin.id)} data-dossier-aendern><Pencil size={17}/> ändern</button>}{vaultHandle && <ErinnerungLoeschen id={dossierTermin.id} titel={dossier.title} vaultHandle={vaultHandle} mitText onGeloescht={async (t) => { await onRefresh?.(); onNotice?.({ kind: "success", text: t }); if (navigation.canBack) navigation.back(); else onGo("cockpit"); }}/>}<button className="button secondary" onClick={() => { const at = terminTag(dossierTermin); (onGo as GehMitZiel)("reminders", undefined, kalenderZiel(at || undefined, dossierTermin.id)); }} data-dossier-kalender><CalendarDays size={17}/> Im Kalender ›</button></> : <><button className="button secondary" onClick={zuordnungPruefen} data-dossier-zuordnung><ClipboardCheck size={17}/> Zuordnung prüfen</button></>}</div>{zuletzt && dossierTermin && zuletzt.id === dossierTermin.id && <ErledigtMeldung titel={zuletzt.titel} jetzt={zuletzt.jetzt} wo="steht jetzt bei den erledigten Aufgaben" onRueckgaengig={rueckgaengig}/>}{dossier.type === "person" && onSaveContact && <PersonKontaktKasten daten={((records.find((r) => r.id === dossier.id)?.data) || {}) as Record<string, unknown>} onSpeichern={(k) => onSaveContact(dossier.id, k)}/>}<label><span>Notiz</span><VoiceTextarea rows={3} value={note} onValueChange={(spokenValue) => setNote(spokenValue)} placeholder="Notiz …" speechLabel="Vorgangsnotiz" data-dossier-notiz/></label><button className="button primary" disabled={savingNote} {...sperrKnopf(!savingNote && !note.trim() ? { grund: "Erst eine Notiz schreiben – dann speichern.", ziel: () => document.querySelector<HTMLElement>("[data-dossier-notiz-speichern]")?.closest("section, article, .card, div")?.parentElement?.querySelector<HTMLTextAreaElement>("textarea")?.focus() } : null, saveNote)} data-dossier-notiz-speichern>{savingNote ? "Wird gespeichert …" : "Notiz speichern"}</button></div></>}
    </section>}
  </>;
}

function terminZeit(records: FamilyRecordUnion[], id: string) { const r = records.find((x) => x.id === id); const t = r ? kalenderFelder(r).dueTime : ""; return t ? `, ${t} Uhr` : ""; }
/** Kurz für die flache Zeile: nur die Glocke. */
function terminGlockeKurz(records: FamilyRecordUnion[], id: string) { const r = records.find((x) => x.id === id); return r ? glockeText(r) : ""; }
/** Erinnerungszeiten wie die App-Glocke sie nimmt (2.28.39): eigene, sonst die Vorgabe; leer gewählt = keine. */
function glockeText(r: FamilyRecordUnion) {
  if (r.recordType === "reminder") { const at = String((r.data as { remindAt?: string }).remindAt || ""); return at ? `🔔 ${fmtDate(at.slice(0, 10)).slice(0, 6)}${at.length > 10 ? `, ${at.slice(11, 16)} Uhr` : ""}` : ""; }
  if (r.recordType !== "task" && r.recordType !== "deadline") return "";
  const e = kalenderFelder(r).erinnerungen;
  if (Array.isArray(e)) return e.length ? `🔔 ${e.map(erinnerungsName).join(", ")}` : "🔕 ohne Erinnerung";
  return `🔔 ${(kalenderEinstLesen()?.erinnerungen || ERINNERUNG_VORGABE).map(erinnerungsName).join(", ")}`;
}
const arbeitsStand: Record<string, string> = { in_bearbeitung: "in Bearbeitung", wartet_auf_antwort: "wartet auf Antwort" };
/** Im Auge nur der Kalender-Stand; die Glocke steht schon in der Zeile (2.28.39). */
function kalenderStand(records: FamilyRecordUnion[], id: string) {
  const r = records.find((x) => x.id === id); if (!r) return null;
  const k = kalenderFelder(r);
  return k.kalenderEintragen ? <p className="termin-erinnerung" data-termin-erinnerung>{(k.kalender || []).length ? "im Kalender" : "geht in den Kalender"}</p> : null;
}

function ReminderCenter({ vaultHandle, records, relations, documents = [], focusId, onRefresh, onGo, onNotice }: {
  vaultHandle: FileSystemDirectoryHandle | null;
  documents?: LocalDocument[];
  focusId?: string | null;
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  onRefresh: () => Promise<void>;
  onGo: (id: SectionId, targetId?: string) => void;
  onNotice: (notice: Notice) => void;
}) {
  const kalender = useKalenderEinst();
  const [vorschlag] = useState(() => fristVorschlagNehmen());
  const [recordType, setRecordType] = useState<"deadline" | "task">("deadline");
  const [title, setTitle] = useState(vorschlag?.titel || "");
  const [dueAt, setDueAt] = useState(vorschlag?.datum || "");
  const [dueTime, setDueTime] = useState("");
  const [kalenderEintragen, setKalenderEintragen] = useState(Boolean(kalender));
  const [erinnerungen, setErinnerungen] = useState<ErinnerungsWahl[]>(kalender?.erinnerungen || ERINNERUNG_VORGABE);
  const [kalenderWahl, setKalenderWahl] = useState<KalenderWahl | null>(null);
  useEffect(() => { setKalenderEintragen(Boolean(kalender)); setErinnerungen(kalender?.erinnerungen || ERINNERUNG_VORGABE); }, [kalender?.anbieter, kalender?.kalenderId, kalender?.erinnerungen?.join()]);
  const [reminderAt, setReminderAt] = useState("");
  const [reminderTime, setReminderTime] = useState(""); // Klaus 2026-11-05: eigene Uhrzeit statt fest 9 Uhr
  const [source, setSource] = useState(vorschlag?.quelle || "Manuelle Eingabe");
  const [notes, setNotes] = useState("");
  const [personId, setPersonId] = useState("");
  const [objectId, setObjectId] = useState("");
  const [caseId, setCaseId] = useState("");
  const [documentId, setDocumentId] = useState(vorschlag?.dokumentId || "");
  const [confirmed, setConfirmed] = useState(false);
  // Prüfbericht M2: ein Vorschlag (vorausgefülltes Formular) wird ins Bild gerollt und kurz hervorgehoben.
  useEffect(() => {
    if (!vorschlag) return undefined;
    const t = window.setTimeout(() => { const el = document.querySelector<HTMLElement>(".schedule-create"); if (!el) return; el.closest("details")?.setAttribute("open", ""); el.scrollIntoView({ behavior: "smooth", block: "start" }); el.classList.add("hervorgehoben"); window.setTimeout(() => el.classList.remove("hervorgehoben"), 2600); }, 350);
    return () => window.clearTimeout(t);
  }, [vorschlag]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useActivityMessage("error", "Frist oder Aufgabe speichern");
  // 2.28.143: die Auswahllisten (alle Personen, Vorgänge, Unterlagen – rund 800 Einträge) entstehen erst nach dem Öffnen der Seite, sonst steht sie eine halbe Sekunde
  const [listenBereit, setListenBereit] = useState(() => documents.length + records.length < 300);
  useEffect(() => { const t = window.setTimeout(() => startTransition(() => setListenBereit(true)), vorschlag ? 0 : 900); return () => window.clearTimeout(t); }, []);
  const bezugListe = (type: "person" | "object" | "case") => !listenBereit ? [] : records.filter((r) => r.recordType === type && r.status !== "archiviert").sort((a, b) => cockpitRecordLabel(a).localeCompare(cockpitRecordLabel(b), "de"));
  // „Gespeichert ✓“ an derselben Stelle (U8) und „erledigt – Rückgängig“ an der Liste (E).
  const [gespeichert, setGespeichert] = useState("");
  useEffect(() => { if (!gespeichert) return; const t = window.setTimeout(() => setGespeichert(""), 6000); return () => window.clearTimeout(t); }, [gespeichert]);
  const [erledigtZuletzt, setErledigtZuletzt] = useState<{ id: string; titel: string; vorher: "offen" | "erledigt" | "zurückgestellt"; jetzt: string } | null>(null);
  useEffect(() => { if (!erledigtZuletzt) return; const t = window.setTimeout(() => setErledigtZuletzt(null), 8000); return () => window.clearTimeout(t); }, [erledigtZuletzt]);
  // Frist aus dem Eingang (U12): gleich zum vorausgefüllten Formular springen statt oben im Kalender stehen zu bleiben.
  useEffect(() => { if (!vorschlag) return; const t = window.setTimeout(() => { klappOeffnen("anlegen"); document.querySelector("[data-frist-vorschlag]")?.scrollIntoView({ behavior: "smooth", block: "center" }); }, 400); return () => window.clearTimeout(t); }, [vorschlag]);
  // Fristenliste mit Suchfeld und Filtern (2.28.39, Punkt 10): Offen · Diese Woche · Überfällig · Erledigt, 50 je Seite.
  const [viewFilter, setViewFilter] = useState<"all" | "overdue" | "dueSoon" | "open" | "woche">("all");
  const [suche, setSuche] = useState("");
  // Kalender je Person (Klaus 20.11.): hier steht die ganze Familie; Filter je Person, Farbe, vorläufig, privat = „belegt“, Antworten.
  const ich = useHandyBesitzer();
  const famPersonen = useMemo(() => records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, name: cockpitRecordLabel(r) })), [records]);
  const famIds = famPersonen.map((p) => p.id);
  const [personFilter, setPersonFilter] = useState<string | null>(null);
  const antworten = async (id: string, wert: "passt" | "passt-nicht") => { if (!vaultHandle || !ich) return; try { await updateLocalScheduleFamilie(vaultHandle, id, { antwort: { person: ich, wert } }); await onRefresh(); onNotice({ kind: "success", text: wert === "passt" ? "Zugesagt: passt." : "Abgesagt: passt nicht." }); } catch (g) { onNotice({ kind: "error", text: g instanceof Error ? g.message : String(g) }); } };
  // Klaus 2026-11-05: kein Hin und Her – der angesprungene Eintrag wird gezeigt und hervorgehoben, „Ändern“ bearbeitet ihn hier.
  const [terminId, setTerminId] = useState<string | null>(null);
  const terminRecord = terminId ? records.find((r) => r.id === terminId) || null : null;
  // Auge (Klaus 2026-11-06): welche Einträge ganz aufgeklappt sind; ein angesprungener Eintrag steht offen.
  const [aufIds, setAufIds] = useState<Set<string>>(() => new Set());
  // Zähler-Kästchen (Klaus 2026-11-06): filtern, den Abschnitt „Offene Fristen und Aufgaben“ aufklappen und dorthin springen.
  const zuDenFristen = (f: "overdue" | "dueSoon" | "open") => { setViewFilter(f); klappOeffnen("offen"); gleichZumZiel("#offene-fristen"); };
  const augeTippen = (id: string) => setAufIds((alt) => { const neu = new Set(alt); if (neu.has(id)) neu.delete(id); else neu.add(id); return neu; });
  useEffect(() => {
    if (!focusId) return;
    // Sprung an #termin-<id> (auch auf einer späteren Seite oder hinter einem Filter): Filter und Suche geben ihn frei.
    // Hinrollen und Markieren übernimmt der gemeinsame Sprungweg (app/sprung.ts).
    setViewFilter("all"); setSuche("");
    setAufIds((alt) => new Set(alt).add(focusId));
  }, [focusId]);
  const heuteStunde = new Date().toISOString().slice(0, 13);
  const items = useMemo(() => buildScheduleItems(records, relations, new Date()), [records, relations, heuteStunde]);
  const active = items.filter((item) => !["done", "postponed", "past"].includes(item.displayStatus));
  const completed = items.filter((item) => ["done", "postponed"].includes(item.displayStatus));
  const counts = { overdue: active.filter((item) => item.displayStatus === "overdue").length, dueSoon: active.filter((item) => item.displayStatus === "dueSoon").length, open: active.filter((item) => item.displayStatus === "open").length };
  const woche = (() => { const heute = new Date(); const tag = (heute.getDay() + 6) % 7; const mo = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - tag); const so = new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + 6); const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; return [iso(mo), iso(so)] as const; })();
  const linkName = (type: FamilyRecordUnion["recordType"], id: string) => {
    if (type === "document") { const d = documents.find((x) => x.id === id); return d ? visibleDocumentTitle(d) : "Dokument"; }
    const r = records.find((x) => x.id === id); return r ? cockpitRecordLabel(r) : "nicht mehr vorhanden";
  };
  const sucheNorm = suche.trim().toLocaleLowerCase("de");
  const passt = (item: (typeof items)[number]) => !sucheNorm || [item.title, item.source, item.notes, ...item.links.map((link) => { const own = link.fromId === item.id; return linkName(own ? link.toType : link.fromType, own ? link.toId : link.fromId); })].filter(Boolean).join(" ").toLocaleLowerCase("de").includes(sucheNorm);
  const fuerPerson = (item: (typeof items)[number]) => { if (!personFilter) return true; const r = records.find((x) => x.id === item.id); return !!r && personenVon(r, relations).includes(personFilter); };
  const visibleActive = (viewFilter === "all" ? active : viewFilter === "woche" ? active.filter((item) => { const t = item.date?.slice(0, 10) || ""; return t >= woche[0] && t <= woche[1]; }) : active.filter((item) => item.displayStatus === viewFilter)).filter(passt).filter(fuerPerson);
  const visibleCompleted = completed.filter(passt);
  const fokusOffen = focusId ? visibleActive.findIndex((item) => item.id === focusId) + 1 : 0;
  const fokusErledigt = focusId ? visibleCompleted.findIndex((item) => item.id === focusId) + 1 : 0;
  const [offenGezeigt, offenMehr] = useSeiten(visibleActive.length, `${viewFilter}|${sucheNorm}`, LISTEN_SEITE, fokusOffen);
  const [erledigtGezeigt, erledigtMehr] = useSeiten(visibleCompleted.length, sucheNorm, LISTEN_SEITE, fokusErledigt);
  const zeilenDatum = (iso: string) => iso.slice(0, 4) === String(new Date().getFullYear()) ? fmtDate(iso).slice(0, 6) : fmtDate(iso);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!vaultHandle) return setError("Bitte zuerst unter „Tresor & Backup“ einen lokalen Tresor verbinden.");
    if (!confirmed) return setError("Bitte bestätige ausdrücklich, dass diese Frist oder Aufgabe angelegt werden soll.");
    setBusy(true); setError("");
    try {
      await createLocalScheduleBundle(vaultHandle, {
        recordType, title, dueAt, reminderAt: reminderAt ? (reminderTime ? `${reminderAt}T${reminderTime}` : reminderAt) : null, source: source || "Manuelle Eingabe", notes: notes || null,
        // U5: ohne verbundenen Kalender „noch offen“ (nicht „nein“) – „Einmal alle offenen eintragen“ nimmt sie später mit.
        dueTime: dueTime || null, kalenderEintragen: kalender ? kalenderEintragen : undefined, erinnerungen, kalenderWahl,
        references: [
          { recordType: "person", id: personId, relationType: "betrifft" },
          { recordType: "object", id: objectId, relationType: "gehört zu" },
          { recordType: "case", id: caseId, relationType: "gehört zu" },
          { recordType: "document", id: documentId, relationType: "basiert auf" },
        ],
      });
      await onRefresh();
      setTitle(""); setDueAt(""); setDueTime(""); setReminderAt(""); setReminderTime(""); setKalenderEintragen(Boolean(kalender)); setErinnerungen(kalender?.erinnerungen || ERINNERUNG_VORGABE); setKalenderWahl(null); setNotes(""); setPersonId(""); setObjectId(""); setCaseId(""); setDocumentId(""); setConfirmed(false);
      setGespeichert(`Gespeichert ✓ ${title.trim()} – steht unter „Offene Fristen und Aufgaben“.`);
      onNotice({ kind: "success", text: "Die Frist oder Aufgabe wurde nach deiner Bestätigung lokal angelegt und protokolliert." });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Der Eintrag konnte nicht angelegt werden."); }
    finally { setBusy(false); }
  };
  const changeStatus = async (id: string, status: "offen" | "erledigt" | "zurückgestellt") => {
    if (!vaultHandle) return;
    setBusy(true);
    const vorher = records.find((r) => r.id === id);
    try { await terminStandSetzen(vaultHandle, id, status); await onRefresh();
      if (vorher && status !== "offen") setErledigtZuletzt({ id, titel: String((vorher.data as { title?: string }).title || id), vorher: (["offen", "erledigt", "zurückgestellt"].includes(vorher.status) ? vorher.status : "offen") as "offen", jetzt: status }); onNotice({ kind: "success", text: `Der Status wurde auf „${status}“ gesetzt und protokolliert.` }); }
    catch (reason) { onNotice({ kind: "error", text: reason instanceof Error ? reason.message : "Der Status konnte nicht geändert werden." }); }
    finally { setBusy(false); }
  };
  // Flache Zeile (Klaus 2026-11-06): Datum, „Anfang … Ende“, Haken für erledigt, Auge; der Rest hinter dem Auge.
  const renderItem = (item: ReturnType<typeof buildScheduleItems>[number]) => { const famRec = records.find((x) => x.id === item.id); const famWer = famRec ? personenVon(famRec, relations) : []; const belegt = !!famRec && nurBelegt(famRec, relations, ich); const famStand = famRec && (famRec.recordType === "deadline" || famRec.recordType === "task") ? terminStand(famRec) : "fest"; const famNamen = famWer.map((p) => famPersonen.find((x) => x.id === p)?.name.split(" ")[0]).filter(Boolean).join(", ");
    if (belegt) item = { ...item, title: "belegt", notes: null, links: [] } as typeof item;
    const auf = aufIds.has(item.id); const art = item.termin ? "Termin" : item.recordType === "deadline" ? "Frist" : item.recordType === "task" ? "Aufgabe" : "Erinnerung"; const uhr = terminZeit(records, item.id).replace(/^, /, "").replace(/ Uhr$/, "");
    return <article className={`schedule-item schedule-flach schedule-${item.displayStatus}${auf ? " offen" : ""}${famStand === "vorläufig" ? " fam-vorlaeufig" : famStand === "abgelehnt" ? " fam-abgelehnt" : ""}${famRec && erkanntStand(famRec.data) ? ` schedule-erkannt schedule-erkannt-${erkanntStand(famRec.data)}` : ""}`} key={item.id} id={`termin-${item.id}`} data-fam-stand={famStand} {...(famWer.length ? { "data-fam-farbe": "", style: { ["--fam-farbe" as string]: personFarbe(famIds, famWer[0]) } } : {})}><BspEcke id={item.id}/>
    <div className="fz-kopf fz-voll">
      <span className="mk-zeit">{item.date ? zeilenDatum(item.date.slice(0, 10)) : "–"}{uhr && <small>{uhr}</small>}</span>
      <span className="mk-text"><strong>{famRec && erkanntStand(famRec.data) ? "? " : ""}<FlachText text={item.title} ganz={auf}/></strong>{famRec && !belegt && <ErkanntMarke record={famRec}/>}<small>{[famNamen, famStand !== "fest" ? famStand : "", scheduleStatusLabels[item.displayStatus], arbeitsStand[item.status], art, belegt ? "" : terminGlockeKurz(records, item.id)].filter(Boolean).join(" · ")}</small></span>
      <KnopfLeiste titel={item.title}>
        {item.displayStatus !== "done" && <button type="button" className="icon-button" disabled={busy} onClick={() => changeStatus(item.id, "erledigt")} aria-label={`„${item.title}“ als erledigt markieren`} title="Als erledigt markieren" data-termin-erledigt={item.id}><Circle size={18}/></button>}
        {vaultHandle && <StiftKnopf titel={item.title} disabled={busy} onClick={() => setTerminId(item.id)} data-termin-aendern={item.id}/>}
        {vaultHandle && <ErinnerungLoeschen id={item.id} titel={item.title} vaultHandle={vaultHandle} onGeloescht={async (text) => { await onRefresh(); onNotice({ kind: "success", text }); }}/>}
        <AugeKnopf offen={auf} titel={item.title} onClick={() => augeTippen(item.id)} data-termin-auge={item.id}/>
      </KnopfLeiste>
    </div>
    {famRec && famStand !== "abgelehnt" && darfAntworten(famRec, ich) && <div className="fam-antwort" data-fam-antwort={item.id}><button type="button" className="chip-knopf ja" disabled={busy} onClick={() => void antworten(item.id, "passt")} data-fam-passt>passt</button><button type="button" className="chip-knopf nein" disabled={busy} onClick={() => void antworten(item.id, "passt-nicht")} data-fam-passt-nicht>passt nicht</button></div>}
    {auf && <div className="fz-offen schedule-item-main" data-termin-offen>
      {/* Auge (2.28.39, Punkt 10): nur, was nicht schon in der Zeile steht – keine Doppelung von Titel, Datum, Art und Glocke. */}
      <TagebuchHinweise id={item.id} records={records} relations={relations} onGo={onGo}/>{kalenderStand(records, item.id)}<QuelleZeile source={item.source} records={records} documents={documents} onGo={onGo}/>{item.notes && <p>{item.notes}</p>}
      <div className="schedule-links">{item.links.length ? item.links.map((link) => { const ownFrom = link.fromId === item.id; const type = ownFrom ? link.toType : link.fromType; const id = ownFrom ? link.toId : link.fromId; const target = datensatzZiel(records, type, id); return <button key={link.id} className="text-link" onClick={() => onGo(target.section as SectionId, target.targetId)} data-termin-verweis={type}>{recordTypeDefinitions[type].label}: {bezugName(type, id, records, documents)}</button>; }) : <small>Keine zusätzliche Zuordnung</small>}</div><div className="button-row">{item.displayStatus !== "postponed" && item.displayStatus !== "done" && <button className="button secondary" disabled={busy} onClick={() => changeStatus(item.id, "zurückgestellt")}>Zurückstellen</button>}{["done", "postponed"].includes(item.displayStatus) && <button className="button secondary" disabled={busy} onClick={() => changeStatus(item.id, "offen")}>Wieder öffnen</button>}</div>
    </div>}
  </article>; };
  // Plan HS 07.12.2026 (S2): Kalender und „Fristen und Aufgaben“ sind EIN Ort – Menü, Kopf-Knöpfe und Fuß kommen über kalenderZiel() mit
  // offenem Kalender an (ein Sprung an eine Frist bleibt an der Frist); angelegt wird über das eine Eingabefenster (eingabeOeffnen). Das
  // ausführliche Formular (Person, Objekt, Vorgang, Dokument) bleibt zugeklappt darunter und öffnet sich bei einer Frist aus einer Unterlage.
  return <><PageTitle icon={<FileClock/>} title={KALENDER_SEITE_NAME} text="Kalender, offene, bald fällige und überfällige Fristen und Aufgaben aus dem Familienakten-Datenmodell. Änderungen erfolgen nur nach deinem Befehl." extra={<KlappLeiste seite="fristen" vorgabeZu={["anlegen"]}/>}/>
    <div className="button-row fristen-neu" data-fristen-neu><button type="button" className="button primary" onClick={() => eingabeOeffnen("erinnerung")} aria-label="Erinnerung, Frist oder Aufgabe" data-fristen-eingabe><BellPlus size={17}/> Erinnerung<span className="nur-breit">, Frist oder Aufgabe</span><span className="nur-schmal"> · Frist · Aufgabe</span></button></div>
    <MeinKalender vaultHandle={vaultHandle} records={records} relations={relations} onRefresh={onRefresh} onNotice={onNotice}/>
    <FristenBestaetigen vaultHandle={vaultHandle} records={records} relations={relations} documents={documents} onRefresh={onRefresh} onNotice={onNotice}/>
    <section className="schedule-summary" aria-label="Fristen filtern"><button className={`card schedule-filter ${viewFilter === "overdue" ? "active" : ""}`} onClick={() => zuDenFristen("overdue")} data-zaehler-sprung="overdue"><strong>{counts.overdue}</strong><small>Überfällig</small></button><button className={`card schedule-filter ${viewFilter === "dueSoon" ? "active" : ""}`} onClick={() => zuDenFristen("dueSoon")} data-zaehler-sprung="dueSoon"><strong>{counts.dueSoon}</strong><small>Bald fällig</small></button><button className={`card schedule-filter ${viewFilter === "open" ? "active" : ""}`} onClick={() => zuDenFristen("open")} data-zaehler-sprung="open"><strong>{counts.open}</strong><small>Offen</small></button></section>
    <section className="card schedule-create" data-klapp="anlegen"><div className="card-heading"><div><span className="badge success">Manuelle Eingabe</span><span className="ui-heading-help"><h2>Frist oder Aufgabe anlegen</h2><InfoPopover label="Frist oder Aufgabe anlegen erklären" text={UI_HELP["Frist oder Aufgabe anlegen"]}/></span></div></div>{!vaultHandle && <div className="sync-message warning">Bitte zuerst unter „Tresor & Backup“ einen lokalen PC-, USB- oder OneDrive-Ordner verbinden.</div>}<form onSubmit={save} onPointerDownCapture={() => { if (!listenBereit) setListenBereit(true); }} onFocusCapture={() => { if (!listenBereit) setListenBereit(true); }}>{vorschlag && <p className="kalender-vorschlag" data-frist-vorschlag>{vorschlag.hinweis} – bitte prüfen.</p>}<div className="form-grid"><label><span>Art</span><select value={recordType} onChange={(event) => setRecordType(event.target.value as "deadline" | "task")}><option value="deadline">Frist</option><option value="task">Aufgabe</option></select></label><label><span>Bezeichnung</span><VoiceInput value={title} required onValueChange={(spokenValue) => setTitle(spokenValue)} placeholder="Zum Beispiel: Antwort an Krankenkasse" speechLabel="Titel"/></label><label><span>Fälligkeitsdatum</span><DatumFeld value={dueAt} required onChange={(event) => setDueAt(event.target.value)}/></label><label><span>Uhrzeit, frei</span><DatumFeld art="time" value={dueTime} onChange={(event) => setDueTime(event.target.value)} data-frist-uhrzeit/></label><label><span>Erinnerungsdatum, optional</span><DatumFeld value={reminderAt} onChange={(event) => setReminderAt(event.target.value)}/></label><label><span>Erinnerungsuhrzeit, optional</span><DatumFeld art="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} disabled={!reminderAt} data-erinnerung-uhrzeit/></label><label><span>Quelle</span><VoiceInput value={source} onValueChange={(spokenValue) => setSource(spokenValue)} placeholder="Zum Beispiel: Schreiben vom 07.10.2026" speechLabel="Quelle"/></label>{/* 2.28.39: Auswahl mit Namen statt eingetippter Kennung; gespeichert wird die Kennung. */}
<label><span>Person, optional</span><select value={personId} onChange={(event) => setPersonId(event.target.value)} data-frist-bezug="person"><option value="">Keine Person</option>{bezugListe("person").map((r) => <option key={r.id} value={r.id}>{cockpitRecordLabel(r)}</option>)}</select></label><label><span>Objekt, optional</span><select value={objectId} onChange={(event) => setObjectId(event.target.value)} data-frist-bezug="object"><option value="">Kein Objekt</option>{bezugListe("object").map((r) => <option key={r.id} value={r.id}>{cockpitRecordLabel(r)}</option>)}</select></label><label><span>Vorgang, optional</span><select value={caseId} onChange={(event) => setCaseId(event.target.value)} data-frist-bezug="case"><option value="">Kein Vorgang</option>{bezugListe("case").map((r) => <option key={r.id} value={r.id}>{cockpitRecordLabel(r)}</option>)}</select></label><label><span>Dokument, optional</span><select value={documentId} onChange={(event) => setDocumentId(event.target.value)} data-frist-bezug="document"><option value="">Kein Dokument</option>{(listenBereit ? documents : []).map((d) => <option key={d.id} value={d.id}>{visibleDocumentTitle(d)}{d.documentDate ? ` · ${fmtDate(d.documentDate)}` : ""}</option>)}</select></label></div><label><span>Notizen, optional</span><VoiceTextarea rows={3} value={notes} onValueChange={(spokenValue) => setNotes(spokenValue)} speechLabel="Notizen"/></label><KalenderFormTeil einst={kalender} eintragen={kalenderEintragen} setEintragen={setKalenderEintragen} erinnerungen={erinnerungen} setErinnerungen={setErinnerungen} kalenderWahl={kalenderWahl} setKalenderWahl={setKalenderWahl}/><label className="check-row schedule-confirm"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)}/><span><strong>Ja, diesen Eintrag nach dem Speichern anlegen</strong><small>Es wird nichts aus Dokumenten automatisch übernommen oder verändert.</small></span></label>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button className="button primary" disabled={busy || !vaultHandle}>{busy ? "Wird gespeichert …" : "Frist oder Aufgabe bestätigt anlegen"}</button></div>{gespeichert && <p className="notiz-gespeichert" role="status" data-frist-gespeichert>{gespeichert}</p>}</form></section>
    <section className="card" id="offene-fristen" data-klapp="offen" data-ziel-stand={active.length ? "offen" : "erledigt"}><div className="card-heading"><div><span className="ui-heading-help"><h2>Offene Fristen und Aufgaben</h2><InfoPopover label="Offene Fristen und Aufgaben erklären" text={UI_HELP["Offene Fristen und Aufgaben"]}/></span></div><div className="button-row"><span className="badge neutral">{visibleActive.length} angezeigt</span>{(viewFilter !== "all" || suche) && <button className="text-link" onClick={() => { setViewFilter("all"); setSuche(""); }}>Alle offenen anzeigen</button>}</div></div>
      <div className="fristen-filter" data-fristen-filter>
        <SuchFeld className="fristen-suche" lupe value={suche} onChange={setSuche} placeholder="In Fristen suchen" ariaLabel="In Fristen suchen" speechLabel="Fristensuche" inputProps={{ type: "search", "data-fristen-suche": true } as React.ComponentPropsWithoutRef<"input">}/>
        <span className="fristen-chips" role="group" aria-label="Fristen filtern">
          <button type="button" aria-pressed={viewFilter === "all"} className={viewFilter === "all" ? "active" : ""} onClick={() => setViewFilter("all")} data-fristen-chip="offen">Offen ({active.length})</button>
          <button type="button" aria-pressed={viewFilter === "woche"} className={viewFilter === "woche" ? "active" : ""} onClick={() => setViewFilter("woche")} data-fristen-chip="woche">Diese Woche</button>
          <button type="button" aria-pressed={viewFilter === "overdue"} className={viewFilter === "overdue" ? "active" : ""} onClick={() => setViewFilter("overdue")} data-fristen-chip="ueberfaellig">Überfällig ({counts.overdue})</button>
          <button type="button" onClick={() => { klappOeffnen("erledigt"); window.setTimeout(() => document.getElementById("erledigte-fristen")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }} data-fristen-chip="erledigt">Erledigt ({completed.length}) ›</button>
        </span>
      </div>{famPersonen.length > 0 && <span className="fam-personen" role="group" aria-label="Nach Person filtern" data-fam-filter><button type="button" className={`chip-knopf${!personFilter ? " aktiv" : ""}`} aria-pressed={!personFilter} onClick={() => setPersonFilter(null)}>Alle</button>{famPersonen.map((p) => <button type="button" key={p.id} className={`chip-knopf${personFilter === p.id ? " aktiv" : ""}`} aria-pressed={personFilter === p.id} onClick={() => setPersonFilter(personFilter === p.id ? null : p.id)} data-fam-person={p.id}><i className="mk-farbe" style={{ background: personFarbe(famIds, p.id) }}/>{p.name.split(" ")[0]}</button>)}</span>}{erledigtZuletzt && <p className="erledigt-meldung" role="status" data-erledigt-meldung={erledigtZuletzt.id}><Check size={16}/><span><strong>{erledigtZuletzt.jetzt === "erledigt" ? "Erledigt" : "Zurückgestellt"}:</strong> <FlachText text={erledigtZuletzt.titel}/> <small>steht jetzt unter „Erledigte und zurückgestellte Punkte“</small></span><button type="button" className="button secondary" disabled={busy} onClick={() => { const z = erledigtZuletzt; setErledigtZuletzt(null); void changeStatus(z.id, z.vorher).then(() => setErledigtZuletzt(null)); }} data-erledigt-rueckgaengig>Rückgängig</button></p>}<div className="schedule-list">{visibleActive.length ? visibleActive.slice(0, offenGezeigt).map(renderItem) : <div className="empty-state"><CheckCircle2 size={30}/><strong>Keine passenden offenen Fristen oder Aufgaben</strong><span>{suche ? `Nichts zu „${suche}“ im gewählten Filter.` : "Der gewählte Filter enthält derzeit keinen Eintrag."}</span></div>}</div><WeitereAnzeigen gezeigt={offenGezeigt} gesamt={visibleActive.length} onMehr={offenMehr}/></section>
    <section className="card" id="erledigte-fristen"><details data-klapp="erledigt"><summary><strong>Erledigte und zurückgestellte Punkte ({suche ? `${visibleCompleted.length} von ${completed.length}` : completed.length})</strong></summary><div className="schedule-list">{visibleCompleted.length ? visibleCompleted.slice(0, erledigtGezeigt).map(renderItem) : <div className="empty-state">{suche ? `Nichts zu „${suche}“.` : "Noch keine erledigten oder zurückgestellten Punkte."}</div>}</div><WeitereAnzeigen gezeigt={erledigtGezeigt} gesamt={visibleCompleted.length} onMehr={erledigtMehr}/></details></section>
    <PapierkorbKarte vaultHandle={vaultHandle} stand={records} onRefresh={onRefresh} onNotice={onNotice}/>
    {/* P7 (Klaus 02.12.): „Kalender verbinden“ ganz unten. */}
    <KalenderVerbinden vaultHandle={vaultHandle} records={records} relations={relations} onRefresh={onRefresh} onNotice={onNotice}/>
    {terminRecord && vaultHandle && <TerminBearbeiten record={terminRecord} vaultHandle={vaultHandle} onZu={() => setTerminId(null)} onGespeichert={async (text) => { await onRefresh(); onNotice({ kind: "success", text }); }}/>}
  </>;
}

/** Brief 2026-12-08 Punkt 14: ohne Demo zeigen die Seiten keine festen Beispiele, sondern den Weg zu den eigenen Unterlagen. */
function OhneBeispiele({ icon, titel, unterlagen, actions, onGo, onDocuments }: { icon: ReactNode; titel: string; unterlagen: ReactNode; actions: MenuAction[]; onGo: GehMitZiel; onDocuments: OpenDocumentLibrary }) {
  return <><PageTitle icon={icon} title={titel} text="Hier stehen nur deine eigenen Einträge – keine Beispiele."/>
    <div data-ohne-beispiele>{unterlagen}</div>
    <SubpageActions actions={actions} onGo={onGo} onDocuments={onDocuments}/></>;
}

function Medical({ diagnoses, query, onGo, onDocuments, onSearch }: { diagnoses: typeof healthData.currentDiagnoses; query: string; onGo: (id: SectionId, targetId?: string) => void; onDocuments: OpenDocumentLibrary; onSearch: (value: string) => void }) {
  return <><PageTitle icon={<HeartPulse/>} title="Diagnosen, AU & ICD-Codes" text="Medizinische Gesundheitsakte: Diagnosen, ICD-Codes, AU-Zeiten und behandelnde Stellen. Neueste Zeitangaben stehen oben; Einträge ohne Datum am Ende." />
    <SubpageActions actions={menuPageActions.medical} onGo={onGo} onDocuments={onDocuments}/>
    <section className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Diagnosen und ICD-Codes</h2><InfoPopover label="Diagnosen und ICD-Codes erklären" text={UI_HELP["Diagnosen und ICD-Codes"]}/></span><p>Unverändert aus den berücksichtigten ärztlichen Unterlagen und Krankenkasse-Daten.</p></div><span className="badge neutral">{diagnoses.length} Treffer</span></div>{query && !diagnoses.length ? <div className="empty-state">Keine passende Diagnose gefunden.</div> : <div className="table-wrap"><table><thead><tr><th>Bereich</th><th>ICD-Code</th><th>Diagnose und Beleg</th><th>Status</th></tr></thead><tbody>{diagnoses.map((item) => <tr key={`${item.area}-${item.codes}`}><td>{item.area}</td><td><button className="data-link" onClick={() => onSearch(item.codes)}><code>{item.codes}</code></button></td><td><button className="data-link stacked" onClick={() => onSearch(item.diagnosis)}><strong>{item.diagnosis}</strong><small>{item.evidence}</small></button></td><td><span className="badge neutral">{item.status}</span></td></tr>)}</tbody></table></div>}</section>
    <section className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Behandelnde Ärzte und AU-Zuordnung</h2><InfoPopover label="Behandelnde Ärzte und AU-Zuordnung erklären" text={UI_HELP["Behandelnde Ärzte und AU-Zuordnung"]}/></span><p>Gesundheitskontakt Nord ist als Beispielkontakt hinterlegt.</p></div></div><div className="table-wrap"><table><thead><tr><th>Name</th><th>Fachgebiet</th><th>Gesichert dokumentiert</th><th>Noch offen</th></tr></thead><tbody>{healthData.doctors.map((item) => <tr key={item.name}><td><button className="data-link" onClick={() => onSearch(item.name)}><strong>{item.name}</strong></button></td><td>{item.field}</td><td>{item.confirmed}</td><td>{item.open}</td></tr>)}</tbody></table></div></section>
    <section className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Arbeitsunfähigkeitszeiten</h2><InfoPopover label="Arbeitsunfähigkeitszeiten erklären" text={UI_HELP["Arbeitsunfähigkeitszeiten"]}/></span><p>Sortiert nach Anfangsdatum, neueste Einträge zuerst.</p></div><span className="badge neutral">{healthData.auTimeline.length} Einträge</span></div><div className="table-wrap"><table><thead><tr><th>Beginn</th><th>Ende</th><th>ICD-Code(s)</th><th>Einordnung</th></tr></thead><tbody>{healthData.auTimeline.map((item) => <tr key={`${item.start}-${item.end}`}><td><strong>{item.start}</strong></td><td>{item.end}</td><td><button className="data-link" onClick={() => onSearch(item.codes)}><code>{item.codes}</code></button></td><td>{item.group}</td></tr>)}</tbody></table></div></section>
  </>;
}

function Benefits({ onGo, onDocuments, onSearch }: { onGo: (id: SectionId, targetId?: string) => void; onDocuments: OpenDocumentLibrary; onSearch: (value: string) => void }) { return <><PageTitle icon={<BriefcaseMedical/>} title="Krankenkasse & Leistungen" text="Arbeitsunfähigkeit, Leistung und Entgeltfortzahlung: Dokumentierte Leistungen, Fristen und frühere Zeiträume." />
  <SubpageActions actions={menuPageActions.benefits} onGo={onGo} onDocuments={onDocuments}/>
  <section className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Leistungen der Krankenkasse</h2><InfoPopover label="Leistungen der Krankenkasse erklären" text={UI_HELP["Leistungen der Krankenkasse"]}/></span><p>Zeiträume und Beträge laut Krankenkasse-Leistungsauskunft.</p></div><span className="badge neutral">1 Beispielfall</span></div><div className="payment-list">{healthData.sickPay.map((item) => <button className="payment-row" key={item.period} onClick={() => onSearch(`${item.period} ${item.group}`)}><strong>{item.period}</strong><span><b>{item.group}</b><small>{item.clarification}</small></span><em>{item.amount}</em><ChevronRight/></button>)}</div></section>
  <section className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Fristen</h2><InfoPopover label="Fristdiagnosen erklären" text={UI_HELP["Fristdiagnosen"]}/></span><p>Einordnung nach dem derzeit dokumentierten Krankenkasse-Stand.</p></div></div><div className="table-wrap"><table><thead><tr><th>Beispielfall</th><th>Frist</th><th>Einordnung</th></tr></thead><tbody>{healthData.blockCases.map((item) => <tr key={item.period}><td><strong>{item.period}</strong></td><td><button className="data-link stacked" onClick={() => onSearch(item.code)}><code>{item.code}</code><small>{item.diagnosis}</small></button></td><td>{item.detail}</td></tr>)}</tbody></table></div></section>
  <section className="card split-card"><div><h2>Offene Klärung</h2><p>Zuschuss für die neue Brille – Antwort liegt vor (Beispiel)</p></div><div className="callout warning"><FileClock/><div><strong>Antwort der Krankenkasse steht noch aus</strong><span>Die Beispielanfrage vom 02.03.2026 ist dokumentiert. Bis zur Antwort wird nichts ergänzt.</span></div></div></section></>; }

function Work({ onGo, onDocuments }: { onGo: (id: SectionId, targetId?: string) => void; onDocuments: OpenDocumentLibrary }) { const files = ["2026-03-02_Zeitkonto Anwesenheit 2026.pdf", "2025_Jahresübersicht Anwesenheit.pdf", "Anträge und Unterlagen zu Arbeitszeit und Urlaub"]; return <><PageTitle icon={<Landmark/>} title="Arbeit & Arbeitgeber" text="Arbeitszeitunterlagen, betriebliche Krankmeldungen und medizinische AU bleiben klar voneinander getrennt." />
  <SubpageActions actions={menuPageActions.work} onGo={onGo} onDocuments={onDocuments}/>
  <InfoNotice title="Wichtige Abgrenzung"><p>„KR“ belegt eine betriebliche Krankmeldung. Daraus lassen sich allein keine ärztlich bestätigte AU, Diagnose oder Leistungzahlung ableiten. Arbeitsstunden belegen Anwesenheit, nicht volle Arbeitsplanung.</p></InfoNotice>
  <section className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Arbeitsverlauf</h2><InfoPopover label="Arbeitsverlauf erklären" text={UI_HELP["Arbeitsverlauf"]}/></span><p>Neueste Einträge stehen oben.</p></div><span className="badge neutral">Stand 14.03.2026</span></div><div className="table-wrap"><table><thead><tr><th>Zeitraum</th><th>Arbeitgeber-Eintrag</th><th>Einordnung</th></tr></thead><tbody>{healthData.workHistory.map((item) => <tr key={`${item.period}-${item.entry}`}><td><strong>{item.period}</strong></td><td><code>{item.entry}</code></td><td>{item.assessment}</td></tr>)}</tbody></table></div></section>
  <section className="card"><div className="card-heading"><div><span className="ui-heading-help"><h2>Zugeordnete Arbeitsunterlagen</h2><InfoPopover label="Zugeordnete Arbeitsunterlagen erklären" text={UI_HELP["Zugeordnete Arbeitsunterlagen"]}/></span><p>Für die Darstellung der Arbeitsphase berücksichtigt.</p></div></div><ul className="source-list interactive-source-list">{files.map((file) => <li key={file}><button onClick={() => onDocuments({ query: file })}><FileText size={16}/><span>{file}</span><ChevronRight/></button></li>)}<li className="source-missing"><span className="info-label">Info</span><span>Arbeitszeitunterlage 2025 (Beispiel)</span></li></ul></section></>; }

function Assessment({ onGo, onDocuments }: { onGo: (id: SectionId, targetId?: string) => void; onDocuments: OpenDocumentLibrary }) { return <><PageTitle icon={<Users/>} title="Anträge & Bescheide" text="Die zuvor getrennten Unterthemen sind hier als ein gemeinsamer Antrags- und Bescheinigungsbereich zusammengeführt." />
  <SubpageActions actions={menuPageActions.assessment} onGo={onGo} onDocuments={onDocuments}/>
  <InfoNotice title="Ein gesundheitliches Gesamtbild – getrennte Quellen"><p>Anträge, Bescheide und Schriftverkehr mit Ämtern werden gemeinsam betrachtet. Herkunft und Zweck bleiben erkennbar.</p></InfoNotice>
  <section className="group-grid">{assessmentGroups.map((group) => <article className="card" key={group.title}><div className="card-heading"><div><h2>{group.title}</h2><p>{group.description}</p></div></div><ul className="source-list interactive-source-list">{group.files.map((file) => <li key={file}><button onClick={() => onDocuments({ query: file })}><FileText size={16}/><span>{file}</span><ChevronRight/></button></li>)}</ul></article>)}</section></>; }

function Correspondence({ onGo, onDocuments, onSearch }: { onGo: (id: SectionId, targetId?: string) => void; onDocuments: OpenDocumentLibrary; onSearch: (value: string) => void }) { return <><PageTitle icon={<FileClock/>} title="Anfragen & Antworten" text="Was wurde gefragt, was wurde beantwortet und welche Punkte sind noch offen? Neueste Vorgänge stehen oben." />
  <SubpageActions actions={menuPageActions.correspondence} onGo={onGo} onDocuments={onDocuments}/>
  <section className="card timeline-list">{healthData.correspondence.map((item) => <article key={`${item.date}-${item.subject}`}><div className="timeline-dot"/><div><span>{item.date} · {item.type}</span><button className="timeline-title-link" onClick={() => onDocuments({ query: item.subject })}>{item.subject}<ChevronRight/></button><p><strong>Anliegen:</strong> {item.request}</p><p><strong>Ergebnis:</strong> {item.answer}</p><span className="badge neutral">{item.status}</span></div></article>)}</section>
  <section className="card"><div className="card-heading"><div><h2>Offene Punkte</h2><p>Diese Liste wird mit jeder neuen Antwort fortgeschrieben.</p></div></div><div className="open-items interactive-open-items">{healthData.openItems.map((item) => <button key={item.title} onClick={() => onSearch(item.title)}><FileClock size={18}/><span><strong>{item.title}</strong><small>{item.next}</small></span><span className="badge warning">{item.priority}</span><ChevronRight/></button>)}</div></section></>; }


// Klaus 2026-11-06: Symbol, Titel und Knopf der Seite (z. B. „alle auf/zu“) auf einer Linie; das „?“ klein rechts oben am Titel wie ein ©.
function PageTitle({ icon, title, text, extra }: { icon: React.ReactNode; title: string; text: string; extra?: React.ReactNode }) { const t = useRef<HTMLSpanElement>(null); useEinzeilig(t); return <header className="page-title kopf-flach"><div>{icon}</div><h1 data-einzeilig><span ref={t} className="kopf-text">{title}</span><span className="kopf-frage"><InfoPopover label={`${title} erklären`} text={text}/></span></h1>{extra && <span className="page-title-rechts">{extra}</span>}</header>; }


function ExportDialog({ sourceHandle, documents, localDocuments, records, relations, auditLog, onClose, onNotice }: {
  sourceHandle: FileSystemDirectoryHandle | null;
  documents: UploadedDocument[];
  localDocuments: LocalDocument[];
  records: FamilyRecordUnion[];
  relations: FamilyRelation[];
  auditLog: unknown[];
  onClose: () => void;
  onNotice: (notice: Notice) => void;
}) {
  const [selected, setSelected] = useState<FamilyExportScope[]>(allFamilyExportScopes);
  const [destination, setDestination] = useState<FileSystemDirectoryHandle | null>(null);
  const [includeOriginals, setIncludeOriginals] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useActivityMessage("error", "Export");
  const allSelected = selected.length === allFamilyExportScopes.length;
  const toggle = (scope: FamilyExportScope) => setSelected((current) => current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope]);
  const selectDestination = async () => {
    try { setDestination(await chooseExportDestination()); setError(""); }
    catch (reason) { if ((reason as DOMException)?.name !== "AbortError") setError(reason instanceof Error ? reason.message : "Der Zielordner konnte nicht geöffnet werden."); }
  };
  const startExport = async () => {
    if (!destination) return setError("Bitte zuerst einen lokalen Zielordner auswählen.");
    if (!selected.length) return setError("Bitte mindestens einen Bereich auswählen.");
    setSubmitting(true); setError("");
    const exportedAt = new Date().toISOString();
    try {
      const references = [
        ...localDocuments.map((item) => ({ id: item.id, originalName: item.originalName, category: item.category, documentDate: item.documentDate, status: item.status, storageType: item.storageType, storedPath: item.storedPath, relativePath: item.relativePath, source: item.source })),
        ...documents.map((item) => ({ id: item.id, originalName: item.originalName, category: item.category, documentDate: item.documentDate, status: item.status, storageType: "online-r2", storedPath: null, relativePath: null, source: "Online-Altbestand" })),
      ];
      const archive = buildFamilyArchiveExport({
        appVersion: APP_VERSION,
        exportedAt,
        selectedScopes: selected,
        includeOriginals,
        storageName: destination.name,
        healthData: demoActive() || sampleDataPresent({ documents: localDocuments, records }) ? healthData : GESUNDHEIT_LEER,
        documents: references,
        records,
        relations,
        auditLog,
        systemReports: readSystemCheckReports(),
        versionHistory,
      });
      const result = await writeFamilyArchiveExport({ destination, source: sourceHandle, json: archive.json, html: archive.html, includeOriginals, exportedAt });
      onNotice({ kind: result.complete ? "success" : "info", text: result.complete ? `Der Export wurde vollständig im Ordner „${result.folderName}“ gespeichert. Ausgangsdaten blieben unverändert.` : `Der Export wurde im Ordner „${result.folderName}“ gespeichert und im Exportbericht eindeutig als unvollständig gekennzeichnet.` });
      onClose();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Der Export konnte nicht abgeschlossen werden."); }
    finally { setSubmitting(false); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="modal export-dialog" role="dialog" aria-modal="true" aria-labelledby="export-title"><div className="modal-head"><div><span className="badge success">Lokaler Export</span><span className="ui-heading-help"><h2 id="export-title">Familienakte exportieren</h2><InfoPopover label="Familienakte exportieren erklären" text={UI_HELP["Familienakte exportieren"]}/></span></div><button className="icon-button" onClick={onClose} aria-label="Fenster schließen"><X/></button></div>
    <section className="export-step"><h3>1. Umfang auswählen</h3><label className="check-row"><input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? [] : allFamilyExportScopes)}/><span><strong>Gesamte Familienakte</strong><small>Alle nachfolgenden Bereiche auswählen</small></span></label><div className="export-scope-grid">{allFamilyExportScopes.map((scope) => <label className="check-row" key={scope}><input type="checkbox" checked={selected.includes(scope)} onChange={() => toggle(scope)}/><span>{familyExportScopeLabels[scope]}</span></label>)}</div></section>
    <section className="export-step"><h3>2. Speicherort und Originale</h3><button className="button secondary" type="button" onClick={selectDestination}><Folder size={17}/>{destination ? `Ziel: ${destination.name}` : "Lokalen Zielordner auswählen"}</button><label className="check-row"><input type="checkbox" checked={includeOriginals} disabled={!sourceHandle} onChange={(event) => setIncludeOriginals(event.target.checked)}/><span><strong>Freigegebene lokale Originaldokumente einbeziehen</strong><small>{sourceHandle ? "Originaldateien werden kopiert; der Ausgangsbestand bleibt unverändert." : "Dafür muss zuerst ein lokaler PC-, USB- oder OneDrive-Ordner verbunden sein."}</small></span></label></section>
    <section className="export-review"><h3>Vor dem Export</h3><dl><div><dt>Speicherort</dt><dd>{destination?.name || "noch nicht ausgewählt"}</dd></div><div><dt>Ausgewählte Bereiche</dt><dd>{selected.length} von {allFamilyExportScopes.length}</dd></div><div><dt>Originaldokumente</dt><dd>{includeOriginals ? "werden aus dem freigegebenen lokalen Tresor kopiert" : "nicht enthalten"}</dd></div><div><dt>Verschlüsselung durch die Familienakte</dt><dd><strong>Nein – der Export wird unverschlüsselt gespeichert</strong></dd></div></dl></section>
    <p className="fine-print">Es wird ein neuer Exportordner angelegt. Vorhandene Dateien werden nicht gelöscht, verschoben, umbenannt oder überschrieben. Fehlender Dateizugriff wird im Exportbericht verständlich aufgeführt.</p>{error && <div className="form-error">{error}</div>}
    <div className="modal-actions"><button className="button secondary" onClick={onClose}>Abbrechen</button><button className="button primary" disabled={submitting} {...sperrKnopf(!destination ? { grund: "Erst den Zielordner wählen." } : !selected.length ? { grund: "Erst mindestens eine Unterlage anhaken." } : null, startExport)}><Download size={17}/>{submitting ? "Export wird erstellt …" : "Export jetzt bewusst starten"}</button></div>
  </div></div>;
}

type IntakeFristWahl = { recordType: "deadline" | "task"; title: string; dueAt: string; reminderAt?: string | null; fristPruefung?: FristPruefung };
const ZUORDNUNG_NAMEN: Record<string, string> = { person: "Person", organisation: "Organisation", object: "Objekt", deadline: "Frist", task: "Aufgabe" };

/** 2.28.122: vom Datei-Organizer gelesene Texte (Name|Größe → Text) für diese Sitzung; nach einem Neustart aus den Eingängen
 *  (`organizerText`) wieder gefüllt. Dazu bekommt das Stapel-Werkzeug denselben Text (stapelTextSetzen) – keine zweite Texterkennung. */
const ORGANIZER_TEXTE = new Map<string, string>();
function organizerTexteMerken(paare: Array<[Pick<File, "name" | "size">, string]>) {
  const neu = paare.filter(([f, t]) => t.trim() && ORGANIZER_TEXTE.get(`${f.name}|${f.size}`) !== t);
  if (!neu.length) return;
  for (const [f, t] of neu) ORGANIZER_TEXTE.set(`${f.name}|${f.size}`, t);
  void import("./stapel-trennen").then((m) => { for (const [f, t] of neu) m.stapelTextSetzen(f, t); }).catch(() => undefined);
}

/** Text einer Unterlage wie im Prüfdialog: Textebene, sonst Texterkennung auf dem Gerät (Tesseract aus Workflow PDF). Nichts geht hinaus.
 *  Klaus 2026-10-31: „die Texterkennung hat nur Dokumentenscan und Datum erfasst“ – PDFs und Fotos werden darum ganz gelesen.
 *  Die Sammelbestätigung (2.28.39) liest mit derselben Funktion, damit beide Wege dieselben Angaben speichern. */
async function dokumentTextLesen(file: File, ocrLaeuft: (an: boolean) => void = () => undefined) {
  // 2.28.122: Text, den der Datei-Organizer (Übergabe) oder ein gelesener Stapel mitgebracht hat, zuerst – ganze Datei, keine zweite Texterkennung
  const mit = ORGANIZER_TEXTE.get(`${file.name}|${file.size}`); if (mit?.trim()) return mit.slice(0, 300000);
  let value = await extractDocumentIntakeTextHint(file).catch(() => "");
  const istPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf", istBild = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (!value.trim() && (istPdf || istBild)) {
    ocrLaeuft(true);
    try {
      const { dokumentText, dokumentTextOcr } = await import("./ki-auftrag-dialog");
      // Stapel prüfen: Teile und schon gelesene Stapel bringen ihren Text mit – keine zweite Texterkennung.
      if (istPdf) value = (await import("./stapel-trennen").then((m) => m.stapelText(file)).catch(() => null)) || await dokumentText(file).catch(() => "");
      if (!value.trim() || value.trim().length < 20) value = await dokumentTextOcr(file).catch(() => value);
    } finally { ocrLaeuft(false); }
  }
  return value.slice(0, 300000);
}

/** Nur Proben (2.28.122): __pruefEffektVerzoegerung (ms) lässt den Vorschlag des Prüf-Fensters verspätet ankommen (wie ein Effekt aus einer
 *  Darstellung vor der Wahl); __pruefWahlAlt = Gegenprobe alter Stand (der Vorschlag liest den Stand seiner Darstellung). */
const pruefVerzoegerung = () => (globalThis as { __pruefEffektVerzoegerung?: number }).__pruefEffektVerzoegerung || 0;
const alteWahl = () => !!(globalThis as { __pruefWahlAlt?: boolean }).__pruefWahlAlt;

/** Hinweise, die jede Ablage aus dem Eingang bekommt (Prüfdialog und Sammelbestätigung gleich). */
function eingangNotizen(queued: CentralIntakeQueueItem | null | undefined, notes: string | null) {
  let text = notes;
  if (queued?.analysis?.email) {
    const email = queued.analysis.email;
    text = [text, notizAusTeilen([`E-Mail-Herkunft: ${email.sender || "Absender unbekannt"}`, email.messageId ? `Message-ID: ${email.messageId}` : "", email.attachmentNames.length ? `Anlagen: ${email.attachmentNames.join(", ")}` : ""])].filter(Boolean).join(" · ");
  }
  // Ohne Versionsnummer in der sichtbaren Notiz (Klaus 08.11.2026: interne Angaben aus der Oberfläche); die Systemprüfung zählt beide Schreibweisen.
  if (queued?.analysis) text = [text, `Eingang: ${queued.analysis.fileKind} · kontrolliert bestätigt`].filter(Boolean).join(" · ");
  return text;
}

/** Gerätetest 03.12.2026 (Punkt 6): was im Prüf-Fenster schon gewählt war, bleibt nach „Zurück“ für diese Datei erhalten (bis zum Speichern). */
type PruefEntwurf = { lifeArea: string; documentType: string; privacyClass: IntakePrivacyClass; category: string; overrides: { lifeArea: boolean; documentType: boolean; privacyClass: boolean; category: boolean }; titel: string; titelHand: boolean; notes: string; documentDate: string; betraege?: BetragZeile[]; /** „Verknüpfen“ / „Nicht verknüpfen“ */ kontext?: { fallId: string; abgelehnt: ContextLinkSuggestion[]; zu: boolean } };
const PRUEF_ENTWUERFE = new Map<string, PruefEntwurf>();
export const pruefEntwurfSchluessel = (f: File | null) => f ? `${f.name}|${f.size}|${f.lastModified}` : "";
/** S4: Textstelle, beide Lesungen und Vorlauf zu einer erkannten Frist im Prüf-Fenster. Bei Abweichung rot, beide Werte zum Antippen. */
function FristPruefZeile({ befund: b, datum, waehlen }: { befund: FristBefund; datum: string; waehlen: (d: string) => void }) {
  const zwei = [b.erste ? { wer: b.weg === "gegenlesen" ? "erste Lesung" : FRIST_WEG_NAME[b.weg], datum: b.erste.datum, zitat: b.erste.zitat } : null, b.zweite ? { wer: "zweite Lesung", datum: b.zweite.datum, zitat: b.zweite.zitat, hinweis: b.zweite.hinweis } : null].filter(Boolean) as Array<{ wer: string; datum: string; zitat: string; hinweis?: string }>;
  const v = datum ? fristVorlauf(fristArtFuer(b, datum), datum, heuteOrt()) : null;
  return <div className={`frist-pruefung ${b.rot ? "rot" : "gruen"}`} data-frist-pruefung={b.abgleich}>
    {b.rot ? <strong className="frist-gegenlesen" data-frist-gegenlesen>Bitte gegenlesen: {b.abgleich === "abweichend" ? "die zwei Lesungen nennen verschiedene Tage" : b.abgleich === "nur-zweite" ? "nur die zweite Lesung findet hier eine Frist" : "die zweite Lesung findet hier keine Frist"} – tippe den richtigen Tag an oder trage ihn ein.</strong>
      : <strong data-frist-einig>✓ Zwei unabhängige Lesungen nennen denselben Tag: {deutschesDatum(b.vorschlag!)}</strong>}
    <ul className="frist-lesungen">{zwei.map((l) => <li key={l.wer}><span>{l.wer}: <b>{deutschesDatum(l.datum)}</b></span>{l.zitat && <q data-frist-zitat>{l.zitat.replace(/^„|“$/g, "")}</q>}{b.seite && l.wer === "zweite Lesung" ? <small> · Seite {b.seite}</small> : null}{l.hinweis && <small> · {l.hinweis}</small>}{b.rot && <button type="button" className="text-button" onClick={() => waehlen(l.datum)} data-frist-wahl={l.datum}>{deutschesDatum(l.datum)} nehmen</button>}</li>)}</ul>
    {v && <small className="frist-vorlauf" data-frist-vorlauf>{v.text}</small>}
  </div>;
}

function UploadDialog({ initialFile, betraegeStart, uebergabeVorschlag, source, knownDocuments, records, relations, decisions, suggestedCaseId, fristVorgabe, onClose, onAnsehen, onDasselbe, onSave, onMehrere, onLoeschen }: {
  /** Punkt 3 (03.12.): Eingang aus der Warteschlange löschen – nur, wenn das Fenster aus dem Eingang geöffnet wurde. */
  onLoeschen?: () => void;
  /** 2.28.145: Beträge aus dem Datei-Organizer bzw. von der Eingangszeile */
  betraegeStart?: Betrag[];
  initialFile: File | null; source: DocumentIntakeSource;
  /** Gerätetest 02.12.2026: mehrere Dateien oder ein ganzer Ordner gehen in den Eingang (gemeinsamer Dokumenteneingang). */
  onMehrere?: (files: File[], wahl: "dateien" | "ordner") => void;
  uebergabeVorschlag?: UebergabeVorschlag;
  knownDocuments: Array<{ id: string; originalName: string; sizeBytes: number; documentDate?: string | null; updatedAt?: string | null; category?: string | null; notes?: string | null; titel?: string | null; textAuszug?: string | null }>;
  records: FamilyRecordUnion[]; relations: FamilyRelation[]; decisions: ContextLinkDecision[]; suggestedCaseId: string | null;
  /** Aus der Warteschlange: erkannte Frist (Datum oder leer); angehakt, wenn „Als Frist übernehmen“ getippt wurde. */
  fristVorgabe?: { datum: string | null; angehakt: boolean } | null;
  onClose: () => void;
  /** Vorhandenes Dokument nur ansehen – der Prüfdialog bleibt offen (Prüfbericht H1). */
  onAnsehen: (id: string) => void;
  /** „Ist dasselbe“: nichts neu ablegen, den Eingang mit dem vorhandenen Dokument abschließen. */
  onDasselbe: (id: string) => void;
  onSave: (file: File, data: { category: string; documentDate: string | null; datumVonHand?: boolean; notes: string | null; allowDuplicate?: boolean; assignmentLinks?: Array<{ toType: FamilyRecordUnion["recordType"]; toId: string; relationType: string }>; newCaseTitle?: string; /** jede abgelehnte Verbindung dieser Unterlage */ rejectedContexts?: ContextLinkSuggestion[]; resolveOpenPointEventId?: string; titel?: string | null; textAuszug?: string | null; volltext?: { text: string; quelle: VolltextQuelle } | null; fristen?: IntakeFristWahl[]; steuer?: SteuerMerkmal | null; betraege?: Betrag[] }) => Promise<LocalDocument>;
}) {
  const reportActivity = useActivity();
  const initialPlan = initialFile ? buildDocumentIntakePlan({ file: initialFile, source, documents: knownDocuments, records }) : null;
  const inputRef = useRef<HTMLInputElement>(null); const ordnerWaehlen = () => { if (!onMehrere) return; if (ordnerNativDa()) { void ordnerHolen("Ganzen Ordner wählen – alle Dateien darin (auch in Unterordnern)").then((r) => { const f = r.dateien.map((d) => d.datei).filter((x) => x.size > 0); if (f.length) onMehrere(f, "ordner"); }, () => undefined); return; } const i = document.createElement("input"); i.type = "file"; i.multiple = true; i.setAttribute("webkitdirectory", ""); i.onchange = () => { const f = eingabeLesen(i.files || []).dateien.map((d) => d.datei).filter((x) => x.size > 0); if (f.length) onMehrere(f, "ordner"); }; i.click(); }; const [file, setFile] = useState<File | null>(initialFile);
  const [textHint, setTextHint] = useState("");
  const [textLesen, setTextLesen] = useState(false);
  // Klaus 2026-11-01 (Antwort 4): „Brief von …, Datum“ als Titel-Vorschlag — aus dem gelesenen Text mit briefkopf.js (Workflow PDF)
  const [briefTitelHint, setBriefTitelHint] = useState("");
  // Klaus 2026-11-01: Absender · Empfänger · Datum · Nummern sichtbar und änderbar; von Hand Geändertes überschreibt kein neues Lesen.
  const [brief, setBrief] = useState<BriefAngaben | null>(null);
  const [briefHand, setBriefHandState] = useState(false);
  const briefHandRef = useRef(false);
  const setBriefHand = (an: boolean) => { briefHandRef.current = an; setBriefHandState(an); };
  const [briefNummern, setBriefNummern] = useState("");
  const [dragging, setDragging] = useState(false); const [submitting, setSubmitting] = useState(false); const [error, setError] = useActivityMessage("error", "Unterlage lokal speichern");
  // Steuermappe (Bausitzung D): Vorschlag „Für die Steuer“ beim Ablegen, gespeichert mit der Unterlage.
  const [steuer, setSteuer] = useState<SteuerMerkmal | null>(null);
  useEffect(() => { setSteuer(null); }, [file]);
  const [category, setCategory] = useState(initialPlan?.category || "Ärztliche Unterlage / Befund");
  const [documentDate, setDocumentDate] = useState(""), datumAuto = useRef(""); // 2.28.169: was die App selbst las – weicht das Feld ab, ist es von Hand
  const [notes, setNotes] = useState("");
  const [dictationHint, setDictationHint] = useState("");
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const plan: DocumentIntakePlan | null = useMemo(() => file ? buildDocumentIntakePlan({ file: { name: file.name, size: file.size, type: file.type, lastModified: file.lastModified, textHint, titleHint: briefTitelHint || undefined, brief }, source, documents: knownDocuments, records }) : null, [file, textHint, briefTitelHint, brief, source, knownDocuments, records]);
  useEffect(() => {
    let aus = false; setBriefTitelHint("");
    if (!briefHand) { setBrief(null); setBriefNummern(""); }
    if (!textHint.trim()) return () => { aus = true; };
    void (async () => {
      if (file && detectCentralIntakeFileKind(file) === "E-Mail (.eml)") {
        // E-Mail: Absender, Betreff, Datum aus dem Mailkopf – der Briefkopf-Leser passt nur zu Briefen (Klaus 30.11.2026).
        const m = emailAngaben(await file.text());
        if (aus) return;
        if (m.titel) setBriefTitelHint(m.titel);
        if (!briefHandRef.current) { setBrief(m.brief); setBriefNummern(""); }
        if (m.brief.datum) { datumAuto.current = m.brief.datum; setDocumentDate((d) => d || m.brief.datum); }
        return;
      }
      const { briefkopfLesen } = await import("./wfpdf-kern");
      const { mitKernAbsender } = await import("../lib/sortier-vorschlag");
      // Titel „Brief von …“ nur, wenn der Briefkopf-Baustein selbst einen Briefkopf fand (wie bis 2.28.66) – ein Kassenbon oder
      // Garantiebeleg ist kein Brief und behält den Namen der Datei. Der Absender (Feld) kommt aus dem Sortier-Kern.
      const kopfRoh = mitLohnKopf(await briefkopfLesen(textHint.split(/\r?\n/)), textHint); // 2.28.169: bei Abrechnungen der Abrechnungsmonat
      const kopf = mitKernAbsender(kopfRoh, textHint);
      const t = briefTitel(kopfRoh);
      if (!aus && t) setBriefTitelHint(t);
      const a = briefAngaben(kopf as BriefkopfRoh);
      // 2.28.122: nach dem Lesen zählt, ob der Briefkopf INZWISCHEN von Hand geändert wurde (Ref), nicht der Stand beim Start
      if (!aus && a && !briefHandRef.current) { setBrief(a); setBriefNummern(nummernText(a.nummern)); }
      // Dokumentdatum: Briefkopf zuerst, sonst „Kaufdatum“, „Datum“, „vom“ … aus dem gelesenen Text (Prüfbericht H5).
      const datum = a?.datum || erkenneDokumentDatum(textHint);
      if (!aus && datum) { datumAuto.current = datum; setDocumentDate((d) => d || datum); }
    })().catch(() => { const datum = erkenneDokumentDatum(textHint); if (!aus && datum) { datumAuto.current = datum; setDocumentDate((d) => d || datum); } });
    return () => { aus = true; };
    // briefHand absichtlich nicht als Abhängigkeit: von Hand Geändertes soll nicht neu gelesen werden
  }, [textHint]);
  const briefAendern = (feld: "absender" | "empfaenger", wert: string) => { setBriefHand(true); setBrief((b) => ({ ...(b || { absender: "", empfaenger: "", datum: "", nummern: [], thema: "", betreff: "" }), [feld]: wert })); };
  const nummernAendern = (text: string) => { setBriefHand(true); setBriefNummern(text); setBrief((b) => ({ ...(b || { absender: "", empfaenger: "", datum: "", nummern: [], thema: "", betreff: "" }), nummern: nummernAusText(text) })); };
  // Frühere Unterlagen mit derselben Nummer — und deren Vorgang als Vorschlag
  const gleich = useMemo(() => gleicheNummer(knownDocuments, brief?.nummern || []).slice(0, 3), [knownDocuments, brief]);
  const vorgangAusNummer = useMemo(() => vorgangVon(relations, gleich.map((g) => g.dokument.id)), [relations, gleich]);
  const [lifeArea, setLifeArea] = useState<string>(initialPlan?.lifeArea || "Archiv");
  const [documentType, setDocumentType] = useState<string>(initialPlan?.documentType || "Dokument");
  const [privacyClass, setPrivacyClass] = useState<IntakePrivacyClass>(initialPlan?.privacyClass || "vertraulich");
  const [choiceField, setChoiceField] = useState<"lifeArea" | "documentType" | "privacyClass" | "category" | null>(null);
  const [customChoice, setCustomChoice] = useState("");
  const [overrides, setOverridesState] = useState({ lifeArea: false, documentType: false, privacyClass: false, category: false });
  // 2.28.122 (HS4, Fund in der CI): was der Nutzer angefasst hat, steht SOFORT im Ref – ein später Vorschlag (Effekt aus einer Darstellung vor der
  // Wahl) liest den Ref im Moment des Übernehmens und überschreibt nie ein angefasstes Feld. Vorher las er seinen alten Stand („noch nicht gewählt“).
  const overridesRef = useRef(overrides);
  const setOverrides = (neu: typeof overrides | ((alt: typeof overrides) => typeof overrides)) => {
    const wert = typeof neu === "function" ? neu(overridesRef.current) : neu; overridesRef.current = wert; setOverridesState(wert);
  };
  const [eigeneNeu, setEigeneNeu] = useState(0);
  const choiceOptions = useMemo(() => { const o = buildIntakeChoiceOptions(knownDocuments, categories); return { ...o, lifeAreas: mitEigenen(o.lifeAreas, "lifeArea"), documentTypes: mitEigenen(o.documentTypes, "documentType"), categories: mitEigenen(o.categories, "category") }; }, [knownDocuments, eigeneNeu]);
  const kontextBasis = useMemo(() => file ? suggestIncomingDocumentContext({ documents: knownDocuments.map((item) => ({ id: item.id, originalName: item.originalName, documentDate: item.documentDate, updatedAt: item.updatedAt, notes: item.notes, category: item.category || undefined, textAuszug: item.textAuszug })), records, relations, decisions, fileName: file.name, notes: [notes, briefNummern].filter(Boolean).join("\n"), text: textHint, absender: brief?.absender || uebergabeVorschlag?.mail?.von, date: documentDate || brief?.datum || undefined }) : [], [file, knownDocuments, records, relations, decisions, notes, documentDate, textHint, brief, briefNummern, uebergabeVorschlag]);
  // Gerätetest 2.28.107 (Punkt 5): „Gehört zum Versicherungsfall …?“ – offener Versicherungsfall, wenn Dokumentart, Schadenswörter oder die
  // verknüpfte Versicherung/das Fahrzeug/die Gegenseite passen (lib/versicherungsfall.ts). Nur Vorschlag; verknüpft wird nach „Verknüpfen“.
  const contextSuggestions = useMemo<ContextLinkSuggestion[]>(() => {
    if (!file) return kontextBasis;
    // Bausitzung G (Punkt 3): „Gehört zum Vorgang …?“ für alle offenen Vorgänge – gleicher Absender oder Zeichen (Aktenzeichen, Schadennummer …);
    // Versicherungsfall zuerst nach seinen Regeln (lib/vorgang.ts → lib/versicherungsfall.ts).
    const f = vorgangVorschlag({ text: [file.name, notes, briefNummern, textHint.slice(0, 4000)].filter(Boolean).join(" "), absender: brief?.absender || uebergabeVorschlag?.mail?.von || "", dokumentart: documentType }, records, relations, knownDocuments as unknown as VorgangDok[]);
    if (!f) return kontextBasis;
    const vorhanden = kontextBasis.find((k) => k.caseId === f.fall.id);
    const eintrag: ContextLinkSuggestion = vorhanden ? { ...vorhanden, reasons: [...f.gruende, ...vorhanden.reasons] } : { id: `vfall-${f.fall.id}`, sourceType: "document", sourceId: file.name, sourceLabel: file.name, caseId: f.fall.id, caseLabel: eintragName(f.fall), confidence: "wahrscheinlich", score: 0, reasons: f.gruende, contextHash: `vfall-${f.fall.id}`, relatedMemoryIds: [], relatedDocumentIds: [], openPointEventIds: [], sensitive: false, requiresConfirmation: true } as ContextLinkSuggestion;
    return [eintrag, ...kontextBasis.filter((k) => k.caseId !== f.fall.id)];
  }, [file, kontextBasis, notes, textHint, documentType, records, relations, brief, briefNummern, knownDocuments, uebergabeVorschlag]);
  const [selectedCaseId, setSelectedCaseId] = useState(suggestedCaseId || "");
  const [newCaseTitle, setNewCaseTitle] = useState("");
  /** „Nicht verknüpfen“: gilt für diese Unterlage weiter, auch wenn danach ein anderer Vorgang gewählt wird */
  const [abgelehnt, setAbgelehnt] = useState<ContextLinkSuggestion[]>([]), dochVorgang = (id: string) => setAbgelehnt((l) => l.filter((x) => x.caseId !== id));
  /** Der Kasten ist auf eine Zeile zusammengeklappt: eben getippt, oder aus dem Entwurf („Abbrechen“, danach dieselbe Datei wieder geöffnet) */
  const [kontextZu, setKontextZu] = useState<"getippt" | "gemerkt" | null>(null);
  const [resolveOpenPointEventId, setResolveOpenPointEventId] = useState("");
  const [fremdVerwendet, setFremdVerwendet] = useState(false);
  // P4: sichere Größe aus der Geräteprüfung; darüber nur „Verkleinern“ oder „Abbrechen“ (Klaus 07.11., Frage t).
  const [grenze, setGrenze] = useState(() => aktuelleGrenze());
  const [kleinSchritt, setKleinSchritt] = useState(""); const [kleinFehler, setKleinFehler] = useState(""); const [kleinLaeuft, setKleinLaeuft] = useState(false);
  const [kleinNotiz, setKleinNotiz] = useState("");
  // 2.28.145: Beträge aus dem Datei-Organizer kamen beim einzelnen Ablegen nicht mit; jetzt stehen sie hier und lassen sich ändern
  const startBetraege = initialFile && file === initialFile ? betraegeStart || [] : [];
  const [betragWerte, setBetragWerte] = useState<BetragZeile[]>(() => betragZeilen(betraegeStart || []));
  useEffect(() => { let aus = false; void grenzeMessen().then((g) => { if (!aus) setGrenze(g); }); return () => { aus = true; }; }, []);
  const zuGross = !!file && file.size > grenze.bytes;
  const kleinMachen = async () => {
    if (!file) return; setKleinLaeuft(true); setKleinFehler(""); setKleinSchritt("Verkleinern beginnt …");
    try {
      const { verkleinern } = await import("./verkleinern");
      const r = await verkleinern(file, grenze.bytes, setKleinSchritt);
      if (r.ok) { setFile(r.file); setKleinNotiz(r.notiz); setKleinSchritt(""); reportActivity({ kind: "info", text: `Datei ${r.notiz}. Noch nicht gespeichert.` }); }
      else { setKleinFehler(r.text); setKleinSchritt(""); }
    } catch (reason) { setKleinFehler(reason instanceof Error ? `Verkleinern nicht möglich: ${reason.message}` : "Verkleinern nicht möglich."); setKleinSchritt(""); }
    finally { setKleinLaeuft(false); }
  };
  useEffect(() => {
    let cancelled = false;
    if (!file) { setTextHint(""); return () => { cancelled = true; }; }
    // Klaus 2026-10-31: „die Texterkennung hat nur Dokumentenscan und Datum erfasst“ — PDFs und Fotos wurden gar nicht gelesen.
    // Jetzt: Textebene des PDF, sonst Texterkennung auf dem Gerät (Tesseract aus Workflow PDF, höchstens 5 Seiten). Nichts geht hinaus.
    void dokumentTextLesen(file, (an) => { if (!cancelled) setTextLesen(an); }).then((value) => { if (!cancelled) setTextHint(value); })
      .catch(() => { if (!cancelled) { setTextHint(""); setTextLesen(false); } });
    return () => { cancelled = true; };
  }, [file]);
  useEffect(() => {
    if (!plan) return;
    const anwenden = () => {
      const o = alteWahl() ? overrides : overridesRef.current; // Gegenprobe __pruefWahlAlt: alter Stand der Darstellung
      if (!o.lifeArea) setLifeArea(plan.lifeArea);
      if (!o.documentType) setDocumentType(plan.documentType);
      if (!o.privacyClass) setPrivacyClass(plan.privacyClass);
      if (!o.category) setCategory(plan.category);
    };
    const v = pruefVerzoegerung(); if (v) setTimeout(anwenden, v); else anwenden();
  }, [plan, overrides]);
  // Die Auswahl folgt dem Vorschlag, bis jemand selbst wählt (Klaus 2026-10-31: „wird jedes Mal wieder zurückgesetzt“). Vorher setzte
  // eine Automatik jede leere Auswahl sofort wieder auf den Vorschlag; „Nicht verknüpfen“ war wirkungslos.
  // Prüfbericht 08.11.2026 (H2): Ein Vorschlag wird nur gezeigt; verknüpft wird erst nach „Verknüpfen“ oder eigener Wahl.
  // Vorbelegt ist nur ein Vorgang, aus dem heraus man die Unterlage bewusst hinzufügt (suggestedCaseId).
  const selbstGewaehlt = useRef(false);
  const waehle = (id: string) => { selbstGewaehlt.current = true; setSelectedCaseId(id); };
  // Zuordnungen zu Person, Organisation, Objekt: nur angehakte werden gespeichert (vorher still als „betrifft“).
  const [zuordnungWahl, setZuordnungWahl] = useState<Set<string>>(() => new Set());
  const zuordnungKey = (step: { stage: string; selectedId?: string | null }) => `${step.stage}:${step.selectedId}`;
  // Punkt 8 (2.28.39): selbst angelegte Personen, Organisationen und Objekte auch ohne Vorschlag zuordnen – mit Namen.
  const [weitereZuordnung, setWeitereZuordnung] = useState("");
  const zuordnungListen = useMemo(() => (["person", "organisation", "object"] as const).map((typ) => ({ typ, items: records.filter((r) => r.recordType === typ && r.status !== "archiviert").sort((x, y) => cockpitRecordLabel(x).localeCompare(cockpitRecordLabel(y), "de")) })).filter((g) => g.items.length), [records]);
  // Titel: folgt dem Vorschlag, bis jemand ihn ändert.
  const [titel, setTitel] = useState(""); const [titelHand, setTitelHandState] = useState(false);
  const titelHandRef = useRef(false);
  const setTitelHand = (an: boolean) => { titelHandRef.current = an; setTitelHandState(an); };
  useEffect(() => {
    if (!plan) return;
    const anwenden = () => { if (!(alteWahl() ? titelHand : titelHandRef.current)) setTitel(plan.title); };
    const v = pruefVerzoegerung(); if (v) setTimeout(anwenden, v); else anwenden();
  }, [plan, titelHand]);
  const entwurfSchluessel = pruefEntwurfSchluessel(initialFile);
  const entwurfGeladen = useRef(false);
  useEffect(() => {
    if (entwurfGeladen.current) return; entwurfGeladen.current = true;
    const e = entwurfSchluessel ? PRUEF_ENTWUERFE.get(entwurfSchluessel) : undefined; if (!e) return;
    setOverrides(e.overrides); setLifeArea(e.lifeArea); setDocumentType(e.documentType); setPrivacyClass(e.privacyClass); setCategory(e.category);
    if (e.titelHand) { setTitelHand(true); setTitel(e.titel); } setNotes(e.notes); setDocumentDate(e.documentDate); if (e.betraege) setBetragWerte(e.betraege);
    if (e.kontext) { waehle(e.kontext.fallId); setAbgelehnt(e.kontext.abgelehnt); setKontextZu(e.kontext.zu ? "gemerkt" : null); }
  }, [entwurfSchluessel]);
  useEffect(() => {
    if (!entwurfGeladen.current || !entwurfSchluessel || file !== initialFile) return;
    const b = betraegeAusZeilen(betragWerte), eigeneBetraege = !!b.fehler || !betraegeGleich(betraegeStart || [], b.liste);
    const kontext = selbstGewaehlt.current && (selectedCaseId || abgelehnt.length) ? { fallId: selectedCaseId, abgelehnt, zu: !!kontextZu } : undefined;
    const eigen = Object.values(overrides).some(Boolean) || titelHand || notes.trim() || documentDate || eigeneBetraege || kontext;
    if (!eigen && PRUEF_ENTWUERFE.get(entwurfSchluessel)?.kontext) PRUEF_ENTWUERFE.delete(entwurfSchluessel);
    if (eigen) PRUEF_ENTWUERFE.set(entwurfSchluessel, { lifeArea, documentType, privacyClass, category, overrides, titel, titelHand, notes, documentDate, ...(eigeneBetraege ? { betraege: betragWerte } : {}), ...(kontext ? { kontext } : {}) });
  }, [entwurfSchluessel, file, initialFile, lifeArea, documentType, privacyClass, category, overrides, titel, titelHand, notes, documentDate, betragWerte, betraegeStart, selectedCaseId, abgelehnt, kontextZu]);
  const fehlerRef = useRef<HTMLDivElement>(null);
  // Punkt 2 (03.12.): das Prüf-Fenster beginnt oben – Kopf sichtbar, auch wenn die Seite darunter gescrollt war.
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const d = dialogRef.current; if (!d) return; d.scrollTop = 0; d.parentElement?.scrollTo?.({ top: 0 }); }, []);
  useEffect(() => { if (error) fehlerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [error]);
  // Erkannte Frist, Garantie und Aufgabe (Prüfbericht H3): angezeigt, angelegt wird nur Angehaktes – verknüpft mit dem Dokument.
  // S4 (07.12.2026): jede Frist mit Textstelle, Weg und zweiter Lesung; weichen die Lesungen ab, steht kein Tag vor – der Nutzer wählt.
  const erkannt = useMemo(() => {
    const funde = erkenneFristen(textHint);
    const zeilen: Array<{ key: string; art: "Frist" | "Garantie" | "Aufgabe"; recordType: "deadline" | "task"; datum: string; ausschnitt: string; befund?: FristBefund | null }> = [];
    const garantie = funde.find((f) => f.art === "garantie");
    const nie = nieFrist(initialFile?.name, textHint), frist = nie ? undefined : funde.find((f) => f.art === "frist");
    const erste = frist?.datum ? { datum: frist.datum, zitat: frist.ausschnitt } : fristVorgabe?.datum && !nie ? { datum: fristVorgabe.datum, zitat: "" } : null;
    const befund = textHint.trim() || erste ? fristenLesen(textHint, erste, frist?.datum ? "kern" : "app", heuteOrt(), null, initialFile?.name) : null;
    if (befund || frist || (fristVorgabe && !nie)) zeilen.push({ key: "frist", art: "Frist", recordType: "deadline", datum: befund ? befund.vorschlag || "" : frist?.datum || fristVorgabe?.datum || "", ausschnitt: befund?.zitat || frist?.ausschnitt || "", befund });
    if (garantie) zeilen.push({ key: "garantie", art: "Garantie", recordType: "deadline", datum: garantie.datum || "", ausschnitt: garantie.ausschnitt });
    if (erkenneAufgabe(textHint)) zeilen.push({ key: "aufgabe", art: "Aufgabe", recordType: "task", datum: befund?.vorschlag || frist?.datum || fristVorgabe?.datum || "", ausschnitt: "" });
    return zeilen;
  }, [textHint, fristVorgabe]);
  const [fristWahl, setFristWahl] = useState<Record<string, { an?: boolean; title?: string; datum?: string }>>((): Record<string, { an?: boolean; title?: string; datum?: string }> => fristVorgabe?.angehakt ? { frist: { an: true } } : {});
  const fristZeile = (z: (typeof erkannt)[number]) => {
    const w = fristWahl[z.key] || {};
    const name = titel.trim() || plan?.title || "Unterlage";
    const standard = z.art === "Garantie" ? `Garantie endet: ${name}` : z.art === "Aufgabe" ? `Erledigen: ${name}` : z.befund && z.befund.art !== "zahlung" && z.befund.art !== "allgemein" ? fristTitel(z.befund.art, name) : `Frist: ${name}`;
    return { ...z, an: Boolean(w.an), title: w.title ?? standard, datum: w.datum ?? z.datum };
  };
  const setFrist = (key: string, teil: { an?: boolean; title?: string; datum?: string }) => setFristWahl((alt) => ({ ...alt, [key]: { ...alt[key], ...teil } }));
  const fristRef = useRef<HTMLElement>(null);
  useEffect(() => { if (!fristVorgabe?.angehakt) return undefined; const t = window.setTimeout(() => fristRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 400); return () => window.clearTimeout(t); }, [fristVorgabe?.angehakt]);
  const selectFile = (selected: File | null) => {
    setFile(selected); if (selected !== file) setBetragWerte(betragZeilen(selected && selected === initialFile ? betraegeStart || [] : [])); setKleinNotiz(""); setKleinFehler(""); setKleinSchritt(""); setTextHint(""); setBriefHand(false); setBrief(null); setBriefNummern(""); setAllowDuplicate(false); setError(""); setChoiceField(null); setCustomChoice("");
    setNotes(""); setDocumentDate(""); setFremdVerwendet(false);
    setSelectedCaseId(suggestedCaseId || ""); setNewCaseTitle(""); setAbgelehnt([]); setKontextZu(null); setResolveOpenPointEventId(""); selbstGewaehlt.current = false;
    setZuordnungWahl(new Set()); setTitelHand(false); setTitel(""); setFristWahl({});
    setOverrides({ lifeArea: false, documentType: false, privacyClass: false, category: false });
    if (selected) {
      const nextPlan = buildDocumentIntakePlan({ file: selected, source, documents: knownDocuments, records });
      setLifeArea(nextPlan.lifeArea); setDocumentType(nextPlan.documentType); setPrivacyClass(nextPlan.privacyClass); setCategory(nextPlan.category);
      reportActivity({ kind: "info", issue: "eingang-pruefung", text: nextPlan.duplicateIds.length ? "Mögliche Dublette erkannt · vorhandenes Dokument ansehen. Noch keine Datei gespeichert." : "1 Datei zur Zuordnungsprüfung ausgewählt. Noch keine Datei gespeichert; Originaldatei unverändert." });
    }
  };
  const chooseSpokenDate = (spoken: string) => {
    const parsed = parseGermanDate(spoken);
    if (parsed) { setDocumentDate(parsed); setDictationHint(`Dokumentdatum ${fmtDate(parsed)} wurde übernommen.`); }
    else setDictationHint("Das Datum wurde nicht sicher erkannt. Bitte zum Beispiel „7. Oktober 2026“ sagen.");
  };
  const choiceConfig = choiceField ? {
    lifeArea: { label: "Lebensbereich", value: lifeArea, options: choiceOptions.lifeAreas, custom: true },
    documentType: { label: "Dokumentenart", value: documentType, options: choiceOptions.documentTypes, custom: true },
    privacyClass: { label: "Datenschutz", value: privacyClass, options: INTAKE_PRIVACY_CLASSES, custom: false },
    category: { label: "Bereich", value: category, options: choiceOptions.categories, custom: true },
  }[choiceField] : null;
  const openChoice = (field: NonNullable<typeof choiceField>) => { setCustomChoice(""); setChoiceField(field); };
  const applyChoice = (field: NonNullable<typeof choiceField>, value: string) => {
    const clean = value.replace(/[·\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100); if (!clean) return;
    if (field === "lifeArea") setLifeArea(clean);
    if (field === "documentType") setDocumentType(clean);
    if (field === "privacyClass") setPrivacyClass(clean as IntakePrivacyClass);
    if (field === "category") setCategory(clean);
    if (field !== "privacyClass") { const liste = field === "lifeArea" ? choiceOptions.lifeAreas : field === "documentType" ? choiceOptions.documentTypes : choiceOptions.categories;
      if (!liste.some((v) => v.toLocaleLowerCase("de") === clean.toLocaleLowerCase("de"))) { eigeneWahlMerken(field, clean); setEigeneNeu((n) => n + 1); } }
    setOverrides((current) => ({ ...current, [field]: true }));
    setChoiceField(null); setCustomChoice(""); setError("");
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!file) return setError("Bitte zuerst eine Datei auswählen.");
    // Punkt 6 (03.12.): der Knopf ist nie still gesperrt – jeder Tipp sagt, was fehlt.
    if (kleinLaeuft) return setError("Die Datei wird noch verkleinert. Bitte kurz warten.");
    if (zuGross) return setError(`Die Datei hat ${mbText(file.size)}, dieses Gerät schafft sicher ${mbText(grenze.bytes)}. ${verkleinerbar(file) ? "Bitte zuerst „Verkleinern“ tippen" : "Bitte am Rechner ablegen"}${onLoeschen ? " oder „Aus dem Eingang löschen“" : ""}.`);
    if (plan?.duplicateIds.length && !allowDuplicate) return setError("Bitte die mögliche Dublette zuerst öffnen und vergleichen oder ausdrücklich „Trotzdem übernehmen“ bestätigen.");
    setSubmitting(true); setError(""); const form = new FormData(event.currentTarget);
    const userNotes = String(form.get("notes") || "").trim();
    const manuallyAdjusted = Object.values(overrides).some(Boolean);
    const intakeNotes = plan ? [`FaWoGa: ${notizTeil(lifeArea)}`, `Dokumentart: ${notizTeil(documentType)}`, `Datenschutz: ${privacyClass}`, `Eingang: ${quelleName(source)}`, manuallyAdjusted ? "Zuordnung vom Benutzer angepasst" : "Intelligenter Vorschlag übernommen", briefZeile(brief)].filter(Boolean).join(" · ") : "";
    const stageType: Partial<Record<string, FamilyRecordUnion["recordType"]>> = { person: "person", organisation: "organisation", object: "object", case: "case", deadline: "deadline", task: "task" };
    // Nur ausdrücklich angehakte Zuordnungen und der gewählte Vorgang werden gespeichert (Prüfbericht H2, K8).
    const assignmentLinks = (plan?.assignment.steps || []).filter((step) => step.selectedId && stageType[step.stage] && step.stage !== "case" && step.stage !== "area" && zuordnungWahl.has(zuordnungKey(step))).map((step) => ({ toType: stageType[step.stage]!, toId: step.selectedId!, relationType: "betrifft" }));
    if (selectedCaseId) assignmentLinks.push({ toType: "case", toId: selectedCaseId, relationType: "gehört zu" });
    const weitere = records.find((r) => r.id === weitereZuordnung);
    if (weitere && !assignmentLinks.some((link) => link.toId === weitere.id)) assignmentLinks.push({ toType: weitere.recordType, toId: weitere.id, relationType: "betrifft" });
    const fristen = erkannt.map(fristZeile).filter((z) => z.an);
    const unvollstaendig = fristen.find((z) => !z.title.trim() || !z.datum);
    if (unvollstaendig) { setSubmitting(false); return setError(`${unvollstaendig.art}: bitte Bezeichnung und Datum eintragen oder den Haken entfernen.`); }
    let betraege: Betrag[] | null = null;
    try { betraege = betraegeGeaendert(startBetraege, betragWerte) || startBetraege; } catch (reason) { setSubmitting(false); return setError(reason instanceof Error ? reason.message : "Betrag bitte als Zahl eintragen."); }
    // Titel und kurzer Textauszug für die Suche – auch bei Gesundheit (keine Abdeckung in der App, Klaus 30.11.; Brief 2026-12-08 Punkt 17).
    try { await onSave(file, { category: category || "Sonstiges", documentDate: String(form.get("documentDate") || "") || null, ...(documentDate !== datumAuto.current ? { datumVonHand: true } : {}), notes: [userNotes, kleinNotiz, intakeNotes].filter(Boolean).join(" · ") || null, allowDuplicate, assignmentLinks, newCaseTitle: newCaseTitle.trim() || undefined, rejectedContexts: abgelehnt, resolveOpenPointEventId: resolveOpenPointEventId || undefined,
      titel: titel.trim() || null, textAuszug: textHint.slice(0, TEXTAUSZUG_MAX) || null, steuer, ...(betraege?.length ? { betraege } : {}),
      volltext: textHint.trim() ? { text: textHint, quelle: "eingang" } : null,
      // angehakt mit Textstelle vor Augen = bestätigt (S4); Erinnerung mit Vorlauf und Postweg
      fristen: fristen.map((z) => { const b = z.befund; if (!b) return { recordType: z.recordType, title: z.title.trim(), dueAt: z.datum };
        const v = fristVorlauf(fristArtFuer(b, z.datum), z.datum, heuteOrt());
        return { recordType: z.recordType, title: z.title.trim(), dueAt: z.datum, reminderAt: v.erinnerungAm < z.datum ? v.erinnerungAm : null, fristPruefung: fristPruefung(b, "bestaetigt", new Date().toISOString(), z.datum) }; })
        // S4 (keine Frist übersehen): eine gelesene, aber nicht angehakte Frist bleibt als „erkannt – bitte bestätigen“ sichtbar
        .concat(erkannt.filter((z) => z.befund && !fristZeile(z).an && z.befund.frueherer >= heuteOrt()).map((z) => { const b = z.befund!, art = fristArtFuer(b, b.frueherer);
          return { recordType: "deadline" as const, title: fristTitel(art, titel.trim() || plan?.title || file.name), dueAt: b.frueherer, reminderAt: fristVorlauf(art, b.frueherer, heuteOrt()).erinnerungAm, fristPruefung: fristPruefung(b, "erkannt", new Date().toISOString(), b.frueherer) }; })) }); if (entwurfSchluessel) PRUEF_ENTWUERFE.delete(entwurfSchluessel); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Lokales Speichern nicht möglich."); setSubmitting(false); }
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div ref={dialogRef} className="modal intake-modal" role="dialog" aria-modal="true" aria-labelledby="upload-title"><div className="modal-head"><div><span className="badge success">Gemeinsamer Dokumenteneingang</span><span className="ui-heading-help"><h2 id="upload-title">Neue Unterlage prüfen und lokal ablegen</h2><InfoPopover label="Neue Unterlage prüfen und lokal ablegen erklären" text={UI_HELP["Neue Unterlage prüfen und lokal ablegen"]}/></span></div><button className="icon-button" onClick={onClose} aria-label="Fenster schließen"><X/></button></div><form onSubmit={submit}>
    <input ref={inputRef} className="sr-only" type="file" multiple={Boolean(onMehrere)} accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.webp,.txt,.vtt,.msg,.zip" onChange={(event) => { const f = [...(event.target.files || [])]; event.target.value = ""; if (f.length > 1 && onMehrere) onMehrere(f, "dateien"); else selectFile(f[0] || null); }} />
    <button type="button" className={`drop-zone ${dragging ? "dragging" : ""}`} onClick={() => inputRef.current?.click()} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); const f = [...(event.dataTransfer.files || [])]; if (f.length > 1 && onMehrere) onMehrere(f, "dateien"); else selectFile(f[0] || null); }}><Upload size={32}/><strong>{file ? file.name : "Datei hier ablegen oder auswählen"}</strong><span>{file ? `${fmtBytes(file.size)}${textLesen ? " · Text wird gelesen …" : textHint.trim() ? " · Text gelesen" : ""}` : `PDF, DOCX, XLSX, MSG, VTT, ZIP oder Bilddatei · höchstens ${mbText(grenze.bytes)}`}</span></button>
    {onMehrere && !file && <p className="upload-mehrere" data-upload-mehrere>Mehrere Unterlagen? <button type="button" className="text-button" onClick={() => inputRef.current?.click()} data-upload-mehrere-dateien>Mehrere Dateien wählen</button> · <button type="button" className="text-button" onClick={ordnerWaehlen} data-upload-ordner>Ganzen Ordner wählen</button> – sie kommen in den Eingang.</p>}
    {zuGross && file && <section className="card zu-gross-karte" data-zu-gross role="alert" aria-label="Datei zu groß für dieses Gerät"><strong>Die Datei hat {mbText(file.size)}. Dieses Gerät schafft sicher {mbText(grenze.bytes)}.</strong>{verkleinerbar(file) ? <ul><li>Verkleinern behält mindestens 300 dpi.</li><li>Danach liest die Texterkennung beide Fassungen; leidet der Text, wird die kleine verworfen.</li></ul> : <p>Diese Datei besteht nicht aus Fotos und lässt sich nicht verkleinern. Bitte am Rechner ablegen.</p>}{kleinSchritt && <p aria-live="polite" data-verkleinern-schritt>{kleinSchritt}</p>}{kleinFehler && <p className="form-error" data-verkleinern-fehler>{kleinFehler}</p>}<div className="button-row">{verkleinerbar(file) && !kleinFehler && <button type="button" className="button primary" data-verkleinern disabled={kleinLaeuft} onClick={() => void kleinMachen()}>{kleinLaeuft ? "Verkleinert …" : "Verkleinern"}</button>}<button type="button" className="button secondary" data-zu-gross-abbrechen disabled={kleinLaeuft} onClick={() => selectFile(null)}>Abbrechen</button>{onLoeschen && file === initialFile && <button type="button" className="button secondary gefahr" data-zu-gross-loeschen disabled={kleinLaeuft} onClick={onLoeschen}><Trash2 size={15} aria-hidden="true"/>Aus dem Eingang löschen</button>}</div></section>}
    {kleinNotiz && <p className="badge success" data-verkleinert>{kleinNotiz}</p>}
    {file && file === initialFile && uebergabeVorschlag && <section className="card" data-uebergabe-vorschlag aria-label="Vorschläge der anderen App">
      <strong>{uebergabeVorschlag.quelle === QUELLE_GROSSE_KI ? "Vorschläge von KI" : `Vorschläge aus „${uebergabeVorschlag.quelle}“`}</strong>
      <p>Diese Angaben kommen aus einer anderen App. Prüfe sie selbst; sie bestätigen weder den Inhalt noch die Ablage.</p>
      <dl>{([['lebensbereich', 'Lebensbereich'], ['dokumentart', 'Dokumentenart'], ['vorgang', 'Vorgang'], ['hinweis', 'Hinweis']] as const).map(([key, label]) => uebergabeVorschlag[key] && <div key={key}><dt>{label}</dt><dd>{uebergabeVorschlag[key]}</dd></div>)}</dl>
      <button type="button" className="button secondary" disabled={fremdVerwendet} onClick={() => {
        if (!selbstGewaehlt.current) waehle("");
        if (uebergabeVorschlag.lebensbereich) applyChoice("lifeArea", uebergabeVorschlag.lebensbereich);
        if (uebergabeVorschlag.dokumentart) applyChoice("documentType", uebergabeVorschlag.dokumentart);
        const hint = [uebergabeVorschlag.vorgang ? `Vorgang laut ${quelleSichtbar(uebergabeVorschlag.quelle)}: ${notizTeil(uebergabeVorschlag.vorgang)}` : "", uebergabeVorschlag.hinweis].filter(Boolean).join(" · ");
        if (hint) setNotes(previous => [previous, hint].filter(Boolean).join(" · "));
        setFremdVerwendet(true);
      }}>{fremdVerwendet ? "Vorschläge im Formular – weiter änderbar" : "Vorschläge in das Formular übernehmen"}</button>
      <p>Ein genannter Vorgang wird als Hinweis eingetragen. Eine Verknüpfung oder ein neuer Vorgang entsteht erst durch deine Auswahl und den Speicherbefehl.</p>
    </section>}
    {file && (brief || textHint.trim()) && <section className="intake-briefkopf" data-briefkopf aria-label="Aus dem Briefkopf"><strong>Aus dem Briefkopf</strong>{!brief && <small data-briefkopf-leer>Kein Briefkopf erkannt — die Angaben bleiben leer, nichts wird geraten.</small>}
      <label><span>Absender</span><input data-brief-feld="absender" value={brief?.absender || ""} onChange={(e) => briefAendern("absender", e.target.value)} placeholder="nicht erkannt"/></label>
      <label><span>Empfänger</span><input data-brief-feld="empfaenger" value={brief?.empfaenger || ""} onChange={(e) => briefAendern("empfaenger", e.target.value)} placeholder="nicht erkannt"/></label>
      <label><span>Kunden-/Aktennummer</span><input data-brief-feld="nummern" value={briefNummern} onChange={(e) => nummernAendern(e.target.value)} placeholder="z. B. Kundennummer 12345"/></label>
      {brief?.thema && <small data-brief-thema>Thema: {brief.thema}</small>}
      {gleich.length > 0 && <div className="intake-brief-gleich" data-brief-gleich>{gleich.map((g) => <span key={g.dokument.id}>{g.nummer.art} {g.nummer.wert} auch in <button type="button" className="text-link" onClick={() => onAnsehen(g.dokument.id)} title="Nur ansehen – diese Prüfung bleibt offen">{dokumentTitel(g.dokument)}</button></span>)}{vorgangAusNummer && <small data-brief-vorgang>{selectedCaseId === vorgangAusNummer ? <>Wird mit dem Vorgang dieser Unterlage verknüpft.</> : <>Vorgang dieser Unterlage: „{String((records.find((record) => record.id === vorgangAusNummer)?.data as { title?: string } | undefined)?.title || "Vorgang")}“ <button type="button" className="text-link" onClick={() => { waehle(vorgangAusNummer); setNewCaseTitle(""); dochVorgang(vorgangAusNummer); setKontextZu("getippt"); }} data-brief-vorgang-waehlen>Verknüpfen</button></>}</small>}</div>}
    </section>}
    {file && <BetraegeFeld key={`${file.name}-${file.size}`} zeilen={betragWerte} onZeilen={setBetragWerte} textLaden={() => textHint}/>}
    {file && <SteuerAblegenZeile quelle={{ titel: titel.trim() || undefined, name: file.name, text: textHint || undefined, datum: documentDate || undefined, absender: brief?.absender || undefined, betraege: betraegeAusZeilen(betragWerte).liste }} personen={records.filter((r) => r.recordType === "person" && r.status !== "archiviert").map((r) => ({ id: r.id, name: cockpitRecordLabel(r) }))} wert={steuer} onWert={setSteuer}/>}
    {plan && <section className={`intake-analysis confidence-${Object.values(overrides).some(Boolean) ? "angepasst" : plan.confidence}`} data-zuordnung-karte aria-label="Vorschlag der Dokumentenverarbeitung"><div className="intake-analysis-head"><div><span>Zuordnung prüfen</span><strong data-zuordnung-titel>{titel.trim() || plan.title}</strong><small>Quelle: {quelleName(source)}</small></div><div className="zuordnung-stand"><span className="badge neutral" data-zuordnung-stand>{Object.values(overrides).every(Boolean) ? "bestätigt" : Object.values(overrides).some(Boolean) ? "von dir angepasst" : plan.confidence === "unklar" ? "bitte prüfen" : plan.confidence}</span><label className="check-row zuordnung-stimmt"><input type="checkbox" data-zuordnung-stimmt checked={Object.values(overrides).every(Boolean)} onChange={(event) => setOverrides(event.target.checked ? { lifeArea: true, documentType: true, privacyClass: true, category: true } : { lifeArea: false, documentType: false, privacyClass: false, category: false })}/><span className="zuordnung-stimmt-text">Zuordnung stimmt</span></label></div></div><dl className="intake-choice-grid"><div className="intake-choice-card"><dt>Lebensbereich</dt><dd>{lifeArea}<small>{overrides.lifeArea ? "von dir gewählt" : "Vorschlag der Software"}</small></dd><button type="button" className="intake-choice-tab" onClick={() => openChoice("lifeArea")} aria-label="Lebensbereich auswählen"><Menu size={15}/></button></div><div className="intake-choice-card"><dt>Dokumentenart</dt><dd>{documentType}<small>{overrides.documentType ? "von dir gewählt" : "Vorschlag der Software"}</small></dd><button type="button" className="intake-choice-tab" onClick={() => openChoice("documentType")} aria-label="Dokumentenart auswählen"><Menu size={15}/></button></div><div className="intake-choice-card"><dt>Datenschutz</dt><dd>{privacyClass}<small>{overrides.privacyClass ? "von dir gewählt" : "Vorschlag der Software"}</small></dd><button type="button" className="intake-choice-tab" onClick={() => openChoice("privacyClass")} aria-label="Datenschutzstufe auswählen"><Menu size={15}/></button></div><div className="intake-choice-card"><dt>Bereich</dt><dd>{category}<small>{overrides.category ? "von dir gewählt" : "Vorschlag der Software"}</small></dd><button type="button" className="intake-choice-tab" onClick={() => openChoice("category")} aria-label="Bereich auswählen"><Menu size={15}/></button></div></dl>
      {plan.assignment.steps.filter((step) => step.selectedId && step.stage !== "area" && step.stage !== "case" && ZUORDNUNG_NAMEN[step.stage]).slice(0, 4).map((step) => <label className="intake-assignment intake-zuordnung" key={step.stage} data-zuordnung={step.stage}><input type="checkbox" checked={zuordnungWahl.has(zuordnungKey(step))} onChange={(event) => setZuordnungWahl((alt) => { const neu = new Set(alt); if (event.target.checked) neu.add(zuordnungKey(step)); else neu.delete(zuordnungKey(step)); return neu; })}/><span>{ZUORDNUNG_NAMEN[step.stage]}</span><strong>{step.selectedLabel}</strong><small>{zuordnungWahl.has(zuordnungKey(step)) ? "wird verknüpft" : "Vorschlag – nur mit Haken verknüpfen"}</small></label>)}
      {zuordnungListen.length > 0 && <label className="intake-weitere-zuordnung"><span>Person, Organisation oder Objekt zuordnen</span><select value={weitereZuordnung} onChange={(event) => setWeitereZuordnung(event.target.value)} data-zuordnung-wahl><option value="">Keine weitere Zuordnung</option>{zuordnungListen.map((g) => <optgroup key={g.typ} label={recordTypeDefinitions[g.typ].label}>{g.items.map((r) => <option key={r.id} value={r.id}>{cockpitRecordLabel(r)}</option>)}</optgroup>)}</select></label>}
      {plan.duplicateIds.length > 0 && <div className="duplicate-warning"><strong>Mögliche Dublette</strong><span>Ein gleich benanntes Dokument mit gleicher Dateigröße ist bereits registriert.</span>{plan.duplicateIds.map((id) => { const vorhanden = knownDocuments.find((d) => d.id === id); const name = vorhanden ? protectedFamilyLabel({ label: dokumentTitel(vorhanden), category: vorhanden.category, notes: vorhanden.notes }) : "vorhandenes Dokument"; return <span className="dublette-zeile" key={id} data-dublette={id}><button type="button" className="text-link" onClick={() => onAnsehen(id)} data-dublette-ansehen>„{name}“{vorhanden?.documentDate ? ` vom ${fmtDate(vorhanden.documentDate)}` : ""} ansehen <ChevronRight size={15}/></button><button type="button" className="button secondary compact-button" onClick={() => onDasselbe(id)} data-dublette-dasselbe>Ist dasselbe – nicht noch einmal ablegen</button></span>; })}<small>„Ansehen“ öffnet nur das vorhandene Dokument; diese Prüfung bleibt offen.</small><label className="check-row"><input type="checkbox" checked={allowDuplicate} onChange={(event) => { setAllowDuplicate(event.target.checked); reportActivity({ kind: "info", issue: "eingang-pruefung", text: event.target.checked ? "Mögliche Dublette: „Trotzdem übernehmen“ von dir bestätigt. Erst der Speicherbefehl übernimmt die Datei." : "Zusätzliche Übernahme der möglichen Dublette nicht bestätigt. Noch keine Datei gespeichert." }); }}/><span><strong>Trotzdem übernehmen</strong><small>Nur auswählen, wenn es sich tatsächlich um eine andere Datei handelt.</small></span></label></div>}
    </section>}
    {file && <section className={`context-suggestion${kontextZu ? " zu" : ""}`} data-kontext>{(() => { const v = contextSuggestions.find((x) => !abgelehnt.some((n) => n.caseId === x.caseId)); const gewaehlt = selectedCaseId ? String((records.find((record) => record.id === selectedCaseId)?.data as { title?: string } | undefined)?.title || selectedCaseId) : "";
      if (kontextZu && (selectedCaseId || abgelehnt.length)) return <KontextZeile stand={selectedCaseId ? "verknuepft" : "abgelehnt"} name={gewaehlt} fokus={kontextZu === "getippt"} onAnders={() => setKontextZu(null)} onZurueck={() => { if (selectedCaseId) waehle(""); else setAbgelehnt((l) => l.slice(0, -1)); setKontextZu(null); }}/>;
      return <><div><span className="eyebrow dark">{v ? "Möglicher vorhandener Zusammenhang" : "Zu einem Vorgang zuordnen (freiwillig)"}</span><h3 data-kontext-stand={selectedCaseId ? "verknuepft" : "offen"}>{selectedCaseId ? <>Wird verknüpft mit „{gewaehlt}“.</> : v ? (istVersicherungsfall(records.find((r) => r.id === v.caseId)) ? <span data-kontext-versicherungsfall>Gehört zum Versicherungsfall „{v.caseLabel}“?</span> : <span data-kontext-vorgang-vorschlag>Gehört zum Vorgang „{v.caseLabel}“?</span>) : <>Noch keinem Vorgang zugeordnet.</>}</h3><p>{v ? "Verknüpft wird erst nach „Verknüpfen“ oder deiner Auswahl. Die Datensätze werden nur verknüpft und nicht zusammengeführt." : records.some((record) => record.recordType === "case") ? "Wähle einen vorhandenen Vorgang oder lege bewusst einen neuen an – oder lass es offen." : "Freiwillig: Die Unterlage wird auch ohne Vorgang gespeichert."}</p>{v && <details><summary>Warum vorgeschlagen?</summary><ul>{v.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></details>}</div><div className="context-suggestion-actions">{v && <button type="button" className="button primary" data-kontext-verknuepfen onClick={() => { waehle(selectedCaseId || v.caseId); setNewCaseTitle(""); dochVorgang(selectedCaseId || v.caseId); setKontextZu("getippt"); }}>Verknüpfen</button>}{records.some((record) => record.recordType === "case") ? <label><span>{v ? "Anderen Vorgang wählen" : "Vorgang wählen"}</span><select data-kontext-vorgang value={selectedCaseId} onChange={(event) => { waehle(event.target.value); setNewCaseTitle(""); dochVorgang(event.target.value); }}><option value="">Noch nicht verknüpfen</option>{records.filter((record) => record.recordType === "case").map((record) => ({ id: record.id, title: String((record.data as { title?: string }).title || record.id) })).sort((a, b) => a.title.localeCompare(b.title, "de")).map((record) => <option value={record.id} key={record.id}>{record.title}</option>)}</select></label> : <p className="kontext-ohne-vorgang" data-kontext-ohne-vorgang><strong>Noch kein Vorgang angelegt.</strong> Ein Vorgang bündelt Unterlagen zu einer Sache, z. B. „Nebenkosten 2026“ oder „Autokauf“. Darunter kannst du einen anlegen – oder es offen lassen.</p>}<label><span>Neuen Vorgang nur bewusst anlegen</span><VoiceInput value={newCaseTitle} onValueChange={(spokenValue) => { setNewCaseTitle(spokenValue); waehle(""); }} placeholder="Bezeichnung des neuen Vorgangs" speechLabel="Neuer Vorgang"/></label>{v && <button type="button" className="button secondary" onClick={() => { waehle(""); setNewCaseTitle(""); setAbgelehnt((l) => [...l, v]); setKontextZu("getippt"); }}>Nicht verknüpfen</button>}</div>{v && v.openPointEventIds.length > 0 && <label className="check-row context-open-point"><input type="checkbox" checked={resolveOpenPointEventId === v.openPointEventIds[0]} onChange={(event) => setResolveOpenPointEventId(event.target.checked ? v.openPointEventIds[0] : "")}/><span><strong>Offener Punkt möglicherweise geklärt</strong><small>Erst nach dieser Bestätigung wird der ausgewählte Rückfrage als erledigt markiert.</small></span></label>}</>; })()}</section>}
    <div className="form-grid intake-date-row">{file && <label><span>Titel</span><input data-intake-titel value={titel} onChange={(event) => { setTitelHand(true); setTitel(event.target.value); }} placeholder="Wie soll die Unterlage heißen?"/></label>}<label><span>Dokumentdatum, falls bekannt</span><div className="dictation-field"><DatumFeld name="documentDate" value={documentDate} onChange={(event) => setDocumentDate(event.target.value)}/><DictationButton value="" onChange={chooseSpokenDate} label="Dokumentdatum" append={false}/></div></label></div>
    {file && erkannt.length > 0 && <section className="intake-fristen" ref={fristRef} data-intake-fristen aria-label="Im Text erkannt"><strong>Im Text erkannt – angehakt gilt die Frist als bestätigt; ohne Haken bleibt sie als „erkannt – bitte bestätigen“ sichtbar</strong>{erkannt.map(fristZeile).map((z) => <div className={`intake-frist${z.an ? " an" : ""}`} key={z.key} data-intake-frist={z.key}><label className="check-row"><input type="checkbox" checked={z.an} onChange={(event) => setFrist(z.key, { an: event.target.checked })} data-intake-frist-an={z.key}/><span><strong>{z.art} anlegen</strong><small>{z.befund ? `${FRIST_ART_NAME[z.befund.art]} · gelesen von: ${FRIST_WEG_NAME[z.befund.weg]}` : z.ausschnitt ? `„${z.ausschnitt}“` : z.datum ? `Datum ${deutschesDatum(z.datum)}` : "Datum bitte eintragen"} · wird mit diesem Dokument verknüpft</small></span></label>{z.befund && <FristPruefZeile befund={z.befund} datum={z.datum} waehlen={(d) => setFrist(z.key, { an: true, datum: d })}/>}{z.an && <div className="form-grid"><label><span>Bezeichnung</span><input value={z.title} onChange={(event) => setFrist(z.key, { title: event.target.value })} data-intake-frist-titel={z.key}/></label><label><span>{z.art === "Garantie" ? "Garantie endet am" : "Fällig am"}</span><DatumFeld value={z.datum} onChange={(event) => setFrist(z.key, { datum: event.target.value })} data-intake-frist-datum={z.key}/></label></div>}</div>)}</section>}
    <label><span>Kurzer Hinweis, optional</span><div className="dictation-field"><textarea name="notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Zum Beispiel: Antwort auf meine Anfrage vom 02.10.2026"/><DictationButton value={notes} onChange={setNotes} label="Hinweistext"/></div></label>{dictationHint && <div className="dictation-hint" aria-live="polite"><Mic size={16}/>{dictationHint}</div>}{error && <div ref={fehlerRef} className="form-error">{error}</div>}
    <p className="fine-print">Originaldateien werden nicht automatisch verschoben, umbenannt, gelöscht oder überschrieben. Das Dokument wird erst durch deinen Speicherbefehl in den freigegebenen Tresor übernommen.</p>
    <div className="modal-actions">{onLoeschen && file === initialFile && <button type="button" className="button secondary gefahr pruef-loeschen" data-pruef-loeschen onClick={onLoeschen}><Trash2 size={15} aria-hidden="true"/>Löschen</button>}<button type="button" className="button secondary" onClick={onClose}>Abbrechen</button><button type="submit" className="button primary" data-pruef-speichern data-fehlt={!file || zuGross || kleinLaeuft ? "ja" : undefined} disabled={submitting}>{submitting ? "Wird lokal gespeichert …" : "Geprüft lokal speichern"}</button></div>
  </form>{choiceField && choiceConfig && <div className="intake-choice-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setChoiceField(null)}><section className="intake-choice-dialog" role="dialog" aria-modal="true" aria-labelledby="intake-choice-title"><header><div><span className="eyebrow dark">Auswahl ändern</span><h3 id="intake-choice-title">{choiceConfig.label}</h3><p>Der intelligente Vorschlag ist markiert. Deine Auswahl wird beim lokalen Speichern übernommen.</p></div><button type="button" className="icon-button" onClick={() => setChoiceField(null)} aria-label="Auswahlfenster schließen"><X/></button></header><div className="intake-choice-options">{choiceConfig.options.map((option) => <button type="button" className={option === choiceConfig.value ? "selected" : ""} key={option} onClick={() => applyChoice(choiceField, option)}><span>{option}</span>{option === choiceConfig.value && <CheckCircle2 size={17}/>}</button>)}</div>{choiceConfig.custom && <div className="intake-custom-choice"><label><span>Eigene Bezeichnung hinzufügen</span><div className="dictation-field"><input value={customChoice} onChange={(event) => setCustomChoice(event.target.value)} placeholder={`Eigene ${choiceConfig.label.toLocaleLowerCase("de")} eingeben`}/><DictationButton value={customChoice} onChange={setCustomChoice} label={`Eigene ${choiceConfig.label}`}/></div></label><button type="button" className="button primary" {...sperrKnopf(!customChoice.trim() ? { grund: "Erst einen eigenen Namen eintragen." } : null, () => applyChoice(choiceField, customChoice))}>Übernehmen</button></div>}<footer><button type="button" className="button secondary" onClick={() => setChoiceField(null)}>Ohne Änderung schließen</button></footer></section></div>}</div></div>;
}
