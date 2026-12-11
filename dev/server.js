// Server di prova sul computer: stessa app di Vercel, con un database locale in data/pg.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { creaApp } from '../lib/app.js';
import { segreti } from './segreti.js';

const PORT = process.env.PORT || 4321;
const RADICE = fileURLToPath(new URL('..', import.meta.url));
const PUBLIC = path.join(RADICE, 'public');
const pg = new PGlite(process.env.PROVA ? undefined : path.join(RADICE, 'data', 'pg'));
const app = creaApp({ query: async (t, p) => (await pg.query(t, p)).rows, segreti, sicuro: false });
const intestazioni = JSON.parse(fs.readFileSync(path.join(RADICE, 'vercel.json'), 'utf8')).headers[0].headers;
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

http.createServer(async (req, res) => {
  try {
    for (const h of intestazioni) res.setHeader(h.key, h.value);
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/entra/')) {
      const pezzi = []; for await (const c of req) pezzi.push(c);
      const r = await app(new Request(url, { method: req.method, headers: req.headers, body: pezzi.length ? Buffer.concat(pezzi) : undefined }), url.pathname);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const nome = url.pathname === '/' || url.pathname.startsWith('/t/') ? '/index.html' : decodeURIComponent(url.pathname);
    const file = path.join(PUBLIC, nome);
    if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Non trovata'); }
    res.writeHead(200, { 'Content-Type': TIPI[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(400); res.end(); }
}).listen(PORT, '127.0.0.1', () => console.log(`Love letter su http://localhost:${PORT}`));
