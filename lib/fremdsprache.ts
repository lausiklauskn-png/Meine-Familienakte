// Zwischenlösung (2.28.138, HS5 22.12.2026, Fund aus Workflow PDF Pro): die Maske kennt deutsche Briefe. In englischen, russischen, polnischen …
// Texten bleiben Namen, Anschriften und Ausweisnummern großteils lesbar, ohne dass der Wächter es merkt. Darum erkennt diese Datei Text in einer
// anderen Sprache; die App fragt dann, bevor er an eine KI geht (app/fremd-frage.ts). Eigene Regeln für andere Sprachen folgen aus Workflow PDF Pro.
// Ohne Importe, ohne DOM, ohne Netz – so auch für die anderen Apps (`fremdsprachig`, `fremdOffen`, `fremdErlauben`, `FREMD_FRAGE`).

/** Fester Satz der Rückfrage – nie mit Inhalt aus dem Text. */
export const FREMD_FRAGE = "Text in einer anderen Sprache\n\nIn diesem Auftrag steht Text, der nicht deutsch ist. Namen, Anschriften und Nummern werden darin nicht sicher verdeckt. Trotzdem weitergeben?";
export const FREMD_NEIN = "Nicht weitergegeben: Text in einer anderen Sprache wird nicht sicher verdeckt.";

const satz = (s: string) => new Set(s.split(/\s+/).filter(Boolean));
/** Wörter, die es im Deutschen so nicht gibt oder die dort kaum allein stehen – Zweideutiges (was, will, die, des, du, in, an, am, per, es, er, da) fehlt mit Absicht. */
const FREMD = satz(`the and you your yours of to is are were with for from this that these those have has had would should could please by at on be been our we he she his they their its as or if but which who what when where there here can must pay paid due amount regards sincerely thank thanks not my me him them about after before until than then also into any all no yes do does did lives born address phone
le la les un une et est dans pour sur avec vous votre vos nous notre que qui par au aux ce cette je ne pas sont être avez merci bonjour cordialement
el los las del una por para con como su sus usted que se gracias il lo gli di che è sono della delle dei nel grazie suo sua os não com seu obrigado são uma
het een de en uw ik niet voor met naar bij deze dat wij zijn
na do nie się jest że oraz dla od przez proszę dziękuję jestem ze są
ve bir bu için ile lütfen olarak değil teşekkür ederim
se že je pro prosím děkuji jste není și în cu este pentru nu vă mulțumesc za molimo hvala az és egy nem hogy kérjük köszönjük
och att det är som på ett för inte jag och og ikke til jeg`);
/** Anrede, Anschrift, Ausweis in anderen Sprachen – zählen mehr: genau dort stehen die Angaben, die lesbar blieben. */
const STARK = satz(`dear mr mrs miss street road avenue lane passport ssn monsieur madame rue passeport señor señora calle estimado estimada pasaporte signor signora gentile senhor senhora rua geachte mevrouw meneer straat
pan pani szanowna szanowny ul ulica paszport sayın sokak caddesi mahallesi pasaport vážený vážená ulice stimate stimată strada poštovani poštovana tisztelt utca kære kära`);
const DEUTSCH = satz(`der die das den dem des und ist sind ein eine einen einem einer eines nicht mit auf für von vom zu zum zur im bei nach sich wir sie ihr ihre ihrer ihren ihrem ihnen ich du es er wird werden wurde haben hat habe bitte oder auch als wie bis aus über unter durch dass wenn sehr geehrte geehrter geehrten frau herr herrn straße nr rechnung betrag datum vertrag seite uhr kein keine nur noch aber dieser diese dieses am sowie wurden kann können muss müssen soll zahlen anbei hiermit gemäß bzw jahr monat`);
const ANDERE_SCHRIFT = /[\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Devanagari}\p{Script=Georgian}\p{Script=Armenian}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Ethiopic}]/u;
/** Zeichen, die im Deutschen nicht vorkommen (Namen tragen sie auch, darum nur ein halber Punkt). */
const FREMDE_ZEICHEN = /[ąćęłńśźżçğışřčěůďťňőűñãõăâîșțøåæœšžđëïûêôíóúáýò]/u;
const AB_LATEIN = 4, AB_SCHRIFT = 8;
const aus = () => !!(globalThis as { __fremdAlt?: boolean }).__fremdAlt; // Gegenprobe: Stand bis 2.28.137
const woerter = (text: string) => text.replace(/⟦[^⟧]*⟧/g, " ").match(/[\p{L}\p{M}]+/gu) || [];

/**
 * Steht in dem Text ein Stück in einer anderen Sprache? Auch ein fremder Brief mitten in einem deutschen Auftrag zählt: gesucht wird das Stück
 * mit den meisten fremden und wenigsten deutschen Wörtern (ein Durchgang). Einzelne fremde Namen und Produktnamen reichen nicht.
 */
export function fremdsprachig(text: string): boolean {
  if (aus()) return false;
  let schrift = 0, stand = 0;
  for (const w of woerter(String(text || ""))) {
    if (ANDERE_SCHRIFT.test(w)) { schrift += [...w].length; if (schrift >= AB_SCHRIFT) return true; continue; }
    const k = w.toLocaleLowerCase("de");
    if (w.length < 2 || (w.length <= 3 && w === w.toLocaleUpperCase("de"))) continue; // „IT“, „OR“, „A“
    const p = STARK.has(k) ? 2.5 : FREMD.has(k) ? 1 : DEUTSCH.has(k) || k.includes("ß") ? -1.5 : FREMDE_ZEICHEN.test(k) ? 0.5 : -0.15;
    stand = Math.max(0, stand + p); if (stand >= AB_LATEIN) return true;
  }
  return false;
}

let erlaubt = "";
const glatt = (t: string) => woerter(t).join(" ").toLocaleLowerCase("de");
/** „Trotzdem weitergeben“: gilt für genau diesen Text (auch in Teilen, die ihn enthalten), bis die App geschlossen wird. Nichts davon wird gespeichert. */
export function fremdErlauben(text: string): void { erlaubt = `${erlaubt}\n${glatt(text)}`.slice(-2_000_000); }
export function fremdVergessen(): void { erlaubt = ""; }
/** Fremdsprachiger Text, der noch nicht freigegeben ist. Schon freigegebene Zeilen zählen nicht noch einmal. */
export function fremdOffen(text: string): boolean {
  const t = String(text || ""); if (!fremdsprachig(t)) return false;
  if (!erlaubt) return true;
  return fremdsprachig(t.split("\n").filter((z) => { const g = glatt(z); return !g || !erlaubt.includes(g); }).join("\n"));
}
