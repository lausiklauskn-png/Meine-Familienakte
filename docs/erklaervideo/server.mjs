// Kleiner Server für die Aufnahme (aus Workflow-PDF-Pro docs/erklaervideo, um einige Dateiarten ergänzt): "/" ist dieser Ordner (Bühne, Hand, Foto),
// "/app/" ist die echte App aus dem Nachbar-Klon. Beides auf EINEM Ursprung,
// damit die Bühne in den iframe greifen kann (Hand fährt zu echten Knöpfen).
// weitere = { '/modell/': ordner, … }: zusätzliche Ordner unter einem eigenen Anfang der Adresse.
// ?tempo=<Bytes je Sekunde> liefert eine Datei gebremst in Stücken (damit ein Ladebalken der App im Film zu sehen ist).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf',
  '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.onnx': 'application/octet-stream', '.gz': 'application/gzip',
  '.webp': 'image/webp', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.cjs': 'text/javascript', '.map': 'application/json' };

export function starteServer(buehneDir, appDir, weitere = {}) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    const tempo = Number(new URLSearchParams(req.url.split('?')[1] || '').get('tempo')) || 0;
    let root = buehneDir;
    if (p.startsWith('/app/')) { root = appDir; p = p.slice(4); }
    else for (const [anfang, ordner] of Object.entries(weitere)) if (p.startsWith(anfang)) { root = ordner; p = p.slice(anfang.length - 1); }
    if (p.endsWith('/')) p += 'index.html';
    const datei = path.join(root, p);
    if (!datei.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(datei, (err, data) => {
      if (err) { res.writeHead(404); return res.end('nicht da'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(datei).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Length': data.length });
      if (!tempo) return res.end(data);
      const stueck = Math.max(16384, Math.round(tempo / 20)); let o = 0;   // 20 Stücke je Sekunde
      const weiter = () => { if (res.destroyed) return; res.write(data.subarray(o, o + stueck)); o += stueck; if (o >= data.length) res.end(); else setTimeout(weiter, 50); };
      weiter();
    });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, url: `http://127.0.0.1:${srv.address().port}` })));
}
