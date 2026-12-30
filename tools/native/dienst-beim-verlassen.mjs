// 2.28.152: Darf die App den Vordergrund-Dienst noch starten, wenn man sie gerade verlassen hat? (Android 12 und neuer verbieten das aus dem Hintergrund, mit wenigen Sekunden Frist.)
// Die installierte Debug-App läuft hier OHNE Instrumentierung – unter `am instrument` gälte das Verbot nicht, die Probe wäre blind. Gesteuert wird sie über die Entwicklerschnittstelle der WebView.
// Gegenprobe im selben Lauf: eine halbe Minute nach dem Verlassen MUSS Android den Start verweigern, sonst misst die Probe nichts.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
const APP = process.env.FA_PAKET || /applicationId "([^"]+)"/.exec((await import("node:fs")).readFileSync("android/app/build.gradle", "utf8"))[1], APK = "android/app/build/outputs/apk/debug/app-debug.apk", PORT = 9333;
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", timeout: 180000 }).trim(), pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
if (!existsSync(APK)) throw new Error(`${APK} fehlt`);
adb("install", "-r", "-g", APK); adb("logcat", "-c");
const start = adb("shell", "cmd", "package", "resolve-activity", "--brief", "-c", "android.intent.category.LAUNCHER", APP).split("\n").at(-1).trim();
const vor = () => adb("shell", "am", "start", "-W", "-n", start), heim = () => adb("shell", "input", "keyevent", "KEYCODE_HOME");
vor();
let ws; const offen = new Map(); let nr = 0;
for (let i = 0; i < 60 && !ws; i++) { await pause(2000);
  try { const pid = adb("shell", "pidof", APP).split(/\s+/)[0]; adb("forward", `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`); const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(), s = l.find((x) => x.type === "page" && x.webSocketDebuggerUrl); if (!s) continue;
    const w = new WebSocket(s.webSocketDebuggerUrl); await new Promise((ok, nein) => { w.onopen = ok; w.onerror = nein; }); w.onmessage = (e) => { const m = JSON.parse(e.data); offen.get(m.id)?.(m); offen.delete(m.id); }; ws = w; } catch { /* startet noch */ } }
if (!ws) throw new Error("Die WebView der App ist nicht erreichbar.");
const js = (code) => new Promise((ok, nein) => { const id = ++nr, t = setTimeout(() => nein(new Error(`keine Antwort: ${code.slice(0, 60)}`)), 60000); offen.set(id, (m) => { clearTimeout(t); if (m.result?.exceptionDetails) nein(new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400))); else ok(m.result?.result?.value); }); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: code, awaitPromise: true, returnByValue: true } })); });
const bis = async (code, s, was) => { for (let i = 0; i < s * 2; i++) { if (await js(code)) return; await pause(500); } throw new Error(`Zeit abgelaufen: ${was}`); };
await bis("!!window.ProHintergrund?.verfuegbar() && !!document.querySelector('.masthead button')", 90, "App bereit");
const dienst = () => /ProHintergrundDienst/.test(adb("shell", "dumpsys", "activity", "services", APP).split("\n").filter((z) => /ServiceRecord/.test(z)).join("\n"));
/** Verlassen, `ms` nach „verdeckt“ beginnen; war der Dienst erlaubt, steht er wirklich, und rechnet die Seite weiter? */
async function lauf(ms) {
  vor(); await bis("document.visibilityState === 'visible'", 20, "sichtbar"); await pause(4000);
  await js(`(() => { window.__p = null; window.__takt = 0; const f = () => { if (document.visibilityState !== 'hidden') return; document.removeEventListener('visibilitychange', f); setTimeout(async () => { const a = await ProHintergrund.beginnen({ art: 'sichern', titel: 'Probe' }); window.__a = a; window.__p = { geschuetzt: a.geschuetzt }; window.__uhr = setInterval(() => window.__takt++, 500); }, ${ms}); }; document.addEventListener('visibilitychange', f); return true; })()`);
  heim(); await bis("!!window.__p", Math.ceil(ms / 1000) + 25, "Antwort des Dienstes"); await pause(1500);
  const r = await js("window.__p"), steht = dienst(), t1 = await js("window.__takt"); await pause(12000); const t2 = await js("window.__takt");
  await js("(() => { clearInterval(window.__uhr); window.__a.ende(); return true; })()"); await pause(2500);
  return { ms, geschuetzt: r.geschuetzt, steht, takte: t2 - t1, danachAus: !dienst() };
}
const api = adb("shell", "getprop", "ro.build.version.sdk"), e = [await lauf(0), await lauf(1500), await lauf(4000)], spaet = await lauf(30000);
console.log(`Android API ${api}`); for (const x of [...e, spaet]) console.log(JSON.stringify(x));
ws.close(); const fehler = [];
for (const x of e.slice(0, 2)) if (!x.geschuetzt || !x.steht || x.takte < 8 || !x.danachAus) fehler.push(`${x.ms} ms nach dem Verlassen: ${JSON.stringify(x)}`);
if (spaet.geschuetzt) fehler.push("Gegenprobe: 30 s nach dem Verlassen ließ Android den Dienst zu – die Probe misst das Verbot nicht.");
console.log(fehler.length ? `🔴 ${fehler.join(" · ")}` : "🟢 Der Dienst steht, wenn die Sicherung gleich nach dem Verlassen beginnt, und die Seite rechnet weiter; eine halbe Minute später verweigert ihn Android.");
process.exit(fehler.length ? 1 : 0);
