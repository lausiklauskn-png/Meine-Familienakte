// Gestellte Schnittstelle von Anthropic für die Oberflächenproben: fängt jede Anfrage an api.anthropic.com ab, merkt sie sich
// und antwortet selbst (als Strom, wie die echte Schnittstelle). Es geht kein echter Aufruf hinaus, der Schlüssel ist erfunden.
export const SCHLUESSEL = `sk-ant-api03-${"Probe_".repeat(14)}`; // erfunden, hat nur die Form

function strom(msg) {
  const ev = (type, daten) => `event: ${type}\ndata: ${JSON.stringify({ type, ...daten })}\n\n`;
  let aus = ev("message_start", { message: { ...msg, content: [], stop_reason: null, usage: { ...msg.usage, output_tokens: 0 } } });
  msg.content.forEach((b, i) => {
    if (b.type === "text") aus += ev("content_block_start", { index: i, content_block: { type: "text", text: "" } }) + ev("content_block_delta", { index: i, delta: { type: "text_delta", text: b.text } });
    else if (b.type === "tool_use") aus += ev("content_block_start", { index: i, content_block: { type: "tool_use", id: b.id, name: b.name, input: {} } }) + ev("content_block_delta", { index: i, delta: { type: "input_json_delta", partial_json: JSON.stringify(b.input) } });
    aus += ev("content_block_stop", { index: i });
  });
  return aus + ev("message_delta", { delta: { stop_reason: msg.stop_reason, stop_sequence: null }, usage: { output_tokens: msg.usage.output_tokens } }) + ev("message_stop", {});
}
let nr = 0;
export const antwort = (content, stop_reason = "end_turn", usage = {}) => ({ id: `msg_${++nr}`, type: "message", role: "assistant", model: "claude-opus-5-5", content, stop_reason, stop_sequence: null,
  usage: { input_tokens: 2000, output_tokens: 150, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, ...usage } });
export const text = (t) => ({ type: "text", text: t });
export const ruf = (name, input) => ({ type: "tool_use", id: `toolu_${++nr}`, name, input });
/** Der Inhalt der letzten Nachricht einer Anfrage: die Frage oder die Ergebnisse der Werkzeuge. */
export const letztesErgebnis = (body) => { const m = body.messages[body.messages.length - 1]; return Array.isArray(m.content) ? m.content.map((c) => (typeof c.content === "string" ? c.content : "")).join("\n") : String(m.content); };

/** Stellt Anthropic für diese Seite. `buch.drehbuch(body, n)` liefert die n-te Antwort; `buch.anfragen` sammelt, was hinausging. */
export async function anthropicStellen(page) {
  const buch = { anfragen: [], drehbuch: () => antwort([text("ohne Drehbuch")]) };
  await page.route("https://api.anthropic.com/**", async (route) => {
    const req = route.request();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    // „Ist Anthropic zu erreichen?“ vor dem Gegenlesen: ohne Schlüssel und ohne Inhalt, zählt nicht als Anfrage
    if (req.method() === "GET") { buch.nachgesehen = (buch.nachgesehen || 0) + 1; if (req.headers()["x-api-key"] || buch.netzAus) { buch.schluesselBeimNachsehen ||= !!req.headers()["x-api-key"]; return route.abort("internetdisconnected"); } return route.fulfill({ status: 401, headers: { ...cors, "content-type": "application/json" }, body: "{}" }); }
    const body = JSON.parse(req.postData() || "{}");
    buch.anfragen.push({ url: req.url(), kopf: req.headers(), body });
    const a = await buch.drehbuch(body, buch.anfragen.length); // darf warten (Probe „Claude rechnet“)
    if (a.abriss) return route.abort("connectionreset");
    if (a.status) return route.fulfill({ status: a.status, headers: { ...cors, "content-type": "application/json" }, body: JSON.stringify(a.body) });
    return route.fulfill({ status: 200, headers: { ...cors, "content-type": "text/event-stream" }, body: strom(a) });
  });
  return buch;
}
