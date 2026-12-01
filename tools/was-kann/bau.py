# Baut die Seite „Was kann …?“ aus einer kurzen Beschreibung. Vorlage (Stil) = die Seite der Familienakte.
import sys, html, re
vorlage = open("/home/user/Meine-Familienakte/docs/vorschau/was-kann-die-familienakte.html", encoding="utf-8").read()
kopf = vorlage.split('<div class="wrap">')[0]
skript = vorlage[vorlage.index("<script>"):]
Z = {"j": '<span class="haken">✓</span>', "k": '<span class="uhr">◷</span>', "p": '<span class="punkt">○</span>'}
def blatt(t):
    z, text = t[0], t[2:]
    text = re.sub(r"\*(.+?)\*", r"<b>\1</b>", html.escape(text, quote=False))
    return f'<li class="blatt">{Z[z]}<span>{text}</span></li>'
def ast(nr, klasse, titel, klein, gruppen):
    teile = []
    for g in gruppen:
        if isinstance(g, str): teile.append(blatt(g)); continue
        name, blaetter, auf = g
        teile.append(f'<li><details{" open" if auf else ""}><summary><span class="pfeil">▸</span>{html.escape(name)}</summary><ul class="ast">' + "".join(blatt(b) for b in blaetter) + "</ul></details></li>")
    k = f' <small>{html.escape(klein)}</small>' if klein else ""
    return f'<section class="wurzel {klasse}"><div class="kopf">{nr}{html.escape(titel)}{k}</div><ul class="ast">' + "".join(teile) + "</ul></section>"
def seite(d):
    t = kopf.replace("<title>Was kann die Familienakte?</title>", f"<title>{d['titel']}</title>")
    body = f'''<div class="wrap">
  <header><h1>{d['titel']}</h1><p>{html.escape(d['satz'])}</p></header>
  <div class="drei" aria-label="Drei Arten zu arbeiten">
    <div><h3 class="t-ohne">Ohne KI</h3><p>{html.escape(d['drei'][0])}</p></div>
    <div><h3 class="t-maske">KI mit Maske</h3><p>{html.escape(d['drei'][1])}</p></div>
    <div><h3 class="t-offen">KI offen</h3><p>{html.escape(d['drei'][2])}</p></div>
  </div>
  <div class="legende" aria-label="Zeichen">
    <span class="marke"><span class="haken" aria-hidden="true">✓</span>kann sie heute</span>
    <span class="marke"><span class="uhr" aria-hidden="true">◷</span>gebaut, kommt mit der nächsten Fassung</span>
    <span class="marke"><span class="punkt" aria-hidden="true">○</span>geplant</span>
  </div>
  <div class="knoepfe"><button type="button" id="alle-auf">Alles aufklappen</button><button type="button" id="alle-zu">Alles zuklappen</button></div>
'''
    body += ast("1 · ", "ast-farbe-ohne", "Ohne KI", "alles auf dem Gerät", d["ohne"]) + "\n"
    body += ast("2 · ", "ast-farbe-maske", "Mit KI, durch die Maske", d.get("maske_klein", ""), d["maske"]) + "\n"
    body += ast("3 · ", "ast-farbe-offen", "Mit KI, offen", d.get("offen_klein", ""), d["offen"]) + "\n"
    body += ast("4 · ", "", "Zusammen mit anderen Apps", "wählbar, nicht nötig", d["apps"]) + "\n"
    body += ast("", "", "Wo sie läuft", "", d["laeuft"]) + "\n"
    body += f'  <footer>{html.escape(d["stand"])} Alle Beispiele erfunden.</footer>\n</div>\n\n'
    return t + body + skript
# Aufruf: python3 tools/was-kann/bau.py <daten.py> <ziel.html>
exec(open(sys.argv[1], encoding="utf-8").read())
open(sys.argv[2], "w", encoding="utf-8").write(seite(D))
