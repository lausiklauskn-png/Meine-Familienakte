/** Bedeutungssuche, die von selbst mitläuft (2.28.144). Klaus' Regel: erst stehen die Worttreffer da, danach sucht immer auch die Bedeutung – egal, ob und wie viele
 *  Worttreffer es gibt, denn ein falscher Worttreffer darf den richtigen nicht verhindern. Gesucht wird in dem, was schon gerechnet ist, auch mitten im Aufbau. */
import { useEffect, useMemo, useRef, useState } from "react";
import { alltagsFrage } from "../lib/alltagswoerter";
import { BEREICH_SEITEN } from "../lib/bereich-seiten";
import { DOCUMENT_AREA_GROUPS } from "../lib/document-library";
import { normalizeFamilySearch, type FamilySearchInterpretation } from "../lib/family-search";
import { demoActive } from "../lib/demo-workspace";
import { getVaultSummary } from "./local-vault";
import { aufbauAbonnieren, aufbauStand, bedeutungLaeuft, bedeutungNochmal, bedeutungPause, bedeutungRuntime, bedeutungVorrang, modelleAnschliessen, nutzbareStufe, restText, type AufbauStand } from "./bedeutung-aufbau";
import { MEANING_MODELS, bedeutungFrist } from "./private-meaning-runtime";
import { schnellSuchen, type SchnellTreffer } from "./private-meaning-index";

/** keine: dieses Gerät kann es nicht oder die Frage ist nur Nummer/Datum · einrichten: kein Modell geladen · leer: noch nichts gerechnet · teil: gesucht, aber nicht alles gelesen */
export type BedeutungStand = { art: "keine" | "einrichten" | "sucht" | "leer" | "angehalten" | "rechnet" | "teil" | "fertig" | "fehler"; text: string };
/** Reine Nummern und Daten sucht nur die Wortsuche. */
export const brauchtBedeutung = (i: FamilySearchInterpretation) => [i, ...i.alternatives].some((t) => t.groups.some((g) => g.alltag || /\p{L}{3}/u.test(g.word)));
/** Wo liegt so etwas wohl? Aus Alltagswort und erkanntem Bereich, naheliegendster zuerst. */
export function naheBereiche(i: FamilySearchInterpretation): string[] {
  const b = [...alltagsFrage(normalizeFamilySearch(i.original)).gruppen.flatMap((g) => g.bereiche), ...i.intents.map((x) => BEREICH_SEITEN[x.id]?.bereich).filter((x): x is string => Boolean(x))];
  return [...new Set(b.flatMap((x) => DOCUMENT_AREA_GROUPS[x] || [x]))];
}
const zeile = (s: AufbauStand): string => s.liest ? `liest noch Texte: ${s.liest.n} von ${s.liest.von}` : `rechnet noch: ${s.done} von ${s.total}${s.restMs !== null ? ` · ${restText(s.restMs)}` : ""} · sucht schon im Fertigen`;

