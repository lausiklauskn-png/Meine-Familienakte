// Rückfragen und Eingaben als Dialog innerhalb der Seite.
// Ersetzt window.confirm() und window.prompt(), die in eingebetteten Seiten
// (z. B. als Link auf claude.ai) vom Browser unterdrückt werden.

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Knopf einer Auswahl; der erste ist der Hauptknopf. Der letzte Knopf ist immer „abbrechen“ (Ergebnis null) mit eigenem Wortlaut. */
export type DialogWahl = { id: string; label: string };
type DialogRequest = {
  id: number;
  kind: "confirm" | "prompt" | "choice";
  wahl?: DialogWahl[];
  /** Zum Ansehen aufklappbar (z. B. der verdeckte Text, der hinausginge); dann liegt der Fokus auf „Abbrechen“ – Enter allein gibt nichts frei. */
  text?: string;
  message: string;
  defaultValue: string;
  resolve: (value: boolean | string | null) => void;
};

let nextId = 1;
let queue: DialogRequest[] = [];
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function enqueue(kind: DialogRequest["kind"], message: string, defaultValue = "", wahl?: DialogWahl[], text?: string) {
  return new Promise<boolean | string | null>((resolve) => {
    queue = [...queue, { id: nextId++, kind, message, defaultValue, wahl, text, resolve }];
    notify();
  });
}

/** Ja/Nein-Rückfrage innerhalb der Seite. */
export function askConfirm(message: string, text?: string): Promise<boolean> {
  return enqueue("confirm", message, "", undefined, text) as Promise<boolean>;
}

/** Texteingabe innerhalb der Seite; null bei „Abbrechen“. */
export function askPrompt(message: string, defaultValue = ""): Promise<string | null> {
  return enqueue("prompt", message, defaultValue) as Promise<string | null>;
}

/** Auswahl mit benannten Knöpfen; null = `abbrechen` (auch Escape und Tipp daneben). */
export function askChoice(message: string, wahl: DialogWahl[], abbrechen: string): Promise<string | null> {
  return enqueue("choice", message, abbrechen, wahl) as Promise<string | null>;
}

function finish(request: DialogRequest, value: boolean | string | null) {
  queue = queue.filter((item) => item.id !== request.id);
  request.resolve(value);
  notify();
}

export function PageDialogHost() {
  const [, setVersion] = useState(0);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const neinRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const listener = () => setVersion((current) => current + 1);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  const current = queue[0];
  useEffect(() => {
    if (!current) return;
    setValue(current.defaultValue);
    window.setTimeout(() => (current.kind === "prompt" ? inputRef.current?.focus() : current.text ? neinRef.current?.focus() : confirmRef.current?.focus()), 0);
  }, [current?.id]);  
  // Bei der Rückfrage vor dem Weitergeben liegt der Fokus schon mit dem ersten Zeichnen auf „Abbrechen“ – auf einem langsamen Gerät träfe Enter sonst noch den Knopf dahinter.
  useLayoutEffect(() => { if (current?.text) neinRef.current?.focus(); }, [current?.id, current?.text]);
  if (!current) return null;
  const cancel = () => finish(current, current.kind === "confirm" ? false : null);
  const accept = () => finish(current, current.kind === "prompt" ? value : current.kind === "choice" ? current.wahl![0].id : true);
  const [headline, ...rest] = current.message.split("\n");
  return <div className={`modal-backdrop page-dialog-backdrop${current.text ? " ueber-ki" : ""}`} role="presentation" onMouseDown={(event) => event.target === event.currentTarget && cancel()} onKeyDown={(event) => { if (event.key === "Escape") cancel(); }}>
    <div className="modal page-dialog" role="alertdialog" aria-modal="true" aria-labelledby={`page-dialog-${current.id}`}>
      <div className="modal-head"><div><span className="badge neutral">{current.kind === "prompt" ? "Eingabe" : "Bitte bestätigen"}</span><h2 id={`page-dialog-${current.id}`}>{headline}</h2>{rest.filter((line) => line.trim()).map((line, index) => <p key={index}>{line}</p>)}</div></div>
      <form onSubmit={(event) => { event.preventDefault(); accept(); }}>
        {current.kind === "prompt" && <label><span>Eingabe</span><textarea ref={inputRef} id={`page-dialog-input-${current.id}`} rows={Math.min(8, Math.max(2, value.split("\n").length + 1))} value={value} onChange={(event) => setValue(event.target.value)}/></label>}
        {current.text && <details className="page-dialog-text" data-dialog-text><summary>Verdeckten Text ansehen</summary><pre>{current.text.slice(0, 20000)}</pre></details>}
        <div className="modal-actions"><button ref={neinRef} type="button" className="button secondary" onClick={cancel} data-dialog-abbrechen>{current.kind === "choice" ? current.defaultValue : "Abbrechen"}</button>{current.wahl?.slice(1).map((w) => <button key={w.id} type="button" className="button secondary" onClick={() => finish(current, w.id)} data-dialog-wahl={w.id}>{w.label}</button>)}<button ref={confirmRef} type="submit" className="button primary" data-dialog-wahl={current.wahl?.[0].id}>{current.kind === "prompt" ? "Übernehmen" : current.kind === "choice" ? current.wahl![0].label : "Ja, fortfahren"}</button></div>
      </form>
    </div>
  </div>;
}