let ruhe = 0;
export function useBedeutungSuche(handle: FileSystemDirectoryHandle | null, frage: string, deutung: FamilySearchInterpretation, gueltig: ReadonlySet<string>): { stand: BedeutungStand; treffer: SchnellTreffer[]; nochmal: () => void } {
  const [r, setR] = useState<{ frage: string; treffer: SchnellTreffer[]; art: BedeutungStand["art"]; n?: number; von?: number }>({ frage: "", treffer: [], art: "sucht" }), [auf, setAuf] = useState<AufbauStand>(() => aufbauStand());
  const [mal, setMal] = useState(0); useEffect(() => aufbauAbonnieren(setAuf), []);
  const passt = useMemo(() => Boolean(frage.trim()) && brauchtBedeutung(deutung) && !demoActive(), [frage, deutung]);
  const ids = useRef(gueltig); ids.current = gueltig;
  // beim Aufbau etwa alle 20 Abschnitte noch einmal nachsehen (nur Rechnen im Speicher, die Frage ist gemerkt)
  const schub = auf.laeuft ? Math.floor(auf.done / 20) : -1;
  useEffect(() => {
    if (!passt || !handle) return; let lebt = true; bedeutungVorrang(naheBereiche(deutung)); window.clearTimeout(ruhe);
    // 2.28.145: „Sucht …“ endet immer. Der Wächter des Modells meldet Schweigen (30 s, einmal frisch geladen); diese Uhr fängt den Rest ab, etwa einen Speicher, der nicht antwortet. Kommt die Antwort doch noch, gilt sie.
    let uhr = 0; const warten = () => { uhr = window.setTimeout(() => { if (!lebt) return; if (bedeutungRuntime().laedt) warten(); else setR((alt) => alt.frage === frage ? alt : { frage, treffer: [], art: "fehler" }); }, bedeutungFrist(30_000) * 3); }; warten();
    const t = window.setTimeout(() => void (async () => {
      try {
        const plugin = modelleAnschliessen(); if (!plugin) { if (lebt) setR({ frage, treffer: [], art: "keine" }); return; }
        const scope = (await getVaultSummary(handle)).vaultId, stufe = await nutzbareStufe(scope); if (!lebt) return;
        if (!stufe) { setR({ frage, treffer: [], art: "einrichten" }); return; }
        const e = await schnellSuchen({ scope, frage: frage.slice(0, 500), model: MEANING_MODELS[stufe], gueltig: (id) => ids.current.has(id), embed: (text, model) => bedeutungRuntime().embed(text, model, 30_000) });
        if (lebt) setR({ frage, treffer: e?.treffer || [], art: !e ? "leer" : e.unterlagen < e.soll ? "teil" : "fertig", n: e?.unterlagen, von: e?.soll });
      } catch (e) { if (lebt && !(e instanceof DOMException && e.name === "AbortError")) { console.warn("Bedeutungssuche", e); setR({ frage, treffer: [], art: "fehler" }); } } finally { window.clearTimeout(uhr); }
      // Das Modell braucht viel Arbeitsspeicher: fünf Minuten nach der letzten Frage wieder frei (außer es wird gerade gerechnet)
      ruhe = window.setTimeout(() => { if (!bedeutungLaeuft()) bedeutungRuntime().stop(); }, 5 * 60_000);
    })(), 350);
    return () => { lebt = false; window.clearTimeout(t); window.clearTimeout(uhr); };
  }, [passt, handle, frage, deutung, schub, mal]);
  const da = r.frage === frage;
  const art: BedeutungStand["art"] = !passt || !handle ? "keine" : !da ? "sucht" : r.art === "einrichten" || r.art === "keine" || r.art === "fehler" ? r.art : auf.laeuft ? "rechnet" : auf.angehalten || bedeutungPause() ? "angehalten" : auf.fehler ? "teil" : r.art;
  const text = { keine: "", einrichten: "Bedeutungssuche ist noch nicht eingerichtet", sucht: "Sucht auch nach der Bedeutung …", leer: "Bedeutungssuche bereitet deine Unterlagen gleich auf", angehalten: `Bedeutungssuche angehalten${auf.total ? ` bei ${auf.done} von ${auf.total}` : ""} · sucht im Fertigen`, rechnet: `Bedeutungssuche ${zeile(auf)}`, teil: auf.fehler && !(r.n && r.von && r.n < r.von) ? `Bedeutungssuche konnte nicht weiterlesen${/Quota/.test(String((auf.fehler as Error)?.name || auf.fehler)) ? " – der Speicher ist voll" : ""}${r.n ? " · sucht im Fertigen" : ""}` : r.n ? `Nach Bedeutung gesucht in ${r.n} von ${r.von} Einträgen – der Rest ließ sich noch nicht lesen` : `Bedeutungssuche konnte noch nichts lesen (0 von ${r.von} Einträgen)`, fertig: "Auch nach Bedeutung gesucht", fehler: "Bedeutungssuche antwortet gerade nicht – die Worttreffer gelten" }[art];
  return { stand: { art, text }, treffer: da ? r.treffer : [], nochmal: () => { setR({ frage: "", treffer: [], art: "sucht" }); setMal((x) => x + 1); bedeutungNochmal(); } };
}
